// Gộp quả và Săn Ngũ Phúc: trò chính của Hội xuân. Luật và vật lý ở gop-core.js, bàn trực tiếp ở gop-ban.js.
const Gop = (() => {
    const C = GopCore, kit = Hoi.kit, storeKey = 'lixi-gop-v1';
    const vn = n => Math.round(n).toLocaleString('vi-VN');
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const cleanName = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const cards = [
        ['phu', 'Phú', 'Tiền vào như nước, ra thì từ từ.'], ['quy', 'Quý', 'Đi đâu cũng có người rót trà mời.'], ['tho', 'Thọ', 'Sống lâu, sống khoẻ, sống chất.'],
        ['khang', 'Khang', 'Ăn bánh chưng không sợ lên ký.'], ['ninh', 'Ninh', 'Cả Tết không ai hỏi chuyện cưới.']
    ];
    const skins = [['son', 'Mâm sơn son'], ['ngoc', 'Mâm ngọc bích'], ['cham', 'Mâm men chàm'], ['kim', 'Mâm vàng ròng']];
    const quests = {
        homnay: ['Chơi Mâm hôm nay', 1], van: ['Gộp xong 3 mâm bất kỳ', 3], buoi: ['Gộp ra 2 quả bưởi', 2], xoai: ['Gộp ra 8 quả xoài', 8], loc: ['Được chuỗi lộc x5', 1],
        hohang: ['Thắng một người họ hàng', 1], diem: ['Được 900 điểm trong một mâm', 1], sap: ['Ghé 2 sạp khác trong hội', 2], hoi: ['Đập tan 6 câu hỏi vô duyên', 6]
    };
    const blank = { best: 0, name: '', skin: 'son', beaten: [], taught: false, daily: {}, phuc: {} };
    let store = structuredClone(blank);
    try { store = { ...store, ...JSON.parse(localStorage.getItem(storeKey)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch { /* Chỉ giữ trong tab này. */ } };

    // ---------- Săn Ngũ Phúc: dữ liệu ----------
    const day = () => kit.today();
    const dayBefore = date => new Date(Date.parse(date) - 864e5).toISOString().slice(0, 10);
    function phuc() {
        const p = store.phuc = { have: {}, sets: 0, tickets: 0, streak: 0, dry: 0, gifts: [], sent: [], ...store.phuc };
        const now = day();
        if (p.day !== now) {
            const random = C.rng(C.hash('viec-' + now)), pool = Object.keys(quests).filter(id => id !== 'homnay');
            const today = ['homnay']; while (today.length < 3) today.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
            p.streak = p.day === dayBefore(now) ? p.streak + 1 : 1;
            p.day = now; p.quests = today; p.count = {}; p.done = []; p.gifted = 0;
            p.tickets += 1 + (p.streak % 5 === 0 ? 1 : 0); // Điểm danh một bao, đủ năm ngày liền thêm một bao.
            save();
        }
        if (!store.daily || store.daily.day !== now) { store.daily = { day: now, tries: 0, best: 0 }; save(); }
        return p;
    }
    const finishedNow = [];
    function mark(id, amount = 1) {
        const p = phuc(); if (!p.quests.includes(id) || p.done.includes(id)) return;
        p.count[id] = Math.min(quests[id][1], (p.count[id] || 0) + amount);
        if (p.count[id] >= quests[id][1]) { p.done.push(id); p.tickets++; finishedNow.push(quests[id][0]); }
        save();
    }
    function draw() { // Ba bao trùng liên tiếp thì bao sau chắc chắn ra chữ còn thiếu.
        const p = phuc(); if (p.tickets < 1) return null;
        const missing = cards.filter(c => !p.have[c[0]]), pool = p.dry >= 3 && missing.length ? missing : cards;
        const card = pool[Math.floor(Math.random() * pool.length)], fresh = !p.have[card[0]];
        p.tickets--; p.dry = fresh ? 0 : p.dry + 1; p.have[card[0]] = (p.have[card[0]] || 0) + 1; save();
        return { card, fresh };
    }

    // ---------- Link thách đấu, link bàn, link tặng chữ ----------
    const query = new URLSearchParams(location.search), wanted = query.get('hoi');
    let invite = null;
    if (wanted === 'gopqua') {
        const target = Number(query.get('moc')); // link vào bàn (?ban=) do thẻ mời lo, xem moi.js
        if (Number.isInteger(target) && target > 0 && target < 100000) invite = { type: 'thach', target, name: cleanName(query.get('ten')) || 'Bạn của bạn', date: query.get('ngay') };
    } else if (wanted === 'nguphuc' && cards.some(c => c[0] === query.get('tang')) && /^[a-z0-9]{8}$/.test(query.get('so') || '')) {
        invite = { type: 'tang', card: query.get('tang'), number: query.get('so'), name: cleanName(query.get('ten')) || 'Một người giấu tên' };
    }
    const link = params => location.origin + location.pathname + '?' + new URLSearchParams(params);
    async function send(text, url, button) {
        const label = button.textContent;
        try {
            if (navigator.share) { await navigator.share({ title: 'Gộp quả', text, url }); return true; }
            await navigator.clipboard.writeText(text + '\n' + url);
            button.textContent = 'Đã sao chép, dán gửi thôi'; setTimeout(() => { if (button.isConnected) button.textContent = label; }, 2600); return true;
        } catch (error) { if (error.name !== 'AbortError') App.showToast('Máy không cho chia sẻ. Bạn chép link này: ' + url); return false; }
    }

    // ---------- Hình và tiếng ----------
    // Tâm và bán kính phần thân quả trong khung 200 × 200, để hình khớp với chỗ va chạm. Số đo theo khung dựng ở tools/art3d/tro.py.
    const sprites = [
        ...[['hatdua', .9], ['sung', .99], ['cam', 1], ['hong', 1.02], ['xoai', 1], ['mangcau', 1], ['thanhlong', 1.06], ['buoi', 1], ['dua', 1], ['duahau', 1]]
            .map(([name, wide]) => ({ file: `art/3d/q-${name}.webp?v=tro4`, x: 100, y: 108.2, r: 69 * wide })),
        { file: 'art/3d/dau-cool.webp?v=gam1', x: 100, y: 98, r: 74 }
    ];
    const picture = new Map();
    const image = src => { if (!picture.has(src)) { const img = new Image(); img.src = src; picture.set(src, img); } return picture.get(src); };
    const faceOf = mood => image(`art/3d/dau-${mood}.webp?v=gam1`);
    const preload = () => Promise.all([...sprites.map(s => image(s.file)), ...['vui', 'soc', 'buon', 'nghi'].map(faceOf)].map(img => img.decode().catch(() => {})));
    const ring = (name, opt) => { try { Sound.play(name, opt); } catch { /* Không có âm thanh vẫn chơi được. */ } };
    const buzz = pattern => { if (!kit.calm()) try { navigator.vibrate?.(pattern); } catch { /* Máy không rung. */ } };

    // ---------- Vẽ mâm ----------
    const skinColours = { son: ['#5c0a12', '#260307', '#ffcf6a'], ngoc: ['#0c5a43', '#03241b', '#b9f0cf'], cham: ['#1d4691', '#07163b', '#cfe0ff'], kim: ['#8a5a12', '#3a1f04', '#fff0b8'] };
    function drawBody(ctx, body, scale = 1) {
        const r = body.r * scale, sq = body.sq || 0; // sq: độ bẹp khi chạm đất hay vừa gộp, âm là vươn dài
        ctx.save(); ctx.translate(body.x, body.y + r * sq * .8); if (sq) ctx.scale(1 + sq * .55, 1 - sq); ctx.rotate(body.a);
        if (body.tier === C.JUNK) {
            const paint = ctx.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r);
            paint.addColorStop(0, '#fffdf4'); paint.addColorStop(.75, '#f2dcb4'); paint.addColorStop(1, '#c79a55');
            ctx.fillStyle = paint; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = '#8a4b12'; ctx.stroke();
            const text = C.questions[body.q]?.[0] || '?', size = Math.min(15, r * 3.05 / text.length);
            ctx.fillStyle = '#6d040b'; ctx.font = `700 ${size}px "Be Vietnam Pro",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 1);
        } else {
            const s = sprites[body.tier], img = image(s.file), k = r / s.r;
            if (img.complete && img.naturalWidth) ctx.drawImage(img, -s.x * k, -s.y * k, 200 * k, 200 * k * img.naturalHeight / img.naturalWidth);
            else { ctx.fillStyle = '#ffc247'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
        }
        ctx.restore();
    }
    // Bản thu nhỏ của mâm đối thủ, chỉ vẽ phần dưới vạch.
    function drawMini(canvas, g) {
        const ctx = canvas.getContext('2d'), k = canvas.width / C.W;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#260307'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(k, 0, 0, k, 0, canvas.height - C.FLOOR * k);
        g.bodies.forEach(b => drawBody(ctx, b));
    }

    // ---------- Một mâm đang chơi ----------
    let match = null;
    function play(options) {
        // options: mode dai | ngay | hohang | ban, target {score, name}, rival, table, round, seconds
        match?.close(true);
        const { mode, target } = options, daily = mode === 'ngay' ? C.daily(day()) : null;
        const seed = options.seed ?? daily?.seed ?? crypto.getRandomValues(new Uint32Array(1))[0];
        const g = C.create({ seed, twist: daily?.twist, limit: daily?.limit }), rival = options.rival ? { ...options.rival, g: C.create({ seed }), random: C.rng(seed + 11) } : null;
        const versus = !!(rival || options.table), limit = options.seconds || (versus ? 150 : 0);
        const root = document.createElement('div');
        root.className = 'gop-san'; root.dataset.mode = mode; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Gộp quả');
        root.innerHTML = `<div class="gop-tren">
                <button class="gop-nho" data-gop="thoat" aria-label="Thoát mâm">✕</button>
                <div class="gop-diem"><b id="gop-score">0</b><span id="gop-goal"></span></div>
                ${limit ? '<div class="gop-gio" id="gop-clock" role="timer"></div>' : ''}
                <div class="gop-sau"><span>Sau đó</span><img id="gop-next" alt=""></div>
                <button class="gop-nho" data-gop="tieng" aria-label="Bật tắt âm thanh"></button>
            </div>
            ${rival ? `<div class="gop-doithu"><img class="gop-mat" id="gop-face" src="art/3d/n-${rival.id}-hoi.webp?v=tro1" alt=""><p class="gop-loi" id="gop-say">${esc(rival.hello)}</p><div class="gop-minibox"><b>${esc(rival.name)} <i id="gop-rival">0</i></b><canvas id="gop-mini" width="216" height="252"></canvas></div></div>` : ''}
            ${options.table ? '<ol class="gop-ban-nguoi" id="gop-seats"></ol>' : ''}
            <div class="gop-giua"><canvas id="gop-canvas" tabindex="0" aria-label="Mâm quả. Mũi tên trái phải để ngắm, phím cách để thả."></canvas><p class="gop-canhbao" id="gop-warn" hidden></p><div class="gop-dem" id="gop-count" hidden></div></div>
            <div class="gop-duoi"><button class="gop-de" id="gop-goat" disabled><img src="art/3d/dau-vui.webp?v=gam1" alt=""><span>Dê ăn bớt</span><i id="gop-meter"></i></button><ol class="gop-thang" aria-hidden="true">${sprites.map((s, i) => `<li data-t="${i}"><img src="${s.file}" alt=""></li>`).join('')}</ol></div>
            <div class="gop-ket" id="gop-end" hidden></div><p class="sr-only" role="status" id="gop-live"></p>`;
        document.body.append(root); document.body.classList.add('gop-dang-choi');
        const $ = s => root.querySelector(s), canvas = $('#gop-canvas'), ctx = canvas.getContext('2d');
        let frame, last = 0, extra = 0, slow = 0, shake = 0, aim = C.W / 2, state = 'dem', popups = [], eaten = [], tilt = 0, aimBefore = C.W / 2, nod = 0, beatAt = 0, tuneAt = 0, view = { left: 0, top: 0, k: 1 }, mood = 'cool', moodTill = 0, hint = !store.taught, rescued = false, began = 0, incoming = [], statusAt = 0, ghostAt = 0, closed = false, dpr = 1, k = 1, shownScore = -1;
        const calm = kit.calm();
        const elapsed = () => began ? (performance.now() - began) / 1000 : 0;
        const say = text => { const el = $('#gop-say'); if (el) el.textContent = text; };
        const face = name => { if (rival) $('#gop-face').src = `art/3d/n-${rival.id}-${name}.webp?v=tro1`; };
        const feel = (name, seconds = 1.1) => { mood = name; moodTill = performance.now() + seconds * 1000; };
        const popup = (text, x, y, size, colour = '#fff3c4', key) => { if (key) popups = popups.filter(p => p.key !== key); popups.push({ key, text, x: Math.min(C.W - 40, Math.max(40, x)), y, size, colour, age: 0 }); if (popups.length > 14) popups.shift(); };
        // Hạt bay vẽ bằng lớp chung của trang, nên đổi toạ độ mâm sang toạ độ màn hình
        const at = (x, y) => ({ x: view.left + x * view.k, y: view.top + y * view.k });
        // Quả to lần đầu trong mâm thì ra mắt giữa bàn; bà con ló đầu vào trầm trồ khi có quả to hay chuỗi dài.
        const daKhoe = new Set(); let ngoLuc = 0;
        const dan = (cls, html, ms) => { const el = document.createElement('div'); el.className = cls; el.setAttribute('aria-hidden', 'true'); el.innerHTML = html; $('.gop-giua').append(el); setTimeout(() => el.remove(), ms); };
        const raMat = tier => dan('gop-ramat', `<i></i><img src="${sprites[tier].file}" alt=""><b>Ra ${C.names[tier]}!</b>`, 1500);
        function ngo() {
            const now = performance.now(); if (calm || now - ngoLuc < 5000) return; ngoLuc = now;
            const ai = ['ba', 'bac', 'chu', 'co', 'di', 'tu', 'na', 'ti'][Math.floor(Math.random() * 8)], loi = ['Ối giời, to thế!', 'Khéo tay ghê!', 'Quả này cúng được cả năm!', 'Xí phần quả này nha!', 'Gộp kiểu này ai chơi lại!', 'Chụp hình cái coi!'][Math.floor(Math.random() * 6)];
            dan(`gop-ngo${Math.random() < .5 ? ' phai' : ''}`, `<img src="art/3d/n-${ai}-ung.webp?v=tro1" alt=""><q>${loi}</q>`, 2000);
        }
        const splash = (x, y, kind, o) => { const p = at(x, y); Vfx.burst(p.x, p.y, kind, { scale: Math.max(.7, view.k * .9), ...o }); };
        const bump = () => { const el = $('#gop-score'), now = performance.now(); if (now - (bump.last || 0) > 120) { bump.last = now; Vfx.pop(el, 1.22, 260); } };
        const colours = ['#e5202a', '#9cc54a', '#ff9a2e', '#ff5a48', '#ffc93c', '#7cc267', '#ff5f9e', '#d6dd5c', '#5fbf6a', '#3f9d58', '#fff0c0'];

        function size() {
            const box = $('.gop-giua').getBoundingClientRect(), fit = Math.min(box.width / C.W, box.height / C.H);
            dpr = Math.min(2.5, devicePixelRatio || 1); canvas.style.width = C.W * fit + 'px'; canvas.style.height = C.H * fit + 'px';
            canvas.width = Math.round(C.W * fit * dpr); canvas.height = Math.round(C.H * fit * dpr); k = canvas.width / C.W;
            const seen = canvas.getBoundingClientRect(); view = { left: seen.left, top: seen.top, k: seen.width / C.W };
        }
        const watch = new ResizeObserver(size); watch.observe($('.gop-giua'));

        function hud() {
            if (shownScore !== g.score) { shownScore = g.score; $('#gop-score').textContent = vn(g.score); }
            const goal = target ? (g.score > target.score ? `Đã vượt ${target.name}!` : `Còn ${vn(target.score - g.score + 1)} để vượt ${target.name}`) : daily ? `Còn ${daily.limit - g.dropped} quả` : mode === 'dai' ? (store.best ? (g.score > store.best ? 'Kỷ lục mới!' : `Kỷ lục ${vn(store.best)}`) : 'Mâm đầu tiên') : mode === 'hohang' ? 'Đừng để tràn mâm' : options.table ? 'Tràn là xếp sau' : '';
            if ($('#gop-goal').textContent !== goal) $('#gop-goal').textContent = goal;
            const next = $('#gop-next'); next.hidden = g.queue === null; if (g.queue !== null && next.dataset.t !== String(g.queue)) { next.dataset.t = g.queue; next.src = sprites[g.queue].file; next.alt = C.names[g.queue]; }
            $('#gop-goat').disabled = g.meter < 100 || state !== 'choi'; $('#gop-meter').style.setProperty('--day', g.meter + '%');
            if (limit) { const left = Math.max(0, Math.ceil(limit - elapsed())); $('#gop-clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; $('#gop-clock').classList.toggle('gap', left <= 20); }
            if (rival) $('#gop-rival').textContent = vn(rival.g.score);
        }
        // Câu hỏi đang bay tới: trừ dần khi mình gộp chuỗi, hết giờ thì rơi xuống mâm.
        const waiting = () => incoming.reduce((sum, i) => sum + i.count, 0);
        function warn() { const n = waiting(), el = $('#gop-warn'); el.hidden = !n; if (n) el.textContent = `${incoming[0].from}: “${C.questions[incoming[0].question][1]}”${n > 1 ? ` (${n} câu)` : ''}`; }
        const tell = text => { $('#gop-warn').hidden = false; $('#gop-warn').textContent = text; };
        function receive(from, count, question) { if (state !== 'choi' || g.over) return; incoming.push({ from, count: Math.min(5, count), question, at: g.time + 2.6 }); warn(); ring('loi'); ring('be', { pitch: .8, vol: .5 }); feel('soc'); }
        function attack(count) {
            while (count && incoming.length) { const cut = Math.min(count, incoming[0].count); incoming[0].count -= cut; count -= cut; if (!incoming[0].count) incoming.shift(); }
            warn(); if (!count) return;
            const question = Math.floor(Math.random() * C.questions.length);
            if (rival) { rival.hits = [...(rival.hits || []), { count, at: rival.g.time + 2 }]; Vfx.fly(at(C.W / 2, C.LINE + 60), $('#gop-mini'), { n: Math.min(6, count + 1), kind: 'giay', size: 24, time: .5 }).then(() => { if (!closed) { ring('dap', { vol: .7 }); Vfx.shake($('.gop-minibox'), 7); } }); popup(`Hỏi lại ${rival.name}!`, C.W / 2, C.LINE + 30, 19, '#ffd263', 'hoi'); say(C.questions[question][1] + ' Trời, con hỏi lại hả?'); face('gat'); }
            else if (options.table) { const to = choose(); if (to) { options.table.hit(to[0], count, question, options.round); popup(`Bạn hỏi ${to[1].n}: ${C.questions[question][0]}`, C.W / 2, C.LINE + 30, 17, '#ffd263', 'hoi'); } }
        }
        const alive = () => Object.entries(options.table?.data?.ghe || {}).filter(([i, s]) => Number(i) !== options.table.seat && s.r === options.round && !s.o);
        function choose() { const list = alive(); if (!list.length) return null; list.sort((a, b) => b[1].s - a[1].s); return Math.random() < .5 ? list[0] : list[Math.floor(Math.random() * list.length)]; }

        function happen(events) {
            for (const e of events) {
                if (e.type === 'drop') { ring('bop', { pitch: 1.25 - e.tier * .06, vol: .5 }); nod = 1; }
                else if (e.type === 'merge') {
                    // Quả càng to tiếng càng trầm, chuỗi càng dài nốt đàn càng cao
                    const up = 2 + Math.min(13, e.chain - 1 + Math.floor(e.tier / 2)), heart = at(e.x, e.y);
                    ring('bop', { pitch: 1.35 - e.tier * .075, vol: .9 }); Sound.note(up); if (e.chain > 1 || e.tier > 3) Sound.note(up + 2, { delay: .06, vol: .7 });
                    if (e.chain > 2) Sound.note(up + 5, { by: 'chuong', delay: .1, vol: .6 });
                    if (e.tier >= 6) { ring('trong', { vol: .5 + e.tier * .05 }); ring('chach', { vol: .7 }); }
                    const born = g.bodies.find(b => b.x === e.x && b.y === e.y) || g.bodies.find(b => b.tier === e.tier && b.age < .32); if (born) { born.sq = -.3; born.sv = 0; }
                    splash(e.x, e.y, 'nuoc', { n: 7 + e.tier * 2, power: 170 + e.tier * 36, colour: colours[e.tier] });
                    Vfx.ring(heart, { size: (e.r * 3.4 + e.chain * 14) * view.k, colour: e.chain > 2 ? '#ffd263' : colours[e.tier], life: .42, mo: .75 });
                    if (e.chain >= 2) splash(e.x, e.y, 'sao', { n: 6 + e.chain * 3, power: 220 + e.chain * 30 });
                    if (e.tier >= 6) { splash(e.x, e.y, 'tia', { n: 18 + e.tier * 2, power: 760 }); Vfx.glow(heart, { size: e.r * 5 * view.k, colour: colours[e.tier] }); }
                    if (e.chain >= 2 || e.tier >= 6) Vfx.fly(heart, $('#gop-score'), { n: Math.min(7, e.chain + (e.tier >= 6 ? 2 : 0)), size: 20, time: .55, gap: .045, each: i => { if (!closed) { bump(); ring('xu', { pitch: 1 + i * .06, vol: .5 }); } } }); else bump();
                    popup('+' + vn(e.gain), e.x, e.y - e.r * .4, 15 + Math.min(16, e.tier * 1.6));
                    if (e.chain >= 2) { popup(`Lộc x${e.chain}`, C.W / 2, C.LINE + 64, Math.min(46, 22 + e.chain * 3), e.chain >= 5 ? '#ff9ec0' : '#ffd263', 'loc'); buzz(12 + e.chain * 5); }
                    if (e.chain >= 3 || e.tier >= 6) { feel('vui'); shake = Math.min(11, 2 + e.chain * 1.2 + e.tier * .5); }
                    if (e.chain >= 4) Vfx.rays(at(C.W / 2, C.LINE + 64), { size: C.W * 1.5 * view.k, life: 1.1, mo: .3 }); if (e.chain === 5) ring('lenbac');
                    if (e.top) { slow = .9; popup('Đại cát!', C.W / 2, C.H / 2, 58); Vfx.celebrate(4, heart); }
                    else if (e.tier >= 8) { slow = .45; if (calm || daKhoe.has(e.tier)) popup(e.tier === 10 ? 'Ra Dê Lộc!' : `Ra ${C.names[e.tier]}!`, C.W / 2, C.H / 2 - 30, 38); if (e.tier === 10) Vfx.celebrate(3, heart); else { ring('lenbac'); splash(e.x, e.y, 'hoa', { n: 26 }); splash(e.x, e.y, 'xu', { n: 12 }); } if (e.tier === 10) ring('be', { delay: .3 }); buzz([30, 40, 60]); }
                    if (!calm && e.tier >= 7 && !e.top && !daKhoe.has(e.tier)) { daKhoe.add(e.tier); raMat(e.tier); }
                    if (e.tier >= 6 || e.chain >= 4) ngo();
                    if (e.tier === 4) mark('xoai'); if (e.tier === 7) mark('buoi'); if (e.chain === 5) mark('loc');
                    if (versus) { const n = C.attack(e); if (n) attack(n); }
                    $(`[data-t="${e.tier}"]`)?.classList.add('co');
                }
                else if (e.type === 'pop') { splash(e.x, e.y, 'manh', { n: 9, colour: '#fff3d0' }); splash(e.x, e.y, 'khoi', { n: 4 }); popup('Khỏi hỏi!', e.x, e.y, 15); ring('xe', { pitch: 1.3, vol: .7 }); mark('hoi'); }
                else if (e.type === 'eat') { splash(e.x, e.y, 'nuoc', { n: 5, colour: colours[Math.max(0, e.tier)] }); if (!calm && e.tier >= 0 && eaten.length < 24) eaten.push({ tier: e.tier, x: e.x, y: e.y, fx: e.x, fy: e.y, r: g.radius(e.tier), a: 0, t: -eaten.length * .05 }); }
                else if (e.type === 'junk') { ring('dap', { vol: .8 }); shake = Math.max(shake, 6); buzz(40); }
            }
        }
        function dropNow() {
            if (state !== 'choi') return; Sound.init?.();
            if (g.drop(aim)) { if (hint) { hint = false; store.taught = true; save(); } }
        }
        function eat() {
            if (state !== 'choi' || g.meter < 100 || g.over) return;
            g.meter = 0; const n = g.goat(); incoming = []; warn(); feel('vui', 2); shake = 8; popup(n ? `Dê ăn ${n} món, no quá!` : 'Mâm sạch, dê ăn không khí', C.W / 2, C.H / 2 + 60, 22); ring('be'); ring('vut', { delay: .1 }); for (let i = 0; i < Math.min(8, n); i++) ring('cac', { delay: .35 + i * .07, pitch: .9 + (i % 2) * .2 });
        }

        function rivalStep() {
            const r = rival.g; if (r.over) return;
            C.turn(r, rival, rival.random); if (rival.called) { rival.called = false; say('Dê nhà ai ăn giúp tui miếng!'); }
            for (const e of r.take()) if (e.type === 'merge') { const n = C.attack(e); if (n) { const question = Math.floor(rival.random() * C.questions.length); receive(rival.name, n, question); say(C.questions[question][1]); face('hoi'); } if (e.chain >= 4) face('ung'); }
            while (rival.hits?.length && rival.hits[0].at < r.time) r.throwIn(rival.hits.shift().count);
        }
        function step(dt) {
            for (const b of g.bodies) b.before = b.vy;
            g.step(); happen(g.take());
            for (const b of g.bodies) { const hit = b.before - b.vy; if (hit > 150 && b.before > 140) { b.sv = (b.sv || 0) + Math.min(5.5, hit / 95); if (hit > 260) ring('roi', { pitch: 1.5 - b.r / 90, vol: Math.min(.9, hit / 700) }); if (hit > 420 && b.r > 30) splash(b.x, b.y + b.r * .9, 'bui', { n: 6, scale: .7 }); } }
            while (incoming.length && incoming[0].at < g.time) { const hit = incoming.shift(); g.throwIn(hit.count, hit.question); happen(g.take()); warn(); }
            if (rival) rivalStep();
            if (g.danger > .25 && performance.now() > moodTill) feel('soc', .3);
        }
        function paint(dt) {
            const [light, dark, gold] = skinColours[store.skin] || skinColours.son;
            ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
            const sx = shake && !calm ? (Math.random() - .5) * shake : 0, sy = shake && !calm ? (Math.random() - .5) * shake : 0;
            shake = Math.max(0, shake - dt * 26); ctx.setTransform(k, 0, 0, k, sx * k, sy * k);
            const back = ctx.createLinearGradient(0, C.LINE - 30, 0, C.H); back.addColorStop(0, light); back.addColorStop(1, dark);
            ctx.fillStyle = back; ctx.beginPath(); ctx.roundRect(1, C.LINE - 34, C.W - 2, C.H - C.LINE + 32, [6, 6, 26, 26]); ctx.fill();
            const drum = image('art/3d/trong.webp?v=gam1'); if (drum.complete && drum.naturalWidth) { ctx.globalAlpha = .13; ctx.drawImage(drum, 40, 200, 280, 280); ctx.globalAlpha = 1; }
            ctx.lineWidth = 3; ctx.strokeStyle = gold; ctx.stroke();
            ctx.setLineDash([7, 7]); ctx.lineWidth = 2; ctx.strokeStyle = g.danger > .1 ? `rgba(255,90,72,${.6 + .4 * Math.sin(performance.now() / 70)})` : '#ffffff38'; ctx.beginPath(); ctx.moveTo(8, C.LINE); ctx.lineTo(C.W - 8, C.LINE); ctx.stroke(); ctx.setLineDash([]);
            const x = g.held === null ? aim : g.clampX(aim), ready = g.held !== null && !g.over && state === 'choi';
            if (ready) { ctx.strokeStyle = '#ffffff30'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, g.dropY(g.held) + g.radius(g.held)); ctx.lineTo(x, C.FLOOR); ctx.stroke(); }
            for (const b of g.bodies) if (b.sq || b.sv) { b.sv = (b.sv || 0) - ((b.sq || 0) * 420 + (b.sv || 0) * 15) * Math.min(dt, .033); b.sq = Math.max(-.32, Math.min(.3, (b.sq || 0) + b.sv * Math.min(dt, .033))); if (calm || Math.abs(b.sq) + Math.abs(b.sv) < .012) b.sq = b.sv = 0; }
            // Vệt gió sau quả đang rơi nhanh
            if (!calm) for (const b of g.bodies) if (b.vy > 420) { const long = Math.min(90, b.vy * .09), wind = ctx.createLinearGradient(0, b.y - long - b.r * .4, 0, b.y); wind.addColorStop(0, '#ffffff00'); wind.addColorStop(1, '#ffffff3d'); ctx.fillStyle = wind; ctx.beginPath(); ctx.roundRect(b.x - b.r * .72, b.y - long - b.r * .4, b.r * 1.44, long + b.r * .4, b.r * .7); ctx.fill(); }
            for (const b of g.bodies) drawBody(ctx, b, b.age < .55 && b.tier !== C.JUNK && b.age > .3 ? 1 + .14 * Math.sin((b.age - .3) / .25 * Math.PI) : 1);
            if (g.danger > .1) { ctx.fillStyle = `rgba(229,32,42,${Math.min(.32, g.danger * .32)})`; ctx.fillRect(2, C.LINE - 32, C.W - 4, C.H - C.LINE + 30); }
            // Dê ăn bớt: quả bay thẳng vào miệng dê
            eaten = eaten.filter(f => { f.t += dt * 2.6; if (f.t >= 1) { nod = 1; return false; } const u = Math.max(0, f.t) ** 2; f.x = f.fx + (x - f.fx) * u; f.y = f.fy + (48 - f.fy) * u; f.a += dt * 9; drawBody(ctx, f, 1 - u * .72); return true; });
            // Dê Lộc cầm quả ở miệng mâm.
            const name = performance.now() < moodTill ? mood : g.over ? 'buon' : 'cool', head = faceOf(name); nod = Math.max(0, nod - dt * 5); tilt += ((aim - aimBefore) * .035 - tilt) * Math.min(1, dt * 12); aimBefore = aim; const lean = calm ? 0 : Math.max(-.32, Math.min(.32, tilt)); ctx.save(); ctx.translate(x, 34 + (calm ? 0 : Math.sin(performance.now() / 420) * 1.5 + nod * 7)); ctx.rotate(lean); ctx.scale(1 + nod * .07, 1 - nod * .1);
            if (head.complete && head.naturalWidth) ctx.drawImage(head, -38, -34, 76, 76 * head.naturalHeight / head.naturalWidth); ctx.restore();
            if (g.held !== null && !g.over) { ctx.globalAlpha = g.wait > 0 ? .35 : 1; drawBody(ctx, { tier: g.held, x, y: g.dropY(g.held) + 4, r: g.radius(g.held), a: lean * -2.2 }, g.wait > 0 ? .8 : 1); ctx.globalAlpha = 1; }
            if (hint && state === 'choi') { ctx.fillStyle = '#fff3c4'; ctx.font = '700 17px "Be Vietnam Pro",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Kéo để ngắm, thả tay để rơi.', C.W / 2, 250); ctx.fillText('Hai quả giống nhau sẽ gộp làm một.', C.W / 2, 275); }
            popups = popups.filter(p => {
                p.age += dt; const full = p.size > 30 ? 1.25 : .85; if (p.age > full) return false;
                const grow = Math.min(1, p.age * 9), bump = 1 + Math.max(0, .35 - p.age * 1.6); ctx.globalAlpha = Math.min(1, (full - p.age) * 4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                let s = p.size * grow * bump; ctx.font = `900 ${s}px "Phudu","Be Vietnam Pro",sans-serif`; const wide = ctx.measureText(p.text).width; if (wide > C.W - 24) { s *= (C.W - 24) / wide; ctx.font = `900 ${s}px "Phudu","Be Vietnam Pro",sans-serif`; }
                const y = p.y - p.age * 34; ctx.lineWidth = Math.max(3, s * .2); ctx.lineJoin = 'round'; ctx.strokeStyle = '#4a0208'; ctx.strokeText(p.text, p.x, y); ctx.fillStyle = p.colour; ctx.fillText(p.text, p.x, y); return true;
            });
            ctx.globalAlpha = 1;
        }

        // ---------- Bàn nhiều người ----------
        const watching = () => state === 'xem';
        function people() {
            const list = $('#gop-seats'); if (!list || !options.table.data) return;
            const rows = Object.entries(options.table.data.ghe || {}).filter(([, s]) => s.r === options.round).map(([i, s]) => Number(i) === options.table.seat ? [i, { ...s, s: g.score, b: g.biggest, o: g.over ? 1 : 0 }] : [i, s]).sort((a, b) => (a[1].o === 1) - (b[1].o === 1) || b[1].s - a[1].s);
            list.innerHTML = rows.map(([i, s]) => { const me = Number(i) === options.table.seat; return `<li class="${me ? 'toi' : ''}${s.o === 1 ? ' tran' : ''}" style="--cao:${s.h}%"><img src="${sprites[s.b]?.file || sprites[0].file}" alt=""><b>${esc(me ? 'Bạn' : s.n)}</b><i>${vn(s.s)}${s.o === 1 ? ' · tràn' : ''}</i>${watching() && !me && !s.o ? `<button class="btn btn-sm" data-hoilan="${i}">Hỏi 1 câu</button>` : ''}</li>`; }).join('');
        }
        const seen = {};
        function pull() { // Câu hỏi người khác ném tới mình, ghi dạng số cộng dồn.
            const box = options.table.data?.nem?.[options.table.seat] || {};
            for (const [from, hit] of Object.entries(box)) {
                if (!hit || hit.r !== options.round) continue;
                const fresh = hit.n - (seen[from] || 0); if (fresh <= 0) continue; seen[from] = hit.n;
                receive(options.table.data.ghe?.[from]?.n || 'Ai đó', fresh, C.questions[hit.q] ? hit.q : 0);
            }
        }
        function status(final) {
            if (!options.table) return; const now = performance.now(); if (!final && now - statusAt < 1500) return;
            const next = { r: options.round, s: Math.min(99999, g.score), h: Math.round(Math.min(100, Math.max(0, (C.FLOOR - g.height()) / (C.FLOOR - C.LINE) * 100))), b: g.biggest, o: g.over && g.reason === 'tran' ? 1 : final ? 2 : 0 };
            const key = JSON.stringify(next); if (key === status.last && !final) return; status.last = key; statusAt = now; options.table.status(next);
        }
        let sanSang = null;
        const onTable = () => { pull(); people(); sanSang?.(); };

        // ---------- Vòng lặp ----------
        function loop(now) {
            if (closed) return; frame = requestAnimationFrame(loop);
            const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
            if (state === 'choi') {
                slow = Math.max(0, slow - dt); extra = Math.min(.1, extra + dt * (slow > 0 && !versus ? .35 : 1));
                while (extra >= C.STEP && !g.over) { extra -= C.STEP; step(C.STEP); }
                status();
                if (rival && !closed) { if (Math.floor(now / 90) !== loop.mini) { loop.mini = Math.floor(now / 90); drawMini($('#gop-mini'), rival.g); } }
                const timeUp = limit && elapsed() >= limit;
                if (g.over || rival?.g.over || timeUp || (options.table && elapsed() > 7 && !alive().length)) finish(timeUp);
            } else if (watching()) { if (elapsed() >= limit || alive().length <= 1) finalTable(); }
            if (state === 'choi') {
                if (g.danger > .1 && now - beatAt > 760 - g.danger * 260) { beatAt = now; ring('tim', { vol: .7 + g.danger * .5 }); }
                if (now - tuneAt > 900) { tuneAt = now; const full = (C.FLOOR - g.height()) / (C.FLOOR - C.LINE), left = limit ? limit - elapsed() : 99; Nhac.level(g.danger > .1 || left < 20 ? 3 : full > .62 ? 2 : full > .34 || versus ? 2 : 1); }
            }
            hud(); paint(dt);
        }
        function finish(timeUp) {
            if (state !== 'choi') return; state = 'ket'; incoming = []; warn(); mark('van');
            const lost = g.over && g.reason === 'tran';
            if (g.score >= 900) mark('diem');
            kit.earn(Math.min(120, g.score / 20)); buzz(lost ? [80, 60, 120] : 40); ring(lost ? 'thua' : 'dung'); if (lost) { shake = 14; Vfx.shake(canvas, 9, 520); } Nhac.level(0);
            if (options.table) {
                status(true);
                if (lost && elapsed() < limit && alive().length > 1) { state = 'xem'; popup('Tràn mâm!', C.W / 2, C.H / 2, 46, '#ff9ec0'); $('#gop-live').textContent = 'Bạn bị loại, giờ bạn thành họ hàng và được quyền đi hỏi người khác.'; $('#gop-goal').textContent = ''; people(); tell('Bạn thành họ hàng rồi. Bấm “Hỏi 1 câu” để ném câu hỏi.'); return; }
                setTimeout(finalTable, 900); return;
            }
            setTimeout(() => { if (!closed) ending(lost, timeUp); }, lost ? 950 : 500);
        }
        const reward = () => { const list = finishedNow.splice(0); return list.length ? `<p class="gop-viec">Xong việc hôm nay: ${list.map(esc).join(', ')}. Bạn được ${list.length} bao Ngũ Phúc.</p>` : ''; };
        function panel(html, onButtons) {
            const box = $('#gop-end'); box.innerHTML = `<div class="khung">${html}</div>`; box.hidden = false; onButtons?.(s => box.querySelector(s)); const total = box.querySelector('.gop-to'); if (total) Vfx.count(total, 0, g.score, { ms: 1100, show: vn, tick: i => ring('nac', { pitch: 1 + i * .06, vol: .6 }) }).then(() => { if (total.isConnected) Vfx.pop(total); }); box.querySelector('.btn')?.focus({ preventScroll: true });
        }
        function picturePng(title) { // Ảnh mâm quả để gửi nhóm nhà
            const out = document.createElement('canvas'), c = out.getContext('2d'); out.width = 1080; out.height = 1500;
            const paint2 = c.createRadialGradient(540, 200, 80, 540, 700, 1300); paint2.addColorStop(0, '#d3121b'); paint2.addColorStop(1, '#3d0307'); c.fillStyle = paint2; c.fillRect(0, 0, 1080, 1500);
            c.textAlign = 'center'; c.fillStyle = '#ffdf9a'; c.font = '900 62px "Phudu",sans-serif'; c.fillText(title, 540, 92, 980); c.fillStyle = '#fff3c4'; c.font = '900 150px "Phudu",sans-serif'; c.fillText(vn(g.score), 540, 238); c.font = '600 34px "Be Vietnam Pro",sans-serif'; c.fillText('lixi-may-man.web.app', 540, 1470);
            const w = 1130 * (canvas.width / canvas.height); c.drawImage(canvas, 540 - w / 2, 285, w, 1130); return out;
        }
        function ending(lost, timeUp) {
            const rank = C.rankOf(g.score), facts = `<p class="gop-so"><span>Quả to nhất <b>${C.names[g.biggest]}</b></span><span>Chuỗi dài nhất <b>x${g.bestChain}</b></span></p>`;
            let title = rank, line = '', again = 'Chơi lại', brag;
            if (mode === 'hohang') {
                const won = g.over && lost ? false : rival.g.over ? true : g.score > rival.g.score;
                title = won ? `Thắng ${rival.name}!` : `${rival.name} thắng`; line = won ? rival.lose : rival.win; again = won ? 'Đấu lại' : 'Phục thù';
                if (won) { mark('hohang'); if (!store.beaten.includes(rival.id)) { store.beaten.push(rival.id); save(); } Vfx.celebrate(3, $('.gop-giua')); }
                const next = won && C.relatives[C.relatives.findIndex(r => r.id === rival.id) + 1];
                panel(`<img class="gop-ketmat" src="art/3d/n-${rival.id}-${won ? 'ung' : 'gat'}.webp?v=tro1" alt=""><h2>${title}</h2><p class="gop-cau">“${esc(line)}”</p><p class="gop-tyso"><b>${vn(g.score)}</b> và <b>${vn(rival.g.score)}</b>${lost ? ', mâm bạn tràn trước' : rival.g.over ? ', mâm bên kia tràn trước' : ''}</p>${reward()}<div class="gop-nut">${next ? `<button class="btn btn-gold btn-lg" id="g-next">Gặp ${next.name}</button>` : ''}<button class="btn ${next ? '' : 'btn-gold btn-lg'}" id="g-again">${again}</button><button class="btn" id="g-brag">Rủ bạn vào thử</button><button class="text-button" id="g-out">Về sạp</button></div>`, q => {
                    if (next) q('#g-next').onclick = () => play({ mode: 'hohang', rival: next }); q('#g-again').onclick = () => play({ mode: 'hohang', rival: options.rival }); q('#g-out').onclick = () => close();
                    q('#g-brag').onclick = e => send(won ? `Tôi vừa thắng ${rival.name} ở trò Gộp quả. Bạn dám gặp Bà Nội không?` : `${rival.name} vừa đè bẹp tôi ở trò Gộp quả. Trả thù giúp với!`, link({ hoi: 'gopqua' }), e.currentTarget);
                }); return;
            }
            const beat = target && g.score > target.score, record = mode === 'dai' && g.score > store.best, before = store.best;
            if (mode === 'dai') { store.best = Math.max(store.best, g.score); save(); }
            if (daily) { phuc(); store.daily.tries++; store.daily.best = Math.max(store.daily.best, g.score); save(); mark('homnay'); }
            const near = [target && !beat && [target.score, target.name], !record && before && mode === 'dai' && [before, 'kỷ lục của bạn'], ...C.ranks.filter(r => r[0] > g.score).slice(-1).map(r => [r[0], `chức “${r[1]}”`])].filter(Boolean).sort((a, b) => a[0] - b[0])[0];
            if (beat || (record && before)) setTimeout(() => { if (!closed) Vfx.celebrate(3, $('.gop-ket .khung')); }, 900);
            line = beat ? `Bạn đã vượt ${esc(target.name)} (${vn(target.score)}). Gửi lại cho họ đỡ buồn.` : record && before ? `Kỷ lục mới, hơn mốc cũ ${vn(g.score - before)} điểm.` : near ? `Thiếu ${vn(near[0] - g.score + (near[1].startsWith('chức') ? 0 : 1))} điểm là chạm ${esc(near[1])}. Tức không?` : 'Không còn chức nào cao hơn để phong.';
            const canSave = mode === 'dai' && lost && !rescued, left = daily ? Math.max(0, 3 - store.daily.tries) : 1;
            brag = daily ? `Mâm hôm nay (${daily.twist.name}): tôi được ${vn(g.score)} điểm với 60 quả. Cả nước cùng một mâm, bạn thử đi.` : `Tôi gộp được ${vn(g.score)} điểm, chức “${rank}”. Vượt nổi không?`;
            panel(`<p class="gop-chuc">${esc(rank)}</p><h2 class="gop-to">${vn(g.score)}</h2><p class="gop-cau">${line}</p>${facts}${reward()}
                <div class="gop-nut">${left ? `<button class="btn btn-gold btn-lg" id="g-again">${daily ? `Thử lại (còn ${left} lượt)` : again}</button>` : '<p>Hết ba lượt hôm nay. Mai có mâm mới.</p>'}
                ${canSave ? `<button class="btn" id="g-save" ${kit.seeds < 60 ? 'disabled' : ''}>Mời Dê ăn cứu mâm (60 hạt dưa, bạn có ${vn(kit.seeds)})</button>` : ''}
                <button class="btn" id="g-brag">Thách bạn bè</button><button class="text-button" id="g-pic">Lưu ảnh mâm quả</button><button class="text-button" id="g-out">Về sạp</button></div>`, q => {
                if (left) q('#g-again').onclick = () => play({ mode, target });
                if (canSave) q('#g-save').onclick = () => { if (kit.seeds < 60) return; kit.earn(-60); rescued = true; g.rescue(); happen(g.take()); $('#gop-end').hidden = true; state = 'choi'; feel('vui', 2); canvas.focus({ preventScroll: true }); };
                q('#g-out').onclick = () => close(); q('#g-pic').onclick = () => kit.savePng(picturePng(rank), 'mam-qua-tet.png');
                q('#g-brag').onclick = async e => { const button = e.currentTarget, name = askName(q('.gop-nut'), button); if (name) send(brag, link({ hoi: 'gopqua', moc: g.score, ten: name, ...(daily ? { ngay: day() } : {}) }), button); };
            });
        }
        // Hỏi tên một lần ngay trong bảng để người nhận biết ai đang thách.
        function askName(box, button) {
            if (store.name) return store.name;
            if (!box.querySelector('form')) {
                const form = document.createElement('form'); form.className = 'gop-ten'; form.innerHTML = '<input class="input-field" maxlength="20" placeholder="Tên bạn để đối thủ nhớ mặt" aria-label="Tên bạn" required><button class="btn btn-gold">Xong</button>';
                form.onsubmit = event => { event.preventDefault(); const name = cleanName(form.firstChild.value); if (!name) return; store.name = name; save(); form.remove(); button.click(); };
                button.after(form); form.firstChild.focus();
            }
            return '';
        }
        function finalTable() {
            if (closed || state === 'bang') return; state = 'bang'; status(true);
            // Ghế đã chốt ván dùng ô h làm cờ "sẵn sàng ván nữa": 0 là chưa, 1 là rồi.
            const table = options.table, som = !!limit && elapsed() < limit - 1, dongHo = $('#gop-clock'); if (dongHo) dongHo.style.visibility = 'hidden'; table.status({ r: options.round, h: 0 });
            const choVan = () => {
                const o = $('#gop-end [data-gop-cho]'); if (!o || closed) return;
                const ghe = table.data?.ghe || {}, chu = table.host(), laChu = chu === table.seat, khach = Object.entries(ghe).filter(([i, s]) => Number(i) !== chu && s.r === options.round), du = khach.filter(([, s]) => s.o && s.h === 1).length, roi = ghe[table.seat]?.h === 1, k = `${chu}:${du}/${khach.length}:${roi}`;
                if (o.dataset.k === k) return;
                o.dataset.k = k;
                o.innerHTML = laChu ? `<button class="btn btn-gold btn-lg" data-gop-nua>Ván nữa</button>${khach.length ? `<p>Sẵn sàng ${du}/${khach.length}</p>` : ''}` : roi ? `<p>Đã sẵn sàng. Đợi ${esc(ghe[chu]?.n || 'chủ bàn')} mở ván.</p>` : '<button class="btn btn-gold btn-lg" data-gop-san>Sẵn sàng ván nữa</button><p>Về bàn chờ vẫn được chia ván.</p>';
                const nua = o.querySelector('[data-gop-nua]'); if (nua) nua.onclick = () => { nua.disabled = true; table.start().catch(() => { nua.disabled = false; App.showToast('Chờ vài giây rồi bấm lại nhé.', 'error'); }); };
                const san = o.querySelector('[data-gop-san]'); if (san) san.onclick = () => { san.disabled = true; table.status({ r: options.round, h: 1 }); choVan(); };
            };
            sanSang = choVan;
            const show = () => {
                if (closed) return;
                const rows = Object.entries(table.data?.ghe || {}).filter(([, s]) => s.r === options.round).map(([i, s]) => Number(i) === table.seat ? [i, { ...s, s: g.score, o: g.over ? 1 : 2 }] : [i, s]);
                const out = ([, s]) => s.o === 1;
                rows.sort((a, b) => out(a) - out(b) || b[1].s - a[1].s);
                const mine = rows.findIndex(r => Number(r[0]) === table.seat), bang = (a, c) => out(a) === out(c) && a[1].s === c[1].s, hang = rows.findIndex(r => bang(r, rows[mine])), hoa = rows.filter(r => bang(r, rows[mine])).length > 1, con = rows.filter(r => !out(r)); if (!show.done) { show.done = true; if (!hang) Vfx.celebrate(3, $('.gop-giua')); else ring(mine === rows.length - 1 && !hoa ? 'thua' : 'dung'); }
                const tieuDe = !hang ? (hoa ? 'Đồng hạng nhất!' : 'Bạn vô địch!') : hoa ? `Bạn đồng hạng ${hang + 1}` : `Bạn hạng ${hang + 1}`, lyDo = !som || rows.length < 2 ? '' : con.length === 1 ? `Kết thúc sớm: chỉ ${Number(con[0][0]) === table.seat ? 'bạn' : esc(con[0][1].n)} còn trụ.` : con.length ? '' : 'Kết thúc sớm: cả bàn tràn mâm.';
                panel(`<h2>${tieuDe}</h2>${lyDo ? `<p>${lyDo}</p>` : ''}<ol class="gop-hang">${rows.map((r, i) => `<li class="${i === mine ? 'toi' : ''}"><img src="${sprites[r[1].b]?.file}" alt=""><b>${esc(r[1].n)}</b><i>${vn(r[1].s)}${out(r) ? ', tràn mâm' : ''}</i></li>`).join('')}</ol>${rows.some(out) ? '<p>Ai chưa tràn mâm xếp trên người đã tràn, rồi mới so điểm.</p>' : ''}${reward()}<div class="gop-nut"><div data-gop-cho></div><button class="text-button" id="g-out">Về bàn chờ</button></div>`, q => {
                    q('#g-out').onclick = () => close(); choVan();
                });
            };
            show(); setTimeout(() => { if (state === 'bang' && !$('#gop-end').hidden) show(); }, 1800);
        }

        async function countdown() {
            const box = $('#gop-count'); await Promise.race([preload(), new Promise(r => setTimeout(r, 2500))]);
            size(); for (const text of versus ? ['3', '2', '1', 'Gộp!'] : ['Gộp!']) { if (closed) return; box.hidden = false; box.textContent = text; box.style.animation = 'none'; void box.offsetWidth; box.style.animation = ''; if (text === 'Gộp!') { ring('chieng', { pitch: 1.4, vol: .7 }); ring('dung'); Vfx.burst(box, 'sao', { n: 20, power: 420 }); } else ring('dem'); await new Promise(r => setTimeout(r, versus ? 720 : 480)); }
            if (closed) return; box.hidden = true; state = 'choi'; began = performance.now(); last = began; App.gameMusic(versus ? 'gay' : 'hoi'); canvas.focus({ preventScroll: true });
        }
        const place = event => { const box = canvas.getBoundingClientRect(); aim = Math.min(C.W, Math.max(0, (event.clientX - box.left) / box.width * C.W)); };
        const area = $('.gop-giua'); let holding = false;
        area.onpointerdown = event => { if (event.button) return; holding = true; place(event); try { area.setPointerCapture(event.pointerId); } catch { /* Không giữ được con trỏ vẫn thả được. */ } };
        area.onpointermove = event => { if (holding || event.pointerType === 'mouse') place(event); };
        area.onpointerup = event => { if (!holding) return; holding = false; place(event); dropNow(); };
        area.onpointercancel = () => { holding = false; };
        root.addEventListener('keydown', event => {
            if (event.key === 'Escape') { event.preventDefault(); raSan(); return; }
            if (event.key === 'Tab') { const all = [...root.querySelectorAll('button:not(:disabled),input,canvas')].filter(e => e.offsetParent !== null); const edge = event.shiftKey ? all[0] : all.at(-1); if (document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? all.at(-1) : all[0])?.focus(); } return; }
            if (event.target !== canvas) return;
            if (event.key === 'ArrowLeft') aim = Math.max(0, aim - 12); else if (event.key === 'ArrowRight') aim = Math.min(C.W, aim + 12); else if (event.key === ' ' || event.key === 'ArrowDown') { if (!event.repeat) dropNow(); } else return;
            event.preventDefault();
        });
        App.nutAm($('[data-gop=tieng]'));
        $('[data-gop=thoat]').onclick = () => raSan(); $('#gop-goat').onclick = () => { eat(); canvas.focus({ preventScroll: true }); };
        root.addEventListener('click', event => { const b = event.target.closest('[data-hoilan]'); if (!b || !watching()) return; const now = performance.now(); if (now - ghostAt < 7000) { tell('Từ từ, hỏi dồn quá người ta bỏ về quê.'); return; } ghostAt = now; const q = Math.floor(Math.random() * C.questions.length); options.table.hit(b.dataset.hoilan, 1, q, options.round); tell(`Bạn hỏi ${options.table.data?.ghe?.[b.dataset.hoilan]?.n || 'họ'}: “${C.questions[q][1]}”`); });
        // Nút ✕, phím Esc và vuốt lùi giữa mâm dễ lỡ tay nên hỏi lại, đang chơi một mình thì dừng đồng hồ trong lúc hỏi.
        async function raSan() {
            if (state !== 'choi' && state !== 'dem') return close();
            const dung = state === 'choi' && !versus, luc = performance.now(); if (dung) state = 'hoi';
            const ok = await App.ask(versus ? 'Đang đấu dở, thoát là tính thua. Thoát hả?' : 'Mâm đang gộp dở sẽ bỏ luôn. Thoát hả?', 'Thoát');
            if (ok) return close();
            if (dung && state === 'hoi') { state = 'choi'; began += performance.now() - luc; last = performance.now(); }
        }
        window.Lui?.lop(root, raSan);

        function close(silent) {
            if (closed) return; closed = true; cancelAnimationFrame(frame); watch.disconnect();
            if (options.table && state !== 'bang') { if (state === 'choi' || state === 'dem') g.reason = 'tran'; g.over = true; status(true); } // thoát lúc đang đấu là tính thua, như câu đã hỏi
            root.remove(); if (match === api) { match = null; document.body.classList.remove('gop-dang-choi'); if (silent) return; App.gameMusic(null); options.onClose ? options.onClose() : Hoi.open('gopqua'); }
        }
        const api = { close, onTable, round: options.round, mode, g, get state() { return state; }, rival, receive, get rows() { return options.table?.data?.ghe; } };
        match = api; size(); frame = requestAnimationFrame(loop); countdown(); if (options.table) people();
        return api;
    }

    // ---------- Sạp Gộp quả ----------
    let table = null;
    const pile = `<div class="gop-dong" aria-hidden="true">${[9, 7, 8, 5, 4, 6, 3, 2, 1].map(t => `<img src="${sprites[t].file}" class="q${t}" alt="" loading="lazy">`).join('')}<img src="art/3d/dau-cool.webp?v=gam1" class="qde" alt="" loading="lazy"></div>`;
    function lobby(stage) {
        if (table) { waiting(stage); return; }
        const p = phuc(), today = C.daily(day()), left = Math.max(0, 3 - store.daily.tries), open = Math.min(C.relatives.length - 1, store.beaten.length);
        const have = cards.filter(c => p.have[c[0]]).length, challenge = invite?.type === 'thach' ? invite : null, sameDay = challenge?.date === day();
        stage.innerHTML = `<div class="gop-sanh">
            <section class="gop-chinh">${pile}<div>
                ${challenge ? `<h2>${esc(challenge.name)} thách bạn</h2><p>Mốc phải vượt là <b>${vn(challenge.target)} điểm</b>${sameDay ? ' ở Mâm hôm nay' : ''}. Im lặng là thua.</p><button class="btn btn-gold btn-lg" id="g-thach">Nhận kèo</button>`
                : `<h2>Thả quả, gộp lộc</h2><p>Hai quả giống nhau chạm nhau thì thành quả to hơn. Từ hạt dưa gộp lên tới Dê Lộc, đừng để tràn mâm.</p><button class="btn btn-gold btn-lg" id="g-dai">Chơi ngay</button> <button class="btn btn-lg" id="g-ru">Rủ bạn chơi chung</button><p class="gop-kyluc">${store.best ? `Kỷ lục của bạn ${vn(store.best)}, chức “${C.rankOf(store.best)}”` : 'Chưa có kỷ lục. Vỡ mâm đầu tiên đi.'}</p>`}</div></section>
            <section class="khung gop-ngay"><h2>Mâm hôm nay</h2><p><b>${today.twist.name}.</b> ${today.twist.text}</p><p>Ai vào hôm nay cũng nhận đúng 60 quả theo cùng thứ tự.</p><p class="gop-kyluc">${store.daily.best ? `Cao nhất hôm nay ${vn(store.daily.best)}. ` : ''}Còn ${left} lượt.</p><button class="btn btn-gold btn-block" id="g-ngay" ${left ? '' : 'disabled'}>${left ? 'Vào mâm hôm nay' : 'Mai có mâm mới'}</button></section>
            <section class="khung gop-dau"><h2>Đấu với họ hàng</h2><p>Gộp chuỗi x3 là ném được câu hỏi sang mâm bên kia. Mâm ai tràn trước thì thua.</p><div class="gop-ho">${C.relatives.map((r, i) => `<button data-ho="${r.id}" ${i > open ? 'disabled' : ''}><img src="art/3d/n-${r.id}-${store.beaten.includes(r.id) ? 'ung' : 'hoi'}.webp?v=tro1" alt="" loading="lazy"><b>${r.name}</b><span>${i > open ? `Thắng ${C.relatives[i - 1].name} đã` : store.beaten.includes(r.id) ? 'Đã thắng' : r.title}</span></button>`).join('')}</div></section>
            <section class="khung gop-tructiep"><h2>Đấu với người thật</h2><p>Mỗi người một điện thoại, vào chung bàn bằng mã, tối đa tám người. Ai tràn mâm thì thành họ hàng, được đi hỏi người còn lại. Hết giờ thì ai chưa tràn xếp trên, rồi mới so điểm.</p>
                <label class="hoi-field">Tên bạn<input class="input-field" id="g-ten" maxlength="20" autocomplete="nickname" value="${esc(store.name)}" placeholder="Ví dụ: Tí nhà bà Tư"></label>
                <button class="btn btn-gold btn-block" id="g-mo">Mở bàn mới</button><form class="gop-vao" id="g-vao"><input class="input-field" id="g-ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn"><button class="btn">Vào bàn</button></form><p class="hoi-note">Người cùng bàn thấy tên và điểm của bạn. Điểm chỉ để vui, không đổi thành tiền.</p></section>
            <button class="gop-dai-phuc" data-hoi="nguphuc"><span class="gop-namchu">${cards.map(c => `<i class="${p.have[c[0]] ? 'co' : ''}">${c[1]}</i>`).join('')}</span><b>Săn Ngũ Phúc</b><span>${p.tickets ? `Bạn có ${p.tickets} bao chưa mở` : have === 5 ? 'Đủ năm chữ rồi, vào nhận thưởng' : `Đã có ${have} trên 5 chữ`}</span></button>
        </div>`;
        const $ = s => stage.querySelector(s);
        if (challenge) $('#g-thach').onclick = () => { const target = { score: challenge.target, name: challenge.name }; invite = null; play({ mode: sameDay && left ? 'ngay' : 'dai', target }); };
        else $('#g-dai').onclick = () => play({ mode: 'dai' });
        const ru = stage.querySelector('#g-ru'); if (ru) ru.onclick = () => { const o = stage.querySelector('.gop-tructiep'); o.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); o.querySelector('#g-ten').focus({ preventScroll: true }); };
        $('#g-ngay').onclick = () => play({ mode: 'ngay' });
        stage.querySelectorAll('[data-ho]').forEach(b => { b.onclick = () => play({ mode: 'hohang', rival: C.relatives.find(r => r.id === b.dataset.ho) }); });
        const enter = async (button, action) => {
            const name = cleanName($('#g-ten').value); if (!name) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('#g-ten').focus(); return; }
            if (stage.dataset.dangVao) { App.showToast('Đang vào bàn rồi, đợi một chút nha.'); return; }
            stage.dataset.dangVao = '1'; store.name = name; save(); const label = button.textContent; button.disabled = true; button.textContent = 'Đang kê bàn…';
            try {
                const got = await action(name);
                if (!stage.isConnected || !document.getElementById('screen-hoi').classList.contains('active') || document.getElementById('screen-hoi').dataset.view !== 'gopqua') { got.leave(); return; }
                invite = null; vaoBan(got); waiting(stage); if (table.data) changed(table.data);
            } catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); button.disabled = false; button.textContent = label; }
            finally { delete stage.dataset.dangVao; }
        };
        $('#g-mo').onclick = event => enter(event.currentTarget, name => GopBan.create(name));
        $('#g-vao').onsubmit = event => { event.preventDefault(); const code = GopBan.clean($('#g-ma').value); if (!GopBan.valid(code)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; } enter(event.target.querySelector('button'), name => GopBan.join(code, name)); };
        kit.onLeave(leaveTable);
    }
    const live = () => document.getElementById('hoi-stage');
    function vaoBan(got) { table = got; table.round = table.data ? table.data.van?.r || 0 : null; table.onChange = changed; table.onLost = lost; Moi.ngoi('gopqua', got.code); }
    Moi.them('gopqua', { ten: () => store.name, async vao(ma, ten, con) { // khách tới từ thẻ mời
        const got = await GopBan.join(ma, ten); if (!con()) { got.leave(); return; }
        store.name = ten; save(); vaoBan(got); Hoi.open('gopqua'); if (table?.data) changed(table.data);
    } });
    function leaveTable() { if (table && !match) { const old = table; table = null; Moi.roi(old.code); old.leave(); } }
    function lost() { const had = table; table = null; Moi.roi(had?.code); match?.close(true); App.gameMusic(null); had?.leave(); App.showToast('Bàn đã dọn hoặc mạng rớt. Mở bàn khác nhé.', 'error'); if (document.getElementById('screen-hoi').classList.contains('active')) Hoi.open('gopqua'); }
    function changed(data) {
        if (!table) return;
        const round = data.van?.r || 0;
        if (table.round === null) table.round = round; // Vào giữa ván thì chờ ván sau.
        if (round > table.round) {
            table.round = round;
            play({ mode: 'ban', table, round, seed: data.van.s, onClose: () => { if (table) waiting(live()); } });
            table.status({ r: round, s: 0, h: 0, b: 0, o: 0 }); return;
        }
        if (match) match.onTable?.(); else people();
    }
    let people = () => {};
    async function qr(box, text) {
        if (typeof QRCode === 'undefined') await (App._qrPromise ||= new Promise(resolve => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.crossOrigin = 'anonymous'; s.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU'; s.onload = s.onerror = resolve; document.head.append(s); }));
        if (typeof QRCode !== 'undefined' && box.isConnected) new QRCode(box, { text, width: 168, height: 168, colorDark: '#3a0d0a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); else box.hidden = true;
    }
    function waiting(stage) {
        const url = link({ hoi: 'gopqua', ban: table.code });
        stage.innerHTML = `<div class="khung gop-cho"><div class="gop-ma"><p>Mã bàn</p><b>${table.code}</b><div class="gop-qr" id="g-qr"></div><button class="btn btn-block" id="g-gui">Gửi link vào nhóm nhà</button><button type="button" class="text-button gop-them" aria-expanded="false"></button></div><div><h2>Ai đang ngồi</h2><ol class="gop-ghe" id="g-ghe"></ol><p id="g-cho" role="status"></p><button class="btn btn-gold btn-lg btn-block" id="g-batdau">Bắt đầu ván</button><button class="text-button" id="g-roi">Rời bàn</button><p class="hoi-note">Một ván hai phút rưỡi. Gộp chuỗi x3 trở lên hoặc ra quả to thì ném câu hỏi sang người khác, họ gộp sát bên thì câu hỏi tan.</p></div></div>`;
        const $ = s => stage.querySelector(s); let count = 0;
        people = () => {
            if (!table?.data || !$('#g-ghe')) return;
            const seats = table.data.ghe || {}, host = table.host(), names = Object.entries(seats);
            if (names.length > count && count) ring('dung'); count = names.length;
            $('#g-ghe').innerHTML = Array.from({ length: 8 }, (_, i) => seats[i] ? `<li class="co"><img src="${sprites[i + 1].file}" alt=""><b>${esc(seats[i].n)}</b><span>${i === table.seat ? 'Bạn' : ''}${i === host ? (i === table.seat ? ', chủ bàn' : 'Chủ bàn') : ''}</span></li>` : '<li><span>Ghế trống</span></li>').join('');
            const busy = table.data.van && names.some(([i, s]) => Number(i) !== table.seat && s.r === table.data.van.r && !s.o);
            ChoiBan.dongNguoi(stage.querySelector('.gop-cho'), seats, host === table.seat, table.seat);
            $('#g-batdau').hidden = host !== table.seat; $('#g-batdau').disabled = names.length < 2 || !!busy;
            $('#g-cho').textContent = busy ? 'Bàn đang dở ván. Ván sau bạn vào chung.' : names.length < 2 ? 'Cần ít nhất hai người. Gửi link rủ thêm đi.' : host === table.seat ? 'Đông rồi đó, bắt đầu thôi.' : `Chờ ${seats[host]?.n || 'chủ bàn'} bắt đầu.`;
        };
        people(); qr($('#g-qr'), url);
        $('#g-gui').onclick = event => send(`Vào bàn Gộp quả ${table.code} đấu với ${store.name || 'mình'}. Ai tràn mâm thì rửa chén.`, url, event.currentTarget);
        $('#g-batdau').onclick = async event => { const b = event.currentTarget; b.disabled = true; try { await table.start(); } catch { App.showToast('Chưa bắt đầu được. Đợi vài giây rồi thử lại.', 'error'); people(); } };
        $('#g-roi').onclick = () => { leaveTable(); lobby(stage); }; kit.onLeave(leaveTable);
    }

    // Đủ một bộ thì được bức tranh Ngũ Phúc có thầy viết chữ, để lưu và khoe.
    async function tranhPhuc(stage, moi) {
        const hop = stage.querySelector('.gop-tranh'); if (!hop) return;
        hop.hidden = false;
        const canvas = hop.querySelector('canvas'), c = canvas.getContext('2d'), nut = [...hop.querySelectorAll('button')], W = canvas.width, H = canvas.height;
        const bo = phuc().sets, cua = store.name ? ` của ${store.name}` : '';
        nut.forEach(b => { b.disabled = true; });
        await Promise.all([ChuBut.nap(), document.fonts.load('900 44px "Phudu"', 'NHÀ CÓ PHÚC'), document.fonts.load('700 56px "Charm"', 'Phú Quý Thọ'), document.fonts.load('500 30px "Be Vietnam Pro"', 'Tiền ạ')]).catch(() => {});
        if (!canvas.isConnected) return;
        const nen = document.createElement('canvas'), muc = document.createElement('canvas'); nen.width = muc.width = W; nen.height = muc.height = H;
        const n = nen.getContext('2d'), o = ChuBut.lien(n, W, H, 'dieu'), giua = o.x + o.w / 2;
        n.save(); n.globalCompositeOperation = 'destination-over'; n.fillStyle = '#fdf0d5'; n.fillRect(0, 0, W, H); n.restore(); // ảnh gửi đi không bị viền đen
        n.textAlign = 'center'; n.fillStyle = '#ffd77a'; n.font = '900 44px "Phudu", sans-serif'; n.fillText('NHÀ CÓ PHÚC', giua, o.y + 70);
        cards.forEach(([, chu, loi], i) => {
            const y = o.y + 452 + i * 94;
            n.textAlign = 'left'; n.fillStyle = '#ffd45e'; n.font = '700 56px "Charm", cursive'; n.fillText(chu, o.x + 44, y);
            n.fillStyle = '#fff4da'; n.font = '500 30px "Be Vietnam Pro", sans-serif'; n.fillText(loi, o.x + 214, y - 8, o.w - 240);
        });
        n.textAlign = 'center'; n.fillStyle = '#f5cf6b'; n.font = '600 30px "Be Vietnam Pro", sans-serif';
        n.fillText(`Bộ Ngũ Phúc thứ ${bo}${cua}  ·  Đinh Mùi 2027`, giua, o.y + o.h - 36, o.w - 60);
        const chong = but => { c.clearRect(0, 0, W, H); c.drawImage(nen, 0, 0); ChuBut.inMuc(c, muc); if (but) ChuBut.veBut(c, but.x, but.y, Math.sin(but.x / 37) * .07, 1, 1.15); };
        const ngay = !moi || kit.calm();
        const viet = ChuBut.viet(muc, ChuBut.xep('Ngũ Phúc', { x: o.x + 40, y: o.y + 96, w: o.w - 80, h: 260 }), { ms: 2200, moi: chong, ngay, mau: 'vang' });
        canvas.onclick = () => viet.ngay();
        if (!await viet.xong || !canvas.isConnected) return;
        ChuBut.trien(c, o.x + o.w - 82, o.y + 364, 84, 'Phúc', { nen: '#ffd25a', net: '#8a0410' });
        canvas.setAttribute('aria-label', `Tranh Ngũ Phúc: ${cards.map(x => x[1]).join(', ')}. Bộ thứ ${bo}${cua}.`);
        canvas.onclick = null; nut.forEach(b => { b.disabled = false; });
        nut[0].onclick = () => kit.savePng(canvas, 'ngu-phuc.png');
        nut[1].onclick = () => Que.khoe(nut[1], canvas, 'ngu-phuc.png', `Nhà mình gom đủ Phú, Quý, Thọ, Khang, Ninh rồi. Cả nhà săn thử coi.`);
    }

    // ---------- Sạp Săn Ngũ Phúc ----------
    function nguphuc(stage) {
        const p = phuc(), left = kit.daysTo('2027-02-06'); // tới mùng 1, khớp ô lịch ngoài trang chủ
        let gift = '';
        if (invite?.type === 'tang') {
            const card = cards.find(c => c[0] === invite.card), again = p.gifts.includes(invite.number), own = p.sent.includes(invite.number), many = p.gifted >= 3, ok = !again && !own && !many;
            if (ok) { p.gifts = [...p.gifts, invite.number].slice(-200); p.gifted++; p.have[card[0]] = (p.have[card[0]] || 0) + 1; save(); kit.sound('win'); }
            gift = `<p class="gop-qua" role="status">${own ? 'Link này để tặng người khác, tự nhận là ăn gian nha.' : again ? 'Chữ này bạn nhận rồi.' : many ? 'Hôm nay bạn nhận đủ ba chữ tặng rồi, mai mở lại link nhé.' : `${esc(invite.name)} tặng bạn chữ <b>${card[1]}</b>. Nhớ cảm ơn người ta.`}</p>`;
            invite = null;
        }
        const full = cards.every(c => p.have[c[0]] > 0);
        const soon = left > 0 ? `Còn ${left} ngày tới Tết.` : 'Năm mới rồi, vẫn mở bao tiếp được.';
        stage.innerHTML = `<div class="gop-phuc">${gift}
            <p class="hoi-lead">Gom đủ Phú, Quý, Thọ, Khang, Ninh để đổi một mâm mới cho trò Gộp quả. Mỗi ngày vào là có một bao, làm việc hôm nay thì thêm bao. ${soon}</p><p class="hoi-lead"><b>${full ? 'Đủ năm chữ rồi, đổi thưởng được ngay.' : `Bạn có ${cards.filter(c => p.have[c[0]] > 0).length}/5 chữ, còn thiếu ${cards.filter(c => !(p.have[c[0]] > 0)).map(c => c[1]).join(', ')}.`}</b></p>
            ${p.sets ? `<section class="khung gop-tranh" hidden><canvas width="900" height="1200" role="img"></canvas><div class="que-nut"><button type="button" class="btn btn-gold">Lưu ảnh</button><button type="button" class="btn">Khoe cả nhà</button></div></section><button type="button" class="btn gop-xemtranh">Xem tranh Ngũ Phúc của bạn</button>` : ''}
            <div class="gop-the">${cards.map(c => { const n = p.have[c[0]] || 0; return `<figure class="gop-chu ${n ? 'co' : ''}" data-chu="${c[0]}"><b>${c[1]}</b><figcaption>${n ? c[2] : 'Chưa có'}</figcaption>${n > 1 ? `<i>x${n}</i><button class="btn btn-sm" data-tang="${c[0]}">Tặng bạn 1 chữ</button>` : ''}</figure>`; }).join('')}</div>
            <div class="gop-hai"><section class="khung gop-bao">${full ? `<h2>Ngũ Phúc lâm môn!</h2><p>Đủ năm chữ. Đổi lấy <b>${p.sets + 1 < skins.length ? skins[p.sets + 1][1] : '200 hạt dưa'}</b>.</p><button class="btn btn-gold btn-lg" id="g-doi">Đổi thưởng</button>` : ''}
                <button class="gop-xe" id="g-xe" ${p.tickets ? '' : 'disabled'} aria-label="Mở bao"><img src="art/3d/bao-${p.tickets % 4}.webp?v=gam1" alt=""></button><p id="g-ra" role="status">${p.tickets ? `Còn ${p.tickets} bao. Chạm để xé.` : 'Hết bao. Làm việc hôm nay để có thêm.'}</p><p class="hoi-note">Năm chữ ra đều như nhau. Trùng ba bao liền thì bao sau chắc chắn là chữ còn thiếu.</p></section>
            <section class="khung"><h2>Việc hôm nay</h2><ul class="gop-viecs">${p.quests.map(id => `<li class="${p.done.includes(id) ? 'xong' : ''}"><b>${quests[id][0]}</b><span>${p.done.includes(id) ? 'Xong, đã nhận bao' : `${p.count[id] || 0} trên ${quests[id][1]}`}</span></li>`).join('')}</ul><p>${p.streak > 1 ? `Bạn vào ${p.streak} ngày liền. ` : ''}Đủ năm ngày liền thì thêm một bao.</p><button class="btn btn-gold btn-block" data-hoi="gopqua">Đi gộp quả</button></section></div>
            <section class="khung"><h2>Mâm của bạn</h2><div class="gop-mams">${skins.map(([id, name], i) => `<button data-mam="${id}" class="mam-${id}" aria-pressed="${store.skin === id}" ${i > p.sets ? 'disabled' : ''}><i></i><b>${name}</b><span>${i > p.sets ? `Cần ${i} bộ Ngũ Phúc` : store.skin === id ? 'Đang dùng' : 'Chọn'}</span></button>`).join('')}</div></section></div>`;
        const $ = s => stage.querySelector(s);
        const viec = p.quests.find(id => !p.done.includes(id));
        if (!full && !p.tickets && viec) $('#g-ra').insertAdjacentHTML('afterend', `<p class="gop-ke">Việc kế tiếp: <b>${quests[viec][0]}</b> (${p.count[viec] || 0} trên ${quests[viec][1]}).</p><button class="btn btn-gold" data-hoi="${viec === 'sap' ? 'hub' : 'gopqua'}">${viec === 'sap' ? 'Đi ghé sạp' : 'Làm ngay'}</button>`);
        const nutMo = chu => { if (p.tickets) $('#g-ra').insertAdjacentHTML('afterend', `<button class="btn btn-gold gop-mo">${chu}</button>`); const n = $('.gop-mo'); if (n) n.onclick = () => { n.disabled = true; $('#g-xe').click(); }; };
        nutMo('Mở 1 bao');
        $('#g-xe').onclick = async () => {
            if ($('#g-xe').classList.contains('xe')) return; const got = draw(); if (!got) return;
            $('#g-xe').classList.add('xe'); kit.sound('tear'); Vfx.burst($('#g-xe'), 'manh', { n: 14, colour: '#e5202a' }); ring('len', { pitch: 2.2, vol: .5 }); await kit.wait(kit.calm() ? 50 : 620); buzz(30);
            nguphuc(stage); const chu = $(`[data-chu=${got.card[0]}]`); chu.classList.add('moi'); Vfx.celebrate(got.fresh ? 3 : 1, chu); $('#g-ra').innerHTML = `<b>${got.fresh ? `Chữ ${got.card[1]} mới tinh!` : `Lại chữ ${got.card[1]}. Đem tặng bạn được đó.`}</b> ${p.tickets ? `Còn ${p.tickets} bao.` : 'Hết bao rồi.'}`; stage.querySelector('.gop-mo')?.replaceWith(); if (p.tickets) { $('#g-ra').insertAdjacentHTML('afterend', '<button class="btn btn-gold gop-mo">Mở tiếp 1 bao</button>'); $('.gop-mo').onclick = () => $('#g-xe').click(); } $('#g-xe').focus({ preventScroll: true });
        };
        if (full) $('#g-doi').onclick = () => { cards.forEach(c => { p.have[c[0]]--; }); p.sets++; p.dry = 0; const skin = skins[p.sets]; if (skin) store.skin = skin[0]; else kit.earn(200); save(); nguphuc(stage); Vfx.celebrate(4); App.showToast(skin ? `Đã đổi được ${skin[1]}. Vào Gộp quả ngắm thử.` : 'Cộng 200 hạt dưa.', 'success'); moTranh(true); };
        function moTranh(moi) { const nut = $('.gop-xemtranh'); if (!nut) return; nut.hidden = true; tranhPhuc(stage, moi); $('.gop-tranh').scrollIntoView({ block: 'center', behavior: kit.calm() ? 'auto' : 'smooth' }); }
        if ($('.gop-xemtranh')) $('.gop-xemtranh').onclick = () => moTranh(false);
        stage.querySelectorAll('[data-mam]').forEach(b => { b.onclick = () => { store.skin = b.dataset.mam; save(); nguphuc(stage); stage.querySelector(`[data-mam=${store.skin}]`).focus({ preventScroll: true }); }; });
        stage.querySelectorAll('[data-tang]').forEach(b => { b.onclick = async () => {
            const id = b.dataset.tang, card = cards.find(c => c[0] === id), number = [...crypto.getRandomValues(new Uint8Array(8))].map(n => (n % 36).toString(36)).join('');
            if (await send(`Tặng bạn chữ ${card[1]} trong bộ Ngũ Phúc. Mở link là nhận.`, link({ hoi: 'nguphuc', tang: id, so: number, ...(store.name ? { ten: store.name } : {}) }), b)) { p.have[id]--; p.sent = [...p.sent, number].slice(-200); save(); kit.wait(1600).then(() => nguphuc(stage)); }
        }; });
    }

    const banner = () => `<div class="gop-bien"><button class="gop-bien-chinh" data-hoi="gopqua">${pile}<strong>Gộp quả</strong><span>Trò mới, dính như bánh chưng. Chơi một mình, đấu họ hàng, hoặc rủ cả nhà vào chung bàn.</span></button><button class="gop-bien-phu" data-hoi="nguphuc"><img src="art/3d/bao-0.webp?v=gam1" alt="" loading="lazy"><strong>Săn Ngũ Phúc</strong><span>${phuc().tickets ? `Có ${phuc().tickets} bao chưa mở` : 'Mỗi ngày một bao, đủ năm chữ đổi mâm'}</span></button></div>`;
    Hoi.add('gopqua', 'Gộp quả', lobby, banner);
    Hoi.add('nguphuc', 'Săn Ngũ Phúc', nguphuc);
    document.addEventListener('hoi:mo', event => { if (!['hub', 'gopqua', 'nguphuc', 'boclich'].includes(event.detail)) { const p = phuc(); p.seen = p.seenDay === p.day ? p.seen || [] : []; p.seenDay = p.day; if (!p.seen.includes(event.detail)) { p.seen.push(event.detail); mark('sap'); save(); } } });
    return { play, get match() { return match; }, get table() { return table; }, store };
})();
