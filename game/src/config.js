// Emberkeep tuning: every number that shapes the game lives here.
const CONFIG = {
  canvasW: 1280,
  canvasH: 800,
  worldW: 2200,
  worldH: 1600,
  tile: 40,
  // One full day lasts this long in seconds; the night is the dangerous part.
  dayLength: 150,
  dayFraction: 0.52,
  duskFraction: 0.18,
  nightFraction: 0.30,
  // The player.
  playerSpeed: 205,
  playerRadius: 16,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainPerSec: 0.55,
  healthRegenNearFirePerSec: 1.6,
  starveDamagePerSec: 2.0,
  // Gathering.
  gatherRange: 64,
  gatherTimeSec: 0.9,
  woodPerTree: 3,
  stonePerRock: 3,
  berriesPerBush: 4,
  // Crafting recipes: what each build costs.
  recipes: {
    campfire: { wood: 5, stone: 3 },
    shelter: { wood: 8, stone: 0 },
    spear: { wood: 2, stone: 1 },
  },
  // The fire's safe light: wolves will not step inside it.
  fireLightRadius: 190,
  fireHealRadius: 150,
  // Wolves.
  wolfSpeed: 148,
  wolfRadius: 15,
  wolfHealth: 2,
  wolfBiteDamage: 12,
  wolfBiteCooldownSec: 1.1,
  wolfAttackRange: 34,
  wolvesBase: 2,
  wolvesPerDay: 1,
  wolvesMax: 7,
  spearReach: 62,
  spearDamage: 1,
  spearCooldownSec: 0.45,
  // Food.
  berryHunger: 16,
  meatHunger: 34,
  meatPerWolf: 2,
  // Win the island by living this many days.
  daysToWin: 5,
  // World density.
  treeCount: 46,
  rockCount: 22,
  bushCount: 18,
  flowerCount: 90,
  grassTuftCount: 160,
};
