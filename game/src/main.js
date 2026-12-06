// Starlog: the game itself. State machine (title / play / paused / docked /
// victory / gameover), the frame loop, the HUD, the station menu and the win
// and lose paths. The canvas draws the chart; the side panels are plain DOM.
import { WORLD, SHIP, PLANETS, WIN, STATION } from './config.js';
import { buildGalaxy } from './galaxy.js';
import { createShip, stepShip, scanRange, nearestPlanet, nearestAnomaly, nearStation, asteroidDamage } from './ship.js';
import { createLog, addLog } from './log.js';
import { refuel, repair, sellAll, buyUpgrade, refuelCost, repairCost, sellValue } from './economy.js';
import { createInput, attachInput, wasPressed, clearPressed } from './input.js';
import { drawChart, whaleEye, WHALE, cometHead, COMET } from './render.js';
import * as audio from './audio.js';
import { hashSeed } from './random.js';
import { stageShot } from './shots.js';

const $ = (id) => document.getElementById(id);
const SOL_SECONDS = 60;

export function createGame(seed) {
  const galaxy = buildGalaxy(seed);
  const ship = createShip();
  const log = createLog();
  addLog(log, 1, '鹞鹰号离开灯塔站。长庚星域，八颗星球，等我一颗一颗写进这本手记。', 'note');
  return {
    seed,
    galaxy,
    ship,
    log,
    screen: 'title',
    sol: 1,
    elapsed: 0,
    time: 0,
    selected: null,
    selectedPlanet: null,
    scanEffect: 0,
    scanEffectPlanet: null,
    trail: [],
    message: '',
    messageUntil: 0,
    mining: null,
    flareAt: 75,
    flareWarned: false,
    overReason: '',
    won: false,
    docked: false,
    whaleSpotted: false,
    cometSpotted: false,
    cometPhase: 0,
    whalePhase: 0,
    whale: { x: 1800 + 520, y: 2650 },
  };
}

function showMessage(game, text, seconds) {
  game.message = text;
  game.messageUntil = game.elapsed + (seconds || 3);
}

function solOf(game) {
  return Math.floor(game.elapsed / SOL_SECONDS) + 1;
}

function checkWin(game) {
  if (game.won) return;
  const scanned = game.galaxy.planets.filter((p) => p.scanned).length;
  if (scanned >= WIN.planetsToChart && game.log.count >= WIN.logEntriesToWin) {
    game.won = true;
    game.screen = 'victory';
    addLog(game.log, solOf(game), '星图完成了。八颗星球，十二段手记，长庚星域从此有了名字。', 'win');
    audio.discoverySound();
  }
}

function gameOver(game, reason) {
  if (game.screen === 'gameover' || game.screen === 'victory') return;
  game.screen = 'gameover';
  game.overReason = reason;
  audio.damageSound();
}

export function scanPlanet(game) {
  const { planet, distance } = nearestPlanet(game.ship, game.galaxy);
  if (!planet || distance > scanRange(game.ship)) {
    showMessage(game, '扫描范围内没有星球，飞近一点再扫。', 2.5);
    return false;
  }
  game.ship.fuel = Math.max(0, game.ship.fuel - SHIP.scanCost);
  game.scanEffect = 1;
  game.scanEffectPlanet = planet;
  game.selectedPlanet = planet;
  audio.scanSound();
  if (!planet.scanned) {
    planet.scanned = true;
    game.ship.scanned.push(planet.id);
    addLog(game.log, solOf(game), `勘测${planet.name}：${planet.surveyNote}`, 'discovery');
    audio.discoverySound();
    showMessage(game, `发现 ${planet.name}：${planet.type}，已记入手记。`, 4);
  } else {
    showMessage(game, `${planet.name} 已勘测过，数据卡已更新。`, 2.5);
  }
  checkWin(game);
  return true;
}

