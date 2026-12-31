// Run against Firebase Hosting Emulator only. One real model per isolated page.
// Use the pinned local WASM bytes instead of downloading the same CDN file 20 times.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
const url = 'http://127.0.0.1:5000/';
const wasm = path.join(__dirname, '../node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm');
const prompts = [
    ['chuc ong ba suc khoe', 'wish'], ['cau doi 7 chu tai loc', 'couplet'],
    ['mời đồng nghiệp trang trọng', 'invite'], ['thử thách cả nhà diễn tả', 'challenge'],
    ['Chúc mẹ ở xa', 'wish']
];

async function restricted(browser) {
    const page = await browser.newPage({ viewport: { width: 320, height: 568 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
        for (const name of ['localStorage', 'sessionStorage']) {
            Object.defineProperty(window, name, { get() { throw new DOMException('Blocked', 'SecurityError'); } });
        }
    });
    await page.goto(url);
    await page.context().setOffline(true);
    await page.click('#tab-do');
    await page.click('.fun-studio');
    await page.fill('#studio-idea', 'Chúc bố mẹ bình an');
    await page.click('#studio-generate');
    await page.click('#studio-save');
    assert.match(await page.textContent('#studio-notice'), /Không lưu được/);
    assert.equal(await page.evaluate(() => {
        tabState.setItem('demo', 'one');
        const old = tabState.getItem('demo');
        tabState.removeItem('demo');
        return old === 'one' && tabState.getItem('demo') === null;
    }), true);
    assert.deepEqual(errors, []);
    await page.close();
}

async function collectionFallback(browser, missing, site = url) {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
    const unexpected = [];
    page.on('pageerror', e => unexpected.push(e.message));
    page.context().on('request', r => {
        if (r.method() !== 'GET' || new URL(r.url()).origin !== new URL(site).origin) unexpected.push(r.method());
    });
    if (missing) await page.route('**/art/tet-collection.js*', route => route.abort());
    await page.goto(site);
    await page.context().setOffline(true);
    await page.click('#tab-do');
    await page.click('.fun-studio');
    await page.fill('#studio-idea', 'chuc ong ba suc khoe');
    await page.click('#studio-generate');
    const first = await page.textContent('#studio-text');
    assert.match(first, /ông bà/);
    assert.equal(await page.textContent('#studio-source'), missing ? 'Gợi ý trên máy' : 'Bộ sưu tập Tết');
    await page.click('#studio-generate');
    assert.equal(await page.textContent('#studio-source'), 'Gợi ý trên máy');
    assert.notEqual(await page.textContent('#studio-text'), first);
    assert.deepEqual(unexpected, []);
    await page.close();
}

async function checkEditor(page) {
    const original = await page.textContent('#studio-text');
    await page.click('#studio-edit');
    await page.fill('#studio-revision', '   ');
    assert.ok(await page.isDisabled('#studio-done'));
    await page.keyboard.press('Escape');
    assert.equal(await page.textContent('#studio-text'), original);
    const revised = 'Mẹ ơi, Tết này con về gói bánh cùng mẹ nhé!';
    await page.click('#studio-edit');
    await page.fill('#studio-revision', revised);
    await page.click('#studio-done');
    await page.click('#studio-save');
    await page.click('#studio-undo');
    assert.equal(await page.textContent('#studio-text'), original);
    await page.click('#studio-library');
    await page.click('#studio-saved li button:first-child');
    assert.equal(await page.textContent('#studio-text'), revised);
}

async function session(browser, portrait, i) {
    const width = [320, 375, 390, 820, 1366][i % 5];
    const page = await browser.newPage({
        viewport: { width, height: width < 400 ? 780 : 900 },
        reducedMotion: i % 2 ? 'no-preference' : 'reduce'
    });
    const issues = [];
    let models = 0, binaries = 0;
    page.on('pageerror', e => issues.push(e.message));
    page.context().on('request', req => {
        if (req.method() !== 'GET') issues.push(req.method() + ' ' + new URL(req.url()).hostname);
        if (req.url().includes('selfie_multiclass_256x256.tflite') || req.url().includes('face_landmarker.task')) models++;
    });
    // Ở máy nhà worker lấy thư viện trong node_modules, thư mục đó không nằm trong bản đóng gói nên đưa thẳng tệp thật.
    await page.context().route(url + 'node_modules/@mediapipe/tasks-vision/**', route =>
        route.fulfill({ path: path.join(__dirname, '..', new URL(route.request().url()).pathname), contentType: 'text/javascript' }));
    await page.context().route('https://cdn.jsdelivr.net/npm/@mediapipe/**', route => {
        binaries++;
        return route.fulfill({ path: wasm, headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/wasm' } });
    });
    await page.goto(url);
    await page.click('#tab-do');
    await page.click('.fun-studio');
    for (const [prompt, expected] of prompts) {
        await page.fill('#studio-idea', prompt);
        await page.click('#studio-generate');
        const selected = page.locator('[data-studio-kind][aria-pressed=true]');
        assert.equal(await selected.getAttribute('data-studio-kind'), expected, prompt);
        assert.ok((await page.textContent('#studio-text')).length > 10);
    }
    await checkEditor(page);
    const message = await page.textContent('#studio-text');
    assert.equal(await page.evaluate(() => document.querySelector('#studio-dialog').scrollWidth >
        document.querySelector('#studio-dialog').clientWidth + 1), false);
    await page.click('#studio-photo');
    assert.equal(await page.inputValue('#photo-note'), message);
    assert.equal(await page.locator('#photo-layers button').count(), 4);
    for (let j = 0; j < (i === 0 ? 3 : 1); j++) {
        await page.setInputFiles('#photo-input', { name: 'portrait.png', mimeType: 'image/png', buffer: portrait });
        await page.waitForFunction(n => [...document.querySelectorAll('#photo-layers button')].filter(b => b.dataset.mat !== 'de').length === n &&
            !document.querySelector('#photo-download').disabled, j + 1, { timeout: 60000 });
    }
    await page.click('[data-photo-tab=canh]');
    await page.locator('#photo-scenes button').nth(i % 7).click();
    await page.click('[data-photo-tab=do]');
    await page.click('[data-photo-group=' + ['nu', 'nam', 'be'][i % 3] + ']');
    await page.locator('#photo-outfits button').nth(1).click();
    assert.equal(await page.locator('#photo-outfits button').nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await page.evaluate(() => document.querySelector('#photo-dialog').scrollWidth >
        document.querySelector('#photo-dialog').clientWidth + 1), false);
    const download = page.waitForEvent('download');
    await page.click('#photo-download');
    const stream = await (await download).createReadStream();
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const png = Buffer.concat(chunks);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
    assert.equal(await page.evaluate(() => !!window.firebase), false);
    assert.deepEqual(issues, []);
    assert.deepEqual([models, binaries], [2, 1]);
    await page.close();
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    try {
        if (process.argv.includes('--released')) {
            for (const missing of [false, true]) {
                await collectionFallback(browser, missing, 'https://lixi-may-man.web.app/');
            }
            console.log('OK: live release still works offline with exhausted or unavailable collection.');
            return;
        }
        await restricted(browser);
        await collectionFallback(browser, false);
        await collectionFallback(browser, true);
        const fixture = await browser.newPage();
        const response = await fixture.request.get('https://storage.googleapis.com/mediapipe-assets/business-person.png');
        assert.ok(response.ok());
        const portrait = await response.body();
        await fixture.close();
        for (let i = 0; i < 20; i++) await session(browser, portrait, i);
        console.log('OK: restricted storage, 20 sessions, 100 prompts, 22 cutouts, 20 PNGs, no POST or Firebase.');
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
