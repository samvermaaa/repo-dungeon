// Sword arcs, warning marks on the ground, sparks and dust, as triangles in the same format as the art. No browser code.
import { ahead } from './aim.js';
import { BEETLE, HERO } from './rules.js';
import { STRIDE } from './pieces.js';

const MAX = 18000, S2 = Math.SQRT1_2, TAU = Math.PI * 2, DITHER = 3;

export function createEffects({ ramps, elev }, px) {
  const out = new Float32Array(MAX * STRIDE), id = Object.fromEntries(ramps.map((r, i) => [r, i])), bits = [];
  let n = 0;
  const point = (u, v, z, ramp, shade, flag) => {
    if (n >= MAX) return;
    out.set([(u - v) * S2, (u + v) * S2, z, 0, 0, 1, id[ramp], shade, 1, flag], n++ * STRIDE);
  };
  const quad = (a, b, c, d, ramp, shade = 0, flag = 0) => { for (const p of [a, b, c, a, c, d]) point(...p, ramp, shade, flag); };

  // ---- shapes on the ground
  function band(u, v, from, to, ramp, flag = 0, z = .07) {
    if (to <= from) return;
    for (let i = 0, N = 40; i < N; i++) {
      const a = i / N * TAU, b = (i + 1) / N * TAU, at = (k, r) => [u + Math.cos(k) * r, v + Math.sin(k) * r, z];
      quad(at(a, from), at(a, to), at(b, to), at(b, from), ramp, 0, flag);
    }
  }
  function lane({ u, v, du, dv, len, w }, k, ramp) {
    if (!len) return;
    const at = (x, y) => [u + du * x - dv * y, v + dv * x + du * y, .07], box = (a, b, c, d, flag) => quad(at(a, c), at(b, c), at(b, d), at(a, d), ramp, 0, flag);
    box(0, len, w - .16, w, 0); box(0, len, -w, .16 - w, 0); box(len - .2, len, -w, w, 0);
    box(0, len * k, -w, w, DITHER);
    for (let x = 1.4; x < len - 1; x += 2.6) for (const s of [-1, 1]) quad(at(x, 0), at(x + .45, 0), at(x - .35, s * w * .55), at(x - .8, s * w * .55), ramp, 0, 0);        // arrows
  }

  /** The bright sickle behind the blade. `k` runs from 0 to 1 over the cut. */
  function sickle(hero, k) {
    const side = hero.side ? 1 : -1, face = hero.face, N = 12, from = Math.max(0, k * 1.9 - .9), to = Math.min(1, k * 2.4), size = HERO.reach + .75;
    const at = (x, r, lift) => { const a = side * (1.35 - 2.7 * x), [du, dv] = ahead(face + a * 180 / Math.PI); return [hero.u + du * r, hero.v + dv * r, 1.35 + lift * Math.cos(a) * side * .5]; };
    for (let i = 0; i < N; i++) {
      const a = from + (to - from) * i / N, b = from + (to - from) * (i + 1) / N, w = x => 1.05 * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - from) / Math.max(.01, to - from))) ** 1.6);
      quad(at(a, size - w(i / N * (to - from) + from), 1), at(a, size, 1), at(b, size, 1), at(b, size - w((i + 1) / N * (to - from) + from), 1), 'petal', .1);
    }
  }

  // ---- sparks: little squares, always whole pixels
  const c = Math.cos(elev), s = Math.sin(elev);
  function square(u, v, z, size, ramp, shade = 0) {
    const h = size * px / 2, at = (x, y) => [u + x, v + y * s, z + y * c];
    quad(at(-h, -h), at(h, -h), at(h, h), at(-h, h), ramp, shade);
  }
  /** Throw `count` sparks from a point. */
  function burst(u, v, z, count, look, { speed = 5, up = 4, life = .5, size = 3, fall = 14, wide = TAU, face = 0 } = {}) {
    for (let i = 0; i < count; i++) {
      const [x, y] = ahead(face + (i / count - .5 + (i % 3) * .11) * wide * 180 / Math.PI), k = speed * (.45 + .55 * ((i * 7) % 5) / 4);
      bits.push({ u, v, z, du: x * k, dv: y * k, dz: up * (.5 + .5 * ((i * 3) % 4) / 3), t: 0, life: life * (.7 + .3 * ((i * 5) % 3) / 2), size, fall, ramp: look[i % look.length] });
    }
    if (bits.length > 500) bits.splice(0, bits.length - 500);
  }

  return {
    out, burst,
    clear() { bits.length = 0; },
    tick(dt) {
      for (const b of bits) { b.t += dt; b.u += b.du * dt; b.v += b.dv * dt; b.dz -= b.fall * dt; b.z = Math.max(.1, b.z + b.dz * dt); if (b.z <= .1) { b.du *= .8; b.dv *= .8; } }
      for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t > bits[i].life) bits.splice(i, 1);
    },
    /** Write everything that is visible now; returns the number of points. */
    build(g, t) {
      n = 0;
      const { hero } = g;
      if (hero.mode === 'swing' && hero.t > .05 && hero.t < .28) sickle(hero, (hero.t - .05) / .23);
      for (const m of g.marks) {
        if (m.type === 'disc') { const k = Math.min(1, m.t / (m.life - .05)); band(m.u, m.v, m.r - .2, m.r, 'error'); band(m.u, m.v, 0, m.r * k, 'error', DITHER); }
        if (m.type === 'lane') lane(m, m.by.state === 'go' ? 1 : Math.min(1, m.by.t / .8), 'error');
        if (m.type === 'ring' && m.r > .8) { band(m.u, m.v, m.r - m.thick * .6, m.r + m.thick * .6, 'lamp', 0, .3); band(m.u, m.v, Math.max(0, m.r - 1.5), m.r, 'lamp', DITHER, .1); }
      }
      for (const f of g.foes) if (f.type === 'beetle' && f.state === 'warn' && f.t > BEETLE.warn - .22) {                    // where it is about to snap
        const [x, y] = ahead(f.face), reach = BEETLE.lunge * BEETLE.lungeSpeed;
        for (let i = 0; i < 3; i++) { const d = f.r + .3 + i * reach / 3, at = (a, b) => [f.u + x * (d + a) - y * b, f.v + y * (d + a) + x * b, .07]; for (const k of [-1, 1]) quad(at(.4, 0), at(.75, 0), at(.2, .6 * k), at(-.15, .6 * k), 'error'); }
      }
      for (const b of bits) square(b.u, b.v, b.z, Math.max(1, Math.round(b.size * (1 - .7 * b.t / b.life))), b.ramp);
      if (hero.extra && Math.floor(t * 12) % 5 === 0) square(hero.u + .6 * Math.sin(t * 5), hero.v, 2.6, 2, 'lamp');
      return n;
    },
  };
}
