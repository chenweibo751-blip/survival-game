// Ashenwood — every tuning number lives here, so the rest of the game
// only reads SETTINGS and never hard-codes a balance value.
const SETTINGS = {
  canvasWidth: 1440,
  canvasHeight: 900,
  worldWidth: 2400,
  worldHeight: 1600,

  // A full day lasts 75 seconds: morning, dusk, night, then dawn.
  dayLengthSec: 75,
  nightsToWin: 3,

  playerSpeed: 235,
  playerRadius: 18,
  axeRange: 82,
  axeDamage: 34,
  axeCooldownSec: 0.45,

  wolfSpeed: 152,
  wolfRadius: 16,
  wolfHealth: 100,
  wolfBite: 12,
  wolfBiteCooldownSec: 1.1,
  // A lit campfire holds wolves outside this radius.
  wolfFearRadius: 235,

  campfireCost: { wood: 5, stone: 3 },
  maxCampfires: 4,
  campfireLightRadius: 250,
  campfireHealPerSec: 2,
  lanternRadius: 195,

  hungerMax: 100,
  // Hunger empties in about two and a half minutes without food.
  hungerDrainPerSec: 100 / 150,
  healthMax: 100,
  starveDrainPerSec: 2,
  berryFood: 25,

  treeWood: 3,
  rockStone: 2,
  bushBerries: 4,
  gatherTimeSec: 0.9,
  resourceRespawnSec: 45,
  counts: { trees: 16, rocks: 9, bushes: 11 },

  scorePerNight: 100,
  scorePerGather: 5,
  scorePerWolf: 20,
};
