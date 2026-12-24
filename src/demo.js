// Makes the demo page: the same game with a ready-made dungeon, as plain files that any web host can serve.
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeDungeon } from './dungeon.js';
import { scanProject } from './scan.js';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PAGE = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Repo Dungeon</title>
<meta name="description" content="Turns your codebase into a playable pixel-art dungeon. This demo is the game's own code.">
<meta http-equiv="refresh" content="0; url=game/index.html">
<a href="game/index.html">Play the demo</a>
</html>
`;

/** @param {string} out an empty or missing folder, or one this made before */
export function buildDemo(out) {
  const dungeon = makeDungeon({ ...scanProject(ROOT), name: 'repo-dungeon' });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  cpSync(join(ROOT, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(ROOT, 'vendor', 'three'), join(out, 'three'), { recursive: true });
  writeFileSync(join(out, 'dungeon.json'), JSON.stringify(dungeon));
  writeFileSync(join(out, 'progress.json'), JSON.stringify({ demo: true }));
  writeFileSync(join(out, 'index.html'), PAGE);
  return dungeon;
}

if (import.meta.url === pathToFileURL(resolve(process.argv[1] ?? '')).href) {
  const { rooms } = buildDemo(join(ROOT, 'site'));
  console.log(`site/ is ready: ${rooms.length} rooms`);
}
