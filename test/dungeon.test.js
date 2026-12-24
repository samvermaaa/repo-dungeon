import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDungeon } from '../src/dungeon.js';
import { hash, random } from '../game/seed.js';
import { listing } from './helpers.js';

const STEP = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
const BACK = { N: 'S', S: 'N', E: 'W', W: 'E' };
function sound(d) {
  const by = new Map(d.rooms.map(r => [r.id, r])), seen = new Set([d.start]), todo = [d.start];
  while (todo.length) for (const { to } of by.get(todo.pop()).doors) if (!seen.has(to)) { seen.add(to); todo.push(to); }
  assert.equal(seen.size, d.rooms.length, 'every room can be reached');
  assert.equal(new Set(d.rooms.map(r => String(r.at))).size, d.rooms.length, 'no two rooms share a place on the map');
  const ids = d.rooms.flatMap(r => [...r.monsters, ...(r.mimic ? [r.mimic] : []), ...r.wisps].map(m => m.id));
  assert.equal(new Set(ids).size, ids.length, 'every name is used once');
  assert.ok(d.gate <= d.rooms.filter(r => r.kind === 'forest').flatMap(r => r.monsters).length, 'the way to the boss can open');
  for (const r of d.rooms) {
    assert.ok(r.doors.length <= 4 && new Set(r.doors.map(x => x.side)).size === r.doors.length, 'one door per side');
    for (const { side, to } of r.doors) {
      const [x, y] = STEP[side], next = by.get(to);
      assert.deepEqual(next.at, [r.at[0] + x, r.at[1] + y], 'the map matches the doors');
    }
    for (const { side, to } of r.doors) assert.ok(by.get(to).doors.some(x => x.to === r.id && x.side === BACK[side]), 'every door leads back');
  }
}

test('seeded numbers repeat and stay in range', () => {
  const a = random(hash('x')), b = random(hash('x')), c = random(hash('y'));
  const xs = Array.from({ length: 200 }, a);
  assert.deepEqual(xs, Array.from({ length: 200 }, b));
  assert.notDeepEqual(xs, Array.from({ length: 200 }, c));
  assert.ok(xs.every(x => x >= 0 && x < 1));
});

test('a folder of 13 files becomes 3 rooms, and every file is in one of them', () => {
  const files = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`src/f${i}.js`, 20 + i]));
  const d = makeDungeon(listing({ ...files, 'big.js': 900, 'main.js': 5 }));
  const parts = d.rooms.filter(r => r.folder === 'src');
  assert.deepEqual(parts.map(r => [r.part, r.parts]), [[1, 3], [2, 3], [3, 3]]);
  assert.equal(parts.flatMap(r => r.files).length, 13);
  sound(d);
});

test('the boss is the biggest file that is not a test, and only lives in its own room', () => {
  const d = makeDungeon(listing({ 'a.js': 50, 'b.js': 40, 'src/huge.js': 700, 'src/c.js': 30, 'test/giant.js': 5000 }));
  const boss = d.rooms.filter(r => r.monsters.some(m => m.file === 'src/huge.js'));
  assert.deepEqual(boss.map(r => r.kind), ['boss']);
  assert.deepEqual(boss[0].monsters.map(m => [m.id, m.type, m.lines, m.hits]), [['boss:src/huge.js', 'boss', 700, 12]]);
  assert.ok(!d.rooms.some(r => r.monsters.some(m => m.file.startsWith('test/'))));
  sound(d);
});

test('more tests, more hearts; no tests, a ruined village', () => {
  const code = { 'a.js': 9, 'b.js': 8, 'c.js': 7, 'd.js': 6 };
  const hearts = extra => { const d = makeDungeon(listing({ ...code, ...extra })); return [d.hearts, !!d.rooms.find(r => r.kind === 'village').ruined]; };
  assert.deepEqual(hearts({}), [3, true]);
  assert.deepEqual(hearts({ 'test/a.js': 1 }), [4, false]);
  assert.deepEqual(hearts({ 'test/a.js': 1, 'test/b.js': 1 }), [5, false]);
});

