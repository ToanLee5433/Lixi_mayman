# Con nghê đồng ngồi chầu trên nắp đỉnh, nặn liền khối: đầu to mõm ngắn há miệng, mắt lồi có mí, bờm xoắn quanh cổ,
# hai chân trước chống thẳng, đuôi lửa dựng sau lưng. Một nước đồng, không vẽ con ngươi.
# Toạ độ trùng với đỉnh (huong_an.dinh_nghe): đế nghê ngồi trên chóp nắp cao 0,288.
import math
import numpy as np
import nen                      # noqa: F401  (đặt đường dẫn tới tuong)
import tuong as T

DONG = (150, 118, 66, 2)
PI = math.pi


def dung(gan):
    K = T.Nan((-.075, .262, -.095), (.075, .455, .095), .0009 if gan else .0022)
    K.bang = [DONG]
    K.min_ = .5

    def ong(ds, r, k=.003, **kw):
        if len(ds) > 2:
            m = T.duong(ds, 5)
            r = list(np.interp(np.linspace(0, 1, len(m)), np.linspace(0, 1, len(r)), r))
            ds = m
        K.ong(ds, r, DONG, k, **kw)

    # thân ngồi: mông, lưng dựng, ngực ưỡn
    for s in (-1, 1):
        K.cau((s * .022, .309, -.028), (.021, .027, .031), DONG, .008)
        K.cau((s * .034, .291, .002), (.012, .009, .020), DONG, .004)            # bàn chân sau
    ong([(0, .312, -.028), (0, .338, -.008), (0, .362, .010)], [.027, .026, .022], .008)
    K.cau((0, .336, .016), (.027, .032, .021), DONG, .008)
    # hai chân trước chống thẳng, bàn có ngón
    for s in (-1, 1):
        ong([(s * .019, .342, .020), (s * .024, .314, .036), (s * .024, .292, .038)], [.013, .0088, .0085], .005)
        K.cau((s * .024, .290, .047), (.0125, .0085, .0145), DONG, .003)
        for dx in (-.0045, .0045):
            K.ong([(s * .024 + dx, .297, .058), (s * .024 + dx, .285, .061)], [.0016, .0016], DONG, .001, cat=True)
    # cổ, đầu to, mõm ngắn há
    ong([(0, .350, .010), (0, .376, .022)], [.022, .022], .006)
    K.cau((0, .396, .024), (.031, .028, .028), DONG, .006)
    K.cau((0, .388, .050), (.023, .0135, .018), DONG, .004)
    K.cau((0, .397, .066), (.0115, .0085, .0075), DONG, .003)
    for s in (-1, 1):
        K.cau((s * .0065, .3955, .0735), (.0028, .0028, .003), DONG, .001, cat=True)          # lỗ mũi
    K.cau((0, .3675, .044), (.019, .0095, .019), DONG, .006)                                    # hàm dưới
    K.ong([(-.020, .3765, .064), (0, .3755, .071), (.020, .3765, .064)], [.0030, .0042, .0030], DONG, .0015, cat=True)
    K.ong([(-.020, .3765, .064), (-.027, .379, .052)], [.0030, .0026], DONG, .0015, cat=True)
    K.ong([(.020, .3765, .064), (.027, .379, .052)], [.0030, .0026], DONG, .0015, cat=True)
    for s in (-1, 1):
        # mắt lồi, mí trên và mày liền vào trán
        K.cau((s * .0145, .4020, .0520), .0068, DONG, .0008)
        K.cau((s * .0147, .4016, .0586), (.0028, .0030, .0018), DONG, .0004)
        ong([(s * .004, .409, .056), (s * .015, .4165, .055), (s * .026, .408, .048)], [.0028, .0036, .0026], .0015)
        ong([(s * .005, .422, .046), (s * .017, .427, .042), (s * .029, .420, .030)], [.0042, .0050, .0030], .005)
        # tai cụp ra sau
        ong([(s * .027, .412, .016), (s * .040, .418, .004), (s * .045, .427, -.006)], [.0085, .0062, .0030], .004, det=.7)
    # bờm: hai vòng lọn xoắn quanh cổ và gáy
    for vong, (rong, y0, z0, n) in enumerate(((.034, .388, .012, 11), (.030, .368, -.002, 9))):
        for i in range(n):
            a = -PI * .72 + 1.44 * PI * i / (n - 1) + PI / 2
            d = np.array((math.cos(a), math.sin(a), 0.0))
            t = np.array((-d[1], d[0], 0.0)) * (1 if d[0] > 0 else -1)
            g = np.array((0, y0, z0))
            ds = [g + d * rong * .6, g + d * rong + np.array((0, 0, -.006)), g + d * (rong + .011) + t * .006 + np.array((0, 0, -.014)),
                  g + d * (rong + .007) + t * .012 + np.array((0, 0, -.012))]
            ong([tuple(p) for p in ds], [.0088, .0074, .0058, .0036], .0025)
    # đuôi lửa dựng sau lưng
    for dx, h in ((-.020, .372), (0, .405), (.020, .366)):
        ong([(0, .300, -.056), (dx * .7, .325, -.078), (dx, h - .028, -.068), (dx * .6, h - .010, -.052), (dx * 1.5, h, -.058)],
            [.0095, .009, .0068, .0046, .0018], .002)
    return K


class Nghe:
    def luoi(self, gan):
        v, n, c, t = dung(gan).luoi(12000 if gan else 1100)
        # khe sẫm, gờ sáng nhẹ theo hướng mặt cho khối đọc rõ
        k = np.clip(.86 + .16 * n[:, 1] + .06 * n[:, 2], .66, 1.08)
        c = c.copy()
        c[:, :3] = np.clip(c[:, :3] * k[:, None], 0, 255)
        return v, n, c, t


def mon():
    return {'nghe': Nghe()}
