// Đón giao thừa cùng nhà: ai mở cùng một link cũng đếm về đúng một thời khắc, 0 giờ là pháo nổ trên mọi máy.
// Không cần máy chủ hay đăng nhập. Tên nhà nằm sau dấu # của link.
const GiaoThua = {
    MOC: Date.UTC(2027, 1, 5, 17), // 0 giờ 6/2/2027 giờ Việt Nam
    offset: 0, // chênh lệch giữa đồng hồ máy chủ và đồng hồ máy này

    // ---------- Phần tính (bài thử chạy được bằng node) ----------
    parts(ms) {
        const s = Math.max(0, Math.ceil(ms / 1000));
        return [[Math.floor(s / 86400), 'ngày'], [Math.floor(s / 3600) % 24, 'giờ'], [Math.floor(s / 60) % 60, 'phút'], [s % 60, 'giây']];
    },
    name(value) { return [...String(value || '').normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/\p{Nd}(?: ?\p{Nd}){7,}/gu, '').replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim(); },
    fromHash(hash) {
        const found = String(hash || '').match(/^#giaothua(?:=(.*))?$/);
        if (!found) return null;
        try { return this.name(decodeURIComponent(found[1] || '')); } catch { return ''; }
    },
    now() { return Date.now() + this.offset; },

    // ---------- Màn hình ----------
    house: '', target: 0, rehearsal: false, stage: '', ready: false, frame: 0, timer: 0, waits: [], sparks: [], lock: null,
    el(id) { return document.getElementById(id); },
    calm() { return App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches; },
    active() { return this.el('screen-giao-thua').classList.contains('active'); },
    link() { return location.origin + location.pathname + '#giaothua' + (this.house ? '=' + encodeURIComponent(this.house) : ''); },

    build() {
        this.el('screen-giao-thua').innerHTML = `
            <button class="back-btn" type="button" id="gt-back">Trang chủ</button>
            <h1 id="gt-tieu">Đón giao thừa</h1>
            <div class="gt-troi" id="gt-troi">
                <canvas id="gt-canvas" aria-hidden="true"></canvas>
                <div class="gt-giua">
                    <p class="gt-loi" id="gt-loi" aria-live="polite"></p>
                    <div class="gt-dong-ho" id="gt-dong-ho" role="timer"></div>
                    <p class="gt-phu" id="gt-phu"></p>
                </div>
            </div>
            <div class="gt-nut">
                <button type="button" class="btn btn-gold btn-lg" id="gt-san-sang">Sẵn sàng đón</button>
                <button type="button" class="btn btn-lg" id="gt-tap">Tập dượt 10 giây</button>
                <button type="button" class="btn btn-lg" id="gt-rong">Toàn màn hình</button>
            </div>
            <p class="gt-ghi" id="gt-ghi" aria-live="polite"></p>
            <div class="khung gt-sau" id="gt-sau" hidden>
                <h2>Việc đầu tiên của năm mới</h2>
                <div class="gt-nut"><button type="button" class="btn btn-red" data-gui="bao">Gửi bao mở hàng</button><button type="button" class="btn" id="gt-que">Gieo quẻ đầu năm</button></div>
            </div>
            <form class="khung gt-moi" id="gt-moi" novalidate>
                <label>Tên hội nhà mình<input class="input-field" id="gt-ten" maxlength="20" placeholder="Nhà Bà Nội" autocomplete="off"></label>
                <button type="submit" class="btn btn-red btn-block">Gửi link mời cả nhà</button>
                <input class="input-field" id="gt-url" readonly hidden aria-label="Link mời">
                <p class="gt-nho">Ai mở link này đều đếm ngược cùng một lúc theo giờ Việt Nam, ở xa cũng đón chung được.</p>
            </form>`;
        this.el('gt-back').onclick = () => App.showScreen('screen-home');
        this.el('gt-tap').onclick = () => { this.arm(); this.rehearsal ? this.go() : this.go(this.now() + 10500, true); };
        this.el('gt-san-sang').onclick = () => {
            this.arm(); Sound.play('drum');
            this.el('gt-ghi').textContent = 'Đã bật tiếng. Cứ để màn này mở, tới giờ pháo tự nổ.' + (this.el('game-sound').checked ? '' : ' (Âm thanh trò chơi đang tắt trong Tuỳ chỉnh.)');
        };
        this.el('gt-rong').onclick = () => {
            if (document.fullscreenElement) return void document.exitFullscreen();
            this.el('gt-troi').requestFullscreen?.().catch(() => { this.el('gt-ghi').textContent = 'Máy này không cho mở toàn màn hình.'; });
        };
        this.el('gt-rong').hidden = !document.fullscreenEnabled;
        this.el('gt-que').onclick = () => Tet.open('fortune');
        this.el('gt-ten').oninput = () => { this.house = this.name(this.el('gt-ten').value); this.el('gt-url').hidden = true; this.title(); };
        this.el('gt-moi').onsubmit = event => { event.preventDefault(); this.invite(); };
        this.el('gt-canvas').onpointerdown = event => { this.arm(); const box = event.target.getBoundingClientRect(); this.burst(event.clientX - box.left, event.clientY - box.top); this.run(); };
        this.built = true;
    },
    // Chỉ được bật tiếng và giữ màn sáng sau khi người dùng chạm.
    arm() { this.ready = true; Sound.init(); this.awake(); },
    async awake() {
        if (!this.ready || this.lock || document.hidden || !this.active()) return;
        try { this.lock = await navigator.wakeLock?.request('screen'); this.lock?.addEventListener('release', () => { this.lock = null; }); } catch { this.lock = null; }
    },
    async invite() {
        const url = this.link(), text = (this.house ? this.house + ': ' : '') + 'tối giao thừa mở link này đếm ngược chung nha 🎆';
        this.el('gt-url').value = url; this.el('gt-url').hidden = false;
        if (navigator.share) {
            try { await navigator.share({ text, url }); return; } catch (error) { if (error.name === 'AbortError') return; }
        }
        try { await navigator.clipboard.writeText(url); App.showToast('Đã chép link mời. Dán vô nhóm nhà là xong!', 'success'); }
        catch { this.el('gt-url').select(); App.showToast('Nhấn giữ vào ô để chép link nha.', 'error'); }
    },
    title() { this.el('gt-tieu').textContent = this.house ? this.house + ' đón giao thừa' : 'Đón giao thừa cùng nhà'; },
    open(house) {
        if (!this.built) this.build();
        if (house !== undefined) this.house = house;
        App.showScreen('screen-giao-thua');
        this.el('gt-ten').value = this.house;
        this.el('gt-ghi').textContent = '';
        this.title();
        this.go();
        this.sync();
    },
    // Đồng hồ điện thoại có máy lệch cả phút, nên so với giờ trên máy chủ của trang.
    async sync() {
        try {
            const before = Date.now(), reply = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }), after = Date.now();
            const server = Date.parse(reply.headers.get('date'));
            const gap = server + 500 - (before + after) / 2;
            // Giờ máy chủ chỉ chính xác tới giây, lệch ít hơn thế thì tin đồng hồ máy.
            if (Number.isFinite(gap)) this.offset = Math.abs(gap) > 2000 ? gap : 0;
        } catch { /* Mất mạng thì dùng giờ trên máy. */ }
    },
    stop() {
        clearInterval(this.timer); cancelAnimationFrame(this.frame); this.waits.forEach(clearTimeout);
        this.frame = 0; this.waits = []; this.sparks = []; this.stage = '';
    },
    go(target = this.MOC, rehearsal = false) {
        this.stop();
        this.target = target; this.rehearsal = rehearsal;
        this.el('gt-tap').textContent = rehearsal ? 'Thôi tập, xem giờ thật' : 'Tập dượt 10 giây';
        this.el('gt-sau').hidden = true;
        this.size();
        this.tick();
        this.timer = setInterval(() => this.tick(), 200);
    },
    tick() {
        const left = this.target - this.now();
        if (left <= 0) return this.boom();
        const clock = this.el('gt-dong-ho'), last = left <= 10000, seconds = Math.ceil(left / 1000);
        const stage = last ? 'cuoi' + seconds : 'cho' + seconds;
        if (stage === this.stage) return;
        // Vào mười giây cuối thì kéo bầu trời vào giữa màn hình, máy nằm ngang khỏi mất số.
        const enter = last && !this.stage.startsWith('cuoi');
        this.stage = stage;
        if (enter) this.el('gt-troi').scrollIntoView({ block: 'center' });
        this.el('gt-troi').classList.toggle('dem-cuoi', last);
        this.el('gt-troi').classList.remove('no');
        this.el('gt-loi').textContent = last ? (this.rehearsal ? 'Tập dượt' : 'Chuẩn bị!') : 'Còn tới giao thừa Đinh Mùi';
        this.el('gt-phu').textContent = last ? '' : '0 giờ thứ Bảy 6/2/2027, giờ Việt Nam';
        if (last) {
            const big = document.createElement('strong');
            big.textContent = seconds;
            clock.replaceChildren(big);
            if (this.ready) Sound.play(seconds <= 3 ? 'drum' : 'click');
        } else {
            clock.replaceChildren(...this.parts(left).map(([n, unit]) => {
                const box = document.createElement('span'), value = document.createElement('b');
                value.textContent = String(n).padStart(2, '0');
                box.append(value, unit);
                return box;
            }));
        }
    },
    boom() {
        clearInterval(this.timer);
        this.stage = 'no';
        const troi = this.el('gt-troi'), line = document.createElement('strong');
        troi.classList.remove('dem-cuoi'); troi.classList.add('no');
        line.textContent = 'Chúc mừng năm mới!';
        this.el('gt-dong-ho').replaceChildren(line);
        this.el('gt-loi').textContent = this.rehearsal ? 'Tập dượt thôi nha' : this.house || 'Cả nhà ơi';
        this.el('gt-phu').textContent = this.rehearsal ? 'Tối 29 tháng Chạp mới là thật.' : 'Đinh Mùi 2027: vạn sự như ý, tiền vô như nước.';
        this.el('gt-sau').hidden = this.rehearsal;
        if (this.ready) { Sound.play('bigwin'); Sound.play('drum'); }
        const { width, height } = troi.getBoundingClientRect();
        if (this.calm()) return this.still(width, height);
        // Một tràng dồn dập lúc đầu, sau đó lai rai để màn hình vẫn có không khí.
        const later = (ms, work) => this.waits.push(setTimeout(work, ms));
        for (let i = 0; i < 36; i++) later(i * 330, () => this.shoot(width, height, i % 4 === 0));
        const idle = () => later(1500 + Math.random() * 1500, () => { if (this.active() && this.stage === 'no') { this.shoot(width, height); idle(); } });
        later(12500, idle);
    },
    shoot(w, h, loud) {
        if (document.hidden) return;
        this.burst(w * (.1 + Math.random() * .8), h * (.1 + Math.random() * .6));
        if (loud && this.ready && this.el('game-sound').checked && Sound.ctx) Sound.noise(.5, 170, .22);
        this.run();
    },
    colors: ['#ffd263', '#ff6a5a', '#ff9fbd', '#8ff0cf', '#8fc0ff', '#fff6dc'],
    burst(x, y) {
        if (this.sparks.length > 900) return;
        const color = this.colors[Math.floor(Math.random() * this.colors.length)], power = 90 + Math.random() * 110, n = this.width < 600 ? 44 : 72;
        for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2, v = power * (i % 2 ? 1 : .58) * (.9 + Math.random() * .2);
            this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 1.4 + Math.random() * .7, color: i % 6 ? color : '#fff6dc' });
        }
    },
    size() {
        const canvas = this.el('gt-canvas'), box = canvas.getBoundingClientRect(), ratio = Math.min(1.5, devicePixelRatio || 1);
        if (!box.width) return;
        this.width = box.width; this.height = box.height;
        canvas.width = box.width * ratio; canvas.height = box.height * ratio;
        canvas.getContext('2d').setTransform(ratio, 0, 0, ratio, 0, 0);
    },
    paint(pen, dt) {
        pen.clearRect(0, 0, this.width, this.height);
        pen.lineCap = 'round'; pen.lineWidth = 2.4;
        this.sparks = this.sparks.filter(s => (s.t += dt) < s.life);
        for (const s of this.sparks) {
            const drag = Math.pow(.22, dt); s.vx *= drag; s.vy = s.vy * drag + 40 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
            pen.globalAlpha = 1 - s.t / s.life; pen.strokeStyle = s.color;
            pen.beginPath(); pen.moveTo(s.x, s.y); pen.lineTo(s.x - s.vx * .1, s.y - s.vy * .1); pen.stroke();
        }
        pen.globalAlpha = 1;
    },
    run() {
        if (this.frame) return;
        const pen = this.el('gt-canvas').getContext('2d');
        let last = performance.now();
        const step = now => {
            this.paint(pen, Math.min(.05, (now - last) / 1000)); last = now;
            this.frame = this.sparks.length && this.active() ? requestAnimationFrame(step) : 0;
        };
        this.frame = requestAnimationFrame(step);
    },
    // Máy giảm chuyển động: vài chùm pháo đứng yên.
    still(w, h) {
        const pen = this.el('gt-canvas').getContext('2d');
        this.sparks = [];
        for (const [x, y] of [[.18, .22], [.82, .18], [.7, .8], [.22, .76]]) this.burst(w * x, h * y);
        for (const s of this.sparks) { s.x += s.vx * .35; s.y += s.vy * .35; }
        this.paint(pen, 0);
    },

    fromAddress() {
        const house = this.fromHash(location.hash);
        if (house === null) return;
        document.querySelector('dialog[open]')?.close();
        this.open(house);
    },
    init() {
        const left = this.el('gt-con');
        if (left) {
            const con = this.MOC - Date.now(), days = Math.floor(con / 86400000); // số ngày tròn, khớp đồng hồ bên trong màn
            left.textContent = days > 0 ? 'Còn ' + days + ' ngày. ' : con > 0 ? 'Sắp tới giờ rồi! ' : '';
        }
        document.addEventListener('click', event => { if (event.target.closest('[data-giao-thua]')) this.open(); });
        const root = this.el('screen-giao-thua');
        new MutationObserver(() => {
            if (root.classList.contains('active') || !this.stage) return;
            this.stop(); this.lock?.release(); this.ready = false;
            if (this.fromHash(location.hash) !== null) history.replaceState(null, '', location.pathname + location.search);
        }).observe(root, { attributes: true, attributeFilter: ['class'] });
        addEventListener('resize', () => { if (this.stage && this.active()) this.size(); });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.awake(); });
        addEventListener('hashchange', () => this.fromAddress());
        this.fromAddress();
    }
};

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => GiaoThua.init());
if (typeof module !== 'undefined') module.exports = GiaoThua;
