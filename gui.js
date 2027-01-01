// Gửi bao lì xì và đòi lì xì bằng một đường link.
// Toàn bộ nội dung nằm sau dấu # của link: không lên máy chủ, không cần đăng nhập, không tốn lượt Firebase.
// Trang không chuyển tiền; số lộc trong bao là lời hứa của người gửi.
const Gui = {
    LIMIT: 1e9,
    gates: ['', 'choc', 'chuc', 'do'],
    looks: [['', 'Đỏ son'], ['vang', 'Vàng kim'], ['ngoc', 'Xanh ngọc'], ['dao', 'Hồng đào']],
    // Mốc giờ bóc tính bằng phút, chỉ nhận trong khoảng 2026 tới 2029.
    FROM: Date.UTC(2026, 0, 1) / 60000,
    TO: Date.UTC(2030, 0, 1) / 60000,
    chips: ['10.000đ', '20.000đ', '50.000đ', '100.000đ', '200.000đ', 'Một cái ôm'],
    lucky: [['39.000đ', 'thần tài'], ['68.000đ', 'lộc phát'], ['86.000đ', 'phát lộc']],
    wishes: {
        bao: [
            'Năm mới phát tài, ăn gì cũng ngon mà không lên cân!',
            'Chúc năm Mùi không ai bùi ngùi, lương thưởng tới tới!',
            'Sức khoẻ như trâu, tiền vô như nước, người yêu tự tới.',
            'Lộc nhỏ lòng to, nhận rồi nhớ cười một cái nha.',
            'Cả năm bình an, không ai hỏi chuyện cưới xin!'
        ],
        xin: [
            'Năm hết Tết đến, ví em mỏng như lá lúa. Thương em với!',
            'Con chúc trước cho nóng, lì xì tính sau cũng được, mà sớm thì hơn.',
            'Em đã ngoan cả năm (gần cả năm). Xin một bao lấy hên.',
            'Bạn bè là phải lì xì nhau, luật mới ra sáng nay.'
        ]
    },
    excuses: [
        'Lộc đang trên đường, kẹt xe ở ngã tư Tết. Đợi xíu nha!',
        'Ví đang ăn kiêng, qua rằm tính tiếp.',
        'Cho một câu chúc trước nè: năm mới giàu sang, khỏi phải đi xin!',
        'Lì xì bằng tình thương, quy đổi không được đâu nha.',
        'Đã nhận đơn. Thời gian xử lý: từ giờ tới Tết năm sau.'
    ],

    // ---------- Link (không đụng tới trang, bài thử chạy được bằng node) ----------
    // Lời người lạ viết hiện ngay trên trang mình, nên bỏ hết thứ giống đường link hay số tài khoản.
    clean(value, max) {
        if (typeof value !== 'string') return '';
        const text = value.normalize('NFKC')
            .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')
            .replace(/(?:https?:\/\/|www\.)\S+|\b[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:com|net|org|vn|info|xyz|top|me|io|co|link|click|shop|site|online|app|ly|gd|cc)\b\S*/giu, '(đã ẩn link)')
            // Từ 8 chữ số trở lên, dù có cách hay chấm gạch, có thể là số tài khoản hay điện thoại.
            // Chỉ chừa số tiền viết đúng kiểu, ví dụ 10.000.000đ.
            .replace(/\p{Nd}(?:[^\p{L}\p{Nd}]{0,3}\p{Nd}){7,}/gu, (run, at, all) =>
                /^\d{1,3}(?:\.\d{3})*\.000$/.test(run) && /^ ?(?:đ(?![\p{L}])|đồng|vnđ|vnd)/iu.test(all.slice(at + run.length)) ? run : '(đã ẩn số)')
            .replace(/\s+/g, ' ').trim();
        return [...text].slice(0, max).join('').trim();
    },
    // Chỉ giữ đúng các ô đã biết, đúng kiểu, đúng độ dài. Thiếu người gửi thì coi như link hỏng.
    tidy(raw) {
        if (!raw || typeof raw !== 'object') return null;
        const data = {
            t: raw.t === 'xin' ? 'xin' : 'bao',
            g: this.clean(raw.g, 24),
            n: this.clean(raw.n, 24),
            m: this.clean(raw.m, 160),
            s: Number.isInteger(raw.s) && raw.s > 0 && raw.s <= this.LIMIT ? raw.s : 0,
            q: this.clean(raw.q, 40),
            c: this.gates.includes(raw.c) ? raw.c : '',
            h: this.clean(raw.h, 80),
            d: this.clean(raw.d, 30),
            k: this.looks.some(([id]) => id === raw.k) ? raw.k : '',
            o: Number.isInteger(raw.o) && raw.o > this.FROM && raw.o < this.TO ? raw.o : 0,
            i: typeof raw.i === 'string' && /^[a-z0-9]{4,12}$/.test(raw.i) ? raw.i : ''
        };
        if (!data.g) return null;
        if (data.s) data.q = '';
        if (data.t === 'xin') { data.c = ''; data.k = ''; data.o = 0; }
        if (data.c === 'do' && !(data.h && this.plain(data.d))) data.c = '';
        if (data.c !== 'do') data.h = data.d = '';
        return data;
    },
    encode(data) {
        const short = Object.fromEntries(Object.entries(this.tidy(data) || {}).filter(([, v]) => v));
        const bytes = new TextEncoder().encode(JSON.stringify(short));
        return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    },
    decode(code) {
        try {
            if (typeof code !== 'string' || code.length > 3000 || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
            const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
            return this.tidy(JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0)))));
        } catch { return null; }
    },
    // Đáp án câu đố: không kén dấu, hoa thường, dấu câu.
    plain(text) {
        return String(text || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9]+/g, '');
    },

    // ---------- Màn hình ----------
    tab: 'bao',
    gate: '',
    look: '',
    when: '',
    idea: 0,
    el(id) { return document.getElementById(id); },
    money(data) { return data.s ? data.s.toLocaleString('vi-VN') + ' ₫' : data.q || 'Một bao đầy lộc'; },
    link(data) { return location.origin + location.pathname + '#bao=' + this.encode(data); },
    now() { return typeof GiaoThua === 'undefined' ? Date.now() : GiaoThua.now(); },
    whenText(minutes) { return new Date(minutes * 60000).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'numeric', year: 'numeric' }); },
    left(ms) {
        const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
        return d ? d + ' ngày ' + h + ' giờ' : h ? h + ' giờ ' + m + ' phút' : m ? m + ' phút ' + s % 60 + ' giây' : s + ' giây';
    },
    newId() { return Math.random().toString(36).slice(2, 10).padEnd(8, '0'); },

    buildForm() {
        this.el('screen-gui').innerHTML = `
            <button class="back-btn" type="button" id="gui-back">Quay lại</button>
            <div class="brand gui-dau"><div class="brand-thoai"><h1 class="brand-title" id="gui-tieu">Gửi lộc qua link</h1><p class="brand-subtitle" id="gui-phu">Khỏi đăng nhập, gửi Zalo là xong.</p></div></div>
            <form class="khung gui-form" id="gui-form" novalidate>
                <div class="tabs gui-tabs"><button type="button" class="tab" data-tab="bao">Gửi bao</button><button type="button" class="tab" data-tab="xin">Đòi lì xì</button></div>
                <div class="gui-doi">
                    <label><span id="gui-cho-nhan">Gửi cho</span><input class="input-field" id="gui-n" maxlength="24" placeholder="Bé Na"></label>
                    <label>Tên bạn<input class="input-field" id="gui-g" maxlength="24" placeholder="Chú Ba" autocomplete="nickname"></label>
                </div>
                <p class="gui-doc" id="gui-doc" aria-live="polite" hidden></p>
                <label><span id="gui-loc-nhan">Lộc trong bao</span><input class="input-field" id="gui-loc" maxlength="40" placeholder="50k, hoặc một chầu trà sữa"></label>
                <div class="gui-chips" role="group" aria-label="Chọn nhanh">${this.chips.map(c => `<button type="button" data-chip="${c}">${c}</button>`).join('')}</div>
                <div class="gui-chips gui-so-dep" role="group" aria-label="Số đẹp lấy hên">${this.lucky.map(([c, y]) => `<button type="button" data-chip="${c}">${c}<small>${y}</small></button>`).join('')}</div>
                <label>Lời nhắn<textarea class="input-field" id="gui-m" rows="3" maxlength="160"></textarea></label>
                <button type="button" class="text-button" id="gui-idea">Đổi câu khác</button>
                <p class="gui-mo">Ai có link đều đọc được lời nhắn, nên đừng ghi số tài khoản hay mật khẩu.</p>
                <fieldset id="gui-mau"><legend>Màu bao</legend>
                    <div class="gui-mau">${this.looks.map(([id, label]) => `<button type="button" data-look="${id}"><i></i>${label}</button>`).join('')}</div>
                </fieldset>
                <details class="gui-them" id="gui-them"><summary><b>Giờ bóc, thử thách</b><small id="gui-tom"></small></summary><div>
                <fieldset id="gui-luc"><legend>Bao giờ bóc được</legend>
                    <div class="gui-chips"><button type="button" data-when="">Bóc được ngay</button><button type="button" data-when="giaothua">Đúng giao thừa</button><button type="button" data-when="chon">Chọn giờ</button></div>
                    <label id="gui-gio-khung" hidden>Ngày giờ mở bao<input class="input-field" type="datetime-local" id="gui-gio" min="2026-12-01T00:00" max="2029-12-31T23:59"></label>
                </fieldset>
                <fieldset id="gui-ai"><legend>Muốn bóc thì phải</legend>
                    <div class="gui-chips">
                        <button type="button" data-gate="">Bóc liền</button><button type="button" data-gate="choc">Chọc dê 7 cái</button><button type="button" data-gate="chuc">Chúc một câu trước</button><button type="button" data-gate="do">Giải câu đố</button>
                    </div>
                    <div class="gui-do" id="gui-do" hidden>
                        <label>Câu đố<input class="input-field" id="gui-h" maxlength="80" placeholder="Nhà mình ai gói bánh chưng đẹp nhất?"></label>
                        <label>Đáp án<input class="input-field" id="gui-d" maxlength="30" placeholder="Bà Nội"></label>
                    </div>
                </fieldset>
                </div></details>
                <p class="gui-loi" id="gui-loi" role="alert"></p>
                <div class="gui-chot"><button type="submit" class="btn btn-red btn-lg btn-block" id="gui-gui">Gửi bao đi</button></div>
                <button type="button" class="text-button" id="gui-thu">Xem thử người nhận thấy gì</button>
                <div class="gui-link" id="gui-link" hidden>
                    <p class="gui-xong" id="gui-xong" hidden></p>
                    <label>Link của bạn, dán vào Zalo hay Messenger<input class="input-field" id="gui-url" readonly></label>
                    <button type="button" class="btn btn-gold btn-block" id="gui-chia" hidden>Gửi qua Zalo, Messenger</button>
                    <button type="button" class="btn btn-gold btn-block" id="gui-chep">Sao chép link</button>
                    <button type="button" class="btn btn-block" id="gui-qr">Mã QR để người bên cạnh quét</button>
                    <div class="gui-qr" id="gui-qr-hinh" hidden></div>
                </div>
                <p class="gui-nho">Trang không chuyển tiền, bạn tự trao lộc.</p>
                <details class="gui-cu" id="gui-cu" hidden><summary></summary><ul></ul></details>
            </form>`;
        const form = this.el('gui-form');
        this.el('gui-back').onclick = () => App.showScreen('screen-home');
        form.onclick = event => {
            const button = event.target.closest('button');
            if (!button) return;
            if (button.dataset.tab) this.setTab(button.dataset.tab);
            if (button.dataset.chip) { this.el('gui-loc').value = button.dataset.chip; this.changed(); }
            if ('look' in button.dataset) { this.look = button.dataset.look; this.changed(); }
            if ('when' in button.dataset) { this.when = button.dataset.when; this.changed(); }
            if ('gate' in button.dataset) { this.gate = button.dataset.gate; this.changed(); this.marks(); }
        };
        form.oninput = () => this.changed();
        form.onsubmit = event => { event.preventDefault(); this.send(); };
        this.el('gui-idea').onclick = () => { this.idea++; this.suggest(); this.changed(); };
        this.el('gui-thu').onclick = () => { const data = this.read(); if (data) this.show(data, true); };
        this.el('gui-qr').onclick = () => this.qr(this.el('gui-url').value);
        this.el('gui-chep').onclick = () => this.copy(this.el('gui-url').value, 'Đã chép link. Dán vô Zalo là xong!');
        // Máy có bảng chia sẻ thì nút gửi là nút chính, chép link lùi xuống nút thường.
        if (navigator.share) {
            this.el('gui-chia').hidden = false;
            this.el('gui-chia').onclick = () => this.share(this.shareText, this.el('gui-url').value);
            this.el('gui-chep').classList.remove('btn-gold');
        }
        this.built = true;
    },
    suggest() { const list = this.wishes[this.tab]; this.el('gui-m').value = list[this.idea % list.length]; },
    marks() {
        for (const b of this.el('gui-form').querySelectorAll('[data-tab]')) { const on = b.dataset.tab === this.tab; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); }
        for (const b of this.el('gui-form').querySelectorAll('[data-gate]')) b.setAttribute('aria-pressed', String(b.dataset.gate === this.gate));
        for (const b of this.el('gui-form').querySelectorAll('[data-chip]')) b.setAttribute('aria-pressed', String(b.dataset.chip === this.el('gui-loc').value));
        for (const b of this.el('gui-form').querySelectorAll('[data-look]')) b.setAttribute('aria-pressed', String(b.dataset.look === this.look));
        for (const b of this.el('gui-form').querySelectorAll('[data-when]')) b.setAttribute('aria-pressed', String(b.dataset.when === this.when));
        // Đòi lì xì có hai ô tên cạnh nhau, đọc lại thành câu để khỏi điền ngược
        const xin = this.el('gui-g').value.trim(), cho = this.el('gui-n').value.trim();
        this.el('gui-doc').hidden = this.tab !== 'xin' || !(xin || cho);
        this.el('gui-doc').textContent = 'Đơn sẽ đọc là: ' + (xin || 'bạn') + ' xin lộc ' + (cho || 'người nhận');
        this.el('gui-do').hidden = this.gate !== 'do';
        const chon = css => this.el('gui-form').querySelector(css)?.textContent.trim();
        this.el('gui-tom').textContent = [chon('[data-when][aria-pressed=true]'), chon('[data-gate][aria-pressed=true]')].join(', ');
        this.el('gui-gio-khung').hidden = this.when !== 'chon';
    },
    setTab(tab) {
        const fresh = tab !== this.tab || !this.el('gui-m').value;
        this.tab = tab;
        const xin = tab === 'xin';
        this.el('gui-cho-nhan').textContent = xin ? 'Đòi ai' : 'Gửi cho';
        this.el('gui-n').placeholder = xin ? 'Anh Hai' : 'Bé Na';
        this.el('gui-g').placeholder = xin ? 'Út Mén' : 'Chú Ba';
        this.el('gui-loc-nhan').textContent = xin ? 'Muốn xin' : 'Lộc trong bao';
        for (const id of ['gui-ai', 'gui-mau', 'gui-luc', 'gui-them']) this.el(id).hidden = xin;
        this.el('gui-gui').textContent = xin ? 'Gửi đơn xin lộc' : 'Gửi bao đi';
        this.el('gui-tieu').textContent = xin ? 'Đòi lì xì' : 'Gửi lộc qua link';
        this.el('gui-phu').textContent = xin ? 'Viết lá đơn thật dễ thương, gửi cho người hay cho.' : 'Khỏi đăng nhập, gửi Zalo là xong.';
        if (fresh) this.suggest();
        this.changed();
    },
    // Sửa gì thì link cũ hết đúng.
    changed() { this.el('gui-link').hidden = true; this.el('gui-qr-hinh').hidden = true; this.el('gui-loi').textContent = ''; this.marks(); },
    read() {
        const fail = (message, field) => { this.el('gui-loi').textContent = message; const o = this.el(field), gap = o.closest('details'); if (gap) gap.open = true; o.focus(); return null; };
        const value = id => this.el(id).value.trim();
        if (!this.clean(value('gui-g'), 24)) return fail('Ghi tên bạn đã, không thì người ta không biết lộc của ai.', 'gui-g');
        const what = value('gui-loc'), amount = SoLoc.parseMoney(what);
        if (!amount && /^[\d\s.,]+[a-zđ₫]*$/i.test(what)) return fail('Số tiền này dê đọc không ra. Thử 50k, 200.000 hoặc 1tr.', 'gui-loc');
        const gate = this.tab === 'bao' ? this.gate : '';
        if (gate === 'do' && !(value('gui-h') && this.plain(value('gui-d')))) return fail('Câu đố cần cả câu hỏi lẫn đáp án.', value('gui-h') ? 'gui-d' : 'gui-h');
        let unlock = 0;
        if (this.tab === 'bao' && this.when === 'giaothua') unlock = Date.UTC(2027, 1, 5, 17) / 60000;
        if (this.tab === 'bao' && this.when === 'chon') {
            unlock = Math.floor(new Date(value('gui-gio')).getTime() / 60000);
            if (!(unlock * 60000 > Date.now() && unlock < this.TO)) return fail('Chọn một ngày giờ còn ở phía trước nha.', 'gui-gio');
        }
        return this.tidy({
            t: this.tab, g: value('gui-g'), n: value('gui-n'), m: value('gui-m'),
            s: amount || 0, q: amount ? '' : what, c: gate, h: value('gui-h'), d: value('gui-d'), k: this.look, o: unlock, i: this.newId()
        });
    },
    async send() {
        const data = this.read();
        if (!data) return;
        // Chỉ nhớ tên khi gửi thật: xem thử trên máy dùng chung khỏi điền nhầm người cho lần sau.
        try { preferences.setItem('lixi-gui-ten', data.g); } catch { }
        const url = this.link(data);
        this.ready(data, url, data.t === 'xin' ? 'Đơn viết xong rồi, gửi đi thôi!' : 'Bao gói xong rồi, gửi đi thôi!');
        this.remember(data);
        Sound.play('flip');
        // Đưa tới chỗ link trước khi mở bảng chia sẻ: đóng bảng lại vẫn thấy link ngay đó.
        this.el('gui-link').scrollIntoView({ block: 'center' });
        Vfx.burst(this.el('gui-xong'), 'nhu', { n: 14, power: 320 });
        await this.share(this.shareText, url);
    },
    ready(data, url, title) {
        const who = (data.n ? data.n + ' ơi, ' : '') + data.g;
        this.shareText = who + (data.t === 'xin' ? ' gửi lời xin lộc đầu năm 🧧' : ' gửi bạn một bao lì xì 🧧');
        this.el('gui-url').value = url;
        this.el('gui-xong').textContent = title;
        this.el('gui-xong').hidden = !title;
        this.el('gui-link').hidden = false;
    },
    // true nếu bảng chia sẻ của máy đã lo xong (kể cả khi người dùng đóng lại).
    async share(text, url) {
        if (!navigator.share) return false;
        try { await navigator.share({ text, url }); return true; }
        catch (error) { return error.name === 'AbortError'; }
    },
    // ---------- Bao đã gửi, chỉ lưu trên máy này ----------
    sent() {
        try {
            const list = JSON.parse(preferences.getItem('lixi-gui-da-gui'));
            return (Array.isArray(list) ? list : []).map(code => this.decode(code)).filter(Boolean);
        } catch { return []; }
    },
    remember(data) {
        const list = [data, ...this.sent().filter(old => old.i !== data.i)].slice(0, 20);
        try { preferences.setItem('lixi-gui-da-gui', JSON.stringify(list.map(item => this.encode(item)))); } catch { }
        this.history();
    },
    history() {
        const box = this.el('gui-cu'), list = this.sent();
        box.hidden = !list.length;
        box.querySelector('summary').textContent = 'Bao đã gửi từ máy này (' + list.length + ')';
        box.querySelector('ul').replaceChildren(...list.map(data => {
            const item = document.createElement('li'), text = document.createElement('span');
            text.textContent = (data.t === 'xin' ? 'Xin ' : 'Gửi ') + (data.n || 'chưa đề tên') + (data.s || data.q ? ' · ' + this.money(data) : '') + (data.o ? ' · mở lúc ' + this.whenText(data.o) : '');
            item.append(text,
                this.button('Chép link', 'text-button', () => { this.ready(data, this.link(data), ''); this.copy(this.link(data), 'Đã chép link.'); }),
                this.button('Xem', 'text-button', () => this.show(data, true)));
            return item;
        }));
    },
    // Cùng thư viện vẽ QR với phòng lì xì, chỉ tải khi cần.
    async qr(url, box = this.el('gui-qr-hinh')) {
        box.hidden = false; box.textContent = 'Đang vẽ mã…';
        if (typeof QRCode === 'undefined') {
            await new Promise(done => {
                const script = document.createElement('script');
                script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
                script.crossOrigin = 'anonymous';
                script.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU';
                script.onload = done;
                script.onerror = () => { script.remove(); done(); };
                document.head.append(script);
            });
        }
        // Trên màn soạn, link đổi trong lúc tải thư viện thì thôi vẽ.
        if (box.id === 'gui-qr-hinh' && url !== this.el('gui-url').value) return;
        box.textContent = '';
        try { new QRCode(box, { text: url, width: 260, height: 260, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L }); }
        catch { box.textContent = 'Chưa vẽ được mã QR. Sao chép link gửi vậy nha.'; }
        box.scrollIntoView({ block: 'nearest' });
    },
    async copy(text, done) {
        try { await navigator.clipboard.writeText(text); App.showToast(done, 'success'); }
        catch {
            const field = this.el('gui-url');
            if (field && field.value === text) field.select();
            App.showToast('Máy không cho chép tự động. Nhấn giữ vào ô để chép nha.', 'error');
        }
    },

    open(tab, fill) {
        if (!this.built) this.buildForm();
        App.showScreen('screen-gui');
        this.history();
        for (const button of document.querySelectorAll('.site-header nav [data-gui]')) button.setAttribute('aria-current', 'page');
        if (fill) {
            this.el('gui-n').value = fill.n;
            this.el('gui-g').value = fill.g;
            this.el('gui-loc').value = fill.loc;
            this.gate = '';
        }
        if (!this.el('gui-g').value) { try { this.el('gui-g').value = preferences.getItem('lixi-gui-ten') || ''; } catch { } }
        this.setTab(tab === 'xin' ? 'xin' : 'bao');
    },

    // ---------- Người nhận ----------
    show(data, preview) {
        this.data = data; this.preview = Boolean(preview); this.opened = false; this.pokes = 0; this.wrong = 0; this.reply = '';
        const root = this.el('screen-nhan'), run = this.run = (this.run || 0) + 1;
        clearInterval(this.clock);
        // Người gửi xem thử thì khỏi chờ giờ.
        this.locked = !preview && data.o * 60000 > this.now();
        const xin = data.t === 'xin';
        root.innerHTML = `
            <button class="back-btn" type="button" id="nhan-back"></button>
            <h1 class="nhan-tieu" tabindex="-1"></h1>
            <p class="nhan-ai"></p>
            ${xin ? '<img class="nhan-de" src="art/3d/dau-thuong.webp?v=gam1" width="380" height="338" alt="">'
                : `<div class="nhan-canh"><button type="button" class="nhan-bao" data-mau="${data.k}" id="nhan-bao" aria-label="Bóc bao lì xì">${Bao.html('<div class="thiep"><div class="nhan-thiep"><small></small><b></b><span></span></div></div>')}</button></div>`}
            <div class="nhan-duoi" id="nhan-duoi" aria-live="polite"></div>
            <div class="quay-cho"></div>`;
        root.querySelector('h1').textContent = xin ? (data.n ? data.n + ' ơi, có đơn xin lộc!' : 'Có đơn xin lộc!') : (data.n ? data.n + ' ơi, có lộc nè!' : 'Có lộc nè!');
        root.querySelector('.nhan-ai').textContent = xin ? data.g + ' gửi lời xin lộc đầu năm' : data.g + ' gửi bạn một bao';
        const back = this.el('nhan-back');
        back.textContent = this.preview ? 'Quay lại sửa' : 'Trang chủ';
        back.onclick = () => this.preview ? App.showScreen('screen-gui') : App.showScreen('screen-home');
        App.showScreen('screen-nhan');
        if (xin) return this.plea();
        root.querySelector('.nhan-thiep small').textContent = data.s ? 'Lộc hứa trao' : 'Lộc trong bao';
        const amount = root.querySelector('.nhan-thiep b');
        amount.textContent = this.money(data);
        amount.classList.toggle('dai', this.money(data).length > 9);
        root.querySelector('.nhan-thiep span').textContent = 'từ ' + data.g;
        this.el('nhan-bao').onclick = () => { if (run === this.run) this.tap(); };
        // Xem thử bao của mình thì khỏi quay.
        if (!preview) Quay.offer(root.querySelector('.quay-cho'));
        if (this.locked) return this.wait();
        this.gateUp();
    },
    // Chưa tới giờ: đếm ngược, tới giờ thì tự mở khoá.
    wait() {
        const run = this.run, due = this.data.o * 60000;
        const line = this.say(''), note = document.createElement('p');
        note.className = 'nhan-nho';
        note.textContent = 'Người gửi hẹn mở lúc ' + this.whenText(this.data.o) + '. Để dành link này, tới giờ quay lại bóc.';
        this.el('nhan-duoi').append(note);
        const tick = () => {
            if (run !== this.run) return clearInterval(this.clock);
            const left = due - this.now();
            if (left > 0) {
                line.textContent = 'Bao còn niêm phong: ' + this.left(left) + ' nữa';
                if (left <= 10000) { Sound.play('dem', { pitch: 1 + (10000 - left) / 30000 }); Vfx.ring(this.el('nhan-bao'), { size: 320, life: .7, mo: .5 }); }
                return;
            }
            clearInterval(this.clock); this.locked = false;
            Sound.play('drum'); Vfx.burst(this.el('nhan-bao'), 'sao', { n: 24, power: 420 }); Vfx.glow(this.el('nhan-bao'), { size: 420 });
            this.gateUp();
        };
        tick();
        this.clock = setInterval(tick, 1000);
        // Đồng hồ máy có thể lệch, so lại với giờ máy chủ.
        if (typeof GiaoThua !== 'undefined') GiaoThua.sync();
    },
    say(text, extra) {
        const line = document.createElement('p');
        line.className = 'nhan-moi';
        line.textContent = text;
        this.el('nhan-duoi').replaceChildren(line, ...(extra || []));
        return line;
    },
    node(html) { const box = document.createElement('div'); box.innerHTML = html; return box.firstElementChild; },
    gateUp() {
        const { c, h } = this.data;
        if (!c) return void this.say('Chạm vào bao để bóc');
        if (c === 'choc') return void this.say('Niêm phong cứng đầu: chọc bao 7 cái mới chịu mở');
        const form = this.node(`<form class="khung nhan-ai-mo" novalidate><label><span></span><input class="input-field" maxlength="120" autocomplete="off"></label><p class="gui-loi" role="alert"></p><button type="submit" class="btn btn-red btn-block">Mở bao</button></form>`);
        const field = form.querySelector('input'), error = form.querySelector('.gui-loi');
        form.querySelector('span').textContent = c === 'do' ? h : 'Chúc ' + this.data.g + ' một câu trước đã';
        field.placeholder = c === 'do' ? 'Đáp án của bạn' : 'Năm mới phát tài phát lộc!';
        form.onsubmit = event => {
            event.preventDefault();
            if (c === 'chuc') {
                const wish = this.clean(field.value, 120);
                if (wish.length < 8) { error.textContent = 'Chúc dài thêm chút nữa, lộc mới chịu ra.'; return; }
                this.reply = wish;
            } else if (this.plain(field.value) !== this.plain(this.data.d) && ++this.wrong < 3) {
                error.textContent = this.wrong === 1 ? 'Sai rồi, nghĩ lại coi.' : 'Vẫn chưa. Sai lần nữa dê thương tình mở cho.';
                Sound.play('error');
                return;
            }
            this.unseal();
        };
        this.el('nhan-duoi').replaceChildren(form);
    },
    tap() {
        if (this.opened) return;
        if (this.locked) {
            const bao = this.el('nhan-bao');
            bao.classList.remove('rung'); void bao.offsetWidth; bao.classList.add('rung');
            Sound.play('cac', { vol: 1.2 }); Sound.play('dap', { vol: .4, pitch: 1.5 }); Motion.buzz(20);
            return;
        }
        const { c } = this.data;
        if (c === 'do' || c === 'chuc') { this.el('nhan-duoi').querySelector('input')?.focus(); return; }
        const bao = this.el('nhan-bao');
        bao.classList.remove('rung'); void bao.offsetWidth; bao.classList.add('rung');
        if (c === 'choc' && ++this.pokes < 7) {
            // Chọc càng nhiều tiếng càng cao, nhũ vàng văng càng dày
            const seal = bao.querySelector('.bao-seal') || bao; Sound.play('dap', { vol: .6, pitch: 1 + this.pokes * .09 }); Sound.note(1 + this.pokes); Motion.buzz(12 + this.pokes * 5);
            Vfx.burst(seal, 'nhu', { n: 4 + this.pokes * 4, power: 180 + this.pokes * 40 }); Vfx.ring(seal, { size: 90 + this.pokes * 22, life: .35 });
            this.say(['Ui da!', 'Nhẹ tay thôi!', 'Gần được rồi…', 'Thêm xíu nữa', 'Niêm phong lung lay rồi', 'Một cái nữa thôi!'][this.pokes - 1] + ' · ' + this.pokes + '/7');
            return;
        }
        this.unseal();
    },
    async unseal() {
        if (this.opened) return;
        this.opened = true;
        // Không quay thì dẹp nút đi, nhường chỗ cho lá thư.
        if (!Quay.cam) Quay.clear(this.el('screen-nhan').querySelector('.quay-cho'));
        Quay.start();
        const run = this.run, root = this.el('screen-nhan'), scene = root.querySelector('.nhan-canh');
        const alive = () => run === this.run && root.classList.contains('active');
        this.el('nhan-duoi').replaceChildren();
        this.el('nhan-bao').disabled = true;
        // Thiệp ló ra còn che số, hé từng chữ cho hồi hộp.
        const amount = root.querySelector('.nhan-thiep b'), shown = this.money(this.data);
        if (!Motion.reduced) amount.textContent = Khoe.che(shown);
        if (!await this.xe(scene, alive)) return;
        await Khoe.mo(amount, shown, alive);
        if (!alive()) return;
        const rect = scene.getBoundingClientRect(), money = this.data.s;
        Vfx.celebrate(money >= 500000 ? 4 : money >= 100000 ? 3 : 2, { x: rect.left + rect.width / 2, y: rect.top + rect.height * .4 });
        Vfx.pop(amount, 1.25, 520);
        Quay.reveal(shown, 'Bao từ ' + this.data.g);
        this.after();
    },
    // Xé niêm, lật nắp, rút thiệp. Trả về false nếu giữa chừng người ta đã rời màn.
    async xe(scene, alive) {
        const seal = scene.querySelector('.bao-seal') || scene;
        Sound.play('tear'); Sound.play('cac', { vol: 1.3 }); Motion.buzz([30, 40, 60]); Vfx.burst(seal, 'manh', { n: 14, colour: '#e9b23c' }); Vfx.burst(seal, 'nhu', { n: 14, power: 380 }); Vfx.ring(seal, { size: 190, life: .4 });
        scene.classList.add('mo-nap');
        await Motion.wait(420);
        if (!alive()) return false;
        scene.querySelector('.bao-flap').classList.add('is-back');
        scene.classList.add('rut');
        Sound.play('paper'); Sound.play('len', { vol: .5 }); Vfx.glow(scene, { size: 460, life: 1 });
        scene.scrollIntoView({ block: 'nearest' });
        await Motion.wait(650);
        return alive();
    },
    button(label, style, action) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = style; button.textContent = label; button.onclick = action;
        return button;
    },
    note() {
        const p = document.createElement('p');
        p.className = 'nhan-nho';
        p.textContent = 'Lời nhắn do người gửi viết. Trang không chuyển tiền và không bao giờ hỏi mật khẩu hay mã OTP.';
        return p;
    },
    letter() {
        const box = this.node('<div class="khung nhan-thu"><p></p><span></span></div>');
        box.querySelector('p').textContent = this.data.m || 'Năm mới an khang thịnh vượng!';
        box.querySelector('span').textContent = this.data.g;
        return box;
    },
    after() {
        const data = this.data, parts = [this.letter()];
        if (this.preview) parts.push(this.button('Ổn rồi, quay lại gửi', 'btn btn-gold btn-lg btn-block', () => App.showScreen('screen-gui')));
        else {
            const thanks = 'Nhận được bao của ' + data.g + ' rồi nha, cảm ơn nhiều! 🧧' + (this.reply ? ' Chúc lại: ' + this.reply : '');
            const pair = this.node('<div class="gui-hai"></div>');
            const keep = this.button('Lưu thiệp', 'btn', () => Khoe.luu({ dau: 'Lộc đầu năm', tren: (data.n || 'Mình') + ' nhận lộc', to: this.money(data), duoi: 'từ ' + data.g, loi: data.m }, keep));
            pair.append(keep, this.button('Báo cảm ơn', 'btn', async () => { if (!await this.share(thanks)) this.copy(thanks, 'Đã chép lời cảm ơn, dán gửi lại nha.'); }));
            parts.push(this.button('Gửi lại một bao', 'btn btn-gold btn-lg btn-block', () => this.open('bao', { n: data.g, g: data.n, loc: '' })), pair);
            const logged = this.logged(data.i);
            const log = this.button(logged ? 'Đã ghi vô Sổ lộc' : 'Ghi vô Sổ lộc', 'btn btn-block', () => this.record(log));
            log.disabled = logged;
            parts.push(log);
        }
        parts.push(this.note());
        this.el('nhan-duoi').replaceChildren(...parts);
        requestAnimationFrame(() => parts[0].scrollIntoView({ block: 'nearest', behavior: Vfx.quiet() ? 'auto' : 'smooth' }));
    },
    plea() {
        const data = this.data, ask = document.createElement('p');
        ask.className = 'nhan-xin';
        ask.textContent = 'Xin: ' + (data.s || data.q ? this.money(data) : 'tuỳ lòng hảo tâm');
        const parts = [ask, this.letter()];
        if (this.preview) parts.push(this.button('Ổn rồi, quay lại gửi', 'btn btn-gold btn-lg btn-block', () => App.showScreen('screen-gui')));
        else {
            const excuse = document.createElement('p');
            excuse.className = 'nhan-moi'; excuse.hidden = true;
            let turn = Math.floor(Math.random() * this.excuses.length);
            const dodge = this.button('Né khéo', 'btn btn-block', async () => {
                const line = this.excuses[turn++ % this.excuses.length];
                excuse.textContent = line; excuse.hidden = false; dodge.textContent = 'Né câu khác';
                Sound.play('flip');
                if (!await this.share(line)) this.copy(line, 'Đã chép câu né, dán gửi lại nha.');
            });
            parts.push(
                this.button('Thôi cho nè', 'btn btn-gold btn-lg btn-block', () => this.open('bao', { n: data.g, g: data.n, loc: data.s ? data.s.toLocaleString('vi-VN') + 'đ' : data.q })),
                dodge, excuse
            );
        }
        const warn = document.createElement('p');
        warn.className = 'nhan-canh-bao';
        warn.textContent = 'Đừng chuyển tiền chỉ vì một đường link. Gọi hỏi lại đúng người đó trước đã.';
        parts.splice(1, 0, warn);
        parts.push(this.note());
        this.el('nhan-duoi').replaceChildren(...parts);
    },
    seen() { try { const list = JSON.parse(preferences.getItem('lixi-gui-da-ghi')); return Array.isArray(list) ? list : []; } catch { return []; } },
    logged(id) { return Boolean(id) && this.seen().includes(id); },
    record(button) {
        const data = this.data, book = SoLoc.saved();
        if (book.minh.length >= 200) return App.showToast('Sổ đầy 200 dòng rồi.', 'error');
        book.minh.push({ name: data.g, value: data.s, gift: data.s ? '' : this.money(data) });
        SoLoc.save(book);
        try { preferences.setItem('lixi-gui-da-ghi', JSON.stringify([...this.seen(), data.i].slice(-200))); } catch { }
        button.textContent = 'Đã ghi vô Sổ lộc';
        button.disabled = true;
    },

    // Mở trang bằng link có #bao=...
    fromAddress() {
        if (!location.hash.startsWith('#bao=')) return;
        const data = this.decode(location.hash.slice(5));
        if (!data) { this.forget(); App.showToast('Link lì xì bị cụt mất rồi. Nhờ người gửi chép lại nguyên link nha.', 'error'); return; }
        document.querySelector('dialog[open]')?.close();
        this.show(data);
    },
    forget() { if (location.hash.startsWith('#bao=')) history.replaceState(null, '', location.pathname + location.search); },
    init() {
        document.addEventListener('click', event => { const button = event.target.closest('[data-gui]'); if (button) this.open(button.dataset.gui); });
        const root = this.el('screen-nhan');
        // Rời màn nhận thì gỡ link khỏi thanh địa chỉ, tải lại trang không bật bao lên nữa.
        new MutationObserver(() => { if (!root.classList.contains('active') && root.firstChild) { this.run++; clearInterval(this.clock); root.replaceChildren(); this.forget(); Petals.clear(); } })
            .observe(root, { attributes: true, attributeFilter: ['class'] });
        addEventListener('hashchange', () => this.fromAddress());
        this.fromAddress();
    }
};

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => Gui.init());
if (typeof module !== 'undefined') module.exports = Gui;
