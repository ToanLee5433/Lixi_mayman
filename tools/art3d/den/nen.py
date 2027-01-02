# Đồ nghề chung để dựng đồ thờ đền Thánh chùa Keo: khối hộp, cầu, ống, tiện và ván chạm nổi.
# Đơn vị mét, y hướng lên, mặt trước nhìn về +z.
import math, os, sys
import numpy as np
from scipy import ndimage

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import tuong as T          # noqa: E402
import tuong_cd            # noqa: E402

tuong_cd.T = T
PI = math.pi

# Màu (r, g, b, hạng). Hạng 0 mờ, 1 sơn bóng, 2 thếp vàng mòn (pha sơn then), 4 vàng và đồng giữ nguyên màu, 7 vải, hoa.
SON = (150, 30, 20, 1)          # sơn son
SON_DAM = (92, 20, 16, 1)
SON_TUOI = (182, 38, 26, 1)
THEN = (52, 30, 24, 1)          # sơn then ngả nâu
THEN_BAC = (104, 84, 70, 1)     # gờ chạm đã mòn của hương án
GO = (92, 58, 36, 0)
GO_XAM = (104, 90, 76, 0)
VANG = (226, 172, 62, 4)        # vàng còn sáng
VANG_DAM = (178, 122, 40, 4)
VANG_MON = (220, 160, 60, 2)
DONG = (168, 132, 72, 4)
DONG_DEN = (88, 68, 44, 4)
BAC = (196, 196, 200, 4)
NGA = (214, 196, 160, 1)        # sơn màu ngà
TRANG = (232, 228, 218, 1)
DEN = (26, 20, 18, 1)
LAM = (38, 78, 150, 1)


def pha(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)) + (a[3],)


def dv(a):
    a = np.asarray(a, float)
    return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


def quay(rx=0.0, ry=0.0, rz=0.0):
    cx, sx, cy, sy, cz, sz = math.cos(rx), math.sin(rx), math.cos(ry), math.sin(ry), math.cos(rz), math.sin(rz)
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Y @ X @ Z


