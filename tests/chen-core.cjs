// Luật Chen Chợ Tết: đụng nhau, pháo, tính lộc, và cho máy đấu máy trọn ván.
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const C = require('../chen-core.js');
const ChenBan = vm.compileFunction(readFileSync(join(__dirname, '../chen-ban.js'), 'utf8') + '\nreturn ChenBan;', ['ChenCore', 'module'])(C, undefined);

const make = (nv, more = {}) => C.create({ players: nv.map(n => ({ nv: n })), rounds: 12, hat: 'thu', ...more });
// Đặt ngựa ở chỗ mà đúng lá muốn đi sẽ tới được sạp, bày sẵn hàng ở đó, chưa có sạp vàng.
function scene(nv, cards, { stall = 5, h = 'xoai', l = 0, more } = {}) {
    const S = make(nv, more);
    S.sap = C.TILES.map(() => null); S.sap[stall] = { h, l }; S.su = ''; S.lan = -1; S.vang = -1; S.dich = stall;
    S.p.forEach((p, g) => { p.pos = C.TILES.findIndex((_, i) => C.ways(i, cards[g]).has(stall)); assert.ok(p.pos >= 0); });
    return S;
}
// Lá c của ghế g: tới sạp của cảnh nếu lá đó tới được, không thì theo lối đầu tiên.
const move = (S, g, c, q = -1) => { const w = C.ways(S.p[g].pos, c); return { c, to: w.has(S.dich) ? S.dich : w.keys().next().value, q }; };
const go = (S, moves) => C.resolve(S, moves.map((m, g) => typeof m === 'number' ? move(S, g, m) : m));
const kinds = ev => ev.map(e => e.t);

