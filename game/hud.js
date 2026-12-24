// Everything drawn on top of the picture, in the same small pixels: hearts, name plates, numbers, speech, the way between rooms.
import { drawPlate, drawText, fitLabel, plate, spread, textWidth } from './label.js';
import { base, call, nameOf } from './words.js';
import { FADE } from './rules.js';

const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], INK = '#1c1215';
const outlined = (ctx, text, x, y, color, k = 1) => { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], ...(k > 1 ? [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2]] : [])]) drawText(ctx, text, x + a, y + b, INK, k); drawText(ctx, text, x, y, color, k); };
const centred = (ctx, text, x, y, color, k = 1, W = 480) => { const w = textWidth(text) * k; outlined(ctx, text, Math.max(3, Math.min(W - w - 3, Math.round(x - w / 2))), Math.round(y), color, k); };

function heart(ctx, x, y, [main, light]) {
  const rows = (dx, dy, c) => { ctx.fillStyle = c; HEART.forEach((row, j) => [...row].forEach((p, i) => { if (p === '#') ctx.fillRect(x + i + dx, y + j + dy, 1, 1); })); };
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) rows(a, b, INK);
  rows(0, 0, main);
  ctx.fillStyle = light;
  ctx.fillRect(x + 1, y + 1, 2, 1);
}

/** Cut a sentence into lines of at most `max` letters. */
export function wrap(text, max = 34) {
  const lines = [''];
  for (const word of text.split(/\s+/)) { const last = lines.at(-1); if (last && last.length + word.length + 1 > max) lines.push(word.slice(0, max)); else lines[lines.length - 1] = `${last}${last && ' '}${word}`.slice(0, max); }
  return lines;
}

function bubble(ctx, text, x, y, W) {
  const lines = wrap(text), w = Math.max(...lines.map(textWidth)) + 12, h = lines.length * 8 + 8, l = Math.max(4, Math.min(W - w - 4, Math.round(x - w / 2))), t = Math.max(4, Math.round(y - h - 5));
  const box = (c, a, b, p, q) => { ctx.fillStyle = c; ctx.fillRect(a, b, p, q); };
  box(INK, l + 1, t - 1, w - 2, h + 2); box(INK, l - 1, t + 1, w + 2, h - 2); box(INK, l, t, w, h);
  box('#f3e5bf', l + 1, t, w - 2, h); box('#f3e5bf', l, t + 1, w, h - 2);
  for (let i = 0; i < 4; i++) { box(INK, x - 4 + i, t + h + i, 9 - 2 * i, 1); box('#f3e5bf', x - 3 + i, t + h + i - 1, 7 - 2 * i, 1); }
  lines.forEach((s, i) => drawText(ctx, s, l + 6, t + 5 + i * 8, '#331d1e'));
}

