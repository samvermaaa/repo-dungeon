"""Everyone who moves: the hero, the monsters and the village folk."""
import math

from mathutils import Vector

import kit
from kit import K, R, arch, arcblock, branch_emblem, cbox, chest, crate, ico, lathe, pillar, poly, pot, tube, wall  # noqa: F401
from shapes import *  # noqa: F401,F403


# ---------------------------------------------------------------- characters, drawn for about 45 pixels tall
def hero():
    with part("hero.body"):
        spin([(.10, .34), (.37, .38), (.35, .56), (.29, .76), (.33, .92), (.25, 1.05), (.1, 1.12)], "blue", .04, sy=.86)
        spin([(.33, .62), (.37, .65), (.355, .75), (.31, .78)], "gold", .02, sy=.88)
        for s in (-1, 1):
            dome((s * .37, 0, .98), (.2, .21, .17), "steel", .02)
    with part("hero.head", (0, 0, 1.08)):
        spin([(.20, 1.02), (.45, 1.08), (.53, 1.26), (.53, 1.48), (.45, 1.74), (.27, 1.91), (.0, 1.97)], "steel", .02)
        spin([(.46, 1.03), (.55, 1.06), (.56, 1.16), (.50, 1.20)], "gold", 0)
        with ramp("dark"):
            arcblock("dark", 0, 0, .40, .56, -148, -32, 1.30, 1.56, (0, 0, 0), .02, 0)
        for s in (-1, 1):
            a = math.radians(-90 + s * 21)
            with K.at(.565 * math.cos(a), .565 * math.sin(a), 1.43, rz=s * 21):
                cbox("mint", (0, 0, 0), (.13, .05, .17), (1, 1, 1), .01)
        cbox("metal", (0, -.50, 1.68), (.11, .12, .26), kit.GOLD, .03, rot=(-14, 0, 0))
        n, out, inn = 14, [], []
        for i in range(n + 1):
            f, h = math.radians(-34 + 158 * i / n), .30 * math.sin(math.pi * (i + 1.4) / (n + 2.6)) ** .7 + (.035 if i % 2 else 0)
            out.append((math.sin(f) * (.50 + h), 1.45 + math.cos(f) * (.52 + h)))
            inn.append((math.sin(f) * .46, 1.45 + math.cos(f) * .48))
        with K.at(rz=90), ramp("red", .06):
            poly("cloth", out + inn[::-1], -.10, .10, (0, 0, 0))
    with part("hero.cape", (0, .2, 1.06)):
        nx, nz = 6, 6
        for k in range(nz):
            for i in range(nx):
                def at(i, k):
                    u, t = i / nx - .5, k / nz
                    return (u * (.62 + .5 * t), .25 + .34 * t ** 1.3 + .06 * math.cos(u * 13) * t - .2 * abs(u), 1.08 - .86 * t)
                o = (-.16 if i % 2 else .02) - .04 * k
                a, b, c, d = at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)
                m = (-.3, .8, .5)
                smooth([a, b, c], [m] * 3, "red", o)
                smooth([a, c, d], [m] * 3, "red", o)
    for s, nm in ((-1, "hero.legL"), (1, "hero.legR")):
        with part(nm, (s * .16, 0, .5)):
            limb([(s * .16, 0, .52), (s * .16, 0, .36), (s * .16, 0, .2)], [.12, .11, .10], "steel", -.10)
            dome((s * .16, -.07, .12), (.14, .21, .13), "steel", -.24)
    with part("hero.arm", (.40, 0, .96)):
        limb([(.40, 0, .94), (.54, -.10, .76), (.50, -.38, .78)], [.12, .11, .10], "steel", .02)
        dome((.50, -.44, .79), .13, "steel", -.12)
        with K.at(.50, -.46, .80, rx=38, ry=8):
            cbox("metal", (0, 0, -.16), (.11, .11, .13), kit.GOLD, .02)
            cbox("metal", (0, 0, .15), (.46, .12, .11), kit.GOLD, .03)
            for sx, o in ((-1, .30), (1, -.02)):
                pts = [(0, .2), (sx * .135, .2), (sx * .135, 1.08), (0, 1.42)]
                for y in (-.03, .03):
                    q = [(x, y, z) for x, z in pts]
                    smooth([q[0], q[1], q[2]], [(-.6, -.6, .8)] * 3, "steel", o)
                    smooth([q[0], q[2], q[3]], [(-.6, -.6, .8)] * 3, "steel", o)
    with part("hero.shield", (-.40, 0, .94)):
        limb([(-.40, 0, .94), (-.52, -.12, .76), (-.42, -.36, .74)], [.12, .11, .10], "steel", .02)
        with K.at(-.42, -.50, .70, rz=-16):
            o = [(-.36, .36), (0, .43), (.36, .36), (.35, -.04), (.21, -.35), (0, -.54), (-.21, -.35), (-.35, -.04)]
            poly("metal", o, -.05, .03, kit.GOLD)
            with ramp("blue", .05):
                poly("cloth", [(x * .78, z * .78) for x, z in o], -.09, 0, (0, 0, 0))
            for x, z, w, h in ((-.08, -.02, .07, .40), (.05, .03, .20, .07), (.12, .10, .07, .14), (-.08, .19, .13, .11), (-.08, -.22, .13, .11), (.12, .19, .13, .11)):
                cbox("metal", (x, -.11, z), (w, .04, h), kit.GOLD, .008)


