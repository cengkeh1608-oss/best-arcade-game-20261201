// Gravity Harvest — boot, fixed-step loop and the title/play/over machine.
//
// The simulation steps at a fixed 120 Hz so physics and collisions are
// identical at any display refresh rate; rendering happens once per
// animation frame. Sound events emitted by the world are drained here and
// handed to the synth in audio.js.

import { makeRng, seedFromUrl } from './rng.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { createWorld, resetRun, updateWorld, updateVisuals } from './world.js';
import { render } from './render.js';

const STEP_SECONDS = 1 / 120;
const MAX_FRAME_SECONDS = 0.1;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const input = makeInput(canvas);
const audio = makeAudio();
const state = createWorld(makeRng(seedFromUrl()));

let mode = 'title'; // 'title' | 'playing' | 'paused' | 'over'
let keyboardRing = state.ship.ring;
let mouseSteers = false;

function startRun() {
  resetRun(state);
  keyboardRing = state.ship.ring;
  mode = 'playing';
  audio.unlock();
  audio.launch();
}

function playEvents() {
  for (const event of state.events.splice(0, state.events.length)) {
    if (event.type === 'collect') audio.collect(event.combo);
    else if (event.type === 'nearMiss') audio.nearMiss();
    else if (event.type === 'dash') audio.dash();
    else if (event.type === 'hit') audio.hit();
    else if (event.type === 'waveClear') audio.waveClear();
    else if (event.type === 'extraLife') audio.extraLife();
    else if (event.type === 'gameOver') audio.gameOver();
  }
}

function handleActions(actions) {
  for (const action of actions) {
    if (action === 'confirm') {
      audio.unlock();
      if (mode === 'title' || mode === 'over') startRun();
    } else if (action === 'pause') {
      if (mode === 'playing') mode = 'paused';
      else if (mode === 'paused') mode = 'playing';
    } else if (action === 'mute') {
      audio.toggleMute();
    } else if (action === 'ring-in' && mode === 'playing') {
      keyboardRing = Math.max(0, state.ship.ring - 1);
      mouseSteers = false;
    } else if (action === 'ring-out' && mode === 'playing') {
      keyboardRing = Math.min(2, state.ship.ring + 1);
      mouseSteers = false;
    }
  }
  return actions.includes('dash');
}

let lastTimestamp = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const frameSeconds = Math.min((now - lastTimestamp) / 1000, MAX_FRAME_SECONDS);
  lastTimestamp = now;
  accumulator += frameSeconds;

  const actions = input.takeActions();
  const dashPressed = handleActions(actions);
  if (input.mouseSeen && input.mouseRing !== null) mouseSteers = true;

  let firstStep = true;
  while (accumulator >= STEP_SECONDS) {
    accumulator -= STEP_SECONDS;
    if (mode === 'playing' || mode === 'title') {
      updateWorld(state, STEP_SECONDS, {
        ringTarget: mouseSteers ? input.mouseRing : keyboardRing,
        dashPressed: firstStep && dashPressed,
      });
    } else if (mode === 'over') {
      updateVisuals(state, STEP_SECONDS);
    }
    firstStep = false;
    if (mode === 'playing' && state.finished) mode = 'over';
  }
  if (mode === 'playing') keyboardRing = state.ship.ring;

  playEvents();
  render(ctx, state, mode, audio.isMuted());
}

// Playtest handle: the bot drives real keys and reads this live state.
window.GH = {
  state,
  mode: () => mode,
  start: startRun,
  version: '1.0.0',
};

requestAnimationFrame(frame);