class Khoi(tuong_cd.Luoi):
    """Một món đồ: hàm dựng(L) gọi các khối; L.gan = True là bản đẹp, False là bản cho máy yếu."""

    def them(self, v, n, t, mau, w=.6):
        if mau[3] == 4:
            super().them(v, n, t, (mau[0], mau[1], mau[2], 1), w)
            self.C[-1][:, 3] = 2
        else:
            super().them(v, n, t, mau, w)

    def so(self, a, b=None):
        """Số đoạn theo mức chi tiết."""
        return a if self.gan else (b if b is not None else max(3, a // 2))

    def hop(self, c, kich, mau, r=0.0, goc=None, w=.6):
        """Hộp tâm c, kích thước kich; r là bán kính vát cạnh."""
        a = np.array(kich, float) / 2
        R = goc if goc is not None else np.eye(3)
        r = min(r, a.min() * .9) if self.gan else 0.0
        V, N, I = [], [], []
        for ax in range(3):
            for s in (-1, 1):
                u, v = (ax + 1) % 3, (ax + 2) % 3
                g = len(V)
                for du, dv_ in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    p = np.zeros(3); p[ax] = s * a[ax]; p[u] = du * (a[u] - r); p[v] = dv_ * (a[v] - r)
                    nn = np.zeros(3); nn[ax] = s
                    V.append(p); N.append(nn)
                I += [(g, g + 1, g + 2), (g, g + 2, g + 3)]
        if r > 0:                       # dải vát nối các mặt
            def dinh(sg, ax):
                p = sg * (a - r); p[ax] = sg[ax] * a[ax]; return p
            for ax in range(3):         # cạnh song song trục ax
                u, v = (ax + 1) % 3, (ax + 2) % 3
                for su in (-1, 1):
                    for sv in (-1, 1):
                        g = len(V)
                        for s in (-1, 1):
                            sg = np.zeros(3); sg[ax] = s; sg[u] = su; sg[v] = sv
                            for f in (u, v):
                                nn = np.zeros(3); nn[f] = sg[f]
                                V.append(dinh(sg, f)); N.append(nn)
                        I += [(g, g + 1, g + 3), (g, g + 3, g + 2)]
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for sz in (-1, 1):
                        g = len(V); sg = np.array((sx, sy, sz), float)
                        for f in range(3):
                            nn = np.zeros(3); nn[f] = sg[f]
                            V.append(dinh(sg, f)); N.append(nn)
                        I.append((g, g + 1, g + 2))
        V = np.array(V) @ R.T + np.asarray(c, float)
        N = np.array(N) @ R.T
        self.them(V, N, I, mau, w)

    def cau(self, c, r, mau, goc=None, seg=16, w=.6):
        seg = self.so(seg, max(6, seg // 2))
        vong = max(4, int(seg * .6))
        r = np.broadcast_to(np.asarray(r, float), (3,))
        R = goc if goc is not None else np.eye(3)
        th = np.linspace(-PI / 2, PI / 2, vong + 1)
        ph = np.linspace(0, 2 * PI, seg + 1)
        P, Th = np.meshgrid(ph, th)
        d = np.stack([np.cos(Th) * np.sin(P), np.sin(Th), np.cos(Th) * np.cos(P)], -1).reshape(-1, 3)
        V = (d * r) @ R.T + np.asarray(c, float)
        N = (d / r) @ R.T
        m = seg + 1
        I = [q for j in range(vong) for i in range(seg) for q in
             ((j * m + i, j * m + i + 1, (j + 1) * m + i + 1), (j * m + i, (j + 1) * m + i + 1, (j + 1) * m + i))]
        self.them(V, N, I, mau, w)

    def xoay(self, vien, tam, mau, seg=24, goc=None, sz=1.0, w=.6, mau_ham=None):
        """Khối tiện: vien = [(bán kính, cao)]; mau_ham(góc, cao) -> màu riêng từng đỉnh."""
        seg = self.so(seg, max(8, seg // 2))
        R = goc if goc is not None else np.eye(3)
        a = np.linspace(0, 2 * PI, seg + 1)
        V, N, Y, A = [], [], [], []
        for i, (r, y) in enumerate(vien):
            r0, y0 = vien[max(0, i - 1)]
            r1, y1 = vien[min(len(vien) - 1, i + 1)]
            nr, ny = y1 - y0, -(r1 - r0)
            l = math.hypot(nr, ny) or 1
            V.append(np.stack([np.sin(a) * r, np.full(len(a), y), np.cos(a) * r * sz], 1))
            N.append(np.stack([np.sin(a) * nr / l, np.full(len(a), ny / l), np.cos(a) * nr / l / sz], 1))
            Y.append(np.full(len(a), y)); A.append(a)
        V = np.concatenate(V) @ R.T + np.asarray(tam, float)
        N = np.concatenate(N) @ R.T
        m = seg + 1
        I = [q for j in range(len(vien) - 1) for i in range(seg) for q in
             ((j * m + i, j * m + i + 1, (j + 1) * m + i + 1), (j * m + i, (j + 1) * m + i + 1, (j + 1) * m + i))]
        self.them(V, N, I, mau, w)
        if mau_ham:
            c = mau_ham(np.concatenate(A), np.concatenate(Y))
            self.C[-1][:, :3] = c

    def duong(self, ds, n=8):
        """Đường cong mượt qua các điểm."""
        return np.array(T.duong([tuple(p) for p in ds], n if self.gan else max(2, n // 3)), float)

    def cham(self, goc_, U, Vv, cao, sau, mau_nen, mau_noi, mau_go=None, nu=96, nv=48, thung=0.0, cong=None, day=0.0):
        """Ván chạm nổi. cao: mảng độ cao 0..1 (hàng 0 là mép trên); goc_ là góc dưới trái, U, Vv là hai cạnh.
        thung > 0 thì khoét thủng chỗ thấp hơn thung (chạm lộng). cong(u, v) -> độ lồi thêm của cả ván."""
        nu = nu if self.gan else max(6, nu // 3)
        nv = nv if self.gan else max(4, nv // 3)
        g = np.asarray(cao, float)
        sig = (g.shape[0] / nv * .35, g.shape[1] / nu * .35)
        g = ndimage.gaussian_filter(g, sig)
        u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv)
        uu, vv = np.meshgrid(u, v)
        h = ndimage.map_coordinates(g, [(1 - vv) * (g.shape[0] - 1), uu * (g.shape[1] - 1)], order=1)
        U, Vv, o = np.asarray(U, float), np.asarray(Vv, float), np.asarray(goc_, float)
        nn = dv(np.cross(U, Vv))
        lu, lv = np.linalg.norm(U), np.linalg.norm(Vv)
        them = cong(uu, vv) if cong else 0
        z = h * sau + them
        P = o + uu[..., None] * U + vv[..., None] * Vv + z[..., None] * nn
        dzu = np.gradient(z, axis=1) / (lu / (nu - 1))
        dzv = np.gradient(z, axis=0) / (lv / (nv - 1))
        N = dv(nn - dzu[..., None] * dv(U) - dzv[..., None] * dv(Vv)).reshape(-1, 3)
        ids = np.arange(nu * nv).reshape(nv, nu)
        a, b, c, d = ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]
        q = np.stack([a, b, c, d], -1).reshape(-1, 4)
        if thung > 0:
            hh = h.reshape(-1)[q]
            q = q[hh.max(1) > thung]
        I = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
        t = np.clip((h.reshape(-1) - .18) / .45, 0, 1)
        goc_net = np.hypot(np.gradient(h, axis=1), np.gradient(h, axis=0)).reshape(-1)
        cao_nhat = np.clip((h.reshape(-1) - .68) / .22, 0, 1)
        m0, m1 = np.array(mau_nen[:3], float), np.array(mau_noi[:3], float)
        col = m0 + (m1 - m0) * t[:, None]
        if mau_go is not None:
            col = col + (np.array(mau_go[:3], float) - col) * cao_nhat[:, None]
        col *= np.clip(1.06 - goc_net * 1.1, .6, 1.06)[:, None]
        hang = mau_noi[3]
        co = np.unique(I)
        moi = np.full(nu * nv, -1); moi[co] = np.arange(len(co))
        P, N, col, t = P.reshape(-1, 3)[co], N[co], col[co], t[co]
        self.them(P, N, moi[I], (0, 0, 0, 1), .6)
        self.C[-1][:, :3] = np.clip(col, 0, 255)
        self.C[-1][:, 3] = np.where(t > .5, 2 if hang in (2, 4) else hang, mau_nen[3] if mau_nen[3] != 4 else 2)
        if thung > 0 and self.gan:      # lớp sau của chạm lộng, sẫm hơn, cho có bề dày
            self.them(P - nn * (day or sau * .8), -N, moi[I][:, ::-1], (0, 0, 0, 1), .6)
            self.C[-1][:, :3] = np.clip(col * .45, 0, 255)


def giam(v, n, c, t, so):
    """Gộp bớt mặt cho nhẹ máy, còn chừng so tam giác. Pháp tuyến và màu lấy lại từ lưới gốc theo đúng phía mặt,
    nên cạnh gấp vẫn sắc, mặt cong vẫn mịn, chạm nông còn lại bằng màu và pháp tuyến."""
    import fast_simplification as fs
    v, n, c, t = np.asarray(v, float), np.asarray(n, float), np.asarray(c, float), np.asarray(t, np.int64)
    if len(t) <= so:
        return v.astype(np.float32), n.astype(np.float32), c.astype(np.uint8), t
    _, dau, vi = np.unique(np.round(v * 2500).astype(np.int64), axis=0, return_index=True, return_inverse=True)
    vi = vi.reshape(-1)
    P, F = v[dau], vi[t]
    F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 2] != F[:, 0])]
    P32, F32 = P.astype(np.float32), F.astype(np.int32)
    dien = lambda Q, G: np.linalg.norm(np.cross(Q[G[:, 1]] - Q[G[:, 0]], Q[G[:, 2]] - Q[G[:, 0]]), axis=1).sum()
    goc_dt = dien(P, F)
    while True:
        _, _, gop = fs.simplify(P32, F32, target_reduction=max(0.0, 1 - so / len(F)), agg=5, return_collapses=True)
        Q, G, moi = fs.replay_simplification(P32, F32, gop)
        Q, G = np.asarray(Q, float), np.asarray(G, np.int64)
        # tấm mỏng, khối nhỏ bị gộp quá tay thì thủng, co lại: mất hơn một phần tám diện tích là nới trần rồi gộp lại
        if dien(Q, G) >= .87 * goc_dt:
            break
        so = int(so * 1.4)
        if so >= .9 * len(F):
            return v.astype(np.float32), n.astype(np.float32), c.astype(np.uint8), t
    fn = np.cross(Q[G[:, 1]] - Q[G[:, 0]], Q[G[:, 2]] - Q[G[:, 0]])
    dt = np.linalg.norm(fn, axis=1)
    G, fn = G[dt > 1e-10], fn[dt > 1e-10]
    fn /= np.linalg.norm(fn, axis=1, keepdims=True)
    u_cu = np.asarray(moi, np.int64)[vi]                    # đỉnh gốc -> đỉnh mới
    thu = np.argsort(u_cu, kind='stable')
    dau_u = np.searchsorted(u_cu[thu], np.arange(len(Q) + 1))
    goc_u = G.reshape(-1)
    thu_g = np.argsort(goc_u, kind='stable')
    dau_g = np.searchsorted(goc_u[thu_g], np.arange(len(Q) + 1))
    Ng, Cg = np.repeat(fn, 3, axis=0), np.zeros((len(goc_u), 4))
    for u in range(len(Q)):
        goc = thu_g[dau_g[u]:dau_g[u + 1]]
        if not goc.size:
            continue
        cu = thu[dau_u[u]:dau_u[u + 1]]
        if not cu.size:
            cu = np.array([np.argmin(((v - Q[u]) ** 2).sum(1))])
        M = n[cu]
        cos = fn[goc // 3] @ M.T
        chon = (cos > .45).astype(float)
        trong = chon.sum(1) == 0
        chon[trong, cos[trong].argmax(1)] = 1
        Ng[goc] = chon @ M
        w = chon / chon.sum(1, keepdims=True)
        Cg[goc, :3] = w @ c[cu, :3]
        Cg[goc, 3] = c[cu[cos.argmax(1)], 3]
    Ng /= np.linalg.norm(Ng, axis=1, keepdims=True) + 1e-12
    khoa = np.column_stack([goc_u, np.round(Ng * 12).astype(np.int64), np.round(Cg[:, :3] / 12).astype(np.int64), Cg[:, 3].astype(np.int64)])
    _, dau, nguoc = np.unique(khoa, axis=0, return_index=True, return_inverse=True)
    return (Q[goc_u[dau]].astype(np.float32), Ng[dau].astype(np.float32), np.clip(np.rint(Cg[dau]), 0, 255).astype(np.uint8),
            nguoc.reshape(-1, 3).astype(np.int64))


def tach(v, n, c, t, toi_da=60000):
    """Chia lưới lớn thành nhiều mảnh vừa chỉ số 16 bit."""
    if len(v) <= toi_da:
        return [(v, n, c, t)]
    ra, dau = [], 0
    buoc = toi_da // 3
    while dau < len(t):
        tt = t[dau:dau + buoc]
        co, nguoc = np.unique(tt, return_inverse=True)
        ra.append((v[co], n[co], c[co], nguoc.reshape(-1, 3)))
        dau += buoc
    return ra
