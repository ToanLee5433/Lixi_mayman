# Tuyết Sơn (Thích Ca tu khổ hạnh), theo pho chùa Keo: ngồi trên núi đá, một gối co, hai tay chồng lên đầu gối,
# tì cằm lên tay, thân gầy trơ xương sơn trắng ngà, đầu trọc, mày đen rậm, môi son hơi cười, áo đỏ thếp vàng vắt qua gối.
# Chỉ đối chiếu ảnh (ho-so 02-tam-bao: tuyet-son-cheo-3, can-canh-4); px -> đơn vị: x = (px - 430) / 540, y = (1095 - py) / 540.
import math
import numpy as np

import tuong
from tuong import duong
from tuong_cd import Luoi
import ct_chung as C

PI = math.pi
NGA = (204, 184, 148, 1)
NGA_KHE = (150, 122, 92, 1)
DA_NUI = (40, 46, 60, 0)
DA_XANH = (112, 138, 56, 0)
DA_BIEC = (44, 74, 78, 0)
DA_TRANG = (214, 208, 190, 0)
HOC = (46, 20, 24, 0)
AO = (150, 66, 24, 2)
DO = (134, 28, 24, 1)


def nui():
    """Bệ núi đá xanh đen loang rêu, có hốc."""
    N = C.khoi((-.84, -.04, -.52), (.84, .64, .58), .0085, min_=.8, mau_nen=DA_NUI)
    C.tron_da(N, 0, .16, 0, .66, .27, .40, DA_NUI, .040, 1.6)
    for x, y, z, rx, ry, rz in ((-.46, .14, .14, .22, .24, .22), (.44, .17, .10, .24, .22, .22), (-.16, .10, .32, .24, .18, .17),
                                (.20, .12, .30, .22, .20, .18), (-.38, .33, -.08, .24, .16, .24), (.36, .34, -.10, .24, .15, .24),
                                (.62, .06, .16, .14, .12, .14), (-.62, .07, .08, .14, .14, .16), (0, .30, -.16, .36, .17, .28)):
        C.tron_da(N, x, y, z, rx, ry, rz, DA_NUI, .038, 2.2)
    for x, y, z, r in ((-.30, .17, .46, .042), (.08, .24, .47, .030), (.38, .12, .33, .038), (-.52, .22, .31, .028), (.52, .26, .27, .026), (-.05, .06, .47, .030)):
        N.cau((x, y, z), (r, r * .78, r * 1.5), HOC, .012, cat=True)
        N.cau((x, y, z - .04), (r * 1.25, r, r), HOC, .008, son=True)
    C.to_dom(N, DA_BIEC, .36, .9, .9)
    C.dap_mang(N, ((-.57, .19, .070, .105, -.45), (-.38, .07, .060, .095, .25), (-.13, .24, .115, .052, .15), (.17, .05, .125, .055, -.1), (.31, .25, .062, .090, .4),
                   (.52, .11, .085, .060, .6), (-.47, .37, .085, .040, -.25), (.55, .33, .070, .038, .5), (.02, .14, .050, .085, -.2), (-.25, .05, .070, .040, .3)), DA_XANH, .013)
    C.dap_mang(N, ((-.22, .33, .105, .030, -.2), (.30, .17, .070, .052, .3), (-.50, .07, .060, .045, 0), (.06, .10, .045, .075, .4)), DA_TRANG, .011)
    x, y, z = np.meshgrid(*N.X, indexing='ij', sparse=True)
    N.f = np.maximum(N.f, (0.0 - y).astype(np.float32))                          # đáy phẳng
    return N


