// Màn Tạo phòng, chạy trong trình duyệt. Không cần Firebase: chỉ chặn ở Storage.createRoom.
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
        const shot = async name => {
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name + ' tràn ngang ở ' + width);
            if (shots) await page.screenshot({ path: path.join(shots, `${name}-${width}.png`), fullPage: true });
        };
        // Mở màn là đã chọn sẵn: nút tạo nằm ngay trong tầm mắt, không cần chọn gì thêm.
        assert.equal(await page.getAttribute('#preset-family', 'aria-pressed'), 'true');
        assert.equal(await page.inputValue('#host-room-name'), 'Lì xì gia đình');
        if (height >= 560) {
            const day = await page.evaluate(() => Math.min(innerHeight, ...[...document.querySelectorAll('.site-header nav')].map(n => n.getBoundingClientRect().top).filter(t => t > innerHeight / 2)));
            assert.ok((await page.locator('#btn-create-room').boundingBox()).y + 50 <= day, 'nút Tạo phòng phải thấy ngay');
        }
        assert.match(await page.textContent('#pn-tom'), /10 người chơi: tốn khoảng [\d.]+ ₫/);
        await shot('mac-dinh');

        // Chọn mức và kiểu bốc rồi bấm tạo, phần còn lại để mặc định
        await page.click('#preset-office');
        await page.click('#mode-scratch');
        assert.equal(await page.inputValue('#host-room-name'), 'Lì xì công ty');
        assert.equal(await page.locator('#pn-giai li.tien').count(), 4);
        await page.click('#btn-create-room');
        const [quick] = await page.evaluate(() => window.made);
        assert.deepEqual([quick.mode, quick.maxTurns, quick.timerHours, quick.openAt, quick.requireApproval, quick.googleOnly, quick.prizes.length],
            ['scratch', 1, 24, 0, false, false, 6]);
        // Loại bao đã mở thì nói đúng quỹ, không còn là ước tính.
        await page.click('#pn-tuy-chinh summary'); await page.locator('#host-remove-prize').evaluate(o => o.click());
        assert.match(await page.textContent('#pn-tom'), /Quỹ [\d.]+ ₫ · 6 bao/);
        await page.locator('#host-remove-prize').evaluate(o => o.click()); await page.click('#pn-tuy-chinh summary');

        // Đổi mức thì tên tự điền đổi theo, tên tự gõ thì giữ
        await page.click('#preset-friends');
        assert.equal(await page.inputValue('#host-room-name'), 'Lì xì hội bạn');
        await page.fill('#host-room-name', 'Nhà Tư');
        await page.click('#preset-family');
        await page.click('#mode-envelope');
        assert.equal(await page.inputValue('#host-room-name'), 'Nhà Tư');

        // Hẹn giờ và tuỳ chỉnh thêm vẫn vào phòng
        await page.click('#pn-tuy-chinh summary');
        await page.check('input[name="gio-mo"][value="hen"]');
        await page.fill('#host-max-turns', '3');
        await page.check('#host-approval');
        assert.match(await page.textContent('#pn-mac-dinh'), /3 lượt mỗi người.*bạn duyệt từng người/);
        await shot('tuy-chinh');
        await page.click('#btn-create-room');
        const planned = (await page.evaluate(() => window.made))[1];
        assert.ok(planned.openAt > Date.now());
        assert.deepEqual([planned.mode, planned.maxTurns, planned.requireApproval], ['envelope', 3, true]);

        // Danh sách sai tổng tỉ lệ thì không chốt được
        await page.click('#pn-tu-dat > summary');
        await page.fill('#prize-list input[type="number"] >> nth=0', '90');
        assert.equal(await page.getAttribute('#preset-family', 'aria-pressed'), 'false');
        await page.click('#pn-xong-giai');
        assert.equal(await page.locator('#pn-tu-dat').evaluate(o => o.open), true);
        await shot('tu-dat');
        await page.click('#btn-equal-prize');
        await page.click('#pn-xong-giai');
        assert.equal(await page.locator('#pn-tu-dat').evaluate(o => o.open), false);

        // Chia ngân sách nằm trong "Sửa giải" và vẫn áp dụng được
        await page.click('#pn-tu-dat > summary');
        await page.click('#budget-planner summary');
        await page.click('#budget-apply');
        assert.equal(await page.inputValue('#host-max-turns'), '1');
        assert.equal(await page.isChecked('#host-remove-prize'), true);

        // Lối "Hẹn giờ" từ trang chủ: ô giờ nằm ngay trên màn
        await page.evaluate(() => { App.showScreen('screen-home'); App._moHen = true; App.showScreen('screen-host-create'); });
        assert.equal(await page.locator('#host-open-at').isVisible(), true);
        await page.evaluate(() => { App.showScreen('screen-home'); App.showScreen('screen-host-create'); });
        assert.equal(await page.locator('#host-open-at').isVisible(), false);
        assert.deepEqual(errors, []);
        await page.close();
    }
    await browser.close();
    console.log('phong-nhanh: ok');
})().catch(error => { console.error(error); process.exit(1); });
