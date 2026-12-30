const assert = require('node:assert');
const G = require('../giao-thua.js');

assert.strictEqual(new Date(G.MOC).toLocaleString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }), '2027-02-06 00:00:00');
assert.deepStrictEqual(G.parts(90061000).map(p => p[0]), [1, 1, 1, 1]);
assert.deepStrictEqual(G.parts(1).map(p => p[0]), [0, 0, 0, 1]);
assert.deepStrictEqual(G.parts(-5).map(p => p[0]), [0, 0, 0, 0]);
assert.strictEqual(G.fromHash('#giaothua'), '');
assert.strictEqual(G.fromHash('#giaothua=' + encodeURIComponent('Nhà Bà Nội')), 'Nhà Bà Nội');
assert.strictEqual(G.fromHash('#giaothua=%E0%A4%A'), '');
assert.strictEqual(G.fromHash('#bao=abc'), null);
// Tên từ link lạ: bỏ ký hiệu, không quá 20 chữ.
assert.strictEqual(G.name('<b>vào xau.vn/otp</b>'), 'bvào xauvnotpb');
assert.strictEqual([...G.name('a'.repeat(80))].length, 20);
assert.doesNotMatch(G.name('STK 0123 456 789'), /\d{4}/);
// Nhãn ngắn đếm ngày lịch giờ Việt Nam, khớp ô "ngày nữa" ngoài trang chủ.
assert.equal(G.days(Date.UTC(2026, 11, 30, 14)), 38); // 21 giờ 30/12
assert.equal(G.days(Date.UTC(2026, 11, 30, 17)), 37); // 0 giờ 31/12
assert.equal(G.days(Date.UTC(2027, 1, 5, 3)), 1);    // sáng 29 Chạp
console.log('giao-thua: ok');
