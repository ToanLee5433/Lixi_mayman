# Mô hình 3D thời gian thực cho trò Dê chạy Tết, dựng bằng Blender (pip install bpy):
#   FONT=<phudu.ttf> python3 chay.py <thư mục ra> [tên ...]    dựng từng mô hình thành <tên>.npz
#   python3 chay.py <thư mục ra> --goi art/3d/chay.bin          gói hết lại thành một tệp nén
# Mỗi mô hình gồm vài khúc (thân, đầu, tay, chân) quay được quanh khớp. Màu và bóng khuất nướng thẳng vào từng đỉnh,
# nên trong trò cả con phố chỉ dùng một chất liệu, điện thoại yếu vẫn vẽ kịp.
import sys, os, math, json, gzip, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np

ART = {}
PHAN = {'de': {'dau': .62, 'than': .17, 'tayT': .045, 'tayP': .045, 'chanT': .035, 'chanP': .035, 'khan': .025, 'duoi': .025}}  # chia lưới: mặt dê được nhiều nhất
FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
def art(name, tris=2000, scale=1.0, ao=1.0):
    def wrap(fn): ART[name] = (fn, tris, scale, ao); return fn
    return wrap

if '--goi' not in sys.argv:
    from lib import *
    import lib
    from tro import person, blob, paint, FACE
    # Bớt lưới: trong trò mỗi vật chỉ cao vài trăm điểm ảnh.
    _ball, _cyl, _tube, _box = lib.ball, lib.cyl, lib.tube, lib.box
    def ball(loc, s, m, parent=None, rot=(0, 0, 0), seg=16): return _ball(loc, s, m, parent, rot, min(seg, 18))
    def cyl(loc, r, h, m, parent=None, rot=(0, 0, 0), bev=.02, verts=16, r2=None):
        o = _cyl(loc, r, h, m, parent, rot, 0, verts, r2); return o
    def box(loc, s, m, parent=None, rot=(0, 0, 0), bev=.03, seg=1): return _box(loc, s, m, parent, rot, bev, seg)
    def tube(pts, r, m, parent=None, taper=None, cyclic=False, res=2):
        o = _tube(pts, r, m, parent, taper, cyclic, res); o.data.resolution_u = 4; return o
    def ring(loc, R1, r, m, parent=None, rot=(0, 0, 0), n=20, k=6):
        return tube([(loc[0], loc[1], loc[2])] and [tuple(Vector(loc) + Matrix.Rotation(R(rot[2]), 3, 'Z') @ Matrix.Rotation(R(rot[1]), 3, 'Y') @ Matrix.Rotation(R(rot[0]), 3, 'X') @ Vector((R1 * math.cos(2 * math.pi * i / n), R1 * math.sin(2 * math.pi * i / n), 0))) for i in range(n)], r, m, parent, cyclic=True, res=1)
    def sign(t, size, loc, m, parent=None, rot=(90, 0, 0), ext=.02):
        o = text(t, FONT, size, ext, 0, m, parent, loc, rot); o.data.resolution_u = 2; return o
    K = {}
    def khuc(name, pivot=(0, 0, 0)):
        """mở một khúc mới: mọi vật tạo sau đây thuộc khúc này"""
        K['now'] = name; K['list'].append([name, pivot, []])
    def P(name, col, rough=.5, metal=0, emit=0, **k):
        return mat(name, col, rough, metal, emit=emit, **k)
    def pal():
        return dict(
            son=P('son', '#c8141b', .35), sondam=P('sondam', '#7d0a10', .4), vang=P('vang', '#ffc23d', .25, 1), kem=P('kem', '#fff0d2', .6), trang=P('trang', '#ffffff', .5),
            go=P('go', '#7a4524', .6), godam=P('godam', '#472413', .6), tre=P('tre', '#c9a04e', .5), trexanh=P('trexanh', '#5f9a3a', .5), la=P('la_', '#2f9440', .5), ladam=P('ladam', '#1c6b31', .5), lanon=P('lanon', '#7cc244', .5),
            dao=P('dao', '#ff86ae', .5), daonhat=P('daonhat', '#ffc4d8', .5), mai=P('mai_', '#ffd21f', .45), cam=P('cam_', '#ff8a14', .35), den=P('den', '#1b1416', .4), xam=P('xam', '#8f979f', .4), sat=P('sat', '#c9d2da', .25, 1),
            ngoc=P('ngoc', '#0e8a5f', .35), cham=P('cham', '#2151b5', .35), hong=P('hong', '#ff5f90', .45), tim=P('tim', '#7b2fa8', .45), da=P('da_', '#ffc49a', .5), ngoi=P('ngoi', '#b5482b', .6),
            sang=P('sang', '#ffd27a', .5, emit=1), sangdo=P('sangdo', '#ff4a2a', .5, emit=1), sangxanh=P('sangxanh', '#6fe8ff', .5, emit=1), sanghong=P('sanghong', '#ff7ab8', .5, emit=1), kinh=P('kinh', '#22384e', .1), nhua=P('nhua', '#e2231d', .3), nhuax=P('nhuax', '#1f7fe0', .3), dat=P('dat', '#b4582f', .7), rom=P('rom', '#e0b04a', .8))

    # ---------- Nhân vật ----------
    def tay(m, s, vai, tayao, da, to=.2, dai=.62, tu=None):
        """cánh tay thõng xuống từ vai, hơi gập khuỷu ra trước"""
        x, y, z = vai
        tube([(x, y, z), (x + .1 * s, y - .02, z - dai * .5), (x + .08 * s, y - .2, z - dai)], to, tayao, taper=[1.05, .95, .9], res=4)
        ring((x + .08 * s, y - .22, z - dai - .02), to * .92, .035, m['vang'], rot=(35, 0, 0), n=14)
        ball((x + .08 * s, y - .3, z - dai - .14), (to * .82, to * .82, to * .95), da)
    def chan(m, s, hong, quan, giay, dai=.62, to=.2):
        x, y, z = hong
        tube([(x, y, z + .1), (x, y - .02, z - dai * .5), (x, y + .02, z - dai)], to, quan, taper=[1.1, .95, .85], res=4)
        ring((x, y + .02, z - dai), to * .84, .03, m['vang'], n=14)
        ball((x, y - .09, z - dai - .12), (to * .85, to * 1.25, .13), giay)

    @art('de', 19000, .56)
    def de(m):
        L = M(); before = set(bpy.data.objects)
        goat(L, pose='chay', font=FONT)
        objs = [o for o in bpy.data.objects if o not in before]
        g = objs[0]; hoof = L['hoof']
        head = next(o for o in objs if o.type == 'EMPTY' and o.parent == g and abs(o.location.z - 1.98) < .01)
        def under(o, p):
            while o:
                if o == p: return True
                o = o.parent
            return False
        for o in objs:
            if o.type == 'EMPTY': continue
            if o.parent == g and o.data.materials and o.data.materials[0] == hoof: bpy.data.objects.remove(o); continue
        for o in list(bpy.data.objects):
            if o in before or o.type == 'EMPTY' or not o.data.materials: continue
            if o.data.materials[0] == L['mouth']: o.scale = (.27, .1, .13)
            if o.data.materials[0] == L['white'] and abs(o.location.z + .315) < .01: o.scale = (.17, .055, .05); o.location.y = -.875
        live = [o for o in bpy.data.objects if o not in before and o.type != 'EMPTY']
        K['list'].append(['than', (0, 0, .2), [o for o in live if not under(o, head)]])
        K['list'].append(['dau', (0, 0, 1.35), [o for o in live if under(o, head)]])
        # Lưng áo thêu mặt trống đồng và chữ LỘC, vì người chơi nhìn dê từ phía sau.
        khuc('than', (0, 0, .2))
        def lung(x, z):
            prof = [(-.2, .9), (.1, .84), (.35, .8), (.65, .74), (.95, .62), (1.18, .46), (1.3, .3)]
            rad = next((a + (b - a) * (z - z0) / (z1 - z0) for (z0, a), (z1, b) in zip(prof, prof[1:]) if z0 <= z <= z1), .8)
            return .86 * math.sqrt(max(.02, rad * rad - x * x))
        for r, w in ((.36, .022), (.29, .012)):
            tube([(r * math.cos(t), lung(r * math.cos(t), .56 + r * math.sin(t)) + .012, .56 + r * math.sin(t)) for t in [2 * math.pi * i / 24 for i in range(24)]], w, m['vang'], cyclic=True, res=1)
        for i in range(12):
            t = 2 * math.pi * i / 12; x, z = .325 * math.cos(t), .56 + .325 * math.sin(t); ball((x, lung(x, z) + .015, z), .022, m['vang'], seg=6)
        o = sign('LỘC', .27, (0, .84, .555), m['vang'], rot=(90, 0, 180), ext=.03); o.rotation_euler = (R(80), 0, R(180))
        # Đai lưng, túi lì xì, đuôi
        tube([(math.cos(t) * .80, math.sin(t) * .69, .2 + .02 * math.sin(3 * t)) for t in [2 * math.pi * i / 24 for i in range(24)]], .055, m['vang'], cyclic=True, res=2)
        for x, a in ((.52, 12), (-.55, -10)):
            q = empty((x, -.5, .06), (0, a, 30 * (1 if x > 0 else -1)), .34); box((0, 0, 0), (.62, .12, .9), m['son'], q); ring((0, -.08, .08), .14, .03, m['vang'], q, rot=(90, 0, 0), n=10)
        khuc('duoi', (0, .78, .12)); fluff([((0, .82, .16), .17), ((0, .95, .24), .15), ((0, 1.05, .34), .11)], L['wool'], vox=.05, it=3)
        for s, n in ((-1, 'tayT'), (1, 'tayP')):
            khuc(n, (.52 * s, 0, .98)); tay(m, s, (.52 * s, 0, .98), L['silk'], L['wool'], .2, .6)
            ball((.6 * s, -.38, .16), (.13, .15, .14), hoof)
        for s, n in ((-1, 'chanT'), (1, 'chanP')):
            khuc(n, (.36 * s, 0, 0)); chan(m, s, (.36 * s, 0, 0), m['kem'], hoof, .56, .235)
        # Khăn vấn thả hai dải bay phía sau
        khuc('khan', (0, .62, 2.5))
        for s in (-1, 1):
            tube([(.08 * s, .62, 2.5), (.2 * s, .85, 2.42), (.27 * s, 1.1, 2.2), (.36 * s, 1.35, 2.12)], .075, L['navy'], taper=[.7, 1.1, 1.2, .9], res=1); ball((.36 * s, 1.37, 2.12), .085, m['vang'], seg=8)

    def nguoi(who, scale=.6, tris=8000):
        @art('ho_' + who, tris, scale)
        def f(m):
            FACE[0] = True; L = M(); before = set(bpy.data.objects); person(L, who, 'gat' if who == 'ba' else 'hoi')
            objs = [o for o in bpy.data.objects if o not in before and o.type != 'EMPTY']
            head, bo = [], []
            for o in objs:
                bpy.context.view_layer.update()
                zs = [(o.matrix_world @ Vector(c)).z for c in o.bound_box]; (head if max(zs) > -.6 else bo).append(o)
            for o in bo: bpy.data.objects.remove(o)
            K['list'].append(['dau', (0, 0, -.8), head])
            ao = {'ba': '#7b2fa8', 'bac': '#1f56b8', 'chu': '#0f8a55', 'co': '#ff5f90'}[who]; A = P('aoho' + who, ao, .5); quan = {'ba': m['den'], 'bac': m['kem'], 'chu': m['den'], 'co': m['trang']}[who]
            khuc('than', (0, 0, -1.9))
            lathe([(.02, -2.35), (.82, -2.35), (.86, -2.2), (.8, -1.9), (.74, -1.5), (.62, -1.1), (.3, -.88), (.02, -.88)], A, scale=(1, .72, 1), seg=20)
            cyl((0, 0, -.8), .24, .3, m['da']); ring((0, 0, -.95), .33, .05, m['vang'], n=14)
            for i in range(4): ball((0, -.5 - .03 * i, -1.2 - .27 * i), .05, m['vang'], seg=8)
            ring((0, 0, -2.3), .7, .045, m['vang'], n=20)
            if who == 'ba':   # tạp dề hoa
                flat(smooth([(-.4, -1.35), (.4, -1.35), (.5, -2.25), (-.5, -2.25)], 2), .04, m['kem'], loc=(0, -.6, 0), rot=(-4, 0, 0), bev=0)
                for x, z in ((-.2, -1.6), (.22, -1.75), (-.1, -2.0), (.25, -2.12)): ball((x, -.66, z), (.07, .03, .07), m['hong'], seg=8)
            if who == 'co':   # túi xách
                box((.72, -.1, -1.95), (.16, .42, .36), m['vang'], bev=.05); tube([(.72, -.25, -1.8), (.6, -.1, -1.2), (.72, .1, -1.8)], .025, m['vang'])
            if who == 'bac': flat(smooth([(-.06, -1.02), (.06, -1.02), (.11, -1.6), (0, -1.75), (-.11, -1.6)], 1), .03, m['son'], loc=(0, -.62, 0), bev=0)
            for s, n in ((-1, 'tayT'), (1, 'tayP')):
                khuc(n, (.58 * s, 0, -1.12)); tay(m, s, (.58 * s, 0, -1.12), A, m['da'], .19, .62)
                if s == 1 and who == 'ba':   # đôi dép tổ ong
                    q = empty((.68, -.42, -1.86), (60, 0, 0), 1); flat(smooth([(-.13, -.3), (.13, -.3), (.16, .1), (.1, .32), (-.1, .32), (-.14, .1)], 2), .09, m['mai'], q, bev=.01); tube([(-.13, -.1, .02), (0, -.2, .12), (.13, -.1, .02)], .04, m['mai'], q)
                if s == 1 and who == 'co':   # điện thoại đang quay
                    q = empty((.68, -.44, -1.84), (20, 0, 0), 1); box((0, 0, .1), (.2, .05, .42), m['den'], q); box((0, -.03, .1), (.17, .01, .36), m['sangxanh'], q, bev=0)
                if s == 1 and who == 'bac': tube([(.68, -.42, -1.6), (.68, -.45, -3.0)], .045, m['go']); ring((.68, -.33, -1.56), .1, .045, m['go'], rot=(0, 90, 0), n=10)
                if s == 1 and who == 'chu': cyl((.68, -.44, -1.8), .1, .3, m['mai']); cyl((.68, -.44, -1.63), .1, .06, m['trang'])
            for s, n in ((-1, 'chanT'), (1, 'chanP')):
                khuc(n, (.32 * s, 0, -2.3)); chan(m, s, (.32 * s, 0, -2.3), quan, m['godam'] if who != 'co' else m['son'], .56, .22)
    for who in ('ba', 'bac', 'chu', 'co'): nguoi(who)

    # ---------- Đồ nhặt ----------
    @art('xu', 900, 1)
    def xu(m):
        khuc('a'); cyl((0, 0, 0), .34, .09, m['vang'], rot=(90, 0, 0), verts=30)
        for y in (-.05, .05): ring((0, y, 0), .29, .035, m['vang'], rot=(90, 0, 0), n=15); box((0, y, 0), (.13, .03, .13), m['sondam'], bev=0)
        for a in range(4):
            for y in (-.055, .055): ball((.2 * math.cos(R(a * 90)), y, .2 * math.sin(R(a * 90))), (.035, .02, .035), m['cam'], seg=6)
    @art('bao', 1500, 1)
    def bao(m):
        khuc('a'); box((0, 0, 0), (.62, .12, .92), m['son'], bev=.03)
        for y, r in ((-.07, 0), (.07, 180)):
            flat([(-.3, .44), (.3, .44), (.3, .22), (0, 0), (-.3, .22)], .02, m['sondam'], loc=(0, y, 0), bev=0); cyl((0, y * 1.3, .05), .12, .03, m['vang'], rot=(90, 0, 0), verts=14)
            sign('LỘC', .2, (0, y * 1.05, -.27), m['vang'], rot=(90, 0, r), ext=.012)
            tube([(x, y, z) for x, z in rrect(.54, .84, .05, 1)], .014, m['vang'], cyclic=True, res=1)
    @art('namcham', 700, 1)
    def namcham(m):
        khuc('a'); n = 14
        tube([(-.26, 0, -.34), (-.26, 0, 0)] + [(-.26 * math.cos(math.pi * i / n), 0, .26 * math.sin(math.pi * i / n)) for i in range(1, n)] + [(.26, 0, 0), (.26, 0, -.34)], .12, m['nhua'], res=3)
        for x in (-.26, .26): cyl((x, 0, -.36), .128, .16, m['sat'], verts=12)
        for x in (-.26, .26): tube([(x - .05, 0, -.5), (x + .04, 0, -.57), (x - .04, 0, -.62), (x + .05, 0, -.7)], .025, m['sangxanh'], res=1)
    @art('non', 700, 1)
    def non(m):
        khuc('a')
        lathe([(.02, .34), (.3, .06), (.58, -.2), (.56, -.24), (.02, .22)], m['rom'], seg=20)
        for r, z in ((.14, .22), (.27, .1), (.42, -.04), (.55, -.17)): ring((0, 0, z), r, .013, m['tre'], n=18)
        tube([(-.42, 0, -.1), (-.24, -.05, -.45), (0, -.08, -.55), (.24, -.05, -.45), (.42, 0, -.1)], .028, m['son'])
        flower_(m, (.2, -.2, .06), .11, 'dao', (40, 0, 20))
    @art('phaobay', 1600, 1)
    def phaobay(m):
        khuc('a'); cyl((0, 0, 0), .2, .7, m['son'], verts=14); cyl((0, 0, .5), .2, .34, m['vang'], r2=.0, verts=14)
        for z in (-.28, .28): ring((0, 0, z), .205, .03, m['vang'], n=14)
        sign('TẾT', .2, (0, -.2, 0), m['vang'], ext=.02); sign('TẾT', .2, (0, .2, 0), m['vang'], rot=(90, 0, 180), ext=.02)
        for a in range(3): q = empty((0, 0, 0), (0, 0, a * 120 + 30)); flat([(.18, -.1), (.42, -.42), (.18, -.32)], .04, m['cham'], q, bev=0)
        cyl((0, 0, -.5), .09, .34, m['sang'], r2=.16, verts=10); cyl((0, 0, -.62), .05, .3, m['sangdo'], r2=.1, verts=8)
    def flower_(m, loc, r, kind='dao', rot=(0, 0, 0), parent=None):
        q = empty(loc, rot, r, parent)
        for i in range(5):
            a = R(72 * i); ball((.55 * math.sin(a), 0, .55 * math.cos(a)), (.44, .14, .52), m[kind], q, rot=(0, math.degrees(a), 0), seg=6)
        ball((0, -.12, 0), .2, m['mai'] if kind != 'mai' else m['cam'], q, seg=6); return q
    @art('hoa2', 1100, 1)
    def hoa2(m):
        khuc('a');
        for r in (0, 180): flower_(m, (0, 0, 0), .5, 'mai', (0, 0, r))
        for y, r in ((-.16, 0), (.16, 180)): sign('x2', .42, (0, y, 0), m['son'], rot=(90, 0, r), ext=.03)

    # ---------- Chướng ngại: nhảy qua ----------
    @art('chung', 1900, 1)
    def chung_(m):
        khuc('a'); box((0, 0, .1), (1.75, .95, .1), m['go']);
        for x in (-.7, 0, .7): box((x, 0, .03), (.12, .9, .08), m['godam'], bev=0)
        for x, y, z, r in ((-.56, 0, .36, 4), (0, .02, .36, -3), (.56, -.02, .36, 6), (-.28, 0, .78, -6), (.28, .02, .78, 9)):
            q = empty((x, y, z), (0, 0, r)); box((0, 0, 0), (.5, .56, .4), m['ladam'], q, bev=.05)
            for d in (-.11, .11): box((d, 0, 0), (.04, .59, .43), m['kem'], q, bev=0); box((0, d, 0), (.53, .04, .43), m['kem'], q, bev=0)
            box((0, -.3, 0), (.17, .02, .17), m['son'], q, rot=(0, 45, 0), bev=0); box((0, .3, 0), (.17, .02, .17), m['son'], q, rot=(0, 45, 0), bev=0)
    @art('ghe', 2000, 1)
    def ghe(m):   # bàn trà đá ghế nhựa
        khuc('a')
        def g(x, y, c, s=1, r=0):
            q = empty((x, y, 0), (0, 0, r), s); box((0, 0, .42), (.44, .44, .07), m[c], q, bev=.03); ring((0, 0, .46), .1, .02, m['den'], q, n=8)
            for a in (-1, 1):
                for b in (-1, 1): tube([(a * .16, b * .16, .4), (a * .23, b * .23, 0)], .04, m[c], q, res=1)
            for a in (0, 90, 180, 270): e = empty((0, 0, 0), (0, 0, a), 1, q); box((0, -.2, .25), (.36, .03, .05), m[c], e, bev=0)
        g(-.68, .05, 'nhua', 1.0, 12); g(.7, -.05, 'nhua', 1.0, -15); g(0, 0, 'nhuax', 1.3, 0)
        cyl((-.12, -.05, .72), .07, .2, m['sangxanh'], r2=.09, verts=10); cyl((.14, .08, .7), .07, .18, m['cam'], r2=.09, verts=10)
        ball((0, -.18, .7), (.11, .11, .09), m['trang'], seg=10); tube([(.09, -.18, .72), (.2, -.2, .78)], .02, m['trang'], res=1); cyl((-.2, .16, .64), .12, .03, m['trang'], verts=12)
        for i in range(6): ball((-.2 + .05 * math.cos(i), .16 + .05 * math.sin(i), .67), .025, m['son'], seg=6)
    @art('ganh', 2300, 1)
    def ganh(m):  # đôi quang gánh trái cây
        khuc('a')
        for s in (-1, 1):
            x = .62 * s; lathe([(.02, .1), (.3, .1), (.42, .32), (.45, .36), (.38, .34), (.02, .26)], m['tre'], loc=(x, 0, 0), seg=16)
            for z, r in ((.17, .345), (.26, .4)): ring((x, 0, z), r, .018, m['go'], n=16)
            for a in range(4): tube([(x + .42 * math.cos(R(a * 90 + 45)), .42 * math.sin(R(a * 90 + 45)), .35), (x, 0, 1.0)], .014, m['go'], res=1)
            fr = ['cam', 'son', 'mai'] if s < 0 else ['lanon', 'dao', 'ladam']
            rnd = random.Random(s + 5)
            for i in range(11): a = i * 2.4; q = .27 * math.sqrt(i / 11); ball((x + q * math.cos(a), q * math.sin(a), .42 + .12 * (1 - q / .27)), .1, m[fr[i % 3]], seg=8)
        tube([(-.9, 0, .96), (-.4, 0, 1.03), (.4, 0, 1.03), (.9, 0, .96)], .04, m['tre'])
    @art('phaohop', 1500, 1)
    def phaohop(m):  # thùng quà Tết và dây pháo
        khuc('a'); box((-.42, 0, .36), (.76, .72, .7), m['son'], bev=.03); box((-.42, 0, .36), (.12, .74, .72), m['vang'], bev=0); box((-.42, 0, .36), (.78, .12, .72), m['vang'], bev=0)
        for s in (-1, 1): ring((-.42 + .13 * s, 0, .8), .11, .035, m['vang'], rot=(90, 30 * s, 0), n=10)
        box((.42, .04, .27), (.7, .66, .52), m['ngoc'], rot=(0, 0, 8), bev=.03); box((.42, .04, .56), (.76, .72, .1), m['vang'], rot=(0, 0, 8), bev=.02); sign('QUÀ TẾT', .17, (.37, -.31, .27), m['vang'], rot=(90, 0, 8), ext=.01)
        for i in range(12): a = i * .5; cyl((.42 + .2 * math.cos(a), .04 + .2 * math.sin(a), .66 + .012 * i), .035, .13, m['son'], rot=(90, 0, i * 30), verts=7)

    # ---------- Chướng ngại: trượt dưới ----------
    @art('bang', 4200, 1)
    def bang(m):
        khuc('a')
        for s in (-1, 1):
            x = 1.12 * s; tube([(x, 0, 0), (x + .02 * s, 0, 1.4), (x, 0, 2.75)], .075, m['tre'], res=2)
            for z in (.5, 1.1, 1.7, 2.3): ring((x + .015 * s, 0, z), .08, .018, m['go'], n=8)
            box((x, 0, .06), (.42, .5, .12), m['xam'], bev=.02)
            q = empty((x, -.02, 2.72), (0, 0, 0), .16); ball((0, 0, 0), (1, 1, .85), m['sangdo'], q, seg=12); cyl((0, 0, .85), .4, .2, m['vang'], q, verts=10); cyl((0, 0, -.85), .4, .2, m['vang'], q, verts=10); cyl((0, 0, -1.4), .12, .9, m['son'], q, verts=6)
        box((0, 0, 1.78), (2.1, .06, .92), m['son'], bev=.01);
        for y in (-.035, .035): tube([(x, y, 1.78 + z) for x, z in rrect(2.0, .82, .06, 1)], .018, m['vang'], cyclic=True, res=1)
        sign('CHÚC MỪNG', .27, (0, -.04, 1.95), m['vang'], ext=.012); sign('NĂM MỚI', .33, (0, -.04, 1.59), m['vang'], ext=.012)
        for i in range(9): x = -1 + i * .25; flat([(x - .1, 1.32), (x + .1, 1.32), (x, 1.14)], .015, m[('vang', 'ngoc', 'hong')[i % 3]], bev=0)
    @art('phoi', 2400, 1)
    def phoi(m):  # sào phơi quần áo
        khuc('a')
        for s in (-1, 1):
            for d in (-1, 1): tube([(1.12 * s, .3 * d, 0), (1.12 * s, -.06 * d, 2.35)], .05, m['tre'], res=1)
        tube([(-1.3, 0, 2.16), (0, 0, 2.1), (1.3, 0, 2.16)], .05, m['trexanh'], res=1)
        def ao(x, c, w=.52, h=.68):
            flat([(x - w / 2 - .16, 2.0), (x - w / 2, 2.12), (x - .1, 2.12), (x, 2.05), (x + .1, 2.12), (x + w / 2, 2.12), (x + w / 2 + .16, 2.0), (x + w / 2 + .04, 1.84), (x + w / 2 - .06, 1.92), (x + w / 2 - .02, 2.12 - h), (x - w / 2 + .02, 2.12 - h), (x - w / 2 + .06, 1.92), (x - w / 2 - .04, 1.84)], .07, m[c], bev=.01)
        ao(-.66, 'cham', .5, .86); ao(.62, 'hong', .46, .9)
        flat([(-.27, 2.12), (.17, 2.12), (.23, 1.22), (0, 1.22), (-.05, 1.8), (-.1, 1.22), (-.33, 1.22)], .07, m['mai'], bev=.01)
        for x, z in ((-.66, 1.6), (-.55, 1.42), (-.78, 1.45)): flower_(m, (x, -.05, z), .09, 'daonhat')
        for x in (.5, .74): flower_(m, (x, -.05, 1.5), .08, 'mai')
        for x in (-.9, -.42, -.2, .1, .4, .85): box((x, -.02, 2.17), (.04, .1, .12), m['nhua'], bev=0)

    # ---------- Chướng ngại: phải né ----------
    def cayqua(m, loc, r=.6, h=1.1, n=26, seed=2, qua='cam', parent=None):
        rnd = random.Random(seed); e = empty(loc, (0, 0, 0), 1, parent)
        tube([(0, 0, 0), (.03, 0, h * .3)], .07, m['godam'], e, res=1)
        for i in range(8): a = i * 2.4; k = i / 8; q = r * .55 * math.sin(math.pi * (.25 + .7 * k)); ball((q * math.cos(a), q * math.sin(a), h * (.3 + .62 * k)), (r * .55, r * .55, r * .48), m[('la', 'ladam')[i % 2]], e, seg=8)
        for i in range(n):
            k = i / n; a = i * 2.4; q = r * (.98 - .55 * k) * (1 if k < .75 else .8); ball((q * math.cos(a), q * math.sin(a), h * (.24 + .85 * k)), .085, m[qua], e, seg=8)
        for i in range(16):
            k = rnd.random(); a = rnd.uniform(0, 6.28); q = r * (1.05 - .6 * k); ball((q * math.cos(a), q * math.sin(a), h * (.25 + .85 * k)), (.1, .035, .05), m['lanon'], e, rot=(0, rnd.uniform(-40, 40), math.degrees(a)), seg=6)
        return e
    def chau(m, loc, r=.42, c='cham', parent=None):
        e = empty(loc, (0, 0, 0), r / .42, parent); lathe([(.02, 0), (.26, 0), (.3, .06), (.42, .34), (.4, .46), (.46, .5), (.44, .55), (.34, .53), (.02, .48)], m['trang'] if c == 'cham' else m[c], e, seg=18)
        k = m['cham'] if c == 'cham' else m['vang']
        for z, q in ((.12, .335), (.42, .42)): ring((0, 0, z), q, .018, k, e, n=18)
        for i in range(8): a = R(45 * i); ball((.385 * math.cos(a), .385 * math.sin(a), .27), (.055, .055, .055), k, e, seg=6)
        return e
    @art('quat', 3000, 1)
    def quat(m):
        khuc('a'); chau(m, (0, 0, 0), .62); cayqua(m, (0, 0, .75), .78, 1.6, 40)
        box((0, -.85, 1.25), (.3, .03, .5), m['son'], rot=(-8, 0, 8), bev=.01); sign('LỘC', .16, (0, -.88, 1.25), m['vang'], rot=(82, 0, 8), ext=.01)
        for a in (20, 140, 260): lantern_(m, (.75 * math.cos(R(a)), .75 * math.sin(R(a)), 1.3), .12)
    def lantern_(m, loc, r, parent=None, c='sangdo'):
        q = empty(loc, (0, 0, 0), r, parent); ball((0, 0, 0), (1, 1, .82), m[c], q, seg=16)
        for a in range(0, 180, 45): ring((0, 0, 0), 1.01, .03, m['vang'], q, rot=(90, 0, a), n=12)
        for z in (.8, -.8): cyl((0, 0, z), .42, .2, m['vang'], q, verts=10)
        cyl((0, 0, -1.35), .1, .9, m['son'], q, r2=.2, verts=6); return q
    @art('xemay', 4600, 1)
    def xemay(m):   # xe máy chở cây quất, chạy ngược chiều nên mặt xe quay về người chơi
        khuc('a')
        for y in (-.72, .62):
            ring((0, y, .3), .25, .085, m['den'], rot=(0, 90, 0), n=18); cyl((0, y, .3), .19, .05, m['sat'], rot=(0, 90, 0), verts=12)
            for a in range(4): box((0, y, .3), (.03, .36, .03), m['sat'], rot=(a * 45, 0, 0), bev=0)
        blob(lambda d: Vector((d.x * .2, d.y * .62 + .1, d.z * .2 + .52)), '#1f7fe0', paint('xe1', .3, .5, 0), sub=2)
        blob(lambda d: Vector((d.x * (.26 + .06 * d.z), d.y * .1 - .5 + .1 * d.z, d.z * .38 + .66)), '#1f7fe0', paint('xe1', .3, .5, 0), sub=2)
        box((0, .22, .8), (.3, .74, .12), m['den'], bev=.05); ball((0, -.6, .96), (.16, .12, .14), m['nhuax'], seg=10); cyl((0, -.71, .96), .1, .03, m['sang'], rot=(90, 0, 0), verts=12)
        tube([(-.36, -.42, 1.12), (-.14, -.52, 1.08), (.14, -.52, 1.08), (.36, -.42, 1.12)], .03, m['den'], res=1)
        for s in (-1, 1): tube([(.3 * s, -.48, 1.1), (.4 * s, -.5, 1.34)], .014, m['sat'], res=1); ball((.4 * s, -.5, 1.38), (.08, .02, .06), m['sat'], seg=8); ball((.2 * s, -.62, .8), (.05, .03, .05), m['cam'], seg=6)
        tube([(.18, .2, .34), (.2, .8, .4)], .055, m['sat'], res=1)
        # chú tài xế
        tube([(-.14, .1, .86), (-.24, -.25, .84), (-.2, -.3, .42)], .1, m['cham'], res=2); tube([(.14, .1, .86), (.24, -.25, .84), (.2, -.3, .42)], .1, m['cham'], res=2)
        for s in (-1, 1): ball((.2 * s, -.38, .38), (.08, .15, .06), m['den'], seg=8)
        lathe([(.02, .8), (.22, .8), (.26, 1.1), (.22, 1.38), (.02, 1.45)], m['mai'], loc=(0, .1, 0), seg=14)
        for s in (-1, 1): tube([(.22 * s, .08, 1.34), (.36 * s, -.1, 1.16), (.34 * s, -.4, 1.14)], .075, m['mai'], res=2); ball((.34 * s, -.44, 1.14), .075, m['da'], seg=8)
        ball((0, .04, 1.64), (.21, .21, .23), m['da'], seg=14); ball((0, .08, 1.74), (.26, .27, .22), m['son'], seg=14); box((0, -.17, 1.7), (.34, .14, .03), m['son'], rot=(15, 0, 0), bev=.01)
        for s in (-1, 1): ball((.075 * s, -.165, 1.63), (.03, .02, .038), m['den'], seg=6)
        tube([(-.06, -.17, 1.54), (0, -.18, 1.52), (.06, -.17, 1.54)], .014, m['sondam'], res=1); ball((0, -.19, 1.585), (.03, .03, .025), m['da'], seg=6)
        chau(m, (0, .78, .82), .28, 'dat'); cayqua(m, (0, .78, 1.12), .46, 1.15, 24, 4)
        tube([(-.3, .5, 1.2), (0, 1.1, 1.3), (.3, .5, 1.2)], .02, m['nhua'], res=1)
    @art('xetai', 5200, 1)
    def xetai(m):  # xe tải nhỏ chở đào, dài bốn mét rưỡi
        khuc('a'); C = P('cabin', '#17a08f', .3)
        for y in (-1.45, 1.35):
            for s in (-1, 1): ring((.82 * s, y, .34), .25, .1, m['den'], rot=(0, 90, 0), n=16); cyl((.86 * s, y, .34), .16, .08, m['sat'], rot=(0, 90, 0), verts=10)
        box((0, 0, .56), (1.6, 4.3, .2), m['den'], bev=.03)
        box((0, -1.62, 1.12), (1.76, 1.05, 1.0), C, bev=.12); box((0, -1.55, 1.78), (1.62, .86, .56), C, bev=.14); box((0, -2.0, 1.76), (1.4, .06, .42), m['kinh'], rot=(-6, 0, 0), bev=.02)
        for s in (-1, 1):
            box((.83 * s, -1.55, 1.76), (.04, .6, .36), m['kinh'], bev=.01); cyl((.6 * s, -2.15, .98), .13, .05, m['sang'], rot=(90, 0, 0), verts=14); ring((.6 * s, -2.16, .98), .15, .02, m['sat'], rot=(90, 0, 0), n=14); box((1.0 * s, -2.0, 1.6), (.1, .06, .28), m['den'], bev=.02)
        box((0, -2.17, .92), (.7, .04, .3), m['den'], bev=.01);
        for i in range(4): box((0, -2.2, .82 + i * .07), (.64, .02, .025), m['sat'], bev=0)
        box((0, -2.18, .52), (1.7, .16, .2), m['sat'], bev=.04); box((0, -2.28, .52), (.46, .02, .14), m['kem'], bev=0); sign('29T-0602', .1, (0, -2.295, .52), m['den'], ext=.005)
        box((0, -2.17, 1.32), (1.3, .03, .2), m['kem'], bev=0); sign('CHỞ TẾT VỀ NHÀ', .15, (0, -2.19, 1.32), m['son'], ext=.008)
        box((0, .55, .74), (1.76, 3.1, .12), m['go'], bev=.02)
        for s in (-1, 1):
            for z in (.95, 1.18): box((.86 * s, .55, z), (.05, 3.1, .15), m['mai'], bev=.01)
            for y in (-.95, 0, 1, 2.05): box((.88 * s, y, 1.02), (.06, .08, .55), C, bev=0)
        for y, z in ((2.08, .95), (2.08, 1.18)): box((0, y, z), (1.72, .05, .15), m['mai'], bev=.01)
        for i, (x, y) in enumerate(((-.42, -.5), (.42, -.2), (-.4, .55), (.4, .95), (-.38, 1.6))): chau(m, (x, y, .8), .26, 'dat'); caydao(m, (x, y, 1.05), 1.35, i + 3, 22, k='dao' if i % 2 else 'daonhat')
    def hoa5(loc, r, m, huong, parent=None):
        """một bông năm cánh hai mặt, hai mươi mặt tam giác"""
        def dung_(bm):
            for s in (1, -1):
                g = bm.verts.new((0, 0, -.12 * s if s > 0 else .02)); v = [bm.verts.new(((1 if i % 2 == 0 else .52) * math.cos(R(36 * i)), (1 if i % 2 == 0 else .52) * math.sin(R(36 * i)), (.2 if i % 2 == 0 else .05) + (0 if s > 0 else -.03))) for i in range(10)]
                for i in range(10): bm.faces.new((g, v[i], v[(i + 1) % 10]) if s > 0 else (g, v[(i + 1) % 10], v[i]))
        q = Vector(huong).to_track_quat('Z', 'Y').to_euler(); o = lib._obj(('hoa5',), dung_, m, parent, loc, (0, 0, 0), r); o.rotation_euler = q; return o
    def caydao(m, loc, h=2, seed=1, n=40, parent=None, k='dao', r=.05, fs=.085):
        rnd = random.Random(seed); e = empty(loc, (0, 0, 0), 1, parent); tips = []
        def grow(p, d, l, rr, dep):
            pts = [p]; q = Vector(p); dd = Vector(d)
            for i in range(3):
                dd = (dd + Vector((rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), rnd.uniform(-.05, .25)))).normalized(); q = q + dd * l / 3; pts.append(tuple(q)); tips.append(tuple(q)) if dep < 2 else 0
            tube(pts, rr, m['godam'], e, taper=[1, .8, .6, .4], res=1)
            if dep:
                for i in range(3): a = rnd.uniform(0, 6.28); grow(pts[1 + i % 3], (math.cos(a) * .8, math.sin(a) * .8, .7), l * .62, rr * .55, dep - 1)
        grow((0, 0, 0), (0, 0, 1), h * .62, r * h, 2)
        for i in range(n):
            t = rnd.choice(tips); o = Vector(t) + Vector([rnd.uniform(-.09, .09) * h * .7 for _ in range(3)]); s = fs * h * rnd.uniform(.8, 1.35)
            huong = Vector((o.x, o.y, max(.1, o.z - h * .45))) + Vector([rnd.uniform(-.5, .5) * h for _ in range(3)]); hoa5(tuple(o), s * 1.25, m[k if i % 3 else 'dao' if k == 'daonhat' else 'daonhat'] if k != 'mai' else m['mai'], huong, e)
            if i % 4 == 0: ball(tuple(o + Vector((.06, 0, .08)) * h), (.02 * h, .05 * h, .02 * h), m['lanon'], e, seg=6)
        return e
    @art('quay', 4300, 1)
    def quay(m):  # xe phở
        khuc('a'); box((0, 0, .72), (1.5, .8, .8), m['ngoc'], bev=.03); box((0, 0, 1.14), (1.66, .94, .07), m['sat'], bev=.01)
        for x in (-.5, .5): ring((x, -.42, .3), .24, .05, m['den'], rot=(90, 0, 0), n=16); cyl((x, -.42, .3), .05, .1, m['sat'], rot=(90, 0, 0), verts=8); [box((x, -.42, .3), (.42, .02, .03), m['sat'], rot=(0, a, 0), bev=0) for a in (0, 60, 120)]
        box((0, -.42, .78), (1.2, .03, .42), m['kem'], bev=.01); sign('PHỞ', .4, (0, -.44, .78), m['son'], ext=.012)
        for s in (-1, 1):
            for y in (-.38, .38): tube([(.74 * s, y, 1.1), (.74 * s, y, 2.2)], .03, m['sat'], res=1)
        for i in range(8): x = -.88 + i * .25; box((x, 0, 2.27), (.25, 1.24, .05), m[('son', 'kem')[i % 2]], rot=(0, 0, 0), bev=0); flat(smooth([(x - .125, 2.26), (x + .125, 2.26), (x + .125, 2.1), (x, 2.02), (x - .125, 2.1)], 1), .02, m[('son', 'kem')[i % 2]], loc=(0, -.62, 0), bev=0)
        cyl((-.4, .05, 1.38), .28, .42, m['sat'], verts=18); ring((-.4, .05, 1.59), .28, .025, m['sat'], n=16); cyl((-.4, .05, 1.57), .25, .02, m['cam'], verts=16)
        for i, x in enumerate((.12, .42, .66)): lathe([(.02, 0), (.08, 0), (.16, .12), (.15, .12), (.02, .05)], m['trang'], loc=(x, -.18 + .2 * (i % 2), 1.18), seg=12); ball((x, -.18 + .2 * (i % 2), 1.27), (.12, .12, .04), m['kem'], seg=8); ball((x + .03, -.2 + .2 * (i % 2), 1.31), (.05, .04, .02), m['la'], seg=6)
        lantern_(m, (-.62, -.55, 1.86), .13); lantern_(m, (.62, -.55, 1.86), .13); tube([(0, 0, 2.2), (0, 0, 2.0)], .012, m['den'], res=1); ball((0, 0, 1.95), .08, m['sang'], seg=8)
    @art('lan', 5000, 1)
    def lan(m):  # đầu lân và người múa
        khuc('dau', (0, 0, 1.25))
        blob(lambda d: Vector((d.x * .78, d.y * .62, d.z * .56 + 1.75)), '#e2231d', paint('lan1', .4, .3, 0), sub=3)
        for s in (-1, 1):
            ball((.33 * s, -.5, 1.92), (.22, .16, .24), m['trang'], seg=12); ball((.33 * s, -.63, 1.92), (.11, .06, .14), m['den'], seg=10); ball((.36 * s, -.69, 1.98), .035, m['trang'], seg=6); ring((.33 * s, -.52, 1.92), .24, .05, m['vang'], rot=(78, 0, 0), n=12)
            for i in range(5): ball((.33 * s + (i - 2) * .1, -.5, 2.2 - .02 * (i - 2) ** 2), (.08, .08, .07), m['trang'], seg=6)
            ball((.82 * s, 0, 1.95), (.1, .2, .26), m['mai'], rot=(0, 25 * s, 0), seg=8); ball((.6 * s, -.36, 1.55), (.13, .1, .13), m['mai'], seg=8)
            for i in range(4): ball((.7 * s, .1, 1.45 + i * .18), .1, m['trang'], seg=6)
        cyl((0, -.35, 2.42), .09, .3, m['vang'], r2=.02, verts=8, rot=(15, 0, 0)); ball((0, -.62, 1.72), (.17, .14, .12), m['mai'], seg=10); flower_(m, (0, -.58, 2.2), .12, 'mai')
        blob(lambda d: Vector((d.x * .6, d.y * .24 - .5, d.z * .14 + 1.34)), '#5a0d14', paint('lan2', .5, 0, 0), sub=2)
        for x in (-.4, -.24, -.08, .08, .24, .4): box((x, -.7, 1.44), (.12, .05, .1), m['trang'], bev=.01)
        for i in range(11): a = R(180 + 18 * i); ball((.62 * math.cos(a), -.45 + .1 * math.sin(a), 1.2 + .06 * math.sin(a)), (.1, .1, .09), m['trang'], seg=6)
        ball((0, -.62, 1.28), (.16, .2, .04), m['hong'], seg=8)
        khuc('than', (0, 0, 0))
        for i in range(5):
            y = .3 + i * .34; blob(lambda d, y=y, i=i: Vector((d.x * .56, d.y * .26 + y, d.z * .4 + 1.38 - .05 * i)), ('#ffc02a', '#e2231d')[i % 2], paint('lan3', .5, .2, 0), sub=2)
            for x in (-.42, -.2, 0, .2, .42): ball((x, y + .12, .98 - .05 * i + abs(x) * .1), (.1, .06, .1), m['trang'], seg=6)
        for y in (-.05, 1.5):
            for s in (-1, 1): tube([(.2 * s, y, 1.1), (.24 * s, y - .06, .6), (.22 * s, y, .14)], .13, m['mai'], res=2); ball((.22 * s, y - .06, .09), (.11, .18, .09), m['den'], seg=8); [ring((.23 * s, y - .02, z), .14, .03, m['trang'], n=8) for z in (.3, .72)]

    # ---------- Cảnh hai bên: mặt tiền quay về +X (đường) ----------
    def nha(name, w, tang, tuong, cua, bien, chu, mai_, seed):
        @art(name, 8500, 1)
        def f(m):
            khuc('a'); rnd = random.Random(seed); W = P('tuong' + name, tuong, .7); S = P('song' + name, cua, .5); h = 2.9; d = 3.2; q = empty((0, 0, 0), (0, 0, 90))   # dựng mặt tiền quay về -Y rồi xoay sang +X
            H = h * tang; box((0, d / 2, H / 2), (w, d, H), W, q, bev=.04)
            for t in range(tang):
                z = t * h; box((0, -.05, z + h - .1), (w + .14, .3, .16), m['kem'], q, bev=.02)
                for s in (-1, 1): box((s * (w / 2 - .1), -.03, z + h / 2), (.2, .12, h - .2), m['kem'], q, bev=.01)
            # tầng trệt: cửa hàng sáng đèn
            box((0, -.02, 1.12), (w - .55, .08, 2.15), m['sang'], q, bev=0)
            n = 4
            for i in range(n + 1): box((-(w - .6) / 2 + i * (w - .6) / n, -.08, 1.12), (.07, .06, 2.15), m['godam'], q, bev=0)
            for z in (.12, 1.5): box((0, -.08, z), (w - .55, .06, .09), m['godam'], q, bev=0)
            for i in range(5): x = -(w - 1) / 2 + i * (w - 1) / 4; box((x, -.18, .3 + .16 * (i % 2)), (.38, .32, .5), m[rnd.choice(['son', 'ngoc', 'cham', 'cam', 'mai'])], q, bev=.02)
            for i in range(7): x = -w / 2 + .1 + (i + .5) * (w - .2) / 7; box((x, -.5, 2.42), ((w - .2) / 7, 1.05, .05), m[(mai_, 'kem')[i % 2]], q, rot=(-18, 0, 0), bev=0); box((x, -1.0, 2.2), ((w - .2) / 7, .03, .2), m[(mai_, 'kem')[i % 2]], q, bev=0)
            box((0, -.16, 2.92), (w - .3, .12, .62), m[bien], q, bev=.02); sign(chu, .42 if len(chu) < 9 else .3, (0, -.24, 2.92), m['sang'] if bien != 'mai' else m['son'], q, ext=.02)
            for i in range(9): ball((-(w - .4) / 2 + i * (w - .4) / 8, -.24, 3.24), .045, m['sang'], q, seg=6)
            # tầng trên: ban công, cửa sổ, cây cảnh
            for t in range(1, tang):
                z = t * h + .42; box((0, -.5, z - .08), (w - .2, .95, .12), m['kem'], q, bev=.02)
                for i in range(11): box((-(w - .35) / 2 + i * (w - .35) / 10, -.92, z + .3), (.045, .045, .62), m['trang'], q, bev=0)
                box((0, -.92, z + .63), (w - .25, .08, .07), S, q, bev=.01)
                for x in (-w * .22, w * .22):
                    box((x, -.03, z + 1.05), (w * .3, .06, 1.6), m['sang'] if rnd.random() < .72 else m['kinh'], q, bev=0); box((x, -.07, z + 1.05), (.05, .05, 1.6), S, q, bev=0); box((x, -.07, z + 1.35), (w * .3, .05, .05), S, q, bev=0)
                    for s in (-1, 1): box((x + s * w * .19, -.1, z + 1.05), (w * .09, .05, 1.65), S, q, bev=0); [box((x + s * w * .19, -.135, z + .5 + k * .2), (w * .07, .02, .05), m['kem'], q, bev=0) for k in range(6)]
                if t == 1: lantern_(m, (-w * .42, -.95, z + 1.3), .2, q); lantern_(m, (w * .42, -.95, z + 1.3), .2, q)
                for x in (-w * .3, 0, w * .33): box((x, -.75, z + .12), (.3, .24, .22), m['dat'], q, bev=0); [ball((x + rnd.uniform(-.14, .14), -.78 + rnd.uniform(-.08, .05), z + .32 + rnd.uniform(0, .16)), .1, m[rnd.choice(['la', 'dao', 'mai', 'lanon'])], q, seg=6) for _ in range(5)]
            # cờ dây và mái
            for i in range(8): x = -w / 2 + (i + .5) * w / 8; flat([(x - .15, H - .12), (x + .15, H - .12), (x, H - .42)], .02, m[('son', 'mai')[i % 2]], q, loc=(0, -.26, 0), bev=0)
            if seed % 2:
                box((0, .55, H + .42), (w * 1.08, 1.7, .1), m['ngoi'], q, rot=(28, 0, 0), bev=0)
                for i in range(12): cyl((-w * .5 + i * w / 11, .5, H + .5), .07, 1.72, m['ngoi'], q, rot=(118, 0, 0), verts=6)
                flat(smooth([(-w / 2, H), (w / 2, H), (w / 2, H + .3), (0, H + .95), (-w / 2, H + .3)], 1), .12, m['kem'], q, loc=(0, .02, 0), bev=0)
            else:
                box((0, .1, H + .25), (w, .14, .5), m['kem'], q, bev=.02); cyl((w * .2, 1.4, H + .75), .5, .95, m['sat'], q, verts=14); [box((w * .2 + a * .4, 1.4 + b * .4, H + .15), (.06, .06, .5), m['xam'], q, bev=0) for a in (-1, 1) for b in (-1, 1)]
                for i in range(5): x = -w * .4 + i * w * .2; ball((x, .05, H + .62), (.2, .16, .2), m[('la', 'dao', 'la', 'mai', 'ladam')[i]], q, seg=7)
    nha('nha1', 3.6, 3, '#e8a92c', '#1d6b57', 'son', 'BÁNH CHƯNG', 'son', 1)
    nha('nha2', 3.2, 2, '#4a9aa0', '#7a2b1c', 'mai', 'TIỆM VÀNG', 'cam', 3)
    nha('nha3', 3.4, 4, '#d9705a', '#2b4d8a', 'cham', 'KARAOKE', 'cham', 4)
    nha('nha4', 3.8, 2, '#f0d9a8', '#8a3b1a', 'ngoc', 'CÀ PHÊ TRỨNG', 'ngoc', 6)

    @art('caydao', 9000, 1)
    def caydao_(m): khuc('a'); chau(m, (0, 0, 0), .6); caydao(m, (0, 0, .5), 3.4, 7, 190, fs=.05)
    @art('caymai', 9000, 1)
    def caymai_(m): khuc('a'); chau(m, (0, 0, 0), .6, 'son'); caydao(m, (0, 0, .5), 3.0, 12, 190, k='mai', fs=.05)
    @art('cotden', 1300, 1)
    def cotden(m):
        khuc('a'); cyl((0, 0, .15), .2, .3, m['ngoc'], r2=.13, verts=10); tube([(0, 0, .2), (0, 0, 3.4), (.35, 0, 4.0), (1.0, 0, 4.05)], .06, m['ngoc'], res=2)
        for z in (.5, 2.3): ring((0, 0, z), .08, .03, m['vang'], n=8)
        lantern_(m, (1.0, 0, 3.55), .34); tube([(1.0, 0, 4.05), (1.0, 0, 3.8)], .02, m['den'], res=1)
        flat([(0, 2.7), (.95, 2.62), (.9, 2.1), (0, 2.12)], .02, m['son'], loc=(.05, 0, 0), bev=0);
        for y in (-.02, .02): flat([(.5 + (.17 if i % 2 == 0 else .07) * math.sin(R(36 * i)), 2.39 + (.17 if i % 2 == 0 else .07) * math.cos(R(36 * i))) for i in range(10)], .01, m['mai'], loc=(.05, y, 0), bev=0)
    @art('daydem', 5200, 1)
    def daydem(m):  # dây đèn lồng giăng ngang đường
        khuc('a'); W = 6.2
        f = lambda x: 5.4 - .9 * (1 - (x / W) ** 2)
        tube([(x, 0, f(x)) for x in [W * (i - 6) / 6 for i in range(13)]], .02, m['den'], res=1)
        for i in range(9):
            x = W * (i - 4) / 4.6; lantern_(m, (x, 0, f(x) - .42), .27 if i % 2 else .33, c=('sangdo', 'sang')[i % 2])
        for i in range(18): x = W * (i - 8.5) / 9.2; flat([(x - .1, f(x)), (x + .1, f(x)), (x, f(x) - .22)], .012, m[('mai', 'son', 'ngoc')[i % 3]], bev=0)
    @art('cong', 5200, 1)
    def cong(m):  # cổng làng
        khuc('a'); T = P('tuongcong', '#e6b45a', .7)
        for s in (-1, 1):
            box((4.35 * s, 0, 2.2), (.95, .9, 4.4), T, bev=.04); box((4.35 * s, 0, .25), (1.15, 1.1, .5), m['kem'], bev=.03); box((4.35 * s, 0, 4.4), (1.15, 1.1, .2), m['kem'], bev=.03)
            box((4.35 * s, -.47, 2.4), (.5, .04, 2.7), m['son'], bev=.01);
            for i, c in enumerate('XUÂN' if s < 0 else 'VUI!'): sign(c, .5, (4.35 * s, -.5, 3.4 - i * .62), m['vang'], ext=.02)
            for k in range(3): r = 1.5 - k * .4; box((4.35 * s, 0, 4.65 + k * .34), (r, r * .85, .1), m['ngoi'], bev=.02); box((4.35 * s, 0, 4.82 + k * .34), (r * .6, r * .5, .24), T, bev=0)
            ball((4.35 * s, 0, 5.75), .16, m['vang'], seg=10); lantern_(m, (3.3 * s, -.3, 3.7), .34)
        box((0, 0, 4.72), (7.8, .7, .85), T, bev=.03); box((0, -.37, 4.72), (6.6, .05, .62), m['son'], bev=.01); sign('ĐINH MÙI 2027', .58, (0, -.42, 4.72), m['vang'], ext=.02); sign('ĐINH MÙI 2027', .58, (0, .42, 4.72), m['vang'], rot=(90, 0, 180), ext=.02)
        for a in (-1, 1): box((0, .55 * a, 5.42), (8.2, 1.25, .1), m['ngoi'], rot=(-28 * a, 0, 0), bev=.01); [cyl((-3.9 + i * .52, .56 * a, 5.49), .06, 1.25, m['ngoi'], rot=(90 - 28 * a, 0, 0), verts=6) for i in range(16)]
        box((0, 0, 5.72), (8.3, .22, .16), m['kem'], bev=.02)
        for s in (-1, 1): tube([(4.1 * s, 0, 5.72), (4.5 * s, 0, 5.9), (4.55 * s, 0, 6.25), (4.3 * s, 0, 6.3)], .08, m['vang'], res=2); tube([(.2 * s, 0, 5.8), (.8 * s, 0, 6.15), (1.3 * s, 0, 5.95), (1.7 * s, 0, 6.1)], .09, m['ngoc'], res=2)
        ball((0, 0, 6.15), .26, m['sang'], seg=12)
    @art('tre', 2400, 1)
    def tre(m):
        khuc('a'); rnd = random.Random(3)
        for i in range(8):
            a = i * 2.4; x, y = .5 * math.cos(a) * (i % 3 + 1) / 3, .5 * math.sin(a) * (i % 3 + 1) / 3; h = rnd.uniform(4.2, 6.2); bx, by = rnd.uniform(.2, 1.3), rnd.uniform(-.8, .8)
            f = lambda t: (x + bx * t * t, y + by * t * t, h * t)
            tube([f(t) for t in (0, .35, .7, 1)], .07, m[('trexanh', 'lanon')[i % 2]], taper=[1, .9, .7, .35], res=1)
            for t in (.15, .3, .45, .6): ring(f(t), .075, .014, m['tre'], n=6)
            for k in range(13): t = rnd.uniform(.45, 1); p = Vector(f(t)); q = empty(tuple(p), (rnd.uniform(10, 60), 0, rnd.uniform(0, 360)), 1); ball((0, -.32, 0), (.055, .34, .015), m[('la', 'lanon', 'ladam')[k % 3]], q, seg=6)
    @art('nhala', 2200, 1)
    def nhala(m):  # nhà tranh
        khuc('a'); q = empty((0, 0, 0), (0, 0, 90)); T = P('vach', '#d8a866', .8); box((0, 1.4, 1.0), (4.2, 2.6, 2.0), T, q, bev=.03)
        for a in (-1, 1):
            for k in range(4): box((0, 1.4 + a * (.42 + k * .42), 2.98 - k * .33), (4.9, .62, .22), m['rom'], q, rot=(-37 * a, 0, 0), bev=.04)
        box((0, 1.4, 3.16), (5.0, .34, .2), m['tre'], q, bev=.05); box((0, .06, .85), (.95, .08, 1.7), m['sang'], q, bev=0); box((-.3, .02, .85), (.5, .06, 1.7), m['godam'], q, bev=0)
        for x in (-1.35, 1.35): box((x, .06, 1.15), (.8, .08, .7), m['sang'], q, bev=0); [box((x + d, 0, 1.15), (.05, .05, .74), m['godam'], q, bev=0) for d in (-.25, 0, .25)]; lantern_(m, (x, -.25, 1.95), .17, q)
        for x in (-2, 2): tube([(x, -.3, 0), (x, -.3, 2.05)], .07, m['tre'], q, res=1)
        for s in (-1, 1): box((.72 * s, 0, .95), (.24, .03, 1.2), m['son'], q, bev=0); sign('PHÚC' if s < 0 else 'LỘC', .11, (.72 * s, -.03, .95), m['vang'], q, ext=.01)
        chau(m, (.9, -1.5, 0), .3, 'dat', q); cayqua(m, (.9, -1.5, .4), .36, .8, 14, 8, parent=q); lathe([(.02, 0), (.3, 0), (.42, .3), (.36, .62), (.28, .66), (.02, .6)], m['dat'], q, loc=(-1.7, -.5, 0), seg=14)
    @art('trau', 2600, 1)
    def trau(m):
        khuc('a'); D = P('datrau', '#4a4a55', .6); C = '#4a4a55'; q = empty((0, 0, 0), (0, 0, 60)); k = paint('tr1', .6, .1, 0)
        blob(lambda d: Vector((d.x * .55, d.y * 1.05, d.z * .55 + 1.1)), C, k, parent=q, sub=3); blob(lambda d: Vector((d.x * .33, d.y * .42 - 1.35, d.z * .36 + 1.35)), C, k, parent=q, sub=3); ball((0, -1.72, 1.2), (.23, .2, .2), m['xam'], q, seg=10)
        for s in (-1, 1):
            tube([(.2 * s, -1.25, 1.62), (.62 * s, -1.15, 1.75), (.78 * s, -1.0, 2.05), (.6 * s, -.9, 2.25)], .09, m['kem'], q, taper=[1.1, 1, .7, .2], res=2); ball((.27 * s, -1.6, 1.45), .05, m['den'], q, seg=6); ball((.42 * s, -1.2, 1.42), (.2, .06, .1), D, q, seg=8); ball((.08 * s, -1.9, 1.22), .035, m['den'], q, seg=6)
            for y in (-.65, .7): tube([(.3 * s, y, .9), (.31 * s, y, .1)], .15, D, q, res=2); cyl((.31 * s, y, .07), .15, .14, m['den'], q, verts=10)
        tube([(0, 1.0, 1.3), (.1, 1.2, .9), (0, 1.22, .55)], .04, D, q, res=1); ball((0, -1.0, 1.72), .1, m['son'], q, seg=8); ring((0, -1.02, 1.3), .42, .05, m['son'], q, rot=(75, 0, 0), n=14); ball((0, -1.3, .92), .1, m['vang'], q, seg=8)
        for x, y in ((-.9, -1.9), (-.6, -2.2), (.3, -2.3)): [ball((x + .08 * i, y, .14), (.02, .02, .18), m['lanon'], q, rot=(0, 20 * (i - 1), 0), seg=6) for i in range(3)]
    @art('rom', 900, 1)
    def rom(m):
        khuc('a'); lathe([(.02, 0), (1.1, 0), (1.25, .5), (1.1, 1.3), (.6, 2.1), (.12, 2.6), (.02, 2.62)], m['rom'], seg=16); tube([(0, 0, 2.4), (0, 0, 3.1)], .05, m['tre'], res=1); rnd = random.Random(2)
        for i in range(34): a = rnd.uniform(0, 6.28); z = rnd.uniform(.1, 1.6); r = 1.24 - max(0, z - .8) * .45; tube([(r * math.cos(a), r * math.sin(a), z), ((r + .12) * math.cos(a + .1), (r + .12) * math.sin(a + .1), z - .35)], .025, m['tre'], res=0)
    @art('saphoa', 3600, 1)
    def saphoa(m):  # sạp hoa Tết
        khuc('a'); q = empty((0, 0, 0), (0, 0, 90)); rnd = random.Random(4)
        for k in range(3): box((0, .1 + k * .55, .25 + k * .32), (3.0, .55, .1), m['go'], q, bev=.01); [box((x, .1 + k * .55, .12 + k * .16), (.08, .4, .24 + k * .32), m['godam'], q, bev=0) for x in (-1.4, 0, 1.4)]
        for k in range(3):
            for i in range(6):
                x = -1.25 + i * .5; y, z = .08 + k * .55, .3 + k * .32; cyl((x, y, z + .13), .14, .26, m[('nhua', 'cham', 'dat', 'ngoc')[(i + k) % 4]], q, r2=.18, verts=8); c = ('mai', 'dao', 'son', 'cam', 'daonhat', 'tim')[(i * 2 + k) % 6]
                for j in range(6): a = j * 2.4; ball((x + .13 * math.cos(a) * (j / 6), y + .13 * math.sin(a), z + .42 + .06 * (j % 2)), (.1, .1, .075), m[c], q, seg=6)
                for j in range(3): ball((x + rnd.uniform(-.15, .15), y - .1, z + .32), (.05, .05, .1), m['la'], q, seg=5)
        for x in (-1.5, 1.5): tube([(x, 1.5, 0), (x, 1.5, 2.7)], .05, m['tre'], q, res=1); tube([(x, -.5, 0), (x, -.5, 2.35)], .05, m['tre'], q, res=1)
        for i in range(8): x = -1.6 + (i + .5) * .4; box((x, .5, 2.6), (.4, 2.3, .05), m[('hong', 'kem')[i % 2]], q, rot=(9.5, 0, 0), bev=0); box((x, -.64, 2.3), (.4, .03, .26), m[('hong', 'kem')[i % 2]], q, bev=0)
        box((0, -.66, 2.72), (1.9, .06, .44), m['son'], q, bev=.01); sign('CHỢ HOA', .3, (0, -.71, 2.72), m['sang'], q, ext=.012); [lantern_(m, (x, -.6, 1.95), .15, q) for x in (-1.1, 1.1)]
    @art('neu', 1700, 1)
    def neu(m):  # cây nêu
        khuc('a'); f = lambda t: (1.5 * max(0, t - .7) ** 2 * 6, 0, 6.6 * t - 5 * max(0, t - .82) ** 2 * 3)
        tube([f(t / 8) for t in range(9)], .08, m['trexanh'], taper=[1, 1, .95, .9, .8, .7, .55, .4, .25], res=1)
        for t in range(1, 8): ring(f(t / 8), .08, .016, m['tre'], n=6)
        x, _, z = f(1); tube([(x, 0, z), (x, 0, z - .5)], .015, m['den'], res=1); lantern_(m, (x, 0, z - .8), .28); box((x, 0, z - 1.75), (.36, .03, 1.0), m['son'], bev=.01); sign('LỘC', .15, (x, -.03, z - 1.6), m['vang'], ext=.01)
        for i in range(16): t = .72 + .28 * i / 16; p = Vector(f(t)); q = empty(tuple(p), (30, 0, i * 137)); ball((0, -.25, 0), (.05, .28, .015), m['la'], q, seg=6)
        cyl((0, 0, .12), .5, .24, m['kem'], r2=.4, verts=12); [flower_(m, (.5 * math.cos(R(a)), .5 * math.sin(R(a)), .3), .12, ('dao', 'mai')[a // 60 % 2], (30, 0, a)) for a in range(0, 360, 60)]

    # Bản thưa cho vật ở xa
    for n, t in (('nha1', 1900), ('nha2', 1700), ('nha3', 2000), ('nha4', 1800), ('caydao', 1500), ('caymai', 1500), ('saphoa', 1000), ('tre', 800), ('cotden', 420), ('daydem', 800)):
        ART[n + '_x'] = (ART[n][0], t) + ART[n][2:]

    # ---------- Đo, bớt lưới, nướng bóng khuất, ghi ra ----------
    def loai(m):
        """0 mờ, 1 bóng, 2 vàng bạc, 3 tự sáng"""
        b = m.node_tree.nodes['Principled BSDF'].inputs
        if b['Emission Strength'].default_value > .5: return 3
        if b['Metallic'].default_value > .5: return 2
        return 1 if b['Roughness'].default_value < .37 else 0
    def dung(name, out):
        fn, tris, scale, aok = ART[name]; reset(); K.clear(); K['list'] = []
        mark = []
        goc_khuc = globals()['khuc']
        def khuc2(n, pivot=(0, 0, 0)): mark.append((len(K['list']), set(bpy.data.objects))); K['list'].append([n, pivot, None])
        globals()['khuc'] = khuc2
        try: fn(pal())
        finally: globals()['khuc'] = goc_khuc
        for j, (idx, bef) in enumerate(mark):
            end = mark[j + 1][1] if j + 1 < len(mark) else set(bpy.data.objects)
            K['list'][idx][2] = [o for o in end - bef if o.type != 'EMPTY' and not any(o in k[2] for k in K['list'] if k[2] and k is not K['list'][idx])]
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        khoi = {}
        for n, pivot, objs in K['list']:
            co = [o for o in objs if o.name in bpy.data.objects]
            for o in co: khoi.setdefault('chu' if o.get('chu') else n, [pivot, []])[1].append(o)   # chữ biển hiệu để riêng, không bớt lưới
        made = []
        for n, (pivot, objs) in khoi.items():
            bm = bmesh.new(); col = bm.loops.layers.float_color.new('c'); ks = bm.faces.layers.int.new('k')
            for o in sorted(objs, key=lambda o: o.name):
                ev = o.evaluated_get(dg); me = ev.to_mesh()
                if not me or not me.polygons: ev.to_mesh_clear(); continue
                t = bmesh.new(); t.from_mesh(me);
                slots = [s.material for s in ev.material_slots] or [None]
                ca = me.color_attributes.get('c')
                M4 = o.matrix_world; lay = t.loops.layers.float_color.get('c')
                vmap = {v: bm.verts.new(M4 @ v.co) for v in t.verts}
                for f in t.faces:
                    if len(set(f.verts)) < 3: continue
                    mt = slots[min(f.material_index, len(slots) - 1)]; base = tuple(mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value) if mt else (1, 1, 1, 1)
                    try: g = bm.faces.new([vmap[v] for v in f.verts])
                    except ValueError: continue
                    g.smooth = True; g[ks] = loai(mt) if mt else 0
                    for l, l0 in zip(g.loops, f.loops): l[col] = tuple(ca.data[l0.vert.index].color) if ca else base
                    if o.matrix_world.determinant() < 0: g.normal_flip()
                t.free(); ev.to_mesh_clear()
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0004); bmesh.ops.triangulate(bm, faces=bm.faces)
            me = bpy.data.meshes.new('X' + n); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('X_' + n, me); made.append((n, pivot, o))
        for o in list(bpy.data.objects):
            if o not in [x[2] for x in made]: bpy.data.objects.remove(o)
        total = sum(len(o.data.polygons) for n, _, o in made if n != 'chu')
        for n, pivot, o in made:
            bpy.context.collection.objects.link(o); mm = P('nuong', '#ffffff'); o.data.materials.append(mm)
            if total > tris and n != 'chu':
                d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, PHAN[name].get(n, .5) * tris / len(o.data.polygons)) if name in PHAN else tris / total; d.delimit = {'MATERIAL'}
                # giữ ranh màu: tách viền theo màu trước khi giảm
                bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); o.select_set(False)
        # bóng khuất
        s = bpy.context.scene; s.cycles.samples = 24; s.cycles.use_denoising = False; world('#ffffff', '#ffffff', 1); s.world.light_settings.distance = .9 if not name.startswith(('nha', 'cong')) else 1.4
        for n, pivot, o in made:
            ca = o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = ca
            for i, x in enumerate(o.data.color_attributes):
                if x.name == 'ao': o.data.color_attributes.active_color_index = i; o.data.color_attributes.render_color_index = i
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
            bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        res = {}; meta = []
        for n, pivot, o in made:
            me = o.data; me.calc_loop_triangles(); nl = len(me.loops); T = np.zeros(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('loops', T)
            vi = np.zeros(nl, int); me.loops.foreach_get('vertex_index', vi); co = np.zeros(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]
            c = np.zeros(nl * 4); me.color_attributes['c'].data.foreach_get('color', c); c = c.reshape(-1, 4)[:, :3]; a = np.zeros(nl * 4); me.color_attributes['ao'].data.foreach_get('color', a); a = a.reshape(-1, 4)[:, 0]
            k = np.zeros(len(me.polygons), int); me.attributes['k'].data.foreach_get('value', k); ls = np.zeros(len(me.polygons), int); lt = np.zeros(len(me.polygons), int); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); kl = np.zeros(nl, int)
            for i in range(len(ls)): kl[ls[i]:ls[i] + lt[i]] = k[i]
            # pháp tuyến: trơn trong góc 50 độ
            fn_ = np.zeros(len(me.polygons) * 3); me.polygons.foreach_get('normal', fn_); fn_ = fn_.reshape(-1, 3); ar = np.zeros(len(me.polygons)); me.polygons.foreach_get('area', ar)
            by = {}
            for i in range(len(ls)):
                for l in range(ls[i], ls[i] + lt[i]): by.setdefault(vi[l], []).append((l, i))
            N = np.zeros((nl, 3))
            for v, lst in by.items():
                fi = np.array([i for _, i in lst]); F = fn_[fi]; W = F @ F.T > .64; S = (W * (ar[fi] + 1e-9)[None]) @ F
                for (l, _), q in zip(lst, S): N[l] = q
            N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
            # gộp ao theo đỉnh cho đỡ lốm đốm
            sm = np.bincount(vi, a) / np.maximum(1, np.bincount(vi)); a = a * .4 + sm[vi] * .6
            glow = kl == 3; shade = np.where(glow, 1, .34 + .66 * np.clip(a, 0, 1) ** 1.1 * 1.0)[:, None]; c = np.clip(c * (shade ** (1.25 * aok)), 0, 1)
            pos = (co - np.array(pivot)) * scale; pos = pos[:, [0, 2, 1]] * [1, 1, -1]; N = N[:, [0, 2, 1]] * [1, 1, -1]
            srgb8 = np.round(np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-9), 1 / 2.4) - .055) * 255).astype(int)
            meta.append(n); res[n + '|p'] = pos; res[n + '|n'] = N; res[n + '|c'] = np.concatenate([srgb8, kl[:, None]], 1); res[n + '|t'] = T; res[n + '|v'] = np.array([pivot[0], pivot[2], -pivot[1]]) * scale
        np.savez(os.path.join(out, name + '.npz'), names=np.array(meta), **res); print('DONE', name, total, '->', sum(len(o.data.polygons) for _, _, o in made), flush=True)

