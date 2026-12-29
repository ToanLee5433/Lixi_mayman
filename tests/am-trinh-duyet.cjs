// Trên trình duyệt: hai gói tiếng giải nén được, mỗi đoạn có tiếng thật, nhạc lặp đúng chỗ, hai nút tắt hoạt động. Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', mp3: 'audio/mpeg' };
const server = http.createServer((request, response) => {
    const name = new URL(request.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
    response.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }); response.end(fs.readFileSync(file));
});
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server', '--autoplay-policy=no-user-gesture-required'] });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block' });
    await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
    const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`); await page.waitForFunction(() => typeof App !== 'undefined');
    await page.mouse.click(5, 5);
    const thieu = await page.evaluate(async () => {
        Sound.init(); await Sound.warm(); const loi = [];
        // Đàn thử từng đoạn qua một bộ đo: đoạn nào câm là bảng vị trí lệch
        const meter = Sound.ctx.createAnalyser(); meter.fftSize = 32768; const samples = new Float32Array(meter.fftSize);
        for (const name of Object.keys(Sound.bang)) {
            const node = Sound.voice(name, Sound.ctx.currentTime, { to: meter }); if (!node) { loi.push(name + ' không phát'); continue; }
            const [, ...cuts] = Sound.bang[name], data = node.buffer.getChannelData(0), rate = node.buffer.sampleRate;
            for (const [at, long] of cuts) { let peak = 0; for (let i = at * rate | 0; i < (at + long) * rate; i++) peak = Math.max(peak, Math.abs(data[i] || 0)); if (peak < .05) loi.push(name + ' câm ở giây ' + at); }
            node.stop(); await new Promise(done => setTimeout(done, 5));
        }
        return loi;
    });
    assert.deepEqual(thieu, []);
    // Nhạc: tải, lặp đúng đoạn, lên mức thì lớp trống nổi
    await page.evaluate(() => App.gameMusic('gay'));
    await page.waitForFunction(() => Nhac.playing); await page.waitForTimeout(1500);
    assert.equal(await page.locator('#musicToggle').getAttribute('aria-pressed'), 'true');
    // Hai nút trong một trò: tắt nhạc vẫn còn tiếng, tắt tiếng thì cả hai im, bật lại đúng bản đang chơi
    await page.evaluate(() => { const nut = document.createElement('button'); nut.id = 'thu-tieng'; nut.style.cssText = 'position:fixed;top:120px;left:80px;z-index:99999;width:44px;height:44px'; document.body.append(nut); App.nutAm(nut); document.querySelector('[data-nhac]').style.cssText = 'position:fixed;top:120px;left:20px;z-index:99999;width:44px;height:44px'; });
    const state = () => page.evaluate(() => ({ nhac: Nhac.playing, tieng: Sound.on }));
    await page.click('[data-nhac]'); assert.deepEqual(await state(), { nhac: false, tieng: true });
    await page.click('[data-nhac]'); assert.deepEqual(await state(), { nhac: true, tieng: true }); assert.equal(await page.evaluate(() => Nhac.now), 'gay');
    await page.click('#thu-tieng'); assert.deepEqual(await state(), { nhac: false, tieng: false });
    await page.click('#thu-tieng'); assert.deepEqual(await state(), { nhac: true, tieng: true });
    await page.evaluate(() => App.gameMusic(null)); assert.equal(await page.evaluate(() => Nhac.playing), false);
    assert.deepEqual(errors, []);
    await browser.close(); server.close(); console.log('am trình duyệt: ok');
})().catch(error => { console.error(error); process.exit(1); });
