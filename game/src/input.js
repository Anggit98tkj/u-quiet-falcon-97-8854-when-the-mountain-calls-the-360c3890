// Keyboard input for a turn-based game: one keypress is one turn.
// Arrows or WASD (or HJKL) move, . waits, G picks up, E drinks a potion,
// P pauses, Enter/Space confirms, R restarts after the run ends.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;

const MOVES = {
  ArrowUp: [0, -1], KeyW: [0, -1], KeyK: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1], KeyJ: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], KeyH: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0], KeyL: [1, 0],
};

export function createInput() {
  const queue = [];
  let actions = 0;

  window.addEventListener('keydown', (event) => {
    if (event.repeat) { event.preventDefault(); return; }
    if (MOVES[event.code]) { queue.push({ type: 'move', dx: MOVES[event.code][0], dy: MOVES[event.code][1] }); event.preventDefault(); return; }
    if (event.code === 'Period' || event.code === 'NumpadDecimal') { queue.push({ type: 'wait' }); event.preventDefault(); return; }
    if (event.code === 'KeyG') { queue.push({ type: 'pickup' }); event.preventDefault(); return; }
    if (event.code === 'KeyE') { queue.push({ type: 'potion' }); event.preventDefault(); return; }
    if (event.code === 'Space' || event.code === 'Enter') { actions |= ACTION_CONFIRM; event.preventDefault(); return; }
    if (event.code === 'KeyP' || event.code === 'Escape') { actions |= ACTION_PAUSE; event.preventDefault(); return; }
    if (event.code === 'KeyR') { actions |= ACTION_RESTART; event.preventDefault(); }
  });

  return {
    takeTurn() { return queue.shift() || null; },
    takeActions() { const taken = actions; actions = 0; return taken; },
  };
}
