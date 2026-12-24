import test from 'node:test';
import assert from 'node:assert/strict';
import { ahead, faceTo, turnBetween, turnTowards } from '../game/aim.js';
import { FOES } from '../game/foes.js';
import { createGame } from '../game/play.js';
import { canStand } from '../game/room.js';
import { makeDungeon } from '../src/dungeon.js';
import { listing } from './helpers.js';
import { createRobot, playThrough } from './robot.js';

const FILES = { 'main.js': 30, 'b.js': 25, 'c.js': 60, 'src/d.js': 200, 'src/e.js': 90, 'src/f.js': 20, 'web/g.js': 150, 'web/h.js': 40, 'big.js': 700, 'test/a.js': 9 };
const make = (files = FILES, options) => createGame(makeDungeon(listing(files, { entry: 'main.js' })), options);
const still = { x: 0, y: 0 };
const run = (g, seconds, input = still) => { const seen = []; for (let i = 0; i < seconds * 60; i++) { g.step(typeof input === 'function' ? input(g, i) : input); seen.push(...g.events.splice(0)); } return seen; };
const peace = g => { g.foes.length = 0; return g; };
const WAY = { N: { x: 0, y: 1 }, S: { x: 0, y: -1 }, E: { x: 1, y: 0 }, W: { x: -1, y: 0 } };
const out = (g, d) => { put(g, d.u, d.v); const seen = run(g, .7, () => (g.fade ? still : WAY[d.side])); return [...seen, ...run(g, .3)]; };        // walk out of a door
const put = (g, u, v) => { g.hero.u = u; g.hero.v = v; };

/** A room with one monster of the kind you ask for. */
function arena(type, asleep) {
  const p = listing({ 'main.js': 30, 'b.js': 80, 'c.js': 60, 'big.js': 700 }, { entry: 'main.js' });
  p.files.find(f => f.path === 'big.js').functions = [{ name: 'alpha', line: 1, lines: 90 }, { name: 'beta', line: 100, lines: 50 }, { name: 'gamma', line: 200, lines: 20 }];
  Object.assign(p.files.find(f => f.path === 'b.js'), { functions: [{ name: 'long', line: 4, lines: 60 }], silent: [{ line: 9 }] });
  const g = createGame(makeDungeon(p));
  if (type === 'boss') { g.beaten = new Set(g.dungeon.rooms.flatMap(r => r.monsters.map(m => m.id)).filter(id => !id.startsWith('boss'))); g.enter('boss', null); }
  g.foes = g.foes.filter(f => f.type === type).slice(0, 1);
  assert.equal(g.foes.length, 1, type);
  if (type === 'mimic' && !asleep) { put(g, g.at.chest[0], g.at.chest[1] - 1.9); g.hero.face = faceTo(0, 1); run(g, .3, (_, i) => (i ? still : { ...still, swing: true })); }
  return g;
}

test('directions agree with each other', () => {
  for (const [du, dv] of [[1, 0], [0, 1], [-1, 0], [0, -1], [.6, .8]]) {
    const [a, b] = ahead(faceTo(du, dv));
    assert.ok(Math.hypot(a - du, b - dv) < 1e-9);
  }
  assert.equal(turnBetween(350, 10), 20);
  assert.equal(turnBetween(10, 350), -20);
  assert.equal(turnTowards(350, 20, 5), 355);
});

test('walking: right goes right, speed is the same however the steps fall, and walls hold', () => {
  const g = peace(make()), u = g.hero.u;
  run(g, .5, { x: 1, y: 0 });
  assert.ok(Math.abs(g.hero.u - u - 2.6) < .1, `${g.hero.u - u}`);
  for (const way of [{ x: 1, y: 1 }, { x: -1, y: 1 }, { x: -1, y: -1 }, { x: 1, y: -1 }]) { const h = peace(make()); run(h, 6, way); assert.ok(canStand(h.at, h.hero.u, h.hero.v)); }
});

test('round things are walked around, not stuck to', () => {
  const g = peace(make());
  g.at.solids = [[0, 0, 1]];
  g.at.field = { clearings: [[0, 0, 40, 40]] };
  put(g, -2, .7);
  run(g, 1.2, { x: 1, y: 0 });
  assert.ok(g.hero.u > 1, `came to ${g.hero.u.toFixed(2)}, ${g.hero.v.toFixed(2)}`);
});

