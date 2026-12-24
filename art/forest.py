"""The forest: plants, rocks, ruins and the dark branches at the front."""
import math

from mathutils import Vector

import kit
from kit import K, R, arch, arcblock, branch_emblem, cbox, chest, crate, ico, lathe, pillar, poly, pot, tube, wall  # noqa: F401
from shapes import *  # noqa: F401,F403


# ---------------------------------------------------------------- plants
def mid_tree(r, h, lean, balls):
    """A whole tree with its canopy in view. The canopy uses the leaf ramp, so a room can turn it to autumn."""
    top = P(lean, .2, h)
    for i in range(9):
        a = 6.2832 * i / 9 + R.uniform(-.15, .15)
        pts, rad = [], []
        for k in range(7):
            t = k / 6
            rr = r * (1 + 1.1 * math.exp(-t * h / .55)) * (1 - .3 * t)
            pts.append(P(rr * math.cos(a + t * .5), rr * math.sin(a + t * .5) * .9, 0).lerp(P(0, 0, 0), 0) + top * t - UPZ * .1 * (1 - t))
            rad.append(r * .5 * (1 + .3 * math.exp(-t * 5)) * (1 - .3 * t))
        with ramp("bark", R.uniform(-.12, .06)):
            tube("wood", pts, rad, 6, (0, 0, 0))
    for a in (-160, -95, -35, 20):
        a = math.radians(a + R.uniform(-14, 14))
        L = R.uniform(1.0, 1.7) * (r / .5)
        wobble(P(math.cos(a) * r, math.sin(a) * r, .4), P(math.cos(a) * (r + L), math.sin(a) * (r + L), -.04), r * .42, .05, 6, .22, 6, .02, lift=.12)
    for s in (-1, 1):                                        # limbs reaching into the leaves
        wobble(top * .72, top + P(s * 1.2, 0, .6), r * .45, .1, 5, .15, 6, -.2)
    for u, v, z, q, o in balls:
        leafball(P(lean + u, v, h + z), (q, q, q * .78), int(62 * q * q), .36, "leaf", o)


def plants():
    with piece("tree_great"):
        great_tree(0, 0)
        for u, v, z, r in ((-4.0, .2, 12.6, 1.9), (-.4, -1.8, 13.4, 2.1), (3.6, -.4, 12.6, 2.0), (6.2, .6, 11.6, 1.6)):
            for _ in range(3):
                leafball(P(u + R.uniform(-1, 1), v, z + R.uniform(-.4, .4)), (r * .8, r * .8, r * .5), 58, .33, "leaf", -.02)
    for k, r in (("a", .9), ("b", .7)):
        with piece(f"tree_far_{k}"):
            far_tree(0, 0, r)
    with piece("tree_mid_a"):
        mid_tree(.5, 3.7, .3, ((-1.35, .2, .1, 1.35, -.12), (1.45, .2, .25, 1.4, -.10), (0, -.7, -.05, 1.15, -.06), (-.6, .5, 1.35, 1.35, .02), (.8, .3, 1.5, 1.2, .05), (.05, -.2, 1.0, 1.25, .02)))
    with piece("tree_mid_b"):
        mid_tree(.42, 4.5, -.4, ((-1.0, .1, 0, 1.15, -.12), (1.05, .1, -.1, 1.1, -.10), (.1, -.5, .5, 1.2, -.02), (-.2, .3, 1.55, 1.1, .05)))
    for k, r, q in (("l_a", 1.7, .32), ("l_b", 1.6, .34), ("m_a", 1.2, .29), ("m_b", 1.15, .3), ("s_a", .8, .26), ("s_b", .75, .26)):
        with piece(f"bush_{k}"):
            bush(0, 0, r, "leaf", 0, 56, q=q)
    for k, s in (("a", 1.2), ("b", .9)):
        with piece(f"fern_{k}"):
            fern(0, 0, s)
    for k, h in (("a", .62), ("b", .5), ("c", .4), ("d", .34)):
        with piece(f"tuft_{k}"):
            tuft(0, 0, h, "grass", 0, 5)
    for k in "abc":
        with piece(f"flower_{k}"):
            flower(0, 0)
    for k, n in (("a", 11), ("b", 8)):
        with piece(f"reeds_{k}"):
            for i in range(n):
                b, h, lean = P(R.uniform(-.55, .55), R.uniform(-.25, .25)), R.uniform(.9, 1.7), R.uniform(-.3, .3)
                soft((b - RT * .07, b + RT * .07, b + CAMUP * h + RT * lean), UPZ - RT * .4, "fern", R.uniform(-.34, -.08))
                if i % 3 == 0:
                    t = b + CAMUP * h * .86 + RT * lean * .8
                    for q in ((t - RT * .1, t + RT * .1, t + RT * .1 + CAMUP * .42), (t - RT * .1, t + RT * .1 + CAMUP * .42, t - RT * .1 + CAMUP * .42)):
                        soft(q, UPZ, "bark", -.02)
    with piece("mushrooms"):
        for u, v, s in ((0, 0, 1.25), (.42, -.12, .9), (-.36, -.2, .75), (.1, -.42, .6)):
            spin([(.07, 0), (.055, .2)], "bone", .05, 8, P(u, v), s, s)
            spin([(.02, .17), (.23, .18), (.2, .28), (.1, .36), (0, .38)], "red", .12, 12, P(u, v), s, s)
    with piece("lily"):
        for u, v, q in ((0, 0, .46), (1.0, -.5, .34), (-.55, -.75, .3)):
            ps = [P(u + q * math.cos(6.0 * i / 9), v + q * math.sin(6.0 * i / 9), .02) for i in range(10)]
            for i in range(9):
                soft((P(u, v, .02), ps[i], ps[i + 1]), UPZ, "fern", .12, PLAIN)
    with piece("fallen_leaves"):
        for _ in range(7):
            leaf(P(R.uniform(-1.2, 1.2), R.uniform(-1.1, 1.1), .05), R.uniform(.08, .13), UPZ, "autumn", R.uniform(-.1, .1), flag=PLAIN)


