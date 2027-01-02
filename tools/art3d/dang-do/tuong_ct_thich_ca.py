# Hai pho Thích Ca còn thiếu. Chưa có ảnh pho chùa Keo, nên lấy dạng phổ biến ở chùa Bắc (ho-so 05 mục 2):
#   thich_ca_thuyet_phap  ngồi đài sen, tay phải giơ cầm cành sen (niêm hoa), tay trái ngửa trong lòng
#   niet_ban              nằm nghiêng hông phải, tay phải đỡ đầu, tay trái dọc thân, đầu ở bên trái người xem, chân trần chồng nhau
# Đầu Phật tóc ốc lấy thẳng tuong.dau_phat_ để theo đúng bản đầu chung khi luồng chùa sửa xong.
import math
import numpy as np

import tuong
from tuong import duong
from tuong_cd import Luoi, dai_sen
import ct_chung as C
import ct_than as T

PI = math.pi
DA = tuong.DA
AO = tuong.AO
VIEN = tuong.VIEN
TRONG = tuong.TRONG
SEN_HONG = (168, 52, 60, 1)
SEN_NHAT = (196, 96, 96, 1)
LA = (52, 92, 44, 1)
SON = (112, 22, 18, 1)


def dau_phat(ham):
    D = tuong.dau_phat_()[0]
    co, tam = D[3]

    def phong(v, n):
        v = np.array(tam, np.float32) + (v - np.array(tam, np.float32)) * co
        return ham(v, n)

    return (C.Bien(D[0], phong), D[1], D[2])


def sen_to():
    """Đài sen đặt đáy tại y = 0."""
    class Doi(Luoi):
        def luoi(self, gan):
            v, n, c, t = super().luoi(gan)
            v = v + np.array((0, .56, 0), np.float32)
            return v, n, c, t

    return (Doi(dai_sen), True, False)


def than_thuyet_phap():
    N = C.khoi((-.80, -.06, -.44), (.80, 1.37, .56), .0064, min_=.55, kim=1.0)
    tuong.than(N)
    for s in (-1, 1):
        N.cau((s * .53, .16, .19), (.2, .165, .26), AO, .06, quay=s * .5)
        N.ong([(s * .56, .11, .26), (s * .2, .1, .4), (-s * .04, .095, .41)], [.1, .078, .05], AO, .05)
        N.cau((s * .335, 1.045, -.04), (.135, .13, .17), AO, .09)
    # tay phải (bên trái người xem) co lên ngang vai
    N.ong([(-.36, 1.04, -.05), (-.47, .74, .04), (-.49, .60, .12)], [.095, .10, .095], AO, .05)
    N.ong([(-.49, .60, .12), (-.41, .73, .23), (-.34, .86, .30)], [.095, .065, .046], AO, .03)
    N.ong([(-.48, .58, .10), (-.47, .40, .17), (-.43, .28, .20)], [.085, .085, .07], AO, .05)       # ống tay rủ
    # tay trái đưa vào lòng
    N.ong([(.36, 1.04, -.05), (.41, .8, -.01), (.42, .56, .05)], [.09, .1, .105], AO, .07)
    N.ong([(.41, .55, .08), (.27, .45, .24), (.13, .40, .33)], [.105, .078, .050], AO, .04)
    N.ong([(.45, .58, .02), (.47, .40, .1), (.43, .28, .19)], [.07, .10, .10], AO, .055)
    for s in (-1, 1):
        N.nep(duong([(s * .285, 1.10, .17), (s * .315, .9, .19), (s * .315, .68, .19), (s * .27, .52, .21)]), .028, .030)

    def nep_x(y):
        return np.interp(y, [.42, .6, .85, 1.05, 1.16, 1.25], [.115, .13, .15, .15, .125, .1])

    def hom(x, y, z):
        return np.maximum(np.abs(x) - (nep_x(y) - .012), np.maximum(.52 - y, y - 1.24))

    N.lom(hom, .014, .02)
    N.to_vung(hom, TRONG)
    for s in (-1, 1):
        ve = N.dan([(s * float(nep_x(y)), y) for y in (1.215, 1.15, 1.05, .9, .74, .62, .53)], 0.0, 10)
        N.dai(ve, .030, -.011)
        N.son_ong([(x - s * .02, y, z) for x, y, z in ve], .0085, VIEN)
        for x0, x1, x2 in ((.21, .23, .235), (.27, .31, .32), (.36, .40, .40)):
            T.nep_duong(N, [(s * x0, 1.15), (s * x1, .92), (s * x2, .68)], .012, .0065)
        for yc, ym, yn, xn in ((.225, .235, .275, .3), (.165, .175, .24, .44), (.105, .11, .19, .56), (.05, .052, .11, .6)):
            ve = N.dan([(0, yc), (s * xn * .5, ym), (s * xn, yn)], 0.0, 12)
            N.nep(ve, .014, -.0095)
            N.nep([(x, y - .029, z) for x, y, z in ve], .0105, .008)
    ve = N.dan([(-.15, .53), (0, .515), (.15, .53)])
    N.dai(ve, .024, -.012)
    N.son_ong(ve, .022, VIEN)
    for x in (-.07, -.025, .025, .07):
        T.nep_duong(N, [(x, .50), (x * 1.15, .40), (x * 1.3, .30)], .008, .006)
    N.ong(N.dan([(-.6, .05), (-.35, .022), (0, .018), (.35, .022), (.6, .05)], -.006, 12), .011, VIEN, .006)
    return N


