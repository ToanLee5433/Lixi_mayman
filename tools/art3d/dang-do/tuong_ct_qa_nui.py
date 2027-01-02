# Cặp Quan Âm ngồi trên núi đá ở lớp giữa Tam Bảo chùa Keo (ảnh 02-tam-bao: quan-am-toa-son-thang-1, -2):
#   qa_be_tre   bên trái người xem: ôm em bé trắng trước ngực (dân gian gọi Quan Âm tống tử / Thị Kính; chưa thấy tên ở Keo)
#   qa_ngoi_nui bên phải người xem: ngồi núi, một gối dựng, tay đặt trên gối, mây cuộn một bên
# Dáng, màu, núi và mảng mây sau lưng lấy theo đúng hai ảnh đó.
import math
import numpy as np

import tuong
import tuong_cd
from tuong_cd import Luoi, tay_luoi
import ct_chung as C
import ct_than as T
from ct_dap import Dap

PI = math.pi
DA = (224, 182, 118, 1)             # mặt thếp vàng ngà như ảnh
AO = (188, 102, 32, 2)
AO2 = (150, 62, 22, 2)
AO_SANG = (220, 142, 42, 2)
DO = (132, 30, 30, 1)
MU = (26, 34, 58, 1)
MU_DO = (150, 32, 28, 1)
BE = (230, 206, 166, 1)
MU_DEN = (24, 30, 50, 1)
HAT_MU = (120, 158, 174, 1)
TEAL = (52, 124, 122, 1)
LUC_SANG = (104, 166, 92, 0)
TRANG_DA = (196, 196, 182, 0)
DO_DA = (140, 56, 44, 0)
NUI = (46, 76, 90, 0)
NUI_TOI = (32, 44, 62, 0)
NUI_LUC = (70, 124, 82, 0)
NUI_NHAT = (112, 158, 164, 0)
MAY = (80, 128, 150, 0)
MAY_NHAT = (188, 196, 184, 0)
MAY_VANG = (190, 150, 92, 0)


def nui():
    N = C.khoi((-.66, -.04, -.48), (.66, .64, .50), .0085, min_=.7, mau_nen=NUI_TOI)
    for x, y, z, rx, ry, rz in ((0, .20, -.02, .46, .27, .32), (-.34, .12, .08, .22, .22, .22), (.34, .13, .06, .22, .22, .22), (-.10, .09, .22, .20, .15, .16),
                                (.17, .10, .20, .19, .17, .16), (-.40, .34, -.08, .17, .17, .20), (.40, .33, -.08, .17, .17, .20), (0, .34, -.10, .40, .15, .26)):
        C.tron_da(N, x, y, z, rx, ry, rz, NUI_TOI, .045, 2.0)
    C.to_dom(N, NUI, .18, 1.3, .4)
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    N.f = np.maximum(N.f, (-y).astype(np.float32))
    return N


MANG_NUI = ([(x, y, rx, ry, q, NUI_LUC) for x, y, rx, ry, q in ((-.44, .17, .045, .13, .35), (-.17, .10, .040, .095, -.25), (.09, .15, .050, .125, .15), (.33, .11, .036, .095, -.4), (.48, .26, .032, .085, .2), (-.52, .32, .030, .070, -.2))]
            + [(x, y, rx, ry, q, NUI_NHAT) for x, y, rx, ry, q in ((-.30, .27, .028, .080, -.35), (.21, .26, .030, .085, .45), (-.03, .07, .028, .060, .1), (.42, .37, .022, .055, -.3))]
            + [(x, y, rx, ry, q, LUC_SANG) for x, y, rx, ry, q in ((-.36, .10, .026, .075, .6), (-.09, .22, .036, .100, -.45), (.25, .07, .034, .085, .35), (.41, .17, .024, .070, -.2), (.01, .31, .022, .055, .9))]
            + [(x, y, rx, ry, q, TRANG_DA) for x, y, rx, ry, q in ((-.24, .05, .018, .050, -.7), (.16, .31, .018, .048, -.9), (.48, .11, .016, .045, .6), (-.49, .08, .018, .040, .2))]
            + [(x, y, rx, ry, q, DO_DA) for x, y, rx, ry, q in ((-.06, .12, .016, .050, -.2), (.31, .21, .016, .042, .8), (-.40, .30, .015, .040, .4))])


