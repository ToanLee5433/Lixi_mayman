# Thích Ca sơ sinh và khám Cửu Long (chùa Keo, đặt giữa toà Ống Muống).
#   python tools/art3d/tuong_so_sinh.py      -> art/3d/chua-so-sinh.bin và chua-so-sinh-nhe.bin
# Nguồn, chỉ để đối chiếu, không đưa vào kho:
#   - Ảnh hồ sơ chụp thẳng, pho không mặc áo, có thước (banquanlyditichhy.vn, 2026): pho, đường bao khám, đài sen.
#   - Ảnh TTXVN đăng 11/2026: E1 sườn trái người xem, B2 sườn phải, E0 mặt trước gần, E3 đầu rồng đỉnh, E2 đài sen.
# Cửu Long là chín rồng: bốn con mỗi sườn và con ở đỉnh. Đầu, khúc thân thấy ở mặt trước là của tám con sườn.
# Phần trong tệp: kham_than, kham_mat, kham_vien, rong_net (chỉ bản đẹp), toa_sen, so_sinh_dau, so_sinh_chan,
#   so_sinh_ao (áo khoác, như ở chùa) và so_sinh_than (mình trần đóng khố, lớp dưới).
#   so_sinh_ao và so_sinh_than THAY NHAU, không hiện cùng lúc: tay giơ sẽ xuyên qua áo.
# Toạ độ: y hướng lên, khám nhìn về +z, gốc ở tâm đáy đài sen. Cả cụm cao chừng 2.05 đơn vị.
# Tượng cao 0,39 m (hồ sơ Ban Quản lý, chưa rõ đo từ đâu tới đâu). Tính từ chân tới đỉnh đầu thì 1 đơn vị ~ 0,32 m.
# Cỡ khám và đài sen suy theo tỉ lệ ảnh, CHƯA có số đo.
# Chỗ CHƯA có ảnh để trơn hoặc làm giản: lưng khám, đáy, lòng khám phía sau, lưng tượng.
import copy
import math
import os
import sys

import numpy as np
from scipy import ndimage
from scipy.spatial import cKDTree
from skimage import measure
import fast_simplification

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong
from tuong import Nan, duong, goi

PI = math.pi
GOC = tuong.GOC

# (r, g, b, hạng): 0 mờ, 1 sơn bóng, 2 thếp vàng (xem xuan-chua.js)
SON = np.array((104, 15, 18), float)        # sơn son cánh sen, thân khám
SON_SAM = np.array((48, 7, 9), float)       # khe sâu
THEP = np.array((108, 30, 9), float)       # thếp đã ngả đồng
THEP_SANG = np.array((206, 104, 26), float)  # gờ còn sáng
THEP_KHE = np.array((58, 7, 7), float)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ====================================================================== bản đồ độ nổi
class Noi:
    """Lưới độ nổi trong mặt phẳng (u, v), đơn vị cảnh. Mỗi nét chạm lấy max nên chồng lớp như gỗ khắc."""

    def __init__(self, u0, u1, v0, v1, o=.0028):
        self.o, self.u0, self.v0 = o, u0, v0
        self.nu, self.nv = int((u1 - u0) / o) + 2, int((v1 - v0) / o) + 2
        self.h = np.zeros((self.nv, self.nu), np.float32)      # độ nổi
        self.vang = np.zeros((self.nv, self.nu), np.float32)   # 0 sơn son, 1 thếp
        self.toi = np.zeros((self.nv, self.nu), np.float32)    # vệt thẫm trong nét khắc
        self.tf = lambda p: p
        self.ty = 1.0
        self.net3 = []                                          # mắt, mày, khe miệng dựng thành khối riêng

    ve = None                                                   # dict đường nét cho bóng rồng bản nhẹ
    ghi_dao = False

    def dau_bong(self, diem):
        """Chỗ đặt một đầu rồng: gốc, điểm về phía mõm, điểm phía trên."""
        self.ve['dau'].append([np.array(self.tf(p)[:2], float) for p in diem])

    def nguon(self, tf, ty):
        """Đặt phép đổi từ toạ độ ảnh nguồn sang (u, v); ty là đơn vị cảnh trên một điểm ảnh."""
        self.tf, self.ty = tf, ty

    def _o(self, lo, hi):
        i0, j0 = max(0, int((lo[0] - self.u0) / self.o) - 2), max(0, int((lo[1] - self.v0) / self.o) - 2)
        i1, j1 = min(self.nu, int((hi[0] - self.u0) / self.o) + 3), min(self.nv, int((hi[1] - self.v0) / self.o) + 3)
        if i1 <= i0 or j1 <= j0:
            return None
        U, V = np.meshgrid(self.u0 + np.arange(i0, i1) * self.o, self.v0 + np.arange(j0, j1) * self.o)
        return (slice(j0, j1), slice(i0, i1)), U, V

    def _dat(self, s, h, vang=1.0, toi=None):
        co = h > 1e-4
        tren = co & (h > self.h[s])
        self.h[s] = np.where(tren, h, self.h[s])
        self.vang[s] = np.where(tren, vang, self.vang[s])
        self.toi[s] = np.where(tren, 0 if toi is None else toi, self.toi[s])

    def _doc(self, diem, rong, muot=10):
        """Đường cong qua các điểm nguồn -> điểm (u, v) và nửa bề rộng dọc đường."""
        P = np.array([self.tf(p) for p in diem], float)
        P = np.array([q[:2] for q in duong([(a, b, 0) for a, b in P], muot)])
        r = np.array(rong if np.ndim(rong) else [rong, rong], float) * self.ty
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        R = np.interp(t / t[-1], np.linspace(0, 1, len(r)), r)
        return P, R, t

    def _toi_duong(self, P, R, t):
        """Với mỗi ô quanh đường: (lát, khoảng cách/bề rộng, quãng dọc đường, lệch ngang có dấu)."""
        m = R.max() + self.o
        q = self._o(P.min(0) - m, P.max(0) + m)
        if not q:
            return None
        s, U, V = q
        best = np.full(U.shape, 9e9)
        dai = np.zeros(U.shape)
        ngang = np.zeros(U.shape)
        for k in range(len(P) - 1):
            a, ab = P[k], P[k + 1] - P[k]
            l2 = max(float(ab @ ab), 1e-12)
            X, Y = U - a[0], V - a[1]
            tt = np.clip((X * ab[0] + Y * ab[1]) / l2, 0, 1)
            d = np.hypot(X - tt * ab[0], Y - tt * ab[1])
            r = R[k] + (R[k + 1] - R[k]) * tt
            e = d / np.maximum(r, 1e-6)
            hon = e < best
            best = np.where(hon, e, best)
            dai = np.where(hon, t[k] + tt * math.sqrt(l2), dai)
            cr = (ab[0] * Y - ab[1] * X) / math.sqrt(l2)
            ngang = np.where(hon, np.sign(cr) * d / np.maximum(r, 1e-6), ngang)
        return s, best, dai, ngang

    # ---------- các nét ----------
    def gan(self, diem, rong, cao, nen=0.0, vang=1.0):
        """Gân tròn (râu, mép, viền)."""
        q = self._toi_duong(*self._doc(diem, rong))
        if q:
            s, e, _, _ = q
            self._dat(s, np.where(e < 1, nen + cao * np.sqrt(np.clip(1 - e * e, 0, 1)), 0), vang)

    def rau(self, diem, rong, cao, nen=0.0):
        """Râu, ria lượn sóng: gân tròn có một rãnh chạy giữa."""
        q = self._toi_duong(*self._doc(diem, rong))
        if q:
            s, e, _, ng = q
            h = nen + cao * np.sqrt(np.clip(1 - e * e, 0, 1)) - cao * .28 * np.exp(-(ng / .16) ** 2)
            self._dat(s, np.where(e < 1, h, 0), 1, np.exp(-(ng / .14) ** 2) * .6)

    def lua(self, diem, rong, cao, nen=0.0):
        """Lưỡi đao mác (tia lửa) nhọn: gốc rộng, ngọn nhọn, sống nổi và hai đường khắc."""
        if self.ghi_dao and np.max(rong) * self.ty >= .019:
            self.ve['lua'].append([tuple(self.tf(p)[:2]) for p in diem])
        w = rong * 1.18
        P, R, t = self._doc(diem, [w * .72, w, w * .82, w * .5, w * .06])
        L = t[-1]
        if L > 7 * R.max():                                   # lưỡi dài thì uốn hai nhịp
            d = np.gradient(P, axis=0)
            d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-12
            P = P + np.stack([-d[:, 1], d[:, 0]], 1) * (R.max() * .55 * np.sin(t / L * 4 * PI) * np.sin(t / L * PI))[:, None]
        q = self._toi_duong(P, R, t)
        if q:
            s, e, dai, ng = q
            h = nen + cao * (.55 * np.sqrt(np.clip(1 - e * e, 0, 1)) + .45 * np.clip(1 - np.abs(ng), 0, 1))
            ranh = np.exp(-((np.abs(ng) - .42) / .1) ** 2)
            self._dat(s, np.where(e < 1, h - cao * .2 * ranh, 0), 1, ranh * .55)

    def ghi(self, diem, loai):
        self.net3.append((loai, [tuple(self.tf(p)) for p in diem], self.ty))

    def khac(self, diem, rong, sau):
        """Đường khắc sâu (miệng há, viền mắt, lỗ mũi): hạ độ nổi và để đọng nước sơn sẫm."""
        q = self._toi_duong(*self._doc(diem, rong))
        if q:
            s, e, _, _ = q
            u = np.clip(1 - e * e, 0, 1)
            self.h[s] = np.where(u > 0, np.maximum(self.h[s] - sau * np.sqrt(u), np.minimum(self.h[s], .006)), self.h[s])
            self.toi[s] = np.maximum(self.toi[s], np.clip(u * 1.6, 0, 1))

    def khoi(self, tam, rx, ry, quay, cao, nen=0.0, vang=1.0, det=2.0):
        """Khối bầu (trán, má, mũi, u mắt). quay tính theo độ, ngược chiều kim đồng hồ trên ảnh."""
        c = np.array(self.tf(tam), float)
        ax = np.array(self.tf((tam[0] + math.cos(math.radians(quay)) * 100, tam[1] - math.sin(math.radians(quay)) * 100))) - c
        ax /= np.linalg.norm(ax)
        a_, b_ = rx * self.ty, ry * self.ty
        m = max(a_, b_)
        q = self._o(c - m, c + m)
        if q:
            s, U, V = q
            X, Y = U - c[0], V - c[1]
            p, r = X * ax[0] + Y * ax[1], -X * ax[1] + Y * ax[0]
            e = np.sqrt((p / a_) ** 2 + (r / b_) ** 2)
            self._dat(s, np.where(e < 1, nen + cao * np.clip(1 - e ** det, 0, 1) ** (1 / det), 0), vang)

    def mat(self, tam, r, cao, nen):
        """Mắt rồng lồi: tròng tròn trong hốc có vành."""
        self.khoi(tam, r * 1.9, r * 1.55, 0, cao * .35, nen)
        self.gan([(tam[0] + math.cos(a) * r * 1.45, tam[1] + math.sin(a) * r * 1.2) for a in np.linspace(0, 2 * PI, 14)], r * .38, cao * .4, nen + cao * .3)
        self.khoi(tam, r, r, 0, cao, nen + cao * .25)

    def xoan(self, tam, r, rong, cao, nen=0.0, dau=0.0, chieu=1, vong=1.6):
        """Cụm mây xoắn."""
        ds = []
        for t in np.linspace(0, 1, 22):
            a = math.radians(dau) + chieu * t * vong * 2 * PI
            rr = r * (1 - .78 * t)
            ds.append((tam[0] + math.cos(a) * rr, tam[1] - math.sin(a) * rr))
        self.gan(ds, [rong, rong * .85, rong * .45], cao, nen)

    def than(self, diem, rong, cao, nen=0.0, bung=1):
        """Thân rồng: gờ tròn phủ vảy xếp lớp, một bên là yếm bụng có đốt ngang."""
        P, R, t = self._doc(diem, rong)
        q = self._toi_duong(P, R, t)
        if not q:
            return
        s, e, dai, ng = q
        ng = ng * bung
        if self.ve is not None and not self.ve.get('tay'):
            self.ve['than'].append((P, R, t, bung))
        co = self.ty
        buoc, cot = rong[0] * .40 * co if np.ndim(rong) else rong * .40 * co, .36
        h = nen + cao * np.clip(1 - e ** 2.6, 0, 1) ** .45
        # vảy: ba hàng so le, mỗi vảy một gờ cong
        vay = np.zeros(e.shape)
        vien = np.zeros(e.shape)
        for k, hang in enumerate((-.14, .24, .62)):
            lech = (k % 2) * .5
            a = ((dai / buoc + lech) % 1 - .5) * 2
            b = (ng - hang) / (cot * .62)
            d = np.sqrt(np.maximum(a - .55 * b * b, -1.4) ** 2 + b * b)
            trong = np.abs(ng - hang) < cot * .6
            vay = np.where(trong, np.maximum(vay, np.clip(1 - d * d, 0, 1)), vay)
            vien = np.where(trong, np.maximum(vien, np.exp(-((d - .95) / .2) ** 2)), vien)
        yem = ng < -.44
        dot = .5 + .5 * np.cos(dai / (buoc * .62) * 2 * PI)
        h = np.where(yem, h - cao * .3 * (1 - dot ** .5), h + cao * .22 * vay - cao * .12 * vien)
        h = h - cao * .35 * np.exp(-((ng + .42) / .07) ** 2)          # rãnh phân bụng và lưng
        toi = np.where(yem, (1 - dot) * .45, vien * .55) + np.exp(-((ng + .42) / .07) ** 2) * .5
        self._dat(s, np.where(e < 1, h, 0), 1, toi)

    def via(self, diem, n, r, cao, nen=0.0):
        """Viền bờm, mây: chuỗi múi tròn dọc một đường."""
        P, _, t = self._doc(diem, 1, 16)
        for k in range(n):
            x = (k + .5) / n * t[-1]
            p = np.array((np.interp(x, t, P[:, 0]), np.interp(x, t, P[:, 1])))
            q = self._o(p - r * self.ty, p + r * self.ty)
            if q:
                s, U, V = q
                e = np.hypot(U - p[0], V - p[1]) / (r * self.ty)
                self._dat(s, np.where(e < 1, nen + cao * np.sqrt(np.clip(1 - e * e, 0, 1)), 0), 1)

    def vuot(self, goc, huong, dai, cao, nen=0.0):
        """Bàn chân rồng bốn vuốt cong. huong tính theo độ."""
        a0 = math.radians(huong)
        self.khoi(goc, dai * .36, dai * .28, huong, cao, nen)
        for i, lech in enumerate((-.85, -.3, .25, .95)):
            a = a0 + lech
            b = a + (.55 if lech < .5 else -.6)
            p1 = (goc[0] + math.cos(a) * dai * .55, goc[1] - math.sin(a) * dai * .55)
            p2 = (p1[0] + math.cos(b) * dai * .5, p1[1] - math.sin(b) * dai * .5)
            self.gan([goc, p1, p2], [dai * .16, dai * .11, dai * .01], cao * .85, nen + cao * .15)

    def xong(self):
        h = ndimage.gaussian_filter(self.h, .7)
        # khe sâu tối, gờ nhô sáng: nướng sẵn vào màu đỉnh
        to = ndimage.gaussian_filter(self.h, 4.5)
        nho = ndimage.gaussian_filter(self.h, 1.6)
        self.khe = np.clip((to - h) / .0055, 0, 1).astype(np.float32)
        self.go = np.clip((nho - to) / .005, 0, 1).astype(np.float32)
        self.h = h
        self.vang = ndimage.gaussian_filter(self.vang, .6)
        self.toi = ndimage.gaussian_filter(self.toi, .6)
        return self

    def lay(self, ten, u, v):
        g = getattr(self, ten)
        return ndimage.map_coordinates(g, [(v - self.v0) / self.o, (u - self.u0) / self.o], order=1, mode='constant')

    def mau(self, u, v, nen=SON, hang_nen=1):
        """Màu đỉnh (r, g, b, hạng) tại các điểm (u, v)."""
        vang = self.lay('vang', u, v) * smooth(.004, .013, self.lay('h', u, v))
        khe, go, toi = self.lay('khe', u, v), self.lay('go', u, v), self.lay('toi', u, v)
        lg = tuong.loang(np.stack([u * 1.7, v * 1.7, u + v], 1))
        cao = smooth(.010, .072, self.lay('h', u, v))
        vg = THEP + (THEP_SANG - THEP) * np.clip(go * 1.2 + .55 * lg + .35 * cao - .2, 0, 1)[:, None]
        vg = vg * (.64 + .44 * cao)[:, None]
        vg = vg + (THEP_KHE - vg) * np.clip(khe * .9 + toi, 0, 1)[:, None]
        sn = nen + (SON_SAM - nen) * np.clip(khe * .45, 0, 1)[:, None]
        sn = sn * (1 + .10 * lg)[:, None]
        la_vang = vang > .5
        c = np.empty((len(u), 4))
        c[:, :3] = np.where(la_vang[:, None], vg, sn)
        c[:, 3] = np.where(la_vang, 2, hang_nen)
        return c


