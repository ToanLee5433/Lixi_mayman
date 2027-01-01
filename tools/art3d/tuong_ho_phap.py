# Hai pho Hộ pháp chùa Keo: ông Thiện (Khuyến Thiện, mặt hồng, tay kết ấn) và ông Ác (Trừng Ác, mặt đỏ, cầm kích),
# ngồi trên mình lân, giáp trụ sơn son thếp vàng. Số đo lấy trên ảnh chính diện chùa Keo (Võ Văn Tường, chỉ đối chiếu):
# x = (px - 500) / 450, y = (1310 - py) / 450. y = 0 là mặt bệ đá, tượng nhìn +z, cao chừng 2.45.
#   python tuong_ho_phap.py            ghi art/3d/chua-ho-phap.bin và -nhe.bin
#   python tuong_ho_phap.py xem THU    chỉ dựng và vẽ thử vào thư mục THU
import math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong_mat
from tuong_cd import dv, la
import tuong
from tuong_ve import (Khuon, noi, lao_hoa, goi, vay_ca, pha, xoay, SON, SON_SAM, VANG, VANG_SANG, VANG_CU, LAM, XAM, DEN, NGA, NAU, NAU_SAM,
                      DA_DA, DA_DO, TRANG, HONG)
from tuong_phu_dieu import ho_phu, hoa, hat_day, ban_tay, nam_tay, lan, khung, dat

PI = math.pi
tuong.tuong_cd.T = tuong          # la() và Luoi của tuong_cd dùng chung bảng màu này


