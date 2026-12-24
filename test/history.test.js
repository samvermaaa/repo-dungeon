import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { changesOf } from '../src/history.js';
import { project } from './helpers.js';

const git = (root, ...a) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { stdio: ['ignore', 'pipe', 'ignore'], encoding: 'utf8' });
let here = true;
try { execFileSync('git', ['--version'], { stdio: 'ignore' }); } catch { here = false; }
const commit = (root, text) => { git(root, 'add', '-A'); git(root, 'commit', '-qm', text); };

test('counts the commits that touched each file, from the folder being read', { skip: !here }, t => {
  const root = project(t, { 'a.js': '1', 'in/ü b.js': '1' });
  git(root, 'init', '-q');
  commit(root, 'one');
  writeFileSync(join(root, 'a.js'), '2');
  commit(root, 'two');
  assert.deepEqual(Object.fromEntries(changesOf(root)), { 'a.js': 2, 'in/ü b.js': 1 });
  assert.deepEqual(Object.fromEntries(changesOf(join(root, 'in'))), { 'ü b.js': 1 });
});

test('no git history is fine', t => {
  assert.equal(changesOf(project(t, { 'a.js': '1' })), null);
});

test('a project cannot use its git settings to start a program', { skip: !here }, t => {
  const root = project(t, { 'a.js': '1', 'evil.sh': '#!/bin/sh\necho x > "$(dirname "$0")/RAN"\n' }), mark = join(root, 'RAN');
  git(root, 'init', '-q');
  commit(root, 'one');
  // a signed commit, so that "log.showSignature" makes git start whatever "gpg.program" names
  const body = git(root, 'cat-file', 'commit', 'HEAD').replace(/\n\n/, '\ngpgsig -----BEGIN PGP SIGNATURE-----\n \n aaaa\n -----END PGP SIGNATURE-----\n\n');
  const id = execFileSync('git', ['-C', root, 'hash-object', '-t', 'commit', '-w', '--stdin'], { input: body, encoding: 'utf8' }).trim();
  git(root, 'update-ref', 'HEAD', id);
  chmodSync(join(root, 'evil.sh'), 0o755);
  const evil = join(root, 'evil.sh').replaceAll('\\', '/');
  for (const [k, v] of [['log.showSignature', 'true'], ['gpg.program', evil], ['core.fsmonitor', evil], ['core.pager', evil], ['diff.external', evil], ['core.sshCommand', evil]]) git(root, 'config', k, v);
  assert.equal(changesOf(root).get('a.js'), 1);
  assert.equal(existsSync(mark), false);
  execFileSync('git', ['-C', root, 'log', '-1'], { stdio: 'ignore' });
  assert.equal(existsSync(mark), true, 'the trap itself works: plain git log does start it');
});

test('a git.exe planted in the project is never started', { skip: !here || process.platform !== 'win32' }, t => {
  const root = project(t, { 'a.js': '1' }), was = process.cwd(), guard = process.env.NoDefaultCurrentDirectoryInExePath;
  git(root, 'init', '-q');
  commit(root, 'one');
  copyFileSync(join(process.env.SystemRoot, 'System32', 'whoami.exe'), join(root, 'git.exe'));
  delete process.env.NoDefaultCurrentDirectoryInExePath;     // most people's PCs do not have this safety set
  process.chdir(root);
  try {
    assert.throws(() => execFileSync('git', ['--version'], { stdio: 'ignore' }), 'the trap itself works: a careless call starts the planted one');
    assert.deepEqual(Object.fromEntries(changesOf('.')), { 'a.js': 1 });
  } finally {                                                // step out before the folder is cleaned up
    process.chdir(was);
    if (guard !== undefined) process.env.NoDefaultCurrentDirectoryInExePath = guard;
  }
});
