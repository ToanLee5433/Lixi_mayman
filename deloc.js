// Dê Lộc: linh vật biết trò chuyện. Mở bằng nút data-deloc="chat | hohang | chiso | ve".
// Lời người dùng gõ chỉ nằm trong trang, không gửi đi và không lưu lại.
const DeLoc = (() => {
    const el = id => document.getElementById('dl-' + id);
    const make = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const button = (text, cls, onclick) => {
        const node = make('button', cls, text);
        node.type = 'button'; node.onclick = onclick;
        return node;
    };
    const calm = () => typeof Motion !== 'undefined' && Motion.reduced;
    const sound = type => { if (typeof Sound !== 'undefined') Sound.play(type); };

    // ---------- Nét mặt ----------
    const eyes = {
        cuoi: '<g fill="none" stroke-width="10"><path d="M182 236Q208 200 234 236M286 236Q312 200 338 236"/></g>',
        soc: '<g fill="#fff"><ellipse cx="208" cy="224" rx="34" ry="35"/><ellipse cx="312" cy="224" rx="34" ry="35"/></g><g fill="#2a1410" stroke="none"><rect x="197" y="217" width="22" height="13" rx="6"/><rect x="301" y="217" width="22" height="13" rx="6"/></g>',
        nghi: '<g fill="#fff"><ellipse cx="208" cy="228" rx="27" ry="23"/><ellipse cx="312" cy="226" rx="27" ry="25"/></g><g fill="#2a1410" stroke="none"><rect x="204" y="224" width="29" height="17" rx="8"/><rect x="308" y="218" width="29" height="18" rx="8"/></g><path d="M178 214L240 222M286 188Q312 172 340 190" stroke-width="10"/>',
        thuong: '<g fill="#fff"><ellipse cx="208" cy="228" rx="27" ry="24"/><ellipse cx="312" cy="228" rx="27" ry="24"/></g><g fill="#2a1410" stroke="none"><rect x="190" y="219" width="36" height="22" rx="11"/><rect x="294" y="219" width="36" height="22" rx="11"/></g><path d="M178 206Q198 190 226 190M342 206Q322 190 294 190" stroke-width="8"/>'
    };
    const mouths = {
        soc: '<ellipse cx="260" cy="346" rx="21" ry="24" fill="#8c0f14"/>',
        nghi: '<path d="M224 346Q250 336 268 344T300 332" stroke-width="9"/>',
        thuong: '<path d="M230 334Q260 358 290 334" stroke-width="9"/>'
    };
    let art;
    const loadArt = () => art ||= fetch('art/de-dau.svg?v=tet27.10').then(r => { if (!r.ok) throw r.status; return r.text(); }).catch(() => { art = null; return ''; });
    function portrait(source, mood) {
        const doc = new DOMParser().parseFromString(source, 'image/svg+xml'), svg = doc.documentElement;
        const swap = (query, markup) => {
            const node = svg.querySelector(query);
            if (!node || !markup) return;
            const part = new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg"><g>' + markup + '</g></svg>', 'image/svg+xml').documentElement.firstChild;
            node.replaceChildren(...[...part.childNodes].map(n => doc.importNode(n, true)));
        };
        if (mood !== 'ngau') svg.querySelector('#kinh,.de-kinh')?.remove();
        swap('#mat,.de-mat', eyes[mood]);
        swap('#mieng,.de-mieng', mouths[mood]);
        return svg;
    }
    async function face(holder, mood = 'vui') {
        if (holder.dataset.mood === mood) return;
        holder.dataset.mood = mood;
        const source = await loadArt();
        if (holder.dataset.mood !== mood) return;
        if (!source) { holder.replaceChildren(Object.assign(new Image(), { src: 'art/de-dau.svg', alt: '' })); return; }
        const svg = document.importNode(portrait(source, mood), true);
        svg.setAttribute('aria-hidden', 'true');
        holder.replaceChildren(svg);
        if (!calm()) holder.animate?.([{ transform: 'scale(1.1,.88)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }

    // ---------- Họ hàng ----------
    const nguoi = {
        co: { ten: 'Cô Ba', goi: 'cô', ao: '#ff86a8', toc: '<path d="M46 98C34 30 166 30 154 98 160 58 128 60 100 60 72 60 40 58 46 98Z" fill="#2a1410"/><circle cx="100" cy="28" r="19" fill="#2a1410"/><path d="M116 20l14-10" stroke="#ffc629" stroke-width="7"/>', them: '<g fill="#ffc629"><circle cx="45" cy="118" r="7"/><circle cx="155" cy="118" r="7"/></g>', moi: '#d4201c' },
        chu: { ten: 'Chú Năm', goi: 'chú', ao: '#12704a', toc: '<path d="M46 92C40 34 160 30 154 92 140 70 118 74 100 64 84 76 58 70 46 92Z" fill="#2a1410"/>', them: '<path d="M54 60H146" stroke-width="6"/><path d="M60 56h32q0 22-17 22-15 0-15-22zM108 56h32q0 22-15 22-17 0-17-22z" fill="#1d4f91"/>', moi: '#8c0f14' },
        bac: { ten: 'Bác Cả', goi: 'bác', ao: '#1d4f91', toc: '<path d="M38 74C44 22 150 14 162 66 166 82 42 88 38 74Z" fill="#6b4a3a"/><path d="M98 26v-10"/>', them: '<path d="M100 128C88 120 72 124 64 136 78 142 92 140 100 134 108 140 122 142 136 136 128 124 112 120 100 128Z" fill="#fffaf0"/>', moi: '#8c0f14' },
        ba: { ten: 'Bà Tám', goi: 'bà', ao: '#8c4a9c', toc: '<path d="M44 98C36 36 164 36 156 98 146 66 122 62 100 62 78 62 54 66 44 98Z" fill="#fffaf0"/><path d="M48 66C70 30 130 30 152 66 124 46 76 46 48 66Z" fill="#d4201c"/>', them: '<g stroke-width="5"><circle cx="76" cy="104" r="18"/><circle cx="124" cy="104" r="18"/><path d="M94 102q6-5 12 0"/></g>', moi: '#d4201c' }
    };
    function drawPerson(key, mood) {
        const p = nguoi[key];
        const eye = { hoi: '<circle cx="78" cy="104" r="5" fill="#2a1410"/><circle cx="126" cy="104" r="5" fill="#2a1410"/><path d="M66 88q10-8 22-3M114 82q12-6 22 5"/>', ung: '<path d="M68 107q9-13 18 0M114 107q9-13 18 0"/>', gat: '<circle cx="78" cy="106" r="5" fill="#2a1410"/><circle cx="124" cy="106" r="5" fill="#2a1410"/><path d="M64 86l24 9M138 86l-24 9"/>' }[mood];
        const mouth = { hoi: '<path d="M84 143q18 10 32-5" stroke-width="7"/>', ung: '<path d="M78 138q22 10 44 0-4 23-22 23t-22-23z" fill="' + p.moi + '"/>', gat: '<path d="M84 152q16-12 32 0" stroke-width="7"/>' }[mood];
        return '<svg viewBox="0 0 200 220" aria-hidden="true" fill="none" stroke="#2a1410" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M12 222C14 184 60 170 100 170S186 184 188 222Z" fill="' + p.ao + '"/><path d="M80 160v16q20 20 40 0v-16" fill="#ffd3b0"/>' +
            '<path d="M48 96C48 58 152 58 152 96 154 140 130 168 100 168S46 140 48 96Z" fill="#ffd3b0"/><g fill="#ff86a8" stroke="none"><circle cx="64" cy="128" r="9"/><circle cx="136" cy="128" r="9"/></g>' +
            p.toc + eye + '<path d="M100 108q-9 14 2 14"/>' + mouth + p.them + '</svg>';
    }

    // ---------- Khung hộp thoại ----------
    const tabs = { chat: 'Hỏi Dê Lộc', hohang: 'Đấu trí họ hàng', chiso: 'Chỉ số Tết', ve: 'Vè Tết' };
    const me = { name: '', phe: 0, vi: 0 };
    let dialog, playing = 0;

    function build() {
        if (dialog) return;
        dialog = make('dialog', 'dl-hop');
        dialog.id = 'dl-hop';
        dialog.setAttribute('aria-labelledby', 'dl-ten');
        // Chỉ có nhãn cố định trong khối này. Lời người dùng luôn đi qua textContent.
        dialog.innerHTML = `
            <header class="dl-dau">
                <button type="button" class="dl-mat" id="dl-mat" aria-label="Chọc Dê Lộc"></button>
                <h2 id="dl-ten" tabindex="-1" autofocus></h2>
                <button type="button" class="btn btn-icon" id="dl-dong" aria-label="Đóng"><svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M4 16 16 4"/></svg></button>
            </header>
            <nav class="dl-tab" aria-label="Các trò của Dê Lộc">${Object.entries(tabs).map(([k, t]) => `<button type="button" data-dl-tab="${k}">${t}</button>`).join('')}</nav>
            <section id="dl-p-chat" class="dl-chat">
                <div id="dl-loi" role="log" aria-live="polite" tabindex="0" aria-label="Lời trò chuyện"></div>
                <div class="dl-goi" id="dl-goi" role="group" aria-label="Câu gợi ý"></div>
                <form id="dl-hoi"><input class="input-field" id="dl-cau" maxlength="160" autocomplete="off" enterkeyhint="send" aria-label="Nhắn cho Dê Lộc" placeholder="Cô hỏi bao giờ cưới thì nói sao?"><button class="btn btn-red">Gửi</button></form>
                <p class="dl-nho">Dê trả lời ngay trên máy bạn. Tin nhắn không gửi đi đâu và mất khi tải lại trang.</p>
            </section>
            <section id="dl-p-hohang" class="dl-tro" hidden></section>
            <section id="dl-p-chiso" class="dl-tro" hidden></section>
            <section id="dl-p-ve" class="dl-tro" hidden></section>`;
        document.body.append(dialog);
        el('dong').onclick = () => dialog.close();
        dialog.addEventListener('close', stopVe);
        dialog.addEventListener('click', e => {
            const r = dialog.getBoundingClientRect();
            if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
        });
        dialog.querySelectorAll('[data-dl-tab]').forEach(b => { b.onclick = () => show(b.dataset.dlTab); });
        el('mat').onclick = poke;
        el('hoi').onsubmit = e => {
            e.preventDefault();
            const text = el('cau').value.trim();
            if (!text) return el('cau').focus();
            el('cau').value = '';
            ask(text);
        };
        chips(['Cô hỏi bao giờ cưới', 'Chia 500k cho 6 cháu', 'Giao nhiệm vụ cho mình', 'Chúc sếp hài hước', 'Bói cho mình', 'Mấy ngày nữa Tết?', 'Kể chuyện cười']);
        say({ text: 'Beee! Dê Lộc trực Tết đây. Họ hàng hỏi xoáy, ví xẹp, bí lời chúc, cứ quăng cho Dê.', mood: 'vui' }, true);
    }
    let pokes = 0;
    function poke() {
        const lines = ['Nhột!', 'Beee! Đang búi khăn mà.', 'Chọc nữa là Dê ăn quất nhà bạn.', 'Bạn rảnh ghê. Đi làm công ty không, Dê xin cho?', 'Rồi rồi, chịu thua. Mừng tuổi bạn một tiếng be: BEEEE!'];
        const mood = ['cuoi', 'soc', 'nghi', 'ngau', 'cuoi'][pokes % 5];
        bleat();
        if (el('p-chat').hidden) face(el('mat'), mood); else say({ text: lines[pokes % 5], mood }, true);
        pokes++;
    }
    function bleat() {
        if (typeof Sound === 'undefined' || !document.getElementById('game-sound')?.checked || !Sound.init()) return;
        const c = Sound.ctx, n = c.currentTime, o = c.createOscillator(), wobble = c.createOscillator(), depth = c.createGain(), f = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(330, n); o.frequency.linearRampToValueAtTime(270, n + .55);
        wobble.frequency.value = 13; depth.gain.value = 26; wobble.connect(depth).connect(o.frequency);
        f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 1.2;
        g.gain.setValueAtTime(.001, n); g.gain.linearRampToValueAtTime(.16, n + .05); g.gain.exponentialRampToValueAtTime(.001, n + .6);
        o.connect(f).connect(g).connect(c.destination); o.start(n); wobble.start(n); o.stop(n + .62); wobble.stop(n + .62);
    }
    function show(tab) {
        stopVe();
        for (const key of Object.keys(tabs)) el('p-' + key).hidden = key !== tab;
        dialog.querySelectorAll('[data-dl-tab]').forEach(b => {
            if (b.dataset.dlTab === tab) { b.setAttribute('aria-current', 'page'); b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
            else b.removeAttribute('aria-current');
        });
        el('ten').textContent = tabs[tab];
        dialog.dataset.tab = tab;
        if (tab === 'chat') face(el('mat'), el('mat').dataset.mood || 'vui');
        if (tab === 'hohang' && !game) startScreen();
        if (tab === 'chiso') formScreen('chiso');
        if (tab === 've') formScreen('ve');
    }
    function open(tab = 'chat') {
        build();
        document.querySelectorAll('dialog[open]').forEach(d => { if (d !== dialog) d.close(); });
        if (!dialog.open) dialog.showModal();
        show(Object.hasOwn(tabs, tab) ? tab : 'chat');
        if (tab === 'chat' && matchMedia('(hover:hover)').matches) el('cau').focus();
    }

    // ---------- Trò chuyện ----------
    let turn = 0;
    function chips(list) { el('goi').replaceChildren(...list.map(t => button(t, 'dl-chip', () => ask(t)))); }
    function bubble(cls, text) {
        const node = make('p', 'dl-bong ' + cls, text);
        el('loi').append(node);
        while (el('loi').childElementCount > 60) el('loi').firstElementChild.remove();
        el('loi').scrollTop = el('loi').scrollHeight;
        return node;
    }
    function ask(text) { bubble('dl-ban', text); say(DeLocBrain.answer(text)); }
    async function say(reply, now) {
        const mine = ++turn;
        el('loi').querySelectorAll('.dl-viec').forEach(n => n.remove());
        if (!now && !calm()) {
            el('loi').querySelector('.dl-nghi')?.remove();
            const dots = bubble('dl-de dl-nghi', '…');
            await new Promise(r => setTimeout(r, 380 + Math.min(500, reply.text.length * 4)));
            dots.remove();
        }
        bubble('dl-de' + (reply.serious ? ' dl-that' : ''), reply.text);
        if (mine !== turn) return;
        face(el('mat'), reply.mood);
        const tasks = make('div', 'dl-viec');
        const add = (label, fn) => tasks.append(button(label, 'btn btn-sm', fn));
        for (const number of reply.calls || []) {
            const link = make('a', 'btn btn-sm btn-red', { 111: 'Gọi 111', 113: 'Gọi 113', 115: 'Gọi 115', '0963061414': 'Gọi Ngày Mai 096 306 1414' }[number]);
            link.href = 'tel:' + number; tasks.append(link);
        }
        if (reply.draft) {
            if (['wish', 'couplet'].includes(reply.draft.kind)) add('Đưa vào thiệp', () => toCard(reply.draft));
            const copyButton = button('Sao chép', 'btn btn-sm', () => copy(reply.text, copyButton));
            tasks.append(copyButton);
        }
        if (reply.name) me.name = reply.name;
        if (reply.open) add({ hohang: 'Vào phòng tập', chiso: 'Xem Chỉ số Tết', ve: 'Làm vè luôn' }[reply.open], () => show(reply.open));
        if (reply.again) add(reply.again, () => ask('Câu khác đi'));
        if (reply.serious) chips([]);
        else if (reply.unsure || !el('goi').childElementCount) chips(['Dê làm được gì?', 'Chú hỏi lương', 'Câu thả thính Tết', 'Giao nhiệm vụ cho mình', 'Kể chuyện cười']);
        if (tasks.childElementCount) { el('loi').append(tasks); el('loi').scrollTop = el('loi').scrollHeight; }
    }
    function toCard(draft) {
        dialog.close();
        const to = document.getElementById('card-recipient'), who = TetAI.recipient(draft);
        if (who) to.value = who;
        document.getElementById('card-message').value = draft.text;
        Tet.open('card');
    }
    async function copy(text, target) {
        const label = target.textContent;
        try { await navigator.clipboard.writeText(text); target.textContent = 'Đã sao chép'; }
        catch { target.textContent = 'Máy chặn sao chép'; }
        setTimeout(() => { target.textContent = label; }, 1600);
    }
    async function share(text, target) {
        if (navigator.share) {
            try { return await navigator.share({ text }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        copy(text, target);
    }

    // ---------- Đấu trí họ hàng ----------
    const roles = [['Đang đi học', ['diem', 'sosanh', 'diem', 'can', 'sosanh']], ['Đang đi làm', ['cuoi', 'luong', 'can', 'nha', 'sosanh', 'viec']], ['Đã lập gia đình', ['con', 'luong', 'nha', 'can', 'sosanh', 'viec']]];
    const speaker = { cuoi: 'co', luong: 'chu', nha: 'chu', viec: 'chu', con: 'ba', can: 'bac', diem: 'bac', sosanh: 'bac' };
    let game = null;
    const best = {
        get() { try { return Number(localStorage.getItem('lixi-deloc-best')) || 0; } catch { return 0; } },
        set(n) { try { localStorage.setItem('lixi-deloc-best', String(n)); } catch { /* Máy chặn lưu trữ */ } }
    };
    const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function person(key, mood) { const box = make('div', 'dl-nguoi'); box.innerHTML = drawPerson(key, mood); return box; }
    function startScreen() {
        game = null;
        face(el('mat'), 'ngau');
        const box = el('p-hohang'), line = make('div', 'dl-doi');
        line.append(...Object.keys(nguoi).map(k => person(k, 'hoi')));
        const choices = make('div', 'dl-cot');
        roles.forEach(([label, topics]) => choices.append(button(label, 'btn btn-block', () => begin(topics))));
        box.replaceChildren(line, make('p', 'dl-lon', 'Năm câu hỏi xoáy đang chờ bạn ở phòng khách.'),
            make('p', '', 'Gõ câu đáp của riêng bạn. Dê chấm điểm lễ phép, độ hài và cú lái. Bạn đang là ai?'), choices);
        if (best.get()) box.append(make('p', 'dl-nho', 'Kỷ lục trên máy này: ' + best.get() + ' điểm'));
    }
    function begin(topics) {
        const asked = {};
        game = { round: 0, scores: [], used: [], list: (topics[0] === 'diem' ? topics : shuffle(topics)).slice(0, 5).map(id => {
            const topic = DeLocBrain.hoHang.find(t => t.id === id);
            asked[id] ||= shuffle(topic.asks);
            return { topic, ask: asked[id].pop(), who: speaker[id] };
        }) };
        round();
    }
    function progress() {
        const bar = make('ol', 'dl-vong');
        bar.setAttribute('aria-label', 'Câu ' + Math.min(5, game.round + 1) + ' trên 5');
        for (let i = 0; i < 5; i++) {
            const dot = make('li', i === game.round ? 'dang' : '', game.scores[i] ?? '');
            bar.append(dot);
        }
        return bar;
    }
    function round() {
        const { topic, ask: question, who } = game.list[game.round], box = el('p-hohang'), p = nguoi[who];
        face(el('mat'), 'nghi');
        const scene = make('div', 'dl-canh'), talk = make('div', 'dl-noi');
        talk.append(make('b', '', p.ten), make('p', '', question));
        scene.append(person(who, 'hoi'), talk);
        const form = make('form', 'dl-dap'), input = make('textarea', 'input-field');
        input.rows = 2; input.maxLength = 200; input.placeholder = 'Dạ…'; input.setAttribute('aria-label', 'Câu đáp của bạn'); input.enterKeyHint = 'send';
        input.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } };
        const row = make('div', 'dl-hang'), hint = button('Dê mớm lời', 'btn', () => {
            hint.remove();
            const list = make('div', 'dl-mom');
            list.append(...shuffle(topic.replies).slice(0, 3).map(t => button(t, '', () => { input.value = t; input.focus(); })));
            form.append(make('p', 'dl-nho', 'Dùng y nguyên chỉ được tối đa 60 điểm. Sửa lại cho ra chất của bạn nhé.'), list);
        });
        const send = make('button', 'btn btn-red', 'Đáp lời');
        row.append(hint, send); form.append(input, row);
        form.onsubmit = e => { e.preventDefault(); if (input.value.trim()) reply(input.value.trim()); else input.focus(); };
        box.replaceChildren(progress(), scene, form);
        dialog.scrollTop = 0;
        if (matchMedia('(hover:hover)').matches) input.focus();
        else if (game.round) scene.scrollIntoView({ block: 'nearest' });
    }
    function reply(text) {
        const { topic, who } = game.list[game.round], p = nguoi[who];
        const result = DeLocBrain.judge(text, topic.id, p.goi, game.used);
        if (topic.replies.includes(text) && result.score > 60) { result.score = 60; result.line = 'Bài mẫu của Dê, an toàn đấy. Thêm chất riêng của bạn thì mới ăn điểm cao.'; }
        game.used.push(text); game.scores.push(result.score);
        const good = result.score >= 70, bad = result.score < 35, box = el('p-hohang');
        face(el('mat'), good ? 'cuoi' : bad ? 'soc' : 'vui');
        sound(good ? 'win' : bad ? 'error' : 'flip');
        const scene = make('div', 'dl-canh'), said = make('div', 'dl-noi dl-noi-ban');
        said.append(make('b', '', 'Bạn'), make('p', '', text));
        scene.append(person(who, good ? 'ung' : bad ? 'gat' : 'hoi'), said);
        const verdict = make('div', 'dl-cham'), stamp = make('strong', 'dl-dau-diem', result.score), words = make('div');
        stamp.append(make('small', '', 'điểm'));
        words.append(make('p', '', result.line));
        if (result.flags.length) { const list = make('ul'); list.append(...result.flags.map(f => make('li', '', f))); words.append(list); }
        verdict.append(stamp, words); verdict.setAttribute('role', 'status');
        const next = button(game.round < 4 ? 'Câu tiếp theo' : 'Xem kết quả', 'btn btn-red btn-block', () => { game.round++; game.round < 5 ? round() : ending(); });
        box.replaceChildren(progress(), scene, verdict, next);
        next.focus({ preventScroll: true });
        next.scrollIntoView({ block: 'nearest' });
    }
    function ending() {
        const average = Math.round(game.scores.reduce((a, b) => a + b, 0) / 5), old = best.get(), box = el('p-hohang');
        const [title, detail] = DeLocBrain.danhHieu(average), record = average > old;
        if (record) best.set(average);
        const scores = progress();
        game = null;
        face(el('mat'), average >= 70 ? 'ngau' : average >= 35 ? 'cuoi' : 'soc');
        sound(average >= 70 ? 'bigwin' : 'win');
        const line = make('div', 'dl-doi');
        line.append(...Object.keys(nguoi).map(k => person(k, average >= 52 ? 'ung' : average >= 30 ? 'hoi' : 'gat')));
        const row = make('div', 'dl-hang'), send = button('Khoe với bạn bè', 'btn', () => share('Mình được ' + average + ' điểm Đấu trí họ hàng, danh hiệu “' + title + '”. Chan đê bạn đỡ được 5 câu hỏi xoáy của cô dì chú bác! ' + location.origin, send));
        row.append(button('Chơi ván nữa', 'btn btn-red', startScreen), send);
        const head = make('h3', 'dl-danh', title); head.tabIndex = -1;
        box.replaceChildren(scores, line, head, make('p', 'dl-lon', average + ' điểm. ' + detail),
            make('p', 'dl-nho', record && old ? 'Phá kỷ lục cũ ' + old + ' điểm!' : 'Kỷ lục trên máy này: ' + Math.max(old, average) + ' điểm'), row);
        dialog.scrollTop = 0; head.focus({ preventScroll: true });
    }

    // ---------- Chỉ số Tết và vè: chung một phiếu ----------
    function choice(label, list, key) {
        const set = make('fieldset', 'dl-chon'); set.append(make('legend', '', label));
        list.forEach((item, i) => {
            const wrap = make('label'), input = make('input');
            input.type = 'radio'; input.name = 'dl-' + key; input.value = i; input.checked = me[key] === i;
            input.onchange = () => { me[key] = i; };
            wrap.append(input, make('span', '', item.ten)); set.append(wrap);
        });
        return set;
    }
    function formScreen(kind) {
        face(el('mat'), 'vui');
        const box = el('p-' + kind), form = make('form', 'dl-phieu'), label = make('label', 'dl-ten-ban', 'Tên hoặc biệt danh'), name = make('input', 'input-field');
        name.maxLength = 24; name.value = me.name; name.autocomplete = 'off'; name.placeholder = 'VD: Tí Còi'; name.oninput = () => { me.name = name.value; };
        label.append(name);
        const send = make('button', 'btn btn-red btn-block', kind === 've' ? 'Làm vè cho mình' : 'Đo chỉ số Tết');
        form.append(label, choice('Mùng Một bạn thường', DeLocBrain.phe, 'phe'), choice('Tiền lì xì với bạn', DeLocBrain.vi, 'vi'), send);
        form.onsubmit = e => { e.preventDefault(); if (!me.name.trim()) return name.focus(); kind === 've' ? veScreen() : cardScreen(); };
        box.replaceChildren(make('p', 'dl-lon', kind === 've' ? 'Cho Dê cái tên, Dê gõ mõ thành bài vè.' : 'Đo sức chứa bánh chưng, độ dính giường và khả năng kháng họ hàng.'), form);
        dialog.scrollTop = 0;
    }
    async function cardScreen() {
        const data = DeLocBrain.chiSo(me.name, me.phe, me.vi), box = el('p-chiso');
        const canvas = make('canvas', 'dl-the'); canvas.width = 1080; canvas.height = 1350;
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', data.name + ', ' + data.title + ', ' + data.sub + '. ' + data.stats.map(([k, n]) => k + ' ' + n).join(', ') + '. Tuyệt chiêu: ' + data.skill + '. Điểm yếu: ' + data.weak + '. Nhiệm vụ mùng Một: ' + data.quest);
        const row = make('div', 'dl-hang');
        row.append(button('Tải ảnh', 'btn btn-red', () => save(canvas, false)));
        if (navigator.share && navigator.canShare) row.append(button('Chia sẻ', 'btn', () => save(canvas, true)));
        row.append(button('Nghe vè về mình', 'btn', () => { show('ve'); veScreen(); }), button('Đo người khác', 'btn', () => { me.name = ''; formScreen('chiso'); }));
        box.replaceChildren(canvas, row);
        dialog.scrollTop = 0;
        face(el('mat'), 'ngau'); sound('drum');
        await paint(canvas, data);
    }
    async function paint(canvas, data) {
        const c = canvas.getContext('2d'), ink = '#2a1410';
        const [source] = await Promise.all([loadArt(), document.fonts?.load('60px "Dela Gothic One"', data.name + data.title), document.fonts?.load('600 34px "Be Vietnam Pro"', data.skill)]).catch(() => ['']);
        let goat;
        if (source) {
            const svg = portrait(source, ['cuoi', 'thuong', 'ngau', 'soc'][me.phe]);
            svg.setAttribute('width', 508); svg.setAttribute('height', 480);
            goat = new Image(); goat.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
            await goat.decode().catch(() => { goat = null; });
        }
        const head = size => size + 'px "Dela Gothic One", sans-serif', body = (size, w = 600) => w + ' ' + size + 'px "Be Vietnam Pro", sans-serif';
        const box = (x, y, w, h, r, fill) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.lineWidth = 7; c.strokeStyle = ink; c.stroke(); };
        const color = [['#d4201c', '#ffc629'], ['#1d4f91', '#ff86a8'], ['#12704a', '#ffc629'], ['#ff86a8', '#d4201c']][me.phe];
        c.fillStyle = color[0]; c.fillRect(0, 0, 1080, 1350);
        // Tia nắng kiểu tranh in gỗ sau đầu dê
        c.save(); c.translate(540, 285); c.fillStyle = color[1]; c.globalAlpha = .9;
        for (let i = 0; i < 18; i++) { c.rotate(Math.PI / 9); c.beginPath(); c.moveTo(0, 0); c.lineTo(-70, -900); c.lineTo(70, -900); c.fill(); }
        c.restore();
        if (goat) c.drawImage(goat, 335, 40, 410, 388);
        c.fillStyle = ink; c.beginPath(); c.roundRect(50, 422, 980, 888, 38); c.fill();
        box(50, 408, 980, 888, 38, '#fffaf0');
        c.textAlign = 'center'; c.fillStyle = ink; c.textBaseline = 'alphabetic';
        const fit = (text, y, size, width, font) => { do { c.font = font(size); size -= 2; } while (c.measureText(text).width > width && size > 18); c.fillText(text, 540, y); };
        fit(data.name, 482, 44, 880, body); c.fillStyle = '#d4201c'; fit(data.title, 562, 70, 890, head); c.fillStyle = ink; fit(data.sub, 614, 36, 880, body);
        data.stats.forEach(([label, n], i) => {
            const y = 640 + i * 76;
            c.textAlign = 'left'; c.font = body(29); c.fillStyle = ink; c.fillText(label, 100, y + 26);
            c.textAlign = 'right'; c.font = head(32); c.fillText(n, 980, y + 28);
            c.beginPath(); c.roundRect(100, y + 38, 880, 22, 11); c.fillStyle = '#ffe9c2'; c.fill();
            c.save(); c.clip(); c.fillStyle = ['#d4201c', '#1d4f91', '#12704a', '#ffb800', '#ff86a8'][i]; c.fillRect(100, y + 38, 880 * n / 100, 22); c.restore();
            c.beginPath(); c.roundRect(100, y + 38, 880, 22, 11); c.lineWidth = 4; c.stroke();
        });
        c.textAlign = 'left';
        [['Tuyệt chiêu', data.skill], ['Điểm yếu', data.weak], ['Nhiệm vụ mùng Một', data.quest]].forEach(([k, v], i) => {
            const y = 1058 + i * 64;
            c.fillStyle = '#d4201c'; c.font = body(25, 700); c.fillText(k, 100, y);
            c.fillStyle = ink; let size = 29; do { c.font = body(size); size--; } while (c.measureText(v).width > 880); c.fillText(v, 100, y + 33);
        });
        c.textAlign = 'center'; c.font = body(24); c.fillStyle = '#6b4a3a'; c.fillText('Dê Lộc đo vui Tết Đinh Mùi 2027 | ' + location.host, 540, 1274);
    }
    async function save(canvas, sharing) {
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        if (!blob) return;
        const file = new File([blob], 'chi-so-tet.png', { type: 'image/png' });
        if (sharing && navigator.canShare({ files: [file] })) {
            try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        const link = make('a'); link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }

    // Chỉ dùng giọng đọc cài sẵn trên máy, để tên người chơi không gửi tới dịch vụ nào.
    const voice = () => window.speechSynthesis?.getVoices().find(v => /^vi/i.test(v.lang) && v.localService);
    function stopVe() { playing++; window.speechSynthesis?.cancel(); }
    function beat(strong, at) {
        if (typeof Sound === 'undefined' || !document.getElementById('game-sound')?.checked || !Sound.init()) return;
        const c = Sound.ctx, n = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
        o.type = strong ? 'sine' : 'triangle';
        o.frequency.setValueAtTime(strong ? 170 : 900, n); o.frequency.exponentialRampToValueAtTime(strong ? 55 : 620, n + (strong ? .16 : .04));
        g.gain.setValueAtTime(strong ? .34 : .1, n); g.gain.exponentialRampToValueAtTime(.001, n + (strong ? .22 : .07));
        o.connect(g).connect(c.destination); o.start(n); o.stop(n + .24);
    }
    function veScreen() {
        stopVe();
        const lines = DeLocBrain.ve(me.name, me.phe, me.vi), box = el('p-ve'), poem = make('div', 'dl-bai');
        lines.forEach(t => poem.append(make('p', '', t)));
        const row = make('div', 'dl-hang');
        const play = button('Gõ mõ đọc vè', 'btn btn-red', async () => {
            if (play.dataset.on) return stopVe();
            const mine = ++playing, reader = voice();
            play.dataset.on = '1'; play.textContent = 'Dừng'; face(el('mat'), 'cuoi');
            for (const [i, p] of [...poem.children].entries()) {
                if (mine !== playing) break;
                p.className = 'dang'; p.scrollIntoView({ block: 'nearest' });
                [0, .3, .6, .9].forEach((t, k) => beat(k % 2 === 0, t));
                const spoken = reader && new Promise(done => {
                    const u = new SpeechSynthesisUtterance(lines[i]);
                    u.voice = reader; u.lang = 'vi-VN'; u.rate = 1.1; u.pitch = 1.3; u.onend = u.onerror = done; setTimeout(done, 4000);
                    speechSynthesis.speak(u);
                });
                await Promise.all([spoken, new Promise(r => setTimeout(r, 1200))]);
                p.className = '';
            }
            delete play.dataset.on; play.textContent = 'Gõ mõ đọc vè';
        });
        const send = button('Chia sẻ', 'btn', () => share(lines.join('\n'), send));
        row.append(play, button('Bài khác', 'btn', veScreen), send, button('Đổi tên', 'btn', () => { stopVe(); formScreen('ve'); }));
        box.replaceChildren(poem, row);
        dialog.scrollTop = 0;
    }

    // ---------- Dê ở ngoài hộp thoại ----------
    function commentary() {
        const screen = document.getElementById('screen-result'), message = document.getElementById('result-message');
        if (!screen || !message) return;
        const box = make('div', 'dl-binh'), head = make('span', 'dl-mat'), text = make('p');
        box.append(head, text); box.hidden = true; message.after(box);
        let shown = false;
        new MutationObserver(() => {
            const open = screen.classList.contains('active') && screen.classList.contains('is-open');
            if (open === shown) return;
            shown = open; box.hidden = true;
            if (!open || typeof Reveal === 'undefined' || !Reveal.prize) return;
            const line = DeLocBrain.comment(Reveal.kind, PrizeLook.money(Reveal.prize));
            if (!line) return;
            text.textContent = line; box.hidden = false;
            face(head, { big: 'soc', money: 'cuoi', luck: 'thuong', extra: 'ngau', gift: 'nghi' }[Reveal.kind]);
        }).observe(screen, { attributes: true, attributeFilter: ['class'] });
    }
    function floating() {
        const home = document.getElementById('screen-home'), first = document.getElementById('de-loc') || home?.firstElementChild;
        if (!first || !window.IntersectionObserver) return;
        const node = button('', 'dl-noi-goc', () => open('chat'));
        node.setAttribute('aria-label', 'Hỏi Dê Lộc'); node.hidden = true;
        document.body.append(node);
        // Khi rời trang chủ, phần đầu trang có kích thước 0 nên nút cũng ẩn theo.
        new IntersectionObserver(([entry]) => {
            node.hidden = entry.isIntersecting || !home.classList.contains('active');
            if (!node.hidden) face(node, 'vui');
        }, { rootMargin: '-160px 0px 0px' }).observe(first);
        new MutationObserver(() => { if (!home.classList.contains('active')) node.hidden = true; }).observe(home, { attributes: true, attributeFilter: ['class'] });
    }
    function init() {
        document.addEventListener('click', e => {
            const target = e.target.closest?.('[data-deloc]');
            if (target) open(target.dataset.deloc);
        });
        commentary(); floating();
        window.speechSynthesis?.getVoices(); // Một số trình duyệt nạp danh sách giọng sau lần gọi đầu
    }
    init();
    return { open };
})();
