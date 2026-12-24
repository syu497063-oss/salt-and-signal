// input.js — keyboard + mouse state, with edge-triggered "pressed" for actions.

export const keys = new Set();
const pressed = new Set();
export const mouse = { x: 640, y: 360, down: false };

export function installInput(canvas, onFirstKey) {
  addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    onFirstKey();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', () => { mouse.down = true; onFirstKey(); });
  addEventListener('mouseup', () => { mouse.down = false; });
}

export const held = (...ks) => ks.some((k) => keys.has(k));

// True once per physical press; the set is cleared at the end of each frame.
export const wasPressed = (k) => pressed.has(k);
export function endFrameInput() { pressed.clear(); }

// Movement vector from WASD / arrows, normalised; mouse click steers toward the cursor.
export function moveVector(playerScreenX, playerScreenY) {
  let dx = (held('d', 'arrowright') ? 1 : 0) - (held('a', 'arrowleft') ? 1 : 0);
  let dy = (held('s', 'arrowdown') ? 1 : 0) - (held('w', 'arrowup') ? 1 : 0);
  if (dx === 0 && dy === 0 && mouse.down) {
    dx = mouse.x - playerScreenX;
    dy = mouse.y - playerScreenY;
    if (Math.hypot(dx, dy) < 24) return { dx: 0, dy: 0 };
  }
  const len = Math.hypot(dx, dy);
  return len ? { dx: dx / len, dy: dy / len } : { dx: 0, dy: 0 };
}
