// Lễ hội chùa Keo rơi đúng ngày âm: trước, trong, sau hội.
const assert = require('node:assert'), L = require('../lich-core.js'), H = require('../xuan-le-hoi.js');
const id = d => H.hom(d, L.amLich)?.id || null;
assert.deepStrictEqual(['2027-02-08', '2027-02-09', '2027-02-10'].map(id), [null, 'xuan', null]);
assert.deepStrictEqual(['2027-10-09', '2027-10-10', '2027-10-11', '2027-10-12', '2027-10-13', '2027-10-14', '2027-10-15'].map(id), [null, 'phuon', 'phuon', 'thu', 'thu', 'thu', null]);
assert.strictEqual(id('2027-07-06'), 'ky');
assert.strictEqual(id('2027-01-01'), null);
assert.strictEqual(H.sapToi('2027-01-01', L.amLich, L.cong).iso, '2027-02-09');
assert.strictEqual(H.sapToi('2027-02-09', L.amLich, L.cong).con, 0);
assert.strictEqual(H.sapToi('2027-02-10', L.amLich, L.cong).iso, '2027-10-12');
console.log('xuan-le-hoi: ok');
