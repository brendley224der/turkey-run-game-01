// The run itself: state, spawning, physics, the farmer's chase, collisions.
// One job: given a step of time and an input, move the world forward.
// Rendering never lives here; input never lives here.
import { FARMER, GROUND_Y, OBSTACLES, PICKUPS, PLAYER, RUN, STAGES, STEP, VIEW } from './config.js';
import { makeRandom, randomInt, randomPick } from './random.js';

export const KIND_FENCE = 'fence';
export const KIND_KNIFE = 'knife';
export const EVENT_OVER = 1;
export const EVENT_ESCAPED = 2;
export const EVENT_HIT = 4;
export const EVENT_PICKUP = 8;

export function stageFor(distanceMetres) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distanceMetres >= candidate.from) stage = candidate;
  }
  return stage;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const state = {
    screen: 'title',
    time: 0,
    distance: 0, // metres run
    score: 0,
    lives: RUN.startLives,
    speed: PLAYER.baseSpeed,
    stage: STAGES[0],
    player: {
      x: 300,
      y: GROUND_Y - PLAYER.height,
      vy: 0,
      onGround: true,
      sliding: false,
      hidden: false,
      hideTimer: 0,
      runPhase: 0,
    },
    farmer: {
      gap: FARMER.startGap,
      mode: 'chase', // chase | search | lunge
      modeTimer: 0,
      runPhase: 0,
    },
    obstacles: [],
    pickups: [],
    particles: [],
    floaters: [],
    nextSpawnX: VIEW.width + 200,
    best: 0,
    muted: false,
    // True while the turkey is tucked inside a haystack.
    haystack: null,
  };

  function reset() {
    state.screen = 'title';
    state.time = 0;
    state.distance = 0;
    state.score = 0;
    state.lives = RUN.startLives;
    state.speed = PLAYER.baseSpeed;
    state.stage = STAGES[0];
    state.player.x = 300;
    state.player.y = GROUND_Y - PLAYER.height;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.sliding = false;
    state.player.hidden = false;
    state.player.hideTimer = 0;
    state.player.runPhase = 0;
    state.farmer.gap = FARMER.startGap;
    state.farmer.mode = 'chase';
    state.farmer.modeTimer = 0;
    state.farmer.runPhase = 0;
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.floaters = [];
    state.nextSpawnX = VIEW.width + 200;
    state.haystack = null;
  }

  function playerBox() {
    const p = state.player;
    const height = p.sliding ? PLAYER.slideHeight : PLAYER.height;
    // On the ground the box sits on the ground line; mid-jump it follows p.y.
    const y = p.onGround ? GROUND_Y - height : p.y;
    return { x: p.x, y, width: PLAYER.width, height };
  }

  function overlaps(a, b) {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }

  function spawnObstacle(x) {
    const stage = state.stage;
    const kind = randomPick(rng, stage.kinds);
    const def = OBSTACLES[kind];
    const obstacle = {
      kind,
      x,
      width: def.width,
      height: def.height,
      active: true,
      hit: false,
      passed: false,
    };
    if (kind === KIND_KNIFE) {
      // Knives fall from the sky onto a marked spot; the shadow tracks the
      // blade, so a player watching it can pace away from the landing spot.
      obstacle.y = -def.height;
      obstacle.speed = randomInt(rng, 380, 520) + state.distance * 0.05;
      obstacle.groundY = GROUND_Y;
    } else if (kind === 'oven') {
      // The oven door swings open and shut; open, its flames reach out.
      obstacle.y = GROUND_Y - def.height;
      obstacle.cycle = rng() * Math.PI * 2;
      obstacle.open = false;
    } else if (kind === 'beam') {
      obstacle.y = GROUND_Y - def.height;
    } else {
      obstacle.y = GROUND_Y - def.height;
    }
    state.obstacles.push(obstacle);
    return obstacle;
  }

  function spawnPickup(x, kind) {
    const def = PICKUPS[kind];
    const y = kind === 'corn' && rng() < 0.5
      ? GROUND_Y - 150 - rng() * 60 // a high arc of corn, worth a jump
      : GROUND_Y - 90 - rng() * 40;
    state.pickups.push({ kind, x, y, width: def.width, height: def.height, active: true, bob: rng() * 6 });
  }

  function spawnHaystack(x) {
    state.haystack = { x, width: 110, height: 96, y: GROUND_Y - 96, active: true };
  }

  function spawnAhead() {
    const stage = state.stage;
    const difficulty = Math.min(1, state.distance / RUN.escapeDistance);
    const gapBase = 500 - difficulty * 100;
    const x = state.nextSpawnX;
    const roll = rng();
    if (roll < 0.16 && state.haystack === null && state.distance > 120) {
      spawnHaystack(x);
      state.nextSpawnX = x + 260;
      return;
    }
    spawnObstacle(x);
    if (rng() < 0.55) {
      const kind = rng() < 0.72 ? 'corn' : rng() < 0.6 ? 'feather' : 'pie';
      const px = x + 130 + rng() * 90;
      spawnPickup(px, kind);
      if (kind === 'corn' && rng() < 0.5) spawnPickup(px + 44, 'corn');
      if (kind === 'corn' && rng() < 0.4) spawnPickup(px + 88, 'corn');
    }
    state.nextSpawnX = x + gapBase + rng() * 260;
  }

  function burst(x, y, colour, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        x, y,
        vx: (rng() - 0.5) * 320,
        vy: -rng() * 260,
        life: 0.5 + rng() * 0.4,
        age: 0,
        colour,
        size: 3 + rng() * 5,
      });
    }
  }

  function floater(x, y, text, colour) {
    state.floaters.push({ x, y, text, colour, age: 0, life: 1.1 });
  }

  function stumble() {
    state.lives -= 1;
    state.farmer.gap = Math.max(40, state.farmer.gap - FARMER.stumbleGain);
    state.speed = PLAYER.minSpeed;
    burst(state.player.x + 40, GROUND_Y - 40, '#d97b2f', 14);
    if (state.lives <= 0) {
      state.screen = 'over';
      return EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function step(dt, move, sliding, wantHide) {
    if (state.screen !== 'play') return 0;
    state.time += dt;
    const p = state.player;
    const f = state.farmer;

    // Speed: Left/Right trims it; a stumble slows the turkey down.
    const target = PLAYER.baseSpeed + Math.min(60, state.distance * 0.04)
      + (move > 0 ? PLAYER.speedTrim : move < 0 ? -PLAYER.speedTrim : 0);
    state.speed += (Math.max(PLAYER.minSpeed, Math.min(PLAYER.maxSpeed, target)) - state.speed) * dt * 2;
    const scroll = state.speed * dt;
    state.distance += scroll / 34; // ~34 px per metre
    state.score += RUN.distanceScorePerMetre * (scroll / 34);
    state.stage = stageFor(state.distance);

    // The turkey's own vertical motion.
    p.runPhase += dt * (6 + state.speed / 60);
    if (p.hidden) {
      p.hideTimer -= dt;
      if (p.hideTimer <= 0) {
        p.hidden = false;
        state.haystack = null;
      }
    } else {
      if (!p.onGround) {
        p.vy += PLAYER.gravity * dt;
        p.y += p.vy * dt;
        if (p.y >= GROUND_Y - PLAYER.height) {
          p.y = GROUND_Y - PLAYER.height;
          p.vy = 0;
          p.onGround = true;
        }
      }
      p.sliding = sliding && p.onGround;
    }

    // Hiding: duck into a haystack while the farmer is close.
    if (wantHide && p.onGround && !p.hidden && state.haystack !== null) {
      const hay = state.haystack;
      if (Math.abs(p.x + PLAYER.width / 2 - (hay.x + hay.width / 2)) < 130) {
        p.hidden = true;
        p.hideTimer = 2.2;
        f.mode = 'search';
        f.modeTimer = 2.2;
      }
    }

    // The farmer: chases, searches, lunges.
    f.runPhase += dt * 7;
    if (f.mode === 'chase') {
      if (state.speed >= PLAYER.baseSpeed - 5) {
        f.gap = Math.min(FARMER.startGap + 60, f.gap + FARMER.recoverPerSecond * dt);
      }
      if (f.gap <= 0) {
        state.screen = 'over';
        return EVENT_OVER;
      }
    } else if (f.mode === 'search') {
      f.modeTimer -= dt;
      f.gap = Math.max(60, f.gap - FARMER.searchGainPerSecond * dt);
      if (f.modeTimer <= 0) {
        if (p.hidden) {
          // Found hiding in the hay: the farmer lunges.
          f.mode = 'lunge';
          f.modeTimer = 0.9;
          p.hidden = false;
          state.haystack = null;
        } else {
          f.mode = 'chase';
          f.gap = FARMER.startGap;
        }
      }
    } else if (f.mode === 'lunge') {
      f.modeTimer -= dt;
      f.gap = Math.max(0, f.gap - FARMER.lungeGain * dt * 3);
      if (f.gap <= 0) {
        state.screen = 'over';
        return EVENT_OVER;
      }
      if (f.modeTimer <= 0) f.mode = 'chase';
    }

    // Spawn and scroll the world. nextSpawnX is a world position: it scrolls
    // left with everything else, and new obstacles spawn just off the right.
    state.nextSpawnX -= scroll;
    while (state.nextSpawnX < VIEW.width + 320) spawnAhead();
    const box = playerBox();
    let events = 0;

    for (const obstacle of state.obstacles) {
      if (!obstacle.active) continue;
      if (obstacle.kind === KIND_KNIFE) {
        obstacle.y += obstacle.speed * dt;
        if (obstacle.y >= obstacle.groundY - obstacle.height) {
          obstacle.y = obstacle.groundY - obstacle.height;
          obstacle.active = false;
          burst(obstacle.x, GROUND_Y - 10, '#c0c0c0', 6);
        }
      } else if (obstacle.kind === 'oven') {
        obstacle.cycle += dt * 2.2;
        obstacle.open = Math.sin(obstacle.cycle) > 0.2;
      }
      obstacle.x -= scroll;
      if (obstacle.x + obstacle.width < -80) {
        obstacle.active = false;
        continue;
      }
      if (obstacle.hit || p.hidden || state.screen !== 'play') continue;
      // The danger zone of each kind: a low beam hangs with 40 px of clear
      // air under it (slide under); a shut oven is its own box; an open oven
      // throws flames up above it.
      let hitBox;
      if (obstacle.kind === 'beam') {
        hitBox = { x: obstacle.x, y: GROUND_Y - 118, width: obstacle.width, height: 78 };
      } else if (obstacle.kind === 'oven' && obstacle.open) {
        hitBox = { x: obstacle.x, y: GROUND_Y - 132, width: obstacle.width, height: 132 };
      } else {
        hitBox = { x: obstacle.x, y: obstacle.y, width: obstacle.width, height: obstacle.height };
      }
      // A low beam is cleared by sliding under it; anything else by jumping over.
      if (obstacle.kind === 'beam') {
        if (!p.sliding && overlaps(box, hitBox)) {
          obstacle.hit = true;
          events |= stumble();
        }
      } else if (overlaps(box, hitBox)) {
        obstacle.hit = true;
        events |= stumble();
        if (events & EVENT_OVER) return events;
      }
      if (!obstacle.passed && obstacle.x + obstacle.width < p.x) {
        obstacle.passed = true;
        state.score += 25;
      }
    }
    state.obstacles = state.obstacles.filter((o) => o.active && o.x + o.width > -120);

    if (state.haystack !== null) {
      state.haystack.x -= scroll;
      if (state.haystack.x + state.haystack.width < -80) state.haystack = null;
    }

    for (const pickup of state.pickups) {
      if (!pickup.active) continue;
      pickup.x -= scroll;
      pickup.bob += dt * 4;
      if (pickup.x + pickup.width < -40) {
        pickup.active = false;
        continue;
      }
      if (!p.hidden && overlaps(box, pickup)) {
        pickup.active = false;
        const def = PICKUPS[pickup.kind];
        state.score += def.score;
        if (def.life) state.lives = Math.min(5, state.lives + def.life);
        floater(pickup.x, pickup.y - 24, `+${def.score}`, pickup.kind === 'pie' ? '#ff5d8f' : '#ffd23f');
        burst(pickup.x + 15, pickup.y + 15, '#ffd23f', 8);
        events |= EVENT_PICKUP;
      }
    }
    state.pickups = state.pickups.filter((item) => item.active);

    // Particles and floaters age out.
    for (const particle of state.particles) {
      particle.age += dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 700 * dt;
    }
    state.particles = state.particles.filter((particle) => particle.age < particle.life);
    for (const item of state.floaters) item.age += dt;
    state.floaters = state.floaters.filter((item) => item.age < item.life);

    // Escaped: the woods at 1500 m.
    if (state.distance >= RUN.escapeDistance) {
      state.screen = 'win';
      state.score += 1000;
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  function jump() {
    const p = state.player;
    if (state.screen !== 'play' || p.hidden) return false;
    if (p.onGround) {
      p.vy = PLAYER.jumpVelocity;
      p.onGround = false;
      p.sliding = false;
      return true;
    }
    return false;
  }

  function start() {
    reset();
    state.screen = 'play';
  }

  function toTitle() {
    reset();
  }

  return {
    state,
    reset,
    start,
    toTitle,
    step,
    jump,
    playerBox,
    stageFor,
  };
}
