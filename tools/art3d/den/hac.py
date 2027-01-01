# Đôi hạc thờ đứng trên lưng rùa trước cửa cung cấm, theo ảnh VTC News 2024 và chuakeo.com.vn:
# cổ cong màu ngà, bờm lửa vàng dọc gáy, đầu đỏ, mỏ dài cong, cánh thếp vàng chạm lông.
# Dựng một con quay về +x (cao chừng 2,45 m); con bên kia lật ngang trong cảnh.
import math
import numpy as np
from nen import *
import hoa_van

CO = [(.17, 1.30, 0), (.38, 1.43, 0), (.46, 1.62, 0), (.40, 1.82, 0), (.30, 2.0, 0), (.29, 2.15, 0), (.35, 2.27, 0), (.45, 2.31, 0)]


def rua(L):
    """Rùa đội hạc: mai chia ô, đầu ngóc, bốn chân trên bệ son."""
    L.hop((0, .045, 0), (.86, .09, .6), SON_DAM, .02)
    L.hop((0, .1, 0), (.8, .02, .54), VANG_DAM, .006)
    mai = (120, 92, 46, 4)
    L.cau((-.02, .17, 0), (.3, .13, .22), mai, seg=22)
    L.xoay([(0, .11), (.3, .115), (.32, .14), (.29, .17)], (-.02, 0, 0), DONG_DEN, sz=.74)
    for x, y, z in [(-.02, .3, 0)] + [(-.02 + math.cos(a) * .17, .265, math.sin(a) * .12) for a in np.arange(6) / 6 * 2 * PI]:
        vong = [(x + math.cos(a) * .058, y - ((x + math.cos(a) * .058 + .02) / .3) ** 2 * .02, z + math.sin(a) * .05) for a in np.linspace(0, 2 * PI, L.so(9, 5))]
        L.ong(vong, .007, VANG_DAM, canh=4, muot=2)
    L.ong([(.24, .17, 0), (.34, .19, 0), (.4, .24, 0)], [.055, .045], mai, canh=8)
    L.cau((.43, .25, 0), (.07, .048, .05), mai)
    for s in (-1, 1):
        L.cau((.47, .265, s * .032), .011, DEN, seg=8)
        for x in (.19, -.23):
            L.ong([(x, .18, s * .15), (x + .06, .13, s * .22), (x + .1, .12, s * .25)], [.048, .036, .03], mai)
    L.ong([(-.3, .16, 0), (-.4, .13, 0), (-.46, .14, .03)], [.03, .006], mai)


