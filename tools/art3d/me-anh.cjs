// Chụp chân dung Mẹ (ba vẻ mặt, nền trong) và ảnh bìa trò "Mẹ đếm tới ba" từ chính cảnh trong trò.
//   node tools/art3d/me-anh.cjs        (cần playwright; đặt CHROMIUM_PATH nếu muốn dùng Chrome có sẵn)
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..', '..');
const types = { html: 'text/html', js: 'text/javascript', webp: 'image/webp', bin: 'application/octet-stream' };
const server = http.createServer((q, r) => {
    const name = new URL(q.url, 'http://x').pathname;
    if (name === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><meta charset="utf-8"><body style="margin:0">'); }
    fs.readFile(path.join(root, name), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': types[path.extname(name).slice(1)] || 'application/octet-stream' }); r.end(e ? '' : b); });
});
server.listen(0, '127.0.0.1', async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
    page.on('pageerror', e => console.log('lỗi:', e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const anh = await page.evaluate(async () => {
        const T = await import('./three.js?v=188'), C = await import('./chay-canh.js?v=me1'), Me = await import('./chay-me.js?v=1');
        const ra = {};
        // ---------- Chân dung: vẽ to gấp đôi rồi thu lại cho mịn ----------
        const W = 720, H = 792, cv = document.createElement('canvas'), may = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
        may.outputColorSpace = T.SRGBColorSpace; may.toneMapping = T.NeutralToneMapping; may.setSize(W, H, false); may.setClearColor(0x000000, 0);
        const canh = new T.Scene(), cam = new T.PerspectiveCamera(24, W / H, .1, 40);
        canh.add(new T.HemisphereLight('#fff3ea', '#7a3a2a', 2.2)); const nang = new T.DirectionalLight('#fff0dc', 2.2); nang.position.set(2, 3, 5); canh.add(nang);
        const mat = C.chatLieu();
        for (const vet of ['hoi', 'gat', 'ung']) {
            const nhom = new T.Group();
            for (const q of Me.dungMe(T, vet)) { if (q.n.startsWith('chan')) continue; const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); if (q.n === 'tayP') m.rotation.set(-2.5, 0, .55); if (q.n === 'tayT') m.rotation.set(vet === 'gat' ? 0 : -.2, 0, -.18); nhom.add(m); }
            canh.add(nhom); cam.position.set(.35, .25, 6.1); cam.lookAt(.05, -.12, 0); may.render(canh, cam); canh.remove(nhom);
            const nho = document.createElement('canvas'); nho.width = 360; nho.height = 396; const c = nho.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(cv, 0, 0, 360, 396);
            ra[`n-me-${vet}.webp`] = nho.toDataURL('image/webp', .9);
        }
        may.dispose(); may.forceContextLoss();
        // ---------- Bìa: dê chạy giữa phố đèn, Mẹ giơ dép phía sau ----------
        const bia = document.createElement('canvas'); bia.style.cssText = 'display:block;width:960px;height:720px'; document.body.append(bia);
        const kho = await C.tai(), san = C.dungCanh(bia, kho, { ao: '#c30811' }), core = { d: 36, x: 0, y: 0, v: 14, l: 0, bay: 0, truot: 0, choang: 0, mien: 0, nam: 0, road: { hang: [], qua: [] }, xe: o => o.z };
        for (const [l, z, y] of [[-1, 33.6, .5], [-.86, 35.4, 1.1], [1, 34, .45], [1.05, 36.5, 1.5], [-1.15, 38, 2]]) core.road.qua.push({ k: 'xu', l, z, y });
        core.road.qua.sort((a, b) => a.z - b.z);
        // Vài khung cho dáng chạy vào đúng chỗ, rồi đặt máy quay phía trước mặt.
        for (let i = 0; i < 40; i++) san.ve(core, { t: 3 + i / 60, che: 'choi', khach: [], dich: 0, duoi: 1, kieu: '' }, 1 / 60);
        for (let i = 0; i < 6; i++) { core.d += .001; san.ve(core, { t: 3.9, che: 'choi', khach: [], dich: 0, duoi: 1, kieu: '' }, 0); }
        san.bia(core.d);
        ra['chay-bia.webp'] = bia.toDataURL('image/webp', .82);
        return ra;
    });
    for (const [ten, url] of Object.entries(anh)) { fs.writeFileSync(path.join(root, 'art/3d', ten), Buffer.from(url.split(',')[1], 'base64')); console.log(ten, fs.statSync(path.join(root, 'art/3d', ten)).size); }
    await browser.close(); server.close();
});
