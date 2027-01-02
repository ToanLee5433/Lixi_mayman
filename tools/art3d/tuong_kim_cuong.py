# Hai pho Kim Cương đứng cầm đại đao ở chùa Hộ (chùa Keo), nặn theo ảnh kim-cuong-thang-01 và -02 (không gắn tên riêng vì chưa có nguồn).
# Lệch nguồn: chuakeo.com.vn/chua-phat.html viết mỗi Hộ pháp có hai Kim Cương (bốn pho), ảnh trong điện chỉ thấy mỗi bên một pho; dựng theo ảnh.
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
THEP = (166, 140, 96, 2)       # lưỡi đao thếp sẫm
SO_DO = {  # tâm x, py chân, k, py mắt
    1: (212, 842, .0045, 262),
    2: (232, 810, .00465, 252),
}


def ky_lan(K, p):
    """Con lân thếp chạy trên mây giữa tấm hộ tâm."""
    d = lambda x, y, z=0.0: tuple(p + np.array((x, y, z)))
    K.ong([d(-.095, -.005, .004), d(-.04, .012, .022), d(.035, .000, .022), d(.075, .030, .014)], [.034, .056, .052, .040], VANG, canh=12, muot=5)
    K.ep(d(.095, .062, .018), (.042, .036, .030), VANG_SANG, nu=12, nv=9)
    K.ep(d(.132, .052, .020), (.024, .018, .020), VANG, nu=9, nv=7)
    K.ep(d(.102, .074, .048), (.007, .007, .005), DEN, nu=6, nv=5)
    for i_, (x0, y0_) in enumerate(((.055, .052), (.030, .040), (.005, .035), (-.030, .038), (.075, .085))):      # bờm lửa dọc sống lưng
        K.ong([d(x0, y0_, .026), d(x0 - .030, y0_ + .028, .030), d(x0 - .040, y0_ + .062, .024)], [.017, .011, .001], VANG_SANG if i_ % 2 else VANG_CU, canh=6, muot=4)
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


