import test from 'node:test';
import assert from 'node:assert/strict';
import { textWidth } from '../game/label.js';
import { fitWidth, mapOf } from '../game/map.js';
import { createGame } from '../game/play.js';
import { makeDungeon } from '../src/dungeon.js';
import { listing } from './helpers.js';

const FILES = { 'main.js': 30, 'b.js': 25, 'src/d.js': 200, 'src/e.js': 90, 'web/g.js': 150, 'web/h.js': 40, 'big.js': 700, 'test/a.js': 9 };
const make = () => createGame(makeDungeon(listing(FILES, { entry: 'main.js' })));

test('the map shows where you were and what is behind the doors, and nothing further', () => {
  const g = make(), start = g.room, m = mapOf(g), cell = id => m.cells.find(c => c.id === id);
  assert.ok(cell(start.id).here && cell(start.id).seen);
  assert.deepEqual(m.cells.map(c => c.id).sort(), [start.id, ...start.doors.map(d => d.to)].sort());
  assert.equal(m.cells.length + m.hidden, g.dungeon.rooms.length);
  for (const c of m.cells) if (!c.seen && c.kind === 'forest') assert.equal(c.label, '?', 'an unknown room keeps its name to itself');
});

test('the map counts what is left, and the way to the boss opens on it', () => {
  const g = make();
  for (const r of g.dungeon.rooms) if (r.kind !== 'boss') g.seen.add(r.id);
  const shut = () => mapOf(g).links.filter(l => l.shut).length, here = () => mapOf(g).cells.find(c => c.here).left;
  assert.equal(shut(), 1);
  assert.equal(here(), g.room.monsters.length);
  g.beaten.add(g.room.monsters[0].id);
  assert.equal(here(), g.room.monsters.length - 1);
  for (const r of g.dungeon.rooms) for (const x of r.monsters) if (x.type !== 'boss') g.beaten.add(x.id);
  assert.equal(shut(), 0);
  assert.equal(mapOf(g).hidden, 0);
});

test('names fit in their boxes on the map, also with wide letters', () => {
  for (const name of ['src', 'MMMMMMMMMMMMMMMMMMMMMMMM', 'examples/jsm/webgpu/components', 'wwwwwwwwww.www'])
    for (const width of [20, 40, 78]) assert.ok(textWidth(fitWidth(name, width)) <= width, `${name} in ${width}: ${fitWidth(name, width)}`);
  assert.equal(fitWidth('src/web', 78), 'src/web');
});
