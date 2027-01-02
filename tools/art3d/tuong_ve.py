# Đồ nghề nặn tượng hành lang, tiền đường (Hộ pháp, Kim Cương, La Hán, Thập điện): thân xếp lát, phù điêu, lão hoá nước sơn.
# Dựa trên Luoi (tuong_cd.py) và Nan (tuong.py); gói .bin cùng khuôn với chua-tuong.bin.
import math, os, sys
import numpy as np
from scipy import ndimage

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong
from tuong_cd import Luoi, noi, dv

PI = math.pi
GOC = tuong.GOC

# (r, g, b, hạng): 0 mờ, 1 sơn bóng, 2 thếp vàng
SON = (176, 28, 18, 1)          # son đỏ
SON_SAM = (96, 16, 12, 1)
VANG = (236, 164, 58, 2)        # thếp vàng
VANG_SANG = (250, 192, 76, 2)
VANG_CU = (176, 108, 40, 2)
LAM = (46, 112, 104, 1)         # xanh ngọc ở nẹp giáp
XAM = (40, 46, 58, 1)           # xanh chàm sẫm
DEN = (20, 15, 13, 0)
NGA = (222, 210, 182, 1)        # ngà, răng, tròng mắt
NAU = (74, 30, 22, 1)           # nâu cánh gián (lân, sư tử)
NAU_SAM = (44, 18, 14, 1)
DA_DA = (190, 112, 66, 1)       # mặt sơn màu da
DA_DO = (150, 30, 20, 1)        # mặt đỏ
MOI = (140, 20, 16, 1)
TRANG = (214, 206, 192, 0)      # vân mây trắng ở bệ
HONG = (206, 106, 96, 0)


