# Phù điêu và linh vật dùng chung cho giáp Hộ pháp, Kim Cương: hổ phù, lân, hoa nổi, tay.
import math
import numpy as np

import tuong
from tuong_cd import dv
from tuong_ve import (Khuon, xoay, SON, SON_SAM, VANG, VANG_SANG, VANG_CU, LAM, XAM, DEN, NGA, NAU, NAU_SAM)

PI = math.pi
NGA_CU = (186, 150, 92, 1)       # răng ngà đã ngả vàng


def khung(huong, len_=(0, 1, 0)):
    """Ma trận cột (phải, lên, ra) cho một mảng phù điêu quay mặt theo huong."""
    w = dv(huong)
    v = np.array(len_, float)
    v = dv(v - w * (v @ w))
    u = np.cross(v, w)
    return np.stack([u, v, w], 1)


def dat(K, con, tam, R, co=1.0):
    """Đặt khuôn phù điêu dựng trong toạ độ riêng (phải, lên, ra) vào tượng, giữ từng mảnh để còn giảm mặt."""
    co = np.array((co, co, co) if np.isscalar(co) else co, float)
    cu = 0
    for v, n, c, t in zip(con.V, con.N, con.C, con.I):
        K.them_san((v * co) @ R.T + np.array(tam, float), dv((n / co) @ R.T), c, t - cu)
        cu += len(v)


def _them_san(self, v, n, c, t):
    self.V.append(np.array(v, float))
    self.N.append(np.array(n, float))
    self.C.append(np.array(c, float))
    self.I.append(np.asarray(t, np.int64) + self.nv)
    self.nv += len(v)


Khuon.them_san = _them_san


def ho_phu(K, tam, rong, cao, huong=(0, 0, 1), len_=(0, 1, 0), vang=VANG, sang=VANG_SANG, cu=VANG_CU, day=1.0, rau=True):
    """Mặt hổ phù thếp vàng: trán, mày xoắn, mắt lồi, mũi sư tử, miệng nhe răng, bờm và râu."""
    H = Khuon(K.muc)
    # toạ độ chuẩn: rộng 2 (u từ -1 đến 1), cao 2
    H.ep((0, 0, -.06), (.86, .82, .24), cu, nu=28, nv=16)
    for s in (-1, 1):
        H.ep((s * .36, .22, .14), (.18, .14, .15), sang, nu=12, nv=10)                   # mắt
        H.ep((s * .35, .215, .29), (.058, .058, .038), DEN, nu=8, nv=6)
        H.ong([(s * .36 + .22 * math.cos(a), .22 + .19 * math.sin(a), .20) for a in np.linspace(0, 2 * PI, 14)], .040, sang, canh=5, muot=2)
        H.ong([(s * .08, .36, .28), (s * .30, .52, .32), (s * .58, .50, .22), (s * .74, .36, .10)], [.07, .11, .09, .04], sang, canh=7, muot=5)   # mày
        H.xoan((s * .76, .24, .08), (0, 0, 1), (s, .6, 0), .17, .075, vang, chieu=-s)
        H.xoan((s * .80, -.18, .04), (0, 0, 1), (s, .1, 0), .19, .075, vang, chieu=-s)
        H.xoan((s * .62, -.52, .06), (0, 0, 1), (s, -.5, 0), .17, .070, vang, chieu=-s)
        H.ep((s * .42, -.10, .16), (.20, .15, .13), vang, nu=10, nv=8)                 # má
        H.ep((s * .17, -.06, .36), (.14, .12, .13), sang, nu=10, nv=8)                 # cánh mũi
        H.ep((s * .17, -.09, .475), (.055, .040, .030), DEN, nu=8, nv=6)
        H.ong([(s * .70, .52, .02), (s * .84, .76, .05), (s * .74, .96, .02)], [.12, .075, .02], vang, canh=7, muot=4)    # tai
        H.ong([(s * .40, -.36, .34), (s * .40, -.52, .36), (s * .37, -.62, .33)], [.060, .040, .012], NGA_CU, canh=6, muot=3)  # nanh
    H.ep((0, .02, .36), (.16, .17, .17), sang, nu=14, nv=10)                           # chóp mũi
    H.ong([(0, .06, .40), (0, .32, .26), (0, .48, .24)], [.10, .07, .09], vang, canh=8, muot=4)
    H.ong([(-.62, -.22, .16), (-.34, -.32, .34), (0, -.27, .42), (.34, -.32, .34), (.62, -.22, .16)], [.05, .085, .095, .085, .05], sang, canh=8, muot=5)   # môi trên
    H.ep((0, -.44, .14), (.46, .17, .14), SON_SAM, nu=16, nv=8)                          # lòng miệng
    for i in range(-3, 4):
        H.ong([(i * .095, -.35, .36), (i * .097, -.46, .34)], [.034, .018], NGA_CU, canh=5, muot=2)
    H.ong([(-.52, -.48, .14), (-.24, -.62, .30), (0, -.65, .33), (.24, -.62, .30), (.52, -.48, .14)], [.04, .07, .075, .07, .04], vang, canh=8, muot=4)
    # lá trán
    for i, (x, h) in enumerate(((0, .45), (-.26, .34), (.26, .34), (-.48, .24), (.48, .24))):
        H.ong([(x, .54, .14), (x * 1.08, .54 + h * .55, .20), (x * 1.16, .54 + h, .06)], [.11, .09, .012], sang if i == 0 else vang, canh=7, muot=4, det=.6)
    H.ep((0, .62, .27), (.095, .095, .07), SON, nu=10, nv=8)
    if rau:
        for i in range(-5, 6):
            x = i * .125
            H.ong([(x * .9, -.62, .16), (x * 1.08, -.86 - .05 * (1 - abs(i) / 5), .20), (x * 1.2 + .03 * (i % 2), -1.06 + abs(i) * .022, .08)], [.075, .058, .012], vang if i % 2 else cu, canh=5, muot=4)
    dat(K, H, tam, khung(huong, len_), (rong / 2, cao / 2, rong / 2 * .62 * day))