def than():
    """Thân trơ xương: xương đòn, xương ức, dẻ sườn, bụng lép; lưng còng."""
    N = C.khoi((-.52, .52, -.40), (.52, 1.62, .24), .0058, min_=.65, mau_nen=NGA)
    # hông và bụng lép
    N.cau((-.02, .70, -.10), (.23, .15, .17), NGA, .03)
    N.ong([(-.02, .74, -.10), (-.035, .94, -.105)], [.150, .112], NGA, .06)
    N.ong([(-.035, .86, -.15), (-.06, 1.10, -.165), (-.065, 1.28, -.16)], [.105, .135, .125], NGA, .07)      # lưng liền xuống eo
    # lồng ngực
    N.cau((-.055, 1.15, -.085), (.215, .255, .155), NGA, .05)
    N.cau((-.055, 1.30, -.115), (.235, .155, .150), NGA, .05)
    N.cau((-.065, 1.31, -.165), (.23, .165, .115), NGA, .08)                       # lưng gù
    # lõm bụng và hõm dưới sườn
    N.cau((-.035, .90, .045), (.115, .105, .070), NGA, .04, cat=True)
    # dẻ sườn: từng cung nổi, rãnh sâu giữa hai xương
    for i in range(7):
        y0 = 1.275 - i * .052
        for s in (-1, 1):
            rong = .185 - .006 * max(0, i - 3) * 2
            ds = [(-.055 + s * x, y) for x, y in ((.022, y0), (.075, y0 - .012), (.130, y0 - .038), (rong, y0 - .078))]
            ve = N.dan(ds, 0.0, 12)
            N.nep(ve, .0085, -.0125)
            N.nep([(a, b - .025, c) for a, b, c in ve], .0085, .0125)
            N.son_ong([(a, b - .026, c) for a, b, c in ve], .0055, NGA_KHE)
    N.nep(N.dan([(-.055, 1.335), (-.052, 1.18), (-.045, 1.04)]), .017, -.010)       # xương ức
    for s in (-1, 1):
        ve = N.dan([(-.055 + s * x, y) for x, y in ((.018, 1.335), (.09, 1.355), (.165, 1.385), (.22, 1.405))], 0.0, 12)
        N.nep(ve, .011, -.018)                                                   # xương đòn
        N.nep([(a, b + .034, c) for a, b, c in ve], .015, .016)
    N.nep(N.dan([(-.15, .985), (-.10, .935), (-.04, .955), (.02, .94), (.08, .99)]), .012, -.009)   # bờ sườn
    N.cau((-.035, .875, N.truoc(-.035, .875) or 0), (.011, .014, .012), NGA_KHE, .004, cat=True)
    # sống lưng, xương bả vai
    for i in range(9):
        N.cau((-.06, .92 + i * .062, -.225 - .045 * math.sin(PI * min(i / 10 + .15, 1))), .017, NGA, .03)
    for s in (-1, 1):
        N.cau((-.065 + s * .115, 1.30, -.258), (.070, .095, .028), NGA, .045, quay=s * .35)
    # gân cổ và cổ
    N.ong([(-.045, 1.36, -.09), (-.004, 1.515, .075)], [.068, .054], NGA, .035)
    for s in (-1, 1):
        N.ong([(-.003 + s * .044, 1.51, .095), (-.05 + s * .02, 1.345, .025)], [.016, .015], NGA, .012)
    C.da_sang(N, NGA, .65)
    return N


