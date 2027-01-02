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
CA_SA = (190, 108, 36, 2)                 # cà sa thếp vàng nâu còn sáng
AO_VANG = (196, 116, 40, 2)               # áo vàng của tiểu đồng
DO_LY = (178, 30, 22, 0)                  # son đỏ đã xuống nước, ít bóng
DO_LY_SAM = (140, 24, 18, 0)
AO_YEM = (170, 96, 30, 2)
MONG = (168, 30, 24, 1)                   # móng tay sơn đỏ
DA_PHAI = (192, 148, 124, 0)
DA_BAC = (166, 132, 112, 0)                # chỗ sơn da bong, xỉn hơn              # nền da sơn đã phai xám ở ngực pho Đức Thánh Hiền
NET_DAM = {'may': (46, 30, 22, 0), 'may_day': 2.1, 'mi': 1.0, 'moi': (168, 34, 28, 1), 'moi_day': 1.35}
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


# ---------- thân quan: đắp liền khối ----------
def _ao_quan(phai, trai, mau, hoa=1, yem=True, vat_truoc=True):
    """Thân quan ngồi xếp bằng đắp thành một khối: tay áo rộng, lòng đùi, nếp vải nổi. Trả (khối, hàm vẽ viền và hoa văn vàng)."""
    N = _khoi_ao((-.70, -.01, -.34), (.70, 1.34, .54))
    ys = (.22, .5, .78, .98, 1.1, 1.19, 1.24)
    rx, rz = (.31, .27, .28, .33, .33, .24, .11), (.22, .2, .19, .18, .16, .13, .085)
    than = lambda no: _tru(N, ys, rx, rz, -.02, .1, 1.235, no)
    N.them((-.4, .1, -.3), (.4, 1.25, .24), than(0), mau, .02)
    N.cau((0, .165, .07), (.50, .15, .30), mau, .045)                                  # lòng đùi
    for s in (-1, 1):
        N.cau((s * .43, .16, .11), (.17, .13, .175), mau, .04)
        N.ong([(s * .47, .155, .15), (s * .22, .125, .30), (-s * .07, .115, .33)], [.102, .084, .056], mau, .016)
    N.ong([(0, 1.17, -.025), (0, 1.25, -.015)], .098, mau, .02)                        # cổ áo đứng
    for s, tay in ((-1, V3(*phai)), (1, V3(*trai))):
        vai, khuyu = V3(s * .27, 1.08, -.02), V3(s * .47, .60, .07)
        huong = tay - khuyu
        giua = khuyu + huong * .5 + V3(s * .02, -.025, .01)
        mieng = tay - cd.dv(tay - giua) * .03
        N.ong([(s * .17, 1.14, -.03), vai, (s * .42, .86, .0), khuyu], [.085, .11, .115, .11], mau, .022)
        N.ong([khuyu, giua, mieng], [.11, .088, .056], mau, .016)
        N.ong([(s * .22, .98, -.07), (s * .37, .74, -.03), (s * .40, .50, .02), (s * .34, .24, .05)], [.07, .10, .105, .09], mau, .03, det=.7)
        N.ong([(s * .46, .60, .08), (s * .515, .37, .11), (s * .49, .21, .17)], [.088, .082, .046], mau, .025, det=.72)
        # nếp tay áo: gờ và rãnh vắt ngang bắp tay, dồn ở khuỷu
        for a in ((s * .33, 1.02, s * .45, .86), (s * .36, .85, s * .54, .70), (s * .38, .70, s * .55, .52)):
            _nep_cong(N, *a, .035, .02, .012, .036, 10)
        _nep_cong(N, s * .50, .50, s * .46, .24, -s * .03, .022, .01, .036, 10)
    if vat_truoc:              # vạt áo trước buông từ đai xuống lòng đùi
        duong = []
        for y in np.linspace(.53, .06, 9):
            z = N.truoc(0, y)
            duong.append((0, float(y), (z if z is not None else .36) - .014))
        N.ong(duong, [float(r) for r in np.linspace(.078, .112, 9)], mau, .012, det=.24)
    else:                      # vạt áo rủ ngang lòng: ba nếp võng nối liền hai gối
        for y0, w in ((.31, .24), (.225, .33), (.14, .40)):
            _nep_cong(N, -w, y0, w, y0, .06, .024, .012, .042, 18)
    for s in (-1, 1):                                                                   # nếp xuôi từ gối vào giữa
        for x0, y0, x1, y1 in (() if vat_truoc else ((.52, .235, .09, .075), (.46, .305, .13, .17), (.50, .15, .17, .045))):
            _nep_cong(N, s * x0, y0, s * x1, y1, .035, .026, .008 if vat_truoc else .01, .04, 16)
    duong_vai = lambda x: .985 + .03 * np.cos(x * 22) - .06 * np.abs(x) - .045 * np.exp(-(x / .07) ** 2)
    if yem:                   # mảng vai thêu kim tuyến phủ cả vai và bắp tay, mép lượn
        N.son((-.62, .9, -.34), (.62, 1.255, .3), lambda x, y, z: np.maximum(duong_vai(x) - y, y - 1.232) + 0 * (x + z), AO_YEM)
    N.khoet((-.72, -.05, -.4), (.72, .012, .6), lambda x, y, z: y - .012 + 0 * (x + z), .006)
    mat_ = {}

    def mat(x, y, l=.006):
        z = N.truoc(x, y)
        return None if z is None else V3(x, y, z + l)

    def ve(L):
        net = lambda ds, r, w=.86, canh=5: len(ds) > 1 and L.ong(ds, r, T.VIEN, w, canh=canh, muot=1)
        doan = lambda pts: [q for q in (mat(x, y) for x, y in pts) if q is not None]
        if yem:
            net(doan([(x, float(duong_vai(x))) for x in np.linspace(-.5, .5, 60)]), .0085)
            for x in (-.34, -.2, .2, .34):                          # hoa văn trên mảng vai
                net(doan([(x + .03 * math.cos(g) * (1 - g / 9), 1.07 + .03 * math.sin(g) * (1 - g / 9)) for g in np.linspace(0, 5.2, 12)]), .0042, .84, 4)
        for s, tay in ((-1, V3(*phai)), (1, V3(*trai))):          # viền miệng tay áo: ôm sát cổ tay
            khuyu = V3(s * .47, .60, .07)
            giua = khuyu + (tay - khuyu) * .5 + V3(s * .02, -.025, .01)
            d = cd.dv(tay - giua)
            mieng = tay - d * .03
            a = cd.dv(np.cross(d, (0, 1, 0)))
            b = np.cross(d, a)
            net([mieng + (a * math.cos(q) + b * math.sin(q)) * .057 for q in np.linspace(0, 2 * PI, 22)], .0085)
            net([mieng - d * .035 + (a * math.cos(q) + b * math.sin(q)) * .063 for q in np.linspace(0, 2 * PI, 22)], .004, .8)
        net(doan([(x, .062 + .012 * math.cos(x * 22)) for x in np.linspace(-.5, .5, 46)]), .007)                # gấu áo
        if not vat_truoc:
            for y0, w in ((.31, .22), (.225, .30)):
                net(doan([(x, y0 - .06 * math.sin(PI * (x + w) / (2 * w))) for x in np.linspace(-w, w, 20)]), .0062)
        if vat_truoc:
            for s in (-1, 1):
                net(doan([(s * x, y) for x, y in ((.062, .50), (.072, .36), (.088, .22), (.105, .07))]), .006)

        def xoan(x, y, r, chieu, goc):                              # một cụm mây thêu
            net(doan([(x + math.cos(goc + chieu * t * 4.6) * r * (1 - .72 * t), y + math.sin(goc + chieu * t * 4.6) * r * (1 - .72 * t))
                      for t in np.linspace(0, 1, 10)]), .0046 if L.gan else .007, .84, 4)
            net(doan([(x + r * math.cos(goc) * t, y + r * math.sin(goc) * t - .012 * math.sin(PI * (t - 1))) for t in (1.0, 1.35, 1.75)]), .0038, .84, 4)

        if hoa:
            for s in (-1, 1):
                for x, y, r, g in ((.22, .22, .045, .4), (.36, .14, .038, 2.6), (.19, .105, .03, 4.0), (.43, .24, .033, 1.4),
                                   (.40, .93, .034, 1.0), (.47, .70, .036, 3.4), (.50, .40, .036, 2.0)):
                    if L.gan or y < .5:
                        xoan(s * x, y, r, s, g if s > 0 else PI - g)

    return N, ve


