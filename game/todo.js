// The plain list at the end: everything you met, with files and line numbers. Pure, so it can be tested.
import { call, where } from './words.js';

const lines = n => `${n.toLocaleString('en')} ${n === 1 ? 'line' : 'lines'}`;

/** @returns {{ title: string, items: { where: string, text: string }[] }[]} */
export function todoOf(g) {
  const rooms = g.dungeon.rooms.filter(r => g.seen.has(r.id)), monsters = rooms.flatMap(r => r.monsters), boss = monsters.find(m => m.type === 'boss'), big = (a, b) => b.lines - a.lines;
  const files = [...(boss ? [boss] : []), ...monsters.filter(m => m.type === 'beetle').sort(big)];
  const functions = [...(boss?.moves ?? []).map(m => ({ ...m, file: boss.file })), ...monsters.filter(m => m.type === 'centipede')].sort(big);
  const silent = [...rooms.flatMap(r => r.mimic?.spots ?? []), ...(boss?.silent ?? []).map(s => ({ file: boss.file, ...s }))];
  const notes = [...rooms.flatMap(r => r.wisps.flatMap(w => w.notes)), ...(boss?.notes ?? []).map(n => ({ file: boss.file, ...n }))];
  return [
    { title: 'Errors that are caught and ignored', items: silent.map(s => ({ where: where(s.file, s.line), text: 'log it, handle it, or say why it is fine' })) },
    { title: 'Longest functions', items: functions.map(f => ({ where: where(f.file, f.line), text: `${call(f.name)}, ${lines(f.lines)}` })) },
    { title: 'Biggest files', items: files.map(f => ({ where: f.file, text: `${lines(f.lines)}${f.changes ? `, changed in ${f.changes} ${f.changes === 1 ? 'commit' : 'commits'}` : ''}` })) },
    { title: 'Notes left in the code', items: notes.map(n => ({ where: where(n.file, n.line), text: n.text || 'TODO' })) },
  ].filter(s => s.items.length);
}

/** As text to paste into an issue. Line breaks inside a note would break the list, so they go. */
export const todoText = (name, sections) => [`# To do: ${name}`, ...sections.flatMap(s => ['', `## ${s.title}`, '', ...s.items.map(i => `- [ ] \`${i.where.replaceAll('`', "'")}\` ${i.text.replace(/\s+/g, ' ')}`)]), ''].join('\n');

/** The numbers for the result picture. */
export function scoreOf(g) {
  const foes = g.dungeon.rooms.flatMap(r => [...r.monsters, ...(r.mimic ? [r.mimic] : [])]), wisps = g.dungeon.rooms.flatMap(r => r.wisps);
  return { foes: foes.length, beaten: foes.filter(m => g.beaten.has(m.id)).length, wisps: wisps.length, found: g.wisps.size, rooms: g.dungeon.rooms.length, seen: g.seen.size, time: g.time, reverts: g.reverts, commits: g.commits, boss: foes.find(m => m.type === 'boss') };
}
