// Keyboard and pointer input. Keys are tracked by code so WASD and arrows both
// fly the ship; the game reads a plain {thrust,left,right,brake} snapshot each frame.
export function createInput() {
  return {
    keys: new Set(),
    thrust: false,
    left: false,
    right: false,
    brake: false,
    pressed: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
};

export function attachInput(input, target) {
  target.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) input.pressed.add(event.code);
    input.keys.add(event.code);
    sync(input);
  });
  target.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    sync(input);
  });
  target.addEventListener('blur', () => {
    input.keys.clear();
    sync(input);
  });
}

function sync(input) {
  input.thrust = input.keys.has('KeyW') || input.keys.has('ArrowUp');
  input.left = input.keys.has('KeyA') || input.keys.has('ArrowLeft');
  input.right = input.keys.has('KeyD') || input.keys.has('ArrowRight');
  input.brake = input.keys.has('KeyS') || input.keys.has('ArrowDown');
}

export function wasPressed(input, code) {
  return input.pressed.has(code);
}

export function clearPressed(input) {
  input.pressed.clear();
}

export function keyAction(code) {
  return KEYMAP[code] || null;
}
