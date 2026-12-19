// Keyboard and mouse controls; toggles are reported once per press.
export function makeInput(canvas, onToggle, onStart) {
  const keys = new Set();
  const mouse = { active: false, x: 0, y: 0 };
  addEventListener('keydown', e => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'KeyF') onToggle('flaps');
    if (e.code === 'KeyG') onToggle('gear');
    if (e.code === 'KeyB') onToggle('brake');
    if (e.code === 'KeyP') onToggle('pause');
    if (e.code === 'Enter' || e.code === 'Space') onStart();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  canvas.addEventListener('pointerdown', e => { mouse.active = true; move(e); onStart(); });
  addEventListener('pointerup', () => { mouse.active = false; });
  canvas.addEventListener('pointermove', move);
  function move(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width - .5) * 2;
    mouse.y = ((e.clientY - r.top) / r.height - .5) * 2;
  }
  return {
    read() {
      let pitch = (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0);
      let roll = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      if (mouse.active) { roll = Math.max(-1, Math.min(1, mouse.x * 1.5)); pitch = Math.max(-1, Math.min(1, -mouse.y * 1.4)); }
      return {
        pitch, roll,
        throttle: (keys.has('KeyW') || keys.has('ShiftLeft') ? 1 : 0) - (keys.has('KeyS') || keys.has('ControlLeft') ? 1 : 0),
        rudder: (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0),
      };
    },
  };
}
