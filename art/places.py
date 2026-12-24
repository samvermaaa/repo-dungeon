"""Places: the village, the boss's lair, and landmarks for the forest."""
import math

from mathutils import Vector

import kit
from kit import K, R, cbox, crate, ico, lathe, pillar, poly, tube, wall  # noqa: F401
from forest import ruined
from shapes import *  # noqa: F401,F403


def roof(L, W, z0, z1, name, off):
    """Rows of shingles on both sides of a ridge along x."""
    run, rise = W / 2 + .45, z1 - z0
    a, rows = math.degrees(math.atan2(rise, run)), 6
    step = math.hypot(run, rise) / rows
    for s in (-1, 1):
        for r in range(rows):
            t = (r + .5) / rows
            y, z = s * run * (1 - t), z0 + rise * t
            for i in range(5):
                x = (i - 2 + (.25 if r % 2 else -.25)) * L / 5
                with ramp(name, off + R.uniform(-.10, .10) - .10 * (r % 2)):
                    cbox("wood", (x, y, z + .05 * (r % 2)), (L / 5 + .02, step * 1.18, .17), kit.WOOD, .02, .01, rot=(-s * a, 0, R.uniform(-1, 1)))
    with ramp("bark", .06):
        tube("wood", [(-L / 2 - .2, 0, z1 + .06), (0, 0, z1 + .02), (L / 2 + .2, 0, z1 + .06)], [.16] * 3, 6, (0, 0, 0))


def window(x, z, w=.72, h=.78):
    """On a wall whose outside faces -y."""
    with ramp("lamp"):
        cbox("fire", (x, -.06, z), (w, .06, h), (1, 1, 1), .01)
    with ramp("bark", .02):
        for dx in (-w / 2, 0, w / 2):
            cbox("wood", (x + dx, -.10, z), (.09, .1, h + .14), kit.WOOD_D, .01)
        for dz in (-h / 2, 0, h / 2):
            cbox("wood", (x, -.10, z + dz), (w + .16, .1, .09), kit.WOOD_D, .01)


def cottage(L, W, H, top, tiles, off, chimney):
    cbox("matte", (0, 0, .2), (L + .3, W + .3, .42), kit.STONE, .06, .02)
    with ramp("bone", -.12):
        cbox("matte", (0, 0, H / 2 + .2), (L, W, H - .1), kit.STONE_L, .02)
        for s in (-1, 1):
            with K.at(s * (L / 2 - .1), 0, 0, rz=90):
                poly("matte", [(-W / 2, H), (W / 2, H), (0, top - .2)], -.08, .08, kit.STONE_L)
    with ramp("bark", .04):                                  # timber frame
        for x in (-L / 2, -L * .18, L * .2, L / 2):
            cbox("wood", (x, -W / 2 - .03, H / 2 + .2), (.2, .14, H), kit.WOOD_D, .02, .01)
        for y in (-W / 2, 0, W / 2):
            cbox("wood", (L / 2 + .03, y, H / 2 + .2), (.14, .2, H), kit.WOOD_D, .02, .01)
        for z in (.48, H):
            cbox("wood", (0, -W / 2 - .03, z), (L + .2, .16, .19), kit.WOOD_D, .02, .01)
            cbox("wood", (L / 2 + .03, 0, z), (.16, W + .2, .19), kit.WOOD_D, .02, .01)
        for s in (-1, 1):
            cbox("wood", (L / 2 + .04, s * W * .25, (H + top) / 2), (.13, W * .56, .16), kit.WOOD_D, .02, .01, rot=(-s * math.degrees(math.atan2(top - H, W / 2)), 0, 0))
    with K.at(L * .01, -W / 2 - .08, 0):                     # door
        with ramp("wood", -.06):
            for i in range(4):
                cbox("wood", (-.48 + i * .32, -.02, 1.34), (.31, .1, 1.9), kit.WOOD, .015, .01)
        with ramp("bark", .0):
            cbox("wood", (0, -.05, 2.36), (1.6, .18, .2), kit.WOOD_D, .02)
        dome((.42, -.13, 1.3), .08, "gold", .1, 2)
        cbox("matte", (0, -.42, .18), (1.5, .7, .24), kit.STONE_L, .05, .02)
    with K.at(L * .35, -W / 2, 0):
        window(0, 1.62)
    with K.at(L / 2, 0, 0, rz=90):
        window(-W * .25, 1.62)
        window(W * .25, 1.62)
        window(0, H + .55, .5, .5)
    roof(L + .7, W, H - .1, top, tiles, off)
    if chimney:
        cbox("matte", (-L * .28, W * .16, top - .1), (.62, .62, 1.7), kit.STONE, .05, .02)
        cbox("matte", (-L * .28, W * .16, top + .78), (.78, .78, .18), kit.STONE_L, .04, .01)


