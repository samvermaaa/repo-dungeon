// A pretend player for the tests. It presses the same keys a person would: eight directions, swing and roll.
import { canStand } from '../game/room.js';
import { hash, random } from '../game/seed.js';

const Q = .5, key = (a, b) => (a + 64) * 128 + b + 64, floors = new WeakMap();        // each room's free floor is worked out once

/** Steps from everywhere to the target, so the robot can walk downhill. */
function flood(at, [tu, tv], near) {
  if (!floors.has(at.solids)) floors.set(at.solids, new Map());
  const dist = new Map(), todo = [], open = floors.get(at.solids);
  const ok = (a, b) => { const k = key(a, b); if (!open.has(k)) open.set(k, canStand(at, a * Q, b * Q)); return open.get(k); };
  for (let a = Math.floor((tu - near) / Q); a <= (tu + near) / Q; a++) for (let b = Math.floor((tv - near) / Q); b <= (tv + near) / Q; b++) if (Math.hypot(a * Q - tu, b * Q - tv) <= near && ok(a, b)) { dist.set(key(a, b), 0); todo.push([a, b]); }
  for (const [a, b] of todo) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    if (dist.has(key(a + x, b + y)) || !ok(a + x, b + y) || x && y && !(ok(a + x, b) && ok(a, b + y))) continue;
    dist.set(key(a + x, b + y), dist.get(key(a, b)) + 1);
    todo.push([a + x, b + y]);
  }
  return dist;
}

/**
 * @param {number} dodges how often it sees an attack coming, from 0 to 1
 * @param {number} slow seconds before it reacts
 */
