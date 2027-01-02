# Tuyết Sơn (Thích Ca tu khổ hạnh), theo pho chùa Keo: ngồi trên núi đá, một gối co, hai tay chồng lên đầu gối,
# tì cằm lên tay, thân gầy trơ xương sơn trắng ngà, đầu trọc, mày đen rậm, môi son hơi cười, áo đỏ thếp vàng vắt qua gối.
# Chỉ đối chiếu ảnh (ho-so 02-tam-bao: tuyet-son-cheo-3, can-canh-4); px -> đơn vị: x = (px - 430) / 540, y = (1095 - py) / 540.
import math
import numpy as np
from scipy.spatial import cKDTree

import tuong
from tuong import duong
from tuong_cd import Luoi, tay_luoi
import ct_chung as C

PI = math.pi
NGA = (192, 174, 138, 1)              # sơn ngà cũ ngả nâu
NGA_KHE = (132, 102, 68, 1)
DA_NUI = (38, 44, 60, 1)
DA_XANH = (112, 142, 54, 1)
DA_BIEC = (40, 76, 80, 1)
DA_TRANG = (218, 212, 194, 1)
HOC = (78, 24, 36, 1)
AO = (130, 40, 24, 2)
DO = (134, 28, 24, 1)


def nui():
    """Bệ núi đá xanh đen loang rêu, có hốc."""
    N = C.khoi((-.84, -.04, -.52), (.84, .64, .58), .0082, min_=.9, mau_nen=DA_NUI)
    C.tron_da(N, 0, .16, 0, .66, .27, .40, DA_NUI, .040, 1.6)
    for x, y, z, rx, ry, rz in ((-.46, .14, .14, .22, .24, .22), (.44, .17, .10, .24, .22, .22), (-.16, .10, .32, .24, .18, .17),
                                (.20, .12, .30, .22, .20, .18), (-.38, .33, -.08, .24, .16, .24), (.36, .34, -.10, .24, .15, .24),
                                (.62, .06, .16, .14, .12, .14), (-.62, .07, .08, .14, .14, .16), (0, .30, -.16, .36, .17, .28)):
        C.tron_da(N, x, y, z, rx, ry, rz, DA_NUI, .046, 2.5, k=.018)
    for x, y, z, r in ((-.30, .17, .46, .042), (.08, .24, .47, .030), (.38, .12, .33, .038), (-.52, .22, .31, .028), (.52, .26, .27, .026), (-.05, .06, .47, .030), (-.18, .13, .49, .036), (.24, .08, .46, .030), (.44, .30, .24, .030), (-.44, .06, .36, .034)):
        N.cau((x, y, z), (r, r * .78, r * 1.5), HOC, .012, cat=True)
        N.cau((x, y, z - .04), (r * 1.25, r, r), HOC, .008, son=True)
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    N.f = (N.f + .008 * np.abs(C.nhieu(x, y, z, 2.6)) * (y < .40) - .003).astype(np.float32)      # gân đá, hốc lởm chởm
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    N.f = np.maximum(N.f, (0.0 - y).astype(np.float32))                          # đáy phẳng
    return N


MANG_DA = ([(x, y, rx, ry, q, DA_BIEC) for x, y, rx, ry, q in ((.50, .30, .17, .11, .3), (.36, .08, .13, .08, -.4), (-.46, .26, .10, .08, .6))]
           + [(x, y, rx, ry, q, DA_XANH) for x, y, rx, ry, q in ((-.57, .19, .070, .105, -.45), (-.38, .07, .060, .095, .25), (-.13, .24, .115, .052, .15), (.17, .05, .125, .055, -.1),
              (.31, .25, .062, .090, .4), (.52, .11, .085, .060, .6), (-.47, .37, .085, .040, -.25), (.55, .33, .070, .038, .5), (.02, .14, .050, .085, -.2), (-.25, .05, .070, .040, .3))]
           + [(x, y, rx, ry, q, HOC) for x, y, rx, ry, q in ((-.30, .17, .030, .045, .2), (.08, .23, .024, .034, -.3), (.38, .12, .028, .040, .1), (-.05, .06, .030, .022, 0), (-.46, .14, .022, .034, .4))]
           + [(x, y, rx, ry, q, DA_TRANG) for x, y, rx, ry, q in ((-.22, .33, .105, .030, -.2), (.30, .17, .070, .052, .3), (-.50, .07, .060, .045, 0), (.06, .10, .045, .075, .4))])


