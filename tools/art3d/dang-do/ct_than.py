# Thân, tay áo, mũ dùng chung cho các pho mặc áo. Đo theo đơn vị của tuong.py.
import math
import numpy as np

import tuong
from tuong import duong
from tuong_cd import Luoi, la
import ct_chung as C

PI = math.pi


def than_ao(N, mau, vai=1.16, day_=.52, rong=.30, sau=.17, eo=.82, z=-.04, x=0.0):
    """Thân áo kín từ lòng lên cổ, bờ vai xuôi tròn."""
    H = vai - day_
    Y = np.array([day_ - .04, day_ + .10 * H, day_ + .35 * H, day_ + .60 * H, day_ + .80 * H, vai - .05 * H, vai + .06 * H, vai + .13 * H])
    X = np.array([rong * 1.02, rong * .96, rong * eo, rong * .90, rong * 1.0, rong * .88, rong * .50, rong * .24])
    F = np.array([sau * 1.05, sau, sau * .80, sau * .92, sau * .95, sau * .80, sau * .55, sau * .34])
    B = -np.array([sau * 1.0, sau, sau * .90, sau * .95, sau * 1.0, sau * .95, sau * .70, sau * .50])

    def ham(px, py, pz):
        xa, zf, zb = (np.interp(py, Y, c) for c in (X, F, B))
        zc, hz = (zf + zb) * .5 + z, (zf - zb) * .5
        q = ((np.abs(px - x) / xa) ** 2.3 + (np.abs(pz - zc) / hz) ** 2.3) ** (1 / 2.3)
        return np.maximum((q - 1) * np.minimum(xa, hz), np.maximum(Y[0] - py, py - Y[-1]))

    N.them((x - rong * 1.15, Y[0], z - sau * 1.2), (x + rong * 1.15, Y[-1], z + sau * 1.2), ham, mau, .0)


def nep_duong(N, ds, rong=.010, sau=.007, lech=.021):
    """Một nếp áo: gờ nổi kèm rãnh chìm bên cạnh, dán lên mặt trước theo (x, y)."""
    ve = N.dan(ds, 0.0, 10)
    N.nep(ve, rong, -sau)
    N.nep([(a + lech, b - lech * .3, c) for a, b, c in ve], rong * .85, sau)


def nep_co(N, x, y_vai, y_that, mau_vien, ho=.07):
    """Cổ áo chữ V hai nẹp từ vai xuống thắt lưng."""
    for s in (-1, 1):
        ve = N.dan([(x + s * a, b) for a, b in ((ho, y_vai), (ho * 1.15, y_vai - .09), (ho * .7, y_vai - .22), (.004, y_that + .04))], 0.0, 12)
        N.dai(ve, .022, -.010)
        N.son_ong([(a + s * .016, b, c) for a, b, c in ve], .0085, mau_vien)
        N.son_ong([(a - s * .016, b, c) for a, b, c in ve], .0065, mau_vien)


def tay_ao(N, vai, khuyu, co_tay, mau, r=(.088, .078, .052)):
    """Cánh tay trong áo, đắp liền vào thân."""
    N.ong([vai, khuyu], [r[0], r[1]], mau, .03)
    N.ong([khuyu, co_tay], [r[1], r[2]], mau, .02)
    v, k, c = (np.array(p, float) for p in (vai, khuyu, co_tay))
    for t, u in ((.62, .0), (.82, .02)):
        p = v + (k - v) * t
        N.nep(duong([tuple(p + (-.06, -.015 - u, .05)), tuple(p + (0, -.035 - u, .085)), tuple(p + (.06, -.015 - u, .05))], 6), .008, .006)


def ong_tay_ru(L, khuyu, co_tay, roi, mau, vien, w=.4, lot=None, ra=(0, 0, 1), sau=.014):
    """Miệng ống tay rộng rủ từ cẳng tay xuống điểm roi."""
    k, c, r = (np.array(p, float) for p in (khuyu, co_tay, roi))
    C.nep_vai(L, [tuple(k + (0, .01, .02)), tuple((k + c) / 2 + (0, 0, .03)), tuple(c + (0, -.01, .01))],
              [tuple(k + (0, -.14, 0)), tuple(r), tuple(c + (0, -.12, .02))], mau, w=w, song=2.5, sau=sau, nu=22, nv=12, vien=vien, ra=ra, lot=lot, phong=.02)


