# Ghép mặt lá bài và dệt ba mặt bàn từ ảnh bai.py dựng ra: python3 bai-webp.py <thư mục PNG> [la|ban]
# Cần pillow, numpy, fonttools, brotli. Ra art/3d: bai-tl (52 lá, 13 cột x 4 hàng), bai-lc (14 cột x 4 hàng), bai-lung, ban-*.
import io, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
from fontTools.ttLib import TTFont
here = os.path.dirname(os.path.abspath(__file__)); src = sys.argv[1]; want = sys.argv[2:] or ['la', 'ban']; out = os.path.join(here, '..', '..', 'art', '3d')
W, H, S = 208, 302, 3  # cỡ một lá trong tấm ghép, dựng gấp ba rồi thu lại
w, h = W * S, H * S
SUITS = ['bich', 'chuon', 'ro', 'co']; NAMES = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2']
rgb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
INK = ['#15131c', '#0a4a33', '#d8420a', '#bd0a1c']; LAC = [('#3b4a8c', '#11162f'), ('#17966a', '#053324'), ('#ff9a3d', '#b03a04'), ('#e8303c', '#6d040f')]
def font(file, size):
    f = TTFont(os.path.join(here, '..', '..', 'art', 'fonts', file + '.woff2')); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return ImageFont.truetype(b, size)
FONTS = {}
def phudu(size): return FONTS.setdefault(size, font('phudu-latin-900-normal', size))
def art(name, box=None):
    i = Image.open(os.path.join(src, name + '.png')).convert('RGBA'); i = i.crop(i.getchannel('A').point(lambda v: 255 if v > 10 else 0).getbbox())
    if box: k = min(box[0] / i.width, box[1] / i.height); i = i.resize((max(1, round(i.width * k)), max(1, round(i.height * k))), Image.LANCZOS)
    return i
def ramp(size, a, b, angle=65):
    x, y = np.meshgrid(np.linspace(0, 1, size[0]), np.linspace(0, 1, size[1])); t = x * math.cos(math.radians(angle)) + y * math.sin(math.radians(angle)); t = ((t - t.min()) / (t.max() - t.min()))[..., None]
    return Image.fromarray((np.array(rgb(a)) * (1 - t) + np.array(rgb(b)) * t).astype('uint8'), 'RGB').convert('RGBA')
