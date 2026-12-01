// The Gravity Harvest simulation: ship, pods, debris, combo, waves.
//
// Pure state plus one update step — no drawing, no sound. The step emits
// named events ('collect', 'hit', ...) that main.js turns into sound, and
// render.js draws whatever the state holds. Positions are polar: every
// entity lives at an angle on one of the three rings around the hole, and
// cartesian coordinates are derived only for collision tests and drawing.

import {
  VIEW, RINGS, SHIP, POD, COMBO, DEBRIS, WAVE,
  podsNeededForWave, debrisTargetForWave, holeRadiusForWave, podSpawnIntervalForWave,
} from './config.js';
import { rngRange, rngPickWeighted } from './rng.js';

const TAU = Math.PI * 2;

export function polarToXY(angle, radius) {
  return {
    x: VIEW.centerX + Math.cos(angle) * radius,
    y: VIEW.centerY + Math.sin(angle) * radius,
  };
}

export function angleGap(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

export function createWorld(rng) {
  const state = {
    rng,
    time: 0,
    attract: true, // title-screen autopilot until the first launch
    finished: false,
    score: 0,
    lives: SHIP.startLives,
    wave: 1,
    harvested: 0,
    podsNeeded: podsNeededForWave(1),
    totalPods: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    nearMisses: 0,
    extraLifeIndex: 0,
    ship: {
      angle: -Math.PI / 2,
      radius: RINGS[1].radius,
      ring: 1,
      dashSecondsLeft: 0,
      dashCooldownLeft: 0,
      invulnerableSecondsLeft: 0,
    },
    pods: [],
    debris: [],
    particles: [],
    popups: [],
    podSpawnTimer: 0.4,
    shake: 0,
    flash: 0,
    banner: null,
    lastDeathReason: '',
    events: [],
  };
  fillDebris(state);
  return state;
}

export function resetRun(state) {
  state.attract = false;
  state.finished = false;
  state.score = 0;
  state.lives = SHIP.startLives;
  state.wave = 1;
  state.harvested = 0;
  state.podsNeeded = podsNeededForWave(1);
  state.totalPods = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.bestCombo = 0;
  state.nearMisses = 0;
  state.extraLifeIndex = 0;
  state.ship.angle = -Math.PI / 2;
  state.ship.radius = RINGS[1].radius;
  state.ship.ring = 1;
  state.ship.dashSecondsLeft = 0;
  state.ship.dashCooldownLeft = 0;
  state.ship.invulnerableSecondsLeft = 0;
  state.pods.length = 0;
  state.debris.length = 0;
  state.particles.length = 0;
  state.popups.length = 0;
  state.podSpawnTimer = 0.4;
  state.shake = 0;
  state.flash = 0;
  state.lastDeathReason = '';
  fillDebris(state);
  setBanner(state, 'WAVE 1', `Harvest ${state.podsNeeded} pods — inner ring pays ×3`);
}

export function shipPosition(state) {
  return polarToXY(state.ship.angle, state.ship.radius);
}

export function comboMultiplier(state) {
  return Math.min(Math.max(state.combo, 1), COMBO.maxMultiplier);
}

function setBanner(state, title, sub) {
  state.banner = { title, sub, t: 0, duration: 2.4 };
}

function addPopup(state, x, y, text, color, size = 22) {
  state.popups.push({ x, y, text, color, size, t: 0, duration: 1.1 });
}

function burst(state, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = state.rng() * TAU;
    const v = speed * (0.3 + state.rng() * 0.9);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0,
      maxLife: 0.35 + state.rng() * 0.55,
      color,
      size: 2 + state.rng() * 3,
    });
  }
}

function spawnPod(state) {
  const ring = rngPickWeighted(state.rng, POD.ringWeights);
  // Spawn ahead of the ship so every pod is a decision, not a surprise.
  const ahead = rngRange(state.rng, 0.9, 2.6);
  state.pods.push({
    angle: state.ship.angle + ahead,
    ring,
    age: 0,
    pulse: state.rng() * TAU,
  });
}

function spawnDebris(state) {
  const ring = Math.floor(state.rng() * RINGS.length);
  const radius = rngRange(state.rng, DEBRIS.radiusMin, DEBRIS.radiusMax);
  const verts = [];
  const points = 7 + Math.floor(state.rng() * 3);
  for (let i = 0; i < points; i++) {
    verts.push({ a: (i / points) * TAU, r: radius * rngRange(state.rng, 0.72, 1.05) });
  }
  state.debris.push({
    // Debris enters opposite the ship so the player always sees it coming.
    angle: state.ship.angle + Math.PI + rngRange(state.rng, -0.8, 0.8),
    ring,
    radius,
    speedRatio: rngRange(state.rng, DEBRIS.speedRatioMin, DEBRIS.speedRatioMax),
    rotation: state.rng() * TAU,
    rotationSpeed: rngRange(state.rng, -1.4, 1.4),
    verts,
    nearMissArmed: true,
  });
}

