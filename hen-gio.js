// Hẹn giờ mở bao: chủ phòng làm phòng trước, người chơi vào chờ, đúng giờ mới được quay, bốc, cào.
// firestore.rules mới là chỗ chặn mở sớm; ở đây chỉ lo giao diện và đồng hồ.
window.HenGio = (() => {
    const $ = id => document.getElementById(id);
    const DAY = 86400000, MAX = 59 * DAY;
    const MUNG1 = Date.UTC(2027, 1, 5, 17); // 0 giờ 6/2/2027 giờ Việt Nam
    let skew = 0, synced = null, waiting = null, board = null, boardFor = '';

    const now = () => Date.now() + skew;
    // Đồng hồ máy có thể lệch, lấy giờ từ máy chủ đang phát trang (chính xác tới giây là đủ)
    function sync() {
        synced ||= (async () => {
            const before = Date.now();
            const reply = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout?.(4000) }); // mạng treo thì thôi, dùng giờ máy
            const server = Date.parse(reply.headers.get('date'));
            if (server) skew = server + 500 - (before + Date.now()) / 2;
        })().catch(() => { synced = null; });
        return synced;
    }
    const pending = room => !!room && !room.preview && room.openAtMs > now();
    const when = ms => new Date(ms).toLocaleString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

    // Bốn ô ngày, giờ, phút, giây. Trả về hàm dừng; ô bị gỡ khỏi trang thì tự dừng.
    function countdown(box, target, done) {
        const cells = ['ngày', 'giờ', 'phút', 'giây'].map(unit => {
            const cell = document.createElement('span'), number = document.createElement('b');
            cell.append(number, unit);
            return cell;
        });
        box.replaceChildren(...cells);
        let timer = 0, beat = 0;
        const stop = () => clearInterval(timer);
        const tick = () => {
            if (!box.isConnected) return stop();
            // Chờ dư nửa giây cho chắc máy chủ cũng đã sang giờ mở
            const left = target + 500 - now();
            const s = Math.max(0, Math.ceil(left / 1000));
            [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]
                .forEach((value, i) => { cells[i].firstChild.textContent = String(value).padStart(2, '0'); });
            cells[0].hidden = s < 86400;
            // Mười giây cuối: mỗi giây một nhịp trống, càng gần càng dồn
            if (s <= 10 && s > 0 && s !== beat && box.offsetParent) { beat = s; Sound.play('dem', { pitch: 1 + (10 - s) * .035, vol: .8 + (10 - s) * .04 }); Sound.play('tim', { delay: .5, vol: .7 }); Vfx.pop(cells[3], 1.22, 380); Vfx.ring(cells[3], { size: s <= 3 ? 300 : 190, life: .6, mo: .6 }); }
            if (left <= 0) { stop(); done(); }
        };
        timer = setInterval(tick, 250);
        tick();
        return stop;
    }

    // ---------- Màn Tạo phòng ----------
    const picker = $('host-open-at');
    const scheduled = () => document.querySelector('input[name="gio-mo"]:checked').value === 'hen';
    const local = ms => new Date(ms - new Date(ms).getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    function preview() {
        $('hen-chon').hidden = !scheduled();
        const at = new Date(picker.value).getTime();
        $('hen-xem').textContent = !at ? 'Chọn ngày giờ mở.'
            : at <= Date.now() ? 'Giờ này qua mất rồi, chọn giờ khác nha.'
            : 'Mở lúc ' + when(at);
    }
    function preset(kind) {
        let at = kind === 'giaothua' ? MUNG1 : kind === 'mung1' ? MUNG1 + 8 * 3600000 : new Date().setHours(20, 0, 0, 0);
        if (kind === 'toi' && at <= Date.now() + 60000) at += DAY;
        picker.value = local(at);
        preview();
    }
    // Khách bấm ô Hẹn giờ ở trang chủ: bật sẵn, gợi ý giao thừa nếu còn kịp
    function bat() {
        document.querySelector('input[name="gio-mo"][value="hen"]').checked = true;
        preset(MUNG1 > Date.now() + 60000 && MUNG1 < Date.now() + MAX ? 'giaothua' : 'toi');
    }
    // Trả về 0 (mở ngay), mốc giờ, hoặc null khi giờ nhập chưa dùng được
    function read() {
        if (!scheduled()) return 0;
        const at = new Date(picker.value).getTime();
        const wrong = !at ? 'Chọn ngày giờ mở bao đã nha.'
            : at < Date.now() + 60000 ? 'Giờ mở cần sau bây giờ ít nhất 1 phút.'
            : at > Date.now() + MAX ? 'Hẹn xa nhất là 59 ngày thôi.' : '';
        if (!wrong) return at;
        App.showToast(wrong, 'error'); Sound.play('error');
        return null;
    }
    function reset() {
        document.querySelector('input[name="gio-mo"][value="ngay"]').checked = true;
        picker.value = '';
        preview();
    }

    // ---------- Màn quản lý của chủ phòng ----------
    function dashboard(room) {
        const panel = $('hen-phong'), key = pending(room) ? room.code + ':' + room.openAtMs : '';
        panel.hidden = !key;
        if (key === boardFor) return;
        board?.();
        boardFor = key;
        if (!key) return;
        panel.querySelector('strong').textContent = when(room.openAtMs);
        board = countdown(panel.querySelector('.hen-dem'), room.openAtMs, () => {
            panel.hidden = true; boardFor = '';
            if (!$('screen-host-dashboard').classList.contains('active') || App.currentRoom?.code !== room.code) return;
            App.updateRoomStatusUI(App.currentRoom); App.updateCountdown();
            App.showToast('Tới giờ rồi, mời cả nhà mở bao!'); Vfx.celebrate(2, { x: innerWidth / 2, y: innerHeight * .4 });
        });
    }
    async function openNow() {
        const room = App.currentRoom;
        if (!pending(room) || !await App.ask('Mở cho cả nhà chơi ngay bây giờ? Mở rồi thì không hẹn lại được.', 'Mở ngay')) return;
        try { await Fair.openNow(room.code); }
        catch { App.showToast('Chưa mở được phòng. Kiểm tra mạng rồi thử lại.', 'error'); }
    }

    // ---------- Màn chờ của người chơi ----------
    function stopWaiting() {
        if (!waiting) return;
        waiting.listener?.(); waiting.clock?.();
        waiting = null;
    }
    function wait(room) {
        stopWaiting();
        const mine = waiting = { at: room.openAtMs, open: room.isOpen };
        const note = text => { $('cho-ghi').textContent = text; };
        const ready = 'Bạn đã vào phòng. Cứ để màn hình này, tới giờ là tự mở.';
        $('cho-ten').textContent = room.name;
        $('cho-loi').textContent = room.greeting || '';
        note(ready);
        App.showScreen('screen-cho-mo');

        let entering = false;
        const enter = async () => {
            if (waiting !== mine || entering || mine.at > now()) return;
            if (!mine.open) return note('Tới giờ rồi mà chủ phòng đang khóa. Đợi chút nha.');
            entering = true;
            note('Tới giờ! Đang mở bao…');
            const fresh = await Storage.getRoom(room.code);
            entering = false;
            if (waiting !== mine) return;
            if (!fresh) return void setTimeout(enter, 2000);
            stopWaiting();
            Vfx.celebrate(3, { x: innerWidth / 2, y: innerHeight * .4 });
            App.currentRoom = fresh;
            App.enterGame(fresh);
        };
        const start = () => {
            mine.clock?.();
            $('cho-gio').textContent = when(mine.at);
            mine.clock = countdown($('cho-dem'), mine.at, enter);
        };
        start();
        // Chủ phòng mở sớm hoặc khóa phòng thì màn chờ biết ngay
        mine.listener = Fair.room(room.code).onSnapshot(snap => {
            const data = snap.data();
            if (!data || snap.metadata.hasPendingWrites || waiting !== mine) return;
            const at = data.openAt?.toMillis() || 0, changed = at !== mine.at, reopened = data.isOpen && !mine.open;
            mine.at = at; mine.open = data.isOpen;
            note(data.isOpen ? ready : 'Chủ phòng đang khóa phòng. Đợi chút nha.');
            if (changed) start();
            else if (reopened) enter();
        }, () => note('Mất kết nối với phòng. Bấm Rời phòng rồi vào lại nha.'));
    }

    document.querySelectorAll('input[name="gio-mo"]').forEach(radio => radio.addEventListener('change', () => {
        if (scheduled() && !picker.value) preset('toi'); else preview();
    }));
    document.querySelectorAll('[data-hen]').forEach(button => button.addEventListener('click', () => preset(button.dataset.hen)));
    picker.addEventListener('input', preview);
    $('btn-open-now').addEventListener('click', openNow);
    $('back-cho-mo').addEventListener('click', () => App.showScreen('screen-home'));

    return { sync, now, pending, when, countdown, scheduled, bat, read, reset, dashboard, wait, stopWaiting };
})();