test('monsters are judged inside the project: tidy projects still get some', () => {
  const d = makeDungeon(listing({ 'a.js': 12, 'b.js': 11, 'c.js': 10, 'd.js': 9, 'e.js': 8 }));
  assert.ok(d.rooms.find(r => r.id === d.start).monsters.length >= 2);
  for (const r of d.rooms) for (const m of r.monsters) assert.ok(m.size > 0 && m.size <= 1);
});

test('too little code says so instead of crashing', () => {
  for (const files of [{}, { 'a.js': 5 }, { 'a.js': 5, 'b.js': 4 }, { 'a.js': 5, 'test/x.js': 3, 'test/y.js': 3 }]) assert.equal(makeDungeon(listing(files)).tooSmall, true);
});

test('20 subfolders: at most 12 rooms plus boss and village, 4 doors each, all reachable', () => {
  const files = { 'index.js': 10 };
  for (let i = 0; i < 20; i++) for (let k = 0; k < 9; k++) files[`packages/p${i}/f${k}.js`] = 30 + i * k;
  const d = makeDungeon(listing(files, { entry: 'index.js' }));
  assert.equal(d.rooms.length, 14);
  assert.equal(d.rooms.find(r => r.id === d.start).folder, '.');
  sound(d);
});

test('one flat folder still makes a sound dungeon', () => sound(makeDungeon(listing(Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`f${i}.js`, i + 3]))))));

test('nothing hides behind the village or the boss, and siblings hang off their parent', () => {
  const d = makeDungeon(listing({ 'main.js': 9, 'a/x.js': 8, 'b/x.js': 7, 'c/x.js': 6, 'd/x.js': 5, 'e/x.js': 4, 'web/a.js': 90, 'web/b.js': 30, 'web/one/x.js': 20, 'web/two/x.js': 20 }, { entry: 'main.js' }));
  for (const r of d.rooms) if (r.kind !== 'forest') assert.equal(r.doors.length, 1);
  const web = d.rooms.find(r => r.folder === 'web' && r.kind === 'forest').doors.map(x => x.to);
  assert.ok(web.includes('web/one#1') && web.includes('web/two#1'));
  sound(d);
});

test('the same project always gives the same dungeon, a changed one does not', () => {
  const f = { 'a.js': 10, 'b.js': 20, 'c.js': 30, 'src/d.js': 5 };
  assert.deepEqual(makeDungeon(listing(f)), makeDungeon(listing(f)));
  assert.notEqual(makeDungeon(listing(f)).seed, makeDungeon(listing({ ...f, 'a.js': 11 })).seed);
});

const fn = (name, lines, line = 1) => ({ name, line, lines });
const inside = (files, more) => { const p = listing(files); for (const f of p.files) Object.assign(f, more[f.path]); return p; };
const home = (d, file) => d.rooms.find(r => r.files.includes(file));

test('the longest functions become centipedes with 3 to 12 pieces, at most two a room', () => {
  const p = inside({ 'boss.js': 900, 'a.js': 300, 'b.js': 50, 'src/c.js': 40, 'src/d.js': 40 }, {
    'boss.js': { functions: [fn('paint', 400), fn('load', 90), fn('x', 2), fn('save', 30)] },
    'a.js': { functions: [fn('huge', 200, 7), fn('big', 100), fn('same', 60), fn('same', 60, 80)] }, 'src/c.js': { functions: [fn('tiny', 1), fn('mid', 20)] },
  });
  const d = makeDungeon(p), worms = d.rooms.flatMap(r => r.monsters).filter(m => m.type === 'centipede');
  assert.deepEqual(worms.map(m => [m.file, m.name, m.line, m.lines, m.hits]), [['a.js', 'huge', 7, 200, 12], ['a.js', 'big', 1, 100, 9]]);
  assert.deepEqual(d.rooms.at(-1).monsters[0].moves.map(m => m.name), ['paint', 'load', 'save'], 'the boss fights with its own longest functions');
  sound(d);
});