def goi(out, dest):
    head, P_, N_, C_, I_ = {}, [], [], [], []; nv = ni = 0
    for f in sorted(os.listdir(out)):
        if not f.endswith('.npz'): continue
        z = np.load(os.path.join(out, f), allow_pickle=False); parts = []
        ks = [str(n) for n in z['names']]; big = max(np.abs(z[n + '|p']).max() for n in ks); s = big / 2047
        for n in ks:
            T = z[n + '|t'].reshape(-1, 3)
            if f.startswith(('nha', 'saphoa')):   # mặt lưng nhà không ai thấy
                q = z[n + '|p'][T]; m = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; T = T[m[:, 0] > -.35]
            p = np.round(z[n + '|p'] / s).astype(int); nn = np.round(z[n + '|n'] * 7).astype(int); c = z[n + '|c'].astype(float)
            # Đỉnh cùng chỗ, cùng hướng, cùng sắc thì chung một màu; bóng khuất lấy trung bình cho mịn.
            sac = np.round(c[:, :3] / np.maximum(c[:, :3].max(1, keepdims=True), 24) * 7).astype(int)
            key = np.concatenate([p, nn, sac, c[:, 3:].astype(int)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); dem = np.bincount(inv)
            tb = np.stack([np.bincount(inv, c[:, k]) / dem for k in range(4)], 1); tb[:, :3] = np.round(tb[:, :3] / 7) * 7; tb = np.round(tb).astype(int); idx = inv[T.reshape(-1)]
            seen = {}; order = []
            for i in idx:
                if i not in seen: seen[i] = len(order); order.append(i)
            idx = np.array([seen[i] for i in idx]); order = np.array(order); assert len(order) < 65536
            parts.append([n, [round(float(x), 4) for x in z[n + '|v']], nv, len(order), ni, len(idx)])
            P_.append(p[first][order]); N_.append(nn[first][order] * 18); C_.append(tb[order]); I_.append(idx); nv += len(order); ni += len(idx)
        head[f[:-4]] = [s, parts]; print(f[:-4], sum(p[3] for p in parts), 'đỉnh', sum(p[5] for p in parts) // 3, 'mặt')
    j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    # Ghi hiệu số giữa các phần tử liền nhau cho dễ nén.
    P_, N_, C_ = np.concatenate(P_), np.concatenate(N_), np.concatenate(C_); I_ = np.concatenate(I_)
    dl = lambda a, t: np.diff(a, axis=0, prepend=a[:1] * 0).astype(t)
    raw = np.array([len(j), nv, ni], '<u4').tobytes() + j
    d = dl(P_, '<i2').astype('<u2'); raw += b''.join((d[:, k] & 255).astype('u1').tobytes() + (d[:, k] >> 8).astype('u1').tobytes() for k in range(3))
    raw += b''.join(dl(N_, 'i1')[:, k].tobytes() for k in range(3)) + b''.join(dl(C_, 'u1')[:, k].tobytes() for k in range(4))
    # Chỉ số ghi theo mức nước: 0 là đỉnh mới, n là đỉnh đã dùng cách đây n bước.
    ma = np.zeros(ni, '<u2')
    for _, parts in head.values():
        for q in parts:
            moi = 0
            for i in range(q[4], q[4] + q[5]):
                ma[i] = moi - I_[i]; moi += I_[i] == moi
    raw += (ma & 255).astype('u1').tobytes() + (ma >> 8).astype('u1').tobytes()
    open(dest, 'wb').write(gzip.compress(raw, 9, mtime=0)); print('Gói', nv, 'đỉnh', ni // 3, 'mặt', round(os.path.getsize(dest) / 1024), 'KB')

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    if '--goi' in sys.argv: goi(out, sys.argv[3])
    else:
        for name in sys.argv[2:] or list(ART): dung(name, out)
