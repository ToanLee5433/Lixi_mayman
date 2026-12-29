const assert = require('node:assert/strict');
const Giat = require('../giat.js');

for (let run = 0; run < 3000; run++) {
    const count = 2 + run % 19;
    const total = 1000 * (count + Math.floor(Math.random() * (run % 3 ? 2000 : 3)));
    const parts = Giat.split(total, count, Math.random);
    assert.equal(parts.length, count);
    assert.equal(parts.reduce((a, b) => a + b, 0), total);
    assert.ok(parts.every(p => p >= 1000 && p % 1000 === 0), parts.join());
}
// Cực trị của bộ quay số vẫn chia đủ.
for (const fixed of [0, 0.999999]) {
    const parts = Giat.split(200000, 20, () => fixed);
    assert.equal(parts.reduce((a, b) => a + b, 0), 200000);
    assert.ok(parts.every(p => p >= 1000));
}
assert.equal(Giat.check(200000, 5), '');
for (const [total, count] of [[200000, 1], [200000, 21], [200000, 2.5], [null, 5], [200500, 5], [4000, 5], [2e9, 5]]) assert.ok(Giat.check(total, count), total + ' ' + count);
assert.deepEqual(Giat.rank([{ uid: 'a', amount: 5 }]), {});
assert.deepEqual(Giat.rank([{ uid: 'a', amount: 5 }, { uid: 'b', amount: 5 }]), {});
assert.deepEqual(Giat.rank([{ uid: 'a', amount: 5 }, { uid: 'b', amount: 9 }, { uid: 'c', amount: 1 }]), { king: 'b', unlucky: 'c' });
console.log('giat: OK');
