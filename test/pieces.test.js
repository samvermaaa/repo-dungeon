import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bake, openLibrary } from '../game/pieces.js';

const at = p => new URL(`../game/assets/${p}`, import.meta.url), bin = readFileSync(at('pieces.bin'));
const lib = openLibrary(JSON.parse(readFileSync(at('pieces.json'))), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length));
const put = o => ({ piece: 'crate', u: 0, v: 0, group: 1, ...o });

/** Share of triangles whose corner order agrees with their stored normal. */
function outward(a) {
  let good = 0;
  for (let i = 0; i < a.length; i += 30) {
    const e = [0, 1, 2].map(k => a[i + 10 + k] - a[i + k]), f = [0, 1, 2].map(k => a[i + 20 + k] - a[i + k]);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    if (n[0] * a[i + 3] + n[1] * a[i + 4] + n[2] * a[i + 5] > 0) good++;
  }
  return good / (a.length / 30);
}

test('the art library is small and complete', () => {
  assert.ok(bin.length < 10e6);
  assert.equal(bin.length, Object.values(lib.meta.pieces).reduce((n, p) => n + p.count, 0) * 12);
});

test('mirrored and turned pieces still face outwards', () => {
  for (const o of [{}, { mirror: true }, { turn: 90 }, { turn: 33, mirror: true, scale: 2 }]) assert.ok(outward(bake(lib, [put(o)])) > .97, JSON.stringify(o));
});

test('pieces land where they are put', () => {
  const mid = a => { let u = 0, v = 0; for (let i = 0; i < a.length; i += 10) { u += (a[i] + a[i + 1]) / Math.SQRT2; v += (a[i + 1] - a[i]) / Math.SQRT2; } return [u / (a.length / 10), v / (a.length / 10)]; };
  for (const mirror of [false, true]) {
    const [u, v] = mid(bake(lib, [put({ u: 5, v: -3, mirror })]));
    assert.ok(Math.abs(u - 5) < .15 && Math.abs(v + 3) < .15, `${u} ${v}`);
  }
});

test('swapping a colour changes only that colour, and shade shifts', () => {
  const leaf = lib.meta.ramps.indexOf('leaf'), autumn = lib.meta.ramps.indexOf('autumn'), bark = lib.meta.ramps.indexOf('bark');
  const count = (a, r) => { let n = 0; for (let i = 6; i < a.length; i += 10) if (a[i] === r) n++; return n; };
  const p = put({ piece: 'tree_mid_a' }), a = bake(lib, [p]), b = bake(lib, [{ ...p, swap: { leaf: 'autumn' }, shade: -.2 }]);
  assert.ok(count(a, leaf) > 0 && count(a, autumn) === 0);
  assert.equal(count(b, autumn), count(a, leaf));
  assert.equal(count(b, bark), count(a, bark));
  assert.ok(Math.abs(b[7] - a[7] + .2) < 1e-5);
});

test('asking for a missing piece says which one', () => assert.throws(() => bake(lib, [put({ piece: 'unicorn' })]), /unicorn/));
