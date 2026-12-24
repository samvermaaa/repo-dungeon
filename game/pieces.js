// The art library: opens the packed file and bakes placed pieces into one mesh. No browser code, so Node can test it.

/** Vertex layout of a baked mesh: position x3, normal x3, ramp, shade, group, flag. */
export const STRIDE = 10;
export const GROUP = { ground: 0, scene: 1, hero: 2, monster: 3, wisp: 4, front: 7, core: 8 };

export const openLibrary = (meta, buffer) => ({ meta, i16: new Int16Array(buffer), i8: new Int8Array(buffer), u8: new Uint8Array(buffer) });

/**
 * Placement: { piece, u, v, z?, turn? (degrees), mirror?, scale?, shade?, swap? ({ from: to } ramps), group }
 * u runs right on screen, v runs away from the viewer.
 */
export function bake(lib, placements) {
  const { meta, i16, i8, u8 } = lib;
  let total = 0;
  for (const p of placements) {
    if (!meta.pieces[p.piece]) throw new Error(`The art library has no piece called "${p.piece}"`);
    total += meta.pieces[p.piece].count;
  }
  const out = new Float32Array(total * STRIDE);
  let o = 0;
  for (const { piece, u, v, z = 0, turn = 0, mirror = false, scale = 1, shade = 0, swap, group } of placements) {
    const { start, count } = meta.pieces[piece], k = scale / meta.scale, a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const x0 = (u - v) / Math.SQRT2, y0 = (u + v) / Math.SQRT2;
    const ramps = swap ? meta.ramps.map((name, i) => (swap[name] ? meta.ramps.indexOf(swap[name]) : i)) : null;
    for (let i = 0; i < count; i++) {
      // a mirrored triangle is written in reverse order, so it still faces outwards
      const j = start + (mirror ? i - i % 3 + [0, 2, 1][i % 3] : i), h = j * 6, b = j * 12;
      const px = i16[h] * k, py = i16[h + 1] * k, nx = i8[b + 6] / 127, ny = i8[b + 7] / 127;
      const x = px * c - py * s, y = px * s + py * c, mx = nx * c - ny * s, my = nx * s + ny * c;
      out[o] = x0 + (mirror ? -y : x);
      out[o + 1] = y0 + (mirror ? -x : y);
      out[o + 2] = z + i16[h + 2] * k;
      out[o + 3] = mirror ? -my : mx;
      out[o + 4] = mirror ? -mx : my;
      out[o + 5] = i8[b + 8] / 127;
      out[o + 6] = ramps ? ramps[u8[b + 9]] : u8[b + 9];
      out[o + 7] = i8[b + 10] / 100 + shade;
      out[o + 8] = group;
      out[o + 9] = u8[b + 11];
      o += STRIDE;
    }
  }
  return out;
}
