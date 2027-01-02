# Đồ nghề chung cho các pho còn thiếu của chùa Keo (mỗi pho một tệp tuong_*.py), không sửa tuong.py.
# Toạ độ như tuong.py: y hướng lên, tượng nhìn về +z, pho Tam Thế ngồi cao 2.0.
# Tai dùng tuong.tai_phat (khối đặc đã soát đạt).
import math
import numpy as np
from scipy.ndimage import gaussian_filter

import tuong
from tuong import Nan, duong
from tuong_cd import Luoi

PI = math.pi

# (r, g, b, hạng): 0 mờ, 1 sơn bóng, 2 thếp vàng mòn
DEN = (22, 16, 13, 0)
MAY_SON = (36, 26, 20, 1)
TRANG = (226, 216, 196, 1)
MOI_SON = (150, 34, 26, 1)
SON_DO = (140, 30, 24, 1)
SON_THAM = (92, 20, 16, 1)
VANG = tuong.VIEN
AO_VANG = tuong.TRONG
AO_NAU = tuong.AO


def them_hat(K, so, luoi):
    """Ghép hạt tóc xoắn (tuong.num) vào lưới đầu Phật."""
    v, n, c, t = luoi
    if not getattr(K, 'hat', None):
        return v, n, c, t
    hv, hn, hc, ht = tuong.num(K.hat, so < 3000)
    return np.concatenate([v, hv]), np.concatenate([n, hn]), np.concatenate([c, hc]), np.concatenate([t, ht + len(v)])


class Bien:
    """Bọc một khối để dời, xoay, phóng sau khi dựng lưới (đầu nghiêng, người đặt lên bệ)."""

    def __init__(self, khoi, ham):
        self.khoi, self.ham = khoi, ham
        self.phu = [(Bien(p, ham), gan, xa) for p, gan, xa in getattr(khoi, 'phu', [])]

    def luoi(self, x):
        v, n, c, t = them_hat(self.khoi, x, self.khoi.luoi(x))
        v, n = self.ham(v.astype(np.float32), n.astype(np.float32))
        return v.astype(np.float32), n.astype(np.float32), c, t


def xoay_quanh(tam, quay=0.0, cui=0.0, nghieng=0.0, doi=(0, 0, 0), phong=1.0):
    """quay: quanh trục đứng (+ là ngoảnh về bên phải người xem); cui: + là cúi; nghieng: + là ngả sang phải người xem."""
    cq, sq, cc, sc, cn, sn = math.cos(quay), math.sin(quay), math.cos(cui), math.sin(cui), math.cos(nghieng), math.sin(nghieng)
    Rq = np.array(((cq, 0, sq), (0, 1, 0), (-sq, 0, cq)))
    Rc = np.array(((1, 0, 0), (0, cc, -sc), (0, sc, cc)))
    Rn = np.array(((cn, sn, 0), (-sn, cn, 0), (0, 0, 1)))
    R = (Rn @ Rq @ Rc).astype(np.float32)
    tam, doi = np.array(tam, np.float32), np.array(doi, np.float32)

    def ham(v, n):
        return (v - tam) @ R.T * phong + tam + doi, n @ R.T

    return ham


def khoi(lo, hi, o, nuong=True, min_=.8, kim=.3, thay=None, mau_nen=None):
    N = Nan(lo, hi, o)
    N.nuong = nuong
    N.min_ = min_
    N.kim = kim
    if thay:
        N.thay = thay
    if mau_nen:
        N.bang = [mau_nen]
    return N


# ---------- Tai người già: đắp liền vào khối đầu, bám theo mặt sọ nên không thể vểnh như quai ----------
VIEN_TAI = ((-.004, 1.627), (.026, 1.617), (.043, 1.592), (.047, 1.56), (.04, 1.525), (.043, 1.492), (.035, 1.462), (.029, 1.43),
            (.027, 1.396), (.016, 1.369), (-.002, 1.359), (-.019, 1.369), (-.027, 1.397), (-.032, 1.44), (-.042, 1.49), (-.053, 1.54),
            (-.055, 1.578), (-.043, 1.611), (-.022, 1.626), (-.004, 1.627))


