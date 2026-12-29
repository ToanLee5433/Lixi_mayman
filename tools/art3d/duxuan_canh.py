# Cảnh làng cho Du xuân rước lộc: nhà, tam quan, chùa, đình, đồ lễ. Được duxuan.py nạp, dùng chung các hàm ở đó.
# Mặt trước quay về -Y (trong trò là +Z). Đừng đặt tên bắt đầu bằng nha hay saphoa: goi() sẽ bỏ mặt lưng.
def sign(t, size, loc, m, *a, **k):   # chữ biển hiệu: màu kem tự sáng, giữ nguyên nét
    o = C.sign(t, size, loc, P('sangchu', '#ffe29a', .5, emit=1), *a, **k); o['chu'] = 1; return o
def luoi(vs, fs, mt, parent=None):
    me = bpy.data.meshes.new('luoi'); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new('luoi', me); bpy.context.collection.objects.link(o); return link(o, parent, mt)
def mai(w, d, z, h, mt, song=26, dinh=.55, cong=.55, day=.16, loc=(0, 0), nep=.05, vien=None, bac=6):
    """mái ngói bốn phía, bốn góc uốn cong lên kiểu đao đình"""
    n = song * 2; vs, fs = [], []; X, Y = loc
    # đi vòng quanh viền, mỗi tia chạy từ nóc xuống diềm; nóc là một đoạn thẳng dài dinh*w
    ds = []
    for i in range(n):
        p = i / n * 4; k, f = int(p), p - int(p); f = f * 2 - 1
        ds.append(((f, -1), (1, f), (-f, 1), (-1, -f))[k])
    for i, (u, v) in enumerate(ds):
        x1, y1 = u * w / 2, v * d / 2; x0 = max(-dinh * w / 2, min(dinh * w / 2, x1)); goc = (abs(u) * abs(v)) ** 7
        for j in range(bac + 1):
            t = j / bac; ho = (1 - t) ** 1.45; vs.append((X + x0 + (x1 - x0) * t * (1 + .05 * goc * t), Y + y1 * t * (1 + .05 * goc * t), z + h * ho + cong * goc * t ** 3 + (nep if i % 2 else 0) * (t > .05)))
    m2 = len(vs)
    for x, y, q in vs[:]: vs.append((x, y, q - day))
    b = bac + 1
    for i in range(n):
        k = (i + 1) % n
        for j in range(bac):
            fs.append((i * b + j, i * b + j + 1, k * b + j + 1, k * b + j)); fs.append((m2 + i * b + j, m2 + k * b + j, m2 + k * b + j + 1, m2 + i * b + j + 1))
        fs.append((i * b + bac, m2 + i * b + bac, m2 + k * b + bac, k * b + bac))
    o = luoi(vs, fs, mt)
    m = pal(); V2 = vien or m['vang']
    tube([(X - dinh * w / 2, Y, z + h + .06), (X, Y, z + h + .02), (X + dinh * w / 2, Y, z + h + .06)], .11, V2, res=1)
    for sx in (-1, 1):
        tube([(X + sx * dinh * w / 2, Y, z + h), (X + sx * (dinh * w / 2 + .3), Y, z + h + .22), (X + sx * (dinh * w / 2 + .25), Y, z + h + .55)], .1, V2, taper=[1, .9, .4], res=1)
        for sy in (-1, 1): tube([(X + sx * (dinh * w / 2 + (w / 2 - dinh * w / 2) * t) * (1 + .02 * t), Y + sy * d / 2 * t * (1 + .05 * t), z + h * (1 - t) ** 1.45 + cong * t ** 3 + .07) for t in (0, .2, .4, .6, .8, .93, 1)] + [(X + sx * (w / 2 + .28), Y + sy * (d / 2 + .28), z + cong + .42)], .075, V2, taper=[1, 1, 1, 1, 1, 1, .9, .3], res=1)
    return o
def rongnoc(m, z, r=.3, y=0):   # mặt trời lửa trên nóc
    ball((0, y, z), r, m['sang'], seg=12)
    for s in (-1, 1): tube([(.4 * s, y, z - .15), (.8 * s, y, z + .25), (1.25 * s, y, z), (1.7 * s, y, z + .22), (2.0 * s, y, z + .02)], .1, m['vang'], taper=[.5, 1, 1, .8, .4], res=1)
def cot(m, x, y, z0, z1, r=.16, mt=None, da=True):
    cyl((x, y, (z0 + z1) / 2), r, z1 - z0, mt or m['son'], verts=12)
    if da: cyl((x, y, z0 + .08), r * 1.5, .16, m['xam'], verts=10)
    ring((x, y, z1 - .12), r * 1.02, .03, m['vang'], n=12)
def nganhang(m, chu, x, y, z, w, h, co=.3):   # hoành phi
    box((x, y, z), (w, .08, h), m['vang'], bev=0); box((x, y - .04, z), (w - .12, .06, h - .12), m['son'], bev=0); sign(chu, co, (x, y - .08, z), m['vang'], ext=.015)
def mamqua(m, x, y, z, s=1):
    lathe([(.02, 0), (.12, 0), (.08, .12), (.3, .2), (.32, .24), (.02, .2)], m['vang'], loc=(x, y, z), seg=12)
    for i, (dx, dy, c) in enumerate(((-.13, 0, 'cam'), (.13, 0, 'son'), (0, -.12, 'mai'), (0, .12, 'cam'), (0, 0, 'lanon'))): ball((x + dx * s, y + dy * s, z + .3 + (.13 if i == 4 else 0)), .11, m[c], seg=8)