def mang_da(N):
    """Các mảng sơn xanh, biếc, trắng trên đá: mép gọn, ôm theo mặt đá."""
    G = np.gradient(N.f, N.v)

    def phap(p):
        i = np.clip(np.round((p - N.lo) / N.v).astype(int), 0, np.array(N.f.shape) - 1)
        g = np.array([G[k][tuple(i)] for k in range(3)])
        return g / (np.linalg.norm(g) + 1e-9)

    def ve(L):
        n = 16 if L.gan else 8
        for lop, (x, y, rx, ry, q, mau) in enumerate(MANG_DA):
            zc = N.truoc(x, y)
            if zc is None:
                continue
            cq, sq = math.cos(q), math.sin(q)
            V = [np.array((x, y, zc))]
            vong = (.34, .67, 1.0) if L.gan else (.6, 1.0)
            cao = (.018, .016, .011, -.004) if L.gan else (.019, .016, -.004)
            nang = [cao[0]]
            for j, f in enumerate(vong):
                for k in range(n):
                    a = 2 * PI * k / n
                    rr = .9 * f * (1 + .12 * math.sin(3 * a + x * 23) + .07 * math.sin(5 * a + y * 31))
                    u, w = rx * rr * math.cos(a), ry * rr * math.sin(a)
                    px, py = x + u * cq - w * sq, y + u * sq + w * cq
                    z = N.truoc(px, py)
                    V.append(np.array((px, py, zc - .05 if z is None else min(max(z, zc - .09), zc + .09))))
                    nang.append(cao[j + 1])
            Nm = np.array([phap(p) for p in V])
            V = np.array(V) + Nm * (np.array(nang) + .0004 * (lop % 5))[:, None]
            t = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]
            for j in range(len(vong) - 1):
                for k in range(n):
                    a0, a1 = 1 + j * n + k, 1 + j * n + (k + 1) % n
                    t += [(a0, a0 + n, a1 + n), (a0, a1 + n, a1)]
            L.them(V, Nm, t, mau, .75)

    return ve


def vien_do(A):
    """Mép lụa đỏ: dải dẹt đặt đúng lên mặt áo, khỏi chìm đứt khúc."""
    def ve(L):
        for thu, (d, r) in enumerate(A.gau):
            if thu == 2:                                          # mép vạt đùi khuất sau hai bàn chân
                continue
            P = []
            for x, y, z in duong([tuple(q) for q in d], 2):
                zs = A.truoc(x, y)
                P.append((x, y, (zs if zs is not None and -.02 < zs - z < .07 else z) + .005))
            P = np.array(P)
            for i in (0, 1, 2):                                   # làm mượt, khỏi răng cưa
                e = np.pad(P[:, i], 4, mode='edge')
                P[:, i] = np.convolve(e, np.ones(9) / 9, 'valid')
            buoc = 5 if L.gan else 14
            L.ong([tuple(q) for q in P[::buoc]] + [tuple(P[-1])], r * .56, DO, .8, canh=6, muot=3, det=.55)

    return ve


class Cu:
    """Nước sơn ngà cũ: loang vàng nâu, chỗ đậm chỗ nhạt, chỉ tô lên phần sơn da."""

    def __init__(self, p, loang=.34, san=0.0):
        self.khoi, self.loang, self.san = p, loang, san
        self.phu = [(Cu(q, loang, san), g, x) for q, g, x in getattr(p, 'phu', [])]

    def luoi(self, x):
        v, n, c, t = C.them_hat(self.khoi, x, self.khoi.luoi(x))
        c = c.copy()
        r, g, b = (c[:, i].astype(int) for i in range(3))
        da = (g > 80) & (b > 50) & (r - g < 60) & (r >= g) & (g >= b)
        a = np.clip(C.nhieu(v[:, 0], v[:, 1], v[:, 2], 1.5) * 1.3 - .05, 0, 1)[:, None] * self.loang
        toi = 1 - .12 * np.clip(C.nhieu(v[:, 0] + 3.1, v[:, 1], v[:, 2], 3.6) * 1.5, 0, 1)[:, None]
        moi = (c[:, :3] * (1 - a) + np.array((150, 114, 70)) * a) * toi
        sau = np.clip(1 - c[:, :3].astype(np.float32).mean(1) / np.mean(NGA[:3]), 0, 1)[:, None]      # kẽ sâu ám nâu
        k = np.clip(sau * 2.2, 0, .6)
        moi = moi * (1 - k) + np.array((146, 100, 56)) * k * (moi.mean(1, keepdims=True) / 104)
        moi = np.maximum(moi, np.array(NGA[:3]) * self.san * np.array((1.0, .96, .90)))                # rãnh không đọng thành đốm xám
        c[da, :3] = np.clip(moi[da], 0, 255).astype(np.uint8)
        if self.san:                                   # đốm tối do đổ bóng nướng sẵn: kéo về tối thiểu một màu da
            toi_ = (g > 30) & (b > 18) & (r - g < 62) & (r >= g) & (g >= b) & (c[:, 3] == NGA[3])
            san_ = np.array(NGA[:3]) * self.san * np.array((1.0, .96, .90))
            c[toi_, :3] = np.maximum(c[toi_, :3], san_).astype(np.uint8)
        return v, n, c, t


