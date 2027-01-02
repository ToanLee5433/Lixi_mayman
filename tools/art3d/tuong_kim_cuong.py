# Hai pho Kim Cương đứng cầm đại đao ở chùa Hộ (chùa Keo), nặn theo ảnh kim-cuong-thang-01 và -02 (không gắn tên riêng vì chưa có nguồn).
# kim_cuong_1: đao ở tay TRÁI của tượng (bên phải người xem), tay kia chống hông, mũ chỏm lửa, ngực giáp vảy vàng.
# kim_cuong_2: đao ở tay PHẢI của tượng (bên trái người xem), tay kia đặt ở đai, mũ chỏm nhọn sẫm, áo bào đỏ phủ ngực.
# Toạ độ đọc thẳng từ điểm ảnh: x = (px - tâm) * k, y = (chân - py) * k.
# Dùng: python tuong_kim_cuong.py          -> ghi art/3d/chua-kim-cuong(.bin, -nhe.bin)
import math, os, sys
import numpy as np

import tuong_mat
import tuong_ho_phap as H
import tuong_ho_phap_net
import tuong
from tuong_cd import dv
from tuong_ve import Khuon, noi, lao_hoa, goi, SON, SON_SAM, VANG, VANG_SANG, VANG_CU, LAM, XAM, DEN, NGA, DA_DA, TRANG, HONG
from tuong_phu_dieu import ho_phu, hoa, hat_day, ban_tay, nam_tay, dat

PI = math.pi
XAM_MO = H.XAM_MO
SO_DO = {  # tâm x, py chân, k, py mắt
    1: (212, 842, .0045, 262),
    2: (232, 810, .00465, 252),
}


def ky_lan(K, p):
    """Con lân thếp chạy trên mây giữa tấm hộ tâm."""
    d = lambda x, y, z=0.0: tuple(p + np.array((x, y, z)))
    K.ong([d(-.095, -.005, .004), d(-.04, .012, .022), d(.035, .000, .022), d(.075, .030, .014)], [.022, .038, .036, .028], VANG, canh=10, muot=5)
    K.ep(d(.095, .062, .018), (.042, .036, .030), VANG_SANG, nu=12, nv=9)
    K.ep(d(.132, .052, .020), (.024, .018, .020), VANG, nu=9, nv=7)
    K.ep(d(.102, .074, .048), (.007, .007, .005), DEN, nu=6, nv=5)
    for dx_, dy_ in ((.065, .095), (.100, .104)):
        K.ong([d(dx_, dy_ - .012, .016), d(dx_ - .022, dy_ + .022, .012)], [.009, .002], VANG_CU, canh=6, muot=2)
    for x0, g1, g2 in ((-.08, (-.125, -.055), (-.095, -.085)), (-.045, (-.035, -.065), (-.065, -.095)),
                       (.035, (.080, -.050), (.062, -.092)), (.060, (.120, -.015), (.140, -.055))):
        K.ong([d(x0, -.008, .016), d(g1[0], g1[1], .024), d(g2[0], g2[1], .014)], [.018, .012, .008], VANG, canh=7, muot=4)
    for i, (dx_, dy_) in enumerate(((.060, .050), (.040, .038), (.062, .014))):
        K.xoan(p + np.array((dx_, dy_, .030)), (0, 0, 1), (-1, .6, 0), .022, .009, VANG_CU, chieu=1 if i % 2 else -1)
    K.ong([d(-.095, .005, .010), d(-.135, .040, .012), d(-.120, .085, .012), d(-.085, .095, .008)], [.018, .016, .011, .003], VANG_SANG, canh=7, muot=5)
    for i, (dx_, dy_) in enumerate(((-.10, -.115), (-.01, -.118), (.09, -.112), (-.135, -.06), (.135, .00))):
        K.xoan(p + np.array((dx_, dy_, .004)), (0, 0, 1), (1 if i % 2 else -1, .3, 0), .032, .011, VANG_CU, chieu=1 if i % 2 else -1)