def may(L, x, y, z, r, mau, vien, huong=1):
    """Cụm mây cuộn: một dải xoắn ốc dẹt."""
    ds = [(x + huong * math.cos(t) * r * (1 - t / (3.6 * PI)), y + math.sin(t) * r * (1 - t / (3.6 * PI)), z + .004 * t) for t in np.linspace(-PI * .5, PI * 2.4, 24)]
    L.ong(ds, [r * .30] * 12 + [r * .17] * 12, mau, canh=7, muot=3, det=.55)
    L.ong([(a, b, c + r * .20) for a, b, c in ds], r * .055, vien, canh=4, muot=2)


def nen_trai():
    """Sau lưng pho bế trẻ: mảng mây đá dựng cao loang xanh, kem, vàng, trên có một đĩa tròn."""
    N = C.da_phang(0, 0, -.27, .035, [(-.50, .40), (-.40, .80), (-.47, 1.08), (-.34, 1.18), (-.40, 1.44), (-.30, 1.58), (-.30, 1.72), (-.18, 1.84), (-.02, 1.90),
                                      (.15, 1.85), (.27, 1.74), (.29, 1.60), (.40, 1.46), (.33, 1.30), (.44, 1.18), (.37, .98), (.49, .74), (.46, .40)], mau=MAY)
    return N


def nen_phai():
    N = C.da_phang(0, 0, -.27, .035, [(-.52, .40), (-.46, .74), (-.35, .72), (-.36, 1.12), (-.22, 1.24), (-.22, 1.56), (-.08, 1.62), (.04, 1.72), (.15, 1.58),
                                      (.26, 1.54), (.24, 1.24), (.38, 1.10), (.34, .92), (.52, .84), (.47, .40)], mau=NUI_TOI)
    return N


MANG_TRAI = ([(x, y, rx, ry, q, MAY_NHAT) for x, y, rx, ry, q in ((-.33, .62, .075, .20, .25), (-.28, 1.30, .065, .17, -.35), (.02, 1.76, .14, .055, .15), (.33, .88, .060, .19, -.2), (.24, 1.50, .055, .12, .6))]
             + [(x, y, rx, ry, q, MAY_VANG) for x, y, rx, ry, q in ((-.35, .98, .055, .15, -.15), (-.15, 1.60, .055, .13, .7), (.20, 1.70, .050, .10, -.8), (.38, .62, .048, .15, .35), (-.22, .80, .045, .11, .5))]
             + [(x, y, rx, ry, q, NUI) for x, y, rx, ry, q in ((-.40, .78, .050, .14, -.4), (-.25, 1.45, .045, .11, .3), (.30, 1.22, .055, .16, .25), (.40, .80, .042, .12, -.5), (.10, 1.66, .045, .09, 1.1))])
MANG_PHAI = ([(x, y, rx, ry, q, NUI_LUC) for x, y, rx, ry, q in ((-.40, .55, .050, .15, .3), (.37, .66, .055, .17, -.25), (-.24, .95, .040, .14, -.15), (.28, 1.30, .045, .12, .4), (-.10, 1.45, .040, .10, -.7))]
             + [(x, y, rx, ry, q, NUI) for x, y, rx, ry, q in ((-.30, .70, .055, .16, -.35), (.44, .80, .040, .10, .3), (.24, .98, .045, .15, .15), (-.18, 1.14, .042, .11, .45), (.10, 1.58, .055, .09, 1.0))])


def may_trai(L):
    for x, y, r, mau, h in ((-.27, 1.40, .085, MAY_NHAT, 1), (-.20, 1.66, .075, MAY_VANG, -1), (.17, 1.66, .085, MAY, -1), (.30, 1.44, .075, MAY_NHAT, -1),
                            (.34, 1.14, .070, MAY, -1), (-.38, 1.06, .070, MAY, 1)):
        may(L, x, y, -.225, r, mau, MAY_VANG, h)
    # đĩa tròn trên đỉnh vòm mây
    L.hot((-.04, 1.83, -.22), .078, (150, 98, 66, 1), det=.34)
    L.hot((-.04, 1.83, -.196), .050, (190, 142, 100, 1), det=.2)
    L.ong([(-.04 + math.cos(a) * .078, 1.83 + math.sin(a) * .078, -.212) for a in np.linspace(0, 2 * PI, 20)], .011, (112, 58, 44, 1), canh=6, muot=2)


