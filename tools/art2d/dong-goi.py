"""Gói màn diễn thử thành một tệp html duy nhất (hình, chữ, giọng nằm sẵn trong tệp): python tools/art2d/dong-goi.py <tệp ra>"""
import base64, json, pathlib, re, sys

goc = pathlib.Path(__file__).resolve().parents[2]
doc = lambda p: (goc / p).read_text(encoding='utf-8')
uri = lambda p, loai: f'data:{loai};base64,' + base64.b64encode((goc / p).read_bytes()).decode()

can = {'nen': r'lop-.*', 'do': r'(trang|mat-troi|ca-chep|mu-tao|the-lung|the-soi|the-dan|ong-tu|ong-tu-noi|noi|lua|den-long|soi-bong)', 'nguoi': r'(n|ngu|chop|so)-.*'}
anh = {t.stem: uri(t.relative_to(goc), 'image/webp') for t in sorted((goc / 'art/2d/soi').glob('*.webp')) if any(re.fullmatch(m, t.stem) for m in can.values())}
VI = 'U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB'
LA = 'U+0000-00FF,U+2013-2014,U+2018-2019,U+201C-201D,U+2026'
chu = [[ten, uri(f'art/fonts/{tep}-{bo}-{day}-normal.woff2', 'font/woff2'), str(day), dai]
       for ten, tep, day in [('Phudu', 'phudu', 900), ('BVP', 'be-vietnam-pro', 600), ('Charm', 'charm', 700)] for bo, dai in [('vietnamese', VI), ('latin', LA)]]
tai = {'anh': anh, 'chu': chu, 'giong': uri('art/giong/soi.mp3', 'audio/mpeg')}
js = '\n'.join(doc(p) for p in ['soi-giong-moc.js', 'soi-am.js', 'soi-san.js'])
html = f'''<!doctype html>
<html lang="vi">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>Sói Về Ăn Tết, màn diễn thử</title>
<meta name="claude:search" content="Màn diễn thử của Sói Về Ăn Tết, trò Ma Sói bản Tết Việt Nam. Người xem chạm để vào làng, lật thẻ vai, chọn người trong đêm và bỏ phiếu ban ngày. Cảnh làng đêm ba mươi vẽ động, có lửa bánh chưng, đèn lồng, sói khổng lồ, ông từ dẫn chuyện và tiếng trống.">
<style>
html,body{{margin:0;height:100%;background:#03040f;overflow:hidden;overscroll-behavior:none}}
body{{display:grid;place-items:center}}
canvas{{display:block;width:min(100vw,60vh);height:100vh;height:100dvh;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}}
</style>
<body>
<canvas id="san" aria-label="Màn diễn thử trò Sói Về Ăn Tết">Trình duyệt này không vẽ được canvas.</canvas>
<script>window.TAI = {json.dumps(tai)};</script>
<script>{js}</script>
<script>{doc('tools/art2d/dien.js')}</script>
</body>
</html>'''
ra = pathlib.Path(sys.argv[1]); ra.parent.mkdir(parents=True, exist_ok=True); ra.write_text(html, encoding='utf-8')
print(len(anh), 'hình,', round(ra.stat().st_size / 1e6, 2), 'MB')
