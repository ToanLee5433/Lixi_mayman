# Chiếu hoa cho bàn bài: nền cói ngà để trống cho lá bài nổi lên, hoa văn đỏ dệt theo ô nằm ở viền và bốn góc.
#   python3 chieu.py    ghi art/3d/chieu-vien.webp (khung chín mảnh) và chieu-tam.webp (hoa giữa, tô rất nhạt), chieu-nen.webp (nền lặp)
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', '3d')
NEN, DO, KEM = (243, 229, 198), (190, 52, 44), (247, 236, 210)

def o(rows): return np.array([[c == '#' for c in r] for r in rows])
def guong(a, x=True, y=False):
    if x: a = np.concatenate([a, a[:, ::-1]], 1)
    if y: a = np.concatenate([a, a[::-1]], 0)
    return a
HY = guong(o([ # nửa trái chữ song hỷ
    '.....##..', '.######..', '.....##..', '..#####..', '.........', '..######.', '..#...##.', '..######.', '..#..#...', '#########', '.........', '..######.', '..#...##.', '..######.']), True)
def goc(n=26): # một góc kỷ hà bậc thang như chiếu Nga Sơn
    a = np.zeros((n, n), bool)
    def h(y, x0, x1, t=2): a[y:y + t, x0:x1] = True
    def v(x, y0, y1, t=2): a[y0:y1, x:x + t] = True
    h(0, 0, n); v(0, 0, n); h(4, 4, 20); v(4, 4, 20); h(8, 8, 15); v(8, 8, 15); v(18, 4, 10); h(18, 4, 10); h(8, 18, 22); v(8, 18, 22); v(22, 4, 10); h(22, 4, 10); a[12:15, 12:15] = True
    return a
def ve(img, a, x, y, c, w=4, h=5):
    d = ImageDraw.Draw(img)
    for j, i in zip(*np.nonzero(a)): d.rectangle((x + i * w, y + j * h, x + i * w + w - 1, y + j * h + h - 1), fill=c)
def soi(img, manh=5): # sợi cói: chỉ gợn nhẹ, đủ thấy là chiếu mà không rối mắt
    p = np.asarray(img.convert('RGBA')).astype(float); H, W = p.shape[:2]; y = np.arange(H)[:, None]; x = np.arange(W)[None]
    n = np.random.default_rng(3).normal(0, 1, (H // 4 + 1, 1)).repeat(4, 0)[:H]
    g = np.cos(y * np.pi / 4) * manh * .5 + n * manh * .35 - ((x % 24) < 2) * manh * .5
    p[..., :3] = np.clip(p[..., :3] + g[..., None], 0, 255); return Image.fromarray(p.astype('uint8'), 'RGBA')

def vien():
    S, B = 720, 76; C = 240 # cạnh ảnh, bề dày viền, cỡ góc
    i = Image.new('RGBA', (S, S), NEN + (0,)); d = ImageDraw.Draw(i)
    d.rectangle((0, 0, S, S), fill=DO + (255,)); d.rectangle((B, B, S - B - 1, S - B - 1), fill=NEN + (0,))
    for t in (8, B - 12): d.rectangle((t, t, S - t - 1, S - t - 1), outline=KEM + (255,), width=4)
    tile = Image.new('RGBA', (C, B)); ve(tile, HY, C // 2 - HY.shape[1] * 3 // 2, B // 2 - HY.shape[0] * 3 // 2 + 0, KEM + (255,), 3, 3)
    dt = ImageDraw.Draw(tile)
    for x in (C // 2 - 66, C // 2 + 63): dt.rectangle((x, 16, x + 3, B - 17), fill=KEM + (255,))
    for x in (C // 2 - 92, C // 2 + 84): dt.rectangle((x, B // 2 - 4, x + 8, B // 2 + 4), fill=KEM + (255,))
    for k in range(3):
        i.alpha_composite(tile, (C * k, 0)) if k == 1 else None
    i.alpha_composite(tile.rotate(180), (C, S - B)); i.alpha_composite(tile.rotate(90, expand=True), (0, C)); i.alpha_composite(tile.rotate(270, expand=True), (S - B, C))
    hoa = Image.new('RGBA', (B, B)); dh = ImageDraw.Draw(hoa); dh.ellipse((14, 14, B - 15, B - 15), outline=KEM + (255,), width=4)
    for k in range(4): a = k * np.pi / 2; x, y = B / 2 + 12 * np.cos(a), B / 2 + 12 * np.sin(a); dh.ellipse((x - 7, y - 7, x + 7, y + 7), fill=KEM + (255,))
    for x in (0, S - B):
        for y in (0, S - B): i.alpha_composite(hoa, (x, y))
    g = Image.new('RGBA', (C, C)); ve(g, goc(), 0, 0, DO + (225,), 5, 5); g = g.crop((0, 0, 132, 132)); m = B + 18
    for fx, fy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        q = g.transpose(Image.FLIP_LEFT_RIGHT) if fx else g; q = q.transpose(Image.FLIP_TOP_BOTTOM) if fy else q
        i.alpha_composite(q, (S - m - 132 if fx else m, S - m - 132 if fy else m))
    save(soi(i), 'chieu-vien')
def tam():
    S = 440; i = Image.new('RGBA', (S, S)); c = DO + (255,); d = ImageDraw.Draw(i)
    ve(i, HY, S // 2 - 72, S // 2 - 63, c, 8, 9)
    for r, w in ((112, 6), (150, 5)): d.ellipse((S // 2 - r, S // 2 - r, S // 2 + r, S // 2 + r), outline=c, width=w)
    for k in range(24):
        a = k * np.pi / 12; x, y = S / 2 + 131 * np.cos(a), S / 2 + 131 * np.sin(a); d.rectangle((x - 5, y - 5, x + 5, y + 5), fill=c)
    g = Image.new('RGBA', (90, 90)); ve(g, goc()[:18, :18], 0, 0, c, 5, 5)
    for fx, fy in ((0, 0), (1, 0), (0, 1), (1, 1)):
        q = g.transpose(Image.FLIP_LEFT_RIGHT) if fx else g; q = q.transpose(Image.FLIP_TOP_BOTTOM) if fy else q; i.alpha_composite(q, (S - 100 if fx else 10, S - 100 if fy else 10))
    save(i, 'chieu-tam')
def save(i, name):
    i.save(f'{out}/{name}.webp', quality=80, method=6, alpha_quality=90); print(name, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')
def nen(): # tấm nền lặp: gợn cói rất nhẹ
    i = soi(Image.new('RGBA', (96, 96), NEN + (255,)), 4).convert('RGB'); i.save(f'{out}/chieu-nen.webp', quality=88, method=6); print('chieu-nen', os.path.getsize(f'{out}/chieu-nen.webp'), 'B')
vien(); tam(); nen()
