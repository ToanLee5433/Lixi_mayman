// Luật hai trò bài: Tiến lên miền Nam và Lá Cuối. Chạy được bằng node, không đụng tới giao diện hay mạng.
// Máy nào cũng tự tính lại ván từ danh sách nước đi công khai, nên trạng thái ở đây chỉ chứa điều cả bàn đều thấy.
const BaiCore = (() => {
    const pad = i => String(i).padStart(3, '0');
    const sum = list => list.reduce((a, b) => a + b, 0);
    const unique = list => new Set(list).size === list.length;
    function below(n) { // Số ngẫu nhiên đều từ 0 đến n - 1.
        const box = new Uint32Array(1), limit = Math.floor(2 ** 32 / n) * n;
        do crypto.getRandomValues(box); while (box[0] >= limit);
        return box[0] % n;
    }
    function shuffled(n) {
        const list = Array.from({ length: n }, (_, i) => i);
        for (let i = n - 1; i > 0; i--) { const j = below(i + 1); [list[i], list[j]] = [list[j], list[i]]; }
        return list;
    }
    // Một lớp xáo: p đổi vị trí thành số kế tiếp, v là chiều ngược lại để quy tắc máy chủ dò chủ lá bài.
    function layer(n) {
        const p = {}, v = {};
        shuffled(n).forEach((to, from) => { p[pad(from)] = pad(to); v[pad(to)] = pad(from); });
        return { p, v };
    }

    // ==================== TIẾN LÊN MIỀN NAM ====================
    // Lá 0..51: số = floor(id / 4) với 0 là 3, 11 là A, 12 là 2 (heo). Chất = id % 4: bích, chuồn, rô, cơ.
    const TienLen = (() => {
        const cards = 52, deal = 13, rank = id => id >> 2, suit = id => id & 3, HEO = 12;
        const names = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'], suits = ['bích', 'chuồn', 'rô', 'cơ'];
        const nameOf = id => `${names[rank(id)]} ${suits[suit(id)]}`;
        const places = { 2: [3, -3], 3: [3, 0, -3], 4: [3, 1, -1, -3] };

        function classify(ids) {
            const list = [...ids].sort((a, b) => a - b), n = list.length, r = list.map(rank), top = list[n - 1];
            if (!n || !unique(list)) return null;
            if (r.every(x => x === r[0])) return n > 4 ? null : { type: ['le', 'doi', 'ba', 'tu'][n - 1], len: 1, top };
            if (r[n - 1] === HEO) return null;
            if (n >= 3 && r.every((x, i) => x === r[0] + i)) return { type: 'sanh', len: n, top };
            if (n >= 6 && n % 2 === 0 && r.every((x, i) => x === r[0] + (i >> 1))) return { type: 'thong', len: n / 2, top };
            return null;
        }
        const isBomb = k => k.type === 'tu' || k.type === 'thong';
        const heo = k => rank(k.top) === HEO && ['le', 'doi', 'ba', 'tu'].includes(k.type);
        const pigs = ids => sum(ids.filter(id => rank(id) === HEO).map(id => suit(id) < 2 ? 1 : 2));
        // Giá của bài bị chặt: heo đen 1, heo đỏ 2, tứ quý và 3 đôi thông 3, 4 đôi thông trở lên 4.
        const worth = (k, ids) => k.type === 'thong' ? (k.len > 3 ? 4 : 3) : rank(k.top) === HEO ? pigs(ids) : k.type === 'tu' ? 3 : 0;
        function beats(a, b) {
            if (a.type === b.type && a.len === b.len) return a.top > b.top;
            if (a.type === 'thong' && b.type === 'thong') return a.len > b.len;
            if (a.type === 'thong' && a.len > 3 && b.type === 'tu') return rank(b.top) !== HEO;
            if (a.type === 'tu' && b.type === 'thong') return b.len === 3;
            if (rank(b.top) !== HEO) return false;
            if (b.type === 'le') return isBomb(a);
            if (b.type === 'doi') return a.type === 'tu' || (a.type === 'thong' && a.len > 3);
            return false;
        }
        function instant(hand) { // Tới trắng
            if (hand.length !== deal) return null;
            const count = Array(13).fill(0); hand.forEach(id => count[rank(id)]++);
            if (count[HEO] === 4) return 'Tứ quý heo';
            if (count.slice(0, 12).every(Boolean)) return 'Sảnh rồng';
            for (let i = 0, run = 0; i < 12; i++) { run = count[i] > 1 ? run + 1 : 0; if (run === 5) return 'Năm đôi thông'; }
            return sum(count.map(c => c >> 1)) >= 6 ? 'Sáu đôi' : null;
        }

        // dau = -1: ván đầu bốn người, ai cầm 3 bích thì đi trước.
        // dem = true là kiểu Đếm lá: có người hết bài là xong ván, mỗi lá còn trên tay thì người đó mất 1 điểm cho người thắng.
        function create({ n, dau = -1, chong: dem = false }) {
            const fill = value => Array(n).fill(value);
            return { game: 'tienlen', n, counts: fill(deal), turn: dau, phase: dau < 0 ? 'cho3' : 'choi', must: -1, last: null, passed: fill(false), played: fill(false), done: [], cong: [], dead: [], rank: [], chop: null, used: {}, score: fill(0), queue: [], win: '', vong: 1, ...(dem ? { dem: true } : {}) };
        }
        const active = (s, g) => !s.done.includes(g) && !s.cong.includes(g) && !s.dead.includes(g);
        const actives = s => Array.from({ length: s.n }, (_, i) => i).filter(g => active(s, g));
        const fresh = (s, ids) => unique(ids) && ids.every(id => Number.isInteger(id) && id >= 0 && id < cards && !s.used[id]);
        // Kiểm tra một bộ bài. Trả về { kind } hoặc { why } là câu giải thích cho người chơi.
        function check(s, g, ids) {
            if (s.phase !== 'choi' || !active(s, g)) return { why: 'Chưa đánh được lúc này.' };
            if (!ids.length) return { why: 'Chọn lá muốn đánh đã.' };
            const kind = classify(ids);
            if (!kind) return { why: 'Bộ này không có trong luật.' };
            if (!fresh(s, ids) || ids.length > s.counts[g]) return { why: 'Lá này đánh rồi.' };
            const free = g !== s.turn && kind.type === 'thong' && kind.len > 3 && s.last && s.last.g !== g && (heo(s.last) || isBomb(s.last));
            if (g !== s.turn && !free) return { why: 'Chưa tới lượt bạn.' };
            if (s.must >= 0 && !ids.includes(s.must)) return { why: 'Ván đầu phải đánh kèm 3 bích.' };
            if (s.last && !beats(kind, s.last)) return { why: s.last.type === kind.type && s.last.len === kind.len ? 'Nhỏ hơn bài trên bàn.' : 'Không cùng kiểu với bài trên bàn.' };
            return { kind };
        }
        const pay = (s, from, to, amount) => { s.score[from] -= amount; s.score[to] += amount; };
        function settle(s, events) { if (s.chop) { pay(s, s.chop.v, s.chop.g, s.chop.pot); events.push({ t: 'tra', ...s.chop }); s.chop = null; } }
        function openTrick(s, lead, events) {
            settle(s, events); s.last = null; s.passed.fill(false); s.vong++;
            for (let i = 0; i < s.n; i++) { const g = (lead + i) % s.n; if (active(s, g)) { s.turn = g; break; } }
            events.push({ t: 'vong', g: s.turn });
        }
        function advance(s, from, events) {
            for (let i = 1; i <= s.n; i++) {
                const g = (from + i) % s.n;
                if (s.last && g === s.last.g) { openTrick(s, g, events); return; }
                if (active(s, g) && !s.passed[g]) { s.turn = g; return; }
            }
            openTrick(s, from, events);
        }
        // Ai đi sau người đang tới lượt, để bàn gắn nhãn "Kế". -1 là không có ai khác.
        function after(s) {
            if (s.phase !== 'choi' || s.turn < 0) return -1;
            for (let i = 1; i < s.n; i++) { const g = (s.turn + i) % s.n; if (active(s, g) && !s.passed[g]) return g; }
            return -1;
        }
        function finish(s, events) {
            settle(s, events);
            s.rank = [...s.done, ...actives(s), ...s.cong, ...s.dead];
            if (s.dem) { const top = s.rank[0]; s.rank = [top, ...s.rank.slice(1).sort((a, b) => s.dead.includes(a) - s.dead.includes(b) || s.counts[a] - s.counts[b])]; s.rank.slice(1).forEach(g => pay(s, g, top, s.counts[g])); }
            else { const points = places[s.n]; s.rank.forEach((g, i) => { s.score[g] += points[i]; }); }
            s.queue = s.rank.filter(g => s.counts[g] && !s.dead.includes(g));
            s.last = null; events.push({ t: 'xong' }); reveal(s);
        }
        function reveal(s) { if (s.queue.length) { s.phase = 'lat'; s.turn = s.queue[0]; } else { s.phase = 'het'; s.turn = -1; } }
        const ended = s => actives(s).length < 2;

        // Trả về danh sách sự kiện, hoặc null nếu nước đi sai luật (trạng thái giữ nguyên).
        function apply(s, m) {
            const events = [], { g } = m, ids = m.c || [];
            if (!Number.isInteger(g) || g < 0 || g >= s.n) return null;
            if (m.k === 'co') {
                if (s.phase !== 'cho3' || ids.length !== 1 || ids[0] !== 0) return null;
                s.phase = 'choi'; s.turn = g; s.must = 0; return [{ t: 'co', g }];
            }
            if (m.k === 'trang') {
                if (!['choi', 'cho3'].includes(s.phase) || s.played[g] || !active(s, g) || !fresh(s, ids)) return null;
                const name = instant(ids); if (!name) return null;
                s.chop = null; s.score.fill(0);
                for (let i = 0; i < s.n; i++) if (i !== g) pay(s, i, g, s.dem ? s.counts[i] : 5);
                s.rank = [g, ...Array.from({ length: s.n }, (_, i) => i).filter(i => i !== g)]; s.win = name; s.phase = 'het'; s.turn = -1;
                return [{ t: 'trang', g, name }, { t: 'xong' }];
            }
            if (m.k === 'danh') {
                const { kind } = check(s, g, ids); if (!kind) return null;
                if (s.last && worth(s.last, s.last.c) && isBomb(kind)) {
                    s.chop = { pot: (s.chop?.pot || 0) + worth(s.last, s.last.c), g, v: s.last.g };
                    events.push({ t: 'chat', ...s.chop, heo: heo(s.last) });
                }
                ids.forEach(id => { s.used[id] = 1; });
                s.counts[g] -= ids.length; s.played[g] = true; s.passed[g] = false; s.must = -1;
                s.last = { ...kind, c: [...ids].sort((a, b) => a - b), g };
                events.unshift({ t: 'danh', g });
                if (!s.counts[g]) {
                    if (!s.done.length && !s.dem) actives(s).forEach(i => { if (i !== g && !s.played[i]) { s.cong.push(i); pay(s, i, g, 3); events.push({ t: 'cong', g: i }); } });
                    s.done.push(g); events.push({ t: 've', g, place: s.done.length });
                    if (s.dem || ended(s)) { finish(s, events); return events; }
                }
                advance(s, g, events); return events;
            }
            if (m.k === 'bo') {
                if (s.phase !== 'choi' || g !== s.turn || !s.last) return null;
                s.passed[g] = true; events.push({ t: 'bo', g }); advance(s, g, events); return events;
            }
            if (m.k === 'lat') {
                if (s.phase !== 'lat' || g !== s.turn || ids.length !== s.counts[g] || !fresh(s, ids)) return null;
                ids.forEach(id => { s.used[id] = 1; });
                const count = Array(13).fill(0); ids.forEach(id => count[rank(id)]++);
                const fee = s.dem ? 0 : pigs(ids) + 3 * count.slice(0, 12).filter(c => c === 4).length, to = s.rank[0];
                if (fee && to !== g) pay(s, g, to, fee);
                s.queue.shift(); reveal(s); return [{ t: 'lat', g, c: [...ids].sort((a, b) => a - b), fee: to === g ? 0 : fee }];
            }
            return null;
        }
        // Ghế gửi nước đi sai luật (chỉ có thể do sửa trang) bị mời khỏi ván và xếp chót.
        function kick(s, g) {
            const events = [{ t: 'duoi', g }]; if (s.dead.includes(g) || s.phase === 'het') return events;
            if (s.phase === 'lat') { s.dead.push(g); s.queue = s.queue.filter(i => i !== g); reveal(s); return events; }
            const mine = s.turn === g || s.phase === 'cho3'; s.done = s.done.filter(i => i !== g); s.dead.unshift(g);
            if (s.must >= 0 || s.phase === 'cho3') { s.must = -1; s.phase = 'choi'; }
            if (ended(s)) finish(s, events); else if (mine) advance(s, g, events);
            return events;
        }

        // ---------- Máy chơi: chỉ dùng bài trên tay mình và bài đã đánh ----------
        const memo = new Map();
        const weight = (type, r) => type === 'tu' || type === 'thong' ? .35 : r === HEO ? .15 : r === 11 ? .7 : r > 8 ? .9 : 1;
        function cost(count) { // Ước lượng số lượt cần để đánh hết bài
            const low = count.findIndex(Boolean); if (low < 0) return 0;
            const key = count.join(''); if (memo.has(key)) return memo.get(key);
            let best = Infinity;
            const attempt = (type, r, change) => { const next = [...count]; change(next); best = Math.min(best, weight(type, r) + cost(next)); };
            for (let k = 1; k <= count[low]; k++) attempt(['le', 'doi', 'ba', 'tu'][k - 1], low, c => { c[low] -= k; });
            for (let end = low; end < 12 && count[end]; end++) if (end - low > 1) attempt('sanh', end, c => { for (let i = low; i <= end; i++) c[i]--; });
            for (let end = low; end < 12 && count[end] > 1; end++) if (end - low > 1) attempt('thong', end, c => { for (let i = low; i <= end; i++) c[i] -= 2; });
            if (memo.size > 60000) memo.clear();
            memo.set(key, best); return best;
        }
        const tally = hand => { const count = Array(13).fill(0); hand.forEach(id => count[rank(id)]++); return count; };
        function combos(hand) {
            const by = Array.from({ length: 13 }, () => []), list = []; [...hand].sort((a, b) => a - b).forEach(id => by[rank(id)].push(id));
            by.forEach(group => {
                group.forEach(id => list.push([id]));
                for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) list.push([group[i], group[j]]);
                if (group.length === 3) list.push([...group]); if (group.length === 4) { list.push(group.slice(0, 3), group.slice(1), [...group]); }
            });
            for (let a = 0; a < 10; a++) {
                for (let b = a; b < 12 && by[b].length; b++) if (b - a > 1) { const body = by.slice(a, b).map(x => x[0]); by[b].forEach(top => list.push([...body, top])); }
                for (let b = a; b < 12 && by[b].length > 1; b++) if (b - a > 1) { const body = by.slice(a, b).flatMap(x => x.slice(0, 2)); list.push([...body, ...by[b].slice(0, 2)]); if (by[b].length > 2) list.push([...body, ...by[b].slice(-2)]); }
            }
            return list;
        }
        const legal = (s, g, hand) => combos(hand).filter(ids => check(s, g, ids).kind);
        // Đếm bài: trong những lá chưa thấy, còn ai có bộ cùng kiểu lớn hơn không (chưa kể hàng chặt heo).
        function unseen(s, hand) { const by = Array.from({ length: 13 }, () => []); for (let id = 0; id < cards; id++) if (!s.used[id] && !hand.includes(id)) by[rank(id)].push(id); return by; }
        function holds(kind, by, most) {
            const r = rank(kind.top), need = { le: 1, doi: 2, ba: 3, tu: 4 }[kind.type];
            if (need) { if (need > most) return true; return by[r].filter(id => id > kind.top).length === 0 || (need > 1 && by[r].length < need) ? !by.slice(r + 1).some(x => x.length >= need) : false; }
            const size = kind.type === 'thong' ? 2 : 1, long = kind.len; if (size * long > most) return true;
            for (let end = r; end < 12; end++) { if (end === r && !by[r].some(id => id > kind.top)) continue; let ok = true; for (let i = end - long + 1; i <= end && ok; i++) ok = by[i].length >= size; if (ok) return false; }
            return true;
        }
        // Tàn cuộc: chia bài còn lại thành các bộ mà chỉ bộ cuối cùng có thể bị chặn. Tìm được thì chắc về.
        function sure(hand, by, most, first) {
            const danger = by.some(x => x.length === 4) || by.some((x, i) => i < 10 && [0, 1, 2].every(k => by[i + k].length > 1 && i + k < 12)); let budget = 1500;
            const go = (rest, slack) => {
                if (!rest.length) return true; if (--budget < 0) return false; const low = Math.min(...rest);
                return combos(rest).some(ids => { if (!ids.includes(low)) return false; const k = classify(ids), top = holds(k, by, most) && !(danger && rank(k.top) === HEO); return (top || slack > 0) && go(rest.filter(id => !ids.includes(id)), top ? slack : slack - 1); });
            };
            const k = classify(first), strong = holds(k, by, most) && !(danger && rank(k.top) === HEO); return strong && go(hand.filter(id => !first.includes(id)), 1);
        }
        // Xếp các nước hợp lệ từ khôn tới dại. Dùng cho máy, cho nút Gợi ý và khi hết giờ.
        function ranked(s, g, hand) {
            const now = cost(tally(hand)), rivals = actives(s).filter(i => i !== g).map(i => s.counts[i]), danger = Math.min(...rivals), most = Math.max(...rivals), by = unseen(s, hand);
            return legal(s, g, hand).map(ids => {
                const kind = classify(ids), r = rank(kind.top), rest = cost(tally(hand.filter(id => !ids.includes(id)))), strong = holds(kind, by, most);
                let score;
                if (rest === 0) score = 100;
                else if (hand.length < 10 && sure(hand, by, most, ids)) score = 60 - ids.length * .01 - r * .001;
                else if (!s.last) score = 5 - (weight(kind.type, r) + rest - now) * 1.2 - r * .07 + ids.length * .03 - (danger === 1 && kind.type === 'le' ? 2 + (12 - r) * .25 : 0) - (danger === 2 && kind.type === 'doi' && !strong ? .5 : 0) - (isBomb(kind) || r === HEO ? 1.5 : 0);
                else if (isBomb(kind) && s.last.type !== kind.type) score = 6;
                else score = now - rest - r * .02 + (danger < 4 ? .8 : 0) + (strong && now < 4 ? .35 : 0) + (r === HEO ? (danger < 8 || hand.length < 8 || rank(s.last.top) > 9 ? .3 : -.6) : 0);
                return { ids, score };
            }).sort((a, b) => b.score - a.score || a.ids[a.ids.length - 1] - b.ids[b.ids.length - 1]);
        }
        function bot(s, g, hand, skill = 1, random = Math.random) {
            if (s.phase === 'cho3') return hand.includes(0) ? { k: 'co', c: [0] } : null;
            if (s.phase === 'lat') return s.turn === g ? { k: 'lat', c: [...hand] } : null;
            if (s.phase !== 'choi') return null;
            if (!s.played[g] && instant(hand)) return { k: 'trang', c: [...hand] };
            if (s.turn !== g) return null;
            const list = ranked(s, g, hand);
            if (!s.last) return { k: 'danh', c: (list.length > 1 && random() > skill ? list[1 + Math.floor(random() * Math.min(3, list.length - 1))] : list[0]).ids };
            if (!list.length || list[0].score < .35 || random() > skill + .12) return { k: 'bo' };
            return { k: 'danh', c: list[0].ids };
        }
        function timeout(s, g, hand) { // Hết giờ: bỏ lượt, hoặc đánh lá nhỏ nhất nếu đang mở vòng
            if (s.phase !== 'choi' || s.turn !== g) return bot(s, g, hand);
            if (s.last) return { k: 'bo' };
            return { k: 'danh', c: [s.must >= 0 ? s.must : Math.min(...hand)] };
        }
        // Tách bài trên tay thành các bộ ít lượt nhất, để nút Xếp bộ bày ra.
        function split(hand) {
            const by = Array.from({ length: 13 }, () => []), out = []; [...hand].sort((a, b) => a - b).forEach(id => by[rank(id)].push(id));
            for (;;) {
                const count = by.map(x => x.length), low = count.findIndex(Boolean); if (low < 0) return out.sort((a, b) => a.length < 2 ? b.length < 2 ? a[0] - b[0] : 1 : b.length < 2 ? -1 : a[0] - b[0]);
                let best = null; const attempt = (type, r, take) => { const next = count.map((n, i) => n - (take[i] || 0)), c = weight(type, r) + cost(next) - Object.keys(take).length * .001; if (!best || c < best.c) best = { c, take }; };
                for (let k = 1; k <= count[low]; k++) attempt(['le', 'doi', 'ba', 'tu'][k - 1], low, { [low]: k });
                for (const [type, need] of [['sanh', 1], ['thong', 2]]) { const take = {}; for (let end = low; end < 12 && count[end] >= need; end++) { take[end] = need; if (end - low > 1) attempt(type, end, { ...take }); } }
                out.push(Object.entries(best.take).flatMap(([r, k]) => by[r].splice(0, k)));
            }
        }
        return { after, id: 'tienlen', cards, deal, max: 4, legal, split, rank, suit, names, suits, nameOf, classify, beats, check, instant, create, apply, kick, bot, ranked, timeout, cost: hand => cost(tally(hand)), start: n => n * deal };
    })();

    // ==================== LÁ CUỐI ====================
    // 108 lá: bốn màu hoa, mỗi màu một số 0, hai bộ 1–9 và hai lá mỗi loại Ngủ nướng, Quay xe, Khách tới; thêm 4 Đổi gió, 4 Họ hàng (không làm lá mở đầu).
    const LaCuoi = (() => {
        const cards = 108, deal = 7, colours = ['Đào', 'Mai', 'Trúc', 'Mây'];
        const titles = { ngu: 'Ngủ nướng', quay: 'Quay xe', hai: 'Khách tới', gio: 'Đổi gió', bon: 'Họ hàng' };
        const face = id => {
            if (id >= 100) return { c: -1, v: id < 104 ? 'gio' : 'bon' };
            const c = Math.floor(id / 25), i = id % 25;
            return { c, v: i < 19 ? String(i > 9 ? i - 9 : i) : i < 21 ? 'ngu' : i < 23 ? 'quay' : 'hai' };
        };
        const points = id => ({ bon: 4, hai: 2 })[face(id).v] || 1; // đếm lá: mỗi lá 1 điểm, cộng 2 là 2, cộng 4 là 4
        const nameOf = id => { const { c, v } = face(id); return c < 0 ? titles[v] + (v === 'bon' ? ' cộng 4' : '') : `${titles[v] || v} ${colours[c]}${v === 'hai' ? ' cộng 2' : ''}`; };
        function create({ n, dau = 0, chong = true }) {
            const fill = value => Array(n).fill(value);
            return { game: 'lacuoi', n, chong, dau, counts: fill(deal), dir: 1, turn: -1, phase: 'mo', colour: -1, top: -1, pend: 0, next: n * deal + 1, drew: false, idle: 0, vul: -1, owe: fill(0), dead: [], rank: [], used: {}, points: fill(0), score: fill(0), queue: [], win: '' };
        }
        const active = (s, g) => !s.dead.includes(g), left = s => cards - s.next;
        const actives = s => Array.from({ length: s.n }, (_, i) => i).filter(g => active(s, g));
        function step(s, from, times = 1) { let g = from; while (times) { g = (g + s.dir + s.n) % s.n; if (active(s, g)) times--; } return g; }
        function fits(s, id) {
            const a = face(id), b = face(s.top);
            if (s.pend) return s.chong && (a.v === 'bon' || (a.v === 'hai' && b.v === 'hai'));
            return a.c < 0 || s.colour < 0 || a.c === s.colour || a.v === b.v;
        }
        function check(s, g, ids) {
            if (s.phase !== 'choi' || g !== s.turn) return { why: 'Chưa tới lượt bạn.' };
            if (ids.length !== 1) return { why: 'Mỗi lượt đánh một lá thôi.' };
            const id = ids[0];
            if (!Number.isInteger(id) || id < 0 || id >= cards || s.used[id]) return { why: 'Lá này đánh rồi.' };
            if (s.owe[g]) return { why: 'Rút bài phạt trước đã.' };
            if (!fits(s, id)) return { why: s.pend ? `Đỡ bằng lá cộng, không thì rút ${s.pend} lá.` : 'Phải cùng màu hoặc cùng số với lá trên bàn.' };
            return { kind: face(id) };
        }
        const moveTurn = (s, times = 1) => { s.turn = step(s, s.turn, times); s.drew = false; };
        const after = s => { if (s.phase !== 'choi' || s.turn < 0) return -1; const g = step(s, s.turn); return g === s.turn ? -1 : g; }; // người đi sau, theo chiều đang chơi
        function reveal(s, events) {
            if (s.queue.length) { s.phase = 'lat'; s.turn = s.queue[0]; return; }
            s.phase = 'het'; s.turn = -1;
            const order = actives(s).sort((a, b) => s.points[a] - s.points[b] || s.counts[a] - s.counts[b]), first = order[0];
            s.rank = [...order, ...s.dead]; s.dead.forEach(g => { s.points[g] = 10; });
            s.score.fill(0); s.rank.slice(1).forEach(g => { const pay = s.points[g] - s.points[first]; s.score[g] -= pay; s.score[first] += pay; });
            events.push({ t: 'xong' });
        }
        function finish(s, winner, events) {
            s.pend = 0; s.vul = -1; s.owe.fill(0);
            s.queue = actives(s).filter(g => g !== winner && s.counts[g]).sort((a, b) => (a - winner + s.n) % s.n - (b - winner + s.n) % s.n);
            if (actives(s).length < 2) s.queue = [];
            reveal(s, events);
        }
        function apply(s, m) {
            const events = [], { g } = m, ids = m.c || [];
            if (m.k === 'mo') { // Máy chủ bàn lật lá đầu
                const id = ids[0]; if (s.phase !== 'mo' || g !== 'm' || ids.length !== 1 || !(id >= 0 && id < cards)) return null;
                s.used[id] = 1; s.top = id; s.colour = face(id).c; s.phase = 'choi'; s.turn = s.dau; return [{ t: 'mo', g }];
            }
            if (!Number.isInteger(g) || g < 0 || g >= s.n || !active(s, g)) return null;
            if (m.k === 'lat') {
                if (s.phase !== 'lat' || g !== s.turn || ids.length !== s.counts[g] || !unique(ids) || ids.some(id => !(id >= 0 && id < cards) || s.used[id])) return null;
                ids.forEach(id => { s.used[id] = 1; }); s.points[g] = sum(ids.map(points)); s.queue.shift();
                events.push({ t: 'lat', g, c: [...ids].sort((a, b) => a - b), fee: s.points[g] }); reveal(s, events); return events;
            }
            if (s.phase !== 'choi') return null;
            if (m.k === 'ho') { if (s.vul !== g) return null; s.vul = -1; return [{ t: 'ho', g }]; }
            if (m.k === 'bat') {
                if (s.vul < 0 || s.vul !== m.d || g === m.d) return null;
                s.owe[m.d] = Math.min(2, left(s)); s.vul = -1; return [{ t: 'bat', g, d: m.d }];
            }
            if (m.k === 'rut') {
                const fine = s.owe[g] > 0, want = Math.min(left(s), fine ? s.owe[g] : g !== s.turn ? 0 : s.pend || (s.drew ? 0 : 1));
                if (want < 1 || m.tu !== s.next || m.den !== s.next + want) return null;
                s.next += want; s.counts[g] += want; s.idle = 0; events.push({ t: 'rut', g, m: want, fine, hit: !fine && s.pend > 0 });
                // Nọc cạn thì món phạt chưa rút cũng hết theo, không thì người bị phạt kẹt cứng: rút, đánh, bỏ đều không được.
                // (Nọc chỉ vơi đi khi có người rút, nên tính ở đây là đủ.)
                s.owe = s.owe.map(o => Math.min(o, left(s)));
                if (fine) { s.owe[g] = 0; return events; }
                s.vul = -1; if (s.pend) { s.pend = 0; moveTurn(s); } else s.drew = true;
                return events;
            }
            if (m.k === 'bo') {
                if (g !== s.turn || s.owe[g] || !(left(s) === 0 || (s.drew && !s.pend))) return null;
                s.pend = 0; s.vul = -1; s.idle++; events.push({ t: 'bo', g });
                if (left(s) === 0 && s.idle >= actives(s).length) { s.win = 'Hết nọc, ai ít điểm nhất thì thắng'; finish(s, -1, events); } else moveTurn(s);
                return events;
            }
            if (m.k !== 'danh' || !check(s, g, ids).kind) return null;
            const id = ids[0], { c, v } = face(id);
            if (c < 0 && !(Number.isInteger(m.x) && m.x >= 0 && m.x < 4)) return null;
            s.used[id] = 1; s.counts[g]--; s.top = id; s.colour = c < 0 ? m.x : c; s.vul = -1; s.idle = 0;
            events.push({ t: 'danh', g, v });
            if (!s.counts[g]) { events.push({ t: 've', g, place: 1 }); finish(s, g, events); return events; }
            if (s.counts[g] === 1) { if (m.h) events.push({ t: 'ho', g }); else s.vul = g; }
            if (v === 'hai') s.pend += 2; if (v === 'bon') s.pend += 4;
            if (v === 'quay') s.dir = -s.dir;
            moveTurn(s, v === 'ngu' || (v === 'quay' && actives(s).length === 2) ? 2 : 1);
            return events;
        }
        function kick(s, g) {
            const events = [{ t: 'duoi', g }]; if (!Number.isInteger(g) || !active(s, g) || s.phase === 'het') return events;
            if (s.phase === 'lat') { s.dead.push(g); s.queue = s.queue.filter(i => i !== g); reveal(s, events); return events; }
            const next = step(s, g); s.dead.unshift(g); s.owe[g] = 0; if (s.vul === g) s.vul = -1; if (s.dau === g) s.dau = next;
            if (actives(s).length < 2) finish(s, next, events); else if (s.turn === g) { s.turn = next; s.drew = false; s.pend = 0; }
            return events;
        }
        const bestColour = hand => { const count = [0, 0, 0, 0]; hand.forEach(id => { const { c } = face(id); if (c >= 0) count[c] += 1 + points(id) / 100; }); return count.indexOf(Math.max(...count)); };
        function ranked(s, g, hand) {
            const next = actives(s).length > 1 ? s.counts[step(s, g)] : 9, count = [0, 0, 0, 0]; hand.forEach(id => { const { c } = face(id); if (c >= 0) count[c]++; });
            return hand.filter(id => check(s, g, [id]).kind).map(id => {
                const { c, v } = face(id), attack = v === 'hai' || v === 'ngu' || v === 'quay';
                const score = c < 0 ? (next < 3 ? v === 'bon' ? 60 : 20 : hand.length < 4 ? 12 : -20) : count[c] * 3 + points(id) * .3 + (attack && next < 4 ? 25 : 0);
                return { ids: [id], score };
            }).sort((a, b) => b.score - a.score);
        }
        const draw = s => { const count = Math.min(left(s), s.pend || 1); return { k: 'rut', tu: s.next, den: s.next + count }; };
        const fine = (s, g) => ({ k: 'rut', tu: s.next, den: s.next + Math.min(left(s), s.owe[g]) });
        function bot(s, g, hand, skill = 1, random = Math.random) {
            if (s.phase === 'lat') return s.turn === g ? { k: 'lat', c: [...hand] } : null;
            if (s.phase !== 'choi') return null;
            if (s.owe[g]) return fine(s, g);
            if (s.turn !== g) return null;
            const list = ranked(s, g, hand);
            if (!list.length) return left(s) === 0 || (s.drew && !s.pend) ? { k: 'bo' } : draw(s);
            const id = (random() > skill ? list[Math.floor(random() * list.length)] : list[0]).ids[0], move = { k: 'danh', c: [id] };
            if (face(id).c < 0) move.x = bestColour(hand.filter(i => i !== id));
            if (hand.length === 2 && random() < .55 + skill * .4) move.h = 1;
            return move;
        }
        function timeout(s, g, hand) {
            if (s.phase !== 'choi' || s.owe[g] || s.turn !== g) return bot(s, g, hand);
            return left(s) === 0 || (s.drew && !s.pend) ? { k: 'bo' } : draw(s);
        }
        const badStart = id => face(id).v === 'bon'; // Họ hàng cộng 4 không được làm lá mở đầu, phải chia lại
        return { after, id: 'lacuoi', badStart, cards, deal, max: 6, colours, titles, face, points, nameOf, check, fits, create, apply, kick, bot, ranked, timeout, draw, fine, left, bestColour, start: n => n * deal + 1 };
    })();

    const games = { tienlen: TienLen, lacuoi: LaCuoi };
    // Chia sẵn chủ cho từng vị trí trong nọc, trước khi ai biết vị trí đó là lá gì.
    function owners(id, n) {
        const map = {}, game = games[id];
        for (let i = 0; i < n * game.deal; i++) map[pad(i)] = String(i % n);
        if (id === 'lacuoi') map[pad(n * game.deal)] = 'm';
        return map;
    }
    // Áp một nước đi, sai luật hoặc báo sai người đi kế thì ghế đó bị mời khỏi ván.
    function play(id, s, m) {
        const next = structuredClone(s), events = games[id].apply(next, m);
        if (events && (m.s === undefined || m.s === next.turn)) return { s: next, events, ok: true };
        const out = structuredClone(s);
        return { s: out, events: games[id].kick(out, m.g), ok: false };
    }
    return { games, TienLen, LaCuoi, layer, owners, pad, below, shuffled, play };
})();
if (typeof module !== 'undefined') module.exports = BaiCore;
