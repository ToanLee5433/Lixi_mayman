// Tam sao thất bản: bốn máy (320px, điện thoại, máy tính) chơi trọn một ván trên bộ giả lập, có người thoát rồi vào lại.
// Chạy như tests/vedoan-ban.cjs.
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
        await context.addInitScript(() => { delete Navigator.prototype.canShare; }); // Chrome trên Windows mở bảng chia sẻ của máy, ở đây chỉ thử đường tải ảnh về
        const page = await context.newPage(); page.on('pageerror', e => loi.push(`${ten}: ${e.message}`)); page.ten = ten;
        await page.goto(url); await page.waitForFunction(() => typeof Hoi !== 'undefined' && typeof VeDoan !== 'undefined' && window.Dem);
        await page.evaluate(() => Hoi.open('vedoan')); await page.locator('[data-b=ten]').fill(ten);
        return page;
    };
    const chup = async (page, ten) => { if (shots) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shots, ten + '.png') }); } };
    const may = [await moMay('Bà Tư', 320, 640), await moMay('Tí'), await moMay('Na', 390, 844), await moMay('Chú Ba', 1280, 800)], [chu, ti, na, ba] = may;
    await chu.locator('[data-b=mo]').click();
    const ma = (await chu.locator('.gop-ma b').textContent()).trim();
    for (const k of [ti, na, ba]) { await k.locator('[data-b=ma]').fill(ma); await k.locator('[data-b=vao] button').click(); await k.locator('.gop-ma b').waitFor(); }
    await chu.waitForFunction(() => document.querySelectorAll('.gop-ghe li.co').length === 4);
    await chu.locator('[data-che=ts]').click(); await chu.locator('[data-nhip=nhanh]').click(); await chu.locator('.ve-nhip').scrollIntoViewIfNeeded(); await chup(chu, 'ts-phong-cho');
    await chu.locator('[data-b=batdau]').click();
    const buoc = async (n, ds = may) => { for (const m of ds) await m.waitForFunction(x => VeDoan.van?.buoc === x, n, { timeout: 30000 }); };
    const veMot = async (m, k) => {
        await m.locator('[data-v=xong]').waitFor(); const o = await m.locator('[data-v=ve]').boundingBox();
        assert.ok(o.width > 200, m.ten + ' tờ giấy đủ to: ' + o.width);
        await m.mouse.move(o.x + o.width * .2, o.y + o.height * .5); await m.mouse.down(); for (let i = 1; i <= 30; i++) await m.mouse.move(o.x + o.width * (.2 + i * .02), o.y + o.height * (.5 + Math.sin(i / (3 + k)) * .25)); await m.mouse.up();
    };
    const vuaMan = async (m, ten) => {
        const loi = await m.evaluate(() => [...document.querySelectorAll('.ve-san button, .ve-san input')].filter(x => x.offsetParent).filter(x => { const r = x.getBoundingClientRect(), so = x.closest('.ts-so,.ve-the'); return !so && (r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.height < 40); }).map(x => (x.textContent || x.placeholder || x.ariaLabel || '') + ' ' + JSON.stringify(x.getBoundingClientRect())));
        assert.deepEqual(loi, [], `${ten}: nút tràn màn hay quá thấp trên máy ${m.ten}`);
    };
    // Tên người chơi không được tràn khỏi màn, kể cả máy 320px.
    await buoc(0); assert.ok(await chu.locator('.ts-hang').evaluate(u => u.scrollWidth <= u.clientWidth + 1), 'hàng tên vừa khít máy 320px');
    // Bước 1: ai cũng viết một câu, người thì tự gõ, người thì bấm câu gợi ý.
    await buoc(0); const cau = ['Bà Nội đếm tiền lì xì', 'Con dê ăn vụng bánh chưng', 'Ba treo câu đối bị ngược'];
    await ba.locator('[data-g="0"]').click(); assert.ok((await ba.locator('.ts-duoi input').inputValue()).length > 5);
    await chup(chu, 'ts-viet-320'); await vuaMan(chu, 'viết'); await chup(ba, 'ts-viet-may-tinh');
    for (const [i, m] of [chu, ti, na].entries()) { await m.locator('.ts-duoi input').fill(cau[i]); await m.locator('.ts-duoi form button').click(); }
    await ba.locator('.ts-duoi form button').click();
    // Bước 2: ai cũng vẽ. Xong hết thì qua bước liền, không đợi hết 75 giây.
    let luc = Date.now(); await buoc(1); assert.ok(Date.now() - luc < 6000, 'cả bàn gửi xong là qua bước');
    for (const [i, m] of may.entries()) await veMot(m, i);
    await chup(chu, 'ts-ve-320'); await vuaMan(chu, 'vẽ'); await chup(ba, 'ts-ve-may-tinh'); await vuaMan(ba, 'vẽ');
    for (const m of may) await m.locator('[data-v=xong]').click();
    // Bước 3: đoán tranh. Na thoát giữa chừng: cả bàn không phải đợi; Na vào lại thì chơi tiếp.
    await buoc(2); await ti.locator('.ts-duoi input').waitFor(); await chup(ti, 'ts-doan'); await vuaMan(chu, 'đoán'); await chup(chu, 'ts-doan-320');
    await na.locator('[data-v=thoat]').click(); await na.getByRole('button', { name: 'Thoát', exact: true }).last().click(); await na.locator('.gop-ma b').waitFor();
    luc = Date.now(); for (const m of [chu, ti, ba]) { await m.locator('.ts-duoi input').fill('đoán của ' + m.ten); await m.locator('.ts-duoi form button').click(); }
    await buoc(3, [chu, ti, ba]); assert.ok(Date.now() - luc < 15000, 'người thoát không làm cả bàn đứng');
    await na.getByRole('button', { name: 'Vào ván đang vẽ' }).click(); await buoc(3, [na]);
    for (const [i, m] of may.entries()) await veMot(m, i + 2);
    for (const m of may) await m.locator('[data-v=xong]').click();
    // Mở sổ: chủ bàn lật, mọi máy cùng thấy; thả tim; hết sổ thì lưu ảnh được.
    await buoc(4); await chu.locator('[data-v=lat]').waitFor(); for (const m of [ti, na, ba]) await m.locator('.ts-so li').first().waitFor();
    assert.equal(await ti.locator('[data-v=lat]').count(), 0, 'chỉ chủ bàn lật');
    await chu.locator('[data-v=lat]').click(); for (const m of may) await m.waitForFunction(() => document.querySelectorAll('.ts-so li:not(.ts-de)').length === 2);
    await ti.locator('[data-cx="1"]').click(); await chu.locator('.ts-bay').first().waitFor(); 
    await chu.locator('[data-v=lat]').click(); await chu.locator('[data-v=lat]:not(:disabled)').waitFor(); await chu.locator('[data-v=lat]').click();
    await ti.locator('.ts-so .ts-de').waitFor(); await ti.waitForTimeout(1700); await chup(ti, 'ts-so'); await chup(chu, 'ts-so-320'); await vuaMan(chu, 'mở sổ'); await chup(ba, 'ts-so-may-tinh'); await vuaMan(ba, 'mở sổ');
    for (let i = 0; i < 40 && await chu.locator('[data-v=lat]').count(); i++) { await chu.locator('[data-v=lat]:not(:disabled)').click(); await chu.waitForTimeout(250); }
    for (const m of may) await m.locator('.ts-cuon li').nth(3).waitFor();
    await chup(chu, 'ts-het-320'); await vuaMan(chu, 'hết ván'); await chup(ti, 'ts-het');
    const tai = ti.waitForEvent('download'); await ti.locator('[data-luu="0"]').click(); const tep = await tai; if (shots) await tep.saveAs(path.join(shots, 'ts-cuon-giay.png'));
    for (const m of [ti, na, ba]) await m.getByRole('button', { name: 'Sẵn sàng ván nữa' }).click();
    await chu.getByText('Sẵn sàng 3/3').waitFor();
    await chu.getByRole('button', { name: 'Ván nữa' }).click();
    for (const m of may) await m.waitForFunction(() => VeDoan.van?.r === 2 && VeDoan.van.buoc === 0, null, { timeout: 20000 });
    const so = await chu.evaluate(async ma => Object.keys((await db.ref('choiBan/' + ma + '/chuyen').get()).val() || {}), ma); assert.deepEqual(so, ['2'], 'sổ ván trước được dọn');
    for (const m of may) await m.context().close();
    assert.deepEqual(loi, []);
    console.log('Tam sao ban: ok'); await browser.close(); server.close(); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
