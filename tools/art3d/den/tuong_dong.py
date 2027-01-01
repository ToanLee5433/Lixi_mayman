# Tượng đồng thếp vàng Thiền sư Dương Không Lộ trong tủ kính trước cửa cung cấm (pho mới cung tiến, khách lễ nhìn thấy).
# Đo theo ảnh VTC News 2024 (chính diện) và phatgiao.org.vn: sư cạo đầu, ngồi buông chân, tai dài liền khối,
# áo cà sa giao lĩnh, nếp chữ U giữa hai gối, tay phải nâng ngang bụng, tay trái đặt trên gối trái.
# Pho gỗ đàn hương trong cung cấm không dựng: không có ảnh nào công khai.
# Đơn vị mét, gốc ở giữa mặt đế, tượng nhìn về +z.
import math, types
import numpy as np
from nen import *
from tuong import Nan, ban_tay, duong, tai_phat, _noi, loang

VANG_T = (238, 184, 72, 2)       # thếp vàng đồng
VANG_S = (224, 166, 60, 2)       # khe nếp, mí, mày
VANG_N = (150, 94, 30, 2)        # lòng mắt, khe môi
MOI_T = (230, 166, 66, 2)
NEP = (246, 198, 92, 2)          # nẹp áo


def nuong(K, v, n, c):
    """Đồng thếp mới: chỉ hơi sẫm trong khe kín, không mòn lộ sơn."""
    p = v + K.lo.astype(np.float32)
    f0 = _noi(K.f, K.lo, K.v, p)
    che = 0
    for h, w in ((.006, .4), (.015, .34), (.034, .26)):
        che = che + w * np.clip((h - (_noi(K.f, K.lo, K.v, p + n * h) - f0)) / h, 0, 1)
    sang = np.clip(1.02 - che * .52 + .035 * loang(p * 4), .5, 1.08)
    out = c.astype(float)
    out[:, :3] *= sang[:, None]
    return np.clip(out, 0, 255).astype(np.uint8)


def khoi_moi(lo, hi, v, mem=0.0):
    K = Nan(lo, hi, v)
    K.bang = [VANG_T]
    K.nuong = True
    K.min_ = mem
    K._nuong = types.MethodType(nuong, K)
    return K


