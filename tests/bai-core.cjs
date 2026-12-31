// Luật Tiến lên miền Nam và Lá Cuối, cách xáo bài nhiều lớp, và hàng nghìn ván máy đấu máy.
const assert = require('node:assert/strict');
const B = require('../bai-core.js'), { TienLen: T, LaCuoi: L } = B;
const id = text => { const suit = 'bcrh'.indexOf(text.at(-1)); return T.names.indexOf(text.slice(0, -1)) * 4 + suit; }; // b bích, c chuồn, r rô, h cơ
const C = text => text.split(' ').map(id), K = text => T.classify(C(text));
// --- Tiến lên: nhận bộ ---
assert.equal(K('3b').type, 'le'); assert.equal(K('3b 3h').type, 'doi'); assert.equal(K('2b 2c 2h').type, 'ba'); assert.equal(K('9b 9c 9r 9h').type, 'tu');
assert.equal(K('10b Jc Qr Kh Ab').len, 5); assert.equal(K('Kb Ac 2r'), null); assert.equal(K('3b 4c'), null); assert.equal(K('Ab 3c 4r'), null);
assert.equal(K('3b 3c 4b 4c 5b 5c').type, 'thong'); assert.equal(K('Kb Kc Ab Ac 2b 2c'), null); assert.equal(K('3b 3c 4b 4c'), null); assert.equal(K('3b 3b'), null);
// --- Tiến lên: chặn và chặt ---
const beat = (a, b, yes) => assert.equal(T.beats(K(a), K(b)), yes, `${a} > ${b}`);
beat('3c', '3b', true); beat('4b 4c', '3r 3h', true); beat('4b', '3r 3h', false); beat('4b 5b 6h', '4c 5c 6r', true); beat('4b 5b 6b 7b', '3b 4b 5b', false);
const three = '3b 3c 4b 4c 5b 5c', four = three + ' 6b 6c', quad = '7b 7c 7r 7h';
beat(three, '2h', true); beat(three, '2b 2h', false); beat(quad, '2b 2h', true); beat(four, '2b 2h', true); beat(four, quad, true); beat(quad, three, true); beat(three, quad, false); beat(quad, 'Ah', false); beat('2b 2c 2r', 'Ab Ac Ar', true); beat(four, 'Ah', false);
beat('4b 4c 5b 5c 6b 6c', three, true); beat(four, three, true); beat('8b 8c 8r 8h', quad, true); beat('2h', '2b', true);
// --- Tới trắng ---
assert.equal(T.instant(C('3b 4b 5b 6b 7b 8b 9b 10b Jb Qb Kb Ab Ac')), 'Sảnh rồng'); assert.equal(T.instant(C('2b 2c 2r 2h 3b 4b 5b 6b 7b 8b 9b Jb Qb')), 'Tứ quý heo');
assert.equal(T.instant(C('3b 3c 5b 5c 7b 7c 9b 9c Jb Jc Kb Kc 4h')), 'Sáu đôi'); assert.equal(T.instant(C('3b 3c 4b 4c 5b 5c 6b 6c 7b 7c 9b Jh Kh')), 'Năm đôi thông'); assert.equal(T.instant(C('3b 3c 4b 4c 5b 5c 6b 6c 9b 10b Jb Qb Ab')), null);
// --- Lượt đi, bỏ vòng, về nhất, cóng, thối ---
const run = (game, s, moves) => moves.forEach(m => { const events = game.apply(s, m); assert.ok(events, JSON.stringify(m)); m.see?.(events, s); });
let s = T.create({ n: 4 });
assert.equal(T.apply(s, { g: 2, k: 'co', c: [1] }), null); run(T, s, [{ g: 2, k: 'co', c: [0] }]); assert.equal(s.turn, 2);
assert.match(T.check(s, 2, C('4b')).why, /3 bích/); assert.equal(T.apply(s, { g: 2, k: 'bo' }), null, 'người mở vòng không được bỏ');
run(T, s, [{ g: 2, k: 'danh', c: C('3b') }, { g: 3, k: 'bo' }, { g: 0, k: 'danh', c: C('5b') }, { g: 1, k: 'bo' }]);
assert.equal(s.turn, 2); assert.equal(T.apply(s, { g: 2, k: 'danh', c: C('3b') }), null, 'đánh lại lá cũ'); run(T, s, [{ g: 2, k: 'danh', c: C('6b') }]); assert.equal(s.turn, 0, 'người đã bỏ thì hết vòng mới được đánh');
run(T, s, [{ g: 0, k: 'bo' }]); assert.equal(s.turn, 2); assert.equal(s.last, null);
// chặt heo rồi bị chặt chồng: người bị chặt cuối trả hết
run(T, s, [{ g: 2, k: 'danh', c: C('2h') }, { g: 3, k: 'danh', c: C('8b 8c 9b 9c 10b 10c') }, { g: 0, k: 'danh', c: C(quad) }, { g: 1, k: 'bo' }, { g: 2, k: 'bo' }, { g: 3, k: 'bo' }]);
assert.deepEqual(s.score, [5, 0, 0, -5]); assert.equal(s.turn, 0);
// 4 đôi thông chặt được dù đã bỏ lượt, 3 đôi thông thì không
run(T, s, [{ g: 0, k: 'danh', c: C('Ab') }, { g: 1, k: 'bo' }, { g: 2, k: 'danh', c: C('2b') }]);
s.passed[1] = true; assert.equal(T.apply(structuredClone(s), { g: 1, k: 'danh', c: C('4b 4c 5c 5r 6c 6r') }), null);
assert.ok(T.apply(structuredClone(s), { g: 1, k: 'danh', c: C('3c 3r 4b 4c 5c 5r 6c 6r') }));
s = T.create({ n: 4, dau: 0 }); s.counts = [1, 13, 2, 2]; s.played = [true, false, true, true];
run(T, s, [{ g: 0, k: 'danh', c: C('9h') }]); assert.deepEqual([s.cong, s.done, s.turn], [[1], [0], 2]);
run(T, s, [{ g: 2, k: 'bo' }, { g: 3, k: 'bo' }]); assert.equal(s.turn, 2, 'người về rồi thì người kế hưởng vòng');
run(T, s, [{ g: 2, k: 'danh', c: C('4b 4c') }]); assert.deepEqual([s.phase, s.rank, s.turn], ['lat', [0, 2, 3, 1], 3]);
assert.equal(T.apply(s, { g: 3, k: 'lat', c: C('5b') }), null, 'lật thiếu lá'); run(T, s, [{ g: 3, k: 'lat', c: C('2b 2h') }]); assert.deepEqual(s.score, [3 + 3 + 3, -3 - 3, 1, -1 - 3]);
run(T, s, [{ g: 1, k: 'lat', c: C('3b 3c 3r 3h 5b 6b 7b 8b 10b Jb Qb Kb Ab') }]); assert.equal(s.phase, 'het'); assert.equal(s.score[1], -9); assert.equal(s.score.reduce((a, b) => a + b), 0);
// --- Số vòng và người đi sau (chỉ để vẽ lên bàn) ---
s = T.create({ n: 4, dau: 0 }); assert.deepEqual([s.vong, T.after(s)], [1, 1]);
run(T, s, [{ g: 0, k: 'danh', c: C('5b') }, { g: 1, k: 'bo' }]); assert.deepEqual([s.vong, s.turn, T.after(s)], [1, 2, 3]);
run(T, s, [{ g: 2, k: 'bo' }]); assert.equal(T.after(s), 0); run(T, s, [{ g: 3, k: 'bo' }]); assert.deepEqual([s.vong, s.turn, T.after(s)], [2, 0, 1], 'hết vòng thì ai cũng được đi lại');
s = L.create({ n: 4 }); assert.equal(L.after(s), -1, 'chưa mở lá thì chưa có ai đi sau'); s.phase = 'choi'; s.turn = 0; assert.equal(L.after(s), 1); s.dir = -1; assert.equal(L.after(s), 3);
// --- Gian lận: đánh sai luật thì bị mời ra, bàn vẫn chạy tiếp ---
s = T.create({ n: 4, dau: 0 }); let r = B.play('tienlen', s, { g: 2, k: 'danh', c: C('5b') }); assert.equal(r.ok, false); assert.deepEqual([r.s.dead, r.s.turn], [[2], 0]);
r = B.play('tienlen', s, { g: 0, k: 'danh', c: C('5b'), s: 3 }); assert.equal(r.ok, false, 'báo sai người đi kế'); assert.equal(r.s.turn, 1);
// --- Lá Cuối ---
const deck = Array.from({ length: 108 }, (_, i) => L.face(i)); for (let c = 0; c < 4; c++) for (const [v, n] of [['0', 1], ['1', 2], ['9', 2], ['ngu', 2], ['quay', 2], ['hai', 2]]) assert.equal(deck.filter(f => f.c === c && f.v === v).length, n);
const F = (c, v, k = 0) => deck.map((f, i) => [f, i]).filter(([f]) => f.c === c && f.v === v)[k][1];
const begin = (n, opts) => { const x = L.create({ n, ...opts }); run(L, x, [{ g: 'm', k: 'mo', c: [F(0, '5')] }]); return x; };
s = begin(3); assert.equal(L.apply(s, { g: 0, k: 'danh', c: [F(1, '7')] }), null); assert.equal(L.apply(s, { g: 0, k: 'bo' }), null, 'chưa rút thì chưa được bỏ');
run(L, s, [{ g: 0, k: 'danh', c: [F(1, '5')] }, { g: 1, k: 'danh', c: [F(1, 'quay')] }]); assert.equal(s.turn, 0); run(L, s, [{ g: 0, k: 'danh', c: [F(1, 'ngu')] }]); assert.equal(s.turn, 1);
run(L, s, [{ g: 1, k: 'danh', c: [F(1, 'hai')] }, { g: 0, k: 'danh', c: [F(2, 'hai')] }, { g: 2, k: 'danh', c: [F(-1, 'bon')], x: 3 }]); assert.equal(s.pend, 8); assert.equal(L.apply(s, { g: 1, k: 'danh', c: [F(3, 'hai')] }), null);
assert.equal(L.apply(s, { g: 1, k: 'rut', tu: s.next, den: s.next + 9 }), null); run(L, s, [{ g: 1, k: 'rut', tu: s.next, den: s.next + 8 }]); assert.deepEqual([s.turn, s.colour, s.pend], [0, 3, 0]);
run(L, s, [{ g: 0, k: 'rut', tu: s.next, den: s.next + 1 }]); assert.equal(s.turn, 0); assert.equal(L.apply(s, { g: 0, k: 'rut', tu: s.next, den: s.next + 1 }), null); run(L, s, [{ g: 0, k: 'bo' }]); assert.equal(s.turn, 2);
assert.equal(L.apply(s, { g: 2, k: 'danh', c: [F(-1, 'gio')] }), null, 'đổi gió phải chọn màu');
s = begin(2, { chong: false }); run(L, s, [{ g: 0, k: 'danh', c: [F(0, 'hai')] }]); assert.equal(L.apply(s, { g: 1, k: 'danh', c: [F(1, 'hai')] }), null, 'tắt cộng dồn');
s = begin(2); run(L, s, [{ g: 0, k: 'danh', c: [F(0, 'quay')] }]); assert.equal(s.turn, 0, 'hai người thì quay xe như mất lượt');
s = begin(3); s.counts = [2, 2, 2]; run(L, s, [{ g: 0, k: 'danh', c: [F(0, '1')] }]); assert.equal(s.vul, 0); assert.equal(L.apply(s, { g: 0, k: 'bat', d: 0 }), null); run(L, s, [{ g: 2, k: 'bat', d: 0 }]); assert.equal(s.owe[0], 2);
assert.equal(L.apply(s, { g: 0, k: 'ho' }), null, 'hô trễ'); run(L, s, [{ g: 1, k: 'danh', c: [F(0, '2')], h: 1 }, { g: 0, k: 'rut', tu: s.next, den: s.next + 2 }]); assert.deepEqual([s.counts[0], s.vul, s.turn], [3, -1, 2]);
run(L, s, [{ g: 2, k: 'danh', c: [F(0, '3')], h: 1 }]); s.counts[0] = 1; run(L, s, [{ g: 0, k: 'danh', c: [F(0, '4')] }]); assert.equal(s.phase, 'lat');
run(L, s, [{ g: 1, k: 'lat', c: [F(1, '9')] }, { g: 2, k: 'lat', c: [F(-1, 'gio')] }]); assert.deepEqual([s.phase, s.score], ['het', [2, -1, -1]]);
// Bắt quên hô lúc nọc sắp cạn mà người khác rút mất: người bị phạt vẫn đi tiếp được, không kẹt.
s = begin(3); s.turn = 1; s.next = 107; s.counts = [1, 6, 6]; s.vul = 0; run(L, s, [{ g: 2, k: 'bat', d: 0 }, { g: 1, k: 'rut', tu: 107, den: 108 }]); assert.equal(s.owe[0], 0); s.turn = 0; assert.ok(L.apply(structuredClone(s), { g: 0, k: 'bo' }));
// Đếm lá: mỗi lá 1 điểm, lá cộng 2 là 2, cộng 4 là 4
assert.deepEqual([F(0, '0'), F(1, '9'), F(2, 'ngu'), F(3, 'quay'), F(-1, 'gio'), F(0, 'hai'), F(-1, 'bon')].map(L.points), [1, 1, 1, 1, 1, 2, 4]);
// --- Xáo nhiều lớp: đủ lá, không trùng, chiều ngược đúng, và phân bố đều ---
const tallyTop = Array(52).fill(0);
for (let t = 0; t < 4000; t++) {
    const layers = [B.layer(52), B.layer(52)]; const at = pos => layers.reduce((j, l) => l.p[j], pos);
    if (t < 20) { const all = Array.from({ length: 52 }, (_, i) => at(B.pad(i))); assert.equal(new Set(all).size, 52); all.forEach((card, i) => assert.equal(layers.reduceRight((j, l) => l.v[j], card), B.pad(i))); }
    tallyTop[Number(at('000'))]++;
}
const chi = tallyTop.reduce((a, n) => a + (n - 4000 / 52) ** 2 / (4000 / 52), 0); assert.ok(chi < 100, 'xáo lệch ' + chi);
// --- Máy đấu máy ---
function match(game, n, skills, options = {}) {
    const G = B.games[game], order = B.shuffled(G.cards), owner = B.owners(game, n), hands = Array.from({ length: n }, () => []); let extra;
    Object.entries(owner).forEach(([pos, g]) => { if (g === 'm') extra = order[Number(pos)]; else hands[g].push(order[Number(pos)]); });
    let state = G.create({ n, dau: game === 'tienlen' && n === 4 ? -1 : 0, ...options }), moves = 0;
    if (extra !== undefined) state = B.play(game, state, { g: 'm', k: 'mo', c: [extra] }).s;
    while (state.phase !== 'het') {
        assert.ok(++moves < 1500, 'ván không kết thúc');
        let acted = false;
        for (let g = 0; g < n && !acted; g++) {
            const move = G.bot(state, g, hands[g], skills[g]); if (!move) continue;
            const luot = state.phase === 'choi' && state.turn === g, ke = luot ? G.after(state) : -1, vong = state.vong;
            const got = B.play(game, state, { ...move, g }); assert.ok(got.ok, JSON.stringify([state, move]));
            // Nhãn "Kế" trên bàn phải đúng người thật sự đi sau, trừ khi vừa sang vòng mới hay lá vừa đánh đổi thứ tự.
            if (luot && got.s.phase === 'choi' && (move.k === 'danh' || move.k === 'bo') && !(got.s.cong?.length > state.cong?.length)) { // có người vừa bị cóng thì lượt nhảy qua họ
                if (got.s.vong !== vong) assert.equal(got.s.vong, vong + 1);
                else if (!(game === 'lacuoi' && move.k === 'danh' && ['ngu', 'quay'].includes(B.LaCuoi.face(move.c[0]).v))) assert.equal(got.s.turn, ke, 'người đi sau khác nhãn Kế: ' + JSON.stringify([state, move]));
            }
            if (move.k === 'danh') hands[g] = hands[g].filter(c => !move.c.includes(c));
            if (move.k === 'rut') hands[g].push(...order.slice(move.tu, move.den));
            state = got.s; acted = true;
            hands.forEach((h, i) => { if (!['lat', 'het'].includes(state.phase)) assert.equal(h.length, state.counts[i]); });
        }
        assert.ok(acted, 'không ai đi được ' + JSON.stringify(state));
    }
    assert.equal(state.score.reduce((a, b) => a + b, 0), 0, 'điểm cả bàn cộng lại bằng 0');
    return { state, moves };
}
const report = {};
for (const [game, n] of [['tienlen', 2], ['tienlen', 3], ['tienlen', 4], ['lacuoi', 2], ['lacuoi', 4], ['lacuoi', 6]]) {
    const rounds = 300, points = Array(n).fill(0); let total = 0, empty = 0;
    for (let i = 0; i < rounds; i++) { const strong = i % n, got = match(game, n, Array.from({ length: n }, (_, g) => g === strong ? 1 : .4)); total += got.moves; points[0] += got.state.score[strong]; if (got.state.win.startsWith('Hết nọc')) empty++; }
    report[`${game} ${n}`] = { nuoc: Math.round(total / rounds), diemMayGioi: (points[0] / rounds).toFixed(2), hetNoc: empty };
    if (game === 'tienlen') assert.ok(points[0] > 0, 'máy giỏi phải hơn máy kém'); // Lá Cuối may rủi nhiều, chỉ xem số cho biết
}
console.table(report); // --- Đếm lá: hết bài trước là xong ván, mỗi người trả đúng số lá còn lại ---
for (let lan = 0; lan < 200; lan++) {
    const n = 2 + lan % 3, x = T.create({ n, dau: 0, chong: true }); assert.equal(x.dem, true); x.phase = 'choi'; x.counts = x.counts.map((_, g) => g ? g + 2 : 1);
    run(T, x, [{ g: 0, k: 'danh', c: C('3b') }]); assert.equal(x.phase === 'het' || x.phase === 'lat', true, 'hết bài là chốt ván');
    const paid = x.counts.slice(1).reduce((a, b) => a + b, 0); assert.equal(x.score[0], paid); assert.deepEqual(x.score.slice(1), x.counts.slice(1).map(c => -c));
}
console.log('Bai core: ok');
{ // Xếp theo bộ không làm mất lá; ván hôm nay cả xóm phải giống hệt nhau
    globalThis.BaiCore = B; const T = B.TienLen, Ban = require('../bai-ban.js'), same = (a, b) => assert.deepEqual([...a].sort((x, y) => x - y), [...b].sort((x, y) => x - y));
    for (let i = 0; i < 300; i++) { const all = Array.from({ length: 52 }, (_, c) => c); for (let k = 51; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; } const hand = all.slice(0, 1 + i % 13); same(T.split(hand).flat(), hand); }
    for (let d = 1; d <= 20; d++) { const key = `2027-1-${d}`, a = Ban.dayPar(key); assert.deepEqual(Ban.dayPar(key), a); }
    console.log('Bai hom nay: ok');
}
