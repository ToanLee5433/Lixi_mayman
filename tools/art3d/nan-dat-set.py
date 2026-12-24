# Đắp nổi từng lớp phẳng thành hình đất sét bóng: python3 nan-dat-set.py <thư mục tạm> <art/3d>
import json, re, sys, os
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur
src, out = sys.argv[1:3]
MAU = {(43,23,19):(74,34,24),(42,20,16):(66,30,22),(196,39,31):(214,22,28),(240,180,41):(255,188,40),(47,122,77):(28,150,82),(31,90,76):(14,120,90),(230,122,34):(250,128,30),(138,75,34):(168,88,38),(239,143,138):(255,140,150),(29,79,145):(38,96,200),(255,211,176):(255,205,168),(63,111,150):(38,96,200),(18,112,74):(16,140,90),(140,74,156):(150,70,180),(212,32,28):(214,22,28)}
L = np.array([-.42,-.62,.66]); L = L/np.linalg.norm(L); V = np.array([0,0,1.]); Hh = (L+V)/np.linalg.norm(L+V)
R2 = np.array([.75,.35,.4]); R2 = R2/np.linalg.norm(R2)
for name, colors in json.load(open(src+'/lop.json')).items():
    acc = None
    for i, color in enumerate(colors):
        a = np.asarray(Image.open(f'{src}/{name}.{i}.png'))[...,3].astype(np.float32)/255
        if acc is None: acc = np.zeros(a.shape+(3,), np.float32); alpha = np.zeros_like(a)
        if a.max() < .1: continue
        rgb = tuple(map(int, re.findall(r'\d+', color)[:3])); base = np.array(MAU.get(rgb, rgb), np.float32)/255
        d = edt(np.pad(a > .5, 2))[2:-2, 2:-2]; rad = min(d.max(), 44); t = np.clip(d/max(rad,1), 0, 1)
        h = blur(np.sqrt(np.clip(1-(1-t)**2, 0, 1))*rad*.8, max(1, rad*.09))
        gy, gx = np.gradient(h); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        dif = np.clip(n@L, 0, 1); spec = np.clip(n@Hh, 0, 1)**46*.62; rim = np.clip(n@R2, 0, 1)**3*.22
        lit = base[None,None]*(.42+.74*dif)[...,None]
        deep = base**1.6*.75; k = np.clip(1.05-dif*1.5, 0, 1)[...,None]*(.25 if base.min() > .55 else .6); lit = lit*(1-k)+deep*k
        lit = lit+(1-lit)*spec[...,None]+rim[...,None]*np.array([.6,.42,.24])
        sh = blur(np.roll(a, (7, 3), (0, 1)), 7)*.5
        if i: acc = acc*(1-sh*(1-a))[...,None]
        m = a[...,None]; acc = acc*(1-m)+np.clip(lit, 0, 1)*m; alpha = np.maximum(alpha, a)
    im = Image.fromarray((np.dstack([acc, alpha])*255).clip(0,255).astype('uint8'), 'RGBA')
    k = .5 if name[:2] == 'h-' and im.width == 400 else .6
    im = im.resize((round(im.width*k), round(im.height*k)), Image.LANCZOS); im.save(f'{out}/{name}.webp', quality=84, method=6)
    # Quả lớn của trò Gộp quả hiện to gấp đôi nên cần thêm bản nét hơn.
    if name in ('h-xoai', 'h-mangcau', 'h-thanhlong', 'h-buoi', 'h-dua', 'h-duahau'):
        to = Image.fromarray((np.dstack([acc, alpha])*255).clip(0,255).astype('uint8'), 'RGBA')
        to.save(f'{out}/g-{name[2:]}.webp', quality=82, method=6)
