"""Ghép mọi tiếng ngắn thành hai gói art/am/cham.mp3 (hay dùng) và art/am/le.mp3 (lễ hội), rồi ghi bảng vị trí vào am.js.
    python3 tools/am/tieng.py <thư mục nguồn> <thư mục gốc dự án> [thư mục nghe thử]
Thư mục nguồn là các gói npm đã giải nén (mỗi gói một thư mục con), lấy bằng:
    npm pack game-sound-effects@0.2.6 sfx-brain-kit@1.0.1 @kition/resource-instruments-zither@1.0.0
    cho mỗi tệp .tgz: mkdir <nguồn>/<tên tgz không đuôi> && tar -xzf <tệp> -C <thư mục đó>
Mọi mẫu đều CC0 (Kenney, OpenGameArt, Freesound, SFX Kit, VCSL); nhạc cụ dựng từ MuseScore_General (MIT). Xem art/am/NGUON.txt."""
import sys, os, json, re, subprocess, glob, math
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nhac as N

SR = 32000
src, root = sys.argv[1], sys.argv[2]
G = glob.glob(src + '/game-sound-effects*/package/public/sounds/')[0]
S = glob.glob(src + '/sfx-brain-kit*/package/audio/')[0]
Z = glob.glob(src + '/*zither*/package/instruments/zither/')[0]

def load(path, sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).astype(np.float64)
def g(name): return load(G + name + '.mp3')
def s(name): return load(S + name + '.wav')

def speed(x, k):  # k > 1: nhanh và cao hơn
    return resample_poly(x, 1000, int(round(1000 * k)))
def lp(x, f, order=2): return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, order=2): return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)
def cut(x, start=0.0, length=None):
    a = int(start * SR); return x[a: None if length is None else a + int(length * SR)].copy()
def trim(x, floor=-46):
    """Bỏ khoảng lặng đầu và đuôi."""
    env = np.convolve(np.abs(x), np.ones(64) / 64, 'same'); on = np.nonzero(env > env.max() * 10 ** (floor / 20))[0]
    return x[max(0, on[0] - 32): on[-1] + 32].copy() if len(on) else x
def fade(x, a=.002, b=.02):
    x = x.copy(); i, o = min(len(x), int(a * SR)), min(len(x), int(b * SR))
    if i: x[:i] *= np.linspace(0, 1, i)
    if o: x[-o:] *= np.linspace(1, 0, o) ** 1.5
    return x
def mix(*parts):
    """(âm, lúc nào, to nhỏ)"""
    n = max(int(at * SR) + len(x) for x, at, _ in parts); y = np.zeros(n)
    for x, at, k in parts: i = int(at * SR); y[i:i + len(x)] += x * k
    return y
def level(x, target=-18.0, ceil=-2.0):
    """Đưa đoạn to nhất (cửa sổ 100 ms, đã bớt tiếng quá trầm) về cùng một mức, không cho đỉnh vượt trần."""
    w = hp(x, 140); n = min(len(w), int(.1 * SR)); e = np.sqrt(np.convolve(w ** 2, np.ones(n) / n, 'full').max()) + 1e-9
    y = x * (10 ** (target / 20) / e); top = 10 ** (ceil / 20); peak = np.abs(y).max()
    if peak > top:
        from scipy.ndimage import maximum_filter1d, uniform_filter1d
        need = np.minimum(1, top / (np.abs(y) + 1e-9)); hold = 1 - maximum_filter1d(1 - need, 96); y = y * uniform_filter1d(hold, 96)
    return y
def warm(x, k=2.2):  # thêm hoạ âm cho tiếng quá trầm để loa điện thoại còn phát được
    return np.tanh(x / (np.abs(x).max() + 1e-9) * k) / math.tanh(k)