@art('gianha', 9000, 1)
def gianha(m):   # nhà mình: ba gian, mở cửa giữa, có bàn thờ gia tiên
    T = P('vach', '#f0d9a8', .8); G = m['go']; D = m['godam']; khuc('a')
    box((0, 0, .15), (9, 6, .3), m['dat'], bev=.02); box((0, -3.25, .08), (3, .5, .16), m['xam'], bev=.02)
    for s in (-1, 1): box((4.1 * s, .4, 1.65), (.16, 4.6, 2.7), T, bev=0); box((2.95 * s, 0, 1.65), (2.3, .12, 2.7), T, bev=0); box((2.95 * s, -.09, 1.7), (1.3, .06, 1.2), m['sang'], bev=0)
    for s in (-1, 1):
        for k in range(5): box((2.95 * s - .6 + k * .3, -.13, 1.7), (.06, .06, 1.3), D, bev=0)
        for z in (1.08, 2.32): box((2.95 * s, -.13, z), (1.5, .08, .09), D, bev=0)
        box((1.62 * s, -.35, 1.55), (.1, .8, 2.4), G, rot=(0, 0, 18 * s), bev=0)
        box((1.95 * s, -2.3, 1.7), (.3, .05, 1.7), m['son'], bev=0)
        for i, c in enumerate(('XUÂN', 'AN') if s < 0 else ('PHÚC', 'ĐẾN')): sign(c, .16, (1.95 * s, -2.34, 2.1 - i * .7), m['vang'], ext=.012)
    box((0, 2.62, 1.65), (8.2, .14, 2.7), T, bev=0)
    for x in (-4, -1.95, 1.95, 4): cot(m, x, -2.2, .3, 3.0, .13, G)
    box((0, -2.2, 2.95), (8.4, .16, .18), D, bev=0); mai(10.4, 7.8, 2.85, 2.0, m['ngoi'], 24, .62, .35, vien=m['kem']); lantern_(m, (-3, -2.6, 2.35), .27); lantern_(m, (3, -2.6, 2.35), .27)
    # bàn thờ gia tiên
    box((0, 2.0, 1.25), (2.4, .8, .1), m['sondam'], bev=0); box((0, 1.62, .95), (2.2, .05, .5), m['son'], bev=0); [box((x, y, .75), (.1, .1, .95), m['sondam'], bev=0) for x in (-1.1, 1.1) for y in (1.7, 2.3)]
    ball((0, 1.58, .95), (.2, .03, .16), m['vang'], seg=10); box((0, 2.45, 2.0), (1.1, .1, 1.2), m['vang'], bev=0); box((0, 2.38, 2.0), (.9, .06, 1.0), m['sondam'], bev=0); sign('PHÚC', .3, (0, 2.33, 2.0), m['vang'], ext=.015)
    lathe([(.02, 0), (.16, 0), (.22, .14), (.2, .24), (.02, .2)], m['ngoc'], loc=(0, 1.9, 1.3), seg=14); mamqua(m, -.55, 1.95, 1.3); 
    for x in (.45, .8): box((x, 1.95, 1.42), (.28, .28, .24), m['la'], bev=.01); box((x, 1.95, 1.42), (.3, .05, .25), m['son'], bev=0)
    for s in (-1, 1): cyl((1.05 * s, 1.95, 1.5), .035, .4, m['vang'], verts=8)
    khuc('nen'); [ball((1.05 * s, 1.95, 1.78), (.045, .045, .1), m['sang'], seg=8) for s in (-1, 1)]
@art('gianngoi', 4200, 1)
def gianngoi(m):   # nhà hàng xóm mái ngói
    khuc('a'); T = P('vach2', '#e8b765', .8); box((0, 0, .12), (6, 4.4, .24), m['xam'], bev=0); box((0, .1, 1.45), (5.2, 3.4, 2.5), T, bev=0)
    box((0, -1.62, 1.25), (1.3, .08, 2.0), m['sang'], bev=0)
    for s in (-1, 1):
        box((.86 * s, -1.85, 1.25), (.62, .07, 2.05), m['ngoc'], rot=(0, 0, -34 * s), bev=0); box((1.75 * s, -1.63, 1.5), (.9, .06, .9), m['sang'], bev=0); [box((1.75 * s + d, -1.67, 1.5), (.06, .05, .96), m['godam'], bev=0) for d in (-.45, -.15, .15, .45)]; cot(m, 2.5 * s, -2.0, .2, 2.7, .1, m['go'], False)
    box((0, -1.68, 2.45), (1.5, .05, .28), m['son'], bev=0); sign('XUÂN', .22, (0, -1.72, 2.45), m['vang'], ext=.01); mai(6.8, 5.2, 2.55, 1.5, m['ngoi'], 18, .6, .25, vien=m['kem']); lantern_(m, (-1.2, -2.15, 2.15), .24)
@art('gianla', 3800, 1)
def gianla(m):   # nhà tranh
    khuc('a'); T = P('vach3', '#c98f55', .8); box((0, 0, .08), (5.4, 4, .16), m['dat'], bev=0); box((0, .1, 1.2), (4.6, 3.0, 2.1), T, bev=0); box((0, -1.42, 1.05), (1.0, .08, 1.7), m['sang'], bev=0); box((-.75, -1.62, 1.05), (.6, .06, 1.75), m['tre'], rot=(0, 0, 35), bev=0)
    for s in (-1, 1): box((1.5 * s, -1.42, 1.3), (.75, .06, .7), m['sang'], bev=0); [box((1.5 * s + d, -1.46, 1.3), (.05, .05, .75), m['godam'], bev=0) for d in (-.25, 0, .25)]; tube([(2.2 * s, -1.8, 0), (2.2 * s, -1.8, 2.2)], .07, m['tre'], res=1)
    mai(6.4, 5.2, 2.0, 1.9, m['rom'], 16, .5, .0, .3, nep=.09, vien=m['tre']); lantern_(m, (1.0, -1.95, 1.85), .22); chau(m, (1.9, -2.4, 0), .3, 'dat'); C.cayqua(m, (1.9, -2.4, .4), .34, .75, 12, 8)
@art('tamquan', 11000, 1)
def tamquan(m):
    khuc('a'); T = P('tq', '#f0b84e', .75); K_ = m['kem']; box((0, 0, .1), (14, 3.2, .2), m['xam'], bev=0)
    def vom(x, w, h, W, H):   # khối tường có cửa vòm
        for s in (-1, 1): box((x + s * (w / 2 + (W - w) / 4), 0, H / 2), ((W - w) / 2, 1.5, H), T, bev=0)
        vs, fs = [], []
        for i in range(13):
            a = math.pi * i / 12; px, pz = x - math.cos(a) * w / 2, h + math.sin(a) * w / 2
            for y in (-.75, .75): vs += [(px, y, pz), (px, y, H)]
        for i in range(12):
            a = i * 4; b = a + 4; fs += [(a, b, b + 1, a + 1), (a + 2, a + 3, b + 3, b + 2), (a, a + 2, b + 2, b)]
        luoi(vs, fs, T)
        for y in (-.78, .78): tube([(x - w / 2, y, .2)] + [(x - math.cos(math.pi * i / 10) * w / 2, y, h + math.sin(math.pi * i / 10) * w / 2) for i in range(11)] + [(x + w / 2, y, .2)], .07, K_, res=1)
    vom(0, 2.4, 2.5, 4.4, 4.6)
    for s in (-1, 1): vom(4.1 * s, 1.9, 2.0, 3.4, 3.6); mai(4.4, 3.2, 3.6, 1.0, m['ngoi'], 12, .5, .5, loc=(4.1 * s, 0)); nganhang(m, 'RA' if s < 0 else 'VÀO', 4.1 * s, -.82, 3.28, 1.1, .4, .26)
    mai(6.2, 3.8, 4.6, .9, m['ngoi'], 16, .6, .55); box((0, 0, 5.7), (3.6, 1.2, 1.1), T, bev=0); mai(5.0, 3.0, 6.2, 1.1, m['ngoi'], 14, .5, .6); nganhang(m, 'TAM QUAN', 0, -.82, 4.08, 2.5, .62, .4); nganhang(m, 'XUÂN', 0, -.64, 5.72, 1.4, .6, .4); rongnoc(m, 7.55, .22)
    for x in (-6.6, 6.6): box((x, 0, 2.4), (.7, .7, 4.8), T, bev=0); box((x, 0, 4.85), (.95, .95, .16), K_, bev=0); ball((x, 0, 5.25), (.3, .3, .38), m['ngoc'], seg=10); [sign(c, .32, (x, -.37, 3.9 - i * .5), m['son'], ext=.015) for i, c in enumerate('PHÚC' if x < 0 else 'ĐỨC')]
    for x in (-1.75, 1.75): lantern_(m, (x, -1.05, 3.3), .32)
