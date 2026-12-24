// render-hud.js — everything drawn over the world: quest panel, minimap, compass,
// dialogue, banners, the title screen and the full island map (M).

import { WORLD, VIEW, LANDMARKS, TOWERS, ROADS, landField } from './world-data.js';
import { objective, elapsedLabel, score, CELLS_NEEDED } from './quests.js';

function panel(g, x, y, w, h, fill = 'rgba(10,34,48,.86)') {
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
  g.strokeStyle = 'rgba(255,209,102,.65)'; g.lineWidth = 2; g.stroke();
}
function text(g, str, x, y, size = 18, colour = '#fff7e0', align = 'left', weight = 700) {
  g.font = `${weight} ${size}px Georgia, serif`;
  g.fillStyle = colour; g.textAlign = align;
  g.fillText(str, x, y);
}

export function drawHud(g, state, t) {
  const { player, quest } = state;
  const obj = objective(quest);

  // Quest panel, top-left.
  panel(g, 18, 16, 430, 118);
  text(g, '⚓ SALT & SIGNAL', 36, 46, 21, '#ffd166');
  text(g, `⭐ ${obj.title}`, 36, 76, 19, '#ffffff');
  text(g, obj.text, 36, 102, 16, '#cfe8f2', 'left', 400);
  if (obj.x != null) {
    const d = Math.round(Math.hypot(obj.x - player.x, obj.y - player.y) / 10);
    text(g, `➤ ${d} m`, 430, 76, 18, '#ffd166', 'right');
  }

  // Counters, under the quest panel.
  panel(g, 18, 144, 430, 46);
  const towers = quest.towersLit.map((lit) => lit ? '📡' : '✕').join(' ');
  text(g, `${towers}   🔋 ${quest.cells}/${CELLS_NEEDED}   🐚 ${quest.shells}/20   ⏱ ${elapsedLabel(quest)}   🏆 ${score(quest)}`,
       36, 174, 18, '#ffffff');

  drawCompass(g, state);
  drawMinimap(g, state, t);

  // Controls bar.
  panel(g, 18, VIEW.h - 52, 760, 38, 'rgba(10,34,48,.72)');
  text(g, player.riding
    ? '🏍️ Riding — WASD / mouse steer · SHIFT boost · E hop off · M map'
    : '🚶 WASD / arrows / hold mouse to walk · SHIFT run · E talk / ride / repair · M map',
    34, VIEW.h - 27, 16.5, '#eaf6fb', 'left', 400);

  // Interaction prompt.
  if (state.prompt) {
    const label = `[ E ]  ${state.prompt}`;
    g.font = '700 20px Georgia, serif';
    const w = g.measureText(label).width + 36;
    panel(g, VIEW.w / 2 - w / 2, VIEW.h - 118, w, 44, 'rgba(120,60,10,.92)');
    text(g, label, VIEW.w / 2, VIEW.h - 89, 20, '#ffffff', 'center');
  }

  // Toast + banner.
  const now = performance.now();
  if (quest.toast && now < quest.toast.until) {
    g.font = '700 21px Georgia, serif';
    const w = g.measureText(quest.toast.text).width + 40;
    panel(g, VIEW.w / 2 - w / 2, 150, w, 44, 'rgba(8,80,60,.92)');
    text(g, quest.toast.text, VIEW.w / 2, 179, 21, '#ffffff', 'center');
  }
  if (quest.banner && now < quest.banner.until) {
    const fade = Math.min(1, (quest.banner.until - now) / 700);
    g.globalAlpha = fade;
    panel(g, VIEW.w / 2 - 420, 216, 840, 104, 'rgba(10,34,48,.9)');
    text(g, quest.banner.title, VIEW.w / 2, 262, 34, '#ffd166', 'center');
    text(g, quest.banner.sub, VIEW.w / 2, 296, 18, '#eaf6fb', 'center', 400);
    g.globalAlpha = 1;
  }

  // Dialogue box.
  if (state.dialogue) {
    panel(g, 190, VIEW.h - 216, 900, 92, 'rgba(20,26,40,.94)');
    text(g, state.dialogue.name, 222, VIEW.h - 182, 20, '#ffd166');
    text(g, `“${state.dialogue.line}”`, 222, VIEW.h - 148, 20, '#ffffff', 'left', 400);
  }
}

