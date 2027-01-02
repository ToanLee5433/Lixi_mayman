// Chiếu bài ngày Tết: Tiến lên miền Nam và Lá Cuối. Luật ở bai-core.js, bàn trực tiếp ở bai-ban.js, tệp này dựng giao diện.
const Bai = (() => {
    const B = BaiCore, T = B.TienLen, L = B.LaCuoi, kit = Hoi.kit, storeKey = 'lixi-bai-v1';
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const cleanName = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
    let store = { name: '', chong: true, rivals: 3, dong: 5, wins: {}, ban: 'coi', xep: 'so', so: {}, ngay: {}, dem: true, mat: Math.floor(Math.random() * 4) };
    try { store = { ...store, ...JSON.parse(localStorage.getItem(storeKey)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    store.ban = { gu: 'dieu', ni: 'dao' }[store.ban] || store.ban; // Sập gụ, Nỉ xanh đã thay bằng hai mặt Tết
    const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch { /* Chỉ giữ trong tab này. */ } };
    const titles = { tienlen: 'Tiến lên miền Nam', lacuoi: 'Lá Cuối' };
    const phrases = ['Bao giờ cưới?', 'Từ từ, để coi bài', 'Đỡ nổi không?', 'Bài này ông bà độ', 'Rửa chén nha!', 'Lương tháng nhiêu?', 'Ăn miếng mứt đã', 'Hên thôi, hên thôi'];

    // ==================== LÁ BÀI ====================
    const suitPath = [
        'M12 1.500C9 6 2.800 9 2.800 14a4.600 4.600 0 0 0 7.700 3.400C10.300 19.500 9.500 21.300 8 22.500h8c-1.500-1.200-2.300-3-2.500-5.100A4.600 4.600 0 0 0 21.200 14c0-5-6.200-8-9.200-12.500z',
        'M12 1.500a4.700 4.700 0 0 0-4.200 6.800 4.700 4.700 0 1 0 2.900 7.700c-.2 2.700-1 4.900-2.700 6.500h8c-1.700-1.600-2.500-3.800-2.700-6.500a4.700 4.700 0 1 0 2.900-7.700A4.700 4.700 0 0 0 12 1.500z',
        'M12 1 20.500 12 12 23 3.500 12z', 'M12 22C5 16 2 12.500 2 8a5.200 5.200 0 0 1 10-2.200A5.200 5.200 0 0 1 22 8c0 4.500-3 8-10 14z'
    ];
    const svg = body => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
    const suitSvg = suitPath.map(d => svg(`<path d="${d}"/>`));
    const petals = (d, n) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${i * 360 / n} 12 12)"/>`).join('');
    const flower = [ // Đào khía cánh, Mai cánh tròn, Trúc ba lá, Mây cuộn
        petals('M12 11.500C7.800 8.500 8 3 10.600 1.500L12 3.300l1.400-1.800C16 3 16.200 8.500 12 11.500z', 5) + '<circle cx="12" cy="12" r="1.700" class="nhuy"/>',
        petals('M12 11.800C6.800 9.500 7 1.800 12 1.800s5.200 7.700 0 10z', 5) + '<circle cx="12" cy="12" r="2.300" class="nhuy"/>',
        '<path d="M12.300 12C9 9 9.600 4 12.800.8 15.800 5 15.300 9.300 12.300 12zM11.500 13C7.500 14.200 3.400 12.200 1.300 8.300c4.700-.8 8.500 1 10.200 4.700zM13.200 12.700c1.200-4 5-6.500 9.500-6.200-1.400 4.400-5.200 6.800-9.500 6.200z"/><path d="M12 13.500c.3 3.500-.3 6.500-1.800 9.500" class="canh"/>',
        '<path d="M6.500 18.500a4.500 4.500 0 0 1-.6-9 6 6 0 0 1 11.300-1.700 5.400 5.400 0 0 1 .3 10.700z"/><path d="M5 14.500c2.500 1.600 5.500.2 5-2.200-.4-1.700-2.800-1.500-2.700.1M12.500 15.800c3 1 6-.8 5.300-3.300-.6-1.800-3.300-1.500-3 .3" class="xoan"/>'
    ].map(svg);
    const mauChu = ['hồng', 'vàng', 'xanh lá', 'xanh dương']; // Đào, Mai, Trúc, Mây: gọi thêm tên màu cho khỏi phải đoán
    // Mặt lá là một ô trong tấm hình ghép (tools/art3d/bai-webp.py). Chữ nằm dưới hình, chỉ lộ ra khi hình chưa tải được.
    function cell(game, id) {
        if (game === 'tienlen') return [T.rank(id) / 12, T.suit(id) / 3];
        const { c, v } = L.face(id); return c < 0 ? [1, v === 'gio' ? 0 : 1 / 3] : [({ ngu: 10, quay: 11, hai: 12 }[v] ?? Number(v)) / 13, c / 3];
    }
    const placed = (game, id) => { const [x, y] = cell(game, id); return `--x:${+(x * 100).toFixed(3)}%;--y:${+(y * 100).toFixed(3)}%`; };
    const front = (game, id) => game === 'tienlen' ? `<i class="chu-la">${T.names[T.rank(id)]}${suitSvg[T.suit(id)]}</i>` : `<i class="chu-la">${{ ngu: 'Zz', quay: '⟲', hai: '+2', bon: '+4', gio: '★' }[L.face(id).v] ?? L.face(id).v}</i>${L.face(id).c < 0 ? '' : `<i class="ky-mau">${flower[L.face(id).c]}</i>`}`;
    const classOf = (game, id) => game === 'tienlen' ? `la la-tl ${T.suit(id) > 1 ? 'do' : 'den'}` : `la la-lc mau-${L.face(id).c < 0 ? 'x' : L.face(id).c}`;
    const card = (game, id, extra = '') => `<span class="${classOf(game, id)} ${extra}" style="${placed(game, id)}" role="img" aria-label="${B.games[game].nameOf(id)}">${front(game, id)}</span>`;
    const back = '<span class="la la-lung" aria-hidden="true"></span>';
    // Tải trước hình lá và mặt bàn để lúc chia không bị lá trắng. Lấy đường dẫn từ CSS để dùng đúng bản đang hiện.
    const warmed = new Map();
    function warm(game, root) {
        const urls = [root.querySelector('.bai-mau'), root.querySelector('.bai-chieu')].flatMap(el => el ? [getComputedStyle(el).getPropertyValue('--hinh'), getComputedStyle(el).backgroundImage, getComputedStyle(el).borderImageSource] : []).join(' ').match(/(?<=url\(["']?)[^"')]+/g) || [];
        return Promise.race([kit.wait(2600), Promise.all(urls.map(url => { if (!warmed.has(url)) { const i = new Image(); i.src = url; warmed.set(url, i.decode().catch(() => {})); } return warmed.get(url); }))]);
    }

    // ==================== TIẾNG ====================
    const audible = () => { try { return Sound.on && Sound.init(); } catch { return false; } };
    const cu = { baidat: 'dap', bairut: 'chia', baichia: 'chia', baixoe: 'xoe', baitrang: 'xoe', chem: 'chop', heo: 'loi', dep: 'dap', tinnhan: 'nac', denluot: 'mo' }; // Tên dự phòng khi am.js chưa có tiếng thu mới
    const play = (name, o) => { if (audible()) Sound.play(Sound.has?.(name) ?? (Sound.cues?.[name] || Sound.mix?.[name]) ? name : cu[name] || name, o); };
    const fx = (name, ...rest) => { if (!kit.calm() && typeof Vfx !== 'undefined') Vfx[name](...rest); };
    const buzz = pattern => { if (!kit.calm()) try { navigator.vibrate?.(pattern); } catch { /* Máy không rung. */ } };

    // Họ hàng máy biết phản ứng. Người thật thì không bị gán lời.
    const talk = {
        chat: ['Heo này làm nồi thịt kho!', 'Chém! Tết khỏi mua giò.', 'Đưa heo đây con.', 'Ai cho heo qua cửa này?'],
        bichat: ['Trời ơi con heo của tui!', 'Nuôi cả năm trời đó!', 'Sao nỡ lòng nào…', 'Ủa ai để dành bài đó vậy?'],
        heo: ['Heo ra chuồng nè', 'Đỡ được không nào?', 'Heo tới thăm nhà'], bo: ['Bỏ', 'Nhường đó', 'Mời qua', 'Thôi khỏi', 'Để dành sức'],
        mot: ['Còn đúng một lá nha', 'Canh tui đi là vừa', 'Một lá thôi, sợ chưa?'], ve: ['Dọn chén đi mấy đứa', 'Bài này gọi là nghệ thuật', 'Xong sớm nghỉ sớm'],
        dai: ['Xếp hàng ngay ngắn chưa?', 'Dài như giỗ họ', 'Một chuyến đủ cả nhà'], cong: ['Ủa hết rồi hả?', 'Chưa kịp đánh lá nào!'], trang: ['Trời thương tui rồi!'], nem: ['Ê, ném gì đó?', 'Ghi sổ rồi nha!', 'Đau à nha!', 'Trả nè!'],
        tin: [[/cưới|người yêu|bồ|ghệ/i, ['Hỏi câu đó là phạt uống trà.', 'Cưới thì phải mời cả bàn nha.', 'Tết này chưa, Tết sau tính.']], [/lương|thưởng|tiền|lì xì/i, ['Lương đủ mua trà đá.', 'Ăn hết bài rồi lì xì.', 'Hỏi tiền là chuyện nhạy cảm.']], [/heo|chặt/i, ['Heo của tui đừng ai đụng.', 'Thử ra heo coi!']], [/thua|xui|đen/i, ['Đổi chỗ ngồi thử coi.', 'Thua bài thì rửa chén, vậy thôi.']], [/chúc|năm mới|tết/i, ['Năm mới dồi dào sức khoẻ nha!', 'Chúc lại, mà bài thì không nhường.']], [/nhanh|lẹ|lâu/i, ['Từ từ, già rồi tay chậm.', 'Suy nghĩ mới ra nước hay.']], [/./, ['Ừa.', 'Nói gì đó, lo đánh đi.', 'Haha, nghe cũng có lý.', 'Bài đẹp hay sao mà nói nhiều vậy?', 'Để coi hết ván ai cười.']]]
    };
    const throws = [['h-dep', 'Ném dép'], ['i-phao', 'Đốt pháo'], ['h-hoamai', 'Tặng hoa'], ['h-lixi', 'Lì xì'], ['h-banhchung', 'Mời bánh'], ['h-ga', 'Thả gà']];
    const tables = { coi: 'Chiếu hoa', dieu: 'Chiếu điều', dao: 'Hoa đào' }, ranks = [[0, 'Lính mới'], [3, 'Tay ngang'], [10, 'Chiếu giữa'], [25, 'Chiếu trên'], [60, 'Vua chiếu'], [120, 'Huyền thoại xóm']];
    const rankOf = n => { const i = ranks.findLastIndex(([need]) => n >= need); return { i, name: ranks[i][1], next: ranks[i + 1] }; };

    // ==================== CHIẾU ĐANG CHƠI ====================
    let view = null;
    function open(table, onClose) {
        view?.close(true);
        const root = document.createElement('div'); let id = table.id, G = B.games[id], shown = null, chosen = [], queue = [], running = false, closed = false, hint = 0, ai = null, moiRut = null, baoGoc = '', ready = new Set(), tray = [], notes = [], armed = false, asking = null, ghosts = [], said = {}, soonAt = 0, counted = null, paid = false, dealing = false, dealt = Promise.resolve(), early = false, moods = {}, hands = new Map(), warned = {}, thrownAt = 0, playable = null, swiped = false, pan = 0;
        root.className = 'bai-san'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
        root.dataset.ban = tables[store.ban] ? store.ban : 'coi';
        const icon = { noi: svg('<path d="M4 4h16v12H11l-5 4.500V16H4z" class="net"/>'), them: svg('<circle cx="5" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19" cy="12" r="2.200"/>'), thoai: svg('<path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21" class="net"/>') };
        root.innerHTML = `<header class="bai-tren"><button class="bai-nho" data-b="thoat" aria-label="Thoát ván">✕</button><p id="b-ten"></p><button class="bai-nho bai-xoay" data-xoay hidden></button>${table.local ? '' : `<button class="bai-nho" data-b="thoai" aria-label="Nói chuyện bằng giọng" aria-expanded="false">${icon.thoai}</button>`}<button class="bai-nho" data-b="luat" data-hd-mo="${id}" aria-label="Cách chơi"><b aria-hidden="true">?</b></button><button class="bai-nho" data-b="noi" aria-label="Tin nhắn" aria-expanded="false">${icon.noi}<i id="b-moi" hidden></i></button><button class="bai-nho" data-b="them" aria-label="Mặt bàn, nhạc, tiếng" aria-expanded="false">${icon.them}</button></header>
            <ol class="bai-khach" id="b-khach"></ol>
            <div class="bai-chieu" id="b-chieu"><span class="bai-hoa" aria-hidden="true"></span><p class="vong bai-vong" id="b-vong" role="img" hidden><i class="vong-muiten" aria-hidden="true"></i><span></span></p><div class="bai-giua" id="b-giua"></div><p class="bai-bao" id="b-bao"></p></div>
            <div class="bai-toi"><div class="bai-hang-toi"><div class="mat" id="b-mat"></div><div class="bai-minh" id="b-minh"></div><q id="b-loi" hidden></q><div class="bai-hogoi" id="b-ho"></div></div><div class="bai-tay" id="b-tay" role="group" aria-label="Bài của bạn"></div><div class="bai-nut" id="b-nut"></div></div>
            <div class="bai-to" id="b-noi" role="dialog" aria-label="Tin nhắn" hidden><ol id="b-tin" aria-live="polite"><li class="trong">Chưa ai nói gì. Mở lời trước đi.</li></ol><div class="bai-cau">${phrases.map((p, i) => `<button data-noi="${i}">${p}</button>`).join('')}</div><form id="b-go"><input class="input-field" id="b-chu" maxlength="100" autocomplete="off" enterkeyhint="send" placeholder="Nhắn cả bàn…" aria-label="Tin nhắn"><button class="btn btn-gold">Gửi</button></form></div>
            <div class="bai-to" id="b-them" role="dialog" aria-label="Tuỳ chỉnh bàn" hidden><p>Mặt bàn</p><div class="bai-mat">${Object.entries(tables).map(([k, n]) => `<button data-ban="${k}"><i></i>${n}</button>`).join('')}</div><button class="bai-bat" data-b="nhac" role="switch">Nhạc nền</button><button class="bai-bat" data-b="tieng" role="switch">Tiếng đánh bài</button><button class="bai-bat" data-b="long" role="switch">Nhân vật lồng tiếng</button></div>
            <div class="bai-to" id="b-thoai" role="dialog" aria-label="Nói chuyện bằng giọng" hidden></div>
            <div class="bai-nem" id="b-nem" role="group" hidden></div><div class="bai-xem" id="b-xem" aria-hidden="true" hidden></div><span class="bai-mau" hidden><i class="la"></i></span><p class="sr-only" aria-live="polite" id="b-doc"></p>`;
        document.body.append(root); document.body.classList.add('gop-dang-choi');
        const $ = s => root.querySelector(s), sound = document.getElementById('game-sound'), music = document.getElementById('game-music'), sheets = ['noi', 'them', 'thoai'];
        function label() { $('[data-b=tieng]').setAttribute('aria-checked', String(sound.checked)); $('[data-b=nhac]').setAttribute('aria-checked', String(!!music?.checked && sound.checked)); $('[data-b=long]').setAttribute('aria-checked', String(store.long !== false && sound.checked)); root.querySelectorAll('#b-them [data-ban]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ban === root.dataset.ban))); } label();
        const sheet = (name = '') => { sheets.forEach(k => { const box = $('#b-' + k), on = k === name && box.hidden; box.hidden = !on; $(`[data-b=${k}]`)?.setAttribute('aria-expanded', String(on)); }); $('#b-nem').hidden = true; };
        const S = () => shown || table.S, me = () => table.me, seats = () => table.seats(), nameAt = g => g === me() ? 'Bạn' : seats()[g]?.n || 'Máy';
        const hand = () => { const list = [...(table.hands[me()] || [])]; if (id === 'tienlen' && store.xep === 'bo') return T.split(list).flat(); return list.sort(id === 'tienlen' ? (a, b) => a - b : (a, b) => order(a) - order(b)); };
        const order = c => { const f = L.face(c); return (f.c < 0 ? 4 : f.c) * 20 + (f.v.length > 1 ? 10 + ['ngu', 'quay', 'hai', 'gio', 'bon'].indexOf(f.v) : Number(f.v)); };
        const live = () => table.stage !== 'xao' && !dealing && table.S && !queue.length && !running, myTurn = () => live() && !table.auto && me() >= 0 && table.S.phase === 'choi' && table.S.turn === me() && (table.hands[me()] || []).length === table.S.counts[me()]; // Vào lại giữa ván thì chờ bài về tay đã
        const speak = (g, pool, chance = 1) => { if (seats()[g]?.bot && talk[pool] && Math.random() < chance) bubble(g, talk[pool][Math.floor(Math.random() * talk[pool].length)]); };
        // Nhân vật cất tiếng: nói được thì hiện đúng câu đó, không thì người máy vẫn có thể buông một câu chữ.
        const voice = (g, loai, pool, chance, delay = 0) => {
            const line = store.long !== false && typeof BaiGiong !== 'undefined' && sound.checked ? BaiGiong.say(seats()[g]?.face, loai, { pan: g === me() ? 0 : panOf(g) * .6, delay }) : null;
            if (line) setTimeout(() => { if (!closed) bubble(g, line); }, delay * 1000); else if (pool) speak(g, pool, chance);
            return line;
        };
        const panOf = g => { const b = Xoay.hop(spotOf(g)); return Math.max(-.8, Math.min(.8, (b.left + b.width / 2) / Xoay.rong() * 2 - 1)); };
        const tell = text => { $('#b-doc').textContent = text; };

        // ---------- Vẽ ----------
        const faceOf = (seat, mood = 'hoi') => seat.face ? `<img src="art/3d/n-${seat.face}-${mood}.webp?v=tro1" alt="">` : `<span class="chu-cai">${esc([...seat.n][0]?.toUpperCase() || '?')}</span>`;
        const dress = (mat, seat, mood) => { const key = seat.n + seat.face + mood; if (mat.dataset.key !== key) { mat.dataset.key = key; mat.innerHTML = faceOf(seat, mood); } };
        function drawPeople() {
            const s = S(), list = seats(); if (!s || !list.length) return;
            const others = Array.from({ length: list.length }, (_, i) => (Math.max(0, me()) + i) % list.length).filter(g => g !== me());
            const box = $('#b-khach'); box.dataset.n = others.length;
            if (box.children.length !== others.length || box.dataset.r !== String(table.round)) { box.dataset.r = table.round; box.innerHTML = others.map(g => `<li data-ghe="${g}"><button class="bai-cham" data-nem="${g}" aria-label="Chọc ${esc(list[g].n)}"></button><div class="mat"></div><span class="con"></span><b></b><i class="diem"></i><q hidden></q></li>`).join(''); }
            others.forEach(g => {
                const item = box.querySelector(`[data-ghe="${g}"]`), seat = list[g]; if (!item) return;
                const place = s.done?.indexOf?.(g) ?? -1, out = s.dead.includes(g), mood = moods[g] || (s.phase === 'het' ? (s.rank[0] === g ? 'ung' : 'gat') : 'hoi'), key = seat.n + seat.face + mood;
                dress(item.querySelector('.mat'), seat, mood);
                item.className = `${s.turn === g && s.phase !== 'het' ? 'luot' : ''} ${seat.off ? 'vang' : ''} ${s.passed?.[g] ? 'bo' : ''} ${out ? 'ngoai' : ''} ${s.phase === 'choi' && s.counts[g] === 1 && !out ? 'mot' : ''}`;
                item.querySelector('b').textContent = seat.n;
                const left = s.counts[g], still = !out && place < 0 && !s.cong?.includes(g) && left > 0, chip = item.querySelector('.con'); chip.hidden = !still; chip.textContent = left; chip.setAttribute('aria-label', `còn ${left} lá`);
                item.classList.toggle('ho', !out && (seat.off || !!seat.auto)); item.querySelector('.diem').textContent = out ? 'Bị mời ra' : seat.off ? 'Máy đánh hộ' : place >= 0 ? ['Về nhất', 'Về nhì', 'Về ba', 'Bét'][place] : s.cong?.includes(g) ? 'Cóng' : left === 1 && s.phase === 'choi' ? 'Còn 1 lá!' : seat.auto ? 'Máy đánh hộ' : `${signed(seat.total)} điểm`;
                if (seat.e !== undefined && said[g] !== seat.e) { if (said[g] !== undefined) heard(g, seat.e % 100); said[g] = seat.e; } else if (!(g in said)) said[g] = seat.e ?? 0;
            });
            const mine = list[me()]; $('#b-mat').hidden = !mine; if (mine) dress($('#b-mat'), mine, moods[me()] || 'hoi'); hearChat(); $('#b-minh').innerHTML = mine ? `<b>${esc(mine.n)}</b><span id="b-diem">${signed(mine.total)} điểm</span>${s.done?.includes(me()) ? `<span class="xong">${['Bạn về nhất!', 'Bạn về nhì', 'Bạn về ba'][s.done.indexOf(me())]}</span>` : s.cong?.includes(me()) ? '<span class="xong">Bạn bị cóng rồi</span>' : s.passed?.[me()] ? '<span>Đã bỏ vòng này</span>' : ''}${id === 'tienlen' && s.phase === 'choi' && s.counts[me()] > 2 ? `<button class="bai-xep" data-b="xep">${store.xep === 'bo' ? 'Xếp theo số' : 'Xếp theo bộ'}</button>` : ''}<i id="b-gio" hidden></i>` : '<span>Bạn đang ngồi xem. Ván sau vào chung nhé.</span>';
            $('.bai-toi').classList.toggle('luot', s.turn === me() && s.phase === 'choi' && me() >= 0);
            $('#b-ten').textContent = `${id === 'tienlen' ? 'Tiến lên' : titles[id]}, ${table.ngay ? 'ván hôm nay' : 'ván ' + table.round}`;
            drawOrder();
        }
        // Góc chiếu ghi đang vòng mấy, đi chiều nào; người đi sau mang nhãn "Kế". Còn hai người thì chiều nào cũng vậy, khỏi vẽ.
        function drawOrder() {
            const s = S(), chip = $('#b-vong'), on = s.phase === 'choi' && !dealing && table.stage !== 'xao';
            const con = id === 'tienlen' ? s.n - s.done.length - s.cong.length - s.dead.length : s.n - s.dead.length, nhieu = on && con > 2, ke = nhieu ? G.after(s) : -1, chieu = s.dir || 1;
            root.querySelectorAll('.bai-khach li').forEach(li => li.querySelector('.mat').classList.toggle('ke-sau', Number(li.dataset.ghe) === ke));
            $('#b-mat').classList.toggle('ke-sau', ke >= 0 && ke === me());
            chip.hidden = !on || (id === 'lacuoi' && !nhieu); if (chip.hidden) { chip.dataset.k = ''; return; }
            const chu = id === 'tienlen' ? `Vòng ${s.vong}` : chieu < 0 ? 'Chiều ngược' : 'Chiều xuôi';
            const moi = chip.dataset.k && chip.dataset.k !== chu; chip.dataset.k = chu; chip.querySelector('span').textContent = chu;
            chip.querySelector('i').hidden = !nhieu; chip.querySelector('i').classList.toggle('nguoc', chieu < 0);
            chip.setAttribute('aria-label', `${chu}${nhieu ? `, lượt đi ${chieu < 0 ? 'ngược' : 'theo'} chiều kim đồng hồ` : ''}${ke >= 0 ? `, kế tiếp là ${ke === me() ? 'bạn' : nameAt(ke)}` : ''}`);
            if (moi) fx('pop', chip, 1.25);
        }
        const matOf = g => g === me() ? $('#b-mat') : root.querySelector(`[data-ghe="${g}"] .mat`);
        const face = (g, mood, ms = 2600) => { moods[g] = mood; clearTimeout(moods['t' + g]); moods['t' + g] = setTimeout(() => { delete moods[g]; if (!closed) drawPeople(); }, ms); drawPeople(); const mat = matOf(g); if (mat && typeof Vfx !== 'undefined') Vfx.pop(mat, 1.22); };
        // Nhân vật lấy đà rồi nhoài người về giữa chiếu lúc ra bài. Mỗi người một kiểu tung hoa lá riêng.
        const aura = { ba: ['hoa', 14], bac: ['lua', 16], chu: ['sao', 9], co: ['tim', 9], ti: ['xu', 9], na: ['hoa', 14], hai: ['tia', 16], tu: ['giay', 14], di: ['hoa', 16] };
        function lunge(g, power = 1) {
            const el = matOf(g); if (!el || el.hidden || kit.calm()) return; const [x, y] = centre(el), [u, v] = centre($('#b-giua')), d = Math.hypot(u - x, v - y) || 1, k = 13 + power * 9, dx = (u - x) / d * k, dy = (v - y) / d * k, lean = (u - x) / d * 12;
            el.animate([{ transform: 'none' }, { transform: `translate(${-dx * .4}px,${-dy * .4}px) scale(.88) rotate(${-lean}deg)`, offset: .24, easing: 'cubic-bezier(.4,0,.9,.5)' }, { transform: `translate(${dx}px,${dy}px) scale(${1.14 + power * .1}) rotate(${lean}deg)`, offset: .44, easing: 'cubic-bezier(.3,1.500,.5,1)' }, { transform: 'none' }], { duration: 400 + power * 80 });
            if (power > 1) { const [kind, n] = aura[seats()[g]?.face] || ['sao', 8]; setTimeout(() => { if (!closed) fx('burst', el, kind, { n: n + power * 3 }); }, 170); }
        }
        // Cả bàn nhổm dậy khi có cú đánh lớn: đổi mặt rồi nhún lần lượt quanh chiếu.
        function reo(mood, ...bo) {
            if (kit.calm()) return; let k = 0;
            seats().forEach((_, g) => { if (bo.includes(g)) return; setTimeout(() => { if (closed) return; face(g, mood, 1700); const mat = matOf(g); mat?.classList.add('reo'); setTimeout(() => mat?.classList.remove('reo'), 1700); mat?.animate([{ translate: '0 0' }, { translate: '0 -12px' }, { translate: '0 0' }, { translate: '0 -5px' }, { translate: '0 0' }], { duration: 460, easing: 'ease-out' }); }, 80 + k++ * 110); });
        }
        // Lá phạt nện thẳng xuống người lãnh: con dấu to hiện giữa chiếu, khựng một nhịp rồi bay vào mặt.
        async function don(g, chu) {
            if (kit.calm() || g === undefined) return; const dich = spotOf(g); if (!dich) return;
            const [x, y] = centre($('#b-giua')), [u, v] = centre(dich), el = document.createElement('b'); el.className = 'bai-don'; el.textContent = chu; root.append(el);
            const o = (a, b, k, r = -8) => `translate(${a}px,${b}px) translate(-50%,-50%) scale(${k}) rotate(${r}deg)`;
            await el.animate([{ transform: o(x, y, .2, -30), opacity: 0 }, { transform: o(x, y, 1.25), opacity: 1, offset: .22 }, { transform: o(x, y, 1), offset: .55, easing: 'cubic-bezier(.6,0,.9,.4)' }, { transform: o(u, v, .55, 12), opacity: 1 }], { duration: 760, fill: 'forwards' }).finished.catch(() => {});
            if (closed) return void el.remove();
            play('dep', { pan: panOf(g) }); fx('burst', u, v, 'sao', { n: 14, power: 320 }); fx('shake', dich, 9, 420); face(g, 'gat', 2600); buzz(g === me() ? [60, 40, 90] : 0);
            el.animate([{ transform: o(u, v, .55, 12), opacity: 1 }, { transform: o(u, v, .8), opacity: 1, offset: .25 }, { transform: o(u, v, .65), opacity: 0 }], { duration: 620, fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove());
        }
        // Quay xe: vòng mũi tên quay một vòng đúng theo chiều mới.
        function quayXe(chieu) {
            if (kit.calm()) return; const [x, y] = centre($('#b-giua')), el = document.createElement('b'); el.className = 'bai-don quay'; el.textContent = chieu < 0 ? '↺' : '↻'; root.append(el);
            const o = (k, r) => `translate(${x}px,${y}px) translate(-50%,-50%) scale(${k}) rotate(${r * (chieu < 0 ? -1 : 1)}deg)`;
            el.animate([{ transform: o(.2, -180), opacity: 0 }, { transform: o(1.15, 60), opacity: 1, offset: .35 }, { transform: o(1, 260), opacity: 1, offset: .75 }, { transform: o(1.5, 360), opacity: 0 }], { duration: 1000, easing: 'ease-out', fill: 'forwards' }).finished.catch(() => {}).then(() => el.remove());
        }
        // Khoảnh khắc lớn: nhân vật lao ngang chiếu trên dải lụa, kèm tên cú đánh.
        let laoLuc = 0; // lúc dải lụa gần nhất bung ra, để dải sau không đè mất dải trước
        const choLao = async () => { const con = laoLuc + 1200 - performance.now(); if (con > 0 && !kit.calm() && queue.length <= 3) await pause(con); };
        function parade(g, text, sub = '', kind = '') {
            root.querySelectorAll('.bai-ho,.bai-lao').forEach(el => el.remove()); const seat = seats()[g] || { n: '' }, el = document.createElement('div'); el.className = `bai-lao ${kind}`; laoLuc = performance.now();
            el.innerHTML = `<i></i><div class="nguoi">${faceOf(seat, 'ung')}</div><div class="chu"><b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`; $('#b-chieu').append(el); setTimeout(() => el.remove(), kit.calm() ? 1500 : 1900); tell(`${text}. ${sub}`);
        }
        // Số dưới 10 là câu nói nhanh, từ 10 trở đi là ném đồ: 10 + món * 6 + ghế trúng.
        function showReady() {
            const again = root.querySelector('#b-nua'); if (!again || table.local) return;
            const guests = seats().map((x, g) => [x, g]).filter(([x, g]) => !x.bot && !x.off && g !== me()), n = guests.filter(([, g]) => ready.has(g)).length;
            again.textContent = guests.length ? `Ván nữa · sẵn sàng ${n}/${guests.length}` : 'Ván nữa';
        }
        function heard(g, code) { if (code === 99) { ready.add(g); showReady(); return; } if (code < 10) { bubble(g, phrases[code]); logged(nameAt(g), phrases[code]); play('tinnhan'); } else hurl(g, (code - 10) % 6, Math.floor((code - 10) / 6)); }
        async function hurl(from, to, what) {
            const item = throws[what], a = spotOf(from), b = spotOf(to); if (!item || !a || !b || closed || from === to) return;
            const [x, y] = centre(a), [u, v] = centre(b), el = document.createElement('img'); el.className = 'bai-vatnem'; el.src = `art/3d/${item[0]}.webp?v=${item[0] === 'h-dep' ? 'la1' : 'tro1'}`; el.alt = ''; root.append(el); play('vut', { pan: panOf(from) });
            if (!kit.calm()) { const top = Math.max(20, Math.min(y, v) - 110), turn = what === 0 || what === 5 ? 900 : 380; await el.animate(Array.from({ length: 13 }, (_, i) => { const t = i / 12, k = 1 - t; return { transform: `translate(${x * k * k + (x + u) * k * t + u * t * t}px,${y * k * k + 2 * top * k * t + v * t * t}px) rotate(${turn * t}deg) scale(${.6 + Math.sin(t * Math.PI) * .7})` }; }), { duration: 620, easing: 'linear', fill: 'forwards' }).finished.catch(() => {}); }
            el.remove(); if (closed) return; const pan = panOf(to);
            if (what === 0) { play('dep', { pan }); fx('burst', u, v, 'bui', { n: 14, colour: '#fff6dc' }); fx('burst', u, v, 'sao', { n: 7, power: 200 }); fx('shake', b, 9, 380); face(to, 'gat'); buzz(to === me() ? [30, 30, 30] : 0); }
            else if (what === 1) { play('phao', { pan, vol: .8 }); fx('burst', u, v, 'xac', { n: 26 }); fx('burst', u, v, 'lua', { n: 20 }); fx('shake', b, 7, 700); face(to, 'gat'); }
            else if (what === 2) { play('chuong', { pan, note: 12 }); fx('burst', u, v, 'hoa', { n: 20 }); face(to, 'ung'); }
            else if (what === 3) { play('xuroi', { pan, vol: .7 }); fx('burst', u, v, 'xu', { n: 14, power: 460 }); face(to, 'ung'); }
            else if (what === 4) { play('dung', { pan }); fx('burst', u, v, 'tim', { n: 8 }); face(to, 'ung'); }
            else { play('loi', { pan, pitch: 1.5 }); fx('burst', u, v, 'giay', { n: 14, colour: '#ffb347', power: 380, spread: 6 }); face(to, 'gat'); }
            if (table.local && seats()[to]?.bot && Math.random() < .7) setTimeout(() => { if (closed) return; if (what > 1 && what < 5) bubble(to, ['Dễ thương ghê', 'Quà này nhận nha', 'Mua chuộc hả? Được đó'][what - 2]); else { speak(to, 'nem'); if (from === me() && Math.random() < .5) hurl(to, from, Math.random() < .7 ? 0 : 5); } }, 500);
        }
        function offer(g) {
            const box = $('#b-nem'), spot = Xoay.hop(root.querySelector(`[data-ghe="${g}"]`)); if (!box.hidden && Number(box.dataset.g) === g) { box.hidden = true; return; }
            box.dataset.g = g; box.setAttribute('aria-label', 'Chọc ' + nameAt(g)); box.innerHTML = throws.map(([file, name], i) => `<button data-mon="${i}"><img src="art/3d/${file}.webp?v=${i ? 'tro1' : 'la1'}" alt=""><span>${name}</span></button>`).join(''); box.hidden = false;
            const wide = box.offsetWidth; box.style.left = Math.max(8, Math.min(Xoay.rong() - wide - 8, spot.left + spot.width / 2 - wide / 2)) + 'px'; box.style.top = Math.min(Xoay.cao() - box.offsetHeight - 8, spot.bottom + 4) + 'px';
        }
        function bubble(g, text) {
            const spot = g === me() ? $('#b-minh') : root.querySelector(`[data-ghe="${g}"]`); if (!spot) return;
            const q = g === me() ? $('#b-loi') : spot.querySelector('q'); if (g !== me() && Xoay.rong() < 900) root.querySelectorAll('.bai-khach q').forEach(x => { x.hidden = true; }); q.textContent = text; q.hidden = false; clearTimeout(q.timer); q.timer = setTimeout(() => { q.hidden = true; }, 2300 + text.length * 35);
        }

        // ---------- Tin nhắn ----------
        let heardAt = null, unread = 0;
        function logged(name, text, own) {
            const box = $('#b-tin'), li = document.createElement('li'); box.querySelector('.trong')?.remove(); li.className = own ? 'toi' : ''; li.innerHTML = `<b>${esc(name)}</b><span>${esc(text)}</span>`; box.append(li); while (box.children.length > 40) box.firstChild.remove(); box.scrollTop = box.scrollHeight;
            if (!own && $('#b-noi').hidden) { unread++; const dot = $('#b-moi'); dot.hidden = false; dot.textContent = unread > 9 ? '9+' : unread; }
        }
        const seatName = i => { const all = Object.entries(table.data.ghe || {}); return BaiBan.labels(all.map(([k, x]) => [k, x.n]))[all.findIndex(([k]) => k === String(i))] || ''; };
        function hearChat() { // Tin của người cùng bàn, kể cả người đang ngồi xem
            if (table.local || !table.data) return; const all = table.data.chat || {}, first = !heardAt; heardAt ||= {};
            for (const [i, m] of Object.entries(all)) { if (heardAt[i] === m.t) continue; const old = first || Number(i) === table.seat; heardAt[i] = m.t; if (old) continue; const who = table.data.ghe?.[i], g = Object.entries(table.data.van?.cho || {}).find(([, x]) => x === i), text = BaiBan.tidy(m.s); if (!who || !text) continue; if (g) bubble(Number(g[0]), text); logged(seatName(i), text); play('tinnhan'); }
        }
        async function speakUp(text) {
            text = BaiBan.tidy(text); if (!text) return; if (Date.now() - (speakUp.at || 0) < 700) { App.showToast('Từ từ, để cả bàn đọc kịp.'); return false; } speakUp.at = Date.now();
            if (!table.local) { try { await table.chat(text); } catch { App.showToast('Tin chưa gửi được. Kiểm tra mạng rồi thử lại nhé.', 'error'); return false; } }
            bubble(me(), text); logged(seats()[me()]?.n || store.name || 'Bạn', text, true);
            if (table.local) { const others = seats().map((_, g) => g).filter(g => g !== me()), g = others[Math.floor(Math.random() * others.length)], pool = talk.tin.find(([test]) => test.test(text))[1]; setTimeout(() => { if (closed) return; const line = pool[Math.floor(Math.random() * pool.length)]; bubble(g, line); logged(nameAt(g), line); play('tinnhan'); }, 1100 + Math.random() * 900); }
            return true;
        }
        function drawTable() {
            const s = S(), box = $('#b-giua'); if (!s) return; if (!ghosts.length && !dealing && !queue.length && !running) { const top = id === 'lacuoi' ? s.top >= 0 && s.phase !== 'mo' && [s.top] : s.last?.c; if (top) ghosts = [{ c: [...top], x: 0, r: 0 }]; } // Tải lại trang thì dựng lại lá đang nằm trên chiếu
            /* Lá Cuối: màu đang đánh phủ cả viền chiếu, nhãn bên cạnh và đè lên lá đổi màu (lá này nền nâu, nhìn không ra màu). */
            const chieu = $('#b-chieu'), sac = id === 'lacuoi' && table.stage !== 'xao' && s.phase !== 'het' ? s.colour : -1; chieu.classList.remove('co-sac', 'mau-0', 'mau-1', 'mau-2', 'mau-3'); if (sac >= 0) chieu.classList.add('co-sac', 'mau-' + sac);
            if (table.stage === 'xao') { if (!box.querySelector('.bai-xao')) { box.innerHTML = `<div class="bai-xao">${back.repeat(5)}</div>`; play('baitrang'); } $('#b-bao').textContent = 'Cả bàn đang cùng xáo bài…'; return; }
            const pile = ghosts.slice(-3).map((p, i, all) => `<div class="bo ${i < all.length - 1 ? 'cu' : ''}" style="--x:${p.x};--r:${p.r}">${p.c.map(c => card(id, c)).join('')}</div>`).join('');
            if (id === 'lacuoi') box.innerHTML = `<button class="noc" data-b="rut" aria-label="Rút bài, nọc còn ${L.left(s)} lá" ${canDraw() ? '' : 'disabled'}>${back}<span>${L.left(s)} lá</span></button><div class="dong">${pile}</div><div class="mau mau-${s.colour < 0 ? 'x' : s.colour}">${s.colour >= 0 ? flower[s.colour] : ''}${s.colour >= 0 ? `<span class="sac">Đang đánh<b>${L.colours[s.colour]}</b><small>${mauChu[s.colour]}</small></span>` : '<span>Màu nào cũng được</span>'}</div>`;
            else box.innerHTML = `<div class="dong">${pile}</div>`;
            // Vừa đổi màu thì giữ dòng báo tới khi có người đánh tiếp.
            const doiMau = id === 'lacuoi' && s.top >= 100 && ai !== null ? `${nameAt(ai)} đổi sang ${L.colours[s.colour]} (${mauChu[s.colour]})` : '';
            const last = s.last, text = dealing ? '' : s.phase === 'cho3' ? 'Ai cầm 3 bích đi trước…' : s.phase === 'lat' ? `${nameAt(s.turn)} lật bài còn lại` : s.phase === 'het' ? '' : s.pend ? s.turn === me() ? s.chong ? `Bạn đang nợ ${s.pend}. Chặn bằng lá ${L.face(s.top).v === 'hai' ? '+2 hoặc +4' : '+4'}, không thì rút.` : `Bạn đang nợ ${s.pend}. Bàn này không cho cộng dồn, rút thôi.` : `${nameAt(s.turn)} phải đỡ +${s.pend}` : id === 'tienlen' ? last ? `${nameAt(last.g)} đánh ${describe(last)}. ${s.turn === me() ? 'Tới bạn.' : `Chờ ${nameAt(s.turn)}.`}` : s.turn === me() ? s.must === 0 ? 'Bạn cầm 3 bích, đánh trước, nhớ kèm lá đó' : 'Bạn mở vòng mới, đánh gì cũng được' : `${nameAt(s.turn)} mở vòng mới` : s.turn === me() ? s.drew ? 'Đánh lá vừa rút, hoặc giữ lại' : doiMau ? `${doiMau}. Tới bạn.` : `Đánh màu ${L.colours[s.colour]} hoặc ${{ ngu: 'lá Ngủ nướng', quay: 'lá Quay xe', hai: 'lá +2' }[L.face(s.top).v] || (L.face(s.top).v.length > 1 ? 'lá đổi màu' : 'số ' + L.face(s.top).v)}` : doiMau ? `${doiMau}. Chờ ${nameAt(s.turn)}.` : `Chờ ${nameAt(s.turn)}`;
            baoGoc = text; $('#b-bao').textContent = text; $('#b-bao').hidden = !text;
        }
        const describe = k => k.type === 'sanh' ? `sảnh ${k.len} lá` : k.type === 'thong' ? `${k.len} đôi thông` : `${{ le: '', doi: 'đôi ', ba: 'ba lá ', tu: 'tứ quý ' }[k.type]}${k.type === 'le' ? T.nameOf(k.top) : T.names[T.rank(k.top)] === '2' ? 'heo' : T.names[T.rank(k.top)]}`;
        function drawHand() {
            const box = $('#b-tay'), list = me() < 0 || S()?.phase === 'het' ? [] : hand(), width = box.clientWidth, n = list.length; chosen = chosen.filter(c => list.includes(c));
            // Luôn một hàng. Tiến lên 13 lá vừa màn hẹp; Lá Cuối đông bài thì giữ độ hở đủ đọc và cho vuốt ngang.
            const ngang = root.classList.contains('ngang'), cao = Xoay.cao(), low = !ngang && cao < 480, small = !ngang && width < 620, w = Math.round(ngang ? Math.max(56, Math.min(92, cao * .2)) : low ? 58 : small ? Math.max(62, Math.min(84, width * .208)) : Math.min(96, cao * .13)), gap = id === 'lacuoi' ? w * .33 : 0, step = n > 1 ? Math.max(gap, Math.min(w * (small ? .64 : .84), (width - w - 6) / (n - 1))) : 0;
            const whole = w + step * (n - 1), over = Math.max(0, whole + 6 - width), tall = w * 1.452; pan = Math.max(0, Math.min(over, pan)); const left = over ? 3 - pan : (width - whole) / 2;
            box.style.setProperty('--w', w + 'px'); box.style.height = (ngang ? Math.round(tall * .86) + 18 : tall + 32) + 'px'; const hid = over ? [Math.floor(pan / step + .4), Math.floor((over - pan) / step + .4)] : [0, 0]; box.dataset.trai = hid[0] ? '‹ ' + hid[0] : ''; box.dataset.phai = hid[1] ? hid[1] + ' ›' : '';
            const alive = new Map([...box.children].map(el => [Number(el.dataset.la), el])); alive.forEach((el, c) => { if (!list.includes(c)) el.remove(); });
            const turn = myTurn(), fresh = []; playable = id === 'tienlen' && turn && table.S.last ? new Set(T.legal(table.S, me(), table.hands[me()]).flat()) : null;
            const deck = Xoay.hop($('#b-chieu')), here = Xoay.hop(box), mid = [deck.left + deck.width / 2 - here.left - w / 2, deck.top + deck.height / 2 - here.top - tall / 2];
            list.forEach((c, i) => {
                let el = alive.get(c); const x = left + step * i, y = ngang ? 16 : 24, u = n > 1 ? i / (n - 1) * 2 - 1 : 0, arch = over ? 0 : u * u * Math.min(small || ngang ? 6 : 9, n);
                if (!el) { el = document.createElement('button'); el.className = classOf(id, c); el.dataset.la = c; el.style.cssText = placed(id, c); el.innerHTML = front(id, c); el.setAttribute('aria-label', G.nameOf(c)); fresh.push([el, x, y + arch, i]); }
                if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
                const on = chosen.includes(c); const dim = id === 'lacuoi' ? turn && !L.fits(table.S, c) : !!playable && !playable.has(c); el.style.translate = `${x.toFixed(1)}px ${(y + arch - (on ? ngang ? 16 : 20 : 0) + (dim && !on ? 7 : 0)).toFixed(1)}px`; el.style.rotate = arch ? `${(u * (small || ngang ? 1.6 : 2.6)).toFixed(2)}deg` : ''; el.setAttribute('aria-pressed', String(on));
                el.classList.toggle('mo', dim);
            });
            // Lá Cuối: lá vừa rút sáng viền tới khi bạn quyết đánh hay giữ.
            if (id === 'lacuoi' && !dealing && fresh.length === 1) moiRut = Number(fresh[0][0].dataset.la);
            [...box.children].forEach(el => el.classList.toggle('vua-rut', turn && !!table.S.drew && Number(el.dataset.la) === moiRut));
            // Lá mới bay từ giữa bàn về tay, úp lưng rồi lật mặt.
            if (fresh.length && !kit.calm()) fresh.forEach(([el, x, y, i], k) => {
                const gap = dealing ? 95 : 70, wait = k * gap; el.classList.add('up');
                el.animate([{ transform: `translate(${mid[0] - x}px,${mid[1] - y}px) rotate(-140deg) scale(.8)`, opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'none' }], { duration: 380, delay: wait, easing: 'cubic-bezier(.22,.8,.3,1)', fill: 'backwards' });
                setTimeout(() => { if (closed) return; if (dealing || fresh.length < 5) play('baichia', { vol: .7 }); }, wait + 60);
                setTimeout(() => flip(el), dealing ? fresh.length * gap + 300 + i * 26 : wait + 330);
            });
        }
        function flip(el) { if (!el.classList.contains('up')) return; const a = el.animate([{ transform: 'none' }, { transform: 'scaleX(.04) translateY(-6px)' }], { duration: 85, easing: 'ease-in' }); a.onfinish = () => { el.classList.remove('up'); el.animate([{ transform: 'scaleX(.04) translateY(-6px)' }, { transform: 'none' }], { duration: 130, easing: 'ease-out' }); }; }
        const canDraw = () => id === 'lacuoi' && myTurn() && !table.S.owe[me()] && L.left(table.S) > 0 && (table.S.pend || !table.S.drew);
        // Chọn sai thì nói ngay đang phải đỡ gì, khỏi đợi bấm Đánh mới biết.
        function wrong() {
            const s = table.S; if (!chosen.length || !myTurn()) return '';
            const got = G.check(s, me(), chosen); if (got.kind) return '';
            if (id === 'lacuoi') return s.pend || s.owe[me()] ? got.why : `Lá này không khớp. Cần màu ${L.colours[s.colour]} hoặc cùng số, cùng loại.`;
            const last = s.last, kind = T.classify(chosen);
            if (last && (!kind || kind.type !== last.type || kind.len !== last.len)) return last.type === 'le' ? `Đang đỡ 1 lá. Chọn 1 lá cao hơn ${T.nameOf(last.top)}.` : `Đang đỡ ${describe(last)}. Chọn đúng kiểu đó và cao hơn.`;
            if (last && s.must < 0) return `Chưa đủ lớn. Cần cao hơn ${describe(last)}.`;
            return kind ? got.why : 'Chưa thành bộ: đánh 1 lá, đôi, ba lá hoặc sảnh từ 3 lá.';
        }
        function drawButtons() {
            const box = $('#b-nut'), s = table.S; let html = '', call = '';
            const warn = s && me() >= 0 && s.phase === 'choi' && !table.auto && table.stage !== 'xao' ? wrong() : '';
            const meo = !warn && id === 'lacuoi' && s?.phase === 'choi' && chosen.length === 1 ? { ngu: 'Ngủ nướng: người kế mất lượt.', quay: s.n - s.dead.length === 2 ? 'Quay xe: còn hai người nên bạn đi tiếp.' : 'Quay xe: đảo chiều vòng.', hai: 'Khách tới: người kế rút 2.', gio: 'Đổi gió: bạn chọn màu tiếp theo.', bon: 'Họ hàng: bạn chọn màu, người kế rút 4.' }[L.face(chosen[0]).v] || '' : '', noi = warn || meo;
            if (noi || warned.chon) { $('#b-bao').textContent = noi || baoGoc; $('#b-bao').hidden = !(noi || baoGoc); warned.chon = !!noi; if (noi) tell(noi); }
            if (!s || me() < 0 || s.phase === 'het' || table.stage === 'xao') { if (box.dataset.html !== '') { box.dataset.html = ''; box.innerHTML = ''; } $('#b-ho').innerHTML = $('#b-ho').dataset.html = ''; return; }
            if (table.auto) html = `<button class="btn btn-gold btn-lg" data-b="lai">Máy đang đánh hộ. Bấm để tự đánh</button>`;
            else if (id === 'tienlen') {
                const free = s.phase === 'choi' && s.last && s.turn !== me() && T.check(s, me(), chosen).kind;
                const mine = myTurn(), stuck = mine && s.last && playable && !playable.size, kind = chosen.length ? T.classify(chosen) : null, ahead = s.phase === 'choi' && s.last && !mine && !dealing && s.turn !== me() && !s.passed[me()] && s.counts[me()] > 0; if (!ahead && !mine) early = false;
                html = `<button class="btn ${stuck ? 'btn-gold nhac' : ''}" data-b="${ahead ? 'truoc' : 'bo'}" ${ahead ? `aria-pressed="${early}"` : mine && s.last ? '' : 'disabled'}>${ahead ? early ? 'Sẽ bỏ ✓' : 'Bỏ trước' : 'Bỏ lượt'}</button>${warn ? '<button class="btn" data-b="huy">Bỏ chọn</button>' : `<button class="btn" data-b="goi" ${mine && !stuck ? '' : 'disabled'}>Gợi ý</button>`}<button class="btn btn-gold" data-b="danh" ${(mine || free) && chosen.length && !warn ? '' : 'disabled'}>${free || (mine && s.last && kind && ['tu', 'thong'].includes(kind.type) && T.check(s, me(), chosen).kind) ? 'Chặt!' : kind && chosen.length > 1 ? 'Đánh ' + describe(kind) : kind ? `Đánh ${T.names[T.rank(chosen[0])]}${'♠♣♦♥'[T.suit(chosen[0])]}` : 'Đánh'}</button>`;
            } else {
                const left = s.counts[me()], own = s.vul === me() || (myTurn() && left === 2), prey = s.vul >= 0 && s.vul !== me() && live();
                call = (prey ? `<button class="btn btn-red" data-b="bat">Bắt ${esc(nameAt(s.vul))} quên hô!</button>` : '') + (own ? `<button class="btn btn-red ${armed ? 'len' : ''}" data-b="ho" aria-pressed="${armed}">${armed ? 'Sẽ hô khi đánh' : 'Hô “Lá cuối!”'}</button>` : '');
                html = (myTurn() && s.drew && !s.pend || (myTurn() && L.left(s) === 0) ? '<button class="btn" data-b="bo">Giữ lại, qua lượt</button>' : `<button class="btn" data-b="rut" ${canDraw() ? '' : 'disabled'}>${s.pend && s.turn === me() ? `Chịu rút ${s.pend} lá` : 'Rút bài'}</button>`)
                    + `<button class="btn btn-gold" data-b="danh" ${myTurn() && chosen.length && !warn ? '' : 'disabled'}>Đánh</button>`;
            }
            const shoutBox = $('#b-ho'); if (shoutBox.dataset.html !== call) { shoutBox.dataset.html = call; shoutBox.innerHTML = call; }
            if (box.dataset.html !== html) { const focus = document.activeElement?.dataset?.b, giu = 'data-b="bo">Giữ lại', moiHien = html.includes(giu) && !box.dataset.html?.includes(giu); box.dataset.html = html; box.innerHTML = html; if (moiHien) { const b = box.querySelector('[data-b=bo]'); b.disabled = true; setTimeout(() => { b.disabled = false; }, 700); } /* Giữ lại nằm đúng chỗ Rút bài: khoá một nhịp để khỏi bấm nhầm. */ if (focus && root.contains(document.activeElement) === false) box.querySelector(`[data-b="${focus}"]:enabled`)?.focus({ preventScroll: true }); }
        }
        function draw() { if (closed || !table.S) return; if (table.id !== id) { id = table.id; G = B.games[id]; } root.dataset.tro = id; root.setAttribute('aria-label', titles[id]); drawPeople(); drawTable(); drawHand(); drawButtons(); asks(); }
        // Lá Cuối: vừa rút mà vẫn không đánh được thì tự qua lượt, đỡ phải bấm.
        function asks() {
            if (id !== 'lacuoi' || !myTurn()) return; const s = table.S, cards = table.hands[me()] || [];
            if (s.owe[me()] || cards.length !== s.counts[me()] || cards.some(c => L.fits(s, c)) || !(s.drew && !s.pend)) return;
            const key = table.round + ':' + s.next; if (soonAt === key) return; soonAt = key; setTimeout(() => { if (!closed && myTurn() && table.S.drew) table.push(me(), { k: 'bo' }); }, 900);
        }

        // ---------- Diễn lại từng nước đi ----------
        const centre = el => { const b = Xoay.hop(el); return [b.left + b.width / 2, b.top + b.height / 2]; };
        const spotOf = g => (g === me() ? $('#b-tay') : root.querySelector(`[data-ghe="${g}"] .mat`)) || $('#b-chieu');
        function fly(from, to, html, ms = 320, count = 1) {
            if (kit.calm()) return Promise.resolve(); const [x, y] = centre(from), [u, v] = centre(to);
            return Promise.all(Array.from({ length: count }, (_, i) => { const el = document.createElement('div'); el.className = 'bai-bay'; el.innerHTML = html; root.append(el); return el.animate([{ transform: `translate(${x}px,${y}px) scale(.7) rotate(-20deg)` }, { transform: `translate(${u}px,${v}px) scale(.85) rotate(6deg)`, opacity: .9 }], { duration: ms, delay: i * 80, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).finished.catch(() => {}).then(() => el.remove()); }));
        }
        function shout(text, sub = '', kind = '') { root.querySelectorAll('.bai-ho').forEach(el => el.remove()); const el = document.createElement('div'); el.className = `bai-ho ${kind}`; el.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; $('#b-chieu').append(el); setTimeout(() => el.remove(), kit.calm() ? 1300 : 1750); tell(`${text}. ${sub}`); }
        const pause = ms => new Promise(done => setTimeout(done, ms));
        // Bài từ tay ra bàn: bài của mình bay đúng từ chỗ đang cầm, bài người khác úp rồi lật giữa đường. Trả về lúc lá cuối chạm chiếu.
        function toss(pile, list, g) {
            const from = centre(g === 'm' ? $('.noc') || $('#b-chieu') : spotOf(g)), els = [...pile.children], gap = els.length > 5 ? 42 : 30, own = g === me(), time = own ? 250 : 330;
            els.forEach((el, i) => {
                const box = Xoay.hop(el), u = box.left + box.width / 2, v = box.top + box.height / 2, start = own && hands.get(list[i]), [x, y] = start || from, big = start ? start[2] / el.offsetWidth : .55, dx = x - u, dy = y - v;
                el.style.zIndex = i; el.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${own ? 0 : -50 + i * 6}deg) scale(${big})` }, { transform: `translate(${dx * .38}px,${dy * .38 - 34}px) rotate(${own ? 8 : -14}deg) scale(1.16)`, offset: .55, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none' }], { duration: time, delay: i * gap, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'backwards' });
                if (!own && g !== 'm') { el.classList.add('up'); setTimeout(() => el.classList.remove('up'), i * gap + time * .5); }
            });
            hands.clear(); return time + (els.length - 1) * gap;
        }
        // Dọn vòng: cả xấp bài gom lại bay về người thắng vòng.
        async function gather(g) {
            const piles = [...root.querySelectorAll('.dong .bo')], to = spotOf(g); if (!piles.length || kit.calm()) return; const [x, y] = centre(to); play('vut', { pan: panOf(g), vol: .7 });
            await Promise.all(piles.map((el, i) => { const [u, v] = centre(el); return el.animate([{}, { transform: `translate(${(x - u) * .1}px,${(y - v) * .1 - 12}px) rotate(${i * 14 - 14}deg) scale(.86)`, offset: .3 }, { transform: `translate(${x - u}px,${y - v}px) rotate(${60 - i * 40}deg) scale(.18)`, opacity: .2 }], { duration: 400, delay: i * 40, easing: 'cubic-bezier(.5,0,.7,.4)', fill: 'forwards' }).finished.catch(() => {}); }));
        }
        // Lá bị chặt đứt đôi, văng hai nửa.
        function slice(old) {
            if (!old || kit.calm()) return; [...old.children].slice(-2).forEach((la, k) => { const b = Xoay.hop(la); ['polygon(0 0,100% 0,100% 32%,0 68%)', 'polygon(0 68%,100% 32%,100% 100%,0 100%)'].forEach((clip, i) => { const half = la.cloneNode(true); half.style.cssText += `;position:fixed;z-index:6;left:${b.left}px;top:${b.top}px;margin:0;--w:${la.offsetWidth}px;clip-path:${clip}`; root.append(half); half.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(i ? -1 : 1) * (60 + k * 30)}px,${i ? 150 : -90}px) rotate(${(i ? -1 : 1) * 75}deg)`, opacity: 1, offset: .7 }, { transform: `translate(${(i ? -1 : 1) * (90 + k * 30)}px,${i ? 240 : 40}px) rotate(${(i ? -1 : 1) * 130}deg)`, opacity: 0 }], { duration: 820, easing: 'cubic-bezier(.2,.6,.6,1)' }).finished.catch(() => {}).then(() => half.remove()); }); }); old.style.visibility = 'hidden';
        }
        const purse = g => g === me() ? $('#b-diem') || $('#b-minh') : spotOf(g);
        const coins = (from, to, n) => { if (kit.calm() || typeof Vfx === 'undefined') return; let k = 0; Vfx.fly(purse(from), purse(to), { n: Math.min(12, n * 2), each: () => { play('xu', { note: undefined, pitch: .95 + k++ * .035, pan: panOf(to), vol: .8 }); } }); };
        async function show({ m, events, S: s }) {
            const hurry = queue.length > 3, played = events.find(e => e.t === 'danh' || e.t === 'mo'), chop = events.find(e => e.t === 'chat'), lead = !ghosts.length; let kind = null;
            if (chosen.length && m.g === me()) chosen = [];
            if (played) {
                const list = [...m.c].sort((a, b) => a - b); shown = s; drawPeople(); if (id === 'tienlen') kind = T.classify(list);
                ghosts = [...ghosts.slice(-2), { c: list, x: (Math.random() - .5).toFixed(2), r: (Math.random() - .5).toFixed(2) }]; ai = m.g === 'm' ? null : m.g; drawTable();
                const piles = root.querySelectorAll('.dong .bo'), newest = piles[piles.length - 1]; drawHand(); if (m.g !== me()) tell(`${nameAt(m.g)} đánh ${list.map(G.nameOf).join(', ')}`);
                const strong = chop || kind && (kind.type === 'tu' || kind.type === 'thong') ? 3 : id === 'tienlen' && T.rank(list.at(-1)) === 12 || list.length > 4 ? 2 : 1;
                if (newest && !kit.calm() && !hurry) {
                    if (m.g !== 'm') lunge(m.g, strong);
                    const time = toss(newest, list, m.g), at = m.g === 'm' ? 0 : panOf(m.g) * .5;
                    await pause(time - 40); if (closed) return;
                    const [x, y] = centre(newest); if (!chop) play('baidat', { pan: at, vol: .8 + strong * .1 });
                    fx('burst', ...Xoay.ra(x, y + 20), 'bui', { n: 4 + strong * 6, scale: .7 + strong * .2 }); if (strong > 1) { fx('shake', $('#b-chieu'), strong * 2, 240); buzz(12 * strong); if (!chop) reo('gat', m.g); } newest.animate([{ scale: 1 }, { scale: 1.05, offset: .3 }, { scale: 1 }], { duration: 170 });
                    if (kind && T.rank(kind.top) === 12 && kind.type !== 'thong') { play('heo', { vol: .7 }); fx('ring', newest, { size: 220, colour: T.suit(kind.top) > 1 ? '#ff8fa3' : '#b9c4ff' }); voice(m.g, 'heo', 'heo', .6); }
                    else if (!chop && kind?.type === 'sanh' && kind.len > 4) { [...newest.children].forEach((el, i) => el.animate([{ translate: '0 0' }, { translate: '0 -16px' }, { translate: '0 0' }], { duration: 300, delay: i * 45 })); fx('burst', newest, 'sao', { n: 8 + kind.len }); if (kind.len > 6) parade(m.g, `Sảnh ${kind.len} lá!`, '', 'nhe'); voice(m.g, 'sanh', 'dai', .5); }
                    else if (!chop && kind && (kind.type === 'tu' || kind.type === 'thong')) { parade(m.g, kind.type === 'tu' ? 'Tứ quý!' : `${kind.len} đôi thông!`); fx('burst', newest, 'tia', { n: 24 }); voice(m.g, kind.type === 'tu' ? 'tuquy' : 'thong'); }
                } else { play('baidat'); await pause(hurry ? 20 : 120); }
            }
            for (const e of events) {
                if (closed) return; const who = nameAt(e.g);
                if (e.t === 'co') bubble(e.g, '3 bích đây, đi trước nha');
                if (e.t === 'bo') { if (id !== 'tienlen') bubble(e.g, 'Qua lượt'); else if (!voice(e.g, 'bo')) { if (seats()[e.g]?.bot) speak(e.g, 'bo'); else bubble(e.g, 'Bỏ'); } play('nac', { vol: .5, pitch: .75, pan: panOf(e.g) }); }
                if (e.t === 'chat') {
                    const piles = root.querySelectorAll('.dong .bo'), newest = piles[piles.length - 1]; play('chem'); slice(piles[piles.length - 2]); lunge(e.g, 3); if (!kit.calm()) { const cut = document.createElement('i'); cut.className = 'bai-nhat'; $('#b-chieu').append(cut); setTimeout(() => cut.remove(), 520); await pause(110); }
                    parade(e.g, e.heo ? 'Chặt heo!' : 'Chặt chồng!', `${who} chặt ${nameAt(e.v).replace('Bạn', 'bạn')}, đang treo ${e.pot} điểm`, 'chat'); if (e.heo) play('heo', { delay: .12 }); fx('flash', '#ffe2a0', .35); fx('shake', root.querySelector('.bai-chieu'), 15, 620); fx('burst', newest, 'lua', { n: 46, power: 900 }); fx('burst', newest, 'manh', { n: 16, colour: '#ffcf6a' }); fx('ring', newest, { size: 460, colour: '#ffb23a' }); coins(e.v, e.g, e.pot);
                    face(e.g, 'ung', 3600); face(e.v, 'gat', 3600); reo('gat', e.g, e.v); voice(e.g, 'chat', 'chat'); voice(e.v, 'bichat', 'bichat', 1, 1.5); buzz(e.v === me() ? [80, 40, 120] : [40, 40, 90]);
                    if (table.local && seats()[e.v]?.bot && e.g === me() && Math.random() < .5) setTimeout(() => { if (!closed) hurl(e.v, me(), 0); }, 1500);
                    if (me() >= 0 && e.g === me() && e.heo) tally('heo'); if (me() >= 0 && e.v === me() && e.heo) tally('matheo');
                }
                if (e.t === 'tra') notes.push(`${nameAt(e.g)} chặt ${nameAt(e.v)}, ăn ${e.pot} điểm`);
                if (e.t === 'cong') { notes.push(`${nameAt(e.g)} cóng, chưa đánh được lá nào`); face(e.g, 'gat', 4000); voice(e.g, 'bet', 'cong'); }
                if (e.t === 've') {
                    await choLao(); if (closed) return; if (e.place === 1 && id === 'tienlen') reo('gat', e.g);
                    if (id === 'tienlen') parade(e.g, `${who} về ${['nhất', 'nhì', 'ba'][e.place - 1] || 'đích'}!`, '', e.place === 1 ? 've' : 'nhe'); else parade(e.g, `${who} hết bài!`, '', 've'); face(e.g, 'ung', 4000); if (e.place === 1 || id !== 'tienlen') voice(e.g, 'nhat', 've'); else speak(e.g, 've');
                    if (e.place === 1) { fx('celebrate', e.g === me() ? 3 : 1, e.g === me() ? $('#b-chieu') : spotOf(e.g)); play(e.g === me() ? 'win' : 'dung'); } if (e.g === me()) buzz(60);
                }
                if (e.t === 'trang') { await choLao(); if (closed) return; parade(e.g, 'Tới trắng!', `${who} có ${e.name.toLowerCase()}`, 've'); play('win'); notes.push(`${who} tới trắng: ${e.name.toLowerCase()}`); ghosts = [{ c: [...m.c].sort((a, b) => a - b), x: 0, r: 0 }]; tray.push({ g: e.g, c: ghosts[0].c }); fx('celebrate', 4, $('#b-chieu')); face(e.g, 'ung', 5000); voice(e.g, 'toitrang', 'trang'); if (e.g === me()) tally('trang'); await pause(kit.calm() ? 300 : 1500); }
                if (e.t === 'lat') { tray.push({ g: e.g, c: e.c, fee: e.fee }); if (id === 'tienlen' && e.fee) { notes.push(`${who} thối bài, mất ${e.fee} điểm`); if (!hurry) { bubble(e.g, 'Thối heo rồi…'); play('heo'); coins(e.g, s.rank[0], e.fee); face(e.g, 'gat', 4000); } } play('baixoe', { vol: .8 }); }
                if (e.t === 'rut') { if (!hurry) fly($('.noc') || $('#b-chieu'), spotOf(e.g), back, 300, Math.min(e.m, 4)); play('bairut'); if (e.fine) { bubble(e.g, 'Quên hô, phạt 2 lá'); voice(e.g, 'bichat'); } else if (e.hit) { bubble(e.g, `Trời ơi ${e.m} lá!`); face(e.g, 'gat'); fx('shake', spotOf(e.g), 7); if (e.m > 3) voice(e.g, 'congto', null, 1, .5); if (e.m > 5) { parade(e.g, `Rút ${e.m} lá!`, who, 'chat'); play('tut'); } } }
                if (e.t === 'ho') { parade(e.g, 'Lá cuối!', `${who} còn đúng một lá`, 'nhe'); play('chuong', { vol: .5 }); voice(e.g, 'lacuoi', null, 1, .15); }
                if (e.t === 'bat') { parade(e.g, 'Bắt quả tang!', `${who} bắt ${nameAt(e.d).replace('Bạn', 'bạn')} quên hô`, 'chat'); play('chem', { vol: .7 }); face(e.d, 'gat'); buzz(50); voice(e.g, 'quenho', null, 1, .2); }
                if (e.t === 'duoi') { shout('Đi sai luật', `${who} bị mời khỏi ván`); notes.push(`${who} gửi nước đi sai luật nên bị mời ra`); }
                if (e.t === 'danh' && id === 'lacuoi') { const line = { ngu: 'Ngủ nướng đi cưng', quay: 'Quay xe!', hai: 'Khách tới, thêm 2', bon: 'Họ hàng tới, thêm 4!' }[e.v]; if (line) { if (!voice(e.g, { ngu: 'cam', quay: 'doichieu', hai: 'cong', bon: 'cong' }[e.v])) bubble(e.g, line); if (e.g !== 'm') lunge(e.g, 3); } if (e.v === 'bon') fx('shake', $('#b-chieu'), 9); if (e.g !== 'm' && !hurry) { if (e.v === 'hai' || e.v === 'bon') await don(s.turn, '+' + (s.pend || (e.v === 'hai' ? 2 : 4))); else if (e.v === 'ngu') { let g = e.g; do g = (g + (s.dir || 1) + s.n) % s.n; while (s.dead.includes(g)); await don(g, 'Zzz'); } else if (e.v === 'quay') quayXe(s.dir || 1); if (closed) return; if (e.v === 'bon') reo('gat', e.g, s.turn); } if (['gio', 'bon'].includes(e.v)) fx('burst', $('.mau') || $('#b-chieu'), 'hoa', { n: 18 }); }
                if (e.t === 'vong') { if (!hurry) await pause(380); if (closed) return; if (!hurry) await gather(e.g); if (closed) return; ghosts = []; }
            }
            // Ai còn đúng một lá thì cả bàn phải biết.
            if (id === 'tienlen' && played && s.phase === 'choi' && s.counts[m.g] === 1 && !warned[m.g]) { warned[m.g] = 1; play('tim', { vol: .8 }); voice(m.g, 'motla', 'mot'); if (m.g !== me()) fx('ring', spotOf(m.g), { size: 190, colour: '#ff6a5a' }); }
            if (id === 'tienlen' && typeof Nhac !== 'undefined' && s.phase === 'choi') { const low = Math.min(...s.counts.filter(n => n > 0)); Nhac.level(low < 3 ? 3 : low < 6 ? 2 : 1); }
            shown = s; drawPeople(); drawTable(); drawButtons(); await pause(hurry ? 40 : events.some(e => e.t === 'chat' || e.t === 've') ? 850 : 200);
        }
        async function pump() {
            if (running) return; running = true; await dealt;
            while (queue.length && !closed) { try { await show(queue.shift()); } catch (error) { console.error(error); } }
            running = false; shown = null; if (closed) return;
            armed = armed && table.S.counts?.[me()] === 2; draw(); if (table.S.phase === 'het') result();
            else if (myTurn() && soonAt !== 'keng' + table.S.turn + table.S.counts) { soonAt = id === 'lacuoi' ? soonAt : 'keng' + table.S.turn + table.S.counts; play('denluot'); buzz(20); }
            if (early && myTurn() && table.S.last) { early = false; const S0 = table.S; setTimeout(() => { if (!closed && table.S === S0 && myTurn()) push({ k: 'bo' }); }, 260); }
        }
        function begin() {
            if (typeof BaiGiong !== 'undefined' && store.long !== false) { const all = seats(), g = (me() + 1) % (all.length || 1); BaiGiong.warm(all.map(p => p.face)); voice(g, 'chao', null, 1, 1.4); }
            paid = false; $('#b-nem').hidden = true; seats().forEach(s => { if (s.face) for (const mood of ['ung', 'gat']) new Image().src = `art/3d/n-${s.face}-${mood}.webp?v=tro1`; }); root.querySelector('.bai-ket')?.remove(); queue = []; ghosts = []; tray = []; notes = []; chosen = []; armed = false; early = false; hint = 0; shown = null; said = {}; moods = {}; warned = {}; ready = new Set(); ai = moiRut = null; hands.clear(); asking = null; root.querySelector('.bai-chon')?.remove(); $('#b-tay').innerHTML = '';
            const round = table.round, late = table.S && Object.keys(table.S.used).length > 1; dealing = !late; draw();
            dealt = late ? Promise.resolve() : (async () => {
                await warm(id, root); if (closed || table.round !== round) return; await deal(); if (closed || table.round !== round) return; dealing = false; draw();
            })().catch(() => {}).then(() => { if (table.round === round) { dealing = false; if (!closed) draw(); } });
            heardAt = heardAt || null; if (!running) dealt.then(() => { if (!closed && !queue.length && table.round === round) pump(); });
        }
        // Chia bài: từng vòng một, lưng bài bay tới từng người, bài của mình rơi về tay rồi lật cả loạt.
        async function deal() {
            const box = $('#b-giua'), g0 = Math.max(0, me()), n = seats().length, each = id === 'tienlen' ? 13 : 7; play('baitrang'); if (kit.calm()) { drawHand(); return; }
            box.innerHTML = `<div class="bai-xao">${back.repeat(5)}</div>`; await pause(520); if (closed) return; box.innerHTML = `<div class="bai-coc">${back.repeat(4)}</div>`;
            for (let k = 0; !(table.hands[me()] || []).length && me() >= 0 && k < 30; k++) { await pause(100); if (closed) return; } // Bàn trực tiếp: bài mình còn đang tải
            const [x, y] = centre(box.firstChild); drawHand();
            const flights = []; for (let r = 0; r < each; r += 2) for (let i = 1; i < n; i++) { const g = (g0 + i) % n, spot = root.querySelector(`[data-ghe="${g}"] .mat`); if (!spot) continue; const [u, v] = centre(spot), el = document.createElement('div'); el.className = 'bai-bay'; el.innerHTML = back; root.append(el); flights.push(el.animate([{ transform: `translate(${x}px,${y}px) rotate(${i * 40}deg) scale(1)`, opacity: 1 }, { transform: `translate(${u}px,${v}px) rotate(${i * 40 + 260}deg) scale(.45)`, opacity: .9 }], { duration: 330, delay: r * 95 + i * 32, easing: 'cubic-bezier(.3,.6,.4,1)', fill: 'both' }).finished.catch(() => {}).then(() => el.remove())); }
            await Promise.all([...flights, pause(me() >= 0 ? each * 95 + 330 + each * 26 + 220 : 0)]); if (closed) return; play('baixoe'); box.innerHTML = '';
        }

        // ---------- Người chơi bấm ----------
        const tally = key => { store.so[key] = (store.so[key] || 0) + 1; save(); };
        const complain = text => { play('loi'); $('#b-bao').textContent = text; tell(text); const tay = $('#b-tay'); tay.classList.remove('lac'); void tay.offsetWidth; tay.classList.add('lac'); };
        async function push(move) { hands.clear(); for (const c of move.c || []) { const el = root.querySelector(`#b-tay [data-la="${c}"]`); if (el) { const b = Xoay.hop(el); hands.set(c, [b.left + b.width / 2, b.top + b.height / 2, el.offsetWidth]); } } early = false; chosen = []; hint = 0; const ok = await table.push(me(), move); if (!ok && !closed) draw(); }
        function playCards() {
            const got = G.check(table.S, me(), chosen); if (!got.kind) { complain(got.why); return; }
            if (id === 'tienlen') { push({ k: 'danh', c: [...chosen] }); return; }
            const c = chosen[0], move = { k: 'danh', c: [c], ...(armed && table.S.counts[me()] === 2 ? { h: 1 } : {}) };
            if (L.face(c).c >= 0) { push(move); return; }
            root.querySelector('.bai-chon')?.remove(); const box = document.createElement('div'); box.className = 'bai-chon'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Chọn màu');
            box.innerHTML = `<p>Đổi sang màu nào?</p>${L.colours.map((name, i) => `<button class="mau-${i}" data-mau="${i}">${flower[i]}<b>${name}</b></button>`).join('')}`; asking = move; root.append(box); box.querySelectorAll('button')[L.bestColour(table.hands[me()].filter(x => x !== c))].focus({ preventScroll: true });
        }
        // Bàn đang có đôi, sảnh… thì chạm một lá là nhấc luôn cả bộ nhỏ nhất đỡ được có lá đó.
        function pick(c) {
            if (chosen.includes(c)) { chosen = chosen.filter(x => x !== c); play('bairut', { vol: .35, pitch: .85 }); return; }
            const last = table.S?.last; if (!chosen.length && myTurn() && last && last.type !== 'le') { const fit = T.legal(table.S, me(), table.hands[me()]).filter(ids => ids.includes(c)).sort((a, b) => (T.classify(a).type === last.type ? 0 : 1) - (T.classify(b).type === last.type ? 0 : 1) || Math.max(...a) - Math.max(...b))[0]; if (fit) { chosen = [...fit]; play('bairut', { vol: .6 }); return; } }
            chosen = [...chosen, c]; play('bairut', { vol: .5, pitch: 1.1 }); buzz(6);
        }
        // Vuốt ngang để nhấc nhiều lá, hất lên để đánh.
        const tay = $('#b-tay'); let drag = null;
        tay.addEventListener('pointerdown', event => { const el = event.target.closest('[data-la]'); swiped = false; if (!el || event.button) return; const c = Number(el.dataset.la), [px, py] = Xoay.diem(event.clientX, event.clientY); drag = { c, x: px, y: py, on: !chosen.includes(c), seen: new Set(), had: chosen.includes(c), pan }; if (event.pointerType === 'touch') peek(el, 170); });
        // Chạm giữ một lá để soi to, khỏi bấm nhầm trên màn nhỏ.
        let peeking = 0;
        // Lá đang nằm dưới ngón tay hiện to phía trên tay bài: ngón che mất chất vẫn đọc được, nhả tay là chọn đúng lá đó.
        function soi(el) { const box = $('#b-xem'), b = Xoay.hop(el); if (box.hidden || box.dataset.la !== el.dataset.la) { box.dataset.la = el.dataset.la; box.innerHTML = card(id, Number(el.dataset.la)); box.hidden = false; } box.style.left = Math.max(6, Math.min(Xoay.rong() - 128, b.left + b.width / 2 - 61)) + 'px'; box.style.top = Math.max(6, b.top - 196) + 'px'; }
        function peek(el, sau) { unpeek(); peeking = setTimeout(() => soi(el), sau); }
        function unpeek() { clearTimeout(peeking); $('#b-xem').hidden = true; }
        tay.addEventListener('wheel', event => { if (id !== 'lacuoi') return; const was = pan; pan += event.deltaX || event.deltaY; drawHand(); if (pan !== was) event.preventDefault(); }, { passive: false });
        addEventListener('pointermove', slide); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
        function slide(event) {
            if (!drag || closed) return; const [px, py] = Xoay.diem(event.clientX, event.clientY), dx = px - drag.x, dy = py - drag.y; if (Math.abs(dy) > 24 && Math.abs(dy) > Math.abs(dx) || id !== 'tienlen' && Math.abs(dx) > 10) unpeek(); /* hất lên để đánh, hay kéo trượt tay bài: thôi soi */
            if (id !== 'tienlen') { if (drag.wide || Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) { drag.wide = swiped = true; pan = drag.pan - dx; drawHand(); } return; } if (!drag.wide && (Math.abs(dx) < 14 || Math.abs(dy) > Math.abs(dx) * 1.3)) return;
            drag.wide = swiped = true; const at = document.elementFromPoint(event.clientX, event.clientY)?.closest?.('#b-tay [data-la]'); let changed = false;
            if (at && event.pointerType === 'touch') { clearTimeout(peeking); soi(at); }
            for (const c of [drag.c, at && Number(at.dataset.la)]) if (c !== null && c !== undefined && !drag.seen.has(c)) { drag.seen.add(c); if (drag.on !== chosen.includes(c)) { chosen = drag.on ? [...chosen, c] : chosen.filter(x => x !== c); changed = true; } }
            if (changed) { play('bairut', { vol: .4, pitch: 1.1 }); drawHand(); drawButtons(); }
        }
        function drop(event) {
            const dangSoi = !$('#b-xem').hidden; unpeek(); if (!drag) return; const d = drag, [px, py] = Xoay.diem(event.clientX, event.clientY), up = d.y - py; drag = null; if (event.type === 'pointercancel' || d.wide || up < 46 || Math.abs(px - d.x) > up * 1.2 || closed) {
                if (d.wide) setTimeout(() => { swiped = false; }, 60);
                else if (dangSoi && event.type === 'pointerup' && !closed) { /* Giữ để soi rồi nhả là chọn. Giữ lâu thì điện thoại không báo "bấm" nên tự chọn ở đây. */ swiped = true; setTimeout(() => { swiped = false; }, 60); if (id === 'lacuoi') chosen = d.had ? [] : [d.c]; else pick(d.c); drawHand(); drawButtons(); }
                return;
            }
            swiped = true; setTimeout(() => { swiped = false; }, 60); if (!d.had) { if (id === 'lacuoi') chosen = [d.c]; else pick(d.c); } drawHand(); drawButtons(); const button = root.querySelector('[data-b=danh]'); if (button && !button.disabled) playCards();
        }
        root.addEventListener('click', event => {
            const button = event.target.closest('button'); if (!button) { $('#b-nem').hidden = true; if (!event.target.closest('.bai-to')) sheet(); if (asking && !event.target.closest('.bai-chon')) { asking = null; root.querySelector('.bai-chon')?.remove(); } return; }
            const { b, la, noi, mau, nem, mon, ban } = button.dataset; if (!button.closest('.bai-nem') && nem === undefined) $('#b-nem').hidden = true;
            if (!button.closest('.bai-to') && !sheets.includes(b)) sheet();
            if (la !== undefined) {
                if (swiped) { swiped = false; return; } const c = Number(la); hint = 0;
                if (id === 'lacuoi') { if (chosen[0] === c && myTurn()) { playCards(); return; } chosen = chosen[0] === c ? [] : [c]; play('nac'); } else pick(c);
                drawHand(); drawButtons(); return;
            }
            if (mau !== undefined && asking) { const move = { ...asking, x: Number(mau) }; asking = null; root.querySelector('.bai-chon').remove(); if (myTurn()) push(move); return; }
            if (noi !== undefined) {
                const i = Number(noi); sheet(); bubble(me(), phrases[i]); logged(seats()[me()]?.n || 'Bạn', phrases[i], true);
                if (table.say) table.say(i); else { const others = seats().map((_, g) => g).filter(g => g !== me()), g = others[Math.floor(Math.random() * others.length)]; setTimeout(() => { if (closed) return; const line = phrases[(i + 3) % phrases.length]; bubble(g, line); logged(nameAt(g), line); }, 700); }
                return;
            }
            if (ban !== undefined) { store.ban = ban; save(); root.dataset.ban = ban; play('lat'); label(); return; }
            if (nem !== undefined) { if (me() >= 0) offer(Number(nem)); return; }
            if (mon !== undefined) { const to = Number($('#b-nem').dataset.g); $('#b-nem').hidden = true; if (Date.now() - thrownAt < 1800) { App.showToast('Từ từ, tay chưa kịp nguội.'); return; } thrownAt = Date.now(); hurl(me(), to, Number(mon)); table.say?.(10 + Number(mon) * 6 + to); return; }
            if (b === 'thoat') leaveAsk();
            if (b === 'huy') { chosen = []; drawHand(); drawButtons(); return; }
            if (b === 'xep') { store.xep = store.xep === 'bo' ? 'so' : 'bo'; save(); play('xoe'); drawPeople(); drawHand(); }
            if (b === 'truoc') { early = !early; play('nac', { pitch: early ? 1 : .8 }); drawButtons(); }
            if (b === 'tieng') { sound.click(); label(); if (sound.checked && music?.checked) App.gameMusic?.('hoi'); }
            if (b === 'long') { store.long = !(store.long !== false && sound.checked); save(); if (store.long && !sound.checked) sound.click(); label(); if (store.long && me() >= 0) voice(me(), 'chao'); else if (typeof BaiGiong !== 'undefined') BaiGiong.stop(); }
            if (b === 'nhac' && music) { if (!sound.checked) sound.click(); music.click(); label(); if (music.checked) App.gameMusic?.('hoi'); }
            if (sheets.includes(b)) { sheet(b); if (b === 'noi') { unread = 0; $('#b-moi').hidden = true; $('#b-tin').scrollTop = 1e6; } if (b === 'thoai') talkSheet(); }
            if (b === 'lai') { table.resume(); draw(); }
            if (b === 'danh') playCards();
            if (b === 'bo' && myTurn()) push({ k: 'bo' });
            if (b === 'rut' && canDraw()) push(L.draw(table.S));
            if (b === 'bat' && table.S.vul >= 0) push({ k: 'bat', d: table.S.vul });
            if (b === 'ho') { if (table.S.vul === me()) push({ k: 'ho' }); else { armed = !armed; drawButtons(); } }
            if (b === 'goi' && myTurn()) { const list = T.ranked(table.S, me(), table.hands[me()]); if (!list.length) complain('Không có bài chặn được. Bỏ lượt thôi.'); else { play('bairut'); chosen = [...list[hint++ % Math.min(list.length, 5)].ids]; drawHand(); drawButtons(); } }
        });
        $('#b-go').addEventListener('submit', async event => { event.preventDefault(); const field = $('#b-chu'), text = field.value; if (!text.trim()) return; field.value = ''; if (await speakUp(text) === false) field.value = text; });
        root.addEventListener('keydown', event => {
            if (event.key === 'Escape' && sheets.some(k => !$('#b-' + k).hidden)) { event.preventDefault(); sheet(); return; }
            if (event.target.matches?.('input')) return;
            if (event.key === 'Escape') { event.preventDefault(); if (asking) { asking = null; root.querySelector('.bai-chon')?.remove(); } else leaveAsk(); return; }
            if (event.key === 'Tab') { const all = [...root.querySelectorAll('button:enabled')].filter(el => el.offsetParent !== null), first = all[0], last = all.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } return; }
            if (['ArrowLeft', 'ArrowRight'].includes(event.key) && document.activeElement?.dataset?.la) { const el = event.key === 'ArrowLeft' ? document.activeElement.previousElementSibling : document.activeElement.nextElementSibling; el?.focus({ preventScroll: true }); }
        });

        // ---------- Kết quả ----------
        // Một dòng dưới tên: điểm ván này từ đâu ra.
        function why(s, g) {
            const t = tray.find(x => x.g === g), first = s.rank[0];
            if (id === 'tienlen') {
                if (s.win && !s.win.startsWith('Hết')) return g === first ? '' : s.dem ? `Còn ${s.counts[g]} lá × 1 = −${s.counts[g]}` : 'Tới trắng: −5';
                return s.dem && g !== first && s.counts[g] ? `Còn ${s.counts[g]} lá × 1 = −${s.counts[g]}` : '';
            }
            const lost = s.points[g] - s.points[first]; if (g === first || !t?.c.length || lost <= 0) return '';
            const label = c => { const f = L.face(c); return f.c < 0 ? (f.v === 'bon' ? 'cộng 4' : 'đổi màu') : ({ ngu: 'Ngủ nướng', quay: 'Quay xe', hai: '+2' }[f.v] || `số ${f.v}`); };
            return `Còn ${t.c.length} lá${t.c.length < 5 ? ` (${t.c.map(label).join(', ')})` : ''} → −${lost}`;
        }
        function result() {
            if (counted === table.S) return; const s = counted = table.S, list = seats(), won = s.rank[0] === me(), mine = me() >= 0 ? s.score[me()] : 0;
            let gain = '';
            if (!paid && me() >= 0) {
                const before = rankOf(store.wins[id] || 0).i, so = store.so; so['van-' + id] = (so['van-' + id] || 0) + 1; so['chuoi-' + id] = won ? (so['chuoi-' + id] || 0) + 1 : 0; so['dai-' + id] = Math.max(so['dai-' + id] || 0, so['chuoi-' + id]);
                if (won) store.wins[id] = (store.wins[id] || 0) + 1; kit.earn(won ? 15 : 3); const now = rankOf(store.wins[id] || 0);
                if (now.i > before) gain = `Lên hạng <b>${now.name}</b>`; else if (so['chuoi-' + id] > 1) gain = `Thắng liền <b>${so['chuoi-' + id]} ván</b>`; else if (now.next && won) gain = `Còn <b>${now.next[0] - store.wins[id]} ván thắng</b> nữa lên ${now.next[1]}`;
                if (table.ngay && !store.ngay[table.ngay]) { store.ngay = { [table.ngay]: { d: mine, p: s.rank.indexOf(me()) } }; }
                save();
            }
            const today = table.ngay ? BaiBan.dayPar(table.ngay) : null;
            // Ngồi vào sau khi ván xong (hay đứng ngoài bàn đầy) thì chỉ xem: nói rõ vì sao ván xong và khi nào tới mình.
            const trang = id === 'tienlen' && !!s.win, sau = !table.local && table.lineup().people.includes(table.seat) ? ' Bạn được chia bài từ ván sau.' : '';
            // Đếm lá: còn bằng nhau thì là đồng hạng, không xếp trước sau theo chỗ ngồi.
            const demLa = id === 'tienlen' && s.dem && !(s.win && !s.win.startsWith('Hết')) && me() >= 0 && !won && !s.dead.includes(me()), thua = demLa ? s.rank.slice(1).filter(g => !s.dead.includes(g)) : [];
            const muc = demLa ? 1 + thua.filter(g => s.counts[g] < s.counts[me()]).length : s.rank.indexOf(me()), hoa = thua.filter(g => s.counts[g] === s.counts[me()]).length > 1;
            const hang = muc >= s.n - 1 ? 'bét' : ['', 'nhì', 'ba'][muc];
            const place = demLa && !hoa ? muc : s.rank.indexOf(me()), bet = id === 'lacuoi' ? me() >= 0 && !won && s.score[me()] === Math.min(...s.score) : demLa ? s.counts[me()] === Math.max(...thua.map(g => s.counts[g])) && muc >= s.n - 1 : place === s.rank.length - 1, line = trang && !won ? `${nameAt(s.rank[0])} được chia ${s.win.toLowerCase()} nên tới trắng, ván xong ngay, chưa ai kịp đánh.${me() < 0 ? sau : ' Trời kêu ai nấy dạ.'}` : me() < 0 ? `${nameAt(s.rank[0])} thắng ván này.${sau}` : won ? ['Hội đồng gia đình công nhận tay bài.', 'Đánh vậy mai mốt ai dám rủ nữa.', 'Bà nội gật đầu, chú Ba cúi đầu.'][table.round % 3] : bet ? ['Bét thì rửa chén, luật bất thành văn.', 'Thua keo này bày keo khác, chén dĩa để đó.', 'Bài xấu chứ người không xấu.'][table.round % 3] : 'Không nhất cũng không bét, vừa đủ để khiêm tốn.';
            const box = document.createElement('div'); box.className = 'bai-ket';
            box.innerHTML = `<div class="khung" tabindex="-1"><h2>${me() < 0 ? `${esc(nameAt(s.rank[0]))} ${trang ? 'tới trắng' : 'thắng'}` : won ? 'Bạn thắng!' : id === 'tienlen' && !s.win ? (hoa ? `Đồng hạng ${hang}` : ['', 'Bạn về nhì', s.n === 3 ? 'Bạn về bét' : 'Bạn về ba', 'Bạn về bét'][place]) : `${esc(nameAt(s.rank[0]))} ${id === 'tienlen' ? 'tới trắng' : 'thắng'}`}</h2><p>${esc(line)}</p>${gain ? `<p class="bai-hang">${gain}</p>` : ''}${today ? `<p class="bai-hang">Ván bài hôm nay: bạn <b>${signed(mine)}</b>, Bà Nội cầm bài này được <b>${signed(today.score)}</b>. ${mine > today.score ? 'Bà Nội nhìn bạn bằng con mắt khác.' : mine === today.score ? (mine > 0 ? 'Ngang tay cao thủ.' : 'Bộ bài này Bà còn chịu, không trách bạn được.') : 'Bà Nội cười mỉm.'}</p>` : ''}
                <ol>${s.rank.map(g => { const t = tray.find(x => x.g === g) || (g === s.rank[0] && table.trang ? { c: [...table.trang].sort((a, b) => a - b) } : null); return `<li class="${g === me() ? 'toi' : ''}"><div class="mat">${faceOf(list[g], g === s.rank[0] ? 'ung' : 'gat')}</div><b>${esc(list[g].n)}${g === me() && list[g].n !== 'Bạn' ? ' (bạn)' : ''}</b><span class="so ${s.score[g] < 0 ? 'am' : ''}">${signed(s.score[g])}</span><i>tổng ${signed(list[g].total)}</i>${why(s, g) ? `<small class="ly">${why(s, g)}</small>` : ''}${t ? `<div class="du" role="button" tabindex="0" aria-pressed="false" aria-label="Phóng to bài còn lại">${t.c.map(c => card(id, c, id === 'tienlen' && s.win && g === s.rank[0] && T.rank(c) === 12 ? 'heo' : '')).join('')}</div>` : ''}</li>`; }).join('')}</ol>
                ${s.win && s.win.startsWith('Hết') ? `<p class="ghi">${esc(s.win)}.</p>` : ''}${notes.length ? `<ul class="ghi">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
                <div class="bai-ketnut">${today ? '<button class="btn btn-gold btn-lg btn-block" id="b-khoe">Thách cả nhà ván này</button>' : ''}${table.local || table.isDriver() ? `<button class="btn ${today ? '' : 'btn-gold btn-lg'} btn-block" id="b-nua">Ván nữa</button>` : `<button class="btn btn-gold btn-lg btn-block" id="b-toi">Sẵn sàng ván mới</button>`}<button class="btn btn-block" id="b-ve">${table.local ? 'Nghỉ, về sạp' : 'Về bàn chờ'}</button></div></div>`;
            setTimeout(() => { if (closed || table.S !== s) return; root.append(box); box.querySelector('.khung').focus({ preventScroll: true }); const last = bet; if (won) { if (!s.win) play('win'); fx('burst', box.querySelector('h2'), 'hoa', { n: 26 }); buzz([50, 60, 120]); } else if (last) play('thua'); else play('dung'); box.querySelectorAll('ol li').forEach((li, i) => { if (!kit.calm()) li.animate([{ opacity: 0, translate: '-18px 0' }, { opacity: 1, translate: '0 0' }], { duration: 260, delay: 160 + i * 110, easing: 'ease-out', fill: 'backwards' }); const d = li.querySelector('.so'); if (typeof Vfx !== 'undefined') setTimeout(() => Vfx.count(d, 0, s.score[s.rank[i]], { ms: 500, show: n => signed(Math.round(n)) }), 160 + i * 110); }); }, kit.calm() ? 400 : won || s.win ? 1500 : 700);
            const boast = box.querySelector('#b-khoe'); if (boast) boast.onclick = event => send(`Ván bài hôm nay mình được ${signed(mine)} điểm, Bà Nội máy được ${signed(today.score)}. Cùng bộ bài đó, dám ngồi thử không?`, location.origin + location.pathname + '?hoi=tienlen&van=homnay', event.currentTarget);
            box.querySelector('#b-ve').onclick = () => close(false, true); const again = box.querySelector('#b-nua');
            box.querySelectorAll('.du').forEach(du => { du.onclick = () => du.setAttribute('aria-pressed', String(du.classList.toggle('to'))); du.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); du.click(); } }; });
            // Ảnh nhân vật chưa về thì hiện chữ cái đầu, đừng để cái vòng đỏ trống.
            box.querySelectorAll('.mat img').forEach((img, i) => { const swap = () => { const chu = document.createElement('span'); chu.className = 'chu-cai'; chu.textContent = [...list[s.rank[i]].n][0].toUpperCase(); img.replaceWith(chu); }; if (img.complete && !img.naturalWidth) swap(); else img.addEventListener('error', () => setTimeout(() => { if (img.isConnected && !img.naturalWidth) swap(); }, 4000), { once: true }); });
            const ready = box.querySelector('#b-toi'); if (ready) ready.onclick = () => { ready.disabled = true; ready.textContent = `Đã sẵn sàng, chờ ${seatName(table.data.lai) || 'chủ bàn'} chia`; table.say(99); };
            showReady();
            setTimeout(() => { if (box.isConnected && box.scrollHeight > box.clientHeight + 12) { box.classList.add('con-nua'); box.onscroll = () => box.classList.toggle('con-nua', box.scrollTop + box.clientHeight < box.scrollHeight - 12); } }, kit.calm() ? 500 : 2600);
            if (again) again.onclick = async () => { again.disabled = true; try { await table.start(); } catch (error) { again.disabled = false; App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa chia được bài. Thử lại sau vài giây nhé.', 'error'); } };
            tell(won ? 'Bạn thắng' : `${nameAt(s.rank[0])} thắng`);
        }

        // ---------- Đồng hồ, cỡ màn hình, đóng ván ----------
        App.gameMusic?.('hoi');
        const clock = setInterval(() => {
            const left = table.remaining(), s = table.S; if (!s) return; const part = left === null ? null : Math.max(0, Math.min(1, left / BaiBan.TURN));
            root.querySelectorAll('.bai-khach .luot .mat').forEach(el => el.style.setProperty('--gio', part ?? 1)); const own = $('#b-gio');
            if (own) { own.hidden = part === null || s.turn !== me(); own.style.setProperty('--gio', part ?? 1); own.classList.toggle('gap', part !== null && part < .28); if (part !== null && s.turn === me() && !table.auto && left < 5000 && left > 0 && Math.floor(left / 1000) !== own.last) { own.last = Math.floor(left / 1000); play('nac', { vol: .5 }); } }
            if (table.connected === false && !table.local) $('#b-bao').textContent = 'Mất mạng, đang nối lại. Máy giữ chỗ cho bạn.';
        }, 250);
        const watch = new ResizeObserver(() => drawHand()); watch.observe($('#b-tay'));
        // Điện thoại cầm dọc: được mời xoay ngang cho bài rộng ra, chọn rồi thì ván sau tự theo (xoay.js)
        Xoay.gan(root, { luu: true, doi: () => { if (!closed) drawHand(); } }); Xoay.moi($('.bai-hang-toi'));
        // Đang dở ván mà bấm ✕ hay vuốt lùi thì hỏi lại, lỡ tay là mất cả ván.
        const busy = () => me() >= 0 && !!table.S && table.S.phase !== 'het';
        let asking2 = false;
        async function leaveAsk() {
            if (!busy()) return close(); if (asking2) return; asking2 = true;
            const ok = await App.ask(table.local ? 'Ván đang đánh dở sẽ bỏ luôn. Thoát hả?' : 'Đang dở ván, thoát ra thì máy đánh hộ bạn. Thoát hả?', 'Thoát'); asking2 = false; if (ok && !closed) close();
        }
        // Nút lùi của điện thoại: đóng bảng đang mở trước, rồi mới tính chuyện rời bàn.
        const motBuocLui = () => {
            if (sheets.some(k => !$('#b-' + k).hidden)) return sheet();
            if (asking) { asking = null; root.querySelector('.bai-chon')?.remove(); return; }
            leaveAsk();
        };
        // Bàn phím điện thoại che mất ô gõ thì đẩy bảng tin nhắn lên.
        const lift = () => root.style.setProperty('--phim', Math.max(0, innerHeight - (visualViewport?.height ?? innerHeight) - (visualViewport?.offsetTop ?? 0)) + 'px');
        visualViewport?.addEventListener('resize', lift); visualViewport?.addEventListener('scroll', lift);
        const talkSheet = () => { if (typeof BaiThoai !== 'undefined' && !table.local) BaiThoai.open($('#b-thoai'), table); };
        if (!table.local && typeof BaiThoai !== 'undefined') BaiThoai.attach(table, { root, nameAt, matOf, seatOf: g => Number(table.data?.van?.cho?.[g]) });
        window.Lui?.lop(root, motBuocLui);
        function close(silent) {
            if (closed) return; closed = true; clearInterval(clock); watch.disconnect(); unpeek(); Xoay.go(root); if (!table.local && typeof BaiThoai !== 'undefined') BaiThoai.stop(); if (typeof BaiGiong !== 'undefined') BaiGiong.stop(); // Rời màn bàn thì tắt micro, không để thu âm mà không thấy nút tắt
            visualViewport?.removeEventListener('resize', lift); visualViewport?.removeEventListener('scroll', lift); removeEventListener('pointermove', slide); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); App.gameMusic?.(null); root.remove();
            table.onMove = table.onStart = null; if (table.local) table.leave(); else { table.onChange = null; if (table.S && table.S.phase !== 'het' && table.me >= 0) table.setAuto(true); }
            if (view === api) { view = null; document.body.classList.remove('gop-dang-choi'); if (silent) return; onClose?.(); }
        }
        table.onStart = begin; table.onMove = item => { queue.push(item); pump(); };
        table.onChange = () => { if (closed || running || queue.length) { if (!closed && !running) pump(); return; } draw(); if (table.S?.phase === 'het' && table.stage !== 'xao') { result(); const slot = root.querySelector('#b-toi'); /* khách vừa được làm chủ bàn thì vẽ lại để có nút Ván nữa */ if (slot && table.isDriver?.()) { root.querySelector('.bai-ket').remove(); counted = null; paid = true; result(); } } };
        const api = { close, table, get chosen() { return chosen; }, draw }; view = api; begin(); $('[data-b=thoat]').focus({ preventScroll: true });
        return api;
    }

    // ==================== SẠP, PHÒNG CHỜ ====================
    const query = new URLSearchParams(location.search); // link vào bàn (?ban=) do thẻ mời lo, xem moi.js
    let table = null;
    const active = () => document.getElementById('screen-hoi').classList.contains('active') && titles[document.getElementById('screen-hoi').dataset.view];
    const faceNames = ['Cu Tí', 'Bé Na', 'Anh Hai', 'Chị Tư'];
    const facePick = () => `<p class="bai-nhan">Bạn ngồi chiếu với dáng nào?</p><div class="bai-dang" role="group" aria-label="Nhân vật của bạn">${BaiBan.faces.map((f, i) => `<button type="button" data-dang="${i}" aria-pressed="${i === store.mat}"><img src="art/3d/n-${f}-hoi.webp?v=tro1" alt="" width="60" height="66" loading="lazy"><span>${faceNames[i]}</span></button>`).join('')}</div>`;
    const scorePick = dem => `<p class="bai-nhan">Tính điểm kiểu nào?</p>${segment('dem', 'Tính điểm', [[1, 'Đếm lá'], [0, 'Nhất nhì ba bét']], dem ? 1 : 0)}<p class="hoi-note">${dem ? 'Ai hết bài trước là xong ván, ăn đúng số lá còn trên tay cả bàn. Chặt heo vẫn tính riêng.' : 'Đánh tới khi còn một người. Bốn người: +3, +1, −1, −3.'}</p>`;
    const fan = game => `<img class="bai-quat" src="art/3d/bai-quat-${game === 'tienlen' ? 'tl' : 'lc'}.webp?v=la1" alt="" width="480" height="326" loading="lazy" draggable="false">`;
    function ledger(game) { // Sổ tay: danh hiệu và vài con số đáng khoe
        const wins = store.wins[game] || 0, so = store.so, rank = rankOf(wins); if (!so['van-' + game] && !wins) return '';
        const cells = [[wins, 'ván thắng'], [so['dai-' + game] || 0, 'thắng liền dài nhất'], ...(game === 'tienlen' ? [[so.heo || 0, 'heo đã chặt'], [so.matheo || 0, 'heo bị chặt']] : [])];
        return `<div class="bai-so"><p><b>${rank.name}</b>${rank.next ? `<span>còn ${rank.next[0] - wins} ván thắng nữa lên ${rank.next[1]}</span>` : ''}</p>${rank.next ? `<i style="--p:${(wins - ranks[rank.i][0]) / (rank.next[0] - ranks[rank.i][0])}"></i>` : ''}<dl>${cells.map(([n, t]) => `<div><dt>${n}</dt><dd>${t}</dd></div>`).join('')}</dl></div>`;
    }
    async function send(text, url, button) {
        const before = button.textContent;
        try { if (navigator.share) { await navigator.share({ title: 'Chiếu bài ngày Tết', text, url }); return; } await navigator.clipboard.writeText(text + '\n' + url); button.textContent = 'Đã sao chép, dán gửi thôi'; setTimeout(() => { if (button.isConnected) button.textContent = before; }, 2600); }
        catch (error) { if (error.name !== 'AbortError') App.showToast('Máy không cho chia sẻ. Bạn chép link này: ' + url); }
    }
    async function qr(box, text) {
        if (typeof QRCode === 'undefined') await (App._qrPromise ||= new Promise(resolve => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.crossOrigin = 'anonymous'; s.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU'; s.onload = s.onerror = resolve; document.head.append(s); }));
        if (typeof QRCode !== 'undefined' && box.isConnected) new QRCode(box, { text, width: 168, height: 168, colorDark: '#3a0d0a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); else box.hidden = true;
    }
    const segment = (key, label, options, chosen) => `<div class="hoi-seg" role="group" aria-label="${label}">${options.map(([v, t]) => `<button type="button" data-${key}="${v}" aria-pressed="${v === chosen}">${t}</button>`).join('')}</div>`;
    function lobby(game, stage) {
        if (table) { waiting(stage); return; }
        const crowd = () => game === 'lacuoi' ? Math.min(store.dong, 5) : Math.min(store.rivals, 3);
        const day = BaiBan.dayKey(), done = store.ngay[day], other = game === 'tienlen' ? 'lacuoi' : 'tienlen', top = B.games[game].max - 1;
        stage.innerHTML = `<div class="bai-sanh"><section class="bai-chinh">${fan(game)}<div><h2>${game === 'tienlen' ? 'Trải chiếu, chia bài' : 'Còn một lá, nhớ hô!'}</h2><p>${game === 'tienlen' ? 'Tiến lên miền Nam đúng kiểu nhà mình: chặt heo, đôi thông, tới trắng, thối bài. Chơi ngay với họ hàng máy, hoặc mở bàn cho cả nhà.' : 'Ra lá cùng màu hoặc cùng số. Khách tới thì cộng hai, họ hàng kéo tới thì cộng bốn. Hai tới sáu người, ồn hơn cả đêm giao thừa.'}</p><button class="btn btn-gold btn-lg" id="b-may">Chơi với máy</button><button class="btn btn-lg" id="b-ru">Rủ người nhà cùng chơi</button>${ledger(game)}</div></section>
            ${game === 'tienlen' ? `<section class="khung bai-ngay"><div><h2>Ván bài hôm nay</h2><p>${done ? `Bạn được <b>${signed(done.d)} điểm</b>, Bà Nội cầm bài này được ${signed(BaiBan.dayPar(day).score)}. Mai có bộ mới, giờ đánh lại chỉ để tập.` : 'Cả xóm cùng một bộ bài, đấu ba họ hàng đánh hết sức. Điểm lần đầu mới tính, coi ai cao tay hơn.'}</p></div><button class="btn ${done ? '' : 'btn-gold'}" id="b-ngay">${done ? 'Đánh lại' : 'Nhận bài'}</button></section>` : ''}
            <section class="khung bai-truc"><h2>Chơi với người thật</h2><p>${game === 'tienlen' ? 'Tối đa bốn người' : 'Tối đa sáu người'}, mỗi người một điện thoại. Thiếu người thì họ hàng máy ngồi vào.</p><label class="hoi-field">Tên bạn<input class="input-field" id="b-tenban" maxlength="20" autocomplete="nickname" value="${esc(store.name || (typeof Gop !== 'undefined' && Gop.store.name) || '')}" placeholder="Ví dụ: Tí nhà bà Tư"></label><button class="btn btn-gold btn-block" id="b-mo">Mở bàn mới</button><form class="gop-vao" id="b-vao"><input class="input-field" id="b-ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn"><button class="btn">Vào bàn</button></form><p class="hoi-note">Bài được cả bàn cùng xáo, không điện thoại nào thấy bài người khác, kể cả chủ bàn. Người cùng bàn thấy tên và điểm của bạn. Điểm chỉ để vui, không đổi thành tiền.</p></section>
            <section class="khung bai-tuy"><h2>Bàn với máy</h2><p>Bao nhiêu họ hàng ngồi cùng?</p>${segment('doi', 'Số người máy', Array.from({ length: top }, (_, i) => [i + 1, top > 3 ? String(i + 1) : `${i + 1} người`]), crowd())}${game === 'tienlen' ? scorePick(store.dem) : ''}${game === 'lacuoi' ? `<label class="hoi-check"><input type="checkbox" id="b-chong" ${store.chong ? 'checked' : ''}> Cho cộng dồn lá cộng 2, cộng 4</label>` : ''}${facePick()}<p class="bai-nhan">Mặt bàn</p><div class="bai-mat" role="group" aria-label="Mặt bàn">${Object.entries(tables).map(([k, n]) => `<button type="button" data-ban="${k}" aria-pressed="${k === (tables[store.ban] ? store.ban : 'coi')}"><i></i>${n}</button>`).join('')}</div><p>Bà Nội đánh cao tay nhất, Cô Út hay ra lá theo cảm xúc.</p><button class="btn btn-block" data-hoi="${other}">Qua chơi ${titles[other]}</button></section></div>`;
        const $ = s => stage.querySelector(s);
        stage.querySelectorAll('.bai-mat [data-ban]').forEach(b => { b.onclick = () => { store.ban = b.dataset.ban; save(); stage.querySelectorAll('.bai-mat [data-ban]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
        const sit = ngay => { const t = BaiBan.solo(game, { name: cleanName($('#b-tenban').value) || 'Bạn', mat: store.mat, chong: game === 'tienlen' ? store.dem : store.chong, rivals: ngay ? 3 : crowd(), ngay }); t.connected = true; t.stage = 'choi'; t.start(); open(t, () => Hoi.open(game)); };
        // Mở bàn cho cả nhà nằm dưới phần chơi với máy: có nút đưa thẳng xuống đó, khỏi phải tự cuộn tìm.
        $('#b-ru').onclick = () => { $('.bai-truc').scrollIntoView({ block: 'center', behavior: kit.calm() ? 'auto' : 'smooth' }); if (!$('#b-tenban').value) $('#b-tenban').focus({ preventScroll: true }); };
        $('#b-may').onclick = () => sit(null); if ($('#b-ngay')) { $('#b-ngay').onclick = () => sit(day); if (query.get('van') === 'homnay') { $('.bai-ngay').classList.add('gop-moi'); setTimeout(() => $('.bai-ngay')?.scrollIntoView({ block: 'center' }), 60); } }
        stage.querySelectorAll('[data-doi]').forEach(b => { b.onclick = () => { store[game === 'lacuoi' ? 'dong' : 'rivals'] = Number(b.dataset.doi); save(); stage.querySelectorAll('[data-doi]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
        stage.querySelectorAll('[data-dang]').forEach(b => { b.onclick = () => { store.mat = Number(b.dataset.dang); save(); stage.querySelectorAll('[data-dang]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
        stage.querySelectorAll('[data-dem]').forEach(b => { b.onclick = () => { store.dem = b.dataset.dem === '1'; save(); const y = scrollY; lobby(game, stage); scrollTo(0, y); }; });
        if ($('#b-chong')) $('#b-chong').onchange = event => { store.chong = event.target.checked; save(); };
        const enter = async (button, action) => {
            const name = cleanName($('#b-tenban').value); if (!name) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('#b-tenban').focus(); return; }
            if (stage.dataset.dangVao) { App.showToast('Đang vào bàn rồi, đợi một chút nha.'); return; }
            stage.dataset.dangVao = '1'; store.name = name; save(); const before = button.textContent; button.disabled = true; button.textContent = 'Đang trải chiếu…';
            try { const got = await action(name); if (!stage.isConnected || !active() || !button.isConnected) { got.leave(); return; } settle(got); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); button.disabled = false; button.textContent = before; }
            finally { delete stage.dataset.dangVao; }
        };
        $('#b-mo').onclick = event => enter(event.currentTarget, name => BaiBan.create(name, { g: game, m: true, c: game === 'tienlen' ? store.dem : store.chong }, store.mat));
        $('#b-vao').onsubmit = event => { event.preventDefault(); const code = BaiBan.clean($('#b-ma').value); if (!BaiBan.valid(code)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; } enter(event.target.querySelector('button'), name => BaiBan.join(code, name, store.mat)); };
        kit.onLeave(leaveTable);
    }
    // Địa chỉ trang luôn là link của bàn đang ngồi (Moi.ngoi), nên lỡ tải lại thì thẻ mời tự đưa về đúng ghế cũ.
    function leaveTable() { if (table && !view) { const old = table; table = null; Moi.roi(old.code); old.leave(); } }
    function adopt(got, game) {
        table = got; Moi.ngoi(got.data?.luat?.g || game, got.code);
        got.onLost = why => { if (table !== got) return; table = null; Moi.roi(got.code); view?.close(true); got.leave(); App.showToast(why || 'Bàn đã dọn hoặc ghế có người khác ngồi. Mở bàn khác nhé.', 'error'); if (active()) Hoi.open(got.id); };
    }
    function settle(got) { adopt(got, document.getElementById('screen-hoi').dataset.view); waiting(document.getElementById('hoi-stage')); }
    for (const game of ['tienlen', 'lacuoi']) Moi.them(game, { ten: () => store.name, async vao(ma, ten, con) { // khách tới từ thẻ mời
        const got = await BaiBan.join(ma, ten, store.mat); if (!con()) { got.leave(); return; }
        store.name = ten; save(); adopt(got, game); Hoi.open(game);
    } });
    const enterGame = () => { const t = table; open(t, () => { if (table === t) waiting(document.getElementById('hoi-stage')); }); };
    function waiting(stage) {
        const t = table, seen = t.round, diaChi = () => location.origin + location.pathname + '?' + new URLSearchParams({ hoi: t.data?.luat?.g || t.id, ban: t.code });
        let daVe = '';
        stage.innerHTML = `<div class="khung gop-cho bai-cho"><div class="gop-ma"><p>Mã bàn</p><b>${t.code}</b><div class="gop-qr" id="b-qr"></div><button class="btn btn-block" id="b-gui">Gửi link vào nhóm nhà</button><button type="button" class="text-button gop-them" aria-expanded="false"></button></div><div><h2 id="b-tro"></h2><div id="b-luat"></div><ol class="gop-ghe" id="b-ghe"></ol><p id="b-tinh" role="status"></p><button class="btn btn-gold btn-lg btn-block" id="b-chia">Chia bài</button><button class="text-button" id="b-roi">Rời bàn</button></div></div>`;
        const $ = s => stage.querySelector(s); let before = '';
        const paint = () => {
            const data = t.data; if (table !== t || !data?.luat || !data.ghe || !$('#b-ghe')) return; const host = t.isDriver(), g = data.luat.g, running = data.van?.cho && !data.van.het && t.S?.phase !== 'het';
            if ((t.round > seen || t.fresh === undefined) && running && !view) { t.fresh = 1; enterGame(); return; } t.fresh = 1;
            $('#b-tro').textContent = titles[g];
            stage.querySelector('.bai-cho').classList.toggle('khach', !host);
            // Chủ bàn đổi trò (hoặc khách vào bằng link cũ): tiêu đề lớn đổi theo và báo cho khách một tiếng.
            const man = document.getElementById('screen-hoi');
            if (man.dataset.view !== g) { man.dataset.view = g; document.getElementById('hoi-title').textContent = titles[g]; if (!host) App.showToast(`Chủ bàn đổi sang ${titles[g]} rồi nhé.`); }
            if (daVe !== g) { daVe = g; Moi.ngoi(g, t.code); const o = $('#b-qr'); o.replaceChildren(); o.hidden = false; qr(o, diaChi()); }
            const rule = host && !running ? `${segment('tro', 'Trò chơi', Object.entries(titles).map(([k, n]) => [k, k === 'tienlen' ? 'Tiến lên' : n]), g)}<label class="hoi-check"><input type="checkbox" id="b-m" ${data.luat.m ? 'checked' : ''}> Thiếu người thì họ hàng máy ngồi vào${g === 'lacuoi' ? '' : ' cho đủ bốn'}</label>${g === 'lacuoi' && data.luat.m ? segment('s', 'Đủ mấy người', [[6, 'Đủ sáu người'], [4, 'Bốn người thôi']], data.luat.s || 6) : ''}${g === 'lacuoi' ? `<label class="hoi-check"><input type="checkbox" id="b-c" ${data.luat.c ? 'checked' : ''}> Cho cộng dồn lá cộng 2, cộng 4</label>` : scorePick(data.luat.c !== false)}` : g === 'tienlen' ? `<p class="hoi-note">Kiểu tính điểm: ${data.luat.c !== false ? 'đếm lá, ai hết bài trước ăn số lá còn lại của cả bàn' : 'nhất nhì ba bét'}.</p>` : '';
            if (rule !== before) { before = rule; $('#b-luat').innerHTML = rule; $('#b-luat').querySelectorAll('[data-tro]').forEach(b => { b.onclick = () => t.setRule({ g: b.dataset.tro }).catch(() => {}); }); if ($('#b-m')) $('#b-m').onchange = e => t.setRule({ m: e.target.checked }).catch(() => {}); $('#b-luat').querySelectorAll('[data-s]').forEach(b => { b.onclick = () => t.setRule({ s: Number(b.dataset.s) }).catch(() => {}); }); $('#b-luat').querySelectorAll('[data-dem]').forEach(b => { b.onclick = () => t.setRule({ c: b.dataset.dem === '1' }).catch(() => {}); }); if ($('#b-c')) $('#b-c').onchange = e => t.setRule({ c: e.target.checked }).catch(() => {}); }
            const { list, people } = t.lineup(), max = B.games[g].max;
            const seated = Object.entries(data.ghe), names = BaiBan.labels(seated.map(([i, x]) => [i, x.n])), nameOf = i => names[seated.findIndex(([k]) => k === String(i))];
            ChoiBan.dongNguoi(stage.querySelector('.bai-cho'), data.ghe, host, t.seat);
            $('#b-ghe').innerHTML = [0, 1, 2, 3, 4, 5].map(i => { const s = data.ghe[i]; return s ? `<li class="co"><span class="chu-cai">${esc([...s.n][0].toUpperCase())}</span><b>${esc(nameOf(i))}</b><span class="${s.on ? '' : 'mat-mang'}">${s.on === false ? 'Đang nối lại' : i === t.seat ? (String(i) === data.lai ? 'Bạn, chủ bàn' : 'Bạn') : String(i) === data.lai ? 'Chủ bàn' : list.includes(i) ? '' : 'Ngồi xem'}</span></li>` : list.includes(i) ? '<li class="may"><b>Họ hàng máy</b></li>' : i < max ? '<li class="trong"><span>Ghế trống</span></li>' : ''; }).join('');
            $('#b-chia').hidden = !host && !running; $('#b-chia').textContent = running ? 'Vào lại ván đang chơi' : 'Chia bài'; $('#b-chia').disabled = !running && list.length < 2;
            // Khách vào khi ván đã xong thì ở lại phòng chờ: nói ván vừa rồi kết thúc ra sao và khi nào tới mình.
            const xong = !running && !host && t.me < 0 && t.S?.phase === 'het' ? `Ván vừa rồi ${t.seats()[t.S.rank[0]]?.n || 'Máy'} ${t.S.win && !t.S.win.startsWith('Hết') ? `được chia ${t.S.win.toLowerCase()} nên tới trắng` : 'thắng'}. ` : '';
            $('#b-tinh').textContent = running ? 'Ván đang chơi, máy đánh hộ bạn.' : list.length < 2 ? 'Cần ít nhất hai người. Gửi link rủ thêm đi.' : host ? (people.length < 2 ? 'Bạn chơi trước với họ hàng máy cũng được, ai vào sau sẽ ngồi thay máy.' : 'Đủ tụ rồi, chia bài thôi.') : xong && people.includes(t.seat) ? `${xong}Bạn được chia bài từ ván sau, đang chờ ${nameOf(data.lai) || 'chủ bàn'} chia.` : `${xong}Bạn đã vào bàn, đang chờ ${nameOf(data.lai) || 'chủ bàn'} chia bài.`;
        };
        t.onChange = t.onStart = paint; t.onMove = null; paint();
        $('#b-gui').onclick = event => send(`Vào chiếu ${titles[t.data.luat.g]} ${t.code} với ${store.name || 'mình'}. Bét thì rửa chén.`, diaChi(), event.currentTarget);
        $('#b-chia').onclick = async event => { const b = event.currentTarget, running = t.data?.van?.cho && !t.data.van.het && t.S?.phase !== 'het'; if (running) { t.resume(); enterGame(); return; } b.disabled = true; try { await t.start(); } catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa chia được bài. Đợi vài giây rồi thử lại.', 'error'); paint(); } };
        $('#b-roi').onclick = () => { const g = t.data?.luat?.g || t.id; leaveTable(); lobby(g, stage); }; kit.onLeave(leaveTable);
    }
    const banner = () => `<div class="bai-bien"><button data-hoi="tienlen">${fan('tienlen')}<span><strong>Tiến lên miền Nam</strong><em>Chặt heo online cả nhà, hoặc nhận ván bài hôm nay.</em></span></button><button data-hoi="lacuoi">${fan('lacuoi')}<span><strong>Lá Cuối</strong><em>Quay xe, cộng bốn, quên hô là ăn phạt. Tới sáu người.</em></span></button></div>`;
    Hoi.add('tienlen', titles.tienlen, stage => lobby('tienlen', stage), banner);
    Hoi.add('lacuoi', titles.lacuoi, stage => lobby('lacuoi', stage));
    document.addEventListener('DOMContentLoaded', () => { const slot = document.getElementById('bai-nha'); if (slot) slot.innerHTML = banner(); });
    return { open, card, get view() { return view; }, get table() { return table; } };
})();
