// Read-only check for a stale release or local interference. Never logs in,
// executes scripts from the page, sends user data or disables TLS checks.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const url = 'https://lixi-may-man.web.app/';
// So với bản đóng gói, vì tools/kho-anh.cjs viết lại đường dẫn hình lúc đưa lên.
const local = name => readFileSync(path.join(__dirname, '../.firebase/spark-public', name));
const csp = JSON.parse(readFileSync(path.join(__dirname, '../firebase.json'))).hosting.headers
    .flatMap(set => set.headers).find(header => header.key === 'Content-Security-Policy').value;
const expected = local('index.html');

async function verify(response, source) {
    const body = await response.body();
    const issuer = (await response.securityDetails())?.issuer;
    const result = {
        status: response.status(),
        sameURL: response.url() === url,
        matchesHTML: body.equals(expected),
        matchesCSP: response.headers()['content-security-policy'] === csp
    };
    console.log(source, { ...result, issuer });
    return result.status === 200 && result.sameURL && result.matchesHTML && result.matchesCSP;
}

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    try {
        const page = await browser.newPage({ javaScriptEnabled: false, serviceWorkers: 'block' });
        await page.route('**/*', route => {
            const req = route.request();
            return req.isNavigationRequest() && req.url() === url ? route.continue() : route.abort();
        });
        const direct = await verify(await page.request.get(url, { maxRedirects: 0 }), 'HTTPS');
        const browserOK = await verify(await page.goto(url, { waitUntil: 'commit' }), 'Browser');
        assert.ok(direct && browserOK, 'Check the deployed version, browser, network filtering and security headers before sign-in.');
        const scripts = [...expected.toString().matchAll(/<script[^>]*src="([^"]+)"/g)].map(match => match[1]);
        for (const file of ['art/tet-collection.js', 'ai.js', 'studio.js']) {
            const src = scripts.find(s => s.split('?')[0] === file);
            assert.ok(src, 'Missing asset ' + file);
            const response = await page.request.get(new URL(src, url).href, { maxRedirects: 0 });
            assert.equal(response.status(), 200);
            assert.ok((await response.body()).equals(local(file)), 'Deployment mismatch ' + file);
        }
        console.log('OK: public collection, local model and editor match the release.');
    } finally {
        await browser.close();
    }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
