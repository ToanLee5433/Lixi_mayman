# Mười tám pho La Hán chùa Keo: đầu trọc, mặt ngà hồng, tai to dái dài liền khối, cà sa đỏ bóng nẹp thếp vàng,
# mỗi vị một dáng một mặt. Dáng 1-5 theo ảnh chùa Keo (hai tay đặt đùi, ôm hươu vàng trên đá đen, nghiêng đầu tay
# sau tai, ngồi bệ buông chân, một tay trước ngực); các dáng còn lại mượn nếp La Hán chùa Vĩnh Nghiêm, Thầy, Chuông,
# sơn lại theo lối chùa Keo. Không gắn tên pho nào. Ảnh chỉ để đối chiếu.
# y = 0 là mặt bệ dài; tượng có đế gỗ riêng cao .12, nhìn +z.
#   python tuong_la_han.py [số...]        dựng (lưu tạm trong .tuong/), đủ 18 pho thì ghi chua-la-han và chua-la-han-tb
#   python tuong_la_han.py xem THU [số]   chỉ dựng và vẽ thử
import copy, math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong
from tuong import Nan, duong
import tuong_mat
from tuong_mat import tron, dai_vien
from tuong_cd import dv
from tuong_ve import Khuon, lao_hoa, goi, xoay, VANG, VANG_SANG, VANG_CU, SON, SON_SAM, DEN
from tuong_phu_dieu import ban_tay                      # nạp kèm Khuon.them_san

PI = math.pi
NEN_DE = .12                                  # đế gỗ riêng của mỗi pho
CO_DAU = 1.07

DA = [(232, 190, 152, 1), (228, 180, 140, 1), (236, 198, 162, 1), (214, 160, 118, 1), (230, 186, 146, 1)]
DO = (178, 26, 18, 1)         # cà sa đỏ bóng
DO_TUOI = (196, 34, 20, 1)
DO_THAM = (128, 18, 16, 1)
CAM = (186, 62, 20, 1)
LOT_VANG = (198, 128, 40, 2)
GO_DO = (116, 22, 16, 1)
GO_DEN = (30, 22, 20, 1)
DA_DEN = (34, 30, 32, 1)
HUOU = (226, 154, 36, 1)
HUOU_SANG = (240, 214, 150, 1)


def net_lh(m, nham=False):
    """Nét vẽ mặt La Hán theo ảnh cận chùa Keo: mày đen mảnh vòng cao, mắt mở hé nhìn xuống, mí kẻ đen, môi son nhỏ.
    Toạ độ đầu, khớp khối mắt và môi của tuong_mat.dau với cùng bộ số."""
    m = dict(tuong_mat.MAC_DINH, **m)
    cx, hw, mo, d = m['mat_x'], m['mat_rong'], m['mo_mat'], m['dai']
    xt = m['xech'] * .006
    gia = m['gia']
    trang, den = (228, 214, 188, 1), (22, 14, 10, 1)
    may = tuple(m['may'][:3]) + (0,)
    day = m['may_day'] / .72
    net = []

    def guong(G, s_):
        H_ = G.copy()
        H_[:, :, 0] *= s_
        return H_

    def mang(tren, duoi, n=34, k=7):
        a_, b_ = tron(tren, n), tron(duoi, n)
        return np.stack([a_ + (b_ - a_) * u for u in np.linspace(0, 1, k)])

    xi, xo = cx - hw * .98, cx + hw * 1.08
    T = [(xi, .0092), (cx - hw * .5, .012 + .0086 * mo), (cx, .012 + .0101 * mo), (cx + hw * .55, .012 + .0080 * mo + xt * .5), (xo, .0132 + xt)]
    D = [(xi, .0092), (cx - hw * .5, .0064), (cx, .0052), (cx + hw * .55, .0064 + xt * .5), (xo, .0132 + xt)]

    def tron_den(x0, y0, r, n=28, k=7):
        a_, b_ = tron(T, 60), tron(D, 60)
        a_, b_ = a_[np.argsort(a_[:, 0])], b_[np.argsort(b_[:, 0])]
        G = np.array([[(x0 + math.cos(g) * q, y0 + math.sin(g) * q) for g in np.linspace(0, 2 * PI, n)] for q in np.linspace(.00001, r, k)])
        x = np.clip(G[:, :, 0], a_[0, 0], a_[-1, 0])
        tren_, duoi_ = np.interp(x, a_[:, 0], a_[:, 1]), np.interp(x, b_[:, 0], b_[:, 1])
        G[:, :, 0] = x
        G[:, :, 1] = np.clip(G[:, :, 1], np.minimum(duoi_, tren_), tren_)
        return G

    for s_ in (1, -1):
        if nham:                                            # mắt khép: một nét mi cong, mí nổi phía trên
            mi_ = [(xi, .0100), (cx - hw * .45, .0068), (cx, .0060), (cx + hw * .55, .0075), (xo, .0125 + xt)]
            net.append((3, guong(dai_vien(mi_, [.0004, .0014, .0018, .0015, .0005], 34), s_), den))
        else:
            net.append((1, guong(mang(T, D), s_), trang))
            net.append((3, guong(tron_den(cx - .0008, .0118, .0096), s_), den))
            net.append((7, guong(tron_den(cx - .0042, .0128, .0018, 12, 3), s_), (240, 234, 222, 0)))
            net.append((6, guong(dai_vien([(xi - .001, .0090)] + T[1:] + [(xo + .005, .0150 + xt)], [.0003, .0013, .0017, .0013, .0003], 40), s_), den))
            net.append((5, guong(dai_vien(D, [.0002, .0005, .0006, .0004, .0002], 30), s_), (112, 50, 30, 1)))
        # nếp mí trên
        nep_ = [(xi - .001, .0165), (cx - hw * .5, .0305), (cx, .0335), (cx + hw * .55, .0300), (xo + .003, .0195 + xt)]
        net.append((4, guong(dai_vien(nep_, [.0002, .0008, .0010, .0008, .0002], 36), s_), (158, 94, 66, 1)))
        # mày
        v_ = [(cx - hw * 1.12, .0455), (cx - hw * .45, .0585), (cx + hw * .25, .0635), (cx + hw * .95, .0585), (cx + hw * 1.45, .0455 + xt)]
        net.append((3, guong(dai_vien(v_, [w_ * day for w_ in (.0006, .0022, .0025, .0017, .0004)], 44), s_), may))
    # môi son nhỏ
    mi, cu, my = m['mieng'], m['cuoi'], -.086 * d
    w = .044 * mi * .93
    goc = my - .0052 + .009 * cu
    khe = [(-w, goc), (-w * .5, my - .0072), (0, my - .0056), (w * .5, my - .0072), (w, goc)]
    tren = [(-w, goc), (-w * .62, my + .0004), (-w * .26, my + .0068), (0, my + .0040), (w * .26, my + .0068), (w * .62, my + .0004), (w, goc)]
    duoi = [(-w, goc), (-w * .64, my - .0148), (-w * .25, my - .0200), (w * .25, my - .0200), (w * .64, my - .0148), (w, goc)]
    son_moi = m['moi']
    net.append((2, mang(tren, khe, 36, 5), tuple(son_moi[:3]) + (1,)))
    net.append((2, mang(khe, duoi, 36, 5), tuple(min(255, int(c_ * 1.12)) for c_ in son_moi[:3]) + (1,)))
    net.append((3, dai_vien(khe, [.0002, .0010, .0009, .0010, .0002], 36), (74, 12, 8, 1)))
    # khoé miệng chấm nhẹ
    for s_ in (1, -1):
        net.append((4, guong(dai_vien([(w * .96, goc), (w * 1.18, goc + .0022)], [.0008, .0002], 8), s_), (130, 60, 44, 1)))
    return net


def dau_lh(mat, nham, so_mat):
    p = dict(mat)
    if nham:
        p['mo_mat'] = .16
    return tuong_mat.dau(so_mat=so_mat, net=net_lh(mat, nham), **p)


# ---------- tiện ích ----------
def P3(p):
    return np.array(p, float)


