# Tượng và đồ thờ chùa Keo: nặn bằng trường khoảng cách (numpy + scikit-image), gói cùng khuôn với duxuan.bin.
#   python tuong.py [tên ...]          dựng và gói art/3d/chua-tuong.bin, chua-ban-ben.bin và bản thưa -nhe.bin (chạy được mọi lúc, không cần Blender)
# Tài liệu đối chiếu: docs của ảnh chùa Keo (Giác Ngộ, 03/2025) và sơ đồ di vật trên chuakeo.com.vn.
# Toạ độ: y hướng lên, tượng nhìn về +z, đơn vị bằng nửa chiều cao pho Tam Thế ngồi.
import gzip, json, math, os, sys
import numpy as np
from skimage import measure
import fast_simplification
from scipy import ndimage

GOC = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
PI = math.pi

# Màu: (r, g, b, hạng) với hạng 0 mờ, 1 sơn bóng, 2 thếp vàng, 3 tự sáng (xem xuan-chua.js)
DA = (205, 118, 38, 2)      # mặt, tay thếp vàng đã xuống nước, ngả đỏ đồng như ảnh
AO = (156, 78, 28, 2)      # áo sơn son thếp vàng, ngả nâu đỏ
VIEN = (232, 172, 66, 2)
TRONG = (238, 182, 58, 2)    # lòng áo thếp vàng sáng, đồ trang sức
TOC = (172, 124, 54, 2)
MAT = (66, 28, 10, 0)
MOI = (170, 84, 36, 2)
NGOC = (196, 40, 22, 1)
SEN = (134, 32, 24, 1)      # cánh sen sơn son
SEN2 = (88, 20, 15, 1)
KIM = (226, 150, 54)     # ánh vàng lộ ra ở gờ nổi


