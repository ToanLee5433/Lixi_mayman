# Án công đồng giữa toà Thiêu Hương và bức cuốn thư trên cửa (theo ảnh 360 vr-20 của chuakeo.com.vn, chỉ nhìn làm mẫu).
# Hộp lễ, lon nước không in nhãn hiệu. Gốc mỗi món ở giữa đáy, mặt trước nhìn +z.
import math
import numpy as np
from PIL import Image, ImageDraw
from nen import *
import hoa_van
from hoa_van import Ve, may_nen
from rong import rong, dai, dap, chan
from huong_an import tranh
from long_dinh import mui, CAN

VANG_HOP = (236, 176, 28, 7)
DO_HOP = (188, 22, 26, 7)
NHAN = (246, 232, 196, 0)
NAU = (74, 34, 24, 1)
NAU_SANG = (120, 58, 38, 1)
THEP_ = (196, 146, 44, 4)


# ---------- đồ lễ trên án ----------
def thap_hop_vang(L):
    """Tháp hộp bánh vàng xếp tròn thu dần trên mâm, nhãn đỏ trắng quay ra ngoài."""
    L.xoay([(0, 0), (.185, 0), (.195, .018), (0, .014)], (0, 0, 0), (170, 30, 28, 1), seg=L.so(24, 12))
    y = .016
    for i, (so, r) in enumerate(((9, .135), (9, .128), (8, .112), (7, .096), (6, .078), (5, .062), (3, .036), (1, 0), (1, 0))):
        for k in range(so):
            a = k * 2 * PI / so + i * .31
            g = quay(ry=a)
            x, z = r * math.sin(a), r * math.cos(a)
            L.hop((x, y + .031, z), (.088, .060, .066), VANG_HOP, .006 if L.gan else 0, goc=g)
            if math.cos(a) > (-.5 if L.gan else .3):
                L.hop((x + .035 * math.sin(a), y + .028, z + .035 * math.cos(a)), (.076, .020, .004), DO_HOP, goc=g)
                if L.gan:
                    L.hop((x + .038 * math.sin(a), y + .045, z + .038 * math.cos(a)), (.044, .012, .002), NHAN, goc=g)
        y += .063


def thap_hop_do(L):
    """Tháp hộp bánh đỏ hộp to, nơ hồng trên đỉnh."""
    L.xoay([(0, 0), (.20, 0), (.21, .018), (0, .014)], (0, 0, 0), (170, 30, 28, 1), seg=L.so(24, 12))
    y = .016
    for i, (so, r) in enumerate(((6, .128), (5, .11), (4, .085), (1, 0), (1, 0))):
        h = .135 if i < 3 else .085
        for k in range(so):
            a = k * 2 * PI / so + i * .5
            g = quay(ry=a)
            x, z = r * math.sin(a), r * math.cos(a)
            L.hop((x, y + h / 2, z), (.108, h - .006, .085), DO_HOP, .008 if L.gan else 0, goc=g)
            if math.cos(a) > -.5:
                q = (x + .045 * math.sin(a), y + h / 2, z + .045 * math.cos(a))
                L.hop(q, (.062, h * .24, .003), VANG_HOP, goc=g)
                if L.gan:
                    L.hop((x + .047 * math.sin(a), y + h * .78, z + .047 * math.cos(a)), (.07, .012, .002), NHAN, goc=g)
        y += h
    for k in range(6):
        a = k * PI / 3
        L.ong([(0, y - .1, .085), (.05 * math.cos(a), y - .09 + .045 * math.sin(a), .105), (0, y - .1, .09)], [.006, .016, .004], (230, 90, 150, 7), canh=L.so(6, 4), muot=L.so(3, 1))