def tai_lien(N, da_mau, dinh=1.626, cao=.84, noi=1.0, zc=-.022):
    """dinh: đỉnh tai; cao: co chiều cao so với tai Phật; noi: độ nổi của tai khỏi mặt sọ."""
    m = N.f < 0
    xs = N.X[0]
    vien_ = np.array(duong([(zl, y, 0) for zl, y in VIEN_TAI], 8))[:, :2]
    bac = lambda v, a, b: np.clip((v - a) / (b - a), 0, 1)
    for ben in (-1, 1):
        if ben > 0:
            i = len(xs) - 1 - np.argmax(m[::-1], axis=0)
            mat = xs[i]
        else:
            mat = -xs[np.argmax(m, axis=0)]
        mat = np.where(m.any(axis=0), mat, .08)
        mat = gaussian_filter(np.maximum(mat, .115), 5)                 # mặt sọ làm mềm (y, z)

        def ham(x, y, z, ben=ben, mat=mat):
            iy = np.clip(np.rint((y.ravel() - N.lo[1]) / N.v).astype(int), 0, mat.shape[0] - 1)
            iz = np.clip(np.rint((z.ravel() - N.lo[2]) / N.v).astype(int), 0, mat.shape[1] - 1)
            nen = mat[np.ix_(iy, iz)]
            yy, zz = np.broadcast_arrays(y[0], z[0])
            yo = 1.627 - (dinh - yy) / cao                              # về hệ toạ độ của viền
            zl = zz - zc + .17 * (yy - 1.5)
            d = np.full(yy.shape, 9.0)
            trong = np.zeros(yy.shape, bool)
            for (ax, ay), (bx, by) in zip(vien_[:-1], vien_[1:]):
                px, py, ex, ey = zl - ax, yo - ay, bx - ax, by - ay
                t = np.clip((px * ex + py * ey) / max(ex * ex + ey * ey, 1e-12), 0, 1)
                d = np.minimum(d, np.hypot(px - ex * t, (py - ey * t) * cao))
                if ey:
                    trong ^= ((ay > yo) != (by > yo)) & (zl < ax + ex * (yo - ay) / ey)
            d2 = np.where(trong, -d, d)
            sau = np.maximum(-d2, 0)
            vanh = bac(yo, 1.43, 1.48) * (1 - bac(zl, .012, .03) * bac(-yo, -1.56, -1.53))
            g = lambda z0, y0, rz, ry: np.exp(-(((zl - z0) / rz) ** 2 + ((yo - y0) / ry) ** 2))
            h = (.0115 + vanh * .0135 * np.exp(-((sau - .008) / .0075) ** 2) - vanh * .0085 * np.exp(-((sau - .022) / .0065) ** 2)
                 + .006 * bac(-zl, 0, .05) + .004 * bac(-yo, -1.44, -1.40) * bac(sau, 0, .016)
                 - .013 * g(.006, 1.503, .015, .028) + .012 * g(.031, 1.488, .008, .014) + .0085 * g(-.017, 1.515, .0075, .036)
                 + .007 * g(.016, 1.526, .016, .007) + .006 * g(-.004, 1.556, .016, .007) - .006 * g(-.004, 1.578, .012, .013)
                 - .004 * g(-.002, 1.394, .005, .028))
            h = np.maximum(h * noi, .002)
            r = .0055
            ra = ben * x - (nen + (.0)) 
            a = np.maximum(ra - (h - r)[None], (-.03 + r) - ra)
            b = d2[None] + r
            return np.hypot(np.maximum(a, 0), np.maximum(b, 0)) + np.minimum(np.maximum(a, b), 0) - r

        N.them((min(ben * .09, ben * .25), dinh - .27 * cao - .01, -.12), (max(ben * .09, ben * .25), dinh + .01, .06), ham, da_mau, .005)


def son_ranh(N, da, duong_, r=.0078, dam=(.28, .37, .46)):
    """Nước sơn đọng sẫm trong rãnh: tô thẳng lên màu đỉnh da nằm gần các đường (không thêm nét nổi)."""
    goc = N._nuong
    doan = [(np.array(a, float), np.array(b, float)) for d in duong_ for a, b in zip(d[:-1], d[1:])]

    def nuong(v, n, c):
        out = goc(v, n, c)
        m = (c == np.array(da, c.dtype)).all(axis=1)
        p = v[m] + N.lo
        gan = np.full(len(p), 1e9)
        for a, b in doan:
            d = b - a
            t = np.clip((p - a) @ d / max(d @ d, 1e-12), 0, 1)
            gan = np.minimum(gan, ((p - a - t[:, None] * d) ** 2).sum(1))
        k = np.exp(-gan / (r * r))[:, None]
        out[m, :3] = np.clip(out[m, :3] * (1 - k * np.array(dam)), 0, 255).astype(np.uint8)
        return out

    N._nuong = nuong


def da_sang(N, da, giu=.4):
    """Da sơn trắng/ngà: giảm bóng đổ nướng sẵn trên mặt, khỏi thành mảng bẩn ở má."""

    def nuong(v, n, c):
        out = tuong._nuong(N, v, n, c)
        m = (c == np.array(da, c.dtype)).all(axis=1)
        goc = np.array(da[:3], float)
        out[m, :3] = np.clip(goc - giu * (goc - out[m, :3]), 0, 255).astype(np.uint8)
        return out

    N._nuong = nuong


# ---------- Đầu người (một bộ khung, mỗi vị chỉnh tham số) ----------
MAT_MAC_DINH = dict(
    da=(212, 178, 136, 1), moi=MOI_SON, may=MAY_SON, trong_mat=(236, 226, 206, 1),
    rong=1.0, dai=1.0, ham=1.0, ma=1.0, go_ma=1.0, hoc=0.0, mui=1.0, mieng=1.0, cuoi=.5, mo_mat=.5,
    may_day=1.0, may_cong=1.0, nhan=0.0, gay=0.0, co=1.0, ve_trong=True, cam=1.0,
    toc=None, tai={}, nep_co=0, lan=.0036, so=1.0, chom=0.0, mat_cuoi=False, ve_nhan=False, ran=(), min_=.91, day_moi=1.0, thai_duong=0.0, giu_bong=.4, may_diem=None, may_sang=True, may_r=None, mat_cup=False, bong_mat=0.0, may_noi=0.0, tran_cung=False, ma_tao=0.0, cam_len=0.0, co_day=((0, 1.47, -.03), (0, 1.16, -.05)),
)


