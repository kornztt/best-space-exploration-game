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

function drawShip(ctx, x, y, angle, thrusting, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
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