class Nan:
    """Một khối: trường khoảng cách trên lưới, kèm nhãn màu của khối gần nhất."""

    def __init__(self, lo, hi, v):
        self.v = v
        self.lo = np.array(lo, float)
        n = np.ceil((np.array(hi) - self.lo) / v).astype(int) + 1
        self.X = [self.lo[a] + np.arange(n[a]) * v for a in range(3)]
        self.f = np.full(n, 1.0, np.float32)
        self.gan = np.full(n, 1.0, np.float32)
        self.nhan = np.zeros(n, np.int16)
        self.bang = [AO]

    def _vung(self, lo, hi):
        s = []
        for a in range(3):
            i = max(0, int((lo[a] - self.lo[a]) / self.v) - 1)
            j = min(len(self.X[a]), int((hi[a] - self.lo[a]) / self.v) + 3)
            if j <= i:
                return None
            s.append(slice(i, j))
        x, y, z = np.meshgrid(self.X[0][s[0]], self.X[1][s[1]], self.X[2][s[2]], indexing='ij', sparse=True)
        return tuple(s), x, y, z

    def _mau(self, m):
        if m not in self.bang:
            self.bang.append(m)
        return self.bang.index(m)

    def them(self, lo, hi, ham, mau, k=.02):
        """Cộng khối (hợp mềm bán kính k)."""
        le = max(k, .02) + self.v * 2
        r = self._vung(np.array(lo) - le, np.array(hi) + le)
        if r is None:
            return
        s, x, y, z = r
        d = ham(x, y, z).astype(np.float32)
        a = self.f[s]
        if k > 0:
            h = np.maximum(k - np.abs(a - d), 0) / k
            self.f[s] = np.minimum(a, d) - h * h * k * .25
        else:
            self.f[s] = np.minimum(a, d)
        gan = d < self.gan[s]
        self.nhan[s] = np.where(gan, self._mau(mau), self.nhan[s])
        self.gan[s] = np.minimum(self.gan[s], d)

    def son(self, lo, hi, ham, mau):
        """Chỉ đổi màu phần mặt nằm trong khối, không đổi hình."""
        r = self._vung(lo, hi)
        s, x, y, z = r
        self.nhan[s] = np.where(ham(x, y, z) < 0, self._mau(mau), self.nhan[s])

    def khoet(self, lo, hi, ham, k=.01):
        r = self._vung(np.array(lo) - k, np.array(hi) + k)
        s, x, y, z = r
        d = -ham(x, y, z).astype(np.float32)
        a = self.f[s]
        h = np.maximum(k - np.abs(a - d), 0) / k
        self.f[s] = np.maximum(a, d) + h * h * k * .25

    def truoc(self, x, y, lech=0.0):
        """z của mặt trước khối hiện có tại (x, y), để đắp chi tiết đúng lên mặt."""
        i = int(round((x - self.lo[0]) / self.v))
        j = int(round((y - self.lo[1]) / self.v))
        cot = self.f[i, j]
        trong = np.nonzero(cot < 0)[0]
        if not len(trong):
            return None
        k = trong[-1]
        z = self.X[2][k]
        if k + 1 < len(cot):
            z += self.v * cot[k] / (cot[k] - cot[k + 1])
        return float(z) + lech

    def dan(self, ds, lech=0.0, n=8):
        """Đường [(x, y), ...] dán lên mặt trước."""
        P = duong([(x, y, 0) for x, y in ds], n)
        out = []
        for x, y, _ in P:
            z = self.truoc(x, y, lech)
            if z is not None:
                out.append((x, y, z))
        return out

    def _doan(self, diem):
        P = np.array(diem, float)
        for i in range(len(P) - 1):
            a, ab = P[i], P[i + 1] - P[i]
            yield a, ab, max(float(ab @ ab), 1e-9)

    def _cach(self, diem, le):
        """Khoảng cách tới đường gấp khúc, trên vùng quanh đường; trả (lát, khoảng cách)."""
        P = np.array(diem, float)
        r = self._vung(P.min(0) - le, P.max(0) + le)
        if r is None:
            return None
        s, x, y, z = r
        d = None
        for a, ab, l2 in self._doan(diem):
            X, Y, Z = x - a[0], y - a[1], z - a[2]
            t = np.clip((X * ab[0] + Y * ab[1] + Z * ab[2]) / l2, 0, 1)
            e = np.sqrt((X - t * ab[0]) ** 2 + (Y - t * ab[1]) ** 2 + (Z - t * ab[2]) ** 2)
            d = e if d is None else np.minimum(d, e)
        return s, d.astype(np.float32)

    def nep(self, diem, rong, sau):
        """Đắp (sau<0) hoặc khắc (sau>0) một đường trên mặt, biên mềm nên không bao giờ thủng."""
        if len(diem) < 2:
            return
        r = self._cach(diem, rong * 2.5)
        if r:
            s, d = r
            self.f[s] += sau * np.exp(-(d / rong) ** 2)

    def dai(self, diem, rong, sau):
        """Dải phẳng nổi (nẹp áo, thắt lưng)."""
        r = self._cach(diem, rong * 2)
        if r:
            s, d = r
            u = np.clip((rong * 1.15 - d) / (rong * .4), 0, 1)
            self.f[s] += sau * u * u * (3 - 2 * u)

    def lom(self, ham, sau, mem):
        s = (slice(None),) * 3
        x, y, z = np.meshgrid(*self.X, indexing='ij', sparse=True)
        u = np.clip(-ham(x, y, z) / mem, 0, 1)
        self.f[s] += (sau * u * u * (3 - 2 * u) * (z > 0)).astype(np.float32)

    def to_vung(self, ham, mau):
        x, y, z = np.meshgrid(*self.X, indexing='ij', sparse=True)
        self.nhan = np.where((ham(x, y, z) < 0) & (z > 0), self._mau(mau), self.nhan).astype(self.nhan.dtype)

    def son_ong(self, diem, r, mau):
        """Chỉ tô màu phần mặt cách đường không quá r."""
        if len(diem) < 2:
            return
        q = self._cach(diem, r + self.v * 2)
        if q:
            s, d = q
            self.nhan[s] = np.where(d < r, self._mau(mau), self.nhan[s])

    # ---------- các khối cơ bản ----------
    def cau(self, c, r, mau, k=.02, quay=0.0, nghieng=0.0, cat=False, son=False):
        """Bầu dục tâm c bán kính r=(x,y,z); quay quanh trục đứng, rồi nghiêng quanh trục ngang."""
        cx, cy, cz = c
        rx, ry, rz = (r, r, r) if np.isscalar(r) else r
        co, si, cn, sn = math.cos(quay), math.sin(quay), math.cos(nghieng), math.sin(nghieng)

        def ham(x, y, z):
            X, Y, Z = x - cx, y - cy, z - cz
            X, Z = co * X - si * Z, si * X + co * Z
            Y, Z = cn * Y + sn * Z, -sn * Y + cn * Z
            k0 = np.sqrt((X / rx) ** 2 + (Y / ry) ** 2 + (Z / rz) ** 2)
            k1 = np.sqrt((X / rx ** 2) ** 2 + (Y / ry ** 2) ** 2 + (Z / rz ** 2) ** 2)
            return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -min(rx, ry, rz))

        m = max(rx, ry, rz)
        lo, hi = (cx - m, cy - m, cz - m), (cx + m, cy + m, cz + m)
        if son:
            self.son(lo, hi, ham, mau)
        elif cat:
            self.khoet(lo, hi, ham, k)
        else:
            self.them(lo, hi, ham, mau, k)

    def ong(self, diem, r, mau, k=.012, cat=False, son=False, det=1.0):
        """Ống qua các điểm, bán kính r (số hoặc danh sách theo từng điểm); det<1 là dẹt theo z."""
        P = np.array(diem, float)
        R = np.full(len(P), r, float) if np.isscalar(r) else np.array(r, float)
        for i in range(len(P) - 1):
            a, b, ra, rb = P[i], P[i + 1], R[i], R[i + 1]
            ab = (b - a) * np.array([1, 1, 1 / det])
            l2 = max(float(ab @ ab), 1e-9)

            def ham(x, y, z, a=a, ab=ab, l2=l2, ra=ra, rb=rb):
                X, Y, Z = x - a[0], y - a[1], (z - a[2]) / det
                t = np.clip((X * ab[0] + Y * ab[1] + Z * ab[2]) / l2, 0, 1)
                return (np.sqrt((X - t * ab[0]) ** 2 + (Y - t * ab[1]) ** 2 + (Z - t * ab[2]) ** 2) - (ra + (rb - ra) * t)) * min(det, 1.0)

            m = max(ra, rb)
            lo, hi = np.minimum(a, b) - m, np.maximum(a, b) + m
            if son:
                self.son(lo, hi, ham, mau)
            elif cat:
                self.khoet(lo, hi, ham, k)
            else:
                self.them(lo, hi, ham, mau, k)

    def luoi(self, so_mat):
        """Dựng lưới mặt, giảm còn chừng so_mat tam giác; pháp tuyến lấy từ trường nên vẫn mịn."""
        if getattr(self, 'min_', 0):
            self.f = ndimage.gaussian_filter(self.f, self.min_).astype(np.float32)
        if so_mat < 8000 and getattr(self, 'min_xa', 0):          # bản máy yếu: làm mịn thêm cho lưới thưa khỏi lốm đốm
            self.f = ndimage.gaussian_filter(self.f, self.min_xa).astype(np.float32)
        nhan, so = ndimage.label(self.f < 0)                    # bỏ mảnh vụn rời do khoét rãnh
        if so > 1:
            co = ndimage.sum(np.ones_like(self.f), nhan, range(1, so + 1))
            vun = np.isin(nhan, 1 + np.nonzero(co < co.max() * .002)[0])
            self.f[vun] = self.v
        v, t, _, _ = measure.marching_cubes(self.f, 0.0, spacing=(self.v,) * 3)
        v = v.astype(np.float32)
        t = t.astype(np.int64)
        if len(t) > so_mat:
            v, t = fast_simplification.simplify(v, t.astype(np.int32), 1 - so_mat / len(t), agg=getattr(self, 'agg', 3 if so_mat > 10000 else 7))
        grad = np.gradient(self.f, self.v)
        ij = v / self.v

        def lay(g):
            i0 = np.clip(np.floor(ij).astype(int), 0, np.array(g.shape) - 2)
            u = ij - i0
            out = 0
            for dx in (0, 1):
                for dy in (0, 1):
                    for dz in (0, 1):
                        w = (u[:, 0] if dx else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                        out = out + w * g[i0[:, 0] + dx, i0[:, 1] + dy, i0[:, 2] + dz]
            return out

        n = np.stack([lay(g) for g in grad], 1)
        n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
        idx = np.clip(np.round(ij).astype(int), 0, np.array(self.f.shape) - 1)
        c = np.array(self.bang, np.uint8)[self.nhan[idx[:, 0], idx[:, 1], idx[:, 2]]]
        t = np.array(t, np.int64)
        for cu, moi in getattr(self, 'thay', {}).items():
            c[(c == np.array(cu, c.dtype)).all(axis=1)] = moi
        if getattr(self, 'nuong', False):
            c = self._nuong(v, n, c)
        # mặt quay ra ngoài theo pháp tuyến
        q = v[t]
        fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        nguoc = (fn * n[t].sum(1)).sum(1) < 0
        t[nguoc] = t[nguoc][:, ::-1]
        return v + self.lo.astype(np.float32), n.astype(np.float32), c, t


def _noi(f, lo, v, p):
    ij = (p - lo) / v
    i0 = np.clip(np.floor(ij).astype(int), 0, np.array(f.shape) - 2)
    u = np.clip(ij - i0, 0, 1)
    out = 0
    for dx_ in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (u[:, 0] if dx_ else 1 - u[:, 0]) * (u[:, 1] if dy else 1 - u[:, 1]) * (u[:, 2] if dz else 1 - u[:, 2])
                out = out + w * f[i0[:, 0] + dx_, i0[:, 1] + dy, i0[:, 2] + dz]
    return out


SON_THEN = np.array((58, 20, 11), float)     # sơn then nâu sẫm lộ ra ở chỗ thếp đã mòn và trong khe
VANG_MON = np.array((218, 134, 42), float)   # vàng còn sáng ở chỗ nhô
NEN_VANG = {MOI: .66, DA: .86, AO: .36, VIEN: .70, TRONG: .80, TOC: .40}  # mỗi phần còn giữ bao nhiêu vàng


def loang(p):
    """Loang lổ nhẹ và cố định theo vị trí, để nước sơn không đều một màu."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    return (.5 * np.sin(13 * x + 5 * z + 1.7) * np.sin(11 * y - 4 * x + .6) + .3 * np.sin(31 * x + 2) * np.sin(29 * y + 1) * np.sin(23 * z + 4)
            + .2 * np.sin(71 * x - 19 * y) * np.sin(67 * y + 13 * z))


def _nuong(self, v, n, c):
    """Nướng sơn then thếp vàng mòn vào màu đỉnh (v tính theo gốc lưới)."""
    p = v + self.lo.astype(np.float32)
    f0 = _noi(self.f, self.lo, self.v, p)
    che = 0
    for h, w in ((.014, .38), (.032, .34), (.075, .28)):
        che = che + w * np.clip((h - (_noi(self.f, self.lo, self.v, p + n * h) - f0)) / h, 0, 1)

    def cong_(d):
        lap = -6 * f0
        for a in range(3):
            for s in (-d, d):
                q = p.copy()
                q[:, a] += s
                lap = lap + _noi(self.f, self.lo, self.v, q)
        return lap / (d * d)

    nho, to = cong_(.011), cong_(.036)        # gờ nhỏ (mũi, mép nếp) và chỗ nhô lớn (gò má, đầu gối)
    go = np.clip((nho - 34) / 130, 0, 1) * .42 + np.clip((to - 8) / 26, 0, 1) * .34
    khe = np.clip(-nho / 60, 0, 1) + np.clip(-to / 30, 0, 1) * .5
    lg = loang(p)
    lg2 = loang(p * .43 + 3.1)          # mảng thếp mòn to, cho nước sơn không phẳng một màu như nhựa
    nen = np.full(len(v), .4)
    for mau, k in NEN_VANG.items():
        nen[(c == np.array(mau, c.dtype)).all(axis=1)] = k
    if getattr(self, 'nen_ao', None) is not None:                      # pho thếp còn mới: áo giữ nhiều vàng hơn
        nen[(c == np.array(AO, c.dtype)).all(axis=1)] = self.nen_ao
    kim = getattr(self, 'kim', 1.0)
    ao_ = getattr(self, 'che_ao', 1.0)   # độ sẫm khe nếp trên áo
    mat_ = (c == np.array(DA, c.dtype)).all(axis=1) | (c == np.array(MOI, c.dtype)).all(axis=1) | (c == np.array(TOC, c.dtype)).all(axis=1)   # da mặt, tay còn thếp dày hơn và không để khe hốc mắt sẫm thành vẻ cau
    w = np.clip(nen + go * (.4 + kim * .6) + .14 * np.clip(n[:, 1], -.4, 1) + np.where(mat_, getattr(self, 'loang_mat', .14), .24) * lg + np.where(mat_, .07, .16) * lg2 - .05 - khe * np.where(mat_, .16, .4 * ao_) - che * np.where(mat_, .34, .65 * ao_), 0, 1)
    out = c.astype(float)
    son = c[:, 3] == 2
    mau = SON_THEN + (VANG_MON - SON_THEN) * (w[:, None] ** 1.25)
    out[son, :3] = mau[son]
    toi = np.clip(1 - che * np.where(mat_, getattr(self, 'che_mat', .3), .7 * ao_) - khe * np.where(mat_, .06, .22 * ao_) + .06 * lg, .34, 1.06) * np.clip(.9 + .16 * n[:, 1], np.where(mat_, .86, .7), 1.06)
    out[:, :3] *= toi[:, None]
    return np.clip(out, 0, 255).astype(np.uint8)


Nan._nuong = _nuong


def cong(a, b, t):
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def duong(ds, n=14):
    """Đường cong mượt (Catmull-Rom) qua các điểm."""
    P = [ds[0]] + list(ds) + [ds[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        for s in range(n):
            t = s / n
            out.append(tuple(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    out.append(tuple(ds[-1]))
    return out


def dx(s, ds):
    return [(s * x, y, z) for x, y, z in ds]


def dx2(s, ds):
    return [(s * x, y) for x, y in ds]


# ---------- Đầu tượng Phật (Tam Thế): mặt thuôn đầy đặn, mắt khép nhìn xuống, mũi cao thẳng, môi khép, tai dài liền khối ----------
# Tỉ lệ đo trên ảnh chính diện hai vị Tam Thế: cao 2.0, đầu (cằm tới đỉnh tóc) .70, mặt rộng .42.
def mu_thien(N):
    """Mũ thiên quan: vành mũ, hàng lá đề dựng quanh đầu (Bồ Tát, Thập điện, Hộ pháp)."""
    vanh = [(math.sin(a) * .222, 1.70 + .012 * math.cos(a), math.cos(a) * .226 - .012) for a in np.linspace(0, 2 * PI, 60)]
    N.ong(vanh, .02, VIEN, .008)
    N.cau((0, 1.76, -.02), (.17, .11, .17), TOC, .03)
    for i, a in enumerate(np.linspace(-PI * .62, PI * .62, 7)):
        cao = .19 if i == 3 else (.15 if i % 2 else .12)
        x, z = math.sin(a) * .215, math.cos(a) * .218 - .012
        N.cau((x, 1.72 + cao * .5, z), (.05, cao * .62, .022), VIEN, .008, quay=a)
        N.cau((x * 1.06, 1.72 + cao * .42, z * 1.06 + .002), (.018, .022, .016), NGOC, .002, quay=a)
    N.ong([(0, 1.84, -.03), (0, 1.94, -.03)], [.05, .02], VIEN, .02)


def tai_phat(dau, ben):
    """Tai tượng gỗ chùa Keo: một tấm đặc áp sát đầu, vành là gờ tròn liền khối, lòng tai chỉ lõm nông, dái dẹt trơn.

    Tỉ lệ theo ảnh (hồ sơ tượng, nhóm tai mặt tay): đỉnh nhỉnh trên mày, đáy dái ngang hoặc hơi dưới miệng,
    cao chừng nửa đầu, rộng chừng 0,4 chiều cao, nằm nửa sau đầu, đỉnh hơi ngả ra sau."""
    E = Nan((.08 if ben > 0 else -.27, 1.32, -.13), (.27 if ben > 0 else -.08, 1.66, .07), .0028)
    E.nuong = True
    E.min_ = .6
    E.che_mat = .75                 # lòng tai sẫm hơn mặt ngoài cho rõ hình, vẫn là màu da
    E.agg = 2
    E.kim = getattr(dau, 'kim', .12)
    E.thay = dict(getattr(dau, 'thay', {}))
    ZC = -.03
    vien_ = np.array(duong([(zl, y, 0) for zl, y in (
        (-.004, 1.627), (.026, 1.617), (.043, 1.592), (.047, 1.56), (.04, 1.525), (.043, 1.492), (.035, 1.462), (.029, 1.43),
        (.027, 1.396), (.016, 1.369), (-.002, 1.359), (-.019, 1.369), (-.027, 1.397), (-.032, 1.44), (-.042, 1.49), (-.053, 1.54),
        (-.055, 1.578), (-.043, 1.611), (-.022, 1.626), (-.004, 1.627))], 8))[:, :2]
    noi_ = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)

    def ham(x, y, z):
        yy, zz = np.broadcast_arrays(y[0], z[0])                  # viền và độ nổi chỉ tuỳ (y, z)
        zl = zz - ZC + .17 * (yy - 1.5)
        d = np.full(yy.shape, 9.0)
        trong = np.zeros(yy.shape, bool)
        for (ax, ay), (bx, by) in zip(vien_[:-1], vien_[1:]):
            px, py, ex, ey = zl - ax, yy - ay, bx - ax, by - ay
            t = np.clip((px * ex + py * ey) / max(ex * ex + ey * ey, 1e-12), 0, 1)
            d = np.minimum(d, np.hypot(px - ex * t, py - ey * t))
            if ey:
                trong ^= ((ay > yy) != (by > yy)) & (zl < ax + ex * (yy - ay) / ey)
        d2 = np.where(trong, -d, d)
        sau = np.maximum(-d2, 0)                                   # cách mép bao xa
        vanh = noi_(yy, 1.43, 1.48) * (1 - noi_(zl, .012, .03) * noi_(-yy, -1.56, -1.53))
        g = lambda z0, y0, rz, ry: np.exp(-(((zl - z0) / rz) ** 2 + ((yy - y0) / ry) ** 2))
        h = (.017 + vanh * .015 * np.exp(-((sau - .01) / .009) ** 2) - vanh * .01 * np.exp(-((sau - .029) / .008) ** 2)
             + .007 * noi_(-yy, -1.45, -1.41) * noi_(sau, 0, .018)
             - .016 * g(.006, 1.505, .016, .033) + .0075 * g(.028, 1.49, .012, .022) + .008 * g(-.017, 1.516, .0085, .038)
             - .004 * g(-.002, 1.395, .005, .03))
        h = np.maximum(h, .004)
        da = np.interp(yy, [1.33, 1.37, 1.41, 1.46, 1.5, 1.55, 1.61], [.122, .134, .148, .161, .17, .181, .187])    # mặt sọ
        vao = -.024 + .012 * noi_(-yy, -1.43, -1.37)              # nửa trên gắn sâu vào đầu, đầu dái hơi tách khỏi cổ
        venh = .002 + np.clip(-zl, 0, .06) * .14                   # mép sau quay nhẹ ra trước
        ra = ben * x - (da + venh)[None]
        r = .0075
        a = np.maximum(ra - (h - r)[None], (vao + r)[None] - ra)
        b = d2[None] + r
        return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r

    E.them((min(ben * .1, ben * .24), 1.35, -.12), (max(ben * .1, ben * .24), 1.64, .05), ham, DA, 0)
    return E


KHE_MAT = (150, 86, 40, 1)       # trong khe mắt: thếp đã thẫm
LONG_MAT = (38, 18, 10, 0)
VIEN_MAT = (112, 56, 24, 1)
NET_MOI = (92, 34, 18, 1)


def dau_phat(N, toc=True):
    # khối sọ và mặt
    N.cau((0, 1.615, -.008), (.192, .215, .212), DA, .03)
    N.cau((0, 1.505, .022), (.168, .178, .178), DA, .05)
    for s in (-1, 1):
        N.cau((s * .08, 1.478, .106), (.08, .09, .086), DA, .055)       # má
        if not getattr(N, 'tron', None):
            N.cau((s * .069, 1.393, .09), (.079, .066, .09), DA, .06)       # hàm đầy, hơi vuông
        else:
            N.cau((s * .058, 1.398, .088), (.07, .064, .088), DA, .06)       # đầu sơn màu: hàm thon dần, má mới là chỗ đầy
    N.cau((0, 1.343, .139), (.068, .047, .055), DA, .05)                   # cằm tròn ngắn
    tron = getattr(N, 'tron', None)                                        # đầu sơn màu: má bầu, mặt tròn đầy, mũi nhỏ
    if tron:
        ma, ham_, mui = tron
        for s in (-1, 1):
            N.cau((s * .088, 1.452, .096), (.08 * ma, .082 * ma, .09), DA, .06)
            N.cau((s * .056, 1.398, .084), (.07 * ham_, .06, .09), DA, .05)
        N.cau((0, 1.348, .128), (.078 * ham_, .054, .062), DA, .045)
    else:
        mui = 1.0
    # cổ ba ngấn
    N.ong([(0, 1.43, -.02), (0, 1.25, -.035)], [.098, .118], DA, .03)
    for h in (1.325, 1.29, 1.255):
        r = .1 + (1.33 - h) * .22
        N.nep([(math.cos(a) * r, h - .012 * math.sin(a), math.sin(a) * r - .028) for a in np.linspace(0, 2 * PI, 40)], .0075, .007)
    # mũi: sống thẳng, cao, đầu mũi tròn, cánh mũi nhỏ
    lui = (1 - mui) * .05
    N.ong([(0, 1.6, .188), (0, 1.53, .212 - lui * .5), (0, 1.476, .236 - lui)], [.01 * mui, .0155 * mui, .022 * mui], DA, .02)
    for s in (-1, 1):
        N.cau((s * .024 * mui, 1.466, .209 - lui), (.019 * mui, .015 * mui, .019 * mui), DA, .015)
        N.cau((s * .013 * mui, 1.45, .222 - lui), (.0075 * mui, .0045 * mui, .009 * mui), MAT, .004, son=True)
    # hốc mắt, mí mắt khép nhìn xuống
    for s in (-1, 1):
        N.cau((s * .08, 1.558, .212), (.062, .03, .024), DA, .032, cat=True)
        N.cau((s * .079, 1.548, .162), (.052, .025, .038), DA, .016)
        ke = [(s * x, y) for x, y in ((.036, 1.539), (.06, 1.5338), (.09, 1.534), (.12, 1.5448))]
        ve = N.dan(ke, 0.0)
        N.nep(ve, .0068, .0036)                  # khe mắt hé: lõm nhẹ giữa mí trên và mí dưới
        N.nep(N.dan([(s * x, y) for x, y in ((.03, 1.5485), (.058, 1.5425), (.09, 1.5425), (.13, 1.5545))]), .0042, -.0022)
        N.nep(N.dan([(s * x, y) for x, y in ((.034, 1.565), (.08, 1.571), (.122, 1.56))]), .0045, .0025)
        # cung mày: gờ mảnh, dài, liền sống mũi
        N.nep(N.dan([(s * x, y) for x, y in ((.014, 1.592), (.048, 1.607), (.094, 1.609), (.128, 1.595), (.152, 1.574))]), .0065, -.0042)
    # nhân trung, môi khép: môi trên hình cánh cung, môi dưới đầy, khoé hơi nhếch
    N.nep(N.dan([(0, 1.4420), (0, 1.4250)]), .0045, .0028)
    for s in (-1, 1):
        tren = N.dan([(s * x, y) for x, y in ((0, 1.4120), (.015, 1.4165), (.038, 1.4120), (.068, 1.4135))])
        N.nep(tren, .0068, -.0042)
        duoi = N.dan([(s * x, y) for x, y in ((0, 1.3915), (.026, 1.3930), (.052, 1.4050))])
        N.nep(duoi, .0085, -.005)
        N.son_ong(tren, .0062, MOI)
        N.son_ong(duoi, .0072, MOI)
        N.nep(N.dan([(s * x, y) for x, y in ((0, 1.4245), (.018, 1.4275), (.045, 1.4215), (.07, 1.4165))]), .0036, .0022)
        N.nep(N.dan([(s * x, y) for x, y in ((0, 1.3785), (.024, 1.3795), (.048, 1.3895))]), .005, .0036)
        khe = N.dan([(s * x, y) for x, y in ((0, 1.4025), (.03, 1.4020), (.055, 1.4070), (.072, 1.4170))])
        N.nep(khe, .0042, .0032)
    # tai dựng riêng trên lưới mịn hơn rồi ghép vào đầu
    N.phu = [(tai_phat(N, -1), 2600, 500), (tai_phat(N, 1), 2600, 500)]

    # tóc: trán cao, đường chân tóc ngang, tóc xoắn ốc nhỏ thếp vàng, nhục kế vừa
    import tuong_cd
    # mắt hé nhìn xuống như tượng chùa Keo: viền mí trên đậm, khe mắt thẫm, lòng đen lấp ló dưới mí, mí dưới mảnh
    def net(ds, lech):
        return [N.dan([(s * x, y) for x, y in ds], lech, 10) for s in (-1, 1)]

    mi_tren = net(((.031, 1.5418), (.058, 1.5398), (.092, 1.5402), (.130, 1.5492)), .0022)
    mi_duoi = net(((.037, 1.5382), (.060, 1.5292), (.090, 1.5292), (.121, 1.5436)), .0014)
    khe = net(((.043, 1.5382), (.060, 1.5346), (.090, 1.5348), (.115, 1.5432)), .0004)
    long_den = net(((.066, 1.5358), (.090, 1.5360)), .0022)
    may = net(((.016, 1.5935), (.048, 1.607), (.094, 1.609), (.128, 1.5955), (.150, 1.576)), .0006)      # nét mày mảnh trên gờ
    moi = net(((0, 1.4022), (.027, 1.4018), (.049, 1.4066), (.062, 1.4148)), .0014)                      # đường giữa hai môi
    vien_moi = net(((0, 1.4128), (.014, 1.4168), (.034, 1.4126), (.056, 1.4128)), .0008)

    def ve_mi(L):
        for i in range(2):
            L.ong(khe[i], [.0018, .0048, .0018], KHE_MAT, canh=6, muot=2, det=.6)
            L.ong(long_den[i], [.0036, .0046, .0036], LONG_MAT, canh=7, muot=2, det=.7)
            L.ong(mi_tren[i], [.0015, .0033, .0011], MAT, canh=5, muot=2)
            L.ong(mi_duoi[i], [.0009, .0019, .0008], VIEN_MAT, canh=5, muot=2)
            L.ong(may[i], [.0008, .0019, .0007], VIEN_MAT, canh=4, muot=2)
            L.ong(moi[i], [.0022, .003, .001], NET_MOI, canh=5, muot=2)
            L.ong(vien_moi[i], [.001, .0017, .0006], VIEN_MAT, canh=4, muot=2)
    def ve_chau(L):                  # viên châu dẹt trước nhục kế, như pho đứng ở chùa Keo
        L.hot((0, 1.834, .096), .021, (128, 112, 104, 1), det=.45)

    if toc:
        N.phu.append((tuong_cd.Luoi(ve_chau), True, False))

    if not getattr(N, 'tu_ve_mat', False):
        N.phu.append((tuong_cd.Luoi(ve_mi), True, False))

    def chan_toc(x, z):
        a = np.arctan2(x, z)
        return np.interp(np.abs(a), [0, .55, 1.0, 1.32, 1.55, 1.95, 2.35, PI], [1.742, 1.736, 1.70, 1.655, 1.642, 1.642, 1.49, 1.45])

    def mu_toc(x, y, z):
        e = np.sqrt((x / .204) ** 2 + ((y - 1.63) / .226) ** 2 + ((z + .012) / .222) ** 2)
        return np.maximum((e - 1) * .205, chan_toc(x, z) - y)

    if not toc:
        return
    N.them((-.23, 1.43, -.25), (.23, 1.87, .22), mu_toc, TOC, .006)
    N.cau((0, 1.812, -.02), (.096, .062, .096), TOC, .03)
    # từng hạt xoắn ốc là một núm nhỏ dựng riêng (rõ hạt mà không ăn hết số mặt của khuôn mặt), xếp hàng ngang so le
    N.hat = []
    for tam, rad, buoc, rc, duoi in [((0, 1.63, -.012), (.204, .226, .222), .031, .0175, None), ((0, 1.812, -.02), (.096, .062, .096), .029, .0158, 1.81)]:
        hang, g = 0, -PI / 2 + .1
        while g < PI / 2 - .04:
            cg, sg = math.cos(g), math.sin(g)
            n = max(1, int(round(2 * PI * cg * (rad[0] + rad[2]) * .5 / buoc)))
            for i in range(n):
                a = (i + .5 * (hang % 2)) / n * 2 * PI
                p = (tam[0] + rad[0] * cg * math.sin(a), tam[1] + rad[1] * sg, tam[2] + rad[2] * cg * math.cos(a))
                phap = np.array((cg * math.sin(a) / rad[0], sg / rad[1], cg * math.cos(a) / rad[2]))
                if p[1] < float(chan_toc(np.float64(p[0]), np.float64(p[2]))) + (.008 if duoi else .016) or (duoi and p[1] < duoi):
                    continue
                N.hat.append((p, phap / np.linalg.norm(phap), rc))
            g += buoc * .92 / rad[1]
            hang += 1
    tam, rad = np.array((0, 1.63, -.012)), np.array((.204, .226, .222))
    truoc_ = None
    for a in np.linspace(0, 2 * PI, 700):
        y = 1.72
        for _ in range(6):                                   # điểm trên vỏ sọ có độ cao đúng bằng chân tóc
            sg = np.clip((y - tam[1]) / rad[1], -.98, .98)
            p = tam + rad * np.array((math.sqrt(1 - sg * sg) * math.sin(a), sg, math.sqrt(1 - sg * sg) * math.cos(a)))
            y = float(chan_toc(p[0], p[2])) + .006
        if truoc_ is None or np.linalg.norm(p - truoc_) >= .027:
            phap = (p - tam) / rad ** 2
            N.hat.append((tuple(p), phap / np.linalg.norm(phap), .0168))
            truoc_ = p
    N.ong([(0, 1.862, -.02), (0, 1.896, -.02)], [.025, .012], VIEN, .008)


def num(hat, xa):
    """Lưới các hạt tóc: mỗi hạt một vòm thấp, chân sẫm, đỉnh sáng."""
    V, Nn, C, Tr_ = [], [], [], []
    vong = ((1.0, .0, .36), (.72, .55, .66), (0, .95, 1.16)) if not xa else ((1.05, .0, .45), (0, .85, 1.08))
    canh = 7 if not xa else 4
    for p, n, r in hat:
        u = np.cross(n, (0, 1, 0) if abs(n[1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); w = np.cross(n, u)
        dau = []
        for rr, h, sang in vong:
            dau.append(len(V))
            for k in range(1 if rr == 0 else canh):
                a = k / canh * 2 * PI
                q = np.array(p) + (u * math.cos(a) + w * math.sin(a)) * r * rr + n * r * h
                d = (u * math.cos(a) + w * math.sin(a)) * rr + n * (.35 + h)
                V.append(q); Nn.append(d / np.linalg.norm(d)); C.append([min(255, int(c * sang)) for c in TOC[:3]] + [TOC[3]])
        for a, b in zip(dau, dau[1:]):
            dinh = b == dau[-1]
            for k in range(canh):
                l = (k + 1) % canh
                if dinh:
                    Tr_.append((a + k, a + l, b))
                else:
                    Tr_ += [(a + k, a + l, b + l), (a + k, b + l, b + k)]
    V, Nn = np.array(V, np.float32), np.array(Nn, np.float32)
    Tr_ = np.array(Tr_, np.int64)
    q = V[Tr_]
    nguoc = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * Nn[Tr_].sum(1)).sum(1) < 0
    Tr_[nguoc] = Tr_[nguoc][:, ::-1]
    return V, Nn, np.array(C, np.uint8), Tr_


# ---------- Thân: dựng bằng các lát cắt nối liền (kín, không thủng), nếp áo đắp lên mặt ----------
LAT = [  # y, nửa bề ngang, mặt trước z, mặt sau z, độ vuông
    (-.02, .52, .30, -.26, 2.2), (.05, .645, .405, -.31, 2.5), (.13, .68, .425, -.33, 2.6), (.21, .65, .40, -.33, 2.4),
    (.29, .565, .30, -.31, 2.3), (.38, .505, .215, -.29, 2.3), (.50, .488, .19, -.275, 2.4), (.66, .47, .185, -.265, 2.5),
    (.82, .465, .19, -.262, 2.6), (.96, .478, .195, -.265, 2.6), (1.08, .44, .18, -.265, 2.3), (1.16, .355, .155, -.25, 2.1),
    (1.22, .25, .12, -.22, 2.0), (1.28, .15, .075, -.165, 2.0), (1.31, .08, .03, -.12, 2.0)]


def than(N):
    Y, X, F, B, E = (np.array(c, float) for c in zip(*LAT))

    def ham(x, y, z):
        xa, zf, zb, n = (np.interp(y, Y, c) for c in (X, F, B, E))
        zc, hz = (zf + zb) * .5, (zf - zb) * .5
        u, w = np.abs(x) / xa, np.abs(z - zc) / hz
        q = (u ** n + w ** n) ** (1 / n)
        d = (q - 1) * np.minimum(xa, hz)
        return np.maximum(d, np.maximum(Y[0] - y, y - Y[-1]))

    N.them((-.72, Y[0], -.36), (.72, Y[-1], .45), ham, AO, .0)


def _dau(toc=True, mu=False, doi=None):
    D = Nan((-.27, 1.13, -.28), (.27, 2.0, .28), .0038)
    D.nuong = True
    D.min_ = 1.0
    D.kim = .12
    D.thay = doi or {}
    dau_phat(D, toc)
    if mu:
        mu_thien(D)
    return D


PHONG = (1.2, (0, 1.27, -.012))       # phóng đầu cho đúng tỉ lệ ảnh
NGA = (226, 190, 134, 1)              # mặt ngà của La Hán, Bồ Tát


def dau_phat_():
    return [(_dau(), 15000, 1800, PHONG)]


def dau_tang():
    import tuong_cd                   # đầu sư sơn màu: nét mặt vẽ nổi riêng
    return tuong_cd._mat_nga(NGA, (10500, 1500), PHONG, mat={'tron': (.9, .96, 1.0), 'mo': 1.0, 'cong': .9, 'mieng': 1.0})


def dau_mu():
    return [(_dau(toc=False, mu=True), 10000, 1800, PHONG)]


# ---------- Thân đứng (Phật A Di Đà tiếp dẫn, Hộ pháp): áo dài chấm chân, một tay buông, một tay ngang bụng ----------
LAT_DUNG = [(0.0, .30, .22, -.2, 2.6), (.08, .35, .24, -.22, 2.5), (.5, .30, .21, -.21, 2.4), (1.0, .31, .20, -.21, 2.3),
            (1.45, .33, .21, -.21, 2.4), (1.8, .31, .19, -.2, 2.4), (2.05, .36, .19, -.22, 2.4), (2.2, .37, .165, -.22, 2.3),
            (2.3, .30, .125, -.2, 2.1), (2.38, .16, .08, -.15, 2.0), (2.42, .085, .04, -.11, 2.0)]


def than_dung():
    """Thân Phật đứng theo ảnh pho thếp vàng ở Keo: áo trong thắt nơ trước ngực, hai vạt cà sa, nếp chữ U trước bụng,
    tay phải buông dọc thân, tay trái đưa ngang bụng ngửa lên, ống áo bên đó rủ dài."""
    import tuong_cd
    N = Nan((-.68, -.04, -.32), (.68, 2.45, .36), .0072)
    N.nuong = True
    N.min_ = .6
    N.che_ao = .4                        # khe nếp chỉ hơi sẫm, đứng xa không thành sọc
    N.min_xa, N.agg = 1.3, 3
    Y, X, F, B, E = (np.array(c, float) for c in zip(*LAT_DUNG))

    def ham(x, y, z):
        xa, zf, zb, n = (np.interp(y, Y, c) for c in (X, F, B, E))
        zc, hz = (zf + zb) * .5, (zf - zb) * .5
        q = ((np.abs(x) / xa) ** n + (np.abs(z - zc) / hz) ** n) ** (1 / n)
        return np.maximum((q - 1) * np.minimum(xa, hz), np.maximum(Y[0] - y, y - Y[-1]))

    N.them((-.45, 0, -.3), (.45, 2.43, .3), ham, AO, .0)
    for s in (-1, 1):
        N.cau((s * .1, .035, .24), (.07, .04, .12), DA, .01)                       # bàn chân ló dưới gấu
        N.cau((s * .3, 2.14, -.02), (.11, .1, .14), AO, .08)                       # bờ vai

    def ranh(diem, lech=(0, -.045), n=14):                                          # một nếp: rãnh sâu kề gờ nổi
        ve = N.dan(diem, 0.0, n)
        N.nep(ve, .019, -.01)
        N.nep([(x + lech[0], y + lech[1], z) for x, y, z in ve], .016, .006)

    for x in (-.085, -.042, 0, .042, .085):                                         # áo trong xếp ly dưới nơ
        ve = N.dan([(x * .7, 1.9), (x, 1.76), (x * 1.2, 1.6)], 0.0, 10)
        N.nep(ve, .008, -.008)
        N.nep([(px + .019, py, pz) for px, py, pz in ve], .007, .005)
    # nếp chữ U từ hông bên này võng xuống rồi vắt lên khuỷu tay bên kia
    for y0, day_, y1 in ((1.6, 1.38, 1.62), (1.5, 1.19, 1.55), (1.37, .99, 1.46), (1.2, .79, 1.34)):
        ranh([(-.29, y0), (-.17, (y0 + day_) * .5 - .04), (.03, day_), (.2, (day_ + y1) * .5 - .03), (.3, y1)])
    for x, dinh in ((-.23, .98), (-.14, .82), (-.05, .7), (.06, .72), (.15, .88), (.23, 1.06)):       # nếp rủ thẳng xuống gấu
        ve = N.dan([(x * .75, dinh), (x * .92, dinh * .6), (x * 1.05, .3), (x * 1.16, .09)], 0.0, 10)
        N.nep(ve, .015, -.008)
        N.nep([(px + .03, py, pz) for px, py, pz in ve], .012, .005)
    N.ong(N.dan([(-.31, .075), (0, .05), (.31, .075)], -.006, 12), .012, VIEN, .006)

    def xep(diem, rong=.014, sau=.009):                   # một nếp xuôi trên vải: gờ nổi kề rãnh
        ve = N.dan(diem, 0.0, 12)
        N.nep(ve, rong, -sau)
        N.nep([(x + .026, y, z) for x, y, z in ve], rong * .85, sau * .8)

    # tay buông (bên trái người xem): ống tới cổ tay, sau khuỷu rủ vạt rộng thuôn nhọn tới đầu gối
    N.ong([(-.3, 2.16, -.02), (-.43, 1.98, -.005), (-.47, 1.74, .02), (-.49, 1.54, .04)], [.08, .1, .102, .1], AO, .035, det=.85)
    N.ong([(-.49, 1.55, .04), (-.48, 1.36, .075), (-.473, 1.2, .108)], [.084, .066, .046], AO, .02)
    # tay ngang bụng: ống rộng, vải đổ từ cẳng tay xuống quá gối thành nhiều nếp
    N.ong([(.3, 2.16, -.02), (.43, 1.97, .0), (.49, 1.7, .035), (.47, 1.47, .1)], [.08, .112, .118, .11], AO, .035, det=.85)
    N.ong([(.47, 1.47, .1), (.39, 1.41, .22), (.29, 1.41, .268)], [.095, .07, .046], AO, .025)
    for s in (-1, 1):                                       # mép hai vạt cà sa hai sườn, và cổ áo bắt chéo
        N.nep(N.dan([(s * .26, 1.88), (s * .25, 1.3), (s * .2, .75), (s * .25, .14)], 0.0, 14), .017, -.012)
        N.nep(N.dan([(s * .292, 1.88), (s * .285, 1.3), (s * .235, .75), (s * .29, .14)], 0.0, 14), .014, .009)
    # vải trùm liền từ vai xuống khuỷu, tay không còn là hai ống tách khỏi thân
    for q in (-1, 1):
        N.ong([(q * .24, 2.2, -.03), (q * .38, 2.04, -.02), (q * .42, 1.8, .0), (q * .43, 1.56, .03)], [.075, .11, .105, .085], AO, .085, det=.8)
    for q in (-1, 1):                                                                   # nếp dài chạy từ vai xuống tay áo
        xep([(q * .28, 2.17), (q * .39, 1.96), (q * .43, 1.72), (q * .45, 1.52)], .012, .008)
        xep([(q * .33, 2.06), (q * .34, 1.86), (q * .35, 1.62)], .01, .007)

    def mep_x(y):                                                                       # nửa bề rộng chỗ ngực hở
        return np.interp(y, [1.0, 1.35, 1.6, 1.85, 2.05, 2.2, 2.33], [.205, .185, .165, .148, .138, .122, .08])

    hom = lambda x, y, z: np.maximum(np.abs(x) - mep_x(y), np.maximum(np.maximum(1.42 - y, y - 2.27), -z))
    N.lom(hom, .02, .016)                                                               # ngực lõm vào giữa hai vạt
    for q in (-1, 1):                                                                   # mép áo ngoài rủ mềm từ vai
        ve = N.dan([(q * (float(mep_x(y)) + .022), y) for y in (2.31, 2.2, 2.05, 1.86, 1.62, 1.38, 1.14, .94)], 0.0, 12)
        N.dai(ve, .03, -.014)
        N.nep([(x + q * .04, y, z) for x, y, z in ve], .012, .011)
        N.nep([(x + q * .072, y, z) for x, y, z in ve], .012, -.007)
    N.nep(N.dan([(.17, 2.22), (.25, 2.08), (.33, 1.9), (.36, 1.74)], 0.0, 10), .022, -.013)     # vạt lật ở vai trái của tượng
    N.nep(N.dan([(.15, 2.14), (.22, 2.0), (.29, 1.84), (.31, 1.72)], 0.0, 10), .012, .01)

    for x in (-.09, -.045, 0, .045, .09):                                               # áo trong xếp ly từ nơ xuống
        ve = N.dan([(x * .7, 1.88), (x, 1.72), (x * 1.15, 1.56), (x * 1.3, 1.44)], 0.0, 10)
        N.nep(ve, .011, -.009)
        N.nep([(px + .021, py, pz) for px, py, pz in ve], .01, .008)

    T_duong = lambda diem, n: duong(diem, max(2, n // (len(diem) - 1)))

    def ve_ao(L):
        V3 = lambda *p: np.array(p, float)
        vang = lambda diem, r=.0075, w=.9: L.ong(diem, r, VIEN, w, canh=6, muot=4)

        vang(N.dan([(-.115, 2.2), (-.125, 2.0), (-.12, 1.94)], .01, 8), .006)            # cổ áo trong
        vang(N.dan([(.115, 2.2), (.125, 2.0), (.12, 1.94)], .01, 8), .006)
        day_ = N.dan([(-.13, 1.94), (0, 1.93), (.13, 1.94)], .016, 12)                    # dải thắt và nơ
        vang(day_, .016, .75)
        zn = N.truoc(0, 1.93) + .035
        for s in (-1, 1):
            vang([V3(0, 1.93, zn), V3(s * .05, 1.962, zn), V3(s * .078, 1.94, zn - .005), V3(s * .045, 1.915, zn), V3(0, 1.93, zn)], .01, .85)
            vang([V3(s * .008, 1.925, zn), V3(s * .032, 1.87, zn - .002), V3(s * .045, 1.8, zn - .004)], .009, .8)
        L.hot((0, 1.93, zn + .006), .018, VIEN, .9)
        L.vong((0, 2.395, -.05), .1, .085, .011, VIEN, .85)                               # viền cổ

        def vat_tay(tren, duoi, nep_):
            """Một tấm vải dẹt rộng buông từ cẳng tay: mép trên bám theo tay, vài nếp dài nông, gấu là một đường cong trơn."""
            Tr = np.array(T_duong(tren, 24), float)
            Du = np.array(T_duong(duoi, 24), float)
            lay = lambda P, u: np.array([np.interp(u, np.linspace(0, 1, len(P)), P[:, k]) for k in range(3)])

            def ham(u, v):
                p = lay(Tr, u) * (1 - v) + lay(Du, u) * v
                return p + np.array((0, 0, nep_ * math.sin(u * 5 * PI) * min(1.0, v * 2.2)))

            sang = lambda u, v: .40 + .26 * math.sin(u * 5 * PI) * min(1.0, v * 2.2)
            L.tam(ham, 31, 22, AO, day=.024, w_ham=sang)
            for ve_, r in (([ham(u, 1.0) for u in np.linspace(0, 1, 25)], .011), ([ham(0, v) for v in np.linspace(0, 1, 16)], .012),
                           ([ham(1, v) for v in np.linspace(0, 1, 16)], .012)):
                L.ong(ve_, r, AO, .62, canh=6, muot=2)

        # bên tay ngang bụng: dải dài từ cổ tay ra khuỷu, buông quá gối
        vat_tay([(.31, 1.4, .285), (.4, 1.4, .24), (.47, 1.47, .13), (.525, 1.52, .04)],
                [(.285, .56, .26), (.37, .44, .245), (.475, .45, .18), (.555, .6, .08)], .027)
        # bên tay buông: vạt từ khuỷu, nằm sau cẳng tay, ngắn hơn
        vat_tay([(-.545, 1.66, -.01), (-.5, 1.52, .02), (-.41, 1.5, .03)],
                [(-.585, .86, -.02), (-.5, .72, .01), (-.385, .82, .05)], .022)

    return [(N, 14000, 3600), (tuong_cd.Luoi(ve_ao), True, False),
            tuong_cd.tay_luoi((-.472, 1.16, .114), (0, -1, .08), (0, .05, 1), co=.14, ben=-1, k=2.05, w=.62),    # tay buông, lòng hướng ra
            tuong_cd.tay_luoi((.27, 1.415, .287), (-1, .1, .08), (0, 1, .3), co=.38, ben=1, k=1.9, w=.62, beo=1.55)]      # tay ngang bụng, ngửa lên


def than_ngoi(phap=False):
    N = Nan((-.8, -.06, -.44), (.8, 1.37, .56), .0064)
    than(N)
    for s in (-1, 1):
        # đầu gối tròn đầy trong thế kiết già, cẳng chân bắt chéo ẩn trong áo
        N.cau((s * .53, .16, .19), (.2, .165, .26), AO, .06, quay=s * .5)
        N.ong([(s * .56, .11, .26), (s * .2, .1, .4), (-s * .04, .095, .41)], [.1, .078, .05], AO, .05)
        # bắp tay, khuỷu: đắp nổi nhẹ trên thân
        N.ong([(s * .36, 1.04, -.05), (s * .41, .8, -.01), (s * .42, .56, .05)], [.09, .1, .105], AO, .07)
        if phap and s < 0:          # tay phải của pho giơ ngang vai: cẳng tay dựng lên, ống áo rủ từ cổ tay xuống gối
            N.ong([(-.42, .57, .05), (-.44, .55, .17)], [.105, .095], AO, .04)
            N.ong([(-.44, .62, .18), (-.45, .92, .29), (-.4, 1.19, .31)], [.1, .072, .044], AO, .02)
            N.ong([(-.43, 1.08, .27), (-.5, .82, .18), (-.52, .52, .13), (-.47, .33, .18)], [.045, .095, .11, .075], AO, .025, det=.62)
        else:
            N.ong([(s * .41, .55, .08), (s * .27, .45, .24), (s * .15, .405, .3)], [.105, .078, .052], AO, .04)   # cẳng tay đưa vào lòng
            N.ong([(s * .45, .58, .02), (s * .47, .40, .1), (s * .45, .28, .18)], [.07, .1, .11], AO, .055)      # ống tay rộng rủ xuống
    for s in (-1, 1):
        N.cau((s * .335, 1.045, -.04), (.135, .13, .17), AO, .09)          # bờ vai tròn
    # rãnh tách cánh tay với thân
    for s in (-1, 1):
        N.nep(duong([(s * .285, 1.10, .17), (s * .315, .9, .19), (s * .315, .68, .19), (s * .27, .52, .21)]), .028, .034)
    # vạt áo hở ngực: lòng áo lõm, hai nẹp thẳng từ vai xuống tận lòng
    def nep_x(y):
        return np.interp(y, [.42, .6, .85, 1.05, 1.16, 1.25], [.125, .14, .155, .15, .125, .1])

    def hom(x, y, z):
        return np.maximum(np.abs(x) - (nep_x(y) - .012), np.maximum(.44 - y, y - 1.24))

    N.lom(hom, .016, .02)
    N.to_vung(hom, TRONG)
    for s in (-1, 1):
        ve = N.dan([(s * float(nep_x(y)), y) for y in (1.215, 1.15, 1.05, .9, .74, .6, .47, .4)], 0.0, 10)
        N.dai(ve, .032, -.011)
        N.nep([(x - s * .022, y, z) for x, y, z in ve], .0045, -.006)
        N.nep([(x + s * .022, y, z) for x, y, z in ve], .0045, -.006)
        N.son_ong([(x - s * .022, y, z) for x, y, z in ve], .0085, VIEN)
        N.nep([(x + s * .045, y, z) for x, y, z in ve], .006, .008)
    # nếp xếp đều trên hai vai, xuôi theo cánh tay rồi vòng ở khuỷu
    for s in (-1, 1):
        for x0, x1, x2, x3 in ((.2, .215, .235, .2), (.24, .265, .29, .245), (.34, .39, .40, .35), (.40, .45, .47, .43)):
            ve = N.dan([(s * x0, 1.16), (s * x1, .98), (s * x2, .76), (s * x3, .56)], 0.0, 10)
            N.nep(ve, .012, -.0062)
            N.nep([(x + s * .023, y, z) for x, y, z in ve], .0095, .0062)
        for yy, sau in ((.62, .26), (.52, .24), (.43, .22)):
            ve = N.dan([(s * .2, yy - .02), (s * .33, yy - .055), (s * .45, yy - .01), (s * .5, yy + .07)], 0.0, 10)
            N.nep(ve, .013, -.0072)
            N.nep([(x, y - .03, z) for x, y, z in ve], .0105, .0062)
        # cạnh sườn và lưng
        for z0 in (-.02, -.14):
            N.nep(duong([(s * .4, 1.14, z0), (s * .475, .95, z0), (s * .49, .65, z0 + .03), (s * .48, .35, z0 + .1)]), .012, .009)
    # nếp phủ chân: vòng cung đều từ giữa lòng ra hai gối
    for s in (-1, 1):
        for yc, ym, yn, xn in ((.225, .235, .275, .3), (.165, .175, .24, .44), (.105, .11, .19, .56), (.05, .052, .11, .6)):
            ve = N.dan([(0, yc), (s * xn * .5, ym), (s * xn, yn)], 0.0, 12)
            N.nep(ve, .014, -.0095)
            N.nep([(x, y - .029, z) for x, y, z in ve], .0105, .008)
        for xa, ya, xb, yb in ((.30, .30, .62, .17), (.42, .29, .68, .10), (.20, .05, .50, .02)):
            ve = N.dan([(s * xa, ya), (s * (xa + xb) * .52, (ya + yb) * .5 - .02), (s * xb, yb)], 0.0, 12)
            N.nep(ve, .012, -.007)
            N.nep([(x, y - .025, z) for x, y, z in ve], .01, .006)
    N.ong(N.dan([(-.6, .05), (-.35, .022), (0, .018), (.35, .022), (.6, .05)], -.006, 12), .011, VIEN, .006)   # gấu áo
    # áo trong: cổ chéo, dải thắt, nút, hai dải rủ và các nếp thẳng
    for x in (-.085, -.045, .045, .085):
        N.nep(N.dan([(x, .66), (x * 1.08, .52), (x * 1.18, .40)]), .007, -.005)
    ve = N.dan([(-.125, .69), (0, .678), (.125, .69)])
    N.dai(ve, .021, -.012)
    N.son_ong(ve, .021, VIEN)
    z0 = N.truoc(0, .675)
    N.cau((0, .675, z0 + .002), (.032, .027, .018), VIEN, .006)
    for s in (-1, 1):
        N.cau((s * .042, .682, N.truoc(s * .042, .682) + .002), (.028, .017, .012), VIEN, .005)
        ve = N.dan([(s * .01, .655), (s * .03, .56), (s * .026, .47)])
        N.dai(ve, .012, -.009)
        N.son_ong(ve, .012, VIEN)
    # anh lạc: mảng trang sức lớn trước ngực, chạm hoa và dây hạt
    def ve_noi(ds, rong=.0052, cao=.007, mau=VIEN):
        p = N.dan(ds, 0.0, 8)
        N.nep(p, rong, -cao)
        N.son_ong(p, rong * 1.35, mau)

    for s in (-1, 1):
        ve_noi([(s * .092, 1.19), (s * .11, 1.08), (s * .095, .99), (s * .05, .93), (0, .915)])
        ve_noi([(s * .058, 1.18), (s * .072, 1.09), (s * .048, 1.03), (0, 1.01)])
        ve_noi([(s * .092, .99), (s * .112, .91), (s * .088, .83), (s * .04, .81), (0, .85)])
        ve_noi([(s * .04, .81), (s * .075, .765), (s * .06, .73)], .0045)
        for i in range(5):
            x, y = s * (.022 + i * .022), .97 - .001 * i
            z = N.truoc(x, y)
            N.cau((x, y, z), .0085, VIEN, .002)
    for cx, cy, r in ((0, .96, .032), (0, .885, .022), (0, 1.1, .02), (-.095, .99, .017), (.095, .99, .017), (0, .755, .02)):
        z = N.truoc(cx, cy)
        N.cau((cx, cy, z - .002), (r * .55, r * .55, r * .5), VIEN, .003)
        for i in range(8):
            a = i * PI / 4
            N.cau((cx + math.cos(a) * r, cy + math.sin(a) * r, z - .001), (r * .36, r * .36, r * .28), VIEN, .002)
    for hang, (yy, rong) in enumerate(((1.065, .055), (1.035, .075), (.935, .085), (.825, .07), (.72, .055))):
        k = int(rong / .017)
        for i in range(-k, k + 1):
            x, y = i * .019, yy - .012 * (i / max(k, 1)) ** 2
            z = N.truoc(x, y)
            N.cau((x, y, z - .001), (.0095, .0095 if (i + hang) % 2 else .0135, .008), VIEN, .0025)
    for x in (-.03, 0, .03):
        N.nep(N.dan([(x * .7, .865), (x, .795)]), .005, -.006)

    # ấn thiền: hai bàn tay ngửa chồng lên nhau, ngón duỗi tách rõ, hai đầu ngón cái chạm thành vòng
    import tuong_cd

    def an_thien(L):
        if not L.gan:                     # bản máy yếu: lưới thân thưa mất chạm trổ, đắp lại chuỗi vàng trước ngực
            for diem in (((-.092, 1.19), (-.11, 1.05), (-.06, .94), (0, .915), (.06, .94), (.11, 1.05), (.092, 1.19)),
                         ((-.09, .98), (-.11, .9), (-.05, .81), (0, .85), (.05, .81), (.11, .9), (.09, .98))):
                ve = N.dan(diem, .008, 5)
                L.ong(ve, .009, VIEN, .85, canh=4, muot=1)
            for x, y, r in ((0, .96, .032), (0, 1.1, .022), (0, .755, .022)):
                L.hot((x, y, N.truoc(x, y) + .004), r, VIEN, .9)
        if phap:                          # ấn thuyết pháp: ngón cái chạm ngón trỏ, ba ngón dựng, lòng hướng ra
            tuong_cd.ban_tay_luoi(L, (-.398, 1.215, .318), (.05, 1, .06), (0, 0, 1), co=.16, ben=1, k=1.75, w=.6, an=True, beo=1.5)
            L.vong((-.4, 1.19, .315), .052, .047, .01, VIEN, .85)
    N.min_ = .6
    N.min_xa, N.agg = 1.5, 3
    N.nuong = True
    gon = (np.array((.875, 1.0, .93), np.float32), (0, 0, 0))
    # đôi bàn tay ngửa chồng lên nhau trong lòng, nặn liền khối: ngón khép sát, ngón cái nằm xuôi, không thành quai
    K = Nan((-.25, .3, .24), (.25, .48, .47), .0042)
    K.nuong = True
    K.min_ = .7
    K.kim = .3
    for x, yy in (((1, .384),) if phap else ((-1, .372), (1, .404))):       # x: phía cổ tay
        K.ong([(x * .21, yy + .004, .3), (x * .15, yy, .34), (x * .1, yy, .362)], [.046, .036, .029], DA, .012)
        K.cau((x * .068, yy, .366), (.05, .0215, .046), DA, .016)
        for i, dai_ in enumerate((.105, .118, .112, .088)):                  # bốn ngón khép, từ ngoài vào trong
            z = .398 - i * .0205
            K.ong([(x * .05, yy, z), (x * (.05 - dai_ * .6), yy + .001, z), (x * (.05 - dai_), yy + .006, z - .002)],
                  [.0128, .0118, .0096], DA, .004)
        K.ong([(x * .095, yy + .012, .338), (x * .055, yy + .022, .326), (x * .012, yy + .02, .33)], [.019, .015, .0105], DA, .008)
    return [(N, 13000, 4800, gon), (tuong_cd.Luoi(an_thien), True, False, gon), (K, 2600, 800, gon)]

# ---------- Quan Âm nhiều tay (Chuẩn Đề) ở giữa ban Tam Bảo: đo trên ảnh chính diện chùa Keo ----------
def _dv(a):
    a = np.array(a, float)
    return a / (np.linalg.norm(a) + 1e-9)


def ban_tay(goc, huong, phap, co=.3, ben=1, vong_=True, k=1.0, an=False):
    """Một bàn tay: cổ tay ở goc, ngón duỗi theo huong, lòng quay về phap, co ngón chừng co; ben là phía ngón cái,
    k là cỡ, an là ấn ngón cái chạm ngón trỏ thành vòng."""
    g, h = np.array(goc, float), _dv(huong)
    n = np.array(phap, float)
    n = _dv(n - h * (n @ h))
    b = _dv(np.cross(h, n))
    c = g + h * .08 * k
    K = Nan(tuple(c - .15 * k), tuple(c + .15 * k), .0042 * max(1, k * .8))
    K.nuong = True
    K.min_ = .7
    K.kim = .3
    P = lambda dh, db=0.0, dn=0.0: tuple(g + (h * dh + b * db + n * dn) * k)
    for off in (-.024, 0, .024):
        K.ong([P(0, off * .5), P(.082, off)], [.021 * k, .016 * k], DA, .012 * k)
    K.ong([P(-.04), P(.015)], .027 * k, DA, .012 * k)
    for thu, (off, L) in enumerate(((.034, .088), (.012, .096), (-.0115, .09), (-.034, .07))):      # trỏ, giữa, nhẫn, út
        off *= ben
        if an and thu == 0:
            dinh = [P(.08, off), P(.108, off * 1.25, .022), P(.108, off * 1.35, .05), P(.092, ben * .056, .056)]
        else:
            dinh = [P(.08, off), P(.08 + L * .55, off * 1.1, co * L * .22), P(.08 + L * (1 - co * .18), off * 1.18, co * L * .68)]
        K.ong(dinh, [.0112 * k, .0094 * k, .0074 * k] + ([.007 * k] if len(dinh) > 3 else []), DA, .002 * k)
    if an:
        K.ong([P(.02, ben * .026), P(.052, ben * .056, .022), P(.09, ben * .056, .056)], [.016 * k, .011 * k, .0085 * k], DA, .006 * k)
    else:
        K.ong([P(.02, ben * .026), P(.062, ben * .056, .012), P(.103, ben * .056, .012 + co * .05)], [.016 * k, .011 * k, .0085 * k], DA, .006 * k)
    if vong_:
        K.ong([tuple(g + (h * -.012 + (b * math.cos(a) + n * math.sin(a)) * .031) * k) for a in np.linspace(0, 2 * PI, 28)], .0064 * k, VIEN, .001)
    return K


# ---------- Phổ Hiền cưỡi voi trắng (bên trái người xem), Văn Thù cưỡi sư tử xanh (bên phải) ----------
NGA_MAT = (244, 196, 118, 1)      # mặt sơn trắng ngà ngả vàng ấm, bóng (đèn trong điện làm màu nhạt hơn dễ thành xám)
VOI = (204, 188, 162, 1)
NGA_VOI = (236, 228, 206, 1)
LAM = (44, 112, 152, 1)          # khăn phủ lưng voi
SU = (30, 78, 76, 1)
BOM = (17, 50, 54, 1)
DEN_MAT = (22, 14, 10, 0)
DO_MOM = (168, 30, 20, 1)
KHAN_DO = (128, 26, 20, 1)
BOM_SANG = (38, 96, 92, 1)
NGA_MAT_SU = (214, 196, 158, 1)


def _yen(L, tam, r, x0, x1, mau):
    """Khăn yên phủ qua lưng con vật (thân là khối bầu dục tâm `tam`, bán trục `r`): mép sắc, viền vàng, tua ở gấu."""
    def p(x, t, ra=.026):
        q = math.sqrt(max(.05, 1 - ((x - tam[0]) / r[0]) ** 2))
        return np.array((x, tam[1] + (r[1] * q + ra) * math.cos(t), tam[2] + (r[2] * q + ra) * math.sin(t)))

    goc = lambda u: 1.88 + .16 * math.sin(PI * u)                   # gấu võng tròn ở giữa
    o = lambda u, v: p(x0 + u * (x1 - x0), (v * 2 - 1) * goc(u))
    L.tam(o, 13, 29, mau, .5, day=.012, ra=(0, 1, 0))
    for u in (0.0, 1.0):
        L.ong([p(x0 + u * (x1 - x0), t, .034) for t in np.linspace(-goc(u), goc(u), 30)], .017, VIEN, .85, canh=6, muot=1)
    for s in (-1, 1):
        L.ong([p(x0 + u * (x1 - x0), s * goc(u), .034) for u in np.linspace(0, 1, 16)], .018, VIEN, .85, canh=6, muot=1)
        L.ong([p(x0 + u * (x1 - x0), s * (goc(u) - .17), .032) for u in np.linspace(.09, .91, 14)], .008, VIEN, .8, canh=5, muot=1)
        for u in np.linspace(.1, .9, 8):
            a = p(x0 + u * (x1 - x0), s * goc(u), .03)
            L.ong([a, a + np.array((0, -.05, 0))], [.008, .016], VIEN, .75, canh=5, muot=1)
        g = p((x0 + x1) * .5, s * 1.42, .036)                           # bông hoa giữa khăn
        for k in range(8):
            a = k / 8 * 2 * PI
            L.hot(g + np.array((math.cos(a) * .05, math.sin(a) * .045, 0)), .019, VIEN, .85, det=.5)
        L.hot(g, .024, VIEN, .95, det=.6)


def voi():
    """Voi trắng nằm phủ khăn lam viền vàng, đầu ở phía +x ngoảnh ra; bốn chân gập liền thân, có khớp gối và móng."""
    import tuong_cd
    N = Nan((-1.0, -.02, -.52), (1.12, .84, .78), .0085)
    N.nuong = True
    N.min_ = .7
    N.min_xa = 1.0
    N.cau((-.1, .42, -.06), (.72, .36, .42), VOI, .05)
    N.cau((.64, .52, .2), (.27, .29, .27), VOI, .09)
    N.cau((.66, .68, .22), (.17, .12, .17), VOI, .08)
    N.ong(duong([(.74, .48, .42), (.84, .3, .56), (.78, .12, .62), (.64, .06, .64), (.56, .12, .64)]), [.105] * 14 + [.075] * 14 + [.055] * 14 + [.042] * 15, VOI, .03)
    for t in (.4, .33, .26, .2):                                   # nếp ngang trên vòi
        N.nep(N.dan([(.75, t + .012), (.81, t), (.88, t + .012)], 0.0, 8), .008, -.006)
    N.ong([(.44, .66, .34), (.34, .46, .43), (.46, .3, .42)], [.08, .16, .05], VOI, .02, det=.35)
    N.nep(N.dan([(.45, .64), (.37, .47), (.45, .33)], 0.0, 12), .016, -.012)
    N.cau((.84, .52, .02), (.045, .2, .17), VOI, .03, quay=.25)
    for s in (-1, 1):
        N.ong(duong([(.68 + s * .09, .36, .42), (.7 + s * .11, .24, .58), (.66 + s * .11, .24, .7)]), [.034] * 14 + [.024] * 14 + [.01] * 1, NGA_VOI, .006)
    for x in (.55, .82):
        z = .45 if x < .7 else .39
        N.cau((x, .575, z), (.022, .011, .016), DEN_MAT, .002)
        N.ong([(x - .055, .592, z), (x, .612, z + .012), (x + .05, .59, z)], .014, VOI, .008)
    for z in (1, -1):
        N.ong([(.32, .34, z * .22), (.5, .16, z * .36), (.74, .09, z * .36)], [.16, .11, .085], VOI, .05)       # chân trước: vai, gối, bàn
        N.ong([(-.54, .4, z * .2), (-.32, .18, z * .37), (-.56, .085, z * .4)], [.2, .125, .082], VOI, .06)      # chân sau: đùi, gối gập, bàn
    N.nep(N.dan([(-.74, .34), (-.58, .22), (-.4, .24), (-.24, .14)], 0.0, 14), .018, -.014)                    # ngấn đùi
    N.nep(N.dan([(.22, .34), (.34, .2), (.5, .17), (.62, .14)], 0.0, 14), .018, -.012)
    for x in (.62, -.46):
        N.nep(N.dan([(x - .015, .16), (x, .09), (x - .015, .02)], 0.0, 8), .01, -.008)                          # ngấn cổ chân
    N.ong([(-.76, .46, -.06), (-.9, .3, -.02), (-.92, .14, .04)], [.05, .028, .02], VOI, .02)
    N.cau((-.92, .11, .045), (.03, .055, .03), BOM, .01)

    def ve(L):
        _yen(L, (-.1, .42, -.06), (.72, .36, .42), -.46, .22, LAM)
        for z in (1, -1):
            for x, huong in ((.74, 1), (-.56, -1)):
                zc = z * (.36 if huong > 0 else .4)
                for i in (-1, 0, 1):                              # ba móng tròn ở đầu bàn chân
                    L.hot((x + huong * (.078 - .012 * abs(i)), .05, zc + i * .05), .027, NGA_VOI, det=.8)
        for x, z in ((.55, .45), (.815, .392)):                   # mắt hiền: tròng sẫm nhỏ dưới mí dày
            L.hot((x, .574, z + .012), .019, DEN_MAT, det=.6)
            L.ong([(x - .045, .583, z + .004), (x, .6, z + .024), (x + .042, .58, z + .002)], .011, VOI, canh=6, muot=3)
            L.ong([(x - .036, .562, z + .006), (x, .549, z + .018), (x + .034, .561, z + .004)], .007, VOI, canh=5, muot=3)

    return [(N, 5600, 2000), (tuong_cd.Luoi(ve), True, False)]


def su_tu():
    """Sư tử xanh sẫm nằm, đầu ở phía -x ngoảnh ra: bờm xoăn, mắt lồi dưới mày gờ, miệng há có nanh, chân đủ móng."""
    import tuong_cd
    N = Nan((-1.08, -.02, -.52), (1.08, 1.0, .72), .0085)
    N.nuong = True
    N.min_ = .7
    N.min_xa = 1.0
    N.cau((.12, .4, -.06), (.66, .33, .39), SU, .05)
    N.cau((-.38, .42, .06), (.28, .31, .31), SU, .1)              # ngực nở
    N.cau((-.6, .52, .2), (.3, .29, .27), SU, .08)
    N.cau((-.64, .44, .47), (.18, .1, .13), SU, .04)              # mõm
    N.cau((-.64, .285, .45), (.14, .055, .11), SU, .02)           # hàm dưới
    N.cau((-.64, .362, .575), (.14, .052, .1), DO_MOM, .004, cat=True)
    N.cau((-.64, .345, .49), (.11, .032, .075), DO_MOM, .004)     # lưỡi
    N.cau((-.64, .485, .585), (.062, .038, .038), BOM, .014)
    for s in (-1, 1):
        N.cau((-.64 + s * .11, .565, .43), (.07, .062, .045), SU, .02)
        N.ong([(-.64 + s * .025, .625, .47), (-.64 + s * .11, .665, .475), (-.64 + s * .21, .62, .4)], [.026, .037, .018], SU, .012)   # gờ mày
        N.ong([(-.62 + s * .24, .68, .2), (-.62 + s * .31, .81, .18)], [.07, .02], SU, .03)                       # tai
    for z in (1, -1):
        N.ong([(-.4, .36, z * .24), (-.53, .15, z * .39), (-.76, .085, z * .43)], [.15, .1, .082], SU, .05)       # chân trước duỗi
        N.ong([(.48, .38, z * .2), (.29, .18, z * .37), (.52, .08, z * .4)], [.2, .115, .078], SU, .06)            # chân sau gập
        for x, huong, zc in ((-.76, -1, z * .43), (.52, 1, z * .4)):
            for i in (-1.5, -.5, .5, 1.5):                                                                          # bốn ngón
                N.cau((x + huong * (.08 - .01 * abs(i)), .052, zc + i * .036), (.04, .036, .022), SU, .008)
    N.nep(N.dan([(.72, .34), (.56, .22), (.38, .24), (.24, .14)], 0.0, 14), .018, -.014)
    N.nep(N.dan([(-.24, .34), (-.36, .2), (-.52, .17), (-.64, .14)], 0.0, 14), .018, -.012)
    N.ong(duong([(.72, .42, -.04), (.94, .52, .0), (.94, .76, .02), (.78, .84, .02)]), [.07] * 14 + [.055] * 14 + [.04] * 15, SU, .025)

    def xoan(L, tam, r, quay, mau, w=.5):
        """Một lọn bờm xoắn ốc dựng nổi."""
        t = np.linspace(0, 1, 13)
        g = t * 5.0 * quay + 1.2
        P = [np.array(tam, float) + np.array((math.cos(a) * r * (1 - .75 * u), math.sin(a) * r * (1 - .75 * u), .03 * u)) for a, u in zip(g, t)]
        L.ong(P, [r * .36, r * .16], mau, w, canh=6, muot=1)

    def ve(L):
        _yen(L, (.12, .4, -.06), (.66, .33, .39), -.14, .5, KHAN_DO)
        tam = np.array((-.61, .52, .2))
        for so, bk, r, le, mau in ((15, .292, .064, 0, BOM), (13, .232, .045, .5, BOM_SANG)):                       # hai vòng bờm áp trên mặt đầu
            for i in range(so):
                a = (i + le) / so * 2 * PI
                x, y = tam[0] + math.cos(a) * bk, tam[1] + math.sin(a) * bk * .95
                if y < .4 and abs(x + .64) < .21:
                    continue
                q = 1 - ((x - tam[0]) / .31) ** 2 - ((y - tam[1]) / .3) ** 2
                xoan(L, (x, y, tam[2] + .27 * math.sqrt(max(.04, q)) + .006), r, 1 if math.cos(a) > 0 else -1, mau)
        for i in range(7):                                                                                          # lọn đuôi
            a = i / 7 * 2 * PI
            xoan(L, (.76 + math.cos(a) * .07, .855 + math.sin(a) * .06, .06), .045, 1, BOM)
        for s in (-1, 1):
            x = -.64 + s * .11
            L.hot((x, .561, .47), .033, VIEN, .95, det=.6)                                                          # tròng vàng như sơn son thếp
            L.hot((x, .56, .488), .024, NGA_MAT_SU, det=.6)
            L.hot((x - s * .003, .557, .501), .015, DEN_MAT, det=.6)
            L.ong([(x - .048, .562, .478), (x, .603, .492), (x + .048, .562, .478)], .013, BOM, .5, canh=6, muot=3)      # mí trên
            L.ong([(x - .045, .558, .478), (x, .527, .49), (x + .045, .558, .478)], .007, BOM, .5, canh=5, muot=3)
            L.ong([(-.64 + s * .022, .63, .505), (-.64 + s * .11, .688, .51), (-.64 + s * .215, .637, .43)], [.012, .022, .008], VIEN, .8, canh=6, muot=3)
            L.hot((-.64 + s * .024, .484, .622), .012, DEN_MAT, det=.6)                                               # lỗ mũi
            nx = -.64 + s * .085
            L.ong([(nx, .404, .578), (nx, .35, .592)], [.017, .002], NGA_VOI, canh=6, muot=1)                            # nanh trên
            L.ong([(nx - s * .02, .31, .545), (nx - s * .02, .355, .567)], [.013, .002], NGA_VOI, canh=6, muot=1)        # nanh dưới
        for i in range(-2, 3):
            L.hot((-.64 + i * .026, .397, .585), .012, NGA_VOI, det=.7)
        L.ong([(-.79, .4, .52), (-.72, .402, .582), (-.64, .41, .6), (-.56, .402, .582), (-.49, .4, .52)], .011, DO_MOM, .5, canh=5, muot=2)    # môi
        for z in (1, -1):
            for x, huong, zc in ((-.76, -1, z * .43), (.52, 1, z * .4)):
                for i in (-1.5, -.5, .5, 1.5):
                    g = np.array((x + huong * (.112 - .01 * abs(i)), .052, zc + i * .036))
                    L.ong([g, g + np.array((huong * .03, -.03, 0))], [.013, .002], NGA_VOI, canh=5, muot=1)

    return [(N, 6800, 2400), (tuong_cd.Luoi(ve), True, False)]


# tên -> hàm nặn; mỗi hàm trả [(khối, số tam giác gần, số tam giác xa), ...]
MAU = {'than_ngoi': than_ngoi, 'than_ngoi_phap': lambda: than_ngoi(True), 'dau_phat': dau_phat_, 'dau_tang': dau_tang, 'dau_mu': dau_mu, 'than_dung': than_dung, 
       'voi': voi, 'su_tu': su_tu}

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong_cd

MAU.update(tuong_cd.mau(sys.modules[__name__]))
import tuong_ban

MAU.update(tuong_ban.mau(sys.modules[__name__]))


def goi(cac, dich):
    head, P_, N_, C_, I_ = {}, [], [], [], []
    nv = ni = 0
    for ten, manh in cac:
        big = max(np.abs(v).max() for _, v, n, c, t in manh)
        s = float(big) / 32000
        parts = []
        for khuc, v, n, c, t in manh:
            seq = t.reshape(-1)
            _, first = np.unique(seq, return_index=True)
            order = seq[np.sort(first)]                       # đỉnh theo thứ tự dùng lần đầu
            moi = np.empty(len(v), int)
            moi[order] = np.arange(len(order))
            idx = moi[seq]
            assert len(order) < 65536, (ten, len(order))
            parts.append([khuc, [0, 0, 0], nv, len(order), ni, len(idx)])
            P_.append(np.round(v[order] / s).astype(int))
            N_.append(np.round(n[order] * 127).astype(int))
            C_.append(c[order].astype(int))
            I_.append(idx)
            nv += len(order)
            ni += len(idx)
        head[ten] = [s, parts]
    j = json.dumps(head, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    P_, N_, C_, I_ = np.concatenate(P_), np.concatenate(N_), np.concatenate(C_), np.concatenate(I_)
    dl = lambda a, t: np.diff(a, axis=0, prepend=a[:1] * 0).astype(t)
    raw = np.array([len(j), nv, ni], '<u4').tobytes() + j
    d = dl(P_, '<i2').astype('<u2')
    raw += b''.join((d[:, k] & 255).astype('u1').tobytes() + (d[:, k] >> 8).astype('u1').tobytes() for k in range(3))
    raw += b''.join(dl(N_, 'i1')[:, k].tobytes() for k in range(3)) + b''.join(dl(C_, 'u1')[:, k].tobytes() for k in range(4))
    ma = np.zeros(ni, '<u2')
    for _, parts in head.values():
        for q in parts:
            moi = 0
            for i in range(q[4], q[4] + q[5]):
                ma[i] = moi - I_[i]
                moi += I_[i] == moi
    raw += (ma & 255).astype('u1').tobytes() + (ma >> 8).astype('u1').tobytes()
    open(dich, 'wb').write(gzip.compress(raw, 9, mtime=0))
    print('Gói', nv, 'đỉnh', ni // 3, 'mặt', round(os.path.getsize(dich) / 1024), 'KB')


CHUA_DUNG = {'dau_tang', 'dau_mu'}      # đầu chưa dựng lên cảnh nào thì chưa gói, khỏi tải thừa


if __name__ == '__main__':
    BAN_BEN = {'than_duc_ong', 'quan_hau_1', 'quan_hau_2', 'quan_sau_1', 'quan_sau_2', 'quan_sau_3', 'than_thanh_hien', 'tieu_dong'}
    chon = sys.argv[1:] or list(MAU)
    nho = os.path.join(os.environ.get('TUONG_NHO') or os.path.join(os.path.dirname(__file__), '.tuong'))
    os.makedirs(nho, exist_ok=True)
    for ten in chon:
        khoi = MAU[ten]()
        manh = []
        for khuc, j in (('gan', 1), ('xa', 2)):
            ds = []
            for k in khoi:
                v, n, c, t = k[0].luoi(k[j])
                if getattr(k[0], 'hat', None):
                    hv, hn, hc, ht = num(k[0].hat, khuc == 'xa')
                    t = np.concatenate([t, ht + len(v)]); v, n, c = np.concatenate([v, hv]), np.concatenate([n, hn]), np.concatenate([c, hc])
                for phu, gan_, xa_ in getattr(k[0], 'phu', []):          # mảnh dựng riêng (tai), phóng cùng đầu
                    pv, pn, pc, pt = phu.luoi(gan_ if khuc == 'gan' else xa_)
                    t = np.concatenate([t, pt + len(v)]); v, n, c = np.concatenate([v, pv]), np.concatenate([n, pn]), np.concatenate([c, pc])
                if len(k) > 3:                  # phóng quanh một điểm (đầu tượng)
                    co, tam = k[3]
                    v = np.array(tam, np.float32) + (v - np.array(tam, np.float32)) * co
                    n = n / co
                    n = (n / np.linalg.norm(n, axis=1, keepdims=True)).astype(n.dtype)
                ds.append((v, n, c, t))
            goc_ = np.cumsum([0] + [len(d[0]) for d in ds])
            v, n, c = (np.concatenate([d[i] for d in ds]) for i in range(3))
            t = np.concatenate([d[3] + g for d, g in zip(ds, goc_)])
            manh.append((khuc, v, n, c, t))
            print(ten, khuc, len(v), 'đỉnh', len(t), 'mặt', flush=True)
        np.savez_compressed(os.path.join(nho, ten + '.npz'), **{f'{k}|{a}': b for k, v, n, c, t in manh for a, b in zip('vnct', (v, n, c, t))})
    cac = []
    for ten in MAU:
        f = os.path.join(nho, ten + '.npz')
        if os.path.exists(f):
            z = np.load(f)
            cac.append((ten, [(k, z[k + '|v'], z[k + '|n'], z[k + '|c'], z[k + '|t']) for k in ('gan', 'xa')]))
    # máy yếu chỉ tải bản thưa, khỏi kéo cả lưới dày
    cac = [x for x in cac if x[0] not in CHUA_DUNG]
    # mỗi khu một gói, cảnh tải lần lượt: Tam Bảo, rồi ban Đức Ông và Đức Thánh Hiền
    for tep, ds in (('chua-tuong', [x for x in cac if x[0] not in BAN_BEN]), ('chua-ban-ben', [x for x in cac if x[0] in BAN_BEN])):
        goi(cac=[(ten, manh[:1]) for ten, manh in ds], dich=os.path.join(GOC, 'art', '3d', tep + '.bin'))
        goi(cac=[(ten, manh[1:]) for ten, manh in ds], dich=os.path.join(GOC, 'art', '3d', tep + '-nhe.bin'))
