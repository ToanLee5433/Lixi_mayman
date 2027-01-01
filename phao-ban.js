// Bàn chơi của "Nổ Như Pháo": chơi với họ hàng ngay trên máy, hoặc bàn trực tiếp ở Realtime Database.
// phaoBan/{mã}: phần cả bàn đều đọc được, nước đi chỉ được thêm vào cuối. phaoKin/{mã}: bài, xúc xắc úp của từng ghế,
// chỉ chính ghế đó và chủ bàn đọc được; lật ra thì máy chủ so với bản đã úp nên không ai lật láo được.
const PhaoBan = (() => {
    const P = PhaoCore;
    const HO = [['ba', 'Bà Nội'], ['bac', 'Bác Cả'], ['chu', 'Chú Ba'], ['co', 'Cô Út'], ['tu', 'Dì Tư'], ['ti', 'Bé Tí']];
    const MAT_NGUOI = ['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co']; // Người thật chọn một trong tám mặt
    const TEN_MAT = { ti: 'Tí', na: 'Na', hai: 'Anh Hai', tu: 'Chị Tư', ba: 'Bà Nội', bac: 'Bác Cả', chu: 'Chú Ba', co: 'Cô Út' };
    const LUOT = 40000, CHAM = 14000, GHE = 6;
    const sleep = ms => new Promise(done => setTimeout(done, ms));
    const denied = error => /permission/i.test(error?.code || error?.message || '');
    const stamp = () => firebase.database.ServerValue.TIMESTAMP;
    // Dãy số dài bị che để không ai lỡ gửi số tài khoản, số điện thoại vào bàn.
    const tidy = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\d[\d .-]{6,}\d/g, '•••').replace(/\s+/g, ' ').trim().slice(0, 100);
    const maMoi = () => { const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return [...crypto.getRandomValues(new Uint32Array(6))].map(n => chu[n % chu.length]).join(''); };
    const doiMay = ms => ms * (.75 + Math.random() * .5);

    // Người máy nghĩ lâu hay mau tuỳ tính, Cô Út nói dối thì hay ngập ngừng.
    function nghi(ai, move) {
        const nguoi = P.HO_HANG[ai] || {};
        if (move.k === 'lat') return 350;
        if (move.k === 'dot') return 1100;
        const lau = move.mat === nguoi.tat?.mat ? 1.25 : 1;
        return doiMay((move.k === 'bat' ? 1300 : 1500) * (nguoi.cham || 1) * lau);
    }

    // ==================== CHƠI VỚI HỌ HÀNG, KHÔNG CẦN MẠNG ====================
    function solo({ kieu = 'bai', che = 'loai', soNguoi = 4, ten = 'Bạn', mat = 'ti', doiThu = null } = {}) {
        if (che === 'phe') soNguoi = soNguoi >= 5 ? 6 : 4; // hai phe phải bằng người
        const ai = doiThu ? [...doiThu] : P.tron(HO.slice(0, 4)).concat(HO.slice(4)).map(h => h[0]).filter(k => k !== mat).slice(0, soNguoi - 1);
        const n = ai.length + 1;
        const table = { local: true, me: 0, S: P.tao(n, { kieu, che }), tay: null, hands: [], nhin: null, onEvent: null, onChange: null, connected: true };
        let closed = false, busy = false, timer = 0, xong = null;
        const soGhe = [{ n: ten, face: mat, bot: false }, ...ai.map(k => ({ n: HO.find(h => h[0] === k)?.[1] || TEN_MAT[k] || k, face: k, bot: true, ai: P.HO_HANG[k] ? k : 'chu' }))];
        table.seats = () => soGhe.map(s => ({ ...s, off: false }));
        table.dangTua = () => !!table.nhanh && table.S.pha !== 'het';
        table.remaining = () => null;
        const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(() => { if (!closed) fn(); }, table.nhanh ? ms * .35 : ms); };
        async function apply(m) {
            if (closed || busy) return false;
            const r = P.di(table.S, m); if (!r.ok) return false;
            busy = true; table.S = r.s;
            if (m.k === 'chia') table.tay = table.hands[0];
            if (m.k === 'soi' && m.g === 0) table.nhin = { p: m.p, v: table.hands[table.S.cuoi.g][m.p], d: table.S.cuoi.g };
            if (m.k !== 'soi') table.nhin = m.k === 'lat' || m.k === 'dot' ? table.nhin : null;
            try {
                await table.onEvent?.(r.su, table.S, m);
                const het = r.su.find(e => e.k === 'dot');
                if (het && !closed) { // hết vòng: lật hết cho cả bàn xem ai vừa chém
                    table.S = kieu === 'bai' ? P.soKet(table.S, table.hands) : P.soKetXuc(table.S, table.hands);
                    await table.onEvent?.([{ k: 'soilai', cu: table.hands.map(h => [...h]) }], table.S, m);
                }
            } finally { busy = false; }
            if (!closed) table.onChange?.();
            buoc();
            return true;
        }
        function deal() {
            const mon = Math.floor(Math.random() * (kieu === 'xuc' ? 6 : 3));
            table.hands = P.chia(kieu, n, table.S.song); table.tay = null; table.nhin = null;
            apply({ k: 'chia', mon, dau: 0, le: Math.random() });
        }
        function buoc() { // tới lượt máy thì máy đi, tới bạn thì chờ
            if (closed || busy) return;
            const S = table.S;
            if (S.pha === 'het') { xong?.(); return; }
            if (S.pha === 'cho' || S.pha === 'chia') { later(deal, S.pha === 'cho' ? 300 : 900); return; }
            let g = S.pha === 'choi' ? S.luot : S.pha === 'dot' ? S.thua : kieu === 'bai' ? S.cuoi.g : P.nguoiSong(S).find(x => !S.mo[x]);
            if (S.pha === 'lat') { later(() => apply({ k: 'lat', g, v: kieu === 'bai' ? S.cuoi.c.map(p => table.hands[g][p]) : [...table.hands[g]] }), 120); return; }
            if (S.pha === 'dot') { // máy cùng phe xem có nên đỡ trước khi người kia châm
                const do_ = soGhe.map((x, h) => (x.bot ? P.mayDo(S, h) : null)).find(Boolean);
                if (do_) { later(() => apply(do_), 1300); return; }
            }
            if (g === 0) return; // người chơi tự bấm
            const k = soGhe[g].ai;
            let move = P.may(S, g, table.hands[g], k);
            if (!move) return;
            if (move.k === 'soi') { later(async () => { if (await apply(move)) { /* buoc() tính tiếp với lá đã soi */ } }, 800); table.soiMay = { g, v: table.hands[S.cuoi.g][move.p] }; return; }
            if (table.soiMay?.g === g) { move = P.may(S, g, table.hands[g], k, { nhin: table.soiMay.v }) || move; table.soiMay = null; if (move.k === 'soi') move = { k: 'bat', g }; }
            later(() => apply(move), move.k === 'dot' && P.coTheDo(S, 0) ? 4500 : nghi(k, move)); // chờ bạn kịp bấm đỡ
        }
        /** Người chơi đi một nước. */
        table.send = async move => {
            if (busy || closed) return false;
            const m = { ...move, g: 0 };
            if (m.k === 'dot') m.x = Math.random();
            if (m.k === 'up' && m.c) m.c = [...m.c].sort((a, b) => a - b);
            return apply(m);
        };
        table.start = () => { if (table.S.pha === 'cho') buoc(); };
        table.ketThuc = new Promise(done => { xong = done; });
        table.leave = async () => { closed = true; clearTimeout(timer); };
        return table;
    }

    // ==================== BÀN TRỰC TIẾP ====================
    async function signIn() { // connect() chỉ tải bộ đăng nhập; chỗ nối Realtime Database do seatAt giữ
        await RoomService.connect();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.uid;
    }
    function open(code, uid, ten, mat) {
        const ref = db.ref('phaoBan/' + code), van = ref.child('van'), kin = db.ref('phaoKin/' + code), mang = db.ref('.info/connected'), troi = db.ref('.info/serverTimeOffset');
        const table = { code, uid, local: false, seat: -1, me: -1, data: null, S: null, tay: null, nhin: null, onEvent: null, onChange: null, onLost: null, connected: false };
        let offset = 0, closed = false, seated = false, sitting = false, ticker = 0, matchId = 0, applied = 0, key = '', running = false, again = false, timers = new Map(), waitLai = 0, hands = {}, turnStart = 0, turnKey = '', dang = 0, moVan = false;
        const now = () => Date.now() + offset;
        const V = () => (table.data?.van?.b ? table.data.van : null), ghe = i => table.data?.ghe?.[i];
        const seatOfS = s => Number(V()?.cho?.[s]);
        const offline = i => { const x = ghe(i); return !x || (x.on === false && x.t < now() - 6000); };
        const isHost = () => table.data?.lai === String(table.seat);
        const person = () => ({ u: uid, n: ten, on: true, t: stamp(), m: MAT_NGUOI.indexOf(mat) });

        // ---------- Ghế ngồi và kết nối ----------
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
            const people = (await ref.child('ghe').get()).val() || {}, all = Array.from({ length: GHE }, (_, i) => i), old = all.find(i => people[i]?.u === uid);
            const playing = (await van.child('cho').get()).val() || {}, inPlay = Object.values(playing).map(Number);
            const free = all.filter(i => !people[i] || (people[i].on === false && people[i].t < now() - 61000)).sort((a, b) => !!people[a] - !!people[b] || inPlay.includes(a) - inPlay.includes(b) || a - b);
            const tryOrder = old === undefined ? free : [old, ...free];
            if (!tryOrder.length) throw new Error('Bàn đã đủ sáu người. Rủ nhau mở bàn khác nhé.');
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
            try { await sit(); sync(); } catch { if (!closed) table.onLost?.(); } finally { sitting = false; }
        };
        const listen = snap => { table.data = snap.val(); if (!closed) sync(); };
        function watch() { seated = true; troi.on('value', s => { offset = s.val() || 0; }); mang.on('value', back); ref.on('value', listen); ticker = setInterval(tick, 700); }

        // ---------- Đồng bộ ván: đọc nước đi theo thứ tự, mỗi nước diễn xong mới tới nước sau ----------
        const rnd = raw => P.tiLe(code + ':' + raw.n + ':' + raw.t);
        const moveOf = raw => {
            const m = { k: raw.k, g: raw.g === undefined ? -1 : Number(raw.g) };
            if (raw.k === 'chia') { m.mon = Math.floor(rnd(raw) * (table.S.kieu === 'xuc' ? 6 : 3)); m.dau = Math.floor(P.tiLe(code + 'dau' + raw.t) * table.S.n); m.le = P.tiLe(code + 'le' + raw.t); }
            if (raw.k === 'up') { m.c = Object.keys(raw.c || {}).map(k => Number(k.slice(1))).sort((a, b) => a - b); m.dau = !!raw.d; m.mat = raw.m || 0; }
            if (raw.k === 'keu') { m.so = raw.so; m.con = raw.con; m.dau = !!raw.d; m.mat = raw.m || 0; }
            if (raw.k === 'soi') m.p = raw.p;
            if (raw.k === 'lat') { const v = raw.v || {}; m.v = Object.keys(v).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1))).map(k => v[k]); m.o = Object.keys(v).map(k => Number(k.slice(1))).sort((a, b) => a - b); }
            if (raw.k === 'dot') { m.x = rnd(raw); m.nuoc = !!raw.w; }
            return m;
        };
        const kinKey = (b, n) => `${b}-${n}`;
        const readHand = async (k, s) => { const got = (await kin.child(`${k}/${s}`).get()).val(); return got ? Array.from({ length: P.TAY }, (_, i) => got['p' + i]) : null; };

        async function sync() {
            if (closed) return;
            if (!table.data?.luat || !table.data.ghe) { if (!sitting && seated) table.onLost?.(); return; }
            if (running) { again = true; return; }
            if (moVan) return; // ván mới của mình chưa được máy chủ ghi nhận
            running = true;
            try {
                const v = V();
                if (!v) { table.S = null; matchId = 0; table.me = -1; table.onChange?.(); return; }
                if (v.b !== matchId) {
                    matchId = v.b; applied = 0; hands = {}; key = ''; table.tay = null; table.nhin = null;
                    table.S = P.tao(v.n, { kieu: v.k, che: v.c, bua: v.bm !== false });
                    const found = Object.entries(v.cho || {}).find(([s]) => v.quyen?.[s] === uid && Number(v.cho[s]) === table.seat);
                    table.me = found ? Number(found[0]) : -1;
                    await table.onEvent?.([{ k: 'vao' }], table.S);
                }
                const lui = Object.keys(v.nuoc || {}).length - applied > 3; // vào giữa ván thì chạy nhanh tới hiện tại
                // Nước mình vừa gửi còn mang giờ đoán của máy mình, chưa phải giờ máy chủ: đợi ghi xong, kẻo may rủi mỗi máy một khác.
                for (let raw; !closed && applied + 1 !== dang && (raw = V()?.nuoc?.[applied + 1]) && V().b === matchId;) {
                    applied++;
                    const m = moveOf(raw);
                    if (raw.k === 'chia') key = kinKey(matchId, applied);
                    if (raw.k === 'mo') { // cuối vòng: chủ bàn lật hết cho cả bàn xem
                        const cu = Array.from({ length: table.S.n }, (_, s) => (raw.cu?.[s] ? Array.from({ length: P.TAY }, (_, i) => raw.cu[s]['p' + i]) : []));
                        table.S = table.S.kieu === 'bai' ? P.soKet(table.S, cu) : P.soKetXuc(table.S, cu);
                        if (!lui) await table.onEvent?.([{ k: 'soilai', cu }], table.S, m);
                        continue;
                    }
                    // Lật bài: đúng chỗ đã úp mới tính, lật chỗ khác coi như giả.
                    if (raw.k === 'lat' && table.S.kieu === 'bai' && table.S.cuoi && m.o.join() !== table.S.cuoi.c.join()) m.v = table.S.cuoi.c.map(() => (table.S.mon + 1) % 3);
                    const got = P.di(table.S, m); if (!got.ok) continue;
                    table.S = got.s;
                    if (raw.k === 'chia') { table.nhin = null; table.tay = table.me >= 0 && table.S.song[table.me] ? await readHand(key, table.me).catch(() => null) : null; }
                    if (raw.k === 'soi' && m.g === table.me) { const d = table.S.cuoi.g; const val = (await kin.child(`${key}/${d}/p${m.p}`).get().catch(() => null))?.val(); table.nhin = val === null || val === undefined ? null : { p: m.p, v: val, d }; }
                    if (!lui || (raw.n ?? applied) >= Object.keys(V()?.nuoc || {}).length) await table.onEvent?.(got.su, table.S, m);
                }
                if (table.me >= 0 && table.S?.song[table.me] && !table.tay && key && table.S.pha !== 'chia' && table.S.pha !== 'het') table.tay = await readHand(key, table.me).catch(() => null);
                const tk = table.S ? `${applied}:${table.S.pha}` : ''; if (tk !== turnKey) { turnKey = tk; turnStart = now(); }
                table.onChange?.();
            } finally { running = false; if (again) { again = false; sync(); } }
        }

        // ---------- Gửi nước đi ----------
        let sending = Promise.resolve();
        function push(raw, kem = null) { // nước n phải đúng là nước kế tiếp, ai nhanh hơn thì được
            const run = async () => {
                const v = V(); if (closed || !v) return false;
                const n = applied + 1; if (v.nuoc?.[n]) return false;
                const all = { [`phaoBan/${code}/van/nuoc/${n}`]: { ...raw, n, t: stamp() }, [`phaoBan/${code}/van/moc`]: { n, t: stamp() } };
                if (kem) kem(all, v, n);
                dang = n;
                try { await db.ref().update(all); return true; }
                catch { return false; }
                finally { dang = 0; sync(); }
            };
            return (sending = sending.then(run, run));
        }
        const packCards = list => Object.fromEntries(list.map(p => ['p' + p, true]));
        const packVals = (pos, vals) => Object.fromEntries(pos.map((p, i) => ['p' + p, vals[i]]));
        function rawOf(g, move) {
            const raw = { g: String(g), k: move.k };
            if (move.k === 'up') { raw.c = packCards(move.c); if (move.dau) raw.d = 1; raw.m = move.mat || 0; }
            if (move.k === 'keu') { raw.so = move.so; raw.con = move.con; if (move.dau) raw.d = 1; raw.m = move.mat || 0; }
            if (move.k === 'soi') raw.p = move.p;
            if (move.k === 'dot' && move.nuoc) raw.w = 1;
            return raw;
        }
        async function sendFor(g, move) {
            if (!table.S) return false;
            if (move.k === 'dot') move = { ...move, x: 0 }; // may rủi thật lấy từ giờ máy chủ, đây chỉ để kiểm nước đi
            if (!P.di(table.S, { ...move, g }).ok) return false;
            if (move.k === 'soi' && g === table.me) { // ghi chỗ soi trước, máy chủ mới cho đọc đúng lá đó; chủ bàn đi hộ máy thì khỏi
                const ghi = { g: String(g), k: key, s: String(table.S.cuoi.g), p: 'p' + move.p }, spot = van.child('soi/' + uid);
                try { await spot.set(ghi); }
                catch { // đã ghi đúng y chỗ này rồi (nước đi trước đó chưa kịp gửi) thì cứ đi tiếp
                    const cu = (await spot.get().catch(() => null))?.val(); if (!cu || cu.k !== ghi.k || cu.s !== ghi.s || cu.p !== ghi.p) return false;
                }
            }
            if (move.k === 'lat') {
                const pos = table.S.kieu === 'bai' ? table.S.cuoi.c : [0, 1, 2, 3, 4];
                return push({ g: String(g), k: 'lat', v: packVals(pos, move.v) });
            }
            return push(rawOf(g, move));
        }
        table.send = move => (table.me < 0 ? Promise.resolve(false) : sendFor(table.me, move));

        // ---------- Chủ bàn: chia bài, đi thay người máy và người vắng ----------
        async function deal() {
            const S = table.S, cards = P.chia(S.kieu, S.n, S.song);
            return push({ k: 'chia' }, (all, v, n) => {
                const k = kinKey(v.b, n);
                all[`phaoBan/${code}/van/vk`] = k;
                cards.forEach((hand, s) => { if (hand.length) all[`phaoKin/${code}/${k}/${s}`] = packVals([0, 1, 2, 3, 4], hand); });
            });
        }
        async function openAll() { // cuối vòng lật hết cho cả bàn xem
            const cu = {}; for (const s of Array.from({ length: table.S.n }, (_, i) => i)) { const h = await readHand(key, s).catch(() => null); if (h) cu[s] = packVals([0, 1, 2, 3, 4], h); }
            return push({ k: 'mo', ...(Object.keys(cu).length ? { cu } : {}) });
        }
        // Người thật đang ngồi ván này (còn ở bàn). Ai cũng ám khói rồi thì rủ nhau tua phần máy đấu, đủ cả mới tua.
        function nguoiThat() {
            const v = V(), S = table.S; if (!v || !S) return null;
            const ds = Object.entries(v.cho || {}).map(([s, i]) => ({ s: Number(s), i: Number(i) })).filter(x => x.i < GHE && ghe(x.i)?.u === v.quyen?.[x.s] && ghe(x.i).on !== false);
            return { ngoai: ds.length > 0 && ds.every(x => !S.song[x.s]), tong: ds.length, da: ds.filter(x => ghe(x.i).q === v.b).length, toi: ghe(table.seat)?.q === v.b };
        }
        const dangTua = () => { const n = table.S?.pha === 'het' ? null : nguoiThat(); return !!n && n.ngoai && n.da === n.tong; };
        const plan = (id, fn, ms) => { if (timers.has(id)) return; timers.set(id, setTimeout(async () => { if (closed) return; if (!(await fn().catch(() => false))) timers.delete(id); }, dangTua() ? ms * .3 : ms)); };
        const opened = () => { const nuoc = V()?.nuoc || {}; return Object.values(nuoc).filter(x => x.k === 'mo').length; };
        const rounds = () => Object.values(V()?.nuoc || {}).filter(x => x.k === 'dot').length;
        function act() {
            const S = table.S, v = V(); if (!S || !v || running) return;
            const id = x => `${v.b}:${applied}:${x}`;
            // Việc của chính mình không cần bấm: lật bài khi bị bắt.
            if (S.pha === 'lat' && table.me >= 0 && table.tay && (S.kieu === 'bai' ? S.cuoi.g === table.me : S.song[table.me] && !S.mo[table.me])) plan(id('lat' + table.me), () => sendFor(table.me, { k: 'lat', v: S.kieu === 'bai' ? S.cuoi.c.map(p => table.tay[p]) : [...table.tay] }), 250);
            if (!isHost()) return;
            if (S.pha === 'het') { if (opened() < rounds()) plan(id('mo'), openAll, 1500); return; }
            if (S.pha === 'cho' || S.pha === 'chia') {
                if (S.pha === 'chia' && opened() < rounds()) { plan(id('mo'), openAll, 1200); return; }
                plan(id('chia'), deal, S.pha === 'cho' ? 700 : 2600); return;
            }
            let g = S.pha === 'choi' ? S.luot : S.pha === 'dot' ? S.thua : S.kieu === 'bai' ? S.cuoi.g : P.nguoiSong(S).find(x => !S.mo[x]);
            if (S.pha === 'dot') { // máy cùng phe đỡ trước, người thật cùng phe thì tự bấm
                const do_ = P.nguoiSong(S).filter(h => seatOfS(h) >= GHE).map(h => P.mayDo(S, h)).find(Boolean);
                if (do_) { plan(id('do' + do_.g), () => sendFor(do_.g, { k: 'do' }), 1300); return; }
            }
            const bot = seatOfS(g) >= GHE, gone = !bot && g !== table.me && offline(seatOfS(g));
            const slow = !bot && now() - turnStart > (S.pha === 'dot' ? CHAM : S.pha === 'lat' ? 5000 : LUOT); // cả chủ bàn: bỏ máy đi đâu thì bàn vẫn đi tiếp
            if (S.pha === 'dot' && g === table.me && now() - turnStart > CHAM) { plan(id('tu'), () => sendFor(g, { k: 'dot' }), 0); return; }
            if (!bot && !gone && !slow) return;
            const ai = bot ? (P.HO_HANG[v.mat?.[g]] ? v.mat[g] : 'chu') : 'bac';
            plan(id('may' + g), async () => {
                const tay = await readHand(key, g).catch(() => null); if (!tay) return false;
                let move = P.may(table.S, g, tay, ai);
                if (move?.k === 'soi') { const val = await readHand(key, table.S.cuoi.g); move = P.may(table.S, g, tay, ai, { nhin: val?.[move.p] ?? null }); if (move?.k === 'soi') move = { k: 'bat' }; }
                return move ? sendFor(g, move) : false;
            }, bot ? nghi(ai, { k: S.pha === 'lat' ? 'lat' : S.pha === 'dot' ? 'dot' : 'x' }) : 600);
        }

        function tick() {
            if (closed || !table.data || !table.connected) return;
            const here = Object.entries(table.data.ghe || {}).filter(([i]) => !offline(i)).map(([i]) => Number(i)).sort((a, b) => a - b), order = here.indexOf(table.seat), host = Number(table.data.lai);
            if (!isHost() && order >= 0) {
                const gone = !ghe(host) || (ghe(host).on === false && ghe(host).t < now() - 5000);
                waitLai = gone ? waitLai + 1 : 0;
                if (waitLai > 2 + order * 3) { waitLai = 0; ref.child('lai').set(String(table.seat)).catch(() => {}); }
            }
            for (const [k, id] of timers) if (!k.startsWith(`${V()?.b}:${applied}:`)) { clearTimeout(id); timers.delete(k); }
            act();
        }

        // ---------- Mở ván ----------
        function lineup() { // Ai ngồi ván này: người đang có mặt, thiếu thì họ hàng do máy đánh
            const rule = table.data.luat, people = Object.keys(table.data.ghe || {}).map(Number).filter(i => ghe(i).on !== false).sort((a, b) => a - b);
            let want = rule.m ? Math.max(rule.so || 4, people.length) : people.length;
            if (rule.c === 'phe' && rule.m) want = Math.max(4, want + want % 2); // hai phe phải bằng người, họ hàng bù cho đủ
            return { people, total: Math.min(GHE, want) };
        }
        async function start() {
            const rule = table.data.luat, { people, total } = lineup();
            if (total < 2) throw new Error('Cần ít nhất hai người, hoặc bật cho họ hàng ngồi cùng.');
            if (rule.c === 'phe' && total % 2) throw new Error('Chơi hai phe cần số người chẵn. Bật cho họ hàng ngồi cho đủ nhé.');
            const cho = {}, names = {}, faces = {}, quyen = {};
            const taken = new Set(people.map(i => MAT_NGUOI[ghe(i).m]));
            const bots = P.tron(HO.slice(0, 4)).concat(HO.slice(4)).filter(([k]) => !taken.has(k));
            for (let s = 0; s < total; s++) {
                const i = people[s];
                if (i !== undefined) { cho[s] = String(i); names[s] = ghe(i).n; faces[s] = MAT_NGUOI[ghe(i).m] || 'ti'; quyen[s] = ghe(i).u; }
                else { const [k, name] = bots.shift(); cho[s] = '9'; names[s] = name; faces[s] = k; quyen[s] = uid; }
            }
            const moi = { b: Math.round(now()), n: total, k: rule.t, c: rule.c, bm: rule.b !== false, cho, ten: names, mat: faces, quyen, moc: { n: 0, t: stamp() } };
            moVan = true;
            try { await db.ref().update({ [`phaoBan/${code}/van`]: moi, [`phaoKin/${code}`]: null }); }
            finally { moVan = false; sync(); }
        }

        return Object.assign(table, {
            start, lineup, isHost, tidy, nguoiThat, dangTua,
            // Đồng ý tua: ghi mã ván vào ghế mình, sang ván sau tự hết hiệu lực. Bỏ ý thì xoá.
            tua: on => ref.child('ghe/' + table.seat).update({ q: on ? V().b : null }),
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
            remaining: () => { const S = table.S; if (!S || !V()) return null; const g = S.pha === 'choi' ? S.luot : S.pha === 'dot' ? S.thua : -1; return g < 0 || seatOfS(g) >= GHE ? null : Math.max(0, turnStart + (S.pha === 'dot' ? CHAM : LUOT) - now()); },
            seats: () => {
                const v = V(); if (!v) return [];
                const ds = Array.from({ length: v.n }, (_, s) => {
                    const i = Number(v.cho[s]), here = i < GHE ? ghe(i) : null, bot = i >= GHE;
                    return { n: here?.n || v.ten[s], face: v.mat?.[s] || 'ti', bot, off: !bot && (!here || here.on === false), e: here?.e, ai: bot ? v.mat[s] : null, ghe: i };
                });
                const rieng = P.tenRieng(ds);
                return ds.map((x, s) => ({ ...x, goc: x.n, n: rieng[s] }));
            },
            // Hết ván thì khách báo "Chơi tiếp": ghi mã ván vừa xong vào ghế mình. Chủ bàn chỉ xem ai đã sẵn, không phải đợi.
            ready: () => ref.child('ghe/' + table.seat).update({ s: V().b }),
            sanSang() {
                const v = V(), d = table.data || {};
                const khach = Object.entries(d.ghe || {}).filter(([i, x]) => x && x.on !== false && i !== d.lai);
                return { tong: khach.length, da: khach.filter(([, x]) => v && x.s === v.b).length, toi: !!v && ghe(table.seat)?.s === v.b };
            },
            say: code2 => { const e = ((Math.floor((ghe(table.seat)?.e || 0) / 100) + 1) % 90000) * 100 + code2; return ref.child('ghe/' + table.seat).update({ e }).catch(() => {}); },
            chat: text => ref.child('chat/' + table.seat).set({ t: stamp(), s: tidy(text) }),
            voice: v => ref.child('ghe/' + table.seat).update({ v }),
            mail: () => db.ref('phaoThoai/' + code),
            // Rời bàn thì ngắt kết nối, vì gói miễn phí giới hạn số kết nối cùng lúc.
            async leave() {
                if (closed) return; table.onGone?.(); closed = true; clearInterval(ticker); timers.forEach(clearTimeout); ref.off('value', listen); mang.off('value', back); troi.off();
                const spot = ref.child('ghe/' + table.seat);
                // Rời ghế trước rồi mới hỏi máy chủ còn ai: mấy người rời sát nhau thì bản trên máy chưa kịp biết nhau đã đi.
                try {
                    await spot.onDisconnect().cancel(); await spot.remove();
                    const left = Object.values((await ref.child('ghe').get()).val() || {}).some(s => s.u !== uid && s.on !== false);
                    if (!left) await db.ref().update({ ['phaoBan/' + code]: null, ['phaoKin/' + code]: null, ['phaoThoai/' + code]: null });
                } catch { /* Máy chủ tự ghi nhận vắng mặt khi mất kết nối. */ }
                table.release?.();
            }
        });
    }
    // Mỗi bàn giữ một chỗ nối (gói miễn phí chỉ có 100), rời bàn hay vào không được thì nhả.
    async function seatAt(table, work) {
        const release = await RoomService.hold();
        table.release = release;
        try { await work(); return table; } catch (error) { release(); throw error; }
    }
    async function create(ten, rule, mat) {
        const uid = await signIn();
        for (let i = 0; ; i++) {
            const table = open(maMoi(), uid, ten, mat);
            try { return await seatAt(table, () => table.create(rule)); } catch (error) { if (!denied(error) || i > 3) throw error; }
        }
    }
    async function join(code, ten, mat) { const table = open(code, await signIn(), ten, mat); return seatAt(table, () => table.join()); }
    return { solo, create, join, open, tidy, HO, MAT_NGUOI, TEN_MAT, LUOT, CHAM, clean: text => String(text ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6), valid: code => /^[A-HJ-NP-Z]{6}$/.test(code) };
})();
if (typeof module !== 'undefined') module.exports = PhaoBan;
