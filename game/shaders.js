// The pixel look, as GPU programs. Everything is drawn as "which colour ramp, how light" and only becomes a colour at the end.
export const W = 480, H = 270;                               // the picture is really this small
export const FIELD_SPAN = 44;                                // the path-and-water map covers this many units each way

export const vertex = /* glsl */`
  precision highp float;
  uniform mat4 modelMatrix, viewMatrix, projectionMatrix; uniform float time; uniform vec3 RT;
  in vec3 position, normal; in vec4 info;
  out vec3 wp, nrm; flat out vec4 inf;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.);
    if (info.w > 1.5 && info.w < 2.5) w.xyz += RT * .055 * sin(time * 1.7 + w.x * .8 + w.z * .9) * min(1., w.z * .6 + .3);
    wp = w.xyz; nrm = normalize(mat3(modelMatrix) * normal); inf = info;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const noise = /* glsl */`
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }
  float fbm(vec2 p) { return vn(p) * .55 + vn(p * 2.1 + 7.3) * .29 + vn(p * 4.3 + 3.1) * .16; }`;

/** Shapes and ground: writes ramp, shade, depth, and group * 4 + flag. */
export const surface = ramps => {
  const idx = n => ramps.indexOf(n) + '.';
  return /* glsl */`
  precision highp float;
  uniform vec3 sun, camPos, viewDir, RT, FW; uniform mat4 sunMat; uniform sampler2D shadowMap, fieldMap; uniform vec2 jitter; uniform float time;
  in vec3 wp, nrm; flat in vec4 inf; out vec4 o;
  ${noise}
  vec2 field(vec2 p) { return texture(fieldMap, p / ${FIELD_SPAN}. + .5).rg; }                 // x: path, y: water
  float pond(vec2 p) { return field(p).y + (fbm((p + jitter) * .55) - .5) * 1.8; }
  void main() {
    if (inf.w > 2.5 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) > .5) discard;       // see-through marks: every other pixel
    vec3 n = gl_FrontFacing || inf.w > .5 ? nrm : -nrm;
    float ramp = inf.x, group = inf.z, flag = inf.w, shade;
    vec4 s = sunMat * vec4(wp + n * .06 + sun * .05, 1.);
    float lit = step(s.z * .5 + .5 - .0012, texture(shadowMap, s.xy * .5 + .5).r);
    vec2 p = vec2(dot(wp, RT), dot(wp, FW));
    if (group < .5) {                                           // ground: painted patches, not lighting
      vec2 k = p + jitter;                                      // every room gets its own brush strokes
      float path = field(p).x + (fbm(k * .8) - .5) * 2.6;
      path -= (vn(vec2(k.x * 5.5 + floor(k.y * 1.3) * 3.7, floor(k.y * 1.3))) - .5) * .75;     // blades hang over the edge
      float w = pond(p), patchy = fbm(k * .42 + 9.), blades = fbm(vec2(k.x * 3.2, k.y * 1.7));
      if (w < 0.) {
        float bank = pond(p + vec2(0., .62));
        if (bank > 0.) { ramp = ${idx('dirt')}; shade = .16 + .22 * step(.5, vn(vec2(p.x * 3., 1.))); }
        else {
          ramp = ${idx('water')};
          float wave = fbm(vec2(p.x * .42 + floor(time * 4.) * .02, p.y * 1.35 + floor(time * 4.) * .03) + 3.);
          shade = .34 + .34 * smoothstep(.0, -3.2, w) * -1. + .30 * step(.60, wave) + .2 * step(.68, wave) + .3 * step(w, 0.) * step(-.16, w);
          if (bank > -.45) shade -= .2;
          shade += (lit - 1.) * .18;
        }
      } else if (path < 0.) {
        ramp = ${idx('dirt')};
        shade = .62 + .20 * step(.55, patchy) - .19 * step(.70, blades) + .18 * step(.86, vn(p * 4.)) - (path > -.24 ? .24 : 0.);
        shade -= (1. - lit) * .34;
      } else {
        ramp = ${idx('grass')};
        float clump = fbm(k * vec2(1.5, 1.9) + 2.);
        shade = .70 + .20 * step(.60, patchy) - .20 * step(patchy, .43) - .18 * step(.66, clump) * step(patchy, .60) - .16 * step(.74, blades);
        if (path < .22) shade -= .26;
        shade -= .05 * max(0., p.y - 7.);
        shade -= (1. - lit) * .36;
      }
    } else {
      float d = max(0., dot(n, sun));
      bool character = group > 1.5 && group < 7.5 && group != 7.;
      if (character) lit = 1.;
      shade = .20 + .72 * d * mix(.32, 1., lit) + .10 * max(0., n.z);
      if (character) shade = .10 + .74 * smoothstep(-.45, .95, dot(n, sun)) + .06 * max(0., dot(n, -viewDir));
      if (flag > .5) shade = .28 + .62 * smoothstep(-.35, 1., dot(n, sun)) * mix(.45, 1., lit);
      vec2 q = vec2(dot(wp, RT), wp.z * 1.2 + dot(wp, FW));
      if (ramp == ${idx('stone')}) {
        shade += (fbm(q * 2.3) - .5) * .42;
        if (n.z > .55 && fbm(q * .9 + 4.) > .50 && group < 1.5) { ramp = ${idx('grass')}; shade = shade * .75 + .08; }
      }
      if (ramp == ${idx('bark')}) {
        shade += (vn(vec2(q.x * 5., wp.z * .9)) - .5) * .34;
        if (group < 1.5 && wp.z < .5 + 2.4 * fbm(q * 1.1 + 2.) && n.z > .60 && fbm(q * .8) > .60) { ramp = ${idx('grass')}; shade -= .08; }
      }
      if (ramp == ${idx('wood')}) shade += (vn(q * vec2(7., 2.)) - .5) * .16;
      if (ramp == ${idx('error')}) shade = .15 - inf.y;            // glows ignore the sun
      if (ramp == ${idx('mint')}) shade = clamp(shade, .22, .7);
      if (ramp == ${idx('lamp')}) shade = .30 + .45 * max(0., dot(n, -viewDir));
      if (group == 1. && p.y > 9.) shade -= .035 * (p.y - 9.);
    }
    o = vec4(ramp, clamp(shade + (group < .5 ? 0. : inf.y), 0., .999), dot(wp - camPos, viewDir), group * 4. + flag);
  }`;
};

export const depthOnly = 'precision highp float; in vec3 wp, nrm; flat in vec4 inf; out vec4 o; void main() { o = vec4(1); }';
export const flat = 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }';

const post = body => `precision highp float; uniform sampler2D g; out vec4 o;
      vec4 at(ivec2 p) { return texelFetch(g, clamp(p, ivec2(0), ivec2(${W - 1}, ${H - 1})), 0); }
      ivec2 side(int i) { return i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(-1, 0) : i == 2 ? ivec2(0, 1) : i == 3 ? ivec2(0, -1) : i == 4 ? ivec2(1, 1) : i == 5 ? ivec2(-1, 1) : i == 6 ? ivec2(1, -1) : ivec2(-1, -1); }