# ba nếp má khi cười tươi: (đường, bề rộng, độ sâu), dùng cho cả khối lẫn nét sơn đọng trong rãnh
MA_TAO = (
    (((.030, 1.482), (.056, 1.462), (.076, 1.436), (.082, 1.408), (.070, 1.386), (.046, 1.372)), .0080, .0125),
    (((.052, 1.488), (.086, 1.460), (.106, 1.430), (.104, 1.398), (.086, 1.376)), .0072, .0080),
    (((.066, 1.502), (.100, 1.490), (.120, 1.468)), .0062, .0048),
)


class Thua(Luoi):
    """Nét vẽ cho bản thưa: cùng hình, ít mặt."""

    def luoi(self, gan):
        return super().luoi(False)


TRONG_MAT = (46, 24, 14, 1)
KHE_MOI = (92, 24, 18, 1)


def _net_mat(N, p, Y):
    """Mắt (lòng trắng, tròng, mí), lông mày, môi: mảng và gờ nổi bám đúng mặt, như tượng sơn."""
    mo, md, c = p['mo_mat'], p['may_day'], p['may_cong']
    DA, MOI, MAY = p['da'], p['moi'], p['may']
    DA_MI = (int(DA[0] * .90), int(DA[1] * .87), int(DA[2] * .85), DA[3])      # mí và nếp mí hơi sẫm, khỏi thành viền trắng

    def bam(x, y, nang):
        z = N.truoc(x, y)
        return np.array((x, y, (z if z is not None else .17) + nang))

    def luoi_mang(tren, duoi, x0, x1, nang, phong=0.0, nu=17, nv=5):
        P = []
        for j in range(nv):
            v = j / (nv - 1)
            P.append([bam(x, tren(x) * (1 - v) + duoi(x) * v, nang + phong * math.sin(PI * v)) for x in np.linspace(x0, x1, nu)])
        return lambda a, b: P[int(round(b * (nv - 1)))][int(round(a * (nu - 1)))]

    # gờ mày đắp vào khối, một rãnh mí trên: nếp là hình khối thật, không vẽ thêm vòng nào quanh mắt
    may_x = lambda s: [(s * x, Y(y)) for x, y in ((.017, 1.580), (.030, 1.594 + .003 * c), (.056, 1.603 + .006 * c), (.086, 1.600 + .006 * c), (.115, 1.589 + .002 * c), (.136, 1.573), (.150, 1.555))]
    if p['may_diem']:
        may_x = lambda s: [(s * x, Y(y)) for x, y in p['may_diem']]
    for s in (-1, 1):
        N.nep(N.dan(may_x(s)), .014 + .3 * p['may_noi'], -.0062 - p['may_noi'])                                                   # gờ xương mày dưới nét sơn
        N.nep(N.dan([(s * x, Y(y)) for x, y in ((.040, 1.566), (.060, 1.5745), (.082, 1.575), (.108, 1.565))]), .004, .0034)   # một rãnh mí trên
    mang, net, dia = [], [], []
    for s in (-1, 1):
        cuoi_ = p['mat_cuoi']
        x0, x1 = (.040, .112) if cuoi_ else (.040, .108)
        t = lambda x, x0=x0, x1=x1: min(max((abs(x) - x0) / (x1 - x0), 0.0), 1.0)
        if p['mat_cup']:                                            # mắt hẹp, đuôi cụp xuống
            giua_ = lambda x, t=t: 1.5478 + .0040 * math.sin(PI * t(x)) - .0040 * t(x) ** 2
            cao_tren, cao_duoi = .0064, .0036
        elif cuoi_:                                                 # khe cong lên như đang cười
            giua_ = lambda x, t=t: 1.5455 + .0050 * t(x) + .0062 * math.sin(PI * t(x))
            cao_tren, cao_duoi = .0064, .0036
        else:
            giua_ = lambda x, t=t: 1.5485 + .0045 * t(x) + .0016 * math.sin(PI * t(x))
            cao_tren, cao_duoi = .0022 + .0078 * mo, .0012 + .0030 * mo
        len_ = lambda x, t=t, g=giua_, h=cao_tren: Y(g(x) + h * math.sin(PI * t(x) ** .85))
        xuong = lambda x, t=t, g=giua_, h=cao_duoi: Y(g(x) - h * math.sin(PI * t(x)))
        a, b = (s * x0, s * x1) if s > 0 else (s * x1, s * x0)
        mang.append((luoi_mang(len_, xuong, a, b, .0028), p['trong_mat']))
        xs = np.linspace(s * x0, s * x1, 15)
        net.append(([bam(x, len_(x) + .0030, .0026) for x in xs], [.0022, .0062, .0018], DA_MI, 1.0))     # mí trên sụp, đuôi vuốt
        net.append(([bam(x, len_(x) - .0004, .0072) for x in xs], [.0008, .0025, .0009], DEN, 1.0))        # một nét viền mí trên
        net.append(([bam(x, xuong(x) - .0012, .0022) for x in xs], [.0008, .0019, .0008], DA_MI, 1.0))    # mí dưới mảnh
        if cuoi_:                                                   # một tròng đen lớn lấp gần hết khe, không đốm rời
            xm = s * .0740
            dia.append((xm, (len_(xm) + xuong(xm)) * .5, .0135, len_, xuong, TRONG_MAT, .0046))
        else:
            xm = s * .0735
            ym = (len_(xm) + xuong(xm)) * .5 + .0008
            dia.append((xm, ym, .0072 + .0022 * min(mo, .8), len_, xuong, TRONG_MAT, .0040))
            dia.append((xm, ym, .0038 + .0010 * min(mo, .8), len_, xuong, DEN, .0048))
        # lông mày: nét sơn nổi, đầu trong tròn, thân đầy, đuôi vuốt nhọn
        duong_may = [bam(x, y, .0046) for x, y in [q[:2] for q in duong([(x, y, 0) for x, y in may_x(s)], 5)]]
        net.append((duong_may, p['may_r'] or [.0012 * md, .0029 * md, .0031 * md, .0022 * md, .0009], MAY, 1.0))
        if p['may_sang']:
            net.append(([v + np.array((0, .0012 * md, .0019 * md)) for v in duong_may[3:-6]], [.0003, .0008 * md, .0003], (82, 64, 50, 1), 1.0))   # sống mày bắt sáng
    w, q = .056 * p['mieng'], .015 * p['cuoi']
    u = lambda x: min(abs(x) / w, 1.0)
    giua = lambda x: Y(1.4130 + q * u(x) ** 2)
    moi_tren = lambda x: giua(x) + .0010 + .0096 * p['day_moi'] * (1 - u(x) ** 2) ** .8 * (1 - .24 * math.exp(-(u(x) / .17) ** 2))
    moi_duoi = lambda x: giua(x) - .0010 - .0108 * p['day_moi'] * max(0.0, 1 - u(x) ** 2) ** .8
    mang.append((luoi_mang(moi_tren, lambda x: giua(x) + .0008, -w, w, .0030, .0040, nu=23), MOI))
    mang.append((luoi_mang(lambda x: giua(x) - .0008, moi_duoi, -w * .94, w * .94, .0030, .0055, nu=23), MOI))
    net.append(([bam(x, giua(x), .0045) for x in np.linspace(-w * 1.06, w * 1.06, 15)], [.0010, .0022, .0010], KHE_MOI, 1.0))

    if p['ve_nhan']:                                                 # rãnh sơn đọng màu: khóe mắt, rãnh cười, trán
        VET = (int(DA[0] * .80), int(DA[1] * .72), int(DA[2] * .62), DA[3])
        cac = []
        for s in (-1, 1):
            cac += [[(s * .116, 1.556), (s * .132, 1.566), (s * .148, 1.570)], [(s * .117, 1.548), (s * .134, 1.545), (s * .150, 1.541)],
                    [(s * .114, 1.539), (s * .130, 1.529), (s * .144, 1.520)],
                    [(s * .032, 1.484), (s * .058, 1.464), (s * .078, 1.436), (s * .082, 1.408), (s * .070, 1.390)],
                    [(s * .092, 1.494), (s * .112, 1.464), (s * .114, 1.430), (s * .100, 1.402)],
                    [(s * .048, 1.528), (s * .074, 1.519), (s * .102, 1.527), (s * .118, 1.540)],
                    [(s * .010, 1.584), (s * .017, 1.603), (s * .019, 1.620)]]
        for i, y in enumerate((1.648, 1.678)):
            cac.append([(x, y + (.008 + .004 * i) * math.cos(x * 34) - x * x * (1.2 - .5 * i)) for x in np.linspace(-.092 + .014 * i, .092 - .014 * i, 9)])
        for d_ in cac:
            diem = [bam(x, Y(y), .0004) for x, y in [q[:2] for q in duong([(x, y, 0) for x, y in d_], 5)]]
            net.append((diem, [.0004, .0019, .0004], VET, 1.0))
    for d_ in p['ran']:                                              # vết rạn chân chim trên nước sơn
        diem = [bam(x, Y(y), .0003) for x, y in [q[:2] for q in duong([(x, y, 0) for x, y in d_], 4)]]
        net.append((diem, [.0002, .0005, .0002], (int(DA[0] * .84), int(DA[1] * .80), int(DA[2] * .72), DA[3]), 1.0))

    def ve(L):
        for ham, mau in mang:
            L.tam(ham, 17 if mau != MAY else 23, 5, mau, day=.0022)
        for xm, ym, rr, tren, duoi, mau, nang in dia:
            n = 30 if L.gan else 8
            vong = 5 if L.gan else 1
            V = [bam(xm, min(max(ym, duoi(xm)), tren(xm)), nang + .0008)]
            for j in range(1, vong + 1):
                for k in range(n):
                    x = xm + rr * j / vong * math.cos(2 * PI * k / n)
                    y = min(max(ym + rr * j / vong * math.sin(2 * PI * k / n), duoi(x)), tren(x))
                    V.append(bam(x, y, nang + .0008 * (1 - j / vong)))
            V = np.array(V)
            Nn = np.tile((0., 0., 1.), (len(V), 1))
            tg = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]
            for j in range(vong - 1):
                for k in range(n):
                    a0, a1 = 1 + j * n + k, 1 + j * n + (k + 1) % n
                    tg += [(a0, a0 + n, a1 + n), (a0, a1 + n, a1)]
            L.them(V, Nn, tg, mau, .45)
        for d in net:
            if not L.gan and d[2] not in (MAY, DEN, KHE_MOI):          # bản xa: chỉ giữ mày, viền mí, khe môi
                continue
            if isinstance(d[0], list):
                diem, r, mau, _ = d
                if not L.gan:
                    diem = diem[:-1:4] + diem[-1:]
                L.ong(diem, r, mau, canh=6, muot=2)
            else:
                diem, r, mau, det = d
                L.hot(diem, r, mau, det=det)

    return ve


