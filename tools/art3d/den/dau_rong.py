# Một đầu rồng nặn liền khối (trường khoảng cách), dùng lại cho đầu tay ngai và hai góc cửa võng.
# Theo ảnh tay ngai (VTC News 2024): mõm ngắn vuông há rộng, mũi nở, mắt lồi có mí, mày và bờm hình đao lửa cuộn;
# sơn nâu đen điểm thếp vàng cũ, không vàng bóng, không chấm đỏ trắng.
# Toạ độ: gốc ở chỗ gáy nối vào tay ngai, mặt hướng +z, cao chừng 16 cm.
import math
import numpy as np
import tuong as T

SON = (66, 34, 22, 1)             # then nâu đen
VANG = (164, 116, 36, 1)          # thếp vàng cũ, không bóng
DONG = (118, 80, 26, 1)           # vàng sẫm trong khe
LOI = (86, 24, 16, 1)             # lòng miệng son sẫm
MAT = (24, 14, 10, 1)             # con ngươi

# bản thếp vàng toàn thân cho cửa võng
DOI_VANG = {SON: (156, 106, 30, 2), VANG: (222, 170, 62, 2), DONG: (188, 136, 44, 2), LOI: (112, 40, 20, 1), MAT: (70, 44, 16, 1)}


class Muot:
    """Bọc khối nặn: ống qua ba điểm trở lên thì lượn theo đường cong, không gãy khúc."""

    def __init__(self, K):
        self.K = K

    def __getattr__(self, ten):
        return getattr(self.K, ten)

    def ong(self, diem, r, *a, **kw):
        if len(diem) > 2:
            m = T.duong(diem, 5)
            r = list(np.interp(np.linspace(0, 1, len(m)), np.linspace(0, 1, len(r)), r))
            diem = m
        self.K.ong(diem, r, *a, **kw)


