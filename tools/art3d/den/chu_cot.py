# Chữ trên hai ván câu đối lòng mo hai bên hương án, mỗi vế 11 chữ (ảnh VTC News 2024 và ảnh 360 Toà Phụ Quốc, MobiFone 10/2024).
#   Cột TRÁI người xem: 越地名芳神光浩浩照十方      Cột PHẢI: 南天托昔聖德巍巍通三界
# 18 chữ đọc chắc từ ảnh. 名芳, 托昔: ảnh mờ, hình chữ khớp bản chép (blog Nguyễn Tiến Quảng, 2016). Chữ 越 chỉ khá chắc.
# Viết bằng phông Khải (xem phong_khai.py), không lấy điểm ảnh nào của ảnh.
#   PHONG_KHAI=<đường dẫn phông> python chu_cot.py   ghi art/den-thanh/cot-trai.webp, cot-phai.webp
import os
import numpy as np
from PIL import Image
from scipy import ndimage
import hoa_van
from phong_khai import mat_chu

RA = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'art', 'den-thanh'))
RONG, CAO, O = 320, 1408, 11         # tranh phủ một ván lòng mo (cung chừng 150 độ), 11 ô chữ từ trên xuống

COT = {                              # mỗi vế 11 ô
    'cot-trai': '越地名芳神光浩浩照十方',
    'cot-phai': '南天托昔聖德巍巍通三界',
}


def mat_mot(ch, co):
    """Mặt nạ một chữ Khải, cạnh co điểm ảnh."""
    a = np.asarray(mat_chu(ch, [(co / 2, co / 2)], (co, co), co * .9, co * .018), float) / 255
    return ndimage.gaussian_filter(a, .55)


def nen_phen():
    """Nền phên đan chéo thếp vàng: từng ô ba nan, ô kề nhau đổi chiều (đúng nhịp quanh một vòng cột)."""
    y, x = np.mgrid[0:CAO, 0:RONG].astype(float)
    c = RONG / 13
    u, v = (x + y) / c, (x - y) / c
    chan = (np.floor(u) + np.floor(v)) % 2 == 0
    t = np.where(chan, u % 1, v % 1)
    s = np.where(chan, v % 1, u % 1)
    nan = np.clip(np.sin(t * 3 * np.pi) ** 2, 0, 1) ** .5
    return .3 + .2 * nan * np.clip(np.minimum(s, 1 - s) / .12, 0, 1)


def chu_khac():
    """Mây cuộn và lá thiêng chạm nổi đè trên nền dệt, ở khoảng giữa các chữ và hai bên."""
    v = hoa_van.Ve(RONG, CAO, 0)
    o = CAO / O
    for k, hang in enumerate((1.05, 2.45, 3.5, 5.0, 6.55, 8.05, 10.0)):
        s, y = (1 if k % 2 else -1), hang * o
        x = RONG / 2 + s * 96
        v.xoan(x, y, 26, s, 1.6, 225, .24, 1.5)
        v.xoan(x - s * 20, y + 34, 18, -s, -1.2, 215, .24, 1.4)
        v.net([(x - s * 8, y + 18), (x - s * 70, y + 40), (x - s * 128, y + 24), (x - s * 170, y + 48)], 9, 2, 205)
        v.net([(x + s * 6, y - 22), (x - s * 30, y - 44), (x - s * 66, y - 34)], 6, 1.5, 190)
    return v.mang()


def dieu_vang(hm, bong=9.0):
    """Đổ sáng từ trên trái cho một bản vẽ độ cao rồi tô màu thếp vàng."""
    gy, gx = np.gradient(hm)
    n = np.dstack([-gx * bong, gy * bong, np.ones_like(hm)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L = np.array((-.42, .66, .62)); L /= np.linalg.norm(L)
    H = (L + (0, 0, 1)) / np.linalg.norm(L + (0, 0, 1))
    rgb = np.array((196, 134, 26), float) * (.45 + .85 * np.clip(n @ L, 0, 1))[..., None]
    rgb += (np.clip(n @ H, 0, 1) ** 24)[..., None] * np.array((70, 56, 22), float)
    return rgb


def tranh_cot(ten):
    chu = COT[ten]
    o = (CAO - 28) / O                              # chừa mép trên dưới để nét không chạm rìa ván
    nen = ndimage.gaussian_filter(nen_phen(), .7)
    may = chu_khac()
    hm = np.where(may > .05, .45 + may * .6, nen)
    rgb = dieu_vang(hm)
    rgb *= (1 - .45 * np.clip(ndimage.gaussian_filter(may, 5) - may, 0, 1))[..., None]
    # thếp vàng loang rất nhẹ cả ván; ô khuất chữ để nền dệt sạch với mây cuộn
    rng = np.random.default_rng(1 if ten == 'cot-trai' else 2)
    lo = ndimage.gaussian_filter(rng.random((CAO, RONG)), 9)
    lo = (lo - lo.mean()) / lo.std()
    mon = .05 * np.clip(lo, 0, 2)
    rgb += (np.array((92, 52, 22), float) - rgb) * np.clip(mon, 0, .6)[..., None]
    co = int(o * .98)
    mat = np.zeros((CAO, RONG))
    for i, ch in enumerate(chu):
        y0, x0 = 16 + int(i * o), (RONG - co) // 2
        h = min(co, CAO - y0)
        mat[y0:y0 + h, x0:x0 + co] = np.maximum(mat[y0:y0 + h, x0:x0 + co], mat_mot(ch, co)[:h])
    # chữ sơn then nổi: bóng đổ nhẹ, mép hắt sáng xanh xám
    bong = np.roll(ndimage.gaussian_filter(mat, 1.6), (3, 2), (0, 1))
    rgb *= (1 - .55 * bong)[..., None]
    gy, gx = np.gradient(ndimage.gaussian_filter(mat, 1.3))
    gon = np.clip((gx * -.5 + gy * .75) * 3.2, 0, 1)
    den = np.array((20, 20, 26), float) + gon[..., None] * np.array((70, 96, 118), float)
    rgb = rgb * (1 - mat[..., None]) + den * mat[..., None]
    # hai diềm chạm thủng nền son, nẹp vàng hai mép
    B = 34
    v = hoa_van.Ve(B, CAO, 0)
    for k in range(int(CAO / 58) + 1):
        y, s = k * 58 + 20, 1 if k % 2 else -1
        v.xoan(B / 2 + s * 3, y, 11, s, k * .8, 225, .22, 1.4)
        v.net([(B / 2 - s * 9, y + 14), (B / 2 + s * 8, y + 30), (B / 2 - s * 4, y + 46)], 4.2, 2, 205)
    v.net([(3, -10), (3, CAO / 2), (3, CAO + 10)], 3, 3, 235)
    v.net([(B - 4, -10), (B - 4, CAO / 2), (B - 4, CAO + 10)], 3, 3, 235)
    m = v.mang()
    diem = dieu_vang(.2 + m * .6, 8)
    al = np.clip((m - .12) / .12, 0, 1)[..., None]
    son = np.array((112, 24, 22), float) * (1 - .5 * np.clip(ndimage.gaussian_filter(m, 3) * 2, 0, 1))[..., None]
    diem = son * (1 - al) + diem * al
    rgb[:, :B] = diem
    rgb[:, -B:] = diem[:, ::-1]
    ra = os.path.join(RA, ten + '.webp')
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), 'RGB').save(ra, 'WEBP', quality=76, method=6)
    print(ten, os.path.getsize(ra) // 1024, 'KB', flush=True)


if __name__ == '__main__':
    os.makedirs(RA, exist_ok=True)
    for ten in COT:
        tranh_cot(ten)
