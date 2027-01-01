// Bậc lộc theo các mức trong phòng và cách chia tỉ lệ khi chủ phòng tự đặt giải. Chạy: node tests/giai.cjs
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..'), box = vm.createContext({ window: {} });
vm.runInContext(fs.readFileSync(path.join(root, 'payout.js'), 'utf8') + '\n;this.Payout = Payout;', box);
vm.runInContext(fs.readFileSync(path.join(root, 'giai.js'), 'utf8'), box);
const G = box.window.Giai, muc = (...values) => values.map(value => ({ value }));
const tong = list => list.reduce((sum, p) => sum + Math.round(p.weight * 100), 0), phan = list => Array.from(list, p => p.weight);

// Bậc theo số tiền trong phòng, không theo tỉ lệ hay con số cứng.
const nha = muc(10000, 20000, 50000, 100000, 0, -1);
assert.deepEqual([10000, 20000, 50000, 100000, 0, -1].map(v => G.bac(v, nha)), [2, 2, 3, 4, 0, 0]);
assert.equal(G.bac(20000, muc(10000, 20000)), 4, 'phòng tiền nhỏ thì mức cao nhất vẫn là to nhất');
assert.equal(G.bac(200000, muc(200000, 500000, 1000000)), 2, 'phòng tiền lớn thì 200k vẫn là mức thường');
assert.equal(G.bac(100000, muc(100000, 200000)), 2, 'mức thấp nhất không bao giờ thành lộc lớn');
assert.equal(G.bac(50000, muc(50000, 50000, 0)), 2, 'cả phòng một mức thì không ai hơn ai');

const giai = (...weights) => weights.map((weight, i) => ({ name: 'g' + i, value: 0, weight }));
// Thêm, bớt khi đang đủ 100% thì vẫn đủ 100%; đang lệch thì không đụng số chủ phòng đã gõ.
for (const list of [giai(40, 25, 15, 5, 10, 5), giai(33.33, 33.33, 33.34), giai(99.99, 0.01)]) {
    const them = G.them(list, { name: 'mới', value: 0 });
    assert.equal(tong(them), 10000); assert.equal(them.length, list.length + 1); assert.ok(them.every(p => p.weight >= .01));
    for (let i = 0; i < list.length; i++) { const bot = G.bot(list, i); assert.equal(bot.length, list.length - 1); assert.equal(tong(bot), 10000); }
}
assert.ok(phan(G.them(giai(40, 25, 15, 5, 10, 5), { name: 'mới', value: 0 })).every(Number.isInteger), 'toàn số tròn thì chia ra vẫn tròn');
assert.deepEqual(phan(G.them(giai(40, 25), { name: 'mới', value: 0 })), [40, 25, 33]);
assert.deepEqual(phan(G.bot(giai(40, 25, 15), 2)), [40, 25]);
// Cân cho đủ 100%: giữ ô vừa gõ, các ô khác co giãn theo nhau.
assert.deepEqual(phan(G.can(giai(40, 25, 15, 1, 10, 5), 3))[3], 1);
assert.equal(tong(G.can(giai(40, 25, 15, 1, 10, 5), 3)), 10000);
assert.deepEqual(phan(G.can(giai(50, 30, 30), 0)), [50, 25, 25]);
assert.equal(tong(G.can(giai(100, 10, 10), 0)), 10000, 'gõ 100% thì không giữ được, chia lại cả ô');
assert.ok(G.can(giai(100, 10, 10), 0).every(p => p.weight >= 1));
assert.equal(tong(G.can(giai(0, 0, 0), -1)), 10000);

assert.deepEqual(['50', '50000', '50k', '1tr5', '200.000đ', 'Trà sữa', '3 bữa sáng'].map(G.docTien), [50000, 50000, 50000, 1500000, 200000, 0, 0]);
assert.deepEqual([40, 25, 15, 5, 1, 100].map(G.hayTrung), ['4 trong 10 lượt', '1 trong 4 lượt', '1 trong 7 lượt', '1 trong 20 lượt', '1 trong 100 lượt', 'lượt nào cũng trúng']);
console.log('giai: ok');
