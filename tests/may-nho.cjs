// Điện thoại rất nhỏ, lối vào đánh bài, trả thưởng và ảnh sổ lộc ít người. Chạy: node tests/may-nho.cjs [thư-mục-ảnh]
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png' };
const server = http.createServer((request, response) => {
    const name = new URL(request.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
    response.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }); response.end(fs.readFileSync(file));
});
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server'] });
    const open = async (width, height, before) => {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block', reducedMotion: 'reduce' });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        if (before) await context.addInitScript(before);
        const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message)); page.errors = errors;
        await page.goto(url); await page.waitForFunction(() => typeof App !== 'undefined' && window.Dem); await page.waitForTimeout(900);
        return page;
    };
    const done = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); assert.deepEqual(page.errors, []); await page.context().close(); };
    const loi = [];
    const thu = async (ten, viec) => { try { await viec(); console.log('ok   ', ten); } catch (e) { loi.push(ten); console.log('HỎNG ', ten, '—', e.message.split('\n')[0]); } };

    // Máy rất thấp, kể cả khi thanh địa chỉ của trình duyệt còn đang chiếm chỗ.
    for (const [width, height] of [[320, 568], [320, 500], [360, 560], [375, 553]]) await thu(`ba ô trang chủ hiện ngay ở ${width}x${height}`, async () => {
        const page = await open(width, height);
        const m = await page.evaluate(() => {
            const box = e => e.getBoundingClientRect(), [a, b] = document.querySelectorAll('.hc-nut .btn'), de = box(document.querySelector('.hc-de'));
            return { o: box(document.querySelector('.ngan-chon')).bottom, thanh: box(document.querySelector('.site-header nav')).top, hai: [box(a).top, box(b).top], tran: [a, b].some(n => n.scrollWidth > n.clientWidth + 1), de: de.height && de.width };
        });
        assert.ok(m.o <= m.thanh, `ba ô khuất sau thanh dưới: ${Math.round(m.o)} > ${Math.round(m.thanh)}`);
        assert.ok(Math.abs(m.hai[0] - m.hai[1]) < 2 && !m.tran, 'hai nút phòng nằm một hàng, chữ không tràn');
        assert.ok(m.de === 0 || m.de >= 90, 'chú dê hoặc đủ lớn để nhìn hoặc ẩn hẳn: ' + Math.round(m.de));
        assert.equal(await page.locator('.dl-noi-goc').isVisible(), false, 'vừa mở trang thì nút Dê nổi chưa được che chữ');
        await done(page, `nha-${width}x${height}`);
    });
    await thu('lời chú dê chỉ lối đánh bài và chạm vào là tới', async () => {
        const page = await open(360, 640);
        assert.match(await page.locator('.hc-thoai').innerText(), /bài/i);
        await page.locator('#tho-bai').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => [document.getElementById('tab-choi').getAttribute('aria-selected'), document.getElementById('khu-bai').getBoundingClientRect().top, document.querySelector('.site-header nav').getBoundingClientRect().top]);
        assert.equal(m[0], 'true'); assert.ok(m[1] >= 0 && m[1] < m[2] - 120, 'khu đánh bài phải nằm trên màn: ' + Math.round(m[1]));
        await done(page, 'toi-danh-bai');
    });
    await thu('chữ trong sáu lối tắt ở 320px không sát viền, không xẻ tên trò', async () => {
        const page = await open(320, 568); await page.locator('#tab-choi').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => {
            const sat = [...document.querySelectorAll('.chon-nhom button')].flatMap(nut => {
                const khung = nut.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(nut.querySelector('span'));
                return [...r.getClientRects()].filter(d => d.left - khung.left < 6 || khung.right - d.right < 6).map(() => nut.textContent);
            });
            const span = document.querySelector('[data-nhay=khu-moi] span'), chu = span.firstChild, dong = tu => { const r = document.createRange(), i = chu.textContent.replace(/\u00a0/g, ' ').indexOf(tu); r.setStart(chu, i); r.setEnd(chu, i + tu.length); return Math.round(r.getBoundingClientRect().top); };
            return { sat, phao: [dong('Nổ'), dong('Pháo')] };
        });
        assert.deepEqual(m.sat, [], 'chữ sát viền'); assert.equal(m.phao[0], m.phao[1], '"Nổ Pháo" bị xẻ hai dòng');
        await done(page, 'loi-tat-320');
    });
    await thu('chủ phòng chạm "Còn phải trao" là thấy danh sách', async () => {
        const page = await open(360, 640);
        await page.evaluate(() => {
            App.currentRoom = { code: '1234567', fair: true, history: [{ uid: 'aaaaaa', playerName: 'An', value: 50000, prizeName: '50.000 ₫', time: 1 }, { uid: 'bbbbbb', playerName: 'Vy', value: 20000, prizeName: '20.000 ₫', time: 2 }] };
            document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active');
            App._bankInfos = []; App.renderBankInfos(App.currentRoom);
        });
        await page.locator('#stat-tien').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => [document.getElementById('tab-payment').classList.contains('active'), document.querySelector('.payment-card').getBoundingClientRect().top, document.querySelector('.site-header nav').getBoundingClientRect().top]);
        assert.equal(m[0], true, 'phải mở ngăn Nhận thưởng'); assert.ok(m[1] >= 0 && m[1] < m[2] - 60, 'thẻ người trúng phải nằm trên màn: ' + Math.round(m[1]));
        await done(page, 'con-phai-trao');
    });
    await thu('người trúng chép được mã ngay cạnh số tiền; chơi thử thì không có', async () => {
        const page = await open(320, 568, () => { window.daChep = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async chu => { window.daChep.push(chu); } } }); });
        const mo = preview => page.evaluate(preview => {
            App.showPayoutForm = () => { }; App.currentUser = { uid: 'xxxxGkCGxK' }; App.currentPlayer = 'An';
            Storage.saveWin = async () => { };
            return App.handlePrizeWon({ name: '50.000 ₫', value: 50000 }, { preview, code: '1234567', name: 'Nhà', mode: 'wheel', prizes: [], history: [], events: [], players: [], maxTurns: 1, isOpen: true }, true);
        }, preview);
        await mo(false); await page.locator('#result-chep').waitFor({ timeout: 4000 }); await page.waitForTimeout(900);
        const [ma, nut, dong] = await Promise.all(['#result-code', '#result-chep', '#result-trao'].map(s => page.locator(s).boundingBox()));
        assert.ok(Math.abs((ma.y + ma.height / 2) - (nut.y + nut.height / 2)) < 10, 'nút Chép cùng hàng với mã'); assert.ok(nut.y - (dong.y + dong.height) < 24, 'mã nằm ngay dưới số tiền'); assert.ok(nut.height >= 44 && nut.x + nut.width <= 320);
        await page.locator('#result-chep').tap(); await page.waitForTimeout(200);
        assert.deepEqual(await page.evaluate(() => window.daChep), ['Phòng 1234567 · An · #GkCGxK']);
        if (shots) await page.screenshot({ path: path.join(shots, 'ma-nguoi-choi.png') });
        await mo(true); await page.waitForTimeout(500); assert.equal(await page.locator('#result-chep').isVisible(), false);
        await done(page, 'choi-thu');
    });
    await thu('ảnh sổ lộc một, hai người: tên nằm giữa và to', async () => {
        const page = await open(360, 740, () => { window.ve = []; const goc = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (chu, x, y) { window.ve.push({ chu: String(chu), x, co: parseFloat(this.font.match(/([\d.]+)px/)[1]) }); return goc.apply(this, arguments); }; });
        await page.locator('[data-moi=so]').click(); await page.locator('#screen-so-loc.active').waitFor(); await page.waitForTimeout(500);
        const them = async (ai, gi) => { await page.locator('#so-ai').fill(ai); await page.locator('#so-gi').fill(gi); await page.evaluate(() => { window.ve = []; }); await page.locator('#so-form button[type=submit]').click(); await page.waitForTimeout(700); };
        const chu = ten => page.evaluate(ten => window.ve.filter(v => v.chu === ten).pop(), ten);
        await them('Bé Na', '50k');
        let na = await chu('Bé Na'); assert.equal(na.x, 540, 'một người thì tên ở giữa'); assert.ok(na.co >= 80, 'tên to: ' + na.co);
        if (shots) await page.locator('#so-anh').screenshot({ path: path.join(shots, 'so-1.png') });
        await them('Trần Nguyễn Hoàng Vy', '1.000.000');
        const [vy, na2] = [await chu('Trần Nguyễn Hoàng Vy') || await page.evaluate(() => window.ve.filter(v => v.chu.startsWith('Trần')).pop()), await chu('Bé Na')];
        assert.ok(vy && na2 && vy.x !== na2.x && vy.co >= 40 && na2.co >= 56, `hai người đứng hai bên, chữ to: ${JSON.stringify([vy, na2])}`);
        assert.ok(Math.abs(vy.x + na2.x - 1080) < 2, 'hai cột cân nhau');
        const cot = await page.evaluate(x => [...new Set(window.ve.filter(v => v.x === x).map(v => v.chu))].join(' '), vy.x);
        assert.match(cot, /Trần Nguyễn Hoàng Vy/, 'tên dài xuống hàng chứ không cắt: ' + cot);
        if (shots) await page.locator('#so-anh').screenshot({ path: path.join(shots, 'so-2.png') });
        assert.match(await page.locator('.so-chon').innerText(), /tên vẫn hiện/);
        await done(page, 'so-loc');
    });

    await browser.close(); server.close();
    assert.deepEqual(loi, [], 'còn hỏng');
    console.log('may-nho: ok');
})().catch(error => { console.error(error.message); process.exit(1); });