export function startMining(game) {
  const { planet, distance } = nearestPlanet(game.ship, game.galaxy);
  if (!planet || distance > 60) {
    showMessage(game, '离星球太远，无法登陆采集。', 2.5);
    return false;
  }
  if (!planet.scanned) {
    showMessage(game, '先扫描这颗星球，再决定要不要下去挖。', 2.5);
    return false;
  }
  if (planet.mined >= 3) {
    showMessage(game, `${planet.name} 的矿脉已经枯竭。`, 2.5);
    return false;
  }
  if (game.ship.fuel < SHIP.mineFuel) {
    showMessage(game, '燃料不够一次登陆采集，回灯塔站补给。', 3);
    return false;
  }
  game.mining = { planet, t: 0 };
  return true;
}

function finishMining(game) {
  const { planet } = game.mining;
  game.mining = null;
  planet.mined += 1;
  game.ship.fuel = Math.max(0, game.ship.fuel - SHIP.mineFuel);
  game.ship.minerals[planet.mineral] += planet.richness;
  const label = { 'helium-3': '氦-3', 'water-ice': '水冰', iron: '铁镍矿', xenocrystal: '异晶' }[planet.mineral];
  addLog(game.log, solOf(game), `在${planet.name}挖到 ${planet.richness} 单位${label}。货舱又沉了一点，心里又踏实一点。`, 'note');
  audio.coinSound();
  showMessage(game, `采集完成：${label} +${planet.richness}`, 3);
  checkWin(game);
}

function updateWhale(game, dt) {
  const a = game.time * 0.05;
  const tx = game.ship.x + Math.cos(a) * WHALE.followRadius;
  const ty = game.ship.y + Math.sin(a) * WHALE.followRadius;
  const dx = tx - game.whale.x;
  const dy = ty - game.whale.y;
  const d = Math.hypot(dx, dy);
  const step = Math.min(d, WHALE.followSpeed * dt);
  if (d > 0) {
    game.whale.x += (dx / d) * step;
    game.whale.y += (dy / d) * step;
  }
}

function checkWhale(game) {
  if (game.whaleSpotted) return;
  const eye = whaleEye(game, game.time);
  const d = Math.hypot(game.ship.x - eye.x, game.ship.y - eye.y);
  if (d < WHALE.eyeRadius) {
    game.whaleSpotted = true;
    addLog(game.log, solOf(game), '星鲸目击：金色的星座鲸从船舷下游过，眼睛像一颗亮星。它看了鹞鹰号一眼，又游回深空。', 'discovery');
    game.ship.credits += WHALE.bonusCredits;
    audio.discoverySound();
    showMessage(game, `目击星鲸：金色星座鲸，赏金 +${WHALE.bonusCredits} 信用点。`, 4);
    checkWin(game);
  }
}

function checkComet(game) {
  if (game.cometSpotted) return;
  const head = cometHead(game, game.time);
  const d = Math.hypot(game.ship.x - head.x, game.ship.y - head.y);
  if (d < COMET.headRadius) {
    game.cometSpotted = true;
    addLog(game.log, solOf(game), '彗星目击：金色的彗星拖着长尾从船舷边扫过，尾巴亮得像有人在天上划了一道金线。', 'discovery');
    game.ship.credits += COMET.bonusCredits;
    audio.discoverySound();
    showMessage(game, `目击彗星：扫帚星划过长庚星域，赏金 +${COMET.bonusCredits} 信用点。`, 4);
    checkWin(game);
  }
}

function checkAnomaly(game) {  const { anomaly, distance } = nearestAnomaly(game.ship, game.galaxy);
  if (anomaly && distance < 70) {
    anomaly.found = true;
    addLog(game.log, solOf(game), `${anomaly.name}：${anomaly.text}`, 'discovery');
    game.ship.credits += 15;
    audio.discoverySound();
    showMessage(game, `异象记录：${anomaly.name}，赏金 +15 信用点。`, 4);
    checkWin(game);
  }
}