# ---------- mũ, râu ----------
def _mu_tru(L, cao, mau, hoa, rong=.222, y0=1.672, dinh=True, loe=0.0):
    """Mũ đỏ thân cứng, đỉnh bằng, viền vàng trên dưới, hoa vàng mặt trước."""
    rz = rong * 1.12
    sz = rz / rong
    L.tien([(rong, y0), (rong * (.99 + loe * .4), y0 + cao * .5), (rong * (.95 + loe), y0 + cao), (rong * (.9 + loe), y0 + cao + .016), (0, y0 + cao + .022)],
           (0, 0, -.012), mau, .6, seg=44, sz=sz)
    for y, k in ((y0 + .008, 1.015), (y0 + cao, .965 + loe)):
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
    _mu_tru(L, .185, DO, ((0, .052), (-.68, .044), (.68, .044)), rong=.216, y0=1.678, loe=.1)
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
    """Ria mảnh sát mặt và chòm râu đen ở cằm của quan hầu."""
    for s in (-1, 1):
        L.ong([(s * .006, 1.357, .228), (s * .048, 1.346, .222), (s * .082, 1.31, .202), (s * .096, 1.24, .196)], [.0048, .0052, .0018], DEN_RAU, canh=5, muot=4)
    for x in (-.022, -.008, .008, .022):
        L.ong([(x * .8, 1.268, .216), (x * 1.3, 1.17, .232), (x * .5, 1.04 + abs(x) * 2, .222)], [.0075, .0062, .0015], DEN_RAU, canh=5, muot=4)


