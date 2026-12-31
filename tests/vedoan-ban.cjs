// Vẽ đoán ở bàn chung: ba điện thoại thật sự ngồi vào một bàn trên bộ giả lập (auth 9099, database 9000).
// Chạy trong `firebase emulators:exec --only auth,database --project demo-lixi --config firebase.emulator.json "node tests/vedoan-ban.cjs"`.
// Cổng khác thì đặt CONG_AUTH, CONG_DB. Đưa thêm đường dẫn thư mục để chụp ảnh: node tests/vedoan-ban.cjs anh/
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2], CONG_AUTH = process.env.CONG_AUTH || 9099, CONG_DB = process.env.CONG_DB || 9000;
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', bin: 'application/octet-stream' };
const server = http.createServer((request, response) => {
    const name = new URL(request.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
    let than = fs.readFileSync(file);
    if (name === '/firebase-client.js') than = than.toString().replaceAll('9099', CONG_AUTH).replaceAll('9000', CONG_DB);
    response.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }); response.end(than);
});
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server'] });
    const loi = [];
    const moMay = async (ten, width = 390, height = 740) => {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, locale: 'vi-VN', serviceWorkers: 'block' });
        // Chỉ cho tải bộ Firebase từ gstatic; mọi thứ khác ở ngoài đều chặn để không đụng dữ liệu thật.
        await context.route(u => u.hostname !== '127.0.0.1' && u.hostname !== 'www.gstatic.com', route => route.abort());
        const page = await context.newPage(); page.on('pageerror', e => loi.push(`${ten}: ${e.message}`)); page.ten = ten;
        await page.goto(url); await page.waitForFunction(() => typeof Hoi !== 'undefined' && typeof VeDoan !== 'undefined' && window.Dem);
        await page.evaluate(() => Hoi.open('vedoan')); await page.locator('[data-b=ten]').fill(ten);
        return page;
    };
    const chup = async (page, ten) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, ten + '.png') }); } };
    const may = [await moMay('Bà Tư'), await moMay('Tí'), await moMay('Na', 360, 640)], [chu, ...khach] = may;
    await chu.locator('[data-b=mo]').click();
    const ma = (await chu.locator('.gop-ma b').textContent()).trim();
    for (const k of khach) { await k.locator('[data-b=ma]').fill(ma); await k.locator('[data-b=vao] button').click(); await k.locator('.gop-ma b').waitFor(); }
    await chu.waitForFunction(() => document.querySelectorAll('.gop-ghe li.co').length === 3);
    // Chỉ chủ bàn thấy chỗ chọn giờ, mặc định 2 phút.
    assert.equal(await chu.locator('.ve-nhip').isVisible(), true); for (const k of khach) assert.equal(await k.locator('.ve-nhip').isVisible(), false);
    assert.equal(await chu.locator('[data-nhip=vua]').getAttribute('aria-pressed'), 'true');
    await chu.setViewportSize({ width: 320, height: 640 });
    const che = await chu.locator('[data-che]').evaluateAll(ds => ds.map(d => { const r = d.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
    assert.ok(che[0][0] === che[1][0] && Math.abs(che[0][1] - che[1][1]) <= 1 && che[0][2] === che[1][2], 'hai nút kiểu chơi bằng nhau ' + JSON.stringify(che));
    const nut = await chu.locator('[data-nhip]').evaluateAll(ds => ds.map(d => { const r = d.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height), d.scrollWidth <= d.clientWidth]; }));
    assert.ok(nut.every(n => n[0] === nut[0][0] && Math.abs(n[1] - nut[0][1]) <= 1 && n[2] === nut[0][2] && n[2] >= 44 && n[3]), 'ba nút giờ vẽ bằng nhau, thẳng hàng ở máy 320px ' + JSON.stringify(nut));
    await chu.locator('[data-nhip=tha]').click(); await chu.locator('.ve-nhip').scrollIntoViewIfNeeded(); await chup(chu, 'phong-cho-chu'); await chu.setViewportSize({ width: 390, height: 740 });
    await chu.locator('[data-b=batdau]').click();
    for (const m of may) await m.locator('.ve-san').waitFor();
    // Người tới lượt chọn từ, lượt dài đúng 210 giây.
    const nguoiVe = await Promise.any(may.map(m => m.locator('.ve-ba').waitFor({ timeout: 15000 }).then(() => m)));
    await chup(nguoiVe, 'chon-tu'); await nguoiVe.locator('.ve-ba [data-t="0"]').click();
    await nguoiVe.waitForFunction(() => VeDoan.van?.pha?.p === 've');
    const tong = await nguoiVe.evaluate(() => VeDoan.van.pha.tong); assert.equal(tong, 210);
    const tu = await nguoiVe.evaluate(() => VeDoan.van.tu), doan = may.filter(m => m !== nguoiVe);
    const o = await nguoiVe.locator('[data-v=ve]').boundingBox();
    await nguoiVe.mouse.move(o.x + o.width * .2, o.y + o.height * .3); await nguoiVe.mouse.down(); for (let i = 1; i <= 24; i++) await nguoiVe.mouse.move(o.x + o.width * (.2 + i * .025), o.y + o.height * (.3 + Math.sin(i / 4) * .2)); await nguoiVe.mouse.up();
    for (const d of doan) await d.waitForFunction(() => VeDoan.van?.pha?.p === 've' && VeDoan.van.g.tranh.net.length === 1);
    assert.ok(Number(await doan[0].locator('[data-v=gio] b').textContent()) > 180, 'đồng hồ phải còn rộng rãi');
    await chup(doan[1], 'dang-doan');
    // Đoán hết thì qua đáp án ngay, không bắt ai chờ hết giờ.
    const luc = Date.now();
    for (const d of doan) { await d.locator('[data-v=doan]').fill(tu); await d.locator('[data-v=form] button').click(); }
    for (const m of may) await m.waitForFunction(() => VeDoan.van?.pha?.p === 'lo', null, { timeout: 6000 });
    assert.ok(Date.now() - luc < 8000);
    assert.ok(await doan[0].evaluate(() => VeDoan.van.diem > 100 && VeDoan.van.diem <= 130), 'đoán sớm được gần tối đa 130 điểm');
    await chup(nguoiVe, 'dap-an');
    // Vẽ một mình cho Dê đoán: con mắt của Dê chạy ở luồng phụ, chấm xong có bảng ba thứ Dê thấy.
    const mot = await moMay('Út'); let tho = 0; mot.on('worker', () => tho++);
    await mot.evaluate(() => VeDoan.motMinh()); await mot.locator('.ve-the button').click();
    const g = await mot.locator('[data-v=ve]').boundingBox();
    await mot.mouse.move(g.x + g.width * .5, g.y + g.height * .2); await mot.mouse.down(); for (let i = 1; i <= 30; i++) await mot.mouse.move(g.x + g.width * (.5 + Math.sin(i / 30 * 6.3) * .3), g.y + g.height * (.5 - Math.cos(i / 30 * 6.3) * .3)); await mot.mouse.up();
    await mot.locator('[data-v=xong]').click(); await mot.locator('.ve-cham button').waitFor({ timeout: 20000 });
    assert.equal(tho, 1, 'nhận hình phải chạy ở luồng phụ'); assert.equal(await mot.locator('.ve-cham ol li').count(), 3); await chup(mot, 'de-cham');
    await mot.context().close();
    for (const m of may) await m.context().close();
    assert.deepEqual(loi, []);
    console.log('Ve doan ban: ok'); await browser.close(); server.close(); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