function drawCompass(g, state) {
  const { player } = state;
  const obj = objective(state.quest);
  panel(g, VIEW.w / 2 - 150, 16, 300, 40, 'rgba(10,34,48,.72)');
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  dirs.forEach((d, i) => {
    const x = VIEW.w / 2 - 126 + i * 36;
    text(g, d, x, 43, d.length === 1 ? 19 : 14, d === 'N' ? '#ffd166' : '#cfe8f2', 'center');
  });
  if (obj.x != null) {
    const ang = Math.atan2(obj.x - player.x, -(obj.y - player.y)); // 0 = north
    const x = VIEW.w / 2 + (ang / Math.PI) * 126;
    text(g, '▼', Math.max(VIEW.w / 2 - 138, Math.min(VIEW.w / 2 + 138, x)), 60, 16, '#ffbe28', 'center');
  }
}

let mapCache = null;
function islandThumbnail(w, h) {
  if (mapCache && mapCache.width === w) return mapCache;
  mapCache = document.createElement('canvas');
  mapCache.width = w; mapCache.height = h;
  const g = mapCache.getContext('2d');
  const sx = w / WORLD.w, sy = h / WORLD.h;
  g.fillStyle = '#22779c'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) {
    const f = landField(x / sx, y / sy);
    if (f <= 0) continue;
    g.fillStyle = f < 0.04 ? '#ecd9a0' : '#69b06a';
    g.fillRect(x, y, 3, 3);
  }
  g.strokeStyle = '#e8d9ae'; g.lineWidth = Math.max(2, w / 220); g.lineJoin = 'round';
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => i ? g.lineTo(x * sx, y * sy) : g.moveTo(x * sx, y * sy));
    g.stroke();
  }
  return mapCache;
}

function drawMinimap(g, state, t) {
  const { player, quest } = state;
  const w = 272, h = 200, x = VIEW.w - w - 18, y = 16;
  panel(g, x - 6, y - 6, w + 12, h + 40);
  text(g, '🗺️ BRINEWICK ISLAND', x + w / 2, y + h + 26, 15, '#ffd166', 'center');
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 10); g.clip();
  g.drawImage(islandThumbnail(w, h), x, y);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  // Route to the objective.
  const obj = objective(quest);
  if (obj.x != null) {
    g.strokeStyle = '#ffbe28'; g.lineWidth = 3; g.setLineDash([7, 6]);
    g.lineDashOffset = -t * 26;
    g.beginPath(); g.moveTo(x + player.x * sx, y + player.y * sy);
    g.lineTo(x + obj.x * sx, y + obj.y * sy); g.stroke(); g.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    g.fillStyle = '#fff7e0';
    g.beginPath(); g.arc(x + lm.x * sx, y + lm.y * sy, 3.5, 0, 7); g.fill();
  }
  TOWERS.forEach((tower, i) => {
    g.font = '15px system-ui'; g.textAlign = 'center';
    g.fillText(quest.towersLit[i] ? '📡' : '✕', x + tower.x * sx, y + tower.y * sy + 5);
  });
  if (obj.x != null) {
    g.font = '19px system-ui'; g.textAlign = 'center';
    g.fillText('⭐', x + obj.x * sx, y + obj.y * sy - 4 + Math.sin(t * 4) * 3);
  }
  // Wren.
  g.fillStyle = '#e4572e';
  g.beginPath(); g.arc(x + player.x * sx, y + player.y * sy, 6.5, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.stroke();
  g.restore();
}