test('stepping into a door leads to the next room and back again', () => {
  const g = peace(make()), first = g.room, door = g.at.doors.find(d => d.to === 'village');
  const seen = out(g, door);
  assert.equal(g.room.id, 'village');
  assert.deepEqual(seen.filter(e => e.type === 'room').map(e => e.id), ['village']);
  assert.ok(g.seen.has('village') && g.seen.has(first.id));
  const back = g.at.doors[0];
  assert.equal(back.to, first.id);
  out(g, back);
  assert.equal(g.room.id, first.id);
  assert.ok(Math.hypot(g.hero.u - door.u, g.hero.v - door.v) < 3.5, 'you come out where you went in');
});

test('every room of a dungeon can be entered through its doors', () => {
  const g = make(), done = new Set(), todo = [g.room.id];
  g.beaten = new Set(g.dungeon.rooms.flatMap(r => r.monsters.map(m => m.id)).filter(id => !id.startsWith('boss')));
  const visit = () => { done.add(g.room.id); for (const { to } of g.room.doors) if (!done.has(to)) { const from = g.room.id; go(to); visit(); go(from); } };
  const go = to => { peace(g); const d = g.at.doors.find(x => x.to === to); out(g, d); assert.equal(g.room.id, to); };
  visit();
  assert.equal(done.size, g.dungeon.rooms.length, String(todo));
});

test('the way to the boss stays shut until enough monsters are beaten', () => {
  const g = make(), lair = g.dungeon.rooms.find(r => r.kind === 'boss').doors[0].to;
  g.enter(lair, null);
  peace(g);
  const d = g.at.doors.find(x => x.boss);
  const seen = out(g, d);
  assert.equal(g.room.id, lair);
  assert.deepEqual(seen.filter(e => e.type === 'locked').map(e => e.left), [g.dungeon.gate]);
  assert.equal(g.left(), g.dungeon.gate);
  g.beaten = new Set(g.dungeon.rooms.flatMap(r => r.monsters.map(m => m.id)).slice(0, g.dungeon.gate));
  out(g, d);
  assert.equal(g.room.kind, 'boss');
});

test('the git stone saves the place, heals, and does it once per visit', () => {
  const g = peace(make());
  g.hero.hearts = 1;
  put(g, g.at.shrine[0] + 1.6, g.at.shrine[1]);
  const seen = run(g, 2).filter(e => e.type === 'commit');
  assert.equal(seen.length, 1);
  assert.match(seen[0].hash, /^[0-9a-f]{7}$/);
  assert.equal(g.hero.hearts, g.hero.max);
  assert.equal(seen[0].save.room, g.room.id);
  assert.equal(seen[0].save.stamp, g.dungeon.stamp);
});

test('a save brings you back to the same stone with the same things done', () => {
  const g = peace(make());
  g.beaten.add('beetle:c.js');
  g.wisps.add('w');
  g.time = 77;
  put(g, g.at.shrine[0] + 1.6, g.at.shrine[1]);
  const save = JSON.parse(JSON.stringify(run(g, .2).find(e => e.type === 'commit').save)), h = make(FILES, { save });
  assert.deepEqual([h.room.id, [...h.beaten], [...h.wisps], h.hero.hearts], [g.room.id, ['beetle:c.js'], ['w'], h.hero.max]);
  assert.ok(Math.abs(h.time - 77) < 1);
  assert.ok(!h.foes.some(f => f.id === 'beetle:c.js'));
  assert.ok(Math.hypot(h.hero.u - h.at.shrine[0], h.hero.v - h.at.shrine[1]) < 3.2 && canStand(h.at, h.hero.u, h.hero.v), 'next to the stone');
});

test('a save from another dungeon, or a broken one, is ignored', () => {
  for (const save of [{ stamp: 1, room: 'x' }, {}, null, 7, 'x', { stamp: make().dungeon.stamp, room: 'nowhere', beaten: 5 }, { stamp: make().dungeon.stamp }]) {
    const g = make(FILES, { save });
    assert.equal(g.room.id, g.dungeon.start);
    assert.equal(g.beaten.size, 0);
    run(g, .1);
  }
});

