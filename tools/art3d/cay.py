# Cây mai, cây đào trong chậu cho "Cây lời chúc". Dựng bằng Blender (pip install bpy):
#   python3 cay.py <thư mục ra>
# Ra cay-mai.png, cay-dao.png (900x900, nền trong) và in ra chỗ treo lời chúc (phần trăm trên ảnh)
# để dán vào CayChuc.CHO trong cay.js. Cả hai cây chung một dáng nên chung chỗ treo.
import sys, os, math, random, json
OUT = sys.argv[1]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icons import *

OUT = sys.argv[1]
SIZE, CZ = 9.0, 3.55  # khung ảnh vuông rộng SIZE, tâm ở độ cao CZ

def tree(m, kind):
    rnd = random.Random(27); tips = []
    bark = mat('than', '#6b3b22', .75, bump=(14, .9))
    def limb(start, heading, length, radius, depth):
        pts = [Vector(start)]; d = Vector(heading).normalized()
        for i in range(5):
            d = (d + Vector((rnd.uniform(-.35, .35), rnd.uniform(-.18, .18), rnd.uniform(-.22, .34)))).normalized()
            q = pts[-1] + d * length / 5
            # Giữ tán trong khung.
            q.x = max(-3.9, min(3.9, q.x)); q.z = min(7.4, q.z); pts.append(q)
            if i > 0: tips.append(q.copy())
            if depth and i in (1, 2, 3, 4):
                side = 1 if i % 2 else -1
                nd = d + Vector((side * rnd.uniform(.7, 1.2), rnd.uniform(-.3, .3), rnd.uniform(-.2, .7)))
                limb(tuple(q), tuple(nd), length * .52, radius * .5, depth - 1)
        tube([tuple(p) for p in pts], radius, bark, taper=[1, .86, .72, .58, .44, .28], res=6)
        return pts
    trunk = [(0, 0, .7), (-.18, 0, 1.6), (.16, 0, 2.5), (-.05, 0, 3.4), (.05, 0, 4.2)]
    tube(trunk, .34, bark, taper=[1.25, 1, .85, .68, .5], res=8)
    limb((-.1, 0, 2.1), (-1, 0, .45), 3.0, .17, 2)
    limb((.12, 0, 2.6), (1, 0, .4), 3.0, .17, 2)
    limb((-.02, 0, 3.4), (-.75, 0, .9), 2.8, .15, 2)
    limb((.0, 0, 3.7), (.8, 0, .85), 2.7, .15, 2)
    limb((.05, 0, 4.15), (-.1, 0, 1), 2.6, .13, 2)
    inside = [p for p in tips if abs(p.x) < 4 and 1.7 < p.z < 7.5]
    for p in rnd.sample(inside, min(92, len(inside))):
        bong(m, None, (p.x, p.y - .12, p.z), (rnd.uniform(-30, 30), rnd.uniform(0, 360), rnd.uniform(-30, 30)), .25 * rnd.uniform(.75, 1.25), kind)
    nu_ = mat('nu' + kind, '#ffd23a' if kind == 'mai' else '#ff6f9d', .45, sss=.3)
    for p in rnd.sample(inside, min(110, len(inside))):
        ball((p.x + rnd.uniform(-.15, .15), p.y - .05, p.z + rnd.uniform(-.15, .15)), (.055, .055, .08), nu_, seg=12)
    leaf = mat('la-non', '#6fae3a', .45, sss=.2)
    for p in rnd.sample(inside, min(70, len(inside))):
        lacay(m, None, (p.x + .02, p.y, p.z + .02), (0, rnd.uniform(-70, 70), 0), .30)
    return inside

def pot(m):
    glaze = su('menchau', w=2.95, h=1.7, off=(0, -.08), cuon=1.3)
    lathe([(.02, -.6), (.86, -.6), (1.0, -.45), (1.3, .15), (1.42, .6), (1.3, .86), (1.44, .98), (1.3, 1.08), (.02, 1.0)], glaze)
    for z, r in ((-.42, 1.04), (.62, 1.42), (1.0, 1.42)): torus((0, 0, z), r, .055, m['gold'])
    ball((0, 0, .98), (1.22, 1.22, .14), mat('dat', '#3b2216', .9, bump=(9, 1)))
    # Chữ Phúc trên đĩa đỏ giữa chậu.
    cyl((0, -1.38, .2), .5, .1, m['red'], rot=(90, 0, 0), bev=.03)
    torus((0, -1.44, .2), .43, .035, m['gold'], rot=(90, 0, 0))
    text('PHÚC', FP, .24, .02, .008, m['gold'], loc=(0, -1.46, .2))
    for x in (-.8, .8): box((x, 0, -.68), (.5, 1.2, .2), m['gold'], bev=.06)

def spread(points, n):
    """chọn n điểm rải đều nhất trên tán, điểm đầu ở giữa tán"""
    pool = [(50 + p.x / SIZE * 100, 50 - (p.z - CZ) / SIZE * 100) for p in points]
    pool = [p for p in pool if 7 < p[0] < 93 and 5 < p[1] < 62]
    chosen = [min(pool, key=lambda p: (p[0] - 50) ** 2 + (p[1] - 30) ** 2)]
    while len(chosen) < n:
        chosen.append(max(pool, key=lambda p: min((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 for q in chosen)))
    return [[round(x, 1), round(y, 1)] for x, y in chosen]

if __name__ == '__main__':
  for name, kind in (('mai', 'mai'), ('dao', 'dao')):
      reset(); m = M2(); studio(.95)
      tips = tree(m, kind); pot(m)
      cam((0, -20, CZ), (0, 0, CZ), 50, ortho=SIZE)
      render(os.path.join(OUT, f'cay-{name}.png'), 900, 900, int(os.environ.get('Q', 48)))
      print('CHO', json.dumps(spread(tips, 60), separators=(',', ':')))