def hoa(K, tam, r, huong=(0, 0, 1), mau=VANG, loi=SON, canh_=8, day=1.0):
    """Hoa cúc nổi: vòng cánh, nhuỵ."""
    H = Khuon(K.muc)
    for i in range(canh_):
        a = i * 2 * PI / canh_
        H.ong([(math.cos(a) * .25, math.sin(a) * .25, .10), (math.cos(a) * .66, math.sin(a) * .66, .14), (math.cos(a) * .98, math.sin(a) * .98, .02)], [.10, .24, .04], mau, canh=5, muot=3, det=.55)
    H.ep((0, 0, .14), (.30, .30, .20), loi, nu=10, nv=8)
    H.ong([(math.cos(a) * .34, math.sin(a) * .34, .14) for a in np.linspace(0, 2 * PI, 14)], .07, VANG_SANG, canh=5, muot=2)
    dat(K, H, tam, khung(huong), (r, r, r * .5 * day))


def hat_day(K, diem, r, mau=VANG, buoc=None, muot=8):
    """Chuỗi hạt tròn dọc theo đường."""
    P = np.array(tuong.duong([tuple(p) for p in diem], muot), float)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    buoc = buoc or r * 2.3
    for x in np.arange(r, d[-1], buoc):
        p = [np.interp(x, d, P[:, i]) for i in range(3)]
        K.ep(p, r, mau, nu=7, nv=5)


def ban_tay(K, goc, huong, phap, mau, co=.15, ben=1, k=1.6, an=False, vong=None, so_mat=1400):
    """Bàn tay của tuong.py (nặn trường), tô lại màu da sơn."""
    T = tuong.ban_tay(goc, huong, phap, co, ben, k=k, an=an, vong_=vong is not None)
    T.nuong = False
    T.thay = {tuong.DA: mau, tuong.VIEN: vong or tuong.VIEN}
    v, n, c, t = T.luoi(so_mat)
    K.them_san(v, n, c.astype(float), t)


RANG = (188, 166, 122, 1)      # ngà răng đã xỉn


