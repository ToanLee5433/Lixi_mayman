// Ván Chen Chợ Tết: chơi với máy, chuyền một máy, phiên hôm nay và chơi chung nhiều máy.
// Chơi chung: chenBan/{mã} là phần cả bàn đều đọc được (ghế, ván, cờ "đã chốt"); chenKin/{mã}/{ván}/{phiên}
// giữ lựa chọn kín của từng người và chỉ mở ra khi cả bàn đã chốt, nên không ai dòm trước được.
// Mọi máy tự tính lại ván từ các lựa chọn đó, giờ máy chủ làm muối cho phiên sau.
const ChenBan = (() => {
    const C = ChenCore, SEATS = 4, ROUND_MS = 45000;
    const KY = { ba: 1, bac: .85, hai: .75, chu: .65, tu: .6, ti: .55, na: .5, co: .4 }; // tay nghề của họ hàng máy
    const skillOf = nv => KY[nv] ?? .6;
    const tidy = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069<>]/g, ' ').replace(/\d[\d .-]{6,}\d/g, '•••').replace(/\s+/g, ' ').trim().slice(0, 100);
    const tenSach = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const denied = error => /permission/i.test(error?.code || error?.message || '');
    const stamp = () => firebase.database.ServerValue.TIMESTAMP;
    // Tab bị ẩn thì trình duyệt ngừng diễn cảnh. Bàn nhiều máy không được đứng đợi: máy chủ bàn còn phải đi hộ ghế máy.
    const anTab = () => typeof document !== 'undefined' && document.hidden;
    const doiDien = dien => {
        let hen;
        return Promise.race([dien, new Promise(xong => { hen = setInterval(() => { if (anTab()) xong(); }, 500); })]).finally(() => clearInterval(hen));
    };
    const seeded = (...parts) => { let a = C.mix(...parts); return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; };
    const hatMoi = () => Math.floor(Math.random() * 4294967296).toString(36) + Date.now().toString(36);

    /** Phiên chợ hôm nay: cùng hàng, cùng đối thủ cho mọi người trong ngày. Bạn ngồi ghế 0. */
    const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    function daily(key) {
        const pool = Object.keys(C.CHARS), r = seeded('homnay', key), crew = [];
        while (crew.length < 3) { const nv = pool[Math.floor(r() * pool.length)]; if (!crew.includes(nv)) crew.push(nv); }
        return { hat: 'ngay' + key, crew, rounds: 10 };
    }
    /** Bà Nội đánh hết sức ở đúng ghế đó, đúng phiên đó thì được mấy lộc: mốc để so. */
    function par(key, nv) {
        const d = daily(key); let S = C.create({ players: [{ nv }, ...d.crew.map(n => ({ nv: n }))], rounds: d.rounds, hat: d.hat });
        while (!S.het) S = C.resolve(S, S.p.map((p, g) => C.bot(S, g, g ? skillOf(p.nv) : 1, seeded(d.hat, S.r, g)))).S;
        return C.score(S, 0).tong;
    }

    // ==================== MỘT MÁY ====================
    /**
     * people: [{ n, nv }] người ngồi trước máy. bots: [nv] họ hàng máy. kind: 'may' | 'chuyen' | 'ngay'.
     */
    function local({ kind = 'may', people, bots = [], rounds = 10, doi = false, ngay = null }) {
        const d = ngay ? daily(ngay) : null;
        if (d) { bots = d.crew; rounds = d.rounds; doi = false; }
        const players = [...people.map(p => ({ n: tenSach(p.n) || C.CHARS[p.nv].ten, nv: p.nv, bot: false })), ...bots.map(nv => ({ n: C.CHARS[nv].ten, nv, bot: true }))];
        const table = { kind, local: true, ngay, me: kind === 'chuyen' ? -1 : 0, humans: people.map((_, i) => i), S: null, onRound: null, onChange: null, onStart: null };
        let chosen = {}, busy = false, closed = false, hat = '';
        table.seats = () => players.map(p => ({ ...p, off: false }));
        table.chosen = g => !!chosen[g] || !!(table.S && players[g]?.bot);
        table.pending = () => table.humans.filter(g => !chosen[g]);
        table.start = () => {
            chosen = {}; busy = false; hat = d ? d.hat : hatMoi();
            table.S = C.create({ players, rounds, doi: doi && players.length === 4, hat });
            table.onStart?.(table.S);
        };
        table.submit = async (g, move) => {
            if (busy || closed || !table.S || table.S.het || players[g].bot || chosen[g] || !C.legal(table.S, g, move)) return false;
            chosen[g] = { c: move.c, to: move.to, q: move.q ?? -1 };
            if (table.pending().length) { table.onChange?.(); return true; }
            busy = true;
            const prev = table.S, moves = players.map((p, i) => p.bot ? C.bot(prev, i, skillOf(p.nv), d ? seeded(hat, prev.r, i) : Math.random) : chosen[i]);
            const { S, ev } = C.resolve(prev, moves, d ? 0 : Math.floor(Math.random() * 1e9));
            table.S = S; chosen = {};
            try { await table.onRound?.({ prev, S, ev, moves }); } finally { busy = false; }
            if (!closed) table.onChange?.();
            return true;
        };
        table.leave = async () => { closed = true; };
        return table;
    }

    // ==================== NHIỀU MÁY ====================
    async function signIn() { await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously(); return auth.currentUser.uid; }
    function open(code, uid, name, nv) {
        const ref = db.ref('chenBan/' + code), kin = db.ref('chenKin/' + code), online = db.ref('.info/connected'), drift = db.ref('.info/serverTimeOffset');
        const table = { kind: 'mang', local: false, code, uid, seat: -1, data: null, me: -1, humans: [], S: null, onRound: null, onChange: null, onStart: null, onChat: null, onLost: null, connected: false, started: 0 };
        let closed = false, offset = 0, seated = false, sitting = false, game = 0, chain = Promise.resolve(), queued = 0, pending = Promise.resolve(), ticker = 0, roundAt = 0, filling = new Set(), heard = {};
        const now = () => Date.now() + offset, van = () => table.data?.van, ghe = i => table.data?.ghe?.[i];
        const off = i => { const s = ghe(i); return !s || (s.on === false && s.t < now() - 8000); };
        const isHost = () => table.data?.lai === String(table.seat);
        const flags = r => table.data?.xong?.[game]?.[r] || {};
        const seatsOfGame = () => { const v = van(); return v ? Array.from({ length: v.so }, (_, i) => v.ai[i]) : []; };

        // ---------- Ghế và kết nối ----------
        // Ngồi vào khi chợ đã tan thì chỉ xem phiên đó, kể cả khi ghế là của người vừa rời (ván nhớ người theo số ghế).
        // Ghi ở máy mình để tải lại trang vẫn nhớ. Vào giữa phiên thì đi tiếp ghế đó như trước.
        const XEM = 'lixi-chen-xem', dau = v => code + '/' + v.b;
        const ghiXem = v => { try { localStorage.setItem(XEM, dau(v)); } catch { /* Máy chặn lưu: tải lại trang thì mất dấu. */ } };
        const chiXem = v => { try { return localStorage.getItem(XEM) === dau(v); } catch { return false; } };
        let moiTan = ''; // vẫn nhớ trong lúc còn mở trang, kể cả khi máy chặn lưu
        async function daTan(v) { const f = (await ref.child(`xong/${v.id}/${v.vong}`).get()).val() || {}; return Array.from({ length: v.so }, (_, g) => g).every(g => f[g]); }
        const person = () => ({ u: uid, n: name, nv, on: true, t: stamp() });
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
            const [people, playing] = (await Promise.all(['ghe', 'van'].map(p => ref.child(p).get()))).map(x => x.val() || {});
            const all = [0, 1, 2, 3], old = all.find(i => people[i]?.u === uid);
            const inGame = playing.ai ? Object.values(playing.ai).map(a => Number(a.g)) : [];
            const free = all.filter(i => !people[i] || (people[i].on === false && people[i].t < now() - 61000)).sort((a, b) => inGame.includes(b) - inGame.includes(a) || a - b);
            const tryOrder = old === undefined ? free : [old, ...free];
            if (!tryOrder.length) throw new Error('Bàn đã đủ bốn người. Rủ nhau mở bàn khác nhé.');
            if (attempt > 1) throw new Error('Chưa kết nối được với bàn. Thử lại nhé.');
            if (old === undefined && playing.id && await daTan(playing)) { moiTan = dau(playing); ghiXem(playing); }
            for (const i of tryOrder) try {
                const dung = all.filter(j => j !== i && people[j]).map(j => people[j].nv);
                if (dung.includes(nv)) nv = Object.keys(C.CHARS).find(k => !dung.includes(k)) || nv; // hai người không chung một mặt
                await take(i); return;
            } catch (error) { if (!denied(error)) throw error; }
            }
        }
        table.seats = () => {
            const list = seatsOfGame();
            if (!list.length) return [];
            return list.map(a => { const i = a.g === 'x' ? -1 : Number(a.g), s = i >= 0 ? ghe(i) : null; return { n: a.n, nv: a.nv, bot: a.g === 'x', off: a.g !== 'x' && off(i), noi: s?.on === false, lobby: i }; });
        };
        const mySeat = () => { const list = seatsOfGame(); return list.findIndex(a => a.g === String(table.seat)); };
        table.chosen = g => !!(table.S && flags(table.S.r)[g]);

        // ---------- Đọc dữ liệu và diễn ván ----------
        function begin() {
            const v = van(); game = v.id;
            const players = seatsOfGame();
            table.S = C.create({ players, rounds: v.vong, doi: v.doi, hat: v.hat });
            table.khach = moiTan === dau(v) || chiXem(v); // tới sau khi phiên này đã tan
            table.me = table.khach ? -1 : mySeat(); table.humans = table.me >= 0 ? [table.me] : []; roundAt = Date.now(); filling = new Set(); queued = table.S.r;
            if (!table.khach) table.onStart?.(table.S); // khách tới sau ở lại phòng chờ, khỏi bị mở bảng của phiên đã tan
        }
        function advance() {
            const v = van();
            if (!v?.id || closed) return;
            if (v.id !== game) { begin(); }
            const S = table.S;
            if (!S || S.het || queued > S.r) return;
            const f = flags(S.r);
            if (seatsOfGame().some((_, g) => !f[g])) return;
            queued = S.r + 1;
            const at = game;
            chain = chain.then(async () => {
                await pending.catch(() => {});
                if (closed || at !== game) return;
                const r = table.S.r;
                let moves, muoi;
                for (let i = 0; ; i++) {
                    try {
                        const [k, x] = await Promise.all([kin.child(at + '/' + r).get(), ref.child(`xong/${at}/${r}`).get()]);
                        moves = seatsOfGame().map((_, g) => k.val()?.[g]); muoi = Object.values(x.val() || {}).reduce((a, b) => (a + b) % 1000000007, 0);
                        break;
                    } catch (error) { if (i > 6 || closed) throw error; await new Promise(done => setTimeout(done, 400 + i * 300)); }
                }
                if (closed || at !== game) return;
                const prev = table.S, out = C.resolve(prev, moves, muoi);
                table.S = out.S;
                // Vừa vào lại giữa ván thì các phiên cũ tính nhanh, không diễn lại
                const behind = !out.S.het && seatsOfGame().every((_, g) => flags(out.S.r)[g]);
                await doiDien(table.onRound?.({ prev, S: out.S, ev: out.ev, moves, nhanh: behind || anTab() }));
                roundAt = Date.now();
                if (!closed && at === game) { table.onChange?.(); advance(); }
            }).catch(() => { queued = 0; if (!closed) table.onChange?.(); });
        }
        const listen = snap => {
            if (closed) return;
            table.data = snap.val();
            if (!table.data) { if (seated) table.onLost?.('Bàn đã dọn.'); return; }
            if (seated && !sitting && ghe(table.seat)?.u !== uid && table.connected) { table.onLost?.(); return; }
            // Tin của mình đã hiện ngay lúc gửi, ở đây chỉ nhận tin người khác.
            // Che số lại lúc nhận: máy tự viết thẳng vào kho thì không qua bước che lúc gửi.
            for (const [i, m] of Object.entries(table.data.chat || {})) if (Number(i) !== table.seat && m && heard[i] !== m.t) { if (heard[i] !== undefined || now() - m.t < 8000) table.onChat?.(Number(i), tidy(m.s)); heard[i] = m.t; }
            table.onChange?.();
            advance();
        };
        async function write(g, move) { // lựa chọn kín trước, cờ "đã chốt" sau
            const S = table.S, at = game;
            await kin.child(`${at}/${S.r}/${g}`).set({ c: move.c, to: move.to, q: move.q ?? -1 });
            await ref.child(`xong/${at}/${S.r}/${g}`).set(stamp());
        }
        table.submit = async (g, move) => {
            const S = table.S;
            if (closed || !S || S.het || g !== table.me || table.chosen(g) || queued > S.r || !C.legal(S, g, move)) return false;
            pending = write(g, move);
            try { await pending; return true; } catch { App.showToast('Chưa gửi được. Kiểm tra mạng rồi chốt lại nhé.', 'error'); return false; }
        };
        // Chủ bàn đi hộ ghế máy, ghế rớt mạng và người chốt quá lâu
        function host() {
            const S = table.S, v = van();
            if (!isHost()) {
                const lai = Number(table.data?.lai);
                if (seated && table.data && off(lai) && table.seat >= 0 && Object.entries(table.data.ghe || {}).filter(([i]) => !off(Number(i))).map(([i]) => Number(i)).sort()[0] === table.seat) ref.child('lai').set(String(table.seat)).catch(() => {});
                return;
            }
            if (!S || S.het || v?.id !== game || queued > S.r) return;
            const f = flags(S.r), mine = f[table.me], late = mine && now() - mine > 31000 || Date.now() - roundAt > ROUND_MS;
            seatsOfGame().forEach((a, g) => {
                const key = `${game}/${S.r}/${g}`;
                if (f[g] || filling.has(key)) return;
                const bot = a.g === 'x', gone = !bot && off(Number(a.g));
                if (!bot && !gone && !late) return;
                if (bot && Date.now() - roundAt < 900) return;
                filling.add(key);
                const move = C.bot(S, g, bot ? skillOf(a.nv) : .5);
                pending = write(g, bot ? move : { ...move, q: -1 }).catch(() => { filling.delete(key); });
            });
        }
        table.deadline = () => table.S && !table.S.het && !table.chosen(table.me) ? Math.max(0, Math.ceil((roundAt + ROUND_MS - Date.now()) / 1000)) : 0;

        // ---------- Sảnh chờ và mở ván ----------
        /** Chủ bàn mở ván. opts: { vong, doi, them: số máy lấp chỗ } */
        table.begin = async ({ vong = 10, doi = false, them = 0 } = {}) => {
            const people = Object.entries(table.data?.ghe || {}).filter(([, s]) => s.on !== false).map(([i, s]) => ({ g: String(i), n: s.n, nv: s.nv }));
            const used = people.map(p => p.nv), pool = Object.keys(C.CHARS).filter(k => !used.includes(k));
            const extra = Math.max(0, Math.min(SEATS - people.length, them));
            for (let i = 0; i < extra; i++) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; people.push({ g: 'x', n: C.CHARS[k].ten, nv: k }); }
            if (people.length < 2) throw new Error('Cần ít nhất hai người (hoặc thêm một họ hàng máy).');
            const id = (van()?.id || 0) + 1;
            // cho: ghế trong ván -> ghế ở bàn, để bảng nói chuyện biết thắp sáng mặt ai
            await ref.child('van').set({ b: stamp(), id, ma: String(id), hat: hatMoi(), vong, doi: !!doi && people.length === 4, so: people.length, ai: Object.fromEntries(people.map((p, i) => [i, p])), cho: Object.fromEntries(people.flatMap((p, i) => p.g === 'x' ? [] : [[i, Number(p.g)]])) });
        };
        // Hết ván: khách báo muốn chơi tiếp bằng số ván vừa xong
        table.ready = () => ref.child(`ghe/${table.seat}/san`).set(van().id).catch(() => App.showToast('Chưa gửi được. Kiểm tra mạng rồi bấm lại nhé.', 'error'));
        table.sanSang = () => [0, 1, 2, 3].filter(i => ghe(i) && ghe(i).on !== false).map(i => ({ i, san: table.data.lai === String(i) || ghe(i).san === van()?.id }));
        table.chat = text => { const s = tidy(text); if (!s || table.seat < 0) return Promise.resolve(); table.onChat?.(table.seat, s); return ref.child('chat/' + table.seat).set({ t: stamp(), s }).catch(() => {}); };
        table.setChar = next => { nv = next; return table.seat >= 0 ? ref.child(`ghe/${table.seat}/nv`).set(next).catch(() => {}) : Promise.resolve(); };
        table.mail = () => db.ref('chenThoai/' + code);
        table.voice = v => ref.child(`ghe/${table.seat}/v`).set(v);
        // Chỉ ngồi lại sau một lần rớt mạng thật: lần báo "đã nối" đầu tiên là lúc vừa ngồi xong.
        let rot = false;
        const back = async snap => {
            table.connected = !!snap.val(); if (closed) return;
            if (!table.connected) rot = true;
            if (!table.connected || !rot || !seated || sitting) { table.onChange?.(); return; }
            rot = false; sitting = true;
            try { await sit(); } catch { if (!closed) table.onLost?.(); } finally { sitting = false; }
        };
        const giay = snap => { offset = snap.val() || 0; };
        async function watch() {
            seated = true;
            drift.on('value', giay); online.on('value', back); ref.on('value', listen, () => { if (!closed) table.onLost?.('Bàn này đã đóng.'); });
            ticker = setInterval(() => { if (!closed && table.data) host(); }, 700);
        }
        table.create = async () => {
            await ref.set({ tao: stamp(), lai: '0', ghe: { 0: person() } });
            table.seat = 0; await ref.child('ghe/0').onDisconnect().update({ on: false, t: stamp() }); await watch();
        };
        table.join = async () => {
            const co = await ref.child('tao').get().catch(error => { if (denied(error)) throw new Error('Bàn này mở đã hơn một ngày nên đóng rồi. Mở bàn mới nhé.'); throw error; });
            if (!co.val()) throw new Error('Không thấy bàn này. Kiểm tra lại mã giúp mình nhé.');
            await sit(); await watch();
        };
        table.leave = async () => {
            if (closed) return; table.onGone?.(); closed = true; clearInterval(ticker);
            if (typeof Moi !== 'undefined') Moi.roi(code);
            drift.off('value', giay); online.off('value', back); ref.off('value', listen);
            try {
                if (table.seat >= 0) {
                    const spot = ref.child('ghe/' + table.seat);
                    // Rời ghế trước rồi mới hỏi máy chủ còn ai: mấy người rời sát nhau thì bản trên máy chưa kịp biết nhau đã đi.
                    // Chủ bàn mới do người còn lại tự nhận (quy tắc chỉ cho ghi "lai" là ghế của chính mình).
                    await spot.onDisconnect().cancel(); await spot.remove();
                    const left = Object.values((await ref.child('ghe').get()).val() || {}).some(s => s.u !== uid && s.on !== false);
                    if (!left) await db.ref().update({ ['chenBan/' + code]: null, ['chenKin/' + code]: null, ['chenThoai/' + code]: null });
                }
            } catch { /* Máy chủ tự đánh dấu vắng mặt khi mất kết nối. */ }
            table.release?.(); // nhường chỗ nối cho bàn khác
        };
        return table;
    }
    const newCode = () => { const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from(crypto.getRandomValues(new Uint32Array(6)), n => letters[n % 24]).join(''); };
    // Gói miễn phí chỉ cho 100 máy nối cùng lúc: mỗi bàn giữ một chỗ, rời bàn hay vào không được thì nhả.
    async function seatAt(table, work) {
        table.release = await RoomService.hold();
        try { await work(); return table; } catch (error) { table.release(); throw error; }
    }
    async function create(name, nv) {
        const uid = await signIn();
        for (let i = 0; ; i++) { const table = open(newCode(), uid, tenSach(name), nv); try { return await seatAt(table, () => table.create()); } catch (error) { if (!denied(error) || i > 3) throw error; } }
    }
    async function join(code, name, nv) { const table = open(code, await signIn(), tenSach(name), nv); return seatAt(table, () => table.join()); }

    return { local, create, join, daily, dayKey, par, skillOf, tidy, seeded };
})();
if (typeof module !== 'undefined') module.exports = ChenBan;