export function stepGame(game, dt, input) {
  if (game.screen !== 'play') return;
  game.elapsed += dt;
  game.time += dt;
  game.sol = solOf(game);
  const events = stepShip(game.ship, input, dt);
  if (events.includes('out-of-fuel')) {
    showMessage(game, '燃料耗尽！滑行回灯塔站，或者等死。', 4);
  }
  if (game.ship.thrusting) audio.startThrust();
  else audio.stopThrust();

  // Solar flare every ~75 s: a warning, then hull damage unless docked.
  if (!game.flareWarned && game.elapsed > game.flareAt - 8) {
    game.flareWarned = true;
    showMessage(game, '太阳风暴预警：8 秒后抵达，找掩护或回站。', 4);
  }
  if (game.elapsed > game.flareAt) {
    game.flareAt += 75;
    game.flareWarned = false;
    if (!game.docked) {
      game.ship.hull = Math.max(0, game.ship.hull - 6);
      addLog(game.log, game.sol, '太阳风暴扫过船体，装甲掉了 6 点。恒星发脾气的时候，谁都别在外面晃。', 'danger');
      audio.damageSound();
    }
  }

  const damage = asteroidDamage(game.ship, game.galaxy);
  if (damage > 0) {
    addLog(game.log, game.sol, '撞上小行星带，船体掉了 14 点。石头不长眼，下次绕开那条虚线环。', 'danger');
    audio.damageSound();
    showMessage(game, '撞上小行星！船体 -14', 3);
  }

  // Trail: keep the last 40 positions, one every 0.12 s.
  if (game.time - (game.trailLast || 0) > 0.12) {
    game.trailLast = game.time;
    game.trail.push({ x: game.ship.x, y: game.ship.y });
    if (game.trail.length > 40) game.trail.shift();
  }

  if (game.scanEffect > 0) game.scanEffect = Math.max(0, game.scanEffect - dt * 1.4);

  // Mining runs while the ship holds still near the planet.
  if (game.mining) {
    const { planet } = game.mining;
    const d = Math.hypot(game.ship.x - planet.x, game.ship.y - planet.y) - planet.radius;
    if (d > 80 || Math.hypot(game.ship.vx, game.ship.vy) > 40) {
      game.mining = null;
      showMessage(game, '采集被打断：船没停稳。', 2.5);
    } else {
      game.mining.t += dt;
      if (game.mining.t >= SHIP.mineSeconds) finishMining(game);
    }
  }

  checkAnomaly(game);
  updateWhale(game, dt);
  checkWhale(game);
  checkComet(game);

  // Selection: nearest planet inside scan range.
  const { planet, distance } = nearestPlanet(game.ship, game.galaxy);
  game.selected = planet && distance < scanRange(game.ship) ? planet : null;
  if (game.selected) game.selectedPlanet = game.selected;

  if (game.ship.hull <= 0) {
    gameOver(game, '船体解体。长庚星域多了一块残骸，少了一个勘测员。');
  } else if (game.ship.adrift && !nearStation(game.ship, game.galaxy)) {
    gameOver(game, '燃料耗尽，鹞鹰号漂流在长庚星域。手记停在了最后一页。');
  }
}

function stationMenu(game) {
  return {
    fuel: Math.round(game.ship.fuel),
    fuelMax: game.ship.fuelMax,
    hull: Math.round(game.ship.hull),
    hullMax: game.ship.hullMax,
    credits: game.ship.credits,
    refuelCost: refuelCost(game.ship),
    repairCost: repairCost(game.ship),
    sellValue: sellValue(game.ship),
  };
}

// ---- DOM wiring: the frame loop and every button. ----

