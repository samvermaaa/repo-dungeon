// The map: which rooms you know, and how to draw them.
import { drawText, fitLabel, textWidth } from './label.js';

/** The longest shortened name that still fits in `width` pixels. */
export function fitWidth(name, width) {
  let max = Math.max(3, Math.floor((width + 1) / 3)), text = fitLabel(name, max);
  while (max > 3 && textWidth(text) > width) text = fitLabel(name, --max);
  return text;
}

/** Rooms you have seen, and the ones right behind their doors. Pure, so it can be tested. */
export function mapOf(g) {
  const { rooms } = g.dungeon, seen = r => g.seen.has(r.id), by = new Map(rooms.map(r => [r.id, r])), known = r => seen(r) || r.doors.some(d => g.seen.has(d.to));
  const cells = rooms.filter(known).map(r => ({
    id: r.id, x: r.at[0], y: r.at[1], kind: r.kind, here: r.id === g.room.id, seen: seen(r),
    label: r.kind === 'boss' ? 'BOSS' : seen(r) || r.kind === 'village' ? r.label : '?', left: seen(r) && r.kind !== 'boss' ? r.monsters.filter(m => !g.beaten.has(m.id)).length : null,
  }));
  const links = rooms.filter(seen).flatMap(r => r.doors.filter(d => r.id < d.to || !seen(by.get(d.to))).map(d => ({ from: r.at, to: by.get(d.to).at, shut: d.to === 'boss' && g.left() > 0 })));
  return { cells, links, hidden: rooms.length - cells.length };
}

export function drawMap(ctx, g, t, [W, H] = [480, 270]) {
  const { cells, links, hidden } = mapOf(g), box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const xs = cells.map(c => c.x), ys = cells.map(c => c.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const sx = Math.min(96, (W - 24) / (x1 - x0 + 1)), sy = Math.min(44, (H - 70) / (y1 - y0 + 1)), w = Math.floor(sx - 14), h = Math.floor(Math.min(24, sy - 10));
  const X = x => W / 2 + (x - (x0 + x1) / 2) * sx, Y = y => H / 2 + 4 - (y - (y0 + y1) / 2) * sy;
  ctx.fillStyle = '#140f14ec'; ctx.fillRect(0, 0, W, H);
  const say = (text, x, y, c) => drawText(ctx, text, Math.round(x - textWidth(text) / 2), Math.round(y), c);
  say(fitLabel(g.dungeon.name, 60), W / 2, 9, '#f4d05f');
  for (const l of links) { const a = [X(l.from[0]), Y(l.from[1])], b = [X(l.to[0]), Y(l.to[1])]; box(l.shut ? '#9f2528' : '#8a6f5c', Math.min(a[0], b[0]) - 1, Math.min(a[1], b[1]) - 1, Math.abs(a[0] - b[0]) + 3, Math.abs(a[1] - b[1]) + 3); }
  for (const c of cells) {
    const x = Math.round(X(c.x) - w / 2), y = Math.round(Y(c.y) - h / 2), edge = c.here ? (Math.floor(t * 3) % 2 ? '#fff2a8' : '#f4d05f') : c.kind === 'boss' ? '#cc3b2d' : c.seen ? '#b5804f' : '#5a4038';
    box('#140f14', x - 2, y - 2, w + 4, h + 4);
    box(edge, x - 1, y - 1, w + 2, h + 2);
    box(c.kind === 'boss' ? '#6c1824' : c.kind === 'village' ? '#2c4b87' : c.seen ? '#3f6e31' : '#2a1c20', x, y, w, h);
    say(fitWidth(c.label, w - 4), X(c.x), c.left === null || h < 17 ? y + h / 2 - 2 : y + 4, c.seen ? '#fff6d8' : '#c9b08a');
    if (c.left !== null && h >= 17 && c.kind === 'forest') say(c.left ? `${c.left} LEFT` : 'CLEAR', X(c.x), y + h - 9, c.left ? '#ffb09c' : '#9bf8d8');
  }
  if (hidden) say(`${hidden} MORE ${hidden === 1 ? 'ROOM' : 'ROOMS'} TO FIND`, W / 2, H - 23, '#c9b08a');
  say('M TO CLOSE', W / 2, H - 13, '#8a6f5c');
}
