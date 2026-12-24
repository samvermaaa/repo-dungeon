import test from 'node:test';
import assert from 'node:assert/strict';
import { createKeys } from '../game/keys.js';

const way = k => { const { x, y } = k.read(); return [x, y]; };

test('a quick tap still walks a little, a held key keeps walking', () => {
  const keys = createKeys();
  assert.equal(keys.press('ArrowUp'), true);
  keys.release('ArrowUp');
  const seen = Array.from({ length: 8 }, () => way(keys)[1]);
  assert.deepEqual(seen, [1, 1, 1, 1, 1, 0, 0, 0]);
  keys.press('KeyD');
  for (let i = 0; i < 20; i++) assert.deepEqual(way(keys), [1, 0]);
  keys.release('KeyD');
  assert.deepEqual(way(keys), [0, 0]);
});

test('opposite keys cancel, two keys for one direction act as one, other keys are left alone', () => {
  const keys = createKeys();
  keys.press('ArrowLeft'); keys.press('KeyD'); keys.press('KeyW'); keys.press('ArrowUp');
  for (let i = 0; i < 9; i++) assert.deepEqual(way(keys), [0, 1]);
  keys.release('KeyW');
  assert.deepEqual(way(keys), [0, 1], 'the up arrow is still held');
  assert.equal(keys.press('F5'), false);
});

test('swinging repeats while held, rolling does not', () => {
  const keys = createKeys();
  keys.press('Space'); keys.press('ShiftLeft');
  assert.deepEqual(keys.read(), { x: 0, y: 0, swing: true, roll: true });
  keys.press('Space', true); keys.press('ShiftLeft', true);
  assert.deepEqual(keys.read(), { x: 0, y: 0, swing: true, roll: false });
  keys.release('Space');
  assert.equal(keys.read().swing, false);
});

test('leaving the window lets go of everything', () => {
  const keys = createKeys();
  keys.press('KeyS'); keys.press('Space');
  keys.clear();
  assert.deepEqual(keys.read(), { x: 0, y: 0, swing: false, roll: false });
});
