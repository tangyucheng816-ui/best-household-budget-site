// HomeLedger: the hand-in program for the household budget site.
//
// Node 22, standard library only. It takes this repository's app/ folder
// (the static site: plain HTML, CSS and JavaScript, no build step) and its
// screenshots/ folder and hands them in: it copies both to the output
// directory and writes dossier.json there with the kit's own library,
// vendor/makefun-frontend.ts, which must stay exactly as the kit shipped
// it — the scorer rebuilds the dossier with its own copy and compares
// the two byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The program writes the same bytes on every run: it copies files and
// builds a dossier from them, and nothing in it reads the clock or
// rolls dice.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast, with a plain message, if the hand-in is incomplete: the
// scorer refuses an entry with no screenshots (the first one is the
// cover), and there is no point copying a site with no front page.
if (!existsSync(join(repoRoot, 'app', 'index.html'))) {
  throw new Error('app/index.html is missing — nothing to hand in.');
}
const shotDir = join(repoRoot, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length === 0) {
  throw new Error('screenshots/ holds no image: the first is the cover.');
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });
cpSync(shotDir, join(outputDir, 'screenshots'), { recursive: true });

// The caps are the scorer's own (see the kit's reference/gate.json):
// at most 4 screenshots, each at most 256 KiB; at most 993 files and
// directories in app/ and 16 MiB of app files; the dossier's text is
// capped at 160 KiB so the judge reads the whole site.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
