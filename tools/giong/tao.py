"""Tạo tệp tiếng cho web. Chạy: python tools/giong/tao.py bai:ti phao:na loto ve de ghep   (GitHub Actions chia mỗi việc một máy)

- Vai và giọng: tools/giong/vai.json (giọng có sẵn của VieNeu, chỉnh cao thấp, nhanh chậm cho hợp tuổi).
- Lời: loi.json (bàn bài), phao-loi.json (Nổ Như Pháo), loto-loi.json và ve-loi.json (sinh bằng loi-co-san.cjs),
  de-loi.json (chuyện cười, câu đố). Thêm nhân vật hay câu mới chỉ cần sửa các tệp này.
- doc.json: cách ĐỌC một câu khi khác chữ hiện trên màn. Dấu "|" là một nhịp nghỉ (trước câu chốt, giữa hai vế).
Trò khác (Ma Sói, đi chùa...) muốn có giọng: thêm một vai vào vai.json, một tệp <bộ>-loi.json dạng {"loại": ["câu", ...]},
rồi khai trong LE_TUNG_CAU bên dưới; trên trang gọi Giong.cau('<bộ>', chữ) (xem giong.js)."""
import hashlib, json, os, sys, unicodedata
import numpy as np
from chung import SR, doc, ghi_mp3, goi

DAY = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.join(DAY, '..', '..')
NHIP = .38  # một nhịp nghỉ "|"
doc_json = lambda ten: json.load(open(os.path.join(DAY, ten), encoding='utf-8'))
VAI = doc_json('vai.json')
DOC = doc_json('doc.json')
# Bộ lẻ từng câu một tệp (tải khi cần): tên bộ -> vai đọc.
LE_TUNG_CAU = {'loto': 'mc', 've': 'de', 'de': 'de', 'me': 'me'}
BAO_CAO = {}


def ma(chu):
    """Tên tệp của một câu: FNV-1a 32 bit, viết cơ số 36. giong.js tính y hệt."""
    h = 0x811c9dc5
    for b in unicodedata.normalize('NFC', chu).encode('utf-8'):
        h = ((h ^ b) * 0x01000193) & 0xffffffff
    s = ''
    while True:
        h, d = divmod(h, 36)
        s = '0123456789abcdefghijklmnopqrstuvwxyz'[d] + s
        if not h:
            return s


def noi(cau, ten_vai):
    """Một câu theo vai, ghép các vế ngăn bởi "|" với một nhịp nghỉ."""
    vai = VAI[ten_vai]
    manh, diem = [], []
    for ve in DOC.get(cau, cau).split('|'):
        # rieng: vài câu cần đọc khác nhịp thường của vai (mẹ ngân 'hai rưỡi', bật 'BA!').
        y, d, nghe = doc(ve.strip(), {**vai, **vai.get('rieng', {}).get(cau, {})}, 10 if cau in vai.get('rieng', {}) else 5)
        manh += [y, np.zeros(int(SR * NHIP))]
        diem.append((d, nghe))
    d, nghe = min(diem)
    if d < .8:
        BAO_CAO.setdefault(ten_vai, []).append([cau, round(d, 2), nghe])
    return np.concatenate(manh[:-1]), d


# Giọng nào cũng đọc được mọi câu, nên mỗi (bộ, vai) là một việc riêng, chạy song song trên nhiều máy rồi ghép lại.
VAI_BO = {'bai': ('ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di'), 'phao': ('ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co')}
MOC = os.path.join(GOC, 'ra', 'moc')


def cau_cua(bo, ten):
    """Danh sách câu một vai cần thu cho một bộ, kèm khoá để ghi mốc."""
    if bo == 'bai':
        return [((loai, i), c) for loai, ds in doc_json('loi.json').items() for i, c in enumerate(ds)]
    loi = doc_json('phao-loi.json')
    cau = [c for loai, ds in loi.items() if not loai.startswith('chao_') or loai == 'chao_' + ten for c in ds]
    # "ba con cua nha!" đọc liền một hơi cho các số hay gặp; số lớn hơn thì trang vẫn ghép hai đoạn.
    cau += [f'{d} {c}' for d in loi['dem'][1:6] for c in loi['con']]
    return [(c, c) for c in dict.fromkeys(cau)]


