"""Lồng tiếng cho "Nổ Như Pháo". Cùng cách làm với lam.py (Piper vi_VN vais1000, dữ liệu VAIS-1000, CC BY 4.0;
nghe lại bằng sherpa-onnx để giữ lần đọc rõ nhất). Đọc phao-loi.json, ghi art/giong/phao-{tên}.mp3 và phao-giong-moc.js.
Câu đoán bầu cua ghép từ hai, ba đoạn ("Ít nhất," "ba con" "cua nha!") nên không phải thu mọi số với mọi con.
Chạy: python3 tools/giong/phao.py <mô hình Piper> <mô hình nghe lại sherpa-onnx-zipformer-vi-int8-2025-04-20>"""
import difflib, json, os, re, subprocess, sys, tempfile, wave
import numpy as np, soundfile as sf, sherpa_onnx
from piper import PiperVoice, SynthesisConfig

day = os.path.dirname(os.path.abspath(__file__))
goc = os.path.join(day, '..', '..')
mo, nghe = sys.argv[1], sys.argv[2]
tts = PiperVoice.load(f'{mo}/vi_VN-vais1000-medium.onnx', config_path=f'{mo}/vi_VN-vais1000-medium.onnx.json')
may = sherpa_onnx.OfflineRecognizer.from_transducer(tokens=f'{nghe}/tokens.txt', encoder=f'{nghe}/encoder-epoch-12-avg-8.int8.onnx', decoder=f'{nghe}/decoder-epoch-12-avg-8.onnx', joiner=f'{nghe}/joiner-epoch-12-avg-8.int8.onnx')
# (đổi cao độ, tốc độ nói) như lam.py
nguoi = {'ti': (1.19, 1.14), 'na': (1.09, 1.09), 'hai': (.82, 1.1), 'tu': (.94, 1.03)}
# Người máy dùng ké giọng bốn người trên, nên lời chào của ai thu ở giọng người đó mượn.
muon = {'ba': 'tu', 'bac': 'hai', 'chu': 'hai', 'co': 'tu'}
chu = lambda s: re.sub(r'[^\w ]', '', s.lower()).strip()

def ro(x, sr, c):
    s = may.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 3), x, np.zeros(sr // 3)]).astype(np.float32)); may.decode_stream(s)
    return difflib.SequenceMatcher(None, chu(c), chu(s.result.text)).ratio()

loi = json.load(open(os.path.join(day, 'phao-loi.json'), encoding='utf-8'))
moc = {}
os.makedirs(f'{goc}/art/giong', exist_ok=True)
with tempfile.TemporaryDirectory() as tam:
    for ten, (cao, nhanh) in nguoi.items():
        manh, cho, t, diem, kem = [], {}, 0.0, [], []
        for loai, cau in loi.items():
            if loai.startswith('chao_'):
                ai = loai[5:]
                if muon.get(ai, ai) != ten: continue
            for c in cau:
                if c in cho: continue
                best = None
                for lan in range(8):
                    with wave.open(f'{tam}/a.wav', 'wb') as w:
                        tts.synthesize_wav(', ' + c if lan % 2 else c, w, syn_config=SynthesisConfig(length_scale=cao / nhanh * (1 + .04 * (lan % 3)), noise_scale=.4 + .05 * (lan % 6), noise_w_scale=.6 + .08 * (lan % 4)))
                    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/a.wav', '-af',
                        f'asetrate=22050*{cao},aresample=24000,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=3:makeup=2',
                        '-ac', '1', f'{tam}/b.wav'], check=True)
                    y, sr = sf.read(f'{tam}/b.wav'); d = ro(y, sr, c)
                    if best is None or d > best[0]: best = (d, y)
                    if d > .93: break
                diem.append(best[0]); x = best[1]
                if best[0] < .6: kem.append((c, round(best[0], 2)))
                x = x * min(.9 / max(1e-4, np.abs(x).max()), .13 / max(1e-4, np.sqrt(np.mean(x * x))))
                cho[c] = [round(t, 3), round(len(x) / sr, 3)]
                manh += [x, np.zeros(int(sr * .1))]; t += len(x) / sr + int(sr * .1) / sr
        sf.write(f'{tam}/all.wav', np.concatenate(manh), 24000)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/all.wav', '-b:a', '32k', f'{goc}/art/giong/phao-{ten}.mp3'], check=True)
        moc[ten] = cho
        print(ten, 'rõ', round(float(np.mean(diem)), 2), round(t, 1), 's', os.path.getsize(f'{goc}/art/giong/phao-{ten}.mp3') // 1024, 'KB', 'kém:', kem, flush=True)

with open(f'{goc}/phao-giong-moc.js', 'w', encoding='utf-8') as f:
    f.write('// Sinh bởi tools/giong/phao.py, đừng sửa tay. Giọng: Piper vi_VN, dữ liệu VAIS-1000 (CC BY 4.0).\nconst PhaoGiongMoc = ' + json.dumps({'loi': loi, 'moc': moc}, ensure_ascii=False, separators=(',', ':')) + ';\n')
