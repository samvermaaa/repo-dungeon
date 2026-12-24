import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readIgnore } from '../src/ignore.js';
import { project } from './helpers.js';

const RULES = `# comment
*.log
!keep.log
/top.js
docs/*.js
gen/
**/deep/x.js
a/**/z.js
tmp/**
we?rd.js
[ab]1.js
\\#odd.js
trail.js   
!/gen/no.js
`;
const FILES = ['x.log', 'keep.log', 'sub/y.log', 'top.js', 'sub/top.js', 'docs/a.js', 'docs/in/a.js', 'gen/a.js', 'gen/no.js', 'sub/gen/b.js', 'gen.js', 'deep/x.js', 'q/deep/x.js', 'a/z.js', 'a/b/z.js', 'a/b/c/z.js',
  'tmp/a.js', 'tmp/b/c.js', 'weird.js', 'we/rd.js', 'a1.js', 'c1.js', '#odd.js', 'trail.js', 'plain.js', 'sub/.gitignore', 'sub/only.js', 'only.js'];

test('agrees with real git about every file', t => {
  const root = project(t, { '.gitignore': RULES, ...Object.fromEntries(FILES.map(f => [f, f.endsWith('.gitignore') ? 'only.js\n!y.log\n' : 'x'])) });
  let want;
  try {
    execFileSync('git', ['init', '-q', root], { stdio: 'ignore' });
    want = execFileSync('git', ['-C', root, 'ls-files', '-z', '-o', '--exclude-standard'], { encoding: 'utf8' }).split('\0').filter(Boolean);
  } catch { return t.skip('git is not installed'); }
  const top = readIgnore(RULES, ''), sub = readIgnore('only.js\n!y.log\n', 'sub');
  const ignored = path => {                                  // like the scanner: a skipped folder is never opened
    const bits = path.split('/');
    return bits.some((_, i) => { const p = bits.slice(0, i + 1).join('/'), dir = i < bits.length - 1; return (p.startsWith('sub/') ? sub(p, dir) : undefined) ?? top(p, dir) ?? false; });
  };
  assert.deepEqual(['.gitignore', ...FILES].filter(f => !ignored(f)).sort(), want.sort());
});