# ---------------------------------------------------------------- stone and wood
def ruined(length, hi, lo):
    ph = R.uniform(0, 6)
    return lambda x: lo + (hi - lo) * (.5 + .5 * math.cos(x / length * 3.6 + ph)) * (1 if x < length * .8 else .55)


def props():
    for k, r, h in (("l_a", 1.5, .8), ("l_b", 1.25, .85), ("m_a", .8, .8), ("m_b", .72, .7), ("s_a", .48, .7), ("s_b", .4, .6)):
        with piece(f"rock_{k}"):
            rock(0, 0, r, h)
    with piece("log"):
        pts = wobble(P(-2.1, .5, .5), P(2.1, -.5, .42), .52, .44, 6, .15, 10, .02)
        with ramp("bone", -.1):
            lathe("wood", [(.36, 0), (.36, .03)], 10, (0, 0, 0), c=pts[-1] - Vector((0, 0, .01)))
        wobble(pts[2] + UPZ * .3, pts[2] + UPZ * 1.5 + RT * .5, .16, .05, 4, .1, 6)
        for k in (1, 3, 4):
            leafball(pts[k] + UPZ * .42, (.5, .4, .2), 16, .17, "grass", .02, core=False)
    with piece("stump"):
        with ramp("bark", -.04):
            lathe("wood", [(1.05, 0), (.84, .3), (.8, .95)], 12, (0, 0, 0))
        for q, z, nm, o in ((.78, .96, "wood", .16), (.56, .975, "wood", .02), (.5, .985, "wood", .18), (.26, .995, "wood", 0), (.2, 1.0, "wood", .2)):
            with ramp(nm, o):
                lathe("wood", [(q, z - .02), (q, z)], 12, (0, 0, 0))
        for a in range(0, 360, 60):
            c, s = math.cos(math.radians(a + 12)), math.sin(math.radians(a + 12))
            wobble(P(c * .8, s * .8, .35), P(c * R.uniform(1.6, 2.2), s * R.uniform(1.5, 2.0), -.05), .28, .06, 6, .25, 6, -.02, lift=.1)
        leafball(P(-.5, .2, .98), (.4, .3, .14), 14, .16, "grass", .02, core=False)
    with piece("arch"):
        cbox("matte", (0, -.6, .14), (4.6, 2.4, .3), kit.STONE, .07, .02)
        cbox("matte", (0, -.25, .42), (3.9, 1.7, .3), kit.STONE_L, .07, .02)
        with K.at(0, 0, .55):
            arch(2.1, 3.5, .62, .8)
            poly("dark", kit.half_round(2.1, 3.5), -.2, 0, (0, 0, 0))
            for i in range(7):
                cbox("mint", (R.uniform(-.7, .7), -.24, .5 + i * .4), (R.choice([.18, .3, .42]), .02, .1), (1, 1, 1), .005)
        for s in (-1, 1):
            with K.at(s * 2.5, -.3, .1):
                pillar(3.0 if s < 0 else 1.7, .33)
        cbox("matte", (3.3, -1.3, .22), (1.1, .7, .45), kit.STONE, .06, .03, rot=(8, 12, 34))
        with K.at(0, -.98, 4.36, s=.8):
            branch_emblem()
        leafball(P(-2.0, .9, 3.5), (.8, .8, .5), 36, .22, "fern", .02)
        leafball(P(1.4, .3, 4.3), (.7, .7, .4), 30, .2, "leaf", .04)
        for _ in range(26):
            leaf(P(-1.35 + R.uniform(-.25, .25), -1.0, R.uniform(1.4, 3.4)), .17, UPZ * .4 - RT, "leaf", R.uniform(-.1, .15))
    with piece("shrine"):
        cbox("matte", (0, 0, .16), (2.1, 1.7, .34), kit.STONE, .07, .03)
        poly("matte", [(-.62, .3), (.62, .3), (.68, 1.9), (.4, 2.45), (0, 2.62), (-.42, 2.4), (-.68, 1.8)], -.28, .28, kit.STONE_L)
        with K.at(0, -.33, 1.5, s=1.05):
            branch_emblem(mat="mint", col=(1, 1, 1))
    for k, w, d in (("a", 1.45, 1.0), ("b", 1.2, .95), ("c", .9, .75)):
        with piece(f"slab_{k}"):
            cbox("matte", (0, 0, .03), (w, d, .16), kit.STONE_L, .05, .05, rot=(R.uniform(-3, 3), R.uniform(-3, 3), 0))
    with piece("chest"):
        with K.at(s=1.12):
            chest()
    with piece("crate"):
        crate(.85)
    with piece("pot"):
        with K.at(s=.8):
            pot()
    with piece("core"):
        lathe("mint", [(.01, -.42), (.26, 0), (.17, .2), (.01, .4)], 6, (0, 0, 0))
    with piece("pillar_tall"):
        pillar(4.4, .42)
        leafball(P(-.1, 0, 4.5), (.6, .5, .25), 18, .2, "fern", .02, core=False)
    with piece("pillar_broken"):
        pillar(1.9, .42)
        ico("matte", (1.0, -.5, .2), (.34, .28, .24), kit.STONE, 1, .1)
    with piece("pillar_fallen"):
        for i, (y, a) in enumerate(((0, 0), (1.05, 3), (2.2, -7), (3.5, 12))):
            with K.at(.12 * i * (-1) ** i, y - 1.6, .42, rx=-90, ry=0, rz=a):
                lathe("matte", [(.38, 0), (.42, .05), (.42, .9), (.38, .95)], 8, kit.STONE if i % 2 else kit.STONE_L, vary=.1)
        cbox("matte", (.1, -2.3, .34), (1.25, .4, 1.15), kit.STONE_L, .05, .02, rot=(6, 10, 4))
    with piece("wall_a"):
        with K.at(-2.4, 0, 0):
            wall(4.8, ruined(4.8, 3.1, 1.0))
        leafball(P(-1.5, 1.2, 1.7), (.8, .5, .5), 34, .2, "fern", .02, core=False)
        for _ in range(18):
            x = R.uniform(-2, .5)
            leaf(Vector((x, -.12, R.uniform(.4, 2.0))), .17, UPZ * .5 - FW, "leaf", R.uniform(-.1, .12))
    with piece("wall_b"):
        with K.at(-1.6, 0, 0):
            wall(3.2, ruined(3.2, 2.2, .7))
        ico("matte", (1.9, -.6, .22), (.42, .34, .28), kit.STONE_L, 1, .12)
        ico("matte", (1.4, -1.0, .14), (.24, .2, .18), kit.STONE, 1, .12)
    with piece("lantern"):
        cbox("matte", (0, 0, .12), (.85, .85, .26), kit.STONE, .05, .02)
        lathe("matte", [(.2, .2), (.15, .5), (.15, 1.0), (.26, 1.16)], 8, kit.STONE_L)
        with ramp("lamp"):
            cbox("fire", (0, 0, 1.56), (.72, .72, .66), (1, 1, 1), .02)
        with ramp("steel", -.22):                            # iron, so moss leaves it alone
            cbox("matte", (0, 0, 1.19), (.94, .94, .13), kit.STONE, .03)
            for x, y in ((-1, -1), (1, -1), (-1, 1), (1, 1)):
                cbox("matte", (x * .39, y * .39, 1.56), (.12, .12, .66), kit.STONE_D, .01)
            lathe("matte", [(.86, 1.88), (.78, 1.98), (.2, 2.36), (.09, 2.42), (.09, 2.58), (0, 2.6)], 4, kit.STONE_L, phase=.5)
    with piece("signpost"):
        with K.at(rz=45, s=1.25):                            # the boards face the viewer
            cbox("wood", (0, 0, .85), (.17, .17, 1.75), kit.WOOD_D, .02, .01, rot=(0, 3, 0))
            for z, s, a in ((1.40, 1, 4), (.93, -1, -5)):
                with K.at(0, -.12, z, ry=a), ramp("wood", .12):
                    poly("wood", [(-.5 * s, -.19), (.42 * s, -.19), (.72 * s, 0), (.42 * s, .19), (-.5 * s, .19)][::s], -.05, .05, kit.WOOD_L)
        leafball(P(0, -.1, .1), (.4, .3, .2), 12, .17, "grass", .02, core=False)
    with piece("bridge"):                                    # runs along x, 6 units long
        for i in range(15):
            x = (i - 7) * .43
            z = .36 - .30 * (x / 3.1) ** 2
            if i == 10:
                continue                                     # one plank is missing
            cbox("wood", (x, R.uniform(-.06, .06), z), (.39, 2.1 + R.uniform(-.12, .12), .13), kit.WOOD_L if i % 3 else kit.WOOD, .02, .015, rot=(R.uniform(-3, 3), 0, R.uniform(-2, 2)))
        for s in (-1, 1):
            with ramp("wood", -.28):
                tube("wood", [(x, s * .8, .20 - .30 * (x / 3.1) ** 2) for x in (-3.1, -1.5, 0, 1.5, 3.1)], [.13] * 5, 6, (0, 0, 0))
            for x in (-3.0, 0, 3.0):
                cbox("wood", (x, s * 1.08, .5 - .2 * (x / 3) ** 2), (.17, .17, 1.25), kit.WOOD_D, .02)
            with ramp("bone", -.24):
                for x in (-3.0, 0):
                    tube("matte", [(x + 3 * t, s * 1.08, (.95 if x else 1.08) + ((.13 if x else -.13) * t) - .22 * math.sin(math.pi * t)) for t in (0, .2, .4, .6, .8, 1)], [.045] * 6, 5, (0, 0, 0))


# ---------------------------------------------------------------- foreground: branches and vines placed in screen units
def frames():
    with piece("frame_branch_high"):
        branch(P(19, 1, 12.0), P(6.4, -2.4, 10.4), .5, "autumn", .04, 15)
    with piece("frame_branch_mid"):
        branch(P(18.5, -3, 8.6), P(11.2, -5.6, 7.6), .34, "autumn", -.02, 9)
    with piece("frame_branch_green"):
        branch(P(19, -2, 11.6), P(8.8, -1.6, 11.6), .42, "leaf", -.04, 15, .3)
    with piece("frame_branch_low"):
        branch(P(18, -13, 1.0), P(10.0, -13.4, 3.0), .36, "autumn", -.06, 8)
    with piece("frame_vines"):
        for u, z0, L in ((13.8, 11.6, 3.4), (12.9, 11.6, 2.0), (10.9, 11.4, 2.7)):
            for i in range(int(L / .16)):
                leaf(P(u + .12 * math.sin(i * .7), -2, z0 - i * .16), .12, UPZ, "leaf", -.22 + R.uniform(-.1, .1), flag=SWAY)


def build():
    plants()
    props()
    frames()
