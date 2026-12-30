// Lịch bóc Tết trên trình duyệt: kéo góc để bóc, bóc bù, đủ đồ, gửi lời chúc, khoe ảnh, hẹn nhắc và "Chơi tiếp". Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png' };
const server = http.createServer((request, response) => {
    const name = new URL(request.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
    response.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }); response.end(fs.readFileSync(file));
});
const day = n => new Date(Date.now() + 7 * 3600000 + n * 864e5).toISOString().slice(0, 10);
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server'] });
    const open = async (state, { width = 390, height = 750, path: duoi = '?hoi=boclich', ...extra } = {}) => {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, locale: 'vi-VN', serviceWorkers: 'block', acceptDownloads: true, ...extra });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        if (state) await context.addInitScript(values => { if (!sessionStorage.getItem('da-gieo')) { sessionStorage.setItem('da-gieo', '1'); for (const [k, v] of Object.entries(values)) localStorage.setItem(k, JSON.stringify(v)); } }, state);
        const page = await context.newPage(); page.errors = []; page.on('pageerror', error => page.errors.push(error.message));
        await page.goto(url + duoi); if (duoi) await page.locator('#lb-tam').waitFor();
        return page;
    };
    const shot = async (page, name) => { if (shots) { await page.waitForTimeout(600); await page.screenshot({ path: path.join(shots, name + '.png') }); } };
    const so = page => page.evaluate(() => JSON.parse(localStorage.getItem('lixi-lich-v1')));
    const dong = async page => { assert.deepEqual(page.errors, []); await page.context().close(); };

    { // Từ trang chủ: ô lịch mời bóc, mở ra thấy nút bóc ngay trong màn, lùi là về trang chủ.
        const page = await open(null, { path: '' });
        await page.locator('#hc-lich.chua-boc').click(); await page.locator('#lb-boc').waitFor();
        const nut = await page.locator('#lb-boc').boundingBox(); assert.ok(nut.y + nut.height <= 750 - 64, 'nút bóc bị khuất: ' + JSON.stringify(nut));
        await shot(page, 'lich-chua-boc'); await page.locator('#lb-boc').click(); await page.locator('.lb-mai').waitFor(); await shot(page, 'lich-da-boc');
        await page.locator('#hoi-back').click(); await page.locator('#screen-home.active').waitFor(); await page.locator('#hc-lich:not(.chua-boc)').waitFor();
        await dong(page);
    }
    { // Kéo góc: kéo ngắn thì tờ lịch bật về, kéo dài mới bóc, và chỉ một tờ. Mở lại không bóc được nữa.
        const page = await open();
        const keo = async dy => { const k = await page.locator('.lb-keo').boundingBox(); await page.mouse.move(k.x + 30, k.y + 20); await page.mouse.down(); await page.mouse.move(k.x + 20, k.y + 20 + dy, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(700); };
        await keo(36); assert.equal((await so(page)).da.length, 0);
        await keo(120); assert.deepEqual((await so(page)).da, [day(0)]);
        await page.reload(); await page.locator('#lb-tam .lb-qua').waitFor(); assert.equal(await page.locator('#lb-to').count(), 0); await dong(page);
    }
    { // Lỡ ba ngày thì bóc bù lần lượt tới hôm nay, rồi gửi lời chúc, khoe góc Tết, hẹn nhắc.
        const page = await open({ 'lixi-lich-v1': { tu: day(-5), da: [day(-5), day(-4)] } });
        assert.match(await page.locator('#lb-nut').innerText(), /Còn 4 tờ/);
        for (let i = 0; i < 4; i++) { if (i) await page.locator('#lb-tiep').click(); await page.locator('#lb-boc').click(); await page.locator(i < 3 ? '#lb-tiep' : '.lb-mai').waitFor(); }
        const da = (await so(page)).da; assert.equal(da.length, 6); assert.equal(da.at(-1), day(0)); assert.equal(await page.locator('.lb-o .co').count(), 6);
        const truoc = await page.locator('.lb-chuc').innerText(); await page.locator('#lb-doi').click(); assert.notEqual(await page.locator('.lb-chuc').innerText(), truoc);
        await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.chep = t; } }, configurable: true }); });
        await page.locator('#lb-gui').click(); await page.waitForFunction(() => window.chep); assert.match(await page.evaluate(() => window.chep), /\?hoi=boclich$/);
        let tai = page.waitForEvent('download'); await page.locator('#lb-khoe').click(); const anh = fs.readFileSync(await (await tai).path()); assert.ok(anh.length > 20000);
        if (shots) fs.writeFileSync(path.join(shots, 'lich-khoe.png'), anh);
        tai = page.waitForEvent('download'); await page.locator('#lb-nhac').click(); const ics = fs.readFileSync(await (await tai).path(), 'utf8');
        assert.match(ics, /RRULE:FREQ=DAILY;UNTIL=20270206T010000Z/); assert.ok(ics.includes('DTSTART:' + day(1).replaceAll('-', '') + 'T010000Z'));
        // Việc vui: gieo quẻ xong, đóng hộp thoại là được đánh dấu.
        await page.locator('[data-lb=que]').click(); await page.locator('#festival-dialog[open]').waitFor(); await page.locator('#fortune-next').click(); await page.waitForFunction(() => localStorage.getItem('lixi-fortune-v1')); await page.locator('#close-dialog').click();
        await page.locator('[data-lb=que].xong').waitFor(); await dong(page);
    }
    { // Đủ đồ rồi vẫn còn tờ để bóc; máy tắt chuyển động thì bóc ngay; màn thấp không tràn ngang.
        const da = Array.from({ length: 28 }, (_, i) => day(i - 28));
        const page = await open({ 'lixi-lich-v1': { tu: da[0], da } }, { width: 320, height: 568, reducedMotion: 'reduce' });
        await page.locator('#lb-boc').click(); await page.locator('.lb-mai').waitFor(); assert.match(await page.locator('.lb-qua').innerText(), /hạt dưa/);
        assert.equal(await page.locator('#lb-to').count(), 0); assert.equal(await page.locator('.lb-o .co').count(), 28);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 320); await shot(page, 'lich-du-do'); await dong(page);
    }
    { // "Chơi tiếp" đưa khách quen về đúng ba trò vừa mở.
        const page = await open({ 'lixi-gan-day': ['gopqua', 'tienlen', 'baucua'] });
        await page.locator('#hoi-back').click(); await page.locator('#tab-choi').click(); assert.equal(await page.locator('#choi-tiep button').count(), 3); await page.locator('#choi-tiep').scrollIntoViewIfNeeded(); await shot(page, 'choi-tiep');
        await page.locator('#choi-tiep [data-hoi=baucua]').click(); await page.waitForFunction(() => location.search === '?hoi=baucua'); await dong(page);
    }
    for (const [width, height] of [[320, 568], [360, 640], [375, 667]]) { // Máy thấp: thanh dưới không được che ô lịch ở trang chủ, nút bóc và câu giải thích.
        const page = await open(null, { width, height, path: '' });
        const bi = async (chon) => { await page.evaluate(() => document.fonts.ready); const o = await page.locator(chon).boundingBox(), thanh = await page.locator('.site-header nav').boundingBox(); return Math.round(o.y + o.height - thanh.y); };
        // Máy 320×568 quá thấp cho cả trang chủ: ô lịch nằm hẳn dưới, cuộn mới tới, nên chỉ xét màn bóc.
        if (width > 320) { const du = await bi('#hc-lich'); assert.ok(du <= 0, `${width}×${height}: ô lịch bị che ${du}px`); }
        await page.locator('#hc-lich').click(); await page.locator('#lb-boc').waitFor(); await page.waitForTimeout(700);
        const du = await bi(width > 320 ? '.lb-meo' : '#lb-boc'); assert.ok(du <= 0, `${width}×${height}: màn bóc bị che ${du}px`);
        await dong(page);
    }
    await browser.close(); server.close(); console.log('lich trình duyệt: ok');
})().catch(error => { console.error(error); process.exit(1); });