class Khuon(Luoi):
    """Luoi có thêm thân xếp lát, khối bầu, dải, xoắn; màu đặt được theo từng đỉnh."""

    def __init__(self, muc=1.0):
        """muc: độ mịn của lưới; 1 là bản gần, chừng .45 cho bản ở xa."""
        super().__init__(None)
        self.V, self.N, self.C, self.I, self.nv, self.gan = [], [], [], [], 0, True
        self.muc = muc

    def _it(self, n, san, he=1.0):
        return max(san, int(round(n * he * self.muc)))

    def ong(self, diem, r, mau, w=.5, canh=8, muot=5, det=1.0):
        super().ong(diem, r, mau, w, canh=self._it(canh, 3, .68), muot=self._it(muot, 1 if self.muc < .8 else 2, .6), det=det)

    def them(self, v, n, t, mau, w=.5):
        v, n = np.asarray(v, float), dv(n)
        c = np.empty((len(v), 4))
        c[:] = mau
        self.V.append(v)
        self.N.append(n)
        self.C.append(c)
        self.I.append(np.asarray(t, np.int64) + self.nv)
        self.nv += len(v)

    def nhap(self, v, n, c, t, dich=(0, 0, 0), co=1.0, quay=0.0, lat=False):
        """Đưa lưới có sẵn (từ Nan) vào, phóng co, quay quanh trục đứng rồi dời."""
        v, n = np.array(v, float), np.array(n, float)
        co = np.array((co, co, co) if np.isscalar(co) else co, float)
        v *= co
        n /= co
        a, b = math.cos(quay), math.sin(quay)
        R = np.array(((a, 0, b), (0, 1, 0), (-b, 0, a)))
        v, n = v @ R.T, n @ R.T
        self.V.append(v + np.array(dich, float))
        self.N.append(dv(n))
        self.C.append(np.array(c, float))
        self.I.append(np.asarray(t, np.int64) + self.nv)
        self.nv += len(v)

    def gon(self, ti_le=.5, bo_nho=0.0, tu=80, nguyen=()):
        """Giảm ti_le số mặt từng mảnh một màu; mảnh nhỏ hơn bo_nho thì bỏ (bản xa)."""
        import fast_simplification
        from scipy.spatial import cKDTree
        cu, moi, giu = 0, 0, []
        for i in range(len(self.V)):
            v, n, c, t = self.V[i], self.N[i], self.C[i], self.I[i] - cu
            cu += len(v)
            if bo_nho and np.linalg.norm(np.ptp(v, axis=0)) < bo_nho:
                continue
            if i not in nguyen and len(t) >= tu and np.ptp(c, axis=0).max() <= .5:
                q, tr = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), ti_le, agg=3)
                if len(tr) >= 4:
                    j = cKDTree(v).query(q)[1]
                    v, n, c, t = q.astype(float), n[j], c[j], tr.astype(np.int64)
            giu.append((v, n, c, t + moi))
            moi += len(v)
        self.V, self.N, self.C, self.I = [list(x) for x in zip(*giu)]
        self.nv = moi

    def gon_xa(self, bo=.09, thay=.28, ti_le=.5, loang=False, nguyen=()):
        # nguyen: số thứ tự các mảnh đã đủ thưa, giữ y nguyên (gọt thêm là thủng lỗ)
        # loang=True: giảm cả mảnh sơn loang nhiều sắc (da mặt), mỗi đỉnh lấy màu đỉnh gốc gần nhất
        """Bản xa thật nhẹ: mảnh bé hơn `bo` thì bỏ; bé hơn `thay` thì thay bằng khối tám mặt cùng màu
        (đốm thếp, lọn xoắn nhìn xa vẫn còn); mảnh lớn thì giảm ti_le số mặt."""
        import fast_simplification
        from scipy.spatial import cKDTree
        cu, moi, giu = 0, 0, []
        tam_mat = np.array(((0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)))
        for i in range(len(self.V)):
            v, n, c, t = self.V[i], self.N[i], self.C[i], self.I[i] - cu
            cu += len(v)
            co = float(np.linalg.norm(np.ptp(v, axis=0)))
            if i in nguyen:
                pass
            elif co < bo or not len(t):
                continue
            elif co < thay:
                if len(v) > 6:
                    giua = v.mean(0)
                    truc = np.linalg.svd(v - giua, full_matrices=False)[2]
                    if np.linalg.det(truc) < 0:
                        truc[2] = -truc[2]
                    nua = np.maximum(np.percentile(np.abs((v - giua) @ truc.T), 95, axis=0), .012)
                    q = np.array([giua + sg * truc[k] * nua[k] for k in range(3) for sg in (1, -1)])
                    huong = dv(q - giua)
                    tr = tam_mat.copy()
                    v, n, c, t = q, huong, np.tile(c.mean(0), (6, 1)), tr
                    c[:, 3] = np.round(c[:, 3])
            elif len(t) >= 24 and (np.ptp(c, axis=0).max() <= .5 or (loang and len(v) > 2000)):
                q, tr = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), ti_le, agg=3)
                if len(tr) >= 4:
                    j = cKDTree(v).query(q)[1]
                    v, n, c, t = q.astype(float), n[j], c[j], tr.astype(np.int64)
            giu.append((v, n, c, t + moi))
            moi += len(v)
        self.V, self.N, self.C, self.I = [list(x) for x in zip(*giu)]
        self.nv = moi

    def xong(self):
        return (np.concatenate(self.V).astype(np.float32), np.concatenate(self.N).astype(np.float32),
                np.concatenate(self.C).astype(np.float32), np.concatenate(self.I))

    # ---------- lưới theo tham số ----------
    def mat(self, P, mau, khep_u=False, ra=None, w=.5):
        """P: (nv, nu, 3). mau: bộ bốn hoặc mảng (nv*nu, 4). ra: hàm cho biết phía ngoài (mảng P phẳng -> véc tơ)."""
        nv_, nu = P.shape[:2]
        if khep_u:
            du = np.roll(P, -1, 1) - np.roll(P, 1, 1)
        else:
            du = np.gradient(P, axis=1)
        dv_ = np.gradient(P, axis=0)
        n = dv(np.cross(du, dv_))
        if ra is not None:
            r = ra(P)
            if (n * r).sum() < 0:
                n = -n
        if self.muc < .8 and np.ndim(mau) == 1:                      # bản xa: bỏ bớt hàng, cột
            hang = np.unique(np.linspace(0, nv_ - 1, max(min(nv_, 4), int(nv_ * self.muc))).astype(int))   # dưới 4 hàng là khối bầu dục xẹp mất
            cot = np.unique(np.linspace(0, nu - 1, max(4 if khep_u else 3, int(nu * self.muc))).astype(int))
            if khep_u:
                cot = np.unique((np.arange(max(5, int(nu * self.muc))) * nu / max(5, int(nu * self.muc))).astype(int))
            P, n = P[hang][:, cot], n[hang][:, cot]
            nv_, nu = P.shape[:2]
        idx = np.arange(nv_ * nu).reshape(nv_, nu)
        u1 = np.roll(idx, -1, 1) if khep_u else idx[:, 1:]
        u0 = idx if khep_u else idx[:, :-1]
        a, b, c_, d = u0[:-1].ravel(), u1[:-1].ravel(), u1[1:].ravel(), u0[1:].ravel()
        t = np.concatenate([np.stack([a, b, c_], 1), np.stack([a, c_, d], 1)])
        self.them(P.reshape(-1, 3), n.reshape(-1, 3), t, mau, w)

    def than(self, lat, mau, nu=72, nv=48, noi_=None, cung=(-PI, PI), ham_mau=None, bit=(True, True)):
        """Thân xếp lát: lat = [(cx, y, cz, rx, rz, vuông)], vuông 2 là bầu dục, 4 là hộp bo.
        noi_(goc, t) trả độ lồi thêm; ham_mau(goc, t, P) trả mảng màu (.., 4). goc 0 là mặt trước."""
        nu, nv = self._it(nu, 10, .8), self._it(nv, 3, .8)
        L = np.array(lat, float)
        x = np.linspace(0, 1, len(L))
        m = np.array(tuong.duong([tuple(r) for r in L], 24), float)
        xm = np.linspace(0, 1, len(m))
        t = np.linspace(0, 1, nv)
        R = np.stack([np.interp(t, xm, m[:, i]) for i in range(6)], 1)
        khep = cung[1] - cung[0] >= 2 * PI - 1e-3
        g = np.linspace(cung[0], cung[1], nu, endpoint=not khep)
        G, Tt = np.meshgrid(g, t)
        e = 2 / R[:, 5][:, None]
        s, c = np.sin(G), np.cos(G)
        X = np.sign(s) * np.abs(s) ** e * R[:, 3][:, None]
        Z = np.sign(c) * np.abs(c) ** e * R[:, 4][:, None]
        P = np.stack([R[:, 0][:, None] + X, np.broadcast_to(R[:, 1][:, None], X.shape), R[:, 2][:, None] + Z], 2)
        tam = np.stack([np.broadcast_to(R[:, 0][:, None], X.shape), P[:, :, 1], np.broadcast_to(R[:, 2][:, None], X.shape)], 2)
        huong = dv(P - tam)
        if noi_ is not None:
            P = P + huong * noi_(G, Tt)[:, :, None]
        col = mau if ham_mau is None else np.asarray(ham_mau(G, Tt, P), float).reshape(-1, 4)
        self.mat(P, col, khep_u=khep, ra=lambda q: q - tam)
        if khep:
            for hang, ok, huong_y in ((0, bit[0], -1), (nv - 1, bit[1], 1)):
                if not ok:
                    continue
                vong = P[hang]
                mid = vong.mean(0) + np.array((0, huong_y * .01, 0))
                V = np.vstack([vong, mid])
                n = np.tile((0, huong_y, 0), (len(V), 1))
                tr = [(i, (i + 1) % nu, nu) for i in range(nu)]
                col1 = col if ham_mau is None else col.reshape(nv, nu, 4)[hang]
                col1 = col1 if ham_mau is None else np.vstack([col1, col1[0]])
                self.them(V, n, tr, col1)

    def ep(self, tam, r, mau, nu=24, nv=16, noi_=None, ham_mau=None, quay=0.0, nghieng=0.0, lan=0.0):
        """Khối bầu dục, noi_(huong) trả độ lồi; quay quanh trục đứng, nghiêng quanh trục x, lan quanh trục z."""
        nu, nv = self._it(nu, 6, .68), self._it(nv, 4, .68)
        g = np.linspace(-PI, PI, nu, endpoint=False)
        f = np.linspace(-PI / 2 + 1e-3, PI / 2 - 1e-3, nv)
        G, F = np.meshgrid(g, f)
        D = np.stack([np.sin(G) * np.cos(F), np.sin(F), np.cos(G) * np.cos(F)], 2)
        r = np.array((r, r, r) if np.isscalar(r) else r, float)
        P = D * r
        if noi_ is not None:
            P = P + D * noi_(D)[:, :, None]
        col = mau if ham_mau is None else np.asarray(ham_mau(D), float).reshape(-1, 4)
        P = P @ xoay(quay, nghieng, lan).T + np.array(tam, float)
        self.mat(P, col, khep_u=True, ra=lambda q: q - np.array(tam, float))

    def ong_mau(self, diem, r, mau, canh=10, muot=8, det=1.0):
        self.ong(diem, r, mau, canh=canh, muot=muot, det=det)

    def dai_lua(self, diem, rong, mau, huong=(0, 0, 1), vien=VANG, day=.012, nv=40, song=0.0, ham_mau=None, nu=7, r_vien=.006):
        """Dải vải theo đường cong, bề rộng nằm ngang so với hướng nhìn; có viền hai mép."""
        f = noi(diem)
        t = np.linspace(0, 1, nv)
        P = np.array([f(a) for a in t])
        D = dv(np.gradient(P, axis=0))
        ngang = dv(np.cross(D, np.array(huong, float)))
        rr = np.interp(t, np.linspace(0, 1, len(rong) if np.ndim(rong) else 2), rong if np.ndim(rong) else (rong, rong))
        u = np.linspace(-1, 1, nu)
        h = dv(np.cross(ngang, D))
        if (h @ np.array(huong, float)).sum() < 0:
            h = -h
        q = P[:, None, :] + ngang[:, None, :] * (u[None, :, None] * rr[:, None, None] / 2) + h[:, None, :] * (song * np.sin(t * 19)[:, None] * np.ones(nu)[None, :])[:, :, None]
        q = q + h[:, None, :] * (np.cos(u * PI / 2) * day * .8)[None, :, None]
        col = mau if ham_mau is None else np.asarray(ham_mau(*np.meshgrid(u, t)), float).reshape(-1, 4)
        self.mat(q, col, ra=lambda p_: np.broadcast_to(h[:, None, :], p_.shape))
        self.mat(q - h[:, None, :] * day * .6, mau, ra=lambda p_: np.broadcast_to(-h[:, None, :], p_.shape))
        if vien:
            for j in (0, nu - 1):
                self.ong([tuple(p) for p in q[::2, j]] + [tuple(q[-1, j])], r_vien, vien, canh=5, muot=2)

    def xoan(self, tam, n, len_, r, day, mau, chieu=1, vong_=1.6, nhon=.35, so=22, canh=6, muot=2):
        """Xoắn ốc chạm nổi (cụm mây, lọn bờm) trên mặt có pháp tuyến n; len_ là hướng đuôi."""
        tam, n = np.array(tam, float), dv(n)
        u = dv(np.array(len_, float) - n * (np.array(len_, float) @ n))
        b = np.cross(n, u)
        a = np.linspace(0, vong_ * 2 * PI, so)
        q = r * (1 - a / a[-1] * .82)
        P = tam + (u * np.cos(a)[:, None] + b * (np.sin(a) * chieu)[:, None]) * q[:, None] + n * (day * .6 * a / a[-1])[:, None]
        duoi = tam + u * r * 1.05 - b * chieu * r * .9
        P = np.vstack([duoi, P])
        self.ong([tuple(p) for p in P], np.interp(np.linspace(0, 1, len(P)), (0, .25, 1), (day * nhon, day, day * .55)), mau, canh=canh, muot=muot)