def tron_doc(tam, truc, r, n=22):
    """Điểm trên vòng tròn quanh trục."""
    d = dv(P3(truc))
    a = dv(np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (1, 0, 0)))
    b = np.cross(d, a)
    return [tuple(P3(tam) + (a * math.cos(g) + b * math.sin(g)) * r) for g in np.linspace(0, 2 * PI, n)]


def ben_theo(h, n, cai):
    """Chọn phía ngón cái cho ban_tay sao cho ngón cái hướng về phía cai."""
    h, n = dv(P3(h)), P3(n)
    n = dv(n - h * (n @ h))
    return 1 if np.cross(h, n) @ P3(cai) >= 0 else -1


def truoc_san(N, x, y, lui=.004, macdinh=None):
    """z mặt trước của thân tại (x, y), dò quanh nếu hụt."""
    for dx, dy in ((0, 0), (0, -.012), (.012, 0), (-.012, 0), (0, .012), (.028, 0), (-.028, 0), (0, -.04)):
        z = N.truoc(x + dx, y + dy)
        if z is not None:
            return z + lui
    return macdinh


def duong_mat_truoc(N, ds, lui=.012, n=10):
    out = []
    z0 = 0
    for x, y, _ in duong([(x, y, 0) for x, y in ds], n):
        z = truoc_san(N, x, y, lui, z0)
        z0 = z
        out.append((x, y, z))
    return out


def muot_z(ds, lan=3):
    P = np.array(ds, float)
    for _ in range(lan):
        P[1:-1, 2] = (P[:-2, 2] + 2 * P[1:-1, 2] + P[2:, 2]) / 4
    return [tuple(p) for p in P]


def ruy(K, ds, rong, mau, day=.008, huong=(0, 0, 1)):
    """Dải nẹp dán trên mặt áo, viền bởi hai chỉ thếp nhỏ."""
    P = muot_z(ds)
    K.dai_lua(P, rong, mau, huong=huong, vien=None, day=day, nv=max(8, int(30 * K.muc)), nu=5)
    if K.muc > .8:
        arr = np.array(P, float)
        D = dv(np.gradient(arr, axis=0))
        ngang = dv(np.cross(D, huong))
        moc = rong if np.ndim(rong) else (rong, rong)
        rr = np.interp(np.linspace(0, 1, len(arr)), np.linspace(0, 1, len(moc)), moc)
        for s in (-1, 1):
            mep = arr + ngang * s * rr[:, None] / 2 + np.array((0, 0, .006))
            K.ong([tuple(q) for q in mep[:-1:3]] + [tuple(mep[-1])], .0048, VANG_SANG, canh=4, muot=2)