def dau(**kw):
    """Khối đầu trọc, gốc: cằm y≈1.34, mắt y≈1.555, đỉnh y≈1.83, mặt nhìn +z. Trả Nan đã nặn."""
    p = dict(MAT_MAC_DINH, **kw)
    DA, MOI, MAY = p['da'], p['moi'], p['may']
    r, d, g = p['rong'], p['dai'], p['gay']
    N = khoi((-.30, 1.10, -.28), (.30, 1.90, .30), p['lan'], min_=p['min_'], kim=.10, mau_nen=DA)
    da_sang(N, DA, p['giu_bong'])
    Y = lambda y: 1.60 + (y - 1.60) * d
    # sọ và mặt
    N.cau((0, Y(1.640), -.012), (.183 * r, .190 * p['so'], .196), DA, .03)
    if p['chom']:                                                    # chỏm sọ nhô, đỉnh lùi về sau
        N.cau((0, Y(1.640) + .190 * p['so'] - .040, -.048), (.100 * p['chom'], .048 * p['chom'], .100), DA, .07)
    N.cau((0, Y(1.540), .030), (.158 * r * (1 - .10 * g), .165 * d, .160), DA, .05)
    for s in (-1, 1):
        N.cau((s * .078 * r, Y(1.492), .104), (.066 * p['ma'], .072, .070), DA, .05)
        N.cau((s * .106 * r, Y(1.532), .112), (.046, .026 * p['go_ma'], .040), DA, .03)          # gò má
        N.cau((s * .066 * r * p['ham'], Y(1.420), .070), (.062 * p['ham'], .052, .078), DA, .055)
    N.cau((0, Y(1.382 + p['cam_len']), .128), (.046 * p['cam'], .040 * p['cam'], .048), DA, .045)
    if g > 0:                                              # người gầy: má hóp, thái dương lõm
        for s in (-1, 1):
            N.cau((s * .140 * r, Y(1.458), .134), (.022 * g, .046, .042), DA, .055, cat=True)
            N.cau((s * .200 * r, Y(1.622), .072), (.026 * g, .048, .050), DA, .04, cat=True)
    if p['thai_duong']:                                    # thái dương hóp
        for s in (-1, 1):
            N.cau((s * .182 * r, Y(1.612), .082), (.022 * p['thai_duong'], .046, .050), DA, .045, cat=True)
    for s in (-1, 1):
        N.cau((s * .106 * r, Y(1.540), -.030), (.052, .088, .078), DA, .04)                          # nền tai, cho tai áp sát đầu
        N.cau((s * .074 * r, Y(1.492), .140), (.040 * p['ma'], .026, .030), DA, .02 + .012 * p['cuoi'])     # gò cười
    # cổ
    N.ong(list(p['co_day']), [.082 * p['co'], .094 * p['co']], DA, .035)
    for i in range(p['nep_co']):
        h = Y(1.345) - i * .036
        N.nep([(math.cos(a) * .10 * p['co'], h - .012 * math.sin(a), math.sin(a) * .09 * p['co'] - .03) for a in np.linspace(0, 2 * PI, 36)], .007, .006)
    # mũi
    m = p['mui']
    N.ong([(0, Y(1.578), .178), (0, Y(1.520), .200), (0, Y(1.480), .212 + .006 * m)], [.012, .016 * m, .021 * m], DA, .018)
    for s in (-1, 1):
        N.cau((s * .025 * m, Y(1.474), .194), (.019 * m, .015 * m, .021 * m), DA, .022)
        N.cau((s * .016 * m, Y(1.456), .208), (.008, .005, .010), DEN, .003, son=True)
    # hốc mắt và bầu mắt; mí, tròng, mày, môi là nét riêng dựng ở _net_mat (không tô vào khối để giảm lưới khỏi vỡ)
    mo = p['mo_mat']
    for s in (-1, 1):
        N.cau((s * .074, Y(1.562), .196), (.052, .030 + .008 * p['hoc'], .028 + .006 * p['hoc']), DA, .02, cat=True)
        N.cau((s * .072, Y(1.552), .150), (.042, .022, .032), DA, .012)
    N.nep(N.dan([(0, Y(1.453)), (0, Y(1.438))]), .0045, .0028)
    if p['bong_mat']:                                                # bọng mắt nhiều nếp
        for s in (-1, 1):
            for dy, sau in ((0.0, .0048), (-.014, .0036)):
                N.nep(N.dan([(s * x, Y(y + dy)) for x, y in ((.036, 1.532), (.056, 1.5235), (.084, 1.524), (.110, 1.531))]), .0046, sau * p['bong_mat'])
    if p['nhan'] > 0:
        a = p['nhan']
        for s in (-1, 1):
            N.nep(N.dan([(s * x, Y(y)) for x, y in ((.034, 1.484), (.066, 1.455), (.086, 1.420), (.084, 1.392))]), .0085, .0085 * a)   # nếp mũi má
            for y0, y1 in ((1.558, 1.569), (1.551, 1.548), (1.544, 1.527)):                              # chân chim xoè từ đuôi mắt
                N.nep(N.dan([(s * .119, Y(y0)), (s * .141, Y(y1))]), .0042, (.0050 if p['mat_cuoi'] else .0032) * a)
            if not p['mat_cuoi']:
                N.nep(N.dan([(s * x, Y(y)) for x, y in ((.102, 1.520), (.118, 1.480), (.104, 1.438))]), .010, .0048 * a)
        for i, y in enumerate(() if p['tran_cung'] else (1.652, 1.684, 1.716)):
            N.nep(N.dan([(x, Y(y + (.008 + .004 * i) * math.cos(x * 34) - x * x * (1.2 - .5 * i))) for x in np.linspace(-.10 + .014 * i, .10 - .014 * i, 9)]), .0062, (.0048 - .0009 * i) * a)
        for s in (-1, 1):
            N.nep(N.dan([(s * .010, Y(1.586)), (s * .018, Y(1.626))]), .0045, .004 * a)
        if p['mat_cuoi']:                                            # gò cười nổi cao, rãnh vòng ngoài má
            for s in (-1, 1):
                N.cau((s * .084 * r, Y(1.498), .132), (.042, .030, .034), DA, .038)            # gò cười tròn, liền má
                N.nep(N.dan([(s * x, Y(y)) for x, y in ((.096, 1.488), (.110, 1.460), (.108, 1.428), (.092, 1.402))]), .009, .0052 * a)
                N.nep(N.dan([(s * x, Y(y)) for x, y in ((.032, 1.484), (.060, 1.460), (.078, 1.434), (.080, 1.408), (.068, 1.392))]), .008, .0040 * a)
    if p['ma_tao']:                                                  # cười tươi: hai gò má tròn nổi cao, nếp má ôm quanh miệng, ụ miệng
        a = p['ma_tao']
        for s in (-1, 1):
            z = N.truoc(s * .082, Y(1.478))
            N.cau((s * .082, Y(1.478), z - .024 + .006 * a), (.042, .034, .030), DA, .018)
            for d_, r_, sau in MA_TAO:
                N.nep(N.dan([(s * x, Y(y)) for x, y in d_]), r_, sau * a)
        z = N.truoc(0, Y(1.416))
        N.cau((0, Y(1.416), z - .030 + .006 * a), (.052, .024, .030), DA, .02)
        N.nep(N.dan([(x, Y(1.386 - x * x * 5)) for x in np.linspace(-.038, .038, 7)]), .006, .005 * a)   # ngấn trên cằm
    cung = []
    if p['tran_cung'] and p['may_diem']:                             # nếp trán nổi mềm chạy theo cung mày, dồn về u giữa hai mày
        goc = [q for q in p['may_diem']][:-2]
        for i, (len_, sau) in enumerate(((.040, 1.0), (.078, .82))):
            for s in (-1, 1):
                d_ = [(s * .004, Y(goc[0][1] + len_ * .70)), (s * .014, Y(goc[0][1] + len_ * .86))] + [(s * x * (1 - .06 * i), Y(y + len_ - .005 * i)) for x, y in goc]
                d_ = [(a, b) for a, b in ((q[0], q[1]) for q in duong([(x, y, 0) for x, y in d_], 4))]
                net_ = N.dan(d_)
                N.nep(net_, .0150, -.0042 * sau)
                N.nep(N.dan([(a, b + .019) for a, b in d_]), .0078, .0034 * sau)
                cung.append(N.dan([(a, b + .019) for a, b in d_]))
        z = N.truoc(0, Y(1.622))
        N.cau((0, Y(1.622), z - .012), (.019, .027, .017), DA, .016)
        for s in (-1, 1):
            N.nep(N.dan([(s * .012, Y(1.578)), (s * .022, Y(1.612)), (s * .016, Y(1.650))]), .0048, .0042)
    tai_lien(N, DA, **p['tai'])
    N.tran = [N.dan([(x, Y(y + (.008 + .004 * i) * math.cos(x * 34) - x * x * (1.2 - .5 * i))) for x in np.linspace(-.10 + .014 * i, .10 - .014 * i, 9)]) for i, y in enumerate((1.652, 1.684, 1.716))] if p['nhan'] > 0 else []
    N.tran = cung or N.tran
    if p['ma_tao']:
        ranh = list(N.tran)
        for s_ in (-1, 1):
            for d_, _, _ in MA_TAO:
                ranh.append(N.dan([(s_ * x, Y(y)) for x, y in d_]))
        son_ranh(N, DA, ranh)
    N.phu = []
    net = _net_mat(N, p, Y)
    N.phu += [(Luoi(net), True, False), (Thua(net), False, True)]
    if p['toc']:
        p['toc'](N)
    return N


