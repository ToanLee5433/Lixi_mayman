# Tượng và đồ thờ chùa Keo: nặn bằng trường khoảng cách (numpy + scikit-image), gói cùng khuôn với duxuan.bin.
#   python tuong.py [tên ...]          dựng và gói art/3d/chua-tuong.bin (chạy được mọi lúc, không cần Blender)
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
DA = (178, 78, 30, 2)      # mặt, tay thếp vàng phủ sơn, ngả đỏ đồng như ảnh
AO = (158, 62, 24, 2)      # áo
VIEN = (214, 124, 44, 2)    # nẹp áo, đồ trang sức
TOC = (186, 112, 40, 2)
MAT = (66, 28, 10, 0)
MOI = (132, 30, 16, 1)
NGOC = (196, 40, 22, 1)
SEN = (146, 20, 12, 1)      # cánh sen sơn son
SEN2 = (112, 14, 9, 1)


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
        nhan, so = ndimage.label(self.f < 0)                    # bỏ mảnh vụn rời do khoét rãnh
        if so > 1:
            co = ndimage.sum(np.ones_like(self.f), nhan, range(1, so + 1))
            vun = np.isin(nhan, 1 + np.nonzero(co < co.max() * .002)[0])
            self.f[vun] = self.v
        v, t, _, _ = measure.marching_cubes(self.f, 0.0, spacing=(self.v,) * 3)
        v = v.astype(np.float32)
        t = t.astype(np.int64)
        if len(t) > so_mat:
            v, t = fast_simplification.simplify(v, t.astype(np.int32), 1 - so_mat / len(t), agg=3 if so_mat > 10000 else 7)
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
        # mặt quay ra ngoài theo pháp tuyến
        q = v[t]
        fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        nguoc = (fn * n[t].sum(1)).sum(1) < 0
        t[nguoc] = t[nguoc][:, ::-1]
        return v + self.lo.astype(np.float32), n.astype(np.float32), c, t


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


