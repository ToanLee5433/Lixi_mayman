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
        for (const [link, moi] of [['?room=7654321', /Phòng lì xì[\s\S]*7654321/i], ['?hoi=tienlen&ban=ABCDEF', /Bàn bài[\s\S]*ABCDEF/i /* chưa đọc được bàn thì chưa dám gọi tên trò, chủ bàn có thể đã đổi */], ['?hoi=duxuan&ban=GHJKLM', /Du xuân[\s\S]*GHJKLM/i]]) {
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
    { // Địa chỉ chỉ giữ link bàn, link phòng khi còn ở thẻ mời hay còn ngồi trong bàn: đi chỗ khác là sạch.
        const duoi = page => page.evaluate(() => location.search), yen = page => page.waitForTimeout(250);
        for (const link of ['?room=7654321', '?hoi=tienlen&ban=ABCDEF', '?hoi=loto&ban=ABCDEF']) {
            const page = await open(); await page.goto(url + link); await page.locator('#screen-moi.active #moi-vao').waitFor();
            await page.locator('.wordmark').click(); await page.locator('#screen-home.active').waitFor(); await yen(page);
            assert.equal(await duoi(page), '', 'rời thẻ bằng logo mà địa chỉ còn ' + link);
            await page.goBack(); await yen(page);
            if (!await page.locator('#screen-moi.active').count()) assert.equal(await duoi(page), '', 'lùi máy lại thấy địa chỉ cũ ' + link);
            assert.deepEqual(page.errors, []); await page.context().close();
        }
        const page = await open(); // ngồi bàn, ván giữ thêm một mục lịch sử, rời bàn rồi lùi: không được sót link ở mục cũ
        await page.evaluate(() => Hoi.open('tienlen')); await yen(page); await page.evaluate(() => Moi.ngoi('tienlen', 'ABCDEF')); await yen(page);
        assert.equal(await duoi(page), '?hoi=tienlen&ban=ABCDEF', 'đang ngồi bàn thì địa chỉ là link của bàn');
        await page.evaluate(() => { history.pushState({ bai: true }, ''); Moi.roi('ABCDEF'); }); await page.goBack(); await yen(page);
        assert.equal(await duoi(page), '', 'rời bàn rồi lùi lại thấy link bàn cũ');
        await page.evaluate(() => Moi.ngoi('tienlen', 'ABCDEF')); await page.locator('.wordmark').click(); await page.locator('#screen-home.active').waitFor(); await yen(page);
        assert.equal(await duoi(page), '', 'ở trang chủ mà địa chỉ vẫn là link bàn');
        assert.deepEqual(page.errors, []); await page.context().close();
        const cho = await open(); await cho.goto(url + '?hoi=tienlen&ban=ABCDEF'); await cho.locator('#screen-moi.active #moi-vao').waitFor(); // ghé màn đăng nhập thì lời mời phải còn
        await cho.evaluate(() => { RoomService.connect = async () => { }; App.requireAccount('screen-moi'); }); await cho.locator('#screen-auth.active').waitFor(); await yen(cho);
        assert.equal(await duoi(cho), '?hoi=tienlen&ban=ABCDEF', 'đi đăng nhập mà mất link mời'); await cho.context().close();
    }
    { // Mạng 3G chậm: tệp kịch bản tới sau cả chục giây thì vẫn chưa được bày trang chủ ra dưới địa chỉ là link mời.
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block' });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        await context.route('**/moi.js*', async route => { await new Promise(done => setTimeout(done, 9000)); await route.continue(); });
        await context.route('**/moi.css*', async route => { await new Promise(done => setTimeout(done, 5000)); await route.continue(); }); // tệp kiểu cuối trang cũng tới muộn
        const page = await context.newPage(); await page.goto(url + '?hoi=tienlen&ban=ABCDEF', { waitUntil: 'commit' });
        await page.locator('#screen-home').waitFor({ state: 'attached' }); await page.waitForTimeout(2000);
        const luc2s = await page.evaluate(() => { const nha = document.getElementById('screen-home'); return [getComputedStyle(nha).visibility, getComputedStyle(nha, '::before').visibility, getComputedStyle(nha, '::before').content]; });
        assert.equal(luc2s[0], 'hidden', 'trang chủ loé ra trước thẻ mời'); assert.equal(luc2s[1], 'visible', 'dòng đang mở lời mời bị giấu theo trang chủ'); assert.match(luc2s[2], /Đang mở lời mời/);
        await page.waitForTimeout(5500);
        assert.equal(await page.locator('#screen-home').isVisible(), false, 'mạng chậm: trang chủ hiện ra dưới link bàn');
        assert.match(await page.evaluate(() => getComputedStyle(document.querySelector('main'), '::before').content), /Đang mở lời mời/);
        await page.locator('#screen-moi.active #moi-vao').waitFor(); assert.equal(await page.locator('html.cho-link').count(), 0);
        await context.close();
    }
    for (const cut of ['?ban=ABCDEF', '?room=12']) { // Địa chỉ cụt: không mở được gì thì cũng đừng để nó nằm trên trang chủ
        const page = await open(); await page.goto(url + cut); await page.waitForFunction(() => typeof Moi !== 'undefined' && !document.documentElement.classList.contains('cho-link')); await page.waitForTimeout(300);
        assert.equal(await page.evaluate(() => location.search), '', 'trang chủ còn địa chỉ cụt ' + cut); assert.deepEqual(page.errors, []); await page.context().close();
    }
    { // Link bàn cụt mã mà còn tên trò: vẫn mở sảnh trò đó, không quăng về trang chủ.
        const page = await open(); await page.goto(url + '?hoi=tienlen&ban=ABCD'); await page.locator('#screen-hoi.active').waitFor({ timeout: 5000 }); await page.waitForTimeout(300);
        assert.equal(await page.evaluate(() => [location.search, document.getElementById('screen-hoi').dataset.view].join('|')), '|tienlen'); assert.deepEqual(page.errors, []); await page.context().close();
    }
    for (const [width, height] of [[360, 640], [375, 667], [390, 664], [412, 732], [360, 740], [390, 844]]) { // Vừa mở trang là thấy ba ô Lì xì / Chơi / Đồ Tết, không nấp sau thanh dưới.
        const page = await open({ width, height }); await page.waitForTimeout(1200);
        const [o, thanh, de] = await page.evaluate(() => [document.querySelector('.ngan-chon').getBoundingClientRect().bottom, document.querySelector('.site-header nav').getBoundingClientRect().top, document.querySelector('.hc-de').getBoundingClientRect().width]);
        assert.ok(o <= thanh, `ba ô trang chủ khuất sau thanh dưới ở ${width}x${height}: ${Math.round(o)} > ${Math.round(thanh)}`);
        assert.ok(de >= 140, `chú dê bị thu quá nhỏ ở ${width}x${height}: ${Math.round(de)}`);
        await shot(page, `nha-${width}x${height}`); await page.context().close();
    }
    for (const [width, height] of [[360, 640], [390, 844]]) { // Bấm ô Chơi, Đồ Tết thì phải thấy ngay thứ trong ô, không phải tự cuộn mới biết đã đổi.
        const page = await open({ width, height });
        for (const [tab, ngan] of [['#tab-choi', '#ngan-choi'], ['#tab-do', '#ngan-do']]) {
            await page.locator(tab).click(); await page.waitForTimeout(900);
            const [dau, duoi] = await page.evaluate(([t, n]) => [document.querySelector(n + ' h2').getBoundingClientRect().top, document.querySelector('.site-header nav').getBoundingClientRect().top], [tab, ngan]);
            assert.ok(dau < duoi - 200, `bấm ${tab} ở ${width}x${height} mà nội dung ô còn khuất dưới màn: ${Math.round(dau)} / ${Math.round(duoi)}`);
            const o = await page.locator(tab).boundingBox(); assert.ok(o.y >= 50 && o.y < height / 2, 'hàng ô chọn phải còn trên màn để đổi tiếp: ' + Math.round(o.y)); await shot(page, `ngan-${width}-${tab.slice(5)}`);
            const de = () => page.evaluate(() => { const n = document.querySelector('.dl-noi-goc'); return !!n && !n.hidden && getComputedStyle(n).opacity !== '0'; });
            assert.equal(await de(), false, 'nút Dê nổi che góc ô ngay lúc vừa mở ô ' + tab);
            if (tab === '#tab-choi') { await page.evaluate(() => scrollBy({ top: 500, behavior: 'instant' })); await page.waitForTimeout(400); await page.evaluate(() => scrollBy({ top: -80, behavior: 'instant' })); await page.waitForTimeout(600); assert.equal(await de(), true, 'cuộn ngược lên thì nút Dê hiện lại'); await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300); }
        }
        await page.context().close();
    }
    for (const [width, height] of [[320, 640], [360, 660], [390, 740], [390, 844], [412, 915]]) { // Bốc bao: chín bao nằm trọn trong một màn để chọn cho sướng, mỗi bao vẫn đủ to để chạm.
        const page = await open({ width, height }); await page.evaluate(() => document.querySelector('[data-demo=envelope]').click()); await page.locator('#screen-game-envelope.active .packet').nth(8).waitFor(); await page.waitForTimeout(1500);
        const bao = await page.evaluate(() => [...document.querySelectorAll('.packet')].map(e => { const r = e.getBoundingClientRect(); return { duoi: r.bottom, rong: r.width, cao: r.height, trai: r.left, phai: r.right }; }));
        const thap = Math.max(...bao.map(b => b.duoi)); assert.ok(thap <= height + 2, `hàng bao cuối bị cụt ở ${width}x${height}: ${Math.round(thap)}`);
        assert.ok(bao.every(b => b.rong >= 56 && b.cao >= 80 && b.trai >= 0 && b.phai <= width), `bao quá nhỏ hoặc tràn ở ${width}x${height}: ${Math.round(bao[0].rong)}`); await shot(page, `boc-${width}x${height}`); await page.context().close();
    }
    { // Vào phòng hụt: lời báo nằm ngay dưới ô mã, không phải một miếng nổi che mất tên màn; gõ lại thì lời báo đi.
        const page = await open({ width: 360, height: 740 }); await page.evaluate(() => { RoomService.connect = async () => { }; window.auth = { currentUser: { uid: 'k1', isAnonymous: true } }; Storage.joinRoom = async () => { throw new Error('Chưa vào được phòng này. Có thể mã gõ sai.'); }; });
        await page.locator('#btn-role-player').click(); await page.locator('#player-name').fill('Bé Na'); await page.locator('#player-room-code').fill('1234567'); await page.locator('#btn-join-room').click();
        await page.locator('#join-help.join-loi').waitFor({ timeout: 4000 }); assert.match(await page.locator('#join-help').textContent(), /mã gõ sai/); assert.equal(await page.locator('#toast.show').count(), 0); await shot(page, 'vao-sai-ma');
        await page.locator('#player-room-code').fill('123456'); assert.equal(await page.locator('#join-help.join-loi').count(), 0); assert.doesNotMatch(await page.locator('#join-help').textContent(), /mã gõ sai/);
        await page.locator('#player-name').fill(''); await page.locator('#btn-join-room').click(); assert.match(await page.locator('#join-help.join-loi').textContent(), /tên/); assert.equal(await page.evaluate(() => document.activeElement.id), 'player-name');
        assert.deepEqual(page.errors, []); await page.context().close();
    }
    { // Lịch sử: râu dê không đè lên nút mở Sổ lộc.
        const page = await open({ width: 390, height: 844 }); await signedIn(page); await page.evaluate(() => App.showScreen('screen-history')); await page.waitForTimeout(700);
        const de = await page.evaluate(() => { const img = document.querySelector('#screen-history .brand img').getBoundingClientRect(), nut = document.querySelector('#screen-history [data-mo-so]').getBoundingClientRect(); return img.bottom - nut.top; });
        assert.ok(de <= 0, 'hình dê đè lên nút Sổ lộc ' + Math.round(de)); await page.context().close();
    }
    { // Số tiền in chữ lớn: phông tiêu đề chỉ có chữ hoa nên "đ" thành "Đ"; dùng ký hiệu ₫ như mọi chỗ khác.
        const page = await open(); assert.deepEqual(await page.evaluate(() => [PrizeLook.label({ name: 'x', value: 20000 }), Giat.money(56000), Gui.money({ s: 50000 }), App.formatMoney(10000)]), ['20.000 ₫', '56.000 ₫', '50.000 ₫', '10.000 ₫']); await page.context().close();
    }
    { // Đang xem trò nào thì địa chỉ nhớ trò đó: điện thoại tự tải lại (qua Zalo rồi quay về) vẫn đúng chỗ. Ra khỏi trò thì địa chỉ sạch.
        const page = await open(), o = () => page.evaluate(() => [document.querySelector('.screen.active').id, document.getElementById('screen-hoi').dataset.view, location.search]);
        const toi = async () => { await page.waitForFunction(() => typeof App !== 'undefined' && window.Dem); await page.waitForTimeout(600); };
        for (const tro of ['duxuan', 'dechay', 'gopqua', 'loto']) {
            await page.goto(url + '?hoi=' + tro); await toi(); assert.deepEqual(await o(), ['screen-hoi', tro, '?hoi=' + tro], 'mở link ' + tro);
            await page.reload(); await toi(); assert.deepEqual(await o(), ['screen-hoi', tro, '?hoi=' + tro], 'tải lại ở ' + tro);
        }
        await page.locator('#hoi-back').click(); await page.waitForTimeout(300); assert.deepEqual(await o(), ['screen-hoi', 'hub', '?hoi=hub']);
        await page.locator('#hoi-back').click(); await page.waitForTimeout(300); assert.equal(await page.evaluate(() => location.search), '', 'về trang chủ thì bỏ tên trò');
        await page.reload(); await toi(); assert.equal((await o())[0], 'screen-home');
        await page.evaluate(() => Hoi.open('dechay')); await page.waitForTimeout(300); assert.equal((await o())[2], '?hoi=dechay', 'vào trò từ trang chủ cũng nhớ');
        await page.locator('.site-header [data-go="home"]').first().click(); await page.waitForTimeout(300); assert.equal((await o())[2], '', 'bấm logo ra ngoài cũng sạch');
        await page.goBack(); await page.waitForTimeout(600); assert.equal((await o())[2], '', 'lùi về mục cũ cũng không hiện lại link');
        await page.goto(url + '?hoi=dechay&moc=300&ten=An'); await toi(); assert.equal((await o())[2], '?hoi=dechay&moc=300&ten=An', 'link thách đấu giữ nguyên lời thách');
        assert.deepEqual(page.errors, []); await page.context().close();
    }
    for (const width of [320, 390]) { // Quản lý phòng: năm mục một hàng đều nhau, kín bề ngang, chữ không tràn. Thẻ trả thưởng không in một số tiền hai lần.
        const page = await open({ width, height: 800 }); await page.evaluate(() => { document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active'); });
        const hang = await page.evaluate(() => { const khung = document.querySelector('#screen-host-dashboard .tabs').getBoundingClientRect(), ra = {}; for (const t of document.querySelectorAll('#screen-host-dashboard .tabs .tab')) { const r = t.getBoundingClientRect(); (ra[Math.round(r.top)] ||= []).push([Math.round(r.left - khung.left), Math.round(khung.right - r.right), Math.round(r.width)]); } return Object.values(ra); });
        assert.equal(hang.length, 1, JSON.stringify(hang)); assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#screen-host-dashboard .tabs .tab')].filter(t => t.scrollWidth > t.clientWidth + 1).map(t => t.textContent)), [], 'chữ tràn ô ở ' + width); for (const h of hang) assert.ok(h[0][0] <= 6 && h.at(-1)[1] <= 6 && Math.max(...h.map(o => o[2])) - Math.min(...h.map(o => o[2])) <= 1, `ô quản lý phòng lệch ở ${width}px: ${JSON.stringify(hang)}`);
        assert.deepEqual(await page.evaluate(() => [[{ prizeName: '10.000đ', value: 10000 }], [{ prizeName: '10.000đ', value: 10000 }, { prizeName: '20.000 ₫', value: 20000 }], [{ prizeName: 'Trà sữa', value: 30000 }, { prizeName: '10.000đ', value: 10000 }]].map(l => App.prizeNames(l))), ['Tiền lộc', '2 lượt trúng', 'Trà sữa, 10.000đ']);
        await shot(page, 'quan-ly-' + width); await page.context().close();
    }
    for (const width of [320, 390]) { // Ô chọn nhanh xếp thành hàng đều nhau, không hàng ba hàng một.
        const page = await open({ width, height: 800 });
        for (const mo of ['Gui.open("bao")', 'Giat.open()']) {
            await page.evaluate(m => { RoomService.connect = async () => { }; return eval(m); }, mo); await page.waitForTimeout(700); await page.evaluate(() => document.querySelectorAll('.screen.active .gui-them').forEach(d => { d.open = true; }));
            const nhom = await page.evaluate(() => [...document.querySelectorAll('.screen.active .gui-chips')].filter(g => g.offsetParent).map(g => { const hang = {}; for (const b of g.children) { const r = b.getBoundingClientRect(); (hang[Math.round(r.top)] ||= []).push(Math.round(r.width)); } return Object.values(hang); }));
            assert.ok(nhom.length >= 2, `không thấy các ô chọn ở ${mo}`);
            for (const hang of nhom) assert.ok(new Set(hang.map(h => h.length)).size === 1 && Math.max(...hang.flat()) - Math.min(...hang.flat()) <= 1, `ô chọn lệch hàng ở ${width}px, ${mo}: ${JSON.stringify(hang)}`);
            await page.addStyleTag({ content: width < 360 ? '.gui-chips button{letter-spacing:.05em}' : ':root{}' }); // phông máy khác rộng hơn một chút vẫn phải vừa
            const chat = await page.evaluate(() => [...document.querySelectorAll('.screen.active .gui-chips button')].filter(b => b.offsetParent).filter(b => { const r = document.createRange(); r.selectNodeContents(b); const chu = r.getBoundingClientRect(), o = b.getBoundingClientRect(); return chu.left < o.left + 4 || chu.right > o.right - 4; }).map(b => b.textContent));
            assert.deepEqual(chat, [], `chữ chạm viền ở ${width}px`);
            await shot(page, `o-chon-${width}-${mo.slice(0, 3)}`);
        }
        await page.context().close();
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
    { // Trong Zalo, khách đi từ link mời mà phải đăng nhập Google: chép địa chỉ để mở ngoài thì phải còn nguyên mã phòng.
        const ua = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0 Mobile Safari/537.36 Zalo/24.08';
        const page = await open({ ua, before: () => { window.daChep = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async chu => { window.daChep.push(chu); } } }); } });
        const chep = async () => { await page.evaluate(() => App.loginGoogle()); await page.locator('dialog.cai-hop [data-chep]').click(); await page.locator('dialog.cai-hop').getByRole('button', { name: 'Đã hiểu' }).click(); return page.evaluate(() => window.daChep.pop()); };
        assert.equal(await chep(), url, 'ở trang chủ thì chép địa chỉ trang');
        await page.goto(url + '?room=1234567'); await page.locator('#screen-moi.active').waitFor();
        assert.equal(await chep(), url + '?room=1234567', 'chép mất mã phòng của link mời');
        await page.context().close();
    }
    { // Sổ lộc còn trống: ô ghi bao đầu tiên nằm ngay trong màn đầu, không phải lội qua tấm ảnh trắng. Có dòng rồi thì ảnh hiện ra.
        const page = await open({ width: 360, height: 640 }); await page.locator('[data-moi=so]').click(); await page.locator('#screen-so-loc.active').waitFor(); await page.waitForTimeout(500);
        const o = await page.locator('#so-ai').boundingBox();
        assert.ok(o && o.y + o.height <= 640 - 64, 'ô ghi bao đầu tiên bị khuất: ' + JSON.stringify(o));
        assert.equal(await page.locator('#so-khoe').isVisible(), false, 'sổ trống thì chưa có gì để khoe');
        await page.locator('#so-ai').fill('Bé Na'); await page.locator('#so-gi').fill('50k'); await page.locator('#so-form button[type=submit]').click(); await page.waitForTimeout(500);
        assert.equal(await page.locator('#so-khoe').isVisible(), true); assert.equal(await page.locator('#so-anh').isVisible(), true); assert.deepEqual(page.errors, []); await page.context().close();
    }
    { // Đòi lì xì là việc khác gửi bao: đầu trang nói đúng việc đang làm.
        const page = await open(); await page.locator('[data-moi=gui]').click(); await page.locator('#screen-gui.active').waitFor();
        const tieu = () => page.locator('#screen-gui .brand-title').textContent();
        assert.equal(await tieu(), 'Gửi lộc qua link'); await page.locator('#screen-gui [data-tab=xin]').click(); assert.equal(await tieu(), 'Đòi lì xì');
        await page.locator('#screen-gui [data-tab=bao]').click(); assert.equal(await tieu(), 'Gửi lộc qua link'); await page.context().close();
    }
    // Màn chiếu: mã QR, mã phòng, câu mời và bảng lộc nằm trọn trên màn, kể cả điện thoại cầm dọc hay xoay ngang để chiếu lên TV.
    for (const [width, height] of [[390, 844], [360, 640], [640, 360], [844, 390], [1280, 720], [1024, 768]]) {
        const page = await open({ width, height });
        await page.evaluate(() => {
            window.QRCode = class { constructor(box, o) { const c = document.createElement('canvas'); c.width = o.width; c.height = o.height; box.append(c); } }; QRCode.CorrectLevel = { M: 0 };
            window.auth = { currentUser: { uid: 'u1' } };
            App.currentRoom = { ownerId: 'u1', code: '7784445', name: 'Lì xì gia đình', mode: 'wheel', isOpen: true, expiresAtMs: Date.now() + 864e5, prizes: [{ name: '10K', value: 10000, weight: 100 }], history: [], players: [] };
            document.getElementById('btn-tv').click();
        });
        await page.locator('.tv-ma').waitFor(); await page.waitForTimeout(800);
        const lot = await page.evaluate(() => {
            const san = document.querySelector('.tv-san').getBoundingClientRect(), ra = [];
            const trong = (ten, o) => { const r = document.querySelector(ten)?.getBoundingClientRect(); if (!r || !r.width || r.left < o.left - 1 || r.right > o.right + 1 || r.top < o.top - 1 || r.bottom > o.bottom + 1) ra.push(ten + ' ' + (r ? [r.left, r.top, r.right, r.bottom].map(Math.round) : 'mất')); };
            for (const ten of ['.tv-qr-to canvas', '.tv-ma', '.tv-loi']) trong(ten, san);
            for (const ten of ['.tv-bang', '.tv-bang dl']) trong(ten, { left: 0, top: 0, right: innerWidth, bottom: innerHeight });
            const ma = document.querySelector('.tv-ma'); if (ma.scrollWidth > ma.clientWidth + 1) ra.push('mã phòng tràn chữ');
            return ra;
        });
        await shot(page, `chieu-${width}x${height}`);
        assert.deepEqual(lot, [], `màn chiếu ${width}x${height} bị cắt`);
        // Phòng đã xong: ba bậc vinh danh cũng phải đứng trọn trong màn.
        const buc = await page.evaluate(() => {
            const luot = (uid, playerName, value) => ({ uid, playerName, value, prizeName: value / 1000 + 'K' });
            Tv.close(); App.currentRoom = Object.assign(App.currentRoom, { isOpen: false, history: [luot('a', 'Nguyễn Hoàng Bảo Trâm', 500000), luot('b', 'Út Mén nhà bà Tư', 200000), luot('c', 'Chú Ba', 100000)] });
            document.getElementById('btn-tv').click();
            return new Promise(done => setTimeout(() => {
                const san = document.querySelector('.tv-san').getBoundingClientRect();
                done([...document.querySelectorAll('.tv-buc > div')].map(d => d.getBoundingClientRect()).filter(r => r.left < san.left - 1 || r.right > san.right + 1 || r.top < san.top - 1 || r.bottom > san.bottom + 1).map(r => [r.left, r.top, r.right, r.bottom].map(Math.round)).concat(document.querySelectorAll('.tv-buc > div').length === 3 ? [] : ['thiếu bậc']));
            }, 2600));
        });
        await shot(page, `vinh-${width}x${height}`);
        assert.deepEqual(buc, [], `bục vinh danh ${width}x${height} bị cắt`);
        assert.equal(await page.locator('.tv-moi').isVisible(), false, 'phòng đã xong thì thôi mời quét vào'); assert.deepEqual(page.errors, []); await page.context().close();
    }
    { // Nút đang mang trạng thái phải nhìn ra ngay: đáp án đúng, sai của Đố vui; nút đã bấm chờ ở bàn bài.
        const page = await open({ width: 360, height: 640 }); await page.evaluate(() => Hoi.open('dovui')); await page.locator('.hoi-answers button').first().waitFor();
        await page.evaluate(() => { const dung = [...document.querySelectorAll('.hoi-answers button')], cau = document.querySelector('.hoi-quiz h2').textContent, that = HoiData.quiz.find(q => q[0] === cau)[1][0]; dung.find(b => b.textContent !== that).click(); });
        await page.waitForTimeout(400); await shot(page, 'do-vui');
        const mat = css => page.locator(css).first().evaluate(b => { const s = getComputedStyle(b); return { nen: s.backgroundColor, bien: s.borderImageSource, chu: s.color }; });
        const [dung, sai, thuong] = [await mat('.hoi-answers .ok'), await mat('.hoi-answers .no'), await mat('.hoi-answers button:not(.ok):not(.no)')];
        for (const [ten, o] of [['đúng', dung], ['sai', sai]]) assert.notEqual(o.nen + o.bien, thuong.nen + thuong.bien, `đáp án ${ten} trông y như đáp án thường`);
        assert.notEqual(dung.nen + dung.bien, sai.nen + sai.bien, 'đúng với sai trông như nhau');
        const khac = await page.evaluate(() => {
            const hop = document.createElement('div'); hop.className = 'bai-nut'; hop.innerHTML = '<button class="btn">Bỏ trước</button><button class="btn" aria-pressed="true">Sẽ bỏ</button><button class="btn btn-red">Hô</button><button class="btn btn-red len" aria-pressed="true">Sẽ hô</button>'; document.body.append(hop);
            const m = [...hop.children].map(b => { const s = getComputedStyle(b); return s.borderImageSource + s.backgroundColor + s.boxShadow + s.filter; });
            hop.className = 'bai-tren'; hop.innerHTML = '<button class="bai-nho" aria-expanded="false">…</button><button class="bai-nho" aria-expanded="true">…</button>';
            const n = [...hop.children].map(b => getComputedStyle(b).borderImageSource + getComputedStyle(b).backgroundColor);
            return [m[0] !== m[1], m[2] !== m[3], n[0] !== n[1]];
        });
        assert.deepEqual(khac, [true, true, true], 'nút đã bấm chờ ở bàn bài trông y như chưa bấm'); assert.deepEqual(page.errors, []); await page.context().close();
    }
    for (const tro of ['tienlen', 'lacuoi']) { // Nút ✕ ở bàn bài phải đóng được chiếu, và đóng rồi thì bấm được thứ bên dưới.
        const page = await open(); await page.evaluate(t => Hoi.open(t), tro); await page.locator('#b-may').click(); await page.locator('[data-b=thoat]').waitFor(); await page.waitForTimeout(600);
        await page.locator('[data-b=thoat]').click(); await page.locator('.hoi-lai [value=ok]').click(); await page.waitForTimeout(700); // đang dở ván thì hỏi lại
        assert.equal(await page.locator('.bai-san').count(), 0, tro + ': bấm ✕ mà chiếu vẫn nằm đó');
        await page.locator('.wordmark').click({ timeout: 3000 }); await page.locator('#screen-home.active').waitFor();
        assert.deepEqual(page.errors, []); await page.context().close();
    }
    await browser.close(); server.close(); console.log('trai-nghiem: ok');
})().catch(error => { console.error(error); process.exit(1); });
