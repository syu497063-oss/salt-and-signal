// render-world.js — draws Brinewick: terrain, roads, landmarks, people, the route.
// Terrain is pre-rendered once to an offscreen canvas; everything alive draws per frame.

import {
  WORLD, VIEW, LANDMARKS, TOWERS, ROADS, BUILDINGS, STALLS,
  scatterTrees, scatterRocksAndFlowers, landField, seededRandom,
} from './world-data.js';

export const ZOOM = 0.82; // camera pulls back so landmarks and horizon read at a glance
const trees = scatterTrees();
const { rocks, flowers } = scatterRocksAndFlowers();
let terrain = null;

export function buildTerrain() {
  terrain = document.createElement('canvas');
  terrain.width = WORLD.w; terrain.height = WORLD.h;
  const g = terrain.getContext('2d');
  const rnd = seededRandom(4242);

  // Sea, deepening toward the edges.
  const sea = g.createRadialGradient(WORLD.w / 2, WORLD.h / 2, 500, WORLD.w / 2, WORLD.h / 2, 2100);
  sea.addColorStop(0, '#3fa7c4'); sea.addColorStop(0.65, '#22779c'); sea.addColorStop(1, '#155e80');
  g.fillStyle = sea; g.fillRect(0, 0, WORLD.w, WORLD.h);

  // Land in tiles: sand at the coast, meadow greens inland, dark under the pines.
  const step = 26;
  for (let y = 0; y < WORLD.h; y += step) {
    for (let x = 0; x < WORLD.w; x += step) {
      const f = landField(x + step / 2, y + step / 2);
      if (f <= -0.11) continue;
      if (f < -0.035) g.fillStyle = '#57aec9';                       // shallow shelf
      else if (f < 0.035) g.fillStyle = '#f0dda6';                   // beach
      else if (f < 0.075) g.fillStyle = '#d3e6a4';                   // dune grass
      else {
        const forest = Math.hypot(x - 980, y - 760) < 480;
        const n = rnd();
        g.fillStyle = forest ? (n < 0.4 ? '#3e7d4e' : n < 0.75 ? '#35704a' : '#478a55')
                             : (n < 0.35 ? '#69b06a' : n < 0.65 ? '#5da562' : n < 0.88 ? '#79ba72' : '#8cc47c');
      }
      g.fillRect(x, y, step + 1, step + 1);
    }
  }

  // Sunlit meadow patches and darker grass drifts, for colour depth.
  for (let i = 0; i < 150; i++) {
    const x = 200 + rnd() * (WORLD.w - 400), y = 200 + rnd() * (WORLD.h - 400);
    if (landField(x, y) < 0.09) continue;
    g.fillStyle = i % 3 ? 'rgba(255,238,160,.10)' : 'rgba(30,90,50,.10)';
    g.beginPath(); g.ellipse(x, y, 90 + rnd() * 190, 45 + rnd() * 80, rnd() * 3, 0, 7); g.fill();
  }
  // Foam lace along the shoreline.
  g.fillStyle = 'rgba(255,255,255,.55)';
  for (let y = 8; y < WORLD.h; y += 17) {
    for (let x = 8; x < WORLD.w; x += 17) {
      const f = landField(x, y);
      if (f > -0.045 && f < 0.012 && rnd() < 0.75) {
        g.beginPath(); g.ellipse(x, y, 9 + rnd() * 8, 3.5, rnd() * 3, 0, 7); g.fill();
      }
    }
  }

  // Mirror Lake, with a pale shore.
  g.fillStyle = '#e8dcae';
  g.beginPath(); g.ellipse(2260, 980, 300, 190, -0.25, 0, 7); g.fill();
  const lake = g.createRadialGradient(2260, 980, 40, 2260, 980, 300);
  lake.addColorStop(0, '#8fd3e8'); lake.addColorStop(1, '#3f96bd');
  g.fillStyle = lake;
  g.beginPath(); g.ellipse(2260, 980, 278, 170, -0.25, 0, 7); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const lx = 2050 + rnd() * 420, ly = 880 + rnd() * 200;
    g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 22 + rnd() * 30, ly); g.stroke();
  }

  // Hollow Farm crop fields.
  const fields = ['#d9b45b', '#a8c256', '#c98f4e', '#8fbf6a'];
  fields.forEach((c, i) => {
    const fx = 2320 + (i % 2) * 330, fy = 1420 + Math.floor(i / 2) * 250;
    g.fillStyle = c; g.fillRect(fx, fy, 310, 230);
    g.strokeStyle = 'rgba(90,60,20,.35)'; g.lineWidth = 3;
    for (let r = 12; r < 230; r += 24) { g.beginPath(); g.moveTo(fx, fy + r); g.lineTo(fx + 310, fy + r); g.stroke(); }
  });

  // Market square cobbles.
  g.fillStyle = '#d8c39a';
  g.beginPath(); g.ellipse(1700, 1280, 330, 250, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(120,90,50,.25)'; g.lineWidth = 2;
  for (let r = 40; r < 330; r += 42) { g.beginPath(); g.ellipse(1700, 1280, r, r * 0.76, 0, 0, 7); g.stroke(); }

  // Roads: pale dirt with a darker worn centre and dashed middle line.
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [width, colour, dash] of [[74, 'rgba(70,90,50,.28)', []], [64, '#cbb27f', []], [50, '#bfa06e', []], [5, '#f5e6bd', [26, 22]]]) {
    g.strokeStyle = colour; g.lineWidth = width; g.setLineDash(dash);
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
      g.stroke();
    }
  }
  g.setLineDash([]);

  // Flowers and rocks baked in; trees stay dynamic for depth sorting.
  for (const f of flowers) { g.fillStyle = f.c; g.beginPath(); g.arc(f.x, f.y, 3.4, 0, 7); g.fill(); }
  for (const r of rocks) {
    g.fillStyle = '#9aa3a8'; g.beginPath(); g.ellipse(r.x, r.y, 16 * r.s, 11 * r.s, 0.4, 0, 7); g.fill();
    g.fillStyle = '#b8c0c4'; g.beginPath(); g.ellipse(r.x - 4 * r.s, r.y - 4 * r.s, 9 * r.s, 6 * r.s, 0.4, 0, 7); g.fill();
  }
  return terrain;
}

