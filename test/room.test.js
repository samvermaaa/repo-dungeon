import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arrangeRoom, canStand, leaving } from '../game/room.js';
import { fieldAt } from '../game/field.js';
import { castRooms } from '../game/cast.js';
import { LAIRS, LAYOUTS, SOLIDS, VILLAGES } from '../game/layouts.js';
import { makeDungeon } from '../src/dungeon.js';
import { listing } from './helpers.js';

const library = JSON.parse(readFileSync(new URL('../game/assets/pieces.json', import.meta.url)));
const beetle = (size, i) => ({ type: 'beetle', file: `f${i}.js`, lines: Math.round(size * 500), size });
const room = (sides, beetles = 2, extra = {}) => ({ id: `r-${sides}`, kind: 'forest', folder: 'src', label: 'src', files: [],
  doors: [...sides].map(side => ({ side, to: `to-${side}` })), monsters: Array.from({ length: beetles }, (_, i) => beetle([.9, .5, .4, .3][i], i)), ...extra });
const FOREST = Object.keys(LAYOUTS), pick = i => FOREST[i % FOREST.length];
const combos = ['N', 'E', 'S', 'W', 'NE', 'NS', 'NW', 'ES', 'EW', 'SW', 'NES', 'NEW', 'NSW', 'ESW', 'NESW'];

/** Every cell the hero can walk to from the spawn point. */
function reach(a) {
  const q = .25, key = (u, v) => `${Math.round(u / q)},${Math.round(v / q)}`, seen = new Set([key(...a.spawn)]), todo = [a.spawn];
  while (todo.length) {
    const [u, v] = todo.pop();
    for (const [x, y] of [[u + q, v], [u - q, v], [u, v + q], [u, v - q]]) if (!seen.has(key(x, y)) && canStand(a, x, y)) { seen.add(key(x, y)); todo.push([x, y]); }
  }
  return (u, v) => seen.has(key(u, v));
}

const near = (ok, [u, v], r) => { for (let a = 0; a < 24; a++) if (ok(u + Math.cos(a * Math.PI / 12) * r, v + Math.sin(a * Math.PI / 12) * r)) return true; return false; };

test('every forest layout, any set of doors, many seeds: sound rooms', () => {
  assert.equal(FOREST.length, 8);
  for (let i = 0; i < 8 * 45; i++) {
    const sides = combos[i % combos.length], layout = pick(i), r = room(sides, 1 + i % 4), a = arrangeRoom(r, i * 7919, { layout }), say = `${layout} ${sides} seed ${i}`;
    assert.ok(canStand(a, ...a.spawn), `${say}: spawn is standable`);
    const ok = reach(a);
    assert.deepEqual(a.doors.map(d => d.side).sort(), [...sides].sort(), say);
    for (const d of a.doors) assert.ok(ok(d.u, d.v), `${say}: door ${d.side} can be walked to`);
    assert.equal(a.monsters.length, r.monsters.length, say);
    assert.ok(near(ok, a.shrine, 1.7), `${say}: the git stone can be touched`);
    assert.ok(near(ok, a.chest, 1.7), `${say}: the chest can be opened`);
    assert.equal(a.wisps.length, 4);
    a.wisps.forEach((w, k) => assert.ok(near(ok, w, .6), `${say}: wisp ${k + 1} can be picked up`));
    for (const m of a.monsters) assert.ok(near(ok, [m.u, m.v], .4), `${say}: the hero can get to the monster`);
    for (const m of a.monsters) {
      const { water } = fieldAt(a.field, m.u, m.v);
      assert.ok(water > .5, `${say}: monster out of the water`);
      assert.ok(Math.hypot(m.u - a.spawn[0], m.v - a.spawn[1]) > 3, `${say}: monster not on the spawn`);
      assert.ok(a.solids.every(([u, v, q]) => Math.hypot(m.u - u, m.v - v) > q + .5), `${say}: monster not inside a solid`);
      assert.ok(a.doors.every(d => Math.hypot(m.u - d.u, m.v - d.v) > 2.5), `${say}: monster not blocking a door`);
    }
    for (const d of a.doors) {
      const back = arrangeRoom(r, i * 7919, { layout, from: d.to });
      assert.ok(canStand(back, ...back.spawn) && ok(...back.spawn), `${say}: coming in from ${d.side} is safe`);
      assert.equal(leaving(back, ...back.spawn), undefined, `${say}: coming in from ${d.side} does not walk straight out again`);
      assert.equal(leaving(a, d.u, d.v), d, `${say}: the door at ${d.side} leads out`);
      for (const m of a.monsters) assert.ok(Math.hypot(m.u - back.spawn[0], m.v - back.spawn[1]) > 3, `${say}: no monster right behind the door ${d.side}`);
    }
    assert.equal(leaving(a, ...a.spawn), undefined);
    for (const [n, m] of a.monsters.entries()) for (const o of a.monsters.slice(n + 1)) assert.ok(Math.hypot(m.u - o.u, m.v - o.v) > 1.5 * (m.scale + o.scale) - .2, `${say}: monsters apart`);
  }
});