def goi_vai(bo, ten):
    ds = cau_cua(bo, ten)
    x, m = goi([noi(c, ten)[0] for _, c in ds], .12 if bo == 'bai' else .1)
    ghi_mp3(x, f'{GOC}/art/giong/{bo}-{ten}.mp3', 32)
    os.makedirs(MOC, exist_ok=True)
    json.dump([[k, mm] for (k, _), mm in zip(ds, m)], open(f'{MOC}/{bo}-{ten}.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(bo, ten, round(len(x) / SR), 's', flush=True)


def le(bo, phan=''):
    """phan "1/3": chỉ làm phần thứ hai trong ba, để bộ dài chia cho nhiều máy."""
    k, n = map(int, (phan or '0/1').split('/'))
    ds = [c for caus in doc_json(f'{bo}-loi.json').values() for c in caus]
    for c in ds[k::n]:
            ghi_mp3(noi(c, LE_TUNG_CAU[bo])[0], f'{GOC}/art/giong/c/{ma(c)}.mp3', 40)
    print(bo, 'xong', flush=True)


def mau(ten):
    """Giọng dự phòng để người dùng nghe chọn: vài câu tiêu biểu, để ở ra/mau/, không lên web."""
    if ten.startswith('me'):
        return mau_me(ten)
    loi = doc_json('loi.json')
    y = [np.concatenate([noi(loi[l][0], ten)[0], np.zeros(int(SR * .35))]) for l in ('chao', 'chat', 'bichat', 'nhat', 'bet')]
    ghi_mp3(np.concatenate(y), f'{GOC}/ra/mau/{ten}.mp3', 64)


def mau_me(ten):
    """Nghe thử mẹ đếm đúng nhịp trong trò: mỗi mức cách nhau chừng một giây rưỡi, "BA!" bật to."""
    loi = doc_json('me-loi.json')
    x = np.zeros(int(SR * 13))
    for luc, cau, to in zip((0, 2, 3.6, 5.3, 7), loi['dem'], (1, 1, 1, 1, 1.35)):
        y = noi(cau, ten)[0]
        i = int(SR * luc)
        x[i:] = 0  # câu sau cắt câu trước, như trong trò
        x[i:i + len(y)] = y[:len(x) - i] * to
    t = int(SR * 8.6)
    for cau in (loi['goi'][8], loi['goi'][6], loi['khac'][0]):
        y = noi(cau, ten)[0]
        x = np.concatenate([x[:t], y])
        t = len(x) + int(SR * .6)
        x = np.concatenate([x, np.zeros(int(SR * .6))])
    ghi_mp3(np.clip(x, -1, 1), f'{GOC}/ra/mau/dem-{ten}.mp3', 64)


def ghep():
    """Ghép mốc của các vai thành hai tệp mốc trang web dùng, và bảng câu đã có tiếng."""
    for bo, ten_tep, bien in (('bai', 'bai-giong-moc.js', 'BaiGiongMoc'), ('phao', 'phao-giong-moc.js', 'PhaoGiongMoc')):
        moc = {}
        for ten in VAI_BO[bo]:
            ds = json.load(open(f'{MOC}/{bo}-{ten}.json', encoding='utf-8'))
            if bo == 'bai':
                moc[ten] = {loai: [m for (l, _), m in ds if l == loai] for loai in doc_json('loi.json')}
            else:
                moc[ten] = dict(ds)
        ghi_js(ten_tep, bien, {'loi': doc_json('loi.json' if bo == 'bai' else 'phao-loi.json'), 'moc': moc})
    bang_co()


def ghi_js(ten, bien, data):
    with open(os.path.join(GOC, ten), 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Sinh bởi tools/giong/tao.py, đừng sửa tay. Giọng: VieNeu-TTS v3 Turbo (Apache 2.0).\n'
                f'const {bien} = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n')


def bang_co():
    """giong-co.js: câu nào đã có tiếng thu sẵn. Bản thu đổi thì số v đổi để máy người chơi tải lại."""
    co, dau = {}, hashlib.sha1()
    for bo in LE_TUNG_CAU:
        ds = []
        for caus in doc_json(f'{bo}-loi.json').values():
            for c in caus:
                tep = f'{GOC}/art/giong/c/{ma(c)}.mp3'
                if os.path.exists(tep):
                    ds.append(ma(c))
                    dau.update(open(tep, 'rb').read())
        co[bo] = ' '.join(ds)
    ghi_js('giong-co.js', 'GiongCo', {'v': dau.hexdigest()[:6], **co})


if __name__ == '__main__':
    # Mỗi việc là "bai:ti", "phao:na", "loto", "ve", "de" hoặc "ghep".
    for v in sys.argv[1:]:
        bo, _, ten = v.partition(':')
        if bo == 'mau':
            mau(ten)
        elif bo in VAI_BO:
            goi_vai(bo, ten)
        elif bo == 'ghep':
            ghep()
        else:
            le(bo, ten)
    if BAO_CAO:
        print('Câu máy nghe lại chưa chắc:', json.dumps(BAO_CAO, ensure_ascii=False))