def xoay(quay=0.0, nghieng=0.0, lan=0.0):
    a, b = math.cos(quay), math.sin(quay)
    c, d = math.cos(nghieng), math.sin(nghieng)
    e, f = math.cos(lan), math.sin(lan)
    Ry = np.array(((a, 0, b), (0, 1, 0), (-b, 0, a)))
    Rx = np.array(((1, 0, 0), (0, c, -d), (0, d, c)))
    Rz = np.array(((e, -f, 0), (f, e, 0), (0, 0, 1)))
    return Ry @ Rx @ Rz


def tron(mau_nen, n):
    c = np.empty((n, 4))
    c[:] = mau_nen
    return c


def pha(mat_na, mau1, mau2):
    """Chọn màu theo mặt nạ."""
    return np.where(np.asarray(mat_na).reshape(-1, 1), np.array(mau1, float), np.array(mau2, float))


def vay_ca(x, y, co):
    """Vảy giáp: trả (độ lồi 0..1, mặt nạ viền)."""
    hang = np.floor(y / (co * .62))
    fx = (x / co + .5 * np.mod(hang, 2)) % 1 - .5
    fy = (y / (co * .62)) % 1
    d = np.sqrt((fx * 1.9) ** 2 + ((1 - fy) * .95) ** 2)
    return np.clip(1.15 - d, 0, 1), d > .92


