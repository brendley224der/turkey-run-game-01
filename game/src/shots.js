// Deterministic screenshot scenes: each one plays the real rules forward from
// a fresh world for a fixed number of steps, steered by a simple autopilot,
// so the frame is what a short game really looks like and the same seed
// always gives the same frame. The game reads ?shot=start|play|end (and
// &stage=farmyard|kitchen) on load and stages itself before the first frame.
import { PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_KNIFE } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 22;
const KITCHEN_SECONDS = 12;
const KITCHEN_ARRIVE_METRES = 1000;
const END_SMART_SECONDS = 25;
const END_LIMIT_SECONDS = 180;
/** Jump lead (px): late enough that the turkey is still high while the
 * obstacle passes under it, early enough to clear it. */
const JUMP_GAP = 90;

/** Steer: jump over what is coming, slide under low beams, else run on. */
function autopilot(state) {
  const p = state.player;
  let nearest = null;
  let nearestX = Infinity;
  for (const obstacle of state.obstacles) {
    if (!obstacle.active || obstacle.hit) continue;
    // Still relevant while any part of it is ahead of the turkey's nose.
    if (obstacle.x + obstacle.width > p.x - 40 && obstacle.x < nearestX) {
      nearest = obstacle;
      nearestX = obstacle.x;
    }
  }
  if (nearest === null) return { move: 0, sliding: false, jump: false };
  const gap = nearestX - (p.x + PLAYER.width);
  if (nearest.kind === 'beam') {
    return { move: 0, sliding: gap < 260, jump: false };
  }
  if (nearest.kind === KIND_KNIFE) {
    // A knife falls on a spot: pace away from it instead of jumping into it.
    const centre = nearest.x + nearest.width / 2;
    const turkeyCentre = p.x + PLAYER.width / 2;
    return { move: centre > turkeyCentre ? -1 : 1, sliding: false, jump: false };
  }
  const jumpGap = JUMP_GAP;
  if (gap < jumpGap && p.onGround) {
    return { move: 0, sliding: false, jump: true };
  }
  return { move: 0, sliding: false, jump: false };
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * `stageName` (farmyard|kitchen) picks how far the play scene runs.
 */
export function stageShot(name, stageName, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title: let a run play out behind the overlay, then freeze on the title.
    world.start();
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      const decision = autopilot(world.state);
      if (decision.jump) world.jump();
      world.step(STEP, decision.move, decision.sliding, false);
    }
    world.state.screen = SCREEN_TITLE;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.start();
  if (name === 'end') {
    // A good run first, then a hurried player who stops dodging and gets caught.
    for (let i = 0; i < END_SMART_SECONDS / STEP; i += 1) {
      const decision = autopilot(world.state);
      if (decision.jump) world.jump();
      const events = world.step(STEP, decision.move, decision.sliding, false);
      if (events & EVENT_OVER) break;
    }
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      const events = world.step(STEP, 0, false, false);
      if (events & EVENT_OVER) break;
    }
    const over = world.state.lives === 0 || world.state.screen === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (stageName === 'kitchen') {
    // Fast-forward to the kitchen, then play a few seconds inside it.
    for (let i = 0; i < 200 / STEP; i += 1) {
      if (world.state.distance >= KITCHEN_ARRIVE_METRES) break;
      const decision = autopilot(world.state);
      if (decision.jump) world.jump();
      const events = world.step(STEP, decision.move, decision.sliding, false);
      if (events & EVENT_OVER) break;
    }
    for (let i = 0; i < KITCHEN_SECONDS / STEP; i += 1) {
      const decision = autopilot(world.state);
      if (decision.jump) world.jump();
      const events = world.step(STEP, decision.move, decision.sliding, false);
      if (events & EVENT_OVER) break;
    }
    // Frame the chase: pull Gus into view, as after a stumble.
    world.state.farmer.gap = Math.min(world.state.farmer.gap, 150);
    const over = world.state.lives === 0 || world.state.screen === 'over';
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
    const decision = autopilot(world.state);
    if (decision.jump) world.jump();
    const events = world.step(STEP, decision.move, decision.sliding, false);
    if (events & EVENT_OVER) break;
  }
  // Frame the chase: pull Gus into view, as after a stumble.
  world.state.farmer.gap = Math.min(world.state.farmer.gap, 150);
  const over = world.state.lives === 0 || world.state.screen === 'over';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
