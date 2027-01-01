# Ban Đức Ông và ban Đức Thánh Hiền theo ảnh chùa Keo (hồ sơ 04): pho chính ngồi xếp bằng, hai người hầu.
# Đầu dùng đầu sơn màu của tuong_cd (mắt mở nhìn xuống); thân, áo, mũ, râu là lưới liền, không giảm mặt.
# Toạ độ như các pho ngồi khác: đáy ở y = 0, cằm quãng 1,22, mặt nhìn về +z.
import math

import numpy as np

import tuong_cd as cd

PI = math.pi
T = None                                  # mô-đun tuong.py

DO = (186, 28, 20, 1)                     # son đỏ
DO_SAM = (140, 20, 18, 1)
XANH_DAI = (28, 52, 74, 1)                # đai xanh đen
MU_XANH = (26, 40, 72, 1)
TRANG_RAU = (232, 226, 212, 1)
DEN_RAU = (24, 18, 16, 0)
PHONG_NGUOI = (np.array((1.1, 1.14, 1.12), np.float32), (0, 1.902, -.012))

V3 = lambda *p: np.array(p, float)


# ---------- thân ngồi ----------
def _than_do(y):
    ys = (.22, .5, .78, .98, 1.1, 1.19, 1.24)
    return np.interp(y, ys, (.31, .27, .28, .33, .33, .24, .11)), np.interp(y, ys, (.22, .2, .19, .18, .16, .13, .085))


def mat_truoc(x, y, lech=0.0):
    """z mặt trước của thân ngồi tại (x, y): để dán bổ tử, cà sa, râu đúng lên áo."""
    rx, rz = _than_do(y)
    return -.02 + rz * math.sqrt(max(.04, 1 - (x / rx) ** 2)) + lech


def _vien(L, diem, r=.009, w=.88):
    L.ong(diem, r, T.VIEN, w, canh=5, muot=1 if len(diem) > 6 else 4)      # đường đã dày điểm thì khỏi chia thêm


def _vong_than(L, y, r, mau, w=.6, no=1.07):
    rx, rz = _than_do(y)
    L.ong([(math.sin(a) * rx * no, y, -.02 + math.cos(a) * rz * (no + .04)) for a in np.linspace(0, 2 * PI, 36)], r, mau, w, canh=6, muot=2)


def _khuc(L, diem, rx, rz, mau, w=.6, canh=18, ngang=(1, 0, 0)):
    """Một khúc thuôn tiết diện bầu dục đi qua các điểm."""
    P = np.array(T.duong([tuple(p) for p in diem], 5 if L.gan else 2), float)
    t = np.linspace(0, 1, len(P))
    u = lambda r: np.interp(t, np.linspace(0, 1, len(r)), r)
    cd._khoi(L, list(zip(P, u(rx), u(rz))), np.array(ngang, float), mau, w, canh if L.gan else 8)


