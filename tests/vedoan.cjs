// Luật, từ ngữ, nét vẽ và mạng nhận hình của Vẽ đoán Tết.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const V = require('../vedoan-nao.js');
assert.equal(new Set(V.LOP).size, 100); assert.ok(V.DE.every(d => d.length >= 60), 'mỗi mức đủ từ');
const moi = V.DE.flat().map(t => t[0]); assert.equal(new Set(moi).size, moi.length, 'từ không lặp');
for (const t of V.DE.flat()) for (const x of t) assert.equal(V.chuan(x), t[0], x + ' phải về đúng từ của nó');
for (const [a, b] of [['CON CÁ!', 'ca'], ['trái thơm', 'quả dứa'], ['heo', 'con heo'], ['banh  chung', 'bánh chưng'], ['Đèn Lồng', 'đèn lồng'], ['hoa sen', 'bông sen']]) assert.equal(V.chuan(a), V.chuan(b), a);
assert.notEqual(V.chuan('bánh tét'), V.chuan('bánh chưng')); assert.ok(V.gan('banh chun', 'bánh chưng')); assert.ok(!V.gan('con gà', 'bánh chưng')); assert.ok(!V.gan('bánh chưng', 'bánh chưng'));
// Máy chấm: tên gọi vùng miền, chữ đệm quen miệng, gõ trượt một chữ ở từ dài.
for (const [doan, tu] of [['con lợn', 'con heo'], ['lợn đất', 'heo đất'], ['nón bảo hiểm', 'mũ bảo hiểm'], ['rửa bát', 'rửa chén'], ['cái kính', 'gương'], ['bông mai', 'hoa mai'], ['bông đào', 'hoa đào'], ['trái xoài', 'quả xoài'], ['đèn cầy', 'cây nến'], ['cái chăn', 'cái chăn'],
    ['chắc là con gà', 'con gà'], ['con gà đó nha', 'con gà'], ['hình như là bánh chưng phải không', 'bánh chưng'], ['ngoi nha', 'ngôi nhà'], ['banh chun', 'bánh chưng'], ['bánh chưgn', 'bánh chưng'], ['con chuộtt', 'con chuột']]) assert.equal(V.chuan(doan), V.chuan(tu), doan + ' = ' + tu);
for (const [doan, tu] of [['đau lưng', 'đau bụng'], ['gà hay vịt', 'con gà'], ['bánh tét', 'bánh chưng'], ['ô tô', 'cái dù'], ['con gấu', 'con trâu'], ['nhảy dù', 'nhảy dây'], ['không phải con gà', 'con gà']]) assert.notEqual(V.chuan(doan), V.chuan(tu), doan + ' không phải ' + tu);
assert.ok(V.chungChu('bánh tét', 'bánh chưng')); assert.ok(!V.chungChu('con gà', 'con trâu')); assert.ok(!V.chungChu('bánh chưng', 'bánh chưng')); assert.ok(!V.chungChu('pháo', 'bánh chưng'));
assert.equal(V.goiY('bánh chưng'), '4 5'); assert.equal(V.baTu(() => 0).length, 3);
// Đề mặc định chỉ lấy ba mức đồ vật; mức việc làm, cảnh chỉ ra khi chủ bàn chọn Khó. Đề càng khó càng nhiều giờ.
for (let i = 0; i < 300; i++) { assert.ok(V.baTu(Math.random).every(t => V.muc(t) < 3)); assert.deepEqual(V.baTu(Math.random, [], true).map(V.muc), [1, 2, 3]); }
assert.deepEqual([0, 1, 2, 3].map(m => V.giayDe(150, m)), [150, 188, 225, 263]); assert.equal(V.giayDe(210, 3), 300); assert.ok(!V.baTu(() => 0, ['bánh chưng']).includes('bánh chưng'));
for (const t of moi) assert.ok(V.goiY(t).length <= 40 && t.length <= 40);

// Nét: gói rồi mở ra không đổi, tin hỏng không làm sập.
const p = [[0, 0], [1023, 512], [7, 999]]; assert.deepEqual(V.moDiem(V.goiDiem(p)), p); assert.deepEqual(V.moDiem('zz!!'), []);
let t = V.ap({ net: [], giay: 0 }, 'b31' + V.goiDiem(p.slice(0, 1)) + ';n' + V.goiDiem(p.slice(1))); assert.deepEqual(t.net, [{ m: 3, c: 1, p }]);
V.ap(t, 'b01' + V.goiDiem(p)); V.ap(t, 'u;p2'); assert.equal(t.net.length, 1); assert.equal(t.giay, 2); V.ap(t, 'x'); assert.equal(t.net.length, 0); V.ap(t, 'n0000;;q;b'); assert.equal(t.net.length, 0);
assert.equal(V.bot(Array.from({ length: 50 }, (_, i) => [i * 10, i * 10])).length, 2);

