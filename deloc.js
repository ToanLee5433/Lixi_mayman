// Dê Lộc: linh vật biết trò chuyện. Mở bằng nút data-deloc="chat | hohang | chiso | ve".
// Lời người dùng gõ không được lưu. Khi AI đám mây (ai-may.js) đang dùng được thì lời gõ được gửi tới máy chủ AI của web.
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
    const heads = { ngau: 'cool', soc: 'soc', nghi: 'nghi', thuong: 'thuong' };
    const headOf = mood => /* để vẽ lên thiệp */ Object.assign(new Image(300, 267), { src: 'art/3d/dau-' + (heads[mood] || 'vui') + '.webp?v=gam1', alt: '' });
    function face(holder, mood = 'vui') {
        if (holder.dataset.mood === mood) return;
        holder.dataset.mood = mood;
        holder.innerHTML = '<img src="art/3d/dau-' + (heads[mood] || 'vui') + '.webp?v=gam1" width="300" height="267" alt="">';
        if (!calm()) holder.animate?.([{ transform: 'scale(1.1,.88)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }], { duration: 300, easing: 'ease-out' });
    }

    // ---------- Họ hàng ----------
    const nguoi = {
        co: { ten: 'Cô Ba', goi: 'cô' }, chu: { ten: 'Chú Năm', goi: 'chú' },
        bac: { ten: 'Bác Cả', goi: 'bác' }, ba: { ten: 'Bà Tám', goi: 'bà' }
    };
    const drawPerson = (key, mood) => '<img src="art/3d/n-' + key + '-' + mood + '.webp?v=tro1" width="240" height="264" alt="">';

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
                <form id="dl-hoi"><input class="input-field" id="dl-cau" maxlength="160" autocomplete="off" enterkeyhint="send" aria-label="Nhắn cho Dê Lộc" placeholder="Nhắn cho Dê…"><button class="btn btn-red">Gửi</button></form>
                
            </section>
            <section id="dl-p-hohang" class="dl-tro" hidden></section>
            <section id="dl-p-chiso" class="dl-tro" hidden></section>
            <section id="dl-p-ve" class="dl-tro" hidden></section>`;
        const bao = AiMay.dong('Dê đang trả lời ngay trên máy bạn, tin nhắn không gửi đi đâu.');
        bao.className = 'dl-nho';
        dialog.querySelector('#dl-p-chat').append(bao);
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
    const bleat = () => { sound('be'); Vfx.burst(el('mat'), 'not', { n: 5 }); };
    function show(tab) {
        stopVe();
        // Chuyện trò giờ ở trợ lý chú dê (troly.js); hộp này giữ các trò.
        if (tab === 'chat' && typeof TroLy !== 'undefined') { dialog.close(); return TroLy.open(); }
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
        if (tab === 'chat' && typeof TroLy !== 'undefined') return TroLy.open();
        build();
        document.querySelectorAll('dialog[open]').forEach(d => { if (d !== dialog) d.close(); });
        if (!dialog.open) dialog.showModal();
        show(Object.hasOwn(tabs, tab) ? tab : 'chat');
        // Sau show(): vào từ Xưởng chữ thì tên hộp là "Xưởng chữ", không phải tên trò.
        if (typeof XuongChu !== 'undefined') XuongChu.gan(dialog, tab === 've' ? 've' : null, dialog.querySelector('.dl-dau'));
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
    // Lời kêu cứu, phép tính, ngày tháng và chuyện lừa đảo luôn do máy trả lời. Còn lại mới hỏi Gemini.
    const lich = [];
    let cho = 0;
    async function ask(text) {
        bubble('dl-ban', text);
        const local = DeLocBrain.answer(text), mine = ++cho;
        if (local.serious || local.chac || !AiMay.bat() || AiMay.riengTu(text)) return say(local);
        const dots = bubble('dl-de dl-nghi', '…');
        const ai = await AiMay.hoi('de', [...lich, { vai: 'user', chu: text.slice(0, 600) }]);
        dots.remove();
        if (mine !== cho) return; // người dùng đã hỏi câu khác
        const chu = sach(ai?.traLoi, 600);
        if (ai?.khanCap) return say(DeLocBrain.serious('muốn tự tử'), true);
        // Mất mạng, hết lượt hay máy chủ bận thì không báo lỗi: trả lời tạm trên máy, có nói rõ và lần sau tự gọi lại AI mạnh.
        if (!chu) return say({ ...local, text: local.text + (navigator.onLine === false ? ' (Đang mất mạng nên Dê trả lời tạm, có mạng là Dê thông minh lại ngay.)' : AiMay.hetLuot() ? ' (Hôm nay bạn hỏi Dê đủ lượt rồi, mai Dê trả lời bản xịn tiếp nhé.)' : ' (Dê trả lời tạm thôi, lát hỏi lại để nghe bản xịn nhé.)') }, true);
        lich.push({ vai: 'user', chu: text.slice(0, 600) }, { vai: 'model', chu });
        lich.splice(0, lich.length - 12);
        const reply = { text: chu, mood: ai.net, open: local.open, name: local.name, again: 'Nói thêm đi' };
        // Bài viết để đưa vào thiệp thì phải đủ ngắn
        if (local.draft && chu.length <= 136) reply.draft = { ...local.draft, text: chu };
        say(reply, true);
    }
    const sach = (s, max) => typeof s === 'string' ? s.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e*_#`]/g, '').trim().slice(0, max) : '';
    async function say(reply, now) {
        const mine = ++turn;
        el('loi').querySelectorAll('.dl-viec').forEach(n => n.remove());
        if (!now && !calm()) {
            el('loi').querySelector('.dl-nghi')?.remove();
            const dots = bubble('dl-de dl-nghi', '…');
            await new Promise(r => setTimeout(r, 380 + Math.min(500, reply.text.length * 4)));
            dots.remove();
        }
        const said = bubble('dl-de' + (reply.serious ? ' dl-that' : ''), reply.text);
        if (!now && !reply.serious) { // nút chép nằm ngay trong bong bóng, khỏi nhầm với câu gợi ý bên dưới
            const copyButton = button('Sao chép', 'dl-chep', () => copy(reply.text, copyButton));
            said.append(copyButton);
            el('loi').scrollTop = el('loi').scrollHeight;
        }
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
        }
        if (reply.name) me.name = reply.name;
        if (reply.open) add({ hohang: 'Vào phòng tập', chiso: 'Xem Chỉ số Tết', ve: 'Làm vè luôn' }[reply.open], () => show(reply.open));
        // Nút này chỉ hiện khi trò Gộp quả của Hội xuân có trên trang.
        const fruit = reply.game && document.querySelector('[data-hoi="gopqua"]');
        if (fruit) add('Chơi Gộp quả', () => { dialog.close(); fruit.click(); });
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
    async function khoeBang(canvas, text, target) {
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        const file = blob && new File([blob], 'bang-khen.png', { type: 'image/png' });
        if (file && navigator.canShare?.({ files: [file] })) {
            try { return await navigator.share({ files: [file], text }); } catch (e) { if (e.name === 'AbortError') return; }
        }
        share(text, target);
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
            make('p', '', 'Gõ câu đáp của riêng bạn. Dê chấm điểm lễ phép, độ hài và cú lái. Bạn đang là ai?'), choices,
            AiMay.dong('Dê đang chấm ngay trên máy bạn.'));
        if (best.get()) box.append(make('p', 'dl-nho', 'Kỷ lục trên máy này: ' + best.get() + ' điểm'));
    }
    function begin(topics) {
        const asked = {};
        game = { round: 0, scores: [], used: [], log: [], list: (topics[0] === 'diem' ? topics : shuffle(topics)).slice(0, 5).map(id => {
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
        row.append(hint, send);
        form.append(input, row, make('p', 'dl-nho', 'Khung dễ ăn điểm: “Dạ…”, thêm một câu đùa, rồi hỏi lại “còn ' + p.goi + ' thì sao ạ?”'));
        form.onsubmit = e => {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return input.focus();
            if (send.disabled) return;
            if (DeLocBrain.serious(text)) return urgent(form);
            cham(text, form);
        };
        box.replaceChildren(progress(), scene, form);
        dialog.scrollTop = 0;
        if (matchMedia('(hover:hover)').matches) input.focus();
        else if (game.round) scene.scrollIntoView({ block: 'nearest' });
    }
    async function cham(text, form) {
        const van = game, { topic, who, ask: cau } = van.list[van.round], p = nguoi[who];
        const local = DeLocBrain.judge(text, topic.id, p.goi, van.used);
        // Câu đáp lặp lại thì máy đã xử, khỏi tốn lượt Gemini
        if (!AiMay.bat() || AiMay.riengTu(text) || van.used.includes(text)) return reply(text, local);
        const nut = form.querySelector('.btn-red');
        nut.disabled = true; nut.textContent = p.ten + ' đang nghe…';
        const ai = await AiMay.hoi('cham', [{ vai: 'user', chu: JSON.stringify({ nguoiHoi: p.ten, cauHoi: cau, cauDap: text.slice(0, 300) }) }]);
        if (game !== van || !form.isConnected) return; // đã bỏ ván
        if (ai?.khanCap) { nut.disabled = false; nut.textContent = 'Đáp lời'; return urgent(form); }
        if (!ai || !Number.isFinite(ai.diem) || !sach(ai.nhanXet, 200)) return reply(text, local);
        reply(text, { score: Math.max(0, Math.min(100, Math.round(ai.diem))), line: sach(ai.nhanXet, 200), flags: (ai.ghiNhan || []).slice(0, 4).map(f => sach(f, 24)).filter(Boolean), doLai: sach(ai.doLai, 200), mom: sach(ai.mom, 250) });
    }
    function urgent(form) {
        const help = DeLocBrain.serious('muốn tự tử'), box = make('div', 'dl-bong dl-de dl-that'), row = make('div', 'dl-viec');
        for (const n of help.calls) { const a = make('a', 'btn btn-sm btn-red', 'Gọi ' + n); a.href = 'tel:' + n; row.append(a); }
        box.setAttribute('role', 'alert'); box.append(make('p', '', help.text), row);
        form.querySelector('.dl-that')?.remove(); form.append(box); box.scrollIntoView({ block: 'nearest' });
    }
    function reply(text, result) {
        const { topic, who } = game.list[game.round], p = nguoi[who];
        if (topic.replies.includes(text) && result.score > 60) { result.score = 60; result.line = 'Bài mẫu của Dê, an toàn đấy. Thêm chất riêng của bạn thì mới ăn điểm cao.'; }
        game.used.push(text); game.scores.push(result.score);
        const others = DeLocBrain.hoHang.find(t => t.id === topic.id).replies.filter(t => t !== text);
        game.log.push({ ten: p.ten, hoi: game.list[game.round].ask, dap: text, result, mom: result.mom || shuffle(others)[0] });
        const good = result.score >= 70, bad = result.score < 35, box = el('p-hohang');
        face(el('mat'), good ? 'cuoi' : bad ? 'soc' : 'vui');
        sound(good ? 'win' : bad ? 'error' : 'flip');
        const scene = make('div', 'dl-canh'), said = make('div', 'dl-noi dl-noi-ban');
        said.append(make('b', '', 'Bạn'), make('p', '', text));
        scene.append(person(who, good ? 'ung' : bad ? 'gat' : 'hoi'), said);
        const from = el('mat'); if (good) { Vfx.burst(from, 'hoa', { n: 16 + result.score / 6 }); Vfx.burst(from, 'xu', { n: result.score / 6 }); } else if (bad) Vfx.shake(box, 8);
        const verdict = make('div', 'dl-cham'), stamp = make('strong', 'dl-dau-diem', result.score), words = make('div');
        stamp.append(make('small', '', 'điểm'));
        words.append(make('p', '', result.line));
        if (result.doLai) words.append(make('p', 'dl-vanlai', p.ten + ': “' + result.doLai + '”'));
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
        const [scores, detail2] = review(game.log);
        const hay = game.log.reduce((a, b) => b.result.score > a.result.score ? b : a); // câu đáp cao điểm nhất lên bằng khen
        game = null;
        face(el('mat'), average >= 70 ? 'ngau' : average >= 35 ? 'cuoi' : 'soc');
        Vfx.celebrate(average >= 70 ? 3 : average >= 35 ? 2 : 1, el('mat'));
        const line = make('div', 'dl-doi');
        line.append(...Object.keys(nguoi).map(k => person(k, average >= 52 ? 'ung' : average >= 30 ? 'hoi' : 'gat')));
        const row = make('div', 'dl-hang'), send = button('Khoe với bạn bè', 'btn', () => khoeBang(bang, 'Mình được ' + average + ' điểm Đấu trí họ hàng, danh hiệu “' + title + '”. Chan đê bạn đỡ được 5 câu hỏi xoáy của cô dì chú bác! ' + location.origin, send));
        row.append(button('Chơi ván nữa', 'btn btn-red', startScreen), send);
        const bang = make('canvas', 'dl-the'); bang.width = 1080; bang.height = 1350; bang.setAttribute('role', 'img');
        bang.setAttribute('aria-label', `Bằng khen: ${title}, điểm trung bình ${average}. Câu đáp hay nhất, ${hay.result.score} điểm: ${hay.dap}`);
        bang.onclick = () => App.zoom(bang, 'Bằng khen đấu trí');
        row.append(button('Tải bằng khen', 'btn', () => save(bang, false, 'bang-khen.png')), button('Xem ảnh lớn', 'btn', bang.onclick));
        const head = make('h3', 'dl-danh', title); head.tabIndex = -1;
        // Danh hiệu trước, rồi mới tới phần xem lại đang mở sẵn
        box.replaceChildren(line, head, make('p', 'dl-lon', 'Điểm trung bình ' + average + '. ' + detail),
            make('p', 'dl-nho', record && old ? 'Phá kỷ lục cũ ' + old + ' điểm!' : 'Kỷ lục trên máy này: ' + Math.max(old, average) + ' điểm'), bang, row,
            scores, make('p', 'dl-nho dl-mach', 'Đang mở câu thấp điểm nhất. Chạm câu khác để xem lại.'), detail2);
        dialog.scrollTop = 0; head.focus({ preventScroll: true });
        bangKhen(bang, title, average, hay).then(() => {
            if (!bang.isConnected) return;
            bang.animate?.(calm() ? [] : [{ scale: 1.12, rotate: '3deg', opacity: 0 }, { scale: .97, offset: .7, opacity: 1 }, { scale: 1, rotate: '0deg' }], { duration: 520, easing: 'ease-out' });
        });
    }
    // Bằng khen dán tủ lạnh: danh hiệu, điểm và câu đáp hay nhất của chính người chơi.
    async function bangKhen(canvas, title, average, hay) {
        const c = canvas.getContext('2d'), ink = '#3a0d0a', red = '#b50d18';
        const goat = headOf(average >= 70 ? 'ngau' : average >= 35 ? 'cuoi' : 'soc');
        const ready = await Promise.all([goat.decode().then(() => true, () => false), document.fonts?.load('900 60px "Phudu"', 'BẰNG KHEN ' + title).catch(() => {}), document.fonts?.load('600 34px "Be Vietnam Pro"', hay.dap).catch(() => {}), document.fonts?.load('italic 600 34px "Be Vietnam Pro"', hay.hoi).catch(() => {})]);
        const head = size => '900 ' + size + 'px "Phudu", sans-serif', body = (size, w = 600) => w + ' ' + size + 'px "Be Vietnam Pro", sans-serif';
        const nen = c.createRadialGradient(540, 300, 40, 540, 600, 1000);
        nen.addColorStop(0, '#ef3b3f'); nen.addColorStop(1, '#6d040b'); c.fillStyle = nen; c.fillRect(0, 0, 1080, 1350);
        c.beginPath(); c.roundRect(44, 44, 992, 1262, 36); c.fillStyle = '#fff8ea'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#d9a045'; c.stroke();
        c.beginPath(); c.roundRect(66, 66, 948, 1218, 26); c.lineWidth = 3; c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        const vua = (text, y, size, width, font, color) => { c.fillStyle = color; do { c.font = font(size); size -= 2; } while (c.measureText(text).width > width && size > 18); c.fillText(text, 540, y); };
        vua('BẰNG KHEN', 190, 106, 860, head, red);
        vua('Đỡ đủ 5 câu hỏi xoáy của họ hàng', 244, 34, 860, body, ink);
        if (ready[0]) c.drawImage(goat, 380, 270, 320, 320 * goat.naturalHeight / goat.naturalWidth);
        vua(title, 636, 78, 880, head, red);
        vua('Điểm trung bình ' + average + ' trên 100', 694, 36, 860, size => body(size, 700), ink);
        c.beginPath(); c.roundRect(100, 732, 880, 456, 28); c.fillStyle = '#ffefc9'; c.fill();
        // Câu hỏi và câu đáp: chữ nhỏ dần tới khi lọt khung, dài quá thì cắt bớt dòng. Cả khối đứng giữa khung vàng.
        const doan = (text, size, weight, toiDa) => {
            let dong, font;
            do { font = weight + ' ' + size + 'px "Be Vietnam Pro", sans-serif'; c.font = font; dong = Khoe.wrap(c, text, 800); size -= 2; } while (dong.length > toiDa && size > 24);
            if (dong.length > toiDa) { dong = dong.slice(0, toiDa); dong[toiDa - 1] += '…'; }
            return { dong, font, cao: size + 16 };
        };
        const hoi = doan(hay.hoi, 32, 'italic 600', 3), dap = doan('“' + hay.dap + '”', 44, '700', 4);
        const ve = (khoi, y, color) => { c.font = khoi.font; c.fillStyle = color; khoi.dong.forEach((d, i) => c.fillText(d, 540, y + i * khoi.cao)); return y + khoi.dong.length * khoi.cao; };
        const cao = 44 + hoi.dong.length * hoi.cao + 60 + dap.dong.length * dap.cao;
        let y = 960 - cao / 2 + 28;
        c.fillStyle = '#7a4a2a'; c.font = body(28, 700); c.fillText(hay.ten + ' hỏi', 540, y);
        y = ve(hoi, y + 44, '#7a4a2a');
        c.fillStyle = '#7a4a2a'; c.font = body(28, 700); c.fillText('Câu đáp ăn điểm nhất: ' + hay.result.score + ' điểm', 540, y + 24);
        ve(dap, y + 80, red);
        c.fillStyle = '#6b4a3a'; c.font = body(26); c.fillText('Đấu trí họ hàng · Tết Đinh Mùi 2027 | ' + location.host, 540, 1252);
    }

    // Năm ô điểm: chạm ô nào đọc lại câu đó, câu mình đáp và một câu Dê mớm. Mở sẵn câu thấp điểm nhất.
    function review(log) {
        const row = make('div', 'dl-vong dl-xem'), panel = make('div', 'dl-xem-cau');
        panel.hidden = true; panel.setAttribute('role', 'status');
        const yeu = log.reduce((min, item, i) => item.result.score < log[min].result.score ? i : min, 0);
        log.forEach((item, i) => {
            const cell = button('', '', () => {
                const opened = cell.getAttribute('aria-expanded') !== 'true';
                [...row.children].forEach(b => b.setAttribute('aria-expanded', 'false'));
                cell.setAttribute('aria-expanded', String(opened));
                panel.hidden = !opened;
                if (!opened) return;
                const part = (label, text) => { const p = make('p'); p.append(make('b', '', label + ': '), text); return p; };
                panel.replaceChildren(part(item.ten + ' hỏi', item.hoi), part('Bạn đáp', item.dap), part('Dê chấm ' + item.result.score, item.result.line),
                    ...(item.result.flags.length ? [part('Ghi nhận', item.result.flags.join(', '))] : []), part('Lần sau thử', '“' + item.mom + '”'));
                if (cell.isConnected) panel.scrollIntoView({ block: 'nearest' });
            });
            cell.append(make('small', '', 'Câu ' + (i + 1)), make('span', '', item.result.score));
            cell.setAttribute('aria-label', 'Câu ' + (i + 1) + ', ' + item.result.score + ' điểm, xem lại');
            cell.setAttribute('aria-expanded', 'false');
            row.append(cell);
        });
        // Chưa gắn vào trang nên bấm ở đây không làm cuộn màn kết quả
        row.children[yeu].click();
        return [row, panel];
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
        row.append(button('Tải ảnh', 'btn btn-red', () => { xongThe(); save(canvas, false); }));
        if (navigator.share && navigator.canShare) row.append(button('Chia sẻ', 'btn', () => { xongThe(); save(canvas, true); }));
        row.append(button('Nghe vè về mình', 'btn', () => { show('ve'); veScreen(); }), button('Đo người khác', 'btn', () => { me.name = ''; formScreen('chiso'); }));
        const chu = make('ul', 'dl-chu'); // chữ trong ảnh nhỏ trên điện thoại, chép lại bằng chữ thường
        [...data.stats, ['Tuyệt chiêu', data.skill], ['Điểm yếu', data.weak], ['Nhiệm vụ mùng Một', data.quest]].forEach(([k, v]) => { const li = make('li'); li.append(make('b', '', k + ': '), String(v)); chu.append(li); });
        let xongThe = () => {}; // đang đo dở mà bấm lưu, phóng to thì nhảy luôn tới thẻ đầy đủ
        canvas.onclick = () => { xongThe(); App.zoom(canvas, 'Thẻ Chỉ số Tết'); };
        const big = button('Xem ảnh lớn', 'btn', canvas.onclick);
        row.append(big);
        box.replaceChildren(canvas, row, chu, make('p', 'dl-nho', 'Chỉ để cười cho vui, không phải lời đoán.'));
        dialog.scrollTop = 0;
        face(el('mat'), 'ngau'); sound('drum');
        const ve = await paint(canvas, data);
        if (!canvas.isConnected) return;
        // Dê đo từng món một: thanh chạy, số nhảy, đo xong mới đóng danh hiệu.
        const MON = 340, CHOT = data.stats.length * MON, dung = () => { sound('chop'); Vfx.burst(canvas, 'sao', { n: 24, power: 420 }); canvas.animate?.(calm() ? [] : [{ scale: .92, rotate: '-2deg' }, { scale: 1.02, offset: .6 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); };
        if (calm() || window.May?.muc === 'it') { ve(CHOT); return dung(); }
        let khung = 0, mon = -1, xong = false;
        const bd = performance.now();
        xongThe = () => { if (xong) return; xong = true; cancelAnimationFrame(khung); ve(CHOT); };
        const nhip = now => {
            if (!canvas.isConnected || xong) return;
            const t = now - bd, i = Math.floor(t / MON);
            if (i !== mon && i < data.stats.length) { mon = i; try { Sound.note(2 + i * 2, { vol: .5 }); } catch { /* Không có tiếng vẫn đo được. */ } }
            if (t < CHOT) { ve(t); khung = requestAnimationFrame(nhip); return; }
            xongThe(); dung();
        };
        ve(0); khung = requestAnimationFrame(nhip);
    }
    async function paint(canvas, data) {
        const c = canvas.getContext('2d'), ink = '#3a0d0a', red = '#c20f19';
        const goat = headOf(['cuoi', 'thuong', 'ngau', 'soc'][me.phe]);
        const ready = await Promise.all([goat.decode().then(() => true, () => false), document.fonts?.load('900 60px "Phudu"', data.name + data.title).catch(() => {}), document.fonts?.load('600 34px "Be Vietnam Pro"', data.skill).catch(() => {})]);
        const head = size => '900 ' + size + 'px "Phudu", sans-serif', body = (size, w = 600) => w + ' ' + size + 'px "Be Vietnam Pro", sans-serif';
        const color = [['#7d0610', '#ff4a30'], ['#0f2766', '#4d8dff'], ['#04402c', '#22b27f'], ['#8f1f4c', '#ff8fb2']][me.phe];
        const glow = c.createRadialGradient(540, 230, 40, 540, 420, 1000);
        glow.addColorStop(0, color[1]); glow.addColorStop(1, color[0]);
        c.fillStyle = glow; c.fillRect(0, 0, 1080, 1350);
        const gold = c.createLinearGradient(0, 0, 1080, 1350);
        [[0, '#fff3c4'], [.3, '#ffd263'], [.6, '#d98a1c'], [1, '#ffe08a']].forEach(stop => gold.addColorStop(...stop));
        // Vân đồng tâm mờ như mặt trống đồng sau đầu dê
        c.strokeStyle = '#ffe2a033'; c.lineWidth = 3;
        for (let r = 110; r < 760; r += r % 3 ? 26 : 46) { c.beginPath(); c.arc(540, 220, r, 0, 7); c.stroke(); }
        if (ready[0]) c.drawImage(goat, 325, 18, 430, 430 * goat.naturalHeight / goat.naturalWidth);
        c.save(); c.shadowColor = '#1c0104a0'; c.shadowBlur = 40; c.shadowOffsetY = 16;
        c.beginPath(); c.roundRect(50, 408, 980, 896, 42); c.fillStyle = '#fff8ea'; c.fill(); c.restore();
        c.lineWidth = 6; c.strokeStyle = gold; c.stroke();
        c.textAlign = 'center'; c.fillStyle = ink; c.textBaseline = 'alphabetic';
        const fit = (text, y, size, width, font) => { do { c.font = font(size); size -= 2; } while (c.measureText(text).width > width && size > 18); c.fillText(text, 540, y); };
        fit(data.name, 482, 44, 880, body); c.fillStyle = ink; fit(data.sub, 614, 36, 880, body);
        data.stats.forEach(([label], i) => {
            const y = 640 + i * 76;
            c.textAlign = 'left'; c.font = body(36, 700); c.fillStyle = ink; c.fillText(label, 100, y + 28);
            c.beginPath(); c.roundRect(100, y + 38, 880, 22, 11); c.fillStyle = '#ffe9c2'; c.fill();
        });
        c.textAlign = 'left';
        [['Tuyệt chiêu', data.skill], ['Điểm yếu', data.weak], ['Nhiệm vụ mùng Một', data.quest]].forEach(([k, v], i) => {
            const y = 1058 + i * 64;
            c.fillStyle = red; c.font = body(25, 700); c.fillText(k, 100, y);
            c.fillStyle = ink; let size = 29; do { c.font = body(size); size--; } while (c.measureText(v).width > 880); c.fillText(v, 100, y + 33);
        });
        c.textAlign = 'center'; c.font = body(24); c.fillStyle = '#6b4a3a'; c.fillText('Dê Lộc đo vui Tết Đinh Mùi 2027 | ' + location.host, 540, 1274);
        // Phần trên đứng yên, chụp lại một lần; mỗi khung chỉ vẽ thêm thanh, số và danh hiệu.
        const nen = document.createElement('canvas'); nen.width = 1080; nen.height = 1350; nen.getContext('2d').drawImage(canvas, 0, 0);
        return t => {
            c.drawImage(nen, 0, 0);
            data.stats.forEach(([, n], i) => {
                const y = 640 + i * 76, p = Math.min(1, Math.max(0, (t - i * 340) / 340)), muc = n * (1 - (1 - p) ** 3);
                if (!p) return;
                c.textAlign = 'right'; c.textBaseline = 'alphabetic'; c.fillStyle = ink; c.font = head(46); c.fillText(Math.round(muc), 980, y + 29);
                c.save(); c.beginPath(); c.roundRect(100, y + 38, 880, 22, 11); c.clip();
                const pair = [['#ff5a3c', '#b50d18'], ['#6da2ff', '#1f4bb0'], ['#3fd09a', '#0b7450'], ['#ffe07a', '#ee9418'], ['#ffb3c8', '#e8527f']][i], fill = c.createLinearGradient(100, 0, 980, 0);
                fill.addColorStop(0, pair[1]); fill.addColorStop(1, pair[0]); c.fillStyle = fill; c.fillRect(100, y + 38, 880 * muc / 100, 22); c.restore();
            });
            c.textAlign = 'center'; c.fillStyle = red;
            if (t >= data.stats.length * 340) { let size = 82; do { c.font = head(size); size -= 2; } while (c.measureText(data.title).width > 890 && size > 18); c.fillText(data.title, 540, 566); }
            else { c.font = head(54); c.fillText('Dê đang đo' + '.'.repeat(1 + Math.floor(t / 250) % 3), 540, 560); }
        };
    }
    async function save(canvas, sharing, ten = 'chi-so-tet.png') {
        const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
        if (!blob) return;
        const file = new File([blob], ten, { type: 'image/png' });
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
        Sound.play(strong ? 'trongcon' : 'cac', { delay: at + .001, vol: strong ? 1 : 1.3 });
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
        const keep = button('Sao chép', 'btn', () => copy(lines.join('\n'), keep));
        row.append(play, keep, button('Bài khác', 'btn', veScreen));
        row.classList.add('dl-ve-nut'); play.classList.add('btn-block');
        const foot = make('div', 'dl-hang');
        foot.append(send, button('Đổi tên', 'btn', () => { stopVe(); formScreen('ve'); }));
        box.replaceChildren(row, poem, foot);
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
        const home = document.getElementById('screen-home'), first = document.getElementById('hoi-cho') || home?.firstElementChild; // cả phần đầu trang: máy rất thấp không có hình dê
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
        // Trên điện thoại nút này đè góc ô: đang cuộn xuống xem thì nút lánh đi, cuộn ngược lên thì hiện lại
        let last = scrollY;
        addEventListener('scroll', () => { const moved = scrollY - last; if (Math.abs(moved) < 8) return; last = scrollY; node.classList.toggle('lanh', moved > 0); }, { passive: true });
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
