// Màn Tạo phòng 3 bước, chạy trong trình duyệt. Không cần Firebase: chỉ chặn ở Storage.createRoom.
// Chạy: node tests/phong-nhanh.cjs [thư mục lưu ảnh chụp]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    for (const [width, height] of [[1280, 800], [390, 844], [320, 568], [844, 390]]) {
        const page = await browser.newPage({ viewport: { width, height }, locale: 'vi-VN' });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
            if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
            route.fulfill({ body: fs.readFileSync(file), contentType: types[path.extname(file).slice(1)] || 'application/octet-stream' });
        });
        await page.goto('http://lixi.test/');
        await page.waitForFunction(() => window.PhongNhanh && window.HenGio && document.getElementById('budget-planner'));
        await page.evaluate(() => {
            window.made = [];
            Storage.createRoom = async room => { window.made.push(room); throw new Error('dừng ở đây'); };
            App.currentUser = { uid: 'chu', displayName: 'Chủ' };
            App.showScreen('screen-host-create');
        });
        const shown = () => page.evaluate(() => [...document.querySelectorAll('#screen-host-create [data-man]')].filter(p => !p.hidden).map(p => p.dataset.man).join());
        const shot = async name => {
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name + ' tràn ngang ở ' + width);
            if (shots) await page.screenshot({ path: path.join(shots, `${name}-${width}.png`), fullPage: true });
        };
        assert.equal(await shown(), '1');
        await shot('buoc-1');

        // Ba lần chạm là tạo được phòng, phần còn lại để mặc định
        await page.click('#preset-office');
        assert.equal(await shown(), '2');
        await shot('buoc-2');
        await page.click('#mode-scratch');
        assert.equal(await shown(), '3');
        assert.equal(await page.inputValue('#host-room-name'), 'Lì xì công ty');
        await shot('buoc-3');
        // Bước chốt nói rõ tổng tiền: giải lặp lại thì không có trần, mỗi bao một lần thì ra đúng quỹ.
        assert.match(await page.textContent('#pn-tom'), /giải tiền \+ 2 kết quả khác/);
        assert.match(await page.textContent('#pn-quy'), /Chưa giới hạn tổng tiền/);
        await page.click('#pn-tuy-chinh summary'); await page.locator('#host-remove-prize').evaluate(o => o.click());
        assert.match(await page.textContent('#pn-quy'), /Quỹ [\d.]+ ₫ · 6 bao, mỗi bao chỉ trúng một lần/);
        await page.locator('#host-remove-prize').evaluate(o => o.click()); await page.click('#pn-tuy-chinh summary');
        await page.click('#btn-create-room');
        const [quick] = await page.evaluate(() => window.made);
        assert.deepEqual([quick.mode, quick.maxTurns, quick.timerHours, quick.openAt, quick.requireApproval, quick.googleOnly, quick.prizes.length],
            ['scratch', 1, 24, 0, false, false, 6]);

        // Nút quay lại lùi từng bước; đổi mức thì tên tự điền đổi theo, tên tự gõ thì giữ
        await page.click('#back-host-create');
        assert.equal(await shown(), '2');
        await page.click('#back-host-create');
        await page.click('#preset-friends');
        await page.click('#mode-wheel');
        assert.equal(await page.inputValue('#host-room-name'), 'Lì xì hội bạn');
        await page.fill('#host-room-name', 'Nhà Tư');
        await page.click('[data-buoc="1"]');
        await page.click('#preset-family');
        await page.click('#mode-envelope');
        assert.equal(await page.inputValue('#host-room-name'), 'Nhà Tư');

        // Hẹn giờ và tuỳ chỉnh thêm vẫn vào phòng
        await page.check('input[name="gio-mo"][value="hen"]');
        await page.click('#pn-tuy-chinh summary');
        await page.fill('#host-max-turns', '3');
        await page.check('#host-approval');
        assert.match(await page.textContent('#pn-mac-dinh'), /3 lượt mỗi người.*bạn duyệt từng người/);
        await shot('buoc-3-hen');
        await page.click('#btn-create-room');
        const planned = (await page.evaluate(() => window.made))[1];
        assert.ok(planned.openAt > Date.now());
        assert.deepEqual([planned.mode, planned.maxTurns, planned.requireApproval], ['envelope', 3, true]);

        // Danh sách sai tổng tỉ lệ thì không cho qua bước sau
        await page.click('[data-buoc="1"]');
        await page.click('#pn-tu-dat > summary');
        await page.fill('#prize-list input[type="number"] >> nth=0', '90');
        assert.equal(await page.getAttribute('#preset-family', 'aria-pressed'), 'false');
        await page.click('#pn-xong-giai');
        assert.equal(await shown(), '1');
        await shot('tu-dat');
        await page.click('#btn-equal-prize');
        await page.click('#pn-xong-giai');
        assert.equal(await shown(), '2');

        // Chia ngân sách nằm trong "Tự đặt giải" và vẫn áp dụng được
        await page.click('[data-buoc="1"]');
        await page.click('#budget-planner summary');
        await page.click('#budget-apply');
        assert.equal(await page.inputValue('#host-max-turns'), '1');
        assert.equal(await page.isChecked('#host-remove-prize'), true);

        // Ra trang chủ rồi vào lại thì bắt đầu từ bước 1
        await page.evaluate(() => { App.showScreen('screen-home'); App.showScreen('screen-host-create'); });
        assert.equal(await shown(), '1');
        assert.deepEqual(errors, []);
        await page.close();
    }
    await browser.close();
    console.log('phong-nhanh: ok');
})().catch(error => { console.error(error); process.exit(1); });
