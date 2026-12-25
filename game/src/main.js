// main.js — Salt & Signal game loop: movement, riding, interactions, particles.
// Wren crosses Brinewick on foot or by scooter, relighting its three signal towers.

import { WORLD, VIEW, TOWERS, PEOPLE, CELLS, SHELLS, BUILDINGS, isLand, distanceToRoad } from './world-data.js';
import { createQuestState, objective, talkToMara, collectCell, collectShell, repairTower, toast } from './quests.js';
import { buildTerrain, drawWorld, ZOOM } from './render-world.js';
import { drawHud, drawFullMap, drawTitle, dayTint } from './render-hud.js';
import { installInput, held, wasPressed, moveVector, endFrameInput, mouse } from './input.js';
import { wakeAudio, sfx, setEngine } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
buildTerrain();

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

const state = {
  mode: 'title',                       // title → play
  mapOpen: false,
  timeOfDay: 0.42,                     // late morning; a full cycle takes ~8 minutes
  player: { x: 1700, y: 1420, c: '#177e89', facing: 1, moving: false, walkPhase: 0, riding: false, vx: 0, vy: 0 },
  scooter: { x: 1790, y: 1445, facing: 1 },
  npcs: PEOPLE.map((p) => ({ ...p, facing: 1, moving: false, walkPhase: Math.random() * 6, tx: p.x, ty: p.y, wait: Math.random() * 3, line: 0 })),
  cells: CELLS.map((c) => ({ ...c, taken: false })),
  shells: SHELLS.map((s) => ({ ...s, taken: false })),
  quest: createQuestState(),
  cam: { x: 1700 - VIEW.w / ZOOM / 2, y: 1280 - VIEW.h / ZOOM / 2 },
  particles: [],
  prompt: null,
  dialogue: null,
  fireworkTimer: 0,
};

installInput(canvas, wakeAudio);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Screenshot presets (?shot=cover|map|quest|ride): real game states, posed for the camera.
function applyShot(name) {
  const q = state.quest, p = state.player;
  state.mode = 'play';
  state.shotMode = true; // islanders hold their pose for the camera
  if (name === 'cover') {
    Object.assign(p, { x: 1765, y: 1505, riding: true, facing: 1 });
    q.stage = 'repair'; q.cells = 5; q.shells = 7; q.towersLit = [true, false, false];
    state.cells.forEach((c, i) => { c.taken = i < 5; });
    state.timeOfDay = 0.68; // golden hour over the market
    const pose = (name, x, y) => { const n = state.npcs.find((v) => v.name === name); if (n) { n.x = x; n.y = y; } };
    pose('Mara the Keeper', 1595, 1345); pose('Pip', 1825, 1315); pose('Baker Ansel', 1605, 1210);
  } else if (name === 'map') {
    Object.assign(p, { x: 1500, y: 2060, riding: true, facing: 1 });
    q.stage = 'repair'; q.cells = 5; q.shells = 9; q.towersLit = [true, false, false];
    state.mapOpen = true;
    state.timeOfDay = 0.6;
  } else if (name === 'quest') {
    Object.assign(p, { x: 718, y: 1258, riding: false, facing: -1 });
    Object.assign(state.scooter, { x: 802, y: 1308, facing: -1 });
    q.stage = 'repair'; q.cells = 5; q.shells = 5;
    state.dialogue = { name: 'Mara the Keeper (radio)', line: 'That’s the West tower, Wren. Wake her up.' };
    state.timeOfDay = 0.3; // fresh morning light
  } else if (name === 'ride') {
    Object.assign(p, { x: 2605, y: 655, riding: true, facing: 1 });
    q.stage = 'repair'; q.cells = 6; q.shells = 12; q.towersLit = [true, true, false];
    state.timeOfDay = 0.79; // dusk gold by the windmill, fireflies out
    const tam = state.npcs.find((v) => v.name === 'Old Tam');
    if (tam) { tam.x = 2735; tam.y = 685; }
  }
  snapCamera();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot);

function snapCamera() {
  state.cam.x = clamp(state.player.x - VIEW.w / ZOOM / 2, 0, WORLD.w - VIEW.w / ZOOM);
  state.cam.y = clamp(state.player.y - VIEW.h / ZOOM / 2, 0, WORLD.h - VIEW.h / ZOOM);
}
const near = (a, x, y, r) => Math.hypot(a.x - x, a.y - y) < r;

