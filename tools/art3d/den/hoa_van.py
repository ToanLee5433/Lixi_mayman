# Bản vẽ độ cao cho các ván chạm: rồng, mây lửa, hoa lá, cánh sen. Trắng là nổi cao nhất.
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

PI = math.pi


class Ve:
    def __init__(self, w, h, nen=0):
        self.w, self.h = w, h
        self.im = Image.new('L', (w, h), nen)
        self.d = ImageDraw.Draw(self.im)

    def net(self, ds, r0, r1=None, cao=200, loi=True):
        """Nét tròn lưng đổi bề rộng: sống giữa cao, hai mép thấp."""
        r1 = r0 if r1 is None else r1
        P = _muot(ds, 10)
        n = len(P)
        for lop, (ti, sang) in enumerate(((1.0, .55), (.72, .8), (.4, 1.0)) if loi else ((1.0, 1.0),)):
            for i, (x, y) in enumerate(P):
                r = (r0 + (r1 - r0) * i / max(1, n - 1)) * ti
                self.d.ellipse((x - r, y - r, x + r, y + r), fill=int(cao * sang))

    def tron(self, x, y, r, cao=220):
        for ti, sang in ((1.0, .6), (.75, .82), (.45, 1.0)):
            q = r * ti
            self.d.ellipse((x - q, y - q, x + q, y + q), fill=int(cao * sang))

    def xoan(self, x, y, r, chieu=1, goc=0.0, cao=190, day=.2, vong=1.6):
        ds = []
        for i in range(40):
            t = i / 39
            a = goc + chieu * t * vong * 2 * PI
            q = r * (1 - t * .8)
            ds.append((x + math.cos(a) * q, y + math.sin(a) * q))
        self.net(ds, r * day, r * day * .45, cao)

    def lua(self, x, y, goc, dai, cao=200, cong=.35):
        """Một ngọn lửa/đao mác cong."""
        ux, uy = math.cos(goc), math.sin(goc)
        px, py = -uy, ux
        ds = [(x + ux * dai * t + px * dai * cong * math.sin(t * PI), y + uy * dai * t + py * dai * cong * math.sin(t * PI)) for t in np.linspace(0, 1, 8)]
        self.net(ds, dai * .12, 1.0, cao)

    def hoa(self, x, y, r, canh=6, cao=235):
        for i in range(canh):
            a = i / canh * 2 * PI
            self.net([(x, y), (x + math.cos(a) * r * .65, y + math.sin(a) * r * .65), (x + math.cos(a) * r, y + math.sin(a) * r)], r * .34, r * .16, cao * .88)
        self.tron(x, y, r * .3, cao)

    def la(self, x, y, goc, dai, cao=170):
        ux, uy = math.cos(goc), math.sin(goc)
        ds = [(x, y), (x + ux * dai * .5 - uy * dai * .12, y + uy * dai * .5 + ux * dai * .12), (x + ux * dai, y + uy * dai)]
        self.net(ds, dai * .2, 1.0, cao)

    def mang(self):
        a = ndimage.gaussian_filter(np.asarray(self.im, float) / 255, 1.1)
        return a


def _muot(ds, n):
    P = [ds[0]] + list(ds) + [ds[-1]]
    ra = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = (np.array(P[j], float) for j in (i - 1, i, i + 1, i + 2))
        dai = int(np.linalg.norm(p2 - p1) / 2) + 2
        for s in range(dai):
            t = s / dai
            ra.append(tuple(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)))
    ra.append(tuple(ds[-1]))
    return ra