def village():
    with piece("house_a"):
        cottage(4.6, 3.6, 2.9, 5.1, "autumn", -.30, True)
        leafball(P(2.9, -1.0, .4), (.6, .5, .5), 26, .22, "leaf", .04)
    with piece("house_b"):
        cottage(3.8, 3.2, 2.7, 4.8, "blue", -.34, False)
        leafball(P(-2.4, -1.6, .35), (.55, .5, .45), 24, .22, "leaf", .04)
    with piece("house_ruin"):
        cbox("matte", (0, 0, .14), (4.8, 3.8, .3), kit.STONE, .08, .03)
        with K.at(-2.3, 1.7, .2):
            wall(4.6, ruined(4.6, 2.9, 1.2))
        with K.at(-2.1, -1.7, .2, rz=90):
            wall(3.4, ruined(3.4, 2.4, .8))
        with K.at(.4, -1.75, .2):
            wall(1.9, ruined(1.9, 1.3, .5))
        for a, b, r in (((-1.8, -1.2, .3), (1.2, .9, 2.3), .15), ((-.9, .9, .3), (2.2, -.9, .7), .14), ((1.7, 1.2, .3), (1.5, 1.3, 2.6), .16)):
            with ramp("bark", -.16):
                tube("wood", [a, b], [r, r], 6, (0, 0, 0))
        for u, v, q in ((-1.6, -.2, .7), (1.4, .8, .6), (.4, -1.4, .5)):
            leafball(P(u, v, .5), (q, q * .8, q * .6), 26, .22, "fern", .02)
    with piece("well"):
        with K.at(0, 0, 0):
            for i in range(10):
                a = 6.28318 * i / 10
                for k in range(3):
                    cbox("matte", (math.cos(a + k * .31) * .92, math.sin(a + k * .31) * .92, .2 + k * .32), (.34, .56, .31), kit.STONE_L if (i + k) % 3 else kit.STONE, .05, .02, rot=(0, 0, math.degrees(a + k * .31)))
            with ramp("dark"):
                lathe("dark", [(.76, .74), (.0, .76)], 12, (0, 0, 0))
        with ramp("wood", -.14):
            for s in (-1, 1):
                cbox("wood", (s * .86, 0, 1.55), (.16, .16, 2.1), kit.WOOD_D, .02)
            tube("wood", [(-.95, 0, 2.2), (.95, 0, 2.2)], [.08, .08], 6, (0, 0, 0))
            cbox("wood", (.1, 0, 1.40), (.34, .34, .36), kit.WOOD, .03)
        with ramp("bone", -.2):
            tube("matte", [(.1, 0, 2.2), (.1, 0, 1.5)], [.035, .035], 5, (0, 0, 0))
        for s in (-1, 1):
            for r in range(3):
                with ramp("autumn", -.30 - .08 * (r % 2)):
                    cbox("wood", (0, s * (.72 - r * .26), 2.56 + r * .20), (2.4, .38, .12), kit.WOOD, .02, .01, rot=(-s * 38, 0, 0))
    with piece("fence"):                                     # runs along x, three units long
        with ramp("wood", -.04):
            for x in (-1.4, 0, 1.4):
                cbox("wood", (x, 0, .55), (.2, .2, 1.2 + R.uniform(-.1, .1)), kit.WOOD_L, .03, .01, rot=(0, R.uniform(-4, 4), 0))
            for z in (.42, .86):
                cbox("wood", (0, -.04, z), (3.1, .11, .15), kit.WOOD, .02, .01, rot=(0, R.uniform(-2, 2), 0))
    with piece("flag"):                                      # a tick: the tests pass
        with ramp("wood", -.1):
            tube("wood", [(0, 0, 0), (0, 0, 4.6)], [.1, .07], 7, (0, 0, 0))
        dome((0, 0, 4.66), .13, "gold", .1, 2)
        with K.at(0, 0, 0, rz=45):
            with ramp("fern", .02):
                poly("cloth", [(.08, 3.1), (1.0, 3.24), (1.95, 3.06), (1.95, 4.26), (1.0, 4.46), (.08, 4.34)], -.03, .03, (0, 0, 0))
            for a, b in (((.52, 3.74), (.88, 3.42)), ((.88, 3.42), (1.52, 4.10))):
                limb([(a[0], -.06, a[1]), (b[0], -.06, b[1])], [.09, .09], "petal", 0, 6, 1)
        cbox("matte", (0, 0, .1), (.6, .6, .22), kit.STONE, .05, .02)
    with piece("plinth"):                                    # under a statue
        cbox("matte", (0, 0, .16), (3.3, 3.3, .34), kit.STONE, .08, .03)
        cbox("matte", (0, 0, .46), (2.7, 2.7, .34), kit.STONE_L, .07, .02)


