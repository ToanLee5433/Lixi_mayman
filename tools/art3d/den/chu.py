# Chép chữ Hán trên hoành phi, câu đối đền Thánh chùa Keo theo đúng nét chữ trong ảnh.
#   python chu.py <thư mục ảnh mẫu>
# Chỉ lấy hình nét chữ (đen trắng), không lấy ảnh: ảnh mẫu có bản quyền nằm ngoài kho mã.
# Cần trong thư mục ảnh mẫu:
#   vr-19-gia-roi.jpg  ảnh 360 toà Giá Roi (chuakeo.com.vn), dùng cho hai biển đại tự
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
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


# Bốn chữ lối triện trên bức cuốn thư Thiêu Hương (phải sang trái), tô tay theo ảnh 360 vr-20: toạ độ trong khung
# 400 x 440 quanh từng chữ (ảnh nguồn nhoè nên tách màu tự động không ra nét).
CUON_THU = (
    ((1165, 420), (((190, 72), (245, 66)), ((193, 100), (250, 96)), ((262, 58), (300, 44)), ((280, 84), (345, 78)), ((290, 118), (342, 112)),
                   ((300, 150), (346, 150)), ((182, 128), (242, 176)), ((244, 128), (180, 176)), ((186, 152), (254, 150)),
                   ((120, 158), (150, 148), (240, 165), (318, 188), (350, 232), (346, 300), (326, 356), (300, 372)),
                   ((140, 165), (100, 222), (76, 298), (56, 334)), ((156, 214), (292, 234)), ((148, 242), (286, 258)), ((140, 272), (274, 290)),
                   ((150, 198), (138, 302)), ((288, 212), (272, 302)), ((176, 308), (128, 336), (90, 346), (46, 350)),
                   ((192, 314), (198, 366), (230, 398), (262, 408), (284, 414)))),
    ((910, 280), (((104, 82), (88, 180), (80, 206)), ((56, 212), (92, 190), (132, 194)), ((90, 198), (90, 276), (118, 296), (170, 290), (186, 256), (180, 202)),
                  ((198, 62), (194, 148), (190, 246), (198, 288)), ((240, 24), (234, 100), (250, 142)), ((140, 132), (200, 130)),
                  ((200, 180), (268, 170)), ((196, 240), (268, 230)), ((268, 84), (282, 120), (280, 196), (244, 212), (232, 216)),
                  ((198, 292), (252, 300), (282, 344), (298, 386)))),
    ((645, 270), (((100, 44), (96, 396)), ((50, 142), (172, 128)), ((98, 152), (60, 246)), ((102, 150), (160, 236)),
                  ((262, 32), (262, 118), (266, 188)), ((198, 124), (322, 114)), ((226, 188), (264, 186), (318, 160)),
                  ((224, 228), (330, 224)), ((258, 230), (300, 262), (332, 302), (350, 348), (372, 370)),
                  ((324, 228), (290, 254), (244, 298), (210, 322)))),
    ((380, 405), (((44, 104), (82, 142), (132, 160)), ((46, 152), (72, 222), (82, 298), (96, 362)), ((182, 62), (268, 58)), ((170, 92), (290, 94)),
                  ((152, 124), (300, 130)), ((142, 156), (262, 160)), ((150, 188), (290, 194)), ((152, 218), (300, 226)),
                  ((202, 62), (214, 150), (232, 226)), ((104, 288), (130, 368)), ((150, 282), (192, 352)),
                  ((156, 262), (330, 250), (362, 332), (300, 370), (204, 382)), ((244, 262), (262, 360)))),
)


def cuon_thu():
    k = 4                                                   # vẽ to 4 lần rồi thu nhỏ cho mép mịn
    goc, w, h = (385, 270), 980, 375
    im = Image.new('L', (w * k, h * k), 0)
    d = ImageDraw.Draw(im)
    for (x0, y0), net in CUON_THU:
        net_ = 10 if len(net) > 12 and x0 != 645 else 14     # chữ nhiều nét tô mảnh hơn cho khỏi dính
        for duong in net:
            ds = [((x0 - goc[0] + x / 2) * k, (y0 - goc[1] + y / 2) * k) for x, y in duong]
            d.line(ds, fill=255, width=net_ * k, joint='curve')
            for x, y in (ds[0], ds[-1]):
                d.ellipse((x - net_ * k / 2, y - net_ * k / 2, x + net_ * k / 2, y + net_ * k / 2), fill=255)
    im.resize((784, 300), Image.LANCZOS).save(os.path.join(DICH, 'cuon-thu-chu.webp'), 'WEBP', quality=90)


def chinh():
    cuon_thu()
    # ----- toà Giá Roi -----
    bien_gia_roi()
    # Sáu chữ trên khung trước cửa cung cấm (萬古英靈, 嚴肅) tô tay từng nét ở chu_tay.py.


if __name__ == '__main__':
    chinh()
