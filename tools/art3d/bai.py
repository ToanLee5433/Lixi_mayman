# Hình 3D cho Chiếu bài: chân dung J Q K A 2 theo từng chất, chất bài tráng men, lưng bài chạm nổi, con dấu.
#   python3 bai.py <thư mục ra> [tên ...]   rồi  python3 bai-webp.py <thư mục ra>
import sys, os, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import tro
from tro import paint, blob, soft, lin, mix, eyes, cheek, smile

SUITS = ['bich', 'chuon', 'ro', 'co']
CLOTH = {'J': ['#1d2a4d', '#0e6b48', '#e0641a', '#c8102e'], 'Q': ['#5a2a86', '#0c7f73', '#f0902a', '#e8336d'], 'K': ['#22262e', '#14503a', '#a3420c', '#9c0c1c'], 'A': ['#1c2348', '#0b5a3c', '#c9500f', '#b8061a']}
MOOD = {'J': ['hoi', 'gat', 'hoi', 'ung'], 'Q': ['gat', 'hoi', 'ung', 'hoi'], 'K': ['gat', 'hoi', 'hoi', 'ung'], 'A': ['cool', 'cool', 'cool', 'cool']}

def dye(name, hexa):
    bpy.data.materials[name].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = srgb(hexa)
def bez(p0, p1, p2, p3, n=10):
    return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in (i / n for i in range(n))]
def outline(kind):
    if kind == 'ro': return bez((0, 1.08), (.2, .62), (.5, .25), (.82, 0)) + bez((.82, 0), (.5, -.25), (.2, -.62), (0, -1.08)) + bez((0, -1.08), (-.2, -.62), (-.5, -.25), (-.82, 0)) + bez((-.82, 0), (-.5, .25), (-.2, .62), (0, 1.08))
    if kind == 'co':
        r = bez((0, .52), (.12, .95), (.98, 1.05), (.98, .32)) + bez((.98, .32), (.98, -.25), (.3, -.55), (0, -1.02)); return r + [(-x, z) for x, z in reversed(r[1:])] + []
    if kind == 'bich':
        r = bez((0, 1.08), (.22, .55), (.96, .28), (.96, -.24)) + bez((.96, -.24), (.96, -.72), (.36, -.78), (.12, -.4)) + bez((.12, -.4), (.14, -.75), (.24, -.92), (.46, -1.02)) + [(.46, -1.02)]; return r + [(-x, z) for x, z in reversed(r[1:])]
    return None
def suit(k, parent=None, loc=(0, 0, 0), sc=1, rim=True):
    col = ['#0c0d16', '#063b28', '#e8480c', '#c8061c'][SUITS.index(k)]
    m = mat('men' + k, col, .14, coat=1); g = mat('gold', '#ffc552', .2, 1); q = empty(loc, (0, 0, 0), sc, parent)
    def put(pts):
        flat(pts, .10, m, q, bev=.07)
        if rim: flat(pts, .06, g, q, loc=(0, .1, 0), bev=.15)
    if k == 'chuon':
        stemp = bez((.10, .1), (.12, -.55), (.22, -.85), (.46, -1.02)) + [(.46, -1.02)]; put([(-x, z) for x, z in reversed(stemp)][:] + stemp)
        for x, z in ((0, .56), (-.5, -.16), (.5, -.16)):
            pts = [(x + .47 * math.cos(R(a)), z + .47 * math.sin(R(a))) for a in range(0, 360, 12)]; put(pts)
        for x, z in ((0, .56), (-.5, -.16), (.5, -.16), (0, .08)): cyl((x, -.11 if z != .08 else -.10, z), .42 if z != .08 else .28, .1, m, q, rot=(90, 0, 0), bev=.05)
    else: put(outline(k))
    return q

ART = {}
def art(name, size, scale, center=(0, 0, 0), tilt=4):
    def w(fn): ART[name] = (fn, size, scale, center, tilt); return fn
    return w
for i, k in enumerate(SUITS): art('chat-' + k, (400, 400), 2.5, tilt=0)(lambda m, k=k: suit(k))

def hand(loc, m, flip=1):
    s = mat('da', '#ffc9a0', .42, sss=.35, coat=.15); q = empty(loc, (0, 0, 0), 1); ball((0, 0, 0), (.2, .16, .19), s, q)
    for i in range(3): ball((-.11 + i * .11, -.13, .07), (.06, .08, .1), s, q, seg=20)
    return q