def _luoi(fn):
    return (cd.Luoi(fn), True, False)


def _dau(da, mat, so=(13000, 1500), toc=True):
    m = dict({'mo': 1.28, 'mi': .7, 'cong': 1.04, 'mieng': .9, 'tron': (1.0, 1.0, .9)}, **mat)
    m.setdefault('phong', PHONG_NGUOI)
    return cd._mat_nga(da, so, toc=toc, mat=m)


# ---------- ban Đức Ông ----------
def than_duc_ong():
    N, vien = _ao_quan((-.35, .425, .30), (.35, .425, .30), DO_LY, vat_truoc=False)

    def ve(L):
        vien(L)
        _bo_tu(L)
        _dai_lung(L)

    da = (238, 180, 146, 1)          # mặt ấm hồng
    da_tay = (222, 168, 136, 1)      # tay cùng tông mặt (mặt được nướng sẫm hơn một chút)
    return ([(N, 20000, 3400), _luoi(ve)] + _dau(da, {'may': (238, 234, 222, 1), 'may_day': 1.7, 'mo': 1.3, 'cuoi': .013, 'mieng': 1.0, 'ma': .012, 'tron': (1.1, 1.0, 1.0)}) + [_luoi(mu_duc_ong), _luoi(rau_bac)]
            + [_ban(da_tay, (-.35, .425, .30), (.06, -.55, .84), (0, -.84, -.55), .42, -1, 1.75, beo=1.4),   # hai tay úp trên hai gối, ngón buông xuôi
               _ban(da_tay, (.35, .425, .30), (-.22, -.5, .84), (0, -.86, -.5), .36, 1, 1.75, beo=1.4)])


def _ban(da, goc, huong, phap, co, ben, k=1.55, mong=None, om=None, beo=1.0):
    return cd.tay_luoi(goc, huong, phap, co=co, ben=ben, k=k, mau=da, w=.5, mong=mong, om=om, beo=beo)


ONG_A, ONG_B = (-.24, .66, .40), (.26, .88, .39)          # ống sắc đỏ quan hầu bưng chếch ngang ngực


def _quan(cam):
    """Quan hầu ngồi lui sau; cam: hai tay cầm ống sắc đỏ chếch ngang ngực, không thì hai tay đặt trên đùi."""
    a, b = V3(*ONG_A), V3(*ONG_B)
    d = cd.dv(b - a)
    h = cd.dv(V3(-d[1], d[0], 0))          # ngón vắt ngang qua ống từ dưới lên
    phap = V3(0, 0, -1)
    k, om = 1.35, .037

    def cam_o(t):                            # cổ tay sao cho ngón vòng đúng quanh ống tại điểm t
        tam = a + (b - a) * t
        return tuple(tam - h * .075 * k - phap * om * k)

    phai, trai = (cam_o(.22), cam_o(.74)) if cam else ((-.24, .43, .35), (.24, .43, .35))
    N, vien = _ao_quan(phai, trai, DO_LY, vat_truoc=True)

    def ve(L):
        vien(L)
        _dai_lung(L)
        _bo_tu(L)
        if cam:
            L.ong([a, (a + b) / 2, b], .036, DO, .6, canh=12)
            for p in (a, b):
                L.ong([p - d * .025, p + d * .025], .044, T.VIEN, .88, canh=12)

    da = (232, 184, 150, 1)
    if cam:
        tay = [_ban(da, phai, tuple(h), tuple(phap), 0, -1, k, om=om), _ban(da, trai, tuple(h), tuple(phap), 0, 1, k, om=om)]
    else:
        tay = [_ban(da, phai, (.1, -.2, 1), (0, -1, -.1), .24, -1, 1.4), _ban(da, trai, (-.1, -.2, 1), (0, -1, -.1), .24, 1, 1.4)]
    rieng = ({'ma': .006, 'cuoi': .006, 'tron': (1.02, 1.06, .86), 'mieng': .82, 'mo': 1.2, 'cong': 1.16, 'phong': (np.array((1.13, 1.09, 1.14), np.float32), PHONG_NGUOI[1])} if cam else
             {'ma': .006, 'cuoi': .006, 'tron': (.96, .9, .98), 'mieng': .94, 'mo': 1.34, 'cong': .9, 'phong': (np.array((1.03, 1.18, 1.1), np.float32), PHONG_NGUOI[1])})
    return [(N, 13000, 2400), _luoi(ve)] + _dau(da, rieng, so=(11000, 1100)) + [_luoi(mu_quan), _luoi(rau_den)] + tay


