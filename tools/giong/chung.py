"""Phần dùng chung để tạo tiếng: đọc bằng VieNeu-TTS v3 Turbo (Apache 2.0, giọng có sẵn đã được người thu đồng ý),
nghe lại bằng sherpa-onnx để giữ lần đọc đúng chữ đúng dấu nhất, rồi cắt lặng, chỉnh to đều và nén nhỏ.
Chạy trên GitHub Actions (.github/workflows/giong.yml) vì cần nhiều bộ nhớ hơn máy nhà.
Cần: pip install vieneu==3.9.2 sherpa-onnx soundfile librosa, ffmpeg, và thư mục ASR trong biến NGHE_LAI."""
import difflib, os, re, subprocess, tempfile, unicodedata
import numpy as np
import soundfile as sf

SR = 24000  # đủ trong cho tiếng nói trên loa điện thoại, giải nén ra cũng nhẹ bộ nhớ
NHIET = (0.8, 0.9, 0.7, 1.0)
_tts = _may = None


def tts():
    global _tts
    if _tts is None:
        from vieneu import Vieneu
        _tts = Vieneu()
    return _tts


def may_nghe():
    global _may
    if _may is None:
        import sherpa_onnx
        d = os.environ['NGHE_LAI']
        _may = sherpa_onnx.OfflineRecognizer.from_transducer(
            tokens=f'{d}/tokens.txt', encoder=f'{d}/encoder-epoch-12-avg-8.int8.onnx',
            decoder=f'{d}/decoder-epoch-12-avg-8.onnx', joiner=f'{d}/joiner-epoch-12-avg-8.int8.onnx', num_threads=4)
    return _may


def chuan(s):
    s = unicodedata.normalize('NFC', re.sub(r'\[[^\]]*\]', ' ', s).lower())
    return ' '.join(re.sub(r'[^\w\s]', ' ', s).split())