def lan(K, tam, quay=0.0, co=1.0, mau=NAU, toi=NAU_SAM):   # đầu to, bờm dày
    """Đầu lân nâu cánh gián: trán gồ, mắt lồi, mũi to, miệng há nhe răng, mày và bờm xoắn."""
    H = Khuon(K.muc)
    H.ep((0, .02, -.05), (.17, .155, .16), mau, nu=28, nv=18)
    H.ep((0, -.015, .10), (.125, .072, .105), mau, nu=24, nv=12)                           # mõm trên
    H.ep((0, .035, .20), (.058, .045, .045), mau, nu=14, nv=10)                           # mũi
    for s in (-1, 1):
        H.ep((s * .033, .026, .232), (.020, .016, .014), toi, nu=8, nv=6)
        H.ep((s * .068, .072, .100), (.031, .027, .026), (178, 156, 118, 1), nu=14, nv=10)          # mắt mở, ngà xỉn
        H.ong([(s * .068 + .033 * math.cos(g), .072 + .029 * math.sin(g), .110) for g in np.linspace(0, 2 * PI, 14)], .0065, VANG_CU, canh=5, muot=2)   # viền mắt thếp
        H.ep((s * .068, .070, .124), (.015, .016, .008), DEN, nu=10, nv=8)
        H.ong([(s * .036, .076, .112), (s * .056, .090, .128), (s * .084, .090, .122), (s * .102, .076, .104)], [.008, .012, .012, .007], mau, canh=8, muot=5)  # mí trên
        H.ong([(s * .04, .056, .114), (s * .068, .048, .126), (s * .096, .056, .108)], .007, DEN, canh=5, muot=4)
        H.ong([(s * .02, .10, .125), (s * .07, .138, .125), (s * .13, .12, .07)], [.022, .034, .018], toi, canh=8, muot=5)  # mày
        for i in range(3):
            H.xoan((s * (.04 + .035 * i), .128 - .006 * i, .128 - .02 * i), (0, .3, 1), (s, .4, 0), .026, .011, XAM, chieu=-s)
        H.ong([(s * .12, .11, -.05), (s * .185, .17, -.07), (s * .17, .23, -.08)], [.04, .028, .006], mau, canh=8, muot=4)   # tai
        for j, (y, z) in enumerate(((.07, -.03), (-.01, -.01), (-.085, .01), (.10, -.12), (.00, -.14))):
            H.xoan((s * (.165 - .008 * j), y, z), (s, 0, .45), (0, .2, -1), .058, .022, mau if j % 2 else toi, chieu=s)
        H.ong([(s * .078, -.052, .185), (s * .086, -.076, .188), (s * .080, -.094, .176)], [.016, .010, .003], RANG, canh=6, muot=3)   # nanh trên cong
        H.ong([(s * .066, -.135, .158), (s * .074, -.115, .170), (s * .070, -.096, .166)], [.012, .008, .003], RANG, canh=6, muot=3)
    H.ep((0, -.085, .075), (.10, .045, .085), SON, nu=20, nv=10)                             # lòng miệng đỏ
    H.ong([(-.11, -.04, .08), (-.085, -.055, .165), (0, -.058, .198), (.085, -.055, .165), (.11, -.04, .08)], [.018, .019, .017, .019, .018], SON, canh=8, muot=5)
    for i in range(-3, 4):
        H.ong([(i * .022, -.062, .19 - abs(i) * .006), (i * .022, -.078 - .003 * (i % 2), .19 - abs(i) * .007)], [.0108, .0085], RANG, canh=5, muot=2)   # hàng răng liền, mòn
        H.ong([(i * .019, -.126, .165 - abs(i) * .006), (i * .019, -.112 + .003 * (i % 2), .170 - abs(i) * .006)], [.0095, .0075], RANG, canh=5, muot=2)
    H.ep((0, -.145, .055), (.105, .04, .105), mau, nu=20, nv=10)                             # hàm dưới
    H.ong([(-.10, -.12, .09), (-.07, -.138, .165), (0, -.142, .18), (.07, -.138, .165), (.10, -.12, .09)], .017, mau, canh=8, muot=5)
    for i in range(-3, 4):
        H.xoan((i * .036, -.175 - .012 * (i % 2), .08 - abs(i) * .012), (0, -.3, 1), (i * .3, -1, 0), .036, .015, toi, chieu=1 if i < 0 else -1)
    H.xoan((0, .135, .07), (0, .5, 1), (0, 1, 0), .045, .018, mau)
    for hang, (do_, r_) in enumerate(((.30, .036), (.72, .040), (1.14, .038))):        # bờm xoắn dày ôm quanh đầu
        so = (13, 11, 7)[hang]
        for i in range(so):
            g = -PI * .22 + i / (so - 1) * PI * 1.44
            huong = np.array((math.cos(g) * math.cos(do_), math.sin(g) * math.cos(do_), -math.sin(do_)))
            H.xoan(huong * (.178, .165, .17) + (0, .005, -.02), huong, (math.cos(g), math.sin(g) - .6, 0), r_, .018, toi if (i + hang) % 2 else mau, chieu=1 if i % 2 else -1, so=13, canh=5, muot=1)
    for i in range(-2, 3):
        H.xoan((i * .052, -.225, .035 - abs(i) * .014), (0, -.4, 1), (i * .3 + .01, -1, 0), .034, .015, mau if i % 2 else toi, chieu=1 if i < 0 else -1, so=13, canh=5, muot=1)
    dat(K, H, tam, xoay(quay), co)


def nam_tay(K, tam, truc, ra, mau, co=1.0, vong=None):
    """Nắm tay quanh cán: tam là tim cán, truc là chiều cán, ra là phía mu bàn tay."""
    t, a = np.array(tam, float), dv(truc)
    r = np.array(ra, float)
    r = dv(r - a * (r @ a))
    b = np.cross(a, r)
    for i in range(4):                                    # bốn ngón quấn vòng quanh cán, ngón trỏ ở trên
        h = t + a * (.052 - .035 * i) * co
        d = [h + (r * math.cos(g) + b * math.sin(g)) * q * co for g, q in ((-.5, .040), (.45, .046), (1.6, .043), (2.75, .040), (3.75, .036))]
        K.ong([tuple(x) for x in d], [.019 * co, .019 * co, .0175 * co, .0165 * co, .014 * co], mau, canh=8, muot=6)
    K.ep(tuple(t + r * .030 * co - b * .012 * co), np.array((.045, .066, .045)) * co, mau, nu=14, nv=10)      # mu bàn tay
    K.ong([tuple(t + (a * .055 + r * .030 - b * .030) * co), tuple(t + (a * .078 + r * .004 + b * .030) * co), tuple(t + (a * .062 - r * .028 + b * .030) * co)],
          [.024 * co, .019 * co, .014 * co], mau, canh=8, muot=6)      # ngón cái
    K.ong([tuple(t + (r * .040 - b * .030 - a * .010) * co), tuple(t + (r * .030 - b * .085 - a * .022) * co)], [.043 * co, .040 * co], mau, canh=10, muot=4)  # cổ tay