def chi():
    """Tay chân khẳng khiu: khớp to, ống xương nhỏ."""
    N = C.khoi((-.72, .40, -.30), (.52, 1.55, .50), .0056, min_=.55, mau_nen=NGA)
    # hai tay: vai -> khuỷu chĩa ra -> cổ tay trên đầu gối
    for vai, khuyu, co in (((-.29, 1.365, -.10), (-.615, 1.235, .095), (-.085, 1.355, .265)),
                           ((.185, 1.345, -.11), (.365, 1.075, .085), (.135, 1.345, .255))):
        vai, khuyu, co = np.array(vai), np.array(khuyu), np.array(co)
        N.cau(vai, .066, NGA, .03)
        N.ong([vai, vai + (khuyu - vai) * .55, khuyu], [.050, .036, .040], NGA, .015)
        N.cau(khuyu, .049, NGA, .012)
        N.ong([khuyu, khuyu + (co - khuyu) * .45, co], [.042, .033, .027], NGA, .012)
        d = (co - khuyu) / np.linalg.norm(co - khuyu)
        
    # chân co: đùi ra trước, ống chân thẳng xuống, bàn chân đặt trên đá
    N.ong([(-.07, .70, -.05), (.035, 1.235, .235)], [.085, .052], NGA, .02)
    N.cau((.035, 1.245, .245), .064, NGA, .015)
    N.ong([(.035, 1.235, .25), (.038, .90, .30), (.040, .555, .315)], [.052, .036, .031], NGA, .012)
    N.nep([(.035, 1.17, .30), (.040, .64, .345)], .010, -.006)                      # sống ống chân
    N.cau((.040, .545, .315), .040, NGA, .012)
    N.cau((.045, .505, .365), (.052, .032, .085), NGA, .02)                          # bàn chân
    for i in range(5):
        x = .004 + i * .022
        N.ong([(x, .497, .40), (x + .004, .486, .462 - .006 * abs(i - 1))], [.0135, .0105], NGA, .006)
        N.cau((x + .004, .495, .468 - .006 * abs(i - 1)), (.006, .004, .006), MOC, .002, son=True)
    for i in range(4):
        N.nep([(.015 + i * .022, .530, .40), (.018 + i * .022, .512, .455)], .0045, .0045)
    # chân xếp bằng phía trong, bàn chân ló sang phải người xem
    N.ong([(.05, .66, -.06), (.40, .565, .13)], [.085, .052], NGA, .02)
    N.cau((.41, .565, .135), .058, NGA, .012)
    N.ong([(.40, .560, .14), (.20, .545, .235), (.13, .548, .27)], [.044, .030, .027], NGA, .012)
    N.cau((.185, .548, .305), (.092, .046, .056), NGA, .018, quay=.25)
    for i in range(5):
        y = .583 - i * .021
        N.ong([(.24, y, .318), (.292 - .005 * abs(i - 1), y - .004, .322)], [.0135, .0105], NGA, .005)
    return N


MOC = (178, 132, 104, 1)


def tay():
    """Đôi bàn tay chồng lên đầu gối, ngón dài thõng, cằm tì lên trên."""
    duoi = C.ban((.150, 1.350, .262), (-1, -.06, .30), (0, -1, .08), co=.42, ben=1, k=1.52, da=NGA)
    tren = C.ban((-.100, 1.388, .266), (1, .00, .26), (0, -1, .10), co=.34, ben=-1, k=1.55, da=NGA)
    return duoi, tren


