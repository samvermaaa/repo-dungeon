// How the monsters behave. Every attack goes: warn (you can see it coming), go, rest (your turn).
import { ahead, faceTo, far, turnBetween } from './aim.js';
import { BEETLE, BOSS, CENTIPEDE, MIMIC, STEP } from './rules.js';

const base = (m, more) => ({ ...m, max: m.hits, state: 'idle', t: 0, hurt: 0, wait: 0, home: [m.u, m.v], face: m.face ?? 0, moving: false, ...more });
const set = (f, state) => { f.state = state; f.t = 0; };
const towards = (f, to) => { const d = Math.max(.01, far(f, to)); return [(to.u - f.u) / d, (to.v - f.v) / d, d]; };
const stroll = (f, w, to, speed) => { const [a, b, d] = towards(f, to); f.moving = d > .2; f.face = w.turnTowards(f.face, faceTo(a, b), 260 * STEP); return d > .2 && w.move(f, a * speed * STEP, b * speed * STEP); };

// ---------------------------------------------------------------- beetle: comes close, opens its jaws, snaps forward
const beetle = {
  falls: .7,
  make: (m, i = 0) => base(m, { r: 1.05 * m.scale + .3, phase: i * 2.1, wait: .3 + i * .25 }),
  body: f => [{ u: f.u, v: f.v, r: f.r }],
  hurt(f, w, at) {
    if (f.state === 'idle' || f.state === 'home') set(f, 'chase');
    if (f.state === 'warn' && f.max <= 4) { set(f, 'chase'); f.wait = .5; }                 // small ones lose their nerve
    const [a, b] = towards(w.hero, f), k = .9 / (1 + f.scale);
    w.move(f, a * k, b * k);
  },
  think(f, w) {
    const { hero } = w, d = far(f, hero), near = f.r + BEETLE.near, home = { u: f.home[0], v: f.home[1] };
    f.wait = Math.max(0, f.wait - STEP);
    f.moving = false;
    if (f.state === 'idle' && d < BEETLE.notice && w.awake()) { set(f, 'chase'); w.emit('notice', { foe: f }); }
    else if (f.state === 'chase') {
      if (far(f, home) > BEETLE.leash || !w.awake()) return set(f, 'home');
      if (d > near) stroll(f, w, hero, BEETLE.walk + .7 * (1 - f.size)); else f.face = w.turnTowards(f.face, faceTo(hero.u - f.u, hero.v - f.v), 300 * STEP);
      if (d < near + .5 && f.wait <= 0 && Math.abs(turnBetween(f.face, faceTo(hero.u - f.u, hero.v - f.v))) < 40 && w.mayAttack(f)) { set(f, 'warn'); w.emit('warn', { foe: f }); }
    } else if (f.state === 'warn') {
      if (f.t < BEETLE.warn - .22) f.face = w.turnTowards(f.face, faceTo(hero.u - f.u, hero.v - f.v), 120 * STEP);
      if (f.t > BEETLE.warn) { f.way = ahead(f.face); set(f, 'go'); w.emit('lunge', { foe: f }); }
    } else if (f.state === 'go') {
      w.move(f, f.way[0] * BEETLE.lungeSpeed * STEP, f.way[1] * BEETLE.lungeSpeed * STEP);
      const [a, b, gap] = towards(f, hero);
      if (gap < f.r + .75 && a * f.way[0] + b * f.way[1] > .2) w.wound(f);
      if (f.t > BEETLE.lunge) set(f, 'rest');
    } else if (f.state === 'rest') { if (f.t > BEETLE.rest) { set(f, 'chase'); f.wait = w.between(BEETLE.wait); } }
    else if (f.state === 'home') { if (!stroll(f, w, home, BEETLE.walk) || far(f, home) < .4 || f.t > 6) set(f, 'idle'); }
  },
};

