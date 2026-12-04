// Station economy: refuel, sell minerals, buy upgrades. Pure functions over the
// ship and log, so probes can run a whole trade without a browser.
import { ECONOMY, MINERALS } from './config.js';

export function refuelCost(ship) {
  const missing = ship.fuelMax - ship.fuel;
  return Math.ceil(missing * ECONOMY.refuelCreditsPerFuel);
}

export function refuel(ship) {
  const cost = refuelCost(ship);
  if (cost <= 0) return { ok: false, reason: '油箱已满' };
  if (ship.credits < cost) return { ok: false, reason: '信用点不够' };
  ship.credits -= cost;
  ship.fuel = ship.fuelMax;
  return { ok: true, cost };
}

export function repairCost(ship) {
  const missing = ship.hullMax - ship.hull;
  return Math.ceil(missing * 0.4);
}

export function repair(ship) {
  const cost = repairCost(ship);
  if (cost <= 0) return { ok: false, reason: '船体完好' };
  if (ship.credits < cost) return { ok: false, reason: '信用点不够' };
  ship.credits -= cost;
  ship.hull = ship.hullMax;
  return { ok: true, cost };
}

export function sellValue(ship) {
  let total = 0;
  for (const key of Object.keys(MINERALS)) {
    total += ship.minerals[key] * ECONOMY.prices[key];
  }
  return total;
}

export function sellAll(ship) {
  const value = sellValue(ship);
  if (value <= 0) return { ok: false, reason: '货舱是空的' };
  for (const key of Object.keys(MINERALS)) ship.minerals[key] = 0;
  ship.credits += value;
  return { ok: true, value };
}

export function buyUpgrade(ship, key) {
  const up = ECONOMY.upgrades[key];
  if (!up) return { ok: false, reason: '没有这个升级' };
  if (ship.upgrades[key]) return { ok: false, reason: '已安装' };
  if (ship.credits < up.cost) return { ok: false, reason: '信用点不够' };
  ship.credits -= up.cost;
  ship.upgrades[key] = true;
  if (key === 'tank') {
    ship.fuelMax += 50;
    ship.fuel += 50;
  }
  if (key === 'plating') {
    ship.hullMax += 40;
    ship.hull = ship.hullMax;
  }
  return { ok: true, cost: up.cost, name: up.name };
}
