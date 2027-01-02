# Đầu người có tham số (Hộ pháp, Kim Cương, La Hán, quan Thập điện): mỗi vị một mặt riêng, tai có vành, lòng tai, dái tai liền gốc.
# Toạ độ đầu: gốc giữa sọ, mắt ở y = .012, cằm y ≈ -.17, đỉnh sọ y ≈ .22, mặt nhìn +z, nửa bề ngang ≈ .15.
import math
import numpy as np

import tuong
from tuong import Nan, duong

PI = math.pi

MAC_DINH = dict(
    da=(190, 112, 66, 1), moi=(142, 28, 18, 1), may=(22, 16, 13, 0), trang=(196, 176, 148, 1), den=(20, 14, 12, 0),
    rong=1.0, dai=1.0, mat_x=.060, mat_rong=.032, mat_tren=.012, mat_duoi=.008, nguoi=.0105, may_diem=None, ria_diem=None, rau_y=None, rau_day=None, cam=0.0, vuong=0.0, net=None, lao=None, rau_nhon=.22, so_hep=1.0,
    ham=1.0, ma=1.0, go_ma=1.0, mui=1.0, mieng=1.0, cuoi=0.0, mo_mat=1.0, xech=0.0, may_day=1.0, may_cau=0.0,
    nhan=0.0, gia=0.0, ria=None, rau=None, rau_dai=0.0, tai_dai=1.0, tai='chung', tai_co=.70, day_moi=1.0, rau_rong=.086, rau_len=.020, ria_day=1.0, mat_loi=0.0, lan=.0036,
)


def tai(N, s, da, goc=(.150, -.012, -.022), co=1.0, dai=1.0):
    """Tai bên s (-1, 1): vành cuộn, gờ trong, lòng tai lõm sâu, nắp tai, dái tai liền gốc; phía trước tai dính vào má."""
    gx, gy, gz = goc

    def P(x, y, z):                                 # x ra ngoài khỏi sọ, y lên, z ra trước
        return (s * (gx + x * co), gy + (y if y > -.02 else -.02 + (y + .02) * dai) * co, gz + z * co)

    # tấm tai: các bầu dục dẹt xếp dọc, hơi vểnh ra phía sau
    N.cau(P(.008, .018, -.006), (.012 * co, .045 * co, .030 * co), da, .012, quay=s * .38)
    N.cau(P(.007, -.020, -.002), (.012 * co, .030 * co, .023 * co), da, .012, quay=s * .3)
    N.cau(P(.006, -.052 * 1.0, .004), (.011 * co, .021 * co * dai, .017 * co), da, .012)        # dái tai
    # vành tai: từ chỗ dính phía trước, vòng lên, ra sau, xuống dái tai
    vanh = [P(.004, .022, .020), P(.012, .050, .016), P(.020, .064, -.004), P(.024, .050, -.028), P(.024, .022, -.037),
            P(.020, -.006, -.031), P(.016, -.030, -.018), P(.012, -.048, -.005)]
    N.ong(duong(vanh, 6), .0092 * co, da, .004)
    # gờ trong chạy song song, tách nhánh ở trên
    trong = [P(.016, -.026, -.004), P(.018, -.006, -.016), P(.018, .018, -.018), P(.016, .036, -.010), P(.012, .042, .008)]
    N.ong(duong(trong, 6), .0065 * co, da, .004)
    # lòng tai và ống tai khoét sâu, nắp tai che trước
    N.cau(P(.024, -.002, .000), (.013 * co, .020 * co, .012 * co), da, .004, cat=True)
    N.cau(P(.020, .030, -.006), (.010 * co, .012 * co, .009 * co), da, .003, cat=True)
    N.cau(P(.008, -.006, .006), (.012 * co, .008 * co, .008 * co), da, .002, cat=True)
    N.cau(P(.012, -.012, .016), (.009 * co, .012 * co, .007 * co), da, .005)


