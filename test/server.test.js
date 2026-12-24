import test from 'node:test';
import assert from 'node:assert/strict';
import { request } from 'node:http';
import { startServer } from '../src/server.js';

const session = (more = {}) => ({ dungeon: { name: '<b>x</b>' }, progress: () => ({ save: null, wins: 0 }), save: () => true, won: () => true, again: () => true, ...more });

const ask = (url, path, headers = {}, { method = 'GET', body } = {}) => new Promise((yes, no) => {      // raw paths, so "/../" is not tidied away
  const { hostname, port } = new URL(url);
  request({ hostname, port, path, headers, method }, r => { let body = ''; r.on('data', d => { body += d; }).on('end', () => yes({ status: r.statusCode, type: r.headers['content-type'], body, headers: r.headers })); }).on('error', no).end(body);
});

test('serves the game, three.js and the dungeon, on this computer only', async t => {
  const s = await startServer({ session: session(), port: 0 });
  t.after(s.close);
  assert.equal(new URL(s.url).hostname, '127.0.0.1');
  const page = await ask(s.url, '/');
  assert.equal(page.status, 302);
  assert.equal(page.headers.location, '/game/index.html');
  assert.match((await ask(s.url, '/game/index.html')).type, /text\/html/);
  assert.match((await ask(s.url, '/game/main.js')).type, /javascript/);
  assert.match((await ask(s.url, '/three/three.module.js')).type, /javascript/);
  assert.equal((await ask(s.url, '/game/assets/pieces.bin')).status, 200);
  assert.deepEqual(JSON.parse((await ask(s.url, '/dungeon.json')).body), { name: '<b>x</b>' });
});

test('hands out nothing else', async t => {
  const s = await startServer({ session: session(), port: 0 });
  t.after(s.close);
  for (const p of ['/package.json', '/../package.json', '/game/../package.json', '/game/%2e%2e/package.json', '/game/..%5cpackage.json', '/game/..%2f..%2fpackage.json', '/game/', '/game', '/three/../package.json', '/game/%00', '/game/%zz', '/C:/Windows/win.ini', '/game/C:/Windows/win.ini', '//etc/passwd']) assert.equal((await ask(s.url, p)).status, 404, p);
  assert.equal((await ask(s.url, '/dungeon.json', { host: 'evil.example' })).status, 403);
});

test('only our own page can save, and only something sensible', async t => {
  const got = [], s = await startServer({ session: session({ save: b => { got.push(b); return b.ok === true; } }), port: 0 });
  t.after(s.close);
  const origin = new URL(s.url).origin, json = { 'content-type': 'application/json' }, post = (body, headers, path = '/save') => ask(s.url, path, headers, { method: 'POST', body }).then(r => r.status);
  assert.equal(await post('{"ok":true}', { ...json, origin }), 204);
  assert.equal(await post('{"ok":false}', { ...json, origin }), 400);
  assert.equal(await post('{"ok":tr', { ...json, origin }), 400, 'broken');
  assert.equal(await post(`{"ok":true,"x":"${'y'.repeat(300000)}"}`, { ...json, origin }), 400, 'far too big');
  assert.equal(await post('{"ok":true}', { ...json, origin: 'https://evil.example' }), 403);
  assert.equal(await post('{"ok":true}', json), 403, 'no origin');
  assert.equal(await post('{"ok":true}', { origin, 'content-type': 'text/plain' }), 403, 'a plain form from another site');
  assert.equal(await post('{"ok":true}', { ...json, origin, host: 'evil.example' }), 403);
  assert.equal(await post('{}', { ...json, origin }, '/dungeon.json'), 405);
  assert.equal(got.length, 2);
  assert.deepEqual(JSON.parse((await ask(s.url, '/progress.json')).body), { save: null, wins: 0 });
});
