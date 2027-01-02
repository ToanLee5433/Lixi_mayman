# Hai pho Hộ pháp chùa Keo: ông Thiện (Khuyến Thiện, mặt hồng, tay kết ấn) và ông Ác (Trừng Ác, mặt đỏ, cầm kích),
# ngồi trên mình lân, giáp trụ sơn son thếp vàng. Số đo lấy trên ảnh chính diện chùa Keo (Võ Văn Tường, chỉ đối chiếu):
# x = (px - 500) / 450, y = (1310 - py) / 450. y = 0 là mặt bệ đá, tượng nhìn +z, cao chừng 2.45.
#   python tuong_ho_phap.py            ghi art/3d/chua-ho-phap.bin và -nhe.bin
#   python tuong_ho_phap.py xem THU    chỉ dựng và vẽ thử vào thư mục THU
import math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong_mat
import tuong_ho_phap_net
from tuong_cd import dv, la
import tuong
from tuong_ve import (Khuon, noi, lao_hoa, goi, vay_ca, pha, xoay, SON, SON_SAM, VANG, VANG_SANG, VANG_CU, LAM, XAM, DEN, NGA, NAU, NAU_SAM,
                      DA_DA, DA_DO, TRANG, HONG)
from tuong_phu_dieu import ho_phu, hoa, hat_day, ban_tay, nam_tay, lan, khung, dat

PI = math.pi
BE = 1.15          # pho thật bè, vai rộng, ngồi vững
XAM_DAI = (86, 104, 118, 1)     # đai lưng xanh xám
XAM_MO = (34, 40, 52, 0)    # dải chàm để mờ, khỏi loang bóng
tuong.tuong_cd.T = tuong          # la() và Luoi của tuong_cd dùng chung bảng màu này


def son_cu(v, n, c, t):
    """Da sơn cũ: bóng loang nhẹ, chỗ đậm chỗ nhạt, không phẳng như nhựa."""
    return loang_son(*lao_hoa(v, n, c, t, manh=.26), do_=.038)


def loang_son(v, n, c, t, do_=.05):
    loang = (np.sin(v[:, 0] * 61 + v[:, 1] * 23 + 1.7 * np.sin(v[:, 2] * 47)) + np.sin(v[:, 1] * 73 - v[:, 0] * 31 + 2.1) * .7
             + np.sin((v[:, 0] + v[:, 2]) * 137 + np.sin(v[:, 1] * 97)) * .45)
    c = np.array(c, float)
    c[:, :3] = np.clip(c[:, :3] * (1 + loang[:, None] * do_), 0, 255)
    return v, n, c.astype(np.float32), t


def dau_ho_phap(K, S, do=False):
    """Đầu (mặt, mắt, ria, râu) và mũ; tách riêng để soi cận nhanh."""
    da = DA_DO if do else DA_DA

    # ---------- đầu ----------
    mat_ = dict(da=da, moi=(140, 16, 12, 1) if do else (168, 26, 18, 1), tai=None, so_mat=11000 if S.muc > .8 else 700)
    # số đo lấy từ ảnh cận ho-phap-can-canh-02 (Khuyến Thiện) và -03 (Trừng Ác)
    if do:       # ông Ác: mắt mở to hơn mà không trợn, mày đen xếch, ria rủ dài, chòm râu xám nâu
        mat_.update(mat_x=.061, mat_rong=.032, mat_tren=.0148, mat_duoi=.0108, nguoi=.0124, dai=1.36, xech=.35, may_day=1.45,
                    may_diem=[(.026, .054), (.048, .069), (.076, .077), (.106, .081), (.132, .074)],
                    ria=(74, 56, 46, 0), ria_day=1.65, ria_diem=[(.003, -.097), (.022, -.094), (.045, -.100), (.066, -.108), (.082, -.120), (.098, -.132)],
                    rau=(106, 84, 68, 0), rau_rong=.124, rau_y=-.198, rau_day=-.282, cam=1.2, vuong=1.0, ham=1.4, ma=1.25, rong=1.1, cuoi=-.15, day_moi=.86, mui=1.2, mieng=1.2)
    else:        # ông Thiện: mặt dài đầy, mắt dài, mày lưỡi mác vòng cao, ria mảnh, miệng mỉm
        mat_.update(mat_x=.064, mat_rong=.035, mat_tren=.0122, mat_duoi=.0090, nguoi=.0110, dai=1.45, xech=.12, may_day=1.18,
                    may_diem=[(.028, .064), (.052, .084), (.080, .091), (.110, .080), (.136, .057)],
                    ria=(70, 52, 44, 0), ria_day=.95, ria_diem=[(.003, -.105), (.018, -.100), (.034, -.105), (.050, -.110), (.062, -.120), (.072, -.122)],
                    rau=(112, 92, 76, 0), rau_rong=.124, rau_y=-.208, rau_day=-.290, cam=1.18, vuong=1.0, ham=1.34, ma=1.45, rong=1.12, cuoi=.55, day_moi=1.18, mui=1.2, mieng=1.28, go_ma=.8)
    mat_.update(ria=None, net=tuong_ho_phap_net.ac() if do else tuong_ho_phap_net.thien(), lao=son_cu, so_hep=.91)
    v, n, c, t = tuong_mat.dau(**mat_)
    S.them_san(v * np.array((1.18, 1.045, 1.09)) + np.array((0, 2.05, .06)), n, c, t)
    mu(K)