def thap_lon(L):
    """Tháp lon nước đỏ hình chóp hai lớp trên đĩa."""
    L.hop((0, .006, 0), (.33, .012, .17), (180, 180, 186, 1), .003)
    y = .012
    for so in (5, 5, 4, 4, 3, 2, 1):
        for k in range(so):
            x = (k - (so - 1) / 2) * .062
            for z in ((-.036, .036) if so > 2 and L.gan else (0,)):           # bản nhẹ chỉ một hàng lon
                L.xoay([(0, 0), (.028, 0), (.030, .074), (.024, .081), (0, .081)] if L.gan else [(0, 0), (.031, 0), (.031, .079), (0, .079)],
                       (x, y, z), DO_HOP, seg=L.so(9, 5))
                if L.gan:
                    L.vong((x, y + .040, z), .0305, .0305, .006, (228, 220, 210, 1), n=10, canh=3)
        y += .081


def thung_son(L):
    """Ống trụ sơn nâu lớn có nắp và núm tròn (đôi đứng sau mâm lễ)."""
    L.xoay([(0, 0), (.112, 0), (.118, .03), (.106, .055), (.106, .50), (.118, .525), (.112, .55), (.09, .575), (.04, .592), (.024, .61), (.04, .635), (.036, .66), (0, .668)],
           (0, 0, 0), NAU, seg=L.so(28, 12))
    for y in (.06, .50):
        L.vong((0, y, 0), .108, .108, .008, NAU_SANG, n=L.so(28, 12), canh=L.so(5, 3))


def gio_qua(L):
    """Giỏ quà thùng gỗ thưa, hộp bánh xoè quạt, cụm hoa giấy vàng."""
    go = (214, 186, 140, 0)
    for s in (-1, 1):
        for y in (.022, .066, .110):
            L.hop((0, y, s * .075), (.255, .036, .012), go, .003)
        L.hop((s * .128, .066, 0), (.012, .125, .162), go, .003)
    L.hop((0, .010, 0), (.25, .014, .15), go)
    for a, w, h, m in ((-.72, .075, .19, (236, 196, 40, 7)), (-.34, .07, .22, (232, 224, 200, 7)), (.30, .07, .22, (236, 190, 30, 7)), (.70, .08, .20, (240, 200, 44, 7))):
        x, y = .17 * math.sin(a), .10 + .12 * math.cos(a)
        g = quay(rz=-a)
        L.hop((x, y, -.02 - .02 * abs(a)), (w, h, .038), m, .005 if L.gan else 0, goc=g)
        L.hop((x, y - .01, .003 - .02 * abs(a)), (w * .72, h * .34, .004), (120, 70, 30, 7), goc=g)
    rng = np.random.default_rng(5)
    for i in range(16 if L.gan else 9):
        x, z = rng.uniform(-.09, .09), rng.uniform(.0, .06)
        m = ((242, 196, 40, 7), (232, 224, 210, 7), (212, 150, 60, 7), (120, 40, 40, 7))[i % 4]
        L.cau((x, .145 + rng.uniform(-.015, .055), z), rng.uniform(.018, .030), m, seg=L.so(9, 6))


def den_ly(L):
    """Đèn ly thuỷ tinh đỏ trên đế xanh."""
    L.xoay([(0, 0), (.05, 0), (.046, .012), (.016, .022), (.012, .038), (0, .038)], (0, 0, 0), (46, 122, 86, 1), seg=L.so(18, 8))
    L.xoay([(0, .038), (.022, .042), (.030, .075), (.032, .115), (.027, .118), (.025, .078), (0, .06)], (0, 0, 0), (196, 40, 30, 1), seg=L.so(18, 8))
    L.cau((0, .095, 0), (.009, .020, .009), (255, 206, 96, 3), seg=8)


def ke_dinh(L):
    """Đôn con đỡ đỉnh đồng sau giỏ quà."""
    L.hop((0, .21, 0), (.34, .024, .22), NAU_SANG, .005)
    L.hop((0, .17, 0), (.30, .055, .19), NAU, .004)
    for x in (-.135, .135):
        for z in (-.08, .08):
            L.hop((x, .085, z), (.032, .17, .032), NAU, .006)


