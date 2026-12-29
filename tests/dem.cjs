// Đếm ẩn danh (dem.js) và màn Số liệu (so-lieu.js), chạy trên trình duyệt với máy chủ đếm giả. Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2], site = 'https://lixi-may-man.web.app/';
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };
const nay = Math.floor((Date.now() + 25200000) / 86400000);
(async () => {
    // Trang mở dưới tên miền thật nên phải cắt mạng ngoài: yêu cầu gửi lúc đóng trang lọt qua route sẽ cộng số giả vào số liệu thật.
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, proxy: { server: 'http://127.0.0.1:9' } });
    const open = async ({ width = 390, height = 844, init = '', robot = false, stats, hash = '', broken = false } = {}) => {
        const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'vi-VN', serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36' });
        const sent = [], errors = [];
        if (!robot) await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
        if (init) await context.addInitScript(init);
        await context.route('**/*', route => {
            const request = route.request(), url = new URL(request.url());
            if (url.pathname.startsWith('/thongKe/')) {
                if (request.method() === 'POST') { sent.push({ o: url.pathname, q: url.search, body: JSON.parse(request.postData()) }); return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*' } }); }
                return broken ? route.abort() : route.fulfill({ json: stats?.[url.pathname.match(/(ngay|loi)\.json/)[1]] ?? null, headers: { 'access-control-allow-origin': '*' } });
            }
            const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
            if (url.host !== 'lixi-may-man.web.app' || !fs.existsSync(file)) return route.abort();
            return route.fulfill({ body: fs.readFileSync(file), contentType: types[file.split('.').pop()] || 'application/octet-stream' });
        });
        const page = await context.newPage(); page.on('pageerror', error => errors.push(error.message));
        await page.goto(site + hash); await page.waitForFunction(() => typeof App !== 'undefined' && typeof Hoi !== 'undefined');
        return { context, page, sent, errors };
    };
    const boxes = sent => sent.flatMap(({ o, body }) => Object.keys(body).map(key => o.split('/')[2] + ':' + key)).sort();

    { // Khách mới: một người, một lần đầu; mở lại trong ngày không cộng nữa; chỉ có phép cộng một, không gì khác.
        const { context, page, sent, errors } = await open();
        await page.waitForTimeout(3000);
        assert.deepEqual(boxes(sent), ['ngay:moi', 'ngay:nguoi']); assert.equal(sent[0].o, `/thongKe/ngay/d${nay}.json`); assert.match(sent[0].q, /x-http-method-override=PATCH/);
        await page.evaluate(() => document.querySelector('[data-gui=bao]').click()); await page.waitForTimeout(200);
        await page.evaluate(() => App.showScreen('screen-home')); await page.waitForTimeout(200);
        await page.evaluate(() => document.querySelector('[data-hoi=loto]').click());
        await page.waitForTimeout(3000); assert.deepEqual(boxes(sent.splice(0)), ['ngay:man-gui', 'ngay:moi', 'ngay:nguoi', 'ngay:tro-loto']);
        // Lỗi: chỉ tên tệp, dòng, loại. Câu lỗi có tên người không được đi theo.
        await page.evaluate(() => { const s = document.createElement('script'); s.src = 'khong-co.js'; document.head.append(s);
            window.dispatchEvent(new ErrorEvent('error', { filename: location.origin + '/fair.js?v=1', lineno: 77, error: new TypeError('Bé Na 0912345678'), message: 'Bé Na 0912345678' }));
            window.dispatchEvent(new ErrorEvent('error', { filename: 'chrome-extension://abc/x.js', lineno: 5, error: new Error('x') }));
            Dem.hong('tao-phong', Object.assign(new Error('Bé Na'), { code: 'permission-denied' })); Dem.hong('boc', new DOMException('Rời', 'AbortError')); });
        await page.waitForTimeout(3000); assert.deepEqual(boxes(sent), ['loi:fair_77_TypeError', 'loi:hong-tao-phong_0_permission-denied', 'loi:tai-khong-co_0_KhongTai']);
        for (const { body } of sent) for (const value of Object.values(body)) assert.deepEqual(value, { '.sv': { increment: 1 } });
        assert.doesNotMatch(JSON.stringify(sent), /Na|0912/);
        sent.length = 0; await page.reload(); await page.waitForTimeout(3000); assert.deepEqual(sent, [], 'cùng ngày không cộng lại');
        await page.evaluate(d => localStorage.setItem('lixi-dem', JSON.stringify({ ngay: d - 1, da: ['nnguoi'] })), nay); await page.reload(); await page.waitForTimeout(3000);
        assert.deepEqual(boxes(sent), ['ngay:nguoi'], 'hôm sau cộng một người, không phải khách mới'); assert.deepEqual(errors.filter(e => !/Bé Na|^x$/.test(e)), []); await context.close();
    }
    for (const options of [{ robot: true }, { init: "Object.defineProperty(Navigator.prototype,'doNotTrack',{get:()=>'1'})" }, { init: "Object.defineProperty(Navigator.prototype,'globalPrivacyControl',{get:()=>true})" }]) {
        const { context, page, sent } = await open(options); await page.waitForTimeout(2800); assert.deepEqual(sent, [], 'không đếm máy tự động và người không muốn bị đếm'); await context.close();
    }
    // Màn Số liệu.
    const ngay = {}, loi = { ['d' + (nay - 1)]: { 'fair_77_TypeError': 3, 'hong-vao-phong_0_Loi': 12 }, ['d' + nay]: { 'hong-vao-phong_0_Loi': 4, 'tai-app_0_KhongTai': 1 } };
    for (let i = 0; i < 40; i++) { const n = Math.round(40 + 1160 * Math.exp(-((i - 6) ** 2) / 30) + 17 * (i % 5)); ngay['d' + (nay - i)] = { nguoi: n, moi: Math.round(n * .7), 'man-gui': Math.round(n * .4), 'tro-gopqua': Math.round(n * .33), 'tao-phong': Math.round(n * .12), boc: Math.round(n * .5), 'man-giat': Math.round(n * .2), '<img src=x>': 5 }; }
    for (const [width, height] of [[320, 568], [390, 844], [1280, 800]]) {
        const { context, page, errors } = await open({ width, height, stats: { ngay, loi }, hash: '#so-lieu' });
        await page.locator('.sl-cot').first().waitFor(); assert.equal(await page.locator('.sl-cot').count(), 30);
        const total = Array.from({ length: 30 }, (_, i) => ngay['d' + (nay - i)].nguoi).reduce((a, b) => a + b);
        assert.equal(await page.locator('.sl-o b').first().textContent(), total.toLocaleString('vi-VN')); assert.equal(await page.locator('.sl-hero strong').textContent(), ngay['d' + nay].nguoi.toLocaleString('vi-VN'));
        assert.match(await page.locator('.sl-bang').last().textContent(), /Vào phòng không được.*16/); assert.equal(await page.locator('#sl-than img').count(), 0);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'không tràn ngang ' + width);
        await page.locator('.sl-cot').nth(23).focus(); assert.match(await page.locator('.sl-meo').textContent(), /người/);
        if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, 'so-lieu-' + width + '.png'), fullPage: true }); }
        await page.locator('[data-ky="7"]').click(); await page.waitForFunction(() => document.querySelectorAll('.sl-cot').length === 7);
        await page.locator('#screen-so-lieu .back-btn').click(); assert.equal(await page.evaluate(() => document.body.dataset.screen + location.hash), 'screen-home'); assert.deepEqual(errors, []); await context.close();
    }
    { const { context, page } = await open({ hash: '#so-lieu' }); await page.locator('.sl-trong').waitFor(); await context.close(); }
    { const { context, page } = await open({ hash: '#so-lieu', broken: true }); await page.getByRole('button', { name: 'Thử lại' }).waitFor(); await context.close(); }
    await browser.close(); console.log('dem: ok');
})().catch(error => { console.error(error); process.exit(1); });