# ====================================================================== đồ nét hai sườn
def dau_suon(M, x, y, k, nen, c):
    """Đầu rồng nhìn nghiêng ở sườn khám (quay ra trước = sang phải trên ảnh E1), neo tại u mắt.

    c chỉnh từng đầu theo ảnh: tran (góc trán), mui, ria (đường râu), bom (các lưỡi bờm)."""
    P = lambda dx_, dy_: (x + dx_ * k, y + dy_ * k)
    M.dau_bong([P(-10, 0), P(90, 0), P(-10, -100)])
    for ngon, w in c['bom']:                                     # bờm bay ra sau
        goc = P(-20, ngon[1] * .45)
        giua = ((goc[0] + x + ngon[0] * k) / 2, (goc[1] + y + ngon[1] * k) / 2 + c.get('vong', 8) * k)
        M.lua([goc, giua, P(*ngon)], w * k, .022, nen)
    for i, (dx_, dy_) in enumerate(((-178, -44), (-196, 18), (-150, 58), (-96, -76), (-128, -38))):
        M.lua([P(-30, dy_ * .3), P(dx_ * .6, dy_ * .8 + (10 if i % 2 else -10)), P(dx_, dy_)], 13 * k, .015, nen * .6)
    for dx_, dy_, r in ((-70, -46, 20), (-92, 16, 22), (-60, 62, 18)):
        M.xoan(P(dx_, dy_), r * k, r * k * .38, .016, nen, dx_ * 3, 1, 1.2)
    M.khoi(P(-22, 2), 84 * k, 58 * k, c['tran'], .022, nen)                   # khối đầu
    M.khoi(P(-36, -32), 62 * k, 33 * k, c['tran'] + 8, .028, nen + .018)      # trán, gò mày lồi
    M.gan([P(-82, -18), P(-52, -52), P(-14, -50), P(16, -26)], [6 * k, 14 * k, 11 * k, 4 * k], .018, nen + .034)   # mày lửa
    M.mat(P(2, -12), 16 * k, .024, nen + .034)
    M.khoi(P(42, 18), 37 * k, 27 * k, c['mui'], .034, nen + .022)             # mũi lớn, ngắn
    M.khoi(P(56, 11), 14 * k, 13 * k, 0, .016, nen + .048)                    # cánh mũi
    M.xoan(P(36, 24), 14 * k, 4.5 * k, .010, nen + .034, 20, -1, 1.2)
    M.gan([P(68, 30), P(42, 46), P(10, 44), P(-18, 30)], [7 * k, 11 * k, 9 * k, 5 * k], .013, nen + .018)        # mép trên
    for i in range(5):                                                         # răng
        M.khoi(P(46 - i * 12, 56 - i * 1.5), 4.5 * k, 10 * k, 12, .012, nen + .012)
    M.gan([P(56, 74), P(30, 70), P(2, 66), P(-26, 48)], [4 * k, 10 * k, 11 * k, 6 * k], .014, nen + .008)         # hàm dưới
    M.khoi(P(70, 34), 8 * k, 8 * k, 0, .016, nen + .020)                       # nanh, ngọc
    M.lua([P(-30, 26), P(-62, 44), P(-108, 46)], 14 * k, .016, nen + .010)     # râu quai
    M.lua([P(-24, 48), P(-48, 68), P(-84, 80)], 11 * k, .014, nen + .008)
    M.khac([P(70, 50), P(38, 58), P(6, 54), P(-22, 40)], [4 * k, 9 * k, 8 * k, 3 * k], .040)      # miệng há
    for i in range(4):                                                         # răng sáng trong miệng
        M.khoi(P(48 - i * 16, 51 - i * 1.5), 4.6 * k, 8 * k, 8, .012, nen + .016)
    M.khac([P(2 + math.cos(a) * 24, -12 + math.sin(a) * 20) for a in np.linspace(-.3, 2 * PI - .3, 16)], 4.2 * k, .022)   # viền hốc mắt
    M.khac([P(-66, -20), P(-34, -36), P(2, -38), P(26, -20)], 4.5 * k, .024)       # dưới gò mày
    M.khac([P(56, 16), P(64, 20)], 4.5 * k, .030)                                  # lỗ mũi
    M.khac([P(-66, 4), P(-40, 24), P(-6, 30)], 3.5 * k, .018)                      # nếp má
    M.rau([P(*p) for p in c['ria']], [12 * k, 10 * k, 9 * k, 6 * k, 2 * k], .016, nen + .030)
    M.ghi([P(2, -12), P(18, -12)], 'mat')
    M.ghi([P(-48, -22), P(-28, -44), P(2, -46), P(28, -24)], 'may')
    M.ghi([P(66, 48), P(38, 57), P(8, 53), P(-18, 40)], 'mieng')
    M.ghi([P(58, 15), P(66, 19)], 'mui')


def suon_trai(M):
    """Đồ theo ảnh E1 (toạ độ điểm ảnh của ảnh gốc 1142 x 1920)."""
    M.ve, M.ghi_dao = {'than': [], 'dau': [], 'lua': []}, True
    s = 2.0 / 1848
    M.nguon(lambda p: ((p[0] - 630) * s, (1895 - p[1]) * s), s)
    # lớp nền: mây, đao mác phía sau
    for ds, w in (([(292, 640), (270, 590), (250, 530)], 17), ([(300, 585), (292, 525), (272, 470)], 18),
                  ([(310, 730), (280, 690), (250, 640)], 18), ([(312, 900), (275, 850), (246, 780)], 20),
                  ([(322, 1030), (285, 975), (248, 895)], 19), ([(320, 1180), (285, 1140), (250, 1080)], 18),
                  ([(345, 1360), (300, 1310), (268, 1240)], 20), ([(360, 1500), (315, 1450), (282, 1380)], 19),
                  ([(300, 470), (285, 420), (292, 360)], 16)):
        M.lua(ds, w, .018)
    for ds, n, r in (([(262, 600), (285, 700), (300, 760)], 7, 22), ([(262, 780), (280, 880), (310, 990)], 8, 22),
                     ([(270, 1100), (300, 1230), (330, 1330)], 8, 22), ([(300, 1360), (340, 1480), (380, 1530)], 7, 24)):
        M.via(ds, n, r, .014)
    M.than([(258, 598), (285, 650), (305, 690), (352, 706), (392, 722)], [24, 23, 22, 18], .018, .004)
    # mây cụm lấp nền giữa các khúc thân
    for x, y, r, d in ((560, 640, 34, 1), (610, 880, 30, -1), (575, 950, 26, 1), (590, 1200, 32, -1), (610, 1260, 24, 1),
                       (620, 415, 30, -1), (470, 380, 26, 1), (640, 1460, 28, -1), (430, 690, 26, -1), (440, 1000, 28, 1), (465, 1330, 24, -1)):
        M.xoan((x, y), r, r * .34, .018, .004, 70 * (x % 5), d, 1.3)
        M.lua([(x + r * .5, y + r * .4), (x - r * 1.1, y + r * .2), (x - r * 2.6, y - r * .5)], r * .42, .016, .002)
    # đao mác lớn chạy dọc (cột lửa)
    M.lua([(392, 612), (432, 500), (428, 400), (420, 280)], 24, .026, .006)
    M.lua([(408, 905), (392, 780), (362, 640), (338, 522)], 25, .030, .006)
    M.lua([(372, 905), (345, 820), (312, 760), (296, 702)], 18, .024, .006)
    M.lua([(372, 1062), (338, 1000), (318, 950), (306, 905)], 17, .024, .006)
    M.lua([(452, 1445), (428, 1345), (372, 1230), (330, 1120), (292, 1050)], 27, .030, .006)
    M.lua([(420, 1455), (382, 1390), (330, 1300), (298, 1200), (282, 1135)], 22, .028, .004)
    M.lua([(392, 1500), (350, 1445), (300, 1370), (268, 1262)], 17, .024, .004)
    M.lua([(440, 1245), (405, 1180), (368, 1105), (348, 1040)], 22, .028, .008)
    M.lua([(425, 1140), (392, 1090), (355, 1065), (330, 1045)], 16, .022, .004)
    M.lua([(430, 760), (420, 650), (388, 560), (372, 455)], 20, .022)
    # cụm mây xoắn
    for tam, r, d, c in (((378, 636), 42, 200, -1), ((352, 930), 40, 10, 1), ((320, 996), 28, 160, -1),
                         ((420, 900), 36, 300, -1), ((425, 1462), 34, 60, 1), ((300, 800), 26, 0, 1)):
        M.xoan(tam, r, 13, .026, .008, d, c)
    M.via([(455, 780), (440, 900), (420, 960)], 5, 26, .018, .006)
    M.via([(470, 1180), (455, 1300), (440, 1370)], 5, 26, .018, .006)
    # bốn khúc thân uốn, viền vây mây phía ngoài
    for ds in ([(735, 488), (640, 458), (552, 478), (498, 545), (482, 630), (468, 706), (440, 770)],
               [(730, 800), (642, 752), (552, 768), (502, 826), (478, 902), (448, 948)],
               [(722, 1112), (636, 1078), (548, 1092), (490, 1152), (474, 1228), (448, 1272)],
               [(735, 1388), (652, 1342), (568, 1352), (522, 1412), (506, 1490), (482, 1540)]):
        M.via([(ds[0][0] - 60, ds[0][1] - 52), (ds[1][0] - 20, ds[1][1] - 46), (ds[2][0] - 20, ds[2][1] - 34),
               (ds[3][0] - 38, ds[3][1] - 10), (ds[4][0] - 36, ds[4][1])], 9, 21, .017, .006)
        M.than(ds, [52, 53, 50, 43, 33], .032, .012)
    # đầu rồng đỉnh nhìn từ sườn: bờm vút lên sau
    for ds, w in (([(790, 342), (700, 250), (604, 152)], 30), ([(752, 300), (720, 240), (690, 190)], 19),
                  ([(764, 330), (680, 290), (556, 298)], 25), ([(790, 372), (690, 356), (548, 340)], 24),
                  ([(770, 410), (720, 404), (660, 424)], 18), ([(815, 300), (790, 170), (748, 60)], 24),
                  ([(790, 250), (750, 170), (712, 112)], 19), ([(762, 225), (722, 192), (668, 172)], 17),
                  ([(838, 330), (828, 215), (790, 120)], 18)):
        M.lua(ds, w, .030, .010)
    M.khoi((815, 300), 55, 70, 0, .028, .012)
    M.khoi((838, 335), 30, 26, 0, .022, .030)
    # bốn đầu rồng sườn
    d = [
        dict(x=792, y=436, k=1.0, tran=-18, mui=-22, bom=[((-240, -64), 24), ((-255, -14), 25), ((-158, -8), 18), ((-118, -100), 22)],
             ria=[(30, 40), (-6, 62), (-48, 36), (-96, 66), (-140, 70)]),
        dict(x=808, y=694, k=1.04, tran=28, mui=-8, bom=[((-256, -122), 25), ((-270, -58), 26), ((-190, 2), 19), ((-140, -86), 17)],
             ria=[(50, -74), (10, -30), (4, 44), (-40, 96), (-160, 158)]),
        dict(x=820, y=962, k=1.02, tran=22, mui=-14, bom=[((-280, -80), 27), ((-282, -14), 26), ((-196, 30), 20), ((-130, -104), 18)],
             ria=[(46, -30), (20, 54), (-40, 82), (-90, 120), (-168, 196)]),
        dict(x=818, y=1258, k=1.04, tran=10, mui=-20, bom=[((-268, -62), 25), ((-282, 4), 26), ((-200, 58), 17), ((-150, -110), 18)],
             ria=[(40, 40), (2, 92), (-56, 112), (-112, 162), (-190, 210)]),
    ]
    for i, c in enumerate(d):
        dau_suon(M, c['x'] + 44, c['y'], c['k'], .012, c)
    M.xoan((798, 1132), 52, 19, .022, .030, 40, -1, 1.5)
    M.xoan((815, 862), 38, 14, .018, .028, 220, 1, 1.4)
    M.lua([(770, 1440), (680, 1420), (622, 1392)], 20, .024, .012)
    M.lua([(800, 1370), (720, 1440), (628, 1484)], 22, .026, .014)
    M.lua([(716, 1548), (650, 1500), (524, 1440)], 25, .028, .016)
    M.khoi((830, 1470), 55, 42, -20, .030, .012)          # đầu mút, mũi rồng sát đài
    M.xoan((842, 1500), 30, 11, .016, .036, 100, 1, 1.3)
    M.khoi((778, 1456), 38, 24, 40, .020, .016)
    for goc, h, dai in (((690, 1548), 160, 92), ((600, 1556), 185, 74), ((640, 880), 210, 60), ((640, 1190), 215, 58), ((600, 604), 205, 60)):
        M.vuot(goc, h, dai, .022, .012)
    # mép son trước: tóc mai, tia lửa ngắn và mây xoắn đan dày sát viền
    for i, y in enumerate(range(400, 1500, 62)):
        x = 846 + 22 * math.sin(i * 2.3) + (14 if 900 < y < 1320 else 0)
        M.lua([(x + 18, y + 34), (x - 10, y + 6), (x - 62, y - 8 + 16 * math.sin(i * 1.7))], 10, .016, .008)
        if i % 2:
            M.xoan((x + 4, y + 26), 20, 7, .016, .016, 40 * i, 1 if i % 4 == 1 else -1, 1.1)
        else:
            M.gan([(x - 30, y + 44), (x - 6, y + 30), (x + 4, y + 52), (x + 22, y + 58)], [4, 8, 7, 3], .018, .012)
    # múi bờm lấp khoảng giữa các đầu
    for tam in ((735, 560), (720, 830), (745, 1105), (730, 1385)):
        M.via([(tam[0] - 70, tam[1] + 14), (tam[0], tam[1] - 6), (tam[0] + 62, tam[1] + 16)], 5, 15, .012, .004)
        M.lua([(tam[0] + 50, tam[1] + 22), (tam[0] - 40, tam[1] + 40), (tam[0] - 130, tam[1] + 30)], 12, .015, .006)