def ke_an(L, W=1.20, D=.50, H=.84):
    """Án gỗ nâu đỏ hai tầng giữa toà Giá Roi: mặt khung soi lòng, diềm chạm dây lá, tầng giữa ván, tầng dưới nan thưa."""
    go, dam, sang = (112, 52, 34, 1), (74, 32, 24, 1), (150, 82, 50, 1)
    L.hop((0, H - .022, 0), (W, .044, D), go, .008)
    L.hop((0, H + .002, 0), (W - .11, .006, D - .10), dam, .002)
    for x in (-W / 2 + .035, W / 2 - .035):
        for z in (-D / 2 + .035, D / 2 - .035):
            L.hop((x, (H - .044) / 2, z), (.046, H - .044, .046), go, .009 if L.gan else 0)
    for y, mau in ((H * .47, dam),):
        L.hop((0, y, 0), (W - .09, .022, D - .08), mau, .003)
        for z in (-D / 2 + .03, D / 2 - .03):
            L.hop((0, y, z), (W - .09, .04, .022), go, .004)
    for z in (-D / 2 + .035, D / 2 - .035):
        L.hop((0, H * .14, z), (W - .09, .034, .03), go, .004)
    for i in range(5):                                       # nan tầng dưới
        L.hop((0, H * .14 + .004, -D / 2 + .10 + i * (D - .20) / 4), (W * .68, .016, .026), dam, .002)
    for s in (-1, 1):
        L.hop((s * (W / 2 - .035), H * .14, 0), (.03, .034, D - .11), go, .004)
        L.hop((s * W * .36, H * .14 + .004, 0), (.03, .018, D - .11), dam, .002)
    # diềm chạm thủng dưới mặt: gờ trên, dây lá cuộn đối xứng quanh bông giữa, tai góc rủ xuống
    y = H - .085
    for z, sz in ((D / 2 - .03, 1), (-D / 2 + .03, -1)):
        L.hop((0, H - .052, z), (W - .11, .014, .016), go, .002)
        L.cau((0, y, z), (.038, .030, .010), sang, seg=L.so(12, 7))
        for s in (-1, 1):
            for i in range(5 if L.gan else 3):
                x = s * (.085 + i * (.095 if L.gan else .17))
                n = L.so(12, 6)
                pts = [(x + s * (.042 - .030 * k / n) * math.cos(k * 7.5 / n + i), y + (-1) ** i * (.028 - .020 * k / n) * math.sin(k * 7.5 / n + i), z) for k in range(n)]
                L.ong(pts, [.0085] * n, sang if i % 2 else go, canh=4, muot=1)
            L.ong([(s * .03, y, z), (s * .16, y + .018, z), (s * .30, y - .012, z), (s * .44, y + .012, z), (s * (W / 2 - .06), y, z)], [.008] * 5, go, canh=L.so(5, 3), muot=L.so(4, 2))
            xs = np.linspace(.04, W / 2 - .12, 17 if L.gan else 7)          # dải lá lượn mép dưới diềm
            L.ong([(s * x, y - .030 - .012 * abs(math.sin(x * 34)), z) for x in xs], [.009] * len(xs), go, canh=4, muot=1)
            cx = s * (W / 2 - .085)
            L.ong([(cx - s * .04, y - .01, z), (cx + s * .01, y - .05, z), (cx - s * .012, y - .10, z), (cx + s * .018, y - .135, z)], [.012, .016, .012, .005], sang, canh=L.so(5, 3), muot=L.so(4, 2))


def bo_huong(L):
    """Bó hương thẻ vàng đặt nằm."""
    for i in range(9 if L.gan else 5):
        dy, dz = .006 + .006 * (i % 3), (i - 4) * .006
        L.ong([(-.16, dy, dz + .01), (.16, dy, dz - .01)], [.0045, .0045], (222, 176, 60, 0), canh=4, muot=1)
    L.hop((.05, .012, 0), (.03, .026, .062), DO_HOP, .004)


