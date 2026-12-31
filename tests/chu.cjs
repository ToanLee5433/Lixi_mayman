// Run with node tests/chu.cjs. Every character the fair can write must have brush strokes.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ChuNet = require('../chu-net.js');
const D = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'hoi-data.js'), 'utf8') + '\nHoiData', {});

const thieu = text => [...text.normalize('NFC')].filter(c => c !== ' ' && !ChuNet.viet(c));
for (const [word, , six, eight] of D.words) assert.deepEqual(thieu(word + ' ' + six + ' ' + eight), [], word);

// Cả bảng chữ quốc ngữ, hoa và thường, đủ năm thanh.
const vowels = 'aăâeêioôơuưy', tones = ['', '\u0301', '\u0300', '\u0309', '\u0303', '\u0323'];
const all = [...'bcdđfghjklmnpqrstvwxz', ...[...vowels].flatMap(v => tones.map(t => (v + t).normalize('NFC')))];
for (const c of all) for (const k of [c, c.toLocaleUpperCase('vi')]) {
    const g = ChuNet.chu(k);
    assert.ok(g && g.nets.length, 'thiếu nét cho ' + k);
    for (const net of g.nets) {
        assert.ok(net.length >= 2, 'nét quá ngắn ở ' + k);
        for (const point of net) assert.ok(point.length === 3 && point.every(Number.isFinite) && point[2] >= 0 && point[2] <= 10, k + ' ' + point);
    }
}
assert.equal(ChuNet.chu('?').nets.length > 0, true);
assert.equal(ChuNet.chu('€'), null);

