import test from 'node:test';
import assert from 'node:assert/strict';
import { demoStore, serverStore } from '../game/store.js';

const box = () => { const m = new Map(); return { get: k => m.get(k) ?? null, set: (k, v) => m.set(k, v), m }; };

test('the demo keeps its run in the browser, for this dungeon only', async () => {
  const b = box(), s = demoStore('abc', b);
  assert.equal(s.saved(), null);
  await s.save({ stamp: 'abc', room: 'x' });
  assert.deepEqual(demoStore('abc', b).saved(), { stamp: 'abc', room: 'x' });
  assert.equal(demoStore('new', b).saved(), null, 'the code changed, so the old run is over');
  await s.won();
  assert.equal(s.saved(), null);
  b.set([...b.m.keys()][0], '{broken');
  assert.equal(s.saved(), null);
});

test('with the program running, it is asked to save, and a refusal is noticed', async () => {
  const sent = [], s = serverStore('abc', { room: 'x' }, async (to, how) => { sent.push([to, how.method, how.body]); return { ok: to !== '../won', status: 500 }; });
  assert.deepEqual(s.saved(), { room: 'x' });
  await s.save({ room: 'y' });
  assert.deepEqual(sent, [['../save', 'POST', '{"room":"y"}']]);
  await assert.rejects(s.won());
});
