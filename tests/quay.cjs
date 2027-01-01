// Quay mặt lúc bóc bao, quay vòng và cào thẻ, với camera giả của Chromium và đúng các header của trang thật.
// Chạy: node tests/quay.cjs [thư mục lưu ảnh chụp]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const Gui = require('../gui.js');
const root = path.resolve(__dirname, '..');
const shots = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', svg: 'image/svg+xml' };
const config = require('../firebase.json').hosting.headers.find(h => h.source === '**').headers;
const headers = Object.fromEntries(config.map(h => [h.key.toLowerCase(), h.value]));

(async () => {
    const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-gpu', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    const open = async (width, height, hash) => {
        const context = await browser.newContext({ viewport: { width, height }, locale: 'vi-VN', permissions: ['camera', 'microphone'] });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('console', m => { if (/Content Security|Permissions policy/i.test(m.text()) && /media|blob|camera|microphone/i.test(m.text())) errors.push(m.text()); });
        await page.route('**/*', route => {
            const url = new URL(route.request().url());
            const file = path.join(root, url.pathname === '/' ? 'index.html' : url.pathname);
            if (url.host !== 'lixi.test' || !fs.existsSync(file)) return route.abort();
            route.fulfill({ body: fs.readFileSync(file), headers: { ...headers, 'content-type': types[path.extname(file).slice(1)] || 'application/octet-stream' } });
        });
        await page.goto('https://lixi.test/' + hash);
        await page.waitForFunction(() => typeof App !== 'undefined' && typeof Quay !== 'undefined' && document.fonts.status === 'loaded');
        const shot = async name => { if (shots) await page.screenshot({ path: path.join(shots, `quay-${name}-${width}.png`) }); };
        return { page, context, errors, shot };
    };
    const video = async (page, shot) => {
        await page.waitForSelector('dialog.quay-xem[open]', { timeout: 20000 });
        const info = await page.evaluate(async () => {
            const v = document.querySelector('.quay-xem video');
            await new Promise(r => v.readyState >= 2 ? r() : (v.onloadeddata = r));
            const size = (await (await fetch(v.src)).blob()).size;
            return { w: v.videoWidth, h: v.videoHeight, size };
        });
        assert.deepEqual([info.w, info.h], [540, 960]);
        assert.ok(info.size > 50000, 'video quá nhỏ: ' + info.size);
        // Xong thì camera phải tắt hẳn.
        assert.equal(await page.evaluate(() => Quay.cam), null);
        assert.equal(await page.locator('.quay-khung').count(), 0);
        await shot('xem');
        await page.click('.quay-bo');
        await page.waitForSelector('dialog.quay-xem', { state: 'detached' });
    };

    for (const [width, height] of [[390, 844], [320, 568], [1280, 800], [844, 390]]) {
        // Bao gửi qua link
        const gift = await open(width, height, '#bao=' + Gui.encode({ g: 'Chú Ba', n: 'Bé Na', s: 100000 }));
        await gift.page.waitForSelector('#screen-nhan.active .quay-nut');
        await gift.shot('moi');
        await gift.page.click('#screen-nhan .quay-nut');
        await gift.page.waitForSelector('.quay-khung');
        await gift.page.click('#nhan-bao');
        await gift.page.waitForFunction(() => Quay.prize);
        await gift.page.waitForTimeout(900);
        await gift.shot('dang');
        await video(gift.page, gift.shot);
        assert.deepEqual(gift.errors, []);
        await gift.context.close();

        // Bốc bao chơi thử: màn lật bao dùng chung với phòng thật
        const play = await open(width, height, '');
        await play.page.evaluate(() => { App.previewGame('envelope'); });
        await play.page.locator('.packet').first().click();
        await play.page.waitForSelector('#screen-result.is-waiting .quay-nut');
        await play.shot('niem-phong');
        const [button, envelope] = await Promise.all(['#screen-result .quay-cho', '#reveal-scene .bao'].map(s => play.page.locator(s).boundingBox()));
        const clear = button.y + button.height <= envelope.y || button.x + button.width <= envelope.x;
        assert.ok(clear, 'nút che bao ở ' + width + ' ' + JSON.stringify({ button, envelope }));
        await play.page.click('#screen-result .quay-nut');
        await play.page.waitForSelector('.quay-khung');
        await play.page.waitForFunction(() => Quay.eye.videoWidth > 0);
        await play.page.focus('#reveal-scene');
        await play.page.keyboard.press('Enter');
        await video(play.page, play.shot);
        assert.deepEqual(play.errors, []);
        await play.context.close();
    }

    // Vòng quay và cào thẻ chơi thử: bật camera ở màn chơi, ghi liền sang màn kết quả
    const games = {
        wheel: { screen: '#screen-game-wheel', caption: 'Khách du xuân quay được', play: page => page.click('#spinBtn') },
        scratch: {
            screen: '#screen-game-scratch', caption: 'Khách du xuân cào được',
            play: async page => {
                await page.locator('.scratch-card-item').first().click();
                // Cào bằng chuột thật, chà ngang cho tới khi lớp bạc bong
                await page.waitForSelector('#scratch-overlay.active');
                // Khung camera không được đè lên thẻ đang cào, và chưa chạm thì chưa ghi.
                if (await page.locator('.quay-khung').count()) {
                    const [cam, card] = await Promise.all(['.quay-khung', '#scratchCanvas'].map(s => page.locator(s).boundingBox()));
                    assert.ok(cam.x >= card.x + card.width || cam.y >= card.y + card.height || cam.y + cam.height <= card.y, 'khung camera đè thẻ cào ' + JSON.stringify({ cam, card }));
                    assert.equal(await page.evaluate(() => Quay.rec), null);
                }
                // Đợi thẻ phóng xong mới đo: đo giữa chừng thì nét cào chỉ trúng một góc thẻ.
                await page.evaluate(() => Promise.all(document.getElementById('scratch-overlay').getAnimations({ subtree: true }).filter(a => a.effect.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
                const box = await page.locator('#scratchCanvas').boundingBox();
                await page.mouse.move(box.x + box.width * .2, box.y + box.height * .2);
                await page.mouse.down();
                for (const y of [.2, .4, .6]) for (const x of [.2, .5, .8, .5]) await page.mouse.move(box.x + box.width * x, box.y + box.height * y, { steps: 3 });
                // Nét cào được vẽ ở khung hình kế tiếp, nhấc tay ngay thì chưa kịp vẽ.
                await page.waitForTimeout(100);
                await page.mouse.up();
            }
        }
    };
    // Kim dừng hay lớp bạc vừa bong là số lộc đã lên video, lúc đó vẫn còn ở màn chơi.
    const seen = page => page.waitForFunction(() => Quay.prize && document.body.dataset.screen !== 'screen-result' && { ...Quay.prize }, null, { timeout: 20000, polling: 'raf' });
    for (const [width, height] of [[390, 844], [320, 568], [390, 664], [1280, 800], [844, 390]]) for (const [mode, game] of Object.entries(games)) {
        const play = await open(width, height, '');
        // Máy đang bận thì màn kết quả mở chậm hơn 5 giây quay thêm, nên ở đây phép thử tự bấm dừng.
        // Đoạn tự dừng sau 5 giây đã được thử ở bao gửi link và bốc bao phía trên.
        await play.page.evaluate(() => { Quay.TAIL = Quay.LIMIT = 600000; });
        await play.page.evaluate(mode => { App.previewGame(mode); }, mode);
        await play.page.waitForSelector(game.screen + '.active .quay-nut');
        await play.shot(mode + '-moi');
        // Nút camera của vòng quay phải thấy được ngay, khỏi kéo
        if (mode === 'wheel' && width < height) {
            await play.page.waitForTimeout(1200);
            const nut = await play.page.locator(game.screen + ' .quay-nut').boundingBox();
            assert.ok(nut.y + nut.height <= height, 'nút camera rớt ngoài màn ' + width + 'x' + height + ' ' + JSON.stringify(nut));
        }
        await play.page.click(game.screen + ' .quay-nut');
        await play.page.waitForFunction(() => Quay.eye?.videoWidth > 0);
        await play.shot(mode + '-bat');
        const shown = seen(play.page); // canh từ trước: vé cào chỉ đứng lại chưa tới một giây
        await game.play(play.page);
        const prize = await (await shown).jsonValue(); // lấy ngay lúc thấy, máy chậm thì đoạn quay thêm có thể hết trước
        assert.equal(prize.caption, game.caption);
        await play.shot(mode + '-so');
        // Sang màn kết quả vẫn đang ghi, số trên video trùng số trên thiệp.
        await play.page.waitForSelector('#screen-result.active.is-open');
        // Máy chậm thì thiệp mở vừa lúc ghi xong, khi đó bảng xem video đã hiện.
        assert.ok(await play.page.evaluate(() => Quay.rec?.state === 'recording' || !!document.querySelector('dialog.quay-xem[open]')), 'sang màn kết quả thì mất đoạn đang ghi');
        await play.page.waitForFunction(amount => document.querySelector('#result-prize').textContent === amount, prize.amount);
        await play.shot(mode + '-ket-qua');
        await play.page.evaluate(() => Quay.stop());
        await video(play.page, play.shot);

        // Chơi tiếp: nút hiện lại, không bật camera thì chơi như thường
        await play.page.click('#btn-play-again');
        await play.page.waitForSelector(game.screen + '.active .quay-nut:enabled');
        await game.play(play.page);
        await play.page.waitForSelector('#screen-result.active.is-open', { timeout: 20000 });
        assert.equal(await play.page.evaluate(() => Quay.cam), null);
        assert.equal(await play.page.locator('.quay-khung, dialog.quay-xem').count(), 0);

        // Thấy số rồi bấm chơi tiếp ngay, chưa hết đoạn quay thêm: video vẫn đưa ra, camera tắt
        await play.page.click('#btn-play-again');
        await play.page.click(game.screen + ' .quay-nut');
        await play.page.waitForFunction(() => Quay.eye?.videoWidth > 0);
        await game.play(play.page);
        await play.page.waitForSelector('#screen-result.active.is-open', { timeout: 20000 });
        assert.equal(await play.page.evaluate(() => Quay.rec?.state), 'recording');
        // Nút còn đang chạy hiệu ứng, chờ nó đứng yên thì đoạn quay thêm đã hết: gửi thẳng cú bấm.
        await play.page.locator('#btn-play-again').dispatchEvent('click');
        assert.equal(await play.page.evaluate(() => Quay.rec), null);
        await video(play.page, play.shot);
        await play.page.waitForSelector(game.screen + '.active .quay-nut:enabled');

        // Bật camera rồi rời màn chơi: camera phải tắt
        await play.page.click(game.screen + ' .quay-nut');
        await play.page.waitForSelector('.quay-khung');
        await play.page.evaluate(() => { window.tracks = Quay.cam.getTracks(); App.showScreen('screen-home'); });
        await play.page.waitForFunction(() => window.tracks.every(t => t.readyState === 'ended') && !document.querySelector('.quay-khung'));

        // Máy không cho quay: vẫn chơi ra kết quả
        await play.page.evaluate(mode => {
            navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
            App.previewGame(mode);
        }, mode);
        await play.page.click(game.screen + ' .quay-nut');
        await play.page.waitForFunction(screen => /Chưa mở được camera/.test(document.querySelector(screen + ' .quay-ghi').textContent), game.screen);
        await game.play(play.page);
        await play.page.waitForSelector('#screen-result.active.is-open', { timeout: 20000 });
        assert.equal(await play.page.locator('dialog.quay-xem').count(), 0);
        assert.deepEqual(play.errors, []);
        await play.context.close();
    }

    // Bao giật (giả lập dữ liệu, không cần máy chủ)
    const grab = await open(390, 844, '');
    await grab.page.evaluate(() => {
        const bag = { total: 100000, count: 3, taken: [], ownerId: 'chu', ownerName: 'Chú Ba', message: 'Giật lẹ' };
        const claims = [];
        let onBag, onClaims;
        Giat.signIn = async () => 'khach';
        Giat.ref = () => ({
            onSnapshot: (options, next) => { onBag = () => next({ exists: true, metadata: {}, data: () => bag }); onBag(); return () => { }; },
            collection: () => ({ orderBy: () => ({ onSnapshot: next => { onClaims = () => next({ docs: claims.map(c => ({ data: () => c })) }); onClaims(); return () => { }; } }) })
        });
        Giat.grab = async (id, name) => { bag.taken.push('khach'); claims.push({ uid: 'khach', name, amount: 45000 }); onBag(); onClaims(); return 45000; };
        Giat.show('abc');
    });
    await grab.page.click('#screen-giat .quay-nut');
    await grab.page.waitForFunction(() => Quay.eye?.videoWidth > 0);
    await grab.page.fill('#giat-nguoi', 'Bé Na');
    await grab.page.click('#screen-giat .gui-form button[type=submit]');
    await grab.page.waitForFunction(() => Quay.prize?.amount.includes('45'));
    await video(grab.page, grab.shot);
    assert.deepEqual(grab.errors, []);
    await grab.context.close();

    // Bật camera rồi bỏ đi: camera phải tắt
    const leave = await open(390, 844, '#bao=' + Gui.encode({ g: 'Chú Ba', s: 20000 }));
    await leave.page.click('#screen-nhan .quay-nut');
    await leave.page.waitForSelector('.quay-khung');
    await leave.page.evaluate(() => { window.tracks = Quay.cam.getTracks(); App.showScreen('screen-home'); });
    await leave.page.waitForFunction(() => window.tracks.every(t => t.readyState === 'ended') && !document.querySelector('.quay-khung'));

    // Không cho quyền thì vẫn bóc được bình thường
    await leave.page.evaluate(() => {
        navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'));
        Gui.show(Gui.tidy({ g: 'Chú Ba', s: 20000 }));
    });
    await leave.page.click('#screen-nhan .quay-nut');
    await leave.page.waitForFunction(() => /Chưa mở được camera/.test(document.querySelector('#screen-nhan .quay-ghi').textContent));
    await leave.page.click('#nhan-bao');
    await leave.page.waitForSelector('.nhan-thu');
    assert.equal(await leave.page.locator('dialog.quay-xem').count(), 0);
    assert.deepEqual(leave.errors, []);
    await browser.close();
    console.log('quay: ok');
})().catch(error => { console.error(error); process.exit(1); });
