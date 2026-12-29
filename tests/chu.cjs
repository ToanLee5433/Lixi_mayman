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
console.log('chu ok');