# ---------- Nhạc cụ dựng bằng fluidsynth ----------
def inst(program, notes, total, drum=False, verb=1.2, wetness=.18, bends=()):
    """notes: [(giây, nốt midi, dài, lực)]"""
    p = N.Part(program, 5, 0, drum); p.notes = [(t, n if drum else n - N.KEY, d, v) for t, n, d, v in notes]; p.bends = list(bends)  # trống thì nốt là mã nhạc cụ gõ
    x = N.render(p, 60, total + 7)  # 60 phách một phút: một phách đúng một giây; chừa dài để đuôi vòng trước không lẫn vào
    y = N.wet(x, verb, loop=False)[:, :x.shape[1]] * wetness + x
    return resample_poly(y.mean(0), 320, 441)[:int(total * SR)]

zones = json.load(open(Z + 'zither.json'))['zones']
_z = {}
def zither(midi, long, soft=True):
    if not _z: _z['all'] = load(Z + 'zither.opus', 48000)
    z = min((z for z in zones if (z['velocity'] < .9) == soft), key=lambda z: abs(z['root'] - midi))
    x = resample_poly(_z['all'][int(z['start']): int(z['end'])], 2, 3)
    return fade(cut(speed(trim(x, -40), 2 ** ((midi - z['root']) / 12)), 0, long), .001, long * .5)

def pitch_of(x, around):
    """Đo tần số thật quanh một giá trị chờ đợi, để Sound.note đàn đúng nốt."""
    seg = x[int(.06 * SR): int(.06 * SR) + 8192]; ac = np.fft.irfft(np.abs(np.fft.rfft(seg, 32768)) ** 2)
    lo, hi = int(SR / around / 1.06), int(SR / around * 1.06) + 2; k = lo + int(np.argmax(ac[lo:hi]))
    a, b, c = ac[k - 1], ac[k], ac[k + 1]; return SR / (k + .5 * (a - c) / (a - 2 * b + c))

F = {n: 65 + 12 * n for n in (-1, 0, 1, 2)}  # các nốt pha
CHAM, LE, PITCH = {}, {}, {}

def add(pack, name, *variants, target=-18.0): pack[name] = [level(v, target) for v in variants]

# ----- gói hay dùng -----
add(CHAM, 'cham', fade(trim(s('foley/foley-wood-touch')), .001, .03), target=-19)
add(CHAM, 'nac', fade(trim(s('interface/click-tap-medium')), .001, .008), target=-21)
add(CHAM, 'loi', fade(trim(s('notifications/notification-error-soft')), .008, .08))
add(CHAM, 'giay', fade(trim(g('rpg-audio/bookPlace1')), .003, .05), fade(trim(g('rpg-audio/bookPlace2')), .003, .05))
add(CHAM, 'xe', fade(lp(trim(g('opengameart/paper-4')), 3000), .02, .1), fade(lp(trim(g('opengameart/page_turn-1')), 3000), .02, .1), target=-21)
add(CHAM, 'cao', fade(lp(cut(trim(s('foley/foley-fabric-slide')), .1, .14), 3200), .02, .05), target=-22)
add(CHAM, 'vut', fade(lp(cut(trim(s('whooshes/whoosh-medium-soft'), -34), 0, .42), 3800), .05, .12), target=-20)
add(CHAM, 'lat', fade(trim(g('casino-audio/card-place-1')), .002, .08))
ting = lambda a, b: inst(8, [(0, a, .5, 62), (.065, b, .7, 70)], .55, wetness=.12)
add(CHAM, 'xu', *[fade(mix((ting(a, b), 0, 1), (lp(trim(g('casino-audio/chip-lay-3')), 3000), 0, .35)), .001, .2) for a, b in ((84, 89), (86, 91))], target=-21)
add(CHAM, 'bop', fade(trim(s('pops/pop-medium-in')), .001, .02), fade(trim(s('pops/pop-medium-out')), .001, .02))
add(CHAM, 'roi', fade(warm(trim(g('impact-sounds/impactWood_medium_000')), 1.8), .001, .08), fade(warm(trim(g('impact-sounds/impactWood_medium_002')), 1.8), .001, .08))
add(CHAM, 'hat', fade(lp(trim(s('interface/click-clip-soft')), 3800), .001, .02))
add(CHAM, 'chia', fade(cut(trim(g('casino-audio/card-slide-1')), 0, .26), .002, .1), fade(cut(trim(g('casino-audio/card-slide-3')), 0, .26), .002, .1), target=-20)
add(CHAM, 'bairut', fade(trim(g('casino-audio/card-slide-2')), .003, .12), fade(trim(g('casino-audio/card-slide-5')), .003, .12))
add(CHAM, 'baidat', fade(trim(g('casino-audio/card-place-1')), .002, .1), fade(lp(trim(g('casino-audio/card-place-3')), 4500), .002, .1), fade(lp(trim(g('casino-audio/card-place-4')), 4500), .002, .1))
add(CHAM, 'baichia', fade(cut(trim(g('casino-audio/card-slide-1')), 0, .22), .002, .09), fade(cut(trim(g('casino-audio/card-slide-8')), 0, .22), .002, .09), target=-20)
add(CHAM, 'baixoe', fade(cut(trim(g('casino-audio/card-fan-1')), .1, .55), .03, .18))
add(CHAM, 'baitrang', fade(lp(cut(trim(g('casino-audio/card-shuffle')), 0, 1.1), 5000), .02, .25), target=-20)
add(CHAM, 'tinnhan', fade(trim(s('notifications/notification-message-in-soft')), .002, .08), target=-19)
add(CHAM, 'denluot', fade(trim(s('notifications/notification-alert-soft')), .002, .1), target=-20)

