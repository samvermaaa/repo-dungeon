import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

export const lines = n => Array.from({ length: n }, (_, i) => `const x${i} = ${i};`).join('\n');

/** A temporary folder that is gone when this test file is done. */
export function scratch(name = 'dungeon-') {
  const d = mkdtempSync(join(tmpdir(), name));
  process.on('exit', () => { try { rmSync(d, { recursive: true, force: true, maxRetries: 3 }); } catch { /* still in use: the system clears it later */ } });
  return d;
}

/** Make a throwaway project from { path: text } and remove it when the test ends. */
export function project(t, files) {
  const root = mkdtempSync(join(tmpdir(), 'repo-dungeon-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

/** A project list without touching the disk: { path: lineCount }. */
export const listing = (files, extra = {}) => ({
  name: 'demo', entry: null, ...extra,
  files: Object.entries(files).map(([path, n]) => ({
    path, dir: path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.', lines: n, test: /(^|\/)test\//.test(path),
  })).sort((a, b) => (a.path < b.path ? -1 : 1)),
});
