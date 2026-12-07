// Keyboard and mouse state, kept as plain flags the world reads each step.
// Clicking a planet sets it as the navigation target; clicking empty space
// clears the target. Enter starts the game, R restarts, P pauses, M mutes.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    scan: false, // held: E or Space
    clicked: null, // {x, y} in canvas pixels, consumed by main.js
    enter: false, restart: false, pause: false, mute: false,
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  KeyE: 'scan', Space: 'scan',
};

export function bindInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    const flag = KEYMAP[event.code];
    if (flag) {
      input[flag] = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      input.enter = true;
    } else if (event.code === 'KeyR') {
      input.restart = true;
    } else if (event.code === 'KeyP') {
      input.pause = true;
    } else if (event.code === 'KeyM') {
      input.mute = true;
    }
  });
  window.addEventListener('keyup', (event) => {
    const flag = KEYMAP[event.code];
    if (flag) input[flag] = false;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  // Losing the window must not leave a key stuck down.
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = input.scan = false;
  });
}
