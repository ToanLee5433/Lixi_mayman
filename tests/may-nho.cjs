// Điện thoại rất nhỏ, lối vào đánh bài, trả thưởng và ảnh sổ lộc ít người. Chạy: node tests/may-nho.cjs [thư-mục-ảnh]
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
    const open = async (width, height, before) => {
        const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block', reducedMotion: 'reduce' });
        await context.route(u => u.hostname !== '127.0.0.1', route => route.abort());
        if (before) await context.addInitScript(before);
        const page = await context.newPage(), errors = []; page.on('pageerror', error => errors.push(error.message)); page.errors = errors;
        await page.goto(url); await page.waitForFunction(() => typeof App !== 'undefined' && window.Dem); await page.waitForTimeout(900);
        return page;
    };
    const done = async (page, name) => { if (shots) await page.screenshot({ path: path.join(shots, name + '.png') }); assert.deepEqual(page.errors, []); await page.context().close(); };
    const loi = [];
    const thu = async (ten, viec) => { try { await viec(); console.log('ok   ', ten); } catch (e) { loi.push(ten); console.log('HỎNG ', ten, '—', e.message.split('\n')[0]); } };

    // Máy rất thấp, kể cả khi thanh địa chỉ của trình duyệt còn đang chiếm chỗ.
    for (const [width, height] of [[320, 568], [320, 500], [360, 560], [375, 553]]) await thu(`ba ô trang chủ hiện ngay ở ${width}x${height}`, async () => {
        const page = await open(width, height);
        const m = await page.evaluate(() => {
            const box = e => e.getBoundingClientRect(), [a, b] = document.querySelectorAll('.hc-nut .btn'), de = box(document.querySelector('.hc-de'));
            return { o: box(document.querySelector('.ngan-chon')).bottom, thanh: box(document.querySelector('.site-header nav')).top, hai: [box(a).top, box(b).top], tran: [a, b].some(n => n.scrollWidth > n.clientWidth + 1), de: de.height && de.width };
        });
        assert.ok(m.o <= m.thanh, `ba ô khuất sau thanh dưới: ${Math.round(m.o)} > ${Math.round(m.thanh)}`);
        assert.ok(Math.abs(m.hai[0] - m.hai[1]) < 2 && !m.tran, 'hai nút phòng nằm một hàng, chữ không tràn');
        assert.ok(m.de === 0 || m.de >= 90, 'chú dê hoặc đủ lớn để nhìn hoặc ẩn hẳn: ' + Math.round(m.de));
        assert.equal(await page.locator('.dl-noi-goc').isVisible(), false, 'vừa mở trang thì nút Dê nổi chưa được che chữ');
        await done(page, `nha-${width}x${height}`);
    });
    await thu('nút Đăng nhập trên đầu trang không bị cắt chữ ở mọi bề ngang điện thoại', async () => {
        const page = await open(375, 667), cat = [];
        for (const width of [320, 360, 365, 366, 370, 375, 384, 389, 390, 414, 430, 700]) {
            await page.setViewportSize({ width, height: 700 }); await page.waitForTimeout(150);
            const [co, can, giua] = await page.evaluate(() => { const n = document.getElementById('account-name'), r = e => e.getBoundingClientRect(); return [n.clientWidth, n.scrollWidth, r(document.querySelector('.site-tools')).left - r(document.querySelector('.wordmark')).right]; });
            if (can > co || giua < 4) cat.push(`${width}px: chữ cần ${can}, chỉ có ${co}, cách tên trang ${Math.round(giua)}`);
        }
        assert.deepEqual(cat, []);
        await done(page, 'dau-trang');
    });
    await thu('lời chú dê chỉ lối đánh bài và chạm vào là tới', async () => {
        const page = await open(360, 640);
        assert.match(await page.locator('.hc-thoai').innerText(), /bài/i);
        await page.locator('#tho-bai').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => [document.getElementById('tab-choi').getAttribute('aria-selected'), document.getElementById('khu-bai').getBoundingClientRect().top, document.querySelector('.site-header nav').getBoundingClientRect().top]);
        assert.equal(m[0], 'true'); assert.ok(m[1] >= 0 && m[1] < m[2] - 120, 'khu đánh bài phải nằm trên màn: ' + Math.round(m[1]));
        await done(page, 'toi-danh-bai');
    });
    await thu('chữ trong sáu lối tắt ở 320px không sát viền, không xẻ tên trò', async () => {
        const page = await open(320, 568); await page.locator('#tab-choi').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => {
            const sat = [...document.querySelectorAll('.chon-nhom button')].flatMap(nut => {
                const khung = nut.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(nut.querySelector('span'));
                return [...r.getClientRects()].filter(d => d.left - khung.left < 6 || khung.right - d.right < 6).map(() => nut.textContent);
            });
            const span = document.querySelector('[data-nhay=khu-moi] span'), chu = span.firstChild, dong = tu => { const r = document.createRange(), i = chu.textContent.replace(/\u00a0/g, ' ').indexOf(tu); r.setStart(chu, i); r.setEnd(chu, i + tu.length); return Math.round(r.getBoundingClientRect().top); };
            return { sat, phao: [dong('Nổ'), dong('Pháo')] };
        });
        assert.deepEqual(m.sat, [], 'chữ sát viền'); assert.equal(m.phao[0], m.phao[1], '"Nổ Pháo" bị xẻ hai dòng');
        await done(page, 'loi-tat-320');
    });
    await thu('chủ phòng chạm "Còn phải trao" là thấy danh sách', async () => {
        const page = await open(360, 640);
        await page.evaluate(() => {
            App.currentRoom = { code: '1234567', fair: true, history: [{ uid: 'aaaaaa', playerName: 'An', value: 50000, prizeName: '50.000 ₫', time: 1 }, { uid: 'bbbbbb', playerName: 'Vy', value: 20000, prizeName: '20.000 ₫', time: 2 }] };
            document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active');
            App._bankInfos = []; App.renderBankInfos(App.currentRoom);
        });
        await page.locator('#stat-tien').tap(); await page.waitForTimeout(700);
        const m = await page.evaluate(() => [document.getElementById('tab-payment').classList.contains('active'), document.querySelector('.payment-card').getBoundingClientRect().top, document.querySelector('.site-header nav').getBoundingClientRect().top]);
        assert.equal(m[0], true, 'phải mở ngăn Nhận thưởng'); assert.ok(m[1] >= 0 && m[1] < m[2] - 60, 'thẻ người trúng phải nằm trên màn: ' + Math.round(m[1]));
        await done(page, 'con-phai-trao');
    });
    await thu('người trúng chép được mã ngay cạnh số tiền; chơi thử thì không có', async () => {
        const page = await open(320, 568, () => { window.daChep = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async chu => { window.daChep.push(chu); } } }); });
        const mo = preview => page.evaluate(preview => {
            App.showPayoutForm = () => { }; App.currentUser = { uid: 'xxxxGkCGxK' }; App.currentPlayer = 'An';
            Storage.saveWin = async () => { };
            return App.handlePrizeWon({ name: '50.000 ₫', value: 50000 }, { preview, code: '1234567', name: 'Nhà', mode: 'wheel', prizes: [], history: [], events: [], players: [], maxTurns: 1, isOpen: true }, true);
        }, preview);
        await mo(false); await page.locator('#result-chep').waitFor({ timeout: 4000 }); await page.waitForTimeout(900);
        const [ma, nut, dong] = await Promise.all(['#result-code', '#result-chep', '#result-trao'].map(s => page.locator(s).boundingBox()));
        assert.ok(Math.abs((ma.y + ma.height / 2) - (nut.y + nut.height / 2)) < 10, 'nút Chép cùng hàng với mã'); assert.ok(nut.y - (dong.y + dong.height) < 24, 'mã nằm ngay dưới số tiền'); assert.ok(nut.height >= 44 && nut.x + nut.width <= 320);
        await page.locator('#result-chep').tap(); await page.waitForTimeout(200);
        assert.deepEqual(await page.evaluate(() => window.daChep), ['Phòng 1234567 · An · #GkCGxK']);
        if (shots) await page.screenshot({ path: path.join(shots, 'ma-nguoi-choi.png') });
        await mo(true); await page.waitForTimeout(500); assert.equal(await page.locator('#result-chep').isVisible(), false);
        await done(page, 'choi-thu');
    });
    await thu('ảnh sổ lộc một, hai người: tên nằm giữa và to', async () => {
        const page = await open(360, 740, () => { window.ve = []; const goc = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (chu, x, y) { window.ve.push({ chu: String(chu), x, co: parseFloat(this.font.match(/([\d.]+)px/)[1]) }); return goc.apply(this, arguments); }; });
        await page.locator('[data-moi=so]').click(); await page.locator('#screen-so-loc.active').waitFor(); await page.waitForTimeout(500);
        const them = async (ai, gi) => { await page.locator('#so-ai').fill(ai); await page.locator('#so-gi').fill(gi); await page.evaluate(() => { window.ve = []; }); await page.locator('#so-form button[type=submit]').click(); await page.waitForTimeout(700); };
        const chu = ten => page.evaluate(ten => window.ve.filter(v => v.chu === ten).pop(), ten);
        await them('Bé Na', '50k');
        let na = await chu('Bé Na'); assert.equal(na.x, 540, 'một người thì tên ở giữa'); assert.ok(na.co >= 80, 'tên to: ' + na.co);
        if (shots) await page.locator('#so-anh').screenshot({ path: path.join(shots, 'so-1.png') });
        await them('Trần Nguyễn Hoàng Vy', '1.000.000');
        const [vy, na2] = [await chu('Trần Nguyễn Hoàng Vy') || await page.evaluate(() => window.ve.filter(v => v.chu.startsWith('Trần')).pop()), await chu('Bé Na')];
        assert.ok(vy && na2 && vy.x !== na2.x && vy.co >= 40 && na2.co >= 56, `hai người đứng hai bên, chữ to: ${JSON.stringify([vy, na2])}`);
        assert.ok(Math.abs(vy.x + na2.x - 1080) < 2, 'hai cột cân nhau');
        const cot = await page.evaluate(x => [...new Set(window.ve.filter(v => v.x === x).map(v => v.chu))].join(' '), vy.x);
        assert.match(cot, /Trần Nguyễn Hoàng Vy/, 'tên dài xuống hàng chứ không cắt: ' + cot);
        if (shots) await page.locator('#so-anh').screenshot({ path: path.join(shots, 'so-2.png') });
        assert.match(await page.locator('.so-chon').innerText(), /tên vẫn hiện/);
        await done(page, 'so-loc');
    });

    // Lịch sử của phòng trên điện thoại: mã và ngày nguyên cụm, nói rõ tiền đang ở đâu.
    for (const width of [320, 390]) await thu(`lịch sử phòng đọc được ở ${width}px`, async () => {
        const page = await open(width, 844);
        await page.evaluate(() => {
            const luc = new Date(2026, 11, 31, 20, 13).getTime();
            const h = (uid, playerName, value, prizeName) => ({ uid, playerName, value, prizeName, time: luc });
            App.currentRoom = { code: '1234567', fair: true, history: [h('aaaaaaGkCGxK', 'An', 50000, '50.000 ₫'), h('bbbbbbuohaaL', 'An', 0, 'Chúc may mắn'), h('ccccccWHjAVD', 'Trần Nguyễn Hoàng Vy Anh', 20000, '20.000 ₫'), h('ddddddQwErTy', 'Mai', 10000, '10.000 ₫')] };
            document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active');
            App._bankInfos = [{ uid: 'aaaaaaGkCGxK', paid: true, time: luc + 1000 }, { uid: 'ddddddQwErTy', bankName: 'ACB', bankAccount: '123456', bankHolder: 'MAI', time: luc }];
            App.renderRoomHistory(App.currentRoom); App.renderBankInfos(App.currentRoom);
        });
        await page.locator('#dtab-btn-history').tap(); await page.waitForTimeout(400);
        const chu = await page.locator('#tab-history').innerText();
        assert.doesNotMatch(chu, /N\/A/); assert.match(chu, /Chưa có thông tin nhận/); assert.match(chu, /Đã trao/); assert.match(chu, /Xem thông tin nhận/);
        assert.equal(chu.split('31/12/2026').length - 1, 1, 'ngày chỉ ghi một lần cho cả nhóm');
        const m = await page.evaluate(() => {
            const dong = n => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map(d => Math.round(d.top))).size; };
            const tab = document.querySelector('#tab-history .scroll-area');
            return { be: [...tab.querySelectorAll('.player-tag, .hs-gio, .hs-ngay')].filter(n => dong(n) > 1).map(n => n.textContent), tran: tab.scrollWidth - tab.clientWidth };
        });
        assert.deepEqual(m.be, [], 'mã, giờ, ngày bị bẻ dòng'); assert.ok(m.tran <= 1, 'tràn ngang ' + m.tran);
        if (shots) await page.locator('#tab-history').screenshot({ path: path.join(shots, `lich-su-${width}.png`) });
        await page.locator('#tab-history .hs-dong', { hasText: 'Hoàng Vy' }).locator('.hs-ten').tap(); await page.waitForTimeout(500);
        const toi = await page.evaluate(() => { const the = document.querySelector('.payment-card[data-uid="ccccccWHjAVD"]'); return [document.getElementById('tab-payment').classList.contains('active'), the && the.getBoundingClientRect().top]; });
        assert.ok(toi[0] && toi[1] >= 0 && toi[1] < 700, 'chạm một hàng thì tới đúng người: ' + toi);
        await done(page, `lich-su-toi-${width}`);
    });
    await thu('màn chiếu phòng cào thẻ hướng dẫn cào', async () => {
        const page = await open(390, 844);
        await page.evaluate(() => {
            window.QRCode = class { constructor(box, o) { const c = document.createElement('canvas'); c.width = o.width; c.height = o.height; box.append(c); } }; QRCode.CorrectLevel = { M: 0 };
            window.auth = { currentUser: { uid: 'u1' } };
            App.currentRoom = { ownerId: 'u1', code: '7784445', name: 'Nhà mình', mode: 'scratch', isOpen: true, expiresAtMs: Date.now() + 864e5, prizes: [{ name: '10K', value: 10000, weight: 100 }], history: [], players: [] };
            document.getElementById('btn-tv').click();
        });
        await page.locator('.tv-loi').waitFor(); assert.match(await page.locator('.tv-loi').textContent(), /chọn thẻ và cào/);
        await done(page, 'tv-cao');
    });
    const giat = async (uid, taken) => {
        const page = await open(360, 740);
        await page.evaluate(async ([uid, taken]) => {
            const claims = [{ uid: 'a', name: 'An', amount: 89000, paid: false }, { uid: 'b', name: 'Mai', amount: 11000, paid: false }].slice(0, taken);
            const bag = { ownerId: 'o', ownerName: 'Minh', message: 'Lộc đầu năm', total: 100000, count: 2, taken: claims.map(c => c.uid), openAt: null };
            const snap = { exists: true, data: () => bag, metadata: { hasPendingWrites: false, fromCache: false } };
            Giat.signIn = async () => uid;
            Giat.ref = () => ({ onSnapshot: (o, cb) => { cb(snap); return () => { }; }, collection: () => ({ orderBy: () => ({ onSnapshot: cb => { cb({ docs: claims.map(c => ({ data: () => c })) }); return () => { }; } }) }) });
            await Giat.show('A'.repeat(20));
        }, [uid, taken]);
        await page.waitForTimeout(500);
        return page;
    };
    await thu('bao giật chia xong: chủ thấy còn ai chờ trao và còn nợ bao nhiêu', async () => {
        const page = await giat('o', 2);
        assert.match(await page.locator('.giat-lam').innerText(), /Đã chia đủ 2 phần · còn 2 người chờ trao/);
        assert.match(await page.locator('.giat-the').innerText(), /Còn phải trao\s*100\.000/);
        await done(page, 'giat-chu');
    });
    await thu('bao giật chia xong: người nhận thấy phần của mình trước', async () => {
        const page = await giat('a', 2);
        const [cua, chung] = await Promise.all(['.giat-trung', '.giat-con'].map(s => page.locator(s).boundingBox()));
        assert.ok(cua.y < chung.y, 'phần của mình đứng trước trạng thái chung');
        assert.doesNotMatch(await page.locator('.giat-con').textContent(), /Đã hết phần/);
        await done(page, 'giat-nhan');
    });
    await thu('bao giật chưa mở: nói trước mỗi phần một số', async () => {
        const page = await giat('c', 1);
        assert.match(await page.locator('.giat-lam').innerText(), /mỗi phần có thể khác nhau/i);
        await done(page, 'giat-truoc');
    });
    await thu('cây lời chúc: đếm số đã treo, nhận ra bao của mình, chạm tên để tìm', async () => {
        const page = await open(360, 740);
        await page.evaluate(async () => {
            const tree = { house: 'Nhà Minh', flower: 'mai', ownerId: 'o', openAt: { toMillis: () => Date.now() + 36e5 }, bloomed: false, hung: ['a', 'b'] };
            const tags = [{ uid: 'a', name: 'An' }, { uid: 'b', name: 'Mai' }];
            const snap = { exists: true, data: () => tree, metadata: { hasPendingWrites: false, fromCache: false } };
            CayChuc.signIn = async () => 'a'; GiaoThua.sync = () => { };
            Fair.read = async () => ({ exists: true, data: () => ({ text: 'Chúc cả nhà vui' }) });
            CayChuc.ref = () => ({ onSnapshot: (o, cb) => { cb(snap); return () => { }; }, collection: () => ({ doc: () => ({}), orderBy: () => ({ onSnapshot: cb => { cb({ docs: tags.map(t => ({ data: () => t })) }); return () => { }; } }) }) });
            await CayChuc.show('B'.repeat(20));
        });
        await page.waitForTimeout(900);
        assert.match(await page.locator('.cay-gio').textContent(), /2 lời chúc đã treo/);
        const vien = await page.locator('.cay-treo.minh').evaluate(n => [getComputedStyle(n).outlineStyle, getComputedStyle(n, '::after').content]);
        assert.notEqual(vien[0], 'none', 'bao của mình có viền'); assert.match(vien[1], /Bạn/);
        await page.locator('.cay-ds li b', { hasText: 'Mai' }).tap(); await page.waitForTimeout(700);
        const the = await page.evaluate(() => [document.querySelector('.cay-the').hidden, document.querySelector('.cay-the-ai').textContent, document.querySelector('.cay-khung').getBoundingClientRect().top]);
        assert.equal(the[0], false); assert.equal(the[1], 'Mai'); assert.ok(the[2] > -100 && the[2] < 600, 'cây nằm trên màn: ' + the[2]);
        await done(page, 'cay');
    });

    // Nhận thưởng: "gửi" là việc của người trúng, "trao" là việc của chủ phòng; đừng để một chữ lẫn hai việc.
    const traThuong = async (marked) => {
        const page = await open(360, 740);
        await page.evaluate(marked => {
            const h = (uid, playerName, value, time) => ({ uid, playerName, value, prizeName: value.toLocaleString('vi-VN') + ' ₫', time });
            App.currentRoom = { code: '1234567', fair: true, isOpen: false, prizes: [], members: {}, history: [h('aaaaaaGkCGxK', 'An QA', 10000, 1), h('bbbbbbuohaaL', 'An QA', 20000, 2)] };
            document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active');
            App._bankInfos = marked === 'het' ? [{ uid: 'aaaaaaGkCGxK', paid: true, time: 5 }, { uid: 'bbbbbbuohaaL', paid: true, time: 5 }]
                : marked === 'them' ? [{ uid: 'aaaaaaGkCGxK', paid: true, time: 5 }, { uid: 'bbbbbbuohaaL', paid: true, time: 1 }]
                : [{ uid: 'aaaaaaGkCGxK', bankName: 'ACB', bankAccount: '123456', bankHolder: 'AN', time: 3 }];
            App.renderBankInfos(App.currentRoom);
        }, marked);
        return page;
    };
    await thu('thẻ nhận thưởng ghi rõ ai chưa gửi cái gì', async () => {
        const page = await traThuong();
        await page.locator('#dtab-btn-payment').tap(); await page.waitForTimeout(300);
        assert.deepEqual(await page.locator('#bank-info-viewer .payment-status-badge').allTextContents(), ['Chưa trao', 'Chưa trao']);
        assert.match(await page.locator('#bank-info-viewer').innerText(), /Chưa gửi thông tin nhận/);
        assert.match(await page.locator('#stat-tien .stat-xem').textContent(), /Xem ai đang chờ/);
        await done(page, 'the-nhan-thuong');
    });
    await thu('trao hết rồi thì liên kết ghi xem các khoản đã trao', async () => {
        const page = await traThuong('het');
        assert.match(await page.locator('#stat-tien .stat-xem').textContent(), /Xem các khoản đã trao/);
        await done(page, 'trao-het');
    });
    await thu('trúng thêm sau khi trao thì "Còn phải trao" dẫn đúng thẻ đó', async () => {
        const page = await traThuong('them');
        await page.locator('#stat-tien').tap(); await page.waitForTimeout(500);
        assert.match(await page.evaluate(() => document.querySelector('#bank-info-viewer .payment-card:not(.da-trao)')?.textContent || ''), /Trúng thêm/);
        await done(page, 'trung-them');
    });
    await thu('đánh dấu và bỏ dấu đều báo kèm mã người nhận', async () => {
        const page = await traThuong();
        const loiBao = await page.evaluate(async () => {
            const bao = []; App.showToast = chu => bao.push(chu); App.ask = async () => true;
            Fair.online = async () => { }; Fair.now = () => 0; Fair.payout = () => ({ set() { }, delete() { } });
            await App.markPaid('aaaaaaGkCGxK', document.createElement('button')); await App.unmarkPaid('aaaaaaGkCGxK', document.createElement('button'));
            return bao;
        });
        assert.equal(loiBao.length, 2); for (const chu of loiBao) assert.match(chu, /An QA \(#GkCGxK\)/);
        await done(page, 'bao-kem-ma');
    });
    for (const [width, height] of [[360, 640], [320, 568], [375, 553]]) await thu(`nút Chép mã của người trúng nằm hẳn trên thanh dưới ở ${width}x${height}`, async () => {
        const page = await open(width, height);
        await page.evaluate(() => {
            App.showPayoutForm = () => { }; App.currentUser = { uid: 'xxxxGkCGxK' }; App.currentPlayer = 'An QA'; Storage.saveWin = async () => { };
            return App.handlePrizeWon({ name: '10.000 ₫', value: 10000 }, { code: '1234567', fair: true, name: 'Nhà', mode: 'envelope', prizes: [], history: [], events: [], players: [], maxTurns: 1, isOpen: true }, true);
        });
        await page.locator('#result-chep').waitFor({ timeout: 4000 }); await page.waitForTimeout(900);
        const m = await page.evaluate(() => [document.getElementById('result-chep').getBoundingClientRect().bottom, document.querySelector('.site-header nav').getBoundingClientRect().top, document.querySelector('.reveal-scene .bao').getBoundingClientRect().width]);
        assert.ok(m[1] - m[0] >= 10, `nút cách thanh dưới ${Math.round(m[1] - m[0])}px`); assert.ok(m[2] >= 140, 'bao vẫn đủ lớn: ' + Math.round(m[2]));
        await done(page, `chep-ma-${width}x${height}`);
    });

    await thu('trúng thêm sau khi được trao thì phiếu người chơi không ghi "đã trao"', async () => {
        const page = await open(360, 640);
        const doc = () => page.evaluate(() => [document.getElementById('receipt-title').textContent, document.getElementById('result-trao').hidden, document.getElementById('receipt-details').textContent]);
        await page.evaluate(async () => {
            const luc = phut => new Date(Date.UTC(2027, 0, 1, 0, phut)), uid = 'xxxxGkCGxK';
            App.currentUser = { uid }; App.currentPlayer = 'An QA'; App.showToast = () => { };
            App.currentRoom = { code: '1234567', fair: true, history: [{ uid, value: 50000, time: luc(1).toISOString() }, { uid, value: 20000, time: luc(3).toISOString() }] };
            Fair.payout = () => ({ onSnapshot(_, next) { window.dau = phut => next({ metadata: { fromCache: false, hasPendingWrites: false }, data: () => ({ uid, paid: true, at: { toDate: () => luc(phut) } }) }); return () => { }; } });
            App.traoLine(App.currentRoom, 20000);
            const cho = App.watchOwnPayout(App.currentRoom, uid);
            window.dau(2);
            App.showPayoutReceipt(await cho);
        });
        let [tieu, an, chiTiet] = await doc();
        assert.equal(tieu, 'Còn lộc chưa trao'); assert.equal(an, false, 'dòng "chờ trao" vẫn hiện'); assert.match(chiTiet, /20\.000.*#GkCGxK/);
        await page.evaluate(() => window.dau(4)); // chủ phòng bấm "Đã trao thêm phần này"
        [tieu, an] = await doc();
        assert.equal(tieu, 'Chủ phòng đánh dấu đã trao'); assert.equal(an, true);
        await done(page, 'trung-them-nguoi-choi');
    });
    await thu('đồng hồ máy chạy sớm không khóa nhầm phòng có thời hạn', async () => {
        const page = await open(360, 640);
        const khoa = await page.evaluate(async () => {
            const gio = 3600000, khoa = []; let lech = 0;
            Storage.setRoomOpen = async code => { khoa.push(code); }; App.showToast = () => { };
            HenGio.now = () => Date.now() + lech; HenGio.sync = async () => { lech = -2 * gio; }; // máy sớm 2 giờ
            for (const [code, tuoi] of [['1111111', 2.5], ['2222222', 4]]) {
                App.currentRoom = { code, isOpen: true, timerHours: 1, createdAtMs: Date.now() - tuoi * gio };
                lech = 0; App.updateCountdown(); await new Promise(xong => setTimeout(xong, 50));
            }
            return khoa;
        });
        assert.deepEqual(khoa, ['2222222'], 'chỉ phòng hết hạn thật mới bị khóa');
        await done(page, 'gio-may-sai');
    });
    await thu('TV: mã QR tải hỏng thì lần sau và khi có mạng lại đều thử lại', async () => {
        const page = await open(390, 844);
        let lan = 0; page.on('request', request => { if (request.url().includes('qrcode.min.js')) lan++; });
        await page.evaluate(() => {
            window.auth = { currentUser: { uid: 'chu' } };
            App.currentRoom = { code: '1234567', ownerId: 'chu', name: 'Nhà', mode: 'wheel', isOpen: true, history: [], players: [], prizes: [{}] };
            document.querySelector('.screen.active').classList.remove('active'); document.getElementById('screen-host-dashboard').classList.add('active');
        });
        const mo = async () => { await page.locator('#btn-tv').dispatchEvent('click'); await page.waitForTimeout(500); };
        await mo(); assert.equal(lan, 1);
        await page.keyboard.press('Escape'); await mo(); assert.equal(lan, 2, 'mở lại TV phải tải lại');
        await page.evaluate(() => window.dispatchEvent(new Event('online'))); await page.waitForTimeout(500);
        assert.equal(lan, 3, 'có mạng lại phải tải lại');
        await done(page, 'tv-qr');
    });

    await browser.close(); server.close();
    assert.deepEqual(loi, [], 'còn hỏng');
    console.log('may-nho: ok');
})().catch(error => { console.error(error.message); process.exit(1); });
