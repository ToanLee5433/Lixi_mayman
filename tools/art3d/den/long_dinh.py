# Long đình có bánh xe và giá chấp kích, bát bửu ở hai gian hồi toà Giá Roi, theo ảnh 360 MobiFone chụp tại chùa Keo.
# Long đình: khung bốn cột để trống, trán cong chạm thếp vàng, hai đầu vươn (đầu rồng đặt thêm trong cảnh),
# diềm chân chạm, bốn bánh nhỏ sơn đỏ. Trên ảnh thấy một chiếc sơn đỏ viền vàng, hai chiếc vàng son.
# Giá chấp kích: giá gỗ sơn son, cán nâu đỏ, đoạn trên bọc thếp vàng, đầu mỗi cán một món. Ảnh không đủ nét để
# biết đích xác từng món bát bửu, nên đầu cán chỉ dựng theo các dáng thường gặp.
# Đơn vị mét, gốc ở giữa sàn, mặt trước nhìn về +z.
import math
import numpy as np
from nen import *

DO = (168, 30, 18, 1)
DO_THAM = (112, 20, 14, 1)
THEP = (224, 166, 56, 4)
THEP_SAU = (168, 114, 36, 4)
CAN = (92, 34, 24, 1)
BANH = (176, 34, 30, 1)


def xoan(L, x, y, z, r, chieu, mau, day=.007, vong=1.55):
    """Một lá xoắn chạm nổi trên mặt phẳng đứng."""
    n = L.so(11, 4)
    ds = []
    for i in range(n):
        t = i / (n - 1)
        a = chieu * t * vong * 2 * PI - PI / 2
        rr = r * (1 - .72 * t)
        ds.append((x + chieu * math.cos(a) * rr * chieu, y + math.sin(a) * rr, z))
    L.ong(ds, [day * (1 - .6 * i / (n - 1)) for i in range(n)], mau, canh=4, muot=1)


def day_la(L, x0, x1, y, z, r, mau, day=.007):
    """Dải hoa lá: những lá xoắn đảo chiều nối nhau bằng một dây lượn."""
    so = max(2, int(round((x1 - x0) / (r * (2.1 if L.gan else 4.0)))))    # máy yếu: thưa lá hơn
    buoc = (x1 - x0) / so
    for i in range(so):
        xoan(L, x0 + buoc * (i + .5), y, z, r, 1 if i % 2 else -1, mau, day)
    n = so * (3 if L.gan else 2) + 1
    L.ong([(x0 + (x1 - x0) * i / (n - 1), y + math.sin(i / (3 if L.gan else 2) * PI) * r * .85, z - .003) for i in range(n)], [day * .6] * n, mau, canh=3, muot=1)


def lua(L, goc, huong, dai, mau, r=.012):
    """Một ngọn đao lửa uốn hai lần rồi nhọn dần."""
    g = np.array(goc, float)
    h = dv(huong)
    v = dv(np.cross((0, 0, 1.0), h))
    ds = [g, g + h * dai * .33 + v * dai * .13, g + h * dai * .68 - v * dai * .08, g + h * dai + v * dai * .05]
    L.ong([tuple(p) for p in ds], [r, r * .8, r * .5, r * .12], mau, canh=4, muot=2, det=.6)