def khieu(K, S, do=False):
    """Toàn thân một pho Hộ pháp; do=True là ông Ác."""
    ben = -1 if do else 1            # lân nằm bên trái người xem (ông Thiện) hay bên phải (ông Ác)
    da = DA_DO if do else DA_DA

    # ---------- đầu ----------
    v, n, c, t = tuong_mat.dau(da=da, moi=(118, 14, 10, 1) if do else (150, 30, 20, 1), ria=(22, 16, 13, 0), rau=(62, 50, 44, 0) if do else (70, 50, 36, 0),
                               rau_dai=.035 if do else .012, xech=1.0 if do else .45, may_day=1.35 if do else 1.0, may_cau=.5 if do else 0, ham=1.22, rong=1.08,
                               mo_mat=1.18 if do else 1.04, mieng=.86, cuoi=-.5 if do else .15, mui=1.08 if do else 1.0, so_mat=8000 if S.muc > .8 else 1600)
    S.them_san(v * np.array((1.07, 1.0, 1.04)) + np.array((0, 2.058, .055)), n, c, t)
    mu(K)

    # ---------- thân: ngực nở, bụng tròn, đai ----------
    def mau_than(G, T_, P):
        y, g = P[:, :, 1].ravel(), G.ravel()
        x = P[:, :, 0].ravel()
        col = np.empty((y.size, 4)); col[:] = SON
        truoc = np.cos(g) > .25
        nguc = truoc & (y > 1.50) & (y < 1.76) & (np.abs(x) < .27)
        col[nguc] = VANG_CU
        col[(np.abs(x) > .25) & (y < 1.68)] = XAM                     # hai sườn giáp xanh chàm
        col[(y > 1.755) & truoc] = LAM                                # cổ giáp xanh ngọc
        col[(np.abs(y - 1.775) < .012)] = VANG_SANG
        return col

    K.than([(0, 1.00, .02, .285, .19, 2.6), (0, 1.14, .045, .285, .225, 2.5), (0, 1.30, .05, .305, .235, 2.5), (0, 1.45, .02, .32, .21, 2.5),
            (0, 1.60, 0, .355, .195, 2.7), (0, 1.72, -.01, .375, .175, 2.7), (0, 1.80, -.015, .23, .13, 2.2), (0, 1.87, -.01, .105, .10, 2.0)],
           SON, nu=72, nv=44, ham_mau=mau_than)
    for h in range(6):                                       # vảy giáp ngực: từng cung thếp nổi
        y = 1.54 + .036 * h
        rz = np.interp(y, (1.45, 1.60, 1.72, 1.80), (.21, .195, .175, .13))
        rx = np.interp(y, (1.45, 1.60, 1.72, 1.80), (.32, .355, .375, .23))
        for i in range(-7, 8):
            x = (i + .5 * (h % 2)) * .036
            if abs(x) > min(.24, rx * .72) or abs(x) < .02:
                continue
            z = -.005 + rz * max(0, 1 - abs(x / rx) ** 2.7) ** (1 / 2.7)
            K.ong([(x - .019, y + .020, z + .001), (x - .012, y - .002, z + .009), (x, y - .010, z + .011), (x + .012, y - .002, z + .009), (x + .019, y + .020, z + .001)],
                  .0062, VANG_SANG if (i + h) % 3 == 0 else VANG, canh=4, muot=2)
    # cổ áo tròn có hạt
    hat_day(K, [(math.sin(a) * .135, 1.83 - .045 * max(0, math.cos(a)), -.01 + math.cos(a) * .135) for a in np.linspace(-PI, PI, 24)], .014)
    K.ong([(math.sin(a) * .17, 1.80 - .07 * max(0, math.cos(a)) ** 2, -.01 + math.cos(a) * (.14 + .02 * max(0, math.cos(a)))) for a in np.linspace(-PI, PI, 40)], .012, VANG, canh=6, muot=2)
    # dây áo giữa ngực và hạt
    hat_day(K, [(0, 1.76, .17), (0, 1.66, .215)], .016, LAM)
    # hổ phù giữa ngực
    ho_phu(K, (0, 1.545, .235), .40, .22, huong=(0, .06, 1), day=1.25, rau=False)
    for s in (-1, 1):
        K.xoan((s * .235, 1.54, .185), (s * .3, 0, 1), (s, .3, 0), .052, .018, VANG, chieu=-s)
    # ốp bụng: khiên son viền vàng, hai mảng hổ phù nhỏ, dải xanh ngọc giữa
    def bung_(u, v_):
        x = (u * 2 - 1) * (.255 - .05 * (2 * v_ - 1) ** 4 - .05 * max(0, .35 - v_))
        y = 1.14 + .31 * v_
        return np.array((x, y, .285 - 1.15 * x * x - .055 * (2 * v_ - 1) ** 2 + .0 * y))

    K.mat(np.array([[bung_(u, v_) for u in np.linspace(0, 1, 22)] for v_ in np.linspace(0, 1, 16)]), SON, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    vien = [bung_(u, 0) for u in np.linspace(0, 1, 12)] + [bung_(1, v_) for v_ in np.linspace(0, 1, 8)] + [bung_(u, 1) for u in np.linspace(1, 0, 12)] + [bung_(0, v_) for v_ in np.linspace(1, 0, 8)]
    K.ong([p + np.array((0, 0, .008)) for p in vien], .019, VANG, canh=7, muot=3)
    K.ong([bung_(.5 + (p[0] - .5) * .9, .5 + (p[1] - .5) * .84) + np.array((0, 0, .008)) for p in
           [(u, 0) for u in np.linspace(0, 1, 8)] + [(1, v_) for v_ in np.linspace(0, 1, 6)] + [(u, 1) for u in np.linspace(1, 0, 8)] + [(0, v_) for v_ in np.linspace(1, 0, 6)]], .008, VANG_CU, canh=5, muot=2)
    for s in (-1, 1):
        p = bung_(.5 + s * .29, .55)
        ho_phu(K, p + np.array((0, 0, .012)), .15, .19, huong=(s * .35, 0, 1), vang=VANG_CU, sang=VANG, day=.9)
    K.dai_lua([bung_(.5, v_) + np.array((0, 0, .012)) for v_ in np.linspace(1, 0, 6)], .06, LAM, vien=VANG, nv=16)
    hat_day(K, [bung_(.5, v_) + np.array((0, 0, .030)) for v_ in np.linspace(.95, .05, 6)], .017)
    for i in range(-2, 3):
        K.xoan(bung_(.5 + i * .17, .08) + np.array((0, 0, .012)), (i * .4, -.2, 1), (i if i else .01, 1, 0), .045, .018, VANG, chieu=1 if i < 0 else -1)

    # đai lưng
    def dai_(g, y=1.085, rx=.335, rz=.26, cz=.04):
        return (math.sin(g) * rx, y - .035 * max(0, math.cos(g)) ** 2, cz + math.cos(g) * rz)

    K.than([(0, 1.05, .04, .325, .255, 2.4), (0, 1.115, .04, .325, .25, 2.4)], XAM, nu=64, nv=4, bit=(False, False))
    for dy in (-.036, .030):
        K.ong([dai_(g, 1.085 + dy) for g in np.linspace(-PI, PI, 48)], .010, VANG_CU, canh=5, muot=2)
    for g in np.linspace(-1.5, 1.5, 13):
        hoa(K, dai_(g, 1.083, .343, .268), .030, huong=(math.sin(g), 0, math.cos(g)), canh_=6)

    # ---------- giáp vai ----------
    for s in (-1, 1):
        K.ep((s * .40, 1.70, -.01), (.16, .115, .15), SON, nu=24, nv=14, lan=-s * .35)
        ho_phu(K, (s * .455, 1.715, .085), .22, .17, huong=(s * .62, .18, .77), day=1.0, rau=False)
        K.ong([(s * .30, 1.80, .06), (s * .43, 1.82, .09), (s * .55, 1.73, .07), (s * .58, 1.62, .03)], [.016, .020, .018, .01], VANG, canh=6, muot=5)
        # tua giáp xoè dưới vai
        def tua(u, v_, s=s):
            a = (u - .5) * 2.6
            r = .11 + .10 * v_ + .012 * math.sin(u * 26) * v_
            return np.array((s * (.42 + math.cos(a) * r), 1.66 - .13 * v_ + .02 * math.sin(u * 26) * v_, -.01 + math.sin(a) * r))

        K.mat(np.array([[tua(u, v_) for u in np.linspace(0, 1, 30)] for v_ in np.linspace(0, 1, 5)]), SON, ra=lambda q, s=s: q - np.array((s * .3, 1.4, -.01)))
        K.ong([tua(u, 1) for u in np.linspace(0, 1, 30)], .010, VANG, canh=5, muot=2)

    # ---------- dải khăn chàm vắt vai xuống bụng, khăn đỏ vòng sau đầu ----------
    for s in (-1, 1):
        K.dai_lua([(s * .19, 1.83, .06), (s * .275, 1.74, .20), (s * .30, 1.55, .235), (s * .31, 1.36, .25), (s * .345, 1.20, .22)], (.07, .095, .095, .11, .07), XAM, vien=VANG_CU, song=.012, nv=34)
        K.dai_lua([(s * .34, 1.64, -.10), (s * .49, 1.86, -.11), (s * .50, 2.14, -.12), (s * .38, 2.34, -.13), (s * .20, 2.36, -.14), (s * .06, 2.22, -.15)], (.085, .075, .065, .06, .06), SON, vien=VANG, day=.018, nv=46)
        K.dai_lua([(s * .50, 2.06, -.10), (s * .585, 1.93, -.07), (s * .55, 1.80, -.05), (s * .65, 1.72, -.03), (s * .62, 1.60, -.02)], (.05, .065, .06, .04, .012), SON, vien=VANG_CU, song=.014, nv=30)

    # đầu dải chàm cuộn dựng cạnh cổ
    for s in (-1, 1):
        K.ong([(s * .21, 1.80, .10), (s * .27, 1.88, .11), (s * .29, 1.97, .08), (s * .25, 2.01, .07), (s * .22, 1.97, .08)], [.045, .042, .034, .026, .014], XAM, canh=10, muot=6, det=.6)
        K.ong([(s * .23, 1.80, .135), (s * .285, 1.88, .14), (s * .30, 1.97, .10)], [.010, .009, .006], VANG_CU, canh=5, muot=5)

    # ---------- tay ----------
    def ong_tay(a, b, ra, rb, col=SON):
        K.ong([a, tuple((np.array(a) + b) / 2), b], [ra, (ra + rb) / 2, rb], col, canh=16, muot=6)

    def bao_tay(a, b, r):
        """Giáp cẳng tay: ống thếp có nẹp và cổ tay chàm."""
        a, b = np.array(a), np.array(b)
        d = dv(b - a)
        u = dv(np.cross(d, (0, 0, 1)))
        w = np.cross(d, u)
        for q, rr, col, day_ in ((.18, 1.12, VANG, .016), (.80, 1.04, VANG_CU, .012), (.93, 1.02, XAM, .028)):
            p = a + (b - a) * q
            K.ong([p + (u * math.cos(g) + w * math.sin(g)) * r * rr for g in np.linspace(0, 2 * PI, 22)], day_, col, canh=6, muot=2)
        K.xoan(a + (b - a) * .5 + w * r * (1.02 if w[2] > 0 else -1.02), w * (1 if w[2] > 0 else -1), d, r * .75, .018, VANG)

    def ong_ta(s, khuyu):
        """Cánh tay áo loe ở khuỷu, đuôi tua bay."""
        k = np.array(khuyu)
        K.dai_lua([tuple(k + (-s * .02, .06, .02)), tuple(k + (s * .10, -.01, -.01)), tuple(k + (s * .13, -.14, .0)), tuple(k + (s * .07, -.25, .03))], (.07, .13, .12, .02), SON, vien=VANG_CU, song=.018, nv=24, day=.022)

    for s in (-1, 1):
        vai = (s * .38, 1.67, -.02)
        ha_lan = (not do) and s == -1                   # ông Thiện đặt tay phải lên đầu sư tử; ông Ác để tay trái trên đùi
        cam = do and s == -1                             # ông Ác cầm kích bằng tay bên trái người xem
        gio = (not do) and s == 1                        # ông Thiện giơ tay kết ấn bên phải người xem
        if gio:
            khuyu, co_tay = (.64, 1.47, .06), (.515, 1.765, .21)
        elif cam:
            khuyu, co_tay = (-.60, 1.40, .06), (-.50, 1.545, .31)
        elif ha_lan:
            khuyu, co_tay = (s * .64, 1.47, .02), (s * .60, 1.285, .21)
        else:                                           # ông Ác: tay kia chống đầu gối
            khuyu, co_tay = (s * .60, 1.42, .04), (s * .47, 1.19, .33)
        ong_tay(vai, khuyu, .112, .088)
        ong_tay(khuyu, co_tay, .083, .054)
        bao_tay(khuyu, co_tay, .072)
        hoa(K, tuple((np.array(vai) + khuyu) / 2 + np.array((s * .06, 0, .075))), .055, huong=(s * .6, 0, .8))
        ong_ta(s, khuyu)
        if gio:
            goc_ = np.array((co_tay[0], co_tay[1] + .02, co_tay[2] + .01))
            ban_tay(S, tuple(goc_), (-.04, 1, .04), (0, 0, 1), da, co=.06, ben=-1, k=1.95, an=True, so_mat=1800 if S.muc > .8 else 500)
            huong_, phap_ = dv((-.04, 1, .04)), dv((0, 0, 1))
            cai_ = dv(np.cross(huong_, phap_)) * -1
            S.ep(goc_ + (huong_ * .100 + cai_ * .058 + phap_ * .062) * 1.95, .026, (226, 200, 150, 1), nu=12, nv=9)
        elif cam:
            nam_tay(S, (-.405, 1.57, .333), (0, 1, -.08), (-.15, 0, 1), da, co=1.15)
        elif ha_lan:
            ban_tay(S, co_tay, (s * .04, -.55, .82), (0, -.9, -.45), da, co=.35, ben=-s, k=1.6, so_mat=1100 if S.muc > .8 else 350)
        else:
            ban_tay(S, co_tay, (-s * .25, -.45, .85), (0, -.9, -.4), da, co=.3, ben=-s, k=1.6, so_mat=1100 if S.muc > .8 else 350)

    if do:      # kích đỏ mũi vàng
        K.ong([(-.405, .62, .40), (-.405, 1.6, .33), (-.405, 2.50, .22)], .020, SON, canh=10, muot=4)
        K.ong([(-.405, 2.47, .222), (-.405, 2.52, .217)], .032, VANG, canh=10, muot=2)
        K.ong([(-.405, 2.52, .217), (-.405, 2.60, .209), (-.405, 2.70, .198)], [.018, .038, .004], VANG_SANG, canh=8, muot=5, det=.35)
        K.ong([(-.405, 2.46, .225), (-.40, 2.34, .27), (-.42, 2.24, .27)], [.018, .03, .004], SON, canh=8, muot=4)

    # ---------- đùi, gối ----------
    for s in (-1, 1):
        K.ong([(s * .16, 1.02, .02), (s * .33, 1.00, .22), (s * .46, .95, .38)], [.16, .15, .145], SON, canh=24, muot=8)
        goi_(K, s, s * .49 if s > 0 else -.47)

    # vạt giữa hai gối: tấm son viền vàng, yếm chàm thêu rồng
    def vat(u, v_):
        be = .30 + .07 * math.sin(PI * min(1, v_ * 1.1)) - .10 * max(0, v_ - .8) * 4
        x = (u * 2 - 1) * be
        y = 1.04 - .70 * v_ - .05 * (1 - (u * 2 - 1) ** 2) * v_ ** 3
        z = .27 + .17 * v_ - .06 * (u * 2 - 1) ** 2 + .012 * math.sin(u * 22) * v_
        return np.array((x, y, z))

    K.mat(np.array([[vat(u, v_) for u in np.linspace(0, 1, 30)] for v_ in np.linspace(0, 1, 20)]), SON, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    for lech, r, col in ((0, .020, SON), (.085, .010, VANG)):
        K.ong([vat(lech, v_) + np.array((0, 0, .012)) for v_ in np.linspace(0, 1, 9)] + [vat(u, 1 - lech) + np.array((0, 0, .012)) for u in np.linspace(lech, 1 - lech, 14)]
              + [vat(1 - lech, v_) + np.array((0, 0, .012)) for v_ in np.linspace(1, 0, 9)], r, col, canh=7, muot=3)
    for s in (-1, 1):                                          # hoa dây thêu thếp trên vạt son
        for u_, v_, rr in ((.30, .34, .050), (.24, .58, .055), (.31, .80, .050), (.14, .84, .040)):
            u = .5 + s * (.5 - u_)
            K.xoan(vat(u, v_) + np.array((0, 0, .010)), (0, .1, 1), (s, .3, 0), rr, .010, VANG_CU, chieu=-s, vong_=2.1)
            K.xoan(vat(u - s * .06, v_ + .08) + np.array((0, 0, .010)), (0, .1, 1), (-s, -.5, 0), rr * .6, .008, VANG_CU, chieu=s)

    # yếm giữa: dải chàm loe, lõi xanh ngọc, rồng vàng
    K.dai_lua([(0, 1.05, .31), (0, .88, .355), (0, .70, .40), (0, .52, .455), (0, .42, .47)], (.15, .17, .25, .33, .20), XAM, vien=VANG_CU, song=.010, nv=26, nu=11)
    K.dai_lua([(0, 1.04, .33), (0, .82, .395), (0, .62, .45), (0, .45, .49)], (.07, .085, .10, .09), LAM, vien=VANG, nv=22)
    for i, y in enumerate((.97, .89, .81, .73, .65)):
        z = .345 + (1.04 - y) * .27
        K.ep((0, y, z + .020), (.030 + .003 * i, .036, .022), VANG, nu=12, nv=8)
        for s in (-1, 1):
            K.xoan((s * .040, y - .015, z + .018), (0, 0, 1), (s, -.4, 0), .030, .011, VANG_SANG if i % 2 else VANG, chieu=-s)
    ho_phu(K, (0, .53, .505), .20, .17, huong=(0, .1, 1), vang=VANG_CU, sang=VANG, day=.8)
    for s in (-1, 1):
        K.dai_lua([(s * .07, 1.02, .33), (s * .12, .82, .40), (s * .17, .62, .46), (s * .19, .45, .49), (s * .14, .38, .50)], (.045, .06, .08, .07, .01), XAM, vien=VANG_CU, song=.016, nv=24)
    ho_phu(K, (0, .345, .50), .19, .14, huong=(0, .15, 1), vang=VANG_CU, sang=VANG, day=.8, rau=False)

    # ---------- ủng đỏ mũi cong ----------
    for s, bx in ((-1, -.60), (1, .68)):
        K.than([(bx, .0, .50, .125, .155, 3.2), (bx, .07, .50, .13, .16, 3.0), (bx, .16, .49, .115, .13, 2.6), (bx, .235, .47, .085, .09, 2.2)], SON, nu=32, nv=12)
        K.ong([(bx - .11, .05, .58), (bx - .08, .03, .645), (bx, .025, .668), (bx + .08, .03, .645), (bx + .11, .05, .58)], .016, SON_SAM, canh=6, muot=4)
        hoa(K, (bx, .135, .625), .052, huong=(0, .25, 1), canh_=10)
        for d_ in (-1, 1):
            K.xoan((bx + d_ * .065, .075, .655), (0, 0, 1), (d_, .2, 0), .034, .010, SON_SAM, chieu=-d_)
        K.ep((bx * .94, .25, .40), (.11, .10, .13), XAM, nu=16, nv=10)
        ho_phu(K, (bx * .9, .255, .515), .22, .13, huong=(bx * .2, .2, 1), vang=VANG_CU, sang=VANG, day=.9, rau=False)

    # ---------- bệ mây: gợn trắng hồng ----------
    K.than([(0, -.005, .20, .62, .33, 3.5), (0, .10, .20, .60, .32, 3.2), (0, .17, .17, .52, .27, 2.6)], TRANG, nu=48, nv=8,
           ham_mau=lambda G, T_, P: pha(np.sin(P[:, :, 0] * 31 + P[:, :, 1] * 40 + np.sin(P[:, :, 0] * 13) * 2).ravel() > .45, HONG, TRANG))
    for i, x in enumerate((-.42, -.20, .0, .22, .44)):
        K.xoan((x, .10 + .01 * (i % 2), .525 - abs(x) * .08), (0, .1, 1), (1 if i % 2 else -1, .2, 0), .085, .020, SON if i % 2 == 0 else TRANG, chieu=1 if i % 2 else -1, vong_=2.0)
    if do:      # rồng vàng lộn dưới chân
        ho_phu(K, (0, .14, .575), .30, .22, huong=(0, .15, 1), day=.9)
        for s in (-1, 1):
            for j, (x, y) in enumerate(((.20, .10), (.30, .13), (.37, .07))):
                K.xoan((s * x, y, .54 - j * .012), (0, .1, 1), (s, .5 - j * .4, 0), .065 - j * .008, .022, VANG_SANG if j != 1 else VANG, chieu=-s)

    # ---------- lân nằm sau lưng, đầu bên tay chống ----------
    lx = -ben
    lan(K, (lx * .73, 1.02, .19), quay=lx * .16, co=1.28)
    K.ong([(lx * .70, .93, .08), (lx * .58, .70, -.14), (lx * .15, .60, -.24), (-lx * .32, .60, -.24), (-lx * .60, .62, -.14)], [.14, .24, .25, .25, .22], NAU, canh=24, muot=8)
    K.ong([(lx * .66, .82, .05), (lx * .77, .52, .16), (lx * .79, .22, .22)], [.17, .125, .105], NAU, canh=16, muot=6)
    K.ep((lx * .80, .13, .27), (.11, .085, .12), NAU, nu=16, nv=10)
    for i in (-1, 0, 1):
        K.ep((lx * .80 + i * .05, .10, .37), (.032, .038, .045), NAU_SAM, nu=8, nv=6)
    for j in range(8):
        y = .86 - .085 * j
        K.xoan((lx * (.72 + .035 * math.sin(j * 2.1) + .02), y, .17 - .03 * (j % 2)), (lx * .6, 0, 1), (lx * .4, -1, 0), .055, .018, NAU_SAM if j % 2 else NAU, chieu=lx if j % 2 else -lx)
    # đuôi dựng, tua lửa
    duoi = [(-lx * .58, .66, -.12), (-lx * .73, .86, -.10), (-lx * .74, 1.14, -.09), (-lx * .66, 1.40, -.09), (-lx * .69, 1.62, -.08), (-lx * .61, 1.74, -.06)]
    K.ong(duoi, [.12, .10, .085, .07, .05, .018], NAU, canh=16, muot=8)
    f = noi(duoi)
    for i in range(12):
        q = .12 + i * .072
        p, p2 = f(q), f(min(1, q + .04))
        tt = dv(p2 - p)
        for d_ in (-1, 1):
            if d_ == lx and i % 2:
                continue
            ngang = np.array((-tt[1], tt[0], 0)) * d_
            g = p + ngang * (.085 - .04 * q)
            K.ong([g - ngang * .03, g + ngang * .045 + tt * .035, g + ngang * .055 + tt * .12], [.030, .022, .004], NAU_SAM if i % 2 else NAU, canh=7, muot=5, det=.6)
    for i in range(3):
        K.xoan(f(.08 + i * .12) + np.array((0, 0, .11 - .012 * i)), (0, 0, 1), (-lx, -.5, 0), .075 - .012 * i, .022, NAU, chieu=lx)


def goi_(K, s, cx):
    """Một bên vạt giáp trùm gối: mai son cong, hổ phù thếp vàng, diềm xếp nếp rủ."""
    def mai(u, v_, them=0.0):
        a = (u - .5) * 2.9                                        # quấn từ hai bên ra trước
        q = min(1, v_ / .34)
        r = math.sin(q * PI / 2) ** .75 * .96 + .04               # chỏm gối tròn
        y = 1.11 - .11 * (1 - math.cos(q * PI / 2)) - .70 * max(0, v_ - .20) / .80
        p_ = max(0, v_ - .52) / .48
        r *= 1 - .07 * math.sin(PI * min(1, max(0, v_ - .45) / .4)) + .34 * p_ ** 1.7
        gon = .026 * p_ * math.sin(u * 44)
        y += .030 * max(0, v_ - .9) / .1 * math.sin(u * 22) - .05 * max(0, v_ - .7) * (abs(u - .5) * 2) ** 2
        return np.array((cx + math.sin(a) * (.225 * r + gon + them), y, .33 + math.cos(a) * (.19 * r + gon + them) + .06 * max(0, v_ - .3)))

    K.mat(np.array([[mai(u, v_) for u in np.linspace(0, 1, 60)] for v_ in np.linspace(0, 1, 26)]), SON, ra=lambda q: q - np.array((cx, .75, .30)))
    for v_, r, col in ((.22, .011, VANG_CU), (.74, .016, SON), (.965, .014, VANG_CU), (1.0, .018, XAM)):
        K.ong([mai(u, v_, .006) for u in np.linspace(0, 1, 40)], r, col, canh=6, muot=2)
    for u in (0.0, 1.0):
        K.ong([mai(u, v_, .005) for v_ in np.linspace(0, 1, 14)], .015, VANG_CU, canh=6, muot=3)
    for u in (.14, .86):
        K.ong([mai(u, v_, .008) for v_ in np.linspace(.18, .72, 8)], .012, VANG, canh=6, muot=3)
    # hổ phù lớn trên gối, vảy thếp hai bên
    p = mai(.5, .43, .012)
    ho_phu(K, p, .33, .38, huong=(s * .06, .16, 1), vang=VANG_CU, sang=VANG, cu=SON_SAM, day=1.25)
    for d_ in (-1, 1):
        for j in range(5):
            q = mai(.5 + d_ * (.205 + .012 * (j % 2)), .24 + .095 * j, .012)
            K.xoan(q, dv(q - np.array((cx, q[1], .30))), (d_ * .3, -1, 0), .036, .013, VANG if j % 2 else VANG_CU, chieu=d_)
    for i in range(-2, 3):
        q = mai(.5 + i * .10, .13, .008)
        K.xoan(q, dv(q - np.array((cx, .80, .30))), (i if i else .01, 1, 0), .033, .012, VANG, chieu=1 if i < 0 else -1)


def mu(K):
    """Mũ trụ thếp vàng: đai hoa, hàng cánh, đỉnh; hai dải lá vàng rủ bên má xuống vai."""
    y0, cz = 2.165, .035
    K.than([(0, y0 - .01, cz, .172, .19, 2), (0, y0 + .06, cz - .005, .165, .182, 2), (0, y0 + .14, cz - .015, .145, .155, 2), (0, y0 + .19, cz - .02, .095, .10, 2), (0, y0 + .215, cz - .02, .03, .03, 2)],
           SON, nu=48, nv=16)
    for dy, rx, rz, r in ((0.0, .176, .196, .016), (.062, .170, .188, .011), (.145, .146, .157, .009)):
        K.ong([(math.sin(a) * rx, y0 + dy, cz - dy * .1 + math.cos(a) * rz) for a in np.linspace(-PI, PI, 44)], r, VANG, canh=7, muot=2)
    for i in range(26):
        a = i / 26 * 2 * PI
        K.ep((math.sin(a) * .185, y0 + .030, cz + math.cos(a) * .203), .016 if i % 2 == 0 else .010, LAM if i % 6 == 3 else VANG_SANG, nu=7, nv=5)
    for do_, cao, rong, y in ((0, .17, .062, .055), (36, .135, .050, .055), (-36, .135, .050, .055), (72, .12, .046, .055), (-72, .12, .046, .055),
                              (18, .10, .038, .145), (-18, .10, .038, .145), (60, .09, .036, .14), (-60, .09, .036, .14), (120, .10, .044, .06), (-120, .10, .044, .06), (180, .11, .046, .06)):
        a = do_ * PI / 180
        ra = np.array((math.sin(a), 0, math.cos(a)))
        goc_ = np.array((ra[0] * .176, y0 + y, cz + ra[2] * .192)) if y < .1 else np.array((ra[0] * .148, y0 + y, cz + ra[2] * .158))
        la(K, goc_, np.array((0, 1.0, 0)) + ra * .12, ra, cao, rong, ngoc=do_ % 36 == 0, w=.6)
    K.ong([(0, y0 + .2, cz - .02), (0, y0 + .24, cz - .02)], [.05, .025], VANG, canh=12, muot=3)
    K.ep((0, y0 + .265, cz - .02), .036, SON, nu=10, nv=8)
    K.ep((0, y0 + .308, cz - .02), .018, VANG_SANG, nu=8, nv=6)
    hoa(K, (0, y0 + .035, cz + .212), .045)
    for s in (-1, 1):
        hoa(K, (s * .185, y0 + .02, cz + .05), .055, huong=(s, 0, .3))
        # tấm lá thếp rủ hai bên, che tai, xuống tới vai
        def rem(u, v_, s=s):
            x = s * (.168 + .075 * u + .018 * math.sin(v_ * PI) + .055 * u * v_)
            y = y0 - .005 - v_ * (.40 + .035 * u) + .012 * math.sin(u * 9) * v_
            z = cz + .075 - .11 * u - .015 * v_
            return np.array((x, y, z))

        K.mat(np.array([[rem(u, v_) for u in np.linspace(0, 1, 7)] for v_ in np.linspace(0, 1, 18)]), VANG_CU, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
        K.mat(np.array([[rem(u, v_) - (0, 0, .014) for u in np.linspace(0, 1, 7)] for v_ in np.linspace(0, 1, 18)]), SON_SAM, ra=lambda q: np.broadcast_to((0, 0, -1.0), q.shape))
        for u in (0.02, 1.0):
            K.ong([rem(u, v_) for v_ in np.linspace(0, 1, 9)], .013, VANG, canh=6, muot=3)
        for j in range(6):
            for i, u in enumerate((.30, .70)):
                p = rem(u, .07 + .155 * j + .05 * i)
                K.xoan(p + np.array((0, 0, .006)), (0, 0, 1), (s * (1 if i else -1), .6, 0), .026, .010, VANG_SANG if (i + j) % 2 else VANG, chieu=s * (1 if i else -1))


def dung(do=False, muc=1.0):
    K, S = Khuon(muc), Khuon(muc)        # S: da mặt, da tay giữ nét sạch, không lão hoá
    khieu(K, S, do)
    if muc > .8:
        K.gon(.4)
    else:                                             # bản xa: bỏ hạt nhỏ, ép từng mảnh, không lem màu
        K.gon(.7, bo_nho=.036, tu=30)
    v, n, c, t = lao_hoa(*K.xong(), manh=.62)
    sv, sn, sc, st = S.xong()
    return (np.concatenate([v, sv]), np.concatenate([n, sn]), np.concatenate([c, sc]), np.concatenate([t, st + len(v)]))


TEN = {'ho_phap_thien': False, 'ho_phap_ac': True}

if __name__ == '__main__':
    import xem_tuong
    if len(sys.argv) > 2 and sys.argv[1] == 'xem':
        for ten, do in TEN.items():
            if len(sys.argv) > 3 and sys.argv[3] != ten:
                continue
            m = dung(do)
            print(ten, len(m[0]), 'đỉnh', len(m[3]), 'mặt')
            xem_tuong.ve([m], goc=(0, 40, 90), cao=900, khung=(-1.05, -.05, 1.05, 2.72), nghieng=2).save(os.path.join(sys.argv[2], ten + '.png'))
    else:
        goi([(ten, dung(do), dung(do, .4)) for ten, do in TEN.items()], 'chua-ho-phap')