def dau(gan):
    """Đầu sư: mặt theo ảnh pho đồng. Trả (khối đầu, nét kẻ)."""
    K = khoi_moi((-.14, .675, -.135), (.14, 1.035, .135), .0024 if gan else .0045, .6)
    # sọ cạo, trán cao; mặt đầy, cằm tròn
    K.cau((0, .900, -.008), (.087, .105, .098), VANG_T, .02)
    K.cau((0, .853, .010), (.078, .078, .080), VANG_T, .03)
    K.cau((0, .925, .022), (.068, .058, .070), VANG_T, .03)
    for s in (-1, 1):
        K.cau((s * .034, .838, .052), (.036, .042, .040), VANG_T, .028)      # má
        K.cau((s * .029, .812, .024), (.037, .036, .046), VANG_T, .032)      # hàm
    K.cau((0, .787, .064), (.027, .021, .025), VANG_T, .024)                 # cằm
    # cổ ba ngấn
    K.ong([(0, .83, -.018), (0, .69, -.022)], [.047, .060], VANG_T, .018)
    for y in (.748, .728):
        K.nep([(math.cos(a) * .055, y - .006 * math.sin(a), math.sin(a) * .055 - .021) for a in np.linspace(0, 2 * PI, 48)], .0032, .0026)
    # mũi: sống thẳng, đầu tròn, cánh mũi
    K.ong([(0, .902, .084), (0, .872, .097), (0, .849, .108)], [.0055, .0075, .0105], VANG_T, .012)
    for s in (-1, 1):
        K.cau((s * .0115, .8455, .096), (.0085, .0072, .0085), VANG_T, .008)
        K.cau((s * .0062, .8385, .101), (.0036, .0024, .0045), VANG_N, .002, son=True)
    # mắt: hốc nông, nhãn cầu, hai mí, mở nhìn thẳng hơi xuống. Nét kẻ dựng riêng cho sắc (như đầu sơn màu ở chùa).
    net = []
    for s in (-1, 1):
        K.cau((s * .035, .893, .098), (.026, .013, .010), VANG_T, .014, cat=True)
        K.cau((s * .034, .889, .074), (.022, .012, .018), VANG_T, .007)
        tren = [(s * x, y) for x, y in ((.015, .8885), (.024, .8956), (.036, .8968), (.047, .8938), (.056, .8890))]
        duoi = [(s * x, y) for x, y in ((.015, .8875), (.026, .8830), (.038, .8828), (.050, .8872))]
        may = [(s * x, y) for x, y in ((.008, .903), (.022, .913), (.040, .915), (.056, .908), (.065, .898))]
        K.nep(K.dan(tren, .0004), .0028, -.0024)
        K.nep(K.dan(duoi, .0002), .0022, -.0013)
        K.nep(K.dan(may), .0034, -.0026)
        net += [(tren, .0006, (.0007, .0015, .0007), (142, 88, 28, 4)), (duoi, .0004, (.0004, .0008, .0004), (186, 128, 44, 4)),
                (may, .0002, (.0006, .0019, .0005), (168, 112, 36, 4)),
                ([(s * .0332, .8898), (s * .0358, .8898)], -.0006, (.0042, .0042), (150, 94, 30, 4))]
    # nhân trung, môi khép mỉm cười
    K.nep(K.dan([(0, .834), (0, .826)]), .0025, .0015)
    for s in (-1, 1):
        tren = K.dan([(s * x, y) for x, y in ((0, .8195), (.008, .8225), (.017, .8205), (.029, .8200))])
        K.nep(tren, .0034, -.0026)
        duoi = K.dan([(s * x, y) for x, y in ((0, .8080), (.012, .8088), (.023, .8145))])
        K.nep(duoi, .0045, -.0032)
        khe = [(s * x, y) for x, y in ((0, .8145), (.013, .8140), (.024, .8162), (.032, .8208))]
        K.nep(K.dan(khe), .0019, .0017)
        net.append((khe, .0004, (.0011, .0012, .0005), (150, 90, 30, 4)))
    duong_net = [(K.dan(ds, lech, 10), r, mau) for ds, lech, r, mau in net]

    def ve(L):
        for ds, r, mau in duong_net:
            L.ong(ds[::1 if L.gan else 5] + ([] if L.gan else [ds[-1]]), list(r), mau, canh=L.so(6, 4), muot=1, det=.7)

    return K, Khoi(ve)


def tai(gan, ben):
    """Tai dùng chung của tượng chùa Keo (tuong.tai_phat, đã soát): thu về cỡ đầu pho này, thếp vàng."""
    E = tai_phat(types.SimpleNamespace(kim=.3, thay={}), ben)
    E.thay = {T.DA: VANG_T}
    E.che_mat = .3
    E._nuong = types.MethodType(nuong, E)
    v, n, c, t = E.luoi(1900 if gan else 420)
    v = (v - np.array((0, 1.545, -.008), np.float32)) * .50 + np.array((0, .889, -.008), np.float32)
    v[:, 0] -= ben * .004                    # áp sát đầu thêm một chút
    return v.astype(np.float32), n, c, t