def net_ve(N, ds, r, nang):
    """Bóng rãnh vẽ thẳng lên mặt cho bản thưa, khỏi mất sườn và nếp trán khi giảm lưới."""
    def ve(L):
        for d in ds:
            diem = [(a, b, z + nang) for a, b in ((q[0], q[1]) for q in d) for z in [N.truoc(a, b)] if z is not None]
            if len(diem) > 2:
                L.ong(diem[::max(1, len(diem) // 3)] + diem[-1:], [r * .4, r, r * .4], NGA_KHE, .3, canh=4, muot=2)

    return ve


def than():
    """Thân trơ xương: xương đòn, xương ức, dẻ sườn, bụng lép; lưng còng."""
    N = C.khoi((-.52, .52, -.40), (.52, 1.62, .24), .0058, min_=.65, mau_nen=NGA)
    # hông và bụng lép
    N.cau((-.02, .70, -.10), (.23, .15, .17), NGA, .03)
    N.ong([(-.02, .74, -.10), (-.035, .94, -.105)], [.150, .112], NGA, .06)
    N.ong([(-.035, .86, -.15), (-.06, 1.10, -.165), (-.065, 1.28, -.16)], [.105, .135, .125], NGA, .07)      # lưng liền xuống eo
    # lồng ngực
    N.cau((-.055, 1.15, -.085), (.215, .255, .155), NGA, .05)
    N.cau((-.055, 1.30, -.115), (.235, .155, .150), NGA, .05)
    N.cau((-.065, 1.31, -.165), (.23, .165, .115), NGA, .08)                       # lưng gù
    # đôi vai xương nhô cao (pho thật vai ngang tai)
    N.ong([(-.055, 1.36, -.12), (-.17, 1.45, -.12), (-.27, 1.49, -.115)], [.070, .048, .040], NGA, .045)
    N.ong([(-.02, 1.36, -.12), (.09, 1.42, -.125), (.19, 1.43, -.12)], [.070, .046, .040], NGA, .045)
    N.cau((-.272, 1.486, -.11), .042, NGA, .03)
    N.cau((.192, 1.428, -.12), .040, NGA, .03)
    # lõm bụng và hõm dưới sườn
    N.cau((-.035, .90, .045), (.115, .105, .070), NGA, .04, cat=True)
    # dẻ sườn: từng cung nổi, rãnh sâu giữa hai xương
    N.suon = []
    for i in range(7):
        y0 = 1.275 - i * .052
        for s in (-1, 1):
            rong = .185 - .006 * max(0, i - 3) * 2
            ds = [(-.055 + s * x, y) for x, y in ((.022, y0), (.075, y0 - .012), (.130, y0 - .038), (rong, y0 - .078))]
            ve = N.dan(ds, 0.0, 12)
            N.nep(ve, .0085, -.0125)
            N.nep([(a, b - .025, c) for a, b, c in ve], .0085, .0125)
            N.son_ong([(a, b - .026, c) for a, b, c in ve], .0055, NGA_KHE)
            N.suon.append([(a, b - .026) for a, b, c in ve])
    N.nep(N.dan([(-.055, 1.335), (-.052, 1.18), (-.045, 1.04)]), .017, -.010)       # xương ức
    for s in (-1, 1):
        ve = N.dan([(-.055 + s * x, y) for x, y in ((.018, 1.335), (.09, 1.36), (.165, 1.41), (.23, 1.45))], 0.0, 12)
        N.nep(ve, .011, -.018)                                                   # xương đòn
        N.nep([(a, b + .034, c) for a, b, c in ve], .015, .016)
        N.suon.append([(a, b - .020) for a, b, c in ve])
    N.nep(N.dan([(-.15, .985), (-.10, .935), (-.04, .955), (.02, .94), (.08, .99)]), .012, -.009)   # bờ sườn
    N.cau((-.035, .875, N.truoc(-.035, .875) or 0), (.011, .014, .012), NGA_KHE, .004, cat=True)
    # sống lưng, xương bả vai
    for i in range(9):
        N.cau((-.06, .92 + i * .062, -.225 - .045 * math.sin(PI * min(i / 10 + .15, 1))), .017, NGA, .03)
    for s in (-1, 1):
        N.cau((-.065 + s * .115, 1.30, -.258), (.070, .095, .028), NGA, .045, quay=s * .35)
    # gân cổ và cổ
    N.ong([(-.045, 1.36, -.09), (.022, 1.51, .072)], [.066, .052], NGA, .035)
    for s in (-1, 1):
        N.ong([(.022 + s * .042, 1.505, .092), (-.05 + s * .02, 1.345, .025)], [.015, .014], NGA, .012)
    C.da_sang(N, NGA, 1.0)
    return N


def chi():
    """Tay chân khẳng khiu: khớp to, ống xương nhỏ."""
    N = C.khoi((-.72, .40, -.30), (.52, 1.55, .50), .0056, min_=.55, mau_nen=NGA)
    # hai tay: vai nhô cao -> bắp tay xuôi xuống khuỷu nhọn -> cẳng tay chếch lên tới cằm
    for vai, khuyu, co, ra in (((-.275, 1.485, -.11), (-.535, 1.185, .075), (-.062, 1.338, .264), (-1, -.35, -.25)),
                               ((.195, 1.425, -.12), (.425, 1.045, .060), (.112, 1.322, .254), (1, -.45, -.25))):
        vai, khuyu, co, ra = np.array(vai), np.array(khuyu), np.array(co), np.array(ra) / np.linalg.norm(ra)
        N.cau(vai, .044, NGA, .03)
        N.ong([vai, vai + (khuyu - vai) * .45, khuyu], [.046, .031, .034], NGA, .018)
        N.cau(khuyu, .037, NGA, .012)
        N.cau(co, .027, NGA, .012)                                                  # cổ tay ngậm kín gốc bàn tay
        N.ong([khuyu, khuyu + ra * .040], [.030, .012], NGA, .012)                   # mỏm khuỷu nhọn
        N.ong([khuyu, khuyu + (co - khuyu) * .30, khuyu + (co - khuyu) * .72, co], [.036, .036, .022, .019], NGA, .012)
        for a_, b_ in ((vai, khuyu), (khuyu, co)):                                   # rãnh gân dọc ống tay
            N.nep([tuple(a_ + (b_ - a_) * t + np.array((0, 0, .036))) for t in (.25, .5, .75)], .007, -.004)
    for goc_tay in ((.127, 1.327, .251), (-.082, 1.344, .261)):                      # bịt đầu hở của bàn tay
        N.cau(goc_tay, .030, NGA, .012)
    # chân co: đùi ra trước, ống chân thẳng xuống, bàn chân đặt trên đá
    N.ong([(-.07, .70, -.05), (.035, 1.235, .235)], [.085, .052], NGA, .02)
    N.cau((.035, 1.245, .245), .064, NGA, .015)
    N.nep([(.035, 1.17, .30), (.040, .64, .345)], .010, -.006)                      # sống ống chân
    # chân xếp bằng phía trong, bàn chân ló sang phải người xem
    N.ong([(.05, .66, -.06), (.40, .565, .13)], [.085, .052], NGA, .02)
    N.cau((.41, .565, .135), .058, NGA, .012)
    N.ong([(.40, .560, .14), (.24, .545, .17), (.14, .548, .262)], [.044, .030, .027], NGA, .012)
    C.da_sang(N, NGA, .8)
    return N


MOC = (132, 38, 30, 1)                  # móng đỏ nhạt
NGON = ((.074, .0150, .468), (.050, .0114, .473), (.031, .0106, .467), (.013, .0100, .458), (-.004, .0093, .446))


def ban_chan():
    """Hai bàn chân trần đủ ngón: chân co đặt trên đá, ngón chúc ra trước; chân xếp nằm ngang, ngửa lòng ra ngoài."""
    N = C.khoi((-.05, .43, .22), (.34, .69, .50), .0028, min_=.7, kim=.12, mau_nen=NGA)
    C.da_sang(N, NGA, .8)
    lien_co_chan(N, lambda v: np.where(v[:, 0] < .09, np.clip((v[:, 1] - .535) / .035, 0, 1), 0))

    def khe(a, b, r):                                  # rãnh tách hai ngón
        a, b = np.array(a, float), np.array(b, float)
        v = b - a

        def ham(x, y, z):
            t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1] + (z - a[2]) * v[2]) / (v @ v), 0, 1)
            return np.sqrt((x - a[0] - v[0] * t) ** 2 + (y - a[1] - v[1] * t) ** 2 + (z - a[2] - v[2] * t) ** 2) - r

        N.khoet(np.minimum(a, b) - r - .01, np.maximum(a, b) + r + .01, ham, .002)

    # chân co (chân phải của tượng): ngón cái ở phía trong, tức bên phải người xem
    N.cau((.040, .510, .305), (.030, .028, .032), NGA, .015)                              # gót
    N.ong([(.040, .522, .330), (.042, .506, .385), (.042, .500, .410)], [.031, .026, .022], NGA, .018)
    for x, r, z in NGON:
        goc = (.042 + (x - .040) * .62, .505, .392)
        N.ong([goc, (x, .501, z - .030), (x * 1.01, .493, z)], [r * 1.05, r, r * .92], NGA, .004)
    for (x0, r0, z0), (x1, r1, z1) in zip(NGON[:-1], NGON[1:]):
        m = (x0 - r0 + x1 + r1) / 2
        khe((m, .508, min(z0, z1) - .046), (m, .497, max(z0, z1) + .012), .0036)
    # chân xếp (chân trái): gót bên trái, ngón sang phải, lòng bàn chân quay ra, ngón cái ở trên
    N.ong([(.135, .548, .268), (.128, .548, .298)], [.028, .031], NGA, .012)
    N.cau((.128, .547, .306), (.036, .034, .030), NGA, .015)
    N.ong([(.140, .548, .310), (.190, .551, .320), (.222, .550, .322)], [.031, .029, .030], NGA, .018)
    N.cau((.224, .550, .320), (.030, .046, .024), NGA, .016)                              # ụ dưới các ngón
    N.cau((.180, .553, .354), (.030, .022, .016), NGA, .010, cat=True)                    # lõm gan bàn chân
    cot = ((.590, .0148, .292), (.566, .0114, .293), (.547, .0105, .289), (.529, .0098, .282), (.512, .0090, .272))
    for y, r, x in cot:
        N.ong([(.228, .550 + (y - .550) * .72, .322), (x - .026, y, .324), (x, y - .001, .322)], [r * 1.02, r, r * 1.04], NGA, .004)
    for (y0, r0, x0), (y1, r1, x1) in zip(cot[:-1], cot[1:]):
        m = (y0 - r0 + y1 + r1) / 2
        khe((min(x0, x1) - .044, m + (.550 - m) * .25, .331), (max(x0, x1) + .014, m, .330), .0035)
    return N


