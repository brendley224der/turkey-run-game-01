// Gobble Dash — tuning and world constants. One job: every number the game
// balances on lives here, so tuning never means hunting through logic.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const PLAYER_X = 300;
export const STEP = 1 / 60;

export const PLAYER = {
  width: 74,
  height: 62,
  slideHeight: 34,
  jumpVelocity: -1050,
  gravity: 2100,
  // px per second the turkey runs at full tilt; Left/Right trim it a little.
  baseSpeed: 340,
  minSpeed: 250,
  maxSpeed: 430,
  speedTrim: 70,
};

export const FARMER = {
  // Gap in px behind the turkey. 0 means caught.
  startGap: 300,
  // How much ground the farmer gains on every stumble.
  stumbleGain: 70,
  // How fast the gap opens again while the turkey runs clean at full speed.
  recoverPerSecond: 14,
  // While the turkey hides, the farmer closes in slowly, sniffing around.
  searchGainPerSecond: 26,
  // A lunge after spotting the turkey out of hiding.
  lungeGain: 110,
  width: 66,
  height: 118,
};

export const RUN = {
  startLives: 3,
  escapeDistance: 1500, // metres to the woods: reach it and you are free.
  cornScore: 100,
  featherScore: 500,
  pieScore: 250,
  distanceScorePerMetre: 10,
  // Stage boundaries in metres.
  farmyardEnd: 500,
  barnEnd: 1000,
};

// Spawn pacing, per stage. Gap shrinks and speed grows as the run goes on.
export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    sky: ['#f7b267', '#f4845f'],
    ground: '#8a5a2b',
    grass: '#7da05c',
    kinds: ['fence', 'pumpkin', 'haybale', 'knife'],
  },
  {
    name: 'The Barn',
    from: 500,
    sky: ['#e07a5f', '#b5654a'],
    ground: '#6e4520',
    grass: '#6d8a4f',
    kinds: ['fence', 'beam', 'pumpkin', 'knife', 'haybale'],
  },
  {
    name: 'The Kitchen',
    from: 1000,
    sky: ['#c96f4a', '#8d4a3a'],
    ground: '#5d3a24',
    grass: '#5f7a45',
    kinds: ['beam', 'oven', 'knife', 'rollingpin', 'pumpkin'],
  },
];

// Obstacle shapes: height is how tall they stand off the ground (jump over),
// or, for low ones, how low the bar hangs (slide under).
export const OBSTACLES = {
  fence: { width: 34, height: 64, jump: true, label: 'Fence' },
  pumpkin: { width: 52, height: 46, jump: true, label: 'Pumpkin' },
  haybale: { width: 84, height: 58, jump: true, label: 'Hay bale' },
  beam: { width: 96, height: 118, slide: true, label: 'Low beam' },
  oven: { width: 72, height: 96, jump: false, label: 'Oven door' },
  knife: { width: 26, height: 90, falling: true, label: 'Carving knife' },
  rollingpin: { width: 70, height: 30, jump: true, label: 'Rolling pin' },
};

export const PICKUPS = {
  corn: { width: 30, height: 34, score: 100 },
  feather: { width: 34, height: 30, score: 500 },
  pie: { width: 36, height: 30, score: 250, life: 1 },
};
