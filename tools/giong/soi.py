"""Giọng quản trò "Sói Về Ăn Tết": ông từ giữ đình, đọc chậm, trầm, có chỗ nghỉ, hơi vang trong đình vắng.
Đọc soi-loi.json bằng VieNeu-TTS v3 Turbo (Apache 2.0, giọng có sẵn "Thiền Tâm Đức"), gộp thành art/giong/soi.mp3,
mốc thời gian và chữ ghi vào soi-giong-moc.js. Chỉ thu câu không có tên người, nên ai nghe cũng như ai và không lộ gì.
Chạy trên máy GitHub (.github/workflows/giong-soi.yml); đẩy nhánh claude/giong-ma-soi khi sửa tools/giong là tự chạy."""
import json, os, re
import numpy as np
from chung import SR, doc, ghi_mp3, goi

DAY = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.join(DAY, '..', '..')
VAI = {'giong': 'Thiền Tâm Đức', 'cao': .92, 'nhanh': .92, 'dien': True, 'them': 'apad=pad_dur=0.14,aecho=0.85:0.7:38:0.18,bass=g=3'}
NGHI = .55  # giữa hai câu trong một lời: cho người nghe rợn một chút
# Đọc khác chữ trên màn: "..." là chỗ ông từ ngập ngừng trước điều chẳng lành.
DOC = {
    'Đêm ba mươi, làng Dê Lộc đỏ đèn gói bánh. Nghe đâu có sói đội lốt khách, mò về ăn Tết.': 'Đêm ba mươi... làng Dê Lộc đỏ đèn gói bánh. Nghe đâu... có sói đội lốt khách, mò về ăn Tết.',
    'Năm nay làng ta đón Tết đông vui lắm. Mà hình như, đông hơn mọi năm một hai người.': 'Năm nay làng ta đón Tết đông vui lắm. Mà hình như... đông hơn mọi năm... một hai người.',
    'Đêm xuống rồi. Ai cũng chọn một người, rồi ngồi yên nghe gió.': 'Đêm xuống rồi. Ai cũng chọn một người... rồi ngồi yên, nghe gió.',
    'Khuya lắm rồi. Đừng nhìn sang nhà bên nhé.': 'Khuya lắm rồi... Đừng nhìn sang nhà bên nhé.',
    'Sáng rồi. Đếm đi đếm lại vẫn đủ người. Lạ thật đấy.': 'Sáng rồi. Đếm đi, đếm lại... vẫn đủ người. Lạ thật đấy.',
    'Gà gáy ba hồi. Có chiếu trải sẵn mà người chẳng thấy đâu.': 'Gà gáy ba hồi. Có chiếu trải sẵn... mà người chẳng thấy đâu.',
    'Hồ ly lừa được cả làng lẫn bầy sói.': 'Hồ ly lừa được cả làng... lẫn bầy sói.',
    'Cả làng mê tiếng loa kẹo kéo rồi. Anh Kẹo Kéo hát vang cả sân đình.': 'Cả làng mê tiếng loa kẹo kéo rồi... Anh Kẹo Kéo hát vang cả sân đình.',
    'Con sói ăn mảnh dọn sạch cả bầy lẫn làng. Một mình một mâm cỗ Tết.': 'Con sói ăn mảnh dọn sạch cả bầy lẫn làng... Một mình một mâm cỗ Tết.',
}
yeu = []


def noi(cau):
    manh = []
    for ve in re.split(r'(?<=[.?!])\s+(?=[A-ZÀ-Ỹ])', DOC.get(cau, cau)):
        y, d, nghe = doc(ve, VAI)
        if d < .8:
            yeu.append([ve, round(d, 2), nghe])
        manh += [y, np.zeros(int(SR * NGHI))]
    return np.concatenate(manh[:-1])


loi = json.load(open(os.path.join(DAY, 'soi-loi.json'), encoding='utf-8'))
ds = [(loai, noi(c)) for loai, cau in loi.items() for c in cau]
x, m = goi([y for _, y in ds], .15)
ghi_mp3(x, f'{GOC}/art/giong/soi.mp3', 40)
moc = {loai: [mm for (l, _), mm in zip(ds, m) if l == loai] for loai in loi}
with open(f'{GOC}/soi-giong-moc.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write('// Sinh bởi tools/giong/soi.py, đừng sửa tay. Giọng: VieNeu-TTS v3 Turbo (Apache 2.0).\nconst SoiGiong = '
            + json.dumps({'loi': loi, 'moc': moc}, ensure_ascii=False, separators=(',', ':')) + ';\n')
# Nghe thử: lời mở màn, một lời đêm, một lời sáng có người vắng.
mau = [y for loai, y in ds if loai == 'mo'] + [next(y for loai, y in ds if loai == l) for l in ('dem', 'sang')]
ghi_mp3(goi(mau, .9)[0], f'{GOC}/ra/mau/quan.mp3', 64)
print(round(len(x) / SR, 1), 's', os.path.getsize(f'{GOC}/art/giong/soi.mp3') // 1024, 'KB')
print('Câu máy nghe lại chưa chắc:', json.dumps(yeu, ensure_ascii=False))
