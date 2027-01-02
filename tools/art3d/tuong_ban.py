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
    """Bổ tử vuông trước ngực: phù điêu vàng một màu, con lân nhìn nghiêng đang bước trên mây, bờm và đuôi như
    ngọn lửa, mây xoắn lấp kín ô."""
    o = lambda x, y, l=.028: V3(x, y, mat_truoc(x, y, l))
    L.tam(lambda u, v: o((u - .5) * .3, .65 + .29 * v, .02), 9, 9, DO_SAM, .5, day=.008)
    for it, r in ((0, .012), (.024, .005)):
        x0, y0, y1 = .15 - it, .65 + it, .94 - it
        for a, b in (((-x0, y0), (x0, y0)), ((x0, y0), (x0, y1)), ((x0, y1), (-x0, y1)), ((-x0, y1), (-x0, y0))):
            _vien(L, [o(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .036) for t in np.linspace(0, 1, 8)], r)
    net = lambda ds, r, l=.036: L.ong([o(x, y, l) for x, y in ds], r, T.VIEN, .8, canh=6, muot=4)

    def xoan(x, y, r, chieu, goc, day):                  # một cụm mây xoắn
        net([(x + math.cos(goc + chieu * t * 4.6) * r * (1 - .72 * t), y + math.sin(goc + chieu * t * 4.6) * r * (1 - .72 * t)) for t in np.linspace(0, 1, 9)],
            [day, day * .4], .033)

    # thân nằm ngang, ức nở, mông tròn
    net([(-.05, .792), (-.02, .78), (.02, .776), (.055, .786)], [.027, .022, .022, .025], .034)
    # cổ ngóc, đầu nhìn sang trái: sọ, mõm dài, hàm dưới, sừng, râu cằm
    net([(-.048, .795), (-.062, .82), (-.072, .84)], [.022, .019, .017], .038)
    net([(-.066, .848), (-.092, .844), (-.116, .836)], [.018, .012, .008], .042)
    net([(-.07, .828), (-.09, .82), (-.108, .815)], [.008, .007, .004], .042)
    net([(-.07, .862), (-.048, .884), (-.02, .89)], [.007, .005, .002], .04)
    net([(-.082, .863), (-.074, .89), (-.058, .906)], [.006, .004, .002], .04)
    net([(-.084, .815), (-.096, .796), (-.11, .792)], [.005, .004, .002], .04)
    # bờm: các dải lửa bay ra sau
    for (x0, y0), (x1, y1), (x2, y2) in (((-.062, .858), (-.028, .868), (-.002, .866)), ((-.052, .84), (-.02, .846), (.008, .838)),
                                          ((-.046, .82), (-.016, .822), (.004, .81))):
        net([(x0, y0), (x1, y1), (x2, y2)], [.009, .006, .002], .038)
    # bốn chân đang bước, móng xoè
    for ds in (((-.048, .778), (-.08, .762), (-.098, .736), (-.116, .736)), ((-.026, .768), (-.028, .736), (-.05, .712), (-.066, .714)),
               ((.044, .772), (.022, .744), (.04, .716), (.022, .706)), ((.062, .778), (.088, .748), (.074, .714), (.092, .702))):
        net(ds, [.016, .012, .008, .006])
        x, y = ds[-1]
        for d in (-.008, .002, .012):
            net([(x, y), (x + d - .006, y - .012)], [.005, .0025])
    # đuôi vểnh, ba ngọn lửa
    for ds in (((.068, .79), (.104, .82), (.092, .862), (.06, .884)), ((.08, .8), (.118, .842), (.112, .89)), ((.07, .8), (.076, .836), (.052, .852))):
        net(ds, [.012, .007, .002])
    # vảy lưng
    for x in (-.03, -.006, .018, .042):
        xoan(x, .79, .011, 1, .3, .0042)
    # mây phủ chân và bốn góc
    for x, y, r, ch, g in ((-.092, .692, .02, 1, .2), (-.046, .682, .017, -1, 2.9), (0, .694, .022, 1, 3.4), (.048, .682, .017, -1, 0), (.096, .692, .019, 1, 1.4),
                           (-.098, .9, .022, -1, -.6), (-.028, .906, .018, 1, 2.6), (.03, .902, .02, -1, .8), (.096, .902, .017, 1, 3.8),
                           (-.104, .772, .017, 1, 5.0), (.104, .752, .018, -1, 2.0), (-.022, .732, .014, -1, 4.4)):
        xoan(x, y, r, ch, g, .0062)
    for ds in (((-.11, .678), (-.06, .668), (-.02, .676), (.03, .668), (.075, .676), (.11, .668)),):
        net(ds, [.004, .006, .004], .03)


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
        y = 1.285 - .33 * v - .03 * (1 - (2 * u - 1) ** 2) * (1 - v)
        z = .2 * (1 - v) + mat_truoc(0, .955, .075) * v + .045 * math.sin(PI * v) + .025 * (1 - (2 * u - 1) ** 2) + .006 * math.sin(u * 7 * PI)
        return V3(x, y, z)

    L.tam(chom, 22, 14, TRANG_RAU, .5, day=.016)
    for k, u in enumerate(np.linspace(.04, .96, 13)):       # nhiều lọn mảnh, đậm nhạt xen kẽ cho ra sợi
        L.ong([chom(u, v) + V3(0, 0, .012) for v in np.linspace(0, .99 - .05 * (k % 3), 8)], [.0052, .0016], TRANG_RAU if k % 2 else (198, 190, 172, 1), .5, canh=4, muot=3)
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
    m = dict({'mo': 1.28, 'mi': .7, 'cong': 1.04, 'mieng': .9, 'tron': (1.0, 1.0, .9)}, **mat)
    m.setdefault('phong', PHONG_NGUOI)
    return cd._mat_nga(da, so, toc=toc, mat=m)


