// Poses characters. Positions snap to whole pixels, so nothing shimmers.
import * as THREE from '../three/three.module.js';
import { BEETLE, BOSS, CENTIPEDE, HERO, MIMIC } from './rules.js';
import { FOES } from './foes.js';
import { faceTo } from './aim.js';
import { GROUP } from './pieces.js';
import { place, UP } from './render.js';

const M = () => new THREE.Matrix4(), { sin, max, min, abs, PI } = Math, clamp = (x, a = 0, b = 1) => max(a, min(b, x));
const DRAWN = { hero: 1.4, bug: 1.42, wisp: 1.05 };          // the size each shadow was drawn for; the others are drawn for size 1

/**
 * Place an actor and turn its parts. `turns` maps a part to [x, y, z] angles around its own joint.
 * lift: pixels up the screen; high: units off the ground; tilt: front down; roll: over on its side; spin: a somersault
 */
function pose(view, actor, { u, v, face = 0, scale = 1, lift = 0, high = 0, tilt = 0, roll = 0, spin = 0, flat = 1 }, turns = {}) {
  const { px, sinE, cosE, camUp } = view, at = place(Math.round(u / px) * px, Math.round(v * sinE / px) * px / sinE);
  const base = M().makeTranslation(at.clone().addScaledVector(UP, .05 + Math.round(high * cosE / px) * px / cosE).addScaledVector(camUp, Math.round(lift) * px)).multiply(M().makeRotationZ(face * PI / 180));
  if (tilt) base.multiply(M().makeRotationX(tilt));
  if (roll) base.multiply(M().makeRotationY(roll));
  base.multiply(M().makeScale(scale * (2 - flat), scale * (2 - flat), scale * flat));
  if (spin) base.multiply(M().makeTranslation(0, 0, .75)).multiply(M().makeRotationX(spin)).multiply(M().makeTranslation(0, 0, -.75));
  for (const [name, m] of Object.entries(actor.parts)) {
    m.matrix.copy(base);
    if (turns[name]) m.matrix.multiply(M().makeTranslation(m.pivot)).multiply(M().makeRotationFromEuler(new THREE.Euler(...turns[name], 'ZXY'))).multiply(M().makeTranslation(m.pivot.clone().negate()));
    m.matrixWorldNeedsUpdate = true;
  }
  if (!actor.blob) return;
  const k = scale / (DRAWN[actor.name] ?? 1) * (1 - min(.45, high * .09));
  actor.blob.matrix.makeTranslation(at).multiply(M().makeScale(k, k, 1));
  actor.blob.matrixWorldNeedsUpdate = true;
}

const sixLegs = (t, rate, size, s = 0) => Object.fromEntries([0, 1].flatMap(k => [0, 1, 2].map(i => [`leg${'LR'[k]}${i}`, [0, 0, sin(t * rate + s + (i + k) % 2 * PI) * size]])));
const jaws = a => ({ jawL: [0, 0, -a], jawR: [0, 0, a] });

// ---------------------------------------------------------------- the hero
export function poseHero(view, actor, hero, t) {
  const w = sin(hero.phase), run = hero.running ? 1 : 0, breath = sin(t * 3.2), { mode } = hero, k = hero.t;
  const sw = mode === 'swing' ? k : -1, dir = hero.side ? 1 : -1, cut = sw < 0 ? 0 : sw < .07 ? -sw / .07 : sw < .17 ? -1 + 2.2 * (sw - .07) / .10 : 1.2 * (1 - (sw - .17) / .17);
  const body = { ...hero, scale: 1.4, lift: run ? abs(w) * 1.6 : breath > .3 && mode === 'walk' ? 1 : 0 };
  let arm = [sw < 0 ? .06 * breath - .25 * w * run : -.35, 0, cut * dir * 1.35], shield = [0, 0, .05 * breath], legs = w * .85 * run, lean = sw >= .06 ? .16 : run ? .1 : 0;
  if (mode === 'roll') { body.spin = clamp(k / HERO.roll) * 2 * PI; body.scale = 1.3; body.lift = 2; legs = 1.1; arm = [.6, 0, 0]; }
  if (mode === 'knock') { body.tilt = -.35; arm = [-.9, 0, -.5]; shield = [-.4, 0, .5]; }
  if (mode === 'fall') { const d = clamp(k / .4); body.tilt = -1.5 * d * d; body.high = .25 * d; arm = [-1.2 * d, 0, -.8 * d]; }
  if (mode === 'cheer') { const j = abs(sin(k * 5)); body.high = .55 * j; body.face = 20; arm = [-2.9, 0, .15 * sin(k * 5)]; legs = .3 * j; }
  actor.show(!(hero.safe > 0 && mode !== 'fall' && mode !== 'roll' && hero.blink && Math.floor(hero.safe * 14) % 2));
  pose(view, actor, body, { legL: [legs, 0, 0], legR: [-legs, 0, 0], arm, shield, cape: [.05 + .5 * run + .07 * sin(t * 6) + lean + (mode === 'roll' ? .6 : 0), 0, .04 * sin(t * 4)], head: [-lean * .6 - .02 * breath, 0, 0] });
}

