# Đồ ở toà Thiêu Hương, theo ảnh 360 MobiFone chụp tại chùa Keo: khánh đồng và chuông đồng treo, khám mái đỏ hai tầng,
# án gỗ đen, thuyền rồng có mui (biển "THUYỀN RỒNG" thêm trong cảnh), hai thuyền nhỏ, khay đầu rối, kiệu đòn có mui.
# Hoa văn trên đồng, chữ đúc trên chuông và nét mặt từng đầu rối không đọc được trên ảnh: chỉ dựng dáng, không dựng chữ.
# Đơn vị mét, gốc ở giữa sàn (chuông, khánh: gốc ở móc treo), mặt trước nhìn về +z.
import math
import numpy as np
from nen import *
from long_dinh import lua, xoan, day_la

DONG_CU = (112, 104, 86, 1)
DONG_GO = (150, 138, 108, 1)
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
    def tren(x):
        a = abs(x) / W
        return -.31 + .075 * math.exp(-(x / .12) ** 2) + .10 * math.exp(-((a - .96) / .14) ** 2) - .02 * math.exp(-((a - .6) / .16) ** 2)

    def duoi(x):
        a = min(1.0, abs(x) / W)
        return -.70 + .30 * a ** 2.3 + .010 * abs(math.sin(x / W * PI * 5))

    def tam_(u, v):
        x = -W + 2 * W * u
        return (x, duoi(x) + max(.004, tren(x) - duoi(x)) * v, 0)

    L.tam(tam_, 40, 6, DONG_CU, day=.03, ra=(0, 0, 1))
    n = 41
    for v in (0, 1):
        L.ong([tam_(i / (n - 1), v) for i in range(n)], [.018] * n, DONG_GO, canh=6, muot=1)
    for s in (-1, 1):                                   # hai sừng cuộn ở góc trên
        xoan(L, s * .44, -.20, 0, .055, s, DONG_GO, .016)
        xoan(L, s * .17, -.275, .022, .040, -s, DONG_GO, .008)
        for z in (-.022, .022):
            day_la(L, s * .22 - .16, s * .22 + .16, -.585 + abs(s) * .02, z, .030, DONG_GO, .006)
    for z in (-.02, .02):                               # núm gõ giữa, hoa bao quanh
        L.cau((0, -.47, z), (.045, .045, .022), DONG_GO, seg=14)
        for a in np.linspace(0, 2 * PI, 9)[:-1]:
            L.cau((.072 * math.cos(a), -.47 + .072 * math.sin(a), z * .85), (.026, .026, .010), DONG_GO, seg=8)
    xoan(L, 0, -.225, 0, .040, 1, DONG_GO, .014)
    for s in (-1, 1):
        xich(L, s * .05, -.02, -.215)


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


def dau_roi(L, c, nghieng, mau_ao, mu):
    """Một đầu rối gỗ nằm ngả trên khay: mặt trái xoan, mày mắt vẽ, tóc hoặc mũ, áo vải trải xuống."""
    R = quay(-.75, nghieng, nghieng * .8)
    g = np.array(c, float)
    p = lambda x, y, z: tuple(g + R @ np.array((x, y, z)))
    L.cau(p(0, .060, 0), (.040, .050, .040), DA_ROI, goc=R, seg=16)          # trán và má
    L.cau(p(0, .035, .006), (.030, .040, .033), DA_ROI, goc=R, seg=14)       # cằm thon
    L.cau(p(0, .082, -.014), (.047, .046, .043), DEN, goc=R, seg=14)         # tóc
    for s in (-1, 1):
        L.cau(p(s * .038, .058, -.004), (.010, .030, .022), DEN, goc=R, seg=8)
        L.ong([p(s * .007, .064, .040), p(s * .016, .066, .0405), p(s * .025, .063, .036)], [.0016, .0026, .0012], DEN, canh=4, muot=2)
        L.ong([p(s * .006, .074, .039), p(s * .018, .081, .037), p(s * .031, .075, .030)], [.0016, .0018, .0009], DEN, canh=4, muot=3)
    L.ong([p(0, .064, .040), p(0, .045, .047)], [.0025, .0048], DA_ROI, canh=6, muot=1)
    L.cau(p(0, .028, .038), (.0085, .0038, .004), DO_TUOI, goc=R, seg=8)
    if mu:                                                      # mũ thếp vàng có vành
        L.xoay([(.040, 0), (.048, .006), (.036, .016), (.026, .038), (.030, .046), (.005, .054)], p(0, .102, -.008), THEP, goc=R, seg=16)
        for s in (-1, 1):
            lua(L, p(s * .040, .106, -.01), tuple(R @ np.array((s * 1.0, .6, 0))), .045, THEP, .008)
    else:
        L.cau(p(0, .128, -.022), .021, DEN, seg=10)
        L.vong(p(0, .112, -.018), .018, .018, .004, DO_TUOI, n=10, canh=4)
    # áo vải trải trên khay, cổ chéo viền vàng
    duoi = g + np.array((0, -.07, .05))

    def ao(u, v):
        a = (u - .5) * 2
        dinh = g + R @ np.array((a * .030, .004, .004))
        chan = duoi + np.array((a * .095, .012 * math.sin(u * PI * 5) - .01, .02 * math.cos(u * PI * 3)))
        m = dinh * (1 - v) + chan * v
        m[2] += .035 * math.sin(v * PI) * (1 - .6 * a * a)
        return tuple(m)

    L.tam(ao, 11, 5, mau_ao, day=.012, ra=(0, .5, 1))
    for s in (-1, 1):
        L.ong([ao(.5 + s * .16, 0), ao(.5 + s * .05, .3), ao(.5 - s * .08, .62)], [.0055] * 3, THEP_CU, canh=4, muot=3)
    L.ong([ao(i / 10, 1) for i in range(11)], [.006] * 11, THEP_CU, canh=4, muot=1)


