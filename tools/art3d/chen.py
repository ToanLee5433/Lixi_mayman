# Hình 3D cho Chen Chợ Tết: ngựa bốn màu (đứng và phi), nhà bốn màu, đình, mái sạp, hàng gói bánh.
#   python3 chen.py <thư mục ra> [tên ...]   rồi  python3 chen-webp.py <thư mục ra>
# Cần pip install bpy. Mọi hình tự dựng bằng mã, không dùng hình của ai.
import os, sys, math, time, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *

ART = {}
def art(name, w=400, h=400, scale=2.9, center=(0, 0, .1), tilt=10, yaw=0):
    def wrap_(fn):
        ART[name] = (fn, w, h, scale, center, tilt, yaw); return fn
    return wrap_

# Màu bốn ghế: thân, sắc đậm (chân, mõm), bờm, khăn yên
AO = [('#e2251c', '#8e0f12', '#fff0cf', '#ffc552'), ('#f7a712', '#a85d06', '#fff7e2', '#c4101a'),
      ('#12a873', '#056043', '#fff0cf', '#ffc552'), ('#2f6fe4', '#163a8c', '#fff0cf', '#ffc552')]

def clay(name, col, rough=.34, coat=.55, sss=.14): return mat(name, col, rough, coat=coat, sss=sss)

