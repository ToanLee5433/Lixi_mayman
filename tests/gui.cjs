const assert = require('node:assert');
const Gui = require('../gui.js');

const full = { t: 'bao', g: 'Chú Ba', n: 'Bé Na', m: 'Năm mới phát tài 🧧', s: 50000, q: 'bỏ qua', c: 'do', h: 'Ai gói bánh?', d: 'Bà Nội', i: 'abcd1234' };
const code = Gui.encode(full);
assert.match(code, /^[A-Za-z0-9_-]+$/);
assert.deepStrictEqual(Gui.decode(code), { ...full, q: '' });

// Link lạ, link cụt, link nhét bậy đều không làm hỏng trang.
for (const bad of ['', '!!!', code.slice(0, 20), 'bnVsbA', Buffer.from('{"g":""}').toString('base64url'), 'a'.repeat(3001), undefined]) assert.strictEqual(Gui.decode(bad), null);
const odd = Gui.tidy({ t: 'khac', g: 'A', s: -5, c: 'lung-tung', i: '<img>', n: 7, extra: 1 });
assert.deepStrictEqual(odd, { t: 'bao', g: 'A', n: '', m: '', s: 0, q: '', c: '', h: '', d: '', i: '' });
assert.strictEqual(Gui.tidy({ g: 'A', s: 2e9 }).s, 0);
assert.strictEqual([...Gui.tidy({ g: 'A', m: '🧧'.repeat(500) }).m].length, 160);
// Câu đố thiếu đáp án thì bỏ cửa ải. Đơn xin không có cửa ải.
assert.strictEqual(Gui.tidy({ g: 'A', c: 'do', h: 'Ai?', d: ' ! ' }).c, '');
assert.strictEqual(Gui.tidy({ g: 'A', t: 'xin', c: 'choc' }).c, '');

// Đường link trong lời nhắn bị ẩn, câu thường giữ nguyên.
for (const spam of ['vào https://xau.example/nhap-otp ngay', 'xem www.abc.vn nhé', 'bấm nhanlixi.com/abc', 'ngân-hàng.vn']) assert.match(Gui.clean(spam, 160), /đã ẩn link/);
for (const fine of ['Chúc mừng năm mới. Vui nha.', 'Lộc 50.000đ, tối nay 8.30 gặp', 'v.v... và mây mây']) assert.strictEqual(Gui.clean(fine, 160), fine);

assert.strictEqual(Gui.plain('Bà Nội!'), Gui.plain('  ba noi '));
assert.strictEqual(Gui.plain('Đào'), 'dao');
console.log('gui: ok');