def turban(m, col, y=0, z=.42, r=.74):
    c = mat('khan', col, .45, sheen=.5, coat=.2)
    for i in range(4): torus((0, .04, z + i * .115), r - i * .06, .105, c, None, rot=(-7, 0, 0), sc=(1.05, .92, 1))
    torus((0, .04, z + .055), r + .045, .02, m['gold'], None, rot=(-7, 0, 0), sc=(1.05, .92, 1)); torus((0, .04, z + .29), r - .07, .018, m['gold'], None, rot=(-7, 0, 0), sc=(1.05, .92, 1))
    ball((0, .06, z + .32), (.52, .48, .2), c); ball((0, -.72, z + .2), (.12, .07, .14), mat('ngoc', '#0fa06a', .05, coat=1, sss=.2)); torus((0, -.73, z + .2), .13, .024, m['gold'], None, rot=(90, 0, 0), sc=(1, 1, 1))
def gam(m, xs):
    """hoa văn chữ thọ tròn thêu kim tuyến trên áo gấm"""
    for x, z, r in xs:
        y = -.62 * math.sqrt(max(.02, 1.21 - x * x)) - .02
        for q in (r, r * .62): torus((x, y, z), q, .018, m['gold'], None, rot=(74, 0, math.degrees(math.asin(max(-1, min(1, x / 1.25))))))
        ball((x, y - .01, z), .035, m['gold'], seg=12)
def fan(m, loc, col, rot=0, sc=1):
    q = empty(loc, (0, rot, 0), sc); a, b = mat('quat' + col, col, .5, sheen=.2), mat('nan', '#7a3d10', .4, coat=.6); n = 15
    for i in range(n):
        t = R(-68 + 136 * i / n); u = R(-68 + 136 * (i + 1) / n); o = .03 if i % 2 else -.03
        P = [(.34 * math.sin(t), .34 * math.cos(t)), (1.05 * math.sin(t), 1.05 * math.cos(t)), (1.05 * math.sin(u), 1.05 * math.cos(u)), (.34 * math.sin(u), .34 * math.cos(u))]
        flat(P, .012, a, q, loc=(0, o * .5, 0), rot=(0, 0, 0), bev=.004)
        tube([(0, -.05, 0), (.62 * math.sin(t), -.05, .62 * math.cos(t)), (1.06 * math.sin(t), -.05, 1.06 * math.cos(t))], .017, b, q, res=4)
    tube([(1.06 * math.sin(R(-68 + 136 * i / 24)), -.04, 1.06 * math.cos(R(-68 + 136 * i / 24))) for i in range(25)], .028, m['gold'], q); ball((0, -.08, 0), .06, m['gold'], q)
    for x in (-34, 0, 34): flower(m, q, (.76 * math.sin(R(x)), -.09, .76 * math.cos(R(x))), (0, x, 0), .16, 'mai' if col != '#ffc93c' else 'petal')
def teapot(m, loc, col, sc=1):
    q = empty(loc, (6, 0, 0), sc); p = mat('gom' + col, col, .14, coat=1); g = m['gold']
    ball((0, 0, 0), (.46, .42, .37), p, q); ball((0, 0, .33), (.27, .25, .09), p, q); ball((0, 0, .45), .07, g, q); torus((0, 0, .28), .27, .022, g, q)
    tube([(-.4, 0, -.05), (-.62, 0, .08), (-.72, 0, .32)], .09, p, q, taper=[1.2, .8, .62]); tube([(.38, 0, .2), (.68, 0, .26), (.7, 0, -.1), (.4, 0, -.18)], .05, p, q); torus((0, 0, -.33), .27, .035, g, q)
    flower(m, q, (0, -.42, .0), (0, 0, 0), .17, 'mai')
def cards(m, loc):
    for i, (rr, k) in enumerate(((-24, 'ro'), (-4, 'bich'), (16, 'co'))):
        q = empty((loc[0], loc[1] - i * .03, loc[2]), (0, rr, 0), 1); e = empty((0, 0, .42), (0, 0, 0), 1, q)
        flat(rrect(.5, .74, .06), .02, mat('giayla', '#fff6e0', .5), e, bev=.01); tube([(x, -.025, z) for x, z in rrect(.42, .66, .04, 3)], .008, m['gold'], e, cyclic=True); suit(k, e, (0, -.03, 0), .13, False)