def ao(L):
    """Áo đỏ nâu thếp vàng vắt qua đầu gối, quấn hông, trải xuống đá."""
    # chỏm vải trùm đầu gối, tròn như ảnh
    def goi(u, v):
        a = (u - .5) * 4.6
        r = .046 + .056 * math.sin(v * PI / 2)
        y = 1.345 - v * .105 - .020 * v * (1 - math.cos(a))
        return np.array((.036 + math.sin(a) * r, y, .246 + math.cos(a) * r * .92))

    L.tam(goi, 28, 8, AO, day=.012, w_ham=lambda u, v: .22 + .4 * max(0, math.sin(u * 17 + 1)) * v)
    # tấm áo liền từ đầu gối đổ xuống bên trái người xem, ống chân lộ ra phía dưới bên phải
    C.nep_vai(L, [(-.068, 1.255, .245), (-.052, 1.262, .318), (.030, 1.250, .352), (.104, 1.262, .305), (.118, 1.250, .235)],
              [(-.47, .485, .13), (-.38, .47, .33), (-.19, .475, .43), (-.045, .66, .405), (.012, .90, .375), (.125, .99, .30)],
              AO, w=.20, song=4, sau=.026, nu=60, nv=26, vien=DO, lot=DO, phong=.030)
    C.nep_vai(L, [(-.068, 1.255, .235), (-.085, 1.22, .18)], [(-.47, .485, .11), (-.30, .52, -.02)], AO, w=.20, song=1.5, sau=.016, nu=16, nv=22, vien=DO, ra=(-.8, 0, .6), lot=DO)
    L.ong([(-.052, 1.255, .326), (-.10, 1.08, .372), (-.17, .86, .40), (-.24, .62, .425), (-.27, .49, .44)], [.009, .014, .012], AO, .6, canh=7, muot=5)
    L.ong([(.028, 1.235, .362), (.000, 1.10, .375), (-.045, .90, .40), (-.075, .74, .425), (-.09, .62, .43)], [.008, .012, .006], AO, .65, canh=7, muot=5)
    # váy quấn hông: một tấm liền từ trước bên trái, vòng ra sau, tới trước bên phải
    gau = lambda u: .505 + .055 * math.sin(u * 23) * (.5 + .5 * math.sin(u * 7))
    C.vay(L, (-.02, 0, -.06), 332, 62, lambda u: .875 + .02 * math.sin(u * 9), gau,
          (.235, .185), lambda u: (.52, .32 + .07 * abs(2 * u - 1)), AO, w=.16, song=9, sau=.019, nu=80, vien=C.VANG, lot=DO)
    # cạp váy: một cuộn vải nhăn, không phải đai tròn đều
    L.ong([(-.02 + math.sin(a) * (.236 + .010 * math.sin(a * 9)), .868 + .016 * math.sin(a * 5 + 1), -.06 + math.cos(a) * (.188 + .008 * math.sin(a * 7)))
           for a in np.linspace(-PI * .68, PI * .9, 34)], [.008, .022, .014, .024, .012, .020, .007], AO, .35, canh=8, muot=3)
    # quấn kín hông và đùi (tượng thờ không để hở), chỉ chừa ống chân và bàn chân như ảnh
    C.vay(L, (-.02, 0, -.07), -180, 180, .885, .545, (.232, .182), (.305, .255), AO, w=.14, song=13, sau=.010, nu=90, nv=10, lot=DO, xoe=.6)
    L.ong([(-.02, .70, -.04), (.17, .645, .04), (.33, .585, .10), (.41, .568, .132)], [.150, .125, .090, .066], AO, .16, canh=16, muot=5, det=.9)
    L.ong([(.17, .725, .01), (.30, .65, .10), (.40, .615, .17)], [.012, .009, .005], C.VANG, .55, canh=6, muot=4)
    C.nep_vai(L, [(-.16, .86, .09), (.0, .855, .115), (.16, .86, .08)], [(-.10, .52, .24), (.09, .585, .21), (.30, .56, .10)], AO, w=.16, song=3, sau=.016, nu=30, nv=16, vien=DO, lot=DO, phong=.035)
    # lòng áo trải trên đá, mép lượn đỏ
    for x0, z0, x1, z1 in ((-.50, .16, -.06, .42), (.07, .36, .52, .14)):
        C.nep_vai(L, [(x0 * .75, .565, z0 * .35), (x1 * .75, .565, z1 * .35)], [(x0, .455, z0 + .02), ((x0 + x1) / 2, .440, max(z0, z1) + .055), (x1, .455, z1 + .02)], DO, song=4, sau=.016, ra=(0, 1, .25), vien=DO)

def tuyet_son():
    D = C.dau(da=NGA, gay=.72, nhan=1.35, rong=.97, dai=1.03, ham=.90, ma=.92, go_ma=1.35, hoc=.45, mui=1.14, mieng=.76, cuoi=.85, mo_mat=.86,
              may_day=3.1, may_cong=1.5, cam=.9, co=.68, trong_mat=(208, 196, 172, 1), moi=(140, 44, 34, 1), co_day=((0, 1.47, -.02), (0, 1.40, -.07)))
    dau_ = C.Bien(D, C.xoay_quanh((0, 1.34, .04), quay=.32, cui=.13, nghieng=.09, doi=(.018, .072, .170), phong=1.12))
    duoi, tren = tay()
    return [(dau_, 19000, 2400), (than(), 9000, 1500), (chi(), 9000, 1600), (duoi, 1500, 300), (tren, 1500, 300), (Luoi(ao), True, False), (nui(), 9000, 1100)]


MAU = {'tuyet_son': tuyet_son}
