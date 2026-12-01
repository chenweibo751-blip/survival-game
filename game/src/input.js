// Ashenwood — input: keyboard state with edge-triggered presses, and
// mouse clicks that set a walk target in world coordinates.

const Input = {
  keys: {},
  pressed: {},
  mouse: { x: 0, y: 0, down: false },
  canvas: null,
};

function initInput(canvas) {
  Input.canvas = canvas;
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    Input.keys[e.code] = true;
    Input.pressed[e.code] = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    Input.keys[e.code] = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const sx = canvas.width / r.width;
    const sy = canvas.height / r.height;
    Input.mouse.x = (e.clientX - r.left) * sx;
    Input.mouse.y = (e.clientY - r.top) * sy;
    Input.mouse.down = true;
    if (window.__game) window.__game.clickAt(Input.mouse.x, Input.mouse.y);
  });
  window.addEventListener('blur', () => {
    Input.keys = {};
  });
}

function consumePressed(code) {
  if (Input.pressed[code]) {
    Input.pressed[code] = false;
    return true;
  }
  return false;
}

function endFrameInput() {
  Input.pressed = {};
  Input.mouse.down = false;
}
