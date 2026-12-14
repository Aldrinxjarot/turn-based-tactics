// Emberfall Tactics — input translation: mouse, touch and keyboard events
// become tile intents ({type:'tile'|'hover'|'key', ...}) for main.js.

import { COLS, ROWS, TILE } from './data.js';

export function attachInput(canvas, handlers) {
  const tileOf = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  };

  canvas.addEventListener('pointermove', (event) => handlers.hover(tileOf(event)));
  canvas.addEventListener('pointerleave', () => handlers.hover(null));
  canvas.addEventListener('pointerdown', (event) => {
    const tile = tileOf(event);
    if (tile) handlers.tile(tile.x, tile.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    };
    if (moves[key]) { event.preventDefault(); handlers.cursorMove(...moves[key]); }
    else if (key === 'enter' || key === ' ') { event.preventDefault(); handlers.confirm(); }
    else if (key === 'tab') { event.preventDefault(); handlers.cycle(); }
    else if (key === 'e') handlers.endTurn();
    else if (key === 'escape') handlers.cancel();
  });

  return { TILE };
}
