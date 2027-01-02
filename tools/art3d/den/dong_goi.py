# Dựng mọi món đồ thờ đền Thánh và gói vào art/3d/den-thanh.bin (bản đẹp), den-thanh-nhe.bin (máy yếu).
#   python dong_goi.py [tên tệp món ...]     mặc định dựng tất cả; món đã dựng được nhớ trong .nho/
import importlib, os, sys, time
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8")
import nen                      # noqa: E402
import tuong as T               # noqa: E402

TEP = ['hac', 'do_tho', 'tuong_dong', 'huong_an', 'dau_rong', 'ngua', 'long_dinh', 'thieu_huong', 'nghe', 'bien']
NHO = os.environ.get('DEN_NHO') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '.nho')

# Trần tam giác mỗi cái (bản đẹp, bản nhẹ); món nào hơn thì gộp bớt mặt. Nghìn tam giác.
TRAN = {
    'hac': (14, 2.4), 'tuong_thanh': (34, 4.5), 'sen_den': (6, 1.5), 'binh_hoa': (5, .8), 'khung_dai_tu': (9, 1.4), 'hoa_vang': (3.5, .8),
    'hoa_hong': (3.5, .7), 'mo': (3, .5), 'huong_vong': (2, .4), 'oan': (1.8, .5), 'chuong': (2, .4), 'tao': (1.8, .35), 'cam': (1.5, .35),
    'lu_huong': (1.8, .5), 'an_son': (1.1, .3), 'sap_da': (6.5, 1.3), 'buoi': (1.2, .25), 'chan_den': (.66, .15), 'hop_le': (.9, .2), 'hop_le_xanh': (.9, .2),
    'kham_kinh': (.7, .18), 'hom': (.5, .15), 'huong_an': (40, 3.5), 'ngai_ao': (13, 2), 'gia_kiem': (7, 1.2), 'lu_huong_lon': (5, .8),
    'dinh_nghe': (3.5, .7), 'cua_vong': (4, .7), 'den_tho': (6, 1), 'cot_cau_doi': (5, .8), 'dau_rong': (8, 1.0), 'dau_rong_vang': (8, .9),
    'dau_rong_nho': (2, .6), 'ngua_hong': (32, 8), 'ngua_bach': (32, 8), 'long_dinh_do': (15, 2.6), 'long_dinh_vang': (15, 2.6),
    'gia_chap_kich': (9, 4), 'chuong_treo': (4.5, 1.2), 'khanh': (4.5, 1.8), 'kham_do': (7, 2.2), 'do_kham': (2.5, .6), 'an_den': (4.5, 1),
    'bat_su': (2, .6), 'khay_roi': (32, 8), 'thuyen_nho': (5, 1.5), 'thuyen_rong': (8, 3), 'kieu_mui': (7, 2), 'hom_dau': (.5, .2), 'bien_lon': (11, 3.5), 'bien_nho': (8, 2.6),
}


def dung(tep):
    m = importlib.import_module(tep)
    for ten, khoi in m.mon().items():
        t0 = time.time()
        goi = {}
        for muc, gan in (('gan', True), ('xa', False)):
            v, n, c, t = khoi.luoi(gan)
            if ten in TRAN:
                v, n, c, t = nen.giam(v, n, c, t, int(TRAN[ten][0 if gan else 1] * 1000))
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
