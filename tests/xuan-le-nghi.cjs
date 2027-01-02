// Nghi lễ đi chùa: lời theo ngày âm, mâm lễ chỉ nhận đồ chay, bài khấn có ngày.
const assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const Lich = require('../lich-core.js'), XuanHoi = require('../xuan-le-hoi.js');
(async () => {
    const ma = fs.readFileSync(path.join(__dirname, '..', 'xuan-le-nghi.js'), 'utf8');
    const le = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(ma));
    const hom = iso => le.ngayLe(Lich.amLich(iso), XuanHoi.hom(iso, Lich.amLich), Lich.amLich(Lich.cong(iso, 1))).ten;
    assert.equal(hom('2027-01-01'), 'Ngày thường');
    assert.equal(hom('2027-02-06'), 'Ba ngày Tết');
    assert.equal(hom('2027-02-09'), 'Hội xuân chùa Keo');
    assert.equal(hom('2027-02-12'), 'Đầu xuân');
    assert.equal(hom('2027-02-05'), 'Ba mươi Tết');
    assert.equal(hom('2027-03-08'), 'Ngày mùng Một');
    assert.equal(hom('2027-03-22'), 'Ngày rằm');
    assert.deepEqual(le.LE_VAT.filter(v => !v.chay).map(v => v.id), ['ga', 'ma', 'tien']);
    assert.ok(le.LE_VAT.filter(v => !v.chay).every(v => v.vi));
    // ở đền Thánh không nói bàn Phật, không hẹn công đức (bước đó đã qua ở chùa)
    for (const v of le.LE_VAT.filter(v => !v.chay)) assert.ok(v.viDen && !/Phật|lát nữa/.test(v.viDen), v.id);
    assert.deepEqual(le.LE_VAT.filter(v => v.canh !== undefined).map(v => v.canh), [0, 1, 2]);
    assert.match(le.nhacKhay(['hoa']), /hương/);
    assert.match(le.nhacKhay(['huong', 'hoa']), /đủ/);
    const ng = le.ngayKhan(Lich.amLich('2027-02-09'), 'Đinh Mùi');
    assert.equal(ng, 'ngày mùng 4 tháng Giêng năm Đinh Mùi');
    for (const k of ['ducOng', 'phat', 'thanh']) assert.ok(le.KHAN[k](ng).some(d => d.includes(ng)), k);
    // chỗ đứng của người đi lễ: máy rộng thì nép sang bên, màn hẹp nhìn gần ban thì ẩn
    const ban = { che: [-2.6, 3.9, 1.1, 5.6, -15.6, -11.2], tam: [0, -11.4], may: { e: [.35, 3.2, -2.5], n: [-.05, 2.15, -12], f: 56 } };
    const rong = le.choDung({ ...ban, W: 1366, H: 768, top: 760, mep: 900, lx: 466 / 2 / 1366 });
    assert.ok(rong && Math.abs(rong[0]) >= 1.2 && rong[1] > -11.4);
    assert.equal(le.choDung({ ...ban, W: 320, H: 568, top: 200, ly: .27 }), null);
    console.log('xuan-le-nghi: ổn');
})().catch(e => { console.error(e); process.exit(1); });
