// Sổ lộc Tết: cộng lộc của từng người rồi vẽ thành một tấm ảnh để khoe.
// Chỉ đọc tên và kết quả trúng. Không bao giờ đụng tới thông tin ngân hàng.
const SoLoc = {
    KEY: 'lixi-so-loc',
    LIMIT: 1e9,
    book: 'nha',
    back: 'screen-home',
    rooms: [],      // phòng mình tạo, đã đọc được: { code, name, wins: [{ who, name, value, gift }] }
    joined: [],     // phòng mình chơi, cùng dạng
    skipped: new Set(),
    failed: 0,
    owner: null,    // uid của dữ liệu phòng đang giữ
    state: 'idle',  // idle | loading | ready | error

    // ---------- Tính sổ (không đụng tới trang, bài thử chạy được bằng node) ----------
    key(name) { return String(name || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi'); },
    // "50k", "50.000", "1tr", "1tr5", "200 nghìn" đều hiểu. Trả về null nếu không đọc được.
    parseMoney(text) {
        const s = String(text || '').normalize('NFC').toLocaleLowerCase('vi').replace(/\s|₫|vnđ|vnd|đồng|đ/g, '');
        // "1tr5" là một triệu rưỡi, "1tr250" là 1.250.000.
        const gop = s.match(/^(\d+)(?:tr|triệu|củ)(\d|\d{3})$/), m = s.match(/^(\d+(?:[.,]\d+)*)(k|nghìn|ngàn|tr|triệu|củ)?$/);
        if (!gop && !m) return null;
        let value;
        if (gop) value = gop[1] * 1e6 + gop[2] * (gop[2].length === 1 ? 1e5 : 1e3);
        else {
            const unit = !m[2] ? 1 : ['k', 'nghìn', 'ngàn'].includes(m[2]) ? 1e3 : 1e6;
            // "1.000k" là một triệu, không phải 1.000 đồng; "1,250tr" vẫn là một triệu hai trăm năm mươi nghìn.
            const nhom = unit === 1 || (unit === 1e3 ? /^\d{1,3}(?:[.,]\d{3})+$/ : /^\d{1,3}(?:\.\d{3})+$/).test(m[1]);
            value = Math.round(Number(nhom ? m[1].replace(/[.,]/g, '') : m[1].replace(',', '.')) * unit);
        }
        return Number.isFinite(value) && value > 0 && value <= this.LIMIT ? value : null;
    },
    // Lượt "thêm lượt" không phải là lộc.
    win(entry, who, name) {
        const prize = String(entry.prizeName || '');
        const value = Number(entry.value) || 0;
        if (entry.extraTurnGranted || value < 0 || Number(entry.prizeValue) < 0 || /thêm\s*\d*\s*lượt/i.test(prize)) return null;
        return { who, name, value, gift: value > 0 ? '' : prize };
    },
    roomWins(history) {
        return history.map(h => this.win(h, h.uid ? 'u:' + h.uid : 'n:' + this.key(h.playerName), h.playerName)).filter(Boolean);
    },
    // Cộng dồn theo người. Dòng ghi tay gộp vào người cùng tên nếu chỉ có đúng một người tên đó.
    tally(wins, manual) {
        const rows = new Map();
        const add = (who, name, value, gift) => {
            const row = rows.get(who) || { name, total: 0, count: 0, gifts: [] };
            row.total += value;
            row.count++;
            if (gift) row.gifts.push(gift);
            rows.set(who, row);
        };
        for (const w of wins) add(w.who, w.name, w.value, w.gift);
        for (const m of manual) {
            const same = [...rows].filter(([, row]) => this.key(row.name) === this.key(m.name));
            add(same.length === 1 ? same[0][0] : 'n:' + this.key(m.name), m.name, m.value, m.gift);
        }
        return [...rows.values()].sort((a, b) => b.total - a.total || b.count - a.count || a.name.localeCompare(b.name, 'vi'));
    },

    // ---------- Sổ ghi tay, chỉ nằm trên máy này ----------
    saved() {
        try {
            const data = JSON.parse(preferences.getItem(this.KEY)) || {};
            const list = v => (Array.isArray(v) ? v : []).filter(m => m && typeof m.name === 'string' && Number.isFinite(m.value));
            return { title: String(data.title || ''), nha: list(data.nha), minh: list(data.minh), giau: data.giau === true };
            // Đọc sổ không được thì coi như đang giấu, đừng để tiền lộ ra ảnh ngoài ý muốn.
        } catch { return { title: '', nha: [], minh: [], giau: true }; }
    },
    save(data) { try { preferences.setItem(this.KEY, JSON.stringify(data)); } catch { } },

    // ---------- Lấy phòng ----------
    async load(force) {
        if (this.state === 'loading') return;
        this.state = 'loading'; this.render();
        try {
            await RoomService.connect();
            const uid = App.currentUser?.uid;
            if (!uid) { this.state = 'idle'; this.forget(); this.render(); return; }
            if (force || uid !== this.owner) {
                const history = await Storage.getUserHistory(uid);
                const created = Storage.ensureArray(history.created).filter(r => /^\d{6,7}$/.test(r?.code));
                const found = await Promise.all(created.map(async item => {
                    const room = await Storage.getRoom(item.code);
                    return room && room.ownerId === uid
                        ? { code: item.code, name: String(room.name || item.name), wins: this.roomWins(Storage.ensureArray(room.history)) }
                        : null;
                }));
                if (App.currentUser?.uid !== uid) { this.state = 'idle'; return this.load(); }
                this.rooms = found.filter(room => room && room.wins.length);
                this.failed = found.filter(room => !room).length;
                this.joined = Storage.ensureArray(history.joined).map(item => ({
                    code: item.code, name: String(item.name || 'Phòng lì xì'),
                    wins: Storage.ensureArray(item.wins).map(w => this.win(w, 'r:' + item.code, String(item.name || 'Phòng lì xì'))).filter(Boolean)
                })).filter(room => room.wins.length);
                this.owner = uid;
            }
            this.state = 'ready';
        } catch {
            this.state = 'error';
        }
        this.render();
    },
    forget() { this.owner = null; this.rooms = []; this.joined = []; this.failed = 0; this.skipped.clear(); },

    // ---------- Màn hình ----------
    el(id) { return document.getElementById(id); },
    open(from, code) {
        this.back = from || 'screen-home';
        this.skipped.clear();
        // Mở từ phòng đang quản lý thì chỉ tính phòng đó, tải lại trang vẫn về phòng.
        this.only = code || null;
        if (code) this.book = 'nha';
        App.showScreen('screen-so-loc', Boolean(code));
    },
    shown() {
        const so = this.saved();
        this.el('so-ten').value = so.title;
        this.el('so-giau').checked = so.giau;
        const signedIn = App.currentUser || preferences.getItem('lixi-auth-active');
        // Đăng xuất rồi thì không giữ lại phòng của tài khoản trước.
        if (!signedIn && this.state !== 'loading') { this.forget(); this.state = 'idle'; }
        this.render();
        // Trở lại màn này thì đọc lại, vì có thể vừa có thêm lượt chơi.
        if (signedIn) this.load(true);
    },
    sources() { return this.book === 'nha' ? this.rooms : this.joined; },
    rows() {
        const wins = this.sources().filter(r => !this.skipped.has(this.book + r.code)).flatMap(r => r.wins);
        return this.tally(wins, this.saved()[this.book]);
    },
    render() {
        const mine = this.book === 'minh';
        for (const tab of document.querySelectorAll('[data-so]')) {
            const on = tab.dataset.so === this.book;
            tab.classList.toggle('active', on);
            tab.setAttribute('aria-pressed', String(on));
        }
        if (this.only && this.state === 'ready') {
            for (const room of this.rooms) if (room.code !== this.only) this.skipped.add('nha' + room.code);
            this.skipped.delete('nha' + this.only);
            this.only = null;
        }
        this.el('so-ai-nhan').textContent = mine ? 'Ai lì xì cho mình' : 'Ai nhận';
        this.el('so-ai').placeholder = mine ? 'Bà Nội' : 'Bé Na';
        this.el('so-giai').textContent = mine ? 'Mình nhận: ai lì xì cho bạn bao nhiêu. Ví dụ “Bà Nội 200k”.' : 'Cả nhà nhận: mỗi người được bao nhiêu từ bạn và cả nhà. Ví dụ “Bé Na 50k”.';
        // Sổ trống thì đưa ô ghi lên đầu, đừng bắt lội qua một tấm ảnh trắng. Đang tải phòng thì chưa vội đổi chỗ.
        const trong = this.state !== 'loading' && !this.rows().length;
        this.el('screen-so-loc').classList.toggle('so-trong', trong);
        this.el('so-tay-ten').textContent = trong ? 'Ghi bao đầu tiên' : 'Ghi thêm bao ngoài đời';
        const status = this.el('so-trang-thai'), button = this.el('so-lay');
        const user = App.currentUser, guest = !user || user.isAnonymous;
        const rooms = this.sources();
        status.textContent = this.state === 'loading' ? 'Dê đang lật sổ…'
            : this.state === 'error' ? 'Chưa lấy được phòng. Kiểm tra mạng rồi thử lại.'
            : this.state === 'ready' && !rooms.length ? (mine ? 'Chưa trúng bao nào trong phòng.' : 'Chưa có phòng nào bạn tạo có người trúng.')
            : this.state === 'ready' ? 'Bỏ chọn phòng chơi nháp để khỏi tính.'
            : 'Lấy kết quả từ các phòng lì xì của bạn.';
        if (this.state === 'ready' && !mine && this.failed) status.textContent += ' ' + this.failed + ' phòng không mở được (có thể đã xoá).';
        button.hidden = this.state === 'loading' || (this.state === 'ready' && !guest);
        button.textContent = this.state === 'ready' ? 'Đăng nhập tài khoản khác' : this.state === 'error' ? 'Thử lại' : 'Lấy từ phòng của tôi';
        const list = this.el('so-phong');
        list.replaceChildren(...rooms.map(room => {
            const label = document.createElement('label'), box = document.createElement('input'), text = document.createElement('span');
            box.type = 'checkbox';
            box.checked = !this.skipped.has(this.book + room.code);
            box.onchange = () => { this.skipped[box.checked ? 'delete' : 'add'](this.book + room.code); this.draw(); };
            text.textContent = room.name + ' · #' + room.code + ' · ' + room.wins.length + ' lượt';
            label.append(box, text);
            return label;
        }));
        this.el('so-tay').replaceChildren(...this.saved()[this.book].map((m, i) => {
            const item = document.createElement('li'), text = document.createElement('span'), remove = document.createElement('button');
            text.textContent = m.name + ' · ' + (m.value ? App.formatMoney(m.value) : m.gift);
            remove.type = 'button'; remove.className = 'text-button'; remove.textContent = 'Xoá';
            remove.setAttribute('aria-label', 'Xoá dòng ' + text.textContent);
            remove.onclick = () => { const data = this.saved(); data[this.book].splice(i, 1); this.save(data); this.render(); };
            item.append(text, remove);
            return item;
        }));
        this.draw();
    },
    add(event) {
        event.preventDefault();
        const name = this.el('so-ai').value.trim().slice(0, 20), what = this.el('so-gi').value.trim().slice(0, 40);
        if (!name || !what) return App.showToast('Điền cả tên lẫn số lộc nha.', 'error');
        const value = this.parseMoney(what);
        if (!value && /^[\d\s.,]+[a-zđ₫]*$/i.test(what)) return App.showToast('Số tiền này dê đọc không ra. Thử 50k, 200.000 hoặc 1tr.', 'error');
        const data = this.saved();
        if (data[this.book].length >= 200) return App.showToast('Sổ đầy 200 dòng rồi.', 'error');
        data[this.book].push({ name, value: value || 0, gift: value ? '' : what });
        this.save(data);
        this.el('so-ai').value = ''; this.el('so-gi').value = '';
        this.el('so-ai').focus();
        this.render();
    },

    // ---------- Tấm ảnh ----------
    art: new Map(),
    picture(name) {
        if (!this.art.has(name)) {
            const image = new Image();
            image.src = 'art/3d/' + name + '.webp';
            this.art.set(name, image.decode().then(() => image, () => null));
        }
        return this.art.get(name);
    },
    async draw() {
        const turn = this.turn = (this.turn || 0) + 1;
        const fonts = document.fonts;
        const sample = 'Sổ lộc Tết ĐỗẶữ 100.000₫';
        const [goat, left, right] = await Promise.all([
            this.picture('dau-cool'), this.picture('canh-mai'), this.picture('canh-dao'),
            fonts?.load('900 80px "Phudu"', sample).catch(() => {}),
            fonts?.load('700 40px "Be Vietnam Pro"', sample).catch(() => {}),
            fonts?.load('400 40px "Be Vietnam Pro"', sample).catch(() => {})
        ]);
        if (turn !== this.turn) return;
        const canvas = this.el('so-anh'), ctx = canvas.getContext('2d');
        if (!ctx) return;
        const rows = this.rows(), mine = this.book === 'minh', hide = this.el('so-giau').checked;
        const total = rows.reduce((sum, r) => sum + r.total, 0), count = rows.reduce((sum, r) => sum + r.count, 0);
        const money = v => App.formatMoney(v);
        const display = '"Phudu", sans-serif', body = '"Be Vietnam Pro", Arial, sans-serif';
        const gold = (top, bottom) => { const g = ctx.createLinearGradient(0, top, 0, bottom); [[0, '#fff3c4'], [.4, '#ffd263'], [.75, '#f5a92a'], [1, '#ffcf6a']].forEach(s => g.addColorStop(...s)); return g; };
        // Chữ dài thì thu nhỏ, vẫn dài nữa thì cắt bớt bằng dấu ba chấm.
        const text = (value, x, y, size, font, color, max, align = 'center', min = 24) => {
            ctx.fillStyle = color; ctx.textAlign = align;
            let shown = String(value);
            for (ctx.font = font.replace('$', size); ctx.measureText(shown).width > max && size > min;) ctx.font = font.replace('$', size -= 2);
            if (ctx.measureText(shown).width > max) {
                const letters = [...shown];
                while (letters.length > 1 && ctx.measureText(letters.join('') + '…').width > max) letters.pop();
                shown = letters.join('').trimEnd() + '…';
            }
            ctx.fillText(shown, x, y);
        };
        ctx.textBaseline = 'middle';
        const ground = ctx.createRadialGradient(540, 520, 60, 540, 620, 1000);
        ground.addColorStop(0, '#e0342a'); ground.addColorStop(.4, '#a80d18'); ground.addColorStop(1, '#3d0307');
        ctx.fillStyle = ground; ctx.fillRect(0, 0, 1080, 1350);
        if (left) ctx.drawImage(left, -170, -60, 500, 500 * left.naturalHeight / left.naturalWidth);
        if (right) ctx.drawImage(right, 750, -60, 500, 500 * right.naturalHeight / right.naturalWidth);
        ctx.shadowColor = '#2a0206b3'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
        text('Sổ lộc Tết', 540, 112, 104, '900 $px ' + display, gold(60, 165), 660);
        const title = this.el('so-ten').value.trim() || (mine ? 'Lộc của tôi' : 'Cả nhà mình');
        text(title + ' · Đinh Mùi 2027', 540, 196, 36, '700 $px ' + body, '#fff0d2', 820);
        const headline = !rows.length ? 'Sổ còn trắng tinh' : hide || !total ? count + ' bao lộc' : money(total);
        text(headline, 540, 310, 130, '900 $px ' + display, gold(245, 375), 940);
        const under = !rows.length ? 'Chờ bao đầu tiên khai sổ'
            : mine ? 'gom được từ ' + rows.length + ' nguồn lộc'
            : rows.length + ' người cùng rinh ' + (hide || !total ? 'lộc về' : count + ' bao lộc');
        text(under, 540, 402, 36, '400 $px ' + body, '#fff0d2', 900);

        ctx.beginPath(); ctx.roundRect(60, 452, 960, 760, 40); ctx.fillStyle = '#fff6e6'; ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.lineWidth = 6; ctx.strokeStyle = gold(452, 1212); ctx.stroke();

        const note = row => row.count + ' bao' + (row.gifts.length ? ' · ' + row.gifts[0] + (row.gifts.length > 1 ? ' +' + (row.gifts.length - 1) : '') : '');
        const sum = row => hide ? '' : row.total ? money(row.total) : 'quà';
        // Một, hai người thì đứng giữa tấm ảnh như bảng vàng, đừng để một dòng lẻ giữa khung trống.
        const few = rows.length <= 2 ? rows : [], one = few.length === 1;
        // Tên dài thì xuống hàng chứ đừng cắt. Một bên xuống hàng thì bên kia cũng chừa chỗ cho ngang nhau.
        const size = one ? 92 : 60, width = one ? 860 : 430;
        ctx.font = '700 ' + size + 'px ' + body;
        const lines = few.map(row => {
            const words = row.name.trim().split(/\s+/);
            if (words.length < 2 || ctx.measureText(row.name).width <= width) return [row.name];
            const half = Math.ceil(words.length / 2);
            return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
        });
        const lower = lines.some(l => l.length > 1) ? size + 6 : 0;
        few.forEach((row, i) => {
            const x = one ? 540 : 300 + 480 * i, r = one ? 115 : 92, y = (one ? 660 : 700) - lower / 2;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = gold(y - r, y + r); ctx.fill();
            text([...row.name.trim()][0].toLocaleUpperCase('vi'), x, y + 6, r * 1.15, '900 $px ' + display, '#6d040b', r * 1.6);
            lines[i].forEach((line, n) => text(line, x, y + r + (one ? 80 : 68) + n * (size + 6), size, '700 $px ' + body, '#3a0d0a', width, 'center', 40));
            const award = mine ? '' : one ? 'Ôm trọn lộc năm nay' : ['Trùm lộc năm nay', 'Suýt thành đại gia'][i];
            const under = y + r + (one ? 150 : 128) + lower;
            if (award) text(award, x, under, one ? 36 : 30, '700 $px ' + body, '#a4560a', width, 'center', 22);
            text(note(row), x, under + (award ? (one ? 48 : 40) : 0), one ? 34 : 28, '400 $px ' + body, '#7b4a3c', width, 'center', 22);
            if (sum(row)) text(sum(row), x, under + (one ? 150 : 118), one ? 120 : 70, '900 $px ' + display, '#c20f19', width, 'center', 34);
        });
        if (few.length === 2) { ctx.fillStyle = '#e3ad4e66'; ctx.fillRect(539, 580, 2, 500); }

        const fits = rows.length > 8 ? 7 : rows.length;
        const top = rows.slice(0, few.length ? 0 : fits);
        const step = Math.min(120, 720 / Math.max(1, top.length + (rows.length > fits ? 1 : 0)));
        const start = 472 + (720 - step * (top.length + (rows.length > fits ? 1 : 0))) / 2;
        top.forEach((row, i) => {
            const y = start + step * i + step / 2;
            if (i) { ctx.fillStyle = '#e3ad4e66'; ctx.fillRect(100, y - step / 2, 880, 2); }
            ctx.beginPath(); ctx.arc(140, y, 34, 0, Math.PI * 2);
            ctx.fillStyle = i < 3 && !mine ? gold(y - 34, y + 34) : '#ffe7c0'; ctx.fill();
            text(i + 1, 140, y + 2, 40, '900 $px ' + display, '#6d040b', 50);
            const envelopes = note(row);
            const award = mine ? '' : ['Trùm lộc năm nay', 'Suýt thành đại gia', 'Lộc đều tay'][i]
                || (i === rows.length - 1 ? 'Năm sau phục thù' : '');
            const line = award && rows.length > 1 ? award + ' · ' + envelopes : envelopes;
            const two = step >= 76;
            const amount = sum(row);
            const width = amount ? 440 : 760;
            text(row.name, 196, two ? y - 18 : y, 42, '700 $px ' + body, '#3a0d0a', width, 'left', 30);
            if (two) text(line, 196, y + 26, 26, '400 $px ' + body, '#7b4a3c', width, 'left', 22);
            if (amount) text(amount, 978, y, 56, '900 $px ' + display, '#c20f19', 320, 'right');
        });
        if (rows.length > fits) text('… và ' + (rows.length - fits) + ' người nữa cũng có lộc', 540, start + step * fits + step / 2, 34, '700 $px ' + body, '#7b4a3c', 840);
        if (!rows.length) {
            if (goat) ctx.drawImage(goat, 340, 590, 400, 400 * goat.naturalHeight / goat.naturalWidth);
            text('Dê đang mài bút chờ ghi', 540, 1060, 44, '700 $px ' + body, '#3a0d0a', 860);
        }
        if (goat && rows.length) ctx.drawImage(goat, 850, 1190, 170, 170 * goat.naturalHeight / goat.naturalWidth);
        ctx.shadowColor = '#2a0206b3';
        text('Lộc ghi vô sổ, cấm đòi lại', 520, 1262, 44, '900 $px ' + display, gold(1235, 1290), 620);
        text('lixi-may-man.web.app', 520, 1310, 28, '400 $px ' + body, '#fff0d2', 620);
        ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
        ctx.lineWidth = 6; ctx.strokeStyle = gold(0, 1350); ctx.beginPath(); ctx.roundRect(24, 24, 1032, 1302, 40); ctx.stroke();
        // Người dùng trình đọc màn hình nghe được nội dung tấm ảnh.
        canvas.setAttribute('aria-label', ['Sổ lộc Tết, ' + title, headline, ...rows.map(r => r.name + (hide ? '' : ' ' + (r.total ? money(r.total) : 'quà')))].join('. '));
        this.el('so-khoe').disabled = !rows.length;
        this.el('so-khoe').textContent = hide ? 'Khoe ảnh đã giấu tiền' : 'Khoe ảnh có số tiền';
    },
    async share() {
        const button = this.el('so-khoe');
        button.disabled = true;
        try {
            await this.draw();
            const blob = await new Promise(resolve => this.el('so-anh').toBlob(resolve, 'image/png'));
            if (!blob) throw new Error('Chưa xuất được ảnh. Thử lại nhé.');
            const name = 'so-loc-tet-2027.png';
            const file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
            if (file && navigator.share && navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file], title: 'Sổ lộc Tết' });
            } else {
                const url = URL.createObjectURL(blob), link = document.createElement('a');
                link.href = url; link.download = name; link.click();
                setTimeout(() => URL.revokeObjectURL(url), 30000);
                App.showToast('Đã tải ảnh sổ lộc về máy.');
            }
        } catch (error) {
            if (error.name !== 'AbortError') App.showToast(error.message || 'Chưa gửi được ảnh.', 'error');
        } finally {
            button.disabled = false;
        }
    },

    init() {
        const screen = this.el('screen-so-loc');
        // Màn này được mở từ nhiều nơi, kể cả sau khi đăng nhập xong.
        let active = false;
        new MutationObserver(() => {
            const now = screen.classList.contains('active');
            if (now && !active) this.shown();
            active = now;
        }).observe(screen, { attributes: true, attributeFilter: ['class'] });
        document.querySelectorAll('[data-mo-so]').forEach(button => button.onclick = () => {
            const from = document.querySelector('.screen.active')?.id;
            this.open(from, from === 'screen-host-dashboard' ? App.currentRoom?.code : null);
        });
        this.el('so-back').onclick = () => {
            if (this.back === 'screen-host-dashboard' && App.currentRoom) App.showDashboard();
            else App.showScreen(this.back === 'screen-history' ? 'screen-history' : 'screen-home');
        };
        document.querySelectorAll('[data-so]').forEach(tab => tab.onclick = () => { this.book = tab.dataset.so; this.render(); });
        this.el('so-lay').onclick = () => {
            const user = App.currentUser;
            if (this.state === 'ready' && (!user || user.isAnonymous)) App.requireAccount('screen-so-loc');
            else if (this.state === 'idle' && !user) this.load().then(() => { if (this.state === 'idle' && screen.classList.contains('active')) App.requireAccount('screen-so-loc'); });
            else this.load(true);
        };
        this.el('so-form').onsubmit = event => this.add(event);
        this.el('so-giau').onchange = () => { this.save({ ...this.saved(), giau: this.el('so-giau').checked }); this.draw(); };
        this.el('so-ten').oninput = () => { const data = this.saved(); data.title = this.el('so-ten').value; this.save(data); this.draw(); };
        this.el('so-khoe').onclick = () => this.share();
    }
};
if (typeof document !== 'undefined') SoLoc.init();
else if (typeof module !== 'undefined') module.exports = SoLoc;
