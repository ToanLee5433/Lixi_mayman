# Mô hình cho trò Du xuân rước lộc, dùng chung xưởng với Dê chạy Tết (chay.py):
#   FONT=<phudu.ttf> python3 duxuan.py <thư mục ra> [tên ...]     dựng thành <tên>.npz
#   python3 duxuan.py <thư mục ra> --goi art/3d/duxuan.bin        gói lại
# Hạng màu ở kênh a: 0 mờ, 1 bóng, 2 vàng, 3 đèn (sáng khi được thắp), 4 vải áo đổi màu, 5 lông đổi màu, 6 ngói, 7 lá cây.
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chay as C
if '--goi' not in sys.argv:
    from chay import *
    from tro import person
    C.ART.clear()
    art, P = C.art, C.P
    khuc = lambda *a: C.khuc(*a)
    loai0 = C.loai
    C.loai = lambda m: next((k for t, k in (('aodai', 4), ('longthu', 5), ('ngoi', 6), ('la_', 7), ('ladam', 7), ('la3', 7)) if m.name.startswith(t)), None) or loai0(m)
    C.FACE[0] = True
    V = Vector
    AO = lambda: P('aodai', '#c81e1e', .5)
    LT = lambda: P('longthu', '#d8d0c4', .6)
    def nhieu(pts, r, m, **k): return tube(pts, r, m, **k)

    # ---------- Thân chung cho mọi con giáp: áo tấc tay thụng, quần lụa, hài ----------
    PROF = [(.05, -.34), (.84, -.34), (.93, -.3), (.9, -.12), (.8, .22), (.69, .6), (.57, .92), (.42, 1.14), (.27, 1.25), (.05, 1.27)]
    def rad(z):
        return next((a + (b - a) * (z - z0) / (z1 - z0) for (a, z0), (b, z1) in zip(PROF[1:], PROF[2:]) if z0 <= z <= z1), .3)
    def mat_ao(x, z, s=-1, out=.012):   # điểm trên mặt áo, s=-1 là mặt trước
        r = rad(z); return (x, s * (.82 * math.sqrt(max(.01, r * r - x * x)) + out), z)
    def huy(m, x, z, r, s, canh=5, day=.014):   # hoa tròn thêu vàng
        for q in (r, r * .8): tube([mat_ao(x + q * math.cos(t), z + q * math.sin(t), s) for t in [2 * math.pi * i / 14 for i in range(14)]], day, m['vang'], cyclic=True, res=1)
        for k in range(canh):
            t = 2 * math.pi * k / canh + math.pi / 2; ball(mat_ao(x + r * .42 * math.cos(t), z + r * .42 * math.sin(t), s, .01), (r * .24, .02, r * .24), m['vang'], seg=6)
        ball(mat_ao(x, z, s, .01), (r * .16, .02, r * .16), m['vang'], seg=6)
    @art('than', 3400, .5)
    def than(m):
        A = AO(); L = LT()
        khuc('than', (0, 0, 0))
        lathe(PROF, A, scale=(1, .82, 1), seg=36)
        tube([(.915 * math.cos(t), .915 * .82 * math.sin(t), -.27) for t in [2 * math.pi * i / 26 for i in range(26)]], .045, m['vang'], cyclic=True, res=1)
        tube([(.34 * math.cos(t), .3 * math.sin(t), 1.2) for t in [2 * math.pi * i / 16 for i in range(16)]], .075, A, cyclic=True, res=2)
        tube([(.36 * math.cos(t), .315 * math.sin(t), 1.27) for t in [2 * math.pi * i / 16 for i in range(16)]], .022, m['vang'], cyclic=True, res=1)
        tube([mat_ao(x, z) for x, z in ((0, 1.17), (.16, 1.08), (.3, .95), (.4, .7), (.47, .3), (.52, -.24))], .018, m['vang'], res=1)
        for x, z in ((.1, 1.12), (.3, .95), (.4, .7), (.445, .45)): ball(mat_ao(x, z, -1, .02), .04, m['vang'], seg=8)
        huy(m, -.3, .42, .2, -1); huy(m, .12, .02, .17, -1)
        # lưng: mặt trống đồng, vì người chơi nhìn từ phía sau
        huy(m, 0, .5, .36, 1, 8, .018)
        for i in range(12): t = R(30 * i); ball(mat_ao(.32 * math.cos(t), .5 + .32 * math.sin(t), 1, .012), .022, m['vang'], seg=6)
        for s in (-1, 1): tube([(s * (rad(z) + .012), 0, z) for z in (-.3, 0, .25)], .016, m['vang'], res=1)
        for s, n in ((-1, 'tayT'), (1, 'tayP')):
            khuc(n, (.46 * s, 0, 1.0))
            tube([(.42 * s, 0, 1.02), (.62 * s, -.02, .82), (.68 * s, -.08, .56), (.68 * s, -.16, .34)], .2, A, taper=[.85, 1.0, 1.2, 1.5], res=4)
            tube([(.68 * s + .27 * math.cos(t), -.17 + .25 * math.sin(t), .33 + .06 * math.sin(t)) for t in [2 * math.pi * i / 14 for i in range(14)]], .04, m['vang'], cyclic=True, res=1)
            tube([(.68 * s, -.16, .42), (.68 * s, -.2, .27)], .125, m['kem'], res=3); ball((.68 * s, -.24, .17), (.155, .16, .16), L, seg=12)
        for s, n in ((-1, 'chanT'), (1, 'chanP')):
            khuc(n, (.31 * s, 0, -.1))
            tube([(.31 * s, 0, 0), (.32 * s, 0, -.35), (.33 * s, .01, -.62)], .2, m['trang'], taper=[1, 1.02, 1.12], res=3)
            ball((.33 * s, -.09, -.73), (.18, .27, .12), m['sondam'], seg=12); ball((.33 * s, -.31, -.67), (.05, .06, .05), m['vang'], seg=6)

    # ---------- Đầu và đuôi mười hai con giáp ----------
    H = V((0, 0, 1.92))
    def dau(): khuc('dau', (0, 0, 1.3))
    def duoi(): khuc('duoi', (0, .68, 0))
    def cau(col, name, sx=.76, sy=.7, sz=.72, loc=(0, 0, 1.92), sub=4, ro=.55):
        return blob(lambda d: V((d.x * sx, d.y * sy, d.z * sz)), col, paint(name, ro, .1, 0), loc=loc, sub=sub)
    def mat2(m, x=.3, z=.03, y=-.62, r=.13, vui=False):
        for s in (-1, 1):
            if vui: tube([(s * (x + dx), y + abs(dx) * .3 - .04, 1.92 + z + dz) for dx, dz in ((-.12, -.03), (-.06, .05), (0, .075), (.06, .05), (.12, -.03))], .032, m['den']); continue
            ball((s * x, y, 1.92 + z), (r, r * .62, r * 1.18), P('mat', '#1a0d0a', .1), seg=14); ball((s * x + .04, y - r * .55, 1.92 + z + r * .5), r * .3, m['trang'], seg=8); ball((s * x - .04, y - r * .55, 1.92 + z - r * .4), r * .15, m['trang'], seg=6)
            ball((s * (x + .2), y + .09, 1.92 + z - .23), (.12, .05, .08), P('ma', '#ff8f94', .6), rot=(0, 0, s * 28), seg=8)
    def cuoi(m, z=-.34, y=-.72, w=.16, ho=True):
        if ho: ball((0, y + .03, 1.92 + z - .05), (w * .8, .07, .1), P('mieng', '#7a0d18', .5), seg=12); ball((0, y - .015, 1.92 + z - .095), (w * .46, .05, .045), P('luoi', '#ff7486', .4), seg=8)
        tube([(-w, y, 1.92 + z + .02), (-w * .5, y - .04, 1.92 + z - .02), (0, y - .05, 1.92 + z + .015), (w * .5, y - .04, 1.92 + z - .02), (w, y, 1.92 + z + .02)], .022, P('moi', '#4a1512', .5))
    def khan(m, col='cham', z=.46, r=.6, y=.02):   # khăn vấn
        k = P('khan' + col, {'cham': '#1d3a86', 'son': '#a8101a', 'ngoc': '#0d6b4c', 'tim': '#5b2282', 'den': '#241a2c'}[col], .45)
        for i, (dz, q) in enumerate(((0, 1), (.1, .93), (.19, .82))):
            tube([(r * q * math.cos(t), y + r * q * .94 * math.sin(t), 1.92 + z + dz + .05 * math.sin(t)) for t in [2 * math.pi * j / 20 for j in range(20)]], .085, k, cyclic=True, res=2)
        tube([(r * 1.09 * math.cos(t), y + r * 1.03 * math.sin(t), 1.92 + z + .055 + .05 * math.sin(t)) for t in [2 * math.pi * j / 20 for j in range(20)]], .018, m['vang'], cyclic=True, res=1)
        ball((0, y, 1.92 + z + .14), (r * .74, r * .7, .13), k, seg=14); ball((0, y - r * 1.0, 1.92 + z + .03), (.075, .04, .09), m['vang'], seg=10)
    def tai(m, x, z, r, dai, long_, trong, ngoai=20, y=.05, nhon=.35, day=.09):
        """tai nhọn hoặc tròn: r nửa bề ngang, dai chiều cao, nhon 0 tròn tới 1 nhọn"""
        for s in (-1, 1):
            q = empty((s * x, y, 1.92 + z), (0, s * ngoai, 0), 1)
            blob(lambda d: V((d.x * r * (1 - nhon * max(0, d.z)), d.y * day, d.z * dai + dai * .55)), long_, paint('tai', .6, 0, 0), parent=q, sub=3)
            blob(lambda d: V((d.x * r * .62 * (1 - nhon * max(0, d.z)), d.y * .04 - day * .8, d.z * dai * .66 + dai * .5)), trong, paint('tai', .6, 0, 0), parent=q, sub=3)
    def rau(m, z=-.16, y=-.66, n=3, dai=.42):
        for s in (-1, 1):
            for i in range(n): tube([(s * .26, y, 1.92 + z - i * .07), (s * (.26 + dai * .6), y + .02, 1.92 + z + .03 - i * .1), (s * (.26 + dai), y + .14, 1.92 + z + .04 - i * .13)], .011, m['trang'], res=1)
    lin = lambda h: C.srgb(h)
    T3 = 3600
    @art('dau0', T3, .5)
    def ty(m):      # chuột
        dau(); X = '#98a4bd'
        cau(lambda d: lin('#eef0f6') if d.y < -.45 and d.z < -.05 and abs(d.x) < .5 else lin(X), 'l0'); blob(lambda d: V((d.x * .34, d.y * .42 - .52, d.z * .28 + 1.72)), '#eef0f6', paint('l0', .55, .1, 0), sub=3)
        ball((0, -.95, 1.78), (.1, .08, .08), P('mui0', '#ff7f96', .3), seg=10)
        for s in (-1, 1): ball((s * .045, -.86, 1.52), (.045, .03, .085), m['trang'], seg=8)
        mat2(m, .29, .08, -.6, .125); rau(m, -.12, -.76); tube([(-.14, -.8, 1.62), (0, -.88, 1.6), (.14, -.8, 1.62)], .02, P('moi', '#4a1512', .5))
        for s in (-1, 1): ball((s * .64, .1, 2.42), (.4, .1, .4), P('l0b', X, .6), rot=(0, 0, s * 12), seg=18); ball((s * .64, .02, 2.42), (.28, .06, .28), P('taih', '#ffb0c0', .6), rot=(0, 0, s * 12), seg=14)
        khan(m, 'cham', .5, .5)
        duoi(); tube([(0, .66, .02), (.1, 1.0, -.1), (.3, 1.3, .1), (.2, 1.5, .5), (.35, 1.6, .8)], .065, P('duoi0', '#f0a0ae', .5), taper=[1.3, 1.1, .9, .7, .4], res=2)
    @art('dau1', T3, .5)
    def suu(m):     # trâu
        dau(); X = '#6a6f8c'
        cau(X, 'l1', .74, .66, .7); blob(lambda d: V((d.x * .5, d.y * .4 - .48, d.z * .34 + 1.63)), '#a9aec4', paint('l1', .55, .1, 0), sub=3)
        for s in (-1, 1): ball((s * .19, -.86, 1.7), (.07, .04, .055), m['den'], seg=8)
        ring((0, -.88, 1.56), .11, .024, m['vang'], rot=(75, 0, 0), n=12); mat2(m, .33, .12, -.57, .12); tube([(-.2, -.8, 1.42), (0, -.88, 1.39), (.2, -.8, 1.42)], .022, P('moi', '#4a1512', .5))
        for s in (-1, 1):
            tube([(s * .36, .06, 2.42), (s * .85, .12, 2.55), (s * 1.18, .2, 2.85), (s * 1.02, .28, 3.2), (s * .72, .3, 3.32)], .17, P('sung1', '#d9c7a0', .35), taper=[1.15, 1.1, .85, .5, .12], res=4)
            for t in (.62, .8): ring((s * t, .1, 2.44 + .1 * t), .185, .022, P('sung1b', '#a08860', .5), rot=(0, 90 - s * 14, 0), n=10)
            ball((s * .86, .06, 2.08), (.3, .08, .16), P('l1b', X, .6), rot=(0, s * 16, 0), seg=12); ball((s * .88, -.01, 2.08), (.2, .05, .1), P('taih', '#ffb0c0', .6), rot=(0, s * 16, 0), seg=10)
        khan(m, 'son', .46, .54)
        duoi(); tube([(0, .68, .1), (.05, .95, .0), (0, 1.0, -.35)], .055, P('l1b', X, .6), res=2); ball((0, 1.0, -.46), (.09, .09, .16), m['den'], seg=8)
    @art('dau2', T3 + 400, .5)
    def dan(m):     # hổ
        dau(); X, S, W = lin('#f58a1e'), lin('#2a1410'), lin('#fff4e4')
        def mau(d):
            if d.y < -.35 and d.z < -.12 and abs(d.x) < .55: return W
            a = math.atan2(d.x, d.z); q = abs(d.x)
            if d.z > .25 and d.y < .1 and abs(d.x) < .3 and math.sin(d.z * 24) > .35 and abs(d.x) < .28: return S
            if q > .55 and math.sin(d.z * 15 + 1) > .45 and d.y > -.62: return S
            if d.y > .1 and math.sin(d.z * 13) > .5 and q > .12: return S
            return X
        cau(mau, 'l2', sub=5); blob(lambda d: V((d.x * .4, d.y * .26 - .54, d.z * .25 + 1.68)), '#fff4e4', paint('l2', .55, .1, 0), sub=3)
        ball((0, -.8, 1.79), (.095, .06, .065), P('mui2', '#d8566a', .3), seg=10); mat2(m, .31, .1, -.6, .13); cuoi(m, -.36, -.75, .15); rau(m, -.22, -.7)
        tai(m, .52, .5, .24, .24, '#f58a1e', '#fff4e4', 22, nhon=.05); khan(m, 'ngoc', .47, .55)
        duoi(); n = 9; pts = [V((.0, .68, .05)), V((.05, 1.05, .0)), V((.15, 1.3, .3)), V((.1, 1.3, .75)), V((.3, 1.2, 1.0))]
        tube([tuple(p) for p in pts], .1, P('d2', '#f58a1e', .6), res=3)
        for p in ((.03, .92, .01), (.12, 1.25, .16), (.14, 1.31, .45), (.1, 1.3, .72)): ring(p, .1, .03, m['den'], rot=(90 - 60 * (p[2] > .1), 0, 0), n=10)
        ball((.31, 1.19, 1.03), .115, m['den'], seg=8)
    @art('dau3', T3, .5)
    def mao(m):     # mèo
        dau(); X, O, B = lin('#fff3df'), lin('#f0a04a'), lin('#4a3a3c')
        def mau(d):
            if (d - V((.55, -.3, .7)).normalized()).length < .62: return O
            if (d - V((-.65, .1, .62)).normalized()).length < .6: return B
            if (d - V((.3, .9, .1)).normalized()).length < .5: return O
            return X
        cau(mau, 'l3', .8, .68, .68, sub=5); blob(lambda d: V((d.x * .26, d.y * .14 - .58, d.z * .16 + 1.72)), '#ffffff', paint('l3', .55, .1, 0), sub=3)
        ball((0, -.73, 1.8), (.06, .04, .045), P('mui3', '#ff7f96', .3), seg=8); mat2(m, .32, .05, -.59, .145); cuoi(m, -.27, -.68, .12); rau(m, -.17, -.64, 3, .5)
        tai(m, .46, .42, .26, .3, '#fff3df', '#ffb0c0', 20, nhon=.75); khan(m, 'son', .45, .56)
        duoi(); tube([(0, .68, .05), (-.1, 1.1, .0), (-.35, 1.3, .35), (-.25, 1.25, .8), (0, 1.15, 1.02)], .095, P('d3', '#f0a04a', .6), taper=[.9, 1, 1, 1, .8], res=3); ball((.02, 1.14, 1.05), .1, m['trang'], seg=8)
    @art('dau4', T3 + 900, .5)
    def thin(m):    # rồng
        dau(); X = '#17966b'
        cau(lambda d: lin('#f3dfa0') if d.y < -.3 and d.z < -.45 else lin(X), 'l4', .72, .68, .7); blob(lambda d: V((d.x * .4, d.y * .44 - .55, d.z * .26 + 1.7)), '#22ad7d', paint('l4', .5, .2, 0), sub=3)
        for s in (-1, 1):
            ball((s * .17, -.94, 1.82), (.09, .08, .08), P('l4b', '#22ad7d', .5), seg=10); ball((s * .17, -1.01, 1.82), (.04, .02, .035), m['den'], seg=6)
            tube([(s * .24, -.92, 1.72), (s * .55, -1.0, 1.85), (s * .8, -.85, 1.7), (s * 1.0, -.7, 1.88)], .035, m['vang'], taper=[1.2, 1, .7, .3], res=2)
            tube([(s * .3, .05, 2.5), (s * .45, .2, 2.85), (s * .4, .4, 3.2)], .09, m['vang'], taper=[1.2, .9, .4], res=3); tube([(s * .42, .15, 2.78), (s * .68, .2, 3.02)], .06, m['vang'], taper=[1.2, .4], res=2)
            for i, (a, r) in enumerate(((20, .5), (-10, .55), (-40, .5), (-68, .42))):
                q = empty((s * .6, .22, 1.95 - .1 * i), (0, s * (90 - a - 20), 0)); ball((0, .1, .22), (.13, .07, r * .62), P('bom4', '#e8622a', .5), q, seg=10)
            tube([(s * .16, -.72, 2.2), (s * .32, -.7, 2.3), (s * .5, -.56, 2.24)], .05, m['vang'], res=2)
        mat2(m, .29, .16, -.6, .125); cuoi(m, -.36, -.86, .2)
        for s in (-1, 1): cyl((s * .15, -.9, 1.5), .035, .1, m['trang'], r2=.0, rot=(180, 0, 0), verts=8)
        for i in range(5): a = R(150 - 38 * i); flat([(-.12, 0), (.12, 0), (0, .26)], .06, m['vang'], loc=(0, .1 + .62 * math.cos(R(200 + 40 * i)) * -.9, 0), bev=0) if False else ball((0, .12 + .16 * i, 2.62 - .13 * i * i * .55), (.05, .1, .15), m['vang'], rot=(-28 * i, 0, 0), seg=8)
        duoi(); tube([(0, .66, .0), (.1, 1.05, -.05), (-.1, 1.4, .2), (.15, 1.55, .6), (0, 1.5, .95)], .13, P('d4', X, .5), taper=[1.3, 1.1, .9, .65, .4], res=3)
        for p, a in (((.1, 1.08, .1), 0), ((-.07, 1.42, .34), 30), ((.13, 1.62, .66), 70)): ball(p, (.04, .08, .11), m['vang'], rot=(a, 0, 0), seg=6)
        ball((0, 1.5, 1.06), (.1, .1, .2), P('bom4', '#e8622a', .5), seg=8)
    @art('dau5', T3, .5)
    def ti_(m):     # rắn
        dau(); X, Y, Z = lin('#7fbf3a'), lin('#f6ecb0'), lin('#3d7f2c')
        def mau(d):
            if d.y < -.2 and d.z < -.18: return Y
            if d.y > -.25 and math.sin(math.atan2(d.x, d.z) * 8) * math.sin(d.y * 11) > .3: return Z
            return X
        blob(lambda d: V((d.x * (.72 + .06 * d.z), d.y * .72, d.z * .62 + 1.92)), mau, paint('l5', .3, .4, 0), sub=5); blob(lambda d: V((d.x * .5, d.y * .3 - .5, d.z * .24 + 1.74)), lambda d: Y if d.z < 0 else X, paint('l5', .3, .4, 0), sub=3)
        for s in (-1, 1): ball((s * .09, -.8, 1.82), (.025, .02, .03), m['den'], seg=6)
        mat2(m, .34, .12, -.57, .15); tube([(-.28, -.68, 1.66), (-.12, -.79, 1.6), (0, -.81, 1.62), (.12, -.79, 1.6), (.28, -.68, 1.66)], .022, P('moi', '#4a1512', .5))
        tube([(0, -.8, 1.58), (0, -.98, 1.53)], .028, m['nhua'], res=1); [tube([(0, -.98, 1.53), (s * .07, -1.1, 1.55)], .02, m['nhua'], res=1) for s in (-1, 1)]
        khan(m, 'tim', .4, .56)
        duoi(); tube([(0, .6, -.1), (.35, 1.0, -.3), (.1, 1.4, -.35), (-.35, 1.35, -.2), (-.3, 1.2, .25), (-.1, 1.25, .5)], .13, P('d5', '#7fbf3a', .3), taper=[1.4, 1.2, 1, .8, .55, .25], res=3)
        for p in ((.36, 1.0, -.3), (.1, 1.4, -.35), (-.36, 1.34, -.18)): ring(p, .135, .03, P('d5b', '#3d7f2c', .4), rot=(90, 0, 40), n=10)
    @art('dau6', T3, .5)
    def ngo(m):     # ngựa
        dau(); X = '#b0602c'
        cau(lambda d: lin('#fff1dd') if d.y < -.4 and abs(d.x) < .17 and d.z > -.2 else lin(X), 'l6', .66, .64, .74, sub=5); blob(lambda d: V((d.x * .38, d.y * .44 - .56, d.z * .32 + 1.62)), '#f1d9bd', paint('l6', .55, .1, 0), sub=3)
        for s in (-1, 1): ball((s * .15, -.95, 1.68), (.05, .04, .06), P('mui6', '#7a4a3a', .5), seg=8)
        mat2(m, .32, .14, -.54, .13); cuoi(m, -.5, -.9, .15, False); tai(m, .34, .56, .15, .26, X, '#f1d9bd', 10, nhon=.6)
        B = P('bom6', '#2c1712', .5)
        fluff([((.03 * (-1) ** i, .02 + .62 * math.cos(R(96 - 19 * i)), 1.88 + .74 * math.sin(R(96 - 19 * i))), .17 - .006 * i) for i in range(9)], B, vox=.05, it=3)   # bờm liền một dải sau gáy
        ball((0, -.42, 2.55), (.17, .2, .14), B, rot=(30, 0, 0), seg=10); ring((0, -.52, 1.86), .43, .03, m['son'], rot=(72, 0, 0), n=16); khan(m, 'cham', .5, .5) if False else None
        tube([(.62 * math.cos(t), .02 + .6 * math.sin(t), 2.32 + .04 * math.sin(t)) for t in [2 * math.pi * j / 20 for j in range(20)]], .05, m['son'], cyclic=True, res=2); ball((0, -.6, 2.3), (.08, .05, .09), m['vang'], seg=8)
        duoi(); fluff([((0, .72, .2), .13), ((0, .92, .22), .16), ((0, 1.06, .05), .17), ((0, 1.12, -.18), .16), ((0, 1.1, -.4), .12)], B, vox=.05, it=3)
    @art('dau7', T3 + 900, .5)
    def mui(m):     # dê
        dau(); W = P('long7', '#fffaf0', .75); X = '#fff6ea'
        cau(X, 'l7', .7, .64, .7); blob(lambda d: V((d.x * .4, d.y * .36 - .46, d.z * .3 + 1.66)), '#ffe3cf', paint('l7', .55, .1, 0), sub=3)
        for s in (-1, 1): ball((s * .1, -.81, 1.76), (.045, .02, .025), P('mui7', '#c4706a', .5), rot=(0, s * -25, 0), seg=8)
        mat2(m, .3, .1, -.56, .125); cuoi(m, -.38, -.78, .15)
        for s in (-1, 1):
            pts, tp = [], []
            for i in range(15): t = i / 14; a = R(200 - 430 * t); q = .4 * (1 - t * .7); pts.append((s * (.74 + q * math.cos(a)), .14 - .3 * t, 2.62 + q * math.sin(a))); tp.append((1 - t * .68) * (1 + .1 * (i % 2)))
            tube(pts, .17, P('sung7', '#d9953f', .4), taper=tp, res=3)
            ball((s * .86, .02, 1.98), (.3, .08, .15), P('l7b', X, .6), rot=(0, s * 20, 0), seg=12); ball((s * .88, -.05, 1.98), (.2, .05, .09), P('taih', '#ffb0c0', .6), rot=(0, s * 20, 0), seg=10)
        fluff([((0, -.5, 2.38), .17), ((-.18, -.44, 2.4), .14), ((.18, -.44, 2.4), .14), ((0, -.2, 2.52), .2), ((0, .1, 2.55), .22), ((0, .42, 2.35), .24)] + [((x, .02 + .56 * math.sqrt(max(.05, 1 - (x / .66) ** 2 - ((z - 1.88) / .72) ** 2)), z), .19) for j, z in enumerate((1.45, 1.7, 1.95, 2.2)) for x in ((-.36, -.12, .12, .36) if j % 2 else (-.24, 0, .24) if j == 0 else (-.45, -.23, 0, .23, .45))], W, vox=.05, it=3)   # gáy xù lông, không để trơn kẻo nhìn sau tưởng khuôn mặt
        fluff([((0, -.6, 1.33), .14), ((0, -.6, 1.2), .11), ((.02, -.62, 1.08), .07)], W, vox=.035, it=3)
        tube([(.6 * math.cos(t), .02 + (.58 + .17 * max(0, math.sin(t))) * math.sin(t), 2.3 - .02 * math.sin(t)) for t in [2 * math.pi * j / 20 for j in range(20)]], .055, m['cham'], cyclic=True, res=2); ball((0, .79, 2.28), (.1, .07, .08), m['cham'], seg=10); [tube([(0, .8, 2.26), (s * .1, .86, 2.1), (s * .16, .84, 1.88)], .045, m['cham'], taper=[.7, 1, 1.3], res=1) for s in (-1, 1)]
        duoi(); fluff([((0, .74, .12), .17), ((0, .88, .2), .15), ((0, .97, .3), .1)], W, vox=.05, it=3)
    @art('dau8', T3, .5)
    def than_(m):   # khỉ
        dau(); X = '#8f5c38'; D = lin('#ffd9b4')
        def mau(d):
            f = d.y < -.3 and ((abs(d.x) - .33) ** 2 / .13 + (d.z - .12) ** 2 / .16 < 1 or (d.x ** 2 / .32 + (d.z + .36) ** 2 / .2 < 1)); return D if f else lin(X)
        cau(mau, 'l8', .74, .68, .72, sub=5); blob(lambda d: V((d.x * .42, d.y * .24 - .53, d.z * .27 + 1.63)), '#ffd9b4', paint('l8', .55, .1, 0), sub=3)
        for s in (-1, 1): ball((s * .05, -.77, 1.78), (.025, .02, .02), P('mui8', '#7a3a28', .5), seg=6); ball((s * .8, .0, 1.96), (.24, .1, .26), P('l8b', X, .6), seg=14); ball((s * .82, -.07, 1.96), (.16, .06, .18), P('taid', '#ffd9b4', .6), seg=12)
        mat2(m, .27, .1, -.63, .115); cuoi(m, -.33, -.76, .2); khan(m, 'son', .46, .55)
        duoi(); tube([(0, .68, .05), (.05, 1.1, .1), (.0, 1.35, .5), (.02, 1.2, .9), (.0, .95, .85), (.0, 1.0, .62)], .07, P('d8', X, .6), taper=[1.1, 1, .95, .9, .8, .6], res=3)
    @art('dau9', T3 + 500, .5)
    def dau_(m):    # gà
        dau(); X = '#fff0d8'
        cau(lambda d: lin(X).__class__(lin('#e9a13a') if d.z < -.35 else lin(X)), 'l9', .66, .64, .74); R_ = P('mao9', '#e0201e', .4)
        ball((0, -.72, 1.86), (.15, .24, .1), m['mai'], rot=(-8, 0, 0), seg=12); ball((0, -.68, 1.74), (.11, .16, .06), m['cam'], seg=10)
        for s in (-1, 1): ball((s * .09, -.66, 1.56), (.08, .06, .15), R_, seg=10)
        mat2(m, .3, .12, -.54, .12)
        for y, z, r in ((-.36, 2.68, .17), (-.1, 2.78, .21), (.18, 2.76, .2), (.42, 2.62, .16)): ball((0, y, z), (.085, r, r * 1.15), R_, seg=12)
        for i in range(12): a = R(30 * i); ball((.44 * math.cos(a), .4 * math.sin(a), 1.32), (.17, .15, .2), P('co9' + str(i % 3), ('#e9a13a', '#d96a1e', '#f4c04a')[i % 3], .5), rot=(18 * math.sin(a), -18 * math.cos(a), 0), seg=8)
        duoi()
        for i, (a, c) in enumerate(((-38, '#0d6b4c'), (-20, '#1d3a86'), (0, '#d8301e'), (20, '#0d6b4c'), (38, '#1d3a86'), (-10, '#e9a13a'), (10, '#e9a13a'))):
            h = 1.0 if i < 5 else .72; x = math.sin(R(a)); tube([(0, .62, .1), (x * .35, .95, .5 * h), (x * .75, 1.25, .85 * h), (x * 1.05, 1.5, .72 * h), (x * 1.15, 1.58, .45 * h)], .1, P('long9' + c, c, .35), taper=[.6, 1.1, 1.1, .8, .25], res=2)
    @art('dau10', T3, .5)
    def tuat(m):    # chó
        dau(); X, W = lin('#e3a04c'), lin('#fff5e6')
        cau(lambda d: W if d.y < -.2 and (d.z < -.2 or (abs(abs(d.x) - .33) < .1 and .28 < d.z < .42)) and abs(d.x) < .75 else X, 'l10', .76, .68, .7, sub=5); blob(lambda d: V((d.x * .34, d.y * .34 - .52, d.z * .24 + 1.72)), '#fff5e6', paint('l10', .55, .1, 0), sub=3)
        ball((0, -.86, 1.84), (.1, .07, .075), m['den'], seg=10); mat2(m, .31, .08, -.6, .13); cuoi(m, -.36, -.78, .17); ball((.03, -.82, 1.44), (.09, .05, .12), P('luoi', '#ff7486', .4), seg=8)
        tai(m, .47, .46, .22, .26, '#e3a04c', '#fff5e6', 14, nhon=.65); khan(m, 'cham', .46, .54)
        duoi(); fluff([((0, .72, .15), .14), ((0, .95, .35), .17), ((.02, .98, .62), .18), ((.0, .78, .78), .15), ((0, .64, .66), .11)], P('d10', '#e3a04c', .6), vox=.05, it=3); ball((0, .72, .74), (.12, .1, .1), m['trang'], seg=8)
    @art('dau11', T3, .5)
    def hoi_(m):    # lợn
        dau(); X = '#ffb3bd'
        cau(X, 'l11', .8, .7, .72); blob(lambda d: V((d.x * .27, d.y * .22 - .66, d.z * .2 + 1.8)), '#ff94a4', paint('l11', .5, .2, 0), sub=3)
        for s in (-1, 1): ball((s * .09, -.88, 1.8), (.04, .025, .06), P('mui11', '#a83a50', .5), seg=8)
        mat2(m, .33, .1, -.6, .12); cuoi(m, -.36, -.72, .16)
        for s in (-1, 1):
            q = empty((s * .5, -.05, 2.42), (-18, s * 38, 0)); blob(lambda d: V((d.x * .24 * (1 - .5 * max(0, d.z)), d.y * .07 - .12 * max(0, d.z) ** 2, d.z * .3 + .16)), X, paint('l11', .5, .2, 0), parent=q, sub=3); blob(lambda d: V((d.x * .15 * (1 - .5 * max(0, d.z)), d.y * .04 - .06 - .12 * max(0, d.z) ** 2, d.z * .2 + .14)), '#ff7f92', paint('l11', .5, .2, 0), parent=q, sub=3)
            # xoáy âm dương trên má như lợn tranh Đông Hồ
            tube([(s * (.6 + .13 * (1 - i / 9) * math.cos(i * .8)), -.44 + .02 * i * 0, 1.72 + .13 * (1 - i / 9) * math.sin(i * .8)) for i in range(9)], .016, m['vang'], res=1)
        khan(m, 'ngoc', .47, .55)
        duoi(); tube([(0, .7, .1)] + [(.12 * math.cos(i * 1.1), .8 + .045 * i, .12 + .12 * math.sin(i * 1.1)) for i in range(10)], .045, P('d11', '#ff94a4', .5), res=2)
    # ---------- Hai bậc cao niên trong làng ----------
    def rautrang(z0, dai=.55, W=None, y=-.62): fluff([((0, y, z0), .17), ((-.13, y + .03, z0 + .03), .13), ((.13, y + .03, z0 + .03), .13), ((0, y, z0 - dai * .35), .14), ((0, y, z0 - dai * .7), .1), ((0, y + .02, z0 - dai), .06)], W, vox=.035, it=3)
    @art('dau12', T3, .5)
    def coc(m):     # thầy đồ Cóc
        dau(); X, Y = lin('#8a963c'), lin('#efe6b4')
        blob(lambda d: V((d.x * .88, d.y * .72, d.z * .58 + 1.82)), lambda d: Y if d.y < -.1 and d.z < -.25 else X, paint('l12', .5, .2, 0), sub=5)
        for s in (-1, 1):
            ball((s * .42, -.28, 2.3), (.27, .27, .27), P('l12b', '#8a963c', .5), seg=14); ball((s * .42, -.46, 2.32), (.19, .13, .2), P('mat12', '#f7c93a', .2), seg=14); ball((s * .42, -.56, 2.32), (.11, .06, .07), m['den'], seg=10); ball((s * .42 + .04, -.62, 2.36), .025, m['trang'], seg=6)
            ring((s * .42, -.6, 2.3), .24, .025, m['vang'], rot=(88, 0, 0), n=18); tube([(s * .66, -.58, 2.32), (s * .82, .0, 2.2)], .018, m['vang'], res=1)
        tube([(-.18, -.62, 2.3), (0, -.66, 2.33), (.18, -.62, 2.3)], .02, m['vang'], res=1)
        tube([(-.62, -.42, 1.86), (-.3, -.68, 1.74), (0, -.74, 1.72), (.3, -.68, 1.74), (.62, -.42, 1.86)], .026, P('moi12', '#4a4a18', .5), res=2)
        for x, y, z in ((.6, .1, 2.12), (-.62, .15, 2.1), (.4, .5, 2.05), (-.35, .52, 2.1), (0, .62, 1.95), (.7, -.1, 1.75), (-.7, 0, 1.72)): ball((x, y, z), .07, P('l12c', '#a3ad55', .5), seg=8)
        rautrang(1.38, .4, P('rau12', '#f4f2ea', .7), -.6)
        k = P('khanden', '#221a2a', .45)
        for i, (dz, q) in enumerate(((0, .5), (.09, .47), (.18, .42))): tube([(q * math.cos(t), .16 + q * .9 * math.sin(t), 2.42 + dz) for t in [2 * math.pi * j / 18 for j in range(18)]], .07, k, cyclic=True, res=2)
        ball((0, .16, 2.56), (.38, .34, .08), k, seg=12)
    @art('dau13', T3 + 600, .5)
    def rua(m):     # cụ Rùa giữ lửa
        dau(); X = '#8fae86'; W = P('rau13', '#fbfaf4', .7)
        cau(lambda d: lin('#d9e2bd') if d.y < -.2 and d.z < -.3 else lin(X), 'l13', .64, .62, .68); ball((0, -.6, 1.72), (.24, .16, .13), P('mo13', '#c9d4a4', .5), seg=12)
        mat2(m, .28, .1, -.53, .11)
        for s in (-1, 1): fluff([((s * .2, -.6, 2.2), .07), ((s * .33, -.56, 2.23), .08), ((s * .46, -.45, 2.17), .07), ((s * .54, -.4, 2.05), .05)], W, vox=.03, it=2)
        rautrang(1.45, .75, W, -.58); khan(m, 'son', .42, .5)
        khuc('duoi', (0, .5, .55)); blob(lambda d: V((d.x * .78, max(-.05, d.y) * .5 + .52, d.z * .86 + .52)), lambda d: lin('#5d7a3c') if (abs(d.x) < .42 and abs(d.z) < .42) else lin('#7a9a4a'), paint('mai13', .35, .4, 0), sub=5)
        tube([(.78 * math.cos(t), .5, .52 + .86 * math.sin(t)) for t in [2 * math.pi * j / 22 for j in range(22)]], .06, m['vang'], cyclic=True, res=1)
        for a in range(0, 360, 60): tube([(.36 * math.cos(R(a)), .965, .52 + .38 * math.sin(R(a))), (.7 * math.cos(R(a)), .66, .52 + .78 * math.sin(R(a)))], .025, m['vang'], res=1)
        tube([(.36 * math.cos(R(a)), .97, .52 + .38 * math.sin(R(a))) for a in range(0, 360, 60)], .025, m['vang'], cyclic=True, res=1)

    # ---------- Đồ cầm tay, đeo lưng ----------
    @art('longden', 900, .5)
    def longden(m):   # đèn lồng xách tay, gốc ở tay cầm
        khuc('a'); tube([(0, .1, .1), (0, -.5, .28), (0, -.95, .2)], .035, m['tre'], res=1); tube([(0, -.95, .2), (0, -.95, -.05)], .012, m['den'], res=0)
        q = empty((0, -.95, -.42), (0, 0, 0), .34); ball((0, 0, 0), (1, 1, .95), m['sangdo'], q, seg=16)
        for a in range(0, 180, 36): ring((0, 0, 0), 1.01, .035, m['vang'], q, rot=(90, 0, a), n=12)
        for z in (.92, -.92): cyl((0, 0, z), .45, .18, m['vang'], q, verts=10)
        cyl((0, 0, -1.55), .08, 1.0, m['son'], q, r2=.2, verts=6)
    @art('namhuong', 900, .5)
    def namhuong(m):  # nắm hương lộc, lửa vẽ thêm bằng mã
        khuc('a'); rnd = random.Random(3)
        for i in range(13): a = i * 2.4; r = .05 * math.sqrt(i / 3); x, y = r * math.cos(a), r * math.sin(a); k = 1 + r * 2.2; tube([(x * .8, y * .8, -.35), (x * k, y * k, .45), (x * k * 1.25, y * k * 1.25, .95 + rnd.uniform(-.05, .05))], .022, P('huong', '#8a4a20', .7), res=0); ball((x * k * 1.25, y * k * 1.25, .97), .032, m['sangdo'], seg=5)
        cyl((0, 0, -.05), .1, .3, m['son'], verts=10); cyl((0, 0, .1), .105, .03, m['vang'], verts=10); cyl((0, 0, -.2), .105, .03, m['vang'], verts=10)
    @art('motnen', 120, .5)
    def motnen(m): khuc('a'); tube([(0, 0, -.2), (0, 0, .8)], .018, P('huong', '#8a4a20', .7), res=0); ball((0, 0, .82), .03, m['sangdo'], seg=5)
    @art('tuimuoi', 420, .5)
    def tuimuoi(m):   # túi muối đỏ đeo hông
        khuc('a'); blob(lambda d: V((d.x * .2 * (1 - .3 * max(0, d.z)), d.y * .15, d.z * .2)), '#c8141b', paint('tui', .5, .1, 0), sub=3); ring((0, 0, .17), .1, .03, m['vang'], n=10); ball((0, 0, .25), (.13, .1, .07), m['son'], seg=8); sign('LỘC', .1, (0, -.155, -.02), m['vang'], ext=.01); sign('LỘC', .1, (0, .155, -.02), m['vang'], rot=(90, 0, 180), ext=.01)
    @art('cuonchu', 420, .5)
    def cuonchu(m):   # cuộn chữ đeo chéo lưng
        khuc('a'); cyl((0, 0, 0), .11, .95, m['son'], verts=12)
        for z in (-.5, .5): cyl((0, 0, z), .06, .14, m['vang'], verts=8)
        for z in (-.2, .2): ring((0, 0, z), .115, .022, m['vang'], n=10)
    @art('canhloc', 700, .5)
    def canhloc(m):   # nhành lộc
        khuc('a'); tube([(0, 0, -.3), (.03, 0, .2), (.1, 0, .6)], .028, m['godam'], res=1); tube([(.03, 0, .2), (-.16, 0, .5)], .02, m['godam'], res=1)
        for x, z, a, c in ((.1, .68, 5, 'lanon'), (.2, .55, 50, 'lanon'), (0, .52, -35, 'la'), (-.18, .6, -10, 'lanon'), (-.28, .45, -60, 'la'), (.16, .3, 65, 'la'), (-.08, .3, -60, 'lanon')): ball((x, 0, z), (.075, .035, .15), m[c], rot=(0, a, 0), seg=8)
        tube([(.0, 0, -.1), (.12, -.03, -.22), (.05, -.02, -.4)], .025, m['son'], res=1); ball((.1, 0, .82), .04, m['mai'], seg=6)
    @art('nhanhloc', 260, .5)
    def nhanhloc(m):  # một chồi lộc rơi
        khuc('a'); tube([(0, 0, -.2), (0, 0, .15)], .025, m['godam'], res=0)
        for x, a, c in ((0, 0, 'lanon'), (.12, 42, 'lanon'), (-.12, -42, 'la')): ball((x, 0, .28 - abs(x)), (.09, .04, .2), m[c], rot=(0, a, 0), seg=8)
    @art('ongtre', 420, .5)
    def ongtre(m):    # ống tre đựng xu của lũ trẻ
        khuc('a'); cyl((0, 0, .1), .11, .6, m['tre'], verts=10)
        for z in (-.18, .1, .38): ring((0, 0, z), .115, .02, m['go'], n=10)
        ring((0, 0, .24), .12, .03, m['son'], n=10); cyl((0, 0, .41), .07, .01, m['den'], verts=8)
    @art('gay', 200, .5)
    def gay(m): khuc('a'); tube([(0, 0, -.75), (0, 0, .4), (0, -.1, .52), (0, -.24, .48)], .04, m['go'], res=1)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'duxuan_canh.py'), encoding='utf-8').read()) if '--goi' not in sys.argv and os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'duxuan_canh.py')) else None

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    if '--goi' in sys.argv: C.goi(out, sys.argv[3])
    else:
        for name in sys.argv[2:] or list(C.ART): C.dung(name, out)