function blocked(x, y) {
  if (!isLand(x, y) && !(x > 1450 && x < 1550 && y > 2080)) return true; // sea, except the dock
  for (const b of BUILDINGS)
    if (x > b.x - 8 && x < b.x + b.w + 8 && y > b.y + 6 && y < b.y + b.h + 10) return true;
  return false;
}

function burst(x, y, colour, n = 26, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70,
      life: 1, decay: 0.55 + Math.random() * 0.6, size: 2.5 + Math.random() * 3.5, colour,
    });
  }
}

function updatePlayer(dt) {
  const p = state.player;
  const mv = moveVector((p.x - state.cam.x) * ZOOM, (p.y - state.cam.y) * ZOOM);
  const sprint = held('shift');
  let speed = p.riding ? (sprint ? 615 : 435) : (sprint ? 345 : 238);
  const onRoad = distanceToRoad(p.x, p.y) < 42;
  if (p.riding) speed *= onRoad ? 1.16 : 0.8;
  else if (onRoad) speed *= 1.1;

  const accel = p.riding ? 5.5 : 11;
  p.vx += (mv.dx * speed - p.vx) * Math.min(1, accel * dt);
  p.vy += (mv.dy * speed - p.vy) * Math.min(1, accel * dt);
  const nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  if (!blocked(nx, p.y)) p.x = clamp(nx, 60, WORLD.w - 60); else p.vx = 0;
  if (!blocked(p.x, ny)) p.y = clamp(ny, 60, WORLD.h - 60); else p.vy = 0;

  const speedNow = Math.hypot(p.vx, p.vy);
  p.moving = speedNow > 26;
  if (Math.abs(p.vx) > 14) p.facing = p.vx > 0 ? 1 : -1;
  p.walkPhase += dt * (p.riding ? 0 : speedNow / 26);
  if (p.riding) { state.scooter.x = p.x; state.scooter.y = p.y; state.scooter.facing = p.facing; }

  if (p.moving && Math.random() < (p.riding ? 0.75 : 0.3)) {
    state.particles.push({
      x: p.x - p.facing * 22, y: p.y + 4, vx: -p.vx * 0.14, vy: -18 - Math.random() * 22,
      life: 0.75, decay: 1.5, size: 3 + Math.random() * 4, colour: onRoad ? '#d8c39a' : '#a8d5a2',
    });
  }
  setEngine(p.riding && p.moving, speedNow / 615);
}

function updateNpcs(dt, t) {
  if (state.shotMode) return;
  for (const npc of state.npcs) {
    if (npc.quest) { npc.moving = false; npc.facing = state.player.x >= npc.x ? 1 : -1; continue; }
    npc.wait -= dt;
    const d = Math.hypot(npc.tx - npc.x, npc.ty - npc.y);
    if (d < 12) {
      npc.moving = false;
      if (npc.wait <= 0) {
        npc.tx = npc.home[0] + (Math.random() - 0.5) * 340;
        npc.ty = npc.home[1] + (Math.random() - 0.5) * 260;
        npc.wait = 1.5 + Math.random() * 3;
      }
    } else {
      npc.moving = true;
      npc.x += ((npc.tx - npc.x) / d) * 62 * dt;
      npc.y += ((npc.ty - npc.y) / d) * 62 * dt;
      npc.facing = npc.tx >= npc.x ? 1 : -1;
      npc.walkPhase += dt * 6.5;
    }
  }
}