def _mu_mien(L, mau=MU_XANH):
    """Mũ đỉnh phẳng viền vàng, trên có diềm vàng dựng đứng."""
    _mu_tru(L, .16, mau, ((0, .05), (-.8, .03), (.8, .03)), dinh=False)
    L.tien([(.17, 0), (.2, .05), (.235, .075), (.235, .095), (0, .1)], (0, 1.845, -.012), DO, .6, seg=32, sz=.7)
    for g in np.linspace(-1.15, 1.15, 9):
        x, z = math.sin(g) * .232, math.cos(g) * .162 - .012
        L.ong([(x, 1.935, z), (x * 1.03, 1.975, z * 1.02), (x * 1.04, 2.01, z * 1.03)], [.012, .014, .004], T.VIEN, .92, canh=6, muot=2)


def _mu_mien_do(L):
    _mu_mien(L, DO)


def _mu_cao(L):
    """Mũ cao thắt eo, chỏm tròn, chạm vàng mặt trước."""
    L.tien([(.214, 1.672), (.2, 1.76), (.17, 1.86), (.182, 1.94), (.15, 1.985), (0, 2.0)], (0, 0, -.012), DO, .6, seg=36, sz=1.08)
    for y, r in ((1.68, .216), (1.79, .195), (1.93, .182)):
        L.vong((0, y, -.012), r, r * 1.08, .011, T.VIEN, .9, n=36)
    for x, y, r in ((0, 1.86, .052), (-.09, 1.84, .03), (.09, 1.84, .03), (0, 1.975, .03)):
        cd.canh_hoa(L, (x, y, math.sqrt(max(.0, .18 ** 2 - x * x)) * 1.08 - .012), (x * 2, .05, 1), r, cd.DO_MU)


def _quan_sau(mu, rau, kieu, mat, da):
    """Quan ngồi hàng sau (chưa rõ tên): vóc như quan hầu, ít mặt lưới vì đứng xa."""
    k, om = 1.3, .04
    if kieu:              # hai tay cầm thẻ đỏ dựng trước ngực, ngón ôm quanh thẻ
        h1, h2, phap = cd.dv(V3(1, .12, 0)), cd.dv(V3(-1, .12, 0)), V3(0, 0, -1)
        phai = tuple(V3(0, .66, .45) - h1 * .075 * k - phap * om * k)
        trai = tuple(V3(0, .77, .45) - h2 * .075 * k - phap * om * k)
    else:
        phai, trai = (-.2, .43, .36), (.2, .43, .36)
    N, vien = _ao_quan(phai, trai, DO_LY_SAM if kieu else DO_LY, hoa=0 if kieu else 1)

    def ve(L):
        vien(L)
        _dai_lung(L)
        if kieu:
            L.ong([(0, .58, .45), (0, .8, .45), (0, 1.0, .43)], [.034, .038, .042], DO, .6, canh=10)
            L.ong([(0, .97, .44), (0, 1.03, .43)], .05, T.VIEN, .88, canh=10)
        else:
            _bo_tu(L)

    if kieu:
        tay = [_ban(da, phai, tuple(h1), tuple(phap), 0, 1, k, om=om), _ban(da, trai, tuple(h2), tuple(phap), 0, -1, k, om=om)]
    else:
        tay = [_ban(da, phai, (.15, -.2, 1), (0, -1, -.1), .24, -1, 1.35), _ban(da, trai, (-.15, -.2, 1), (0, -1, -.1), .24, 1, 1.35)]
    it = lambda q: (q[0], False, False)                  # ít mặt lưới; riêng mắt môi của đầu giữ nét đủ
    return [(N, 6500, 1700), it(_luoi(ve))] + _dau(da, mat, so=(6000, 700)) + [it(_luoi(mu))] + ([it(_luoi(rau))] if rau else []) + [it(q) for q in tay]


def quan_sau_1():
    return _quan_sau(_mu_mien, rau_den, True, {'tron': (.9, 1.04, .9), 'mieng': .84, 'cong': 1.15, 'mo': 1.2}, (218, 164, 128, 0))