# ---------- Lão hoá: khe sẫm, gờ lộ vàng, loang nhẹ ----------
def lao_hoa(v, n, c, t, manh=1.0, o_luoi=.014):
    v, n = v.astype(float), n.astype(float)
    # che khuất: rải điểm trên mặt vào lưới khối rồi làm nhoè
    A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    dt = np.linalg.norm(np.cross(B - A, C - A), axis=1) / 2
    so = np.clip((dt / (o_luoi ** 2) * 2.2).astype(int) + 1, 1, 400)
    rng = np.random.default_rng(7)
    k = np.repeat(np.arange(len(t)), so)
    r1, r2 = np.sqrt(rng.random(len(k))), rng.random(len(k))
    P = A[k] * (1 - r1)[:, None] + B[k] * (r1 * (1 - r2))[:, None] + C[k] * (r1 * r2)[:, None]
    lo = v.min(0) - .12
    kich = np.ceil((v.max(0) + .12 - lo) / o_luoi).astype(int) + 1
    G = np.zeros(kich, np.float32)
    ij = ((P - lo) / o_luoi).astype(int)
    G[ij[:, 0], ij[:, 1], ij[:, 2]] = 1

    def lay(g, q):
        return ndimage.map_coordinates(g, ((q - lo) / o_luoi - .5).T, order=1, mode='nearest')

    che = 0
    for sigma, xa, w in ((1.0, .024, .45), (2.6, .06, .55)):
        g = ndimage.gaussian_filter(G, sigma)
        d = lay(g, v + n * xa)
        nen = np.percentile(d, 30)
        che = che + w * np.clip((d - nen) / (.34 if sigma < 2 else .2), 0, 1)
    che = np.clip(che * manh, 0, 1)
    # độ lồi theo cạnh: gờ dương, khe âm
    e = np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]])
    d = v[e[:, 1]] - v[e[:, 0]]
    l2 = (d * d).sum(1) + 1e-6
    k_ = ((n[e[:, 1]] - n[e[:, 0]]) * d).sum(1) / l2
    loi = np.zeros(len(v)); dem = np.zeros(len(v))
    for i in (0, 1):
        np.add.at(loi, e[:, i], np.clip(k_, -120, 120))
        np.add.at(dem, e[:, i], 1)
    loi /= np.maximum(dem, 1)
    lg = tuong.loang(v.astype(np.float32))
    out = c.copy()
    vang = c[:, 3] == 2
    go = np.clip((loi - 6) / 45, 0, 1)
    khe = np.clip(-(loi + 4) / 40, 0, 1)
    # thếp vàng: khe lộ sơn then, gờ còn sáng, loang
    wv = np.clip(1 - che * .95 - khe * .65 + go * .22 + .27 * lg - .08, 0, 1)[:, None]
    mau_v = np.array((70, 30, 16.0)) + (c[:, :3] - np.array((70, 30, 16.0))) * wv ** 1.1
    mau_k = c[:, :3] * np.clip(1 - che * .6 - khe * .22 + go * .16 + .07 * lg, .3, 1.15)[:, None]
    out[:, :3] = np.where(vang[:, None], mau_v, mau_k)
    out[:, :3] = np.clip(out[:, :3], 0, 255)
    return v.astype(np.float32), n.astype(np.float32), out.astype(np.float32), t