def beetle():
    with part("bug.body"):
        dome((0, .42, .48), (.74, .92, .38), "shell", -.22)
        dome((0, .50, .68), (.84, 1.04, .62), "shell", .0, 4)
        dome((0, .52, .70), (.05, 1.04, .635), "error")
        for s in (-1, 1):
            for x, y, q in ((.40, .02, .12), (.47, .50, .15), (.37, .98, .11)):
                z = .68 + .62 * math.sqrt(max(0, 1 - (x / .84) ** 2 - ((y - .5) / 1.04) ** 2))
                dome((s * x, y, z - .03), (q, q * 1.15, q * .7), "error", sub=2)
        dome((0, -.46, .68), (.66, .40, .48), "shell", .10)
        for s in (-1, 1):
            limb([(s * .46, -.46, 1.0), (s * .60, -.54, 1.22), (s * .56, -.62, 1.42)], [.13, .08, .015], "bone", -.14)
    with part("bug.head", (0, -.66, .62)):
        dome((0, -.96, .60), (.47, .38, .38), "shell", .05)
        for s in (-1, 1):
            dome((s * .27, -1.17, .80), (.215, .17, .21), "error", sub=2)
            with ramp("dark"):
                dome((s * .22, -1.325, .80), (.05, .04, .10), "dark", 0, 2)
            dome((s * .27 + .06, -1.32, .90), (.042, .04, .042), "petal", .2, 2)
            limb([(s * .03, -1.33, .90), (s * .24, -1.24, 1.03), (s * .52, -1.02, 1.16)], [.07, .10, .06], "shell", -.02)
            limb([(s * .15, -1.0, .95), (s * .42, -1.2, 1.34), (s * .74, -1.3, 1.42)], [.035, .03, .028], "shell", .05)
            dome((s * .76, -1.3, 1.42), .065, "error", sub=2)
    for s, nm in ((-1, "bug.jawL"), (1, "bug.jawR")):
        with part(nm, (s * .2, -1.12, .48)):
            limb([(s * .18, -1.10, .48), (s * .55, -1.38, .50), (s * .60, -1.74, .54), (s * .36, -2.04, .56), (s * .10, -2.10, .56)], [.15, .15, .12, .08, .015], "bone", -.12)
            limb([(s * .57, -1.62, .53), (s * .30, -1.68, .54)], [.085, .012], "bone", -.12)
    for s, side in ((-1, "L"), (1, "R")):
        for i, (y0, yk, y1) in enumerate(((-.62, -.86, -1.06), (-.12, -.06, -.02), (.42, .78, 1.12))):
            with part(f"bug.leg{side}{i}", (s * .5, y0, .56)):
                limb([(s * .45, y0, .54), (s * 1.02, yk, .98), (s * 1.24, (yk + y1) / 2, .5), (s * 1.42, y1, 0)], [.14, .12, .085, .02], "shell", -.04)
                dome((s * 1.0, yk, .97), .135, "shell", .12, 2)