export function startApp() {
  const params = new URLSearchParams(window.location.search);
  const seed = hashSeed(params.get('seed') || '1');
  const game = createGame(seed);
  window.__starlog = { game, scanPlanet, startMining, refuel, repair, sellAll, buyUpgrade };

  const canvas = $('chart-canvas');
  const ctx = canvas.getContext('2d');
  const input = createInput();
  attachInput(input, window);

  const view = { x: game.ship.x, y: game.ship.y, scale: 0.3 };
  let last = performance.now();

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.max(320, Math.round(rect.width * dpr));
    canvas.height = Math.max(320, Math.round(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas._cssWidth = rect.width;
    canvas._cssHeight = rect.height;
  }
  window.addEventListener('resize', resize);
  resize();

  function camera() {
    const w = canvas._cssWidth;
    const h = canvas._cssHeight;
    const targetX = game.ship.x;
    const targetY = game.ship.y;
    view.x += (targetX - view.x) * 0.08;
    view.y += (targetY - view.y) * 0.08;
    // Keep the view inside the world.
    const halfW = w / 2 / view.scale;
    const halfH = h / 2 / view.scale;
    view.x = Math.max(halfW, Math.min(WORLD.width - halfW, view.x));
    view.y = Math.max(halfH, Math.min(WORLD.height - halfH, view.y));
  }

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas._cssWidth, canvas._cssHeight);
    drawChart(ctx, game, view, game.time, canvas._cssWidth, canvas._cssHeight);
  }

  function updateHud() {
    const s = game.ship;
    $('hud-sol').textContent = `Sol ${game.sol}`;
    const scanned = game.galaxy.planets.filter((p) => p.scanned).length;
    // Constellation ribbon: 8 planet dots joined by a gold thread, surveyed
    // ones filled — the chart's progress, readable in every screenshot.
    const dots = game.galaxy.planets
      .map((p, i) => {
        const cx = 10 + i * 18;
        const fill = p.scanned ? '#e8b84b' : 'none';
        return `<circle cx="${cx}" cy="8" r="4.5" fill="${fill}" stroke="#e8b84b" stroke-width="1.2"/>`;
      })
      .join('');
    $('hud-chart').innerHTML =
      `<svg class="ribbon-whale" viewBox="0 0 24 16" aria-hidden="true"><path d="M2 10 Q7 3 12 8 Q17 12 22 7 L20 5 Q15 9 11 6 Q7 3 3 8 Z" fill="#e8b84b"/><circle cx="18" cy="7" r="1.4" fill="#0b1220"/></svg>` +
      `<svg class="ribbon-thread" viewBox="0 0 146 16" aria-hidden="true"><line x1="10" y1="8" x2="136" y2="8" stroke="#e8b84b" stroke-width="1.2" opacity="0.55"/>${dots}</svg>` +
      `<span>星图 ${scanned}/8</span>`;
    $('hud-credits').textContent = `${s.credits} 信用点`;
    $('fuel-num').textContent = `${Math.round(s.fuel)} / ${s.fuelMax}`;
    $('fuel-bar').style.width = `${(s.fuel / s.fuelMax) * 100}%`;
    $('fuel-bar').classList.toggle('low', s.fuel / s.fuelMax < 0.25);
    $('hull-num').textContent = `${Math.round(s.hull)} / ${s.hullMax}`;
    $('hull-bar').style.width = `${(s.hull / s.hullMax) * 100}%`;
    $('hull-bar').classList.toggle('low', s.hull / s.hullMax < 0.25);
    const labels = { 'helium-3': '氦-3', 'water-ice': '水冰', iron: '铁镍矿', xenocrystal: '异晶' };
    $('cargo-list').innerHTML = Object.keys(labels)
      .map((k) => `<li><span>${labels[k]}</span><b>${s.minerals[k]}</b></li>`)
      .join('');
    $('log-list').innerHTML = game.log.entries
      .map((e) => `<li class="kind-${e.kind}"><span class="log-sol">Sol ${e.sol}</span><span class="log-text">${escapeHtml(e.text)}</span></li>`)
      .join('');
    $('log-count').textContent = `${game.log.count} 条`;
    const msg = $('message');
    if (game.message && game.elapsed < game.messageUntil) {
      msg.textContent = game.message;
      msg.classList.remove('hidden');
    } else {
      msg.classList.add('hidden');
    }
    // Planet data card.
    const card = $('planet-card');
    const p = game.selectedPlanet;
    if (p) {
      card.classList.remove('hidden');
      $('card-name').textContent = `${p.name} · ${p.latin}`;
      $('card-type').textContent = p.type;
      $('card-rows').innerHTML = [
        ['直径', `${p.diameterKm.toLocaleString('en-US')} km`],
        ['公转周期', `${p.orbitDays.toLocaleString('en-US')} 天`],
        ['平均温度', `${p.tempC} °C`],
        ['大气', p.atmosphere],
        ['主矿物', labels[p.mineral]],
        ['状态', p.scanned ? (p.mined >= 3 ? '已勘测 · 矿脉枯竭' : `已勘测 · 可采 ${3 - p.mined} 次`) : '未勘测'],
      ].map(([k, v]) => `<li><span>${k}</span><b>${v}</b></li>`).join('');
      $('card-note').textContent = p.scanned ? p.surveyNote : '靠近后按 E 扫描，看看这颗星球藏着什么。';
    } else {
      card.classList.add('hidden');
    }
    // Action bar.
    const near = nearStation(game.ship, game.galaxy);
    $('btn-dock').classList.toggle('hidden', !near || game.screen !== 'play');
    $('btn-scan').disabled = game.screen !== 'play';
    $('btn-mine').disabled = game.screen !== 'play';
    $('mine-progress').classList.toggle('hidden', !game.mining);
    if (game.mining) {
      $('mine-fill').style.width = `${(game.mining.t / SHIP.mineSeconds) * 100}%`;
    }
    // Station menu numbers.
    if (game.screen === 'docked') {
      const m = stationMenu(game);
      $('st-fuel').textContent = `${m.fuel} / ${m.fuelMax}`;
      $('st-hull').textContent = `${m.hull} / ${m.hullMax}`;
      $('st-credits').textContent = `${m.credits}`;
      $('btn-refuel').textContent = m.refuelCost > 0 ? `加满燃料（${m.refuelCost} 信用点）` : '油箱已满';
      $('btn-refuel').disabled = m.refuelCost <= 0 || m.credits < m.refuelCost;
      $('btn-repair').textContent = m.repairCost > 0 ? `修理船体（${m.repairCost} 信用点）` : '船体完好';
      $('btn-repair').disabled = m.repairCost <= 0 || m.credits < m.repairCost;
      $('btn-sell').textContent = m.sellValue > 0 ? `出售全部矿物（+${m.sellValue} 信用点）` : '货舱是空的';
      $('btn-sell').disabled = m.sellValue <= 0;
      for (const key of ['tank', 'scanner', 'plating']) {
        const btn = $(`btn-up-${key}`);
        btn.disabled = game.ship.upgrades[key] || game.ship.credits < { tank: 40, scanner: 30, plating: 35 }[key];
        btn.textContent = game.ship.upgrades[key] ? '已安装' : btn.dataset.label;
      }
    }
    // Screen overlays.
    for (const name of ['title', 'pause', 'docked', 'victory', 'gameover']) {
      $(`screen-${name}`).classList.toggle('hidden', game.screen !== name);
    }
    if (game.screen === 'victory') {
      $('victory-stats').textContent = `星图 8/8 · 手记 ${game.log.count} 条 · 用时 Sol ${game.sol} · 信用点 ${game.ship.credits}`;
    }
    if (game.screen === 'gameover') {
      $('gameover-reason').textContent = game.overReason;
      $('gameover-stats').textContent = `星图 ${scanned}/8 · 手记 ${game.log.count} 条 · Sol ${game.sol}`;
    }
  }

  function setScreen(name) {
    game.screen = name;
    if (name === 'play') audio.clickSound();
    updateHud();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (game.screen === 'play') {
      stepGame(game, dt, input);
      if (wasPressed(input, 'KeyE')) scanPlanet(game);
      if (wasPressed(input, 'KeyF')) startMining(game);
      if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) setScreen('pause');
      if (wasPressed(input, 'KeyM')) {
        audio.setMuted(!audio.isMuted());
        $('btn-mute').textContent = audio.isMuted() ? '音效：关' : '音效：开';
      }
      if (wasPressed(input, 'KeyQ') && nearStation(game.ship, game.galaxy)) {
        game.docked = true;
        setScreen('docked');
        addLog(game.log, game.sol, '回到灯塔站。热水、热饭、满油——在深空里，这就是家。', 'station');
      }
    } else if (game.screen === 'pause' && (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape'))) {
      setScreen('play');
    }
    clearPressed(input);
    camera();
    draw();
    updateHud();
    requestAnimationFrame(frame);
  }

  function bind(id, fn) {
    $(id).addEventListener('click', () => {
      audio.clickSound();
      fn();
    });
  }

  bind('btn-start', () => {
    setScreen('play');
    $('help-box').classList.add('hidden');
  });
  bind('btn-help', () => $('help-box').classList.toggle('hidden'));
  bind('btn-resume', () => setScreen('play'));
  bind('btn-restart-pause', () => location.reload());
  bind('btn-restart-over', () => location.reload());
  bind('btn-restart-win', () => location.reload());
  bind('btn-mute', () => {
    audio.setMuted(!audio.isMuted());
    $('btn-mute').textContent = audio.isMuted() ? '音效：关' : '音效：开';
  });
  bind('btn-scan', () => scanPlanet(game));
  bind('btn-mine', () => startMining(game));
  bind('btn-dock', () => {
    game.docked = true;
    setScreen('docked');
    addLog(game.log, game.sol, '回到灯塔站。热水、热饭、满油——在深空里，这就是家。', 'station');
  });
  bind('btn-undock', () => {
    game.docked = false;
    setScreen('play');
  });
  bind('btn-refuel', () => {
    const r = refuel(game.ship);
    if (r.ok) {
      addLog(game.log, game.sol, `在灯塔站加满燃料，花了 ${r.cost} 信用点。油箱满了，心也满了。`, 'station');
      audio.coinSound();
    }
    updateHud();
  });
  bind('btn-repair', () => {
    const r = repair(game.ship);
    if (r.ok) {
      addLog(game.log, game.sol, `船体修好了，花了 ${r.cost} 信用点。焊枪的味道散了，又是一条好船。`, 'station');
      audio.coinSound();
    }
    updateHud();
  });
  bind('btn-sell', () => {
    const r = sellAll(game.ship);
    if (r.ok) {
      addLog(game.log, game.sol, `卖掉一船矿物，进账 ${r.value} 信用点。勘测员的工资，都是从石头里抠出来的。`, 'station');
      audio.coinSound();
    }
    updateHud();
  });
  for (const key of ['tank', 'scanner', 'plating']) {
    bind(`btn-up-${key}`, () => {
      const r = buyUpgrade(game.ship, key);
      if (r.ok) {
        addLog(game.log, game.sol, `装上了${r.name}，花了 ${r.cost} 信用点。船又变强了一点。`, 'station');
        audio.coinSound();
      }
      updateHud();
    });
  }

  // Screenshot mode: stage a real played-forward scene, draw it once, stop.
  const shot = params.get('shot');
  if (shot) {
    const screen = stageShot(shot, game);
    game.screen = screen;
    resize();
    camera();
    view.x = game.ship.x;
    view.y = game.ship.y;
    draw();
    updateHud();
    document.title = `STARLOG shot ${shot}`;
    return { game };
  }

  updateHud();
  requestAnimationFrame(frame);
  return { game };
}

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

if (typeof document !== 'undefined') startApp();
