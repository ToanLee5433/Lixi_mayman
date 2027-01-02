# Đồ ở toà Thiêu Hương, theo ảnh 360 MobiFone chụp tại chùa Keo: khánh đồng và chuông đồng treo, khám mái đỏ hai tầng,
# án gỗ đen, thuyền rồng có mui (biển "THUYỀN RỒNG" thêm trong cảnh), hai thuyền nhỏ, khay đầu rối, kiệu đòn có mui.
# Hoa văn trên đồng, chữ đúc trên chuông và nét mặt từng đầu rối không đọc được trên ảnh: chỉ dựng dáng, không dựng chữ.
# Đơn vị mét, gốc ở giữa sàn (chuông, khánh: gốc ở móc treo), mặt trước nhìn về +z.
import math
import numpy as np
from nen import *
from nen import giam
from long_dinh import lua, xoan, day_la

DONG_CU = (78, 70, 56, 1)
DONG_GO = (106, 96, 74, 1)
DO_KHAM = (138, 36, 24, 1)
DO_NAU = (112, 44, 30, 1)
GO_DEN = (58, 40, 32, 1)
GO_NAU = (96, 58, 40, 0)
THEP = (214, 156, 54, 4)
THEP_CU = (160, 112, 42, 4)
DO_TUOI = (176, 30, 20, 1)
DA_ROI = (226, 196, 166, 1)