def suon_phai(M):
    """Đồ theo ảnh B2 (665 x 484). Trên ảnh này mặt trước khám nằm bên trái."""
    M.ve, M.ghi_dao = {'than': [], 'dau': [], 'lua': []}, True
    s = 2.0 / 480
    M.nguon(lambda p: ((355 - p[0]) * s, (482 - p[1]) * s), s)
    for ds, w in (([(440, 190), (452, 160), (455, 130)], 5), ([(445, 300), (458, 265), (462, 232)], 5),
                  ([(440, 360), (455, 325), (458, 292)], 5), ([(420, 392), (440, 370), (450, 340)], 5)):
        M.lua(ds, w, .018)
    for ds, n, r in (([(458, 150), (464, 220), (462, 300)], 12, 6), ([(455, 310), (446, 370), (420, 398)], 8, 6)):
        M.via(ds, n, r, .014)
    for ds, w in (([(404, 150), (418, 122), (440, 104), (449, 86)], 6), ([(388, 372), (404, 318), (436, 270), (455, 226)], 8),
                  ([(378, 380), (392, 352), (418, 320), (452, 262)], 7), ([(402, 352), (428, 322), (446, 300), (458, 272)], 6),
                  ([(414, 242), (428, 200), (447, 170), (456, 150)], 7), ([(398, 262), (414, 232), (432, 214), (448, 196)], 6),
                  ([(398, 390), (420, 362), (440, 345), (452, 318)], 6), ([(410, 150), (414, 128), (424, 112), (432, 95)], 5)):
        M.lua(ds, w * 1.5, .028, .006)
    for ds, w in (([(392, 356), (398, 330), (412, 306), (428, 268)], 9), ([(400, 300), (410, 262), (424, 234), (434, 200)], 9),
                  ([(415, 372), (436, 348), (448, 318), (452, 290)], 8), ([(424, 214), (434, 180), (438, 150), (432, 124)], 8)):
        M.lua(ds, w, .026, .004)
    for tam, r, d, c in (((421, 136), 11, 200, -1), ((407, 306), 11, 10, 1), ((420, 182), 9, 160, -1), ((400, 326), 9, 300, -1), ((426, 250), 8, 0, 1)):
        M.xoan(tam, r, 3.4, .026, .008, d, c)
    for ds in ([(334, 128), (362, 108), (392, 106), (408, 126), (410, 150), (414, 162)],
               [(330, 214), (358, 188), (388, 188), (404, 206), (410, 226)],
               [(326, 292), (350, 258), (378, 256), (394, 274), (396, 298), (392, 308)],
               [(318, 366), (342, 338), (372, 340), (390, 360), (390, 384)]):
        M.via([(p[0] + 3, p[1] - 9) for p in ds[1:]], 9, 5, .017, .006)
        M.than(ds, [12, 12, 11.5, 9.5, 8], .032, .012, bung=-1)
    for ds, w in (([(330, 84), (352, 62), (386, 40)], 6.5), ([(332, 92), (370, 66), (413, 55)], 6),
                  ([(336, 100), (376, 86), (416, 73)], 6), ([(334, 110), (360, 100), (392, 93)], 4.5),
                  ([(320, 70), (322, 42), (332, 5)], 6), ([(322, 60), (334, 40), (346, 18)], 5), ([(330, 56), (350, 40), (377, 26)], 4.5)):
        M.lua(ds, w, .030, .010)
    M.khoi((314, 72), 14, 18, 0, .028, .012)
    for x, y, r, d in ((366, 158, 9, 1), (358, 232, 8, -1), (356, 318, 8, 1), (390, 150, 7, -1), (395, 240, 7, 1), (398, 360, 7, -1), (348, 396, 8, 1)):
        M.xoan((x, y), r, r * .34, .018, .004, 70 * (x % 5), d, 1.3)
        M.lua([(x - r * .5, y + r * .4), (x + r * 1.1, y + r * .2), (x + r * 2.6, y - r * .5)], r * .42, .016, .002)

    # đầu rồng sườn phải: dựng bằng cùng nét chạm, lật ngang, neo theo ảnh B2
    class Lat:
        def __init__(s_, x0):
            s_.x0 = x0

        def __getattr__(s_, ten):
            ham = getattr(M, ten)
            dung = lambda p: (2 * s_.x0 - p[0], p[1])

            def goi_(*a, **kw):
                a = list(a)
                if ten in ('lua', 'gan', 'rau', 'khac', 'ghi', 'dau_bong'):
                    a[0] = [dung(p) for p in a[0]]
                else:
                    a[0] = dung(a[0])
                    if ten == 'khoi':
                        a[3] = 180 - a[3]
                    if ten == 'xoan':                       # (tam, r, rong, cao, nen, dau, chieu, vong)
                        a = a[:5] + [180 - a[5], -a[6]] + a[7:]
                return ham(*a, **kw)
            return goi_

    he = s * 1848 / 2.0          # dau_suon vẽ theo cỡ điểm ảnh E1, thu về cỡ ảnh B2
    k = 1.0 / he
    d = [
        dict(x=318, y=122, k=k, tran=-16, mui=-22, bom=[((-240, -64), 24), ((-258, 6), 25), ((-158, 34), 18), ((-118, -100), 22)],
             ria=[(30, 40), (-6, 62), (-48, 36), (-96, 66), (-140, 70)]),
        dict(x=314, y=190, k=k * 1.03, tran=26, mui=-8, bom=[((-250, -106), 25), ((-256, -30), 26), ((-190, 26), 19), ((-140, -86), 17)],
             ria=[(50, -74), (10, -30), (4, 44), (-40, 96), (-160, 120)]),
        dict(x=308, y=262, k=k * 1.02, tran=20, mui=-14, bom=[((-270, -70), 27), ((-282, -4), 26), ((-196, 40), 20), ((-130, -104), 18)],
             ria=[(46, -30), (20, 54), (-40, 82), (-90, 120), (-168, 150)]),
        dict(x=304, y=334, k=k * 1.04, tran=10, mui=-20, bom=[((-268, -62), 25), ((-282, 8), 26), ((-200, 58), 17), ((-150, -110), 18)],
             ria=[(40, 40), (2, 92), (-56, 112), (-112, 140), (-190, 160)]),
    ]
    for c in d:
        dau_suon(Lat(c['x'] - 11), c['x'] - 11, c['y'], c['k'], .012, c)
    M.khoi((312, 388), 15, 10, 20, .030, .012)
    M.lua([(330, 392), (352, 368), (384, 352)], 6, .026, .014)
    for goc, h, dai in (((346, 394), 10, 22), ((372, 398), -5, 18), ((362, 228), -30, 15), ((360, 302), -35, 15)):
        M.vuot(goc, h, dai, .022, .012)
    for i, y in enumerate(range(96, 392, 16)):
        x = 300 - 7 * math.sin(i * 2.3) - (5 if 210 < y < 330 else 0)
        M.lua([(x - 5, y + 9), (x + 3, y + 2), (x + 16, y - 2 + 4 * math.sin(i * 1.7))], 2.6, .016, .008)
        if i % 2:
            M.xoan((x - 1, y + 7), 5, 1.8, .016, .016, 40 * i, 1 if i % 4 == 1 else -1, 1.1)


# ====================================================================== mặt trước và đầu rồng đỉnh
CX = 565.0


def e0(p):
    return ((p[0] - CX) / 1200.0, 2.0 - p[1] / 1200.0)


def e3(p):
    return ((p[0] - 1100) / 2350.0, 1.68 + (950 - p[1]) / 2350.0)


# nửa lỗ khám (mép trong của viền son), đo trên E0: (y, nửa rộng)
CUA = [(.40, .190), (.60, .190), (.72, .178), (.90, .224), (1.00, .222), (1.17, .196), (1.25, .158), (1.31, .134), (1.345, .150),
       (1.40, .168), (1.46, .175), (1.52, .176), (1.58, .169), (1.625, .148), (1.655, .108), (1.674, .054), (1.682, .0)]


def cua(y):
    ys, ws = zip(*CUA)
    return np.where(y > ys[-1], -1.0, np.interp(y, ys, ws))


# độ cao đầu tám rồng sườn (theo E1 bên trái, B2 bên phải), từ dưới lên
CAO_DAU = {-1: (.689, 1.010, 1.300, 1.570), 1: (.620, .917, 1.217, 1.500)}


def mat_truoc(M):
    """Viền rồng quanh cửa khám (nhịp uốn theo E0 và ảnh hồ sơ), rồi đầu rồng lớn ở đỉnh (E3)."""
    # ----- viền trước: mỗi bên bốn rồng, đầu vươn vào cửa, thân vảy uốn liền, móng bám gờ, mây lửa -----
    M.nguon(lambda p: (p[0], p[1]), 1.0)
    M.ve = {'tay': True, 'than': [], 'dau': [], 'lua': []}

    def P(s, y, lat):
        """s: 0 sát gờ cửa, 1 sát mép ngoài; toạ độ theo đúng hình cửa ở độ cao y."""
        trong_ = float(cua(min(y, 1.66))) + .012
        ngoai = float(noi_suy(RONG, y)) * .95
        return (lat * (trong_ + s * (ngoai - trong_)), y)

    def dau_truoc(s, y, lat, goc, k, mo, sung, rau_):
        """Đầu rồng nhìn ba phần tư: goc là hướng mõm (độ, 0 là quay vào cửa, dương là ngẩng)."""
        cx, cy = P(s, y, lat)
        g = math.radians(goc)
        t_ = np.array((-lat * math.cos(g), math.sin(g)))                  # hướng mõm
        u_ = np.array((lat * math.sin(g), math.cos(g)))                   # hướng lên của đầu
        Q = lambda a, b: (cx + k * (a * t_[0] + b * u_[0]), cy + k * (a * t_[1] + b * u_[1]))
        quay = math.degrees(math.atan2(t_[1], t_[0]))
        M.ve['dau'].append([np.array((cx, cy)), np.array((cx, cy)) + t_ * k * .1, np.array((cx, cy)) + u_ * k * .1])
        ds = lambda *p: [Q(a, b) for a, b in p]
        for a0, b0, a1, b1, a2, b2, w in ((-.030, .018, -.066, .040, -.100, .030, .012), (-.032, .000, -.072, .006, -.108, -.014, .013),
                                          (-.026, -.020, -.056, -.038, -.092, -.052, .011)):
            M.lua(ds((a0, b0), (a1, b1), (a2, b2)), w * k, .026, .008)          # bờm lửa bay ra sau
        M.khoi(Q(-.008, .006), .040 * k, .034 * k, quay, .030, .012)           # sọ
        M.khoi(Q(.034, .006), .034 * k, .019 * k, quay, .036, .014)            # mõm
        M.khac(ds((.000, -.018), (.030, -.022 - mo / 2), (.064, -.018 - mo / 2)), .0075 * k, .045)     # miệng há
        M.gan(ds((-.006, -.010), (.030, -.008), (.062, -.005), (.074, .010)), [.005 * k, .0085 * k, .007 * k, .004 * k], .016, .032)      # mép trên cong
        M.gan(ds((-.012, -.030), (.022, -.036 - mo), (.054, -.032 - mo), (.064, -.022 - mo)), [.008 * k, .0095 * k, .007 * k, .003 * k], .022, .014)  # hàm dưới
        for i in range(3):
            M.khoi(Q(.018 + .015 * i, -.015), .0042 * k, .0068 * k, quay, .014, .024)        # răng
        M.xoan(Q(.063, .018), .013 * k, .0052 * k, .014, .040, quay + 40, -lat, 1.15)        # cánh mũi cuộn
        M.khoi(Q(.008, .017), .0125 * k, .0068 * k, quay + 12, .016, .042)                    # mắt hình hạnh
        M.gan(ds((-.006, .018), (.008, .028), (.024, .019)), [.003 * k, .0048 * k, .002 * k], .014, .048)       # mí trên
        M.gan(ds((-.024, .022), (-.004, .040), (.022, .034), (.038, .016)), [.004 * k, .008 * k, .007 * k, .003 * k], .018, .040)   # gò mày
        M.gan(ds((-.014, .034), (-.040, .052 * sung), (-.072, .058 * sung), (-.090, .050 * sung)), [.007 * k, .006 * k, .0045 * k, .0015 * k], .016, .026)   # sừng
        M.gan(ds((-.040, .052 * sung), (-.046, .070 * sung), (-.060, .080 * sung)), [.005 * k, .004 * k, .0012 * k], .014, .024)
        M.rau(ds((.066, .002), (.086, -.012 * rau_), (.082, -.034 * rau_), (.092, -.052 * rau_), (.078, -.064 * rau_)), [.004 * k, .0056 * k, .005 * k, .004 * k, .0015 * k], .014, .030)
        M.lua(ds((.004, -.040 - mo), (-.018, -.056 - mo), (-.046, -.056 - mo)), .009 * k, .018, .012)   # râu cằm
        M.ghi([Q(.008, .017)], 'mat_nho')
        M.ghi(ds((.000, -.018), (.030, -.022 - mo / 2), (.064, -.017 - mo / 2)), 'mieng2')
        for net in (((-.020, .024), (-.002, .038), (.020, .032), (.034, .019)), ((-.018, .036), (-.040, .052 * sung), (-.066, .056 * sung), (-.084, .046 * sung))):
            M.ghi(ds(*net), 'go')

    def than_(lat, diem, rong=.028):
        d = [P(s, y, lat) for s, y in diem]
        M.via([(x + lat * .012, y + .016) for x, y in d], 11, .010, .016, .006)       # vây lưng
        M.than(d, [rong * .8, rong, rong * .92, rong * .70, rong * .36], .034, .010, bung=lat)
        Q, R, t = M._doc(d, [rong * .8, rong, rong * .92, rong * .70, rong * .36])
        M.ve['than'].append((Q, R, t, lat))
        for hang, lech in ((-.04, 0.0), (.50, .5)):                           # hai hàng vảy so le
            for x in np.arange(.016 + lech * .022, t[-1] * .88, .022):
                q = np.array((np.interp(x, t, Q[:, 0]), np.interp(x, t, Q[:, 1])))
                T = np.array((np.interp(x + .006, t, Q[:, 0]), np.interp(x + .006, t, Q[:, 1]))) - q
                T /= np.linalg.norm(T) + 1e-12
                N = np.array((-T[1], T[0])) * lat
                r = np.interp(x, t, R)
                M.ghi([tuple(q + N * r * (hang - .34)), tuple(q + N * r * (hang - .20) + T * .0085), tuple(q + N * r * (hang + .20) + T * .0085), tuple(q + N * r * (hang + .34))], 'vay')

    def mong(s, y, lat, huong, dai=.050):
        a = huong if lat > 0 else 180 - huong
        M.vuot(P(s, y, lat), a, dai, .024, .018)

    # Cửu Long là CHÍN rồng: tám con hai sườn cộng con ở đỉnh. Mặt trước thấy đầu và khúc thân
    # của chính tám con sườn ấy (cùng độ cao với đầu vẽ ở sườn), không thêm rồng nào khác.
    for lat in (-1, 1):
        for i, y in enumerate(CAO_DAU[lat]):
            r = (1.0, .9, 1.08, .94)[i]
            than_(lat, [(.68, y + .004), (.92, y + .040 * r), (.98, y - .035), (.78, y - .108 * r), (.38, y - .124),
                        (.22, y - .172 * r), (.56, y - .212)], .024 if i == 3 else .028)
    # đầu: (s, y, bên, hướng mõm, cỡ, há, sừng, râu)
    dau8 = [(s_, CAO_DAU[lat][i], lat, goc, k, mo, sung, rau_) for lat, i, s_, goc, k, mo, sung, rau_ in (
        (-1, 0, .58, -14, 1.08, .010, 1.0, 1.1), (-1, 1, .54, 22, .98, .002, .8, .8), (-1, 2, .62, -30, 1.05, .016, 1.15, 1.0),
        (-1, 3, .60, 8, .92, .006, .9, .7),
        (1, 0, .62, 18, 1.00, .004, 1.1, .9), (1, 1, .56, -26, 1.08, .014, .85, 1.15), (1, 2, .60, 12, .96, .000, 1.0, .75),
        (1, 3, .56, -12, .90, .010, .8, .9))]
    for c in dau8:
        dau_truoc(*c)
    dau_o = [np.array(P(c[0], c[1], c[2])) for c in dau8]
    M.net3 = [n_ for n_ in M.net3 if n_[0] != 'vay' or min(np.linalg.norm(np.array(n_[1][1]) - o) for o in dau_o) > .050]
    for lat in (-1, 1):
        for i, y in enumerate(CAO_DAU[lat]):
            mong(.06, y - .085, lat, (-30, 25, -15, 20)[i], .050)
            mong(.82, y - .145, lat, (200, 160, 190, 170)[i], .044)
    for lat in (1, -1):                                                     # lưỡi lửa len giữa các khúc thân, hướng lên và ra ngoài
        lech = 0 if lat > 0 else .05
        for i, y in enumerate((.50, .72, .93, 1.14, 1.33, 1.52)):
            y += lech
            M.lua([P(.30, y, lat), P(.62, y + .030 + .012 * (i % 2), lat), P(1.02, y + .085, lat)], .011, .024, .006)
            M.ve['lua'].append([P(.30, y, lat), P(.62, y + .030 + .012 * (i % 2), lat), P(1.02, y + .085, lat)])
            M.lua([P(.70, y + .045, lat), P(.92, y + .075, lat), P(1.00, y + .140, lat)], .008, .018, .006)

    # ----- đầu rồng đỉnh, quay thẳng ra trước -----
    M.nguon(e3, 1 / 2350.0)
    for lat in (1, -1):
        L = lambda ds, lat=lat: [(1100 + (p[0] - 1100) * lat, p[1]) for p in ds]
        # đao mác toả lên và sang hai bên
        for ds, w in (([(930, 470), (880, 330), (862, 172)], 44), ([(975, 520), (940, 400), (935, 300)], 30),
                      ([(860, 640), (800, 500), (690, 300)], 46), ([(880, 720), (780, 620), (668, 402)], 38),
                      ([(760, 780), (660, 660), (522, 552)], 46), ([(720, 900), (520, 700), (318, 410)], 52),
                      ([(640, 930), (520, 860), (388, 700)], 40), ([(610, 1010), (470, 990), (330, 900)], 40),
                      ([(960, 360), (945, 230), (975, 90)], 32)):
            M.lua(L(ds), w, .030, .012)
        # ria S lớn hai bên miệng
        M.rau(L([(742, 430), (746, 600), (790, 760), (806, 870), (868, 918), (938, 876), (946, 790), (990, 742)]), [16, 34, 40, 42, 36, 16], .030, .034)
        M.khoi(L([(1024, 672)])[0], 62, 40, 25 * lat, .030, .030)      # gò mày
        M.mat(L([(1018, 728)])[0], 30, .034, .038)
        M.gan(L([(950, 660), (990, 620), (1052, 632), (1090, 676)]), [10, 24, 20, 10], .022, .048)
        M.khoi(L([(1052, 806)])[0], 40, 36, 0, .030, .052)             # cánh mũi
        M.xoan(L([(1040, 806)])[0], 26, 10, .012, .074, 120 if lat > 0 else 60, lat, 1.2)
        M.gan(L([(1100, 852), (1010, 838), (940, 872), (900, 936)]), [20, 24, 20, 8], .028, .040)   # mép
        for t in range(3):
            M.khoi(L([(1068 - t * 48, 888 + t * 4)])[0], 18, 30, 0, .018, .034)
        M.gan(L([(1100, 930), (1000, 928), (920, 950)]), [22, 22, 12], .024, .026)
        M.lua(L([(900, 870), (810, 960), (680, 990)]), 36, .024, .014)
        M.lua(L([(880, 930), (800, 1040), (720, 1120)]), 30, .022, .012)
        M.khac(L([(1100, 886), (1030, 884), (962, 900), (922, 922)]), [12, 16, 14, 6], .050)
        for t in range(3):
            M.khoi(L([(1078 - t * 44, 884 + t * 4)])[0], 13, 20, 0, .014, .030)
        M.khac(L([(1018 + math.cos(a) * 50, 728 + math.sin(a) * 44) for a in np.linspace(0, 2 * PI, 18)]), 9, .030)
        M.khac(L([(950, 690), (1000, 668), (1052, 678), (1086, 716)]), 9, .030)
        M.khac(L([(1064, 822), (1078, 832)]), 12, .040)
        M.ghi(L([(996, 736), (1040, 738)]), 'mat_to')
        M.ghi(L([(952, 688), (1000, 664), (1054, 674), (1088, 714)]), 'may')
        M.ghi(L([(1100, 884), (1030, 884), (966, 900), (930, 920)]), 'mieng')
        M.ghi(L([(1062, 822), (1080, 832)]), 'mui')
    # trán tròn, sống mũi, các tầng ngọc chồng lên đỉnh
    M.khoi((1102, 612), 116, 100, 0, .075, .034)
    M.khoi((1100, 790), 62, 46, 0, .040, .062)
    for y, rx, ry, cao in ((470, 172, 62, .046), (385, 148, 56, .042), (300, 124, 52, .038), (222, 100, 48, .034), (150, 74, 44, .030)):
        M.khoi((1072 - (470 - y) * .12, y), rx, ry, 4, cao, .022)
        M.gan([(1072 - (470 - y) * .12 - rx, y - 6), (1072 - (470 - y) * .12, y + ry * .7), (1072 - (470 - y) * .12 + rx, y - 6)], [9, 17, 9], .020, .040)
    M.lua([(1050, 150), (1020, 90), (985, 10)], 48, .034, .022)
    M.lua([(1080, 130), (1076, 80), (1062, 36)], 26, .026, .022)


