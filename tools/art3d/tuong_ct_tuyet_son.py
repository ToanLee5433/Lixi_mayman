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
NGA = (212, 205, 178, 1)              # sơn trắng ngà bóng
NGA_KHE = (164, 142, 108, 1)
DA_NUI = (38, 44, 60, 1)
DA_XANH = (112, 142, 54, 1)
DA_BIEC = (40, 76, 80, 1)
DA_TRANG = (218, 212, 194, 1)
HOC = (78, 24, 36, 1)
AO = (150, 66, 24, 2)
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
    C.to_dom(N, DA_BIEC, .36, .9, .9)
    C.dap_mang(N, ((-.57, .19, .070, .105, -.45), (-.38, .07, .060, .095, .25), (-.13, .24, .115, .052, .15), (.17, .05, .125, .055, -.1), (.31, .25, .062, .090, .4),
                   (.52, .11, .085, .060, .6), (-.47, .37, .085, .040, -.25), (.55, .33, .070, .038, .5), (.02, .14, .050, .085, -.2), (-.25, .05, .070, .040, .3)), DA_XANH, .013)
    C.dap_mang(N, ((-.22, .33, .105, .030, -.2), (.30, .17, .070, .052, .3), (-.50, .07, .060, .045, 0), (.06, .10, .045, .075, .4)), DA_TRANG, .011)
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    N.f = np.maximum(N.f, (0.0 - y).astype(np.float32))                          # đáy phẳng
    return N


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
    for i in range(7):
        y0 = 1.275 - i * .052
        for s in (-1, 1):
            rong = .185 - .006 * max(0, i - 3) * 2
            ds = [(-.055 + s * x, y) for x, y in ((.022, y0), (.075, y0 - .012), (.130, y0 - .038), (rong, y0 - .078))]
            ve = N.dan(ds, 0.0, 12)
            N.nep(ve, .0085, -.0125)
            N.nep([(a, b - .025, c) for a, b, c in ve], .0085, .0125)
            N.son_ong([(a, b - .026, c) for a, b, c in ve], .0055, NGA_KHE)
    N.nep(N.dan([(-.055, 1.335), (-.052, 1.18), (-.045, 1.04)]), .017, -.010)       # xương ức
    for s in (-1, 1):
        ve = N.dan([(-.055 + s * x, y) for x, y in ((.018, 1.335), (.09, 1.36), (.165, 1.41), (.23, 1.45))], 0.0, 12)
        N.nep(ve, .011, -.018)                                                   # xương đòn
        N.nep([(a, b + .034, c) for a, b, c in ve], .015, .016)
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
    C.da_sang(N, NGA, .92)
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
    N.ong([(.035, 1.235, .25), (.038, .90, .30), (.040, .555, .315)], [.052, .036, .031], NGA, .012)
    N.nep([(.035, 1.17, .30), (.040, .64, .345)], .010, -.006)                      # sống ống chân
    N.cau((.040, .545, .315), .040, NGA, .012)
    # chân xếp bằng phía trong, bàn chân ló sang phải người xem
    N.ong([(.05, .66, -.06), (.40, .565, .13)], [.085, .052], NGA, .02)
    N.cau((.41, .565, .135), .058, NGA, .012)
    N.ong([(.40, .560, .14), (.24, .545, .17), (.14, .548, .262)], [.044, .030, .027], NGA, .012)
    return N


MOC = (178, 104, 90, 1)                 # móng đỏ nhạt
NGON = ((.074, .0150, .468), (.050, .0114, .473), (.031, .0106, .467), (.013, .0100, .458), (-.004, .0093, .446))


def ban_chan():
    """Hai bàn chân trần đủ ngón: chân co đặt trên đá, ngón chúc ra trước; chân xếp nằm ngang, ngửa lòng ra ngoài."""
    N = C.khoi((-.05, .43, .22), (.34, .64, .50), .0028, min_=.7, kim=.12, mau_nen=NGA)
    C.da_sang(N, NGA, .8)

    def khe(a, b, r):                                  # rãnh tách hai ngón
        a, b = np.array(a, float), np.array(b, float)
        v = b - a

        def ham(x, y, z):
            t = np.clip(((x - a[0]) * v[0] + (y - a[1]) * v[1] + (z - a[2]) * v[2]) / (v @ v), 0, 1)
            return np.sqrt((x - a[0] - v[0] * t) ** 2 + (y - a[1] - v[1] * t) ** 2 + (z - a[2] - v[2] * t) ** 2) - r

        N.khoet(np.minimum(a, b) - r - .01, np.maximum(a, b) + r + .01, ham, .002)

    # chân co (chân phải của tượng): ngón cái ở phía trong, tức bên phải người xem
    N.ong([(.040, .575, .314), (.040, .525, .318)], [.028, .030], NGA, .012)              # cổ chân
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
    """Đôi bàn tay chồng lên đầu gối, ngón cụm rủ xuống, cằm tì lên trên (bàn tay liền khối của tuong_cd)."""
    return (tay_luoi((.110, 1.322, .258), (-1, -.30, .36), (0, -1, .16), co=.74, ben=1, k=1.08, mau=NGA, w=.5),
            tay_luoi((-.062, 1.340, .268), (1, -.20, .40), (0, -1, .18), co=.62, ben=-1, k=1.14, mau=NGA, w=.5))


