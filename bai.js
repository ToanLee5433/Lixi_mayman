// Chiếu bài ngày Tết: Tiến lên miền Nam và Lá Cuối. Luật ở bai-core.js, bàn trực tiếp ở bai-ban.js, tệp này dựng giao diện.
const Bai = (() => {
    const B = BaiCore, T = B.TienLen, L = B.LaCuoi, kit = Hoi.kit, storeKey = 'lixi-bai-v1';
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const cleanName = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
    let store = { name: '', chong: true, rivals: 3, wins: {} };
    try { store = { ...store, ...JSON.parse(localStorage.getItem(storeKey)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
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
    const pictures = { 8: 'n-chu-hoi', 9: 'n-co-hoi', 10: 'n-bac-hoi', 11: 'dau-cool', 12: 'h-lon' }; // J chú, Q cô, K bác, A dê, 2 là heo
    const funny = { ngu: 'dau-buon', hai: 'n-chu-gat', bon: 'n-ba-hoi' };
    const quayXe = svg('<path d="M4 9.500h11a4.500 4.500 0 0 1 0 9H8M8 5 3.500 9.500 8 14" class="net"/>');
    const img = file => `<img src="art/3d/${file}.webp?v=${file.startsWith('dau-') ? 'gam1' : 'tro1'}" alt="" draggable="false">`;
    function front(game, id) {
        if (game === 'tienlen') {
            const r = T.rank(id), s = T.suit(id), mark = `<b>${T.names[r]}</b>${suitSvg[s]}`;
            return `<span class="goc">${mark}</span><span class="hinh ${pictures[r] ? 'co-hinh' : ''}">${pictures[r] ? img(pictures[r]) : suitSvg[s]}</span>`;
        }
        const { c, v } = L.face(id), text = { ngu: 'Zzz', quay: '⟲', hai: '+2', bon: '+4', gio: '' }[v] ?? v;
        const corner = `<span class="goc">${v === 'quay' ? quayXe : v === 'gio' ? flower[0] : `<b>${text}</b>`}${c >= 0 ? flower[c] : ''}</span>`;
        const middle = v.length === 1 ? `<b>${v}</b>` : v === 'quay' ? quayXe : v === 'gio' ? `<i class="bonmua">${flower.join('')}</i>` : img(funny[v]);
        return `${corner}<span class="phong"></span><span class="hinh ${funny[v] ? 'co-hinh' : ''}">${middle}</span>${v.length > 1 ? `<span class="tua">${L.titles[v]}</span>` : ''}`;
    }
    const classOf = (game, id) => game === 'tienlen' ? `la la-tl ${T.suit(id) > 1 ? 'do' : 'den'}` : `la la-lc mau-${L.face(id).c < 0 ? 'x' : L.face(id).c}`;
    const card = (game, id, extra = '') => `<span class="${classOf(game, id)} ${extra}" role="img" aria-label="${B.games[game].nameOf(id)}">${front(game, id)}</span>`;
    const back = '<span class="la la-lung" aria-hidden="true"></span>';

    // ==================== TIẾNG ====================
    const audible = () => { try { return document.getElementById('game-sound').checked && Sound.init(); } catch { return false; } };
    function note(freq, length, type = 'sine', volume = .14, delay = 0) {
        if (!audible()) return; const c = Sound.ctx, at = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
        o.type = type; o.frequency.value = freq; o.connect(g).connect(c.destination); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(volume, at + .01); g.gain.exponentialRampToValueAtTime(.0008, at + length); o.start(at); o.stop(at + length + .02);
    }
    const slap = () => { if (audible()) { Sound.noise(.07, 1500, .5); note(130, .08, 'sine', .22); } };
    const swish = () => { if (audible()) Sound.noise(.12, 3200, .16); };
    const buzz = pattern => { if (!kit.calm()) try { navigator.vibrate?.(pattern); } catch { /* Máy không rung. */ } };

    // ==================== CHIẾU ĐANG CHƠI ====================
    let view = null, guarded = false;
    function open(table, onClose) {
        view?.close(true);
        const root = document.createElement('div'); let id = table.id, G = B.games[id], shown = null, chosen = [], queue = [], running = false, closed = false, hint = 0, tray = [], notes = [], armed = false, asking = null, ghosts = [], said = {}, soonAt = 0, counted = null, paid = false;
        root.className = 'bai-san'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
        root.innerHTML = `<header class="bai-tren"><button class="bai-nho" data-b="thoat" aria-label="Thoát ván">✕</button><p id="b-ten"></p><button class="bai-nho" data-b="noi" aria-label="Nói nhanh" aria-expanded="false">${svg('<path d="M4 4h16v12H11l-5 4.500V16H4z" class="net"/>')}</button><button class="bai-nho" data-b="tieng"></button></header>
            <ol class="bai-khach" id="b-khach"></ol>
            <div class="bai-chieu" id="b-chieu"><div class="bai-giua" id="b-giua"></div><p class="bai-bao" id="b-bao"></p></div>
            <div class="bai-toi"><div class="bai-minh" id="b-minh"></div><div class="bai-tay" id="b-tay" role="group" aria-label="Bài của bạn"></div><div class="bai-nut" id="b-nut"></div></div>
            <div class="bai-noi" id="b-noi" hidden>${phrases.map((p, i) => `<button data-noi="${i}">${p}</button>`).join('')}</div><p class="sr-only" aria-live="polite" id="b-doc"></p>`;
        document.body.append(root); document.body.classList.add('gop-dang-choi');
        const $ = s => root.querySelector(s), sound = document.getElementById('game-sound'), soundButton = $('[data-b=tieng]');
        const label = () => { soundButton.textContent = sound.checked ? '♪' : '✕♪'; soundButton.setAttribute('aria-label', sound.checked ? 'Tắt âm thanh' : 'Bật âm thanh'); }; label();
        const S = () => shown || table.S, me = () => table.me, seats = () => table.seats(), nameAt = g => g === me() ? 'Bạn' : seats()[g]?.n || 'Máy';
        const hand = () => { const list = [...(table.hands[me()] || [])]; return list.sort(id === 'tienlen' ? (a, b) => a - b : (a, b) => order(a) - order(b)); };
        const order = c => { const f = L.face(c); return (f.c < 0 ? 4 : f.c) * 20 + (f.v.length > 1 ? 10 + ['ngu', 'quay', 'hai', 'gio', 'bon'].indexOf(f.v) : Number(f.v)); };
        const live = () => table.stage !== 'xao' && table.S && !queue.length && !running, myTurn = () => live() && !table.auto && me() >= 0 && table.S.phase === 'choi' && table.S.turn === me();
        const tell = text => { $('#b-doc').textContent = text; };

        // ---------- Vẽ ----------
        const faceOf = (seat, mood = 'hoi') => seat.face ? `<img src="art/3d/n-${seat.face}-${mood}.webp?v=tro1" alt="">` : `<span class="chu-cai">${esc([...seat.n][0]?.toUpperCase() || '?')}</span>`;
        function drawPeople() {
            const s = S(), list = seats(); if (!s || !list.length) return;
            const others = Array.from({ length: list.length }, (_, i) => (Math.max(0, me()) + i) % list.length).filter(g => g !== me());
            const box = $('#b-khach'); box.dataset.n = others.length;
            if (box.children.length !== others.length || box.dataset.r !== String(table.round)) { box.dataset.r = table.round; box.innerHTML = others.map(g => `<li data-ghe="${g}"><div class="mat"></div><b></b><span class="con"></span><i class="diem"></i><q hidden></q></li>`).join(''); }
            others.forEach(g => {
                const item = box.querySelector(`[data-ghe="${g}"]`), seat = list[g]; if (!item) return;
                const place = s.done?.indexOf?.(g) ?? -1, out = s.dead.includes(g), mood = s.phase === 'het' ? (s.rank[0] === g ? 'ung' : 'gat') : 'hoi', key = seat.n + seat.face + mood;
                const mat = item.querySelector('.mat'); if (mat.dataset.key !== key) { mat.dataset.key = key; mat.innerHTML = faceOf(seat, mood); }
                item.className = `${s.turn === g && s.phase !== 'het' ? 'luot' : ''} ${seat.off ? 'vang' : ''} ${s.passed?.[g] ? 'bo' : ''} ${out ? 'ngoai' : ''}`;
                item.querySelector('b').textContent = seat.n;
                item.querySelector('.con').innerHTML = out ? 'bị mời ra' : place >= 0 ? ['Về nhất', 'Về nhì', 'Về ba', 'Bét'][place] : s.cong?.includes(g) ? 'Cóng' : s.counts[g] === 0 ? 'Hết bài' : `<i class="xap" style="--n:${Math.min(s.counts[g], 5)}"></i>${s.counts[g]} lá`;
                item.querySelector('.diem').textContent = seat.off ? 'Rớt mạng' : seat.auto ? 'Máy đánh hộ' : `${signed(seat.total)} điểm`;
                if (seat.e !== undefined && said[g] !== seat.e) { if (said[g] !== undefined) bubble(g, phrases[seat.e % 100]); said[g] = seat.e; } else if (!(g in said)) said[g] = seat.e ?? 0;
            });
            const mine = list[me()]; $('#b-minh').innerHTML = mine ? `<b>${esc(mine.n)}</b><span>${signed(mine.total)} điểm</span>${s.done?.includes(me()) ? `<span class="xong">${['Bạn về nhất!', 'Bạn về nhì', 'Bạn về ba'][s.done.indexOf(me())]}</span>` : s.cong?.includes(me()) ? '<span class="xong">Bạn bị cóng rồi</span>' : s.passed?.[me()] ? '<span>Đã bỏ vòng này</span>' : ''}<i id="b-gio" hidden></i>` : '<span>Bạn đang ngồi xem. Ván sau vào chung nhé.</span>';
            $('.bai-toi').classList.toggle('luot', s.turn === me() && s.phase === 'choi' && me() >= 0);
            $('#b-ten').textContent = `${titles[id]}, ván ${table.round}`;
        }
        function bubble(g, text) {
            const spot = g === me() ? $('#b-minh') : root.querySelector(`[data-ghe="${g}"]`); if (!spot) return;
            if (g === me()) return; const q = spot.querySelector('q'); q.textContent = text; q.hidden = false; clearTimeout(q.timer); q.timer = setTimeout(() => { q.hidden = true; }, 2300);
        }
        function drawTable() {
            const s = S(), box = $('#b-giua'); if (!s) return;
            if (table.stage === 'xao') { box.innerHTML = `<div class="bai-xao">${back.repeat(5)}</div>`; $('#b-bao').textContent = 'Cả bàn đang cùng xáo bài…'; return; }
            const pile = ghosts.slice(-3).map((p, i, all) => `<div class="bo ${i < all.length - 1 ? 'cu' : ''}" style="--x:${p.x};--r:${p.r}">${p.c.map(c => card(id, c)).join('')}</div>`).join('');
            if (id === 'lacuoi') box.innerHTML = `<button class="noc" data-b="rut" aria-label="Rút bài, nọc còn ${L.left(s)} lá" ${canDraw() ? '' : 'disabled'}>${back}<span>${L.left(s)} lá</span></button><div class="dong">${pile}</div><div class="mau mau-${s.colour < 0 ? 'x' : s.colour}">${s.colour >= 0 ? flower[s.colour] : ''}<span>${s.colour >= 0 ? 'Màu ' + L.colours[s.colour] : 'Màu nào cũng được'}</span><i class="${s.dir < 0 ? 'nguoc' : ''}">${quayXe}</i></div>`;
            else box.innerHTML = `<div class="dong">${pile}</div>`;
            const last = s.last, text = s.phase === 'cho3' ? 'Ai cầm 3 bích đi trước…' : s.phase === 'lat' ? `${nameAt(s.turn)} lật bài còn lại` : s.phase === 'het' ? '' : s.pend ? `${nameAt(s.turn)} phải đỡ, không thì rút ${s.pend} lá` : id === 'tienlen' ? last ? `${nameAt(last.g)} đánh ${describe(last)}. ${s.turn === me() ? 'Tới bạn.' : `Chờ ${nameAt(s.turn)}.`}` : s.turn === me() ? s.must === 0 ? 'Bạn cầm 3 bích, đánh trước, nhớ kèm lá đó' : 'Bạn mở vòng mới, đánh gì cũng được' : `${nameAt(s.turn)} mở vòng mới` : s.turn === me() ? 'Tới lượt bạn' : `Chờ ${nameAt(s.turn)}`;
            $('#b-bao').textContent = text;
        }
        const describe = k => k.type === 'sanh' ? `sảnh ${k.len} lá` : k.type === 'thong' ? `${k.len} đôi thông` : `${{ le: '', doi: 'đôi ', ba: 'ba lá ', tu: 'tứ quý ' }[k.type]}${k.type === 'le' ? T.nameOf(k.top) : T.names[T.rank(k.top)] === '2' ? 'heo' : T.names[T.rank(k.top)]}`;
        function drawHand() {
            const box = $('#b-tay'), list = me() < 0 || S()?.phase === 'het' ? [] : hand(), width = box.clientWidth, n = list.length; chosen = chosen.filter(c => list.includes(c));
            const small = width < 620, w = small ? Math.min(62, width / 6.2) : Math.min(92, innerHeight * .13), least = small ? 38 : 34, per = Math.max(small && n > 8 ? Math.ceil(n / 2) : 1, Math.min(n, Math.floor((width - w) / least) + 1)), row = small && n > 8 ? Math.min(per, Math.ceil(n / Math.ceil(n / Math.min(per, 8)))) : per;
            const rows = Math.max(1, Math.ceil(n / row)), lift = w * (rows > 2 ? .62 : .95), tall = w * 1.45;
            box.style.setProperty('--w', w + 'px'); box.style.height = tall + lift * (rows - 1) + 20 + 'px';
            const alive = new Map([...box.children].map(el => [Number(el.dataset.la), el])); alive.forEach((el, c) => { if (!list.includes(c)) el.remove(); });
            const turn = myTurn();
            list.forEach((c, i) => {
                let el = alive.get(c); const r = Math.floor(i / row), inRow = Math.min(row, n - r * row), step = inRow > 1 ? Math.min(w + 7, (width - w) / (inRow - 1)) : 0, x = (width - w - step * (inRow - 1)) / 2 + step * (i % row), y = 18 + r * lift;
                if (!el) { el = document.createElement('button'); el.className = classOf(id, c); el.dataset.la = c; el.innerHTML = front(id, c); el.setAttribute('aria-label', G.nameOf(c)); el.style.transform = `translate(${width / 2 - w / 2}px,-90px)`; el.style.opacity = 0; el.style.transitionDelay = Math.min(i * 35, 420) + 'ms'; el.getBoundingClientRect(); setTimeout(() => { el.style.transitionDelay = ''; }, 900); }
                if (box.children[i] !== el) box.insertBefore(el, box.children[i] || null);
                if (alive.has(c) === false) el.getBoundingClientRect();
                const on = chosen.includes(c); el.style.transform = `translate(${x}px,${y - (on ? 16 : 0)}px)`; el.style.opacity = 1; el.setAttribute('aria-pressed', String(on));
                el.classList.toggle('mo', id === 'lacuoi' && turn && !L.fits(table.S, c));
            });
        }
        const canDraw = () => id === 'lacuoi' && myTurn() && !table.S.owe[me()] && L.left(table.S) > 0 && (table.S.pend || !table.S.drew);
        function drawButtons() {
            const box = $('#b-nut'), s = table.S; let html = '';
            if (!s || me() < 0 || s.phase === 'het' || table.stage === 'xao') { if (box.dataset.html !== '') { box.dataset.html = ''; box.innerHTML = ''; } return; }
            if (table.auto) html = `<button class="btn btn-gold btn-lg" data-b="lai">Máy đang đánh hộ. Bấm để tự đánh</button>`;
            else if (id === 'tienlen') {
                const free = s.phase === 'choi' && s.last && s.turn !== me() && T.check(s, me(), chosen).kind;
                html = `<button class="btn" data-b="bo" ${myTurn() && s.last ? '' : 'disabled'}>Bỏ lượt</button><button class="btn" data-b="goi" ${myTurn() ? '' : 'disabled'}>Gợi ý</button><button class="btn btn-gold" data-b="danh" ${(myTurn() || free) && chosen.length ? '' : 'disabled'}>${free ? 'Chặt!' : 'Đánh'}</button>`;
            } else {
                const left = s.counts[me()], call = s.vul === me() || (myTurn() && left === 2), prey = s.vul >= 0 && s.vul !== me() && live();
                html = (prey ? `<button class="btn btn-red" data-b="bat">Bắt ${esc(nameAt(s.vul))} quên hô!</button>` : '') + (call ? `<button class="btn btn-red ${armed ? 'len' : ''}" data-b="ho" aria-pressed="${armed}">${armed ? 'Sẽ hô khi đánh' : 'Hô “Lá cuối!”'}</button>` : '')
                    + (myTurn() && s.drew && !s.pend || (myTurn() && L.left(s) === 0) ? '<button class="btn" data-b="bo">Giữ lại, qua lượt</button>' : `<button class="btn" data-b="rut" ${canDraw() ? '' : 'disabled'}>Rút ${s.pend && s.turn === me() ? s.pend + ' lá' : 'bài'}</button>`)
                    + `<button class="btn btn-gold" data-b="danh" ${myTurn() && chosen.length ? '' : 'disabled'}>Đánh</button>`;
            }
            if (box.dataset.html !== html) { const focus = document.activeElement?.dataset?.b; box.dataset.html = html; box.innerHTML = html; if (focus && root.contains(document.activeElement) === false) box.querySelector(`[data-b="${focus}"]:enabled`)?.focus({ preventScroll: true }); }
        }
        function draw() { if (closed || !table.S) return; if (table.id !== id) { id = table.id; G = B.games[id]; } root.dataset.tro = id; root.setAttribute('aria-label', titles[id]); drawPeople(); drawTable(); drawHand(); drawButtons(); asks(); }
        // Lá Cuối: vừa rút mà vẫn không đánh được thì tự qua lượt, đỡ phải bấm.
        function asks() {
            if (id !== 'lacuoi' || !myTurn()) return; const s = table.S, cards = table.hands[me()] || [];
            if (s.owe[me()] || cards.length !== s.counts[me()] || cards.some(c => L.fits(s, c)) || !(s.drew && !s.pend)) return;
            const key = table.round + ':' + s.next; if (soonAt === key) return; soonAt = key; setTimeout(() => { if (!closed && myTurn() && table.S.drew) table.push(me(), { k: 'bo' }); }, 900);
        }

        // ---------- Diễn lại từng nước đi ----------
        const centre = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
        const spotOf = g => (g === me() ? $('#b-tay') : root.querySelector(`[data-ghe="${g}"] .mat`)) || $('#b-chieu');
        function fly(from, to, html, ms = 320, count = 1) {
            if (kit.calm()) return Promise.resolve(); const [x, y] = centre(from), [u, v] = centre(to);
            return Promise.all(Array.from({ length: count }, (_, i) => { const el = document.createElement('div'); el.className = 'bai-bay'; el.innerHTML = html; root.append(el); return el.animate([{ transform: `translate(${x}px,${y}px) scale(.7) rotate(-20deg)` }, { transform: `translate(${u}px,${v}px) scale(.85) rotate(6deg)`, opacity: .9 }], { duration: ms, delay: i * 80, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'both' }).finished.catch(() => {}).then(() => el.remove()); }));
        }
        function shout(text, sub = '') { const el = document.createElement('div'); el.className = 'bai-ho'; el.innerHTML = `<b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`; $('#b-chieu').append(el); setTimeout(() => el.remove(), kit.calm() ? 1200 : 1700); tell(`${text}. ${sub}`); }
        async function show({ m, events, S: s }) {
            const hurry = queue.length > 3, played = events.find(e => e.t === 'danh' || e.t === 'mo');
            if (played) {
                const list = [...m.c].sort((a, b) => a - b); shown = s; drawPeople();
                ghosts = [...ghosts.slice(-2), { c: list, x: (Math.random() - .5).toFixed(2), r: (Math.random() - .5).toFixed(2) }]; drawTable();
                const newest = root.querySelector('.dong .bo:last-child'), from = m.g === 'm' ? $('.noc') || $('#b-chieu') : spotOf(m.g);
                if (newest && !kit.calm() && !hurry) { const [x, y] = centre(from), [u, v] = centre(newest); newest.animate([{ transform: `translate(${x - u}px,${y - v}px) rotate(-14deg) scale(.6)` }, {}], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1.1)' }); }
                drawHand(); slap(); if (m.g !== me()) tell(`${nameAt(m.g)} đánh ${list.map(G.nameOf).join(', ')}`);
            }
            for (const e of events) {
                const who = nameAt(e.g);
                if (e.t === 'co') bubble(e.g, '3 bích đây, tôi đi trước');
                if (e.t === 'bo') { bubble(e.g, id === 'tienlen' ? 'Bỏ' : 'Qua lượt'); note(220, .1, 'triangle', .07); }
                if (e.t === 'chat') { shout(e.heo ? 'Chặt heo!' : 'Chặt chồng!', `${who} chặt ${nameAt(e.v).replace('Bạn', 'bạn')}, đang treo ${e.pot} điểm`); $('#b-chieu').classList.add('rung'); setTimeout(() => $('#b-chieu')?.classList.remove('rung'), 520); [196, 147, 98].forEach((f, i) => note(f, .3, 'sawtooth', .12, i * .07)); buzz([40, 40, 90]); }
                if (e.t === 'tra') notes.push(`${nameAt(e.g)} chặt ${nameAt(e.v)}, ăn ${e.pot} điểm`);
                if (e.t === 'cong') { notes.push(`${nameAt(e.g)} cóng, chưa đánh được lá nào`); bubble(e.g, 'Ủa hết rồi hả?'); }
                if (e.t === 've') { if (id === 'tienlen') shout(`${who} về ${['nhất', 'nhì', 'ba'][e.place - 1] || 'đích'}!`); else shout(`${who} hết bài!`); if (e.g === me()) { [523, 659, 784].forEach((f, i) => note(f, .22, 'triangle', .14, i * .09)); buzz(60); } }
                if (e.t === 'trang') { shout('Tới trắng!', `${who} có ${e.name.toLowerCase()}`); notes.push(`${who} tới trắng: ${e.name.toLowerCase()}`); ghosts = [{ c: [...m.c].sort((a, b) => a - b), x: 0, r: 0 }]; tray.push({ g: e.g, c: ghosts[0].c }); }
                if (e.t === 'lat') { tray.push({ g: e.g, c: e.c, fee: e.fee }); if (id === 'tienlen' && e.fee) notes.push(`${who} thối bài, mất ${e.fee} điểm`); swish(); }
                if (e.t === 'rut') { if (!hurry) fly($('.noc') || $('#b-chieu'), spotOf(e.g), back, 300, Math.min(e.m, 4)); swish(); if (e.fine) bubble(e.g, 'Quên hô, phạt 2 lá'); else if (e.hit) { bubble(e.g, `Trời ơi ${e.m} lá!`); if (e.m > 5) shout(`Rút ${e.m} lá!`, who); } }
                if (e.t === 'ho') { shout('Lá cuối!', `${who} còn đúng một lá`); note(880, .16, 'square', .05); }
                if (e.t === 'bat') { shout('Bắt quả tang!', `${who} bắt ${nameAt(e.d).replace('Bạn', 'bạn')} quên hô`); buzz(50); }
                if (e.t === 'duoi') { shout('Đi sai luật', `${who} bị mời khỏi ván`); notes.push(`${who} gửi nước đi sai luật nên bị mời ra`); }
                if (e.t === 'danh' && id === 'lacuoi') { if (e.v === 'ngu') bubble(e.g, 'Ngủ nướng đi cưng'); if (e.v === 'quay') bubble(e.g, 'Quay xe!'); if (e.v === 'hai') bubble(e.g, 'Khách tới, thêm 2'); if (e.v === 'bon') bubble(e.g, 'Họ hàng tới, thêm 4!'); }
                if (e.t === 'vong') { await kit.wait(hurry ? 30 : 420); if (closed) return; ghosts = []; }
            }
            shown = s; drawPeople(); drawTable(); drawButtons(); await new Promise(r => setTimeout(r, hurry ? 40 : events.some(e => e.t === 'chat' || e.t === 've') ? 700 : 300));
        }
        async function pump() {
            if (running) return; running = true;
            while (queue.length && !closed) { try { await show(queue.shift()); } catch (error) { console.error(error); } }
            running = false; shown = null; if (closed) return;
            armed = armed && table.S.counts?.[me()] === 2; draw(); if (table.S.phase === 'het') result();
            else if (myTurn() && soonAt !== 'keng' + table.S.turn + table.S.counts) { soonAt = id === 'lacuoi' ? soonAt : 'keng' + table.S.turn + table.S.counts; note(784, .12, 'triangle', .1); buzz(20); }
        }
        function begin() { paid = false; seats().forEach(s => { if (s.face) for (const mood of ['ung', 'gat']) new Image().src = `art/3d/n-${s.face}-${mood}.webp?v=tro1`; }); root.querySelector('.bai-ket')?.remove(); queue = []; ghosts = []; tray = []; notes = []; chosen = []; armed = false; hint = 0; shown = null; said = {}; asking = null; root.querySelector('.bai-chon')?.remove(); $('#b-tay').innerHTML = ''; draw(); swish(); }

        // ---------- Người chơi bấm ----------
        const complain = text => { $('#b-bao').textContent = text; tell(text); const tay = $('#b-tay'); tay.classList.remove('lac'); void tay.offsetWidth; tay.classList.add('lac'); };
        async function push(move) { chosen = []; hint = 0; const ok = await table.push(me(), move); if (!ok && !closed) draw(); }
        function playCards() {
            const got = G.check(table.S, me(), chosen); if (!got.kind) { complain(got.why); return; }
            if (id === 'tienlen') { push({ k: 'danh', c: [...chosen] }); return; }
            const c = chosen[0], move = { k: 'danh', c: [c], ...(armed && table.S.counts[me()] === 2 ? { h: 1 } : {}) };
            if (L.face(c).c >= 0) { push(move); return; }
            root.querySelector('.bai-chon')?.remove(); const box = document.createElement('div'); box.className = 'bai-chon'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Chọn màu');
            box.innerHTML = `<p>Đổi sang màu nào?</p>${L.colours.map((name, i) => `<button class="mau-${i}" data-mau="${i}">${flower[i]}<b>${name}</b></button>`).join('')}`; asking = move; root.append(box); box.querySelectorAll('button')[L.bestColour(table.hands[me()].filter(x => x !== c))].focus({ preventScroll: true });
        }
        root.addEventListener('click', event => {
            const button = event.target.closest('button'); if (!button) { if (asking && !event.target.closest('.bai-chon')) { asking = null; root.querySelector('.bai-chon')?.remove(); } return; }
            const { b, la, noi, mau } = button.dataset;
            if (la !== undefined) {
                const c = Number(la); swish(); hint = 0;
                if (id === 'lacuoi') { if (chosen[0] === c && myTurn()) { playCards(); return; } chosen = chosen[0] === c ? [] : [c]; } else chosen = chosen.includes(c) ? chosen.filter(x => x !== c) : [...chosen, c];
                drawHand(); drawButtons(); return;
            }
            if (mau !== undefined && asking) { const move = { ...asking, x: Number(mau) }; asking = null; root.querySelector('.bai-chon').remove(); if (myTurn()) push(move); return; }
            if (noi !== undefined) { $('#b-noi').hidden = true; $('[data-b=noi]').setAttribute('aria-expanded', 'false'); if (table.say) table.say(Number(noi)); else { const others = seats().map((_, g) => g).filter(g => g !== me()), g = others[Math.floor(Math.random() * others.length)]; setTimeout(() => { if (!closed) bubble(g, phrases[(Number(noi) + 3) % phrases.length]); }, 700); } App.showToast(`Bạn nói: ${phrases[noi]}`); return; }
            if (b === 'thoat') close();
            if (b === 'tieng') { sound.click(); label(); }
            if (b === 'noi') { const box = $('#b-noi'); box.hidden = !box.hidden; button.setAttribute('aria-expanded', String(!box.hidden)); }
            if (b === 'lai') { table.resume(); draw(); }
            if (b === 'danh') playCards();
            if (b === 'bo' && myTurn()) push({ k: 'bo' });
            if (b === 'rut' && canDraw()) push(L.draw(table.S));
            if (b === 'bat' && table.S.vul >= 0) push({ k: 'bat', d: table.S.vul });
            if (b === 'ho') { if (table.S.vul === me()) push({ k: 'ho' }); else { armed = !armed; drawButtons(); } }
            if (b === 'goi' && myTurn()) { const list = T.ranked(table.S, me(), table.hands[me()]); if (!list.length) complain('Không có bài chặn được. Bỏ lượt thôi.'); else { chosen = [...list[hint++ % Math.min(list.length, 5)].ids]; drawHand(); drawButtons(); } }
        });
        root.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.preventDefault(); if (asking) { asking = null; root.querySelector('.bai-chon')?.remove(); } else close(); return; }
            if (event.key === 'Tab') { const all = [...root.querySelectorAll('button:enabled')].filter(el => el.offsetParent !== null), first = all[0], last = all.at(-1); if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); } return; }
            if (['ArrowLeft', 'ArrowRight'].includes(event.key) && document.activeElement?.dataset?.la) { const el = event.key === 'ArrowLeft' ? document.activeElement.previousElementSibling : document.activeElement.nextElementSibling; el?.focus({ preventScroll: true }); }
        });

        // ---------- Kết quả ----------
        function result() {
            if (counted === table.S) return; const s = counted = table.S, list = seats(), won = s.rank[0] === me(), mine = me() >= 0 ? s.score[me()] : 0;
            if (!paid && me() >= 0) { if (won) { store.wins[id] = (store.wins[id] || 0) + 1; save(); } kit.earn(won ? 15 : 3); }
            const place = s.rank.indexOf(me()), line = id === 'tienlen' && s.win && !won ? 'Chưa kịp đánh lá nào đã xong ván. Trời kêu ai nấy dạ.' : me() < 0 ? `${nameAt(s.rank[0])} thắng ván này.` : won ? ['Hội đồng gia đình công nhận tay bài.', 'Đánh vậy mai mốt ai dám rủ nữa.', 'Bà nội gật đầu, chú Ba cúi đầu.'][table.round % 3] : place === s.rank.length - 1 ? ['Bét thì rửa chén, luật bất thành văn.', 'Thua keo này bày keo khác, chén dĩa để đó.', 'Bài xấu chứ người không xấu.'][table.round % 3] : 'Không nhất cũng không bét, vừa đủ để khiêm tốn.';
            const box = document.createElement('div'); box.className = 'bai-ket';
            box.innerHTML = `<div class="khung" tabindex="-1"><h2>${me() < 0 ? `${esc(nameAt(s.rank[0]))} thắng` : won ? 'Bạn thắng!' : id === 'tienlen' && !s.win ? ['', 'Bạn về nhì', s.n === 3 ? 'Bạn về bét' : 'Bạn về ba', 'Bạn về bét'][place] : `${esc(nameAt(s.rank[0]))} ${id === 'tienlen' ? 'tới trắng' : 'thắng'}`}</h2><p>${esc(line)}</p>
                <ol>${s.rank.map(g => { const t = tray.find(x => x.g === g); return `<li class="${g === me() ? 'toi' : ''}"><div class="mat">${faceOf(list[g], g === s.rank[0] ? 'ung' : 'gat')}</div><b>${esc(list[g].n)}${g === me() && list[g].n !== 'Bạn' ? ' (bạn)' : ''}</b><span class="${s.score[g] < 0 ? 'am' : ''}">${signed(s.score[g])}</span><i>tổng ${signed(list[g].total)}</i>${t ? `<div class="du">${t.c.map(c => card(id, c)).join('')}</div>` : ''}</li>`; }).join('')}</ol>
                ${s.win && s.win.startsWith('Hết') ? `<p class="ghi">${esc(s.win)}.</p>` : ''}${notes.length ? `<ul class="ghi">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
                <div class="bai-ketnut">${table.local || table.isDriver() ? '<button class="btn btn-gold btn-lg btn-block" id="b-nua">Ván nữa</button>' : `<p id="b-chohost">Chờ chủ bàn chia ván mới.</p>`}<button class="btn btn-block" id="b-ve">${table.local ? 'Nghỉ, về sạp' : 'Về bàn chờ'}</button></div></div>`;
            setTimeout(() => { if (closed || table.S !== s) return; root.append(box); box.querySelector('.khung').focus({ preventScroll: true }); if (won) { kit.sound('bigwin'); buzz([50, 60, 120]); } else kit.sound('win'); }, 500);
            box.querySelector('#b-ve').onclick = () => close(false, true); const again = box.querySelector('#b-nua');
            if (again) again.onclick = async () => { again.disabled = true; try { await table.start(); } catch (error) { again.disabled = false; App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa chia được bài. Thử lại sau vài giây nhé.', 'error'); } };
            tell(won ? 'Bạn thắng' : `${nameAt(s.rank[0])} thắng`);
        }

        // ---------- Đồng hồ, cỡ màn hình, đóng ván ----------
        const clock = setInterval(() => {
            const left = table.remaining(), s = table.S; if (!s) return; const part = left === null ? null : Math.max(0, Math.min(1, left / BaiBan.TURN));
            root.querySelectorAll('.bai-khach .luot .mat').forEach(el => el.style.setProperty('--gio', part ?? 1)); const own = $('#b-gio');
            if (own) { own.hidden = part === null || s.turn !== me(); own.style.setProperty('--gio', part ?? 1); own.classList.toggle('gap', part !== null && part < .28); if (part !== null && s.turn === me() && !table.auto && left < 6000 && Math.floor(left / 1000) !== own.last) { own.last = Math.floor(left / 1000); note(980, .05, 'square', .04); } }
            if (table.connected === false && !table.local) $('#b-bao').textContent = 'Mất mạng, đang nối lại. Máy giữ chỗ cho bạn.';
        }, 250);
        const watch = new ResizeObserver(() => drawHand()); watch.observe($('#b-tay'));
        const popped = () => { guarded = false; close(); };
        if (!guarded) { history.pushState({ bai: true }, ''); guarded = true; } addEventListener('popstate', popped);
        function close(silent) {
            if (closed) return; closed = true; clearInterval(clock); watch.disconnect(); removeEventListener('popstate', popped); root.remove();
            table.onMove = table.onStart = null; if (table.local) table.leave(); else { table.onChange = null; if (table.S && table.S.phase !== 'het' && table.me >= 0) table.setAuto(true); }
            if (view === api) { view = null; document.body.classList.remove('gop-dang-choi'); if (silent) return; if (guarded) { guarded = false; history.back(); } onClose?.(); }
        }
        table.onStart = begin; table.onMove = item => { queue.push(item); pump(); };
        table.onChange = () => { if (closed || running || queue.length) { if (!closed && !running) pump(); return; } draw(); if (table.S?.phase === 'het' && table.stage !== 'xao') { result(); const slot = root.querySelector('#b-chohost'); if (slot && table.isDriver?.()) { root.querySelector('.bai-ket').remove(); counted = null; paid = true; result(); } } };
        const api = { close, table, get chosen() { return chosen; }, draw }; view = api; begin(); $('[data-b=thoat]').focus({ preventScroll: true });
        return api;
    }

    // ==================== SẠP, PHÒNG CHỜ ====================
    const query = new URLSearchParams(location.search), wanted = query.get('hoi'), asked = BaiBan.clean(query.get('ban'));
    let invite = titles[wanted] && BaiBan.valid(asked) ? asked : null, table = null;
    const active = () => document.getElementById('screen-hoi').classList.contains('active') && titles[document.getElementById('screen-hoi').dataset.view];
    const fan = game => `<div class="bai-quat" aria-hidden="true">${(game === 'tienlen' ? [28, 34, 43, 45, 51] : [7, 30, 100, 104, 85]).map((c, i) => card(game, c, `q${i}`)).join('')}</div>`;
    const rules = {
        tienlen: [['Bộ bài', 'Mỗi người 13 lá. Nhỏ nhất là 3, lớn nhất là 2, gọi là heo. Cùng số thì bích, chuồn, rô, cơ lớn dần.'], ['Đánh gì', 'Lá lẻ, đôi, ba lá, tứ quý, sảnh từ 3 lá, đôi thông từ 3 đôi. Người sau phải ra cùng kiểu, lớn hơn. Bỏ lượt là nghỉ hết vòng đó.'], ['Chặt heo', 'Một heo bị chặt bởi 3 đôi thông, tứ quý hoặc 4 đôi thông. Đôi heo bị chặt bởi tứ quý hoặc 4 đôi thông. 4 đôi thông chặt được dù bạn đã bỏ lượt. Bị chặt chồng thì người cuối trả hết.'], ['Đi trước', 'Ván đầu đủ bốn người thì ai cầm 3 bích đi trước và phải đánh lá đó. Ván sau người về nhất đi trước.'], ['Tới trắng', 'Tứ quý heo, sảnh từ 3 tới A, năm đôi thông hoặc sáu đôi là thắng ngay.'], ['Tính điểm', 'Bốn người: nhất +3, nhì +1, ba −1, bét −3. Heo đen 1 điểm, heo đỏ 2, tứ quý hoặc 3 đôi thông 3, 4 đôi thông 4. Cóng mất thêm 3, thối heo hay tứ quý cũng mất điểm.']],
        lacuoi: [['Bộ bài', 'Mỗi người 7 lá, bốn màu Đào, Mai, Trúc, Mây. Ai hết bài trước thì thắng.'], ['Đánh gì', 'Ra lá cùng màu hoặc cùng số với lá trên chiếu. Không có thì rút một lá, đánh được thì đánh luôn.'], ['Ngủ nướng', 'Người kế mất lượt.'], ['Quay xe', 'Đổi chiều vòng chơi. Còn hai người thì giống Ngủ nướng.'], ['Khách tới, Họ hàng', 'Người kế rút 2 hoặc 4 lá rồi mất lượt. Bật cộng dồn thì được đỡ bằng lá cộng khác, dồn hết cho người sau. Lá cộng 4 chỉ đỡ được bằng lá cộng 4.'], ['Đổi gió', 'Đánh lúc nào cũng được, bạn chọn màu mới. Họ hàng cũng vậy.'], ['Hô “Lá cuối!”', 'Còn đúng một lá thì phải hô. Quên mà bị bắt trước khi người kế đi thì rút 2 lá.'], ['Tính điểm', 'Số tính theo mặt, lá đặc biệt 20, lá đổi màu 50. Người thắng ăn điểm bài còn trên tay cả bàn.']]
    };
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
        const other = game === 'tienlen' ? 'lacuoi' : 'tienlen', top = B.games[game].max - 1;
        stage.innerHTML = `<div class="bai-sanh"><section class="bai-chinh">${fan(game)}<div><h2>${game === 'tienlen' ? 'Trải chiếu, chia bài' : 'Còn một lá, nhớ hô!'}</h2><p>${game === 'tienlen' ? 'Tiến lên miền Nam đúng kiểu nhà mình: chặt heo, đôi thông, tới trắng, thối bài. Chơi ngay với họ hàng máy, hoặc mở bàn cho cả nhà.' : 'Ra lá cùng màu hoặc cùng số. Khách tới thì cộng hai, họ hàng kéo tới thì cộng bốn. Hai tới sáu người, ồn hơn cả đêm giao thừa.'}</p><button class="btn btn-gold btn-lg" id="b-may">Chơi với máy</button>${store.wins[game] ? `<p class="bai-kyluc">Bạn đã thắng ${store.wins[game]} ván.</p>` : ''}</div></section>
            <section class="khung bai-truc"><h2>Chơi với người thật</h2><p>${game === 'tienlen' ? 'Tối đa bốn người' : 'Tối đa sáu người'}, mỗi người một điện thoại. Thiếu người thì họ hàng máy ngồi vào.</p><label class="hoi-field">Tên bạn<input class="input-field" id="b-tenban" maxlength="20" autocomplete="nickname" value="${esc(store.name || (typeof Gop !== 'undefined' && Gop.store.name) || '')}" placeholder="Ví dụ: Tí nhà bà Tư"></label><button class="btn btn-gold btn-block" id="b-mo">Mở bàn mới</button><form class="gop-vao" id="b-vao"><input class="input-field" id="b-ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn" value="${invite || ''}"><button class="btn">Vào bàn</button></form><p class="hoi-note">Bài được cả bàn cùng xáo, không điện thoại nào thấy bài người khác, kể cả chủ bàn. Người cùng bàn thấy tên và điểm của bạn. Điểm chỉ để vui, không đổi thành tiền.</p></section>
            <section class="khung bai-tuy"><h2>Bàn với máy</h2><p>Bao nhiêu họ hàng ngồi cùng?</p>${segment('doi', 'Số người máy', [1, 2, 3].map(n => [n, `${n} người`]), Math.min(store.rivals, 3, top))}${game === 'lacuoi' ? `<label class="hoi-check"><input type="checkbox" id="b-chong" ${store.chong ? 'checked' : ''}> Cho cộng dồn lá cộng 2, cộng 4</label>` : ''}<p>Bà Nội đánh cao tay nhất, Cô Út hay ra lá theo cảm xúc.</p><button class="btn btn-block" data-hoi="${other}">Qua chơi ${titles[other]}</button></section>
            <details class="khung bai-luat"><summary>Luật chơi</summary><dl>${rules[game].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></details></div>`;
        const $ = s => stage.querySelector(s);
        $('#b-may').onclick = () => { const t = BaiBan.solo(game, { name: cleanName($('#b-tenban').value) || 'Bạn', chong: store.chong, rivals: Math.min(store.rivals, 3) }); t.connected = true; t.stage = 'choi'; t.start(); open(t, () => Hoi.open(game)); };
        stage.querySelectorAll('[data-doi]').forEach(b => { b.onclick = () => { store.rivals = Number(b.dataset.doi); save(); stage.querySelectorAll('[data-doi]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
        if ($('#b-chong')) $('#b-chong').onchange = event => { store.chong = event.target.checked; save(); };
        const enter = async (button, action) => {
            const name = cleanName($('#b-tenban').value); if (!name) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('#b-tenban').focus(); return; }
            store.name = name; save(); const before = button.textContent; button.disabled = true; button.textContent = 'Đang trải chiếu…';
            try { const got = await action(name); if (!stage.isConnected || !active() || !button.isConnected) { got.leave(); return; } invite = null; settle(got); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); button.disabled = false; button.textContent = before; }
        };
        $('#b-mo').onclick = event => enter(event.currentTarget, name => BaiBan.create(name, { g: game, m: true, c: store.chong }));
        $('#b-vao').onsubmit = event => { event.preventDefault(); const code = BaiBan.clean($('#b-ma').value); if (!BaiBan.valid(code)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; } enter(event.target.querySelector('button'), name => BaiBan.join(code, name)); };
        if (invite) { $('.bai-truc').classList.add('gop-moi'); $('.bai-truc').scrollIntoView({ block: 'center' }); $('#b-vao button').classList.add('btn-gold'); $('#b-mo').classList.remove('btn-gold'); }
        kit.onLeave(leaveTable); if (returning()) { $('#b-tenban').value = store.name; $('#b-vao button').click(); }
    }
    // Đang ngồi bàn mà lỡ tải lại trang thì tự vào lại đúng ghế cũ.
    const seatKey = 'lixi-bai-ban', remember = code => { try { if (code) sessionStorage.setItem(seatKey, code); else sessionStorage.removeItem(seatKey); } catch { /* Vào lại bằng mã. */ } history.replaceState(history.state, '', location.pathname + (code ? '?' + new URLSearchParams({ hoi: table.data?.luat?.g || table.id, ban: code }) : '')); };
    const returning = () => { try { return invite && sessionStorage.getItem(seatKey) === invite && store.name; } catch { return false; } };
    function leaveTable() { if (table && !view) { const old = table; table = null; remember(null); old.leave(); } }
    function settle(got) {
        table = got; remember(got.code);
        got.onLost = why => { if (table !== got) return; table = null; remember(null); view?.close(true); got.leave(); App.showToast(why || 'Bàn đã dọn hoặc ghế có người khác ngồi. Mở bàn khác nhé.', 'error'); if (active()) Hoi.open(got.id); };
        waiting(document.getElementById('hoi-stage'));
    }
    const enterGame = () => { const t = table; open(t, () => { if (table === t) waiting(document.getElementById('hoi-stage')); }); };
    function waiting(stage) {
        const t = table, url = location.origin + location.pathname + '?' + new URLSearchParams({ hoi: t.data?.luat?.g || t.id, ban: t.code }), seen = t.round;
        stage.innerHTML = `<div class="khung gop-cho bai-cho"><div class="gop-ma"><p>Mã bàn</p><b>${t.code}</b><div class="gop-qr" id="b-qr"></div><button class="btn btn-block" id="b-gui">Gửi link vào nhóm nhà</button></div><div><h2 id="b-tro"></h2><div id="b-luat"></div><ol class="gop-ghe" id="b-ghe"></ol><p id="b-tinh" role="status"></p><button class="btn btn-gold btn-lg btn-block" id="b-chia">Chia bài</button><button class="text-button" id="b-roi">Rời bàn</button></div></div>`;
        const $ = s => stage.querySelector(s); let before = '';
        const paint = () => {
            const data = t.data; if (table !== t || !data?.luat || !data.ghe || !$('#b-ghe')) return; const host = t.isDriver(), g = data.luat.g, running = data.van?.cho && !data.van.het && t.S?.phase !== 'het';
            if ((t.round > seen || t.fresh === undefined) && running && !view) { t.fresh = 1; enterGame(); return; } t.fresh = 1;
            $('#b-tro').textContent = titles[g];
            const rule = host && !running ? `${segment('tro', 'Trò chơi', Object.entries(titles).map(([k, n]) => [k, k === 'tienlen' ? 'Tiến lên' : n]), g)}<label class="hoi-check"><input type="checkbox" id="b-m" ${data.luat.m ? 'checked' : ''}> Thiếu người thì họ hàng máy ngồi vào cho đủ bốn</label>${g === 'lacuoi' ? `<label class="hoi-check"><input type="checkbox" id="b-c" ${data.luat.c ? 'checked' : ''}> Cho cộng dồn lá cộng 2, cộng 4</label>` : ''}` : '';
            if (rule !== before) { before = rule; $('#b-luat').innerHTML = rule; $('#b-luat').querySelectorAll('[data-tro]').forEach(b => { b.onclick = () => t.setRule({ g: b.dataset.tro }).catch(() => {}); }); if ($('#b-m')) $('#b-m').onchange = e => t.setRule({ m: e.target.checked }).catch(() => {}); if ($('#b-c')) $('#b-c').onchange = e => t.setRule({ c: e.target.checked }).catch(() => {}); }
            const { list, people } = t.lineup(), max = B.games[g].max;
            $('#b-ghe').innerHTML = [0, 1, 2, 3, 4, 5].map(i => { const s = data.ghe[i]; return s ? `<li class="co"><span class="chu-cai">${esc([...s.n][0].toUpperCase())}</span><b>${esc(s.n)}</b><span class="${s.on ? '' : 'mat-mang'}">${s.on === false ? 'Rớt mạng' : i === t.seat ? (String(i) === data.lai ? 'Bạn, chủ bàn' : 'Bạn') : String(i) === data.lai ? 'Chủ bàn' : list.includes(i) ? '' : 'Ngồi xem'}</span></li>` : list.includes(i) ? '<li class="may"><b>Họ hàng máy</b></li>' : i < max ? '<li class="trong"><span>Ghế trống</span></li>' : ''; }).join('');
            $('#b-chia').hidden = !host && !running; $('#b-chia').textContent = running ? 'Vào lại ván đang chơi' : 'Chia bài'; $('#b-chia').disabled = !running && list.length < 2;
            $('#b-tinh').textContent = running ? 'Ván đang chơi, máy đánh hộ bạn.' : list.length < 2 ? 'Cần ít nhất hai người. Gửi link rủ thêm đi.' : host ? (people.length < 2 ? 'Bạn chơi trước với họ hàng máy cũng được, ai vào sau sẽ ngồi thay máy.' : 'Đủ tụ rồi, chia bài thôi.') : 'Chờ chủ bàn chia bài.';
        };
        t.onChange = t.onStart = paint; t.onMove = null; paint(); qr($('#b-qr'), url);
        $('#b-gui').onclick = event => send(`Vào chiếu ${titles[t.data.luat.g]} ${t.code} với ${store.name || 'mình'}. Bét thì rửa chén.`, url, event.currentTarget);
        $('#b-chia').onclick = async event => { const b = event.currentTarget, running = t.data?.van?.cho && !t.data.van.het && t.S?.phase !== 'het'; if (running) { t.resume(); enterGame(); return; } b.disabled = true; try { await t.start(); } catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa chia được bài. Đợi vài giây rồi thử lại.', 'error'); paint(); } };
        $('#b-roi').onclick = () => { const g = t.data?.luat?.g || t.id; leaveTable(); lobby(g, stage); }; kit.onLeave(leaveTable);
    }
    const banner = () => `<div class="bai-bien"><button data-hoi="tienlen">${fan('tienlen')}<span><strong>Tiến lên miền Nam</strong><em>Chặt heo online cả nhà, hoặc đấu họ hàng máy.</em></span></button><button data-hoi="lacuoi">${fan('lacuoi')}<span><strong>Lá Cuối</strong><em>Quay xe, cộng bốn, quên hô là ăn phạt. Tới sáu người.</em></span></button></div>`;
    Hoi.add('tienlen', titles.tienlen, stage => lobby('tienlen', stage), banner);
    Hoi.add('lacuoi', titles.lacuoi, stage => lobby('lacuoi', stage));
    document.addEventListener('DOMContentLoaded', () => { const slot = document.getElementById('bai-nha'); if (slot) slot.innerHTML = banner(); });
    return { open, card, get view() { return view; }, get table() { return table; } };
})();