def dau(K, S, so, eye_y):
    kc1 = so == 1
    mat_ = dict(da=DA_DA, tai=None, ria=None, so_mat=10000 if S.muc > .8 else 700, net=tuong_ho_phap_net.kim_cuong(), lao=H.son_cu,
                mat_x=.062, mat_rong=.033, dai=1.38, ham=1.3, ma=1.3, rong=1.08, mui=1.16, mieng=1.25, cam=1.14, vuong=.9, go_ma=.8,
                rau=(96, 80, 68, 0), rau_rong=.070 if kc1 else .082, rau_y=-.200, rau_day=-.400 if kc1 else -.340, rau_nhon=.80)
    v, n, c, t = tuong_mat.dau(**mat_)
    S.them_san(v * np.array((1.18, 1.045, 1.09)) + np.array((0, eye_y - .0125, .06)), n, c, t)
    M = Khuon(K.muc)
    H.mu(M, chop='lua' if kc1 else 'nhon', dai=.34, truoc=.72, cao_mu=.14, than_mu=SON if kc1 else XAM_MO)
    dat(K, M, (0, eye_y - .0125 - 2.05, 0), np.eye(3))


def dai_dao(K, x, z, y_tay, y_chuoi, y_mui, ra):
    """Đại đao: cán son dựng đứng, khâu thếp, lưỡi hẹp dài màu ngà cong nhẹ ở mũi."""
    K.ong([(x, .03, z), (x, y_chuoi, z)], .022, SON, canh=10, muot=1)
    K.ong([(x, .02, z), (x, .10, z)], [.014, .028], VANG_CU, canh=10, muot=2)
    for y, r in ((y_chuoi - .02, .036), (y_chuoi + .035, .044), (y_chuoi + .085, .030)):
        K.ep((x, y, z), (r, .030, r), VANG, nu=12, nv=8)
    y0 = y_chuoi + .10

    def luoi_(u, v_, them):
        cong = ra * .085 * v_ ** 3
        be = .029 * (1 - v_ ** 4) * (1 + .25 * math.sin(PI * min(1, v_ * 1.6))) + .001
        return np.array((x + cong + (u - .5) * 2 * be, y0 + (y_mui - y0) * v_, z + them * (1 - abs(u - .5) * 1.6)))

    for them in (.012, -.012):
        K.mat(np.array([[luoi_(u, v_, them) for u in (0, .25, .5, .75, 1)] for v_ in np.linspace(0, 1, 16)]), NGA, ra=lambda q, t_=them: np.broadcast_to((0, 0, t_), q.shape))
    K.ong([(x, y0 - .02, z), (x, y0 + .06, z)], [.040, .020], VANG_CU, canh=10, muot=2)
    nam_tay(K, (x, y_tay, z), (0, 1, 0), (ra * .6, 0, .8), DA_DA, co=1.25, vong=None)