// ---------------------------------------------------------------- monsters. Each has make(view) → actors, and pose(view, actors, foe, t)
/** Tipping over at the end, then gone in a puff. */
const fallen = (f, time) => ({ roll: PI * clamp(f.t / .22), high: .9 * f.scale * clamp(f.t / .22), lift: 0, scale: f.scale * (f.t > time - .12 ? .6 : 1) });

const beetle = {
  make: view => [view.actor('bug', GROUP.monster)],
  pose(view, [actor], f, t) {
    const s = f.phase, warn = f.state === 'warn' ? clamp(f.t / (BEETLE.warn * .7)) : 0, go = f.state === 'go', down = f.state === 'down';
    const jaw = warn ? .2 + .75 * warn : go ? -.1 : f.state === 'rest' ? .35 + .1 * sin(t * 14) : .15 + .28 * max(0, sin(t * 2.2 + s));
    actor.flash(f.hurt > .7);
    pose(view, actor, { ...f, lift: down ? 0 : sin(t * (f.moving ? 12 : 2.4) + s) > 0 ? 1 : 0, tilt: warn ? -.2 * warn : go ? .12 : 0, face: f.face + (warn > .9 ? 3 * sin(f.t * 70) : 0), ...(down ? fallen(f, .7) : {}) },
      { ...sixLegs(t, down ? 22 : f.moving || go ? 15 : 2.4, down ? .4 : f.moving || go ? .28 : .06, s), head: [-.12 * f.hurt + .05 * sin(t * 1.7 + s), 0, .1 * sin(t * 1.1 + s)], ...jaws(jaw) });
  },
};

const centipede = {
  make: (view, f) => [view.actor('pede', GROUP.monster), view.actor('tail', GROUP.monster), ...Array.from({ length: max(0, f.max - 2) }, () => view.actor('link', GROUP.monster))],
  pose(view, [head, tail, ...links], f, t) {
    const body = FOES.centipede.body({ ...f, hits: max(1, f.hits) }), warn = f.state === 'warn' ? clamp(f.t / (CENTIPEDE.warn * .7)) : 0, go = f.state === 'go', down = f.state === 'down', busy = f.moving || go;
    for (const a of [head, tail, ...links]) a.flash(f.hurt > .7);
    pose(view, head, { u: f.u, v: f.v, face: f.face + (warn > .9 ? 4 * sin(f.t * 70) : 0), scale: f.scale, high: .55 * warn, tilt: -.45 * warn + (go ? .1 : 0), lift: sin(t * (busy ? 13 : 2.6) + f.phase) > .2 ? 1 : 0, ...(down ? fallen(f, .6) : {}) }, jaws(warn ? .9 * warn : go ? -.15 : .2 + .2 * max(0, sin(t * 3 + f.phase))));
    let left = links.length;
    links.forEach((a, i) => a.show(i + 2 < body.length));
    tail.show(body.length > 1);
    body.slice(1).forEach((b, i) => {
      const last = i === body.length - 2, before = body[i], wave = sin(t * (busy ? 14 : 3) - i * 1.1 + f.phase);
      if (!last && left-- <= 0) return;
      pose(view, last ? tail : links[i], { u: b.u, v: b.v, face: faceTo(before.u - b.u, before.v - b.v), scale: f.scale * (1 - .018 * i), high: .22 * warn * max(0, 1 - i * .5), lift: wave > .3 ? 1 : 0 }, { legL: [0, 0, wave * (busy ? .5 : .12)], legR: [0, 0, wave * (busy ? .5 : .12)] });
    });
  },
};

const mimic = {
  make: view => [view.actor('coffer', GROUP.monster), view.actor('mimic', GROUP.monster)],
  pose(view, [chest, beast], f, t) {
    const asleep = f.state === 'chest', blink = asleep && f.t % MIMIC.blink > MIMIC.blink - .3;
    chest.show(asleep && !blink);
    beast.show(!asleep || blink);
    if (asleep) return pose(view, blink ? beast : chest, f, blink ? { lid: [-.22, 0, 0], tongue: [.5, 0, 0] } : {});
    const warn = f.state === 'warn' ? clamp(f.t / MIMIC.warn) : 0, air = f.state === 'go' || f.state === 'hop', down = f.state === 'down', chew = max(0, sin(t * 7));
    beast.flash(f.hurt > .7);
    pose(view, beast, { ...f, high: f.high, flat: warn ? 1 - .28 * warn : f.state === 'rest' && f.t < .15 ? .75 : air ? 1.12 : 1, ...(down ? fallen(f, .7) : {}) },
      { lid: [-(warn ? .3 + .9 * warn : air ? 1.1 : .35 + .35 * chew), 0, 0], tongue: [air ? -.4 : .25 * chew, 0, .2 * sin(t * 5)], footL: [air ? .8 : 0, 0, 0], footR: [air ? .8 : 0, 0, 0] });
  },
};