def tay():
    """Đôi bàn tay đan chồng lên đầu gối, ngón cụm rủ xuống, cằm tì lên trên (bàn tay liền khối của tuong_cd)."""
    return tuple(tay_luoi(goc, huong, phap, co=co, ben=ben, k=k, mau=NGA, w=.5) for goc, huong, phap, co, ben, k in TAY)


def _hat(L, tam, r, mau):
    n, m = (12, 7) if L.gan else (6, 4)
    a, b = np.linspace(0, 2 * PI, n, endpoint=False), np.linspace(-PI / 2, PI / 2, m)
    d = np.stack([np.outer(np.cos(b), np.cos(a)), np.outer(np.sin(b), np.ones(n)), np.outer(np.cos(b), np.sin(a))], 2).reshape(-1, 3)
    t = [q for j in range(m - 1) for i in range(n) for q in ((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n), (j * n + i, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))]
    L.them(tam + d * r, d, t, mau, .8)


def mong_chan(L):
    """Năm móng đỏ bầu dục, ôm mặt trên trước của đầu ngón chân co."""
    n = 12 if L.gan else 6
    d = np.array((0., .74, .67))
    ngang = np.array((1., 0., 0.))
    doc = np.cross(d, ngang)
    for x, r, z in NGON:
        tam = np.array((x * 1.01, .493, z))
        V, N_ = [tam + d * r * 1.10], [d]
        for g in (.24, .46):
            for k in range(n):
                t = 2 * PI * k / n
                h = d * math.cos(g) + (ngang * .78 * math.cos(t) + doc * math.sin(t)) * math.sin(g)
                h /= np.linalg.norm(h)
                V.append(tam + h * r * (1.09 if g < .35 else 1.03))
                N_.append(h)
        F = []
        for k in range(n):
            j = (k + 1) % n
            F += [(0, 1 + k, 1 + j), (1 + k, 1 + n + k, 1 + n + j), (1 + k, 1 + n + j, 1 + j)]
        V, N_ = np.array(V), np.array(N_)
        if np.cross(V[F[0][1]] - V[0], V[F[0][2]] - V[0]) @ d < 0:
            F = [(a_, c_, b_) for a_, b_, c_ in F]
        L.them(V, N_, F, MOC, .8)