def quan_sau_2():
    return _quan_sau(_mu_mien_do, rau_den, False, {'tron': (1.14, .94, .98), 'mieng': .96, 'mo': 1.34, 'cong': .92}, (220, 170, 138, 0))


def quan_sau_3():
    return _quan_sau(_mu_cao, None, False, {'tron': (.92, 1.1, .8), 'mieng': .78, 'mo': 1.26, 'cuoi': .008}, (216, 168, 138, 0))


def quan_hau_1():
    return _quan(False)


def quan_hau_2():
    return _quan(True)


# ---------- ban Đức Thánh Hiền ----------
def _khoi_ao(lo, hi, o=.006):
    """Khối đắp liền (như tượng gỗ): vải, thân, chân là một mặt, nếp đắp và khắc thẳng lên đó."""
    N = T.Nan(lo, hi, o)
    N.nuong = True
    N.min_ = 1.0
    N.che_ao = .3
    N.kim = .7
    return N


def _tru(N, ys, rx, rz, z0, y0, y1, no=0.0):
    """Trường khoảng cách của một thân tiết diện bầu dục đổi theo cao."""
    def ham(x, y, z):
        a, b = np.interp(y, ys, rx), np.interp(y, ys, rz)
        d = (np.sqrt((x / a) ** 2 + ((z - z0) / b) ** 2) - 1) * np.minimum(a, b) - no
        return np.maximum(d, np.maximum(y0 - y, y - y1) + 0 * d)

    return ham


def _nep_cong(N, x0, y0, x1, y1, vong, rong=.03, cao=.012, ranh=.052, n=12):
    """Một nếp vải cong liền thân: gờ nổi, kề trên là rãnh trũng."""
    d = [(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - vong * math.sin(PI * t)) for t in np.linspace(0, 1, n)]
    go = N.dan(d, 0.0, 6)
    khe = N.dan([(x, y + ranh) for x, y in d], 0.0, 6)
    N.nep(go, rong, -cao)
    N.nep(khe, rong * .75, cao * .75)


