# Mười vị Thập điện Diêm vương chùa Keo: ngồi ngai tựa cao, mũ trụ đỏ viền vàng có chữ 王, mặt ngà hồng, râu ba chòm,
# áo bào đỏ tay rộng, vân kiên thếp vàng, bệ đỏ. 01-05 là một dãy, 06-10 dãy đối diện (theo hai ảnh Võ Văn Tường, chỉ đối chiếu).
# Gốc y = 0 là mặt bệ đặt tượng, tượng nhìn +z, cao chừng 1.7. Số đo: y = (645 - py) / 303, x = (px - 828) / 303 trên ảnh phóng 1,5.
#   python tuong_thap_dien.py            ghi art/3d/chua-thap-dien.bin và -nhe.bin
#   python tuong_thap_dien.py xem THU [số...]   dựng và vẽ thử vào thư mục THU
import math, os, sys
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tuong_mat
import tuong
from tuong_cd import dv
from tuong_ve import Khuon, lao_hoa, thua, goi, SON, SON_SAM, VANG, VANG_SANG, VANG_CU
from tuong_phu_dieu import hoa, ban_tay

PI = math.pi
DA = (228, 186, 142, 1)          # ngà hồng
RAU = (60, 55, 52, 0)
GIAY = (226, 212, 178, 1)
AO = (170, 24, 18, 1)
GO = (70, 34, 28, 1)             # ngai sơn cánh gián sẫm
GO_SAM = (46, 22, 18, 1)
HIA = (24, 18, 18, 1)

# mỗi vị một mặt; mu: 'cao' (chữ 王) hay 'thap' (hoa); tay: thế tay theo đúng pho trong hàng; dau_ngai: đầu ngai thếp vàng
VI = [
    dict(ten='thap_dien_01', mu='thap', tay='vat_giay', dau_ngai=True, mat=dict(rong=.95, dai=.98, ma=1.08, go_ma=.9, mo_mat=.82, mui=.95, mieng=.88, cuoi=.1, gia=.3)),
    dict(ten='thap_dien_02', mu='cao', tay='ngoc_goi', mat=dict(rong=.92, dai=1.04, ham=.9, mo_mat=.9, mui=1.02, mieng=.84, xech=.3, may_day=.8)),
    dict(ten='thap_dien_03', mu='cao', tay='chap', mat=dict(rong=.98, dai=1.0, ma=1.14, ham=1.1, mo_mat=.74, mui=.96, mieng=.92, cuoi=.25)),
    dict(ten='thap_dien_04', mu='cao', tay='hai_goi_giay', mat=dict(rong=.93, dai=1.02, go_ma=1.2, ma=.92, mo_mat=.86, mui=1.08, mieng=.9, gia=.4, nhan=.2)),
    dict(ten='thap_dien_05', mu='cao', tay='chap', mat=dict(rong=.97, dai=.96, ma=1.05, ham=1.04, mo_mat=.95, mui=.92, mieng=.96, xech=.15)),
    dict(ten='thap_dien_06', mu='cao', tay='cuon', mat=dict(rong=.94, dai=1.0, ma=1.0, mo_mat=.8, mui=1.0, mieng=.86, may_day=.9, gia=.2)),
    dict(ten='thap_dien_07', mu='thap', tay='goi_bung', dau_ngai=True, mat=dict(rong=.9, dai=1.05, ham=.88, go_ma=1.15, mo_mat=.92, mui=1.1, mieng=.82, gia=.55, nhan=.35)),
    dict(ten='thap_dien_08', mu='cao', tay='goi_giay', mat=dict(rong=.96, dai=.97, ma=1.1, ham=1.05, mo_mat=.78, mui=.94, mieng=.9, cuoi=.3)),
    dict(ten='thap_dien_09', mu='cao', tay='goi_the', mat=dict(rong=.93, dai=1.03, ma=.96, mo_mat=.9, mui=1.05, mieng=.86, xech=.45, may_day=1.1)),
    dict(ten='thap_dien_10', mu='cao', tay='hai_goi', mat=dict(rong=1.0, dai=.98, ma=1.06, ham=1.14, go_ma=1.05, mo_mat=.86, mui=1.02, mieng=.94, gia=.25)),
]

CHO_DAU = np.array((0, 1.373, -.015))