def binh_khi_tho(L, kieu, cao=2.25):
    """Một cây chấp kích thờ dựng đứng: cán sơn đỏ, ba đoạn bọc thếp, đầu chạm thếp vàng."""
    L.xoay([(0, 0), (.09, 0), (.095, .05), (.05, .07), (.045, .14), (0, .14)], (0, 0, 0), (120, 24, 20, 1), seg=L.so(14, 8))
    L.ong([(0, .10, 0), (0, cao, 0)], [.020, .017], CAN, canh=L.so(8, 5), muot=1)
    for y0, h in ((cao - .62, .15), (cao - .38, .11), (cao - .16, .09)):
        L.xoay([(.019, y0), (.032, y0 + .012), (.025, y0 + h * .5), (.033, y0 + h - .012), (.019, y0 + h)], (0, 0, 0), THEP_, seg=L.so(12, 6))
    mui(L, 0, cao - .01, kieu)


# ---------- cuốn thư ----------
def _tam_cuon(L, tren, duoi, z, mau):
    """Một đoạn lụa gỗ của cuốn thư: mép trên, mép dưới là các điểm (x, y); viền chỉ nổi."""
    xt, yt = zip(*tren)
    xd, yd = zip(*duoi)
    ham = lambda xs, ys, u: (float(np.interp(u, np.linspace(0, 1, len(xs)), xs)), float(np.interp(u, np.linspace(0, 1, len(ys)), ys)))

    def p(u, v, them=0.0):
        a, b = ham(xd, yd, u), ham(xt, yt, u)
        return (a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v, z + them)

    L.tam(p, L.so(16, 8), 3, mau, day=.016, ra=(0, 0, 1))
    for v in (0.0, 1.0):
        L.ong([p(u, v, .012) for u in np.linspace(0, 1, L.so(15, 8))], [.011] * L.so(15, 8), NAU_SANG, canh=L.so(5, 3), muot=1)
    if L.gan:
        for v in (.11, .89):
            L.ong([p(u, v, .010) for u in np.linspace(.03, .97, 15)], [.0045] * 15, NAU_SANG, canh=4, muot=1)


def cuon_thu(L):
    """Cuốn thư gỗ: ba đoạn uốn, hai trục cuộn đặt xiên, núm tròn trên đỉnh, nền rồng mây và mặt hổ phù dưới là tranh."""
    do_ = (96, 40, 30, 1)
    _tam_cuon(L, [(-.22, .46), (-.11, .492), (0, .505), (.11, .492), (.22, .46)], [(-.20, .14), (-.10, .175), (0, .185), (.10, .175), (.20, .14)], .052, do_)
    for s in (-1, 1):
        _tam_cuon(L, sorted((s * x, y) for x, y in ((.575, .372), (.40, .35), (.22, .345))), sorted((s * x, y) for x, y in ((.46, .075), (.33, .045), (.20, .065))),
                  .034, (88, 36, 28, 1))
        a, b = np.array((s * .625, .405, .07)), np.array((s * .47, .03, .07))      # trục cuộn
        L.ong([a, b], [.047, .047], do_, canh=L.so(14, 8), muot=1)
        for t in (0.06, .14, .86, .94):
            q = a + (b - a) * t
            d = (b - a) / np.linalg.norm(b - a)
            L.ong([q - d * .008, q + d * .008], [.055, .055], NAU_SANG, canh=L.so(14, 8), muot=1)
        for q, d in ((a, a - b), (b, b - a)):
            d = d / np.linalg.norm(d)
            L.cau(tuple(q + d * .03), .040, NAU, seg=L.so(14, 8))
    L.cau((0, .575, .06), (.052, .052, .045), (104, 62, 56, 1), seg=L.so(18, 10))
    L.vong((0, .528, .05), .045, .045, .010, NAU_SANG, n=L.so(20, 10), canh=L.so(5, 3))