def khieu(K, S, do=False):
    """Toàn thân một pho Hộ pháp; do=True là ông Ác."""
    ben = -1 if do else 1            # lân nằm bên trái người xem (ông Thiện) hay bên phải (ông Ác)
    da = DA_DO if do else DA_DA

    # ---------- đầu ----------
    dau_ho_phap(K, S, do)

    # ---------- thân: ngực nở, bụng tròn, đai ----------
    n_than = len(K.V)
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

    # ---------- dải khăn chàm trước ngực (dẹt, có hoa văn), khăn đỏ vòng sau đầu ----------
    for s in (-1, 1):
        duong_k = [(s * .235, 1.86, .10), (s * .265, 1.78, .185), (s * .275, 1.66, .215), (s * .262, 1.54, .235), (s * .245, 1.47, .245)]
        K.dai_lua(duong_k, (.085, .11, .11, .095, .05), XAM_MO, vien=VANG_CU, song=.006, nv=30, day=.02)
        f_ = noi(duong_k)
        for i_, q_ in enumerate((.18, .40, .62, .82)):
            K.xoan(f_(q_) + np.array((0, 0, .030)), (0, 0, 1), (s * (1 if i_ % 2 else -1), .5, 0), .030, .009, LAM if i_ % 2 else VANG_CU, chieu=1 if i_ % 2 else -1)
        K.dai_lua([(s * .34, 1.64, -.10), (s * .49, 1.86, -.11), (s * .50, 2.14, -.12), (s * .38, 2.34, -.13), (s * .20, 2.36, -.14), (s * .06, 2.22, -.15)], (.085, .075, .065, .06, .06), SON, vien=VANG, day=.018, nv=46)
        K.dai_lua([(s * .50, 2.06, -.10), (s * .585, 1.93, -.07), (s * .55, 1.80, -.05), (s * .65, 1.72, -.03), (s * .62, 1.60, -.02)], (.05, .065, .06, .04, .012), SON, vien=VANG_CU, song=.014, nv=30)

    # đầu dải chàm cuộn dựng cạnh cổ
    for s in (-1, 1):
        K.ong([(s * .235, 1.83, .11), (s * .285, 1.90, .11), (s * .305, 1.98, .09), (s * .27, 2.025, .08), (s * .235, 2.00, .085), (s * .245, 1.965, .09)], [.055, .052, .044, .034, .024, .012], XAM_MO, canh=10, muot=6, det=.35)
        K.ong([(s * .265, 1.83, .13), (s * .32, 1.90, .13), (s * .338, 1.98, .11), (s * .29, 2.045, .095), (s * .235, 2.015, .095)], [.011, .011, .010, .008, .006], VANG_CU, canh=5, muot=5)

    # ---------- tay ----------
    def ong_tay(a, b, ra, rb, col=SON):
        K.ong([a, tuple((np.array(a) + b) / 2), b], [ra, (ra + rb) / 2, rb], col, canh=16, muot=6)

    def bao_tay(a, b, r):
        """Giáp cẳng tay: ống thếp có nẹp và cổ tay chàm."""
        a, b = np.array(a), np.array(b)
        d = dv(b - a)
        u = dv(np.cross(d, (0, 0, 1)))
        w = np.cross(d, u)
        for q, rr, col, day_ in ((.18, 1.12, VANG, .016), (.80, 1.04, VANG_CU, .012), (.93, 1.0, VANG, .013)):
            p = a + (b - a) * q
            K.ong([p + (u * math.cos(g) + w * math.sin(g)) * r * rr for g in np.linspace(0, 2 * PI, 22)], day_, col, canh=6, muot=2)
        K.xoan(a + (b - a) * .5 + w * r * (1.02 if w[2] > 0 else -1.02), w * (1 if w[2] > 0 else -1), d, r * .75, .018, VANG)

    def ong_ta(s, khuyu):
        """Cánh tay áo loe ở khuỷu, đuôi tua bay."""
        k = np.array(khuyu)
        K.dai_lua([tuple(k + (-s * .02, .06, .02)), tuple(k + (s * .10, -.01, -.01)), tuple(k + (s * .13, -.14, .0)), tuple(k + (s * .07, -.25, .03))], (.07, .13, .12, .02), SON, vien=VANG_CU, song=.018, nv=24, day=.022)

    def theo_tay(tu, x):               # bàn tay đi theo cổ tay đã nới ngang (BE)
        for i_ in range(tu, len(S.V)):
            S.V[i_] = S.V[i_] + np.array((x * (BE - 1), 0.0, 0.0))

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
            khuyu, co_tay = (s * .73, 1.57, .02), (s * .725, 1.452, .23)
        else:                                           # ông Ác: tay kia chống đầu gối
            khuyu, co_tay = (s * .60, 1.42, .04), (s * .47, 1.19, .33)
        ong_tay(vai, khuyu, .112, .088)
        ong_tay(khuyu, co_tay, .083, .054)
        bao_tay(khuyu, co_tay, .072)
        hoa(K, tuple((np.array(vai) + khuyu) / 2 + np.array((s * .06, 0, .075))), .055, huong=(s * .6, 0, .8))
        ong_ta(s, khuyu)
        n_tay = len(S.V)
        if gio:
            goc_ = np.array((co_tay[0], co_tay[1] + .02, co_tay[2] + .01))
            ban_tay(S, tuple(goc_), (-.04, 1, .04), (0, 0, 1), da, co=0.0, ben=-1, k=2.08, an=True, so_mat=1800 if S.muc > .8 else 500)
            huong_, phap_ = dv((-.04, 1, .04)), dv((0, 0, 1))
            cai_ = dv(np.cross(huong_, phap_)) * -1
            S.ep(goc_ + (huong_ * .100 + cai_ * .058 + phap_ * .062) * 2.08, .034, (214, 158, 70, 1), nu=14, nv=10)
        elif cam:
            nam_tay(S, (-.405, 1.57, .333), (0, 1, -.08), (-.15, 0, 1), da, co=1.15)
        elif ha_lan:
            ban_tay(S, co_tay, (s * .22, -.40, .89), (0, -.92, -.40), da, co=.22, ben=-s, k=1.65, so_mat=1100 if S.muc > .8 else 350)   # đặt lên đầu sư tử
        else:
            ban_tay(S, co_tay, (-s * .25, -.45, .85), (0, -.9, -.4), da, co=.3, ben=-s, k=1.6, so_mat=1100 if S.muc > .8 else 350)
        theo_tay(n_tay, co_tay[0])

    if do:      # kích đỏ mũi vàng
        K.ong([(-.405, .62, .40), (-.405, 1.6, .33), (-.405, 2.50, .22)], .020, SON, canh=10, muot=4)
        K.ong([(-.405, 2.47, .222), (-.405, 2.52, .217)], .032, VANG, canh=10, muot=2)
        K.ong([(-.405, 2.52, .217), (-.405, 2.60, .209), (-.405, 2.70, .198)], [.018, .038, .004], VANG_SANG, canh=8, muot=5, det=.35)
        K.ong([(-.405, 2.46, .225), (-.40, 2.34, .27), (-.42, 2.24, .27)], [.018, .03, .004], SON, canh=8, muot=4)

    # ---------- tư thế bè: nới ngang thân trên, vai, tay ----------
    for i in range(n_than, len(K.V)):
        K.V[i] = K.V[i] * np.array((BE, 1.0, 1.0))
        K.N[i] = dv(K.N[i] / np.array((BE, 1.0, 1.0)))
    # ---------- đùi, gối: một lớp áo dày phủ liền, gấu chảy rộng hai bên ----------
    for s_ in (-1, 1):
        K.ong([(s_ * .18, 1.02, .02), (s_ * .34, 1.00, .22), (s_ * .47, .93, .36)], [.19, .18, .16], SON, canh=20, muot=6)
    ao_goi(K)

    # thân sau và bệ ngồi: cho dáng ngồi dày, vững khi nhìn ngang
    K.than([(0, .02, -.08, .54, .22, 4.0), (0, .22, -.10, .50, .21, 3.4), (0, .70, -.14, .43, .18, 2.8), (0, 1.02, -.10, .36, .19, 2.6)], SON_SAM, nu=28, nv=10, bit=(True, True))
    K.than([(0, 1.02, -.09, .34, .18, 2.6), (0, 1.45, -.10, .36, .17, 2.6), (0, 1.72, -.08, .36, .14, 2.4), (0, 1.82, -.05, .22, .09, 2.2)], SON, nu=28, nv=12)

    for s_ in (-1, 1):                                        # nẹp thếp, cụm mây ở hai sườn sau (nhìn ngang khỏi trơn)
        K.ong([(s_ * .375, .24, -.12), (s_ * .40, .70, -.14), (s_ * .37, 1.02, -.11), (s_ * .38, 1.45, -.10), (s_ * .37, 1.70, -.08)], .014, VANG_CU, canh=5, muot=3)
        for j, y_ in enumerate((.40, .66, .92, 1.30, 1.52)):
            K.xoan((s_ * .425, y_, -.13), (s_, 0, -.2), (0, 1, .3 if j % 2 else -.3), .055, .012, VANG_CU, chieu=s_ if j % 2 else -s_, so=13, canh=4, muot=1)

    for s_ in (-1, 1):                                        # nếp áo dựng hai sườn sau và hai nẹp ngang
        for j, z_ in enumerate((-.245, -.195, -.045)):
            x_ = .415 if j != 1 else .425
            K.ong([(s_ * (x_ + .005), .20, z_ - .01), (s_ * (x_ + .015 * (j % 2)), .62, z_), (s_ * (x_ - .045), 1.02, z_ + .015), (s_ * (x_ - .06), 1.40, z_ + .02), (s_ * (x_ - .08), 1.68, z_ + .03)],
                  [.018, .034, .030, .026, .008], SON_SAM if j % 2 else SON, canh=7, muot=3)

    # đai lưng bản rộng xanh xám, đính đinh, vòng dưới bụng
    def dai_(g, h):
        return np.array((math.sin(g) * .43, 1.172 + h - .045 * max(0, math.cos(g)) ** 3, .055 + math.cos(g) * .305))

    gs = np.linspace(-1.75, 1.75, 40)
    K.mat(np.array([[dai_(g, h) for g in gs] for h in (-.062, -.03, .03, .062)]), XAM_DAI, ra=lambda q: (q - (0, 0, .055)) * (1, 0, 1))
    for h in (-.062, .062):
        K.ong([dai_(g, h) + (0, 0, .004) for g in gs[::2]], .012, VANG_CU, canh=6, muot=2)
    for i_, g in enumerate(np.linspace(-1.45, 1.45, 13)):
        p = dai_(g, 0) + np.array((math.sin(g), 0, math.cos(g))) * .010
        if i_ == 6:
            hoa(K, tuple(p), .066, canh_=10)
        elif i_ % 2:
            K.ep(tuple(p), (.030, .030, .014), VANG, nu=10, nv=6)
        else:
            K.ep(tuple(p), .012, VANG_SANG, nu=7, nv=5)

    # yếm giữa: dải chàm loe, lõi xanh ngọc, mảng rồng chạm thếp
    duong_yem = [(0, float(mat_ao(.5, v, .04)[1]), float(mat_ao(.5, v, .04)[2])) for v in (0, .14, .28, .40, .55, .70, .84)]
    K.dai_lua(duong_yem, (.15, .15, .20, .28, .22), XAM_MO, vien=VANG_CU, song=.012, nv=34, nu=11)
    K.dai_lua([(x, y, z + .016) for x, y, z in duong_yem[:-1]], (.065, .08, .095, .08), LAM, vien=VANG, nv=26)
    for i, v_ in enumerate((.12, .24, .36, .48, .60)):
        p = mat_ao(.5, v_, .075)
        K.ep(p, (.034 + .003 * i, .040, .026), VANG_CU, nu=12, nv=8)
        for s_ in (-1, 1):
            K.xoan(p + np.array((s_ * .046, -.016, -.004)), (0, 0, 1), (s_, -.4, 0), .034, .012, VANG if i % 2 else VANG_CU, chieu=-s_)
    ho_phu(K, mat_ao(.5, .73, .07), .22, .18, huong=(0, .25, 1), vang=VANG_CU, sang=VANG, day=1.1)
    for s_ in (-1, 1):
        K.dai_lua([(s_ * .07, 1.02, .34), (s_ * .13, .82, float(mat_ao(.5, .4)[2]) + .05), (s_ * .19, .60, .49), (s_ * .22, .46, .53), (s_ * .16, .39, .55)], (.05, .065, .085, .075, .012), XAM_MO, vien=VANG_CU, song=.020, nv=26)
    ho_phu(K, mat_ao(.5, .90, .035), .19, .13, huong=(0, .2, 1), vang=VANG_CU, sang=VANG, day=1.0, rau=False)

    # ---------- hài đỏ: mặt mũi phẳng bo tròn trên, viền thếp ----------
    for s, bx in ((-1, -.60), (1, .68)):
        K.than([(bx, .0, .50, .125, .17, 5), (bx, .10, .50, .128, .17, 4.5), (bx, .17, .49, .11, .14, 3.2), (bx, .215, .47, .06, .08, 2.4)], SON, nu=32, nv=10)
        vom = [(bx - .10, .03, .668), (bx - .104, .11, .668), (bx - .065, .17, .658), (bx, .19, .645), (bx + .065, .17, .658), (bx + .104, .11, .668), (bx + .10, .03, .668)]
        K.ong(vom, .010, VANG_CU, canh=5, muot=4)
        K.ong([(bx - .115, .022, .668), (bx, .012, .68), (bx + .115, .022, .668)], .016, SON_SAM, canh=6, muot=3)
        hoa(K, (bx, .105, .672), .038, canh_=8)
        for d_ in (-1, 1):
            K.xoan((bx + d_ * .052, .052, .672), (0, 0, 1), (d_, .2, 0), .032, .008, VANG_CU, chieu=-d_)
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

    # ---------- sư tử phục: đầu kề gối bên tay chống, thân khuất sau vạt áo, đuôi chạm dựng bên kia ----------
    lx = -ben
    lan(K, (lx * .90, 1.08, .27), quay=lx * .34, co=1.66)
    K.ong([(lx * .82, .80, -.02), (lx * .62, .50, -.14), (0, .40, -.18), (-lx * .60, .40, -.14)], [.17, .15, .13, .11], NAU_SAM, canh=14, muot=5)
    for i, (x_, y_, r_) in enumerate(((.92, .72, .085), (.86, .52, .095), (.70, .40, .080), (.96, .34, .070), (.78, .68, .070))):      # lông xoắn trên mông, hết trơn bóng
        K.xoan((lx * (x_ + .02), y_, -.24), (lx * .6, .1, -1), (lx, 1 if i % 2 else -1, 0), r_, .030, NAU if i % 2 else NAU_SAM, chieu=1 if i % 2 else -1, so=13, canh=5, muot=1)
        K.xoan((lx * (x_ + .14), y_ + .06, -.12), (lx, 0, -.2), (0, -1, .3), r_, .028, NAU_SAM if i % 2 else NAU, chieu=-1 if i % 2 else 1, so=13, canh=5, muot=1)
    for hang, (y_, r_, n_) in enumerate(((.80, .075, 4), (.66, .070, 4), (.53, .068, 4), (.40, .066, 4), (.27, .062, 3), (.15, .058, 3))):      # bờm xoắn đổ tới bệ
        for i in range(n_):
            x_ = lx * (.82 + .10 * i + .03 * (hang % 2))
            K.xoan((x_, y_ - .015 * i, .22 - .045 * i - .02 * hang), (lx * .35, 0, 1), (lx * .5, -1, 0), r_, .030, NAU_SAM if (i + hang) % 2 else NAU, chieu=lx if i % 2 else -lx, so=14, canh=6, muot=1)
    K.than([(lx * .82, .02, -.06, .13, .10, 3.0), (lx * .82, .40, -.05, .14, .11, 2.4), (lx * .82, .74, -.02, .13, .10, 2.2)], NAU_SAM, nu=16, nv=8, bit=(True, True))
    for j in range(5):                                                                        # bờm cạnh ngoài, che thân
        for i, z_ in enumerate((.09, -.05)):
            K.xoan((lx * (1.01 - .03 * i + .025 * (j % 2)), .18 + .15 * j, z_), (lx, 0, .5), (lx * .2, -1, .3), .075, .030, NAU if (i + j) % 2 else NAU_SAM, chieu=1 if j % 2 else -1, so=13, canh=5, muot=1)
    duoi_su_tu(K, -lx, to=do)


