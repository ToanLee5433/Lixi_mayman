# Đôi ngựa thờ bằng gỗ sơn: ngựa hồng (đỏ son, không phải hồng phấn) và ngựa bạch, đứng trên bệ khung gỗ bốn bánh
# (trang chùa: "hai ngựa gỗ, một ngựa hồng, một ngựa bạch, trên bệ khung gỗ có bánh xe").
# Chưa có ảnh đôi ngựa chùa Keo: dáng theo ngựa cổ sơn son chùa Thầy (cổ cao cong, yên đen lót đỏ, cương vàng, bờm trắng,
# bánh gỗ tròn đặc); yên cương theo ảnh ngựa thờ ở xưởng và đám rước khác. Bên nào con nào theo cảnh đang để.
# Mặt quay về +z, gốc ở giữa sàn; cao chừng 2,2 m cả bệ, khớp chỗ nguaTho() của cảnh.
#   python ngua.py     ghi art/den-thanh/yem-ngua.webp (tấm phủ lưng thêu rồng)
import math
import numpy as np
from nen import *                  # đặt đường dẫn tới tuong
import tuong as T
from tuong_cd import noi
from hoa_van import Ve
from rong import rong

DO_SON = (138, 22, 12, 1)
TRANG = (242, 239, 229, 1)
MONG = (22, 15, 12, 1)
MAT_TRANG = (232, 226, 208, 1)
VIEN_MAT = (40, 18, 12, 1)
GO_BE = (112, 24, 14, 1)
GO_BANH = (152, 108, 66, 0)
YEN_DEN = (28, 20, 18, 1)
YEN_DO = (150, 20, 16, 1)
VANG_NG = (214, 162, 54, 4)
DO_TUA = (182, 20, 20, 7)
VANG_TUA = (238, 184, 40, 7)

CO_DS = [(0, 1.30, .34), (0, 1.60, .55), (0, 1.84, .585), (0, 1.985, .635)]      # đường giữa cổ
CO_R = (.19, .125, .095, .082)


