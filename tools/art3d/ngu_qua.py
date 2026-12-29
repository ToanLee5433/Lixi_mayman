# Mâm ngũ quả: bàn thờ, mâm bồng và từng món quả dựng đúng chỗ trên mâm (cùng máy quay, cùng đèn) rồi trang ghép lại.
#   FONT=<phudu.ttf> python3 ngu_qua.py <thư mục ra> [nen | trang | <quả>-<chỗ> | h-<quả> ...]     rồi  python3 ngu_qua.py <thư mục ra> --goi
# Chạy hoavan.py trước để có mặt nạ hoa văn (xem README). Chỗ: g giữa, t trái, p phải, a trước trái, b trước phải, c trước giữa; chuối nằm lót sau cùng nên chỉ có chỗ n.
import sys, os, math, time, random, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
from chitiet import datvang, M2, bong
from mathutils import noise, Quaternion
from tro import blob, lin, mix, la_gan
FONT = os.environ.get('FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf')
W, H = 1080, 960
CHO = {'g': (0, .62, .52), 't': (-1.18, .12, .16), 'p': (1.18, .12, .16), 'a': (-.66, -.98, .04), 'b': (.66, -.98, .04), 'c': (0, -1.06, .04)}
rad = math.radians

def vo(name, pore=None, rough=.42, coat=.12, sss=.12, nhan=None, mau=None):
    """vỏ quả: màu theo đỉnh (hoặc mau), lỗ chân lông li ti bằng voronoi, bóng vừa phải cho khỏi giống nhựa"""
    if name in bpy.data.materials: return bpy.data.materials[name]
    m = mat(name, mau or '#ffffff', rough, sss=sss, coat=coat); nt = m.node_tree; b = nt.nodes['Principled BSDF']; N = nt.nodes.new; L = nt.links.new
    b.inputs['Coat Roughness'].default_value = .22; tc = N('ShaderNodeTexCoord'); no = N('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 5; no.inputs['Detail'].default_value = 5; L(tc.outputs['Object'], no.inputs[0])
    hs = N('ShaderNodeHueSaturation'); mr = N('ShaderNodeMapRange'); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = .7; mr.inputs[3].default_value = .82; mr.inputs[4].default_value = 1.12; L(no.outputs['Fac'], mr.inputs[0]); L(mr.outputs[0], hs.inputs['Value'])
    if mau: hs.inputs['Color'].default_value = srgb(mau)
    else: a = N('ShaderNodeAttribute'); a.attribute_name = 'c'; L(a.outputs['Color'], hs.inputs['Color'])
    L(hs.outputs[0], b.inputs['Base Color']); rr = N('ShaderNodeMapRange'); rr.inputs[3].default_value = rough - .08; rr.inputs[4].default_value = rough + .14; L(no.outputs['Fac'], rr.inputs[0]); L(rr.outputs[0], b.inputs['Roughness'])
    truoc = None
    if nhan:
        n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = nhan[0]; n2.inputs['Detail'].default_value = 3; L(tc.outputs['Object'], n2.inputs[0]); u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = nhan[1]; u.inputs['Distance'].default_value = .05; L(n2.outputs['Fac'], u.inputs['Height']); truoc = u; L(u.outputs[0], b.inputs['Normal'])
    if pore:
        v = N('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = pore[0]; L(tc.outputs['Object'], v.inputs['Vector']); q = N('ShaderNodeMapRange'); q.inputs[2].default_value = .32; L(v.outputs['Distance'], q.inputs[0])
        u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = pore[1]; u.inputs['Distance'].default_value = .02; L(q.outputs[0], u.inputs['Height']); L(u.outputs[0], b.inputs['Normal'])
        if truoc: L(truoc.outputs[0], u.inputs['Normal'])
    return m
def cuong(pts, r, par, col='#5b4a1e'): return tube(pts, r, mat('cg' + col, col, .75, bump=(22, .7)), par, taper=[1.35] + [1] * (len(pts) - 2) + [1.15])
def la(p, l, w, ang, par, lean=0, tw=0, non=0): return la_gan(p, l, w, ang, par, lean=lean, tw=tw, c1='#0f4a20' if not non else '#3f8a24', c2='#2f8f35' if not non else '#a5d04a')
def ongq(pts, rad_, m, par, canh=0, sides=30):
    """ống quét theo đường cong mịn, có gờ cạnh"""
    P = [Vector(p) for p in pts]; n = len(P); bm = bmesh.new(); hang = []; tr = Vector((0, 1, 0))
    for i, p in enumerate(P):
        d = (P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized(); tr = (tr - d * tr.dot(d)).normalized(); b = d.cross(tr)
        hang.append([bm.verts.new(p + (tr * math.cos(t) + b * math.sin(t)) * rad_[i] * (1 + canh * math.cos(5 * t))) for t in (2 * math.pi * j / sides for j in range(sides))])
    for u, w in zip(hang, hang[1:]):
        for j in range(sides): bm.faces.new((u[j], u[(j + 1) % sides], w[(j + 1) % sides], w[j]))
    bm.faces.new(hang[-1]); bm.faces.new(hang[0]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new('o'); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); o.parent = par; return o
def bez(a, b, c, d, n=24):
    a, b, c, d = map(Vector, (a, b, c, d)); return [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (i / (n - 1) for i in range(n))]
def tomau(o, f):
    me = o.data; at = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): at.data[i].color = f(v.co, i)
hat = lambda d, s, n: noise.noise(Vector(d) * s + Vector((n * 3.1, n * 1.7, n)))

# ---------- Từng món, đáy ở z = 0, rộng chừng 1,6 ----------
def mot_cam(par, p, r, k, rot=(0, 0, 0), co_la=True):
    e = empty(p, rot, r, par)
    blob(lambda d: d * (1 + .012 * hat(d, 2.2, k)) * (1 - .07 * max(0, abs(d.z) - .82) / .18), lambda d: mix(mix(lin('#d9560a'), lin('#ff9a1f'), d.z * .45 + .5 + .3 * hat(d, 1.6, k)), lin('#b7a02a'), max(0, d.z - .72) * 2 + max(0, hat(d, 2.4, k + 5) - .3)), vo('cam', (24, .5), .4, .2, .15), parent=e, sub=6)
    for i in range(5): a = i * 72 + k * 20; ball((.075 * math.cos(rad(a)), .075 * math.sin(rad(a)), .945), (.09, .045, .03), mat('sao', '#5b6b22', .7), e, rot=(0, 0, a), seg=16)
    cuong([(0, 0, .9), (.02, 0, 1.03), (.07, 0, 1.13)], .05, e)
    if co_la: la((.04, 0, 1.03), .95, .34, 6 if k % 2 else -20, e, -30, 25 * (k - 1)); 
    return e
def cam_(g): mot_cam(g, (-.42, -.02, .46), .5, 1, (8, -14, 0)); mot_cam(g, (.46, .04, .45), .49, 2, (4, 16, 40)); mot_cam(g, (.02, .16, 1.16), .5, 3, (12, 4, 90))
def hong(g):
    for k, (p, r, rot) in enumerate((((-.44, 0, .4), .5, (10, -16, 10)), ((.45, -.04, .4), .5, (12, 14, 50)), ((0, .14, 1.02), .51, (14, 3, 25)))):
        e = empty(p, rot, r, g)
        blob(lambda d: Vector((d.x * 1.04, d.y * 1.04, d.z * .8)) * (1 + .05 * math.cos(4 * math.atan2(d.y, d.x)) * (1 - d.z * d.z) + .015 * hat(d, 2, k)) - Vector((0, 0, .16 * max(0, d.z - .8))), lambda d: mix(lin('#c02a08'), lin('#ff7a1c'), d.z * .5 + .45 + .35 * hat(d, 1.7, k)), vo('hong', None, .3, .3, .2), parent=e)
        for i in range(4): blob(lambda d: Vector((d.x * .36 * (1 - .2 * d.x), d.y * .27 * (1 - max(0, d.x) * .75), d.z * .035 + .07 * max(0, d.x) ** 2)), lambda d: mix(lin('#4a4a1a'), lin('#9aa04a'), d.x * .5 + .4 + .4 * hat(d, 4, i)), vo('daih', None, .7, 0, 0), loc=(.31 * math.cos(rad(90 * i + 45)), .31 * math.sin(rad(90 * i + 45)), .765), rot=(0, 0, 90 * i + 45), parent=e, sub=4)
        cuong([(0, 0, .7), (0, 0, .92), (.06, 0, 1.02)], .06, e)
def sung(g):
    rnd = random.Random(4); cuong([(.0, .1, .1), (-.06, .06, .7), (.03, .0, 1.25), (.22, 0, 1.62)], .07, g, '#6b5434'); cuong([(-.04, .05, .6), (-.35, 0, .85), (-.5, 0, 1.15)], .045, g, '#6b5434'); cuong([(.0, .05, .7), (.32, 0, .9), (.52, 0, 1.05)], .045, g, '#6b5434')
    ds = [(-.55, -.1, .22), (-.18, -.32, .22), (.22, -.32, .22), (.58, -.08, .22), (-.38, .2, .24), (.38, .22, .24), (-.62, 0, .62), (-.28, -.3, .6), (.12, -.38, .62), (.48, -.22, .62), (.7, .1, .6), (-.44, -.1, 1.0), (-.06, -.28, 1.0), (.32, -.16, 1.02), (.02, .1, 1.32), (.6, .05, .98), (-.3, .1, 1.3)]
    for k, (x, y, z) in enumerate(ds):
        r = .235 * rnd.uniform(.9, 1.08); do = rnd.random(); e = empty((x, y, z), (rnd.uniform(-25, 60), rnd.uniform(-50, 50), rnd.uniform(0, 360)), r, g)
        blob(lambda d: Vector((d.x, d.y, d.z * .92 + .22 * max(0, -d.z) ** 3 * -1)) * (1 - .1 * max(0, -d.z - .5)), lambda d: mix(mix(lin('#5f8f2a'), lin('#a8c653'), d.z * .4 + .5), lin('#b5452e'), do * 1.15 - .35 + .9 * hat(d, 1.7, k)) if hat(d, 11, k) < .42 else lin('#e2dca8'), vo('sung', None, .5, .1, .15), parent=e, sub=5)
        torus((0, 0, .9), .13, .045, mat('nsung', '#6f3a22', .7), e); cuong([(0, 0, -1.1), (0, 0, -1.45)], .1, e, '#7d8a3c')
    la((.2, 0, 1.55), 1.0, .36, 28, g, -20); la((.16, .05, 1.5), .95, .34, 150, g, -15, 0, 1); la((-.5, 0, 1.1), .7, .26, 165, g, -10)
def xoai(g):
    for k, (p, r, rot) in enumerate((((-.36, .06, .62), .66, (0, -14, 12)), ((.4, -.12, .56), .62, (0, 20, -16)))):
        e = empty(p, rot, r, g)
        def shape(d): z = d.z * 1.16; w = .84 - .12 * d.z; return Vector((d.x * w + .16 * z * z - .1 + (.1 * max(0, -d.z) ** 2), d.y * .72 * (1 - .06 * d.z), z)) * (1 + .012 * hat(d, 2.4, k))
        blob(shape, lambda d: mix(mix(lin('#f2a20a'), lin('#ffce3a'), .5 + .5 * hat(d, 1.5, k) - d.z * .2), mix(lin('#d9562a'), lin('#8fae3a'), .5 + 1.4 * hat(d, 1.3, k + 3)), (d.z * .75 + d.x * -.35 + .1 + .5 * hat(d, 1.8, k)) * 1.0) if hat(d, 15, k) < .5 else lin('#c98a2a'), vo('xoai', (34, .06), .34, .25, .2), parent=e)
        cuong([(.06, 0, 1.1), (.08, 0, 1.26), (.14, 0, 1.38)], .06, e)
        la((.1, 0, 1.28), 1.25, .3, 14 if k else 158, e, -25)
def mangcau(g):
    n = 150; pts = []
    for i in range(n): z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996; pts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    from mathutils import kdtree; kd = kdtree.KDTree(n); [kd.insert(p, i) for i, p in enumerate(pts)]; kd.balance()
    def gan(d): q = kd.find_n(d, 2); return q[0][2], q[1][2]
    def shape(d):
        a, b = gan(d); u = min(1, (b - a) / .13); k = (.9 + .1 * u ** .55) * (1 - .1 * max(0, -d.z) ** 2); return Vector((d.x * k, d.y * k, d.z * k * .97 + (.05 * max(0, d.z) ** 3)))
    def col(d):
        a, b = gan(d); u = min(1, (b - a) / .12); return mix(mix(lin('#e9e3a8'), lin('#b3c46a'), min(1, u * 2.2)), mix(lin('#5f8a2f'), lin('#8db24a'), .5 + hat(d, 2.5, 1)), (u - .25) * 1.5)
    e = empty((0, 0, .84), (6, -6, 20), .9, g); blob(shape, col, vo('mangcau', None, .62, .04, .14, (9, .15)), parent=e, sub=7)
    cuong([(0, 0, .92), (.0, 0, 1.12), (.08, 0, 1.26)], .075, e); la((.05, 0, 1.18), 1.05, .34, 12, e, -30); la((0, 0, 1.12), .8, .28, 168, e, -20)
def dua(g):
    e = empty((0, 0, .92), (8, -7, 15), .93, g)
    def shape(d): g_ = 1 + .045 * math.cos(3 * math.atan2(d.y, d.x)) * (1 - d.z * d.z); return Vector((d.x * .97 * g_, d.y * .97 * g_, d.z * 1.03 - .08 * max(0, d.z - .8))) * (1 + .012 * hat(d, 1.8, 2)) * (1 - .06 * max(0, -d.z) ** 3)
    blob(shape, lambda d: mix(mix(lin('#3f7d23'), lin('#7fb23c'), .45 + .35 * d.z + .6 * hat(d, 1.4, 1)), lin('#d8d79a'), max(0, d.z - .74) * 3.2) if hat((d.x * 3, d.y * 3, d.z * .9), 2.6, 3) < .43 else mix(lin('#7a6a35'), lin('#6f9a35'), .4), vo('dua', None, .33, .25, .1, (4, .1)), parent=e, sub=7)
    for v in range(2):
        for i in range(3): a = rad(120 * i + 60 * v + 30); blob(lambda d: Vector((d.x * (.34 - .05 * v), d.y * .3 * (1 - .45 * max(0, d.x)), d.z * .05 - .1 * max(0, d.x) ** 2)), lambda d: mix(lin('#6a5222'), lin('#c5b878'), .5 - d.x * .4 + .5 * hat(d, 5, i)), vo('taidua', None, .75, 0, 0, (14, .4)), loc=(math.cos(a) * .22, math.sin(a) * .22, .98 + .05 * v), rot=(0, 6, 120 * i + 60 * v + 30), parent=e, sub=4)
    cuong([(0, 0, 1.0), (.0, 0, 1.2), (.05, 0, 1.36)], .1, e, '#8a7440')
def dudu(g):
    for k, (p, r, rot) in enumerate((((-.34, .1, .98), .92, (4, -8, 0)), ((.44, -.12, .74), .72, (6, 14, 60)))):
        e = empty(p, rot, r, g)
        def shape(d): u = (d.z + 1) / 2; w = .56 * (1.06 - .42 * u ** 1.6); return Vector((d.x * w, d.y * w, d.z * 1.05)) * (1 + .022 * math.cos(5 * math.atan2(d.y, d.x)) * (1 - d.z * d.z) + .012 * hat(d, 2, k))
        chin = .62 if k == 0 else .3
        blob(shape, lambda d: mix(lin('#4f8a26'), mix(lin('#f0a016'), lin('#f7c331'), .5 + hat(d, 2, k)), chin * 1.3 - d.z * .75 + .75 * hat(d, 1.5, k + 2)) if hat(d, 13, k) < .5 else lin('#8a7a2a'), vo('dudu', None, .34, .25, .16, (5, .08)), parent=e)
        for i in range(5): a = rad(72 * i); ball((.075 * math.cos(a), .075 * math.sin(a), 1.02), (.075, .05, .03), mat('daidd', '#6b7432', .7), e, rot=(0, 0, 72 * i), seg=14)
        cuong([(0, 0, 1.0), (.01, 0, 1.12), (.03, 0, 1.24)], .085, e, '#7d8545')
def thom(g):
    n = 120; pts = []
    for i in range(n): z = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - z * z); a = i * 2.39996; pts.append(Vector((r * math.cos(a), r * math.sin(a), z)))
    from mathutils import kdtree; kd = kdtree.KDTree(n); [kd.insert(p, i) for i, p in enumerate(pts)]; kd.balance()
    gan = lambda d: [q[2] for q in kd.find_n(d, 2)]
    e = empty((0, 0, .98), (4, -5, 0), 1, g); bop = lambda d: Vector((d.x * .7, d.y * .7, (abs(d.z) ** .86) * (1 if d.z > 0 else -1) * .96))
    def shape(d): a, b = gan(d); u = min(1, (b - a) / .16); return bop(d) * (.93 + .085 * u ** .6 + .03 * max(0, 1 - a / .035))
    def col(d): a, b = gan(d); u = min(1, (b - a) / .15); c = mix(lin('#8a5a12'), mix(lin('#e39a14'), lin('#c9a52a'), d.z * .5 + .5), u * 1.5 - .15); return mix(lin('#5a3a14'), c, a / .05)
    blob(shape, col, vo('thom', None, .5, .12, .12, (12, .2)), parent=e, sub=7)
    gai = mat('gai', '#8a7a3a', .6)
    for p in pts:
        if p.z < .93: q = bop(p); up = Vector((0, 0, 1)); d = (p * .5 + up * .8).normalized(); s = q * 1.0; ongq([s, s + d * .06 + p * .03, s + d * .13 + p * .035], [.026, .016, .002], gai, e, sides=8)
    rnd = random.Random(2)
    for k in range(46):
        t = k / 46; a = k * 2.39996; mo = (1 - t) * 1.05 + .06; L_ = .62 + .75 * t ** .7 + rnd.uniform(-.06, .06); w = .105 * (1 - .35 * t); hu = Vector((math.cos(a), math.sin(a), 0))
        def ls(d, a=a, mo=mo, L_=L_, w=w, hu=hu):
            u = (d.x + 1) / 2; th = mo * (1 + .5 * u * u); c = Vector((0, 0, .86)) + hu * .1 + (hu * math.sin(min(1.9, th * (.45 + .75 * u))) + Vector((0, 0, 1)) * math.cos(min(1.9, th * (.45 + .75 * u)))) * L_ * u; s = Vector((-hu.y, hu.x, 0)); v = d.z
            return c + s * v * w * (1 - u) ** .55 + hu * -abs(v) * w * .5 * -1 + Vector((0, 0, d.y * .012))
        blob(ls, lambda d, t=t: mix(mix(lin('#2f6a34'), lin('#6fa652'), (d.x + 1) / 2 * .7 + .3 * hat(d, 3, k)), lin('#b5605a'), max(0, d.x - .75) * 2.2), vo('lathom', None, .45, .15, .1), parent=e, sub=4)
def duahau(g):
    e = empty((0, 0, .98), (6, -8, 0), 1.0, g)
    def col(d):
        a = math.atan2(d.x, -d.y) + .16 * hat(d, 3.4, 1) + .09 * hat(d, 9, 2); s = abs(math.sin(a * 5.5 + .4)); v = .16 * hat(d, 16, 4)
        return mix(mix(lin('#4f9a38'), lin('#8fc35a'), .4 + .5 * hat(d, 6, 3) + max(0, abs(d.z) - .8) * 2), lin('#123f1a'), (s - .6 + v) * 6)
    blob(lambda d: Vector((d.x, d.y, d.z * .97)) * (1 + .008 * hat(d, 2, 1)) - Vector((0, 0, .1 * max(0, d.z - .88))), col, vo('duahau', None, .3, .3, .04, (3, .05)), parent=e, sub=7)
    cuong([(0, 0, .86), (.0, 0, 1.06), (-.1, 0, 1.2), (-.28, 0, 1.2)], .055, e, '#7d8a3c')
    q = empty((.0, -.985, .06), (4, 45, 0), 1, e); 
    giay = mat('giay', '#d10f16', .55); t = 12
    me = bpy.data.meshes.new('g'); vs = []; fs = []
    for i in range(t + 1):
        for j in range(t + 1): x = (i / t - .5) * .74; z = (j / t - .5) * .74; xx, zz = (x + z) * .7071, (z - x) * .7071; vs.append((x, -math.sqrt(max(.01, 1.015 ** 2 - xx * xx - zz * zz)) + .985, z))
    for i in range(t):
        for j in range(t): k = i * (t + 1) + j; fs.append((k, k + t + 1, k + t + 2, k + 1))
    me.from_pydata(vs, [], fs); o = bpy.data.objects.new('g', me); bpy.context.collection.objects.link(o); link(o, q, giay)
    v_ = lambda x, z: (x, -math.sqrt(1.03 ** 2 - ((x + z) * .7071) ** 2 - ((z - x) * .7071) ** 2) + .985, z)
    tube([v_(.31 * x, .31 * z) for x, z in [(-1 + i / 6, -1) for i in range(12)] + [(1, -1 + i / 6) for i in range(12)] + [(1 - i / 6, 1) for i in range(12)] + [(-1, 1 - i / 6) for i in range(12)]], .011, mat('chi', '#ffc552', .3, 1), q, cyclic=True)
    for ch, x, w in (('X', -.225, 0), ('U', -.075, 0), ('Â', .075, 0), ('N', .23, 0)): text(ch, FONT, .23, .004, .003, mat('chu', '#ffc552', .3, 1), e, loc=(x, -math.sqrt(1.03 ** 2 - x * x), .05), rot=(94, 0, math.degrees(math.asin(x))))
def thanhlong(g):
    e = empty((0, 0, .98), (4, -8, 0), .92, g); shape = lambda d: Vector((d.x * .8, d.y * .8, d.z * 1.05)) * (1 + .015 * hat(d, 2, 1))
    blob(shape, lambda d: mix(lin('#b3124f'), lin('#ee3f7f'), .5 + .3 * d.z + .6 * hat(d, 1.9, 2)), vo('tlong', None, .42, .15, .2, (7, .12)), parent=e)
    n = 30
    for i in range(n):
        z = .97 - 1.86 * (i + .5) / n; a = i * 2.39996; r = math.sqrt(1 - z * z); d = Vector((r * math.cos(a), r * math.sin(a), z)); p = shape(d); ra = Vector((d.x, d.y, d.z * .5)).normalized(); up = Vector((0, 0, 1)); up = (up - ra * up.dot(ra)).normalized(); s = ra.cross(up); L_ = .36 + .34 * max(0, z) + .1 * (z < -.6)
        def vay(q, p=p, ra=ra, up=up, s=s, L_=L_): u = (q.x + 1) / 2; w = .19 * (1 - u) ** .7 * min(1, .55 + u * 2); c = p - ra * .035 + up * L_ * u + ra * (.03 + .34 * u ** 2.3) * L_ * 1.5; return c + s * q.z * w - ra * abs(q.z) ** 2 * w * .5 + ra * q.y * .022
        blob(vay, lambda q: mix(mix(lin('#d9326f'), lin('#f0799a'), .5 + .4 * q.x), mix(lin('#7fae3a'), lin('#c3d46a'), .5 + .5 * q.z), q.x * 1.5 + .15 + .35 * abs(q.z)), vo('vaytl', None, .45, .15, .15), parent=e, sub=4)
def buoi(g):
    e = empty((0, 0, .94), (6, -7, 0), .97, g)
    def shape(d): w = 1 - .3 * max(0, d.z) ** 2.2; return Vector((d.x * w, d.y * w, d.z * (1.0 + .12 * max(0, d.z) ** 2) - .05 * max(0, -d.z - .85))) * (1 + .018 * hat(d, 1.7, 3))
    blob(shape, lambda d: mix(mix(lin('#a3b52c'), lin('#dcdc62'), .5 + .25 * d.z + .7 * hat(d, 1.5, 1)), lin('#7f9a2a'), max(0, d.z - .7) * 1.6), vo('buoi', (30, .55), .42, .16, .14), parent=e, sub=7)
    cuong([(0, 0, 1.06), (.0, 0, 1.2), (.06, 0, 1.33)], .07, e); la((.04, 0, 1.24), 1.15, .42, 8, e, -28); la((.02, 0, 1.2), .95, .36, 160, e, -22); la((.02, -.02, 1.2), .7, .3, -58, e, 10, 0, 1)
def phatthu(g):
    rnd = random.Random(9); ds = [((0, 0, .42), .46), ((0, 0, .66), .5), ((0, .02, .22), .3)]
    ngon = []
    for vong, (n, ban, cao, mo) in enumerate(((5, .12, 1.95, .1), (8, .34, 1.78, .3), (10, .5, 1.42, .52))):
        for i in range(n): a = 2 * math.pi * (i + .5 * (vong % 2)) / n + rnd.uniform(-.12, .12); h = cao + rnd.uniform(-.16, .12); hu = Vector((math.cos(a), math.sin(a), 0)); cu = rnd.uniform(-.22, .06); ngon.append(bez(hu * ban * .7 + Vector((0, 0, .6)), hu * (ban + mo * .55) + Vector((0, 0, .95)), hu * (ban + mo * .62) + Vector((0, 0, h - .2)), hu * (ban + mo * .35 + cu) + Vector((0, 0, h)), 26))
    for p in ngon:
        for i, q in enumerate(p): t = i / 25; ds.append((tuple(q), (.17 - .055 * t - .07 * max(0, t - .8) * 5 * .6) * (1 + .05 * math.sin(i * 1.1))))
    o = fluff(ds, vo('phatthu', (15, .35), .42, .14, .2, (7, .35), '#f2b81c'), g, vox=.026, it=5)
    for p in ngon: ball(tuple(p[-1] + (p[-1] - p[-2]).normalized() * .055), (.028, .028, .035), mat('dau', '#7d6a22', .7), g, seg=12)
    cuong([(0, 0, .1), (.0, 0, -.05)], .1, g, '#6b7a2a'); la((.28, -.2, .3), 1.0, .38, 8, g, -30); la((-.28, -.2, .28), .9, .34, 172, g, -30)
def chuoi(g):
    xanh = vo('chuoi', None, .4, .16, .12, (5, .08)); rnd = random.Random(6)
    for hang, (n, mo, dai, y, z0) in enumerate(((9, 84, 2.05, .5, .1), (8, 72, 1.75, .05, .16))):
        for i in range(n):
            a = rad(-mo + 2 * mo * i / (n - 1) + rnd.uniform(-2, 2)); s, c = math.sin(a), math.cos(a); L_ = dai * rnd.uniform(.95, 1.05)
            p = bez((.22 * s, .55 - .1 * hang, z0 + .1), (s * L_ * .55, y + .2, z0 + .12 + .25 * c), (s * L_ * .98, y - .1, z0 + .35 + .62 * c * L_), (s * L_ * .92, y - .12 * hang, z0 + 1.0 + .78 * c * L_ * .9), 34); r = []
            for j in range(34): t = j / 33; r.append(.225 * (min(1, .42 + t * 3.2) if t < .2 else 1) * (1 - max(0, (t - .86) / .14) ** 1.6 * .72))
            o = ongq(p, r, xanh, g, .035); k = i + 10 * hang
            tomau(o, lambda co, q, k=k: mix(mix(lin('#4f8a22'), lin('#93bd3a'), .45 + .8 * hat(co, 1.3, k) + .1 * math.cos(5 * 2 * math.pi * (q % 30) / 30)), lin('#4a4a1a'), max(0, q // 30 - 30.5) * .5 + max(0, 2 - q // 30) * .3))
            ongq([p[-1], p[-1] + (p[-1] - p[-3]).normalized() * .1], [.06, .045], mat('nuom', '#2a2012', .8), g, sides=12)
    ball((0, .55, .2), (.5, .28, .22), vo('cuichuoi', None, .6, 0, 0, (8, .4), '#5f7a2a'), g)
MON = dict(cam=cam_, hong=hong, sung=sung, xoai=xoai, mangcau=mangcau, dua=dua, dudu=dudu, thom=thom, duahau=duahau, thanhlong=thanhlong, buoi=buoi, phatthu=phatthu, chuoi=chuoi)

# ---------- Mâm, đệm lá, bàn thờ ----------
def quat(par, p, r, k): e = empty(p, (k * 37 % 60, k * 53 % 70 - 35, k * 71), r, par); blob(lambda d: Vector((d.x * .93, d.y * .93, d.z * 1.06)), lambda d: mix(lin('#e8740a'), lin('#ffb02a'), d.z * .4 + .5 + .4 * hat(d, 2, k)), vo('quat', (14, .4), .36, .25, .2), parent=e, sub=4); ball((0, 0, 1.05), (.16, .16, .07), mat('sao', '#5b6b22', .7), e, seg=12)
def mam(m):
    e = empty((0, 0, 0)); son = mat('sonmam', '#8f0610', .16, coat=.8); long_ = mat('longmam', '#b30a14', .3, coat=.5)
    lathe([(.02, -1.42), (1.28, -1.42), (1.3, -1.32), (1.16, -1.2), (.62, -.98), (.48, -.72), (.6, -.5), (1.1, -.36)], son, e); lathe([(1.1, -.36), (1.9, -.26), (2.36, -.04), (2.52, .2)], datvang('gocmam', '#a50812', 'hoivan', .8, .42, plane='xz', rep=True, off=(0, .1), rough=.2, coat=.7, cuon=2.4, emit=.05), e); lathe([(2.52, .2), (2.42, .2), (2.2, .02), (1.7, -.06), (.02, -.08)], long_, e)
    for z, r, w in ((.21, 2.47, .05), (-.3, 1.62, .028), (-1.36, 1.29, .04), (-.72, .5, .05), (-1.18, 1.12, .025)): torus((0, 0, z), r, w, m['gold'], e)
    for i in range(40): a = rad(9 * i); ball((1.22 * math.cos(a), 1.22 * math.sin(a), -1.26), .035, m['gold'], e, seg=10)
    return e
def dem():
    """đệm lá và quất, gò cao dần về sau để quả giữa ngồi chắc"""
    e = empty((0, 0, 0)); rnd = random.Random(11); ball((0, .5, -.02), (1.5, 1.2, .5), mat('lot', '#12381a', .8), e); ball((0, 0, -.06), (2.1, 1.9, .18), mat('lot', '#12381a', .8), e)
    for v, (n, r, z, l) in enumerate(((22, 1.5, .1, 1.0), (16, 1.05, .2, .9), (10, .55, .42, .8))):
        for i in range(n):
            a = 360 * i / n + rnd.uniform(-8, 8) + 9 * v; q = empty((r * math.cos(rad(a)), r * math.sin(rad(a)) + .12 * v, z + rnd.uniform(-.02, .04)), (0, 0, a), 1, e); la((0, 0, 0), l * rnd.uniform(.85, 1.1), .38 * l, rnd.uniform(4, 16) * (1 if v else -.2), q, 90 + rnd.uniform(-18, 18))
    for k in range(17): a = rad(k * 137.5); r = .28 + .085 * k * .8; quat(e, (r * math.cos(a), .35 + r * math.sin(a) * .85, .62 - .26 * r), rnd.uniform(.17, .21), k)
    return e
def ot(par, p, rot, k):
    e = empty(p, rot, 1, par); q = bez((0, 0, 0), (.25, 0, .06), (.5, 0, .02), (.78, 0, .16), 20); ongq(q, [.075 * (1 - (i / 19) ** 2.4) + .006 for i in range(20)], vo('ot', None, .2, .5, .1, None, '#d3140c'), e); ongq([(0, 0, 0), (-.05, 0, 0), (-.2, 0, .04)], [.07, .03, .024], mat('cot', '#3f7a22', .5), e, sides=12)
def cuc(par, p, rot, r):
    e = empty(p, rot, r, par)
    for v, (n, l, z, ng) in enumerate(((18, 1, 0, 8), (16, .82, .08, 24), (13, .6, .16, 42), (9, .4, .2, 62))):
        for i in range(n): a = 360 * i / n + 11 * v; q = empty((0, 0, z), (0, -ng, 0), 1); w = empty((0, 0, 0), (0, 0, a), 1, e); q.parent = w; ball((l * .55, 0, 0), (l * .5, .13, .045), vo('cuc%d' % v, None, .55, 0, .3, None, ('#f0a80a', '#ffbf1a', '#ffd23c', '#ffe06a')[v]), q, seg=14)
    ball((0, 0, .2), (.17, .17, .12), mat('nhuyc', '#b98a0a', .8), e, seg=16)
def trang():
    """hoa trái nhỏ chêm quanh vành khi đủ năm món"""
    e = empty((0, 0, 0)); k = 0
    for x, y, z, r in ((-.16, -1.86, .2, .2), (.2, -1.9, .19, .19), (.03, -1.66, .42, .19), (-1.72, -.98, .22, .19), (-1.98, -.6, .24, .2), (1.72, -.98, .22, .19), (1.98, -.6, .24, .2), (1.86, -.7, .52, .18), (-1.84, -.72, .5, .18)): quat(e, (x, y, z), r, k); k += 1
    for p, rot, r in (((-1.22, -1.52, .3), (52, 0, -22), .34), ((1.22, -1.52, .3), (52, 0, 22), .34), ((-2.1, -.12, .42), (40, -30, -40), .28), ((2.1, -.12, .42), (40, 30, 40), .28)): cuc(e, p, rot, r)
    for p, rot in (((-.5, -1.86, .24), (0, -8, 168)), ((-.42, -1.8, .34), (0, -14, 190)), ((.52, -1.86, .24), (0, -8, 12)), ((.46, -1.8, .34), (0, -14, -10)), ((-1.5, -1.3, .26), (0, -20, 150)), ((1.52, -1.3, .26), (0, -20, 32))): ot(e, p, rot, 0)
    for x, a, y in ((-1.0, 200, -1.62), (1.0, -20, -1.62), (0, -90, -1.95)): la((x, y, .16), .75, .3, a, e, -55)
    return e
def nencay(m, x):
    e = empty((x, .35, -1.42), (0, 0, 0), 1); lathe([(.02, 0), (.42, 0), (.44, .06), (.2, .16), (.1, .3), (.16, .42), (.09, .56), (.13, .74), (.34, .86), (.36, .92), (.02, .92)], m['goldr'], e)
    sap = datvang('sap', '#c4101a', 'gam', .5, .7, plane='xz', rep=True, rough=.5, coat=.1, cuon=.23, emit=.12); lathe([(.23, .9), (.23, 2.1), (.19, 2.16), (.02, 2.13)], sap, e)
    cuong([(0, 0, 2.1), (.01, 0, 2.24)], .018, e, '#1a1008'); return e
def nentrang(m):
    ban = datvang('khantrai', '#7d0710', 'gam', 1.5, 1.5, plane='xy', rep=True, rough=.5, coat=.05, sheen=.5, emit=.04)
    box((0, .6, -1.52), (14, 5.2, .2), ban, None, bev=.05); box((0, -2.02, -1.62), (14, .1, .42), datvang('mepban', '#5f040c', 'hoivan', 1.0, .4, plane='xz', rep=True, off=(0, .18), rough=.3, coat=.5, emit=.08), None, bev=.03); torus  # mép bàn
    for z in (-1.43, -1.83): box((0, -2.08, z), (14, .05, .045), m['gold'], None, bev=.015)
    t = mat('tuong', '#7a0a12', .6, bump=(3, .1)); box((0, 5.2, 2), (22, .2, 14), t, None, bev=.02); drum(m, None, (0, 4.6, 1.55), (0, 0, 0), 1.08, 'goldr', 'deep')
    branch(m, None, (-5.4, 2.6, 2.3), (0, -18, 0), .78, 4, 'petal', 4, 30, .27); branch(m, None, (5.4, 2.6, 2.3), (0, -18, 180), .78, 7, 'mai', 4, 30, .27)
    nencay(m, -2.98); nencay(m, 2.98)
def anhsang():
    world('#fff0e2', '#5a2a22', .5)
    area((-5, -5.5, 7), (0, 0, .8), 3.6, 760, '#fff4e4'); area((5.5, -6, 3.2), (0, 0, .8), 4.5, 210, '#ffe6cc'); area((0, 3.6, 6.5), (0, .2, 1), 4, 420, '#ffc27a'); area((0, -13, 1.5), (0, 0, .6), 8, 90, '#fff1de')
    for x in (-2.98, 2.98): point((x, .35, 1.0), 26, '#ff9a3c', .12)
def mayquay():
    c = Vector((0, 0, .82)); d = 17; cam(c + Vector((0, -d * math.cos(rad(13)), d * math.sin(rad(13)))), c, 84); bpy.context.scene.camera.data.shift_y = .02
def dung(): s = reset(); s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; anhsang(); return M2()

def ve(ten, out):
    m = dung(); s = bpy.context.scene; f = os.path.join(out, ten + '.png')
    if ten.startswith('h-'):
        g = empty((0, 0, 0)); MON[ten[2:]](g); bpy.context.view_layer.update(); pts = [o.matrix_world @ Vector(v) for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o.users_scene for v in o.bound_box]; z0, z1 = min(p.z for p in pts), max(p.z for p in pts); x0, x1 = min(p.x for p in pts), max(p.x for p in pts)
        c = Vector(((x0 + x1) / 2, 0, (z0 + z1) / 2)); cam(c + Vector((0, -12, 1.6)), c, 50, ortho=max(x1 - x0, z1 - z0) * 1.03); render(f, 360, 360, 48); return
    mayquay()
    if ten == 'nen': mam(m); dem(); nentrang(m); s.camera.data.dof.use_dof = True; s.camera.data.dof.focus_distance = 17; s.camera.data.dof.aperture_fstop = .35; render(f, W, H, 110, False); return
    truoc = set(bpy.data.objects); e = mam(m); dem(); box((0, .6, -1.52), (14, 5.2, .2), mat('ban', '#7d0710', .5), None)
    for o in set(bpy.data.objects) - truoc: o.is_holdout = True  # mâm và đệm chỉ để che phần quả khuất sau chúng; bóng đổ do trang vẽ
    if ten == 'trang': trang()
    else: q, ch = ten.split('-'); g = empty((0, .75, .1) if ch == 'n' else CHO[ch], (0, 0, 0), 1 if ch in 'gn' else .92 if ch in 'tp' else .8); MON[q](g)
    render(f, W, H, 40)
def goi(out):
    """cắt sát, lưu webp và chỗ đặt"""
    from PIL import Image
    kho = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../art/3d'); d = {}
    for f in sorted(os.listdir(out)):
        t = f[:-4]
        if not f.endswith('.png'): continue
        im = Image.open(os.path.join(out, f))
        if t == 'nen': im.convert('RGB').save(kho + '/nq-nen.webp', quality=84, method=6)
        elif t.startswith('h-'): im.resize((320, 320), Image.LANCZOS).save(f'{kho}/{t}.webp', quality=86, method=6)
        else: b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); im.crop(b).save(f'{kho}/nq-{t}.webp', quality=82, method=6, alpha_quality=88); d[t] = [b[0], b[1], b[2] - b[0], b[3] - b[1]]
    print(json.dumps(d, separators=(',', ':')))

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    if '--goi' in sys.argv: goi(out); sys.exit()
    for t in sys.argv[2:] or ['nen', 'trang', 'chuoi-n'] + [f'{q}-{c}' for q in MON if q != 'chuoi' for c in CHO] + ['h-' + q for q in MON]:
        if os.path.exists(os.path.join(out, t + '.png')) and len(sys.argv) < 3: continue
        t0 = time.time(); ve(t, out); print('DONE', t, round(time.time() - t0, 1), flush=True)
