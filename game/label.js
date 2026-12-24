// Pixel lettering: a 3x5 font. Each glyph is five rows of three bits. M, N and W need more room to be readable.
const FONT = Object.fromEntries(('A25755 B65656 C34443 D65556 E74647 F74644 G34553 H55755 I72227 J11152 K55655 L44447 O25552 P65644 Q25563 R65655 S34216 T72222 '
  + 'U55557 V55522 X55255 Y55222 Z71247 075557 126227 261247 361216 455711 574616 634757 771222 875757 975716 '
  + '!22202 "55000 #57575 $36736 %51245 &25253 \'22000 (12221 )42224 *52500 +02720 ,00024 -00700 .00002 /11244 :02020 ;02024 <12421 =07070 >42124 ?61202 @25743 '
  + '[64446 \\44211 ]31113 ^25000 _00007 `42000 {32623 |22222 }62326 ~03600').split(' ').map(g => [g[0], [...g.slice(1)].map(Number)]));

const WIDE = { M: [17, 27, 21, 17, 17], N: [9, 13, 11, 9, 9], W: [17, 17, 21, 27, 17] }, WIDTH = { M: 5, N: 4, W: 5, ' ': 2 };

const plainOf = char => char.normalize('NFD')[0].toUpperCase();     // é becomes E
const widthOf = char => WIDTH[plainOf(char)] ?? 3;

export function glyph(char) {
  if (char === ' ') return [0, 0, 0, 0, 0];
  const plain = plainOf(char);
  return WIDE[plain] ?? FONT[plain] ?? FONT['?'];
}

export const textWidth = text => [...text].reduce((n, c) => n + widthOf(c) + 1, -1);

/** Shorten a name to fit a plate, keeping its file ending. */
export function fitLabel(text, max = 22) {
  if (text.length <= max) return text;
  const dot = text.lastIndexOf('.'), end = dot > 0 && text.length - dot <= 6 ? text.slice(dot) : '';
  return `${text.slice(0, max - end.length - 2)}..${end}`.slice(0, max);
}

/** `k` draws every pixel of the letters k times as big. */
export function drawText(ctx, text, x, y, color, k = 1) {
  ctx.fillStyle = color;
  for (const ch of text) {
    const w = widthOf(ch);
    glyph(ch).forEach((row, j) => { for (let i = 0; i < w; i++) if (row >> (w - 1 - i) & 1) ctx.fillRect(x + i * k, y + j * k, k, k); });
    x += (w + 1) * k;
  }
}

/** Where a wooden name plate goes: centred on x, kept inside the picture. `bar` from 0 to 1 adds a health bar. */
export function plate(text, x, y, { bar, red, title, fixed, of } = {}, [width, height] = [480, 270]) {
  const w = Math.max(textWidth(text) + 8, bar === undefined ? 0 : 46), h = bar === undefined ? 11 : 15;
  return { text, bar, red, title, fixed, of, w, h, x: Math.max(2, Math.min(width - w - 2, Math.round(x - w / 2))), y: Math.max(2, Math.min(height - h - 2, Math.round(y))) };
}

const touch = (a, b) => a.x < b.x + b.w + 1 && b.x < a.x + a.w + 1 && a.y < b.y + b.h + 1 && b.y < a.y + a.h + 1;

/** Move plates apart: fixed ones stay, the others step up, or down when there is no room above. */
export function spread(plates) {
  const done = plates.filter(p => p.fixed);
  for (const p of plates.filter(q => !q.fixed).sort((a, b) => b.y - a.y || a.x - b.x)) {
    const start = p.y;
    let hit, way = -1;
    for (let tries = 0; tries < 40 && (hit = done.find(d => touch(p, d))); tries++) {
      p.y = way < 0 ? hit.y - p.h - 1 : hit.y + hit.h + 1;
      if (p.y < 2) { p.y = start; way = 1; }
    }
    done.push(p);
  }
  return plates;
}

/** `red` marks danger, `title` the room you are in. */
export function drawPlate(ctx, { text, x: l, y: t, w, h, bar, red, title }) {
  const box = (c, a, b, p, q) => { ctx.fillStyle = c; ctx.fillRect(l + a, t + b, p, q); };
  box('#1c1215', 1, 0, w - 2, h); box('#1c1215', 0, 1, w, h - 2);
  box(red ? '#6c1824' : '#512e27', 1, 1, w - 2, h - 2);
  box(red ? '#9f2528' : '#724430', 1, 1, w - 2, 1);
  drawText(ctx, text, l + Math.round((w - textWidth(text)) / 2), t + 3, title ? '#f4d05f' : '#f3e5bf');
  if (bar !== undefined) {
    box('#1c1215', 4, 10, w - 8, 3);
    box('#f0385a', 4, 10, Math.round((w - 8) * bar), 2);
    box('#ff7f7c', 4, 10, Math.round((w - 8) * bar), 1);
  }
}
