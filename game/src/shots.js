// Screenshot scenes: each one plays the real rules forward from a fresh world
// for a fixed number of steps, steered by a simple autopilot (turn toward the
// target, thrust when lined up, brake when close), so the frame is what a real
// game looks like and the same seed always gives the same frame.
import { stepGame, scanPlanet, startMining } from './main.js';
import { stageCometForShot, stageWhaleForShot } from './render.js';

const STEP = 1 / 30;

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

function steerInput(game, tx, ty) {
  const ship = game.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  const diff = angleDiff(want, ship.angle);
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { thrust: false, left: false, right: false, brake: false };
  if (Math.abs(diff) > 0.12) {
    if (diff > 0) input.right = true;
    else input.left = true;
  }
  if (dist > 150) {
    if (Math.abs(diff) < 0.6) input.thrust = true;
  } else if (speed > 50) {
    input.brake = true;
  }
  return { input, dist, speed };
}

function flyTo(game, tx, ty, stopDist, maxSeconds) {
  const steps = Math.floor(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const { input, dist, speed } = steerInput(game, tx, ty);
    stepGame(game, STEP, input);
    if (game.screen !== 'play') return false;
    if (dist < stopDist && speed < 45) return true;
  }
  return false;
}

function scanAndMine(game, planet) {
  if (!flyTo(game, planet.x, planet.y, 50, 120)) return false;
  // Settle: mining needs the ship near-still, so brake to a stop first.
  for (let i = 0; i < Math.floor(10 / STEP); i += 1) {
    stepGame(game, STEP, { thrust: false, left: false, right: false, brake: true });
    if (game.screen !== 'play') return false;
    if (Math.hypot(game.ship.vx, game.ship.vy) < 25) break;
  }
  scanPlanet(game);
  if (game.screen === 'victory') return true; // Chart complete: the run is won.
  if (!startMining(game)) return false;
  for (let i = 0; i < Math.floor(20 / STEP); i += 1) {
    stepGame(game, STEP, { thrust: false, left: false, right: false, brake: true });
    if (game.screen === 'victory') return true;
    if (game.screen !== 'play') return false;
    if (!game.mining) return true;
  }
  return false;
}

function idleSeconds(game, seconds) {
  for (let i = 0; i < Math.floor(seconds / STEP); i += 1) {
    stepGame(game, STEP, { thrust: false, left: false, right: false, brake: false });
    if (game.screen !== 'play') break;
  }
}

/**
 * Set `game` to the named scene and return the screen to draw over it.
 * start: title over a live chart, the ship drifting out from the station.
 * play: mid-exploration, one planet scanned and mined, flying to the next.
 * discovery: a fresh scan of Huangdao, its data card open, log full of entries.
 * station: docked at Beacon with a full cargo hold and credits to spend.
 */
export function stageShot(name, game) {
  game.screen = 'play';
  if (name === 'start') {
    for (let i = 0; i < Math.floor(5 / STEP); i += 1) {
      stepGame(game, STEP, { thrust: i < 40, left: false, right: false, brake: false });
    }
    game.screen = 'title';
    stageCometForShot(game);
    return 'title';
  }
  if (name === 'discovery') {
    const planets = game.galaxy.planets;
    scanAndMine(game, planets[0]);
    scanAndMine(game, planets[1]);
    const target = planets.find((p) => p.id === 'huangdao');
    if (flyTo(game, target.x, target.y, 60, 120)) {
      scanPlanet(game);
      game.selectedPlanet = target;
      game.selected = target;
    }
    idleSeconds(game, 1.5);
    stageCometForShot(game);
    stageWhaleForShot(game, 2.6);
    return 'play';
  }
  if (name === 'station') {
    const planets = game.galaxy.planets;
    scanAndMine(game, planets[0]);
    scanAndMine(game, planets[1]);
    const st = game.galaxy.station;
    flyTo(game, st.x, st.y, 60, 120);
    game.docked = true;
    game.screen = 'docked';
    stageCometForShot(game);
    return 'docked';
  }
  // play (default): scan and mine one world, then fly on toward the next.
  const planets = game.galaxy.planets;
  scanAndMine(game, planets[0]);
  const next = planets[1];
  for (let i = 0; i < Math.floor(14 / STEP); i += 1) {
    const { input } = steerInput(game, next.x, next.y);
    stepGame(game, STEP, input);
    if (game.screen !== 'play') break;
  }
  stageCometForShot(game);
  stageWhaleForShot(game, 2.6);
  return 'play';
}