def lien_co_chan(N, vung):
    """Hai mảnh chồng nhau ở cổ chân tô cùng một màu, khỏi thành đường nối."""
    goc = N._nuong

    def nuong(v, n, c):
        out = goc(v, n, c)
        w = np.where((c == np.array(NGA, c.dtype)).all(axis=1), vung(v), 0)[:, None]
        out[:, :3] = (out[:, :3] * (1 - w) + np.array(NGA[:3]) * w).astype(np.uint8)
        return out

    N._nuong = nuong


def ong_chan_dung(L):
    """Ống chân co liền một ống từ gối xuống bàn chân (mắt cá hơi phình), khỏi nối hai mảnh."""
    L.ong([(.035, 1.235, .25), (.037, 1.06, .275), (.038, .90, .30), (.039, .74, .308), (.040, .64, .313), (.040, .585, .315), (.040, .548, .317), (.040, .515, .320)],
          [.052, .041, .035, .029, .0275, .033, .030, .024], NGA, .8, canh=12, muot=4)


def sen_hong(L):
    """Bông sen hồng trên bệ đá, ngay trước cổ chân co."""
    tam = np.array((.048, .452, .438))
    for vong, (ra, cao, n, mau) in enumerate((((.074), .020, 9, (196, 104, 118, 1)), (.056, .036, 8, (214, 132, 142, 1)), (.034, .046, 6, (232, 172, 176, 1)))):
        for k in range(n):
            a = 2 * PI * (k + .5 * vong) / n
            d = np.array((math.cos(a), 0, math.sin(a) * .8))
            P = [tam + d * ra * .18, tam + d * ra * .62 + (0, cao * .38, 0), tam + d * ra * .92 + (0, cao * .8, 0), tam + d * ra + (0, cao * 1.12, 0)]
            L.ong([tuple(q) for q in P], [ra * .14, ra * .25, ra * .17, ra * .02], mau, .6, canh=6, muot=2, det=.6)
    L.hot(tuple(tam + (0, .026, 0)), .016, (206, 170, 80, 1), det=.25)