def _than_thanh_hien_ao(da):
    N = _khoi_ao((-.70, -.01, -.34), (.70, 1.38, .52))
    N.nep_co = []
    ys = (.22, .5, .78, .98, 1.1, 1.19, 1.24)
    rx, rz = (.31, .27, .28, .33, .33, .24, .11), (.22, .2, .19, .18, .16, .13, .085)
    than = lambda no: _tru(N, ys, rx, rz, -.02, .1, 1.235, no)
    N.them((-.4, .1, -.3), (.4, 1.25, .24), than(0), DO, .02)
    # lòng đùi: một khối tròn đầy, hai đầu gối và hai ống chân xếp chéo
    N.cau((0, .17, .06), (.50, .155, .29), CA_SA, .045)
    N.cau((0, .075, .05), (.47, .085, .27), CA_SA, .05)                  # đáy lòng đùi liền một khối, không hở
    for s in (-1, 1):
        N.cau((s * .43, .165, .10), (.17, .135, .175), CA_SA, .04)
        N.ong([(s * .47, .16, .14), (s * .22, .13, .29), (-s * .08, .12, .31)], [.105, .088, .06], CA_SA, .018)
    # ống chân phải vắt lên đùi trái, đỡ bàn chân ngửa
    N.ong([(.45, .19, .11), (.33, .25, .19), (.19, .268, .215)], [.1, .078, .06], CA_SA, .03)
    # ngực trần dưới cổ chữ V, cổ
    N.son((-.15, .74, 0), (.15, 1.3, .3), lambda x, y, z: np.maximum(np.abs(x) - .128 * np.clip((y - .76) / .44, 0, 1), .02 - z + 0 * (x + y)), DA_PHAI)
    for x0, y0, r_ in ((-.035, 1.06, .030), (.028, .98, .022), (-.012, .90, .026), (.045, 1.12, .018), (-.052, 1.15, .014)):     # mảng sơn phai
        N.son((x0 - r_, y0 - r_ * 1.5, 0), (x0 + r_, y0 + r_ * 1.5, .3), lambda x, y, z, x0=x0, y0=y0, r_=r_: ((x - x0) / r_) ** 2 + ((y - y0) / (r_ * 1.5)) ** 2 - 1 + .5 * np.sin(x * 190 + y * 130) * np.sin(y * 170) + 0 * z, DA_BAC)
    N.ong([(0, 1.15, -.025), (0, 1.36, -.005)], .085, da, .018)
    for s in (-1, 1):
        N.nep(N.dan([(s * .10, 1.205), (s * .05, 1.178), (s * .008, 1.172)], 0.0, 8), .011, .005)     # xương đòn
        co = N.dan([(s * (.128 * (y - .76) / .44 + .012), y) for y in (1.225, 1.12, 1.0, .88, .775)], -.004, 8)
        N.ong(co, .014, DO_SAM, .008)
        N.nep_co.append(co)
    # cà sa: lớp vải bao ngoài từ vai trái pho vắt chéo xuống sườn phải, mép trên cuộn
    xt, yt = (-.36, -.24, -.1, .02, .12, .21, .3), (.34, .43, .60, .80, 1.02, 1.18, 1.24)
    nen = than(.022)
    N.them((-.4, .14, -.32), (.4, 1.25, .26), lambda x, y, z: np.maximum(nen(x, y, z), np.maximum(y - np.interp(x, xt, yt), .14 - y)), CA_SA, .006)
    for s, mau, tay in ((-1, DO, (-.43, .33, .22)), (1, CA_SA, (.37, .345, .18))):
        vai, khuyu, giua = (s * .27, 1.08, -.02), (s * .47, .60, .07), (s * .47, .43, .17)
        N.ong([(s * .17, 1.14, -.03), vai, (s * .42, .86, .0), khuyu], [.085, .11, .115, .11], mau, .025)
        N.ong([khuyu, giua, tay], [.11, .086, .053], mau, .018)
        N.ong([(s * .46, .60, .08), (s * .515, .37, .11), (s * .49, .21, .16)], [.085, .078, .045], mau, .03, det=.75)   # ống tay rủ
    # cà sa phủ vai và bắp tay bên trái pho
    N.ong([(.11, 1.205, -.02), (.28, 1.14, -.01), (.43, .89, .015), (.485, .64, .08)], [.07, .115, .127, .118], CA_SA, .022)
    mep = N.dan([(x, float(np.interp(x, xt, yt))) for x in np.linspace(-.31, .2, 11)], -.006, 6)
    N.ong(mep, .016, CA_SA, .01)
    N.mep = mep
    for a in ((-.27, .31, .19, .86, .09), (-.12, .29, .27, .68, .06), (-.31, .40, .13, 1.0, .11)):
        _nep_cong(N, *a)
    _nep_cong(N, .33, 1.08, .50, .70, -.035, rong=.024, cao=.01, ranh=.042)
    for y0, w in ((.28, .22), (.17, .30)):                              # nếp chữ U giữa lòng
        _nep_cong(N, -w, y0, w, y0, .05, rong=.024, cao=.01, ranh=.04, n=16)
    for s in (-1, 1):                                                   # nếp xuôi từ gối vào giữa
        for x0, y0, x1, y1 in ((.53, .22, .22, .075), (.47, .30, .26, .17)):
            _nep_cong(N, s * x0, y0, s * x1, y1, .03, rong=.024, cao=.01, ranh=.04)
    _nep_cong(N, -.29, 1.0, -.22, .52, .04, rong=.022, cao=.009, ranh=.038)          # nếp áo đỏ bên sườn phải
    N.ong([(.128, .288, .258), (.185, .298, .25), (.262, .29, .222)], [.017, .038, .052], CA_SA, .012)   # nếp áo phủ gót
    N.khoet((-.72, -.05, -.4), (.72, .012, .6), lambda x, y, z: y - .012 + 0 * (x + z), .006)          # đáy phẳng ngồi trên bệ
    return N


def _ban_chan(L, da, tai=(.035, .312, .245)):
    """Bàn chân ngửa trong lòng: gót vùi trong áo, năm ngón quay về bên trái người xem, lòng chân hướng lên ra trước."""
    o, U, Np, W = V3(*tai), V3(1, 0, 0), V3(0, .84, .543), V3(0, .543, -.84)
    P = lambda u, n, w: o + U * u + Np * n + W * w
    canh = 18 if L.gan else 8
    lat = ((.125, .002, .030, .028), (.085, .0, .040, .030), (.035, -.004, .040, .024), (-.015, .0, .050, .024), (-.055, .002, .055, .022), (-.072, .003, .046, .016))
    cd._khoi(L, [(P(u, n, 0), r, d) for u, n, r, d in lat], W, da, .5, canh, kin=True)
    for dw, r, dai_ in ((.036, .0152, .040), (.012, .0108, .040), (-.009, .0100, .035), (-.028, .0094, .029), (-.046, .0088, .022)):
        d = (P(-.062, .004, dw * .94), P(-.07 - dai_ * .55, .007, dw), P(-.07 - dai_, .008, dw * 1.03))
        cd._khoi(L, [(q, k, k) for q, k in zip(d, (r * 1.04, r * .92, r * .9))], W, da, .5, 12 if L.gan else 6, kin=True)


