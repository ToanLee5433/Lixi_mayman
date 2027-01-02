# Quan Âm Chuẩn Đề và đài sen: lưới mặt dựng thẳng (ống, tấm vải, cánh, vòng), chỉ thân và mặt còn nặn bằng trường.
# Số đo lấy trên ảnh chính diện ban Tam Bảo chùa Keo (chỉ đối chiếu): x = (px - 540) / 340, y = (800 - py) / 340.
# tuong.py gọi mau(mô-đun tuong) để lấy danh sách hình.
import math
import numpy as np

PI = math.pi
T = None          # mô-đun tuong.py, gán trong mau()


def dv(a):
    a = np.asarray(a, float)
    return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


class Luoi:
    """Gom các mảnh lưới; luoi(gan) trả (đỉnh, pháp tuyến, màu, tam giác) như Nan.luoi."""

    def __init__(self, dung):
        self.dung = dung

    def luoi(self, gan):
        self.gan = bool(gan)
        self.V, self.N, self.C, self.I, self.nv = [], [], [], [], 0
        self.dung(self)
        if not self.V:                                   # mảnh chỉ có ở bản đẹp hoặc chỉ ở bản nhẹ
            return np.zeros((0, 3), np.float32), np.zeros((0, 3), np.float32), np.zeros((0, 4), np.uint8), np.zeros((0, 3), np.int64)
        v = np.concatenate(self.V).astype(np.float32)
        n = np.concatenate(self.N).astype(np.float32)
        c = np.concatenate(self.C).astype(np.uint8)
        t = np.concatenate(self.I).astype(np.int64)
        if getattr(self, 'nan_', None):
            v, n = self.nan_(v, n)
        q = v[t]
        fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0])
        bo = np.linalg.norm(fn, axis=1) > 1e-10              # bỏ tam giác suy biến ở chóp
        t, fn = t[bo], fn[bo]
        nguoc = (fn * n[t].sum(1)).sum(1) < 0
        t[nguoc] = t[nguoc][:, ::-1]
        return v, n, c, t

    def them(self, v, n, t, mau, w=.5):
        """mau: (r, g, b, hạng). Hạng 2 là sơn then thếp mòn, w là phần vàng còn lại (số hoặc mảng)."""
        v, n = np.asarray(v, float), dv(n)
        m = len(v)
        c = np.empty((m, 4))
        c[:] = mau
        lg = T.loang(v.astype(np.float32))
        if mau[3] == 2:
            k = np.clip(np.broadcast_to(w, m) + .12 * np.clip(n[:, 1], -.5, 1) + .2 * lg, 0, 1)
            c[:, :3] = T.SON_THEN + (T.VANG_MON - T.SON_THEN) * (k[:, None] ** 1.25)
        c[:, :3] *= (np.clip(.94 + .12 * n[:, 1], .74, 1.06) * (1 + .05 * lg))[:, None]
        self.V.append(v)
        self.N.append(n)
        self.C.append(np.clip(c, 0, 255))
        self.I.append(np.asarray(t, np.int64) + self.nv)
        self.nv += m

    # ----- ống -----
    def ong(self, diem, r, mau, w=.5, canh=8, muot=5, det=1.0):
        """Ống theo đường cong qua các điểm, bán kính đổi dần; hai đầu bịt tròn; det < 1 là dẹt."""
        muot = muot if self.gan else min(muot, max(2, muot // 3))
        canh = canh if self.gan else max(4, canh // 2)
        if not self.gan and len(diem) > 9:                   # bản máy yếu: đường dày điểm thì lấy thưa một nửa
            diem = list(diem[:-1:2]) + [diem[-1]]
        P = np.array(T.duong([tuple(p) for p in diem], muot), float)
        rr = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r) if np.ndim(r) else 2), r if np.ndim(r) else [r, r])
        D = dv(np.gradient(P, axis=0))
        u = np.cross(D[0], (0, 0, 1) if abs(D[0][2]) < .9 else (1, 0, 0))
        U = []
        for d in D:
            u = dv(u - d * (u @ d))
            U.append(u)
        U = np.array(U)
        W = np.cross(D, U)
        # chóp tròn ở hai đầu
        dau = [(P[0] - D[0] * rr[0] * .75, U[0], W[0], rr[0] * .45, -D[0] * 1.3)]
        cuoi = [(P[-1] + D[-1] * rr[-1] * .75, U[-1], W[-1], rr[-1] * .45, D[-1] * 1.3)]
        vong = dau + [(p, a, b, q, 0) for p, a, b, q in zip(P, U, W, rr)] + cuoi
        a = np.arange(canh) / canh * 2 * PI
        V, N = [], []
        for p, x, y, q, nghieng in vong:
            ra = np.cos(a)[:, None] * x + np.sin(a)[:, None] * y * det
            V.append(p + ra * q)
            N.append(np.cos(a)[:, None] * x * det + np.sin(a)[:, None] * y + nghieng)
        V, N = np.concatenate(V), np.concatenate(N)
        t = []
        for i in range(len(vong) - 1):
            for k in range(canh):
                l = (k + 1) % canh
                a0, a1, b0, b1 = i * canh + k, i * canh + l, (i + 1) * canh + k, (i + 1) * canh + l
                t += [(a0, a1, b1), (a0, b1, b0)]
        self.them(V, N, t, mau, w)

    def vong(self, tam, rx, rz, r, mau, w=.7, n=32, nghieng=0.0, canh=5):
        """Vòng khép kín nằm ngang (đai mũ, viền đài)."""
        a = np.linspace(0, 2 * PI, n)
        P = np.stack([tam[0] + np.sin(a) * rx, tam[1] + np.cos(a) * nghieng, tam[2] + np.cos(a) * rz], 1)
        self.ong(P, r, mau, w, canh=canh, muot=2)

    def hot(self, p, r, mau, w=.8, det=1.0):
        n = 6 if self.gan else 4
        lat = [(-1, 0), (-.6, .8), (.6, .8), (1, 0)] if self.gan else [(-1, 0), (0, 1), (1, 0)]
        a = np.arange(n) / n * 2 * PI
        V, N = [], []
        for y, q in lat:
            d = np.stack([np.cos(a) * q, np.full(n, y), np.sin(a) * q], 1)
            V.append(np.asarray(p) + d * r * np.array((1, 1, det)))
            N.append(d)
        t = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n) for i in range(len(lat) - 1) for k in range(n)]
        t += [(i * n + k, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(lat) - 1) for k in range(n)]
        self.them(np.concatenate(V), np.concatenate(N), t, mau, w)

    # ----- tấm -----
    def tam(self, ham, nu, nv, mau, w=.5, day=.012, w_ham=None, ra=(0, 0, 1)):
        """Tấm mỏng hai mặt: ham(u, v) -> (3,) với u, v trong [0, 1]; ra là phía mặt trước."""
        if not self.gan:
            nu, nv = max(4, nu // 2), max(3, nv // 2)
        u, v = np.linspace(0, 1, nu), np.linspace(0, 1, nv)
        P = np.array([[ham(a, b) for a in u] for b in v], float)
        n = dv(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0)))
        if (n.reshape(-1, 3) @ np.asarray(ra, float)).sum() < 0:
            n = -n
        ww = np.array([[w_ham(a, b) for a in u] for b in v]).reshape(-1) if w_ham else w
        t = [q for j in range(nv - 1) for i in range(nu - 1) for q in
             ((j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1), (j * nu + i, (j + 1) * nu + i + 1, (j + 1) * nu + i))]
        for s in (1, -1):
            self.them((P + n * day * .5 * s).reshape(-1, 3), (n * s).reshape(-1, 3), t, mau, np.asarray(ww) - (0 if s > 0 else .2))

    def tien(self, vien, tam, mau, w=.5, seg=28, sz=1.0):
        """Khối tròn xoay quanh trục đứng: vien = [(bán kính, cao)], sz là tỉ lệ chiều sâu."""
        seg = seg if self.gan else max(8, seg // 2)
        a = np.arange(seg) / seg * 2 * PI
        V, N = [], []
        for i, (r, y) in enumerate(vien):
            r0, y0 = vien[max(0, i - 1)]
            r1, y1 = vien[min(len(vien) - 1, i + 1)]
            nr, ny = y1 - y0, -(r1 - r0)
            l = math.hypot(nr, ny) or 1
            V.append(np.stack([tam[0] + np.sin(a) * r, np.full(seg, y + tam[1]), tam[2] + np.cos(a) * r * sz], 1))
            N.append(np.stack([np.sin(a) * nr / l, np.full(seg, ny / l), np.cos(a) * nr / l / sz], 1))
        t = []
        for i in range(len(vien) - 1):
            for k in range(seg):
                l = (k + 1) % seg
                t += [(i * seg + k, i * seg + l, (i + 1) * seg + l), (i * seg + k, (i + 1) * seg + l, (i + 1) * seg + k)]
        self.them(np.concatenate(V), np.concatenate(N), t, mau, w)


def noi(ds):
    """Đường mượt theo tham số t trong [0, 1]."""
    P = np.array(T.duong([tuple(p) for p in ds], 24), float)
    x = np.linspace(0, 1, len(P))
    return lambda t: np.array([np.interp(t, x, P[:, i]) for i in range(3)])


# ---------- Đài sen thấp: lớp cánh ngửa và lớp cánh úp chạm nổi, sơn son thẫm ----------
def dai_sen(L, RX=.8, RZ=.56):
    son, dam, vien = T.SEN, T.SEN2, T.VIEN
    L.tien([(0, -.004), (.86, -.004), (.9, -.02), (.9, -.045), (.8, -.06)], (0, 0, .02), son, seg=36, sz=RZ / RX) if False else None
    sz = RZ / RX
    L.tien([(0, 0), (RX * .9, 0), (RX * .94, -.018), (RX * .93, -.045), (RX * .84, -.07), (RX * .8, -.2), (RX * .86, -.215), (RX * .84, -.24), (RX * .78, -.38), (RX * .9, -.4),
            (RX * .96, -.43), (RX * .94, -.47), (RX * .86, -.49), (RX * 1.0, -.52), (RX * 1.01, -.56), (0, -.56)], (0, 0, .02), dam, seg=40, sz=sz)
    L.vong((0, -.02, .02), RX * .935, RZ * .935, .011, vien, .35)
    L.vong((0, -.217, .02), RX * .87, RZ * .87, .014, son, n=52)
    L.vong((0, -.525, .02), RX * 1.005, RZ * 1.005, .012, vien, .3)
    n = 18
    for y0, y1, lech in ((-.2, -.005, 0), (-.235, -.4, .5)):          # lớp ngửa lên, lớp úp xuống
        for i in range(n):
            a = (i + lech) / n * 2 * PI
            ra = dv((math.sin(a) / RX, 0, math.cos(a) / RZ))
            ngang = np.array((ra[2], 0, -ra[0]))
            goc = np.array((math.sin(a) * RX * .84, 0, .02 + math.cos(a) * RZ * .84))
            rong = math.hypot(RX * math.cos(a), RZ * math.sin(a)) * PI / n * 1.12

            def diem(u, v, them=0.0, goc=goc, ra=ra, ngang=ngang, rong=rong, y0=y0, y1=y1):
                s = u * 2 - 1
                be = rong * (1 - v ** 3.2) ** .5 * (.86 + .25 * math.sin(PI * min(v * 1.25, 1)))
                day = .06 * math.sin(PI * min(v * .9 + .1, 1)) * (1 - s * s * .7) + .02 + .13 * v ** 1.5 + .04 * v ** 5
                return goc + ngang * s * be + ra * (day + them) + np.array((0, y0 + (y1 - y0) * v, 0))

            L.tam(diem, 5, 6, son, day=.008, ra=ra)
            vong = [diem(0, v, .008) for v in (0, .25, .5, .75, .92)] + [diem(.5, 1, .008)] + [diem(1, v, .008) for v in (.92, .75, .5, .25, 0)]
            L.ong(vong, .0085, son, canh=4, muot=2)
            if L.gan:
                L.ong([diem(u, v, .018) for u, v in ((.3, .2), (.24, .5), (.38, .7), (.5, .6), (.45, .46))], [.009, .006], son, canh=3, muot=2)
                L.ong([diem(u, v, .018) for u, v in ((.7, .2), (.76, .5), (.62, .7), (.5, .6), (.55, .46))], [.009, .006], son, canh=3, muot=2)
                L.ong([diem(.5, v, .02) for v in (.08, .3, .46)], [.012, .006], vien, .25, canh=3, muot=2)


# ---------- Thân: hai vai, ngực, hai gối kiết già rộng, thắt lưng, nếp váy ----------
def than_cd():
    N = T.Nan((-1.0, -.06, -.44), (1.0, 1.24, .58), .0064)
    T.than(N)
    AO, VIEN, DA = T.AO, T.VIEN, T.DA
    duong = T.duong
    for s in (-1, 1):
        N.cau((s * .62, .165, .17), (.22, .17, .27), AO, .07, quay=s * .45)
        N.ong([(s * .66, .12, .26), (s * .26, .105, .42), (-s * .03, .1, .43)], [.115, .082, .055], AO, .055)
        N.ong([(s * .28, 1.02, -.05), (s * .40, .88, -.02)], [.12, .1], AO, .09)
    # rãnh eo và đai thắt
    ve = N.dan([(-.25, .66), (-.1, .635), (.1, .635), (.25, .66)], 0.0, 12)
    N.dai(ve, .036, -.018)
    N.son_ong(ve, .03, VIEN)
    N.nep([(x, y + .04, z) for x, y, z in ve], .012, .012)
    N.nep([(x, y - .04, z) for x, y, z in ve], .012, .012)
    # cổ áo chéo rộng, hai nẹp viền vàng
    for s in (-1, 1):
        ve = N.dan([(s * .1, 1.2), (s * .15, 1.08), (s * .12, .9), (s * .04, .74), (0, .69)], 0.0, 12)
        N.dai(ve, .028, -.012)
        N.son_ong([(x + s * .022, y, z) for x, y, z in ve], .01, VIEN)
        N.son_ong([(x - s * .022, y, z) for x, y, z in ve], .008, VIEN)
        # vân kiên phủ vai: mép lượn sóng
        ve = N.dan([(s * .11, 1.17), (s * .22, 1.04), (s * .19, .94), (s * .3, .93), (s * .33, .84), (s * .42, .9), (s * .45, 1.02)], 0.0, 10)
        N.dai(ve, .018, -.012)
        N.son_ong(ve, .014, VIEN)
        for x0, x1 in ((.2, .17), (.28, .25)):
            ve = N.dan([(s * x0, .9), (s * (x0 + x1) * .52, .77), (s * x1, .67)], 0.0, 10)
            N.nep(ve, .012, -.008)
            N.nep([(x + s * .024, y, z) for x, y, z in ve], .01, .008)
    for x, y in ((0, 1.06), (-.05, 1.03), (.05, 1.03), (0, .995)):
        z = N.truoc(x, y)
        N.cau((x, y, z), (.02, .02, .014), VIEN, .004)
    # nếp váy xoè từ nút thắt xuống lòng
    for x in (-.17, -.11, -.055, 0, .055, .11, .17):
        ve = N.dan([(x * .45, .61), (x * .9, .5), (x * 1.25, .38)], 0.0, 10)
        N.nep(ve, .01, -.0085)
        N.nep([(a + .018, b, c) for a, b, c in ve], .008, .006)
    for s in (-1, 1):
        for yc, ym, yn, xn in ((.25, .255, .29, .32), (.185, .19, .26, .48), (.12, .12, .2, .62), (.055, .055, .12, .68)):
            ve = N.dan([(0, yc), (s * xn * .5, ym), (s * xn, yn)], 0.0, 12)
            N.nep(ve, .015, -.01)
            N.nep([(x, y - .03, z) for x, y, z in ve], .011, .008)
        for xa, ya, xb, yb in ((.36, .32, .72, .17), (.5, .3, .78, .09), (.22, .05, .58, .02)):
            ve = N.dan([(s * xa, ya), (s * (xa + xb) * .52, (ya + yb) * .5 - .02), (s * xb, yb)], 0.0, 12)
            N.nep(ve, .013, -.008)
            N.nep([(x, y - .026, z) for x, y, z in ve], .01, .007)
    N.ong(N.dan([(-.72, .05), (-.4, .022), (0, .018), (.4, .022), (.72, .05)], -.006, 12), .012, VIEN, .006)

    # đôi tay thiền trong lòng
    K = T.Nan((-.24, .22, .2), (.24, .46, .56), .004)
    for s, yy in ((1, .315), (-1, .355)):
        K.cau((s * .07, yy, .43), (.085, .02, .062), DA, .008)
        K.ong([(s * .2, yy + .01, .36), (s * .11, yy, .42)], [.048, .038], DA, .012)
        for i, dai_ in enumerate((.13, .145, .14, .115)):
            z = .39 + i * .029
            K.ong([(s * .05, yy + .002, z), (-s * (dai_ - .08), yy + .002, z), (-s * (dai_ - .045), yy + .008, z)], [.0142, .0132, .01], DA, .0015)
    for s in (-1, 1):
        K.ong(duong([(s * .11, .37, .40), (s * .085, .41, .415), (s * .048, .445, .43), (s * .01, .46, .435)]), [.021] * 14 + [.0165] * 14 + [.012] * 15, DA, .004)
    N.min_ = .6
    N.min_xa, N.agg = 1.4, 3
    for k in (N, K):
        k.nuong = True
    return [(N, 11000, 3600), (K, 2600, 700)]


def than_bt():
    """Thân Phổ Hiền, Văn Thù ở Keo: sơn thếp vàng cam, mép đỏ sậm, áo trong trắng ngà cổ chữ V, tay chắp (không có
    đôi tay thiền), một bàn chân ngửa lộ trong lòng."""
    import tuong_ban
    N = than_cd()[0][0]
    N.thay = {T.VIEN: LOT}
    N.nen_ao = .72

    def yem(L):
        hang = []
        for y in np.linspace(.735, 1.19, 12):
            w = float(np.interp(y, (.735, .76, .9, 1.08, 1.19), (.004, .02, .085, .11, .07)))
            d = []
            for x in np.linspace(-w, w, 9):
                z = N.truoc(x, y)
                d.append((x, y, (z if z is not None else .19) + .008))
            hang.append(d)
        v = np.array(hang, np.float32).reshape(-1, 3)
        t = [q for i in range(11) for j in range(8) for a in (i * 9 + j,) for q in ((a, a + 1, a + 10), (a, a + 10, a + 9))]
        L.them(v, np.tile((0, .1, 1.0), (len(v), 1)), np.array(t), (226, 204, 160, 1))

    def chan(L):
        z = N.truoc(.04, .27)
        tuong_ban._ban_chan(L, T.NGA_MAT, (.06, .27, (z if z is not None else .4) + .012))

    return [(N, 11000, 3600), (Luoi(yem), True, False), (Luoi(chan), True, False)]


# ---------- Tay: đôi chắp, ống áo rủ, bốn đôi xoè sau vai và đặt gối ----------
# (khuỷu, cổ tay, hướng ngón, kiểu) theo ảnh; bên trái người xem rồi bên phải
XOE = {
    -1: [((-.56, .9, -.12), (-.73, 1.22, -.03), (-.6, .78, .1), 'ngua'), ((-.55, .76, -.08), (-.76, 1.0, .03), (-.62, .76, .1), 'an'),
         ((-.58, .63, -.04), (-1.0, .82, .08), (-.86, .5, .06), 'an'), ((-.52, .62, .06), (-.66, .46, .3), (-.36, -.92, .2), 'goi')],
    1: [((.53, .9, -.12), (.67, 1.23, -.03), (.48, .87, .08), 'ngua'), ((.53, .76, -.08), (.71, .99, .03), (.6, .79, .1), 'an'),
        ((.56, .64, -.04), (.97, .83, .08), (.87, .48, .08), 'an'), ((.5, .62, .06), (.63, .46, .3), (.34, -.93, .2), 'goi')],
}


def _khoi(L, lat, ngang, mau, w, canh, kin=False):
    """Khối thuôn dọc một đường: lat = [(tâm, nửa rộng, nửa dày)], ngang là chiều rộng; hai đầu khép tròn."""
    P = np.array([p for p, _, _ in lat], float)
    D = dv(np.gradient(P, axis=0))
    a = np.arange(canh) / canh * 2 * PI
    U = dv(ngang - D * (D @ ngang)[:, None])
    W = np.cross(D, U)
    vong = [(P[0] - D[0] * lat[0][2] * .7, lat[0][1] * .45, lat[0][2] * .45, 0, -D[0] * 1.3)]
    vong += [(P[i], rb, rn, i, 0) for i, (_, rb, rn) in enumerate(lat)]
    vong += [(P[-1] + D[-1] * lat[-1][2] * .8, lat[-1][1] * .45, lat[-1][2] * .45, len(lat) - 1, D[-1] * 1.3)]
    if kin:              # đậy chóp hai đầu, khỏi hở lỗ nhìn vào trong
        vong = ([(P[0] - D[0] * lat[0][2] * .95, 1e-5, 1e-5, 0, -D[0] * 40)] + vong
                + [(P[-1] + D[-1] * lat[-1][2] * 1.08, 1e-5, 1e-5, len(lat) - 1, D[-1] * 40)])
    V, N = [], []
    for p, rb, rn, i, nghieng in vong:
        x, y = U[i], W[i]
        V.append(p + np.cos(a)[:, None] * x * rb + np.sin(a)[:, None] * y * rn)
        N.append(dv(np.cos(a)[:, None] * x / rb + np.sin(a)[:, None] * y / rn) + nghieng)
    t = []
    for i in range(len(vong) - 1):
        for k in range(canh):
            l = (k + 1) % canh
            a0, a1, b0, b1 = i * canh + k, i * canh + l, (i + 1) * canh + k, (i + 1) * canh + l
            t += [(a0, a1, b1), (a0, b1, b0)]
    L.them(np.concatenate(V), np.concatenate(N), t, mau, w)


def ban_tay_luoi(L, goc, huong, phap, co=.3, ben=1, k=1.0, mau=None, an=False, w=.62, chap=False, mong=None, om=None, beo=1.0):
    """Một bàn tay liền khối, ngón thuôn tách rõ: cổ tay ở goc, ngón theo huong, lòng quay về phap, ben là phía
    ngón cái, co ngón chừng co, an là ấn ngón cái chạm ngón trỏ thành vòng."""
    mau = mau or T.DA
    g, h = np.array(goc, float), dv(huong)
    n = np.asarray(phap, float)
    n = dv(n - h * (n @ h))
    b = dv(np.cross(h, n))
    P = lambda dh, db=0.0, dn=0.0: g + (h * dh + b * (db * ben) + n * dn) * k
    canh = (14 if chap else 10) if L.gan else 6
    so = 11 if L.gan else 5

    def theo(diem, r, day=.86, muot=4):
        d = np.array(T.duong([tuple(p) for p in diem], muot if L.gan else 2), float)
        rr = np.interp(np.linspace(0, 1, len(d)), np.linspace(0, 1, len(r)), r) * k
        to = rr.max() > .0045 * k
        rr = rr * beo                                    # ống mảnh là đường khe, tô sẫm
        _khoi(L, [(p, q, q * day) for p, q in zip(d, rr)], b, mau if to else KHE_TAY, w if to else .3, canh if L.gan else 5, kin=to)
        if mong and to and len(d) > 3:                                # móng sơn đỏ trên lưng đốt cuối
            h_ = dv(d[-1] - d[-3])
            len_ = -n * rr[-1] * day * .72
            _khoi(L, [(d[-1] + len_ - h_ * rr[-1] * q, rr[-1] * r_, rr[-1] * r_ * .45) for q, r_ in ((1.3, .4), (.55, .62), (-.2, .42))], b, mong, .5, 7, kin=True)

    # lòng và mu bàn tay: cổ tay tròn, xoè rộng dần tới chân ngón, dày hơn ở gò ngón cái
    xs = np.linspace(-.03 if chap else -.018, .082, so)         # cổ tay vừa ngậm vào đầu cẳng tay
    _khoi(L, [(P(x, .003 * math.sin(PI * min(1, max(0, x / .08)))),
               np.interp(x, (-.045, -.01, .03, .065, .082), (.025, .027, .039, .044, .042)) * k,
               np.interp(x, (-.045, -.01, .03, .065, .082), (.0215, .0205, .0205, .0155, .012)) * k * beo) for x in xs], b, mau, w, canh + 2 if L.gan else 6)
    for thu, (off, dai_, r0) in enumerate(((.0325, .086, .0118), (.0108, .096, .0122), (-.0108, .09, .0117), (-.0315, .072, .0104))):
        if om:              # cầm: ngón đi vòng tròn bán kính om quanh vật nằm phía lòng bàn tay, tâm ở (0,075, om)
            g1 = (.66, .72, .68, .5)[thu] * PI
            theo([P(.05, off), P(.066, off)] + [P(.075 + om * math.cos(a), off * 1.02, om + om * math.sin(a)) for a in np.linspace(-.4 * PI, g1, 6)],
                 (r0, r0, r0 * .95, r0 * .9, r0 * .85, r0 * .8, r0 * .72, r0 * .64))
        elif an and thu == 0:
            theo([P(.066, off), P(.104, off * 1.12, .016), P(.112, off * 1.28, .044), P(.097, .05, .056)], (r0, r0 * .88, r0 * .74, r0 * .6))
        else:
            theo([P(.066, off), P(.082 + dai_ * .42, off * 1.03, co * dai_ * .16), P(.082 + dai_ * .72, off * 1.06, co * dai_ * .42),
                  P(.082 + dai_ * (1 - co * .18), off * 1.08, co * dai_ * .7)], (r0, r0 * .92, r0 * .82, r0 * .66))
    if om:
        theo([P(.0, .02), P(.026, .044, .016), P(.046, .046, om * .95), P(.062, .04, om * 1.75), P(.084, .032, om * 2.05)], (.018, .0138, .0122, .0105, .0085))
    elif an:
        theo([P(.005, .022), P(.046, .054, .02), P(.08, .058, .046), P(.097, .05, .056)], (.0175, .0128, .0105, .008))
    elif chap:          # chắp tay: ngón cái tách ra phía mu bàn tay cho nhìn thấy, hai ngón cái hai bên
        theo([P(.0, .022, -.004), P(.032, .036, -.022), P(.066, .034, -.031), P(.094, .024, -.028)], (.0175, .0135, .0112, .008))
        for db in (.0217, 0, -.021):                              # khe giữa các ngón trên mu bàn tay
            theo([P(.07, db, -.0125), P(.11, db * 1.04, -.0105), P(.142, db * 1.07, -.0092)], (.0019, .0017, .001), day=1.0)
    else:
        theo([P(.0, .02), P(.04, .047, .008), P(.072, .051, .012 + co * .02), P(.1, .047, .014 + co * .045)], (.018, .0132, .0112, .0078))


KHE_TAY = (96, 52, 30, 1)


def tay_luoi(goc, huong, phap, **kw):
    return (Luoi(lambda L: ban_tay_luoi(L, goc, huong, phap, **kw)), True, False)


def _ban(goc, huong, phap, co, ben, k, an=False, so=700, chap=False, beo=1.0):
    def ve(L):
        ban_tay_luoi(L, goc, huong, phap, co, ben, k, an=an, chap=chap, beo=beo)
        g, h = np.array(goc, float), dv(huong)
        u = dv(np.cross(h, phap))
        v = np.cross(h, u)
        L.ong([g + (h * -.016 + (u * math.cos(a) + v * math.sin(a)) * .029) * k for a in np.linspace(0, 2 * PI, 20)],
              .0062 * k, T.VIEN, .7, canh=6, muot=2)                 # vòng cổ tay
    return (Luoi(ve), True, False)


def ao_chap(L, s, DA, AO, VIEN, lot=None):
    """Một bên tay chắp: bắp tay trong áo, cẳng tay, ống áo rộng rủ viền vàng, dải lụa; lot là màu lòng ống áo."""
    vai, khuyu, co_tay = np.array((s * .3, 1.03, -.04)), np.array((s * .45, .68, .08)), np.array((s * .05, .86, .36))
    L.ong([vai, (s * .43, .87, -.01), khuyu], [.105, .095, .085], AO, .34, canh=14)
    if lot:                          # ở Keo tay áo phủ tới cổ tay, chỉ bàn tay lộ ra
        co_ = khuyu + (co_tay - khuyu) * .84
        L.ong([khuyu, (khuyu + co_) / 2 + (0, -.012, .02), co_], [.082, .07, .056], AO, .34, canh=14)
        L.ong([co_, co_tay], [.036, .033], DA, .52, canh=12)
        u_ = dv(co_tay - khuyu)
        a_ = dv(np.cross(u_, (0, 0, 1.0)))
        b_ = np.cross(u_, a_)
        L.ong([co_ + (a_ * math.cos(q) + b_ * math.sin(q)) * .055 for q in np.linspace(0, 2 * PI, 18)], .012, lot, .6, canh=6, muot=2)
    else:
        L.ong([khuyu, (khuyu + co_tay) / 2 + (0, -.005, .02), co_tay], [.062, .048, .037], DA, .52, canh=16)
    # ống áo rộng rủ dưới cẳng tay: mép trên bám cẳng tay, mép dưới tròn, viền vàng hai lớp
    tren = noi([(s * .46, .78, .03), (s * .44, .71, .14), (s * .3, .755, .25), (s * .12, .83, .35)])
    duoi = noi([(s * .5, .72, -.02), (s * .52, .52, .13), (s * .39, .41, .25), (s * .24, .45, .31), (s * .15, .62, .34), (s * .11, .8, .36)])

    def ao(u, v, them=0.0, s=s, tren=tren, duoi=duoi):
        p = tren(u) * (1 - v) + duoi(u) * v
        phong = math.sin(PI * v)
        p = p + np.array((s * .035 * phong * (1 - u), 0, .075 * phong * math.sin(PI * min(.1 + .8 * u, 1)) + .03 * math.sin(u * 17 + v * 3.5) * v * (1 - .5 * v) + them))
        return p

    def vang(u, v):
        trong = ((u - .48) / .3) ** 2 + ((v - .66) / .25) ** 2 < 1       # lòng ống tay sẫm
        return (.1 if trong else .34 + .34 * max(0, math.sin(u * 17 + v * 3.5)) * v) + (.28 if v > .92 else 0)

    L.tam(ao, 20, 11, AO, day=.014, w_ham=vang)
    if lot:
        L.tam(lambda u, v: ao(.22 + .52 * u, .45 + .44 * v, .012), 8, 7, lot, day=.004)
    mep = [ao(u, 1, .006) for u in np.linspace(0, 1, 12)]
    L.ong(mep, .018, VIEN, .62, canh=7, muot=4)
    L.ong([ao(u, .84, .012) for u in np.linspace(.02, .98, 12)], .0065, VIEN, .6, canh=5, muot=4)
    L.ong([ao(.48 + .3 * math.cos(t), .66 + .25 * math.sin(t), .012) for t in np.linspace(0, 2 * PI, 15)], .014, VIEN, .55, canh=6, muot=3)
    L.ong([ao(0, v, .006) for v in np.linspace(0, 1, 6)], .012, VIEN, .55, canh=6, muot=4)
    L.ong([ao(1, v, .006) for v in np.linspace(0, 1, 5)], .012, VIEN, .55, canh=6, muot=4)
    L.ong([ao(u, .04, .012) for u in np.linspace(.15, 1, 8)], .012, VIEN, .6, canh=6, muot=4)
    # dải lụa mảnh từ khuỷu buông xuống đùi
    dai_ = noi([(s * .47, .7, .06), (s * .54, .52, .17), (s * .46, .34, .3), (s * .5, .2, .45)])
    L.tam(lambda u, v, dai_=dai_: dai_(v) + np.array(((u - .5) * .085 * (1 - v * .3), 0, .014 * math.sin(v * 11))), 4, 18, AO, .34, day=.008)
    for lech in (-.042, .042):
        L.ong([dai_(v) + np.array((lech * (1 - v * .3), 0, .014 * math.sin(v * 11) + .006)) for v in np.linspace(0, 1, 9)], .006, VIEN, .6, canh=5, muot=3)


def cd_tay():
    def canh_tay(L):
        DA, AO, VIEN = T.DA, T.AO, T.VIEN
        for s in (-1, 1):
            for i, (e, w, h, kieu) in enumerate(XOE[s]):
                goc = (s * (.24 - .012 * i), 1.0 - .07 * i, -.15)
                e, w = np.array(e), np.array(w)
                L.ong([goc, tuple((np.array(goc) + e) / 2 + (0, .005, 0)), e], [.085, .066, .054], DA, .3)
                L.ong([e, (e + w) / 2, w], [.054, .046, .033], DA, .46)
                d = dv(w - e)
                for q, r in ((.9, .041), (.8, .044)):              # đôi vòng ở cổ tay
                    p = e + (w - e) * q
                    a = dv(np.cross(d, (0, 0, 1)))
                    b = np.cross(d, a)
                    L.ong([p + (a * math.cos(t) + b * math.sin(t)) * r for t in np.linspace(0, 2 * PI, 20)], .009, VIEN, .6, canh=5, muot=2)
            ao_chap(L, s, DA, AO, VIEN)

    ra = [(Luoi(canh_tay), True, False)]
    for s in (-1, 1):
        for i, (e, w, h, kieu) in enumerate(XOE[s]):
            if kieu == 'goi':
                ra.append(_ban(w, h, (-s * .15, -.1, -1), .12, -s, 1.55))
            else:
                ra.append(_ban(w, h, (0, -.1, 1), .42 if kieu == 'an' else .16, -s, 1.5, an=kieu == 'an'))
        # đôi tay chắp: to, đầu ngón chạm tới cằm
        ra.append(_ban((s * .037, .865, .372), (-s * .075, 1, .045), (-s, 0, .06), .02, -s, 2.0, chap=True, beo=1.3))
    return ra


# ---------- Phổ Hiền, Văn Thù: đôi tay chắp mặt ngà, áo thếp vàng cam lót đỏ ----------
def tay_bt():
    def ve(L):
        for s in (-1, 1):
            ao_chap(L, s, T.NGA_MAT, (206, 104, 30, 2), (150, 44, 26, 1), lot=LOT)

    ra = [(Luoi(ve), True, False)]
    for s in (-1, 1):
        ra.append(tay_luoi((s * .032, .872, .372), (-s * .07, 1, .045), (-s, 0, .06), co=.02, ben=-s, k=1.75, mau=T.NGA_MAT, w=.5, chap=True, beo=1.3))
    return ra


LOT = (104, 24, 20, 1)
DO_MU = (150, 30, 26, 1)
DEN_TOC = (22, 16, 14, 0)
XANH_MU = (40, 86, 130, 1)
BUI_TOC = (104, 126, 138, 1)


# Mỗi vị một khuôn mặt, đo theo ảnh pho ở chùa Keo: phong (rộng, cao, sâu), mo là độ mở mắt, cong là độ cong mày
MAT_MAC = {'phong': None, 'mo': .9, 'cong': 1.0, 'mieng': .86, 'tron': (1.0, 1.0, .88)}


def _mat_nga(da=None, so=(13000, 1800), phong=None, toc=False, mat=None, mai=False):
    """Đầu sơn màu (trắng ngà hoặc màu da `da`); mày, mắt mở nhìn xuống, môi vẽ bằng nét nổi riêng cho sắc.

    Đừng tô mắt môi vào khối rồi giảm lưới: ít mặt là vỡ nét. Các pho sơn màu (Bồ Tát, sư, La Hán) dùng hàm này."""
    da = da or T.NGA_MAT
    m = dict(MAT_MAC, **(mat or {}))
    phong = phong or m['phong'] or PHONG_CD
    D = T.Nan((-.27, 1.13, -.28), (.27, 2.0, .28), .0038)
    D.nuong = True
    D.min_ = 1.0
    D.tu_ve_mat = True
    D.loang_mat = .04                  # mặt sơn đều, không loang mảng
    D.tron = m['tron']
    D.thay = {T.DA: da, T.AO: da, T.TOC: DEN_TOC, T.MAT: da, T.MOI: da}
    T.dau_phat(D, False)
    if m.get('ma'):                    # hai má đầy, cười thì gò má nhô
        for s_ in (-1, 1):
            z_ = D.truoc(s_ * .088, 1.478)
            if z_ is not None:
                D.cau((s_ * .088, 1.478, z_ - .052 + m['ma']), (.056, .048, .056), da, .055)
    if m.get('tron_day'):                # mặt bầu như pho ở Keo: má đầy xuống tận hàm, cằm tròn ngắn, dái tai dài, mí trên có khối
        for s_ in (-1, 1):
            D.cau((s_ * .064, 1.398, .064), (.078, .068, .092), da, .055)
            D.cau((s_ * .083, 1.444, .07), (.067, .076, .09), da, .05)
            D.ong([(s_ * .174, 1.5, -.004), (s_ * .178, 1.43, .012), (s_ * .167, 1.362, .024)], [.014, .023, .019], da, .008)
        D.cau((0, 1.358, .114), (.084, .048, .072), da, .045)
        D.min_xa = 1.1                   # bản máy yếu: mặt mịn, không hằn cạnh
        for s_ in (-1, 1):
            D.cau((s_ * .08, 1.565, .172), (.054, .02, .032), da, .016)
    if toc:
        D.phu.append((_toc_den(mai), 2600, 480))
    mo, cong, rm = m['mo'], m['cong'], m['mieng']
    mh = lambda y: 1.545 + (y - 1.545) * mo                       # mí trên, mí dưới xa nhau theo độ mở
    cg = lambda y: 1.600 + (y - 1.600) * cong
    tren_x = (.034, .046, .062, .080, .098, .114, .130)
    tren_y = [1.5446] + [mh(y) for y in (1.5494, 1.5528, 1.5534, 1.5528)] + [mh(1.5512), 1.5500]
    duoi_x = (.034, .046, .065, .095, .112, .122, .130)
    duoi_y = [1.5444, mh(1.5378), mh(1.5330), mh(1.5336), mh(1.5382), 1.5458, 1.5498]
    mi_tren = lambda x: np.interp(x, tren_x, tren_y)
    mi_duoi = lambda x: np.minimum(np.interp(x, duoi_x, duoi_y), np.interp(x, tren_x, tren_y))

    def manh(s, xs, tren, duoi, lech, hang=5, doi=0.0):
        """Dải lưới bám mặt, nằm giữa hai đường mí: lòng trắng, lòng đen không bao giờ lem ra ngoài khe mắt."""
        t_, d_ = tren(xs), duoi(xs)
        v = np.array([[(s * x, y, D.truoc(s * x, y) + lech + doi * math.sin(PI * k)) for x, y in zip(xs, d_ + (t_ - d_) * k)]
                      for k in np.linspace(0, 1, hang)])
        n_ = len(xs)
        t = [q for r in range(hang - 1) for i in range(n_ - 1) for q in
             ((r * n_ + i, r * n_ + i + 1, (r + 1) * n_ + i + 1), (r * n_ + i, (r + 1) * n_ + i + 1, (r + 1) * n_ + i))]
        return v.reshape(-1, 3), t

    tam_x, ban, tam_y = .0785, .0128, 1.5468                    # lòng đen tròn, mí trên che một phần
    xm = np.array((0, .010, .020, .030, .040, .049))
    nang = lambda x: m.get('cuoi', 0) * (np.abs(x) / (.049 * rm)) ** 2          # hai khoé miệng nhếch lên khi cười
    net = {}
    for s in (-1, 1):
        def dan(ds, lech, s=s):
            return D.dan([(s * x, y) for x, y in ds], lech, 10)
        xd = tam_x - ban * np.cos(np.linspace(0, PI, 25))
        cung_ = lambda x: np.sqrt(np.maximum(0, ban ** 2 - (x - tam_x) ** 2))
        md = m.get('moi_day', 1.0)
        dm = lambda v: 1.4034 + (np.asarray(v) - 1.4034) * md
        net[s] = (dan(((.022, cg(1.597)), (.05, cg(1.615)), (.09, cg(1.618)), (.142, cg(1.594))), .001),                  # mày
                  manh(s, np.linspace(.035, .129, 17), mi_tren, mi_duoi, .0036, 9),                                       # lòng trắng
                  manh(s, xd, lambda x: np.minimum(tam_y + cung_(x), mi_tren(x)), lambda x: np.maximum(tam_y - cung_(x), mi_duoi(x)), .0056, 9),
                  dan(list(zip(tren_x, tren_y)), .0060),                                                                   # mí trên
                  dan(list(zip(duoi_x[1:-1], [y - .0006 for y in duoi_y[1:-1]])), .0022),                                  # mí dưới
                  manh(s, xm * rm, lambda x: dm(np.interp(x / rm, xm, (1.4122, 1.4146, 1.4126, 1.4092, 1.4064, 1.4048))) + nang(x),     # môi trên
                       lambda x: np.interp(x / rm, xm, (1.4030, 1.4032, 1.4034, 1.4036, 1.4040, 1.4046)) + nang(x), .0012, 7, .0048),
                  manh(s, xm * rm, lambda x: np.interp(x / rm, xm, (1.4028, 1.4030, 1.4032, 1.4035, 1.4040, 1.4046)) + nang(x),     # môi dưới
                       lambda x: dm(np.interp(x / rm, xm, (1.3942, 1.3946, 1.3960, 1.3984, 1.4016, 1.4044))) + nang(x), .0012, 7, .0052),
                  dan([(x, y + nang(x)) for x, y in zip(xm * rm, (1.4030, 1.4031, 1.4033, 1.4036, 1.4040, 1.4048))], .0040))                       # khe môi khép

    def ve(L):
        for s in (-1, 1):
            may, trang, den, tren, duoi, mtr, mdu, khe = net[s]
            if m.get('tron_day'):                  # ngấn mí đôi phía trên khối mí
                L.ong(D.dan([(s * x, y) for x, y in ((.04, 1.566), (.06, 1.5715), (.09, 1.5715), (.122, 1.563))], .0012, 10), [.0008, .0018, .0008], MI_DUOI, canh=4, muot=1)
            L.ong(may, [q * m.get('may_day', 1.0) for q in (.0018, .0040, .0012)], m.get('may') or NAU_MAY, canh=5, muot=1)
            for (v, t), mau in ((trang, m.get('trang') or TRANG_MAT), (den, LONG_DEN)):
                L.them(v, np.tile((s * .12, 0, 1.0), (len(v), 1)), t, mau)
            L.ong(tren, [q * m.get('mi', 1.0) for q in (.0014, .0036, .0014)], m.get('mi_mau') or DEN_TOC, canh=5, muot=1)
            L.ong(duoi, [.0007, .0012, .0006], MI_DUOI, canh=4, muot=1)
            for v, t in (mtr, mdu):
                L.them(v, np.tile((s * .15, 0, 1.0), (len(v), 1)), t, m.get('moi') or SON_MOI)
            L.ong(khe, [.0011, .0010, .0005], KHE_MOI, canh=4, muot=1)

    return [(D, so[0], so[1], phong), (Luoi(ve), True, False, phong)]


def _toc_den(mai=False):
    """Tóc đen ôm sọ dưới mũ: chừa trán và mặt, che nửa sau đầu tới gáy, đi trên vành tai. mai: mái cắt ngang trán."""
    E = T.Nan((-.23, 1.34, -.25), (.23, 1.86, .23), .0048)
    E.nuong = True
    E.min_ = 1.0

    def ham(x, y, z):
        vo = lambda tam, r: (np.sqrt(((x - tam[0]) / r[0]) ** 2 + ((y - tam[1]) / r[1]) ** 2 + ((z - tam[2]) / r[2]) ** 2) - 1) * min(r)
        so = np.minimum(vo((0, 1.615, -.008), (.199, .222, .219)), vo((0, 1.505, .022), (.173, .183, .183)))
        a = np.abs(np.arctan2(x, z + .01))
        chan = np.interp(a, [0, .5, .9, 1.2, 1.45, 1.75, 2.0, 2.4, PI], [1.672 if mai else 1.75, 1.668 if mai else 1.74, 1.66 if mai else 1.70, 1.652 if mai else 1.665, 1.64, 1.635, 1.52, 1.42, 1.38])
        return np.maximum(so, chan - y)

    E.them((-.23, 1.34, -.25), (.23, 1.86, .23), ham, DEN_TOC, 0)
    return E


SON_MOI = (124, 38, 30, 1)          # môi son đỏ sẫm          # môi son đã dịu, không bóng
KHE_MOI = (66, 20, 16, 0)
MI_DUOI = (150, 112, 92, 0)
NAU_MAY = (52, 34, 24, 0)
TRANG_MAT = (226, 206, 172, 1)      # lòng trắng ngà, gần màu da
LONG_DEN = (34, 20, 14, 0)


def canh_hoa(L, tam, ra, r, mau_ngoc):
    """Một bông hoa chạm nổi áp lên mũ: vòng cánh dẹt quanh nhị, quay mặt theo hướng ra."""
    tam, ra = np.asarray(tam, float), dv(ra)
    u = dv(np.cross((0, 1, 0), ra))
    v = np.cross(ra, u)
    for i in range(10):
        g = i * PI / 5
        d = u * math.cos(g) + v * math.sin(g)
        L.ong([tam + d * r * .28, tam + d * r * .66 + ra * .006, tam + d * r], [r * .06, r * .2, r * .09], T.VIEN, .82, canh=5, muot=2, det=.7)
    L.ong([tam + (u * math.cos(a) + v * math.sin(a)) * r * .34 + ra * .008 for a in np.linspace(0, 2 * PI, 14)], r * .07, T.VIEN, .9, canh=5, muot=2)
    L.hot(tam + ra * .01, r * .22, mau_ngoc)


def hoa_day(L, rx, rz, y, cao, so):
    """Dây hoa lá chạm kín quanh vành mũ: cuộn xoắn nối nhau, giữa gắn nhị."""
    for k in range(so):
        a0 = k / so * 2 * PI
        d = 1 if k % 2 else -1
        diem = []
        for t in np.linspace(0, 1, 12):
            rr, g = (1 - t * .72), t * 4.6 * d + PI / 2
            a = a0 + math.cos(g) * rr * PI / so * .95
            diem.append((math.sin(a) * rx * 1.02, y + math.sin(g) * rr * cao, math.cos(a) * rz * 1.02 - .012))
        L.ong(diem, [.0072, .0036], T.VIEN, .82, canh=5, muot=2)
        L.hot((math.sin(a0) * rx * 1.03, y, math.cos(a0) * rz * 1.03 - .012), .0095, T.VIEN, .92)


def mu_ph(L):
    """Mũ Phổ Hiền: ôm đầu, chạm hoa kín quanh vành, mảng hoa lớn trước trán, chỏm lửa sen trên đỉnh."""
    rx, rz = .234, .262
    sz = rz / rx
    L.tien([(rx, 1.672), (rx * 1.01, 1.70), (rx * .985, 1.76), (rx * .93, 1.80), (rx * .74, 1.84), (rx * .45, 1.872), (0, 1.885)], (0, 0, -.012), T.TOC, .62, seg=40, sz=sz)
    for y, k in ((1.678, 1.012), (1.775, .978)):
        L.vong((0, y, -.012), rx * k, rz * k, .0095, T.VIEN, .88, n=40)
    hoa_day(L, rx, rz, 1.727, .036, 18)
    for k in range(16):                                           # hàng cánh sen nhỏ trên mép vành
        a = (k + .5) / 16 * 2 * PI
        ra = np.array((math.sin(a), 0, math.cos(a)))
        la(L, ra * np.array((rx * .975, 0, rz * .975)) + np.array((0, 1.778, -.012)), np.array((0, 1, 0)) - ra * .22, ra, .058, .038, ngoc=False, w=.62)
    la(L, (0, 1.74, rz - .004), (0, 1, .04), (0, 0, 1), .15, .072, ngoc=False, w=.64)
    canh_hoa(L, (0, 1.765, rz + .012), (0, .1, 1), .05, DO_MU)
    for s in (-1, 1):
        a = s * 1.05
        canh_hoa(L, (math.sin(a) * rx * 1.03, 1.735, math.cos(a) * rz * 1.03 - .012), (math.sin(a), 0, math.cos(a)), .036, DO_MU)
    L.tien([(.062, 0), (.07, .025), (.045, .05), (.02, .062)], (0, 1.878, -.012), T.TOC, .6, seg=18)          # đế chỏm
    for do, cao in ((0, .13), (90, .09), (-90, .09), (180, .09)):
        a = do * PI / 180
        ra = np.array((math.sin(a), 0, math.cos(a)))
        la(L, ra * .012 + np.array((0, 1.93, -.012)), np.array((0, 1, 0)) + ra * .12, ra, cao, .045, ngoc=False, w=.75)
    L.hot((0, 1.955, .01), .022, DO_MU)
    toc_ben(L)


def mu_vt(L):
    """Mũ Văn Thù: dải mũ đỏ thấp ôm theo trán, viền vàng, bông hoa lớn ở giữa; phía trên lộ búi tóc xanh xám."""
    rx, rz = .224, .246
    dau = len(L.V)
    sz = rz / rx
    L.tien([(rx, 1.668), (rx * 1.015, 1.70), (rx * .985, 1.75), (rx * .90, 1.795), (rx * .80, 1.815)], (0, 0, -.012), DO_MU, seg=40, sz=sz)
    L.tien([(rx * .80, 1.815), (rx * .62, 1.845), (rx * .38, 1.866), (0, 1.878)], (0, 0, -.012), DEN_TOC, seg=32, sz=sz)       # tóc lộ trên dải mũ
    for y, k, r in ((1.678, 1.012, .0105), (1.815, .81, .007)):
        L.vong((0, y, -.012), rx * k, rz * k, r, T.VIEN, .88, n=40)
    canh_hoa(L, (0, 1.765, rz - .004), (0, .15, 1), .064, DO_MU)
    for s in (-1, 1):
        for a, r in ((s * .95, .038), (s * 1.9, .032)):
            canh_hoa(L, (math.sin(a) * rx * 1.015, 1.737, math.cos(a) * rz * 1.015 - .012), (math.sin(a), .08, math.cos(a)), r, XANH_MU)
    for x, y, rr in ((-.052, 1.905, .055), (.052, 1.905, .055), (0, 1.945, .044)):                   # búi tóc
        L.tien([(0, -rr * .8), (rr * .8, -rr * .55), (rr, 0), (rr * .78, rr * .55), (0, rr * .8)], (x, y, -.02), BUI_TOC, seg=20)
    L.vong((0, 1.874, -.02), .078, .07, .011, T.VIEN, .85, n=28)
    for k in range(dau, len(L.V)):                  # dải mũ ôm thấp theo trán như ảnh
        L.V[k] = L.V[k] - np.array((0, .018, 0))
    toc_ben(L)


def toc_ben(L):
    for s in (-1, 1):
        # lọn tóc dẹt đi sau tai rồi phủ xuống vai
        duong_ = noi([(s * .170, 1.74, -.10), (s * .186, 1.6, -.15), (s * .178, 1.4, -.15), (s * .170, 1.24, -.125), (s * .215, 1.08, -.07), (s * .258, .99, .02)])
        rong = lambda v: .030 * (1 - .65 * v ** 2)
        L.tam(lambda u, v: duong_(v) + np.array((s * .008 * math.sin(PI * u), 0, (u - .5) * 2 * rong(v))), 5, 18, DEN_TOC, .3, day=.008, ra=(s, 0, 0))
        L.hot((s * .152, 1.245, -.006), .018, T.VIEN)
        L.ong([(s * .153, 1.233, -.004), (s * .159, 1.16, .01)], [.007, .015], T.VIEN, .7, canh=6)


# mắt hiền như pho ở Keo: hé nhìn xuống, mí mảnh màu nâu, lòng trắng gần màu da, mày nhẹ
DIU = {'mi': .6, 'mi_mau': (70, 40, 24, 0), 'trang': (240, 206, 146, 1), 'may': (88, 54, 30, 0), 'may_day': .85}


def dau_ph():
    return _mat_nga(so=(13000, 3400), toc=True, mai=True, mat={'phong': (np.array((1.115, 1.13, 1.14), np.float32), PHONG_CD[1]), 'mo': .66, 'cong': 1.0, 'mieng': .84, 'tron': (.99, .9, .82), 'cuoi': .004, 'tron_day': True, **DIU}) + [(Luoi(mu_ph), True, False)]


def dau_vt():
    return _mat_nga(so=(13000, 3400), toc=True, mat={'phong': (np.array((1.03, 1.22, 1.11), np.float32), PHONG_CD[1]), 'mo': .78, 'cong': 1.06, 'mieng': .92, 'tron': (.98, 1.0, .9), 'cuoi': .004, 'tron_day': True, **DIU}) + [(Luoi(mu_vt), True, False)]


# ---------- Đầu: mặt nặn, mũ hoa ôm trán, dải mũ rủ hai tai ----------
PHONG_CD = (np.array((1.06, 1.2, 1.12), np.float32), (0, 1.902, -.012))     # mặt trái xoan hẹp, cằm 1.23, chân tóc 1.71


def la(L, goc, len_, ra, cao, rong, ngoc=True, w=.5):
    """Một cánh mũ chạm: lá nhọn đầu, mép sóng, gân nổi, giữa gắn ngọc."""
    goc, len_, ra = np.asarray(goc, float), dv(len_), dv(ra)
    ngang = dv(np.cross(len_, ra))

    def diem(u, v, them=0.0):
        s = u * 2 - 1
        be = rong * (1 - v ** 2.2) ** .75 * (1 + .16 * math.sin(v * 3 * PI)) + .004
        return goc + ngang * s * be + len_ * cao * v + ra * (them + .02 * (1 - s * s) * math.sin(PI * v) + .02 * v * v)

    L.tam(diem, 5, 7, T.TOC, w, day=.008, ra=ra)
    mep = [diem(0, v, .006) for v in (0, .2, .38, .56, .74, .9)] + [diem(.5, 1, .006)] + [diem(1, v, .006) for v in (.9, .74, .56, .38, .2, 0)]
    L.ong(mep, .0068, T.VIEN, .82, canh=4, muot=2)
    if L.gan:
        L.ong([diem(u, v, .01) for u, v in ((.26, .12), (.22, .4), (.4, .58), (.5, .42), (.42, .3))], .0052, T.VIEN, .75, canh=3, muot=2)
        L.ong([diem(u, v, .01) for u, v in ((.74, .12), (.78, .4), (.6, .58), (.5, .42), (.58, .3))], .0052, T.VIEN, .75, canh=3, muot=2)
        L.ong([diem(.5, v, .012) for v in (.5, .72, .93)], [.008, .004], T.VIEN, .8, canh=4, muot=2)
    if ngoc:
        L.hot(diem(.5, .22, .018), min(.02, rong * .3), T.NGOC)
    L.hot(diem(.5, 1.0, .006), .0085, T.VIEN, .85)


def mu(L):
    TOC, VIEN, NGOC = T.TOC, T.VIEN, T.NGOC
    tam = lambda y: (0, y, -.012)
    # đai mũ ôm sát trán, hai hàng hạt
    L.tien([(.19, 1.706), (.218, 1.712), (.226, 1.745), (.222, 1.79), (.205, 1.805)], (0, 0, -.012), TOC, .46, seg=40, sz=1.02)
    for y, r in ((1.714, .221), (1.792, .224)):
        L.vong(tam(y), r, r * 1.02, .0095, VIEN, .8)
    for i in range(36):
        a = i / 36 * 2 * PI
        L.hot((math.sin(a) * .228, 1.752, math.cos(a) * .232 - .012), .0135 if i % 3 == 0 else .0085, NGOC if i % 6 == 0 else VIEN)
    # hàng cánh mũ: cánh giữa trán cao nhất
    for do, cao, rong in ((0, .21, .072), (34, .165, .058), (-34, .165, .058), (66, .14, .052), (-66, .14, .052), (98, .12, .048), (-98, .12, .048), (132, .11, .046), (-132, .11, .046), (170, .11, .046), (-170, .11, .046)):
        a = do * PI / 180
        ra = np.array((math.sin(a), 0, math.cos(a)))
        la(L, ra * .222 + np.array((0, 1.79, -.012)), np.array((0, 1, 0)) + ra * .16, ra, cao, rong)
    # thân mũ tầng giữa, tầng cánh nhỏ, búi và nụ trên đỉnh
    L.tien([(.205, 1.8), (.185, 1.85), (.155, 1.9), (.12, 1.93), (.105, 1.945)], (0, 0, -.012), TOC, .38, seg=34)
    L.vong(tam(1.885), .166, .166, .01, VIEN, .75)
    for i in range(10):
        a = i / 10 * 2 * PI
        ra = np.array((math.sin(a), 0, math.cos(a)))
        la(L, ra * .16 + np.array((0, 1.892, -.012)), np.array((0, 1, 0)) - ra * .12, ra, .115 if i == 0 else .092, .04, ngoc=i % 2 == 0, w=.42)
    L.tien([(.105, 1.945), (.118, 1.975), (.108, 2.01), (.075, 2.035), (.045, 2.045), (.052, 2.062), (.04, 2.085), (.016, 2.105), (.006, 2.135), (0, 2.14)], (0, 0, -.012), TOC, .42, seg=22)
    for y, r, n in ((1.968, .119, 22), (2.02, .096, 18)):
        for i in range(n):
            a = i / n * 2 * PI
            L.hot((math.sin(a) * r, y, math.cos(a) * r - .012), .013, VIEN, .7)
    for s in (-1, 1):
        # dải mũ rủ trước vai
        day_ = noi([(s * .218, 1.75, -.1), (s * .262, 1.6, -.15), (s * .25, 1.43, -.17), (s * .262, 1.27, -.16), (s * .258, 1.1, -.15), (s * .278, .99, -.09)])
        L.tam(lambda u, v, day_=day_, s=s: day_(v) + np.array((s * (u - .5) * (.05 + .022 * math.sin(v * 12)), 0, .012 * math.sin(v * 16))), 4, 20, TOC, .36, day=.008)
        for lech in (-.028, .028):
            L.ong([day_(v) + np.array((lech + s * .008 * math.sin(v * 12), 0, .012 * math.sin(v * 16) + .006)) for v in np.linspace(0, 1, 11)], .0056, VIEN, .72, canh=5, muot=3)
        L.hot(day_(1.0) + np.array((0, -.022, .005)), .024, VIEN)
        L.hot(day_(0.0) + np.array((s * .018, 0, .01)), .032, VIEN)
        # hoa tai
        L.hot((s * .175, 1.245, -.006), .02, VIEN)
        L.ong([(s * .176, 1.232, -.004), (s * .182, 1.155, .01)], [.008, .016], VIEN, .7, canh=6)


def dau_cd():
    D = T.Nan((-.27, 1.13, -.28), (.27, 2.0, .28), .0038)
    D.nuong = True
    D.min_ = 1.0
    D.kim = .16
    D.loang_mat = .34
    T.dau_phat(D, False)
    M = Luoi(mu)

    def cao_len(v, n):          # mũ cao và ôm đầu như ảnh: hẹp bề ngang, kéo cao phần trên trán
        he = np.where(v[:, 1] > 1.706, 1.3, 1.0).astype(np.float32)
        v = v.copy()
        v[:, 0] *= .86
        v[:, 2] = (v[:, 2] + .012) * .9 - .012
        v[:, 1] = 1.706 + (v[:, 1] - 1.706) * he
        n = n / np.stack([np.full(len(v), .86), he, np.full(len(v), .9)], 1)
        return v, (n / np.linalg.norm(n, axis=1, keepdims=True)).astype(np.float32)

    M.nan_ = cao_len
    return [(D, 13000, 1800, PHONG_CD), (M, True, False)]


def mau(mod):
    global T
    T = mod
    return {'dai_sen': lambda: [(Luoi(dai_sen), True, False)],
            'than_cd': than_cd, 'than_bt': than_bt, 'cd_tay': cd_tay, 'dau_cd': dau_cd,
            'tay_bt': tay_bt, 'dau_ph': dau_ph, 'dau_vt': dau_vt}