def dau_rong(v, x, y, r, chieu=1):
    """Đầu rồng nhìn nghiêng: sừng, bờm lửa, mắt lồi, mõm há ngậm ngọc, râu."""
    s = chieu
    v.net([(x - s * r * .6, y), (x, y - r * .25), (x + s * r * .7, y - r * .1), (x + s * r * 1.05, y - r * .3)], r * .42, r * .2, 225)
    v.net([(x - s * r * .3, y + r * .35), (x + s * r * .4, y + r * .5), (x + s * r * .95, y + r * .38)], r * .22, r * .12, 205)
    v.tron(x + s * r * .12, y - r * .42, r * .2, 255)
    v.tron(x + s * r * 1.05, y - r * .35, r * .16, 235)
    for k in range(5):
        v.lua(x - s * r * .45, y - r * .25 + k * r * .18, PI / 2 - s * (PI / 2) + s * (-.55 + k * .28) if s > 0 else PI - (-.55 + k * .28), r * (1.25 - k * .06), 195, .25 * s)
    for sx, sy in ((-.1, -.6), (.2, -.62)):
        v.net([(x + s * r * sx, y + r * sy), (x + s * r * (sx - .35), y + r * (sy - .55)), (x + s * r * (sx - .8), y + r * (sy - .6))], r * .1, 2, 240)
    v.net([(x + s * r * 1.0, y - r * .1), (x + s * r * 1.45, y - r * .55), (x + s * r * 1.15, y - r * .9), (x + s * r * .95, y - r * .7)], r * .07, 2, 230)
    v.net([(x + s * r * .8, y + r * .5), (x + s * r * 1.1, y + r * .95), (x + s * r * .65, y + r * 1.05)], r * .06, 2, 215)


def than_rong(v, ds, r):
    """Thân uốn khúc có vảy và kỳ lưng."""
    v.net(ds, r, r * .45, 190)
    P = _muot(ds, 10)
    for i in range(6, len(P) - 4, max(4, int(r * .55))):
        x, y = P[i]
        dx, dy = P[i + 3][0] - P[i - 3][0], P[i + 3][1] - P[i - 3][1]
        l = math.hypot(dx, dy) or 1
        dx, dy = dx / l, dy / l
        rr = r * (1 - .55 * i / len(P))
        for k in (-.45, .1, .6):
            cx, cy = x - dy * rr * k, y + dx * rr * k
            a = math.atan2(dy, dx)
            v.d.arc((cx - rr * .36, cy - rr * .36, cx + rr * .36, cy + rr * .36), math.degrees(a) - 95, math.degrees(a) + 95, fill=245, width=max(2, int(r * .1)))
        v.lua(x + dy * rr * .85, y - dx * rr * .85, math.atan2(-dx, dy) - .5, rr * .8, 180, .2)


def chan_rong(v, x, y, goc, dai):
    v.net([(x, y), (x + math.cos(goc) * dai * .6, y + math.sin(goc) * dai * .6 + dai * .18), (x + math.cos(goc) * dai, y + math.sin(goc) * dai)], dai * .17, dai * .11, 210)
    ex, ey = x + math.cos(goc) * dai, y + math.sin(goc) * dai
    for k in range(-2, 3):
        a = goc + k * .45
        v.net([(ex, ey), (ex + math.cos(a) * dai * .45, ey + math.sin(a) * dai * .45), (ex + math.cos(a + .5) * dai * .55, ey + math.sin(a + .5) * dai * .55)], dai * .055, 1.5, 230)


def may_nen(v, o, mat, ma, hat=7):
    """Rải mây xoắn và đao lửa kín nền theo lưới lệch."""
    rnd = np.random.RandomState(hat)
    x0, y0, x1, y1 = o
    b = mat
    j = 0
    y = y0 + b * .5
    while y < y1:
        x = x0 + b * (.5 + .5 * (j % 2))
        while x < x1:
            xx, yy = x + rnd.uniform(-.15, .15) * b, y + rnd.uniform(-.15, .15) * b
            v.xoan(xx, yy, b * .42, 1 if rnd.rand() > .5 else -1, rnd.uniform(0, 6), ma, .17, 1.35)
            v.lua(xx + b * .3, yy - b * .15, rnd.uniform(-PI, PI), b * .6, ma * .9)
            x += b
        y += b * .82
        j += 1