def nen_cuon_thu(w=1400, h=660):
    """Nền chạm lộng sau cuốn thư (1 điểm = 1 mm): rồng chầu vào núm giữa, mây đao xoè hai đầu."""
    v = Ve(w, h, 0)
    may_nen(v, (0, 0, w, h), 110, 150, 23)
    m = w / 2
    for s in (-1, 1):
        X = lambda a: m + s * a
        rong(v, [(X(215), 108), (X(290), 150), (X(350), 150), (X(420), 82), (X(520), 148), (X(605), 92), (X(660), 185)], 36, 50, (.24, .6))
        for i in range(7):
            v.lua(X(640), 170 + i * 66, (0 if s > 0 else math.pi) + (i - 3) * .12, 92, 196, .22 * s)
            v.xoan(X(600), 190 + i * 64, 38, s, i, 175, .2, 1.4)
        v.tron(X(590), 580, 44, 200)
    v.tron(m, 70, 70, 215)
    a = v.mang()
    # khoét viền ngoài: đỉnh nhấp nhô theo thân rồng, hai bên xiên theo trục cuộn
    cat = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(cat)
    nua = [(0, 10), (70, 0), (130, 40), (230, 22), (330, 70), (430, 30), (540, 60), (630, 40), (698, 130), (660, 300), (698, 420), (640, 600), (560, 650), (420, 610), (300, 570), (0, 560)]
    d.polygon([(m + x, y) for x, y in nua] + [(m - x, y) for x, y in reversed(nua)], fill=255)
    return np.where(np.asarray(cat) > 128, a, 0)