# ====================================================================== mây đao lấp nền
def day_kin(M, x0, x1, y0, y1, giu=None, hat=1):
    """Ảnh hồ sơ: chạm phủ kín, không còn mảng son trơn. Lấp chỗ trống bằng mây xoắn và đao thấp hơn rồng."""
    M.nguon(lambda p: (p[0], p[1]), 1.0)
    rng = np.random.default_rng(hat)
    buoc = .058
    M.rong_h = M.h.copy()                                               # riêng hình rồng, để vẽ bóng cho bản nhẹ
    cu = [a.copy() for a in (M.h, M.vang, M.toi)]
    rong = ndimage.binary_dilation(M.h > .008, iterations=int(round(.009 / M.o)))
    for j, y in enumerate(np.arange(y0, y1, buoc * .86)):
        for x in np.arange(x0 + (j % 2) * buoc / 2, x1, buoc):
            p = (x + rng.uniform(-.012, .012), y + rng.uniform(-.012, .012))
            if giu is not None and not giu(*p):
                continue
            i, k = int((p[1] - M.v0) / M.o), int((p[0] - M.u0) / M.o)
            o_ = M.h[max(0, i - 8):i + 9, max(0, k - 8):k + 9]
            if not o_.size or (o_ > .010).mean() > .45:
                continue
            chieu = 1 if rng.random() < .5 else -1
            M.xoan(p, .030, .0105, .008, .004, rng.uniform(0, 360), chieu, 1.25)
            g = rng.uniform(.4, 1.4)
            d = np.array((math.cos(g) * chieu, math.sin(g)))
            n_ = np.array((-d[1], d[0])) * chieu
            q = np.array(p) + n_ * .022
            M.lua([tuple(q - d * .022), tuple(q + d * .012 + n_ * .006), tuple(q + d * .046)], .0115, .007, .003)
    for a, b in zip((M.h, M.vang, M.toi), cu):
        a[rong] = b[rong]
    moi = ~rong & (M.h > cu[0] + 1e-4)
    M.toi[moi] = np.maximum(M.toi[moi], .20)
    M.h[rong] *= 1.18                                                  # rồng nổi hẳn trên lớp mây


# ====================================================================== dựng lưới
def noi_suy(bang, y):
    ys, vs = zip(*bang)
    return np.interp(y, ys, vs)


# thân khám theo đường bao hai ảnh sườn: nửa rộng, mép lưng, mặt trước
RONG = [(.38, .330), (.46, .350), (.70, .372), (1.00, .375), (1.30, .347), (1.46, .330), (1.58, .302), (1.68, .258), (1.76, .196), (1.82, .132), (1.855, .082), (1.875, .004)]
LUNG = [(.38, -.318), (.46, -.340), (.54, -.355), (.75, -.385), (1.08, -.392), (1.40, -.386), (1.56, -.366), (1.69, -.326), (1.78, -.275), (1.83, -.228), (1.86, -.170), (1.875, -.072)]
TRUOC = [(.38, .300), (.75, .305), (1.00, .300), (1.30, .305), (1.40, .300), (1.55, .282), (1.66, .262), (1.72, .228), (1.80, .148), (1.85, .055), (1.875, -.068)]


def thua(v, t, so):
    """Giảm còn chừng so tam giác."""
    if len(t) <= so:
        return v, t
    nv, nt = fast_simplification.simplify(v.astype(np.float32), t.astype(np.int32), 1 - so / len(t), agg=4 if so > 3000 else 7)
    return nv, np.asarray(nt, np.int64)


def phap_tuyen(v, t):
    n = np.zeros_like(v)
    q = v[t]
    f = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    for i in range(3):
        np.add.at(n, t[:, i], f)
    return n / (np.linalg.norm(n, axis=1, keepdims=True) + 1e-12)


def sam_duoi(c, n):
    """Mặt dưới các gờ thếp đọng sơn then: chạm nổi có bóng sẵn dù đèn cảnh yếu."""
    c = np.array(c, float)
    g = c[:, 3] == 2
    c[g, :3] *= np.clip(.90 + .42 * n[g, 1], .46, 1.12)[:, None]
    return c


def ra_luoi(v, n, c, t):
    """Quay mặt tam giác theo pháp tuyến, bỏ tam giác suy biến."""
    v, n = v.astype(np.float32), n.astype(np.float32)
    q = v[t]
    fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    t = t[np.linalg.norm(fn, axis=1) > 1e-11]
    q = v[t]
    fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
    ng = (fn * n[t].sum(1)).sum(1) < 0
    t = t.copy()
    t[ng] = t[ng][:, ::-1]
    return v, n, np.clip(c, 0, 255).astype(np.uint8), t


def luoi_chuan(V, mau_dinh, so, ra=None):
    """Lưới chữ nhật (ny, nx, 3) mịn -> giảm tam giác, lấy pháp tuyến và màu từ lưới mịn."""
    ny, nx = V.shape[:2]
    idx = np.arange(ny * nx).reshape(ny, nx)
    a, b, c_, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    t = np.concatenate([np.stack([a, b, c_], -1).reshape(-1, 3), np.stack([a, c_, d], -1).reshape(-1, 3)])
    v = V.reshape(-1, 3)
    n = phap_tuyen(v, t)
    if ra is not None and (n * ra.reshape(-1, 3)).sum() < 0:
        n = -n
        t = t[:, ::-1]
    return thu(v, n, mau_dinh, t, so)


def thu(v, n, c, t, so):
    v2, t2 = thua(v, t, so)
    if len(v2) != len(v):
        dung = np.unique(t2)
        moi = np.zeros(len(v2), int)
        moi[dung] = np.arange(len(dung))
        v2, t2 = v2[dung], moi[t2]
        _, k = cKDTree(v).query(v2)
        return ra_luoi(v2, n[k], c[k], t2)
    return ra_luoi(v, n, c, t)


def nua_tiet_dien(y, nt=300):
    """Nửa tiết diện ngang của thân khám từ mép trước tới sống lưng, chia đều theo chiều dài."""
    A, zb, zf = noi_suy(RONG, y), noi_suy(LUNG, y), noi_suy(TRUOC, y)
    zc = min(.06, zf - .004)
    u = np.linspace(0, 1, 120)
    truoc = np.stack([A * (1 - .055 * (1 - u) ** 2), zf + (zc - zf) * u], 1)
    p = np.linspace(0, PI / 2, 220)[1:]
    sau = np.stack([A * np.cos(p) ** (2 / 2.4), zc - (zc - zb) * np.sin(p) ** (2 / 2.4)], 1)
    P = np.concatenate([truoc, sau])
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    x = np.linspace(0, d[-1], nt)
    return np.interp(x, d, P[:, 0]), np.interp(x, d, P[:, 1]), A


def vo_kham(M, ben, so, min_=True):
    """Nửa vỏ khám một bên (ben = -1 bên trái người xem, theo ảnh E1; +1 theo ảnh B2) kèm chạm nổi."""
    ys = np.concatenate([np.linspace(.38, 1.70, 330 if min_ else 120), np.linspace(1.70, 1.875, 70 if min_ else 26)[1:]])
    nt = 250 if min_ else 90
    P = np.empty((len(ys), nt, 3))
    A_ = np.empty(len(ys))
    for j, y in enumerate(ys):
        x, z, A = nua_tiet_dien(y, nt)
        P[j] = np.stack([ben * x, np.full(nt, y), z], 1)
        A_[j] = A
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-12
    ra = P - np.array((0, 1.1, 0))
    if (n * ra).sum() < 0:
        n = -n
    z, y = P[:, :, 2].ravel(), P[:, :, 1].ravel()
    mo = smooth(.02, .30, np.abs(P[:, :, 0]) / np.maximum(A_[:, None], .05)) * (1 - smooth(1.80, 1.87, P[:, :, 1]))
    h = M.lay('h', z, y).reshape(mo.shape) * mo * (1 - .45 * smooth(.13, .29, P[:, :, 2]))
    V = P + n * h[:, :, None]
    c = M.mau(z, y)
    c[(mo.ravel() < .5), :3] = SON
    c[(mo.ravel() < .5), 3] = 1
    v, nn, cc, t = luoi_chuan(V, c, so, ra)
    goc = P.reshape(-1, 3)
    _, k = cKDTree(goc).query(v)
    nen = M.lay('h', v[:, 2], v[:, 1]) < .007
    if min_:
        lot = nen & (mo.ravel()[k] > .85)
        cc[lot, :3] = (108, 13, 13)
        cc[lot, 3] = 0
    nn = nn.copy()
    nn[nen] = n.reshape(-1, 3)[k][nen]
    if not min_:                                               # bản nhẹ: kéo pháp tuyến về mặt nền, đỡ loang sáng tối
        nn = nn + .8 * n.reshape(-1, 3)[k]
        nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
    return v, nn, np.clip(sam_duoi(cc, nn), 0, 255).astype(np.uint8), t


def _mem(M, a, k):
    """Bản đồ làm mềm, nhớ lại để khỏi tính hai lần."""
    if not hasattr(M, 'dem_'):
        M.dem_ = {}
    if (a, k) not in M.dem_:
        g = {'rong': lambda: (M.rong_h > .020).astype(np.float32), 'may': lambda: (M.h > .008).astype(np.float32), 'h': lambda: M.h}[a]()
        M.dem_[a, k] = ndimage.gaussian_filter(g, k)
    return M.dem_[a, k]


def _lay(M, a, k, u, v):
    return ndimage.map_coordinates(_mem(M, a, k), [(v - M.v0) / M.o, (u - M.u0) / M.o], order=1, mode='constant')


