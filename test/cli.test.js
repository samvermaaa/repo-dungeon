import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../src/server.js';
import { scratch } from './helpers.js';

const bin = fileURLToPath(new URL('../bin/repo-dungeon.js', import.meta.url));
const home = scratch('dungeon-home-');
const run = (...args) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', timeout: 15000, env: { ...process.env, REPO_DUNGEON_HOME: home } });
const project = files => { const d = scratch(); for (const f of files) writeFileSync(join(d, f), 'x\n'.repeat(20)); return d; };

test('mistakes get one clear line, never a crash report', async t => {
  const good = project(['a.js', 'b.js', 'c.js', 'd.js']), busy = await startServer({ session: { dungeon: {} }, port: 0 });
  t.after(busy.close);
  for (const [args, want] of [
    [['no-such-folder'], /no folder called no-such-folder/],
    [[project(['a.js'])], /too little code/],
    [[good, '--port', 'banana'], /port/i],
    [[good, '--port', '99999'], /port/i],
    [[good, '--port', new URL(busy.url).port], /port \d+ is already in use/i],
    [[good, '--prot', '1'], /--prot/],
  ]) {
    const r = run(...args);
    assert.equal(r.status, 1, args.join(' '));
    assert.match(r.stderr, want);
    assert.ok(r.stderr.trim().split('\n').length <= 2, r.stderr);
  }
});

/** Start the game, and give back the first line it prints. */
const start = (t, ...args) => new Promise((yes, no) => {
  const p = spawn(process.execPath, [bin, ...args], { env: { ...process.env, REPO_DUNGEON_HOME: home } });
  t.after(() => p.kill());
  let out = '', err = '';
  p.stderr.on('data', d => { err += d; });
  p.stdout.on('data', d => { out += d; if (out.includes('\n')) yes(out); });
  p.on('exit', code => no(new Error(`stopped with ${code}: ${err}`)));
});

test('a second game finds a free port by itself', async t => {
  const good = project(['a.js', 'b.js', 'c.js', 'd.js']), ports = [];
  for (let i = 0; i < 2; i++) ports.push(+(await start(t, good)).match(/127\.0\.0\.1:(\d+)/)[1]);
  assert.ok(ports[0] >= 5110 && ports[1] > ports[0], ports.join());
  assert.equal((await fetch(`http://127.0.0.1:${ports[1]}/dungeon.json`)).status, 200);
});

test('--demo plays the game itself, whatever its folder is called, and --help and --version just answer', async t => {
  assert.match(await start(t, '--demo', '--port', '0'), /^repo-dungeon: \d+ rooms/);
  const help = run('--help'), version = run('--version');
  assert.equal(help.status, 0);
  for (const word of ['--port', '--no-open', '--demo']) assert.ok(help.stdout.includes(word), word);
  assert.equal(version.stdout.trim(), JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
  assert.match(run(project(['a.js'])).stderr, /--demo/, 'a tiny project is offered the demo');
});