function updateInteractions() {
  const p = state.player, q = state.quest;
  state.prompt = null;
  let action = null;

  const towerIndex = TOWERS.findIndex((t, i) => !q.towersLit[i] && near(p, t.x, t.y, 130));
  const npc = state.npcs.find((n) => near(p, n.x, n.y, 92));

  if (towerIndex >= 0 && q.stage === 'repair') {
    state.prompt = `Repair the ${TOWERS[towerIndex].name}`;
    action = () => {
      if (repairTower(q, towerIndex)) {
        sfx.tower();
        burst(TOWERS[towerIndex].x, TOWERS[towerIndex].y - 250, '#2ee6a8', 60, 260);
        burst(TOWERS[towerIndex].x, TOWERS[towerIndex].y - 250, '#ffd166', 40, 200);
        if (q.stage === 'finale') { sfx.fanfare(); state.fireworkTimer = 14; }
      }
    };
  } else if (towerIndex >= 0) {
    state.prompt = 'This tower is dark — Mara in the market knows why';
    action = () => toast(q, '✕ No signal cells fitted yet. Find Mara in Brinewick Market.');
  } else if (npc && !p.riding) {
    state.prompt = `Talk to ${npc.name}`;
    action = () => {
      sfx.talk();
      state.dialogue = { name: npc.name, line: npc.lines[npc.line % npc.lines.length] };
      npc.line++;
      if (npc.quest) talkToMara(q);
    };
  } else if (!p.riding && near(p, state.scooter.x, state.scooter.y, 86)) {
    state.prompt = 'Ride the scooter 🏍️';
    action = () => { p.riding = true; sfx.mount(); toast(q, '🏍️ Roads are faster — follow the gold route.'); };
  } else if (p.riding) {
    // No standing prompt while riding — the controls bar already says E hops off.
    action = () => {
      p.riding = false;
      state.scooter.x = p.x - p.facing * 30; state.scooter.y = p.y + 14;
      p.x += p.facing * 34;
    };
  }

  if (action && wasPressed('e')) action();
  if (wasPressed('m')) state.mapOpen = !state.mapOpen;
  if (state.dialogue && (wasPressed('e') || Math.hypot(p.x - (npc?.x ?? -999), p.y - (npc?.y ?? -999)) > 220))
    if (!action) state.dialogue = null;
}

function updatePickups() {
  const p = state.player, q = state.quest;
  for (const c of state.cells) {
    if (!c.taken && near(p, c.x, c.y, 52)) {
      c.taken = true; collectCell(q); sfx.cell();
      burst(c.x, c.y - 20, '#ffb703', 22, 150);
    }
  }
  for (const s of state.shells) {
    if (!s.taken && near(p, s.x, s.y, 46)) {
      s.taken = true; collectShell(q); sfx.shell();
      burst(s.x, s.y - 12, '#ffd6f2', 14, 110);
    }
  }
}

function updateParticles(dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 130 * dt; p.life -= p.decay * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.fireworkTimer > 0) {
    state.fireworkTimer -= dt;
    if (Math.random() < 0.12) {
      const colours = ['#ffd166', '#ef476f', '#2ee6a8', '#4cc9f0', '#c77dff'];
      burst(state.player.x + (Math.random() - 0.5) * 900,
            state.player.y - 260 - Math.random() * 220,
            colours[Math.floor(Math.random() * colours.length)], 46, 240);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (state.mode === 'title') {
    if (wasPressed('enter') || mouse.down) {
      state.mode = 'play';
      state.quest.banner = {
        title: '⚓ SALT & SIGNAL',
        sub: 'Mara the Keeper waits in Brinewick Market — follow the gold route.',
        until: performance.now() + 4600,
      };
      sfx.talk();
    }
    updateNpcs(dt, t);
  } else if (!state.mapOpen) {
    state.timeOfDay = (state.timeOfDay + dt / 480) % 1;
    updatePlayer(dt);
    updateNpcs(dt, t);
    updateInteractions();
    updatePickups();
    updateParticles(dt);
  } else if (wasPressed('m') || wasPressed('escape')) {
    state.mapOpen = false;
  }

  // Camera glides after Wren with a little look-ahead.
  const lookX = state.player.vx * 0.32, lookY = state.player.vy * 0.32;
  const tx = clamp(state.player.x + lookX - VIEW.w / ZOOM / 2, 0, WORLD.w - VIEW.w / ZOOM);
  const ty = clamp(state.player.y + lookY - VIEW.h / ZOOM / 2, 0, WORLD.h - VIEW.h / ZOOM);
  state.cam.x += (tx - state.cam.x) * Math.min(1, 4.2 * dt);
  state.cam.y += (ty - state.cam.y) * Math.min(1, 4.2 * dt);

  const target = objective(state.quest);
  drawWorld(g, { ...state, target }, t);
  dayTint(g, state.timeOfDay);
  if (state.mode === 'title') drawTitle(g, t);
  else if (state.mapOpen) drawFullMap(g, state, t);
  else drawHud(g, state, t);

  endFrameInput();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
