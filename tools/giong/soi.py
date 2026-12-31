"""Giọng quản trò "Sói Về Ăn Tết": đọc soi-loi.json bằng Piper vi_VN vais1000 (dữ liệu VAIS-1000, CC BY 4.0),
hạ giọng và nói chậm cho ra ông từ giữ đình, gộp thành art/giong/soi.mp3, mốc thời gian và chữ ghi vào soi-giong-moc.js.
Chỉ thu câu không có tên người, nên ai nghe cũng như ai và không lộ gì.
Chạy: python tools/giong/soi.py <thư mục có vi_VN-vais1000-medium.onnx>   (cần piper-tts, numpy, soundfile, ffmpeg)"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np, soundfile as sf
from piper import PiperVoice, SynthesisConfig

day = os.path.dirname(os.path.abspath(__file__))
goc = os.path.join(day, '..', '..')
mo = sys.argv[1]
tts = PiperVoice.load(os.path.join(mo, 'vi_VN-vais1000-medium.onnx'), config_path=os.path.join(mo, 'vi_VN-vais1000-medium.onnx.json'))
CAO, NHANH = .86, .9
loi = json.load(open(os.path.join(day, 'soi-loi.json'), encoding='utf-8'))
moc, manh, t = {}, [], 0.0
with tempfile.TemporaryDirectory() as tam:
    for loai, cau in loi.items():
        moc[loai] = []
        for c in cau:
            best = None
            for lan in range(4):  # giữ lần đọc có độ dài ở giữa: lần nuốt chữ thì ngắn bất thường, lần ngân thì dài
                with wave.open(f'{tam}/a.wav', 'wb') as w:
                    tts.synthesize_wav(c, w, syn_config=SynthesisConfig(length_scale=CAO / NHANH * (1 + .03 * lan), noise_scale=.5, noise_w_scale=.7))
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/a.wav', '-af',
                    f'asetrate=22050*{CAO},aresample=24000,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,highpass=f=70,bass=g=3,aecho=0.85:0.7:38:0.18,acompressor=threshold=-20dB:ratio=3:makeup=2',
                    '-ac', '1', f'{tam}/b.wav'], check=True)
                y, sr = sf.read(f'{tam}/b.wav')
                best = (best or []) + [y]
            y = sorted(best, key=len)[2]
            y = y * min(.9 / max(1e-4, np.abs(y).max()), .13 / max(1e-4, np.sqrt(np.mean(y * y))))
            moc[loai].append([round(t, 3), round(len(y) / sr, 3)])
            manh += [y, np.zeros(int(sr * .15))]; t += len(y) / sr + int(sr * .15) / sr
    sf.write(f'{tam}/all.wav', np.concatenate(manh), 24000)
    os.makedirs(f'{goc}/art/giong', exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/all.wav', '-b:a', '40k', f'{goc}/art/giong/soi.mp3'], check=True)
open(f'{goc}/soi-giong-moc.js', 'w', encoding='utf-8', newline='\n').write(
    '// Sinh bởi tools/giong/soi.py, đừng sửa tay. Giọng: Piper vi_VN, dữ liệu VAIS-1000 (CC BY 4.0).\nconst SoiGiong = ' + json.dumps({'loi': loi, 'moc': moc}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(round(t, 1), 's', os.path.getsize(f'{goc}/art/giong/soi.mp3') // 1024, 'KB')