def nghe_lai(x, sr):
    s = may_nghe().create_stream()
    s.accept_waveform(sr, np.concatenate([np.zeros(sr // 3), x, np.zeros(sr // 3)]).astype(np.float32))
    may_nghe().decode_stream(s)
    return chuan(s.result.text)


TRO_TU = {'nè': 'này', 'nhá': 'nha', 'nhé': 'nha', 'hông': 'không', 'hổng': 'không', 'tui': 'tôi', 'nghen': 'nhé'}


def giong_nhau(muon, nghe):
    """Tỉ lệ giống theo từng tiếng (giữ dấu), pha thêm theo từng chữ cái để lệch một dấu không mất trọn điểm."""
    # Máy nghe hay viết trợ từ miền Nam theo chữ phổ thông ("nè" thành "này"): coi như một, khỏi bắt đọc lại oan.
    gop = lambda s: ' '.join(TRO_TU.get(t, t) for t in s.split())
    a, b = gop(chuan(muon)), gop(nghe)
    return .6 * difflib.SequenceMatcher(None, a.split(), b.split()).ratio() + .4 * difflib.SequenceMatcher(None, a, b).ratio()


def chinh(x, sr_vao, cao=1.0, nhanh=1.0, them=''):
    """Đổi cao độ (cao), tốc độ (nhanh), cắt lặng hai đầu, về một mức to. Trả mảng ở tần số SR."""
    with tempfile.TemporaryDirectory() as tam:
        sf.write(f'{tam}/a.wav', x, sr_vao)
        loc = []
        if cao != 1.0:
            loc.append(f'asetrate={int(round(sr_vao * cao))}')
        loc.append(f'aresample={SR}')
        t = nhanh / cao  # asetrate đã làm nhanh lên theo cao, bù lại cho đúng tốc độ muốn có
        if abs(t - 1) > .02:
            loc.append(f'atempo={t:.3f}')
        cat = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence={}'
        loc += [cat.format(.02), 'areverse', cat.format(.07), 'areverse', 'highpass=f=80',
                'acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=1.6']
        if them:
            loc.append(them)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/a.wav', '-af', ','.join(loc), '-ac', '1', '-ar', str(SR), f'{tam}/b.wav'], check=True)
        y, _ = sf.read(f'{tam}/b.wav')
    y = y * min(.92 / max(1e-4, np.abs(y).max()), .12 / max(1e-4, np.sqrt(np.mean(y * y))))
    n = int(SR * .008)
    if len(y) > 2 * n:
        y[:n] *= np.linspace(0, 1, n)
        y[-n:] *= np.linspace(1, 0, n)
    return y


def len_xuong(x, sr):
    """Độ lên xuống giọng (nửa cung): đo nhanh để chọn lần đọc có nhấn nhá nhất."""
    import librosa
    f0 = librosa.yin(x.astype(np.float32), fmin=70, fmax=600, sr=sr, frame_length=1024, hop_length=256)
    e = librosa.feature.rms(y=x.astype(np.float32), frame_length=1024, hop_length=256)[0]
    n = min(len(f0), len(e))
    f0 = f0[:n][(e[:n] > e.max() * .15) & (f0[:n] < 590)]
    if len(f0) < 8:
        return 0.0
    cung = 12 * np.log2(f0 / np.median(f0))
    return float(np.std(cung[np.abs(cung) < 9]))  # bỏ chỗ máy đo nhảy quãng tám


def doc(cau, vai, lan_toi_da=5, du=.92, hat=0):
    """Đọc một câu theo vai {giong, cao, nhanh, them, dien}. Đọc nhiều lần; trong các lần đúng chữ gần như nhau,
    vai diễn (dien) lấy lần lên xuống giọng nhiều nhất, còn lại lấy lần rõ nhất. Trả (tiếng, điểm, máy nghe ra)."""
    sach = chuan(cau)
    tieng = max(1, len(sach.split()))
    dien = vai.get('dien')
    ds = []
    # Câu cụt (reo, than) máy đọc thất thường hơn: chưa lần nào đúng thì cho đọc thêm.
    for lan in range(lan_toi_da if hat else max(lan_toi_da, 14 if tieng <= 3 else 8)):
        if lan >= lan_toi_da and any(d[0] >= du for d in ds):
            break
        np.random.seed(2027 + hat + lan * 101)  # hat: đọc lại câu khó bằng một chùm lần đọc khác
        x = tts().infer(cau, voice=vai['giong'], temperature=vai.get('nhiet', NHIET[lan % len(NHIET)]), silence_p=.18)
        y = chinh(np.asarray(x, dtype=np.float32), tts().sample_rate, vai.get('cao', 1), vai.get('nhanh', 1), vai.get('them', ''))
        dai = len(y) / SR
        nghe = nghe_lai(y, SR)
        # Máy đọc thỉnh thoảng nói thêm hay ngân quá lâu: trừ điểm khi dài bất thường so với số tiếng.
        tran = .42 * tieng + 1.6
        diem = giong_nhau(cau, nghe) - max(0, dai - tran) * .15
        ds.append((diem, len_xuong(y, SR) if dien else 0, -lan, y, nghe))
        dat = sum(d[0] >= du for d in ds)
        if dat >= (2 if dien else 1) and lan >= (2 if dien else 0):
            break
    cao_nhat = max(d[0] for d in ds)
    gan = [d for d in ds if d[0] >= cao_nhat - .05]
    diem, _, _, y, nghe = max(gan, key=lambda d: (d[1], d[0], d[2]))
    return y, diem, nghe


def ghi_mp3(x, duong, kbps=48):
    os.makedirs(os.path.dirname(duong), exist_ok=True)
    with tempfile.TemporaryDirectory() as tam:
        sf.write(f'{tam}/a.wav', x, SR)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tam}/a.wav', '-ac', '1', '-b:a', f'{kbps}k', duong], check=True)


def goi(manh, khe=.12):
    """Ghép nhiều câu vào một tệp, trả (mảng, mốc [bắt đầu, dài] theo giây)."""
    ra, moc, t = [], [], 0.0
    nghi = np.zeros(int(SR * khe))
    for y in manh:
        moc.append([round(t, 3), round(len(y) / SR, 3)])
        ra += [y, nghi]
        t += (len(y) + len(nghi)) / SR
    return np.concatenate(ra), moc


def do_tieng(x, sr):
    """Số đo thay tai: cao độ giữa và độ lên xuống (nửa cung), tốc độ, chỗ nghỉ."""
    import librosa
    f0, co, _ = librosa.pyin(x.astype(np.float32), fmin=60, fmax=600, sr=sr, frame_length=2048)
    f0 = f0[co & ~np.isnan(f0)]
    giua = float(np.median(f0)) if len(f0) else 0
    bien = float(np.std(12 * np.log2(f0 / giua))) if len(f0) else 0
    khung = int(sr * .02)
    e = np.array([np.sqrt(np.mean(x[i:i + khung] ** 2)) for i in range(0, len(x) - khung, khung)])
    lang = e < max(e.max(), 1e-6) * .04
    nghi, dem = [], 0
    for l in lang:
        if l:
            dem += 1
        else:
            if dem * .02 >= .15:
                nghi.append(round(dem * .02, 2))
            dem = 0
    return {'f0': round(giua), 'bien_do': round(bien, 2), 'dai': round(len(x) / sr, 2), 'noi': round(float((~lang).sum() * .02), 2), 'nghi': nghi}
