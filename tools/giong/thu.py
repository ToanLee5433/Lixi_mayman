"""Thử mọi giọng có sẵn trên vài câu, đo cao độ, tốc độ, chỗ nghỉ và độ đọc đúng, để chọn giọng cho từng vai.
Chạy: python tools/giong/thu.py <thư mục ra>"""
import json, sys
import numpy as np
from chung import SR, chinh, do_tieng, ghi_mp3, giong_nhau, nghe_lai, tts

CAU = [
    'Trời đất ơi, con heo của tui! Thôi kệ, Tết mà, vui là chính nghen.',
    'Mười phần vẹn cả mười phần, nhà trên xóm dưới quây quần đón xuân. Số... bốn mươi hai!',
    'Xạo ke! Lật lên coi!',
]
ra = sys.argv[1]
bang = []
for nhan, ten in tts().list_preset_voices():
    dong = {'ten': ten, 'nhan': nhan, 'cau': []}
    for i, c in enumerate(CAU):
        np.random.seed(2027)
        x = tts().infer(c, voice=ten, temperature=.8)
        y = chinh(np.asarray(x, dtype=np.float32), tts().sample_rate)
        nghe = nghe_lai(y, SR)
        dong['cau'].append({**do_tieng(y, SR), 'dung': round(giong_nhau(c, nghe), 3), 'nghe': nghe})
        ghi_mp3(y, f'{ra}/{ten}-{i + 1}.mp3')
    bang.append(dong)
    print(ten, nhan, [(d['f0'], d['bien_do'], d['dai'], d['dung']) for d in dong['cau']], flush=True)
with open(f'{ra}/do.json', 'w', encoding='utf-8') as f:
    json.dump(bang, f, ensure_ascii=False, indent=1)