${body}`;

/** Puts the picture of everything that stands still back, depth included, so only what moves is drawn again. */
export const copyStill = `precision highp float; uniform sampler2D g; out vec4 o;
  void main() { o = texelFetch(g, ivec2(gl_FragCoord.xy), 0); gl_FragDepth = clamp((o.b - 1.) / 89., 0., 1.); }`;

/** Dark outlines around shapes, light on top edges. */
export const ink = ramps => {
  const idx = n => ramps.indexOf(n) + '.';
  return post(/* glsl */`
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 c = at(p);
    float group = floor(c.a / 4.), flag = c.a - group * 4., level = 1. + floor(c.g * 5.);
    bool who = group > 1.5 && group < 6.5, line = false, rim = false;
    bool glow = c.r == ${idx('mint')} || c.r == ${idx('error')} || c.r == ${idx('petal')} || c.r == ${idx('lamp')}, flat_ = c.r == ${idx('blob')};
    float th = flag > .5 ? 1.5 : who ? .30 : .32;
    for (int i = 0; i < 4; i++) {
      vec4 q = at(p + side(i));
      float gq = floor(q.a / 4.);
      if (group > .5 && q.b - c.b > th) line = true;
      if (who && gq != group && q.b > c.b + .02) line = true;
      if (i == 2 && !who && flag < .5 && group > .5 && q.b - c.b > .12) rim = true;
    }
    if (line && !glow && !flat_) level = flag > .5 ? max(0., level - 2.) : 0.;
    else if (rim && !flat_) level = min(5., level + 1.);
    o = vec4(c.r / 255., level / 255., who || glow ? 1. : 0., 1.);
  }`);
};

/** Removes stray pixels, so tones fall in clean clusters. */
export const tidy = post(/* glsl */`
  void main() {                                   // a pixel with no friends joins the colour around it
    ivec2 p = ivec2(gl_FragCoord.xy);
    vec4 c = at(p), n[8];
    int near = 0, diag = 0;
    for (int i = 0; i < 8; i++) { n[i] = at(p + side(i)); if (distance(n[i].rg, c.rg) < .001) { if (i < 4) near++; else diag++; } }
    o = c;
    if (c.b < .5 && near == 0 || c.b < .5 && near == 1 && diag == 0) {
      int best = 0; vec4 pick = c;
      for (int i = 0; i < 8; i++) {
        if (n[i].b > .5) continue;
        int k = 0;
        for (int j = 0; j < 8; j++) if (distance(n[i].rg, n[j].rg) < .001) k += j < 4 ? 2 : 1;
        if (k > best) { best = k; pick = n[i]; }
      }
      o = pick;
    }
  }`);

export const paint = count => post(`
  uniform vec3 pal[${count}];
  void main() { vec4 c = at(ivec2(gl_FragCoord.xy)) * 255.; o = vec4(pal[int(c.r + .5) * 6 + int(c.g + .5)], 1.); }`);