def horse(g, gallop):
    than, dam, bom, khan = AO[g]
    m = M()
    B = clay('than%d' % g, than); D = clay('dam%d' % g, dam); C = clay('bom%d' % g, bom, .55, .2, .3)
    K = clay('khan%d' % g, khan, .4, .5)
    body = empty((0, 0, .06 if gallop else 0), (0, 8 if gallop else 0, 0))
    ball((.18, 0, -.18), (.74, .48, .50), B, body); ball((-.24, -.01, -.14), (.46, .45, .50), B, body); ball((.56, 0, -.12), (.44, .46, .46), B, body)
    # cổ và đầu
    tube([(-.28, 0, -.04), (-.56, -.02, .36), (-.66, -.06, .66)], .30, B, body, taper=[1.12, .9, .78])
    head = empty((-.72, -.08, .80), (0, -6 if gallop else 0, -8), 1, body)
    ball((0, 0, .02), (.40, .36, .38), B, head)
    tube([(-.08, -.02, -.02), (-.40, -.08, -.20)], .24, B, head, taper=[1, .9])
    ball((-.42, -.085, -.22), (.25, .25, .21), clay('mom%d' % g, '#ffe1c4', .45, .3, .3), head)
    for s in (-1, 1): ball((-.60, -.085 + s * .10, -.20), (.035, .03, .05), D, head, seg=16)
    tube([(-.56, -.24, -.33), (-.44, -.31, -.36), (-.33, -.30, -.31)], .016, D, head)
    den = mat('mat_ngua', '#140807', .08, coat=1); trang = mat('dom_ngua', '#ffffff', .2, emit=1.3)
    for x, y in ((-.24, -.31), (.06, -.355)):
        ball((x, y, .08), (.085, .06, .112), den, head)
        ball((x - .028, y - .058, .126), .030, trang, head, seg=14); ball((x + .028, y - .056, .048), .013, trang, head, seg=10)
        tube([(x - .09, y - .02, .19), (x, y - .07, .225), (x + .09, y - .02, .20)], .018, D, head)
    ball((-.30, -.30, -.09), (.085, .03, .055), mat('ma_ngua', '#ff7a8c', .6, sss=.3), head, rot=(0, 0, -20))
    for x, s in ((-.12, -1), (.18, 1)):
        tube([(x, s * .18 - .02, .28), (x + s * .05, s * .24 - .02, .52), (x + s * .07, s * .26 - .02, .66)], .10, B, head, taper=[1.2, .8, .08])
        tube([(x, s * .18 - .11, .34), (x + s * .05, s * .24 - .09, .52)], .042, clay('tai%d' % g, '#ff9aa8', .5), head, taper=[1, .4])
    # bờm: dãy lọn chạy từ đỉnh đầu xuống vai, một lọn trước trán
    for i, (p, r) in enumerate((((-.62, -.02, 1.19), .17), ((-.42, .02, 1.12), .19), ((-.30, .04, .92), .20), ((-.20, .05, .70), .19), ((-.10, .05, .48), .16), ((.02, .05, .32), .12))):
        ball(p, (r * 1.02, r * .86, r * .92), C, body, rot=(0, 25 + i * 8, 0))
    tube([(-.66, -.20, 1.20), (-.86, -.34, 1.12), (-.92, -.38, .94)], .085, C, body, taper=[1.25, .85, .1])
    # đuôi
    if gallop: tube([(.92, 0, .02), (1.28, .02, .30), (1.60, .03, .26), (1.82, .02, .42)], .17, C, body, taper=[.75, 1.25, .95, .08])
    else: tube([(.94, 0, .02), (1.24, .02, .08), (1.34, .03, -.30), (1.24, .02, -.70)], .17, C, body, taper=[.7, 1.2, .95, .1])
    # chân: bốn cái mập, móng đậm có vòng vàng
    def leg(top, knee, foot, r=.165):
        tube([top, knee, foot], r, B, body, taper=[1.15, .9, .82])
        d = (Vector(foot) - Vector(knee)).normalized(); c = Vector(foot) + d * .05
        o = cyl(tuple(c), r * .98, .17, D, body, bev=.05, verts=40, r2=r * .9); o.rotation_euler = (-d).to_track_quat('Z', 'Y').to_euler()
        t = torus(tuple(Vector(foot) - d * .04), r * .86, .030, m['gold'], body); t.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    if gallop:
        leg((-.34, -.27, -.28), (-.66, -.30, -.50), (-.98, -.32, -.40)); leg((-.20, .27, -.30), (-.34, .29, -.66), (-.60, .30, -.86))
        leg((.52, -.27, -.30), (.82, -.30, -.60), (1.14, -.32, -.62)); leg((.42, .27, -.30), (.52, .29, -.72), (.40, .30, -.98))
    else:
        leg((-.30, -.26, -.32), (-.34, -.28, -.68), (-.34, -.29, -.96)); leg((-.12, .26, -.32), (-.08, .28, -.68), (-.08, .29, -.96))
        leg((.56, -.26, -.32), (.66, -.28, -.66), (.62, -.29, -.96)); leg((.46, .26, -.32), (.40, .28, -.68), (.40, .29, -.96))
    # yên: khăn gấm ôm lưng, viền vàng, tua rua
    for a, w in ((0, .60),):
        s = ball((.20, 0, -.13), (w * .66, .515, .50), K, body)
        cut = box((.20, 0, -.70), (1.4, 1.4, .92), K, bev=0); cut.hide_render = True; cut.hide_viewport = True; cut.parent = body
        md = s.modifiers.new('c', 'BOOLEAN'); md.object = cut; md.operation = 'DIFFERENCE'
    for x in (-.18, .58):
        pts = [(x, .53 * math.cos(R(a)), -.13 + .515 * math.sin(R(a))) for a in range(26, 155, 16)]
        tube(pts, .022, m['gold'], body)
    for i in range(7):
        x = -.16 + i * .12; y = -.515 * math.cos(R(17)); z = -.13 + .50 * math.sin(R(2))
        ball((x, -.50, -.17 - .015 * (i % 2)), (.030, .030, .060), m['gold'], body, seg=12)
    ball((.20, -.515, .05), (.13, .045, .13), m['gold'], body)
    ball((.20, -.555, .05), (.07, .030, .07), m['red'] if g != 0 else m['goldr'], body, seg=20)
    ball((.14, -.02, .35), (.30, .32, .09), m['gold'] if g != 1 else m['red'], body)
    ball((.14, -.02, .41), (.21, .24, .07), K, body)
    # vòng cổ chuông
    tube([(-.30, -.28, .24), (-.50, -.33, .17), (-.70, -.22, .22)], .045, m['gold'] if g != 1 else m['red'], body)
    ball((-.52, -.39, .06), (.105, .09, .105), m['gold'], body); box((-.52, -.475, .045), (.12, .02, .022), D, body, bev=.006)
    # hoa cài tai
    flower(m, body, (-.46, -.38, 1.16), (8, 0, -12), .19, 'mai' if g != 1 else 'petal')

for g in range(4):
    art('ngua-%d' % g, 360, 360, 3.15, (.12, 0, .12), 9, -14)(lambda g=g: horse(g, False))
    art('ngua-%d-phi' % g, 360, 360, 3.35, (.22, 0, .12), 9, -10)(lambda g=g: horse(g, True))