// i mang thanh thì mất dấu chấm: ì có đúng số nét bằng i, ị thì thêm một.
assert.equal(ChuNet.chu('ì').nets.length, ChuNet.chu('i').nets.length);
assert.equal(ChuNet.chu('ị').nets.length, ChuNet.chu('i').nets.length + 1);
// Chữ mẫu: mỗi chữ hay xin đều có bản sắp riêng, điểm nào cũng là số, lực trong khoảng ngòi bút.
const ChuMau = require('../chu-mau.js');
for (const [word] of D.words) assert.ok(ChuMau.tim(word), 'thiếu chữ mẫu cho ' + word);
for (const word of ChuMau.ten) for (const net of ChuMau.tim(word)) {
    assert.ok(net.d.length >= 2, 'nét quá ngắn ở ' + word);
    for (const point of net.d) assert.ok(point.length === 3 && point.every(Number.isFinite) && point[2] >= 0 && point[2] <= 10, word + ' ' + point);
}
assert.equal(ChuMau.tim('  bình   AN ').length, ChuMau.tim('Bình An').length);
assert.equal(ChuMau.tim('constructor'), null);
// Phông ông đồ: tệp phải có kèm giấy phép, và phần tính toán thuần (xếp chữ, thứ tự mực loang) phải đúng.
for (const f of ['thai-hieu-dai-tu.woff2', 'thai-hieu-tieu-tu.woff2', 'LICENSE-thai-hieu.txt']) assert.ok(fs.existsSync(path.join(__dirname, '..', 'art', 'fonts', f)), 'thiếu ' + f);
const ChuPhong = require('../chu-phong.js');
assert.equal(ChuPhong.hoa('  bình   AN '), 'Bình An');
{
    const W = 30, H = 12, a = new Uint8Array(W * H), khoi = (x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) a[y * W + x] = 255; };
    khoi(1, 8, 4, 10); khoi(19, 27, 4, 10); khoi(12, 13, 0, 1); // hai thân chữ và một dấu chấm nằm giữa
    const { d, max } = ChuPhong.loang(a, W, H), cua = (x0, x1, y0, y1) => { const v = []; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) v.push(d[y * W + x]); return v; };
    const trai = cua(1, 8, 4, 10), phai = cua(19, 27, 4, 10), dau = cua(12, 13, 0, 1);
    assert.ok([...trai, ...phai, ...dau].every(v => v >= 0 && v <= max), 'mọi chỗ có mực đều được viết tới');
    assert.ok(Math.max(...trai) < Math.min(...phai), 'viết từ trái sang phải');
    assert.ok(Math.min(...dau) > Math.max(...phai), 'dấu đánh sau cùng');
    assert.equal(d[0 * W + 29], -1, 'ngoài chữ thì không có mực');
}
{ // Mực đi dọc theo nét: đầu kia của nét chữ U xa hơn hẳn khoảng cách chim bay
    const W = 20, H = 20, a = new Uint8Array(W * H);
    for (let y = 2; y <= 17; y++) a[y * W + 2] = a[y * W + 16] = 255;
    for (let x = 2; x <= 16; x++) a[17 * W + x] = 255;
    const { d } = ChuPhong.loang(a, W, H);
    assert.ok(d[2 * W + 16] > 35, 'khoảng cách theo nét: ' + d[2 * W + 16]);
}
{ // Hai tiếng: khung cao thì xếp chồng, khung ngang thì viết một hàng; không bao giờ lấn ra ngoài
    const so = [{ l: 0, r: 300, a: 220, d: 60 }, { l: 0, r: 220, a: 210, d: 10 }];
    for (const [khung, kieu] of [[{ x: 30, y: 40, w: 520, h: 600 }, 'doc'], [{ x: 10, y: 10, w: 600, h: 260 }, 'ngang']]) {
        const kq = ChuPhong.chia(so, khung, 200);
        assert.equal(kq.kieu, kieu);
        kq.o.forEach((o, i) => {
            const m = so[i];
            assert.ok(o.x - m.l * kq.k >= khung.x - .5 && o.x + m.r * kq.k <= khung.x + khung.w + .5, 'tràn ngang');
            assert.ok(o.y - m.a * kq.k >= khung.y - .5 && o.y + m.d * kq.k <= khung.y + khung.h + .5, 'tràn dọc');
        });
    }
}
// Đường bút của phông ông đồ: chữ cái quốc ngữ nào cũng có, dấu viết sau khi xong các chữ cái.
globalThis.ChuDuong = require('../chu-duong.js');
const doChu = s => ({ rong: [...s].length * 300, l: 0, r: 300, a: 700, d: 0 });
for (const ho of ['lon', 'nho']) {
    const db = globalThis.ChuDuong[ho];
    for (const c of [...all, ...'aăâeêioôơuưyfjwz']) for (const k of [c, c.toLocaleUpperCase('vi')]) {
        assert.ok(Object.hasOwn(db.net, k) || Object.hasOwn(db.ghep, k), `${ho}: chưa ghi đường bút cho ${k}`);
        const nets = ChuPhong.duong(k, ho, doChu);
        assert.ok(nets.length && nets.every(n => n.p.length && n.p.every(q => q.length === 2 && q.every(Number.isFinite))), `${ho}: đường bút hỏng ở ${k}`);
    }
    // "tốt": ba chữ cái viết trước, gạch t, mũ rồi mới tới sắc
    const chuCai = ChuPhong.duong('tot', ho, doChu), coDau = ChuPhong.duong('tốt', ho, doChu);
    assert.equal(coDau.length, chuCai.length + 2, ho);
    assert.ok(Math.max(...coDau.at(-2).p.map(q => q[1])) < -250, 'mũ và sắc nằm trên đầu chữ, viết sau cùng');
}
{ // Đầu bút đi nét nào hiện nét đó, và đi đúng chiều
    const W = 60, H = 30, a = new Uint8Array(W * H);
    for (let y = 8; y <= 12; y++) for (let x = 5; x <= 55; x++) a[y * W + x] = a[(y + 12) * W + x] = 255;
    const ht = ChuPhong.hanhTrinh([{ p: [[55, 10], [5, 10]] }, { p: [[5, 22], [55, 22]] }], 100);
    const d = ChuPhong.lich(a, W, H, ht, 100), luc = (x, y) => d[y * W + x];
    assert.ok(luc(50, 10) < luc(10, 10), 'nét trên đi từ phải sang trái');
    assert.ok(luc(5, 10) < luc(5, 22), 'xong nét trên mới tới nét dưới');
    assert.ok(luc(10, 22) < luc(50, 22), 'nét dưới đi từ trái sang phải');
    assert.ok(a.every((v, i) => !v || (d[i] >= 0 && d[i] <= ht.max)), 'mọi chỗ có mực đều được viết tới');
    assert.equal(d[0], -1, 'ngoài chữ thì không có mực');
}
console.log('chu ok');