// ---------------------------------------------------------------- centipede: winds around you, rears up, shoots forward. Every hit cuts a piece off
const centipede = {
  falls: .6,
  make: (m, i = 0) => { const f = base(m, { r: .8, scale: CENTIPEDE.scale, phase: i * 1.7, wait: .8 + i * .3, way: m.face ?? 0 }), [a, b] = ahead(f.way); f.trail = Array.from({ length: 160 }, (_, k) => [m.u - a * k * .1, m.v - b * k * .1]); return f; },
  /** Lie down where there is space for the whole body. */
  settle(f, free) {
    const first = f.way, long = f.hits * CENTIPEDE.gap * f.scale * 10;
    let best = -1;
    for (const bend of [0, .9, -.9, 1.8, -1.8]) for (const turn of [0, 25, -25, 50, -50, 75, -75, 100, -100, 130, -130, 160]) {       // straight if possible, else curled up
      const trail = [[f.u, f.v]];
      let ok = 0;
      for (let k = 1; k < f.trail.length; k++) { const [a, b] = ahead(first + turn + bend * k), [u, v] = trail[k - 1]; trail.push([u - a * .1, v - b * .1]); if (ok === k - 1 && free(u - a * .1, v - b * .1)) ok = k; }
      if (Math.min(ok, long) > best) { best = Math.min(ok, long); f.face = f.way = first + turn; f.trail = trail; }
      if (ok >= long) return;
    }
  },
  /** Where each piece is, head first: how far back along the way it came. */
  body(f) {
    const out = [{ u: f.u, v: f.v, r: .8 }], gap = CENTIPEDE.gap * f.scale;
    let gone = 0, next = gap, [x, y] = [f.u, f.v];
    for (const [u, v] of f.trail) {
      gone += Math.hypot(u - x, v - y);
      [x, y] = [u, v];
      if (gone >= next) { out.push({ u, v, r: .7 }); next += gap; if (out.length >= f.hits) break; }
    }
    return out;
  },
  hurt(f, w) { if (f.state === 'idle') set(f, 'chase'); f.wait = Math.min(f.wait, .6); },
  think(f, w) {
    const { hero } = w, d = far(f, hero), aim = faceTo(hero.u - f.u, hero.v - f.v);
    f.wait = Math.max(0, f.wait - STEP);
    f.moving = false;
    const go = speed => {
      const [a, b] = ahead(f.way), ok = w.move(f, a * speed * STEP, b * speed * STEP, .55);
      if (!ok) f.way += 200 * STEP * (f.phase % 2 > 1 ? 1 : -1);                             // turn along the wall
      const [u, v] = f.trail[0] ?? [99, 99];
      if (Math.hypot(u - f.u, v - f.v) > .1) { f.trail.unshift([f.u, f.v]); if (f.trail.length > 200) f.trail.pop(); }
      f.moving = true;
      return ok;
    };
    if (f.state === 'idle') { if (d < CENTIPEDE.notice && w.awake()) { set(f, 'chase'); w.emit('notice', { foe: f }); } }
    else if (f.state === 'chase') {
      if (!w.awake()) return;
      const side = d < 2.6 ? 80 : 32 * Math.sin(f.t * 3.4 + f.phase);                        // close by, it circles
      f.way = w.turnTowards(f.way, aim + side, CENTIPEDE.turn * STEP);
      f.face = f.way;
      go(CENTIPEDE.walk + 1.4 * (1 - f.hits / f.max));       // shorter means faster
      if (d < CENTIPEDE.near && d > 1.6 && f.wait <= 0 && w.mayAttack(f)) { set(f, 'warn'); w.emit('warn', { foe: f }); }
    } else if (f.state === 'warn') {
      if (f.t < CENTIPEDE.warn - .2) f.face = f.way = w.turnTowards(f.way, aim, 420 * STEP);
      if (f.t > CENTIPEDE.warn) { set(f, 'go'); w.emit('lunge', { foe: f }); }
    } else if (f.state === 'go') {
      const ok = go(CENTIPEDE.dashSpeed);
      if (far(f, hero) < 1.25) w.wound(f);
      if (!ok || f.t > CENTIPEDE.dash) set(f, 'rest');
    } else if (f.state === 'rest' && f.t > CENTIPEDE.rest) { set(f, 'chase'); f.wait = w.between(CENTIPEDE.wait); }
  },
};