def duoi_su_tu(K, s, to=False):
    """Đuôi sư tử chạm tròn: thân thuôn có vảy, lọn lông cuộn hai bên, ngọn là chùm lông xoắn.
    Pho Thiện đuôi mảnh dựng đứng; pho Ác đuôi to, cuộn xoè ra ngoài."""
    m = np.array((s, 1.0, 1.0))
    if to:
        song = [(.62, .40, -.20), (.90, .48, -.11), (1.02, .70, -.08), (1.04, .92, -.05), (1.05, 1.08, .0), (1.13, 1.18, .03)]
        ban = [.16, .15, .125, .105, .088, .078]
    else:
        song = [(.70, .45, -.20), (.86, .66, -.14), (.93, .92, -.10), (.87, 1.16, -.09), (.88, 1.36, -.09), (.94, 1.50, -.09)]
        ban = [.13, .115, .095, .082, .075, .070]
    f = noi(song)
    r_ = lambda t: float(np.interp(t, np.linspace(0, 1, len(ban)), ban))
    K.ong([tuple(p * m) for p in np.array(song)], ban, NAU, canh=16, muot=7)

    # vảy: các cung chữ U xếp so le ở mặt trước và hai bên
    for h, t in enumerate(np.linspace(.16, .86, 11)):
        p, d = np.array(f(t)), dv(np.array(f(min(1, t + .02))) - np.array(f(t - .02)))
        ngang = dv(np.cross(d, (0, 0, 1)))
        truoc = dv(np.cross(ngang, d))
        for g in ((-.9, 0, .9) if h % 2 else (-.45, .45, 1.35)):
            cung = []
            for a_ in np.linspace(-1, 1, 5):
                q = g + a_ * .40
                cung.append((p + (truoc * math.cos(q) + ngang * math.sin(q)) * (r_(t) + .004) - d * .038 * (1 - a_ * a_)) * m)
            K.ong(cung, .0085, NAU_SAM if h % 3 else NAU, canh=4, muot=2)

    # lọn lông lửa cuộn lên dọc hai mép
    for i, t in enumerate((.30, .46, .62, .78, .91)):
        p = np.array(f(t))
        for ben_, lech in ((1, 0.0), (-1, .07)):
            if to and ben_ > 0 and t < .6:
                continue
            g0 = p + np.array((ben_ * r_(t) * .75, lech - .03, .01))
            g1 = g0 + np.array((ben_ * .065, .045, .015))
            g2 = g1 + np.array((ben_ * .012, .105 - .006 * i, 0))
            K.ong([g0 * m, g1 * m, g2 * m], [.036, .024, .003], NAU if (i + ben_) % 2 else NAU_SAM, canh=7, muot=4)
            K.xoan((g0 + (ben_ * .025, .012, .025)) * m, (0, 0, 1), (ben_ * s, -.4, 0), .030, .012, NAU_SAM, chieu=ben_ * s, so=13, canh=5, muot=1)

    if to:                                                    # cuộn lông xoè thành hàng ngoài
        for i, (x, y) in enumerate(((1.04, .24), (1.17, .40), (1.25, .58), (1.23, .77), (1.14, .93))):
            goc = np.array(f(.16 + .12 * i))
            K.ong([goc * m, (goc + (x, y, -.08)) / 2 * m + (0, .04, 0), np.array((x, y, -.08)) * m], [.075, .062, .045], NAU_SAM if i % 2 else NAU, canh=9, muot=5)
            for z, h in ((-.03, 1), (-.13, -1)):
                K.xoan((x * s, y, z), (0, 0, h), (s, -.3 if i < 2 else .5, 0), .092, .034, NAU if i % 2 else NAU_SAM, chieu=s * h, so=18, canh=7, muot=2)

    # ngọn: chùm lông xoắn vút lên
    goc = np.array(song[-1], float)
    nghieng = -.03 if to else .02
    so, cao, rong = (11, .30, .085) if to else (9, .25, .062)
    for i in range(so):
        g = i * 2 * PI / so
        soi = []
        for t in np.linspace(0, 1, 6):
            ban_ = rong * (.75 + .6 * math.sin(PI * t)) * (1 - .65 * t)
            soi.append((goc + (math.cos(g + t * 2.6) * ban_ + nghieng * t * t, t * cao * (1 + .28 * (i % 3 == 0) - .18 * (i % 3 == 1)) - .03, math.sin(g + t * 2.6) * ban_)) * m)
        K.ong(soi, [.030 if to else .025, .022, .003], NAU if i % 2 else NAU_SAM, canh=6, muot=3)
    for h in (1, -1):
        K.xoan((goc + (0, .02, h * .085)) * m, (0, 0, h), (s, .2, 0), .062 if to else .048, .022, NAU_SAM, chieu=s * h, so=16, canh=6, muot=2)