@art('chua', 12000, 1)
def chua(m):
    khuc('a'); box((0, 0, .35), (17, 10.4, .7), m['xam'], bev=0); [box((0, -5.45 - .3 * k, .28 - .18 * k + .05), (5, .5, .56 - .2 * k), m['xam'], bev=0) for k in range(3)]
    T = P('vachc', '#e9c07a', .8); box((0, 3.4, 2.6), (14, .2, 3.8), T, bev=0); [box((7 * s, .6, 2.6), (.2, 5.8, 3.8), T, bev=0) for s in (-1, 1)]
    for x in (-7, -4.3, -1.8, 1.8, 4.3, 7): cot(m, x, -4.1, .7, 4.4, .2); cot(m, x, -1.9, .7, 4.4, .17)
    for s in (-1, 1):
        for x in (3.05, 5.65): box((x * s, -1.9, 2.4), (2.1, .1, 3.2), m['sondam'], bev=0); box((x * s, -1.97, 2.9), (1.7, .05, 1.8), m['sang'], bev=0); [box((x * s + d, -2.0, 2.9), (.07, .05, 1.85), m['son'], bev=0) for d in (-.6, -.3, 0, .3, .6)]; [box((x * s, -2.0, z), (1.75, .05, .07), m['son'], bev=0) for z in (2.35, 2.9, 3.45)]
    box((0, -4.1, 4.3), (14.6, .24, .34), m['sondam'], bev=0); box((0, -4.24, 4.3), (13.6, .04, .1), m['vang'], bev=0); mai(18.6, 12.2, 4.35, 2.1, m['ngoi'], 34, .66, .9, bac=7); box((0, 0, 6.8), (9.2, 4, .9), T, bev=0); mai(12.4, 7.0, 7.1, 2.0, m['ngoi'], 26, .6, .9); rongnoc(m, 9.6, .34)
    nganhang(m, 'CHÙA LÀNG', 0, -4.35, 3.72, 3.2, .74, .46); [lantern_(m, (x, -4.7, 3.45), .32) for x in (-5.6, -3.05, 3.05, 5.65)]
    # bàn Phật nhìn từ ngoài sân: đài sen và vầng sáng, không dựng tượng để người chơi khỏi đùa với tượng
    box((0, 1.6, 1.3), (3.6, 1.2, 1.2), m['sondam'], bev=0); box((0, .98, 1.35), (3.3, .05, .7), m['vang'], bev=0); box((0, .95, 1.35), (3.1, .05, .5), m['son'], bev=0); cyl((0, 2.7, 3.0), 1.05, .08, m['sang'], rot=(90, 0, 0), verts=24); ring((0, 2.62, 3.0), 1.15, .07, m['vang'], rot=(90, 0, 0), n=24)
    for k, (r, z) in enumerate(((.62, 2.05), (.48, 2.25))):
        for i in range(10): a = R(36 * i + 18 * k); ball((r * math.cos(a), 1.7 + r * math.sin(a) * .7, z), (.16, .16, .26), m['daonhat' if k else 'dao'], rot=(30 * math.sin(a), 30 * math.cos(a), 0), seg=8)
    mamqua(m, -1.1, 1.4, 1.9, 1.2); mamqua(m, 1.1, 1.4, 1.9, 1.2)
@art('dinh', 11000, 1)
def dinh(m):   # đình làng: mái lớn xoè, cột lim, hiên mở
    khuc('a'); box((0, 0, .3), (15, 9, .6), m['xam'], bev=0); [box((0, -4.75 - .3 * k, .2 - .1 * k + .04), (6, .5, .4 - .15 * k), m['xam'], bev=0) for k in range(2)]
    G = m['go']
    for x in (-6.4, -3.9, -1.6, 1.6, 3.9, 6.4):
        for y in (-3.5, -.6): cot(m, x, y, .6, 3.6, .22, G)
    W = P('vands', '#5e2f1a', .5); box((0, 2.9, 2.1), (13, .16, 3.0), W, bev=0); [box((6.5 * s, 1.1, 2.1), (.16, 3.6, 3.0), W, bev=0) for s in (-1, 1)]
    for s in (-1, 1):
        for i in range(9): box((s * (1.95 + i * .53), -.62, 1.15), (.07, .07, 1.0), G, bev=0)
        box((s * 4.1, -.62, 1.68), (4.7, .1, .1), G, bev=0); box((s * 4.0, 2.78, 2.2), (2.6, .05, 1.8), m['sang'], bev=0); [box((s * 4.0 + d, 2.74, 2.2), (.07, .05, 1.85), G, bev=0) for d in (-1, -.5, 0, .5, 1)]
    box((0, -3.5, 3.5), (13.4, .26, .34), G, bev=0); [tube([(x, -3.66, 3.5), (x + .3, -3.7, 3.36), (x + .6, -3.66, 3.52), (x + .9, -3.7, 3.38)], .045, m['vang'], res=1) for x in (-6, -4.8, -3.6, 2.7, 3.9, 5.1)]
    mai(18.4, 12.4, 3.35, 3.9, m['ngoi'], 36, .52, 1.25, bac=8); rongnoc(m, 7.6, .4)
    nganhang(m, 'ĐÌNH LÀNG', 0, -3.72, 3.05, 3.4, .76, .48); [lantern_(m, (x, -4.0, 2.75), .36) for x in (-5.1, -2.75, 2.75, 5.1)]
    box((0, 1.9, 1.3), (3.2, 1.0, 1.3), m['sondam'], bev=0); box((0, 1.37, 1.35), (2.9, .05, .8), m['vang'], bev=0); box((0, 1.34, 1.35), (2.7, .05, .6), m['son'], bev=0); box((0, 2.5, 2.9), (1.8, .3, 1.5), m['vang'], bev=0); box((0, 2.33, 2.9), (1.4, .06, 1.15), m['sangdo'], bev=0); mamqua(m, -.95, 1.8, 1.95, 1.2); mamqua(m, .95, 1.8, 1.95, 1.2)
