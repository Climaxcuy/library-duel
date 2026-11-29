// input.js — keyboard P1/P2 + mouse menu, dengan input buffering.
// Buffer: pukulan yang ditekan sesaat sebelum petarung bebas tetap keluar.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  light: 'KeyF', heavy: 'KeyR', special: 'KeyG',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  light: 'KeyK', heavy: 'Semicolon', special: 'KeyL',
};
const BUFFER_FRAMES = 8;

export function createInput() {
  const held = new Set();
  // buffer[player][aksi] = frame tersisa sebelum kedaluwarsa
  const buffer = { p1: {}, p2: {} };
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let anyKey = false;
  let frame = 0;

  function press(player, action) {
    buffer[player][action] = BUFFER_FRAMES;
  }

  function keyTo(player, keys, code, down) {
    for (const [action, key] of Object.entries(keys)) {
      if (key !== code) continue;
      if (down) {
        if (!held.has(code)) { held.add(code); press(player, action); anyKey = true; }
      } else {
        held.delete(code);
      }
      return true;
    }
    return false;
  }

  function onKeyDown(e) {
    if (e.repeat) return;
    if (keyTo('p1', P1_KEYS, e.code, true)) e.preventDefault();
    else if (keyTo('p2', P2_KEYS, e.code, true)) e.preventDefault();
    else if (e.code === 'Enter' || e.code === 'Space') { anyKey = true; press('p1', 'confirm'); e.preventDefault(); }
    else if (e.code === 'KeyP' || e.code === 'Escape') { press('p1', 'pause'); }
  }
  function onKeyUp(e) {
    keyTo('p1', P1_KEYS, e.code, false);
    keyTo('p2', P2_KEYS, e.code, false);
  }
  function onMouseMove(e) {
    const r = e.target.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  }
  function onMouseDown(e) {
    const r = e.target.getBoundingClientRect();
    mouse.clickX = e.clientX - r.left; mouse.clickY = e.clientY - r.top;
    mouse.clicked = true; anyKey = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  const canvas = document.querySelector('canvas');
  if (canvas) {
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);
  }

  function heldState(keys) {
    const s = {};
    for (const [action, key] of Object.entries(keys)) s[action] = held.has(key);
    return s;
  }

  return {
    mouse,
    // Dipanggil sekali per frame oleh main loop; mengembalikan input frame ini.
    poll() {
      frame++;
      const out = { p1: heldState(P1_KEYS), p2: heldState(P2_KEYS) };
      for (const player of ['p1', 'p2']) {
        for (const action of ['light', 'heavy', 'special', 'jump', 'confirm', 'pause']) {
          const left = buffer[player][action] || 0;
          if (left > 0) {
            out[player][action] = true;
            buffer[player][action] = left - 1;
          } else {
            buffer[player][action] = 0;
          }
        }
      }
      // confirm/pause hanya dari P1 (keyboard) — mouse klik dibaca terpisah.
      const confirm = out.p1.confirm === true;
      const pause = out.p1.pause === true;
      if (confirm) buffer.p1.confirm = 0;
      if (pause) buffer.p1.pause = 0;
      out.confirm = confirm;
      out.pause = pause;
      out.anyKey = anyKey;
      anyKey = false;
      const clicked = mouse.clicked;
      mouse.clicked = false;
      out.mouseClicked = clicked;
      out.mouseX = mouse.clickX; out.mouseY = mouse.clickY;
      out.mouseHoverX = mouse.x; out.mouseHoverY = mouse.y;
      return out;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      if (canvas) {
        canvas.removeEventListener('mousemove', onMouseMove);
        canvas.removeEventListener('mousedown', onMouseDown);
      }
    },
  };
}