def long_dinh(L, than, vien):
    """than: màu cột và xà; vien: màu chỉ viền."""
    # bốn bánh gỗ đặc, trục ngang
    for x in (-.53, .53):
        for z in (-.25, .25):
            R = quay(0, 0, PI / 2)
            L.xoay([(.001, -.028), (.068, -.030), (.085, -.018), (.085, .018), (.068, .030), (.001, .028)], (x, .085, z), BANH, seg=16, goc=R)
            L.cau((x + math.copysign(.034, x), .085, z), .022, THEP, seg=10)
            L.hop((x * .96, .17, z), (.10, .09, .09), than, r=.015)        # gối trục
    # khung bệ và diềm chân chạm
    for z in (-.25, .25):
        L.hop((0, .235, z), (1.20, .06, .075), than, r=.012)
        L.hop((0, .345, z), (1.24, .04, .10), than, r=.012)
        s = 1 if z > 0 else -1
        L.hop((0, .292, z + s * .012), (1.04, .07, .02), DO_THAM)
        day_la(L, -.50, .50, .292, z + s * .028, .030, THEP)

        def yem(u, v, z=z, s=s):                                          # yếm chạm mép dưới lượn sóng
            x = -.44 + .88 * u
            duoi = .125 + .04 * (1 - abs(math.cos(u * PI * 3))) + .03 * (1 - math.sin(u * PI))
            return (x, duoi + (.215 - duoi) * v, z + s * .015)

        L.tam(yem, 25, 3, than, day=.018, ra=(0, 0, s))
        L.ong([yem(i / 24, 0) for i in range(25)], [.007] * 25, vien, canh=4, muot=1)
    for x in (-.59, .59):
        L.hop((x, .235, 0), (.07, .06, .50), than, r=.012)
        L.hop((x, .345, 0), (.08, .04, .56), than, r=.012)
    L.hop((0, .33, 0), (1.14, .02, .46), DO_THAM)
    # bốn cột vuông, đế và đầu cột bọc thếp
    for x in (-.54, .54):
        for z in (-.23, .23):
            L.hop((x, .975, z), (.072, 1.22, .072), than, r=.014)
            for y, h in ((.40, .07), (1.55, .06)):
                L.hop((x, y, z), (.088, h, .088), THEP_SAU, r=.012)
            s = 1 if z > 0 else -1
            for dx in ((-.026, .026) if L.gan else ()):
                L.ong([(x + dx, .45, z + s * .037), (x + dx, 1.51, z + s * .037)], [.0055, .0055], vien, canh=4, muot=1)
            for i in range(L.so(5, 3)):                                     # hoa chạm dọc mặt cột
                y = .58 + i * .21
                L.cau((x, y, z + s * .037), (.015, .036, .008), THEP, seg=6)
    # khung lòng, xà ngang và hoa góc
    for z in (-.23, .23):
        s = 1 if z > 0 else -1
        for x in (-.445, .445):
            L.hop((x, .975, z), (.032, 1.12, .032), than, r=.008)
            if L.gan:
                L.ong([(x, .43, z + s * .018), (x, 1.53, z + s * .018)], [.0045, .0045], vien, canh=4, muot=1)
        for y in (.455, 1.475):
            L.hop((0, y, z), (1.04, .038, .036), than, r=.008)
            L.ong([(-.50, y, z + s * .020), (.50, y, z + s * .020)], [.0045, .0045], vien, canh=4, muot=1)
        for x, gx in ((-.43, 1), (.43, -1)):
            for y, gy, cao in ((1.455, -1, .19), (.475, 1, .12)):
                def goc(u, v, x=x, y=y, gx=gx, gy=gy, cao=cao, z=z):        # tấm tam giác cạnh cong
                    mep = cao * (1 - u) ** 2 * (1 + .18 * math.sin(u * PI * 3))
                    return (x + gx * .17 * u, y + gy * mep * v, z)

                L.tam(goc, 11, 2, THEP_SAU, day=.012, ra=(0, 0, s))
                L.ong([goc(i / 10, 1) for i in range(11)], [.0075] * 11, THEP, canh=4, muot=1)
                if L.gan:
                    xoan(L, x + gx * .045, y + gy * cao * .36, z + s * .010, .030, gx, THEP, .006)
        # dải chạm dưới trán
        L.hop((0, 1.545, z), (1.16, .075, .04), DO_THAM)
        day_la(L, -.54, .54, 1.545, z + s * .025, .028, THEP)
    L.hop((0, 1.60, 0), (1.26, .04, .54), than, r=.012)
    L.ong([(-.62, 1.622, .27), (.62, 1.622, .27)], [.008, .008], vien, canh=6, muot=1)
    for x in (-.59, .59):
        L.hop((x, 1.545, 0), (.04, .07, .44), than, r=.01)

    # trán cong: lõi son, gờ thếp, rồng mây chạm hai mặt, ngọc lửa giữa
    def dinh(x):
        return 1.70 + .13 * max(0.0, 1 - (x / .50) ** 2) ** .8 + .055 * max(0.0, (abs(x) - .40) / .22)

    def tran(u, v):
        x = -.60 + 1.20 * u
        return (x, 1.625 + (dinh(x) - 1.625) * v, 0)

    L.tam(tran, 32, 5, DO, day=.06, ra=(0, 0, 1))
    n = 33
    L.ong([tran(i / (n - 1), 1) for i in range(n)], [.017] * n, THEP, canh=7, muot=2)
    for s in (-1, 1):
        z = s * .036
        for sx in (-1, 1):                                                  # hai rồng chầu: thân lượn, vảy đao
            m = L.so(25, 9)
            ds = []
            for i in range(m):
                t = i / (m - 1)
                x = sx * (.52 - .40 * t)
                ds.append((x, 1.665 + (dinh(x) - 1.665) * .45 + .022 * math.sin(t * PI * 3.2), z))
            L.ong(ds, [.012 + .012 * math.sin(PI * (.1 + .85 * i / (m - 1))) for i in range(m)], THEP, canh=6, muot=1, det=.6)
            for i in range(2, m - 2, L.so(2, 4)):
                lua(L, ds[i], (sx * .6, 1.0, 0), .05, THEP_SAU, .008)
            dau = ds[-1]
            L.cau(dau, (.035, .030, .020), THEP, seg=8)
            for huong in ((sx * 1.0, .5, 0), (sx * .8, -.1, 0), (sx * .3, .9, 0)):
                lua(L, dau, huong, .07, THEP, .010)
            day_la(L, sx * .34 - .17, sx * .34 + .17, 1.658, z, .022, THEP_SAU, .005)
        L.cau((0, 1.755, z), (.042, .042, .018), DO_THAM, seg=14)
        vong = [(.055 * math.cos(a), 1.755 + .055 * math.sin(a), z) for a in np.linspace(0, 2 * PI, 17)]
        L.ong(vong, [.009] * 17, THEP, canh=4, muot=1)
        for a in np.linspace(.05, .95, L.so(7, 5)) * PI:
            lua(L, (.06 * math.cos(a), 1.755 + .06 * math.sin(a), z), (math.cos(a), math.sin(a), 0), .075 + .03 * math.sin(a), THEP, .010)
    # hai cổ vươn ra ngoài đỡ đầu rồng, đao lửa vuốt ngược
    for sx in (-1, 1):
        co = [(sx * .52, 1.665, 0), (sx * .61, 1.66, 0), (sx * .67, 1.70, 0), (sx * .685, 1.745, 0)]
        L.ong(co, [.040, .040, .036, .030], THEP, canh=10, muot=5)
        for i, (p, huong, dai) in enumerate((((sx * .58, 1.69, 0), (-sx * .4, 1, 0), .14), ((sx * .65, 1.72, 0), (-sx * .2, 1, 0), .16),
                                             ((sx * .60, 1.64, 0), (sx * .3, -1, 0), .09), ((sx * .54, 1.70, 0), (-sx * .8, .9, 0), .12))):
            lua(L, p, huong, dai, THEP if i % 2 else THEP_SAU, .018)


