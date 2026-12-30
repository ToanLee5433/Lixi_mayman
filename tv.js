// Màn hình cả nhà: chủ phòng chiếu phòng lì xì lên TV. Chỉ đọc dữ liệu phòng mà màn quản lý đang nghe:
// tên, giải và lượt chơi. Không bao giờ đụng tới tài khoản ngân hàng.
window.Tv = (() => {
    const root = document.createElement('div');
    root.id = 'man-tv'; root.hidden = true; root.tabIndex = -1;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Màn hình cả nhà');
    root.innerHTML = `
        <canvas class="tv-phao" aria-hidden="true"></canvas>
        <header class="tv-dau">
            <div class="tv-ten"><span>Phòng lì xì</span><h2></h2></div>
            <p class="tv-mang" hidden>Mất mạng, đang chờ nối lại…</p>
            <div class="tv-nut">
                <button type="button" class="btn btn-sm" data-xoay hidden></button>
                <button type="button" class="btn btn-sm" data-tv="tieng"></button>
                <button type="button" class="btn btn-sm" data-tv="toan">Toàn màn hình</button>
                <button type="button" class="btn btn-sm" data-tv="dong">Thoát</button>
            </div>
        </header>
        <section class="tv-san" aria-live="polite"></section>
        <aside class="tv-bang">
            <h3>Bảng lộc</h3>
            <ol></ol>
            <p class="tv-trong">Chưa ai mở bao. Ai xông đất bảng này đây?</p>
            <dl><div><dt>Người chơi</dt><dd class="tv-nguoi"></dd></div><div><dt>Lượt mở</dt><dd class="tv-luot"></dd></div><div><dt>Tổng lộc</dt><dd class="tv-tong"></dd></div></dl>
        </aside>
        <footer class="tv-duoi">
            <div class="tv-moi"><div class="tv-qr"></div><p>Quét để vào<strong></strong></p></div>
            <ul></ul>
        </footer>`;
    document.body.append(root);

    const q = selector => root.querySelector(selector);
    const stage = q('.tv-san'), sky = new KhungHat(q('.tv-phao'), { max: 7000, sharp: 1.5 });
    // Máy người chơi còn đang quay, đang cào: TV hồi hộp chừng đó rồi mới báo, khỏi lộ trước
    const suspense = { wheel: 8500, envelope: 6000, scratch: 9000 };
    let room = null, shown = 0, timer = 0, pulse = 0, busy = false, opener = null, awake = null, idle = 0, scene = '';
    let tuned = false; // TV tự bật nhạc nền, trừ khi chủ phòng đang mở bài riêng
    const music = level => { if (!tuned) { if (!document.getElementById('bgMusic').paused) return; tuned = true; App.gameMusic('hoi'); } Nhac.level(level); };

    const make = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
    };
    const picture = (name, cls) => {
        const image = make('img', cls); image.src = 'art/3d/' + name + '.webp'; image.alt = '';
        return image;
    };
    // Hai người trùng tên thì kèm đuôi mã để khỏi nhận vơ lộc của nhau
    const nameOf = (uid, name) => {
        const twin = [...(room.players || []), ...(room.history || [])]
            .some(p => p.uid !== uid && (p.name || p.playerName) === name);
        return twin ? name + ' #' + String(uid).slice(-4) : name;
    };
    const announced = () => (room.history || []).slice(0, shown);
    const ranking = () => {
        const map = new Map();
        for (const x of announced()) {
            const row = map.get(x.uid) || { uid: x.uid, name: x.playerName, total: 0, count: 0 };
            row.total += Math.max(0, Number(x.value) || 0); row.count++;
            map.set(x.uid, row);
        }
        return [...map.values()].sort((a, b) => b.total - a.total);
    };
    const finished = () => !room.isOpen || App.isRoomExpired(room) || (room.removePrizeOnWin && !(room.prizes || []).length);

    function board() {
        const rows = ranking(), list = q('ol');
        list.replaceChildren(...rows.slice(0, 8).map((row, i) => {
            const item = make('li', i < 3 ? 'hang-' + (i + 1) : '');
            item.append(make('b', '', i + 1), make('span', '', nameOf(row.uid, row.name)), make('strong', '', App.formatMoney(row.total)));
            return item;
        }));
        q('.tv-trong').hidden = rows.length > 0;
        const history = announced();
        q('.tv-nguoi').textContent = (room.players || []).filter(p => !room.requireApproval || room.admissions?.[p.uid]).length;
        q('.tv-luot').textContent = history.length;
        q('.tv-tong').textContent = App.formatMoney(history.reduce((sum, x) => sum + Math.max(0, Number(x.value) || 0), 0));
        q('footer ul').replaceChildren(...history.slice(-4).reverse().map(x => {
            const item = make('li');
            item.append(make('span', '', nameOf(x.uid, x.playerName)), make('strong', '', x.prizeName));
            return item;
        }));
    }

    // Lúc không có ai đang mở bao: mời vào phòng, hoặc vinh danh khi phòng đã xong
    function rest() {
        busy = false; if (!root.hidden) music(1);
        const top = ranking(), done = finished();
        const waiting = !done && HenGio.pending(room);
        const next = done ? 'xong:' + top.slice(0, 3).map(r => r.uid + r.total).join() : waiting ? 'hen:' + room.openAtMs : 'moi';
        root.classList.toggle('dang-moi', !done);
        root.classList.toggle('da-xong', done); // phòng đã xong thì thôi mời quét vào
        if (next === scene) return;
        scene = next;
        if (!done) {
            const box = make('div', 'tv-cho');
            const words = make('div');
            words.append(make('p', '', 'Mã phòng'), make('strong', 'tv-ma', room.code), make('p', 'tv-loi', room.greeting || 'Quét mã, ' + ({ wheel: 'quay vòng lộc', scratch: 'chọn thẻ và cào' }[room.mode] || 'chọn bao lì xì') + ', cả nhà cùng hóng!'));
            const code = make('div', 'tv-qr-to');
            box.append(code, words);
            stage.replaceChildren(box);
            if (waiting) {
                const clock = make('div', 'hen-dem');
                words.append(make('p', 'tv-hen', 'Mở bao lúc ' + HenGio.when(room.openAtMs)), clock);
                HenGio.countdown(clock, room.openAtMs, () => {
                    if (root.hidden) return;
                    Sound.play('nohu'); celebrate(9); scene = ''; rest();
                });
            }
            drawQr(code, 360);
            return;
        }
        const box = make('div', 'tv-vinh');
        box.append(make('h3', '', top.length ? 'Bảng vàng' : 'Phòng đang khóa'));
        const podium = make('div', 'tv-buc');
        top.slice(0, 3).forEach((row, i) => {
            const step = make('div', 'hang-' + (i + 1));
            step.append(make('b', '', i + 1), make('span', '', nameOf(row.uid, row.name)), make('strong', '', App.formatMoney(row.total)));
            podium.append(step);
        });
        box.append(podium);
        stage.replaceChildren(box);
        if (!top.length) return;
        // Mỗi bậc bước lên một tiếng trống, hạng nhất thì pháo nổ
        const steps = [.35, .95, 1.65].slice(3 - Math.min(3, top.length)); steps.forEach((at, i) => Sound.play(i === steps.length - 1 ? 'chop' : 'trong', { delay: at }));
        clearTimeout(timer); timer = setTimeout(() => { if (root.hidden || busy) return; Sound.play('bigwin'); celebrate(8); Vfx.rain('xu', 50, 2.4); Vfx.burst(box.querySelector('.hang-1') || box, 'hoa', { n: 40 }); }, 1700);
    }

    // Lần lượt công bố từng lượt mới, đông quá thì đi nhanh hơn
    function advance() {
        clearTimeout(timer);
        const event = (room.history || [])[shown];
        if (!event) return rest();
        busy = true; scene = '';
        root.classList.remove('dang-moi');
        const rush = (room.history.length - shown) > 3;
        const card = make('div', 'tv-hoi');
        card.append(picture('i-boc-lon', 'tv-bao'), make('p', 'tv-nguoi-choi', nameOf(event.uid, event.playerName)), make('p', '', 'đang mở bao…'));
        stage.replaceChildren(card);
        Sound.play('drum'); music(3);
        const wait = rush ? 1500 : suspense[room.mode] || 4500, bag = card.firstElementChild;
        // Bao rung mạnh dần theo nhịp tim cho tới lúc mở
        clearInterval(pulse); let n = 0; const total = wait / 760; if (!rush) pulse = setInterval(() => { n++; Sound.play('tim', { vol: .6 + n / total * .6 }); Vfx.shake(bag, 4 + n / total * 12, 380); if (n / total > .5) Vfx.burst(bag, 'sao', { n: 5, power: 300 }); }, 760);
        timer = setTimeout(() => reveal(event, rush), wait);
    }

    function reveal(event, rush) {
        shown++; clearInterval(pulse);
        const money = Number(event.value) || 0, extra = event.prizeValue === -1;
        const card = make('div', 'tv-trung' + (money >= 100000 ? ' dam' : ''));
        card.append(
            picture(extra || money > 0 ? 'de-vui-vua' : 'dau-thuong', 'tv-de'),
            make('p', 'tv-nguoi-choi', nameOf(event.uid, event.playerName)),
            make('p', 'tv-qua chu-kim', event.prizeName),
            make('p', '', extra ? (event.extraTurnGranted === false ? 'Hết hạn mức lượt tặng rồi nha!' : 'Được mở thêm một bao nữa!')
                : money >= 100000 ? 'Trúng đậm! Khao cả nhà đi nào!' : money > 0 ? 'Lộc về đầy tay!' : 'Lộc tinh thần, quý hơn vàng!')
        );
        stage.replaceChildren(card);
        board();
        // Tiền càng to thì mừng càng lớn: xu bay từ tấm thiệp, số chạy từ 0, pháo nở phía sau
        const level = money >= 500000 ? 4 : money >= 100000 ? 3 : money > 0 || extra ? 2 : 1;
        music(1); Vfx.celebrate(level, card.querySelector('.tv-qua')); celebrate([0, 1, 3, 6, 9][level]);
        timer = setTimeout(advance, rush ? 2500 : 7000);
    }

    // ---------- Pháo hoa ----------
    function celebrate(count) {
        if (App.lite || Vfx.quiet()) return;
        Vfx.volley(sky, count, { over: count * .3, area: [.1, .9, .12, .5], rich: 1, loud: .7 });
    }

    // ---------- Mã QR, toàn màn hình, giữ màn hình sáng ----------
    async function drawQr(box, size) {
        const url = location.origin + location.pathname + '?room=' + room.code;
        if (typeof QRCode === 'undefined') {
            App._qrPromise ||= new Promise(resolve => {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
                script.crossOrigin = 'anonymous';
                script.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU';
                script.onload = script.onerror = resolve;
                document.head.append(script);
            });
            await App._qrPromise;
        }
        box.replaceChildren();
        if (typeof QRCode === 'undefined') { box.hidden = true; return; }
        box.hidden = false;
        new QRCode(box, { text: url, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
    }
    async function wake() {
        try { if (!root.hidden && !document.hidden) awake = await navigator.wakeLock?.request('screen'); } catch { /* máy không cho thì thôi */ }
    }
    // Điện thoại thì toàn màn cả trang: khung đã tự toàn màn hình không quay ngang được (xoay.js)
    const full = () => (Xoay.cam() ? document.documentElement : root).requestFullscreen?.().catch(() => {});
    const soundLabel = () => { q('[data-tv="tieng"]').textContent = document.getElementById('game-sound').checked ? 'Tiếng: bật' : 'Tiếng: tắt'; };
    const online = () => { q('.tv-mang').hidden = navigator.onLine; };
    function stir() {
        root.classList.remove('lang'); clearTimeout(idle);
        idle = setTimeout(() => root.classList.add('lang'), 3500);
    }

    function update(next) {
        if (root.hidden || next.code !== room.code) return;
        room = next;
        const length = (room.history || []).length;
        if (length < shown) { shown = length; scene = ''; } // phòng cũ vừa đặt lại
        q('.tv-ten h2').textContent = room.name;
        board();
        if (!busy) advance();
    }

    function open() {
        const r = App.currentRoom;
        if (!r || r.ownerId !== window.auth?.currentUser?.uid) return;
        room = r; shown = (r.history || []).length; busy = false; scene = '';
        opener = document.activeElement;
        for (const node of document.body.children) if (node !== root && !node.inert) { node.inert = true; node.dataset.tvKhoa = ''; }
        root.hidden = false; document.documentElement.classList.add('dang-chieu');
        q('.tv-ten h2').textContent = r.name;
        q('.tv-moi strong').textContent = r.code;
        drawQr(q('.tv-qr'), 160);
        Sound.init(); soundLabel(); online(); board(); rest(); stir(); full(); wake(); Xoay.gan(root);
        root.focus();
    }
    function close() {
        if (root.hidden) return;
        clearTimeout(timer); clearTimeout(idle); clearInterval(pulse); sky.clear(); if (tuned) { tuned = false; App.gameMusic(null); }
        root.hidden = true; document.documentElement.classList.remove('dang-chieu');
        for (const node of document.querySelectorAll('[data-tv-khoa]')) { node.inert = false; delete node.dataset.tvKhoa; }
        Xoay.go(root); if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        awake?.release().catch(() => {}); awake = null;
        opener?.focus?.();
    }

    root.addEventListener('click', event => {
        const action = event.target.closest('[data-tv]')?.dataset.tv;
        if (action === 'dong') close();
        if (action === 'toan') document.fullscreenElement ? document.exitFullscreen() : full();
        if (action === 'tieng') { document.getElementById('game-sound').click(); Sound.init(); soundLabel(); }
    });
    root.addEventListener('pointermove', stir);
    root.addEventListener('pointerdown', stir);
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !root.hidden) close(); });
    document.addEventListener('visibilitychange', wake);
    addEventListener('online', online); addEventListener('offline', online);
    // Rời màn quản lý (đăng xuất, đổi phòng) thì TV tắt theo
    const dashboard = document.getElementById('screen-host-dashboard');
    new MutationObserver(() => { if (!dashboard.classList.contains('active')) close(); })
        .observe(dashboard, { attributes: true, attributeFilter: ['class'] });
    document.getElementById('btn-tv').addEventListener('click', open);

    return { update, close, get open() { return !root.hidden; } };
})();