def than_thanh_hien():
    da = (224, 180, 152, 0)          # mặt trắng hồng, trẻ, không râu; sơn lì để đèn không làm bạc mặt

    ao = _than_thanh_hien_ao(da)

    def moc(L):                      # nẹp cổ, mép cà sa, móc và dải cài ở vai
        if not L.gan:                # bản nhẹ: tam giác to làm màu đỏ loang vào ngực, phủ một mảng da cắt đúng theo cổ áo
            hang = []
            for y in np.linspace(.785, 1.225, 12):
                w = .128 * min(1.0, max(0.0, (y - .76) / .44)) + .004
                d = []
                for x in np.linspace(-w, w, 9):
                    z = ao.truoc(x, y)
                    d.append((x, y, (z if z is not None else mat_truoc(x, y)) + .009))
                hang.append(d)
            v = np.array(hang, np.float32).reshape(-1, 3)
            t = [q for i in range(11) for j in range(8) for a in (i * 9 + j,) for q in ((a, a + 1, a + 10), (a, a + 10, a + 9))]
            L.them(v, np.tile((0, .1, 1.0), (len(v), 1)), np.array(t), DA_PHAI)
        for co in ao.nep_co:
            L.ong([V3(x, y, z + .012) for x, y, z in co], .013, DO_SAM, .6, canh=8, muot=1)
        L.ong([V3(x, y + .006, z + .014) for x, y, z in ao.mep], .0105, T.VIEN, .84, canh=8, muot=1)
        L.ong([V3(x, y, mat_truoc(x, y, .006)) for x, y in ((-.062, 1.232), (-.03, 1.214), (0, 1.209), (.03, 1.214), (.062, 1.232))], .0035, (196, 150, 128, 1), .5, canh=5, muot=4)
        p = V3(.215, 1.08, mat_truoc(.215, 1.08, .075))
        L.ong([p + V3(.028 * math.cos(g), .028 * math.sin(g), 0) for g in np.linspace(0, 2 * PI, 16)], .008, T.VIEN, .9, canh=6, muot=1)
        _vien(L, [p + V3(0, -.03, 0), p + V3(-.012, -.13, .008), p + V3(-.02, -.21, .006)], .008)

    return ([(ao, 22000, 3600), _luoi(moc), _luoi(lambda L: _ban_chan(L, da))] + _dau(da, {**NET_DAM, 'mo': 1.3, 'tron': (1.06, 1.0, .86), 'mieng': .9, 'cuoi': .009, 'ma': .007}) + [_luoi(mu_thanh_hien)]
            + [_ban(da, (-.43, .33, .22), (-.25, .05, .97), (.25, .95, .2), .9, -1, mong=MONG),     # tay phải đặt cạnh gối, lòng ngửa, các ngón co lại
               _ban(da, (.37, .345, .18), (-.5, -.22, .84), (0, -1, -.25), .34, 1, mong=MONG)])   # tay trái úp trên gối, ngón cong nhẹ


