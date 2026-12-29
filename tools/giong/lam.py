"""Lồng tiếng nhân vật bàn bài. Đọc loi.json, sinh giọng bằng Piper vi_VN vais1000 (dữ liệu VAIS-1000, CC BY 4.0)
qua piper-tts, đổi cao độ cho từng nhân vật rồi gộp mỗi người một tệp mp3 nhỏ art/giong/{tên}.mp3, mốc thời gian ghi vào bai-giong-moc.js.
Tải mô hình: github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-vi_VN-vais1000-medium.tar.bz2
Chạy: python3 tools/giong/lam.py <mô hình Piper> <mô hình nghe lại sherpa-onnx-zipformer-vi-int8-2025-04-20>
(cần pip piper-tts sherpa-onnx soundfile numpy, và ffmpeg)"""
import difflib, json, os, re, subprocess, sys, tempfile
import wave
import numpy as np, soundfile as sf, sherpa_onnx
from piper import PiperVoice, SynthesisConfig

goc = os.path.join(os.path.dirname(__file__), '..', '..')
mo = sys.argv[1]
tts = PiperVoice.load(f'{mo}/vi_VN-vais1000-medium.onnx', config_path=f'{mo}/vi_VN-vais1000-medium.onnx.json')
# (đổi cao độ, tốc độ nói): Tí là bé trai lanh chanh, Na bé gái, Hai là thanh niên trầm, Tư là cô Tư.
# Đổi cao độ bằng asetrate (rubberband làm méo tiếng, máy nghe lại sai nhiều hơn).
nguoi = {'ti': (1.19, 1.12), 'na': (1.09, 1.07), 'hai': (.82, 1.08), 'tu': (.94, 1.0)}
# Giọng máy nói câu ngắn hay nuốt chữ: thu nhiều lần, cho máy nhận giọng nghe lại, giữ lần rõ nhất.
nghe = sys.argv[2]
may = sherpa_onnx.OfflineRecognizer.from_transducer(tokens=f'{nghe}/tokens.txt', encoder=f'{nghe}/encoder-epoch-12-avg-8.int8.onnx', decoder=f'{nghe}/decoder-epoch-12-avg-8.onnx', joiner=f'{nghe}/joiner-epoch-12-avg-8.int8.onnx')
chu = lambda s: re.sub(r'[^\w ]', '', s.lower()).strip()
def ro(x, sr, c):
    s = may.create_stream(); s.accept_waveform(sr, np.concatenate([np.zeros(sr // 3), x, np.zeros(sr // 3)]).astype(np.float32)); may.decode_stream(s)
    return difflib.SequenceMatcher(None, chu(c), chu(s.result.text)).ratio()
loi = json.load(open(os.path.join(os.path.dirname(__file__), 'loi.json'), encoding='utf-8'))
moc = {}
os.makedirs(f'{goc}/art/giong', exist_ok=True)
with tempfile.TemporaryDirectory() as tam:
    for ten, (cao, nhanh) in nguoi.items():
        manh, cho, t, diem = [], {}, 0.0, []
        for loai, cau in loi.items():
            cho[loai] = []
            for i, c in enumerate(cau):
                best = None
                for lan in range(14):
                    with wave.open(f'{tam}/a.wav', 'wb') as w: tts.synthesize_wav(', ' + c if lan % 2 else c, w, syn_config=SynthesisConfig(length_scale=cao / nhanh * (1 + .04 * (lan % 3)), noise_scale=.4 + .05 * (lan % 6), noise_w_scale=.6 + .08 * (lan % 4)))
                    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/a.wav', '-af',
                        f'asetrate=22050*{cao},aresample=24000,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=3:makeup=2',
                        '-ac', '1', f'{tam}/b.wav'], check=True)
                    y, sr = sf.read(f'{tam}/b.wav'); d = ro(y, sr, c)
                    if best is None or d > best[0]: best = (d, y)
                    if d > .99: break
                diem.append(best[0]); x = best[1]
                x = x * min(.9 / max(1e-4, np.abs(x).max()), .13 / max(1e-4, np.sqrt(np.mean(x * x))))  # mọi câu to như nhau
                cho[loai].append([round(t, 3), round(len(x) / sr, 3)])
                manh += [x, np.zeros(int(sr * .12))]; t += len(x) / sr + int(sr * .12) / sr
        sf.write(f'{tam}/all.wav', np.concatenate(manh), 24000)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/all.wav', '-b:a', '40k', f'{goc}/art/giong/{ten}.mp3'], check=True)
        moc[ten] = cho; print(ten, 'rõ', round(float(np.mean(diem)), 2), round(t, 1), 's', os.path.getsize(f'{goc}/art/giong/{ten}.mp3') // 1024, 'KB')
open(f'{goc}/bai-giong-moc.js', 'w', encoding='utf-8').write('// Sinh bởi tools/giong/lam.py, đừng sửa tay. Giọng: Piper vi_VN, dữ liệu VAIS-1000 (CC BY 4.0).\nconst BaiGiongMoc = ' + json.dumps({'loi': loi, 'moc': moc}, ensure_ascii=False, separators=(',', ':')) + ';\n')
