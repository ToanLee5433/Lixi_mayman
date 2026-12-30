# Đổi ảnh PNG do chen.py dựng thành webp trong art/3d, rồi ghép ảnh bìa: python3 chen-webp.py <thư mục PNG>
import glob, os, sys, math, random
from PIL import Image, ImageDraw, ImageFilter
src = sys.argv[1]
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', '3d')

def crop(i, edge=12):
    return i.crop(i.getchannel('A').point(lambda v: 255 if v > edge else 0).getbbox())
def pad(i, w, h, fill=.96, bottom=False):
    k = min(w * fill / i.width, h * fill / i.height)
    i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)
    o = Image.new('RGBA', (w, h))
    o.paste(i, ((w - i.width) // 2, h - i.height - round(h * (1 - fill) / 2) if bottom else (h - i.height) // 2))
    return o
def save(i, name, q=82):
    i.save(f'{out}/{name}.webp', quality=q, method=6, alpha_quality=85, use_sharp_yuv=True)

for path in sorted(glob.glob(src + '/*.png')):
    name = os.path.basename(path)[:-4]
    i = Image.open(path).convert('RGBA')
    # Ngựa giữ nguyên khung: đứng và phi phải khớp chỗ chân để đổi ảnh không nhảy
    if name.startswith('ngua'): save(i.resize((240, 240), Image.LANCZOS), 'cc-' + name, 80)
    elif name.startswith('nha'): save(pad(crop(i), 200, 180, .98, True), 'cc-' + name, 80)
    elif name == 'dinh': save(pad(crop(i), 200, 180, .98, True), 'cc-dinh', 80)
    elif name.startswith('mai-'):
        c = crop(i); save(c.resize((300, round(300 * c.height / c.width)), Image.LANCZOS), 'cc-' + name, 80)
    elif name.startswith('h-'): save(pad(crop(i), 320, 320), name)

# ---------- Ảnh bìa: đêm chợ, bốn ngựa đua về sạp ----------
W, H = 960, 720
def art(n): return Image.open(f'{out}/{n}.webp').convert('RGBA')
def put(bg, im, cx, cy, w, angle=0, shadow=0):
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    if angle: im = im.rotate(angle, Image.BICUBIC, expand=True)
    if shadow:
        s = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(s)
        d.ellipse((cx - w * .36, cy + im.height * .36, cx + w * .36, cy + im.height * .50), fill=(20, 0, 0, shadow))
        bg.alpha_composite(s.filter(ImageFilter.GaussianBlur(9)))
    bg.alpha_composite(im, (round(cx - im.width / 2), round(cy - im.height / 2)))

def bia():
    bg = Image.new('RGBA', (W, H))
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / H
        top, mid, low = (38, 8, 34), (112, 18, 30), (168, 58, 24)
        a, b, k = (top, mid, t / .62) if t < .62 else (mid, low, (t - .62) / .38)
        d.line((0, y, W, y), fill=tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3)) + (255,))
    rnd = random.Random(27)
    glow = Image.new('RGBA', (W, H)); g = ImageDraw.Draw(glow)
    for cx, cy, r, col in ((190, 120, 110, (255, 196, 80)), (760, 90, 90, (255, 110, 140)), (520, 60, 70, (130, 220, 160))):
        for k in range(30):
            a = (k + rnd.uniform(-.25, .25)) / 30 * math.tau; L = r * rnd.uniform(.7, 1.08)
            prev = None
            for j in range(15):  # một tia: mảnh và mờ ở gốc, sáng dần ra đầu, rũ xuống một chút
                s = .25 + .75 * j / 14
                xy = (cx + math.cos(a) * L * s, cy + math.sin(a) * L * s + (s ** 3) * 22)
                if prev: g.line((prev, xy), fill=col + (round(20 + 215 * s ** 2),), width=1 + (j > 8))
                prev = xy
            g.ellipse((prev[0] - 3, prev[1] - 3, prev[0] + 3, prev[1] + 3), fill=(255, 244, 214, 235))
    bg.alpha_composite(glow.filter(ImageFilter.GaussianBlur(5))); bg.alpha_composite(glow)
    d = ImageDraw.Draw(bg)
    d.ellipse((-160, 520, W + 160, 900), fill=(92, 26, 18, 255)); d.ellipse((-120, 548, W + 120, 920), fill=(128, 40, 22, 255))
    put(bg, art('canh-dao'), 70, 150, 330); put(bg, art('canh-mai'), 900, 170, 320)
    put(bg, art('cc-dinh'), 480, 300, 330)
    put(bg, art('cc-nha-0'), 150, 350, 230); put(bg, art('cc-nha-3'), 815, 350, 230)
    put(bg, art('h-denlong'), 300, 120, 108); put(bg, art('h-denlong'), 668, 138, 92)
    put(bg, art('cc-mai-qua'), 180, 430, 280); put(bg, art('cc-mai-tap'), 790, 430, 280)
    for n, x, y, w in (('h-mangcau', 100, 484, 82), ('h-xoai', 180, 490, 92), ('h-dudu', 258, 480, 86), ('h-banhchung', 726, 480, 100), ('h-ga', 816, 476, 104), ('h-lixi', 894, 488, 84)):
        put(bg, art(n), x, y, w, shadow=110)
    put(bg, art('cc-ngua-2-phi'), 352, 500, 250, 4, 120)
    put(bg, art('cc-ngua-3'), 640, 494, 240, 0, 120)
    put(bg, art('cc-ngua-1-phi'), 210, 608, 290, -3, 140)
    put(bg, art('cc-ngua-0-phi'), 520, 612, 350, 3, 150)
    put(bg, art('h-dua'), 752, 640, 100, shadow=130); put(bg, art('h-hoadao'), 846, 610, 96, 12, 90)
    put(bg, art('i-phao'), 884, 660, 130, -10)
    bg.convert('RGB').save(f'{out}/cc-bia.webp', quality=80, method=6, use_sharp_yuv=True)
bia()
