const assert = require('node:assert');
const Gui = require('../gui.js');

const full = { t: 'bao', g: 'Chú Ba', n: 'Bé Na', m: 'Năm mới phát tài 🧧', s: 50000, q: 'bỏ qua', c: 'do', h: 'Ai gói bánh?', d: 'Bà Nội', i: 'abcd1234' };
const code = Gui.encode(full);
assert.match(code, /^[A-Za-z0-9_-]+$/);
assert.deepStrictEqual(Gui.decode(code), { ...full, q: '', k: '', o: 0 });
// Mẫu bao và giờ mở: chỉ nhận giá trị biết trước.
const hen = Date.UTC(2027, 1, 5, 17) / 60000;
assert.strictEqual(Gui.decode(Gui.encode({ g: 'A', k: 'vang', o: hen })).o, hen);
assert.strictEqual(Gui.tidy({ g: 'A', k: 'vang' }).k, 'vang');
for (const bad of [{ k: 'tim' }, { o: 5 }, { o: 1e12 }, { o: 1.5 }]) { const t = Gui.tidy({ g: 'A', ...bad }); assert.strictEqual(t.k, ''); assert.strictEqual(t.o, 0); }
assert.strictEqual(Gui.left(90061000), '1 ngày 1 giờ');
assert.strictEqual(Gui.left(61000), '1 phút 1 giây');

// Link lạ, link cụt, link nhét bậy đều không làm hỏng trang.
for (const bad of ['', '!!!', code.slice(0, 20), 'bnVsbA', Buffer.from('{"g":""}').toString('base64url'), 'a'.repeat(3001), undefined]) assert.strictEqual(Gui.decode(bad), null);
const odd = Gui.tidy({ t: 'khac', g: 'A', s: -5, c: 'lung-tung', i: '<img>', n: 7, extra: 1 });
assert.deepStrictEqual(odd, { t: 'bao', g: 'A', n: '', m: '', s: 0, q: '', c: '', h: '', d: '', k: '', o: 0, i: '' });
assert.strictEqual(Gui.tidy({ g: 'A', s: 2e9 }).s, 0);
assert.strictEqual([...Gui.tidy({ g: 'A', m: '🧧'.repeat(500) }).m].length, 160);
// Câu đố thiếu đáp án thì bỏ cửa ải. Đơn xin không có cửa ải.
assert.strictEqual(Gui.tidy({ g: 'A', c: 'do', h: 'Ai?', d: ' ! ' }).c, '');
assert.strictEqual(Gui.tidy({ g: 'A', t: 'xin', c: 'choc' }).c, '');

// Đường link trong lời nhắn bị ẩn, câu thường giữ nguyên.
for (const spam of ['vào https://xau.example/nhap-otp ngay', 'xem www.abc.vn nhé', 'bấm nhanlixi.com/abc', 'ngân-hàng.vn']) assert.match(Gui.clean(spam, 160), /đã ẩn link/);
for (const fine of ['Chúc mừng năm mới. Vui nha.', 'Lộc 50.000đ, tối nay 8.30 gặp', 'v.v... và mây mây']) assert.strictEqual(Gui.clean(fine, 160), fine);

// Số tài khoản, số điện thoại bị ẩn ở mọi ô hiện ra; số tiền viết đúng kiểu thì giữ.
for (const stk of ['chuyển vào STK 0123456789', 'stk 0123 4567 89', 'gọi 090-123-4567', '0123.456.789đ', '１２３４５６７８９', '1903 1234 (5678)']) assert.match(Gui.clean(stk, 160), /đã ẩn số/, stk);
for (const fine of ['lộc 10.000.000đ nha', 'cho 1.000.000 đồng', 'sinh 6/2/2027', 'mã 1234567']) assert.strictEqual(Gui.clean(fine, 160), fine);
const scam = Gui.tidy({ t: 'xin', g: 'STK 0123456789', n: '0987654321', m: 'ck 19031234567', q: '001100220033', s: 500000000 });
assert.doesNotMatch([scam.g, scam.n, scam.m, scam.q].join(' '), /\d{8}/);
assert.strictEqual(scam.s, 500000000);

assert.strictEqual(Gui.plain('Bà Nội!'), Gui.plain('  ba noi '));
assert.strictEqual(Gui.plain('Đào'), 'dao');
console.log('gui: ok');