def wisp():
    with piece("wisp"):
        spin([(.0, .0), (.30, .03), (.37, .18), (.34, .42), (.22, .66), (.08, .79), (0, .81)], "bone", .14, 16)
        for s in (-1, 1):
            with ramp("dark"):
                cbox("dark", (s * .145, -.36, .40), (.10, .08, .19), (0, 0, 0), .005)
            dome((s * .25, -.29, .25), (.065, .05, .045), "red", .3, 2)
        for d, o in ((.16, .16), (-.13, .02)):
            c, t = Vector((d, 0, .93)), Vector((d * 1.6, 0, .13))
            smooth([(0, 0, .78), c + Vector((0, 0, .1)), c + t], [(0, -.4, 1)] * 3, "fern", o)
            smooth([(0, 0, .78), c + t, c + Vector((d, 0, -.06))], [(0, -.4, 1)] * 3, "fern", o - .1)


def centipede():
    with part("pede.body"):
        dome((0, .08, .56), (.56, .56, .44), "red", .02)
        dome((0, .38, .56), (.44, .30, .36), "gold", -.12)
        for s in (-1, 1):
            dome((s * .27, -.34, .74), (.19, .15, .18), "error", sub=2)
            with ramp("dark"):
                dome((s * .25, -.475, .74), (.045, .04, .085), "dark", 0, 2)
            limb([(s * .16, -.22, .92), (s * .42, -.62, 1.34), (s * .92, -.98, 1.40)], [.05, .042, .03], "gold", -.04)
            dome((s * .94, -1.0, 1.40), .065, "error", sub=2)
    for s, nm in ((-1, "pede.jawL"), (1, "pede.jawR")):
        with part(nm, (s * .2, -.34, .42)):
            limb([(s * .2, -.32, .42), (s * .46, -.62, .42), (s * .36, -.94, .44), (s * .07, -1.02, .44)], [.12, .11, .08, .012], "bone", -.08)
    for nm in ("link", "tail"):
        with part(f"{nm}.body"):
            dome((0, 0, .52), (.52, .46, .40), "red", -.06)
            dome((0, .02, .62), (.40, .40, .36), "red", .14)
            dome((0, .34, .54), (.40, .16, .30), "gold", -.14, 2)
            dome((0, -.02, .93), (.12, .16, .09), "error", sub=2)
            if nm == "tail":
                for s in (-1, 1):
                    limb([(s * .16, .3, .50), (s * .46, .86, .62), (s * .30, 1.42, .90)], [.11, .08, .012], "bone", -.12)
        for s, k in ((-1, "L"), (1, "R")):
            with part(f"{nm}.leg{k}", (s * .38, 0, .5)):
                limb([(s * .36, 0, .48), (s * .84, -.08, .74), (s * 1.08, .06, .02)], [.10, .08, .018], "gold", -.10)


CW, CD, CH = 1.35, 0.95, 0.58                                # the chest: width, depth, height


def coffer_box(inside):
    cbox("wood", (0, 0, .06), (CW, CD, .12), kit.WOOD_D, .02)
    for s in (-1, 1):
        for i in range(3):
            cbox("wood", (0, s * CD / 2, .1 + i * .19), (CW, .07, .18), kit.WOOD_L, .018, .012)
            cbox("wood", (s * CW / 2, 0, .1 + i * .19), (.07, CD, .18), kit.WOOD, .018, .012)
        for x in (-.6, .6):
            cbox("metal", (x, s * (CD / 2 + .035), CH / 2), (.14, .05, CH + .04), kit.GOLD, .015)
        cbox("metal", (s * CW / 2, 0, CH - .02), (.12, CD + .1, .09), kit.GOLD, .02)
        cbox("metal", (0, s * CD / 2, CH - .02), (CW + .1, .12, .09), kit.GOLD, .02)
    inside()