def may_phai(L):
    for x, y, r, mau, h in ((.27, 1.40, .090, MAY, -1), (.43, 1.12, .095, TEAL, -1), (.40, .96, .070, MAY_NHAT, 1), (-.22, 1.50, .070, MAY, 1)):
        may(L, x, y, -.215, r, mau, MU_DO, h)
    # cụm mây cuộn dựng bên vai, chân có núm đỡ
    may(L, .40, 1.02, .04, .085, TEAL, MU_DO, -1)
    may(L, .36, 1.16, .02, .062, MAY_NHAT, MU_DO, 1)
    L.ong([(.40, .74, .06), (.41, .85, .06), (.39, .94, .05)], [.035, .022, .028], (210, 176, 122, 1), canh=8, muot=3)


class Phong:
    """Áp độ phóng riêng của đầu sơn màu trước khi đặt lên thân."""

    def __init__(self, khoi, co, tam):
        self.khoi, self.co, self.tam = khoi, np.array(co, np.float32), np.array(tam, np.float32)
        self.phu = [(Phong(p, co, tam), g, x) for p, g, x in getattr(khoi, 'phu', [])]

    def luoi(self, x):
        v, n, c, t = C.them_hat(self.khoi, x, self.khoi.luoi(x))
        v = self.tam + (v - self.tam) * self.co
        n = n / self.co
        n = n / np.linalg.norm(n, axis=1, keepdims=True)
        return v.astype(np.float32), n.astype(np.float32), c, t


def mu_qa(L):
    """Mũ Quan Âm như ảnh: vành xanh đen đính hạt, dải lụa đỏ uốn quanh, búi tóc cao có hai núm tròn, dải đỏ rủ hai bên."""
    rx, rz = .226, .250
    sz = rz / rx
    L.tien([(rx, 1.668), (rx * 1.03, 1.70), (rx * .98, 1.735), (rx * .90, 1.755)], (0, 0, -.012), MU_DEN, seg=36, sz=sz)
    L.tien([(rx * .90, 1.755), (rx * .72, 1.808), (rx * .44, 1.842), (0, 1.856)], (0, 0, -.012), tuong_cd.DEN_TOC, seg=28, sz=sz)
    for k in range(34):                                                # hàng hạt xanh ôm trán
        a = (k / 34) * 2 * PI
        L.hot((math.sin(a) * rx * 1.02, 1.674, math.cos(a) * rz * 1.02 - .012), .0125, HAT_MU if k % 2 else (36, 66, 104, 1))
    L.ong([(math.sin(a) * rx * 1.04, 1.722 + .017 * math.sin(a * 10), math.cos(a) * rz * 1.04 - .012) for a in np.linspace(0, 2 * PI, 60)],
          .0105, MU_DO, canh=6, muot=2)
    L.vong((0, 1.757, -.012), rx * .915, rz * .915, .007, tuong.VIEN, .85, n=36)
    tuong_cd.canh_hoa(L, (0, 1.728, rz + .006), (0, .1, 1), .045, tuong_cd.DO_MU)
    for s in (-1, 1):
        a = s * .95
        tuong_cd.canh_hoa(L, (math.sin(a) * rx * 1.035, 1.728, math.cos(a) * rz * 1.035 - .012), (math.sin(a), .05, math.cos(a)), .030, tuong_cd.DO_MU)
    L.tien([(.105, 1.835), (.122, 1.885), (.108, 1.935), (.06, 1.968), (0, 1.975)], (0, 0, -.015), MU_DEN, seg=22)          # búi tóc
    for y, r in ((1.868, .124), (1.915, .117)):
        L.vong((0, y, -.015), r, r, .010, MU_DO, .7, n=24)
    for s in (-1, 1):
        L.hot((s * .047, 1.992, -.005), .047, (22, 30, 52, 1))
        L.hot((s * .047, 1.995, .040), .012, HAT_MU)
    L.hot((0, 1.905, .108), .020, tuong.VIEN, .9)
    for s in (-1, 1):                                                  # dải đỏ rủ sau tai xuống vai
        ds = [(s * rx * .98, 1.715, -.03), (s * .258, 1.58, -.05), (s * .232, 1.40, -.06), (s * .252, 1.24, -.035), (s * .305, 1.13, .0)]
        L.ong(ds, [.016, .026, .020, .024, .010], MU_DO, canh=8, muot=4, det=.4)
        L.ong([(x + s * .022, y, z + .006) for x, y, z in ds], .0055, tuong.VIEN, .8, canh=4, muot=4)
    tuong_cd.toc_ben(L)


