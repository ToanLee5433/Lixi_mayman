// Bàn đấu trực tiếp của Gộp quả. Mỗi bàn ở Realtime Database hoiBan/{mã}, tối đa tám ghế.
// Điểm do máy người chơi gửi lên nên chỉ để vui, không gắn với tiền hay phòng lì xì.
const GopBan = (() => {
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', seats = 8;
    const newCode = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => letters[n % letters.length]).join('');
    const denied = error => /permission/i.test(error?.code || error?.message || '');
    const stamp = () => firebase.database.ServerValue.TIMESTAMP;

    async function signIn() {
        await RoomService.connect();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.uid;
    }
    // Mỗi bàn giữ một chỗ nối, rời bàn hay vào không được thì nhả.
    async function seat(table, work) {
        const release = await RoomService.hold();
        table.release = release;
        try { await work(); return table; } catch (error) { release(); throw error; }
    }
    function open(code, uid, name) {
        const ref = db.ref('hoiBan/' + code), online = db.ref('.info/connected');
        const table = { code, uid, seat: -1, data: null, onChange: null, onLost: null };
        let mine = null, wantSeat = false, sitting = false, hits = {}, closed = false;
        const seatRef = () => ref.child('ghe/' + table.seat);
        const put = async index => {
            if (closed) return; // đã rời bàn thì không ngồi lại
            const spot = ref.child('ghe/' + index);
            // Gửi lời dặn dọn ghế rồi ghi ghế luôn, không đợi trả lời: máy chủ vẫn nhận đúng thứ tự mà đỡ một vòng mạng.
            try { await Promise.all([spot.onDisconnect().remove(), spot.set(mine)]); } catch (error) { await spot.onDisconnect().cancel().catch(() => {}); throw error; }
            if (closed) { await spot.onDisconnect().cancel(); await spot.remove(); return; } // rời đúng lúc đang ghi: dọn ngay
            table.seat = index;
        };
        async function sit(seen) { // seen: danh sách ghế vừa đọc cùng lúc với tao, khỏi hỏi lại một vòng
            mine = { u: uid, n: name, at: stamp(), r: 0, s: 0, h: 0, b: 0, o: 0, ...(mine ? { r: mine.r, s: mine.s, h: mine.h, b: mine.b, o: mine.o } : {}) };
            // Bị từ chối chưa chắc là hết ghế: đọc lại, còn ghế thì thử thêm một lượt rồi mới báo chưa nối được.
            for (let attempt = 0; ; attempt++) {
                const now = (attempt === 0 && seen || await ref.child('ghe').get()).val() || {};
                const order = Array.from({ length: seats }, (_, i) => i);
                const old = order.find(i => now[i]?.u === uid);
                const free = old === undefined ? order.filter(i => !now[i]) : [old];
                if (!free.length) throw new Error('Bàn đã đủ tám người. Rủ nhau mở bàn khác nhé.');
                if (attempt > 1) throw new Error('Chưa kết nối được với bàn. Thử lại nhé.');
                for (const index of free) {
                    try { await put(index); wantSeat = true; return; } catch (error) { if (!denied(error)) throw error; }
                }
            }
        }
        const listen = snap => {
            table.data = snap.val();
            if (closed) return;
            if (!table.data) { table.onLost?.(); return; }
            table.onChange?.(table.data);
        };
        // Mất mạng thì máy chủ dọn ghế, có mạng lại thì ngồi vào lại.
        let rot = false; // lần báo "đã nối" đầu tiên là lúc vừa ngồi xong, không ngồi lại
        const back = async snap => {
            if (!snap.val()) { rot = true; return; }
            if (!rot || !wantSeat || sitting || closed) return;
            rot = false; sitting = true;
            try { await sit(); } catch { if (!closed) table.onLost?.(); } finally { sitting = false; }
        };
        return Object.assign(table, {
            async create() {
                mine = { u: uid, n: name, at: stamp(), r: 0, s: 0, h: 0, b: 0, o: 0 };
                await ref.set({ tao: stamp(), ghe: { 0: mine } });
                table.seat = 0; wantSeat = true; await seatRef().onDisconnect().remove();
                ref.on('value', listen); online.on('value', back);
            },
            async join() {
                const [made, seen] = await Promise.all(['tao', 'ghe'].map(p => ref.child(p).get())).catch(error => { if (denied(error)) throw new Error('Bàn này mở đã hơn một ngày nên đóng rồi. Mở bàn mới nhé.'); throw error; });
                if (!made.val()) throw new Error('Không thấy bàn này. Kiểm tra lại mã giúp mình nhé.');
                await sit(seen); ref.on('value', listen); online.on('value', back);
            },
            start() {
                const last = table.data?.van?.r || 0;
                return ref.child('van').set({ r: last + 1, s: crypto.getRandomValues(new Uint32Array(1))[0], b: stamp() });
            },
            status(next) {
                Object.assign(mine, next); hits = next.r === hits.round ? hits : { round: next.r };
                return seatRef().update(next).catch(() => {});
            },
            hit(to, count, question, round) {
                if (hits.round !== round) hits = { round };
                hits[to] = Math.min(500, (hits[to] || 0) + count);
                return ref.child(`nem/${to}/${table.seat}`).set({ n: hits[to], q: question, r: round }).catch(() => {});
            },
            // Chủ bàn là người ngồi ghế nhỏ nhất đang có người.
            host: () => Number(Object.keys(table.data?.ghe || {}).sort((a, b) => a - b)[0]),
            // Rời bàn thì ngắt kết nối để nhường chỗ, vì gói miễn phí giới hạn số kết nối cùng lúc.
            async leave() {
                if (closed) return; closed = true; wantSeat = false;
                ref.off('value', listen); online.off('value', back);
                // Rời ghế trước rồi mới hỏi máy chủ còn ai: mấy người rời sát nhau thì bản trên máy chưa kịp biết nhau đã đi.
                try {
                    await seatRef().onDisconnect().cancel(); await seatRef().remove();
                    if (!(await ref.child('ghe').get()).exists()) await ref.remove();
                } catch { /* Máy chủ tự dọn ghế khi mất kết nối. */ }
                table.release?.();
            }
        });
    }
    async function create(name) {
        const uid = await signIn();
        for (let i = 0; ; i++) {
            const table = open(newCode(), uid, name);
            try { return await seat(table, () => table.create()); } catch (error) { if (!denied(error) || i > 3) throw error; }
        }
    }
    async function join(code, name) { const table = open(code, await signIn(), name); return seat(table, () => table.join()); }
    return { create, join, clean: text => String(text).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6), valid: code => /^[A-HJ-NP-Z]{6}$/.test(code) };
})();
