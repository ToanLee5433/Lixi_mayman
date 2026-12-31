// Dê giả: bốn máy (320px, điện thoại, máy tính) chơi hai ván trên bộ giả lập: một ván Dê giả bị bắt, một ván thoát.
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
    await chu.locator('[data-che=gia]').click(); assert.ok(!(await chu.locator('[data-gio]').isVisible()), 'Dê giả không có nhịp vẽ'); await chu.locator('.ve-nhip').scrollIntoViewIfNeeded(); await chup(chu, 'gia-phong-cho');
    await chu.locator('[data-b=batdau]').click();
    const buoc = async (n, ds = may) => { for (const m of ds) await m.waitForFunction(x => VeDoan.van?.buoc === x, n, { timeout: 60000 }).catch(async e => { throw new Error(m.ten + ' đợi bước ' + n + ', đang ở ' + await m.evaluate(() => JSON.stringify([VeDoan.van?.r, VeDoan.van?.buoc, VeDoan.van?.cho]))); }); };
    const vuaMan = async (m, ten) => {
        const loi = await m.evaluate(() => [...document.querySelectorAll('.ve-san button')].filter(x => x.offsetParent).filter(x => { const r = x.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.height < 36; }).map(x => x.textContent || x.getAttribute('aria-label')));
        assert.deepEqual(loi, [], `${ten}: nút tràn màn hay quá thấp trên máy ${m.ten}`);
    };
    const thuTu = async () => { const cho = await Promise.all(may.map(m => m.evaluate(() => VeDoan.van.cho))); return cho.map((_, i) => may[cho.indexOf(i)]); };
    const motNet = async (m, k) => {
        await m.locator('[data-v=chot]').waitFor(); const o = await m.locator('[data-v=ve]').boundingBox(); assert.ok(o.width > 150, m.ten + ' tờ giấy đủ to: ' + o.width);
        await m.mouse.move(o.x + o.width * .15, o.y + o.height * (.15 + k * .09)); await m.mouse.down(); for (let i = 1; i <= 16; i++) await m.mouse.move(o.x + o.width * (.15 + i * .04), o.y + o.height * (.15 + k * .09 + Math.sin(i / 3) * .06)); await m.mouse.up();
    };
    const vai = () => Promise.all(may.map(async m => { await m.locator('[data-v=vai]').dispatchEvent('pointerdown'); const t = await m.locator('[data-v=vai] b').textContent(); await m.locator('[data-v=vai]').dispatchEvent('pointerup'); return t; }));
    const haiVong = async (ds, anh) => {
        for (let k = 0; k < 8; k++) {
            await buoc(k); const m = ds[k % 4]; await motNet(m, k);
            if (k === 0) { // vẽ lại được; mỗi lượt chỉ một nét
                assert.equal(await m.evaluate(() => VeDoan.van.tranh.net.length), 1); await motNet(m, 3); assert.equal(await m.evaluate(() => VeDoan.van.tranh.net.length), 1, 'chỉ một nét');
                await m.locator('[data-v=lai]').click(); assert.equal(await m.evaluate(() => VeDoan.van.tranh.net.length), 0); await motNet(m, 0);
                for (const x of ds.slice(1)) assert.equal(await x.locator('[data-v=chot]').count(), 0, 'chưa tới lượt thì không chốt được');
                if (anh) { await chup(m, 'gia-ve'); await vuaMan(m, 'vẽ'); }
            }
            await m.locator('[data-v=chot]').click();
        }
        await buoc(8); for (const m of may) await m.waitForFunction(() => VeDoan.van.tranh.net.length === 8);
    };
    await buoc(0); let ds = await thuTu();
    assert.ok((await chu.locator('[data-v=vai] b').textContent()).includes('Giữ để xem'), 'không lộ vai khi chưa giữ');
    let t = await vai(); assert.equal(t.filter(x => x.startsWith('Bạn là Dê giả')).length, 1, 'đúng một Dê giả ' + t); assert.equal(new Set(t.filter(x => x.startsWith('Từ: '))).size, 1);
    const gia = may[t.findIndex(x => x.startsWith('Bạn là Dê giả'))], tu = t.find(x => x.startsWith('Từ: ')).slice(4);
    assert.ok(!(await gia.content()).includes('Từ: ' + tu), 'máy Dê giả không hiện từ');
    await haiVong(ds, true);
    // Bầu: ba người bầu trúng Dê giả.
    const choGia = await gia.evaluate(() => VeDoan.van.cho);
    for (const m of may) await m.locator('.gia-bau').waitFor(); await chup(chu, 'gia-bau-320'); await vuaMan(chu, 'bầu'); await chup(ba, 'gia-bau-may-tinh');
    for (const m of may) { await m.locator(m === gia ? '.gia-bau [data-p]:not(:disabled)' : `.gia-bau [data-p="${choGia}"]`).first().click(); await m.locator('[data-v=bau]').click(); }
    await buoc(9); await gia.locator('.gia-doan').waitFor(); await chup(gia, 'gia-doan'); await vuaMan(gia, 'đoán từ');
    for (const m of may.filter(m => m !== gia)) assert.equal(await m.locator('.gia-doan').count(), 0);
    const sai = gia.locator('.gia-doan button').filter({ hasNotText: tu }).first(); await sai.click();
    await buoc(10); for (const m of may) await m.locator('.thi-de').waitFor();
    for (const m of may) assert.equal(await m.locator('.ve-de b').textContent(), 'Cả bàn thắng!');
    await chu.waitForTimeout(600); await chup(chu, 'gia-kq-320'); await vuaMan(chu, 'kết quả'); await chup(ti, 'gia-kq'); await chup(ba, 'gia-kq-may-tinh'); await vuaMan(ba, 'kết quả');
    const tai = ti.waitForEvent('download'); await ti.locator('[data-v=luu]').click(); const tep = await tai; if (shots) await tep.saveAs(path.join(shots, 'gia-anh.png'));
    for (const m of [ti, na, ba]) await m.getByRole('button', { name: 'Sẵn sàng ván nữa' }).click();
    await chu.getByText('Sẵn sàng 3/3').waitFor(); await chu.getByRole('button', { name: 'Ván nữa' }).click();
    // Ván hai: Na thoát đúng lượt của mình, cả bàn không đứng; không ai bầu trúng thì Dê giả thắng.
    for (const m of may) await m.waitForFunction(() => VeDoan.van?.r === 2 && VeDoan.van.buoc === 0, null, { timeout: 20000 });
    ds = await thuTu(); const roi = ds[1]; let luc = 0;
    for (let k = 0; k < 8; k++) {
        await buoc(k, may.filter(m => m !== roi || k === 0));
        if (k === 1) { luc = Date.now(); await roi.locator('[data-v=thoat]').click(); await roi.getByRole('button', { name: 'Thoát', exact: true }).last().click(); continue; }
        if (k % 4 === 1) continue;
        if (k === 2) assert.ok(Date.now() - luc < 20000, 'người thoát không làm cả bàn đứng lâu: ' + (Date.now() - luc));
        const m = ds[k % 4]; await motNet(m, k); await m.locator('[data-v=chot]').click();
    }
    const con = may.filter(m => m !== roi); await buoc(8, con);
    for (const m of con) await m.locator('[data-v=bau], .gia-bau').first().waitFor();
    await buoc(9, con); // không bị bắt thì bước này đã là kết quả
    for (const m of con) await m.locator('.thi-de').waitFor();
    assert.equal(await con[0].locator('.ve-de b').textContent(), 'Dê giả thắng!', 'không ai bầu thì Dê giả thoát');
    for (const m of may) await m.context().close();
    assert.deepEqual(loi, []);
    console.log('De gia ban: ok'); await browser.close(); server.close(); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
