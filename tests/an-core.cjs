// Câu đố ẩn: luật và chữ. CÓ LỘ ĐÁP ÁN.
const assert = require('node:assert/strict');
const C = require('../an-core.js');

// Chữ đầu bảy tờ giấy nối lại thành câu ông giấu.
assert.equal(C.GIAY.map(g => g[0]).join(' ').toLocaleLowerCase('vi'), 'đời tôi may nhất là gặp bà');
assert.equal(C.VE_DUOI.map(c => c.replace(',', '')).join(' '), 'Xuân về cơm nóng vẫn chờ con');
assert.equal(C.VE_TREN.length, C.VE_DUOI.length);
assert.deepEqual(C.CHU.slice(1), C.VE_DUOI.slice(0, 6).map(c => c.replace(',', '')));

// Lượm đúng lượt mới tính.
let s = C.sach(null);
assert.deepEqual(C.veDuoi(s).filter(Boolean), []);
assert.equal(C.nhat(s, 3).buoc, 0);
for (let i = 0; i < 7; i++) s = C.nhat(s, i);
assert.equal(s.buoc, 7);
assert.equal(C.veDuoi(s).filter(Boolean).length, 6);
assert.equal(C.veDuoi({ ...s, xong: true }).filter(Boolean).length, 7);
assert.deepEqual(C.sach({ buoc: 99, goi: -2, xong: true }), { buoc: 7, goi: 0, triam: false, xong: true });
assert.equal(C.sach({ buoc: 2, xong: true }).xong, false);
assert.equal(C.sach('rác').buoc, 0);

// Câu hỏi cơm, gõ có dấu hay không đều được; câu hỏi nấu ăn thì không.
for (const t of ['Cơm chín chưa?', 'com chin chua', 'Bà nó ơi, cơm chín chưa', 'ăn cơm chưa', 'Có cơm chưa Dê', 'bà nó ơi có gì ăn không']) assert.ok(C.comChua(t), t);
for (const t of ['cách nấu cơm cho chín', 'chưa', 'cơm ngon quá', 'mấy ngày nữa Tết']) assert.ok(!C.comChua(t), t);

assert.equal(C.phao('Bà nó'), 'dung');
assert.equal(C.phao('BA NO'), 'dung');
assert.equal(C.phao('Bà'), 'gan');
assert.equal(C.phao('Chúc Tết!'), 'sai');
assert.equal(C.phao('mình ơi'), 'khac');

assert.equal(C.chuCuoi(' Con! '), 'dung');
assert.equal(C.chuCuoi('còn'), 'sai');
assert.equal(C.chuCuoi('cháu'), 'chau');
assert.equal(C.chuCuoi('Đời tôi may nhất là gặp bà.'), 'triam');

// Dê chỉ xen vào đúng lúc, chuyện thường thì để Dê trả lời như cũ.
assert.equal(C.de(0, 'cơm chín chưa'), null);
assert.equal(C.de(1, 'cơm chín chưa'), null);
assert.equal(C.de(2, 'cơm chín chưa').nhat, true);
assert.equal(C.de(3, 'cơm chín chưa'), null);
assert.match(C.de(2, 'đói bụng quá').loi, /Gần rồi/);
assert.match(C.de(2, 'Bánh chưng chín chưa bà?').loi, /ngày nào nhà cũng nấu/);
assert.equal(C.de(2, 'cách làm bánh chưng'), null);
assert.equal(C.de(2, 'mấy ngày nữa Tết'), null);
assert.equal(C.de(0, 'chúc Tết ông bà'), null);
assert.equal(C.de(4, 'ông ngoại thích quà gì'), null);
assert.match(C.de(0, 'ông nội đâu rồi').loi, /chân trang/);
assert.match(C.de(4, 'giấy đỏ').loi, /Dê gợi/);
assert.equal(C.de(7, 'giấy đỏ', true), null);
assert.equal(C.de(5, 'đời tôi may nhất là gặp bà').triam, true);
for (let b = 1; b <= 7; b++) assert.equal(C.GOI[b].length, 3, 'gợi ý bước ' + b);
console.log('an-core: ok');
