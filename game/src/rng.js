// A tiny seeded random generator (mulberry32).
//
// Every spawn in Gravity Harvest draws from one seeded stream, so a run with
// ?seed=7 in the address replays the same field of pods and debris — that is
// how the playtest bot and the screenshots were driven honestly, and how a
// player can retry the exact field that killed them.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rngRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function rngPickWeighted(rng, weights) {
  let total = 0;
  for (const w of weights) total += w;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

export function seedFromUrl() {
  const raw = new URLSearchParams(window.location.search).get('seed');
  if (raw === null) return (Math.random() * 0xffffffff) >>> 0;
  const n = Number.parseInt(raw, 10);
  return Number.isFinite(n) ? n >>> 0 : 1;
}
