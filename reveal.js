/* ============================================
   LI XI MAY MAN - Khoảnh khắc mở lì xì
   Chỉ lo hình ảnh, âm thanh và cử chỉ. Không chọn giải, không ghi dữ liệu.
   ============================================ */

const Motion = {
    query: window.matchMedia('(prefers-reduced-motion: reduce)'),
    get reduced() { return this.query.matches || App.lite; },
    wait(ms) { return new Promise(r => setTimeout(r, this.reduced ? Math.min(ms, 150) : ms)); },
    // Chờ khung hình hiện tại vẽ xong, để phản hồi của cú bấm hiện ra trước rồi mới làm việc nặng. Thẻ đang ẩn thì không chờ quá 120 ms.
    paint() { return new Promise(r => { const late = setTimeout(r, 120); requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); r(); })); }); },
    buzz(pattern) { if (!this.reduced && navigator.vibrate) navigator.vibrate(pattern); },
    // Chạy fn(0..1) theo từng khung hình
    tween(ms, ease, fn) {
        if (this.reduced) { fn(1); return Promise.resolve(); }
        return new Promise(done => {
            const start = performance.now();
            const step = now => {
                const t = Math.min(Math.max((now - start) / ms, 0), 1);
                fn(ease(t));
                if (t < 1) requestAnimationFrame(step); else done();
            };
            requestAnimationFrame(step);
        });
    },
    out: t => 1 - Math.pow(1 - t, 3),
    inOut: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    back: t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)
};

// Cách trình bày một giải thưởng (giá trị do app.js quyết định)
const PrizeLook = {
    money(p) { return p.value > 0 ? p.value : 0; },
    label(p) { return this.money(p) ? this.money(p).toLocaleString('vi-VN') + ' ₫' : p.name; }, // ₫ vì phông chữ lớn chỉ có chữ hoa, "đ" sẽ thành "Đ"
    kind(p) {
        if (p.value === -1) return p.extraTurnGranted === false ? 'gift' : 'extra';
        const n = this.money(p);
        if (n >= 100000) return 'big';
        if (n) return 'money';
        return /may m[aắ]n/i.test(p.name) ? 'luck' : 'gift';
    },
    // Màu tấm thiệp gợi theo màu tờ tiền polymer cùng mệnh giá
    tint(p) {
        const n = this.money(p);
        if (!n) return 'giay';
        return [500, 200, 100, 50, 20].find(k => n >= k * 1000) || 10;
    }
};

// Bao lì xì: dùng chung cho lưới bốc bao và màn kết quả (hình vẽ nằm trong <symbol> ở index.html)
const Bao = {
    art(id, cls) { return '<svg class="' + cls + '" viewBox="0 0 300 400" aria-hidden="true"><use href="#' + id + '"></use></svg>'; },
    // Hoa văn dát vàng của bao chỉ tải khi sắp mở bao, khách lướt trang chủ khỏi tốn.
    hoa() { document.querySelectorAll('image[data-href]').forEach(i => { i.setAttribute('href', i.dataset.href); i.removeAttribute('data-href'); }); },
    html(card, hoa = true) {
        if (hoa) this.hoa();
        return '<div class="bao">' + this.art('bao-lung', 'bao-back') +
            '<div class="bao-flap">' + this.art('bao-nap', 'bao-flap-art') + '</div>' +
            (card || '') + this.art('bao-tui', 'bao-pocket') +
            '<svg class="bao-seal" viewBox="0 0 100 100" aria-hidden="true"><use href="#an-de"></use></svg></div>';
    }
};
document.addEventListener('pointerdown', event => { if (event.target.closest?.('[data-demo],#btn-join-room,.packet,#spinBtn')) Bao.hoa(); }, { passive: true });