def dau_va_mu(khan_phu):
    mat = {'phong': (np.array((1.12, 1.10, 1.14), np.float32), tuong_cd.PHONG_CD[1]), 'mo': .72, 'cong': .92, 'mieng': .90, 'tron': (1.0, .94, .88)}
    ds = tuong_cd._mat_nga(da=DA, toc=True, mat=mat)
    dau = [(Phong(k[0], *k[3]) if len(k) > 3 else k[0], k[1], k[2]) for k in ds]
    co = .70
    dat = C.xoay_quanh((0, 1.23, 0), cui=.07, doi=(0, .035, .012), phong=co)
    ra = [(C.Bien(p, dat), min(gan, 9000) if gan is not True else True, min(xa, 1300) if xa is not False else False) for p, gan, xa in dau]

    def mu(L):
        mu_qa(L)
        if khan_phu:                                                    # mảnh mây vàng bên thái dương, như ảnh pho bên phải
            return
        may(L, .285, 1.72, .03, .062, TEAL, MU_DO, -1)
        L.ong([(.24, 1.80, .0), (.29, 1.855, .0), (.27, 1.90, .01)], [.030, .024, .010], MAY_VANG, canh=7, muot=3)

    return ra + [(C.Bien(Luoi(mu), dat), True, False)]


def than_chung(N, mau=AO):
    T.than_ao(N, mau, vai=1.14, day_=.56, rong=.255, sau=.150, z=-.05)
    for s in (-1, 1):
        N.cau((s * .22, 1.06, -.06), (.10, .10, .11), mau, .07)


def ong_ru(D, khuyu, co_tay, roi, mau, vien, ra):
    """Miệng ống tay rộng rủ từ cẳng tay xuống điểm roi, đắp đặc."""
    k, c, r = (np.array(p, float) for p in (khuyu, co_tay, roi))
    D.tam([tuple(k + (0, .01, .02)), tuple((k + c) / 2 + (0, 0, .03)), tuple(c + (0, -.01, .01))],
          [tuple(k + (0, -.14, 0)), tuple(r), tuple(c + (0, -.12, .02))], day=.010, mau=mau, mau_gau=vien, r_gau=.012,
          song=2.5, sau=.012, phong=.02, n=90, ra=ra)


def be_tre():
    N = C.khoi((-.58, .24, -.34), (.58, 1.30, .50), .0065, min_=.7)
    than_chung(N)
    # chân xếp ngang dưới váy đỏ
    N.cau((0, .60, .03), (.34, .11, .24), DO, .03)
    for s in (-1, 1):
        N.cau((s * .33, .585, .11), (.15, .105, .15), DO, .05)
        N.ong([(s * .34, .575, .17), (-s * .02, .555, .27)], [.088, .06], DO, .04)
    T.nep_co(N, 0, 1.16, .74, C.VANG, .075)
    T.tay_ao(N, (-.24, 1.08, -.05), (-.35, .84, .05), (-.14, 1.04, .21), AO)
    T.tay_ao(N, (.24, 1.08, -.05), (.34, .81, .07), (.14, .95, .23), AO)
    for x in (-.17, -.08, .08, .17):
        T.nep_duong(N, [(x, 1.0), (x * 1.15, .80), (x * 1.3, .64)], .011, .009)
    for s in (-1, 1):
        for d in (0, .075, .15):
            T.nep_duong(N, [(s * .20, 1.08 - d), (s * .13, .99 - d), (s * .04, .945 - d)], .010, .008, .018 * s)
    D = Dap(N)
    ong_ru(D, (-.34, .84, .07), (-.16, 1.02, .22), (-.28, .60, .23), AO, C.VANG, (-.3, 0, 1))
    ong_ru(D, (.33, .81, .09), (.16, .93, .24), (.30, .57, .24), AO, C.VANG, (.3, 0, 1))
    # váy đỏ phủ mỏm đá: nếp dày, gấu lượn cuộn mép
    D.tam([(-.38, .61, .18), (0, .60, .30), (.38, .61, .18)], [(-.46, .40, .26), (-.20, .34, .37), (.02, .44, .38), (.22, .30, .38), (.46, .42, .24)],
          day=.012, mau=DO, mau_gau=C.VANG, r_gau=.011, song=9, sau=.036, n=150, ra=(0, .2, 1))
    return N