# ---------- Bàn tay: dùng khuôn chung của tuong.py, đổi màu da ----------
def ban(goc, huong, phap, co=.25, ben=1, k=1.5, da=None, vong_=False, an=False):
    K = tuong.ban_tay(goc, huong, phap, co, ben, vong_=vong_, k=k, an=an)
    if da:
        K.thay = {tuong.DA: da}
    return K


# ---------- Đá núi, bệ ----------
def nhieu(x, y, z, f=1.0):
    x, y, z = x * f, y * f, z * f
    return (.55 * np.sin(7.1 * x + 3.3 * z + 1.1) * np.sin(6.3 * y - 2.7 * x + .4) + .3 * np.sin(15.7 * x + 2.0) * np.sin(13.9 * y + 1.3) * np.sin(14.3 * z + .7)
            + .15 * np.sin(31.0 * x - 11 * y) * np.sin(29.0 * y + 17 * z))


def tron_da(N, cx, cy, cz, rx, ry, rz, mau, gon=.035, f=1.0, k=.03):
    """Một tảng đá: bầu dục mặt lồi lõm."""
    m = max(rx, ry, rz) + gon + .02

    def ham(x, y, z):
        d = (np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2) - 1) * min(rx, ry, rz)
        return d + gon * nhieu(x, y, z, f)

    N.them((cx - m, cy - m, cz - m), (cx + m, cy + m, cz + m), ham, mau, k)


