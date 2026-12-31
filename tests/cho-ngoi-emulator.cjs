// Realtime Database chỉ có 100 chỗ nối: thẻ mời và tìm bàn theo mã không chiếm chỗ, hết chỗ thì tự thử lại rồi báo dễ hiểu.
// Chạy trên máy chủ thử (auth, database). Máy chủ thử không có giới hạn 100 nên hết chỗ được giả bằng cách chặn đường nối.
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const PORTS = { 9099: 9099, 9000: 9000, 8080: 8080 }; // cổng máy chủ thử
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const file = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(1) || 'index.html', full = path.join(root, file);
  if (!fs.existsSync(full) || !types[path.extname(file)]) { res.writeHead(404); return res.end(); }
  let body = fs.readFileSync(full);
  if (file === 'firebase-client.js') body = Object.entries(PORTS).reduce((text, [from, to]) => text.replaceAll(from, to), body.toString());
  res.writeHead(200, { 'Content-Type': types[path.extname(file)] }); res.end(body);
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const errors = [];
  const open = async (to = '') => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'vi-VN', serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.sockets = 0; page.on('websocket', ws => { if (ws.url().includes(':' + PORTS[9000])) page.sockets++; });
    page.full = false;
    await page.routeWebSocket(new RegExp(':' + PORTS[9000] + '/'), ws => { if (page.full) ws.close(); else ws.connectToServer(); });
    await page.route(new RegExp(':' + PORTS[9000] + '/\\.lp'), route => page.full ? route.abort() : route.continue());
    await page.goto(url + to); await page.waitForFunction(() => typeof App !== 'undefined' && typeof RoomService !== 'undefined');
    return page;
  };
  const host = await open();
  const code = await host.evaluate(async () => { const t = await GopBan.create('Chủ Tí'); window.ban = t; return t.code; });
  const guest = await open('?hoi=gopqua&ban=' + code);
  await guest.locator('#screen-moi.active #moi-vao').waitFor();
  await guest.waitForFunction(() => /Chủ Tí/.test(document.getElementById('screen-moi').innerText), null, { timeout: 30000 });
  assert.equal(guest.sockets, 0, 'the invite card takes no slot');
  const third = await open();
  await third.evaluate(async c => { window.ban = await GopBan.join(c, 'Cô Ba'); }, code);
  await guest.waitForFunction(() => /Cô Ba/.test(document.getElementById('screen-moi').innerText), null, { timeout: 15000 });
  console.log('card shows people without a slot: ok');
  await guest.locator('#moi-ten').fill('Út'); await guest.locator('#moi-vao').click();
  await host.waitForFunction(() => Object.values(window.ban.data?.ghe || {}).some(s => s.n === 'Út'), null, { timeout: 20000 });
  assert.ok(guest.sockets > 0); console.log('join from the card: ok');

  const found = await open();
  await found.evaluate(async c => { await Moi.moTheo(c); }, code);
  assert.equal(found.sockets, 0, 'finding a table by its code takes no slot'); console.log('find by code: ok');

  const signIn = page => page.evaluate(async () => { await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously(); });
  const try1 = async (page, o) => page.evaluate(async o => {
    const seen = []; const old = App.showToast.bind(App); App.showToast = (t, k) => { seen.push(t); old(t, k); };
    const at = Date.now();
    try { const release = await RoomService.hold(o); release(); return { ok: true, ms: Date.now() - at, seen }; }
    catch (e) { return { ok: false, message: e.message, ms: Date.now() - at, seen }; }
  }, o);
  const late = await open(); await signIn(late); late.full = true;
  const gaveUp = await try1(late, { every: 2000, full: 9000, limit: 3000 });
  assert.equal(gaveUp.ok, false); assert.match(gaveUp.message, /kín chỗ/); assert.ok(gaveUp.seen.some(t => /đang đông/.test(t)));
  setTimeout(() => { late.full = false; }, 5000);
  const waited = await try1(late, { every: 2000, full: 30000, limit: 3000 });
  assert.equal(waited.ok, true);
  await late.evaluate(() => new Promise(r => setTimeout(r, 4000)));
  late.full = true;
  const left = late.evaluate(() => setTimeout(() => App.showScreen('screen-so-loc'), 1000));
  const gone = await try1(late, { every: 2000, full: 30000, limit: 3000 });
  assert.equal(gone.ok, false); assert.match(gone.message, /thôi chờ/); assert.ok(gone.ms < 8000);
  assert.deepEqual(errors, []); await browser.close(); server.close(); console.log('cho-ngoi: ok'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
