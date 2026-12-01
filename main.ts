// Ashenwood — the entry program (Node 22, standard library only).
//
// It assembles the submission: it copies the playable game and the
// screenshots next to this file into the output directory, then asks the
// vendored make.fun library to build output/dossier.json, the summary
// the judge reads.
//
// Run it locally before submitting:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps, tightened where the bounty tightens them:
// at most 4 screenshots of 256 KiB each, a small static game folder,
// and short paths under game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('dossier written to ' + join(outDir, 'dossier.json'));
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: the entry was refused a dossier: ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
