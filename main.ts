// main.ts — entrypoint hand-in LIBRARY DUEL (Node 22, stdlib saja).
// Menyalin game/ + screenshots/ dari repo ini ke MAKEFUN_OUTPUT_DIR lalu menulis
// dossier.json lewat buildDossier dari vendor kit. Deterministik: dua run menulis
// byte yang sama. Jalankan lokal: MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Root repo absolut dari lokasi file ini — tidak pernah hardcode /output.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps scorer (reference/gate.json): batas yang sama dipakai penilai.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html tidak ditemukan di ' + repoRoot);
  process.exitCode = 1;
} else {
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
}
if (existsSync(join(repoRoot, 'screenshots'))) {
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log('LIBRARY DUEL handed in: dossier.json written to ' + outDir);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: dossier ditolak — ' + err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
