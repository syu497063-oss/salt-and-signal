// world-data.js — the island of Brinewick: size, landmarks, roads, people, pickups.
// Everything spatial lives here so the renderer and the quest logic agree on one map.

export const WORLD = { w: 3400, h: 2500 };
export const VIEW = { w: 1280, h: 720 };

// Landmarks the player can see from far off and find on the map.
export const LANDMARKS = [
  { id: 'lighthouse', name: 'Gullspire Lighthouse', x: 430,  y: 360,  icon: '🗼' },
  { id: 'market',     name: 'Brinewick Market',    x: 1700, y: 1280, icon: '🏘️' },
  { id: 'windmill',   name: 'Old Tam Windmill',    x: 2820, y: 520,  icon: '🌾' },
  { id: 'harbor',     name: 'Saltpan Harbor',      x: 1500, y: 2140, icon: '⚓' },
  { id: 'farm',       name: 'Hollow Farm',         x: 2520, y: 1560, icon: '🚜' },
  { id: 'ruins',      name: 'Sunken Chapel Ruins', x: 760,  y: 1760, icon: '⛪' },
  { id: 'lake',       name: 'Mirror Lake',         x: 2260, y: 980,  icon: '💧' },
  { id: 'forest',     name: 'Whisperpine Forest',  x: 980,  y: 760,  icon: '🌲' },
];

// The three signal towers of the main quest, in story order.
export const TOWERS = [
  { id: 'tower-west',  name: 'West Signal Tower',  x: 620,  y: 1180 },
  { id: 'tower-north', name: 'North Signal Tower', x: 1980, y: 420 },
  { id: 'tower-east',  name: 'East Signal Tower',  x: 2980, y: 1240 },
];

// Roads: polylines joining the landmarks. Riding them is faster than cross-country.
export const ROADS = [
  [[1500, 2140], [1580, 1760], [1700, 1280], [1840, 860], [1980, 420]],
  [[1700, 1280], [1280, 1220], [900, 1190], [620, 1180], [520, 760], [430, 360]],
  [[1700, 1280], [2140, 1260], [2520, 1560], [2820, 1240], [2980, 1240]],
  [[2140, 1260], [2400, 900], [2620, 640], [2820, 520]],
  [[1700, 1280], [1240, 1560], [760, 1760], [900, 2050], [1500, 2140]],
  [[2520, 1560], [2380, 1900], [1960, 2080], [1500, 2140]],
];

// Town buildings around the market square (x, y, w, h, roof colour, label).
export const BUILDINGS = [
  { x: 1560, y: 1120, w: 150, h: 110, roof: '#c1443c', label: 'BAKERY' },
  { x: 1860, y: 1110, w: 160, h: 115, roof: '#2e6f8e', label: 'CHANDLERY' },
  { x: 1540, y: 1420, w: 145, h: 105, roof: '#e09f3e', label: 'INN' },
  { x: 1880, y: 1430, w: 150, h: 110, roof: '#5b8c5a', label: 'POST' },
  { x: 1710, y: 1050, w: 130, h: 95,  roof: '#7d4a7e', label: 'RADIO HUT' },
  { x: 1430, y: 1260, w: 110, h: 90,  roof: '#b5651d', label: 'SMITHY' },
  { x: 2030, y: 1270, w: 115, h: 92,  roof: '#38618c', label: 'CLINIC' },
];

// Market stalls in the square.
export const STALLS = [
  { x: 1630, y: 1230, c: '#e4572e' }, { x: 1760, y: 1220, c: '#f2c14e' },
  { x: 1630, y: 1360, c: '#3a86ff' }, { x: 1770, y: 1370, c: '#8338ec' },
  { x: 1700, y: 1300, c: '#06d6a0' },
];