test('an ignored error hides in the chest of its room, and every note is carried by a wisp', () => {
  const note = (line, text) => ({ line, text });
  const p = inside({ 'boss.js': 900, 'a.js': 300, 'b.js': 50, 'src/c.js': 40, 'src/d.js': 40, 'test/t.js': 9 }, {
    'a.js': { silent: [{ line: 5 }, { line: 50 }], notes: [1, 2, 3, 4, 5, 6].map(n => note(n, `n${n}`)) }, 'test/t.js': { notes: [note(3, 'more')], silent: [{ line: 1 }] }, 'boss.js': { notes: [note(9, 'split')], silent: [{ line: 8 }] },
  });
  const d = makeDungeon(p), top = home(d, 'a.js'), village = d.rooms.find(r => r.kind === 'village');
  assert.deepEqual(top.mimic.spots, [{ file: 'a.js', line: 5 }, { file: 'a.js', line: 50 }]);
  assert.equal(home(d, 'src/c.js').mimic, null);
  assert.equal(top.wisps.length, 4);
  assert.deepEqual(top.wisps.flatMap(w => w.notes).map(n => n.line).sort(), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(village.wisps.flatMap(w => w.notes), [{ file: 'test/t.js', line: 3, text: 'more' }]);
  assert.equal(village.mimic, null);
  const boss = d.rooms.at(-1).monsters[0];
  assert.deepEqual([boss.notes.length, boss.silent.length], [1, 1]);
  sound(d);
});

test('with git history the boss is the big file that changes the most', () => {
  const p = inside({ 'data.js': 900, 'busy.js': 400, 'c.js': 30, 'd.js': 20 }, { 'data.js': { changes: 1 }, 'busy.js': { changes: 12 }, 'c.js': { changes: 30 } });
  const boss = makeDungeon(p).rooms.at(-1).monsters[0];
  assert.deepEqual([boss.file, boss.changes], ['busy.js', 12]);
});

test('folders that use each other become neighbours', () => {
  const p = inside({ 'boss.js': 900, 'main.js': 30, 'b.js': 20, 'aa/x.js': 40, 'bb/x.js': 39, 'zz/x.js': 10, 'py/x.py': 9, 'qq/deep.py': 5 }, { 'zz/x.js': { imports: ['../bb/x', 'three'] }, 'py/x.py': { imports: ['qq.deep'] } });
  const d = makeDungeon(p), next = file => home(d, file).doors.map(x => x.to);
  assert.ok(next('zz/x.js').includes('bb#1'));
  assert.ok(next('qq/deep.py').includes('py#1'));
  sound(d);
});

test('winning opens the next rooms of a big project, with another boss', () => {
  const files = {};
  for (let i = 0; i < 30; i++) for (let k = 0; k < 4; k++) files[`p${i}/f${k}.js`] = 30 + i * 7 + k;
  const p = listing(files), a = makeDungeon(p), b = makeDungeon(p, { wins: 1 }), folders = d => d.rooms.filter(r => r.kind === 'forest' && r.id !== d.start).map(r => r.id);
  assert.deepEqual([a.chapter, a.chapters], [1, 3]);
  assert.equal(b.chapter, 2);
  assert.deepEqual(folders(a).filter(x => folders(b).includes(x)), []);
  assert.notEqual(a.rooms.at(-1).monsters[0].file, b.rooms.at(-1).monsters[0].file);
  assert.deepEqual(makeDungeon(p, { wins: 3 }), a);
  sound(a); sound(b);
  const small = listing({ 'a.js': 9, 'b.js': 8, 'c.js': 7 });
  assert.deepEqual(makeDungeon(small, { wins: 5 }), makeDungeon(small), 'a small project is the same every time');
});

test('300 made-up projects of every shape are sound', () => {
  for (let i = 0; i < 300; i++) {
    const rnd = random(i), files = {}, dirs = ['.'];
    for (let k = 0; k < rnd() * 25; k++) { const up = dirs[Math.floor(rnd() * dirs.length)]; dirs.push(up === '.' ? `d${k}` : `${up}/d${k}`); }
    for (let k = 0; k < 3 + rnd() * 90; k++) { const dir = dirs[Math.floor(rnd() * dirs.length)]; files[`${dir === '.' ? '' : `${dir}/`}f${k}.js`] = 1 + Math.floor(rnd() ** 3 * 900); }
    for (const wins of [0, 1]) sound(makeDungeon(listing(files), { wins }));
  }
});