// ---------------------------------------------------------------- fights
const only = (g, type) => { g.foes = g.foes.filter(f => f.type === type).slice(0, 1); return g.foes[0]; };
const facing = (g, f, gap = 1) => { put(g, f.u, f.v - f.r - gap); g.hero.face = faceTo(0, 1); };
const swing = { x: 0, y: 0, swing: true };

test('a swing hits what is in front, once, and the numbers stay real line counts', () => {
  const g = make(), f = only(g, 'beetle');
  run(g, .1);
  facing(g, f);
  const seen = run(g, .3, (_, i) => (i ? still : swing)), hits = seen.filter(e => e.type === 'hit');
  assert.equal(hits.length, 1);
  assert.equal(f.hits, f.max - 1);
  assert.equal(hits[0].cut, f.lines - Math.round(f.lines * f.hits / f.max));
});

test('beating a monster is remembered, and it does not come back', () => {
  const g = make(), f = only(g, 'beetle');
  let cut = 0;
  for (let i = 0; i < f.max; i++) { g.hero.safe = 9; facing(g, f); cut += run(g, .4, (_, k) => (k ? still : swing)).filter(e => e.type === 'hit').reduce((n, e) => n + e.cut, 0); }
  assert.equal(cut, f.lines, 'every line is accounted for');
  assert.ok(g.beaten.has(f.id));
  run(g, 1);
  assert.equal(g.foes.length, 0);
  g.enter(g.room.id, null);
  assert.ok(!g.foes.some(x => x.id === f.id));
});

test('a wounded monster stays wounded when you leave, but a revert brings it back whole', () => {
  const g = make(), id = only(g, 'beetle').id;
  g.foes[0].hits = 1;
  g.enter('village', null);
  g.enter(g.dungeon.start, null);
  assert.equal(g.foes.find(f => f.id === id).hits, 1);
  g.hero.hearts = 1;
  g.hero.safe = 0;
  g.shots.push({ u: g.hero.u, v: g.hero.v, du: 0, dv: 0, r: 1, t: 0, life: 2 });
  const seen = run(g, 3);
  assert.deepEqual(seen.filter(e => ['fall', 'revert'].includes(e.type)).map(e => e.type), ['fall', 'revert']);
  const f = g.foes.find(x => x.id === id);
  assert.equal(f.hits, f.max);
  assert.deepEqual([g.reverts, g.hero.hearts], [1, g.hero.max]);
});

test('after losing the same work three times it is found again', () => {
  const g = make(), id = only(g, 'beetle').id, lose = () => { g.beaten.add(id); g.hero.hearts = 1; g.hero.extra = 0; g.hero.safe = 0; g.shots.push({ u: g.hero.u, v: g.hero.v, du: 0, dv: 0, r: 1, t: 0, life: 2 }); return run(g, 2).find(e => e.type === 'revert'); };
  assert.deepEqual([lose().found, g.beaten.has(id)], [false, false]);
  assert.deepEqual([lose().found, g.beaten.has(id)], [false, false]);
  assert.deepEqual([lose().found, g.beaten.has(id)], [true, true]);
  assert.equal(g.reverts, 3);
});

test('being knocked back never carries you out of the room', () => {
  const g = peace(make()), d = g.at.doors[0];
  put(g, d.u, d.v);
  Object.assign(g.hero, { mode: 'knock', t: 0, away: [0, 0], safe: 0 });
  run(g, .15);
  assert.equal(g.fade, null);
  assert.equal(g.room.id, g.dungeon.start);
});

test('every attack is announced at least half a second before it can hurt', () => {
  for (const type of ['beetle', 'centipede', 'mimic', 'boss']) for (let n = 0; n < 12; n++) {
    const g = arena(type), f = g.foes[0];
    let warned = -9, now = 0, hurt = null;
    put(g, f.u + Math.cos(n * .52) * 4, f.v + Math.sin(n * .52) * 3);
    if (!canStand(g.at, g.hero.u, g.hero.v)) continue;
    for (; now < 25 && hurt === null; now += 1 / 60) {
      g.step(still);
      for (const e of g.events.splice(0)) { if (e.type === 'warn') warned = now; if (e.type === 'hurt') hurt = now - warned; }
    }
    if (hurt !== null) assert.ok(hurt >= .5, `${type}: hurt ${hurt.toFixed(2)} s after the warning`);
    else assert.fail(`${type} never got through to someone standing still`);
  }
});

