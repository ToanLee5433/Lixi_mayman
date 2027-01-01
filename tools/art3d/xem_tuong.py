# Vẽ thử lưới tượng ra ảnh PNG bằng numpy (không cần trình duyệt, Blender): ánh sáng bắt chước nước sơn trong xuan-chua.js.
# Dùng: ve(manh, goc=[0, 40, 90]) với manh = [(v, n, c, t), ...]; c là (r, g, b, hạng).
import math
import numpy as np
from PIL import Image


def _gop(manh):
    nv, T_ = 0, []
    for v, n, c, t in manh:
        T_.append(np.asarray(t, np.int64) + nv)
        nv += len(v)
    return (np.concatenate([m[0] for m in manh]).astype(np.float32), np.concatenate([m[1] for m in manh]).astype(np.float32),
            np.concatenate([m[2] for m in manh]).astype(np.float32), np.concatenate(T_))


def _raster(P, t, W, H):
    """P: (nv, 3) toạ độ màn hình (x, y, sâu, sâu lớn là gần). Trả (điểm ảnh, tam giác, w0, w1, w2) gần nhất."""
    a, b, c = P[t[:, 0]], P[t[:, 1]], P[t[:, 2]]
    lo = np.floor(np.minimum(np.minimum(a, b), c)[:, :2]).astype(int)
    hi = np.ceil(np.maximum(np.maximum(a, b), c)[:, :2]).astype(int)
    thay = (hi[:, 0] >= 0) & (hi[:, 1] >= 0) & (lo[:, 0] < W) & (lo[:, 1] < H)      # bỏ tam giác ngoài khung, cắt ô theo khung
    so_ = np.nonzero(thay)[0]
    a, b, c = a[so_], b[so_], c[so_]
    lo, hi = np.maximum(lo[so_], 0), np.minimum(hi[so_], (W - 1, H - 1))
    canh = (hi - lo).max(1) + 1
    zb = np.full(W * H, -np.inf, np.float32)
    ib = np.full(W * H, -1, np.int64)
    wb = np.zeros((W * H, 2), np.float32)
    co, truoc = 2, 0
    while truoc < canh.max():
        chon = np.nonzero((canh > truoc) & (canh <= co))[0]
        truoc = co
        o = np.arange(co)
        ox, oy = [g.reshape(-1) for g in np.meshgrid(o, o)]
        buoc = max(1, 1_500_000 // (co * co))
        for i0 in range(0, len(chon), buoc):
            k = chon[i0:i0 + buoc]
            x = lo[k, 0][:, None] + ox[None, :]
            y = lo[k, 1][:, None] + oy[None, :]
            A, B, C = a[k], b[k], c[k]
            d = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1])
            d = np.where(np.abs(d) < 1e-9, 1e-9, d)[:, None]
            px, py = x + .5 - C[:, 0][:, None], y + .5 - C[:, 1][:, None]
            w0 = ((B[:, 1] - C[:, 1])[:, None] * px + (C[:, 0] - B[:, 0])[:, None] * py) / d
            w1 = ((C[:, 1] - A[:, 1])[:, None] * px + (A[:, 0] - C[:, 0])[:, None] * py) / d
            w2 = 1 - w0 - w1
            trong = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4) & (x >= 0) & (x < W) & (y >= 0) & (y < H)
            if not trong.any():
                continue
            r, s = np.nonzero(trong)
            p = y[r, s] * W + x[r, s]
            z = (w0[r, s] * A[r, 2] + w1[r, s] * B[r, 2] + w2[r, s] * C[r, 2]).astype(np.float32)
            thu = np.lexsort((-z, p))
            p, z, r, s = p[thu], z[thu], r[thu], s[thu]
            dau = np.ones(len(p), bool)
            dau[1:] = p[1:] != p[:-1]
            p, z, r, s = p[dau], z[dau], r[dau], s[dau]
            hon = z > zb[p]
            p, z, r, s = p[hon], z[hon], r[hon], s[hon]
            zb[p] = z
            ib[p] = so_[k[r]]
            wb[p, 0], wb[p, 1] = w0[r, s], w1[r, s]
        co *= 2
    p = np.nonzero(ib >= 0)[0]
    w = wb[p]
    return p, ib[p], w[:, 0], w[:, 1], 1 - w[:, 0] - w[:, 1]


