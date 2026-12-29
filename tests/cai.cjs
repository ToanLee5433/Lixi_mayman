// Cài lên máy và mở khi mất mạng, chạy trên đúng bộ tệp sẽ đưa lên Hosting.
// Chạy: node tools/prepare-hosting.cjs && node tests/cai.cjs [thư mục ảnh chụp]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const goc = path.resolve(__dirname, '..');
const dir = path.join(goc, '.firebase', 'spark-public');
const csp = JSON.parse(fs.readFileSync(path.join(goc, 'firebase.json'))).hosting.headers
    .flatMap(set => set.headers).find(h => h.key === 'Content-Security-Policy').value;
const loai = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
    const ten = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    fs.readFile(path.join(dir, ten === '/' ? 'index.html' : ten), (loi, data) => {
        if (loi) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': loai[path.extname(ten) || '.html'] || 'application/octet-stream', 'Content-Security-Policy': csp, 'Cache-Control': 'max-age=3600' });
        res.end(data);
    });
});
const nghe = port => new Promise(resolve => server.listen(port, '127.0.0.1', resolve));
const tat = () => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); });
const anh = process.argv[2];
const chup = (page, ten) => anh && page.screenshot({ path: path.join(anh, ten + '.png') });

// waitForFunction coi một Promise là "đúng" ngay, nên việc đợi kho bộ nhớ phải tự hỏi lại.
async function doi(page, hoi, thamSo) {
    for (let i = 0; i < 300; i++) {
        if (await page.evaluate(hoi, thamSo)) return;
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Đợi quá lâu: ' + hoi);
}

(async () => {
    await nghe(0);
    const port = server.address().port, url = `http://127.0.0.1:${port}/`;
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    try {
        const context = await browser.newContext({ ...devices['Pixel 7'] });
        const page = await context.newPage(), loi = [];
        page.on('pageerror', e => loi.push(e.message));
        page.on('console', m => { if (/Content Security Policy|ServiceWorker/i.test(m.text())) loi.push(m.text()); });
        await page.goto(url);
        await page.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
        await doi(page, async () => (await (await caches.open('lixi-1')).keys()).length > 40);

        // Trình duyệt mời cài: hiện dải mời, chạm Cài thì gọi đúng lời mời đó, chạm ✕ thì thôi hẳn.
        assert.equal(await page.locator('.cai-dai').count(), 0);
        await page.evaluate(() => {
            const moi = new Event('beforeinstallprompt', { cancelable: true });
            moi.prompt = async () => { window.daMoi = true; };
            moi.userChoice = Promise.resolve({ outcome: 'dismissed' });
            dispatchEvent(moi);
        });
        await chup(page, 'dai-moi');
        await page.locator('.cai-dai [data-cai]').click();
        assert.equal(await page.evaluate(() => window.daMoi), true);
        await page.locator('.cai-dong').click();
        assert.equal(await page.locator('.cai-dai').count(), 0);
        // Không còn lời mời của trình duyệt thì nút ở chân trang chỉ cách làm.
        await page.locator('.chan-cho [data-cai]').click();
        await page.locator('dialog.cai-hop[open]').waitFor();
        await page.getByRole('button', { name: 'Đã hiểu' }).click();

        // Tắt máy chủ: tải lại vẫn mở được trang, đủ kiểu, đủ hình, kể cả khi có ?room= trên địa chỉ.
        await tat();
        for (const dia of [url, url + '?room=1234567']) {
            await page.goto(dia);
            await page.waitForFunction(() => typeof App !== 'undefined' && document.querySelector('.wordmark img').naturalWidth > 0);
            assert.equal(await page.evaluate(() => [...document.styleSheets].filter(s => !s.cssRules.length).length), 0);
        }
        await page.goto(url);
        await page.locator('#tab-do').click();
        await page.locator('.fun-fortune').click();
        await page.locator('#panel-fortune').waitFor();
        await chup(page, 'mat-mang');
        // Hình chưa từng mở thì để trống, không hiện ảnh hỏng.
        await page.waitForFunction(() => document.querySelector('#panel-fortune img').complete && document.querySelector('#panel-fortune img').naturalWidth > 0);
        assert.deepEqual(loi, []);
        await context.close();
        await nghe(port);

        // Cài xong thì hình của cả những màn chưa mở cũng được giữ: mất mạng vẫn đủ hình thật.
        const may = await browser.newContext({ ...devices['Pixel 7'] });
        const trang = await may.newPage();
        await trang.goto(url);
        await trang.waitForFunction(() => navigator.serviceWorker.controller);
        await trang.evaluate(() => dispatchEvent(new Event('appinstalled')));
        assert.equal(await trang.locator('.chan-cho [data-cai]').isVisible(), false);
        const hinh = JSON.parse(fs.readFileSync(path.join(dir, 'art/giu.json')));
        await doi(trang, async list => {
            const kho = await caches.open('lixi-1');
            return (await Promise.all(list.map(ten => kho.match(new URL(ten, location.href).href)))).every(Boolean);
        }, hinh);
        await tat();
        await trang.goto(url);
        await trang.locator('#tab-do').click();
        await trang.locator('.fun-fortune').click();
        await trang.waitForFunction(() => document.querySelector('#panel-fortune img').naturalWidth > 1);
        await chup(trang, 'da-cai-mat-mang');
        await may.close();
        await nghe(port);

        // iPhone và trình duyệt trong Zalo không tự mời được: dải mời mở bảng hướng dẫn riêng.
        for (const [ten, tuyChon, chu] of [
            ['iphone', devices['iPhone 13'], 'Thêm vào Màn hình chính'],
            ['zalo', { ...devices['Pixel 7'], userAgent: devices['Pixel 7'].userAgent + ' Zalo android/1' }, 'Mở bằng trình duyệt'],
            ['hep', { ...devices['iPhone 13'], viewport: { width: 320, height: 568 } }, 'Chia sẻ']
        ]) {
            const c = await browser.newContext({ ...tuyChon, serviceWorkers: 'block' });
            const p = await c.newPage();
            await p.goto(url);
            await p.locator('.cai-dai').waitFor();
            assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Tràn ngang: ' + ten);
            await p.locator('.cai-dai').scrollIntoViewIfNeeded();
            await chup(p, ten + '-dai');
            await p.locator('.cai-dai [data-cai]').click();
            assert.ok((await p.locator('dialog.cai-hop[open]').innerText()).includes(chu), ten);
            await chup(p, ten + '-huong-dan');
            await c.close();
        }
        console.log('OK: cài lên máy và mở khi mất mạng.');
    } finally {
        await browser.close();
        if (server.listening) await tat();
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