TAY = (((.110, 1.322, .258), (-1, -.30, .36), (0, -1, .16), .74, 1, 1.08), ((-.062, 1.340, .268), (1, -.20, .40), (0, -1, .18), .62, -1, 1.14))


def mong_tay(L):
    """Móng đỏ trên đầu các ngón tay, như pho thật."""
    for goc, huong, phap, co, ben, k in TAY:
        g, h = np.array(goc, float), np.array(huong, float) / np.linalg.norm(huong)
        n = np.array(phap, float)
        n = n - h * (n @ h)
        n /= np.linalg.norm(n)
        bb = np.cross(h, n)
        P = lambda dh, db, dn: g + (h * dh + bb * (db * ben) + n * dn) * k
        for off, dai, r0 in ((.0325, .086, .0118), (.0108, .096, .0122), (-.0108, .09, .0117), (-.0315, .072, .0104)):
            truoc, dau = P(.082 + dai * .72, off * 1.06, co * dai * .42), P(.082 + dai * (1 - co * .18), off * 1.08, co * dai * .7)
            d = (dau - truoc) / np.linalg.norm(dau - truoc)
            ra = -n - d * (-n @ d)
            ra /= np.linalg.norm(ra)
            nhac = ra * r0 * .66 * k
            L.ong([dau - d * .010 + nhac, dau + d * .001 + nhac * .9], [r0 * .34 * k, r0 * .30 * k], MOC, .8, canh=6, muot=2)



MEP_TREN = [(-.075, 1.238, .240), (-.052, 1.268, .312), (.030, 1.258, .340), (.100, 1.262, .300), (.112, 1.232, .232)]
MEP_DUOI = [(-.50, .478, .12), (-.40, .462, .32), (-.21, .470, .42), (-.075, .615, .405), (-.012, .87, .372), (.085, 1.04, .318)]


def _tam(A, B, song, sau, phong=0.0, n=170, ra=(0, 0, 1)):
    """Điểm rải đều trên tấm vải căng giữa hai đường mép (mẫu để đắp thành khối)."""
    A = np.array(duong([tuple(q) for q in A], 24), float)
    B = np.array(duong([tuple(q) for q in B], 24), float)
    u = np.linspace(0, 1, n)
    a = np.stack([np.interp(u, np.linspace(0, 1, len(A)), A[:, i]) for i in range(3)], 1)
    b = np.stack([np.interp(u, np.linspace(0, 1, len(B)), B[:, i]) for i in range(3)], 1)
    v = np.linspace(0, 1, n)[:, None, None]
    P = a[None] * (1 - v) + b[None] * v
    t = u[None, :]
    w = v[:, :, 0]
    gon = sau * np.sin(t * song * 2 * PI + 1.7 * w) * (.25 + .75 * np.sin(PI * np.minimum(.12 + .88 * w, 1) * .62))
    r = np.array(ra, float) / np.linalg.norm(ra)
    P = P + r[None, None, :] * (gon + phong * np.sin(PI * w))[:, :, None]
    return P.reshape(-1, 3), np.array(duong([tuple(q) for q in P[-1][::6]], 4), float)