def ho_phu_cuon(w=720, h=400):
    """Hổ phù đỡ dưới cuốn thư (1 điểm = 0,5 mm): mặt rồng nhìn thẳng, mắt lồi, mày và bờm đao lửa, sừng nhánh,
    mũi sư tử, hàm rộng nhe răng nanh, râu mép cuộn, hai chân trước bám hai bên."""
    v = Ve(w, h, 0)
    m = w / 2

    def mang(diem, cao, tron, vien=5):
        im = Image.new('L', (w, h), 0)
        ImageDraw.Draw(im).polygon(diem, fill=255)
        dap(v, im, cao, tron, vien)

    def tron_(x, y, rx, ry, cao, tr=14, vien=4):
        im = Image.new('L', (w, h), 0)
        ImageDraw.Draw(im).ellipse((x - rx, y - ry, x + rx, y + ry), fill=255)
        dap(v, im, cao, tr, vien)

    for s in (-1, 1):
        X = lambda a: m + s * a
        # bờm đao lửa toả hai bên, xa mặt thì mảnh dần
        for (a0, b0), (a1, b1), (a2, b2), (a3, b3), r in (
                ((96, 120), (170, 92), (230, 108), (300, 52), 17), ((108, 165), (190, 148), (250, 178), (352, 128), 18),
                ((112, 210), (180, 205), (260, 250), (345, 212), 17), ((104, 250), (165, 265), (225, 320), (318, 300), 15),
                ((84, 100), (130, 55), (185, 60), (215, 14), 14)):
            dai(v, [(X(a0), b0), (X(a1), b1), (X(a2), b2), (X(a3), b3)], r, 2, 196)
            dai(v, [(X(a1), b1 + 20), (X((a1 + a2) / 2 + 8), (b1 + b2) / 2 + 22), (X(a2 + 30), b2 + 6)], r * .5, 1.5, 180)
        chan(v, X(150), 372, -math.pi / 2 + s * .62, 88)                                       # chân trước bám
        dai(v, [(X(34), 92), (X(62), 56), (X(52), 30), (X(86), 12)], 13, 4, 226)              # sừng nhánh
        dai(v, [(X(60), 54), (X(92), 50), (X(112), 30)], 9, 3, 222)
    # khối mặt: trán rộng, gò má, hàm
    nua = [(0, 72), (62, 78), (112, 112), (124, 160), (150, 196), (128, 236), (150, 268), (112, 300), (60, 318), (0, 322)]
    mang([(m + a, b) for a, b in nua] + [(m - a, b) for a, b in reversed(nua)], 205, 34, 6)
    # hốc miệng tối rồi tới môi, răng, lưỡi
    v.d.polygon([(m - 112, 248), (m - 60, 236), (m, 244), (m + 60, 236), (m + 112, 248), (m + 78, 300), (m, 316), (m - 78, 300)], fill=62)
    for s in (-1, 1):
        X = lambda a: m + s * a
        dai(v, [(X(6), 240), (X(52), 226), (X(100), 238), (X(138), 226), (X(146), 196), (X(126), 192)], 15, 6, 236)      # môi trên cuộn mép
        for a in (14, 36, 58):                                                                                           # răng cửa
            mang([(X(a - 9), 248), (X(a + 9), 246), (X(a + 7), 268), (X(a - 7), 269)], 240, 6, 2)
        mang([(X(76), 242), (X(100), 244), (X(92), 296), (X(84), 282)], 248, 7, 3)                                       # nanh trên
        mang([(X(62), 304), (X(80), 296), (X(70), 266)], 236, 6, 3)                                                      # nanh dưới
    mang([(m - 34, 292), (m, 268), (m + 34, 292), (m + 20, 314), (m - 20, 314)], 196, 14, 3)                            # lưỡi
    dai(v, [(m - 96, 296), (m - 48, 328), (m, 334), (m + 48, 328), (m + 96, 296)], 13, 13, 225)                          # môi dưới
    for k in (-2, -1, 0, 1, 2):                                                                                          # râu cằm
        dai(v, [(m + k * 30, 332), (m + k * 40, 358), (m + k * 40 + (12 if k >= 0 else -12), 384)], 12, 2, 190)
    for s in (-1, 1):
        X = lambda a: m + s * a
        tron_(X(62), 150, 34, 31, 248, 20, 7)                                                                            # mắt lồi
        v.d.ellipse((X(58) - 12, 142, X(58) + 12, 166), fill=84)
        v.d.ellipse((X(58) - 4, 148, X(58) + 2, 154), fill=240)
        dai(v, [(X(12), 128), (X(40), 100), (X(78), 98), (X(112), 120), (X(132), 100), (X(122), 84)], 17, 5, 252)        # mày xếch cuộn đuôi
        for i in range(3):
            dai(v, [(X(34 + i * 24), 100 + i * 2), (X(46 + i * 28), 78 + i * 2), (X(68 + i * 30), 66 + i * 6)], 8, 1.5, 232)
        tron_(X(30), 204, 23, 20, 246, 14, 4)                                                                            # cánh mũi
        v.d.ellipse((X(33) - 8, 206, X(33) + 8, 218), fill=90)
        dai(v, [(X(44), 196), (X(96), 178), (X(150), 206), (X(196), 196), (X(204), 166), (X(182), 160), (X(180), 178)], 8, 3, 240)   # râu mép
    dai(v, [(m, 130), (m, 176)], 11, 16, 232)                                                                            # sống mũi
    tron_(m, 196, 25, 22, 254, 16, 4)
    tron_(m, 100, 15, 15, 250, 9, 4)                                                                                     # ngọc trán
    for k in (-1, 0, 1):
        dai(v, [(m + k * 10, 86), (m + k * 22, 66), (m + k * 20 + k * 8, 46)], 7, 1.5, 234)
    return v.mang()


def mon():
    tranh(nen_cuon_thu(), (44, 20, 15), (96, 48, 36), (158, 96, 70), .16, 'cuon-thu-nen', bong=7.0, chat=80)
    tranh(ho_phu_cuon(), (44, 20, 15), (108, 52, 38), (178, 112, 82), .16, 'cuon-thu-ho', bong=7.0, chat=80)
    ra = {ten: Khoi(ham) for ten, ham in (('thap_hop_vang', thap_hop_vang), ('thap_hop_do', thap_hop_do), ('thap_lon', thap_lon),
                                          ('thung_son', thung_son), ('gio_qua', gio_qua), ('den_ly', den_ly), ('bo_huong', bo_huong), ('ke_dinh', ke_dinh), ('ke_an', ke_an), ('cuon_thu', cuon_thu))}
    for i, kieu in enumerate((0, 2, 5, 7)):
        ra['binh_khi_%d' % i] = Khoi(lambda L, kieu=kieu: binh_khi_tho(L, kieu))
    return ra