def mau_xa(M, u, v, k=2.6, nen_toi=(66, 4, 6), nen_sang=(92, 26, 7)):
    """Màu bản nhẹ: thân, đầu rồng vàng sáng; mây lửa vàng trầm; khe son. Lấy từ bản đồ nét đã làm mềm."""
    r, may = _lay(M, 'rong', k, u, v), _lay(M, 'may', k * 1.3, u, v)
    c = np.empty((len(u), 4))
    nen = np.array(nen_toi) + (np.array(nen_sang) - np.array(nen_toi)) * smooth(.20, .80, may)[:, None]
    d = smooth(.30, .62, r)[:, None]
    c[:, :3] = nen + (np.array((210, 110, 28)) - nen) * d
    c[:, 3] = 2                                                # một hạng cho cả mảng: đổi hạng giữa hai đỉnh sinh vệt răng cưa
    return c


def _tam(V, c, ra):
    """Lưới (ny, nx, 3) một mặt quay về phía ra, màu theo đỉnh."""
    ny, nx = V.shape[:2]
    idx = np.arange(ny * nx).reshape(ny, nx)
    a, b, c_, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    t = np.concatenate([np.stack([a, b, c_], -1).reshape(-1, 3), np.stack([a, c_, d], -1).reshape(-1, 3)])
    v = V.reshape(-1, 3)
    n = phap_tuyen(v, t)
    if (n * np.broadcast_to(ra, V.shape).reshape(-1, 3)).sum() < 0:
        n = -n
    return ra_luoi(v, n, np.clip(sam_duoi(c, n), 0, 255), t)


def vo_kham_xa(M, ben):
    """Nửa vỏ khám bản nhẹ: lưới đều, mặt trơn, bóng rồng vẽ vào màu đỉnh."""
    ys = np.concatenate([np.linspace(.38, 1.70, 23), np.linspace(1.70, 1.875, 5)[1:]])
    nt = 13
    P = np.empty((len(ys), nt, 3))
    A_ = np.empty(len(ys))
    for j, y in enumerate(ys):
        x, z, A = nua_tiet_dien(y, nt)
        P[j] = np.stack([ben * x, np.full(nt, y), z], 1)
        A_[j] = A
    n = np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))
    n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-12
    if (n * (P - np.array((0, 1.1, 0)))).sum() < 0:
        n = -n
    z, y = P[:, :, 2].ravel(), P[:, :, 1].ravel()
    mo = smooth(.02, .30, np.abs(P[:, :, 0]) / np.maximum(A_[:, None], .05)) * (1 - smooth(1.80, 1.87, P[:, :, 1]))
    h = _lay(M, 'h', 11.0, z, y).reshape(mo.shape) * mo * .3
    c = np.empty((len(z), 4))
    c[:] = (106, 13, 13, 1)
    vo = _tam(P + n * h[:, :, None], c, n)
    nen = copy.copy(M)
    nen.h = (_mem(M, 'h', 11.0) * .3).astype(np.float32)
    mot = dat_suon(nen, ben)
    dat = lambda q, nang: np.array([mot(float(a), float(np.clip(b, .40, 1.85)), nang + .004)[0] for a, b in q])
    return ghep([vo, bong_rong(M, dat, (ben, 0, 0))])


def cat_tai(P):
    """Chia đa giác đơn (ngược chiều kim đồng hồ) thành tam giác."""
    cr = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    con, ra = list(range(len(P))), []
    while len(con) > 3:
        for j in range(len(con)):
            i0, i1, i2 = con[j - 1], con[j], con[(j + 1) % len(con)]
            a, b, c = P[i0], P[i1], P[i2]
            if cr(a, b, c) <= 0:
                continue
            if any(cr(a, b, P[i]) >= 0 and cr(b, c, P[i]) >= 0 and cr(c, a, P[i]) >= 0 for i in con if i not in (i0, i1, i2)):
                continue
            ra.append((i0, i1, i2))
            del con[j]
            break
        else:
            break
    ra.append(tuple(con[:3]))
    return np.array(ra)


# bóng đầu rồng nhìn ba phần tư (a: về phía mõm, b: lên trên): mõm, miệng há, sừng, bờm bay
DAU_BONG = [(.076, .012), (.060, .030), (.034, .024), (.012, .038), (-.020, .040), (-.092, .062), (-.044, .028), (-.102, .030), (-.056, .008),
            (-.108, -.016), (-.050, -.020), (-.090, -.054), (-.024, -.036), (.022, -.046), (.062, -.032), (.030, -.026), (.000, -.018), (.034, -.012), (.070, -.006)]


def bong_rong(M, dat, ra, kep=None):
    """Hình bóng rồng sắc mép đặt trên mặt nền: dat(u, v, nang) -> điểm 3D; kep giữ nét trong mép tấm."""
    ds = []
    noi_ = .45 if ra[0] else 1.0                              # sườn: áp sát vỏ, nhìn thẳng không lởm chởm
    kep = kep or (lambda q: q)
    ra = np.array(ra, float)

    def luoi(q, nang, c):
        q = kep(q)
        V = np.stack([dat(q[:, i], nang[i] * noi_) for i in range(q.shape[1])], 1)
        return _tam(V, c.reshape(-1, 4), ra)

    def phap(q):
        T = np.gradient(q, axis=0)
        T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12
        return np.stack([-T[:, 1], T[:, 0]], 1)

    sang, giua, tram = (222, 120, 32, 2), (184, 88, 20, 2), (156, 66, 15, 2)
    for Q, R, t, lat in M.ve['than']:
        dau_ = min(M.ve['dau'], key=lambda d: np.linalg.norm(d[0] - Q[0]))
        cuoi = min(M.ve['dau'], key=lambda d: np.linalg.norm(d[0] - Q[-1]))
        nguoc = np.linalg.norm(cuoi[0] - Q[-1]) < np.linalg.norm(dau_[0] - Q[0])
        if nguoc:
            Q, R, dau_, lat = Q[::-1], R[::-1], cuoi, -lat
        if np.linalg.norm(dau_[0] - Q[0]) < .16:                          # cổ nối sau gáy vào thân, không gấp khúc
            mom = (dau_[1] - dau_[0]) / np.linalg.norm(dau_[1] - dau_[0])
            co, gay = dau_[0] - mom * .02, dau_[0] - mom * .095
            n_dau = max(3, int(len(Q) * .4))
            j = int(np.argmin(np.linalg.norm(Q[:n_dau] - gay, axis=1)))
            Q = np.concatenate([np.linspace(co, Q[j], 5)[:-1], Q[j:]])
            R = np.concatenate([np.full(4, R[j] * .85), R[j:]])
        t = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))])
        x = np.linspace(0, t[-1], 17)
        q = np.stack([np.interp(x, t, Q[:, 0]), np.interp(x, t, Q[:, 1])], 1)
        N = phap(q) * lat
        r = np.interp(x, t, R)[:, None] * .84
        vay = r * np.where(np.arange(len(x)) % 2, 1.34, .98)[:, None]      # sống lưng răng cưa
        c = np.empty((len(x), 3, 4))
        c[:] = tram
        c[:, 1] = sang
        ds.append(luoi(np.stack([q - N * r, q, q + N * vay], 1), (.009, .028, .009), c))
    for diem in M.ve['lua']:
        q = np.array(duong([(a, b, 0) for a, b in diem], 3))[:, :2]
        r = np.linspace(.024 if ra[0] else .017, .001, len(q))[:, None]
        c = np.empty((len(q), 2, 4))
        c[:] = tram
        c[:, 1] = giua
        ds.append(luoi(np.stack([q - phap(q) * r, q + phap(q) * r], 1), (.012, .012), c))
    mat = np.array(((-.004, .016), (.010, .007), (.026, .018), (.010, .025)))
    for tam, mom, tren in M.ve['dau']:
        k = np.linalg.norm(mom - tam) / .1 * .9
        t_ = (mom - tam) / np.linalg.norm(mom - tam)
        u_ = (tren - tam) / np.linalg.norm(tren - tam)
        P = np.array(DAU_BONG) * k
        for hinh, tg, nang, mau in ((P, cat_tai(P), .033, None), (mat * k, np.array(((0, 1, 2), (0, 2, 3))), .037, (58, 12, 6, 0))):
            q = kep((tam + hinh[:, :1] * t_ + hinh[:, 1:] * u_)[:, None, :])[:, 0]
            V = dat(q, nang * noi_)
            c = np.empty((len(V), 4))
            c[:] = mau or sang
            if mau is None:
                c[4:13] = giua
                c[[5, 7, 9, 11]] = tram
            ds.append(ra_luoi(V, np.tile(ra, (len(V), 1)), c, tg))
    return ghep(ds)


def tam_truoc_xa(M):
    """Tấm mặt trước bản nhẹ: nền son lì, trên đó là thân rồng, đầu rồng, đao lửa thếp sắc mép; mào đỉnh giữ khối."""
    ds = []
    zt = lambda y: np.where(y < 1.66, noi_suy(TRUOC, y), .262 - smooth(1.70, 2.06, y) * .140) + .006
    dat = lambda q, nang: np.concatenate([q, (zt(q[:, 1]) + nang)[:, None]], 1)
    trong = lambda y: np.maximum(cua(y), 0) + .002
    ngoai = lambda y: np.maximum(noi_suy(RONG, y) * .965, trong(y) + .004)
    ys = np.concatenate([np.linspace(.42, 1.60, 24), np.linspace(1.60, 1.76, 6)[1:]])
    for ben in (-1, 1):
        x = ben * (trong(ys)[:, None] + (ngoai(ys) - trong(ys))[:, None] * np.array((0, .5, 1.0))[None])
        q = np.stack([x, np.repeat(ys[:, None], 3, 1)], 2)
        c = np.empty((q.shape[0] * 3, 4))
        c[:] = (96, 11, 10, 0)
        ds.append(_tam(np.stack([dat(q[:, i], .002) for i in range(3)], 1), c, (0, 0, 1.0)))

    def kep(q):
        y = q[..., 1]
        x = q[..., 0]
        giu = np.clip(np.abs(x), trong(y) - .014, ngoai(y) + .008)
        return np.stack([np.where(y < 1.72, np.sign(x) * giu, x), y], -1)
    ds.append(bong_rong(M, dat, (0, 0, 1.0), kep))
    # mào đầu rồng trên nóc: giữ đúng đường bao ngọn lửa, lấy từ bản chạm đã làm mềm rồi giảm lưới
    ds.append(tam_truoc(lam_min(M, 1.6), 850, 1.74, lambda v: mau_xa(M, v[:, 0], v[:, 1], 2.4, (150, 60, 14), (176, 80, 18))))
    return ghep(ds)


def trong_da_giac(X, Y, P):
    trong = np.zeros(X.shape, bool)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        if ay != by:
            trong ^= ((ay > Y) != (by > Y)) & (X < ax + (bx - ax) * (Y - ay) / (by - ay))
    return trong


def mau_rong(M, v):
    """Màu tấm trước: rồng thếp sáng; giữa hai rồng là mây trầm trên nền son, viền sẫm tách thân khỏi nền."""
    x, y = v[:, 0], v[:, 1]
    c = M.mau(x, y)
    gan_, xa_ = _lay(M, 'rong', 1.2, x, y), _lay(M, 'rong', 5.5, x, y)
    nen = (1 - smooth(.10, .55, gan_)) * (1 - smooth(1.68, 1.74, y))
    may = smooth(.0035, .0095, M.lay('h', x, y))[:, None]
    mau = np.array((82, 9, 10)) * (1 - may) + np.array((168, 64, 15)) * may
    mau = mau * (1 - .36 * smooth(.04, .34, xa_))[:, None]
    c[:, :3] = c[:, :3] * (1.07 * (1 - nen))[:, None] + mau * nen[:, None]
    c[nen > .6, 3] = 0
    return c


def tam_truoc(M, so, y0=.40, to=None):
    """Tấm mặt trước: viền rồng quanh cửa và mào đầu rồng đỉnh vươn cao trên nóc, dày thật."""
    o = .0040 if y0 < 1 else .0055
    xs = np.arange(-.47, .47 + o, o)
    ys = np.arange(y0, 2.09 + o, o)
    zs = np.arange(.10, .45 + o, o)
    X, Y = np.meshgrid(xs, ys, indexing='ij')
    h = M.lay('h', X.ravel(), Y.ravel()).reshape(X.shape)
    A = noi_suy(RONG, Y)
    thanh = (np.abs(X) <= A * .97 + .002) & (Y < 1.79)
    mao = (h > .010) & (Y > 1.58)                                      # lưỡi đao vươn khỏi nóc
    mat = (thanh | mao) & ~(np.abs(X) < cua(Y) + .004)
    nhan, so_ = ndimage.label(mat)
    if so_ > 1:
        co = ndimage.sum(mat, nhan, range(1, so_ + 1))
        mat &= np.isin(nhan, 1 + np.nonzero(co > co.max() * .02)[0])
    d2 = (ndimage.distance_transform_edt(~mat) - ndimage.distance_transform_edt(mat)) * o
    d2 = ndimage.gaussian_filter(d2, .8)
    z0 = np.where(Y < 1.66, noi_suy(TRUOC, Y), .262 - smooth(1.70, 2.06, Y) * .140) + .006
    day = .030 + .022 * smooth(1.64, 1.78, Y) * (1 - smooth(1.86, 2.06, Y))     # mào dày hơn tấm dưới, thon dần về ngọn
    mat_z = z0 + h * 1.15
    sau_z = z0 - day
    Z = zs[None, None, :]
    f = np.maximum(np.maximum(d2[:, :, None], Z - mat_z[:, :, None]), sau_z[:, :, None] - Z).astype(np.float32)
    v, t, _, _ = measure.marching_cubes(f, 0.0, spacing=(o,) * 3)
    v = v + np.array((xs[0], ys[0], zs[0]))
    t = t.astype(np.int64)
    n = phap_tuyen(v, t)
    q = v[t]
    if np.einsum('ij,ij->i', q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() < 0:    # pháp tuyến quay ra ngoài
        n = -n
    v, n, _, t = thu(v, n, np.zeros((len(v), 4)), t, so)
    ij = np.stack([(v[:, 0] - xs[0]) / o, (v[:, 1] - ys[0]) / o])
    z0v = ndimage.map_coordinates(z0, ij, order=1)
    c = M.mau(v[:, 0], v[:, 1]) if to is None else to(v)
    lung = v[:, 2] < z0v + .45 * M.lay('h', v[:, 0], v[:, 1]) - .002      # lưng và thành: sơn son
    c[lung] = (*(SON * .95), 1)
    return ra_luoi(v, n, sam_duoi(c, n), t)


def ghep(ds):
    goc = np.cumsum([0] + [len(d[0]) for d in ds])
    v, n, c = (np.concatenate([d[i] for d in ds]) for i in range(3))
    t = np.concatenate([d[3] + g for d, g in zip(ds, goc)])
    return v, n, c, t


class Manh:
    """Mảnh lưới dựng thẳng: ống, tấm, khối tròn xoay."""

    def __init__(self):
        self.ds = []

    def them(self, v, n, mau, t):
        v = np.asarray(v, float)
        n = np.asarray(n, float)
        n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-12)
        c = np.empty((len(v), 4))
        c[:] = mau
        lg = tuong.loang(v.astype(np.float32) * 1.6)
        c[:, :3] = c[:, :3] * (np.clip(.95 + .1 * n[:, 1], .76, 1.06) * (1 + .06 * lg))[:, None]
        self.ds.append(ra_luoi(v, n, c, np.asarray(t, np.int64)))

    def luoi_(self, V, mau, ra):
        """Tấm lưới (ny, nx, 3), một mặt quay về phía ra."""
        ny, nx = V.shape[:2]
        idx = np.arange(ny * nx).reshape(ny, nx)
        a, b, c_, d = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
        t = np.concatenate([np.stack([a, b, c_], -1).reshape(-1, 3), np.stack([a, c_, d], -1).reshape(-1, 3)])
        v = V.reshape(-1, 3)
        n = phap_tuyen(v, t)
        r = np.broadcast_to(ra, V.shape).reshape(-1, 3)
        if (n * r).sum() < 0:
            n = -n
        m = np.array(mau, float)
        self.them(v, n, m.reshape(-1, 4) if m.ndim > 1 else m, t)

    def ong(self, P, r, mau, canh=8, det=1.0):
        P = np.asarray(P, float)
        R = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r) if np.ndim(r) else 2), r if np.ndim(r) else [r, r])
        D = np.gradient(P, axis=0)
        D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-12
        u = np.cross(D[0], (0, 0, 1) if abs(D[0][2]) < .9 else (1, 0, 0))
        a = np.arange(canh + 1) / canh * 2 * PI
        V, N = [], []
        for p, d, q in zip(P, D, R):
            u = u - d * (u @ d)
            u /= np.linalg.norm(u) + 1e-12
            w = np.cross(d, u)
            ra = np.cos(a)[:, None] * u + np.sin(a)[:, None] * w * det
            V.append(p + ra * q)
            N.append(np.cos(a)[:, None] * u * det + np.sin(a)[:, None] * w)
        V, N = np.array(V), np.array(N)
        ny, nx = len(P), canh + 1
        idx = np.arange(ny * nx).reshape(ny, nx)
        a_, b, c_, d_ = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
        t = np.concatenate([np.stack([a_, b, c_], -1).reshape(-1, 3), np.stack([a_, c_, d_], -1).reshape(-1, 3)])
        self.them(V.reshape(-1, 3), N.reshape(-1, 3), mau, t)

    def xong(self):
        return ghep(self.ds)