def court(rank, i):
    def make(m):
        who = {'J': 'chu', 'Q': 'co', 'K': 'bac'}[rank]; tro.person(m, who, MOOD[rank][i]); dye('ao' + who, CLOTH[rank][i])
        if rank == 'K':
            for o in list(bpy.data.objects):
                if o.type in ('MESH', 'CURVE') and o.data.materials and o.data.materials[0] and o.data.materials[0].name in ('non_bac', 'cuongnon'): bpy.data.objects.remove(o)
            turban(m, CLOTH[rank][i] if i != 0 else '#2b2f66'); gam(m, ((-.72, -1.46, .2), (.02, -1.6, .15))); teapot(m, (.72, -.95, -1.22), ['#24408e', '#0f7a52', '#e8701c', '#d01024'][i], .82); hand((1.2, -.98, -1.24), m)
        if rank == 'Q':
            for k, (x, z, r) in enumerate(((-.52, .66, .24), (-.72, .42, .17), (-.3, .84, .16))): flower(m, None, (x, -.62, z), (10, k * 30, -14), r, 'mai' if i % 2 == 0 else 'petal')
            for j in range(9): a = R(-60 + 15 * j); ball((.34 * math.sin(a), -.36 - .3 * math.cos(a), -1.0 - .16 * math.cos(a)), .05, mat('ngoctrai', '#fff4e6', .12, coat=1, sss=.3), seg=16)
            gam(m, ((-.74, -1.42, .19),)); fan(m, (.62, -1.0, -1.66), ['#ff6f9b', '#ffc93c', '#e01a2c', '#ffc93c'][i], 14, .84); hand((.6, -1.06, -1.62), m)
        if rank == 'J':
            gam(m, ((.78, -1.42, .19), (-.02, -1.6, .13)))
            if i in (0, 2): cards(m, (-.68, -1.02, -1.52)); hand((-.68, -1.14, -1.5), m)
            else:
                for j, (rr, col) in enumerate(((-26, 'gold2'), (-6, 'green'), (14, 'red'))):
                    q = empty((-.68, -1.0 - j * .05, -1.55), (0, rr, 0), 1); c = {'green': mat('lxg', '#0e7a52', .35, coat=.5), 'gold2': mat('lxy', '#ffb21c', .35, coat=.5), 'red': m['red']}[col]; lixi(m, q, (0, 0, .5), scale=.5, col=c, font=tro.FONT)
                hand((-.68, -1.22, -1.5), m)
    return make
for r in 'JQK':
    for i, k in enumerate(SUITS): art(f'{r}-{k}', (620, 640), 3.3, (.06, 0, -.12), 3)(court(r, i))
def ace(i):
    def make(m):
        g = goat(m, None, (0, 0, -2.0), 1, mood=MOOD['A'][i], pose='cheer', hold=True, font=tro.FONT); dye('silk', CLOTH['A'][i]); dye('navy', ['#7d0a14', '#c98a12', '#17357c', '#17357c'][i])
    return make
for i, k in enumerate(SUITS): art('A-' + k, (700, 600), 4.0, (.16, 0, .02), 3)(ace(i))

def swirl(cx, cz, r, m, dirn, w=.03, turns=1.6):
    pts = []
    for j in range(26):
        t = j / 25; a = t * turns * 2 * math.pi * dirn; q = r * (1 - t * .86); x = cx + q * math.cos(a); z = cz + q * math.sin(a)
        y = -.82 * math.sqrt(max(.03, 1 - (x / 1.05) ** 2 - ((z + .05) / .9) ** 2)) - .012; pts.append((x, y, z))
    tube(pts, w, m, None, taper=[1 - .6 * j / 25 for j in range(26)], res=5)
