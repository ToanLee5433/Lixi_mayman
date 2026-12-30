// Luật Chen Chợ Tết: đụng nhau, pháo, tính lộc, và cho máy đấu máy trọn ván.
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const C = require('../chen-core.js');
const ChenBan = vm.compileFunction(readFileSync(join(__dirname, '../chen-ban.js'), 'utf8') + '\nreturn ChenBan;', ['ChenCore', 'module'])(C, undefined);

const make = (nv, more = {}) => C.create({ players: nv.map(n => ({ nv: n })), rounds: 12, hat: 'thu', ...more });
// Đặt ngựa cách một sạp đúng số bước muốn đi, bày sẵn hàng ở đó.
function scene(nv, cards, { stall = 5, h = 'xoai', l = 0, more } = {}) {
    const S = make(nv, more);
    S.sap = C.TILES.map(() => null); S.sap[stall] = { h, l }; S.su = ''; S.lan = -1;
    S.p.forEach((p, g) => { p.pos = (stall - cards[g] + C.N) % C.N; });
    return S;
}
const go = (S, moves) => C.resolve(S, moves.map(m => typeof m === 'number' ? { c: m, d: 1, q: -1 } : m));
const kinds = ev => ev.map(e => e.t);

// --- Mở ván ---
{
    const S = make(['ti', 'na', 'hai', 'bac']);
    assert.equal(S.sap.filter(Boolean).length, 7, 'bốn người thì bảy sạp mở');
    assert.equal(make(['ti', 'na']).sap.filter(Boolean).length, 5);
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

    r = go(scene(['chu', 'ba'], [3, 3]), [3, 3]); assert.equal(r.S.p[1].gio.xoai, 1, 'Bà Nội mặc cả'); assert.equal(r.S.p[1].loc, 1);
    r = go(scene(['ti', 'hai'], [3, 3]), [3, 3]); assert.equal(r.S.p[0].gio.xoai, 1, 'Tí nhanh nhảu');
    r = go(scene(['hai', 'co', 'chu', 'na'], [2, 2, 2, 6], { more: { doi: true } }), [2, 2, 2, 6]);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, -1, 'hai đội bằng bước');
    r = go(scene(['hai', 'na', 'chu', 'ti'], [2, 6, 2, 5], { more: { doi: true } }), [2, 6, 2, 5]);
    assert.equal(r.ev.find(e => e.t === 'chen').thang, 0, 'cùng đội bằng bước thì một người cầm hàng'); assert.equal(r.S.p[2].loc, 0, 'đồng đội không bị tính là thua');
}
// --- Pháo ---
{
    const S = scene(['na', 'hai'], [2, 5]);
    let r = go(S, [{ c: 2, d: 1, q: -1 }, { c: 4, d: 1, q: 5 }]);
    assert.equal(r.S.p[0].gio.xoai, undefined, 'dính pháo thì không mua được'); assert.deepEqual(r.ev.find(e => e.t === 'phao').sot, [0]); assert.equal(r.S.p[1].phao, 1);
    r = go(S, [{ c: 2, d: 1, q: 5 }, 4]); assert.equal(r.S.p[0].gio.xoai, 1, 'pháo không nổ với chủ nó');
    r = go(scene(['chu', 'hai'], [2, 5]), [{ c: 2, d: 1, q: -1 }, { c: 4, d: 1, q: 5 }]); assert.equal(r.S.p[0].loc, 2, 'Chú Ba được đền');
}
// --- Hàng ế, lá bài, nước đi sai ---
{
    const S = scene(['na', 'hai'], [6, 6]);
    let r = go(S, [1, 1]); assert.equal(r.S.sap[5].l, 1, 'không ai mua thì chủ sạp kèm lộc');
    assert.deepEqual(r.S.p[0].tay, [2, 3, 4, 5, 6]);
    for (const c of [2, 3, 4, 5]) r = C.resolve(r.S, [{ c, d: 1, q: -1 }, { c, d: 1, q: -1 }]);
    assert.deepEqual(r.S.p[0].tay, [1, 2, 3, 4, 5, 6], 'còn một lá thì nhận lại cả bộ'); assert.ok(kinds(r.ev).includes('botay'));
    r = go(S, [{ c: 9, d: 1, q: -1 }, { c: 2, d: 3, q: 99 }]); assert.equal(r.ev.find(e => e.t === 'di').di[0].c, 6, 'lá không có thì đi lá to nhất'); assert.equal(r.ev.find(e => e.t === 'di').di[1].c, 6);
    assert.equal(C.legal(S, 0, { c: 1, d: -1, q: -1 }), true); assert.equal(C.legal(S, 0, { c: 1, d: 1, q: 2 }), false, 'chỉ cài pháo ở sạp');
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
console.log('Chen core: ok');