@art('gacchuong', 5200, 1)
def gacchuong(m):
    khuc('a'); box((0, 0, .25), (4.4, 4.4, .5), m['xam'], bev=0); [cot(m, x, y, .5, 3.9, .17) for x in (-1.6, 1.6) for y in (-1.6, 1.6)]
    for y in (-1.6, 1.6): box((0, y, 3.75), (3.6, .18, .22), m['sondam'], bev=0)
    for x in (-1.6, 1.6): box((x, 0, 3.75), (.18, 3.6, .22), m['sondam'], bev=0)
    box((0, 0, 3.75), (3.4, .2, .22), m['sondam'], bev=0); mai(5.6, 5.6, 3.8, 1.3, m['ngoi'], 16, .25, .7); box((0, 0, 5.0), (2, 2, .7), P('gc', '#c8141b', .5), bev=0); sign('LẦU CHUÔNG', .34, (0, -1.02, 5.0), m['vang'], ext=.02); mai(3.8, 3.8, 5.3, 1.3, m['ngoi'], 14, .1, .6); ball((0, 0, 6.85), .2, m['vang'], seg=10)
    khuc('chuong', (0, 0, 3.6)); D = P('dong', '#b8863a', .3, 1); lathe([(.02, 3.25), (.3, 3.22), (.46, 3.0), (.52, 2.6), (.56, 2.1), (.66, 1.75), (.74, 1.6), (.7, 1.56), (.6, 1.62), (.02, 1.7)], D, seg=22); tube([(-.16, 0, 3.2), (-.12, 0, 3.5), (.12, 0, 3.5), (.16, 0, 3.2)], .06, m['vang'], res=1)
    for z, r in ((1.72, .69), (2.3, .56), (2.95, .49)): ring((0, 0, z), r, .025, m['vang'], n=20)
    for a in range(4): ball((.56 * math.cos(R(45 + 90 * a)), .56 * math.sin(R(45 + 90 * a)), 2.12), .07, m['vang'], seg=8)
    khuc('chay', (0, -1.3, 3.4)); tube([(-.0, -2.3, 1.95), (0, -.85, 1.95)], .1, m['go'], res=0); [tube([(0, y, 1.95), (0, y, 3.6)], .015, m['tre'], res=0) for y in (-2.0, -1.15)]
@art('luhuong', 2600, 1)
def luhuong(m):
    khuc('a'); D = P('dong2', '#a9742c', .3, 1); cyl((0, 0, .15), 1.0, .3, m['xam'], verts=20); [tube([(.55 * math.cos(R(a)), .55 * math.sin(R(a)), .75), (.68 * math.cos(R(a)), .68 * math.sin(R(a)), .3)], .11, D, res=1) for a in (30, 150, 270)]
    lathe([(.02, .62), (.5, .66), (.78, .9), (.8, 1.15), (.68, 1.3), (.78, 1.42), (.7, 1.42), (.6, 1.3), (.02, 1.28)], D, seg=22); [tube([(.76 * s, 0, 1.2), (1.05 * s, 0, 1.35), (1.02 * s, 0, 1.75), (.85 * s, 0, 1.8)], .07, m['vang'], res=1) for s in (-1, 1)]; ball((0, -.8, 1.0), (.2, .04, .2), m['vang'], seg=10); cyl((0, 0, 1.3), .62, .06, P('tro_', '#c9bba8', .9), verts=18)
    rnd = random.Random(5); khuc('nhang')
    for i in range(11): a, r = rnd.uniform(0, 6.28), rnd.uniform(.1, .48); x, y = r * math.cos(a), r * math.sin(a); tube([(x, y, 1.3), (x * 1.1, y * 1.1, 2.0 + rnd.uniform(-.1, .1))], .013, m['son'], res=0); ball((x * 1.1, y * 1.1, 2.03), .024, m['sangdo'], seg=5)
@art('bonlua', 1900, 1)
def bonlua(m):
    khuc('a'); lathe([(.02, 0), (1.0, 0), (1.15, .2), (.9, .45), (1.2, .8), (1.25, 1.0), (1.05, 1.0), (.95, .8), (.02, .7)], m['xam'], seg=20); ring((0, 0, .98), 1.17, .05, m['vang'], n=22)
    for i in range(7): a = R(51 * i); tube([(.85 * math.cos(a), .85 * math.sin(a), .85), (.1 * math.cos(a), .1 * math.sin(a), 1.6)], .1, m['godam'], res=0)
    ball((0, 0, .95), (.7, .7, .2), m['sangdo'], seg=12)
@art('dada', 6500, 1)
def dada(m):   # cây đa treo túi lộc
    khuc('a'); G = m['godam']; rnd = random.Random(11); tube([(0, 0, 0), (.1, 0, 1.4), (-.05, 0, 2.8), (.2, .1, 4.2)], .62, G, taper=[1.5, 1, .9, .7], res=3)
    for i in range(7): a = R(51 * i + 10); tube([(1.35 * math.cos(a), 1.35 * math.sin(a), 0), (.55 * math.cos(a), .55 * math.sin(a), .5), (.35 * math.cos(a), .35 * math.sin(a), 2.0)], .16, G, taper=[.6, 1, .8], res=1)
    L = [m['la'], m['ladam'], P('la3', '#3f9a3a', .6)]
    for i in range(9): a = R(40 * i); r = 1.9 + (i % 3) * .5; z = 4.3 + (i % 2) * .8; tube([(.1, 0, 3.0), (r * .5 * math.cos(a), r * .5 * math.sin(a), z - .7), (r * math.cos(a), r * math.sin(a), z)], .16, G, taper=[1.3, .9, .4], res=1); ball((r * math.cos(a), r * math.sin(a), z + .35), (1.35, 1.25, .85), L[i % 3], seg=14)
    ball((0, 0, 5.6), (1.9, 1.8, 1.1), L[0], seg=16); ball((.3, .2, 4.7), (2.2, 2.2, .9), L[1], seg=16)
    for i in range(5): a = R(72 * i + 20); tube([(1.7 * math.cos(a), 1.7 * math.sin(a), 4.1), (1.75 * math.cos(a), 1.75 * math.sin(a), .9)], .03, G, res=0)
    for i in range(16): a = R(22.5 * i); r = 2.0 + (i % 3) * .45; z = 3.05 + (i % 4) * .22; tube([(r * math.cos(a), r * math.sin(a), z + 1.1), (r * math.cos(a), r * math.sin(a), z)], .01, m['vang'], res=0); q = empty((r * math.cos(a), r * math.sin(a), z - .16), (0, 0, 22.5 * i + 90)); box((0, 0, 0), (.24, .05, .34), m['son'], q, bev=0); ball((0, 0, .02), (.06, .04, .06), m['vang'], q, seg=6)
