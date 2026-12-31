// Thi vẽ bầu chọn: bốn máy (320px, điện thoại, máy tính) thi trọn ba vòng trên bộ giả lập, có người thoát rồi vào lại.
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
    const nut = await chu.locator('[data-che]').evaluateAll(ds => ds.map(d => { const r = d.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
    assert.ok(nut.length === 4 && nut.every((n, i) => n[0] === nut[i - i % 2][0] && Math.abs(n[1] - nut[0][1]) <= 1 && n[2] === nut[0][2]), 'bốn nút kiểu chơi bằng nhau ở máy 320px ' + JSON.stringify(nut));
    await chu.locator('[data-che=thi]').click(); await chu.locator('[data-nhip=nhanh]').click(); await chu.locator('.ve-nhip').scrollIntoViewIfNeeded(); await chup(chu, 'thi-phong-cho');
    await chu.locator('[data-b=batdau]').click();
    const buoc = async (n, ds = may) => { for (const m of ds) await m.waitForFunction(x => VeDoan.van?.buoc === x, n, { timeout: 45000 }); };
    const veMot = async (m, k) => {
        await m.locator('[data-v=xong]').waitFor(); const o = await m.locator('[data-v=ve]').boundingBox();
        assert.ok(o.width > 200, m.ten + ' tờ giấy đủ to: ' + o.width);
        await m.mouse.move(o.x + o.width * .15, o.y + o.height * .5); await m.mouse.down(); for (let i = 1; i <= 30; i++) await m.mouse.move(o.x + o.width * (.15 + i * .023), o.y + o.height * (.5 + Math.sin(i / (2 + k)) * .3)); await m.mouse.up();
        await m.locator('[data-v=xong]').click();
    };
    const vuaMan = async (m, ten) => {
        const loi = await m.evaluate(() => [...document.querySelectorAll('.ve-san button')].filter(x => x.offsetParent && !x.closest('.ts-so,.ve-the')).filter(x => { const r = x.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.height < 36; }).map(x => x.textContent || x.getAttribute('aria-label')));
        assert.deepEqual(loi, [], `${ten}: nút tràn màn hay quá thấp trên máy ${m.ten}`);
        assert.ok(await m.evaluate(() => [...document.querySelectorAll('.ve-san .ts-so')].every(u => u.scrollWidth <= u.clientWidth + 1)), `${ten}: phòng tranh tràn ngang máy ${m.ten}`);
    };
    // Chọn một tranh không phải của mình rồi bầu.
    const bau = async (m, thu = 0) => { const o = m.locator('.thi-phong button:not(:disabled)'); await o.first().waitFor(); await o.nth(thu % await o.count()).click(); await m.locator('[data-v=bau]:not(:disabled)').click(); };
    // Vòng 1: cùng một đề, ai cũng vẽ; nộp đủ là treo tranh liền.
    await buoc(0); await chu.locator('.ts-cau').waitFor(); const de = await chu.locator('.ts-cau').textContent(); for (const m of may) await m.waitForFunction(x => document.querySelector('.ts-cau').textContent === x, de);
    await chup(chu, 'thi-ve-320'); await vuaMan(chu, 'vẽ');
    let luc = Date.now(); for (const [i, m] of may.entries()) await veMot(m, i);
    await buoc(1); assert.ok(Date.now() - luc < 20000);
    for (const m of may) await m.waitForFunction(() => document.querySelectorAll('.thi-phong button').length === 4);
    assert.equal(await chu.locator('.thi-phong button.minh').count(), 1); assert.ok(await chu.locator('.thi-phong button.minh').isDisabled(), 'không tự bầu mình');
    assert.ok(!(await chu.locator('.ts-so').textContent()).includes('Tí'), 'lúc bầu không lộ tên người vẽ');
    await chu.waitForTimeout(500); await chup(chu, 'thi-bau-320'); await vuaMan(chu, 'bầu'); await chup(ba, 'thi-bau-may-tinh'); await vuaMan(ba, 'bầu');
    for (const m of may) await bau(m);
    await buoc(2); await ti.locator('.thi-de').waitFor(); await ti.waitForTimeout(600);
    assert.equal(await ti.locator('.thi-phong figure').count(), 4); assert.equal(await ti.locator('[data-v=tiep]').count(), 0, 'chỉ chủ bàn qua vòng');
    const phieu = await ti.locator('.thi-phong figcaption span').allTextContents(); assert.equal(phieu.reduce((a, t) => a + parseInt(t, 10), 0), 4);
    await ti.locator('[data-cx="0"]').click(); await chu.locator('.ts-bay').first().waitFor();
    await chup(ti, 'thi-kq'); await chup(chu, 'thi-kq-320'); await vuaMan(chu, 'kết quả'); await chup(ba, 'thi-kq-may-tinh');
    // Vòng 2: Na thoát lúc đang vẽ: cả bàn không phải đợi; Na vào lại thì bầu tiếp.
    await chu.locator('[data-v=tiep]').click(); await buoc(3);
    await na.locator('[data-v=thoat]').click(); await na.getByRole('button', { name: 'Thoát', exact: true }).last().click(); await na.locator('.gop-ma b').waitFor();
    luc = Date.now(); for (const [i, m] of [chu, ti, ba].entries()) await veMot(m, i + 1);
    await buoc(4, [chu, ti, ba]); assert.ok(Date.now() - luc < 20000, 'người thoát không làm cả bàn đứng');
    await na.getByRole('button', { name: 'Vào ván đang vẽ' }).click(); await buoc(4, [na]);
    for (const m of may) await bau(m, 1);
    await buoc(5); await chu.locator('[data-v=tiep]').click();
    // Vòng 3 rồi chung cuộc.
    await buoc(6); for (const [i, m] of may.entries()) await veMot(m, i + 2);
    await buoc(7); for (const m of may) await bau(m);
    await buoc(8); for (const m of may) await m.locator('.thi-bang li').nth(3).waitFor();
    await chu.waitForTimeout(600); await chup(chu, 'thi-het-320'); await vuaMan(chu, 'chung cuộc'); await chup(ti, 'thi-het'); await chup(ba, 'thi-het-may-tinh'); await vuaMan(ba, 'chung cuộc');
    const tai = ti.waitForEvent('download'); await ti.locator('[data-v=luu]').click(); const tep = await tai; if (shots) await tep.saveAs(path.join(shots, 'thi-phong-tranh.png'));
    for (const m of [ti, na, ba]) await m.getByRole('button', { name: 'Sẵn sàng ván nữa' }).click();
    await chu.getByText('Sẵn sàng 3/3').waitFor();
    await chu.getByRole('button', { name: 'Ván nữa' }).click();
    for (const m of may) await m.waitForFunction(() => VeDoan.van?.r === 2 && VeDoan.van.buoc === 0, null, { timeout: 20000 });
    const so = await chu.evaluate(async ma => Object.keys((await db.ref('choiBan/' + ma + '/chuyen').get()).val() || {}), ma); assert.deepEqual(so, ['2'], 'sổ ván trước được dọn');
    for (const m of may) await m.context().close();
    assert.deepEqual(loi, []);
    console.log('Thi ve ban: ok'); await browser.close(); server.close(); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
