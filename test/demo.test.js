import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { buildDemo } from '../src/demo.js';
import { scratch } from './helpers.js';

test('the demo page is complete, works in any folder, and holds nothing private', () => {
  const out = join(scratch('dungeon-demo-'), 'site');
  buildDemo(out);
  const files = readdirSync(out, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => statSync(join(out, f)).isFile());
  for (const f of ['index.html', 'dungeon.json', 'progress.json', 'game/index.html', 'game/main.js', 'game/assets/pieces.bin', 'three/three.module.js', 'three/LICENSE']) assert.ok(files.includes(f), f);
  assert.deepEqual(JSON.parse(readFileSync(join(out, 'progress.json'), 'utf8')), { demo: true });
  const dungeon = JSON.parse(readFileSync(join(out, 'dungeon.json'), 'utf8'));
  assert.equal(dungeon.name, 'repo-dungeon');
  assert.ok(dungeon.rooms.some(r => r.kind === 'boss'));
  for (const f of files.filter(f => /\.(js|html|json)$/.test(f))) {
    const text = readFileSync(join(out, f), 'utf8');
    if (!f.startsWith('three/')) assert.ok(!text.includes(homedir()) && !/[A-Z]:\\\\?Users/i.test(text), `${f} names a folder on this computer`);
    for (const [, from] of text.matchAll(/(?:from|import)\s*\(?['"](\.[^'"]+)['"]/g)) assert.ok(existsSync(join(out, f, '..', from)), `${f} needs ${from}`);
    if (f.startsWith('game/')) assert.doesNotMatch(text, /(?:fetch|get)\(['"]\/|(?:src|href)="\//, `${f} only works at the top of a site`);
  }
});