def dau_(vi, so_mat=4600):
    """Đầu (gần) của một vị, kèm râu ba chòm."""
    v, n, c, t = tuong_mat.dau(da=DA, moi=(160, 40, 30, 1), may=(30, 22, 18, 0), ria=None, rau=None, may_cau=0, so_mat=so_mat, lan=.0042,
                               tai_co=.72, day_moi=.9, **vi['mat'])
    v = v + CHO_DAU
    H = Khuon()
    lech = (int(vi['ten'][-2:]) % 3 - 1) * .006
    d = vi['mat'].get('dai', 1.0)
    my = -.086 * d
    o = CHO_DAU
    for s in (-1, 1):                                           # hai chòm ria mảnh buông quá cằm
        for i in range(3):
            du = i * .0045
            H.ong([tuple(o + p) for p in ((s * .004, my + .017, .160), (s * .036, my + .014 - du * .3, .151), (s * (.058 + du), my - .012, .139),
                                          (s * (.067 + du), my - .062 - du, .128), (s * (.063 + du + lech), my - .112 - du * 2, .122))],
                  [.0030, .0042, .0038, .0026, .0006], RAU, canh=5, muot=4)
    for i in range(-2, 3):                                      # chòm cằm dài tới ngực
        x = i * .0075
        H.ong([tuple(o + p) for p in ((x, -.137 * d + .004, .112 - abs(i) * .004), (x * 1.3, -.185 * d, .132), (x * 1.0 + lech, -.255, .124),
                                      (x * .4 + lech * 1.6, -.318 - .012 * (2 - abs(i)), .124))], [.0048, .0062, .0045, .0008], RAU, canh=5, muot=4)
    hv, hn, hc, ht = H.xong()
    return (np.concatenate([v, hv]), np.concatenate([n, hn]), np.concatenate([c, hc]), np.concatenate([t, ht + len(v)]))