// ---------- small helpers ----------
let viewCam = { x: 0, y: 0 };
function pill(g, x, y, text, fill = 'rgba(12,38,52,.82)', colour = '#fff7e0', size = 17) {
  g.font = `700 ${size}px Georgia, serif`;
  const w = g.measureText(text).width + 22;
  // Keep name plates out from under the HUD panels and off the screen edges.
  const sx = (x - viewCam.x) * ZOOM, sy = (y - viewCam.y) * ZOOM, half = (w / 2) * ZOOM;
  if (sx - half < 4 || sx + half > VIEW.w - 4 || sy < 30 || sy > VIEW.h - 8) return;
  if (sx + half > 10 && sx - half < 462 && sy < 208) return;              // quest panel
  if (sx + half > 482 && sx - half < 798 && sy < 76) return;              // compass
  if (sx + half > 976 && sy < 278) return;                                // minimap
  if (sx - half < 792 && sy > VIEW.h - 66) return;                        // controls bar
  g.fillStyle = 'rgba(10,30,25,.35)';
  g.beginPath(); g.roundRect(x - w / 2 + 3, y - size - 3, w, size + 14, 9); g.fill();
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(x - w / 2, y - size - 7, w, size + 14, 9); g.fill();
  g.strokeStyle = 'rgba(255,240,200,.45)'; g.lineWidth = 1.6; g.stroke();
  g.fillStyle = colour; g.textAlign = 'center';
  g.fillText(text, x, y + 2);
}
function shadow(g, x, y, rx, ry = rx * 0.32) {
  g.fillStyle = 'rgba(20,45,35,.16)';
  g.beginPath(); g.ellipse(x + rx * 0.22, y + 3, rx * 1.18, ry * 1.25, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(20,40,30,.30)';
  g.beginPath(); g.ellipse(x + rx * 0.1, y, rx, ry, 0, 0, 7); g.fill();
}

// ---------- structures ----------
function drawLighthouse(g, x, y, t) {
  shadow(g, x, y + 6, 62);
  for (let i = 0; i < 5; i++) {
    const wTop = 30 - i * 3, wBot = 34 - i * 3, yy = y - i * 44;
    g.fillStyle = i % 2 ? '#f4f1e6' : '#d64541';
    g.beginPath();
    g.moveTo(x - wBot, yy); g.lineTo(x + wBot, yy);
    g.lineTo(x + wTop, yy - 44); g.lineTo(x - wTop, yy - 44);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#274156';
  for (const wy of [-70, -150, -215]) g.fillRect(x - 7, y + wy, 14, 20);
  g.fillStyle = '#274156'; g.fillRect(x - 24, y - 248, 48, 14);
  const lampGlow = g.createRadialGradient(x, y - 262, 2, x, y - 262, 120);
  lampGlow.addColorStop(0, 'rgba(255,215,110,.85)'); lampGlow.addColorStop(1, 'rgba(255,215,110,0)');
  g.fillStyle = lampGlow; g.beginPath(); g.arc(x, y - 262, 120, 0, 7); g.fill();
  g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x, y - 262, 17, 0, 7); g.fill();
  g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(x - 4, y - 267, 7, 0, 7); g.fill();
  g.fillStyle = '#274156';
  g.beginPath(); g.moveTo(x - 26, y - 274); g.lineTo(x + 26, y - 274); g.lineTo(x, y - 306); g.closePath(); g.fill();
  // Rotating beam.
  const a = t * 0.45;
  g.save(); g.translate(x, y - 262); g.rotate(a);
  const beam = g.createLinearGradient(0, 0, 430, 0);
  beam.addColorStop(0, 'rgba(255,230,150,.5)'); beam.addColorStop(1, 'rgba(255,230,150,0)');
  g.fillStyle = beam;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(470, -58); g.lineTo(470, 58); g.closePath(); g.fill();
  g.globalAlpha = 0.45;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-470, -58); g.lineTo(-470, 58); g.closePath(); g.fill();
  g.globalAlpha = 1;
  g.restore();
}

