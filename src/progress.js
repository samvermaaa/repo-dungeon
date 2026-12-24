// Remembers your progress in your own user folder, never in the project. One small file per project.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { hash } from '../game/seed.js';
import { planDungeon } from './dungeon.js';

const MAX_STATUES = 3, plain = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const home = () => process.env.REPO_DUNGEON_HOME || join(homedir(), '.repo-dungeon');
const whole = (n, max = 1e9) => (Number.isFinite(n) && n >= 0 ? Math.min(max, Math.floor(n)) : 0);
const names = (list, allowed) => [...new Set(Array.isArray(list) ? list : [])].filter(x => allowed.has(x));

/** @returns {string} the file that holds the progress of the project in `root` */
export function fileFor(root) {
  const full = resolve(root), key = process.platform === 'win32' ? full.toLowerCase() : full;
  return join(home(), `${basename(full).replace(/[^\w.-]/g, '_').slice(0, 60)}-${hash(key).toString(16)}.json`);
}

export function load(file) {
  try {
    const d = JSON.parse(readFileSync(file, 'utf8'));
    if (plain(d) && d.version === 1) return { version: 1, wins: whole(d.wins), save: plain(d.save) ? d.save : null, met: plain(d.met) ? d.met : {} };
  } catch { /* nothing saved yet, or not readable: start fresh */ }
  return { version: 1, wins: 0, save: null, met: {} };
}

/** Written next to the old file and then swapped in, so a crash never leaves half a file. */
export function store(file, data) {
  mkdirSync(join(file, '..'), { recursive: true });
  const next = `${file}.${process.pid}.tmp`;
  writeFileSync(next, JSON.stringify(data));
  renameSync(next, file);
}

/** Keep only what belongs to this dungeon. Returns null if the save is for another one. */
export function cleanSave(save, dungeon) {
  if (!plain(save) || save.stamp !== dungeon.stamp || !dungeon.rooms.some(r => r.id === save.room && r.kind !== 'boss')) return null;
  const rooms = new Set(dungeon.rooms.map(r => r.id)), foes = new Set(dungeon.rooms.flatMap(r => [...r.monsters, ...(r.mimic ? [r.mimic] : [])].map(m => m.id))), wisps = new Set(dungeon.rooms.flatMap(r => r.wisps.map(w => w.id)));
  return { stamp: dungeon.stamp, room: save.room, beaten: names(save.beaten, foes), wisps: names(save.wisps, wisps), chests: names(save.chests, rooms), seen: names(save.seen, rooms), time: whole(save.time), reverts: whole(save.reverts), commits: whole(save.commits) };
}

/**
 * Compare the project with what was met before. Whoever shrank to half, or shrank out of the fight, becomes a statue.
 * @param {(options: object) => { dungeon: object, roster: object[] }} plan
 */
export function growStatues(project, met, wins, plan = options => planDungeon(project, options)) {
  const now = new Map(project.files.filter(f => !f.test).flatMap(f => {
    const used = new Map();
    return [[`beetle:${f.path}`, f.lines], ...(f.functions ?? []).map(x => { const n = (used.get(x.name) ?? 0) + 1; used.set(x.name, n); return [`centipede:${f.path}#${n > 1 ? `${x.name}~${n}` : x.name}`, x.lines]; })];
  }));
  const files = new Map(project.files.map(f => [f.path, f])), first = plan({ wins }), fighting = new Set(first.roster.map(m => m.id.replace(/^boss:/, 'beetle:')));
  const done = Object.entries(met).filter(([id, m]) => files.has(m.file) && !id.startsWith('mimic:')).map(([id, m]) => {
    const lines = now.get(id) ?? 0;                          // a function that is gone was split up or removed
    return lines <= m.peak / 2 || !fighting.has(id) && lines < m.peak ? { id, file: m.file, name: m.name ?? null, from: m.peak, to: lines } : null;
  }).filter(Boolean).sort((a, b) => (b.from - b.to) - (a.from - a.to));
  const resting = new Set(done.map(s => (s.id.startsWith('beetle:') ? s.file : s.id))), { dungeon, roster } = plan({ wins, resting });
  if (dungeon.tooSmall) return { dungeon, roster, statues: [] };

  const village = dungeon.rooms.find(r => r.kind === 'village'), statues = done.slice(0, 12);
  for (const s of statues) {
    const own = dungeon.rooms.find(r => r.kind === 'forest' && r.files.includes(s.file)), room = own && own.monsters.length + (own.statues?.length ?? 0) < 4 ? own : (village.statues?.length ?? 0) < MAX_STATUES ? village : null;
    if (room) (room.statues ??= []).push(s);
  }
  // an ignored error that is gone: the mimic is a real chest now
  for (const [id, m] of Object.entries(met)) {
    if (!id.startsWith('mimic:') || !files.has(m.file) || (files.get(m.file).silent ?? []).length) continue;
    const room = dungeon.rooms.find(r => r.kind === 'forest' && r.files.includes(m.file) && !r.mimic);
    if (room) room.fixed = { file: m.file };
  }
  return { dungeon, roster, statues };
}

/** Remember every monster at its biggest. */
export function remember(met, roster) {
  const out = { ...met };
  for (const m of roster) {
    const id = m.id.replace(/^boss:/, 'beetle:'), key = m.type === 'mimic' ? `mimic:${m.file}` : id, peak = Math.max(m.lines ?? 1, plain(out[key]) ? whole(out[key].peak) : 0);
    out[key] = { file: m.file, peak, ...(m.name ? { name: m.name } : {}) };
  }
  return out;
}
