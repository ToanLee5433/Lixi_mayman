// Bàn bài trực tiếp cho Tiến lên miền Nam và Lá Cuối ở Realtime Database, và ván chơi với máy.
// baiBan/{mã}: phần cả bàn đều đọc được. baiKin/{mã}: các lớp xáo, không ai đọc được cả lớp.
// Mỗi người góp một lớp xáo kín trước khi biết vị trí nào là lá gì. Quy tắc máy chủ chỉ mở đúng
// những ô dẫn tới bài của người hỏi, nên không điện thoại nào, kể cả chủ bàn, biết bài người khác.
const BaiBan = (() => {
    const B = BaiCore, TURN = 25000, seatsMax = 6;
    const relatives = [['co', 'Cô Út', .5], ['chu', 'Chú Ba', .7], ['bac', 'Bác Cả', .85], ['ba', 'Bà Nội', 1], ['di', 'Dì Sáu', .6]]; // thêm người thì thêm cuối, ván hôm nay gọi theo số thứ tự
    const relative = name => relatives.find(r => r[1] === name);
    const faces = ['ti', 'na', 'hai', 'tu'], faceAt = m => faces[m] || null; // Nhân vật người chơi tự chọn
    // Hai người trùng tên thì gắn số ghế vào sau, cả bàn thấy giống nhau dù mỗi máy xoay bàn một kiểu.
    function labels(people) { // [[ghế, tên], …] → tên để hiện, cùng thứ tự
        const key = n => String(n).toLocaleLowerCase('vi'), seen = {};
        people.forEach(([, n]) => { seen[key(n)] = (seen[key(n)] || 0) + 1; });
        return people.map(([i, n]) => seen[key(n)] > 1 ? `${[...String(n)].slice(0, 10).join('').trim()} · ghế ${Number(i) + 1}` : n);
    }
    const denied = error => /permission/i.test(error?.code || error?.message || '');
    const stamp = () => firebase.database.ServerValue.TIMESTAMP;
    // Dãy số dài bị che để không ai lỡ gửi số tài khoản, số điện thoại vào bàn.
    const tidy = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\d[\d .-]{6,}\d/g, '•••').replace(/\s+/g, ' ').trim().slice(0, 100);
    const newCode = () => { const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from({ length: 6 }, () => letters[B.below(24)]).join(''); };
    const pause = () => 650 + Math.random() * 850;
    const turnKey = s => s.turn < 0 ? 'x' : String(s.turn);

    // Việc máy phải làm cho một ghế ở trạng thái này. forced: người thật, chỉ làm hộ các bước không cần nghĩ.
    function decide(id, S, g, hand, skill, forced) {
        const G = B.games[id];
        if (g === 'm') return S.phase === 'mo' && hand.length ? { k: 'mo', c: [hand[0]] } : null;
        const automatic = S.phase === 'cho3' || S.phase === 'lat' || S.owe?.[g] > 0 || (id === 'tienlen' && S.phase === 'choi' && !S.played[g] && G.instant(hand));
        return forced && !automatic ? null : G.bot(S, g, hand, skill);
    }

    // ==================== CHƠI VỚI MÁY, KHÔNG CẦN MẠNG ====================
    // Ván bài hôm nay: ngày nào cũng một bộ bài chung cho mọi người, đấu ba họ hàng đánh hết sức.
    const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, dayCrew = [1, 2, 3];
    function dayOrder(key) {
        let seed = 2166136261; for (const ch of 'tienlen' + key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
        const random = () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
        for (;;) {
            const list = Array.from({ length: 52 }, (_, i) => i); for (let i = 51; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
            const hands = [[], [], [], []]; Object.entries(B.owners('tienlen', 4)).forEach(([pos, g]) => hands[g].push(list[Number(pos)]));
            if (!hands.some(h => B.TienLen.instant(h))) return { order: list, hands }; // Tới trắng ngay thì mất vui
        }
    }
    function dayPar(key) { // Bà Nội ngồi đúng ghế bạn, cầm đúng bài đó thì được mấy điểm
        let S = B.TienLen.create({ n: 4, dau: -1 }), hands = dayOrder(key).hands;
        for (let k = 0; S.phase !== 'het' && k < 900; k++) for (let g = 0; g < 4; g++) { const move = B.TienLen.bot(S, g, hands[g], 1); if (!move) continue; S = B.play('tienlen', S, { ...move, g }).s; hands = hands.map(h => h.filter(c => !S.used[c])); break; }
        return { score: S.score[0], place: S.rank.indexOf(0) };
    }

    function solo(id, { name = 'Bạn', chong = true, rivals = 3, ngay = null, mat = 0 } = {}) {
        const G = B.games[id], table = { id, local: true, me: 0, seat: 0, auto: false, hands: {}, total: [], round: 0, S: null, onMove: null, onChange: null };
        let timers = [], closed = false, last = -1, crew = ngay ? dayCrew.map(i => relatives[i]) : [];
        const later = (fn, ms) => timers.push(setTimeout(fn, ms));
        table.seats = () => labels([name, ...crew.map(r => r[1])].map((n, i) => [i, n])).map((n, i) => ({ n, face: i ? crew[i - 1][0] : faceAt(mat), bot: i > 0, off: false, total: (table.total[i] || 0) + (table.S?.phase === 'het' ? table.S.score[i] : 0) }));
        table.remaining = () => null;
        table.start = () => {
            timers.forEach(clearTimeout); timers = [];
            if (table.S?.phase === 'het') { table.total = table.seats().map(s => s.total); last = table.S.rank[0]; }
            if (!crew.length) crew = B.shuffled(relatives.length).slice(0, rivals).map(i => relatives[i]);
            const n = crew.length + 1, map = B.owners(id, n);
            let order; do order = B.shuffled(G.cards); while (id === 'lacuoi' && G.badStart(order[n * G.deal]));
            table.ngay = ngay && !table.round ? ngay : null; if (table.ngay) order = dayOrder(ngay).order;
            table.order = order; table.hands = {}; table.round++;
            Object.entries(map).forEach(([pos, g]) => { (table.hands[g] ||= []).push(order[Number(pos)]); });
            table.S = G.create({ n, dau: last >= 0 ? last : id === 'tienlen' && n === 4 ? -1 : B.below(n), chong: chong && !table.ngay });
            table.onStart?.(); act(1700);
        };
        table.push = async (g, move) => {
            const m = { ...move, g }, got = B.play(id, table.S, m); if (!got.ok || closed) return false;
            timers.forEach(clearTimeout); timers = [];
            if (move.k === 'rut') table.hands[g].push(...table.order.slice(move.tu, move.den));
            table.hands[g] = table.hands[g].filter(card => !got.s.used[card]);
            table.S = got.s; table.onMove?.({ m, events: got.events, S: got.s }); act(); return true;
        };
        function act(wait = 0) {
            const S = table.S; if (S.phase === 'het') return;
            for (const key of Object.keys(table.hands)) {
                const g = key === 'm' ? key : Number(key), mine = g === 0 && !table.auto, move = decide(id, S, g, table.hands[key], table.ngay ? 1 : crew[g - 1]?.[2] ?? 1, mine);
                if (move) { later(() => { if (table.S === S) table.push(g, move); }, wait + (mine || g === 'm' ? 350 : S.phase === 'lat' ? 500 : pause())); if (S.turn === g || g === 'm') break; }
            }
            if (S.vul >= 0) { const g = [1, 2, 3, 4, 5].find(i => i < S.n && i !== S.vul && !S.dead.includes(i)); if (g && Math.random() < .55) later(() => { if (table.S === S) table.push(g, { k: 'bat', d: S.vul }); }, 750 + Math.random() * 500); }
        }
        table.resume = () => { table.auto = false; };
        table.setAuto = on => { table.auto = on; if (on) act(); else { timers.forEach(clearTimeout); timers = []; act(); } };
        table.leave = async () => { closed = true; timers.forEach(clearTimeout); };
        return table;
    }

    // ==================== BÀN TRỰC TIẾP ====================
    async function signIn() {
        await RoomService.connect();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.uid;
    }
    // Mỗi bàn giữ một chỗ nối, rời bàn hay vào không được thì nhả.
    async function seatAt(table, work) {
        const release = await RoomService.hold();
        table.release = release;
        try { await work(); return table; } catch (error) { release(); throw error; }
    }
    function open(code, uid, name, mat = 0) {
        const ref = db.ref('baiBan/' + code), van = ref.child('van'), kin = db.ref('baiKin/' + code), online = db.ref('.info/connected'), drift = db.ref('.info/serverTimeOffset');
        const table = { code, uid, seat: -1, data: null, id: 'tienlen', S: null, me: -1, hands: {}, auto: false, stage: 'cho', round: 0, connected: false, onChange: null, onMove: null, onStart: null, onLost: null };
        let offset = 0, closed = false, writing = 0, begun = null, applied = 0, cache = new Map(), chain = Promise.resolve(), timers = new Map(), ticker, misses = 0, sitting = false, seated = false, reclaim = true, first = true, xongAt = 0, taking = false, layers = 0, failed = false;
        const now = () => Date.now() + offset, V = () => (table.data?.van?.cho ? table.data.van : undefined), // Lệnh ghi bị từ chối có thể để lại một ván dở dang trong máy
            ghe = i => table.data?.ghe?.[i], G = () => B.games[table.id];
        const offline = i => { const s = ghe(i); return !s || (s.on === false && s.t < now() - 7000); };
        const isDriver = () => table.data?.lai === String(table.seat);
        const mine = s => V()?.quyen?.[s] === uid;

        // ---------- Ghế ngồi và kết nối ----------
        const person = () => ({ u: uid, n: name, on: true, t: stamp(), m: mat });
        async function take(i) {
            if (closed) return; // đã rời bàn thì không ngồi lại
            const spot = ref.child('ghe/' + i);
            await spot.set(person());
            if (closed) return spot.remove().catch(() => {}); // rời đúng lúc đang ghi: dọn ngay
            await spot.onDisconnect().update({ on: false, t: stamp() });
            table.seat = i;
        }
        async function sit() { // Bị từ chối chưa chắc là hết ghế: đọc lại, còn ghế thì thử thêm một lượt rồi mới báo chưa nối được.
            for (let attempt = 0; ; attempt++) {
            const [people, playing] = (await Promise.all(['ghe', 'van'].map(part => ref.child(part).get()))).map(x => x.val() || {});
            const all = Array.from({ length: seatsMax }, (_, i) => i), old = all.find(i => people[i]?.u === uid);
            const inPlay = playing.b && !playing.het ? Object.values(playing.cho).map(Number) : [];
            const free = all.filter(i => !people[i] || (people[i].on === false && people[i].t < now() - 61000)).sort((a, b) => inPlay.includes(b) - inPlay.includes(a) || !!people[a] - !!people[b] || a - b);
            const tryOrder = old === undefined ? free : [old, ...free];
            if (!tryOrder.length) throw new Error('Bàn hết ghế rồi, đủ sáu người. Rủ nhau mở bàn khác nhé.');
            if (attempt > 1) throw new Error('Chưa kết nối được với bàn. Thử lại nhé.');
            for (const i of tryOrder) try { await take(i); return; } catch (error) { if (!denied(error)) throw error; }
            }
        }
        // Chỉ ngồi lại sau một lần rớt mạng thật: lần báo "đã nối" đầu tiên là lúc vừa ngồi xong.
        let rot = false;
        const back = async snap => {
            table.connected = !!snap.val(); if (closed) return;
            if (!table.connected) rot = true;
            if (!table.connected || !rot || !seated || sitting) { table.onChange?.(); return; }
            rot = false; sitting = true;
            try { await sit(); reclaim = true; sync(); } catch { if (!closed) table.onLost?.(); } finally { sitting = false; }
        };
        const listen = snap => { table.data = snap.val(); if (!closed) sync(); };
        function watch() { seated = true; drift.on('value', s => { offset = s.val() || 0; }); online.on('value', back); ref.on('value', listen); ticker = setInterval(tick, 1000); }

        // ---------- Đồng bộ ván ----------
        // Người này có thật chơi ván đang bày không: được chia từ đầu, hoặc vào giữa ván rồi nhận ghế. Tới trắng thì đã định
        // từ lúc chia bài, nên người vào sau không tính. Ai ngồi vào ghế máy khi ván đã xong chỉ xem, chờ ván sau.
        const trang = () => !!table.S.win && !table.S.win.startsWith('Hết');
        const daChoi = (v, s, u, n) => (Object.values(v.lop || {}).includes(u) && v.ten[s] === n) || (v.quyen[s] === u && !trang());
        const dungNgoai = v => { if (table.me >= 0 && table.S.phase === 'het' && !daChoi(v, table.me, uid, name)) table.me = -1; };
        const moveOf = raw => ({ k: raw.k, g: raw.g === 'm' ? 'm' : Number(raw.g), s: raw.s === 'x' ? -1 : Number(raw.s), ...(raw.c ? { c: Object.keys(raw.c).map(Number) } : {}), ...(raw.x !== undefined ? { x: raw.x } : {}), ...(raw.h ? { h: 1 } : {}), ...(raw.d !== undefined ? { d: raw.d } : {}), ...(raw.tu ? { tu: Number(raw.tu), den: Number(raw.den) } : {}) });
        function sync() {
            if (closed || writing) return; // Chờ máy chủ nhận hoặc từ chối xong mới tính tiếp.
            if (!table.data?.luat || !table.data.ghe) { if (!sitting) table.onLost?.(); return; }
            const v = V();
            if (!v?.cho) { table.stage = 'cho'; table.id = table.data.luat.g; table.onChange?.(); return; }
            if (v.b !== begun && !begin(v)) return;
            if (v.xong) {
                if (table.stage === 'xao') { table.stage = 'choi'; table.onStart?.(); }
                const catching = first; first = false;
                for (let raw; (raw = v.nuoc?.[applied + 1]);) {
                    const m = moveOf(raw), got = B.play(table.id, table.S, m); applied++; table.S = got.s;
                    if (m.k === 'trang' && got.ok) table.trang = m.c; // người vào sau không thấy diễn, vẫn xem được bài tới trắng
                    dungNgoai(v);
                    if (m.g === table.me && ['danh', 'bo', 'rut'].includes(m.k) && !table.auto && !m.auto) table.touched = applied;
                    if (!catching) table.onMove?.({ m, events: got.events, S: got.s });
                }
                dungNgoai(v);
                if (table.me >= 0 && !mine(table.me)) { if (reclaim) grab(table.me); else table.auto = true; }
                reclaim = false; loadHands();
            }
            table.onChange?.();
        }
        function begin(v) {
            const seat = String(table.seat), late = first;
            begun = v.b; applied = 0; cache = new Map(); timers.forEach(clearTimeout); timers.clear(); misses = 0; xongAt = 0;
            table.id = v.g; table.hands = {}; table.auto = false; table.trang = null; if (table.S?.phase !== 'mo') table.round++; table.stage = 'xao';
            const found = Object.entries(v.cho).find(([, i]) => i === seat); table.me = found ? Number(found[0]) : -1;
            table.S = G().create({ n: v.n, dau: v.dau, chong: v.c !== false });
            const lop = Object.values(v.lop || {}), k = lop.indexOf(uid);
            if (table.me >= 0 && !late) { // Tự kiểm tra chủ bàn có chia đúng cách không. Có lớp xáo của mình thì không ai soi được bài mình.
                const plan = B.owners(v.g, v.n), fair = k >= 0 && mine(table.me) && Object.keys(plan).length === Object.keys(v.chu).length && Object.entries(plan).every(([pos, g]) => v.chu[pos] === g);
                if (!fair) { table.onLost?.('Chủ bàn chia bài không đúng cách nên mình rời bàn cho an toàn.'); return false; }
            }
            if (k >= 0 && !v.xong) { const layer = B.layer(G().cards); layers++; kin.child(String(k)).set({ b: v.b, ...layer }).catch(() => {}).then(() => { layers--; seal(); }); }
            return true;
        }
        const seal = () => { const v = V(); if (!v || v.xong || closed) return Promise.resolve(); xongAt = Date.now(); return van.update({ xong: true, moc: { n: 0, t: stamp(), k: v.moc.k } }).catch(() => {}); };

        // ---------- Mở bài: lần theo từng lớp xáo, máy chủ chỉ cho đọc ô của mình ----------
        async function look(pos, b) {
            if (cache.has(pos)) return cache.get(pos);
            const v = V(); let at = pos;
            for (let k = 0; k < v.k; k++) { at = (await kin.child(`${k}/p/${at}`).get()).val(); if (typeof at !== 'string') throw new Error('missing card'); }
            const card = Number(at); if (b === begun) cache.set(pos, card);
            return card;
        }
        async function loadHands() {
            const v = V(), b = begun, seats = Object.keys(v.quyen).filter(mine); let changed = false;
            await Promise.all(seats.map(async s => {
                const spots = Object.keys(v.chu).filter(pos => v.chu[pos] === s);
                try { const cards = await Promise.all(spots.map(pos => look(pos, b))); if (b === begun && !closed) { table.hands[s] = cards.filter(c => !table.S.used[c]); changed = true; } } catch { /* Mất mạng giữa chừng, lần đồng bộ sau đọc lại. */ }
            }));
            if (!changed || b !== begun || closed) return;
            for (const s of Object.keys(table.hands)) if (!mine(s)) delete table.hands[s];
            table.onChange?.(); act();
        }

        // ---------- Gửi nước đi ----------
        function push(g, move) {
            const run = async () => {
                if (closed || !table.S || !V()?.xong || !mine(String(g))) return false;
                const m = { ...move, g }, got = B.play(table.id, table.S, m); if (!got.ok) return false;
                const n = applied + 1, s = turnKey(got.s), raw = { n, g: String(g), k: move.k, s, t: stamp() }, change = {};
                if (move.c) raw.c = Object.fromEntries(move.c.map(card => [B.pad(card), true]));
                for (const key of ['x', 'd']) if (move[key] !== undefined) raw[key] = move[key];
                if (move.h) raw.h = 1;
                if (move.k === 'rut') { raw.tu = B.pad(move.tu); raw.den = B.pad(move.den); for (let i = move.tu; i < move.den; i++) change['chu/' + B.pad(i)] = String(g); }
                change['nuoc/' + n] = raw; change.moc = { n, t: stamp(), k: s };
                writing++;
                try { await van.update(change); return true; } catch { return false; } finally { writing--; sync(); }
            };
            return (chain = chain.then(run, run));
        }
        async function grab(s) { if (taking) return; taking = true; try { await van.child('quyen/' + s).set(uid); } catch { /* Người kia đã trở lại. */ } finally { taking = false; } }

        // Ghế nào máy này đang giữ (của mình, của máy, của người vắng) thì hẹn giờ đi hộ.
        function act() {
            const S = table.S, step = applied, v = V(); if (!S || !v?.xong || S.phase === 'het') return;
            const plan = (key, fn, ms) => { key = step + ':' + key; if (!timers.has(key)) timers.set(key, setTimeout(async () => { if (!closed && applied === step && begun === v.b && await fn() === false) { timers.delete(key); failed = true; } }, ms)); }; // Gửi hỏng thì nhịp giây sau đi lại
            for (const [s, hand] of Object.entries(table.hands)) {
                const g = s === 'm' ? s : Number(s), self = g === table.me && !table.auto; if (g !== 'm' && hand.length !== S.counts[g]) continue;
                if (g === 'm' && S.phase === 'mo' && G().badStart(hand[0])) { plan('lai', redeal, 200); continue; }
                const move = decide(table.id, S, g, hand, relative(v.ten[s])?.[2] ?? .9, self);
                if (move) plan(s, () => (g !== table.me || table.auto || self ? push(g, move) : true), self || g === 'm' ? 300 : S.phase === 'lat' ? 450 : pause());
            }
            const catcher = Object.keys(table.hands).map(Number).find(g => g >= 0 && g !== table.me && g !== S.vul && !S.dead.includes(g));
            if (S.vul >= 0 && catcher !== undefined && Math.random() < .5) plan('bat', () => push(catcher, { k: 'bat', d: S.vul }), 1900 + Math.random() * 900);
            for (const key of timers.keys()) if (Number(key.split(':')[0]) < step) { clearTimeout(timers.get(key)); timers.delete(key); }
        }

        // ---------- Mỗi giây: hết giờ, người vắng, chủ bàn vắng ----------
        function tick() {
            const v = V(); if (closed || !table.data || !table.connected || writing) return;
            const seats = Object.entries(table.data.ghe || {}).filter(([i]) => !offline(i)).map(([i]) => Number(i)), order = seats.indexOf(table.seat), driver = Number(table.data.lai);
            if (!isDriver() && order >= 0) {
                const gone = !ghe(driver) || ghe(driver).on === false, stale = v && !v.het && v.moc.t < now() - 46000 - order * 2000;
                table.waitLai = gone || stale ? (table.waitLai || 0) + 1 : 0;
                if (stale || table.waitLai > 1 + order * 2) { table.waitLai = 0; ref.child('lai').set(String(table.seat)).catch(() => {}); }
            }
            if (!v) return;
            if (!v.xong) {
                if (isDriver() && !layers && v.moc.t < now() - 11000) { start().catch(() => {}); return; }
                if (Date.now() - xongAt > 2000 + order * 300) seal();
                return;
            }
            const S = table.S; if (!S) return;
            if (failed) { failed = false; act(); }
            if (S.phase === 'mo' && v.het) { if (isDriver()) start().catch(() => {}); return; }
            if (S.phase === 'het') { if (isDriver() && !v.het) van.child('het').set(true).catch(() => {}); return; }
            if (table.me >= 0 && !table.auto && S.turn === table.me && mine(table.me) && table.remaining() <= 0 && table.hands[table.me]?.length === S.counts[table.me]) {
                const move = G().timeout(S, table.me, table.hands[table.me]);
                if (move && timers.get('gio') !== applied) { timers.set('gio', applied); if (move.k !== 'rut' || S.pend) misses++; if (misses > 1) table.auto = true; push(table.me, move).then(ok => { if (!ok) timers.delete('gio'); }); }
            }
            // Không ai nhận 3 bích: chia lại, chứ không cho chủ bàn mở bài cả bàn ra tìm.
            if (isDriver() && S.phase === 'cho3' && v.moc.t < now() - 61500) { start().catch(() => {}); return; }
            if (isDriver()) for (const s of Object.keys(v.quyen)) {
                if (mine(s)) continue;
                const spot = v.cho[s], waited = v.moc.k === s && v.moc.t < now() - TURN - 10500;
                if (s === 'm' ? S.phase === 'mo' : offline(spot) || waited) { grab(s); break; }
            }
        }

        // ---------- Mở ván ----------
        async function redeal() { try { await van.child('het').set(true); await start(); } catch { /* Nhịp giây sau thử lại. */ } }
        function lineup() { // Ai sẽ ngồi ván kế: người đang có mặt, thiếu thì họ hàng do máy đánh.
            const rule = table.data.luat, game = B.games[rule.g], people = Object.keys(table.data.ghe || {}).map(Number).filter(i => ghe(i).on !== false).sort((a, b) => a - b).slice(0, game.max);
            const list = [...people], fill = rule.g === 'lacuoi' ? rule.s || game.max : game.max; // Lá Cuối đủ sáu, chủ bàn muốn thì bốn
            if (rule.m) for (let i = 0; list.length < fill && i < seatsMax; i++) if (!list.includes(i) && !ghe(i)) list.push(i);
            return { list: list.sort((a, b) => a - b), people };
        }
        async function start() {
            const rule = table.data.luat, { list, people } = lineup(), n = list.length, old = V(), G = B.games[rule.g];
            if (n < 2) throw new Error('Cần ít nhất hai người.');
            const cho = {}, ten = {}, quyen = {}, lop = {}, d = {}, crew = relatives.map(r => r[1]);
            const before = {}; // Điểm cộng dồn theo ghế, chỉ giữ khi vẫn là người đó.
            const done = old && table.S?.phase === 'het' && old.b === begun;
            if (old) Object.entries(old.cho).forEach(([s, i]) => { before[i] = { n: old.ten[s], d: (old.d?.[s] || 0) + (done ? table.S.score[s] : 0) }; });
            if (rule.g !== old?.g) for (const key of Object.keys(before)) before[key].d = 0;
            list.forEach((i, s) => { if (!people.includes(i)) { const kept = before[i]?.n; if (relative(kept) && crew.includes(kept)) { ten[s] = kept; crew.splice(crew.indexOf(kept), 1); } } });
            list.forEach((i, s) => {
                const human = people.includes(i); cho[s] = String(i); ten[s] ||= human ? ghe(i).n : crew.pop(); quyen[s] = human ? ghe(i).u : uid;
                if (before[i]?.n === ten[s] && before[i].d) d[s] = before[i].d;
            });
            people.forEach((i, k) => { lop[k] = ghe(i).u; });
            const champion = done && old.g === rule.g ? list.indexOf(Number(old.cho[table.S.rank[0]])) : -1;
            const dau = champion >= 0 ? champion : old && !done && table.S?.phase === 'mo' && old.n === n && old.dau >= 0 ? old.dau : rule.g === 'tienlen' && n === 4 ? -1 : B.below(n);
            if (rule.g === 'lacuoi') quyen.m = uid;
            const k = turnKey(G.create({ n, dau, chong: rule.c }));
            writing++;
            try { await van.set({ b: stamp(), g: rule.g, n, k: people.length, c: rule.c, dau, cho, ten, quyen, lop, chu: B.owners(rule.g, n), moc: { n: 0, t: stamp(), k }, ...(Object.keys(d).length ? { d } : {}) }); }
            finally { writing--; sync(); }
        }

        return Object.assign(table, {
            push, start, lineup, isDriver,
            async create(rule) {
                await ref.set({ tao: stamp(), luat: rule, lai: '0', ghe: { 0: person() } });
                table.seat = 0; await ref.child('ghe/0').onDisconnect().update({ on: false, t: stamp() }); watch();
            },
            async join() {
                const tao = await ref.child('tao').get().catch(error => { if (denied(error)) throw new Error('Bàn này mở đã hơn một ngày nên đóng rồi. Mở bàn mới nhé.'); throw error; });
                if (!tao.exists()) throw new Error('Không thấy bàn này. Kiểm tra lại mã giúp mình nhé.');
                await sit(); watch();
            },
            setRule: rule => ref.child('luat').set({ ...table.data.luat, ...rule }),
            remaining: () => { const v = V(); return v?.xong && table.S && !['het', 'lat'].includes(table.S.phase) ? Math.max(0, v.moc.t + TURN - now()) : null; },
            seats: () => {
                const v = V(); if (!v) return [];
                // Người mới ngồi vào sau khi ván xong chưa đứng tên ở bảng kết quả: ghế vẫn là người đã đánh ván đó.
                const ai = s => { const p = ghe(v.cho[s]); return p && table.S?.phase === 'het' && !daChoi(v, s, p.u, p.n) ? undefined : p; };
                const names = labels(Array.from({ length: v.n }, (_, s) => [v.cho[s], ai(s)?.n || v.ten[s]])); return Array.from({ length: v.n }, (_, s) => { const here = ai(s), bot = !here && relative(v.ten[s]); return { n: names[s], face: bot ? bot[0] : faceAt(here?.m), bot: !here, off: !!here && here.on === false, auto: !!here && v.quyen[s] !== here.u, e: here?.e, total: (v.d?.[s] || 0) + (table.S?.phase === 'het' ? table.S.score[s] : 0) }; }); },
            setAuto(on) { table.auto = on; misses = 0; if (!on && table.me >= 0 && !mine(table.me)) { reclaim = true; sync(); } for (const [key, id] of timers) if (key !== 'gio') { clearTimeout(id); timers.delete(key); } act(); table.onChange?.(); },
            resume() { misses = 0; if (table.auto) table.setAuto(false); },
            say: index => { const e = ((Math.floor((ghe(table.seat)?.e || 0) / 100) + 1) % 90000) * 100 + index; return ref.child(`ghe/${table.seat}`).update({ e }).catch(() => {}); },
            // Tin nhắn tự gõ: mỗi ghế giữ đúng một tin mới nhất, máy nào cũng tự ghép lại thành cuộc trò chuyện.
            chat: text => ref.child('chat/' + table.seat).set({ t: stamp(), s: tidy(text) }),
            // Gọi thoại: ghế bật micro ghi mã phiên vào ghe/{i}/v, lời hẹn kết nối đi qua baiThoai.
            voice: v => ref.child('ghe/' + table.seat).update({ v }),
            mail: () => db.ref('baiThoai/' + code),
            // Rời bàn thì ngắt kết nối, vì gói miễn phí giới hạn số kết nối cùng lúc.
            async leave() {
                if (closed) return; table.onGone?.(); closed = true; clearInterval(ticker); timers.forEach(clearTimeout); ref.off('value', listen); online.off('value', back); drift.off();
                const spot = ref.child('ghe/' + table.seat);
                // Rời ghế trước rồi mới hỏi máy chủ còn ai: mấy người rời sát nhau thì bản trên máy chưa kịp biết nhau đã đi.
                try {
                    await spot.onDisconnect().cancel(); await spot.remove();
                    const left = Object.values((await ref.child('ghe').get()).val() || {}).some(s => s.u !== uid && s.on !== false);
                    if (!left) await db.ref().update({ ['baiBan/' + code]: null, ['baiKin/' + code]: null, ['baiThoai/' + code]: null });
                } catch { /* Máy chủ tự ghi nhận vắng mặt khi mất kết nối. */ }
                table.release?.();
            }
        });
    }
    async function create(name, rule, mat) {
        const uid = await signIn();
        for (let i = 0; ; i++) {
            const table = open(newCode(), uid, name, mat);
            try { return await seatAt(table, () => table.create(rule)); } catch (error) { if (!denied(error) || i > 3) throw error; }
        }
    }
    async function join(code, name, mat) { const table = open(code, await signIn(), name, mat); return seatAt(table, () => table.join()); }
    return { solo, create, join, tidy, labels, faces, dayKey, dayPar, relatives, relative, TURN, clean: text => String(text ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6), valid: code => /^[A-HJ-NP-Z]{6}$/.test(code), open };
})();
if (typeof module !== 'undefined') module.exports = BaiBan;
