# Dựng mọi món đồ thờ đền Thánh và gói vào art/3d/den-thanh.bin (bản đẹp), den-thanh-nhe.bin (máy yếu).
#   python dong_goi.py [tên tệp món ...]     mặc định dựng tất cả; món đã dựng được nhớ trong .nho/
import importlib, os, sys, time
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8")
import nen                      # noqa: E402
import tuong as T               # noqa: E402

TEP = ['hac', 'do_tho', 'tuong_dong', 'huong_an', 'dau_rong', 'ngua', 'long_dinh', 'thieu_huong']
NHO = os.environ.get('DEN_NHO') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '.nho')


def dung(tep):
    m = importlib.import_module(tep)
    for ten, khoi in m.mon().items():
        t0 = time.time()
        goi = {}
        for muc, gan in (('gan', True), ('xa', False)):
            v, n, c, t = khoi.luoi(gan)
            for i, manh in enumerate(nen.tach(v, n, c, t)):
                for k, a in zip('vnct', manh):
                    goi[f'{muc}|{i}|{k}'] = a
            print(ten, muc, len(v), 'đỉnh', len(t), 'mặt', flush=True)
        os.makedirs(NHO, exist_ok=True)
        np.savez_compressed(os.path.join(NHO, ten + '.npz'), **goi)
        print(ten, 'xong sau', round(time.time() - t0, 1), 's', flush=True)


def goi():
    for muc, ra in (('gan', 'den-thanh.bin'), ('xa', 'den-thanh-nhe.bin')):
        cac = []
        for f in sorted(os.listdir(NHO)):
            z = np.load(os.path.join(NHO, f))
            i, manh = 0, []
            while f'{muc}|{i}|v' in z:
                manh.append((muc, *(z[f'{muc}|{i}|{k}'] for k in 'vnct')))
                i += 1
            cac.append((f[:-4], manh))
        T.goi(cac=cac, dich=os.path.join(T.GOC, 'art', '3d', ra))


if __name__ == '__main__':
    for tep in sys.argv[1:] or TEP:
        dung(tep)
    goi()