def hac(L):
    rua(L)
    # đôi chân: đùi có lông, ống chân ngà, khớp gối và bốn ngón
    for s in (-1, 1):
        x0 = .03 * s
        L.ong([(x0, 1.16, s * .08), (x0 - .05, .84, s * .085), (x0 - .02, .7, s * .085)], [.055, .034, .028], NGA)
        L.cau((x0 - .02, .7, s * .085), (.036, .04, .034), NGA)
        L.ong([(x0 - .02, .7, s * .085), (x0 + .01, .5, s * .08), (x0 + .04, .31, s * .08)], [.027, .022, .022], NGA)
        for a in (-.55, 0, .55, PI):
            d = (math.cos(a), math.sin(a) * s)
            L.ong([(x0 + .04, .31, s * .08), (x0 + .04 + d[0] * .06, .31, s * .08 + d[1] * .06), (x0 + .04 + d[0] * .11, .295, s * .08 + d[1] * .1)], [.017, .011, .004], NGA, canh=5)
    # thân
    R = quay(rz=.22)
    L.cau((-.02, 1.27, 0), (.33, .2, .17), VANG_DAM, goc=R, seg=24)
    L.cau((.15, 1.3, 0), (.16, .15, .14), NGA)
    # cổ
    L.ong(CO, [.105, .07, .057, .05, .047, .045, .046, .05], NGA, canh=14, muot=7)
    # cánh chạm nổi hai bên
    canh = hoa_van.long_canh(320, 180)
    for s in (-1, 1):
        def phong(u, v):
            return .07 * np.sin(PI * np.clip(u * 1.05, 0, 1)) * np.sin(PI * np.clip(v, .05, .95))
        goc_, U, V = np.array((.27, 1.05, s * .14)), np.array((-.78, -.1, s * .06)), np.array((-.03, .42, 0))
        if s > 0:               # giữ pháp tuyến hướng ra ngoài: đổi chiều quét
            cao, goc2, U2 = canh[:, ::-1], goc_ + U, -U
        else:
            cao, goc2, U2 = canh, goc_, U

        def cat(u, v, s=s):
            uu = u if s < 0 else 1 - u
            return phong(uu, v)

        L.cham(goc2, U2, V, cao, .045, (120, 66, 22, 1), VANG, (250, 206, 100, 4), nu=70, nv=40, thung=.2, cong=cat, day=.02)
        # xương cánh trên và đầu cánh
        L.ong([(.24, 1.38, s * .17), (.02, 1.47, s * .21), (-.26, 1.39, s * .2), (-.54, 1.22, s * .17)], [.045, .036, .02, .006], VANG_DAM)
        for k, (y1, x1) in enumerate(((1.16, -.68), (1.05, -.72), (.95, -.68), (.88, -.6))):
            L.ong([(-.1 - k * .03, 1.3 - k * .07, s * .17), (-.36, 1.22 - k * .09, s * .18), (x1, y1, s * .13)], [.035, .026, .004], VANG if k % 2 else VANG_DAM, canh=6)
    # đuôi lửa
    for k, (x1, y1) in enumerate(((-.78, 1.33), (-.82, 1.17), (-.76, .98), (-.64, .84))):
        L.ong([(-.27, 1.27, 0), (-.46, 1.27 - k * .06, 0), (-.6, y1 + .04, 0), (x1, y1, 0)], [.05, .036, .024, .003], VANG, canh=7)
        L.ong([(-.5, 1.24 - k * .07, 0), (-.62, y1 - .05, 0), (-.6, y1 - .11, 0)], [.02, .003], VANG_DAM, canh=5)
    # bờm lửa dọc gáy
    cp = L.duong(CO, 12)
    n = len(cp)
    for i in range(12):
        t = .08 + i * .077
        j = int(t * (n - 1))
        p, d = cp[j], dv(cp[min(n - 1, j + 1)] - cp[max(0, j - 1)])
        ra = np.array((-d[1], d[0], 0.0))                   # phía gáy (lưng cổ)
        dai = .17 - .004 * i
        g = p + ra * .035
        L.ong([g, g + ra * dai * .55 - d * dai * .1, g + ra * dai * .8 - d * dai * .55, g + ra * dai * .82 - d * dai * .9], [.022, .016, .009, .002], VANG, canh=5, det=.6)
        L.ong([g + ra * dai * .25 - d * .02, g + ra * dai * .6 - d * dai * .55], [.013, .002], VANG_DAM, canh=4, det=.6)
    # yếm lửa trước ức
    for k in range(5):
        a = -.5 + k * .25
        L.ong([(.2, 1.34 - k * .01, a * .16), (.3, 1.24 - abs(a) * .05, a * .2), (.27, 1.13, a * .18)], [.025, .018, .003], VANG, canh=5)
    # đầu: dựng rồi phóng to quanh đỉnh cổ (ảnh: đầu lớn, viền lửa vàng ôm sau gáy)
    dau_tu = len(L.V)
    do, do2 = (150, 38, 30, 1), (196, 64, 36, 1)
    L.cau((.47, 2.32, 0), (.095, .068, .058), do, seg=20)
    L.ong([(.52, 2.325, 0), (.66, 2.35, 0), (.78, 2.325, 0), (.87, 2.27, 0)], [.036, .026, .017, .004], do, canh=10)        # mỏ trên
    L.ong([(.52, 2.29, 0), (.66, 2.3, 0), (.79, 2.275, 0)], [.022, .014, .004], SON_DAM, canh=8)                           # mỏ dưới
    for s in (-1, 1):
        L.cau((.5, 2.338, s * .052), (.02, .016, .008), TRANG, seg=10)
        L.cau((.505, 2.338, s * .058), .008, DEN, seg=8)
        L.ong([(.47, 2.356, s * .052), (.5, 2.364, s * .056), (.535, 2.35, s * .048)], .006, VANG, canh=4)
        # vân xoắn thếp vàng ôm má và gáy
        for x, y, r in ((.43, 2.28, .033), (.4, 2.34, .028), (.49, 2.255, .022)):
            L.ong([(x + math.cos(a) * r * (1 - a / 9), y + math.sin(a) * r * (1 - a / 9), s * .058) for a in np.linspace(0, 5, L.so(12, 6))], .0075, VANG, canh=4, muot=2)
    for x1, y1 in ((.22, 2.44), (.2, 2.35), (.24, 2.26), (.36, 2.46)):
        L.ong([(.42, 2.35, 0), ((.42 + x1) / 2, y1 + .03, 0), (x1, y1, 0)], [.026, .015, .002], VANG, canh=5, det=.55)
    L.ong([(.48, 2.37, 0), (.46, 2.42, 0), (.41, 2.45, 0)], [.022, .003], VANG, canh=5)
    # lưỡi lửa dài bay ra sau, gốc có xoáy
    for x1, y1, cong_ in ((.12, 2.40, .05), (.14, 2.29, -.02), (.20, 2.18, -.05), (.26, 2.47, .06)):
        for s in (-1, 1):
            L.ong([(.43, 2.33, s * .045), (.34, (2.33 + y1) / 2 + cong_, s * .05), (.24, y1 - .01, s * .03), (x1, y1, s * .01)], [.02, .014, .008, .001], VANG, canh=4, det=.6)
    L.ong([(.52, 2.372, 0), (.545, 2.40, 0), (.525, 2.425, 0), (.5, 2.41, 0)], [.016, .012, .008, .004], VANG, canh=5)
    tam = np.array((.43, 2.30, 0))
    for i in range(dau_tu, len(L.V)):
        L.V[i] = tam + (L.V[i] - tam) * 1.32


def mon():
    return {'hac': Khoi(hac)}
