// Xưởng chữ: một ô trong ngăn Đồ Tết, đổi qua lại bốn món, lối cũ vẫn mở đúng chỗ, nút lùi đi đúng một lớp. Chạy: npm run test:lui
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
    for (const [width, height] of [[320, 568], [390, 844], [1366, 768]]) {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, locale: 'vi-VN', serviceWorkers: 'block', reducedMotion: 'reduce' });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message));
        const vao = async duoi => { await page.goto(url + duoi); await page.waitForFunction(() => typeof App !== 'undefined' && window.Dem); };
        const yen = () => page.waitForTimeout(250);
        // Đang mở hộp nào, thanh đổi nào hiện và đang đứng ở món nào
        const o = () => page.evaluate(() => {
            const thanh = [...document.querySelectorAll('.xuong-doi')].filter(t => t.offsetParent || t.closest('dialog[open]') && !t.hidden);
            return {
                hop: [...document.querySelectorAll('dialog[open]')].map(d => d.id), man: document.querySelector('.screen.active')?.id,
                thanh: thanh.filter(t => !t.hidden).map(t => t.querySelector('[aria-current]')?.dataset.xuong)
            };
        });
        const doi = async mon => { const trong = (await page.locator('dialog[open]').count()) ? 'dialog[open] ' : '#hoi-stage '; await page.locator(`${trong}> .xuong-doi [data-xuong=${mon}]`).click(); await yen(); };
        const lui = async () => { await page.goBack(); await yen(); };
        const chup = async ten => { if (shots) await page.screenshot({ path: path.join(shots, `${ten}-${width}.png`) }); };

        await vao('');
        await page.locator('#tab-do').click(); await yen();
        assert.equal(await page.locator('#ngan-do .sap-rong').count(), 1, 'chỉ một ô Xưởng chữ');
        assert.equal(await page.locator('#ngan-do .sap').count(), 5);
        await page.locator('#ngan-do .sap-rong').click(); await yen();
        assert.deepEqual(await o(), { hop: ['studio-dialog'], man: 'screen-home', thanh: ['loi'] });
        // Bốn nút nằm gọn trong khung, đủ to để bấm
        for (const nut of await page.locator('.xuong-doi:visible button').all()) {
            const b = await nut.boundingBox(); assert.ok(b.x >= 0 && b.x + b.width <= width && b.height >= 44, `nút đổi món ở ${width}: ${JSON.stringify(b)}`);
            assert.ok(await nut.evaluate(n => n.scrollWidth <= n.clientWidth), 'chữ trên nút bị cắt');
        }
        await doi('thiep'); assert.deepEqual(await o(), { hop: ['festival-dialog'], man: 'screen-home', thanh: ['thiep'] });
        await doi('ve'); assert.deepEqual(await o(), { hop: ['dl-hop'], man: 'screen-home', thanh: ['ve'] });
        assert.equal(await page.locator('.dl-tab').isVisible(), false, 'không chồng hai hàng nút');
        await page.locator('#dl-p-ve .dl-ten-ban input').fill('Tí Còi'); await page.locator('#dl-p-ve form .btn-red').click(); await page.locator('#dl-p-ve .dl-bai p').first().waitFor();
        await doi('loi'); assert.deepEqual(await o(), { hop: ['studio-dialog'], man: 'screen-home', thanh: ['loi'] });
        assert.equal(await page.locator('.xuong-doi:visible [data-xuong=loi]').evaluate(n => n === document.activeElement), true, 'bàn phím đứng ở nút vừa chọn');
        // Đổi món bao nhiêu lần thì lùi một cái vẫn chỉ đóng hộp, ở lại ngăn Đồ Tết
        await lui(); assert.deepEqual(await o(), { hop: [], man: 'screen-home', thanh: [] });
        assert.equal(await page.locator('#tab-do').getAttribute('aria-selected'), 'true');

        await page.locator('#ngan-do .sap-rong').click(); await yen(); await doi('xinchu');
        assert.deepEqual(await o(), { hop: [], man: 'screen-hoi', thanh: ['xinchu'] });
        assert.equal(await page.locator('#hoi-back').textContent(), 'Đồ Tết'); assert.match(page.url(), /\?hoi=xinchu$/); await chup('xin-chu');
        // Từ màn xin chữ ghé qua thiệp rồi về: màn chữ còn nguyên, không dựng lại
        await page.evaluate(() => { document.getElementById('xc-lien').dataset.cu = '1'; });
        await doi('thiep'); assert.deepEqual((await o()).hop, ['festival-dialog']);
        await doi('xinchu'); assert.deepEqual(await o(), { hop: [], man: 'screen-hoi', thanh: ['xinchu'] });
        assert.equal(await page.locator('#xc-lien').getAttribute('data-cu'), '1');
        await lui(); assert.deepEqual(await o(), { hop: [], man: 'screen-home', thanh: [] });

        // Link cũ tới xin chữ
        await vao('?hoi=xinchu'); await page.locator('#xc-lien').waitFor(); await yen();
        assert.deepEqual(await o(), { hop: [], man: 'screen-hoi', thanh: ['xinchu'] });
        await doi('ve'); assert.deepEqual(await o(), { hop: ['dl-hop'], man: 'screen-hoi', thanh: ['xinchu', 've'] }); // thanh của màn xin chữ nằm dưới hộp

        // Nút từ nơi khác: Dê Lộc giữ hàng nút của Dê, lời mời và thử thách không kèm thanh đổi
        await vao('');
        await page.evaluate(() => DeLoc.open('chat')); await yen();
        assert.deepEqual(await o(), { hop: ['tl-hop'], man: 'screen-home', thanh: [] }); // chuyện trò mở khung trợ lý
        await page.evaluate(() => { document.getElementById('tl-hop').close(); DeLoc.open('hohang'); }); await yen();
        assert.deepEqual(await o(), { hop: ['dl-hop'], man: 'screen-home', thanh: [] });
        await page.locator('[data-dl-tab=ve]').click(); assert.equal(await page.locator('.dl-tab').isVisible(), true); assert.deepEqual((await o()).thanh, []);
        await page.evaluate(() => { document.getElementById('dl-hop').close(); Studio.open('invite'); }); await yen();
        assert.deepEqual(await o(), { hop: ['studio-dialog'], man: 'screen-home', thanh: [] });
        await page.evaluate(() => { document.getElementById('studio-dialog').close(); Tet.open('challenge'); }); await yen();
        assert.deepEqual((await o()).thanh, []);
        await page.evaluate(() => Tet.open('card')); await yen(); assert.deepEqual((await o()).thanh, ['thiep']);
        await page.locator('#panel-card [data-studio=wish]').click(); await yen(); assert.deepEqual(await o(), { hop: ['studio-dialog'], man: 'screen-home', thanh: ['loi'] });
        await page.locator('#studio-apply').click(); await yen(); assert.deepEqual(await o(), { hop: ['festival-dialog'], man: 'screen-home', thanh: ['thiep'] });

        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'tràn ngang');
        assert.deepEqual(errors, [], `lỗi trang ở ${width}`);
        await context.close();
    }
    await browser.close(); server.close();
    console.log('xuong-chu: đạt');
})().catch(error => { console.error(error); process.exit(1); });
