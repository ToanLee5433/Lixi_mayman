// Chen Chợ Tết: sảnh, phòng chờ và bàn chơi. Luật ở chen-core.js, ván và mạng ở chen-ban.js.
const Chen = (() => {
    const C = ChenCore, B = ChenBan, kit = Hoi.kit;
    const KEY = 'lixi-chen';
    const store = (() => {
        let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* Máy chặn lưu thì chơi ván nào biết ván đó. */ }
        return { nv: 'ti', name: '', rivals: 3, rounds: 10, doi: false, so: {}, ngay: {}, hop: 2, ban: [], luat: false, ...saved };
    })();
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* như trên */ } };
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const cleanName = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const play = (cue, opts) => { if (typeof Sound !== 'undefined') Sound.play(cue, opts); };
    const calm = () => kit.calm();
    const rung = x => { if (!calm()) try { navigator.vibrate?.(x); } catch { /* Máy không rung. */ } };

    // ---------- Hình ----------
    const art = name => `art/3d/cc-${name}.webp?v=chen1`;
    const face = (nv, mood = 'hoi') => `art/3d/n-${nv}-${mood}.webp?v=tro1`;
    const GOODS = { mangcau: 'h-mangcau.webp?v=tro7', dua: 'h-dua.webp?v=tro7', dudu: 'h-dudu.webp?v=tro7', xoai: 'h-xoai.webp?v=tro7', banh: 'h-la.webp?v=tro7', la: 'h-la.webp?v=tro7', nep: 'h-nep.webp?v=chen1', nhan: 'h-nhan.webp?v=chen1', dao: 'h-hoadao.webp?v=tro7', mai: 'h-hoamai.webp?v=tro7', ga: 'h-ga.webp?v=tro7', lixi: 'h-lixi.webp?v=tro7', do: 'i-chu.webp?v=gam1' };
    const goods = h => 'art/3d/' + GOODS[h];
    const horse = (g, run) => art(`ngua-${g}${run ? '-phi' : ''}`);
    const COLOR = ['#ff4d3d', '#ffc02e', '#22c58a', '#4f8dff'], MAU = ['đỏ', 'vàng', 'xanh ngọc', 'xanh lam'];
    const TAG = { mangcau: 'Cầu', dua: 'Vừa', dudu: 'Đủ', xoai: 'Xài', banh: 'Bánh', dao: 'Đào', mai: 'Mai', ga: 'Gà', lixi: 'Lì xì', do: 'Vế đối' };
    const CON = [['bau', 'bầu'], ['cua', 'cua'], ['tom', 'tôm'], ['ca', 'cá'], ['ga', 'gà'], ['nai', 'nai']];
    const XY = i => [C.TILES[i].x, C.TILES[i].y];
    const coBaChieu = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
    const GIO = [['sang', 'Chợ sớm'], ['trua', 'Chợ trưa'], ['chieu', 'Chợ chiều'], ['toi', 'Chợ đêm'], ['giao', 'Giao thừa']];
    const gioCua = S => S.r >= S.rounds ? 4 : Math.min(3, Math.floor((S.r - 1) / Math.max(1, S.rounds - 1) * 4));
    // Câu cửa miệng của từng người trong nhà
    const QUIPS = {
        ba: { thang: ['Trả giá là nghề của bà!', 'Mua được rẻ nha!'], thua: ['Thôi, bà nhường đó.', 'Để phiên sau.'], phao: ['Trời đất quỷ thần ơi!'], du: ['Mâm này đẹp chưa!'] },
        bac: { thang: ['Của ngon phải về nhà bác.', 'Chậm mà chắc.'], thua: ['Hừm, khá đấy.'], phao: ['Đứa nào cài pháo?!'], du: ['Ra dáng Tết rồi.'] },
        chu: { thang: ['Chú đi tắt mà!', 'Ngon lành!'], thua: ['Chú nhường cho vui.'], phao: ['Ơ, pháo à? Được đền!'], du: ['Chú đỉnh chưa?'] },
        co: { thang: ['Cô bán rẻ cho em nha!', 'Hên ghê!'], thua: ['Được dúi lộc cũng vui.'], phao: ['Á á á!'], du: ['Chụp hình khoe liền!'] },
        ti: { thang: ['Con nhanh hơn!', 'Hí hí!'], thua: ['Huhu chậm chân.'], phao: ['Oái! Đoàng rồi!'], du: ['Mẹ ơi con giỏi chưa!'] },
        na: { thang: ['Của con nha!', 'Yeah!'], thua: ['Không sao, con gói bánh.'], phao: ['Giật cả mình!'], du: ['Bánh thơm quá!'] },
        hai: { thang: ['Anh hốt trước!', 'Đi là trúng.'], thua: ['Ờ, cũng được.'], phao: ['Gậy ông đập lưng ông?'], du: ['Trùm chợ đây rồi.'] },
        tu: { thang: ['Hoa này chị chốt!', 'Xinh quá!'], thua: ['Chị để dành phiên sau.'], phao: ['Trời, hư hết tóc!'], du: ['Nhà chị đẹp nhất xóm.'] }
    };
    const quip = (nv, pool) => { const list = QUIPS[nv]?.[pool]; return list ? list[Math.floor(Math.random() * list.length)] : ''; };
    const ICON = {
        back: '<path d="M15 5l-7 7 7 7"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.500 2.300c-.8.4-1 .9-1 1.700M12 17h.01"/>',
        chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>', mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
        bag: '<path d="M5 9h14l-1.500 11h-11zM8.500 9a3.500 3.500 0 017 0"/>'
    };
    const icon = name => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name]}</svg>`;

    let table = null, view = null; // table: bàn chơi chung đang ngồi; view: bàn đang mở
    const active = () => document.getElementById('screen-hoi').classList.contains('active') && document.getElementById('screen-hoi').dataset.view === 'chencho';

    // ==================== SẢNH ====================
    const segment = (key, label, options, chosen) => `<div class="hoi-seg" role="group" aria-label="${label}">${options.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === chosen}">${t}</button>`).join('')}</div>`;
    const meo = k => `<b>${C.CHARS[k].meo}.</b> ${C.CHARS[k].ta}`;
    const charPick = () => `<div class="cc-nguoi" role="group" aria-label="Chọn người đi chợ">${Object.entries(C.CHARS).map(([k, c]) => `<button type="button" data-nv="${k}" aria-pressed="${k === store.nv}"><img src="${face(k)}" alt="" width="240" height="240" loading="lazy" draggable="false"><b>${c.ten}</b></button>`).join('')}</div><p class="cc-meo" aria-live="polite">${meo(store.nv)}</p>`;
    function wirePick(box, after) {
        box.querySelectorAll('[data-nv]').forEach(b => { b.onclick = () => {
            store.nv = b.dataset.nv; save(); play('nac'); Vfx.pop(b, 1.12);
            box.querySelectorAll('[data-nv]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            box.querySelector('.cc-meo').innerHTML = meo(store.nv); after?.(store.nv);
        }; });
    }
    const titleOf = wins => wins >= 25 ? 'Trùm chợ Tết' : wins >= 10 ? 'Mối ruột cả chợ' : wins >= 3 ? 'Tay mặc cả' : 'Lính mới đi chợ';
    function ledger() {
        const so = store.so; if (!so.van) return '';
        return `<section class="khung cc-so"><h2>${titleOf(so.thang || 0)}</h2><div>${[[so.thang || 0, 'phiên thắng'], [so.cao || 0, 'lộc cao nhất'], [so.noi || 0, 'nồi bánh'], [so.mam || 0, 'mâm đủ bốn']].map(([n, t]) => `<p><b>${n}</b><span>${t}</span></p>`).join('')}</div></section>`;
    }
    const others = (nv, n) => { const pool = Object.keys(C.CHARS).filter(k => k !== nv); return Array.from({ length: n }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); };

    // Khách còn chọn đối thủ thì lấy sẵn hai tệp vẽ chợ 3D về, bấm Vào chợ là dựng luôn. Chỉ tải, chưa chạy.
    let daLay = false;
    function laySan() {
        if (daLay || navigator.connection?.saveData || !coBaChieu()) return;
        daLay = true;
        for (const tep of ['chen-canh.js?v=nhanh1', 'three.js?v=188']) document.head.append(Object.assign(document.createElement('link'), { rel: 'modulepreload', href: tep }));
    }

    function lobby(stage) {
        setTimeout(laySan, 1200);
        if (table) return waiting(stage);
        const day = B.dayKey(), mine = store.ngay[day], rivals = Math.min(3, Math.max(1, store.rivals));
        stage.innerHTML = `<div class="cc-sanh">
            <section class="cc-bia"><img src="${art('bia')}" width="960" height="720" alt="Bốn chú ngựa đi chợ Tết đêm" draggable="false"><div><p>Phiên chợ cuối năm, bốn mươi lăm ô phố. Đoán ý cả nhà, giành sạp vàng, chen cho được hàng về dọn mâm.</p><div class="cc-hang-nut cc-choi"><button type="button" class="btn btn-gold btn-lg" id="cc-nhanh">Chơi với máy</button><button type="button" class="btn btn-red btn-lg" id="cc-moi">Mời người nhà</button></div></div></section>
            <section class="khung cc-chon"><h2>Bạn là ai trong nhà?</h2>${charPick()}</section>
            <section class="khung cc-may"><h2>Chơi với máy</h2><p>Họ hàng do máy đi, khỏi đăng nhập.</p>
                ${segment('doi', 'Số người máy', [1, 2, 3].map(n => [n, `${n} người`]), rivals)}
                ${segment('vong', 'Độ dài phiên chợ', [[8, 'Chợ sớm, 8 phiên'], [12, 'Chợ phiên, 12 phiên']], store.rounds <= 8 ? 8 : 12)}
                <label class="hoi-check" id="cc-doi-box" ${rivals === 3 ? '' : 'hidden'}><input type="checkbox" id="cc-doi" ${store.doi ? 'checked' : ''}> Chia đội: nhà Nội đấu nhà Ngoại</label>
                <button class="btn btn-gold btn-lg btn-block" id="cc-vao">Vào chợ</button></section>
            <section class="khung cc-mang"><h2>Chơi với người thật</h2><p>Hai tới bốn người, mỗi người một điện thoại, có nhắn tin và nói chuyện. Thiếu người thì họ hàng máy ngồi đỡ.</p>
                <label for="cc-ten">Tên của bạn</label><input id="cc-ten" maxlength="20" autocomplete="nickname" value="${esc(store.name)}" placeholder="Ví dụ: Bé Na">
                <button class="btn btn-red btn-block" id="cc-mo">Mở bàn, rủ cả nhà</button>
                <form id="cc-vaoban"><input id="cc-ma" maxlength="7" autocapitalize="characters" autocomplete="off" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn"><button class="btn">Vào bàn</button></form></section>
            <section class="khung cc-ngay"><h2>Phiên chợ hôm nay</h2><p>Cả nước đi cùng một phiên: cùng hàng, cùng đối thủ. ${mine ? `Bạn được <b>${mine.tong} lộc</b>, ${mine.hang ? `đứng thứ ${mine.hang + 1}` : 'đứng nhất'}.` : `Bà Nội cầm ngựa của ${esc(C.CHARS[store.nv].ten)} được <b id="cc-par">…</b> lộc. Vượt được không?`}</p>
                <button class="btn ${mine ? '' : 'btn-gold'} btn-block" id="cc-hom">${mine ? 'Đi lại lấy điểm cao hơn' : 'Đi phiên hôm nay'}</button></section>
            <section class="khung cc-chuyen"><h2>Chuyền một máy</h2><p>Không cần mạng. Tới lượt ai người đó cầm máy chọn lén.</p>
                ${segment('hop', 'Mấy người chơi', [2, 3, 4].map(n => [n, `${n} người`]), store.hop)}
                <div id="cc-ds"></div><button class="btn btn-block" id="cc-chuyen">Bắt đầu chuyền máy</button></section>
            ${ledger()}</div>`;
        const $ = s => stage.querySelector(s);
        const later = setTimeout(() => { const slot = $('#cc-par'); if (slot) slot.textContent = B.par(day, store.nv); }, 60); kit.onLeave(() => clearTimeout(later));
        wirePick($('.cc-chon'), () => lobby(stage));
        const seg = (key, fn) => stage.querySelectorAll(`[data-${key}]`).forEach(b => { b.onclick = () => { stage.querySelectorAll(`[data-${key}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); play('cham'); fn(Number(b.dataset[key])); save(); }; });
        seg('doi', n => { store.rivals = n; $('#cc-doi-box').hidden = n !== 3; });
        seg('vong', n => { store.rounds = n; });
        seg('hop', n => { store.hop = n; people(); });
        $('#cc-doi').onchange = event => { store.doi = event.target.checked; save(); };

        // Người chơi chuyền máy
        function people() {
            const list = Array.from({ length: store.hop }, (_, i) => store.ban[i] || { n: '', nv: ['ba', 'ti', 'co', 'hai'][i] });
            store.ban = [...list, ...store.ban.slice(store.hop)];
            $('#cc-ds').innerHTML = list.map((p, i) => `<div class="cc-mot" style="--mau:${COLOR[i]}"><button type="button" data-mat="${i}" aria-label="Đổi nhân vật người ${i + 1}, đang là ${C.CHARS[p.nv].ten}"><img src="${face(p.nv)}" alt=""></button><input data-ten="${i}" maxlength="20" value="${esc(p.n)}" placeholder="${C.CHARS[p.nv].ten}" aria-label="Tên người ${i + 1}"></div>`).join('');
            $('#cc-ds').querySelectorAll('[data-mat]').forEach(b => { b.onclick = () => {
                const i = Number(b.dataset.mat), keys = Object.keys(C.CHARS), used = store.ban.slice(0, store.hop).map(p => p.nv); let k = keys.indexOf(store.ban[i].nv);
                do k = (k + 1) % keys.length; while (used.includes(keys[k]));
                store.ban[i].nv = keys[k]; save(); play('nac'); people(); Vfx.pop($(`[data-mat="${i}"]`), 1.2);
            }; });
            $('#cc-ds').querySelectorAll('[data-ten]').forEach(input => { input.oninput = () => { store.ban[Number(input.dataset.ten)].n = cleanName(input.value); save(); }; });
        }
        people();

        $('#cc-nhanh').onclick = () => $('#cc-vao').click();
        $('#cc-vao').onclick = () => {
            const n = Math.min(3, Math.max(1, store.rivals));
            startLocal({ kind: 'may', people: [{ n: store.name || 'Bạn', nv: store.nv }], bots: others(store.nv, n), rounds: store.rounds <= 8 ? 8 : 12, doi: store.doi && n === 3 });
        };
        $('#cc-hom').onclick = () => startLocal({ kind: 'ngay', ngay: day, people: [{ n: store.name || 'Bạn', nv: store.nv }] });
        $('#cc-chuyen').onclick = () => startLocal({ kind: 'chuyen', people: store.ban.slice(0, store.hop).map((p, i) => ({ n: p.n || C.CHARS[p.nv].ten, nv: p.nv, i })), rounds: store.rounds <= 8 ? 8 : 12, doi: store.doi && store.hop === 4 });

        const enter = async (button, action) => {
            const name = cleanName($('#cc-ten').value); if (!name) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('#cc-ten').focus(); return; }
            if (stage.dataset.dangVao) { App.showToast('Đang vào bàn rồi, đợi một chút nha.'); return; }
            stage.dataset.dangVao = '1'; store.name = name; save(); const before = button.textContent; button.disabled = true; button.textContent = 'Đang dọn chợ…';
            try { const got = await action(name); if (!stage.isConnected || !active() || !button.isConnected) { got.leave(); return; } adopt(got); waiting(stage); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); button.disabled = false; button.textContent = before; }
            finally { delete stage.dataset.dangVao; }
        };
        $('#cc-mo').onclick = $('#cc-moi').onclick = event => enter(event.currentTarget, name => B.create(name, store.nv));
        $('#cc-vaoban').onsubmit = event => {
            event.preventDefault(); const code = $('#cc-ma').value.toUpperCase().replace(/[\s-]/g, '');
            if (!/^[A-HJ-NP-Z]{6}$/.test(code)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; }
            enter(event.target.querySelector('button'), name => B.join(code, name, store.nv));
        };
    }
    function startLocal(options) {
        const t = B.local(options);
        open(t); t.start();
    }

    // Trùng tên trong bàn thì ghi thêm ghế, để đến lượt còn biết đợi ai
    const kemGhe = (list, i) => { const s = list[i]; if (!s) return ''; return list.some((x, k) => x && k !== i && x.n === s.n) ? `${s.n} · ghế ${(s.lobby >= 0 ? s.lobby : i) + 1}` : s.n; };
    const tenBan = (data, i) => kemGhe([0, 1, 2, 3].map(k => data?.ghe?.[k]), i) || 'Ai đó';

    // ==================== PHÒNG CHỜ ====================
    const link = t => location.origin + location.pathname + '?' + new URLSearchParams({ hoi: 'chencho', ban: t.code });
    function adopt(got) {
        table = got; if (typeof Moi !== 'undefined') Moi.ngoi('chencho', got.code);
        got.onLost = why => { if (table !== got) return; table = null; view?.close(true); got.leave(); App.showToast(why || 'Bàn đã dọn hoặc ghế có người khác ngồi. Mở bàn khác nhé.', 'error'); if (active()) lobby(document.getElementById('hoi-stage')); };
        got.onStart = () => { if (table !== got) return; if (view?.table === got) view.restart(); else open(got, () => { if (table === got) waiting(document.getElementById('hoi-stage')); }); };
    }
    function leaveTable() { if (table && !view) { const old = table; table = null; if (typeof BaiThoai !== 'undefined') BaiThoai.stop(); old.leave(); } }
    async function share(text, url, button) {
        const before = button.textContent;
        try { if (navigator.share) { await navigator.share({ title: 'Chen Chợ Tết', text, url }); return; } await navigator.clipboard.writeText(text + '\n' + url); button.textContent = 'Đã sao chép, dán gửi thôi'; setTimeout(() => { button.textContent = before; }, 2200); }
        catch (error) { if (error.name !== 'AbortError') App.showToast('Máy không cho chia sẻ. Bạn chép link này: ' + url); }
    }
    async function qr(box, text) {
        if (typeof QRCode === 'undefined') await (App._qrPromise ||= new Promise(resolve => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.crossOrigin = 'anonymous'; s.onload = s.onerror = resolve; document.head.append(s); }));
        if (typeof QRCode !== 'undefined' && box.isConnected && !box.firstChild) new QRCode(box, { text, width: 168, height: 168, colorDark: '#3a0d0a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); else if (!box.firstChild) box.hidden = true;
    }

    // Bảng nhắn tin, dùng ở cả phòng chờ lẫn bàn chơi
    const PHRASES = ['Nhường đi mà!', 'Chỗ đó của tui!', 'Ai cài pháo đó?', 'Chen nè!', 'Lộc về nhà tui!', 'Hên xui thôi', 'Chơi lẹ đi!', 'Chúc mừng năm mới!'];
    function chatBox(host, t) {
        const box = document.createElement('div'); box.className = 'cc-to cc-tinban'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Tin nhắn');
        box.innerHTML = `<header><h3>Nhắn cả bàn</h3><button type="button" class="cc-dong" aria-label="Đóng">×</button></header><ol aria-live="polite"><li class="trong">Chưa ai nói gì. Mở lời trước đi.</li></ol><div class="cc-cau">${PHRASES.map(p => `<button type="button">${p}</button>`).join('')}</div><form><input maxlength="100" placeholder="Nhắn gì đó…" aria-label="Tin nhắn" enterkeyhint="send"><button class="btn btn-red btn-sm">Gửi</button></form>`;
        host.append(box);
        const list = box.querySelector('ol'), input = box.querySelector('input'); let last = 0;
        const send = text => { if (Date.now() - last < 900) return; last = Date.now(); t.chat(text); };
        box.querySelector('.cc-dong').onclick = () => { box.hidden = true; };
        box.querySelectorAll('.cc-cau button').forEach(b => { b.onclick = () => send(b.textContent); });
        box.querySelector('form').onsubmit = event => { event.preventDefault(); if (input.value.trim()) send(input.value); input.value = ''; };
        return {
            box,
            add(name, text, mine) { list.querySelector('.trong')?.remove(); const li = document.createElement('li'); li.className = mine ? 'minh' : ''; li.innerHTML = `<b>${esc(name)}</b> ${esc(text)}`; list.append(li); while (list.children.length > 40) list.firstChild.remove(); list.scrollTop = list.scrollHeight; },
            toggle(on = box.hidden) { box.hidden = !on; if (on) list.scrollTop = list.scrollHeight; }
        };
    }
    function voiceBox(host) {
        const box = document.createElement('div'); box.className = 'cc-to bai-thoai-cc'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Nói chuyện bằng giọng'); box.dataset.dong = '1'; host.append(box); return box; // phòng chờ: khung che mất nút mở nó
    }

    let chatLog = []; // giữ tin nhắn khi qua lại giữa phòng chờ và bàn
    function waiting(stage) {
        const t = table; if (!t) return lobby(stage);
        stage.innerHTML = `<div class="cc-sanh cc-cho">
            <section class="khung cc-ma"><p>Mã bàn</p><b>${t.code}</b><div class="cc-qr"></div><button class="btn btn-gold btn-block" id="cc-gui">Gửi link vào nhóm nhà</button></section>
            <section class="khung"><h2>Ai đi chợ</h2><ul class="cc-ds-cho" id="cc-ghe-cho"></ul><div id="cc-luat-cho"></div><p class="cc-tinh" id="cc-tinh" role="status"></p>
                <button class="btn btn-gold btn-lg btn-block" id="cc-bat">Mở phiên chợ</button>
                <div class="cc-hang-nut"><button class="btn" id="cc-nhan">Nhắn tin</button><button class="btn" id="cc-noi" data-b="thoai">Nói chuyện</button><button class="btn" id="cc-roi">Rời bàn</button></div></section>
            <section class="khung cc-chon"><h2>Đổi người đi chợ</h2>${charPick()}</section></div>`;
        const $ = s => stage.querySelector(s), chat = chatBox(stage.querySelector('.cc-cho'), t), voice = voiceBox(stage.querySelector('.cc-cho'));
        for (const m of chatLog) chat.add(...m);
        t.onChat = (i, text) => { const name = tenBan(t.data, i); chatLog.push([name, text, i === t.seat]); if (chatLog.length > 40) chatLog.shift(); chat.add(name, text, i === t.seat); if (i !== t.seat) { play('tinnhan'); App.showToast(`${name}: ${text}`); } };
        if (typeof BaiThoai !== 'undefined') BaiThoai.attach(t, { root: stage, matOf: () => null });
        let opts = { vong: store.rounds <= 8 ? 8 : 12, doi: store.doi, them: 0 }, drawn = '';
        const paint = () => {
            const data = t.data; if (table !== t || !data?.ghe || !$('#cc-ghe-cho')) return;
            const host = data.lai === String(t.seat), seats = [0, 1, 2, 3].map(i => data.ghe[i]), here = seats.filter(s => s && s.on !== false).length;
            $('#cc-ghe-cho').innerHTML = seats.map((s, i) => s ? `<li class="co" style="--mau:${COLOR[i]}"><img src="${face(s.nv || 'ti')}" alt=""><b>${esc(kemGhe(seats, i))}${i === t.seat ? ' (bạn)' : ''}</b><span class="${s.on === false ? 'mat-mang' : ''}">${s.on === false ? 'Đang nối lại' : data.lai === String(i) ? 'Chủ bàn' : C.CHARS[s.nv]?.ten || ''}</span></li>` : `<li><i></i><b>Ghế trống</b><span>Đang đợi</span></li>`).join('');
            const free = 4 - here; opts.them = Math.min(opts.them, free); if (here < 2 && !opts.them && !opts.chon) opts.them = 3 - here + 1;
            const settings = host ? `${segment('vong', 'Độ dài', [[8, '8 phiên'], [12, '12 phiên']], opts.vong)}${free ? `<p class="cc-nhan">Họ hàng máy ngồi thêm</p>${segment('them', 'Số người máy', Array.from({ length: free + 1 }, (_, n) => [n, n ? String(n) : 'Không']), opts.them)}` : ''}${here + opts.them === 4 ? `<label class="hoi-check"><input type="checkbox" id="cc-doi2" ${opts.doi ? 'checked' : ''}> Chia đội Nội Ngoại</label>` : ''}` : '';
            if (settings !== drawn) {
                drawn = settings; $('#cc-luat-cho').innerHTML = settings;
                stage.querySelectorAll('#cc-luat-cho [data-vong]').forEach(b => { b.onclick = () => { opts.vong = store.rounds = Number(b.dataset.vong); save(); drawn = ''; paint(); }; });
                stage.querySelectorAll('#cc-luat-cho [data-them]').forEach(b => { b.onclick = () => { opts.them = Number(b.dataset.them); opts.chon = true; drawn = ''; paint(); }; });
                if ($('#cc-doi2')) $('#cc-doi2').onchange = event => { opts.doi = store.doi = event.target.checked; save(); };
            }
            const giu = seats.filter((s, i) => s && i !== t.seat).map(s => s.nv);
            stage.querySelectorAll('.cc-chon [data-nv]').forEach(b => { b.disabled = giu.includes(b.dataset.nv); if (seats[t.seat]) b.setAttribute('aria-pressed', String(b.dataset.nv === seats[t.seat].nv)); });
            if (seats[t.seat]) stage.querySelector('.cc-chon .cc-meo').innerHTML = meo(seats[t.seat].nv);
            $('#cc-bat').hidden = !host; $('#cc-bat').disabled = here + opts.them < 2;
            const nhat = !host && t.khach && t.S?.het ? C.ranking(t.S).filter(r => r.hang === 0).flatMap(r => r.ghe).map(g => t.seats()[g]?.n).join(' và ') : '';
            $('#cc-tinh').textContent = !host ? (nhat ? `Phiên vừa rồi đã tan, ${nhat} về nhất. Bạn đi chợ từ phiên sau, đang đợi chủ bàn mở.` : 'Đợi chủ bàn mở phiên chợ. Trong lúc đó chọn người đi chợ cho ưng nhé.') : here < 2 && !opts.them ? 'Cần ít nhất hai người. Gửi link rủ thêm đi.' : `${here} người thật${opts.them ? `, ${opts.them} họ hàng máy` : ''}.`;
        };
        t.onChange = paint; paint();
        const o = $('.cc-qr'); qr(o, link(t));
        wirePick($('.cc-chon'), nv => t.setChar(nv));
        $('#cc-gui').onclick = event => share(`Vào chợ Tết ${t.code} chen hàng với ${store.name || 'mình'} nè!`, link(t), event.currentTarget);
        $('#cc-bat').onclick = async event => { const b = event.currentTarget; b.disabled = true; play('chieng'); try { await t.begin(opts); } catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa mở được. Thử lại nhé.', 'error'); } b.disabled = false; };
        $('#cc-nhan').onclick = () => { voice.hidden = true; chat.toggle(); };
        $('#cc-noi').onclick = () => { if (typeof BaiThoai === 'undefined') return; chat.toggle(false); voice.hidden = !voice.hidden; if (!voice.hidden) BaiThoai.open(voice, t); };
        $('#cc-roi').onclick = () => { leaveTable(); chatLog = []; lobby(stage); };
        kit.onLeave(leaveTable);
        if (t.data?.van && t.S && !view) { const b = $('#cc-bat'); b.insertAdjacentHTML('beforebegin', `<button class="btn btn-red btn-block" id="cc-lai">${t.S.het ? 'Xem lại bảng lộc' : 'Vào lại phiên chợ đang họp'}</button>`); $('#cc-lai').onclick = () => open(t, () => { if (table === t) waiting(stage); }); }
    }

    // ==================== BÀN CHƠI ====================
    function open(t, onClose) {
        view?.close(true);
        const root = document.createElement('div'); root.className = 'cc-san'; root.setAttribute('role', 'region'); root.setAttribute('aria-label', 'Bàn Chen Chợ Tết');
        root.innerHTML = `<div class="cc-troi" aria-hidden="true"><i class="sang"></i><i class="trua"></i><i class="chieu"></i><i class="toi"></i><i class="giao"></i><img class="cc-den t" src="art/3d/h-denlong.webp?v=tro7" alt=""><img class="cc-den p" src="art/3d/h-denlong.webp?v=tro7" alt=""></div>
            <header class="cc-dau"><button type="button" class="cc-nut" data-c="thoat" aria-label="Thoát">${icon('back')}</button>
                <p class="cc-phien"><b id="cc-phien"></b><span id="cc-gio"></span><q hidden></q></p>
                ${t.local ? '' : `<button type="button" class="cc-nut" data-c="tin" aria-label="Nhắn tin">${icon('chat')}<i class="cc-cham" hidden></i></button><button type="button" class="cc-nut" data-c="thoai" data-b="thoai" aria-label="Nói chuyện bằng giọng">${icon('mic')}</button>`}
                <button type="button" class="cc-nut cc-to-man" data-c="to" aria-label="Phóng to màn hình" ${document.documentElement.requestFullscreen ? '' : 'hidden'}>⛶</button><button type="button" class="cc-nut" data-c="luat" aria-label="Luật chơi">${icon('help')}</button><button type="button" class="cc-nut" data-c="tieng"></button></header>
            <ol class="cc-ghe" id="cc-ghe"></ol>
            <div class="cc-vong" id="cc-vong"><canvas class="cc-canh" id="cc-canh" aria-hidden="true"></canvas><div class="cc-ban" id="cc-ban">${C.TILES.map((tile, i) => tileHTML(tile, i)).join('')}<div class="cc-ngua" aria-hidden="true"></div></div>
                <div class="cc-hud"><button type="button" class="cc-vang-chi" data-c="vang" hidden></button><div class="cc-giua" id="cc-giua" aria-live="polite"></div></div>
                <button type="button" class="cc-xa" data-c="xa" hidden>Cả chợ</button><p class="cc-dung-cho">Đang dựng chợ…</p></div>
            <footer class="cc-duoi"><button type="button" class="cc-mam" id="cc-mam" data-c="mam" aria-label="Xem giỏ hàng và cách tính lộc"></button><div class="cc-tay" id="cc-tay" role="group" aria-label="Lá bước của bạn"></div><button type="button" class="btn btn-gold cc-chot" id="cc-chot"></button></footer>
            <div class="cc-to cc-xem" id="cc-xem" role="dialog" hidden></div>
            <div class="cc-che" id="cc-che" hidden></div>
            <div class="cc-ket" id="cc-ket" role="dialog" aria-label="Bảng lộc" hidden></div>
            <p class="sr-only" aria-live="polite" id="cc-doc"></p>`;
        document.body.append(root); document.body.classList.add('gop-dang-choi');
        const $ = s => root.querySelector(s), board = $('#cc-ban'), center = $('#cc-giua'), herd = root.querySelector('.cc-ngua');
        const chat = t.local ? null : chatBox(root, t), voice = t.local ? null : voiceBox(root);
        for (const m of chatLog) chat?.add(...m);
        let dangDung = null, canh = null, caCho = false, dungTay = 0, shown = null, viewer = 0, sel = null, card = 0, trap = -1, trapping = false, busy = false, fast = false, closed = false, scores = [], recap = [], cw = 70, ch = 70, run = 0, tally = { noi: 0, mam: 0 }, ticking = 0, lastTick = 99;
        let gon = 1, moRecap = false; // gon < 1: chuyện của người khác, lướt nhanh
        const wait = ms => new Promise(done => setTimeout(done, closed ? 0 : fast || calm() ? Math.min(ms, 90) : ms * gon));
        const seats = () => t.seats();
        const nameOf = g => (t.local && t.kind === 'chuyen') || g !== t.me ? kemGhe(seats(), g) : 'Bạn';
        const tileEl = i => board.querySelector(`[data-o="${i}"]`);
        const placeName = i => {
            const tile = C.TILES[i];
            if (tile.k === 'sap') { const s = shown.sap[i]; return s ? `sạp ${C.NAMES[s.h].toLowerCase()}` : 'sạp đóng cửa'; }
            if (tile.k === 'nha') { const g = C.HOMES.indexOf(i); return g === viewer ? 'nhà mình' : g < shown.n ? `nhà ${nameOf(g)}` : 'nhà hàng xóm'; }
            return { dinh: 'đình làng', do: 'hàng ông đồ', phao: 'quầy pháo', baucua: 'sòng bầu cua' }[tile.k];
        };

        // ---------- Khổ bàn ----------
        const khungCho = () => { const box = $('#cc-vong'), W = box.clientWidth, H = box.clientHeight, tren = Math.max(48, Math.min(64, H * .11)); return [W, H, { x: 3, y: tren, w: W - 6, h: H - tren - 6 }]; };
        function size() {
            const box = $('#cc-vong'), W = box.clientWidth, H = box.clientHeight; if (!W || !H) return;
            if (canh) { canh.khung(...khungCho()); frame(); return; }
            let w = Math.floor(W / C.RONG), h = Math.floor((H - 46) / C.CAO); // chừa chỗ cho biển sạp vàng phía trên
            w = Math.min(w, Math.floor(h * 1.45), 90); h = Math.min(h, Math.floor(w * 1.3), 82);
            cw = w; ch = h; board.style.setProperty('--cw', w + 'px'); board.style.setProperty('--ch', h + 'px'); board.style.setProperty('--o', Math.min(w, h) + 'px'); board.classList.toggle('nho', h < 42);
            if (shown) horses();
        }
        const watch = new ResizeObserver(size); watch.observe($('#cc-vong'));

        // ---------- Chợ 3D: dựng xong thì nút của từng ô được đặt đè đúng chỗ sạp ----------
        const nut = [...board.querySelectorAll('[data-o]')];
        function place() {
            if (!canh || closed) return;
            nut.forEach((el, i) => { const r = canh.o(i); el.style.cssText += `;left:${r.x.toFixed(1)}px;top:${r.y.toFixed(1)}px;width:${r.w.toFixed(1)}px;height:${r.h.toFixed(1)}px`; });
            const rong = canh.co; root.classList.toggle('cc-nho', rong < 62); cw = ch = Math.max(30, rong); board.style.setProperty('--o', Math.min(104, Math.max(40, rong)) + 'px');
        }
        const baySap = (c, i) => { const s = shown.sap[i]; c.sap(i, { hinh: s ? goods(s.h) : null, them: s ? s.l + (shown.su === 'giaothua' ? 3 : 0) : 0 }); };
        const datNgua = c => c.ngua(shown.p.map((p, g) => ({ nv: p.nv, pos: p.pos, minh: g === viewer })));
        function scene() { // đưa ván đang diễn vào cảnh
            if (!canh || !shown) return;
            C.TILES.forEach((tile, i) => { if (tile.k === 'sap') baySap(canh, i); });
            canh.lan(shown.sap[shown.lan] ? shown.lan : -1); canh.vang(shown.sap[shown.vang] ? shown.vang : -1); canh.gio(gioCua(shown)); horses();
        }
        const quanh = g => { const o = C.TILES[shown.p[g].pos]; return C.TILES.map((_, i) => i).filter(i => Math.abs(C.TILES[i].x - o.x) + Math.abs(C.TILES[i].y - o.y) <= 3); };
        /** Đưa máy quay tới chỗ đáng xem. ep: người chơi vừa bấm, thôi giữ chỗ họ đã kéo tới. */
        function frame(ep) {
            if (!canh || !shown || busy || (!ep && (canh.tuDo || Date.now() < dungTay))) return;
            const rong = $('#cc-vong').clientWidth >= 700; // màn rộng thì nhìn cả chợ đã đủ to
            const che = Math.min(rong ? 240 : 175, $('.cc-hud').offsetHeight + 10), chua = Math.min(che, 96, $('#cc-vong').clientHeight * .18); // tấm chữ phía trên đang che ngần này; tấm dài (kể chuyện phiên trước) thì vài giây là tắt, không thu nhỏ chợ vì nó
            if (caCho || viewer < 0 || shown.het) return canh.nhin(null, 1, chua);
            if (t.chosen(viewer)) { if (rong) canh.nhin(null, 1, chua); return; } // đang đợi người khác: khỏi kéo máy đi đâu
            const tu = shown.p[viewer].pos;
            if (sel) return canh.nhin([tu, ...C.path(tu, sel.to, sel.c)], rong ? 1.7 : 2.6, che);
            if (card) return canh.nhin([tu, ...C.ways(tu, card).keys()], rong ? 1.7 : 2.6, che);
            if (rong) return canh.nhin(null, 1, chua);
            canh.nhin(quanh(viewer), 2.3);
        }
        const look = (list, sat = 2.1) => { if (canh && !fast && !calm()) canh.nhin(list, sat, 120); };
        if (coBaChieu()) {
            // Máy mạnh dựng kịp ngay thì vào thẳng chợ 3D. Máy yếu (hay mạng chậm) thì sau nửa giây hiện bàn phẳng cho chơi luôn,
            // chợ 3D dựng dần phía sau rồi thay vào lúc không ai đang đi.
            let manh = (window.May?.muc ?? 'du') === 'du' && !(navigator.hardwareConcurrency <= 4) && !(navigator.deviceMemory <= 4);
            root.classList.add('cc-cho-canh');
            const hienPhang = () => { if (!canh && !closed) root.classList.remove('cc-cho-canh'); };
            setTimeout(() => { if (manh && moi) setTimeout(hienPhang, 1700); else hienPhang(); }, 500); // máy mạnh đã tải xong thì đợi thêm chút, khỏi thấy bàn phẳng chớp qua
            const xongDien = async () => { while (!closed && (busy || !shown || document.hidden || ngon.size)) await new Promise(xong => setTimeout(xong, 150)); };
            let moi = null;
            (async () => {
                const mod = await Nhac.nhuong(import('./chen-canh.js?v=nhanh1'));
                if (closed) return;
                const luc = performance.now();
                moi = mod.dungCho($('#cc-canh'), { nhe: calm() || document.documentElement.dataset.canh === 'it', calm: calm(), nha: C.HOMES, o: C.TILES, ke: C.NEXT, mauGhe: COLOR, doi: place });
                dangDung = moi;
                if (performance.now() - luc > 90) manh = false; // mới bước đầu đã ì thì là máy yếu, cho chơi bàn phẳng ngay
                await moi.chuanBi(...khungCho(), shown ? [() => C.TILES.forEach((tile, i) => { if (tile.k === 'sap') baySap(moi, i); }), () => datNgua(moi)] : [], () => root.classList.contains('cc-cho-canh'));
                await xongDien();
                if (closed) return;
                canh = moi; dangDung = null;
                root.classList.remove('cc-cho-canh'); root.classList.add('cc-3d'); herd.innerHTML = ''; $('[data-c=xa]').hidden = false;
                size(); if (shown) { draw(); frame(true); }
            })().catch(error => { console.warn('Không dựng được chợ 3D:', error); if (!closed) moi?.dong(); canh = dangDung = null; root.classList.remove('cc-cho-canh', 'cc-3d'); size(); if (shown) draw(); });
        }

        // ---------- Ngựa ----------
        function spot(i, g, here) {
            const [x, y] = XY(i), k = Math.max(0, here.indexOf(g));
            const off = [[[0, 0]], [[-.21, 0], [.21, 0]], [[-.23, -.07], [.23, -.07], [0, .12]], [[-.21, -.13], [.21, -.13], [-.21, .12], [.21, .12]]][Math.max(0, here.length - 1)][k];
            return [(x + .5 + off[0]) * cw, (y + .7 + off[1]) * ch];
        }
        const herdSize = () => Math.max(Math.min(cw, ch) * .7, Math.min(34, cw * .8)); // máy nhỏ: ngựa vẫn phải nhìn ra
        const at = ([x, y], lift = 0) => { const s = herdSize(); return `translate(${(x - s / 2).toFixed(1)}px, ${(y - s * .68 - lift).toFixed(1)}px)`; };
        function horses() {
            if (canh) { datNgua(canh); return; }
            if (herd.children.length !== shown.n) herd.innerHTML = shown.p.map((p, g) => `<div class="cc-con" data-con="${g}" style="--mau:${COLOR[g]}"><i></i><img src="${horse(g)}" alt="" draggable="false"><img class="cc-phi" src="${horse(g, true)}" alt="" draggable="false"></div>`).join(''); // nạp sẵn dáng phi cho khỏi chớp
            shown.p.forEach((p, g) => {
                const el = herd.children[g], here = shown.p.map((_, i) => i).filter(i => shown.p[i].pos === p.pos);
                el.style.width = el.style.height = herdSize() + 'px'; el.style.transform = at(spot(p.pos, g, here)); el.style.zIndex = 2 + XY(p.pos)[1];
                el.classList.toggle('minh', g === viewer);
            });
        }
        /** Cả đàn cùng phi từng ô một tới chỗ mới. */
        async function gallop(di) {
            if (canh) {
                const nhanh = fast || calm(), xa = Math.max(...di.map(x => x.c));
                if (!nhanh) for (const x of di) for (let k = 0; k < x.c; k++) play('giay', { vol: .25, pitch: 1 + x.g * .08, delay: (190 * k + 140) / 1000 });
                return canh.phi(di, nhanh ? 60 : 190 * xa + 200);
            }
            const jobs = di.map(({ g, c, tu, to, qua: path }) => {
                const el = herd.children[g];
                const final = di.filter(x => x.to === to).map(x => x.g), frames = [];
                path.forEach((i, k) => {
                    const here = k === c ? final : k === 0 ? di.filter(x => x.tu === tu).map(x => x.g) : [g], p = spot(i, g, here);
                    frames.push({ transform: at(p), offset: k / c });
                    if (k < c) { const next = spot(path[k + 1], g, k + 1 === c ? final : [g]); frames.push({ transform: at([(p[0] + next[0]) / 2, (p[1] + next[1]) / 2], ch * .28), offset: (k + .5) / c }); }
                });
                const ms = fast || calm() ? 60 : 130 * c + 120;
                const dx = XY(path[c])[0] - XY(path[0])[0] || XY(path[1])[0] - XY(path[0])[0];
                el.style.zIndex = 20; el.classList.add('phi'); el.querySelectorAll('img').forEach(img => { img.style.transform = dx > 0 ? 'scaleX(-1)' : ''; });
                el.style.transform = at(spot(to, g, final));
                if (!fast && !calm()) for (let k = 0; k < c; k++) play('giay', { vol: .3, pitch: 1 + g * .08, delay: (130 * k + 120) / 1000 });
                return el.animate(frames, { duration: ms, easing: 'linear' }).finished.catch(() => {}).then(() => {
                    el.classList.remove('phi'); el.style.zIndex = 2 + XY(to)[1];
                    if (!fast) Vfx.burst(el, 'la', { n: 5, power: 120 });
                });
            });
            await Promise.all(jobs);
        }

        // ---------- Vẽ ----------
        function tiles() {
            const S = shown, qua = sel && viewer >= 0 && !busy && !t.chosen(viewer) ? C.path(S.p[viewer].pos, sel.to, sel.c).slice(1) : [];
            C.TILES.forEach((tile, i) => {
                const el = tileEl(i); let label = '';
                if (tile.k === 'sap') {
                    const s = S.sap[i], key = s ? s.h + s.l + (S.lan === i ? 'L' : '') + S.su : 'x';
                    if (el.dataset.key !== key) {
                        const fresh = (el.dataset.key === 'x' || el.dataset.ban) && s; delete el.dataset.ban;
                        el.dataset.key = key; el.classList.toggle('dong', !s);
                        el.querySelector('.cc-hang').innerHTML = s ? `<img src="${goods(s.h)}" alt="" draggable="false">${S.su === 'hoa' && tile.loai === 'hoa' ? '<em class="cc-x2">×2</em>' : ''}` : '<em>Nghỉ</em>';
                        el.querySelector('small').textContent = s ? TAG[s.h] : '';
                        const them = s ? s.l + (S.su === 'giaothua' ? 3 : 0) : 0;
                        el.querySelector('.cc-them').textContent = them ? `+${them}` : ''; el.querySelector('.cc-lan').hidden = !(s && S.lan === i);
                        if (fresh && !calm()) Vfx.pop(el.querySelector('.cc-hang'), 1.4);
                    }
                    label = s ? `Sạp ${C.NAMES[s.h].toLowerCase()}${s.l ? `, kèm ${s.l} lộc` : ''}` : 'Sạp đang nghỉ';
                } else label = placeName(i);
                const mine = !busy && viewer >= 0 && !S.het ? C.options(S, viewer).filter(x => x.to === i && (!card || x.c === card)) : [];
                const dich = sel?.to === i;
                el.classList.toggle('vang', S.vang === i && !!S.sap[i]);
                el.classList.toggle('co-ngua', S.p.some(p => p.pos === i));
                el.classList.toggle('toi', !trapping && !t.chosen(viewer) && !!card && mine.length > 0);
                el.classList.toggle('chon', !!dich);
                el.classList.toggle('duong', !canh && qua.includes(i) && i !== sel?.to);
                el.classList.toggle('cai', trapping && tile.k === 'sap');
                const badge = el.querySelector('.cc-buoc'), show = !t.chosen(viewer) && (card ? mine : []);
                badge.innerHTML = dich ? `${sel.c}` : show && show.length ? [...new Set(show.map(x => x.c))].join('·') : ''; badge.hidden = !badge.innerHTML;
                // Đã chọn lá hay chỗ tới: ô nào đưa món đang thiếu, ô nào tới là đủ bộ
                const gop = !S.het && !trapping && !t.chosen(viewer) && (dich || (card && mine.length)) ? gopBo(S, viewer, i) : null, can = el.querySelector('.cc-gop-o');
                can.hidden = !gop; if (gop) { can.textContent = gop.xong ? `đủ +${gop.diem}` : 'cần'; can.classList.toggle('xong', gop.xong); }
                el.querySelector('.cc-bay').hidden = trap !== i;
                el.setAttribute('aria-label', label + (S.vang === i && S.sap[i] ? ', sạp vàng' : '') + (mine.length ? `, tới được bằng lá ${[...new Set(mine.map(x => x.c))].join(', ')}` : '') + (trap === i ? ', bạn đã cài pháo' : '') + (gop ? gop.xong ? `, tới là đủ ${TEN_BO[gop.loai]}` : ', có món đang thiếu' : ''));
            });
            board.classList.toggle('dang-chon', !!card && !trapping && !S.het && viewer >= 0 && !t.chosen(viewer)); // đang chọn đường: chỉ ghi tên ô tới được
            const chip = $('[data-c=vang]'), v = S.sap[S.vang];
            chip.hidden = !v || S.het || busy;
            if (v) { const key = S.vang + v.h; if (chip.dataset.key !== key) { chip.dataset.key = key; chip.innerHTML = `<img src="${goods(v.h)}" alt=""><span><b>Sạp vàng +${C.VANG}</b><small>${C.NAMES[v.h]}</small></span>`; } }
            if (!canh) return;
            const me = viewer >= 0 && !busy && !S.het && !t.chosen(viewer) ? S.p[viewer] : null, sang = [];
            if (me && trapping) C.STALLS.forEach(i => sang.push({ i, k: 'cai' }));
            else if (me && card) for (const i of C.ways(me.pos, card).keys()) if (i !== sel?.to) sang.push({ i, k: C.TILES[i].k === 'sap' && !S.sap[i] ? 'nghi' : 'toi' });
            if (me && sel) sang.push({ i: sel.to, k: 'chon' });
            canh.sang(sang); canh.duong(me && sel ? C.path(me.pos, sel.to, sel.c) : []);
        }
        function chips() {
            const S = shown, live = seats(), list = $('#cc-ghe');
            if (list.children.length !== S.n) list.innerHTML = S.p.map((p, g) => `<li style="--mau:${COLOR[g]}"><button type="button" data-ghe="${g}"><span class="mat" ${g === t.me ? 'id="b-mat"' : ''}><img alt=""><em class="cc-may-nhan" hidden>máy</em></span><b></b><strong></strong><span class="cc-la"></span><i class="cc-xong" hidden>✓</i></button><q hidden></q></li>`).join('');
            S.p.forEach((p, g) => {
                const li = list.children[g], img = li.querySelector('img'), src = face(p.nv, li.dataset.mood || 'hoi');
                if (img.getAttribute('src') !== src) img.src = src;
                const [ten, ghe] = nameOf(g).split(' · ghế '), duoi = (ghe ? ` · ghế ${esc(ghe)}` : '') + (S.doi ? (g % 2 ? ' · Ngoại' : ' · Nội') : '');
                li.querySelector('b').innerHTML = `<span>${esc(ten)}</span>${duoi ? `<em>${duoi}</em>` : ''}`;
                li.querySelector('strong').textContent = scores[g] ?? 0;
                li.querySelector('.cc-la').innerHTML = p.tay.map(c => `<i>${c}</i>`).join('');
                const may = !!(live[g]?.bot || live[g]?.off); li.querySelector('.cc-may-nhan').hidden = !may; // máy đi, hoặc đang đi hộ người vắng
                li.querySelector('.cc-xong').hidden = !(t.chosen(g) && !busy && !S.het && (t.kind === 'mang' || t.kind === 'chuyen'));
                li.classList.toggle('minh', g === viewer); li.classList.toggle('vang', !!live[g]?.off);
                li.querySelector('button').setAttribute('aria-label', `${nameOf(g)}${may ? ' (máy đi)' : ''}, ${scores[g] ?? 0} lộc, còn lá ${p.tay.join(' ')}`);
            });
        }
        const totals = S => S.p.map((_, g) => C.score(S, g).tong);
        function basketRow(gio, moi) {
            const slot = (h, small) => `<i class="${gio[h] ? 'co' : ''}${h === moi ? ' moi' : ''}"><img src="${goods(h)}" alt="">${gio[h] > 1 && !small ? `<em>${gio[h]}</em>` : ''}</i>`;
            return `<span class="cc-bo"><small>Mâm</small>${C.FRUITS.map(h => slot(h)).join('')}</span><span class="cc-bo"><small>Bánh</small>${C.CAKE.map(h => slot(h)).join('')}</span>`;
        }
        function mam() {
            const g = viewer >= 0 ? viewer : 0, gio = C.basket(shown, g), x = C.parts(shown, g);
            const moi = !busy && viewer >= 0 && sel && !shown.het && !t.chosen(viewer) ? monToi(shown, viewer, sel.to) : null;
            const le = (ten, n, ...mon) => `<small class="${mon.includes(moi) ? 'moi' : ''}">${ten} <b>${n}</b></small>`;
            $('#cc-mam').innerHTML = `${basketRow(gio, moi)}<span class="cc-bo cc-le">${le('Hoa', x.canh, 'dao', 'mai')}${le('Đối', gio.do || 0, 'do')}${le('Gà', gio.ga || 0, 'ga')}</span>`;
        }
        function hand() {
            const box = $('#cc-tay'), S = shown;
            if (viewer < 0 || S.het) { box.innerHTML = ''; return; }
            const p = S.p[viewer], done = t.chosen(viewer);
            box.innerHTML = [1, 2, 3, 4, 5, 6].map(c => p.tay.includes(c) ? `<button type="button" class="cc-la-bai" data-la="${c}" aria-pressed="${(sel?.c || card) === c}" ${done || busy ? 'disabled' : ''} aria-label="Lá ${c} bước"><b>${c}</b><small>bước</small></button>` : '<span class="cc-la-bai het" aria-hidden="true"></span>').join('')
                + `<button type="button" class="cc-phao-nut" data-c="phao" aria-pressed="${trapping || trap >= 0}" ${done || busy || !p.phao ? 'disabled' : ''} aria-label="Cài pháo, còn ${p.phao} quả"><img src="art/3d/i-phao.webp?v=gam1" alt=""><b>${p.phao - (trap >= 0 ? 1 : 0)}</b></button>`;
        }
        function foot() {
            const b = $('#cc-chot'), S = shown;
            b.classList.remove('gap');
            if (busy) { b.textContent = 'Tua nhanh ⏩'; b.disabled = false; return; }
            if (S.het) { b.textContent = 'Xem bảng lộc'; b.disabled = false; return; }
            if (viewer < 0) { b.textContent = 'Bạn đang xem'; b.disabled = true; return; }
            if (t.chosen(viewer)) {
                const live = seats(), left = live.map((_, g) => g).filter(g => !t.chosen(g)), noi = left.filter(g => live[g].noi);
                b.textContent = !left.length ? 'Đang lật bài…' : noi.length ? `Đã chốt. ${noi.map(nameOf).join(', ')} đang nối lại…` : `Đã chốt. Đợi ${left.map(nameOf).join(', ')}…`;
                b.disabled = true; return;
            }
            const left = t.deadline?.() ?? 0, gio = left && left <= 15 ? ` (${left}s)` : '';
            if (sel) { b.innerHTML = `<span>Chốt: ${sel.c} bước tới ${esc(placeName(sel.to))}${gio}</span><small>${thuong(S, viewer, sel.to).nut}</small>`; b.disabled = false; }
            else { b.textContent = (trapping ? 'Chạm một sạp để cài pháo' : card ? `Đã chọn ${card} bước · Chạm một ô viền sáng` : 'Chọn lá bước, hoặc chạm chỗ muốn tới') + gio; b.disabled = true; }
            b.classList.toggle('gap', !!gio && left <= 8);
        }
        // Giữa bàn: chuyện của phiên, chỗ đang định tới và ai có thể đụng
        function middle() {
            const S = shown; if (busy) return;
            if (S.het) { center.innerHTML = '<p class="cc-to-nho">Chợ đã tan. Chúc mừng năm mới!</p>'; return; }
            const event = S.su ? `<div class="cc-su"><b>${C.EVENTS[S.su].ten}</b><span>${C.EVENTS[S.su].ta}</span></div>` : '';
            let body = '';
            if (viewer >= 0 && sel && !t.chosen(viewer)) {
                const to = sel.to, tile = C.TILES[to], stall = tile.k === 'sap' && S.sap[to];
                const rivals = S.p.map((_, o) => o).filter(o => !C.same(S, o, viewer)).map(o => ({ o, cards: [...new Set(C.options(S, o).filter(x => x.to === to).map(x => x.c))].sort((a, b) => a - b) })).filter(x => x.cards.length);
                const my = C.reach(S, viewer, sel.c, to);
                const { dai: gain, bo } = thuong(S, viewer, to);
                const dongBo = !bo ? '' : `<p class="cc-gop${bo.xong ? ' xong' : ''}">${bo.mon.map(m => `<i class="${m.moi ? 'moi' : m.co ? 'co' : ''}"><img src="${goods(m.h)}" alt=""></i>`).join('')}<b>${bo.xong ? `Đủ ${TEN_BO[bo.loai]} +${bo.diem}` : conThieu(bo).replace(/^c/, 'C')}</b></p>`;
                const risk = !stall ? '' : !rivals.length ? '<p class="cc-chac">Không ai tới được. Chắc ăn!</p>' : `<ul class="cc-dung">${rivals.map(({ o, cards }) => {
                    const best = Math.min(...cards.map(c => C.reach(S, o, c, to)));
                    const [cls, word] = best < my ? ['thua', 'giành mất'] : best === my ? (S.p[viewer].nv === 'ba' ? ['thang', 'bằng bước, Bà được'] : ['hoa', 'bằng bước']) : ['thang', 'chậm hơn bạn'];
                    return `<li class="${cls}" style="--mau:${COLOR[o]}"><img src="${face(S.p[o].nv)}" alt=""><span>${esc(nameOf(o))} <small>${word}, lá ${cards.join(', ')}</small></span></li>`;
                }).join('')}</ul>`;
                body = `<div class="cc-dich"><div class="cc-du${to === S.vang && stall ? ' vang' : ''}">${stall ? `<img src="${goods(stall.h)}" alt="">` : ''}<p><b>${to === S.vang && stall ? 'Sạp vàng: ' : ''}${esc(placeName(to))}</b><span>${gain}</span></p></div>${dongBo}${risk}</div>`;
            } else if (trapping) body = '<p class="cc-to-nho">Ai tới sạp cài pháo phiên này sẽ bỏ chạy. Chỉ mình bạn thấy.</p>';
            else if (recap.length) { // gói lại một dòng (ưu tiên chuyện của mình), chạm mới xổ ra, khỏi che chợ
                const cuaToi = viewer >= 0 && [...recap].reverse().find(x => x.includes(`>${esc(nameOf(viewer))}</b>`));
                body = moRecap ? `<button type="button" class="cc-recap" data-c="chuyen">${recap.slice(-6).map(x => `<span>${x}</span>`).join('')}</button>` : `<button type="button" class="cc-tin1" data-c="chuyen"><span>${cuaToi || recap.at(-1)}</span>${recap.length > 1 ? `<i>+${recap.length - 1}</i>` : ''}</button>`;
            }
            $('.cc-hud').classList.toggle('day', !canh && viewer >= 0 && !!sel && !t.chosen(viewer) && C.TILES[sel.to].y < C.CAO / 2); // bàn phẳng: thẻ né nửa bàn đang định tới
            center.innerHTML = event + body;
        }
        // Tới ô đó thì giỏ nhận món gì (sạp bánh đưa đúng nguyên liệu đang thiếu)
        function monToi(S, g, i) {
            const tile = C.TILES[i]; if (tile.k === 'do') return 'do';
            const stall = tile.k === 'sap' && S.sap[i]; if (!stall || stall.h === 'lixi') return null;
            if (stall.h !== 'banh') return stall.h;
            const gio = C.basket(S, g); return [...C.CAKE].sort((a, b) => (gio[a] || 0) - (gio[b] || 0))[0];
        }
        // Món đó giúp gì cho bộ đang dở: đủ bộ (kèm số lộc tăng) hay thêm một món còn thiếu. Hoa, gà, lì xì không ghép bộ.
        const TEN_BO = { banh: 'bộ bánh', mam: 'mâm quả', doi: 'đôi câu đối' };
        const tenMon = h => C.NAMES[h].toLowerCase();
        const conThieu = bo => bo.thieu.length === 1 ? `còn thiếu ${tenMon(bo.thieu[0].h)}` : `còn thiếu ${bo.thieu.length} món`;
        function gopBo(S, g, i) {
            const h = monToi(S, g, i); if (!h) return null;
            const gio = C.basket(S, g), co = x => gio[x] || 0;
            const loai = h === 'do' ? 'doi' : C.CAKE.includes(h) ? 'banh' : C.FRUITS.includes(h) ? 'mam' : null;
            if (!loai || (loai === 'doi' && !(co('do') % 2))) return null; // một vế lẻ chưa phải món đang thiếu
            const lop = co(h) + 1;
            const mon = loai === 'doi' ? [{ h, co: true }, { h, moi: true }] : (loai === 'banh' ? C.CAKE : C.FRUITS).map(x => ({ h: x, moi: x === h, co: x !== h && co(x) >= lop }));
            const thieu = mon.filter(m => !m.co && !m.moi);
            if (thieu.length && loai === 'mam' && lop > 1) return null; // quả đã có rồi
            const phan = loai === 'mam' ? 'qua' : loai, diem = C.parts(S, g, { ...gio, [h]: lop })[phan] - C.parts(S, g)[phan];
            return { h, loai, mon, thieu, xong: !thieu.length, diem };
        }
        // Tới ô đó thì được gì: thẻ giữa bàn đọc câu dài, nút chốt đọc câu ngắn
        function thuong(S, g, i) {
            const tile = C.TILES[i], bo = gopBo(S, g, i), du = bo?.xong ? `Đến đây đủ ${TEN_BO[bo.loai]} +${bo.diem}` : '';
            if (tile.k !== 'sap') {
                const nha = C.HOMES.indexOf(i) === g, day = S.p[g].phao >= 2;
                const [dai, nut] = { dinh: ['Thắp hương, được 3 lộc.', 'Được 3 lộc'], do: ['Ông đồ cho một vế đối.', du || 'Được một vế đối'], phao: day ? ['Túi pháo đã đầy, đổi ra lộc.', 'Đổi pháo ra lộc'] : ['Được thêm một quả pháo.', 'Được thêm một quả pháo'], baucua: ['Xóc bầu cua: 2 tới 8 lộc.', 'Được 2 tới 8 lộc'], nha: nha ? ['Về nhà được 3 lộc.', 'Được 3 lộc'] : ['Xông đất được lộc.', 'Xông đất được lộc'] }[tile.k];
                return { dai, nut, bo };
            }
            const stall = S.sap[i]; if (!stall) return { dai: 'Sạp đang nghỉ, tới cũng không có gì mua.', nut: 'Sạp nghỉ, không được gì' };
            const kem = stall.l + (i === S.vang ? C.VANG : 0) + (S.su === 'giaothua' ? 3 : 0), them = kem ? `, kèm ${kem} lộc` : '';
            if (stall.h === 'lixi') return { dai: 'Lì xì: 3 tới 8 lộc.' + (kem ? ` Kèm ${kem} lộc.` : ''), nut: `Được ${3 + kem} tới ${8 + kem} lộc` };
            const h = monToi(S, g, i), ten = tenMon(h);
            if (bo) return { dai: `Được ${ten}${them}.`, nut: du ? du + them : `Được ${ten}${them}, ${conThieu(bo)}`, bo };
            const gio = C.basket(S, g), so = S.su === 'hoa' && (h === 'dao' || h === 'mai') ? 2 : 1;
            const now = C.parts(S, g), next = C.parts(S, g, { ...gio, [h]: (gio[h] || 0) + so }), up = ['qua', 'banh', 'doi', 'hoa', 'ga'].reduce((a, k) => a + next[k] - now[k], 0) + kem;
            return { dai: `${C.NAMES[h]}: ${up > 0 ? `+${up} lộc ngay` : 'để dành ghép bộ'}.`, nut: `Được ${ten}${up > 0 ? `, +${up} lộc` : ' để ghép bộ'}` };
        }
        function header() {
            const S = shown, k = gioCua(S);
            $('#cc-phien').innerHTML = `<i>Phiên </i>${S.r}/${S.rounds}`; $('#cc-gio').textContent = GIO[k][1] + (t.kind === 'ngay' ? ' · hôm nay' : '');
            if (root.dataset.gio !== GIO[k][0]) { root.dataset.gio = GIO[k][0]; if (!closed && typeof App !== 'undefined') App.gameMusic(k >= 4 ? 'gay' : k === 3 ? 'dem' : 'hoi'); }
        }
        function draw() {
            if (closed || !shown) return;
            if (!busy) { viewer = t.kind === 'chuyen' ? viewer : t.me; if (!shown.het && viewer >= 0 && t.chosen(viewer)) { sel = null; card = 0; trapping = false; } }
            header(); tiles(); chips(); mam(); hand(); foot(); middle(); scene(); frame();
        }

        // ---------- Chọn nước ----------
        const canPick = () => !busy && !closed && shown && !shown.het && viewer >= 0 && !t.chosen(viewer) && $('#cc-che').hidden;
        function tapCard(c) {
            if (!canPick()) return;
            const same = (sel?.c || card) === c; card = same ? 0 : c; sel = null; trapping = false; play('cham', { note: c }); rung(8); caCho = false; draw(); frame(true);
        }
        function tapTile(i) {
            if (busy) { fast = true; return; }
            if (!shown) return;
            if (!canPick()) return peek(i);
            if (trapping) { if (C.TILES[i].k !== 'sap') { App.showToast('Pháo chỉ cài ở sạp hàng.'); return; } trap = trap === i ? -1 : i; trapping = false; play('chop'); draw(); if (trap === i) Vfx.burst(tileEl(i), 'tia', { n: 10 }); return; }
            let moves = C.options(shown, viewer).filter(x => x.to === i).sort((a, b) => a.c - b.c);
            if (card && moves.some(x => x.c === card)) moves = moves.filter(x => x.c === card);
            if (!moves.length) { card = 0; sel = null; draw(); peek(i); return; }
            const now = sel?.to === i ? moves.findIndex(x => x.c === sel.c) : -1;
            const pick = moves[(now + 1) % moves.length];
            sel = { c: pick.c, to: pick.to }; $('#cc-xem').hidden = true; play('nac'); rung(10); draw(); frame(true); if (!canh) Vfx.ring(tileEl(i), { size: cw * 1.6 });
        }
        async function confirm() {
            if (busy) { fast = true; return; }
            if (shown?.het) { final(); return; }
            if (!canPick() || !sel) return;
            const g = viewer, move = { ...sel, q: trap };
            play('chop'); rung(18); Vfx.burst($('#cc-chot'), 'sao', { n: 12 });
            const sent = t.submit(g, move);
            if (t.kind === 'chuyen') { sel = null; card = 0; trap = -1; trapping = false; if (!busy && t.pending().length) cover(t.pending()[0]); }
            else if (!busy) { sel = null; card = 0; }
            if (!busy) draw();
            if (!await sent && !closed && !busy) { draw(); }
        }
        function peek(i) { // Xem một ô có gì
            const tile = C.TILES[i], box = $('#cc-xem'); if (!shown) return;
            const s = tile.k === 'sap' && shown.sap[i];
            const info = tile.k === 'sap' ? (s ? `${C.NAMES[s.h]}${s.h === 'banh' ? ': ai mua được đúng món mình còn thiếu' : C.FRUITS.includes(s.h) ? `, chữ “${C.CHU[s.h]}” trong mâm cầu vừa đủ xài` : ''}.${s.l ? ` Chủ sạp kèm ${s.l} lộc.` : ''}` : 'Sạp đang nghỉ. Phiên sau có thể bày hàng mới.') : { dinh: 'Ghé thắp hương được 3 lộc.', do: 'Được một vế đối. Đủ đôi được 8 lộc.', phao: 'Được thêm một quả pháo (tối đa 2).', baucua: 'Đặt một con, trúng càng nhiều lộc càng to.', nha: 'Về nhà mình +3. Ghé nhà người ta là xông đất, cả hai được lộc.' }[tile.k];
            const who = shown.p.map((p, g) => p.pos === i ? nameOf(g) : '').filter(Boolean);
            box.innerHTML = `<header><h3>${esc(placeName(i).replace(/^./, c => c.toUpperCase()))}</h3><button type="button" class="cc-dong" aria-label="Đóng">×</button></header><p>${info}</p>${who.length ? `<p><small>Đang đứng đây: ${esc(who.join(', '))}</small></p>` : ''}`;
            box.hidden = false; box.querySelector('.cc-dong').onclick = () => { box.hidden = true; };
        }
        function sheet(kind, g) {
            const box = $('#cc-xem'); if (!shown) return;
            const who = g ?? (viewer >= 0 ? viewer : 0), x = C.parts(shown, who), gio = C.basket(shown, who), p = shown.p[who];
            if (!box.hidden && box.dataset.kind === kind + who) { box.hidden = true; return; }
            box.dataset.kind = kind + who; chat?.toggle(false); if (voice) voice.hidden = true;
            const close = '<button type="button" class="cc-dong" aria-label="Đóng">×</button>';
            if (kind === 'luat') { box.hidden = true; HuongDan.mo('chencho'); return; }
            box.innerHTML = `<header><img src="${face(p.nv)}" alt=""><h3>Giỏ của ${esc(nameOf(who))}${shown.doi ? ' và đồng đội' : ''}</h3>${close}</header><p class="cc-meo-nho">${meo(p.nv)}</p><div class="cc-mam">${basketRow(gio)}</div>
                <dl class="cc-tinh-loc">${[['Mâm cầu vừa đủ xài', x.qua], [`Bánh chưng (${x.noi} nồi)`, x.banh], [`Câu đối (${gio.do || 0} vế)`, x.doi], [`Đào mai (${x.canh} cành)`, x.hoa], ['Gà cúng', x.ga], ['Lộc nhặt được', x.loc]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}<div class="tong"><dt>Cộng</dt><dd>${C.score(shown, who).tong}</dd></div></dl><small>Cuối chợ, nhà nhiều cành hoa nhất được thêm 6 lộc.</small>`;
            box.hidden = false; box.querySelector('.cc-dong').onclick = () => { box.hidden = true; };
        }
        function cover(g) { // Chuyền máy: che bài trước khi đưa người khác
            const box = $('#cc-che'), p = shown.p[g];
            viewer = -1; box.hidden = false;
            box.innerHTML = `<div><img src="${face(p.nv, 'ung')}" alt=""><p>Đưa máy cho</p><h2 style="color:${COLOR[g]}">${esc(nameOf(g))}</h2><small>Ngựa ${MAU[g]}. Người khác đừng nhìn nhé!</small><button type="button" class="btn btn-gold btn-lg">Mình là ${esc(nameOf(g))}</button><button type="button" class="text-button" data-c="thoat">Thoát phiên chợ</button></div>`;
            box.querySelector('.btn').onclick = () => { box.hidden = true; viewer = g; sel = null; card = 0; trap = -1; trapping = false; play('mo'); draw(); horses(); };
            draw();
        }

        // ---------- Diễn một phiên ----------
        function say(html, cls = '') { center.innerHTML = `<div class="cc-noi-to ${cls}">${html}</div>`; }
        function float(el, text, colour = '#ffe08a') {
            if (!el) return; const box = el.getBoundingClientRect(), s = document.createElement('span'); s.className = 'cc-bong'; s.textContent = text; s.style.cssText = `left:${box.left + box.width / 2}px;top:${box.top + box.height * .4}px;color:${colour}`;
            root.append(s); s.animate([{ translate: '-50% 0', opacity: 0, scale: .6 }, { translate: '-50% -18px', opacity: 1, scale: 1.15, offset: .2 }, { translate: '-50% -46px', opacity: 0, scale: 1 }], { duration: 1200, easing: 'ease-out' }).finished.then(() => s.remove(), () => s.remove());
        }
        async function flyImg(from, to, src, size = 54) {
            if (!from || !to || fast || calm()) return;
            const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), img = document.createElement('img'); img.src = src; img.alt = ''; img.className = 'cc-bay-mon'; img.style.width = size + 'px';
            root.append(img);
            const p = (r, lift = 0) => `translate(${r.left + r.width / 2 - size / 2}px, ${r.top + r.height / 2 - size / 2 - lift}px)`;
            await img.animate([{ transform: p(a) + ' scale(.8)' }, { transform: `translate(${(a.left + a.width / 2 + b.left + b.width / 2) / 2 - size / 2}px, ${Math.min(a.top, b.top) - 60}px) scale(1.5)`, offset: .45 }, { transform: p(b) + ' scale(.55)' }], { duration: 620, easing: 'ease-in-out' }).finished.catch(() => {});
            img.remove();
        }
        const chip = g => $('#cc-ghe').children[g];
        function bubble(g, text, go) { // go: tin người thật gõ, dài nên hiện dưới đúng người đó
            const o = $('.cc-phien'), gon2 = !go && o.clientWidth >= 120 && matchMedia('(orientation:portrait)').matches; // điện thoại dựng: câu của họ hàng nằm gọn trong ô đếm phiên, không che nút hay chợ
            const q = (gon2 ? o : chip(g))?.querySelector('q'); if (!q || !text) return; root.querySelectorAll('.cc-ghe q,.cc-phien q').forEach(x => { x.hidden = true; }); q.textContent = gon2 ? `${nameOf(g)}: ${text}` : text; q.style.setProperty('--mau', COLOR[g]); q.hidden = false; // mỗi lúc một người nói cho khỏi đè nhau
            clearTimeout(q._t); q._t = setTimeout(() => { q.hidden = true; }, 2400);
            // Người nhà nói câu của mình bằng đúng giọng ở bàn bài. Tin người thật gõ thì không đọc; lướt nhanh hay mạng chậm thì chỉ hiện chữ.
            if (!go && !fast && typeof Giong !== 'undefined') Giong.cau('cho_' + shown.p[g].nv, text, { cham: 900 });
        }
        function mood(g, m) { const li = chip(g); if (!li) return; li.dataset.mood = m; li.querySelector('img').src = face(shown.p[g].nv, m); }
        function gain(g, l, from) { // cộng lộc nhặt được vào ván đang diễn
            if (!l) return; shown.p[g].loc += l; refresh(g, from);
        }
        function refresh(g, from) { // tính lại lộc trên đầu mọi người, người g được nhảy số
            const now = totals(shown), up = now[g] - (scores[g] || 0); scores = now;
            now.forEach((v, i) => { const el = chip(i)?.querySelector('strong'); if (el) el.textContent = v; });
            const li = chip(g); if (!li || up <= 0) return;
            Vfx.pop(li.querySelector('strong'), 1.5); float(from || li, `+${up}`);
            if (from && !fast) Vfx.fly(from, li.querySelector('.mat'), { n: Math.min(8, up + 2), kind: 'xu', size: 20, time: .6 });
        }
        const who = list => list.map(g => `<b style="color:${COLOR[g]}">${esc(nameOf(g))}</b>`);
        const join = list => list.length > 1 ? list.slice(0, -1).join(', ') + ' và ' + list.at(-1) : list[0] || '';
        const note = html => { recap.push(html); if (recap.length > 8) recap.shift(); };
        const tell = text => { $('#cc-doc').textContent = text.replace(/<[^>]+>/g, ''); };

        async function step(e, S) {
            const cuaToi = viewer >= 0 && (e.g === viewer || e.ai?.includes(viewer) || e.sot?.includes(viewer) || (Array.isArray(e.chu) ? e.chu.includes(viewer) : e.chu === viewer));
            gon = viewer < 0 || cuaToi || e.vang ? 1 : .65;
            if (e.i >= 0) look([e.i], e.t === 'chen' || e.t === 'phao' ? 2.4 : 2.1);
            if (cuaToi && e.t === 'chen') rung(60);
            if (cuaToi && e.t === 'phao' && e.sot.includes(viewer)) rung([80, 40, 80]);
            const name = e.g !== undefined ? who([e.g])[0] : '';
            const line = (html, extra = '', cls = '') => { say(`${extra}<p>${html}</p>`, cls); note(html); tell(html); };
            const img = (h, cls = 'to') => `<img class="${cls}" src="${goods(h)}" alt="">`;
            switch (e.t) {
                case 'giup': line(`Hàng xóm dúi cho ${name} ${e.l} lộc.`); play('xu'); gain(e.g, e.l, chip(e.g)); return wait(850);
                case 'muaphao': {
                    if (e.i < 0) { line('Đốt pháo mừng! Cả bàn được phát pháo.'); play('rit', { vol: .4 }); if (e.g === 0 && !fast) Vfx.fireworks(3, { area: [.1, .9, .1, .4] }); Vfx.burst(chip(e.g), 'tia', { n: 8 }); return wait(350); }
                    line(e.them ? `${name} được thêm một quả pháo.` : `${name} đầy túi pháo, đổi ra ${e.l} lộc.`); play('nac'); await flyImg(tileEl(e.i), chip(e.g), 'art/3d/i-phao.webp?v=gam1', 46); shown.p[e.g].phao += e.them; gain(e.g, e.l); return wait(450);
                }
                case 'dinh': {
                    const nha = C.TILES[e.i].k === 'nha';
                    line(nha ? `${name} ghé chào hàng xóm, được ${e.l} lộc.` : `${name} thắp hương ở đình, được ${e.l} lộc.`); play('chieng', { vol: .5 });
                    if (!fast) Vfx.glow(tileEl(e.i), { size: cw * 2.4 }); canh?.xu(e.i, 14); gain(e.g, e.l, tileEl(e.i)); return wait(750);
                }
                case 'venha': line(`${name} về nhà, mẹ dúi ${e.l} lộc.`); play('xu'); Vfx.burst(tileEl(e.i), 'mai', { n: 14 }); canh?.xu(e.i, 20); gain(e.g, e.l, tileEl(e.i)); return wait(750);
                case 'xongdat': line(`${name} xông đất nhà ${who([e.chu])[0]}. Lộc cho cả hai!`); play('xu'); Vfx.burst(tileEl(e.i), 'dao', { n: 16 }); gain(e.g, e.l, tileEl(e.i)); gain(e.chu, 1); return wait(900);
                case 'lan': line(`Lân ghé sạp! ${name} được ${e.l} lộc.`, '', 'lon'); play('trong'); play('chieng', { delay: .2 }); Vfx.burst(tileEl(e.i), 'nhu', { n: 26 }); canh?.xu(e.i, 30); gain(e.g, e.l, tileEl(e.i)); return wait(900);
                case 'do': { line(`Ông đồ cho ${name} một vế đối.`); play('giay'); await flyImg(tileEl(e.i), chip(e.g), goods('do'), 50); const p = shown.p[e.g]; p.gio.do = (p.gio.do || 0) + 1; refresh(e.g); if (viewer >= 0) mam(); return wait(350); }
                case 'baucua': {
                    const dice = list => `<div class="cc-lac">${list.map(k => `<img src="art/3d/h-${CON[k][0]}.webp?v=tro7" alt="${CON[k][1]}">`).join('')}</div>`;
                    say(`${dice([0, 1, 2])}<p>${name} đặt <b>${CON[e.chon][1]}</b>…</p>`);
                    for (let i = 0; i < (fast || calm() ? 0 : 7); i++) { play('xucxac', { vol: .5 }); center.querySelectorAll('.cc-lac img').forEach(el => { const k = Math.floor(Math.random() * 6); el.src = `art/3d/h-${CON[k][0]}.webp?v=tro7`; }); await wait(90); }
                    line(`${name} đặt ${CON[e.chon][1]}, được ${e.l} lộc${e.l === 8 ? '. Trúng đậm!' : '.'}`, dice(e.lac));
                    center.querySelectorAll('.cc-lac img').forEach((el, k) => el.classList.toggle('trung', e.lac[k] === e.chon));
                    play(e.l > 2 ? 'xuroi' : 'xu'); canh?.xu(e.i, e.l * 4); gain(e.g, e.l, tileEl(e.i)); return wait(1000);
                }
                case 'phao': {
                    const el = tileEl(e.i);
                    play('rit', { vol: .5 }); if (!fast) { el.classList.add('chay'); await wait(350); el.classList.remove('chay'); }
                    play('no'); play('bum', { delay: .05 }); canh?.no(e.i); Vfx.burst(el, 'xac', { n: 46, power: 420 }); Vfx.burst(el, 'lua', { n: 14 }); Vfx.ring(el, { size: cw * 3, colour: '#ff7a3c' });
                    if (!fast) { Vfx.shake(board, 9); Vfx.flash('#ffd9a0', .35); }
                    e.sot.forEach(g => { mood(g, 'gat'); bubble(g, quip(shown.p[g].nv, 'phao')); if (!canh) Vfx.shake(herd.children[g], 7, 600); });
                    line(e.sot.length ? `ĐOÀNG! Pháo của ${join(who(e.chu))} nổ, ${join(who(e.sot))} bỏ chạy.` : `Đoàng! Pháo của ${join(who(e.chu))} nổ giữa sạp vắng.`, '<img class="to" src="art/3d/i-phao.webp?v=gam1" alt="">', 'do');
                    return wait(e.sot.length ? 1400 : 700);
                }
                case 'den': line(`${name} gan cóc tía, được đền ${e.l} lộc.`); gain(e.g, e.l, tileEl(e.i)); play('xu'); return wait(700);
                case 'chen': {
                    const el = tileEl(e.i);
                    play('bop'); play('trongcon', { delay: .08 }); Vfx.burst(el, 'khoi', { n: 16, power: 180 }); Vfx.burst(el, 'sao', { n: 10 });
                    if (!canh) e.ai.forEach(g => Vfx.shake(herd.children[g], 6, 500)); else if (!fast) canh.vaCham(e.i, e.ai, e.thang);
                    if (e.thang >= 0) { mood(e.thang, 'ung'); e.ai.filter(g => g !== e.thang).forEach(g => mood(g, 'gat')); bubble(e.thang, quip(shown.p[e.thang].nv, 'thang')); }
                    else e.ai.forEach(g => mood(g, 'gat'));
                    line(e.thang >= 0 ? `${join(who(e.ai))} chen nhau! ${who([e.thang])[0]} đi ít bước hơn nên tới trước.` : `${join(who(e.ai))} chen nhau, bằng bước nên hàng nằm lại.`, `<div class="cc-vs">${e.ai.map(g => `<img src="${face(shown.p[g].nv, g === e.thang ? 'ung' : 'gat')}" alt="" style="--mau:${COLOR[g]}">`).join('<b>VS</b>')}</div>`, 'lon');
                    return wait(1400);
                }
                case 'anui': bubble(e.g, quip(shown.p[e.g].nv, 'thua')); gain(e.g, e.l, tileEl(e.i)); return wait(350);
                case 'hang': {
                    const el = tileEl(e.i), stall = shown.sap[e.i], src = goods(e.h);
                    const extra = [e.lixi ? `có ${e.lixi} lộc` : '', e.them ? `kèm ${e.them} lộc` : ''].filter(Boolean).join(', ');
                    line(`${e.vang ? `${name} giành được SẠP VÀNG: ` : `${name} được `}${e.so > 1 ? '2 ' : ''}${C.NAMES[e.h].toLowerCase()}${extra ? ', ' + extra : ''}.`, `<img class="to" src="${src}" alt="">`, e.vang || e.g === viewer ? 'lon vang' : '');
                    if (e.g === viewer) { rung(e.vang ? [40, 50, 40, 50, 90] : [30, 40, 30]); if (!e.vang && !fast) Vfx.celebrate(1, center, { sound: false }); }
                    play(e.h === 'lixi' ? 'xuroi' : 'xu'); Vfx.burst(el, 'sao', { n: 12 }); canh?.xu(e.i, e.vang ? 70 : 24);
                    if (e.vang) { play('bigwin', { delay: .1 }); canh?.mung(e.i); canh?.vang(-1); if (!fast) Vfx.celebrate(2, center, { sound: false }); await wait(600); }
                    canh?.lay(e.i); if (e.i === shown.lan) canh?.lan(-1);
                    el.querySelector('.cc-hang').innerHTML = ''; el.querySelector('small').textContent = ''; el.querySelector('.cc-them').textContent = ''; el.querySelector('.cc-lan').hidden = true;
                    el.dataset.ban = '1'; el.dataset.key = ''; if (stall) shown.sap[e.i] = null;
                    await flyImg(el, chip(e.g), src, Math.max(48, cw * .8)); if (closed) return;
                    const p = shown.p[e.g]; if (e.h !== 'lixi') p.gio[e.h] = (p.gio[e.h] || 0) + e.so;
                    p.loc += e.lixi + e.them; refresh(e.g);
                    if (viewer >= 0) mam();
                    return wait(350);
                }
                case 'noibanh': {
                    if (t.me >= 0 && C.same(S, e.g, t.me)) tally.noi++;
                    mood(e.g, 'ung'); bubble(e.g, quip(shown.p[e.g].nv, 'du'));
                    line(`Nồi bánh chưng của ${name} thơm lừng!`, '<img class="to" src="art/3d/h-banhchung.webp?v=tro7" alt="">', 'lon vang'); play('bigwin'); canh?.mung(-1); if (!fast) Vfx.celebrate(2, center, { sound: false }); return wait(1500);
                }
                case 'ngu_qua': {
                    if (t.me >= 0 && C.same(S, e.g, t.me)) tally.mam++;
                    mood(e.g, 'ung'); bubble(e.g, quip(shown.p[e.g].nv, 'du'));
                    line(`${name} đủ mâm Cầu Vừa Đủ Xài!`, `<div class="cc-mam-du">${C.FRUITS.map(f => `<img src="${goods(f)}" alt="">`).join('')}</div>`, 'lon vang'); play('nohu'); canh?.mung(-1); if (!fast) Vfx.celebrate(3, center, { sound: false }); return wait(1900);
                }
                case 'doicau': mood(e.g, 'ung'); line(`${name} đủ đôi câu đối, được 8 lộc!`, `<img class="to" src="${goods('do')}" alt="">`, 'vang'); play('bigwin'); if (!fast) Vfx.rays(center, { size: cw * 4 }); return wait(1300);
                case 'botay': if (e.g === viewer) { note('Bạn được nhận lại đủ bộ lá 1 tới 6.'); play('dong'); } return;
                default:
            }
        }

        async function replay({ prev, S, ev, moves, nhanh }) {
            const my = ++run;
            if (nhanh) { // bỏ qua phần diễn: dọn cả những gì phiên đang diễn dở để lại
                shown = JSON.parse(JSON.stringify(S)); scores = totals(S); sel = null; card = 0; trap = -1; trapping = false; busy = false; fast = false; gon = 1; recap = []; moRecap = false;
                root.classList.remove('cc-dien'); canh?.sang([]); canh?.duong([]); draw(); horses(); if (S.het) final(); return;
            }
            busy = true; fast = false; sel = null; card = 0; trap = -1; trapping = false; recap = []; moRecap = false;
            shown = JSON.parse(JSON.stringify(prev)); scores = totals(prev);
            root.classList.add('cc-dien'); $('#cc-xem').hidden = true; $('#cc-che').hidden = true;
            if (t.kind === 'chuyen') viewer = -1;
            draw(); horses(); canh?.nhin();
            const di = ev.find(e => e.t === 'di');
            say(`<div class="cc-lat">${di.di.map(x => `<p style="--mau:${COLOR[x.g]};--i:${x.g}"><img src="${face(shown.p[x.g].nv)}" alt=""><b>${x.c}<small>bước</small></b><span>${esc(nameOf(x.g))}</span></p>`).join('')}</div>`);
            tell(di.di.map(x => `${nameOf(x.g)} đi ${x.c} bước`).join(', '));
            play('lat'); play('trongcon', { delay: .15 }); await wait(1100); if (closed || my !== run) return;
            // Lá đã đi thì bỏ, pháo đã cài thì trừ
            shown.p.forEach((p, g) => { const m = di.di[g]; const k = p.tay.indexOf(m.c); if (k >= 0) p.tay.splice(k, 1); if (moves?.[g]?.q >= 0 && p.phao > 0) p.phao--; });
            chips();
            for (const e of ev) if (e.t === 'giup' || (e.t === 'muaphao' && e.i < 0)) { await step(e, S); if (closed || my !== run) return; }
            canh?.sang([...new Set(di.di.map(x => x.to))].map(i => ({ i, k: 'toi' }))); canh?.duong([]);
            await gallop(di.di); shown.p.forEach((p, g) => { p.pos = di.di[g].to; }); canh?.sang([]);
            if (closed || my !== run) return;
            await wait(200);
            for (const e of ev) {
                if (e.t === 'di' || e.t === 'giup' || (e.t === 'muaphao' && e.i < 0)) continue;
                await step(e, S); if (closed || my !== run) return;
            }
            gon = 1;
            // Sang phiên mới
            shown = JSON.parse(JSON.stringify(S));
            const now = totals(S);
            now.forEach((v, g) => { const el = chip(g)?.querySelector('strong'); if (el && v !== scores[g]) { float(chip(g), `${v > scores[g] ? '+' : ''}${v - scores[g]}`); Vfx.pop(el, 1.5); } });
            scores = now;
            root.querySelectorAll('[data-mood]').forEach(li => { delete li.dataset.mood; });
            if (!S.het && canh && !fast && !calm() && S.sap[S.vang]) { // chỉ cho cả nhà thấy sạp vàng mới
                scene(); canh.nhin([S.vang], 2.1, 120); say(`<img class="to" src="${goods(S.sap[S.vang].h)}" alt=""><p>Sạp vàng mới: <b>${C.NAMES[S.sap[S.vang].h].toLowerCase()}</b>, thêm ${C.VANG} lộc cho ai giành được.</p>`, 'vang'); play('chieng', { vol: .5 });
                await wait(1300); if (closed || my !== run) return;
            }
            root.classList.remove('cc-dien'); busy = false; fast = false;
            draw(); horses(); frame(true);
            setTimeout(() => { if (!closed && my === run && !busy && !moRecap) { recap = []; middle(); } }, 8000); // chuyện phiên trước tự cất, trả chỗ cho chợ
            if (S.het) { canh?.phaoHoa(8); await wait(700); if (!closed && my === run) final(); return; }
            if (S.su) { play('trong'); if (S.su === 'giaothua') { canh?.phaoHoa(6); Vfx.fireworks(4, { area: [.08, .92, .08, .4] }); } Vfx.pop(center.querySelector('.cc-su'), 1.15); }
            else play('denluot', { vol: .5 });
            if (t.kind === 'chuyen') { await wait(1200); if (!closed && my === run) cover(t.pending()[0] ?? 0); } // đợi chữ cộng lộc bay xong rồi mới che
        }

        // ---------- Tan chợ ----------
        function bangDiem(rows, r) { // bằng điểm mà khác hạng thì nói ngay dựa vào đâu
            const nhom = rows.filter(x => x.tong === r.tong); if (nhom.length < 2) return '';
            return `<small class="cc-hoa-diem">${nhom.every(x => x.hang === r.hang) ? 'Bằng cả điểm, cành và lộc nên cùng hạng' : 'Bằng điểm, xét số cành rồi đến lộc'}: <b>${r.canh} cành · ${r.loc} lộc</b></small>`;
        }
        function meoSau(S, g) { // một việc đáng thử ván sau, chọn theo giỏ vừa rồi
            const gio = C.basket(S, g), x = C.parts(S, g), banh = C.CAKE.filter(h => (gio[h] || 0) <= x.noi), qua = C.FRUITS.filter(h => !gio[h]), ten = h => C.NAMES[h].toLowerCase();
            const [h, loi] = banh.length === 1 ? [banh[0], `chỉ thêm ${ten(banh[0])} là được ${x.noi ? 'thêm ' : ''}một nồi bánh, ${C.CAKE_POINTS} lộc.`]
                : qua.length === 1 ? [qua[0], `thêm ${ten(qua[0])} là đủ mâm Cầu Vừa Đủ Xài, ${C.FRUIT_POINTS[4]} lộc.`]
                : (gio.do || 0) % 2 ? ['do', `kiếm thêm một vế đối cho đủ đôi, được ${C.PAIR_POINTS} lộc.`]
                : !x.noi ? ['la', `gom đủ lá dong, gạo nếp, nhân thịt: mỗi nồi bánh ${C.CAKE_POINTS} lộc.`]
                : !x.canh ? ['mai', `nhặt cành đào, cành mai: nhà nhiều cành nhất được thêm ${C.HOA_FIRST} lộc.`]
                : ['lixi', `canh sạp vàng: giành được là thêm ${C.VANG} lộc.`];
            return `<p class="cc-meo-sau"><img src="${goods(h)}" alt=""><span><b>Ván sau:</b> ${loi}</span></p>`;
        }
        function sanSang() { // bàn nhiều máy: khách bấm Chơi tiếp, chủ thấy mấy người đã sẵn sàng và vẫn mở ván được
            const box = $('#cc-ket'), dong = box.querySelector('.cc-san-sang'), again = box.querySelector('[data-k=lai]'); if (box.hidden || !dong) return;
            const ds = t.sanSang(), chu = t.data?.lai === String(t.seat), doi = ds.filter(x => !x.san), roi = !!ds.find(x => x.i === t.seat)?.san;
            again.textContent = chu ? 'Ván nữa' : roi ? 'Đã sẵn sàng' : 'Chơi tiếp'; again.disabled = !chu && roi;
            dong.textContent = chu ? (ds.length > 1 ? `Sẵn sàng ${ds.length - doi.length}/${ds.length}${doi.length ? `. Đợi ${doi.map(x => tenBan(t.data, x.i)).join(', ')}` : ''}` : '') : roi ? 'Đợi chủ bàn mở ván…' : '';
        }
        function final() {
            const S = shown, rows = C.ranking(S), box = $('#cc-ket'), me = t.me >= 0 ? t.me : -1;
            const mineRow = rows.find(r => r.ghe.includes(me));
            const won = mineRow && mineRow.hang === 0;
            if (me >= 0 && t.daTinh !== t.S) { // mỗi ván chỉ ghi sổ một lần, mở lại bảng không tính nữa
                t.daTinh = t.S;
                const so = store.so; so.van = (so.van || 0) + 1; if (won) so.thang = (so.thang || 0) + 1; so.cao = Math.max(so.cao || 0, mineRow.tong); so.noi = (so.noi || 0) + tally.noi; so.mam = (so.mam || 0) + tally.mam;
                if (t.kind === 'ngay') { const old = store.ngay[t.ngay]; if (!old || mineRow.tong > old.tong) store.ngay = { [t.ngay]: { tong: mineRow.tong, hang: mineRow.hang } }; }
                save(); if (typeof kit.earn === 'function') kit.earn(won ? 30 : 10);
            }
            const winners = rows.filter(r => r.hang === 0).flatMap(r => r.ghe);
            const headline = me >= 0 ? (won ? (rows.filter(r => r.hang === 0).length > 1 ? 'Hoà nhau, cả chợ cùng vui!' : S.doi ? 'Đội bạn làm chủ phiên chợ!' : 'Bạn làm chủ phiên chợ!') : `${S.doi ? 'Đội ' : ''}${winners.map(nameOf).join(' và ')} thắng phiên này`) : `${winners.map(nameOf).join(' và ')} làm chủ phiên chợ!`;
            const PART = [['qua', 'Mâm'], ['banh', 'Bánh'], ['doi', 'Đối'], ['hoa', 'Hoa'], ['thuong', 'Nhiều hoa'], ['ga', 'Gà'], ['loc', 'Lộc']];
            const par = t.kind === 'ngay' ? B.par(t.ngay, S.p[0].nv) : 0;
            box.innerHTML = `<div class="khung"><img class="cc-ket-ngua" src="${horse(winners[0], true)}" alt=""><h2>${esc(headline)}</h2>
                <ol>${rows.map((r, k) => `<li class="${r.ghe.includes(me) ? 'minh' : ''}" style="--i:${k}"><em>${r.hang + 1}</em><span class="cc-mat-ket">${r.ghe.map(g => `<img src="${face(S.p[g].nv, r.hang === 0 ? 'ung' : 'hoi')}" alt="">`).join('')}</span><b>${r.ghe.map(g => esc(nameOf(g)) + (seats()[g]?.bot ? '<span class="cc-may-chu">máy</span>' : seats()[g]?.off ? '<span class="cc-may-chu">máy đi hộ</span>' : '')).join(' &amp; ')}</b><strong data-tong="${r.tong}">0</strong><p>${PART.filter(([k2]) => r[k2]).map(([k2, n]) => `<i>${n} ${r[k2]}</i>`).join('')}</p>${bangDiem(rows, r)}</li>`).join('')}</ol>
                ${t.kind === 'ngay' && me >= 0 ? `<p class="cc-par">Bà Nội đi phiên này được ${par} lộc. ${mineRow.tong > par ? 'Bạn hơn cả Bà!' : mineRow.tong === par ? 'Ngang tay Bà.' : 'Mai quay lại phục thù nhé.'}</p>` : ''}
                ${me >= 0 ? meoSau(S, me) : ''}${t.kind === 'mang' ? '<p class="cc-san-sang" role="status"></p>' : ''}
                <div class="cc-hang-nut"><button class="btn btn-gold" data-k="lai">${t.kind === 'ngay' ? 'Đi lại' : 'Ván nữa'}</button><button class="btn" data-k="khoe">Khoe</button><button class="btn" data-k="ve">${t.kind === 'mang' ? 'Về bàn chờ' : 'Về sảnh'}</button></div></div>`;
            box.hidden = false;
            box.querySelectorAll('li strong').forEach((el, k) => Vfx.count(el, 0, Number(el.dataset.tong), { ms: 900 + k * 120 }));
            const good = me < 0 || won;
            play(good ? 'win' : 'thua'); if (good) { play('nohu', { delay: .5, vol: .6 }); Vfx.fireworks(7, { area: [.05, .95, .05, .45] }); Vfx.rain('xu', 40, 2); }
            const again = box.querySelector('[data-k=lai]');
            sanSang();
            again.onclick = async () => {
                if (t.kind === 'mang' && t.data?.lai !== String(t.seat)) { again.disabled = true; play('cham'); await t.ready(); sanSang(); return; }
                box.hidden = true; tally = { noi: 0, mam: 0 }; recap = [];
                if (t.kind === 'mang') { const v = t.data.van; again.disabled = true; try { await t.begin({ vong: v.vong, doi: v.doi, them: Object.values(v.ai).filter(a => a.g === 'x').length }); } catch (error) { App.showToast(error.message, 'error'); box.hidden = false; again.disabled = false; } return; }
                t.start();
            };
            box.querySelector('[data-k=khoe]').onclick = event => share(t.kind === 'ngay' ? `Phiên chợ hôm nay mình được ${mineRow?.tong} lộc, Bà Nội được ${par}. Qua được không?` : `Mình vừa chen chợ Tết được ${mineRow?.tong ?? rows[0].tong} lộc. Vào chen thử đi!`, location.origin + location.pathname + '?hoi=chencho', event.currentTarget);
            box.querySelector('[data-k=ve]').onclick = () => close();
            foot();
        }

        // ---------- Sự kiện ----------
        function restart() { // ván mới (chủ bàn mở lại)
            run++; busy = false; fast = false; tally = { noi: 0, mam: 0 }; recap = []; sel = null; card = 0; trap = -1; trapping = false;
            $('#cc-ket').hidden = true; $('#cc-che').hidden = true; $('#cc-xem').hidden = true; root.classList.remove('cc-dien'); herd.innerHTML = '';
            shown = JSON.parse(JSON.stringify(t.S)); scores = totals(shown); viewer = t.kind === 'chuyen' ? -1 : t.me;
            for (const el of board.querySelectorAll('[data-o]')) delete el.dataset.key;
            size(); draw(); horses(); frame(true);
            if (shown.het) return final();
            play('chieng'); Vfx.rain('dao', 12, 1);
            if (t.kind === 'chuyen') cover(t.pending()[0] ?? 0);
        }
        // Kéo để xem quanh chợ, chụm hai ngón hoặc lăn chuột để phóng. Kéo thì không tính là chạm ô.
        const vung = $('#cc-vong'), ngon = new Map(); let daKeo = 0;
        const trong = e => { const r = vung.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
        vung.addEventListener('pointerdown', e => { if (!canh || e.target.closest('[data-c]')) return; if (!ngon.size) daKeo = 0; ngon.set(e.pointerId, trong(e)); });
        vung.addEventListener('pointermove', e => {
            const truoc = ngon.get(e.pointerId); if (!truoc || !canh) return;
            const sau = trong(e);
            if (ngon.size === 1) {
                if (daKeo < 10) { daKeo += Math.hypot(sau[0] - truoc[0], sau[1] - truoc[1]); if (daKeo >= 10) vung.setPointerCapture?.(e.pointerId); }
                if (daKeo >= 10) canh.keo(sau[0] - truoc[0], sau[1] - truoc[1]);
            } else {
                const kia = [...ngon].find(([id]) => id !== e.pointerId)[1], d0 = Math.hypot(truoc[0] - kia[0], truoc[1] - kia[1]), d1 = Math.hypot(sau[0] - kia[0], sau[1] - kia[1]);
                daKeo = 99; if (d0 > 8 && d1 > 8) canh.phong(d0 / d1, (sau[0] + kia[0]) / 2, (sau[1] + kia[1]) / 2);
            }
            ngon.set(e.pointerId, sau);
        });
        for (const kieu of ['pointerup', 'pointercancel']) root.addEventListener(kieu, e => ngon.delete(e.pointerId)); // thả ngón ở đâu cũng tính là thả
        vung.addEventListener('lostpointercapture', e => { if (e.target === vung) ngon.delete(e.pointerId); }); // nút ô nhả ngón cho cả vùng thì chưa phải thả
        vung.addEventListener('wheel', e => { if (!canh) return; e.preventDefault(); canh.phong(Math.exp(e.deltaY * .0012), ...trong(e)); }, { passive: false });

        root.addEventListener('click', event => {
            if (daKeo >= 10 && event.target.closest('#cc-vong') && !event.target.closest('[data-c]')) { daKeo = 0; return; }
            const target = event.target.closest('[data-o],[data-la],[data-c],[data-ghe]');
            if (!target) { if (busy && event.target.closest('.cc-vong,.cc-duoi')) fast = true; return; }
            if (target.dataset.o !== undefined) return tapTile(Number(target.dataset.o));
            if (target.dataset.la) return tapCard(Number(target.dataset.la));
            if (target.dataset.ghe !== undefined) return sheet('gio', Number(target.dataset.ghe));
            const c = target.dataset.c;
            if (c === 'thoat') ask();
            if (c === 'chuyen') { moRecap = !moRecap; middle(); }
            if (c === 'phao') { if (!canPick()) return; if (trap >= 0) { trap = -1; trapping = false; } else { trapping = !trapping; if (trapping) { card = 0; sel = null; } } play('nac'); draw(); }
            if (c === 'mam') sheet('gio');
            if (c === 'xa') { caCho = !caCho; target.textContent = caCho ? 'Gần mình' : 'Cả chợ'; play('nac'); if (busy) { dungTay = 0; canh?.nhin(); } else frame(true); }
            if (c === 'vang' && shown?.sap[shown.vang]) { play('nac'); dungTay = Date.now() + 2500; canh?.nhin([shown.vang], 2.6); peek(shown.vang); if (!canh) Vfx.ring(tileEl(shown.vang), { size: cw * 2 }); }
            if (c === 'to') { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else document.documentElement.requestFullscreen().catch(() => {}); }
            if (c === 'luat') sheet('luat');
            if (c === 'tin') { $('#cc-xem').hidden = true; voice.hidden = true; chat.toggle(); $('.cc-cham').hidden = true; }
            if (c === 'thoai') { $('#cc-xem').hidden = true; chat.toggle(false); voice.hidden = !voice.hidden; if (!voice.hidden && typeof BaiThoai !== 'undefined') BaiThoai.open(voice, t); }
        });
        $('#cc-chot').onclick = event => { event.stopPropagation(); confirm(); }; // không để cú bấm chốt lan lên thành "tua nhanh"
        const keys = event => {
            if (event.target.closest('input') || closed) return;
            if (event.key >= '1' && event.key <= '6') tapCard(Number(event.key));
            else if (event.key === 'Escape') { $('#cc-xem').hidden = true; if (chat) chat.toggle(false); if (voice) voice.hidden = true; }
        };
        addEventListener('keydown', keys);
        if (typeof App !== 'undefined') App.nutAm($('[data-c=tieng]'));
        ticking = setInterval(() => {
            if (closed || busy || !shown || shown.het || !t.deadline) return;
            const left = t.deadline(); if (left && left <= 5 && left !== lastTick) { lastTick = left; play('dem'); }
            if (left && left <= 15) foot();
            if (t.connected === false) $('#cc-chot').textContent = 'Mất mạng, đang nối lại…';
        }, 500);

        window.Lui?.lop(root, () => {
            const xem = $('#cc-xem');
            if (!xem.hidden || (chat && !chat.box.hidden) || (voice && !voice.hidden)) { xem.hidden = true; chat?.toggle(false); if (voice) voice.hidden = true; return; }
            ask();
        });
        async function ask() {
            const going = shown && !shown.het;
            if (going && !(await App.ask(t.kind === 'mang' ? 'Về bàn chờ? Máy sẽ đi chợ hộ bạn.' : 'Bỏ phiên chợ đang dở?', t.kind === 'mang' ? 'Về bàn chờ' : 'Thoát'))) return;
            close();
        }
        function close(silent) {
            if (closed) return; closed = true; run++; clearInterval(ticking); watch.disconnect(); removeEventListener('keydown', keys);
            canh?.dong(); dangDung?.dong(); canh = dangDung = null;
            t.onRound = null; if (t.local) t.leave(); else { t.onChange = null; if (typeof BaiThoai !== 'undefined' && silent) BaiThoai.stop(); }
            if (typeof App !== 'undefined') App.gameMusic(null);
            root.remove();
            if (!silent && document.fullscreenElement) document.exitFullscreen().catch(() => {});
            if (view === api) { view = null; document.body.classList.remove('gop-dang-choi'); if (silent) return; onClose?.(); }
        }
        const api = { table: t, close, restart }; view = api;
        t.onRound = replay;
        t.onStart = t.local ? restart : t.onStart;
        t.onChange = () => { if (!closed && !busy) { sanSang(); if (shown && t.S && t.S.r !== shown.r && !t.S.het) return; draw(); } };
        if (!t.local) {
            t.onChat = (i, text) => {
                const name = tenBan(t.data, i), g = seats().findIndex(s => s.lobby === i);
                chatLog.push([name, text, i === t.seat]); if (chatLog.length > 40) chatLog.shift(); chat.add(name, text, i === t.seat);
                if (g >= 0) bubble(g, text, true); if (i !== t.seat) { play('tinnhan'); if (chat.box.hidden) $('.cc-cham').hidden = false; }
            };
            if (typeof BaiThoai !== 'undefined') BaiThoai.attach(t, { root, matOf: g => chip(g)?.querySelector('.mat') });
        }
        if (t.S) restart();
        requestAnimationFrame(size);
        $('[data-c=thoat]').focus({ preventScroll: true });
        return api;
    }
    function tileHTML(tile, i) {
        const [x, y] = XY(i);
        const home = tile.k === 'nha' ? C.HOMES.indexOf(i) : -1;
        const inner = {
            sap: () => `<img class="cc-mai" src="${art('mai-' + tile.loai)}" alt="" draggable="false"><span class="cc-hang"></span><small></small><span class="cc-them"></span><span class="cc-lan" hidden>Lân</span>`,
            nha: () => `<img class="cc-hinh" src="${art('nha-' + home)}" alt="" draggable="false"><small>Nhà</small>`,
            dinh: () => `<img class="cc-hinh" src="${art('dinh')}" alt="" draggable="false"><small>Đình +3</small>`,
            do: () => `<img class="cc-hinh" src="art/3d/i-chu.webp?v=gam1" alt="" draggable="false"><small>Ông đồ</small>`,
            phao: () => `<img class="cc-hinh" src="art/3d/i-phao.webp?v=gam1" alt="" draggable="false"><small>Pháo</small>`,
            baucua: () => `<span class="cc-bc"><img src="art/3d/h-bau.webp?v=tro7" alt=""><img src="art/3d/h-cua.webp?v=tro7" alt=""></span><small>Bầu cua</small>`
        }[tile.k]();
        return `<button type="button" class="cc-o cc-${tile.k}${tile.loai ? ' cc-' + tile.loai : ''}" data-o="${i}" style="grid-column:${x + 1};grid-row:${y + 1}${home >= 0 ? `;--mau:${COLOR[home]}` : ''}">${inner}<span class="cc-buoc" hidden></span><span class="cc-gop-o" hidden></span><img class="cc-bay" src="art/3d/i-phao.webp?v=gam1" alt="" hidden></button>`;
    }

    // ==================== GẮN VÀO HỘI XUÂN ====================
    const banner = () => `<button class="cc-bien" data-hoi="chencho" data-moi="chencho"><img src="${art('bia')}" width="960" height="720" alt="" loading="lazy"><span><strong>Chen Chợ Tết</strong><em>Bàn cờ phiên chợ 45 ô: chọn bước cùng lúc, đoán ý nhau, giành sạp vàng.</em></span></button>`;
    Hoi.add('chencho', 'Chen Chợ Tết', lobby, banner);
    if (typeof Moi !== 'undefined') Moi.them('chencho', { ten: () => store.name, async vao(ma, ten, con) { // khách tới từ thẻ mời
        const got = await B.join(ma, ten, store.nv); if (!con()) { got.leave(); return; }
        store.name = ten; save(); adopt(got); Hoi.open('chencho');
    } });
    return { open, lobby, get view() { return view; }, get table() { return table; } };
})();
