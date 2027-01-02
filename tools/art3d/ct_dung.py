# Dựng các pho còn thiếu và gói art/3d/chua-ct.bin (bản dày), chua-ct-nhe.bin (bản thưa). Cùng khuôn với chua-tuong.bin.
#   python tools/art3d/ct_dung.py [tên pho ...]      không ghi tên thì dựng tất cả
#   python tools/art3d/ct_dung.py --xem ten --ra anh.png [--goc 0,40,90] [--cao 900] [--khung x0,y0,x1,y1]
import argparse, glob, importlib, os, sys, time
import numpy as np
import fast_simplification
from scipy.spatial import cKDTree

DAY = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, DAY)
import tuong
import ct_chung
from tuong_cd import Luoi

# Chỉ gói pho đã soát xong từng cái (ảnh so sánh, cận mặt); pho đang làm dở không vào tệp cho cảnh.
XONG = ['tuyet_son']
NHO = os.environ.get('TUONG_NHO') or os.path.join(DAY, '.tuong-ct')


def cac_pho():
    ra = {}
    for f in sorted(glob.glob(os.path.join(DAY, 'tuong_ct_*.py'))):
        m = importlib.import_module(os.path.basename(f)[:-3])
        ra.update(m.MAU)
    return ra


class Xa:
    def __init__(self, p):
        self.p = p

    def luoi(self, x):
        v, n, c, t = self.p.luoi(False)
        if len(t) <= 2400:
            return v, n, c, t
        v2, t2 = fast_simplification.simplify(v, t.astype(np.int32), 1 - 1800 / len(t), agg=7)
        gan = cKDTree(v).query(v2)[1]
        return v2.astype(np.float32), n[gan], c[gan], t2.astype(t.dtype)


def goc_khoi(o):
    while hasattr(o, 'khoi'):
        o = o.khoi
    return o


def dung(ham):
    """Như tuong.py: trả {'gan': (v, n, c, t), 'xa': ...}."""
    khoi = ham()
    # áo, mũ, mây (lưới dựng tay) không được mất ở bản thưa, nếu không nhìn xa tượng thành trần
    khoi = list(khoi) + [(Xa(k[0]), False, True) for k in khoi if not k[2] and isinstance(goc_khoi(k[0]), Luoi)]
    khoi = [q for k in khoi for q in [k] + [(p, gan, xa, *k[3:4]) for p, gan, xa in getattr(k[0], 'phu', [])]]
    ra = {}
    for khuc, j in (('gan', 1), ('xa', 2)):
        ds = []
        for k in khoi:
            if not k[j]:
                continue
            v, n, c, t = ct_chung.them_hat(k[0], k[j], k[0].luoi(k[j]))
            if len(k) > 3 and k[3]:
                co, tam = k[3]
                v = np.array(tam, np.float32) + (v - np.array(tam, np.float32)) * co
                n = n / co
                n = (n / np.linalg.norm(n, axis=1, keepdims=True)).astype(np.float32)
            ds.append((v, n, c, t))
        goc = np.cumsum([0] + [len(d[0]) for d in ds])
        v, n, c = (np.concatenate([d[i] for d in ds]) for i in range(3))
        t = np.concatenate([d[3] + g for d, g in zip(ds, goc)])
        ra[khuc] = (v, n, c, t)
    return ra


def main():
    a = argparse.ArgumentParser()
    a.add_argument('ten', nargs='*')
    a.add_argument('--xem')
    a.add_argument('--ra')
    a.add_argument('--goc', default='0,35,90')
    a.add_argument('--cao', type=int, default=900)
    a.add_argument('--khung')
    a.add_argument('--muc', default='gan')
    a.add_argument('--khong-goi', action='store_true')
    o = a.parse_args()
    os.makedirs(NHO, exist_ok=True)
    pho = cac_pho()
    if o.xem:
        import xem_tuong
        z = np.load(os.path.join(NHO, o.xem + '.npz'))
        manh = [tuple(z[f'{o.muc}|{k}'] for k in 'vnct')]
        khung = [float(x) for x in o.khung.split(',')] if o.khung else None
        xem_tuong.ve(manh, goc=[float(x) for x in o.goc.split(',')], cao=o.cao, khung=khung).save(o.ra)
        return
    for ten in o.ten or list(pho):
        t0 = time.time()
        d = dung(pho[ten])
        np.savez_compressed(os.path.join(NHO, ten + '.npz'), **{f'{k}|{x}': b for k, m in d.items() for x, b in zip('vnct', m)})
        print(ten, {k: (len(m[0]), len(m[3])) for k, m in d.items()}, round(time.time() - t0, 1), 's', flush=True)
    if o.khong_goi:
        return
    cac = []
    for ten in XONG:
        f = os.path.join(NHO, ten + '.npz')
        if os.path.exists(f):
            z = np.load(f)
            cac.append((ten, [(k, *(z[f'{k}|{x}'] for x in 'vnct')) for k in ('gan', 'xa')]))
    d3 = os.path.join(tuong.GOC, 'art', '3d')
    os.makedirs(d3, exist_ok=True)
    tuong.goi([(t, m[:1]) for t, m in cac], os.path.join(d3, 'chua-ct.bin'))
    tuong.goi([(t, m[1:]) for t, m in cac], os.path.join(d3, 'chua-ct-nhe.bin'))


if __name__ == '__main__':
    main()