def dung(gan):
    v = .0016 if gan else .0036
    K = T.Nan((-.095, -.095, -.12), (.095, .13, .14), v)
    K.bang = [SON]
    K.min_ = .45
    goc, K = K, Muot(K)

    # cổ và sọ
    K.ong([(0, -.055, -.062), (0, -.018, -.028), (0, .008, .004)], [.027, .033, .036], SON, .012)
    K.cau((0, .014, .012), (.043, .036, .042), SON, .012)
    for s in (-1, 1):
        K.cau((s * .030, -.002, .018), (.021, .024, .024), SON, .010)                      # má bạnh
    # mõm trên ngắn, vuông: hai sống bên và sống giữa
    for s in (-1, 1):
        K.ong([(s * .017, .010, .032), (s * .017, .012, .082)], [.0185, .0165], SON, .010)
        K.ong([(s * .027, .002, .030), (s * .026, .001, .086)], [.0085, .0075], VANG, .004)   # viền môi trên
    K.ong([(0, .022, .030), (0, .026, .074), (0, .030, .090)], [.016, .012, .010], SON, .008)
    K.ong([(-.024, .001, .087), (-.010, .004, .098), (.010, .004, .098), (.024, .001, .087)], [.0078, .0082, .0082, .0078], VANG, .004)
    # mũi nở, lỗ mũi khoét
    for s in (-1, 1):
        K.cau((s * .0135, .029, .090), (.0135, .0115, .012), SON, .005)
        K.ong([(s * .004, .034, .094), (s * .017, .041, .090), (s * .027, .032, .086), (s * .022, .022, .090)], [.0036, .0042, .0036, .0024], VANG, .0025)
        K.cau((s * .0145, .0265, .103), (.0052, .0045, .006), LOI, .002, cat=True)
    # hàm dưới há rộng, môi dưới cong, lưỡi cuộn
    K.ong([(0, -.024, .008), (0, -.046, .040), (0, -.052, .068)], [.026, .018, .0135], SON, .010)
    for s in (-1, 1):
        K.ong([(s * .026, -.022, .016), (s * .022, -.040, .048), (s * .012, -.046, .074), (0, -.045, .082)], [.0085, .0072, .006, .0055], VANG, .004)
    K.ong([(0, -.026, .018), (0, -.036, .046), (0, -.034, .064), (0, -.024, .074), (0, -.020, .068)], [.0105, .0085, .0068, .005, .0034], LOI, .003)
    # răng nanh cong và hàng răng ngắn, thếp vàng sẫm
    for s in (-1, 1):
        K.ong([(s * .022, .000, .080), (s * .025, -.014, .087), (s * .022, -.025, .083)], [.0058, .0038, .0022], VANG, .002)
        K.ong([(s * .017, -.042, .064), (s * .021, -.030, .072), (s * .020, -.019, .070)], [.0054, .0036, .0022], VANG, .002)
        for z in (.046, .060):
            K.ong([(s * .024, -.001, z), (s * .024, -.011, z + .002)], [.0042, .0024], DONG, .0015)
    # mắt lồi, mí trên dày, mí dưới mảnh
    for s in (-1, 1):
        K.cau((s * .026, .035, .054), .0138, VANG, .002)
        K.cau((s * .0295, .0352, .0665), (.0068, .0068, .0048), MAT, .001)
        K.ong([(s * .010, .040, .062), (s * .021, .050, .066), (s * .035, .048, .060), (s * .042, .037, .049)], [.0040, .0052, .0050, .0032], SON, .0016)
        K.ong([(s * .012, .028, .064), (s * .026, .020, .064), (s * .040, .029, .050)], [.0026, .0032, .0026], SON, .0014)
        # mày đao lửa vút về sau
        K.ong([(s * .008, .052, .064), (s * .026, .064, .056), (s * .046, .060, .024), (s * .058, .070, -.002), (s * .052, .082, -.012)],
              [.0080, .0085, .0066, .0044, .0026], VANG, .004)
        for i, (x, z) in enumerate(((.022, .046), (.038, .032))):
            K.ong([(s * x, .062, z), (s * (x + .008), .078 + .004 * i, z - .018), (s * (x + .004), .088, z - .022)], [.0052, .0036, .0022], VANG, .003)
        # sừng nhánh
        K.ong([(s * .017, .046, .004), (s * .028, .076, -.028), (s * .030, .086, -.062), (s * .028, .104, -.078)], [.0095, .0074, .0056, .0032], DONG, .004)
        K.ong([(s * .028, .080, -.040), (s * .042, .100, -.044), (s * .040, .112, -.056)], [.0054, .0038, .0026], DONG, .003)
        # tai lá
        K.ong([(s * .036, .020, -.004), (s * .054, .032, -.018), (s * .064, .052, -.030)], [.010, .0085, .0026], SON, .004, det=.6)
        K.ong([(s * .042, .026, -.006), (s * .056, .038, -.019)], [.0042, .0024], VANG, .002)
        # râu mép cong ra rồi vểnh
        K.ong([(s * .026, .014, .086), (s * .046, .010, .076), (s * .062, .022, .058), (s * .064, .042, .050), (s * .054, .046, .054)],
              [.0048, .0042, .0036, .003, .0024], VANG, .002)
        # bờm đao lửa cuộn: bốn lưỡi mỗi bên, gốc to, đầu cuốn lên
        for i, (y0, dai, ngoc) in enumerate(((.030, .078, .040), (.008, .094, .036), (-.016, .090, .030), (-.036, .066, .024))):
            x0 = .034 - .002 * i
            ds = [(s * x0, y0, .004), (s * (x0 + .012), y0 - .006, -.028), (s * (x0 + .010), y0 + .004, -.006 - dai * .68),
                  (s * (x0 + .006), y0 + ngoc, -.004 - dai), (s * (x0 + .004), y0 + ngoc + .010, .012 - dai)]
            K.ong(ds, [.0105, .0092, .0066, .0042, .0026], VANG if i % 2 == 0 else DONG, .0045)
            K.ong([(px, py - .007, pz + .006) for px, py, pz in ds[:4]], [.006, .0055, .004, .0024], SON, .003)
    # râu cằm hai túm cuộn
    for s in (-1, 1):
        K.ong([(s * .006, -.056, .062), (s * .012, -.076, .048), (s * .014, -.078, .028), (s * .012, -.064, .024)], [.0078, .0058, .004, .0026], VANG, .003)
    K.ong([(0, -.056, .072), (0, -.082, .072), (0, -.090, .058)], [.0068, .0046, .0026], DONG, .003)
    return goc