def than(gan):
    K = khoi_moi((-.37, -.01, -.22), (.37, .76, .33), .0055 if gan else .0105, .7)
    V = VANG_T
    # hông, lưng, ngực, vai
    K.cau((0, .30, -.055), (.175, .095, .125), V, .04)
    K.ong([(0, .31, -.05), (0, .50, -.045), (0, .62, -.04)], [.118, .112, .118], V, .05, det=.72)
    K.cau((0, .555, -.025), (.162, .120, .092), V, .05)
    K.ong([(-.178, .628, -.038), (0, .660, -.040), (.178, .628, -.038)], [.060, .072, .060], V, .05, det=.88)
    K.ong([(0, .69, -.028), (0, .73, -.024)], [.062, .052], V, .03)
    for s in (-1, 1):
        vai, khuyu = (s * .212, .615, -.04), (s * .262, .405, -.025)
        K.ong([vai, (s * .248, .51, -.04), khuyu], [.062, .060, .060], V, .03)
        # đùi, ống chân buông, mũi hài
        K.ong([(s * .085, .285, -.03), (s * .158, .298, .165)], [.082, .068], V, .04)
        K.ong([(s * .158, .290, .170), (s * .150, .06, .185)], [.062, .058], V, .035)
        K.cau((s * .120, .028, .232), (.042, .026, .060), V, .012)
    # thân áo phủ giữa hai chân và xoè ở gấu
    K.ong([(0, .27, .060), (0, .18, .085), (0, .05, .100)], [.105, .130, .180], V, .045, det=.55)
    for s in (-1, 1):
        K.ong([(s * .16, .27, .02), (s * .235, .14, .02), (s * .275, .035, .03)], [.075, .078, .072], V, .04)
        K.ong([(s * .10, .05, -.02), (s * .28, .03, .00)], [.07, .055], V, .05)
    # cẳng tay và tay áo rộng rủ xuống
    phai, trai = (-.128, .398, .124), (.186, .398, .118)
    K.ong([(-.262, .405, -.025), (-.215, .382, .062), phai], [.060, .050, .034], V, .02)
    K.ong([(.262, .405, -.025), (.238, .405, .055), trai], [.060, .048, .032], V, .02)
    # thân áo và tay áo liền một khối, không hở nách; lòng đùi phủ kín
    for s in (-1, 1):
        K.ong([(s * .150, .56, -.055), (s * .185, .44, -.045), (s * .175, .32, -.03)], [.058, .074, .076], V, .045, det=.68)
        K.ong([(s * .255, .40, -.01), (s * .205, .30, .045), (s * .150, .25, .07)], [.060, .064, .055], V, .035, det=.8)
    K.cau((0, .268, .060), (.150, .052, .11), V, .045)
    K.ong([(0, .26, .118), (0, .16, .128), (0, .05, .142)], [.100, .120, .165], V, .04, det=.38)
    for s, cuoi in ((-1, phai), (1, trai)):
        ds = duong([(s * .262, .41, -.02), (s * .260, .30, .03), (s * .245, .17, .05), (s * .232, .085, .055)], 6)
        K.ong(ds, list(np.linspace(.055, .022, len(ds))), V, .03, det=.75)
        K.ong([cuoi, (s * .232, .27, .085), (s * .236, .15, .075)], [.030, .026, .014], V, .025)
    # cửa tay áo
    for cuoi, huong in ((phai, (.085, .012, .06)), (trai, (-.05, -.006, .09))):
        h = dv(huong); a = dv(np.cross(h, (0, 1, 0))); b = np.cross(h, a)
        vong = [tuple(np.array(cuoi) + (a * math.cos(t) + b * math.sin(t)) * .033) for t in np.linspace(0, 2 * PI, 40)]
        K.ong(vong, .006, NEP, .003)
    # ---------- y phục ----------
    # cổ áo trong hình chữ V hai lớp, rồi vạt cà sa trái đè sang phải
    for s in (-1, 1):
        for lech, sau in ((0.0, -.0052), (.022, -.0038)):
            ds = K.dan([(s * (.052 + lech), .727), (s * (.038 + lech * .8), .678 - lech * .3), (s * .012, .628 - lech), (-.004 * s, .612 - lech)])
            K.nep(ds, .0052, sau)
            K.son_ong(ds, .0042, NEP)
    vat = K.dan([(.105, .70), (.082, .63), (.045, .55), (-.01, .47), (-.075, .40), (-.125, .365)], 0, 12)
    K.dai(vat, .014, -.0085)
    K.son_ong(vat, .0095, NEP)
    K.nep([(x + .022, y - .004, z) for x, y, z in vat], .006, .004)
    for lech in (.045, .085):
        K.nep(K.dan([(.105 + lech * .55, .68 - lech * .2), (.055 + lech * .75, .55 - lech * .35), (-.02 + lech, .45 - lech * .35), (-.06 + lech, .40 - lech * .25)], 0, 10), .0065, -.0048)
    for lech in (0.0, .05):
        K.nep(K.dan([(-.11 - lech * .6, .66 - lech), (-.085 - lech * .4, .57 - lech), (-.10 - lech * .3, .47 - lech * .8)], 0, 10), .007, -.004)
    # đai áo
    dai = K.dan([(-.16, .352), (-.08, .338), (0, .334), (.08, .338), (.16, .352)], 0, 12)
    K.dai(dai, .019, -.008)
    K.nep([(x, y + .022, z) for x, y, z in dai], .0045, .0035)
    K.nep([(x, y - .022, z) for x, y, z in dai], .0045, .0035)
    for s in (-1, 1):
        ds = K.dan([(s * .012, .318), (s * .020, .285), (s * .027, .255)], 0, 8)
        K.dai(ds, .011, -.007)
    # nếp chữ U mềm buông giữa hai gối, võng sâu như ảnh
    for y, rong, sau in ((.292, .105, .070), (.240, .122, .105), (.180, .126, .120), (.116, .124, .105)):
        ve = K.dan([(x, y - sau * math.cos(x / rong * PI / 2) ** 1.3 + sau * .42) for x in np.linspace(-rong, rong, 21)], 0, 6)
        K.nep(ve, .0115, -.0052)
        K.nep([(x, y_ - .022, z) for x, y_, z in ve], .0105, .0030)
    # nẹp gấu
    gau = K.dan([(-.30, .045), (-.17, .032), (-.06, .052), (.06, .052), (.17, .032), (.30, .045)], 0, 12)
    K.dai(gau, .012, -.006)
    K.son_ong(gau, .010, NEP)
    for s in (-1, 1):
        # nếp ống chân và nếp tay áo
        K.nep(K.dan([(s * .175, .285), (s * .205, .20), (s * .235, .075)], 0, 10), .009, -.006)
        K.nep(K.dan([(s * .135, .275), (s * .15, .17), (s * .145, .07)], 0, 10), .0075, .005)
        for lech in (0.0, .055, .105):
            K.nep(K.dan([(s * (.305 - lech * .25), .50 - lech), (s * (.262 - lech * .35), .455 - lech), (s * (.205 - lech * .3), .445 - lech * .9)], 0, 10), .0068, -.0042)
    return K


