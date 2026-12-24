// Chú dê ở trang chủ và tờ lịch đếm ngày. Chỉ trang trí, không đụng tới phòng hay lượt chơi.
const Cho = (() => {
    const el = id => document.getElementById(id);
    const lines = [
        'Đê, chứ không phải dê nha!',
        'Lương bao nhiêu? Lì xì trước rồi dê khai.',
        'Bao giờ cưới? Bao giờ bao lì xì dày hơn.',
        'Mẹ giữ hộ cho, lớn mẹ trả. Tin không?',
        'Ăn miếng bánh chưng thôi, mai giảm cân.',
        'Bao mỏng cũng nhận, dê không kén.',
        'Cháu lớn rồi vẫn nhận lì xì được ạ!',
        'Năm nay dê làm chủ, ai cũng có lộc.',
        'Đừng bóp bao trước mặt chủ nhà nha!',
        'Chọc nữa là dê thu phí lì xì đó.'
    ];
    let line = 0, timer;
    // Tiếng "be be": răng cưa rung nhanh qua lọc dải
    function bleat() {
        if (!el('game-sound').checked || !Sound.init()) return;
        const c = Sound.ctx, now = c.currentTime;
        [0, .3].forEach((delay, i) => {
            const t = now + delay, length = i ? .42 : .22;
            const voice = c.createOscillator(), wobble = c.createOscillator(), depth = c.createGain(), filter = c.createBiquadFilter(), out = c.createGain();
            voice.type = 'sawtooth';
            voice.frequency.setValueAtTime(430, t); voice.frequency.linearRampToValueAtTime(330, t + length);
            wobble.frequency.value = 17; depth.gain.value = 42; wobble.connect(depth).connect(voice.frequency);
            filter.type = 'bandpass'; filter.frequency.value = 1150; filter.Q.value = 1.4;
            out.gain.setValueAtTime(.001, t); out.gain.linearRampToValueAtTime(.24, t + .03); out.gain.exponentialRampToValueAtTime(.001, t + length);
            voice.connect(filter).connect(out).connect(c.destination);
            voice.start(t); wobble.start(t); voice.stop(t + length); wobble.stop(t + length);
        });
    }
    function poke() {
        const goat = el('de-loc'), box = goat.getBoundingClientRect();
        line = (line + 1) % lines.length;
        el('de-thoai').textContent = lines[line];
        goat.classList.remove('cuoi'); void goat.offsetWidth; goat.classList.add('cuoi');
        clearTimeout(timer); timer = setTimeout(() => goat.classList.remove('cuoi'), 1500);
        Petals.burst(box.left + box.width * .8, box.top + box.height * .45, 16, ['xu', 'canhDao', 'dao']);
        bleat();
    }
    // Mùng 1 Tết Đinh Mùi: 6/2/2027 theo giờ Việt Nam
    function calendar(now = Date.now()) {
        const day = ms => Math.floor((ms + 7 * 3600000) / 86400000);
        const left = day(Date.UTC(2027, 1, 5, 17)) - day(now);
        const number = el('lich-so'), unit = el('lich-chu'), text = el('lich-loi');
        if (left > 1) { number.textContent = left; unit.textContent = 'ngày nữa'; text.textContent = 'Mùng 1 Tết Đinh Mùi là thứ Bảy, 6/2/2027.'; }
        else if (left === 1) { number.textContent = '29'; unit.textContent = 'tháng Chạp'; text.textContent = 'Tối nay giao thừa. Năm nay không có 30 Tết đâu nha!'; }
        else if (left > -7) { number.textContent = 1 - left; unit.textContent = 'mùng ' + (1 - left); text.textContent = 'Đang Tết! Chúc mừng năm mới Đinh Mùi.'; }
        else { number.textContent = 'Mùi'; unit.textContent = '2027'; text.textContent = 'Hết Tết rồi nhưng lì xì thì lúc nào cũng hợp.'; }
    }
    if (typeof HoiArt !== 'undefined') document.querySelectorAll('[data-hinh]').forEach(box => { box.innerHTML = HoiArt.svg(box.dataset.hinh); });
    el('de-loc').addEventListener('click', poke);
    calendar();
    return { calendar, bleat };
})();
