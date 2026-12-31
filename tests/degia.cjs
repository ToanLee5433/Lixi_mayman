// Thể lệ Dê giả: đề, vai, phiếu, bắt được hay không, thứ tự pha.
const assert = require('node:assert/strict');
const T = require('../degia.js');
for (const ds of Object.values(T.CHU_DE)) { const t = ds.split('|'); assert.ok(t.length >= 8 && new Set(t).size === t.length); }
const vai = new Set(), cd = new Set();
for (let hat = 1; hat < 400; hat++) {
    const d = T.deCua(hat, 5); vai.add(d.gia); cd.add(d.chuDe);
    assert.ok(d.gia >= 0 && d.gia < 5 && d.chon.length === 6 && new Set(d.chon).size === 6 && d.chon.includes(d.tu) && d.chon.every(x => T.CHU_DE[d.chuDe].split('|').includes(x)));
    assert.deepEqual(T.deCua(hat, 5), d, 'máy nào tính cũng ra như nhau');
}
assert.ok(!('Việc làm ngày Tết' in T.CHU_DE) && 'Việc làm ngày Tết' in T.CHU_DE_KHO);
assert.ok(Array.from({ length: 200 }, (_, h) => T.deCua(h, 4, true).chuDe).includes('Việc làm ngày Tết'));
assert.equal(vai.size, 5, 'ai cũng có lúc làm Dê giả'); assert.equal(cd.size, Object.keys(T.CHU_DE).length);
const d = { bai: { 8: { 0: 't2', 1: 't2', 2: 't0', 3: 't3' } } }; // người 3 tự bầu mình: bỏ
assert.deepEqual(T.demPhieu(d, 4), [1, 0, 2, 0]); assert.ok(T.biBat([1, 0, 2, 0], 2)); assert.ok(!T.biBat([2, 0, 2, 0], 2), 'hoà thì thoát'); assert.ok(!T.biBat([0, 0, 0, 0], 0));
assert.deepEqual([0, 7, 8, 9, 10].map(s => T.pha(d, 4, s, 2)), ['ve', 've', 'bau', 'doan', 'kq']); assert.equal(T.pha(d, 4, 9, 1), 'kq', 'không bị bắt thì khỏi đoán');
console.log('De gia: ok');