export function createRobot(g, { dodges = .7, slow = .3, seed = 1 } = {}) {
  const rnd = random(hash(`robot/${seed}`)), judged = new WeakMap();
  let plan = null, tick = 0, press = 0, was = [0, 0], still = 0, shrug = null;
  const sees = thing => { if (!judged.has(thing)) judged.set(thing, rnd() < dodges); return judged.get(thing); };

  function goal() {
    const { hero, at, room } = g, away = p => Math.hypot(p[0] - hero.u, p[1] - hero.v);
    const alive = g.foes.filter(f => f.hits > 0 && f.state !== 'chest');
    if (g.core) return { to: [g.core.u, g.core.v], near: .8 };
    if (alive.length) { const f = alive.sort((a, b) => away([a.u, a.v]) - away([b.u, b.v]))[0]; return { foe: f, to: [f.u, f.v], near: f.r + 1.1 }; }
    if (room.kind === 'boss') return { to: [hero.u, hero.v], near: 1 };                      // wait for the core to appear
    if (at.shrine && hero.hearts < hero.max) return { to: at.shrine, near: 1.9 };
    const w = room.wisps.findIndex(x => !g.wisps.has(x.id));
    if (w >= 0) return { to: at.wisps[w], near: .8 };
    if (at.chest && (room.mimic ? !g.beaten.has(room.mimic.id) : !g.chests.has(room.id))) return { to: at.chest, near: 1.9, hit: true };
    const done = r => r.id !== room.id && (r.kind === 'boss' ? !!g.left() : g.seen.has(r.id) && r.monsters.every(m => g.beaten.has(m.id)));
    const from = new Map([[room.id, null]]), queue = [room];
    let boss = null;
    for (const r of queue) for (const { to } of r.doors) {
      if (from.has(to)) continue;
      const next = g.dungeon.rooms.find(x => x.id === to);
      from.set(to, r.id);
      queue.push(next);
      if (next.kind === 'boss') { boss = next; continue; }
      if (!done(next)) return through(next.id);
    }
    return through(boss.id);
    function through(id) { while (from.get(id) !== room.id) id = from.get(id); const d = at.doors.find(x => x.to === id); return { to: [d.u, d.v], near: .3, door: d }; }
  }

  function danger() {
    const { hero } = g;
    for (const f of g.foes) {
      const d = Math.hypot(f.u - hero.u, f.v - hero.v);
      if (f.hits > 0 && f.state === 'warn' && f.kind !== 'spit' && f.kind !== 'slam' && f.type !== 'mimic' && f.t > slow && d < (f.type === 'beetle' ? f.r + 3.4 : f.type === 'boss' ? 24 : 7) && sees(f.mark ?? f.home)) return { from: f, side: true };
    }
    for (const m of g.marks) {
      const d = Math.hypot(m.u - hero.u, m.v - hero.v);
      if (m.type === 'disc' && d < m.r + .5 && m.t > m.life - .4 && sees(m)) return { from: m };
      if (m.type === 'ring' && d - m.r < 1.5 && d - m.r > 0 && sees(m)) return { from: m, into: true };
    }
    for (const s of g.shots) if (Math.hypot(s.u - hero.u, s.v - hero.v) < 1.9 && sees(s)) return { from: s, side: true };
    return null;
  }

  return () => {
    const { hero } = g, eight = (a, b) => { const k = Math.round(Math.atan2(b, a) / (Math.PI / 4)) * Math.PI / 4; return { x: Math.round(Math.cos(k)), y: Math.round(Math.sin(k)) }; };
    if (g.fade || g.won) return { x: 0, y: 0 };
    tick++;
    press = Math.max(0, press - 1);
    for (const f of g.foes) if (f.state === 'rest' || f.state === 'open') judged.delete(f.home);
    const risk = hero.mode !== 'roll' && hero.rest <= 0 && danger();
    if (risk) {
      const a = hero.u - risk.from.u, b = hero.v - risk.from.v, turns = risk.into ? [[-a, -b]] : risk.side ? [[-b, a], [b, -a], [a, b]] : [[a, b], [-b, a], [b, -a]];
      const free = turns.map(([x, y]) => { const e = eight(x, y), k = Math.hypot(e.x, e.y) || 1; let n = 0; while (n < 4 && canStand(g.at, hero.u + e.x / k * n, hero.v + e.y / k * n)) n += .5; return { ...e, n }; }).sort((p, q) => q.n - p.n)[0];
      return { x: free.x, y: free.y, roll: true };
    }
    const walked = Math.hypot(hero.u - was[0], hero.v - was[1]) > .01;                      // stuck on a corner: do what people do, wiggle
    was = [hero.u, hero.v];
    still = walked || hero.mode !== 'walk' ? 0 : still + 1;
    if (still > 40) { still = 0; shrug = { ...eight(rnd() - .5, rnd() - .5), left: 14 }; }
    if (shrug && shrug.left-- > 0) return { x: shrug.x, y: shrug.y };
    if (!plan || tick % 12 === 0 || plan.room !== g.room) { const want = goal(); plan = { ...want, room: g.room, map: flood(g.at, want.to, want.near) }; }
    const d = Math.hypot(plan.to[0] - hero.u, plan.to[1] - hero.v);
    if (plan.foe) { plan.to = [plan.foe.u, plan.foe.v]; if (d < plan.foe.r + 1.8 || plan.foe.type === 'centipede' && d < 5 && g.foes.length) { if (!press) { press = 14 + Math.floor(rnd() * 10); return { x: 0, y: 0, swing: true }; } if (d < plan.foe.r + 1.6) return { x: 0, y: 0 }; } }
    if (plan.hit && d < 2.4) { if (!press) { press = 30; return { x: 0, y: 0, swing: true }; } return { x: 0, y: 0 }; }
    if (plan.door && d < 1.2) return { N: { x: 0, y: 1 }, S: { x: 0, y: -1 }, E: { x: 1, y: 0 }, W: { x: -1, y: 0 } }[plan.door.side];
    const a = Math.round(hero.u / Q), b = Math.round(hero.v / Q);
    const clear = (u, v) => [.25, .5, .75, 1].every(k => canStand(g.at, hero.u + (u - hero.u) * k, hero.v + (v - hero.v) * k));
    let best = null;
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) { const s = plan.map.get(key(a + x, b + y)); if (s !== undefined && (x || y) && (!best || s < best.s) && clear((a + x) * Q, (b + y) * Q)) best = { s, u: (a + x) * Q, v: (b + y) * Q }; }
    if (!best) return eight(rnd() - .5, rnd() - .5);
    return eight(best.u - hero.u, best.v - hero.v);
  };
}

/** Play until the end, or until `limit` seconds of game time are over. */
export function playThrough(g, robot, limit = 3600) {
  const seen = {}, note = e => { seen[e.type] = (seen[e.type] ?? 0) + 1; };
  let steps = 0;
  while (!g.won && steps < limit * 60) { g.step(robot()); g.events.splice(0).forEach(note); steps++; }
  return { won: g.won, minutes: steps / 3600, reverts: g.reverts, seen };
}