def than(gan, mau):
    K = T.Nan((-.34, .30, -.80), (.34, 2.24, 1.04), .0078 if gan else .018)
    K.bang = [mau]
    K.min_ = .5
    # mình: mông, bụng, ngực, u vai
    K.ong([(0, 1.22, -.43), (0, 1.18, -.20), (0, 1.17, .10), (0, 1.23, .30)], [.198, .218, .222, .21], mau, .08)
    K.cau((0, 1.235, -.39), (.196, .188, .225), mau, .11)
    K.cau((0, 1.205, -.50), (.150, .145, .150), mau, .10)
    for s in (-1, 1):                                                    # bắp đùi chảy từ mông xuống khoeo
        K.ong([(s * .085, 1.23, -.44), (s * .120, 1.10, -.40), (s * .137, .93, -.38)], [.105, .100, .055], mau, .09)
    K.cau((0, 1.22, .30), (.205, .248, .218), mau, .05)
    K.cau((0, 1.36, .22), (.125, .115, .18), mau, .06)
    # cổ cao cong, dẹt hai bên
    co, ro = noi(CO_DS), np.array(CO_R)
    for t in np.linspace(0, 1, 16):
        p, r = co(t), float(np.interp(t, np.linspace(0, 1, 4), ro))
        K.cau(tuple(p), (r * .66, r, r * .96), mau, .045)
    # đầu: sọ, sống mũi dài, quai hàm, mõm, môi dưới
    K.cau((0, 1.99, .65), (.092, .108, .108), mau, .04)
    K.ong([(0, 2.015, .68), (0, 1.88, .815), (0, 1.755, .905)], [.085, .06, .05], mau, .035)
    for s in (-1, 1):
        K.cau((s * .028, 1.915, .69), (.056, .088, .09), mau, .035)
    K.cau((0, 1.742, .925), (.058, .052, .058), mau, .022)
    K.cau((0, 1.700, .895), (.036, .027, .040), mau, .015)
    for s in (-1, 1):
        K.ong([(s * .052, 1.716, .945), (s * .055, 1.728, .885), (s * .052, 1.748, .848)], [.0085, .0085, .005], mau, .006, cat=True)      # khe miệng
        K.cau((s * .038, 1.758, .968), (.014, .020, .014), mau, .006, cat=True)                                                              # lỗ mũi
        # mắt: gờ mí nổi, tròng vẽ
        K.cau((s * .066, 1.985, .70), (.027, .030, .034), mau, .016)
        # tai dựng nhọn
        K.ong([(s * .048, 2.065, .625), (s * .068, 2.135, .605), (s * .074, 2.20, .60)], [.031, .025, .006], mau, .018, det=.7)
        K.ong([(s * .058, 2.095, .635), (s * .072, 2.15, .622), (s * .074, 2.182, .612)], [.012, .010, .003], mau, .006, cat=True)
        # chân trước: bắp, cẳng, đầu gối, ống, khớp cổ chân
        x = s * .122
        K.ong([(x * .95, 1.18, .30), (x, .97, .33)], [.094, .056], mau, .04)
        K.ong([(x, .97, .33), (x, .78, .336)], [.056, .040], mau, .018)
        K.cau((x, .765, .340), (.042, .052, .048), mau, .016)
        K.ong([(x, .76, .336), (x, .50, .330)], [.032, .031], mau, .012)
        K.cau((x, .475, .334), (.041, .044, .044), mau, .014)
        K.ong([(x, .47, .336), (x, .40, .357)], [.032, .038], mau, .012)
        K.ong([(x, .398, .358), (x, .335, .374)], [.045, .060], MONG, .004)
        # chân sau: đùi nở, ống gập khoeo
        x = s * .138
        K.ong([(x * .75, 1.23, -.40), (x, 1.02, -.33)], [.122, .078], mau, .085)
        K.ong([(x, 1.02, -.33), (x, .78, -.49)], [.078, .042], mau, .03)
        K.cau((x, .772, -.502), (.040, .058, .056), mau, .016)
        K.ong([(x, .762, -.492), (x, .48, -.455)], [.035, .032], mau, .014)
        K.cau((x, .46, -.452), (.040, .044, .044), mau, .014)
        K.ong([(x, .458, -.450), (x, .40, -.424)], [.032, .037], mau, .012)
        K.ong([(x, .398, -.422), (x, .335, -.408)], [.045, .058], MONG, .004)
    return K.luoi(15000 if gan else 3600)


def be_banh(L):
    """Bệ khung gỗ sơn đỏ, bốn bánh gỗ tròn đặc."""
    for s in (-1, 1):
        x = s * .21
        L.hop((x, .292, .0), (.085, .075, 1.46), GO_BE, .012)
        for sz in (-1, 1):
            L.ong([(x, .292, sz * .72), (x, .305, sz * .79), (x, .35, sz * .80), (x, .372, sz * .765)], [.038, .032, .022, .012], GO_BE, canh=8, muot=4)
        L.hop((x, .334, .0), (.02, .008, 1.40), VANG_NG, .002)
    for z in (-.415, .372):
        L.hop((0, .298, z), (.50, .062, .14), GO_BE, .01)
    for z in (-.56, .54):
        L.ong([(-.33, .142, z), (.33, .142, z)], [.02, .02], MONG, canh=8, muot=1)
        L.hop((0, .21, z), (.46, .10, .07), GO_BE, .01)
        for s in (-1, 1):
            L.xoay([(0, -.034), (.125, -.034), (.14, -.022), (.14, .022), (.125, .034), (0, .034)], (s * .305, .14, z), GO_BANH, seg=24, goc=quay(rz=PI / 2))
            L.cau((s * .345, .14, z), (.018, .036, .036), VANG_NG, seg=12)


