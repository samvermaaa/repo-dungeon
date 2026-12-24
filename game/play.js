// The rules of play. No browser code: feed it input 60 times a second, read the state, collect the events.
import { ahead, faceTo, far, turnTowards } from './aim.js';
import { castRooms } from './cast.js';
import { FOES } from './foes.js';
import { arrangeRoom, canStand, leaving } from './room.js';
import { FADE, HERO, STEP, TOUCH } from './rules.js';
import { hash, random } from './seed.js';

const NONE = { x: 0, y: 0 }, listOf = x => (Array.isArray(x) ? x.filter(i => typeof i === 'string') : []);

/**
 * @param {object} dungeon what the scanner made
 * @param {{ save?: object }} [options] the last commit, if there is one for this dungeon
 */
export function createGame(dungeon, { save } = {}) {
  const rooms = new Map(dungeon.rooms.map(r => [r.id, r])), cast = castRooms(dungeon), rnd = random(hash(`play/${dungeon.stamp}`));
  const g = {
    dungeon, room: null, at: null, foes: [], shots: [], marks: [], core: null, events: [], fade: null, near: null, won: false,
    time: 0, reverts: 0, commits: 0, beaten: new Set(), wisps: new Set(), chests: new Set(), seen: new Set(),
    hero: { u: 0, v: 0, face: 80, mode: 'walk', t: 0, side: 0, safe: 0, rest: 0, want: 0, running: false, hearts: dungeon.hearts, max: dungeon.hearts, extra: 0, struck: new Set() },
    step, enter, left,
  };
  const { hero } = g, emit = (type, more) => g.events.push({ type, ...more });
  let last = null, armed = true, lockedAt = -9, calm = 0, wounds = new Map(), tries = 0;

  /** How many more monsters until the way to the boss opens. */
  function left() { return Math.max(0, dungeon.gate - [...g.beaten].filter(id => !id.startsWith('mimic:')).length); }

  // ---- rooms and saving
  function enter(id, from) {
    const room = rooms.get(id), role = cast.get(id);
    for (const f of g.foes) if (f.type === 'boss' || f.hits <= 0) wounds.delete(f.id); else wounds.set(f.id, f.hits);        // only the boss starts afresh
    g.room = room;
    g.at = arrangeRoom(room, role.seed, { ...role, from });
    g.seen.add(id);
    g.shots = [];
    g.marks = [];
    const lord = g.at.monsters.find(m => m.type === 'boss');
    g.core = lord && g.beaten.has(lord.id) ? { u: lord.u, v: lord.v } : null;                 // whoever left while the boss fell can still finish
    g.foes = g.at.monsters.filter(m => !g.beaten.has(m.id)).map((m, i) => FOES[m.type].make(m, i));
    if (g.at.chest && room.mimic && !g.beaten.has(room.mimic.id)) g.foes.push(FOES.mimic.make({ ...room.mimic, u: g.at.chest[0], v: g.at.chest[1] }));
    for (const f of g.foes) { f.hits = wounds.get(f.id) ?? f.hits; FOES[f.type].settle?.(f, (u, v) => canStand(g.at, u, v, .3) && !g.foes.some(o => o !== f && o.type !== 'centipede' && Math.hypot(o.u - u, o.v - v) < o.r + .4)); }
    [hero.u, hero.v] = g.at.spawn;
    hero.face = faceTo(-hero.u * .5, -1.5 - hero.v);
    Object.assign(hero, { mode: 'walk', t: 0, running: false, safe: Math.max(hero.safe, .8), struck: new Set() });
    calm = .9;                                               // a moment to look around
    armed = true;
    emit('room', { id });
  }

  const snapshot = () => ({ stamp: dungeon.stamp, room: g.room.id, beaten: [...g.beaten], wisps: [...g.wisps], chests: [...g.chests], seen: [...g.seen], time: Math.round(g.time), reverts: g.reverts, commits: g.commits });

  function restore(s) {
    for (const k of ['beaten', 'wisps', 'chests', 'seen']) g[k] = new Set(listOf(s?.[k]));
    hero.hearts = hero.max;
    hero.extra = 0;
    hero.safe = 0;
    g.foes = [];
    wounds = new Map();
    if (!s) return enter(dungeon.start, null);
    enter(s.room, null);
    if (!g.at.shrine) return;
    const [u, v] = g.at.shrine;
    for (let k = 0; k < 24; k++) {                           // the nearest free spot by the stone, trying the front first
      const a = (270 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 15) * Math.PI / 180, x = u + Math.cos(a) * 2.2, y = v + Math.sin(a) * 2.2;
      if (canStand(g.at, x, y)) { hero.u = x; hero.v = y; hero.face = faceTo(-x * .5, -1.5 - y); armed = false; break; }
    }
  }

  function commit() {
    armed = false;
    tries = 0;
    hero.hearts = hero.max;
    g.commits++;
    last = snapshot();
    emit('commit', { save: last, hash: hash(JSON.stringify(last)).toString(16).padStart(8, '0').slice(0, 7) });
  }

  /** Back to the last commit. Losing the same work three times is enough: from then on it is found again, as with `git reflog`. */
  function revert() {
    const found = ++tries >= 3, kept = snapshot();
    g.reverts++;
    const { time, reverts } = g;
    restore(found ? { ...kept, room: last?.room ?? dungeon.start } : last);
    Object.assign(g, { time, reverts });
    emit('revert', { saved: !!last, found });
  }

  // ---- the hero
  const open = (u, v) => canStand(g.at, u, v);
  function slide(who, du, dv, ok) {                          // straight on if possible, else slip around whatever is in the way
    for (const turn of [0, 20, -20, 40, -40, 62, -62]) {
      const c = Math.cos(turn * Math.PI / 180), n = Math.sin(turn * Math.PI / 180), a = (du * c - dv * n) * c, b = (du * n + dv * c) * c;
      if (ok(who.u + a, who.v + b)) { who.u += a; who.v += b; return true; }
    }
    return false;
  }
  /** Something hits the hero, coming from `from`. Returns true if it cost a heart. */
  function wound(from) {
    if (hero.safe > 0 || hero.mode === 'roll' || hero.mode === 'fall' || g.won) return false;
    if (hero.extra) hero.extra--; else hero.hearts--;
    const [a, b] = ahead(hero.face), d = Math.max(.01, far(hero, from)), away = d > .05 ? [(hero.u - from.u) / d, (hero.v - from.v) / d] : [-a, -b];
    Object.assign(hero, { mode: hero.hearts > 0 ? 'knock' : 'fall', t: 0, safe: HERO.safe, away, want: 0 });
    emit(hero.hearts > 0 ? 'hurt' : 'fall', { hearts: hero.hearts });
    return true;
  }

  const targets = () => g.foes.filter(f => f.hits > 0 && !f.above).flatMap(f => FOES[f.type].body(f).map(b => ({ foe: f, ...b })));
  function land() {                                          // the blade comes round
    const [a, b] = ahead(hero.face), hit = new Map();
    for (const t of targets()) {
      const d = far(hero, t), facing = (a * (t.u - hero.u) + b * (t.v - hero.v)) / Math.max(.01, d);
      if (d < t.r + HERO.reach && (facing > Math.cos(HERO.arc * Math.PI / 180) || d < t.r + .5) && !hero.struck.has(t.foe) && (hit.get(t.foe)?.d ?? 99) > d) hit.set(t.foe, { d, u: t.u, v: t.v });
    }
    for (const [foe, at] of hit) { hero.struck.add(foe); strike(foe, at); }
    g.shots = g.shots.filter(s => { const cut = far(hero, s) < HERO.reach + .7; if (cut) emit('cut', { u: s.u, v: s.v }); return !cut; });
    if (g.at.chest && !g.room.mimic && !g.chests.has(g.room.id) && Math.hypot(hero.u - g.at.chest[0], hero.v - g.at.chest[1]) < TOUCH.chest + .3) openChest();
  }
  function strike(foe, at) {
    if (foe.type === 'mimic' && foe.state === 'chest') { FOES.mimic.wake(foe, world); emit('wake', { foe }); return; }
    const before = Math.round(foe.lines * foe.hits / foe.max);
    foe.hits--;
    foe.hurt = 1;
    const cut = before - Math.round(foe.lines * foe.hits / foe.max);
    emit('hit', { foe, ...at, cut });
    FOES[foe.type].hurt?.(foe, world, at);
    if (foe.hits > 0) return;
    foe.state = 'down';
    foe.t = 0;
    g.marks = g.marks.filter(m => m.by !== foe);
    if (foe.type === 'boss') { g.shots = []; g.marks = []; }
    g.beaten.add(foe.id);
    emit('beaten', { foe });
  }
  function openChest() {
    g.chests.add(g.room.id);
    if (hero.hearts < hero.max) hero.hearts++; else hero.extra = Math.min(2, hero.extra + 1);
    emit('chest', { extra: hero.extra > 0, fixed: g.room.fixed ?? null });
  }

  function control(input) {
    const h = hero, L = Math.hypot(input.x, input.y);
    h.t += STEP;
    h.safe = Math.max(0, h.safe - STEP);
    h.rest = Math.max(0, h.rest - STEP);
    h.want = input.swing ? HERO.buffer : Math.max(0, h.want - STEP);
    h.running = false;
    if (h.mode === 'fall') { if (h.t > HERO.fall) revert(); return; }
    if (h.mode === 'knock') { slide(h, h.away[0] * HERO.knockSpeed * STEP, h.away[1] * HERO.knockSpeed * STEP, open); if (h.t > HERO.knock) h.mode = 'walk'; return; }
    if (input.roll && h.rest <= 0 && h.mode !== 'roll' && (h.mode === 'walk' || h.t > HERO.lands)) {
      const way = L ? [input.x / L, input.y / L * HERO.away] : ahead(h.face), k = Math.hypot(...way);
      Object.assign(h, { mode: 'roll', t: 0, way: [way[0] / k, way[1] / k], face: L ? faceTo(input.x, input.y) : h.face });
      emit('roll');
    }
    if (h.mode === 'roll') {
      slide(h, h.way[0] * HERO.rollSpeed * STEP, h.way[1] * HERO.rollSpeed * STEP, open);
      if (h.t > HERO.roll) { h.mode = 'walk'; h.rest = HERO.rest; }
      return;
    }
    if (h.want > 0 && h.mode === 'walk') {                   // turn to whatever is close, so nobody has to aim
      const [close] = targets().map(t => ({ ...t, d: far(h, t) - t.r })).filter(t => t.d < HERO.reach + .9).sort((a, b) => a.d - b.d);
      if (close) h.face = faceTo(close.u - h.u, close.v - h.v); else if (L) h.face = faceTo(input.x, input.y);
      Object.assign(h, { mode: 'swing', t: 0, side: h.side ^ 1, want: 0, struck: new Set(), landed: false });
      emit('swing');
    }
    if (h.mode === 'swing') {
      const [a, b] = ahead(h.face);
      if (h.t < HERO.lands) slide(h, a * 4 * STEP, b * 4 * STEP, (u, v) => open(u, v) && !targets().some(t => Math.hypot(t.u - u, t.v - v) < t.r + .5));
      else if (!h.landed) { h.landed = true; land(); }
      if (h.t > HERO.swing) h.mode = 'walk';
      return;
    }
    if (!L) return;
    h.running = true;
    slide(h, input.x / L * HERO.walk * STEP, input.y / L * HERO.walk * HERO.away * STEP, open);
    h.face = turnTowards(h.face, faceTo(input.x, input.y), 900 * STEP);
  }

  /** Bodies do not overlap: the hero is nudged out of a monster, gently, and never into a wall. */
  function apart() {
    if (hero.mode === 'roll') return;
    for (const f of g.foes) {
      if (f.hits <= 0 || f.above || f.state === 'chest') continue;
      for (const p of f.type === 'boss' ? FOES.boss.body(f) : [f]) {
        const need = p.r + .4, d = far(hero, p);
        if (d >= need) continue;
        const push = Math.min(need - d, 7 * STEP), a = d > .01 ? (hero.u - p.u) / d : 1, b = d > .01 ? (hero.v - p.v) / d : 0;
        if (!slide(hero, a * push, b * push, open)) world.move(f, -a * push, -b * push);
      }
    }
  }

  // ---- what the monsters may use
  const world = {
    hero, emit, rnd, wound, turnTowards,
    get at() { return g.at; }, get marks() { return g.marks; }, get shots() { return g.shots; }, get foes() { return g.foes; },
    between: ([a, b]) => a + (b - a) * rnd(),
    move: (f, du, dv, need = Math.min(1, f.r * .55)) => slide(f, du, dv, (u, v) => canStand(g.at, u, v, need)),
    /** At most two monsters attack at once, and never in the same moment, so there is always a way out. */
    mayAttack: f => { const busy = g.foes.filter(o => o !== f && (o.state === 'warn' || o.state === 'go')); return calm <= 0 && hero.mode !== 'fall' && busy.length < 2 && busy.every(o => o.state === 'go' || o.t > .3); },
    awake: () => calm <= 0 && hero.mode !== 'fall',
  };

  function shotsAndMarks() {
    for (const s of g.shots) { s.u += s.du * STEP; s.v += s.dv * STEP; s.t += STEP; if (far(s, hero) < s.r + .42) { if (wound(s)) s.t = 99; } }
    g.shots = g.shots.filter(s => s.t < s.life && Math.abs(s.u) < 15 && s.v > -14 && s.v < 9.5);
    for (const m of g.marks) {
      m.t += STEP;
      if (m.type !== 'ring') continue;
      m.r = m.t * m.speed;
      if (Math.abs(far(m, hero) - m.r) < m.thick) wound(m);
    }
    g.marks = g.marks.filter(m => (m.type === 'ring' ? m.r < m.far : m.t < m.life));
  }

  // ---- things to touch
  function touch() {
    const by = ([u, v], r) => Math.hypot(hero.u - u, hero.v - v) < r, { at, room } = g;
    g.near = null;
    if (at.shrine) { if (!by(at.shrine, TOUCH.stone + .9)) armed = true; else if (armed && by(at.shrine, TOUCH.stone)) commit(); }
    room.wisps.slice(0, at.wisps.length).forEach((w, i) => { if (!g.wisps.has(w.id) && by(at.wisps[i], TOUCH.wisp)) { g.wisps.add(w.id); emit('wisp', { wisp: w, u: at.wisps[i][0], v: at.wisps[i][1] }); } });
    if (at.chest && by(at.chest, TOUCH.chest) && (room.mimic ? g.foes.some(f => f.state === 'chest') : !g.chests.has(room.id))) g.near = { type: 'chest', u: at.chest[0], v: at.chest[1] };
    at.folk.forEach((f, i) => { if (by(f, TOUCH.folk)) g.near = { type: 'folk', index: i, u: f[0], v: f[1] }; });
    for (const s of at.statues) if (by([s.u, s.v], TOUCH.statue)) g.near = { type: 'statue', statue: s, u: s.u, v: s.v };
    if (g.core && by([g.core.u, g.core.v], TOUCH.core) && !g.won) { g.won = true; hero.mode = 'cheer'; hero.t = 0; emit('win'); }

    const door = (hero.running || hero.mode === 'roll') && leaving(at, hero.u, hero.v);
    if (!door) return;
    if (door.boss && left()) {
      const [a, b] = [-Math.sign(hero.u - at.spawn[0]) * (door.side === 'E' || door.side === 'W'), door.side === 'N' ? -1 : door.side === 'S' ? 1 : 0];
      slide(hero, a * 6 * STEP, b * 6 * STEP, open);
      if (g.time - lockedAt > 2.5) { lockedAt = g.time; emit('locked', { left: left() }); }
      return;
    }
    g.fade = { t: 0, to: door.to, from: room.id };
    emit('leave', { to: door.to });
  }

  /** One sixtieth of a second. `input`: x and y from -1 to 1, `swing` and `roll` true on the step they are pressed. */
  function step(input = NONE) {
    if (g.fade) {
      g.fade.t += STEP;
      if (g.fade.to && g.fade.t >= FADE) { enter(g.fade.to, g.fade.from); g.fade.to = null; }
      if (g.fade.t >= FADE * 2) g.fade = null;
      return;
    }
    g.time += g.won ? 0 : STEP;
    calm = Math.max(0, calm - STEP);
    if (g.won) { hero.t += STEP; hero.running = false; return; }
    control(input);
    for (const f of g.foes) { f.t += STEP; f.hurt = Math.max(0, f.hurt - STEP * 4); if (f.hits > 0) FOES[f.type].think(f, world); }
    for (const [i, f] of g.foes.entries()) for (const o of g.foes.slice(i + 1)) {            // monsters keep out of each other's way too
      if (f.hits <= 0 || o.hits <= 0 || f.above || o.above) continue;
      const d = Math.max(.01, far(f, o)), need = (f.r + o.r) * .95;
      if (d < need) { const k = Math.min(need - d, 3 * STEP) / 2, a = (f.u - o.u) / d * k, b = (f.v - o.v) / d * k; if (f.state !== 'chest') world.move(f, a, b); if (o.state !== 'chest') world.move(o, -a, -b); }
    }
    const gone = g.foes.filter(f => f.hits <= 0 && f.t > FOES[f.type].falls);
    if (gone.length) {
      g.foes = g.foes.filter(f => !gone.includes(f));
      for (const f of gone) { emit('gone', { foe: f }); if (f.type === 'boss') g.core = { u: f.u, v: f.v }; if (f.type === 'mimic') { if (hero.hearts < hero.max) hero.hearts++; else hero.extra = Math.min(2, hero.extra + 1); } }
    }
    apart();
    shotsAndMarks();
    touch();
  }

  const good = save && typeof save === 'object' && save.stamp === dungeon.stamp && rooms.get(save.room)?.kind !== 'boss' && rooms.has(save.room);
  if (good) { last = save; g.time = +save.time || 0; g.reverts = +save.reverts || 0; g.commits = +save.commits || 0; }
  restore(last);
  g.events.length = 0;
  return g;
}