def nha(g):
    than, dam, bom, khan = AO[g]; m = M()
    W = clay('tuong', '#ffd98a', .7, .1, .05); T = clay('ngoi%d' % g, than, .45, .4); T2 = clay('ngoi_d%d' % g, dam, .5, .3); Wd = clay('go', '#6a3618', .5, .2)
    box((0, 0, -.25), (1.7, 1.2, 1.0), W, bev=.08)
    box((0, -.62, -.38), (.52, .06, .74), Wd, bev=.04)
    for x in (-.36, .36):
        box((x, -.63, -.30), (.13, .04, .62), m['red'], bev=.012)
        for k in range(3): ball((x, -.66, -.14 - k * .17), (.028, .012, .036), m['gold'], seg=8)
    box((0, -.63, .08), (.62, .04, .12), m['red'], bev=.012)
    for x in (-.64, .64): box((x, -.62, -.12), (.28, .04, .30), Wd, bev=.03); box((x, -.645, -.12), (.20, .03, .22), mat('cuaso', '#ffd36b', .4, emit=1.6, emitcol='#ffae3b'), bev=.015)
    # mái ngói cong hai mép
    for s in (-1, 1):
        q = empty((0, 0, .78), (s * -34, 0, 0))
        box((0, s * .46, -.03), (2.12, .98, .10), T, q, bev=.035)
        for i in range(10): cyl((-.95 + i * .21, s * .46, .045), .068, .99, T2 if i % 2 else T, q, rot=(90, 0, 0), bev=.018, verts=16)
    box((0, 0, .80), (2.2, .2, .16), T2, bev=.05)
    for x in (-1.06, 1.06): tube([(x * .9, 0, .82), (x, 0, .90), (x * 1.07, 0, 1.06)], .075, m['gold'], taper=[1, .8, .2])
    for x, s in ((-.98, 1.0), (.98, .8)):
        cyl((x, -.55, -.66), .17 * s, .20, m['red'], bev=.03, r2=.21 * s)
        for k in range(9):
            a = k * 2.4; flower(m, None, (x + math.cos(a) * .2 * s, -.6 - .03 * (k % 3), -.36 + math.sin(a * 1.7) * .18 * s), (0, 0, 0), .11 * s, 'mai' if g != 1 else 'petal')
    box((0, -.1, -.80), (2.3, 1.5, .10), clay('san', '#b9542f', .7, .1), bev=.04)
for g in range(4):
    art('nha-%d' % g, 320, 320, 2.75, (0, 0, .05), 14)(lambda g=g: nha(g))

@art('dinh', 320, 320, 3.0, (0, 0, .1), 14)
def dinh():
    m = M(); T = clay('ngoi_dinh', '#a92c17', .5, .35); T2 = clay('ngoi_dinh2', '#7c1c0e', .55, .3); Wd = clay('cot', '#8e1a12', .35, .6)
    box((0, 0, -.82), (2.5, 1.5, .18), clay('nen', '#c9b59a', .8, 0), bev=.05); box((0, -.82, -.92), (1.2, .3, .10), clay('nen', '#c9b59a', .8, 0), bev=.03)
    box((0, .2, -.30), (1.9, .8, .9), clay('vach', '#e9b35a', .7, .1), bev=.04)
    box((0, -.22, -.38), (.62, .05, .72), mat('toi_dinh', '#2a0c06', .6), bev=.02)
    point((0, -.4, -.35), 14, '#ffb347')
    for x in (-.92, -.42, .42, .92): cyl((x, -.46, -.30), .09, .92, Wd, bev=.02); cyl((x, -.46, -.74), .12, .10, m['gold'], bev=.02)
    box((0, -.46, .20), (2.2, .16, .16), Wd, bev=.04); box((0, -.56, .20), (.8, .05, .17), m['gold'], bev=.02)
    for level, (z, w, d) in enumerate(((.42, 2.5, 1.0), (1.02, 1.6, .7))):
        for s in (-1, 1):
            q = empty((0, 0, z + .24), (s * -30, 0, 0)); box((0, s * d / 2, -.02), (w, d * 1.04, .09), T, q, bev=.03)
            for i in range(int(w / .19)): cyl((-w / 2 + .1 + i * .19, s * d / 2, .045), .060, d * 1.06, T2 if i % 2 else T, q, rot=(90, 0, 0), bev=.015, verts=14)
        box((0, 0, z + .26), (w * 1.04, .16, .13), T2, bev=.04)
        for x in (-1, 1): tube([(x * w * .46, -d * .84, z - .02), (x * w * .56, -d * .9, z + .06), (x * w * .60, -d * .92, z + .30)], .08, T2, taper=[1.1, .85, .15]); tube([(x * w * .47, 0, z + .28), (x * w * .53, 0, z + .40), (x * w * .5, 0, z + .58)], .07, m['gold'], taper=[1, .8, .2])
    box((0, 0, .72), (1.3, .7, .26), clay('vach', '#e9b35a', .7, .1), bev=.03)
    ball((0, 0, 1.40), .12, m['gold'])
    for x in (-1.1, 1.1): lantern(m, None, (x, -.66, -.02), .17)

def mai_sap(col, col2):
    m = M(); A = clay('vai_' + col, col, .55, .2); Bm = clay('vai2_' + col2, col2, .55, .2)
    n = 9; W = 3.0
    for i in range(n):
        x = -W / 2 + W / n * (i + .5); mm = A if i % 2 == 0 else Bm
        q = empty((0, 0, .06), (-24, 0, 0)); box((x, 0, .10), (W / n * 1.01, .10, .52), mm, q, bev=.02)
        cyl((x, -.13, -.16), W / n * .52, .09, mm, rot=(90, 0, 0), bev=.03, verts=40)
        ball((x, -.22, -.40), (.045, .045, .06), m['gold'], seg=12)
    box((0, .02, .42), (W * 1.04, .2, .13), m['gold'], bev=.05)
    for x in (-W * .53, W * .53): ball((x, .02, .42), .12, m['gold'])
