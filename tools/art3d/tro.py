# Hình 3D cho các trò chơi (quả, con bầu cua, đồ Tết, họ hàng). Dựng bằng Blender (pip install bpy):
#   python3 tro.py <thư mục ra> [tên ...]   rồi  python3 tro-webp.py <thư mục ra>
import sys, os, math, time, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from chitiet import datvang, go, M2, baolixi, xu, bong, tua
from mathutils import noise

ART = {}
FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
FACE = [True]
def art(name, size=400, scale=2.9, center=(0, 0, .12), tilt=8):
    def wrap_(fn):
        ART[name] = (fn, size, scale, center, tilt); return fn
    return wrap_

def fruit(name, size):
    """mỗi quả ra hai ảnh: q-* có mặt cười cho Gộp quả, h-* không mặt cho mâm ngũ quả"""
    def wrap_(fn):
        art('q-' + name, size)(fn); art('h-' + name, 360)(fn); return fn
    return wrap_

def lin(h): return srgb(h)
def mix(a, b, t):
    t = min(1, max(0, t)); return tuple(a[i] * (1 - t) + b[i] * t for i in range(4))
def paint(name, rough=.32, coat=.6, sss=.12, bump=None, emit=0):
    """vật liệu lấy màu từ từng đỉnh, để quả có chuyển màu và vân thật"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = mat(name, '#ffffff', rough, coat=coat, sss=sss, bump=bump); nt = m.node_tree; b = nt.nodes['Principled BSDF']
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'c'; nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
    if emit: nt.links.new(a.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    return m
def blob(shape, colour, m, loc=(0, 0, 0), parent=None, rot=(0, 0, 0), sub=6):
    """mặt cầu nặn lại: shape(d) trả toạ độ điểm theo hướng d, colour(d) trả màu"""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    cols = []
    for v in bm.verts:
        d = v.co.normalized().copy(); cols.append(colour(d) if callable(colour) else lin(colour)); v.co = shape(d)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols): at.data[i].color = c
    o = bpy.data.objects.new('b', me); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [R(a) for a in rot]
    if parent: o.parent = parent
    return o
def oval(sx=1, sy=1, sz=1): return lambda d: Vector((d.x * sx, d.y * sy, d.z * sz))
def leaf(loc, length, width, ang, m=None, lean=0, parent=None): return la_gan(loc, length, width, ang, parent, lean=lean)
def stem(loc, h=.28, bend=.08, r=.065, col='#5a3315'):
    x, y, z = loc
    tube([(x, y, z - .08), (x + bend * .3, y, z + h * .5), (x + bend, y, z + h)], r, mat('cuong' + col, col, .6, bump=(18, .5)))
def face(shape, z=0.0, gap=.30, size=1.0, mood='vui', x=0.0, dark='#2a0f0a'):
    """mắt, má, miệng dán theo mặt trước của quả"""
    if not FACE[0]: return
    def on(px, pz, out=.0):
        y = -math.sqrt(max(.05, 1 - px * px - pz * pz)); d = Vector((px, y, pz)).normalized()
        for _ in range(12):
            p = shape(d); d = Vector((d.x + (px - p.x) * .7, d.y, d.z + (pz - p.z) * .7)).normalized()
        p = shape(d); return Vector((p.x, p.y - out, p.z))
    eye = mat('mat', dark, .08, coat=1); white = mat('dom', '#ffffff', .2, emit=1.2); pink = mat('ma', '#ff6f8a', .55, sss=.3)
    for s in (-1, 1):
        px = x + s * gap * size; p = on(px, z)
        if mood == 'nham': tube([on(px + dx * .11 * size, z + dz * .07 * size, .03) for dx, dz in ((-1, 0), (0, 1), (1, 0))], .028 * size, eye)
        else:
            ball(p, (.088 * size, .07 * size, .118 * size), eye); ball(p + Vector((.028 * size, -.07 * size, .042 * size)), .031 * size, white, seg=16)
            ball(p + Vector((-.028 * size, -.066 * size, -.038 * size)), .014 * size, white, seg=10)
        ball(on(x + s * (gap + .19) * size, z - .16 * size, -.005), (.11 * size, .025, .062 * size), pink, rot=(0, 0, s * 25))
    w = .13 * size; tube([on(x + dx * w, z - (.14 + .09 * (1 - dx * dx)) * size, .025) for dx in (-1, -.6, 0, .6, 1)], .027 * size, eye)

# ---------- Quả ----------
def speck(d, scale, th):
    return noise.noise(d * scale) > th
@fruit('hatdua', 280)
def hatdua(m):
    def shape(d):
        t = (d.z + 1) / 2; k = 1 - .62 * t ** 2.4
        return Vector((d.x * .78 * k * 1.02, d.y * .46 * k, d.z * 1.02))
    blob(shape, lambda d: mix(mix(lin('#8c0710'), lin('#f0242a'), (d.z * .4 + .6) * (1 - abs(d.x) ** 3 * .6)), lin('#ffd98a'), (abs(d.x) - .9) * 6), paint('hd', .2, 1, 0))
    face(shape, -.22, .24, .9)
@fruit('sung', 280)
def sung(m):
    s = lambda d: Vector((d.x * 1.0, d.y * .92, d.z * (.96 if d.z < 0 else .96)))
    def shape(d):
        t = d.z; k = 1 - max(0, t - .1) ** 1.3 * .42
        return Vector((d.x * k * 1.02, d.y * .92 * k, d.z * (1 + .08 * max(0, d.z)) * .98))
    blob(shape, lambda d: mix(mix(lin('#8a1f4e'), lin('#c2475c'), d.z + .8), mix(lin('#8fae2a'), lin('#d3dc62'), d.z), d.z * 1.1 + .75 + .5 * noise.noise(d * 2.4)) if not speck(d, 9, .5) else lin('#f3d9a0'), paint('sg', .38, .4, .25))
    stem((0, 0, .93), .22, .1, .08, '#4d5a1a'); leaf((.1, 0, 1.02), .62, .24, -18)
    face(shape, -.08, .29)
def citrus(shape, lo, hi, pit, name):
    blob(shape, lambda d: mix(lin(lo), lin(hi), d.z * .55 + .5) if not speck(d, 17, .45) else mix(lin(lo), lin(pit), .6), paint(name, .3, .7, .2, bump=(16, .28)))
@fruit('cam', 320)
def cam_(m):
    shape = lambda d: Vector((d.x, d.y * .96, d.z * .95 - .06 * max(0, d.z - .9)))
    citrus(shape, '#e85d04', '#ffa416', '#a83d00', 'cm'); ball((0, 0, .9), (.11, .11, .05), mat('num1', '#4d6b14', .6))
    stem((0, 0, .9), .2, .05, .055, '#4d5a1a'); leaf((.05, 0, .98), .72, .28, -22); face(shape, -.06, .29)
@fruit('hong', 320)
def hong(m):
    def shape(d):
        lobe = 1 + .035 * math.cos(4 * math.atan2(d.y, d.x) + .7854) * (1 - abs(d.z))
        return Vector((d.x * 1.05 * lobe, d.y * .98 * lobe, d.z * .9))
    blob(shape, lambda d: mix(lin('#b80d10'), lin('#ff5a12'), d.z * .6 + .42 + .15 * noise.noise(d * 1.7)), paint('hg', .18, 1, .25))
    sep = mat('dai', '#4b7a1e', .5, bump=(14, .4))
    for i in range(4):
        a = R(90 * i + 45)
        blob(lambda d: Vector((d.x * .46 * (1 - max(0, d.x) * .25), d.y * .25 * (1 - max(0, d.x) * .85), d.z * .07)), lambda d: mix(lin('#2f5a10'), lin('#8ab83a'), d.x * .5 + .5), paint('lv', .5, .3, 0),
             loc=(math.cos(a) * .36, math.sin(a) * .36, .89), rot=(-14 * math.sin(a), 14 * math.cos(a), 90 * i + 45), sub=4)
    stem((0, 0, .9), .24, .08, .08); face(shape, -.06, .30)
@fruit('xoai', 400)
def xoai(m):
    def shape(d):
        x = d.x * (1.02 + .05 * d.z); z = d.z * (.98 - .1 * max(0, d.x)) - .08 * d.x * d.x + .05
        return Vector((x + .1 * d.z * d.z, d.y * .86, z))
    blob(shape, lambda d: mix(mix(lin('#ffb000'), lin('#ffdf2e'), d.z * -.4 + .6), lin('#e8361a'), (d.x * .5 + d.z * .9 - .38 + .25 * noise.noise(d * 2.2)) * 1.6), paint('xo', .24, .85, .3, bump=(30, .05)))
    stem((-.12, 0, .95), .24, .09); leaf((-.08, 0, 1.05), .82, .3, -14); face(shape, -.1, .29)
@fruit('mangcau', 400)
def mangcau(m):
    pts = []
    n = 110
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996
        pts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    def near(d):
        a, b = sorted((d - p).length for p in pts)[:2]; return a, b
    def shape(d):
        a, b = near(d); k = .93 + .11 * max(0, 1 - (a / (b + 1e-6)) ** 2.2)
        front = 1 - max(0, -d.y - .62) * .16 / .38  # mặt trước phẳng bớt để đặt mặt cười
        return Vector((d.x * k, d.y * k * .95 * front, d.z * k * .98))
    blob(shape, lambda d: mix(lin('#3c6b12'), lin('#b7dc58'), (near(d)[1] - near(d)[0]) * 4.2), paint('mc', .45, .35, .2), sub=6)
    stem((0, 0, .95), .22, .06, .08); leaf((.06, 0, 1.02), .7, .27, -20); face(shape, -.1, .31, 1.05)
@fruit('thanhlong', 400)
def thanhlong(m):
    shape = oval(.97, .93, 1.0)
    blob(shape, lambda d: mix(lin('#c2105c'), lin('#ff3d8b'), d.z * .3 + .55 + .3 * noise.noise(d * 3)), paint('tl2', .28, .8, .25))
    random.seed(4)
    for i in range(34):
        z = 1 - 2 * (i + .5) / 34; a = i * 2.39996; r = math.sqrt(1 - z * z); d = Vector((r * math.cos(a), r * math.sin(a), z))
        if d.y < -.55 and abs(d.z + .12) < .5 and abs(d.x) < .66: continue
        p = shape(d); out = p.normalized(); up = (Vector((0, 0, 1)) - out * out.z).normalized() if abs(out.z) < .95 else Vector((1, 0, 0))
        L_ = .46 + random.random() * .2; side = out.cross(up).normalized()
        def scale_(e, p=p, out=out, up=up, side=side, L_=L_):
            u = (e.z + 1) / 2; w = (1 - u) ** .7 * .2 * min(1, u * 5 + .35)
            return p - out * .09 + (out * (.16 + .3 * u * u) + up * u * .95) * L_ + side * e.x * w + out * e.y * .045 * (1 - u)
        blob(scale_, lambda e: mix(mix(lin('#d91a68'), lin('#ff5c9c'), e.z + .6), lin('#7fbe25'), e.z * 3 - .9), paint('vay', .34, .6, .2), sub=4)
    face(shape, -.12, .30, 1.05)
@fruit('buoi', 400)
def buoi(m):
    def shape(d):
        k = 1 - .2 * max(0, d.z) ** 1.5
        return Vector((d.x * 1.02 * k, d.y * .96 * k, d.z * (1 + .1 * max(0, d.z) ** 3) - .03))
    citrus(shape, '#8fbf1f', '#e6ee5c', '#5c7a0a', 'bu'); stem((0, 0, 1.0), .2, .07, .085, '#4d5a1a'); leaf((.04, 0, 1.08), .85, .32, -12); leaf((-.04, .1, 1.08), .6, .24, 196)
    face(shape, -.18, .30, 1.05)
@fruit('dua', 400)
def dua(m):
    def shape(d):
        ridge = 1 + .022 * math.cos(3 * math.atan2(d.y, d.x) + 1.5708) * (1 - d.z * d.z)
        return Vector((d.x * ridge, d.y * .96 * ridge, d.z * (1 - .05 * max(0, d.z) ** 2)))
    blob(shape, lambda d: mix(mix(lin('#2f7a22'), lin('#86c43a'), d.z * .5 + .5 + .25 * noise.noise(d * 2.6)), lin('#a5642a'), (noise.noise(d * 5) - .35) * 2), paint('du2', .2, 1, .15, bump=(24, .08)))
    for i in range(3):
        a = R(120 * i + 90)
        blob(lambda d: Vector((d.x * .34, d.y * .3 * (1 - abs(d.x) * .4), d.z * .1)), lambda d: mix(lin('#7a4a12'), lin('#c9b04a'), d.x * -.5 + .5), paint('nap', .5, .3, 0),
             loc=(math.cos(a) * .22, math.sin(a) * .22, .93), rot=(-22 * math.sin(a), 22 * math.cos(a), 120 * i + 90), sub=4)
    stem((0, 0, .98), .22, .07, .09); face(shape, -.1, .31, 1.05)
@fruit('duahau', 400)
def duahau(m):
    shape = lambda d: Vector((d.x, d.y * .96, d.z * .98))
    def colour(d):
        a = math.atan2(d.x, -d.y) + .13 * noise.noise(d * 6) + .07 * noise.noise(d * 14)
        stripe = abs(math.sin(a * 6.0))
        return mix(lin('#2f8f2b'), lin('#0a3d14'), (stripe - .62) * 5)
    blob(shape, colour, paint('dh', .16, 1, .08), sub=7)
    stem((0, 0, .95), .2, -.12, .07, '#4f6b1c'); tube([(-.12, 0, 1.13), (-.28, 0, 1.2), (-.36, 0, 1.1), (-.28, 0, 1.04)], .025, mat('ta', '#4f6b1c', .5))
    face(shape, .02, .31, 1.05)
    # miếng giấy đỏ chữ phúc dán dưới bụng
    q = empty((0, -.9, -.56), (-32, 45, 0), 1)
    box((0, 0, 0), (.34, .06, .34), mat('giay', '#d81a20', .5, coat=.2), q, bev=.02); box((0, -.035, 0), (.2, .02, .045), m['gold'], q, bev=.008, seg=2); box((0, -.035, 0), (.045, .02, .2), m['gold'], q, bev=.008, seg=2)

# ---------- Quả trên mâm ngũ quả ----------
def flat_leaf(p0, d, L_, w, th, m, c1, c2):
    d = Vector(d).normalized(); side = d.cross(Vector((0, -1, 0))).normalized()
    def shape(e):
        u = (e.x + 1) / 2; k = math.sin(math.pi * min(.999, max(.001, u))) ** .8
        return Vector(p0) + d * u * L_ + side * e.z * w * k + Vector((0, e.y * th, 0))
    blob(shape, lambda e: mix(lin(c1), lin(c2), (e.z + 1) / 2), m, sub=4)
@art('h-chuoi', 360, 3.0, (0, 0, 0))
def chuoi(m):
    skin = mat('chuoi', '#8fbf22', .28, coat=.7, sss=.25); tipm = mat('dau_chuoi', '#4a3a12', .5)
    for row, (z0, y0, col) in enumerate(((.15, .3, '#6f9a18'), (0, 0, '#9ccc28'))):
        sk = mat('chuoi%d' % row, col, .28, coat=.7, sss=.25)
        for i, a in enumerate((-2, -1, 0, 1, 2)):
            x = a * .27; fan = a * .23 + (row - 1) * .06
            pts = [(x * .5, y0, .85 + z0), (x * 1.2 + fan * .2, y0 - .25, .35 + z0), (x * 1.7 + fan * .4, y0 - .3, -.3 + z0), (x * 1.75 + fan * .6, y0 - .1, -.78 + z0 + abs(a) * .1)]
            tube(pts, .2, sk, None, taper=[.55, 1, 1.02, .62]); ball(pts[-1], (.11, .11, .09), tipm)
    cyl((0, .1, 1.05), .44, .36, mat('cui', '#6b7a1a', .55, bump=(16, .5)), None, bev=.14)
@art('h-thom', 360, 3.2, (0, 0, .2))
def thom(m):
    pts = []
    for i in range(90):
        z = 1 - 2 * (i + .5) / 90; r = math.sqrt(1 - z * z); t = i * 2.39996; pts.append(Vector((r * math.cos(t), r * math.sin(t), z)))
    near = lambda d: sorted((d - p).length for p in pts)[:2]
    def shape(d):
        a, b = near(d); k = .95 + .1 * max(0, 1 - (a / (b + 1e-6)) ** 2.2)
        return Vector((d.x * .78 * k, d.y * .76 * k, d.z * .98 * k - .15))
    blob(shape, lambda d: mix(lin('#8a4a05'), lin('#ffc927'), (near(d)[1] - near(d)[0]) * 5.5), paint('th', .34, .5, .2))
    for k in range(17):
        a = R(k * 137.5); tilt = .2 + (k % 3) * .28; L_ = 1.0 - (k % 3) * .14
        d = Vector((math.cos(a) * tilt, math.sin(a) * tilt * .7, 1)).normalized()
        tube([(0, 0, .65), Vector((0, 0, .72)) + d * L_ * .55, Vector((math.cos(a) * tilt * .25, 0, .72)) + d * L_], .12, mat('la_thom', '#2f8f3a', .4, coat=.4), None, taper=[1, .7, .05])
# ---------- Con vật bầu cua ----------
def eyes(pos, r=.11, iris='#1a0c08'):
    e = mat('mat', iris, .08, coat=1); w = mat('dom', '#ffffff', .2, emit=1.2)
    for p in pos:
        ball(p, (r, r * .8, r * 1.15), e); ball((p[0] + r * .3, p[1] - r * .75, p[2] + r * .4), r * .34, w, seg=16); ball((p[0] - r * .3, p[1] - r * .72, p[2] - r * .35), r * .16, w, seg=10)
def smile(x, y, z, w=.14, r=.028): tube([(x - w, y, z + .02), (x - w * .5, y - .02, z - .06), (x, y - .03, z - .08), (x + w * .5, y - .02, z - .06), (x + w, y, z + .02)], r, mat('mieng', '#3a120c', .3))
def cheek(x, y, z, r=.13):
    for s in (-1, 1): ball((s * x, y, z), (r, .04, r * .6), mat('ma', '#ff6f8a', .55, sss=.3), rot=(0, 0, s * 22))
def soft(name, col, rough=.4, **k): return mat(name, col, rough, coat=.4, sss=.25, **k)
@art('h-nai', 360, 3.1, (0, 0, .1))
def nai(m):
    fur = soft('nai', '#d9731f'); cream = soft('kem', '#ffeccb'); horn = mat('gac', '#7a4a24', .4, coat=.4)
    for s in (-1, 1):
        tube([(s * .24, 0, .6), (s * .45, 0, 1.0), (s * .72, 0, 1.3), (s * .78, 0, 1.55)], .085, horn, None, taper=[1.1, 1, .8, .35])
        tube([(s * .42, 0, .98), (s * .28, 0, 1.28), (s * .3, 0, 1.5)], .062, horn, None, taper=[1, .8, .35]); tube([(s * .66, 0, 1.22), (s * .98, 0, 1.3), (s * 1.12, 0, 1.46)], .058, horn, None, taper=[1, .75, .3])
        ball((s * .82, .05, .34), (.38, .12, .2), fur, rot=(0, s * -26, 0)); ball((s * .84, -.05, .34), (.26, .06, .12), soft('taihong', '#ff9aa8'), rot=(0, s * -26, 0))
    blob(lambda d: Vector((d.x * .66 * (1 - .25 * max(0, -d.z)), d.y * .6, d.z * .76)), lambda d: mix(lin('#c2620f'), lin('#ee9133'), d.z * .5 + .6), paint('dn', .45, .3, .2), loc=(0, 0, 0))
    ball((0, -.42, -.38), (.42, .34, .36), cream); ball((0, -.77, -.28), (.15, .1, .11), mat('mui', '#2a120c', .12, coat=1))
    smile(0, -.75, -.47, .11); eyes(((-.28, -.55, .06), (.28, -.55, .06))); cheek(.45, -.46, -.14)
    for x, z in ((0, .5), (-.17, .38), (.17, .38)): ball((x, -.55 + .0, z), (.07, .04, .07), cream)
@art('h-ga', 360, 3.0, (0, 0, 0))
def ga(m):
    body = soft('ga', '#ff8a14'); wing = soft('canh', '#e2340f'); red = soft('mao', '#e0141f'); beak = soft('mo', '#ffc21a', .28)
    for i, (c, a) in enumerate((('#0f6b52', 62), ('#1f9a70', 40), ('#1f56b8', 18))):
        tube([(.4, .25, -.25), (.9, .2, .15 + i * .12), (1.3, .2, .65 - i * .1), (1.2, .2, .35 - i * .25)], .17, soft('duoi%d' % i, c, .3), None, taper=[1.1, 1, .7, .1])
    ball((.15, 0, -.35), (.78, .66, .68), body); ball((-.28, -.1, .34), (.52, .48, .52), body); ball((-.1, -.3, -.55), (.4, .3, .3), soft('nguc', '#ffd23f'))
    for x, z, r in ((-.5, .86, .14), (-.28, .97, .18), (-.04, .88, .15)): ball((x, -.1, z), (r, .11, r * 1.15), red)
    for z, s in ((.28, 1), (.16, .8)): tube([(-.62, -.42, z), (-.88, -.5, z - .03), (-1.04, -.46, z - .09)], .13 * s, beak, None, taper=[1, .65, .05])
    ball((-.62, -.44, -.02), (.09, .08, .17), red); eyes(((-.42, -.56, .46), (-.1, -.57, .46)), .085)
    ball((.3, -.6, -.3), (.46, .16, .3), wing, rot=(0, 18, 0))
    for i in range(3): ball((.4 + .17 * i, -.68 + .02 * i, -.42 + .06 * i), (.24, .07, .09), soft('long', '#ffb21c'), rot=(0, 24 - 8 * i, 0))
    for x in (-.05, .42):
        tube([(x, -.1, -.95), (x, -.1, -1.22)], .055, beak)
        for dx in (-.16, .02, .18): tube([(x, -.1, -1.22), (x + dx, -.34, -1.26)], .045, beak)
@art('h-ca', 360, 3.0, (0, 0, 0))
def ca(m):
    fin = soft('vaycam', '#ff4a12', .3)
    for s in (1, -1): flat_leaf((.6, .1, 0), (1, 0, s * .75), .95, .3, .08, paint('duoica', .3, .6, .25), '#e82a0a', '#ffa01c')
    flat_leaf((-.35, .15, .55), (1, 0, .55), .95, .24, .07, paint('duoica', .3, .6, .25), '#e82a0a', '#ffa01c')
    flat_leaf((-.1, .15, -.55), (1, 0, -.75), .6, .2, .07, paint('duoica', .3, .6, .25), '#e82a0a', '#ffa01c')
    def shape(d): k = 1 - .3 * max(0, d.x) ** 2; return Vector((d.x * 1.0 - .12, d.y * .5 * k, d.z * .72 * k))
    def colour(d):
        u = d.x * 7; v = d.z * 6 + (int(math.floor(u)) % 2) * .5
        sc = math.hypot(u - math.floor(u) - .5, v - math.floor(v) - .5)
        base = mix(mix(lin('#ffcf4a'), lin('#ff7a0f'), d.z * 1.2 + .6), lin('#e8340c'), d.z - .45)
        return mix(base, lin('#ffd98a'), (sc - .46) * 9) if d.x > -.3 else base
    blob(shape, colour, paint('ca', .24, .9, .2), sub=7)
    for p in ((-.55, -.43, .16),):
        ball(p, (.24, .1, .24), mat('trang', '#ffffff', .2, coat=1)); eyes(((p[0] - .02, p[1] - .08, p[2]),), .13)
    tube([(-.34, -.46, .34), (-.22, -.5, 0), (-.34, -.46, -.34)], .035, fin)
    for z in (-.02, -.2): tube([(-1.0, -.2, z), (-1.09, -.24, z + (.04 if z > -.1 else -.04))], .06, soft('moi', '#ff5a6a'))
    flat_leaf((-.2, -.52, -.12), (1, 0, -.7), .55, .18, .06, paint('duoica', .3, .6, .25), '#e82a0a', '#ffb02c')
@art('h-cua', 360, 3.1, (0, 0, .05))
def cua(m):
    shell = soft('cua', '#e8260f', .26); light = soft('cua2', '#ff6a2a', .3); white = mat('trang', '#ffffff', .2, coat=1)
    for s in (-1, 1):
        for i, (z, ex) in enumerate(((-.12, 1.3), (-.34, 1.22), (-.55, 1.0))):
            tube([(s * .6, .15, z + .05), (s * (ex - .12), .1, z + .12 - i * .05), (s * (ex + .06), .05, z - .3 - i * .08)], .095, shell, None, taper=[1.1, .9, .2])
        tube([(s * .62, -.1, .0), (s * 1.12, -.15, .16), (s * 1.02, -.2, .62)], .14, shell, None, taper=[1.1, .85, .8])
        ball((s * 1.04, -.22, .85), (.34, .2, .3), shell, rot=(0, s * -20, 0))
        tube([(s * 1.14, -.24, .92), (s * 1.2, -.24, 1.22), (s * 1.0, -.24, 1.38)], .14, shell, None, taper=[1.15, .75, .08]); tube([(s * .86, -.24, .97), (s * .76, -.24, 1.18), (s * .85, -.24, 1.28)], .09, shell, None, taper=[1.1, .65, .08])
        tube([(s * .24, -.3, .28), (s * .28, -.34, .68)], .07, light); ball((s * .28, -.36, .76), (.19, .17, .2), white); eyes(((s * .27, -.52, .77),), .09)
    blob(lambda d: Vector((d.x * .92, d.y * .6, d.z * (.56 if d.z > 0 else .5) - .15)), lambda d: mix(lin('#b80f08'), lin('#ff4a1c'), d.z + .5 + .3 * noise.noise(d * 3)), paint('mai_cua', .2, 1, .2, bump=(18, .12)))
    ball((0, -.45, -.42), (.52, .22, .22), light); smile(0, -.66, -.2, .2, .034); cheek(.5, -.5, -.16)
@art('h-tom', 360, 3.0, (0, 0, .1))
def tom(m):
    shell = paint('vo', .24, .9, .3); leg = soft('chan', '#ff7a3a', .3)
    path = [(-.62, .58), (-.2, .62), (.2, .5), (.52, .24), (.66, -.1), (.55, -.42), (.3, -.62), (.02, -.68)]
    radii = [.46, .43, .39, .35, .3, .24, .19, .15]
    for i, ((x, z), r) in reversed(list(enumerate(zip(path, radii)))):
        blob(lambda d, r=r, x=x, z=z: Vector((x + d.x * r, d.y * r * .72 - .0, z + d.z * r)), lambda d, i=i: mix(mix(lin('#ff3c14'), lin('#ff8a4a'), -d.z * .7 + .4), lin('#ffd9b0'), (abs(d.x + d.z * .4) - .72) * 3) , shell, sub=4)
    for i in range(5):
        x, z = path[i]; tube([(x - .08, -.2, z - radii[i] * .8), (x - .22, -.3, z - radii[i] - .24), (x - .36, -.3, z - radii[i] - .3)], .045, leg, None, taper=[1, .8, .3])
    for a, c in ((-55, '#ff5a1c'), (-10, '#ff8a2a'), (-100, '#e8300c')): flat_leaf((.04, 0, -.68), (-math.cos(R(a)), 0, math.sin(R(a))), .52, .17, .06, paint('duoitom', .3, .6, .3), '#d8240a', c)
    for p1, p2 in (((-1.25, 1.15), (-1.15, .25)), ((-.85, 1.4), (-.15, 1.42))): tube([(-.9, -.15, .72), (p1[0], -.2, p1[1]), (p2[0], -.2, p2[1])], .03, leg, None, taper=[1.2, .8, .4])
    tube([(-.95, -.1, .66), (-1.3, -.1, .72)], .09, leg, None, taper=[1, .05])
    for x in (-.72, -.4): ball((x, -.3, .84), (.17, .14, .18), mat('trang', '#ffffff', .2, coat=1)); eyes(((x - .01, -.43, .85),), .085)
    smile(-.55, -.37, .48, .12); cheek_ = ball((-.2, -.34, .55), (.1, .04, .06), mat('ma', '#ff6f8a', .55))
# ---------- Đồ Tết ----------
@art('h-lua', 360, 2.9, (0, 0, .15))
def lua(m):
    for k, (s, col, col2, y) in enumerate(((1.0, '#d81208', '#ff6a12', .2), (.66, '#ff6a00', '#ffc21a', -.35), (.36, '#ffc21a', '#fff6b0', -.7))):
        def shape(d, s=s, y=y):
            t = min(1, max(0, (d.z + 1) / 2)); h = max(1e-4, math.sqrt(max(0, 1 - d.z * d.z)))
            w = 2.15 * t ** .5 * (1 - t) ** .95; sway = math.sin(t * 4.2) * .24 * t ** 1.3
            return Vector(((d.x / h * w + sway) * s, y + d.y / h * w * .45 * s, -1.05 + t * 2.4 * s + (1 - s) * .12))
        blob(shape, lambda d, c=col, c2=col2: mix(lin(c2), lin(c), d.z * .7 + .5), paint('lua%d' % k, .3, .5, .2, emit=.55), sub=6)
@art('h-denlong', 360, 3.7, (0, 0, -.1))
def denlong(m): m['paper'] = mat('giayden', '#c90a12', .35, coat=.5, emit=.35, emitcol='#ff2408'); lantern(m, None, (0, 0, .15), 1.15, (0, 0, 0))
@art('h-non', 360, 2.9, (0, 0, -.05))
def non(m):
    straw = paint('lacoi', .4, .4, .15)
    bm = bmesh.new(); n = 96; rows = 18; top = bm.verts.new((0, 0, .85)); rings = []
    for j in range(1, rows + 1):
        r = 1.3 * j / rows; z = .85 - 1.15 * (j / rows) ** 1.08; rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z)) for i in range(n)])
    for i in range(n): bm.faces.new((top, rings[0][i], rings[0][(i + 1) % n]))
    for a, b in zip(rings, rings[1:]):
        for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('non'); bm.to_mesh(me); bm.free(); me.materials.append(mat('nonla', '#ecd294', .45, coat=.3, bump=(40, .25)))
    q = empty((0, 0, 0), (-12, 0, 0), 1); o = bpy.data.objects.new('non', me); bpy.context.collection.objects.link(o); o.parent = q
    for j in range(2, rows + 1, 2): torus((0, 0, .85 - 1.15 * (j / rows) ** 1.08 + .008), 1.3 * j / rows, .012, mat('vong', '#b88a4a', .5), q)
    torus((0, 0, -.3), 1.3, .035, mat('vanh', '#a8702c', .4), q)
    tube([(-.75, -.5, -.36), (-.4, -.95, -1.0), (0, -1.05, -1.13), (.4, -.95, -1.0), (.75, -.5, -.36)], .06, m['red'], q)
@art('h-lon', 360, 3.0, (0, 0, .05))
def lon(m):
    pig = soft('heo', '#ff93a6', .38); dark = soft('heodam', '#e8557a', .35)
    for s in (-1, 1):
        tube([(s * .5, 0, .6), (s * .9, -.05, 1.02), (s * 1.0, -.15, .7)], .24, pig, None, taper=[1.15, .9, .1])
        ball((s * .8, -.2, .84), (.12, .05, .18), dark, rot=(0, s * 35, 0))
    ball((0, 0, -.05), (1.05, .82, .9), pig); ball((0, -.74, -.2), (.46, .24, .34), soft('mui_heo', '#ff7391', .3))
    for s in (-1, 1): ball((s * .16, -.97, -.2), (.08, .04, .13), mat('lo', '#7a1a30', .4))
    eyes(((-.42, -.72, .26), (.42, -.72, .26)), .12); cheek(.66, -.62, -.18, .16); smile(0, -.77, -.66, .2, .035)
# ---------- Đồ Tết nhiều chi tiết: hoa văn dát vàng lấy từ chitiet.py (chạy hoavan.py trước để có mặt nạ) ----------
def la_gan(loc, length, width, ang, parent=None, c1='#14602a', c2='#4fbf4a', lean=0, tw=0):
    """lá có gân phụ, mép gợn"""
    q = empty(loc, (lean, ang, tw), 1, parent)
    w_ = lambda x: math.sin(math.pi * min(.999, max(.001, x))) ** .8 * width * (1 - .25 * x)
    def shape(d):
        x = (d.x + 1) / 2; w = w_(x) * (1 + .035 * math.sin(x * 46)); v = abs(d.z)
        return Vector((x * length, d.y * .035 - v * .10 * w + .035 * math.cos((x * length - v * w * .7) * 24 / length) * min(1, v * 3) * width, d.z * w + math.sin(x * math.pi) * .08 * length))
    blob(shape, lambda d: mix(mix(lin(c1), lin(c2), (d.z + 1) / 2 * .7 + .15), lin('#a8e070'), max(0, math.cos(((d.x + 1) / 2 * length - abs(d.z) * width * .7) * 24 / length)) ** 6 * .55 * min(1, (1 - abs(d.z)) * 3)), paint('plg', .3, .7, .12), parent=q, sub=6)
    mid = lambda x: math.sin(x * math.pi) * .08 * length
    tube([(x * length, -.05, mid(x)) for x in (.0, .3, .6, .93)], .02 * max(.6, length / 1.6), mat('gan', '#b6ea82', .4), q, taper=[1.3, 1, .7, .2]); return q
@art('h-la', 360, 2.8, (0, 0, 0))
def la_(m):
    la_gan((-.95, 0, -.95), 2.6, 1.0, -45); tube([(-.92, .02, -.92), (-1.1, .02, -1.16)], .05, mat('cuong_la', '#5f9a30', .5), None, taper=[.7, 1.2])
    for x, z, r in ((.1, -.12, .085), (-.28, .22, .06), (.42, .5, .07)): ball((x, -.13, z), (r, r * .55, r * 1.1), mat('suong', '#dff6ff', .02, coat=1, trans=.7))
@art('h-dudu', 360, 3.2, (.02, 0, .15))
def dudu(m):
    def than(k0=1): return lambda d: Vector((d.x * (.62 + .3 * (1 - (d.z + 1) / 2) ** .8 + .04) * k0, d.y * (.62 + .3 * (1 - (d.z + 1) / 2) ** .8 + .04) * k0, d.z * 1.08 * k0))
    a = empty((-.32, .3, .1), (0, -10, 0), .96)
    def col(d):
        c = mix(lin('#e85d04'), lin('#ffb627'), d.z * .2 + .5) if d.z < .3 else mix(lin('#ff9f1c'), lin('#5f961f'), (d.z - .3) * 2.2)
        return mix(c, lin('#7aa52a'), max(0, noise.noise(d * 3.2) - .12) * 1.5)
    blob(than(), col, paint('dd', .22, .85, .25), parent=a)
    for k in range(5): ball((.07 * math.cos(R(72 * k)), -.05 + .07 * math.sin(R(72 * k)), 1.09), (.07, .07, .05), mat('dai_dd', '#4d5a1a', .6), a)
    tube([(0, 0, 1.05), (.02, 0, 1.2), (.1, 0, 1.3)], .07, mat('cuong_dd', '#5b6a22', .6, bump=(18, .5)), a); la_gan((.04, 0, 1.2), .8, .28, -14, a)
    b = empty((.48, -.52, -.28), (0, 22, 8), .82)
    blob(lambda d: Vector((than()(d).x, max(-.02, than()(d).y), than()(d).z)), lambda d: lin('#f58a12'), paint('dd2', .3, .6, .25), parent=b)
    blob(lambda d: Vector((d.x * .80 * (.72 + .28 * (1 - d.z) / 2), -.03 + d.y * .03, d.z * .98)), lambda d: mix(lin('#ff6a1a'), lin('#ffb347'), math.hypot(d.x, d.z) ** 3), paint('ruot_dd', .25, .8, .4), parent=b)
    blob(lambda d: Vector((d.x * .36 * (.75 + .25 * (1 - d.z) / 2), -.065 + d.y * .02, d.z * .66 - .04)), lambda d: mix(lin('#c23a08'), lin('#f0701a'), math.hypot(d.x, d.z)), paint('long_dd', .3, .8, .3), parent=b)
    rnd = random.Random(3); den = mat('hat_dd', '#1a1410', .06, coat=1)
    for k in range(26):
        t = R(k * 137.5); r = math.sqrt((k + .5) / 26); ball((.29 * r * math.cos(t), -.11 - rnd.random() * .03, .58 * r * math.sin(t) - .05), (.062, .055, .072), den, b, seg=20)
@art('h-phatthu', 360, 3.0, (0, 0, .05))
def phatthu(m):
    skin = paint('pt', .3, .65, .28, bump=(16, .45)); vang_ = lambda d: mix(lin('#d99400'), lin('#ffd21f'), d.z + .6 + noise.noise(d * 5) * .3)
    blob(lambda d: Vector((d.x * .74, d.y * .58, d.z * .64 - .42)) * (1 + .03 * math.cos(math.atan2(d.y, d.x) * 9)), vang_, skin)
    def ngon(x, y, h, r, cong, col):
        tube([(x * .6, y * .4, -.5), (x, y - .02, .02), (x * 1.2, y - .04, h * .55), (x * (1.2 - cong), y - .02 - cong * .3, h * .95)], r, mat('ngon_pt' + col, col, .3, coat=.6, sss=.25, bump=(20, .4)), None, taper=[1.15, 1, .82, .2]); ball((x * (1.2 - cong), y - .02 - cong * .3, h * .95), .035, mat('mong_pt', '#8a7a1a', .5), seg=12)
    for i, (x, h) in enumerate(((-.62, .72), (-.34, 1.02), (.0, 1.16), (.36, 1.0), (.62, .7))): ngon(x, .22, h, .17, .1, '#f0a80c')
    for i, (x, h) in enumerate(((-.5, .78), (-.2, 1.08), (.14, 1.22), (.44, .9))): ngon(x, -.16, h, .17, .22 - i * .04, '#ffc41a')
    for i, (x, h) in enumerate(((-.3, .5), (.06, .66), (.34, .46))): ngon(x, -.42, h, .15, .3, '#ffd23a')
    tube([(0, 0, -.98), (.02, 0, -1.16)], .1, mat('cuong_pt', '#5a7a1a', .6, bump=(18, .5))); la_gan((.2, -.2, -.92), 1.0, .32, 14); la_gan((-.2, -.1, -.95), .85, .28, 168)
@art('h-bau', 360, 2.95, (0, 0, .1))
def bau(m):
    skin = paint('bau', .2, .95, .3)
    colour = lambda d: mix(mix(lin('#c97400'), lin('#ffcf2a'), d.z * .5 + .55), lin('#fff2a0'), max(0, noise.noise(d * 3.5)) * .9 + .12 * (math.cos(math.atan2(d.y, d.x) * 10) > .93))
    blob(lambda d: Vector((d.x * .88, d.y * .8, d.z * .72 - .38)) , colour, skin); blob(lambda d: Vector((d.x * .5, d.y * .46, d.z * .52 + .5)), colour, skin)
    cyl((0, 0, .17), .34, .34, mat('eo', '#f0b012', .25, coat=.8, sss=.2), None, bev=.1)
    for z, r in ((.12, .37), (.2, .36)): torus((0, 0, z), r, .045, m['red'])
    s = empty((0, -.79, -.36), (4, 0, 0), 1); cyl((0, 0, 0), .33, .045, m['gold'], s, rot=(90, 0, 0), bev=.015); cyl((0, -.02, 0), .285, .04, m['red'], s, rot=(90, 0, 0), bev=.008); torus((0, -.045, 0), .25, .012, m['gold'], s, rot=(90, 0, 0)); text('PHÚC', FONT, .17, .014, .005, m['gold'], s, loc=(0, -.05, 0))
    q = empty((.1, -.4, .16), (0, 0, 0), 1)
    for k in (-1, 1): tube([(0, 0, 0), (k * .16, -.05, .13), (k * .31, -.05, .05), (k * .2, -.05, -.06), (0, 0, 0)], .042, m['red'], q)
    ball((0, -.05, .01), .075, m['gold'], q); tube([(.02, -.05, 0), (.34, -.26, -.12), (.62, -.36, -.2)], .025, m['red'], q); tua(m, q, (.64, -.38, -.28), .5, 'red')
    stem((0, 0, 1.0), .3, .12, .085, '#3f6a14'); la_gan((.1, 0, 1.12), .85, .34, -6); la_gan((.0, .1, 1.08), .6, .24, 200)
    tube([(.04 + .13 * math.cos(t) * (1 - t / 22) - .3 * t / 12, -.05, 1.24 + .1 * math.sin(t) + t * .012) for t in (i * .55 for i in range(20))], .02, mat('ta', '#5f9b2c', .5))
@art('h-lixi', 360, 3.3, (0, 0, -.02))
def lixi_(m):
    baolixi(m, None, (.3, .3, .08), (0, 14, 6), 1.62, i=3); baolixi(m, None, (-.12, -.1, .04), (0, -9, 8), 1.72, i=0, sign='LỘC', font=FONT, day=False)
    for x, y, z, r, a in ((-1.0, -.5, -.92, .3, 20), (.92, -.6, -.98, .36, -18), (.45, -.75, -1.2, .22, 8)): xu(m, None, (x, y, z), (72, a, 0), r)
    bong(m, None, (.98, -.4, .98), (0, 20, 0), .28, 'mai')
def hoa_(m, kind):
    la_gan((.3, .3, -.42), 1.0, .34, 30); la_gan((-.3, .3, -.4), .95, .32, 148); bong(m, None, (0, 0, .04), (0, 0, 0), 1.08, kind)
@art('h-hoamai', 360, 2.9, (0, 0, 0))
def hoamai(m): hoa_(m, 'mai')
@art('h-hoadao', 360, 2.9, (0, 0, 0))
def hoadao(m): hoa_(m, 'dao')
@art('h-nen', 360, 3.1, (0, 0, .1))
def nen(m):
    lathe([(.02, -1.18), (.74, -1.18), (.78, -1.1), (.6, -1.0), (.3, -.95), (.26, -.86), (.5, -.8), (.56, -.7), (.5, -.72), (.02, -.76)], m['gold'])
    for i in range(16): ball((.67 * math.cos(R(22.5 * i)), .67 * math.sin(R(22.5 * i)), -1.05), .045, m['ruby'] if i % 2 else m['jade'], seg=16)
    sap = datvang('sapnen', '#d40f16', 'gam', .95, .95, plane='xz', rep=True, off=(.1, .1), rough=.24, coat=.8, emit=.15, cuon=.36, col2='#8d0410')
    cyl((0, 0, -.16), .36, 1.24, sap, None, bev=.06); torus((0, 0, -.72), .37, .03, m['gold']); sm = mat('sap', '#e01a20', .2, coat=.8, sss=.5); lathe([(.02, .42), (.2, .42), (.32, .5), (.38, .46), (.38, .34), (.3, .3)], sm)
    for a, h in ((-130, .34), (-100, .55), (-72, .26), (-45, .44)): x, y = .36 * math.cos(R(a)), .36 * math.sin(R(a)); tube([(x, y, .4), (x * 1.08, y * 1.08, .4 - h)], .07, sm, None, taper=[1.1, .85]); ball((x * 1.08, y * 1.08, .4 - h), .075, sm)
    tube([(0, 0, .44), (.03, 0, .66)], .025, m['black'])
    for k, (s, col) in enumerate(((1.0, '#ff8a0a'), (.68, '#ffd23a'), (.4, '#fffbe0'))):
        def shape(d, s=s, k=k):
            t = (d.z + 1) / 2; k_ = math.sin(math.pi * min(.99, max(.01, t))) ** .8 * (1 - .55 * t); h = math.sqrt(max(1e-4, 1 - d.z * d.z)); return Vector((d.x / h * .36 * k_ * s + math.sin(t * 3.5) * .05 * t, -k * .2 + d.y / h * .34 * k_ * s, .6 + t * .95 * s))
        blob(shape, col, paint('ngon%d' % k, .3, .3, 0, emit=1.3), sub=5)
@art('h-neu', 360, 3.8, (0, 0, .25))
def neu(m):
    c1 = mat('tre', '#5b9a26', .28, coat=.7, bump=(14, .2)); P = [(-.62, 0, -1.4), (-.66, 0, -.5), (-.6, 0, .4), (-.42, 0, 1.2), (.05, 0, 1.62), (.6, 0, 1.46)]
    tube(P, .105, c1, None, taper=[1.2, 1.1, .95, .8, .6, .35])
    for z, x in ((-1.05, -.655), (-.65, -.665), (-.25, -.655), (.15, -.625), (.55, -.57), (.92, -.5)): torus((x, 0, z), .105, .022, mat('mat_tre', '#d9d27a', .5)); torus((x, 0, z - .035), .108, .012, mat('mat_tre2', '#2f5a12', .5))
    for x, z, a, L in ((-.42, 1.2, 205, .8), (-.42, 1.2, 160, .62), (-.3, 1.36, 232, .85), (-.2, 1.5, 268, .5), (-.55, .55, 200, .5), (-.6, .15, 190, .42), (.1, 1.62, 300, .5)): la_gan((x, -.02, z), L, .1, a)
    # phướn đỏ dát vàng, hai chuông gió, đèn lồng
    tube([(.6, 0, 1.46), (.62, 0, 1.24)], .018, m['gold']); cyl((.62, 0, 1.22), .045, .86, m['gold'], None, rot=(0, 90, 0), bev=.02)
    for s in (-1, 1): ball((.62 + s * .45, 0, 1.22), .07, m['ruby'])
    f = empty((.62, -.02, .62), (0, 0, 6), 1); flat([(-.36, .58), (.36, .58), (.36, -.42), (0, -.66), (-.36, -.42)], .05, datvang('phuon', '#d3121a', 'gam', .8, .8, plane='xy', rep=True, off=(.2, .1), rough=.4, emit=.15, col2='#9c0610'), f, bev=.015)
    for (a, b), (c, e) in (((-.31, .53), (-.31, -.39)), ((.31, .53), (.31, -.39)), ((-.31, .53), (.31, .53)), ((-.31, -.39), (0, -.59)), ((.31, -.39), (0, -.59))): tube([(a, -.035, b), (c, -.035, e)], .014, m['gold'], f)
    cyl((0, -.04, .08), .25, .03, m['gold'], f, rot=(90, 0, 0), bev=.01); cyl((0, -.055, .08), .215, .03, m['deep'], f, rot=(90, 0, 0), bev=.005); text('TẾT', FONT, .19, .012, .004, m['gold'], f, loc=(0, -.075, .08))
    tua(m, f, (0, 0, -.72), .42, 'gold', 12)
    q = empty((-.02, -.2, .98), (0, 0, 0), .34); tube([(0, .2, 1.75), (0, 0, .9)], .03, m['gold'], q); lantern(m, q, (0, 0, 0), .9, (0, 0, 0))
    g = empty((.42, -.35, -1.12), (54, 0, 24), .36); chung_(m, g)
def chung_(m, g):
    """bánh chưng: lá dong gấp nếp chéo, lạt đôi, nhãn vàng"""
    ld = mat('ladong', '#23702a', .3, coat=.55, bump=(7, .5)); ld2 = mat('ladong2', '#3f9a3a', .3, coat=.55, bump=(9, .4)); box((0, 0, 0), (1.75, 1.75, .62), ld, g, bev=.13, seg=6)
    for a in range(4):
        q = empty((0, 0, 0), (0, 0, 90 * a), 1, g); flat([(-.84, -.84), (.84, -.84), (0, -.02)], .03, ld2 if a % 2 else ld, q, loc=(0, 0, .305), rot=(-90, 0, 0), bev=.012)
        for k in range(1, 7): tube([(-.78 + .11 * k, -.80 + .0 * k, .335), (-.78 + .11 * k + .02, -.84 + .11 * k, .332)], .007, mat('gan2', '#8fd05f', .5), q, res=2); tube([(.78 - .11 * k, -.80, .335), (.78 - .11 * k - .02, -.84 + .11 * k, .332)], .007, mat('gan2', '#8fd05f', .5), q, res=2)
        for k in range(-3, 4): tube([(k * .22, -.885, -.24), (k * .22 + .05, -.885, .24)], .008, mat('gan2', '#8fd05f', .5), q, res=2)
    lat = mat('lat', '#f3dc9a', .5, bump=(30, .4)); lat2 = mat('lat2', '#dcbc6a', .5, bump=(30, .4))
    for x in (-.38, .38):
        for d in (-.05, .05): box((x + d, 0, 0), (.075, 1.82, .69), lat if d < 0 else lat2, g, bev=.03); box((0, x + d, 0), (1.82, .075, .70), lat if d > 0 else lat2, g, bev=.03)
        for y in (-.38, .38): ball((x, y, .36), (.1, .1, .055), lat2, g, seg=20)
@art('h-banhchung', 360, 2.95, (0, 0, .04))
def banhchung(m):
    g = empty((0, 0, 0), (58, 0, 34), 1); chung_(m, g); q = empty((0, 0, .37), (0, 0, 45), 1, g)
    box((0, 0, 0), (.62, .62, .04), m['gold'], q, bev=.01); box((0, 0, .02), (.56, .56, .04), m['red'], q, bev=.008); tube([(x, y, .045) for x, y in rrect(.48, .48, .03, 2)], .009, m['gold'], q, cyclic=True); text('PHÚC', FONT, .2, .014, .004, m['gold'], q, loc=(0, 0, .05), rot=(0, 0, -45))
    bong(m, None, (.95, -.7, -.72), (0, 12, 0), .27, 'dao'); bong(m, None, (.62, -.85, -.98), (0, -20, 0), .2, 'mai')
@art('h-noi', 360, 3.5, (0, 0, .25))
def noi(m):
    G = datvang('noigang', '#5a6672', 'hoivan', .7, .35, plane='xz', rep=True, off=(0, .05), rough=.28, coat=.6, cuon=1.1, emit=.1, col2='#2e363f'); steel = mat('inox', '#d6dee6', .16, 1); dark = mat('tay', '#241512', .3, coat=.8)
    lathe([(.02, -1.0), (.95, -1.0), (1.08, -.88), (1.1, -.4)], mat('than_noi', '#3a434d', .3, .6, coat=.6)); lathe([(1.1, -.4), (1.12, .0), (1.1, .28)], G); lathe([(1.1, .28), (1.18, .32), (1.18, .42), (1.02, .42)], steel)
    for z in (-.4, .0): torus((0, 0, z), 1.115, .026, m['gold'])
    lathe([(.02, .76), (.5, .7), (.95, .55), (1.16, .45), (1.02, .42), (.02, .42)], steel); torus((0, 0, .60), .84, .018, m['gold']); torus((0, 0, .70), .5, .014, m['gold']); cyl((0, 0, .8), .12, .1, m['gold'], bev=.03); ball((0, 0, .93), (.2, .2, .15), m['ruby'])
    for s in (-1, 1):
        tube([(s * 1.05, 0, .2), (s * 1.44, 0, .18), (s * 1.44, 0, -.2), (s * 1.08, 0, -.22)], .09, dark)
        for z in (.2, -.22): ball((s * 1.12, 0, z), .1, m['gold'])
    for i in range(3): ball((-.5 + .5 * i, 0, -1.02), (.3, .22, .16), mat('than%d' % i, '#ff5a10', .5, emit=1.0, emitcol='#ff4a08'))
    hoi = mat('hoi', '#ffffff', .8, emit=.6)
    for x, h in ((-.42, 1), (.1, 1.25), (.55, .95)): tube([(x, -.3, .98), (x - .16, -.3, .98 + .24 * h), (x + .12, -.3, .98 + .46 * h), (x - .06, -.3, .98 + .7 * h)], .06, hoi, None, taper=[.3, 1, .8, .08])
def suvelam(name, **k):
    from icons import su
    return su(name, **k)
@art('h-bat', 400, 2.7, (0, 0, .05), 22)
def bat(m):
    porc = mat('su', '#f9fbff', .08, coat=1); blue = mat('lam', '#1c4ea8', .12, coat=1)
    lathe([(1.25, -.62), (1.22, -.5), (1.12, -.12), (.88, .24), (.55, .46), (.42, .5)], suvelam('subat2', w=3.9, h=.98, off=(0, .16), cuon=1.18)); lathe([(.42, .48), (.42, .64), (.34, .66), (.3, .54), (.02, .54)], porc)
    torus((0, 0, -.58), 1.24, .045, m['gold']); torus((0, 0, -.5), 1.225, .02, blue); torus((0, 0, .47), .53, .02, blue); torus((0, 0, .65), .385, .04, m['gold'])
    for i in range(5): a = R(i * 72 - 90); bong(m, None, (.79 * math.cos(a), .79 * math.sin(a), .35), (-52, 0, math.degrees(a) + 90), .17, 'mai')
@art('h-mam', 560, 2.7, (0, 0, 0), 14)
def mam(m):
    son = mat('sonmai', '#a5060f', .1, coat=1)
    lathe([(.02, -.5), (.66, -.5), (.68, -.4), (.36, -.3), (.3, -.08), (.55, .03)], son); lathe([(.55, .03), (1.18, .14), (1.3, .34)], datvang('mamson', '#c20a14', 'hoivan', .52, .26, plane='xz', rep=True, off=(0, .1), rough=.12, coat=1, cuon=1.22, emit=.15)); lathe([(1.3, .34), (1.22, .36), (1.08, .23), (.02, .18)], son)
    torus((0, 0, .35), 1.265, .04, m['gold']); torus((0, 0, .1), 1.03, .022, m['gold']); torus((0, 0, -.46), .67, .035, m['gold']); torus((0, 0, -.2), .335, .025, m['gold'])
    for i in range(30): a = R(i * 12); ball((.62 * math.cos(a), .62 * math.sin(a), -.36), .03, m['gold'], seg=12)
    for i in range(8): a = R(i * 45 - 90); ball((.33 * math.cos(a), .33 * math.sin(a), -.12), .05, m['jade'], seg=16)

# ---------- Đồ nhặt của Dê chạy Tết ----------
@art('h-xu', 320, 2.3, (0, 0, 0))
def xu_(m): xu(m, None, (0, 0, 0), (90, 0, 20), 1.0)
@art('h-namcham', 320, 2.7, (0, 0, -.1))
def namcham_(m):
    q = empty((0, 0, 0), (0, 0, 20)); n = 24; e = empty((0, 0, 0), (0, 22, 0), 1, q)
    tube([(-.62, 0, -.8), (-.62, 0, -.3)] + [(-.62 * math.cos(math.pi * i / n), 0, .1 + .62 * math.sin(math.pi * i / n)) for i in range(1, n)] + [(.62, 0, -.3), (.62, 0, -.8)], .28, m['red'], e)
    for x in (-.62, .62): cyl((x, 0, -.82), .295, .4, mat('nc_bac', '#dfe6ec', .18, 1), e, bev=.04)

# ---------- Họ hàng: mỗi người ba nét mặt ----------
def person(m, who, mood):
    skin = mat('da', '#ffc9a0', .42, sss=.35, coat=.15); shade = mat('mui_da', '#f5ab84', .42, sss=.3)
    eye = mat('mat', '#22100a', .1, coat=1); white = mat('dom', '#ffffff', .2, emit=1.2); lip = mat('moi', '#c41f2e', .3, coat=.6); inside = mat('trongmieng', '#5a0d14', .5); tooth = mat('rang', '#ffffff', .25, coat=.5)
    hair_col, shirt = {'ba': ('#e9eef4', '#7b2fa8'), 'bac': ('#e6e6e2', '#1f56b8'), 'chu': ('#24140e', '#0f8a55'), 'co': ('#2b140c', '#ff5f90'),
        'di': ('#3a1a12', '#8c1d4f'),
        'ti': ('#22130d', '#f4a51c'), 'na': ('#2a130b', '#e23a34'), 'hai': ('#1d1512', '#e5661a'), 'tu': ('#20110c', '#12979c')}[who]
    hair = mat('toc' + who, hair_col, .42, coat=.35, bump=(26, .45)); cloth = mat('ao' + who, shirt, .45, sheen=.5, coat=.2)
    # vai áo và cổ
    lathe([(.02, -1.75), (1.22, -1.75), (1.2, -1.5), (1.02, -1.2), (.62, -1.0), (.34, -.9), (.02, -.9)], cloth, scale=(1, .62, 1))
    cyl((0, 0, -.82), .24, .34, skin, bev=.08); torus((0, 0, -.96), .31, .05, m['gold'], sc=(1, .7, 1))
    for i, z in enumerate((-1.18, -1.38, -1.58)): ball((0, -(.54 + i * .14), z), .055, m['gold'], seg=16)
    head_ = lambda d: Vector((d.x * (.86 - .09 * max(0, -d.z)), d.y * .76, d.z * .86))
    blob(head_, '#ffc9a0', paint('mat_da', .42, .15, .35), sub=6)
    front = lambda x, z, out=0: Vector((x, -.76 * math.sqrt(max(.04, 1 - (x / .84) ** 2 - (z / .86) ** 2)) - out, z))
    for k in (-1, 1): ball((k * .84, .02, -.05), (.14, .1, .2), skin); ball((k * .86, -.07, -.05), (.07, .05, .11), shade)
    # tóc
    def cap(zmin, lift=1.07, side=.5):
        def shape(d):
            p = head_(d) * lift
            line = zmin + side * (1 - abs(d.x)) * 0 - max(0, abs(d.x) - .55) * 1.5
            if d.y < -.1 and d.z < line: p = head_(d) * .9
            if d.y >= -.1 and d.z < -.45: p = head_(d) * .9
            return p
        blob(shape, hair_col, paint('toc_to' + who, .42, .35, 0, bump=(26, .45)), sub=7)
    if who == 'ba':
        cap(.56); ball((0, .3, .92), (.34, .3, .28), hair)
        tube([front(x, .6 - x * x * .18, .1) for x in (-.72, -.4, 0, .4, .72)], .085, m['red'])
        for k in (-1, 1): torus(front(k * .3, -.02, .14), .22, .028, m['gold'], rot=(90, 0, 0))
        tube([front(-.08, .02, .14), front(0, .05, .18), front(.08, .02, .14)], .022, m['gold'])
    elif who == 'bac':
        cap(.62, 1.04)
        blob(lambda d: Vector((d.x * .92, d.y * .84, max(-.06, d.z) * .42 + .6 + d.x * .08)), '#5a3822', paint('non_bac', .6, .1, 0, bump=(30, .4)), sub=5); tube([(0, 0, 1.0), (.08, 0, 1.16)], .04, mat('cuongnon', '#3a2416', .5))
    elif who == 'chu':
        cap(.5, 1.09)
        for x, z, r in ((-.3, .82, .28), (.05, .9, .32), (.38, .8, .25)): ball((x, -.22, z), (r, r * .8, r * .55), hair, rot=(0, x * 40, 0))
        for k in (-1, 1):
            q = empty(front(k * .26, .62, .13), (-24, 0, 0), 1); ball((0, 0, 0), (.21, .05, .12), mat('kinhxanh', '#1f6bd8', .06, .6, coat=1), q); torus((0, 0, 0), .19, .022, m['gold'], q, rot=(90, 0, 0), sc=(1.1, .62, 1))
        tube([front(-.06, .63, .14), front(.06, .63, .14)], .022, m['gold'])
    elif who == 'di': # tóc uốn xù, cài hoa mai
        cap(.5, 1.05)
        for x, y, z, r in ((-.66, -.02, .66, .3), (-.34, -.2, .9, .3), (.04, -.2, .98, .32), (.42, -.18, .88, .3), (.72, 0, .62, .3), (-.86, .12, .24, .27), (.88, .12, .22, .27), (-.3, .3, .96, .3), (.34, .3, .96, .3)): ball((x, y, z), r, hair)
        for i in range(5): a = i * math.tau / 5; ball((.56 + .11 * math.cos(a), -.56, .8 + .11 * math.sin(a)), (.085, .05, .085), mat('hoamai', '#ffd21f', .4, coat=.4))
        ball((.56, -.62, .8), .05, m['red'])
        for k in (-1, 1): ball((k * .9, -.1, -.34), .09, m['gold'])
    elif who == 'ti': # chỏm tóc ba vá
        ball((0, -.24, .8), (.3, .24, .16), hair, rot=(24, 0, 0)); tube([(0, -.2, .86), (.05, -.24, 1.1), (.2, -.34, 1.22)], .1, hair, taper=[1.1, .9, .2]); torus((0, -.2, .9), .12, .035, m['red'])
        for k in (-1, 1): ball((k * .72, .06, .42), (.12, .22, .16), hair)
    elif who == 'na': # hai búi tóc cột nơ đỏ
        cap(.46)
        for k in (-1, 1):
            ball((k * .66, .05, .84), .29, hair); torus((k * .56, .02, .72), .17, .05, m['red'], rot=(0, k * 40, 0)); ball((k * .56, -.2, .74), .075, m['gold'])
        for x in (-.34, -.12, .1, .32): ball(front(x, .52, .0), (.15, .08, .2), hair)
    elif who == 'hai': # tóc vuốt, tai nghe
        cap(.56, 1.06)
        for x, z, r in ((-.42, .74, .2), (-.18, .86, .27), (.14, .9, .3), (.42, .78, .24)): ball((x, -.28, z), (r, r * .8, r * .7), hair, rot=(0, x * 40, 0))
        tube([(.98 * math.sin(a), .06, .06 + 1.12 * math.cos(a)) for a in [i * math.pi / 12 - math.pi / 2 for i in range(13)]], .062, m['red'])
        for k in (-1, 1): ball((k * .96, 0, -.06), (.15, .24, .29), m['red']); torus((k * 1.05, 0, -.06), .15, .03, m['gold'], rot=(0, 90, 0))
    elif who == 'tu': # nón lá, tóc dài
        cap(.5); blob(lambda d: Vector((d.x * .92, .22 + d.y * .5, -.25 + d.z * .98)), hair_col, paint('toc_dai', .42, .35, 0, bump=(26, .45)), sub=6)
        straw = mat('nonla', '#e9c98a', .55, bump=(40, .35)); lathe([(.02, 1.4), (.06, 1.37), (1.24, .56), (1.22, .52), (.05, 1.27), (.02, 1.27)], straw)
        for z in (.7, .87, 1.04, 1.2): torus((0, 0, z), (1.4 - z) * 1.47, .012, mat('nancay', '#a87a38', .6))
        for k in (-1, 1): tube([(k * .84, -.2, .56), (k * .72, -.42, -.3), (k * .3, -.55, -.86)], .035, m['red'])
    else:
        cap(.52); ball((0, .05, 1.02), (.34, .32, .3), hair); ball((-.08, -.2, 1.16), (.07, .05, .07), m['gold'])
        tube([(-.42, -.1, .86), (.5, -.1, 1.3)], .035, m['gold']); ball((.52, -.1, 1.31), .08, m['red'])
        tube([front(x, .58 + (x > 0) * x * .05, .09) for x in (-.66, -.3, .1, .45, .68)], .08, m['red'])
        for k in (-1, 1): ball((k * .88, -.08, -.3), .11, m['gold'])
    # mắt và mày
    ex, ez = .3, -.02
    brow = mat('may' + who, '#cfd6dd' if who in ('ba',) else ('#eeeeea' if who == 'bac' else hair_col), .5)
    for k in (-1, 1):
        if mood == 'ung': tube([front(k * ex + dx, ez + dz, .035) for dx, dz in ((-.12, -.03), (-.06, .05), (0, .075), (.06, .05), (.12, -.03))], .034, eye)
        else:
            p = front(k * ex, ez, 0); ball(p, (.095, .07, .12 if mood == 'hoi' else .095), eye); ball(p + Vector((.03, -.068, .045)), .032, white, seg=16); ball(p + Vector((-.03, -.064, -.04)), .015, white, seg=10)
        inner, outer = {'hoi': (.25, .25), 'ung': (.27, .24), 'gat': (.13, .31)}[mood]
        if mood == 'hoi' and k == 1: inner, outer = .34, .3
        tube([front(k * .15, inner, .06), front(k * .3, (inner + outer) / 2 + .045, .07), front(k * .46, outer, .06)], .045 if who in ('bac', 'chu') else .032, brow)
        ball(front(k * .5, -.27, -.012), (.14, .03, .09), mat('ma', '#ff7a8c', .55, sss=.3), rot=(0, 0, k * 24))
    ball(front(0, -.2, .02), (.12, .13, .105), shade)
    # miệng
    if mood == 'ung':
        blob(lambda d: Vector((d.x * .26, d.y * .07 - .735, -.46 + (d.z * .2 if d.z < 0 else d.z * .035))), '#5a0d14', paint('mieng_ho', .5, .1, 0), sub=4)
        box((0, -.8, -.47), (.36, .05, .07), tooth, bev=.025); ball((0, -.775, -.6), (.12, .04, .05), mat('luoi', '#ff6a7a', .35))
        tube([front(x, -.45, .075) for x in (-.27, -.13, 0, .13, .27)], .026, lip)
    elif mood == 'gat': tube([front(x, z, .05) for x, z in ((-.2, -.56), (-.1, -.47), (0, -.45), (.1, -.47), (.2, -.56))], .033, lip)
    else: tube([front(x, z, .05) for x, z in ((-.2, -.44), (-.1, -.52), (0, -.55), (.11, -.51), (.23, -.4))], .035, lip)
    if who == 'bac':
        for k in (-1, 1): tube([front(k * .02, -.32, .1), front(k * .18, -.35, .12), front(k * .34, -.33, .1), front(k * .46, -.22, .06)], .085, mat('ria', '#f4f4f0', .5, bump=(30, .5)), None, taper=[1, 1.1, .8, .15])

for who in ('ba', 'bac', 'chu', 'co', 'di', 'ti', 'na', 'hai', 'tu'):
    for mood in ('hoi', 'ung', 'gat'):
        art(f'n-{who}-{mood}', (360, 396), 3.35, (0, 0, -.2), 4)(lambda m, who=who, mood=mood: person(m, who, mood))

def shot(name, out):
    fn, size, scale, center, tilt = ART[name]
    reset(); M_ = M2(); studio(1.0)
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'AREA': o.data.shape = 'DISK'
    FACE[0] = not name.startswith('h-'); fn(M_)
    c = Vector(center); d = 12; cam(c + Vector((0, -d * math.cos(R(tilt)), d * math.sin(R(tilt)))), c, 50, ortho=scale)
    w, h = size if isinstance(size, tuple) else (size, size); render(os.path.join(out, name + '.png'), w, h, 40)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or list(ART):
        t = time.time(); shot(name, out); print('DONE', name, round(time.time() - t, 1), flush=True)
