// The survey ship: Newtonian thrust and drift, fuel burn, hull damage. Pure
// functions over a plain state object, so probes can fly it without a browser.
import { SHIP } from './config.js';
import { clamp, dist } from './random.js';

export function createShip() {
  return {
    x: 1800,
    y: 2650,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.startFuel,
    fuelMax: SHIP.startFuel,
    hull: SHIP.startHull,
    hullMax: SHIP.startHull,
    credits: SHIP.startCredits,
    minerals: { 'helium-3': 0, 'water-ice': 0, iron: 0, xenocrystal: 0 },
    scanned: [],
    upgrades: { tank: false, scanner: false, plating: false },
    mining: null,
    thrusting: false,
    adrift: false,
  };
}

// input: {thrust:boolean, left:boolean, right:boolean, brake:boolean}
// Returns events: 'thrust' while burning, 'out-of-fuel' once when the tank hits 0.
export function stepShip(ship, input, dt) {
  const events = [];
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  ship.thrusting = false;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrust * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnPerSecond * dt);
    ship.thrusting = true;
    if (ship.fuel === 0) events.push('out-of-fuel');
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
  }
  const drag = Math.max(0, 1 - SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 60, 3540);
  ship.y = clamp(ship.y + ship.vy * dt, 60, 3540);
  if (ship.fuel <= 0 && speed < 8) ship.adrift = true;
  return events;
}

export function scanRange(ship) {
  return SHIP.scanRange + (ship.upgrades.scanner ? 90 : 0);
}

export function nearestPlanet(ship, galaxy) {
  let best = null;
  let bestD = Infinity;
  for (const p of galaxy.planets) {
    const d = dist(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { planet: best, distance: bestD };
}

export function nearestAnomaly(ship, galaxy) {
  let best = null;
  let bestD = Infinity;
  for (const a of galaxy.anomalies) {
    if (a.found) continue;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < bestD) {
      bestD = d;
      best = a;
    }
  }
  return { anomaly: best, distance: bestD };
}

export function nearStation(ship, galaxy) {
  return dist(ship.x, ship.y, galaxy.station.x, galaxy.station.y) < SHIP.dockRange;
}

// Asteroid hits: returns damage dealt this step (0 when clear).
export function asteroidDamage(ship, galaxy) {
  for (const a of galaxy.asteroids) {
    if (dist(ship.x, ship.y, a.x, a.y) < a.radius + 12) {
      ship.hull = Math.max(0, ship.hull - 14);
      // Shove the ship clear so one rock cannot drain the hull in a second.
      const d = Math.max(1, dist(ship.x, ship.y, a.x, a.y));
      const push = 60;
      ship.x += ((ship.x - a.x) / d) * push;
      ship.y += ((ship.y - a.y) / d) * push;
      ship.vx *= 0.4;
      ship.vy *= 0.4;
      return 14;
    }
  }
  return 0;
}
