# Đắp vải thành khối đặc lên một khối Nan (như tượng gỗ chạm), thay cho tấm mỏng trông như nhựa.
import numpy as np
from scipy.spatial import cKDTree

import tuong
from tuong import duong

PI = np.pi


def tam_vai(A, B, song=3.0, sau=.016, phong=0.0, n=150, ra=(0, 0, 1)):
    """Điểm rải đều trên tấm vải căng giữa hai đường mép; trả (điểm, đường gấu)."""
    A = np.array(duong([tuple(q) for q in A], 24), float)
    B = np.array(duong([tuple(q) for q in B], 24), float)
    u = np.linspace(0, 1, n)
    a = np.stack([np.interp(u, np.linspace(0, 1, len(A)), A[:, i]) for i in range(3)], 1)
    b = np.stack([np.interp(u, np.linspace(0, 1, len(B)), B[:, i]) for i in range(3)], 1)
    v = np.linspace(0, 1, n)[:, None, None]
    P = a[None] * (1 - v) + b[None] * v
    t, w = u[None, :], v[:, :, 0]
    gon = sau * np.sin(t * song * 2 * PI + 1.7 * w) * (.25 + .75 * np.sin(PI * np.minimum(.12 + .88 * w, 1) * .62))
    r = np.array(ra, float) / np.linalg.norm(ra)
    P = P + r[None, None, :] * (gon + phong * np.sin(PI * w))[:, :, None]
    return P.reshape(-1, 3), np.array(duong([tuple(q) for q in P[-1][::6]], 4), float)


class Dap:
    def __init__(self, N):
        self.N = N
        X, Y, Z = np.meshgrid(*N.X, indexing='ij')
        self.hinh = X.shape
        self.Q = np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1).astype(np.float32)

    def hop(self, d, k=.012, mau=None):
        N = self.N
        a = N.f
        h = np.maximum(k - np.abs(a - d), 0) / k
        if mau is not None:
            N.nhan = np.where(d < np.minimum(a, .004), N._mau(mau), N.nhan).astype(N.nhan.dtype)
        N.f = (np.minimum(a, d) - h * h * k * .25).astype(np.float32)

    def _gan(self, P, le):
        lo, hi = P.min(0) - le, P.max(0) + le
        return ((self.Q >= lo) & (self.Q <= hi)).all(1)

    def tam(self, A, B, day=.012, k=.012, mau=None, gau=None, r_gau=.014, mau_gau=None, **kw):
        """Một tấm vải dày 2*day giữa hai đường mép; mau_gau: cuộn viền ở gấu."""
        P, g = tam_vai(A, B, **kw)
        trong = self._gan(P, .05)
        d = np.ones(len(self.Q), np.float32)
        d[trong] = cKDTree(P).query(self.Q[trong], distance_upper_bound=.06, workers=2)[0].clip(0, .06) - day
        self.hop(d.reshape(self.hinh), k, mau)
        if mau_gau is not None:
            self.ong(list(g), [r_gau * .8, r_gau, r_gau * .8], .006, mau_gau)

    def ong(self, ds, r, k=.014, mau=None):
        """Gờ tròn chạy theo đường cong (nếp nổi, cạp, gấu)."""
        P = np.array(duong([tuple(q) for q in ds], 40), float)
        rr = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r)
        trong = self._gan(P, .08)
        d = np.ones(len(self.Q), np.float32)
        kc, i = cKDTree(P).query(self.Q[trong], workers=2)
        d[trong] = kc - rr[i]
        self.hop(d.reshape(self.hinh), k, mau)