def dau(**kw):
    """Trả (v, n, c, t) của một đầu trọc theo tham số."""
    p = dict(MAC_DINH, **kw)
    DA, MOI = p['da'], p['moi']
    r, d = p['rong'], p['dai']
    N = Nan((-.24, -.30, -.22), (.24, .26, .24), p['lan'])
    N.bang = [DA]
    # sọ, khối mặt, hàm, cằm
    N.cau((0, .045, -.022), (.150 * r * p['so_hep'], .178 * p['so_hep'] ** .5, .168), DA, .03)
    N.cau((0, -.022, .018), (.128 * r, .135 * d, .122), DA, .055)
    N.cau((0, -.082 * d, .030), (.098 * r * p['ham'], .075, .100), DA, .055)
    N.cau((0, -.137 * d, .083), (.044 * p['ham'], .032, .036), DA, .045)
    for s in (-1, 1):
        N.cau((s * .066 * r, -.040, .083), (.046 * p['ma'], .046, .046), DA, .045)       # má
        N.cau((s * .084 * r, -.006, .093), (.032, .022 * p['go_ma'], .028), DA, .035)    # gò má
        N.cau((s * .078 * r, -.092 * d, .038), (.036 * p['ham'], .036, .050), DA, .04)   # góc hàm
        N.cau((s * .058 * r, -.072 * d, .052), (.050 * p['ham'], .052 * d, .064), DA, .05)   # má liền xuống hàm, không thắt
    if p['cam'] > 0:          # cằm có khối, nhô ngang môi; môi nằm trên khối miệng chứ không lơ lửng
        q = p['cam']
        N.cau((0, -.088 * d, .080), (.064, .034 * d, .062 * q), DA, .045)
        N.cau((0, -.120 * d, .074), (.072, .046, .060 * q), DA, .05)
        N.cau((0, -.148 * d, .090 * q), (.056, .038, .052), DA, .035)
    if p['vuong'] > 0:        # hàm vuông đầy xuống tận cằm, không thắt dưới má
        q = p['vuong']
        for s in (-1, 1):
            N.cau((s * .076 * r * q, -.108 * d, .040), (.058, .050, .066), DA, .045)
            N.cau((s * .064 * r * q, -.146 * d, .052), (.052, .040, .062), DA, .04)
    # cổ
    N.ong([(0, -.06, -.025), (0, -.27, -.035)], [.086 * r, .092 * r], DA, .04)
    # mắt tượng sơn: mở, dài hẹp; trán phẳng liền mặt (không nặn gờ mày, mày chỉ là nét vẽ)
    ex, hw, tr, du = p['mat_x'], p['mat_rong'], p['mat_tren'], p['mat_duoi']
    ez = .121 + .007 * p['mat_loi']
    xt = p['xech'] * .006
    cot = (ex - hw, ex - hw * .5, ex, ex + hw * .52, ex + hw)
    tren_2d = list(zip(cot, (.010, .012 + tr * .74, .012 + tr + xt * .3, .012 + tr * .76 + xt * .7, .013 + xt)))
    duoi_2d = list(zip(cot, (.010, .012 - du * .74, .012 - du + xt * .3, .012 - du * .68 + xt * .7, .013 + xt)))
    sau = [float(np.interp(x, (.024, .041, .058, .075, .093, .104), (.138, .147, .149, .145, .132, .122))) for x in cot]
    for s in (-1, 1):
        N.cau((s * ex, .012, ez - .007), (hw * .95, .019, .021), DA, .022)
    # mũi: sống, chóp, hai cánh, lỗ mũi
    m = p['mui']
    N.ong([(0, .048, .136), (0, .006, .151), (0, -.036 * d, .168 + .006 * (m - 1))], [.0105, .0125 * m, .0165 * m], DA, .016)
    N.cau((0, -.043 * d, .166 + .008 * (m - 1)), (.0215 * m, .0175 * m, .0205 * m), DA, .010)
    for s in (-1, 1):
        N.cau((s * .024 * m, -.049 * d, .150), (.0165 * m, .0140 * m, .0160 * m), DA, .010)
        N.cau((s * .013 * m, -.062 * d, .157), (.0068 * m, .0045, .0085), DA, .003, cat=True)
    # nhân trung, môi, khoé
    mi, cu = p['mieng'], p['cuoi']
    my = -.086 * d
    N.ong([(0, -.062 * d, .150), (0, my + .010, .150)], .0040, DA, .002, cat=True)
    tren = duong([(-.044 * mi, my - .002 + .008 * cu, .128), (-.020 * mi, my + .006, .149), (0, my + .002, .151), (.020 * mi, my + .006, .149), (.044 * mi, my - .002 + .008 * cu, .128)], 8)
    duoi = duong([(-.040 * mi, my - .006 + .008 * cu, .127), (-.016 * mi, my - .018, .143), (.016 * mi, my - .018, .143), (.040 * mi, my - .006 + .008 * cu, .127)], 8)
    N.ong(tren, .0062 * p['day_moi'], DA, .005)
    N.ong(duoi, .0074 * p['day_moi'], DA, .006)
    khe = [(-.046 * mi, my - .005 + .010 * cu, .136), (-.018 * mi, my - .006, .156), (.018 * mi, my - .006, .156), (.046 * mi, my - .005 + .010 * cu, .136)]
    N.ong(duong(khe, 8), .0028, MOI, .002, cat=True)
    N.ong([(-.018, my - .036, .140), (.018, my - .036, .140)], .0055, DA, .010, cat=True)     # rãnh dưới môi
    # nếp mũi - má, nếp trán, vết chân chim theo tuổi
    gia, nhan = p['gia'], p['nhan']
    for s in (-1, 1):
        ve = N.dan([(s * .034, -.048 * d), (s * .054, -.074 * d), (s * .060, -.100 * d)], 0.0, 10)
        N.nep(ve, .0070, .0028 + .0030 * gia)
        if gia > .25:
            for dy in (.006, -.008):
                N.nep(N.dan([(s * .094, .014 + dy * .4), (s * .112, .014 + dy * 1.6)], 0.0, 8), .0035, .0028 * gia)
            N.nep(N.dan([(s * .030, -.012), (s * .056, -.021), (s * .086, -.010)], 0.0, 10), .0045, .0030 * gia)
    if nhan > 0:
        for i, y in enumerate((.078, .100, .120)):
            N.nep(N.dan([(-.070 + .012 * i, y - .004), (-.026, y + .004), (0, y), (.026, y + .004), (.070 - .012 * i, y - .004)], 0.0, 10), .0042, .0036 * nhan)
    if p['may_cau'] > 0:
        for s in (-1, 1):
            N.nep(N.dan([(s * .010, .040), (s * .018, .070)], 0.0, 8), .0045, .0040 * p['may_cau'])

    v, n, c, t = N.luoi(p.get('so_mat', 12000))
    c = c.astype(np.float32)
    v = v.astype(np.float32)
    n = n.astype(np.float32)
    if p['lao']:
        v, n, c, t = p['lao'](v, n, c, t)
    if p['net']:
        dv_, dn, dc, dt = ve_mat(v, n, t, p['net'], p.get('so_mat', 12000) > 4000)
        t = np.concatenate([t, dt + len(v)])
        v, n, c = np.concatenate([v, dv_]), np.concatenate([n, dn]), np.concatenate([c, dc])

    # tai: khối tai tượng chùa Keo đã soát đạt (tuong.tai_phat), co về cỡ đầu này; p['tai']=None khi mũ che kín
    if p['tai']:
        k_ = p['tai_co']
        goc_ = type('G', (), dict(kim=.12, thay={tuong.DA: DA}))()
        for s in (-1, 1):
            E = tuong.tai_phat(goc_, s)
            ev, en, ec, et = E.luoi(1500 if p.get('so_mat', 12000) > 4000 else 400)
            ev = (ev - np.array((s * .17, 1.5, -.03), np.float32)) * np.array((k_, k_ * p['tai_dai'], k_), np.float32) + np.array((s * p.get('tai_x', .146) * r, -.018, -.022), np.float32)
            ap = p.get('tai_ap', 1.0)
            if ap != 1.0:
                goc_x = s * p.get('tai_x', .146) * r
                ev[:, 0] = goc_x + (ev[:, 0] - goc_x) * ap
                en = en * np.array((1 / ap, 1, 1), np.float32)
                en /= np.linalg.norm(en, axis=1)[:, None] + 1e-9
            t = np.concatenate([t, et + len(v)])
            v, n, c = np.concatenate([v, ev]), np.concatenate([n, en]), np.concatenate([c, ec.astype(np.float32)])

    # râu cằm: chòm sợi rủ, mọc sát cằm, ngọn so le
    if p['rau'] is not None and p['rau_y'] is not None:
        from tuong_ve import Khuon
        K = Khuon()
        rng = np.random.default_rng(3)
        y_tren, y_duoi, rong_ = p['rau_y'], p['rau_day'], p['rau_rong']
        day_cam = -.165 * d
        mau_ = np.array(p['rau'][:3], float)

        def mat_truoc(x, y):
            z = N.truoc(x, max(y, day_cam))
            return (z if z is not None else .095) - max(0, day_cam - y) * .10

        for lop, so, dai_ in ((0, 34, .80), (1, 52, 1.0), (2, 34, .62)):
            for i in range(so):
                u = (i + rng.random() * .8) / so * 2 - 1
                x0 = u * rong_ / 2
                y0 = y_tren - rng.random() * .016 - u * u * .008 - (.012 if lop == 2 else 0)
                L_ = (y0 - y_duoi) * dai_ * (1 - .35 * u * u) * (.82 + rng.random() * .22)
                pha_ = rng.random() * 6.3
                ve = []
                for j, q in enumerate((0, .34, .68, 1.0)):
                    x = x0 * (1 - p['rau_nhon'] * q ** 1.4) + math.sin(pha_ + q * 5) * .0035 * q
                    y = y0 - L_ * q
                    noi_ = (.0012, .0062, .0070, .0040)[j] + lop * .0016
                    ve.append((x, y, mat_truoc(x, y) + noi_))
                k_ = .74 + rng.random() * .55
                K.ong(ve, [.0022, .0027, .0019, .0003], tuple(int(min(255, a_ * k_)) for a_ in mau_) + (0,), canh=4, muot=4)
        hv, hn, hc, ht = K.xong()
        t = np.concatenate([t, ht + len(v)])
        v, n, c = np.concatenate([v, hv]), np.concatenate([n, hn]), np.concatenate([c, hc.astype(np.float32)])
    return v, n, c, t