function drawWindmill(g, x, y, t) {
  shadow(g, x, y + 8, 74);
  g.fillStyle = '#e8dcc0';
  g.beginPath(); g.moveTo(x - 52, y); g.lineTo(x + 52, y); g.lineTo(x + 30, y - 190); g.lineTo(x - 30, y - 190); g.closePath(); g.fill();
  g.fillStyle = '#8a5a33'; g.fillRect(x - 16, y - 58, 32, 58);
  g.fillStyle = '#5b3a1e';
  g.beginPath(); g.moveTo(x - 44, y - 188); g.lineTo(x + 44, y - 188); g.lineTo(x, y - 246); g.closePath(); g.fill();
  g.save(); g.translate(x, y - 205); g.rotate(t * 0.7);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.fillStyle = '#f7f2df'; g.fillRect(6, -11, 118, 22);
    g.strokeStyle = '#8a5a33'; g.lineWidth = 3; g.strokeRect(6, -11, 118, 22);
  }
  g.restore();
  g.fillStyle = '#5b3a1e'; g.beginPath(); g.arc(x, y - 205, 12, 0, 7); g.fill();
}

function drawTower(g, tower, lit, t) {
  const { x, y } = tower;
  shadow(g, x, y + 10, 66);
  g.strokeStyle = lit ? '#3d6b7a' : '#5a6068'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x - 52, y); g.lineTo(x - 14, y - 215);
  g.moveTo(x + 52, y); g.lineTo(x + 14, y - 215);
  g.stroke();
  g.lineWidth = 5;
  for (let i = 0; i < 4; i++) {
    const y1 = y - i * 54, y2 = y - (i + 1) * 54;
    const w1 = 52 - i * 9.5, w2 = 52 - (i + 1) * 9.5;
    g.beginPath();
    g.moveTo(x - w1, y1); g.lineTo(x + w2, y2);
    g.moveTo(x + w1, y1); g.lineTo(x - w2, y2);
    g.moveTo(x - w1, y1); g.lineTo(x + w1, y1);
    g.stroke();
  }
  // Dish + beacon.
  g.fillStyle = '#dfe6ea';
  g.beginPath(); g.ellipse(x + 30, y - 185, 30, 13, -0.6, 0, 7); g.fill();
  g.fillStyle = '#274156'; g.fillRect(x - 20, y - 238, 40, 26);
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  if (lit) {
    const pillar = g.createLinearGradient(0, y - 560, 0, y - 240);
    pillar.addColorStop(0, 'rgba(80,255,190,0)'); pillar.addColorStop(1, `rgba(80,255,190,${0.34 * pulse})`);
    g.fillStyle = pillar; g.fillRect(x - 15, y - 560, 30, 320);
    const glow = g.createRadialGradient(x, y - 252, 2, x, y - 252, 90);
    glow.addColorStop(0, `rgba(80,255,190,${0.75 * pulse})`); glow.addColorStop(1, 'rgba(80,255,190,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(x, y - 252, 90, 0, 7); g.fill();
    g.strokeStyle = `rgba(80,255,190,${0.55 * pulse})`; g.lineWidth = 4;
    for (let i = 1; i <= 3; i++) {
      g.beginPath(); g.arc(x, y - 252, 26 + i * 24 + (t * 30 % 24), -0.9, 0.9); g.stroke();
      g.beginPath(); g.arc(x, y - 252, 26 + i * 24 + (t * 30 % 24), Math.PI - 0.9, Math.PI + 0.9); g.stroke();
    }
    g.fillStyle = '#2ee6a8';
  } else {
    g.fillStyle = Math.sin(t * 3) > 0 ? '#ff5252' : '#7a2020';
  }
  g.beginPath(); g.arc(x, y - 252, 13, 0, 7); g.fill();
  g.strokeStyle = '#274156'; g.lineWidth = 4; g.stroke();
  pill(g, x, y + 44, `${lit ? '📡' : '✕'} ${tower.name}`, lit ? 'rgba(8,80,60,.88)' : 'rgba(60,30,30,.88)', '#ffffff', 16);
}