// --- Bản đồ ---
{
    assert.equal(C.N, 45, 'chợ lớn 45 ô'); assert.equal(new Set(C.HOMES).size, 4);
    C.NEXT.forEach((ke, i) => { assert.ok(ke.length >= 2, 'không có ngõ cụt'); ke.forEach(j => assert.ok(C.NEXT[j].includes(i))); });
    for (let from = 0; from < C.N; from++) for (let c = 1; c <= 6; c++) {
        const w = C.ways(from, c); assert.ok(w.size >= 1);
        for (const [to, path] of w) {
            assert.equal(path.length, c + 1); assert.equal(path[0], from); assert.equal(path[c], to);
            path.forEach((o, k) => { if (k) assert.ok(C.NEXT[path[k - 1]].includes(o), 'đi từng ô kề nhau'); if (k > 1) assert.notEqual(o, path[k - 2], 'không quay đầu'); });
        }
    }
    assert.ok(C.ways(C.HOMES[0], 6).size >= 3, 'đi xa thì có nhiều lối');
}
// --- Mở ván ---
{
    const S = make(['ti', 'na', 'hai', 'bac']);
    assert.equal(S.sap.filter(Boolean).length, 17, 'bốn người thì mười bảy sạp mở');
    assert.equal(make(['ti', 'na']).sap.filter(Boolean).length, 13);
    assert.ok(S.sap[S.vang], 'sạp vàng là một sạp đang mở'); assert.equal(S.p[3].loc, 2, 'Bác Cả mang sẵn 2 lộc');
    assert.deepEqual(S.p.map(p => p.pos), C.HOMES); assert.deepEqual(S.p[0].tay, [1, 2, 3, 4, 5, 6]);
    assert.equal(S.p[2].phao, 2, 'Anh Hai mang hai pháo'); assert.equal(Object.values(S.p[3].gio).reduce((a, b) => a + b, 0), 1, 'Bác Cả có sẵn một trái');
    assert.deepEqual(make(['ti', 'na', 'hai', 'bac']), S, 'cùng hạt giống thì bày như nhau');
}
// --- Đụng nhau ---
{
    let r = go(scene(['chu', 'co'], [2, 5]), [2, 5]);
    assert.equal(r.S.p[0].gio.xoai, 1, 'đi ít bước hơn thì được hàng'); assert.equal(r.S.p[1].gio.xoai, undefined);
    assert.equal(r.S.p[1].loc, 3, 'Cô Út bị chen được ba lộc'); assert.equal(r.S.sap[5], null);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, 0);

    const S = scene(['chu', 'hai'], [3, 3]); r = go(S, [3, 3]);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, -1, 'bằng bước thì không ai được'); assert.deepEqual([r.S.p[0].loc, r.S.p[1].loc], [1, 1]); assert.equal(r.S.sap[5].l, 1);

    r = go(scene(['chu', 'ba'], [3, 3]), [3, 3]); assert.equal(r.S.p[1].gio.xoai, 1, 'Bà Nội mặc cả'); assert.equal(r.S.p[1].loc, 0);
    r = go(scene(['ti', 'hai'], [3, 3]), [3, 3]); assert.equal(r.S.p[0].gio.xoai, 1, 'Tí nhanh nhảu');
    r = go(scene(['hai', 'co', 'chu', 'na'], [2, 2, 2, 6], { more: { doi: true } }), [2, 2, 2, 6]);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, -1, 'hai đội bằng bước');
    r = go(scene(['hai', 'na', 'chu', 'ti'], [2, 6, 2, 5], { more: { doi: true } }), [2, 6, 2, 5]);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, 0, 'cùng đội bằng bước thì một người cầm hàng'); assert.equal(r.S.p[2].loc, 0, 'đồng đội không bị tính là thua');
}
// --- Sạp vàng ---
{
    let S = scene(['na', 'co'], [2, 5]); S.vang = 5;
    let r = go(S, [2, 4]); assert.equal(r.S.p[0].loc, 4, 'giành được sạp vàng thêm 4 lộc'); assert.equal(r.ev.find(e => e.t === 'hang').vang, true);
    S = scene(['ti', 'hai'], [3, 3]); S.vang = 5; r = go(S, [3, 3]); assert.equal(r.ev.find(e => e.t === 'chen').thang, -1, 'ở sạp vàng Tí không được bớt bước');
}
// --- Pháo ---
{
    const S = scene(['na', 'hai'], [2, 5]);
    let r = go(S, [2, move(S, 1, 4, 5)]);
    assert.equal(r.S.p[0].gio.xoai, undefined, 'dính pháo thì không mua được'); assert.deepEqual(r.ev.find(e => e.t === 'phao').sot, [0]); assert.equal(r.S.p[1].phao, 1);
    r = go(S, [move(S, 0, 2, 5), 4]); assert.equal(r.S.p[0].gio.xoai, 1, 'pháo không nổ với chủ nó');
    const T = scene(['chu', 'hai'], [2, 5]); r = go(T, [2, move(T, 1, 4, 5)]); assert.equal(r.S.p[0].loc, 2, 'Chú Ba được đền');
}
// --- Hàng ế, lá bài, nước đi sai ---
{
    const S = scene(['na', 'hai'], [6, 6]);
    let r = go(S, [1, 1]); assert.equal(r.S.sap[5].l, 1, 'không ai mua thì chủ sạp kèm lộc');
    assert.deepEqual(r.S.p[0].tay, [2, 3, 4, 5, 6]);
    for (const c of [2, 3, 4, 5]) r = go(r.S, [c, c]);
    assert.deepEqual(r.S.p[0].tay, [1, 2, 3, 4, 5, 6], 'còn một lá thì nhận lại cả bộ'); assert.ok(kinds(r.ev).includes('botay'));
    r = go(S, [{ c: 9, to: 1, q: -1 }, { c: 2, to: 99, q: -1 }]); assert.equal(r.ev.find(e => e.t === 'di').di[0].c, 6, 'lá không có thì đi lá to nhất'); assert.equal(r.ev.find(e => e.t === 'di').di[1].c, 6);
    const ke = C.NEXT[S.p[0].pos][0];
    assert.equal(C.legal(S, 0, { c: 1, to: ke, q: -1 }), true); assert.equal(C.legal(S, 0, { c: 2, to: ke, q: -1 }), false, 'lá 2 không dừng ở ô kề'); assert.equal(C.legal(S, 0, { c: 1, to: ke, q: 3 }), false, 'chỉ cài pháo ở sạp');
}
// --- Tính lộc ---
{
    const S = make(['chu', 'co', 'hai']);
    const points = gio => { S.p[0].gio = gio; return C.parts(S, 0); };
    assert.equal(points({ mangcau: 1 }).qua, 1); assert.equal(points({ mangcau: 1, dua: 1, dudu: 1, xoai: 1 }).qua, 12); assert.equal(points({ mangcau: 2, dua: 2 }).qua, 6);
    assert.equal(points({ la: 2, nep: 1, nhan: 1 }).banh, 10); assert.equal(points({ do: 3 }).doi, 9); assert.equal(points({ ga: 2 }).ga, 8);
    S.p[0].gio = { dao: 2 }; S.p[1].gio = { mai: 2 }; S.p[2].gio = { dao: 1 };
    assert.deepEqual(C.flowerBonus(S), { 0: 6, 1: 6, 2: 3 });
    const T = make(['na', 'co']); T.p[0].gio = { la: 1, nep: 1, nhan: 1 }; assert.equal(C.parts(T, 0).banh, 15, 'Na khéo tay');
}
// --- Máy đấu máy trọn ván ---
{
    const nv = Object.keys(C.CHARS);
    for (let n = 2; n <= 4; n++) for (let k = 0; k < 40; k++) {
        const r = ChenBan.seeded('dau', n, k);
        let S = C.create({ players: Array.from({ length: n }, (_, i) => ({ nv: nv[(k + i * 3) % nv.length] })), rounds: k % 2 ? 8 : 12, doi: n === 4 && k % 3 === 0, hat: 'v' + k }), turns = 0;
        while (!S.het) {
            const moves = S.p.map((_, g) => C.bot(S, g, .7, r));
            moves.forEach((m, g) => assert.ok(C.legal(S, g, m), 'máy đi đúng luật'));
            S = C.resolve(S, moves, turns).S; assert.ok(++turns <= 12);
            S.p.forEach(p => { assert.ok(p.tay.length >= 2 && p.phao >= 0 && p.phao <= 2 && p.pos >= 0 && p.pos < C.N); });
        }
        const rows = C.ranking(S); assert.equal(rows[0].hang, 0); rows.forEach(row => assert.ok(row.tong >= 0));
    }
}
// --- Phiên hôm nay giống nhau cho mọi người ---
{
    assert.deepEqual(ChenBan.daily('2027-01-01'), ChenBan.daily('2027-01-01'));
    assert.equal(new Set(ChenBan.daily('2027-01-01').crew).size, 3);
    assert.equal(ChenBan.par('2027-01-01', 'ti'), ChenBan.par('2027-01-01', 'ti'));
    assert.ok(!/\d{7}/.test(ChenBan.tidy('gọi 0901 234 567 nha <b>')) && !ChenBan.tidy('<b>').includes('<'));
}
// Tên người chơi tới từ máy khác: phần sau " · ghế " cũng phải thoát trước khi ghép vào trang.
assert.ok(!readFileSync(join(__dirname, '../chen.js'), 'utf8').includes('` · ghế ${ghe}`'), 'hậu tố ghế trong tên chưa được thoát');
console.log('Chen core: ok');