def _than_ngoi_ao(L, ao, tay_ao=None, goi=None, w=.6, tay_phai=None, tay_trai=None):
    """Chân xếp bằng, thân, hai tay áo rộng. tay_phai, tay_trai là điểm cổ tay (bên trái, bên phải người xem)."""
    tay_ao = tay_ao or ao
    goi = goi or ao
    xs = (-.55, -.46, -.26, 0, .26, .46, .55)
    _khuc(L, [(x, .15 + .025 * (1 - abs(x) / .55), .1) for x in xs], (.11, .2, .25, .24, .25, .2, .11), (.08, .13, .155, .14, .155, .13, .08),
          goi, w, 22, ngang=(0, 0, 1))
    _khuc(L, [(0, y, -.02) for y in (.22, .5, .78, .98, 1.1, 1.19, 1.24)], [_than_do(y)[0] for y in (.22, .5, .78, .98, 1.1, 1.19, 1.24)],
          [_than_do(y)[1] for y in (.22, .5, .78, .98, 1.1, 1.19, 1.24)], ao, w, 28)

    def vat(u, v):                                   # vạt áo xoè phủ trước chân
        x = (u - .5) * (.46 + .68 * v)
        return V3(x, .37 - .35 * v ** .8, mat_truoc(x * .4, .37, .012) * (1 - v) + (.41 - .2 * (2 * u - 1) ** 2) * v + .02 * math.sin(u * 9 * PI) * v)

    L.tam(vat, 25, 10, ao, w, day=.012)
    _vien(L, [vat(u, 1) + V3(0, .006, .006) for u in np.linspace(0, 1, 20)], .011)
    for s, co_tay in ((-1, tay_phai), (1, tay_trai)):
        co_tay = V3(*co_tay)
        khuyu = V3(s * .47, .58, .09)
        _khuc(L, [(s * .3, 1.09, -.02), (s * .43, .86, .01), khuyu], (.09, .11, .12), (.09, .105, .11), tay_ao, w)
        giua = (khuyu + co_tay) / 2 + V3(s * .02, -.015, .02)
        _khuc(L, [khuyu, giua, co_tay], (.115, .09, .052), (.1, .08, .044), tay_ao, w, 16)
        for a_, b_ in (((.33, 1.02, .085), (.455, .68, .17)), ((.38, 1.0, .09), (.5, .66, .15)), ((.47, .55, .215), (.31, .46, .345))):
            m_ = (V3(s * a_[0], a_[1], a_[2]) + V3(s * b_[0], b_[1], b_[2])) / 2 + V3(s * .012, -.012, .014)
            L.ong([V3(s * a_[0], a_[1], a_[2]), m_, V3(s * b_[0], b_[1], b_[2])], [.004, .011, .004], DO_SAM if tay_ao == DO else tay_ao, .45, canh=5, muot=4)
        d = cd.dv(co_tay - giua)
        a = cd.dv(np.cross(d, (0, 1, 0)))
        b = np.cross(d, a)
        _vien(L, [co_tay - d * .01 + (a * math.cos(g) + b * math.sin(g)) * .054 for g in np.linspace(0, 2 * PI, 20)], .012)

        def rui(u, v, s=s, khuyu=khuyu, co_tay=co_tay):          # mép ống tay rộng rủ xuống cạnh đùi
            tren = khuyu * (1 - u) + co_tay * u
            duoi = V3(s * .58, .16, .0) * (1 - u) + V3(s * .42, .24, .34) * u
            return tren * (1 - v) + duoi * v + V3(s * .02 * math.sin(PI * v), 0, .018 * math.sin(u * 3 * PI) * v)

        L.tam(rui, 9, 8, tay_ao, w - .08, day=.012, ra=(s, 0, 1))
        _vien(L, [rui(u, 1) for u in np.linspace(0, 1, 10)], .009)


def _dai_lung(L, y=.55):
    _vong_than(L, y, .03, XANH_DAI, .5, 1.09)
    for g in (-.7, 0, .7):
        rx, rz = _than_do(y)
        p = (math.sin(g) * rx * 1.1, y, -.02 + math.cos(g) * rz * 1.14 + .022)
        L.hot(p, .03 if not g else .024, T.VIEN, .92, det=.45)


def _yem_vai(L, w=.4):
    """Mảng vai thếp vàng sậm, mép lượn sóng viền vàng."""
    def diem(u, v):
        g = u * 2 * PI
        duoi = .99 + .035 * math.cos(4 * g) - .05 * max(0, math.cos(g)) ** 6
        y = 1.235 - (1.235 - duoi) * v
        rx, rz = _than_do(y)
        return V3(math.sin(g) * (rx * 1.05 + .008), y, -.02 + math.cos(g) * (rz * 1.09 + .01))

    L.tam(diem, 37, 6, T.AO, w, day=.008)
    _vien(L, [diem(u, 1) for u in np.linspace(0, 1, 37)], .01)


