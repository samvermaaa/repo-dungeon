import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { todoOf, todoText } from '../game/todo.js';
import { createGame } from '../game/play.js';
import { arrangeRoom } from '../game/room.js';
import { cleanSave, fileFor, load, store } from '../src/progress.js';
import { openSession } from '../src/session.js';
import { lines, project } from './helpers.js';

const tempHome = t => { const d = mkdtempSync(join(tmpdir(), 'dungeon-home-')), old = process.env.REPO_DUNGEON_HOME; process.env.REPO_DUNGEON_HOME = d; t.after(() => { if (old === undefined) delete process.env.REPO_DUNGEON_HOME; else process.env.REPO_DUNGEON_HOME = old; rmSync(d, { recursive: true, force: true }); }); return d; };
const long = (name, n) => `function ${name}() {\n${'  step();\n'.repeat(n - 2)}}\n`;
const FILES = { 'main.js': lines(40), 'a.js': lines(300), 'b.js': long('winding', 120), 'c.js': lines(60), 'big.js': lines(900), 'd.js': 'try { go(); } catch {}\n// TODO: tidy <b>this</b>\n', 'e.js': lines(30) };
const all = s => s.dungeon.rooms.flatMap(r => r.monsters.map(m => m.id)), statues = s => s.dungeon.rooms.flatMap(r => r.statues ?? []);

test('progress lives in the user folder, one file per project, and nothing is written into the project', t => {
  const home = tempHome(t), root = project(t, FILES), before = readdirSync(root).sort();
  const s = openSession(root);
  assert.deepEqual(readdirSync(root).sort(), before);
  assert.equal(readdirSync(home).length, 1);
  assert.notEqual(fileFor(root), fileFor(join(root, 'x')));
  assert.ok(fileFor(root).startsWith(home));
  const { stamp, start } = s.dungeon, save = { stamp, room: start, beaten: [all(s)[0], 'made-up', 7], wisps: 'no', seen: [start, start], time: 12.7, reverts: -3, junk: 'x'.repeat(50) };
  assert.equal(s.save(save), true);
  assert.deepEqual(openSession(root).progress().save, { stamp, room: start, beaten: [all(s)[0]], wisps: [], chests: [], seen: [start], time: 12, reverts: 0, commits: 0 });
});

test('a save for other code is refused, and forgotten when the code changes', t => {
  tempHome(t);
  const root = project(t, FILES), s = openSession(root), good = { stamp: s.dungeon.stamp, room: s.dungeon.start };
  for (const bad of [{ ...good, stamp: 1 }, { ...good, room: 'boss' }, { ...good, room: 'nowhere' }, null, 5, [], 'x']) { assert.equal(s.save(bad), false); assert.equal(cleanSave(bad, s.dungeon), null); }
  assert.equal(s.save(good), true);
  writeFileSync(join(root, 'c.js'), lines(200));
  assert.equal(openSession(root).progress().save, null);
});

test('damaged or missing progress files start fresh, and an unwritable folder does not stop the game', t => {
  const home = tempHome(t), root = project(t, FILES), file = fileFor(root);
  mkdirSync(home, { recursive: true });
  for (const text of ['', '{', '[]', 'null', '{"version":9}', '{"version":1,"wins":"x","met":[],"save":[]}']) { writeFileSync(file, text); assert.deepEqual(load(file), { version: 1, wins: 0, save: null, met: {} }, text); }
  store(file, { version: 1, wins: 2, save: null, met: {} });
  assert.deepEqual([load(file).wins, readdirSync(home).length], [2, 1]);
  writeFileSync(join(home, 'a-file'), '');
  process.env.REPO_DUNGEON_HOME = join(home, 'a-file', 'inside');
  assert.ok(openSession(root).dungeon.rooms.length > 1);
});

test('a file that lost half its lines leaves the fight and becomes a statue', t => {
  tempHome(t);
  const root = project(t, FILES);
  const first = openSession(root);
  assert.ok(all(first).includes('beetle:a.js') && all(first).includes('centipede:b.js#winding'));
  assert.deepEqual(statues(openSession(root)), [], 'nothing changed, no statues');
  writeFileSync(join(root, 'a.js'), lines(140));
  writeFileSync(join(root, 'b.js'), long('winding', 20) + long('second', 20) + lines(80));
  const second = openSession(root), got = statues(second);
  assert.ok(!all(second).includes('beetle:a.js') && !all(second).includes('centipede:b.js#winding'));
  assert.deepEqual(got.map(s => [s.file, s.name, s.from, s.to]).sort(), [['a.js', null, 300, 140], ['b.js', 'winding', 120, 20]]);
  assert.deepEqual(statues(openSession(root)), got, 'it stays');
  for (const r of second.dungeon.rooms.filter(x => x.statues)) assert.equal(arrangeRoom(r, 5).statues.length, r.statues.length, 'there is a place for each');
  writeFileSync(join(root, 'a.js'), lines(280));
  assert.ok(all(openSession(root)).includes('beetle:a.js'), 'it grew back, so it is back');
});

test('a small change makes no statue, a deleted file neither', t => {
  tempHome(t);
  const root = project(t, FILES);
  openSession(root);
  writeFileSync(join(root, 'a.js'), lines(250));
  rmSync(join(root, 'b.js'));
  const s = openSession(root);
  assert.deepEqual(statues(s), []);
  assert.ok(all(s).includes('beetle:a.js'));
});

test('an ignored error that is handled turns the mimic into a real chest', t => {
  tempHome(t);
  const root = project(t, FILES), has = s => s.dungeon.rooms.some(r => r.mimic);
  assert.ok(has(openSession(root)));
  writeFileSync(join(root, 'd.js'), 'try { go(); } catch (e) { console.error(e); }\n');
  const s = openSession(root);
  assert.ok(!has(s));
  assert.deepEqual(s.dungeon.rooms.filter(r => r.fixed).map(r => r.fixed), [{ file: 'd.js' }]);
});

test('winning clears the save, counts once, and survives the project being moved away', t => {
  tempHome(t);
  const root = project(t, FILES), s = openSession(root);
  s.save({ stamp: s.dungeon.stamp, room: s.dungeon.start });
  assert.equal(s.won({ stamp: 3 }), false);
  assert.equal(s.won({ stamp: s.dungeon.stamp }), true);
  assert.deepEqual(s.progress(), { save: null, wins: 1 });
  assert.equal(JSON.parse(readFileSync(fileFor(root), 'utf8')).wins, 1);
  rmSync(root, { recursive: true });
  assert.equal(s.again(), true);
  assert.ok(s.dungeon.rooms.length > 1);
  assert.ok(!existsSync(root));
});

test('the to-do list has every file and line you met, and nothing from rooms you did not see', t => {
  tempHome(t);
  const g = createGame(openSession(project(t, FILES)).dungeon);
  const none = todoOf(g).flatMap(s => s.items).length;
  for (const r of g.dungeon.rooms) g.seen.add(r.id);
  const list = todoOf(g), text = todoText('demo', list), flat = list.flatMap(s => s.items);
  assert.ok(flat.length >= none);
  assert.ok(flat.some(i => i.where === 'd.js:1') && flat.some(i => i.where === 'd.js:2' && /tidy <b>this/.test(i.text)) && flat.some(i => i.where === 'b.js:1' && /winding\(\), 120 lines/.test(i.text)));
  assert.equal(list.find(s => s.title === 'Biggest files').items[0].where, 'big.js');
  assert.equal(text.split('\n').filter(l => l.startsWith('- [ ] ')).length, flat.length);
  assert.doesNotMatch(text, /bad|awful|terrible|ugly|mess/i);
});
