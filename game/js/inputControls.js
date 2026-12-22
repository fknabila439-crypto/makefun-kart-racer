// inputControls.js — keyboard first, mouse where it helps.
// Arrows or WASD drive, SHIFT drifts, SPACE (or a click) drops a crate for boost,
// M mutes, P pauses, R restarts a race, ENTER confirms menus. Menus are clickable;
// the same buttons the screenshots show are the buttons a mouse can press.

export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = {
    left: false, right: false, up: false, down: false,
    drift: false, dropQueued: false, pointer: null,
  };
  const down = (e) => {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ' || k === 'x' || k === 'j') state.dropQueued = true;
    onAction(k);
    sync();
  };
  const up = (e) => {
    keys.delete(e.key.toLowerCase());
    sync();
  };
  function sync() {
    state.left = keys.has('arrowleft') || keys.has('a');
    state.right = keys.has('arrowright') || keys.has('d');
    state.up = keys.has('arrowup') || keys.has('w');
    state.down = keys.has('arrowdown') || keys.has('s');
    state.drift = keys.has('shift') || keys.has('k') || keys.has('z');
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer = {
      x: ((e.clientX - rect.left) / rect.width) * 1280,
      y: ((e.clientY - rect.top) / rect.height) * 720,
    };
    onAction('pointer', state.pointer);
  });
  return state;
}

export function steeringOf(input) {
  return (input.right ? 1 : 0) - (input.left ? 1 : 0);
}

export const CONTROL_LINES = [
  '↑ / W  accelerate      ↓ / S  brake',
  '← → / A D  steer       SHIFT  drift (charge turbo)',
  'SPACE / click  DROP CRATE = BOOST',
  'M mute · P pause · R restart · ENTER confirm',
];