def coffer_lid():
    """Closed, with the hinge along the back edge."""
    n = 7
    with K.at(0, CD / 2, CH + .02):
        def shell(x0, x1, ra, rb, mat, col):
            for i in range(n):
                a0, a1 = math.pi * i / n, math.pi * (i + 1) / n
                p = [(-CD / 2 + r * math.cos(a), r * .82 * math.sin(a)) for r, a in ((ra, a0), (rb, a0), (rb, a1), (ra, a1))]
                vs = [(x0, y, z) for y, z in p] + [(x1, y, z) for y, z in p]
                K.add(mat, vs, [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], col)
        shell(-CW / 2, CW / 2, CD / 2 - .07, CD / 2 + .02, "wood", kit.WOOD_L)
        for x in (-.6, .6):
            shell(x - .07, x + .07, CD / 2 - .02, CD / 2 + .07, "metal", kit.GOLD)
        for s in (-1, 1):
            pts = [(-CD / 2 + (CD / 2) * math.cos(math.pi * i / n), (CD / 2) * .82 * math.sin(math.pi * i / n)) for i in range(n + 1)]
            vs = [(s * CW / 2, y, z) for y, z in pts] + [(s * (CW / 2 - .06), y, z) for y, z in pts]
            m = len(pts)
            K.add("wood", vs, [list(range(m)), list(range(m, 2 * m))] + [[i, (i + 1) % m, m + (i + 1) % m, m + i] for i in range(m)], kit.WOOD)
    cbox("metal", (0, -CD / 2 - .07, CH + .02), (.26, .08, .30), kit.GOLD, .03)
    with ramp("dark"):
        cbox("dark", (0, -CD / 2 - .12, CH), (.07, .03, .13), (0, 0, 0), .005)


def chests():
    hinge = (0, CD / 2, CH + .02)

    def gold():
        dome((0, 0, CH - .08), (.56, .36, .24), "gold", .06, 2)
        for x, y, m in ((-.3, -.12, "error"), (.28, -.1, "mint"), (.04, .12, "error"), (-.08, -.2, "mint")):
            lathe("ruby" if m == "error" else m, [(.01, -.08), (.09, .02), (.05, .08)], 6, (1, 1, 1), c=(x, y, CH + .13))

    def mouth():
        with ramp("dark"):
            cbox("dark", (0, 0, CH - .16), (CW - .12, CD - .12, .1), (0, 0, 0), .01)
        for i in range(5):
            x = -.48 + i * .24
            limb([(x, -CD / 2 + .02, CH - .02), (x, -CD / 2 - .02, CH + .24)], [.085, .008], "bone", .08, 6, 2)
        for s in (-1, 1):
            for y in (-.2, .1):
                limb([(s * (CW / 2 - .03), y, CH - .02), (s * CW / 2, y, CH + .2)], [.075, .008], "bone", .0, 6, 2)
    with part("coffer.body"):
        coffer_box(gold)
    with part("coffer.lid", hinge):
        coffer_lid()
    with part("mimic.body"):
        coffer_box(mouth)
    with part("mimic.lid", hinge):
        coffer_lid()
        with ramp("dark"):
            cbox("dark", (0, 0, CH + .06), (CW - .12, CD - .12, .06), (0, 0, 0), .01)
        for i in range(4):
            x = -.36 + i * .24
            limb([(x, -CD / 2 + .04, CH + .06), (x, -CD / 2 + .0, CH - .2)], [.08, .008], "bone", .12, 6, 2)
        for s in (-1, 1):
            dome((s * .30, -CD / 2 + .02, CH + .34), (.17, .13, .17), "error", sub=2)
            with ramp("dark"):
                dome((s * .27, -CD / 2 - .10, CH + .34), (.045, .04, .10), "dark", 0, 2)
    with part("mimic.tongue", (0, 0, CH - .08)):
        limb([(0, .1, CH - .06), (.02, -.45, CH + .06), (.10, -.86, CH - .18), (.16, -1.02, CH - .44)], [.17, .18, .15, .05], "red", .26)
    for s, k in ((-1, "L"), (1, "R")):
        with part(f"mimic.foot{k}", (s * .42, 0, .1)):
            for y in (-.34, .32):
                dome((s * .46, y - .06, .02), (.17, .22, .12), "wood", -.16, 2)


