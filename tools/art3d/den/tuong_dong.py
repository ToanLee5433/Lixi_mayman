# Tượng đồng thếp vàng Thiền sư Dương Không Lộ trong tủ kính trước cửa cung cấm (pho mới cung tiến, khách lễ nhìn thấy).
# Đo từng nét trên ảnh VTC News 2024 ảnh 05 (chính diện) và phatgiao.org.vn: sư cạo đầu, đầu trái xoan má đầy,
# vị sư đứng tuổi, mắt mở nhìn thẳng cùng màu đồng, tai dài dái chảy ngang cằm, cổ ngắn, áo cà sa giao lĩnh,
# nếp chữ U giữa hai gối, tay phải nâng ngang bụng ngón khum, tay trái đặt trên gối trái.
# Pho gỗ đàn hương trong cung cấm không dựng: không có ảnh nào công khai.
# Đơn vị mét, gốc ở giữa mặt đế, tượng nhìn về +z.
import math, types
import numpy as np
from nen import *
from tuong import Nan, duong, _noi, loang

VANG_T = (236, 214, 112, 2)      # đồng thếp vàng sáng, ít ngả cam, như ảnh
NEP = (242, 218, 116, 2)         # nẹp áo
TOI = np.array((124, 100, 38), float)    # màu đồng sẫm đọng trong khe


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
    # ánh kim nướng sẵn: chỗ hứng đèn phía trước trên hắt sáng gần trắng, cho ra đồng đánh bóng
    loe = np.clip(n @ np.array((.22, .47, .855)), 0, 1) ** 14 * (1 - np.clip(toi * 2, 0, 1))
    out[:, :3] += (np.array((255, 246, 190)) - out[:, :3]) * (.5 * loe)[:, None]
    return np.clip(out, 0, 255).astype(np.uint8)


def khoi_moi(lo, hi, v, mem=0.0):
    K = Nan(lo, hi, v)
    K.bang = [VANG_T]
    K.nuong = True
    K.min_ = mem
    K._nuong = types.MethodType(nuong, K)
    return K


MAY = ((.0115, .904), (.022, .9165), (.040, .9212), (.060, .9135), (.073, .8985))       # sống mày cao, cong


def _cach(x, y, ds):
    """Khoảng cách trên mặt (x, y) tới một đường gấp khúc."""
    d = np.full(len(x), 9.0)
    P = duong([(a, b, 0) for a, b in ds], 8)
    for (ax, ay, _), (bx, by, _) in zip(P[:-1], P[1:]):
        vx, vy = bx - ax, by - ay
        t = np.clip(((x - ax) * vx + (y - ay) * vy) / max(vx * vx + vy * vy, 1e-12), 0, 1)
        d = np.minimum(d, np.hypot(x - ax - vx * t, y - ay - vy * t))
    return d


def nuong_dau(K, v, n, c):
    """Đầu: nước đồng như thân, thêm bóng ria quanh miệng, đường môi và chân mày sẫm (cùng sắc đồng, không tô son)."""
    out = nuong(K, v, n, c).astype(float)
    p = v + K.lo.astype(np.float32)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    truoc_ = np.clip((z - .045) / .02, 0, 1)

    def to(mat_na, mau, dam):
        out[:, :3] += (np.array(mau, float) - out[:, :3]) * (np.clip(mat_na * truoc_, 0, 1) * dam)[:, None]

    ax = np.abs(x)
    ria = np.exp(-(_cach(ax, y, ((.003, .8225), (.018, .8215), (.032, .814), (.041, .802), (.043, .790))) / .0052) ** 2)
    to(ria, (132, 112, 52), .42)
    to(np.exp(-((x / .012) ** 2 + ((y - .792) / .006) ** 2)), (132, 112, 52), .30)
    to(np.exp(-(_cach(ax, y, [(a, b + .0008) for a, b in MAY]) / .0028) ** 2), (126, 100, 38), .62)
    return np.clip(out, 0, 255).astype(np.uint8)