def mui(L, x0, y, kieu):
    """Một món đầu cán, cao chừng 0,3 m, mỏng theo z, đứng ở hoành độ x0."""
    def dep(ds, r, mau=THEP, det=.35):
        L.ong([(x0 + x, y + yy, 0) for x, yy in ds], r, mau, canh=7, muot=3, det=det)

    L.xoay([(.012, y - .02), (.030, y), (.018, y + .03), (.026, y + .045), (.010, y + .06)], (x0, 0, 0), THEP, seg=12)
    if kieu == 0:                   # mác lưỡi trăng
        dep([(0, .05), (0, .16), (.012, .25), (.045, .31)], [.014, .022, .018, .004])
        dep([(-.015, .13), (-.060, .17), (-.066, .25), (-.032, .29)], [.008, .020, .016, .003])
    elif kieu == 1:                 # giáo có ngù lửa
        dep([(0, .05), (0, .15), (0, .22), (0, .33)], [.010, .030, .022, .003])
        for s in (-1, 1):
            dep([(0, .07), (s * .042, .10), (s * .048, .16), (s * .026, .20)], [.010, .012, .009, .002], THEP_SAU)
    elif kieu == 2:                 # búa việt
        dep([(0, .05), (0, .30)], [.010, .004])
        for yy in np.linspace(.12, .22, 4):
            dep([(.008, yy), (.045, yy + (yy - .17) * .5), (.068, yy + (yy - .17) * 1.1)], [.018, .022, .012])
        dep([(-.008, .17), (-.042, .18), (-.058, .22)], [.014, .012, .003])
    elif kieu == 3:                 # đinh ba
        dep([(0, .05), (0, .32)], [.012, .003])
        for s in (-1, 1):
            dep([(0, .10), (s * .045, .12), (s * .054, .20), (s * .045, .29)], [.010, .012, .010, .002])
    elif kieu == 4:                 # biển chạm, lòng sẫm
        for a in np.linspace(0, 2 * PI, 13)[:-1]:
            lua(L, (x0 + .045 * math.cos(a), y + .18 + .090 * math.sin(a), 0), (math.cos(a), math.sin(a) + .3, 0), .036, THEP, .011)
        L.cau((x0, y + .18, 0), (.055, .104, .014), THEP, seg=18)
        L.cau((x0, y + .18, 0), (.034, .076, .018), DO_THAM, seg=16)
    elif kieu == 5:                 # bầu hồ lô
        L.xoay([(.008, y + .06), (.048, y + .10), (.052, y + .13), (.020, y + .18), (.032, y + .21), (.032, y + .23), (.010, y + .265), (.006, y + .30)], (x0, 0, 0), THEP, seg=18)
        dep([(-.045, .13), (0, .19), (.044, .17), (.062, .10)], [.006, .006, .006, .002], DO)
    elif kieu == 6:                 # quạt
        for i, a in enumerate(np.linspace(-1.0, 1.0, 11)):
            dep([(0, .07), (math.sin(a) * .075, .07 + math.cos(a) * .17)], [.004, .015], THEP if i % 2 else THEP_SAU, .25)
        dep([(-.066, .16), (-.036, .225), (0, .242), (.036, .225), (.066, .16)], [.008] * 5)
    else:                           # búp sen
        L.xoay([(.010, y + .06), (.040, y + .11), (.044, y + .16), (.028, y + .22), (.004, y + .29)], (x0, 0, 0), THEP, seg=14)
        for s in (-1, 1):
            dep([(0, .07), (s * .046, .10), (s * .054, .17), (s * .030, .21)], [.010, .016, .012, .002], THEP_SAU)