def _noi1(x, moc, gia):
    return float(np.interp(x, moc, gia))


def mat_ao(u, v, them=0.0):
    """Mặt áo phủ lòng: u ngang (0 mép trái, 1 mép phải), v từ đai (0) xuống gấu (1)."""
    s = u * 2 - 1
    rong = _noi1(v, (0, .14, .30, .52, .72, .88, 1), (.31, .56, .72, .73, .75, .82, .90))
    x = s * rong
    g = math.exp(-((abs(x) - .47) / .20) ** 4)                    # hai khối gối tròn
    y_goi = _noi1(v, (0, .14, .28, .40, .60, .80, 1), (1.09, 1.12, 1.08, .97, .73, .50, .30))
    y_giua = _noi1(v, (0, .14, .28, .40, .60, .80, 1), (1.06, .95, .83, .72, .56, .42, .31))
    z_goi = _noi1(v, (0, .14, .28, .40, .60, .80, 1), (.25, .40, .525, .565, .545, .54, .60))
    z_giua = _noi1(v, (0, .14, .28, .40, .60, .80, 1), (.28, .33, .36, .385, .43, .48, .54))
    y = y_giua + (y_goi - y_giua) * g
    z = z_giua + (z_goi - z_giua) * g
    mep = max(0.0, abs(x) - .56) / .34                            # hai mép quặt ra sau
    z -= .42 * mep ** 1.7
    p_ = max(0.0, v - .6) / .4
    z += .030 * p_ * math.sin(s * 34) + .012 * math.sin(v * 19 + s * 9) * (1 - p_)
    y += .035 * max(0.0, v - .88) / .12 * math.cos(s * 17)
    return np.array((x, y, z + them))