# ---------- Đầu tượng Phật (dùng cho Tam Thế và Di Đà): mặt tròn đầy, mắt khép hờ nhìn xuống, môi mỉm, tai dài, tóc ốc ----------
def dau_phat(N, y, toc=True):
    """y là độ cao tâm đầu."""
    Y = lambda d: y + d
    N.cau((0, Y(0), 0), (.196, .232, .205), DA, .03)
    N.cau((0, Y(-.062), .012), (.176, .166, .19), DA, .04)
    N.cau((0, Y(-.168), .14), (.05, .036, .045), DA, .045)              # cằm
    for s in (-1, 1):
        N.cau((s * .085, Y(-.066), .126), (.074, .072, .062), DA, .05)   # má đầy
        N.cau((s * .078, Y(-.132), .078), (.076, .06, .08), DA, .055)    # hàm tròn
        # cung mày nổi, dài, cong
        N.ong(duong(dx(s, [(.014, Y(.05), .196), (.062, Y(.075), .194), (.11, Y(.073), .172), (.148, Y(.046), .142)])), .0036, DA, .026)
        # hốc mắt nông rồi mí mắt trên phủ xuống
        N.cau((s * .078, Y(.018), .216), (.056, .026, .022), DA, .026, cat=True)
        N.cau((s * .078, Y(.01), .166), (.052, .027, .038), DA, .014)
        N.ong(duong(dx(s, [(.032, Y(.007), .203), (.068, Y(-.004), .2075), (.105, Y(.002), .196), (.128, Y(.012), .18)])), .0046, MAT, .004)
        N.ong(duong(dx(s, [(.036, Y(.033), .199), (.078, Y(.038), .2), (.117, Y(.028), .182)])), .0035, DA, .008)
    # mũi thẳng, đầu mũi tròn, cánh mũi
    N.ong([(0, Y(.058), .199), (0, Y(-.012), .218), (0, Y(-.052), .235)], [.012, .017, .023], DA, .022)
    for s in (-1, 1):
        N.cau((s * .024, Y(-.062), .212), (.019, .016, .018), DA, .016)
        N.cau((s * .014, Y(-.078), .226), (.008, .005, .01), MAT, .004, son=True)
    # môi: dẹt và rộng, nhân trung, khe môi tối, khoé hơi nhếch
    N.cau((0, Y(-.118), .15), (.062, .04, .05), DA, .035)
    N.ong([(0, Y(-.08), .222), (0, Y(-.1), .206)], .004, DA, .006, cat=True)
    for s in (-1, 1):
        N.ong(duong(dx(s, [(0, Y(-.108), .206), (.016, Y(-.103), .206), (.034, Y(-.11), .198), (.056, Y(-.109), .18)])), [.0062] * 30 + [.0058 - .004 * i / 13 for i in range(13)], DA, .005, det=.6)
        N.ong(duong(dx(s, [(0, Y(-.108), .207), (.016, Y(-.103), .207), (.034, Y(-.11), .199), (.052, Y(-.109), .185)])), [.0086] * 30 + [.008 - .004 * i / 13 for i in range(13)], MOI, son=True, det=.9)
        N.ong(duong(dx(s, [(0, Y(-.126), .205), (.022, Y(-.123), .199), (.046, Y(-.112), .185)])), [.0078] * 14 + [.0075 - .005 * i / 14 for i in range(15)], DA, .006, det=.6)
        N.ong(duong(dx(s, [(0, Y(-.123), .206), (.022, Y(-.121), .2), (.044, Y(-.111), .187)])), [.01] * 14 + [.0095 - .005 * i / 14 for i in range(15)], MOI, son=True, det=.9)
        N.ong(duong(dx(s, [(0, Y(-.1165), .212), (.026, Y(-.1155), .205), (.06, Y(-.106), .182)])), .0036, MOI, .0015, cat=True)
        N.ong(duong(dx(s, [(0, Y(-.1165), .209), (.026, Y(-.1155), .202), (.058, Y(-.107), .181)])), .0048, MAT, .001, son=True)
    N.cau((0, Y(.096), .197), .0135, NGOC, .003)                            # bạch hào
    # cổ ba ngấn
    N.ong([(0, Y(-.13), -.012), (0, Y(-.33), -.02)], [.108, .125], DA, .03)
    for h in (-.2, -.245, -.29):
        r = .112 + (-.2 - h) * .06
        N.ong([(math.cos(a) * r, Y(h) - .012 * math.sin(a), math.sin(a) * r - .016) for a in np.linspace(0, 2 * PI, 40)], .0055, DA, .007, cat=True)
    # tai dài, vành tai, dái tai chảy
    for s in (-1, 1):
        N.cau((s * .205, Y(-.012), -.022), (.03, .098, .056), DA, .016, quay=s * -.35)
        N.ong(duong(dx(s, [(.198, Y(-.07), -.012), (.207, Y(-.14), -.002), (.202, Y(-.192), .006)])), [.024] * 14 + [.026] * 15, DA, .016)
        N.cau((s * .235, Y(.004), -.004), (.017, .054, .025), DA, .012, cat=True, quay=s * -.35)
        N.cau((s * .216, Y(-.15), .03), (.007, .022, .01), DA, .006, cat=True)
    if not toc:
        return
    # tóc: mũ tóc ôm trán cao, nhô nhục kế, phủ tóc xoắn ốc
    def chan_toc(x, z):   # độ cao đường chân tóc theo vị trí quanh đầu
        a = np.arctan2(x, z)
        return y + np.interp(np.abs(a), [0, .6, 1.15, 1.45, 2.0, PI], [.128, .122, .07, .045, -.07, -.12])

    def mu_toc(x, yy, z):
        e = np.sqrt((x / .208) ** 2 + ((yy - y - .03) / .226) ** 2 + ((z + .012) / .216) ** 2)
        return np.maximum((e - 1) * .21, chan_toc(x, z) - yy)

    N.them((-.22, y - .15, -.24), (.22, y + .27, .22), mu_toc, TOC, .008)
    N.cau((0, Y(.238), -.018), (.108, .085, .11), TOC, .02)                  # nhục kế
    for tam, rad, n, rc in [((0, y + .03, -.012), (.208, .226, .216), 420, .0215), ((0, y + .238, -.018), (.106, .085, .108), 90, .02)]:
        for i in range(n):
            cy = 1 - (i + .5) / n * 2
            rr = math.sqrt(1 - cy * cy)
            a = i * 2.399963
            p = (tam[0] + rad[0] * rr * math.sin(a), tam[1] + rad[1] * cy, tam[2] + rad[2] * rr * math.cos(a))
            if p[1] < float(chan_toc(np.float64(p[0]), np.float64(p[2]))) + .012:
                continue
            if n < 100 and p[1] < y + .222:
                continue
            N.cau(p, rc, TOC, .004)
    N.cau((0, Y(.338), -.018), (.026, .03, .026), VIEN, .006)