def loft(L, ham, nu, nv, mau, ra_ngoai=None):
    """Mặt cong một lớp: ham(u, v) -> điểm; pháp tuyến lấy từ lưới, hướng ra xa điểm ra_ngoai(u, v)."""
    u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv)
    P = np.array([[ham(a, b) for a in u] for b in v], float)
    n = dv(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
    if ra_ngoai is not None:
        O = np.array([[ra_ngoai(a, b) for a in u] for b in v], float)
        if ((P - O) * n).sum() < 0:
            n = -n
    t = [q for j in range(nv - 1) for i in range(nu - 1) for q in
         ((j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1), (j * nu + i, (j + 1) * nu + i + 1, (j + 1) * nu + i))]
    L.them(P.reshape(-1, 3), n.reshape(-1, 3), t, mau)


def xich(L, x, y0, y1, mau=DONG_CU):
    """Dây xích treo: mắt xích xen hai chiều."""
    so = max(2, int(abs(y1 - y0) / .045))
    for i in range(so):
        y = y0 + (y1 - y0) * (i + .5) / so
        h = abs(y1 - y0) / so * .68
        d = (.016, 0) if i % 2 else (0, .016)
        ds = [(x + math.cos(a) * d[0], y + math.sin(a) * h, math.cos(a) * d[1]) for a in np.linspace(0, 2 * PI, L.so(9, 6))]
        L.ong(ds, [.005] * len(ds), mau, canh=4, muot=1)


def chuong_treo(L):
    # quai rồng hai đầu, treo bằng một đoạn xích
    xich(L, 0, -.02, -.20)
    for s in (-1, 1):
        L.ong([(0, -.23, 0), (s * .055, -.215, 0), (s * .10, -.255, 0), (s * .095, -.31, 0), (s * .06, -.335, 0)], [.020, .022, .026, .022, .018], DONG_CU, canh=8, muot=3)
        L.cau((s * .105, -.255, 0), (.040, .034, .030), DONG_CU, seg=10)
        for k in range(3):
            lua(L, (s * (.09 - k * .025), -.235 + k * .004, 0), (s * (.7 - k * .3), 1.0, 0), .055, DONG_CU, .009)
    L.cau((0, -.215, 0), .03, DONG_CU, seg=10)
    # thân chuông: vai tròn, hơi loe dần xuống miệng, gờ miệng dày
    L.xoay([(.001, -.315), (.07, -.325), (.14, -.355), (.175, -.40), (.188, -.47), (.196, -.70), (.205, -.90), (.225, -.96),
            (.262, -1.005), (.268, -1.035), (.240, -1.04), (.200, -1.00), (.175, -.90), (.001, -.86)], (0, 0, 0), DONG_CU, seg=36)
    for y, r in ((-.43, .187), (-.475, .191), (-.66, .197), (-.71, .199), (-.88, .207), (-.93, .217)):
        L.vong((0, y, 0), r, r, .0065, DONG_GO, n=L.so(36, 18), canh=4)
    for k in range(4):                                  # gân dọc chia ô và núm đánh
        a = PI / 4 + k * PI / 2
        d = np.array((math.sin(a), 0, math.cos(a)))
        for lech in (-.055, .055):
            e = np.array((math.sin(a + lech * 3), 0, math.cos(a + lech * 3)))
            L.ong([tuple(e * r + (0, y, 0)) for y, r in ((-.43, .188), (-.66, .198), (-.88, .208))], [.005] * 3, DONG_GO, canh=4, muot=1)
        a2 = k * PI / 2
        d = np.array((math.sin(a2), 0, math.cos(a2)))
        R = quay(0, a2, 0)
        L.cau(tuple(d * .212 + (0, -.795, 0)), (.046, .046, .016), DONG_GO, goc=R, seg=14)
        L.cau(tuple(d * .225 + (0, -.795, 0)), (.022, .022, .012), DONG_CU, goc=R, seg=10)


def khanh(L):
    W = .47
    def tren(x):                              # giữa đỉnh nhô lên móc treo, hai vai xuôi xuống
        a = min(1.0, abs(x) / W)
        return -.22 - .22 * a ** 1.35 - .022 * math.sin(a * PI * 2) ** 2 + .05 * math.exp(-((a - .97) / .06) ** 2)

    def duoi(x):                              # đáy cong tròn
        a = min(1.0, abs(x) / W)
        return -.74 + .30 * a ** 2.0 + .008 * abs(math.sin(x / W * PI * 5))

    def tam_(u, v):
        x = -W + 2 * W * u
        return (x, duoi(x) + max(.004, tren(x) - duoi(x)) * v, 0)

    day_ = .036
    for z in (-1, 1):
        L.tam(lambda u, v, z=z: (tam_(u, v)[0], tam_(u, v)[1], z * day_ / 2), L.so(40, 14), L.so(6, 3), DONG_CU, day=.004, ra=(0, 0, z))
    for v in (0, 1):                                        # thành trên, thành dưới
        L.tam(lambda u, w, v=v: (tam_(u, v)[0], tam_(u, v)[1], (w - .5) * day_), L.so(40, 14), 2, DONG_CU, day=.004, ra=(0, 2 * v - 1, 0))
    n = L.so(41, 13)
    for v in (0, 1):
        L.ong([tam_(i / (n - 1), v) for i in range(n)], [.018] * n, DONG_GO, canh=L.so(6, 4), muot=1)
    for s in (-1, 1):                                   # hai đầu vai cuộn
        xoan(L, s * .45, -.43, 0, .045, s, DONG_GO, .014)
        xoan(L, s * .16, -.33, .022, .040, -s, DONG_GO, .008)
        for z in (-.022, .022) if L.gan else ():
            day_la(L, s * .17 - .13, s * .17 + .13, -.635, z, .030, DONG_GO, .006)
    for z in (-.02, .02):                               # núm gõ giữa, hoa bao quanh
        L.cau((0, -.47, z), (.045, .045, .022), DONG_GO, seg=L.so(14, 8))
        for a in np.linspace(0, 2 * PI, 9)[:-1]:
            L.cau((.072 * math.cos(a), -.47 + .072 * math.sin(a), z * .85), (.026, .026, .010), DONG_GO, seg=L.so(8, 5))
    xoan(L, 0, -.20, 0, .038, 1, DONG_GO, .014)
    for s in (-1, 1):
        xich(L, s * .04, -.02, -.20)


def mai(L, y0, y1, ax, az, dang, mau, day_mep=.025):
    """Mái cong bốn phía: mặt cắt ngang chữ nhật bo tròn, dang(t) là tỉ lệ bề ngang theo cao độ t (0 mép, 1 đỉnh)."""
    def ham(u, v):
        a = u * 2 * PI
        c, s = math.cos(a), math.sin(a)
        r = (abs(c) ** 5 + abs(s) ** 5) ** -.2
        k = dang(v)
        goc_ = (abs(c * s) * r * r) ** 3                       # góc mái hếch lên
        return (ax * k * c * r, y0 + (y1 - y0) * v + .07 * goc_ * (1 - v) ** 3, az * k * s * r)

    loft(L, ham, L.so(49, 25), L.so(9, 5), mau, lambda u, v: (0, y0 - .3, 0))
    n = L.so(49, 25)
    L.ong([ham(i / (n - 1), 0) for i in range(n)], [day_mep] * n, mau, canh=6, muot=1)


def kham_do(L):
    # bệ hai cấp, chạm vàng mặt trước
    for x in (-.40, .40):
        for z in (-.22, .22):
            L.hop((x, .20, z), (.075, .40, .075), DO_NAU, r=.012)
    for y, w, d, h in ((.43, .94, .56, .07), (.70, .88, .50, .06)):
        L.hop((0, y, 0), (w, h, d), DO_KHAM, r=.014)
        day_la(L, -w / 2 + .03, w / 2 - .03, y, d / 2 + .008, h * .34, THEP_CU, .005)
    L.hop((0, .565, 0), (.80, .21, .44), DO_NAU, r=.01)
    for x in (-.27, 0, .27):
        L.hop((x, .565, .222), (.23, .165, .012), DO_KHAM)
        for s in (-1, 1):
            xoan(L, x + s * .045, .565, .234, .045, s, THEP_CU, .007)
    # lòng khám: bốn cột, ba vách sẫm, diềm chạm
    L.hop((0, .99, -.20), (.74, .52, .025), GO_DEN)
    for s in (-1, 1):
        L.hop((s * .37, .99, -.06), (.025, .52, .30), GO_DEN)
        for z in (-.20, .21):
            L.hop((s * .39, .99, z), (.05, .54, .05), DO_NAU, r=.012)
        L.hop((s * .31, .99, .21), (.022, .52, .022), DO_NAU)
        for y, h in ((.755, .04), (1.23, .04)):
            L.hop((s * .39, y, .21), (.064, h, .064), THEP_CU, r=.01)
    L.hop((0, 1.235, .215), (.80, .06, .04), DO_KHAM, r=.01)
    day_la(L, -.34, .34, 1.235, .24, .020, THEP_CU, .0045)
    L.hop((0, 1.285, 0), (.92, .05, .54), GO_DEN, r=.012)
    for i in range(L.so(23, 11)):
        x = -.43 + .86 * i / (L.so(23, 11) - 1)
        L.cau((x, 1.262, .27), (.016, .022, .012), THEP_CU, seg=6)
    # mái dưới phồng, cổ mái, mái trên, quả hồ lô đỉnh
    mai(L, 1.33, 1.60, .54, .36, lambda t: 1 - .52 * t ** 2.2, DO_KHAM, .022)
    L.hop((0, 1.645, 0), (.34, .09, .24), GO_DEN, r=.008)
    for x in np.linspace(-.14, .14, 7):
        L.hop((x, 1.645, .122), (.014, .07, .008), THEP_CU)
    mai(L, 1.69, 1.80, .27, .19, lambda t: 1 - .6 * t ** 1.8, DO_KHAM, .016)
    L.xoay([(.04, 1.80), (.022, 1.83), (.042, 1.86), (.030, 1.89), (.004, 1.92)], (0, 0, 0), THEP_CU, seg=14)
    # đầu đao rồng thếp vàng vươn ở bốn góc mái dưới
    for sx in (-1, 1):
        for sz in (-1, 1):
            g = np.array((sx * .48, 1.40, sz * .31))
            ra = np.array((sx * 1.0, 0, sz * .55))
            ra /= np.linalg.norm(ra)
            ds = [tuple(g), tuple(g + ra * .07 + (0, .005, 0)), tuple(g + ra * .12 + (0, .045, 0))]
            L.ong(ds, [.022, .026, .030], THEP, canh=8, muot=4)
            dau = np.array(ds[-1])
            L.cau(tuple(dau + ra * .02), (.035, .030, .035), THEP, seg=10)
            for huong, dai in (((sx * 1.0, .6, 0), .10), ((sx * .2, 1.0, 0), .11), ((-sx * .5, .9, 0), .09), ((sx * 1.0, -.15, 0), .07)):
                lua(L, dau + ra * .015, huong, dai, THEP, .012)


def do_kham(L):
    """Đồ bày trong lòng khám: đôi bình son, chồng hộp tròn vàng hai bên, bát hương sứ lam trên đế."""
    for s in (-1, 1):
        L.xoay([(.001, .745), (.042, .745), (.062, .80), (.060, .85), (.028, .885), (.024, .915), (.040, .93), (.001, .93)], (s * .17, 0, .02), (150, 30, 24, 1), seg=20)
        for i, (dx, y) in enumerate(((.0, .80), (.10, .80), (.0, .905), (.10, .905), (.05, 1.01))):
            x = s * (.23 + dx)
            R = quay(PI / 2, 0, 0)
            L.xoay([(.001, -.018), (.050, -.016), (.052, .016), (.001, .018)], (x, y, .20), (226, 190, 70, 1), seg=18, goc=R)
            L.cau((x, y, .222), (.030, .030, .004), (170, 44, 28, 1), seg=12)
            L.cau((x, y, .227), (.014, .014, .003), THEP, seg=10)


def bat_su(L):
    """Bát hương sứ trắng vẽ lam trên đế gỗ."""
    L.xoay([(.001, 0), (.075, 0), (.066, .018), (.048, .030), (.062, .044), (.001, .046)], (0, 0, 0), GO_DEN, seg=20)
    L.xoay([(.001, .045), (.062, .046), (.085, .065), (.092, .10), (.092, .15), (.100, .162), (.092, .170), (.001, .162)], (0, 0, 0), (224, 228, 228, 1), seg=30)
    xanh = (36, 66, 140, 1)
    for y, r in ((.068, .087), (.076, .089), (.140, .093), (.150, .093)):
        L.vong((0, y, 0), r, r, .0028, xanh, n=30, canh=4)
    for i in range(8):
        a = i / 8 * 2 * PI
        d = (math.sin(a) * .093, math.cos(a) * .093)
        L.cau((d[0], .108, d[1]), (.018, .022, .004), xanh, goc=quay(0, a, 0), seg=8)
        a2 = a + PI / 8
        L.cau((math.sin(a2) * .092, .095, math.cos(a2) * .092), (.012, .007, .003), xanh, goc=quay(0, a2, 0), seg=6)
    L.xoay([(.001, .158), (.080, .165), (.001, .176)], (0, 0, 0), (188, 178, 160, 0), seg=20)


def hom_dau(L):
    """Hòm tiền dầu nhang sơn son, nắp dốc nhẹ có khe, khoá phía trước."""
    L.hop((0, .20, 0), (.78, .36, .36), (150, 32, 22, 1), r=.012)
    L.hop((0, .40, 0), (.82, .045, .40), (168, 38, 26, 1), r=.018)
    L.hop((0, .425, 0), (.72, .02, .30), (168, 38, 26, 1), r=.008)
    L.hop((0, .437, 0), (.22, .006, .022), DEN)
    for x in (-.36, .36):
        for z in (-.15, .15):
            L.hop((x, .015, z), (.08, .03, .08), (100, 22, 16, 1), r=.008)
    L.hop((0, .335, .186), (.05, .055, .02), (40, 36, 34, 1), r=.006)
    L.ong([(-.014, .36, .196), (-.014, .382, .196), (.014, .382, .196), (.014, .36, .196)], [.004] * 4, (60, 54, 50, 1), canh=5, muot=2)


def an_den(L):
    """Án thấp gỗ sẫm, diềm chạm cong dưới mặt."""
    for x in (-.60, .60):
        for z in (-.23, .23):
            L.ong([(x, .58, z), (x * 1.015, .34, z * 1.04), (x * .99, .10, z), (x * 1.05, .02, z * 1.08)], [.045, .038, .030, .038], GO_DEN, canh=8, muot=4)
    L.hop((0, .615, 0), (1.40, .055, .58), GO_DEN, r=.018)
    for z in (-.23, .23):
        s = 1 if z > 0 else -1

        def diem(u, v, z=z):
            x = -.58 + 1.16 * u
            mep = .475 + .05 * math.sin(u * PI) ** .5 - .045 * math.exp(-((u - .5) / .09) ** 2)
            return (x, mep + (.59 - mep) * v, z)

        L.tam(diem, 30, 3, GO_DEN, day=.022, ra=(0, 0, s))
        L.ong([diem(i / 30, 0) for i in range(31)], [.009] * 31, DONG_DEN, canh=4, muot=1)
        day_la(L, -.52, .52, .555, z + s * .014, .020, DONG_DEN, .0045)
    for x in (-.60, .60):
        L.hop((x, .55, 0), (.025, .09, .42), GO_DEN, r=.006)


def than_thuyen(L, dai, rong, cao, y, z0, mau, mep):
    """Lòng thuyền: mặt cắt chữ U, hai đầu thon và vểnh lên."""
    def thuon(x):
        return max(.04, 1 - abs(2 * x / dai) ** 2.6) ** .65

    def venh(x):
        return .20 * abs(2 * x / dai) ** 3 * (dai / 2.4)

    for lech, m in ((1.0, mau), (.86, DO_TUOI)):                    # vỏ ngoài, lòng trong
        def vo(u, v, lech=lech):
            x = (u - .5) * dai
            a = (v - .5) * PI * 1.06
            return (x, y + venh(x) + cao * (1 - math.cos(a) * lech) + (cao * .06 if lech < 1 else 0), z0 + rong * .5 * thuon(x) * math.sin(a) * lech)

        loft(L, vo, L.so(41, 19), L.so(13, 7), m, lambda u, v, lech=lech: ((u - .5) * dai, y + cao + venh((u - .5) * dai), z0))
    n = L.so(41, 19)
    for s in (-1, 1):
        ds = []
        for i in range(n):
            x = (i / (n - 1) - .5) * dai
            ds.append((x, y + venh(x) + cao * 1.0, z0 + s * rong * .5 * thuon(x)))
        L.ong(ds, [.020] * n, mep, canh=6, muot=1)
        L.ong([(px, py - cao * .34, z0 + (pz - z0) * .90) for px, py, pz in ds], [.010] * n, mep, canh=4, muot=1)
    return thuon, venh


def thuyen_rong(L):
    DAI, RONG, CAO, Y = 2.30, .52, .24, .34
    thuon, venh = than_thuyen(L, DAI, RONG, CAO, Y, 0, DO_NAU, THEP_CU)
    for s in (-1, 1):                                               # dải chạm vàng dọc mạn
        for i in range(L.so(14, 7)):
            x = -.82 + 1.64 * i / (L.so(14, 7) - 1)
            xoan(L, x, Y + venh(x) + CAO * .80, s * (RONG * .5 * thuon(x) + .012), .036, 1 if i % 2 else -1, THEP_CU, .007)
    # cột mui và lan can
    for x in np.linspace(-.80, .80, 9):
        for s in (-1, 1):
            L.ong([(x, Y + CAO * .6, s * .20), (x, Y + CAO + .27, s * .20)], [.014, .012], GO_DEN, canh=6, muot=1)
    for s in (-1, 1):
        L.ong([(-.80, Y + CAO + .10, s * .21), (.80, Y + CAO + .10, s * .21)], [.009, .009], DO_TUOI, canh=5, muot=1)

    def mui_(u, v):
        x = (u - .5) * 2.16
        a = (v - .5) * 2.1
        vong = 1 - .12 * abs(2 * u - 1) ** 4
        return (x, Y + CAO + .27 + .16 * abs(2 * u - 1) ** 3 + .16 * (math.cos(a) - math.cos(1.05)) * vong, .33 * math.sin(a) * vong)

    loft(L, mui_, L.so(25, 13), L.so(13, 7), DO_KHAM, lambda u, v: ((u - .5) * 2.16, 0, 0))
    for v in (0, 1):
        L.ong([mui_(i / 24, v) for i in range(25)], [.016] * 25, DO_NAU, canh=6, muot=1)
    for u in (0, 1):
        L.ong([mui_(u, i / 12) for i in range(13)], [.016] * 13, DO_NAU, canh=6, muot=1)
    # mái chèo gác dọc mạn
    for i in range(7):
        x = -.66 + .22 * i
        for s in (-1, 1):
            L.ong([(x - .04, Y + CAO + .13, s * .245), (x + .045, Y - .10, s * .33)], [.010, .010], THEP_CU if i % 2 else DO_TUOI, canh=5, muot=1)
            L.cau((x + .052, Y - .15, s * .337), (.022, .062, .008), THEP_CU, seg=8)
    # đuôi thuyền cong vút
    for k, (dx, dy) in enumerate(((.10, .24), (.02, .18), (.14, .10))):
        lua(L, (-DAI / 2 + .04, Y + CAO + venh(DAI / 2) * .9, 0), (-1.0 + k * .45, .7 + k * .4, 0), .22 - k * .03, THEP, .028)
    # cổ vươn đỡ đầu rồng mũi thuyền (đầu rồng đặt thêm trong cảnh)
    L.ong([(DAI / 2 - .12, Y + CAO * .8 + venh(DAI / 2), 0), (DAI / 2 + .02, Y + CAO + venh(DAI / 2) + .02, 0), (DAI / 2 + .07, Y + CAO + venh(DAI / 2) + .11, 0)],
          [.06, .052, .04], THEP_CU, canh=10, muot=4)
    # giá đỡ và đòn khiêng
    for x in (-.62, .62):
        for s in (-1, 1):
            L.ong([(x, .33, s * .10), (x, .01, s * .25)], [.028, .032], DO_NAU, canh=7, muot=1)
        L.hop((x, .345, 0), (.09, .05, .56), DO_NAU, r=.012)
    for s in (-1, 1):
        L.ong([(-1.45, .40, s * .30), (-.6, .385, s * .30), (.6, .385, s * .30), (1.45, .40, s * .30)], [.026, .032, .032, .026], DO_NAU, canh=8, muot=2)


def thuyen_nho(L):
    for z in (-.14, .14):
        than_thuyen(L, 1.25, .20, .11, .52, z, DO_KHAM, DO_TUOI)
        for s in (-1, 1):
            lua(L, (s * .61, .72, z), (s * .4, 1.0, 0), .09, THEP_CU, .016)
        for x in (-.22, 0, .22):
            L.hop((x, .615, z), (.045, .018, .17), DO_KHAM, r=.004)
    for x in (-.40, .40):
        L.hop((x, .50, 0), (.07, .045, .56), GO_NAU, r=.012)
        for s in (-1, 1):
            xoan(L, x, .50, s * .29, .030, s, GO_NAU, .010)
        for s in (-1, 1):
            L.ong([(x, .49, s * .20), (x, .01, s * .24)], [.025, .030], GO_NAU, canh=7, muot=1)
        L.hop((x, .18, 0), (.035, .035, .42), GO_NAU)


def _nong(x, y):
    """Độ nổi thêm của mặt rối: sống mũi, hốc mắt, gờ mày, môi, cằm."""
    e = lambda t: math.exp(-t * t)
    mui = .017 * e(x / .0095) * float(np.interp(y, [-.030, -.021, -.014, .018, .028], [0, .55, 1.0, .25, 0]))
    return (mui - .007 * e((abs(x) - .024) / .013) * e((y - .006) / .010) + .004 * e((y - .022) / .007) * e((abs(x) - .022) / .018)
            + .0045 * e((y + .038) / .007) * e(x / .017) + .004 * e((y + .064) / .011) * e(x / .019))


def _mat_z(x, y):
    a = .060 * (1 - .32 * max(0.0, -y / .078) ** 2)
    return .058 * math.sqrt(max(0.0, 1 - (y / .078) ** 2 - (x / a) ** 2)) + _nong(x, y)


def mat_roi(L, p, mau_da, mau_moi=DO_TUOI, mo=False):
    """Khuôn mặt gỗ đẽo tròn, sơn bóng; mày, mí mắt, môi dựng nổi. p(x, y, z) đổi toạ độ đầu rối ra cảnh."""
    def mat(u, v):
        th, ph = (u - .5) * 2 * PI, (v - .5) * PI * .995
        y = .078 * math.sin(ph)
        t = 1 - .32 * max(0.0, -y / .078) ** 2
        x = .060 * math.cos(ph) * math.sin(th) * t
        z = .058 * math.cos(ph) * math.cos(th)
        if math.cos(th) > 0:
            z += _nong(x, y) * math.cos(th)
        return p(x, y, z)

    nu, nv = (30, 22) if L.gan else (13, 10)
    tam_ = np.array(p(0, 0, 0))
    _mot_mat(L, mat, nu, nv, mau_da, lambda P: tam_)
    P = lambda x, y, noi_=.0015: p(x, y, _mat_z(x, y) + noi_)
    for s in (-1, 1):
        L.ong([P(s * x, y) for x, y in ((.007, .020), (.019, .027), (.031, .026), (.043, .019))], [.0018, .0030, .0026, .0012], DEN, canh=4, muot=2)
        L.ong([P(s * x, y, .002) for x, y in ((.010, .007), (.022, .012 + .0048 * mo), (.037, .010))], [.0016, .0030, .0014], DEN, canh=4, muot=3)
        L.ong([P(s * x, y - .003 * mo, .001) for x, y in ((.011, .004), (.023, .003 - .0004 * mo), (.035, .008))], [.0010, .0014, .0010], DEN, canh=4, muot=2)
        if mo:                                          # mắt rối mở: lòng trắng, con ngươi đen
            L.cau(P(s * .0232, .0058, -.0025 if L.gan else -.0008), (.0128, .0088, .0044), (240, 236, 226, 1), seg=L.so(10, 6))
            L.cau(P(s * .0226, .0058, .0018 if L.gan else .0040), (.0052, .0064, .0024), DEN, seg=L.so(8, 5))
        else:
            L.cau(P(s * .023, .0065, .0), (.006, .0036, .0022), DEN, seg=8)
        L.cau(p(s * .060, -.004, -.004), (.008, .022, .013), mau_da, seg=L.so(10, 5))          # tai dài
    L.ong([P(x, y, .002) for x, y in ((-.017, -.034), (-.006, -.032), (0, -.0345), (.006, -.032), (.017, -.034))], [.0015, .0036, .0028, .0036, .0015], mau_moi, canh=5, muot=2)
    L.ong([P(x, y, .0015) for x, y in ((-.014, -.039), (0, -.043), (.014, -.039))], [.0015, .0038, .0015], mau_moi, canh=5, muot=3)


def mu_roi(L, p, huong, kieu):
    """Mũ rối chạm: 0 mũ nhọn son viền vàng, 1 mũ cánh chuồn đen cao, 2 mũ trụ thếp vàng, 3 vấn tóc."""
    vong = lambda y, rx, rz, z0=-.004: [p(rx * math.sin(t), y + .008 * math.cos(t), z0 + rz * math.cos(t)) for t in np.linspace(-PI, PI, 25)]
    if kieu == 3:
        L.ong(vong(.052, .055, .051), [.014] * 25, DEN, canh=6, muot=1)
        L.cau(p(0, .078, -.012), (.046, .030, .046), DEN, seg=14)
        L.ong(vong(.043, .060, .056), [.0045] * 25, DO_TUOI, canh=5, muot=1)
        return
    than_ = (DO_TUOI, DEN, THEP)[kieu]
    L.ong(vong(.044, .0585, .055), [.0085] * 25, THEP, canh=6, muot=1)
    cao = (.150, .140, .128)[kieu]
    if kieu == 1:
        L.hop(p(0, .100, -.012), (.082, .086, .062), DEN, r=.008, goc=quay(-.35, 0, 0))
        L.ong(vong(.066, .052, .049), [.005] * 25, DO_TUOI, canh=5, muot=1)
    else:
        for rx, y0, y1 in ((.056, .050, .090), (.044, .090, cao)):
            L.tam(lambda u, v, rx=rx, y0=y0, y1=y1: p(rx * (1 - .8 * v * v) * math.sin(u * 2 * PI), y0 + (y1 - y0) * v, -.008 + rx * .92 * (1 - .8 * v * v) * math.cos(u * 2 * PI)),
                  17, 4, than_, day=.003, ra=(0, 0, 1))
        L.ong(vong(.090, .040, .037, -.008), [.0045] * 25, THEP, canh=4, muot=1)
        L.cau(p(0, cao + .006, -.008), (.010, .016, .010), THEP, seg=10)
        for t in (-.6, 0, .6):
            L.ong([p(.056 * math.sin(t), .052, -.008 + .052 * math.cos(t)), p(.044 * math.sin(t), .090, -.008 + .041 * math.cos(t)), p(.008 * math.sin(t), cao - .004, -.008 + .008 * math.cos(t))],
                  [.0032] * 3, THEP, canh=4, muot=3)
    L.cau(p(0, .052, .053), (.012, .013, .007), DO_TUOI if kieu != 0 else THEP, seg=10)
    for s in (-1, 1):
        L.ong([p(s * .052, .040, -.030), p(s * .066, .004, -.030), p(s * .062, -.044, -.022)], [.004, .0055, .002], THEP, canh=4, muot=3)       # dải rủ sau tai


def _mot_mat(L, ham, nu, nv, mau, tam_, vong=False):
    """Mặt lưới một lớp, pháp tuyến quay ra khỏi tâm tam_(P). vong: khép kín theo u. Không làm hai lớp để lúc gộp mặt không bị thủng."""
    u = np.linspace(0, 1, nu + 1)[:-1] if vong else np.linspace(0, 1, nu)
    P = np.array([[ham(a, b) for a in u] for b in np.linspace(0, 1, nv)], float)
    du = np.roll(P, -1, 1) - np.roll(P, 1, 1) if vong else np.gradient(P, axis=1)
    n = np.cross(du, np.gradient(P, axis=0))
    n /= np.maximum(np.linalg.norm(n, axis=2, keepdims=True), 1e-12)
    for j in range(nv):                                     # hàng co về một điểm (tâm đáy) mượn pháp tuyến hàng bên
        if np.linalg.norm(n[j], axis=1).max() < .5:
            n[j] = n[j + 1 if j + 1 < nv else j - 1]
    nguoc = (n * (P - tam_(P))).sum() < 0
    if nguoc:
        n = -n
    m = len(u)
    t = []
    for j in range(nv - 1):
        for i in range(m if vong else m - 1):
            a, b = j * m + i, j * m + (i + 1) % m
            q = ((a, b, b + m), (a, b + m, a + m))
            t += [(x, z, y) for x, y, z in q] if nguoc else q
    L.them(P.reshape(-1, 3), n.reshape(-1, 3), t, mau)


def than_roi(L, p, lua_, vien, dai_, rong, cao, duoi=.45, tua_=True):
    """Khối áo lụa bọc thân rối: p(a, t, noi) là điểm trên mặt áo (a vòng quanh, t từ gấu 0 lên cổ 1). Có nếp rủ, gấu viền,
    ba dải tua thêu ngũ sắc trước ngực và cổ vân kiên thếp vàng như bộ rối thật."""
    nu, nv = (40, 13) if L.gan else (14, 6)
    truc_ = lambda P: P.mean(axis=1, keepdims=True)
    _mot_mat(L, lambda u, v: p(u * 2 * PI, v, 0.0), nu, nv, lua_, truc_, vong=True)
    giua = np.mean([p(a, 0.0, 0.0) for a in np.linspace(-PI, PI, 12, endpoint=False)], axis=0)
    trong_ = np.mean([p(a, .4, 0.0) for a in np.linspace(-PI, PI, 12, endpoint=False)], axis=0)
    _mot_mat(L, lambda u, v: tuple(giua * (1 - v) + np.array(p(u * 2 * PI, 0.0, 0.0)) * v), nu, 2, lua_, lambda P: trong_, vong=True)   # đáy áo bịt kín
    L.ong([p(a, .015, .002) for a in np.linspace(-PI, PI, 29)], [.0042] * 29, vien, canh=4, muot=1)       # gấu viền
    if L.gan:                                              # thêu và đăng ten chỉ ở bản đẹp: gộp mặt là vỡ thành mảnh vụn
        L.ong([p(a, .055 + .008 * math.sin(a * 22), .003) for a in np.linspace(-PI, PI, 67)], [.0030] * 67, (238, 234, 224, 1), canh=4, muot=1)   # đăng ten trắng
        mau_song = ((44, 84, 168, 7), (232, 176, 40, 7), (38, 128, 86, 7))
        for k, m in enumerate(mau_song):                       # sóng thuỷ ba ở gấu áo
            diem = [p(a, .05 + .045 * k + .045 * abs(math.sin(a * 4.5 + k)), .003) for a in np.linspace(-1.55, 1.55, 25)]
            L.ong(diem, [.0036] * 25, m, canh=4, muot=2)
        for a0, t0, r in ((0.0, .34, .17), (-.72, .50, .12), (.72, .50, .12)):              # bông tròn thêu giữa vạt
            vong_ = [p(a0 + r * math.sin(g) * 1.6, t0 + r * math.cos(g) * .62, .004) for g in np.linspace(-PI, PI, 13)]
            L.ong(vong_, [.0030] * 13, THEP, canh=4, muot=2)
            L.cau(p(a0, t0, .004), (.0085, .0085, .005), vien, seg=8)
            for g in (0, PI / 2, PI, -PI / 2):
                L.cau(p(a0 + r * math.sin(g) * .85, t0 + r * math.cos(g) * .33, .004), (.0055, .0055, .0035), THEP, seg=6)
    mau = ((44, 84, 168, 7), (232, 176, 40, 7), (38, 128, 86, 7))
    for a0, t0, m in ((0.0, duoi, mau[0]), (-.46, duoi + .1, mau[2]), (.46, duoi + .1, mau[2])):         # dải tua trước ngực, đầu nhọn
        def dai(u, v, a0=a0, t0=t0):
            t = .84 + (t0 - .84) * v
            rong_ = .19 * (1 if v < .78 else max(.05, (1 - v) / .22))
            return p(a0 * (1 + .25 * v) + (u - .5) * rong_ * 2, t, (.006 if L.gan else .010) + .002 * math.sin(v * PI))
        _mot_mat(L, dai, 5, 10 if L.gan else 5, m, lambda P: trong_)
        for u in (0, 1) if L.gan else ():
            L.ong([dai(u, i / 8) for i in range(9)], [.0028] * 9, THEP, canh=4, muot=1)
        L.cau(p(a0 * 1.16, t0 + .12, .012), (.0085, .0085, .006), mau[1], seg=8)
    def co_(u, v):                                          # cổ áo xoè, mép lượn cánh sen
        a = (u - .5) * 2 * PI
        t = .97 - v * (.17 + .05 * abs(math.sin(a * 3)) + .02 * math.cos(a))
        return p(a, t, .008 + .006 * math.sin(v * PI))

    _mot_mat(L, co_, nu, 5 if L.gan else 3, (190, 34, 30, 7), lambda P: trong_, vong=True)
    L.ong([co_(i / 36, 1) for i in range(37)], [.0055] * 37, THEP, canh=4, muot=1)
    if L.gan:
        L.ong([co_(i / 36, .5) for i in range(37)], [.0032] * 37, mau[1], canh=4, muot=1)
    L.ong([p(a, .975, .006) for a in np.linspace(-PI, PI, 25)], [.0068] * 25, THEP, canh=5, muot=1)       # cổ đứng
    for i in range(6 if L.gan else 0):
        a = -1.25 + i * .5
        L.cau(co_(a / (2 * PI) + .5, .72), (.0075, .0075, .006), mau[i % 3], seg=8)


def dau_roi(L, x, mau_da, lua_, vien, kieu, rau=False, xoay_y=0.0, z0=0.0):
    """Một thánh tượng rối nằm tựa trên khay: thân bọc áo lụa phồng, đầu to tựa phía sau, mặt ngửa ra trước."""
    goc_, co_p = np.array((x, .812, .125 + z0)), np.array((x, .905, -.062 + z0))
    truc = co_p - goc_
    dai_ = np.linalg.norm(truc)
    truc /= dai_
    tren = np.cross(truc, (1.0, 0, 0))
    tren /= np.linalg.norm(tren)
    if tren[1] < 0:
        tren = -tren

    def than_p(a, t, noi_):
        r = float(np.interp(t, [0, .10, .36, .66, .86, 1], [.101, .097, .080, .069, .052, .032]))
        xuoi = max(0.0, 1 - t * 1.1) ** 1.2                # nếp lụa rủ: sâu ở gấu, phẳng dần lên vai
        nep = 1 + .15 * math.sin(a * 6 + 2.3 * x + t * 2.5) * xuoi + .05 * math.sin(a * 11 - t * 3) * xuoi
        rx, ry = r * nep + noi_, r * nep * .60 + noi_
        if math.cos(a) < 0:
            ry *= .55                                      # mặt dưới bẹp, áp xuống khay
        return tuple(goc_ + truc * (dai_ * t) + np.array((1.0, 0, 0)) * (rx * math.sin(a)) + tren * (ry * math.cos(a)))

    than_roi(L, than_p, lua_, vien, dai_, .09, .07)
    for s in (-1, 1):                                       # hai tay áo buông
        vai = np.array(than_p(s * PI / 2, .74, -.012))
        khuyu = np.array(than_p(s * PI * .42, .38, .018))
        co_tay = np.array(than_p(s * PI * .30, .16, .020))
        L.ong([tuple(vai), tuple(khuyu), tuple(co_tay)], [.022, .027, .020], lua_, canh=8, muot=5)
        L.vong(tuple(co_tay), .021, .021, .0045, THEP, n=12, canh=4)
    R = quay(-.62, xoay_y, 0)
    g = co_p + truc * .052 + np.array((0, .030, .012))
    p = lambda a, b, c: tuple(g + R @ np.array((a, b, c)))
    huong = lambda a, b, c: tuple(R @ np.array((a, b, c)))
    ve_mat(L, lambda M: mat_roi(M, p, mau_da, mo=True))
    L.cau(p(0, .026, -.022), (.060, .058, .046), DEN, goc=R, seg=14)
    L.ong([tuple(co_p - truc * .012), p(0, -.052, -.008)], [.026, .024], mau_da, canh=12, muot=2)       # cổ lún trong cổ áo
    mu_roi(L, p, huong, kieu)
    if rau:                                                 # râu ba chòm
        def ve_rau(M):
            P = lambda a, b, noi_=.002: p(a, b, _mat_z(a, b) + noi_)
            for s in (-1, 1):
                M.ong([P(s * .004, -.027, .004), P(s * .020, -.033, .004), P(s * .033, -.052)], [.0030, .0034, .0012], DEN, canh=4, muot=3)
                M.ong([P(s * .036, -.020), P(s * .042, -.048), p(s * .038, -.092, .040)], [.0045, .0055, .0015], DEN, canh=5, muot=3)
            M.ong([P(0, -.056), p(0, -.082, .052), p(0, -.112, .048)], [.0072, .0080, .0018], DEN, canh=5, muot=3)
        ve_mat(L, ve_rau)


def ve_mat(L, ve):
    """Gom việc vẽ mặt rối lại để dựng riêng (KhayRoi), hoặc vẽ luôn."""
    gom = getattr(L, 'mat_', None)
    if gom is None:
        ve(L)
    else:
        gom.append(ve)


def nu_roi(L, x, z):
    """Tượng nữ ngồi thẳng giữa khay: cả thân áo vàng xoè trên khay, vai xuôi, búi tóc cao cài trâm."""
    y0 = .786

    def than_p(a, t, noi_):
        r = float(np.interp(t, [0, .06, .22, .48, .72, .88, 1], [.080, .104, .094, .066, .074, .052, .030]))
        nep = 1 + .075 * math.sin(a * 9 + t * 3) * max(0.0, 1 - t * 1.6)
        return (x + (r * nep + noi_) * math.sin(a), y0 + .235 * t, z + (r * nep * .68 + noi_) * math.cos(a))

    than_roi(L, than_p, (214, 156, 44, 7), (184, 20, 24, 7), .235, .09, .07, duoi=.16)
    for s in (-1, 1):                                       # tay khoanh trước bụng
        vai = than_p(s * PI / 2, .76, -.006)
        khuyu = (x + s * .098, y0 + .085, z + .020)
        tay = (x + s * .020, y0 + .088, z + .078)
        L.ong([vai, khuyu, tay], [.022, .027, .018], (214, 156, 44, 7), canh=8, muot=6)
        L.cau((x + s * .012, y0 + .088, z + .082), (.013, .011, .012), DA_ROI, seg=8)
    g = np.array((x, y0 + .235 + .070, z + .004))
    p = lambda a, b, c: tuple(g + np.array((a, b, c)))
    huong = lambda a, b, c: (a, b, c)
    L.ong([(x, y0 + .225, z), p(0, -.052, -.004)], [.022, .020], DA_ROI, canh=12, muot=2)
    ve_mat(L, lambda M: mat_roi(M, p, DA_ROI, mo=True))
    L.cau(p(0, .022, -.018), (.064, .067, .052), DEN, seg=18)
    L.cau(p(0, .098, -.026), (.036, .034, .032), DEN, seg=12)                                   # búi tóc
    L.ong([p(.057 * math.sin(t), .056 + .010 * math.cos(t), -.008 + .054 * math.cos(t)) for t in np.linspace(-1.8, 1.8, 17)], [.0075] * 17, THEP, canh=6, muot=1)
    for a, cao in ((-1.0, .040), (-.5, .056), (0, .078), (.5, .056), (1.0, .040)):              # mũ phượng: năm lá thếp dựng
        lua(L, p(.056 * math.sin(a), .064, -.008 + .052 * math.cos(a)), huong(math.sin(a) * .5, 1, -.05), cao, THEP, .010)
    L.cau(p(0, .078, .050), (.0095, .0105, .006), DO_TUOI, seg=8)
    L.cau(p(0, .136, -.028), .008, THEP, seg=8)
    for s in (-1, 1):
        L.ong([p(s * .058, .040, -.020), p(s * .068, -.030, -.026), p(s * .066, -.092, -.014)], [.016, .017, .006], DEN, canh=6, muot=3)
        L.cau(p(s * .061, -.030, .004), .0065, THEP, seg=8)


def khay_roi(L):
    an_y = .60
    for x in (-.52, .52):
        for z in (-.18, .18):
            L.hop((x, an_y / 2, z), (.05, an_y, .05), GO_NAU, r=.01)
    L.hop((0, an_y + .02, 0), (1.18, .045, .46), GO_NAU, r=.012)
    L.hop((0, .705, -.01), (1.12, .13, .38), DO_KHAM, r=.014)
    L.hop((0, .778, .175), (1.14, .026, .028), DO_TUOI, r=.008)
    for s in (-1, 1):
        L.hop((s * .556, .778, -.01), (.028, .026, .37), DO_TUOI, r=.008)
    L.hop((0, .647, .182), (1.14, .018, .018), DO_TUOI, r=.005)
    trang, hong, do = (232, 220, 200, 1), (210, 128, 108, 1), (168, 56, 40, 1)
    xanh_, vang_ = (112, 164, 132, 7), (214, 152, 44, 7)
    do_, son_, nga = (170, 40, 38, 7), (196, 108, 112, 7), (214, 202, 176, 7)
    # năm tượng nằm, áo và mặt theo khay ở Giá Roi và bộ rối cạn (xanh, hồng, vàng, đỏ, xanh)
    for x, da, lua_, vien, kieu, rau in ((-.42, trang, xanh_, vang_, 2, False), (-.212, do, son_, vang_, 0, True), (.0, trang, nga, do_, 0, False),
                                         (.212, trang, nga, son_, 1, False), (.42, hong, xanh_, do_, 2, True)):
        dau_roi(L, x, da, lua_, vien, kieu, rau, -x * .3, -.0)
    nu_roi(L, .105, -.128)


def kieu_mui(L):
    """Kiệu nhỏ hai đòn có mui cong, gác trên giá đỏ."""
    for x in (-.62, .62):
        for s in (-1, 1):
            L.ong([(x, .40, s * .25), (x * 1.06, .01, s * .29)], [.030, .034], DO_NAU, canh=7, muot=1)
        L.hop((x, .42, 0), (.075, .06, .66), DO_KHAM, r=.012)
        L.hop((x, .17, 0), (.04, .04, .54), DO_NAU)
    for s in (-1, 1):
        L.ong([(-1.15, .50, s * .19), (-.4, .48, s * .19), (.4, .48, s * .19), (1.15, .50, s * .19)], [.028, .034, .034, .028], GO_DEN, canh=8, muot=2)
        lua(L, (-1.15, .50, s * .19), (-1, .5, 0), .09, THEP_CU, .022)
        lua(L, (1.15, .50, s * .19), (1, .5, 0), .09, THEP_CU, .022)
    # thùng kiệu chạm vàng, mui vòm
    L.hop((0, .555, 0), (.74, .07, .50), DO_KHAM, r=.014)
    day_la(L, -.34, .34, .555, .26, .024, THEP_CU, .0055)
    L.hop((0, .80, 0), (.52, .42, .36), THEP_CU, r=.07)
    for s in (-1, 1):                                           # hai mặt bên: khung nổi, ba dải dây lá, hoa giữa
        for x in (-.23, -.08, .08, .23):
            L.ong([(x, .62, s * .185), (x, .98, s * .185)], [.008, .008], DO_KHAM, canh=5, muot=1)
        for y in (.665, .80, .935):
            day_la(L, -.23, .23, y, s * .188, .040, THEP, .008)
        for x in (-.155, .155):
            for y in (.735, .87):
                xoan(L, x, y, s * .19, .045, 1 if x > 0 else -1, THEP, .009)
    for e in (-1, 1):                                           # hai đầu thùng: khung và dây lá chạm
        for y in (.63, .97):
            L.ong([(e * .265, y, -.15), (e * .265, y, .15)], [.012, .012], DO_KHAM, canh=5, muot=1)
        for z in (-.15, .15):
            L.ong([(e * .265, .63, z), (e * .265, .97, z)], [.012, .012], DO_KHAM, canh=5, muot=1)
        x = e * .268                                            # hoa cúc giữa, dây lá uốn trên dưới, cuộn bốn góc
        L.cau((x, .80, 0), (.012, .022, .022), THEP, seg=12)
        for i in range(8):
            q = i * PI / 4
            L.cau((x, .80 + .040 * math.sin(q), .040 * math.cos(q)), (.008, .016, .016), THEP, seg=8)
        for y in (.69, .91):
            L.ong([(x, y + .016 * math.sin(t * 4 * PI), -.125 + .25 * t) for t in np.linspace(0, 1, 25)], [.007] * 25, THEP, canh=4, muot=1)
        for sy in (-1, 1):
            for sz in (-1, 1):
                ds = [(x, .80 + sy * (.058 + .030 * (1 - .7 * t) * math.cos(t * 3.2 * PI)), sz * (.085 + .030 * (1 - .7 * t) * math.sin(t * 3.2 * PI))) for t in np.linspace(0, 1, 26)]
                L.ong(ds, list(np.linspace(.008, .0035, 26)), THEP, canh=4, muot=1)
    def mui_(u, v):
        x = (u - .5) * .76
        a = (v - .5) * 2.2
        venh = .035 * abs(2 * u - 1) ** 3
        return (x, .955 + venh + .19 * (math.cos(a) - math.cos(1.1)), .30 * math.sin(a))

    loft(L, mui_, L.so(21, 11), L.so(13, 7), DO_NAU, lambda u, v: ((u - .5) * .76, .6, 0))
    for x in (-.30, .30):                                       # bốn cột con đỡ mui
        for s in (-1, 1):
            L.ong([(x, .58, s * .23), (x, .99, s * .235)], [.018, .016], DO_KHAM, canh=7, muot=1)
    for v in (0, 1):
        L.ong([mui_(i / 16, v) for i in range(17)], [.018] * 17, DO_KHAM, canh=6, muot=1)
    for u in (0, 1):
        L.ong([mui_(u, i / 12) for i in range(13)], [.018] * 13, DO_KHAM, canh=6, muot=1)


class KhayRoi:
    """Khay đầu rối: áo, mũ, khay gộp bớt mặt cho nhẹ; khuôn mặt giữ nguyên lưới (gộp là vỡ mắt mũi)."""
    def luoi(self, gan):
        gom = []

        def than(L):
            L.mat_ = gom
            khay_roi(L)

        a = Khoi(than).luoi(gan)
        a = giam(*a, 22000 if gan else 2400)               # bản nhẹ không còn đăng ten, thêu li ti nên gộp không vỡ
        b = Khoi(lambda M: [ve(M) for ve in gom]).luoi(gan)
        return (np.concatenate([a[0], b[0]]), np.concatenate([a[1], b[1]]), np.concatenate([a[2], b[2]]),
                np.concatenate([a[3], b[3] + len(a[0])]))


def mon():
    ra = {ten: Khoi(ham) for ten, ham in (('chuong_treo', chuong_treo), ('khanh', khanh), ('kham_do', kham_do), ('an_den', an_den),
                                              ('thuyen_rong', thuyen_rong), ('thuyen_nho', thuyen_nho), ('kieu_mui', kieu_mui), ('do_kham', do_kham), ('bat_su', bat_su), ('hom_dau', hom_dau))}
    ra['khay_roi'] = KhayRoi()
    return ra
