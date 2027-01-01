"""Ghép mẫu nghe trước và sau cho từng vai và đo hai bên. `so.py luu` trước khi tạo lại, `so.py so` sau khi tạo."""
import json, os, re, shutil, subprocess, sys
import numpy as np, soundfile as sf
from chung import SR, do_tieng, ghi_mp3

GOC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
CU = os.path.join(GOC, 'ra', 'cu')
LOAI = ['chao', 'chat', 'bichat', 'nhat', 'bet']


def doc_js(duong):
    s = open(duong, encoding='utf-8').read()
    return json.loads(s[s.index('= ') + 2:s.rindex(';')])


def doc_mp3(duong):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', duong, '-ac', '1', '-ar', str(SR), '/tmp/x.wav'], check=True)
    return sf.read('/tmp/x.wav')[0]


def cat(x, moc):
    a, d = moc
    return x[int(a * SR):int((a + d) * SR)]


def noi_lai(ds, khe=.35):
    return np.concatenate([p for y in ds for p in (y, np.zeros(int(SR * khe)))])


if sys.argv[1] == 'luu':
    os.makedirs(CU, exist_ok=True)
    shutil.copy(f'{GOC}/bai-giong-moc.js', CU)
    for f in os.listdir(f'{GOC}/art/giong'):
        if f.endswith('.mp3'):
            shutil.copy(f'{GOC}/art/giong/{f}', CU)
    sys.exit()

cu, moi = doc_js(f'{CU}/bai-giong-moc.js'), doc_js(f'{GOC}/bai-giong-moc.js')
bang = {}
for ten in moi['moc']:
    x = doc_mp3(f'{GOC}/art/giong/bai-{ten}.mp3')
    sau = [cat(x, moi['moc'][ten][l][0]) for l in LOAI]
    bang[ten] = {'sau': [do_tieng(y, SR) for y in sau], 'chu_sau': [moi['loi'][l][0] for l in LOAI]}
    ghi_mp3(noi_lai(sau), f'{GOC}/ra/mau/{ten}-sau.mp3', 64)
    if ten in cu['moc']:
        x = doc_mp3(f'{CU}/{ten}.mp3')
        truoc = [cat(x, cu['moc'][ten][l][0]) for l in LOAI]
        bang[ten]['truoc'] = [do_tieng(y, SR) for y in truoc]
        ghi_mp3(noi_lai(truoc), f'{GOC}/ra/mau/{ten}-truoc.mp3', 64)

# Rao lô tô và chuyện cười: nghe thử vài câu liền nhau.
from tao import ma, doc_json  # noqa: E402
loto, de = doc_json('loto-loi.json'), doc_json('de-loi.json')
for ten, ds in {'rao': [loto['rao'][3], loto['so'][13], loto['rao'][16], loto['so'][41], loto['kinh'][0]], 'de': [de['truyen'][0], de['truyen'][5], de['do'][0], de['giai'][0]]}.items():
    y = noi_lai([doc_mp3(f'{GOC}/art/giong/c/{ma(c)}.mp3') for c in ds], .7)
    ghi_mp3(y, f'{GOC}/ra/mau/{ten}.mp3', 64)
    bang[ten] = [do_tieng(doc_mp3(f'{GOC}/art/giong/c/{ma(c)}.mp3'), SR) for c in ds]

shutil.rmtree(CU)
json.dump(bang, open(f'{GOC}/ra/mau/do.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
