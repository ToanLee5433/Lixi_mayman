// Nút lùi của điện thoại đi ra đúng một lớp: đóng hộp, rời bàn (giữa ván thì hỏi), về nơi đã bấm vào.
// Chạy: node tests/lui.cjs (cần trình duyệt, đặt CHROMIUM_PATH nếu muốn dùng bản có sẵn)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const root = path.resolve(__dirname, '..');
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
    const errors = [];
    const visit = async (name, address, steps, va = {}) => { // va: chèn thêm mã vào một file để dựng cảnh khó
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'vi-VN', serviceWorkers: 'block' });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
            if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
            const them = va[path.basename(file)];
            route.fulfill({ body: them ? them(fs.readFileSync(file, 'utf8')) : fs.readFileSync(file), contentType: types[path.extname(file).slice(1)] || 'application/octet-stream' });
        });
        // Chrome bỏ qua mọi mốc thêm vào sau khi vừa lùi mà chưa chạm gì: lùi lần nữa là văng khỏi web. Ghi lại nếu phạm.
        await context.addInitScript(() => {
            window.pham = 0; window.soLui = 0; let vuaLui = false;
            addEventListener('popstate', () => { vuaLui = true; window.soLui++; }, true);
            addEventListener('click', event => { if (event.isTrusted) vuaLui = false; }, true);
            const day = history.pushState.bind(history);
            history.pushState = (...args) => { if (vuaLui) window.pham++; day(...args); };
        });
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(name + ': ' + error.message));
        await page.goto('about:blank'); // trang trước đó, để biết khi nào người dùng thật sự rời web
        await page.goto('https://lixi.test/' + address);
        await page.waitForFunction(() => typeof App !== 'undefined' && typeof Hoi !== 'undefined');
        await page.waitForTimeout(300);
        const wait = () => page.waitForTimeout(350);
        const where = () => page.evaluate(() => {
            const id = document.querySelector('.screen.active').id.replace('screen-', '');
            return [id === 'hoi' ? 'hoi:' + document.getElementById('screen-hoi').dataset.view : id,
                document.querySelectorAll('dialog[open]').length ? 'hop' + (document.querySelectorAll('dialog[open]').length > 1 ? document.querySelectorAll('dialog[open]').length : '') : '',
                document.body.classList.contains('gop-dang-choi') ? 'ban' : ''].filter(Boolean).join('+');
        });
        const tap = async selector => { await page.locator(selector).filter({ visible: true }).first().click(); await wait(); };
        const back = async () => {
            const truoc = await page.evaluate(() => { setTimeout(() => history.back()); return window.soLui; });
            // Máy chậm (vẽ 3D bằng phần mềm ở màn lớn) thì popstate đến trễ cả giây, nên đợi nó rồi mới xem.
            await page.waitForFunction(truoc => window.soLui > truoc || location.href === 'about:blank', truoc);
            await page.waitForTimeout(450);
            return page.url() === 'about:blank' ? 'ra khoi web' : where();
        };
        await steps({ page, tap, where, back, wait });
        if (page.url() !== 'about:blank') assert.equal(await page.evaluate(() => window.pham), 0, name + ': thêm mốc lịch sử ngay sau khi lùi');
        await context.close();
        console.log('OK:', name);
    };
    const tabChoi = async tap => tap('#tab-choi');
    const scrollY = page => page.evaluate(() => window.scrollY);

    await visit('màn thường', '', async ({ tap, where, back }) => {
        for (const [button, screen] of [['[data-gui=bao]', 'gui'], ['[data-giat]', 'giat'], ['#btn-role-player', 'player-join']]) {
            await tap(button); assert.equal(await where(), screen); assert.equal(await back(), 'home', screen);
        }
        await tap('#btn-role-player'); await tap('#back-player-join'); assert.equal(await where(), 'home');
        assert.equal(await back(), 'ra khoi web', 'quay lại bằng nút rồi thì một lần lùi là ra');
    });

    await visit('hộp thoại', '', async ({ tap, where, back }) => {
        for (const button of ['[data-panel=guide]', '[data-deloc=chat]']) {
            await tap('#tab-do'); await tap(button === '[data-panel=guide]' ? '[data-panel=guide]' : button);
            assert.equal(await where(), 'home+hop', button); assert.equal(await back(), 'home', button);
        }
        await tap('[data-panel=guide]'); await tap('#close-dialog');
        assert.equal(await back(), 'ra khoi web', 'không phải bấm lùi hai lần ở trang chủ');
    });

    await visit('trò mở từ trang chủ thì lùi về đúng chỗ đã bấm, không ghé sảnh Hội xuân', '', async ({ page, tap, where, back }) => {
        await tabChoi(tap);
        await page.locator('#ngan-choi [data-hoi=baucua]').first().scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
        const cho = await scrollY(page); assert.ok(cho > 300);
        await tap('#ngan-choi [data-hoi=baucua]'); assert.equal(await where(), 'hoi:baucua');
        assert.equal(await back(), 'home');
        assert.ok(Math.abs(await scrollY(page) - cho) < 80, `về trang chủ mà nhảy chỗ: ${cho} -> ${await scrollY(page)}`);
        assert.equal(await page.locator('#tab-choi').getAttribute('aria-selected'), 'true');
        assert.equal(await back(), 'ra khoi web');
    });

    await visit('qua sảnh Hội xuân thì lùi từng tầng', '', async ({ tap, where, back }) => {
        await tabChoi(tap); await tap('#ngan-choi [data-hoi=baucua]');
        await tap('#hoi-back'); assert.equal(await where(), 'hoi:hub');
        await tap('#screen-hoi [data-hoi=loto]'); assert.equal(await where(), 'hoi:loto');
        assert.equal(await back(), 'hoi:hub'); assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('nút trên màn và nút lùi không đá nhau', '', async ({ tap, where, back }) => {
        await tabChoi(tap); await tap('#ngan-choi [data-hoi=baucua]'); await tap('#hoi-back'); await tap('#hoi-back');
        assert.equal(await where(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('Gộp quả: giữa mâm thì hỏi', '', async ({ page, tap, where, back }) => {
        await tabChoi(tap); await tap('#ngan-choi [data-hoi=gopqua]'); await tap('#g-dai'); await page.waitForTimeout(1500);
        assert.equal(await back(), 'hoi:gopqua+hop+ban');
        assert.equal(await back(), 'hoi:gopqua+ban', 'lùi lần nữa là đóng câu hỏi, chơi tiếp');
        assert.equal(await back(), 'hoi:gopqua+hop+ban'); await tap('dialog[open] [value=ok]');
        assert.equal(await where(), 'hoi:gopqua');
        assert.equal(await back(), 'home', 'đã rời mâm thì không quay lại mâm'); assert.equal(await back(), 'ra khoi web');
    });

    for (const [game, start, exit] of [['tienlen', '#b-ngay', '[data-b=thoat]'], ['lacuoi', '#b-may', '[data-b=thoat]'], ['chencho', '#cc-nhanh', '[data-c=thoat]'],
        ['phao', '[data-s=ngay]', '.phao-san [data-c=thoat]'], ['dechay', '[data-s=dai]', null], ['vedoan', '[data-s=ve]', null], ['duxuan', '[data-s=boc]', null]]) {
        await visit(game + ': hỏi khi đang chơi, rời rồi thì không quay lại bàn', '', async ({ page, tap, where, back }) => {
            await tabChoi(tap); await tap(`#ngan-choi [data-hoi=${game}]`); assert.equal(await where(), 'hoi:' + game);
            await tap(start); await page.waitForTimeout(1800);
            const ban = `hoi:${game}+ban`, hoi = `hoi:${game}+hop+ban`;
            assert.equal(await where(), ban);
            assert.equal(await back(), hoi); assert.equal(await back(), ban, 'lùi trên câu hỏi là đóng câu hỏi'); assert.equal(await back(), hoi, 'không chồng hộp');
            await tap('dialog[open] [value=ok]'); assert.equal(await where(), 'hoi:' + game);
            assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
        });
        if (exit) await visit(game + ': thoát bằng nút thì không để lại mốc thừa', '', async ({ page, tap, where, back }) => {
            await tabChoi(tap); await tap(`#ngan-choi [data-hoi=${game}]`); await tap(start); await page.waitForTimeout(1800);
            await tap(exit); if (await page.locator('dialog[open] [value=ok]').count()) await tap('dialog[open] [value=ok]');
            assert.equal(await where(), 'hoi:' + game); assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
        });
    }

    await visit('bảng trong bàn đóng trước, bàn đóng sau', '', async ({ page, tap, where, back }) => {
        await tabChoi(tap); await tap('#ngan-choi [data-hoi=tienlen]'); await tap('#b-ngay'); await page.waitForTimeout(1500);
        await tap('[data-b=them]'); assert.equal(await page.locator('#b-them').isVisible(), true);
        assert.equal(await back(), 'hoi:tienlen+ban'); assert.equal(await page.locator('#b-them').isVisible(), false);
        assert.equal(await back(), 'hoi:tienlen+hop+ban');
    });

    await visit('tạo phòng: lùi từng bước', '', async ({ page, tap, where, back }) => {
        await page.evaluate(() => { RoomService.connect = async () => { }; App.currentUser = { uid: 'u1', isAnonymous: false, displayName: 'Chú Ba' }; });
        await tap('#btn-role-host'); await tap('.pn-muc'); await tap('.mode-card');
        const buoc = () => page.evaluate(() => PhongNhanh.step);
        assert.equal(await buoc(), 3); await back(); assert.equal(await buoc(), 2); await back(); assert.equal(await buoc(), 1);
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('đăng nhập giữa chừng: lùi về nơi vừa hỏi', '', async ({ page, tap, where, back }) => {
        await page.evaluate(() => { RoomService.connect = async () => { }; });
        await tap('#btn-role-player'); await tap('#join-login'); assert.equal(await where(), 'auth');
        assert.equal(await back(), 'player-join'); assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('chơi thử: lùi là rời bàn thử', '', async ({ tap, where, back }) => {
        await tabChoi(tap); await tap('[data-demo=envelope]'); assert.equal(await where(), 'game-envelope');
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('mở từ link', '#giaothua=Nhà Ba', async ({ tap, where, back }) => {
        assert.equal(await where(), 'giao-thua'); await tap('#gt-tieu'); // đã chạm thì lùi về trang chủ
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('rời màn mở từ link thì lùi không mở lại màn đó', '#giaothua=Nhà Ba', async ({ page, tap, where, back }) => {
        await tap('#gt-tieu'); await tap('.site-header [data-go=home]'); assert.equal(await where(), 'home');
        assert.equal(await page.evaluate(() => location.hash), '');
        assert.equal(await back(), 'ra khoi web');
    });

    await visit('mở link trò rồi đi tiếp', '?hoi=loto', async ({ tap, where, back }) => {
        assert.equal(await where(), 'hoi:loto'); await tap('#hoi-back'); assert.equal(await where(), 'hoi:hub');
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    // Phòng thật cần Firebase, ở đây dựng bảng quản lý giả để thử đường đi.
    const phongGia = page => page.evaluate(() => {
        RoomService.connect = async () => { }; App.currentUser = { uid: 'u1', isAnonymous: false, displayName: 'Chú Ba' };
        window.auth = { currentUser: App.currentUser }; // màn TV chỉ mở cho chủ phòng
        window.vaoBang = () => { App.currentRoom = { code: '1234567', name: 'Nhà mình', ownerId: 'u1', preview: true, players: [], history: [], prizes: [] }; App.showScreen('screen-host-dashboard'); };
    });
    await visit('quản lý phòng: mở từ lịch sử thì lùi về lịch sử, mã QR và màn TV đóng trước', '', async ({ page, tap, where, back, wait }) => {
        await phongGia(page);
        await page.evaluate(() => App.showScreen('screen-history')); await wait(); await page.evaluate(() => vaoBang()); await wait();
        await page.evaluate(() => document.getElementById('qr-modal').classList.add('active')); await wait();
        assert.equal(await back(), 'host-dashboard'); assert.equal(await page.locator('#qr-modal.active').count(), 0);
        await tap('#btn-tv'); assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dang-chieu')), true);
        assert.equal(await back(), 'host-dashboard'); assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dang-chieu')), false);
        assert.equal(await back(), 'history'); assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('điền tài khoản nhận thưởng: lùi về bước trước rồi mới rời', '', async ({ page, where, back, wait }) => {
        await page.evaluate(() => { App.showScreen('screen-result'); document.getElementById('bank-info-section').style.display = 'block'; App.showPayoutStep('form'); }); await wait();
        assert.equal(await back(), 'result'); assert.equal(await page.locator('#payout-gate').isVisible(), true);
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    await visit('phóng to sạp: lùi là thu nhỏ', '', async ({ page, tap, where, back }) => {
        await tabChoi(tap); await tap('#ngan-choi [data-hoi=loto]'); await tap('.hoi-phong');
        assert.equal(await page.evaluate(() => document.body.classList.contains('dang-to')), true);
        assert.equal(await back(), 'hoi:loto'); assert.equal(await page.evaluate(() => document.body.classList.contains('dang-to')), false);
        assert.equal(await back(), 'home');
    });

    await visit('tiệm ảnh chưa ghép mặt nào thì lùi là đóng', '', async ({ tap, where, back }) => {
        await tap('#tab-do'); await tap('#open-photo'); assert.equal(await where(), 'home+hop');
        assert.equal(await back(), 'home'); assert.equal(await back(), 'ra khoi web');
    });

    // Ghép mặt thật cần ảnh người, ở đây gắn một khuôn mặt giả vào chỗ đầu tiên. Giả cũng phải đủ số đo:
    // hình áo tải xong sau đó thì tiệm ảnh vẽ luôn khuôn mặt này.
    const moNeo = 'dialog.showModal(); dialog.scrollTop = 0;';
    await visit('tiệm ảnh đã ghép mặt thì lùi phải hỏi lại', '', async ({ page, tap, where, back }) => {
        await tap('#tab-do'); await tap('#open-photo');
        await page.evaluate(() => window.ganMat());
        assert.equal(await back(), 'home+hop2', 'hỏi lại, tiệm ảnh còn nguyên');
        assert.equal(await back(), 'home+hop', 'lùi lần nữa là ở lại tiệm ảnh');
        assert.equal(await back(), 'home+hop2'); await tap('.hoi-lai .btn-gold');
        assert.equal(await where(), 'home'); assert.equal(await back(), 'ra khoi web');
    }, { 'photo.js': text => { assert.ok(text.includes(moNeo)); return text.replace(moNeo, moNeo + ' window.ganMat = () => { people[0].head = { id: 0, sprite: board(CROP, CROP), unit: UNIT, chinX: CROP / 2, chinY: CROP * .69, skin: [214, 164, 134], neck: [[180, 128, 100], [180, 128, 100]], span: 1.6, midX: 0, brow: 1.6 }; };'); } });

    assert.deepEqual(errors, []);
    await browser.close();
})().catch(error => { console.error(error); process.exit(1); });
