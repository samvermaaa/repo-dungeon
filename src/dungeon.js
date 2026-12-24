// Turns a project's file list into rooms, doors and monsters. Pure: same list in, same dungeon out.
import { posix } from 'node:path';
import { hash } from '../game/seed.js';

const PER_ROOM = 6, MAX_ROOMS = 12, MAX_MONSTERS = 4, MAX_WISPS = 4, SMALLEST = 3, GATE = .6;
const BACK = { N: 'S', S: 'N', E: 'W', W: 'E' }, STEP = { N: [0, 1], S: [0, -1], E: [1, 0], W: [-1, 0] };
const WAYS = { deeper: ['N', 'E', 'W', 'S'], village: ['W', 'E', 'S', 'N'], boss: ['N', 'E', 'W', 'S'] };
const bigFirst = (a, b) => b.lines - a.lines || (a.path < b.path ? -1 : 1);
const depth = dir => (dir === '.' ? 0 : dir.split('/').length);
const shared = (a, b) => { const x = a.split('/'), y = b.split('/'); let n = 0; while (n < x.length && x[n] === y[n]) n++; return a === '.' || b === '.' ? 0 : n; };
const share = (part, whole) => Math.max(.01, Math.min(1, Math.sqrt(part / Math.max(1, whole))));

// TODO: a desert, for code nobody has touched in over a year
const longestIn = f => (f.functions ?? []).reduce((a, b) => (!a || b.lines > a.lines ? b : a), null);
function beetle(f, biggest) {
  const size = share(f.lines, biggest), long = longestIn(f);
  return { id: `beetle:${f.path}`, type: 'beetle', file: f.path, line: long?.line ?? 1, lines: f.lines, size, hits: Math.round(2 + 6 * size), ...(long ? { part: { name: long.name, lines: long.lines } } : {}) };
}
const centipede = (f, longest) => { const size = share(f.lines, longest); return { id: `centipede:${f.file}#${f.key}`, type: 'centipede', file: f.file, name: f.name, line: f.line, lines: f.lines, size: size * .8, hits: Math.round(3 + 9 * size) }; };

/** Who lives in a room: the longest functions, then the biggest files. */
function monstersOf(files, long, median, biggest, longest) {
  const worms = files.flatMap(f => long.filter(x => x.file === f.path)).sort((a, b) => b.lines - a.lines).slice(0, 2);
  const free = MAX_MONSTERS - worms.length, want = files.filter((f, i) => i === 0 || f.lines > 1.2 * median).slice(0, free);
  if (want.length + worms.length < 2 && files.length >= 3) want.push(files[1]);
  return [...want.map(f => beetle(f, biggest)), ...worms.map(f => centipede(f, longest))];
}

/** All notes in these files, carried by at most four wisps. */
function wispsOf(id, files) {
  const notes = files.flatMap(f => (f.notes ?? []).map(n => ({ file: f.path, ...n }))).slice(0, 100), count = Math.min(MAX_WISPS, notes.length);
  return Array.from({ length: count }, (_, i) => ({ id: `wisp:${id}/${i + 1}`, notes: notes.filter((_, k) => k % count === i) }));
}

function mimicOf(id, files) {
  const spots = files.flatMap(f => (f.silent ?? []).map(s => ({ file: f.path, line: s.line })));
  return spots.length ? { id: `mimic:${id}`, type: 'mimic', file: spots[0].file, line: spots[0].line, spots: spots.slice(0, 100), hits: 5 } : null;
}

/** Put `room` behind the nearest room to `near` that has a free side with nothing next to it on the map. */
function connect(rooms, near, room, ways) {
  const by = new Map(rooms.map(r => [r.id, r])), taken = new Set(rooms.map(r => String(r.at))), seen = new Set([near.id]), queue = [near];
  for (const from of queue) {
    const next = side => [from.at[0] + STEP[side][0], from.at[1] + STEP[side][1]], side = from.kind === 'forest' && ways.find(s => !taken.has(String(next(s))));
    if (side) {
      from.doors.push({ side, to: room.id });
      room.doors.push({ side: BACK[side], to: from.id });
      room.at = next(side);
      rooms.push(room);
      return;
    }
    for (const { to } of from.doors) if (!seen.has(to)) { seen.add(to); queue.push(by.get(to)); }
  }
}

