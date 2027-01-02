# Hai biển đại tự toà Giá Roi: biển lớn 李世國師 (chữ xám xanh trên nền gấm vàng) và biển nhỏ 大法師 (chữ vàng trên nền đỏ tía).
# Nét chữ lấy từ art/den-thanh/*.webp (chu.py dựng bằng phông chữ, không lấy từ ảnh), dựng thành khối nổi; khung chạm là hình khối.
# Biển quay mặt về +z, gốc ở giữa cạnh dưới. Nền biển do cảnh trải: tranh gam-dai-tu.webp (ghi ở đây) hoặc màu trơn.
#   python dong_goi.py bien
import math
import os
import numpy as np
from PIL import Image
from scipy import ndimage
from nen import *                  # đặt đường dẫn tới tuong
import tuong as T

PI = math.pi
TRANH = os.path.join(T.GOC, 'art', 'den-thanh')
LON, NHO_ = (2.50, .85), (1.20, .51)
CHU_LON, CHU_VANG = (134, 150, 172, 1), (228, 172, 70, 4)
SON_KHUNG = (150, 60, 40, 1)
VANG_K, VANG_T = (196, 142, 48, 4), (134, 88, 28, 4)
HOA_DO = (178, 44, 30, 1)


def chu_noi(ten, rong, cao, mau, day, gan):
    """Chữ đắp nổi: lưới độ cao theo hình nét; mép nét chui xuống dưới mặt biển nên đường viền mịn."""
    m = np.asarray(Image.open(os.path.join(TRANH, ten + '.webp')).convert('L'), float) / 255
    buoc = 2.6 if gan else 5.2
    nx, ny = int(m.shape[1] / buoc), int(m.shape[0] / buoc)
    mm = ndimage.gaussian_filter(m, buoc * .6)
    trong = ndimage.distance_transform_edt(m > .5)
    u, v = np.meshgrid(np.linspace(0, m.shape[1] - 1, nx), np.linspace(0, m.shape[0] - 1, ny))
    a = ndimage.map_coordinates(mm, [v, u], order=1)
    sau = ndimage.map_coordinates(trong, [v, u], order=1)
    z = np.where(a > .5, day * (.35 + .65 * np.sqrt(np.clip(sau / 9, 0, 1))) * np.clip((a - .5) * 5, 0, 1), day * np.clip((a - .5) * 2, -.5, 0))
    P = np.stack([(u / (m.shape[1] - 1) - .5) * rong, (1 - v / (m.shape[0] - 1)) * cao, z + .004], -1)
    gy, gx = np.gradient(z)
    n = np.dstack([-gx / (rong / nx), gy / (cao / ny), np.ones_like(z)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    o = a > .3
    giu = (o[:-1, :-1] | o[1:, :-1] | o[:-1, 1:] | o[1:, 1:])
    j, i = np.nonzero(giu)
    k = j * nx + i
    t = np.concatenate([np.stack([k, k + nx, k + nx + 1], 1), np.stack([k, k + nx + 1, k + 1], 1)])
    dung, t = np.unique(t, return_inverse=True)
    v_, n_ = P.reshape(-1, 3)[dung], n.reshape(-1, 3)[dung]
    c = np.tile(np.array(mau, float), (len(v_), 1))
    c[:, :3] *= np.clip(.88 + .25 * (v_[:, 2:3] / day) * .5 + .12 * n_[:, 1:2], .65, 1.12)
    return v_.astype(np.float32), n_.astype(np.float32), np.clip(c, 0, 255).astype(np.uint8), t.reshape(-1, 3)


def duong_vin(x0, y0, x1, y1, z, bien_do, song, pha=0.0, n=0):
    n = n or max(9, int(song * 8))
    d = np.array((x1 - x0, y1 - y0), float)
    d /= np.linalg.norm(d)
    vg = np.array((-d[1], d[0]))
    return [(*(np.array((x0, y0)) + (np.array((x1 - x0, y1 - y0))) * t + vg * bien_do * math.sin(t * song * 2 * PI + pha)), z) for t in np.linspace(0, 1, n)]


def cuon(L, x, y, z, r, s, mau, day):
    ds = [(x + s * r * (1 - .7 * t) * math.cos(t * 3.1 * PI), y + r * (1 - .7 * t) * math.sin(t * 3.1 * PI), z) for t in np.linspace(0, 1, 16)]
    L.ong(ds, list(np.linspace(day, day * .45, 16)), mau, canh=4, muot=1)


def hoa_khung(L, x, y, z=.042, r=.022):
    """Một đoá hồng sơn son chạm trên diềm thếp vàng: vành cánh xoắn dần vào nhuỵ nổi."""
    n = L.so(13, 8)
    ds = [(x + r * (1 - .72 * t) * math.cos(t * 3.6 * PI), y + r * (1 - .72 * t) * math.sin(t * 3.6 * PI), z + .006 * t) for t in np.linspace(0, 1, n)]
    L.ong(ds, list(np.linspace(r * .34, r * .2, n)), HOA_DO, canh=L.so(4, 3), muot=1)
    L.cau((x, y, z + .008), (r * .3, r * .3, r * .26), HOA_DO, seg=L.so(7, 5))


def than_lon(L):
    W, H = LON
    L.hop((0, H / 2, -.036), (W, H, .07), (110, 70, 30, 1), r=.01)
    b = .068
    for y in (b / 2, H - b / 2):                                # khung thếp vàng, sống ngoài sơn son
        L.hop((0, y, .018), (W, b, .044), VANG_T, r=.012)
        L.ong([(-W / 2 + .008, y + math.copysign(b / 2 - .008, y - H / 2), .036), (W / 2 - .008, y + math.copysign(b / 2 - .008, y - H / 2), .036)], [.008] * 2, SON_KHUNG, canh=5, muot=1)
    for x in (-W / 2 + b / 2, W / 2 - b / 2):
        L.hop((x, H / 2, .019), (b, H - 2 * b, .044), VANG_T, r=.012)
        L.ong([(x + math.copysign(b / 2 - .008, x), .008, .037), (x + math.copysign(b / 2 - .008, x), H - .008, .037)], [.008] * 2, SON_KHUNG, canh=5, muot=1)
    # dây hoa hồng quanh khung: hoa đỏ, giữa hai đoá một lá vàng lật
    ngang, doc_ = np.linspace(-W / 2 + .038, W / 2 - .038, 27), np.linspace(b + .05, H - b - .05, 7)
    for y in (b / 2, H - b / 2):
        for i, x in enumerate(ngang):
            hoa_khung(L, x, y)
            if i:
                xm, s_ = (x + ngang[i - 1]) / 2, 1 if i % 2 else -1
                L.ong([(xm - .022, y - .012 * s_, .04), (xm, y + .004 * s_, .047), (xm + .022, y + .014 * s_, .04)], [.002, .011, .002], VANG_K, canh=L.so(4, 3), muot=1)
    for x in (-W / 2 + b / 2, W / 2 - b / 2):
        for i, y in enumerate(doc_):
            hoa_khung(L, x, y)
            if i:
                ym, s_ = (y + doc_[i - 1]) / 2, 1 if i % 2 else -1
                L.ong([(x - .012 * s_, ym - .022, .04), (x + .004 * s_, ym, .047), (x + .014 * s_, ym + .022, .04)], [.002, .011, .002], VANG_K, canh=L.so(4, 3), muot=1)
    for y in (b, H - b):                                        # gờ chỉ trong
        L.ong([(-W / 2 + b, y, .03), (W / 2 - b, y, .03)], [.007] * 2, VANG_K, canh=5, muot=1)
    for x in (-W / 2 + b, W / 2 - b):
        L.ong([(x, b, .03), (x, H - b, .03)], [.007] * 2, VANG_K, canh=5, muot=1)
    for x in (-W * .285, W * .285):                              # hai móc sắt đỡ chân biển
        L.ong([(x, -.035, .02), (x, .03, .05), (x, .06, .045)], [.008, .008, .016], (60, 52, 48, 1), canh=6, muot=2)


def than_nho(L):
    W, H = NHO_
    bx, by = .11, .095
    L.hop((0, H / 2, -.03), (W, H, .056), (96, 30, 40, 1), r=.012)
    for y, s in ((by / 2, 1), (H - by / 2, -1)):
        L.hop((0, y, .016), (W, by, .04), VANG_T, r=.012)
        for hg in (-1, 1):                                       # rồng lượn hai bên chầu ngọc: thân sóng, vảy cuộn
            L.ong(duong_vin(hg * .06, y, hg * (W / 2 - .06), y, .04, .02, 2.5, 0 if hg > 0 else PI), list(np.linspace(.015, .006, 20)), VANG_K, canh=6, muot=1)
            for i in range(6):
                x = hg * (.09 + i * .083)
                cuon(L, x, y + (.022 if i % 2 else -.022), .038, .022, hg if i % 2 else -hg, VANG_K, .0055)
    for x, s in ((-W / 2 + bx / 2, -1), (W / 2 - bx / 2, 1)):
        L.hop((x, H / 2, .017), (bx, H - 2 * by, .04), VANG_T, r=.012)
        L.ong(duong_vin(x, by, x, H - by, .042, .022, 2), [.011] * 16, VANG_K, canh=5, muot=1)
        for i in range(4):
            cuon(L, x + (.028 if i % 2 else -.028), by + .045 + i * .077, .04, .022, s if i % 2 else -s, VANG_K, .0055)
    L.cau((0, H - by / 2, .045), (.03, .03, .022), (226, 156, 56, 4), seg=14)          # ngọc giữa
    for a in (-.9, -.3, .3, .9):
        L.ong([(.03 * math.sin(a), H - by / 2 + .03 * math.cos(a), .045), (.055 * math.sin(a * 1.2), H - by / 2 + .05 * math.cos(a * 1.2), .042),
               (.066 * math.sin(a * 1.5), H - by / 2 + .066 * math.cos(a * 1.4), .038)], [.008, .006, .002], VANG_K, canh=4, muot=2)
    for x0, x1, y0, y1 in ((bx, W - bx, by, by), (bx, W - bx, H - by, H - by), (bx, bx, by, H - by), (W - bx, W - bx, by, H - by)):
        L.ong([(x0 - W / 2, y0, .03), (x1 - W / 2, y1, .03)], [.0085] * 2, VANG_K, canh=5, muot=1)


class Bien:
    def __init__(self, than, ten, co, mau, day):
        self.than, self.ten, self.co, self.mau, self.day = than, ten, co, mau, day

    def luoi(self, gan):
        a = Khoi(self.than).luoi(gan)
        b = chu_noi(self.ten, *self.co, self.mau, self.day, gan)
        return (np.concatenate([a[0], b[0]]).astype(np.float32), np.concatenate([a[1], b[1]]).astype(np.float32),
                np.concatenate([a[2], b[2]]).astype(np.uint8), np.concatenate([a[3], b[3] + len(a[0])]))


def tranh_gam():
    """Nền gấm đan chữ vạn của biển lớn: nan vàng cài chéo trên nền nâu."""
    w, h, o = 1176, 400, 26
    y, x = np.mgrid[0:h, 0:w].astype(float)
    p, q = (x + y) / 1.4142, (x - y) / 1.4142
    ip, iq = np.floor(p / o).astype(int), np.floor(q / o).astype(int)
    fp, fq = p / o - ip, q / o - iq
    ngang = ((ip + iq) % 2) == 0
    f = np.where(ngang, fq, fp)
    nan = (np.abs(((f * 3) % 1) - .5) < .27).astype(float)       # ba nan mỗi ô, đổi chiều theo ô
    nan = ndimage.gaussian_filter(nan, .8)
    gy, gx = np.gradient(nan)
    sang = np.clip(1 + (-gx + -gy) * .9, .6, 1.4)
    rng = np.random.default_rng(5)
    om = ndimage.gaussian_filter(rng.random((h, w)), 22)
    om = (om - om.mean()) / om.std()
    nen_ = np.array((112, 62, 16), float)
    vang = np.array((204, 148, 44), float)
    a = (nen_ + (vang - nen_) * nan[..., None]) * sang[..., None] * np.clip(1 + .07 * om, .82, 1.15)[..., None]
    ra = os.path.join(TRANH, 'gam-dai-tu.webp')
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGB').save(ra, 'WEBP', quality=72, method=6)
    print('gam-dai-tu', os.path.getsize(ra) // 1024, 'KB', flush=True)


def mon():
    tranh_gam()
    return {'bien_lon': Bien(than_lon, 'ly-the-quoc-su', LON, CHU_LON, .022),
            'bien_nho': Bien(than_nho, 'dai-phap-su', NHO_, CHU_VANG, .018)}
