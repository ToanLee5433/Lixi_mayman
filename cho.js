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
    async function poke() {
        const goat = el('de-loc'), box = goat.getBoundingClientRect();
        line = (line + 1) % lines.length;
        el('de-thoai').textContent = lines[line];
        Petals.burst(box.left + box.width * .8, box.top + box.height * .45, 16, ['xu', 'canhDao', 'dao']);
        bleat();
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
        else if (left > -7) { number.textContent = 1 - left; unit.textContent = 'mùng ' + (1 - left); text.textContent = 'Đang Tết! Chúc mừng năm mới Đinh Mùi.'; }
        else { number.textContent = 'Mùi'; unit.textContent = '2027'; text.textContent = 'Hết Tết rồi nhưng lì xì thì lúc nào cũng hợp.'; }
    }
    // ---------- Cảnh đêm hội: pháo hoa xa, bụi vàng và các lớp lệch nhau theo con trỏ ----------
    const scene = el('hoi-cho'), sky = el('phao-hoa'), pen = sky.getContext('2d');
    const calm = () => App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement, rich = () => root.dataset.canh === 'du';
    const covered = () => !!document.querySelector('dialog[open]'); // Hộp thoại che gần hết cảnh thì cho cảnh nghỉ
    const colors = ['#ffd263', '#ffe9ae', '#ff8a5a', '#ff9fbd', '#8ff0cf'];
    // Điện thoại: không có bụi vàng, và chỉ vẽ khi có chùm pháo đang nổ. Khung vẽ đứng yên thì máy được nghỉ.
    const small = matchMedia('(max-width: 700px), (pointer: coarse) and (max-height: 600px)');
    let waiting = 0, sparks = [], dust = [], frame = 0, last = 0, next = 0, onView = true, w = 0, h = 0;
    function size() {
        w = sky.clientWidth; h = sky.clientHeight;
        // Pháo hoa ở xa nên không cần quá 0,8 triệu điểm ảnh
        const scale = small.matches ? 1 : Math.min(devicePixelRatio || 1, 1.5, Math.max(.7, Math.sqrt(.8e6 / (w * h || 1))));
        sky.width = w * scale; sky.height = h * scale; pen.setTransform(scale, 0, 0, scale, 0, 0);
        dust = Array.from({ length: small.matches ? 0 : Math.min(46, Math.round(w / 22)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: .6 + Math.random() * 1.8, v: 6 + Math.random() * 16, p: Math.random() * 6 }));
    }
    function firework() {
        const x = w * (.1 + Math.random() * .8), y = h * (.12 + Math.random() * .34), color = colors[Math.floor(Math.random() * colors.length)];
        const n = w < 700 ? 34 : 54, power = 70 + Math.random() * 70;
        for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, v = power * (i % 2 ? 1 : .62) * (.92 + Math.random() * .16);
            sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1.3 + Math.random() * .6, color: i % 5 ? color : '#fff6dc' });
        }
    }
    function draw(now) {
        frame = 0;
        if (!onView || document.hidden || covered() || calm() || !rich()) { pen.clearRect(0, 0, w, h); return; }
        frame = requestAnimationFrame(draw);
        if (small.matches && now - last < 30) return; // 30 hình/giây là đủ cho pháo hoa trên điện thoại
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (now > next) { firework(); next = now + (small.matches ? 4500 : 1500) + Math.random() * (small.matches ? 3500 : 2400); }
        pen.clearRect(0, 0, w, h);
        pen.globalCompositeOperation = 'lighter';
        for (const d of dust) {
            d.y -= d.v * dt; if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
            pen.globalAlpha = .28 + .3 * Math.sin(now / 700 + d.p); pen.fillStyle = '#ffd98a';
            pen.beginPath(); pen.arc(d.x + Math.sin(now / 1500 + d.p) * 9, d.y, d.r, 0, 7); pen.fill();
        }
        pen.lineCap = 'round'; pen.lineWidth = 2;
        sparks = sparks.filter(s => (s.t += dt) < s.life);
        for (const s of sparks) {
            const drag = Math.pow(.2, dt); s.vx *= drag; s.vy = s.vy * drag + 34 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
            pen.globalAlpha = (1 - s.t / s.life) * .85; pen.strokeStyle = s.color;
            pen.beginPath(); pen.moveTo(s.x, s.y); pen.lineTo(s.x - s.vx * .09, s.y - s.vy * .09); pen.stroke();
        }
        pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over';
        if (!dust.length && !sparks.length) { cancelAnimationFrame(frame); frame = 0; waiting = setTimeout(() => { waiting = 0; start(); }, Math.max(0, next - now)); }
    }
    let ready = false; // Pháo hoa chờ trang tải xong rồi mới bắn
    const start = () => { if (!frame && !waiting && ready && onView && !document.hidden && !covered() && !calm() && rich()) { last = performance.now(); frame = requestAnimationFrame(draw); } };
    new ResizeObserver(() => { if (sky.clientWidth) size(); start(); }).observe(sky);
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
            root.dataset.canh = rich() ? 'vua' : 'it';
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
    const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
    const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* Chỉ giữ trong tab này. */ } };
    function show(tab, focus) {
        for (const t of tabs) {
            const on = t === tab;
            t.setAttribute('aria-selected', String(on));
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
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
    }
    for (const [i, tab] of tabs.entries()) {
        tab.addEventListener('click', () => show(tab));
        tab.addEventListener('keydown', event => {
            const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
            if (step) show(tabs[(i + step + tabs.length) % tabs.length], true);
        });
    }
    let saved = null;
    try { saved = sessionStorage.getItem('lixi-ngan'); } catch { /* Mở ngăn đầu. */ }
    if (saved) show(tabs.find(t => t.id === saved) || tabs[0]);
    badges();
    today();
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
            else App.requireAccount('screen-history', { loi: 'Đăng nhập, mở phòng bạn đã tạo rồi bấm “Chiếu lên TV”.' });
        }
    });
})();