function fillDebris(state) {
  const target = debrisTargetForWave(state.wave);
  while (state.debris.length < target) spawnDebris(state);
}

function collectPod(state, pod) {
  const pos = polarToXY(pod.angle, RINGS[pod.ring].radius);
  burst(state, pos.x, pos.y, '#80ed99', 12, 130);
  if (state.attract) return;
  state.combo += 1;
  state.comboTimer = COMBO.windowSeconds;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const points = POD.baseValue * RINGS[pod.ring].multiplier * comboMultiplier(state);
  state.score += points;
  state.harvested += 1;
  state.totalPods += 1;
  addPopup(state, pos.x, pos.y - 18, `+${points}`, RINGS[pod.ring].color, comboMultiplier(state) >= 4 ? 28 : 22);
  state.events.push({ type: 'collect', combo: comboMultiplier(state) });
  checkExtraLife(state);
  if (state.harvested >= state.podsNeeded) advanceWave(state);
}

function checkExtraLife(state) {
  while (state.extraLifeIndex < WAVE.extraLifeAt.length && state.score >= WAVE.extraLifeAt[state.extraLifeIndex]) {
    state.extraLifeIndex += 1;
    if (state.lives < SHIP.maxLives) {
      state.lives += 1;
      setBanner(state, 'EXTRA SHIP', `${state.lives} ships in the fleet`);
      state.events.push({ type: 'extraLife' });
    }
  }
}

function advanceWave(state) {
  state.score += WAVE.clearBonus;
  state.wave += 1;
  state.harvested = 0;
  state.podsNeeded = podsNeededForWave(state.wave);
  setBanner(state, `WAVE ${state.wave}`, `The hole grows — harvest ${state.podsNeeded} pods (+${WAVE.clearBonus} bonus)`);
  state.events.push({ type: 'waveClear' });
  fillDebris(state);
  checkExtraLife(state);
}

function hitDebris(state, rock) {
  const pos = shipPosition(state);
  burst(state, pos.x, pos.y, '#ff9f1c', 30, 230);
  burst(state, pos.x, pos.y, '#e76f51', 18, 150);
  state.shake = 1;
  state.flash = 1;
  state.combo = 0;
  state.comboTimer = 0;
  state.lives -= 1;
  state.lastDeathReason = `Debris impact on the ${RINGS[rock.ring].name.toLowerCase()} ring`;
  state.events.push({ type: 'hit' });
  if (state.lives <= 0) {
    state.finished = true;
    state.popups.length = 0; // the wreck speaks for itself; no stale score popups
    state.events.push({ type: 'gameOver' });
  } else {
    state.ship.invulnerableSecondsLeft = SHIP.invulnerableAfterHitSeconds;
    setBanner(state, 'HULL BREACH', `${state.lives} ${state.lives === 1 ? 'ship' : 'ships'} left — debris impact`);
  }
}

function autopilotRing(state) {
  // Title attract mode: chase the nearest pod ahead, never collide.
  let best = null;
  let bestGap = Infinity;
  for (const pod of state.pods) {
    const gap = angleGap(pod.angle, state.ship.angle);
    const ahead = gap > 0 ? gap : gap + TAU;
    if (ahead < bestGap) {
      bestGap = ahead;
      best = pod;
    }
  }
  return best ? best.ring : 1;
}