test('a roll through any attack costs nothing', () => {
  const g = arena('beetle'), f = g.foes[0];
  for (let i = 0; i < 60 * 40; i++) {
    const danger = f.state === 'go' || f.state === 'warn' && f.t > .56;
    g.hero.hearts = 3;
    if (Math.hypot(f.u - g.hero.u, f.v - g.hero.v) > 5) put(g, f.u, f.v - 4);
    g.step({ x: 0, y: 0, roll: danger });
    assert.ok(!g.events.splice(0).some(e => e.type === 'hurt'), `at ${(i / 60).toFixed(1)} s, ${f.state} ${f.t.toFixed(2)}`);
  }
});

test('a centipede loses one piece with every hit', () => {
  const g = arena('centipede'), f = g.foes[0];
  run(g, 2);
  for (let left = f.max; left > 1; left--) {
    assert.equal(FOES.centipede.body(f).length, left);
    f.hits = left - 1;
  }
});

test('a mimic is a chest until you open it, and opening it is not a trap you cannot answer', () => {
  const g = arena('mimic', true), f = g.foes[0];
  put(g, g.at.chest[0], g.at.chest[1] - 1.9);
  g.hero.face = faceTo(0, 1);
  run(g, .2);
  assert.deepEqual([f.state, g.near.type], ['chest', 'chest']);
  const seen = run(g, 1, (_, i) => (i ? still : swing));
  assert.ok(seen.some(e => e.type === 'wake') && !seen.some(e => e.type === 'hurt' || e.type === 'hit'));
  assert.notEqual(f.state, 'chest');
});

test('a real chest gives a heart, or a golden one when you are whole, only once', () => {
  const g = peace(make()), open = () => { put(g, g.at.chest[0], g.at.chest[1] - 1.9); g.hero.face = faceTo(0, 1); return run(g, .5, (_, i) => (i ? still : swing)).filter(e => e.type === 'chest'); };
  assert.equal(open().length, 1);
  assert.deepEqual([g.hero.hearts, g.hero.extra], [g.hero.max, 1]);
  assert.equal(open().length, 0);
});

test('two monsters at once: never the same moment, never three', () => {
  const g = make(Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`${i ? `f${i}` : 'main'}.js`, i % 2 ? 10 : 100 + i * 9]))), last = [];
  const full = g.dungeon.rooms.reduce((a, b) => (b.monsters.length > a.monsters.length ? b : a));
  g.enter(full.id, null);
  assert.ok(g.foes.length >= 3, `${g.foes.length}`);
  put(g, 0, -4);
  for (let i = 0; i < 60 * 60; i++) {
    if (i % 60 === 0) put(g, 3, -4);
    g.hero.hearts = 3;
    g.hero.safe = 1;
    g.step(still);
    for (const e of g.events.splice(0)) if (e.type === 'warn') last.push(i / 60);
    assert.ok(g.foes.filter(f => f.state === 'warn' || f.state === 'go').length <= 2);
  }
  assert.ok(last.length > 20);
  for (let i = 1; i < last.length; i++) assert.ok(last[i] - last[i - 1] > .28, `${last[i - 1]} ${last[i]}`);
});

