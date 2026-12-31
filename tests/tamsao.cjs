// Luật chuyền tay của Tam sao thất bản: ai giữ cuốn nào, khi nào qua bước, gói tranh.
const assert = require('node:assert/strict');
const T = require('../tamsao.js'), V = require('../vedoan-nao.js');
for (let n = 3; n <= 8; n++) for (let s = 0; s < n; s++) {
    const giu = Array.from({ length: n }, (_, p) => T.cuonCua(s, p, n)); assert.equal(new Set(giu).size, n, 'mỗi người một cuốn');
    giu.forEach((cuon, p) => assert.equal(T.nguoiGiu(s, cuon, n), p));
}
for (let n = 3; n <= 8; n++) for (let cuon = 0; cuon < n; cuon++) assert.equal(new Set(Array.from({ length: n }, (_, s) => T.nguoiGiu(s, cuon, n))).size, n, 'cuốn nào cũng qua tay cả bàn, không ai cầm hai lần');
assert.deepEqual([0, 1, 2, 3].map(T.laVe), [false, true, false, true]); assert.equal(T.giayBuoc(1, 120), 120); assert.equal(T.giayBuoc(0, 120), 60); assert.equal(T.giayBuoc(2, 75), 45);

const t0 = 1e12, ng = { 0: { u: 'a', n: 'A' }, 1: { u: 'b', n: 'B' }, 2: { u: 'c', n: 'C' } }, ghe = Object.fromEntries(Object.values(ng).map((q, i) => [i, { u: q.u, r: 4, o: 1 }]));
assert.equal(T.choCua(ng, 'c'), 2); assert.equal(T.choCua(ng, 'z'), -1);
const d = (nop = []) => ({ ng, buoc: { s: 0, b: t0 }, bai: { 0: Object.fromEntries(nop.map(p => [p, 'tx'])) } });
assert.equal(T.quaBuoc(d(), ghe, 4, 120, t0 + 20000), false); assert.equal(T.quaBuoc(d([0, 1]), ghe, 4, 120, t0 + 20000), false);
assert.equal(T.quaBuoc(d([0, 1, 2]), ghe, 4, 120, t0 + 3000), true, 'xong hết thì qua liền');
const vang = { 0: ghe[0], 1: ghe[1] };
assert.equal(T.quaBuoc(d([0, 1]), vang, 4, 120, t0 + 3000), false, 'mười giây đầu còn đợi người chưa vào');
assert.equal(T.quaBuoc(d([0, 1]), vang, 4, 120, t0 + 11000), true, 'người rời bàn thì khỏi đợi');
assert.equal(T.quaBuoc(d(), {}, 4, 120, t0 + 30000), false, 'chưa ai nộp thì đợi hết giờ');
assert.equal(T.quaBuoc(d(), ghe, 4, 120, t0 + 63999), false); assert.equal(T.quaBuoc(d(), ghe, 4, 120, t0 + 64000), true, 'quá giờ bốn giây thì qua');

assert.match(T.loiDe('Con chó ăn bánh chưng', 'con chó ăn bánh chưng'), /y chang/); assert.match(T.loiDe('Con chó ăn bánh chưng', 'Con chó ngủ'), /dính lại/); assert.match(T.loiDe('Bà đếm tiền', 'Cái hộp vuông'), /Tam sao/);
assert.equal(T.sachCau('  bánh   <chưng>\n'), 'bánh chưng'); assert.equal(T.sachCau('x'.repeat(80)).length, 60);
assert.ok(T.CAU.length >= 40 && new Set(T.CAU).size === T.CAU.length); for (const c of T.CAU) assert.ok(c.length <= 60, c);

// Gói tranh: mở ra còn đủ nét, màu, giấy; tranh rối cũng không vượt trần của máy chủ.
const tranh = { giay: 2, net: [{ m: 11, c: 3, p: [[0, 0], [500, 20], [1023, 900]] }, { m: 1, c: 0, p: [[7, 7]] }] }, goi = T.goiTranh(tranh);
assert.match(goi, /^v/); assert.deepEqual(T.moTranh(goi), tranh);
const roi = { giay: 0, net: Array.from({ length: 300 }, () => ({ m: 2, c: 1, p: Array.from({ length: 60 }, (_, i) => [(i * 97) % 1024, (i * 353) % 1024]) })) }, g2 = T.goiTranh(roi);
assert.ok(g2.length <= 15000, 'tranh rối vẫn gọn ' + g2.length); assert.ok(T.moTranh(g2).net.length > 50); assert.equal(T.goiTranh({ giay: 0, net: [] }), '');
// Một nét tay bình thường gói lại chỉ vài trăm chữ.
const tay = { giay: 0, net: [{ m: 0, c: 1, p: Array.from({ length: 200 }, (_, i) => [100 + i * 4, Math.round(500 + 200 * Math.sin(i / 30))]) }] };
assert.ok(T.goiTranh(tay).length < 300, 'nét mượt ' + T.goiTranh(tay).length);
console.log('Tam sao: ok');