def vat(K, diem, nu, nv, mau, vien=VANG, r_vien=.0085, canh_vien=('duoi',), day=.012):
    """Một vạt áo có khối: diem(u, v) với u từ -1 đến 1 theo bề ngang, v từ 0 (trên) đến 1 (gấu); viền thếp ở mép chọn."""
    u = np.linspace(-1, 1, nu)
    v = np.linspace(0, 1, nv)
    G = np.array([[diem(a, b) for a in u] for b in v])
    K.mat(G, mau, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    K.nguyen.add(len(K.V) - 1)                               # gọt thêm là vạt vỡ thành mảnh
    if K.muc > .8:
        K.mat(G - (0, 0, day), SON_SAM, ra=lambda q: np.broadcast_to((0, 0, -1.0), q.shape))
    mep = dict(duoi=G[-1], trai=G[:, 0], phai=G[:, -1])
    for ten in canh_vien:
        K.ong([tuple(q + (0, 0, .002)) for q in mep[ten]], r_vien, vien, canh=6, muot=2)
        trong = dict(duoi=G[-3], trai=G[:, 2], phai=G[:, -3])[ten]
        if K.muc > .8:
            K.ong([tuple(q + (0, 0, .004)) for q in trong], r_vien * .45, VANG_CU, canh=4, muot=2)


def vat_ao(K, p, s, cao_ghe):
    """Cà sa phủ gối dựng, vạt giữa lòng và tay áo rủ: nếp khối sâu, gấu uốn lượn, viền thếp."""
    g = p['goi']
    ao = p['ao']
    song = lambda a, k, pha=0.0: math.sin(a * k + pha)

    def goi_(a, b):                                          # vạt phủ gối đổ xuống đế
        x = s * (.365 + .01 * b) + a * (.085 + .135 * b ** .8)
        y = (g + .012 - .045 * a * a) * (1 - b) + (.028 + .022 * song(a, 8.5, .6)) * b
        z = (.352 - .06 * a * a) * (1 - b) + (.500 - .085 * a * a) * b + .022 * math.sin(PI * b) + .030 * b ** .5 * song(a, 10.5)
        return (x, y, z)

    vat(K, goi_, 44, 16, ao, canh_vien=('duoi', 'trai' if s > 0 else 'phai'))

    def long_(a, b):                                         # vạt giữa, buông từ bụng qua chân xếp xuống mặt đế
        x = -s * .06 + a * (.15 + .14 * b)
        y = (.300 - .03 * a * a) * (1 - b) + (.026 + .030 * (1 - math.cos(a * 4.2)) / 2 + .012 * song(a, 11)) * b
        z = .150 * (1 - b) + (.485 - .05 * a * a) * b + .085 * math.sin(PI * b) * (1 - .3 * a * a) + .022 * b ** .6 * song(a, 9.5, 1.2)
        return (x, y + .012 * math.sin(PI * b) * song(a, 7), z)

    vat(K, long_, 40, 16, ao, canh_vien=('duoi',))
    ty = p['tay'][(s + 1) // 2]
    vai, khuyu, co_tay, mieng, d = ty['_']

    def ta_(a, b):                                           # tay áo rộng rủ dưới cẳng tay bên gối dựng
        q = (a + 1) / 2
        tren = khuyu * (1 - q) + mieng * q + np.array((s * .030, -.035, .035))
        duoi = np.array((tren[0] + s * (.045 + .02 * q), .075 + .10 * q + .030 * song(a, 6.5), tren[2] - .015 + .040 * song(a, 8.0, .4)))
        diem = tren * (1 - b) + duoi * b
        diem[2] += .028 * math.sin(PI * b) + .020 * b * song(a, 10)
        diem[0] += s * .030 * math.sin(PI * b)
        return tuple(diem)

    vat(K, ta_, 30, 14, ao, canh_vien=('duoi',), r_vien=.010)


# ---------- thân ----------
def than(K, S, p, muc):
    """Thân, chân, tay áo nặn trường; ngực trần, nẹp áo, cổ tay áo là lưới riêng cho nét sạch."""
    ao = p['ao']
    lot = p['lot']
    da = p['mat']['da']
    kieu = p['chan']
    cao_ghe = .30 if kieu == 'buong' else 0.0            # ngồi trên khối bệ thì nâng cả người
    hong = P3((0, .16 + cao_ghe, -.03))
    R = xoay(p['van'], p['cui'], p['lan'])

    def T(q):                                           # điểm thân trên: nghiêng quanh hông
        return tuple(hong + R @ (P3(q) + (0, cao_ghe, 0) - hong))

    N = Nan((-.80, -.02, -.46), (.80, 1.12 + cao_ghe, .66), .0082 if muc > .8 else .012)
    N.bang = [ao]
    beo = p.get('beo', 1.0)
    # lưng, ngực, vai, bụng
    N.ong([T((0, .16, -.06)), T((0, .42, -.05)), T((0, .68, -.045)), T((0, .86, -.04))], [.25 * beo, .215 * beo, .235, .17], ao, .05, det=.82)
    N.cau(T((0, .73, -.025)), (.27, .21, .165), ao, .07)
    N.cau(T((0, .40, -.01)), (.225 * beo, .19, .17 * beo), ao, .07)
    for s in (-1, 1):
        N.cau(T((s * .235, .835, -.04)), (.14, .105, .13), ao, .075, quay=s * .2)
        N.ong([T((s * .06, .915, -.05)), T((s * .22, .885, -.04))], [.092, .084], ao, .055)
    if p.get('bung'):
        N.cau(T((0, .40, .09)), (.22, .19, .17), da, .05)

    # ---- chân ----
    phu = p.get('chan_cao')
    if kieu in ('xep', 'co'):
        N.cau((0, .13, .02), (.40, .15, .30), ao, .06)
        for s in (-1, 1):
            if kieu == 'co' and s == phu:
                continue
            N.cau((s * .45, .115, .11), (.19, .115, .17), ao, .055, quay=s * .5)
            N.ong([(s * .45, .12, .15), (s * .20, .10, .33), (-s * .08, .085, .36)], [.115, .085, .062], ao, .045)
            N.ong([(s * .14, .22, .03), (s * .44, .14, .12)], [.13, .11], ao, .06)
        if kieu == 'co':                                  # một gối dựng cao
            s = phu
            g_ = p.get('goi', .50)
            N.ong([(s * .13, .17, -.02), (s * .33, g_ * .72, .20), (s * .36, g_, .25)], [.14, .11, .095], ao, .045)
            N.ong([(s * .36, g_, .25), (s * .30, g_ * .6, .34), (s * .26, .10, .40)], [.095, .078, .06], ao, .035)
            if p.get('goi'):                              # cà sa phủ gối đổ thành vạt rộng xuống bệ
                N.ong([(s * .36, g_ - .02, .22), (s * .40, g_ * .55, .25), (s * .40, .07, .30)], [.085, .125, .150], ao, .05, det=.75)
                N.ong([(s * .34, g_ * .80, .27), (s * .17, g_ * .34, .30), (s * .02, .09, .33)], [.055, .075, .065], ao, .06, det=.7)
                N.ong([(s * .36, g_ - .07, .25), (s * .37, .065, .35)], [.042, .052], ao, .04)          # ống chân gối dựng
                N.ong([(-s * .06, .18, .15), (-s * .07, .062, .32)], [.068, .048], ao, .05)              # lòng áo phủ chân
                N.ong([(s * .38, .055, .32), (0, .056, .33), (-s * .34, .06, .27)], [.044, .046, .048], ao, .04)
    else:                                                 # buông chân
        y = cao_ghe
        N.cau((0, y + .14, .03), (.34, .15, .24), ao, .06)
        for s in (-1, 1):
            N.ong([(s * .13, y + .18, -.02), (s * .22, y + .19, .24), (s * .23, y + .17, .34)], [.15, .12, .112], ao, .055)
            N.ong([(s * .23, y + .18, .33), (s * .22, y * .55, .38), (s * .22, .055, .39)], [.105, .095, .105], ao, .04)
        N.ong([(0, y + .14, .24), (0, .16, .34), (0, .05, .36)], [.17, .15, .19], ao, .05, det=.55)
    if p.get('vat_buong'):                                # vạt áo rủ qua mép đế
        s = p['vat_buong']
        N.ong([(s * .34, .16, .30), (s * .44, .05, .44), (s * .50, .0, .50)], [.10, .075, .05], ao, .04, det=.5)

    # ---- tay ----
    for s, ty in zip((-1, 1), p['tay']):
        vai = P3(T((s * .275, .83, -.035)))
        khuyu, co_tay = P3(ty['khuyu']) + (0, cao_ghe, 0), P3(ty['co_tay']) + (0, cao_ghe, 0)
        d = dv(co_tay - khuyu)
        mieng = co_tay - d * .045
        N.ong([tuple(vai), tuple((vai + khuyu) / 2 + (s * .02, 0, 0)), tuple(khuyu)], [.105, .10, .092], ao, .03)
        N.ong([tuple(khuyu), tuple((khuyu + mieng) / 2), tuple(mieng)], [.092, .078, .068], ao, .025)
        # ống tay áo rộng rủ dưới cẳng tay
        dy = ty['ru']
        if dy:
            duoi = [tuple(khuyu + (s * .015, -.03, -.01)), tuple((khuyu * 1.1 + mieng * .9) / 2 + (0, -dy * .8, 0)), tuple(mieng + (s * .01, -dy * .55, -.02))]
            N.ong(duoi, [.065, .075, .03], ao, .03, det=.65)
            N.ong([tuple((khuyu + mieng) / 2), tuple((khuyu + mieng) / 2 + (0, -dy * .6, 0))], [.055, .05], ao, .04)
        ty['_'] = (vai, khuyu, co_tay, mieng, d)

    # ---- nếp áo ----
    N.min_ = .7
    for s in (-1, 1):
        for i, (x0, y0, x1, y1) in enumerate(((.30, .84, .16, .42), (.34, .70, .22, .34), (.22, .90, .09, .52))):
            ve = [(s * x0, y0), (s * (x0 * .7 + x1 * .3 + .01 * i), (y0 + y1) / 2 - .03), (s * x1, y1)]
            pts = N.dan([(x, y + cao_ghe) for x, y in ve], 0.0, 12)
            N.nep(pts, .013, -.012)
            N.nep([(x + s * .028, y, z - .002) for x, y, z in pts], .011, .009)
        # nếp ôm bắp tay
        vai, khuyu, co_tay, mieng, d = p['tay'][(s + 1) // 2]['_']
        for q in (.45, .72, .93):
            c = vai + (khuyu - vai) * q
            a = dv(np.cross(dv(khuyu - vai), (0, 0, 1)))
            b = np.cross(dv(khuyu - vai), a)
            N.nep([tuple(c + (a * math.cos(g) + b * math.sin(g)) * .10 + dv(khuyu - vai) * .02 * math.cos(g * 2)) for g in np.linspace(-2.4, 1.4, 14)], .011, -.007 if q != .72 else .007)
        for q in (.25, .55, .8):
            c = khuyu + (mieng - khuyu) * q
            N.nep([tuple(c + (s * .02 * math.cos(g * 2), math.sin(g) * .085, math.cos(g) * .085)) for g in np.linspace(-2.2, 2.4, 14)], .010, -.006)
    if p.get('goi') and kieu == 'co':                       # nếp khối đổ dọc từ đỉnh gối
        s_, g_ = phu, p['goi']
        for lech, cuoi in ((-.15, .10), (-.075, .06), (.01, .04), (.085, .06), (.15, .11)):
            pts = N.dan([(s_ * (.36 + lech * .15), g_ - .05), (s_ * (.37 + lech * .65), g_ * .55), (s_ * (.38 + lech), cuoi)], 0.0, 12)
            N.nep(pts, .016, -.014)
            N.nep([(x + s_ * .030, y, z - .002) for x, y, z in pts], .012, .011)
    if kieu in ('xep', 'co'):
        for i in range(4):                                  # nếp chữ U trùng trên lòng
            y = .225 - .052 * i
            pts = N.dan([(-.40 + .02 * i, y + .02), (-.22, y - .012), (0, y - .045), (.22, y - .012), (.40 - .02 * i, y + .02)], 0.0, 12)
            N.nep(pts, .014, -.012)
            N.nep([(x, y_ - .025, z) for x, y_, z in pts], .011, .009)
        for s in (-1, 1):                                   # nếp toả trên đầu gối
            if kieu == 'co' and s == phu:
                for q in (.64, .84):
                    N.nep([(phu * .34 + math.sin(g) * .095, q * p.get('goi', .50) + .02 * math.cos(g), .27 + math.cos(g) * .095) for g in np.linspace(-2, 2, 14)], .012, -.009)
                continue
            for g0 in (.25, .9, 1.5):
                N.nep([(s * (.30 + .045 * k), .115 + math.sin(g0 + k * .02) * .112, .114 + math.cos(g0 + k * .02) * .17) for k in range(8)], .012, -.008)
    else:
        for x in (-.28, -.17, -.06, .06, .17, .28):
            pts = N.dan([(x * .8, cao_ghe + .10), (x * .95, cao_ghe * .5 + .06), (x * 1.08, .06)], 0.0, 10)
            N.nep(pts, .012, -.010)
            N.nep([(a + .024, b, c) for a, b, c in pts], .010, .008)

    v, n, c, t = N.luoi(9500 if muc > .8 else 1700)
    N.min_ = 0
    K.them_san(v, n, c.astype(float), t)

    if p.get('goi') and kieu == 'co':
        vat_ao(K, p, phu, cao_ghe)

    # ---- ngực trần (cổ chữ V), nẹp áo thếp vàng ----
    y_duoi = (.40 if p.get('bung') or p.get('ho') else .58) + cao_ghe
    y_tren = .925 + cao_ghe
    rong_v = p.get('rong_v', .11)

    def nua(q):                                           # nửa bề rộng cổ áo theo độ cao (0 dưới, 1 trên)
        if p.get('bung'):
            return .035 + .17 * math.sin(PI * min(1, q * .78 + .08)) * (1 - .35 * q)
        return .008 + rong_v * q ** .75

    lech = R @ P3((0, 1, 0))
    dx = lambda y: float(lech[0] / max(.4, lech[1]) * (y - hong[1]))
    nv_, nu_ = (26, 17) if muc > .8 else (9, 7)
    luoi = np.zeros((nv_, nu_, 3))
    for j, q in enumerate(np.linspace(0, 1, nv_)):
        y = y_duoi + (y_tren - y_duoi) * q
        w = nua(q)
        hang = []
        z0 = None
        for u in np.linspace(-1, 1, nu_):
            x = dx(y) + u * w
            z = truoc_san(N, x, y, .0045 if muc > .8 else .018, z0 if z0 is not None else .1)
            z0 = z
            if p.get('gay'):                                  # người già gầy: hằn xương sườn
                z += .008 * max(0, math.sin((y - cao_ghe) * 150 + abs(u) * 2.2)) * min(1, abs(u) * 2.5) * (q < .75) - .004
            hang.append((x, y, z))
        luoi[j] = hang
    for _ in range(2):
        luoi[1:-1, :, 2] = (luoi[:-2, :, 2] + 2 * luoi[1:-1, :, 2] + luoi[2:, :, 2]) / 4
    S.mat(luoi, da, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    # cổ: mặt da đi tiếp từ ngực trần lên dưới cằm thành một khối liền, thon dần thành cổ
    dinh = np.array([T((u * .070, .992, -.008 + .074 * math.sqrt(max(0.0, 1 - (u * .070 / .076) ** 2)))) for u in np.linspace(-1, 1, nu_)])
    co_ = []
    for t_ in np.linspace(0, 1, 9):
        m_ = t_ * t_ * (3 - 2 * t_)
        hang = luoi[-1] * (1 - m_) + dinh * m_
        hang[:, 1] = luoi[-1, :, 1] * (1 - t_) + dinh[:, 1] * t_
        co_.append(hang)
    S.mat(np.array(co_), da, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    zc = float(luoi[-1, nu_ // 2, 2])
    S.ong([T((0, .885, zc - .095)), T((0, .945, zc - .092)), T((0, .995, -.012))], [.080, .072, .070], da, canh=18, muot=4)
    if muc > .8:
        if p.get('gay'):
            S.ong([tuple(luoi[j, nu_ // 2] + (0, 0, .002)) for j in range(2, nv_ - 5, 3)], .007, da, canh=5, muot=3)
        else:
            m = luoi[int(nv_ * .72)]
            S.ong([tuple(m[i] + (0, -.012 * math.sin(PI * (i - 3) / (nu_ - 7)), .001)) for i in range(3, nu_ - 3)], .0032, tuple(np.array(da[:3]) * .8) + (1,), canh=4, muot=2)
        if p.get('bung'):
            z = truoc_san(N, dx(.45 + cao_ghe), .45 + cao_ghe, .006, .2)
            S.ep((dx(.45 + cao_ghe), .45 + cao_ghe, z), (.010, .014, .006), (150, 84, 58, 1), nu=8, nv=6)
    # nẹp: hai mép cổ, một mép vắt chéo xuống lòng
    for s in (-1, 1):
        cot = 0 if s < 0 else -1
        ve = [(luoi[j, cot][0] + s * .018, luoi[j, cot][1]) for j in range(0, nv_, max(1, nv_ // 7))] + [(luoi[-1, cot][0] - s * .004, y_tren + .028)]
        ds = duong_mat_truoc(N, ve[::-1], .014, 6)
        if s == p['cheo']:
            cuoi = (dx(y_duoi) - s * .03, y_duoi - .04), (dx(y_duoi) - s * .16, y_duoi - .14), (-s * .27, cao_ghe + .24)
            ds = ds + duong_mat_truoc(N, cuoi, .014, 6)[1:]
        rn = p.get('nep', (1.0, 1.0))[(s + 1) // 2]
        ruy(K, ds, (.052 * rn, .062 * rn, .05 * rn), VANG if lot is None else lot)
        K.ong(muot_z(duong_mat_truoc(N, [(x - s * .017, y) for x, y in ve[::-1]], .012, 5)), .0075, p.get('vien', SON_SAM), canh=6, muot=2)
    # nẹp vạt trên đùi
    if kieu in ('xep', 'co') and not p.get('goi'):
        s = p['cheo']
        ds = duong_mat_truoc(N, [(-s * .42, .14), (-s * .24, .19), (-s * .05, .17), (s * .14, .10), (s * .24, .055)], .010, 10)
        ruy(K, ds, (.035, .055, .04), VANG if lot is None else lot)
        K.ong(muot_z(duong_mat_truoc(N, [(-.52, .07), (-.30, .045), (0, .055), (.30, .045), (.52, .07)], .004, 10)), .012, ao, canh=7, muot=2)
    else:
        for s in (-1, 1):
            ruy(K, duong_mat_truoc(N, [(s * .31, .30), (s * .33, .16), (s * .34, .055)], .008, 10), .035, VANG if lot is None else lot)
        ruy(K, duong_mat_truoc(N, [(-.30, .06), (0, .04), (.30, .06)], .008, 12), .03, VANG_CU)
    # cổ tay áo: vành thếp, lòng ống sẫm
    for ty in p['tay']:
        vai, khuyu, co_tay, mieng, d = ty['_']
        K.ong(tron_doc(mieng + d * .004, d, .064, 24), .014, VANG if lot is None else lot, canh=8, muot=2)
        K.ong(tron_doc(mieng + d * .012, d, .048, 20), .010, LOT_VANG if lot is None else VANG, canh=6, muot=2)
        dy = ty['ru']
        if dy and muc > .8:
            mep = [mieng + (0, -.055, .0), mieng + d * .01 + (0, -.10, -.005), (khuyu + mieng) / 2 + (0, -dy * .86, .02), khuyu + (0, -.085, .03)]
            ruy(K, [tuple(q) for q in duong([tuple(x) for x in mep], 5)], .022, VANG if lot is None else lot)
    # cổ áo đỏ quanh cổ
    K.ong([T((math.sin(g) * .094, .912 - .030 * max(0, math.cos(g)) ** 2, -.012 + math.cos(g) * .096)) for g in np.linspace(PI * .42, PI * 1.58, 24)], .010, p.get('vien', SON_SAM), canh=6, muot=2)
    if p.get('vai_vang') is not None:                       # mảng vàng lật trên một vai
        s = p['vai_vang']
        if s:
            K.ep(T((s * .30, .865, -.03)), (.108, .07, .115), VANG, nu=20, nv=12, lan=-s * .55)
            K.ong([T((s * .22, .91, .07)), T((s * .31, .86, .095)), T((s * .40, .80, .05))], .010, VANG_SANG, canh=5, muot=5)
    if p.get('moc'):                                        # khoen móc cà sa trên ngực trái của tượng, dải thắt rủ
        z = truoc_san(N, dx(.74 + cao_ghe) + .165, .74 + cao_ghe, .020, .16)
        tam = np.array((dx(.74 + cao_ghe) + .165, .74 + cao_ghe, z))
        K.ong([tuple(tam + (math.cos(g) * .036, math.sin(g) * .036, 0)) for g in np.linspace(0, 2 * PI, 22)], .0105, VANG, canh=8, muot=2)
        K.ep(tuple(tam + (.006, .044, -.004)), (.020, .016, .012), VANG_CU, nu=10, nv=8)
        for lech_, dai_ in ((-.010, .16), (.024, .12)):
            ds = [(tam[0] + lech_ * q * 1.6, tam[1] - .034 - dai_ * q) for q in (0, .35, .7, 1.0)]
            ruy(K, duong_mat_truoc(N, ds, .016, 5), (.026, .034, .030), VANG_CU)
    return N, T, cao_ghe


def de_go(K, p):
    """Đế gỗ phẳng riêng: mặt sơn đen đỏ, kê trên hai thanh."""
    w, sau = p.get('de', (.74, .50))
    K.than([(0, .055, .08, w - .015, sau - .015, 9), (0, .075, .08, w, sau, 9), (0, .112, .08, w, sau, 9), (0, .12, .08, w - .012, sau - .012, 9)], GO_DO, nu=56, nv=8)
    K.than([(0, .121, .08, w - .06, sau - .06, 9), (0, .125, .08, w - .065, sau - .065, 9)], GO_DEN, nu=40, nv=3)
    for s in (-1, 1):
        K.than([(s * w * .68, 0, .08, .085, sau * .86, 8), (s * w * .68, .056, .08, .085, sau * .86, 8)], (92, 70, 62, 0), nu=24, nv=3)


# ---------- vật cầm, vật cưỡi ----------
def huou(K, tam, co=1.0):
    """Hươu vàng nằm gọn trong lòng, đầu ngẩng quay ra."""
    c = P3(tam)

    def q(x, y, z):
        return tuple(c + P3((x, y, z)) * co)

    N = Nan(q(-.26, -.20, -.16), q(.26, .34, .24), .0055 if K.muc > .8 else .01)
    N.bang = [HUOU]
    N.ong([q(-.13, -.03, -.02), q(.0, -.035, .02), q(.08, -.01, .05)], [.062 * co, .072 * co, .06 * co], HUOU, .02)
    N.ong([q(.07, .00, .05), q(.10, .10, .075), q(.10, .17, .085)], [.048 * co, .034 * co, .030 * co], HUOU, .03)
    N.cau(q(.10, .19, .09), (.043 * co, .040 * co, .040 * co), HUOU, .012)
    N.ong([q(.10, .185, .10), q(.11, .165, .165)], [.028 * co, .017 * co], HUOU, .016)
    N.cau(q(.111, .166, .172), (.012 * co, .010 * co, .008 * co), GO_DEN, .002)
    for s in (-1, 1):
        N.ong([q(.10 + s * .022, .215, .075), q(.10 + s * .058, .262, .06), q(.10 + s * .066, .285, .056)], [.015 * co, .012 * co, .004 * co], HUOU, .006, det=.6)
        N.cau(q(.10 + s * .030, .198, .120), (.0085 * co, .0085 * co, .006 * co), DEN, .001)
        N.ong([q(.07 + s * .02, -.04, .08), q(.03 + s * .04, -.10, .14), q(.08 + s * .035, -.16, .13)], [.026 * co, .019 * co, .012 * co], HUOU, .012)
        N.ong([q(-.11, -.06, s * .04), q(-.04, -.09, .11 + s * .02), q(-.13, -.14, .09)], [.032 * co, .020 * co, .012 * co], HUOU, .012)
        N.cau(q(.08 + s * .035, -.17, .135), (.016 * co, .014 * co, .018 * co), GO_DEN, .004)
    N.ong([q(-.17, -.01, -.03), q(-.20, .045, -.05)], [.022 * co, .008 * co], HUOU_SANG, .008)
    N.cau(q(.085, .06, .115), (.026 * co, .055 * co, .016 * co), HUOU_SANG, .006, son=True)
    v, n, c_, t = N.luoi(2600 if K.muc > .8 else 450)
    K.them_san(v, n, c_.astype(float), t)


def da_den(K, tam, r, so, mau=DA_DEN):
    """Khối đá lởm chởm làm chỗ ngồi."""
    rng = np.random.default_rng(so)
    he = rng.normal(size=(9, 3)) * 7
    ph = rng.random(9) * 6

    def noi_(D):
        s = 0
        for k in range(9):
            s = s + np.abs(np.sin(D @ he[k] + ph[k])) * (.06 / (1 + k * .35))
        return (s - .11) * min(r[0], .4) * 1.1

    K.ep(tam, r, mau, nu=44, nv=26, noi_=noi_)


def vat_cam(K, S, p, ten, tam, cao_ghe):
    c = P3(tam) + (0, cao_ghe, 0)
    if ten == 'kinh':                               # tập kinh dẹt
        K.than([(c[0], c[1] - .018, c[2], .095, .055, 8), (c[0], c[1] + .018, c[2], .095, .055, 8)], (214, 190, 140, 1), nu=28, nv=3)
        K.than([(c[0], c[1] + .018, c[2], .097, .057, 8), (c[0], c[1] + .03, c[2], .097, .057, 8)], VANG_CU, nu=28, nv=3)
    elif ten == 'hop':                              # hộp kinh dẹt sơn son viền thếp, đặt trên đùi
        for y0, y1, w_, h_, mau_ in ((-.022, .010, .125, .078, SON_SAM), (.010, .020, .130, .082, VANG_CU), (.020, .024, .108, .062, SON_SAM)):
            K.than([(c[0], c[1] + y0, c[2], w_, h_, 9), (c[0], c[1] + y1, c[2], w_, h_, 9)], mau_, nu=32, nv=3)
    elif ten == 'ngoc':
        S.ep(tuple(c), (.042, .042, .042), p.get('mau_ngoc', (190, 34, 22, 1)), nu=16, nv=12)
    elif ten == 'bat':                              # bát khất thực
        K.tien([(0, -.06), (.055, -.058), (.095, -.025), (.108, .02), (.10, .045), (.092, .05), (.09, .03), (0, .028)], tuple(c), (52, 30, 22, 1), seg=26)
        K.vong(tuple(c + (0, .047, 0)), .097, .097, .008, VANG_CU, n=30)
    elif ten == 'binh':                             # bình nước cổ cao
        K.tien([(0, 0), (.048, 0), (.072, .04), (.07, .085), (.028, .125), (.022, .17), (.034, .185), (0, .186)], tuple(c), (40, 92, 84, 1), seg=22)
        K.vong(tuple(c + (0, .045, 0)), .073, .073, .008, VANG, n=28)
    elif ten == 'chuoi':                            # tràng hạt
        vong = [(c[0] + math.sin(g) * .075, c[1] - .095 + math.cos(g) * .105, c[2] + .012 * math.sin(g * 2)) for g in np.linspace(0, 2 * PI, 27)]
        for q in vong[:-1]:
            K.ep(q, (.0135, .0135, .0135), (86, 40, 20, 1), nu=7, nv=5)
    elif ten == 'gay':                              # gậy tích trượng
        x, y, z = c
        K.ong([(x, .13, z + .02), (x, y, z), (x, y + .50, z - .03)], .018, (96, 52, 24, 1), canh=8, muot=5)
        K.ong(tron_doc((x, y + .55, z - .032), (0, 0, 1), .055, 20), .010, VANG, canh=6, muot=2)
        for s in (-1, 1):
            K.ong(tron_doc((x + s * .052, y + .51, z - .032), (0, 0, 1), .022, 12), .006, VANG_SANG, canh=5, muot=2)
        K.ep((x, y + .625, z - .034), (.018, .03, .018), VANG_SANG, nu=8, nv=6)
    elif ten == 'quat':                             # quạt lá
        K.ep(tuple(c + (0, .11, 0)), (.085, .11, .012), (178, 132, 66, 1), nu=24, nv=14, lan=.25)
        K.ong([tuple(c + (0, -.07, 0)), tuple(c + (0, .03, .004))], .012, (96, 52, 24, 1), canh=6, muot=4)
        for g in (-.6, 0, .6):
            K.ong([tuple(c + (0, .03, .014)), tuple(c + (math.sin(g) * .075, .11 + math.cos(g) * .085, .016))], .004, (110, 70, 30, 1), canh=4, muot=2)


def chan_tran(S, tam, huong, da, ben):
    """Bàn chân trần thò ra dưới gấu áo."""
    c, h = P3(tam), dv(P3(huong))
    a = dv(np.cross((0, 1, 0), h))
    S.ong([tuple(c - h * .07), tuple(c), tuple(c + h * .055)], [.042, .048, .045], da, canh=12, muot=6, det=1.0)
    for i in range(5):
        x = (i - 2) * .0205 * ben
        L = .052 - .0055 * i
        r = .0155 - .0016 * i
        S.ong([tuple(c + h * .045 + a * x + (0, -.008, 0)), tuple(c + h * (.055 + L) + a * x * 1.12 + (0, -.014, 0))], [r, r * .85], da, canh=8, muot=4)


def hai(K, tam, huong):
    """Hài mũi tròn."""
    c, h = P3(tam), dv(P3(huong))
    K.ong([tuple(c - h * .06), tuple(c + h * .02), tuple(c + h * .10)], [.056, .062, .036], (60, 24, 18, 1), canh=16, muot=6)
    K.ong([tuple(c - h * .05 + (0, .035, 0)), tuple(c + h * .04 + (0, .05, 0)), tuple(c + h * .11 + (0, .02, 0))], .011, VANG_CU, canh=5, muot=5)


# ---------- mười tám pho ----------
def tay(khuyu, co_tay, h, n, co=.2, cai=(0, 1, 0), an=False, ru=.13, k=1.08, an_tay=False, nam=0):
    return dict(khuyu=khuyu, co_tay=co_tay, h=h, n=n, co=co, cai=cai, an=an, ru=ru, k=k, an_tay=an_tay, nam=nam)


def nam_dam(S, tam, s, da, k=1.0):
    """Nắm tay đặt hờ trên gối: bốn ngón gập, đốt ra trước, ngón cái đè lên trên (s: -1 tay bên trái người xem)."""
    c = np.array(tam, float)
    o = lambda x, y, z: c + np.array((s * x, y, z)) * k
    S.ep(tuple(o(.012, 0, .004)), (.044 * k, .066 * k, .050 * k), da, nu=16, nv=12)
    for i in range(4):
        y = .040 - i * .028
        to = (.0172 - .0012 * i) * k
        S.ong([o(.032, y, .006), o(.018, y, .052), o(-.016, y - .004, .060), o(-.042, y - .006, .034), o(-.032, y - .006, .006)],
              [to * 1.15, to * 1.1, to, to * .9, to * .75], da, canh=10, muot=4)
    S.ong([o(.022, .046, -.012), o(.004, .072, .012), o(-.024, .070, .036), o(-.042, .054, .048)], [.026 * k, .021 * k, .017 * k, .012 * k], da, canh=10, muot=5)


def tren_dui(s, cong=.3, x=.33, y=.275, z=.24):
    """Tay úp trên đầu gối."""
    return tay((s * .43, .42, .01), (s * x, y, z), (-s * .12, -.38, .92), (0, -.95, -.35), co=cong, cai=(-s, 0, 0), ru=.14)


def trong_long(s, y=.25, z=.31):
    """Tay ngửa trong lòng."""
    return tay((s * .42, .41, .02), (s * .16, y, z), (-s, .05, .32), (0, 1, 0), co=.18, cai=(0, 0, 1), ru=.13)


def truoc_nguc(s, h=(0, 1, .1), n=None, co=.25, x=.14, y=.56, z=.24, an=False, cai=None):
    return tay((s * .42, .45, .09), (s * x, y, z), h, n or (-s, 0, .25), co=co, cai=cai or (-s * .2, 0, 1), an=an, ru=.16)


def mat_(da=0, **kw):
    d = dict(da=DA[da], moi=(176, 34, 24, 1), may=(28, 20, 16, 0), trang=(232, 226, 210, 1), den=(22, 16, 14, 0),
             rong=1.0, dai=1.0, ham=.96, ma=1.0, go_ma=.85, mui=.9, mieng=.82, cuoi=.25, mo_mat=.78, xech=.15, may_day=.72,
             tai_co=.72, tai_dai=1.04)
    d.update(kw)
    return d


def pho(so, mat, tays, chan='xep', ao=DO, lot=None, **kw):
    d = dict(so=so, mat=mat, tay=tays, chan=chan, ao=ao, lot=lot, lan=0.0, cui=0.0, van=0.0,
             dau=(0.0, 0.0, 0.0), nham=False, vat=[], cheo=-1)
    d.update(kw)
    return d


DS = [
    # 1 (Keo, ảnh la-han-cheo-04): xếp bằng chống gối phải, tay phải đặt trên gối, tay trái giữ hộp kinh trên đùi
    pho(1, mat_(0, rong=1.04, dai=1.10, ham=.95, ma=1.10, mat_rong=.036, mui=.92, mieng=.80, cuoi=.40, mo_mat=.82, xech=.30, may=(46, 24, 14, 0), moi=(178, 30, 20, 1),
                may_day=.92, tai_co=.80, tai_dai=1.08, cam=1.0, vuong=.5, go_ma=.75, tai_x=.139, tai_ap=.66),
        [tay((-.49, .50, .02), (-.39, .488, .222), (.14, -.22, .96), (1, -.1, -.12), co=.96, cai=(0, 1, 0), ru=.16, k=1.16, nam=1),
         tay((.44, .43, .03), (.27, .334, .25), (-.25, -.22, .94), (0, -.97, -.22), co=.34, cai=(-1, 0, 0), ru=.16, k=1.24)],
        chan='co', chan_cao=-1, goi=.37, moc=True, rong_v=.088, nep=(1.75, 1.15), cheo=1, dau=(.20, .07, 0), vat=[('hop', (.27, .262, .34))]),
    # 2 (Keo): ôm hươu vàng ngồi trên đá đen
    pho(2, mat_(2, ma=1.06, cuoi=.35, rong=1.02), [tay((-.43, .42, .06), (-.19, .30, .27), (.8, -.1, .6), (0, 1, .2), co=.35, cai=(0, 0, 1)),
                                                  tay((.43, .45, .10), (.20, .40, .33), (-.85, .1, .4), (-.2, -.5, -.8), co=.5, cai=(0, 1, 0))],
        chan='buong', huou=(.02, .36, .30), da=True),
    # 3 (Keo): nghiêng đầu, tay đưa sau tai, mắt nhắm, tay kia giữ tập kinh trên đùi
    pho(3, mat_(2, gia=.75, nhan=.55, may=(150, 140, 128, 0), cuoi=.75, rong=1.05, ma=1.1, dai=.96),
        [tay((-.40, .52, .12), (-.235, 1.03, .02), (.28, .95, -.1), (.95, -.25, .1), co=.35, cai=(0, .1, 1), ru=.17),
         tay((.43, .40, .05), (.24, .255, .30), (-.75, -.1, .65), (0, -1, 0), co=.15, cai=(-1, 0, 0))],
        chan='co', chan_cao=-1, nham=True, lan=.14, cui=.16, dau=(-.25, .16, .30), ao=DO_TUOI, vat=[('kinh', (.13, .20, .34))],
        chan_tran=[(-.25, .04, .46, (.1, 0, 1), -1)]),
    # 4 (Keo): ngồi trên khối bệ đỏ, chân buông, tay để gối
    pho(4, mat_(0, dai=1.06, ham=.92, mo_mat=.7), [tay((-.42, .42, .02), (-.23, .27, .30), (.05, -.35, .95), (0, -1, -.3), co=.25, cai=(1, 0, 0)),
                                                  truoc_nguc(1, h=(-.55, .5, .65), n=(-.5, -.3, -.6), co=.2, x=.11, y=.50, z=.27, cai=(0, 1, 0))],
        chan='buong', ghe=True, vai_vang=0, cheo=1),
    # 5 (Keo): xếp bằng, một tay nắm trước ngực
    pho(5, mat_(4, rong=.97, mui=.96, cuoi=.2), [tren_dui(-1, cong=.15), truoc_nguc(1, h=(-.5, .8, .1), n=(-.7, -.4, .5), co=.95, y=.55, z=.25)],
        vai_vang=-1, ao=DO_THAM, cheo=1),
    # 6: chắp tay trước ngực
    pho(6, mat_(2, rong=.95, dai=1.07, ham=.9, mo_mat=.5, cuoi=.1, xech=0),
        [truoc_nguc(-1, h=(.1, 1, .12), n=(1, 0, 0), co=.0, x=.034, y=.555, z=.28, cai=(0, 0, -1)),
         truoc_nguc(1, h=(-.1, 1, .12), n=(-1, 0, 0), co=.0, x=.034, y=.555, z=.28, cai=(0, 0, -1))], cui=.05, dau=(0, .08, 0)),
    # 7: lần tràng hạt
    pho(7, mat_(1, gia=.5, nhan=.4, rong=1.03, ham=1.05, mui=1.02, may=(96, 84, 72, 0), cuoi=0),
        [trong_long(-1, y=.25), truoc_nguc(1, h=(-.75, .35, .55), n=(-.2, .9, -.2), co=.7, x=.15, y=.52, z=.28, cai=(0, 1, 0))],
        ao=CAM, lot=VANG_CU, vat=[('chuoi', (.09, .53, .35))], dau=(.22, .02, 0), vai_vang=0),
    # 8: giơ viên ngọc, ngẩng nhìn
    pho(8, mat_(4, mo_mat=.95, cuoi=.6, rong=1.02, may_day=.9, xech=.35),
        [tren_dui(-1, cong=.4), tay((.50, .56, .08), (.40, .82, .24), (-.25, .85, .45), (-.35, .35, .85), co=.4, cai=(-1, 0, 0), ru=.20)],
        ao=DO_TUOI, vat=[('ngoc', (.355, .945, .285))], dau=(.32, -.16, -.06), chan='co', chan_cao=-1, cheo=1),
    # 9: chống cằm trầm ngâm, khuỷu tỳ gối dựng
    pho(9, mat_(0, gia=.35, nhan=.25, ma=.86, go_ma=1.05, dai=1.05, ham=.88, cuoi=-.15, mo_mat=.55, may_cau=.35),
        [tay((-.37, .53, .27), (-.17, .90, .20), (.45, .88, -.15), (.6, -.3, -.7), co=.6, cai=(0, 0, 1), ru=.11),
         tay((.40, .38, .10), (.02, .31, .33), (-1, 0, .15), (0, -1, 0), co=.2, cai=(0, 0, 1))],
        chan='co', chan_cao=-1, lan=.07, cui=.20, dau=(-.12, .10, .22), ao=DO_THAM, lot=VANG_CU),
    # 10: nâng bát khất thực
    pho(10, mat_(2, rong=1.06, ma=1.12, dai=.95, mieng=.9, cuoi=.35),
        [trong_long(-1, y=.27, z=.32), trong_long(1, y=.27, z=.32)], vat=[('bat', (0, .345, .36))], cui=.04, dau=(0, .10, 0), vai_vang=1),
    # 11: vị bụng lớn, cười, ngực bụng để trần
    pho(11, mat_(1, rong=1.10, ma=1.25, ham=1.12, dai=.94, mieng=1.12, cuoi=1.1, mo_mat=.42, mui=1.06, go_ma=1.1, tai_dai=1.12),
        [tren_dui(-1, cong=.2, x=.42, y=.27, z=.22), truoc_nguc(1, h=(-.2, .6, .75), n=(-.3, .8, -.5), co=.35, x=.36, y=.43, z=.31, cai=(-1, 0, 0))],
        bung=True, beo=1.18, vat=[('ngoc', (.335, .505, .36))], mau_ngoc=(224, 150, 40, 2), chan='co', chan_cao=1, ao=DO_TUOI, dau=(-.10, -.08, -.05),
        chan_tran=[(-.10, .09, .48, (1, 0, .5), -1)], de=(.76, .52)),
    # 12: vị già gầy, tay chỉ trời
    pho(12, mat_(3, gia=1.0, nhan=.9, ma=.62, go_ma=1.3, ham=.84, dai=1.10, rong=.94, may=(196, 188, 176, 0), may_day=1.15, may_cau=.7, cuoi=-.2, mui=1.1, mo_mat=.9),
        [trong_long(-1, y=.25), tay((.52, .70, .02), (.44, 1.02, .10), (-.05, 1, .05), (-.2, 0, 1), co=.75, cai=(-1, 0, 0), ru=.22)],
        gay=True, rong_v=.15, ho=True, ao=DO_THAM, lot=VANG_CU, dau=(.20, -.10, -.08)),
    # 13: đọc kinh, đầu cúi
    pho(13, mat_(0, dai=1.02, mo_mat=.34, cuoi=.15, rong=.98),
        [tay((-.44, .42, .08), (-.17, .40, .33), (.75, .25, .6), (.25, .9, -.3), co=.3, cai=(0, 0, 1)),
         tay((.44, .42, .08), (.17, .40, .33), (-.75, .25, .6), (-.25, .9, -.3), co=.3, cai=(0, 0, 1))],
        vat=[('kinh', (0, .455, .39))], cui=.13, dau=(0, .30, 0), ao=CAM, cheo=1),
    # 14: thuyết pháp, quay đầu, một tay đưa ra
    pho(14, mat_(4, mieng=.95, cuoi=.5, mo_mat=.92, xech=.4, mui=.98),
        [tren_dui(-1, cong=.35), tay((.52, .52, .10), (.48, .62, .34), (.25, .55, .8), (-.15, .75, -.45), co=.25, cai=(-1, 0, 0), an=True, ru=.18)],
        van=.16, dau=(.42, .0, 0), vai_vang=-1),
    # 15: chống gậy tích trượng, ngồi bệ chân buông
    pho(15, mat_(1, gia=.6, nhan=.5, may=(120, 108, 96, 0), rong=1.0, ham=1.08, may_cau=.3, cuoi=.05),
        [tay((-.47, .44, .05), (-.42, .50, .30), (.75, .05, .65), (.3, 0, -1), co=1.0, cai=(0, 1, 0), ru=.17),
         tay((.42, .42, .02), (.23, .27, .30), (-.05, -.35, .95), (0, -1, -.3), co=.25, cai=(-1, 0, 0))],
        chan='buong', ghe=True, vat=[('gay', (-.385, .50, .355))], ao=DO_THAM, dau=(-.18, .03, 0), cheo=1),
    # 16: hai tay giấu trong tay áo, mắt khép, nhập định
    pho(16, mat_(2, mo_mat=.2, cuoi=.2, ham=1.02, rong=1.02, dai=1.0),
        [tay((-.42, .40, .06), (-.035, .34, .30), (1, 0, .1), (0, 0, -1), co=.9, an_tay=True, ru=.15),
         tay((.42, .40, .06), (.035, .34, .30), (-1, 0, .1), (0, 0, -1), co=.9, an_tay=True, ru=.15)],
        nham=True, ao=DO_TUOI, vai_vang=1, dau=(0, .06, 0)),
    # 17: phe phẩy quạt, gối dựng, cười
    pho(17, mat_(3, cuoi=.85, ma=1.05, mui=1.08, mieng=1.0, may_day=.95, xech=.3, mo_mat=.7, rong=1.04),
        [tay((-.47, .40, -.02), (-.40, .20, .20), (-.15, -.75, .65), (0, -.6, -.8), co=.15, cai=(1, 0, 0)),
         tay((.47, .46, .10), (.30, .55, .33), (-.3, .9, .25), (-.2, -.2, 1), co=.9, cai=(-1, 0, 0), ru=.17)],
        chan='co', chan_cao=1, vat=[('quat', (.285, .645, .375))], lan=-.08, dau=(-.28, -.04, -.12), cheo=1,
        chan_tran=[(.25, .04, .46, (-.1, 0, 1), 1)]),
    # 18: cầm bình nước, trẻ
    pho(18, mat_(0, rong=.96, dai=.97, ham=.88, ma=1.08, mui=.84, mieng=.74, cuoi=.4, mo_mat=.9, may_day=.6),
        [trong_long(-1, y=.33, z=.30), tay((.44, .42, .08), (.14, .42, .31), (-.9, .05, .45), (-.4, 0, -1), co=.8, cai=(0, 1, 0))],
        vat=[('binh', (-.02, .345, .36))], ao=CAM, dau=(.14, .06, .10)),
]


def son_cu_lh(v, c):
    """Son then đỏ trầm, thếp vàng xỉn và mòn từng chỗ lộ nền son: pho đã thờ nhiều đời, không bóng đều như nhựa."""
    c = np.array(c, float)
    do_ = (c[:, 0] > 40) & (c[:, 1] < c[:, 0] * .36) & (c[:, 2] < c[:, 0] * .36)
    c[do_, :3] *= np.array((.76, .84, .90))
    vang = c[:, 3] == 2
    c[vang, :3] *= np.array((.84, .78, .70))
    mon = np.clip(np.sin(v[:, 0] * 19 + v[:, 1] * 31) * np.sin(v[:, 2] * 23 - v[:, 1] * 17) * 1.6 - .25, 0, .75)
    c[vang, :3] = c[vang, :3] * (1 - mon[vang, None]) + np.array((120, 46, 20)) * mon[vang, None]
    ban = np.clip(np.sin(v[:, 0] * 8.3 + v[:, 1] * 12.7) * np.sin(v[:, 2] * 10.1 + v[:, 1] * 6.9) + .25 * np.sin(v[:, 1] * 41 + v[:, 0] * 23), 0, 1)
    c[:, :3] *= (1 - .18 * ban)[:, None]
    return c


def muot_phap(n, c, t, lan=6):
    """Làm mềm pháp tuyến phần son đỏ: nước sơn bóng làm lộ từng mặt tam giác của khối nặn thành vệt loang."""
    n = np.array(n, float)
    do_ = (c[:, 0] > 40) & (c[:, 1] < c[:, 0] * .36) & (c[:, 2] < c[:, 0] * .36)
    e = np.concatenate([t[:, (0, 1)], t[:, (1, 2)], t[:, (2, 0)]])
    e = np.concatenate([e, e[:, ::-1]])
    e = e[do_[e[:, 0]] & do_[e[:, 1]]]
    for _ in range(lan):
        tong = n.copy()
        np.add.at(tong, e[:, 0], n[e[:, 1]])
        tong /= np.linalg.norm(tong, axis=1, keepdims=True) + 1e-9
        n[do_] = tong[do_]
    return n


def dung_mot(so, muc=1.0):
    p = copy.deepcopy(DS[so - 1])
    K, S = Khuon(muc), Khuon(muc)          # S: da mặt, tay, ngực giữ nét sạch
    K.nguyen = set()
    N, T, cao_ghe = than(K, S, p, muc)
    # ---- đầu ----
    v, n, c, t = dau_lh(p['mat'], p['nham'], 6200 if muc > .8 else 1100)
    quay, cui, lan_ = p['dau']
    R = xoay(quay, cui, lan_) @ xoay(0, p['cui'] * .5, p['lan'] * .6)
    goc = P3((0, -.19, -.03))
    v = (v - goc) * CO_DAU @ R.T
    n = dv(n @ R.T)
    v = v + P3(T((0, 1.012, -.016)))
    S.them_san(v, n, c, t)
    # ---- bàn tay ----
    for s, ty in zip((-1, 1), p['tay']):
        vai, khuyu, co_tay, mieng, d = ty['_']
        if ty['an_tay']:                      # tay giấu trong ống áo
            K.ep(tuple(co_tay + (s * .03, 0, 0)), (.085, .062, .07), p['ao'], nu=18, nv=12)
            continue
        h = dv(P3(ty['h']))
        goc_tay = co_tay - h * .004
        if ty['nam']:
            S.ong([tuple(mieng - d * .02), tuple(goc_tay + h * .04)], [.040, .030], p['mat']['da'], canh=12, muot=4)
            nam_dam(S, goc_tay + h * .075, s, p['mat']['da'], k=ty['k'] * .92)
            continue
        S.ong([tuple(mieng - d * .02), tuple(goc_tay + h * .015 * ty['k'])], [.040, .029], p['mat']['da'], canh=12, muot=4)
        ban_tay(S, tuple(goc_tay), tuple(h), ty['n'], p['mat']['da'], co=ty['co'], ben=ben_theo(h, ty['n'], ty['cai']), k=ty['k'], an=ty['an'],
                so_mat=1500 if muc > .8 else 320)
    for ten, tam in p['vat']:
        vat_cam(K, S, p, ten, tam, cao_ghe)
    if p.get('huou'):
        huou(K, P3(p['huou']) + (0, cao_ghe, 0), co=1.12)
    for x, y, z, h, ben in p.get('chan_tran', []):
        chan_tran(S, (x, y + .012, z), h, p['mat']['da'], ben)
    if p['chan'] == 'buong':
        for s in (-1, 1):
            hai(K, (s * .22, .05, .44), (s * .12, 0, 1))
    # ---- chỗ ngồi ----
    if p.get('da'):
        da_den(K, (0, .12, .02), (.47, .22, .33), so)
        da_den(K, (-.30, .06, .24), (.22, .15, .20), so + 50)
        da_den(K, (.34, .05, .26), (.20, .13, .18), so + 70)
        K.ep((.05, .11, .36), (.045, .03, .02), SON, nu=10, nv=8)
    elif p.get('ghe'):
        K.than([(0, 0, -.06, .42, .30, 7), (0, .27, -.06, .42, .30, 7), (0, .30, -.06, .40, .28, 7)], (150, 26, 18, 1), nu=48, nv=10)
        for y in (.035, .265):
            K.than([(0, y - .012, -.06, .428, .308, 7), (0, y + .012, -.06, .428, .308, 7)], VANG_CU, nu=48, nv=3, bit=(False, False))

    # ghép: đưa cả người lên mặt đế gỗ
    if muc > .8:
        K.gon(.6)
    else:
        K.gon(.7, bo_nho=.028, tu=24, nguyen=K.nguyen)
    v, n, c, t = K.xong()
    v = v + (0, NEN_DE, 0)
    D = Khuon(muc)
    de_go(D, p)
    ev, en, ec, et = D.xong()
    t = np.concatenate([t, et + len(v)])
    v, n, c = np.concatenate([v, ev]), np.concatenate([n, en]), np.concatenate([c, ec])
    v, n, c, t = lao_hoa(v, n, c, t, manh=.55)
    c = son_cu_lh(v, c)
    n = muot_phap(n, c, t)
    sv, sn, sc, st = S.xong()
    sv = sv + (0, NEN_DE, 0)
    return (np.concatenate([v, sv]).astype(np.float32), np.concatenate([n, sn]).astype(np.float32),
            np.concatenate([c, sc]).astype(np.float32), np.concatenate([t, st + len(v)]))


TEN = ['la_han_%02d' % i for i in range(1, 19)]
NHO = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.tuong')


def luu(so):
    os.makedirs(NHO, exist_ok=True)
    g, x = dung_mot(so, 1.0), dung_mot(so, .4)
    np.savez_compressed(os.path.join(NHO, TEN[so - 1] + '.npz'), **{f'{k}{i}': a for k, m in (('g', g), ('x', x)) for i, a in enumerate(m)})
    print(TEN[so - 1], 'gan', len(g[3]), 'mat; xa', len(x[3]), 'mat', flush=True)


def doc(so):
    z = np.load(os.path.join(NHO, TEN[so - 1] + '.npz'))
    return tuple(tuple(z[f'{k}{i}'] for i in range(4)) for k in ('g', 'x'))


if __name__ == '__main__':
    import xem_tuong
    if len(sys.argv) > 2 and sys.argv[1] == 'xem':
        for so in ([int(a) for a in sys.argv[3:]] or [1]):
            m = dung_mot(so)
            print(TEN[so - 1], len(m[0]), 'dinh', len(m[3]), 'mat', flush=True)
            xem_tuong.ve([m], goc=(0, 40, 90), cao=800, khung=(-.86, -.03, .86, 1.9), nghieng=8).save(os.path.join(sys.argv[2], 'lh_%02d.png' % so))
    else:
        for so in ([int(a) for a in sys.argv[1:] if a.isdigit()] or ([] if 'goi' in sys.argv else list(range(1, 19)))):
            luu(so)
        if all(os.path.exists(os.path.join(NHO, t + '.npz')) for t in TEN):
            for ten_goi, ds in (('chua-la-han', range(1, 11)), ('chua-la-han-tb', range(11, 19))):
                goi([(TEN[so - 1], *doc(so)) for so in ds], ten_goi)