test('the boss has three attacks named after its functions, opens up after each, and falls after 12 hits', () => {
  const g = arena('boss'), f = g.foes[0], kinds = new Set(), names = new Set();
  let opened = 0;
  for (let i = 0; i < 60 * 60; i++) { g.hero.hearts = 3; g.step(still); for (const e of g.events.splice(0)) { if (e.type === 'warn') { kinds.add(e.kind); names.add(e.name); } if (e.type === 'open') opened++; } }
  assert.deepEqual([...kinds].sort(), ['charge', 'slam', 'spit']);
  assert.deepEqual([...names].sort(), ['alpha', 'beta', 'gamma']);
  assert.ok(opened >= 8);
  const seen = [];
  for (let n = 0; n < 60 && f.hits > 0; n++) { g.hero.safe = 9; if (!f.above) facing(g, f, .5); seen.push(...run(g, .4, (_, k) => (k ? still : swing))); }
  assert.equal(f.hits, 0);
  assert.equal(seen.filter(e => e.type === 'hit').length, 12);
  assert.equal(seen.filter(e => e.type === 'hit').reduce((n, e) => n + e.cut, 0), f.lines);
  run(g, 4);
  assert.ok(g.core, 'it leaves its core behind');
  put(g, g.core.u, g.core.v);
  assert.equal(run(g, .5).filter(e => e.type === 'win').length, 1);
  const { time } = g;
  run(g, 1);
  assert.equal(g.time, time, 'the clock stops');
});

test('robots of every skill finish real dungeons, and never get stuck', () => {
  for (const [files, seeds] of [[FILES, 1], [Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`${['a', 'a/b', 'c', 'c/d', '.'][i % 5]}/f${i}.js`.replace('./', ''), 15 + (i * 37) % 260])), 1]]) for (let seed = 1; seed <= seeds; seed++) for (const dodges of [.9, .5, 0]) {
    const p = listing(files);
    p.files.forEach((f, i) => { f.functions = [{ name: `fn${i}`, line: 3, lines: Math.ceil(f.lines / 2) }, { name: 'b', line: 9, lines: 4 }]; if (i % 9 === 0) f.silent = [{ line: 4 }]; if (i % 4 === 0) f.notes = [{ line: 2, text: 'later' }]; });
    const g = createGame(makeDungeon(p)), end = playThrough(g, createRobot(g, { dodges, seed }), dodges ? 1200 : 3000);
    assert.ok(end.won, `seed ${seed}, dodges ${dodges}: stopped in ${g.room.id} at ${g.hero.u.toFixed(1)},${g.hero.v.toFixed(1)} with ${g.foes.map(f => f.type)} and ${end.reverts} reverts`);
    assert.equal(g.left(), 0);
    if (dodges === .9) assert.ok(end.reverts <= 2, `${end.reverts} reverts is too hard`);
  }
});

test('leaving while the boss is still falling does not lose the core', () => {
  const g = arena('boss'), f = g.foes[0], door = g.at.doors[0];
  f.hits = 1;
  put(g, f.u, f.v - f.r - .4);
  g.hero.face = faceTo(0, 1);
  run(g, .4, (_, i) => (i ? still : { ...still, swing: true }));
  assert.ok(g.beaten.has(f.id) && !g.core, 'beaten, and still falling');
  out(g, door);
  assert.equal(g.room.id, door.to);
  g.enter('boss', door.to);
  assert.equal(g.foes.length, 0);
  assert.ok(g.core && canStand(g.at, g.core.u, g.core.v), 'the core waits where the boss lives');
  put(g, g.core.u, g.core.v);
  run(g, .1);
  assert.ok(g.won);
});

test('a centipede does not start out lying through a beetle or a stone', () => {
  let bodies = 0, clear = 0;
  for (let n = 1; n < 14; n++) {
    const p = listing({ 'main.js': 30, 'b.js': 60 + n * 9, 'c.js': 40 + n * 5, 'src/d.js': 180 + n, 'src/e.js': 90 + n * 3, 'big.js': 700 }, { entry: 'main.js' });
    for (const f of p.files) if (f.path !== 'big.js' && f.path !== 'main.js') f.functions = [{ name: 'long', line: 4, lines: 40 + n * 8 }];
    const g = createGame(makeDungeon(p));
    for (const r of g.dungeon.rooms) {
      g.enter(r.id, null);
      for (const f of g.foes.filter(x => x.type === 'centipede')) for (const b of FOES.centipede.body(f).slice(1)) {
        bodies++;
        if (canStand(g.at, b.u, b.v, .3) && !g.foes.some(o => o.type === 'beetle' && Math.hypot(o.u - b.u, o.v - b.v) < o.r)) clear++;
      }
    }
  }
  assert.ok(bodies > 100, `${bodies} pieces`);
  assert.ok(clear / bodies > .98, `${clear} of ${bodies} pieces lie free`);
});