# ---------- Tam Thế: ba vị ngồi kiết già, áo phủ hai vai mở ngực, dải buộc, chuỗi anh lạc, hai tay kết ấn thiền ----------
def tam_the():
    N = Nan((-.86, -.06, -.52), (.86, 1.4, .66), .0068)
    D = Nan((-.26, 1.2, -.27), (.26, 1.94, .27), .0038)
    dau_phat(D, 1.575)
    # đùi, gối, cẳng chân bắt chéo, vạt áo trải trước
    N.cau((0, .14, .03), (.6, .155, .4), AO, .05)
    for s in (-1, 1):
        N.cau((s * .55, .15, .17), (.23, .145, .25), AO, .06, quay=s * .45)
        N.ong([(s * .17, .24, -.06), (s * .54, .17, .17)], [.19, .13], AO, .07)
        N.ong(duong([(s * .66, .12, .27), (s * .34, .13, .42), (-s * .06, .14, .43)]), [.1] * 14 + [.1 - .045 * i / 14 for i in range(15)], AO, .04)
    N.cau((0, .075, .36), (.46, .085, .16), AO, .06)
    N.ong(duong([(-.74, .04, .22), (-.42, .022, .47), (0, .018, .55), (.42, .022, .47), (.74, .04, .22)]), .017, VIEN, .008)
    for s in (-1, 1):   # nếp chảy ra hai gối
        for i, (x0, z0) in enumerate([(.64, .33), (.72, .22), (.76, .08)]):
            N.ong(duong(dx(s, [(x0 - .1, .29 - i * .01, z0 - .05), (x0, .19, z0 + .02), (x0 - .04, .06, z0)])), .0085, AO, .014)
    # thân
    N.cau((0, .35, -.03), (.34, .25, .27), AO, .08)
    N.ong([(0, .38, -.04), (0, .94, -.045)], [.255, .29], AO, .09, det=.74)
    N.cau((0, .93, -.025), (.335, .25, .2), AO, .07)
    N.ong([(-.31, 1.055, -.05), (.31, 1.055, -.05)], .138, AO, .09, det=.86)
    for s in (-1, 1):
        N.ong([(0, 1.24, -.05), (s * .34, 1.075, -.05)], [.08, .13], AO, .08, det=.85)
    # khoảng ngực mở: khoét nhẹ, lót áo trong và da cổ
    N.cau((0, .93, .235), (.165, .34, .085), AO, .025, cat=True)
    N.cau((0, 1.1, .06), (.13, .11, .11), DA, .03)
    N.son((-.14, .98, .06), (.14, 1.25, .24), lambda x, y, z: (np.abs(x) - (y - .96) * .5), DA)
    for s in (-1, 1):   # nẹp áo ngoài: hai dải to từ vai buông xuống lòng
        ve = duong(dx(s, [(.105, 1.22, .095), (.168, 1.06, .175), (.19, .86, .185), (.17, .66, .21), (.13, .5, .25)]))
        N.ong([(x, yy, z - .02) for x, yy, z in ve], .034, AO, .022, det=.4)
        N.ong([(x - s * .024, yy, z - .006) for x, yy, z in ve], .0065, VIEN, .006)
        N.ong([(x + s * .036, yy, z - .014) for x, yy, z in ve], .006, AO, .012, cat=True)
    # áo trong: cổ tròn, dải thắt ngang, nút và hai dải rủ
    N.ong(N.dan([(-.15, .73), (0, .715), (.15, .73)], .004), .018, VIEN, .008)
    z0 = N.truoc(0, .712)
    N.cau((0, .712, z0 + .008), (.036, .028, .022), VIEN, .008)
    for s in (-1, 1):
        N.cau((s * .044, .72, N.truoc(s * .044, .72) + .006), (.032, .018, .016), VIEN, .006)
        N.ong(N.dan(dx2(s, [(.008, .7), (.03, .6), (.026, .52)]), .004), .011, VIEN, .006, det=.7)
        for ax in (.075, .12):
            N.ong(N.dan(dx2(s, [(ax, .705), (ax * .92, .6), (ax * .7, .5)]), -.002), .007, AO, .012)
    # chuỗi anh lạc trước ngực
    chuoi = N.dan([(-.118, 1.14), (-.085, 1.02), (0, .945), (.085, 1.02), (.118, 1.14)], .007, 12)
    for i in range(0, len(chuoi), 2):
        N.cau(chuoi[i], .012, VIEN, .003)
    zc = N.truoc(0, .912)
    N.cau((0, .912, zc + .006), (.034, .034, .016), VIEN, .006)
    for i in range(6):
        a = i * PI / 3
        N.cau((math.cos(a) * .043, .912 + math.sin(a) * .043, zc + .002), .012, VIEN, .004)
    N.cau((0, .912, zc + .022), .011, NGOC, .002)
    for x in (-.022, 0, .022):
        N.ong(N.dan([(x, .87), (x * 1.5, .815)], .002), .007, VIEN, .003)
    # tay: vai, khuỷu, cẳng tay đưa vào lòng, ống tay rộng rủ xuống đùi
    for s in (-1, 1):
        N.ong([(s * .36, 1.04, -.05), (s * .45, .82, -.035), (s * .475, .63, 0)], [.118, .112, .112], AO, .05)
        N.ong([(s * .47, .6, .01), (s * .33, .47, .2), (s * .18, .41, .31)], [.118, .094, .062], AO, .04)
        N.ong([(s * .46, .68, -.04), (s * .52, .46, .04), (s * .5, .31, .13)], [.1, .14, .15], AO, .07, det=.82)
        N.ong(duong(dx(s, [(.17, .45, .33), (.3, .37, .36), (.44, .27, .33), (.6, .27, .18)])), .012, AO, .02)
        # nếp ống tay chảy từ vai
        for ds in ([(.34, 1.13, .09), (.43, .9, .115), (.47, .68, .125), (.4, .52, .23)],
                   [(.42, 1.1, .03), (.525, .85, .04), (.575, .62, .07), (.55, .4, .2)],
                   [(.46, 1.04, -.06), (.57, .8, -.06), (.64, .55, -.02), (.65, .33, .1)]):
            N.ong(duong(dx(s, ds)), .0095, AO, .02)
        N.cau((s * .165, .41, .34), (.06, .036, .05), DA, .016, quay=s * -.5)      # cổ tay
    for s in (-1, 1):   # tà áo buông giữa tay và thân
        N.ong([(s * .33, .98, -.08), (s * .39, .66, -.07), (s * .43, .36, -.02)], [.105, .13, .17], AO, .08, det=.75)
    N.ong(duong([(-.52, .3, -.14), (0, .34, -.22), (.52, .3, -.14)]), .13, AO, .09)
    for s in (-1, 1):
        N.cau((s * .38, .38, .0), (.22, .2, .2), AO, .08)
    for s in (-1, 1):
        # rãnh trên vai và cánh tay
        for ds in ([(.27, 1.16, .075), (.37, .93, .12), (.43, .7, .13), (.35, .55, .22)],
                   [(.37, 1.14, .045), (.48, .88, .075), (.53, .65, .105), (.48, .44, .24)],
                   [(.44, 1.08, -.01), (.55, .82, -.005), (.61, .58, .04), (.58, .37, .19)]):
            N.ong(duong(dx(s, ds)), .0085, AO, .04, cat=True)
        # nếp khuỷu vòng cung
        for i, yy in enumerate((.66, .57, .48)):
            N.ong(duong(dx(s, [(.34 - i * .02, yy + .06, .14 + i * .03), (.47, yy - .02, .13 + i * .03), (.61 - i * .01, yy + .06, -.01 + i * .03)])), .012, AO, .04, cat=True)
        # nếp lòng áo phủ chân: vòng cung đồng tâm từ tay xuống
        for r, yy in ((.28, .19), (.48, .14)):
            ve = N.dan(dx2(s, [(.0, yy - .075), (r * .55, yy - .05), (r, yy + .025)]), -.004)
            N.ong(ve, .01, AO, .03, cat=True)
            ve = N.dan(dx2(s, [(.0, yy - .045), (r * .55, yy - .02), (r, yy + .055)]), -.002)
            N.ong(ve, .0085, AO, .014)
    # ấn thiền: tay phải đặt trên tay trái, ngửa lòng, hai ngón cái chạm đầu
    for lop, s, yy in ((0, 1, .352), (1, -1, .388)):
        N.cau((s * .045, yy, .385), (.098, .022, .062), DA, .012)
        for i in range(4):
            z = .352 + i * .03
            N.ong(duong([(s * .04, yy + .004, z), (-s * .04, yy + .004, z + .004), (-s * (.118 - i * .006), yy + .012, z)]), [.0135] * 14 + [.0128 - .003 * j / 14 for j in range(15)], DA, .004)
    for s in (-1, 1):
        N.ong(duong([(s * .112, .39, .36), (s * .078, .45, .378), (s * .03, .482, .39), (s * .006, .487, .39)]), [.021] * 14 + [.018] * 14 + [.015] * 15, DA, .008)
    # lòng bàn chân phải lộ ngửa trong thế kiết già
    N.cau((-.25, .27, .34), (.115, .036, .058), DA, .012, quay=-.35, nghieng=.15)
    for i in range(5):
        N.cau((-.34 - i * .004, .272 - i * .002, .30 + i * .024), (.024 - i * .002, .018, .012), DA, .003, quay=-.35)
    return [(N, 26000, 6000), (D, 18000, 3200, (1.17, (0, 1.27, -.012)))]