def em_be():
    """Em bé sơn trắng ngồi trong lòng tay, mặt nhìn ra."""
    N = C.khoi((-.22, .68, .08), (.18, 1.20, .42), .0048, min_=.6, mau_nen=BE)
    N.cau((-.065, 1.075, .235), (.068, .072, .064), BE, .02)             # đầu
    for s in (-1, 1):
        N.cau((-.065 + s * .068, 1.072, .235), (.012, .018, .012), BE, .006)
        N.cau((-.065 + s * .030, 1.058, .272), (.024, .020, .020), BE, .014)      # má phúng phính
    N.cau((-.065, 1.063, .298), (.008, .008, .008), BE, .006)
    N.cau((-.065, 1.135, .228), (.050, .022, .048), (60, 44, 34, 1), .006)   # chỏm tóc
    N.ong([(-.055, 1.02, .22), (-.02, .90, .245)], [.050, .056], BE, .025)   # thân
    N.cau((-.015, .875, .25), (.062, .05, .055), BE, .03)
    N.ong([(-.09, .985, .24), (-.125, .915, .28), (-.085, .875, .30)], [.023, .019, .017], BE, .012)
    N.ong([(-.025, .99, .25), (.030, .945, .29), (-.005, .915, .315)], [.023, .019, .017], BE, .012)
    N.ong([(-.035, .865, .27), (-.075, .835, .34), (-.055, .745, .35)], [.035, .027, .020], BE, .012)
    N.ong([(.005, .865, .27), (.050, .835, .34), (.052, .745, .35)], [.035, .027, .020], BE, .012)
    for x in (-.055, .052):
        N.cau((x, .730, .362), (.022, .016, .030), BE, .006)
    return N


def mat_be(L):
    """Mắt cười khép, mày, miệng của em bé."""
    def z(x, y):
        return .235 + .064 * math.sqrt(max(0.0, 1 - ((x + .065) / .068) ** 2 - ((y - 1.075) / .072) ** 2)) + .0035

    def net(ds, r, mau):
        L.ong([(x, y, z(x, y)) for x, y in ds], r, mau, canh=5, muot=2)

    for s in (-1, 1):
        x = -.065 + s * .026
        net([(x - .012, 1.080), (x, 1.0865), (x + .012, 1.080)], [.0012, .0030, .0012], C.DEN)
        net([(x - .013, 1.097), (x, 1.102), (x + .013, 1.097)], [.0006, .0014, .0006], (96, 70, 46, 1))
    net([(-.079, 1.047), (-.065, 1.041), (-.051, 1.047)], [.0015, .0036, .0015], C.MOI_SON)


def qa_be_tre():
    tay_tren = tay_luoi((-.135, 1.07, .215), (.35, .40, .55), (.75, 0, .2), co=.45, ben=1, k=1.0, mau=DA, w=.6)
    tay_duoi = tay_luoi((.125, .965, .235), (-1, .10, .45), (-.1, 1, .15), co=.40, ben=-1, k=1.05, mau=DA, w=.6)
    be = C.xoay_quanh((-.02, .88, .27), nghieng=-.10, doi=(-.035, .215, .0), phong=1.10)
    Nt, Bt = nui(), nen_trai()
    return dau_va_mu(True) + [(be_tre(), 18000, 2200), (C.Bien(em_be(), be), 3200, 500), (C.Bien(Luoi(mat_be), be), True, False), tay_tren, tay_duoi,
                              (Nt, 7000, 800), (Luoi(C.mang_son(Nt, MANG_NUI)), True, False),
                              (Bt, 3600, 600), (Luoi(C.mang_son(Bt, MANG_TRAI)), True, False), (Luoi(may_trai), True, False)]