for name, a, b in (('hoa', '#e8376f', '#ffd9e2'), ('qua', '#168a4f', '#e9f6c8'), ('banh', '#b4691b', '#ffe6a8'), ('tap', '#c81018', '#ffcf5a')):
    art('mai-' + name, 440, 150, 3.45, (0, 0, .06), 6)(lambda a=a, b=b: mai_sap(a, b))

def bat(m, col='#f4f1ea'):
    lathe([(.02, -.72), (.45, -.72), (.52, -.66), (.55, -.56), (.86, -.30), (1.02, .02), (1.06, .10), (.98, .10), (.90, -.06), (.02, -.3)], clay('su', col, .12, .9, .05))
    for z, r in ((.02, 1.03), (-.56, .565)): torus((0, 0, z), r, .028, mat('vien_xanh', '#1b4fa8', .2, coat=1))
    for i in range(12):
        a = R(30 * i); ball((math.cos(a) * .93, math.sin(a) * .93, -.17), (.06, .06, .08), mat('vien_xanh', '#1b4fa8', .2, coat=1), seg=10)

@art('h-nep', 320, 320, 2.45, (0, 0, -.05), 24)
def nep():
    m = M(); bat(m); rnd = random.Random(5); hat = clay('hat_nep', '#fffdf4', .28, .6, .35)
    ball((0, 0, -.02), (.90, .90, .34), hat)
    for i in range(520):
        a = rnd.uniform(0, 6.283); q = math.sqrt(rnd.random()) * .90; z = .32 * math.sqrt(max(0, 1 - (q / .92) ** 2)) + rnd.uniform(-.01, .05)
        ball((q * math.cos(a), q * math.sin(a), z), (.085, .044, .042), hat, rot=(rnd.uniform(-35, 35), rnd.uniform(-35, 35), rnd.uniform(0, 180)), seg=10)
    for k, (x, y, z) in enumerate(((-.5, -.2, .34), (.55, .1, .30))):
        ball((x, y, z), (.42, .15, .025), clay('la_nho', '#2f8a3a', .4, .5), rot=(8, -14 + k * 30, -25 + k * 60))

@art('h-nhan', 320, 320, 2.45, (0, 0, -.05), 24)
def nhan():
    m = M(); bat(m, '#f1e3cf'); rnd = random.Random(9); dau = clay('dau_xanh', '#f7c322', .5, .2, .3)
    ball((0, 0, -.04), (.90, .90, .30), dau)
    for i in range(380):
        a = rnd.uniform(0, 6.283); q = math.sqrt(rnd.random()) * .88; z = .27 * math.sqrt(max(0, 1 - (q / .92) ** 2))
        ball((q * math.cos(a), q * math.sin(a), z), (.060, .046, .032), dau, rot=(rnd.uniform(-30, 30), 0, rnd.uniform(0, 180)), seg=8)
    mo = clay('mo_heo', '#ffe9dc', .3, .5, .5); nac = clay('nac_heo', '#d9584c', .38, .4, .35); bi = clay('bi_heo', '#c98a4a', .35, .5)
    for k, (x, y, rz) in enumerate(((-.34, -.14, 22), (.30, -.20, -14), (.04, .28, 70))):
        q = empty((x, y, .36 + .03 * k), (10, -8 + 8 * k, rz))
        for z, mm, th in ((-.085, bi, .045), (-.035, mo, .07), (.03, nac, .075), (.09, mo, .05), (.14, nac, .05)): box((0, 0, z), (.58, .30, th), mm, q, bev=.022)
    for i in range(16):
        a = rnd.uniform(0, 6.283); q = rnd.uniform(.2, .75); ball((q * math.cos(a), q * math.sin(a), .34), (.028, .028, .028), mat('tieu', '#3a2318', .7), seg=8)

if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ART)
    os.makedirs(out, exist_ok=True)
    for name in names:
        fn, w, h, scale, center, tilt, yaw = ART[name]
        t = time.time(); reset(); studio(); fn()
        c = Vector(center); d = Vector((math.sin(R(yaw)) * math.cos(R(tilt)), -math.cos(R(yaw)) * math.cos(R(tilt)), math.sin(R(tilt))))
        cam(tuple(c + d * 12), tuple(c), ortho=scale)
        render(f'{out}/{name}.png', w, h, samples=int(os.environ.get('SAMPLES', '48')))
        print(name, round(time.time() - t, 1), flush=True)
