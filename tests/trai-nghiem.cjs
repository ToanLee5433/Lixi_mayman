// Khách mới vào bằng điện thoại: trang không nhảy khi đang tải, tìm được đúng lối, đăng nhập không vướng. Chạy: npm run test:lui
const assert = require('node:assert/strict'), fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..'), shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png' };
const server = http.createServer((request, response) => {
    const name = new URL(request.url, 'http://x').pathname, file = path.join(root, name === '/' ? 'index.html' : name);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { response.writeHead(404); return response.end(); }
    // Tệp kiểu tới chậm và lần lượt như mạng di động, để lộ ra kiểu của trang chủ nằm nhầm trong tệp tới sau.
    const cham = /\.css$/.test(name) && !/^\/(style|theme)\.css$/.test(name) ? 350 : 0;
    setTimeout(() => { response.writeHead(200, { 'content-type': types[file.split('.').pop()] || 'application/octet-stream' }); response.end(fs.readFileSync(file)); }, cham);
});
(async () => {
    await new Promise(done => server.listen(0, '127.0.0.1', done));
    const url = `http://127.0.0.1:${server.address().port}/`, browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-proxy-server'] });
    const open = async ({ width = 390, height = 844, ua, before } = {}) => {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 700, hasTouch: width < 700, locale: 'vi-VN', serviceWorkers: 'block', ...(ua && { userAgent: ua }) });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        if (before) await context.addInitScript(before);
        const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message)); page.errors = errors;
        await page.goto(url); await page.waitForFunction(() => typeof App !== 'undefined' && window.Dem);
        return page;
    };
    const shot = async (page, name) => { if (shots) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(shots, name + '.png') }); } };
    const signedIn = page => page.evaluate(() => { RoomService.connect = async () => { }; App.currentUser = { uid: 'u1', isAnonymous: false, displayName: 'Chú Ba' }; });

    // Trang chủ đứng yên khi đang tải, kể cả khi trình duyệt mời cài sau vài giây.
    for (const [width, height] of [[360, 640], [390, 844], [412, 823], [768, 1024]]) {
        const page = await open({ width, height, before: () => { window.nhay = []; new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.nhay.push([+e.value.toFixed(4), e.sources.map(s => s.node?.className || s.node?.nodeName).join(' ')]); }).observe({ type: 'layout-shift', buffered: true }); } });
        await page.waitForTimeout(1500);
        await page.evaluate(() => { const moi = new Event('beforeinstallprompt', { cancelable: true }); moi.prompt = async () => { }; moi.userChoice = Promise.resolve({}); dispatchEvent(moi); });
        await page.waitForTimeout(500);
        const nhay = await page.evaluate(() => window.nhay), tong = nhay.reduce((a, [v]) => a + v, 0);
        assert.ok(tong < .02, `Trang nhảy ở ${width}x${height}: ${tong.toFixed(3)} ${JSON.stringify(nhay)}`);
        await page.context().close();
    }
    { // Khách lần đầu: thứ gì cũng mới nên không dán nhãn. Khách quen vẫn thấy nhãn ở phần chưa mở.
        const page = await open(); assert.equal(await page.locator('.chua-mo, .co-moi').count(), 0); await shot(page, 'trang-chu');
        await page.reload(); await page.waitForTimeout(300); assert.equal(await page.locator('.chua-mo').count(), 0, 'mở lại vẫn không dán');
        await page.context().close();
        const quen = await open({ before: () => { if (!localStorage.getItem('lixi-theme')) localStorage.setItem('lixi-theme', 'classic'); } });
        assert.ok(await quen.locator('.chua-mo').count() > 3);
        const de = await quen.locator('#tab-do').evaluate(tab => { const r = document.createRange(); r.selectNodeContents(tab); const chu = r.getBoundingClientRect(), t = tab.getBoundingClientRect(), s = getComputedStyle(tab, '::after'); return t.top + parseFloat(s.top) + parseFloat(s.height) - (chu.top + chu.height * .22); });
        assert.ok(de <= 0, 'nhãn Mới đè lên chữ của ngăn: ' + de); await shot(quen, 'khach-quen'); await quen.context().close();
    }
    { // Ô Hẹn giờ dẫn tới đúng việc hẹn giờ, cả khi đã đăng nhập lẫn khi chưa.
        const page = await open(); await signedIn(page); await page.locator('[data-vao=hen]').click();
        await page.locator('#screen-host-create.active').waitFor(); assert.equal(await page.locator('#pn-hen').isVisible(), true); await shot(page, 'hen-buoc-1');
        await page.locator('.pn-muc').first().click(); await page.locator('.mode-card').first().click();
        assert.equal(await page.locator('#host-open-at').isVisible(), true); assert.ok(await page.locator('#host-open-at').inputValue()); await shot(page, 'hen-buoc-3');
        await page.evaluate(() => { App.showScreen('screen-home'); }); await page.locator('#btn-role-host').click();
        await page.locator('#screen-host-create.active').waitFor(); assert.equal(await page.locator('#pn-hen').isVisible(), false, 'Tạo phòng thường thì không nhắc hẹn giờ');
        assert.deepEqual(page.errors, []); await page.context().close();
        const khach = await open(); await khach.evaluate(() => { RoomService.connect = async () => { }; }); await khach.locator('[data-vao=hen]').click(); await khach.locator('#screen-auth.active').waitFor();
        assert.match(await khach.locator('#auth-message').textContent(), /giờ/); assert.equal(await khach.locator('#toast.show').count(), 0, 'lời nhắn nằm trong màn, không che nút lùi');
        await khach.evaluate(() => { App.currentUser = { uid: 'u1' }; App.showScreen(App._afterAuth); }); assert.equal(await khach.locator('#pn-hen').isVisible(), true, 'đăng nhập xong vẫn nhớ là đang hẹn giờ');
        await khach.context().close();
    }
    { // Màn đăng nhập: Google ở trên cùng, có lối cho người không muốn lập tài khoản, quên mật khẩu chỉ ở ngăn Đăng nhập.
        const page = await open({ width: 360, height: 640 }); await page.evaluate(() => { RoomService.connect = async () => { }; }); await page.locator('#btn-role-host').click(); await page.locator('#screen-auth.active').waitFor();
        const y = async s => (await page.locator(s).boundingBox()).y; assert.ok(await y('#btn-google') < await y('#auth-tabs')); assert.ok(await y('#btn-google') + 60 < 560, 'thấy nút Google mà không phải cuộn'); await shot(page, 'dang-nhap');
        await page.locator('#tab-btn-register').click(); assert.equal(await page.locator('#reset-password').isVisible(), false);
        await page.locator('#screen-auth [data-gui=bao]').click(); await page.locator('#screen-gui.active').waitFor(); await page.context().close();
        const zalo = await open({ ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36 Zalo android/1' });
        await zalo.evaluate(() => { RoomService.connect = async () => { }; window.firebase = { auth: { GoogleAuthProvider: class { } } }; window.auth = { signInWithPopup: async () => { window.daGoi = true; } }; });
        await zalo.locator('#btn-role-host').click(); await zalo.locator('#screen-auth.active').waitFor(); await zalo.locator('#btn-google').click();
        await zalo.locator('dialog.cai-hop[open]').waitFor(); assert.match(await zalo.locator('dialog.cai-hop').innerText(), /Mở bằng trình duyệt/); assert.equal(await zalo.evaluate(() => window.daGoi), undefined); await shot(zalo, 'zalo-google');
        await zalo.context().close();
    }
    { // Phòng: ô vòng quay đọc được, mở link thì không hỏi lại mã, trang không cho chép thì vẫn có mã QR.
        const page = await open();
        assert.deepEqual(await page.evaluate(() => [['Chúc may mắn', 0], ['Trà sữa', 0], ['Một lá thư tay đầu năm', 0], ['Thêm 1 lượt', -1], ['50.000đ', 50000]].map(([name, value], i) => Wheel.label({ name, value }, i))), ['May mắn', 'Trà sữa', 'Quà 3', '+1 lượt', '50K']);
        await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: undefined }); Object.defineProperty(navigator, 'clipboard', { value: undefined }); App.loadQR = async () => { }; App.currentRoom = { code: '1234567', name: 'Nhà mình' }; return App.shareRoom(); });
        assert.match(await page.locator('#qr-modal.active').innerText(), /room=1234567/); await page.context().close();
    }
    // Mở link mời là thấy ngay thẻ mời: đúng chỗ được mời, ô tên và nút vào nằm trọn trên thanh dưới, không phải cuộn.
    for (const [width, height] of [[320, 568], [360, 640], [390, 844], [1366, 768]]) {
        for (const [link, moi] of [['?room=7654321', /Phòng lì xì[\s\S]*7654321/i], ['?hoi=tienlen&ban=ABCDEF', /Tiến lên[\s\S]*ABCDEF/i], ['?hoi=duxuan&ban=GHJKLM', /Du xuân[\s\S]*GHJKLM/i]]) {
            const page = await open({ width, height }); await page.goto(url + link); await page.locator('#screen-moi.active #moi-vao').waitFor();
            assert.match(await page.locator('#screen-moi').innerText(), moi);
            assert.equal(await page.locator('#screen-home').isVisible(), false);
            const day = await page.evaluate(() => { const nav = document.querySelector('.site-header nav').getBoundingClientRect(); return nav.top > innerHeight / 2 ? nav.top : innerHeight; });
            for (const css of ['#moi-ten', '#moi-vao']) { const o = await page.locator(css).boundingBox(); assert.ok(o.y > 0 && o.y + o.height <= day, `${css} bị khuất ở ${width}x${height} với ${link}`); }
            await shot(page, `moi-${width}-${link.slice(1, 8).replace(/\W/g, '')}`);
            await page.reload(); await page.locator('#screen-moi.active #moi-vao').waitFor(); // lỡ tải lại không mất lời mời
            assert.deepEqual(page.errors, []); await page.context().close();
        }
    }
    for (const [width, height] of [[320, 568], [360, 640]]) { // Màn Vào phòng trên máy thấp: nút vào nằm trọn trên thanh dưới.
        const page = await open({ width, height }); await page.locator('#btn-role-player').click(); await page.locator('#screen-player-join.active').waitFor(); await page.waitForTimeout(600);
        const [day, nut] = await page.evaluate(() => [document.querySelector('.site-header nav').getBoundingClientRect().top, document.getElementById('btn-join-room').getBoundingClientRect().bottom]);
        assert.ok(nut <= day, `nút Vào phòng bị khuất ở ${width}x${height}: ${nut} > ${day}`); await shot(page, 'vao-' + width); await page.context().close();
        const quay = await open({ width, height }); await quay.evaluate(() => document.querySelector('[data-demo=wheel]').click()); await quay.locator('#screen-game-wheel.active #spinBtn').waitFor(); await quay.waitForTimeout(900);
        const o = await quay.locator('#spinBtn').boundingBox(); assert.ok(o.y + o.height <= height, `nút Quay ngay bị khuất ở ${width}x${height}: ${o.y + o.height}`); await quay.context().close();
    }
    { // Ô "Vào phòng" nhận cả link mời được dán vào; bấm Trang chủ trên thẻ thì địa chỉ sạch lại.
        const page = await open(); await page.locator('#btn-role-player').click(); await page.locator('#screen-player-join.active').waitFor();
        await page.locator('#player-room-code').fill('Vào chơi nè https://lixi-may-man.web.app/?hoi=vedoan&ban=NPQRST');
        await page.locator('#screen-moi.active').waitFor(); assert.match(await page.locator('#screen-moi').innerText(), /Vẽ đoán[\s\S]*NPQRST/i);
        await page.locator('#moi-ve').click(); await page.locator('#screen-home.active').waitFor(); assert.equal(await page.evaluate(() => location.search), '');
        await page.locator('#btn-role-player').click(); await page.locator('#player-room-code').fill('123 4567'); assert.equal(await page.locator('#player-room-code').inputValue(), '1234567');
        assert.deepEqual(page.errors, []); await page.context().close();
    }
    { // Chỉ xem thử bao thì chưa nhớ tên (máy dùng chung khỏi điền nhầm người); gửi thật mới nhớ.
        const page = await open(), ten = () => page.evaluate(() => localStorage.getItem('lixi-gui-ten'));
        await page.evaluate(() => { Object.defineProperty(navigator, 'share', { value: async () => { } }); Gui.open(); });
        await page.locator('#gui-g').fill('Minh'); await page.locator('#gui-thu').click(); await page.waitForTimeout(300);
        assert.equal(await ten(), null, 'xem thử đã nhớ tên');
        await page.evaluate(() => Gui.send()); assert.equal(await ten(), 'Minh'); await page.context().close();
    }
    { // Người nhận bao: chỉ dẫn bóc và lời chúc đều hiện ra khỏi cần cuộn, bóc xong thì nút quay mặt nhường chỗ.
        const page = await open();
        await page.setViewportSize({ width: 390, height: 740 });
        await page.evaluate(() => Gui.show(Gui.tidy({ t: 'bao', g: 'Chú Ba', n: 'Bé Na', s: 50000, m: 'Chúc con học giỏi!', c: 'choc' })));
        const seen = async css => { const box = await page.locator(css).boundingBox(), bar = await page.evaluate(() => innerHeight - 64); return box.y > 0 && box.y + box.height <= bar; };
        await page.locator('#screen-nhan.active .nhan-moi').waitFor(); await page.waitForTimeout(500);
        assert.ok(await seen('#nhan-duoi .nhan-moi'), 'chỉ dẫn bóc bao bị khuất');
        for (let i = 0; i < 7; i++) await page.evaluate(() => document.getElementById('nhan-bao').click());
        await page.locator('.nhan-thu').waitFor(); await page.waitForTimeout(900);
        assert.ok(await seen('.nhan-thu p'), 'lời chúc bị khuất'); assert.equal(await page.locator('#screen-nhan .quay-nut').count(), 0); await page.context().close();
    }
    { // Chạm lúc bao còn đang bay vào thì bao tới nơi là mở. Cú chạm dư của lần chọn bao (150 ms đầu) không được mở hộ.
        for (const [tuoi, mo] of [[60, false], [300, true]]) {
            const page = await open();
            await page.evaluate(tuoi => {
                App.showScreen('screen-result'); Reveal.show({ name: '50K', value: 50000 }, { player: 'Bé Na' });
                Reveal.scene.setPointerCapture = () => { }; Reveal.born = performance.now() - tuoi;
                for (const kind of ['pointerdown', 'pointerup']) Reveal.scene.dispatchEvent(new PointerEvent(kind, { pointerId: 1, clientX: 195, clientY: 480, bubbles: true }));
            }, tuoi);
            await page.waitForFunction(() => Reveal.ready); await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => Reveal.busy || Reveal.opened), mo, `chạm sau ${tuoi} ms`); assert.deepEqual(page.errors, []);
            await page.context().close();
        }
    }
    await browser.close(); server.close(); console.log('trai-nghiem: ok');
})().catch(error => { console.error(error); process.exit(1); });