def _hat(L, tam, r, mau):
    n, m = (12, 7) if L.gan else (6, 4)
    a, b = np.linspace(0, 2 * PI, n, endpoint=False), np.linspace(-PI / 2, PI / 2, m)
    d = np.stack([np.outer(np.cos(b), np.cos(a)), np.outer(np.sin(b), np.ones(n)), np.outer(np.cos(b), np.sin(a))], 2).reshape(-1, 3)
    t = [q for j in range(m - 1) for i in range(n) for q in ((j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n), (j * n + i, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))]
    L.them(tam + d * r, d, t, mau, .8)


def mong_chan(L):
    """Năm móng đỏ nhạt trên ngón chân co, đắp nổi cho nét."""
    n = 10 if L.gan else 5
    for x, r, z in NGON:
        tam = np.array((x * 1.01, .4942 + r * 1.06, z - .006))
        V = [tam + (0, r * .22, 0)]
        V += [tam + (r * .62 * math.cos(2 * PI * k / n), -r * .10 - .12 * r * max(0, math.sin(2 * PI * k / n)), r * .90 * math.sin(2 * PI * k / n)) for k in range(n)]
        L.them(np.array(V), np.tile((0., 1., .15), (n + 1, 1)), [(0, 1 + (k + 1) % n, 1 + k) for k in range(n)], MOC, .8)


def chuoi(L):
    """Chuỗi hạt quấn một vòng quanh cổ tay trái người xem, một vòng rủ xuống trước gối."""
    goc = np.array((-.062, 1.340, .268))
    d = np.array((1, -.20, .40)) / np.linalg.norm((1, -.20, .40))
    c = goc + d * .012
    u = np.cross(d, (0, 0, 1))
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    for i in range(12 if L.gan else 6):
        a = i / (12 if L.gan else 6) * 2 * PI
        _hat(L, c + (u * math.cos(a) + v * math.sin(a)) * .036, .0098, (104, 62, 36, 1))
    P = np.array(duong([tuple(q) for q in (c + (0, -.036, .030), c + (-.022, -.082, .092), c + (-.006, -.126, .112), c + (.030, -.112, .112), c + (.052, -.062, .096),
                                            c + (.050, -.024, .056))], 12), float)
    n = 15 if L.gan else 8
    for i in np.linspace(0, len(P) - 1, n):
        _hat(L, P[int(i)], .0098, (104, 62, 36, 1))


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
        ong_([(q[0], q[1] + .012 * math.sin(i * .9), q[2]) for i, q in enumerate(g)], [.015, .017, .015], .008, DO)
    # lòng áo trải trên đá, mép lượn đỏ
    for x0, z0, x1, z1 in ((-.53, .17, -.07, .44), (.06, .37, .55, .15), (-.50, -.16, -.54, .16)):
        P, g = _tam([(x0 * .72, .545, z0 * .35), (x1 * .72, .545, z1 * .35)], [(x0, .455, z0 + .01), ((x0 + x1) / 2, .440, (z0 + z1) / 2 + .10), (x1, .455, z1 + .01)],
                    3.5, .016, n=100, ra=(0, 1, .25))
        gan_tam(P, .010)
        ong_(list(g), [.013, .016, .013], .006, DO)
    # lót đỏ dưới bàn chân co, khỏi hở khoảng tối
    hop((np.sqrt(((X - .035) / .125) ** 2 + ((Y - .458) / .024) ** 2 + ((Z - .375) / .095) ** 2) - 1) * .024, .012, DO)
    # gấu vạt sau viền đỏ
    ong_([(-.045 + math.sin(a) * (.362 + .012 * math.sin(a * 9)), .478 + .016 * math.sin(a * 13), -.075 + math.cos(a) * (.276 + .012 * math.sin(a * 9)))
          for a in np.linspace(PI * .52, PI * 1.48, 26)], [.012, .015, .012], .008, DO)
    # không đè vào bụng, ngực trần phía trên cạp và không phủ bàn chân
    khoet(np.maximum(lay(T_) - .006, eo - .004 - Y), .004)
    khoet(lay(C_) - .004, .003)
    khoet(lay(ban_chan()) - .004, .003)
    return N


def tuyet_son():
    D = C.dau(da=NGA, gay=.80, nhan=1.5, rong=.90, dai=1.0, ham=.86, ma=.92, go_ma=1.1, hoc=.3, mui=1.14, mieng=.72, cuoi=.9, day_moi=.64, thai_duong=1.0, giu_bong=.8, mo_mat=.5,
              may_day=2.9, may_cong=1.4, cam=.92, co=.56, trong_mat=(226, 219, 198, 1), moi=(108, 44, 38, 0), co_day=((0, 1.47, -.02), (0, 1.43, -.052)),
              so=.83, chom=.75, mat_cuoi=True, min_=.8)
    dau_ = C.Bien(D, C.xoay_quanh((0, 1.34, .04), quay=.30, cui=.12, nghieng=-.02, doi=(.040, .060, .168), phong=1.07))
    duoi, tren = tay()
    return [(dau_, 17000, 1700), (than(), 7000, 900), (chi(), 5200, 800), duoi, tren, (ban_chan(), 5600, 600), (Luoi(mong_chan), True, False), (Luoi(chuoi), True, False),
            (ao(), 13000, 2200), (nui(), 7200, 800)]


MAU = {'tuyet_son': tuyet_son}