// Các pha của bàn: ba người, máy nào tính cũng ra như nhau.
const g = (o = {}) => ({ u: 'x', n: 'A', r: 1, s: 0, h: 0, o: 1, ...o }), t0 = 1e12, d = { van: { r: 1, s: 8, b: t0, n: 6 }, ghe: { 0: g(), 2: g(), 5: g(), 6: g({ r: 0 }) } };
assert.equal(V.pha({}, t0).p, 'cho'); assert.equal(V.pha(d, t0 + 1000).p, 'mo'); let q = V.pha(d, t0 + 5000); assert.deepEqual([q.p, q.g, q.k, q.ngoi.length], ['chon', 0, 100, 3]);
assert.equal(V.pha(d, t0 + 4000 + 15500).g, 2, 'người chậm chọn mất lượt'); d.luot = { k: 100, g: 0, h: 'x', d: '3', b: t0 + 9000 };
q = V.pha(d, t0 + 10000); assert.equal(q.p, 've'); d.trung = { 100: { 2: t0 + 12000 } }; assert.equal(V.pha(d, t0 + 20000).p, 've'); d.trung[100][5] = t0 + 15000;
assert.equal(V.pha(d, t0 + 16500).p, 'lo'); q = V.pha(d, t0 + 24000); assert.deepEqual([q.p, q.i, q.g], ['chon', 1, 2]);
delete d.trung; q = V.pha(d, t0 + 9000 + V.T * 1000 + 1); assert.equal(q.p, 'lo'); assert.equal(V.pha(d, t0 + 30000, t0 + 29000).p, 've'); delete d.ghe[0]; assert.equal(V.pha(d, t0 + 30000, t0 + 29000).p, 'lo', 'người vẽ rời bàn');
d.ghe[0] = g(); d.ghe[6] = g({ h: 100 }); d.trung = { 100: { 2: t0 + 12000, 5: t0 + 15000 } }; assert.equal(V.pha(d, t0 + 16500).p, 'lo', 'người vào giữa lượt không kéo dài lượt');
d.luot.k = 105; d.luot.g = 6; d.trung = {}; assert.equal(V.pha(d, t0 + 9000 + V.T * 1000 + 8000).p, 'het'); d.van.r = 2; for (const i in d.ghe) d.ghe[i].r = 2; assert.equal(V.pha(d, t0 + 9000).i, 0, 'ván mới bắt đầu lại từ lượt đầu');
assert.equal(V.diemDoan(0, 0), 50 + V.T);
// Nhịp chơi ghi ở van.t: lượt dài đúng như chủ bàn chọn, điểm đoán vẫn cùng một thang.
assert.deepEqual(Object.values(V.NHIP).map(x => x[1]), [90, 150, 210]);
assert.equal(V.diemDoan(0, 0, 180), 130); assert.equal(V.diemDoan(0, 90000, 180), 90); assert.equal(V.diemDoan(0, 200000, 180), 50);
{ const d2 = { van: { r: 1, s: 0, b: t0, n: 2, t: 120 }, ghe: { 0: g(), 1: g() }, luot: { k: 100, g: 0, h: 'x', d: '3', b: t0 } }; let k = V.pha(d2, t0 + 119000); assert.deepEqual([k.p, k.tong, k.con], ['ve', 120, 1000]); assert.equal(V.pha(d2, t0 + 121000).p, 'lo'); d2.trung = { 100: { 1: t0 + 30000 } }; assert.equal(V.pha(d2, t0 + 31000).p, 'lo', 'cả bàn đoán ra thì qua lượt sớm'); } assert.equal(V.diemDoan(0, 1e9), 50); assert.ok(V.soLuot(8) <= 24);
(async () => {
    assert.equal(await V.maHoa('AB:100', 'con cọp'), await V.maHoa('AB:100', 'HO')); assert.notEqual(await V.maHoa('AB:100', 'con cọp'), await V.maHoa('AB:101', 'con cọp')); assert.match(await V.maHoa('a', 'b'), /^[0-9a-f]{64}$/);
    // Mạng nhận hình: chạy trên 200 tranh mẫu đã thu về 28x28 (hai tranh mỗi loại).
    const b = fs.readFileSync(path.join(__dirname, '../art/ve/nao.bin')), nao = V.dungNao(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), m = fs.readFileSync(path.join(__dirname, 've-mau.bin')); assert.ok(b.length < 170000, 'mạng phải nhẹ');
    let mot = 0, ba = 0; const n = m.length / 785, luc = performance.now(); for (let i = 0; i < n; i++) { const x = Float32Array.from(m.subarray(i * 785 + 1, i * 785 + 785), v => v / 255), kq = [...V.chay(nao, x)].map((v, j) => [v, j]).sort((a, c) => c[0] - a[0]); mot += kq[0][1] === m[i * 785]; ba += kq.slice(0, 3).some(k => k[1] === m[i * 785]); }
    const ms = (performance.now() - luc) / n; assert.ok(mot / n > .75, 'đúng ngay ' + mot / n); assert.ok(ba / n > .88, 'đúng trong ba ' + ba / n);
    console.log(`Ve doan: ok, dung ngay ${(mot / n * 100).toFixed(0)}%, trong ba ${(ba / n * 100).toFixed(0)}%, ${ms.toFixed(1)} ms moi lan`);
})().catch(error => { console.error(error); process.exit(1); });
