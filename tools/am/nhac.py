"""Viết và dựng nhạc nền: python3 tools/am/nhac.py <thư mục ra> [hoi|dem|gay ...]
Giai điệu gốc của dự án, không lấy từ bài nào. Nhạc cụ là mẫu thu thật trong MuseScore_General (giấy phép MIT):
  apt-get install fluidsynth musescore-general-soundfont ffmpeg && pip install numpy scipy mido pyloudnorm
Viết ở giọng sol cho dễ đọc rồi hạ hai nửa cung về pha, cùng giọng với Sound.note trong am.js."""
import sys, os, subprocess, tempfile, math
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
import mido

SR, SF, KEY = 44100, os.environ.get('SF', '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'), -2
N = {n: i for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'])}
def pitch(name): return 12 * (int(name[-1]) + 1) + N[name[:-1]]
CHORD = {  # các nốt của hợp âm, nốt đầu là bè trầm
    'G': ['G', 'D', 'B', 'D', 'A'], 'Em7': ['E', 'B', 'D', 'G', 'B'], 'C': ['C', 'G', 'E', 'G', 'D'], 'D': ['D', 'A', 'F#', 'A', 'E'],
    'Dsus': ['D', 'A', 'G', 'A', 'D'], 'Am7': ['A', 'E', 'C', 'G', 'E'], 'Bm7': ['B', 'F#', 'D', 'A', 'D']}

def tune(text):
    """'B4:1.5 A4:.5 r:1 | ...' thành [(phách, nốt, dài)]"""
    out, at = [], 0.0
    for word in text.replace('|', ' ').split():
        note, long = word.split(':'); long = float(long)
        if note != 'r': out.append((at, pitch(note), long))
        at += long
    return out, at
def chords(text):
    """Mỗi ô một hợp âm, 'Am7/D' là hai hợp âm chia đôi ô."""
    out = []
    for i, bar in enumerate(text.split()):
        two = bar.split('/'); out += [(i * 4 + k * 4 / len(two), c, 4 / len(two)) for k, c in enumerate(two)]
    return out
def near(name, low):
    p = N[name]
    while p < low: p += 12
    return p

class Part:
    def __init__(self, program, seed, bank=0, drum=False): self.program, self.bank, self.drum, self.notes, self.bends, self.rng = program, bank, drum, [], [], np.random.default_rng(seed)
    def add(self, beat, note, long, vel, loose=.012):
        self.notes.append((max(0, beat + self.rng.normal(0, loose)), note, long, int(np.clip(vel + self.rng.normal(0, 3), 8, 120))))
    def melody(self, text, vel=74, legato=.95, grace=0, sway=0, up=0, at=0):
        line, end = tune(text)
        for i, (beat, note, long) in enumerate(line):
            strong = 6 if beat % 4 == 0 else 2 if beat % 2 == 0 else -3
            arch = 7 * math.sin(math.pi * ((beat % 16) / 16))  # câu bốn ô: lên giữa câu rồi thả
            if grace and long >= 1.5 and self.rng.random() < grace: self.add(at + beat - .11, note + up - (2 if (note - KEY) % 12 not in (N['D'], N['G']) else 3), .1, vel - 24)
            self.add(at + beat, note + up, long * legato, vel + strong + arch)
            if sway and long >= 1.5: self.bends.append((at + beat, long, sway))
        return end

def render(part, bpm, length, bend_range=2):
    """Dựng một bè hai vòng rồi lấy vòng hai, để đuôi ngân nối liền vào đầu vòng."""
    mid = mido.MidiFile(ticks_per_beat=960); track = mido.MidiTrack(); mid.tracks.append(track); ch = 9 if part.drum else 0
    events = [(0, 0, mido.Message('control_change', channel=ch, control=0, value=0 if part.drum else part.bank)), (0, 1, mido.Message('program_change', channel=ch, program=part.program))]
    for turn in range(2):
        for beat, note, long, vel in part.notes:
            t = turn * length + beat; n = note if part.drum else note + KEY
            events += [(t, 3, mido.Message('note_on', channel=ch, note=n, velocity=vel)), (t + long, 2, mido.Message('note_off', channel=ch, note=n, velocity=0))]
        for beat, long, sway in part.bends:  # rung: chờ một nhịp rồi mới rung, rung nhẹ dần
            t, spb = turn * length + beat, 60 / bpm; steps = int((long * spb - .3) / .02)
            for k in range(max(0, steps)):
                u = k / max(1, steps); cents = sway * math.sin(2 * math.pi * 5.1 * k * .02) * min(1, u * 4) * (1 - u * .6)
                events.append((t + (.3 + k * .02) / spb, 1, mido.Message('pitchwheel', channel=ch, pitch=int(cents / (bend_range * 100) * 8192))))
            events.append((t + long * .98, 1, mido.Message('pitchwheel', channel=ch, pitch=0)))
    track.append(mido.MetaMessage('set_tempo', tempo=int(60e6 / bpm))); now = 0
    for t, _, msg in sorted(events, key=lambda e: (e[0], e[1])):
        tick = int(round(t * 960)); track.append(msg.copy(time=max(0, tick - now))); now = max(now, tick)
    track.append(mido.MetaMessage('end_of_track', time=960 * 4))
    with tempfile.TemporaryDirectory() as d:
        mid.save(d + '/a.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-o', 'synth.polyphony=512', '-T', 'raw', '-O', 'float', '-F', d + '/a.raw', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        x = np.fromfile(d + '/a.raw', np.float32).reshape(-1, 2).T.astype(np.float64)
    n = int(round(length * 60 / bpm * SR)); x = np.pad(x, ((0, 0), (0, max(0, 2 * n - x.shape[1]))))
    return x[:, n:2 * n]

def eq(x, low=None, high=None, order=2):
    """low: bỏ dưới tần số này, high: bỏ trên tần số này. Chạy hai vòng để đầu và đuôi vòng khớp nhau."""
    y = np.concatenate([x, x], 1)
    if low: y = sosfilt(butter(order, low, 'high', fs=SR, output='sos'), y)
    if high: y = sosfilt(butter(order, high, 'low', fs=SR, output='sos'), y)
    return y[:, x.shape[1]:]
def dip(x, freq, db, q=1.0):
    A, w = 10 ** (db / 40), 2 * math.pi * freq / SR; a = math.sin(w) / (2 * q); c = math.cos(w)
    b = np.array([1 + a * A, -2 * c, 1 - a * A]); d = np.array([1 + a / A, -2 * c, 1 - a / A]); s = np.array([[*(b / d[0]), 1, d[1] / d[0], d[2] / d[0]]])
    return sosfilt(s, np.concatenate([x, x], 1))[:, x.shape[1]:]
_room = {}
def room(seconds, high=4200, seed=1):
    key = (seconds, high)
    if key not in _room:
        rng = np.random.default_rng(seed); n = int(seconds * SR * 1.2); t = np.arange(n) / SR; r = rng.normal(size=(2, n)) * np.exp(-6.9 * t / seconds)
        r[:, :int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR)); r = sosfilt(butter(1, high, 'low', fs=SR, output='sos'), sosfilt(butter(2, 220, 'high', fs=SR, output='sos'), r)); _room[key] = r / np.sqrt((r ** 2).sum(1, keepdims=True))
    return _room[key]
def wet(x, seconds, loop=True):
    r = room(seconds); y = np.stack([fftconvolve(np.concatenate([c, c]) if loop else np.pad(c, (0, r.shape[1])), r[i]) for i, c in enumerate(x)])
    return y[:, x.shape[1]:2 * x.shape[1]] if loop else y[:, :x.shape[1] + r.shape[1]]
def pan(x, p):  # p: -1 trái .. 1 phải, giữ công suất
    mid = x.mean(0); a = (p + 1) * math.pi / 4; return .35 * x + .65 * np.stack([mid * math.cos(a), mid * math.sin(a)]) * math.sqrt(2)
def level(x, db): return x * 10 ** (db / 20) / (np.sqrt((x ** 2).mean()) + 1e-9)
def mix(tracks, verb):
    dry = sum(t for t, _ in tracks); send = sum(t * w for t, w in tracks); return dry + wet(send, verb)
def glue(x, over=-16.0, ratio=2.2):
    """Nén nhẹ, chậm, để không nốt nào nhảy ra khỏi nền."""
    y = np.concatenate([x, x], 1); env = np.sqrt(np.maximum(1e-12, sosfilt(butter(1, 4, 'low', fs=SR, output='sos'), (y ** 2).mean(0)))); db = 20 * np.log10(env + 1e-9)
    gain = 10 ** (-np.maximum(0, db - over) * (1 - 1 / ratio) / 20); return (y * gain)[:, x.shape[1]:]
def cap(x, top=.55):
    """Chặn đỉnh êm: tiếng gảy mạnh nhất bị ghì xuống từ từ trong vài phần trăm giây, không bẹt sóng."""
    from scipy.ndimage import maximum_filter1d, uniform_filter1d
    y = np.concatenate([x, x], 1); need = np.minimum(1, top / (np.abs(y).max(0) + 1e-9)); hold = 1 - maximum_filter1d(1 - need, 1100); return (y * uniform_filter1d(hold, 1100))[:, x.shape[1]:]
def loud(x, target):
    import pyloudnorm as pyln
    y = x * 10 ** ((target - pyln.Meter(SR).integrated_loudness(x.T)) / 20); peak = np.abs(y).max()
    return cap(y) if peak > .6 else y

# ==================== BÀI "HỘI XUÂN": thong thả, ấm, 32 ô ====================
A1 = 'B4:1.5 A4:.5 G4:1 D5:1 | E5:1.5 D5:.5 B4:2 | A4:1 B4:.5 A4:.5 G4:1 E4:1 | A4:3 r:1 | B4:1.5 A4:.5 G4:1 D5:1 | E5:1.5 G5:.5 E5:1 D5:1 | A4:.5 B4:.5 D5:1 B4:.5 A4:.5 G4:1 | A4:3 r:1'
A2 = 'G4:1 B4:.5 D5:.5 B4:1 D5:1 | D5:1.5 E5:.5 D5:1 B4:1 | E5:1 G5:.5 E5:.5 D5:1 B4:1 | A4:2 D5:2 | B4:1.5 D5:.5 E5:1 D5:1 | E5:1 D5:.5 B4:.5 A4:1 G4:1 | A4:1 B4:.5 G4:.5 E4:1 A4:1 | G4:3 r:1'
B1 = 'E5:2 G5:1 E5:1 | D5:3 E5:1 | D5:1.5 B4:.5 A4:1 B4:1 | B4:3 r:1 | E5:2 G5:1 A5:1 | A5:1.5 G5:.5 E5:1 D5:1 | E5:1 D5:.5 B4:.5 A4:1 B4:1 | A4:3 r:1'
A3 = 'B4:1.5 A4:.5 G4:1 D5:1 | E5:1.5 D5:.5 B4:2 | A4:1 B4:.5 D5:.5 E5:1 D5:1 | A4:3 B4:1 | B4:1.5 D5:.5 E5:1 G5:1 | E5:1 D5:.5 B4:.5 A4:1 G4:1 | A4:1 B4:.5 G4:.5 E4:1 A4:1 | G4:3 r:1'
HOP = 'G Em7 C D G Em7 Am7 Dsus/D ' + 'G Bm7 C D Em7 C Am7/D G ' + 'C D Bm7 Em7 C D Am7 Dsus/D ' + 'G Em7 C D Em7 C Am7/D G'

def nylon(part, song, vel=52, dense=1):
    for beat, c, long in song:
        notes = [near(CHORD[c][0], 40), near(CHORD[c][1], 47), near(CHORD[c][2], 52), near(CHORD[c][3], 55), near(CHORD[c][4], 59)]
        order = [0, 2, 3, 4, 3, 2, 4, 3] if long == 4 else [0, 2, 4, 3]
        for k in range(int(long * 2)):
            if not dense and k % 2: continue
            part.add(beat + k / 2, notes[order[k % len(order)]], 1.1, vel + (8 if k == 0 else 3 if k == 4 else -5 if k % 2 else 0))
def basso(part, song, vel=62, busy=0):
    for beat, c, long in song:
        root = near(CHORD[c][0], 28); fifth = root + 7 if root + 7 < 45 else root - 5
        part.add(beat, root, min(long, 2) * .9, vel)
        if long == 4: part.add(beat + 2, fifth, 1.2, vel - 9); busy and part.add(beat + 3.5, root, .4, vel - 14)
def pad(part, song, vel=40):
    for beat, c, long in song:
        for name in dict.fromkeys(CHORD[c][1:4]): part.add(beat, near(name, 55), long * 1.02, vel, 0)
def fills(part, song, vel=40, every=4):  # đàn hạc rải lên ở cuối câu
    for beat, c, long in song:
        bar = beat / 4
        if bar % every == every - 1 and long == 4 or (long < 4 and beat % 4 == 2 and (bar - .5) % every == every - 1):
            for k, name in enumerate(['A4', 'B4', 'D5', 'E5', 'G5']): part.add(beat + long - 1.25 + k * .25, pitch(name), 1.2, vel - 3 + k * 2)

def hoi():
    bpm, song, bars = 92, chords(HOP), 32; L = bars * 4
    dan = Part(107, 1); [dan.melody(t, 70, grace=.55, sway=11, at=k * 32) for k, t in ((0, A1), (1, A2), (3, A3))]
    kal = Part(108, 2); kal.melody(A1, 40, at=0); kal.melody(A3, 44, at=96)
    sao = Part(73, 3); sao.melody(B1, 62, legato=.98, sway=9, at=64); sao.melody('r:8 | r:4 | A4:2 D5:2 | r:8 | r:4 | G4:3 r:1', 44, at=32)
    dem = Part(24, 4); nylon(dem, song); tram = Part(32, 5); basso(tram, song); nen = Part(49, 6); pad(nen, song[len(song) // 4:], 38); hac = Part(46, 7); fills(hac, song)
    R = lambda p: render(p, bpm, L)
    base = mix([(level(pan(eq(R(dan), 180, 5200), -.18), -23), .34), (level(pan(eq(R(kal), 250, 4200), .22), -34), .4), (level(pan(eq(R(sao), 260, 3800), .14), -25.5), .42),
        (level(pan(eq(R(dem), 90, 4200), .3), -26), .2), (level(eq(R(tram), 40, 1400), -25.5), .05), (level(eq(R(nen), 220, 2600), -33), .3), (level(pan(eq(R(hac), 200, 4200), -.4), -36), .45)], 1.7)
    # Lớp nhịp chỉ vào khi trò căng: lắc hạt, phách gỗ và trống tay, rất khẽ
    lac = Part(40, 8, 128, True); tay = Part(116, 9); go = Part(115, 10); nho = Part(12, 11)
    for bar in range(8):
        for k in range(8): lac.add(bar * 4 + k / 2, 82, .2, 46 + (12 if k % 4 == 2 else 0) - (6 if k % 2 else 0), .008)
        for t, v in ((0, 58), (1.5, 38), (2, 50), (3.5, 34 if bar % 2 else 0)): v and tay.add(bar * 4 + t, 52, .5, v)
        for t in ((1, 3) if bar % 4 != 3 else (1, 2.5, 3)): go.add(bar * 4 + t, 67, .2, 44)
    for beat, c, long in song[:8]: [nho.add(beat + k, near(CHORD[c][i], 60), .4, 46) for k, i in ((.5, 2), (1.5, 3), (2.5, 4), (3.5, 3)) if k < long]
    T = lambda p: render(p, bpm, 32)
    beat = mix([(level(pan(eq(T(lac), 2500, 7000, 1), .35), -41), .1), (level(eq(T(tay), 50, 900), -30), .16), (level(pan(eq(T(go), 300, 2600), -.35), -40), .3), (level(pan(eq(T(nho), 180, 2600), .25), -34), .3)], 1.2)
    return glue(base), beat, bpm

# ==================== BÀI "ĐÊM GIAO THỪA": chậm, thoáng, 16 ô ====================
def dem():
    bpm, song, L = 68, chords('G Em7 C D Bm7 Em7 Am7 Dsus/D C D Bm7 Em7 C Am7 Dsus/D G'), 64
    sao = Part(75, 21); sao.melody('r:8 | r:8 | D5:3 B4:1 | A4:1 B4:1 G4:2 | A4:3 B4:1 | A4:4 | r:8 | r:8 | E5:2 D5:1 B4:1 | A4:3 B4:1 | A4:2 B4:1 A4:1 | G4:4', 56, legato=.98, sway=8)
    dan = Part(107, 22); dan.melody('B4:2 D5:1 B4:1 | G4:3 r:1 | E4:1 G4:1 A4:2 | A4:3 r:1 | r:16 | E5:2 D5:1 B4:1 | A4:3 r:1 | B4:1 D5:1 B4:1 A4:1 | G4:3 r:1 | r:16', 58, grace=.6, sway=10)
    hac = Part(46, 23)
    for beat, c, long in song:
        notes = [near(CHORD[c][0], 43), near(CHORD[c][1], 50), near(CHORD[c][2], 55), near(CHORD[c][3], 59), near(CHORD[c][4], 64)]
        for k in range(int(long * 2)): hac.add(beat + k / 2, notes[[0, 1, 2, 3, 4, 3, 2, 1][k % 8]], 2, 44 + (6 if k == 0 else 0))
    nen = Part(49, 24); pad(nen, song, 42); tram = Part(32, 25); [tram.add(b, near(CHORD[c][0], 28), l * .9, 50) for b, c, l in song]
    R = lambda p: render(p, bpm, L)
    base = mix([(level(pan(eq(R(sao), 240, 3400), .15), -26), .5), (level(pan(eq(R(dan), 180, 4400), -.2), -26), .45), (level(eq(R(hac), 100, 3800), -26), .4), (level(eq(R(nen), 200, 2300), -30), .4), (level(eq(R(tram), 40, 900), -29), .05)], 2.6)
    tay = Part(116, 26); [tay.add(b * 4 + t, 48, .8, v) for b in range(8) for t, v in ((0, 50), (2.5, 32))]
    return glue(base), mix([(level(eq(render(tay, bpm, 32), 45, 700), -31), .3)], 2.0), bpm

# ==================== BÀI "ĐUA TÀI": nhanh hơn, nảy, 32 ô ====================
def gay():
    bpm, song, L = 116, chords(HOP), 128
    nay = Part(12, 31); [nay.melody(t, 72, legato=.6, at=k * 32) for k, t in ((0, A1), (1, A2), (3, A3))]
    dan = Part(107, 32); [dan.melody(t, 60, grace=.4, sway=8, at=k * 32) for k, t in ((1, A2), (3, A3))]
    sao = Part(73, 33); sao.melody(B1, 66, legato=.9, sway=8, at=64)
    day = Part(45, 34)
    for beat, c, long in song:
        for k in range(int(long * 2)):
            if k % 2 or k % 8 == 0: [day.add(beat + k / 2, near(CHORD[c][i], 55), .35, 58 if k else 64) for i in ((2, 3) if k % 2 else (1, 2))]
    tram = Part(32, 35); basso(tram, song, 66, 1); dem = Part(24, 36); nylon(dem, song, 46)
    R = lambda p: render(p, bpm, L)
    base = mix([(level(pan(eq(R(nay), 180, 3800), -.12), -24.5), .28), (level(pan(eq(R(dan), 200, 4800), .2), -28), .32), (level(pan(eq(R(sao), 260, 3800), .12), -26), .38), (level(pan(eq(R(day), 150, 3600), .3), -28), .25), (level(pan(eq(R(dem), 100, 3800), -.35), -30), .2), (level(eq(R(tram), 40, 1400), -26), .04)], 1.4)
    lac = Part(40, 37, 128, True); tay = Part(116, 38); go = Part(115, 39)
    for bar in range(8):
        for k in range(8): lac.add(bar * 4 + k / 2, 82, .2, 50 + (12 if k % 4 == 2 else 0) - (8 if k % 2 else 0), .006)
        for t, v in ((0, 66), (1.5, 44), (2, 56), (2.75, 34), (3.5, 42)): tay.add(bar * 4 + t, 52 if t != 2.75 else 57, .5, v)
        for t in ((1, 3) if bar % 4 != 3 else (1, 2.5, 3, 3.5)): go.add(bar * 4 + t, 67, .2, 50)
    T = lambda p: render(p, bpm, 32)
    return glue(base), mix([(level(pan(eq(T(lac), 2500, 7000, 1), .35), -40), .1), (level(eq(T(tay), 50, 1000), -28), .14), (level(pan(eq(T(go), 300, 2600), -.35), -38), .3)], 1.1), bpm

def save(x, path, kbps, mono=False):
    """MP3 có kèm một giây cuối vòng ở đầu và một giây đầu vòng ở cuối: trang lặp đoạn từ giây thứ 1,
    nên lệch vài chục mili giây do bộ nén cũng không nghe ra chỗ nối."""
    y = np.concatenate([x[:, -SR:], x, x[:, :SR]], 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ar', '32000', '-ac', '1' if mono else '2', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], input=y.T.astype(np.float32).tobytes(), check=True)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for name in sys.argv[2:] or ['hoi', 'dem', 'gay']:
        base, beat, bpm = globals()[name](); import pyloudnorm as pyln
        k = 10 ** ((-20 - pyln.Meter(SR).integrated_loudness(base.T)) / 20); base, beat = cap(base * k), beat * k
        save(base, f'{out}/nhac-{name}.mp3', 72); save(beat, f'{out}/nhac-{name}-nhip.mp3', 48, True)
        print(name, 'bpm', bpm, 'phách', round(base.shape[1] / SR * bpm / 60), round(beat.shape[1] / SR * bpm / 60), flush=True)