def rong_chau(w, h, hat=3, vien=True):
    """Hai rồng chầu ngọc giữa mây lửa (ván rộng)."""
    v = Ve(w, h, 30)
    may_nen(v, (0, 0, w, h), h * .24, 128, hat)
    m = w / 2
    for s in (-1, 1):
        X = lambda a: m + s * a * w / 2
        than = [(X(.97), h * .28), (X(.86), h * .14), (X(.74), h * .34), (X(.64), h * .68), (X(.52), h * .76), (X(.44), h * .5), (X(.34), h * .34), (X(.24), h * .46)]
        than_rong(v, than, h * .1)
        for i, a in ((1, PI * .5), (3, PI * .6), (5, PI * .45)):
            chan_rong(v, than[i][0], than[i][1], a if s < 0 else PI - a, h * .2)
        dau_rong(v, X(.22), h * .44, h * .15, -s)
    v.tron(m, h * .46, h * .1, 255)
    for i in range(9):
        a = -PI / 2 + (i - 4) * .36
        v.lua(m + math.cos(a) * h * .12, h * .46 + math.sin(a) * h * .12, a, h * .22, 225, .2)
    if vien:
        v.d.rectangle((0, 0, w - 1, h - 1), outline=215, width=max(3, h // 40))
    return v.mang()


def rong_don(w, h, chieu=1, hat=3, nen=30):
    """Một rồng trong ô đứng: đầu lớn ở trên, nhìn về phía giữa sập, thân cuộn chữ S xuống đáy."""
    v = Ve(w, h, nen)
    may_nen(v, (0, 0, w, h), w * .24, 84, hat)                  # mây nền để chìm, cho đầu và thân nổi rõ
    X = lambda a: a * w if chieu > 0 else (1 - a) * w
    than = [(X(.40), h * .31), (X(.20), h * .42), (X(.17), h * .60), (X(.38), h * .70), (X(.66), h * .62), (X(.84), h * .70), (X(.78), h * .87), (X(.52), h * .91), (X(.30), h * .80), (X(.12), h * .90)]
    than_rong(v, than, w * .095)
    for i, a in ((1, PI * .95), (4, -PI * .35), (6, PI * .15)):
        chan_rong(v, than[i][0], than[i][1], a if chieu > 0 else PI - a, w * .2)
    dau_rong(v, X(.52), h * .27, w * .25, chieu)
    v.tron(X(.87), h * .43, w * .07, 245)
    for i in range(5):
        a = -PI / 2 + (i - 2) * .55
        v.lua(X(.87) + math.cos(a) * w * .08, h * .43 + math.sin(a) * w * .08, a, w * .14, 200, .2)
    return v.mang()


def ho_phu(w, h, hat=5, nen=30):
    """Mặt rồng nhìn thẳng (hổ phù) ngậm vòng, hai chân trước giơ hai bên."""
    v = Ve(w, h, nen)
    may_nen(v, (0, 0, w, h), w * .24, 84, hat)
    m, y = w / 2, h * .46
    r = min(w, h) * .5
    for s in (-1, 1):
        X = lambda a: m + s * a * r
        for k, (a0, b0, g) in enumerate(((.62, -.30, -.75), (.72, -.08, -.35), (.74, .16, .02), (.66, .38, .40))):   # bờm lửa toả hai bên
            v.lua(X(a0), y + b0 * r, g if s > 0 else PI - g, r * .36, 190, .28 * s)
        v.net([(X(.20), y - .50 * r), (X(.42), y - .78 * r), (X(.40), y - 1.02 * r), (X(.62), y - .96 * r)], r * .075, 2, 235)       # sừng
        v.net([(X(.10), y - .30 * r), (X(.30), y - .46 * r), (X(.58), y - .36 * r)], r * .11, r * .06, 240)                           # mày
        v.xoan(X(.64), y - .40 * r, r * .10, s, 0, 230)
        v.tron(X(.29), y - .19 * r, r * .17, 225)                                                                                     # mắt lồi
        v.tron(X(.29), y - .18 * r, r * .07, 255)
        v.net([(X(.16), y + .12 * r), (X(.46), y + .10 * r), (X(.70), y - .06 * r), (X(.86), y + .02 * r)], r * .05, 2, 235)          # râu mép
        v.net([(X(.02), y + .30 * r), (X(.36), y + .26 * r), (X(.56), y + .40 * r), (X(.52), y + .22 * r)], r * .10, r * .05, 230)    # môi trên cuộn
        for a in (.10, .26, .41):                                                                                                     # răng
            v.net([(X(a), y + .33 * r), (X(a), y + .45 * r)], r * .055, 2, 250)
        v.net([(X(.34), y + .70 * r), (X(.18), y + .84 * r), (X(0), y + .86 * r)], r * .09, r * .09, 220)                             # hàm dưới
        chan_rong(v, X(.86), y + .86 * r, -PI / 2 + s * .18, r * .36)
    v.tron(m, y + .06 * r, r * .17, 235)                        # mũi
    for s in (-1, 1):
        v.tron(m + s * r * .11, y + .10 * r, r * .075, 250)
    for k in range(-2, 3):                                      # đao lửa trên trán
        v.lua(m + k * r * .07, y - .44 * r, -PI / 2 + k * .34, r * (.40 - abs(k) * .06), 225, .18 * (1 if k >= 0 else -1))
    v.d.ellipse((m - r * .24, y + .46 * r, m + r * .24, y + .80 * r), outline=245, width=max(4, int(r * .07)))                       # ngậm vòng
    return v.mang()


def day_hoa(w, h, hat=1, vien=True, nen=40):
    """Dây hoa lá uốn liên tục (diềm, dải chạm)."""
    v = Ve(w, h, nen)
    n = max(2, int(round(w / (h * 1.15))))
    b = w / n
    ds = []
    for i in range(n * 4 + 1):
        x = i * b / 4
        ds.append((x, h / 2 + math.sin(i * PI / 2) * h * .2))
    v.net(ds, h * .075, h * .075, 165)
    rnd = np.random.RandomState(hat)
    for i in range(n):
        x = (i + .5) * b
        tren = i % 2 == 0
        v.hoa(x, h * (.45 if tren else .55), h * .3, 7)
        for s in (-1, 1):
            v.xoan(x + s * b * .36, h * (.68 if tren else .32), h * .22, s, rnd.uniform(0, 6), 180)
            v.la(x + s * b * .18, h * (.2 if tren else .8), (PI if s < 0 else 0) + rnd.uniform(-.5, .5), h * .32)
            v.lua(x + s * b * .42, h * (.25 if tren else .75), rnd.uniform(-PI, PI), h * .26, 170)
    if vien:
        t = max(2, h // 18)
        v.d.rectangle((0, 0, w, t), fill=200); v.d.rectangle((0, h - t, w, h), fill=200)
    return v.mang()


def canh_sen(w, h, so=14):
    """Dải cánh sen chạm."""
    v = Ve(w, h, 25)
    b = w / so
    for i in range(so):
        x = (i + .5) * b
        vien = [(x - b * .44, h * .06), (x - b * .42, h * .55), (x, h * .95), (x + b * .42, h * .55), (x + b * .44, h * .06)]
        v.net(vien, h * .085, h * .085, 215)
        v.net([(x, h * .12), (x - b * .15, h * .42), (x, h * .68)], h * .09, h * .04, 160)
        v.net([(x, h * .12), (x + b * .15, h * .42), (x, h * .68)], h * .09, h * .04, 160)
        v.tron(x + b * .5, h * .72, h * .09, 170)
    v.d.rectangle((0, 0, w, max(2, h // 14)), fill=210)
    return v.mang()


def cua_vong(w=768, h=448, hat=5):
    """Cửa võng chạm lộng: rồng, phượng, hoa dây; khoảng trống giữa cong bên dưới để thấy ngai."""
    v = Ve(w, h, 0)
    may_nen(v, (0, 0, w, h * .4), h * .12, 150, hat)
    may_nen(v, (0, h * .3, w * .15, h), h * .11, 140, hat + 1)
    may_nen(v, (w * .85, h * .3, w, h), h * .11, 140, hat + 2)
    m = w / 2
    dau_rong(v, m - h * .03, h * .17, h * .11, 1)
    v.tron(m, h * .06, h * .06, 250)
    for s in (-1, 1):
        X = lambda a: m + s * a * w / 2
        than = [(X(.1), h * .24), (X(.26), h * .1), (X(.42), h * .27), (X(.58), h * .12), (X(.74), h * .24), (X(.9), h * .12), (X(.96), h * .34)]
        than_rong(v, than, h * .045)
        dau_rong(v, X(.6), h * .3, h * .07, -s)
        for i in range(9):
            y = h * (.36 + i * .072)
            v.hoa(X(.9 + .04 * (i % 2)), y, h * .036, 6)
            v.la(X(.9), y, (PI if s < 0 else 0) + (-.9 if i % 2 else .9), h * .08, 190)
    a = v.mang()
    # khoét lòng cửa: vòm nhiều nhịp
    yy, xx = np.mgrid[0:h, 0:w]
    t = np.abs(xx - m) / (w / 2)
    mep = h * (.36 + .2 * np.clip(t / .8, 0, 1) ** 3 - .045 * np.abs(np.sin(t * PI * 4.2)))
    a[(yy > mep) & (t < .8)] = 0
    vom = Ve(w, h, 0)
    ds = [(m + (i / 40 * 2 - 1) * w * .4, h * (.36 + .2 * abs(i / 20 - 1) ** 3 - .045 * abs(math.sin(abs(i / 20 - 1) * PI * 4.2 * .8)))) for i in range(41)]
    vom.net(ds, h * .022, h * .022, 235)
    for s in (-1, 1):
        vom.net([(m + s * w * .4, h * .56), (m + s * w * .405, h * .99)], h * .02, h * .02, 225)
    vom.d.rectangle((0, 0, w, h * .028), fill=215)
    return np.maximum(a, vom.mang())


def long_canh(w, h):
    """Lông cánh hạc: vảy lông chồng lớp và vân xoắn ở vai."""
    v = Ve(w, h, 60)
    for hang in range(4):
        for i in range(12):
            x = w * (.2 + i * .07) + hang * w * .02
            y = h * (.24 + hang * .19) + i * h * .012
            if x > w * .97:
                continue
            dai = w * (.12 if hang < 2 else .2)
            v.net([(x, y), (x + dai * .6, y + h * .035), (x + dai, y + h * .1)], h * .075, h * .015, 150 + hang * 22)
    v.xoan(w * .17, h * .42, h * .3, 1, 0, 245, .2, 1.7)
    v.xoan(w * .3, h * .7, h * .18, -1, 2, 230, .22, 1.4)
    v.xoan(w * .3, h * .2, h * .14, 1, 3, 225, .22, 1.3)
    for k in range(5):
        v.lua(w * .24, h * (.22 + k * .12), .15 + k * .09, w * .22, 210, -.12)
    # cắt theo dáng cánh: vai tròn, thuôn dần thành các đầu lông nhọn
    vien = Image.new('L', (w, h), 0)
    tren = [(w * x, h * y) for x, y in ((.02, .5), (.05, .22), (.16, .06), (.34, .04), (.55, .18), (.78, .34), (1.0, .56))]
    duoi = [(w * x, h * y) for x, y in ((.82, .62), (.97, .76), (.74, .76), (.86, .92), (.6, .84), (.66, .98), (.4, .94), (.2, .96), (.07, .8))]
    ImageDraw.Draw(vien).polygon(_muot(tren, 10) + duoi, fill=255)
    m = ndimage.gaussian_filter(np.asarray(vien, float) / 255, 1.5)
    return np.maximum(v.mang(), .3) * (m > .5)