def long_kham(gan):
    """Lòng khám: viền son bóng quanh cửa, lòng sơn thẫm; phía sau trơn."""
    m = Manh()
    nu, nv = (11, 24) if gan else (8, 12)
    ys = np.concatenate([np.linspace(.40, 1.60, int(nv * .75)), np.linspace(1.60, 1.682, nv - int(nv * .75) + 1)[1:]])
    w = np.maximum(cua(ys), 0)
    zf = noi_suy(TRUOC, ys) + .006
    V = np.empty((len(ys), nu, 3))
    for j, y in enumerate(ys):
        k = min(1.0, w[j] / .06)
        x = np.array([-w[j], -w[j] - .030 * k, -w[j] * .9, -w[j] * .45, 0, w[j] * .45, w[j] * .9, w[j] + .030 * k, w[j]])
        z = np.array([zf[j] + .012, zf[j] - .10, -.08, -.175, -.19, -.175, -.08, zf[j] - .10, zf[j] + .012])
        t = np.linspace(0, 1, 9)
        s = np.linspace(0, 1, nu)
        V[j] = np.stack([np.interp(s, t, x), np.full(nu, y), np.interp(s, t, z)], 1)
    mau = np.empty((len(ys), nu, 4))
    sau = smooth(0, .22, np.minimum(np.linspace(0, 1, nu), 1 - np.linspace(0, 1, nu)))
    mau[:] = (*SON * .75, 1)
    mau[:, :, :3] = (SON * .75)[None, None] * (1 - sau[None, :, None]) + np.array((20, 5, 5))[None, None] * sau[None, :, None]
    mau[:, :, 3] = np.where(sau[None] > .5, 0, 1)
    m.luoi_(V, mau.reshape(-1, 4), np.array((0, 1.0, 0)) - V)
    # sàn lòng khám
    s = np.linspace(-1, 1, 12 if gan else 6)
    san = np.stack([np.stack([s * .22, np.full(len(s), .429), np.full(len(s), .31)], 1), np.stack([s * .18, np.full(len(s), .429), np.full(len(s), -.19)], 1)])
    m.luoi_(san, (42, 9, 8, 0), (0, 1, 0))
    # viền son nổi quanh cửa: gờ tròn bóng ôm đúng hình lỗ
    ys2 = np.concatenate([np.linspace(.43, 1.58, 34 if gan else 14), np.array([1.61, 1.635, 1.655, 1.67, 1.678])])
    for ben in (-1, 1):
        P = np.stack([ben * (cua(ys2) + .006), ys2, noi_suy(TRUOC, ys2) + .030], 1)
        P = np.concatenate([P, [(0, 1.683, float(noi_suy(TRUOC, 1.683)) + .030)]])
        m.ong(P, .0125, (126, 22, 30, 1), canh=5 if gan else 4)
        if gan:
            m.ong(P - np.array((ben * .010, 0, .014)), .008, (86, 14, 18, 1), canh=3)
    return m.xong()


def vien_nguoai(gan):
    """Mép son ngoài hai bên mặt trước (có hai chỗ nhọn như ảnh E1), và đường sống mỏng trên nóc."""
    m = Manh()
    ys = np.linspace(.44, 1.70, 38 if gan else 24)
    nhon = lambda y: .030 * np.maximum(0, 1 - np.abs(y - 1.345) / .055) + .030 * np.maximum(0, 1 - np.abs(y - .690) / .060)
    for ben in (-1, 1):
        x = ben * (noi_suy(RONG, ys) - .015 + .4 * nhon(ys))
        z = noi_suy(TRUOC, ys)
        trong_ = x - ben * .022
        vach = np.stack([np.stack([trong_, ys, z - .050], 1), np.stack([x, ys, z - .028], 1), np.stack([x, ys, z - .002], 1), np.stack([trong_, ys, z - .012], 1)], 1)
        for i, mau_, ra in ((0, (96, 16, 14, 1), (0, 0, -1.0)), (1, (132, 24, 18, 1), (ben, 0, 0)), (2, (150, 58, 16, 2), (0, 0, 1.0))):
            m.luoi_(vach[:, i:i + 2], mau_, np.array(ra))
    # cánh lửa sơn son, ngọn thếp: phần mào nhìn từ sườn (E1), ngả ra sau trên nóc
    q = 2.0 / 1848
    yz = lambda px, py: np.array((0, (1895 - py) * q, (px - 630) * q))
    for goc_, giua, ngon, r, xx in (((820, 330), (800, 160), (748, 52), .030, .030), ((800, 320), (752, 190), (714, 112), .024, .075),
                                    ((790, 345), (720, 220), (668, 168), .022, .105), ((830, 320), (836, 190), (792, 108), .020, .060),
                                    ((770, 360), (690, 262), (606, 152), .022, .125)):
        for ben in (-1, 1):
            P = np.array(duong([tuple(yz(*p) + (ben * xx, 0, 0)) for p in (goc_, giua, ngon)], 4 if gan else 2))
            m.ong(P, [r * 1.1, r * 1.25, r * .8, .004], (112, 22, 16, 1), canh=6 if gan else 4, det=.45)
            if gan:
                m.ong(P + (ben * r * .6, 0, .008), [r * .45, r * .5, r * .3, .002], (150, 70, 20, 2), canh=4)
    # sống nóc: từ sau mào chạy qua đỉnh xuống lưng, viền hạt nhỏ
    yy = np.array([1.40, 1.50, 1.60, 1.69, 1.76, 1.82, 1.855, 1.874, 1.874, 1.868])
    zz = np.array([*(noi_suy(LUNG, yy[:8]) - .004), .02, .14])
    P = np.array(duong([(0, y, z) for y, z in zip(yy, zz)], 3 if gan else 2))
    m.ong(P, [.006, .012, .012, .012], (110, 40, 14, 2), canh=6 if gan else 3)
    if gan:
        d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
        for x in np.arange(.08, d[-1], .062):
            p = np.array([np.interp(x, d, P[:, i]) for i in range(3)])
            m.ong(np.stack([p + (0, 0, 0), p + (0, .010, -.006), p + (0, .017, -.010)]), [.012, .010, .002], (150, 70, 20, 2), canh=5)
    return m.xong()


# ---------- đài sen (E1, E2, B2) ----------
def canh_sen(m, goc, r0, y0, r1, y1, rong, mau, gan, day=.026, cong=.03, vien=False):
    """Một cánh sen đẽo: mũi nhọn, sống giữa sắc, hai má cong trơn, mép dày."""
    ra = np.array((math.sin(goc), 0, math.cos(goc)))
    ngang = np.array((math.cos(goc), 0, -math.sin(goc)))
    ts = (0, .2, .42, .62, .78, .90, 1.0) if gan else (0, .45, .78, 1.0)
    ws = (.62, .90, 1.0, .86, .58, .30, .02) if gan else (.62, 1.0, .58, .02)
    V = []
    for t, w in zip(ts, ws):
        r = r0 + (r1 - r0) * t + cong * math.sin(PI * t) * (1 - .3 * t)
        y = y0 + (y1 - y0) * t
        hang = []
        for u in (-1, 0, 1):
            lung = day * math.sin(PI * (.14 + .80 * t)) if u == 0 else -.05 * (r1 / .42) * w * rong
            hang.append(ra * (r + lung) + ngang * (u * w * rong) + (0, y, 0))
        V.append(hang)
    V = np.array(V)
    lui = ra * day * 1.1
    mm = np.array(mau, float)
    if gan and vien:
        for i in (0, 2):
            m.ong(V[:, i] - ra * .0012, .0042, (*np.clip(mm[:3] * 1.04, 0, 255), 1), canh=3)
    for i in (0, 1):
        m.luoi_(V[:, i:i + 2], mm, ra)
    for i, huong in ((0, -ngang), (2, ngang)) if gan else ():
        m.luoi_(np.stack([V[:, i], V[:, i] - lui], 1), (*(mm[:3] * .8), 1), huong)
    if gan:
        lung_ = np.stack([V[:, 0] - lui, V[:, 2] - lui], 1)
        m.luoi_(lung_, (*(mm[:3] * .5), 1), -ra)


def toa_sen(gan):
    m = Manh()
    seg = 30 if gan else 14
    a = np.linspace(0, 2 * PI, seg + 1)
    # ruột đài: đế tròn, eo, thân đỡ khám
    prof = [(.0, .002), (.372, .002), (.392, .022), (.384, .070), (.350, .118), (.322, .142), (.326, .170), (.352, .25), (.372, .34), (.362, .40), (.330, .43), (.0, .43)]
    V = np.array([[(math.sin(t) * r, y, math.cos(t) * r * 1.0) for t in a] for r, y in prof])
    mau = np.empty((len(prof), seg + 1, 4))
    mau[:] = (*(SON * .82), 1)
    mau[5:7] = (*(SON * .6), 1)
    n = []
    for k, (r, y) in enumerate(prof):
        r0, y0 = prof[max(0, k - 1)]
        r1, y1 = prof[min(len(prof) - 1, k + 1)]
        l = math.hypot(y1 - y0, r1 - r0) or 1
        n.append([(math.sin(t) * (y1 - y0) / l, -(r1 - r0) / l, math.cos(t) * (y1 - y0) / l) for t in a])
    ny, nx = V.shape[:2]
    idx = np.arange(ny * nx).reshape(ny, nx)
    a_, b, c_, d_ = idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]
    t = np.concatenate([np.stack([a_, b, c_], -1).reshape(-1, 3), np.stack([a_, c_, d_], -1).reshape(-1, 3)])
    m.them(V.reshape(-1, 3), np.array(n).reshape(-1, 3), mau.reshape(-1, 4), t)
    son = (*SON, 1)
    son2 = (*(SON * 1.15), 1)
    son3 = (*(SON * .88), 1)
    n1 = 12
    for i in range(n1):                                              # vành đế: cánh úp thấp, mũi chúc xuống
        g = i / n1 * 2 * PI
        canh_sen(m, g, .354, .134, .400, .012, .106, son3, gan, .026, .014)
        canh_sen(m, g + PI / n1, .362, .098, .402, .006, .056, son2, gan, .008, .006)
    n2 = 10
    for i in range(n2):                                              # lớp cánh lớn ngửa
        g = (i + .5) / n2 * 2 * PI - PI / n2
        canh_sen(m, g, .316, .150, .440, .378, .148, son, gan, .048, .044, True)
    for i in range(n2):                                              # lớp cánh sau, mũi ló cao hơn
        g = i / n2 * 2 * PI - PI / n2 + PI / n2
        canh_sen(m, g + PI / n2, .318, .215, .430, .425, .104, son2, gan, .036, .030)
        if gan:
            canh_sen(m, g + PI / n2, .334, .158, .412, .262, .060, son3, gan, .012, .010)
    return m.xong()


# ---------- pho sơ sinh: theo ảnh hồ sơ chụp thẳng, pho không mặc áo, có thước (banquanlyditichhy 2026) ----------
# Đổi điểm ảnh hồ sơ sang đơn vị cảnh: x = (px - 347) * 0.002268, y = (942 - py) * 0.002268.
# Đầu trọn, tai dài, mặt bầu, mắt hé nhìn xuống, miệng mỉm; mình trần, khố thắt lưng có dải rủ;
# tay phải giơ chỉ trời, tay trái buông chỉ đất, lòng hướng ra; chân trần đứng.
DONG = (116, 35, 9, 2)          # sơn son thếp vàng ngả đồng đỏ, bóng
DONG_KHE = (56, 15, 6, 2)        # khe mắt, khe môi, lỗ mũi: chỉ thẫm đi, không đen
DONG_MOI = (124, 30, 9, 2)


def son_dong(N, v, n, c):
    """Nướng bóng hốc và độ trầm của nước đồng vào màu đỉnh (v theo toạ độ thật)."""
    che = 0
    for h, w in ((.010, .34), (.022, .36), (.052, .30)):
        f0 = tuong._noi(N.f, N.lo, N.v, v)
        che = che + w * np.clip((h - (tuong._noi(N.f, N.lo, N.v, v + n * h) - f0)) / h, 0, 1)
    nx, ny, nz = n[:, 0], n[:, 1], n[:, 2]
    he = .34 + .58 * np.clip(nz, 0, 1) ** 2.2 + .14 * ny + .05 * tuong.loang((v * 1.7).astype(np.float32))
    he = he * (1 - .34 * smooth(1.60, 1.665, v[:, 1]))
    he = np.clip(he * (1 - getattr(N, 'che_', .55) * che), .20, 1.02)
    anh = np.zeros(len(v))
    for huong, mu, k in (((.30, .50, .81), 22, 1.0), ((-.45, .10, .89), 40, .55), ((.05, -.35, .94), 60, .35)):
        L = np.array(huong) / np.linalg.norm(huong)
        anh += k * np.clip(n @ L, 0, 1) ** mu
    c = c.astype(float)
    c[:, :3] = c[:, :3] * he[:, None] + np.outer(anh * (1 - che) * (1 - .6 * smooth(1.61, 1.665, v[:, 1])), (112, 66, 20))
    return np.clip(c, 0, 255).astype(np.uint8)


def nan_luoi(N, so, agg=7):
    N.agg = agg
    v, n, c, t = N.luoi(so)
    return v, n, son_dong(N, v, n, c), t


