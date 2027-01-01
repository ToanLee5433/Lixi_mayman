# Toà Phụ Quốc: hương án bảo vật (227 x 156 x 153 cm, thế kỷ 17), ngai phủ áo mũ, giá kiếm, bát hương lớn,
# đỉnh nghê, biển đề và cửa võng chạm lộng. Chép theo ảnh VTC News 2024 và báo Đại Đoàn Kết 09/2025 (chỉ đối chiếu).
# Gốc mỗi món ở giữa đáy, mặt trước nhìn +z. Mặt hương án (chỗ đặt đồ) cao MAT = 1,45.
import math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from nen import *
import hoa_van
from hoa_van import Ve, may_nen
from rong import rong

MAT = 1.45
SON_CHAM = (86, 28, 22, 1)         # nền son đỏ nâu dưới lớp chạm
THEM_ = (60, 44, 38, 1)            # gờ chỉ sơn đã xỉn
CHAM = (66, 54, 48, 1)             # mảng chạm sơn then ngả xám
BAC_CHAM = (138, 122, 106, 1)      # gờ chạm mòn bắt sáng
DO = (208, 16, 70, 7)              # áo ngoài đỏ điều
VANG_LUA = (252, 198, 12, 7)       # khăn phủ và lót áo
LAM_LUA = (30, 52, 172, 7)         # áo trong xanh
MUN = (30, 22, 20, 1)              # vỏ kiếm sơn then
TAN = (220, 216, 206, 0)           # tro hương


# ---------- bản vẽ độ cao ----------
def nep_sen(w, h, so):
    """Dải cánh sen đứng: mỗi cánh viền nổi đầu nhọn, giữa chạm cụm hoa."""
    v = Ve(w, h, 40)
    b = w / so
    for i in range(so):
        x = (i + .5) * b
        v.net([(x + b * p, h * q) for p, q in ((-.44, .92), (-.45, .45), (-.31, .2), (-.1, .13), (0, .04), (.1, .13), (.31, .2), (.45, .45), (.44, .92))], h * .065, h * .065, 235)
        v.hoa(x, h * .55, min(b, h) * .22, 7, 215)
        for s in (-1, 1):
            v.xoan(x + s * b * .2, h * .33, h * .09, s, 2, 170)
            v.xoan(x + s * b * .2, h * .77, h * .1, -s, 0, 170)
        v.tron(x + b * .5, h * .2, h * .065, 160)
    v.d.rectangle((0, h * .92, w, h), fill=215)
    return v.mang()


def mep_da_ca(t):
    """Mép dưới diềm dạ cá, t = 0 giữa tới 1 sát chân; trả phần chiều cao tính từ trên xuống."""
    return np.interp(t, [0, .16, .34, .52, .68, .82, .92, 1], [.90, .80, .84, .98, .86, .66, .74, .95])


def da_ca(w, h, hat):
    """Diềm dạ cá chạm lộng: mây đao, hai rồng chầu mặt nguyệt, viền uốn dày chạy theo mép dưới."""
    v = Ve(w, h, 0)
    m = w / 2
    may_nen(v, (0, 0, w, h), h * .2, 128, hat)
    a = np.array(v.im)
    yb = mep_da_ca(np.abs(np.arange(w) - m) / m) * h
    a[np.arange(h)[:, None] > yb[None, :]] = 0
    v.im = Image.fromarray(a)
    v.d = ImageDraw.Draw(v.im)
    ds = [(m + u * m, float(mep_da_ca(abs(u))) * h - h * .045 - abs(math.sin(u * PI * 9)) * h * .018) for u in np.linspace(-1, 1, 70)]
    v.net(ds, h * .048, h * .048, 238)
    v.net([(x, y - h * .1) for x, y in ds], h * .017, h * .017, 185)
    for s in (-1, 1):
        X = lambda u: m + s * u * m
        v.net([(X(.99), h * .1), (X(.82), h * .3), (X(.66), h * .15), (X(.48), h * .26), (X(.3), h * .11), (X(.15), h * .2)], h * .07, h * .038, 228)
        for u, y, r in ((.9, .34, .11), (.72, .18, .09), (.55, .18, .085), (.38, .19, .075), (.84, .54, .08), (.06, .72, .09)):
            v.xoan(X(u), h * y, h * r, s, 0, 232, .22, 1.5)
        # rồng chầu vào giữa: đầu ở phía mặt nguyệt, thân uốn về chân
        rong(v, [(X(.27), h * .42), (X(.37), h * .58), (X(.49), h * .66), (X(.6), h * .5), (X(.72), h * .36), (X(.83), h * .52), (X(.95), h * .4)],
             h * .085, h * .125)
    v.tron(m, h * .43, h * .105, 255)
    for i in range(11):
        q = -PI / 2 + (i - 5) * .38
        v.lua(m + math.cos(q) * h * .12, h * .43 + math.sin(q) * h * .12, q, h * .2, 220, .22)
    return v.mang()