def khoi_dau(gan):
    """Khối đầu vị sư đứng tuổi: gò má rõ, má hơi hóp, mày cao đậm khối, nếp giữa hai mày, rãnh mũi miệng sâu, môi liền."""
    K = khoi_moi((-.14, .665, -.135), (.14, 1.035, .135), .0020 if gan else .0045, .45)
    K._nuong = types.MethodType(nuong_dau, K)
    V = VANG_T
    # sọ cạo, trán cao
    K.cau((0, .897, -.008), (.087, .102, .098), V, .02)
    K.cau((0, .853, .010), (.080, .078, .079), V, .03)
    K.cau((0, .921, .022), (.068, .056, .070), V, .03)
    for s in (-1, 1):
        K.cau((s * .049, .864, .050), (.027, .021, .029), V, .016)       # gò má cao
        K.cau((s * .033, .834, .050), (.035, .038, .040), V, .024)       # má
        K.cau((s * .031, .809, .024), (.041, .035, .046), V, .030)       # quai hàm
        K.nep(K.dan([(s * x, y) for x, y in ((.062, .848), (.050, .828), (.040, .808))]), .0095, .0011)     # hóp nhẹ dưới gò má
    K.cau((0, .785, .062), (.029, .021, .027), V, .018)                  # cằm
    # cổ ngắn, đầy
    K.ong([(0, .81, -.016), (0, .748, -.019), (0, .700, -.025)], [.058, .057, .068], V, .018)
    # mũi: sống cao có khối, đầu tròn, hai cánh nở
    K.ong([(0, .906, .085), (0, .874, .098), (0, .851, .106)], [.0074, .0084, .0108], V, .010)
    for s in (-1, 1):
        K.cau((s * .0132, .8470, .0940), (.0096, .0078, .0092), V, .005)
        K.cau((s * .0068, .8396, .099), (.0036, .0022, .0046), (150, 118, 48, 2), .002, son=True)
    # hốc mắt và bầu mắt (mí dựng riêng)
    for s in (-1, 1):
        K.cau((s * .037, .892, .101), (.027, .0165, .012), V, .010, cat=True)
        K.cau((s * .037, .8876, .0735), (.020, .0128, .017), V, .006)
        K.nep(K.dan([(s * x, y) for x, y in MAY]), .0075, -.0034)                     # sống mày
        K.nep(K.dan([(s * x, y) for x, y in ((.0048, .899), (.0066, .912), (.0090, .926))]), .0030, .0004)    # nếp giữa hai mày
        K.nep(K.dan([(s * x, y) for x, y in ((.019, .870), (.037, .8655), (.055, .871))]), .0036, .0010)       # bọng mắt
        # rãnh mũi má sâu, phần má ngoài rãnh đầy lên
        K.nep(K.dan([(s * x, y) for x, y in ((.017, .849), (.029, .836), (.037, .821), (.041, .805))]), .0050, .0018)
        K.nep(K.dan([(s * x, y) for x, y in ((.027, .851), (.040, .838), (.048, .822), (.050, .808))]), .0070, -.0007)
    K.nep(K.dan([(0, .835), (0, .820)]), .0026, .0015)                  # nhân trung
    K.cau((0, .808, .072), (.031, .017, .019), V, .022)                  # gò miệng (môi phủ sau)
    return K


def _chieu(luoi, X, Y, zmin=.03):
    """Chiếu lưới mắt lên đúng lưới đầu đã giảm mặt: lấy cao độ, pháp tuyến, màu của mặt trước."""
    P, N, C, T = (np.asarray(v) for v in luoi)
    t = P[T]
    lo, hi = t[..., :2].min(1), t[..., :2].max(1)
    giu = (hi[:, 0] >= X.min()) & (lo[:, 0] <= X.max()) & (hi[:, 1] >= Y.min()) & (lo[:, 1] <= Y.max()) & (t[..., 2].max(1) > zmin)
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
    assert zmin < 0 or (Z > -1e8).all(), 'lưới mắt ra ngoài mặt'
    return Z.reshape(X.shape), Nn.reshape(X.shape + (3,)), Cc.reshape(X.shape + (4,))