function drawBuilding(g, b) {
  const { x, y, w, h } = b;
  shadow(g, x + w / 2, y + h + 8, w * 0.58);
  g.fillStyle = '#f6ecd7'; g.fillRect(x, y, w, h);
  g.fillStyle = '#e7d7b8'; g.fillRect(x, y + h - 14, w, 14);
  g.fillStyle = b.roof;
  g.beginPath();
  g.moveTo(x - 14, y + 6); g.lineTo(x + w + 14, y + 6);
  g.lineTo(x + w - 18, y - 52); g.lineTo(x + 18, y - 52);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.20)'; g.fillRect(x + 18, y - 52, w - 36, 10);
  g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = 2.5;
  for (let ry = y - 38; ry < y; ry += 15) { g.beginPath(); g.moveTo(x - 6, ry); g.lineTo(x + w + 6, ry); g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + w - 16, y, 16, h);
  g.fillStyle = '#9a5a4a'; g.fillRect(x + w - 42, y - 74, 20, 34);
  g.fillStyle = 'rgba(255,255,255,.75)';
  for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + w - 30 + i * 7, y - 86 - i * 15, 7 + i * 3.5, 0, 7); g.fill(); }
  g.fillStyle = '#5b3a1e'; g.fillRect(x + w / 2 - 15, y + h - 52, 30, 52);
  g.fillStyle = '#ffd166'; g.beginPath(); g.arc(x + w / 2 + 8, y + h - 26, 3, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) {  // striped awning over the door
    g.fillStyle = i % 2 ? '#fff7e0' : b.roof;
    g.beginPath();
    g.moveTo(x + w / 2 - 30 + i * 12, y + h - 56); g.lineTo(x + w / 2 - 18 + i * 12, y + h - 56);
    g.lineTo(x + w / 2 - 14 + i * 12, y + h - 70); g.lineTo(x + w / 2 - 34 + i * 12, y + h - 70);
    g.closePath(); g.fill();
  }
  const winGlow = g.createLinearGradient(0, y + 26, 0, y + 56);
  winGlow.addColorStop(0, '#fff3c4'); winGlow.addColorStop(1, '#ffc95e');
  g.fillStyle = winGlow;
  g.fillRect(x + 16, y + 26, 26, 30); g.fillRect(x + w - 42, y + 26, 26, 30);
  g.strokeStyle = '#8a5a33'; g.lineWidth = 3;
  g.strokeRect(x + 16, y + 26, 26, 30); g.strokeRect(x + w - 42, y + 26, 26, 30);
  g.lineWidth = 2;
  for (const wx of [x + 29, x + w - 29]) { g.beginPath(); g.moveTo(wx, y + 26); g.lineTo(wx, y + 56); g.stroke(); }
  pill(g, x + w / 2, y - 62, b.label, 'rgba(70,45,20,.9)', '#ffe9a8', 15);
}

function drawStall(g, s, t) {
  shadow(g, s.x, s.y + 34, 52);
  g.fillStyle = '#8a5a33'; g.fillRect(s.x - 46, s.y, 92, 34);
  g.fillStyle = '#a9743f'; g.fillRect(s.x - 46, s.y, 92, 9);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#fff7e0' : s.c;
    g.beginPath();
    g.moveTo(s.x - 54 + i * 18, s.y - 6);
    g.lineTo(s.x - 36 + i * 18, s.y - 6);
    g.lineTo(s.x - 44 + i * 18, s.y - 40);
    g.lineTo(s.x - 62 + i * 18, s.y - 40);
    g.closePath(); g.fill();
  }
  for (let i = 0; i < 7; i++) {  // festoon bulbs along the canopy edge
    const bx = s.x - 48 + i * 16, by = s.y - 2 + Math.sin(i * 1.1) * 3;
    g.fillStyle = ['#ffd166', '#ef476f', '#4cc9f0'][i % 3];
    g.beginPath(); g.arc(bx, by, 3.6, 0, 7); g.fill();
  }
  const goods = ['#e4572e', '#f2c14e', '#7fb069', '#ef476f'];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = goods[i % 4];
    g.beginPath(); g.arc(s.x - 36 + i * 10, s.y - 4 + Math.sin(t * 2 + i) * 1.5, 6, 0, 7); g.fill();
  }
}

function drawHarbor(g, x, y, t) {
  // Dock planks reaching south into the sea, boats bobbing alongside.
  g.fillStyle = '#8a5a33'; g.fillRect(x - 26, y - 30, 52, 250);
  g.strokeStyle = 'rgba(60,35,10,.5)'; g.lineWidth = 3;
  for (let i = 0; i < 250; i += 26) { g.beginPath(); g.moveTo(x - 26, y - 30 + i); g.lineTo(x + 26, y - 30 + i); g.stroke(); }
  const boats = [[x - 120, y + 90, '#d64541'], [x + 130, y + 150, '#2e6f8e'], [x - 150, y + 200, '#e09f3e']];
  for (const [bx, by, c] of boats) {
    const bob = Math.sin(t * 1.6 + bx) * 5;
    shadow(g, bx, by + 26 + bob, 58, 16);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(bx - 62, by + bob); g.lineTo(bx + 62, by + bob);
    g.lineTo(bx + 40, by + 30 + bob); g.lineTo(bx - 40, by + 30 + bob);
    g.closePath(); g.fill();
    g.fillStyle = '#f6ecd7'; g.fillRect(bx - 18, by - 26 + bob, 36, 26);
    g.strokeStyle = '#5b3a1e'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(bx + 24, by + bob); g.lineTo(bx + 24, by - 78 + bob); g.stroke();
    g.fillStyle = '#fff7e0';
    g.beginPath(); g.moveTo(bx + 24, by - 78 + bob); g.lineTo(bx + 24, by - 8 + bob); g.lineTo(bx + 58, by - 8 + bob); g.closePath(); g.fill();
  }
  for (const [cx, cy] of [[x - 90, y - 60], [x + 80, y - 40], [x + 60, y + 30]]) {
    g.fillStyle = '#b07d45'; g.fillRect(cx, cy, 42, 42);
    g.strokeStyle = '#7a5226'; g.lineWidth = 3; g.strokeRect(cx, cy, 42, 42);
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + 42, cy + 42); g.stroke();
  }
}

