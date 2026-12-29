/* ============================================
   LI XI MAY MAN - Khoảnh khắc mở lì xì
   Chỉ lo hình ảnh, âm thanh và cử chỉ. Không chọn giải, không ghi dữ liệu.
   ============================================ */

const Motion = {
    query: window.matchMedia('(prefers-reduced-motion: reduce)'),
    get reduced() { return this.query.matches || App.lite; },
    wait(ms) { return new Promise(r => setTimeout(r, this.reduced ? Math.min(ms, 150) : ms)); },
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
    label(p) { return this.money(p) ? this.money(p).toLocaleString('vi-VN') + 'đ' : p.name; },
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

// Cánh hoa, xu vàng và vụn nhũ trên một canvas phủ toàn trang
const Petals = {
    canvas: null, ctx: null, items: [], raf: 0, last: 0, sprites: {},
    init() {
        this.canvas = document.getElementById('confetti-canvas');
        this.ctx = this.canvas.getContext('2d');
        window.addEventListener('resize', () => { if (this.raf) this.resize(); });
        document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
        const make = (size, paint) => {
            const c = document.createElement('canvas'); c.width = c.height = size;
            const x = c.getContext('2d'); x.translate(size / 2, size / 2); paint(x, size / 2); return c;
        };
        const flower = (petal, heart) => (x, r) => {
            for (let i = 0; i < 5; i++) {
                x.save(); x.rotate(i * Math.PI * 2 / 5);
                const g = x.createRadialGradient(0, -r * 0.1, 1, 0, -r * 0.5, r * 0.6);
                g.addColorStop(0, petal[1]); g.addColorStop(0.6, petal[0]); g.addColorStop(1, '#ffffff');
                x.fillStyle = g; x.beginPath(); x.ellipse(0, -r * 0.5, r * 0.36, r * 0.44, 0, 0, 7); x.fill();
                x.restore();
            }
            x.fillStyle = heart; x.beginPath(); x.arc(0, 0, r * 0.2, 0, 7); x.fill();
        };
        const petal = color => (x, r) => {
            x.fillStyle = color; x.beginPath(); x.moveTo(0, r * 0.9);
            x.bezierCurveTo(r, r * 0.2, r * 0.7, -r * 0.9, 0, -r * 0.6);
            x.bezierCurveTo(-r * 0.7, -r * 0.9, -r, r * 0.2, 0, r * 0.9); x.fill();
        };
        this.sprites = {
            mai: make(56, flower(['#ffd84d', '#f39a12'], '#c8360e')),
            dao: make(56, flower(['#ffa3bf', '#e63d74'], '#ffd263')),
            canhMai: make(36, petal('#ffd263')),
            canhDao: make(36, petal('#ff9dba')),
            xu: make(44, (x, r) => {
                const g = x.createLinearGradient(-r, -r, r, r);
                [[0, '#fff6cf'], [0.35, '#ffd263'], [0.7, '#e08a14'], [1, '#ffe28f']].forEach(stop => g.addColorStop(...stop));
                x.fillStyle = '#a85c0c'; x.beginPath(); x.arc(0, 0, r * 0.95, 0, 7); x.fill();
                x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 0.84, 0, 7); x.fill();
                x.strokeStyle = '#a85c0c'; x.lineWidth = 3; x.strokeRect(-r * 0.26, -r * 0.26, r * 0.52, r * 0.52);
            }),
            nhu: make(10, (x, r) => { x.fillStyle = '#f7c948'; x.fillRect(-r * 0.8, -r * 0.5, r * 1.6, r); })
        };
    },
    resize() {
        this.dpr = Math.min(window.devicePixelRatio || 1, this.slow ? 1 : 2);
        this.canvas.width = window.innerWidth * this.dpr;
        this.canvas.height = window.innerHeight * this.dpr;
    },
    add(list) {
        if (Motion.reduced || document.hidden) return;
        this.items.push(...list);
        if (this.items.length > 220) this.items.splice(0, this.items.length - 220);
        if (!this.raf) { this.canvas.hidden = false; this.resize(); this.last = performance.now(); this.raf = requestAnimationFrame(t => this.frame(t)); }
    },
    make(sprite, x, y, vx, vy, size, life, g = 500) {
        return { sprite, x, y, vx, vy, size, life, age: 0, g, rot: Math.random() * 7, spin: (Math.random() - 0.5) * 7, flip: Math.random() * 7 };
    },
    // Bung lên từ miệng bao
    burst(x, y, count, kinds) {
        this.add(Array.from({ length: count }, (_, i) => {
            const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1, v = 260 + Math.random() * 520;
            return this.make(kinds[i % kinds.length], x + (Math.random() - 0.5) * 120, y, Math.cos(a) * v, Math.sin(a) * v, 12 + Math.random() * 16, 2.6 + Math.random() * 1.4);
        }));
    },
    // Rơi từ trên xuống
    rain(count, kinds) {
        this.add(Array.from({ length: count }, (_, i) =>
            this.make(kinds[i % kinds.length], Math.random() * window.innerWidth, -30 - Math.random() * window.innerHeight * 0.9, (Math.random() - 0.5) * 60, 90 + Math.random() * 120, 14 + Math.random() * 14, 7, 60)));
    },
    flecks(x, y) {
        this.add(Array.from({ length: 3 }, () =>
            this.make('nhu', x, y, (Math.random() - 0.5) * 220, -60 - Math.random() * 160, 4 + Math.random() * 6, 0.9, 900)));
    },
    clear() {
        cancelAnimationFrame(this.raf); this.raf = 0; this.items = [];
        this.canvas.hidden = true; this.canvas.width = this.canvas.height = 1;
    },
    frame(now) {
        const dt = Math.min((now - this.last) / 1000, 0.05), c = this.ctx, d = this.dpr;
        // Máy vẽ không kịp thì hạ độ nét cánh hoa cho đỡ khựng
        if (now - this.last > 26) this.late = (this.late || 0) + 1;
        if (!this.slow && this.late > 14) { this.slow = true; this.resize(); return void (this.raf = requestAnimationFrame(t => this.frame(t))); }
        this.last = now;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.items = this.items.filter(p => {
            p.age += dt; p.vy += p.g * dt; p.vx *= 1 - 0.9 * dt;
            if (p.vy > 230 && p.g < 900) p.vy = 230;
            p.x += (p.vx + Math.sin(p.age * 3 + p.flip) * 26) * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
            if (p.age > p.life || p.y > window.innerHeight + 40) return false;
            const squash = 0.35 + 0.65 * Math.abs(Math.cos(p.age * 3 + p.flip)), cos = Math.cos(p.rot) * d, sin = Math.sin(p.rot) * d;
            c.globalAlpha = Math.min(1, (p.life - p.age) * 2.5);
            c.setTransform(cos * squash, sin * squash, -sin, cos, p.x * d, p.y * d);
            c.drawImage(this.sprites[p.sprite], -p.size / 2, -p.size / 2, p.size, p.size);
            return true;
        });
        c.globalAlpha = 1;
        this.raf = this.items.length ? requestAnimationFrame(t => this.frame(t)) : 0;
        if (!this.raf) this.clear();
    }
};