export function createHud(ctx, view) {
  const pops = [], stars = [];
  let banner = null;
  const at = (u, v, z) => view.onScreen(u, v, z), { W, H } = view;
  return {
    pop(text, u, v, z, color) { pops.push({ text, u, v, z, color, t: 0 }); },
    star(u, v, z) { stars.push({ u, v, z, t: 0 }); },
    banner(text, sub, time = 1.6) { banner = { text, sub, t: 0, time }; },
    clear() { pops.length = stars.length = 0; banner = null; },
    tick(dt) {
      for (const list of [pops, stars]) { for (const p of list) p.t += dt; while (list.length && list[0].t > 1.2) list.shift(); }
      if (banner && (banner.t += dt) > banner.time) banner = null;
    },
    /** `ui`: { bubble, statue } */
    draw(g, t, ui) {
      ctx.clearRect(0, 0, W, H);
      const { hero } = g, left = g.left(), boss = g.foes.find(f => f.type === 'boss' && f.state !== 'sleep' && f.hits > 0), named = id => g.dungeon.rooms.find(r => r.id === id);
      const plates = [
        plate(fitLabel(g.room.kind === 'boss' ? base(g.room.files[0]) : g.room.label, 30), 0, 0, { title: true, fixed: true }),
        ...g.at.doors.map(d => plate(d.boss ? (left ? `BOSS: ${left} MORE` : 'BOSS') : fitLabel(named(d.to).label, 20), ...at(...d.sign), { red: d.boss, fixed: true })),
        ...g.foes.filter(f => f.hits > 0 && f.type !== 'boss' && f.state !== 'chest').map(f => plate(`${fitLabel(nameOf(f), 18)}${f.type === 'mimic' ? '' : ` ${Math.round(f.lines * f.hits / f.max)}`}`, ...at(f.u, f.v, (f.type === 'beetle' ? 2 * f.scale + 1.1 : 2.9) + (f.high ?? 0)), { bar: f.hits / f.max, of: f })),
      ];
      if (ui.statue) { const s = ui.statue; plates.push(plate(`${fitLabel(base(s.file), 18)} ${s.from} TO ${s.to ?? 0}`, ...at(s.u, s.v, 4.2), {})); }
      for (const p of spread(plates)) drawPlate(ctx, p);

      for (const f of g.foes) if (f.state === 'warn' && f.type !== 'boss' && Math.floor(f.t * 12) % 3 !== 2) { const p = plates.find(q => q.of === f), x = p.x + (p.w >> 1), y = p.y - 9; ctx.fillStyle = INK; ctx.fillRect(x - 3, y - 8, 6, 14); ctx.fillStyle = '#ffdc6a'; ctx.fillRect(x - 1, y - 6, 2, 6); ctx.fillRect(x - 1, y + 2, 2, 2); }

      for (const s of stars) {
        const beat = Math.floor(s.t * 14), [x, y] = at(s.u, s.v, s.z), dot = (a, b, w, c) => { ctx.fillStyle = c; ctx.fillRect(x + a - (w >> 1), y + b - (w >> 1), w, w); };
        if (beat > 3) continue;
        if (beat < 2) for (let i = -8; i <= 8; i++) { const w = Math.abs(i) < 2 ? 5 : Math.abs(i) < 5 ? 3 : 1; if (beat && Math.abs(i) < 3) continue; dot(i, 0, w, '#fff6d8'); dot(0, i, w, '#fff6d8'); }
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39, d = 7 + beat * 4 + i % 2 * 3; dot(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d * .8), beat < 2 ? 2 : 1, i % 2 ? '#f4d05f' : '#ff7f7c'); }
      }
      pops.forEach((p, i) => { const k = Math.min(1, p.t * 1.6), [x, y] = at(p.u, p.v, p.z), later = pops.slice(i + 1).filter(o => Math.hypot(o.u - p.u, o.v - p.v) < 3).length;
        let top = Math.round(y - 12 - 12 * (1 - (1 - k) ** 3) - 8 * later);
        for (const q of [...plates].sort((a, b) => b.y - a.y)) if (Math.abs(q.x + q.w / 2 - x) < (q.w + textWidth(p.text)) / 2 + 2 && top < q.y + q.h + 1 && top + 6 > q.y) top = q.y - 8;        // never behind a name
        centred(ctx, p.text, x, top, p.color);
      });

      // hearts, and how far it is to the boss
      for (let i = 0; i < hero.max + hero.extra; i++) heart(ctx, 5 + i * 10, 16 + (hero.hearts === 1 && i === 0 && Math.floor(t * 6) % 2 ? 1 : 0), i >= hero.max ? ['#f4d05f', '#fffbe6'] : i < hero.hearts ? ['#f0385a', '#ffb09c'] : ['#4a2832', '#5d3540']);
      if (g.room.kind !== 'boss') { const text = left ? `${left} MORE TO THE BOSS` : 'BOSS PATH OPEN'; outlined(ctx, text, W - textWidth(text) - 5, 5, left ? '#f3e5bf' : '#ff7f7c'); }

      if (boss) {
        const w = 200, x = (W - w) >> 1, k = boss.hits / boss.max;
        centred(ctx, `${fitLabel(base(boss.file), 30)}  ${Math.round(boss.lines * k)} LINES`, W / 2, 5, '#f4d05f');
        ctx.fillStyle = INK; ctx.fillRect(x - 1, 13, w + 2, 7);
        ctx.fillStyle = '#4a2832'; ctx.fillRect(x, 14, w, 5);
        ctx.fillStyle = '#f0385a'; ctx.fillRect(x, 14, Math.round(w * k), 5);
        ctx.fillStyle = '#ff7f7c'; ctx.fillRect(x, 14, Math.round(w * k), 1);
        ctx.fillStyle = INK; for (const m of [4, 8]) ctx.fillRect(x + Math.round(w * m / 12), 14, 1, 5);
      }
      if (ui.bubble) bubble(ctx, ui.bubble.text, ...at(...ui.bubble.at), W);
      if (banner) { const slide = Math.max(0, 1 - banner.t * 7) * 60; centred(ctx, fitLabel(banner.text, 40), W / 2 - slide, 27, '#ff7f7c', 2); if (banner.sub) centred(ctx, banner.sub, W / 2 + slide, 42, '#f3e5bf'); }
      if (g.fade) this.iris(g);
    },
    /** A round window that closes on the hero and opens again in the next room. */
    iris(g) {
      const k = Math.abs(g.fade.t / FADE - 1), [x, y] = at(g.hero.u, g.hero.v, 1), r = Math.round((k * k) * 330);
      ctx.fillStyle = '#140f14';
      for (let j = 0; j < H; j += 2) { const d = r * r - (j - y) ** 2, w = d > 0 ? Math.round(Math.sqrt(d) / 2) * 2 : 0; if (!w) ctx.fillRect(0, j, W, 2); else { ctx.fillRect(0, j, x - w, 2); ctx.fillRect(x + w, j, W - x - w, 2); } }
    },
  };
}
export const attack = (name, kind) => (name ? call(name) : { charge: 'CHARGE', spit: 'SCATTER', slam: 'SLAM' }[kind]);