// ---------------------------------------------------------------- mimic: a chest that blinks now and then. Open it and it hops after you
const mimic = {
  falls: .7,
  make: m => base(m, { r: 1.0, scale: MIMIC.scale, state: 'chest', lines: 5, size: .5, phase: 0, face: 12, high: 0 }),
  body: f => [{ u: f.u, v: f.v, r: f.r }],
  wake(f, w) {
    const [u, v] = w.at.chest;
    w.at.solids = w.at.solids.filter(([x, y]) => x !== u || y !== v);
    set(f, 'rest');
    f.t = MIMIC.rest - .7;                                   // it needs a moment, and so do you
    f.awake = true;
  },
  think(f, w) {
    const { hero } = w, [a, b, d] = towards(f, hero);
    f.wait = Math.max(0, f.wait - STEP);
    f.high = 0;
    if (f.state === 'chest') return;
    if (f.state !== 'go' && f.state !== 'hop') f.face = w.turnTowards(f.face, faceTo(a, b), 360 * STEP);
    if (f.state === 'rest') { if (f.t > MIMIC.rest) { set(f, 'chase'); f.wait = w.between(MIMIC.wait); } }
    else if (f.state === 'chase') {
      if (f.wait > 0 || !w.awake()) return;
      if (d < MIMIC.near && w.mayAttack(f) && (d < 3.4 || f.hops > 1)) { f.hops = 0; set(f, 'warn'); w.emit('warn', { foe: f }); return; }
      f.hops = (f.hops ?? 0) + 1;
      f.way = [a, b];
      set(f, 'hop');
    } else if (f.state === 'hop') {
      f.high = Math.sin(Math.PI * Math.min(1, f.t / MIMIC.hopTime)) * .8;
      w.move(f, f.way[0] * MIMIC.hop / MIMIC.hopTime * STEP, f.way[1] * MIMIC.hop / MIMIC.hopTime * STEP);
      if (f.t > MIMIC.hopTime) { set(f, 'chase'); f.wait = .16; }
    } else if (f.state === 'warn') {
      if (f.t > MIMIC.warn) {
        f.from = [f.u, f.v];
        f.to = [f.u + a * Math.min(d, MIMIC.near), f.v + b * Math.min(d, MIMIC.near)];
        w.marks.push({ type: 'disc', by: f, u: f.to[0], v: f.to[1], r: MIMIC.land, t: 0, life: MIMIC.leap });
        set(f, 'go');
        w.emit('leap', { foe: f });
      }
    } else if (f.state === 'go') {
      const k = Math.min(1, f.t / MIMIC.leap);
      f.high = Math.sin(Math.PI * k) * 2.6;
      const u = f.from[0] + (f.to[0] - f.from[0]) * k, v = f.from[1] + (f.to[1] - f.from[1]) * k;
      w.move(f, u - f.u, v - f.v, .5);
      f.above = k > .1 && k < .9;
      if (k < 1) return;
      f.above = false;
      if (far(f, hero) < MIMIC.land) w.wound(f);
      set(f, 'rest');
      w.emit('thud', { foe: f });
    }
  },
};

