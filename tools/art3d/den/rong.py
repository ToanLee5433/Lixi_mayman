# Rồng chạm kiểu thời Lê cho bản vẽ độ cao: khối nổi tròn lưng theo khoảng cách tới mép, thân vảy, vây lửa,
# đầu nhìn nghiêng có mắt lồi, mũi cuốn, hàm há, răng, râu, sừng nhánh, bờm đao mác bay về sau.
import math
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from hoa_van import _muot

PI = math.pi


def dap(v, mat, cao=225, tron=9.0, vien=4):
    """Đắp một mảng (ảnh 0/255 cùng cỡ) thành khối bo tròn, quanh nó khoét một rãnh cho tách lớp."""
    m = np.asarray(mat) > 127
    if not m.any():
        return
    ys, xs = np.nonzero(m)
    y0, y1 = max(0, ys.min() - vien - 1), min(v.h, ys.max() + vien + 2)
    x0, x1 = max(0, xs.min() - vien - 1), min(v.w, xs.max() + vien + 2)
    mm = m[y0:y1, x0:x1]
    a = np.array(v.im)
    o = a[y0:y1, x0:x1].astype(float)
    quanh = ndimage.binary_dilation(mm, iterations=vien) & ~mm
    o[quanh] *= .55
    d = ndimage.distance_transform_edt(mm)
    o[mm] = cao * (.58 + .42 * np.sqrt(np.clip(d / tron, 0, 1)))[mm]
    a[y0:y1, x0:x1] = o.astype(np.uint8)
    v.im = Image.fromarray(a)
    v.d = ImageDraw.Draw(v.im)


def _mat(v):
    im = Image.new('L', (v.w, v.h), 0)
    return im, ImageDraw.Draw(im)


def dai(v, ds, r0, r1, cao=220, muot=True):
    """Dải thuôn (râu, sừng, bờm) đắp nổi."""
    P = _muot(ds, 8) if muot else ds
    im, d = _mat(v)
    n = len(P)
    for i, (x, y) in enumerate(P):
        r = max(1.2, r0 + (r1 - r0) * i / max(1, n - 1))
        d.ellipse((x - r, y - r, x + r, y + r), fill=255)
    dap(v, im, cao, max(2.0, r0 * .8), 3)


def dau(v, x, y, r, dx, dy):
    """Đầu rồng tại (x, y), nhìn về hướng (dx, dy); sừng và bờm luôn ở phía trên."""
    lat = 1 if dx >= 0 else -1
    px, py = -dy * lat, dx * lat
    T = lambda a, b: (x + r * (a * dx + b * px), y + r * (a * dy + b * py))
    L = lambda ds: [T(a, b) for a, b in ds]
    # bờm đao mác bay về sau
    for k, (b0, b1, ln) in enumerate(((-.6, -1.15, 2.3), (-.3, -.55, 2.7), (0, 0, 2.2), (.25, .45, 2.5), (.45, .95, 1.9))):
        dai(v, L([(-.5, b0), (-1.1, b0 + (b1 - b0) * .25 - .18), (-1.7, b0 + (b1 - b0) * .6 + .14), (-.5 - ln, b1)]), r * .17, r * .02, 200 + 6 * (k % 2))
    # sừng nhánh
    dai(v, L([(-.15, -.7), (-.55, -1.25), (-1.2, -1.45), (-1.9, -1.3)]), r * .15, r * .04, 232)
    dai(v, L([(-.65, -1.3), (-.6, -1.75), (-.95, -2.05)]), r * .1, r * .03, 228)
    # sọ và mõm trên
    im, d = _mat(v)
    d.polygon(L([(-.9, -.5), (-.3, -.82), (.3, -.75), (.65, -.48), (1.05, -.52), (1.4, -.82), (1.72, -.66), (1.72, -.3), (1.42, -.04), (.8, .0), (.2, .08), (-.3, .3), (-.9, .36)]), fill=255)
    dap(v, im, 222, r * .34)
    # hàm dưới
    im, d = _mat(v)
    d.polygon(L([(-.65, .26), (0, .3), (.6, .42), (1.15, .6), (1.42, .6), (1.36, .86), (.9, .9), (.2, .78), (-.7, .62)]), fill=255)
    dap(v, im, 205, r * .22)
    dai(v, L([(0, .2), (.65, .26), (1.2, .38), (1.6, .14), (1.5, .0)]), r * .1, r * .04, 190)   # lưỡi
    for a in (.45, .72, .99, 1.26):                                                              # răng
        for b0, b1 in ((.02, .24), (.5 + (a - .45) * .12, .3 + (a - .45) * .12)):
            im, d = _mat(v)
            d.polygon(L([(a - .09, b0), (a + .09, b0), (a + .02, b1)]), fill=255)
            dap(v, im, 238, r * .06, 2)
    # mắt lồi, mày, mũi cuốn, má
    for rr, cao, vien in ((.27, 250, 5),):
        im, d = _mat(v)
        cx, cy = T(.24, -.4)
        d.ellipse((cx - rr * r, cy - rr * r, cx + rr * r, cy + rr * r), fill=255)
        dap(v, im, cao, r * .18, vien)
    cx, cy = T(.29, -.39)
    v.d.ellipse((cx - r * .09, cy - r * .09, cx + r * .09, cy + r * .09), fill=70)
    dai(v, L([(-.15, -.62), (.15, -.86), (.52, -.78), (.62, -.56)]), r * .11, r * .06, 245)
    dai(v, L([(1.25, -.52), (1.5, -.72), (1.72, -.56), (1.6, -.36), (1.46, -.44), (1.53, -.52)]), r * .1, r * .05, 240)
    dai(v, L([(-.05, -.18), (-.3, .02), (-.12, .18), (.05, .04)]), r * .1, r * .04, 235)
    # râu mép dài và chòm râu cằm
    dai(v, L([(1.6, -.3), (2.1, -.55), (2.25, -1.1), (1.9, -1.45), (1.55, -1.2), (1.75, -1.0)]), r * .075, r * .02, 228)
    for k in range(3):
        dai(v, L([(.6 - k * .42, .8), (.4 - k * .45, 1.15 + k * .03), (-.1 - k * .45, 1.18), (-.35 - k * .48, 1.42)]), r * .11, r * .02, 196)


