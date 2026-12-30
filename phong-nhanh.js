// Tạo phòng 3 bước: mức lộc, trò chơi, gửi mã. Chỉ lo chuyển bước;
// đọc dữ liệu và tạo phòng vẫn là App.createRoom.
window.PhongNhanh = (() => {
    const $ = id => document.getElementById(id);
    const screen = $('screen-host-create');
    const MODES = { wheel: 'Vòng quay', envelope: 'Bốc thăm', scratch: 'Cào thẻ' };
    let step = 1;

    // Danh sách giải phải hợp lệ mới cho đi tiếp, khỏi tới bước cuối mới báo lỗi
    function prizesReady() {
        const prizes = App.readPrizes('prize-list');
        const ok = prizes.length >= 2 && prizes.every(p => p.weight >= .01 && p.value <= 1e9 && +p.weight.toFixed(2) === p.weight)
            && prizes.reduce((sum, p) => sum + Math.round(p.weight * 100), 0) === 10000;
        if (ok) return true;
        $('pn-tu-dat').open = true;
        App.showToast('Cần ít nhất 2 giải và tổng tỉ lệ đúng 100%. Bấm “Chia đều” cho lẹ.', 'error');
        Sound.play('error');
        return false;
    }
    function summary() {
        const picked = screen.querySelector('.pn-muc[aria-pressed="true"] b');
        const prizes = App.readPrizes('prize-list');
        const top = Math.max(0, ...prizes.map(p => p.value)), tien = prizes.filter(p => p.value > 0), khac = prizes.length - tien.length;
        $('pn-tom').textContent = [picked ? 'Mức ' + picked.textContent : 'Giải tự đặt',
            !tien.length ? prizes.length + ' lời chúc, không có tiền' : tien.length + ' giải tiền' + (khac ? ' + ' + khac + ' kết quả khác' : '') + ', to nhất ' + App.formatMoney(top),
            MODES[App.selectedMode]].join(' · ');
        // Chủ phòng cần biết mình sẽ tốn tối đa bao nhiêu trước khi bấm tạo.
        const tong = tien.reduce((sum, p) => sum + p.value, 0), tb = Math.round(tien.reduce((sum, p) => sum + p.value * p.weight, 0) / 100);
        const quy = $('pn-quy');
        quy.hidden = !tien.length;
        quy.textContent = $('host-remove-prize').checked ? `Quỹ ${App.formatMoney(tong)} · ${prizes.length} bao, mỗi bao chỉ trúng một lần.`
            : `Chưa giới hạn tổng tiền: giải lặp lại được, trung bình mỗi lượt khoảng ${App.formatMoney(tb)}. Muốn quỹ cố định thì bật “Lì xì đã mở sẽ được loại bỏ” trong Tuỳ chỉnh thêm.`;
        const turns = $('host-max-turns').value || 1;
        // Giải lặp lại được thì không có trần, chỉ ước được theo số người dự kiến.
        const nguoi = Math.min(500, Math.max(0, Math.floor(Number($('pn-so-nguoi').value) || 0)));
        $('pn-nguoi').hidden = !tien.length || $('host-remove-prize').checked;
        $('pn-uoc').textContent = nguoi ? `Ước tính khoảng ${App.formatMoney(Math.round(tb * nguoi * turns / 1000) * 1000)}. Đây không phải mức trần.` : '';
        const timer = $('host-timer');
        const approval = $('host-approval').checked, google = $('host-google').checked;
        $('pn-mac-dinh').textContent = [turns + ' lượt mỗi người',
            Number(timer.value) ? 'phòng mở ' + timer.selectedOptions[0].textContent : 'không giới hạn thời gian',
            approval ? 'bạn duyệt từng người' : google ? 'chỉ tài khoản Google' : 'ai có mã là vào được',
        ].join(' · ') + '.' + (top && !(approval && google) ? ' Giải tiền mặt thì nên bật cả duyệt người và Google trong “Tuỳ chỉnh thêm”.' : '');
    }
    function go(next, focus = true) {
        if (next > 1 && step === 1 && !prizesReady()) return;
        step = next;
        screen.querySelectorAll('[data-man]').forEach(panel => { panel.hidden = Number(panel.dataset.man) !== step; });
        screen.querySelectorAll('[data-buoc]').forEach(button => {
            const n = Number(button.dataset.buoc);
            button.classList.toggle('xong', n < step);
            if (n === step) button.setAttribute('aria-current', 'step');
            else button.removeAttribute('aria-current');
        });
        if (step === 3) {
            const name = $('host-room-name');
            if (!name.value.trim()) name.value = 'Lì xì Tết nhà mình';
            summary();
        }
        $('pn-hen').hidden = step === 3 || !window.HenGio?.scheduled();
        if (!focus) return;
        window.scrollTo({ top: 0, behavior: 'instant' });
        const heading = screen.querySelector('[data-man="' + step + '"] .pn-hoi');
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
    }
    // Mỗi lần mở màn đều bắt đầu từ bước 1, lựa chọn cũ vẫn còn đó. Riêng giờ hẹn thì không giữ:
    // bấm "Tạo phòng" là mở ngay, chỉ lối "Hẹn giờ" mới bật lịch, kẻo phòng thường bị khoá tới giao thừa.
    const start = hen => { if (hen) window.HenGio?.bat(); else window.HenGio?.reset(); go(1, false); };
    function back() {
        if (step === 1) return false;
        go(step - 1);
        return true;
    }

    // app.js đã gắn việc chọn mẫu và chọn trò; ở đây chỉ chuyển bước sau đó
    screen.querySelectorAll('.pn-muc').forEach(card => card.addEventListener('click', () => go(2)));
    screen.querySelectorAll('.mode-card').forEach(card => card.addEventListener('click', () => go(3)));
    screen.querySelectorAll('[data-buoc]').forEach(button => button.addEventListener('click', () => go(Number(button.dataset.buoc))));
    // Sửa giải bằng tay thì không còn là mức có sẵn
    const custom = () => screen.querySelectorAll('.pn-muc').forEach(card => card.setAttribute('aria-pressed', 'false'));
    $('prize-list').addEventListener('input', custom);
    ['btn-add-prize', 'btn-equal-prize'].forEach(id => $(id).addEventListener('click', custom));
    $('prize-list').addEventListener('click', event => { if (event.target.closest('button')) custom(); });
    $('pn-xong-giai').addEventListener('click', () => go(2));
    $('pn-tuy-chinh').addEventListener('input', summary);
    $('pn-so-nguoi').addEventListener('input', summary);

    return { start, back, get step() { return step; } };
})();