# ---------- ban Đức Ông ----------
def than_duc_ong():
    def ve(L):
        _than_ngoi_ao(L, DO, tay_phai=(-.23, .43, .33), tay_trai=(.25, .4, .34))
        _yem_vai(L)
        _bo_tu(L)
        _dai_lung(L)

    da = (240, 204, 178, 1)          # mặt trắng hồng
    return ([_luoi(ve)] + _dau(da, {'may': (226, 220, 206, 1), 'mo': 1.38, 'cuoi': .007, 'mieng': .96, 'tron': (1.06, 1.02, 1.0)}) + [_luoi(mu_duc_ong), _luoi(rau_bac)]
            + [_ban(da, (-.23, .43, .33), (-.12, -.22, 1), (0, -1, -.1), .32, -1),       # tay phải pho úp, ngón co trên gối
               _ban(da, (.25, .4, .34), (-.75, -.06, .66), (0, -1, 0), .1, 1)])           # tay trái duỗi ngón đặt trên đùi


def _ban(da, goc, huong, phap, co, ben, k=1.55):
    return cd.tay_luoi(goc, huong, phap, co=co, ben=ben, k=k, mau=da, w=.5)


def _quan(cam):
    """Quan hầu ngồi lui sau; cam: hai tay bưng ống sắc đỏ chếch ngang ngực, không thì hai tay đặt trên đùi."""
    phai, trai = ((-.09, .625, .43), (.17, .735, .43)) if cam else ((-.24, .42, .33), (.24, .42, .33))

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

    da = (236, 200, 166, 1)
    if cam:       # mu bàn tay quay ra trước, các ngón vắt qua ống
        tay = [_ban(da, phai, (-.34, .93, .06), (.0, .05, -1), .9, -1, 1.35), _ban(da, trai, (-.4, .91, .06), (.0, .05, -1), .9, 1, 1.35)]
    else:
        tay = [_ban(da, phai, (.1, -.2, 1), (0, -1, -.1), .2, -1, 1.4), _ban(da, trai, (-.1, -.2, 1), (0, -1, -.1), .2, 1, 1.4)]
    rieng = ({'tron': (1.0, 1.04, .86), 'mieng': .84, 'phong': (np.array((1.13, 1.1, 1.14), np.float32), PHONG_NGUOI[1])} if cam else
             {'tron': (.86, .9, .96), 'mieng': .94, 'phong': (np.array((1.04, 1.17, 1.1), np.float32), PHONG_NGUOI[1])})
    return [_luoi(ve)] + _dau(da, rieng, so=(11000, 1100)) + [_luoi(mu_quan), _luoi(rau_den)] + tay


def _mu_mien(L):
    """Mũ đỉnh phẳng viền vàng, trên có diềm vàng dựng đứng."""
    _mu_tru(L, .16, MU_XANH, ((0, .05), (-.8, .03), (.8, .03)), dinh=False)
    L.tien([(.17, 0), (.2, .05), (.235, .075), (.235, .095), (0, .1)], (0, 1.845, -.012), DO, .6, seg=32, sz=.7)
    for g in np.linspace(-1.15, 1.15, 9):
        x, z = math.sin(g) * .232, math.cos(g) * .162 - .012
        L.ong([(x, 1.935, z), (x * 1.03, 1.975, z * 1.02), (x * 1.04, 2.01, z * 1.03)], [.012, .014, .004], T.VIEN, .92, canh=6, muot=2)


