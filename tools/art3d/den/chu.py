# Chữ Hán trên hai biển đại tự toà Giá Roi, bức cuốn thư Thiêu Hương và đôi câu đối cột ngoài toà Giá Roi,
# viết bằng phông Khải (xem phong_khai.py), không lấy điểm ảnh nào từ ảnh chụp (kho mã công khai).
# Chữ theo ảnh chụp tại chỗ, chỉ đưa vào cảnh những chữ đọc chắc trên ảnh.
#   PHONG_KHAI=<đường dẫn phông> python chu.py
import os
import numpy as np
from PIL import Image
from scipy import ndimage
from phong_khai import mat_chu

DICH = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'art', 'den-thanh'))


def bien_gia_roi():
    # đọc phải sang trái 李世國師 và 大法師; chỗ đặt chữ theo bố cục thấy trên ảnh
    mat_chu('師國世李', [(x, 203) for x in (213, 445, 694, 945)], (1176, 400), 262, 3).save(
        os.path.join(DICH, 'ly-the-quoc-su.webp'), lossless=True, quality=100)
    mat_chu('師法大', [(x, 203) for x in (185, 462, 742)], (940, 400), 250, 3).save(
        os.path.join(DICH, 'dai-phap-su.webp'), lossless=True, quality=100)


def cuon_thu():
    # 覺世洪鐘 đọc phải sang trái. Bức thật khắc lối triện, ở đây viết chữ Khải cho đúng và dễ đọc
    mat_chu('覺世洪鐘', [(440, 130), (313, 60), (180, 55), (48, 122)], (490, 188), 94, 1.6, k=4).resize((784, 300), Image.LANCZOS).save(
        os.path.join(DICH, 'cuon-thu-chu.webp'), 'WEBP', quality=90)


# đôi câu đối ván sơn son chữ vàng trên hai cột ngoài toà Giá Roi (ảnh đọc chắc đủ 22 chữ; ảnh ghi 方)
CAU = {'cau-phap-thu': '法手濟群方李代特生之聖',    # treo bên phải người xem, đọc trước
       'cau-linh-dan': '靈丹扶九鼎南邦不死之神'}    # treo bên trái


def cau_doi():
    w, h = 220, 1430
    mep, le = 16, 40
    o = (h - 2 * le) / 11
    for ten, chu in CAU.items():
        mat = np.asarray(mat_chu(chu, [(w / 2, le + (i + .5) * o) for i in range(11)], (w, h), o * .86, 1.6), float) / 255
        rng = np.random.default_rng(len(ten))
        lo = ndimage.gaussian_filter(rng.random((h, w)), 11)
        lo = (lo - lo.mean()) / lo.std()
        rgb = np.array((150, 30, 20), float) * (1 + .07 * np.clip(lo, -2, 2))[..., None]          # sơn son loang nhẹ
        y, x = np.mgrid[0:h, 0:w]
        vien = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)).astype(float)
        vang = np.array((214, 156, 52), float)
        rgb[vien < 5] = vang * .8                                                                # nẹp ngoài, rãnh, chỉ trong
        rgb[(vien >= 5) & (vien < mep)] *= 1.18
        rgb[(vien >= mep) & (vien < mep + 3)] = vang
        bong = np.roll(ndimage.gaussian_filter(mat, 2.0), (4, 3), (0, 1))
        rgb *= (1 - .45 * bong)[..., None]
        gy, gx = np.gradient(ndimage.gaussian_filter(mat, 1.4))
        sang = np.clip(1 + (gx * .9 + gy * 1.4) * 2.2, .6, 1.45)
        rgb = rgb * (1 - mat[..., None]) + (vang * sang[..., None]) * mat[..., None]
        Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB').save(os.path.join(DICH, ten + '.webp'), 'WEBP', quality=80, method=6)


def chinh():
    cuon_thu()
    bien_gia_roi()
    cau_doi()
    # Sáu chữ trên khung trước cửa cung cấm (萬古英靈, 嚴肅) tô tay từng nét ở chu_tay.py.


if __name__ == '__main__':
    chinh()
