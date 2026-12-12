// Lanterndeep hand-in: copy the playable game and its screenshots to the
// output directory, then write the dossier the judge will read. The copy
// walks the tree in sorted order and stamps nothing with the clock, so
// two runs write byte-identical output.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

// The caps this bounty grades under, named once so they are easy to audit.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTreeSorted(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from).sort();
  for (const name of names) {
    const source = join(from, name);
    const target = join(to, name);
    if (statSync(source).isDirectory()) {
      copyTreeSorted(source, target);
    } else {
      cpSync(source, target);
    }
  }
}

function handIn(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const part of ["game", "screenshots"]) {
    const target = join(outputDir, part);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
    copyTreeSorted(join(repoRoot, part), target);
  }
  const dossier = buildDossier(repoRoot, DOSSIER_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log("Lanterndeep handed in: game, screenshots and dossier.json (" +
    dossier.length + " bytes) written to " + outputDir);
}

handIn();