@art('tuiloc', 420, 1)
def tuiloc(m):
    khuc('a'); box((0, 0, 0), (.42, .1, .58), m['son'], bev=.02); ring((0, -.06, .02), .13, .02, m['vang'], rot=(90, 0, 0), n=12); sign('LỘC', .11, (0, -.065, -.02), m['vang'], ext=.008); tube([(-.08, 0, .28), (0, 0, .46), (.08, 0, .28)], .015, m['vang'], res=1); ball((0, 0, -.36), (.05, .05, .1), m['vang'], seg=6)
@art('ongdo', 3000, 1)
def ongdo(m):   # chiếu ông đồ, phía sau treo chữ
    khuc('a'); box((0, 0, .04), (4.4, 3.2, .06), P('chieu', '#d8a23c', .8), bev=0); [box((x, 0, .075), (.12, 3.1, .02), m['son'], bev=0) for x in (-2, 2)]; box((0, -.5, .5), (2.2, .9, .1), m['go'], bev=0); [box((x, -.5, .25), (.12, .7, .45), m['godam'], bev=0) for x in (-.95, .95)]
    box((0, -.5, .56), (.62, .84, .02), m['son'], bev=0); box((-.75, -.35, .6), (.24, .3, .08), m['den'], bev=0); cyl((.75, -.3, .68), .09, .24, m['cham'], verts=10); [tube([(.75, -.3, .7), (.72 + i * .05, -.3 + i * .02, 1.05)], .015, m['tre'], res=0) for i in range(3)]
    [tube([(x, 1.5, 0), (x, 1.5, 2.7)], .05, m['tre'], res=0) for x in (-2, 2)]; tube([(-2.1, 1.5, 2.6), (2.1, 1.5, 2.6)], .035, m['tre'], res=0)
    for i, c in enumerate(('PHÚC', 'AN', 'TÂM', 'LỘC')): x = -1.5 + i; box((x, 1.47, 1.75), (.72, .03, 1.5), m['son'], bev=0); sign(c, .25, (x, 1.44, 1.72), m['vang'], ext=.01); [box((x, 1.47, z), (.8, .06, .06), m['vang'], bev=0) for z in (1.0, 2.5)]
@art('hangmuoi', 2600, 1)
def hangmuoi(m):
    khuc('a'); box((0, 0, .72), (2.6, 1.1, .1), m['go'], bev=0); [box((x, y, .35), (.09, .09, .7), m['godam'], bev=0) for x in (-1.2, 1.2) for y in (-.45, .45)]; box((0, -.56, .5), (2.6, .04, .4), m['son'], bev=0); sign('MUỐI ĐẦU NĂM', .24, (0, -.6, .47), m['vang'], ext=.012)
    lathe([(.02, 0), (.6, 0), (.75, .16), (.02, .12)], m['tre'], loc=(-.55, 0, .77), seg=18); lathe([(.02, .66), (.12, .58), (.4, .28), (.62, .1), (.02, .1)], P('sangmuoi', '#bfbdc9', .8, emit=1), loc=(-.55, 0, .77), seg=22)
    for i in range(7): x, y = .3 + (i % 4) * .26, -.25 + (i // 4) * .35; ball((x, y, .9), (.12, .12, .14), m['son'], seg=8); ball((x, y, 1.04), (.05, .05, .06), m['vang'], seg=6)
    [tube([(x, .5, 0), (x, .5, 2.5)], .045, m['tre'], res=0) for x in (-1.3, 1.3)]; [box((-1.3 + .44 * (i + .5) - .02, 0, 2.48), (.44, 1.9, .05), m[('son', 'kem')[i % 2]], rot=(10, 0, 0), bev=0) for i in range(6)]; lantern_(m, (1.12, -.5, 2.05), .22)
@art('tuongda', 700, 1)
def tuongda(m):   # một nhịp tường hoa dài 4 m
    khuc('a'); T = P('tg', '#e2a84a', .8); box((0, 0, .75), (3.6, .26, 1.5), T, bev=0); box((0, 0, 1.55), (3.8, .42, .12), m['kem'], bev=0); box((0, 0, 1.68), (3.8, .3, .14), m['ngoi'], bev=0); box((0, 0, .1), (3.8, .4, .2), m['xam'], bev=0)
    box((-1.95, 0, 1.0), (.42, .42, 2.0), T, bev=0); box((-1.95, 0, 2.05), (.56, .56, .12), m['kem'], bev=0); ball((-1.95, 0, 2.26), (.17, .17, .22), m['ngoc'], seg=8)
    [ring((x, y, .82), .26, .04, m['ngoc'], rot=(90, 0, 0), n=10) for x in (-1, 0, 1) for y in (-.14, .14)]
@art('ranga', 420, 1)
def ranga(m):   # hàng rào tre dài 3 m
    khuc('a'); [tube([(-1.45 + i * .29, .02 * (-1) ** i, 0), (-1.45 + i * .29, 0, .95 + .1 * (i % 2))], .035, m['tre'], res=0) for i in range(11)]; [tube([(-1.5, 0, z), (1.5, 0, z)], .03, m['trexanh'], res=0) for z in (.35, .75)]
@art('denda', 700, 1)
def denda(m):   # đèn đá
    khuc('a'); X = m['xam']; cyl((0, 0, .1), .34, .2, X, verts=8); cyl((0, 0, .6), .13, .9, X, verts=8); cyl((0, 0, 1.08), .32, .12, X, verts=8); box((0, 0, 1.32), (.34, .34, .36), m['sang'], bev=0); [box((x, y, 1.32), (.07, .07, .4), X, bev=0) for x in (-.18, .18) for y in (-.18, .18)]; cyl((0, 0, 1.66), .42, .26, X, r2=.06, verts=8); ball((0, 0, 1.84), .07, X, seg=6)
@art('bangcho', 900, 1)
def bangcho(m):   # biển chỉ hướng xuất hành
    khuc('a'); tube([(0, 0, 0), (0, 0, 2.3)], .07, m['go'], res=0)
    for s, z, a in ((-1, 1.95, 'TÀI THẦN'), (1, 1.45, 'HỶ THẦN')): flat([(0, -.2), (1.35 * s, -.2), (1.65 * s, 0), (1.35 * s, .2), (0, .2)][::s], .06, m['son'], loc=(-.15 * s, -.08, z), bev=0); sign(a, .22, (.6 * s, -.13, z), m['vang'], ext=.012)
@art('banque', 3900, 1)
def banque(m):   # bàn xin quẻ ở sân đình
    khuc('a'); box((0, 0, .9), (1.9, .9, .1), m['sondam'], bev=0); box((0, -.42, .68), (1.8, .05, .36), m['son'], bev=0); [box((x, y, .45), (.1, .1, .9), m['sondam'], bev=0) for x in (-.85, .85) for y in (-.35, .35)]; [cyl((x, -.45, .68), .1, .03, m['vang'], rot=(90, 0, 0), bev=0, verts=16) for x in (-.6, 0, .6)]
    mamqua(m, -.6, .1, .95); lathe([(.02, 0), (.13, 0), (.18, .12), (.16, .2), (.02, .17)], m['ngoc'], loc=(.65, .15, .95), seg=12); box((0, .45, 1.9), (1.2, .05, .5), m['son'], bev=0); sign('XIN XĂM', .26, (0, .41, 1.9), m['vang'], ext=.012); [tube([(x, .45, .95), (x, .45, 2.2)], .03, m['tre'], res=0) for x in (-.55, .55)]
@art('ongque', 2600, .5)
def ongque(m):   # ống quẻ cận cảnh
    khuc('ong'); B = P('ongtre2', '#c98a3a', .4); lathe([(.02, 0), (.52, 0), (.55, .08), (.52, .16), (.52, 1.5), (.56, 1.56), (.56, 1.66), (.47, 1.66), (.45, 1.5), (.45, .2), (.02, .2)], B, seg=24); [ring((0, 0, z), .54, .035, m['vang'], n=22) for z in (.3, 1.35)]; box((0, -.53, .82), (.42, .05, .72), m['son'], bev=0); [sign(c, .22, (0, -.57, 1.0 - i * .34), m['vang'], ext=.012) for i, c in enumerate(('XIN', 'XĂM'))]
    rnd = random.Random(8)
    for i in range(17): a, r = rnd.uniform(0, 6.28), .34 * math.sqrt(rnd.random()); x, y = r * math.cos(a), r * math.sin(a); q = empty((x, y, 1.45 + rnd.uniform(-.08, .1)), (rnd.uniform(-5, 5), rnd.uniform(-5, 5), rnd.uniform(0, 90))); box((0, 0, .2), (.1, .025, .9), m['tre'], q, bev=0); box((0, 0, .6), (.1, .03, .1), m['son'], q, bev=0)
@art('thetre', 60, .5)
def thetre(m): khuc('a'); box((0, 0, 0), (.13, .035, 1.7), m['tre'], bev=0); box((0, 0, .78), (.135, .045, .16), m['son'], bev=0); box((0, -.02, .1), (.05, .01, .9), m['sondam'], bev=0)
@art('manhkeo', 420, .5)
def manhkeo(m):   # mảnh âm dương: một mặt phẳng, một mặt khum
    khuc('a'); ps = [(math.cos(R(a)) * .62, math.sin(R(a)) * .34) for a in range(200, 341, 14)][::1]; vong = [(math.cos(R(a)) * .62, math.sin(R(a)) * .5) for a in range(0, 181, 15)] + [(math.cos(R(a)) * .62, -math.sin(R(a)) * .1) for a in range(165, 0, -15)]
    n = len(vong); vs = [(x, y, 0) for x, y in vong] + [(x * .85, y * .85, .14) for x, y in vong] + [(0, .18, .2), (0, .18, 0)]; luoi(vs, [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)], m['son']); luoi([(x, y, -.004) for x, y in vong] + [(0, .18, -.004)], [((i + 1) % n, i, n) for i in range(n)], m['kem'])
