# Đồ thờ nhỏ và bàn lễ đền Thánh: án son, bình hoa lam, chân đèn, lư hương, hương vòng, mâm quả, oản,
# mõ, chuông bát, hòm công đức, cành sen đèn, tủ kính tượng đồng, khung đại tự trên cửa cung cấm.
# Kiểu theo ảnh VTC News 2024, chuakeo.com.vn và ảnh 360 độ (10/2024).
import math
import numpy as np
from nen import *
import hoa_van


def an_son(L, W=1.9, D=.72, H=.94):
    """Án gỗ sơn son, chân vuông, giằng chữ nhật viền vàng."""
    L.hop((0, H - .035, 0), (W, .07, D), SON_TUOI, .012)
    L.hop((0, H - .078, 0), (W - .04, .018, D - .04), VANG_DAM, .004)
    L.hop((0, H - .15, 0), (W - .12, .12, D - .1), SON, .008)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * (W / 2 - .09), sz * (D / 2 - .08)
            L.hop((x, (H - .09) / 2, z), (.07, H - .09, .07), SON, .012)
            L.hop((x, .025, z), (.1, .05, .1), SON_DAM, .01)
    for sz in (-1, 1):
        z = sz * (D / 2 - .08)
        for y in (.24, H - .3):
            L.hop((0, y, z), (W - .18, .04, .035), SON, .006)
            L.hop((0, y + .024, z + sz * .018), (W - .2, .008, .004), VANG, 0)
        for x in (-W * .24, 0, W * .24):
            L.hop((x, (.24 + H - .3) / 2, z), (.035, H - .54, .03), SON, .005)
    for sx in (-1, 1):
        L.hop((sx * (W / 2 - .09), .24, 0), (.035, .04, D - .16), SON, .006)


def sap_da(L, W=1.40, D=.70, H=.90):
    """Sập đá xám trước tủ tượng đồng (ảnh AA4, Việt Nam Hương Sắc 10/2025): mặt dày hai đầu cuộn, thân hẹp hơn mặt,
    chân khoét hai khoang. Mảng chạm nông trên thân là tranh cham-sap-da dựng ở cảnh, ở đây chỉ dựng khối đá."""
    da, sang, toi = (134, 138, 136, 0), (160, 163, 158, 0), (98, 102, 102, 0)
    Wb = 1.18
    L.hop((0, H - .066, 0), (W, .10, D), da, .014)
    L.hop((0, H - .009, 0), (W + .02, .018, D + .014), sang, .005)
    L.hop((0, H - .131, 0), (Wb + .07, .03, D - .05), toi, .005)
    for s in (-1, 1):                                      # hai đầu mặt cuộn lên
        x = s * (W / 2 + .004)
        L.ong([(x, H - .004, -D / 2 - .008), (x, H - .004, D / 2 + .008)], [.044, .044], da, canh=L.so(12, 7), muot=1)
        for z in (D / 2 + .010, -D / 2 - .010):
            n = L.so(20, 9)
            L.ong([(x + s * (.036 - .029 * i / n) * math.cos(i * 11 / n), H - .004 + (.036 - .029 * i / n) * math.sin(i * 11 / n), z) for i in range(n)],
                  [.0055] * n, sang, canh=4, muot=1)
    y0, y1 = .105, H - .145
    L.hop((0, (y0 + y1) / 2, 0), (Wb, y1 - y0, D - .10), da, .006)
    for s in (-1, 1):
        L.hop((s * (Wb / 2 - .045), .056, 0), (.095, .112, D - .095), da, .008)        # chân
        L.hop((s * (Wb / 2 - .108), .088, 0), (.035, .042, D - .11), da, .006)        # bậc khoét
        L.hop((s * (Wb / 2 - .138), .098, 0), (.028, .020, D - .11), da, .004)
        L.hop((s * .03, .088, 0), (.035, .042, D - .11), da, .006)
        L.hop((s * (Wb / 2 + .075), .215, -.14), (.13, .43, .30), toi, .012)          # hai trụ đá thấp phía sau
        L.hop((s * (Wb / 2 + .075), .442, -.14), (.15, .028, .32), da, .006)
    L.hop((0, .07, 0), (.04, .075, D - .11), da, .006)


