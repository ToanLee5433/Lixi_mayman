# Tượng đồng thếp vàng Thiền sư Dương Không Lộ trong tủ kính trước cửa cung cấm (pho mới cung tiến, khách lễ nhìn thấy).
# Đo từng nét trên ảnh VTC News 2024 ảnh 05 (chính diện) và phatgiao.org.vn: sư cạo đầu, đầu trái xoan má đầy,
# mắt mở hiền nhìn thẳng, tai dài dái chảy gần ngang cằm, cổ tròn ngắn có ngấn, áo cà sa giao lĩnh,
# nếp chữ U giữa hai gối, tay phải nâng ngang bụng ngón khum, tay trái đặt trên gối trái.
# Pho gỗ đàn hương trong cung cấm không dựng: không có ảnh nào công khai.
# Đơn vị mét, gốc ở giữa mặt đế, tượng nhìn về +z.
import math, types
import numpy as np
from nen import *
from tuong import Nan, duong, tai_phat, _noi, loang

VANG_T = (230, 196, 92, 2)       # đồng thếp vàng tươi như ảnh
NEP = (244, 198, 94, 2)          # nẹp áo
TOI = np.array((110, 78, 28), float)    # màu đồng sẫm đọng trong khe


def nuong(K, v, n, c):
    """Đồng thếp: khe nếp và chỗ khuất sẫm nâu, gờ nhô sáng lên, loang nhẹ cho khỏi bóng đều."""
    p = v + K.lo.astype(np.float32)
    f0 = _noi(K.f, K.lo, K.v, p)
    che = 0
    for h, w in ((.005, .3), (.013, .34), (.032, .36)):
        che = che + w * np.clip((h - (_noi(K.f, K.lo, K.v, p + n * h) - f0)) / h, 0, 1)
    d = max(.007, K.v * 2)
    lap = -6 * f0
    for a in range(3):
        for s in (-d, d):
            q = p.copy()
            q[:, a] += s
            lap = lap + _noi(K.f, K.lo, K.v, q)
    lap = lap / (d * d)
    lg = loang(p * 3)
    toi = np.clip(che * .95 + np.clip(-lap / 110, 0, 1) * .45 - .06 + .09 * lg + .07 * np.clip(-n[:, 1], 0, 1), 0, 1)
    sang = 1 + .1 * np.clip((lap - 70) / 220, 0, 1) + .03 * lg
    out = c.astype(float)
    out[:, :3] = (out[:, :3] + (TOI - out[:, :3]) * toi[:, None]) * sang[:, None]
    return np.clip(out, 0, 255).astype(np.uint8)


def khoi_moi(lo, hi, v, mem=0.0):
    K = Nan(lo, hi, v)
    K.bang = [VANG_T]
    K.nuong = True
    K.min_ = mem
    K._nuong = types.MethodType(nuong, K)
    return K