function drawFarm(g, x, y) {
  shadow(g, x, y + 60, 130);
  g.fillStyle = '#b03a2e'; g.fillRect(x - 110, y - 40, 220, 110);
  g.fillStyle = '#7e2a20';
  g.beginPath(); g.moveTo(x - 128, y - 36); g.lineTo(x + 128, y - 36); g.lineTo(x + 70, y - 118); g.lineTo(x - 70, y - 118); g.closePath(); g.fill();
  g.fillStyle = '#f6ecd7'; g.fillRect(x - 34, y - 6, 68, 76);
  g.strokeStyle = '#7e2a20'; g.lineWidth = 5; g.strokeRect(x - 34, y - 6, 68, 76);
  g.beginPath(); g.moveTo(x - 34, y - 6); g.lineTo(x + 34, y + 70); g.moveTo(x + 34, y - 6); g.lineTo(x - 34, y + 70); g.stroke();
  g.fillStyle = '#c9d1d6'; g.fillRect(x + 150, y - 130, 52, 200);
  g.fillStyle = '#9aa3a8';
  g.beginPath(); g.arc(x + 176, y - 130, 26, Math.PI, 0); g.fill();
  for (const [hx, hy] of [[x - 190, y + 90], [x + 240, y + 60], [x - 60, y + 150]]) {
    g.fillStyle = '#e3c26a'; g.beginPath(); g.arc(hx, hy, 30, 0, 7); g.fill();
    g.strokeStyle = '#b8933f'; g.lineWidth = 3;
    g.beginPath(); g.arc(hx, hy, 19, 0, 7); g.stroke();
    g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.stroke();
  }
}

function drawRuins(g, x, y, t) {
  shadow(g, x, y + 40, 130);
  g.fillStyle = '#b9b3a4';
  for (const [cx, h] of [[-110, 130], [-55, 190], [55, 160], [110, 95]]) {
    g.fillRect(x + cx - 17, y - h, 34, h);
    g.fillStyle = '#a39c8a'; g.fillRect(x + cx - 22, y - h - 12, 44, 14); g.fillStyle = '#b9b3a4';
  }
  g.beginPath(); g.arc(x, y - 190, 78, Math.PI, 0); g.lineWidth = 26; g.strokeStyle = '#b9b3a4'; g.stroke();
  const sway = Math.sin(t * 1.2) * 0.18;
  g.save(); g.translate(x, y - 205); g.rotate(sway);
  g.fillStyle = '#c9a227';
  g.beginPath(); g.moveTo(-20, 44); g.lineTo(20, 44); g.lineTo(12, 6); g.lineTo(-12, 6); g.closePath(); g.fill();
  g.restore();
  g.fillStyle = 'rgba(90,140,80,.8)';
  for (let i = 0; i < 14; i++) {
    g.beginPath(); g.arc(x - 120 + (i * 37) % 240, y - 30 - (i * 53) % 140, 12, 0, 7); g.fill();
  }
}

function drawFountain(g, x, y, t) {
  shadow(g, x, y + 18, 66);
  g.fillStyle = '#9fc6d8'; g.beginPath(); g.ellipse(x, y, 62, 40, 0, 0, 7); g.fill();
  g.strokeStyle = '#7d99a8'; g.lineWidth = 8; g.stroke();
  g.fillStyle = '#b9cdd6'; g.fillRect(x - 9, y - 52, 18, 52);
  g.fillStyle = '#dff4ff';
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + t * 0.4;
    const r = 34 + Math.sin(t * 5 + i) * 8;
    g.beginPath(); g.arc(x + Math.cos(a) * r, y - 34 + Math.abs(Math.sin(a)) * 26, 4.5, 0, 7); g.fill();
  }
  g.beginPath(); g.arc(x, y - 60 + Math.sin(t * 6) * 3, 7, 0, 7); g.fill();
}

