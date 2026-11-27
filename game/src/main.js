// Gobble Dash — entry point. Wires input, sound, the world and the renderer
// into one loop, owns the screens, and stages ?shot= scenes for screenshots.
// The only file that touches the DOM.
import { STEP, VIEW } from './config.js';
import { createWorld, EVENT_ESCAPED, EVENT_HIT, EVENT_OVER, EVENT_PICKUP } from './world.js';
import { createSoundBank } from './audio.js';
import { createInput } from './input.js';
import { BUTTONS, render } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const shot = params.get('shot');

const world = createWorld(seed);
const sounds = createSoundBank();
const state = world.state;
let paused = false;
let lastTime = 0;
let accumulator = 0;

// Best score across runs in this browser session.
let best = 0;
try {
  best = Number(window.localStorage.getItem('gobble-dash-best') ?? 0) || 0;
} catch {
  best = 0;
}
state.best = best;

function saveBest() {
  if (state.score > best) {
    best = Math.floor(state.score);
    state.best = best;
    try {
      window.localStorage.setItem('gobble-dash-best', String(best));
    } catch {
      // Private mode or no storage: the score still shows this session.
    }
  }
}

function handleEvents(events) {
  if (events & EVENT_PICKUP) sounds.corn();
  if (events & EVENT_HIT) {
    sounds.thud();
    sounds.spotted();
  }
  if (events & EVENT_OVER) {
    sounds.caught();
    saveBest();
  }
  if (events & EVENT_ESCAPED) {
    sounds.escaped();
    saveBest();
  }
}

function startRun() {
  sounds.unlock();
  sounds.gobble();
  world.start();
  paused = false;
}

const input = createInput((action) => {
  if (action === 'jump') {
    if (state.screen === 'title') startRun();
    else if (state.screen === 'over' || state.screen === 'win') startRun();
    else if (state.screen === 'play' && !paused && world.jump()) sounds.jump();
  } else if (action === 'confirm') {
    if (state.screen === 'title' || state.screen === 'over' || state.screen === 'win') startRun();
  } else if (action === 'pause') {
    if (state.screen === 'play') togglePause();
  } else if (action === 'mute') {
    state.muted = sounds.toggleMute();
  } else if (action === 'slide-press') {
    sounds.slide();
  }
});

function togglePause() {
  paused = !paused;
  state.screen = paused ? 'pause' : 'play';
}

// Mouse: buttons on the screens and the on-screen JUMP / SLIDE pads.
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function inside(point, button) {
  return point.x >= button.x && point.x <= button.x + button.w
    && point.y >= button.y && point.y <= button.y + button.h;
}

canvas.addEventListener('pointerdown', (event) => {
  const point = canvasPoint(event);
  sounds.unlock();
  if (state.screen === 'title' && inside(point, BUTTONS.start)) {
    startRun();
    return;
  }
  if ((state.screen === 'over' || state.screen === 'win') && inside(point, BUTTONS.restart)) {
    startRun();
    return;
  }
  if (state.screen === 'play' || state.screen === 'pause') {
    if (inside(point, BUTTONS.pause)) {
      togglePause();
      return;
    }
    if (inside(point, BUTTONS.mute)) {
      state.muted = sounds.toggleMute();
      return;
    }
    if (inside(point, BUTTONS.jump)) {
      if (world.jump()) sounds.jump();
      return;
    }
    if (inside(point, BUTTONS.slide)) {
      sounds.slide();
      return;
    }
  }
  // Anywhere else on the title / end screens starts a run; in play it jumps.
  if (state.screen === 'title' || state.screen === 'over' || state.screen === 'win') startRun();
  else if (state.screen === 'play' && !paused && world.jump()) sounds.jump();
});

// Keyboard restart on the end screens.
window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyR' && (state.screen === 'over' || state.screen === 'win')) startRun();
});

// A hook the play-test reads: the live state, and any error the game caught.
window.__gobbleDash = {
  get state() {
    return {
      screen: state.screen,
      score: Math.floor(state.score),
      distance: Math.floor(state.distance),
      lives: state.lives,
      farmerGap: Math.floor(state.farmer.gap),
      farmerMode: state.farmer.mode,
      obstacles: state.obstacles.length,
    };
  },
};
window.addEventListener('error', (event) => {
  window.__gobbleDashError = String(event.message || event.error || 'unknown error');
});

// Screenshot mode: stage a fixed scene before the first frame.
if (shot) {
  const staged = stageShot(shot, params.get('stage'), world);
  state.screen = staged.screen;
  state.best = staged.best;
  window.__gobbleDashShot = { shot, screen: staged.screen, score: Math.floor(state.score) };
}

function frame(time) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  if (!shot && state.screen === 'play' && !paused) {
    accumulator += elapsed;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const move = input.movingRight() ? 1 : input.movingLeft() ? -1 : 0;
      const hide = input.sliding() && state.farmer.gap < 200;
      const events = world.step(STEP, move, input.sliding(), hide);
      handleEvents(events);
      if (state.screen !== 'play') break;
    }
  }
  render(ctx, state, time / 1000);
  input.endFrame();
}

requestAnimationFrame(frame);