def _muot(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def to(c, n, vdir):
    """Màu một điểm ảnh theo hạng sơn, giống xuan-chua.js."""
    k = np.round(c[:, 3])
    col = (c[:, :3] / 255.0) ** 2.2
    N = n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-9)
    V = vdir
    N = np.where(((N @ V) < 0)[:, None], -N, N)
    L1 = np.array((.35, .55, .76)); L1 /= np.linalg.norm(L1)
    L2 = np.array((-.6, .25, .6)); L2 /= np.linalg.norm(L2)
    d1 = np.clip(N @ L1, 0, 1); d2 = np.clip(N @ L2, 0, 1)
    d = d1[:, None] * np.array((1.0, .84, .66)) + d2[:, None] * np.array((.42, .4, .42))
    nen = np.array((.15, .10, .08)) + np.array((.12, .085, .07)) * (N[:, 1:2] * .5 + .5)
    hv = (L1 + V) / np.linalg.norm(L1 + V)
    nh = np.clip(N @ hv, 0, 1)
    mu = np.where(k == 2, 34, np.where(k == 1, 52, 12))
    s = (nh ** mu)[:, None] * np.array((1.0, .85, .65))
    nv = np.clip(N @ V, 0, 1)[:, None]
    o = col * (nen + d * .86)
    o = np.where((k == 1)[:, None], o + s * .22 + np.array((.45, .16, .06)) * (1 - nv) ** 4 * .16, o)
    R = 2 * nv * N - V
    b = _muot(-.55, .85, R[:, 1] * 1.1 + .28 * np.sin(R[:, 0] * 5 + R[:, 2] * 3))[:, None]
    r2 = np.clip(R @ (np.array((.25, .45, .86)) / np.linalg.norm((.25, .45, .86))), 0, 1)[:, None]
    vang = col * np.array((.16, .11, .07)) * (1 - b) + col * np.array((.86, .80, .62)) * b
    vang = vang * .82 + col * d * .34 + col * s * 1.5 + np.array((1.0, .82, .45)) * r2 ** 22 * .32
    o = np.where((k == 2)[:, None], vang, o)
    o = np.clip(o, 0, 1)
    return (np.where(o <= .0031308, o * 12.92, 1.055 * o ** (1 / 2.4) - .055) * 255).astype(np.uint8)


def ve(manh, goc=(0, 40, 90), cao=900, khung=None, nen=(74, 56, 46), nghieng=6, mau_ss=2):
    """Trả ảnh PIL ghép các góc nhìn cạnh nhau. khung=(x0, y0, x1, y1) theo đơn vị tượng."""
    v, n, c, t = _gop(manh)
    if khung is None:
        r = max(np.abs(v[:, 0]).max(), np.abs(v[:, 2]).max())
        khung = (-r, v[:, 1].min() - .04, r, v[:, 1].max() + .04)
    x0, y0, x1, y1 = khung
    H = int(cao * mau_ss)
    s = H / (y1 - y0)
    W = int((x1 - x0) * s)
    anh = []
    for g in goc:
        a, e = math.radians(g), math.radians(nghieng)
        Ry = np.array(((math.cos(a), 0, -math.sin(a)), (0, 1, 0), (math.sin(a), 0, math.cos(a))))
        Rx = np.array(((1, 0, 0), (0, math.cos(e), -math.sin(e)), (0, math.sin(e), math.cos(e))))
        R = (Rx @ Ry).astype(np.float32)
        tam = np.array((0, (y0 + y1) / 2, 0), np.float32)
        q = (v - tam) @ R.T
        m = n @ R.T
        P = np.stack([(q[:, 0] - (x0 + x1) / 2) * s + W / 2, H / 2 - q[:, 1] * s, q[:, 2]], 1)
        p, k, w0, w1, w2 = _raster(P, t, W, H)
        tt = t[k]
        w = np.stack([w0, w1, w2], 1)[:, :, None]
        cc = (c[tt] * w).sum(1)
        cc[:, 3] = c[tt[:, 0], 3]
        nn = (m[tt] * w).sum(1)
        buf = np.empty((W * H, 3), np.uint8)
        buf[:] = nen
        buf[p] = to(cc, nn, np.array((0, 0, 1.0)))
        anh.append(Image.fromarray(buf.reshape(H, W, 3)).resize((W // mau_ss, H // mau_ss), Image.LANCZOS))
    ra = Image.new('RGB', (sum(i.width for i in anh) + 8 * (len(anh) - 1), anh[0].height), nen)
    x = 0
    for i in anh:
        ra.paste(i, (x, 0))
        x += i.width + 8
    return ra


def canh_anh(anh_that, dung, cat=None):
    """Đặt ảnh thật cạnh bản dựng, cùng chiều cao."""
    a = Image.open(anh_that).convert('RGB')
    if cat:
        a = a.crop(cat)
    a = a.resize((int(a.width * dung.height / a.height), dung.height), Image.LANCZOS)
    ra = Image.new('RGB', (a.width + 12 + dung.width, dung.height), 'white')
    ra.paste(a, (0, 0))
    ra.paste(dung, (a.width + 12, 0))
    return ra