# ---------- Đài sen: lõi bầu dục, hai lớp cánh lớn đầu nhọn sơn son, viền vàng ----------
def dai_sen():
    N = Nan((-1.0, -.56, -.72), (1.0, .045, .76), .008)
    RX, RZ, Z = .77, .55, .03

    def loi(x, y, z):
        co = np.clip((y + .5) / .5, 0, 1)
        r = .82 + .14 * co
        d = (np.sqrt((x / (RX * r)) ** 2 + ((z - Z) / (RZ * r)) ** 2) - 1) * RZ * r
        return np.maximum(d, np.maximum(y + .005, -.5 - y))

    N.them((-RX, -.5, Z - RZ), (RX, 0, Z + RZ), loi, SEN2, .01)
    for ya, xo, n, lech in ((-.25, .0, 14, 0), (-.47, .07, 14, .5)):
        for i in range(n):
            a = (i + lech) / n * 2 * PI
            nx, nz = math.sin(a) / RX, math.cos(a) / RZ
            l = math.hypot(nx, nz)
            nx, nz = nx / l, nz / l                    # pháp tuyến ngoài của bầu dục
            tx, tz = nz, -nx
            px, pz = math.sin(a) * RX * (.9 + xo * .5), Z + math.cos(a) * RZ * (.9 + xo * .5)
            rong = math.hypot(RX * math.cos(a), RZ * math.sin(a)) * PI / n * .9

            def diem(u, v, r=0, ra=.0):
                ho = .02 + .085 * v * v + ra          # cánh cong ra ở đầu
                return (px + tx * u + nx * (ho + r), ya + v * .235, pz + tz * u + nz * (ho + r))

            bo = [(0, 0), (.62, .04), (.96, .26), (.98, .52), (.78, .78), (.38, .95), (0, 1.03)]
            for s in (-1, 1):
                N.ong(duong([diem(s * u * rong, v, ra=.012) for u, v in bo], 5), .0105, SEN, .01)
                N.ong(duong([diem(s * u * rong * .62, .1 + v * .68, ra=.012) for u, v in bo], 4), .007, SEN, .008)
            for v, w, day in ((.16, .68, .048), (.36, .84, .047), (.55, .72, .039), (.72, .46, .029), (.86, .22, .019)):
                N.ong([diem(-w * rong, v), diem(0, v, .012), diem(w * rong, v)], day, SEN, .03)
            N.ong([diem(0, .1, .04), diem(0, .6, .05), diem(0, .99, .03)], [.016, .012, .006], SEN, .02)
    for y, r, m in ((-.012, 1.0, VIEN), (-.505, .99, VIEN)):
        N.ong([(math.sin(a) * RX * r, y, Z + math.cos(a) * RZ * r) for a in np.linspace(0, 2 * PI, 80)], .02, m, .004)
    return [(N, 12000, 3600)]


# tên -> hàm nặn; mỗi hàm trả [(khối, số tam giác gần, số tam giác xa), ...]
MAU = {'tam_the': tam_the, 'dai_sen': dai_sen}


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


if __name__ == '__main__':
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
                if len(k) > 3:                  # phóng quanh một điểm (đầu tượng)
                    co, tam = k[3]
                    v = np.array(tam, np.float32) + (v - np.array(tam, np.float32)) * co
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
    goi(cac, os.path.join(GOC, 'art', '3d', 'chua-tuong.bin'))