def ngoi_nui():
    N = C.khoi((-.58, .26, -.34), (.60, 1.30, .52), .0065, min_=.7)
    than_chung(N, AO_SANG)
    # gối phải người xem dựng, chân kia gập ngang
    N.cau((-.03, .59, .03), (.33, .11, .22), AO_SANG, .03)
    N.cau((-.31, .585, .12), (.17, .105, .16), AO_SANG, .05)
    N.ong([(-.33, .575, .18), (.0, .555, .30)], [.09, .058], AO_SANG, .04)
    N.ong([(.10, .62, .02), (.235, .86, .19)], [.10, .078], AO_SANG, .04)       # đùi dựng
    N.cau((.238, .875, .20), (.085, .085, .085), AO_SANG, .02)
    N.ong([(.238, .87, .21), (.255, .585, .28)], [.08, .058], AO_SANG, .02)
    T.nep_co(N, 0, 1.16, .74, C.VANG, .075)
    T.tay_ao(N, (-.24, 1.08, -.05), (-.33, .80, .03), (-.14, .72, .22), AO_SANG)
    T.tay_ao(N, (.24, 1.08, -.05), (.37, .86, .01), (.265, .925, .20), AO_SANG)
    for x in (-.15, -.06, .05):
        T.nep_duong(N, [(x, 1.02), (x * 1.2, .84), (x * 1.3, .66)], .011, .009)
    for s in (-1, 1):
        for d in (0, .08):
            T.nep_duong(N, [(s * .20, 1.07 - d), (s * .14, .97 - d), (s * .07, .93 - d)], .010, .009, .018 * s)
    ve = N.dan([(-.22, .80), (-.08, .765), (.08, .775), (.17, .81)])
    N.dai(ve, .026, -.012)
    N.son_ong(ve, .020, C.VANG)
    for x, y in ((0, .99), (0, .945)):
        z = N.truoc(x, y)
        N.cau((x, y, z), (.030, .024, .018), C.VANG, .006)
    D = Dap(N)
    ong_ru(D, (-.33, .80, .05), (-.15, .72, .23), (-.30, .55, .25), AO_SANG, C.VANG, (-.3, 0, 1))
    ong_ru(D, (.37, .86, .03), (.27, .92, .22), (.40, .60, .16), AO_SANG, C.VANG, (.6, 0, .8))
    # vạt phủ chân dựng, vạt trải trước, mép lót đỏ ló dưới gấu
    D.tam([(.17, .87, .255), (.25, .90, .29), (.32, .86, .22)], [(.10, .50, .36), (.27, .47, .39), (.42, .50, .24)],
          day=.011, mau=AO_SANG, mau_gau=C.VANG, r_gau=.012, song=2, sau=.014, n=110)
    D.tam([(-.38, .60, .17), (-.1, .58, .29), (.14, .60, .24)], [(-.44, .42, .24), (-.22, .38, .37), (0, .46, .38), (.17, .37, .36)],
          day=.011, mau=AO_SANG, mau_gau=C.VANG, r_gau=.012, song=4, sau=.018, ra=(0, .2, 1))
    for x0, x1 in ((-.40, -.14), (.06, .36)):
        D.tam([(x0, .45, .22), (x1, .45, .30)], [(x0 - .03, .36, .27), ((x0 + x1) / 2, .33, .39), (x1 + .03, .36, .32)],
              day=.009, mau=DO, mau_gau=DO, r_gau=.012, song=2, sau=.018, n=90, ra=(0, .3, 1))
    return N


def qa_ngoi_nui():
    tay_goi = tay_luoi((.265, .945, .205), (-.12, -.45, .90), (0, -1, -.35), co=.40, ben=-1, k=1.05, mau=DA, w=.6)
    tay_long = tay_luoi((-.145, .715, .225), (1, .05, .40), (0, 1, .10), co=.35, ben=1, k=1.05, mau=DA, w=.6)
    Nt, Bp = nui(), nen_phai()
    return dau_va_mu(False) + [(ngoi_nui(), 18000, 2200), tay_goi, tay_long,
                               (Nt, 7000, 800), (Luoi(C.mang_son(Nt, MANG_NUI)), True, False),
                               (Bp, 3600, 600), (Luoi(C.mang_son(Bp, MANG_PHAI)), True, False), (Luoi(may_phai), True, False)]


MAU = {'qa_be_tre': qa_be_tre, 'qa_ngoi_nui': qa_ngoi_nui}
