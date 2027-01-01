// Hình và phông lấy từ kho GitHub Pages: khách mới tải ít hơn hẳn từ Firebase, kho hỏng hay mất mạng thì trang vẫn đủ hình.
// Hai máy chủ giả: một thay Firebase Hosting (có CSP thật), một thay kho hình. Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const { KHO, trongKho, vietLai, sanSang } = require('../tools/kho-anh.cjs');
const root = path.resolve(__dirname, '..');
const types = { '.mp3': 'audio/mpeg', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const listen = server => new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const stop = server => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
const sum = list => list.reduce((n, [, bytes]) => n + bytes, 0);

(async () => {
    let gone = false, khoHits = [], nhaHits = [];
    const khoServer = http.createServer((req, res) => {
        if (req.url.startsWith('/chuyen/')) { res.writeHead(301, { Location: req.url.replace('/chuyen/', '/kho/'), 'Access-Control-Allow-Origin': '*' }); return res.end(); }
        const file = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/kho\//, '');
        if (gone || !trongKho(file) || !fs.existsSync(path.join(root, file))) { res.writeHead(gone ? 429 : 404, { 'Access-Control-Allow-Origin': '*' }); return res.end(); }
        const body = fs.readFileSync(path.join(root, file)); khoHits.push([file, body.length]);
        res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'max-age=600' }); res.end(body);
    });
    const kho = `http://127.0.0.1:${await listen(khoServer)}/kho/`;
    const csp = JSON.parse(fs.readFileSync(path.join(root, 'firebase.json'))).hosting.headers.flatMap(set => set.headers).find(h => h.key === 'Content-Security-Policy').value;
    assert.equal(csp.split(KHO).length - 1, 4, 'CSP cho phép kho ở img, font, connect và nhạc');
    const nhaServer = http.createServer((req, res) => {
        const file = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html', full = path.join(root, file);
        if (!fs.existsSync(full) || !types[path.extname(file)]) { res.writeHead(404); return res.end(); }
        let body = fs.readFileSync(full);
        if (/\.(?:js|css)$|^index\.html$/.test(file)) body = Buffer.from(vietLai(file, body.toString(), kho));
        nhaHits.push([file, body.length]);
        res.writeHead(200, { 'Content-Type': types[path.extname(file)], 'Content-Security-Policy': csp.replaceAll(KHO, kho), 'Cache-Control': 'max-age=600' }); res.end(body);
    });
    const url = `http://127.0.0.1:${await listen(nhaServer)}/`;

    assert.deepEqual(await sanSang(root, ['art/3d/nen.webp', 'art/fonts/phudu-latin-700-normal.woff2', 'app.js'], kho), [], 'kho đủ hình');
    gone = true; assert.equal((await sanSang(root, ['art/3d/nen.webp'], kho)).length, 1, 'kho hỏng thì báo'); gone = false;
    // Pages gắn tên miền riêng thì chuyển hướng ra ngoài CSP, trình duyệt chặn hình: phải coi là chưa sẵn sàng.
    assert.equal((await sanSang(root, ['art/3d/nen.webp'], kho.replace('/kho/', '/chuyen/'))).length, 1, 'kho chuyển hướng thì báo');
    khoHits = [];

    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const visit = async (serviceWorkers = 'block') => {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers }), page = await context.newPage(), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', m => { if (/Content Security Policy/i.test(m.text()) && !/gstatic|google/.test(m.text())) errors.push(m.text()); });
        await page.goto(url); await page.waitForFunction(() => typeof App !== 'undefined'); await page.waitForTimeout(1500);
        return { context, page, errors };
    };
    const look = page => page.evaluate(async kho => {
        await document.fonts.ready;
        const shown = [...document.images].filter(img => img.src && img.checkVisibility() && img.getBoundingClientRect().top < innerHeight);
        const back = getComputedStyle(document.body, '::after').backgroundImage;
        return { broken: shown.filter(img => !img.complete || !img.naturalWidth).map(img => img.currentSrc || img.src), shown: shown.length,
            fromKho: [...document.images].filter(img => img.currentSrc.startsWith(kho)).length, back: back.includes(kho) ? 'kho' : 'nha',
            fonts: [...document.fonts].filter(font => font.status === 'loaded').length, failed: [...document.fonts].filter(font => font.status === 'error').length };
    }, kho);

    // 1. Khách mới: hình và phông tới từ kho.
    {
        const { context, page, errors } = await visit(), state = await look(page), left = nhaHits.filter(([file]) => trongKho(file));
        assert.deepEqual(state.broken, []); assert.ok(state.shown >= 5 && state.fromKho > 5); assert.equal(state.back, 'kho'); assert.ok(state.fonts >= 4); assert.equal(state.failed, 0);
        assert.deepEqual(left.map(([file]) => file).sort(), ['art/3d/nen-doc.webp', 'art/fonts/phudu-latin-900-normal.woff2'], 'chỉ hình nền và phông tiêu đề ở lại');
        console.log(`khách mới: ${Math.round(sum(khoHits) / 1024)} KB hình và phông từ kho, ${Math.round(sum(left) / 1024)} KB từ Firebase`);
        assert.ok(sum(khoHits) > 10 * sum(left));
        await page.evaluate(() => App.playMusic(true)); await page.waitForFunction(() => document.getElementById('bgMusic').currentTime > 0, null, { timeout: 15000 });
        assert.equal(await page.evaluate(() => document.getElementById('bgMusic').currentSrc), kho + 'music1.mp3', 'nhạc nền lấy từ kho');
        assert.deepEqual(errors, []); await context.close();
    }
    // 2. Kho trả lỗi: mọi hình đổi sang Firebase, kể cả hình nền trong CSS và phông.
    {
        gone = true; const { context, page, errors } = await visit(), state = await look(page);
        assert.deepEqual(state.broken, []); assert.equal(state.fromKho, 0); assert.equal(state.back, 'nha');
        assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('image')].map(i => i.getAttribute('href') || i.dataset.href).filter(h => h.startsWith('http'))), [], 'hình trong SVG cũng đổi'); assert.ok(state.fonts >= 4);
        await page.evaluate(() => App.playMusic(true)); await page.waitForFunction(() => document.getElementById('bgMusic').currentTime > 0, null, { timeout: 15000 });
        assert.equal(await page.evaluate(() => document.getElementById('bgMusic').currentSrc), url + 'music1.mp3', 'kho hỏng thì nhạc quay về Firebase');
        await page.locator('#tab-choi').click(); await page.waitForTimeout(600);
        // Hình vừa được dựng thì đang tải là thường: cho vài giây, hết giờ mà còn hỏng mới là lỗi
        let hong; for (let i = 0; i < 40 && (hong = (await look(page)).broken).length; i++) await page.waitForTimeout(100);
        assert.deepEqual(hong, [], 'màn khác cũng đủ hình');
        // Hình hỏng từ lúc chưa gắn vào trang (không báo lỗi tới trang được) thì gắn vào vẫn phải hiện
        assert.ok(await page.evaluate(async src => { const img = new Image(); img.src = src; await img.decode().catch(() => {}); await new Promise(r => setTimeout(r, 200)); document.body.append(img); await new Promise(r => setTimeout(r, 800)); const rong = img.naturalWidth; img.remove(); return rong; }, `${kho}art/3d/canh-dao-lon.webp`) > 0, 'hình dựng rời cũng đổi nguồn');
        assert.deepEqual(errors, []); await context.close(); gone = false;
    }
    // 3. Có sw.js: hình vẽ lên canvas cũng tới từ kho, xuất ảnh vẫn được; mất cả hai máy chủ thì trang vẫn đủ hình.
    {
        const { context, page, errors } = await visit('allow');
        await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
        for (let i = 0; i < 100 && await page.evaluate(async () => (await (await caches.open('lixi-1')).keys()).length) < 60; i++) await page.waitForTimeout(100);
        nhaHits = []; khoHits = [];
        const draw = () => page.evaluate(async () => {
            const img = new Image(); img.src = 'art/3d/canh-dao-lon.webp'; await img.decode();
            const canvas = Object.assign(document.createElement('canvas'), { width: 9, height: 9 }); canvas.getContext('2d').drawImage(img, 0, 0, 9, 9); return canvas.toDataURL().length;
        });
        assert.ok(await draw() > 50, 'canvas không bị khoá'); // Trang có thể vẫn đang tải nền vài hình khác, nên chỉ đếm đúng hình vừa vẽ
        const dem = hits => hits.filter(([file]) => /canh-dao-lon/.test(file)).length;
        assert.deepEqual([dem(khoHits), dem(nhaHits)], [1, 0], 'sw.js lấy hình từ kho');
        const keys = await page.evaluate(async () => (await (await caches.open('lixi-1')).keys()).map(k => k.url));
        assert.equal(keys.filter(key => key.startsWith(kho)).length, 0, 'mỗi hình chỉ giữ một bản'); assert.ok(keys.some(key => /de-cool/.test(key)));
        await Promise.all([stop(khoServer), stop(nhaServer)]);
        await page.goto(url); await page.waitForFunction(() => typeof App !== 'undefined'); await page.waitForTimeout(800);
        const state = await look(page); assert.deepEqual(state.broken, []); assert.ok(state.shown >= 5); assert.equal(state.failed, 0); assert.deepEqual(errors, []);
        await context.close();
    }
    await browser.close(); console.log('kho-anh: ok'); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
