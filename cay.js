// Cây lời chúc: cả nhà mở một link, mỗi người treo một lời chúc lên cây mai hoặc cây đào.
// Lời chúc nằm trong wishes/{uid}: firestore.rules chỉ cho người viết đọc trước giờ nở, kể cả chủ cây
// cũng không xem trộm được. Tên người treo nằm riêng ở tags/{uid} để cây hiện phong bao ngay.
const CayChuc = {
    MAX: 60,
    HOA: { mai: { ten: 'Mai vàng', cay: 'art/3d/cay-mai.webp?v=2', bong: 'art/3d/h-hoamai.webp?v=tro4' },
        dao: { ten: 'Đào hồng', cay: 'art/3d/cay-dao.webp?v=2', bong: 'art/3d/h-hoadao.webp?v=tro4' } },
    // Chỗ treo trên cành, phần trăm theo ảnh cây. Sinh bởi tools/art3d/cay.py, xếp sẵn từ giữa toả ra.
    CHO: [[49.4,27.3],[8.6,24.4],[88.8,30.7],[63.5,55.6],[28.3,49.9],[30.3,7.2],[68.9,9.7],[28.4,27.3],[68.9,30.9],[80.3,47.3],[47.7,7.2],[15,39.8],[80.8,18.4],[16.3,11],[44.1,40.7],[58.8,40.2],[38.5,18.6],[39.1,57.1],[62.2,20.3],[33.1,38],[69.1,44.7],[52.4,17.3],[25.7,16.2],[81,37],[18.1,26.9],[38.2,28.5],[18.1,49],[37.1,47.1],[24.1,35.5],[59.8,29.3],[71.3,19.2],[79.5,28.1],[73.1,52.1],[73.1,37.5],[36.9,10.8],[44.3,13.7],[22.6,7.2],[31.2,20.6],[62.3,13.4],[23.2,42.3],[73.2,25.8],[41.4,34.6],[75.4,14.1],[66.6,37.6],[43,24.5],[31.2,13.9],[66.9,25.2],[63.4,7.2],[77.4,41.5],[46.7,32.6],[61.6,35],[23.2,24.4],[57.8,23.6],[34.7,52.1],[86.3,35.8],[41,7.2],[36.1,33.4],[12.6,27.8],[28.5,40.7],[45.4,18.9]],
    GOI_Y: [
        'Năm mới cả nhà mạnh giỏi, cơm ngon canh ngọt, tiền vô như nước!',
        'Chúc ông bà sống khoẻ sống vui, năm nào cũng lì xì tụi con.',
        'Chúc ba mẹ bớt lo, ngủ ngon, đi chơi nhiều hơn.',
        'Năm Mùi không ai bùi ngùi, ai cũng có lương, có thưởng, có người thương.',
        'Chúc mấy đứa nhỏ học giỏi, ăn ngoan, bớt ôm điện thoại.',
        'Năm nay mình ở gần nhau nhiều hơn năm ngoái nha.'
    ],
    KEEP: 'lixi-cay',

    // ---------- Phần tính (bài thử chạy được bằng node) ----------
    valid(id) { return typeof id === 'string' && /^[A-Za-z0-9]{20}$/.test(id); },
    // Giờ nở: đúng giao thừa (đã qua thì nở liền) hoặc giờ tự chọn trong 60 ngày tới. 0 là chọn sai.
    openTime(when, chosen, now, moc) {
        if (when === 'giaothua') {
            if (moc <= now) return now;
            return moc - now < 60 * 86400000 ? moc : 0;
        }
        return chosen > now && chosen - now < 60 * 86400000 ? chosen : 0;
    },
    // Ghép phong bao (tên) với lời chúc (chỉ có sau giờ nở), theo thứ tự treo.
    merge(tags, wishes) {
        const text = new Map(wishes.map(w => [w.uid, w.text]));
        return tags.map(tag => ({ uid: tag.uid, name: tag.name, text: text.get(tag.uid) || '' }));
    },

    // ---------- Máy chủ ----------
    el(id) { return document.getElementById(id); },
    link(id) { return location.origin + location.pathname + '#cay=' + id; },
    ref(id) { return window.fairDb.collection('cayChuc').doc(id); },
    stamp() { return firebase.firestore.FieldValue.serverTimestamp(); },
    async signIn() {
        await RoomService.connect();
        await window.loadFairDb();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.uid;
    },
    async create({ house, flower, openAt }) {
        const ownerId = await this.signIn();
        const tree = window.fairDb.collection('cayChuc').doc();
        // Nở liền thì ghi giờ máy chủ, khỏi lệ thuộc đồng hồ máy này.
        const at = openAt <= Gui.now() ? this.stamp() : firebase.firestore.Timestamp.fromMillis(openAt);
        await Fair.online(tree.set({ ownerId, house, flower, openAt: at, createdAt: this.stamp(), hung: [], bloomed: false }));
        return tree.id;
    },
    // Treo mới thì xí một chỗ trên cây trong cùng lượt ghi; sửa thì chỉ viết lại phong bao và lời.
    async hang(id, name, text, again) {
        const uid = await this.signIn(), tree = this.ref(id), batch = window.fairDb.batch();
        if (!again) batch.update(tree, { hung: firebase.firestore.FieldValue.arrayUnion(uid) });
        batch.set(tree.collection('tags').doc(uid), { uid, name, at: this.stamp() });
        batch.set(tree.collection('wishes').doc(uid), { uid, text, at: this.stamp() });
        await Fair.online(batch.commit());
    },
    async remove(id, uid) {
        const tree = this.ref(id), batch = window.fairDb.batch();
        batch.delete(tree.collection('tags').doc(uid));
        batch.delete(tree.collection('wishes').doc(uid));
        await Fair.online(batch.commit());
    },
    openNow(id) { return Fair.online(this.ref(id).update({ openAt: this.stamp(), bloomed: true })); },
    // Tới giờ rồi thì ai đang xem cũng mở niêm được cho cả nhà; máy chủ chỉ nhận từ giờ nở.
    unseal(id) { return Fair.online(this.ref(id).update({ bloomed: true })); },

    // ---------- Lưu trên máy ----------
    remember(key, value) { try { preferences.setItem(key, value); } catch { } },
    recall(key) { try { return preferences.getItem(key) || ''; } catch { return ''; } },
    mine() {
        try {
            const list = JSON.parse(this.recall(this.KEEP) || '[]');
            return (Array.isArray(list) ? list : []).filter(item => this.valid(item?.id));
        } catch { return []; }
    },
    keep(id, house) {
        this.remember(this.KEEP, JSON.stringify([{ id, house }, ...this.mine().filter(t => t.id !== id)].slice(0, 8)));
    },

    // ---------- Màn trồng cây ----------
    flower: 'mai',
    when: 'giaothua',
    buildForm() {
        this.form = Gui.node(`<form class="khung gui-form" id="cay-form" novalidate>
            <label>Tên nhà mình<input class="input-field" id="cay-nha" maxlength="30" placeholder="Nhà Bà Nội" autocomplete="off"></label>
            <fieldset><legend>Trồng cây gì</legend>
                <div class="cay-chon">${Object.entries(this.HOA).map(([id, h]) => `<button type="button" data-hoa="${id}" aria-pressed="${id === this.flower}"><img src="${h.cay}" width="900" height="900" alt="" loading="lazy">${h.ten}</button>`).join('')}</div>
            </fieldset>
            <fieldset><legend>Bao giờ lời chúc nở ra</legend>
                <div class="gui-chips"><button type="button" data-when="giaothua" aria-pressed="true">Đúng giao thừa</button><button type="button" data-when="chon">Chọn giờ</button></div>
                <label id="cay-gio-khung" hidden>Ngày giờ nở<input class="input-field" type="datetime-local" id="cay-gio" min="2026-12-01T00:00" max="2029-12-31T23:59"></label>
            </fieldset>
            <p class="gui-loi" id="cay-loi-tao" role="alert"></p>
            <p class="cay-tom" id="cay-tom">Treo được tối đa ${this.MAX} lời chúc. Đúng giao thừa thì nở cho cả nhà đọc.</p>
            <div class="gui-chot"><button type="submit" class="btn btn-red btn-lg btn-block" id="cay-trong">Trồng cây</button></div>
            <p class="gui-nho">Trước giờ nở, cả nhà chỉ thấy phong bao và tên, không ai đọc trộm được, kể cả bạn. Tới giờ thì ai có link đều đọc được.</p>
            <details class="gui-cu" id="cay-cu" hidden><summary></summary><ul></ul></details>
        </form>`);
        this.form.onclick = event => {
            const button = event.target.closest('button');
            if (!button) return;
            for (const [attr, key] of [['hoa', 'flower'], ['when', 'when']]) {
                if (!(attr in button.dataset)) continue;
                this[key] = button.dataset[attr];
                for (const b of this.form.querySelectorAll('[data-' + attr + ']')) b.setAttribute('aria-pressed', String(b === button));
            }
            this.el('cay-gio-khung').hidden = this.when !== 'chon';
            this.el('cay-tom').textContent = 'Treo được tối đa ' + this.MAX + ' lời chúc. ' + (this.when === 'chon' ? 'Tới giờ bạn chọn thì nở cho cả nhà đọc.' : 'Đúng giao thừa thì nở cho cả nhà đọc.');
        };
        this.form.oninput = () => { this.el('cay-loi-tao').textContent = ''; };
        this.form.onsubmit = event => { event.preventDefault(); this.plant(); };
        this.steady(this.form);
    },
    // Trên điện thoại, thanh dưới ẩn khi đang gõ. Giữ con trỏ trong ô lúc bấm nút kẻo cú bấm mất tiêu.
    steady(form) { form.querySelector('[type=submit]').onmousedown = event => event.preventDefault(); },
    async plant() {
        const button = this.el('cay-trong');
        const fail = (message, field) => { this.el('cay-loi-tao').textContent = message; this.el(field).focus(); };
        if (button.disabled) return;
        const house = Gui.clean(this.el('cay-nha').value.trim(), 30);
        if (!house) return fail('Đặt tên nhà đã, cả nhà còn biết cây của ai.', 'cay-nha');
        const openAt = this.openTime(this.when, new Date(this.el('cay-gio').value).getTime(), Gui.now(), GiaoThua.MOC);
        if (!openAt) return fail(this.when === 'chon' ? 'Chọn một giờ phía trước, trong vòng 60 ngày.' : 'Giao thừa còn xa hơn 60 ngày, chọn giờ khác nha.', this.when === 'chon' ? 'cay-gio' : 'cay-trong');
        button.disabled = true; button.textContent = 'Đang trồng…';
        try {
            const id = await this.create({ house, flower: this.flower, openAt });
            this.keep(id, house);
            Sound.play('flip');
            this.show(id);
        } catch (error) {
            console.error(error);
            this.el('cay-loi-tao').textContent = 'Chưa trồng được cây. Kiểm tra mạng rồi thử lại nha.';
        }
        button.disabled = false; button.textContent = 'Trồng cây';
    },
    history() {
        const box = this.el('cay-cu'), list = this.mine();
        box.hidden = !list.length;
        box.querySelector('summary').textContent = 'Cây nhà bạn đã ghé (' + list.length + ')';
        box.querySelector('ul').replaceChildren(...list.map(item => {
            const row = document.createElement('li'), text = document.createElement('span');
            text.textContent = Gui.clean(item.house, 30);
            row.append(text, Gui.button('Mở cây', 'text-button', () => this.show(item.id)));
            return row;
        }));
    },

    // ---------- Khung màn ----------
    frame(sub) {
        const root = this.el('screen-cay');
        root.replaceChildren(Gui.node('<button class="back-btn" type="button">Trang chủ</button>'),
            Gui.node('<div class="brand"><img src="art/3d/dau-cool.webp?v=gam1" width="380" height="338" alt=""><div class="brand-thoai"><h1 class="brand-title">Cây lời chúc</h1><p class="brand-subtitle"></p></div></div>'));
        root.querySelector('.brand-subtitle').textContent = sub;
        root.firstChild.onclick = () => App.showScreen('screen-home');
        return root;
    },
    // Ngừng nghe máy chủ, đồng hồ và lượt đọc của cây đang xem.
    stop() {
        this.run = (this.run || 0) + 1;
        clearInterval(this.clock); clearInterval(this.reader); clearTimeout(this.retry);
        this.reader = 0;
        this.off?.forEach(off => off());
        this.off = null;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
    },
    open() {
        this.stop(); this.forget();
        if (!this.form) this.buildForm();
        this.frame('Cả nhà treo, tới giờ cùng nở.').append(this.form);
        App.showScreen('screen-cay');
        this.history();
    },

    // ---------- Màn xem cây ----------
    async show(id) {
        this.stop();
        const run = this.run;
        history.replaceState(null, '', '#cay=' + id);
        const root = this.frame('Cả nhà treo, tới giờ cùng nở.');
        const view = Gui.node(`<div class="cay-xem">
            <div class="cay-san">
                <div class="cay-dau"><p class="cay-ten">Đang tưới cây…</p><p class="cay-gio"></p></div>
                <div class="cay-khung"><img class="cay-anh" width="900" height="900" alt="" hidden><div class="cay-bao"></div><p class="cay-dem" aria-hidden="true" hidden></p></div>
                <div class="cay-the" aria-live="polite" hidden><button type="button" class="cay-dong" aria-label="Đóng">×</button><p class="cay-the-loi"></p><p class="cay-the-ai"></p></div>
                <div class="cay-qr" hidden><div class="cay-qr-hinh"></div><p>Quét để treo lời chúc</p></div>
            </div>
            <div class="cay-nut"></div>
            <div class="cay-lam"></div>
            <ul class="cay-ds" aria-label="Ai đã treo"></ul>
            <div class="cay-moi"></div>
        </div>`);
        root.append(view);
        App.showScreen('screen-cay');
        const state = this.state = { id, tree: null, tags: null, wishes: [], own: null, uid: '', opened: false, read: -1 };
        const fail = message => {
            if (run !== this.run) return;
            view.querySelector('.cay-ten').textContent = message;
            view.querySelector('.cay-lam').replaceChildren(Gui.button('Thử lại', 'btn btn-gold btn-block', () => this.show(id)));
        };
        view.querySelector('.cay-dong').onclick = () => { this.pause(); view.querySelector('.cay-the').hidden = true; this.tools(); };
        try {
            state.uid = await this.signIn();
            if (run !== this.run) return;
            const tree = this.ref(id);
            const lost = () => fail('Mất kết nối với cây. Thử lại nha.');
            const own = await Fair.read(tree.collection('wishes').doc(state.uid));
            if (run !== this.run) return;
            state.own = own.exists ? own.data().text : null;
            this.off = [
                tree.onSnapshot({ includeMetadataChanges: true }, s => {
                    // Ghi của chính mình: chờ máy chủ xác nhận, lúc đó chỉ có metadata đổi nên phải nghe cả metadata.
                    if (s.metadata.hasPendingWrites) return;
                    if (!s.exists) { if (!s.metadata.fromCache) fail('Không tìm thấy cây này. Nhờ người gửi chép lại nguyên link nha.'); return; }
                    state.tree = s.data(); this.draw();
                }, lost),
                tree.collection('tags').orderBy('at').onSnapshot(s => {
                    state.tags = s.docs.map(d => d.data()); this.draw();
                }, lost)
            ];
            GiaoThua.sync();
            this.clock = setInterval(() => this.tick(), 250);
        } catch (error) {
            console.error(error);
            fail('Chưa nối được tới cây. Kiểm tra mạng rồi thử lại.');
        }
    },
    q(name) { return this.el('screen-cay').querySelector('.cay-' + name); },
    left() { return this.state.tree.openAt.toMillis() - Gui.now(); },
    tick() {
        const state = this.state;
        if (!state.tree || !state.tags || !this.q('xem')) return;
        const left = this.left(), clock = this.q('gio'), big = this.q('dem');
        big.hidden = !(left > 0 && left <= 10000);
        if (!big.hidden) {
            const n = String(Math.ceil(left / 1000));
            if (big.textContent !== n) { big.textContent = n; Sound.play('dem', { pitch: 1 + (10 - n) * .035 }); if (n <= 3) Sound.play('chieng', { pitch: 1 + (3 - n) * .12 }); Vfx.pop(big, 1.35, 420); Vfx.ring(this.q('khung'), { size: 420, life: .8, mo: .5 }); }
        }
        if (left > 0) { state.waited = true; clock.textContent = this.choNo(left); }
        else if (!state.tree.bloomed && !(Date.now() < state.again)) {
            clock.textContent = 'Đang nở…';
            state.again = Date.now() + 2000;
            // Máy chạy sớm hơn máy chủ một chút thì bị từ chối, hoặc người khác mở trước: cứ thử lại.
            this.unseal(state.id).catch(() => { });
        }
    },
    // Đồng hồ kèm số lời chúc đã treo, chủ cây khỏi đếm tay.
    choNo(left) {
        const n = this.state.tags.length;
        return 'Còn ' + Gui.left(left) + ' nữa là nở' + (n ? ' · ' + n + ' lời chúc đã treo' : '');
    },
    // Cây đã mở niêm thì xin lời chúc về.
    bloom() {
        const state = this.state, run = this.run;
        state.listening = true;
        const off = this.ref(state.id).collection('wishes').onSnapshot(s => {
            if (run !== this.run) return;
            const first = !state.ready;
            state.wishes = s.docs.map(d => d.data()); state.ready = true;
            this.draw();
            if (first && state.waited && state.wishes.length) this.celebrate();
        }, () => {
            off();
            if (run === this.run) setTimeout(() => { state.listening = false; if (run === this.run) this.draw(); }, 2000);
        });
        this.off.push(off);
    },
    celebrate() {
        const rect = this.q('khung').getBoundingClientRect();
        // Từng bông nở là một nốt đàn, nở hết thì cánh hoa bay kín trời
        Motion.buzz([40, 60, 40, 60, 90]); Sound.play('chieng'); Vfx.glow(this.q('khung'), { size: rect.width * 1.4, life: 1.4 });
        [...this.q('bao').children].slice(0, 12).forEach((node, i) => { Sound.note(2 + i, { delay: i * .12 }); this.off.push((id => () => clearTimeout(id))(setTimeout(() => Vfx.burst(node, 'hoa', { n: 7, power: 300 }), i * 120 + 160))); });
        Vfx.celebrate(3, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 3 }); Vfx.rain('hoa', 90, 4);
        this.retry = setTimeout(() => this.readAll(), 2600);
    },
    people() { return this.merge(this.state.tags, this.state.wishes); },
    draw() {
        const state = this.state, { tree, tags, uid } = state;
        if (!tree || !tags || !this.q('xem')) return;
        const hoa = this.HOA[tree.flower] || this.HOA.mai, house = Gui.clean(tree.house, 30), owner = tree.ownerId === uid;
        if (tree.bloomed && !state.listening) this.bloom();
        const left = this.left(), open = !!(tree.bloomed && state.ready);
        if (!open && left > 0) this.q('gio').textContent = this.choNo(left);
        else if (state.ready) this.q('gio').textContent = tags.length ? 'Đã nở ' + tags.length + ' lời chúc. Bấm vào bông để đọc.' : 'Cây đã tới giờ nở mà chưa ai treo. Treo câu đầu tiên đi!';
        this.q('ten').textContent = house;
        this.keep(state.id, house);
        const img = this.q('anh');
        if (img.getAttribute('src') !== hoa.cay) img.src = hoa.cay;
        img.hidden = false;
        this.hangings(hoa, open);
        this.list(owner, open);
        this.action({ owner, open });
        this.tools();
        this.invite(house, owner, open);
        if (!state.seen) { state.seen = true; this.tick(); }
    },
    // Mỗi người một phong bao (chưa nở) hoặc một bông to (đã nở). Chỉ thêm, bớt cái đổi.
    hangings(hoa, open) {
        const box = this.q('bao'), people = this.people(), old = new Map([...box.children].map(n => [n.dataset.uid, n]));
        box.classList.toggle('it', people.length <= 10);
        people.forEach((person, i) => {
            let node = old.get(person.uid);
            old.delete(person.uid);
            if (!node) {
                node = Gui.node('<button type="button" class="cay-treo"><img alt="" width="360" height="360"><span></span></button>');
                node.dataset.uid = person.uid;
                node.onclick = () => { this.pause(); this.card(person.uid); };
                box.append(node);
            }
            const [x, y] = this.CHO[i % this.CHO.length];
            node.style.left = x + '%'; node.style.top = y + '%';
            node.style.setProperty('--tre', (i % 12) * .12 + 's');
            const name = Gui.clean(person.name, 24);
            node.querySelector('span').textContent = name;
            node.setAttribute('aria-label', (open ? 'Đọc lời chúc của ' : 'Phong bao của ') + name);
            const src = open ? hoa.bong : 'art/3d/bao-' + (i % 4) + '.webp?v=gam1';
            const img = node.querySelector('img');
            if (img.getAttribute('src') !== src) img.src = src;
            node.classList.toggle('no', open);
            node.classList.toggle('minh', person.uid === this.state.uid);
        });
        old.forEach(node => node.remove());
    },
    card(uid) {
        const person = this.people().find(p => p.uid === uid), card = this.q('the');
        if (!person) return;
        const open = !!(this.state.tree.bloomed && this.state.ready), mine = uid === this.state.uid;
        const text = card.querySelector('.cay-the-loi');
        text.textContent = open ? Gui.clean(person.text, 140)
            : mine ? Gui.clean(this.state.own, 140) : 'Còn niêm phong, tới giờ mới đọc được. Đừng nôn!';
        card.querySelector('.cay-the-ai').textContent = Gui.clean(person.name, 24) + (mine ? ' (bạn)' : '');
        card.hidden = false;
        card.classList.remove('hien'); void card.offsetWidth; card.classList.add('hien');
        const flower = [...this.q('bao').children].find(n => n.dataset.uid === uid); if (open) { Sound.note(4 + this.state.tags.findIndex(t => t.uid === uid) % 6); Sound.play('giay', { vol: .7 }); if (flower) Vfx.burst(flower, 'hoa', { n: 6, power: 260 }); }
        for (const node of this.q('bao').children) node.classList.toggle('dang', node.dataset.uid === uid);
    },
    // Đọc lần lượt từng lời, hợp lúc chiếu lên TV.
    readAll() {
        this.pause();
        const next = () => {
            const people = this.state.tags;
            if (!people.length) return this.pause();
            this.state.read = (this.state.read + 1) % people.length;
            this.card(people[this.state.read].uid);
        };
        this.state.read = -1;
        next();
        this.reader = setInterval(next, 6000);
        this.tools();
    },
    pause() { clearInterval(this.reader); this.reader = 0; clearTimeout(this.retry); },
    tools() {
        const state = this.state, box = this.q('nut');
        if (!box || !state.tree || !state.tags) return;
        const open = !!(state.tree.bloomed && state.ready), owner = state.tree.ownerId === state.uid;
        // Khách mở link trên điện thoại cần chỗ treo lời chúc, chưa cần chiếu TV.
        const hang = !open && this.q('lam').dataset.kind === 'moi', full = !!document.fullscreenEnabled && (owner || open || innerWidth >= 700);
        this.q('xem').classList.toggle('chua-treo', hang);
        const kind = [open && state.tags.length > 0, !!this.reader, hang, full, owner && !state.tree.bloomed && this.left() > 0].join();
        if (box.dataset.kind === kind) return;
        box.dataset.kind = kind;
        const buttons = [];
        if (open && state.tags.length) buttons.push(Gui.button(this.reader ? 'Ngừng đọc' : 'Đọc lần lượt', 'btn btn-gold', () => {
            if (this.reader) { this.pause(); this.q('the').hidden = true; this.tools(); } else this.readAll();
        }));
        if (hang) buttons.push(Gui.button('Treo lời chúc', owner ? 'btn' : 'btn btn-gold', () => {
            const form = this.q('lam').querySelector('form'), field = [...form.querySelectorAll('input, textarea')].find(f => !f.value) || form.querySelector('textarea');
            field.focus({ preventScroll: true });
            form.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        }));
        if (full) buttons.push(Gui.button('Chiếu lên TV', 'btn', () => this.full()));
        // Cây nở rồi thì giữ lại cả cây lẫn lời chúc trong một tấm ảnh.
        if (open && state.tags.length) {
            const keep = Gui.button('Lưu thiệp cả nhà', 'btn', () => Khoe.luu({
                dau: Gui.clean(state.tree.house, 30), tren: state.tags.length + ' lời chúc đầu năm', cay: (this.HOA[state.tree.flower] || this.HOA.mai).cay,
                ds: this.people().map(p => ({ ten: Gui.clean(p.name, 24), loi: Gui.clean(p.text, 140) }))
            }, keep));
            buttons.push(keep);
        }
        if (owner && !state.tree.bloomed && this.left() > 0) buttons.push(Gui.button('Cho nở ngay', 'btn', async () => {
            if (!await App.ask('Cho cây nở ngay bây giờ? Mọi lời chúc sẽ đọc được và không khoá lại được nữa.', 'Nở ngay')) return;
            try { await this.openNow(state.id); }
            catch { App.showToast('Chưa cho nở được, thử lại nha.', 'error'); }
        }));
        box.replaceChildren(...buttons);
    },
    async full() {
        const san = this.q('san'), qr = this.q('qr');
        try { await san.requestFullscreen(); }
        catch { App.showToast('Máy này không cho mở toàn màn hình.', 'error'); return; }
        qr.hidden = false;
        // Sự kiện vào toàn màn hình có thể tới sau, nên chỉ cất mã khi đã thoát hẳn.
        const leave = () => { if (document.fullscreenElement) return; qr.hidden = true; document.removeEventListener('fullscreenchange', leave); };
        document.addEventListener('fullscreenchange', leave);
        if (!qr.querySelector('.cay-qr-hinh').firstChild) await Gui.qr(this.link(this.state.id), qr.querySelector('.cay-qr-hinh'));
    },
    // Chỉ dựng lại khi tình huống đổi, để ô đang gõ không bị mất chữ.
    action({ owner, open }) {
        const state = this.state, box = this.q('lam'), { tree, tags, uid } = state;
        const hung = tree.hung.includes(uid), there = tags.some(t => t.uid === uid);
        const late = this.left() < -30 * 86400000;
        const kind = state.editing && !open ? 'sua' : hung ? (there ? (open ? 'no' : 'xong') : 'go') : late ? 'cu' : tree.hung.length >= this.MAX ? 'day' : 'moi';
        if (box.dataset.kind === kind) return;
        box.dataset.kind = kind;
        const line = text => { const p = document.createElement('p'); p.className = 'nhan-moi'; p.textContent = text; return p; };
        if (kind === 'xong') box.replaceChildren(line('Đã treo! Phong bao của bạn đang đung đưa trên cây.'),
            Gui.button('Sửa lời chúc', 'text-button', () => { state.editing = true; this.draw(); }));
        else if (kind === 'no') box.replaceChildren();
        else if (kind === 'go') box.replaceChildren(line('Chủ cây đã gỡ phong bao của bạn.'));
        else if (kind === 'day') box.replaceChildren(line('Cây đã đủ ' + this.MAX + ' lời chúc, hết chỗ treo rồi.'));
        else if (kind === 'cu') box.replaceChildren(line('Tết qua lâu rồi, cây không nhận thêm lời chúc.'));
        else box.replaceChildren(this.hangForm(kind === 'sua'));
    },
    hangForm(again) {
        const state = this.state;
        const form = Gui.node(`<form class="khung gui-form cay-treo-form" novalidate>
            <label>Tên bạn<input class="input-field" name="ten" maxlength="24" placeholder="Bé Na" autocomplete="nickname"></label>
            <label>Lời chúc<textarea class="input-field" name="loi" rows="3" maxlength="140"></textarea></label>
            <button type="button" class="text-button">Gợi ý câu khác</button>
            <p class="gui-loi" role="alert"></p>
            <button type="submit" class="btn btn-red btn-lg btn-block">${again ? 'Lưu lời mới' : 'Treo lên cây'}</button>
        </form>`);
        const name = form.querySelector('input'), text = form.querySelector('textarea'), button = form.querySelector('[type=submit]'), error = form.querySelector('.gui-loi');
        name.value = (again && state.tags.find(t => t.uid === state.uid)?.name) || this.recall('lixi-gui-ten');
        text.value = again ? state.own || '' : '';
        text.placeholder = 'Chúc cả nhà…';
        let idea = Math.floor(Math.random() * this.GOI_Y.length);
        form.querySelector('.text-button').onclick = () => { text.value = this.GOI_Y[idea++ % this.GOI_Y.length]; };
        form.oninput = () => { error.textContent = ''; };
        this.steady(form);
        form.onsubmit = async event => {
            event.preventDefault();
            if (button.disabled) return;
            const who = Gui.clean(name.value.trim(), 24), wish = Gui.clean(text.value.trim(), 140);
            if (!who) { error.textContent = 'Ghi tên đã, lúc nở cả nhà còn biết ai chúc.'; name.focus(); return; }
            if (!wish) { error.textContent = 'Viết một câu chúc đã, hoặc bấm gợi ý.'; text.focus(); return; }
            const label = button.textContent, run = this.run;
            button.disabled = true; button.textContent = 'Đang treo…';
            try {
                state.own = wish; state.editing = false;
                await this.hang(state.id, who, wish, again);
                if (run !== this.run) return;
                this.remember('lixi-gui-ten', who);
                Sound.play('dung'); Motion.buzz(30);
                this.draw(); setTimeout(() => { const node = this.q('bao')?.querySelector('.minh'); if (node) { Vfx.burst(node, 'hoa', { n: 14 }); Vfx.burst(node, 'sao', { n: 10 }); Vfx.pop(node, 1.4); } }, 450);
                this.q('san').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } catch (e) {
                if (run !== this.run) return;
                console.error(e);
                state.editing = again;
                error.textContent = again ? 'Chưa lưu được. Cây nở rồi thì không sửa được nữa.' : 'Chưa treo được. Kiểm tra mạng rồi bấm lại nha.';
                button.disabled = false; button.textContent = label;
            }
        };
        return form;
    },
    list(owner, open) {
        const state = this.state;
        this.q('ds').replaceChildren(...this.people().map(person => {
            const row = document.createElement('li'), name = Gui.clean(person.name, 24);
            // Cây đông bao thì tên trên cành bị ẩn: chạm tên ở đây để phóng to đúng bao trên cây.
            const who = Gui.button('', 'cay-tim', () => {
                this.pause(); this.card(person.uid); this.tools();
                this.q('san').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
            });
            const chu = document.createElement('b');
            chu.textContent = name + (person.uid === state.uid ? ' (bạn)' : '');
            who.append(chu);
            row.append(who);
            if (open) { const p = document.createElement('p'); p.textContent = Gui.clean(person.text, 140); row.append(p); }
            if (owner) row.append(Gui.button('Gỡ', 'text-button', async () => {
                if (!await App.ask('Gỡ phong bao của ' + name + '? Người này sẽ không treo lại được.', 'Gỡ xuống')) return;
                try { await this.remove(state.id, person.uid); }
                catch { App.showToast('Chưa gỡ được, thử lại nha.', 'error'); }
            }));
            return row;
        }));
    },
    invite(house, owner, open) {
        const box = this.q('moi'), before = owner && !open ? this.q('san') : this.q('ds');
        // Vừa trồng xong thì việc đầu tiên của chủ cây là gửi link, nên nằm ngay dưới cây.
        if (before.nextElementSibling !== box) before.after(box);
        if (box.firstChild) return;
        const url = this.link(this.state.id);
        const text = 'Vô treo một lời chúc lên cây của ' + house + ' nè, giao thừa nở ra đọc chung 🌼';
        const copy = () => Gui.copy(url, 'Đã chép link. Dán vô nhóm nhà là xong!');
        const field = Gui.node('<input class="input-field" id="cay-url" readonly aria-label="Link cây lời chúc">');
        field.value = url;
        box.append(Gui.button('Gửi link cho cả nhà', owner ? 'btn btn-gold btn-lg btn-block' : 'btn btn-block', async () => { if (!await Gui.share(text, url)) copy(); }),
            Gui.button('Sao chép link', 'text-button', copy), field);
    },

    // Mở trang bằng link có #cay=...
    fromAddress() {
        if (!location.hash.startsWith('#cay=')) return;
        const id = location.hash.slice(5);
        if (!this.valid(id)) { this.forget(); App.showToast('Link cây lời chúc bị cụt mất rồi. Nhờ người gửi chép lại nguyên link nha.', 'error'); return; }
        document.querySelector('dialog[open]')?.close();
        this.show(id);
    },
    forget() { if (location.hash.startsWith('#cay=')) history.replaceState(null, '', location.pathname + location.search); },
    init() {
        document.addEventListener('click', event => { if (event.target.closest('[data-cay]')) this.open(); });
        const root = this.el('screen-cay');
        new MutationObserver(() => { if (!root.classList.contains('active') && root.firstChild) { this.stop(); this.forget(); root.replaceChildren(); Petals.clear(); } })
            .observe(root, { attributes: true, attributeFilter: ['class'] });
        addEventListener('hashchange', () => this.fromAddress());
        this.fromAddress();
    }
};

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => CayChuc.init());
if (typeof module !== 'undefined') module.exports = CayChuc;