def boss():
    """The biggest file: a crowned beetle whose wing-cases open to show the glowing core."""
    with part("boss.body"):
        dome((0, .42, .46), (.80, 1.0, .40), "shell", -.24)
        dome((0, .56, .72), (.70, .92, .44), "shell", -.34)
        for y in (.06, .42, .78, 1.12):                      # ribs under the wings
            limb([(-.56, y, .84), (-.3, y, 1.12), (0, y, 1.20), (.3, y, 1.12), (.56, y, .84)], [.06, .07, .08, .07, .06], "bone", -.18, 7, 3)
        lathe("mint", [(.01, 1.02), (.25, 1.26), (.17, 1.42), (.01, 1.60)], 6, (0, 0, 0), c=(0, .56, 0))
        dome((0, -.48, .74), (.78, .46, .56), "shell", .08)
        for s in (-1, 1):
            limb([(s * .66, -.40, .98), (s * .98, -.36, 1.30), (s * 1.10, -.30, 1.66)], [.13, .08, .012], "error", 0, 6, 2)
    for s, nm in ((-1, "boss.wingL"), (1, "boss.wingR")):
        with part(nm, (s * .12, -.22, .92)):
            dome((0, .54, .74), (.98, 1.16, .74), "shell", .02, keep=lambda m, s=s: m.x * s > -.02 and m.z > -.13)
            for x, y, h in ((.30, .10, .52), (.62, .42, .50), (.34, .72, .62), (.58, 1.06, .42)):
                z = .74 + .74 * math.sqrt(max(0, 1 - (x / .98) ** 2 - ((y - .54) / 1.16) ** 2))
                limb([(s * x, y, z - .08), (s * (x + .16), y + .10, z + h * .55), (s * (x + .24), y + .26, z + h)], [.15, .09, .01], "error", 0, 6, 2)
            limb([(s * .03, -.52, 1.05), (s * .03, .1, 1.44), (s * .03, .6, 1.51), (s * .03, 1.2, 1.32), (s * .03, 1.62, .90)], [.05] * 5, "gold", -.06, 6, 3)
    with part("boss.head", (0, -.74, .70)):
        dome((0, -1.06, .70), (.56, .46, .46), "shell", .05)
        spin([(.30, 1.06), (.35, 1.09), (.35, 1.20), (.30, 1.22)], "gold", .04, 14, (0, -.98, 0), 1, .9)
        for i in range(7):
            a = 6.28318 * i / 7 + .22
            limb([(.31 * math.cos(a), -.98 + .28 * math.sin(a), 1.16), (.37 * math.cos(a), -.98 + .34 * math.sin(a), 1.50)], [.085, .01], "gold", .06, 6, 2)
        for s in (-1, 1):
            dome((s * .30, -1.38, .86), (.235, .17, .20), "error", sub=2)
            dome((s * .13, -1.47, .68), (.09, .07, .08), "error", sub=2)
            with ramp("dark"):
                dome((s * .25, -1.545, .86), (.055, .04, .11), "dark", 0, 2)
            limb([(s * .08, -1.50, .96), (s * .30, -1.42, 1.06), (s * .56, -1.20, 1.10)], [.07, .11, .07], "shell", -.04)
            limb([(s * .44, -1.02, .92), (s * 1.02, -1.16, 1.30), (s * 1.34, -1.52, 1.72), (s * 1.16, -1.92, 2.06)], [.15, .13, .09, .012], "bone", -.08)
            limb([(s * 1.20, -1.34, 1.52), (s * 1.58, -1.40, 1.86)], [.08, .010], "bone", -.08, 8, 3)
    for s, nm in ((-1, "boss.jawL"), (1, "boss.jawR")):
        with part(nm, (s * .22, -1.24, .52)):
            limb([(s * .20, -1.22, .52), (s * .64, -1.54, .52), (s * .70, -1.98, .54), (s * .40, -2.32, .56), (s * .10, -2.40, .56)], [.18, .18, .15, .10, .015], "bone", -.14)
            limb([(s * .66, -1.80, .54), (s * .32, -1.88, .55)], [.10, .012], "bone", -.14)
    for s, side in ((-1, "L"), (1, "R")):
        for i, (y0, yk, y1) in enumerate(((-.62, -.92, -1.16), (-.10, -.04, .02), (.52, .92, 1.30))):
            with part(f"boss.leg{side}{i}", (s * .55, y0, .58)):
                limb([(s * .5, y0, .56), (s * 1.18, yk, 1.14), (s * 1.42, (yk + y1) / 2, .6), (s * 1.62, y1, 0)], [.18, .16, .11, .025], "shell", -.04)
                dome((s * 1.16, yk, 1.13), .17, "shell", .12, 2)
                limb([(s * 1.18, yk, 1.2), (s * 1.30, yk + .06, 1.52)], [.08, .01], "error", 0, 6, 2)


