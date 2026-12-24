import test from 'node:test';
import assert from 'node:assert/strict';
import { fitLabel, glyph, plate, spread, textWidth } from '../game/label.js';

test('every keyboard character draws something', () => {
  const seen = new Map();
  for (let c = 33; c < 127; c++) {
    const g = glyph(String.fromCharCode(c));
    assert.equal(g.length, 5);
    assert.ok(g.some(Boolean) && g.every(r => r >= 0 && r < 32), String.fromCharCode(c));
    const k = g.join(''), ch = String.fromCharCode(c).toUpperCase();
    assert.ok(!seen.has(k) || seen.get(k) === ch, `${ch} looks the same as ${seen.get(k)}`);
    seen.set(k, ch);
  }
  assert.deepEqual(glyph('é'), glyph('E'));
  assert.deepEqual(glyph('漢'), glyph('?'));
  assert.deepEqual(glyph(' '), [0, 0, 0, 0, 0]);
});

test('long names shrink but keep their ending', () => {
  assert.equal(fitLabel('app.js'), 'app.js');
  const long = fitLabel('VeryLongComponentNameThatNeverEnds.test.tsx');
  assert.ok(long.length <= 22 && long.endsWith('.tsx') && long.includes('..'), long);
  assert.ok(fitLabel('x'.repeat(80)).length <= 22);
  assert.ok(fitLabel('.' + 'y'.repeat(80)).length <= 22);
  assert.equal(fitLabel('[...slug].tsx'), '[...slug].tsx');
  assert.ok(textWidth(fitLabel('W'.repeat(50))) < 135, 'even the widest letters stay under a third of the picture');
});

test('name plates never overlap, stay in the picture, and door signs stay put', () => {
  const apart = list => list.every((a, i) => list.slice(i + 1).every(b => a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h));
  for (let i = 0; i < 400; i++) {
    const r = n => (Math.imul(i * 97 + n * 31 + 7, 2654435761) >>> 0) / 2 ** 32;
    const list = [plate('SRC/COMPONENTS', 0, 0, { fixed: true, title: true }), plate('BOSS', 470, 110, { fixed: true }), ...[1, 2, 3, 4].map(n => plate('VERYLONGCOMP..TSX 900', 60 + 360 * r(n), 20 + 120 * r(n + 9), { bar: 1 }))];
    const fixed = JSON.stringify(list.slice(0, 2));
    spread(list);
    assert.ok(apart(list), `round ${i}`);
    assert.equal(JSON.stringify(list.slice(0, 2)), fixed);
    for (const p of list) assert.ok(p.x >= 2 && p.y >= 2 && p.x + p.w <= 478 && p.y + p.h <= 268, `round ${i}: ${p.x},${p.y}`);
  }
});