def om_than(than_, tam, p):
    """Chiếu điểm p ra đúng da ngựa theo tia từ tam (trong thân): trả (điểm trên da, hướng ra)."""
    v, t = than_[0], than_[3]
    o, d = np.array(tam, float), np.array(p, float) - np.array(tam, float)
    d /= np.linalg.norm(d)
    a = v[t[:, 0]]
    e1, e2 = v[t[:, 1]] - a, v[t[:, 2]] - a
    h = np.cross(d, e2)
    det = (e1 * h).sum(1)
    tot = np.abs(det) > 1e-12
    f = np.where(tot, 1 / np.where(tot, det, 1), 0)
    s = o - a
    u = f * (s * h).sum(1)
    q = np.cross(s, e1)
    w = f * (q @ d)
    xa = f * (e2 * q).sum(1)
    trung = tot & (u >= -1e-6) & (w >= -1e-6) & (u + w <= 1 + 1e-6) & (xa > 1e-5)
    k = xa[trung].min() if trung.any() else np.linalg.norm(np.array(p, float) - o)
    return o + d * k, d


def day_dai_om(L, than_, tam_cua, duong, ngang, mau, n):
    """Dây da bản dẹt ôm sát thân: duong(u) là đường đi, ngang là véc tơ bề rộng; mỗi điểm được chiếu lên da."""
    ngang = np.array(ngang, float)

    def mat(noi_):
        def f(u, v):
            p = np.array(duong(u), float) + ngang * (v - .5)
            q, d = om_than(than_, tam_cua(u), p)
            return tuple(q + d * noi_)
        return f

    noi_ = .006 if L.gan else .011                       # bản nhẹ: da gộp mặt nên kê dây cao hơn
    L.tam(mat(noi_), n if L.gan else n * 2, 3, mau, day=.006, ra=(0, 0, 1))
    for v in (0, 1):
        L.ong([mat(noi_ + .002)(u, v) for u in np.linspace(0, 1, n)], [.0048] * n, VANG_NG, canh=5, muot=1)