def folk():
    """The people of the village. Their cloak uses the leaf ramp, so each can wear another colour."""
    with part("folk.body"):
        spin([(.10, 0), (.40, .02), (.40, .12), (.31, .46), (.22, .78), (.0, .86)], "leaf", .10, 16, sy=.9)
        spin([(.23, .72), (.30, .76), (.28, .86), (.16, .92)], "gold", .0, 14)
        dome((0, -.02, 1.08), (.31, .29, .29), "bone", .06)
        spin([(.36, .98), (.37, 1.14), (.30, 1.36), (.15, 1.62), (.03, 1.84), (0, 1.86)], "leaf", .02, 16, (0, .06, 0))
        with ramp("bone", .08):
            arcblock("matte", 0, .06, .30, .385, -140, -40, .92, 1.18, (0, 0, 0), .02, 0)
        for s in (-1, 1):
            with ramp("dark"):
                cbox("dark", (s * .115, -.335, 1.07), (.07, .05, .13), (0, 0, 0), .005)
    with part("folk.arm", (.26, 0, .70)):
        limb([(.24, 0, .70), (.42, -.20, .56), (.44, -.40, .66)], [.10, .09, .07], "leaf", .02)
        with ramp("lamp"):
            cbox("fire", (.44, -.50, .46), (.19, .19, .24), (1, 1, 1), .02)
        with ramp("steel", -.2):
            cbox("matte", (.44, -.50, .61), (.23, .23, .06), kit.STONE, .01)


def orb():
    with piece("orb"):
        dome((0, 0, .55), .34, "error", sub=2)
        dome((.12, -.16, .70), .20, "petal", .1, 2)


def shadows():
    for name, a, b in (("shade.hero", .92, .70), ("shade.bug", 2.05, 1.62), ("shade.wisp", .42, .32), ("shade.pede", .78, .62), ("shade.link", .92, .56), ("shade.tail", .92, .60),
                       ("shade.coffer", .98, .74), ("shade.mimic", 1.0, .78), ("shade.boss", 1.62, 1.28), ("shade.folk", .50, .40), ("shade.orb", .40, .32)):
        with piece(name):
            blob(0, 0, a, b)


def build():
    for make in (hero, beetle, wisp, centipede, chests, boss, folk, orb, shadows):
        make()