test('sides without a door are closed', () => {
  const edge = { N: a => [a.layout.doors.N.at[0], 11], E: () => [14.4, 0], W: () => [-14.4, 0], S: () => [0, -13.5] };
  for (let i = 0; i < 60; i++) {
    const layout = pick(i), sides = combos[i % combos.length], a = arrangeRoom(room(sides), i, { layout });
    for (const side of 'NESW') if (!sides.includes(side)) assert.ok(!a.doors.some(d => d.side === side), `${layout} ${edge[side](a)}`);
    const out = { E: u => u > 0, W: u => u < 0 };
    for (const side of 'EW') if (!sides.includes(side)) {
      const flip = a.mirror ? { E: 'W', W: 'E' }[side] : side, at = LAYOUTS[layout].doors[flip].at, u = a.mirror ? -at[0] : at[0];
      assert.ok(out[side](u));
      assert.ok(a.solids.some(([x, y, q]) => Math.hypot(x - u, y - at[1]) < q + 2.2), `${layout} seed ${i}: ${side} is blocked by something`);
    }
  }
});

test('same seed, same room; and mirrored rooms swap east and west', () => {
  const a = arrangeRoom(room('NEW'), 5), b = arrangeRoom(room('NEW'), 5);
  assert.deepEqual(a, b);
  const seeds = Array.from({ length: 40 }, (_, i) => arrangeRoom(room('E'), i));
  assert.ok(seeds.some(x => x.mirror) && seeds.some(x => !x.mirror));
  for (const x of seeds) assert.ok(x.doors[0].u > 8, 'an east door is always on the right');
});

test('every piece it places is in the art library, and no room is too heavy', () => {
  for (let i = 0; i < 60; i++) {
    const a = arrangeRoom(room(combos[i % combos.length]), i, { layout: pick(i) });
    let tris = 0;
    for (const p of a.placements) { assert.ok(library.pieces[p.piece], p.piece); tris += library.pieces[p.piece].count / 3; }
    assert.ok(tris < 120000, `${tris} triangles`);
  }
});

test('the door to the boss is marked in red', () => {
  const r = room('NE');
  r.doors[0].to = 'boss';
  const a = arrangeRoom(r, 3);
  assert.equal(a.doors.find(d => d.to === 'boss').boss, true);
  assert.ok(a.placements.some(p => Object.values(p.swap ?? {}).includes('error')));
});

// ---- the picture itself: at rest, nothing important may be hidden
const px = 16.4 / 270, sin = Math.sin(library.elev), cos = Math.cos(library.elev);
const box = (u, v, z0, z1, half) => ({ l: u - half, r: u + half, b: v * sin + z0 * cos, t: v * sin + z1 * cos });
const hits = (a, b) => a.l < b.r && b.l < a.r && a.b < b.t && b.b < a.t;
const treasures = a => ({ chest: box(...a.chest, .3, 2.7, .9), shrine: box(...a.shrine, .6, 2.6, .6), ...Object.fromEntries(a.wisps.map((w, i) => [`wisp ${i + 1}`, box(...w, .1, 1, .3)])) });

test('name plates never cover a chest, shrine or wisp', () => {
  for (const layout of Object.keys(LAYOUTS)) for (const n of [1, 2, 3, 4]) for (const top of [.2, .4, .6, .8, 1]) {
    const monsters = Array.from({ length: n }, (_, i) => beetle(top * (1 - i * .2), i)), a = arrangeRoom(room('NESW', 0, { monsters }), 1, { layout, mirror: false });
    for (const m of a.monsters) {
      const at = m.v * sin + 3.5 * m.scale * cos, plate = { l: m.u - 40 * px, r: m.u + 40 * px, t: at, b: at - 15 * px };
      for (const [what, b] of Object.entries(treasures(a))) assert.ok(!hits(plate, b), `${layout}: the plate of monster ${a.monsters.indexOf(m) + 1} of ${n} (size ${m.size.toFixed(2)}) covers the ${what}`);
    }
  }
});

test('no bush stands in front of a chest or shrine, and wisps stand on open ground', () => {
  for (let i = 0; i < 160; i++) {
    const layout = pick(i), a = arrangeRoom(room(combos[i % combos.length]), i * 31, { layout }), see = treasures(a);
    for (const p of a.placements.filter(q => /^(bush|tree_mid|rock_[lm]|stump)/.test(q.piece) && q.group === 1)) for (const [what, [u, v]] of [['chest', a.chest], ['shrine', a.shrine], ...a.wisps.map((w, k) => [`wisp ${k + 1}`, w])]) {
      const r = library.pieces[p.piece].radius * (p.scale ?? 1) * .75;
      if (p.v < v + (what[0] === 'w' ? 0 : .8)) assert.ok(!hits(box(p.u, p.v, .3, r * 1.2, r), see[what]), `${layout} seed ${i * 31}: ${p.piece} at ${p.u.toFixed(1)},${p.v.toFixed(1)} hides the ${what}`);
      assert.ok(Math.hypot(u - p.u, v - p.v) > .5);
    }
    for (const [u, v] of a.wisps) {
      assert.ok(fieldAt(a.field, u, v).water > .4, `${layout}: wisp in the water`);
      for (const [x, y, r] of a.solids) assert.ok(Math.hypot(u - x, v - y) > r + .25, `${layout} seed ${i * 31}: wisp at ${u},${v} stands in something at ${x.toFixed(1)},${y.toFixed(1)}`);
    }
  }
});