/** How often files in one folder import files in another: "a|b" → count. */
function linksOf(files) {
  const bare = p => p.replace(/\.\w+$/, ''), known = new Map(files.flatMap(f => [[f.path, f.dir], [bare(f.path), f.dir], [bare(f.path).replace(/\/(index|__init__)$/, ''), f.dir]])), links = new Map();
  for (const f of files) for (const name of f.imports ?? []) {
    const py = f.path.endsWith('.py'), dots = py ? name.match(/^\.*/)[0].length : 0, rest = py ? name.slice(dots).replaceAll('.', '/') : name;
    if (!py && !name.startsWith('.')) continue;
    const path = py && !dots ? rest : posix.normalize(posix.join(f.dir, ...Array(Math.max(0, dots - 1)).fill('..'), rest)), to = known.get(path) ?? known.get(bare(path));
    if (to && to !== f.dir) for (const k of [`${f.dir}|${to}`, `${to}|${f.dir}`]) links.set(k, (links.get(k) ?? 0) + 1);
  }
  return links;
}

/**
 * @param {{ wins?: number, resting?: Set<string> }} [options] `wins` picks the next rooms of a big project; `resting` files stay out of the fight.
 * @returns {{ dungeon: object, roster: object[] }} the dungeon, and every monster of the whole project, also those outside this run
 */
