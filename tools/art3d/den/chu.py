# Chép chữ Hán trên hoành phi, câu đối đền Thánh chùa Keo theo đúng nét chữ trong ảnh.
#   python chu.py <thư mục ảnh mẫu>
# Chỉ lấy hình nét chữ (đen trắng), không lấy ảnh: ảnh mẫu có bản quyền nằm ngoài kho mã.
# Cần trong thư mục ảnh mẫu:
#   vr-19-gia-roi.jpg  ảnh 360 toà Giá Roi (chuakeo.com.vn), dùng cho hai biển đại tự
#   ck1.img  chuakeo.com.vn/uploads/images/tòa-giá-roi.jpg
#   AA4.jpg  ảnh AA4 trong bộ 89 ảnh (Việt Nam Hương Sắc 10/2025), dùng cho đôi câu đối trước ban Thánh
#   v05.jpg, v17.jpg  ảnh 07 và 35 trong bài VTC News ar851546
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

DICH = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'art', 'den-thanh'))
NGUON = sys.argv[1] if len(sys.argv) > 1 else '.'


def nan(ten, tu, w, h):
    """Kéo thẳng tứ giác tu = (trên trái, trên phải, dưới phải, dưới trái) thành khung w x h."""
    tl, tr, br, bl = tu
    im = Image.open(os.path.join(NGUON, ten)).convert('RGB')
    return np.asarray(im.transform((w, h), Image.QUAD, (*tl, *bl, *br, *tr), Image.BICUBIC), float)


def lam_mo(a, r):
    return ndimage.gaussian_filter(a, r)


def nen_mo(v, k, phan_tram):
    """Nền quanh mỗi điểm: tính trên bản thu nhỏ 3 lần cho nhanh."""
    nen = ndimage.percentile_filter(v[::3, ::3], phan_tram, size=(k // 3) | 1)
    return np.asarray(Image.fromarray(nen.astype(np.float32), 'F').resize((v.shape[1], v.shape[0]), Image.BILINEAR))


def mat_na(a, kieu, nguong=None):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx, mn = a.max(-1), a.min(-1)
    bh = (mx - mn) / np.maximum(mx, 1)
    if kieu == 'xam':            # chữ xám bạc trên nền đan vàng
        m = np.clip((.46 - bh) * 9, 0, 1) * np.clip((215 - mx) / 30, 0, 1)
    elif kieu == 'cau':          # câu đối: chữ nhạt trên son, chân ván loá trắng nên xét cả kênh lục và lam
        k = int(a.shape[1] * .5) | 1
        def noi(c):
            c = ndimage.gaussian_filter(c, .8)
            return c - nen_mo(c, k, 50)
        day, ngat = nguong or (14, .75)
        m = np.clip((np.maximum(noi(g), noi(-b)) / day - ngat) * 2, 0, 1)
    elif kieu == 'muc':          # chữ mực lam đen trên thếp vàng: nền vàng thì đỏ hơn lam rất nhiều, chữ thì không
        m = np.clip(((nguong or 62) - (r - b)) / 24, 0, 1) * np.clip((190 - mx) / 30, 0, 1)
    elif kieu == 'phun':         # chữ phun vàng trên nền nâu đỏ
        m = np.clip(((g - b) - (nguong or 58)) / 30, 0, 1) * np.clip((r - 140) / 30, 0, 1)
    return m


def gon(m, nho=40):
    """Bỏ đốm vụn, lấp lỗ kim, làm mép nét mềm."""
    m = lam_mo(m, 1.1)
    nhan, n = ndimage.label(m > .45)
    if n:
        co = ndimage.sum(np.ones_like(m), nhan, range(1, n + 1))
        bo = np.isin(nhan, np.nonzero(co < nho)[0] + 1)
        m[ndimage.binary_dilation(bo, iterations=2)] = 0
    nguoc, n = ndimage.label(m <= .45)
    if n:
        co = ndimage.sum(np.ones_like(m), nguoc, range(1, n + 1))
        m[np.isin(nguoc, np.nonzero(co < nho * .6)[0] + 1)] = 1
    return np.clip((lam_mo(m, .8) - .5) * 2.6 + .5, 0, 1)


def xoa_vien(m, t, p, d, tr):
    m[:t] = 0; m[m.shape[0] - p:] = 0; m[:, :d] = 0; m[:, m.shape[1] - tr:] = 0
    return m


def luu(ten, m):
    os.makedirs(DICH, exist_ok=True)
    Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8), 'L').save(os.path.join(DICH, ten + '.webp'), lossless=True, quality=100)