def dai(L, tam, a, b, day, mau, n=28, dau=0.0, cuoi=2 * PI):
    """Dải ôm một vòng elip: tâm, hai bán trục a, b (véc tơ)."""
    tam, a, b = np.array(tam, float), np.array(a, float), np.array(b, float)
    ds = [tuple(tam + a * math.cos(t) + b * math.sin(t)) for t in np.linspace(dau, cuoi, L.so(n, n // 2))]
    L.ong(ds, [day] * len(ds), mau, canh=6, muot=2)
    return ds


def tua(L, p, dai_, mau, rong=.022, n=7):
    """Một túm tua rủ."""
    for i in range(n if L.gan else 3):
        a = i * 2 * PI / (n if L.gan else 3)
        L.ong([p, (p[0] + math.cos(a) * rong * .5, p[1] - dai_ * .5, p[2] + math.sin(a) * rong * .5), (p[0] + math.cos(a) * rong, p[1] - dai_, p[2] + math.sin(a) * rong)],
              [.007, .0055, .0025], mau, canh=4, muot=2)


def mat_mieng(L, s):
    """Mắt, lỗ mũi và đường miệng dựng thành khối riêng cho nét rõ (tô lên lưới thân thì nhoè)."""
    R = quay(.38, 0, 0)                                             # đuôi mắt xếch về phía tai
    L.cau((s * .0915, 1.986, .712), (.0085, .0150, .0235), MAT_TRANG, goc=R, seg=18)
    L.cau((s * .0975, 1.986, .718), (.0048, .0115, .0120), MONG, goc=R, seg=14)
    L.cau((s * .1015, 1.990, .722), (.0016, .0028, .0028), (248, 244, 232, 1), seg=8)
    vong = lambda a: (s * (.0935 + .004 * math.sin(a)), 1.986 + .0165 * math.sin(a) * math.cos(.38) + .025 * math.cos(a) * math.sin(.38),
                      .712 + .025 * math.cos(a) * math.cos(.38) - .0165 * math.sin(a) * math.sin(.38))
    L.ong([vong(a) for a in np.linspace(0, PI, 13)], [.0045] * 13, MONG, canh=6, muot=2)             # mí trên đậm
    L.ong([vong(a) for a in np.linspace(PI, 2 * PI, 13)], [.0026] * 13, VIEN_MAT, canh=5, muot=2)
    L.cau((s * .040, 1.757, .972), (.009, .015, .008), MONG, goc=quay(0, s * .5, -s * .35), seg=10)    # lỗ mũi
    L.ong([(0, 1.712, .958), (s * .040, 1.716, .942), (s * .056, 1.728, .900), (s * .055, 1.746, .862)], [.0036, .0040, .0036, .0022], MONG, canh=5, muot=4)


def do_ngua(L, bom, yen, than_):
    be_banh(L)
    rng = np.random.default_rng(7)
    # yên: lòng yên cong, mũi yên và đuôi yên vểnh, viền lót
    lot = YEN_DO if yen == YEN_DEN else YEN_DEN

    def mat_yen(u, v):
        a, z = (u - .5) * 1.9, -.245 + .34 * v
        vong = 2 * v - 1
        r = .252 + .055 * vong ** 4 * math.cos(a) ** 2 + .018
        return (r * .98 * math.sin(a), 1.20 + r * math.cos(a), z)

    L.tam(mat_yen, 18, 14, yen, day=.022, ra=(0, 1, 0))
    for v in (0, 1):
        vien = [mat_yen(u, v) for u in np.linspace(0, 1, 15)]
        L.ong(vien, [.017] * 15, lot, canh=8, muot=2)
    for u in (0, 1):
        L.ong([mat_yen(u, v) for v in np.linspace(0, 1, 11)], [.011] * 11, VANG_NG, canh=6, muot=2)
    for z, h, huong in ((.07, .125, 1), (-.22, .095, -1)):
        def mom(u, v, z=z, h=h, huong=huong):           # tấm dày cong, chân ôm lòng yên, đỉnh vểnh
            a = (u - .5) * 1.5
            chan = mat_yen(.5 + a / 1.9, (z + .245) / .34)
            cao = h * math.cos(a / 1.5 * PI) ** .7 if abs(a) < .75 else 0.0
            return (chan[0] * (1 - .35 * v), chan[1] - .01 + cao * v, z + huong * .035 * v * v)
        L.tam(mom, 13, 6, yen, day=.05, ra=(0, 0, huong))
        L.ong([mom(u, 1) for u in np.linspace(0, 1, 15)], [.014] * 15, VANG_NG, canh=6, muot=2)
        dinh = mom(.5, 1)
        L.cau((dinh[0], dinh[1] + .012, dinh[2]), (.03, .022, .026), yen, seg=12)
    # đai bụng và đai ngực: dây da ôm liền thân, túm tua giữa ngực
    tam_bung = (0, 1.19, .06)
    day_dai_om(L, than_, lambda u: tam_bung, lambda u: (.3 * math.sin(u * 2 * PI), 1.19 + .3 * math.cos(u * 2 * PI), .06), (0, 0, .05), DO_TUA, L.so(41, 25))

    def duong_nguc(u):
        a = (u - .5) * PI                       # từ sườn trái vòng trước ngực sang sườn phải
        return (.34 * math.sin(a), 1.30 - .19 * math.cos(a) ** 2, .14 + .52 * math.cos(a))

    day_dai_om(L, than_, lambda u: (0, 1.26, .16), duong_nguc, (0, .05, 0), DO_TUA, L.so(37, 19))
    giua = om_than(than_, (0, 1.26, .16), duong_nguc(.5))[0]
    L.cau((0, giua[1], giua[2] + .014), .03, VANG_NG, seg=12)
    tua(L, (0, giua[1] - .02, giua[2] + .03), .15, VANG_TUA, .035, 10)
    # vòng cổ thếp vàng đeo nhạc
    tam, a, b = (0, 1.50, .475), (.118, 0, 0), (0, -.085, .128)
    ds = dai(L, tam, a, b, .021, VANG_NG, 32)
    dai(L, (0, 1.535, .497), (.108, 0, 0), (0, -.08, .118), .008, DO_TUA, 28)
    for p in ds[1:-1:3]:
        if p[2] > .45:
            L.cau((p[0] * 1.08, p[1] - .035, p[2] + .012), .022, VANG_NG, seg=10)
    # dàm cương: vòng mõm, dây má, dây trán, dây cằm, cương vòng về yên
    dai(L, (0, 1.80, .868), (.066, 0, 0), (0, .048, .048), .0105, VANG_NG, 24)
    dai(L, (0, 2.028, .655), (.098, 0, 0), (0, .058, .070), .0095, VANG_NG, 28, -.2, PI + .2)
    for s in (-1, 1):
        L.ong([(s * .062, 1.80, .868), (s * .082, 1.865, .80), (s * .097, 1.925, .715), (s * .101, 1.975, .662), (s * .082, 2.055, .615)], [.0095] * 5, VANG_NG, canh=6, muot=4)
        L.cau((s * .068, 1.80, .87), .017, VANG_NG, seg=8)
        L.cau((s * .102, 1.93, .708), .016, VANG_NG, seg=8)
        mat_mieng(L, s)
        L.ong([(s * .068, 1.775, .87), (s * .15, 1.65, .66), (s * .19, 1.52, .36), (s * .13, 1.50, .14), (s * .05, 1.545, .10)], [.0085] * 5, DO_TUA, canh=6, muot=6)
        tua(L, (s * .07, 1.765, .87), .20, VANG_TUA if s < 0 else DO_TUA, .022, 6)
    # bờm rủ hai bên gáy, chỏm trán
    co = noi(CO_DS)
    so = L.so(96, 30)
    for i in range(so):
        t = i / (so - 1)
        r = float(np.interp(t, np.linspace(0, 1, 4), CO_R))
        p = co(.06 + .94 * t)
        q = co(min(1.0, .06 + .94 * t + .02))
        h = np.array(q) - np.array(co(max(0.0, .06 + .94 * t - .02)))
        h /= np.linalg.norm(h)
        sau = np.cross((1.0, 0, 0), h)                                   # ra phía gáy
        sau /= np.linalg.norm(sau)
        if sau[2] > 0:
            sau = -sau
        goc_ = np.array(p) + sau * r * .93
        s = 1 if i % 4 else -1                                           # phần lớn rủ về một bên
        dai_ = (.17 + .09 * rng.random()) * (1 - .35 * t)
        x = s * (.02 + r * .55 + .02 * rng.random())
        ds = [tuple(goc_), tuple(goc_ + sau * .028 + (s * r * .42, -.02, 0)), (x * 1.15, goc_[1] - dai_ * .55, goc_[2] - .012 + .03 * rng.random()),
              (x * 1.05, goc_[1] - dai_, goc_[2] + .015 * rng.random())]
        L.ong(ds, [.0105, .012, .0085, .0025], bom, canh=5, muot=3)
    for i in range(L.so(14, 6)):
        x = (i / 13 - .5) * .09
        L.ong([(x * .3, 2.085, .615), (x * .8, 2.105, .69), (x * 1.3, 2.05, .755), (x * 1.6, 1.985 + .02 * rng.random(), .77)], [.009, .01, .007, .002], bom, canh=5, muot=3)
    # đuôi dài có bầu bọc gấm đỏ
    for i in range(L.so(60, 20)):
        a, k = rng.random() * 2 * PI, rng.random() ** .5
        dx, dz = math.cos(a) * k, math.sin(a) * k
        L.ong([(dx * .025, 1.36, -.655), (dx * .05, 1.34 + dz * .02, -.75), (dx * .085, 1.05, -.775 + dz * .035), (dx * .10, .72 + .05 * dz, -.735 + dz * .045),
               (dx * .075, .50 + .16 * rng.random(), -.70 + dz * .05)], [.012, .013, .012, .009, .002], bom, canh=5, muot=4)
    L.ong([(0, 1.335, -.61), (0, 1.375, -.675), (0, 1.335, -.745)], [.052, .058, .044], DO_TUA, canh=12, muot=4)
    dai(L, (0, 1.366, -.70), (.062, 0, 0), (0, .044, -.04), .008, VANG_NG, 20)
    tua(L, (0, 1.30, -.765), .10, VANG_TUA, .03, 9)
    # quấn cổ chân: vành gấm đỏ viền vàng và tua
    for x, z in ((-.122, .333), (.122, .333), (-.138, -.453), (.138, -.453)):
        L.xoay([(.040, .505), (.052, .53), (.047, .585), (.040, .60)], (x, 0, z), DO_TUA, seg=16)
        for y in (.53, .585):
            L.vong((x, y, z), .049, .049, .0055, VANG_NG, n=L.so(20, 10), canh=5)
        s = 1 if x > 0 else -1
        tua(L, (x + s * .052, .545, z), .095, VANG_TUA, .018, 6)


class Ngua:
    def __init__(self, mau, bom, yen):
        self.mau, self.bom, self.yen = mau, bom, yen

    def luoi(self, gan):
        a = than(gan, self.mau)
        b = Khoi(lambda L: do_ngua(L, self.bom, self.yen, a)).luoi(gan)
        return (np.concatenate([a[0], b[0]]).astype(np.float32), np.concatenate([a[1], b[1]]).astype(np.float32),
                np.concatenate([a[2], b[2]]).astype(np.uint8), np.concatenate([a[3], b[3] + len(a[0])]))


def tranh_yem():
    """Tấm phủ lưng: nền gấm đỏ sẫm, rồng thêu chỉ vàng, diềm vàng. Nửa dưới tranh là sườn trái, nửa trên lật lại cho sườn phải."""
    import os
    from PIL import Image
    from scipy import ndimage
    w, h = 400, 520                          # mép trên là sống lưng, mép dưới là gấu tấm phủ
    v = Ve(w, h, 0)
    rong(v, [(284, 300), (224, 235), (146, 268), (100, 345), (150, 420), (244, 398), (302, 430), (336, 382)], 26, chan_o=(.2, .56))
    for y in (h - 16, h - 34):
        v.net([(8, y), (w / 2, y), (w - 8, y)], 4.5, 4.5, 215)
    for x in (12, w - 12):
        v.net([(x, 0), (x, h / 2), (x, h - 16)], 5, 5, 215)
    for i in range(9):
        v.xoan(36 + i * 41, h - 52, 11, 1 if i % 2 else -1, i * .7, 180, .22, 1.3)
    m = v.mang()
    gy, gx = np.gradient(ndimage.gaussian_filter(m, 1.0))
    n = np.dstack([-gx * 7, gy * 7, np.ones_like(m)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L_ = np.array((-.42, .66, .62)); L_ /= np.linalg.norm(L_)
    vang = np.array((214, 160, 48), float) * (.45 + .8 * np.clip(n @ L_, 0, 1))[..., None]
    gam = np.random.default_rng(3).random((h, w))
    do = np.array((108, 14, 20), float) * (.9 + .2 * ndimage.gaussian_filter(gam, 1.2))[..., None]
    do *= (1 - .4 * np.clip(ndimage.gaussian_filter(m, 4) * 2 - m, 0, 1))[..., None]
    t = np.clip((m - .12) / .16, 0, 1)[..., None]
    nua = do * (1 - t) + vang * t
    nua[h - 12:] = np.array((196, 142, 40), float)
    ca = np.clip(np.vstack([nua[::-1], nua]), 0, 255).astype(np.uint8)
    ra = os.path.join(T.GOC, 'art', 'den-thanh', 'yem-ngua.webp')
    Image.fromarray(ca, 'RGB').save(ra, 'WEBP', quality=80, method=6)
    print('yem-ngua', os.path.getsize(ra) // 1024, 'KB', flush=True)


def mon():
    tranh_yem()
    return {'ngua_hong': Ngua(DO_SON, (226, 218, 198, 0), YEN_DEN), 'ngua_bach': Ngua(TRANG, (176, 150, 112, 0), YEN_DO)}


if __name__ == '__main__':
    tranh_yem()