def chan(v, x, y, goc, dai_):
    ux, uy = math.cos(goc), math.sin(goc)
    gx, gy = x + ux * dai_ * .55 - uy * dai_ * .22, y + uy * dai_ * .55 + ux * dai_ * .22
    ex, ey = x + ux * dai_, y + uy * dai_
    dai(v, [(x, y), (gx, gy), (ex, ey)], dai_ * .17, dai_ * .09, 214)
    for k in (-1.25, -.45, .35, 1.15):
        a = goc + k * .75
        dai(v, [(ex, ey), (ex + math.cos(a) * dai_ * .34, ey + math.sin(a) * dai_ * .34), (ex + math.cos(a + .55) * dai_ * .5, ey + math.sin(a + .55) * dai_ * .5)], dai_ * .07, 1.0, 238)
    dai(v, [(gx, gy), (gx - ux * dai_ * .25 - uy * dai_ * .3, gy - uy * dai_ * .25 + ux * dai_ * .3)], dai_ * .07, 1.0, 190)


def rong(v, ds, r, dau_r=None, chan_o=(.16, .52)):
    """Rồng uốn theo ds (điểm đầu là gáy, điểm cuối là đuôi), nửa bề ngang thân r."""
    P = np.array(_muot(ds, 14), float)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    tong = s[-1]
    q = np.arange(0, tong, 2.0)
    P = np.stack([np.interp(q, s, P[:, 0]), np.interp(q, s, P[:, 1])], 1)
    n = len(P)
    W = r * (1 - .68 * (np.arange(n) / n) ** 1.6)
    D = np.gradient(P, axis=0)
    D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9
    N = np.stack([-D[:, 1], D[:, 0]], 1)
    N[N[:, 1] > 0] *= -1                                          # N hướng lên: phía sống lưng

    def o(i):
        return int(min(n - 1, max(0, i)))

    # vây lưng hình đao
    i = int(r * .5)
    while i < n * .9:
        w = W[i]
        goc = P[i] + N[i] * w * .8
        im, d = _mat(v)
        d.polygon([tuple(goc - D[i] * w * .36), tuple(goc + N[i] * w * .85 + D[i] * w * .55), tuple(goc + D[i] * w * .34)], fill=255)
        dap(v, im, 196, w * .16, 2)
        i += max(3, int(w * .34))
    im, d = _mat(v)
    for (x, y), w in zip(P, W):
        d.ellipse((x - w, y - w, x + w, y + w), fill=255)
    dap(v, im, 222, r * .75, 5)
    # vảy: ba hàng cung úp, so le
    i, hang = int(r * .7), 0
    while i < n - 4:
        w = W[i]
        a = math.degrees(math.atan2(D[i][1], D[i][0]))
        for k in ((-.5, .02, .52) if hang % 2 else (-.24, .28, .7)):
            c = P[i] + N[i] * w * (k - .12)
            rr = w * .27
            v.d.arc((c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr), a - 100, a + 100, fill=120, width=max(2, int(w * .11)))
            v.d.arc((c[0] - rr * .62, c[1] - rr * .62, c[0] + rr * .62, c[1] + rr * .62), a - 90, a + 90, fill=244, width=max(1, int(w * .07)))
        i += max(3, int(w * .2))
        hang += 1
    # bụng ngấn ngang
    for i in range(int(r * .6), n - 3, max(3, int(r * .11))):
        w = W[i]
        a_, b_ = P[i] - N[i] * w * .58, P[i] - N[i] * w * .98
        v.d.line([tuple(a_), tuple(b_)], fill=135, width=max(1, int(w * .07)))
    v.d.line([tuple(p) for p in (P - N * (W * .55)[:, None])[int(r * .6):-3]], fill=140, width=max(1, int(r * .08)))
    for i_, f in enumerate(chan_o):
        i = o(f * n)
        goc = math.atan2(-N[i][1], -N[i][0]) + (.5 if i_ % 2 else -.5)
        chan(v, *(P[i] - N[i] * W[i] * .6), goc, r * 2.1)
    for k, lech in enumerate((-.7, 0, .7)):                      # đuôi lửa
        a = math.atan2(D[-1][1], D[-1][0]) + lech
        ra = np.array((math.cos(a), math.sin(a)))
        dai(v, [tuple(P[-1] - D[-1] * 4), tuple(P[-1] + ra * r * .9), tuple(P[-1] + ra * r * 1.7 + N[-1] * r * .4 * (1 - k))], r * .22, 1.0, 210)
    dx, dy = P[0] - P[o(r * .8)]
    ln = math.hypot(dx, dy) or 1
    hr = dau_r or r * 1.6
    dau(v, P[0][0] + dx / ln * hr * .35, P[0][1] + dy / ln * hr * .35, hr, dx / ln, dy / ln)