def canh_sen(L, x, y, z):
    """Cành sen cầm trong tay: cuống cong, búp hé nhiều cánh."""
    L.ong([(x + .02, y - .14, z - .01), (x - .005, y - .02, z + .012), (x - .02, y + .12, z + .01), (x - .012, y + .21, z)], [.0085, .0080, .0072, .0068], LA, canh=6, muot=5)
    goc = np.array((x - .012, y + .21, z))
    L.hot(goc + (0, .045, 0), .030, SEN_NHAT)
    for vong, cao, ra_, n, mau in ((0, .105, .050, 6, SEN_HONG), (.5, .125, .034, 5, SEN_NHAT)):
        for i in range(n):
            a = (i + vong) / n * 2 * PI
            d = np.array((math.sin(a), 0, math.cos(a)))
            ng = np.array((d[2], 0, -d[0]))

            def canh(u, v, d=d, ng=ng, cao=cao, ra_=ra_):
                s = u * 2 - 1
                be = .030 * math.sin(PI * min(.12 + .88 * v, 1.0)) ** .8 + .002
                return goc + ng * s * be + d * (ra_ * math.sin(PI * min(v * .72 + .04, 1)) + .008) + np.array((0, cao * v, 0))

            L.tam(canh, 5, 6, mau, day=.006, ra=d)


def thich_ca_thuyet_phap():
    len_ = .56
    doi = lambda v, n: (v + np.array((0, len_, 0), np.float32), n)
    than = C.Bien(than_thuyet_phap(), doi)
    tay_hoa = C.ban((-.34, .875 + len_, .305), (.28, 1, .06), (.35, 0, 1), co=.22, ben=1, k=1.55, vong_=True, an=True)
    tay_long = C.ban((.14, .40 + len_, .335), (-1, .03, .32), (0, 1, .10), co=.28, ben=-1, k=1.55, vong_=True)
    hoa = lambda L: canh_sen(L, -.305, .955 + len_, .395)
    dau = dau_phat(doi)
    return [dau, (than, 11000, 2200), (tay_hoa, 1600, 350), (tay_long, 1600, 350), (Luoi(hoa), True, False), sen_to()]


# ---------- Niết bàn ----------
def than_nam():
    """Thân nằm nghiêng hông phải dọc trục x, đầu bên -x; mặt trước thân nhìn về +z."""
    N = C.khoi((-1.02, .34, -.36), (1.16, 1.12, .40), .0072, min_=.6, kim=1.0)
    # vai trái ở trên, ngực, eo, hông, đùi, ống chân
    N.cau((-.50, .70, -.02), (.20, .25, .19), AO, .02)
    N.ong([(-.52, .68, -.02), (-.14, .62, -.02), (.18, .66, -.02)], [.22, .17, .215], AO, .07, det=.82)
    N.cau((.16, .68, -.02), (.22, .22, .19), AO, .08)
    N.ong([(.18, .65, .0), (.56, .585, .02), (.94, .54, .02)], [.185, .125, .078], AO, .07, det=.85)
    N.ong([(.18, .56, -.08), (.56, .52, -.10), (.92, .50, -.08)], [.13, .10, .065], AO, .06)
    N.ong([(-.55, .58, -.06), (.25, .52, -.08)], [.13, .14], AO, .09)
    # cánh tay phải: khuỷu chống xuống bệ, bàn tay đỡ má
    N.ong([(-.55, .62, .04), (-.72, .50, .16), (-.86, .465, .19)], [.10, .085, .072], AO, .05)
    N.ong([(-.86, .465, .19), (-.815, .62, .17), (-.775, .74, .15)], [.066, .052, .038], AO, .03)
    # cánh tay trái xuôi theo thân, đặt trên đùi
    N.ong([(-.46, .88, .02), (-.18, .83, .13), (.04, .815, .16)], [.095, .075, .065], AO, .04)
    N.ong([(.04, .815, .16), (.22, .815, .17), (.34, .805, .18)], [.060, .048, .040], AO, .02)
    # nếp áo xuôi theo thân từ vai xuống cổ chân
    for i, (y0, y1, y2, y3) in enumerate(((.82, .72, .74, .60), (.75, .65, .67, .565), (.67, .585, .60, .53), (.59, .52, .53, .50), (.53, .475, .47, .47))):
        ve = N.dan([(-.52 + i * .03, y0), (-.12, y1), (.22, y2), (.62, (y2 + y3) / 2 - .02), (.92, y3)], 0.0, 12)
        N.nep(ve, .016, -.0095)
        N.nep([(a, b - .032, c) for a, b, c in ve], .012, .0085)
    for x in (.30, .48, .66, .80):
        ve = N.dan([(x - .10, .74 - (x - .3) * .25), (x, .64 - (x - .3) * .12), (x + .02, .52)], 0.0, 10)
        N.nep(ve, .010, -.005)
    for ds in ([(-.62, .84), (-.52, .74), (-.44, .60), (-.40, .50)], [(-.55, .88), (-.42, .76), (-.33, .62), (-.30, .50)]):
        ve = N.dan(ds, 0.0, 10)
        N.dai(ve, .024, -.010)
        N.son_ong(ve, .010, VIEN)
    ve = N.dan([(-.14, .77), (-.11, .66), (-.10, .50)], 0.0, 10)
    N.dai(ve, .022, -.010)
    N.son_ong(ve, .018, VIEN)
    N.ong(N.dan([(.90, .62), (.93, .54), (.91, .47)], -.004, 8), .012, VIEN, .006)                     # gấu áo ở cổ chân
    return N


