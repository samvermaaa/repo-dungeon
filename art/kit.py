"""Shape kit for the art library: small helpers that build chunky low-poly solids."""
import contextlib
import math
import random
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
R = random.Random(11)
rad = math.radians
STONE = (0.27, 0.30, 0.37)
STONE_L = (0.35, 0.38, 0.45)
STONE_D = (0.15, 0.17, 0.23)
MORTAR = (0.035, 0.04, 0.06)
WOOD = (0.24, 0.115, 0.05)
WOOD_L = (0.38, 0.20, 0.09)
WOOD_D = (0.10, 0.05, 0.028)
IRON = (0.10, 0.11, 0.14)
STEEL = (0.52, 0.57, 0.66)
GOLD = (0.95, 0.56, 0.12)
RED = (0.80, 0.045, 0.02)
NAVY = (0.055, 0.075, 0.26)
PLUM = (0.16, 0.035, 0.12)
SHELL = (0.105, 0.03, 0.20)


def tint(c, a=0.16):
    k = 1 + R.uniform(-a, a)
    w = R.uniform(-a, a) * 0.18
    return (max(0, c[0] * k * (1 + w)), max(0, c[1] * k), max(0, c[2] * k * (1 - w)))


class Kit:
    """Collects simple shapes into one mesh per group and material."""

    def __init__(self):
        self.parts, self.stack, self.lights, self.group = {}, [Matrix()], [], "hall"

    @contextlib.contextmanager
    def at(self, x=0, y=0, z=0, rz=0, rx=0, ry=0, s=1.0):
        m = Matrix.Translation((x, y, z)) @ Euler((rad(rx), rad(ry), rad(rz))).to_matrix().to_4x4()
        self.stack.append(self.stack[-1] @ m @ Matrix.Scale(s, 4))
        yield
        self.stack.pop()

    @contextlib.contextmanager
    def named(self, group):
        old, self.group = self.group, group
        yield
        self.group = old

    def add(self, mat, verts, faces, col):
        p = self.parts.setdefault((self.group, mat), ([], [], []))
        m, o = self.stack[-1], len(p[0])
        p[0].extend((m @ Vector(v))[:] for v in verts)
        p[1].extend([i + o for i in f] for f in faces)
        p[2].extend(col if isinstance(col, list) else [col] * len(faces))

    def light(self, kind, pos, energy, color, size=0.15):
        self.lights.append((kind, (self.stack[-1] @ Vector(pos))[:], energy, color, size))
K = Kit()