def _mu_cao(L):
    """Mũ cao thắt eo, chỏm tròn, chạm vàng mặt trước."""
    L.tien([(.214, 1.672), (.2, 1.76), (.17, 1.86), (.182, 1.94), (.15, 1.985), (0, 2.0)], (0, 0, -.012), DO, .6, seg=36, sz=1.08)
    for y, r in ((1.68, .216), (1.79, .195), (1.93, .182)):
        L.vong((0, y, -.012), r, r * 1.08, .011, T.VIEN, .9, n=36)
    for x, y, r in ((0, 1.86, .052), (-.09, 1.84, .03), (.09, 1.84, .03), (0, 1.975, .03)):
        cd.canh_hoa(L, (x, y, math.sqrt(max(.0, .18 ** 2 - x * x)) * 1.08 - .012), (x * 2, .05, 1), r, cd.DO_MU)


def _quan_sau(mu, rau, kieu, mat):
    """Quan ngồi hàng sau (chưa rõ tên): vóc như quan hầu, ít mặt lưới vì đứng xa."""
    phai, trai = ((-.05, .62, .43), (.05, .74, .43)) if kieu else ((-.2, .42, .34), (.2, .42, .34))

    def ve(L):
        _than_ngoi_ao(L, DO_SAM if kieu else DO, tay_ao=DO_SAM if kieu else DO, tay_phai=phai, tay_trai=trai)
        _yem_vai(L, .45)
        _dai_lung(L)
        _vat_cot(L, T.AO, .5, .1)
        if kieu:              # thẻ đỏ bưng đứng trước ngực
            L.ong([(0, .58, .45), (0, .8, .45), (0, 1.0, .43)], [.034, .038, .042], DO, .6, canh=8)
            L.ong([(0, .97, .44), (0, 1.03, .43)], .05, T.VIEN, .88, canh=8)
        else:
            _bo_tu(L)

    da = (236, 200, 166, 1)
    if kieu:
        tay = [_ban(da, phai, (1, .12, .02), (0, 0, -1), .9, 1, 1.3), _ban(da, trai, (-1, .12, .02), (0, 0, -1), .9, -1, 1.3)]
    else:
        tay = [_ban(da, phai, (.15, -.2, 1), (0, -1, -.1), .2, -1, 1.35), _ban(da, trai, (-.15, -.2, 1), (0, -1, -.1), .2, 1, 1.35)]
    it = lambda q: (q[0], False, False)                  # ít mặt lưới; riêng mắt môi của đầu giữ nét đủ
    return [it(_luoi(ve))] + _dau(da, mat, so=(6000, 700)) + [it(_luoi(mu))] + ([it(_luoi(rau))] if rau else []) + [it(q) for q in tay]


def quan_sau_1():
    return _quan_sau(_mu_mien, rau_den, True, {'tron': (.92, .98, .9), 'mieng': .86})


def quan_sau_2():
    return _quan_sau(mu_quan, rau_den, False, {'tron': (1.06, .96, .94), 'mieng': .92, 'mo': 1.16})


def quan_sau_3():
    return _quan_sau(_mu_cao, None, False, {'tron': (.94, 1.06, .84), 'mieng': .82})


def quan_hau_1():
    return _quan(False)


def quan_hau_2():
    return _quan(True)


