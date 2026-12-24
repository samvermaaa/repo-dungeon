"""Shared helpers for the art scripts: soft and solid shapes, colour ramps, and the writer for the game's art file."""
import json
import math
import os
import sys
import zlib
from contextlib import contextmanager

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit
from kit import K, R, arch, arcblock, branch_emblem, cbox, chest, crate, ico, lathe, pillar, poly, pot, tube, wall  # noqa: E402

OUT = sys.argv[sys.argv.index("--") + 1]
SCALE = 1000                                                 # stored positions are thousandths of a unit

RAMPS = ["grass", "dirt", "bark", "stone", "leaf", "autumn", "steel", "gold", "red", "blue", "shell", "wood", "bone",
         "water", "dark", "mint", "error", "blob", "petal", "fern", "lamp"]
RI = {n: i for i, n in enumerate(RAMPS)}
PLAIN, LEAF, SWAY = 0, 1, 2

# colours used by the kit -> (ramp, shade offset)
KNOWN = [(kit.STONE, "stone", 0), (kit.STONE_L, "stone", .10), (kit.STONE_D, "stone", -.14), (kit.MORTAR, "stone", -.4),
         (kit.WOOD, "wood", -.14), (kit.WOOD_L, "wood", -.10), (kit.WOOD_D, "wood", -.2), (kit.IRON, "steel", -.32), (kit.STEEL, "steel", .06),
         (kit.GOLD, "gold", -.10), (kit.RED, "red", .06), (kit.NAVY, "blue", .02), (kit.PLUM, "red", -.2), (kit.SHELL, "shell", -.13),
         ((0.62, 0.68, 0.78), "steel", .15), ((0.85, 0.9, 0.98), "steel", .4), ((0.05, 0.02, 0.08), "shell", -.3),
         ((0.30, 0.10, 0.34), "shell", .12), ((0.004, 0.004, 0.008), "dark", 0), ((0.10, 0.22, 0.25), "blue", 0), ((0.55, 0.52, 0.42), "bone", 0)]
GLOWS = {"mint": "mint", "error": "error", "ruby": "error", "fire": "gold", "firecore": "gold", "gold": "gold", "dark": "dark"}

FORCE = [None]      # (ramp, offset) that overrides kit colours
SOLID, SOFT = {}, {}


def classify(mat, col):
    if FORCE[0]:
        return RI[FORCE[0][0]], FORCE[0][1] + R.uniform(-.05, .05)
    if mat in GLOWS:
        return RI[GLOWS[mat]], 0
    best = min(KNOWN, key=lambda k: sum((math.sqrt(max(a, 0)) - math.sqrt(b)) ** 2 for a, b in zip(col, k[0])))
    lum = lambda c: sum(c) + 1e-4
    return RI[best[1]], best[2] + max(-.16, min(.16, (lum(col) / lum(best[0]) - 1) * .55))


def add(mat, verts, faces, col):
    p = SOLID.setdefault(K.group, ([], [], [], []))
    m, o = K.stack[-1], len(p[0])
    p[0].extend((m @ Vector(v))[:] for v in verts)
    p[1].extend([i + o for i in f] for f in faces)
    cs = col if isinstance(col, list) else [col] * len(faces)
    if not isinstance(col, list):
        cs = [classify(mat, col)] * len(faces)
    else:
        cs = [classify(mat, c) for c in cs]
    p[2].extend(cs)


K.add, K.group = add, "scene"


def ramp(name, off=0.0):
    class Ctx:
        def __enter__(self):
            self.old, FORCE[0] = FORCE[0], (name, off)

        def __exit__(self, *a):
            FORCE[0] = self.old
    return Ctx()


# ---------------------------------------------------------------- screen-aligned helpers
ELEV = math.radians(36)
RT, FW, UPZ = Vector((1, 1, 0)).normalized(), Vector((-1, 1, 0)).normalized(), Vector((0, 0, 1))
CAMUP = FW * math.sin(ELEV) + UPZ * math.cos(ELEV)
TOCAM = -FW * math.cos(ELEV) + UPZ * math.sin(ELEV)


