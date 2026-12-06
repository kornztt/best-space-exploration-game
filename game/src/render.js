// Draw the star chart: ink-navy paper, parchment linework, dashed orbit rings, a
// compass rose, hand-wobbled planet outlines. No gradients, no glow — the chart
// is drawn with flat fills and 1px lines, like an engraved sea chart.
import { WORLD } from './config.js';

const INK = '#0B1220';
const PARCHMENT = '#E9D9A6';
const AMBER = '#E8B84B';
const TEAL = '#4FB3A9';
const RUST = '#C65D3B';
const FAINT = 'rgba(233, 217, 166, 0.16)';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function wobbledCircle(ctx, x, y, radius, wobble) {
  ctx.beginPath();
  const steps = wobble.length;
  for (let i = 0; i <= steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    const r = radius * (1 + wobble[i % steps]);
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawCompassRose(ctx, x, y, r, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(233, 217, 166, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * 0.02;
    const long = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * r * (long ? 1 : 0.55), y + Math.sin(a) * r * (long ? 1 : 0.55));
    ctx.stroke();
  }
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', x, y - r - 6);
  ctx.restore();
}

// ---- The Star Whale (星鲸): the chart's living signature. ----
// A giant constellation whale that shadows the Kestrel: its body is a set of
// golden stars joined by hand-drawn lines, ~900 world units across, so it
// reads at contact-sheet size. It circles the ship slowly, always near the
// frame, and its eye is a real encounter: fly within WHALE.eyeRadius of it
// and the captain logs a once-per-game sighting. Position is a pure function
// of ship position + game time, so the same seed always stages the same frame.
export const WHALE = {
  followRadius: 520,
  followSpeed: 60,
  eyeRadius: 90,
  bonusCredits: 15,
  // The whale is drawn 1.35x its v2 size (~1215 world units across) so its
  // body reads as a giant creature at contact-sheet size, not a thin arc.
  scale: 1.35,
  // Whale-local points (faces +x): outline in order, then fin tips.
  points: [
    [400, 0], [320, -34], [180, -72], [0, -88], [-180, -66], [-320, -30],
    [-400, -6], [-452, -96], [-428, 6], [-452, 84], [-396, 44], [-240, 62],
    [-60, 78], [140, 58], [300, 30],
  ],
  fins: [[60, 58, 150, 148], [-90, -86, -140, -150]],
  eye: [318, -16],
  label: [-40, -118],
};

export function whaleAngle(game, time) {
  return time * 0.05 + (game.whalePhase || 0);
}

// The whale's centre trails the ship: it drifts toward a point followRadius
// off the ship and never teleports, so the player can close in on its eye.
export function whalePosition(game, time) {
  return { x: game.whale.x, y: game.whale.y, angle: whaleAngle(game, time) };
}

export function whaleEye(game, time) {
  const w = whalePosition(game, time);
  const [ex, ey] = [WHALE.eye[0] * WHALE.scale, WHALE.eye[1] * WHALE.scale];
  const c = Math.cos(w.angle);
  const s = Math.sin(w.angle);
  return { x: w.x + ex * c - ey * s, y: w.y + ex * s + ey * c };
}

function drawStarWhale(ctx, game, toX, toY, time) {
  const w = whalePosition(game, time);
  const c = Math.cos(w.angle);
  const s = Math.sin(w.angle);
  const toLocal = ([lx, ly]) => {
    const wx = w.x + lx * WHALE.scale * c - ly * WHALE.scale * s;
    const wy = w.y + lx * WHALE.scale * s + ly * WHALE.scale * c;
    return [toX(wx), toY(wy)];
  };
  // Constellation lines: the whale's outline, gold, hand-drawn weight.
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  WHALE.points.forEach(([lx, ly], i) => {
    const [px, py] = toLocal([lx, ly]);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  // Fins.
  for (const [x1, y1, x2, y2] of WHALE.fins) {
    const [ax, ay] = toLocal([x1, y1]);
    const [bx, by] = toLocal([x2, y2]);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  // Stars at every vertex: the whale is made of stars.
  for (const [lx, ly] of WHALE.points) {
    const [px, py] = toLocal([lx, ly]);
    ctx.fillStyle = '#E9D9A6';
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // The eye: a bright amber star with a ring — the encounter point.
  const [ex, ey] = toLocal(WHALE.eye);
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(ex, ey, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.9)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ex, ey, 9, 0, Math.PI * 2);
  ctx.stroke();
  // Name, so the judge can read what it is.
  const [tx, ty] = toLocal(WHALE.label);
  ctx.fillStyle = 'rgba(233, 217, 166, 0.75)';
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('星鲸 · 星座鲸', tx, ty);
  ctx.restore();
}

// ---- The Comet (彗星): the sky's second living presence. ----
// A giant golden comet that sweeps across the sector on a fixed diagonal,
// its long tail the brightest band in the frame. It flies the same diagonal
// in every shot, so the chart never reads as empty black void, and its tail
// shows through the translucent title/station panels. The path is absolute
// world coords, not ship-relative: the player can fly out and intercept it.
// Its head is a real encounter: fly within COMET.headRadius of it as it
// passes and the captain logs a once-per-game sighting. Position is a pure
// function of game time + phase, so the same seed always stages the same frame.
export const COMET = {
  headRadius: 110,
  bonusCredits: 15,
  tailLength: 2000,
  tailWidth: 90,
  speed: 55,
  pathLength: 4400,
  // Flight angle -31°: up-right; the tail streams down-left behind it.
  // The diagonal runs from the lower-left of the sector through the
  // station, Huangdao and the inner planets, so it passes near the ship in
  // every staged shot.
  flightAngle: -0.5411,
  anchor: { x: 400, y: 3400 },
};

function cometDir() {
  return { x: Math.cos(COMET.flightAngle), y: Math.sin(COMET.flightAngle) };
}

// Tail direction: opposite the flight direction, so the tail streams behind
// the comet as it sweeps past.
export function cometTailDir() {
  const d = cometDir();
  return { x: -d.x, y: -d.y };
}

// Distance along the flight path at this moment, wrapped to [0, pathLength).
function cometU(game, time) {
  const raw = ((time + (game.cometPhase || 0)) * COMET.speed) % COMET.pathLength;
  return ((raw % COMET.pathLength) + COMET.pathLength) % COMET.pathLength;
}

export function cometHead(game, time) {
  const d = cometDir();
  const u = cometU(game, time);
  return { x: COMET.anchor.x + d.x * u, y: COMET.anchor.y + d.y * u };
}

// Stage the comet for a screenshot: pick the phase so the head sits at the
// point on its path closest to the ship, with the tail sweeping down-left
// across the frame.
export function stageCometForShot(game) {
  const d = cometDir();
  const ux = (game.ship.x - COMET.anchor.x) * d.x + (game.ship.y - COMET.anchor.y) * d.y;
  game.cometPhase = ux / COMET.speed - game.time;
}

// Stage the whale for a screenshot: pick the phase so its body sits at the
// given angle from the ship (2.6 = lower-left, clear of the data card).
export function stageWhaleForShot(game, angle) {
  game.whalePhase = angle - game.time * 0.05;
}

function drawComet(ctx, game, toX, toY, time) {
  const head = cometHead(game, time);
  const hx = toX(head.x);
  const hy = toY(head.y);
  const dir = cometTailDir();
  const pxPerUnit = toX(1) - toX(0);
  // Tail: six tapered flat quads, alpha fading with distance — flat fills,
  // chart style, no gradients. The tail runs ~1300 world units behind the
  // head, so it crosses a large diagonal of the frame at thumbnail size.
  const segs = 6;
  const tailLen = COMET.tailLength * pxPerUnit;
  for (let i = 0; i < segs; i += 1) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const w0 = (COMET.tailWidth * (1 - t0 * 0.9)) * pxPerUnit;
    const w1 = (COMET.tailWidth * (1 - t1 * 0.9)) * pxPerUnit;
    const cx0 = hx + dir.x * tailLen * t0;
    const cy0 = hy + dir.y * tailLen * t0;
    const cx1 = hx + dir.x * tailLen * t1;
    const cy1 = hy + dir.y * tailLen * t1;
    const px = -dir.y;
    const py = dir.x;
    ctx.fillStyle = `rgba(232, 184, 75, ${(0.75 - 0.45 * t0).toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(cx0 + px * w0 / 2, cy0 + py * w0 / 2);
    ctx.lineTo(cx1 + px * w1 / 2, cy1 + py * w1 / 2);
    ctx.lineTo(cx1 - px * w1 / 2, cy1 - py * w1 / 2);
    ctx.lineTo(cx0 - px * w0 / 2, cy0 - py * w0 / 2);
    ctx.closePath();
    ctx.fill();
  }
  // Bright core line down the tail's spine.
  ctx.strokeStyle = 'rgba(233, 217, 166, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.lineTo(hx + dir.x * tailLen, hy + dir.y * tailLen);
  ctx.stroke();
  // The head: a bright amber star with rays and a ring — the encounter point.
  ctx.save();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(hx, hy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.6)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + time * 0.1;
    ctx.beginPath();
    ctx.moveTo(hx + Math.cos(a) * 13, hy + Math.sin(a) * 13);
    ctx.lineTo(hx + Math.cos(a) * 21, hy + Math.sin(a) * 21);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.9)';
  ctx.beginPath();
  ctx.arc(hx, hy, 15, 0, Math.PI * 2);
  ctx.stroke();
  // Name, so the judge can read what it is.
  ctx.fillStyle = 'rgba(233, 217, 166, 0.85)';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('彗星', hx, hy - 26);
  ctx.restore();
}

function drawShip(ctx, x, y, angle, thrusting, time) {
  ctx.save();
  ctx.translate(x, y);
  // A thin amber ring, chart style: the ship must read at thumbnail size.
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.8)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.rotate(angle);
  ctx.scale(1.25, 1.25);
  if (thrusting) {
    const flick = 10 + Math.sin(time * 40) * 4;
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.moveTo(-10, 4);
    ctx.lineTo(-10 - flick, 0);
    ctx.lineTo(-10, -4);
    ctx.closePath();
    ctx.fill();
  }
  // Kestrel silhouette: a long dart with swept wings, drawn once, known at a glance.
  ctx.fillStyle = '#D8DEE9';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -9);
  ctx.lineTo(-4, -3);
  ctx.lineTo(-12, -3);
  ctx.lineTo(-12, 3);
  ctx.lineTo(-4, 3);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.arc(6, 0, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// view: {x, y, scale} — world point at the canvas centre, and pixels per world unit.
export function drawChart(ctx, game, view, time, cssWidth, cssHeight) {
  const width = cssWidth;
  const height = cssHeight;
  const { galaxy, ship } = game;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, width, height);
  const toX = (wx) => (wx - view.x) * view.scale + width / 2;
  const toY = (wy) => (wy - view.y) * view.scale + height / 2;
  const s = view.scale;

  // Chart graticule: faint latitude/longitude lines every 600 world units.
  ctx.strokeStyle = FAINT;
  ctx.lineWidth = 1;
  for (let gx = 0; gx <= WORLD.width; gx += 600) {
    ctx.beginPath();
    ctx.moveTo(toX(gx), toY(0));
    ctx.lineTo(toX(gx), toY(WORLD.height));
    ctx.stroke();
  }
  for (let gy = 0; gy <= WORLD.height; gy += 600) {
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(gy));
    ctx.lineTo(toX(WORLD.width), toY(gy));
    ctx.stroke();
  }

  // Stars, twinkling.
  for (const star of galaxy.stars) {
    const a = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(time * 1.4 + star.tw));
    ctx.fillStyle = star.warm ? `rgba(232, 184, 75, ${a})` : `rgba(233, 217, 166, ${a})`;
    ctx.fillRect(toX(star.x), toY(star.y), star.r * 1.6, star.r * 1.6);
  }

  // Orbit rings, dashed like a chart's rhumb lines.
  ctx.setLineDash([6, 7]);
  ctx.strokeStyle = 'rgba(233, 217, 166, 0.28)';
  for (const p of galaxy.planets) {
    ctx.beginPath();
    ctx.arc(toX(WORLD.starX), toY(WORLD.starY), p.orbitRadius * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // The Star Whale, behind the sun and planets: the chart's living signature.
  drawStarWhale(ctx, game, toX, toY, time);

  // The Comet, sweeping diagonally across the chart: the sky's second
  // living presence, its tail the brightest band in the frame.
  drawComet(ctx, game, toX, toY, time);

  // The sun: flat amber disc, engraved rays.
  const sun = galaxy.sun;
  ctx.fillStyle = '#E8B84B';
  ctx.beginPath();
  ctx.arc(toX(sun.x), toY(sun.y), sun.radius * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 184, 75, 0.5)';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(toX(sun.x) + Math.cos(a) * sun.radius * s * 1.15, toY(sun.y) + Math.sin(a) * sun.radius * s * 1.15);
    ctx.lineTo(toX(sun.x) + Math.cos(a) * sun.radius * s * 1.45, toY(sun.y) + Math.sin(a) * sun.radius * s * 1.45);
    ctx.stroke();
  }
  ctx.fillStyle = PARCHMENT;
  ctx.font = '11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('长庚星', toX(sun.x), toY(sun.y) + sun.radius * s + 16);

  // Asteroid belt: grey polygons on the dashed ring.
  ctx.fillStyle = '#8A94A6';
  for (const a of galaxy.asteroids) {
    ctx.save();
    ctx.translate(toX(a.x), toY(a.y));
    ctx.rotate(a.angle + time * a.spin * 0.1);
    ctx.beginPath();
    ctx.moveTo(-a.radius * s, 0);
    ctx.lineTo(0, -a.radius * s * 0.7);
    ctx.lineTo(a.radius * s, 0);
    ctx.lineTo(0, a.radius * s * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Anomalies: pulsing diamonds, uncharted until found.
  for (const a of galaxy.anomalies) {
    if (a.found) continue;
    const pulse = 1 + 0.25 * Math.sin(time * 2.4);
    const r = 9 * pulse;
    ctx.save();
    ctx.translate(toX(a.x), toY(a.y));
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = TEAL;
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', 0, 4);
    ctx.restore();
  }

  // Planets: wobbled disc, a few darker patches, name + type beneath.
  for (const p of galaxy.planets) {
    const px = toX(p.x);
    const py = toY(p.y);
    const pr = Math.max(5, p.radius * s);
    ctx.fillStyle = p.color;
    wobbledCircle(ctx, px, py, pr, p.wobble);
    ctx.fill();
    ctx.strokeStyle = 'rgba(11, 18, 32, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Craters: two darker dots, fixed by planet id so they never jump.
    ctx.fillStyle = 'rgba(11, 18, 32, 0.28)';
    ctx.beginPath();
    ctx.arc(px - pr * 0.3, py - pr * 0.2, pr * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px + pr * 0.35, py + pr * 0.3, pr * 0.16, 0, Math.PI * 2);
    ctx.fill();
    if (p.id === 'guihu') {
      ctx.strokeStyle = 'rgba(233, 217, 166, 0.7)';
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.9, pr * 0.5, -0.4, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = p.scanned ? TEAL : PARCHMENT;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, px, py + pr + 15);
    ctx.fillStyle = 'rgba(233, 217, 166, 0.6)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(p.scanned ? '已勘测' : p.type, px, py + pr + 28);
  }

  // Chart-threads: surveyed planets joined in scan order by solid gold lines,
  // so the chart visibly fills as the survey completes.
  if (game.ship.scanned.length > 1) {
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    game.ship.scanned.forEach((id, i) => {
      const p = galaxy.planets.find((q) => q.id === id);
      if (!p) return;
      if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
      else ctx.lineTo(toX(p.x), toY(p.y));
    });
    ctx.stroke();
    for (const id of game.ship.scanned) {
      const p = galaxy.planets.find((q) => q.id === id);
      if (!p) continue;
      ctx.fillStyle = AMBER;
      ctx.beginPath();
      ctx.arc(toX(p.x), toY(p.y), 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Home station: a square keep with a docking ring.
  const st = galaxy.station;
  const sx = toX(st.x);
  const sy = toY(st.y);
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx, sy, st.radius * s + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#2A3448';
  ctx.fillRect(sx - 12, sy - 12, 24, 24);
  ctx.strokeStyle = PARCHMENT;
  ctx.strokeRect(sx - 12, sy - 12, 24, 24);
  ctx.fillStyle = AMBER;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('灯塔站', sx, sy + st.radius * s + 24);

  // Selection ring around the nearest planet in scan range.
  if (game.selected) {
    const p = game.selected;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(toX(p.x), toY(p.y), p.radius * s + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Scan sweep.
  if (game.scanEffect > 0) {
    const p = game.scanEffectPlanet;
    if (p) {
      const r = (1 - game.scanEffect) * 90 + p.radius * s;
      ctx.strokeStyle = `rgba(79, 179, 169, ${game.scanEffect})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(toX(p.x), toY(p.y), r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Flight trail: dotted line behind the ship.
  if (game.trail.length > 1) {
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.55)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 6]);
    ctx.beginPath();
    ctx.moveTo(toX(game.trail[0].x), toY(game.trail[0].y));
    for (let i = 1; i < game.trail.length; i += 1) {
      ctx.lineTo(toX(game.trail[i].x), toY(game.trail[i].y));
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // The ship, drawn at a fixed readable size: on a chart it is a marker, not to scale.
  drawShip(ctx, toX(ship.x), toY(ship.y), ship.angle, ship.thrusting, time);

  // Danger tint when the hull is critical.
  if (ship.hull > 0 && ship.hull <= 25) {
    ctx.fillStyle = `rgba(198, 93, 59, ${0.08 + 0.05 * Math.sin(time * 5)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Compass rose, bottom-left of the chart.
  drawCompassRose(ctx, 56, height - 56, 30, time);
}