def la_lat(w, h):
    """Đầu gối chân quỳ: đao lửa bốc lên quanh hạt ngọc."""
    v = Ve(w, h, 30)
    for x, d in ((.5, .82), (.3, .58), (.7, .58), (.14, .38), (.86, .38)):
        v.lua(w * x, h * .9, -PI / 2 + (x - .5) * .7, h * d, 232, .12 if x < .5 else -.12)
    for s in (-1, 1):
        v.xoan(w * (.5 + s * .24), h * .78, h * .11, s, 0, 222, .22, 1.5)
    v.tron(w * .5, h * .8, h * .075, 245)
    return v.mang()


def o_may(w, h):
    """Khối mây trên cổ bệ."""
    v = Ve(w, h, 55)
    for s in (-1, 1):
        v.xoan(w * (.5 + s * .2), h * .56, h * .32, s, PI / 2, 230, .22, 1.5)
        v.lua(w * (.5 + s * .24), h * .42, -PI / 2 + s * 1.1, w * .24, 200, .25 * s)
    v.tron(w * .5, h * .4, h * .16, 240)
    v.d.rectangle((0, 0, w - 1, h - 1), outline=205, width=max(3, h // 14))
    return v.mang()


def o_hoa(w, h):
    """Ô vuông chạm hoa ở hàng lan can."""
    v = Ve(w, h, 50)
    v.hoa(w / 2, h / 2, min(w, h) * .3, 8, 225)
    for i in range(4):
        q = PI / 4 + i * PI / 2
        v.la(w / 2 + math.cos(q) * w * .24, h / 2 + math.sin(q) * h * .24, q, min(w, h) * .26, 185)
    v.d.rectangle((0, 0, w - 1, h - 1), outline=222, width=max(3, h // 12))
    return v.mang()


# ---------- hương án ----------
def bon_mat(L, y0, cao, hx, hz, truoc, ben, sau, nu, nv, doc=0.0, mau=(SON_CHAM, CHAM, BAC_CHAM)):
    """Bốn tấm chạm quanh một đai chữ nhật; doc > 0 là mép trên đua ra, < 0 là thu vào. Lưng dựng thô."""
    ben_nu = max(12, int(nu * hz / hx))
    L.cham((-hx, y0, hz), (2 * hx, 0, 0), (0, cao, doc), truoc, sau, *mau, nu=nu, nv=nv)
    L.cham((hx, y0, hz), (0, 0, -2 * hz), (doc, cao, 0), ben, sau, *mau, nu=ben_nu, nv=nv)
    L.cham((-hx, y0, -hz), (0, 0, 2 * hz), (-doc, cao, 0), ben, sau, *mau, nu=ben_nu, nv=nv)
    L.cham((hx, y0, -hz), (-2 * hx, 0, 0), (0, cao, -doc), truoc, sau, *mau, nu=nu // 3, nv=max(6, nv // 2))


def chan_quy(L, sx, sz):
    """Chân quỳ: phình ở đầu gối rồi thắt vào, bàn chân hất nhẹ; đầu gối đắp mặt hổ phù và đao lửa."""
    ds = [(sx * x, y, sz * z) for x, y, z in ((1.0, .68, .66), (1.085, .575, .725), (1.07, .44, .715), (1.0, .31, .665), (.985, .23, .65), (1.07, .19, .70))]
    L.ong(ds, [.072, .078, .062, .046, .044, .03], (64, 30, 26, 1), canh=12, muot=6)
    for lech in (-1, 1):
        L.ong([(x + sx * .01 * lech, y, z + sz * (.06 if i < 3 else .04)) for i, (x, y, z) in enumerate(ds)][:5], [.012, .018, .015, .01, .007], BAC_CHAM, canh=6, muot=5)
    # mặt hổ phù trên đầu gối, quay ra góc
    q = math.atan2(sx, sz)
    R = quay(ry=q)
    o = np.array((sx * 1.105, .53, sz * .755))
    P = lambda x, y, z: tuple(o + R @ (np.array((x, y, z)) * (.8, .8, .8)))
    L.cau(P(0, 0, -.025), (.056, .05, .034), CHAM, goc=R, seg=14)
    for t in (-1, 1):
        L.ong([P(t * .01, .022, .03), P(t * .045, .048, .032), P(t * .085, .03, .004)], [.012, .016, .004], BAC_CHAM, canh=6, muot=4)    # mày
        L.cau(P(t * .033, .016, .028), .0135, BAC_CHAM, seg=10)                                                                   # mắt
        L.cau(P(t * .033, .016, .04), .0055, MUN, seg=6)
        L.ong([P(t * .04, -.036, .025), P(t * .036, -.066, .03), P(t * .022, -.07, .038)], [.007, .005, .002], NGA, canh=5, muot=3)   # nanh
        for k, cao in enumerate((.085, .05, .01)):
            L.ong([P(t * .06, cao * .6, -.01), P(t * .1, cao, -.005), P(t * .095, cao + .05, -.012)], [.016, .01, .002], CHAM, canh=5, muot=4, det=.5)
        L.ong([P(t * .012, -.04, .03), P(t * .05, -.046, .02), P(t * .085, -.025, .0)], [.01, .009, .003], CHAM, canh=5, muot=4)       # môi trên
    L.cau(P(0, -.012, .036), (.02, .015, .014), BAC_CHAM, goc=R, seg=10)                                                           # mũi
    for k, x in enumerate((-.04, -.018, 0, .018, .04)):
        L.ong([P(x * .8, -.07, .0), P(x * 1.1, -.105 + abs(x) * .6, .002), P(x * 1.35, -.135 + abs(x), -.012)], [.014, .011, .002], CHAM if k % 2 else BAC_CHAM, canh=5, muot=4, det=.5)


def huong_an(L):
    # khung gỗ đỡ và bốn bánh xe
    go = (116, 94, 72, 0)
    for s in (-1, 1):
        L.hop((0, .035, s * .64), (2.42, .07, .11), go, .012)
        L.hop((s * .74, .03, 0), (.09, .055, 1.24), go, .01)
    for sx in (-1, 1):
        for sz in (-1, 1):
            x, z = sx * .85, sz * .64
            L.xoay([(0, -.04), (.078, -.04), (.086, -.028), (.086, .028), (.078, .04), (0, .04)], (x, .156, z), (96, 78, 62, 0), seg=24, goc=quay(rz=PI / 2))
            L.ong([(x - sx * .06, .156, z), (x + sx * .19, .2, z)], [.02, .02], DONG_DEN, canh=8, muot=2)
            chan_quy(L, sx, sz)
    # ruột bệ sẫm sau diềm dạ cá; tấm chạm thủng là tranh dán ở cảnh, đây đắp các gờ nổi thật
    L.hop((0, .555, 0), (1.9, .2, 1.22), (40, 16, 12, 0), .01)
    for s in (-1, 1):
        for truc, nua, mat_ in (('x', 1.0, .69), ('z', .65, 1.065)):
            P = (lambda a, y, t=0.0: (a, y, s * (mat_ + t))) if truc == 'x' else (lambda a, y, t=0.0: (s * (mat_ + t), y, a))
            y_mep = lambda u: .66 - .46 * float(mep_da_ca(abs(u)))
            ds = [P(u * nua, y_mep(u) + .022, .05 * max(0, (y_mep(u) + .022 - .2) / .46) ** 2 + .012) for u in np.linspace(-1, 1, 25)]
            L.ong(ds, [.017] * len(ds), THEM_, canh=7, muot=3)
            for t in (-1, 1):
                L.ong([P(t * nua * u, y, .04) for u, y in ((.99, .63), (.8, .57), (.62, .625), (.45, .575), (.28, .63), (.12, .595))], [.019, .014, .019, .013, .014, .006], CHAM, canh=7, muot=5)
                L.ong([P(t * nua * u, y, .052) for u, y in ((.97, .62), (.8, .562), (.62, .615), (.45, .567), (.28, .622), (.14, .592))], [.004, .004, .004, .004, .004, .002], BAC_CHAM, canh=5, muot=5)
            # đầu rồng nhìn thẳng ở giữa
            L.cau(P(0, .52, .045), (.075, .065, .05) if truc == 'x' else (.05, .065, .075), CHAM, seg=14)
            for t in (-1, 1):
                L.cau(P(t * .032, .54, .09), .014, BAC_CHAM, seg=10)
                L.cau(P(t * .032, .54, .104), .0055, MUN, seg=6)
                L.ong([P(t * .012, .562, .09), P(t * .052, .585, .09), P(t * .1, .568, .06)], [.012, .017, .004], BAC_CHAM, canh=6, muot=4)
                L.ong([P(t * .03, .58, .07), P(t * .075, .64, .065), P(t * .06, .675, .05)], [.012, .008, .002], CHAM, canh=5, muot=4)
                L.ong([P(t * .06, .52, .07), P(t * .13, .525, .065), P(t * .17, .475, .055), P(t * .15, .45, .05)], [.015, .012, .007, .002], CHAM, canh=5, muot=5, det=.5)
                L.ong([P(t * .025, .49, .095), P(t * .07, .478, .075), P(t * .11, .5, .055)], [.01, .009, .003], BAC_CHAM, canh=5, muot=4)
            L.cau(P(0, .508, .098), (.022, .018, .018), BAC_CHAM, seg=10)
            L.cau(P(0, .455, .075), .03, BAC_CHAM, seg=14)
    for s in (-1, 1):
        L.ong([(-1.02, .645, s * .755), (-.6, .625, s * .77), (0, .62, s * .775), (.6, .625, s * .77), (1.02, .645, s * .755)], [.02, .016, .018, .016, .02], THEM_, canh=7, muot=6)
    # đai sen dưới
    L.hop((0, .656, 0), (2.28, .022, 1.57), THEM_, .007)
    bon_mat(L, .667, .07, 1.125, .775, np.flipud(nep_sen(1280, 44, 34)), np.flipud(nep_sen(880, 44, 23)), .016, 170, 9, doc=-.05)
    L.hop((0, .705, 0), (2.14, .07, 1.44), SON_DAM, .006)
    L.hop((0, .744, 0), (2.16, .016, 1.47), THEM_, .005)
    # cổ bệ: các khối mây đặt cách nhau, giữa là khe tối
    L.hop((0, .798, 0), (1.84, .095, 1.16), (34, 16, 12, 0), 0)
    khoi = o_may(128, 44)
    for s in (-1, 1):
        for x in np.linspace(-.82, .82, 5):
            L.hop((x, .798, s * .665), (.3, .09, .075), THEN, .022)
            L.cham((x - s * .14, .758, s * .703), (s * .28, 0, 0), (0, .08, 0), khoi, .018, CHAM, CHAM, BAC_CHAM, nu=30, nv=10)
        for z in (-.44, 0, .44):
            L.hop((s * .98, .798, z), (.075, .09, .3), THEN, .022)
            L.cham((s * 1.018, .758, z + s * .14), (0, 0, -s * .28), (0, .08, 0), khoi, .018, CHAM, CHAM, BAC_CHAM, nu=30, nv=10)
    L.hop((0, .86, 0), (2.12, .03, 1.45), THEM_, .008)
    L.hop((0, .878, 0), (2.07, .008, 1.40), THEN_BAC, 0)
    # hàng lan can: trụ, con tiện và ô hoa trên nền son
    L.hop((0, .95, 0), (1.94, .14, 1.26), SON_CHAM, 0)
    o = o_hoa(96, 96)
    for s in (-1, 1):
        for truc, n, nua, mat_ in (('x', 11, .99, .665), ('z', 7, .65, 1.005)):
            diem = (lambda a, y, them_=0.0: (a, y, s * (mat_ + them_))) if truc == 'x' else (lambda a, y, them_=0.0: (s * (mat_ + them_), y, a))
            cot = np.linspace(-nua, nua, n + 1)
            for a in cot:
                L.hop(diem(a, .95), (.032, .145, .032), THEN, .008)
            for i in range(n):
                a, b = cot[i] + .018, cot[i + 1] - .018
                giua, rong = (a + b) / 2, b - a
                if i % 2 == 0 or i in (n - 1,):
                    if truc == 'x':
                        goc_, U = (giua - s * rong / 2, .892, s * .638), (s * rong, 0, 0)
                    else:
                        goc_, U = (s * .978, .892, giua + s * rong / 2), (0, 0, -s * rong)
                    L.cham(goc_, U, (0, .115, 0), o, .018, SON_CHAM, CHAM, BAC_CHAM, nu=20, nv=16)
                else:
                    for k in (.28, .72):
                        L.ong([diem(a + rong * k, y, -.012) for y in (.885, .93, .955, .98, 1.015)], [.011, .008, .018, .008, .011], THEN, canh=8, muot=2)
                L.hop(diem(giua, 1.008, -.008), (rong, .016, .012) if truc == 'x' else (.012, .016, rong), THEM_, 0)
    L.hop((0, 1.032, 0), (2.12, .026, 1.45), THEM_, .008)
    # đai sen nhỏ rồi các lớp gờ chỉ đua ra dần
    bon_mat(L, 1.046, .062, 1.06, .725, nep_sen(1280, 40, 38), nep_sen(880, 40, 26), .012, 170, 8, doc=.028)
    L.hop((0, 1.077, 0), (2.1, .062, 1.43), SON_DAM, 0)
    for y, cao, x, z, mau in ((1.119, .02, 2.17, 1.49, THEM_), (1.142, .024, 2.11, 1.43, SON_DAM), (1.171, .034, 2.23, 1.55, THEM_), (1.197, .018, 2.18, 1.50, SON_CHAM), (1.214, .012, 2.215, 1.535, THEN_BAC)):
        L.hop((0, y, 0), (x, cao, z), mau, .008)
    # đai sen lớn
    L.hop((0, 1.296, 0), (2.17, .152, 1.47), SON_DAM, 0)
    bon_mat(L, 1.221, .15, 1.102, .752, nep_sen(1360, 96, 17), nep_sen(960, 96, 12), .026, 190, 18, doc=.03)
    L.hop((0, 1.379, 0), (2.29, .018, 1.58), THEM_, .006)
    # mặt án và thành miệng đỏ nâu loe nhẹ, góc vểnh
    L.hop((0, MAT - .012, 0), (2.24, .024, 1.53), SON_DAM, .004)
    hx = lambda v: 1.14 + .012 * v * v
    hz = lambda v: .785 + .022 * v * v
    for s in (-1, 1):
        L.tam(lambda u, v, s=s: (s * (2 * u - 1) * hx(v), 1.388 + .128 * v, s * hz(v)), 12, 6, (100, 30, 24, 1), day=.022, ra=(0, 0, s))
        L.tam(lambda u, v, s=s: (s * hx(v), 1.388 + .128 * v, -s * (2 * u - 1) * hz(v)), 10, 6, (100, 30, 24, 1), day=.022, ra=(s, 0, 0))
        L.ong([(-hx(1), 1.516, s * hz(1)), (0, 1.516, s * hz(1)), (hx(1), 1.516, s * hz(1))], [.015, .015, .015], THEM_, canh=8, muot=3)
        L.ong([(s * hx(1), 1.516, -hz(1)), (s * hx(1), 1.516, 0), (s * hx(1), 1.516, hz(1))], [.015, .015, .015], THEM_, canh=8, muot=3)
    for sx in (-1, 1):
        for sz in (-1, 1):
            L.ong([(sx * 1.15, 1.40, sz * .805), (sx * 1.17, 1.50, sz * .815), (sx * 1.20, 1.55, sz * .825), (sx * 1.19, 1.582, sz * .815), (sx * 1.168, 1.566, sz * .808)],
                  [.024, .022, .018, .012, .006], THEM_, canh=8, muot=5)


# ---------- ngai phủ áo mũ ----------
def _ao_r(a, y):
    """Bán kính tà áo theo góc và độ cao, có nếp rủ."""
    r = np.interp(y, [.03, .2, .38, .52, .6, .66], [.37, .32, .275, .22, .17, .126])
    s = np.clip((.66 - y) / .3, 0, 1)
    return r * (1 + (.075 * math.sin(a * 13 + 2.2 * math.sin(y * 7)) + .03 * math.sin(a * 29 + 1)) * s)


def _ao(a, y, k=1.0):
    r = _ao_r(a, y) * k
    return (r * math.sin(a), y, .74 * r * math.cos(a))


def _ho(y):
    """Nửa góc vạt áo mở phía trước."""
    return .40 * max(0.0, (.47 - y) / .43) ** .8


def ngai_ao(L):
    L.hop((0, .045, -.02), (.6, .09, .4), THEN, .016)
    L.hop((0, .095, -.02), (.54, .016, .36), VANG_DAM, .004)
    # áo trong xanh, bốn dải vàng, hai vạt áo đỏ
    L.tam(lambda u, v: _ao((u - .5) * 1.2, .5 - .45 * v, .87), 14, 10, LAM_LUA, day=.006)
    for i, a0 in enumerate((-.125, -.042, .042, .125)):
        day_ = .035 + .02 * (i % 2)
        L.tam(lambda u, v, a0=a0, day_=day_: _ao(a0 + (u - .5) * .06 * (1 + .5 * v), .5 - (.5 - day_) * v, .915 + .012 * math.sin(v * 9)), 3, 12, VANG_LUA, day=.005)
    for s in (-1, 1):
        L.tam(lambda u, v, s=s: _ao(s * (_ho(.66 - .63 * v) + (PI - _ho(.66 - .63 * v)) * u), .66 - .63 * v), 44, 20, DO, day=.008, ra=(0, 0, 1))
        vien = [_ao(s * (_ho(y) + .012), y, 1.012) for y in np.linspace(.46, .035, 12)]
        L.ong(vien, [.007] * len(vien), VANG_LUA, canh=5, muot=2)
        # mảng lót vàng lật ra ở mép vạt, bên phải người xem rộng hơn
        rong = .34 if s > 0 else .2
        L.tam(lambda u, v, s=s, rong=rong: _ao(s * (_ho(.5 - .45 * v) + .01 + u * rong * math.sin(PI * min(1, v * .9 + .05)) * (.4 + .6 * v)), .5 - .45 * v, 1.035 - .012 * u),
              7, 12, VANG_LUA, day=.004)
    # viền thắt ngang vai áo
    that = [_ao(a, .66, 1.03) for a in np.linspace(-PI, PI, 25)]
    L.ong(that, [.008] * len(that), VANG_LUA, canh=5, muot=2)
    L.ong([(-.06, .658, .1), (0, .605, .138), (.055, .66, .1)], [.007, .009, .007], VANG_LUA, canh=5, muot=4)
    L.ong([(0, .61, .14), (-.012, .545, .156)], [.008, .004], VANG_LUA, canh=5, muot=2)

    # khăn vàng phủ mũ và bài vị: tiết diện gần vuông, loe lên đỉnh, bốn góc nhọn
    def khan(a, v, k=1.0):
        y = .655 + .425 * v
        hw = float(np.interp(y, [.655, .74, .84, .96, 1.08], [.122, .124, .14, .158, .168])) * k
        c, s_ = math.cos(a), math.sin(a)
        goc_ = 1 + .05 * abs(math.sin(2 * a)) * max(0, v - .75) * 4
        nep = 1 + .03 * math.sin(a * 11 + 1.5 * math.sin(y * 6)) * (1 - v) + .012 * math.sin(a * 23) * (1 - v)
        x = hw * goc_ * nep * math.copysign(abs(c) ** .42, c)
        z = .68 * hw * goc_ * nep * math.copysign(abs(s_) ** .5, s_)
        return (x, y, z)

    L.tam(lambda u, v: khan(u * 2 * PI, v), 56, 12, VANG_LUA, day=.006, ra=(0, 0, 1))
    L.tam(lambda u, v: (khan(u * 2 * PI, 1, v)[0], 1.08 - .022 * (1 - v * v), khan(u * 2 * PI, 1, v)[2]), 32, 5, VANG_LUA, day=.005, ra=(0, 1, 0))
    # hai tay ngai đầu rồng
    for s in (-1, 1):
        dau_tay_ngai(L, s)


def dau_tay_ngai(L, s):
    """Đầu tay ngai chạm đầu rồng ngẩng lên, há miệng, bờm lửa."""
    go, go_sang = (54, 32, 22, 1), (150, 106, 46, 1)
    P = lambda x, y, z: (s * x, y, z)
    L.ong([P(.2, .2, .02), P(.235, .38, .09), P(.268, .52, .14), P(.28, .6, .15)], [.024, .03, .036, .04], go, canh=10, muot=5)
    L.cau(P(.282, .615, .155), (.042, .048, .046), go, seg=16)
    L.ong([P(.283, .625, .17), P(.292, .672, .192), P(.298, .715, .198)], [.036, .027, .017], go, canh=10, muot=4)        # mõm trên
    L.ong([P(.28, .592, .19), P(.288, .622, .222), P(.296, .66, .235)], [.022, .015, .008], go, canh=8, muot=4)            # hàm dưới
    L.ong([P(.285, .62, .196), P(.292, .66, .214)], [.014, .008], (150, 34, 24, 1), canh=6, muot=3)                         # miệng son
    L.cau(P(.298, .72, .206), .014, go_sang, seg=10)                                                                       # mũi
    for d in (-.026, .03):
        L.cau(P(.284 + d, .655, .19), .0125, go_sang, seg=10)                                                              # mắt
        L.ong([P(.276 + d, .668, .178), P(.28 + d * 1.6, .682, .168), P(.272 + d * 2, .7, .15)], [.009, .007, .002], go_sang, canh=5, muot=4)
        L.ong([P(.27 + d * .7, .65, .14), P(.262 + d, .7, .104), P(.268 + d * 1.5, .745, .095)], [.012, .008, .002], go, canh=6, muot=5)  # sừng
    for k in range(6):
        y = .655 - k * .035
        x = .282 + (.026 if k % 2 else -.022)
        L.ong([P(x, y, .13), P(x + (x - .282) * 1.2, y - .005, .085), P(x + (x - .282) * 1.5, y + .045, .055)], [.014, .009, .002], go_sang if k % 2 else go, canh=5, muot=4, det=.45)
    for k in range(4):
        L.cau(P(.29 + .002 * k, .636 + .02 * k, .222 - .004 * k), .0048, NGA, seg=6)


# ---------- giá kiếm, bát hương, đỉnh, biển ----------
def gia_kiem(L):
    go, bac = (44, 28, 22, 1), (118, 108, 92, 1)
    for s in (-1, 1):
        L.hop((s * .6, .015, 0), (.09, .03, .2), go, .008)
        L.ong([(s * .6, .02, 0), (s * .6, .2, 0), (s * .61, .4, 0)], [.03, .022, .018], go, canh=8)
        L.cau((s * .61, .42, 0), .028, bac, seg=10)
    for i, y in enumerate((.075, .16, .245, .33)):
        z = .03 - .008 * i
        dai = .76 - .03 * (i % 2)
        L.ong([(-dai, y + .004, z), (-.3, y, z + .004), (.3, y, z + .004), (dai, y + .006, z)], [.013, .021, .021, .018], MUN, canh=10, muot=5)
        for x in (-.47, -.14, .2, .5):
            L.xoay([(0, -.035), (.022, -.035), (.026, -.02), (.023, 0), (.026, .02), (.022, .035), (0, .035)], (x, y, z + .004), bac, seg=12, goc=quay(rz=PI / 2))
        L.ong([(dai - .01, y + .006, z), (dai + .09, y + .012, z)], [.016, .014], bac, canh=8, muot=2)
        L.cau((dai + .105, y + .013, z), .019, (168, 128, 54, 4), seg=8)
        L.cau((-dai - .012, y + .004, z), .016, (168, 128, 54, 4), seg=8)


def lu_huong_lon(L):
    """Bát hương đồng lớn chạm rồng, đầy tro."""
    def rong(a, y):
        t = np.sin(a * 5 + 2.4 * np.sin(y * 34 + a * 2)) * np.sin(y * 52 + 1.6 * np.sin(a * 7))
        dai = (np.abs(y - .095) < .008) | (np.abs(y - .285) < .01)
        c = np.where((t > .22)[:, None], np.array((206, 162, 74)), np.array((132, 100, 50)))
        return np.where(dai[:, None], np.array((222, 182, 92)), c).astype(float)

    vien = [(0, 0), (.15, 0), (.17, .02), (.135, .045), (.168, .062), (.19, .085)]
    vien += [(.19 + .006 * math.sin(k / 16 * PI), .085 + .2 * k / 16) for k in range(1, 17)]
    vien += [(.208, .3), (.21, .325), (.192, .33), (.18, .31), (0, .3)]
    L.xoay(vien, (0, 0, 0), (168, 128, 60, 4), seg=48, mau_ham=rong)
    for y in (.082, .288):
        L.vong((0, y, 0), .19, .19, .008, VANG_DAM, n=L.so(40, 18), canh=5)
    L.cau((0, .305, 0), (.176, .04, .176), TAN, seg=20)
    for x, z in ((-.05, .02), (.06, -.03), (.02, .06)):
        L.ong([(x, .32, z), (x * 1.15, .52, z)], [.0035, .0035], (170, 120, 70, 0), canh=4, muot=2)
        L.cau((x * 1.15, .525, z), .006, (255, 150, 60, 3), seg=6)


def dinh_nghe(L):
    """Đỉnh đồng ba chân, quai mây, nắp có con nghê ngồi."""
    d, d2 = (124, 98, 60, 4), (154, 122, 70, 4)
    for q in (PI / 2, PI * 7 / 6, PI * 11 / 6):
        c, s_ = math.cos(q), math.sin(q)
        L.ong([(c * .075, .09, s_ * .075), (c * .115, .055, s_ * .115), (c * .095, .006, s_ * .095)], [.03, .022, .015], d, canh=8)
    L.xoay([(0, .058), (.075, .062), (.118, .1), (.124, .15), (.105, .19), (.088, .21), (.103, .23), (.095, .238), (0, .238)], (0, 0, 0), d, seg=28)
    L.vong((0, .15, 0), .126, .126, .007, d2, n=L.so(32, 16), canh=5)
    for s in (-1, 1):
        L.ong([(s * .1, .14, 0), (s * .165, .17, 0), (s * .17, .24, 0), (s * .14, .285, 0), (s * .12, .27, 0), (s * .135, .25, 0)], [.018, .015, .012, .012, .009, .006], d2, canh=6)
    L.xoay([(0, .238), (.09, .24), (.078, .262), (.045, .282), (0, .288)], (0, 0, 0), d, seg=24)
    L.cau((0, .318, -.008), (.036, .03, .048), d2, seg=12)
    L.cau((0, .355, .032), (.028, .027, .027), d2, seg=12)
    L.cau((0, .346, .056), (.018, .012, .012), d2, seg=8)
    for s in (-1, 1):
        L.cau((s * .02, .38, .028), (.008, .014, .006), d, seg=6)
        L.cau((s * .011, .36, .056), .005, (30, 20, 14, 1), seg=6)
        L.ong([(s * .022, .31, .024), (s * .026, .285, .045)], [.011, .009], d2, canh=6, muot=2)
    L.ong([(0, .32, -.05), (0, .36, -.075), (0, .39, -.06)], [.012, .012, .004], d, canh=6)


def bien_ha(L):
    """Biển đề trên hương án (chữ vẽ ở cảnh)."""
    L.hop((0, .012, 0), (.5, .024, .08), SON_DAM, .005)
    L.hop((0, .135, 0), (.58, .225, .028), (232, 124, 24, 1), .006)
    L.hop((0, .135, .0155), (.545, .19, .004), (184, 16, 20, 1), 0)


# ---------- cửa võng ----------
def cua_vong(L):
    """Khung gỗ son và gờ vòm thếp vàng nổi; tấm chạm thủng rồng hoa là tranh dán ở cảnh."""
    X = lambda u: u * 1.36
    Y = lambda u: 1.45 + 1.6 * (1 - float(mep_vong(abs(u))))
    ds = [(X(u), Y(u), .028) for u in np.linspace(-.8, .8, 41)]
    L.ong(ds, [.024] * len(ds), VANG, canh=8, muot=3)
    L.ong([(x, y + .055, .022) for x, y, _ in ds], [.01] * len(ds), VANG_DAM, canh=6, muot=3)
    for s in (-1, 1):
        L.ong([(s * X(.8), Y(.8), .028), (s * X(.805), 2.0, .028), (s * X(.8), 1.46, .028)], [.022, .019, .022], VANG, canh=8, muot=4)
        L.hop((s * 1.41, 1.56, -.01), (.1, 3.12, .1), SON_DAM, .016)
        L.hop((s * 1.365, 2.25, .035), (.016, 1.6, .016), VANG, .003)
        L.xoay([(0, 0), (.09, 0), (.095, .03), (.07, .06), (.085, .1), (.062, .13), (0, .13)], (s * 1.41, 0, -.01), THEN, seg=20)
    L.hop((0, 3.1, -.01), (2.92, .11, .11), SON_DAM, .016)
    L.hop((0, 3.052, .045), (2.74, .016, .016), VANG, .003)


# ---------- tranh chạm: bản vẽ độ cao nướng bóng sẵn, chỗ thủng để trong suốt ----------
def mep_vong(t):
    """Mép dưới cửa võng (phần chiều cao tính từ trên), t = 0 giữa tới 1 mép ngoài: vòm nhiều nhịp."""
    t = np.asarray(t, float)
    return np.where(t < .8, .34 + .2 * (t / .8) ** 3 - .045 * np.abs(np.sin(t * PI * 4.2)), 1.0)


def hm_cua_vong(w, h, hat=5):
    """Cửa võng: hai rồng lớn chầu mặt nguyệt giữa hoa cúc và lá, hai dải hoa lá rủ xuống."""
    v = Ve(w, h, 0)
    rnd = np.random.RandomState(hat)
    m = w / 2
    b = h * .07
    for j in range(int(h / (b * .82)) + 1):
        for i in range(int(w / b) + 2):
            x, y = (i + .5 * (j % 2)) * b + rnd.uniform(-.2, .2) * b, (j + .5) * b * .82 + rnd.uniform(-.2, .2) * b
            if rnd.rand() < .24:
                v.hoa(x, y, b * .55, 9, 170)
            else:
                q = rnd.uniform(-PI, PI)
                v.la(x, y, q, b * .85, 150)
                v.xoan(x - math.cos(q) * b * .2, y - math.sin(q) * b * .2, b * .34, 1 if rnd.rand() > .5 else -1, q, 140, .2, 1.3)
    a = np.array(v.im)
    t = np.abs(np.arange(w) - m) / m
    a[np.arange(h)[:, None] > (mep_vong(t) * h)[None, :]] = 0
    v.im = Image.fromarray(a)
    v.d = ImageDraw.Draw(v.im)
    for s in (-1, 1):
        X = lambda u: m + s * u * m
        rong(v, [(X(.25), h * .17), (X(.34), h * .08), (X(.43), h * .23), (X(.55), h * .1), (X(.67), h * .24), (X(.79), h * .09), (X(.92), h * .19), (X(.9), h * .33)],
             h * .044, h * .068)
        rong(v, [(X(.88), h * .44), (X(.94), h * .52), (X(.9), h * .6)], h * .026, h * .058, chan_o=())
        v.net([(X(.9), h * .5), (X(.94), h * .62), (X(.88), h * .74), (X(.93), h * .86), (X(.9), h * .99)], h * .016, h * .012, 200)
        for i in range(6):
            y = h * (.54 + i * .085)
            v.hoa(X(.9 + .045 * (-1) ** i), y, h * .038, 8, 240)
    v.tron(m, h * .13, h * .06, 255)
    for i in range(13):
        q = -PI / 2 + (i - 6) * .34
        v.lua(m + math.cos(q) * h * .07, h * .13 + math.sin(q) * h * .07, q, h * .13, 220, .24)
    v.d.rectangle((0, 0, w, h * .018), fill=215)
    for s in (-1, 1):
        v.d.rectangle((m + s * m * .995 - h * .012, 0, m + s * m * .995 + h * .012, h), fill=215)
    return v.mang()


def tranh(hm, nen, noi, sang, thung, ten, bong=7.0, chat=82):
    """Nướng ánh sáng từ trên trái vào bản vẽ độ cao rồi ghi art/den-thanh/<ten>.webp (RGBA)."""
    g = ndimage.gaussian_filter(hm, 1.2)
    gy, gx = np.gradient(g)
    n = np.dstack([-gx * bong, gy * bong, np.ones_like(g)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    L_ = np.array((-.42, .66, .62)); L_ /= np.linalg.norm(L_)
    H_ = L_ + (0, 0, 1); H_ /= np.linalg.norm(H_)
    khuat = np.clip(ndimage.gaussian_filter(hm, 7) - hm, 0, 1)
    t = np.clip((hm - .14) / .45, 0, 1)[..., None]
    c = np.array(nen, float) + (np.array(noi, float) - nen) * t
    c += (np.array(sang, float) - c) * np.clip((hm - .68) / .2, 0, 1)[..., None]
    c *= (.5 + .75 * np.clip(n @ L_, 0, 1))[..., None] * (1 - np.clip(khuat * 1.5, 0, .7))[..., None]
    c += (np.clip(n @ H_, 0, 1) ** 30 * 34)[..., None] * t * (np.array(sang, float) / 255)
    al = np.clip((hm - thung) / .04 + .5, 0, 1)
    rgb = np.where(al[..., None] > .02, np.clip(c, 0, 255), np.array(nen, float))
    ra = os.path.join(T.GOC, 'art', 'den-thanh', ten + '.webp')
    Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA').save(ra, 'WEBP', quality=chat, method=6)
    print(ten, os.path.getsize(ra) // 1024, 'KB', flush=True)


def tranh_ra():
    tranh(da_ca(1536, 350, 11), (52, 18, 14), (58, 46, 40), (112, 96, 82), .16, 'cham-da-ca', bong=6.0)
    tranh(da_ca(1024, 350, 17), (52, 18, 14), (58, 46, 40), (112, 96, 82), .16, 'cham-da-ca-hong', bong=6.0)
    tranh(hm_cua_vong(1360, 800), (88, 50, 8), (184, 124, 24), (244, 198, 80), .16, 'cua-vong', bong=8.0, chat=78)


def mon():
    tranh_ra()
    return {
        'huong_an': Khoi(huong_an), 'ngai_ao': Khoi(ngai_ao), 'gia_kiem': Khoi(gia_kiem), 'lu_huong_lon': Khoi(lu_huong_lon),
        'dinh_nghe': Khoi(dinh_nghe), 'bien_ha': Khoi(bien_ha), 'cua_vong': Khoi(cua_vong),
    }