@art('baolixi', 420, 1)
def baolixi(m): khuc('a'); box((0, 0, 0), (.62, .07, .9), m['son'], bev=.02); flat([(-.31, .45), (.31, .45), (0, .12)], .03, m['sondam'], loc=(0, -.04, 0), bev=0); ball((0, -.07, .12), (.1, .03, .1), m['vang'], seg=10); sign('PHÚC', .2, (0, -.045, -.2), m['vang'], ext=.01)
@art('vit', 420, 1)
def vit(m): khuc('a'); ball((0, 0, .12), (.2, .34, .16), m['trang'], seg=10); ball((0, -.3, .38), .11, m['trang'], seg=8); tube([(0, -.24, .15), (0, -.28, .35)], .06, m['trang'], res=1); ball((0, -.43, .36), (.05, .08, .025), m['cam'], seg=6); [ball((.06 * s, -.38, .42), .018, m['den'], seg=5) for s in (-1, 1)]
@art('khomcay', 420, 1)
def khomcay(m):   # bụi hoa ven đường
    khuc('a'); rnd = random.Random(3); [ball((rnd.uniform(-.5, .5), rnd.uniform(-.3, .3), .18), (.3, .28, .24), m['ladam' if i % 2 else 'la'], seg=12) for i in range(4)]; [ball((rnd.uniform(-.6, .6), rnd.uniform(-.42, .42), rnd.uniform(.28, .46)), .06, m[('mai', 'dao', 'son')[i % 3]], seg=5) for i in range(12)]
# mượn mô hình của Dê chạy Tết, bớt lưới
for n_, f_, t_ in (('caytre', C.tre, 1100), ('cayneu', C.neu, 1500), ('dongrom', C.rom, 420), ('contrau', C.trau, 1700), ('gongganh', C.ganh, 1500), ('dayden', C.daydem, 5000)):
    art(n_, t_, 1)(f_)
def cayhoa(m, mau, mau2, chauM, seed):
    """đào, mai trồng chậu: cành xoè như bình, hoa năm cánh dẹt cho nhẹ lưới"""
    khuc('a'); rnd = random.Random(seed); chau(m, (0, 0, 0), .5, chauM); tube([(0, 0, .45), (.08, 0, .9), (-.04, .03, 1.35)], .11, m['godam'], taper=[1.2, 1, .8], res=1)
    for i in range(8):
        a = R(45 * i + rnd.uniform(-12, 12)); r = rnd.uniform(.7, 1.15); h = rnd.uniform(1.0, 1.75); g = (rnd.uniform(-.03, .03), 0, rnd.uniform(.85, 1.35)); p = [g, (r * .55 * math.cos(a), r * .55 * math.sin(a), g[2] + h * .45), (r * math.cos(a), r * math.sin(a), g[2] + h)]
        tube(p, .045, m['godam'], taper=[1.2, .8, .4], res=0)
        for k in range(15):
            t = .3 + .72 * k / 14; q = Vector(p[1]).lerp(Vector(p[2]), (t - .5) * 2) if t > .5 else Vector(p[0]).lerp(Vector(p[1]), t * 2); q += Vector([rnd.uniform(-.16, .16) for _ in range(3)]); e = empty(tuple(q), (rnd.uniform(-70, 70), rnd.uniform(-70, 70), rnd.uniform(0, 360)), rnd.uniform(.12, .17))
            vs = [(0, 0, .12)] + [(math.cos(R(36 * j)) * (1 if j % 2 == 0 else .62), math.sin(R(36 * j)) * (1 if j % 2 == 0 else .62), .22 if j % 2 == 0 else 0) for j in range(10)]; luoi(vs + [(x, y, z - .1) for x, y, z in vs], [(0, j + 1, (j + 1) % 10 + 1) for j in range(10)] + [(11, (j + 1) % 10 + 12, j + 12) for j in range(10)], m[mau if k % 3 else mau2], e)
            if k % 4 == 1: ball(tuple(q + Vector((.06, .02, .08))), (.035, .035, .1), m['lanon'], seg=5)