def ao():
    T_, C_ = than(), chi()
    N = C.khoi((-.70, .40, -.46), (.70, 1.36, .56), .0068, min_=.75, kim=.6, mau_nen=AO)
    X, Y, Z = np.meshgrid(*N.X, indexing='ij')
    Q = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1).astype(np.float32)

    def lay(F):
        hi = F.lo + F.v * (np.array(F.f.shape) - 1)
        trong = ((Q >= F.lo) & (Q <= hi)).all(1)
        d = np.ones(len(Q), np.float32)
        d[trong] = tuong._noi(F.f, F.lo, F.v, Q[trong])
        return d.reshape(X.shape)

    def hop(d, k=.012, mau=None):
        a = N.f
        h = np.maximum(k - np.abs(a - d), 0) / k
        if mau is not None:
            N.nhan = np.where(d < np.minimum(a, .004), N._mau(mau), N.nhan).astype(N.nhan.dtype)
        N.f = (np.minimum(a, d) - h * h * k * .25).astype(np.float32)

    def khoet(d, k=.006):
        a, e = N.f, -d
        h = np.maximum(k - np.abs(a - e), 0) / k
        N.f = (np.maximum(a, e) + h * h * k * .25).astype(np.float32)

    def gan_tam(P, day, k=.012, mau=None):
        lo, hi = P.min(0) - .05, P.max(0) + .05
        trong = ((Q >= lo) & (Q <= hi)).all(1)
        d = np.ones(len(Q), np.float32)
        d[trong] = cKDTree(P).query(Q[trong], distance_upper_bound=.06, workers=2)[0].clip(0, .06) - day
        hop(d.reshape(X.shape), k, mau)

    def song_(ds, r):                                            # đường nổi: điểm rải dày theo đường cong
        P = np.array(duong([tuple(q) for q in ds], 60), float)
        rr = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
        return P, rr

    def ong_(ds, r, k=.014, mau=None, cat=False):
        P, rr = song_(ds, r)
        lo, hi = P.min(0) - .08, P.max(0) + .08
        trong = ((Q >= lo) & (Q <= hi)).all(1)
        d = np.ones(len(Q), np.float32)
        kc, i = cKDTree(P).query(Q[trong], workers=2)
        d[trong] = kc - rr[i]
        if cat:
            khoet(d.reshape(X.shape))
        else:
            hop(d.reshape(X.shape), k, mau)

    N.gau = []
    goc = np.arctan2(X + .03, Z + .08)
    eo = .858 + .016 * np.sin(goc * 3 + .6)
    # quấn sát eo và hông: bám theo thân, dày vừa một lớp vải
    hop(np.maximum(np.maximum(lay(T_) - .022, Y - eo), .50 - Y), .012)
    # đùi và bắp chân xếp trong lớp váy; chừa ống chân co và hai bàn chân
    ho = np.maximum(np.maximum(.225 - Z, Y - 1.02), 1.0 * (X > .30) * (Z - .17))
    chan = np.where((Z > .225) & (Y < 1.02), 1.0, -1.0)
    hop(np.maximum(np.maximum(lay(C_) - .024, Y - .80), chan * .02), .012)
    # vải dồn trên đá quanh chỗ ngồi
    hop((np.sqrt(((X + .05) / .36) ** 2 + ((Y - .52) / .115) ** 2 + ((Z + .06) / .27) ** 2) - 1) * .11, .03)
    hop((np.sqrt(((X - .20) / .24) ** 2 + ((Y - .51) / .075) ** 2 + ((Z - .04) / .20) ** 2) - 1) * .07, .03)
    # vạt sau: vải đổ thẳng từ cạp xuống đá, nếp dọc (không phình thành từng khoanh)
    h = np.clip((eo - Y) / .37, 0, 1)
    rx, rz = .166 + .20 * h ** 1.4, .140 + .14 * h ** 1.4
    lon = np.arctan2(X + .045, Z + .075)
    gon = .060 * np.sin(lon * 15 + 2.5 * np.sin(Y * 11)) * (.25 + .75 * h) + .03 * np.sin(lon * 7 + 1)
    q = np.sqrt(((X + .045) / rx) ** 2 + ((Z + .075) / rz) ** 2)
    hop(np.maximum(np.maximum((q - 1 - gon) * .14, Y - eo), np.maximum(.47 - Y, Z + .02)), .016)
    # chỏm vải trùm đầu gối
    ong_([(.036, 1.243, .246), (.026, 1.175, .262), (.005, 1.08, .29)], [.074, .064, .050], .014)
    # tấm áo đổ từ gối xuống bên trái người xem
    P1, gau1 = _tam(MEP_TREN, MEP_DUOI, 4.2, .022, .030)
    gan_tam(P1, .0135)
    gan_tam(P1 + np.array((0, 0, -.016)), .012)                      # lớp lót sau, khỏi hở khe
    P2, gau2 = _tam([(-.070, 1.245, .235), (-.085, 1.20, .17)], [(-.50, .478, .11), (-.34, .52, -.06)], 1.8, .018, .03, n=120, ra=(-.8, 0, .6))
    gan_tam(P2, .0135)
    # vạt phủ đùi bên phải
    P3, gau3 = _tam([(-.16, .87, .08), (.02, .865, .115), (.17, .855, .06)], [(-.12, .52, .22), (.10, .575, .215), (.40, .55, .11)], 2.5, .016, .030, n=100)
    gan_tam(P3, .0125)
    # nếp xuôi từ gối: gờ nổi rõ, giữa hai gờ khoét rãnh
    nep = [[(-.045, 1.262, .322), (-.11, 1.08, .372), (-.20, .84, .408), (-.31, .62, .405), (-.40, .49, .375)],
           [(.000, 1.262, .345), (-.035, 1.08, .385), (-.095, .86, .415), (-.15, .66, .45), (-.17, .50, .455)],
           [(.048, 1.255, .348), (.028, 1.10, .372), (-.005, .94, .392), (-.045, .78, .415), (-.06, .64, .432)],
           [(-.070, 1.235, .285), (-.16, 1.05, .30), (-.28, .82, .30), (-.41, .62, .25), (-.49, .50, .17)]]
    for i, d_ in enumerate(nep):
        ong_(d_, [.009, .016, .018, .015, .008], .012)
    # cạp váy cuộn sát bụng
    hop(np.maximum(lay(T_) - .040, np.abs(Y - eo + .004 + .006 * np.sin(goc * 9)) - .016), .008)
    # mép gấp: gấu cuộn viền đỏ, rủ lượn
    for g in (gau1, gau2, gau3):
        d_ = [tuple(q) for q in g]
        ong_(d_, [.015, .017, .015], .008)
        N.gau.append((d_, .0182))
    # lòng áo trải trên đá, mép lượn đỏ
    for x0, z0, x1, z1 in ((-.53, .17, -.07, .44), (.06, .37, .55, .15), (-.50, -.16, -.54, .16)):
        P, g = _tam([(x0 * .72, .545, z0 * .35), (x1 * .72, .545, z1 * .35)], [(x0, .455, z0 + .01), ((x0 + x1) / 2, .440, (z0 + z1) / 2 + .10), (x1, .455, z1 + .01)],
                    3.5, .016, n=100, ra=(0, 1, .25))
        gan_tam(P, .010)
        ong_(list(g), [.013, .016, .013], .006)
        N.gau.append((list(g), .0170))
    # lót đỏ dưới bàn chân co, khỏi hở khoảng tối
    hop((np.sqrt(((X - .035) / .125) ** 2 + ((Y - .458) / .024) ** 2 + ((Z - .375) / .095) ** 2) - 1) * .024, .012)
    N.gau.append(([(.035 + .120 * math.cos(a), .466, .375 + .090 * math.sin(a)) for a in np.linspace(-.1, PI + .1, 16)], .0095))
    # bịt khoảng tối giữa hai bàn chân
    for cx, cy, cz, rx, ry, rz in ((.098, .505, .262, .060, .058, .055), (-.015, .495, .265, .072, .052, .075)):
        hop((np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 + ((Z - cz) / rz) ** 2) - 1) * min(rx, ry, rz), .016)
    # gấu vạt sau viền đỏ
    d_ = [(-.045 + math.sin(a) * (.362 + .012 * math.sin(a * 9)), .478 + .016 * math.sin(a * 13), -.075 + math.cos(a) * (.276 + .012 * math.sin(a * 9))) for a in np.linspace(PI * .52, PI * 1.48, 26)]
    ong_(d_, [.012, .015, .012], .008)
    N.gau.append((d_, .0160))
    # không đè vào bụng, ngực trần phía trên cạp và không phủ bàn chân
    khoet(np.maximum(lay(T_) - .006, eo - .004 - Y), .004)
    khoet(lay(C_) - .004, .003)
    khoet(lay(ban_chan()) - .004, .003)
    return N