# ----- gói lễ hội -----
# Nhạc cụ cho Sound.note: mỗi nhạc cụ vài mẫu cao thấp khác nhau, kèm tần số đo được
def voiced(name, made):
    """made: [(mẫu, nốt midi)]"""
    LE[name] = [level(x, -18) for x, _ in made]
    PITCH[name] = [round(pitch_of(x, 440 * 2 ** ((m - 69) / 12)), 2) for x, m in made]
voiced('tranh', [(zither(m, 1.5), m) for m in (F[-1], F[0], F[1], F[2])])
voiced('nguyet', [(fade(inst(24, [(0, 53, 1.1, 74)], 1.2, wetness=.1), .001, .5), 53)])
voiced('sao', [(fade(inst(75, [(0, 77, .75, 70)], 1.0, wetness=.25), .03, .3), 77)])
voiced('bau', [(fade(inst(31, [(0, 65, 1.2, 84)], 1.3, wetness=.2), .002, .5), 65)])
voiced('chuong', [(fade(inst(8, [(0, m, 1.0, 66)], 1.1, wetness=.18), .001, .5), m) for m in (89, 96)])
bdrum = lambda v, m=48: trim(inst(116, [(0, m, .8, v)], .9, wetness=.08), -42)
# Loa điện thoại gần như không phát được dưới 250 Hz nên trống phải có tiếng da và tiếng dùi ở tầm giữa
da = lambda k: speed(trim(g('opengameart/drum-1')), k)
dui = lp(trim(g('impact-sounds/impactWood_medium_000')), 1800)
add(LE, 'trong', fade(mix((warm(bdrum(96, 45), 1.6), 0, .8), (warm(da(1.05), 3.2), 0, .75), (warm(speed(dui, 1.9), 1.5), 0, .35)), .001, .2), target=-17)
add(LE, 'trongcon', fade(mix((warm(cut(bdrum(84, 57), 0, .35), 2.0), 0, .6), (warm(da(1.6), 2.8), 0, .8), (speed(dui, 2.3), 0, .25))[:int(.36 * SR)], .001, .16), target=-18)
add(LE, 'cac', fade(cut(inst(115, [(0, 67, .2, 66)], .2), 0, .14), .001, .05), target=-22)
add(LE, 'chach', fade(lp(cut(inst(0, [(0, 55, .5, 56)], .6, drum=True), 0, .5), 3800, 4), .002, .3), target=-25)
chuong_dinh = speed(trim(g('impact-sounds/impactBell_heavy_000')), .46)
add(LE, 'chieng', fade(lp(mix((chuong_dinh, 0, 1), (inst(14, [(0, 53, 2.2, 70)], 2.6, verb=2.2, wetness=.35), 0, .45)), 3000)[:int(2.8 * SR)], .004, 1.2))
add(LE, 'xuroi', fade(lp(speed(trim(s('money/money-coins-pour')), .8), 2600, 3), .02, .35), target=-22)
add(LE, 'votay', fade(cut(s('celebration/celebration-applause-small'), .15, 2.4), .25, .9))
add(LE, 'phao', fade(lp(cut(trim(g('freesound/firework-1')), 0, 1.8), 5000), .003, .4))
add(LE, 'rit', fade(lp(trim(s('reverse-whooshes/reverse-whoosh-medium-soft'), -34), 3600), .1, .05), target=-22)
add(LE, 'no', fade(lp(cut(trim(g('freesound/firework-3')), 0, 1.9), 4500), .002, .8))
add(LE, 'bum', fade(cut(mix((warm(trim(s('booms-and-bass/boom-hit-soft')), 3), 0, .8), (warm(da(.8), 3.5), 0, .6), (lp(cut(trim(g('freesound/firework-3')), 0, .5), 1400), 0, .5)), 0, .8), .002, .4), target=-17)
add(LE, 'xucxac', fade(lp(trim(g('casino-audio/dice-throw-2')), 4000), .002, .08), fade(lp(trim(g('casino-audio/dice-throw-3')), 4000), .002, .08))
add(LE, 'bat', fade(lp(trim(g('freesound/porcelain-2')), 4500), .002, .25))
add(LE, 'dap', fade(mix((warm(trim(g('impact-sounds/impactWood_heavy_000'))), 0, 1), (lp(trim(g('opengameart/slap-1')), 2600), 0, .5)), .001, .09), target=-17)
add(LE, 'xoe', fade(lp(cut(trim(g('casino-audio/card-fan-1')), .15, .45), 4200), .03, .15), target=-19)
beat = fade(warm(cut(trim(g('opengameart/drum-1')), 0, .22), 1.6), .006, .14)
add(LE, 'tim', mix((beat, 0, 1), (beat, .2, .7)), target=-19)
add(LE, 'len', fade(mix((lp(trim(s('reverse-whooshes/reverse-whoosh-long-soft'), -36), 3400), 0, .6), (inst(46, [(.05 + i * .085, m, .9, 36 + i * 3) for i, m in enumerate([53, 55, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81])], 1.5, wetness=.25), 0, 1)), .05, .25), target=-20)
add(LE, 'be', fade(lp(speed(trim(g('opengameart/sheep-2')), 1.14), 2800), .02, .08), fade(lp(speed(trim(g('opengameart/sheep-1')), 1.12), 2800), .02, .08), target=-21)
tut = inst(70, [(0, 58, .24, 74), (.27, 57, .24, 70), (.54, 56, .24, 70), (.81, 55, .8, 76)], 1.8, wetness=.2, bends=[(.81, .8, -26)])
add(LE, 'tut', fade(lp(tut, 3000), .01, .2), target=-19)
add(LE, 'heo', fade(lp(cut(trim(g('freesound/pig-2')), 0, 1.0), 3800), .005, .15), fade(lp(cut(trim(g('freesound/pig-1')), 0, .9), 3800), .005, .15), target=-19)
add(LE, 'chem', fade(mix((lp(trim(g('rpg-audio/knifeSlice2')), 4500)[:int(.4 * SR)], 0, .7), (warm(trim(g('impact-sounds/impactWood_heavy_001')), 1.8), .12, .9)), .002, .12), target=-18)
add(LE, 'dep', fade(mix((lp(speed(trim(g('opengameart/slap-1')), .85), 3400), 0, 1), (warm(trim(g('impact-sounds/impactSoft_heavy_000'))), 0, .5)), .001, .08), target=-17)
# Hai câu nhạc ăn mừng viết riêng, giọng pha cùng nhạc nền
up = [65, 69, 72, 74, 77]
thang = mix((inst(46, [(i * .07, m, 1.2, 58 + i * 4) for i, m in enumerate(up)], 1.7, wetness=.22), 0, 1),
            (inst(8, [(.34, 81, .9, 60), (.34, 89, .9, 52)], 1.7, wetness=.2), 0, .6),
            (inst(12, [(.34, 65, .5, 66), (.34, 69, .5, 60), (.34, 72, .5, 60)], 1.7, wetness=.15), 0, .7))
