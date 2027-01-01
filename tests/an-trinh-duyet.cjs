// Chơi trọn câu đố ẩn trên trình duyệt thật (CÓ LỘ ĐÁP ÁN). Đặt CHROMIUM_PATH nếu muốn dùng trình duyệt có sẵn.
// Đặt ANH=<thư mục> để lưu ảnh từng chặng, RONG=320|390|1366 để đổi bề ngang.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', json: 'application/json', bin: 'application/octet-stream' };
const rong = Number(process.env.RONG) || 390, anh = process.env.ANH;

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const context = await browser.newContext({ viewport: { width: rong, height: rong > 1000 ? 768 : rong < 360 ? 640 : 844 }, isMobile: rong < 1000, hasTouch: rong < 1000, locale: 'vi-VN', serviceWorkers: 'block' });
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
        if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
        route.fulfill({ body: fs.readFileSync(file), contentType: (types[path.extname(file).slice(1)] || 'application/octet-stream') + '; charset=utf-8' });
    });
    const page = await context.newPage(), loi = [];
    page.on('pageerror', e => loi.push(e.message));
    const mo = async dia => { await page.goto('https://lixi.test/' + dia); await page.waitForFunction(() => typeof An !== 'undefined' && typeof Hoi !== 'undefined'); await page.waitForTimeout(700); };
    const chup = async ten => { if (anh) await page.screenshot({ path: path.join(anh, `${rong}-${ten}.png`) }); };
    const buoc = () => page.evaluate(() => JSON.parse(localStorage.getItem('lixi-an-v1') || '{}').buoc || 0);
    // Không có gì tràn ngang, mẩu giấy nằm trọn trong màn và bấm trúng được.
    const soat = async cho => {
        const r = await page.evaluate(() => {
            const b = document.querySelector('.screen.active .an-giay, dialog[open] .an-giay');
            const tran = document.documentElement.scrollWidth - document.documentElement.clientWidth;
            if (!b) return { tran };
            const o = b.getBoundingClientRect(), t = document.elementFromPoint(o.x + o.width / 2, o.y + o.height / 2);
            return { tran, trai: o.left, phai: innerWidth - o.right, trung: b.contains(t) };
        });
        assert.ok(r.tran <= 0, `${cho}: tràn ngang ${r.tran}px`);
        if ('trai' in r) assert.ok(r.trai >= 0 && r.phai >= 0 && r.trung, `${cho}: mẩu giấy bị che hoặc lọt ngoài màn ${JSON.stringify(r)}`);
    };
    const luom = async (ten, n) => {
        const giay = page.locator('.an-giay:visible').first();
        await giay.scrollIntoViewIfNeeded(); await page.waitForTimeout(ten === '6-phao' ? 2000 : 300);
        await chup(ten); await soat(ten);
        await giay.click(); await page.waitForSelector('dialog.an-mo[open]'); await page.waitForTimeout(450);
        await chup(ten + '-giay'); await soat(ten + '-giay');
        assert.equal(await buoc(), n, ten);
        await page.click('dialog.an-mo .btn-gold');
    };

    await mo('');
    assert.equal(await page.locator('.an-chan .an-giay').count(), 1, 'mẩu giấy ở chân trang');
    await page.locator('.an-chan').scrollIntoViewIfNeeded();
    await luom('0-chan-trang', 1);

    await mo('?hoi=boclich');
    await page.click('#lb-boc').catch(() => {}); await page.waitForTimeout(1200);
    await page.evaluate(() => scrollTo(0, 0));
    await luom('1-lich', 2);

    await mo('');
    await page.click('#tab-do'); await page.click('[data-deloc="chat"]'); await page.waitForSelector('dialog[open] form input, dialog[open] form textarea');
    const hoi = async cau => { const o = page.locator('dialog[open] form input:visible, dialog[open] form textarea:visible').first(); await o.fill(cau); await o.press('Enter'); await page.waitForTimeout(900); };
    await hoi('ông nội đâu rồi'); await hoi('Cơm chín chưa?');
    await chup('2-de');
    await page.getByRole('button', { name: 'Nhận tờ giấy' }).click(); await page.waitForSelector('dialog.an-mo[open]'); await page.waitForTimeout(450);
    await chup('2-de-giay'); assert.equal(await buoc(), 3, 'dê'); await page.click('dialog.an-mo .btn-gold');

    await mo('?hoi=nguqua');
    for (const q of ['mangcau', 'dua', 'dudu', 'xoai', 'sung']) { await page.click(`[data-fruit="${q}"]`); await page.waitForTimeout(500); }
    await page.waitForTimeout(900);
    await luom('3-mam', 4);

    await mo('?hoi=xinchu');
    await page.click('[data-chu="Nhẫn"]'); await page.waitForTimeout(2200);
    await luom('4-xin-chu', 5);

    await mo('?hoi=duxuan');
    await page.locator('.xuan-so .so-tu').scrollIntoViewIfNeeded();
    await page.locator('.xuan-so .so-tu > *').nth(29).click(); await page.waitForTimeout(100);
    assert.equal(await page.locator('.an-giay').count(), 0, 'ngăn sai không ra giấy');
    await page.locator('.xuan-so .so-tu > *').nth(28).click(); await page.waitForTimeout(300);
    await luom('5-tu-xam', 6);

    await mo('?hoi=phaohoa');
    await page.fill('#hoi-text', 'Bà nó'); await page.press('#hoi-text', 'Enter'); await page.waitForTimeout(3700);
    await luom('6-phao', 7);

    await mo('');
    await page.click('.an-chan .an-nut'); await page.waitForSelector('dialog.an-trap[open]'); await page.waitForTimeout(500);
    await chup('7-trap'); await soat('tráp');
    await page.click('dialog.an-trap .an-goi-y ~ .text-button'); await chup('7-trap-goi-y');
    const cuoi = async t => { await page.fill('.an-cuoi input', t); await page.press('.an-cuoi input', 'Enter'); await page.waitForTimeout(200); };
    await cuoi('còn'); assert.match(await page.textContent('.an-cuoi .an-nho'), /Chưa khớp/);
    await cuoi('cháu'); assert.match(await page.textContent('.an-cuoi .an-nho'), /Gần lắm/);
    await cuoi('Đời tôi may nhất là gặp bà'); assert.match(await page.textContent('.an-cuoi .an-nho'), /Tri âm/);
    await cuoi('Con');
    await page.waitForSelector('dialog.an-dem[open]'); await page.waitForTimeout(3600);
    await chup('8-dem'); await soat('đêm');
    let n = 0;
    while (await page.locator('dialog.an-dem > .btn').count()) { await page.click('dialog.an-dem > .btn'); await page.waitForTimeout(n === 1 ? 4000 : 800); if (n === 1) await chup('8-dem-chu'); n++; }
    assert.equal(n, 5, 'năm đoạn thư');
    await page.locator('.an-viec').scrollIntoViewIfNeeded(); await chup('8-dem-cuoi'); await soat('đêm cuối');
    const [tai] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Tải đôi liễn về' }).click()]);
    if (anh) await tai.saveAs(path.join(anh, `${rong}-lien.png`));
    await page.click('dialog.an-dem .an-dong');
    await mo('');
    assert.equal(await page.locator('.an-chan .an-den-nho').count(), 1, 'đèn còn sáng');
    await page.locator('.an-chan').scrollIntoViewIfNeeded(); await chup('9-den');

    assert.deepEqual(loi, []);
    await browser.close();
    console.log(`an-trinh-duyet ${rong}px: ok`);
})().catch(e => { console.error(e); process.exit(1); });
