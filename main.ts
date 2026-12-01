// GRAVITY HARVEST hand-in program (Node 22, standard library only).
//
// The entry is the game/ folder beside this file: plain static files a desktop
// browser plays offline (game/index.html plus its ES modules, no library, no
// network request), with 4 screenshots of the game in screenshots/. This
// program copies game/ and screenshots/ to /output and writes
// /output/dossier.json with buildDossier from the vendored make.fun library —
// the summary the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The two grader runs must write the same bytes: everything here is a plain
// copy plus buildDossier over the copied tree, with no clock, no randomness
// and no environment value beyond the output path.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Local pre-checks, so a hand run says what is wrong before buildDossier
// does: the game page must exist and screenshots/ must hold 3 or 4 images
// (the first by name is the cover the judge sees largest).
function preCheck(): string | null {
  if (!existsSync(join(here, 'game', 'index.html'))) return 'game/index.html is missing';
  if (!existsSync(join(here, 'screenshots'))) return 'screenshots/ is missing';
  const shots = readdirSync(join(here, 'screenshots')).filter((name) => !name.startsWith('.'));
  if (shots.length < 3 || shots.length > 4) return `screenshots/ holds ${shots.length} files, the bounty wants 3 or 4`;
  return null;
}

const problem = preCheck();
if (problem !== null) {
  console.error(`main.ts: ${problem}`);
  process.exit(1);
}

// The scorer's caps for this bounty: game/ holds at most 993 files and
// directories and 48 MiB, a path under game/ at most 1000 bytes, index.html
// at most 1 MiB; screenshots/ holds at most 4 images of at most 256 KiB; the
// dossier text is capped at 160 KiB. Only text_max_bytes shapes the bytes;
// the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name it plainly and fail the run
  // so a local run shows what to fix before submitting.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