def than(K, S, so):
    """Thân đứng: hia trên bệ mây, áo dài son, đai mặt thú, giáp ngực, vai, tay, dải lụa hai vòng."""
    kc1 = so == 1
    cx, chan, k, _ = SO_DO[so]
    n0, m0 = len(K.V), len(S.V)
    q = lambda px, py, z=0.0: ((px - cx) * k, (chan - py) * k, z)

    # ---------- bệ mây và hia ----------
    for i, (x, y, z, r, mau) in enumerate(((-.30, .11, .10, .15, TRANG), (-.06, .13, .15, .17, HONG), (.20, .12, .12, .16, LAM), (.36, .09, .04, .12, TRANG),
                                           (0, .10, -.10, .22, XAM_MO), (-.24, .22, -.02, .11, LAM), (.14, .24, .02, .12, TRANG))):
        K.ep((x, y, z), (r * 1.38, r * .86, r), mau, nu=18, nv=12)
        K.xoan((x, y, z + r * .88), (0, 0, 1), (1 if i % 2 else -1, .25, 0), r * .62, .022, VANG if i % 3 == 0 else TRANG, chieu=1 if i % 2 else -1)
    K.than([(0, 0, .02, .50, .30, 3.2), (0, .05, .02, .48, .28, 3.0)], XAM_MO, nu=40, nv=3)
    for s in (-1, 1):
        # hia đen mũi son cong vểnh ra ngoài
        K.ong([(s * .27, .50, .02), (s * .38, .22, .08), (s * .46, .09, .15)], [.14, .125, .11], XAM_MO, canh=14, muot=6)
        K.ong([(s * .40, .09, .11), (s * .53, .075, .22), (s * .62, .13, .26), (s * .62, .21, .25), (s * .57, .22, .245)], [.115, .098, .070, .044, .028], SON, canh=12, muot=6)
        K.ong([(s * .33, .24, .09), (s * .40, .28, .11), (s * .46, .22, .12)], .018, VANG, canh=6, muot=4)
        K.xoan((s * .52, .11, .30), (s * .3, 0, 1), (s, .4, 0), .040, .012, VANG, chieu=-s)
        for q_, r_ in ((.30, .138), (.62, .122)):             # hai đai thếp quanh cổ hia
            p_ = np.array((s * .27, .50, .02)) * (1 - q_) + np.array((s * .40, .18, .095)) * q_
            K.ong([p_ + np.array((math.cos(a) * r_, .18 * math.cos(a) * r_ * s, math.sin(a) * r_)) for a in np.linspace(0, 2 * PI, 22)], .014, VANG_CU, canh=6, muot=2)
        hoa(K, (s * .37, .27, .19), .055, huong=(s * .3, .2, 1))

    # ---------- áo dài phủ chân ----------
    def noi_ao(g, t):
        return .052 * np.sin(g * 11) * (1 - t) ** 1.3 + .022 * np.sin(g * 5 + 1) * (1 - t)

    def mau_ao(G, T_, P):
        y = P[:, :, 1].ravel()
        col = np.empty((y.size, 4)); col[:] = SON
        col[y < .395] = SON_SAM          # gấu áo thật là nếp đỏ, không viền xanh đen
        return col

    K.than([(0, .34, .0, .58, .305, 2.4), (0, .60, .005, .48, .265, 2.4), (0, .90, .01, .40, .24, 2.4), (0, 1.20, .01, .345, .225, 2.5), (0, 1.46, .01, .325, .22, 2.5)],
           SON, nu=64, nv=24, noi_=noi_ao, ham_mau=mau_ao, bit=(True, False))
    # nẹp trước: dải thếp có hoa, ngọc xanh, hai dải lụa chàm buông hai bên
    duong_n = [(0, 1.34, .275), (0, 1.05, .285), (0, .80, .29), (0, .55, .305)]
    K.dai_lua(duong_n, (.23, .21, .19, .17), VANG_CU, vien=VANG, day=.022, nv=24)
    f_ = noi(duong_n)
    for i_, q_ in enumerate((.20, .45, .72, .93)):
        p = f_(q_) + np.array((0, 0, .025))
        if i_ == 2:
            K.ep(tuple(p), (.060, .045, .022), LAM, nu=14, nv=10)
            K.ong([p + (math.cos(a) * .068, math.sin(a) * .052, .006) for a in np.linspace(0, 2 * PI, 22)], .010, VANG, canh=5, muot=2)
        else:
            hoa(K, tuple(p), .055)
        for s in (-1, 1):
            K.xoan(p + np.array((s * .065, -.06, -.004)), (0, 0, 1), (s, .5, 0), .030, .010, VANG_SANG, chieu=-s)
    for s in (-1, 1):
        d_ = [(s * .16, 1.36, .24), (s * .175, 1.05, .285), (s * .15, .82, .30), (s * .17, .64, .31), (s * .25, .55, .30), (s * .29, .60, .29)]
        K.dai_lua(d_, (.07, .085, .085, .08, .055, .012), XAM_MO, vien=VANG_CU, song=.008, nv=30, day=.02)
        for i_, q_ in enumerate((.12, .32, .52)):
            K.xoan(noi(d_)(q_) + np.array((0, 0, .025)), (0, 0, 1), (s * (1 if i_ % 2 else -1), .6, 0), .028, .008, LAM if i_ % 2 else VANG_CU, chieu=1 if i_ % 2 else -1)
        for j, y in enumerate((.56, .82, 1.08)):               # hoa thếp chìm trên vạt áo
            x = s * (.27 + .03 * (2 - j))
            hoa(K, (x, y, .235 - .02 * j), .040, huong=(s * .6, 0, .8), mau=VANG_CU)

    # ---------- thân trên ----------
    def mau_than(G, T_, P):
        y, g, x = P[:, :, 1].ravel(), G.ravel(), P[:, :, 0].ravel()
        col = np.empty((y.size, 4)); col[:] = SON
        truoc = np.cos(g) > .2
        if kc1:
            col[truoc & (y > 1.94) & (np.abs(x) < .31)] = VANG_CU
        else:
            col[(np.abs(x) > .26) & (y < 1.9)] = XAM_MO
        return col

    K.than([(0, 1.42, .01, .33, .22, 2.6), (0, 1.60, .02, .315, .235, 2.5), (0, 1.80, .01, .33, .225, 2.5), (0, 2.02, .0, .38, .205, 2.7),
            (0, 2.17, -.01, .42, .175, 2.7), (0, 2.26, -.015, .28, .135, 2.3), (0, 2.34, -.01, .11, .10, 2.0)], SON, nu=72, nv=40, ham_mau=mau_than)

    def mat_nguc(x, y, them=0.0):
        rz = np.interp(y, (1.6, 1.8, 2.02, 2.17, 2.26), (.255, .235, .205, .165, .12))
        rx = np.interp(y, (1.6, 1.8, 2.02, 2.17, 2.26), (.315, .33, .38, .42, .28))
        return np.array((x, y, rz * max(0.0, 1 - abs(x / rx) ** 2.6) ** (1 / 2.6) + them))

    if kc1:
        for h in range(9):                                  # vảy giáp ngực
            y = 1.965 + .034 * h
            for i in range(-8, 9):
                x = (i + .5 * (h % 2)) * .040
                if abs(x) > .31 - .016 * h or abs(abs(x) - .012 - (y - 1.96) * .42) < .034:
                    continue
                K.ong([mat_nguc(x - .020, y + .022, .004), mat_nguc(x - .012, y - .002, .012), mat_nguc(x, y - .012, .014), mat_nguc(x + .012, y - .002, .012), mat_nguc(x + .020, y + .022, .004)],
                      .0066, VANG_SANG if (i + h) % 3 == 0 else VANG, canh=4, muot=2)
        for s in (-1, 1):                                   # cổ áo chữ V và hai nẹp sườn màu lục, viền thếp
            ve = [mat_nguc(s * (.012 + (y - 1.96) * .42), y, .016) for y in np.linspace(1.975, 2.27, 12)]
            K.ong(ve, .020, LAM, canh=8, muot=3)
            K.ong([p + np.array((s * .022, 0, .004)) for p in ve], .007, VANG, canh=5, muot=2)
            K.ong([mat_nguc(s * .268, y, .012) for y in np.linspace(1.55, 1.96, 10)], .022, LAM, canh=8, muot=3)
            K.ong([mat_nguc(s * .298, y, .012) for y in np.linspace(1.55, 1.96, 10)], .008, VANG, canh=5, muot=2)
        # tấm hộ tâm vuông son viền vàng, mặt thú thếp
        def tam(u, v_):
            x = (u * 2 - 1) * (.225 - .03 * (2 * v_ - 1) ** 4)
            y = 1.52 + .46 * v_ + .025 * math.sin(PI * u) * (v_ > .9)
            return mat_nguc(x, y, .030 + .012 * math.sin(PI * u))

        K.mat(np.array([[tam(u, v_) for u in np.linspace(0, 1, 16)] for v_ in np.linspace(0, 1, 14)]), SON, ra=lambda p: np.broadcast_to((0, 0, 1.0), p.shape))
        vien = [tam(u, 0) for u in np.linspace(0, 1, 9)] + [tam(1, v_) for v_ in np.linspace(0, 1, 9)] + [tam(u, 1) for u in np.linspace(1, 0, 9)] + [tam(0, v_) for v_ in np.linspace(1, 0, 9)]
        K.ong([p + np.array((0, 0, .008)) for p in vien], .019, VANG, canh=7, muot=3)
        p_ = tam(.5, .83) + np.array((0, 0, .02))          # cụm mây đỉnh tấm
        hoa(K, tuple(p_), .062, loi=SON)
        for s in (-1, 1):
            for dx_, dy_, r_ in ((.075, .005, .040), (.135, -.018, .030)):
                K.xoan(p_ + (s * dx_, dy_, -.006), (0, 0, 1), (s, .5, 0), r_, .015, VANG if r_ > .035 else VANG_SANG, chieu=-s)
        ky_lan(K, tam(.5, .42) + np.array((0, 0, .022)))
        for s in (-1, 1):
            for v_ in (.14, .44, .64):
                K.xoan(tam(.5 + s * .38, v_) + np.array((0, 0, .016)), (0, 0, 1), (s, .4, 0), .040, .013, VANG, chieu=-s)
    else:
        K.dai_lua([mat_nguc(-.17, 2.24, .02), mat_nguc(-.05, 2.10, .03), mat_nguc(.10, 1.99, .035), mat_nguc(.24, 1.86, .02)], (.075, .075, .07, .06), SON, vien=VANG, day=.02, nv=24)
        K.ong([mat_nguc(-.22, 2.22, .025), mat_nguc(-.08, 2.07, .04), mat_nguc(.06, 1.99, .045)], .012, VANG, canh=6, muot=5)
        hoa(K, tuple(mat_nguc(0, 2.07, .055)), .060)
        for s in (-1, 1):
            p = mat_nguc(s * .14, 1.74, .022)
            hoa(K, tuple(p), .105, huong=(s * .3, 0, 1), loi=VANG, canh_=12, day=.9)
            K.ong([p + (math.cos(a) * .112, math.sin(a) * .112, .004) for a in np.linspace(0, 2 * PI, 26)], .011, VANG_CU, canh=5, muot=2)
            K.xoan(mat_nguc(s * .20, 1.96, .020), (s * .3, 0, 1), (s, .3, 0), .045, .015, VANG, chieu=-s)
        K.dai_lua([mat_nguc(0, y, .022) for y in (1.88, 1.74, 1.62, 1.50)], (.085, .085, .085, .08), VANG_CU, vien=VANG, day=.018, nv=20)
        for y, mau in ((1.82, LAM), (1.68, VANG_SANG), (1.55, LAM)):
            K.ep(tuple(mat_nguc(0, y, .045)), (.028, .045, .018), mau, nu=10, nv=8)
    # cổ áo
    hat_day(K, [(math.sin(a) * .14, 2.30 - .05 * max(0, math.cos(a)), -.01 + math.cos(a) * .14) for a in np.linspace(-PI, PI, 24)], .013)
    K.ong([(math.sin(a) * .175, 2.28 - .08 * max(0, math.cos(a)) ** 2, -.01 + math.cos(a) * (.15 + .02 * max(0, math.cos(a)))) for a in np.linspace(-PI, PI, 40)], .014, VANG, canh=6, muot=2)

    # ---------- đai lưng và mặt thú khoá đai ----------
    def dai_(g, y=1.45, them=0.0):
        return (math.sin(g) * (.355 + them), y - .03 * max(0, math.cos(g)) ** 2, .015 + math.cos(g) * (.265 + them))

    K.than([(0, 1.40, .015, .345, .255, 2.4), (0, 1.45, .015, .355, .265, 2.4), (0, 1.50, .015, .335, .245, 2.4)], XAM_MO, nu=64, nv=6, bit=(False, False))
    for dy in (-.05, .05):
        K.ong([dai_(g, 1.45 + dy, .004) for g in np.linspace(-PI, PI, 48)], .012, VANG_CU, canh=6, muot=2)
    for i_, g in enumerate(np.linspace(-1.6, 1.6, 11)):
        if i_ % 2:
            K.ep(dai_(g, 1.45, .008), (.028, .034, .020), VANG_CU, nu=10, nv=8)
        else:
            hoa(K, dai_(g, 1.45, .012), .038, huong=(math.sin(g), 0, math.cos(g)))
    ho_phu(K, (0, 1.29, .315), .52, .36, day=1.5)

    # ---------- giáp vai ----------
    for s in (-1, 1):
        K.ep((s * .45, 2.12, -.01), (.16, .12, .15), SON, nu=24, nv=14, lan=-s * .35)
        ho_phu(K, (s * .52, 2.14, .105), .32, .25, huong=(s * .6, .18, .78), day=1.25, rau=False)

        def tua(u, v_, s=s):
            a = (u - .5) * 2.7
            r = .12 + .11 * v_ + .012 * math.sin(u * 26) * v_
            return np.array((s * (.47 + math.cos(a) * r), 2.08 - .14 * v_ + .02 * math.sin(u * 26) * v_, -.01 + math.sin(a) * r))

        K.mat(np.array([[tua(u, v_) for u in np.linspace(0, 1, 30)] for v_ in np.linspace(0, 1, 5)]), VANG_CU if not kc1 else SON, ra=lambda p, s=s: p - np.array((s * .35, 1.85, -.01)))
        K.ong([tua(u, 1) for u in np.linspace(0, 1, 30)], .011, VANG, canh=5, muot=2)

    # ---------- dải lụa chàm: hai vòng lớn hai bên đầu ----------
    for s in (-1, 1):
        if kc1:
            d_ = [(s * .31, 1.52, .27), (s * .34, 1.85, .26), (s * .39, 2.16, .19), (s * .55, 2.34, .02), (s * .73, 2.60, -.07), (s * .67, 2.86, -.10), (s * .47, 2.89, -.11), (s * .31, 2.72, -.12), (s * .24, 2.46, -.13)]
        else:
            d_ = [(s * .31, 1.52, .27), (s * .33, 1.85, .26), (s * .36, 2.14, .20), (s * .47, 2.32, .03), (s * .59, 2.52, -.07), (s * .53, 2.71, -.10), (s * .37, 2.74, -.11), (s * .26, 2.61, -.12), (s * .22, 2.42, -.13)]
        K.dai_lua(d_, (.065, .10, .12, .13, .14, .135, .115, .08, .02), XAM_MO, vien=XAM, song=.012, day=.022, nv=52)

    # ---------- tay ----------
    def canh_tay(vai, khuyu, co_tay, s):
        vai, khuyu, co_tay = np.array(vai, float), np.array(khuyu, float), np.array(co_tay, float)
        K.ong([vai, (vai + khuyu) / 2, khuyu], [.115, .10, .095], SON, canh=16, muot=6)
        K.ong([khuyu, (khuyu + co_tay) / 2, co_tay], [.090, .072, .055], SON, canh=16, muot=6)
        d = dv(co_tay - khuyu)
        u = dv(np.cross(d, (0, 0, 1)))
        w = np.cross(d, u)
        for q_, rr, mau, day_ in ((.25, .080, VANG, .016), (.72, .066, VANG_CU, .012), (.90, .060, XAM_MO, .025)):
            p = khuyu + (co_tay - khuyu) * q_
            K.ong([p + (u * math.cos(g) + w * math.sin(g)) * rr for g in np.linspace(0, 2 * PI, 22)], day_, mau, canh=6, muot=2)
        hoa(K, tuple((vai + khuyu) / 2 + np.array((s * .05, 0, .09))), .058, huong=(s * .55, 0, .83))
        K.dai_lua([tuple(khuyu + (-s * .02, .07, .02)), tuple(khuyu + (s * .12, .02, -.01)), tuple(khuyu + (s * .19, -.09, .0)), tuple(khuyu + (s * .15, -.20, .03))],
                  (.11, .23, .20, .03), SON, vien=VANG_CU, song=.028, nv=24, day=.03)

    def tay_dai(wrist, huong):
        """Bàn tay nắm đặt ở hông / đai."""
        ban_tay(S, wrist, huong, (0, 0, 1), DA_DA, co=.55, ben=1 if huong[0] > 0 else -1, k=1.75, so_mat=1400 if S.muc > .8 else 450)

    if kc1:
        canh_tay((-.42, 2.10, 0), q(48, 455, .02), q(108, 500, .20), -1)
        tay_dai(q(108, 500, .20), (.9, -.35, .1))
        canh_tay((.42, 2.10, 0), q(368, 440, .03), q(365, 398, .15), 1)
        dai_dao(K, q(366, 0)[0], .19, q(366, 376)[1], q(366, 300)[1], q(366, 30)[1], 1)
    else:
        canh_tay((-.42, 2.10, 0), q(108, 440, .03), q(134, 400, .16), -1)
        dai_dao(K, q(146, 0)[0], .21, q(146, 382)[1], q(148, 258)[1], q(158, 62)[1], 1)
        canh_tay((.42, 2.10, 0), q(390, 415, .02), q(340, 448, .21), 1)
        tay_dai(q(340, 448, .21), (-.9, -.35, .1))

    he = np.array((1.11, 1.0, 1.32))           # pho thật đậm người: nở ngang, dày thân
    for L, tu in ((K, n0), (S, m0)):
        for i in range(tu, len(L.V)):
            L.V[i] = L.V[i] * he
            L.N[i] = dv(L.N[i] / he)