const Reveal = {
    // flap: nắp mở 0..1, rise: thiệp rút lên 0..1, settle: từ giữa màn hình về bố cục kết quả 0..1, enter: bay vào 0..1
    s: null, run: 0, opts: null,
    LIFT: 0.82, // quãng thiệp được rút lên, tính theo bề ngang bao
    GRIP: 0.3, // phần đầu của cú vuốt dùng để lật nắp

    init() {
        this.scene = document.getElementById('reveal-scene');
        this.screen = document.getElementById('screen-result');
        this.scene.innerHTML = Bao.html('<div class="thiep" id="thiep"></div>', false);
        const q = c => this.scene.querySelector(c);
        // Quầng sáng sau bao: vẽ tia một lần rồi chỉ xoay lớp ảnh
        const glow = document.createElement('div'); glow.className = 'hao-quang'; glow.setAttribute('aria-hidden', 'true'); this.scene.prepend(glow); this.glow = glow;
        const leak = document.createElement('i'); leak.className = 'bao-sang'; q('.bao').insertBefore(leak, q('.thiep')); this.leak = leak;
        this.el = { bao: q('.bao'), back: q('.bao-back'), flap: q('.bao-flap'), card: q('.thiep'), pocket: q('.bao-pocket'), seal: q('.bao-seal') };
        this.scene.addEventListener('pointerdown', e => this.grab(e));
        this.scene.addEventListener('pointermove', e => this.pull(e));
        ['pointerup', 'pointercancel'].forEach(t => this.scene.addEventListener(t, e => this.release(e)));
        this.scene.addEventListener('keydown', e => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            e.preventDefault(); this.open();
        });
        window.addEventListener('resize', () => { if (this.s && this.screen.classList.contains('active')) { this.measure(); this.render(); } });
    },

    /* opts: player, greeting, from (khung DOMRect của bao vừa chọn), auto (tự mở), still (không diễn lại), onOpen */
    show(prize, opts) {
        if (this.dressed !== prize) this.dress(prize, opts);
        this.dressed = null;
        const run = this.run;
        this.measure(opts.from);
        this.fitAmount();
        const font = '900 40px "Phudu"', label = PrizeLook.label(prize);
        if (document.fonts && !document.fonts.check(font, label)) document.fonts.load(font, label).then(() => { if (run === this.run && !this.veiled) this.fitAmount(); }, () => { });
        if (opts.still) { Quay.clear(document.getElementById('quay-reveal')); this.finish(true); return; }
        // Bốc bao trúng tiền thì giấu số cho tới lúc số dừng. Quà và lời chúc không chạy số, kẻo tưởng vừa hụt giải lớn.
        // Vòng quay và vé cào đã thấy giải rồi nên hiện luôn.
        if (!opts.auto && !Motion.reduced && PrizeLook.money(prize) && this.levels().length > 1) this.veil();
        this.render(); this.born = performance.now();
        Sound.play('vut', { vol: .9 });
        const slot = document.getElementById('quay-reveal');
        // Tự mở là từ vòng quay hay vé cào: camera đã bật ở màn chơi thì quay tiếp sang đây.
        if (!opts.auto) Quay.offer(slot);
        else if (Quay.cam) Quay.follow(this.screen);
        else Quay.clear(slot);
        const alive = fn => v => { if (run === this.run) fn(v); };
        Motion.tween(opts.from ? 620 : 520, Motion.back, alive(v => { this.s.enter = v; this.render(); })).then(() => {
            if (run !== this.run) return;
            this.ready = true; const early = this.early; this.early = null;
            Sound.play('roi', { vol: .8 }); Vfx.burst(this.el.bao, 'sao', { n: 10, power: 300 });
            if (opts.auto) Motion.wait(180).then(() => { if (run === this.run) this.open(); });
            else if (early?.tap) this.open();
            else {
                this.screen.classList.add('is-waiting'); this.scene.focus({ preventScroll: true });
                if (early?.held) this.hold(early.id, early.y); // ngón tay vẫn đè: kéo tiếp được luôn
            }
        });
    },
    // ---- Hồi hộp: thiệp rút lên còn che số, rồi số nhảy qua các mức của phòng và chậm dần ----
    levels() { return [...new Set((this.opts.muc || []).filter(v => v > 0))].sort((a, b) => a - b); },
    veil() {
        this.veiled = this.el.card.className;
        this.el.card.className = 'thiep tint-giay dang-do';
        const box = this.el.card.querySelector('.thiep-so');
        box.style.whiteSpace = 'nowrap'; box.style.fontSize = this.w * .15 + 'px';
        box.firstElementChild.textContent = '? ? ?';
    },
    unveil() {
        if (!this.veiled) return;
        this.el.card.className = this.veiled; this.veiled = null;
        this.el.card.querySelector('.thiep-so span').textContent = PrizeLook.label(this.prize);
        this.fitAmount();
    },
    async roll(live) {
        const muc = this.levels(), labels = muc.map(v => v.toLocaleString('vi-VN') + ' ₫');
        const box = this.el.card.querySelector('.thiep-so'), text = box.firstElementChild;
        box.style.fontSize = Math.min(this.w * .15, this.w * 1.35 / Math.max(...labels.map(l => l.length))) + 'px';
        // Chạy lần lượt từ thấp lên cao rồi vòng lại, nhịp thưa dần, dừng đúng giải đã có.
        const gaps = [70, 70, 75, 80, 90, 105, 125, 150, 185, 230, 290], dich = Math.max(0, muc.indexOf(PrizeLook.money(this.prize)));
        const n = muc.length, dau = ((dich - gaps.length) % n + n) % n;
        for (let k = 0; k < gaps.length; k++) {
            text.textContent = labels[(dau + k) % n];
            Sound.play('nac', { pitch: .85 + k * .07, vol: .6 + k * .04 }); if (k > 5) Motion.buzz(8);
            if (k === 7) Sound.play('tim', { vol: .9 });
            await Motion.wait(gaps[k]);
            if (!live()) return;
        }
        this.unveil();
    },
    // Phần chỉ ghi, không đo. Gọi trước khi bật màn kết quả thì trình duyệt chỉ phải dàn trang một lần, máy yếu không khựng.
    dress(prize, opts) {
        Bao.hoa(); this.run++; this.dressed = prize;
        this.opts = opts; this.prize = prize; this.kind = PrizeLook.kind(prize);
        // Có các mức của phòng thì lớn nhỏ tính theo phòng, không theo con số cứng.
        if (opts.bac && PrizeLook.money(prize)) this.kind = opts.bac >= 3 ? 'big' : 'money';
        this.p = 0; this.drag = null; this.busy = false; this.opened = false; this.ready = false; this.early = null; this.born = 0; this.veiled = null;
        this.el.card.className = 'thiep tint-' + PrizeLook.tint(prize) + (opts.bac === 4 ? ' dinh-phong' : '') + (this.kind === 'gift' ? ' co-hop cho-mo' : '');
        this.el.card.innerHTML = this.cardHTML(prize, opts.player, opts.thu, opts.bac);
        this.screen.classList.remove('is-open', 'is-big', 'is-dinh', 'is-waiting', 'is-opening');
        this.screen.classList.add('is-sealed');
        this.rays(); this.light(0);
        document.body.classList.add('reveal-lock');
        this.scene.setAttribute('role', 'button'); this.scene.tabIndex = 0;
        this.scene.setAttribute('aria-label', 'Mở bao lì xì');
        Petals.clear();
        this.s = { flap: 0, rise: 0, settle: 0, enter: 0 };
    },
    // Vẽ sẵn tia sáng và hoa văn lúc rảnh, trước khi khách chọn bao
    warm() { Vfx.warm(); (window.requestIdleCallback || (fn => setTimeout(fn, 200)))(() => { Bao.hoa(); this.rays(); this.guilloche(); }, { timeout: 2000 }); },
    // Rời màn hình giữa chừng
    cancel() {
        this.run++; this.ready = false; this.born = 0; this.early = null;
        document.body.classList.remove('reveal-lock'); Petals.clear();
    },

    // Tia sáng vẽ sẵn trên một tấm ảnh nhỏ, mềm ở mép nên phóng to không vỡ
    rays() {
        if (this.glow.firstChild || Motion.reduced) return;
        for (const [count, turn] of [[13, 0], [9, .4]]) {
            const c = document.createElement('canvas'), x = c.getContext('2d'), R = 260; c.width = c.height = R * 2; x.translate(R, R);
            const shade = x.createRadialGradient(0, 0, 10, 0, 0, R); shade.addColorStop(0, 'rgba(255,226,140,.95)'); shade.addColorStop(.35, 'rgba(255,200,90,.45)'); shade.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = shade;
            for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2 + turn, w = .1 + (i * 7 % 5) * .022; for (const k of [1, .62, .3]) { x.globalAlpha = .4; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a - w * k, a + w * k); x.fill(); } }
            this.glow.append(c);
        }
    },
    // Ánh sáng hắt ra từ miệng bao: 0 tối, 1 sáng rực
    light(k) {
        this.leak.style.opacity = Math.min(1, k * 1.15).toFixed(2); this.leak.style.scale = (.6 + k * .7).toFixed(2);
        this.glow.style.opacity = (k * .8).toFixed(2); this.glow.style.scale = (.45 + k * .55).toFixed(2);
    },
    // Bậc ăn mừng: 1 chúc may mắn, 2 có lộc, 3 trúng lớn, 4 giải cao nhất
    level() { const n = PrizeLook.money(this.prize); return this.kind === 'luck' ? 1 : this.opts.bac ? this.opts.bac : n >= 500000 ? 4 : this.kind === 'big' ? 3 : 2; },

    cardHTML(prize, player, thu, bac) {
        const esc = t => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
        return '<svg class="thiep-hoa" viewBox="0 0 200 200" aria-hidden="true">' + this.guilloche() + '</svg>' +
            (this.kind === 'gift' ? this.hopQua() + '<p class="hop-moi">Chạm để mở quà</p>' : '<img class="thiep-de" src="art/3d/dau-vui.webp?v=gam1" width="300" height="267" alt="">') +
            '<div class="thiep-chu"><p class="thiep-gui' + ([...String(player || '')].length > 12 ? ' dai' : '') + '">Gửi ' + esc(player || 'bạn') + '</p>' +
            (bac === 4 ? '<p class="thiep-dinh">★ Lộc to nhất phòng</p>' : '') +
            '<p class="thiep-so" id="result-prize"><span>' + esc(PrizeLook.label(prize)) + '</span></p>' +
            // Ảnh chụp riêng tấm thiệp lúc chơi thử cũng phải thấy ngay đó không phải tiền thật
            (thu ? '<p class="thiep-xuan thu">Tiền chơi thử</p>' : '<p class="thiep-xuan">Xuân ' + this.lunarYear(new Date()) + '</p>') + '</div>' +
            '<svg class="thiep-mai" viewBox="0 0 120 120" aria-hidden="true"><use href="#canh-mai"></use></svg>';
    },
    // Trúng quà thì trên thiệp là một hộp quà đóng kín, tự tay chạm cho bật nắp mới thấy tên quà
    hopQua() {
        return '<div class="thiep-qua" aria-hidden="true"><svg viewBox="0 0 120 110">' +
            '<ellipse cx="60" cy="104" rx="46" ry="5" fill="#5a040b" opacity=".18"/>' +
            '<g class="hop-than"><rect x="20" y="52" width="80" height="50" rx="7" fill="#c20f19"/><rect x="52" y="52" width="16" height="50" fill="#ffc93c"/><rect x="20" y="52" width="80" height="8" fill="#5a040b" opacity=".3"/></g>' +
            '<g class="hop-nap"><path d="M60 34C48 8 24 14 30 28c4 8 18 8 30 6ZM60 34C72 8 96 14 90 28c-4 8-18 8-30 6Z" fill="#ffc93c" stroke="#b9780d" stroke-width="2"/>' +
            '<rect x="13" y="34" width="94" height="21" rx="6" fill="#e5202a"/><rect x="51" y="34" width="18" height="21" fill="#ffdf7a"/><circle cx="60" cy="33" r="7" fill="#ffdf7a" stroke="#b9780d" stroke-width="2"/></g></svg></div>';
    },
    // Hộp lắc chờ, chạm là bật nắp. Ai không chạm thì lát sau tự bật, không kẹt lại.
    async moHop(live) {
        const card = this.el.card;
        card.classList.add('dang-cho'); this.scene.setAttribute('aria-label', 'Mở hộp quà'); this.scene.focus({ preventScroll: true });
        Sound.play('tim'); Motion.buzz(18);
        await new Promise(done => {
            const xong = e => { if (e?.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return; clearTimeout(hen); ['pointerdown', 'keydown'].forEach(t => this.scene.removeEventListener(t, xong)); done(); };
            const hen = setTimeout(xong, 3200);
            ['pointerdown', 'keydown'].forEach(t => this.scene.addEventListener(t, xong));
        });
        if (!live()) return;
        card.classList.add('bat-nap');
        const hop = card.querySelector('.thiep-qua');
        Sound.play('xoe'); Sound.play('cac', { vol: 1.2 }); Motion.buzz([20, 40, 60]);
        Vfx.burst(hop, 'giay', { n: 30, power: 520 }); Vfx.burst(hop, 'sao', { n: 18, power: 420 }); Vfx.ring(hop, { size: 260 });
        await Motion.wait(420);
        card.classList.remove('dang-cho');
    },
    // Từ tháng 9 trở đi tính cho Tết sắp tới
    lunarYear(d) {
        const y = d.getFullYear() + (d.getMonth() >= 8 ? 1 : 0);
        const can = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
        const chi = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
        return can[y % 10] + ' ' + chi[y % 12] + ' ' + y;
    },
    // Hoa văn lưới xoắn kiểu giấy bạc
    guilloche() {
        if (this._rose) return this._rose;
        const ring = (r, amp, n, phase) => {
            let d = '';
            for (let i = 0; i <= 240; i++) {
                const a = i / 240 * Math.PI * 2, q = r + amp * Math.sin(n * a + phase);
                d += (i ? 'L' : 'M') + (100 + q * Math.cos(a)).toFixed(1) + ' ' + (100 + q * Math.sin(a)).toFixed(1);
            }
            return '<path d="' + d + 'Z"/>';
        };
        let out = '';
        for (let k = 0; k < 6; k++) out += ring(78, 16, 12, k * Math.PI / 3);
        for (let k = 0; k < 4; k++) out += ring(52, 7, 16, k * Math.PI / 2);
        return (this._rose = out);
    },
    fitAmount() {
        const box = this.el.card.querySelector('.thiep-so'), text = box.firstElementChild;
        let size = this.w * 0.175;
        box.style.fontSize = size + 'px';
        box.style.whiteSpace = /\s/.test(text.textContent) ? '' : 'nowrap';
        const min = this.w * 0.085, limit = this.w * 0.36;
        // Một dòng thì tính thẳng ra cỡ vừa khung; nhiều dòng thì hạ dần. Mỗi lần đo là một lần dàn trang nên giữ thật ít.
        for (let i = 0; i < 12 && size > min; i++) {
            const over = Math.max(text.offsetWidth / box.clientWidth, box.offsetHeight / limit);
            if (over <= 1) break;
            size = Math.max(min, box.style.whiteSpace ? Math.floor(size / over * 2) / 2 : size * .94); box.style.fontSize = size + 'px';
        }
    },

    measure(from) {
        this.w = this.el.bao.offsetWidth; this.h = this.w * 4 / 3;
        const box = this.scene.getBoundingClientRect();
        this.sceneH = box.height;
        // Lúc còn niêm phong, bao nằm giữa màn hình, chừa chỗ phía trên để rút thiệp
        const middle = (window.innerHeight - this.h) * 0.56;
        this.sealedY = middle - (box.top + window.scrollY);
        this.openY = this.w * this.LIFT;
        if (from) {
            const r = from;
            this.from = {
                x: r.left + r.width / 2 - window.innerWidth / 2,
                y: r.top + r.height / 2 - (middle + this.h / 2),
                k: r.width / this.w
            };
        } else if (!this.s || this.s.enter === 0) this.from = { x: 0, y: this.h * 0.7, k: 0.5 };
    },
    render() {
        const { flap, rise, settle, enter } = this.s, e = this.el, f = this.from, far = 1 - enter;
        const y = this.sealedY * (1 - settle) + this.openY * settle;
        const k = f.k + (1 - f.k) * enter;
        e.bao.style.transform = 'translate3d(' + f.x * far + 'px,' + (y + f.y * far) + 'px,0) scale(' + k + ')';
        e.bao.style.opacity = this.opts && !this.opts.from ? Math.min(1, Math.max(0, enter * 2)) : 1;
        const deg = flap * 180;
        e.flap.style.transform = 'perspective(' + this.w * 4 + 'px) rotateX(' + deg + 'deg)';
        e.flap.classList.toggle('is-back', deg > 90);
        // Ấn vỡ khi nắp bật
        const crack = Math.min(1, flap * 3);
        e.seal.style.opacity = 1 - crack;
        e.seal.style.transform = 'translate(-50%,-50%) scale(' + (1 + crack * 0.5) + ') rotate(' + crack * 18 + 'deg)';
        e.card.style.transform = 'translate3d(0,' + (-rise * this.w * this.LIFT) + 'px,0) rotate(' + Math.sin(rise * Math.PI) * -1.6 + 'deg)';
        const cut = 'linear-gradient(#000 ' + (100 - settle * 64) + '%, transparent ' + (118 - settle * 63) + '%)';
        [e.back, e.pocket].forEach(n => { n.style.webkitMaskImage = n.style.maskImage = settle ? cut : 'none'; });
    },

    // ---- Cử chỉ ----
    setPull(p) {
        const g = this.GRIP;
        this.s.flap = Motion.out(Math.min(p / g, 1));
        this.s.rise = p > g ? (p - g) / (1 - g) : 0;
        this.p = p; this.render();
    },
    grab(e) {
        if (this.busy || this.opened || !this.opts || this.opts.auto) return;
        if (!this.ready) {
            // Bao còn đang bay vào: nhận cú chạm ngay, bao tới nơi là mở. Cú chạm dư của lần chọn bao (150 ms đầu) chỉ lấp lánh thôi.
            if (!this.born) return;
            this.scene.setPointerCapture(e.pointerId);
            this.early = { id: e.pointerId, y: e.clientY, held: true, tap: this.early?.tap, real: performance.now() - this.born > 150 };
            Sound.play('cham'); Motion.buzz(8); Vfx.burst(e.clientX, e.clientY, 'sao', { n: 6, power: 220 });
            return;
        }
        this.scene.setPointerCapture(e.pointerId);
        this.hold(e.pointerId, e.clientY);
    },
    hold(id, y) {
        Quay.start();
        this.drag = { id, y, base: this.p || 0, moved: false, cracked: false };
        this.screen.classList.add('is-held');
    },
    pull(e) {
        if (this.early?.id === e.pointerId) { this.early.y = e.clientY; return; }
        const d = this.drag; if (!d || e.pointerId !== d.id) return;
        const dy = d.y - e.clientY;
        if (Math.abs(dy) > 6) d.moved = true;
        const p = Math.min(1, Math.max(0, d.base + dy / (this.w * 1.25)));
        if (!d.cracked && p > 0.08) { d.cracked = true; this.crack(); }
        // Kéo càng cao, nốt đàn càng cao và ánh sáng càng mạnh
        if (p > this.GRIP && Math.abs(p - (d.lastRustle || 0)) > 0.075) { const up = p > (d.lastRustle || 0); d.lastRustle = p; if (up) Sound.note(2 + Math.round((p - this.GRIP) * 14), { vol: .55 }); Sound.play('paper', { vol: .8 }); Motion.buzz(5 + p * 10); }
        this.setPull(p); this.light(Math.max(0, (p - .12) * .85));
        this.el.bao.style.rotate = (Math.sin(p * 70) * p * 1.7).toFixed(2) + 'deg'; // càng kéo cao bao càng rung trên tay
        if (p >= 0.82) { this.drag = null; this.open(); }
    },
    release(e) {
        const early = this.early; if (early?.id === e.pointerId) { early.held = false; early.tap ||= early.real && e.type === 'pointerup'; return; }
        const d = this.drag; if (!d || e.pointerId !== d.id) return;
        this.drag = null; this.screen.classList.remove('is-held'); this.el.bao.style.rotate = '';
        if (!d.moved || this.p > 0.6) { this.open(); return; }
        // Buông sớm: thiệp tụt lại, nắp vẫn hé nếu đã bật
        const from = this.p, to = from > this.GRIP ? this.GRIP : 0, run = this.run;
        Motion.tween(320, Motion.out, v => { if (run === this.run && !this.drag && !this.busy) { const p = from + (to - from) * v; this.setPull(p); this.light(Math.max(0, (p - .12) * .85)); } });
    },

    // Ấn niêm phong vỡ ra từng mảnh
    crack() {
        const b = this.el.seal.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
        Sound.play('tear'); Sound.play('cac', { vol: 1.3 }); Motion.buzz(14);
        Vfx.burst(x, y, 'manh', { n: 14, colour: '#e9b23c' }); Vfx.burst(x, y, 'nhu', { n: 10 }); Vfx.ring({ x, y }, { size: 170, life: .4 });
    },
    // Số tiền và dòng tựa luôn đọc được, xu hoa bay ngang thì lặn ra sau
    chua() { Vfx.chua(this.el.card.querySelector('.thiep-chu'), document.getElementById('result-title')); },
    async open() {
        if (!this.ready || this.busy || this.opened) return;
        this.busy = true; this.drag = null; this.el.bao.style.rotate = '';
        Quay.start();
        this.screen.classList.remove('is-waiting'); this.screen.classList.add('is-opening');
        const run = this.run, start = { ...this.s }, live = () => run === this.run, calm = Motion.reduced;
        this.screen.classList.remove('is-held');
        if (start.flap < 0.98) {
            if (start.flap < .3) this.crack(); else Sound.play('tear');
            await Motion.tween(420, Motion.inOut, v => { if (live()) { this.s.flap = start.flap + (1 - start.flap) * v; this.render(); this.light(Math.max(start.rise, .3 * v)); } });
            if (!live()) return;
        }
        // Thiệp nhú lên rồi khựng lại một nhịp tim cho hồi hộp. Vòng quay và vé cào đã biết giải rồi thì bỏ qua.
        if (!this.opts.auto && !calm && start.rise < .45) {
            const from = this.s.rise = start.rise, peek = Math.max(from, .2);
            Sound.play('tim'); Sound.play('len', { vol: .7, pitch: 1.6 });
            await Motion.tween(720, Motion.inOut, v => { if (live()) { this.s.rise = from + (peek - from) * v + (v < 1 ? Math.sin(v * 40) * .006 : 0); this.render(); this.light(.3 + v * .55); } });
            if (!live()) return;
            start.rise = this.s.rise;
        }
        Sound.play('paper'); Sound.play('vut');
        const mouth = this.el.bao.getBoundingClientRect(), at = { x: mouth.left + mouth.width / 2, y: mouth.top + mouth.height * 0.2 };
        const level = this.level(), money = PrizeLook.money(this.prize), text = this.el.card.querySelector('.thiep-so').firstElementChild;
        const rolling = !!this.veiled, hop = this.kind === 'gift' && !calm;
        const mung = () => {
            this.chua();
            Vfx.celebrate(level, at); Motion.buzz(level >= 3 ? [30, 40, 30, 40, 80, 40, 120] : 25);
            if (level >= 3) Vfx.shake(this.scene, 12, 620);
            if (this.kind === 'luck') Sound.play('be', { delay: .35, vol: .8 });
        };
        // Đang giấu giải thì mừng đúng lúc số dừng, không nổ trước kẻo lộ.
        const stopped = rolling ? this.roll(live).then(() => {
            if (!live()) return;
            mung(); Vfx.pop(text.parentNode, level >= 3 ? 1.32 : 1.16); if (money) Sound.play('xu');
        }) : null;
        // Vòng quay và vé cào đã thấy số rồi: đếm lại từ 0 là thừa và làm nhạt cú mừng
        const dem = money && !calm && !rolling && !this.opts.auto;
        if (dem) text.textContent = '0 ₫';
        if (!rolling && !hop) Motion.wait(this.opts.auto ? 180 : 60).then(() => {
            if (!live()) return;
            mung();
            if (!dem && money) Sound.play('xu');
            if (dem) Vfx.count(text, 0, money, { ms: level >= 3 ? 1500 : 850, show: n => (Math.round(n / 1000) * 1000).toLocaleString('vi-VN') + ' ₫', tick: i => Sound.play('nac', { pitch: 1 + i * .05, vol: .7 }) })
                .then(() => { if (!live()) return; text.textContent = PrizeLook.label(this.prize); Vfx.pop(text.parentNode, level >= 3 ? 1.32 : 1.16); Sound.play('xu'); });
        });
        await Motion.tween(860, Motion.back, v => {
            if (!live()) return;
            this.s.flap = 1; this.s.rise = start.rise + (1 - start.rise) * v;
            this.s.settle = Math.min(1, Math.max(0, start.settle + (1 - start.settle) * v)); this.render(); this.light(.85 + .15 * v);
        });
        await stopped;
        if (!live()) return;
        if (hop) {
            await this.moHop(live);
            if (!live()) return;
            this.el.card.classList.remove('cho-mo'); mung(); Vfx.pop(text.parentNode, 1.4, 520);
        }
        this.finish(false);
    },
    finish(still) {
        this.unveil();
        if (this.kind === 'gift') { this.el.card.classList.remove('cho-mo', 'dang-cho'); this.el.card.classList.add('bat-nap'); }
        this.s = { flap: 1, rise: 1, settle: 1, enter: 1 }; this.p = 0;
        this.busy = false; this.opened = true; this.render();
        this.screen.classList.remove('is-sealed', 'is-held', 'is-opening'); this.screen.classList.add('is-open');
        this.screen.classList.toggle('is-dinh', !still && this.level() === 4 && PrizeLook.money(this.prize) > 0);
        if (!still) this.chua();
        this.screen.classList.toggle('is-big', this.kind === 'big');
        this.light(still ? 0 : this.kind === 'luck' ? .25 : this.kind === 'big' ? 1 : .6);
        document.body.classList.remove('reveal-lock');
        this.scene.removeAttribute('role'); this.scene.removeAttribute('tabindex'); this.scene.removeAttribute('aria-label');
        if (!still) {
            Quay.reveal(PrizeLook.label(this.prize), this.opts.player ? this.opts.player + ' bóc được' : '');
            document.getElementById('result-title').focus({ preventScroll: true });
        }
        if (this.opts.onOpen) this.opts.onOpen();
    }
};