def thua(v, n, c, t, so_mat):
    """Giảm số mặt cho bản ở xa; màu, pháp tuyến lấy theo đỉnh gốc gần nhất."""
    import fast_simplification
    from scipy.spatial import cKDTree
    if len(t) <= so_mat:
        return v, n, c, t
    q, tr = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1 - so_mat / len(t), agg=5)
    i = cKDTree(v).query(q)[1]
    return q.astype(np.float32), n[i], c[i], tr.astype(np.int64)


def goi(cac, ten_tep):
    """cac = [(tên, lưới gần, lưới xa)], lưới = (v, n, c, t); ghi art/3d/<ten_tep>.bin và <ten_tep>-nhe.bin."""
    gan, xa = [], []
    for ten, manh_gan, manh_xa in cac:
        for ds, manh, khuc_ten in ((gan, manh_gan, 'gan'), (xa, manh_xa, 'xa')):
            v, n, c, t = manh
            c = np.clip(c, 0, 255).astype(np.uint8)
            ds.append((ten, [(khuc_ten, *khuc) for khuc in chia(v, n, c, t)]))
    tuong.goi(gan, os.path.join(GOC, 'art', '3d', ten_tep + '.bin'))
    tuong.goi(xa, os.path.join(GOC, 'art', '3d', ten_tep + '-nhe.bin'))


def chia(v, n, c, t, toi_da=64000):
    """Chia lưới lớn thành khúc mà chỉ số đỉnh vừa 16 bit."""
    ra, i0 = [], 0
    while i0 < len(t):
        lay = min(len(t) - i0, toi_da)
        while True:
            u, inv = np.unique(t[i0:i0 + lay], return_inverse=True)
            if len(u) <= toi_da:
                break
            lay = int(lay * .85)
        ra.append((v[u], n[u], c[u], inv.reshape(-1, 3).astype(np.int64)))
        i0 += lay
    return ra