def dau_ts():
    D = C.dau(da=NGA, gay=.55, nhan=1.5, rong=.93, dai=1.0, ham=.92, ma=.98, go_ma=1.35, hoc=.55, mui=1.14, mieng=.96, cuoi=.88, day_moi=.88, mat_cup=True, bong_mat=1.0,
              thai_duong=0.0, giu_bong=.94, mo_mat=.5, may=(22, 16, 12, 0), may_sang=False, may_noi=.0045, tran_cung=True, ma_tao=1.0, cam_len=.016,
              may_diem=((.018, 1.589), (.040, 1.608), (.066, 1.617), (.094, 1.611), (.118, 1.594), (.132, 1.576), (.137, 1.562)), may_r=[.0062, .0094, .0108, .0094, .0056],
              may_day=2.9, may_cong=1.4, cam=1.16, co=.56, trong_mat=(204, 190, 156, 1), moi=(118, 36, 30, 1), co_day=((0, 1.47, -.02), (0, 1.43, -.052)),
              so=.83, chom=1.08, mat_cuoi=True, min_=.8)
    dat = C.xoay_quanh((0, 1.34, .04), quay=.30, cui=.12, nghieng=-.02, doi=(.040, -.016, .168), phong=1.07)
    return D, dat


def tuyet_son():
    D, dat = dau_ts()
    duoi, tren = tay()
    T, A, Nu = than(), ao(), nui()
    return [(Cu(C.Bien(D, dat), .18, .78), 17000, 2200), (Cu(T), 7000, 2000), (Cu(chi()), 5200, 800), (Cu(duoi[0]), True, False), (Cu(tren[0]), True, False),
            (Cu(ban_chan()), 5600, 600), (Cu(Luoi(ong_chan_dung)), True, False), (Luoi(sen_hong), True, False), (Luoi(mong_chan), True, False), (Luoi(mong_tay), True, False),
            (A, 13000, 1900), (Luoi(vien_do(A)), True, False),
            (Nu, 7200, 550), (Luoi(mang_da(Nu)), True, False),
            (C.Bien(C.Thua(net_ve(D, D.tran, .0042, .0050)), dat), False, True), (C.Thua(net_ve(T, T.suon, .0065, .0055)), False, True)]


MAU = {'tuyet_son': tuyet_son}