def _hat(tam, r, mau, ngang, doc_):
    """Hạt tròn ít mặt (mắt của bản máy yếu)."""
    vi = np.linspace(-math.pi / 2, math.pi / 2, doc_ + 1)
    kinh = np.linspace(0, 2 * math.pi, ngang, endpoint=False)
    n = np.array([(math.cos(a) * math.sin(b), math.sin(a), math.cos(a) * math.cos(b)) for a in vi for b in kinh], np.float32)
    v = np.array(tam, np.float32) + n * np.array(r, np.float32)
    t = []
    for i in range(doc_):
        for j in range(ngang):
            a, b = i * ngang + j, i * ngang + (j + 1) % ngang
            if i:
                t.append((a, b, b + ngang))
            if i < doc_ - 1:
                t.append((a, b + ngang, a + ngang))
    return v, n, np.tile(np.array(mau, np.uint8), (len(v), 1)), np.array(t, np.int64)


def _ghep(manh):
    g, t = 0, []
    for v, _, _, i in manh:
        t.append(i + g)
        g += len(v)
    return (*(np.concatenate([m[k] for m in manh]) for k in range(3)), np.concatenate(t))


def _em_mau(c, t, lan=2):
    """Trộn màu với đỉnh kề cho ranh sơn và thếp khỏi răng cưa."""
    c = c.astype(np.float32)
    a = np.concatenate([t[:, 0], t[:, 1], t[:, 2], t[:, 1], t[:, 2], t[:, 0]])
    b = np.concatenate([t[:, 1], t[:, 2], t[:, 0], t[:, 0], t[:, 1], t[:, 2]])
    so = np.bincount(a, minlength=len(c))[:, None] + 1e-9
    for _ in range(lan):
        tong = np.stack([np.bincount(a, weights=c[b, k], minlength=len(c)) for k in range(3)], 1)
        c[:, :3] = .45 * c[:, :3] + .55 * tong / so
    return np.clip(np.rint(c), 0, 255).astype(np.uint8)


class DauRong:
    def __init__(self, doi=None, so=(13000, 2500)):
        self.doi, self.so = doi, so

    def luoi(self, gan):
        K = dung(gan)
        if self.doi:
            K.thay = self.doi
        K.agg = 2 if gan else 5
        v, n, c, t = K.luoi(self.so[0] if gan else self.so[1])
        c = _em_mau(c, t)
        if gan:
            return v, n, c, t
        # lưới giảm mặt nuốt mất mắt: đặt lại lòng mắt thếp và con ngươi thành hạt riêng
        vang, mat = ((self.doi or {}).get(m, m) for m in (VANG, MAT))
        hat = [(v, n, c, t)]
        for s in (-1, 1):
            hat.append(_hat((s * .0265, .035, .055), (.0142, .0142, .0142), vang, 8, 5))
            hat.append(_hat((s * .030, .0352, .0672), (.0066, .0066, .0048), mat, 6, 4))
        return _ghep(hat)


def mon():
    # dau_rong_nho: bản ít mặt cho đầu vươn trên long đình, mũi thuyền (nhỏ, nhiều cái)
    return {'dau_rong': DauRong(), 'dau_rong_vang': DauRong(DOI_VANG), 'dau_rong_nho': DauRong(DOI_VANG, (3000, 1200))}