// Bao lì xì: dùng chung cho lưới bốc bao và màn kết quả (hình vẽ nằm trong <symbol> ở index.html)
const Bao = {
    art(id, cls) { return '<svg class="' + cls + '" viewBox="0 0 300 400" aria-hidden="true"><use href="#' + id + '"></use></svg>'; },
    html(card) {
        return '<div class="bao">' + this.art('bao-lung', 'bao-back') +
            '<div class="bao-flap">' + this.art('bao-nap', 'bao-flap-art') + '</div>' +
            (card || '') + this.art('bao-tui', 'bao-pocket') +
            '<svg class="bao-seal" viewBox="0 0 100 100" aria-hidden="true"><use href="#an-de"></use></svg></div>';
    }
};

const Reveal = {
    // flap: nắp mở 0..1, rise: thiệp rút lên 0..1, settle: từ giữa màn hình về bố cục kết quả 0..1, enter: bay vào 0..1
    s: null, run: 0, opts: null,
    LIFT: 0.82, // quãng thiệp được rút lên, tính theo bề ngang bao
    GRIP: 0.3, // phần đầu của cú vuốt dùng để lật nắp

    init() {
        this.scene = document.getElementById('reveal-scene');
        this.screen = document.getElementById('screen-result');
        this.scene.innerHTML = Bao.html('<div class="thiep" id="thiep"></div>');
        const q = c => this.scene.querySelector(c);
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
        const run = ++this.run;
        this.opts = opts; this.prize = prize; this.kind = PrizeLook.kind(prize);
        this.p = 0; this.drag = null; this.busy = false; this.opened = false; this.ready = false;
        this.el.card.className = 'thiep tint-' + PrizeLook.tint(prize);
        this.el.card.innerHTML = this.cardHTML(prize, opts.player);
        this.screen.classList.remove('is-open', 'is-big', 'is-waiting');
        this.screen.classList.add('is-sealed');
        document.body.classList.add('reveal-lock');
        this.scene.setAttribute('role', 'button'); this.scene.tabIndex = 0;
        this.scene.setAttribute('aria-label', 'Mở bao lì xì');
        window.scrollTo(0, 0);
        Petals.clear();
        this.s = { flap: 0, rise: 0, settle: 0, enter: 0 };
        this.measure(opts.from);
        this.fitAmount();
        if (document.fonts) document.fonts.load('900 40px "Phudu"', PrizeLook.label(prize)).then(() => { if (run === this.run) this.fitAmount(); }, () => { });
        if (opts.still) { Quay.clear(document.getElementById('quay-reveal')); this.finish(true); return; }
        this.render();
        const slot = document.getElementById('quay-reveal');
        if (opts.auto) Quay.clear(slot); else Quay.offer(slot);
        const alive = fn => v => { if (run === this.run) fn(v); };
        Motion.tween(opts.from ? 620 : 520, Motion.back, alive(v => { this.s.enter = v; this.render(); })).then(() => {
            if (run !== this.run) return;
            this.ready = true;
            if (opts.auto) Motion.wait(180).then(() => { if (run === this.run) this.open(); });
            else { this.screen.classList.add('is-waiting'); this.scene.focus({ preventScroll: true }); }
        });
    },
    // Rời màn hình giữa chừng
    cancel() {
        this.run++; this.ready = false;
        document.body.classList.remove('reveal-lock'); Petals.clear();
    },

    cardHTML(prize, player) {
        const esc = t => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
        return '<svg class="thiep-hoa" viewBox="0 0 200 200" aria-hidden="true">' + this.guilloche() + '</svg>' +
            '<img class="thiep-de" src="art/3d/dau-vui.webp?v=net1" width="300" height="267" alt="">' +
            '<div class="thiep-chu"><p class="thiep-gui">Gửi ' + esc(player || 'bạn') + '</p>' +
            '<p class="thiep-so" id="result-prize"><span>' + esc(PrizeLook.label(prize)) + '</span></p>' +
            '<p class="thiep-xuan">Xuân ' + this.lunarYear(new Date()) + '</p></div>' +
            '<svg class="thiep-mai" viewBox="0 0 120 120" aria-hidden="true"><use href="#canh-mai"></use></svg>';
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
        while (size > min && (text.offsetWidth > box.clientWidth || box.offsetHeight > limit)) { size -= 1; box.style.fontSize = size + 'px'; }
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
        if (!this.ready || this.busy || this.opened || this.opts.auto) return;
        Quay.start();
        this.scene.setPointerCapture(e.pointerId);
        this.drag = { id: e.pointerId, y: e.clientY, base: this.p || 0, moved: false, cracked: false };
        this.screen.classList.add('is-held');
    },
    pull(e) {
        const d = this.drag; if (!d || e.pointerId !== d.id) return;
        const dy = d.y - e.clientY;
        if (Math.abs(dy) > 6) d.moved = true;
        const p = Math.min(1, Math.max(0, d.base + dy / (this.w * 1.25)));
        if (!d.cracked && p > 0.08) { d.cracked = true; Sound.play('tear'); Motion.buzz(12); }
        if (p > this.GRIP && Math.abs(p - (d.lastRustle || 0)) > 0.12) { d.lastRustle = p; Sound.play('paper'); Motion.buzz(5); }
        this.setPull(p);
        if (p >= 0.82) { this.drag = null; this.open(); }
    },
    release(e) {
        const d = this.drag; if (!d || e.pointerId !== d.id) return;
        this.drag = null; this.screen.classList.remove('is-held');
        if (!d.moved || this.p > 0.6) { this.open(); return; }
        // Buông sớm: thiệp tụt lại, nắp vẫn hé nếu đã bật
        const from = this.p, to = from > this.GRIP ? this.GRIP : 0, run = this.run;
        Motion.tween(320, Motion.out, v => { if (run === this.run && !this.drag && !this.busy) this.setPull(from + (to - from) * v); });
    },

    async open() {
        if (!this.ready || this.busy || this.opened) return;
        this.busy = true; this.drag = null;
        Quay.start();
        this.screen.classList.remove('is-waiting');
        const run = this.run, start = { ...this.s }, live = () => run === this.run;
        this.screen.classList.remove('is-held');
        if (start.flap < 0.98) {
            Sound.play('tear'); Motion.buzz(12);
            await Motion.tween(420, Motion.inOut, v => { if (live()) { this.s.flap = start.flap + (1 - start.flap) * v; this.render(); } });
            if (!live()) return;
        }
        Sound.play('paper');
        const mouth = this.el.bao.getBoundingClientRect(), at = mouth.top + mouth.height * 0.2;
        const big = this.kind === 'big', luck = this.kind === 'luck';
        Motion.wait(180).then(() => {
            if (!live()) return;
            Petals.burst(window.innerWidth / 2, at, big ? 70 : luck ? 14 : 44, big ? ['xu', 'mai', 'canhMai'] : luck ? ['canhDao'] : ['mai', 'canhMai', 'dao', 'canhDao']);
            Sound.play(big ? 'bigwin' : luck ? 'click' : 'win'); if (big) Sound.play('drum');
            Motion.buzz(big ? [30, 40, 30, 40, 80] : 25);
        });
        await Motion.tween(860, Motion.back, v => {
            if (!live()) return;
            this.s.flap = 1; this.s.rise = start.rise + (1 - start.rise) * v;
            this.s.settle = Math.min(1, Math.max(0, start.settle + (1 - start.settle) * v)); this.render();
        });
        if (!live()) return;
        this.finish(false);
    },
    finish(still) {
        this.s = { flap: 1, rise: 1, settle: 1, enter: 1 }; this.p = 0;
        this.busy = false; this.opened = true; this.render();
        this.screen.classList.remove('is-sealed', 'is-held'); this.screen.classList.add('is-open');
        this.screen.classList.toggle('is-big', this.kind === 'big');
        document.body.classList.remove('reveal-lock');
        this.scene.removeAttribute('role'); this.scene.removeAttribute('tabindex'); this.scene.removeAttribute('aria-label');
        if (!still) {
            Quay.reveal(PrizeLook.label(this.prize), this.opts.player ? this.opts.player + ' bóc được' : '');
            if (this.kind === 'big') Petals.rain(70, ['xu', 'canhMai', 'mai']);
            document.getElementById('result-title').focus({ preventScroll: true });
        }
        if (this.opts.onOpen) this.opts.onOpen();
    }
};