function drawTree(g, tree) {
  const { x, y, s } = tree;
  shadow(g, x, y + 4, 30 * s);
  g.fillStyle = '#6e4520'; g.fillRect(x - 5 * s, y - 26 * s, 10 * s, 28 * s);
  if (tree.pine) {
    const greens = ['#2d6a4f', '#1b4332', '#40916c'];
    for (let i = 0; i < 3; i++) {
      g.fillStyle = greens[i];
      const w = (52 - i * 13) * s, yy = y - 24 * s - i * 34 * s;
      g.beginPath();
      g.moveTo(x - w / 2, yy); g.lineTo(x + w / 2, yy); g.lineTo(x, yy - 52 * s);
      g.closePath(); g.fill();
    }
  } else {
    const greens = ['#588157', '#3a7d44', '#74a95c'];
    [[0, -62, 36], [-28, -44, 27], [28, -44, 27], [0, -38, 30]].forEach(([ox, oy, r], i) => {
      g.fillStyle = greens[i % 3];
      g.beginPath(); g.arc(x + ox * s, y + oy * s, r * s, 0, 7); g.fill();
    });
    g.fillStyle = 'rgba(255,240,180,.5)';
    g.beginPath(); g.arc(x - 14 * s, y - 72 * s, 12 * s, 0, 7); g.fill();
    g.fillStyle = '#e4572e';
    for (const [ox, oy] of [[-20, -52], [16, -66], [26, -38], [-6, -34]]) {
      g.beginPath(); g.arc(x + ox * s, y + oy * s, 3.6 * s, 0, 7); g.fill();
    }
  }
}

// ---------- characters & vehicle ----------
export function drawPerson(g, p, t, isPlayer = false) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(t * 2 + p.x) * 1.2;
  const flip = p.facing < 0 ? -1 : 1;
  shadow(g, p.x, p.y + 4, 20);
  g.save(); g.translate(p.x, p.y - bob); g.scale(flip, 1);
  // Legs swing while walking.
  const swing = p.moving ? Math.sin(p.walkPhase) * 11 : 0;
  g.strokeStyle = '#33415c'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, -22); g.lineTo(swing, 0); g.stroke();
  g.beginPath(); g.moveTo(0, -22); g.lineTo(-swing, 0); g.stroke();
  // Coat.
  g.fillStyle = p.c;
  g.beginPath(); g.roundRect(-13, -52, 26, 34, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-2.5, -52, 5, 34);
  // Arms.
  g.strokeStyle = p.c; g.lineWidth = 7;
  g.beginPath(); g.moveTo(8, -46); g.lineTo(16, -28 + swing * 0.5); g.stroke();
  g.beginPath(); g.moveTo(-8, -46); g.lineTo(-16, -28 - swing * 0.5); g.stroke();
  if (isPlayer) { // amber backpack + red scarf: Wren, the signal runner
    g.fillStyle = '#f2a541'; g.beginPath(); g.roundRect(-24, -50, 14, 26, 5); g.fill();
    g.fillStyle = '#d64541'; g.fillRect(-11, -58, 22, 8);
  }
  // Head + hat.
  g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -64, 12.5, 0, 7); g.fill();
  g.fillStyle = '#3b2d20'; g.beginPath(); g.arc(4.5, -63, 2.2, 0, 7); g.fill();
  g.fillStyle = isPlayer ? '#177e89' : '#5b4a36';
  g.beginPath(); g.ellipse(0, -73, 17, 6, 0, 0, 7); g.fill();
  g.beginPath(); g.roundRect(-10, -88, 20, 16, 6); g.fill();
  g.restore();
  if (!isPlayer && p.name) pill(g, p.x, p.y - 102, p.name, 'rgba(20,40,50,.72)', '#ffffff', 14);
  if (isPlayer) pill(g, p.x, p.y - 104, 'WREN', 'rgba(160,60,20,.9)', '#ffffff', 14);
}

export function drawScooter(g, s, t, rider) {
  const flip = s.facing < 0 ? -1 : 1;
  shadow(g, s.x, s.y + 8, 46, 13);
  g.save(); g.translate(s.x, s.y); g.scale(flip, 1);
  g.fillStyle = '#22303c';
  for (const wx of [-30, 30]) { g.beginPath(); g.arc(wx, 0, 13, 0, 7); g.fill(); }
  g.fillStyle = '#c9d1d6';
  for (const wx of [-30, 30]) { g.beginPath(); g.arc(wx, 0, 5.5, 0, 7); g.fill(); }
  g.fillStyle = '#e4572e';
  g.beginPath(); g.roundRect(-38, -26, 72, 20, 10); g.fill();
  g.fillStyle = '#c1441f'; g.beginPath(); g.roundRect(-38, -14, 72, 8, 4); g.fill();
  g.fillStyle = '#33415c'; g.beginPath(); g.roundRect(-26, -36, 34, 12, 6); g.fill(); // seat
  g.strokeStyle = '#22303c'; g.lineWidth = 5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(30, -8); g.lineTo(40, -44); g.stroke();
  g.beginPath(); g.moveTo(30, -46); g.lineTo(48, -46); g.stroke();
  g.fillStyle = '#ffd166'; g.beginPath(); g.arc(42, -34, 7, 0, 7); g.fill();
  const head = g.createLinearGradient(44, 0, 190, 0);
  head.addColorStop(0, 'rgba(255,225,140,.38)'); head.addColorStop(1, 'rgba(255,225,140,0)');
  g.fillStyle = head;
  g.beginPath(); g.moveTo(46, -36); g.lineTo(195, -58); g.lineTo(195, -4); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(-34, -24, 60, 6, 3); g.fill();
  g.restore();
  if (rider) {
    const p = { x: s.x, y: s.y - 26, c: '#177e89', facing: s.facing, moving: false, walkPhase: 0 };
    drawPerson(g, p, t, true);
  }
}

