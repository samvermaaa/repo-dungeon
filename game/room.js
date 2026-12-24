// Fills a hand-composed layout from one room of the dungeon. Pure and seeded: same room and seed, same result.
import { fieldAt, mirrorField, onBridge } from './field.js';
import { LAIRS, LAYOUTS, SOLIDS, VILLAGES } from './layouts.js';
import { GROUP } from './pieces.js';
import { random } from './seed.js';

export const EDGE = { u: 14.4, near: -13.6, far: 9.5 };
export const HERO = .38;                                     // how much room the hero needs
const MOODS = ['summer', 'deep', 'autumn'];
const FLIP = { N: 'N', S: 'S', E: 'W', W: 'E' };
const S2 = Math.SQRT1_2, KINDS = { forest: LAYOUTS, village: VILLAGES, boss: LAIRS };
const STONE = Object.fromEntries(['shell', 'error', 'bone', 'petal', 'dark', 'red', 'gold'].map(r => [r, 'stone']));
const CARVED = ['body', 'head', 'jawL', 'jawR', 'legL0', 'legL1', 'legL2', 'legR0', 'legR1', 'legR2'].map(p => `bug.${p}`);
const CHEST = 1.05;                                          // how much room a chest takes

/** Is there space to stand here? `need` is how much room the body takes. */
export function canStand({ field, solids }, u, v, need = HERO) {
  if (Math.abs(u) > EDGE.u || v < EDGE.near || v > EDGE.far) return false;
  if (fieldAt(field, u, v).water < .15 && !onBridge(field, u, v)) return false;
  return solids.every(([x, y, r]) => Math.hypot(u - x, v - y) > r + need);
}

/** The door the hero is walking out of, if any. */
export const leaving = (room, u, v) => room.doors.find(d => (d.side === 'E' ? u > d.u - .5 && Math.abs(v - d.v) < 1.9 : d.side === 'W' ? u < d.u + .5 && Math.abs(v - d.v) < 1.9
  : d.side === 'N' ? v > d.v - .35 && Math.abs(u - d.u) < 1.35 : v < d.v + .6 && Math.abs(u - d.u) < 2.2));