def ao_goi(K):
    luoi_ = np.array([[mat_ao(u, v) for u in np.linspace(0, 1, 96)] for v in np.linspace(0, 1, 40)])
    K.mat(luoi_, SON, ra=lambda q: np.broadcast_to((0, .5, 1.0), q.shape))
    K.mat(luoi_[::2, ::2] - np.array((0, 0, .03)), SON_SAM, ra=lambda q: np.broadcast_to((0, -.5, -1.0), q.shape))

    def duong_(ds, r, col, canh=7, muot=3, them=.008):
        K.ong([mat_ao(u, v, them) for u, v in ds], r, col, canh=canh, muot=muot)

    # gấu áo hai lớp: nẹp chàm rồi chỉ thếp; hai mép bên
    duong_([(u, 1.0) for u in np.linspace(0, 1, 56)], .022, SON)                         # gấu là nếp đỏ, chỉ một chỉ thếp
    duong_([(u, .93) for u in np.linspace(0, 1, 40)], .008, VANG_CU)
    for i in range(23):
        u_ = (i + .5) / 23
        duong_([(u_, .84), (u_ + .004, .93), (u_, 1.0)], .016, SON_SAM if i % 2 else SON, canh=5, muot=2, them=.006)
    for u in (0.0, 1.0):
        duong_([(u, v) for v in np.linspace(0, 1, 16)], .020, VANG_CU)
    duong_([(u, .10) for u in np.linspace(.08, .92, 30)], .011, VANG_CU)
    for s_ in (-1, 1):
        uk = .5 + s_ * .47 / (2 * .73)
        # nếp viền quanh khối gối
        duong_([(uk + .19 * math.cos(g), .43 + .31 * math.sin(g)) for g in np.linspace(0, 2 * PI, 40)], .018, SON)
        duong_([(uk + .175 * math.cos(g), .43 + .29 * math.sin(g)) for g in np.linspace(0, 2 * PI, 40)], .008, VANG_CU)
        # hổ phù nổi dày ôm theo mặt gối, quanh là cụm mây chạm
        p, q = mat_ao(uk, .44, .016), mat_ao(uk, .30, .016)
        d1 = mat_ao(uk + .05, .44) - mat_ao(uk - .05, .44)
        d2 = mat_ao(uk, .32) - mat_ao(uk, .56)
        huong = dv(np.cross(d1, d2))
        if huong[2] < 0:
            huong = -huong
        ho_phu(K, p + huong * .012, .46, .47, huong=huong, len_=dv(d2), vang=VANG_CU, sang=VANG, cu=SON_SAM, day=1.5)
        for i in range(9):
            g = -PI * .15 + i * PI * 1.3 / 8
            c_ = mat_ao(uk + .165 * math.cos(g), .43 - .27 * math.sin(g), .018)
            K.xoan(c_, huong, (math.cos(g), math.sin(g), 0), .040, .016, LAM if i % 3 == 1 else VANG_CU, chieu=1 if i % 2 else -1)
        for i, (du, v_) in enumerate(((-.17, .70), (-.06, .76), (.06, .76), (.17, .70), (-.12, .82), (.12, .82), (0, .84))):
            K.xoan(mat_ao(uk + du * .8, v_, .018), (0, .2, 1), (du if du else .01, -1, 0), .036, .012, VANG_CU if i % 2 else VANG, chieu=1 if du > 0 else -1)
    for s_ in (-1, 1):                                          # hoa dây giữa vạt
        for u_, v_, rr in ((.07, .52, .055), (.10, .68, .050), (.06, .82, .048)):
            K.xoan(mat_ao(.5 + s_ * u_, v_, .012), (0, .1, 1), (s_, .3, 0), rr, .011, VANG_CU, chieu=-s_, vong_=2.1)
    duong_([(.5 + x, v) for x, v in ((-.15, .10), (-.135, .40), (-.15, .66), (-.10, .86), (0, .90), (.10, .86), (.15, .66), (.135, .40), (.15, .10))], .014, VANG_CU, muot=6, them=.014)