def _tieu_dong_ao(da):
    N = _khoi_ao((-.38, -.01, -.24), (.38, 1.33, .30), .0055)
    trang = (226, 216, 196, 1)
    for s in (-1, 1):
        N.ong([(s * .082, .32, -.01), (s * .09, .11, .02)], [.062, .046], AO_VANG, .01)        # ống quần
        N.ong([(s * .09, .12, .02), (s * .092, .065, .035)], [.046, .043], trang, .004)     # tất
        N.cau((s * .096, .034, .072), (.055, .037, .108), DO, .006)                         # hài đỏ
        N.cau((s * .096, .052, .165), (.026, .024, .03), DO, .012)
    ys = (.17, .3, .55, .8, .98, 1.12, 1.22, 1.27)
    rx, rz = (.235, .208, .168, .148, .188, .205, .135, .095), (.178, .157, .126, .114, .126, .124, .1, .085)
    N.them((-.26, .15, -.22), (.26, 1.3, .2), _tru(N, ys, rx, rz, -.01, .17, 1.27), AO_VANG, .01)
    for x in (-.16, -.08, .0, .08, .16):                                                     # nếp dọc thân áo
        d = [(x * .7, .64), (x * .95, .42), (x * 1.25, .19)]
        N.nep(N.dan(d, 0.0, 8), .018, .009)
        N.nep(N.dan([(a + .038, b) for a, b in d], 0.0, 8), .022, -.006)
    lung = N.dan([(x, .80) for x in np.linspace(-.135, .135, 9)], 0.0, 4)
    N.dai(lung, .022, -.01)
    N.son_ong(lung, .026, DO_SAM)
    for s in (-1, 1):
        N.ong([(s * .14, 1.13, -.02), (s * .235, 1.0, -.01), (s * .272, .85, .04), (s * .17, .765, .13), (s * .05, .775, .17)],
              [.07, .08, .087, .074, .05], AO_VANG, .014)
        N.ong([(s * .21, .80, .085), (s * .175, .62, .12), (s * .15, .50, .115)], [.066, .05, .024], AO_VANG, .018, det=.65)
        N.nep(N.dan([(s * .25, .96), (s * .2, .85), (s * .09, .80)], 0.0, 8), .012, .008)
    # khăn đỏ phủ trên hai tay chắp, buông xuống gối
    N.cau((0, .745, .19), (.082, .03, .062), DO, .005)
    N.ong([(0, .74, .212), (0, .63, .204), (0, .50, .188), (0, .39, .17)], [.082, .088, .062, .012], DO, .004, det=.22)
    for x in (-.028, .026):
        N.nep(N.dan([(x * .5, .76), (x, .6), (x * 1.5, .43)], 0.0, 8), .01, .008)
    N.son_ong(N.dan([(x, .50 - .1 * (1 - abs(x) / .06)) for x in np.linspace(-.055, .055, 9)], 0.0, 4), .014, T.VIEN)
    # cổ áo mây đỏ nằm phẳng trên vai, nẹp vàng; cổ da lộ một đoạn ngắn
    vien_co = lambda x, z: 1.085 - .045 * np.abs(np.cos(x * 20))
    N.son((-.3, .99, -.24), (.3, 1.28, .24), lambda x, y, z: vien_co(x, z) - y + 0 * (x + z), DO)
    N.ong([(0, 1.22, -.012), (0, 1.33, -.008)], .052, da, .012)
    return N


DAU_TIEU, TAM_TIEU = (.97, .9, .95), 3.26          # đầu tiểu đồng thu nhỏ quanh một điểm cao, cằm nằm trên cổ áo


def tieu_dong():
    """Chú tiểu đứng hầu: tóc xanh đen rẽ ngôi, đứng trên hai chân đi hài đỏ, áo vàng xoè cổ đỏ, khăn đỏ phủ hai tay chắp."""
    da = (224, 182, 150, 0)

    def toc(L):                  # đường ngôi giữa đỉnh đầu, theo đầu đã phóng
        tam, co = V3(0, TAM_TIEU, -.012), V3(*DAU_TIEU)
        L.ong([tam + (V3(0, 1.615 + .2245 * math.cos(g), -.008 + .2215 * math.sin(g)) - tam) * co for g in np.linspace(.93, -.5, 14)],
              [.0048, .0042, .002], (150, 120, 100, 1), .5, canh=5, muot=1)

    cao = (np.array((1.0, 1.2, 1.0), np.float32), (0, 0, 0))          # thân kéo cao cho đầu bằng chừng một phần tư rưỡi người
    tay = [_ban(da, (s * .1, .825, .17), (-s * .8, -.22, .55), (0, -1, -.25), .85, s, k=1.3, beo=1.15) for s in (-1, 1)]
    ao = _tieu_dong_ao(da)

    def nep_co(L):               # mép cổ áo mây: nẹp vàng nổi lượn trước ngực, theo mặt áo
        d = []
        for x in np.linspace(-.235, .235, 61):
            y = 1.085 - .045 * abs(math.cos(x * 20))
            z = ao.truoc(x, y)
            if z is not None:
                d.append(V3(x, y, z + .006))
        L.ong(d, .0105, T.VIEN, .85, canh=6, muot=1)
    nc = _luoi(nep_co)
    return ([(ao, 12000, 2200, cao), _luoi(toc), (nc[0], nc[1], nc[2], cao)] + [(q[0], q[1], q[2], cao) for q in tay]
            + _dau(da, {**NET_DAM, 'may_day': 1.7, 'mo': 1.22, 'tron': (1.14, 1.06, .74), 'mieng': .82,
                        'phong': (np.array(DAU_TIEU, np.float32), (0, TAM_TIEU, -.012))}, so=(11000, 1000)))


def mau(mod):
    global T
    T = mod
    T.NEN_VANG.update({CA_SA: .64, AO_VANG: .6, AO_YEM: .52})
    return {'than_duc_ong': than_duc_ong, 'quan_hau_1': quan_hau_1, 'quan_hau_2': quan_hau_2,
            'quan_sau_1': quan_sau_1, 'quan_sau_2': quan_sau_2, 'quan_sau_3': quan_sau_3,
            'than_thanh_hien': than_thanh_hien, 'tieu_dong': tieu_dong}
