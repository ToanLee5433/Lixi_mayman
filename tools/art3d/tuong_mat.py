# Đầu người có tham số (Hộ pháp, Kim Cương, La Hán, quan Thập điện): mỗi vị một mặt riêng, tai có vành, lòng tai, dái tai liền gốc.
# Toạ độ đầu: gốc giữa sọ, mắt ở y = .012, cằm y ≈ -.17, đỉnh sọ y ≈ .22, mặt nhìn +z, nửa bề ngang ≈ .15.
import math
import numpy as np

import tuong
from tuong import Nan, duong

PI = math.pi

MAC_DINH = dict(
    da=(190, 112, 66, 1), moi=(142, 28, 18, 1), may=(22, 16, 13, 0), trang=(222, 214, 196, 1), den=(20, 14, 12, 0),
    rong=1.0, dai=1.0, ham=1.0, ma=1.0, go_ma=1.0, mui=1.0, mieng=1.0, cuoi=0.0, mo_mat=1.0, xech=0.0, may_day=1.0, may_cau=0.0,
    nhan=0.0, gia=0.0, ria=None, rau=None, rau_dai=0.0, tai_dai=1.0, mat_loi=0.0, lan=.0036,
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
    N.cau((0, .045, -.022), (.150 * r, .178, .168), DA, .03)
    N.cau((0, -.022, .018), (.128 * r, .135 * d, .122), DA, .055)
    N.cau((0, -.082 * d, .030), (.098 * r * p['ham'], .075, .100), DA, .055)
    N.cau((0, -.137 * d, .083), (.044 * p['ham'], .032, .036), DA, .045)
    for s in (-1, 1):
        N.cau((s * .066 * r, -.040, .083), (.046 * p['ma'], .046, .046), DA, .045)       # má
        N.cau((s * .084 * r, -.006, .093), (.032, .022 * p['go_ma'], .028), DA, .035)    # gò má
        N.cau((s * .078 * r, -.092 * d, .038), (.036 * p['ham'], .036, .050), DA, .04)   # góc hàm
    # cổ
    N.ong([(0, -.06, -.025), (0, -.27, -.035)], [.086 * r, .092 * r], DA, .04)
    # cung mày
    may = .052 + .004 * p['xech']
    for s in (-1, 1):
        N.ong(duong([(s * .016, may - .004, .134), (s * .062, may + .012, .133), (s * .112 * r, may + .008 * p['xech'], .102)], 8),
              .0098 * p['may_day'], DA, .024)
    # hốc mắt
    for s in (-1, 1):
        N.cau((s * .056, .016, .156), (.041, .025, .032), DA, .018, cat=True)
    # tròng mắt và mí
    ez = .121 + .007 * p['mat_loi']
    mm = p['mo_mat']
    for s in (-1, 1):
        cx, cy = s * .056, .012
        xt = p['xech'] * .007
        N.cau((cx, cy, ez - .006), (.028, .022, .020), DA, .006)
        tren = duong([(s * .026, cy - .001, .138), (s * .044, cy + .0105 * mm + .001, .148), (s * .064, cy + .0115 * mm + xt * .5, .148), (s * .090, cy + .002 + xt, .132)], 8)
        duoi = duong([(s * .026, cy - .002, .138), (s * .048, cy - .0085 * mm, .146), (s * .068, cy - .0085 * mm, .146), (s * .090, cy + xt * .8, .132)], 8)
        N.ong(tren, .0062, DA, .004)
        N.ong(duoi, .0044, DA, .004)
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
    N.ong(tren, .0062, DA, .005)
    N.ong(duoi, .0074, DA, .006)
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
    for s in (-1, 1):
        tai(N, s, DA, goc=(.146 * r, -.012, -.022), dai=p['tai_dai'])

    # nét vẽ (sau khi có lưới): (đường, bán kính, màu)
    net = []
    for s in (-1, 1):
        cx, cy = s * .056, .012
        xt = p['xech'] * .007
        net.append((N.dan([(s * .024, cy - .001), (s * .044, cy + .0102 * mm + .001), (s * .066, cy + .0112 * mm + xt * .5), (s * .094, cy + .002 + xt)], .0, 10), .0030, p['den']))
        net.append((N.dan([(s * .018, may - .002), (s * .044, may + .012 + .004 * p['xech']), (s * .076, may + .016 + .006 * p['xech']), (s * .114 * r, may + .004 + .018 * p['xech'])], .0, 12),
                    .0046 * p['may_day'], p['may']))
    vien_moi = [(N.dan([(-.044 * mi, my - .003 + .009 * cu), (-.018 * mi, my + .009), (0, my + .005), (.018 * mi, my + .009), (.044 * mi, my - .003 + .009 * cu)], .0, 10), .0062, MOI),
                (N.dan([(-.038 * mi, my - .010 + .008 * cu), (-.016 * mi, my - .017), (.016 * mi, my - .017), (.038 * mi, my - .010 + .008 * cu)], .0, 10), .0068, MOI)]
    net += vien_moi
    net.append((duong(khe, 8), .0024, p['den']))
    v, n, c, t = N.luoi(p.get('so_mat', 12000))
    c = c.astype(np.float32)
    # mắt: tròng trắng hình hạnh nhân, con ngươi
    for s in (-1, 1):
        cx, cy = s * .056, .012

        def trong(q, cx=cx, cy=cy):
            return (q[:, 2] > .10) & (((q[:, 0] - cx) / .028) ** 2 + ((q[:, 1] - cy - p['xech'] * .002 * s * np.sign(q[:, 0] - cx)) / (.0092 * mm + .0008)) ** 2 < 1)

        def nguoi(q, cx=cx, cy=cy, s=s):
            return trong(q) & (np.hypot(q[:, 0] - cx + s * .002, q[:, 1] - cy - .001) < .0090)

        v, n, c, t = son_vung(v, n, c, t, trong, p['trang'])
        v, n, c, t = son_vung(v, n, c, t, nguoi, p['den'])
    for duong_, rong, mau in net:
        if len(duong_) > 1:
            v, n, c, t = son_vung(v, n, c, t, gan_duong(duong_, rong), mau)

    # ria, râu: từng sợi nhỏ phủ lên mặt, thon đầu
    if p['ria'] is not None or p['rau'] is not None:
        from tuong_ve import Khuon
        K = Khuon()
        dai_ = p['rau_dai']
        rng = np.random.default_rng(3)
        if p['ria'] is not None:
            for s in (-1, 1):
                for i in range(5):
                    dy, dx = -.0028 * i + .004, .002 * i
                    zt = N.truoc(s * .008, my + .016 + dy) or .16
                    ve = [(s * .004, my + .015 + dy, zt + .001), (s * .028, my + .017 + dy, (N.truoc(s * .028, my + .015) or .15) + .004),
                          (s * (.052 + dx), my + .002 + dy, (N.truoc(s * .05, my) or .13) + .005), (s * (.062 + dx * 2), my - .028 - dai_ * .5 + dy * 2, (N.truoc(s * .058, my - .02) or .125) + .006)]
                    K.ong(ve, [.0026, .0030, .0022, .0006], p['ria'], canh=4, muot=5)
        if p['rau'] is not None:
            for i in range(34):
                x0 = (rng.random() - .5) * .086
                y0 = -.122 * d - rng.random() * .040
                z0 = N.truoc(x0, y0)
                if z0 is None:
                    continue
                dl = .020 + dai_ + rng.random() * .018
                ve = [(x0, y0, z0 - .003), (x0 * 1.08, y0 - dl * .5, z0 + .012), (x0 * 1.02 + (rng.random() - .5) * .012, y0 - dl, z0 + .004 - dai_ * .1)]
                K.ong(ve, [.0040, .0030, .0006], p['rau'], canh=4, muot=4)
        hv, hn, hc, ht = K.xong()
        t = np.concatenate([t, ht + len(v)])
        v, n, c = np.concatenate([v, hv]), np.concatenate([n, hn]), np.concatenate([c, hc])
    return v, n, c, t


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


def son_vung(v, n, c, t, ham, mau, lan=2):
    """Tô màu vùng ham(đỉnh) -> bool; làm mịn mép bằng cách chia nhỏ tam giác ở ranh giới."""
    for _ in range(lan):
        a, b, d = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        mau_thu = np.stack([ham(q) for q in (a, b, d, (a + b) / 2, (b + d) / 2, (d + a) / 2, (a + b + d) / 3)], 1)
        bien = mau_thu.any(1) & ~mau_thu.all(1)
        canh = np.maximum(np.linalg.norm(a - b, axis=1), np.linalg.norm(b - d, axis=1))
        bien &= canh > .0030
        if not bien.any():
            break
        v, n, c, t = chia_nho(v, n, c, t, bien)
    c[ham(v)] = mau
    return v.astype(np.float32), n.astype(np.float32), c, t