def dau(gan=True):
    """Đầu tròn trọn như ảnh hồ sơ, không tóc xoăn, không mũ."""
    N = Nan((-.16, 1.27, -.12), (.16, 1.69, .19), .0026) if gan else Nan((-.1632, 1.27, -.12), (.1632, 1.69, .19), .0034)
    N.bang = [DONG]
    N.min_ = .45
    N.che_ = .30
    N.cau((0, 1.556, .012), (.111, .111, .114), DONG, .02)                 # sọ tròn
    N.cau((0, 1.505, .034), (.108, .120, .102), DONG, .03)                 # khối mặt
    for s in (-1, 1):
        N.cau((s * .046, 1.468, .072), (.050, .056, .056), DONG, .03)      # má bầu
        N.cau((s * .028, 1.422, .070), (.048, .042, .056), DONG, .035)     # hàm tròn
    N.cau((0, 1.397, .092), (.036, .025, .032), DONG, .025)                # cằm
    N.ong([(0, 1.43, .012), (0, 1.31, .012), (0, 1.250, .012)], [.055, .051, .054], DONG, .018)
    for y in (1.338, 1.312):                                               # ngấn cổ
        N.nep([(math.sin(a) * .052, y - .006 * math.cos(a), .012 + math.cos(a) * .052) for a in np.linspace(-1.9, 1.9, 24)], .0040, .0016)
    for s in (-1, 1):                                                      # hốc mắt nông, bầu mắt dưới mí
        N.cau((s * .044, 1.534, .159), (.034, .022, .022), DONG, .030, cat=True)
        N.cau((s * .043, 1.525, .110), (.028, .018, .022), DONG, .008)
    # mũi cao gọn, sống mũi liền với cung mày
    N.ong([(0, 1.556, .126), (0, 1.520, .138), (0, 1.488, .154)], [.0065, .0088, .0118], DONG, .012)
    N.cau((0, 1.485, .150), (.012, .011, .013), DONG, .010)
    for s in (-1, 1):
        N.cau((s * .0140, 1.481, .139), (.0100, .0088, .012), DONG, .009)
        N.cau((s * .0080, 1.4720, .148), (.0048, .0030, .007), DONG_KHE, .002, cat=True)
    # môi nhỏ khép, khoé hơi nhếch
    for s in (-1, 1):
        N.cau((s * .0105, 1.4500, .128), (.0165, .0068, .0108), DONG_MOI, .007)
    N.cau((0, 1.4368, .126), (.0200, .0084, .0118), DONG_MOI, .007)
    mieng = N.dan([(x, 1.4430 + .0056 * (abs(x) / .030) ** 2.4) for x in np.linspace(-.030, .030, 13)])
    N.nep(mieng, .0024, .0024)
    N.son_ong(mieng[1:-1], .0021, DONG_KHE)
    N.nep(N.dan([(0, 1.4700), (0, 1.4570)]), .0032, .0016)                 # nhân trung
    # mắt hé: khe hình lá liễu giữa mí trên dày và mí dưới mỏng
    for s in (-1, 1):
        giua = [(s * x, y) for x, y in ((.019, 1.5262), (.031, 1.5230), (.044, 1.5222), (.057, 1.5242), (.069, 1.5300))]
        tren = N.dan([(x, y + .0090 - .0040 * ((abs(x) - .044) / .025) ** 2) for x, y in giua], 0, 10)
        N.nep(tren, .0036, -.0030)
        duoi = N.dan([(x, y - .0062 + .0030 * ((abs(x) - .044) / .025) ** 2) for x, y in giua], 0, 10)
        N.nep(duoi, .0030, -.0016)
        khe = N.dan(giua, 0, 10)
        N.nep(khe, .0042, .0016)
        N.son_ong(khe[4:-4], .0036, DONG_KHE)
        N.son_ong(N.dan([(s * .0405, 1.5226), (s * .0475, 1.5226)], 0, 6), .0040, (38, 9, 4, 2))
        N.son_ong([(x, y + .0004, z) for x, y, z in duoi[6:-6]], .0018, (170, 80, 28, 2))
        may = N.dan([(s * x, y) for x, y in ((.011, 1.547), (.024, 1.561), (.046, 1.5665), (.068, 1.5595), (.083, 1.546))], 0, 10)
        N.nep(may, .0060, -.0027)
    # tai dài có vành, dái tai chảy
    for s in (-1, 1):
        N.cau((s * .106, 1.492, -.002), (.014, .054, .028), DONG, .016)
        N.cau((s * .101, 1.434, .006), (.012, .030, .017), DONG, .022)
        N.cau((s * .128, 1.500, .012), (.007, .030, .012), DONG, .004, cat=True)
        N.cau((s * .120, 1.488, .012), (.005, .011, .007), DONG, .003)
    return N


def than(gan=True):
    """Mình trẻ nhỏ tròn, bụng đầy, ngực phẳng; hai tay, hai chân, khố và đai."""
    N = Nan((-.26, .42, -.12), (.25, 1.34, .19), .0036 if gan else .0056)
    N.bang = [DONG]
    N.min_ = .6
    N.ong([(-.118, 1.226, .012), (0, 1.246, .012), (.118, 1.226, .012)], [.045, .048, .045], DONG, .03)      # vai xuôi
    for s in (-1, 1):
        N.ong([(s * .012, 1.282, .008), (s * .105, 1.240, .010)], [.030, .022], DONG, .035)                  # dốc cổ xuống vai

    def minh(x, y, z):                                                     # một thân tròn liền, không thắt eo
        rx = np.interp(y, [.86, .95, 1.05, 1.14, 1.20, 1.25], [.128, .129, .124, .121, .120, .100])
        rz = np.interp(y, [.86, .95, 1.05, 1.14, 1.20, 1.25], [.086, .098, .096, .082, .076, .060])
        zc = .022 + np.interp(y, [.86, 1.00, 1.15, 1.25], [.000, .010, .002, -.004])
        r = np.sqrt((x / rx) ** 2 + ((z - zc) / rz) ** 2)
        return np.maximum((r - 1) * np.minimum(rx, rz), np.maximum(y - 1.25, .86 - y))

    N.them((-.14, .84, -.09), (.14, 1.27, .14), minh, DONG, .030)
    N.cau((0, .952, .123), (.0058, .0062, .0070), DONG, .006, cat=True)    # rốn nông
    # tay phải (bên trái người xem): khuỷu tròn liền, cẳng tay đưa lên
    N.ong([(-.126, 1.228, .012), (-.176, 1.052, .038)], [.041, .034], DONG, .022)
    N.cau((-.176, 1.046, .044), (.033, .033, .033), DONG, .022)
    N.ong([(-.176, 1.046, .044), (-.172, 1.130, .086), (-.168, 1.212, .114)], [.035, .029, .022], DONG, .016)
    # tay trái buông trước khố
    N.ong([(.126, 1.228, .012), (.176, 1.048, .030)], [.043, .034], DONG, .022)
    N.cau((.176, 1.042, .032), (.035, .036, .035), DONG, .020)
    N.ong([(.176, 1.042, .032), (.170, .958, .078), (.158, .872, .112)], [.033, .028, .022], DONG, .014)
    for dy in (0, .014):                                                   # vòng đeo tay trái
        N.ong([(.174 + math.cos(a) * .035, 1.062 + dy + .004 * math.cos(a), .027 + math.sin(a) * .035) for a in np.linspace(0, 2 * PI, 30)], .0046, DONG, .002)
    for s in (-1, 1):                                                      # chân đầy, cổ chân liền bàn
        N.ong([(s * .066, .86, .016), (s * .100, .66, .024), (s * .108, .575, .030), (s * .110, .475, .022)], [.062, .051, .045, .031], DONG, .012)
        N.cau((s * .108, .575, .040), (.034, .036, .030), DONG, .02)       # gối
    # khố quấn: ống bầu dục có nếp xếp, gấu thẳng
    def kho(x, y, z):
        t = np.clip((.875 - y) / .19, 0, 1)
        rx, rz = .134 + .010 * t, .096 - .004 * t
        g = np.arctan2(x / rx, (z - .022) / rz)
        nep = .0036 * np.abs(np.sin(g * 11)) ** .6 * np.clip((.868 - y) / .03, 0, 1)
        r = np.sqrt((x / rx) ** 2 + ((z - .022) / rz) ** 2)
        ngang = (r - 1) * min(.096, .134) - nep
        return np.maximum(ngang, np.maximum(.690 - y, y - .880))

    N.them((-.16, .68, -.09), (.16, .89, .13), kho, DONG, .004)
    for y, r_ in ((.874, .0085), (.857, .0075)):                           # đai hai vòng
        N.ong([(math.sin(a) * .137, y - .006 * max(0, math.cos(a)), .022 + math.cos(a) * .101) for a in np.linspace(0, 2 * PI, 60)], r_, DONG, .002)
    N.cau((0, .860, .126), (.026, .022, .016), DONG, .006)                 # nút thắt
    for s in (-1, 1):
        N.ong([(0, .866, .130), (s * .024, .874, .134), (s * .033, .860, .130), (s * .012, .852, .132)], .0068, DONG, .003)

    def dai_ruy(x, y, z):                                                  # tấm dải phẳng rủ giữa, gấu xoè
        rong = np.interp(y, [.646, .668, .705, .862], [.060, .056, .030, .022])
        t = np.clip((.875 - y) / .19, 0, 1)
        zf = .022 + (.096 - .004 * t) * np.sqrt(np.clip(1 - (x / (.134 + .010 * t)) ** 2, 0, 1)) + .003
        return np.maximum(np.maximum(np.abs(x) - rong, np.abs(z - zf) - .0075), np.maximum((.646 + 2.5 * x * x) - y, y - .862))

    N.them((-.07, .64, .08), (.07, .87, .14), dai_ruy, DONG, .002)
    for s in (-1, 1):                                                      # nếp xếp hai bên dải
        for x0, x1 in ((.012, .020), (.024, .042), (.034, .060)):
            N.nep(N.dan([(s * x0, .838), (s * (x0 + x1) / 2, .770), (s * x1, .692)]), .0030, .0026)
    for x0, x1 in ((-.008, -.030), (.008, .030)):
        N.nep(N.dan([(x0, .820), (x0, .730), (x1, .652)]), .0028, .0022)
    return N


def ban_tay(phai, gan=True):
    """phai=True: tay phải chỉ trời (ngón trỏ thẳng, ngón cái tách, ba ngón gập);
    False: tay trái buông chỉ đất, lòng hướng ra, bốn ngón dài thẳng rời nhau, ngón cái xoè."""
    c = np.array((-.176, 1.285, .124) if phai else (.160, .800, .115))
    K = Nan(tuple(c - (.085, .11, .055)), tuple(c + (.085, .13 if phai else .10, .055)), .0019 if gan else .0034)
    K.bang = [DONG]
    K.min_ = .35
    if phai:
        K.ong([(-.168, 1.200, .113), (-.170, 1.235, .116)], .0215, DONG, .008)
        K.cau((-.171, 1.255, .117), (.031, .043, .016), DONG, .010)
        K.ong([(-.187, 1.270, .118), (-.189, 1.330, .119), (-.188, 1.395, .119)], [.0128, .0105, .0080], DONG, .004)   # trỏ
        for x, y in ((-.168, 1.290), (-.1515, 1.284), (-.136, 1.276)):                                                 # ba ngón gập
            K.ong([(x, y - .012, .122), (x, y + .012, .134), (x, y - .008, .147), (x, y - .034, .136)], [.0085, .0085, .0078, .0064], DONG, .0015)
        K.ong([(-.182, 1.232, .124), (-.208, 1.260, .130), (-.214, 1.304, .128)], [.0140, .0102, .0076], DONG, .004)   # cái
    else:
        K.ong([(.158, .878, .112), (.157, .845, .114)], .0215, DONG, .008)
        K.cau((.155, .820, .115), (.038, .044, .014), DONG, .010)
        for x0, x1, L in ((.183, .187, .078), (.1635, .1645, .090), (.144, .143, .084), (.125, .121, .066)):
            K.ong([(x0, .800, .117), ((x0 + x1) / 2, .800 - L * .55, .121), (x1, .800 - L, .120)], [.0088, .0078, .0060], DONG, .0012)
        K.ong([(.180, .845, .118), (.208, .815, .126), (.214, .768, .125)], [.0130, .0095, .0068], DONG, .003)
        K.cau((.153, .818, .134), (.016, .022, .008), DONG, .004, cat=True)       # lòng tay trũng
    return K


CHAN_MAU = (78, 26, 9, 2)


def ban_chan(s, gan=True):
    """Bàn chân trần đứng trên đáy khám (y = .43), năm ngón rõ, sẫm hơn thân."""
    c = np.array((s * .114, .468, .055))
    K = Nan(tuple(c - (.060, .045, .085)), tuple(c + (.060, .075, .095)), .0021 if gan else .0040)
    K.bang = [CHAN_MAU]
    K.min_ = .35
    K.ong([(s * .110, .520, .020), (s * .111, .462, .024)], [.031, .029], CHAN_MAU, .010)
    K.cau((s * .112, .452, .026), (.029, .022, .034), CHAN_MAU, .016)                 # gót
    K.cau((s * .114, .449, .066), (.037, .019, .052), CHAN_MAU, .016)                 # mu bàn
    ngon = ((-.0255, .0108, .136), (-.0065, .0082, .134), (.0095, .0076, .129), (.0235, .0070, .121), (.0355, .0064, .111))
    for dx_, r, z in ngon:
        x = s * (.114 + dx_)
        K.ong([(s * (.114 + dx_ * .8), .446, .095), (x, .4305 + r, z)], [r * 1.05, r], CHAN_MAU, .002)
    for (a, ra, za), (b, rb, zb) in zip(ngon[:-1], ngon[1:]):                          # khe giữa các ngón
        x = s * (.114 + (a + ra + b - rb) / 2)
        K.ong([(x, .452, .108), (x, .440, max(za, zb) + .012)], .0022, CHAN_MAU, .001, cat=True)
    return K


def luoi_dau(gan):
    v, n, c, t = nan_luoi(dau(gan), 5200, 3) if gan else dau_guong(1700)
    goc = np.array((0, 1.262, .012), np.float32)
    return (v - goc) * np.float32(.965) + goc, n, c, t


def dau_guong(so):
    """Đầu bản nhẹ: lưới thưa giảm tự do làm hai nửa lệch nhau, nên chỉ giảm một nửa rồi soi gương."""
    N = dau(False)
    N.f = ndimage.gaussian_filter(N.f, N.min_).astype(np.float32)
    N.min_ = 0
    i0 = int(round(-N.lo[0] / N.v))
    assert abs(N.lo[0] + i0 * N.v) < 1e-5, 'mặt phẳng giữa phải rơi đúng lưới'
    N.f, N.nhan = N.f[i0:], N.nhan[i0:]
    N.lo = N.lo.copy()
    N.lo[0] = 0
    v, n, c, t = nan_luoi(N, so // 2, 3)
    canh = np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), axis=1)
    duy, dem = np.unique(canh, axis=0, return_counts=True)
    bien = np.unique(duy[dem == 1])
    bien = bien[v[bien, 0] < .012]
    v, n = v.copy(), n.copy()
    v[bien, 0] = 0
    n[bien, 0] = 0
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
    g = np.array((-1, 1, 1), np.float32)
    return np.concatenate([v, v * g]), np.concatenate([n, n * g]), np.concatenate([c, c]), np.concatenate([t, t[:, ::-1] + len(v)])


def luoi_than(gan):
    ds = [nan_luoi(than(gan), 4200 if gan else 1000, 5)]
    for phai in (True, False):
        ds.append(nan_luoi(ban_tay(phai, gan), 1300 if gan else 220, 5 if gan else 7))
    return ghep(ds)


def luoi_chan(gan):
    return ghep([nan_luoi(ban_chan(s_, gan), 800 if gan else 120, 3 if gan else 7) for s_ in (-1, 1)])


# ---------- áo choàng vải kim sa và cổ áo (E0): ở chùa tượng đang khoác, che kín thân ----------
VAI = (122, 112, 10, 0)
VAI_KHE = (46, 40, 2, 0)
SA = (176, 156, 34, 2)
GAM = (150, 24, 20, 0)
GAM_VANG = (224, 172, 50, 2)
HOA = (232, 196, 204, 0)
NHUY = (150, 40, 90, 0)
HAT_XANH = (18, 62, 44, 1)


