// Gravity Harvest — every tuning number in one place.
//
// The whole game in one rule: your ship orbits a black hole on one of three
// rings. Cargo pods drift on the rings; harvesting one pays 10 points times
// the ring multiplier times your combo. The inner ring pays triple but spins
// fastest and crowds you against the hole and its debris. Orbit closer,
// score more, don't fall in.

export const VIEW = {
  width: 1280,
  height: 720,
  centerX: 640,
  centerY: 404, // the black hole sits below the HUD band
};

// Ring 0 is the inner ring: closest to the hole, fastest, pays the most.
export const RINGS = [
  { radius: 152, multiplier: 3, name: 'INNER', color: '#ffd166' },
  { radius: 230, multiplier: 2, name: 'MID', color: '#4cc9f0' },
  { radius: 308, multiplier: 1, name: 'OUTER', color: '#80ed99' },
];

export const SHIP = {
  tangentialSpeed: 272, // px/s along the orbit; inner ring laps in ~3.5 s
  radiusTweenSpeed: 280, // px/s when shifting rings
  radius: 13,
  dashSpeedMultiplier: 1.7,
  dashSeconds: 0.4,
  dashCooldownSeconds: 1.8,
  invulnerableAfterHitSeconds: 1.4,
  startLives: 3,
  maxLives: 5,
};

export const POD = {
  baseValue: 10,
  radius: 11,
  driftRatio: 0.28, // pods drift with the orbit at 28% of ship speed
  lifetimeSeconds: 15,
  spawnIntervalSeconds: 1.15,
  minSpawnIntervalSeconds: 0.55,
  spawnIntervalWaveCut: 0.06,
  maxOnField: 7,
  // Spawn ring weights: inner, mid, outer.
  ringWeights: [0.3, 0.4, 0.3],
};

export const COMBO = {
  windowSeconds: 4.0,
  maxMultiplier: 8,
  nearMissPoints: 15,
  nearMissTimerRefresh: 1.0,
  nearMissInnerBand: 27, // px: closer than this is a collision, not a near miss
  nearMissOuterBand: 54, // px: inside this band a pass counts as a near miss
};

export const DEBRIS = {
  radiusMin: 13,
  radiusMax: 24,
  speedRatioMin: 0.38, // debris flies head-on at 38–62% of ship speed
  speedRatioMax: 0.62,
  baseCount: 1, // plus one per wave, capped
  maxCount: 9,
};

export const WAVE = {
  podsBase: 5, // pods to harvest in wave n: podsBase + n * podsPerWave
  podsPerWave: 3,
  clearBonus: 250,
  holeBaseRadius: 66,
  holeGrowPerWave: 5,
  holeMaxRadius: 104,
  extraLifeAt: [3000, 8000, 15000, 25000, 40000],
};

export function podsNeededForWave(wave) {
  return WAVE.podsBase + wave * WAVE.podsPerWave;
}

export function debrisTargetForWave(wave) {
  return Math.min(DEBRIS.baseCount + wave, DEBRIS.maxCount);
}

export function holeRadiusForWave(wave) {
  return Math.min(WAVE.holeBaseRadius + (wave - 1) * WAVE.holeGrowPerWave, WAVE.holeMaxRadius);
}

export function podSpawnIntervalForWave(wave) {
  return Math.max(POD.minSpawnIntervalSeconds, POD.spawnIntervalSeconds - wave * POD.spawnIntervalWaveCut);
}