@art('gocquat', 5200, 1)
def gocquat(m):   # cây quất trồng chậu: tán hình tháp, quả vàng cam đeo kín, vài lá non
    khuc('a'); rnd = random.Random(21); chau(m, (0, 0, 0), .55, 'cham'); tube([(0, 0, .5), (0, 0, 1.0)], .07, m['godam'], res=0); T = [(1.12, .72, .42), (1.55, .6, .42), (1.98, .42, .4), (2.32, .24, .3)]
    for i, (z, r, h) in enumerate(T): blob(lambda d, r=r, h=h: V((d.x * r, d.y * r, d.z * h)) * (1 + .07 * math.sin(d.x * 9 + z) * math.sin(d.y * 8) + .06 * math.sin(d.z * 11)), ('#1f7a35', '#268a3d', '#2f9a44', '#46ad50')[i], paint('la_q%d' % i, .55, .1, 0), loc=(0, 0, z), sub=3)
    Q = P('quatchin', '#ff9a1c', .3); Q2 = P('quatuong', '#ffc02a', .3)
    for i in range(58):
        z, r, h = T[(0, 0, 0, 1, 1, 1, 2, 2, 3, 0)[i % 10]]; a = i * 2.39996; u = rnd.uniform(-.55, .6); q = math.sqrt(1 - u * u) * r * 1.03; e = (q * math.cos(a), q * math.sin(a), z + u * h)
        ball(e, (.082, .082, .078), Q if i % 4 else Q2, seg=8); t = a + .9; ball((e[0] * 1.02 + .08 * math.cos(t), e[1] * 1.02 + .08 * math.sin(t), e[2] + .09), (.07, .035, .035), m['lanon'], rot=(0, 0, math.degrees(t)), seg=5)
    box((0, -.8, 1.05), (.28, .02, .46), m['son'], rot=(-8, 0, 6), bev=0); sign('LỘC', .15, (0, -.83, 1.05), m['vang'], rot=(82, 0, 6), ext=.008)
@art('gocdao', 4200, 1)
def gocdao(m): cayhoa(m, 'dao', 'daonhat', 'cham', 4)
@art('gocmai', 4200, 1)
def gocmai(m): cayhoa(m, 'mai', 'mai', 'son', 9)

# ---------- Tủ xăm, tờ xăm cuộn, hoa mai lộc và con lân ----------
NGAN = .3   # bề rộng một ngăn; 6 x 6 ngăn, tâm lưới ở z = 1.42
@art('tuxam', 7000, .85)
def tuxam(m):   # tủ ba mươi sáu ngăn, mỗi ngăn giữ tờ xăm của một số
    khuc('a'); D = m['sondam']; S = m['son']; G = m['vang']; N = P('nganto', '#8f1a12', .35)
    box((0, 0, 1.42), (2.12, .62, 2.1), D, bev=.02); box((0, 0, .26), (2.3, .74, .22), S, bev=.02); box((0, -.375, .26), (2.2, .02, .1), G, bev=0)
    for x in (-1.0, 1.0):
        for y in (-.27, .27): lathe([(.02, 0), (.1, 0), (.07, .08), (.1, .16), (.02, .16)], G, loc=(x, y, 0), seg=10)
        box((x * 1.03, -.33, 1.42), (.13, .1, 2.12), S, bev=0); box((x * 1.03, -.385, 1.42), (.05, .02, 2.0), G, bev=0)
    for z in (.44, 2.4): box((0, -.33, z), (2.2, .1, .1), S, bev=0); box((0, -.385, z), (2.1, .02, .03), G, bev=0)
    for i in range(6):
        for j in range(6):
            x, z = (i - 2.5) * NGAN, 1.42 + (j - 2.5) * NGAN; box((x, -.325, z), (NGAN - .035, .05, NGAN - .035), N, bev=.012)
            ball((x, -.385, z - .085), (.026, .03, .026), G, seg=8)
    for i in range(7): box(((i - 3) * NGAN, -.312, 1.42), (.012, .02, 1.82), G, bev=0); box((0, -.312, 1.42 + (i - 3) * NGAN), (1.82, .02, .012), G, bev=0)
    box((0, -.02, 2.52), (2.34, .72, .14), S, bev=.02); mai(2.95, 1.5, 2.6, .55, m['ngoi'], 12, .6, .24, day=.07)
    box((0, -.83, 2.72), (1.3, .05, .38), G, bev=0); box((0, -.86, 2.72), (1.21, .04, .29), S, bev=0); sign('TỦ XĂM', .23, (0, -.89, 2.715), G, ext=.012)
    for s in (-1, 1): lantern_(m, (1.32 * s, -.62, 2.2), .17)
@art('nganxam', 420, .85)
def nganxam(m):   # một ngăn kéo rời: mặt trước ở y = 0, thân chạy về +y
    khuc('a'); N = P('ngankeo', '#a82016', .35); w = NGAN - .03; T = m['tre']
    box((0, 0, 0), (w, .05, w), N, bev=.012); ball((0, -.06, -.085), (.028, .032, .028), m['vang'], seg=10); ring((0, -.03, -.085), .04, .008, m['vang'], n=14)
    box((0, .24, -w / 2 + .02), (w - .03, .44, .025), T, bev=0); [box((s * (w / 2 - .02), .24, -.03), (.02, .44, w - .1), T, bev=0) for s in (-1, 1)]
@art('cuonxam', 700, .5)
def cuonxam(m):   # tờ xăm cuộn tròn, buộc dây đỏ
    khuc('a'); K = P('giayxam', '#ffe9b4', .7); cyl((0, 0, 0), .13, 1.0, K, rot=(0, 90, 0), bev=0, verts=22)
    for s in (-1, 1): ring((s * .502, 0, 0), .085, .012, m['tre'], rot=(0, 90, 0), n=16); ring((s * .502, 0, 0), .045, .012, m['tre'], rot=(0, 90, 0), n=12)
    flat([(-.42, -.02), (.42, -.02), (.42, .02), (-.42, .02)], .02, K, loc=(0, -.13, -.03), bev=0)
    ring((0, 0, 0), .138, .03, m['son'], rot=(0, 90, 0), n=20); ball((0, -.17, 0), .05, m['vang'], seg=10)
    for s in (-1, 1): tube([(0, -.17, 0), (.12 * s, -.2, .07), (.17 * s, -.19, 0), (.03 * s, -.17, -.01)], .018, m['son'], res=1); tube([(0, -.17, 0), (.05 * s, -.19, -.12), (.08 * s, -.18, -.24)], .018, m['son'], res=1)