def cbox(mat, c, s, col, b=0.035, j=0.0, rot=(0, 0, 0)):
    h = [v / 2 for v in s]
    b = min(b, *(v * 0.45 for v in h))
    m = Matrix.Translation(c) @ Euler([rad(a) for a in rot]).to_matrix().to_4x4()
    vs, ix = [], {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                sg = (sx, sy, sz)
                base = [sg[k] * h[k] + R.uniform(-j, j) for k in range(3)]
                for a in range(3):
                    ix[sg + (a,)] = len(vs)
                    vs.append(m @ Vector([base[k] - (0 if k == a else sg[k] * b) for k in range(3)]))

    def key(d, a):
        return ix[(d[0], d[1], d[2], a)]

    fs = []
    for a in range(3):
        u, v = (a + 1) % 3, (a + 2) % 3
        for sg in (-1, 1):
            f = []
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                d = [0, 0, 0]
                d[a], d[u], d[v] = sg, su, sv
                f.append(key(d, a))
            fs.append(f)
        for su in (-1, 1):
            for sv in (-1, 1):
                d1, d2 = [0, 0, 0], [0, 0, 0]
                d1[a], d1[u], d1[v] = -1, su, sv
                d2[a], d2[u], d2[v] = 1, su, sv
                fs.append([key(d1, u), key(d2, u), key(d2, v), key(d1, v)])
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                fs.append([ix[(sx, sy, sz, a)] for a in range(3)])
    K.add(mat, vs, fs, col)


def lathe(mat, prof, n, col, c=(0, 0, 0), sx=1, sy=1, vary=0.0, phase=0.5):
    vs, fs, cs = [], [], []
    for r, z in prof:
        for i in range(n):
            a = 2 * math.pi * (i + phase) / n
            vs.append((c[0] + r * math.cos(a) * sx, c[1] + r * math.sin(a) * sy, c[2] + z))
    for k in range(len(prof) - 1):
        for i in range(n):
            q = (i + 1) % n
            fs.append([k * n + i, k * n + q, (k + 1) * n + q, (k + 1) * n + i])
            cs.append(tint(col, vary) if vary else col)
    fs.append(list(range(n)))
    fs.append([(len(prof) - 1) * n + i for i in range(n)])
    cs += [col, col]
    K.add(mat, vs, fs, cs)


def arcblock(mat, cx, cy, r0, r1, a0, a1, z0, z1, col, b=0.035, gap=0.012):
    g = gap / max(r1 * 0.8, 0.3)
    a0, a1 = rad(a0) + g, rad(a1) - g
    k = max(1, int((a1 - a0) / rad(8)))
    sec = [(r0, z0), (r1, z0), (r1, z1 - b), (r1 - b, z1), (r0 + b, z1), (r0, z1 - b)]
    n, vs, fs = len(sec), [], []
    for i in range(k + 1):
        a = a0 + (a1 - a0) * i / k
        vs += [(cx + r * math.cos(a), cy + r * math.sin(a), z) for r, z in sec]
    for i in range(k):
        for q in range(n):
            w = (q + 1) % n
            fs.append([i * n + q, i * n + w, (i + 1) * n + w, (i + 1) * n + q])
    fs += [list(range(n)), [k * n + q for q in range(n)]]
    K.add(mat, vs, fs, col)


def poly(mat, pts, y0, y1, col):
    """Extrude an XZ outline along Y."""
    n = len(pts)
    vs = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
    fs = [list(range(n)), list(range(n, 2 * n))]
    fs += [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    K.add(mat, vs, fs, col)


def tube(mat, pts, radii, n, col):
    pts = [Vector(p) for p in pts]
    vs, fs = [], []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        q = t.to_track_quat("Z", "X")
        for k in range(n):
            a = 2 * math.pi * k / n
            vs.append(p + q @ Vector((math.cos(a) * radii[i], math.sin(a) * radii[i], 0)))
    for i in range(len(pts) - 1):
        for k in range(n):
            w = (k + 1) % n
            fs.append([i * n + k, i * n + w, (i + 1) * n + w, (i + 1) * n + k])
    fs += [list(range(n)), [(len(pts) - 1) * n + k for k in range(n)]]
    K.add(mat, vs, fs, col)
_ICO = {}


def ico(mat, c, s, col, sub=1, j=0.0, vary=0.0, keep=None):
    if sub not in _ICO:
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        _ICO[sub] = ([v.co.copy() for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces])
        bm.free()
    vs, fs = _ICO[sub]
    s = (s, s, s) if isinstance(s, (int, float)) else s
    out = []
    for v in vs:
        k = 1 + R.uniform(-j, j)
        p = [v[i] * s[i] * k for i in range(3)]
        if keep:
            p = keep(p)
        out.append([p[i] + c[i] for i in range(3)])
    K.add(mat, out, fs, [tint(col, vary) for _ in fs] if vary else col)


def wall(length, top, base=0.0, thick=0.7, col=STONE, clip=None):
    """Brick wall along local +X whose front faces local -Y. top(u) gives its ruined height."""
    z, row = base, 0
    while z < 12:
        h = 0.78 if row == 0 else R.uniform(0.46, 0.62)
        if clip:
            if clip - z < 0.1:
                break
            h = clip - z if clip - z - h < 0.3 else h
        u = 0.0 if row % 2 else -R.uniform(0.3, 0.6)
        any_block = False
        while u < length:
            w = R.uniform(0.75, 1.45)
            a, b = max(0, u), min(length, u + w)
            u += w
            if b - a < 0.12:
                continue
            limit = top((a + b) / 2) + R.uniform(-0.18, 0.18)
            if not clip and z + h > limit:
                continue
            any_block = True
            out = 0.16 if row == 0 else R.choice([0, 0, 0.02, 0.05, 0.08])
            shade = STONE_L if R.random() < 0.10 else (STONE_D if R.random() < 0.14 else col)
            cbox("matte", ((a + b) / 2, thick / 2 - out / 2, z + h / 2),
                 (b - a - 0.035, thick + out, h - 0.035), tint(shade), b=0.05, j=0.012)
        z += h
        row += 1
        if not any_block and row > 1:
            break
    n = 24
    pts = [(0, base)] + [(length * i / n, clip or max(base + 0.3, top(length * i / n) - 0.75)) for i in range(n + 1)] + [(length, base)]
    poly("matte", pts, 0.1, thick - 0.08, MORTAR)


def arch(w, h, t=0.42, depth=0.5, col=STONE_L):
    hs, z, half = h - w / 2, 0.0, w / 2
    while z < hs - 0.05:
        d = min(R.uniform(0.42, 0.6), hs - z)
        for s in (-1, 1):
            e = R.uniform(0, 0.1)
            cbox("matte", (s * (half + (t + e) / 2), -depth / 2, z + d / 2), (t + e, depth, d - 0.03), tint(col), 0.045, 0.01)
        z += d
    n = 9
    for i in range(n):
        a0, a1 = math.pi * i / n + 0.012, math.pi * (i + 1) / n - 0.012
        o = half + t + (0.16 if i == n // 2 else R.uniform(0, 0.05))
        pts = [(r * math.cos(a), hs + r * math.sin(a)) for r, a in ((half, a0), (o, a0), (o, a1), (half, a1))]
        poly("matte", pts, -depth - (0.1 if i == n // 2 else 0), 0, tint(col))


def half_round(w, h, n=14):
    hs, r = h - w / 2, w / 2
    return [(r, 0)] + [(r * math.cos(math.pi * i / n), hs + r * math.sin(math.pi * i / n)) for i in range(n + 1)] + [(-r, 0)]


def branch_emblem(s=1.0, y=0.0, mat="metal", col=GOLD):
    """Three commits and one branch: the dungeon's crest."""
    def ring(x, z, q=0.115):
        pts = [(x + q * math.cos(i * math.pi / 5), 0, z + q * math.sin(i * math.pi / 5)) for i in range(11)]
        tube(mat, pts, [0.042] * 11, 5, col)
    with K.at(0, y, 0, s=s):
        for x, z in ((-0.19, 0.44), (-0.19, -0.44), (0.23, 0.27)):
            ring(x, z)
        cbox(mat, (-0.19, 0, 0), (0.08, 0.06, 0.66), col, 0.012)
        tube(mat, [(0.23, 0, 0.16), (0.22, 0, 0.02), (0.13, 0, -0.09), (-0.02, 0, -0.13), (-0.13, 0, -0.17), (-0.19, 0, -0.27)], [0.04] * 6, 5, col)


def pillar(h, r=0.42):
    cbox("matte", (0, 0, 0.2), (r * 2.9, r * 2.9, 0.4), tint(STONE_L), 0.06)
    lathe("matte", [(r * 1.3, 0.4), (r * 1.3, 0.55), (r * 1.05, 0.7)], 8, tint(STONE_L), vary=0.08)
    z = 0.7
    while z < h - 0.85:
        d = min(R.uniform(0.7, 1.0), h - 0.8 - z)
        lathe("matte", [(r * 0.94, z), (r, z + 0.05), (r, z + d - 0.05), (r * 0.94, z + d)], 8, tint(STONE), vary=0.10)
        z += d
    lathe("matte", [(r, h - 0.8), (r * 1.35, h - 0.5)], 8, tint(STONE_L), vary=0.08)
    cbox("matte", (0, 0, h - 0.36), (r * 2.9, r * 2.9, 0.28), tint(STONE_L), 0.05)
    cbox("matte", (0, 0, h - 0.1), (r * 3.3, r * 3.3, 0.24), tint(STONE_L), 0.05)


def crate(s=0.9):
    cbox("wood", (0, 0, s / 2), (s * 0.92, s * 0.92, s * 0.92), WOOD_D, 0.01)
    for f in range(4):
        with K.at(0, 0, s / 2, rz=90 * f):
            for i in range(4):
                cbox("wood", ((i - 1.5) * s * 0.235, -s * 0.47, 0), (s * 0.22, 0.05, s * 0.9), tint(WOOD, 0.25), 0.012)
            for z in (-1, 1):
                cbox("wood", (0, -s * 0.5, z * s * 0.41), (s * 1.04, 0.07, s * 0.17), tint(WOOD_L), 0.02)
            cbox("wood", (0, -s * 0.5, 0), (s * 1.12, 0.055, s * 0.14), tint(WOOD_L), 0.02, rot=(0, 40, 0))
    for i in range(4):
        cbox("wood", ((i - 1.5) * s * 0.25, 0, s * 0.96), (s * 0.235, s * 1.0, 0.06), tint(WOOD, 0.25), 0.012)


def pot(s=1.0, col=(0.10, 0.22, 0.25)):
    lathe("matte", [(0.17, 0), (0.31, 0.18), (0.33, 0.36), (0.2, 0.58), (0.15, 0.64), (0.22, 0.73), (0.17, 0.73), (0.12, 0.64)], 9, col, sx=s, sy=s, vary=0.12)
BOOKS = [(0.42, 0.06, 0.05), (0.05, 0.16, 0.36), (0.06, 0.28, 0.22), (0.45, 0.28, 0.07), (0.22, 0.08, 0.28), (0.32, 0.30, 0.27)]


def chest():
    w, d, h = 1.35, 0.85, 0.56
    cbox("wood", (0, 0, h / 2), (w, d, h), WOOD_D, 0.02)
    for s in (-1, 1):
        for i in range(3):
            cbox("wood", (0, s * d / 2, 0.1 + i * 0.185), (w, 0.06, 0.175), tint(WOOD_L, 0.18), 0.018)
        for x in (-0.6, 0, 0.6):
            cbox("metal", (x, s * (d / 2 + 0.03), h / 2), (0.13, 0.05, h + 0.03), GOLD, 0.015)
        cbox("metal", (s * w / 2, 0, h / 2), (0.05, d + 0.06, h + 0.03), GOLD, 0.015)
    cbox("metal", (0, 0, h), (w + 0.09, d + 0.09, 0.07), GOLD, 0.02)
    cbox("metal", (0, -d / 2 - 0.07, h - 0.05), (0.24, 0.07, 0.28), GOLD, 0.03)
    with K.at(0, d / 2, h + 0.05, rx=-68):
        n = 7
        for i in range(n):
            a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
            r0, r1 = d / 2 - 0.06, d / 2 + 0.02

            def quad(x0, x1, ra, rb):
                p = [(-d / 2 + r * math.cos(a), r * math.sin(a)) for r, a in ((ra, a0), (rb, a0), (rb, a1), (ra, a1))]
                vs = [(x0, y, z) for y, z in p] + [(x1, y, z) for y, z in p]
                return vs, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]
            K.add("wood", *quad(-w / 2, w / 2, r0, r1), tint(WOOD_L, 0.18))
            for x in (-0.6, 0, 0.6):
                K.add("metal", *quad(x - 0.065, x + 0.065, r0 - 0.01, r1 + 0.04), GOLD)
        for s in (-1, 1):
            pts = [(-d / 2 + (d / 2) * math.cos(math.pi * i / n), (d / 2) * math.sin(math.pi * i / n)) for i in range(n + 1)]
            vs = [(s * w / 2, y, z) for y, z in pts] + [(s * (w / 2 - 0.05), y, z) for y, z in pts]
            m = len(pts)
            K.add("wood", vs, [list(range(m)), list(range(m, 2 * m))] + [[i, (i + 1) % m, m + (i + 1) % m, m + i] for i in range(m)], WOOD)
    ico("metal", (0, 0, h - 0.02), (0.58, 0.34, 0.24), GOLD, 2, 0.05, 0.12)
    for _ in range(46):
        x, y = R.uniform(-0.52, 0.52), R.uniform(-0.3, 0.3)
        z = h + 0.21 * math.sqrt(max(0, 1 - (x / 0.6) ** 2 - (y / 0.38) ** 2))
        with K.at(x, y, z, rx=R.uniform(-35, 35), ry=R.uniform(-35, 35)):
            lathe("metal", [(0.075, 0), (0.075, 0.022)], 8, tint(GOLD, 0.2))
    for x, y, m in ((-0.3, -0.16, "ruby"), (0.28, -0.12, "mint"), (0.05, -0.24, "ruby")):
        lathe(m, [(0.01, -0.07), (0.075, 0.02), (0.045, 0.06)], 6, (1, 1, 1), c=(x, y, h + 0.24))
