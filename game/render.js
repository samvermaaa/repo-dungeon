// Draws a room as pixel art. The picture is rendered at 480x270 and scaled up in whole steps by the page.
import * as THREE from '../three/three.module.js';
import { createEffects } from './effects.js';
import { fieldAt } from './field.js';
import { bake, GROUP, STRIDE } from './pieces.js';
import { colours } from './palette.js';
import { copyStill, depthOnly, FIELD_SPAN, flat, H, ink, paint, surface, tidy, vertex, W } from './shaders.js';

const HALF = 8.2;
const V = (...a) => new THREE.Vector3(...a);
export const RT = V(1, 1, 0).normalize(), FW = V(-1, 1, 0).normalize(), UP = V(0, 0, 1);
export const place = (u, v, z = 0) => V().addScaledVector(RT, u).addScaledVector(FW, v).addScaledVector(UP, z);

export function createRenderer(canvas, library) {
  const { ramps, elev, pieces } = library.meta;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);

  const toCam = FW.clone().multiplyScalar(-Math.cos(elev)).addScaledVector(UP, Math.sin(elev));
  const camUp = V().crossVectors(toCam, RT).normalize(), focus = place(0, -.35, 1);
  const cam = new THREE.OrthographicCamera(-HALF * W / H, HALF * W / H, HALF, -HALF, 1, 90);
  cam.up.copy(UP);
  cam.position.copy(focus).addScaledVector(toCam, 45);
  cam.lookAt(focus);
  cam.updateMatrixWorld();

  const sun = RT.clone().multiplyScalar(-.62).addScaledVector(FW, -.16).addScaledVector(UP, .86).normalize();
  const sunCam = new THREE.OrthographicCamera(-22, 22, 20, -20, 1, 90);
  sunCam.up.copy(UP);
  sunCam.position.copy(sun).multiplyScalar(48);
  sunCam.lookAt(0, 0, 0);
  sunCam.updateMatrixWorld();

  const near = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const shadow = new THREE.WebGLRenderTarget(2048, 2048, { depthTexture: new THREE.DepthTexture(2048, 2048, THREE.FloatType) });
  shadow.depthTexture.minFilter = shadow.depthTexture.magFilter = THREE.NearestFilter;
  const FIELD = 160, fieldData = new Uint16Array(FIELD * FIELD * 2);
  const fieldMap = new THREE.DataTexture(fieldData, FIELD, FIELD, THREE.RGFormat, THREE.HalfFloatType);
  fieldMap.minFilter = fieldMap.magFilter = THREE.LinearFilter;

  const U = {
    time: { value: 0 }, sun: { value: sun }, sunMat: { value: new THREE.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse) },
    shadowMap: { value: shadow.depthTexture }, fieldMap: { value: fieldMap }, jitter: { value: new THREE.Vector2() },
    camPos: { value: cam.position }, viewDir: { value: toCam.clone().negate() }, RT: { value: RT }, FW: { value: FW },
  };
  const program = fragmentShader => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: U, vertexShader: vertex, fragmentShader });
  const seen = program(surface(ramps)), depth = program(depthOnly);

  const scene = new THREE.Scene(), moving = new THREE.Scene(), casters = new THREE.Scene();        // what stands still, what moves, what throws a shadow
  const geometry = data => {
    const g = new THREE.BufferGeometry(), b = new THREE.InterleavedBuffer(data, STRIDE);
    g.setAttribute('position', new THREE.InterleavedBufferAttribute(b, 3, 0));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(b, 3, 3));
    g.setAttribute('info', new THREE.InterleavedBufferAttribute(b, 4, 6));
    return g;
  };
  const mesh = (g, material = seen) => { const m = new THREE.Mesh(g, material); m.frustumCulled = m.matrixAutoUpdate = false; return m; };
  const corner = (u, v) => [...place(u, v).toArray(), 0, 0, 1, 0, 0, GROUP.ground, 0];
  scene.add(mesh(geometry(new Float32Array([[-30, -30], [30, -30], [30, 30], [-30, -30], [30, 30], [-30, 30]].flatMap(p => corner(...p))))));

  // ---- turning ramps and shades into the finished picture
  const target = o => new THREE.WebGLRenderTarget(W, H, { ...near, ...o });
  const gbuf = target({ type: THREE.FloatType }), stillBuf = target({ type: THREE.FloatType }), a = target({ depthBuffer: false }), b = target({ depthBuffer: false }), still = new THREE.Camera();
  const pal = { value: colours(ramps, 'summer').map(c => V(...c)) };
  const pass = (fragmentShader, extra = {}, withDepth = false) => {
    const uniforms = { g: { value: null }, ...extra };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: withDepth, depthWrite: withDepth, depthFunc: THREE.AlwaysDepth, uniforms, vertexShader: flat, fragmentShader }));
    m.frustumCulled = false;
    const s = new THREE.Scene().add(m);
    return (from, to) => { uniforms.g.value = from.texture; renderer.setRenderTarget(to); renderer.render(s, still); };
  };
  const doCopy = pass(copyStill, {}, true), doInk = pass(ink(ramps)), doTidy = pass(tidy), doPaint = pass(paint(pal.value.length), { pal });

  // ---- characters: one shared shape per part, moved with matrices
  const shapes = new Map(), white = Object.fromEntries(ramps.map(r => [r, 'petal']));
  const shape = (piece, group, swap) => {
    const key = `${piece}|${group}|${swap ? Object.entries(swap).join() : ''}`;
    if (!shapes.has(key)) shapes.set(key, geometry(bake(library, [{ piece, u: 0, v: 0, group, swap }])));
    return shapes.get(key);
  };
  const actor = (name, group, swap) => {
    const parts = {};
    for (const [piece, { pivot }] of Object.entries(pieces)) {
      if (piece !== name && !piece.startsWith(`${name}.`)) continue;
      const m = parts[piece.slice(name.length + 1) || 'body'] = mesh(shape(piece, group, swap));
      m.pivot = V(...pivot);
      m.piece = piece;
      moving.add(m);
    }
    const blob = pieces[`shade.${name}`] ? mesh(shape(`shade.${name}`, GROUP.scene)) : null, all = Object.values(parts);
    if (blob) moving.add(blob);
    let lit = false;
    return {
      name, parts, blob,
      show(on) { for (const m of all) m.visible = on; if (blob) blob.visible = on; },
      /** All white for a moment, when something is hit. */
      flash(on) { if (on !== lit) { lit = on; for (const m of all) m.geometry = shape(m.piece, group, on ? white : swap); } },
      remove() { for (const m of [...all, ...(blob ? [blob] : [])]) moving.remove(m); },
    };
  };

  const px = 2 * HALF / H, effects = createEffects(library.meta, px), sparkBuffer = new THREE.InterleavedBuffer(effects.out, STRIDE).setUsage(THREE.DynamicDrawUsage), sparks = mesh(new THREE.BufferGeometry());
  for (const [name, size, at] of [['position', 3, 0], ['normal', 3, 3], ['info', 4, 6]]) sparks.geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(sparkBuffer, size, at));
  moving.add(sparks);

  let world = [], beat = null;
  return {
    W, H, camUp, px, sinE: Math.sin(elev), cosE: Math.cos(elev), actor, effects,
    onScreen(u, v, z = 0) { const p = place(u, v, z).project(cam); return [Math.round((p.x + 1) * W / 2), Math.round((1 - p.y) * H / 2)]; },
    /** Build everything that stands still in a room. */
    setRoom(room, jitter) {
      for (const m of world) { m.parent?.remove(m); m.geometry.dispose(); }
      const solid = geometry(bake(library, room.placements)), caster = mesh(solid, depth), view = mesh(solid);
      scene.add(view);
      casters.add(caster);
      world = [view, caster];
      beat = null;
      for (let y = 0, i = 0; y < FIELD; y++) for (let x = 0; x < FIELD; x++) {
        const f = fieldAt(room.field, ((x + .5) / FIELD - .5) * FIELD_SPAN, ((y + .5) / FIELD - .5) * FIELD_SPAN);
        fieldData[i++] = THREE.DataUtils.toHalfFloat(f.path);
        fieldData[i++] = THREE.DataUtils.toHalfFloat(f.water);
      }
      fieldMap.needsUpdate = true;
      U.jitter.value.set(...jitter);
      pal.value = colours(ramps, room.mood).map(c => V(...c));
      renderer.setRenderTarget(shadow);
      renderer.clear();
      renderer.render(casters, sunCam);
    },
    /** `time` moves twelve times a second; what stands still is only drawn again when it changes. `count` is how many effect points to draw. */
    draw(time, count = 0) {
      if (time !== beat) {
        beat = U.time.value = time;
        renderer.setRenderTarget(stillBuf);
        renderer.render(scene, cam);
      }
      if (count) { sparkBuffer.clearUpdateRanges(); sparkBuffer.addUpdateRange(0, count * STRIDE); sparkBuffer.needsUpdate = true; }
      sparks.geometry.setDrawRange(0, count);
      doCopy(stillBuf, gbuf);
      renderer.autoClear = false;
      renderer.render(moving, cam);
      renderer.autoClear = true;
      doInk(gbuf, a);
      doTidy(a, b);
      doTidy(b, a);
      doPaint(a, null);
    },
    /** Milliseconds per picture, waiting for the graphics chip each time. */
    bench(n = 40) {
      const gl = renderer.getContext(), one = new Uint8Array(4), t = performance.now();
      for (let i = 0; i < n; i++) { this.draw(Math.floor(i / 5) / 12); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); }
      return (performance.now() - t) / n;
    },
  };
}
