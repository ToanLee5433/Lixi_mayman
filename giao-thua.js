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
    // Số ngày lịch (giờ Việt Nam) từ lúc đó tới mùng 1.
    days(now) { const day = ms => Math.floor((ms + 7 * 3600000) / 86400000); return day(this.MOC) - day(now); },

    // ---------- Nồi bánh chưng canh đêm ----------
    // Chạm vào nồi là thêm củi. Số thanh củi chỉ lưu trên máy này.
    CUI: ['Bà: “Lửa đều tay thì bánh mới rền.”', 'Bé Na: “Chín chưa? Con hỏi lần thứ mười rồi.”', 'Ông: “Hồi đó ông canh tới sáng. Giờ ông ngủ trước nha.”', 'Chú Tư: “Vùi ké củ khoai, đừng nói mẹ.”', 'Mẹ: “Châm thêm nước đi, khét bây giờ!”', 'Dê Lộc: “Bánh nào Dê cũng xin phần cái lá.”', 'Cô Út: “Canh bánh chứ không phải canh điện thoại.”', 'Bố: “Một thanh nữa thôi, không cháy nhà đâu.”'],
    themCui() {
        this.arm();
        let so = 0;
        try { so = Number(localStorage.getItem('lixi-gt-cui')) || 0; } catch { /* Không lưu được thì đếm từ đầu. */ }
        so += 1;
        try { localStorage.setItem('lixi-gt-cui', String(so)); } catch { /* Như trên. */ }
        const bep = this.el('gt-bep'), noi = this.el('gt-noi-loi');
        bep.classList.remove('boc'); void bep.offsetWidth; bep.classList.add('boc');
        noi.textContent = `${this.CUI[(so - 1) % this.CUI.length]} Củi thứ ${so}.`; noi.hidden = false;
        Sound.play('dap', { vol: .5, pitch: .7 + Math.random() * .2 });
        if (!this.calm()) Vfx.burst(bep, 'tia', { n: 10, power: 380 });
        clearTimeout(this.henLoi); this.henLoi = setTimeout(() => { noi.hidden = true; }, 3800);
    },

    // ---------- Màn hình ----------
    house: '', target: 0, rehearsal: false, stage: '', ready: false, timer: 0, waits: [], sky: null, lock: null,
    el(id) { return document.getElementById(id); },
    calm() { return App.lite || document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches; },
    active() { return this.el('screen-giao-thua').classList.contains('active'); },
    link() { return location.origin + location.pathname + '#giaothua' + (this.house ? '=' + encodeURIComponent(this.house) : ''); },

    build() {
        this.el('screen-giao-thua').innerHTML = `
            <button class="back-btn" type="button" id="gt-back">Trang chủ</button>
            <h1 id="gt-tieu">Đón giao thừa</h1>
            <div class="gt-troi" id="gt-troi">
                <div class="gt-canh" aria-hidden="true"><i class="gt-trang"></i>${'<b></b>'.repeat(14)}<img class="gt-long" src="art/3d/h-denlong.webp?v=tro7" alt=""><img class="gt-long" src="art/3d/h-denlong.webp?v=tro7" alt=""></div>
                <canvas id="gt-canvas" aria-hidden="true"></canvas>
                <p class="gt-nhan" id="gt-nhan" hidden>Đang tập dượt</p>
                <div class="gt-giua">
                    <p class="gt-loi" id="gt-loi" aria-live="polite"></p>
                    <div class="gt-dong-ho" id="gt-dong-ho" role="timer"></div>
                    <p class="gt-phu" id="gt-phu"></p>
                </div>
                <div class="gt-duoi">
                    <p class="gt-noi-loi" id="gt-noi-loi" role="status" hidden></p>
                    <button type="button" class="gt-bep" id="gt-bep" aria-label="Thêm củi vào nồi bánh chưng">
                        <span class="gt-lua" aria-hidden="true"><img src="art/3d/h-lua.webp?v=tro7" alt=""><img src="art/3d/h-lua.webp?v=tro7" alt=""><img src="art/3d/h-lua.webp?v=tro7" alt=""></span>
                        <img class="gt-noi" src="art/3d/h-noi.webp?v=tro7" alt=""><img class="gt-banh" src="art/3d/h-banhchung.webp?v=tro7" alt="">
                    </button>
                    <p class="gt-meo">Chạm nồi thêm củi, chạm trời bắn pháo</p>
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
        this.el('gt-bep').onclick = () => this.themCui();
        this.el('gt-tap').onclick = () => { this.arm(); this.rehearsal ? this.go() : this.go(this.now() + 10500, true); };
        this.el('gt-san-sang').onclick = () => {
            this.arm(); Sound.play('drum'); Vfx.burst(this.el('gt-san-sang'), 'sao', { n: 14 }); App.gameMusic('dem');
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
        this.sky = new KhungHat(this.el('gt-canvas'), { max: 9000 });
        this.el('gt-canvas').onpointerdown = event => { this.arm(); const box = event.target.getBoundingClientRect(), x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height; Vfx.volley(this.sky, 1, { area: [x, x, y, y], loud: .8, rise: !this.calm() }); };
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
        clearInterval(this.timer); this.waits.forEach(clearTimeout); clearTimeout(this.henLoi); this.sky?.clear();
        const noi = this.el('gt-noi-loi'); if (noi) noi.hidden = true;
        this.waits = []; this.stage = '';
    },
    go(target = this.MOC, rehearsal = false) {
        this.stop();
        this.target = target; this.rehearsal = rehearsal;
        this.el('gt-nhan').hidden = !rehearsal;
        this.el('gt-tap').textContent = rehearsal ? 'Thôi tập, xem giờ thật' : 'Tập dượt 10 giây';
        this.el('gt-sau').hidden = true;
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
        // Mười giây cuối nhạc lặng đi, chỉ còn trống và nhịp tim
        if (enter) { this.el('gt-troi').scrollIntoView({ block: 'center' }); App.gameMusic(null); }
        this.el('gt-troi').classList.toggle('dem-cuoi', last);
        this.el('gt-troi').classList.remove('no');
        this.el('gt-loi').textContent = last ? (this.rehearsal ? 'Tập dượt' : 'Chuẩn bị!') : 'Còn tới giao thừa Đinh Mùi';
        this.el('gt-phu').textContent = last ? '' : '0 giờ thứ Bảy 6/2/2027, giờ Việt Nam';
        if (last) {
            const big = document.createElement('strong');
            big.textContent = seconds;
            clock.replaceChildren(big);
            const three = seconds <= 3;
            if (this.ready) { Sound.play('dem', { vol: .8 + (10 - seconds) * .05, pitch: 1 + (10 - seconds) * .035 }); Sound.play('tim', { delay: .5, vol: .7 }); Sound.note(2 + 10 - seconds, { vol: .6 }); if (three) { Sound.play('chieng', { pitch: 1 + (3 - seconds) * .12 }); Sound.play('trong', { delay: .5 }); Sound.play('trong', { delay: .75, vol: .7 }); } }
            Vfx.ring(big, { size: three ? 520 : 340, life: .8, mo: three ? .8 : .5, colour: three ? '#ff8a5a' : '#ffe2a0' }); if (three) { Vfx.shake(this.el('gt-troi'), 6 + (3 - seconds) * 3, 300); Vfx.burst(big, 'tia', { n: 26, power: 900 }); }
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
        if (this.ready) { Sound.play('nohu'); this.waits.push(setTimeout(() => { if (this.active()) { App.gameMusic('hoi'); Nhac.level(3); } }, 3600)); }
        const sky = this.sky, loud = this.ready ? 1 : 0;
        // Máy giảm chuyển động: vài chùm pháo nở tại chỗ, không chớp không rung.
        if (this.calm()) return Vfx.volley(sky, 4, { over: 2, area: [.12, .88, .12, .8], rich: .4, rise: false, loud: loud * .5 });
        Vfx.celebrate(4, line, { sound: false }); Vfx.shake(troi, 12, 520);
        // Màn mở đầu dồn dập, rồi chữ 2027 hiện trên trời, rồi lai rai để màn hình vẫn có không khí.
        const later = (ms, work) => this.waits.push(setTimeout(() => { if (this.active() && !document.hidden) work(); }, ms));
        Vfx.volley(sky, 5, { over: .5, area: [.1, .9, .12, .4], size: 1.15, loud });
        for (let i = 0; i < 9; i++) later(1300 + i * 620, () => Vfx.volley(sky, 2, { over: .5, area: [.08, .92, .1, .6], loud: loud * .7 }));
        later(7200, () => Vfx.volley(sky, 3, { over: .7, area: [.15, .85, .14, .3], type: 'lieu', size: 1.35, loud: loud * .9 }));
        later(9300, () => { document.fonts.load('900 80px "Phudu"', '2027').catch(() => {}).then(() => { if (this.stage === 'no') { const pop = Vfx.write(sky, '2027', { top: 0, tall: troi.clientHeight > 460 ? .34 : .3, stay: 4.2 }); if (loud) Sound.play('no', { delay: pop + .001 }); } }); });
        let round = 0; const idle = () => later(1600 + Math.random() * 1800, () => { if (this.stage !== 'no') return; Vfx.volley(sky, 1, { area: [.08, .92, .1, .62], loud: loud * (round++ > 25 ? .25 : .5) }); if (round === 6 && loud) Nhac.level(2); if (round === 20 && loud) Nhac.level(1); idle(); });
        later(14000, idle);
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
            const con = this.MOC - Date.now(), days = this.days(Date.now()); // ngày lịch, khớp ô lịch ngoài trang chủ
            left.textContent = days > 1 ? 'Còn ' + days + ' ngày. ' : con > 0 ? 'Đêm nay đó! ' : '';
        }
        document.addEventListener('click', event => { if (event.target.closest('[data-giao-thua]')) this.open(); });
        const root = this.el('screen-giao-thua');
        new MutationObserver(() => {
            if (root.classList.contains('active') || !this.stage) return;
            this.stop(); App.gameMusic(null); this.lock?.release(); this.ready = false;
            if (this.fromHash(location.hash) !== null) history.replaceState(null, '', location.pathname + location.search);
        }).observe(root, { attributes: true, attributeFilter: ['class'] });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) this.awake(); });
        addEventListener('hashchange', () => this.fromAddress());
        this.fromAddress();
    }
};

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => GiaoThua.init());
if (typeof module !== 'undefined') module.exports = GiaoThua;
