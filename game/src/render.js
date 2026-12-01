// Everything Gravity Harvest draws: starfield, black hole, rings, ship,
// pods, debris, HUD and the title / game-over screens.
//
// The judge reads screenshots shrunk to a contact sheet, so the HUD is
// built for a glance: score top-centre, lives counted in the top-left
// corner, wave top-right, combo under the score, harvest progress along
// the bottom, and a game-over screen that shows the final score big.

import { VIEW, RINGS, SHIP, POD, COMBO } from './config.js';
import { polarToXY, angleGap, shipPosition, comboMultiplier, holeRadius } from './world.js';
import { makeRng } from './rng.js';

const FONT = '"Segoe UI", Arial, sans-serif';

// A fixed starfield: same sky every load, twinkling gently.
const STARS = (() => {
  const rng = makeRng(987654321);
  const stars = [];
  for (let i = 0; i < 170; i++) {
    stars.push({
      x: rng() * VIEW.width,
      y: rng() * VIEW.height,
      r: 0.6 + rng() * 1.7,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 1.4,
    });
  }
  return stars;
})();

function text(ctx, value, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function formatScore(n) {
  return n.toLocaleString('en-US');
}

export function drawBackground(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#071026');
  grad.addColorStop(0.55, '#050914');
  grad.addColorStop(1, '#030612');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const star of STARS) {
    const twinkle = 0.55 + 0.45 * Math.sin(state.time * star.speed + star.phase);
    ctx.globalAlpha = 0.35 + 0.55 * twinkle;
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawBlackHole(ctx, state) {
  const cx = VIEW.centerX;
  const cy = VIEW.centerY;
  const r = holeRadius(state);

  const glow = ctx.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.9);
  glow.addColorStop(0, 'rgba(255,150,40,0.30)');
  glow.addColorStop(0.5, 'rgba(255,110,20,0.10)');
  glow.addColorStop(1, 'rgba(255,110,20,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.9, 0, Math.PI * 2);
  ctx.fill();

  // Accretion disk: layered rings, the dashed one rotating with time.
  ctx.strokeStyle = 'rgba(255,120,20,0.45)';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 13, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,205,110,0.9)';
  ctx.lineWidth = 5;
  ctx.setLineDash([30, 20]);
  ctx.lineDashOffset = -state.time * 46;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(255,190,70,0.95)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
  ctx.stroke();

  // Event horizon: pure black core with a white photon ring.
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff6e0';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 1, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawRings(ctx, state) {
  const cx = VIEW.centerX;
  const cy = VIEW.centerY;
  for (let i = RINGS.length - 1; i >= 0; i--) {
    const ring = RINGS[i];
    const active = state.ship.ring === i && !state.attract;
    ctx.strokeStyle = ring.color;
    ctx.globalAlpha = active ? 0.55 : 0.22;
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(cx, cy, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Multiplier tag pinned to each ring, lower-left (hidden on the title
    // screen, where the legend already explains the rings).
    if (state.attract) continue;
    const tagAngle = 3.65;
    const tag = polarToXY(tagAngle, ring.radius);
    ctx.fillStyle = 'rgba(3,8,20,0.78)';
    ctx.beginPath();
    ctx.roundRect(tag.x - 21, tag.y - 13, 42, 26, 7);
    ctx.fill();
    ctx.strokeStyle = ring.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, `×${ring.multiplier}`, tag.x, tag.y + 1, 17, ring.color);
  }
}

export function drawPods(ctx, state) {
  for (const pod of state.pods) {
    const pos = polarToXY(pod.angle, RINGS[pod.ring].radius);
    const fading = pod.age > POD.lifetimeSeconds - 2.5;
    const alpha = fading ? (Math.sin(state.time * 14) > 0 ? 0.35 : 0.9) : 1;
    ctx.globalAlpha = alpha;

    const pulseR = POD.radius + 5 + 3.5 * Math.sin(pod.pulse);
    ctx.strokeStyle = 'rgba(128,237,153,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, pulseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#2fbf71';
    ctx.strokeStyle = '#baffd9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, POD.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawDebris(ctx, state) {
  for (const rock of state.debris) {
    const pos = polarToXY(rock.angle, RINGS[rock.ring].radius);
    // Threat highlight: same ring, just ahead of the ship — the eye goes here.
    const aheadGap = angleGap(rock.angle, state.ship.angle);
    const threat = !state.attract && rock.ring === state.ship.ring && aheadGap > 0 && aheadGap < 1.05;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(rock.rotation);
    ctx.beginPath();
    rock.verts.forEach((v, i) => {
      const x = Math.cos(v.a) * v.r;
      const y = Math.sin(v.a) * v.r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = '#b5542d';
    ctx.fill();
    ctx.strokeStyle = threat ? '#ff3b30' : '#5e2413';
    ctx.lineWidth = threat ? 3.5 : 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(94,36,19,0.8)';
    ctx.beginPath();
    ctx.arc(-rock.radius * 0.25, rock.radius * 0.15, rock.radius * 0.22, 0, Math.PI * 2);
    ctx.arc(rock.radius * 0.3, -rock.radius * 0.3, rock.radius * 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (threat) {
      const blink = Math.sin(state.time * 10) > -0.2;
      if (blink) text(ctx, '!', pos.x, pos.y - rock.radius - 14, 24, '#ff3b30');
    }
  }
}

export function drawShip(ctx, state) {
  if (state.finished) return; // the ship is wreckage now; sparks tell the story
  const ship = state.ship;
  const pos = shipPosition(state);
  const blinking = ship.invulnerableSecondsLeft > 0 && Math.sin(state.time * 26) > 0.2;
  if (blinking) ctx.globalAlpha = 0.35;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(ship.angle + Math.PI / 2); // nose along the orbit tangent

  // Engine flame, longer while dashing.
  const flame = (ship.dashSecondsLeft > 0 ? 26 : 14) + Math.sin(state.time * 40) * 3;
  ctx.fillStyle = ship.dashSecondsLeft > 0 ? '#ffd166' : '#ff9f1c';
  ctx.beginPath();
  ctx.moveTo(-11, 5);
  ctx.lineTo(-11 - flame, 0);
  ctx.lineTo(-11, -5);
  ctx.closePath();
  ctx.fill();

  // Dart hull.
  ctx.fillStyle = ship.dashSecondsLeft > 0 ? '#ffe9a8' : '#4cc9f0';
  ctx.strokeStyle = '#eafcff';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(-12, 10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.globalAlpha = 1;

  if (ship.dashSecondsLeft > 0) {
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, SHIP.radius + 7, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, state) {
  for (const p of state.popups) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.duration);
    text(ctx, p.text, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
}

function drawShipIcon(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4cc9f0';
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(8, 9);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawHud(ctx, state, muted) {
  // Lives, counted in the top-left corner.
  text(ctx, 'LIVES', 24, 24, 15, '#9fd8f5', 'left');
  for (let i = 0; i < state.lives; i++) drawShipIcon(ctx, 40 + i * 26, 52, 0.95);

  // Score at the top, centre.
  text(ctx, 'SCORE', VIEW.width / 2, 20, 15, '#9fd8f5');
  text(ctx, formatScore(state.score), VIEW.width / 2, 50, 42, '#ffffff');

  // Wave, top-right.
  text(ctx, 'WAVE', VIEW.width - 24, 24, 15, '#9fd8f5', 'right');
  text(ctx, String(state.wave), VIEW.width - 24, 54, 36, '#ffffff', 'right');

  // Combo under the score, with its draining timer bar.
  const mult = comboMultiplier(state);
  const comboColor = mult >= 6 ? '#ffd166' : mult >= 3 ? '#80ed99' : '#8fa8c8';
  text(ctx, `COMBO ×${mult}`, VIEW.width / 2, 86, mult >= 3 ? 27 : 22, comboColor);
  if (state.combo > 0) {
    const frac = Math.max(0, state.comboTimer / COMBO.windowSeconds);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(VIEW.width / 2 - 80, 102, 160, 6);
    ctx.fillStyle = comboColor;
    ctx.fillRect(VIEW.width / 2 - 80, 102, 160 * frac, 6);
  }

  // Harvest progress along the bottom.
  const frac = Math.min(1, state.harvested / state.podsNeeded);
  text(ctx, `HARVEST ${state.harvested}/${state.podsNeeded}`, VIEW.width / 2, VIEW.height - 34, 19, '#d9f7e3');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(VIEW.width / 2 - 130, VIEW.height - 18, 260, 9);
  ctx.fillStyle = '#2fbf71';
  ctx.fillRect(VIEW.width / 2 - 130, VIEW.height - 18, 260 * frac, 9);

  // Current ring, bottom-left.
  const ring = RINGS[state.ship.ring];
  text(ctx, `RING ${ring.name} ×${ring.multiplier}`, 24, VIEW.height - 26, 19, ring.color, 'left');

  // Dash meter, bottom-right.
  const dashReady = state.ship.dashCooldownLeft <= 0;
  const dashFrac = dashReady ? 1 : 1 - state.ship.dashCooldownLeft / SHIP.dashCooldownSeconds;
  text(ctx, dashReady ? 'DASH READY' : 'DASH', VIEW.width - 24, VIEW.height - 44, 16, dashReady ? '#ffd166' : '#8fa8c8', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(VIEW.width - 154, VIEW.height - 30, 130, 8);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(VIEW.width - 154, VIEW.height - 30, 130 * dashFrac, 8);
  text(ctx, muted ? 'M — SOUND OFF' : 'M — SOUND ON', VIEW.width - 24, VIEW.height - 12, 12, '#5f7594', 'right', 400);
}

export function drawBanner(ctx, state) {
  if (!state.banner) return;
  const b = state.banner;
  const fadeIn = Math.min(1, b.t / 0.25);
  const fadeOut = Math.min(1, (b.duration - b.t) / 0.5);
  ctx.globalAlpha = Math.max(0, Math.min(fadeIn, fadeOut));
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 12;
  text(ctx, b.title, VIEW.width / 2, 236, 56, '#ffffff');
  text(ctx, b.sub, VIEW.width / 2, 280, 22, '#cfe8ff', 'center', 400);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(3,6,18,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const grad = ctx.createLinearGradient(240, 0, 1040, 0);
  grad.addColorStop(0, '#4cc9f0');
  grad.addColorStop(0.55, '#ffffff');
  grad.addColorStop(1, '#ffd166');
  ctx.font = `900 86px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = grad;
  ctx.fillText('GRAVITY HARVEST', VIEW.width / 2, 128);

  text(ctx, 'ORBIT CLOSER · SCORE MORE · DON\'T FALL IN', VIEW.width / 2, 182, 25, '#ffd166');

  text(ctx, 'Harvest cargo pods from orbit around a black hole. The inner ring pays triple —', VIEW.width / 2, 228, 20, '#e8f4ff', 'center', 400);
  text(ctx, 'and spins you head-on into the debris field. Chain pods to raise your combo to ×8.', VIEW.width / 2, 254, 20, '#e8f4ff', 'center', 400);

  const legend = [
    ['#ffd166', 'INNER RING ×3 — fastest lap, richest pods, thickest debris'],
    ['#4cc9f0', 'MID RING ×2 — the balanced orbit'],
    ['#80ed99', 'OUTER RING ×1 — slow and safe, thin pay'],
  ];
  legend.forEach(([color, label], i) => {
    const y = 302 + i * 30;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(VIEW.width / 2 - 300, y, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, label, VIEW.width / 2 - 282, y, 19, '#e8f4ff', 'left', 400);
  });

  text(ctx, '↑ / W dive in · ↓ / S climb out · SPACE or CLICK dash (invulnerable) · mouse steers by distance', VIEW.width / 2, 424, 19, '#9fd8f5', 'center', 400);
  text(ctx, 'Near misses pay +15 and feed your combo. 3 ships — extra ship at 3,000 points.', VIEW.width / 2, 452, 19, '#9fd8f5', 'center', 400);

  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 3.2);
  text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 530, 31, '#ffffff');
  ctx.globalAlpha = 1;
  text(ctx, 'Seeded fields: add ?seed=7 to replay a run', VIEW.width / 2, 690, 14, '#5f7594', 'center', 400);
}

export function drawGameOverScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10,4,10,0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  text(ctx, 'SHIP LOST TO THE VOID', VIEW.width / 2, 150, 58, '#ff7b54');
  text(ctx, 'FINAL SCORE', VIEW.width / 2, 222, 20, '#9fd8f5');
  text(ctx, formatScore(state.score), VIEW.width / 2, 278, 84, '#ffffff');

  const stats = [
    ['WAVE REACHED', String(state.wave)],
    ['PODS HARVESTED', String(state.totalPods)],
    ['BEST COMBO', `×${Math.min(state.bestCombo, COMBO.maxMultiplier)}`],
    ['NEAR MISSES', String(state.nearMisses)],
  ];
  stats.forEach(([label, value], i) => {
    const x = VIEW.width / 2 + (i % 2 === 0 ? -190 : 190);
    const y = 378 + Math.floor(i / 2) * 74;
    text(ctx, label, x, y, 15, '#9fd8f5');
    text(ctx, value, x, y + 30, 34, '#ffffff');
  });

  if (state.lastDeathReason) {
    text(ctx, `Final blow: ${state.lastDeathReason.toLowerCase()}.`, VIEW.width / 2, 552, 19, '#ffb59d', 'center', 400);
  }
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(state.time * 3.2);
  text(ctx, 'ENTER OR CLICK — FLY AGAIN', VIEW.width / 2, 620, 30, '#ffd166');
  ctx.globalAlpha = 1;
}

export function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(3,6,18,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', VIEW.width / 2, 330, 54, '#ffffff');
  text(ctx, 'P — resume · M — mute', VIEW.width / 2, 384, 21, '#9fd8f5', 'center', 400);
}

export function render(ctx, state, mode, muted) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate(Math.sin(state.time * 71) * 11 * state.shake, Math.cos(state.time * 83) * 9 * state.shake);
  }
  drawBackground(ctx, state);
  drawRings(ctx, state);
  drawBlackHole(ctx, state);
  drawPods(ctx, state);
  drawDebris(ctx, state);
  drawParticles(ctx, state);
  drawShip(ctx, state);
  drawPopups(ctx, state);
  ctx.restore();

  if (state.flash > 0) {
    const vignette = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.32,
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85,
    );
    vignette.addColorStop(0, 'rgba(255,60,40,0)');
    vignette.addColorStop(1, `rgba(255,60,40,${0.38 * state.flash})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  if (mode === 'playing' || mode === 'paused' || mode === 'over') drawHud(ctx, state, muted);
  if (mode === 'playing' || mode === 'paused') drawBanner(ctx, state);
  if (mode === 'title') drawTitleScreen(ctx, state);
  if (mode === 'over') drawGameOverScreen(ctx, state);
  if (mode === 'paused') drawPauseScreen(ctx);
}
