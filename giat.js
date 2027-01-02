// Bao giật: chủ bao nhập tổng lộc và số phần, gửi một link vào nhóm, ai bấm trước giật trước.
// Số lộc từng phần chia sẵn lúc gói và giấu trong parts/{số}: firestore.rules chỉ cho đọc phần
// của đúng người đã xí chỗ đó. Trang không chuyển tiền và không hỏi số tài khoản.
const Giat = {
    STEP: 1000,
    MAX: 20,
    LIMIT: 1e9,

    // ---------- Chia lộc (không đụng tới trang, bài thử chạy được bằng node) ----------
    // Kiểu "hai lần trung bình": mỗi phần ngẫu nhiên từ 1 tới gần gấp đôi phần chia đều còn lại.
    split(total, count, random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) {
        let units = total / this.STEP;
        const parts = [];
        for (let left = count; left > 1; left--) {
            const max = Math.max(1, Math.min(units - (left - 1), Math.floor(2 * units / left) - 1));
            const take = 1 + Math.floor(random() * max);
            parts.push(take * this.STEP);
            units -= take;
        }
        parts.push(units * this.STEP);
        // Xáo lại để ai giật trước hay sau cũng như nhau.
        for (let i = parts.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [parts[i], parts[j]] = [parts[j], parts[i]];
        }
        return parts;
    },
    // Chia đều thì tổng phải chia hết cho số phần, tính theo nghìn; không thì gợi ý hai con số gần nhất.
    uneven(total, count) {
        const buoc = count * this.STEP;
        if (!(total % buoc)) return '';
        const vnd = n => n.toLocaleString('vi-VN') + 'đ';
        return 'Chia đều ' + count + ' phần thì tổng lộc nên là ' + vnd(total - total % buoc) + ' hoặc ' + vnd(total - total % buoc + buoc) + '.';
    },
    // Nhiều lộc nhất là vua giật, ít nhất là tay thối. Bằng nhau thì ai giật trước được gọi tên.
    rank(claims) {
        if (claims.length < 2) return {};
        const king = claims.reduce((a, b) => b.amount > a.amount ? b : a);
        const unlucky = claims.reduce((a, b) => b.amount < a.amount ? b : a);
        return king.amount === unlucky.amount ? {} : { king: king.uid, unlucky: unlucky.uid };
    },
    check(total, count) {
        if (!Number.isInteger(count) || count < 2 || count > this.MAX) return 'Chia từ 2 tới ' + this.MAX + ' phần thôi nha.';
        if (!total) return 'Tổng lộc dê đọc không ra. Thử 100k, 200.000 hoặc 1tr.';
        if (total % this.STEP) return 'Tổng lộc cần chẵn nghìn, ví dụ 100.000đ.';
        if (total < count * this.STEP) return 'Mỗi phần ít nhất 1.000đ, tăng lộc hoặc bớt phần đi.';
        if (total > this.LIMIT) return 'Lộc to quá, tối đa 1 tỷ đồng.';
        return '';
    },

    // ---------- Máy chủ ----------
    el(id) { return document.getElementById(id); },
    money(value) { return value.toLocaleString('vi-VN') + ' ₫'; },
    link(id) { return location.origin + location.pathname + '#giat=' + id; },
    ref(id) { return window.fairDb.collection('baoGiat').doc(id); },
    async signIn() {
        await RoomService.connect();
        await window.loadFairDb();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.uid;
    },
    async create({ ownerName, message, total, count, openAt, deu }) {
        const ownerId = await this.signIn();
        const bag = window.fairDb.collection('baoGiat').doc();
        const data = { ownerId, ownerName, message, total, count, taken: [], createdAt: firebase.firestore.FieldValue.serverTimestamp() };
        if (openAt) data.openAt = firebase.firestore.Timestamp.fromMillis(openAt);
        const batch = window.fairDb.batch();
        batch.set(bag, data);
        (deu ? Array(count).fill(total / count) : this.split(total, count)).forEach((amount, i) => batch.set(bag.collection('parts').doc(String(i)), { amount }));
        await Fair.online(batch.commit());
        return bag.id;
    },
    // Xí một chỗ rồi mới được mở phần của chỗ đó. arrayUnion để cả nhóm bấm cùng lúc vẫn xếp hàng êm.
    async grab(id, name) {
        const uid = await this.signIn();
        const bag = this.ref(id);
        try { await Fair.online(bag.update({ taken: firebase.firestore.FieldValue.arrayUnion(uid) })); }
        catch (error) {
            if (error.code !== 'permission-denied') throw error;
            // Bấm hai lần hay rớt mạng giữa chừng thì chỗ vẫn là của mình.
            const now = (await Fair.read(bag)).data();
            if (!now?.taken.includes(uid)) throw new Error(now && now.taken.length >= now.count
                ? 'Chậm tay rồi, bao đã bị giật sạch!' : 'Chưa giật được. Bao chưa tới giờ hoặc đã cũ quá 30 ngày.');
        }
        return this.finish(id, name);
    },
    async finish(id, name) {
        const uid = auth.currentUser.uid, bag = this.ref(id), mine = bag.collection('claims').doc(uid);
        const slot = (await Fair.read(bag)).data().taken.indexOf(uid);
        const { amount } = (await Fair.read(bag.collection('parts').doc(String(slot)))).data();
        try {
            await Fair.online(mine.set({ uid, name, slot, amount, paid: false, at: firebase.firestore.FieldValue.serverTimestamp() }));
        } catch (error) {
            if (error.code !== 'permission-denied' || !(await Fair.read(mine)).exists) throw error;
        }
        return amount;
    },
    paid(id, uid, value) { return Fair.online(this.ref(id).collection('claims').doc(uid).update({ paid: value })); },

    // Trên điện thoại, thanh dưới ẩn khi đang gõ. Giữ con trỏ trong ô lúc bấm nút,
    // không thì thanh hiện lại đè đúng chỗ ngón tay và cú bấm mất tiêu.
    steady(form) { form.querySelector('[type=submit]').onmousedown = event => event.preventDefault(); },

    // ---------- Màn gói bao ----------
    when: '',
    chia: '',
    note() {
        this.el('giat-cach').textContent = (this.chia ? 'Ai giật cũng được số bằng nhau. ' : 'Lộc chia ngẫu nhiên, mỗi phần một số. ')
            + { '': 'Giật được ngay.', giaothua: 'Đúng giao thừa mới giật được.', chon: 'Tới giờ bạn chọn mới giật được.' }[this.when];
    },
    buildForm() {
        this.form = this.node(`<form class="khung gui-form" id="giat-form" novalidate>
            <label>Tên bạn<input class="input-field" id="giat-ten" maxlength="24" placeholder="Chú Ba" autocomplete="nickname"></label>
            <div class="giat-doi">
                <label>Tổng lộc<input class="input-field" id="giat-tong" maxlength="20" placeholder="200k" inputmode="text"></label>
                <label>Số phần<input class="input-field" id="giat-phan" type="number" inputmode="numeric" min="2" max="${this.MAX}" value="5"></label>
            </div>
            <div class="gui-chips" role="group" aria-label="Chọn nhanh tổng lộc">${['50.000đ', '100.000đ', '200.000đ', '500.000đ'].map(c => `<button type="button" data-tong="${c}">${c}</button>`).join('')}</div>
            <fieldset><legend>Chia sao</legend>
                <div class="gui-chips"><button type="button" data-chia="" aria-pressed="true">Hên xui</button><button type="button" data-chia="deu">Chia đều</button></div>
            </fieldset>
            <label>Lời nhắn<input class="input-field" id="giat-loi" maxlength="120" value="Lộc đầu năm, ai nhanh tay thì được!"></label>
            <fieldset><legend>Bao giờ giật được</legend>
                <div class="gui-chips"><button type="button" data-when="" aria-pressed="true">Giật được ngay</button><button type="button" data-when="giaothua">Đúng giao thừa</button><button type="button" data-when="chon">Chọn giờ</button></div>
                <label id="giat-gio-khung" hidden>Ngày giờ mở bao<input class="input-field" type="datetime-local" id="giat-gio" min="2026-12-01T00:00" max="2029-12-31T23:59"></label>
            </fieldset>
            <p class="gui-loi" id="giat-bao-loi" role="alert"></p>
            <p class="giat-cach" id="giat-cach">Lộc chia ngẫu nhiên, mỗi phần một số. Giật được ngay.</p>
            <div class="gui-chot"><button type="submit" class="btn btn-red btn-lg btn-block" id="giat-goi">Gói bao</button></div>
            <p class="gui-nho">Trang chỉ chia số, không chuyển tiền và không hỏi số tài khoản. Bạn tự trao lộc rồi đánh dấu “đã trao”.</p>
            <details class="gui-cu" id="giat-cu" hidden><summary></summary><ul></ul></details>
        </form>`);
        this.form.onclick = event => {
            const button = event.target.closest('button');
            if (!button) return;
            if (button.dataset.tong) this.el('giat-tong').value = button.dataset.tong;
            if ('chia' in button.dataset) {
                this.chia = button.dataset.chia;
                for (const b of this.form.querySelectorAll('[data-chia]')) b.setAttribute('aria-pressed', String(b === button));
                this.note();
            }
            if ('when' in button.dataset) {
                this.when = button.dataset.when;
                for (const b of this.form.querySelectorAll('[data-when]')) b.setAttribute('aria-pressed', String(b === button));
                this.el('giat-gio-khung').hidden = this.when !== 'chon';
                this.note();
            }
        };
        this.form.oninput = () => { this.el('giat-bao-loi').textContent = ''; };
        this.form.onsubmit = event => { event.preventDefault(); this.send(); };
        this.steady(this.form);
    },
    read() {
        const fail = (message, field) => { this.el('giat-bao-loi').textContent = message; this.el(field).focus(); return null; };
        const value = id => this.el(id).value.trim();
        const ownerName = Gui.clean(value('giat-ten'), 24);
        if (!ownerName) return fail('Ghi tên bạn đã, cả nhóm còn biết cảm ơn ai.', 'giat-ten');
        const total = SoLoc.parseMoney(value('giat-tong')), count = Number(value('giat-phan'));
        const wrong = this.check(total, count) || (this.chia && this.uneven(total, count));
        if (wrong) return fail(wrong, total && !/phần/.test(wrong) ? 'giat-tong' : 'giat-phan');
        let openAt = 0;
        if (this.when === 'giaothua') openAt = Date.UTC(2027, 1, 5, 17);
        if (this.when === 'chon') openAt = new Date(value('giat-gio')).getTime();
        if (this.when && !(openAt > Gui.now() && openAt < Gui.now() + 60 * 86400000)) {
            return fail(this.when === 'chon' ? 'Chọn một giờ phía trước, trong vòng 60 ngày.' : 'Giao thừa còn xa hơn 60 ngày, chọn giờ khác nha.', this.when === 'chon' ? 'giat-gio' : 'giat-goi');
        }
        this.remember('lixi-gui-ten', ownerName);
        return { ownerName, message: Gui.clean(value('giat-loi'), 120), total, count, openAt, deu: !!this.chia };
    },
    async send() {
        const data = this.read(), button = this.el('giat-goi');
        if (!data || button.disabled) return;
        button.disabled = true; button.textContent = 'Đang gói bao…';
        try {
            const id = await this.create(data);
            this.remember('lixi-giat-cua-toi', JSON.stringify([{ id, total: data.total, count: data.count }, ...this.mine()].slice(0, 10)));
            Sound.play('flip');
            this.show(id);
        } catch (error) {
            console.error(error);
            this.el('giat-bao-loi').textContent = 'Chưa gói được bao. Kiểm tra mạng rồi thử lại nha.';
        }
        button.disabled = false; button.textContent = 'Gói bao';
    },
    remember(key, value) { try { preferences.setItem(key, value); } catch { } },
    recall(key) { try { return preferences.getItem(key) || ''; } catch { return ''; } },
    mine() {
        try {
            const list = JSON.parse(this.recall('lixi-giat-cua-toi') || '[]');
            return (Array.isArray(list) ? list : []).filter(item => this.valid(item?.id));
        } catch { return []; }
    },
    history() {
        const box = this.el('giat-cu'), list = this.mine();
        box.hidden = !list.length;
        box.querySelector('summary').textContent = 'Bao đã gói từ máy này (' + list.length + ')';
        box.querySelector('ul').replaceChildren(...list.map(item => {
            const row = document.createElement('li'), text = document.createElement('span');
            text.textContent = this.money(Number(item.total) || 0) + ' · ' + (Number(item.count) || 0) + ' phần';
            row.append(text, this.button('Mở bảng', 'text-button', () => this.show(item.id)));
            return row;
        }));
    },

    // ---------- Màn giật ----------
    button(label, style, action) { return Gui.button(label, style, action); },
    node(html) { return Gui.node(html); },
    frame(back, label) {
        const root = this.el('screen-giat');
        root.replaceChildren(this.node('<button class="back-btn" type="button"></button>'),
            this.node('<div class="brand"><img src="art/3d/dau-cool.webp?v=gam1" width="380" height="338" alt=""><div class="brand-thoai"><h1 class="brand-title">Bao giật</h1><p class="brand-subtitle">Một link cho cả nhóm, ai nhanh tay thì được.</p></div></div>'));
        root.firstChild.textContent = label;
        root.firstChild.onclick = back;
        return root;
    },
    // Ngừng nghe máy chủ và đồng hồ của bao đang xem.
    stop() {
        this.run = (this.run || 0) + 1;
        clearInterval(this.clock);
        this.off?.forEach(off => off());
        this.off = null;
    },
    open() {
        this.stop(); this.forget();
        if (!this.form) this.buildForm();
        this.frame(() => App.showScreen('screen-home'), 'Trang chủ').append(this.form);
        App.showScreen('screen-giat');
        if (!this.el('giat-ten').value) this.el('giat-ten').value = this.recall('lixi-gui-ten');
        this.history();
    },
    valid(id) { return typeof id === 'string' && /^[A-Za-z0-9]{20}$/.test(id); },
    async show(id) {
        this.stop();
        const run = this.run;
        history.replaceState(null, '', '#giat=' + id);
        const root = this.frame(() => App.showScreen('screen-home'), 'Trang chủ');
        const view = this.node(`<div class="giat-xem">
            <div class="khung giat-the"><p class="giat-ai">Đang mở bao…</p><p class="giat-loi"></p><p class="giat-tong"></p><div class="giat-phong" aria-hidden="true"></div><p class="giat-con"></p><p class="giat-no" hidden></p></div>
            <div class="giat-lam" aria-live="polite"></div>
            <ol class="giat-bang" aria-label="Bảng giật lộc"></ol>
            <div class="giat-moi"></div>
            <p class="nhan-nho">Trang chỉ chia số, không chuyển tiền, không bao giờ hỏi số tài khoản, mật khẩu hay mã OTP.</p>
        </div>`);
        root.append(view);
        App.showScreen('screen-giat');
        const state = this.state = { id, bag: null, claims: null, uid: '', busy: false, won: 0 };
        const fail = message => {
            if (run !== this.run) return;
            view.querySelector('.giat-ai').textContent = message;
            view.querySelector('.giat-lam').replaceChildren(this.button('Thử lại', 'btn btn-gold btn-block', () => this.show(id)));
        };
        try {
            state.uid = await this.signIn();
            if (run !== this.run) return;
            const bag = this.ref(id);
            const lost = () => fail('Mất kết nối với bao. Thử lại nha.');
            this.off = [
                bag.onSnapshot({ includeMetadataChanges: true }, s => {
                    // Ghi của chính mình: chờ máy chủ xác nhận, lúc đó chỉ có metadata đổi nên phải nghe cả metadata.
                    if (s.metadata.hasPendingWrites) return;
                    if (!s.exists) { if (!s.metadata.fromCache) fail('Không tìm thấy bao này. Nhờ người gửi chép lại nguyên link nha.'); return; }
                    state.bag = s.data(); this.draw();
                }, lost),
                bag.collection('claims').orderBy('at').onSnapshot(s => {
                    state.claims = s.docs.map(d => d.data()); this.draw();
                }, lost)
            ];
            GiaoThua?.sync();
            this.clock = setInterval(() => { if (state.bag?.openAt) this.draw(); }, 1000);
        } catch (error) {
            console.error(error);
            fail('Chưa nối được tới bao. Kiểm tra mạng rồi thử lại.');
        }
    },
    draw() {
        const state = this.state, root = this.el('screen-giat'), { bag, claims, uid } = state;
        if (!bag || !claims || !root.querySelector('.giat-xem')) return;
        const q = name => root.querySelector('.giat-' + name);
        const owner = bag.ownerId === uid, mine = claims.find(c => c.uid === uid);
        const left = bag.count - bag.taken.length;
        q('ai').textContent = owner ? 'Bao bạn gói cho cả nhóm' : Gui.clean(bag.ownerName, 24) + ' thả một bao vô nhóm';
        q('loi').textContent = Gui.clean(bag.message, 120);
        q('tong').textContent = this.money(bag.total);
        // Ai đã có phần thì xem phần của mình trước; "hết phần" chỉ nói với người chưa giật được.
        // Mỗi phần một bao nhỏ: còn mấy cái sáng, mất mấy cái mờ, nhìn là biết.
        const row = q('phong');
        if (row.children.length !== bag.count) row.replaceChildren(...Array.from({ length: bag.count }, () => document.createElement('i')));
        [...row.children].forEach((bao, i) => bao.classList.toggle('mat', i < bag.taken.length));
        row.classList.toggle('it', left === 1);
        q('con').textContent = left === 1 && !mine ? 'Còn đúng 1 phần, nhanh tay!' : left ? 'Còn ' + left + '/' + bag.count + ' phần' : owner ? '' : mine ? 'Đã chia đủ ' + bag.count + ' phần' : 'Đã hết phần (' + bag.count + '/' + bag.count + ' đã giật)';
        q('con').classList.toggle('xong', !left && !!mine);
        q('xem').classList.toggle('co-phan', !!mine);
        const no = q('no'), tong = paid => claims.filter(c => !!c.paid === paid).reduce((sum, c) => sum + c.amount, 0);
        no.hidden = !(owner && claims.length);
        if (!no.hidden) no.innerHTML = 'Đã trao <b>' + this.money(tong(true)) + '</b> · Còn phải trao <b>' + this.money(tong(false)) + '</b>';
        this.board(q('bang'), owner);
        this.action(q('lam'), { owner, mine, left });
        const invite = q('moi');
        // Người vừa giật đã có nút khoe kèm link, khỏi bày thêm một bộ nút gửi.
        const inviting = left && !(mine && !owner);
        if (!invite.firstChild && inviting) {
            const url = this.link(state.id);
            const text = Gui.clean(bag.ownerName, 24) + ' thả bao giật ' + this.money(bag.total) + ' nè, ai nhanh tay thì được 🧧';
            const field = this.node('<input class="input-field" id="giat-url" readonly aria-label="Link bao giật">');
            field.value = url;
            invite.append(
                this.button('Gửi link vô nhóm', owner ? 'btn btn-gold btn-lg btn-block' : 'btn btn-block', async () => { if (!await Gui.share(text, url)) Gui.copy(url, 'Đã chép link. Dán vô nhóm Zalo là xong!'); }),
                this.button('Sao chép link', 'text-button', () => Gui.copy(url, 'Đã chép link. Dán vô nhóm Zalo là xong!')),
                field);
        } else if (invite.firstChild && !inviting) invite.replaceChildren();
    },
    // Chỉ dựng lại khi tình huống đổi, để ô đang gõ tên không bị mất chữ.
    action(box, { owner, mine, left }) {
        const { bag, uid } = this.state;
        const wait = bag.openAt ? bag.openAt.toMillis() - Gui.now() : 0;
        const holding = !mine && bag.taken.includes(uid);
        const kind = mine ? 'xong' : owner ? 'chu' : !left && !holding ? 'het' : wait > 0 ? 'cho' : 'giat';
        if (box.dataset.kind !== kind) {
            box.dataset.kind = kind;
            const line = text => { const p = document.createElement('p'); p.className = 'nhan-moi'; p.textContent = text; return p; };
            if (kind === 'xong') this.won(box, mine);
            else if (kind === 'chu') box.replaceChildren(line(''));
            else if (kind === 'het') box.replaceChildren(line('Đã hết phần. Chậm tay mất rồi!'), this.button('Gói bao của bạn', 'btn btn-gold btn-block', () => this.open()));
            else if (kind === 'cho') box.replaceChildren(line(''), line('Hẹn mở lúc ' + Gui.whenText(bag.openAt.toMillis() / 60000) + '.'));
            else {
                const form = this.node(`<form class="khung gui-form" novalidate><label>Tên bạn<input class="input-field" id="giat-nguoi" maxlength="24" placeholder="Bé Na" autocomplete="nickname"></label>
                    <p class="giat-cach">Lộc chia ngẫu nhiên, mỗi phần có thể khác nhau.</p>
                    <p class="gui-loi" role="alert"></p><button type="submit" class="btn btn-red btn-lg btn-block">Giật lộc!</button></form>`);
                form.querySelector('input').value = this.recall('lixi-gui-ten');
                form.onsubmit = event => { event.preventDefault(); this.tap(form); };
                this.steady(form);
                const film = this.node('<div class="quay-cho"></div>');
                box.replaceChildren(form, film);
                Quay.offer(film);
            }
        }
        if (kind === 'cho') box.firstChild.textContent = 'Bao còn niêm phong: ' + Gui.left(wait) + ' nữa';
        if (kind === 'chu') {
            const cho = bag.count - this.state.claims.filter(c => c.paid).length;
            box.firstChild.textContent = left ? 'Gửi link vô nhóm rồi ngồi coi ai nhanh tay. Trao lộc xong nhớ đánh dấu.'
                : 'Đã chia đủ ' + bag.count + ' phần · ' + (cho ? 'còn ' + cho + ' người chờ trao' : 'đã trao hết');
        }
        if (kind === 'xong') {
            const all = this.state.claims.length === bag.count, rank = this.rank(this.state.claims);
            box.querySelector('.giat-khen').textContent = rank.king === uid ? (all ? 'Bạn là vua giật! Khao cả nhà đi.' : 'Đang làm vua giật.')
                : rank.unlucky === uid ? (all ? 'Tay thối nhất bao này. Năm mới rửa tay cái coi.' : 'Đang đội sổ, cầu có người thối tay hơn.')
                : 'Lộc đã về, nhớ cảm ơn người gói.';
        }
    },
    // Bao mình giật được: vừa giật thì bao bay tới, xé niêm rồi hé số; mở lại trang thì nằm mở sẵn.
    async won(box, mine) {
        const owner = Gui.clean(this.state.bag.ownerName, 24), money = this.money(mine.amount), fresh = this.grabbing;
        this.grabbing = false;
        const win = this.node('<div class="giat-trung"><div class="nhan-canh giat-canh"><div class="nhan-bao">'
            + Bao.html('<div class="thiep"><div class="nhan-thiep"><small>Bạn giật được</small><b></b><span></span></div></div>')
            + '</div></div><p class="giat-khen"></p><div class="gui-hai"></div></div>');
        const scene = win.querySelector('.giat-canh'), amount = scene.querySelector('b');
        amount.textContent = money;
        amount.classList.toggle('dai', money.length > 9);
        scene.querySelector('.nhan-thiep span').textContent = 'từ ' + owner;
        const keep = this.button('Lưu thiệp', 'btn', () => Khoe.luu({ dau: 'Giật lộc đầu năm', tren: Gui.clean(mine.name, 24) + ' giật được', to: money, duoi: 'trong bao của ' + owner, loi: Gui.clean(this.state.bag.message, 120) }, keep));
        const brag = this.button('Khoe vô nhóm', 'btn btn-gold', async () => {
            const url = this.link(this.state.id), king = this.rank(this.state.claims).king === mine.uid;
            const text = 'Giật được ' + money + ' trong bao của ' + owner + (king ? ', đang làm vua giật' : '') + ' nè 🧧';
            if (!await Gui.share(text, url)) Gui.copy(text + ' ' + url, 'Đã chép lời khoe, dán vô nhóm nha.');
        });
        win.querySelector('.gui-hai').append(keep, brag);
        box.replaceChildren(win);
        if (!fresh || Motion.reduced) {
            scene.classList.add('yen', 'mo-nap', 'rut');
            scene.querySelector('.bao-flap').classList.add('is-back');
            if (fresh) this.cheer(win, mine, money);
            return;
        }
        amount.textContent = Khoe.che(money);
        const run = this.run, alive = () => run === this.run && win.isConnected;
        await Motion.wait(450);
        if (!alive() || !await Gui.xe(scene, alive)) return;
        await Khoe.mo(amount, money, alive);
        if (!alive()) return;
        Vfx.pop(amount, 1.25, 520);
        this.cheer(win, mine, money);
    },
    // Pháo to nhỏ theo phần này so với chia đều, không chỉ theo số tiền.
    cheer(win, mine, money) {
        const { total, count } = this.state.bag, big = mine.amount >= 1.5 * total / count;
        Motion.buzz([30, 40, 60]);
        Vfx.celebrate(mine.amount >= 500000 ? 4 : big || mine.amount >= 100000 ? 3 : 2, win.querySelector('.giat-canh'));
        Quay.reveal(money, Gui.clean(mine.name, 24) + ' giật được');
    },
    async tap(form) {
        const run = this.run, button = form.querySelector('button'), error = form.querySelector('.gui-loi');
        const name = Gui.clean(form.querySelector('input').value.trim(), 24);
        if (!name) { error.textContent = 'Ghi tên đã, không thì bảng không biết ai giật.'; form.querySelector('input').focus(); return; }
        this.remember('lixi-gui-ten', name);
        button.disabled = true; button.textContent = 'Đang giật…'; error.textContent = ''; this.grabbing = true; Sound.play('drum', { vol: .8 }); Vfx.burst(button, 'lixi', { n: 6, power: 520 });
        Quay.start();
        // Mạng chậm thì nói rõ là chưa có kết quả, đừng để người chơi tưởng đã hụt
        const slow = setTimeout(() => { if (run === this.run) error.textContent = 'Mạng đang chậm, chưa có kết quả. Giữ nguyên trang nhé.'; }, 4000);
        try {
            await this.grab(this.state.id, name);
        } catch (e) {
            if (run !== this.run) return;
            console.error(e);
            this.grabbing = false;
            error.textContent = e.code ? 'Chưa giật được. Kiểm tra mạng rồi bấm lại, chỗ đã xí vẫn là của bạn.' : e.message;
            Sound.play('error');
            button.disabled = false; button.textContent = 'Giật lộc!';
        } finally { clearTimeout(slow); }
    },
    board(list, owner) {
        const { claims, uid, bag, id } = this.state, rank = this.rank(claims), all = claims.length === bag.count;
        // Ai vừa giật thì dòng của người đó nhảy vào bảng
        const known = this.state.known; this.state.known = new Set(claims.map(c => c.uid)); const news = known ? claims.filter(c => !known.has(c.uid)) : []; if (news.some(c => c.uid !== uid)) Sound.play('xu');
        list.replaceChildren(...claims.map(claim => {
            const row = this.node('<li><span class="giat-ten"></span><em hidden></em><b></b></li>'); if (news.includes(claim)) row.classList.add('vua-vao');
            row.querySelector('.giat-ten').textContent = Gui.clean(claim.name, 24) + (claim.uid === uid ? ' (bạn)' : '');
            row.querySelector('b').textContent = this.money(claim.amount);
            const tag = row.querySelector('em');
            const label = rank.king === claim.uid ? (all ? 'Vua giật' : 'Đang dẫn') : rank.unlucky === claim.uid ? (all ? 'Tay thối' : 'Đang đội sổ') : '';
            if (label) { tag.textContent = label; tag.hidden = false; tag.className = rank.king === claim.uid ? 'vua' : 'thoi'; }
            if (owner) {
                const pay = this.button(claim.paid ? '✓ Đã trao' : 'Đánh dấu đã trao', 'giat-trao', async () => {
                    pay.disabled = true;
                    try { await this.paid(id, claim.uid, !claim.paid); }
                    catch { pay.disabled = false; App.showToast('Chưa lưu được, thử lại nha.', 'error'); }
                });
                pay.setAttribute('aria-pressed', String(claim.paid));
                row.append(pay);
            } else if (claim.paid) row.append(this.node('<span class="giat-trao">✓ Đã trao</span>'));
            return row;
        }));
    },

    // Mở trang bằng link có #giat=...
    fromAddress() {
        if (!location.hash.startsWith('#giat=')) return;
        const id = location.hash.slice(6);
        if (!this.valid(id)) { this.forget(); App.showToast('Link bao giật bị cụt mất rồi. Nhờ người gửi chép lại nguyên link nha.', 'error'); return; }
        document.querySelector('dialog[open]')?.close();
        this.show(id);
    },
    forget() { if (location.hash.startsWith('#giat=')) history.replaceState(null, '', location.pathname + location.search); },
    init() {
        document.addEventListener('click', event => { if (event.target.closest('[data-giat]')) this.open(); });
        const root = this.el('screen-giat');
        new MutationObserver(() => { if (!root.classList.contains('active') && root.firstChild) { this.stop(); this.forget(); root.replaceChildren(); Petals.clear(); } })
            .observe(root, { attributes: true, attributeFilter: ['class'] });
        addEventListener('hashchange', () => this.fromAddress());
        this.fromAddress();
    }
};

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => Giat.init());
if (typeof module !== 'undefined') module.exports = Giat;