// ---------------------------------------------------------------- the boss: three attacks, named after its three longest functions
const KINDS = ['charge', 'spit', 'slam'];
const boss = {
  falls: BOSS.fall,
  make: m => base(m, { r: BOSS.body, scale: BOSS.scale, state: 'sleep', phase: 0, next: [], wings: 0, high: 0, taken: 0 }),
  body: f => { const [a, b] = ahead(f.face); return [{ u: f.u, v: f.v, r: f.r }, { u: f.u + a * 2.2, v: f.v + b * 2.2, r: 1.25 }]; },        // its head sticks out
  hurt(f, w) {
    if (f.state === 'sleep') { set(f, 'roar'); w.emit('roar', { foe: f }); }
    if (f.state === 'open' && ++f.taken >= BOSS.shakes) { set(f, 'stalk'); f.wait = .5; w.emit('shake', { foe: f }); }
    if (f.hits === 8 || f.hits === 4) w.emit('rage', { foe: f });
  },
  think(f, w) {
    const { hero } = w, [a, b, d] = towards(f, hero), aim = faceTo(a, b), rage = f.hits > 8 ? 0 : f.hits > 4 ? 1 : 2, quick = 1 - .12 * rage;
    const [cu, cv, ru, rv] = BOSS.floor, onFloor = (u, v, k = 1) => Math.hypot((u - cu) / ru, (v - cv) / rv) < k;
    f.wait = Math.max(0, f.wait - STEP);
    f.moving = false;
    f.high = 0;
    f.wings += ((f.state === 'open' ? 1 : f.state === 'roar' ? .6 : 0) - f.wings) * Math.min(1, STEP * 9);
    if (f.state === 'sleep') { if (w.awake() && (d < 9 || f.t > 1.4)) { set(f, 'roar'); w.emit('roar', { foe: f }); } return; }
    if (f.state === 'roar') { f.face = w.turnTowards(f.face, aim, 200 * STEP); if (f.t > BOSS.roar) { set(f, 'stalk'); f.wait = .3; } return; }
    if (f.state === 'stalk') {
      f.face = w.turnTowards(f.face, aim, 170 * STEP);
      if (d > f.r + 1.2) { const s = BOSS.walk * STEP / quick; if (onFloor(f.u + a * s, f.v + b * s)) { f.u += a * s; f.v += b * s; } f.moving = true; }
      if (f.wait > 0 || !w.awake()) return;
      if (!f.next.length) { f.next = [0, 1, 2].sort(() => w.rnd() - .5); if (f.next[0] === f.move) f.next.reverse(); }
      f.move = f.next.shift();
      f.kind = KINDS[f.move];
      f.shots = 0;
      set(f, 'warn');
      if (f.kind === 'charge') f.mark = f.way = null;
      w.emit('warn', { foe: f, name: f.moves[f.move]?.name ?? null, kind: f.kind });
      return;
    }
    if (f.state === 'open') { if (f.t > (f.stunned ? BOSS.stun : BOSS.open) * quick) { set(f, 'stalk'); f.wait = w.between(BOSS.wait) * quick; } return; }
    const open = stunned => { f.stunned = stunned; f.taken = 0; f.mark = null; set(f, 'open'); w.emit('open', { foe: f, stunned }); };

    if (f.kind === 'charge') {
      const c = BOSS.charge;
      if (f.state === 'warn') {
        if (!f.mark) { f.mark = { type: 'lane', by: f, u: f.u, v: f.v, w: c.width, t: 0, life: 9 }; w.marks.push(f.mark); }
        if (f.t < (c.warn - c.lock) * quick) f.face = w.turnTowards(f.face, aim, 320 * STEP);
        const [x, y] = ahead(f.face);
        let L = 2;
        while (L < 24 && onFloor(f.u + x * L, f.v + y * L, 1.04)) L += .5;
        Object.assign(f.mark, { du: x, dv: y, len: L + f.r * .8 });
        if (f.t > c.warn * quick) { f.way = [x, y]; f.runs = L; f.mark.t = 9 - .35; set(f, 'go'); w.emit('charge', { foe: f }); }
      } else {
        const s = c.speed * STEP;
        f.moving = true;
        f.u += f.way[0] * s; f.v += f.way[1] * s; f.runs -= s;
        if (far(f, hero) < f.r + .45) w.wound(f);
        if (f.runs <= 0 || !onFloor(f.u, f.v, 1.06) && f.t > .15) open(true);
      }
    } else if (f.kind === 'spit') {
      const s = BOSS.spit, volleys = 1 + rage;
      f.face = w.turnTowards(f.face, aim, 150 * STEP);
      if (f.state === 'warn') { if (f.t > s.warn * quick) { set(f, 'go'); f.shots = 0; } return; }
      if (f.shots < volleys && f.t > f.shots * .55) {
        const n = 5 + rage, wide = rage === 2 && f.shots === 1 ? 360 : 78;
        for (let i = 0; i < (wide === 360 ? 12 : n); i++) {
          const [x, y] = ahead(f.face + (wide === 360 ? i * 30 : (i / (n - 1) - .5) * wide + (f.shots % 2 ? 9 : 0)));
          w.shots.push({ u: f.u + x * (f.r + .3), v: f.v + y * (f.r + .3), du: x * s.speed, dv: y * s.speed, r: s.orb, t: 0, life: s.life });
        }
        f.shots++;
        w.emit('spit', { foe: f });
      }
      if (f.t > volleys * .55 + .15) open(false);
    } else {
      const s = BOSS.slam;
      if (f.state === 'warn') { if (f.t > s.warn * quick) { f.from = [f.u, f.v]; f.mark = { type: 'disc', by: f, u: hero.u, v: hero.v, r: s.land, t: 0, life: s.air + .05 }; w.marks.push(f.mark); set(f, 'go'); w.emit('leap', { foe: f }); } return; }
      const k = Math.min(1, f.t / s.air);
      if (f.t < s.air - s.lock) { const m = f.mark, [x, y, gap] = towards(m, hero), go = Math.min(gap, 7 * STEP); if (onFloor(m.u + x * go, m.v + y * go)) { m.u += x * go; m.v += y * go; } }
      f.u = f.from[0] + (f.mark.u - f.from[0]) * k;
      f.v = f.from[1] + (f.mark.v - f.from[1]) * k;
      f.high = Math.sin(Math.PI * k) * 5.5;
      f.above = k > .08 && k < .94;
      if (k < 1) return;
      f.above = false;
      if (far(f, hero) < s.land) w.wound(f);
      w.marks.push({ type: 'ring', by: f, u: f.u, v: f.v, t: 0, r: 0, speed: s.ring * (1 + .12 * rage), far: s.far, thick: s.thick });
      w.emit('slam', { foe: f });
      open(false);
    }
  },
};

export const FOES = { beetle, centipede, mimic, boss };