def than_ao(a, y, them=0.0):
    """Điểm trên mặt áo: a là góc quanh trục (0 là chính diện), y là cao."""
    rx = np.interp(y, [.50, .62, .82, 1.02, 1.16, 1.240, 1.290, 1.322], [.192, .180, .164, .154, .158, .136, .090, .055])
    rz = np.interp(y, [.50, .62, .82, 1.02, 1.16, 1.240, 1.290, 1.322], [.148, .142, .134, .130, .112, .096, .072, .055])
    xuoi = float(np.clip((1.18 - y) / .30, 0, 1))                         # vải rủ: nếp sâu dần xuống gấu, mềm và không đều
    gap = (.027 * math.sin(a * 9 + .7 + 1.1 * math.sin(a * 3)) + .010 * math.sin(a * 17 - y * 7)) * xuoi + .004 * math.sin(a * 23) * xuoi
    y = y + .012 * math.sin(a * 7 + 1.3) * float(np.clip((.62 - y) / .15, 0, 1))       # gấu áo lượn
    return np.array((math.sin(a) * (rx + gap + them), y, .030 + math.cos(a) * (rz + gap + them)))


def phap_ao(a, y):
    p, q, r = than_ao(a, y), than_ao(a + .02, y), than_ao(a, y + .012)
    n = np.cross(q - p, r - p)
    n /= np.linalg.norm(n) + 1e-12
    return n if n @ np.array((math.sin(a), .2, math.cos(a))) > 0 else -n


def dia(m, a, y, r, mau, nang, canh=6, rx=1.0):
    """Một hạt dẹt (kim sa, hoa gấm) áp trên mặt áo."""
    n = phap_ao(a, y)
    p = than_ao(a, y, nang)
    u = np.cross((0, 1, 0), n)
    u /= np.linalg.norm(u) + 1e-12
    w = np.cross(n, u)
    g = np.arange(canh) / canh * 2 * PI
    V = np.concatenate([[p + n * r * .22], p + (np.cos(g)[:, None] * u * rx + np.sin(g)[:, None] * w) * r])
    N = np.concatenate([[n], n + (np.cos(g)[:, None] * u + np.sin(g)[:, None] * w) * .35])
    m.them(V, N, mau, [(0, 1 + k, 1 + (k + 1) % canh) for k in range(canh)])


def ao(gan):
    m = Manh()
    na, ny = (64, 22) if gan else (24, 9)
    aa = np.linspace(-PI, PI, na)
    yy = np.linspace(.506, 1.322, ny)
    V = np.array([[than_ao(a, y) for a in aa] for y in yy])
    mau = np.empty((ny, na, 4))
    for j, y in enumerate(yy):
        for i, a in enumerate(aa):
            k = .5 + .5 * math.sin(a * 9 + .7 + 1.1 * math.sin(a * 3))
            mau[j, i] = tuple(VAI_KHE[q] + (VAI[q] - VAI_KHE[q]) * (1.0 if y > 1.23 else k) for q in range(3)) + (0,)
    m.luoi_(V, mau.reshape(-1, 4), V - np.array((0, .8, .03)))
    # kim sa xếp hàng so le
    buoc_y, buoc_a = (.0375, .215) if gan else (.095, .50)
    j = 0
    y = 1.205
    while y > .535:
        a = -1.62 + (j % 2) * buoc_a / 2
        while a < 1.62:
            if not (-1.02 < a < -.62):                      # chừa chỗ cho nẹp gấm
                k = .72 + .4 * abs(math.sin(a * 7.3 + j * 2.1))
                dia(m, a, y, .0105 if gan else .019, (SA[0] * k, SA[1] * k, SA[2] * k, 2), .0045, 6 if gan else 4)
            a += buoc_a
        y -= buoc_y
        j += 1
    # cổ áo gấm đỏ: băng quanh cổ, viền vàng, hoa tròn và đá xanh
    def bang(y0, y1, mau_, nang, n=60 if gan else 20):
        A = np.linspace(-PI, PI, n)
        m.luoi_(np.array([[than_ao(a, y, nang) for a in A] for y in (y0, (y0 + y1) / 2, y1)]), mau_, np.array([[(math.sin(a), .3, math.cos(a)) for a in A]] * 3))

    bang(1.228, 1.316, GAM, .010)
    for y0 in (1.228, 1.313):
        bang(y0 - .004, y0 + .005, GAM_VANG, .0135)
    for i, a in enumerate(np.linspace(-1.9, 1.9, 9)):
        if i % 2 == 0:
            dia(m, a, 1.272, .0215, HOA, .015, 10 if gan else 5)
            if gan:
                dia(m, a, 1.272, .0120, NHUY, .018, 8)
                dia(m, a, 1.272, .0058, HOA, .021, 6)
        else:
            dia(m, a, 1.272, .0150, HAT_XANH, .015, 8 if gan else 4)
    if gan:                                                  # lưới chỉ vàng trên cổ áo
        for a in np.linspace(-1.9, 1.9, 16):
            for d in (-1, 1):
                P = [than_ao(a + d * .10 * t, 1.236 + .074 * (t + 1) / 2, .0128) for t in np.linspace(-1, 1, 4)]
                m.ong(np.array(P), .0018, GAM_VANG, canh=3)
    # nẹp gấm chạy dọc bên trái người xem
    ys = np.linspace(1.228, .53, 24 if gan else 8)
    for da_, mau_, nang in (((-1.02, -.62), GAM, .010), ((-1.035, -.995), GAM_VANG, .0135), ((-.645, -.605), GAM_VANG, .0135)):
        A = np.linspace(*da_, 4)
        m.luoi_(np.array([[than_ao(a, y, nang) for a in A] for y in ys]), mau_, np.array([[(math.sin(a), 0, math.cos(a)) for a in A]] * len(ys)))
    y = 1.182
    while y > .56:
        dia(m, -.82, y, .0195, HOA, .015, 10 if gan else 5)
        if gan:
            dia(m, -.82, y, .0110, NHUY, .018, 8)
            dia(m, -.82, y, .0052, HOA, .021, 6)
        y -= .092
    return m.xong()


# ---------- nét mặt rồng: khối nhỏ, sắc, đọc được từ xa ----------
def net_rong(noi, dat, gan):
    """noi: bản đồ đã ghi vị trí; dat(u, v, nang) -> (điểm 3D trên mặt chạm, pháp tuyến)."""
    m = Manh()
    seg = 6 if gan else 5
    for loai, ds, ty in noi.net3:
        k = ty / (2.0 / 1848)                      # cỡ so với nét vẽ trên ảnh E1
        k = min(k, 1.15)
        if loai in ('mat', 'mat_to', 'mat_nho'):
            r = {'mat_to': .0115, 'mat_nho': .0064}.get(loai, .0090 * k)          # mắt gỗ thếp lồi dài, mí trên đè
            u, v = ds[0]
            p, n = dat(u, v, -r * .38)
            a1 = np.cross(n, (0, 1.0, 0))
            a1 /= np.linalg.norm(a1) + 1e-12
            a2 = np.cross(a1, n)
            vong = np.linspace(0, PI / 2, 3 if gan else 2)
            b = np.linspace(0, 2 * PI, seg + 1)
            V = np.array([[p + r * (1.5 * math.cos(e) * np.cos(b_) * a1 + .66 * math.cos(e) * np.sin(b_) * a2 + .8 * math.sin(e) * n) for b_ in b] for e in vong])
            m.luoi_(V, (176, 92, 26, 2), V - p)
            if gan:
                m.ong(np.array([p + n * r * .55 + r * 1.65 * math.cos(t) * a1 + r * .95 * math.sin(t) * a2 for t in np.linspace(.08 * PI, .92 * PI, 7)]), [r * .14, r * .42, r * .14], (150, 58, 16, 2), canh=4)
            continue
        if not gan:
            continue
        if loai == 'vay':
            Q = np.array([dat(a, b, .0040)[0] for a, b in ds])
            T = (Q[1] + Q[2]) / 2 - (Q[0] + Q[3]) / 2
            T /= np.linalg.norm(T) + 1e-12
            V = np.stack([Q, Q - T * .0078])
            V[1, 1:3] -= T * .0012
            V[1, :, 2] -= .0034
            mau = np.empty((2, 4, 4))
            mau[0], mau[1] = (228, 132, 38, 2), (96, 30, 9, 2)
            m.luoi_(V, mau.reshape(-1, 4), np.array((0, 0, 1.0)))
            continue
        if loai in ('go', 'mieng2'):
            P = np.array(duong([(a, b, 0) for a, b in ds], 2))
            Q = np.array([dat(a, b, .0012)[0] for a, b, _ in P])
            if loai == 'go':
                m.ong(Q, [.0014, .0038, .0030, .0008], (196, 100, 28, 2), canh=4)
            else:
                m.ong(Q, [.0012, .0048, .0040, .0009], (46, 10, 6, 1), canh=4)
            continue
        nang = {'may': .002, 'mieng': .001, 'mui': .001}[loai]
        P = np.array(duong([(a, b, 0) for a, b in ds], 4 if gan else 2))
        Q = np.array([dat(a, b, nang)[0] for a, b, _ in P])
        if loai == 'may':
            m.ong(Q, [.002, .0085 * k, .0075 * k, .0015], (214, 138, 42, 2), canh=5 if gan else 3)
        elif loai == 'mieng':
            m.ong(Q, [.001, .0045 * k, .0034 * k, .0008], (58, 16, 8, 0), canh=4)
        else:
            m.ong(Q, .0038 * k, (58, 16, 8, 0), canh=4)
    return m.xong()


def dat_suon(noi, ben):
    def dat(z, y, nang):
        x, zz, _ = nua_tiet_dien(float(y), 160)
        i = np.argsort(zz)
        xm = float(np.interp(z, zz[i], x[i]))
        h = float(noi.lay('h', np.array([z]), np.array([y]))[0]) * float(1 - .45 * smooth(.13, .29, z))   # như vo_kham, kẻo nét lơ lửng
        xx, zz2, _ = nua_tiet_dien(float(y) + .02, 160)
        j = np.argsort(zz2)
        dy = (float(np.interp(z, zz2[j], xx[j])) - xm) / .02
        n = np.array((ben, -dy, 0.0))
        n /= np.linalg.norm(n)
        return np.array((ben * xm, y, z)) + n * (h + nang), n
    return dat


def dat_truoc(noi):
    def dat(x, y, nang):
        z0 = (float(noi_suy(TRUOC, y)) if y < 1.66 else .262 - float(smooth(1.70, 2.06, y)) * .140) + .006
        h = float(noi.lay('h', np.array([x]), np.array([y]))[0])
        return np.array((x, y, z0 + h * 1.15 + nang)), np.array((0.0, 0.0, 1.0))
    return dat


def lam_min(noi, k=3.2):
    """Bản đồ chạm đã làm mềm cho bản nhẹ: lưới thưa không đuổi kịp khe nhỏ, giữ khe chỉ thành nhàu."""
    m = copy.copy(noi)
    m.h = ndimage.gaussian_filter(noi.h, k)
    m.vang = ndimage.gaussian_filter(noi.vang, k * .6)
    m.khe = noi.khe * 0 + ndimage.gaussian_filter(noi.khe, k * .8) * .8
    m.go = ndimage.gaussian_filter(noi.go, k * .8)
    m.toi = ndimage.gaussian_filter(noi.toi, k * .8)
    return m


# Nét đồ từ ảnh TTXVN chụp xéo; nắn cả khám cho khớp cửa và đường bao ảnh hồ sơ chụp thẳng có thước.
NAN_Y = [(0, 0), (.40, .40), (.72, .735), (1.31, 1.467), (1.682, 1.783), (1.875, 1.915), (2.09, 2.062)]
NAN_X = [(0, 1.10), (1.31, 1.10), (1.46, 1.02), (1.58, .98), (1.68, .91), (1.76, .82), (2.09, .80)]


def nan_kham(d):
    v, n, c, t = d
    y = v[:, 1].astype(float)
    sx = noi_suy(NAN_X, y)
    dy = (noi_suy(NAN_Y, y + .01) - noi_suy(NAN_Y, y - .01)) / .02
    w = v.copy()
    w[:, 0] = v[:, 0] * sx
    w[:, 1] = noi_suy(NAN_Y, y)
    m = n / np.stack([sx, dy, np.ones_like(y)], 1)
    m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12
    return w.astype(np.float32), m.astype(np.float32), c, t


def tuoi(d, k):
    v, n, c, t = d
    c = c.astype(float)
    c[:, :3] *= k
    return v, n, np.clip(c, 0, 255).astype(np.uint8), t


def beo(d, k):
    v, n, c, t = d
    w = v * np.array((k, 1, k), np.float32)
    m = n / np.array((k, 1, k), np.float32)
    m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12
    return w, m.astype(np.float32), c, t


# ====================================================================== gom, gói
def dung():
    trai = Noi(-.52, .36, .36, 2.06)
    suon_trai(trai)
    day_kin(trai, -.26, .28, .42, 1.82, hat=3)
    trai.xong()
    phai = Noi(-.52, .36, .36, 2.06)
    suon_phai(phai)
    day_kin(phai, -.26, .28, .42, 1.82, hat=7)
    phai.xong()
    truoc = Noi(-.47, .47, .38, 2.09, .0026)
    mat_truoc(truoc)
    day_kin(truoc, -.37, .37, .42, 1.70, lambda x, y: cua(y) + .018 < abs(x) < noi_suy(RONG, y) * .93, hat=11)
    truoc.xong()
    cac = {}
    for muc, gan in (('gan', True), ('xa', False)):
        cac[muc] = {
            'kham_than': ghep([vo_kham(trai, -1, 6300, True), vo_kham(phai, 1, 6300, True)]) if gan else ghep([vo_kham_xa(trai, -1), vo_kham_xa(phai, 1)]),
            'kham_mat': tam_truoc(truoc, 10000, to=lambda v: mau_rong(truoc, v)) if gan else tam_truoc_xa(truoc),
            'kham_vien': ghep([long_kham(gan), vien_nguoai(gan)]),
            'toa_sen': tuoi(beo(toa_sen(gan), 1.17), 1.12),
            'so_sinh_dau': luoi_dau(gan),
            'so_sinh_than': luoi_than(gan),
            'so_sinh_chan': luoi_chan(gan),
            'so_sinh_ao': ao(gan),
        }
        if gan:
            cac[muc]['rong_net'] = ghep([net_rong(trai, dat_suon(trai, -1), gan), net_rong(phai, dat_suon(phai, 1), gan), net_rong(truoc, dat_truoc(truoc), gan)])
        for ten in [t_ for t_ in ('kham_than', 'kham_mat', 'kham_vien', 'rong_net') if t_ in cac[muc]]:
            cac[muc][ten] = nan_kham(cac[muc][ten])
    return cac


if __name__ == '__main__':
    cac = dung()
    nho = os.environ.get('TUONG_NHO') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '.tuong')
    os.makedirs(nho, exist_ok=True)
    for muc, duoi in (('gan', ''), ('xa', '-nhe')):
        ds = []
        tong = 0
        for ten, (v, n, c, t) in cac[muc].items():
            print(muc, ten, len(v), 'đỉnh', len(t), 'mặt')
            tong += len(t)
            ds.append((ten, [(muc, v, n, c, t)]))
        print(muc, 'TỔNG', tong, 'tam giác')
        goi(ds, os.path.join(GOC, 'art', '3d', f'chua-so-sinh{duoi}.bin'))
