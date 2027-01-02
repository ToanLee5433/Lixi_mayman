"""Gói bản chơi tập (trò thật, chơi với bà con máy) thành một tệp html: python tools/art2d/dong-goi.py <tệp ra>"""
import base64, json, pathlib, re, sys

goc = pathlib.Path(__file__).resolve().parents[2]
doc = lambda p: (goc / p).read_text(encoding='utf-8')
uri = lambda p, loai: f'data:{loai};base64,' + base64.b64encode((goc / p).read_bytes()).decode()

anh = {t.stem: uri(t.relative_to(goc), 'image/webp') for t in sorted((goc / 'art/2d/soi').glob('*.webp'))}
def thay(chu, cu, moi):
    assert cu in chu, cu
    return chu.replace(cu, moi)

def phong(css):  # chỉ giữ phông chữ đang dùng, nhét luôn vào tệp
    def mot(m):
        tep = re.search(r'art/fonts/([\w-]+\.woff2)', m.group(0))
        if not tep or not re.match(r'(phudu|be-vietnam-pro)-(vietnamese|latin)-', tep.group(1)): return ''
        return m.group(0).replace('art/fonts/' + tep.group(1), uri('art/fonts/' + tep.group(1), 'font/woff2'))
    return re.sub(r'@font-face\s*\{[^}]*\}', mot, css)

css = phong('\n'.join(doc(p) for p in ['theme.css', 'style.css', 'hoi.css', 'gop.css', 'soi.css']))
css = css.replace('url(art/2d/soi/lop-giua-dem.webp?v=2)', 'url(' + anh['lop-giua-dem'] + ')')
css = re.sub(r'url\(["\']?art/[^)]*\)', 'none', css)  # hình trang trí của web, bản thử không cần

soi = thay(doc('soi.js'), "const hinh = ten => `art/2d/soi/${ten}.webp?v=3`;", "const hinh = ten => TAI.anh[ten] || '';")
soi = thay(soi, "SoiAm.nap('art/giong/soi.mp3?v=4')", "SoiAm.nap(TAI.giong)")

gia = '''
// Đứng thay cho phần còn lại của web: bản thử chỉ có trò Sói.
var HuongDan;
const Hoi = { kit: { calm: () => matchMedia('(prefers-reduced-motion: reduce)').matches }, add() {}, open() {} };
const ChoiBan = { esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), tenSach: s => String(s || '').trim().slice(0, 20), sach: s => s, dung: () => false, gui() {}, link: () => '', qr() {} };
const Sound = { on: true, play() {}, init() {} };
const App = { ask: () => Promise.resolve(true), showToast(chu) { const o = document.getElementById('bao'); o.textContent = chu; o.hidden = false; clearTimeout(this.hen); this.hen = setTimeout(() => { o.hidden = true; }, 2600); } };
const Moi = { them() {}, ngoi() {}, roi() {} };
'''
mo = '''
const chang = document.getElementById('sanh');
Soi.sanh(chang);
const tap = chang.querySelector('[data-s=tap]');
tap.classList.add('btn-gold', 'btn-lg'); tap.textContent = 'Chọn vai rồi chơi';
'''
them = '''
body{min-height:100dvh;margin:0;padding:12px 12px 28px}
.soi-vao [data-s=mo],.soi-vao form{display:none}
.soi-man [data-a=huong]{visibility:hidden}
.soi-thu{max-width:980px;margin:0 auto 10px;text-align:center;color:#ffe7b8}
.soi-thu h1{margin:0;font-size:1.8rem;color:#ffdf8a}
.soi-thu p{margin:2px 0 0;font-size:.92rem;line-height:1.45}
#bao{position:fixed;left:50%;top:64px;z-index:200;transform:translateX(-50%);width:max-content;max-width:90vw;padding:8px 16px;border-radius:99px;background:#fff6e6;color:#3a0d0a;font-weight:700;font-size:.9rem;box-shadow:0 8px 20px #0008}
#bao[hidden]{display:none}
'''
lap = thay(doc('soi-lap.js'), "const anh = v => `art/2d/soi/vai-${v}.webp?v=3`;", "const anh = v => TAI.anh['vai-' + v] || '';")
# Luồng đo cán cân gói thành một blob: luật, người máy và phần nhận việc.
tho = '\n'.join([doc('soi-core.js'), doc('soi-may.js'), thay(doc('soi-tho.js'), "importScripts('soi-core.js?v=12', 'soi-may.js?v=6');", '')])
mo_tho = f"try {{ SoiLap.tho = URL.createObjectURL(new Blob([{json.dumps(tho)}], {{ type: 'text/javascript' }})); }} catch {{ /* đo ngay trên trang */ }}"
js = '\n'.join([gia] + [doc(p) for p in ['soi-core.js', 'soi-may.js', 'soi-ban.js', 'soi-giong-moc.js', 'soi-am.js', 'soi-san.js']] + [lap, mo_tho, soi, mo])
tai = {'anh': anh, 'giong': uri('art/giong/soi.mp3', 'audio/mpeg')}
html = f'''<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Sói Về Ăn Tết, chơi thử</title>
<meta name="claude:search" content="Bản chơi thử của Sói Về Ăn Tết, trò Ma Sói bản Tết Việt Nam: chơi tập với bà con máy ngay trên điện thoại. Chọn vai trước ván với cán cân ba phe, hai mươi bốn vai, có ông từ dẫn chuyện bằng giọng đọc, cảnh làng đêm ba mươi vẽ động, sói khổng lồ, pháo, gõ mõ, tơ hồng và cá chép đưa Táo về trời.">
<style>{css}{them}</style>
<body>
<header class="soi-thu"><h1>Sói Về Ăn Tết</h1><p>Bản chơi thử với bà con máy. Bật tiếng lên nghe ông từ dẫn chuyện.</p></header>
<main id="sanh"></main>
<div id="bao" role="status" hidden></div>
<script>window.TAI = {json.dumps(tai)};</script>
<script>{js}</script>
</body>
</html>'''
ra = pathlib.Path(sys.argv[1]); ra.parent.mkdir(parents=True, exist_ok=True); ra.write_text(html, encoding='utf-8')
print(len(anh), 'hình,', round(ra.stat().st_size / 1e6, 2), 'MB')