def khoi_dau(gan):
    """Khối đầu (chưa có tai, mắt, môi)."""
    K = khoi_moi((-.14, .665, -.135), (.14, 1.035, .135), .0022 if gan else .0045, .55)
    V = VANG_T
    # sọ cạo, trán cao; gò má, má đầy, quai hàm rộng, cằm tròn (ảnh: mặt ở ngang miệng vẫn rộng bằng 0,85 thái dương)
    K.cau((0, .897, -.008), (.087, .102, .098), V, .02)
    K.cau((0, .853, .010), (.081, .078, .080), V, .03)
    K.cau((0, .921, .022), (.068, .056, .070), V, .03)
    for s in (-1, 1):
        K.cau((s * .045, .866, .052), (.027, .024, .030), V, .022)       # gò má
        K.cau((s * .035, .836, .049), (.035, .041, .041), V, .026)       # má
        K.cau((s * .029, .810, .024), (.039, .036, .046), V, .032)        # quai hàm
    K.cau((0, .785, .063), (.027, .022, .026), V, .022)                  # cằm
    # cổ tròn, ngắn, thon nhẹ, một ngấn nông
    K.ong([(0, .81, -.016), (0, .748, -.019), (0, .702, -.025)], [.057, .054, .063], V, .016)
    K.nep([(math.cos(a) * .056, .742 - .007 * math.sin(a), math.sin(a) * .056 - .020) for a in np.linspace(0, 2 * PI, 56)], .0026, .0008)
    # mũi: sống thẳng cao, đầu tròn, hai cánh nở
    K.ong([(0, .904, .084), (0, .874, .096), (0, .850, .105)], [.0048, .0062, .0092], V, .010)
    for s in (-1, 1):
        K.cau((s * .0112, .8462, .094), (.0078, .0064, .0080), V, .006)
        K.cau((s * .0058, .8402, .097), (.0034, .0022, .0045), (140, 92, 34, 2), .002, son=True)
    # hốc mắt và bầu mắt (tròng, mí dựng riêng cho sắc)
    for s in (-1, 1):
        K.cau((s * .037, .891, .101), (.027, .0145, .012), V, .012, cat=True)
        K.cau((s * .037, .887, .0735), (.020, .0115, .017), V, .006)
        K.nep(K.dan([(s * x, y) for x, y in ((.008, .902), (.022, .912), (.042, .914), (.060, .909), (.070, .898))]), .0048, -.0032)   # gờ mày
        K.nep(K.dan([(s * x, y) for x, y in ((.016, .897), (.036, .9002), (.056, .895))]), .0030, .0014)          # rãnh mí trên
        # rãnh mũi má khi mỉm cười
        K.nep(K.dan([(s * x, y) for x, y in ((.019, .844), (.028, .832), (.036, .818))]), .0046, .0009)
        K.nep(K.dan([(s * x, y) for x, y in ((.035, .813), (.038, .808))]), .0036, .0012)
    K.nep(K.dan([(0, .834), (0, .819)]), .0024, .0015)                  # nhân trung
    K.nep(K.dan([(-.018, .796), (0, .793), (.018, .796)]), .0048, .0024)        # dưới môi dưới
    return K