def dap_mang(N, cac, mau, day=.012):
    """Mảng sơn nổi trên mặt trước khối đá: (x, y, rx, ry, xiên)."""
    for x, y, rx, ry, q in cac:
        z = N.truoc(x, y)
        if z is not None:
            N.cau((x, y, z - day * .35), (rx, ry, day), mau, .006, quay=q)


def mang_son(N, ds):
    """Mảng sơn nổi mỏng, mép gọn, ôm theo mặt đá: ds = [(x, y, rx, ry, xiên, màu)]."""
    G = np.gradient(N.f, N.v)

    def phap(p):
        i = np.clip(np.round((p - N.lo) / N.v).astype(int), 0, np.array(N.f.shape) - 1)
        g = np.array([G[k][tuple(i)] for k in range(3)])
        return g / (np.linalg.norm(g) + 1e-9)

    def ve(L):
        n = 16 if L.gan else 8
        for lop, (x, y, rx, ry, q, mau) in enumerate(ds):
            zc = N.truoc(x, y)
            if zc is None:
                continue
            cq, sq = math.cos(q), math.sin(q)
            V = [np.array((x, y, zc))]
            vong = (.34, .67, 1.0) if L.gan else (.6, 1.0)
            cao = (.018, .016, .011, -.004) if L.gan else (.019, .016, -.004)
            nang = [cao[0]]
            for j, f in enumerate(vong):
                for k in range(n):
                    a = 2 * PI * k / n
                    rr = .9 * f * (1 + .12 * math.sin(3 * a + x * 23) + .07 * math.sin(5 * a + y * 31))
                    u, w = rx * rr * math.cos(a), ry * rr * math.sin(a)
                    px, py = x + u * cq - w * sq, y + u * sq + w * cq
                    z = N.truoc(px, py)
                    V.append(np.array((px, py, zc - .05 if z is None else min(max(z, zc - .09), zc + .09))))
                    nang.append(cao[j + 1])
            Nm = np.array([phap(p) for p in V])
            V = np.array(V) + Nm * (np.array(nang) + .0004 * (lop % 5))[:, None]
            t = [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)]
            for j in range(len(vong) - 1):
                for k in range(n):
                    a0, a1 = 1 + j * n + k, 1 + j * n + (k + 1) % n
                    t += [(a0, a0 + n, a1 + n), (a0, a1 + n, a1)]
            L.them(V, Nm, t, mau, .75)

    return ve