def hai_tay():
    """Tay phải (bên trái người xem) nâng ngang bụng, ngón khum; tay trái úp trên gối, ngón buông."""
    ra = []
    for K in (ban_tay((-.128, .400, .124), (.70, .30, .65), (-.1, 1.0, -.15), co=.5, ben=1, vong_=False, k=.94),
              ban_tay((.184, .398, .120), (-.14, -.30, .94), (0, -.95, -.30), co=.42, ben=-1, vong_=False, k=.94)):
        K.thay = {tuple(T.DA): VANG_T}
        K.nuong = False
        ra.append(K)
    return ra


class Tuong:
    S = .94

    def luoi(self, gan):
        khoi_dau, net = dau(gan)
        luoi_ = [khoi_dau.luoi(11000 if gan else 2600), net.luoi(gan), tai(gan, -1), tai(gan, 1), than(gan).luoi(13000 if gan else 3200)]
        luoi_ += [K.luoi(2000 if gan else 500) for K in hai_tay()]
        V, N, C, I, g = [], [], [], [], 0
        for v, n, c, t in luoi_:
            V.append(v * self.S); N.append(n); C.append(c); I.append(t + g); g += len(v)
        return np.concatenate(V), np.concatenate(N), np.concatenate(C), np.concatenate(I)


def mon():
    return {'tuong_thanh': Tuong()}