# ---- hai biển đại tự toà Giá Roi (李世國師 và 大法師) lấy từ ảnh 360 ----
def _nhin(P, cx, cy, fov, w, h):
    """Dựng góc nhìn thẳng vào điểm (cx, cy) của ảnh 360 trụ đều, cho biển hết cong."""
    H, W = P.shape[:2]
    yaw, pit = (cx / W - .5) * 2 * np.pi, (.5 - cy / H) * np.pi
    f = w / 2 / np.tan(np.radians(fov) / 2)
    x, y = np.meshgrid(np.arange(w) - (w - 1) / 2, (h - 1) / 2 - np.arange(h))
    d = np.stack([x / f, y / f, np.ones_like(x)], -1)
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    Y = d[..., 1] * np.cos(pit) + d[..., 2] * np.sin(pit)
    Z = -d[..., 1] * np.sin(pit) + d[..., 2] * np.cos(pit)
    X = d[..., 0] * np.cos(yaw) + Z * np.sin(yaw)
    Z = -d[..., 0] * np.sin(yaw) + Z * np.cos(yaw)
    u = (np.arctan2(X, Z) / (2 * np.pi) + .5) * W - .5
    v = (.5 - np.arcsin(np.clip(Y, -1, 1)) / np.pi) * H - .5
    return np.stack([ndimage.map_coordinates(P[..., i], [v, u], order=3, mode='wrap') for i in range(3)], -1).clip(0, 255)


