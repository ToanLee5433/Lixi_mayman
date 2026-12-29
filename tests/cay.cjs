const assert = require('node:assert/strict');
const fs = require('node:fs');
const Cay = require('../cay.js');

const now = Date.UTC(2027, 0, 20), moc = Date.UTC(2027, 1, 5, 17);
assert.equal(Cay.openTime('giaothua', NaN, now, moc), moc);
assert.equal(Cay.openTime('giaothua', NaN, moc + 1000, moc), moc + 1000, 'after New Year it blooms at once');
assert.equal(Cay.openTime('giaothua', NaN, moc - 70 * 86400000, moc), 0, 'too far');
assert.equal(Cay.openTime('chon', now + 60000, now, moc), now + 60000);
for (const chosen of [NaN, now - 1, now + 61 * 86400000]) assert.equal(Cay.openTime('chon', chosen, now, moc), 0);

assert.deepEqual(Cay.merge([{ uid: 'a', name: 'An' }, { uid: 'b', name: 'Bi' }], [{ uid: 'b', text: 'Lộc' }]),
    [{ uid: 'a', name: 'An', text: '' }, { uid: 'b', name: 'Bi', text: 'Lộc' }]);
assert.ok(Cay.valid('a'.repeat(20)) && !Cay.valid('abc') && !Cay.valid('a/'.repeat(10)));
// Đủ chỗ treo cho mọi lời chúc, không chỗ nào lọt ra ngoài cây, và art có thật.
assert.equal(Cay.CHO.length, Cay.MAX);
assert.ok(Cay.CHO.every(([x, y]) => x > 0 && x < 100 && y > 0 && y < 70));
for (const hoa of Object.values(Cay.HOA)) for (const file of [hoa.cay, hoa.bong]) assert.ok(fs.existsSync(__dirname + '/../' + file.split('?')[0]), file);
console.log('cay: OK');
