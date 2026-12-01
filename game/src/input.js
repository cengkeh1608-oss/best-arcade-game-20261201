// Keyboard and mouse input for Gravity Harvest.
//
// Edge-triggered actions (ring shift, dash, start, pause, mute) are queued
// on keydown/click and drained once per simulation step by takeActions(), so
// a press is answered in the same frame the step runs. The mouse steers by
// distance: whichever ring the pointer is nearest is the ring the ship
// slides to, which makes the mouse a one-gesture orbit control.

import { VIEW, RINGS } from './config.js';

export function makeInput(canvas) {
  const queued = [];
  const input = {
    mouseRing: null, // ring index the pointer currently points at, or null
    mouseSeen: false,

    takeActions() {
      const actions = queued.splice(0, queued.length);
      return actions;
    },
  };

  function queue(action) {
    if (!queued.includes(action)) queued.push(action);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    switch (event.code) {
      case 'ArrowUp':
      case 'KeyW':
        queue('ring-in');
        event.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        queue('ring-out');
        event.preventDefault();
        break;
      case 'Space':
        queue('dash');
        event.preventDefault();
        break;
      case 'Enter':
        queue('confirm');
        break;
      case 'KeyP':
        queue('pause');
        break;
      case 'KeyM':
        queue('mute');
        break;
      default:
        break;
    }
  });

  function pointerRing(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * VIEW.width;
    const y = ((event.clientY - rect.top) / rect.height) * VIEW.height;
    const dist = Math.hypot(x - VIEW.centerX, y - VIEW.centerY);
    let best = 0;
    let bestGap = Infinity;
    for (let i = 0; i < RINGS.length; i++) {
      const gap = Math.abs(dist - RINGS[i].radius);
      if (gap < bestGap) {
        bestGap = gap;
        best = i;
      }
    }
    return best;
  }

  canvas.addEventListener('mousemove', (event) => {
    input.mouseRing = pointerRing(event);
    input.mouseSeen = true;
  });

  canvas.addEventListener('mousedown', () => {
    queue('confirm');
    queue('dash');
  });

  return input;
}