// ---------- the frame ----------
export function drawWorld(g, state, t) {
  const { cam, player, scooter, npcs, cells, shells, quest, target, particles } = state;
  const vw = VIEW.w / ZOOM, vh = VIEW.h / ZOOM;
  viewCam = cam;
  g.drawImage(terrain, cam.x, cam.y, vw, vh, 0, 0, VIEW.w, VIEW.h);
  g.save(); g.scale(ZOOM, ZOOM); g.translate(-cam.x, -cam.y);

  // Slow cloud shadows drifting over the island.
  g.fillStyle = 'rgba(25,55,70,.10)';
  for (let i = 0; i < 4; i++) {
    const cx = cam.x + ((i * 613 + t * 26) % (vw + 700)) - 350;
    const cy = cam.y + ((i * 389) % vh);
    g.beginPath(); g.ellipse(cx, cy, 300, 105, -0.25, 0, 7); g.fill();
    g.beginPath(); g.ellipse(cx + 180, cy + 40, 200, 80, -0.25, 0, 7); g.fill();
  }

  // Animated sea sparkle and wave arcs near the visible coast.
  for (let i = 0; i < 90; i++) {
    const x = cam.x + ((i * 271 + Math.floor(t * 2) * 37) % vw);
    const y = cam.y + ((i * 173) % vh);
    const f = landField(x, y);
    if (f < -0.06) {
      g.fillStyle = `rgba(255,255,255,${0.28 + 0.3 * Math.abs(Math.sin(t * 2.4 + i))})`;
      g.fillRect(x, y, 16, 3);
    } else if (f < 0.01) {
      g.strokeStyle = `rgba(255,255,255,${0.35 + 0.3 * Math.sin(t * 2 + i * 1.7)})`;
      g.lineWidth = 3.5;
      g.beginPath(); g.arc(x, y, 15 + 5 * Math.sin(t * 1.6 + i), 0.3, 2.6); g.stroke();
    }
  }

  // Route guide: dashed gold line + chevrons from Wren to the objective.
  if (target && target.x != null) {
    g.strokeStyle = 'rgba(255,190,40,.9)'; g.lineWidth = 6; g.setLineDash([18, 14]);
    g.lineDashOffset = -t * 60;
    g.beginPath(); g.moveTo(player.x, player.y - 10); g.lineTo(target.x, target.y - 10); g.stroke();
    g.setLineDash([]);
    const pulse = 26 + Math.sin(t * 5) * 7;
    g.strokeStyle = '#ffbe28'; g.lineWidth = 5;
    g.beginPath(); g.ellipse(target.x, target.y, pulse, pulse * 0.4, 0, 0, 7); g.stroke();
    const beam = g.createLinearGradient(0, target.y - 320, 0, target.y);
    beam.addColorStop(0, 'rgba(255,210,80,0)'); beam.addColorStop(1, 'rgba(255,210,80,.45)');
    g.fillStyle = beam; g.fillRect(target.x - 13, target.y - 320, 26, 320);
    g.font = '34px system-ui'; g.textAlign = 'center';
    g.fillText('⭐', target.x, target.y - 118 + Math.sin(t * 3) * 8);
  }

  // Pickups.
  for (const c of cells) {
    if (c.taken) continue;
    const bobY = Math.sin(t * 3 + c.x) * 6;
    const glow = g.createRadialGradient(c.x, c.y - 18 + bobY, 2, c.x, c.y - 18 + bobY, 46);
    glow.addColorStop(0, 'rgba(255,190,40,.85)'); glow.addColorStop(1, 'rgba(255,190,40,0)');
    g.fillStyle = glow; g.beginPath(); g.arc(c.x, c.y - 18 + bobY, 46, 0, 7); g.fill();
    g.fillStyle = '#ffb703'; g.beginPath(); g.roundRect(c.x - 11, c.y - 34 + bobY, 22, 32, 6); g.fill();
    g.fillStyle = '#7a4d00'; g.fillRect(c.x - 5, c.y - 40 + bobY, 10, 7);
    g.font = '17px system-ui'; g.textAlign = 'center'; g.fillText('⚡', c.x, c.y - 12 + bobY);
  }
  for (const s of shells) {
    if (s.taken) continue;
    g.font = '24px system-ui'; g.textAlign = 'center';
    g.fillText('🐚', s.x, s.y + Math.sin(t * 2.4 + s.x) * 3);
  }

  // Depth-sorted drawables so Wren walks behind roofs and in front of trunks.
  const drawables = [];
  for (const tree of trees)
    if (tree.x > cam.x - 90 && tree.x < cam.x + vw + 90 && tree.y > cam.y - 160 && tree.y < cam.y + vh + 60)
      drawables.push({ y: tree.y, draw: () => drawTree(g, tree) });
  for (const b of BUILDINGS) drawables.push({ y: b.y + b.h, draw: () => drawBuilding(g, b) });
  for (const s of STALLS) drawables.push({ y: s.y + 34, draw: () => drawStall(g, s, t) });
  drawables.push({ y: 1280 + 60, draw: () => drawFountain(g, 1700, 1280, t) });
  drawables.push({ y: 380, draw: () => drawLighthouse(g, 430, 380, t) });
  drawables.push({ y: 560, draw: () => drawWindmill(g, 2820, 560, t) });
  drawables.push({ y: 2180, draw: () => drawHarbor(g, 1500, 2140, t) });
  drawables.push({ y: 1620, draw: () => drawFarm(g, 2520, 1560) });
  drawables.push({ y: 1800, draw: () => drawRuins(g, 760, 1760, t) });
  TOWERS.forEach((tower, i) =>
    drawables.push({ y: tower.y + 10, draw: () => drawTower(g, tower, quest.towersLit[i], t) }));
  for (const npc of npcs) drawables.push({ y: npc.y, draw: () => drawPerson(g, npc, t) });
  if (!player.riding)
    drawables.push({ y: scooter.y, draw: () => drawScooter(g, scooter, t, false) });
  drawables.push({
    y: player.y + 2,
    draw: () => player.riding
      ? drawScooter(g, { x: player.x, y: player.y, facing: player.facing }, t, true)
      : drawPerson(g, player, t, true),
  });
  drawables.sort((a, b) => a.y - b.y).forEach((d) => d.draw());

  // Landmark name plates.
  for (const lm of LANDMARKS) {
    if (lm.x < cam.x - 60 || lm.x > cam.x + vw + 60 || lm.y < cam.y - 60 || lm.y > cam.y + vh + 60) continue;
    const yOff = lm.id === 'lighthouse' ? -330 : lm.id === 'windmill' ? -280 : -150;
    pill(g, lm.x, lm.y + yOff, `${lm.icon} ${lm.name}`, 'rgba(12,38,52,.78)', '#fff7e0', 17);
  }

  // Particles (dust, sparks, fireworks).
  for (const p of particles) {
    g.globalAlpha = Math.max(0, p.life);
    g.fillStyle = p.colour;
    g.beginPath(); g.arc(p.x, p.y, p.size, 0, 7); g.fill();
  }
  g.globalAlpha = 1;

  // Ambient life: gulls overhead, drifting leaves and pollen / dusk fireflies.
  const dusk = state.timeOfDay > 0.68 || state.timeOfDay < 0.14;
  g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const gx = cam.x + ((i * 431 + t * (34 + i * 6)) % (vw + 240)) - 120;
    const gy = cam.y + 70 + ((i * 197) % (vh - 220)) + Math.sin(t * 1.8 + i * 2) * 16;
    const flap = Math.sin(t * 7 + i * 1.9) * 9;
    g.beginPath();
    g.moveTo(gx - 17, gy + flap); g.quadraticCurveTo(gx - 6, gy - 7, gx, gy);
    g.quadraticCurveTo(gx + 6, gy - 7, gx + 17, gy + flap);
    g.stroke();
  }
  for (let i = 0; i < 42; i++) {
    const drift = t * (16 + (i % 5) * 5);
    const x = cam.x + ((i * 337 + drift) % (vw + 80)) - 40;
    const y = cam.y + ((i * 211 + Math.sin(t * 1.3 + i) * 26 + t * 7) % vh);
    if (dusk) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.6 + i * 2.4));
      const fg = g.createRadialGradient(x, y, 0, x, y, 13);
      fg.addColorStop(0, `rgba(255,220,110,${0.9 * tw})`); fg.addColorStop(1, 'rgba(255,220,110,0)');
      g.fillStyle = fg; g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill();
    } else if (i % 3) {
      g.fillStyle = 'rgba(255,250,215,.75)';
      g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill();
    } else {
      g.save(); g.translate(x, y); g.rotate(t * 1.6 + i);
      g.fillStyle = i % 2 ? 'rgba(240,160,60,.85)' : 'rgba(120,190,90,.85)';
      g.beginPath(); g.ellipse(0, 0, 7, 3.4, 0, 0, 7); g.fill();
      g.restore();
    }
  }
  g.restore();
}