def mat_(dau, gan, ben):
    """Một con mắt nặn liền, lưới chạy dọc theo mép mí nên đường mí mượt. Mí trên dày, mép chờm qua tròng rồi lượn êm lên;
    mí dưới mỏng; tròng sẫm nhẹ bị mí trên che một phần. Dài chừng ba lần cao, khoé ngoài hơi nhếch, không viền đậm."""
    cx, cy, nua = ben * .0372, .8874, .0212
    nx = 56 if gan else 22
    xs = np.linspace(cx - .0265, cx + .0265, nx)
    a = (xs - cx) * ben / nua                                   # -1 khoé trong, +1 khoé ngoài
    u = np.clip(1 - a * a, 0, 1)
    tilt = .0013 * np.clip(a, -1, 1)
    duoi = cy + tilt - .0053 * u ** .8
    tren = np.maximum(cy + tilt + .0064 * u ** .68, duoi + .0001)
    moc = [duoi - .0080, duoi - .0042, duoi, tren, tren + .0050, tren + .0076, np.maximum(tren + .0096, cy + .0158)]
    chia = (6, 9, 12, 11, 5, 5) if gan else (2, 3, 4, 4, 2, 2)
    cot = [moc[k] + (moc[k + 1] - moc[k]) * s for k, n in enumerate(chia) for s in np.linspace(0, 1, n, endpoint=False)] + [moc[-1]]
    Y = np.stack(cot, 1)
    X = np.repeat(xs[:, None], Y.shape[1], 1)
    k2, k3 = chia[0] + chia[1], sum(chia[:3])                   # hàng mép mí dưới, mép mí trên
    j = np.arange(Y.shape[1])[None, :] + 0 * X.astype(int)
    a, u, tilt, duoi, tren = (np.repeat(v[:, None], Y.shape[1], 1) for v in (a, u, tilt, duoi, tren))
    muot_ = lambda v, lo, hi: np.clip((v - lo) / (hi - lo), 0, 1) ** 2 * (3 - 2 * np.clip((v - lo) / (hi - lo), 0, 1))
    Z0_, N0, C0 = _chieu(dau, X, Y)
    e = np.hypot((X - cx) / .0265, (Y - cy - .0020) / .0172)
    trong = np.clip((.97 - e) / .32, 0, 1)
    mo = (j > k2) & (j < k3) & (np.abs(a) < .995)
    w = np.clip(u * 2.6, 0, 1) ** .8                            # mí tan dần về hai khoé
    t = (Y - tren) / .0050
    mi_t = np.where((j >= k3) & (t <= 1), .0034 * (1 - np.clip(t, 0, 1) ** 2), 0) - .0006 * np.exp(-((t - 1.15) / .24) ** 2)
    t2 = (duoi - Y) / .0042
    mi_d = np.where((j <= k2) & (t2 <= 1), .0024 * (1 - np.clip(t2, 0, 1) ** 2), 0)
    ria = muot_(np.abs(a), .92, 1.22)
    lid = np.where(j >= k3, mi_t, np.where(j <= k2, mi_d, 0))
    lid = lid * w + (1 - w) * (1 - ria) * .0005 * np.exp(-((Y - cy - tilt) / .0032) ** 2)
    cau_ = .0003 + .0022 * np.sqrt(u) * np.sqrt(np.clip(1 - ((Y - cy - tilt) / .0100) ** 2, 0, 1))
    them_ = np.where(mo, cau_, lid)
    bien = muot_(trong, 0, 1)
    Z = Z0_ + them_ * bien + .0007
    P = np.stack([X, Y, Z], -1)
    N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    N[N[..., 2] < 0] *= -1
    N = ndimage.gaussian_filter(N, (.8, .8, 0), mode='nearest')
    N = N0 + (N - N0) * muot_(trong, .1, .85)[..., None]
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    C = C0[..., :3].copy()
    ix, iy = ben * .0370, cy + .0010
    r = np.hypot(X - ix, Y - iy)
    long_ = C * .72 + np.array((246, 230, 150), float) * .28                 # lòng mắt cùng nước đồng, chỉ sáng hơn chút
    vanh = np.exp(-((r - .0045) / .00085) ** 2)                               # tròng khắc chìm một vòng
    long_ += (np.array((146, 118, 46)) - long_) * (.48 * vanh)[..., None]
    long_ += (np.array((132, 104, 38)) - long_) * (.80 * (1 - muot_(r, .0015, .0026)))[..., None]
    long_ *= (1 - .22 * muot_(Y, tren - .0032, tren))[..., None]
    C += (long_ - C) * mo[..., None]
    tan_ = 1 - muot_(np.abs(a), .78, .99)
    for hang, dam, mau_ in ((k3, .8, (128, 102, 38)), (k3 - 1, .5, (136, 110, 42)), (k2, .45, (156, 128, 52))):       # chân mí sẫm mảnh
        C += (np.array(mau_) - C) * (dam * tan_ * (j == hang))[..., None]
    ranh = np.exp(-((t - 1.15) / .2) ** 2) * w
    C += (np.array((164, 136, 56)) - C) * (.4 * ranh * bien)[..., None]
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