export function drawFullMap(g, state, t) {
  const { player, quest } = state;
  g.fillStyle = 'rgba(6,26,38,.88)'; g.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 940, h = 606, x = (VIEW.w - w) / 2, y = 46;
  panel(g, x - 10, y - 10, w + 20, h + 20, 'rgba(10,34,48,.96)');
  g.save();
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.clip();
  g.drawImage(islandThumbnail(w, h), x, y);
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const obj = objective(quest);
  if (obj.x != null) {
    g.strokeStyle = '#ffbe28'; g.lineWidth = 5; g.setLineDash([14, 11]);
    g.lineDashOffset = -t * 40;
    g.beginPath(); g.moveTo(x + player.x * sx, y + player.y * sy);
    g.lineTo(x + obj.x * sx, y + obj.y * sy); g.stroke(); g.setLineDash([]);
  }
  g.restore();
  for (const lm of LANDMARKS) {
    const lx = x + lm.x * sx, ly = y + lm.y * sy;
    g.font = '24px system-ui'; g.textAlign = 'center';
    g.fillText(lm.icon, lx, ly);
    text(g, lm.name, lx, ly + 24, 16, '#ffffff', 'center');
  }
  TOWERS.forEach((tower, i) => {
    const tx = x + tower.x * sx, ty = y + tower.y * sy;
    g.font = '28px system-ui'; g.textAlign = 'center';
    g.fillText(quest.towersLit[i] ? '📡' : '✕', tx, ty);
    text(g, tower.name, tx, ty + 26, 16, quest.towersLit[i] ? '#2ee6a8' : '#ff9a9a', 'center');
  });
  if (obj.x != null) {
    g.font = '34px system-ui'; g.textAlign = 'center';
    g.fillText('⭐', x + obj.x * sx, y + obj.y * sy - 16 + Math.sin(t * 4) * 4);
  }
  const px = x + player.x * sx, py = y + player.y * sy;
  g.fillStyle = '#e4572e'; g.beginPath(); g.arc(px, py, 11, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 3.5; g.stroke();
  text(g, 'WREN — you are here', px, py - 20, 17, '#ffd166', 'center');
  text(g, '🗺️ BRINEWICK ISLAND — press M to close', VIEW.w / 2, 36, 24, '#ffd166', 'center');
  text(g, `⭐ ${obj.title}: ${obj.text}`, VIEW.w / 2, VIEW.h - 18, 18, '#ffffff', 'center');
}

export function drawTitle(g, t) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, 'rgba(8,40,60,.25)');
  grad.addColorStop(0.55, 'rgba(8,40,60,.45)');
  grad.addColorStop(1, 'rgba(6,26,38,.88)');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW.w, VIEW.h);
  text(g, '⚓  S A L T   &   S I G N A L  📡', VIEW.w / 2, 168, 64, '#fff7e0', 'center');
  text(g, 'An open-world island adventure — walk it, ride it, relight it.', VIEW.w / 2, 216, 24, '#ffd166', 'center', 400);
  panel(g, VIEW.w / 2 - 430, 262, 860, 196, 'rgba(10,34,48,.88)');
  const lines = [
    '🌩️  A storm knocked Brinewick’s three signal towers dark.',
    '🔋  You are Wren, the signal runner. Gather 5 signal cells,',
    '🏍️  ride your scooter the length of the island, and wake',
    '📡  the West, North and East towers before the boats come home.',
    '🐚  Golden shells, gossiping islanders and one very smug lighthouse await.',
  ];
  lines.forEach((line, i) => text(g, line, VIEW.w / 2, 306 + i * 34, 20, '#eaf6fb', 'center', 400));
  const pulse = 0.72 + 0.28 * Math.sin(t * 3.4);
  g.globalAlpha = pulse;
  text(g, '▶  Press ENTER or click to play', VIEW.w / 2, 540, 30, '#ffd166', 'center');
  g.globalAlpha = 1;
  text(g, 'WASD / arrows / mouse — move · SHIFT — run & boost · E — talk, ride, repair · M — island map',
       VIEW.w / 2, 596, 18, '#cfe8f2', 'center', 400);
}

// Gentle day cycle: dawn gold, noon clear, dusk amber, night blue (never pitch black).
export function dayTint(g, timeOfDay) {
  const stops = [
    [0.0, 'rgba(20,30,80,.34)'], [0.22, 'rgba(255,150,60,.20)'], [0.38, 'rgba(255,220,150,.05)'],
    [0.62, 'rgba(255,200,120,.08)'], [0.78, 'rgba(255,120,50,.24)'], [0.92, 'rgba(20,30,80,.32)'],
    [1.0, 'rgba(20,30,80,.34)'],
  ];
  const parse = (s) => s.match(/[\d.]+/g).map(Number);
  for (let i = 0; i < stops.length - 1; i++) {
    const [t0, c0] = stops[i], [t1, c1] = stops[i + 1];
    if (timeOfDay >= t0 && timeOfDay <= t1) {
      const f = (timeOfDay - t0) / (t1 - t0);
      const a = parse(c0), b = parse(c1);
      const mix = a.map((v, k) => v + (b[k] - v) * f);
      g.fillStyle = `rgba(${mix[0]|0},${mix[1]|0},${mix[2]|0},${mix[3].toFixed(3)})`;
      g.fillRect(0, 0, VIEW.w, VIEW.h);
      return;
    }
  }
}