def shade(base, img, xy, blur=9, drop=9, power=.45):
    s = Image.new('RGBA', base.size); m = Image.new('L', base.size); m.paste(img.getchannel('A'), (xy[0] + drop // 3, xy[1] + drop)); s.putalpha(m.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: int(v * power))); base.alpha_composite(s); base.alpha_composite(img, xy) if min(xy) >= 0 else base.paste(img, xy, img)
def emboss(mask, a, b, depth=5, rim=None):
    """chữ dát nổi: sáng ở mép trên trái, tối ở mép dưới phải"""
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(depth * .6)), float) / 255; gy, gx = np.gradient(m); light = np.clip((gx * .6 + gy) * depth * 3.2, -1, 1)
    c = np.asarray(ramp(mask.size, a, b, 90).convert('RGB'), float); c = np.where(light[..., None] > 0, c + (255 - c) * light[..., None] * .62, c * (1 + light[..., None] * .5)); i = Image.fromarray(c.clip(0, 255).astype('uint8'), 'RGB').convert('RGBA'); i.putalpha(mask)
    if rim: r = Image.new('RGBA', mask.size, rgb(rim) + (255,)); r.putalpha(mask.filter(ImageFilter.MaxFilter(2 * (depth // 2) + 3))); r.alpha_composite(i); return r
    return i
def glyph(text, size, a, b, rim=None, track=0, depth=6, pad=14):
    f = phudu(size); x0, y0, x1, y1 = f.getbbox(text); wide = f.getlength(text) + track * (len(text) - 1); m = Image.new('L', (int(wide) + pad * 2, y1 - y0 + pad * 2)); d = ImageDraw.Draw(m); x = pad - x0
    for ch in text: d.text((x, pad - y0), ch, 255, f); x += f.getlength(ch) + track
    return emboss(m, a, b, depth, rim)
def noise(size, cell, seed):
    r = np.random.default_rng(seed); n = Image.fromarray((r.random((max(2, size[1] // cell[1]), max(2, size[0] // cell[0]))) * 255).astype('uint8')); return np.asarray(n.resize(size, Image.BICUBIC), float) / 255 - .5
def paper(seed=1): # giấy dó: ngà, có sớ dài
    b = np.asarray(ramp((w, h), '#fffaf0', '#f8e6c2', 70).convert('RGB'), float); n = noise((w, h), (70, 3), seed) * 6 + noise((w, h), (5, 60), seed + 1) * 4
    return Image.fromarray((b + n[..., None]).clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')
def rays(size, colour, cx, cy, n=28, alpha=40):
    i = Image.new('RGBA', size); d = ImageDraw.Draw(i); L = max(size) * 1.5
    for k in range(n):
        a = 2 * math.pi * k / n; b = a + math.pi / n; d.polygon([(cx, cy), (cx + L * math.cos(a), cy + L * math.sin(a)), (cx + L * math.cos(b), cy + L * math.sin(b))], fill=rgb(colour) + (alpha,))
    for r in (.30, .335, .52, .55): q = r * size[0]; d.ellipse((cx - q, cy - q, cx + q, cy + q), outline=rgb(colour) + (alpha * 2,), width=4)
    return i
def notch(x0, y0, x1, y1, c): # khung khuyết góc như biển sơn son
    p = []
    for cx, cy, a in ((x1, y0, 180), (x1, y1, 270), (x0, y1, 0), (x0, y0, 90)): p += [(cx + c * math.cos(math.radians(a - t)), cy + c * math.sin(math.radians(a - t))) for t in range(0, 91, 10)]
    return p
def gold_line(i, pts, t):
    d = ImageDraw.Draw(i); d.line(pts + pts[:2], fill=(122, 66, 10, 255), width=t + 4, joint='curve'); d.line(pts + pts[:2], fill=(236, 176, 74, 255), width=t, joint='curve'); d.line([(x - 1, y - 1) for x, y in pts + pts[:2]], fill=(255, 232, 170, 255), width=max(1, t // 3), joint='curve')

PIP = {3: [(.5, 0), (.5, .5), (.5, 1)], 4: [(0, 0), (1, 0), (0, 1), (1, 1)], 5: [(0, 0), (1, 0), (.5, .5), (0, 1), (1, 1)], 6: [(0, 0), (1, 0), (0, .5), (1, .5), (0, 1), (1, 1)], 7: [(0, 0), (1, 0), (.5, .25), (0, .5), (1, .5), (0, 1), (1, 1)], 8: [(0, 0), (1, 0), (.5, .25), (0, .5), (1, .5), (.5, .75), (0, 1), (1, 1)],
       9: [(0, 0), (1, 0), (0, .333), (1, .333), (.5, .5), (0, .667), (1, .667), (0, 1), (1, 1)], 10: [(0, 0), (1, 0), (.5, .167), (0, .333), (1, .333), (0, .667), (1, .667), (.5, .833), (0, 1), (1, 1)]}
def tienlen(r, s):
    i = paper(r * 4 + s); name = NAMES[r]; left = int(w * .375); x0, y0, x1, y1 = left, int(h * .045), int(w * .945), int(h * .955); pts = notch(x0, y0, x1, y1, int(w * .05))
    mask = Image.new('L', (w, h)); ImageDraw.Draw(mask).polygon(pts, fill=255); cx, cy = (x0 + x1) // 2, (y0 + y1) // 2; chat = 'chat-' + SUITS[s]
    if r < 8:
        panel = ramp((w, h), '#fffdf6', ['#e4e3ee', '#dcefe2', '#ffe3c4', '#ffdcd8'][s], 90); panel.alpha_composite(rays((w, h), INK[s], cx, cy, 24, 11)); i.paste(panel, (0, 0), mask); gold_line(i, pts, 5)
        n = int(name); size = {3: .26, 4: .25, 5: .235, 6: .225, 7: .21, 8: .21}.get(n, .185) * w; p = art(chat, (size * 1.05, size * 1.05)); mx, my = int(w * .135), int(h * .125)
        for u, v in PIP[n]:
            x, y = x0 + mx + u * (x1 - x0 - 2 * mx), y0 + my + v * (y1 - y0 - 2 * my); q = p if v <= .5 else p.rotate(180); shade(i, q, (int(x - q.width / 2), int(y - q.height / 2)), 5, 6, .35)
    else:
        a, b = LAC[s]; panel = ramp((w, h), a, b, 90); panel.alpha_composite(rays((w, h), '#ffd98a', cx, int(h * .46), 32, 30)); big = art(chat, (w * .3, w * .3)); faded = big.copy(); faded.putalpha(faded.getchannel('A').point(lambda v: int(v * .9)))
        who = art(f'{name}-{SUITS[s]}', {'A': (w * 1.0, h * .80), '2': (w * .84, h * .80), 'Q': (w * .86, h * .82)}.get(name, (w * .84, h * .80))); lay = Image.new('RGBA', (w, h)); lay.alpha_composite(panel)
        px = cx - who.width // 2 + int(w * {'Q': .06, 'A': .055, 'J': -.015, 'K': .035}.get(name, 0)); py = y1 - who.height + (int(h * .10) if name == 'A' else int(h * .02)); wide = Image.new('RGBA', (w * 2, h * 2)); wide.alpha_composite(who, (px + w // 2, py + h // 2)); who = wide.crop((w // 2, h // 2, w // 2 + w, h // 2 + h)); shade(lay, who, (0, 0), 16, 10, .55)
        i.paste(lay, (0, 0), mask); gold_line(i, pts, 7)
        mini = art(chat, (w * .15, w * .15)); disc = Image.new('RGBA', (int(w * .21),) * 2); d = ImageDraw.Draw(disc); q = disc.width; d.ellipse((2, 2, q - 3, q - 3), fill=(255, 246, 224, 255), outline=(214, 150, 50, 255), width=6); disc.alpha_composite(mini, ((q - mini.width) // 2, (q - mini.height) // 2)); shade(i, disc, (x1 - q + 8, y0 - 6), 7, 6, .45)
    dark = tuple(int(c * .55) for c in rgb(INK[s])); hexa = '#%02x%02x%02x' % dark; g = glyph(name, int(w * (.43 if name != '10' else .37)), INK[s], hexa, None, -int(w * .035) if name == '10' else 0); lim = int(w * .345)
    if g.width - 28 > lim: g = g.resize((lim + 28, int(g.height * (lim + 28) / g.width)), Image.LANCZOS)
    i.alpha_composite(g, (max(0, int(w * .195) - g.width // 2), int(h * .035))); p = art(chat, (w * .235, w * .235)); shade(i, p, (int(w * .195) - p.width // 2, int(h * .30)), 4, 4, .35)
    tail = art(chat, (w * .12, w * .12)).rotate(180); fade = tail.copy(); fade.putalpha(fade.getchannel('A').point(lambda v: int(v * .55))); d = ImageDraw.Draw(i)
    for k in range(3): y = int(h * (.62 + k * .125)); i.alpha_composite(fade, (int(w * .195) - fade.width // 2, y))
    return edge(i, '#c98e3c')
def edge(i, c):
    d = ImageDraw.Draw(i); d.rounded_rectangle((3, 3, w - 4, h - 4), int(w * .11), outline=rgb(c) + (255,), width=5); d.rounded_rectangle((9, 9, w - 10, h - 10), int(w * .10), outline=(255, 255, 255, 120), width=3); return i.resize((W, H), Image.LANCZOS)

LC = [('#ff7fae', '#b3164f', '#ffd3e2'), ('#ffd65c', '#d97a06', '#fff3c4'), ('#2fc088', '#045a3b', '#c9ffe4'), ('#5b93ff', '#122e86', '#d5e4ff'), ('#8a1c2a', '#220308', '#ffd98a')]
def lacuoi(c, v):
    a, b, pale = LC[c]; i = ramp((w, h), a, b, 75); mark = art(f'hoa-{c}', (w * .2, w * .2)) if c < 4 else None; d = ImageDraw.Draw(i)
    if mark: # hoa in chìm trên giấy bao
        ghost = Image.new('RGBA', mark.size, rgb(pale) + (0,)); ghost.putalpha(mark.getchannel('A').point(lambda x: int(x * .15)))
        for y in range(8):
            for x in range(5): i.alpha_composite(ghost, (int((x + (y % 2) * .5) * w * .25 - w * .1) + int(w * .1), int(y * h * .135))) if (x + (y % 2) * .5) * w * .25 < w - ghost.width else None
    else: i.alpha_composite(rays((w, h), '#ffd98a', w // 2, int(h * .57), 36, 26))
    flap = Image.new('L', (w, h)); ImageDraw.Draw(flap).ellipse((-w * .22, -h * .42, w * 1.22, h * .43), fill=255); lay = ramp((w, h), a, b, 100); light = Image.new('RGBA', (w, h), rgb(pale) + (46,)); lay.alpha_composite(light); s = Image.new('RGBA', (w, h)); s.putalpha(ImageChops.offset(flap, 0, 14).filter(ImageFilter.GaussianBlur(12)).point(lambda x: int(x * .5))); i.alpha_composite(s); i.paste(lay, (0, 0), flap)
    arc = [(w / 2 + w * .72 * math.cos(math.radians(t)), h * .005 + h * .425 * math.sin(math.radians(t))) for t in range(0, 181, 3)]; d = ImageDraw.Draw(i); d.line(arc, fill=(122, 66, 10, 255), width=13, joint='curve'); d.line(arc, fill=(245, 190, 92, 255), width=8, joint='curve'); d.line([(x, y - 2) for x, y in arc], fill=(255, 238, 188, 255), width=3, joint='curve')
    cx, cy, r = w // 2, int(h * .575), int(w * .335); s = Image.new('RGBA', (w, h)); ImageDraw.Draw(s).ellipse((cx - r - 8, cy - r + 10, cx + r + 8, cy + r + 26), fill=(20, 0, 5, 150)); i.alpha_composite(s.filter(ImageFilter.GaussianBlur(12)))
    ring = ramp((w, h), '#fff0bd', '#b8700f', 60); m = Image.new('L', (w, h)); ImageDraw.Draw(m).ellipse((cx - r - 12, cy - r - 12, cx + r + 12, cy + r + 12), fill=255); i.paste(ring, (0, 0), m); m = Image.new('L', (w, h)); ImageDraw.Draw(m).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); disc = ramp((w, h), '#ffffff', '#fbe3bd', 90); disc.alpha_composite(rays((w, h), b, cx, cy, 24, 16)); i.paste(disc, (0, 0), m)
    deep = '#%02x%02x%02x' % tuple(int(q * .6) for q in rgb(b)); pics = {'ngu': ['dau-buon'], 'hai': ['n-chu-gat'], 'bon': ['n-ba-gat', 'n-bac-gat', 'n-co-gat', 'n-chu-gat']}
    if v.isdigit(): g = glyph(v, int(w * .62), b, deep, '#ffe3a0', depth=9); shade(i, g, (cx - g.width // 2, cy - g.height // 2), 7, 8, .35)
    elif v == 'quay':
        m = Image.new('L', (w, h)); q = ImageDraw.Draw(m); R1 = r * .62
        for t0 in (200, 20):
            q.arc((cx - R1, cy - R1, cx + R1, cy + R1), t0, t0 + 128, fill=255, width=int(w * .075)); t = math.radians(t0 + 128); x, y = cx + R1 * .95 * math.cos(t), cy + R1 * .95 * math.sin(t); n = (math.cos(t), math.sin(t)); f = (-n[1], n[0]); k = w * .11; q.polygon([(x + n[0] * k, y + n[1] * k), (x - n[0] * k, y - n[1] * k), (x + f[0] * k * 1.35, y + f[1] * k * 1.35)], fill=255)
        i.alpha_composite(emboss(m, b, deep, 8, '#ffe3a0'))
    elif v == 'gio':
        for k in range(4): f = art(f'hoa-{k}', (r * .82, r * .82)); shade(i, f, (int(cx + (k % 2 - .5) * r * .88 - f.width / 2), int(cy + (k // 2 - .5) * r * .88 - f.height / 2)), 6, 6, .35)
    else:
        lay = Image.new('RGBA', (w, h)); names = pics[v]; many = len(names) > 1
        for k, n in enumerate(names):
            p = Image.open(f'{out}/{n}.webp').convert('RGBA'); p = p.crop(p.getbbox()); q = r * (1.12 if many else 1.62) / p.width; p = p.resize((int(p.width * q), int(p.height * q)), Image.LANCZOS); shade(lay, p, (int(cx - p.width / 2 + ((k % 2 - .5) * r * .86 if many else 0)), int(cy - p.height / 2 + ((k // 2) * r * .72 - r * .38 if many else r * .1))), 6, 4, .4)
        top = lay.copy(); keep = Image.new('L', (w, h)); ImageDraw.Draw(keep).ellipse((cx - r, cy - r, cx + r, cy + r), fill=255); ImageDraw.Draw(keep).rectangle((0, 0, w, cy), fill=255); top.putalpha(ImageChops.multiply(lay.getchannel('A'), keep)); i.alpha_composite(top)
    text = {'ngu': 'Zz', 'hai': '+2', 'bon': '+4', 'quay': '', 'gio': ''}.get(v, v)
    if text: g = glyph(text, int(w * .33), '#ffffff', pale, deep, 0, 7); g = g if g.width < w * .5 else g.resize((int(w * .5), int(g.height * w * .5 / g.width))); i.alpha_composite(g, (int(w * .045), int(h * .025)))
    elif v == 'quay':
        m = Image.new('L', (w, h)); q = ImageDraw.Draw(m); X, Y, k = w * .19, h * .115, w * .1; q.arc((X - k, Y - k, X + k, Y + k), 150, 60 + 360, fill=255, width=22); t = math.radians(60); x, y = X + k * .9 * math.cos(t), Y + k * .9 * math.sin(t); q.polygon([(x + 26, y + 8), (x - 14, y - 28), (x - 26, y + 26)], fill=255); i.alpha_composite(emboss(m, '#ffffff', pale, 6, deep))
    else:
        for k in range(4): f = art(f'hoa-{k}', (w * .13, w * .13)); shade(i, f, (int(w * (.06 + .14 * (k % 2))), int(h * (.035 + .095 * (k // 2)))), 3, 4, .4)
    if mark: k = art(f'hoa-{c}', (w * .27, w * .27)); shade(i, k, (w - k.width - int(w * .06), int(h * .04)), 5, 6, .45)
    title = {'ngu': 'NGỦ NƯỚNG', 'quay': 'QUAY XE', 'hai': 'KHÁCH TỚI', 'gio': 'ĐỔI GIÓ', 'bon': 'HỌ HÀNG'}.get(v)
    if title: vn = FONTS.setdefault('vn', font('phudu-vietnamese-900-normal', int(w * .118))); la = phudu(int(w * .118)); parts = [(ch, la if ch in 'ABCDEFGHIKLMNOPQRSTUVXYÀÁÂÊÌÍÒÓÔÙÚÝ ' else vn) for ch in title]; tot = sum(f.getlength(ch) for ch, f in parts); x = cx - tot / 2; d = ImageDraw.Draw(i); [d.text((cx - tot / 2 + sum(f2.getlength(c2) for c2, f2 in parts[:n]), h * .955), ch, fill=(255, 246, 220, 255), font=f, anchor='ls', stroke_width=5, stroke_fill=rgb(deep)) for n, (ch, f) in enumerate(parts)]
    return edge(i, '#ffdf9a')
def save(i, name, q=82): i.save(f'{out}/{name}.webp', quality=q, method=6, use_sharp_yuv=True); print(name, i.size, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB')

if 'la' in want:
    sheet = Image.new('RGB', (W * 13, H * 4))
    for r in range(13):
        for s in range(4): sheet.paste(tienlen(r, s).convert('RGB'), (r * W, s * H))
    save(sheet, 'bai-tl', 78); TL = sheet
    sheet = Image.new('RGB', (W * 14, H * 4))
    for c in range(4):
        for k, v in enumerate([str(x) for x in range(10)] + ['ngu', 'quay', 'hai']): sheet.paste(lacuoi(c, v).convert('RGB'), (k * W, c * H))
    sheet.paste(lacuoi(4, 'gio').convert('RGB'), (13 * W, 0)); sheet.paste(lacuoi(4, 'bon').convert('RGB'), (13 * W, H)); save(sheet, 'bai-lc', 76)
    back = Image.open(src + '/lung.png').convert('RGB').resize((W, H), Image.LANCZOS); save(back, 'bai-lung', 86)

    def quat(sheet, cells, name): # năm lá xoè cho trang chủ và sạp, khỏi tải cả bộ
        o = Image.new('RGBA', (900, 640))
        for k, (c, r) in enumerate(cells):
            la = sheet.crop((c * W, r * H, c * W + W, r * H + H)).resize((W * 3 // 2, H * 3 // 2), Image.LANCZOS).convert('RGBA'); m = Image.new('L', (la.width * 3, la.height * 3)); ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), int(m.width * .11), fill=255); la.putalpha(m.resize(la.size, Image.LANCZOS))
            lay = Image.new('RGBA', (900, 1300)); lay.alpha_composite(la, (450 - la.width // 2, 60)); lay = lay.rotate(-(k - 2) * 15, Image.BICUBIC, center=(450, 60 + la.height * 1.28)); lay = lay.crop((0, 0, 900, 640)); s = Image.new('RGBA', o.size); s.putalpha(ImageChops.offset(lay.getchannel('A'), -7, 9).filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .5))); o.alpha_composite(s); o.alpha_composite(lay)
        o = o.crop(o.getbbox()); o = o.resize((480, round(o.height * 480 / o.width)), Image.LANCZOS); save(o, name, 80)
    quat(TL, [(7, 0), (8, 2), (10, 3), (11, 1), (12, 3)], 'bai-quat-tl'); quat(sheet, [(7, 0), (5, 1), (13, 0), (10, 2), (13, 1)], 'bai-quat-lc')

# ---------- Mặt bàn: mỗi bàn một tấm lặp và một viền cắt chín ô ----------
def tint(c, n): return np.array(rgb(c), float) + n
def soi(W2, H2, colour, seed=3, reed=6, warp=26):
    """chiếu cói: sợi cói ngang vồng sáng tối, chỉ dọc thắt lại so le. colour(x, y) trả mảng màu theo từng sợi"""
    y, x = np.mgrid[0:H2, 0:W2].astype(float); row = (y // reed).astype(int); r = np.random.default_rng(seed); tone = r.normal(0, 7, H2 // reed + 2)[row]; long_ = np.asarray(Image.fromarray((r.random((H2 // reed + 1, W2 // 13 + 1)) * 255).astype('uint8')).resize((W2, H2), Image.NEAREST), float) / 255 - .5
    t = (y % reed + .5) / reed; base = colour(x // 4 * 4, row * reed) + tone[..., None] + long_[..., None] * 9
    round_ = np.sin(t * np.pi) ** .55; off = (row % 2) * warp / 2; u = np.abs(((x + off) % warp) - warp / 2); pinch = np.clip(1 - u / 3.2, 0, 1); swell = .5 + .5 * np.cos((((x + off) % warp) / warp - .5) * 2 * np.pi)
    light = (.52 + .5 * round_) * (1 - .36 * pinch) * (1.04 - .13 * swell); high = np.clip(1 - np.abs(t - .36) * 5, 0, 1) * (1 - pinch) * 18
    return Image.fromarray((base * light[..., None] + high[..., None]).clip(0, 255).astype('uint8'), 'RGB')
def pick(*pairs): # chồng màu theo mặt nạ
    base = pairs[0]
    for m, c in pairs[1:]: base = np.where(m[..., None], np.array(rgb(c), float), base)
    return base
def coi():
    straw = lambda x, y: np.broadcast_to(np.array(rgb('#e6c17a'), float), x.shape + (3,))
    save(soi(312, 312, straw), 'ban-coi', 74); N, B = 480, 84
    def vien(x, y):
        dx, dy = np.minimum(x, N - 4 - x), np.minimum(y, N - 6 - y); d = np.minimum(dx, dy); along = np.where(dx < dy, y, x); c = np.broadcast_to(np.array(rgb('#e6c17a'), float), x.shape + (3,)); a = np.abs((along % 48) - 24) ; e = np.abs(d - 40)
        return pick(c, (d < 72, '#0f7a4e'), (d < 66, '#f3dba0'), (d < 60, '#c2121f'), ((d < 60) & (d >= 20) & (a / 1.0 + e < 20), '#f6cf62'), ((a + e < 13) & (d < 60) & (d >= 20), '#8d0a16'), ((a + e < 6) & (d < 60) & (d >= 20), '#fff0c4'), ((np.abs(a - 24) + e < 9) & (d < 60) & (d >= 20), '#1b8f5d'), (d < 20, '#f3dba0'), (d < 14, '#0f7a4e'), (d < 6, '#8d0a16'))
    i = soi(N, N, vien, 5).convert('RGBA'); d = ImageDraw.Draw(i); hole = Image.new('L', (N, N), 255); ImageDraw.Draw(hole).rectangle((B, B, N - B - 1, N - B - 1), fill=0); i.putalpha(hole); save(i, 'ban-coi-vien', 80)
    # hoa chiếu ở giữa, nhuộm đỏ xanh theo từng sợi
    M = 432; yy, xx = np.mgrid[0:M, 0:M].astype(float); gx, gy = xx // 4 * 4 - M / 2, yy // 6 * 6 - M / 2; r = np.hypot(gx, gy); t = np.arctan2(gy, gx); petal = lambda n, R0, A, ph=0: r < R0 + A * np.cos(n * (t + ph)); red, green = '#c2121f', '#0f7a4e'; a = np.zeros((M, M), bool); c = np.zeros((M, M, 3))
    for m, col in ((petal(12, 196, 14), green), (petal(12, 184, 14), None), (petal(8, 142, 40), red), (petal(8, 122, 34), None), (petal(8, 104, 26, np.pi / 8), green), (petal(8, 86, 22, np.pi / 8), None), (petal(5, 58, 22, np.pi / 2), red), (r < 26, '#f6cf62'), (r < 12, red)):
        a = np.where(m, col is not None, a); c = np.where(m[..., None], np.array(rgb(col or '#000000'), float), c)
    i = soi(M, M, lambda x, y: c, 9).convert('RGBA'); i.putalpha(Image.fromarray((a * 205).astype('uint8')).filter(ImageFilter.GaussianBlur(.6))); save(i, 'ban-coi-hoa', 72)
def octave(W2, H2, cells, seed): # nhiễu lặp khít hai chiều
    z = np.zeros((H2, W2)); r = np.random.default_rng(seed)
    for (cx, cy), k in cells:
        g = r.random((cy, cx)); g = np.pad(g, 3, mode='wrap'); sx, sy = W2 / cx, H2 / cy; im = Image.fromarray((g * 255).astype('uint8')).resize((round(sx * (cx + 6)), round(sy * (cy + 6))), Image.BICUBIC); q = np.asarray(im, float)[round(3 * sy):round(3 * sy) + H2, round(3 * sx):round(3 * sx) + W2] / 255 - .5; z += q * k
    return z
def nacre(mask, depth=3): # khảm xà cừ: óng xanh, hồng, vàng theo chỗ
    Wm, Hm = mask.size; n = octave(Wm, Hm, [((9, 9), 1), ((22, 22), .6), ((60, 60), .4)], 8); hue = n * 5 + np.linspace(0, 3, Wm)[None]; c = np.stack([225 + 30 * np.sin(hue), 232 + 22 * np.sin(hue + 2.1), 226 + 29 * np.sin(hue + 4.2)], -1) + octave(Wm, Hm, [((90, 90), 40)], 3)[..., None]
    m = np.asarray(mask.filter(ImageFilter.GaussianBlur(depth)), float) / 255; gy, gx = np.gradient(m); L = np.clip((gx + gy) * 4, -1, 1)[..., None]; c = np.where(L > 0, c * (1 - L * .45), c); i = Image.fromarray(c.clip(0, 255).astype('uint8'), 'RGB').convert('RGBA'); i.putalpha(mask); return i
def go_(Wm, Hm, seed=4, a='#6b2716', b='#230805'):
    z = octave(Wm, Hm, [((5, 2), 1.2), ((14, 3), .35)], seed); y = np.linspace(0, 1, Hm, endpoint=False)[:, None]; g = .5 + .5 * np.sin((y * 14 + z * 2.6) * 2 * np.pi); fine = octave(Wm, Hm, [((9, 170), .5), ((30, 300), .35)], seed + 1); t = (g * .55 + .28 + fine * .8).clip(0, 1)[..., None]
    return Image.fromarray((np.array(rgb(a)) * t + np.array(rgb(b)) * (1 - t)).clip(0, 255).astype('uint8'), 'RGB').convert('RGBA')
def flower_mask(d, x, y, r, n=5, rot=0):
    for k in range(n): a = rot + 2 * math.pi * k / n; d.ellipse((x + r * .58 * math.cos(a) - r * .4, y + r * .58 * math.sin(a) - r * .4, x + r * .58 * math.cos(a) + r * .4, y + r * .58 * math.sin(a) + r * .4), fill=255)
    d.ellipse((x - r * .2, y - r * .2, x + r * .2, y + r * .2), fill=0)
def leaf_mask(d, x, y, r, a): p = [(x + r * t * math.cos(a) - s * r * .3 * math.sin(math.pi * t) * math.sin(a), y + r * t * math.sin(a) + s * r * .3 * math.sin(math.pi * t) * math.cos(a)) for s, ts in ((1, range(0, 11)), (-1, range(10, -1, -1))) for t in (k / 10 for k in ts)]; d.polygon(p, fill=255)
def gu():
    save(go_(640, 480).convert('RGB'), 'ban-gu', 72); N, B, X = 480, 84, 2; i = go_(N * X, N * X, 14, '#541c10', '#1a0503'); m = Image.new('L', i.size); d = ImageDraw.Draw(m); n = N * X
    for q, t in ((8, 5), (150, 5)): d.rectangle((q, q, n - q - 1, n - q - 1), outline=255, width=t)
    for side in range(4): # dây hoa mai leo quanh viền, lặp mỗi 104 điểm
        lay = Image.new('L', i.size); e = ImageDraw.Draw(lay); P = 104
        for k in range(6):
            x0 = 168 + k * P; e.line([(x0 + t, 80 + 26 * math.sin(2 * math.pi * t / P)) for t in range(0, P + 2, 2)], fill=255, width=6, joint='curve'); flower_mask(e, x0 + P * .25, 58, 25, 5, -math.pi / 2); flower_mask(e, x0 + P * .75, 102, 19, 5, math.pi / 2)
            for t, a in ((.42, 1.0), (.55, -1.0), (.95, -.6), (.06, 2.5)): leaf_mask(e, x0 + t * P, 80 + 26 * math.sin(2 * math.pi * t), 30, a)
        m = ImageChops.lighter(m, lay.rotate(90 * side))
    e = ImageDraw.Draw(m)
    for x in (80, n - 81):
        for y in (80, n - 81): flower_mask(e, x, y, 50, 6); [leaf_mask(e, x + 44 * math.cos(q), y + 44 * math.sin(q), 26, q) for q in (math.pi / 6 + k * math.pi / 3 for k in range(6))]
    i.alpha_composite(nacre(m)); hole = Image.new('L', i.size, 255); ImageDraw.Draw(hole).rectangle((B * X, B * X, n - B * X - 1, n - B * X - 1), fill=0); i.putalpha(hole); save(i.resize((N, N), Image.LANCZOS), 'ban-gu-vien', 80)
    M = 860; m = Image.new('L', (M, M)); d = ImageDraw.Draw(m); c = M / 2
    for r, t in ((420, 6), (396, 3), (238, 5)): d.ellipse((c - r, c - r, c + r, c + r), outline=255, width=t)
    for k in range(12): a = 2 * math.pi * k / 12; x, y = c + 318 * math.cos(a), c + 318 * math.sin(a); flower_mask(d, x, y, 54 if k % 2 else 40, 5, a); [leaf_mask(d, x + 40 * math.cos(a + q), y + 40 * math.sin(a + q), 46, a + q * 1.1) for q in (1.5, -1.5)]
    flower_mask(d, c, c, 120, 8); [leaf_mask(d, c + 128 * math.cos(q), c + 128 * math.sin(q), 88, q) for q in (math.pi / 8 + k * math.pi / 4 for k in range(8))]
    i = nacre(m, 4); i.putalpha(i.getchannel('A').point(lambda v: int(v * .8))); save(i.resize((430, 430), Image.LANCZOS), 'ban-gu-hoa', 76)
def gach():
    T, X = 104, 4; n = T * X; cols = ['#f3e4c1', '#1f6d63', '#c9562c', '#e3a83a', '#12403c']
    def tile(border):
        i = Image.new('RGB', (n, n), rgb(cols[1] if border else cols[0])); d = ImageDraw.Draw(i); c = n / 2; q = lambda pts, col: d.polygon(pts, fill=rgb(cols[col])); star = lambda R0, k, m, ro=0: [(c + (R0 if j % 2 == 0 else R0 * k) * math.cos(ro + math.pi * j / m), c + (R0 if j % 2 == 0 else R0 * k) * math.sin(ro + math.pi * j / m)) for j in range(2 * m)]
        for x in (0, n):
            for y in (0, n): d.ellipse((x - n * .36, y - n * .36, x + n * .36, y + n * .36), fill=rgb(cols[3 if border else 1])); d.ellipse((x - n * .27, y - n * .27, x + n * .27, y + n * .27), fill=rgb(cols[0])); d.ellipse((x - n * .17, y - n * .17, x + n * .17, y + n * .17), fill=rgb(cols[2]))
        q(star(n * .46, .40, 8), 4 if not border else 0); q(star(n * .38, .46, 8), 3 if not border else 2); d.ellipse((c - n * .17, c - n * .17, c + n * .17, c + n * .17), fill=rgb(cols[0])); q(star(n * .15, .45, 8, .2), 2 if not border else 1); d.ellipse((c - n * .04, c - n * .04, c + n * .04, c + n * .04), fill=rgb(cols[4])); return i.resize((T, T), Image.LANCZOS)
    def lay(cx, cy, pickt, seed):
        i = Image.new('RGB', (cx * T, cy * T)); r = np.random.default_rng(seed)
        for y in range(cy):
            for x in range(cx): t = np.asarray(tile(pickt(x, y)), float); t = t * (.93 + r.random() * .1); t[:2] *= .55; t[:, :2] *= .55; t[2:4] *= 1.08; t[:, 2:4] *= 1.08; t[-3:] *= .85; t[:, -3:] *= .85; i.paste(Image.fromarray(t.clip(0, 255).astype('uint8')), (x * T, y * T))
        a = np.asarray(i, float) + octave(cx * T, cy * T, [((6, 6), 26), ((40, 40), 16), ((150, 150), 14)], seed)[..., None]; return Image.fromarray(a.clip(0, 255).astype('uint8'), 'RGB')
    save(lay(3, 3, lambda x, y: False, 2), 'ban-gach', 72); i = lay(5, 5, lambda x, y: True, 6).convert('RGBA'); hole = Image.new('L', i.size, 255); ImageDraw.Draw(hole).rectangle((T, T, 4 * T - 1, 4 * T - 1), fill=0); i.putalpha(hole); save(i, 'ban-gach-vien', 76)
if 'ban' in want: coi(); gu(); gach()