def dung(so, muc=1.0):
    K, S = Khuon(.82 if muc > .8 else muc), Khuon(muc)
    cx, chan, k, mat_py = SO_DO[so]
    dau(K, S, so, (chan - mat_py) * k)
    than(K, S, so)
    if muc > .8:
        K.gon(.62, tu=36)
    else:
        K.gon_xa(bo=.125, thay=.30, ti_le=.72)       # bản xa: khoảng 8 nghìn đỉnh
        S.gon_xa(bo=.0, thay=.0, ti_le=.6)
    v, n, c, t = H.loang_son(*lao_hoa(*K.xong(), manh=.82), do_=.085)
    do_ = (c[:, 0] > 120) & (c[:, 1] < 60)              # son pho này trầm hơn, ngả nâu theo năm tháng
    c[do_, :3] *= np.array((.86, .92, .95))
    sv, sn, sc, st = S.xong()
    return (np.concatenate([v, sv]), np.concatenate([n, sn]), np.concatenate([c, sc]), np.concatenate([t, st + len(v)]))


TEN = {'kim_cuong_1': 1, 'kim_cuong_2': 2}

if __name__ == '__main__':
    ds = []
    for ten, so in TEN.items():
        g, x = dung(so), dung(so, .4)
        print(ten, 'gần', len(g[0]), len(g[3]), 'xa', len(x[0]), len(x[3]), flush=True)
        ds.append((ten, g, x))
    goi(ds, 'chua-kim-cuong')