def tron(diem, n):
    """Đường cong trơn qua các điểm 2D, lấy đúng n điểm cách đều."""
    P = np.array(duong([(x, y, 0) for x, y in diem], 12), float)[:, :2]
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    u = np.linspace(0, d[-1], n)
    return np.stack([np.interp(u, d, P[:, 0]), np.interp(u, d, P[:, 1])], 1)


def dai_vien(diem, rong, n=40):
    """Một nét bút: đường giữa + nửa bề rộng dọc nét (dãy số) -> lưới (hàng, n, 2)."""
    P = tron(diem, n)
    T_ = np.gradient(P, axis=0)
    T_ /= np.linalg.norm(T_, axis=1)[:, None] + 1e-9
    N_ = np.stack([-T_[:, 1], T_[:, 0]], 1)
    w = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rong)), rong)[:, None]
    return np.stack([P - N_ * w, P, P + N_ * w])


def ve_mat(v, n, t, net, min_):
    """Dán nét vẽ lên mặt. net = [(lớp, lưới (hàng, cột, 2) theo toạ độ đầu, màu hoặc hàm màu)].
    Mỗi đỉnh lấy đúng z và pháp tuyến của lớp da ngoài cùng tại (x, y), nhấc lên theo thứ tự lớp; mép nét trơn."""
    tam = v[t].mean(1)
    tv = t[(tam[:, 2] > .05) & (np.abs(tam[:, 0]) < .17) & (tam[:, 1] > -.30) & (tam[:, 1] < .14)]
    A, B, C = v[tv[:, 0]].astype(float), v[tv[:, 1]].astype(float), v[tv[:, 2]].astype(float)
    den = (B[:, 1] - C[:, 1]) * (A[:, 0] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (A[:, 1] - C[:, 1])
    ok = np.abs(den) > 1e-12
    tv, A, B, C, den = tv[ok], A[ok], B[ok], C[ok], den[ok]
    V, N, Cm, Tm, so = [], [], [], [], 0
    for lop, G, mau in net:
        if not min_:                                   # bản xa: thưa lưới, bỏ nét li ti
            if lop >= 7:
                continue
            if G.shape[1] > 12:
                G = G[:, np.linspace(0, G.shape[1] - 1, 12).round().astype(int)]
            if G.shape[0] > 3:
                G = G[np.linspace(0, G.shape[0] - 1, 3).round().astype(int)]
        h, k = G.shape[:2]
        Q = G.reshape(-1, 2)
        z = np.full(len(Q), -9.0)
        phap = np.tile((0, 0, 1.0), (len(Q), 1))
        for i0 in range(0, len(Q), 256):
            q = Q[i0:i0 + 256]
            l1 = ((B[:, 1] - C[:, 1]) * (q[:, 0:1] - C[:, 0]) + (C[:, 0] - B[:, 0]) * (q[:, 1:2] - C[:, 1])) / den
            l2 = ((C[:, 1] - A[:, 1]) * (q[:, 0:1] - C[:, 0]) + (A[:, 0] - C[:, 0]) * (q[:, 1:2] - C[:, 1])) / den
            l3 = 1 - l1 - l2
            trong = (l1 >= -1e-4) & (l2 >= -1e-4) & (l3 >= -1e-4)
            zz = np.where(trong, l1 * A[:, 2] + l2 * B[:, 2] + l3 * C[:, 2], -9.0)
            j = zz.argmax(1)
            hang = np.arange(len(q))
            z[i0:i0 + 256] = zz[hang, j]
            pn = (n[tv[j, 0]] * l1[hang, j][:, None] + n[tv[j, 1]] * l2[hang, j][:, None] + n[tv[j, 2]] * l3[hang, j][:, None])
            phap[i0:i0 + 256] = pn / (np.linalg.norm(pn, axis=1)[:, None] + 1e-9)
        z = np.where(z < -8, .09, z) + .00045 * lop + .0004
        V.append(np.column_stack([Q, z]))
        N.append(phap)
        col = np.asarray(mau(h, k) if callable(mau) else np.tile(mau, (h * k, 1)), float).reshape(-1, 4)
        Cm.append(col)
        idx = np.arange(h * k).reshape(h, k)
        a, b, c_, d_ = idx[:-1, :-1].ravel(), idx[:-1, 1:].ravel(), idx[1:, 1:].ravel(), idx[1:, :-1].ravel()
        tris = np.concatenate([np.stack([a, b, c_], 1), np.stack([a, c_, d_], 1)])
        P3 = V[-1]
        f = np.cross(P3[tris[:, 1]] - P3[tris[:, 0]], P3[tris[:, 2]] - P3[tris[:, 0]])
        tris = np.where((f[:, 2] < 0)[:, None], tris[:, ::-1], tris)
        Tm.append(tris + so)
        so += h * k
    return (np.concatenate(V).astype(np.float32), np.concatenate(N).astype(np.float32),
            np.concatenate(Cm).astype(np.float32), np.concatenate(Tm))


def gan_duong(ds, rong):
    P = np.array(ds, float)
    A, B = P[:-1], P[1:]
    AB = B - A
    L2 = np.maximum((AB * AB).sum(1), 1e-12)

    def f(q):
        kq = np.zeros(len(q), bool)
        gan = np.all((q > P.min(0) - rong - .001) & (q < P.max(0) + rong + .001), 1)
        if not gan.any():
            return kq
        w = q[gan][:, None, :] - A[None]
        tt = np.clip((w * AB[None]).sum(2) / L2, 0, 1)
        d = np.linalg.norm(w - AB[None] * tt[:, :, None], axis=2).min(1)
        kq[gan] = d < rong
        return kq

    return f


def chia_nho(v, n, c, t, chon):
    """Chia bốn các tam giác được chọn (đỉnh giữa cạnh dùng chung)."""
    tc = t[chon]
    e = np.sort(np.concatenate([tc[:, [0, 1]], tc[:, [1, 2]], tc[:, [2, 0]]]), axis=1)
    eu, inv = np.unique(e, axis=0, return_inverse=True)
    m = len(v) + inv.reshape(3, -1).T
    v = np.vstack([v, (v[eu[:, 0]] + v[eu[:, 1]]) / 2])
    n = np.vstack([n, (n[eu[:, 0]] + n[eu[:, 1]]) / 2])
    c = np.vstack([c, c[eu[:, 0]]])
    a, b, d = tc[:, 0], tc[:, 1], tc[:, 2]
    ab, bd, da = m[:, 0], m[:, 1], m[:, 2]
    moi = np.concatenate([np.stack(x, 1) for x in ((a, ab, da), (ab, b, bd), (da, bd, d), (ab, bd, da))])
    return v, n, c, np.concatenate([t[~chon], moi])


def son_vung(v, n, c, t, ham, mau, lan=2, canh_min=.0030):
    """Tô màu vùng ham(đỉnh) -> bool; làm mịn mép bằng cách chia nhỏ tam giác ở ranh giới."""
    for _ in range(lan):
        a, b, d = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        mau_thu = np.stack([ham(q) for q in (a, b, d, (a + b) / 2, (b + d) / 2, (d + a) / 2, (a + b + d) / 3)], 1)
        bien = mau_thu.any(1) & ~mau_thu.all(1)
        canh = np.maximum(np.linalg.norm(a - b, axis=1), np.linalg.norm(b - d, axis=1))
        bien &= canh > canh_min
        if not bien.any():
            break
        v, n, c, t = chia_nho(v, n, c, t, bien)
    c[ham(v)] = mau
    return v.astype(np.float32), n.astype(np.float32), c, t