def pig(i):
    def make(m):
        black = i < 2; body = ['#2b2d3a', '#203a34', '#ffa07f', '#ff93a6'][i]; dk = ['#14151e', '#0e211c', '#e8662f', '#e8557a'][i]
        p = soft('heo', body, .34); dark = soft('heodam', dk, .35); snout = soft('mui_heo', ['#ff9aac', '#ffa79a', '#ff7f4d', '#ff7391'][i], .3); g = m['gold']
        for s in (-1, 1):
            tube([(s * .5, 0, .6), (s * .9, -.05, 1.02), (s * 1.0, -.15, .7)], .24, p, None, taper=[1.15, .9, .1]); ball((s * .8, -.2, .84), (.12, .05, .18), snout, rot=(0, s * 35, 0))
            tube([(s * .8, -.3, .62), (s * .8, -.36, .4)], .02, g); ball((s * .8, -.38, .3), .085, g)
        ball((0, 0, -.05), (1.05, .82, .9), p); ball((0, -.74, -.2), (.46, .24, .34), snout)
        for s in (-1, 1): ball((s * .16, -.97, -.2), (.08, .04, .13), mat('lo', '#7a1a30', .4)); swirl(s * .72, -.3, .23, g if black else m['red'], s); swirl(s * .3, .5, .13, g if black else m['red'], -s, .022, 1.2)
        if black:
            for s in (-1, 1): ball((s * .42, -.70, .2), (.21, .1, .23), m['white'])
            eyes(((-.42, -.80, .2), (.42, -.80, .2)), .12)
        else: eyes(((-.42, -.72, .26), (.42, -.72, .26)), .12)
        smile(0, -.77, -.66, .2, .035)
        # khăn đóng, áo gấm, vòng hoa mai: heo đi chúc Tết
        c = mat('khan', ['#c8102e', '#f0a01c', '#17357c', '#c8102e'][i], .45, sheen=.5, coat=.2)
        for j in range(3): torus((0, -.02, .74 + j * .11), .6 - j * .07, .1, c, None, rot=(-6, 0, 0))
        ball((0, 0, .98), (.42, .4, .14), c); torus((0, -.02, .8), .66, .018, g, None, rot=(-6, 0, 0)); suit(SUITS[i], None, (0, -.74, .86), .17)
        lathe([(.02, -2.0), (1.35, -2.0), (1.3, -1.6), (1.0, -1.2), (.7, -.95), (.02, -.9)], mat('aoheo', ['#8c0713', '#0e6b48', '#b8061a', '#0e7a52'][i], .42, sheen=.5, coat=.2), scale=(1, .62, 1))
        for a in range(-70, 71, 20): flower(m, None, (.82 * math.sin(R(a)), -.42 - .34 * math.cos(R(a)), -.98 - .17 * math.cos(R(a))), (0, a, 0), .16, 'mai' if a % 40 else 'petal')
    return make
for i, k in enumerate(SUITS): art('2-' + k, (600, 600), 2.75, (0, 0, -.18), 3)(pig(i))

@art('lung', (640, 928), 5.8, tilt=0)
def lung(m):
    red = mat('son', '#a30610', .22, coat=1); deep = mat('sondam', '#5c0208', .3, coat=.8); g = mat('gold', '#ffc552', .2, 1); W, H = 4.0, 5.8
    flat(rrect(W + .4, H + .4, .1), .1, deep, None, loc=(0, .2, 0), bev=.02)
    flat([(x, z) for x, z in rrect(3.5, 5.3, .34)], .1, red, None, loc=(0, .1, 0), bev=.04)
    for w, h, r, t in ((3.72, 5.52, .3, .045), (3.42, 5.22, .32, .02), (2.86, 4.66, .2, .022)): tube([(x, .0, z) for x, z in rrect(w, h, r, 6)], t, g, cyclic=True)
    # hồi văn chạy quanh viền
    def key(x, z, a, s=.105):
        q = empty((x, -.02, z), (0, a, 0), s); tube([(-1.2, 0, -.9), (-1.2, 0, .9), (.9, 0, .9), (.9, 0, -.35), (-.25, 0, -.35), (-.25, 0, .3)], .17, g, q, res=3)
    for i in range(10):
        x = -1.17 + i * .26; key(x, 2.47, 0); key(x, -2.47, 180)
    for i in range(17):
        z = -2.08 + i * .26; key(-1.57, z, -90); key(1.57, z, 90)
    for sx in (-1, 1):
        for sz in (-1, 1): flower(m, None, (sx * 1.57, -.05, sz * 2.47), (0, 0, 0), .19, 'mai')
    drum(m, None, (0, .02, 0), (0, 0, 0), .435)
    # mây và hoa hai đầu
    for s in (-1, 1):
        for k in (-1, 1):
            c = [(0, 0), (.32, .05), (.55, -.1), (.86, .02), (1.02, .3), (.86, .52), (.62, .46), (.58, .26), (.74, .2)]
            tube([(k * (.26 + x * .86), -.02, s * (1.62 + z * .86 * 1)) for x, z in c], .04, g, taper=[.4, .9, 1, 1, 1, 1, .9, .8, .5]); tube([(k * (.42 + x * .5), -.02, s * (2.02 + z * .42)) for x, z in c], .03, g, taper=[.4, .9, 1, 1, 1, 1, .9, .8, .5])
        flower(m, None, (0, -.06, s * 1.82), (0, 0 if s > 0 else 180, 0), .34, 'petal'); ball((0, -.02, s * 1.82), .1, g)

