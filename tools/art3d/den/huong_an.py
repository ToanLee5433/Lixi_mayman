# Toà Phụ Quốc: hương án bảo vật (227 x 156 x 153 cm, thế kỷ 17), ngai phủ áo mũ, giá kiếm, bát hương lớn,
# đỉnh nghê, biển đề và cửa võng chạm lộng. Chép theo ảnh VTC News 2024 và báo Đại Đoàn Kết 09/2025 (chỉ đối chiếu).
# Gốc mỗi món ở giữa đáy, mặt trước nhìn +z. Mặt hương án (chỗ đặt đồ) cao MAT = 1,45.
import math, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
from nen import *
import hoa_van
from tuong_cd import noi
from hoa_van import Ve, may_nen
from rong import rong

MAT = 1.45
SON_CHAM = (86, 28, 22, 1)         # nền son đỏ nâu dưới lớp chạm
THEM_ = (60, 44, 38, 1)            # gờ chỉ sơn đã xỉn
CHAM = (66, 54, 48, 1)             # mảng chạm sơn then ngả xám
BAC_CHAM = (138, 122, 106, 1)      # gờ chạm mòn bắt sáng
DO = (210, 10, 68, 7)              # áo ngoài đỏ điều như ảnh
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
    go = (92, 72, 54, 0)
    for s in (-1, 1):
        L.hop((0, .035, s * .64), (2.34, .07, .11), go, .012)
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
        for truc, n, nua, mat_ in (('x', 15, .99, .665), ('z', 11, .65, 1.005)):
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
    venh = lambda t, v: 1.388 + .118 * v + .030 * v * t ** 6            # thành miệng loe, bốn góc chỉ hếch nhẹ (ảnh N1: không có cuộn)
    mep = np.linspace(-1, 1, 11)
    for s in (-1, 1):
        L.tam(lambda u, v, s=s: (s * (2 * u - 1) * hx(v), venh(abs(2 * u - 1), v), s * hz(v)), 12, 6, (100, 30, 24, 1), day=.022, ra=(0, 0, s))
        L.tam(lambda u, v, s=s: (s * hx(v), venh(abs(2 * u - 1), v), -s * (2 * u - 1) * hz(v)), 10, 6, (100, 30, 24, 1), day=.022, ra=(s, 0, 0))
        L.ong([(t * hx(1), venh(abs(t), 1), s * hz(1)) for t in mep], [.015] * 11, THEM_, canh=8, muot=2)
        L.ong([(s * hx(1), venh(abs(t), 1), t * hz(1)) for t in mep], [.015] * 11, THEM_, canh=8, muot=2)


# ---------- ngai phủ áo mũ ----------
SON_NGAI, VANG_NGAI = (62, 30, 20, 1), (168, 122, 40, 4)


def _gon(a, y):
    """Sóng nếp rủ dọc của tà áo: sống tròn, khe hẹp sâu."""
    return 2 * abs(math.cos((a * 8.5 + 1.6 * math.sin(y * 7)) / 2)) ** .6 - 1


