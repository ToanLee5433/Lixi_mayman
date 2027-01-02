// Tạo phòng gói trong một màn: chọn mức lộc, kiểu bốc, bấm tạo. Chỗ còn lại đã có sẵn mặc định.
// Đọc dữ liệu và tạo phòng vẫn là App.createRoom; ở đây chỉ chọn sẵn và tóm tắt cho chủ phòng.
window.PhongNhanh = (() => {
    const $ = id => document.getElementById(id);
    const screen = $('screen-host-create');
    const MODES = { wheel: 'Vòng quay', envelope: 'Bốc thăm', scratch: 'Cào thẻ' };
    let chonSan = false;

    const hopLe = prizes => prizes.length >= 2 && prizes.every(p => p.weight >= .01 && p.value <= 1e9 && +p.weight.toFixed(2) === p.weight)
        && prizes.reduce((sum, p) => sum + Math.round(p.weight * 100), 0) === 10000;
    const baoLoi = () => {
        $('pn-tu-dat').open = true;
        App.showToast('Cần ít nhất 2 giải và tổng tỉ lệ đúng 100%. Bấm “Chia đều” cho lẹ.', 'error');
        Sound.play('error');
    };

    function ve() {
        if (!$('prize-list').firstElementChild) return;
        const prizes = App.readPrizes('prize-list');
        const tien = prizes.filter(p => p.value > 0), top = Math.max(0, ...prizes.map(p => p.value));
        // Nhìn là biết trong phòng có những gì, khỏi phải đọc "trung bình mỗi lượt".
        // Quà không phải tiền thì tên dài, chỉ kể ba món đầu.
        const ke = tien.length ? prizes : prizes.slice(0, 3);
        $('pn-giai').replaceChildren(...ke.map(p => {
            const o = document.createElement('li');
            o.textContent = p.name;
            if (p.value > 0) o.className = Giai.bac(p.value, prizes) === 4 ? 'tien dinh' : 'tien';
            return o;
        }));
        if (ke.length < prizes.length) $('pn-giai').append(Object.assign(document.createElement('li'), { textContent: `và ${prizes.length - ke.length} món nữa` }));
        // Chủ phòng cần biết mình sẽ tốn chừng nào trước khi bấm tạo.
        const tong = tien.reduce((sum, p) => sum + p.value, 0), tb = Math.round(tien.reduce((sum, p) => sum + p.value * p.weight, 0) / 100);
        const quy = $('pn-quy'), loai = $('host-remove-prize').checked, turns = $('host-max-turns').value || 1;
        const bao = Math.min(400, Math.max(0, Math.floor(Number($('pn-so-nguoi').value) || 0)));
        $('pn-nguoi').hidden = loai;
        quy.hidden = loai;
        quy.textContent = bao ? `Ai nhanh thì được, hết bao là hết. Tốn nhiều nhất ${App.formatMoney(top * bao)}. Xoá số đi nếu không muốn giới hạn.` : 'Không giới hạn số bao: ai vào cũng bốc được.';
        // Đặt số bao thì biết luôn trần chi. Con số này nằm ngay trên nút tạo.
        $('pn-tom').textContent = !tien.length ? `${MODES[App.selectedMode]} · không tốn tiền`
            : loai ? `Quỹ ${App.formatMoney(tong)} · ${prizes.length} bao`
                : bao ? `${bao} bao: tốn khoảng ${App.formatMoney(Math.round(tb * bao / 1000) * 1000)}` : 'To nhất ' + App.formatMoney(top);
        const timer = $('host-timer'), approval = $('host-approval').checked, google = $('host-google').checked;
        $('pn-mac-dinh').textContent = [turns + ' lượt mỗi người',
            Number(timer.value) ? 'mở ' + timer.selectedOptions[0].textContent : 'không giới hạn giờ',
            approval ? 'bạn duyệt từng người' : google ? 'chỉ tài khoản Google' : 'ai có mã là vào được',
        ].join(' · ');
    }
    // Mỗi lần mở màn: lựa chọn cũ vẫn còn đó. Riêng giờ hẹn thì không giữ: bấm "Tạo phòng" là mở ngay,
    // chỉ lối "Hẹn giờ" mới bật lịch, kẻo phòng thường bị khoá tới giao thừa.
    function start(hen) {
        if (hen) window.HenGio?.bat(); else window.HenGio?.reset();
        if (!chonSan) { chonSan = true; App.applyPrizePreset('family'); }
        const name = $('host-room-name');
        if (!name.value.trim()) name.value = 'Lì xì Tết nhà mình';
        // Đang hẹn giờ thì ô giờ nằm ngay trên màn, còn không thì cất trong "Tuỳ chỉnh thêm".
        const gio = screen.querySelector('.hen-gio');
        if (hen) $('pn-o-ten').before(gio); else screen.querySelector('#pn-tuy-chinh .pn-ruot').prepend(gio);
        $('pn-hen').hidden = !hen;
        ve();
    }
    // Chỉ còn một màn nên nút lùi đi thẳng ra ngoài.
    const back = () => false;

    // app.js đã gắn việc chọn mẫu, chọn trò, sửa giải; các sự kiện nổi lên tới đây sau đó thì vẽ lại.
    ['click', 'input', 'change'].forEach(kind => screen.addEventListener(kind, ve));
    // Sửa giải bằng tay thì không còn là mức có sẵn
    const custom = () => { screen.querySelectorAll('.pn-muc').forEach(card => card.setAttribute('aria-pressed', 'false')); ve(); };
    $('prize-list').addEventListener('input', custom);
    ['btn-add-prize', 'btn-equal-prize'].forEach(id => $(id).addEventListener('click', custom));
    $('prize-list').addEventListener('click', event => { if (event.target.closest('button')) custom(); });
    $('pn-xong-giai').addEventListener('click', () => {
        if (!hopLe(App.readPrizes('prize-list'))) return baoLoi();
        $('pn-tu-dat').open = false;
        $('pn-giai').scrollIntoView({ block: 'center' });
    });
    $('btn-create-room').addEventListener('click', () => { if (!hopLe(App.readPrizes('prize-list'))) $('pn-tu-dat').open = true; });

    return { start, back };
})();