# Bốn dấu màu của Lá Cuối
@art('hoa-0', (320, 320), 2.3, tilt=0)
def hoa0(m): flower(m, None, (0, 0, 0), (0, 0, 0), 1, 'petal')
@art('hoa-1', (320, 320), 2.3, tilt=0)
def hoa1(m): flower(m, None, (0, 0, 0), (0, 36, 0), 1, 'mai')
@art('hoa-2', (320, 320), 2.3, tilt=0)
def hoa2(m):
    a, b = mat('truc1', '#3ecf7e', .3, coat=.7), mat('truc2', '#7df0a8', .3, coat=.7)
    for i, (r, l, c) in enumerate(((-62, 1.15, a), (-14, 1.3, b), (38, 1.2, a), (88, .95, b), (-108, .9, b))):
        q = empty((0, -.02 * i, -.25), (0, r, 0), 1); ball((0, 0, .5 * l), (.2, .07, .52 * l), c, q); tube([(0, -.08, .08), (0, -.09, l * .8)], .014, m['gold'], q)
    tube([(0, 0, -.2), (.06, 0, -.6), (-.02, 0, -1.02)], .07, a)
@art('hoa-3', (320, 320), 2.3, tilt=0)
def hoa3(m):
    c = mat('may', '#eaf3ff', .35, coat=.6, sss=.2); fluff([((x, 0, z), r) for x, z, r in ((-.6, -.25, .36), (-.2, .05, .48), (.3, .22, .5), (.68, -.18, .38), (.1, -.3, .42))], c, vox=.03, it=5); g = m['gold']
    for cx, cz, r, d in ((-.28, -.05, .26, 1), (.36, .12, .3, -1)): tube([(cx + r * (1 - j / 22 * .85) * math.cos(j * .5 * d), -.52, cz + r * (1 - j / 22 * .85) * math.sin(j * .5 * d)) for j in range(23)], .035, g)

@art('nem-dep', (360, 360), 2.9, tilt=0)
def dep(m): # dép tổ ong, vũ khí quốc dân
    q = empty((0, 0, 0), (0, 32, 0), 1); w, d = mat('nhua', '#f7f3e6', .35, coat=.5, sss=.2), mat('nhuadam', '#d9cfae', .5)
    side = [(-.38, -1.12), (-.12, -1.26), (.2, -1.22), (.42, -1.0), (.46, -.6), (.42, -.1), (.52, .4), (.58, .8), (.44, 1.14), (.1, 1.28), (-.24, 1.16), (-.48, .82), (-.52, .4), (-.44, -.1), (-.48, -.6), (-.48, -.95)]; flat(smooth(side, 2), .2, w, q, bev=.07); flat([(x * .84, z * .88) for x, z in smooth(side, 2)], .04, d, q, loc=(0, -.17, 0), bev=.01)
    for r in range(-6, 7):
        for c in range(-3, 4):
            x, z = c * .13 + (r % 2) * .065, r * .155
            if abs(x) < .36 and abs(z) < .92: cyl((x, -.2, z), .042, .03, w, q, rot=(90, 0, 0), bev=.008, verts=6)
    for k in (-1, 1): tube([(k * .54, -.05, .5), (k * .36, -.5, .52), (0, -.62, .56)], .17, w, q, taper=[1, 1, 1])
    for x in (-.26, 0, .26): ball((x, -.60 + abs(x) * .3, .56), (.045, .16, .045), d, q, seg=16)

def shot(name, out):
    fn, (w, h), scale, center, tilt = ART[name]; reset(); m = M(); studio(1.0)
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA': o.data.shape = 'DISK'
    fn(m); c = Vector(center); cam(c + Vector((0, -12 * math.cos(R(tilt)), 12 * math.sin(R(tilt)))), c, 50, ortho=scale); render(os.path.join(out, name + '.png'), w, h, 48)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or list(ART):
        t = time.time(); shot(name, out); print('DONE', name, round(time.time() - t, 1), flush=True)