const boss = {
  make: view => [view.actor('boss', GROUP.monster)],
  pose(view, [actor], f, t) {
    const { state, kind } = f, warn = state === 'warn' ? clamp(f.t / .55) : 0, go = state === 'go', w = f.wings, down = state === 'down', roar = state === 'roar' ? sin(PI * clamp(f.t / BOSS.roar)) : 0;
    const jaw = state === 'sleep' ? 0 : roar ? 1.1 * roar : warn ? (kind === 'slam' ? .2 : .9 * warn) : go && kind === 'spit' ? .9 : go ? -.1 : state === 'open' ? .5 + .2 * sin(t * 12) : .15 + .25 * max(0, sin(t * 2));
    const tilt = roar ? -.24 * roar : warn && kind === 'charge' ? -.16 * warn : warn && kind === 'spit' ? -.22 * warn : go && kind === 'charge' ? .1 : state === 'open' ? .06 : 0;
    const legs = f.moving ? (kind === 'charge' && go ? 24 : 11) : down ? 20 : 2;
    actor.flash(f.hurt > .72 || down && f.t > 1.4 && Math.floor(f.t * 10) % 2 === 0);
    pose(view, actor, { ...f, tilt, high: f.high, flat: warn && kind === 'slam' ? 1 - .22 * warn : state === 'open' && !f.stunned && f.t < .15 && kind === 'slam' ? .8 : 1, lift: state === 'sleep' ? (sin(t * 1.6) > 0 ? 1 : 0) : f.moving && sin(t * 14) > 0 ? 1 : 0, face: f.face + (roar > .3 || warn > .9 && kind !== 'slam' ? 1.6 * sin(f.t * 80) : 0),
      ...(down ? { roll: PI * clamp((f.t - .5) / .3), high: 1.9 * clamp((f.t - .5) / .3) } : {}) },
    { ...sixLegs(t, legs, down ? .35 : f.moving ? .3 : .04), wingL: [.45 * w, 0, .85 * w + .05 * w * sin(t * 30)], wingR: [.45 * w, 0, -.85 * w - .05 * w * sin(t * 30)], head: [state === 'sleep' ? .18 : -.1 * f.hurt - .12 * roar, 0, state === 'stalk' ? .08 * sin(t * 1.5) : 0], ...jaws(jaw) });
  },
};

export const CAST = { beetle, centipede, mimic, boss };

// ---------------------------------------------------------------- everyone else
export function poseWisp(view, actor, w, hero, t, i) {
  const close = Math.hypot(hero.u - w[0], hero.v - w[1]) < 2.4;
  pose(view, actor, { u: w[0], v: w[1], face: clamp(faceTo(hero.u - w[0], hero.v - w[1]), 27, 63), scale: 1.05, lift: max(0, (close ? 6 : 3) * sin(t * (close ? 9 : 3.2) + i * 2)) });
}
export function poseFolk(view, actor, [u, v], hero, t, i) {
  const close = Math.hypot(hero.u - u, hero.v - v) < 4, face = close ? faceTo(hero.u - u, hero.v - v) : 30 + 40 * sin(t * .4 + i * 2);
  pose(view, actor, { u, v, face: clamp(((face + 180) % 360 + 360) % 360 - 180, -60, 120), scale: 1.25, lift: sin(t * 2.6 + i) > .2 ? 1 : 0 }, { arm: close ? [-2.3, 0, .35 * sin(t * 9)] : [.05 * sin(t * 2.6 + i), 0, 0] });
}
/** `open` is how long ago it was opened, or null. */
export function poseChest(view, actor, [u, v], open) { pose(view, actor, { u, v, face: 12, scale: 1.5 }, { lid: [open === null ? 0 : -1.9 * clamp(open / .2), 0, 0] }); }
export function poseOrb(view, actor, s, t) { pose(view, actor, { u: s.u, v: s.v, face: t * 300, scale: 1.3, high: .55 + .1 * sin(t * 9 + s.u) }); }
export function poseCore(view, actor, c, t) { pose(view, actor, { u: c.u, v: c.v, scale: 1.3, high: .6, lift: 2 + 2.4 * sin(t * 1.8) }); }