# ---------- ban Đức Thánh Hiền ----------
def than_thanh_hien():
    da = (238, 208, 186, 1)          # mặt trắng hồng, trẻ, không râu

    def ve(L):
        _than_ngoi_ao(L, DO, tay_phai=(-.36, .41, .33), tay_trai=(.29, .41, .33), goi=T.AO)

        def nguc(u, v):              # cổ chữ V mở sâu tới bụng, lộ ngực sơn trắng
            y = 1.215 - .6 * v
            x = (u - .5) * 2 * (.115 * (1 - v ** 1.5) + .002)
            return V3(x, y, mat_truoc(x, y, .012))

        L.tam(nguc, 9, 14, (214, 200, 180, 1), .5, day=.006)
        for u in (0, 1):
            L.ong([nguc(u, v) + V3((u - .5) * .02, 0, .008) for v in np.linspace(0, 1, 12)], .016, DO_SAM, .6, canh=8, muot=3)

        def ca_sa(u, v):             # cà sa thếp vàng nâu vắt từ vai trái pho, võng mềm xuống sườn phải
            x = -.31 + .63 * u
            tren = .46 + .72 * math.sin(min(1.0, u * 1.08) * PI / 2) ** 1.7
            y = .28 + (tren - .28) * v
            nep = max(0.0, math.sin((v * 3.4 - u * 2.3) * PI)) ** 2
            return V3(x, y, mat_truoc(x, y, .022) + .03 * nep * math.sin(PI * min(1.0, u * .9 + .08)))

        L.tam(ca_sa, 27, 34, T.AO, .6, day=.01, w_ham=lambda u, v: .46 + .3 * max(0.0, math.sin((v * 3.4 - u * 2.3) * PI)) ** 2)
        for v0, r in ((1.0, .02), (.8, .009)):
            L.ong([ca_sa(u, v0) + V3(0, 0, .008) for u in np.linspace(0, 1, 26)], [r * .5, r, r], T.AO, .72, canh=7, muot=1)
        for v0, vong_ in ((.62, .1), (.42, .11), (.22, .1)):            # nếp chéo nổi, võng từ vai xuống sườn phải
            L.ong([ca_sa(u, v0 - vong_ * math.sin(PI * u)) + V3(0, 0, .016) for u in np.linspace(.03, .97, 16)], [.005, .018, .006], T.AO, .82, canh=7, muot=1)
        _khuc(L, [(.27, 1.16, -.02), (.4, 1.0, .0), (.45, .84, .02), (.48, .58, .095)], (.07, .118, .126, .132), (.08, .118, .118, .122), T.AO, .6)   # vạt phủ vai và cánh tay
        for a_, b_, c_ in (((.31, 1.12, .12), (.43, .9, .15), (.43, .66, .2)), ((.38, 1.08, .09), (.54, .86, .08), (.52, .62, .17))):
            L.ong([a_, b_, c_], [.006, .02, .008], T.AO, .7, canh=7, muot=5)
        # dải và móc cài ở vai
        p = ca_sa(.86, .9) + V3(0, 0, .024)
        L.ong([p + V3(.028 * math.cos(g), .028 * math.sin(g), 0) for g in np.linspace(0, 2 * PI, 16)], .008, T.VIEN, .9, canh=6, muot=1)
        _vien(L, [p + V3(0, -.03, 0), p + V3(-.012, -.13, .006), p + V3(-.02, -.22, .008)], .008)
        # ba lớp vạt đắp trên lòng, võng chữ U, mỗi lớp thấp và rộng hơn lớp trên
        for rong, cao, sau, z0 in ((.3, .355, .055, .335), (.4, .3, .075, .35), (.5, .235, .09, .345)):
            def lop(u, v, rong=rong, cao=cao, sau=sau, z0=z0):
                q = 2 * u - 1
                y = cao - sau * (1 - q * q) - .055 * v + .012 * math.sin(u * 7 * PI) * v
                return V3(q * rong, y, z0 - .1 * q * q + .022 * math.sin(PI * v) + .012 * math.sin(u * 5 * PI))

            L.tam(lop, 23, 5, T.AO, .6, day=.012)
            L.ong([lop(u, 1) + V3(0, 0, .006) for u in np.linspace(0, 1, 24)], [.004, .01, .004], T.AO, .82, canh=6, muot=1)
        # bàn chân ngửa nhỏ trong lòng: gót dưới bàn tay, các ngón quay về bên trái người xem, lòng chân hướng ra trước
        _khuc(L, [(.15, .36, .372), (.055, .368, .398), (-.045, .368, .39)], (.028, .046, .036), (.018, .02, .013), da, .5, 14, ngang=(0, .75, .66))
        for i, t in enumerate((.028, .012, -.003, -.018, -.031)):
            L.hot((-.06 + .003 * i, .368 + .75 * t, .39 + .66 * t), .0125 - .0013 * i, da, .5)

    return ([_luoi(ve)] + _dau(da, {'mo': 1.24, 'tron': (1.03, 1.0, .86), 'mieng': .88}) + [_luoi(mu_thanh_hien)]
            + [_ban(da, (-.36, .41, .33), (-.7, .42, .57), (.3, .65, .7), .9, -1),           # tay phải đưa ngang gối, lòng ngửa, các ngón co lại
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
        tam, co = V3(0, 1.902, -.012), V3(1.12, 1.06, 1.1)          # đường ngôi giữa đỉnh đầu, theo đầu đã phóng
        L.ong([tam + (V3(0, 1.615 + .2245 * math.cos(g), -.008 + .2215 * math.sin(g)) - tam) * co for g in np.linspace(.93, -.5, 14)],
              [.0048, .0042, .002], (150, 120, 100, 1), .5, canh=5, muot=1)

    return [_luoi(ve)] + _dau(da, {'mo': 1.22, 'tron': (1.14, 1.06, .74), 'mieng': .8,
                                   'phong': (np.array((1.12, 1.06, 1.1), np.float32), (0, 1.902, -.012))}, so=(11000, 1000))


def mau(mod):
    global T
    T = mod
    return {'than_duc_ong': than_duc_ong, 'quan_hau_1': quan_hau_1, 'quan_hau_2': quan_hau_2,
            'quan_sau_1': quan_sau_1, 'quan_sau_2': quan_sau_2, 'quan_sau_3': quan_sau_3,
            'than_thanh_hien': than_thanh_hien, 'tieu_dong': tieu_dong}