def chan_tran():
    """Hai bàn chân trần chồng lên nhau, lòng quay sang phải người xem."""
    N = C.khoi((.86, .42, -.16), (1.16, .68, .16), .0045, min_=.6, kim=1.0, mau_nen=DA)
    for y, z in ((.575, .03), (.505, -.015)):
        N.ong([(.92, y, z - .01), (.975, y, z)], [.044, .040], DA, .012)
        N.cau((1.01, y + .004, z + .005), (.055, .036, .050), DA, .015)
        for i in range(5):
            zz = z + .040 - i * .021
            N.ong([(1.04, y + .012 - .001 * i, zz), (1.083 - .004 * i, y + .016 - .001 * i, zz)], [.0125 - .0009 * i, .0100 - .0008 * i], DA, .004)
    return N


def be_nam(L):
    """Bệ chữ nhật sơn son, hai hàng cánh sen, gờ thếp; gối xếp đỡ khuỷu tay."""
    def hop(x0, x1, y0, y1, z0, z1, mau):
        for (a, b, c, d, ra) in (((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1)), ((x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (0, 0, -1)),
                                 ((x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0), (0, 1, 0)), ((x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (1, 0, 0)),
                                 ((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0))):
            L.them(np.array((a, b, c, d), float), np.tile(np.array(ra, float), (4, 1)), [(0, 1, 2), (0, 2, 3)], mau)

    hop(-1.24, 1.30, 0, .09, -.38, .38, SON)
    hop(-1.18, 1.24, .09, .19, -.33, .33, SON)
    hop(-1.24, 1.30, .34, .445, -.38, .38, SON)
    hop(-1.16, 1.22, .19, .34, -.31, .31, C.SON_THAM)
    for y, x0, x1, z in ((.092, -1.24, 1.30, .38), (.188, -1.18, 1.24, .33), (.342, -1.24, 1.30, .38), (.445, -1.24, 1.30, .38)):
        for zz in (-z, z):
            L.ong([(x0, y, zz), (x1, y, zz)], .012, VIEN, .6, canh=6, muot=2)
        for xx in (x0, x1):
            L.ong([(xx, y, -z), (xx, y, z)], .012, VIEN, .6, canh=6, muot=2)
    for hang, y0, y1 in ((1, .196, .338), (0, .182, .10)):
        for i in range(15 + hang):
            cx = -1.08 + (i - hang * .5) * .164 + .008

            def canh(u, v, cx=cx, y0=y0, y1=y1):
                s = u * 2 - 1
                be = .078 * (1 - v ** 2.6) ** .6 + .004
                return np.array((cx + s * be, y0 + (y1 - y0) * v, .325 + .045 * v * v + .02 * (1 - s * s) * math.sin(PI * v)))

            if -1.2 < cx < 1.26:
                L.tam(canh, 5, 6, C.SON_DO, day=.008)
                L.ong([canh(0, v) for v in (0, .35, .65, .88)] + [canh(.5, 1)] + [canh(1, v) for v in (.88, .65, .35, 0)], .008, VIEN, .55, canh=4, muot=2)
    # gối xếp đỡ khuỷu
    for i, (y0, h, w) in enumerate(((.445, .05, .15), (.495, .045, .135))):
        hop(-.87 - w, -.87 + w, y0, y0 + h, .02, .30, C.SON_DO if i else AO)
        L.ong([(-.87 - w, y0 + h, .30), (-.87 + w, y0 + h, .30)], .008, VIEN, .6, canh=5)


def niet_ban():
    dau = dau_phat(C.xoay_quanh((0, 1.42, 0), nghieng=-.80, doi=(-.755, -.545, .065), phong=.82))
    tay_dau = C.ban((-.785, .725, .175), (-.22, 1, -.22), (.25, 0, -1), co=.25, ben=1, k=1.35, vong_=True)
    tay_dui = C.ban((.335, .81, .185), (1, -.12, .05), (0, -1, -.25), co=.18, ben=-1, k=1.40, vong_=True)
    return [dau, (than_nam(), 11000, 2200), (chan_tran(), 2200, 500), (tay_dau, 1300, 300), (tay_dui, 1300, 300), (Luoi(be_nam), True, False)]


MAU = {'thich_ca_thuyet_phap': thich_ca_thuyet_phap, 'niet_ban': niet_ban}
