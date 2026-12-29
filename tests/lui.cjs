// Nút lùi của điện thoại: đóng hộp hoặc về màn trước, chỉ thoát web khi đang ở trang chủ.
// Chạy: node tests/lui.cjs (cần trình duyệt, đặt CHROMIUM_PATH nếu muốn dùng bản có sẵn)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'vi-VN', serviceWorkers: 'block' });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
        if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
        route.fulfill({ body: fs.readFileSync(file), contentType: types[path.extname(file).slice(1)] || 'application/octet-stream' });
    });
    const errors = [];
    const visit = async (name, address, steps) => {
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(name + ': ' + error.message));
        await page.goto('about:blank'); // trang trước đó, để biết khi nào người dùng thật sự rời web
        await page.goto('https://lixi.test/' + address);
        await page.waitForFunction(() => typeof App !== 'undefined' && typeof Hoi !== 'undefined');
        await page.waitForTimeout(250);
        const tap = async selector => { await page.evaluate(s => document.querySelector(s).click(), selector); await page.waitForTimeout(350); };
        const where = () => page.evaluate(() => [document.querySelector('.screen.active').id.replace('screen-', ''),
            document.querySelectorAll('dialog[open]').length ? 'hop' : '', document.body.classList.contains('gop-dang-choi') ? 'dangchoi' : ''].filter(Boolean).join('+'));
        const back = async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(400); return page.url() === 'about:blank' ? 'ra khoi web' : where(); };
        await steps({ page, tap, where, back });
        await page.close();
        console.log('OK:', name);
    };
    await Promise.all([
        visit('màn thường', '', async ({ tap, where, back }) => {
            for (const [button, screen] of [['[data-gui=bao]', 'gui'], ['[data-giat]', 'giat'], ['#btn-role-player', 'player-join']]) {
                await tap(button); assert.equal(await where(), screen); assert.equal(await back(), 'home', screen);
            }
            assert.equal(await back(), 'ra khoi web');
        }),
        visit('hộp thoại', '', async ({ tap, where, back }) => {
            for (const button of ['[data-panel=guide]', '#open-photo', '[data-deloc=chat]']) {
                await tap(button); assert.equal(await where(), 'home+hop'); assert.equal(await back(), 'home', button);
            }
            await tap('[data-panel=guide]'); await tap('#close-dialog');
            assert.equal(await back(), 'ra khoi web', 'không phải bấm lùi hai lần ở trang chủ');
        }),
        visit('trò có chốt riêng', '', async ({ tap, where, back }) => {
            await tap('[data-hoi=gopqua]'); await tap('#g-dai');
            assert.equal(await where(), 'hoi+dangchoi'); assert.equal(await back(), 'hoi');
            await tap('#g-dai'); await tap('[data-gop=thoat]'); assert.equal(await where(), 'hoi', 'thoát bằng nút không lùi thêm màn');
            assert.equal(await back(), 'hoi'); assert.equal(await back(), 'home');
        }),
        visit('mở từ link', '#giaothua=Nhà Ba', async ({ where, back }) => {
            assert.equal(await where(), 'giao-thua'); assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
        })
    ]);
    assert.deepEqual(errors, []);
    await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
