# Con nghê đồng ngồi chầu trên nắp đỉnh, nặn liền khối: đầu to mõm ngắn há miệng, mắt lồi có mày lửa, miệng há lộ nanh, bờm lửa xoè, xoáy lông ở vai và mông,
# hai chân trước chống thẳng, đuôi lửa dựng sau lưng. Một nước đồng, không vẽ con ngươi.
# Toạ độ trùng với đỉnh (huong_an.dinh_nghe): đế nghê ngồi trên chóp nắp cao 0,288.
import math
import numpy as np
import nen
import tuong as T

DONG = (150, 118, 66, 2)
SANG = (196, 164, 98, 2)                                   # gờ mòn bóng: răng nanh, tròng mắt, đầu mày
SAM = (52, 36, 20, 1)                                      # lòng miệng, con ngươi
PI = math.pi


def dung(gan):
    K = T.Nan((-.075, .262, -.095), (.075, .458, .095), .0008 if gan else .0022)
    K.bang = [DONG]
    K.min_ = .5

    def ong(ds, r, k=.003, mau=DONG, **kw):
        if len(ds) > 2:
            m = T.duong(ds, 5)
            r = list(np.interp(np.linspace(0, 1, len(m)), np.linspace(0, 1, len(r)), r))
            ds = m
        K.ong(ds, r, mau, k, **kw)

    def xoay_oc(c, ban, s, quay_=2.1, r=.0017):           # xoáy lông: đường xoắn ốc đắp lên sườn một khối elip
        pts = []
        for i in range(18):
            u = i / 17
            g, d = u * quay_ * 2 * PI * s, .92 * (1 - .82 * u)
            dy, dz = ban[1] * d * math.sin(g) * .8, ban[2] * d * math.cos(g) * .8
            trong = max(0.0, 1 - (dy / ban[1]) ** 2 - (dz / ban[2]) ** 2)
            pts.append((c[0] + s * ban[0] * math.sqrt(trong), c[1] + dy, c[2] + dz))
        K.ong(pts, [r] * len(pts), DONG, .0009)

    # thân ngồi: mông, lưng dựng, ngực ưỡn
    for s in (-1, 1):
        c, ban = (s * .022, .309, -.028), (.021, .027, .031)
        K.cau(c, ban, DONG, .008)
        xoay_oc(c, ban, s)
        K.cau((s * .034, .291, .002), (.012, .009, .020), DONG, .004)            # bàn chân sau
    ong([(0, .312, -.028), (0, .338, -.008), (0, .362, .010)], [.027, .026, .022], .008)
    K.cau((0, .336, .016), (.027, .032, .021), DONG, .008)
    for k, y in enumerate((.352, .337, .322)):                                   # yếm ngực xếp lớp vảy cong
        w = .017 - .003 * k
        K.ong(K.dan([(-w, y + .006), (-w * .5, y), (0, y - .004), (w * .5, y), (w, y + .006)], .0004), [.0017] * 33, DONG, .001)
    # hai chân trước chống thẳng, bàn có ngón, khuỷu có ngọn lông lửa
    for s in (-1, 1):
        ong([(s * .019, .342, .020), (s * .025, .314, .036), (s * .025, .292, .038)], [.0125, .0082, .0080], .005)
        xoay_oc((s * .022, .340, .020), (.011, .014, .012), s, 1.6, .0014)
        K.cau((s * .025, .290, .047), (.0128, .0085, .0145), DONG, .003)
        for dx in (-.0046, 0, .0046):
            K.cau((s * .025 + dx, .2885, .060), (.0027, .0036, .0042), DONG, .001)
        ong([(s * .027, .318, .030), (s * .037, .330, .018), (s * .040, .350, .012)], [.0048, .0032, .0008], .002)
        ong([(s * .028, .305, .032), (s * .039, .312, .020), (s * .045, .326, .014)], [.0040, .0028, .0008], .002)
    # cổ và sọ
    ong([(0, .350, .010), (0, .380, .020)], [.021, .022], .006)
    K.cau((0, .403, .020), (.031, .024, .026), DONG, .006)
    # hàm trên bẹt, mũi hếch hai lỗ cuộn
    K.cau((0, .3915, .045), (.0245, .0098, .021), DONG, .004)
    K.cau((0, .3985, .064), (.0115, .0080, .0078), DONG, .003)
    for s in (-1, 1):
        K.cau((s * .0105, .3955, .0650), (.0068, .0062, .0062), DONG, .002)
        K.cau((s * .0092, .3950, .0725), (.0027, .0025, .0032), SAM, .0006, cat=True)
    # hàm dưới há trễ, lòng miệng sẫm, lưỡi uốn
    K.ong([(0, .366, .016), (0, .3615, .050)], [.014, .0105], DONG, .004)
    K.cau((0, .360, .052), (.019, .0062, .012), DONG, .003)
    K.cau((0, .3755, .030), (.019, .0085, .016), SAM, .001)
    ong([(0, .366, .034), (0, .3672, .048), (0, .3668, .058)], [.0060, .0050, .0022], .0015)
    # bốn nanh và hàng răng
    for s in (-1, 1):
        K.ong([(s * .0165, .3865, .0600), (s * .0182, .3775, .0655), (s * .0175, .3708, .0650)], [.0033, .0021, .0004], SANG, .0008)
        K.ong([(s * .0140, .3640, .0580), (s * .0152, .3718, .0625), (s * .0150, .3795, .0615)], [.0029, .0019, .0004], SANG, .0008)
        K.ong([(s * .017, .378, .022), (s * .027, .378, .036), (s * .022, .386, .052)], [.0048, .0042, .0022], DONG, .002)   # mép miệng cuộn
    for x in (-.0095, -.0048, 0, .0048, .0095):
        K.cau((x, .3825, .0645 - abs(x) * .45), (.0021, .0030, .0020), SANG, .0005)
        K.cau((x, .3668, .0615 - abs(x) * .45), (.0019, .0024, .0018), SANG, .0005)
    for s in (-1, 1):
        # mắt lồi tròn, con ngươi, mí đắp và mày lửa vểnh
        K.cau((s * .0158, .4072, .0455), .0090, SANG, .001)
        K.cau((s * .0160, .4062, .0547), (.0027, .0029, .0019), SAM, .0003)
        K.ong([(s * .0158 + .0094 * math.cos(g), .4072 + .0078 * math.sin(g), .0505 - .002 * abs(math.cos(g))) for g in np.linspace(-.1, PI + .1, 13)], [.0030] * 13, DONG, .0009)   # mí trên trễ
        ong([(s * .0035, .4135, .0585), (s * .0145, .4225, .0560), (s * .0290, .4205, .0455), (s * .0400, .4300, .0330), (s * .0440, .4440, .0280)],
            [.0040, .0052, .0040, .0024, .0007], .0015)
        ong([(s * .022, .421, .048), (s * .027, .431, .042), (s * .026, .442, .040)], [.0030, .0022, .0006], .0012)
        # má phính và gò má có xoáy
        K.cau((s * .0250, .3900, .030), (.0090, .0090, .0100), DONG, .004)
        xoay_oc((s * .0250, .3900, .030), (.0090, .0090, .0100), s, 1.7, .0012)
        # tai lá vểnh ngang
        ong([(s * .028, .408, .012), (s * .044, .414, .000), (s * .055, .427, -.006)], [.0080, .0058, .0009], .0025, det=.55)
    # trán có bướu và ba ngọn lửa
    K.cau((0, .4190, .0430), (.0070, .0062, .0060), SANG, .0015)
    for dx, h in ((-.010, .440), (0, .452), (.010, .440)):
        ong([(dx * .3, .421, .036), (dx * .9, .431, .030), (dx * .5, .437, .026), (dx, h, .018)], [.0048, .0038, .0026, .0006], .0015)
    # râu cằm ba lọn nhọn
    for x, y1 in ((-.012, .337), (0, .330), (.012, .337)):
        ong([(x * .6, .360, .048), (x * 1.25, .350, .056), (x * .8, y1 + .006, .050), (x * 1.4, y1, .055)], [.0042, .0036, .0024, .0006], .0015)
    # bờm lửa: hai lớp lọn nhọn xoè quanh đầu rồi hất ra sau
    for lop, (z0, n, dai_, r0) in enumerate(((.012, 11, .024, .0078), (-.004, 10, .030, .0082))):
        for i in range(n):
            a = -PI * .30 + 1.60 * PI * i / (n - 1)
            d = np.array((math.cos(a), math.sin(a), 0.0))
            t = np.array((-d[1], d[0], 0.0)) * (1 if d[0] > 0 else -1) * (1 if i % 2 else .55)
            g = np.array((0, .392 - .006 * lop, z0))
            ds = [g + d * .022, g + d * .032 + np.array((0, 0, -.008)) - t * .004,
                  g + d * (.030 + dai_ * .55) + t * .005 + np.array((0, .002, -.016)),
                  g + d * (.028 + dai_ * .85) + t * .002 + np.array((0, .008, -.022)),
                  g + d * (.028 + dai_) + t * .007 + np.array((0, .014, -.024))]
            ong([tuple(p) for p in ds], [r0, r0 * .82, r0 * .52, r0 * .28, .0006], .0014)
    # sống lưng gai tròn và đuôi lửa dựng
    for i, (y, z) in enumerate(((.352, -.014), (.338, -.028), (.322, -.046))):
        K.cau((0, y, z), (.0048, .0062, .0062), DONG, .0015)
    for dx, h, z1 in ((-.024, .372, -.060), (-.010, .398, -.072), (.004, .418, -.060), (.018, .386, -.074), (.028, .362, -.058)):
        ong([(0, .300, -.056), (dx * .6, .322, -.080), (dx * 1.1, (h + .325) / 2, -.066 + dx * .2), (dx * .5, h - .016, z1 - .008), (dx * 1.3, h, z1 + .006)],
            [.0095, .0085, .0060, .0036, .0006], .0018)
    return K


class Nghe:
    gan_ = None

    def luoi(self, gan):
        if self.gan_ is None:
            v, n, c, t = dung(True).luoi(16000)
            # khe sẫm, gờ sáng nhẹ theo hướng mặt cho khối đọc rõ
            k = np.clip(.86 + .16 * n[:, 1] + .06 * n[:, 2], .66, 1.08)
            c = c.copy()
            c[:, :3] = np.clip(c[:, :3] * k[:, None], 0, 255)
            self.gan_ = (v, n, c, t)
        if gan:
            return self.gan_
        return nen.giam(*self.gan_, 3600)                 # bản nhẹ gộp từ bản đẹp: dựng thẳng lưới thô thì ngọn lửa vỡ nát


def mon():
    return {'nghe': Nghe()}