def to_dom(N, mau, nguong, f, lech=0.0):
    """Tô mảng màu loang lên đá."""
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    m = nhieu(x + lech, y - lech * .7, z + lech * 1.3, f) > nguong
    N.nhan = np.where(m, N._mau(mau), N.nhan).astype(N.nhan.dtype)


# ---------- Vải: tấm mỏng treo giữa các đường mép, nếp sóng dọc ----------
def nep_vai(L, mep_tren, mep_duoi, mau, w=.34, song=6, sau=.016, nu=34, nv=14, day=.012, phong=0.0, ra=(0, 0, 1), lech_pha=0.0, vien=None, lot=None):
    """Tấm vải căng từ đường mép trên xuống đường mép dưới (hai danh sách điểm), gợn `song` nếp sâu `sau`."""
    A = np.array(duong([tuple(p) for p in mep_tren], 20), float)
    B = np.array(duong([tuple(p) for p in mep_duoi], 20), float)
    ra_ = np.array(ra, float) / np.linalg.norm(ra)

    def diem(u, v, them=0.0):
        a = np.array([np.interp(u, np.linspace(0, 1, len(A)), A[:, i]) for i in range(3)])
        b = np.array([np.interp(u, np.linspace(0, 1, len(B)), B[:, i]) for i in range(3)])
        p = a * (1 - v) + b * v
        gon = sau * math.sin(u * song * 2 * PI + lech_pha + v * 1.6) * (.25 + .75 * math.sin(PI * min(.12 + .88 * v, 1) * .62))
        return p + ra_ * (gon + phong * math.sin(PI * v) + them)

    def w_(u, v):
        return w + .30 * max(0.0, math.sin(u * song * 2 * PI + lech_pha + v * 1.6)) * (.4 + .6 * v)

    L.tam(diem, nu, nv, mau, day=day, w_ham=w_ if mau[3] == 2 else None, ra=ra)
    if lot:
        L.tam(lambda u, v: diem(u, v, -day * .9), nu // 2, nv // 2, lot, day=.004, ra=ra)
    if vien and L.gan:                                   # đường viền mảnh: bản xa không thấy, bỏ cho nhẹ
        L.ong([diem(u, 1, day * .6) for u in np.linspace(0, 1, 28)], .0085, vien, .65, canh=6, muot=3)
    return diem


def vay(L, tam, tu, den, y_tren, y_duoi, r_tren, r_duoi, mau, w=.3, song=11, sau=.020, nu=60, nv=16, day=.012, vien=None, lot=None, xoe=.55, phong=.0):
    """Vải quấn quanh một trục đứng, từ góc tu tới góc den (độ; 0 là chính diện, dương về bên phải người xem).
    y_duoi, r_duoi = (rx, rz) có thể là hàm theo u để gấu lượn."""
    tam = np.array(tam, float)

    def lay(h, u):
        return np.array(h(u) if callable(h) else h, float)

    def diem(u, v, them=0.0):
        a = math.radians(tu + (den - tu) * u)
        k = v ** xoe
        rx, rz = lay(r_tren, u) * (1 - k) + lay(r_duoi, u) * k
        y = lay(y_tren, u) * (1 - v) + lay(y_duoi, u) * v
        gon = sau * math.sin(u * song * 2 * PI + 1.3 * v) * (.3 + .7 * v) + phong * math.sin(PI * v)
        return tam + np.array((math.sin(a) * (rx + gon + them), y, math.cos(a) * (rz + gon + them)))

    def w_(u, v):
        return w + .34 * max(0.0, math.sin(u * song * 2 * PI + 1.3 * v)) * (.4 + .6 * v)

    ra = diem(.5, .5) - tam
    ra[1] = 0
    L.tam(diem, nu, nv, mau, day=day, w_ham=w_ if mau[3] == 2 else None, ra=ra)
    if lot:
        L.tam(lambda u, v: diem(u, v, -day), nu // 2, nv // 2, lot, day=.004, ra=ra)
    if vien and L.gan:                                   # đường viền mảnh: bản xa không thấy, bỏ cho nhẹ
        L.ong([diem(u, 1, day * .6) for u in np.linspace(0, 1, 44)], .0085, vien, .62, canh=6, muot=3)
    return diem


def da_phang(x, y, z0, day, vien, o=.0095, mau=(40, 46, 60, 0)):
    """Vách đá/mây dẹt dựng sau lưng: đa giác viền (x, y), dày 2*day quanh mặt z = z0, mép gồ ghề."""
    P = np.array(vien, float)
    lo, hi = P.min(0) - .06, P.max(0) + .06
    N = khoi((lo[0], lo[1], z0 - day - .06), (hi[0], hi[1], z0 + day + .06), o, min_=.7, mau_nen=mau)
    X, Y, Z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    xx, yy = np.broadcast_arrays(X[:, :, 0], Y[:, :, 0])
    d = np.full(xx.shape, 9.0)
    trong = np.zeros(xx.shape, bool)
    for (ax, ay), (bx, by) in zip(P, np.roll(P, -1, 0)):
        px, py, ex, ey = xx - ax, yy - ay, bx - ax, by - ay
        t = np.clip((px * ex + py * ey) / max(ex * ex + ey * ey, 1e-12), 0, 1)
        d = np.minimum(d, np.hypot(px - ex * t, py - ey * t))
        if ey:
            trong ^= ((ay > yy) != (by > yy)) & (xx < ax + ex * (yy - ay) / ey)
    d2 = np.where(trong, -d, d)
    go = .018 * nhieu(X, Y, Z, 2.3)
    N.f = np.maximum(d2[:, :, None] + go, np.abs(Z - z0 + go) - day).astype(np.float32)
    return N


def vet(L, x, y, z, huong=1, k=1.0, than=(70, 132, 96, 1), bung=(214, 214, 196, 1), mo=(176, 40, 28, 1)):
    """Con vẹt nhỏ đậu, mỏ quay theo huong (-1 sang trái, 1 sang phải người xem)."""
    P = lambda a, b, c=0.0: (x + a * huong * k, y + b * k, z + c * k)
    L.ong([P(-.045, -.005), P(0, .020), P(.028, .055)], [.022 * k, .040 * k, .028 * k], than, canh=9, muot=3)
    L.ong([P(.006, .006, .022), P(.030, .040, .020)], [.022 * k, .018 * k], bung, canh=7, muot=2)
    L.hot(P(.040, .078), .030 * k, than)
    L.ong([P(.064, .078), P(.082, .066), P(.078, .052)], [.012 * k, .008 * k, .003 * k], mo, canh=6, muot=3)
    L.hot(P(.052, .087, .022), .0055 * k, DEN)
    L.ong([P(-.04, -.006), P(-.085, -.045), P(-.115, -.095)], [.018 * k, .012 * k, .004 * k], than, canh=6, muot=3, det=.4)
    L.ong([P(-.020, .030, .030), P(-.050, -.002, .030), P(-.085, -.040, .020)], [.016 * k, .012 * k, .004 * k], (46, 96, 110, 1), canh=6, muot=3, det=.4)
    for a in (-.008, .022):
        L.ong([P(a, -.012), P(a + .004, -.038)], [.006 * k, .005 * k], mo, canh=5, muot=2)
