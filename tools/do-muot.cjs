// So độ mượt và tốc độ tải của hai bản web đã đóng gói, giả lập máy yếu và mạng chậm.
// Chạy: node tools/do-muot.cjs <thư-mục-mốc> <thư-mục-mới> [số-lần=3] ["máy yếu"]
// Máy yếu ở đây là CPU chậm 6 lần, 2 nhân, 2 GB; card hình không giả lập được nên vẫn cần thử trên máy thật.
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), zlib = require('node:zlib');
const { chromium } = require('playwright');
const [moc, moi, lan = 3, chi] = process.argv.slice(2);
if (!moc || !moi) { console.error('Thiếu thư mục mốc và thư mục mới'); process.exit(2); }
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', json: 'application/json', webmanifest: 'application/json', mp3: 'audio/mpeg', jpg: 'image/jpeg' };
const nen = new Map();
const mo = root => new Promise(xong => {
    const server = http.createServer((req, res) => {
        const ten = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(root, ten === '/' ? 'index.html' : ten), duoi = file.split('.').pop();
        if (!file.startsWith(path.resolve(root)) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
        const chu = /^(html|js|css|svg|json|webmanifest)$/.test(duoi);
        if (!nen.has(file)) nen.set(file, chu ? zlib.gzipSync(fs.readFileSync(file)) : fs.readFileSync(file));
        res.writeHead(200, { 'content-type': types[duoi] || 'application/octet-stream', 'cache-control': 'max-age=3600', ...(chu && { 'content-encoding': 'gzip' }) }); res.end(nen.get(file));
    }).listen(0, '127.0.0.1', () => xong(server));
});
const giua = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const MAY = {
    'máy yếu': { cpu: 6, nhan: 2, ram: 2, mang: { latency: 150, down: 1.6e6 / 8, up: 750e3 / 8 }, w: 360, h: 740 },
    'máy thường': { cpu: 1, nhan: 8, ram: 8, mang: { latency: 40, down: 1e7 / 8, up: 5e6 / 8 }, w: 390, h: 844 }
};
async function motLan(browser, url, m) {
    const context = await browser.newContext({ viewport: { width: m.w, height: m.h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block' });
    await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
    const page = await context.newPage(), cdp = await context.newCDPSession(page), kq = {}, loi = [];
    page.on('pageerror', e => loi.push(e.message));
    await page.addInitScript(({ nhan, ram }) => {
        Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => nhan }); Object.defineProperty(navigator, 'deviceMemory', { get: () => ram });
        window.__do = { lcp: 0, cls: 0, dai: 0 };
        new PerformanceObserver(l => l.getEntries().forEach(e => { __do.lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver(l => l.getEntries().forEach(e => { if (!e.hadRecentInput) __do.cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
        new PerformanceObserver(l => l.getEntries().forEach(e => { __do.dai += Math.max(0, e.duration - 50); })).observe({ type: 'longtask', buffered: true });
        window.__khung = ms => new Promise(r => { const g = []; let t0 = 0, cu = 0; const b = t => { if (!t0) t0 = t; else g.push(t - cu); cu = t; t - t0 < ms ? requestAnimationFrame(b) : r(g); }; requestAnimationFrame(b); });
    }, m);
    let byte = 0; await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { byte += e.encodedDataLength; });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: m.mang.latency, downloadThroughput: m.mang.down, uploadThroughput: m.mang.up });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: m.cpu });
    await page.goto(url, { waitUntil: 'load', timeout: 180000 }); await page.waitForFunction(() => typeof App !== 'undefined' && typeof Hoi !== 'undefined');
    await page.waitForTimeout(2500);
    Object.assign(kq, await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { 'hiện chữ (ms)': performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0, 'hiện xong (ms)': __do.lcp, 'dùng được (ms)': n.domContentLoadedEventEnd, 'kẹt lúc tải (ms)': __do.dai, 'xê dịch x1000': __do.cls * 1000 }; }));
    kq['tải về (KB)'] = byte / 1024;
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    const canh = async (ten, ms, viec) => {
        const cho = page.evaluate(x => __khung(x), ms); await viec?.(); const g = await cho;
        kq[ten + ': khung chậm nhất'] = Math.max(...g); kq[ten + ': % khung trễ'] = 100 * g.filter(x => x > 34).length / g.length;
    };
    const cuon = async (n) => { for (let i = 0; i < n; i++) { await page.mouse.wheel(0, 160); await page.waitForTimeout(60); } };
    await canh('trang chủ đứng yên', 2000);
    await canh('trang chủ cuộn', 2500, () => cuon(20));
    await page.evaluate(() => scrollTo(0, 0));
    for (const tab of ['choi', 'do']) await canh('đổi ngăn ' + tab, 1500, () => page.evaluate(t => document.getElementById('tab-' + t).click(), tab));
    await canh('ngăn Đồ Tết cuộn', 2000, () => cuon(15));
    await canh('mở Xưởng chữ', 1500, () => page.evaluate(() => document.querySelector('.fun-studio').click()));
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    for (const s of ['tienlen', 'phao', 'chencho', 'gopqua', 'baucua']) { await canh('mở ' + s, 2500, () => page.evaluate(x => { Hoi.open(x); }, s)); }
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await page.evaluate(() => { App.showScreen('screen-home'); App.previewGame('wheel'); }); await page.waitForTimeout(1200);
    await canh('vòng quay chạy', 5000, () => page.evaluate(() => document.getElementById('spinBtn').click()));
    await page.waitForTimeout(3500);
    await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach(d => d.close()); App.showScreen('screen-home'); App.previewGame('envelope'); }); await page.waitForTimeout(1200);
    await canh('bốc bao', 2500, () => page.evaluate(() => document.querySelector('.packet').click()));
    await context.close(); if (loi.length) console.error('Lỗi trang:', [...new Set(loi)]);
    return kq;
}
(async () => {
    const A = await mo(path.resolve(moc)), B = await mo(path.resolve(moi)), dia = s => `http://127.0.0.1:${s.address().port}/`;
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server', '--enable-gpu', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
    for (const [ten, m] of Object.entries(MAY).filter(([k]) => !chi || k === chi)) {
        const a = [], b = [];
        for (let i = 0; i < Number(lan); i++) { a.push(await motLan(browser, dia(A), m)); b.push(await motLan(browser, dia(B), m)); } // xen kẽ để hai bên chịu tải máy như nhau
        console.log('\n### ' + ten + `, giữa ${lan} lần\n\n| Mục | Mốc | Mới |\n|---|---|---|`);
        for (const k of Object.keys(a[0])) console.log(`| ${k} | ${giua(a.map(x => x[k])).toFixed(0)} | ${giua(b.map(x => x[k])).toFixed(0)} |`);
    }
    await browser.close(); A.close(); B.close();
})().catch(e => { console.error(e); process.exit(1); });