def _bo_tu(L):
    """Bổ tử vuông viền vàng trước ngực, giữa có con lân."""
    o = lambda x, y, l=.028: V3(x, y, mat_truoc(x, y, l))
    nen = lambda u, v: o((u - .5) * .3, .65 + .29 * v, .02)
    L.tam(nen, 9, 9, DO_SAM, .5, day=.008)
    for it, r in ((0, .012), (.028, .006)):
        x0, y0, y1 = .15 - it, .65 + it, .94 - it
        for a, b in (((-x0, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (-x0, y1)), ((-x0, y1), (-x0, y0))):
            _vien(L, [o(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .036) for t in np.linspace(0, 1, 8)], r)
    lan = lambda ds, r: L.ong([o(x, y, .04) for x, y in ds], r, T.VIEN, .92, canh=7, muot=5)
    lan([(-.07, .76), (-.03, .79), (.02, .775), (.055, .795)], [.018, .024, .02])          # thân
    lan([(.055, .795), (.07, .83), (.062, .852)], [.018, .022, .016])                       # cổ, đầu ngoảnh
    for x in (-.055, -.02, .025, .055):
        lan([(x, .768), (x + .008, .73), (x - .006, .705)], [.011, .006])                   # bốn chân
    lan([(-.07, .77), (-.1, .8), (-.085, .85), (-.055, .84), (-.063, .818)], [.012, .004])  # đuôi xoăn
    L.hot(o(.07, .853, .052), .006, DEN_RAU)
    for x, y in ((-.09, .68), (0, .675), (.09, .68)):                                        # mây dưới chân
        lan([(x - .035, y), (x, y + .018), (x + .03, y), (x + .012, y - .008)], [.007, .004])


def _vat_cot(L, ao, y0=.52, y1=.06):
    """Hai dải thắt rủ giữa lòng, đầu tua vàng."""
    for s in (-1, 1):
        d = lambda v, s=s: V3(s * (.035 + .03 * v), y0 - (y0 - y1) * v, mat_truoc(s * .04, max(.3, y0 - (y0 - y1) * v), .04) + .17 * v ** 1.4)
        L.tam(lambda u, v: d(v) + V3((u - .5) * .055, 0, 0), 4, 10, ao, .7, day=.01)
        _vien(L, [d(1) + V3(x, 0, .004) for x in np.linspace(-.027, .027, 5)], .012)


# ---------- mũ, râu ----------
def _mu_tru(L, cao, mau, hoa, rong=.222, y0=1.672, dinh=True):
    """Mũ đỏ thân cứng, đỉnh bằng, viền vàng trên dưới, hoa vàng mặt trước."""
    rz = rong * 1.12
    sz = rz / rong
    L.tien([(rong, y0), (rong * .99, y0 + cao * .5), (rong * .95, y0 + cao), (rong * .9, y0 + cao + .016), (0, y0 + cao + .022)],
           (0, 0, -.012), mau, .6, seg=44, sz=sz)
    for y, k in ((y0 + .008, 1.015), (y0 + cao, .965)):
        L.vong((0, y, -.012), rong * k, rz * k, .0105, T.VIEN, .9, n=44)
    for g, r in hoa:
        cd.canh_hoa(L, (math.sin(g) * rong * .99, y0 + cao * .52, math.cos(g) * rz * .99 - .012), (math.sin(g), .04, math.cos(g)), r, cd.DO_MU)


def mu_duc_ong(L):
    _mu_tru(L, .2, DO, ((0, .056), (-.75, .032), (.75, .032), (-1.6, .028), (1.6, .028)))
    cd.la(L, (0, 1.83, .232), (0, 1, .02), (0, 0, 1), .085, .038, ngoc=False, w=.75)


def mu_quan(L):
    """Mũ quan hầu: xanh đen viền vàng, hai cánh chuồn đỏ chĩa ngang."""
    _mu_tru(L, .15, MU_XANH, ((0, .045), (-.9, .026), (.9, .026)))
    L.tien([(.15, 0), (.145, .07), (.11, .1), (0, .11)], (0, 1.835, -.04), MU_XANH, .6, seg=28)
    L.vong((0, 1.905, -.04), .137, .137, .008, T.VIEN, .85, n=28)
    for s in (-1, 1):
        def canh(u, v, s=s):
            x = s * (.21 + .21 * u)
            be = .052 * math.sin(PI * min(.96, .25 + .72 * u)) + .012
            return V3(x, 1.775 + (v - .5) * 2 * be + .035 * u, -.08 - .015 * u)

        L.tam(canh, 10, 5, DO, .6, day=.014)
        _vien(L, [canh(u, 1) for u in np.linspace(0, 1, 9)] + [canh(1, v) for v in (.75, .5, .25)] + [canh(u, 0) for u in np.linspace(1, 0, 9)], .007)
        L.hot((s * .215, 1.775, -.075), .024, T.VIEN)


def mu_thanh_hien(L):
    _mu_tru(L, .185, DO, ((0, .052), (-.68, .044), (.68, .044)), rong=.22, y0=1.678)
    for g in (-2.4, 2.4, PI):
        cd.canh_hoa(L, (math.sin(g) * .216, 1.77, math.cos(g) * .242 - .012), (math.sin(g), 0, math.cos(g)), .032, cd.DO_MU)


def rau_bac(L):
    """Ria và chòm râu trắng dài, nhọn, rủ tới giữa ngực."""
    def chom(u, v):
        rong = .118 * (1 - v ** 2.1) * (.5 + .5 * min(1, v * 3.5)) + .004
        x = (u - .5) * 2 * rong + .008 * math.sin(v * 7 + u * 5)
        y = 1.285 - .42 * v - .03 * (1 - (2 * u - 1) ** 2) * (1 - v)
        z = .2 * (1 - v) + mat_truoc(0, .88, .075) * v + .045 * math.sin(PI * v) + .025 * (1 - (2 * u - 1) ** 2) + .006 * math.sin(u * 7 * PI)
        return V3(x, y, z)

    L.tam(chom, 22, 14, TRANG_RAU, .5, day=.016)
    for u in (.08, .3, .5, .7, .92):
        L.ong([chom(u, v) + V3(0, 0, .012) for v in np.linspace(0, .97, 8)], [.009, .003], TRANG_RAU, .5, canh=5, muot=3)
    for s in (-1, 1):
        L.ong([(s * .006, 1.352, .226), (s * .055, 1.34, .222), (s * .095, 1.29, .2), (s * .115, 1.18, .19), (s * .1, 1.08, .21)],
              [.012, .016, .012, .008, .003], TRANG_RAU, .5, canh=7, muot=4)
        L.ong([(s * .1, 1.25, .17), (s * .135, 1.16, .15), (s * .13, 1.04, .17)], [.012, .01, .003], TRANG_RAU, .5, canh=6, muot=3)


def rau_den(L):
    """Ria mảnh và chòm râu đen ở cằm của quan hầu."""
    for s in (-1, 1):
        L.ong([(s * .008, 1.356, .236), (s * .052, 1.344, .234), (s * .088, 1.3, .216), (s * .102, 1.22, .212)], [.009, .01, .003], DEN_RAU, canh=5, muot=4)
    for x in (-.018, 0, .018):
        L.ong([(x * .8, 1.27, .222), (x * 1.5, 1.17, .246), (x * .6, 1.02, .228)], [.015, .012, .003], DEN_RAU, canh=5, muot=4)


def _luoi(fn):
    return (cd.Luoi(fn), True, False)


def _dau(da, mat, so=(13000, 1500), toc=True):
    m = dict({'mo': 1.1, 'cong': 1.04, 'mieng': .9, 'tron': (1.0, 1.0, .9)}, **mat)
    m.setdefault('phong', PHONG_NGUOI)
    return cd._mat_nga(da, so, toc=toc, mat=m)


# ---------- ban Đức Ông ----------
def than_duc_ong():
    def ve(L):
        _than_ngoi_ao(L, DO, tay_phai=(-.23, .43, .33), tay_trai=(.25, .4, .34))
        _yem_vai(L)
        _bo_tu(L)
        _dai_lung(L)
        _vat_cot(L, DO_SAM, .5, .1)

    da = (232, 192, 152, 1)          # mặt hồng ngà, không đỏ
    return ([_luoi(ve)] + _dau(da, {'may': (226, 220, 206, 1), 'mo': 1.05, 'tron': (1.06, 1.02, 1.0)}) + [_luoi(mu_duc_ong), _luoi(rau_bac)]
            + [_ban(da, (-.23, .43, .33), (-.12, -.22, 1), (0, -1, -.1), .32, -1),       # tay phải pho úp, ngón co trên gối
               _ban(da, (.25, .4, .34), (-.75, -.06, .66), (0, -1, 0), .1, 1)])           # tay trái duỗi ngón đặt trên đùi


def _ban(da, goc, huong, phap, co, ben, k=1.55):
    return cd.tay_luoi(goc, huong, phap, co=co, ben=ben, k=k, mau=da, w=.5)


def _quan(cam):
    """Quan hầu ngồi lui sau; cam: hai tay bưng ống sắc đỏ chếch ngang ngực, không thì hai tay đặt trên đùi."""
    phai, trai = ((-.13, .7, .3), (.13, .8, .3)) if cam else ((-.24, .42, .33), (.24, .42, .33))

    def ve(L):
        _than_ngoi_ao(L, DO, tay_phai=phai, tay_trai=trai)
        _yem_vai(L, .6)
        _dai_lung(L)
        _vat_cot(L, T.AO, .5, .1)
        _bo_tu(L)
        if cam:
            a, b = V3(-.24, .66, .4), V3(.26, .88, .39)
            L.ong([a, (a + b) / 2, b], .036, DO, .6, canh=10)
            d = cd.dv(b - a)
            for p in (a, b):
                L.ong([p - d * .025, p + d * .025], .044, T.VIEN, .88, canh=10)

    da = (228, 194, 156, 1)
    if cam:
        tay = [_ban(da, phai, (.35, -.05, 1), (.3, .9, 0), .75, -1, 1.35), _ban(da, trai, (-.35, -.05, 1), (-.3, .9, 0), .75, 1, 1.35)]
    else:
        tay = [_ban(da, phai, (.1, -.2, 1), (0, -1, -.1), .2, -1, 1.4), _ban(da, trai, (-.1, -.2, 1), (0, -1, -.1), .2, 1, 1.4)]
    return [_luoi(ve)] + _dau(da, {'mo': 1.08, 'tron': (.92, .95, .9)}, so=(11000, 1100)) + [_luoi(mu_quan), _luoi(rau_den)] + tay


def quan_hau_1():
    return _quan(False)


def quan_hau_2():
    return _quan(True)


# ---------- ban Đức Thánh Hiền ----------
def than_thanh_hien():
    da = (238, 208, 186, 1)          # mặt trắng hồng, trẻ, không râu

    def ve(L):
        _than_ngoi_ao(L, DO, tay_phai=(-.33, .44, .31), tay_trai=(.29, .41, .33), goi=T.AO)

        def nguc(u, v):              # cổ chữ V mở sâu tới bụng, lộ ngực sơn trắng
            y = 1.215 - .6 * v
            x = (u - .5) * 2 * (.115 * (1 - v ** 1.5) + .002)
            return V3(x, y, mat_truoc(x, y, .012))

        L.tam(nguc, 9, 14, da, .5, day=.006)
        for u in (0, 1):
            L.ong([nguc(u, v) + V3((u - .5) * .02, 0, .008) for v in np.linspace(0, 1, 12)], .016, DO_SAM, .6, canh=8, muot=3)

        def ca_sa(u, v):             # cà sa thếp vàng nâu vắt từ vai trái pho chéo xuống sườn phải
            x = -.29 + .6 * u
            tren = .5 + .66 * u ** .9
            y = .3 + (tren - .3) * v
            return V3(x, y, mat_truoc(x, y, .024) + .009 * math.sin(v * 16 - u * 7) ** 2)

        L.tam(ca_sa, 25, 20, T.AO, .62, day=.008)
        _vien(L, [ca_sa(u, 1) + V3(0, 0, .006) for u in np.linspace(0, 1, 24)], .013, .75)
        _vien(L, [ca_sa(u, .82) + V3(0, 0, .012) for u in np.linspace(.05, 1, 20)], .007, .7)
        _khuc(L, [(.3, 1.11, -.015), (.435, .86, .015), (.472, .58, .092)], (.096, .117, .128), (.096, .112, .118), T.AO, .6)   # tay áo bên vắt cà sa
        # dải và móc cài ở vai
        p = ca_sa(.86, .9) + V3(0, 0, .02)
        L.ong([p + V3(.028 * math.cos(g), .028 * math.sin(g), 0) for g in np.linspace(0, 2 * PI, 16)], .008, T.VIEN, .9, canh=6, muot=2)
        _vien(L, [p + V3(0, -.03, 0), p + V3(-.012, -.14, .006), p + V3(-.02, -.24, 0)], .008)
        for x in (.38, .3, .2):      # nếp mềm xếp lớp trên đùi
            for s in (-1, 1):
                _vien(L, [(s * x * .25, .3, .345), (s * x * .8, .285 - (x - .2) * .25, .34), (s * (x + .11), .24 - (x - .2) * .3, .27)], .006, .55)
        _khuc(L, [(-.1, .315, .345), (.02, .33, .37), (.14, .325, .34)], (.035, .052, .03), (.022, .03, .018), da, .5, 12, ngang=(0, 0, 1))   # bàn chân ngửa

    return ([_luoi(ve)] + _dau(da, {'mo': 1.18, 'tron': (1.03, 1.0, .86), 'mieng': .88}) + [_luoi(mu_thanh_hien)]
            + [_ban(da, (-.33, .44, .31), (-.15, .42, 1), (0, 1, -.4), .5, -1),          # tay phải đưa ngang gối, lòng hướng ra, ngón co
               _ban(da, (.29, .41, .33), (-.45, -.18, .85), (0, -1, -.15), .14, 1)])       # tay trái úp trên gối


def tieu_dong():
    """Chú tiểu đứng hầu: tóc xanh đen rẽ ngôi, áo vàng cổ đỏ, hai tay chắp trong ống tay, khăn đỏ buông trước bụng."""
    da = (236, 204, 174, 1)

    def ve(L):
        ys = (.04, .12, .45, .82, 1.01, 1.13, 1.255)
        _khuc(L, [(0, y, -.02) for y in ys], (.23, .22, .19, .2, .235, .19, .07), (.16, .155, .14, .14, .14, .12, .065), T.AO, .62, 26)
        for s in (-1, 1):
            _khuc(L, [(s * .09, .04, .04), (s * .095, .04, .17)], (.05, .044), (.035, .03), DO_SAM, .5, 12)          # hài
            _khuc(L, [(s * .2, 1.04, -.02), (s * .29, .86, .02), (s * .24, .7, .11)], (.07, .08, .085), (.07, .078, .08), T.AO, .66, 14)
            _khuc(L, [(s * .24, .7, .11), (s * .12, .68, .17), (s * .015, .7, .18)], (.085, .075, .05), (.072, .062, .045), T.AO, .66, 14)
            _vien(L, [(s * .015, .745, .19), (s * .02, .7, .228), (s * .025, .655, .19)], .009)
            _vien(L, [(s * .03, 1.17, .09), (s * .02, .9, .13), (s * .016, .74, .16)], .008)
            for x in (.07, .14):                                                                                      # nếp vạt dưới
                _vien(L, [(s * x * .8, .6, .135), (s * x, .35, .14), (s * x * 1.15, .1, .15)], .006, .5)

        def co(u, v):                # cổ áo đỏ bản rộng
            g = u * 2 * PI
            y = 1.248 - .12 * v - .05 * max(0, math.cos(g)) ** 8 * v
            r = np.interp(y, ys, (.23, .22, .19, .2, .235, .19, .07)), np.interp(y, ys, (.16, .155, .14, .14, .14, .12, .065))
            return V3(math.sin(g) * (r[0] + .012), y, -.02 + math.cos(g) * (r[1] + .014))

        L.tam(co, 29, 4, DO, .6, day=.008)
        khan = lambda u, v: V3((u - .5) * (.13 + .05 * v), .68 - .36 * v, .2 - .025 * v + .012 * math.sin(u * 4 * PI) * v)
        L.tam(khan, 9, 10, DO, .6, day=.01)
        _vien(L, [khan(u, 1) for u in np.linspace(0, 1, 9)], .007)
        _vien(L, [(x, .06, -.02 + .17) for x in np.linspace(-.2, .2, 9)], .008)
        for s in (-1, 1):            # hai búi tóc mai
            L.tien([(0, -.04), (.04, -.025), (.047, 0), (.038, .028), (0, .04)], (s * .195, 1.69, -.02), cd.DEN_TOC, .5, seg=14)

    return [_luoi(ve)] + _dau(da, {'mo': 1.22, 'tron': (1.14, 1.06, .74), 'mieng': .8,
                                   'phong': (np.array((1.12, 1.06, 1.1), np.float32), (0, 1.902, -.012))}, so=(11000, 1000))


def mau(mod):
    global T
    T = mod
    return {'than_duc_ong': than_duc_ong, 'quan_hau_1': quan_hau_1, 'quan_hau_2': quan_hau_2,
            'than_thanh_hien': than_thanh_hien, 'tieu_dong': tieu_dong}