def khay_roi(L):
    an_y = .60
    for x in (-.52, .52):
        for z in (-.18, .18):
            L.hop((x, an_y / 2, z), (.05, an_y, .05), GO_NAU, r=.01)
    L.hop((0, an_y + .02, 0), (1.18, .045, .46), GO_NAU, r=.012)
    L.hop((0, .705, 0), (1.12, .13, .36), DO_KHAM, r=.014)
    L.hop((0, .778, 0), (1.16, .022, .40), DO_TUOI, r=.008)
    mau = ((74, 120, 92, 7), (178, 60, 70, 7), (196, 150, 70, 7), (150, 40, 40, 7), (60, 110, 120, 7))
    for i, m in enumerate(mau):
        x = -.44 + .22 * i
        dau_roi(L, (x, .862 + (.035 if i == 2 else 0), -.045 - (.02 if i == 2 else 0)), (i - 2) * -.14, m, i in (1, 2))


def huy_hieu(L, c, ra):
    """Ngọc lửa chạm nổi giữa một mặt phẳng đứng, ra là hướng mặt."""
    c, ra = np.array(c, float), np.array(ra, float)
    ngang = np.array((ra[2], 0, -ra[0]))
    L.cau(tuple(c), tuple(np.abs(ngang) * .052 + np.abs(ra) * .022 + np.array((0, .052, 0))), THEP, seg=14)
    vong = [tuple(c + ra * .006 + ngang * .078 * math.cos(a) + np.array((0, .078 * math.sin(a), 0))) for a in np.linspace(0, 2 * PI, 19)]
    L.ong(vong, [.009] * 19, THEP, canh=5, muot=1)
    for a in np.linspace(0, 2 * PI, 9)[:-1]:
        d = ngang * math.cos(a) + np.array((0, math.sin(a), 0))
        g = c + ra * .008 + d * .082
        t = np.cross(ra, d)
        L.ong([tuple(g), tuple(g + d * .030 + t * .016), tuple(g + d * .062 - t * .006)], [.012, .008, .0015], THEP, canh=5, muot=3)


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
    L.hop((0, .80, 0), (.52, .42, .36), THEP_CU, r=.09)
    for s in (-1, 1):
        for x in (-.15, .15):
            for y in (.70, .86):
                xoan(L, x, y, s * .186, .070, 1 if x > 0 else -1, THEP, .012)
        huy_hieu(L, (0, .80, s * .188), (0, 0, s))
    def mui_(u, v):
        x = (u - .5) * .76
        a = (v - .5) * 2.2
        venh = .035 * abs(2 * u - 1) ** 3
        return (x, .955 + venh + .19 * (math.cos(a) - math.cos(1.1)), .30 * math.sin(a))

    loft(L, mui_, L.so(21, 11), L.so(13, 7), DO_NAU, lambda u, v: ((u - .5) * .76, .6, 0))
    for x in (-.30, .30):                                       # bốn cột con đỡ mui
        for s in (-1, 1):
            L.ong([(x, .58, s * .23), (x, .99, s * .235)], [.018, .016], DO_KHAM, canh=7, muot=1)
    for e in (-1, 1):                                           # mặt đầu thùng cũng chạm ngọc lửa
        huy_hieu(L, (e * .266, .80, 0), (e, 0, 0))
    for v in (0, 1):
        L.ong([mui_(i / 16, v) for i in range(17)], [.018] * 17, DO_KHAM, canh=6, muot=1)
    for u in (0, 1):
        L.ong([mui_(u, i / 12) for i in range(13)], [.018] * 13, DO_KHAM, canh=6, muot=1)


def mon():
    return {ten: Khoi(ham) for ten, ham in (('chuong_treo', chuong_treo), ('khanh', khanh), ('kham_do', kham_do), ('an_den', an_den),
                                              ('thuyen_rong', thuyen_rong), ('thuyen_nho', thuyen_nho), ('khay_roi', khay_roi), ('kieu_mui', kieu_mui), ('do_kham', do_kham), ('bat_su', bat_su), ('hom_dau', hom_dau))}