def _ria_dam(net):
    """Nét mặt pho bên trái: mày đậm, ria rậm đen hơn pho bên phải."""
    ra = []
    for lop, G, mau in net:
        day = 1.0
        if lop == 3 and G.shape[0] == 5:                    # mày
            day = 1.28
        if lop == 5 and callable(mau):                      # ria
            day, mau = 1.9, tuong_ho_phap_net._lom((48, 36, 30, 1), .3)
        if day != 1.0:
            giua = G[len(G) // 2]
            G = giua + (G - giua) * day
        ra.append((lop, G, mau))
    return ra


def dau(K, S, so, eye_y):
    kc1 = so == 1
    mat_ = dict(da=DA_DA, tai=None, ria=None, so_mat=10000 if S.muc > .8 else 700, net=tuong_ho_phap_net.kim_cuong() if kc1 else _ria_dam(tuong_ho_phap_net.kim_cuong()), lao=H.son_cu,
                mat_x=.062, mat_rong=.033, dai=1.38, ham=1.3, ma=1.3, rong=1.08, mui=1.16, mieng=1.25, cam=1.14, vuong=.9, go_ma=.8,
                rau=(96, 80, 68, 0) if kc1 else (122, 114, 108, 0), rau_rong=.070 if kc1 else .098, rau_y=-.200, rau_day=-.400 if kc1 else -.340, rau_nhon=.80)
    v, n, c, t = tuong_mat.dau(**mat_)
    S.them_san(v * np.array((1.18, 1.045, 1.09)) + np.array((0, eye_y - .0125, .06)), n, c, t)
    M = Khuon(K.muc)
    H.mu(M, chop='lua_vang' if kc1 else 'nhon', dai=.34, truoc=.72, cao_mu=.14, than_mu=SON if kc1 else XAM_MO, nen=None if kc1 else SON)
    if not kc1:                                             # pho bên trái: đỉnh mũ xanh đen vút cao, núm tròn, bông thếp và ba mũi
        y = 2.165 + .14 + .355
        M.ong([(0, y - .01, .01), (0, y + .075, .01)], [.018, .010], XAM_MO, canh=10, muot=2)
        M.ep((0, y + .018, .01), (.040, .030, .040), XAM_MO, nu=14, nv=10)
        hoa(M, (0, y + .078, .022), .034)
        M.ong([(0, y + .08, .01), (0, y + .155, .01)], [.018, .002], XAM_MO, canh=8, muot=3)
        for s_ in (-1, 1):
            M.ong([(0, y + .072, .01), (s_ * .042, y + .096, .01), (s_ * .070, y + .090, .01)], [.012, .009, .002], XAM_MO, canh=6, muot=4)
    if S.muc <= .8:                                         # bản xa: vành mũ lưới thưa bị đầu lòi qua, thêm một vỏ liền
        M.than([(0, 2.142, .035, .198, .218, 2.4), (0, 2.23, .027, .202, .220, 2.4), (0, 2.302, .018, .176, .192, 2.2), (0, 2.34, .012, .10, .11, 2)],
               VANG_CU if kc1 else SON, nu=70, nv=12)
    for i in range(16):                                     # tầng lá nhọn quanh thân mũ
        a_ = i / 16 * 2 * PI
        goc_ = np.array((math.sin(a_) * .166, 2.165 + .195, .020 + math.cos(a_) * .180))
        M.ong([goc_, goc_ + (math.sin(a_) * .012, .040, math.cos(a_) * .012), goc_ + (math.sin(a_) * .004, .075, math.cos(a_) * .004)],
              [.019, .014, .002], VANG if i % 2 else VANG_CU, canh=6, muot=3)
        M.ep(tuple(goc_ + (math.sin(a_) * .014, .004, math.cos(a_) * .014)), .011, SON if i % 2 else VANG_SANG, nu=7, nv=5)
    dat(K, M, (0, eye_y - .0125 - 2.05, 0), np.eye(3))


def tay_cam(S, x, z, y, ra):
    """Bàn tay ôm cán đao: lòng tay phía thân, bốn ngón vòng qua trước cán, ngón cái khoá từ phía sau."""
    R = .040
    tren = lambda g, y_: (x + ra * math.cos(g) * R, y_, z + math.sin(g) * R)
    S.ep((x - ra * .050, y, z - .004), (.032, .070, .046), DA_DA, nu=16, nv=12)
    for i in range(4):
        y_ = y + .048 - i * .031
        to = .0165 - .0012 * i
        S.ong([(x - ra * .055, y_, z + .014), tren(2.45, y_), tren(1.55, y_ - .002), tren(.65, y_ - .004), tren(-.25, y_ - .006), tren(-.85, y_ - .006)],
              [to * 1.15, to * 1.1, to, to * .95, to * .85, to * .65], DA_DA, canh=10, muot=4)
        S.ep(tren(-.62, y_ - .005), (.010, .008, .010), (206, 150, 122, 1), nu=8, nv=6)          # móng
    S.ong([(x - ra * .058, y + .028, z - .022), tren(-2.45, y + .062), tren(-1.65, y + .070), tren(-.75, y + .072)], [.027, .022, .018, .012], DA_DA, canh=10, muot=5)
    S.ong([(x - ra * .112, y - .078, z - .018), (x - ra * .055, y - .008, z - .008)], [.034, .040], DA_DA, canh=14, muot=3)


def dai_dao(K, x, z, y_tay, y_chuoi, y_mui, ra, S=None):
    """Đại đao: cán son dựng đứng, khâu thếp, lưỡi hẹp dài màu ngà cong nhẹ ở mũi."""
    K.ong([(x, .03, z), (x, y_chuoi, z)], .022, SON, canh=10, muot=1)
    K.ong([(x, .02, z), (x, .10, z)], [.014, .028], VANG_CU, canh=10, muot=2)
    for y, r in ((y_chuoi - .02, .036), (y_chuoi + .035, .044), (y_chuoi + .085, .030)):
        K.ep((x, y, z), (r, .030, r), VANG, nu=12, nv=8)
    y0 = y_chuoi + .10

    def luoi_(u, v_, them):
        cong = ra * .150 * v_ ** 2.6
        be = .019 * (1 - v_ ** 4) * (1 + .25 * math.sin(PI * min(1, v_ * 1.6))) + .001
        return np.array((x + cong + (u - .5) * 2 * be, y0 + (y_mui - y0) * v_, z + them * (1.7 - abs(u - .5) * 2.4)))

    for them in (.008, -.008):
        K.mat(np.array([[luoi_(u, v_, them) for u in (0, .25, .5, .75, 1)] for v_ in np.linspace(0, 1, 16)]), THEP, ra=lambda q, t_=them: np.broadcast_to((0, 0, t_), q.shape))
        K.ong([luoi_(.5, v_, them) for v_ in np.linspace(0, .96, 14)], [.007, .005, .0015], VANG_CU, canh=6, muot=2)
    for u in (0.0, 1.0):
        K.ong([luoi_(u, v_, 0) for v_ in np.linspace(0, 1, 16)], .0042, THEP, canh=5, muot=2)
    K.ong([(x, y0 - .02, z), (x, y0 + .06, z)], [.040, .020], VANG_CU, canh=10, muot=2)
    tay_cam(S, x, z, y_tay, ra)


def _vay(g, t, no=1.0):
    """Điểm trên váy: góc g (0 là mặt trước), t từ đai (0) xuống gấu (1)."""
    gau = .285 + .095 * np.minimum(1, np.abs(g) / 1.4) ** 2 + .042 * np.sin(g * 11 + 1.1 * np.sin(g * 3))
    y = 1.42 + t * (gau - 1.42)
    rx = np.interp(t, (0, .25, .55, .85, 1), (.33, .39, .47, .585, .56))
    rz = np.interp(t, (0, .25, .55, .85, 1), (.232, .248, .27, .315, .295))
    truoc = 1 - np.exp(-(g / .34) ** 2)                     # giữa trước phẳng cho dải trang trí
    song = np.sin(g * 11 + 1.2 * np.sin(g * 3))
    no_ = no * (1 + np.sign(song) * np.abs(song) ** .6 * .17 * t ** 1.2 * truoc)
    e = 2 / 2.4
    sn, cs = np.sin(g), np.cos(g)
    return np.stack([np.sign(sn) * np.abs(sn) ** e * rx * no_, y, np.sign(cs) * np.abs(cs) ** e * rz * no_], -1)


def vay_ao(K):
    g = np.linspace(-PI, PI, 112, endpoint=False)
    t = np.linspace(0, 1, 22)
    G, T_ = np.meshgrid(g, t)
    ra = lambda q: q * (1, 0, 1)
    K.mat(_vay(G, T_), SON, khep_u=True, ra=ra)
    K.nguyen.add(len(K.V) - 1)                              # mặt váy bản xa đã thưa, gọt thêm là thủng gấu
    K.mat(_vay(G, T_, .94 if K.muc > .8 else .82)[::3, ::2], SON_SAM, khep_u=True, ra=lambda q: -ra(q))
    vong = np.linspace(-PI, PI, 113)
    K.ong([tuple(p) for p in _vay(vong, np.ones_like(vong), .995)], .030, SON, canh=8, muot=2)
    K.ong([tuple(p) for p in _vay(vong, np.full_like(vong, .91), 1.012)], .008, VANG_CU, canh=5, muot=2)
    K.nguyen.add(len(K.V) - 1)                              # đường thếp gấu váy, liền nét cả ở bản xa
    for s in (-1, 1):                                       # hai vạt phủ hông, mép dày uốn lượn
        goc = np.linspace(s * .50, s * 1.75, 34)

        def vat(u, q, no=1.08, goc=goc):
            gg = np.interp(u, np.linspace(0, 1, len(goc)), goc)
            cuoi = .60 + .075 * np.sin(u * PI * 3.4) - .10 * np.sin(u * PI)
            return _vay(gg, q * cuoi, no + .03 * np.sin(u * PI * 5) * q)

        U, Q = np.meshgrid(np.linspace(0, 1, 30), np.linspace(0, 1, 14))
        K.mat(vat(U, Q), SON, ra=ra)
        K.nguyen.add(len(K.V) - 1)
        uu = np.linspace(0, 1, 30)
        mep = [tuple(p) for p in vat(uu, np.ones_like(uu))]
        K.ong(mep, .026, SON, canh=8, muot=3)
        K.ong([tuple(p) for p in vat(uu, np.full_like(uu, .86), 1.10)], .008, VANG, canh=5, muot=2)
        for u in (0.0, 1.0):
            qq = np.linspace(0, 1, 14)
            K.ong([tuple(p) for p in vat(np.full_like(qq, u), qq, 1.09)], .016, VANG_CU, canh=6, muot=2)
        for u, q in ((.20, .45), (.50, .66), (.80, .45), (.50, .28)):
            p = vat(np.array(u), np.array(q), 1.11)
            hoa(K, tuple(p), .045, huong=(float(p[0]), 0, float(p[2])), mau=VANG_CU)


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

    # ---------- áo dài phủ chân: nếp khối dày, gấu uốn lượn phủ xuống mây ----------
    vay_ao(K)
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

    # ---------- thân trên ----------
    def mau_than(G, T_, P):
        y, g, x = P[:, :, 1].ravel(), G.ravel(), P[:, :, 0].ravel()
        col = np.empty((y.size, 4)); col[:] = SON
        truoc = np.cos(g) > .2
        if kc1:
            col[truoc & (y > 1.94) & (np.abs(x) < .31)] = VANG_CU
        if kc1 and K.muc <= .8:                             # bản xa không còn vảy: nền thếp sẫm, khỏi giống ngực trần
            col[truoc & (y > 1.94) & (np.abs(x) < .31)] = (148, 100, 30, 2)
        return col

    K.than([(0, 1.42, .01, .33, .22, 2.6), (0, 1.60, .02, .315, .235, 2.5), (0, 1.80, .01, .33, .225, 2.5), (0, 2.02, .0, .38, .205, 2.7),
            (0, 2.17, -.01, .42, .175, 2.7), (0, 2.26, -.015, .28, .135, 2.3), (0, 2.34, -.01, .11, .10, 2.0)], SON, nu=72, nv=40, ham_mau=mau_than)

    def mat_nguc(x, y, them=0.0):
        rz = np.interp(y, (1.6, 1.8, 2.02, 2.17, 2.26), (.255, .235, .205, .165, .12))
        rx = np.interp(y, (1.6, 1.8, 2.02, 2.17, 2.26), (.315, .33, .38, .42, .28))
        return np.array((x, y, rz * max(0.0, 1 - abs(x / rx) ** 2.6) ** (1 / 2.6) + them))

    if kc1 and K.muc <= .8:                                 # bản xa: năm gờ vảy liền, đủ dài để không bị lược mất
        for h in range(5):
            y = 1.985 + .056 * h
            rong = .31 - .030 * h
            K.ong([mat_nguc(x, y + (.018 if i % 2 else -.012), .014) for i, x in enumerate(np.linspace(-rong, rong, 15))],
                  .014, VANG_SANG if h % 2 else VANG, canh=4, muot=1)
            K.nguyen.add(len(K.V) - 1)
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

    # ---------- giáp vai: khối bầu ôm vai, vành thếp, lá giáp rủ, mặt thú chìm trong giáp ----------
    for s in (-1, 1):
        tam_ = np.array((s * .45, 2.09, -.01))
        K.ep(tuple(tam_), (.215, .175, .21), SON, nu=30, nv=18, lan=-s * .38)

        def tren(a_, b_, no=1.0, s=s, tam_=tam_):          # điểm trên khối giáp
            v_ = np.array((math.cos(b_) * math.sin(a_) * .215, math.sin(b_) * .175, math.cos(b_) * math.cos(a_) * .21)) * no
            c_, si = math.cos(-s * .38), math.sin(-s * .38)
            return tam_ + np.array((v_[0] * c_ - v_[1] * si, v_[0] * si + v_[1] * c_, v_[2]))

        for b_, r_, mau in ((-.30, .020, VANG), (.05, .009, VANG_CU), (.95, .011, VANG_CU)):
            K.ong([tren(a_, b_, 1.02) for a_ in np.linspace(-PI, PI, 36)], r_, mau, canh=6, muot=2)
        for i in range(12):
            a_ = i / 12 * 2 * PI
            K.xoan(tren(a_, .50, 1.03), tren(a_, .50, 1.6) - tam_, (1, .4, 0), .040, .013, VANG if i % 2 else VANG_SANG, chieu=1 if i % 2 else -1, so=14, canh=5, muot=1)
        ho_phu(K, tuple(tren(s * .62, -.02, .93)), .30, .22, huong=(s * .6, .12, .79), day=1.15, rau=False)
        for hang in range(2):                               # lá giáp rủ dưới vai
            def tua(u, v_, s=s, hang=hang):
                a_ = -1.5 + u * 2.2
                r = .175 + .055 * v_ - .018 * hang + .016 * math.sin(u * 22) * v_
                return np.array((s * (.46 + math.cos(a_) * r), 2.01 - .07 * hang - .13 * v_ + .030 * abs(math.sin(u * 16)) * v_, -.01 + math.sin(a_) * r * 1.05))

            K.mat(np.array([[tua(u, v_) for u in np.linspace(0, 1, 30)] for v_ in np.linspace(0, 1, 5)]), VANG_CU if hang == 0 else SON, ra=lambda p, s=s: p - np.array((s * .40, 1.9, -.01)))
            K.ong([tua(u, 1) for u in np.linspace(0, 1, 34)], .017, VANG if hang == 0 else VANG_CU, canh=6, muot=2)

    # ---------- dải lụa chàm: hai vòng lớn hai bên đầu ----------
    for s in (-1, 1):
        if kc1:
            d_ = [(s * .31, 1.52, .27), (s * .34, 1.85, .26), (s * .39, 2.16, .19), (s * .55, 2.34, .02), (s * .73, 2.60, -.07), (s * .67, 2.86, -.10), (s * .47, 2.89, -.11), (s * .31, 2.72, -.12), (s * .24, 2.46, -.13)]
        else:
            d_ = [(s * .31, 1.52, .27), (s * .33, 1.85, .26), (s * .36, 2.14, .20), (s * .47, 2.32, .03), (s * .59, 2.52, -.07), (s * .53, 2.71, -.10), (s * .37, 2.74, -.11), (s * .26, 2.61, -.12), (s * .22, 2.42, -.13)]
        K.dai_lua(d_, (.085, .13, .10, .15, .11, .16, .10, .12, .03), XAM_MO, vien=XAM, song=.034, day=.036, nv=52, r_vien=.016)
        for tam_, r_, chieu_ in ((np.array(d_[5]) + (s * .055, .010, .020), .085, -s), (np.array(d_[3]) + (s * .085, -.030, .0), .062, s), (np.array(d_[0]) + (s * .055, -.010, .030), .058, s)):
            K.xoan(tuple(tam_), (0, 0, 1), (-s, -.3, 0), r_, .024, XAM_MO, chieu=chieu_, so=20, canh=8, muot=3)
            K.xoan(tuple(tam_ + np.array((0, 0, .024))), (0, 0, 1), (-s, -.3, 0), r_, .0065, XAM, chieu=chieu_, so=20, canh=5, muot=2)

    # ---------- tay ----------
    def canh_tay(vai, khuyu, co_tay, s):
        vai, khuyu, co_tay = np.array(vai, float), np.array(khuyu, float), np.array(co_tay, float)
        K.ong([vai, (vai + khuyu) / 2, khuyu], [.150, .118, .096], SON, canh=18, muot=6)
        d = dv(co_tay - khuyu)
        het = co_tay - d * .085                             # ống áo dừng trước cổ tay, không đâm qua da
        K.ong([khuyu, (khuyu + het) / 2, het], [.098, .078, .056], SON, canh=18, muot=6)
        K.ep(tuple(khuyu), (.096, .096, .096), SON, nu=14, nv=10)                  # bầu khuỷu tay
        S.ong([tuple(co_tay - d * .10), tuple(co_tay + d * .012)], [.036, .034], DA_DA, canh=14, muot=3)
        u = dv(np.cross(d, (0, 0, 1)))
        w = np.cross(d, u)
        vong = lambda tam, r, g: tam + (u * math.cos(g) + w * math.sin(g)) * r

        def loe(g, q_, no=1.0):                             # cửa tay áo loe ôm cổ tay, mép lượn sóng
            r = (.062 + .058 * q_ ** 1.5 + .012 * math.sin(g * 6) * q_) * no
            return vong(het - d * (.085 - .10 * q_), r, g)

        gg = np.linspace(0, 2 * PI, 32, endpoint=False)
        for no, mau, trong in ((1.0, SON, False), (.88, SON_SAM, True)):
            K.mat(np.array([[loe(g, q_, no) for g in gg] for q_ in np.linspace(0, 1, 7)]), mau, khep_u=True,
                  ra=lambda p, t_=trong: (p - (het - d * .04)) * (-1 if t_ else 1))
        K.ong([loe(g, 1.0) for g in np.linspace(0, 2 * PI, 36)], .015, VANG_CU, canh=6, muot=2)
        K.ong([loe(g, .35, 1.04) for g in np.linspace(0, 2 * PI, 32)], .007, VANG, canh=5, muot=2)
        K.ong([vong(co_tay - d * .030, .041, g) for g in np.linspace(0, 2 * PI, 20)], .012, XAM_MO, canh=6, muot=2)
        for q_, rr, mau, day_ in ((.30, .092, VANG_CU, .011),):
            p = khuyu + (co_tay - khuyu) * q_
            K.ong([vong(p, rr, g) for g in np.linspace(0, 2 * PI, 22)], day_, mau, canh=6, muot=2)
        giua = khuyu + (het - khuyu) * .55
        K.xoan(giua + np.array((0, 0, .074)), (0, 0, 1), d, .036, .011, VANG, chieu=s, so=14, canh=5, muot=1)
        hoa(K, tuple((vai + khuyu) / 2 + np.array((s * .05, 0, .09))), .058, huong=(s * .55, 0, .83))
        g0 = math.atan2(w[2], u[2])                          # hướng quay ra trước của ống tay
        for lech_, dai_, rong_ in ((-1.35, .80, .052), (-.45, 1.0, .066), (.50, .88, .060), (1.40, .70, .048), (2.35, .60, .044)):
            ds, ngoai = [], []
            for q_, xoan_ in ((0.0, 0.0), (.30, .22), (.62, -.16), (1.0, .30)):     # gốc ở cửa tay, ngọn lượn về khuỷu
                tam = (het - d * .075) * (1 - q_ * dai_) + khuyu * (q_ * dai_)
                ra_ = u * math.cos(g0 + lech_ + xoan_) + w * math.sin(g0 + lech_ + xoan_)
                ds.append(tuple(tam + ra_ * (.066 + .036 * q_ * dai_ + .010 * (1 - q_))))
                ngoai.append(ra_)
            giua = tuple(ngoai[1])
            K.dai_lua(ds, (rong_, rong_ * .92, rong_ * .60, .004), SON_SAM, huong=giua, vien=VANG, r_vien=.0068, nv=20, day=.016)
            K.ong([tuple(np.array(x_) + n_ * .016) for x_, n_ in zip(ds, ngoai)], [.0062, .0058, .0042, .001], VANG_CU, canh=5, muot=4)

    def nam_dam(tam, s):
        """Nắm tay chống hông: bốn ngón gập hàng đốt ra trước, ngón cái đè lên trên."""
        c = np.array(tam, float)
        o = lambda x, y, z: c + np.array((s * x, y, z)) * 1.12
        S.ep(tuple(o(.012, 0, .004)), (.044, .074, .052), DA_DA, nu=16, nv=12)
        for i in range(4):
            y = .046 - i * .031
            to = .0178 - .0012 * i
            S.ong([o(.032, y, .006), o(.018, y, .052), o(-.018, y - .004, .062), o(-.046, y - .006, .036), o(-.036, y - .006, .006)],
                  [to * 1.15, to * 1.1, to, to * .9, to * .75], DA_DA, canh=10, muot=4)
        S.ong([o(.022, .052, -.012), o(.004, .080, .012), o(-.026, .078, .038), o(-.046, .060, .052)], [.028, .022, .018, .012], DA_DA, canh=10, muot=5)

    def tay_hong(co_tay, khuyu, s):
        d = dv(np.array(co_tay, float) - np.array(khuyu, float))
        nam_dam(np.array(co_tay, float) + d * .055, s)

    if kc1:
        yh = (chan - 408) * k                               # bàn tay cầm đao ngang vai dưới
        canh_tay((-.42, 2.10, 0), q(48, 455, .02), q(108, 500, .20), -1)
        tay_hong(q(108, 500, .20), q(48, 455, .02), -1)
        canh_tay((.42, 2.10, 0), (.83, 1.58, -.03), (q(366, 0)[0] - .062, yh - .078, .252), 1)
        dai_dao(K, q(366, 0)[0] + .05, .27, yh, q(366, 300)[1], q(366, 30)[1], 1, S)
    else:
        yh = (chan - 400) * k
        canh_tay((-.42, 2.10, 0), (-.83, 1.55, -.03), (q(146, 0)[0] + .062, yh - .078, .272), -1)
        dai_dao(K, q(146, 0)[0] - .05, .29, yh, q(148, 258)[1], q(158, 62)[1], -1, S)
        canh_tay((.42, 2.10, 0), q(390, 415, .02), q(340, 448, .21), 1)
        tay_hong(q(340, 448, .21), q(390, 415, .02), 1)

    for L, tu in ((K, n0), (S, m0)):          # pho thật đậm người: nở ngang, dày thân (gần cổ giữ mỏng cho râu không chìm)
        for i in range(tu, len(L.V)):
            he = np.ones((len(L.V[i]), 3))
            he[:, 0] = 1.12
            he[:, 2] = 1.55 - .30 * np.clip((L.V[i][:, 1] - 1.85) / .28, 0, 1)
            L.V[i] = L.V[i] * he
            L.N[i] = dv(L.N[i] / he)


def dung(so, muc=1.0):
    K, S = Khuon(.82 if muc > .8 else muc), Khuon(muc)
    K.nguyen = set()
    cx, chan, k, mat_py = SO_DO[so]
    dau(K, S, so, (chan - mat_py) * k)
    than(K, S, so)
    if muc > .8:
        K.gon(.62, tu=36)
    else:
        K.gon_xa(bo=.125, thay=.30, ti_le=.72, nguyen=K.nguyen)    # bản xa: khoảng 9 nghìn đỉnh
        S.gon_xa(bo=.0, thay=.0, ti_le=.6)
    v, n, c, t = H.loang_son(*lao_hoa(*K.xong(), manh=.82), do_=.085)
    do_ = (c[:, 0] > 40) & (c[:, 1] < c[:, 0] * .36) & (c[:, 2] < c[:, 0] * .36)    # mọi đỉnh son đỏ, kể cả chỗ loang tối
    c[do_, :3] *= np.array((.80, .86, .90))
    c[do_ & (c[:, 3] == 1), 3] = 0                          # son cũ đã xỉn, không bóng như nhựa
    song_ = np.sin(np.arctan2(v[:, 0], v[:, 2]) * 11 + 1.2 * np.sin(np.arctan2(v[:, 0], v[:, 2]) * 3))
    khe = do_ & (v[:, 1] < 1.45)
    c[khe, :3] *= (1 - .22 * np.clip(-song_[khe] + .1, 0, 1))[:, None]      # đọng tối trong khe nếp váy
    vet = np.clip(np.sin(v[:, 0] * 37 + np.sin(v[:, 2] * 29) * 2) * np.sin(v[:, 1] * 6.1 + v[:, 2] * 17), 0, 1)
    c[do_, :3] *= (1 - .16 * vet[do_])[:, None]
    ban = np.clip(np.sin(v[:, 0] * 8.3 + v[:, 1] * 12.7) * np.sin(v[:, 2] * 10.1 + v[:, 1] * 6.9) + .25 * np.sin(v[:, 1] * 41 + v[:, 0] * 23), 0, 1)
    c[:, :3] *= (1 - .22 * ban)[:, None]                    # ám khói, xỉn màu từng mảng
    thap = np.clip((.75 - v[:, 1]) / .75, 0, 1)[:, None] * .22
    c[:, :3] = c[:, :3] * (1 - thap) + np.array((150, 128, 108)) * thap      # bụi bám chân bệ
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
