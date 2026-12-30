// Lịch bóc Tết: ngày âm, can chi và sổ bóc lịch. Chạy: node tests/lich.cjs
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const C = require('../lich-core.js');
const am = iso => { const a = C.amLich(iso); return [a.ngay, a.thang, a.nam]; };

// Mùng 1 Tết vài năm đã biết, và các mốc của Tết Đinh Mùi như trang đang ghi.
assert.deepEqual(am('2023-01-22'), [1, 1, 2023]);
assert.deepEqual(am('2024-02-10'), [1, 1, 2024]);
assert.deepEqual(am('2025-01-29'), [1, 1, 2025]);
assert.deepEqual(am('2026-02-17'), [1, 1, 2026]);
assert.deepEqual(am('2027-02-06'), [1, 1, 2027]);
assert.deepEqual(am('2027-02-05'), [29, 12, 2026], 'Năm nay không có 30 Tết');
assert.deepEqual(am('2027-01-30'), [23, 12, 2026], 'Ông Táo');
assert.deepEqual(am('2027-02-01'), [25, 12, 2026]);
assert.deepEqual(am('2027-02-20'), [15, 1, 2027], 'Rằm tháng Giêng');
assert.equal(C.amLich('2025-07-25').nhuan, true, '2025 nhuận tháng 6');
assert.equal(C.chuAm(C.amLich('2027-02-06')), 'Mùng 1 tháng Giêng');
assert.equal(C.canChiNgay('2000-01-01'), 'Mậu Ngọ');
assert.equal(C.canChiNam(2027), 'Đinh Mùi');
// Ngày dương của mỗi tờ trong "Lịch Tết" phải khớp ngày âm ghi cạnh nó.
const data = fs.readFileSync(path.join(__dirname, '../hoi-data.js'), 'utf8');
const lich = [...data.matchAll(/date: '(\d{4}-\d\d-\d\d)', lunar: '([^']+)'/g)];
assert.ok(lich.length >= 9);
for (const [, iso, chu] of lich) assert.equal(C.chuAm(C.amLich(iso)).replace('Mùng ', '').toLowerCase(), chu.replace(/^(Rằm)/, '15').replace('Mùng ', '').toLowerCase(), iso);
assert.equal(C.gioTot('2000-01-01').length, 6);

// Giờ Việt Nam đổi ngày lúc 17:00 giờ quốc tế.
assert.equal(C.sang(Date.UTC(2026, 11, 30, 16, 59)), '2026-12-30');
assert.equal(C.sang(Date.UTC(2026, 11, 30, 17, 0)), '2026-12-31');

// Khách mới: đúng một tờ. Bóc xong thì hết tờ, được món đầu tiên.
let r = C.boc(null, '2026-12-30');
assert.deepEqual([r.ngay, r.mon.id, r.state.da.length], ['2026-12-30', 'lixi', 1]);
assert.equal(C.boc(r.state, '2026-12-30').ngay, null);
// Lỡ hai ngày thì bóc bù từ tờ cũ nhất.
assert.deepEqual(C.choBoc(r.state, '2027-01-02'), ['2026-12-31', '2027-01-01', '2027-01-02']);
assert.equal(C.boc(r.state, '2027-01-02').ngay, '2026-12-31');
// Lỡ lâu quá thì chỉ bù sáu tờ, món đã sắm không mất.
const lau = C.choBoc(r.state, '2027-01-20');
assert.deepEqual([lau.length, lau[0], lau.at(-1)], [C.BU + 1, '2027-01-14', '2027-01-20']);
assert.equal(C.soMon(r.state), 1);
// Bóc đều mỗi ngày: đủ món trước giao thừa, sau đó vẫn bóc được, chỉ không thêm món.
let s = null, day = '2026-12-30', du = '';
for (let i = 0; i < 40; i++, day = C.cong(day, 1)) { const x = C.boc(s, day); s = x.state; assert.equal(x.ngay, day); if (x.du) du = day; if (i >= C.MON.length) assert.equal(x.mon, null); }
assert.equal(du, '2027-01-26'); assert.equal(C.soMon(s), C.MON.length);
// Đồng hồ máy bị chỉnh lùi, hoặc sổ bị hỏng, thì không vỡ.
assert.deepEqual(C.choBoc(s, '2026-12-01'), ['2026-12-01']);
assert.deepEqual(C.so({ da: ['abc', 5], tu: 'x' }, '2027-01-01'), { tu: '2027-01-01', da: [] });

// Mỗi món có hình, mỗi ngày tới rằm tháng Giêng in được đủ chữ.
for (const mon of C.MON) assert.ok(fs.existsSync(path.join(__dirname, '..', mon.hinh.split('?')[0])), mon.hinh);
assert.equal(new Set(C.MON.map(m => m.id)).size, C.MON.length);
for (let d = '2026-12-30'; d <= '2027-02-20'; d = C.cong(d, 1)) { const to = C.to(d); for (const k of ['chuAm', 'canChi', 'nen', 'kieng', 'chuc', 'caDao']) assert.ok(to[k], d + ' ' + k); }
assert.equal(C.to('2026-12-30').conTet, 38);
console.log('Lịch bóc Tết: ngày âm, can chi và sổ bóc lịch đều đúng.');
