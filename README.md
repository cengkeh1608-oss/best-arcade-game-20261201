# Gravity Harvest

**Orbit closer. Score more. Don't fall in.**

An arcade game about harvesting cargo pods from orbit around a black hole.
Your ship circles the hole on one of three rings. Pods pay 10 points times
the ring multiplier times your combo — the inner ring pays ×3 but spins you
head-on into the debris field at full speed. Chain pods to build a combo up
to ×8, shave past debris for +15 near-miss points that feed the combo timer,
and dash through trouble when the field closes in. Every wave the hole grows
and the debris thickens. Three ships; extra ships at 3,000 / 8,000 / 15,000
points.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static file server). No network, no build step, no dependencies.

- **↑ / W** — dive to a closer ring · **↓ / S** — climb out
- **Mouse** — steers by distance from the hole
- **SPACE / CLICK** — dash (briefly invulnerable, 1.8 s cooldown)
- **P** — pause · **M** — mute · **ENTER** — launch / fly again
- Add `?seed=7` to the address to replay a seeded field

## Structure

- `game/index.html` — page shell and canvas
- `game/src/config.js` — every tuning number (rings, scoring, waves)
- `game/src/rng.js` — seeded random stream (mulberry32)
- `game/src/input.js` — keyboard and mouse, edge-triggered actions
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/world.js` — simulation: ship, pods, debris, combo, waves
- `game/src/render.js` — all drawing: hole, rings, HUD, title and game-over screens
- `game/src/main.js` — boot, fixed 120 Hz loop, title/play/over state machine
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library

Built for make.fun's "Make the best arcade game" bounty
(`best-arcade-game-20261201-2000`). MIT licensed.