def mu_ba_tat(L, y, r, mau_nen, mau_la, mau_ngoc, cao=1.0, z=-.012, dai_ru=True, ru_den=None, toc=None):
    """Mũ Bồ Tát: đai ôm trán cao y bán kính r, năm cánh lá, búi tóc và chóp."""
    L.tien([(r * .97, 0), (r * 1.05, .008), (r * 1.06, .045), (r * 1.01, .055)], (0, y, z), mau_nen, .4, seg=36)
    L.vong((0, y + .006, z), r * 1.055, r * 1.06, .0085, C.VANG, .8)
    L.vong((0, y + .052, z), r * 1.04, r * 1.045, .0075, C.VANG, .75)
    for i in range(20):
        a = i / 20 * 2 * PI
        L.hot((math.sin(a) * r * 1.07, y + .03, math.cos(a) * r * 1.07 + z), .0105 if i % 4 == 0 else .0075, mau_ngoc if i % 4 == 0 else C.VANG)
    for do, c_, w_ in ((0, .155, .052), (42, .115, .040), (-42, .115, .040), (84, .09, .036), (-84, .09, .036)):
        a = do * PI / 180
        ra = np.array((math.sin(a), 0, math.cos(a)))
        la(L, ra * r * 1.04 + np.array((0, y + .045, z)), np.array((0, 1, 0)) + ra * .12, ra, c_ * cao, w_, w=.55)
    L.tien([(r * .86, .045), (r * .70, .10), (r * .45, .14), (r * .20, .16), (0, .165)], (0, y, z), mau_nen, .3, seg=30)
    L.tien([(r * .30, .14), (r * .36, .175 * cao), (r * .26, .21 * cao), (r * .10, .225 * cao), (0, .228 * cao)], (0, y, z - .02), toc or mau_nen, .3, seg=20)
    L.hot((0, y + .24 * cao, z - .02), .022, mau_ngoc)
    if dai_ru:
        den = ru_den or (y - .42)
        for s in (-1, 1):
            duong_ = [(s * r * 1.04, y + .02, z - .03), (s * r * 1.28, y - .12, z - .10), (s * r * 1.28, y - .28, z - .10), (s * r * 1.42, den, z + .0)]
            P = np.array(duong(duong_, 10))
            L.tam(lambda u, v, P=P, s=s: np.array([np.interp(v, np.linspace(0, 1, len(P)), P[:, i]) for i in range(3)]) + np.array((s * (u - .5) * .055, 0, .010 * math.sin(v * 14))),
                  4, 18, mau_nen, .3, day=.008)
            for lech in (-.028, .028):
                L.ong([np.array([np.interp(v, np.linspace(0, 1, len(P)), P[:, i]) for i in range(3)]) + np.array((s * lech, 0, .010 * math.sin(v * 14) + .005)) for v in np.linspace(0, 1, 10)],
                      .0052, C.VANG, .7, canh=5, muot=3)
            L.hot((s * r * 1.06, y + .02, z + .03), .024, C.VANG)


def dau_nu(da, toc=C.DEN, **kw):
    """Đầu Bồ Tát: mặt đầy hiền, mắt nhìn xuống, tóc đen rẽ ngôi dưới mũ."""
    def ve_toc(N):
        def chan(x, z):
            a = np.arctan2(x, z)
            return np.interp(np.abs(a), [0, .45, .9, 1.25, 1.5, 1.9, PI], [1.712, 1.708, 1.668, 1.61, 1.60, 1.47, 1.42])

        def ham(x, y, z):
            e = np.sqrt((x / .196) ** 2 + ((y - 1.64) / .204) ** 2 + ((z + .018) / .212) ** 2)
            return np.maximum((e - 1) * .20, chan(x, z) - y)

        N.them((-.23, 1.40, -.26), (.23, 1.87, .22), ham, toc, .004)
        for i in range(-5, 6):                                        # sợi tóc chải xuôi
            x0 = i * .030
            N.nep(N.dan([(x0 * .25, 1.80), (x0 * .7, 1.765), (x0 * 1.05, 1.722)]), .0045, .003)

    p = dict(da=da, rong=.95, ham=.92, ma=1.06, mieng=.82, cuoi=.35, mo_mat=.34, may_day=.55, may_cong=1.25, mui=.9, co=.95, nep_co=3,
             trong_mat=(225, 205, 175, 1), toc=ve_toc)
    p.update(kw)
    return C.dau(**p)