// Islanders. Mara starts the story; the rest wander and gossip.
export const PEOPLE = [
  { name: 'Mara the Keeper', x: 1700, y: 1335, c: '#e4572e', home: [1700, 1335], quest: true,
    lines: ['The storm took all three towers dark.', 'Bring me signal cells, then climb, Wren.'] },
  { name: 'Old Tam', x: 2790, y: 600, c: '#7d4a7e', home: [2790, 600],
    lines: ['Windmill turns, island breathes.', 'East tower? Follow the farm road.'] },
  { name: 'Fisher June', x: 1440, y: 2080, c: '#2e6f8e', home: [1440, 2080],
    lines: ['No signal, no weather report. Hmph.', 'Shells wash up all along the shore.'] },
  { name: 'Pip', x: 1620, y: 1290, c: '#f2c14e', home: [1650, 1300],
    lines: ['I hid a cell by the chapel ruins!', 'Race you to the lighthouse!'] },
  { name: 'Baker Ansel', x: 1600, y: 1180, c: '#c1443c', home: [1600, 1200],
    lines: ['Bread first. Heroics after.', 'Cells glow amber. Hard to miss.'] },
  { name: 'Sister Wold', x: 800, y: 1700, c: '#5b8c5a', home: [800, 1700],
    lines: ['The chapel bell still rings at dusk.', 'Mind the pines, they whisper.'] },
];

// Signal cells: the quest collectible. Five are needed; eight exist.
export const CELLS = [
  { x: 520, y: 520 }, { x: 1080, y: 900 }, { x: 760, y: 1860 },
  { x: 2260, y: 860 }, { x: 2820, y: 700 }, { x: 1500, y: 1980 },
  { x: 2520, y: 1720 }, { x: 1980, y: 640 },
];

// Golden shells: optional score pickups along shores and paths.
export const SHELLS = [
  [360, 900], [700, 300], [1200, 420], [2500, 380], [3100, 800], [3150, 1500],
  [2900, 2050], [2100, 2220], [1100, 2200], [420, 2050], [300, 1500], [1300, 1600],
  [2050, 1500], [2350, 1150], [900, 1050], [1750, 700], [2650, 1850], [600, 1450],
  [1450, 950], [3050, 1100],
].map(([x, y]) => ({ x, y }));

// Deterministic scatter so every visit (and every screenshot) sees the same island.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Trees cluster in the pine forest and thin out across the meadows.
export function scatterTrees() {
  const rnd = seededRandom(20261224);
  const trees = [];
  for (let i = 0; i < 260; i++) {
    const inForest = i < 130;
    const x = inForest ? 640 + rnd() * 760 : 260 + rnd() * (WORLD.w - 520);
    const y = inForest ? 480 + rnd() * 620 : 240 + rnd() * (WORLD.h - 480);
    if (nearRoadOrTown(x, y)) continue;
    trees.push({ x, y, s: 0.8 + rnd() * 0.7, pine: inForest || rnd() < 0.4, hue: rnd() });
  }
  return trees;
}

export function scatterRocksAndFlowers() {
  const rnd = seededRandom(777);
  const rocks = [], flowers = [];
  for (let i = 0; i < 90; i++) rocks.push({ x: 240 + rnd() * (WORLD.w - 480), y: 220 + rnd() * (WORLD.h - 440), s: 0.5 + rnd() });
  for (let i = 0; i < 420; i++) flowers.push({ x: 260 + rnd() * (WORLD.w - 520), y: 240 + rnd() * (WORLD.h - 480), c: ['#ffd166', '#ef476f', '#ffffff', '#c77dff'][i % 4] });
  return { rocks, flowers };
}

function distToSegment(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const road of ROADS)
    for (let i = 0; i < road.length - 1; i++)
      best = Math.min(best, distToSegment(x, y, road[i], road[i + 1]));
  return best;
}

function nearRoadOrTown(x, y) {
  if (distanceToRoad(x, y) < 85) return true;
  if (Math.hypot(x - 1700, y - 1280) < 330) return true;
  for (const lm of LANDMARKS) if (Math.hypot(x - lm.x, y - lm.y) < 120) return true;
  for (const t of TOWERS) if (Math.hypot(x - t.x, y - t.y) < 110) return true;
  return false;
}

// The island silhouette: a blobby coast. Land where the field is positive.
export function landField(x, y) {
  const nx = (x - WORLD.w / 2) / (WORLD.w / 2);
  const ny = (y - WORLD.h / 2) / (WORLD.h / 2);
  const blob = Math.sin(nx * 3.1 + 1.3) * 0.10 + Math.cos(ny * 2.7 - 0.6) * 0.09
             + Math.sin((nx + ny) * 4.3) * 0.05;
  return 1 - (nx * nx * 1.06 + ny * ny * 1.18) + blob;
}
export const isLand = (x, y) => landField(x, y) > 0;