test('the village is safe, open to its people, and falls to ruins without tests', () => {
  for (let i = 0; i < 90; i++) {
    const layout = Object.keys(VILLAGES)[i % 2], sides = combos[Math.floor(i / 2) % 15], ruined = i % 5 === 0;
    const r = room(sides, 0, { kind: 'village', ruined, statues: [{ file: 'a.js', was: 90, now: 20 }, { file: 'b.js', was: 80, now: 30 }] });
    const a = arrangeRoom(r, i * 31, { layout }), say = `${layout} ${sides} seed ${i * 31}`, ok = reach(a), names = a.placements.map(p => p.piece);
    assert.ok(canStand(a, ...a.spawn), say);
    for (const d of a.doors) { assert.ok(ok(d.u, d.v), `${say}: door ${d.side}`); const b = arrangeRoom(r, i * 31, { layout, from: d.to }); assert.ok(ok(...b.spawn) && !leaving(b, ...b.spawn), `${say}: in from ${d.side}`); }
    assert.ok(near(ok, a.shrine, 1.7), `${say}: git stone`);
    for (const w of a.wisps) assert.ok(near(ok, w, .6), `${say}: wisp ${w}`);
    for (const f of a.folk) assert.ok(canStand(a, ...f), `${say}: someone stands inside something at ${f}`);
    for (const st of a.statues) assert.ok(near(ok, [st.u, st.v], 2.4), `${say}: statue ${st.u} ${st.v}`);
    assert.equal(a.statues.length, 2);
    assert.equal(a.folk.length, ruined ? 0 : 4);
    assert.equal(names.includes('house_ruin'), ruined);
    assert.equal(names.includes('house_b'), !ruined);
    for (const p of a.placements) assert.ok(library.pieces[p.piece], p.piece);
  }
});

test('the boss waits across an empty floor, whichever door you use', () => {
  for (let i = 0; i < 40; i++) {
    const side = 'NESW'[i % 4], a = arrangeRoom(room(side, 0, { kind: 'boss', monsters: [{ type: 'boss', file: 'x.js', lines: 900, size: 1 }] }), i, { layout: 'lair', from: `to-${side}` }), [m] = a.monsters;
    assert.ok(canStand(a, ...a.spawn) && !leaving(a, ...a.spawn), side);
    assert.ok(Math.hypot(m.u - a.spawn[0], m.v - a.spawn[1]) > 7.5, `${side}: ${Math.hypot(m.u - a.spawn[0], m.v - a.spawn[1])}`);
    for (let u = -9.5; u <= 9.5; u += .5) for (let v = -6.4; v <= 2.8; v += .5) if (Math.hypot(u / 9.8, (v + 1.8) / 5) < 1) assert.ok(canStand(a, u, v), `${side}: the floor is free at ${u},${v}`);
    assert.equal(a.shrine, null);
    assert.equal(a.mood, 'dusk');
  }
});

test('a statue takes a free place in its room, and is solid', () => {
  const r = room('NE', 3, { statues: [{ file: 'old.js', was: 400, now: 100 }] }), a = arrangeRoom(r, 9, { layout: 'ruins' }), [s] = a.statues;
  assert.ok(!canStand(a, s.u, s.v));
  assert.ok(a.monsters.every(m => Math.hypot(m.u - s.u, m.v - s.v) > 2));
  assert.equal(arrangeRoom(room('NE', 4, { statues: r.statues }), 9, { layout: 'ruins' }).statues.length, 0, 'no room for it here');
});

test('a run never shows the same place twice in a row, and starts under the great tree', () => {
  const files = {};
  for (let i = 0; i < 12; i++) for (let k = 0; k < 5; k++) files[`p${i}/f${k}.js`] = 20 + i + k;
  const d = makeDungeon(listing(files)), cast = castRooms(d), first = d.rooms.filter(r => r.kind === 'forest').slice(0, 8).map(r => cast.get(r.id).layout);
  assert.equal(new Set(first).size, 8);
  assert.equal(cast.get(d.start).layout, 'old-tree');
  assert.ok(Object.hasOwn(VILLAGES, cast.get('village').layout) && Object.hasOwn(LAIRS, cast.get('boss').layout));
});

test('everything tall in a layout is something you bump into', () => {
  const free = /^(tree_far|reeds|lily|mushrooms|bridge|flower|slab)/;
  for (const l of [...Object.values(LAYOUTS), ...Object.values(VILLAGES), ...Object.values(LAIRS)]) for (const i of l.items) assert.ok(free.test(i.piece) || SOLIDS[i.piece]?.length, i.piece);
});