def mu(K, chop='la', dai=.40, truoc=1.0, cao_mu=0.0, than_mu=None, nen=None):
    """Mũ Hộ pháp: đai chạm dày sát đầu, hàng lá nhỏ, ô đỏ giữa trán; dải mềm chạm hoa ôm má, vòng ra sau gáy."""
    y0, cz = 2.165, .035
    nen = nen or VANG_CU                    # màu nền thân mũ và dải che tai
    K.than([(0, y0 - .012, cz, .174, .192, 2), (0, y0 + .04, cz - .004, .180, .198, 2), (0, y0 + .10, cz - .010, .188, .204, 2),
            (0, y0 + .135, cz - .016, .162, .176, 2), (0, y0 + .17, cz - .022, .10, .11, 2), (0, y0 + .188, cz - .025, .02, .02, 2)],
           nen, nu=48, nv=16)

    def tren(a, y, them=0.0):               # điểm trên vành mũ
        t_ = np.clip((y - y0) / .10, 0, 1)
        return np.array((math.sin(a) * (.178 + .012 * t_ + them), y, cz - .010 * t_ + math.cos(a) * (.196 + .010 * t_ + them)))

    for dy, r, mau in ((-.004, .012, VANG), (.034, .007, VANG_SANG), (.100, .009, VANG)):
        K.ong([tren(a, y0 + dy, .004) for a in np.linspace(-PI, PI, 52)], r, mau, canh=6, muot=2)
    for i in range(34):                     # chuỗi ngọc đai dưới
        a = i / 34 * 2 * PI
        K.ep(tren(a, y0 + .016, .008), .0105 if i % 2 == 0 else .0075, SON if i % 4 == 0 else VANG_SANG, nu=7, nv=5)
    for i in range(20):                     # chạm nổi dày: xoắn mây xen hoa
        a = (i + .5) / 20 * 2 * PI
        ra = (math.sin(a), 0, math.cos(a))
        K.xoan(tren(a, y0 + .068, .004), ra, (0 if i % 2 else 1, 1, 0), .028, .010, VANG if i % 4 < 2 else VANG_SANG, chieu=1 if i % 2 else -1, so=14, canh=5, muot=1)
        if i % 2:
            hoa(K, tuple(tren(a + PI / 20, y0 + .068, .004)), .020, huong=ra, loi=SON)
    for i in range(30):                     # hàng lá nhỏ mọc sát nhau trên vành
        a = i / 30 * 2 * PI
        ra = np.array((math.sin(a), 0, math.cos(a)))
        cao = .066 if i % 3 == 0 else .046
        la(K, tren(a, y0 + .103), np.array((0, 1.0, 0)) + ra * .10, ra, cao, .021, ngoc=False, w=.6)
    for i in range(16):
        a = (i + .5) / 16 * 2 * PI
        K.xoan(tren(a, y0 + .130, -.010), (math.sin(a), .5, math.cos(a)), (0, 1, 0), .022, .009, SON if i % 3 == 0 else VANG_CU, chieu=1 if i % 2 else -1, so=14, canh=5, muot=1)
    # cụm giữa trán: ô đỏ viền vàng, ngọc trắng, chỏm lá cao
    K.ep(tuple(tren(0, y0 + .104, .014)), (.052, .034, .014), SON, nu=12, nv=8)
    K.ong([tren(0, y0 + .104, .022) + (math.cos(a) * .056, math.sin(a) * .037, 0) for a in np.linspace(0, 2 * PI, 22)], .0075, VANG, canh=6, muot=2)
    K.ep(tuple(tren(0, y0 + .106, .028)), (.016, .012, .008), TRANG, nu=8, nv=6)
    la(K, tren(0, y0 + .135), np.array((0, 1.0, .06)), np.array((0, 0, 1.0)), .105, .042, ngoc=True, w=.6)
    hoa(K, tuple(tren(0, y0 + .050, .012)), .032)
    if cao_mu:                                  # thân mũ cao (Kim Cương): vòm sơn, đai thếp, bông cúc trước trán
        K.than([(0, y0 + .12, cz - .015, .168, .182, 2.3), (0, y0 + .12 + cao_mu * .55, cz - .02, .148, .158, 2.2),
                (0, y0 + .14 + cao_mu, cz - .025, .105, .112, 2), (0, y0 + .19 + cao_mu, cz - .025, .028, .030, 2)], than_mu, nu=36, nv=14)
        for dy_, rx_, rz_ in ((.135, .170, .185), (.12 + cao_mu * .62, .148, .158), (.14 + cao_mu, .108, .116)):
            K.ong([(math.sin(a) * rx_, y0 + dy_, cz - .02 + math.cos(a) * rz_) for a in np.linspace(-PI, PI, 34)], .010, VANG, canh=5, muot=2)
        hoa(K, (0, y0 + .10 + cao_mu * .62, cz + .155), .060, loi=SON)
        for s_ in (-1, 1):
            hoa(K, (s_ * .115, y0 + .10 + cao_mu * .55, cz + .105), .036, huong=(s_ * .7, 0, .7))
            K.xoan((s_ * .055, y0 + .16 + cao_mu * .85, cz + .105), (s_ * .3, .4, 1), (s_, .4, 0), .040, .013, VANG, chieu=-s_, so=14, canh=5, muot=1)
        y0 = y0 + cao_mu
    K.ong([(0, y0 + .18, cz - .025), (0, y0 + .215, cz - .025)], [.032, .016], VANG, canh=10, muot=3)
    if chop == 'la':
        K.ep((0, y0 + .232, cz - .025), .022, SON, nu=9, nv=7)
    elif chop == 'lua':                     # chỏm ngọn lửa đỏ trên bông cúc
        hoa(K, (0, y0 + .235, cz + .01), .055)
        K.ep((0, y0 + .235, cz - .025), (.060, .045, .050), SON, nu=12, nv=8)
        for x_, cao, cong in ((0, .19, .012), (-.030, .12, -.030), (.030, .12, .030), (-.014, .15, -.012)):
            K.ong([(x_ * .6, y0 + .255, cz - .025), (x_ * 1.4 + cong, y0 + .255 + cao * .45, cz - .02), (x_ - cong * .4, y0 + .255 + cao * .75, cz - .025), (x_ * .8, y0 + .255 + cao, cz - .03)],
                  [.020, .024, .012, .002], SON, canh=7, muot=5)
    elif chop == 'lua_vang':                # chùm lửa vàng cam trên bông cúc
        hoa(K, (0, y0 + .235, cz + .012), .058)
        K.ong([(0, y0 + .215, cz - .025), (0, y0 + .258, cz - .025)], [.030, .052], VANG, canh=12, muot=2)
        cam_ = (232, 118, 20, 2)
        for x_, z_, cao, cong, r_ in ((0, 0, .20, .016, .030), (-.032, .006, .135, -.040, .022), (.032, .006, .135, .040, .022), (-.015, .022, .155, -.014, .020), (.017, -.020, .165, .022, .020)):
            ds = [(x_ * .5, y0 + .262, cz - .025 + z_), (x_ * 1.3 + cong, y0 + .262 + cao * .36, cz - .025 + z_),
                  (x_ - cong * .5, y0 + .262 + cao * .70, cz - .025 + z_), (x_ * .9 + cong * .7, y0 + .262 + cao, cz - .025 + z_)]
            K.ong(ds, [r_, r_ * 1.05, r_ * .55, .0015], cam_, canh=8, muot=5)
            K.ong([(a, b, c + r_ * .8) for a, b, c in ds], [.008, .007, .004, .001], VANG_SANG, canh=5, muot=5)
    else:                                   # chỏm nhọn sơn sẫm, đầu có đôi cánh nhỏ
        K.ong([(0, y0 + .19, cz - .025), (0, y0 + .24, cz - .025), (0, y0 + .30, cz - .025)], [.075, .040, .016], XAM_MO, canh=14, muot=4)
        for dy_, r_ in ((.215, .058), (.262, .030)):
            K.ong([(math.cos(a) * r_, y0 + dy_, cz - .025 + math.sin(a) * r_) for a in np.linspace(0, 2 * PI, 18)], .007, VANG, canh=5, muot=2)
        K.ong([(0, y0 + .30, cz - .025), (0, y0 + .36, cz - .025)], [.010, .004], VANG_CU, canh=6, muot=2)
        for s in (-1, 1):
            K.ong([(0, y0 + .325, cz - .025), (s * .035, y0 + .345, cz - .025), (s * .058, y0 + .330, cz - .025)], [.012, .009, .003], XAM_MO, canh=6, muot=4)
        K.ep((0, y0 + .365, cz - .025), .016, VANG_SANG, nu=8, nv=6)
    y0 -= cao_mu
    for s in (-1, 1):                       # chóp nhọn hai bên mũ
        goc_ = tren(s * PI * .45, y0 + .09)
        K.ong([goc_, goc_ + (s * .045, .030, 0), goc_ + (s * .062, .085, -.01)], [.030, .018, .003], VANG_CU, canh=8, muot=4)
        K.xoan(goc_ + (s * .018, .012, .022), (s * .5, 0, 1), (s, .6, 0), .030, .011, VANG, chieu=-s)

    # dải che: mềm, chạm hoa dày, ôm sát má và vòng ra sau gáy
    A0 = 58 * PI / 180

    def dai_che(a, v_, them=0.0):
        sau = max(0.0, -math.cos(a))
        dai_ = dai - .07 * sau + .016 * abs(math.sin(a * 7))
        song = 1 + .030 * math.sin(a * 11) * v_
        rx = (.214 + .040 * v_ ** 1.5) * song + them          # rộng hơn sọ để da không lòi qua
        rz = (.214 + .006 * v_ - .030 * sau * v_) * song + them
        return np.array((math.sin(a) * rx, y0 + .006 - v_ * dai_, cz - .015 * v_ + math.cos(a) * rz))

    goc_a = np.linspace(A0, 2 * PI - A0, 40)
    xuyen = lambda q: (q - (0, 0, cz)) * (1, 0, 1)
    K.mat(np.array([[dai_che(a, v_) for a in goc_a] for v_ in np.linspace(0, 1, 14)]), nen, ra=xuyen)
    K.mat(np.array([[dai_che(a, v_, -.012) for a in goc_a] for v_ in np.linspace(0, 1, 14)]), SON_SAM, ra=lambda q: -xuyen(q))
    for a in (A0, 2 * PI - A0):
        K.ong([dai_che(a, v_, -.004) for v_ in np.linspace(0, 1, 10)], .011, VANG, canh=6, muot=3)
    K.ong([dai_che(a, 1.0, -.004) for a in goc_a], .010, VANG, canh=6, muot=2)
    for j, v_ in enumerate(np.linspace(.07, .90, 8)):
        so = 17
        for i in range(so):
            a = A0 + .07 + (i + .5 * (j % 2)) / so * (2 * PI - 2 * A0 - .10)
            if math.cos(a) < -.35 and (i + j) % 3:        # sau gáy thưa hoạ tiết
                continue
            p = dai_che(a, v_, .004)
            ra = (math.sin(a), 0, math.cos(a))
            if (i + j) % 2:
                K.xoan(p, ra, (1 if i % 2 else -1, .5, 0), .021, .009, VANG if (i + j) % 4 == 1 else VANG_SANG, chieu=1 if i % 2 else -1, so=14, canh=5, muot=1)
            else:
                K.ep(tuple(p), .0105, SON if j % 3 == 0 else VANG, nu=7, nv=5)

    for s in (-1, 1):                       # hai dải rộng buông trước vai, khung lấy khuôn mặt
        def dai_truoc(u, v_, them=0.0, s=s):
            x = s * (.174 + .016 * v_ + u * (.062 + .030 * v_) * truoc + .006 * math.sin(v_ * 11))
            y = y0 - .012 - v_ * (dai + .01 + .02 * math.sin(u * PI))
            z = cz + .092 - .050 * u * u + .018 * v_ + them
            return np.array((x, y, z))

        ra_t = lambda q: np.broadcast_to((0, 0, 1.0), q.shape)
        K.mat(np.array([[dai_truoc(u, v_) for u in np.linspace(0, 1, 6)] for v_ in np.linspace(0, 1, 14)]), nen, ra=ra_t)
        K.mat(np.array([[dai_truoc(u, v_, -.012) for u in np.linspace(0, 1, 6)] for v_ in np.linspace(0, 1, 14)]), SON_SAM, ra=lambda q: -ra_t(q))
        for u in (0.0, 1.0):
            K.ong([dai_truoc(u, v_, .004) for v_ in np.linspace(0, 1, 10)], .008, VANG, canh=5, muot=2)
        K.ong([dai_truoc(u, 1.0, .004) for u in np.linspace(0, 1, 6)], .008, VANG, canh=5, muot=2)
        for j, v_ in enumerate(np.linspace(.07, .91, 9)):
            for i, u in enumerate((.28, .72)):
                p = dai_truoc(u, v_ + .045 * i, .006)
                if (i + j) % 2:
                    K.xoan(p, (0, 0, 1), (s * (1 if i else -1), .5, 0), .020, .009, VANG if j % 4 < 2 else VANG_SANG, chieu=s * (1 if i else -1), so=14, canh=5, muot=1)
                else:
                    K.ep(tuple(p), .0105, SON if j % 3 == 0 else VANG_SANG, nu=7, nv=5)


def dung(do=False, muc=1.0):
    K, S = Khuon(.82 if muc > .8 else muc), Khuon(muc)        # S: da mặt, da tay giữ nét sạch, không lão hoá
    khieu(K, S, do)
    if muc > .8:
        K.gon(.62, tu=36)                             # bỏ 62% mặt mỗi mảnh: mỗi pho dưới 64 000 đỉnh, một khúc
    else:                                             # bản xa: bỏ hạt nhỏ, ép từng mảnh, không lem màu
        K.gon_xa(bo=.14, thay=.34, ti_le=.76)        # cả pho còn 8 đến 9 nghìn đỉnh
        S.gon_xa(bo=.0, thay=.0, ti_le=.6)
    v, n, c, t = loang_son(*lao_hoa(*K.xong(), manh=.82), do_=.055)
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