def _to_bong(L, nu, nv, he):
    """Nướng bóng nếp vào màu hai mặt tấm vải vừa dựng: he(u, v) nhân vào màu."""
    if not L.gan:
        nu, nv = max(4, nu // 2), max(3, nv // 2)
    k = np.array([he(a, b) for b in np.linspace(0, 1, nv) for a in np.linspace(0, 1, nu)], float)
    for C in L.C[-2:]:
        C[:, :3] = np.clip(C[:, :3] * k[:, None], 0, 255).astype(C.dtype)


def _ao_r(a, y):
    """Bán kính tà áo theo góc và độ cao, nếp rủ sâu."""
    r = np.interp(y, [.16, .24, .38, .52, .6, .66], [.275, .255, .215, .185, .158, .126])
    s = np.clip((.66 - y) / .28, 0, 1)
    ra_mo = float(np.clip((abs(a) - _ho(y) - .5) / .4, 0, 1))         # sát vạt mở thì nếp lặng, lớp trong ngoài khỏi xuyên nhau
    return r * (1 + (.19 * _gon(a, y) + .03 * math.sin(a * 23 + 1)) * min(1.0, s * 1.6) * (.12 + .88 * ra_mo))


def _ao(a, y, k=1.0):
    r = _ao_r(a, y) * k
    return (r * math.sin(a), y, .72 * r * math.cos(a))


def _ho(y):
    """Nửa góc vạt áo mở phía trước."""
    return .62 * max(0.0, (.56 - y) / .40) ** .9


def ngai_ao(L):
    # bệ ngai hai cấp, mặt trước chạm vàng
    L.hop((0, .03, -.02), (.72, .06, .46), SON_NGAI, .012)
    L.hop((0, .095, -.02), (.62, .07, .38), SON_NGAI, .01)
    L.hop((0, .152, -.02), (.7, .045, .44), SON_NGAI, .012)
    for y in (.062, .176):
        L.hop((0, y, .198 if y > .1 else .212), (.68, .01, .012), VANG_NGAI, .003)
    for s in (-1, 1):
        L.ong([(s * .02, .095, .175), (s * .09, .125, .182), (s * .17, .075, .182), (s * .25, .115, .182), (s * .29, .095, .175)], [.014, .012, .012, .01, .006], VANG_NGAI, canh=6, muot=5)
    L.cau((0, .097, .178), .026, VANG_NGAI, seg=12)
    # lưng ngai thấp, khuất sau áo như ảnh
    for sx in (-1, 1):
        L.ong([(sx * .22, .17, -.2), (sx * .22, .6, -.2)], [.026, .022], SON_NGAI, canh=10, muot=2)
    L.hop((0, .4, -.205), (.42, .42, .02), SON_NGAI, .006)
    # vòng tay ngai ôm từ lưng ra trước, đầu tay là đầu rồng, dưới có con tiện
    for s in (-1, 1):
        ds = [(s * .22, .58, -.2), (s * .34, .52, -.09), (s * .355, .47, .05), (s * .35, .49, .15), (s * .355, .55, .2)]
        L.ong(ds, [.026, .03, .028, .03, .032], SON_NGAI, canh=10, muot=6)
        L.ong([(x, y + .027, z) for x, y, z in ds], [.007] * 5, VANG_NGAI, canh=5, muot=6)
        for x, z, y1 in ((.34, -.07, .51), (.352, .04, .45), (.345, .14, .46)):
            L.ong([(s * x, .17, z), (s * x, .23, z), (s * x, (y1 + .17) / 2, z), (s * x, y1 - .06, z), (s * x, y1, z)], [.02, .013, .025, .013, .018], SON_NGAI, canh=8, muot=2)
            L.cau((s * x, (y1 + .17) / 2, z), (.028, .014, .028), VANG_NGAI, seg=10)
        # vạt áo vắt qua tay ngai rồi rủ ra ngoài, lót vàng lộ ở mép
        for z0, rong, dai, mau, lech in ((-.01, .25, .34, DO, 0.0), (.1, .09, .27, VANG_LUA, .01)):
            def vat(u, v, s=s, z0=z0, rong=rong, dai=dai, lech=lech):
                if v < .45:                                    # phần vắt từ thân áo ra tay ngai
                    t = v / .45
                    x = .17 + (.385 - .17) * t
                    y = .6 + (.525 - .6) * t + .03 * math.sin(t * PI)
                    z = z0 + (u - .5) * rong * (.6 + .4 * t)
                else:                                          # phần rủ xuống bên ngoài, có nếp
                    t = (v - .45) / .55
                    x = .385 + .035 * t + .018 * math.sin(u * PI * 5) * t
                    y = .525 - dai * t * (1 - .22 * abs(2 * u - 1))
                    z = z0 + (u - .5) * rong * (1 + .35 * t)
                return (s * (x + lech), y + lech, z)
            L.tam(vat, 12 if rong > .1 else 4, 14, mau, day=.006, ra=(s, 1, 0))
    # áo trong xanh, bốn dải vàng, hai vạt áo đỏ
    L.tam(lambda u, v: _ao((u - .5) * 1.5, .56 - .4 * v, .80), 18, 10, LAM_LUA, day=.006)
    for i, a0 in enumerate((-.19, -.065, .065, .19)):
        day_ = .175 + .018 * (i % 2)
        L.tam(lambda u, v, a0=a0, day_=day_: _ao(a0 * (.45 + .75 * v) + (u - .5) * .07 * (1 + .6 * v), .55 - (.55 - day_) * v, .875 + .008 * math.sin(v * 9)), 4, 14, VANG_LUA, day=.005)
    for s in (-1, 1):
        goc_a = lambda u, v, s=s: s * (_ho(.66 - .5 * v) + (PI - _ho(.66 - .5 * v)) * u)
        L.tam(lambda u, v: _ao(goc_a(u, v), .66 - .5 * v), 64, 18, DO, day=.008, ra=(0, 0, 1))
        _to_bong(L, 64, 18, lambda u, v: 1 + .3 * _gon(goc_a(u, v), .66 - .5 * v) * min(1.0, v * 2.5 + .25))
        # vạt mở lật ra ngoài, lộ lót vàng
        L.tam(lambda u, v, s=s: _ao(s * (_ho(.56 - .4 * v) + .008 + u * (.08 + .34 * v) * (1.12 if s > 0 else .88)), .56 - .4 * v, 1.07 - .015 * u),
              14, 20, VANG_LUA, day=.006, ra=(0, 0, 1))
        vien = [_ao(s * (_ho(y) + .006), y, 1.08) for y in np.linspace(.555, .165, 20)]
        L.ong(vien, [.007] * len(vien), VANG_LUA, canh=5, muot=2)
    # viền thắt ngang vai áo
    that = [_ao(a, .66, 1.03) for a in np.linspace(-PI, PI, 25)]
    L.ong(that, [.008] * len(that), VANG_LUA, canh=5, muot=2)
    L.ong([(-.06, .658, .1), (0, .605, .135), (.055, .66, .1)], [.007, .009, .007], VANG_LUA, canh=5, muot=4)
    L.ong([(0, .61, .137), (-.012, .545, .153)], [.008, .004], VANG_LUA, canh=5, muot=2)

    # khăn vàng phủ mũ và bài vị: tiết diện gần vuông, loe lên đỉnh, bốn góc nhọn, có nếp gấp dọc
    def khan(a, v, k=1.0):
        y = .655 + .425 * v
        hw = float(np.interp(y, [.655, .74, .84, .96, 1.08], [.122, .118, .14, .172, .197])) * k
        c, s_ = math.cos(a), math.sin(a)
        goc_ = 1 + .16 * math.sin(2 * a) ** 4 * max(0, v - .7) * 3.3
        nep = 1 + .17 * math.sin(a * 7 + (2.6 if math.cos(a) > 0 else -2.6) * v) * (1 - v) ** .5 + .03 * math.sin(a * 19 + 4 * v) * (1 - v)
        x = hw * goc_ * nep * math.copysign(abs(c) ** .42, c)
        z = .68 * hw * goc_ * nep * math.copysign(abs(s_) ** .5, s_)
        return (x, y, z)

    L.tam(lambda u, v: khan(u * 2 * PI, v), 72, 14, VANG_LUA, day=.006, ra=(0, 0, 1))

    def bong_khan(u, v):
        a = u * 2 * PI
        y = .655 + .425 * v
        return 1 + .2 * math.sin(a * 7 + (2.6 if math.cos(a) > 0 else -2.6) * v) * (1 - v) ** .35 - .06 * (1 - v)

    _to_bong(L, 72, 14, bong_khan)
    L.tam(lambda u, v: (khan(u * 2 * PI, 1, v)[0], 1.08 - .028 * (1 - v * v), khan(u * 2 * PI, 1, v)[2]), 32, 5, VANG_LUA, day=.005, ra=(0, 1, 0))


# ---------- giá kiếm, bát hương, đỉnh, biển ----------
def gia_kiem(L):
    go, bac, bac_sang = (40, 24, 20, 1), (92, 88, 92, 1), (150, 142, 132, 1)
    for s in (-1, 1):
        L.hop((s * .62, .018, 0), (.11, .036, .24), go, .008)
        L.ong([(s * .62, .02, .01), (s * .625, .22, 0), (s * .64, .46, -.02)], [.042, .03, .024], go, canh=10)
        L.cau((s * .642, .49, -.02), .036, bac, seg=12)
        for k in range(5):
            L.ong([(s * .62, .075 + .082 * k, .02 - .006 * k), (s * .62, .07 + .082 * k, .075 - .006 * k), (s * .62, .095 + .082 * k, .09 - .006 * k)], [.018, .013, .006], go, canh=6, muot=3)
    for i in range(5):
        y, z = .095 + .082 * i, .055 - .012 * i
        dai = .84 - .035 * (i % 2)
        than = [(-dai, y + .01, z), (-.32, y, z + .006), (.32, y, z + .006), (dai, y + .014, z)]
        L.ong(than, [.022, .032, .032, .028], MUN, canh=12, muot=6)
        yy = lambda x: float(np.interp(x, [-dai, -.32, .32, dai], [y + .01, y, y, y + .014]))
        # đai chạm nổi và dây mây dọc bao
        for x in (-.6, -.26, .1, .46, .72):
            L.xoay([(0, -.045), (.032, -.045), (.04, -.028), (.034, -.008), (.039, .004), (.034, .016), (.04, .028), (.032, .045), (0, .045)], (x, yy(x), z + .006), bac, seg=14, goc=quay(rz=PI / 2))
        # chuôi và mũi bao
        s_ = 1 if i % 2 else -1
        L.ong([(s_ * (dai - .01), yy(s_ * dai), z), (s_ * (dai + .1), yy(s_ * dai) + .008, z)], [.022, .019], bac, canh=10, muot=2)
        L.cau((s_ * (dai + .125), yy(s_ * dai) + .01, z), (.028, .032, .032), (176, 134, 56, 4), seg=10)
        L.ong([(-s_ * dai, yy(-s_ * dai), z), (-s_ * (dai + .06), yy(-s_ * dai) + .02, z), (-s_ * (dai + .075), yy(-s_ * dai) + .05, z)], [.024, .014, .005], bac_sang, canh=8, muot=4)


def lu_huong_lon(L):
    """Bát hương đồng lớn chạm mây, đầy tro."""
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
    noi = (188, 146, 74, 4)                 # mây cuộn nổi thấp cùng sắc đồng
    for i in range(6):
        a0 = i * PI / 3
        P = lambda da, y: ((.1935 + .004) * math.sin(a0 + da), y, (.1935 + .004) * math.cos(a0 + da))
        for s in (-1, 1):
            vong_ = [P(s * (.16 + r_ * math.cos(t) * 5.2), .175 + r_ * math.sin(t)) for t, r_ in ((k / 14 * 2.4 * PI - PI / 2, .036 * (1 - .68 * k / 14)) for k in range(15))]
            L.ong([P(0, .12), P(s * .06, .13)] + vong_, [.0045] * (len(vong_) + 2), noi, canh=5, muot=2)
        L.ong([P(0, .12), P(0, .22), P(0, .252)], [.007, .006, .002], noi, canh=5, muot=3)
    L.cau((0, .305, 0), (.176, .04, .176), TAN, seg=20)
    for x, z in ((-.05, .02), (.06, -.03), (.02, .06)):
        L.ong([(x, .32, z), (x * 1.15, .52, z)], [.0035, .0035], (170, 120, 70, 0), canh=4, muot=2)
        L.cau((x * 1.15, .525, z), .006, (255, 150, 60, 3), seg=6)


def dinh_nghe(L):
    """Đỉnh đồng ba chân, quai mây; con nghê trên nắp là khối nặn riêng (nghe.py)."""
    d, d2 = (124, 98, 60, 4), (154, 122, 70, 4)
    for q in (PI / 2, PI * 7 / 6, PI * 11 / 6):
        c, s_ = math.cos(q), math.sin(q)
        L.ong([(c * .075, .09, s_ * .075), (c * .115, .055, s_ * .115), (c * .095, .006, s_ * .095)], [.03, .022, .015], d, canh=8)
    L.xoay([(0, .058), (.075, .062), (.118, .1), (.124, .15), (.105, .19), (.088, .21), (.103, .23), (.095, .238), (0, .238)], (0, 0, 0), d, seg=28)
    L.vong((0, .15, 0), .126, .126, .007, d2, n=L.so(32, 16), canh=5)
    for s in (-1, 1):
        L.ong([(s * .1, .14, 0), (s * .165, .17, 0), (s * .17, .24, 0), (s * .14, .285, 0), (s * .12, .27, 0), (s * .135, .25, 0)], [.018, .015, .012, .012, .009, .006], d2, canh=6)
    L.xoay([(0, .238), (.09, .24), (.078, .262), (.045, .282), (0, .288)], (0, 0, 0), d, seg=24)
    d3 = (176, 142, 84, 4)


def bien_ha(L):
    """Biển đỏ dựng nghiêng trước hương án (theo ảnh ngày thường; chữ vàng vẽ ở cảnh): tấm son và hai gạch thếp vàng giữa."""
    L.hop((0, .245, 0), (.82, .49, .026), (184, 20, 18, 1), .008)
    for s in (-1, 1):
        L.ong([(s * .035, .255, .016), (s * .235, .255, .016)], [.0055, .0055], (214, 158, 56, 4), canh=5, muot=1)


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
    for s in (-1, 1):
        L.ong([(s * 1.1, 2.79, .02), (s * 1.23, 2.86, .02), (s * 1.28, 2.72, .02), (s * 1.24, 2.56, .02)], [.075, .06, .045, .02], VANG_DAM, canh=10, muot=5)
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


def sap_da_cham():
    """Mặt chạm nông của sập đá (1 điểm = 1 mm): hai trụ bên, dải trên, năm ô giữa, hàng ô dài, dải chân."""
    w, h = 1180, 610
    v = Ve(w, h, 70)
    def dan_(mang, x, y, manh=1.0):
        a = np.array(v.im, float)
        m = np.asarray(mang, float)
        m = m if m.max() > 1.5 else m * 255
        vung = a[y:y + m.shape[0], x:x + m.shape[1]]
        vung[:] = np.maximum(vung, m[:vung.shape[0], :vung.shape[1]] * manh)
        v.im = Image.fromarray(a.astype(np.uint8))
        v.d = ImageDraw.Draw(v.im)
    def khung(x0, y0, x1, y1):
        v.d.rectangle((x0, y0, x1, y1), outline=196, width=7)
        v.d.rectangle((x0 + 11, y0 + 11, x1 - 11, y1 - 11), outline=40, width=3)
    dan_(hoa_van.day_hoa(1150, 70, 5, vien=False, nen=70), 15, 12, .82)
    khung(8, 6, w - 9, 88)
    for x0 in (10, w - 104):                                # trụ: dây hoa dọc
        dan_(np.rot90(hoa_van.day_hoa(486, 80, 9, vien=False, nen=70)), x0 + 7, 104, .8)
        khung(x0, 96, x0 + 94, 598)
    for i, (x0, x1) in enumerate(((118, 208), (220, 446), (478, 704), (736, 962), (974, 1064))):
        if i == 2:                                          # ô chính giữa: ảnh không đủ rõ hình chạm, chỉ dây hoa như mặt hông
            o = np.zeros((250, x1 - x0 - 24))
            for j in range(3):
                o[j * 82:j * 82 + 78] = hoa_van.day_hoa(x1 - x0 - 24, 78, 41 + j, vien=False, nen=70)
        elif x1 - x0 > 120:                                 # hai ô rồng hướng vào
            o = hoa_van.rong_don(x1 - x0 - 24, 250, 1 if i < 2 else -1, 3 + i * 4)
        else:
            o = hoa_van.day_hoa(250, x1 - x0 - 22, 12 + i, vien=False, nen=70)
            o = np.rot90(o)
        dan_(o, x0 + 12, 110, .86)
        khung(x0, 98, x1, 372)
    for i, (x0, x1) in enumerate(((118, 446), (460, 722), (736, 1064))):
        dan_(hoa_van.day_hoa(x1 - x0 - 22, 76, 21 + i, vien=False, nen=70), x0 + 11, 397, .8)
        khung(x0, 386, x1, 484)
    t = Ve(1044, 96, 70)
    may_nen(t, (0, 0, 1044, 96), 46, 150, 31)
    dan_(t.mang(), 68, 500, .74)
    khung(118, 496, 1064, 600)
    return v.mang()


def sap_da_hong():
    """Mặt hông sập. Không có ảnh chụp mặt này: chỉ chạy tiếp khung ô và dây hoa của mặt trước, không bịa hình rồng."""
    w, h = 560, 610
    v = Ve(w, h, 70)
    a = np.array(v.im, float)
    for mang, x, y, manh in ((hoa_van.day_hoa(530, 70, 7, vien=False, nen=70), 15, 12, .82),
                             *[(hoa_van.day_hoa(452, 78, 31 + i, vien=False, nen=70), 54, 118 + i * 82, .8) for i in range(3)],
                             (hoa_van.day_hoa(452, 76, 33, vien=False, nen=70), 54, 397, .8),
                             (hoa_van.day_hoa(452, 72, 37, vien=False, nen=70), 54, 512, .74)):
        m = np.asarray(mang, float) * 255 * manh
        vung = a[y:y + m.shape[0], x:x + m.shape[1]]
        vung[:] = np.maximum(vung, m[:vung.shape[0], :vung.shape[1]])
    v.im = Image.fromarray(a.astype(np.uint8))
    v.d = ImageDraw.Draw(v.im)
    for x0, y0, x1, y1 in ((8, 6, w - 9, 88), (40, 98, w - 41, 372), (40, 386, w - 41, 484), (40, 496, w - 41, 600)):
        v.d.rectangle((x0, y0, x1, y1), outline=196, width=7)
        v.d.rectangle((x0 + 11, y0 + 11, x1 - 11, y1 - 11), outline=40, width=3)
    return v.mang()


def tranh_ra():
    da_ = ((108, 112, 110), (136, 140, 136), (170, 172, 166))
    tranh(sap_da_cham(), *da_, -1, 'cham-sap-da', bong=4.2, chat=80)
    tranh(hoa_van.day_hoa(1344, 66, 7, nen=70), *da_, -1, 'cham-sap-mep', bong=3.6, chat=80)
    tranh(sap_da_hong(), *da_, -1, 'cham-sap-hong', bong=4.2, chat=80)
    tranh(da_ca(1536, 350, 11), (52, 18, 14), (58, 46, 40), (112, 96, 82), .16, 'cham-da-ca', bong=6.0)
    tranh(da_ca(1024, 350, 17), (52, 18, 14), (58, 46, 40), (112, 96, 82), .16, 'cham-da-ca-hong', bong=6.0)
    tranh(hm_cua_vong(1360, 800), (88, 50, 8), (184, 124, 24), (244, 198, 80), .16, 'cua-vong', bong=8.0, chat=78)


# ---------- đèn thờ cao, cột treo ván câu đối ----------
DEN_SON = (30, 22, 20, 1)
VANG_CU = (176, 128, 44, 4)


def den_tho(L):
    """Đèn thờ sơn đen chồng tầng, bầu giữa thếp vàng chạm thủng, chóp có vầng lửa (theo ảnh hai bên ngai)."""
    L.xoay([(0, 0), (.108, 0), (.112, .018), (.07, .036), (.042, .075), (.052, .105), (.028, .15), (.026, .21), (.046, .245), (.102, .262), (.108, .285), (.03, .292), (.03, .335), (.05, .365), (.03, .39), (0, .39)], (0, 0, 0), DEN_SON, seg=24)
    for r, y in ((.11, .016), (.052, .105), (.106, .276), (.05, .365)):
        L.vong((0, y, 0), r, r, .0055, VANG_CU, n=L.so(28, 14), canh=5)
    for i in range(4):
        a = i * PI / 2 + PI / 4
        L.hop((.078 * math.sin(a), .312, .078 * math.cos(a)), (.044, .036, .02), VANG_CU, .006, goc=quay(ry=a))
    # bầu thủng: lõi sẫm, ngoài là dây lá thếp vàng
    L.cau((0, .468, 0), (.078, .074, .078), (74, 44, 16, 1), seg=20)
    P = lambda a, b, k=1.0: (.09 * k * math.cos(b) * math.sin(a), .468 + .084 * k * math.sin(b), .09 * k * math.cos(b) * math.cos(a))
    for i in range(8):
        a = i * PI / 4
        L.ong([P(a, b) for b in np.linspace(-1.25, 1.25, 9)], [.0048] * 9, VANG_CU, canh=5, muot=2)
        for b in (-.6, 0, .6):
            vong_ = [P(a + PI / 8 + .26 * math.cos(t) * r_, b + .3 * math.sin(t) * r_) for t, r_ in ((k / 10 * 2.2 * PI, 1 - .6 * k / 10) for k in range(11 if L.gan else 5))]
            L.ong(vong_, [.0036] * len(vong_), VANG_CU, canh=4, muot=2)
    L.xoay([(0, .542), (.05, .548), (.026, .57), (.024, .612), (.06, .625), (.132, .63), (.138, .648), (.116, .668), (.09, .70), (.055, .725), (.016, .736), (.014, .76), (.03, .785), (.018, .808), (0, .81)], (0, 0, 0), DEN_SON, seg=24)
    for r, y in ((.136, .644), (.06, .625), (.028, .785)):
        L.vong((0, y, 0), r, r, .0055, VANG_CU, n=L.so(28, 14), canh=5)
    for i in range(9):
        a = -.35 + i * (PI + .7) / 8
        L.ong([(.022 * math.cos(a), .83 + .022 * math.sin(a), 0), (.05 * math.cos(a + .12), .83 + .05 * math.sin(a + .12), 0), (.068 * math.cos(a), .83 + .068 * math.sin(a), 0)], [.007, .0045, .0015], VANG_CU, canh=4, muot=3)
    L.cau((0, .832, 0), .022, VANG_CU, seg=10)


def cot_cau_doi(L):
    """Thân cột gỗ, đế sen hai lớp và lá sen chạm trên đầu ván câu đối lòng mo (ván là tranh quấn dựng ở cảnh)."""
    vang, dam = (196, 142, 40, 4), (150, 104, 30, 4)
    L.xoay([(.165, .4), (.165, 3.0), (.17, 3.14), (0, 3.14)], (0, 0, 0), (58, 30, 22, 1), seg=24)
    L.xoay([(0, 0), (.25, 0), (.255, .05), (.22, .075), (.19, .1), (.2, .2), (.235, .25), (.23, .275), (.215, .29), (.2, .33), (.225, .39), (.215, .42), (.16, .43)], (0, 0, 0), dam, seg=32)
    for r, y in ((.255, .045), (.232, .262), (.222, .405)):
        L.vong((0, y, 0), r, r, .011, vang, n=L.so(40, 20), canh=5)
    n = 14
    for i in range(n if L.gan else 9):
        a = i * 2 * PI / (n if L.gan else 9)
        P = lambda da, r, y, a=a: (r * math.sin(a + da), y, r * math.cos(a + da))
        # cánh sen úp ở đế và cánh sen ngửa đỡ ván
        L.tam(lambda u, v: P((u - .5) * .42 * math.sin(PI * (.12 + .84 * v)) , .232 + .04 * math.sin(PI * v) * (1 - (2 * u - 1) ** 2), .24 - .17 * v), 6, 6, vang, day=.008, ra=(math.sin(a), 0, math.cos(a)))
        L.tam(lambda u, v: P((u - .5) * .40 * math.cos(PI / 2 * v * .92), .198 + .05 * v + .02 * math.sin(PI * v) * (1 - (2 * u - 1) ** 2), .29 + .13 * v), 6, 6, vang, day=.008, ra=(math.sin(a), 0, math.cos(a)))
    # lá sen đội đầu ván: phiến rộng lượn sóng, cuốn mép, gân nổi
    def la(u, v):
        a = (u - .5) * 2.9
        r = .205 + .075 * v ** 1.5 + .012 * math.sin(u * PI * 7) * v
        y = 2.75 + .2 * (1 - v) * math.cos(a / 2) + .03 * math.sin(u * PI * 5) * v - .03 * v
        return (r * math.sin(a), y, r * math.cos(a))

    L.tam(la, 28, 8, vang, day=.012, ra=(0, 1, 1))
    L.ong([la(u, 1) for u in np.linspace(0, 1, 29)], [.011] * 29, dam, canh=6, muot=2)
    for u in (.12, .27, .41, .5, .59, .73, .88):
        L.ong([la(.5 + (u - .5) * v, v) for v in np.linspace(0, .96, 7)], list(np.linspace(.011, .003, 7)), dam, canh=5, muot=3)
    L.cau((0, 2.965, .19), (.055, .05, .045), vang, seg=12)


def mon():
    tranh_ra()
    return {
        'huong_an': Khoi(huong_an), 'ngai_ao': Khoi(ngai_ao), 'gia_kiem': Khoi(gia_kiem), 'lu_huong_lon': Khoi(lu_huong_lon),
        'dinh_nghe': Khoi(dinh_nghe), 'bien_ha': Khoi(bien_ha), 'cua_vong': Khoi(cua_vong),
        'den_tho': Khoi(den_tho), 'cot_cau_doi': Khoi(cot_cau_doi),
    }
