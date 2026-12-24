// Connects the rules of play to the picture, the keys and the sounds.
import { CAST, poseChest, poseCore, poseFolk, poseHero, poseOrb, poseWisp } from './actors.js';
import { attack, createHud } from './hud.js';
import { showEnd } from './end.js';
import { createKeys } from './keys.js';
import { drawMap } from './map.js';
import { GROUP, openLibrary } from './pieces.js';
import { createGame } from './play.js';
import { createRenderer } from './render.js';
import { STEP } from './rules.js';
import { createSound } from './sound.js';
import { demoStore, serverStore } from './store.js';
import { BEATEN, cardFor, HINT, reverted, tips, wispCard } from './words.js';

const $ = id => document.getElementById(id), note = text => { if ($('note').textContent !== text) $('note').textContent = text; };
const get = async (url, as) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r[as](); };
const remember = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: it is only a preference */ } } };
const CLOAKS = [undefined, { leaf: 'blue' }, { leaf: 'red' }, { leaf: 'autumn' }], TONE = { hit: '#f4d05f', good: '#9bf8d8', bad: '#ff7f7c', plain: '#f3e5bf' };

async function main() {
  const [dungeon, progress, meta, bin] = await Promise.all([get('../dungeon.json', 'json'), get('../progress.json', 'json'), get('./assets/pieces.json', 'json'), get('./assets/pieces.bin', 'arrayBuffer')]);
  const store = progress.demo ? demoStore(dungeon.stamp, remember) : serverStore(dungeon.stamp, progress.save), saved = store.saved();
  const view = createRenderer($('view'), openLibrary(meta, bin)), ctx = $('tags').getContext('2d'), hud = createHud(ctx, view), sound = createSound({ on: remember.get('sound') !== 'off' }), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const { effects } = view, keys = createKeys(), g = createGame(dungeon, { save: saved }), advice = tips(dungeon);
  let zoom = 1;
  const fit = () => {
    zoom = Math.max(1, Math.floor(Math.min(innerWidth / view.W, innerHeight / view.H) * devicePixelRatio)) / devicePixelRatio;
    for (const c of [$('view'), $('tags')]) { c.style.width = `${view.W * zoom}px`; c.style.height = `${view.H * zoom}px`; }
  };
  addEventListener('resize', fit);
  fit();

  // ---- the cast of the room you are in
  const knight = view.actor('hero', GROUP.hero);
  let cast = new Map(), crowd = [], orbs = [], chest = null, core = null, opened = null;
  function build() {
    for (const list of cast.values()) list.forEach(a => a.remove());
    for (const c of crowd) c.actor.remove();
    for (const a of [...orbs, chest, core]) a?.remove();
    const { at, room } = g, seed = room.id.length * 37 + at.spawn[0] * 11;
    view.setRoom(at, [seed % 97, seed % 53]);
    cast = new Map(g.foes.map(f => [f, CAST[f.type].make(view, f)]));
    crowd = [
      ...room.wisps.slice(0, at.wisps.length).map((w, i) => ({ actor: view.actor('wisp', GROUP.wisp), here: () => !g.wisps.has(w.id), pose: (a, t) => poseWisp(view, a, at.wisps[i], g.hero, t, i) })),
      ...at.folk.map((spot, i) => ({ actor: view.actor('folk', GROUP.wisp, CLOAKS[i % CLOAKS.length]), here: () => true, pose: (a, t) => poseFolk(view, a, spot, g.hero, t, i) })),
    ];
    orbs = [];
    core = null;
    chest = at.chest && !g.foes.some(f => f.type === 'mimic') ? view.actor('coffer', GROUP.wisp) : null;
    opened = g.chests.has(room.id) || room.mimic ? 9 : null;
    effects.clear();
    hud.clear();
  }

  // ---- cards and hints
  let cardLeft = 0;
  function card(c, seconds = 7) {
    const line = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };       // names from the project are only ever text
    $('card').replaceChildren(line('h2', '', c.title), line('p', '', c.text), ...(c.where ? [line('p', 'where', c.where)] : []), ...(c.more ? [line('p', 'more', c.more)] : []));
    cardLeft = seconds;
  }
  const known = { walk: !!saved, swing: !!saved, roll: !!saved }, noKeys = matchMedia('(hover: none) and (pointer: coarse)').matches;
  let said = '', saidLeft = 0, warned = false;
  const say = (text, seconds = 3) => { said = text; saidLeft = seconds; };
  function hint() {
    if (saidLeft > 0) return said;
    if (g.core) return HINT.core;
    if (g.near?.type === 'chest') return HINT.chest;
    if (!known.walk) return noKeys ? HINT.touch : HINT.walk;
    if (!known.roll && warned) return HINT.roll;
    if (!known.swing && g.foes.some(f => f.state !== 'idle' && f.state !== 'chest')) return HINT.swing;
    return '';
  }

  // ---- what happened, as pictures and sounds
  let still = 0, shake = 0, finish = 0, scene = null;
  const jolt = (s, k) => { still = Math.max(still, s); if (!calm.matches) shake = Math.max(shake, k); };
  const save = async s => { try { await store.save(s); } catch { say('This commit could not be written to disk. You can go on playing, but keep this tab open.', 6); } };
  const dust = (f, n = 10, look = ['petal', 'lamp']) => effects.burst(f.u, f.v, .3, n, look, { speed: 5, up: 2, life: .45, size: 4 });
  const shellOf = f => (f.type === 'mimic' ? ['wood', 'gold'] : ['shell', 'error', 'petal']);
  const on = {
    room() { build(); },
    leave() { sound.play('door'); },
    swing() { known.swing = true; sound.play('swing'); },
    roll() { known.roll = true; sound.play('roll'); effects.burst(g.hero.u, g.hero.v, .2, 6, ['petal'], { speed: 3, up: 1.5, life: .3, size: 3 }); },
    notice() { sound.play('notice'); },
    warn({ foe, name, kind }) { warned = true; sound.play('warn'); if (foe.type === 'boss') hud.banner(attack(name, kind)); },
    lunge() { sound.play('lunge'); },
    leap() { sound.play('leap'); },
    charge({ foe }) { sound.play('charge'); dust(foe, 14); },
    spit() { sound.play('spit'); },
    thud({ foe }) { sound.play('thud'); dust(foe); jolt(0, 1); },
    slam({ foe }) { sound.play('slam'); dust(foe, 22); jolt(0, 3); },
    roar({ foe }) { sound.play('roar'); hud.banner(foe.file.split('/').at(-1), `${foe.lines} LINES${foe.changes ? `, ${foe.changes} COMMITS` : ''}`, 2.2); jolt(0, 2); },
    rage() { sound.play('rage'); jolt(0, 2); },
    open({ foe, stunned }) { sound.play(stunned ? 'thud' : 'open'); if (stunned) { dust(foe, 14); jolt(0, 2); } },
    shake() { sound.play('leap'); },
    hit({ foe, u, v, cut }) {
      const k = foe.type === 'boss' ? .55 : .7, x = g.hero.u + (u - g.hero.u) * k, y = g.hero.v + (v - g.hero.v) * k;
      sound.play('hit');
      hud.star(x, y, 1.3);
      hud.pop(foe.type === 'mimic' ? 'CLANK' : `-${cut} ${cut === 1 ? 'LINE' : 'LINES'}`, u, v, foe.type === 'boss' ? 3.4 : 1.8 * (foe.scale ?? 1) + .6, TONE.hit);
      effects.burst(x, y, 1.1, 8, shellOf(foe), { speed: 7, up: 5, life: .4, size: 3, wide: Math.PI, face: g.hero.face });
      jolt(foe.hits ? .05 : .11, foe.hits ? 1 : 2);
    },
    beaten({ foe }) {
      sound.play('beaten');
      hud.pop(BEATEN[foe.type], foe.u, foe.v, 2.6, TONE.good);
      if (foe.type === 'boss') { jolt(.25, 4); sound.play('roar'); } else card(cardFor(foe, dungeon));
      if (!foe.id.startsWith('mimic') && foe.type !== 'boss' && !g.left() && [...g.beaten].filter(id => !id.startsWith('mimic:')).length === dungeon.gate) say(HINT.open, 5);
    },
    gone({ foe }) { effects.burst(foe.u, foe.v, .8, foe.type === 'boss' ? 60 : 18, ['petal', 'mint', 'lamp'], { speed: foe.type === 'boss' ? 9 : 5, up: 5, life: .6, size: foe.type === 'boss' ? 6 : 4 }); if (foe.type === 'boss') { sound.play('slam'); jolt(0, 4); } if (foe.type === 'mimic') { sound.play('chest'); hud.pop('+1 HEART', foe.u, foe.v, 2, TONE.good); } },
    hurt() { sound.play('hurt'); effects.burst(g.hero.u, g.hero.v, 1.2, 8, ['error'], { speed: 5, up: 4, life: .4, size: 3 }); jolt(.09, 3); },
    fall() { sound.play('fall'); jolt(.2, 3); $('card').replaceChildren(); },
    revert(e) { sound.play('revert'); say(reverted(e), 4); },
    wake({ foe }) { sound.play('wake'); dust(foe, 12, ['wood', 'petal']); jolt(.08, 2); },
    chest({ extra, fixed }) {
      if (fixed) card({ title: 'Handled', text: 'An ignored error used to hide here. It is gone now, so this is a real chest.', where: fixed.file });
      opened = 0; sound.play('chest'); const [u, v] = g.at.chest; hud.pop(extra ? 'GOLDEN HEART' : '+1 HEART', u, v, 2.6, TONE.good); effects.burst(u, v, 1, 16, ['lamp', 'gold'], { speed: 3, up: 7, life: .7, size: 3 }); },
    wisp({ wisp, u, v }) { sound.play('wisp'); effects.burst(u, v, .8, 14, ['mint', 'petal'], { speed: 3, up: 6, life: .7, size: 3 }); card(wispCard(wisp), 9); },
    commit(e) { sound.play('commit'); const [u, v] = g.at.shrine; hud.pop(`COMMIT ${e.hash}`, u, v, 3.4, TONE.good); effects.burst(u, v, 1.4, 22, ['mint', 'petal'], { speed: 3.5, up: 6, life: .8, size: 3 }); save(e.save); },
    cut({ u, v }) { sound.play('cut'); effects.burst(u, v, 1, 6, ['error', 'petal'], { speed: 5, up: 3, life: .3 }); },
    locked({ left }) { sound.play('locked'); say(HINT.boss(left), 3); },
    win() { sound.play('win'); $('card').replaceChildren(); finish = 2.6; effects.burst(g.hero.u, g.hero.v, 2, 40, ['mint', 'lamp', 'petal'], { speed: 6, up: 9, life: 1.1, size: 4 }); },
  };
  function handle() { for (const e of g.events.splice(0)) on[e.type]?.(e); }

  // ---- one step of play, and one picture
  let clockNow = 0, talking = null, blinkOff = 0;
  function advance(input) {
    if (input.x || input.y) known.walk = true;
    g.step(input);
    g.hero.phase = g.hero.running ? (g.hero.phase ?? 0) + STEP * 15 : 0;
    g.hero.blink = g.hero.mode !== 'fall' && blinkOff > 0;
    if (g.events.some(e => e.type === 'hurt')) blinkOff = 1.25;
    blinkOff = Math.max(0, blinkOff - STEP);
    if (opened !== null) opened += STEP;
    if (finish > 0 && (finish -= STEP) <= 0) end();
    effects.tick(STEP);
    hud.tick(STEP);
    saidLeft = Math.max(0, saidLeft - STEP);
    if (cardLeft > 0 && (cardLeft -= STEP) <= 0) $('card').replaceChildren();
    const who = g.near?.type === 'folk' ? g.near.index : null;
    if (who !== talking) { talking = who; if (who !== null) sound.play('talk'); }
    handle();
  }
  /** Keep the moment the boss wakes up, for the result picture. */
  function keepScene() {
    const b = g.foes.find(f => f.type === 'boss');
    if (b && b.state === 'roar' && b.t > .45 && scene?.of !== b) scene = copyView(b);
  }
  function copyView(of) {
    const c = Object.assign(document.createElement('canvas'), { width: view.W, height: view.H, of });
    c.getContext('2d').drawImage($('view'), 0, 0);
    return c;
  }
  let over = false;
  function end() {
    if (over) return;
    over = true;
    const ready = store.won().then(() => true, () => false);                                 // the next run is made while you look at the list
    const again = async () => { if (await ready) location.reload(); else return 'The program has stopped. Start it again in the terminal to go on.'; };
    showEnd($('screen'), g, { scene: scene ?? copyView(null), demo: !!progress.demo, again });
  }
  function draw() {
    const t = Math.floor(clockNow * 12) / 12, { near } = g;                                   // things that sway and wave move twelve times a second, like hand-made animation
    poseHero(view, knight, g.hero, t);
    for (const [f, list] of cast) { if (g.foes.includes(f)) CAST[f.type].pose(view, list, f, t); else { list.forEach(a => a.remove()); cast.delete(f); } }
    for (const c of crowd) { const here = c.here(); c.actor.show(here); if (here) c.pose(c.actor, t); }
    if (chest) poseChest(view, chest, g.at.chest, opened);
    while (orbs.length < g.shots.length) orbs.push(view.actor('orb', GROUP.wisp));
    orbs.forEach((o, i) => { o.show(i < g.shots.length); if (g.shots[i]) poseOrb(view, o, g.shots[i], t); });
    if (g.core && !g.won) poseCore(view, core ??= view.actor('core', GROUP.wisp), g.core, t); else core?.show(false);
    view.draw(t, effects.build(g, clockNow));
    keepScene();
    if (map) drawMap(ctx, g, clockNow);
    else hud.draw(g, clockNow, { bubble: near?.type === 'folk' ? { text: advice[near.index % advice.length], at: [near.u, near.v, 2.9] } : null, statue: near?.type === 'statue' ? near.statue : null });
    note(map || $('screen').classList.contains('on') ? '' : hint());
    const s = shake > 0 ? Math.round(shake) * zoom : 0;
    $('stage').style.transform = s ? `translate(${Math.floor(clockNow * 30) % 2 ? s : -s}px, ${Math.floor(clockNow * 20) % 2 ? s : -s}px)` : '';
  }

  // ---- keys
  let map = false, paused = false;
  function pause(yes) {
    paused = yes;
    keys.clear();
    const s = $('screen');
    s.classList.toggle('on', yes);
    if (!yes) return s.replaceChildren();
    const p = document.createElement('p');
    p.style.cssText = 'text-align:center;white-space:pre-line';
    p.textContent = `Paused\n\nArrows or WASD   walk\nSpace   swing\nShift   roll\nM   map\nN   sound ${sound.on ? 'off' : 'on'}\n\nPress P to go on`;
    s.replaceChildren(p);
  }
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || over) return;
    sound.unlock();
    if (paused) { if (['KeyP', 'Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); pause(false); } else if (e.code === 'KeyN') { mute(); pause(true); } return; }
    if (e.code === 'KeyM' || e.code === 'Tab') { e.preventDefault(); if (!e.repeat) { map = !map; keys.clear(); } return; }
    if (map) { if (['Escape', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); map = false; } return; }
    if (e.code === 'KeyN') return mute();
    if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); return pause(true); }
    if (keys.press(e.code, e.repeat)) e.preventDefault();
  });
  function mute() { const now = sound.toggle(); remember.set('sound', now ? 'on' : 'off'); say(`Sound ${now ? 'on' : 'off'}`, 1.5); }
  addEventListener('pointerdown', () => sound.unlock());
  addEventListener('keyup', e => keys.release(e.code));
  addEventListener('blur', () => { keys.clear(); if (!g.won && !hold && !map) pause(true); });
  let hold = false, last = 0, debt = 0, raf = 0;             // `hold` is for tests: nobody presses "go on" there
  const loop = now => {
    const dt = Math.min(.1, (now - last) / 1000);
    last = now;
    if (!paused) {
      clockNow += dt;
      shake = Math.max(0, shake - dt * 14);
      if (still > 0) still -= dt; else if (!map) for (debt += dt; debt >= STEP; debt -= STEP) advance(keys.read());
    }
    draw();
    raf = requestAnimationFrame(loop);
  };
  build();
  raf = requestAnimationFrame(loop);
  window.game = {
    g, view, hud, draw, build, handle, sound, dungeon,
    /** For tests: stop the clock, then move it by hand. */
    hold() { hold = true; paused = false; pause(false); cancelAnimationFrame(raf); },
    run(seconds, input = { x: 0, y: 0 }) { for (let i = 0; i < seconds * 60; i++) { clockNow += STEP; advance(typeof input === 'function' ? input(i) : input); } draw(); },
    map(on) { map = on; draw(); },
  };
}

main().catch(e => { note(/^(127\.0\.0\.1|localhost)$/.test(location.hostname) ? 'The game could not start. Check that the terminal window is still open, then reload.' : 'The game could not start. It needs a browser with WebGL 2. Try reloading the page.'); throw e; });