export function arrangeRoom(room, seed, options = {}) {
  const kind = room.kind ?? 'forest', all = KINDS[kind], rnd = random(seed), names = Object.keys(all);
  const any = list => list[Math.floor(rnd() * list.length)], span = (a, b) => a + (b - a) * rnd();
  const layoutName = options.layout ?? names[Math.floor(rnd() * names.length)], layout = all[layoutName];
  const mirror = options.mirror ?? rnd() < .5, mood = options.mood ?? (kind === 'boss' ? 'dusk' : any(MOODS)), folk = room.ruined ? [] : layout.folk ?? [];
  // Work in the layout's own directions; everything is flipped at the end if the room is mirrored.
  const own = side => (mirror ? FLIP[side] : side), ways = new Map(room.doors.map(d => [own(d.side), d]));
  if (options.entrance && !ways.has(own(options.entrance))) ways.set(own(options.entrance), { side: options.entrance, to: null });

  const field = {
    clearings: layout.clearings, pools: layout.pools, streams: layout.streams, bridges: layout.bridges,
    paths: [...(layout.always ?? []), ...[...ways.keys()].map(s => ({ points: layout.doors[s].path, r: layout.doors[s].r }))],
  };
  const placements = [], solids = [];
  const put = (piece, u, v, o = {}) => {
    const p = { piece, u, v, group: GROUP.scene, ...o }, k = p.scale ?? 1, a = (p.turn ?? 0) * Math.PI / 180;
    placements.push(p);
    for (const [x, y, r] of (o.soft ? [] : SOLIDS[piece] ?? [])) {
      let X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a);
      if (p.mirror) [X, Y] = [-Y, -X];
      solids.push([u + (X + Y) * S2 * k, v + (Y - X) * S2 * k, r * k]);
    }
  };
  const gold = mood === 'autumn', leafy = chance => (rnd() < chance ? { leaf: 'autumn', fern: 'autumn' } : undefined);
  const tint = (chance = gold ? .6 : mood === 'summer' ? .06 : 0) => ({ swap: leafy(chance) });
  const clear = (u, v, gap = 0) => { const f = fieldAt(field, u, v); return f.path > gap && f.water > gap * .5 + .2; };
  // nothing tall may stand in front of the chest, the shrine or a wisp
  const inFront = (u, v) => [layout.shrine, layout.chest].filter(Boolean).some(([x, y]) => Math.abs(u - x) < 2.9 && v < y + 1.4 && v > y - 4.4) || layout.wisps.some(([x, y]) => Math.abs(u - x) < 2.5 && v < y && v > y - 3.4);
  const spots = [layout.shrine, layout.chest, layout.spawn, ...layout.wisps, ...layout.monsters, ...(layout.folk ?? []), ...Object.values(layout.far ?? {})].filter(Boolean), statueSpots = layout.statues ?? layout.monsters.slice(room.monsters.length).reverse();
  const kept = (u, v) => (layout.keep ?? []).some(([x, y, a, b]) => Math.hypot((u - x) / a, (v - y) / b) < 1);
  const roomy = (u, v, r) => solids.every(([x, y, q]) => Math.hypot(u - x, v - y) > q + r) && spots.every(([x, y]) => Math.hypot(u - x, v - y) > r + 1);

  // ---- the composed pieces
  for (const i of layout.items) {
    if (i.when && !ways.has(i.when) || i.unless && ways.has(i.unless)) continue;
    if (room.ruined && /^(house|flag|lantern)/.test(i.piece)) {                             // nobody has lived here for a while
      if (i.piece !== 'lantern') put(i.piece === 'flag' ? 'pillar_broken' : 'house_ruin', ...i.at, { mirror: i.mirror });
      continue;
    }
    const turn = i.turn ?? (/^(rock|pot)/.test(i.piece) ? Math.floor(rnd() * 8) * 45 : 0), tree = i.piece.startsWith('tree_mid');
    put(i.piece, ...i.at, { turn, mirror: i.mirror, scale: i.scale, shade: tree ? span(-.06, .02) : 0, ...(tree ? tint(gold ? .75 : mood === 'summer' ? .12 : 0) : {}) });
  }
  if (layout.shrine) put('shrine', ...layout.shrine, { turn: 8 });
  if (layout.chest) solids.push([...layout.chest, CHEST]);   // the chest itself moves, so it is drawn with the characters
  const statues = (room.statues ?? []).slice(0, statueSpots.length).map((s, i) => ({ ...s, u: statueSpots[i][0], v: statueSpots[i][1] }));
  for (const { u, v } of statues) { put('plinth', u, v, { scale: .9 }); for (const piece of CARVED) put(piece, u, v, { z: .56, scale: 1.1, turn: 18, swap: STONE }); }
  for (const [u, v] of layout.slabs) put(any(['slab_a', 'slab_b', 'slab_c']), u, v, { turn: span(-12, 12) });
  if (layout.paving) {                                       // an old floor: rows of slabs along the walls, many missing
    const [cu, cv, ru, rv] = layout.paving;
    for (let x = -9; x < 9; x += 1.52) for (let y = -9; y < 9; y += 1.1) {
      const X = x + (Math.round(y / 1.1) % 2 ? .7 : 0), u = cu + (X + y) * S2, v = cv + (y - X) * S2, d = Math.hypot((u - cu) / ru, (v - cv) / rv);
      if (d < 1 && rnd() > .22 + .62 * d) put(any(['slab_a', 'slab_a', 'slab_b', 'slab_c']), u, v, { turn: span(-4, 4), shade: span(-.12, .02), z: -.05 });
    }
  }

  // ---- ways out
  const doors = [];
  for (const [side, way] of ways) {
    const d = layout.doors[side], boss = way.to === 'boss', [u, v] = d.at;
    const red = boss ? { swap: { lamp: 'error', mint: 'error' } } : {};
    if (d.arch) put('arch', ...d.arch, red);
    else {
      const [a, b] = side === 'S' ? [[u - 2.5, v + 1.9], [u + 2.4, v + 1.5]] : [[u + (side === 'E' ? -1.3 : 1.3), v + 2.0], [u + (side === 'E' ? -.8 : .8), v - 2.2]];
      put('lantern', ...a, red);
      if (side === 'S') put('lantern', ...b, red); else put('signpost', ...b, { mirror: side === 'E' });
    }
    if (way.to !== null) doors.push({ side: way.side, u, v, to: way.to, boss, sign: d.arch ? [d.arch[0], d.arch[1], 6.1] : [u, v + (side === 'S' ? 1.4 : 2.0), side === 'S' ? .6 : 2.9] });
  }

  // ---- the forest around it: dark and dense at the back, thinning towards the clearing
  for (const [u, v, k] of [[-15, 15, 'a'], [-10.5, 16, 'b'], [-2.2, 16, 'a'], [3.4, 16.4, 'b'], [13.5, 14, 'a'], [17.4, 11, 'b'], [-18, 10, 'a'], [8.6, 16, 'b']]) put(`tree_far_${k}`, u + span(-.8, .8), v, { mirror: rnd() < .5 });
  for (let i = 0; i < 24; i++) put(any(['bush_l_a', 'bush_l_b']), -18 + i * 1.55 + span(-.4, .4), 13.6 + span(-.6, .8), { scale: span(.85, 1.25), shade: -.24, mirror: rnd() < .5, ...tint(gold ? .3 : 0) });
  const wild = (n, box, gap, r, make) => {                   // try n random spots, keep the ones with space
    for (let i = 0; i < n; i++) { const u = span(box[0], box[1]), v = span(box[2], box[3]); if (clear(u, v, gap) && roomy(u, v, r) && !inFront(u, v) && !kept(u, v)) make(u, v); }
  };
  const bush = (sizes, lo, hi, shade, chance) => (u, v) => put(`bush_${any(sizes)}_${any(['a', 'b'])}`, u, v, { scale: span(lo, hi), shade: shade + span(-.05, .05), mirror: rnd() < .5, ...tint(chance) });
  wild(60, [-17, 17, 9.4, 12.6], 1.4, .7, bush(['l', 'm'], .85, 1.15, -.11, gold ? .6 : 0));
  for (const s of [-1, 1]) wild(46, s < 0 ? [-17, -12.6, -12, 10] : [12.6, 17, -12, 10], 1.9, .8, bush(['l', 'l', 'm'], .8, 1.1, -.04));
  wild(26, [-12.5, 12.5, -12, 9], 3.0, 1.1, bush(['m', 's', 's'], .8, 1.1, .01));

  // ---- undergrowth grows in patches, never on the path
  const patch = Array.from({ length: 9 }, () => [span(-13, 13), span(-11, 8), span(1.6, 3.4)]);
  const inPatch = (u, v) => patch.some(([x, y, r]) => Math.hypot(u - x, (v - y) * .8) < r);
  const small = (piece, u, v, o) => put(piece, u, v, { mirror: rnd() < .5, soft: true, ...o });
  for (let i = 0; i < 520; i++) {
    const u = span(-16.5, 16.5), v = span(-13.5, 11);
    if (!clear(u, v, .7)) continue;
    const { path } = fieldAt(field, u, v), lush = inPatch(u, v);
    if (path < 2.2 ? rnd() < .16 : lush || rnd() < .22) small(any(path < 2.2 ? ['tuft_c', 'tuft_d'] : ['tuft_a', 'tuft_b', 'tuft_c']), u, v, { shade: span(-.1, .12), swap: rnd() < .3 ? { grass: 'fern' } : undefined });
  }
  for (let i = 0; i < 130; i++) { const [x, y, r] = any(patch), u = x + span(-r, r), v = y + span(-r, r); if (clear(u, v, 1.7) && roomy(u, v, .2)) small(any(['fern_a', 'fern_b']), u, v, { shade: span(-.05, .08), swap: gold && rnd() < .4 ? { fern: 'autumn' } : undefined }); }
  for (let k = 0; k < 5; k++) { const u = span(-12, 12), v = span(-11, 7); for (let i = 0; i < 4; i++) { const x = u + span(-1.1, 1.1), y = v + span(-1, 1); if (clear(x, y, .9) && roomy(x, y, .1)) small(any(['flower_a', 'flower_b', 'flower_c']), x, y); } }
  for (let i = 0; i < (gold ? 22 : 7); i++) small('fallen_leaves', span(-13, 12), span(-11, 7));

  // ---- a dark frame at the front, open where the path comes in
  const mouth = ways.has('S') ? layout.doors.S.at[0] : 99;
  for (let u = -17; u < 18; u += 1.9) {
    const x = u + span(-.4, .4), side = Math.abs(x) / 17, v = -15.2 + 2.6 * side * side + span(-.3, .3);
    if (Math.abs(x - mouth) < 3.4 || (rnd() < .3 && side < .5)) continue;
    put(any(['bush_l_a', 'bush_l_b', 'bush_m_a']), x, v, { group: GROUP.front, shade: -.40 + span(-.04, .05), scale: span(.85, 1.2), mirror: rnd() < .5, soft: true });
    if (rnd() < .5) put('fern_a', x + span(-1, 1), v + .9, { group: GROUP.front, z: .9, scale: 1.35, shade: -.28, swap: { fern: 'leaf' }, soft: true });
    if (side > .3 && rnd() < .7) for (const d of [-.8, .7]) put(any(['fern_a', 'fern_b']), x + d + span(-.3, .3), v + 2.1 + span(-.3, .4), { group: GROUP.front, scale: span(1.1, 1.5), shade: span(-.12, .02), swap: gold && rnd() < .5 ? { fern: 'autumn' } : undefined, soft: true });
  }
  for (const f of layout.frame) put(f, 0, 0, { group: GROUP.front, mirror: /low|green|vines/.test(f), swap: !gold && mood === 'deep' ? { autumn: 'fern' } : undefined });

  // ---- who lives here
  const enter = options.from && doors.find(d => d.to === options.from), far = layout.far?.[own(enter?.side ?? room.doors[0]?.side ?? 'S')];
  const beasts = [...room.monsters].sort((a, b) => b.size - a.size).map((m, i) => { const [u, v] = far ?? layout.monsters[i]; return { ...m, u, v, scale: m.type === 'boss' ? 2.3 : .55 + 1.1 * m.size, face: span(-8, 22) }; });
  const spawnAt = enter ? inside(enter) : layout.spawn;
  function inside(d) { const s = own(d.side); return s === 'N' ? [d.u, d.v - 1.2] : s === 'S' ? [d.u, d.v + 3] : [d.u + (s === 'E' ? -1.6 : 1.6), d.v]; }

  const out = { layoutName, layout, mood, mirror, field, placements, solids, doors, monsters: beasts, spawn: spawnAt, shrine: layout.shrine, chest: layout.chest, wisps: layout.wisps, folk, statues };
  if (!mirror) return out;
  const flip = at => at && [-at[0], ...at.slice(1)];
  return { ...out, field: mirrorField(field), solids: solids.map(flip), spawn: flip(out.spawn), shrine: flip(out.shrine), chest: flip(out.chest), wisps: out.wisps.map(flip), folk: folk.map(flip), statues: statues.map(s => ({ ...s, u: -s.u })),
    placements: placements.map(p => ({ ...p, u: -p.u, mirror: p.piece === 'flag' ? p.mirror : !p.mirror })),        // a mirrored tick would not be a tick
    monsters: beasts.map(m => ({ ...m, u: -m.u, face: 90 - m.face })),
    doors: doors.map(d => ({ ...d, u: -d.u, sign: flip(d.sign) })) };
}