export function updateWorld(state, dt, control) {
  const ship = state.ship;

  // --- steering -----------------------------------------------------------
  let targetRing = ship.ring;
  if (state.attract) targetRing = autopilotRing(state);
  else if (control.ringTarget !== null && control.ringTarget !== undefined) targetRing = control.ringTarget;
  ship.ring = Math.min(Math.max(targetRing, 0), RINGS.length - 1);

  const targetRadius = RINGS[ship.ring].radius;
  const radiusGap = targetRadius - ship.radius;
  const maxStep = SHIP.radiusTweenSpeed * dt;
  ship.radius += Math.abs(radiusGap) <= maxStep ? radiusGap : Math.sign(radiusGap) * maxStep;

  if (!state.attract && control.dashPressed && ship.dashCooldownLeft <= 0 && ship.dashSecondsLeft <= 0) {
    ship.dashSecondsLeft = SHIP.dashSeconds;
    ship.dashCooldownLeft = SHIP.dashCooldownSeconds;
    state.events.push({ type: 'dash' });
  }
  ship.dashSecondsLeft = Math.max(0, ship.dashSecondsLeft - dt);
  ship.dashCooldownLeft = Math.max(0, ship.dashCooldownLeft - dt);
  ship.invulnerableSecondsLeft = Math.max(0, ship.invulnerableSecondsLeft - dt);

  const speed = SHIP.tangentialSpeed * (ship.dashSecondsLeft > 0 ? SHIP.dashSpeedMultiplier : 1);
  ship.angle = (ship.angle + (speed / ship.radius) * dt) % TAU;

  // Engine trail.
  const pos = shipPosition(state);
  if (state.rng() < 0.75) {
    const back = ship.angle + Math.PI / 2 + Math.PI; // opposite the heading
    state.particles.push({
      x: pos.x + Math.cos(back) * 12,
      y: pos.y + Math.sin(back) * 12,
      vx: Math.cos(back) * 40 + rngRange(state.rng, -14, 14),
      vy: Math.sin(back) * 40 + rngRange(state.rng, -14, 14),
      life: 0,
      maxLife: 0.4,
      color: ship.dashSecondsLeft > 0 ? '#ffd166' : '#4cc9f0',
      size: 2.5,
    });
  }

  // --- pods ---------------------------------------------------------------
  state.podSpawnTimer -= dt;
  if (state.podSpawnTimer <= 0) {
    if (state.pods.length < POD.maxOnField) spawnPod(state);
    state.podSpawnTimer = podSpawnIntervalForWave(state.wave);
  }
  for (let i = state.pods.length - 1; i >= 0; i--) {
    const pod = state.pods[i];
    pod.age += dt;
    pod.pulse += dt * 5;
    pod.angle = (pod.angle + ((SHIP.tangentialSpeed * POD.driftRatio) / RINGS[pod.ring].radius) * dt) % TAU;
    if (pod.age >= POD.lifetimeSeconds) {
      state.pods.splice(i, 1);
      continue;
    }
    const podPos = polarToXY(pod.angle, RINGS[pod.ring].radius);
    if (Math.hypot(podPos.x - pos.x, podPos.y - pos.y) < SHIP.radius + POD.radius + 3) {
      state.pods.splice(i, 1);
      collectPod(state, pod);
    }
  }

  // --- debris -------------------------------------------------------------
  fillDebris(state);
  const shielded = ship.invulnerableSecondsLeft > 0 && ship.dashSecondsLeft <= 0;
  for (const rock of state.debris) {
    rock.angle = (rock.angle - ((SHIP.tangentialSpeed * rock.speedRatio) / RINGS[rock.ring].radius) * dt) % TAU;
    rock.rotation += rock.rotationSpeed * dt;
    if (state.attract || state.finished) continue;
    const rockPos = polarToXY(rock.angle, RINGS[rock.ring].radius);
    const dist = Math.hypot(rockPos.x - pos.x, rockPos.y - pos.y);
    if (!shielded && ship.dashSecondsLeft <= 0 && dist < SHIP.radius + rock.radius - 2) {
      hitDebris(state, rock);
      // Respawn the rock far away so one pass cannot chain two hits.
      rock.angle = ship.angle + Math.PI + rngRange(state.rng, -0.6, 0.6);
      rock.nearMissArmed = false;
      continue;
    }
    if (dist > COMBO.nearMissOuterBand + 30) rock.nearMissArmed = true;
    else if (
      rock.nearMissArmed && !shielded &&
      dist >= COMBO.nearMissInnerBand && dist < COMBO.nearMissOuterBand
    ) {
      rock.nearMissArmed = false;
      state.nearMisses += 1;
      state.score += COMBO.nearMissPoints;
      state.comboTimer = Math.min(COMBO.windowSeconds, state.comboTimer + COMBO.nearMissTimerRefresh);
      addPopup(state, pos.x, pos.y - 26, `NEAR MISS +${COMBO.nearMissPoints}`, '#ffd166', 20);
      state.events.push({ type: 'nearMiss' });
      checkExtraLife(state);
    }
  }

  // --- combo timer ----------------------------------------------------------
  if (!state.attract && state.combo > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 0;
      state.comboTimer = 0;
    }
  }

  updateVisuals(state, dt);
}

// Time, particles, popups, banner and shake — advanced by updateWorld during
// play and on their own behind the game-over screen, so the wreck's sparks
// keep settling while the final score is read.
export function updateVisuals(state, dt) {
  state.time += dt;
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      state.particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 1.6 * dt;
    p.vy *= 1 - 1.6 * dt;
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.t += dt;
    p.y -= 34 * dt;
    if (p.t >= p.duration) state.popups.splice(i, 1);
  }
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t >= state.banner.duration) state.banner = null;
  }
  state.shake = Math.max(0, state.shake - dt * 2.2);
  state.flash = Math.max(0, state.flash - dt * 2.6);
}

export function holeRadius(state) {
  return holeRadiusForWave(state.wave);
}