# ---------- mũ trụ ----------
def mu(K, kieu):
    cz, y0 = -.022, 1.468
    cao = .232 if kieu == 'cao' else .17
    r0, r1 = .158, .170
    rz = 1.08
    y1 = y0 + cao
    K.than([(0, y0, cz, r0, r0 * rz, 2), (0, y0 + cao * .5, cz, (r0 + r1) / 2, (r0 + r1) / 2 * rz, 2), (0, y1, cz - .004, r1, r1 * rz, 2),
            (0, y1 + .012, cz - .004, r1 * .86, r1 * rz * .86, 2), (0, y1 + .014, cz - .004, .02, .02, 2)], SON, nu=34, nv=9, bit=(False, True))

    def vong(y, r, d, mau):
        K.ong([(math.sin(a) * r, y, cz + math.cos(a) * r * rz) for a in np.linspace(-PI, PI, 30)], d, mau, canh=6, muot=2)

    def be_mat(a, y, them=0.0):
        r = r0 + (r1 - r0) * (y - y0) / cao + them
        return np.array((math.sin(a) * r, y, cz + math.cos(a) * r * rz))

    vong(y0 + .008, r0 + .004, .013, VANG)
    vong(y0 + .052, r0 + .008, .008, VANG_CU)
    vong(y1 - .006, r1 + .002, .011, VANG)
    if kieu == 'cao':
        vong(y1 - .045, r1 - .001, .006, VANG_CU)
        for a in (-2.7, -1.9, -1.1, -.50, .50, 1.1, 1.9, 2.7):          # nẹp đứng
            K.ong([tuple(be_mat(a, y, .004)) for y in (y0 + .06, y0 + .12, y1 - .012)], .0065, VANG, canh=5, muot=2)
        for a in (-1.5, -.8, .8, 1.5, 3.14):
            K.xoan(be_mat(a, y0 + .11, .004), (math.sin(a), 0, math.cos(a)), (0, 1, 0), .032, .0075, VANG_CU, chieu=1 if a > 0 else -1)
        # ô chữ 王 nổi trước trán
        cy, w, h = y0 + .129, .052, .055
        K.mat(np.array([[be_mat(a, y, .006) for a in np.linspace(-.40, .40, 9)] for y in np.linspace(cy - h - .004, cy + h + .004, 5)]), SON_SAM,
              ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
        f = lambda x, y: tuple(be_mat(math.asin(max(-1, min(1, x / r1))), y, .013))
        K.ong([f(-w - .012, cy - h), f(0, cy - h), f(w + .012, cy - h), f(w + .012, cy), f(w + .012, cy + h), f(0, cy + h), f(-w - .012, cy + h), f(-w - .012, cy), f(-w - .012, cy - h)],
              .0062, VANG, canh=5, muot=2)
        for dy, ww in ((.034, w * .74), (0, w * .62), (-.034, w * .86)):        # ba nét ngang
            K.ong([f(-ww, cy + dy), f(0, cy + dy), f(ww, cy + dy)], .0080, VANG_SANG, canh=6, muot=3)
        K.ong([f(0, cy + .034), f(0, cy), f(0, cy - .034)], .0080, VANG_SANG, canh=6, muot=3)      # nét sổ
        for a in (-.66, .66):
            hoa(K, tuple(be_mat(a, y0 + .03, .012)), .022, huong=(math.sin(a), 0, math.cos(a)), canh_=6)
    else:
        for a in np.linspace(-PI, PI, 11)[:-1]:
            hoa(K, tuple(be_mat(a, y0 + .10, .004)), .036, huong=(math.sin(a), 0, math.cos(a)), mau=VANG_CU if int(a * 3) % 2 else VANG, canh_=6)
        vong(y0 + .145, r1 - .004, .006, VANG_CU)
        hoa(K, tuple(be_mat(0, y0 + .10, .014)), .052, huong=(0, 0, 1))


# ---------- ngai ----------
def ngai(K, dau_vang):
    mau_dau = VANG if dau_vang else GO
    # lưng tựa: ván cao có gờ dọc
    def van(u, v_, them=0.0):
        x = (u * 2 - 1) * (.255 + .035 * v_ ** 2)
        y = .45 + .87 * v_
        z = -.225 - .045 * v_ + .012 * abs(math.sin(u * PI * 7)) + them
        return np.array((x, y, z))

    for z_, ra, mau in ((0.0, 1.0, GO), (-.045, -1.0, GO_SAM)):
        K.mat(np.array([[van(u, v_, z_) for u in np.linspace(0, 1, 29)] for v_ in np.linspace(0, 1, 7)]), mau, ra=lambda q, ra=ra: np.broadcast_to((0, 0, ra), q.shape))
    for u in (0.0, .2, .8, 1.0):
        K.ong([tuple(van(u, v_, .012)) for v_ in (0, .35, .7, 1)], .018, GO_SAM, canh=7, muot=3)
    # tay vịn trên cùng, hai đầu cuộn
    K.ong([(-.30, 1.325, -.265), (-.16, 1.345, -.27), (0, 1.355, -.272), (.16, 1.345, -.27), (.30, 1.325, -.265)], .036, GO, canh=10, muot=4)
    for s in (-1, 1):
        K.ong([(s * .27, 1.33, -.262), (s * .345, 1.335, -.255), (s * .385, 1.30, -.25), (s * .37, 1.255, -.248), (s * .33, 1.255, -.248), (s * .325, 1.285, -.248), (s * .345, 1.295, -.248)],
              [.036, .040, .038, .030, .022, .016, .012], mau_dau, canh=10, muot=5)
        if dau_vang:
            K.xoan((s * .36, 1.30, -.215), (0, 0, 1), (s, .4, 0), .045, .012, VANG_SANG, chieu=-s)
        # trụ sau, trụ trước, tay ngai, đầu tay cuộn
        K.ong([(s * .305, .06, -.25), (s * .30, .8, -.262), (s * .30, 1.31, -.265)], .030, GO_SAM, canh=8, muot=3)
        K.ong([(s * .325, .06, .075), (s * .33, .65, .075)], .030, GO_SAM, canh=8, muot=2)
        K.ong([(s * .305, .685, -.25), (s * .34, .665, -.10), (s * .345, .65, .07), (s * .36, .655, .125), (s * .352, .62, .14), (s * .335, .615, .115)],
              [.028, .030, .034, .032, .022, .012], mau_dau, canh=9, muot=5)
        K.ong([(s * .325, .50, -.24), (s * .33, .48, .07)], .018, GO, canh=7, muot=2)
    K.than([(0, .40, -.085, .31, .175, 6), (0, .47, -.085, .31, .175, 6)], GO, nu=28, nv=3)


# ---------- thân áo, vân kiên, chân, bệ ----------
def than(K, vi):
    def mau_than(G, T_, P):
        x, y = P[:, :, 0].ravel(), P[:, :, 1].ravel()
        col = np.empty((y.size, 4))
        col[:] = AO
        col[(np.cos(G.ravel()) > .3) & (np.abs(x) < .105) & (y < .99) & (y > .66)] = VANG_CU
        return col

    K.than([(0, .50, -.06, .215, .15, 2.6), (0, .66, -.055, .20, .14, 2.4), (0, .82, -.06, .215, .145, 2.4), (0, .98, -.065, .23, .135, 2.5),
            (0, 1.08, -.065, .21, .115, 2.5), (0, 1.14, -.06, .10, .09, 2.0)], AO, nu=48, nv=30, ham_mau=mau_than)
    # giáp bụng: ô trám thếp nổi
    for j in range(4):
        y = .72 + .055 * j
        for i in range(-2, 3):
            x = i * .042 + (.021 if j % 2 else 0)
            if abs(x) > .09:
                continue
            K.ong([(x - .02, y, .092), (x, y + .025, .096), (x + .02, y, .092), (x, y - .025, .096), (x - .02, y, .092)], .0050, VANG, canh=4, muot=1)
    # đai
    K.ong([(math.sin(a) * .212, .675 - .012 * max(0, math.cos(a)), -.055 + math.cos(a) * .158) for a in np.linspace(-PI, PI, 34)], .026, VANG_CU, canh=8, muot=2)
    for a in (-1.0, -.55, 0, .55, 1.0):
        K.ep((math.sin(a) * .232, .664, -.055 + math.cos(a) * .18), (.022, .020, .014), VANG_SANG, nu=8, nv=5, quay=a)
    # cổ áo đỏ viền vàng
    K.than([(0, 1.085, -.045, .115, .112, 2), (0, 1.155, -.04, .092, .095, 2)], SON_SAM, nu=28, nv=3, bit=(False, False))
    K.ong([(math.sin(a) * .093, 1.157 - .018 * max(0, math.cos(a)) ** 3, -.04 + math.cos(a) * .096) for a in np.linspace(-PI, PI, 30)], .008, VANG, canh=5, muot=2)

    # vân kiên: tấm phủ vai thếp vàng ngả nâu, mép lượn
    def vk(u, v_, them=0.0):
        a = (u * 2 - 1) * PI
        song = .022 * math.cos(a * 8) * v_ ** 3
        y = 1.135 - (.155 + .06 * max(0, math.cos(a)) ** 2) * v_ ** 1.5 - song - .03 * math.sin(a) ** 2 * v_
        rx = .095 + .205 * math.sin(v_ * PI / 2) ** .8 + them
        rz = .095 + .08 * math.sin(v_ * PI / 2) + them
        return np.array((math.sin(a) * rx, y, -.055 + math.cos(a) * rz))

    K.mat(np.array([[vk(u, v_) for u in np.linspace(0, 1, 49)] for v_ in np.linspace(0, 1, 8)]), VANG_CU, ra=lambda q: q - np.array((0, .8, -.055)))
    K.ong([tuple(vk(u, 1, .004)) for u in np.linspace(0, 1, 49)], .0105, VANG, canh=5, muot=2)
    K.ong([tuple(vk(u, .72, .007)) for u in np.linspace(0, 1, 33)], .0050, VANG, canh=4, muot=2)
    hoa(K, tuple(vk(.5, .62, .016)), .062, huong=(0, .35, 1), mau=VANG, loi=VANG_CU)
    for u in (.30, .70, .40, .60):
        p = vk(u, .60 + (.12 if u in (.40, .60) else 0), .008)
        K.xoan(p, dv(p - np.array((0, .9, -.06))), (1 if u > .5 else -1, -.4, 0), .030, .0085, VANG_SANG, chieu=1 if u < .5 else -1)

    # đùi, ống chân trong áo
    for s in (-1, 1):
        K.ong([(s * .11, .56, -.06), (s * .17, .555, .09), (s * .185, .545, .20)], [.105, .10, .092], AO, canh=16, muot=5)

        def vay(G, T_, s=s):
            return .016 * np.sin(G * 6 + s) * (1 - T_) ** .8 + .006 * np.sin(G * 13) * (1 - T_)

        K.than([(s * .20, .13, .235, .135, .095, 2.4), (s * .19, .22, .225, .112, .082, 2.2), (s * .185, .40, .215, .098, .084, 2.2), (s * .185, .53, .20, .105, .10, 2.1), (s * .18, .635, .17, .06, .07, 2.0)],
               AO, nu=36, nv=14, noi_=vay)
        K.ong([(s * .30, .52, .19), (s * .315, .34, .245), (s * .325, .15, .265)], .008, VANG_CU, canh=5, muot=4)
    # vạt giữa, dải vàng buông
    def vat(u, v_, them=0.0):
        x = (u * 2 - 1) * (.085 + .075 * v_)
        y = .655 - .52 * v_ - .03 * (1 - (u * 2 - 1) ** 2) * v_ ** 4
        z = .10 + .17 * min(1, v_ * 2.2) + .02 * v_ + .012 * math.sin(u * 12) * v_ + them
        return np.array((x, y, z))

    K.mat(np.array([[vat(u, v_) for u in np.linspace(0, 1, 13)] for v_ in np.linspace(0, 1, 11)]), AO, ra=lambda q: np.broadcast_to((0, 0, 1.0), q.shape))
    K.ong([tuple(vat(0, v_, .006)) for v_ in np.linspace(0, 1, 7)] + [tuple(vat(u, 1, .006)) for u in np.linspace(.1, .9, 5)] + [tuple(vat(1, v_, .006)) for v_ in np.linspace(1, 0, 7)],
          .0085, VANG_CU, canh=5, muot=2)
    for u, rong, mau in ((.5, .052, VANG), (.24, .022, VANG_CU), (.76, .022, VANG_CU)):
        K.dai_lua([tuple(vat(u, v_, .016)) for v_ in (0, .2, .45, .7, .94)], (rong, rong * 1.15), mau, vien=VANG_SANG if u == .5 else None, nv=14, nu=3, r_vien=.0045)
    # hia đen viền đỏ
    for s in (-1, 1):
        K.than([(s * .20, .092, .30, .072, .10, 3), (s * .20, .128, .30, .074, .102, 2.6), (s * .20, .17, .275, .055, .065, 2.2), (s * .20, .19, .26, .02, .03, 2)], HIA, nu=20, nv=8)
        K.ep((s * .20, .122, .383), (.052, .036, .032), SON, nu=12, nv=8)
        K.ong([(s * .20 - .07, .105, .345), (s * .20, .10, .405), (s * .20 + .07, .105, .345)], .008, SON, canh=5, muot=4)
    # bệ chữ nhật đỏ
    K.than([(0, 0, .045, .365, .335, 14), (0, .022, .045, .365, .335, 14), (0, .03, .045, .34, .31, 14), (0, .065, .045, .34, .31, 14), (0, .072, .045, .36, .33, 14), (0, .092, .045, .36, .33, 14)],
           SON, nu=56, nv=12)


# ---------- tay và vật cầm ----------
def tay(K, S, kieu):
    gan = S.muc > .8

    def ban(co_tay, huong, phap, s, co=.25, k=1.12):
        ban_tay(S, co_tay, huong, phap, DA, co=co, ben=-s, k=k, so_mat=600 if gan else 160)

    def ong_tay(s, khuyu, co_tay, rong=True):
        vai = np.array((s * .205, 1.035, -.065))
        khuyu, co_tay = np.array(khuyu), np.array(co_tay)
        K.ong([tuple(vai), tuple((vai + khuyu) / 2 + np.array((s * .02, 0, 0))), tuple(khuyu)], [.075, .082, .085], AO, canh=16, muot=6)
        d = co_tay - khuyu
        K.ong([tuple(khuyu), tuple(khuyu + d * .5), tuple(khuyu + d * .93)], [.085, .078, .066], AO, canh=16, muot=6)
        t = dv(d)
        a = dv(np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0)))
        b = np.cross(t, a)
        mieng = khuyu + d * .93
        K.ong([tuple(mieng + (a * math.cos(g) + b * math.sin(g)) * .064) for g in np.linspace(0, 2 * PI, 18)], .012, VANG_CU, canh=6, muot=2)
        if rong:                                                    # ống áo rộng rủ xuống bên đùi
            dinh = khuyu + np.array((s * .015, -.02, 0))

            def ao(u, v_, khuyu=khuyu, mieng=mieng, dinh=dinh, s=s):
                tren = dinh * (1 - u) + (mieng + np.array((0, -.045, 0))) * u
                duoi = np.array((s * (.30 - .02 * u), .42 - .02 * math.sin(u * PI), -.09 + .30 * u))
                p = tren * (1 - v_) + duoi * v_
                return p + np.array((s * (.035 * math.sin(PI * v_) + .012 * math.sin(u * 13) * v_), 0, 0))

            luoi_ = np.array([[ao(u, v_) for u in np.linspace(0, 1, 11)] for v_ in np.linspace(0, 1, 9)])
            for lech, ra, mau in ((s * .006, s, AO), (-s * .012, -s, SON_SAM)):
                K.mat(luoi_ + np.array((lech, 0, 0)), mau, ra=lambda q, ra=ra: np.broadcast_to((ra, 0, .3), q.shape))
            vien = [tuple(ao(u, 1) + np.array((s * .008, 0, 0))) for u in np.linspace(0, 1, 9)] + [tuple(ao(1, v_) + np.array((s * .008, 0, 0))) for v_ in np.linspace(.85, .1, 5)]
            K.ong(vien, .010, VANG_CU, canh=5, muot=2)
            K.ong([tuple(ao(u, .78) + np.array((s * .014, 0, 0))) for u in np.linspace(.08, .9, 7)], .0048, VANG_CU, canh=4, muot=2)

    def giay(tam, w=.085, h=.12, nghieng=(0, .6, .8), mau=GIAY):
        """Tờ giấy, mặt quay theo nghieng."""
        n = dv(nghieng)
        u = dv(np.cross((0, 1, 0), n))
        v_ = np.cross(n, u)
        c = np.array(tam)
        for z, ra in ((.007, 1), (-.007, -1)):
            S.mat(np.array([[c + u * a * w / 2 + v_ * b * h / 2 + n * z for a in np.linspace(-1, 1, 3)] for b in np.linspace(-1, 1, 3)]), mau,
                  ra=lambda q, ra=ra: np.broadcast_to(n * ra, q.shape))
        S.ong([tuple(c + u * a * w / 2 + v_ * b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], .0068, mau, canh=4, muot=1)

    def goi(s, vat=False):
        """Tay đặt trên gối."""
        co_tay = (s * .215, .665, .115)
        ong_tay(s, (s * .305, .755, -.035), co_tay)
        ban(co_tay, (-s * .08, -.42, .9), (0, -.9, -.42), s, co=.3 if vat else .18)

    if kieu == 'chap':                              # hai tay chắp trong tay áo trước bụng
        for s in (-1, 1):
            ong_tay(s, (s * .31, .755, .0), (s * .06, .775, .17))
        K.ep((0, .775, .175), (.115, .09, .09), AO, nu=24, nv=14)
        K.ong([(-.115, .80, .21), (-.05, .845, .245), (0, .852, .255), (.05, .845, .245), (.115, .80, .21)], .013, VANG, canh=6, muot=4)
        K.dai_lua([(0, .835, .262), (0, .75, .285), (0, .66, .29), (0, .555, .292)], (.105, .085), SON_SAM, vien=VANG, nv=14, nu=5)
        hoa(K, (0, .745, .302), .030, huong=(0, 0, 1), canh_=6)
    elif kieu == 'cuon':                            # hai tay nâng cuộn giấy trắng trước ngực
        ong_tay(-1, (-.305, .745, .0), (-.105, .775, .17))
        ong_tay(1, (.305, .745, .0), (.085, .76, .175))
        a_, b_ = np.array((-.10, .75, .215)), np.array((.005, .965, .19))
        S.ong([tuple(a_), tuple((a_ + b_) / 2), tuple(b_)], .031, GIAY, canh=12, muot=4)
        S.ong([tuple(a_ * .62 + b_ * .38), tuple(a_ * .56 + b_ * .44)], .0335, SON, canh=10, muot=2)
        ban((-.11, .775, .165), (.9, .15, .4), (.2, .1, -1), -1, co=.75)
        ban((.07, .765, .17), (-.9, .35, .25), (-.15, 0, -1), 1, co=.75)
    elif kieu == 'vat_giay':                        # pho 1: tay phải cầm vật nhỏ trước ngực, tay trái cầm tờ giấy trên gối
        ong_tay(-1, (-.31, .74, -.02), (-.15, .80, .16))
        ban((-.15, .80, .16), (.55, .6, .55), (.3, -.2, -1), -1, co=.6)
        S.ep((-.075, .885, .215), (.028, .040, .022), GIAY, nu=10, nv=8)
        goi(1, vat=True)
        giay((.215, .565, .285), nghieng=(0, .35, 1))
    elif kieu == 'ngoc_goi':                        # pho 2: tay phải cầm vật thếp trước bụng, tay trái đặt gối
        ong_tay(-1, (-.31, .745, -.02), (-.17, .755, .16))
        ban((-.17, .755, .16), (.5, .45, .7), (.5, -.3, -.8), -1, co=.75)
        S.ong([(-.10, .77, .235), (-.085, .86, .235), (-.10, .93, .225), (-.13, .945, .22)], [.020, .026, .020, .010], VANG, canh=8, muot=5)
        S.ep((-.082, .872, .243), (.034, .030, .026), VANG_SANG, nu=10, nv=8)
        goi(1)
    elif kieu == 'goi_bung':                        # pho 7: tay phải đặt gối, tay trái cầm vật ở bụng
        goi(-1)
        ong_tay(1, (.31, .745, -.02), (.16, .745, .16))
        ban((.16, .745, .16), (-.75, .25, .6), (-.2, .1, -1), 1, co=.75)
        S.ong([(.068, .72, .22), (.07, .82, .22)], [.026, .018], VANG, canh=10, muot=3)
        S.ep((.07, .838, .22), .027, VANG_SANG, nu=10, nv=8)
    elif kieu == 'hai_goi_giay':                    # pho 4
        goi(-1, vat=True)
        S.ep((-.212, .60, .265), (.022, .026, .022), VANG_CU, nu=8, nv=6)
        goi(1, vat=True)
        giay((.215, .565, .29), nghieng=(0, .35, 1))
    elif kieu == 'goi_giay':                        # pho 8
        goi(-1)
        goi(1, vat=True)
        giay((.20, .555, .29), w=.095, h=.13, nghieng=(-.1, .3, 1))
    elif kieu == 'goi_the':                         # pho 9: tay trái giữ thẻ đỏ dựng đứng trên gối
        goi(-1)
        ong_tay(1, (.305, .745, -.03), (.235, .685, .13))
        ban((.235, .69, .135), (-.35, -.1, .93), (-1, 0, -.3), 1, co=.9)
        S.than([(.20, .60, .25, .030, .018, 5), (.20, .82, .25, .030, .018, 5), (.20, .875, .25, .024, .016, 2.6), (.20, .89, .25, .008, .008, 2)], SON, nu=16, nv=8)
        for y in (.615, .80):
            S.ong([(.20 + math.sin(g) * .033, y, .25 + math.cos(g) * .021) for g in np.linspace(0, 2 * PI, 14)], .006, VANG, canh=4, muot=2)
    else:                                           # 'hai_goi'
        goi(-1)
        goi(1)


def khuon_vi(vi, muc):
    K, S = Khuon(muc), Khuon(muc)        # S: tay, vật cầm giữ nét sạch
    than(K, vi)
    ngai(K, vi.get('dau_ngai', False))
    mu(K, vi['mu'])
    tay(K, S, vi['tay'])
    return K, S


def ghep(*ds):
    nv, T_ = 0, []
    for v, n, c, t in ds:
        T_.append(t + nv)
        nv += len(v)
    return tuple(np.concatenate([d[i] for d in ds]) for i in range(3)) + (np.concatenate(T_),)


def dung(vi, muc=1.0, dau=None):
    dau = dau or dau_(vi)
    K, S = khuon_vi(vi, muc)
    if muc > .8:
        K.gon(.62, tu=60)
        dau_m = dau
    else:
        K.gon(.72, bo_nho=.04, tu=24)
        dau_m = thua(*dau, 1400)
    return ghep(lao_hoa(*K.xong(), manh=.6), S.xong(), dau_m)


if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'xem':
        import xem_tuong
        thu = sys.argv[2]
        for i in [int(a) for a in sys.argv[3:]] or range(1, 11):
            m = dung(VI[i - 1])
            print(i, len(m[0]), 'đỉnh', len(m[3]), 'mặt')
            xem_tuong.ve([m], goc=(0, 40, 90), cao=800, khung=(-.52, -.03, .52, 1.75), nghieng=5).save(os.path.join(thu, f'td_{i:02d}.png'))
    else:
        ra = []
        for vi in VI:
            d = dau_(vi)
            g, x = dung(vi, 1.0, d), dung(vi, .42, d)
            print(vi['ten'], 'gần', len(g[3]), 'xa', len(x[3]), flush=True)
            ra.append((vi['ten'], g, x))
        goi(ra, 'chua-thap-dien')
