// Thể lệ Thi vẽ bầu chọn: đề, phiếu, điểm, thứ tự treo tranh, qua bước.
const assert = require('node:assert/strict');
const T = require('../thive.js'), S = require('../tamsao.js');
assert.ok(T.DE.length >= 36 && new Set(T.DE).size === T.DE.length && T.CAU.length >= 36);
assert.ok(T.DE.every(t => t.split(' ').length <= 4), 'đề thường chỉ là một thứ');
assert.ok(T.CAU.includes(T.deCua(5, 0, true)) && T.DE.includes(T.deCua(5, 0)));
for (const hat of [0, 7, 4294967295]) assert.equal(new Set([0, 1, 2].map(k => T.deCua(hat, k))).size, 3, 'ba vòng ba đề khác nhau');
assert.deepEqual([0, 1, 2, 3, 8].map(T.phaCua), ['ve', 'bau', 'kq', 've', 'kq']); assert.equal(T.CUOI, 8);
assert.deepEqual([0, 1, 2].map(s => T.giayBuoc(s, 120)), [120, T.BAU, T.KQ]);
// Người 3 không vẽ; người 0 tự bầu mình và người 2 bầu chỗ không có tranh đều bị bỏ.
const d = { ng: { 0: {}, 1: {}, 2: {}, 3: {} }, bai: { 0: { 0: 'va', 1: 'vb', 2: 'vc' }, 1: { 0: 't0', 1: 't0', 2: 't3', 3: 't0' }, 3: { 2: 'vx', 3: 'vy' }, 4: { 0: 't2', 1: 't3', 2: 't-' } } };
assert.deepEqual(T.demPhieu(d, 0), { 0: 2, 1: 0, 2: 0 });
assert.deepEqual(T.tinhDiem(d, 1), { 0: 250, 1: 0, 2: 0, 3: 0 });
assert.deepEqual(T.tinhDiem(d, 2), { 0: 250, 1: 0, 2: 150, 3: 150 }, 'hoà thì cùng được thưởng');
assert.deepEqual(T.tinhDiem({ ng: { 0: {}, 1: {} }, bai: { 0: { 0: 'va' } } }, 1), { 0: 0, 1: 0 }, 'không ai bầu thì không ai được thưởng');
const ds = ['0', '1', '2', '3', '4']; assert.deepEqual([...T.thuTu(ds, 9, 0)].sort(), ds); assert.deepEqual(T.thuTu(ds, 9, 0), T.thuTu([...ds].reverse(), 9, 0), 'máy nào cũng treo cùng thứ tự');
// Qua bước theo số giây của thể lệ thi vẽ.
const b = { buoc: { s: 1, b: 1000 }, ng: { 0: { u: 'a' }, 1: { u: 'b' } } }, ghe = { 0: { u: 'a', r: 1, o: 1 }, 1: { u: 'b', r: 1, o: 1 } };
assert.ok(!S.quaBuoc(b, ghe, 1, 120, 1000 + 43000, T.BAU)); assert.ok(S.quaBuoc(b, ghe, 1, 120, 1000 + 44000, T.BAU));
console.log('Thi ve: ok');