def gia_chap_kich(L):
    dai_ = 1.70
    # chân giá giật cấp và cọc vuông
    for x in np.linspace(-dai_ / 2, dai_ / 2, 4):
        L.hop((x, .030, 0), (.10, .06, .52), DO, r=.012)
        L.hop((x, .075, 0), (.095, .04, .34), DO, r=.010)
        L.hop((x, .115, 0), (.09, .045, .20), DO, r=.010)
        L.hop((x, .47, .075), (.085, .68, .085), DO, r=.014)
        L.hop((x, .835, .075), (.072, .05, .072), DO_THAM, r=.018)
    for y in (.30, .70):
        for z in (-.035, .035):
            L.hop((0, y, z), (dai_ + .10, .045, .028), DO_THAM, r=.008)
    so = 13
    rng = np.random.default_rng(3)
    for i in range(so):
        x = -dai_ / 2 + .06 + (dai_ - .12) * i / (so - 1)
        cao = 2.02 + .08 * rng.random()
        L.ong([(x, .06, 0), (x, cao, 0)], [.017, .015], CAN, canh=8, muot=1)
        for y0, h in ((1.38, .14), (1.62, .10), (1.85, .07)):           # đoạn bọc thếp vàng
            L.xoay([(.017, y0), (.027, y0 + .012), (.022, y0 + h * .5), (.028, y0 + h - .012), (.017, y0 + h)], (x, 0, 0), THEP, seg=12)
        mui(L, x, cao - .01, (i * 3 + 1) % 8)


def mon():
    return {
        'long_dinh_do': Khoi(lambda L: long_dinh(L, DO, THEP)),
        'long_dinh_vang': Khoi(lambda L: long_dinh(L, THEP_SAU, DO)),
        'gia_chap_kich': Khoi(gia_chap_kich),
    }