def P(u, v, z=0.0):
    """u: steps right on screen, v: steps away from the viewer."""
    return RT * u + FW * v + UPZ * z


def soft(tri, n, name, off, flag=LEAF):
    n = n.normalized()
    rows = SOFT.setdefault(K.group, [])
    m = K.stack[-1]
    for v in tri:
        w = m @ Vector(v)
        rows.append((w.x, w.y, w.z, n.x, n.y, n.z, RI[name], off, flag))


def leaf(c, q, n, name, off, roll=None, flag=SWAY, fat=0.55):
    a = R.uniform(0, 6.283) if roll is None else roll
    d, s = RT * math.cos(a) + CAMUP * math.sin(a), RT * -math.sin(a) + CAMUP * math.cos(a)
    tip, end, l, r = c + d * q, c - d * q * .75, c + s * q * fat, c - s * q * fat
    soft((tip, l, r), n, name, off, flag)
    soft((end, r, l), n, name, off, flag)


def leafball(c, r3, n, q, name, off=0.0, core=True, flag=SWAY):
    c = Vector(c)
    r3 = Vector(r3 if hasattr(r3, "__len__") else (r3, r3, r3))
    if core:
        with ramp(name, off - .34):
            ico("matte", c, [v * .86 for v in r3], (0, 0, 0), 2, .06)
    done = 0
    while done < n:
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized()
        if d.dot(TOCAM) < -.15:
            continue
        done += 1
        p = c + Vector((d.x * r3.x, d.y * r3.y, d.z * r3.z)) * R.uniform(.88, 1.1)
        leaf(p, q * R.uniform(.7, 1.3), d + UPZ * .2, name, off + R.uniform(-.07, .07), flag=flag)


def bush(u, v, r, name="leaf", off=0.0, n=None, z=0.0, q=.3):
    for i in range(3):
        a, k = R.uniform(0, 6.28), R.uniform(.62, 1.0)
        s = r * k
        leafball(P(u + math.cos(a) * r * .55, v + math.sin(a) * r * .55, z + s * .55), (s, s, s * .8), int((n or 60) * k * r), q, name, off + R.uniform(-.05, .05))


def tuft(u, v, h=.55, name="grass", off=0.0, n=5, z=0.0):
    for _ in range(n):
        b, lean = P(u + R.uniform(-.2, .2), v + R.uniform(-.14, .14), z), R.uniform(-.55, .55)
        w = R.uniform(.05, .09)
        soft((b - RT * w, b + RT * w, b + CAMUP * h * R.uniform(.7, 1.15) + RT * lean * h), UPZ + RT * -.4, name, off + R.uniform(-.1, .14))


def fern(u, v, s=1.0, name="fern", off=0.0, z=0.0):
    for i in range(7):
        a = math.radians(-8 + i * 32 + R.uniform(-6, 6))
        d = RT * math.cos(a) + CAMUP * math.sin(a) * .9
        for k in range(5):
            t = (k + 1) / 5
            c = P(u, v, z + .08) + d * s * t * .95 - CAMUP * s * .42 * t * t + CAMUP * .1
            leaf(c, s * .24 * (1.15 - .6 * t), UPZ + RT * -math.cos(a) * .8 + CAMUP * .2, name, off + .1 - .25 * (1 - t), roll=a - .7 * t, flag=SWAY)