export function planDungeon({ name, entry, files }, { wins = 0, resting = new Set() } = {}) {
  const code = files.filter(f => !f.test).sort(bigFirst), testFiles = files.filter(f => f.test), tests = testFiles.length;
  const base = { version: 2, name, seed: hash(files.map(f => `${f.path}:${f.lines}`).join('\n')) };
  if (code.length < SMALLEST) return { roster: [], dungeon: { ...base, tooSmall: true, hearts: 3, median: 0, start: null, rooms: [] } };

  // the boss: big, and changed often when git can tell
  const old = code.some(f => f.changes !== undefined), score = f => f.lines * (old ? Math.max(1, f.changes ?? 0) : 1);
  const ranked = [...code].sort((a, b) => resting.has(a.path) - resting.has(b.path) || score(b) - score(a) || bigFirst(a, b));
  const roomsWithout = f => { const n = new Map(); for (const c of code) if (c !== f) n.set(c.dir, (n.get(c.dir) ?? 0) + 1); return [...n.values()].reduce((s, k) => s + Math.ceil(k / PER_ROOM), 0); };
  const chapters = Math.max(1, Math.ceil((roomsWithout(ranked[0]) - 1) / (MAX_ROOMS - 1))), chapter = wins % chapters, boss = ranked[Math.min(chapter, ranked.length - SMALLEST)];

  const rest = code.filter(f => f !== boss), median = code[code.length >> 1].lines, biggest = code[0].lines, folders = new Map();
  for (const f of rest) folders.set(f.dir, [...(folders.get(f.dir) ?? []), f]);
  const named = f => { const used = new Map(); return (f.functions ?? []).map(x => { const n = (used.get(x.name) ?? 0) + 1; used.set(x.name, n); return { ...x, file: f.path, key: n > 1 ? `${x.name}~${n}` : x.name }; }); };
  const every = rest.flatMap(named).filter(f => f.lines >= 5).sort((a, b) => b.lines - a.lines || (a.file < b.file ? -1 : 1));
  const long = every.slice(0, Math.max(2, Math.ceil(every.length / 10))).filter(f => !resting.has(`centipede:${f.file}#${f.key}`)), longest = every[0]?.lines ?? 1;

  const made = [...folders].flatMap(([folder, list]) => {
    const parts = Math.ceil(list.length / PER_ROOM), short = folder === '.' ? name : folder.split('/').slice(-2).join('/');
    return Array.from({ length: parts }, (_, i) => {
      const mine = list.filter((_, k) => k % parts === i), id = `${folder}#${i + 1}`;       // deal the big files out evenly
      return { id, kind: 'forest', folder, part: i + 1, parts, label: parts > 1 ? `${short} ${i + 1}` : short, at: [0, 0], doors: [],
        monsters: monstersOf(mine.filter(f => !resting.has(f.path)), long, median, biggest, longest), mimic: mimicOf(id, mine), wisps: wispsOf(id, mine), files: mine.map(f => f.path) };
    });
  });

  // where the program starts, else the folder nearest the top
  const entryDir = files.find(f => f.path === entry)?.dir;
  const top = [...folders.keys()].sort((a, b) => depth(a) - depth(b) || folders.get(b).length - folders.get(a).length || (a < b ? -1 : 1))[0];
  const start = made.find(r => r.folder === entryDir) ?? made.find(r => r.folder === top);
  const weight = r => r.monsters.reduce((n, m) => n + m.lines, 0);
  const picked = [...made].filter(r => r !== start).sort((a, b) => weight(b) - weight(a) || (a.id < b.id ? -1 : 1)).slice(chapter * (MAX_ROOMS - 1), (chapter + 1) * (MAX_ROOMS - 1))
    .sort((a, b) => depth(a.folder) - depth(b.folder) || (a.folder === b.folder ? a.part - b.part : a.folder < b.folder ? -1 : 1));

  const rooms = [start], links = linksOf(rest), count = (a, b) => links.get(`${a.folder}|${b.folder}`) ?? 0;
  connect(rooms, start, { id: 'village', kind: 'village', folder: null, part: 1, parts: 1, label: 'TESTS', at: null, doors: [], monsters: [], mimic: null, wisps: wispsOf('village', testFiles), files: [], tests, ruined: tests === 0 }, WAYS.village);
  for (const room of picked) {
    const [near] = rooms.filter(r => r.kind === 'forest').sort((a, b) => shared(b.folder, room.folder) - shared(a.folder, room.folder) || count(b, room) - count(a, room) || depth(a.folder) - depth(b.folder) || b.part - a.part);
    connect(rooms, shared(near.folder, room.folder) || count(near, room) ? near : start, room, WAYS.deeper);
  }
  const lair = rooms.filter(r => r.folder === boss.dir).at(-1) ?? rooms.filter(r => r.kind === 'forest').at(-1);
  const moves = named(boss).sort((a, b) => b.lines - a.lines).slice(0, 3).map(({ name: n, line, lines }) => ({ name: n, line, lines }));
  connect(rooms, lair, { id: 'boss', kind: 'boss', folder: boss.dir, part: 1, parts: 1, label: boss.path.split('/').at(-1), at: null, doors: [], mimic: null, wisps: [], files: [boss.path],
    monsters: [{ id: `boss:${boss.path}`, type: 'boss', file: boss.path, line: moves[0]?.line ?? 1, lines: boss.lines, size: 1, hits: 12, moves, notes: (boss.notes ?? []).slice(0, 100), silent: (boss.silent ?? []).slice(0, 100), ...(old ? { changes: boss.changes ?? 0 } : {}) }] }, WAYS.boss);

  const ratio = tests / code.length, foes = rooms.filter(r => r.kind === 'forest').flatMap(r => r.monsters).length;
  const dungeon = { ...base, hearts: 3 + (ratio >= .5 ? 2 : ratio >= .25 ? 1 : 0), median, start: start.id, chapter: chapter + 1, chapters, gate: Math.ceil(foes * GATE),
    about: { files: code.length, tests, lines: code.reduce((n, f) => n + f.lines, 0) }, stamp: hash(JSON.stringify(rooms)), rooms };
  return { dungeon, roster: [...made.flatMap(r => [...r.monsters, ...(r.mimic ? [r.mimic] : [])]), rooms.at(-1).monsters[0]] };
}

export const makeDungeon = (project, options) => planDungeon(project, options).dungeon;