def binh_hoa(L):
    """Lọ gốm men lam vẽ dây lá."""
    vien = [(0, 0), (.085, 0), (.095, .03), (.13, .14), (.125, .25), (.075, .34), (.055, .4), (.07, .45), (.095, .47), (.075, .48), (0, .47)]

    muot = []
    for i in range(len(vien) - 1):
        k = L.so(5, 2)
        for j in range(k):
            t = j / k
            muot.append((vien[i][0] + (vien[i + 1][0] - vien[i][0]) * t, vien[i][1] + (vien[i + 1][1] - vien[i][1]) * t))
    muot.append(vien[-1])
    L.xoay(muot if L.gan else vien, (0, 0, 0), TRANG, seg=L.so(32, 11))
    # men lam vẽ nét: đai miệng, đai vai, cánh sen chân, dây lá quanh thân và bốn bông cúc
    rr = lambda y: float(np.interp(y, [p[1] for p in vien[1:-1]], [p[0] for p in vien[1:-1]])) + .0016
    P = lambda a, y: (rr(y) * math.sin(a), y, rr(y) * math.cos(a))
    xanh = (30, 60, 150, 1)
    for y, d in ((.022, .004), (.062, .0022), (.285, .0022), (.315, .0045), (.452, .004)):
        if L.gan or y in (.022, .315, .452):
            L.vong((0, y, 0), rr(y), rr(y), d, xanh, n=L.so(36, 10), canh=L.so(4, 3))
    if not L.gan:                                           # bản nhẹ: dây lá một vòng và bốn bông, không vẽ li ti
        day_ = [P(a, .19 + .04 * math.sin(a * 4)) for a in np.linspace(0, 2 * PI, 13)]
        L.ong(day_, [.006] * len(day_), xanh, canh=3, muot=1)
        for i in range(4):
            L.cau(P(PI / 8 + i * PI / 2, .23), (.026, .030, .008), xanh, goc=quay(ry=PI / 8 + i * PI / 2), seg=6)
        return
    for i in range(12):
        a = i * PI / 6
        L.ong([P(a - .2, .066), P(a - .13, .092), P(a, .108), P(a + .13, .092), P(a + .2, .066)], [.0026] * 5, xanh, canh=4, muot=3)
    day_ = [P(a, .19 + .04 * math.sin(a * 4)) for a in np.linspace(0, 2 * PI, L.so(48, 24))]
    L.ong(day_, [.0028] * len(day_), xanh, canh=4, muot=2)
    for i in range(4):
        a = PI / 8 + i * PI / 2
        x, y = a, .19 + .04
        for k in range(8 if L.gan else 5):
            q = k / (8 if L.gan else 5) * 2 * PI
            L.ong([P(x + math.cos(q) * .07, y + math.sin(q) * .011), P(x + math.cos(q) * .3, y + math.sin(q) * .042)], [.0018, .0055], xanh, canh=4, muot=2, det=.35)
        L.cau(P(x, y), .007, xanh, seg=6)
        for d, h in ((-.62, -.075), (.62, -.075), (PI / 4, .05)):
            L.ong([P(a + d * .6, .19 + h * .4), P(a + d, .19 + h), P(a + d * 1.35, .19 + h * .7)], [.002, .0085, .0015], xanh, canh=4, muot=3, det=.3)
    for i in range(16):
        a = i * PI / 8
        L.ong([P(a, .335), P(a, .372)], [.0048, .0012], xanh, canh=4, muot=2, det=.35)