add(LE, 'thang', fade(thang, .002, .5))
lead = [(0, 72, .16, 82), (.18, 74, .16, 80), (.36, 77, .34, 90), (.72, 74, .16, 76), (.9, 77, .16, 82), (1.08, 79, .16, 84), (1.26, 81, 1.0, 96)]
thanglon = mix((inst(12, lead, 3.0, wetness=.2), 0, 1), (inst(73, [(t, m, d, v - 14) for t, m, d, v in lead], 3.0, wetness=.3), 0, .75),
               (inst(46, [(1.26 + i * .06, m, 1.4, 56 + i * 3) for i, m in enumerate([65, 69, 72, 77, 81, 84, 89])], 3.0, wetness=.25), 0, .8),
               (inst(24, [(t, m, .7, 70) for t in (0, .36, 1.26) for m in (53, 60, 65, 69)], 3.0), 0, .6),
               (inst(116, [(0, 48, .4, 80), (.36, 48, .4, 70), (1.26, 45, .8, 96)], 3.0, wetness=.1), 0, .7))
add(LE, 'thanglon', fade(thanglon, .002, .8))

# ---------- đóng gói ----------
MARK, AT = .1, .25  # một tiếng tách ở giây 0,1 để trang đo độ lệch của bộ giải nén
table = {}
def pack(name, sounds, kbps):
    gap = .09; y = [np.zeros(int(AT * SR))]; y[0][int(MARK * SR): int(MARK * SR) + 8] = .9; at = len(y[0])
    for key, variants in sounds.items():
        cuts = []
        for x in variants:
            x = np.clip(x, -1, 1); cuts.append([round(at / SR, 4), round(len(x) / SR, 4)]); y += [x, np.zeros(int(gap * SR))]; at += len(x) + int(gap * SR)
        table[key] = [name, *cuts]
    y = np.concatenate(y + [np.zeros(SR // 5)])
    path = f'{root}/art/am/{name}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', path], input=y.astype(np.float32).tobytes(), check=True)
    print(name, round(len(y) / SR, 1), 'giây', os.path.getsize(path), 'byte')
os.makedirs(root + '/art/am', exist_ok=True)
pack('cham', CHAM, 56); pack('le', LE, 56)
js = open(root + '/am.js', encoding='utf-8').read()
line = 'const BANG = ' + json.dumps(table, separators=(',', ':')) + ';\n    const CAO = ' + json.dumps(PITCH, separators=(',', ':')) + ';'
js, n = re.subn(r'const BANG = .*;\n    const CAO = .*;', lambda m: line, js)
assert n == 1, 'am.js thiếu chỗ ghi bảng'
open(root + '/am.js', 'w', encoding='utf-8').write(js)
print('tần số đo được', PITCH)
if len(sys.argv) > 3:
    os.makedirs(sys.argv[3], exist_ok=True)
    for key, v in list(CHAM.items()) + list(LE.items()):
        x = v[0]; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', f'{sys.argv[3]}/{key}.wav'], input=x.astype(np.float32).tobytes(), check=True)