def flower(u, v, name="petal", off=0.0):
    for _ in range(R.randint(2, 4)):
        c = P(u + R.uniform(-.6, .6), v + R.uniform(-.5, .5), .3)
        for a, b in (((.105, .035), 0), ((.035, .105), 0)):
            q = [c + RT * x * a[0] + CAMUP * y * a[1] for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            soft((q[0], q[1], q[2]), UPZ, name, .1, PLAIN)
            soft((q[0], q[2], q[3]), UPZ, name, .1, PLAIN)


def blob(u, v, a, b, z=.03):
    """The solid oval shadow that anchors every character."""
    n = 18
    pts = [P(u + a * math.cos(6.2832 * i / n), v + b * math.sin(6.2832 * i / n), z) for i in range(n)]
    for i in range(1, n - 1):
        soft((pts[0], pts[i], pts[i + 1]), UPZ, "blob", 0, PLAIN)


def rock(u, v, r, h=.75, off=0.0, z=0.0, name="stone"):
    with ramp(name, off):
        ico("matte", P(u, v, z + r * h * .35), (r, r * R.uniform(.8, 1), r * h), (0, 0, 0), 2, .10)
        for _ in range(2):
            a = R.uniform(0, 6.28)
            q = r * R.uniform(.35, .6)
            ico("matte", P(u + math.cos(a) * r * .85, v + math.sin(a) * r * .7, z + q * .25), (q, q, q * h), (0, 0, 0), 1, .12)


def wobble(p0, p1, r0, r1, n, amp, sides=7, off=0.0, name="bark", lift=0.0, mat="wood"):
    p0, p1 = Vector(p0), Vector(p1)
    side = (p1 - p0).cross(UPZ)
    side = side.normalized() if side.length > 1e-3 else RT
    ph, pts, rad = R.uniform(0, 6), [], []
    for i in range(n + 1):
        t = i / n
        pts.append(p0.lerp(p1, t) + side * math.sin(t * 5 + ph) * amp * t + UPZ * (lift * math.sin(t * math.pi) + math.sin(t * 9 + ph) * amp * .25 * t))
        rad.append(r0 + (r1 - r0) * t ** .8)
    with ramp(name, off):
        tube(mat, pts, rad, sides, (0, 0, 0))
    return pts


def great_tree(u, v, r=2.0, h=17):
    for i in range(20):                                      # bark ridges, flaring into the ground
        a = 6.2832 * i / 20 + R.uniform(-.1, .1)
        tw, q = R.uniform(-.25, .25), R.uniform(.34, .58)
        pts, rad = [], []
        for k in range(13):
            z = h * k / 12
            rr = r * (1 + 1.0 * math.exp(-z / 1.1)) + .10 * math.sin(z * 1.1 + i)
            aa = a + tw * z / h * 2
            pts.append(P(u + rr * math.cos(aa), v + rr * math.sin(aa) * .9, z - .15))
            rad.append(q * (1 + .4 * math.exp(-z / 1.2)))
        with ramp("bark", R.uniform(-.1, .1)):
            tube("wood", pts, rad, 6, (0, 0, 0))
    with ramp("bark", -.4):
        lathe("wood", [(r * 1.5, 0), (r, 1.5), (r, h)], 12, (0, 0, 0), c=P(u, v))
    for a, L, q in ((-168, 7.4, .62), (-146, 5.6, .55), (-122, 5.0, .6), (-98, 4.4, .5), (-72, 4.6, .55), (-48, 5.4, .62), (-22, 6.6, .55), (4, 6.0, .5), (168, 6.6, .55)):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        st, en = P(u + c * r * 1.25, v + s * r * 1.25, .8), P(u + c * (r + L), v + s * (r + L), -.05)
        pts = wobble(st, en, q, .1, 9, .75, 8, R.uniform(-.06, .08), lift=.35)
        for k in (4, 6):
            d = R.uniform(-1.2, 1.2)
            wobble(pts[k], pts[k] + P(d, -R.uniform(.5, 1.3), -pts[k].z), q * .4, .05, 5, .25, 6, -.04)
        for k in range(2, 9):
            if R.random() < .55:
                leafball(pts[k] + UPZ * q * .5, (.34, .34, .2), 9, .17, "grass", .02, core=False)


def far_tree(u, v, r, h=14):
    for i in range(7):
        a = 6.2832 * i / 7
        with ramp("bark", -.42 + R.uniform(-.05, .05)):
            pts = [P(u + r * math.cos(a) * (1 + .8 * math.exp(-z)), v + r * math.sin(a) * (1 + .8 * math.exp(-z)), z) for z in (0, .8, 2, 5, 9, h)]
            tube("wood", pts, [r * .55] * 6, 6, (0, 0, 0))


def branch(a, b, r, name, off, twigs, q=.30, leaves=15, reach=1.7):
    pts = wobble(a, b, r, .05, 10, .5, 7, -.52)
    for i in range(twigs):
        p = pts[R.randrange(3, 11)]
        ang = R.uniform(0, 6.28)
        e = p + (RT * math.cos(ang) + CAMUP * math.sin(ang)) * R.uniform(.6, reach)
        tw = wobble(p, e, .075, .03, 4, .18, 5, -.55)
        for t in tw[2:]:
            for _ in range(leaves // 3):
                leaf(t + RT * R.uniform(-.34, .34) + CAMUP * R.uniform(-.3, .3), q * R.uniform(.7, 1.2), UPZ * R.uniform(.2, 1) + RT * R.uniform(-.8, .6), name, off + R.uniform(-.2, .12))


# ---------------------------------------------------------------- smooth shapes, so shading falls into clean bands
def smooth(p, n, name, off, flag=PLAIN):
    m = K.stack[-1]
    r = m.to_3x3()
    for v, k in zip(p, n):
        w, k = m @ Vector(v), (r @ Vector(k)).normalized()
        SOFT.setdefault(K.group, []).append((w.x, w.y, w.z, k.x, k.y, k.z, RI[name], off, flag))


_BALL = {}


def dome(c, r, name, off=0.0, sub=3, keep=None):
    """A ball. `keep` picks which faces stay, given their centre on the unit ball."""
    if sub not in _BALL:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        _BALL[sub] = [[v.co.copy() for v in f.verts] for f in bm.faces]
        bm.free()
    r = (r, r, r) if isinstance(r, (int, float)) else r
    for f in _BALL[sub]:
        if keep and not keep(sum(f, Vector()) / 3):
            continue
        smooth([(c[0] + v.x * r[0], c[1] + v.y * r[1], c[2] + v.z * r[2]) for v in f], [(v.x / r[0], v.y / r[1], v.z / r[2]) for v in f], name, off)


def spin(prof, name, off=0.0, n=20, c=(0, 0, 0), sx=1.0, sy=1.0):
    t = []
    for i in range(len(prof)):
        a, b = prof[max(i - 1, 0)], prof[min(i + 1, len(prof) - 1)]
        t.append((b[1] - a[1], a[0] - b[0]))
    ring = lambda i, k: ((c[0] + prof[i][0] * math.cos(6.28318 * k / n) * sx, c[1] + prof[i][0] * math.sin(6.28318 * k / n) * sy, c[2] + prof[i][1]),
                         (t[i][0] * math.cos(6.28318 * k / n) / sx, t[i][0] * math.sin(6.28318 * k / n) / sy, t[i][1] + 1e-5))
    for i in range(len(prof) - 1):
        for k in range(n):
            a, b, d, e = ring(i, k), ring(i, k + 1), ring(i + 1, k + 1), ring(i + 1, k)
            smooth([a[0], b[0], d[0]], [a[1], b[1], d[1]], name, off)
            smooth([a[0], d[0], e[0]], [a[1], d[1], e[1]], name, off)


def limb(pts, rad, name, off=0.0, n=10, sub=4):
    """Rounded limb through the points, with smooth shading."""
    P3 = [Vector(p) for p in pts]
    ps, rs = [], []
    for i in range(len(P3) - 1):
        a, b, c, d = P3[max(i - 1, 0)], P3[i], P3[i + 1], P3[min(i + 2, len(P3) - 1)]
        for k in range(sub):
            s = k / sub
            ps.append(.5 * ((2 * b) + (c - a) * s + (2 * a - 5 * b + 4 * c - d) * s * s + (3 * b - a - 3 * c + d) * s ** 3))
            rs.append(rad[i] + (rad[i + 1] - rad[i]) * s)
    ps.append(P3[-1])
    rs.append(rad[-1])
    rings = []
    for i, p in enumerate(ps):
        q = (ps[min(i + 1, len(ps) - 1)] - ps[max(i - 1, 0)]).to_track_quat("Z", "X")
        rings.append([(p + q @ Vector((math.cos(6.28318 * k / n), math.sin(6.28318 * k / n), 0)) * rs[i], q @ Vector((math.cos(6.28318 * k / n), math.sin(6.28318 * k / n), 0))) for k in range(n + 1)])
    for r0, r1 in zip(rings, rings[1:]):
        for k in range(n):
            smooth([r0[k][0], r0[k + 1][0], r1[k + 1][0]], [r0[k][1], r0[k + 1][1], r1[k + 1][1]], name, off)
            smooth([r0[k][0], r1[k + 1][0], r1[k][0]], [r0[k][1], r1[k + 1][1], r1[k][1]], name, off)


PIVOT = {}


@contextmanager
def piece(name, pivot=(0, 0, 0)):
    """Everything built inside belongs to this piece. Each piece has its own random numbers, so editing one never changes another."""
    PIVOT[name] = [round(v, 3) for v in pivot]
    R.seed(zlib.crc32(name.encode()))
    with K.named(name):
        yield


part = piece


def export():
    chunks, info, start = [], {}, 0
    for g in sorted(set(SOLID) | set(SOFT)):
        rows = []
        if g in SOLID:
            vs, fs, cs = SOLID[g][:3]
            me = bpy.data.meshes.new(g)
            me.from_pydata(vs, [], fs)
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(me)
            bm.free()
            me.calc_loop_triangles()
            nt = len(me.loop_triangles)
            tv, tp = np.empty(nt * 3, np.int32), np.empty(nt, np.int32)
            me.loop_triangles.foreach_get("vertices", tv)
            me.loop_triangles.foreach_get("polygon_index", tp)
            pn = np.empty(len(me.polygons) * 3, np.float32)
            me.polygons.foreach_get("normal", pn)
            a = np.zeros((nt * 3, 9), np.float32)
            a[:, :3] = np.array(vs, np.float32)[tv]
            a[:, 3:6] = np.repeat(pn.reshape(-1, 3)[tp], 3, 0)
            a[:, 6:8] = np.repeat(np.array(cs, np.float32)[tp], 3, 0)
            rows.append(a)
        if g in SOFT:
            rows.append(np.array(SOFT[g], np.float32))
        a = np.concatenate(rows)
        assert np.abs(a[:, :3]).max() * SCALE < 32767, f"{g} is too big to store"
        chunks.append(a)
        flat = a[:, :2]
        info[g] = {"start": start, "count": len(a), "pivot": PIVOT.get(g, [0, 0, 0]), "radius": round(float(np.hypot(flat[:, 0], flat[:, 1]).max()), 2)}
        start += len(a)
    a = np.concatenate(chunks)
    out = np.zeros(len(a), np.dtype([("p", "<i2", 3), ("n", "i1", 3), ("ramp", "u1"), ("shade", "i1"), ("flag", "u1")]))
    out["p"] = np.round(a[:, :3] * SCALE)
    out["n"] = np.round(np.clip(a[:, 3:6], -1, 1) * 127)
    out["ramp"], out["flag"] = a[:, 6], a[:, 8]
    out["shade"] = np.round(np.clip(a[:, 7], -1.27, 1.27) * 100)
    out.tofile(os.path.join(OUT, "pieces.bin"))
    with open(os.path.join(OUT, "pieces.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump({"ramps": RAMPS, "elev": ELEV, "scale": SCALE, "stride": out.dtype.itemsize, "pieces": info}, f, indent=0)
    print(f"PIECES {len(info)} pieces, {start // 3} triangles, {out.nbytes / 1e6:.2f} MB")
    print("BIGGEST", sorted(((v["count"] // 3, k) for k, v in info.items()), reverse=True)[:8])