def hoa(L, mau=(244, 190, 22, 7), mau2=(255, 222, 70, 7), so=9, cao=.5, rong=.24, hat=3):
    """Bó hoa ly: cành lá và bông sáu cánh; đặt gốc tại miệng lọ."""
    r = np.random.RandomState(hat)
    la = (46, 104, 38, 7)
    for i in range(so if L.gan else (so * 2 + 2) // 3):
        a = i * 2.4
        q = rong * math.sqrt((i + .5) / so)
        p = np.array((math.cos(a) * q, cao * (.95 - .45 * q / rong) + r.uniform(-.05, .06), math.sin(a) * q * .7))
        if not L.gan:                                       # bản nhẹ: cành thẳng gấp, một lá, năm cánh mỗi bông
            L.ong([(0, -.05, 0), p * (.45, .6, .45), p], [.007, .006, .005], la, canh=3, muot=1)
            g = p * .45 + (0, .02, 0)
            ra = np.array((math.cos(a), .25, math.sin(a)))
            L.ong([g, g + ra * .06, g + ra * .11], [.004, .018, .002], la, canh=3, muot=1)
            huong = dv(p * (1, 0, 1) + (0, .22, .16))
            u = dv(np.cross(huong, (0, 1, 0))); v = np.cross(huong, u)
            for j in range(5):
                d = u * math.cos(j * 1.2566) + v * math.sin(j * 1.2566)
                L.ong([p, p + d * .034 + huong * .03, p + d * .064 + huong * .034], [.006, .019, .001], mau if j % 2 else mau2, canh=3, muot=1)
            continue
        L.ong([(0, -.05, 0), p * (.45, .6, .45), p], [.007, .005], la, canh=4, muot=3)
        for k in range(3 if L.gan else 1):
            g = p * (.35 + k * .18) + (0, .02, 0)
            b = a + k * 2.1
            ra = np.array((math.cos(b), .25, math.sin(b)))
            L.ong([g, g + ra * .05, g + ra * .11 + (0, -.01, 0)], [.004, .016, .002], la, canh=4, muot=2, det=.25)
        huong = dv(p * (1, 0, 1) + (0, .22, .16))
        u = dv(np.cross(huong, (0, 1, 0))); v = np.cross(huong, u)
        for j in range(6 if L.gan else 5):
            b = j / (6 if L.gan else 5) * 2 * PI
            d = u * math.cos(b) + v * math.sin(b)
            L.ong([p, p + d * .028 + huong * .03, p + d * .062 + huong * .034], [.006, .017, .001], mau if j % 2 else mau2, canh=4, muot=2, det=.3)
        L.cau(p + huong * .02, .009, (214, 130, 20, 7), seg=6)


def chan_den(L):
    """Chân đèn đồng có cốc nến đỏ."""
    L.xoay([(0, 0), (.09, 0), (.095, .02), (.045, .05), (.026, .09), (.046, .13), (.022, .17), (.018, .3), (.04, .33), (.025, .36), (.062, .39), (.062, .405), (0, .405)], (0, 0, 0), DONG_DEN)
    L.xoay([(0, .405), (.03, .405), (.043, .49), (.04, .5), (0, .49)], (0, 0, 0), (176, 22, 14, 7), seg=14)
    L.cau((0, .52, 0), (.012, .028, .012), (255, 190, 90, 3), seg=8)


def lu_huong(L, r=.17):
    """Bát hương đồng có quai rồng, trong đầy tro trắng."""
    k = r / .17
    L.xoay([(a * k, b * k) for a, b in ((0, 0), (.13, 0), (.15, .02), (.12, .045), (.155, .07), (.17, .12), (.165, .2), (.182, .22), (.17, .235), (.15, .225), (0, .21))], (0, 0, 0), DONG, seg=30)
    L.xoay([(0, .232 * k), (.08 * k, .228 * k), (.148 * k, .214 * k)], (0, 0, 0), (196, 190, 180, 0), seg=20)
    for y in (.085, .19):
        L.vong((0, y * k, 0), .168 * k, .168 * k, .006 * k, VANG_DAM, n=L.so(36, 16), canh=4)
    for s in (-1, 1):
        L.ong([(s * .16 * k, .11 * k, 0), (s * .23 * k, .14 * k, 0), (s * .235 * k, .21 * k, 0), (s * .19 * k, .265 * k, 0), (s * .17 * k, .23 * k, 0)], [.022 * k, .016 * k, .01 * k], DONG, canh=6)
    for x in (-.09, .02, .1):
        L.ong([(x * k, .22 * k, .02), (x * k * 1.15, .45 * k, .025)], [.004, .004], (168, 44, 30, 0), canh=4, muot=2)
        L.cau((x * k * 1.15, .455 * k, .025), .006, (255, 150, 60, 3), seg=6)


def huong_vong(L):
    """Vòng nhang xoắn hình nón treo trên cọc."""
    L.ong([(0, 0, 0), (0, .5, 0)], [.006, .005], DONG_DEN, canh=5, muot=2)
    n = L.so(200, 70)
    ds = []
    for i in range(n):
        t = i / (n - 1)
        a = t * 8 * 2 * PI
        q = .015 + .1 * t
        ds.append((math.cos(a) * q, .48 - .22 * t, math.sin(a) * q))
    L.ong(ds, [.0055, .0055], (150, 96, 50, 0), canh=4, muot=2)
    L.cau(ds[-1], .008, (255, 150, 60, 3), seg=6)


def mam_qua(L, mau=(214, 200, 60, 1), r=.075, tang=(4, 2, 1), nhat=1.0):
    """Đĩa quả xếp tháp (bưởi, táo, cam tuỳ màu và cỡ)."""
    day = r * 2.6
    L.xoay([(0, 0), (day * .55, 0), (day * .4, .02), (day * .35, .06), (day, .085), (day * 1.04, .1), (0, .09)], (0, 0, 0), (214, 206, 190, 1), seg=24)
    y = .1 + r * .9
    rnd = np.random.RandomState(int(r * 1000))
    for so in tang:
        vong = r * (1.75 if so >= 5 else 1.35 if so == 4 else 1.05 if so == 3 else .95 if so == 2 else 0)
        for i in range(so):
            a = i / so * 2 * PI + .6
            m = pha(mau, (mau[0] - 40, mau[1] - 30, mau[2] - 20, mau[3]), rnd.rand() * .45 * nhat)
            p = (math.cos(a) * vong, y, math.sin(a) * vong)
            L.cau(p, (r, r * .93, r), m, seg=14)
            L.ong([(p[0], y + r * .86, p[2]), (p[0] + .004, y + r * 1.06, p[2])], [.006, .004], (80, 60, 26, 0), canh=4, muot=2)
        y += r * 1.5


def oan(L):
    """Mâm oản chụp giấy đỏ vàng xếp ba tầng."""
    L.xoay([(0, 0), (.2, 0), (.21, .025), (0, .018)], (0, 0, 0), SON_TUOI, seg=24)
    y = .025
    for tang, (so, q) in enumerate(((7, .14), (4, .08), (1, 0))):
        for i in range(so):
            a = i / so * 2 * PI + tang * .4
            c = (math.cos(a) * q, y, math.sin(a) * q)
            L.xoay([(0, 0), (.055, 0), (.045, .03), (.02, .11), (0, .122)], c, (196, 30, 22, 7) if (i + tang) % 2 else (236, 180, 40, 7), seg=12)
            L.vong((c[0], y + .04, c[2]), .04, .04, .005, VANG, n=L.so(16, 8), canh=3)
        y += .115


def thap_hop(L, mau=(208, 150, 40, 7)):
    """Tháp hộp lễ (trà, bánh) xếp chóp, không in nhãn hiệu."""
    y = 0
    for i, so in enumerate((4, 3, 3, 2, 2, 1)):
        for k in range(so):
            x = (k - (so - 1) / 2) * .088
            L.hop((x, y + .042, 0), (.08, .078, .08), mau, .006)
            L.hop((x, y + .042, .0415), (.052, .03, .002), (176, 30, 24, 7), 0)
        y += .082
    L.cau((0, y + .03, 0), (.045, .03, .045), SON_TUOI, seg=10)


def mo(L):
    """Mõ gỗ tròn sơn nâu đỏ có khe, đặt trên vòng đệm rơm vàng và đôn gỗ."""
    don = (108, 70, 44, 0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            L.hop((sx * .17, .2, sz * .17), (.05, .4, .05), don, .008)
    L.hop((0, .425, 0), (.46, .06, .46), don, .012)
    L.hop((0, .34, 0), (.38, .05, .38), don, .008)
    for i, y in enumerate((.485, .525)):
        L.vong((0, y, 0), .18 - i * .02, .18 - i * .02, .03, (222, 172, 40, 7), n=L.so(40, 18), canh=8)
    do = (132, 44, 24, 1)
    L.cau((0, .75, 0), (.26, .235, .25), do, seg=36)
    ds = [(math.sin(a) * .262, .75 - .035 * math.cos(a), math.cos(a) * .252) for a in np.linspace(-1.75, 1.75, L.so(24, 10))]
    L.ong(ds, [.014 if 2 < i < len(ds) - 3 else .006 for i in range(len(ds))], (34, 12, 8, 0), canh=6, muot=2)
    for s in (-1, 1):
        a = s * 1.75
        L.cau((math.sin(a) * .255, .752, math.cos(a) * .245), .028, (34, 12, 8, 0), seg=10)
    L.vong((0, .965, 0), .07, .07, .016, do, n=L.so(20, 10))
    L.ong([(-.31, .48, .06), (-.27, .52, .2), (-.14, .56, .27)], [.016, .016], don, canh=6)
    L.cau((-.12, .565, .28), .032, do, seg=10)


def chuong(L):
    """Chuông bát đồng lớn đặt trên vòng đệm và đôn."""
    don = (108, 70, 44, 0)
    L.hop((0, .2, 0), (.42, .4, .42), don, .03)
    L.hop((0, .42, 0), (.5, .045, .5), don, .012)
    L.vong((0, .478, 0), .19, .19, .034, (222, 172, 40, 7), n=L.so(40, 18), canh=8)
    d = (150, 132, 84, 4)
    L.xoay([(0, .47), (.13, .475), (.22, .52), (.275, .62), (.29, .74), (.282, .86), (.295, .885), (.28, .895), (.262, .875), (.268, .76), (.25, .64), (.2, .55), (0, .51)], (0, 0, 0), d, seg=40)
    L.vong((0, .84, 0), .283, .283, .006, DONG_DEN, n=L.so(40, 18), canh=4)
    L.ong([(.34, .42, .1), (.3, .6, .18), (.24, .92, .22)], [.012, .012], don, canh=6)
    L.cau((.235, .95, .222), (.035, .045, .035), SON, seg=10)


def hom(L):
    """Hòm công đức sơn then, khe bỏ tiền trên nắp (chữ vẽ ở cảnh)."""
    g = (60, 34, 24, 1)
    for sx in (-1, 1):
        for sz in (-1, 1):
            L.hop((sx * .2, .04, sz * .14), (.06, .08, .06), g, .008)
    L.hop((0, .4, 0), (.5, .66, .36), g, .015)
    L.hop((0, .745, 0), (.54, .035, .4), g, .008)
    L.hop((0, .766, 0), (.16, .006, .022), DEN, 0)
    for y in (.11, .69):
        L.hop((0, y, .183), (.44, .012, .004), VANG_DAM, 0)
    for s in (-1, 1):
        L.hop((s * .22, .4, .183), (.012, .57, .004), VANG_DAM, 0)
    L.hop((-.07, .766, .07), (.22, .003, .15), (232, 196, 70, 0), 0, quay(ry=.12))
    for s in (-1, 1):
        L.hop((.11 + s * .056, .774, .06), (.11, .014, .15), (238, 234, 222, 0), .004, quay(ry=-.1, rz=s * .07))
    L.xoay([(0, 0), (.035, 0), (.052, .016), (.046, .018), (0, .006)], (-.17, .765, -.07), (60, 90, 160, 1), seg=16)


def sen_den(L):
    """Cành sen đèn: thân vàng uốn lượn đỡ các bông sen thuỷ tinh nhiều màu (trong tủ kính)."""
    vang = (222, 190, 110, 4)
    than = [(0, 0, 0), (-.03, .18, 0), (.035, .36, 0), (-.025, .54, 0), (.02, .72, .01)]
    L.ong(than, [.01, .005], vang, canh=6)
    mau = ((236, 150, 170, 7), (150, 196, 232, 7), (240, 206, 120, 7), (202, 170, 232, 7))
    for i, (x, y, z) in enumerate(((-.085, .16, .02), (.1, .3, .01), (-.1, .45, .02), (.085, .58, .02), (.02, .75, .01))):
        L.ong([(0, y - .08, 0), (x * .6, y - .05, z), (x, y - .02, z)], [.005, .004], vang, canh=4, muot=3)
        for lop, (n, mo_, cao) in enumerate(((8, .058, .040), (7, .040, .056), (5, .018, .062))[:3 if L.gan else 2]):
            for j in range(n if L.gan else n - 3):
                a = j / (n if L.gan else n - 3) * 2 * PI + lop * .45
                d = np.array((math.cos(a), 0, math.sin(a)))
                goc_ = np.array((x, y - .012, z))
                L.ong([goc_, goc_ + d * mo_ * .55 + (0, cao * .14, 0), goc_ + d * mo_ * .94 + (0, cao * .48, 0), goc_ + d * mo_ + (0, cao * .82, 0), goc_ + d * mo_ * .9 + (0, cao * 1.08, 0)],
                      [.006, .0150, .0158, .0095, .0012], mau[(i + lop) % 4], canh=L.so(6, 4), muot=L.so(2, 1), det=.42)
        L.cau((x, y + .01, z), .014, (255, 236, 150, 3), seg=8)
    for x, y, s in ((.08, .12, 1), (-.08, .32, -1), (.07, .46, 1)):
        L.ong([(0, y - .04, 0), (x * .6, y + .01, .02), (x * 1.5, y + .03, .02)], [.002, .016, .001], vang, canh=4, det=.2)


TU_W, TU_H, TU_D = 1.18, 1.52, .66


def kham_kinh(L):
    """Tủ kính khung gỗ sẫm đựng tượng đồng (gốc ở mặt đáy tủ, kính do cảnh vẽ)."""
    g = (66, 30, 24, 1)
    L.hop((0, .04, 0), (TU_W + .08, .08, TU_D + .06), g, .012)
    for sx in (-1, 1):
        for sz in (-1, 1):
            L.hop((sx * (TU_W / 2 - .025), TU_H / 2, sz * (TU_D / 2 - .025)), (.055, TU_H, .055), g, .01)
    for sz in (-1, 1):
        for y in (.11, TU_H - .045):
            L.hop((0, y, sz * (TU_D / 2 - .025)), (TU_W - .06, .055, .045), g, .008)
    for sx in (-1, 1):
        for y in (.11, TU_H - .045):
            L.hop((sx * (TU_W / 2 - .025), y, 0), (.045, .055, TU_D - .06), g, .008)
    L.hop((0, TU_H + .02, 0), (TU_W + .1, .05, TU_D + .08), g, .014)
    L.hop((0, TU_H + .062, 0), (TU_W + .04, .04, TU_D + .02), g, .01)
    L.hop((0, TU_H / 2, -TU_D / 2 + .004), (TU_W - .06, TU_H - .08, .008), (26, 44, 50, 0), 0)


# Khung đại tự trên cửa cung cấm: hàng ngang bốn ô chữ, hai ô chữ thả xuống hai bên; giữa là cửa tối.
O_CHU = [(x, 2.89, .44, .42) for x in (-.75, -.25, .25, .75)] + [(-.98, 2.47, .36, .38), (.98, 2.47, .36, .38)]


def khung_dai_tu(L):
    go = (116, 52, 50, 1)
    L.hop((0, 2.89, -.04), (2.34, .5, .06), go, .012)
    for x, y, w, h in O_CHU:
        if y < 2.7:
            L.hop((x, y - .015, -.04), (w + .04, h + .07, .06), go, .012)
        for dy in (-1, 1):
            L.hop((x, y + dy * h / 2, .0), (w + .02, .018, .025), VANG_DAM, .004)
        for dx in (-1, 1):
            L.hop((x + dx * w / 2, y, .0), (.018, h, .025), VANG_DAM, .004)
    # giữa các ô: thanh chạm thủng thếp vàng (dây lá cuộn trên nền lõm tối), như ảnh
    for x in (-1.06, -.5, 0, .5, 1.06):
        L.hop((x, 2.89, -.012), (.068, .455, .012), (52, 16, 10, 0), 0)
        for dx in (-.033, .033):
            L.hop((x + dx, 2.89, 0), (.008, .47, .022), VANG_DAM, .002)
        for k in range(6):
            y, d = 2.675 + k * .072, (-1) ** k
            L.ong([(x - d * .022, y, .002), (x + d * .006, y + .018, .01), (x + d * .02, y + .045, .004), (x + d * .004, y + .066, .008), (x - d * .01, y + .052, .004)],
                  [.0045, .0085, .007, .005, .0025], VANG, canh=6, muot=4, det=.4)
            for j, (ax, ay) in enumerate(((.018, .012), (-.018, .04))):
                L.ong([(x, y + ay - .012, .002), (x + d * ax * .7, y + ay, .009), (x + d * ax * 1.35, y + ay + .018, .003)], [.002, .0085, .0012], VANG, canh=5, muot=3, det=.3)
    # khuôn cửa cung cấm khép kín: hai cánh gỗ son sẫm, đố và núm đồng; không mở vào trong
    L.hop((0, 1.34, -.16), (1.56, 2.6, .05), (38, 12, 10, 0), .01)
    for s in (-1, 1):
        L.hop((s * .375, 1.33, -.125), (.72, 2.5, .03), (86, 24, 18, 1), .01)
        for y, h in ((2.18, .6), (1.28, .96), (.42, .55)):
            L.hop((s * .375, y, -.108), (.54, h, .012), (70, 18, 14, 1), .006)
        L.cau((s * .055, 1.3, -.095), .032, DONG_DEN, seg=10)
        L.hop((s * .8, 1.32, -.08), (.09, 2.66, .11), go, .015)


def mon():
    return {
        'an_son': Khoi(an_son), 'sap_da': Khoi(sap_da), 'binh_hoa': Khoi(binh_hoa), 'hoa_vang': Khoi(hoa),
        'hoa_hong': Khoi(lambda L: hoa(L, (226, 70, 110, 7), (246, 196, 40, 7), 13, .36, .22, 7)),
        'chan_den': Khoi(chan_den), 'lu_huong': Khoi(lu_huong), 'huong_vong': Khoi(huong_vong),
        'buoi': Khoi(lambda L: mam_qua(L, (206, 204, 92, 1), .08, (4, 1), .6)),
        'tao': Khoi(lambda L: mam_qua(L, (190, 38, 34, 1), .045, (7, 4, 1))),
        'cam': Khoi(lambda L: mam_qua(L, (238, 140, 18, 1), .05, (6, 3, 1), .5)),
        'oan': Khoi(oan), 'hop_le': Khoi(thap_hop), 'hop_le_xanh': Khoi(lambda L: thap_hop(L, (126, 170, 60, 7))),
        'mo': Khoi(mo), 'chuong': Khoi(chuong), 'hom': Khoi(hom), 'sen_den': Khoi(sen_den),
        'kham_kinh': Khoi(kham_kinh), 'khung_dai_tu': Khoi(khung_dai_tu),
    }
