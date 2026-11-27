// Everything the eye sees: backgrounds, the turkey, the farmer, obstacles,
// pickups, the HUD and the screens. One job: draw a world state on a canvas.
// No game logic lives here; main.js asks for a frame and gets one.
import { FARMER, GROUND_Y, PLAYER, RUN, VIEW } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

// Buttons the screens draw, in canvas coordinates, for click hit-testing.
export const BUTTONS = {
  start: { x: 490, y: 520, w: 300, h: 64, label: 'START THE RUN' },
  restart: { x: 490, y: 540, w: 300, h: 64, label: 'RUN AGAIN' },
  jump: { x: 1120, y: 590, w: 120, h: 90, label: 'JUMP' },
  slide: { x: 980, y: 590, w: 120, h: 90, label: 'SLIDE' },
  pause: { x: 1210, y: 16, w: 54, h: 40, label: 'II' },
  mute: { x: 1118, y: 16, w: 84, h: 40, label: 'SOUND' },
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, button, accent) {
  ctx.fillStyle = accent ? '#e36414' : 'rgba(60, 30, 10, 0.75)';
  roundRect(ctx, button.x, button.y, button.w, button.h, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
}

/** The turkey, drawn at (x, y) as its top-left, facing right. */
export function drawTurkey(ctx, x, y, width, height, phase, sliding, hidden) {
  if (hidden) return;
  ctx.save();
  ctx.translate(x, y);
  const bodyW = width;
  const bodyH = sliding ? height * 0.62 : height;
  const legSwing = Math.sin(phase) * 10;
  const lift = Math.abs(Math.sin(phase)) * 4;

  // Legs (two, scissoring while running).
  ctx.strokeStyle = '#e8a13a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bodyW * 0.3, bodyH - 6);
  ctx.lineTo(bodyW * 0.3 + legSwing, bodyH + 12 - lift);
  ctx.moveTo(bodyW * 0.55, bodyH - 6);
  ctx.lineTo(bodyW * 0.55 - legSwing, bodyH + 12 - lift);
  ctx.stroke();

  // Tail fan: five feathers fanning out behind.
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(6, bodyH * 0.42);
    ctx.rotate(-0.5 + (i + 2) * 0.28);
    ctx.fillStyle = i === 0 ? '#a0522d' : '#8b4513';
    ctx.beginPath();
    ctx.ellipse(-16, 0, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath();
    ctx.ellipse(-30, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body.
  ctx.fillStyle = '#7b4b21';
  ctx.beginPath();
  ctx.ellipse(bodyW * 0.52, bodyH * 0.55, bodyW * 0.42, bodyH * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#5d3517';
  ctx.beginPath();
  ctx.ellipse(bodyW * 0.5, bodyH * 0.55, bodyW * 0.24, bodyH * 0.26, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Neck and head.
  ctx.strokeStyle = '#7b4b21';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(bodyW * 0.86, bodyH * 0.5);
  ctx.quadraticCurveTo(bodyW * 0.95, bodyH * 0.2, bodyW * 0.9, bodyH * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#c98a4b';
  ctx.beginPath();
  ctx.arc(bodyW * 0.9, bodyH * 0.04, 13, 0, Math.PI * 2);
  ctx.fill();
  // Beak and wattle.
  ctx.fillStyle = '#e8a13a';
  ctx.beginPath();
  ctx.moveTo(bodyW * 0.9 + 10, bodyH * 0.04 - 2);
  ctx.lineTo(bodyW * 0.9 + 24, bodyH * 0.04 + 4);
  ctx.lineTo(bodyW * 0.9 + 10, bodyH * 0.04 + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d64545';
  ctx.beginPath();
  ctx.ellipse(bodyW * 0.9 + 12, bodyH * 0.04 + 12, 4, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(bodyW * 0.9 + 4, bodyH * 0.04 - 4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Farmer Gus, drawn at (x, y) as his top-left, chasing right. */
export function drawFarmer(ctx, x, y, phase, mode) {
  ctx.save();
  ctx.translate(x, y);
  const lean = mode === 'lunge' ? 0.28 : mode === 'search' ? -0.08 : 0.12;
  const legSwing = Math.sin(phase) * 12;
  ctx.rotate(lean * 0.3);

  // Legs.
  ctx.strokeStyle = '#3a2a1a';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 84);
  ctx.lineTo(26 + legSwing, 116);
  ctx.moveTo(44, 84);
  ctx.lineTo(44 - legSwing, 116);
  ctx.stroke();
  // Overalls.
  ctx.fillStyle = '#3f6fb5';
  ctx.fillRect(16, 44, 38, 44);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(16, 44, 38, 12);
  // Shirt arms reaching forward.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(50, 56);
  ctx.lineTo(66, 66);
  ctx.moveTo(50, 66);
  ctx.lineTo(64, 76);
  ctx.stroke();
  // Head, beard, straw hat.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(34, 30, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f5f5';
  ctx.beginPath();
  ctx.arc(34, 40, 11, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.ellipse(34, 18, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(20, 4, 28, 14);
  // Angry eyes.
  ctx.strokeStyle = '#1c1c1c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 26);
  ctx.lineTo(32, 29);
  ctx.moveTo(44, 26);
  ctx.lineTo(38, 29);
  ctx.stroke();
  // Pitchfork in hand.
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 40);
  ctx.lineTo(76, 108);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(70, 36);
  ctx.lineTo(76, 26);
  ctx.moveTo(76, 38);
  ctx.lineTo(82, 28);
  ctx.stroke();
  ctx.restore();

  if (mode === 'search') {
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', x + 34, y - 18);
  }
  if (mode === 'lunge') {
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GOTCHA!', x + 34, y - 18);
  }
}

function drawBackground(ctx, state, t) {
  const stage = state.stage;
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  gradient.addColorStop(0, stage.sky[0]);
  gradient.addColorStop(1, stage.sky[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const scroll = state.distance * 34;
  if (state.screen !== 'play' && state.screen !== 'over' && state.screen !== 'win') {
    // Title: a calm farmyard, no scrolling.
  }

  // Sun and drifting clouds.
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(1080, 110, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 248, 231, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 - scroll * 0.08 + t * 6) % 1500 + 1500) % 1500 - 120;
    ctx.beginPath();
    ctx.ellipse(cx, 90 + i * 46, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, 96 + i * 46, 52, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant hills / rooftops, slow parallax.
  ctx.fillStyle = 'rgba(120, 70, 30, 0.35)';
  for (let i = -1; i < 4; i += 1) {
    const hx = i * 420 - (scroll * 0.15 % 420);
    ctx.beginPath();
    ctx.ellipse(hx, GROUND_Y + 4, 260, 90, 0, Math.PI, 0);
    ctx.fill();
  }

  if (state.stage.name === 'The Kitchen') {
    drawKitchenRoom(ctx, state);
  } else {
    drawFarmyard(ctx, state, scroll);
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  // Scuffed dirt dashes scrolling past.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 10; i += 1) {
    const dx = ((i * 173 - scroll) % 1400 + 1400) % 1400 - 60;
    ctx.fillRect(dx, GROUND_Y + 34 + (i % 3) * 26, 46, 5);
  }
}

function drawFarmyard(ctx, state, scroll) {
  // Red barn, slow parallax.
  const barnX = 820 - (scroll * 0.3 % 1600);
  ctx.fillStyle = '#a93226';
  ctx.fillRect(barnX, GROUND_Y - 190, 260, 190);
  ctx.fillStyle = '#7e241b';
  ctx.beginPath();
  ctx.moveTo(barnX - 16, GROUND_Y - 190);
  ctx.lineTo(barnX + 130, GROUND_Y - 260);
  ctx.lineTo(barnX + 276, GROUND_Y - 190);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5f5f5';
  ctx.fillRect(barnX + 100, GROUND_Y - 110, 60, 110);
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(barnX + 100, GROUND_Y - 110);
  ctx.lineTo(barnX + 160, GROUND_Y);
  ctx.moveTo(barnX + 160, GROUND_Y - 110);
  ctx.lineTo(barnX + 100, GROUND_Y);
  ctx.stroke();

  // Fence posts scrolling by, faster parallax.
  ctx.fillStyle = '#8a6d3b';
  for (let i = 0; i < 14; i += 1) {
    const fx = ((i * 110 - scroll * 0.6) % 1500 + 1500) % 1500 - 80;
    ctx.fillRect(fx, GROUND_Y - 56, 10, 56);
  }
  ctx.fillRect(0, GROUND_Y - 44, VIEW.width, 6);

  // Autumn trees.
  for (let i = 0; i < 4; i += 1) {
    const tx = ((i * 380 - scroll * 0.45) % 1600 + 1600) % 1600 - 100;
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(tx, GROUND_Y - 120, 16, 120);
    ctx.fillStyle = i % 2 ? '#d97b2f' : '#c0392b';
    ctx.beginPath();
    ctx.arc(tx + 8, GROUND_Y - 150, 52, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKitchenRoom(ctx, state) {
  // Tiled wall.
  ctx.fillStyle = '#e8dcc8';
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  ctx.strokeStyle = 'rgba(120, 90, 60, 0.25)';
  ctx.lineWidth = 2;
  for (let x = 0; x < VIEW.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GROUND_Y);
    ctx.stroke();
  }
  for (let y = 0; y < GROUND_Y; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }
  // Window with the farm outside.
  ctx.fillStyle = '#87ceeb';
  ctx.fillRect(90, 90, 220, 170);
  ctx.fillStyle = '#7da05c';
  ctx.fillRect(90, 200, 220, 60);
  ctx.fillStyle = '#a93226';
  ctx.fillRect(150, 160, 90, 60);
  ctx.strokeStyle = '#5d3a24';
  ctx.lineWidth = 8;
  ctx.strokeRect(90, 90, 220, 170);
  ctx.beginPath();
  ctx.moveTo(200, 90);
  ctx.lineTo(200, 260);
  ctx.moveTo(90, 175);
  ctx.lineTo(310, 175);
  ctx.stroke();
  // Hanging pans.
  ctx.strokeStyle = '#3a3a3a';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i += 1) {
    const px = 980 + i * 90;
    ctx.beginPath();
    ctx.arc(px, 150, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, 120);
    ctx.lineTo(px, 96);
    ctx.stroke();
  }
  // The big oven at the back of the room.
  ctx.fillStyle = '#4a4a4a';
  ctx.fillRect(560, GROUND_Y - 260, 200, 260);
  ctx.fillStyle = '#2c2c2c';
  ctx.fillRect(580, GROUND_Y - 200, 160, 120);
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath();
  ctx.moveTo(600, GROUND_Y - 90);
  ctx.quadraticCurveTo(620, GROUND_Y - 160, 640, GROUND_Y - 90);
  ctx.quadraticCurveTo(660, GROUND_Y - 150, 680, GROUND_Y - 90);
  ctx.quadraticCurveTo(700, GROUND_Y - 160, 720, GROUND_Y - 90);
  ctx.closePath();
  ctx.fill();
}

function drawObstacle(ctx, obstacle) {
  const { kind, x } = obstacle;
  ctx.save();
  if (kind === 'fence') {
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(x, GROUND_Y - 64, 8, 64);
    ctx.fillRect(x + 26, GROUND_Y - 64, 8, 64);
    ctx.fillRect(x - 4, GROUND_Y - 56, 42, 8);
    ctx.fillRect(x - 4, GROUND_Y - 30, 42, 8);
  } else if (kind === 'pumpkin') {
    ctx.fillStyle = '#e67e22';
    ctx.beginPath();
    ctx.ellipse(x + 26, GROUND_Y - 23, 26, 23, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b95a12';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 26, GROUND_Y - 44);
    ctx.lineTo(x + 26, GROUND_Y - 4);
    ctx.stroke();
    ctx.fillStyle = '#2e7d32';
    ctx.fillRect(x + 22, GROUND_Y - 52, 8, 10);
  } else if (kind === 'haybale') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, x, GROUND_Y - 58, 84, 58, 10);
    ctx.fill();
    ctx.strokeStyle = '#a87c1f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, GROUND_Y - 40);
    ctx.lineTo(x + 74, GROUND_Y - 40);
    ctx.moveTo(x + 10, GROUND_Y - 20);
    ctx.lineTo(x + 74, GROUND_Y - 20);
    ctx.stroke();
  } else if (kind === 'beam') {
    // A low beam strung between two posts: 40 px of clear air under it, so a
    // sliding turkey fits and a standing one does not.
    ctx.fillStyle = '#6e4520';
    ctx.fillRect(x, GROUND_Y - 118, 10, 78);
    ctx.fillRect(x + 86, GROUND_Y - 118, 10, 78);
    ctx.fillRect(x, GROUND_Y - 118, 96, 16);
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('DUCK!', x + 48, GROUND_Y - 126);
  } else if (kind === 'oven') {
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(x, GROUND_Y - 96, 72, 96);
    if (obstacle.open) {
      ctx.fillStyle = '#ff9d00';
      ctx.beginPath();
      ctx.moveTo(x + 4, GROUND_Y - 96);
      ctx.quadraticCurveTo(x + 14, GROUND_Y - 140, x + 30, GROUND_Y - 100);
      ctx.quadraticCurveTo(x + 44, GROUND_Y - 132, x + 58, GROUND_Y - 100);
      ctx.quadraticCurveTo(x + 68, GROUND_Y - 128, x + 68, GROUND_Y - 96);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff8e7';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', x + 36, GROUND_Y - 106);
    } else {
      ctx.fillStyle = '#2c2c2c';
      ctx.fillRect(x + 10, GROUND_Y - 78, 52, 56);
      ctx.fillStyle = '#ff9d00';
      ctx.fillRect(x + 10, GROUND_Y - 78, 52, 6);
    }
  } else if (kind === 'knife') {
    // Falling carving knife, with a warning shadow tracking the blade.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 13, GROUND_Y + 6, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.moveTo(x + 13, obstacle.y);
    ctx.lineTo(x + 26, obstacle.y + 58);
    ctx.lineTo(x + 13, obstacle.y + 90);
    ctx.lineTo(x, obstacle.y + 58);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.fillRect(x + 8, obstacle.y - 26, 10, 28);
  } else if (kind === 'rollingpin') {
    ctx.fillStyle = '#d9b98a';
    roundRect(ctx, x, GROUND_Y - 30, 70, 30, 15);
    ctx.fill();
    ctx.fillStyle = '#8a6d3b';
    ctx.fillRect(x - 8, GROUND_Y - 22, 10, 14);
    ctx.fillRect(x + 68, GROUND_Y - 22, 10, 14);
  }
  ctx.restore();
}

function drawPickup(ctx, pickup, t) {
  const bob = Math.sin(pickup.bob + t * 3) * 4;
  const x = pickup.x;
  const y = pickup.y + bob;
  ctx.save();
  if (pickup.kind === 'corn') {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.ellipse(x + 15, y + 17, 11, 16, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.ellipse(x + 15, y + 2, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'feather') {
    ctx.fillStyle = '#e8a13a';
    ctx.beginPath();
    ctx.ellipse(x + 17, y + 15, 16, 8, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e7';
    ctx.beginPath();
    ctx.ellipse(x + 24, y + 8, 5, 3, -0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pickup.kind === 'pie') {
    ctx.fillStyle = '#b5651d';
    ctx.beginPath();
    ctx.moveTo(x, y + 26);
    ctx.lineTo(x + 36, y + 26);
    ctx.lineTo(x + 30, y + 6);
    ctx.lineTo(x + 6, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d64545';
    ctx.beginPath();
    ctx.arc(x + 18, y + 12, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHaystack(ctx, hay, t) {
  const shake = Math.sin(t * 9) * 1.5;
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(hay.x + shake, GROUND_Y);
  ctx.quadraticCurveTo(hay.x + hay.width / 2 + shake, GROUND_Y - 120, hay.x + hay.width + shake, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#a87c1f';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(hay.x + 16 + i * 22 + shake, GROUND_Y - 18 - i * 6);
    ctx.lineTo(hay.x + 26 + i * 22 + shake, GROUND_Y - 62 - i * 8);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(40, 20, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.fillStyle = '#fff8e7';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`SCORE ${Math.floor(state.score)}`, 24, 24);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${Math.floor(state.distance)} m / ${RUN.escapeDistance} m — ${state.stage.name}`, 24, 48);
  // Distance progress bar.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 420, 20, 300, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  const progress = Math.min(1, state.distance / RUN.escapeDistance);
  roundRect(ctx, 420, 20, 300 * progress, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('TO THE WOODS', 570, 46);
  // Lives as hearts.
  ctx.textAlign = 'left';
  ctx.font = '26px Georgia, serif';
  let hearts = '';
  for (let i = 0; i < state.lives; i += 1) hearts += '♥ ';
  ctx.fillStyle = '#ff5d8f';
  ctx.fillText(hearts || '—', 760, 32);
  // Farmer meter: how close Gus is.
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('FARMER', 900, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 900, 30, 180, 14, 7);
  ctx.fill();
  const closeness = 1 - Math.min(1, state.farmer.gap / (FARMER.startGap + 60));
  ctx.fillStyle = closeness > 0.75 ? '#e63946' : closeness > 0.45 ? '#e8a13a' : '#7da05c';
  roundRect(ctx, 900, 30, 180 * closeness, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff8e7';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(state.farmer.mode === 'search' ? 'SEARCHING…' : state.farmer.mode === 'lunge' ? 'HE SAW YOU!' : 'CHASING', 900, 56);
  drawButton(ctx, { ...BUTTONS.mute, label: state.muted ? 'MUTED' : 'SOUND' }, false);
  drawButton(ctx, BUTTONS.pause, false);
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = 'rgba(40, 20, 8, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('GOBBLE DASH', VIEW.width / 2, 150);
  ctx.font = 'italic 30px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('A Turkey Escape — Thanksgiving morning, and Farmer Gus is hungry', VIEW.width / 2, 200);
  // The hero turkey, big, mid-strut.
  drawTurkey(ctx, VIEW.width / 2 - 90, 250, 180, 150, t * 6, false, false);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('SPACE / ↑ — jump      ↓ — slide & hide in haystacks      ← → — pace yourself', VIEW.width / 2, 440);
  ctx.fillText('Dodge fences, pumpkins, knives and the oven. Grab corn, feathers and pie.', VIEW.width / 2, 472);
  ctx.fillText('Reach the woods 1500 m away — and do not let Gus catch you.', VIEW.width / 2, 504);
  drawButton(ctx, BUTTONS.start, true);
  if (state.best > 0) {
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(`Best score: ${Math.floor(state.best)}`, VIEW.width / 2, 620);
  }
  ctx.fillStyle = 'rgba(255, 248, 231, 0.8)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Click the game or press SPACE to start • P pauses • M mutes', VIEW.width / 2, 690);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(60, 10, 10, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a80';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('CAUGHT!', VIEW.width / 2, 180);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '26px Georgia, serif';
  ctx.fillText('Farmer Gus has you. The feast awaits… unless you run again.', VIEW.width / 2, 240);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Score ${Math.floor(state.score)}   •   Distance ${Math.floor(state.distance)} m`, VIEW.width / 2, 300);
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`Best score: ${Math.floor(state.best)}`, VIEW.width / 2, 340);
  drawFarmer(ctx, VIEW.width / 2 - 40, 400, 0, 'chase');
  drawTurkey(ctx, VIEW.width / 2 + 60, 470, 74, 62, 0, false, false);
  drawButton(ctx, BUTTONS.restart, true);
  ctx.fillStyle = 'rgba(255, 248, 231, 0.8)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Press R or click RUN AGAIN', VIEW.width / 2, 640);
}

function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(20, 50, 20, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('ESCAPED!', VIEW.width / 2, 180);
  ctx.fillStyle = '#fff8e7';
  ctx.font = '26px Georgia, serif';
  ctx.fillText('You made it to the woods. No Thanksgiving dinner for Gus this year.', VIEW.width / 2, 240);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`Score ${Math.floor(state.score)}   •   Distance ${Math.floor(state.distance)} m`, VIEW.width / 2, 300);
  drawTurkey(ctx, VIEW.width / 2 - 37, 380, 74, 62, 2.4, false, false);
  ctx.font = '20px Georgia, serif';
  ctx.fillText('The turkey lives to gobble another day.', VIEW.width / 2, 480);
  drawButton(ctx, BUTTONS.restart, true);
}

function drawPause(ctx) {
  ctx.fillStyle = 'rgba(20, 20, 20, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = '22px Georgia, serif';
  ctx.fillText('Press P or click to keep running', VIEW.width / 2, 390);
}

/** Draw one frame for `state` at time `t` (seconds). */
export function render(ctx, state, t) {
  drawBackground(ctx, state, t);
  const p = state.player;

  if (state.haystack !== null) drawHaystack(ctx, state.haystack, t);
  for (const obstacle of state.obstacles) {
    if (obstacle.active) drawObstacle(ctx, obstacle);
  }
  for (const pickup of state.pickups) {
    if (pickup.active) drawPickup(ctx, pickup, t);
  }

  // The farmer runs behind the turkey — except on the end screens, where the
  // screen itself draws the two of them.
  if (state.screen !== 'over' && state.screen !== 'win') {
    const farmerX = p.x - state.farmer.gap - FARMER.width;
    drawFarmer(ctx, farmerX, GROUND_Y - FARMER.height, state.farmer.runPhase, state.farmer.mode);
  }

  // The turkey.
  if (state.screen !== 'over' && state.screen !== 'win') {
    const boxHeight = p.sliding ? PLAYER.slideHeight : PLAYER.height;
    drawTurkey(ctx, p.x, p.onGround ? GROUND_Y - boxHeight : p.y, PLAYER.width, boxHeight, p.runPhase, p.sliding, p.hidden);
  }
  if (p.hidden) {
    ctx.fillStyle = '#fff8e7';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('…hiding…', p.x + 40, GROUND_Y - 130);
  }

  // Particles and score floaters.
  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.colour;
    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
  }
  ctx.globalAlpha = 1;
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - floater.age / floater.life);
    ctx.fillStyle = floater.colour;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(floater.text, floater.x, floater.y - floater.age * 40);
  }
  ctx.globalAlpha = 1;

  if (state.screen === 'play' || state.screen === 'pause') {
    drawHud(ctx, state);
    if (state.screen === 'play') {
      drawButton(ctx, BUTTONS.jump, false);
      drawButton(ctx, BUTTONS.slide, false);
    }
  }
  if (state.screen === 'title') drawTitle(ctx, state, t);
  if (state.screen === 'over') drawOver(ctx, state);
  if (state.screen === 'win') drawWin(ctx, state);
  if (state.screen === 'pause') drawPause(ctx);
}