@art('hoaloc', 260, 1)
def hoaloc(m):   # bông mai năm cánh, nhặt dọc đường
    khuc('a'); K = P('sang_mai', '#ffc21e', .4)
    for i in range(5): t = R(72 * i + 90); ball((.19 * math.cos(t), 0, .19 * math.sin(t)), (.155, .05, .155), K, seg=9)
    ball((0, 0, 0), (.09, .09, .09), m['cam'], seg=8)
    for i in range(5): t = R(72 * i + 54); ball((.1 * math.cos(t), -.06, .1 * math.sin(t)), .022, m['son'], seg=5)
@art('lan', 7600, .7)
def lan(m):   # con lân: đầu, hàm, thân vải, bốn chân
    S = m['son']; G = m['vang']; W = m['trang']; K = P('longlan', '#fff4e0', .8); D = m['den']; C2 = P('lancam', '#ff8a1e', .5); X = P('lanxanh', '#0f9a6a', .45)
    khuc('dau', (0, -1.25, 1.35))
    blob(lambda d: V((d.x * .78, d.y * .66 - 1.62, d.z * .62 + 1.72)), '#d8181c', paint('lan', .4, .1, 0), sub=4)
    for i in range(16): t = R(180 * i / 15); ball((.8 * math.cos(t), -1.34, 1.72 + .72 * math.sin(t)), (.15, .14, .15), K, seg=8)
    for s in (-1, 1):
        ball((.36 * s, -2.12, 1.92), (.24, .13, .25), W, seg=16); ball((.36 * s, -2.22, 1.92), (.15, .08, .16), D, seg=12); ball((.31 * s, -2.29, 1.98), .045, W, seg=8)
        ring((.36 * s, -2.12, 1.92), .25, .035, G, rot=(90, 0, 0), n=18); tube([(.12 * s, -2.12, 2.18), (.36 * s, -2.12, 2.3), (.62 * s, -1.98, 2.16)], .07, K, taper=[.7, 1.2, .5], res=2)
        ball((.6 * s, -1.98, 1.6), (.13, .08, .13), G, seg=10); q = empty((.72 * s, -1.4, 2.12), (0, 30 * s, 0)); blob(lambda d: V((d.x * .2, d.y * .09, d.z * .3 + .16)), '#ff8a1e', paint('lancam', .5, .1, 0), parent=q, sub=2)
        tube([(.7 * s, -1.7, 1.5), (.86 * s, -1.75, 1.3), (.8 * s, -1.78, 1.08)], .06, K, taper=[1, 1, .3], res=1)
    ball((0, -2.3, 1.68), (.2, .12, .13), G, seg=12); [ball((.08 * s, -2.4, 1.66), .035, D, seg=6) for s in (-1, 1)]
    tube([(0, -1.7, 2.3), (0, -1.78, 2.6), (0, -1.66, 2.84)], .11, G, taper=[1.3, .9, .3], res=2); ball((0, -2.08, 2.28), (.13, .06, .13), P('guong', '#dff6ff', .1), seg=14); ring((0, -2.08, 2.28), .14, .025, G, rot=(90, 0, 0), n=16)
    for i in range(3): tube([(-.5 + i * .5, -1.5, 2.28), (-.52 + i * .52, -1.42, 2.46)], .05, X, res=1); ball((-.52 + i * .52, -1.42, 2.5), .075, (S, G, S)[i], seg=8)
    tube([(-.52, -2.06, 1.5), (0, -2.26, 1.48), (.52, -2.06, 1.5)], .07, K, res=2); [box((-.36 + i * .12, -2.2 + abs(i - 3) * .03, 1.41), (.09, .04, .09), W, bev=0) for i in range(7)]
    khuc('ham', (0, -1.6, 1.34))
    blob(lambda d: V((d.x * .56, d.y * .42 - 1.78, d.z * .13 + 1.22)), '#b01016', paint('lan', .4, .1, 0), sub=3); ball((0, -1.95, 1.3), (.26, .24, .05), P('luoilan', '#ff8f9e', .4), seg=10); tube([(-.5, -1.86, 1.28), (0, -2.2, 1.28), (.5, -1.86, 1.28)], .06, K, res=2); [box((-.3 + i * .12, -2.12 + abs(i - 2.5) * .035, 1.34), (.08, .04, .07), W, bev=0) for i in range(6)]
    for i in range(5): tube([(-.24 + i * .12, -2.08, 1.16), (-.24 + i * .12, -2.1, .92 - .06 * (i % 2))], .045, K, taper=[1, .4], res=1)
    khuc('than', (0, -.2, 1.2))
    n, b = 13, 15; vs, fs = [], []   # tấm vải lưng: vòm gập nếp, viền lông
    for i in range(n):
        t = i / (n - 1); y = -1.35 + 2.75 * t; h = 1.42 + .2 * math.sin(t * math.pi) + .05 * (i % 2); w = .66 + .05 * math.sin(t * 3.14) - .16 * max(0, t - .8) * 5 * .5
        for j in range(b): a = math.pi * j / (b - 1); vs.append((w * math.cos(a) * 1.04, y, .62 + (h - .62) * math.sin(a) ** .72))
    for i in range(n - 1):
        for j in range(b - 1): fs.append((i * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j))
    for k, mt in enumerate((S, C2, G)): luoi(vs, [f for q, f in enumerate(fs) if (q // (b - 1)) % 3 == k], mt)
    for s in (-1, 1):
        for i in range(n * 2 - 1): t = i / (n * 2 - 2); ball((s * (.69 + .05 * math.sin(t * 3.14)), -1.35 + 2.75 * t, .6), (.07, .08, .09), K, seg=6)
    for i in range(1, n, 2): t = i / (n - 1); ball((0, -1.35 + 2.75 * t, 1.5 + .2 * math.sin(t * math.pi)), (.09, .09, .07), X, seg=8)
    khuc('duoi', (0, 1.35, 1.2)); tube([(0, 1.35, 1.25), (0, 1.62, 1.45), (0, 1.7, 1.8), (0, 1.52, 2.05)], .1, S, taper=[1.2, 1, .8, .6], res=2); ball((0, 1.5, 2.12), (.17, .15, .2), K, seg=10)
    for k, (s, y) in enumerate(((-1, -.95), (1, -.95), (-1, .95), (1, .95))):
        khuc('c%d' % k, (.3 * s, y, .72)); tube([(.3 * s, y, .8), (.32 * s, y, .45), (.32 * s, y, .2)], .17, G, taper=[1.1, 1.15, .9], res=2); ring((.32 * s, y, .24), .17, .05, K, n=12); ball((.32 * s, y - .08, .09), (.15, .24, .1), S, seg=10)
