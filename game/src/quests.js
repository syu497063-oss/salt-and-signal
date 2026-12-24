// quests.js — the story of Salt & Signal: relight Brinewick's three signal towers.
// A small state machine; main.js feeds it interactions, the HUD reads its objective.

import { TOWERS, PEOPLE } from './world-data.js';

export const CELLS_NEEDED = 5;

export function createQuestState() {
  return {
    stage: 'meet-mara',       // meet-mara → gather-cells → repair → finale → free-roam
    cells: 0,
    towersLit: [false, false, false],
    shells: 0,
    startedAt: performance.now(),
    finishedAt: null,
    banner: null,             // { title, sub, until } — big centre-screen announcement
    toast: null,              // { text, until } — small pickup message
  };
}

export function objective(q) {
  switch (q.stage) {
    case 'meet-mara': {
      const mara = PEOPLE[0];
      return { title: 'The Dark Towers', text: 'Talk to Mara the Keeper in Brinewick Market', x: mara.x, y: mara.y };
    }
    case 'gather-cells':
      return { title: 'Gather Signal Cells', text: `Collect signal cells  ${q.cells} / ${CELLS_NEEDED}  (amber glow)`, x: null, y: null };
    case 'repair': {
      const i = q.towersLit.indexOf(false);
      const t = TOWERS[i];
      return { title: `Relight the ${t.name}`, text: `Ride the roads to the ${t.name} and press E`, x: t.x, y: t.y };
    }
    case 'finale':
      return { title: 'Brinewick Is Lit!', text: 'Every tower sings again. The island is yours.', x: 1700, y: 1280 };
    default:
      return { title: 'Free Roam', text: 'Find the 20 golden shells, visit every landmark', x: null, y: null };
  }
}

function announce(q, title, sub, ms = 4200) {
  q.banner = { title, sub, until: performance.now() + ms };
}
export function toast(q, text) {
  q.toast = { text, until: performance.now() + 2600 };
}

export function talkToMara(q) {
  if (q.stage !== 'meet-mara') return false;
  q.stage = q.cells >= CELLS_NEEDED ? 'repair' : 'gather-cells';
  announce(q, '⚡ THE DARK TOWERS', 'Mara: “Five signal cells, Wren. Then climb each tower and wake it.”');
  return true;
}

export function collectCell(q) {
  q.cells++;
  toast(q, `🔋 Signal cell ${q.cells} / ${CELLS_NEEDED}`);
  if (q.stage === 'gather-cells' && q.cells >= CELLS_NEEDED) {
    q.stage = 'repair';
    announce(q, '🔋 CELLS CHARGED', 'Now relight the West, North and East signal towers.');
  }
}

export function collectShell(q) {
  q.shells++;
  toast(q, `🐚 Golden shell ${q.shells} / 20`);
}

export function repairTower(q, index) {
  if (q.towersLit[index]) return false;
  q.towersLit[index] = true;
  const lit = q.towersLit.filter(Boolean).length;
  if (lit === 3) {
    q.stage = 'finale';
    q.finishedAt = performance.now();
    announce(q, '🌟 BRINEWICK IS LIT 🌟', 'Three towers sing across the water. You did it, Wren.', 7000);
  } else {
    announce(q, `📡 ${TOWERS[index].name.toUpperCase()} LIT`, `${lit} of 3 towers singing — ${3 - lit} to go.`);
  }
  return true;
}

export function elapsedLabel(q) {
  const end = q.finishedAt ?? performance.now();
  const s = Math.floor((end - q.startedAt) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function score(q) {
  return q.towersLit.filter(Boolean).length * 1000 + q.cells * 120 + q.shells * 75;
}