def landmarks():
    for k, h, w in (("a", 3.0, .72), ("b", 2.1, .6)):
        with piece(f"menhir_{k}"):
            with ramp("stone", .02):
                ico("matte", (0, 0, h * .42), (w, w * .72, h * .6), (0, 0, 0), 2, .07)
            with K.at(0, 0, 0, rz=45):                       # a worn sign, facing the viewer
                for x, z, q, e in ((0, h * .62, .1, .5), (-.14, h * .46, .3, .09), (.12, h * .34, .24, .09)):
                    cbox("mint", (x, -w * .84, z), (q, .09, e), (1, 1, 1), .01)
            leafball(P(-.2, -.4, .2), (w, w * .6, .3), 16, .18, "grass", .02, core=False)
    with piece("campfire"):
        for i in range(9):
            a = 6.28318 * i / 9
            rock(math.cos(a) * .95, math.sin(a) * .85, .24, .8)
        for a in (20, 80, 140):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            with ramp("bark", -.1):
                tube("wood", [P(-c * .62, -s * .62, .12), P(c * .62, s * .62, .3)], [.13, .11], 6, (0, 0, 0))
        for x, y, h, n in ((0, 0, 1.3, "lamp"), (-.22, .1, .9, "lamp"), (.24, -.05, .8, "lamp")):
            spin([(.02, .12), (.26, .3), (.2, .3 + h * .4), (.05, .2 + h * .8), (0, .2 + h)], n, 0, 7, P(x, y, .05))
    with piece("tent"):
        for s in (-1, 1):
            with ramp("bone", -.24 if s < 0 else -.3):
                vs = [(-1.5, s * 1.45, 0), (1.5, s * 1.45, 0), (1.35, 0, 2.3), (-1.35, 0, 2.3)]
                K.add("cloth", vs + [(x, y - s * .06, z - .05) for x, y, z in vs], [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], (0, 0, 0))
            with ramp("red", -.2):
                vs = [(-.4, s * 1.47, .02), (.4, s * 1.47, .02), (.4, s * .02, 2.33), (-.4, s * .02, 2.33)]
                K.add("cloth", vs, [[0, 1, 2, 3]], (0, 0, 0))
        with K.at(1.33, 0, 0, rz=90), ramp("dark"):
            poly("dark", [(-1.2, .02), (1.2, .02), (0, 2.1)], -.03, .03, (0, 0, 0))
        with ramp("wood", -.1):
            for x in (-1.45, 1.45):
                tube("wood", [(x, 0, 0), (x, 0, 2.55)], [.08, .07], 6, (0, 0, 0))


def lair():
    for k, n, q in (("a", 7, 1.0), ("b", 5, .72)):
        with piece(f"crystal_{k}"):
            for i in range(n):
                a, d = 6.28318 * i / n + R.uniform(-.3, .3), R.uniform(.25, .8) * q * (0 if i == 0 else 1)
                h, w, tip = R.uniform(1.1, 2.0) * q * (1.6 if i == 0 else 1), R.uniform(.22, .32) * q, "error" if i % 2 == 0 else "shell"
                p = P(math.cos(a) * d, math.sin(a) * d)
                with K.at(p.x, p.y, 0, rx=math.sin(a) * 18 * (i > 0) * -1, ry=math.cos(a) * 24 * (i > 0)):
                    with ramp("shell", .06):
                        lathe("matte", [(w * .8, -.1), (w, h * .5)], 5, (0, 0, 0))
                    with ramp(tip, 0 if tip == "error" else .2):
                        lathe("ruby", [(w, h * .5), (w * .7, h * .74), (.0, h)], 5, (0, 0, 0))
    with piece("ribs"):                                      # what is left of an even bigger file
        limb([(-2.4, 0, .2), (-1, .1, .34), (.6, 0, .3), (2.4, -.1, .14)], [.24, .3, .28, .16], "bone", -.14)
        for i, x in enumerate((-1.7, -.8, .1, 1.0)):
            for s in (-1, 1):
                h = 2.3 - i * .32
                limb([(x, 0, .3), (x + .1, s * 1.0, h * .7), (x + .2, s * .9, h), (x + .25, s * .35, h * 1.12)], [.15, .15, .12, .03], "bone", -.12)
    with piece("skull"):
        dome((0, .2, .72), (.78, .82, .70), "bone", -.06)
        dome((0, -.55, .42), (.50, .50, .36), "bone", -.10)
        for s in (-1, 1):
            with ramp("dark"):
                dome((s * .34, -.50, .84), (.20, .22, .22), "dark", 0, 2)
            dome((s * .34, -.64, .84), (.07, .08, .08), "error", 0, 2)
            limb([(s * .6, .3, 1.1), (s * 1.2, .4, 1.5), (s * 1.3, .1, 2.1)], [.2, .14, .02], "bone", -.14)


def build():
    village()
    landmarks()
    lair()
