// Mã chuyển khoản của chủ phòng: người trúng nhiều lượt thì chủ phòng bỏ được lượt đã trao, mã và số tiền đổi theo.
// Không cần Firebase, phòng và thư viện QR đều là bản giả. Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    for (const [width, height] of [[390, 844], [320, 568]]) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, locale: 'vi-VN' }), errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url()), file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
            if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
            return route.fulfill({ body: fs.readFileSync(file), contentType: types[file.split('.').pop()] || 'application/octet-stream' });
        });
        await page.goto('https://lixi.test/');
        await page.waitForFunction(() => typeof App !== 'undefined' && typeof Payout !== 'undefined');
        const open = values => page.evaluate(async values => {
            window.QRCode = function (node, { text }) { window.maQR = text; node.append(document.createElement('canvas')); };
            window.QRCode.CorrectLevel = { M: 0 };
            document.getElementById('qr-view-modal').classList.remove('active');
            App.currentRoom = { code: '1234567', fair: true, isOpen: true, prizes: [], members: {}, maxTurns: 9,
                history: values.map((value, i) => ({ uid: 'u1', playerName: 'Bé Na', prizeName: 'Lộc', value, time: Date.UTC(2027, 1, 6, 3, i) })) };
            App._bankInfos = [{ uid: 'u1', bankName: 'MB Bank', bankAccount: '0123456789', bankHolder: 'NGUYEN VAN AN', time: Date.now() }];
            App.renderBankInfos(App.currentRoom);
            const button = document.querySelector('[data-ma-chuyen]'); button.click();
            await new Promise(resolve => setTimeout(resolve, 100));
            return button.textContent;
        }, values);
        const state = () => page.evaluate(() => ({ amount: window.maQR.split('530370454')[1].replace(/^(\d\d)(.*)$/, (_, n, rest) => rest.slice(0, Number(n))),
            sum: document.querySelector('.ma-chuyen-tien').textContent.replace(/\D/g, ''), ticks: document.querySelectorAll('.ma-chuyen-luot input').length,
            codes: document.querySelectorAll('.ma-chuyen-khung canvas').length, off: document.querySelector('.ma-chuyen .btn').disabled }));
        assert.match(await open([50000]), /50\.000/);
        // Đã trúng chưa phải đã trao: bảng chủ phòng tách hai số, đánh dấu trao rồi mới chuyển sang.
        const tien = () => page.evaluate(() => ['stat-given', 'stat-owed'].map(id => document.getElementById(id)?.textContent.replace(/\D/g, '')));
        assert.deepEqual(await tien(), ['0', '50000']);
        await page.evaluate(() => { const gio = i => Date.UTC(2027, 1, 6, 3, i); App._bankInfos = [{ uid: 'u1', paid: true, time: gio(0) }]; App.renderBankInfos({ ...App.currentRoom, history: [0, 1].map(i => ({ uid: 'u1', playerName: 'Bé Na', prizeName: 'Lộc', value: [50000, 20000][i], time: gio(i) })) }); });
        assert.deepEqual(await tien(), ['50000', '20000'], 'trúng thêm sau khi trao thì còn phải trao phần đó');
        assert.deepEqual(await state(), { amount: '50000', sum: '50000', ticks: 0, codes: 1, off: false }, 'một lượt thì không hỏi thêm');
        assert.match(await open([50000, 0, 20000, 100000]), /3 lượt trúng/);
        assert.deepEqual(await state(), { amount: '170000', sum: '170000', ticks: 3, codes: 1, off: false }, 'cộng các lượt có tiền');
        await page.locator('.ma-chuyen-luot input').first().uncheck();
        assert.deepEqual(await state(), { amount: '120000', sum: '120000', ticks: 3, codes: 1, off: false }, 'bỏ lượt đã trao');
        if (shots) await page.screenshot({ path: path.join(shots, 'ma-chuyen-' + width + '.png') });
        await page.locator('.ma-chuyen-luot input').nth(1).uncheck(); await page.locator('.ma-chuyen-luot input').nth(2).uncheck();
        const none = await state(); assert.equal(none.codes, 0, 'không chọn lượt nào thì không có mã'); assert.equal(none.off, true);
        // Trúng nhiều lượt trên máy nhỏ vẫn cuộn tới được nút cuối.
        await open(Array(10).fill(10000)); await page.locator('#qr-view-modal .btn').last().scrollIntoViewIfNeeded();
        assert.ok(await page.locator('#qr-view-modal .btn').last().evaluate(node => { const r = node.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }), 'tới được nút cuối');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'không tràn ngang');
        assert.deepEqual(errors, []); await page.close();
    }
    await browser.close(); console.log('ma-chuyen: ok');
})().catch(error => { console.error(error); process.exit(1); });
