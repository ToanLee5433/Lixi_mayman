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
    let line = matchMedia('(max-width:700px)').matches ? -1 : 0, timer; // điện thoại mở đầu bằng câu giới thiệu trong index.html
    const bleat = (pitch = 1) => Sound.play('be', { pitch });
    let pokes = 0, pokedAt = 0;
    async function poke() {
        const goat = el('de-loc'), box = goat.getBoundingClientRect();
        line = (line + 1) % lines.length;
        el('de-thoai').textContent = lines[line]; Vfx.pop(el('de-thoai'), 1.07, 300);
        // Chọc liên tục thì tiếng be càng lúc càng cao; bảy cái liền là dê chịu thua, mưa lì xì
        const now = performance.now(); pokes = now - pokedAt < 1100 ? pokes + 1 : 1; pokedAt = now;
        const x = box.left + box.width * .55, y = box.top + box.height * .35;
        Vfx.burst(x, y, 'hoa', { n: 9 + pokes * 2 }); Vfx.burst(x, y, 'xu', { n: 5 + pokes * 2, power: 560 }); Vfx.burst(x, y, 'not', { n: 3 });
        bleat(.92 + Math.min(6, pokes) * .07);
        if (pokes === 7) { pokes = 0; el('de-thoai').textContent = 'Thôi dê thua! Mưa lì xì cho cả xóm nè!'; Sound.play('bigwin'); Vfx.burst(x, y, 'lixi', { n: 14, power: 900 }); Vfx.rain('lixi', 24, 1.8); Vfx.rain('xu', 40, 2); }
        // Hình dê cười chỉ tải khi có người chọc
        const smile = goat.querySelector('[data-src]');
        if (smile) { smile.sizes = goat.firstElementChild.sizes; smile.srcset = smile.dataset.srcset; smile.src = smile.dataset.src; smile.removeAttribute('data-src'); await smile.decode().catch(() => {}); }
        goat.classList.remove('cuoi'); void goat.offsetWidth; goat.classList.add('cuoi');
        clearTimeout(timer); timer = setTimeout(() => goat.classList.remove('cuoi'), 1500);
    }
    // Mùng 1 Tết Đinh Mùi: 6/2/2027 theo giờ Việt Nam
    function calendar(now = Date.now()) {
        const day = ms => Math.floor((ms + 7 * 3600000) / 86400000);
        const left = day(Date.UTC(2027, 1, 5, 17)) - day(now);
        const number = el('lich-so'), unit = el('lich-chu'), text = el('lich-loi');
        if (left > 1) { number.textContent = left; unit.textContent = 'ngày nữa'; text.textContent = 'Mùng 1 Tết Đinh Mùi là thứ Bảy, 6/2/2027.'; }
        else if (left === 1) { number.textContent = '29'; unit.textContent = 'tháng Chạp'; text.textContent = 'Tối nay giao thừa. Năm nay không có 30 Tết đâu nha!'; }
        else if (left > -7) { number.textContent = 1 - left; unit.textContent = 'tháng Giêng'; text.textContent = 'Đang Tết! Chúc mừng năm mới Đinh Mùi.'; }
        else { number.textContent = 'Mùi'; unit.textContent = '2027'; text.textContent = 'Hết Tết rồi nhưng lì xì thì lúc nào cũng hợp.'; }
    }
    // ---------- Cảnh đêm hội: pháo hoa xa, bụi vàng và các lớp lệch nhau theo con trỏ ----------
    const scene = el('hoi-cho');
    const calm = () => App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement, rich = () => root.dataset.canh === 'du';
    const covered = () => !!document.querySelector('dialog[open]'); // Hộp thoại che gần hết cảnh thì cho cảnh nghỉ
    // Pháo nở phía sau dê, vẽ bằng card đồ hoạ. Điện thoại không có bụi vàng, giữa hai chùm pháo thì máy được nghỉ hẳn.
    const small = matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 600px)');
    const sky = new KhungHat(el('phao-hoa'), { max: 2600, sharp: small.matches ? 1.25 : 1.5, dots: .9e6 });
    let waiting = 0, onView = true, ready = false, fired = false; // Pháo hoa chờ trang tải xong rồi mới bắn
    const able = () => ready && onView && !document.hidden && !covered() && !calm() && rich() && sky.canvas.clientWidth > 0;
    function motes(seconds, wait = 0) { // bụi vàng bay lên chậm rãi
        const w = sky.canvas.clientWidth, h = sky.canvas.clientHeight, n = Math.round(Math.min(5, w / 260) * seconds);
        return Array.from({ length: n }, () => ({ hinh: 'dom', x: Math.random() * w, y: h * (.3 + Math.random() * .75), vx: 0, vy: -8 - Math.random() * 18, drag: .01, g: 0, size: 4 + Math.random() * 7, life: 7 + Math.random() * 6, wait: wait + Math.random() * seconds, mau: [1, .85, .54], mo: .5, sang: 1, sway: 9, swing: .7, flip: 1 + Math.random() }));
    }
    function beat() {
        waiting = 0; if (!able()) return;
        const rest = small.matches ? 4.5 + Math.random() * 3.5 : 1.7 + Math.random() * 2.6;
        Vfx.volley(sky, fired ? 1 : 3, { over: 1.1, area: small.matches ? [.06, .94, .34, .7] : [.08, .92, .1, .42], colours: ['#ffd263', '#ffe9ae', '#ffb35a', '#ff9fbd'], size: small.matches ? .74 : .82, rich: small.matches ? .55 : .8 });
        if (!small.matches) sky.add(motes(rest + .4, fired ? 0 : -.4)); fired = true;
        waiting = setTimeout(beat, rest * 1000);
    }
    const start = () => { if (able()) { if (!waiting) waiting = setTimeout(beat, 60); } else if (waiting || sky.frame) { clearTimeout(waiting); waiting = 0; sky.clear(); } };
    new ResizeObserver(start).observe(sky.canvas);
    new IntersectionObserver(list => { onView = list.at(-1).isIntersecting; scene.classList.toggle('nghi', !onView); start(); }).observe(scene);
    document.addEventListener('visibilitychange', start);
    document.addEventListener('close', start, true);
    // Các lớp trôi theo con trỏ, đuổi dần cho êm rồi dừng đúng điểm ảnh để hình không bị nhoè
    const layers = [['.hc-trong', -10, -7, '-50%'], ['.hc-mai', -22, -12], ['.hc-dao', -26, -12], ['.d1', -8, 0], ['.d2', -15, 0], ['.d3', -12, 0], ['.d4', -8, 0], ['.de-loc', 12, 6], ['.hc-may', -16, 0]]
        .map(([name, x, y, base]) => ({ node: scene.querySelector(name), x, y, base }));
    let px = 0, py = 0, toX = 0, toY = 0, moving = 0, before = 0;
    const snap = value => Math.round(value * devicePixelRatio) / devicePixelRatio;
    function drift(now) {
        const ease = 1 - Math.exp(-Math.min(50, now - before) / 110); before = now;
        px += (toX - px) * ease; py += (toY - py) * ease;
        const done = Math.abs(toX - px) + Math.abs(toY - py) < .012;
        for (const { node, x, y, base } of layers) {
            const dx = done ? snap(px * x) : px * x, dy = done ? snap(py * y) : py * y;
            node.style.translate = base ? `calc(${base} + ${dx.toFixed(2)}px) calc(${base} + ${dy.toFixed(2)}px)` : `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
        }
        moving = done || !onView ? 0 : requestAnimationFrame(drift);
    }
    if (matchMedia('(hover: hover)').matches) scene.addEventListener('pointermove', event => {
        if (calm() || !rich()) return;
        toX = event.clientX / innerWidth * 2 - 1; toY = event.clientY / innerHeight * 2 - 1;
        if (!moving) { before = performance.now(); moving = requestAnimationFrame(drift); }
    }, { passive: true });
    // Đo nhịp khung hình thật. Máy theo không kịp thì bớt cảnh nền từng nấc, hiệu ứng khi chơi vẫn giữ.
    function pace() {
        if (calm() || root.dataset.canh === 'it') return;
        const gaps = []; let previous = 0;
        requestAnimationFrame(function step(now) {
            if (!onView || document.hidden || covered()) return void setTimeout(pace, 4000);
            if (previous) gaps.push(now - previous);
            previous = now;
            if (gaps.length < 70) return requestAnimationFrame(step);
            if (gaps.sort((a, b) => a - b)[42] < 21) return;
            May.ha();
            setTimeout(pace, 600);
        });
    }
    // Điện thoại nghỉ lâu hơn trước chùm đầu, để máy lo xong việc mở trang
    const light = () => setTimeout(() => { ready = true; start(); setTimeout(pace, 1200); }, small.matches ? 6000 : 2500);
    if (document.readyState === 'complete') light(); else addEventListener('load', light, { once: true });
    el('de-loc').addEventListener('click', poke);
    calendar();
    return { calendar, bleat };
})();

// ---------- Trang chủ: ba ngăn, nhãn Mới, dải Hôm nay, nút chân trang ----------
(() => {
    const tabs = [...document.querySelectorAll('.ngan-chon [role=tab]')];
    let live = false, settle;
    const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Chỉ giữ trong tab này. */ } };
    function show(tab, focus) {
        const panel = document.getElementById(tab.getAttribute('aria-controls')), fresh = panel.hidden;
        for (const t of tabs) {
            const on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
        }
        // Mở ngăn khác thì các ô nảy lên lần lượt, riêng lúc mới vào trang thì hiện ngay cho nhanh
        if (fresh && live) {
            let i = 0; for (const box of panel.querySelectorAll('.day-sap')) { box.classList.add('vao'); for (const tile of box.children) tile.style.setProperty('--thu', Math.min(12, i++)); }
            clearTimeout(settle); settle = setTimeout(() => panel.querySelectorAll('.vao').forEach(box => box.classList.remove('vao')), 1100); requestAnimationFrame(() => setTimeout(() => { Sound.play('chuyen'); Sound.note(5 + tabs.indexOf(tab) * 2, { vol: .5 }); })); // ngăn hiện ra trước, tiếng theo sau một nhịp
        }
        if (focus) tab.focus();
        try { sessionStorage.setItem('lixi-ngan', tab.id); } catch { /* Không nhớ cũng được. */ }
    }
    const seen = new Set(read('lixi-da-mo') || []);
    // Khách lần đầu thì phần nào cũng mới, dán nhãn khắp nơi chỉ rối. Nhãn dành cho khách quen.
    if (window.Dem?.lanDau) { document.querySelectorAll('[data-moi]').forEach(node => seen.add(node.dataset.moi)); write('lixi-da-mo', [...seen]); }
    function badges() {
        for (const node of document.querySelectorAll('[data-moi]')) node.classList.toggle('chua-mo', !seen.has(node.dataset.moi));
        for (const t of tabs) t.classList.toggle('co-moi', !!document.getElementById(t.getAttribute('aria-controls')).querySelector('.chua-mo'));
    }
    function today() {
        const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
        const luck = read('lixi-fortune-v1'), phuc = read('lixi-gop-v1')?.phuc;
        document.getElementById('hn-que').hidden = luck?.day === day;
        document.getElementById('hn-phuc').hidden = phuc?.day === day && !phuc.tickets;
        // Tờ lịch hôm nay chưa bóc thì ô lịch mời bóc
        const chua = !read('lixi-lich-v1')?.da?.includes(day), lich = document.getElementById('hc-lich');
        lich.classList.toggle('chua-boc', chua);
        lich.setAttribute('aria-label', chua ? 'Bóc tờ lịch Tết hôm nay' : 'Lịch bóc Tết, hôm nay đã bóc');
    }
    // Chơi tiếp: ba trò vừa mở, để khách quen khỏi dò lại cả danh sách
    const TRO = {
        chencho: ['Chen Chợ Tết', 'cc-bia', 'chen1'], phao: ['Nổ Như Pháo', 'phao-bia', '1'], soi: ['Sói Về Ăn Tết', 'soi-bia', '2'], duxuan: ['Du xuân', 'xuan-bia', 'xuan3'], dechay: ['Mẹ đếm tới ba!', 'chay-bia', 'me1'],
        vedoan: ['Vẽ đoán', 've-bia', 've1'], gopqua: ['Gộp quả', 'q-duahau', 'tro4'], tienlen: ['Tiến lên', 'bai-quat-tl', 'la1'], lacuoi: ['Lá Cuối', 'bai-quat-lc', 'la1'],
        baucua: ['Bầu cua', 'i-batlac', 'gam1'], loto: ['Lô tô', 'i-loto', 'gam1'], oanquan: ['Ô ăn quan', 'i-banquan', 'gam1'], nhip: ['Đọc theo nhịp', 'i-nhip', 'gam1'],
        dovui: ['Đố vui', 'i-dovui', 'gam1'], nguqua: ['Mâm ngũ quả', 'i-nguqua', 'gam1'], phaohoa: ['Pháo hoa', 'i-phao', 'gam1'], xinchu: ['Xin chữ', 'i-but', 'gam1']
    };
    const ganDay = () => { const list = read('lixi-gan-day'); return Array.isArray(list) ? list.filter(id => Object.hasOwn(TRO, id)).slice(0, 3) : []; };
    function choiTiep() {
        const box = document.getElementById('choi-tiep'), list = ganDay();
        box.hidden = !list.length;
        box.querySelector('.day-tiep').innerHTML = list.map(id => `<button type="button" data-hoi="${id}"><img src="art/3d/${TRO[id][1]}.webp?v=${TRO[id][2]}" width="96" height="72" alt="" loading="lazy"><strong>${TRO[id][0]}</strong></button>`).join('');
    }
    document.addEventListener('hoi:mo', event => {
        const id = event.detail; if (!Object.hasOwn(TRO, id)) return;
        write('lixi-gan-day', [id, ...ganDay().filter(x => x !== id)].slice(0, 3));
        choiTiep();
    });
    // Bấm ô thì thứ bên trong phải hiện ra ngay: hàng ô đang nằm thấp thì kéo nó lên sát đầu trang
    function reveal() {
        const bar = tabs[0].parentElement, calm = App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (bar.getBoundingClientRect().top > innerHeight * .3) bar.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    }
    // Bóng thoại trên điện thoại là lối tắt tới chỗ đánh bài
    document.getElementById('de-thoai').addEventListener('click', () => {
        if (!document.getElementById('tho-bai')?.offsetParent) return; // chọc dê rồi thì bóng nói câu khác
        document.getElementById('tab-choi').click(); document.querySelector('[data-nhay=khu-bai]').click();
    });
    // Ngăn Chơi rất dài: mới mở chỉ bày khu đang thấy (style.css), các khu dưới bày dần sau đó để cuộn tới là có sẵn.
    // Nhảy bằng lối tắt thì bày đủ trước, kẻo chiều cao còn ước chừng làm nhảy lệch.
    const khuChoi = [...document.querySelectorAll('#ngan-choi > .khu')], bayHet = () => khuChoi.forEach(khu => khu.classList.add('bay'));
    let dangBay = false;
    function bayDan() {
        if (dangBay) return;
        dangBay = true;
        khuChoi.forEach((khu, i) => setTimeout(() => khu.classList.add('bay'), 700 + i * 130));
    }
    // Lối tắt đầu ngăn Chơi: nhảy tới đúng nhóm trò
    for (const chip of document.querySelectorAll('[data-nhay]')) chip.addEventListener('click', () => {
        const calm = App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
        bayHet();
        document.getElementById(chip.dataset.nhay).closest('.khu').scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' });
    });
    for (const [i, tab] of tabs.entries()) {
        tab.addEventListener('click', () => { show(tab); reveal(); if (tab.id === 'tab-choi') bayDan(); });
        tab.addEventListener('keydown', event => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
            if (step) show(tabs[(i + step + tabs.length) % tabs.length], true);
        });
    }
    let saved = null;
    try { saved = sessionStorage.getItem('lixi-ngan'); } catch { /* Mở ngăn đầu. */ }
    if (saved) show(tabs.find(t => t.id === saved) || tabs[0]);
    live = true;
    badges();
    today();
    choiTiep();
    // Đóng hộp thoại hay quay về trang chủ thì xem lại việc hôm nay
    document.addEventListener('click', event => {
        const moi = event.target.closest('[data-moi]');
        if (moi) { seen.add(moi.dataset.moi); write('lixi-da-mo', [...seen]); badges(); }
        setTimeout(today, 400);
        const bam = event.target.closest('[data-bam]');
        if (bam) document.getElementById(bam.dataset.bam).click();
        const vao = event.target.closest('[data-vao]')?.dataset.vao;
        if (vao === 'tao') document.getElementById('btn-role-host').click();
        if (vao === 'hen') App.requireAccount('screen-host-create', { hen: true, loi: 'Đăng nhập rồi chọn giờ mở bao, tới giờ cả nhà cùng mở.' });
        if (vao === 'tv') {
            if (App.currentRoom && !App.currentRoom.preview && App.currentUser?.uid === App.currentRoom.ownerId) { App.showDashboard(); document.getElementById('btn-tv').click(); }
            else if (App.currentUser && !App.currentUser.isAnonymous) { App.showScreen('screen-history'); App.showToast('Mở một phòng bạn đã tạo rồi bấm “Chiếu lên TV”.'); }
            else App.requireAccount('screen-history', { tv: true, loi: 'Đăng nhập, mở phòng bạn đã tạo rồi bấm “Chiếu lên TV”.' });
        }
    });
})();
