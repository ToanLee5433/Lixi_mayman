"""Tạo tệp tiếng cho web. Chạy: python tools/giong/tao.py [bai] [phao] [loto] [ve] [de]   (không ghi gì thì làm hết)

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
LE_TUNG_CAU = {'loto': 'mc', 've': 'de', 'de': 'de'}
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
        y, d = doc(ve.strip(), vai)
        manh += [y, np.zeros(int(SR * NHIP))]
        diem.append(d)
    d = min(diem)
    if d < .8:
        BAO_CAO.setdefault(ten_vai, []).append([cau, round(d, 2)])
    return np.concatenate(manh[:-1]), d


def bai():
    loi, moc = doc_json('loi.json'), {}
    for ten in ('ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di'):
        manh, cho = [], []
        for loai, caus in loi.items():
            for c in caus:
                manh.append(noi(c, ten)[0])
                cho.append(loai)
        x, m = goi(manh)
        moc[ten] = {loai: [m[i] for i, l in enumerate(cho) if l == loai] for loai in loi}
        ghi_mp3(x, f'{GOC}/art/giong/bai-{ten}.mp3', 40)
        print('bài', ten, round(len(x) / SR), 's', flush=True)
    ghi_js('bai-giong-moc.js', 'BaiGiongMoc', {'loi': loi, 'moc': moc})


def phao():
    loi, moc = doc_json('phao-loi.json'), {}
    # "ba con cua nha!" đọc liền một hơi cho các số hay gặp; số lớn hơn thì trang vẫn ghép hai đoạn.
    gop = [f'{d} {c}' for d in loi['dem'][1:10] for c in loi['con']]
    for ten in ('ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co'):
        cau = []
        for loai, ds in loi.items():
            if not loai.startswith('chao_') or loai == 'chao_' + ten:
                cau += ds
        cau = list(dict.fromkeys(cau + gop))
        x, m = goi([noi(c, ten)[0] for c in cau], .1)
        moc[ten] = dict(zip(cau, m))
        ghi_mp3(x, f'{GOC}/art/giong/phao-{ten}.mp3', 40)
        print('pháo', ten, round(len(x) / SR), 's', flush=True)
    ghi_js('phao-giong-moc.js', 'PhaoGiongMoc', {'loi': loi, 'moc': moc})


def le(bo):
    for caus in doc_json(f'{bo}-loi.json').values():
        for c in caus:
            ghi_mp3(noi(c, LE_TUNG_CAU[bo])[0], f'{GOC}/art/giong/c/{ma(c)}.mp3', 40)
    print(bo, 'xong', flush=True)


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
    viec = sys.argv[1:] or ['bai', 'phao', *LE_TUNG_CAU]
    for v in viec:
        if v == 'bai':
            bai()
        elif v == 'phao':
            phao()
        else:
            le(v)
    bang_co()
    os.makedirs('ra', exist_ok=True)
    json.dump(BAO_CAO, open('ra/cau-yeu.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('Câu máy nghe lại chưa chắc:', {k: len(v) for k, v in BAO_CAO.items()})