def _muot(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def _luoi_phu(dau, X, Y, them_, e, mau_ve, nang=0.0):
    """Phủ một mảng lưới mịn lên đúng mặt đầu, đắp thêm độ cao them_; mép mảng tan vào mặt, cùng màu, cùng bóng."""
    Z0_, N0, C0 = _chieu(dau, X, Y)
    trong = np.clip((.97 - e) / .32, 0, 1)
    bien = _muot(trong, 0, 1)
    Z = Z0_ + (them_ + nang) * bien + .0007                              # nang: nhấc mảng lên để chỗ lõm không chìm dưới da
    P = np.stack([X, Y, Z], -1)
    N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    N[N[..., 2] < 0] *= -1
    N = ndimage.gaussian_filter(N, (.8, .8, 0), mode='nearest')
    N = N0 + (N - N0) * _muot(trong, .1, .85)[..., None]
    N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
    C = C0[..., :3].copy()
    mau_ve(C, bien)
    nx, ny = X.shape
    i = np.arange(nx * ny).reshape(nx, ny)
    A, B, C_, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    tam_ = np.concatenate([np.stack([A, B, C_], 1), np.stack([A, C_, D], 1)])
    tam_ = tam_[(e.ravel()[tam_] < .99).any(1)]
    dung_ = np.unique(tam_)
    moi_ = np.zeros(nx * ny, int)
    moi_[dung_] = np.arange(len(dung_))
    mau = np.concatenate([np.clip(C, 0, 255).astype(np.uint8), np.clip(np.rint(C0[..., 3:]), 0, 255).astype(np.uint8)], -1)
    return P.reshape(-1, 3)[dung_].astype(np.float32), N.reshape(-1, 3)[dung_].astype(np.float32), mau.reshape(-1, 4)[dung_], moi_[tam_]


def _hang(moc, chia):
    return np.stack([moc[k] + (moc[k + 1] - moc[k]) * s for k, n in enumerate(chia) for s in np.linspace(0, 1, n, endpoint=False)] + [moc[-1]], 1)


def mieng_(dau, gan):
    """Môi liền khối cùng màu đồng: môi trên hình cung, môi dưới đầy, đường khép mảnh, khoé hơi nhếch."""
    nua, cy = .0295, .8070
    xs = np.linspace(-.043, .043, 81 if gan else 27)
    a = xs / nua
    u = np.clip(1 - a * a, 0, 1)
    giua = cy - .0006 + .0050 * np.clip(a * a, 0, 1.15) - .0004 * np.exp(-(xs / .004) ** 2)
    tren = giua + .0070 * u ** .6 - .0016 * np.exp(-(xs / .0058) ** 2) * u + .00005
    duoi = giua - .0092 * u ** .7 - .00005
    moc = [duoi - .0085, duoi - .0036, duoi, np.maximum(duoi, giua - .0009), giua, np.minimum(tren, giua + .0009), tren, tren + .0030, tren + .0075]
    chia = (5, 4, 9, 2, 2, 7, 4, 4) if gan else (2, 1, 3, 1, 1, 3, 1, 2)
    Y = _hang(moc, chia)
    X = np.repeat(xs[:, None], Y.shape[1], 1)
    a, u, giua, tren, duoi = (np.repeat(v[:, None], Y.shape[1], 1) for v in (a, u, giua, tren, duoi))
    vt = np.clip((Y - giua) / np.maximum(tren - giua, 1e-5), 0, 1)
    vd = np.clip((giua - Y) / np.maximum(giua - duoi, 1e-5), 0, 1)
    gon = u ** .35
    them_ = (.0034 * np.sin(PI * np.clip(vt * .86 + .07, 0, 1)) ** .8 * (Y > giua) + .0046 * np.sin(PI * np.clip(vd * .86 + .07, 0, 1)) ** .8 * (Y <= giua)) * gon * ((Y <= tren + 1e-6) & (Y >= duoi - 1e-6))
    them_ -= .0016 * np.exp(-((Y - giua) / .0010) ** 2) * gon                                           # đường khép môi
    them_ -= .0015 * np.exp(-(((np.abs(X) - .0312) / .004) ** 2 + ((Y - giua) / .0036) ** 2))                # lúm khoé
    them_ -= .0010 * np.exp(-((Y - (duoi - .0042)) / .0028) ** 2) * u                                       # trũng dưới môi
    e = np.hypot(X / .043, (Y - cy - .0004) / .0175)

    def ve(C, bien):
        khep = np.exp(-((Y - giua) / .0008) ** 2) * (1 - _muot(np.abs(a), .8, .98))
        C += (np.array((118, 92, 34)) - C) * (.75 * khep)[..., None]
        vien = (np.exp(-((Y - tren) / .0008) ** 2) + np.exp(-((Y - duoi) / .0009) ** 2)) * u ** .3
        C += (np.array((250, 232, 140)) - C) * (.22 * vien * (u > .02))[..., None]
        C += (np.array((188, 158, 70)) - C) * (.16 * ((Y > giua) & (Y < tren)) * (u > .02))[..., None]

    return _luoi_phu(dau, X, Y, them_, e, ve, .0018)


def tai(K, gan, ben):
    """Tai nhìn thẳng thấy rõ vành (theo ảnh chính pho này): một phiến liền từ đỉnh vành tới dái, vành nổi tròn,
    lòng tai lõm, đối vành, bình tai; dái dài dày buông ngang cằm."""
    ys = np.linspace(.773, .903, 72 if gan else 30)
    k = int(round((-.012 - K.lo[2]) / K.v))
    dau_ = []
    for yy in ys:
        trong = np.nonzero(K.f[:, int(round((yy - K.lo[1]) / K.v)), k] < 0)[0]
        dau_.append(K.lo[0] + trong[-1] * K.v if len(trong) else .06)
    dau_ = ndimage.uniform_filter1d(np.array(dau_), 7)
    xin = np.maximum(dau_ - .006, np.interp(ys, [.773, .780, .800, .815], [.081, .070, .064, .040]))
    ngoai = np.interp(ys, [.773, .777, .784, .795, .808, .822, .838, .855, .870, .883, .892, .898, .903],
                          [.083, .091, .095, .0975, .097, .099, .1055, .111, .113, .110, .104, .095, .078])
    ngoai = np.maximum(ngoai, xin + .002)
    s = np.linspace(0, 1, 30 if gan else 10)
    X = xin[:, None] + (ngoai - xin)[:, None] * s[None, :]
    Y = np.repeat(ys[:, None], len(s), 1)
    S = np.repeat(s[None, :], len(ys), 0)
    rong = (ngoai - xin)[:, None]
    d_mep = (1 - S) * rong                                                   # cách mép ngoài
    d_mep = np.minimum(d_mep, np.minimum(.903 - Y, (Y - .773) * .9) + .001)
    tren_dai = _muot(Y, .808, .824)                                            # phần có vành (trên dái)
    # nhìn nghiêng ra hình bầu: mép sau tròn ở đỉnh, dái thon; phiến xoè khoảng 45 độ nên nhìn thẳng vẫn thấy vành
    sau = np.maximum(.035 * np.sqrt(np.clip(1 - ((Y - .850) / .055) ** 2, 0, 1)), .017 * np.sqrt(np.clip(1 - ((Y - .797) / .027) ** 2, 0, 1)))
    nen_z = .004 - .011 * np.clip((Y - .850) / .055, -1, 1) ** 2 * tren_dai - sau * S ** 1.15
    g = lambda v, w: np.exp(-(v / w) ** 2)
    vanh = .0078 * g(d_mep - .0050, .0045) * tren_dai
    doi = .0036 * g(d_mep - .0148, .0030) * _muot(Y, .832, .842) * (1 - _muot(Y, .876, .888))
    long_ = .0072 * g(X - np.interp(Y, [.83, .85, .88], [.084, .089, .092]), .0072) * g(Y - .850, .0150)
    binh = .0056 * g(S - .16, .14) * g(Y - .841, .0080)
    dai_ = .0050 * np.sqrt(np.clip(1 - ((S - .52) / .56) ** 2, 0, 1)) * (1 - tren_dai) * _muot(Y, .773, .784)
    bo = _muot(d_mep, 0, .0048)                                                # mép bo tròn
    Zt = nen_z + vanh + doi - long_ + binh + dai_ - .0040 * (1 - bo)
    Zs = nen_z - .0088 + .004 * (1 - bo)

    def mat(Z, sau):
        P = np.stack([X * ben, Y, Z], -1)
        N = np.cross(np.gradient(P, axis=0), np.gradient(P, axis=1))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
        lat = np.sign(np.sum(N[..., 2])) or 1
        N *= lat * (-1 if sau else 1)
        C = np.empty(X.shape + (3,))
        C[:] = np.array(VANG_T[:3], float)
        toi_ = np.clip(long_ / .0072 * .8 + .35 * g(d_mep - .0105, .0022) * tren_dai, 0, 1)
        C += (TOI - C) * (toi_ * (0 if sau else 1))[..., None]
        return P, N, np.concatenate([np.clip(C, 0, 255), np.full(X.shape + (1,), 2)], -1).astype(np.uint8)

    ra = []
    nx, ny = X.shape
    i = np.arange(nx * ny).reshape(nx, ny)
    A, B, C_, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    tam_ = np.concatenate([np.stack([A, B, C_], 1), np.stack([A, C_, D], 1)])
    for P, N, C in (mat(Zt, False), mat(Zs, True)):
        ra.append((P.reshape(-1, 3).astype(np.float32), N.reshape(-1, 3).astype(np.float32), C.reshape(-1, 4), tam_))
    # vành nối mặt trước với mặt sau quanh mép ngoài
    P = np.stack([np.stack([X[:, -1] * ben, Y[:, -1], Zt[:, -1]], 1), np.stack([X[:, -1] * ben, Y[:, -1], Zs[:, -1]], 1)], 1)
    N = np.zeros_like(P)
    N[..., 0] = ben
    C = np.empty((len(ys), 2, 4), np.uint8)
    C[:] = VANG_T[:3] + (2,)
    j = np.arange(len(ys) * 2).reshape(len(ys), 2)
    A, B, C_, D = j[:-1, 0], j[1:, 0], j[1:, 1], j[:-1, 1]
    ra.append((P.reshape(-1, 3).astype(np.float32), N.reshape(-1, 3).astype(np.float32), C.reshape(-1, 4), np.concatenate([np.stack([A, B, C_], 1), np.stack([A, C_, D], 1)])))
    return ra


def than(gan):
    K = khoi_moi((-.35, -.01, -.22), (.35, .77, .33), .0045 if gan else .0105, 1.15)
    V = VANG_T
    # hông, lưng, ngực, vai xuôi
    K.cau((0, .30, -.055), (.170, .095, .125), V, .04)
    K.ong([(0, .31, -.05), (0, .50, -.045), (0, .62, -.04)], [.115, .108, .114], V, .05, det=.72)
    K.cau((0, .560, -.025), (.150, .115, .090), V, .05)
    K.ong([(-.165, .622, -.038), (0, .662, -.040), (.165, .622, -.038)], [.056, .070, .056], V, .045, det=.88)
    K.ong([(0, .675, -.030), (0, .712, -.026)], [.080, .055], V, .022)
    for s in (-1, 1):
        K.ong([(s * .046, .726, -.032), (s * .112, .704, -.040), (s * .182, .660, -.040), (s * .212, .600, -.040)], [.030, .036, .036, .040], V, .055)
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
        K.ong([(s * .140, .56, -.055), (s * .170, .44, -.045), (s * .165, .32, -.03)], [.054, .070, .072], V, .065, det=.68)
        K.ong([(s * .232, .40, -.01), (s * .195, .30, .045), (s * .145, .25, .07)], [.056, .060, .052], V, .06, det=.8)
    K.cau((0, .268, .060), (.146, .050, .11), V, .045)
    K.ong([(0, .268, .140), (0, .17, .158), (0, .055, .166)], [.094, .102, .118], V, .05, det=.42)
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
    K.dai(vat, .020, -.0030)
    # đai áo
    dai = K.dan([(-.155, .352), (-.08, .338), (0, .334), (.08, .338), (.155, .352)], 0, 12)
    K.dai(dai, .019, -.005)
    K.nep([(x, y + .022, zz) for x, y, zz in dai], .0042, .0040)
    K.nep([(x, y - .022, zz) for x, y, zz in dai], .0042, .0040)
    for s in (-1, 1):
        K.dai(K.dan([(s * .012, .318), (s * .020, .285), (s * .027, .255)], 0, 8), .011, -.007)
    # nếp chữ U buông giữa hai gối: nhiều nếp, nông, đều như ảnh
    for y, rong, sau in ((.292, .100, .058), (.250, .122, .084), (.204, .136, .100), (.155, .142, .104), (.104, .140, .096)):
        ve = K.dan([(x, y - sau * math.cos(x / rong * PI / 2) ** 1.25 + sau * .45) for x in np.linspace(-rong, rong, 25)], 0, 6)
        K.nep(ve, .0105, -.0040)
        K.nep([(x, y_ - .020, zz) for x, y_, zz in ve], .0095, .0024)
    # nẹp gấu
    gau = K.dan([(-.285, .045), (-.16, .032), (-.06, .052), (.06, .052), (.16, .032), (.285, .045)], 0, 12)
    K.dai(gau, .012, -.006)
    K.son_ong(gau, .010, NEP)
    for s in (-1, 1):
        # nếp ống chân và nếp tay áo
        K.nep(K.dan([(s * .170, .285), (s * .198, .20), (s * .225, .075)], 0, 10), .0085, -.0062)
        K.nep(K.dan([(s * .130, .275), (s * .145, .17), (s * .140, .07)], 0, 10), .0072, .0056)
        # ống tay áo rộng: vài nếp dài, mềm, chảy từ vai xuống khuỷu rồi vòng vào lòng
        for ds in (((.150, .640), (.176, .545), (.178, .450), (.150, .405)),
                   ((.205, .610), (.232, .520), (.236, .430), (.205, .385)),
                   ((.252, .420), (.228, .360), (.180, .330), (.130, .322))):
            ve = K.dan([(s * x, y) for x, y in ds], 0, 10)
            K.nep(ve, .0090, -.0040)
            K.nep([(x - s * .018, y, zz) for x, y, zz in ve], .0085, .0030)
    return K


def ao_co(than_luoi, gan):
    """Nẹp cổ áo: dải dẹt bản rộng, hai ba đường song song, hai vạt bắt chéo ở đáy chữ V; nằm sát đúng mặt áo."""
    duong_ = (          # (đường giữa dải, bề rộng, độ nhô): dải sau đè dải trước
        ([(.062, .736), (.061, .704), (.045, .648), (.014, .586), (-.030, .528)], .0135, .0000),
        ([(-.062, .736), (-.061, .704), (-.043, .645), (-.012, .582), (.024, .534)], .0135, .0012),
        ([(.043, .738), (.039, .704), (.026, .660), (-.002, .622)], .0105, .0004),
        ([(-.043, .738), (-.039, .704), (-.024, .657), (.006, .620)], .0105, .0016),
        ([(.112, .700), (.086, .636), (.050, .552), (.006, .478), (-.052, .424), (-.112, .372)], .0165, .0006),
    )
    ra = []
    for ds, rong, nho in duong_:
        P = np.array(duong([(x, y, 0) for x, y in ds], 12 if gan else 3))[:, :2]
        t = np.gradient(P, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-12
        b = np.stack([-t[:, 1], t[:, 0]], 1)
        cot = np.array((-.5, -.40, -.24, 0, .24, .40, .5))
        cao = np.array((.0000, .0011, .0012, .0012, .0012, .0011, .0000)) + nho * .7 + .0008
        q = np.linspace(0, 1, len(P))
        thuon = .62 + .38 * np.clip(np.minimum(q, 1 - q) / .16, 0, 1)
        XY = P[:, None, :] + b[:, None, :] * (cot[None, :] * rong * thuon[:, None])[..., None]
        X, Y = XY[..., 0], XY[..., 1]
        Z = _chieu(than_luoi, X, Y, -.06)[0]
        giu = (Z > -1e8).all(1)                                    # bỏ hàng rơi ra ngoài thân
        X, Y, Z = X[giu], Y[giu], Z[giu]
        Z = ndimage.uniform_filter1d(Z, 3, axis=0, mode='nearest') + cao[None, :] * (thuon[giu] * .6 + .4)[:, None]
        V3 = np.stack([X, Y, Z], -1)
        N = np.cross(np.gradient(V3, axis=0), np.gradient(V3, axis=1))
        N /= np.linalg.norm(N, axis=-1, keepdims=True) + 1e-12
        N[N[..., 2] < 0] *= -1
        C = np.empty(X.shape + (4,), np.uint8)
        C[:] = (238, 214, 112, 2)
        C[:, (0, 6)] = (156, 130, 50, 2)                     # hai mép chỉ sẫm cho nét dải rõ
        i = np.arange(X.size).reshape(X.shape)
        A, B, C_, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
        tam_ = np.concatenate([np.stack([A, B, C_], 1), np.stack([A, C_, D], 1)])
        ra.append((V3.reshape(-1, 3).astype(np.float32), N.reshape(-1, 3).astype(np.float32), C.reshape(-1, 4), tam_))
    return ra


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
              [.0096, .0086 - i * .0003, .0079 - i * .0004, .0060 - i * .0003], V, .002)
        P.cau((-.102 + .030 * dai, y + .001, .159), (.0088, .0084, .0088), V, .002)
    P.ong([(-.128, .390, .142), (-.116, .420, .158), (-.098, .440, .162)], [.0150, .0120, .0098], V, .006)
    Q = khoi_moi((.09, .31, .07), (.25, .45, .27), v, .5)
    Q.ong([(.188, .398, .116), (.178, .392, .148)], [.028, .028], V, .012, det=.8)
    Q.cau((.176, .390, .158), (.035, .018, .032), V, .012)
    for i, dai in enumerate((.96, 1.06, 1.0, .84)):
        x = .151 + i * .0172
        Q.ong([(x, .391, .166), (x - .001, .390, .166 + .036 * dai), (x - .002, .372, .170 + .056 * dai), (x - .002, .372 - .022 * dai, .173 + .060 * dai)],
              [.0096, .0084, .0078, .0060], V, .002)
        Q.cau((x - .001, .390, .166 + .036 * dai), (.0086, .0082, .0088), V, .002)
    Q.ong([(.160, .390, .146), (.136, .382, .170), (.130, .368, .196)], [.0145, .0115, .0094], V, .006)
    return [P, Q]


class Tuong:
    S = .94
    DAU = 1.09                          # đầu phóng quanh gốc cổ cho đúng tỉ lệ đầu/vai đo trên ảnh
    HA = np.array((0, -.017, 0), np.float32)      # đầu ngồi sát vai, cổ ngắn như ảnh
    GOC_CO = np.array((0, .745, -.02), np.float32)

    def luoi(self, gan):
        K = khoi_dau(gan)
        dau = K.luoi(19000 if gan else 2800)
        dau_ = [dau, mat_(dau, gan, -1), mat_(dau, gan, 1), mieng_(dau, gan)] + tai(K, gan, -1) + tai(K, gan, 1)
        T_ = than(gan)
        T_.agg = 2
        ao_ = T_.luoi(21000 if gan else 3400)
        than_ = [ao_] + ao_co(ao_, gan) + [h.luoi(3200 if gan else 700) for h in hai_tay(gan)]
        V, N, C, I, g = [], [], [], [], 0
        for dau, ds in ((True, dau_), (False, than_)):
            for v, n, c, t in ds:
                if dau:
                    v = self.GOC_CO + (v - self.GOC_CO) * self.DAU * np.array((.97, .975, 1), np.float32) + self.HA
                V.append((v * self.S).astype(np.float32)); N.append(n); C.append(c); I.append(t + g); g += len(v)
        return np.concatenate(V), np.concatenate(N), np.concatenate(C), np.concatenate(I)


def mon():
    return {'tuong_thanh': Tuong()}
