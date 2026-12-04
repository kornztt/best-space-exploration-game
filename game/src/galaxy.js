// Build the sector from a seed: starfield, planets on their orbit rings, the
// asteroid belt, three hidden anomalies and the home station. Pure data, no DOM,
// so Node probes can build and inspect a galaxy without a browser.
import { PLANETS, STATION, WORLD, ANOMALIES } from './config.js';
import { mulberry32, range } from './random.js';

export function buildGalaxy(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 520; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: range(rng, 0.5, 1.6),
      tw: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }
  const planets = PLANETS.map((p) => ({
    ...p,
    x: WORLD.starX + Math.cos(p.angle) * p.orbitRadius,
    y: WORLD.starY + Math.sin(p.angle) * p.orbitRadius,
    // Hand-drawn wobble: a few seeded bumps so no planet is a perfect circle.
    wobble: Array.from({ length: 9 }, () => range(rng, -0.08, 0.08)),
    scanned: false,
    mined: 0,
  }));
  const asteroids = [];
  for (let i = 0; i < 46; i += 1) {
    const a = range(rng, 0, Math.PI * 2);
    const r = range(rng, 1180, 1280);
    asteroids.push({
      x: WORLD.starX + Math.cos(a) * r,
      y: WORLD.starY + Math.sin(a) * r,
      radius: range(rng, 7, 16),
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
    });
  }
  const anomalies = ANOMALIES.map((a, i) => {
    const angle = 0.9 + i * 2.1;
    const radius = 700 + i * 430;
    return {
      ...a,
      x: WORLD.starX + Math.cos(angle) * radius,
      y: WORLD.starY + Math.sin(angle) * radius,
      found: false,
    };
  });
  return {
    seed,
    stars,
    planets,
    asteroids,
    anomalies,
    station: { ...STATION, radius: 34 },
    sun: { x: WORLD.starX, y: WORLD.starY, radius: 74 },
  };
}

export function planetById(galaxy, id) {
  return galaxy.planets.find((p) => p.id === id);
}