def net_mat(K, gan):
    """Mày, mí, tròng mắt, môi: khối nổi nhỏ bám đúng mặt, mép sắc, cùng nước đồng."""
    def z(x, y, lech):
        q = K.truoc(x, y)
        return (x, y, (q if q is not None else .08) + lech)

    def ve(L):
        # màu nét gần màu da: mí, mày, môi hiện bằng khối và bóng, không bằng viền đậm
        may, mi, bong, moi, khe = (206, 158, 62, 4), (230, 188, 86, 4), (178, 130, 50, 4), (228, 180, 80, 4), (172, 122, 46, 4)
        n = 10 if L.gan else 3
        for s in (-1, 1):
            ds = lambda pts, lech: [z(s * x, y, lech) for x, y in pts]
            L.ong(ds(((.009, .9025), (.022, .9118), (.042, .9140), (.059, .9095), (.069, .899)), -.0008), [.0005, .0017, .0018, .0012, .0003], may, canh=L.so(6, 3), muot=n // 2 + 1, det=.45)
            # môi trên cánh cung, môi dưới đầy, khoé hơi nhếch
            L.ong(ds(((-.001, .8102), (.0085, .8126), (.018, .8110), (.0300, .8124)), .0002), [.0034, .0038, .0029, .0007], moi, canh=L.so(8, 5), muot=n // 2 + 1, det=.62)
            L.ong(ds(((-.001, .8016), (.011, .8026), (.021, .8060), (.0292, .8112)), .0001), [.0045, .0042, .0029, .0006], moi, canh=L.so(8, 5), muot=n // 2 + 1, det=.62)
            L.ong(ds(((-.001, .8064), (.012, .8060), (.023, .8086), (.0318, .8138)), .0030), [.0009, .0010, .0009, .0004], khe, canh=L.so(4, 3), muot=n // 2 + 1)

    return Khoi(ve)


def _chieu(luoi, X, Y):
    """Chiếu lưới mắt lên đúng lưới đầu đã giảm mặt: lấy cao độ, pháp tuyến, màu của mặt trước."""
    P, N, C, T = (np.asarray(v) for v in luoi)
    t = P[T]
    lo, hi = t[..., :2].min(1), t[..., :2].max(1)
    giu = (hi[:, 0] >= X.min()) & (lo[:, 0] <= X.max()) & (hi[:, 1] >= Y.min()) & (lo[:, 1] <= Y.max()) & (t[..., 2].max(1) > .03)
    x, y = X.ravel(), Y.ravel()
    Z = np.full(x.size, -1e9)
    Nn, Cc = np.zeros((x.size, 3)), np.zeros((x.size, 4))
    for tri, p, a0, a1 in zip(T[giu], t[giu], lo[giu], hi[giu]):
        i = np.nonzero((x >= a0[0]) & (x <= a1[0]) & (y >= a0[1]) & (y <= a1[1]))[0]
        if not i.size:
            continue
        (x0, y0, _), (x1, y1, _), (x2, y2, _) = p
        d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2)
        if abs(d) < 1e-12:
            continue
        w0 = ((y1 - y2) * (x[i] - x2) + (x2 - x1) * (y[i] - y2)) / d
        w1 = ((y2 - y0) * (x[i] - x2) + (x0 - x2) * (y[i] - y2)) / d
        w = np.stack([w0, w1, 1 - w0 - w1], 1)
        trong = (w > -1e-6).all(1)
        i, w = i[trong], w[trong]
        z = w @ p[:, 2]
        cao = z > Z[i]
        i, w = i[cao], w[cao]
        Z[i] = z[cao]
        Nn[i] = w @ N[tri]
        Cc[i] = w @ C[tri].astype(float)
    assert (Z > -1e8).all(), 'lưới mắt ra ngoài mặt'
    return Z.reshape(X.shape), Nn.reshape(X.shape + (3,)), Cc.reshape(X.shape + (4,))


def mat_(dau, gan, ben):
    """Một con mắt nặn liền, lưới chạy dọc theo mép mí nên đường mí mượt. Mí trên dày, mép chờm qua tròng rồi lượn êm lên;
    mí dưới mỏng; tròng sẫm nhẹ bị mí trên che một phần. Dài chừng ba lần cao, khoé ngoài hơi nhếch, không viền đậm."""
    cx, cy, nua = ben * .0372, .8874, .0212
    nx = 72 if gan else 24
    xs = np.linspace(cx - .0265, cx + .0265, nx)
    a = (xs - cx) * ben / nua                                   # -1 khoé trong, +1 khoé ngoài
    u = np.clip(1 - a * a, 0, 1)
    tilt = .0013 * np.clip(a, -1, 1)
    duoi = cy + tilt - .0040 * u ** .85
    tren = np.maximum(cy + tilt + .0041 * u ** .72, duoi + .0001)
    moc = [duoi - .0085, duoi - .0046, duoi, tren, tren + .0060, tren + .0088, np.maximum(tren + .0108, cy + .0150)]
    chia = (6, 9, 12, 11, 5, 5) if gan else (2, 3, 4, 4, 2, 2)
    cot = [moc[k] + (moc[k + 1] - moc[k]) * s for k, n in enumerate(chia) for s in np.linspace(0, 1, n, endpoint=False)] + [moc[-1]]
    Y = np.stack(cot, 1)
    X = np.repeat(xs[:, None], Y.shape[1], 1)
    k2, k3 = chia[0] + chia[1], sum(chia[:3])                   # hàng mép mí dưới, mép mí trên
    j = np.arange(Y.shape[1])[None, :] + 0 * X.astype(int)
    a, u, tilt, duoi, tren = (np.repeat(v[:, None], Y.shape[1], 1) for v in (a, u, tilt, duoi, tren))
    muot_ = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((v - lo) / (hi - lo), 0, 1))
    Z0_, N0, C0 = _chieu(dau, X, Y)
    e = np.hypot((X - cx) / .0265, (Y - cy - .0012) / .0135)
    trong = np.clip((.97 - e) / .32, 0, 1)
    mo = (j > k2) & (j < k3) & (np.abs(a) < .995)
    w = np.clip(u * 2.6, 0, 1) ** .8                            # mí tan dần về hai khoé
    t = (Y - tren) / .0060
    mi_t = np.where((j >= k3) & (t <= 1), .0040 * (1 - np.clip(t, 0, 1) ** 2), 0) - .0006 * np.exp(-((t - 1.15) / .24) ** 2)
    t2 = (duoi - Y) / .0046
    mi_d = np.where((j <= k2) & (t2 <= 1), .0024 * (1 - np.clip(t2, 0, 1) ** 2), 0)
    ria = muot_(np.abs(a), .92, 1.22)
    lid = np.where(j >= k3, mi_t, np.where(j <= k2, mi_d, 0))
    lid = lid * w + (1 - w) * (1 - ria) * .0005 * np.exp(-((Y - cy - tilt) / .0032) ** 2)
    cau_ = .0003 + .0021 * np.sqrt(u) * np.sqrt(np.clip(1 - ((Y - cy - tilt) / .0085) ** 2, 0, 1))
    them_ = np.where(mo, cau_, lid)
    bien = muot_(trong, 0, 1)
    Z = Z0_ + them_ * bien + .0003
    P = np.stack([X, Y, Z], -1)
    N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    N[N[..., 2] < 0] *= -1
    N = ndimage.gaussian_filter(N, (.8, .8, 0), mode='nearest')
    N = N0 + (N - N0) * muot_(trong, .1, .85)[..., None]
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    C = C0[..., :3].copy()
    ix, iy = ben * .0366, cy + .0004
    r = np.hypot(X - ix, Y - iy)
    long_ = C * .55 + np.array((238, 214, 140), float) * .45
    long_ += (np.array((158, 110, 40)) - long_) * (1 - muot_(r, .0040, .0050))[..., None]
    long_ += (np.array((112, 74, 24)) - long_) * (1 - muot_(r, .0016, .0024))[..., None]
    long_ *= (1 - .36 * muot_(Y, tren - .0040, tren))[..., None]
    C += (long_ - C) * mo[..., None]
    tan_ = 1 - muot_(np.abs(a), .78, .99)
    for hang, dam, mau_ in ((k3, .8, (132, 90, 30)), (k3 - 1, .55, (140, 98, 34)), (k2, .4, (170, 122, 44))):       # chân mí sẫm mảnh
        C += (np.array(mau_) - C) * (dam * tan_ * (j == hang))[..., None]
    ranh = np.exp(-((t - 1.15) / .2) ** 2) * w
    C += (np.array((170, 124, 46)) - C) * (.4 * ranh * bien)[..., None]
    nx_, ny = X.shape
    i = np.arange(nx_ * ny).reshape(nx_, ny)
    A, B, C_, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    tam_ = np.concatenate([np.stack([A, B, C_], 1), np.stack([A, C_, D], 1)])
    tam_ = tam_[(e.ravel()[tam_] < .99).any(1)]
    dung_ = np.unique(tam_)
    moi_ = np.zeros(nx_ * ny, int); moi_[dung_] = np.arange(len(dung_))
    tam_ = moi_[tam_]
    mau = np.concatenate([np.clip(C, 0, 255).astype(np.uint8), np.clip(np.rint(C0[..., 3:]), 0, 255).astype(np.uint8)], -1)
    return P.reshape(-1, 3)[dung_].astype(np.float32), N.reshape(-1, 3)[dung_].astype(np.float32), mau.reshape(-1, 4)[dung_], tam_


def tai(K, gan, ben):
    """Tai dùng chung của tượng chùa Keo (tuong.tai_phat, đã soát): thu về cỡ đầu pho này, áp sát theo đúng bề ngang
    đầu, dái chảy dài gần ngang cằm như ảnh pho đồng."""
    E = tai_phat(types.SimpleNamespace(kim=.3, thay={}), ben)
    E.thay = {T.DA: VANG_T}
    E.che_mat = .5
    E._nuong = types.MethodType(nuong, E)
    v, n, c, t = E.luoi(2200 if gan else 460)
    co = .47
    x_so = np.abs(v[:, 0]).astype(float)
    da = np.interp(v[:, 1], [1.33, 1.37, 1.41, 1.46, 1.5, 1.55, 1.61], [.122, .134, .148, .161, .17, .181, .187])
    y = .840 + (v[:, 1] - 1.493) * co
    zz = (v[:, 2] + .03) * co - .012
    # nửa bề ngang thật của đầu ở từng độ cao, đo trên khối đầu
    ys = np.linspace(.77, .93, 33)
    k = int(round((-.012 - K.lo[2]) / K.v))
    rong = []
    for yy in ys:
        cot = K.f[:, int(round((yy - K.lo[1]) / K.v)), k]
        trong = np.nonzero(cot < 0)[0]
        rong.append(K.lo[0] + trong[-1] * K.v if len(trong) else .06)
    rong = ndimage.uniform_filter1d(np.array(rong), 5)
    x = np.interp(y, ys, rong) + (x_so - da) * co * .92 + .0012
    ra = np.stack([ben * x, y, zz], 1).astype(np.float32)
    return ra, n, c, t


def than(gan):
    K = khoi_moi((-.35, -.01, -.22), (.35, .77, .33), .0050 if gan else .0105, 1.0)
    V = VANG_T
    # hông, lưng, ngực, vai xuôi
    K.cau((0, .30, -.055), (.170, .095, .125), V, .04)
    K.ong([(0, .31, -.05), (0, .50, -.045), (0, .62, -.04)], [.115, .108, .114], V, .05, det=.72)
    K.cau((0, .560, -.025), (.150, .115, .090), V, .05)
    K.ong([(-.165, .622, -.038), (0, .662, -.040), (.165, .622, -.038)], [.056, .070, .056], V, .045, det=.88)
    K.ong([(0, .675, -.030), (0, .712, -.026)], [.080, .055], V, .022)
    for s in (-1, 1):
        K.ong([(s * .052, .735, -.032), (s * .120, .688, -.040), (s * .185, .645, -.040)], [.030, .034, .030], V, .04)
        vai, khuyu = (s * .198, .618, -.04), (s * .240, .405, -.025)
        K.ong([vai, (s * .230, .51, -.04), khuyu], [.056, .055, .056], V, .028)
        # đùi, ống chân buông, mũi hài
        K.ong([(s * .085, .285, -.03), (s * .152, .298, .165)], [.080, .066], V, .04)
        K.ong([(s * .152, .290, .170), (s * .146, .06, .185)], [.060, .056], V, .035)
        K.cau((s * .118, .028, .232), (.042, .026, .060), V, .012)
    # thân áo phủ giữa hai chân và xoè ở gấu
    K.ong([(0, .27, .060), (0, .18, .085), (0, .05, .100)], [.102, .126, .175], V, .045, det=.55)
    for s in (-1, 1):
        K.ong([(s * .155, .27, .02), (s * .225, .14, .02), (s * .262, .035, .03)], [.072, .075, .069], V, .04)
        K.ong([(s * .10, .05, -.02), (s * .265, .03, .00)], [.068, .052], V, .05)
    # cẳng tay và tay áo rộng rủ xuống
    phai, trai = (-.132, .386, .122), (.186, .398, .116)
    K.ong([(-.240, .405, -.025), (-.205, .372, .062), phai], [.056, .048, .030], V, .02)
    K.ong([(.240, .405, -.025), (.228, .405, .052), trai], [.056, .046, .029], V, .02)
    # thân áo và tay áo liền một khối, không hở nách; lòng đùi phủ kín
    for s in (-1, 1):
        K.ong([(s * .140, .56, -.055), (s * .170, .44, -.045), (s * .165, .32, -.03)], [.054, .070, .072], V, .04, det=.68)
        K.ong([(s * .232, .40, -.01), (s * .195, .30, .045), (s * .145, .25, .07)], [.056, .060, .052], V, .032, det=.8)
    K.cau((0, .268, .060), (.146, .050, .11), V, .045)
    K.ong([(0, .26, .118), (0, .16, .128), (0, .05, .142)], [.098, .118, .160], V, .04, det=.38)
    for s, cuoi in ((-1, phai), (1, trai)):
        ds = duong([(s * .240, .41, -.02), (s * .240, .30, .03), (s * .230, .17, .05), (s * .220, .085, .055)], 6)
        K.ong(ds, list(np.linspace(.052, .022, len(ds))), V, .03, det=.75)
        K.ong([cuoi, (s * .220, .27, .085), (s * .224, .15, .075)], [.028, .025, .014], V, .025)
    # cửa tay áo
    for cuoi, huong in ((phai, (.085, .012, .06)), (trai, (-.05, -.006, .09))):
        h = dv(huong); a = dv(np.cross(h, (0, 1, 0))); b = np.cross(h, a)
        vong = [tuple(np.array(cuoi) + (a * math.cos(t) + b * math.sin(t)) * .031) for t in np.linspace(0, 2 * PI, 40)]
        K.ong(vong, .0055, NEP, .003)
    # ---------- y phục ----------
    # cổ áo trong chữ V hai lớp (nẹp nổi dựng riêng ở ao_co), vạt cà sa trái đè sang phải mép mềm
    vat = K.dan([(.108, .70), (.082, .63), (.045, .55), (-.01, .47), (-.075, .40), (-.122, .362)], 0, 12)
    K.dai(vat, .017, -.0056)
    K.nep([(x + .026, y - .005, zz) for x, y, zz in vat], .0075, .0040)
    for lech in (.045, .085):
        ds = K.dan([(.105 + lech * .55, .68 - lech * .2), (.055 + lech * .75, .55 - lech * .35), (-.02 + lech, .45 - lech * .35), (-.06 + lech, .40 - lech * .25)], 0, 10)
        K.nep(ds, .0062, -.0052)
        K.nep([(x + .017, y - .006, zz) for x, y, zz in ds], .0055, .0030)
    for lech in (0.0, .05):
        K.nep(K.dan([(-.11 - lech * .6, .66 - lech), (-.085 - lech * .4, .57 - lech), (-.10 - lech * .3, .47 - lech * .8)], 0, 10), .0068, -.0046)
    # đai áo
    dai = K.dan([(-.155, .352), (-.08, .338), (0, .334), (.08, .338), (.155, .352)], 0, 12)
    K.dai(dai, .019, -.008)
    K.nep([(x, y + .022, zz) for x, y, zz in dai], .0042, .0040)
    K.nep([(x, y - .022, zz) for x, y, zz in dai], .0042, .0040)
    for s in (-1, 1):
        K.dai(K.dan([(s * .012, .318), (s * .020, .285), (s * .027, .255)], 0, 8), .011, -.007)
    # nếp chữ U mềm buông giữa hai gối, võng sâu như ảnh
    for y, rong, sau in ((.292, .100, .070), (.240, .116, .105), (.180, .120, .120), (.116, .118, .105)):
        ve = K.dan([(x, y - sau * math.cos(x / rong * PI / 2) ** 1.3 + sau * .42) for x in np.linspace(-rong, rong, 21)], 0, 6)
        K.nep(ve, .0112, -.0054)
        K.nep([(x, y_ - .021, zz) for x, y_, zz in ve], .0100, .0036)
    # nẹp gấu
    gau = K.dan([(-.285, .045), (-.16, .032), (-.06, .052), (.06, .052), (.16, .032), (.285, .045)], 0, 12)
    K.dai(gau, .012, -.006)
    K.son_ong(gau, .010, NEP)
    for s in (-1, 1):
        # nếp ống chân và nếp tay áo
        K.nep(K.dan([(s * .170, .285), (s * .198, .20), (s * .225, .075)], 0, 10), .0085, -.0062)
        K.nep(K.dan([(s * .130, .275), (s * .145, .17), (s * .140, .07)], 0, 10), .0072, .0056)
        for lech in (0.0, .055, .105):
            ds = K.dan([(s * (.288 - lech * .25), .50 - lech), (s * (.248 - lech * .35), .455 - lech), (s * (.195 - lech * .3), .445 - lech * .9)], 0, 10)
            K.nep(ds, .0064, -.0046)
            K.nep([(x, y - .016, zz) for x, y, zz in ds], .0058, .0028)
    return K


def ao_co(K):
    """Nẹp cổ áo: hai lớp chữ V bắt chéo trước ngực và mép vạt cà sa, ống dẹt bám đúng mặt áo cho nét rõ như ảnh."""
    duong_ = []
    for s, lech, sau in ((-1, .0, 0), (1, .0, .0012), (-1, .024, 0), (1, .024, .0012)):       # vạt trái đè vạt phải
        ds = [(s * (.056 + lech), .712), (s * (.046 + lech * .85), .680 - lech * .35), (s * (.022 + lech * .3), .632 - lech), (-.006 * s, .598 - lech)]
        duong_.append((K.dan(ds, .001 + sau, 10), (.0020, .0054, .0052, .0030) if not lech else (.0016, .0044, .0040, .0022)))
    duong_.append((K.dan([(.108, .70), (.082, .63), (.045, .55), (-.005, .475), (-.048, .428)], .0012, 14), (.0030, .0048, .0052, .0040, .0012)))

    def ve(L):
        for ds, r in duong_:
            if len(ds) > 3:
                L.ong(ds if L.gan else ds[::6] + [ds[-1]], list(r), (234, 190, 86, 4), canh=L.so(8, 4), muot=1, det=.45)

    return Khoi(ve)


def hai_tay(gan):
    """Bàn tay đầy đặn, ngón tròn liền khối. Phải: lòng hướng ra, bốn ngón nằm ngang khum vào, ngón cái dựng.
    Trái: úp trên gối, ngón buông xuống trước."""
    v = .0025 if gan else .0045
    V = VANG_T
    P = khoi_moi((-.18, .31, .07), (-.02, .48, .21), v, .5)
    P.ong([(-.140, .382, .120), (-.108, .386, .140)], [.028, .029], V, .012, det=.75)
    P.cau((-.103, .388, .140), (.027, .038, .018), V, .012)
    for i, dai in enumerate((1.0, 1.08, 1.0, .84)):            # trỏ, giữa, nhẫn, út
        y = .414 - i * .0182
        P.ong([(-.102, y, .146), (-.102 + .030 * dai, y + .001, .159), (-.102 + .052 * dai, y + .005, .152), (-.102 + .052 * dai, y + .010, .138)],
              [.0108, .0100 - i * .0003, .0094 - i * .0004, .0085 - i * .0004], V, .0025)
    P.ong([(-.128, .390, .142), (-.116, .420, .158), (-.098, .440, .162)], [.0150, .0120, .0098], V, .006)
    Q = khoi_moi((.09, .31, .07), (.25, .45, .27), v, .5)
    Q.ong([(.188, .398, .116), (.178, .392, .148)], [.028, .028], V, .012, det=.8)
    Q.cau((.176, .390, .158), (.035, .018, .032), V, .012)
    for i, dai in enumerate((.96, 1.06, 1.0, .84)):
        x = .151 + i * .0172
        Q.ong([(x, .391, .166), (x - .001, .390, .166 + .036 * dai), (x - .002, .372, .170 + .056 * dai), (x - .002, .372 - .022 * dai, .173 + .060 * dai)],
              [.0106, .0096, .0090, .0080], V, .0025)
    Q.ong([(.160, .390, .146), (.136, .382, .170), (.130, .368, .196)], [.0145, .0115, .0094], V, .006)
    return [P, Q]


class Tuong:
    S = .94
    DAU = 1.09                          # đầu phóng quanh gốc cổ cho đúng tỉ lệ đầu/vai đo trên ảnh
    GOC_CO = np.array((0, .745, -.02), np.float32)

    def luoi(self, gan):
        K = khoi_dau(gan)
        net = net_mat(K, gan)
        tai_ = [tai(K, gan, -1), tai(K, gan, 1)]
        dau = K.luoi(11000 if gan else 2600)
        dau_ = [dau, net.luoi(gan), mat_(dau, gan, -1), mat_(dau, gan, 1)] + tai_
        T_ = than(gan)
        T_.agg = 2
        than_ = [T_.luoi(17000 if gan else 3200), ao_co(T_).luoi(gan)] + [h.luoi(2800 if gan else 650) for h in hai_tay(gan)]
        V, N, C, I, g = [], [], [], [], 0
        for dau, ds in ((True, dau_), (False, than_)):
            for v, n, c, t in ds:
                if dau:
                    v = self.GOC_CO + (v - self.GOC_CO) * self.DAU
                V.append((v * self.S).astype(np.float32)); N.append(n); C.append(c); I.append(t + g); g += len(v)
        return np.concatenate(V), np.concatenate(N), np.concatenate(C), np.concatenate(I)


def mon():
    return {'tuong_thanh': Tuong()}