def _keo(a, tu, w, h):
    """Kéo thẳng tứ giác phối cảnh (trên trái, trên phải, dưới phải, dưới trái) về khung w x h."""
    A, b = [], []
    for (x, y), (u, v) in zip([(0, 0), (w, 0), (w, h), (0, h)], tu):
        A.append([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.append(u)
        A.append([0, 0, 0, x, y, 1, -v * x, -v * y]); b.append(v)
    M = np.append(np.linalg.solve(A, b), 1).reshape(3, 3)
    x, y = np.meshgrid(np.arange(w) + .5, np.arange(h) + .5)
    q = M @ np.stack([x.ravel(), y.ravel(), np.ones(w * h)])
    u, v = q[0] / q[2], q[1] / q[2]
    o = np.stack([ndimage.map_coordinates(a[..., i], [v, u], order=3).reshape(h, w) for i in range(3)], -1).clip(0, 255)
    return np.stack([ndimage.median_filter(o[..., i], 3) for i in range(3)], -1)


def _don(m, dom, lo):
    """Bỏ đốm nhỏ hơn dom, lấp lỗ nhỏ hơn lo, làm mềm mép."""
    m = ndimage.binary_opening(m, iterations=2 if dom > 1000 else 1).astype(float)
    for dao, nguong in ((False, dom), (True, lo)):
        nhan, n = ndimage.label((m <= .5) if dao else (m > .5))
        co = ndimage.sum(np.ones_like(m), nhan, range(1, n + 1))
        m[np.isin(nhan, np.nonzero(co < nguong)[0] + 1)] = 1 if dao else 0
    return np.clip((ndimage.gaussian_filter(m, 1.6) - .5) * 3 + .5, 0, 1)


def bien_gia_roi():
    P = np.asarray(Image.open(os.path.join(NGUON, 'vr-19-gia-roi.jpg')).convert('RGB'), float)
    # biển lớn: chữ xám xanh trên nền gấm vàng
    a = _keo(_nhin(P, 2010, 450, 74, 1600, 800), [(285, 150), (1355, 185), (1428, 532), (203, 512)], 2352, 800)
    mx = a.max(-1)
    m = ((a[..., 0] - a[..., 2]) < 40) & (mx < 222) & (mx > 60)
    m[:, :184] = False; m[:68] = False; m[716:] = False; m[:, 2280:] = False
    _luu_co('ly-the-quoc-su', _don(m, 2500, 260), 1176, 400)
    # biển nhỏ: chữ vàng trên nền đỏ tía. Ảnh nén giữ độ sáng nét hơn sắc màu nên xét độ sáng cộng sắc vàng, trừ nền chỗ sáng chỗ tối
    a = _keo(_nhin(P, 2002, 782, 20, 1200, 600), [(62, 98), (1140, 98), (1130, 556), (64, 552)], 940, 400)
    im = Image.fromarray(a.astype(np.uint8)).resize((1880, 800), Image.BICUBIC).filter(ImageFilter.UnsharpMask(6, 120, 2))
    a = np.asarray(im, float)
    f = .7 * (a @ np.array((.3, .59, .11))) + .7 * (a[..., 1] - a[..., 2])
    nen = ndimage.uniform_filter(f, 300)
    f = f - .6 * (nen - nen.mean())
    lo, hi = np.percentile(f[156:644, 148:1724], (15, 97))
    m = f > lo + (hi - lo) * .45
    m[:156] = False; m[644:] = False; m[:, :148] = False; m[:, 1724:] = False
    _luu_co('dai-phap-su', _don(m, 900, 120), 940, 400)


def _luu_co(ten, m, w, h):
    luu(ten, np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((w, h), Image.LANCZOS), float) / 255)


def cau_ban_thanh():
    """Đôi câu đối sơn then trước ban Thánh (ảnh AA4 trong bộ 89 ảnh, chỉ chép nét). Vế trái người xem chỉ đọc
    được tám chữ trên (牛洲天不遠同辰徐), phần dưới bị đồ lễ che nên để trống. Vế phải đủ mười hai chữ
    (龍蛇地可居歷世李黎幾滄海)."""
    a = np.asarray(Image.open(os.path.join(NGUON, 'AA4.jpg')).convert('RGB'), float)
    k = 1900 / 1400
    zl = lambda x, y: (395 * k + x * 85 * k / 300, 125 * k + y * 325 * k / 1150)
    zr = lambda x, y: (968 * k + x * 92 * k / 260, 135 * k + y * 410 * k / 1160)
    for ten, tu, trai, phai, day, cao in (
            ('cau-nguu-chau', [zl(95, 30), zl(262, 40), zl(180, 1150), zl(22, 1150)], 16, 40, 1030, 954),
            ('cau-long-xa', [zr(13, 20), zr(128, 25), zr(245, 1140), zr(120, 1145)], 30, 22, 1255, 1190)):
        o = _keo(a, tu, 192, 1280)
        g = ndimage.gaussian_filter(o[..., 0] * .7 + o[..., 1] * .5 - o[..., 2] * .9, .7)
        u = g + 1.2 * (g - ndimage.gaussian_filter(g, 5))
        nen_ = ndimage.percentile_filter(g[::4, ::4], 30, (24, 24))
        nen_ = ndimage.zoom(nen_, 4, order=1)[:g.shape[0], :g.shape[1]]
        dinh = ndimage.uniform_filter(ndimage.maximum_filter(g - nen_, (70, 60)), (60, 60))
        m = (u - nen_) > np.clip(.49 * dinh, 24, 60)      # ngưỡng theo từng chữ vì ảnh loá giữa ván
        m[:24] = False
        m[day:] = False
        nh, n = ndimage.label(m)
        s = ndimage.sum(m, nh, np.arange(1, n + 1))
        m = np.isin(nh, 1 + np.flatnonzero(s >= 30))
        m[:, :trai] = m[:, -phai:] = False
        khung = Image.new('L', (128, 1190), 0)
        khung.paste(Image.fromarray(ndimage.gaussian_filter(m * 255., .6).astype(np.uint8)).resize((128, cao), Image.LANCZOS), (0, 0))
        if ten == 'cau-long-xa':                          # chữ thứ sáu 歷 nằm đúng vệt loá, nét ảnh vỡ: viết lại bằng phông Minh
            khung.paste(0, (0, 505, 128, 600))
            chu = Image.new('L', (200, 200), 0)
            ImageDraw.Draw(chu).text((100, 100), '歷', 255, ImageFont.truetype('simsun.ttc', 120), anchor='mm', stroke_width=4, stroke_fill=255)
            chu = chu.filter(ImageFilter.GaussianBlur(2.5))
            khung.paste(chu.crop(chu.getbbox()).resize((60, 64), Image.LANCZOS), (34, 519))
        khung.save(os.path.join(DICH, ten + '.webp'), 'WEBP', quality=90)


def chinh():
    cau_ban_thanh()
    # ----- toà Giá Roi -----
    bien_gia_roi()
    g = 'ck1.img'
    for ten, tu, w, h, ng in (
            ('cau-linh-dan', ((157, 110), (243, 112), (180, 1085), (96, 1083)), 128, 1440, None),
            ('cau-phap-thu', ((1712, 100), (1792, 101), (1842, 1118), (1760, 1117)), 128, 1440, None),
            ('cau-han-lam', ((681, 634), (718, 634), (709, 916), (672, 914)), 96, 736, (14, 1.15)),
            ('cau-hai-lap', ((1270, 640), (1306, 640), (1302, 926), (1266, 925)), 96, 736, (14, 1.15))):
        luu(ten, xoa_vien(gon(mat_na(nan(g, tu, w, h), 'cau', ng), 18), 3, 3, 3, 3))
    # ----- hai cột sơn thếp đứng hai bên hương án -----
    luu('cot-trai', xoa_vien(gon(mat_na(nan('v17.jpg', ((48, 0), (196, 0), (190, 866), (36, 866)), 192, 1120), 'muc'), 60), 2, 2, 8, 8))
    luu('cot-phai', xoa_vien(gon(mat_na(nan('v17.jpg', ((1822, 84), (1878, 84), (1894, 838), (1840, 838)), 96, 1216), 'muc', 48), 16), 2, 2, 6, 6))
    # Sáu chữ trên khung trước cửa cung cấm (萬古英靈, 嚴肅) tô tay từng nét ở chu_tay.py.


if __name__ == '__main__':
    chinh()
