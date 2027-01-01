# Chép chữ Hán trên hoành phi, câu đối đền Thánh chùa Keo theo đúng nét chữ trong ảnh.
#   python chu.py <thư mục ảnh mẫu>
# Chỉ lấy hình nét chữ (đen trắng), không lấy ảnh: ảnh mẫu có bản quyền nằm ngoài kho mã.
# Cần trong thư mục ảnh mẫu:
#   ck1.img  chuakeo.com.vn/uploads/images/tòa-giá-roi.jpg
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


def chu_phong(chu, w, h, day=5):
    """Chữ bị che khuất trong ảnh: viết lại bằng phông Minh cho khỏi bịa nét."""
    im = Image.new('L', (w, h))
    f = ImageFont.truetype('C:/Windows/Fonts/simsun.ttc', int(min(w, h) * .84))
    ImageDraw.Draw(im).text((w / 2, h / 2), chu, 255, f, anchor='mm', stroke_width=day, stroke_fill=255)
    return np.asarray(im, float) / 255


def luu(ten, m):
    os.makedirs(DICH, exist_ok=True)
    Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8), 'L').save(os.path.join(DICH, ten + '.webp'), lossless=True, quality=100)


def chinh():
    # ----- toà Giá Roi -----
    g = 'ck1.img'
    luu('ly-the-quoc-su', xoa_vien(gon(mat_na(nan(g, ((712, 108), (1296, 105), (1290, 284), (718, 288)), 1024, 312), 'xam'), 120), 6, 6, 6, 6))
    luu('dai-phap-su', xoa_vien(gon(mat_na(nan(g, ((906, 436), (1084, 436), (1084, 500), (906, 500)), 512, 200), 'cau', (12, .7)), 30), 3, 3, 3, 3))
    for ten, tu, w, h, ng in (
            ('cau-linh-dan', ((157, 110), (243, 112), (180, 1085), (96, 1083)), 128, 1440, None),
            ('cau-phap-thu', ((1712, 100), (1792, 101), (1842, 1118), (1760, 1117)), 128, 1440, None),
            ('cau-han-lam', ((681, 634), (718, 634), (709, 916), (672, 914)), 96, 736, (14, 1.15)),
            ('cau-hai-lap', ((1270, 640), (1306, 640), (1302, 926), (1266, 925)), 96, 736, (14, 1.15))):
        luu(ten, xoa_vien(gon(mat_na(nan(g, tu, w, h), 'cau', ng), 18), 3, 3, 3, 3))
    # ----- hai cột sơn thếp đứng hai bên hương án -----
    luu('cot-trai', xoa_vien(gon(mat_na(nan('v17.jpg', ((48, 0), (196, 0), (190, 866), (36, 866)), 192, 1120), 'muc'), 60), 2, 2, 8, 8))
    luu('cot-phai', xoa_vien(gon(mat_na(nan('v17.jpg', ((1822, 84), (1878, 84), (1894, 838), (1840, 838)), 96, 1216), 'muc', 48), 16), 2, 2, 6, 6))
    # ----- khung trước cửa cung cấm: 萬古英靈, 肅靜 -----
    h = 'v05.jpg'
    for ten, tu in (('o-linh', ((434, 46), (644, 60), (634, 258), (424, 244))),
                    ('o-anh', ((730, 80), (922, 92), (918, 274), (724, 264))),
                    ('o-van', ((1254, 142), (1424, 152), (1424, 320), (1250, 312))),
                    ('o-tuc', ((358, 262), (514, 270), (508, 418), (352, 412)))):
        luu(ten, xoa_vien(gon(mat_na(nan(h, tu, 256, 256), 'phun'), 60), 8, 8, 8, 8))
    luu('o-co', chu_phong('古', 256, 256))      # đèn chùm che mất nửa trên
    luu('o-tinh', chu_phong('靜', 256, 256, 3))  # đầu hạc che gần hết


if __name__ == '__main__':
    chinh()
