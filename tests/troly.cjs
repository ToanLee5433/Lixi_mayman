// Trợ lý Dê Lộc: nghe ra lệnh đúng (cả không dấu), không nhầm chuyện trò thành lệnh, và mọi việc đều có chỗ bấm thật.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { VIEC, hieu, dongY } = require('../troly-lenh.js');
const goc = path.join(__dirname, '..'), trang = fs.readFileSync(path.join(goc, 'index.html'), 'utf8');
const ma = fs.readdirSync(goc).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(goc, f), 'utf8')).join('\n');

const mo = {
    'mở Tiến lên': 'tienlen', 'mo tien len': 'tienlen', 'Dê ơi mở bầu cua giúp mình với': 'baucua', 'cho mình chơi lô tô': 'loto', 'vào chen chợ tết': 'chencho',
    'bắn pháo hoa': 'phaohoa', 'mở nổ như pháo': 'phao', 'tạo phòng': 'taophong', 'mở phòng lì xì': 'taophong', 'gửi lì xì': 'guibao', 'về trang chủ': 'trangchu',
    'Tiến lên': 'tienlen', 'lịch tết': 'lich', 'gieo quẻ đi': 'que', 'mở tiệm ảnh': 'anh', 'dê chạy': 'dechay', 'xin chữ ông đồ': 'xinchu'
};
for (const [cau, id] of Object.entries(mo)) assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['mo', id], cau);
for (const [cau, id] of Object.entries({ 'cách chơi bầu cua': 'baucua', 'chơi tiến lên sao': 'tienlen', 'chỉ cách chơi lô tô': 'loto', 'o an quan choi the nao': 'oanquan', 'luật lá cuối': 'lacuoi' }))
    assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['chi', id], cau);
assert.deepEqual(hieu('vào phòng 123 4567'), { loai: 'mo', id: 'vaophong', ma: '1234567' });
assert.equal(hieu('chuyển tiền cho bà 500 nghìn').loai, 'tien');
assert.equal(hieu('đọc số tài khoản của mình').loai, 'tien');
assert.equal(hieu('chơi gì bây giờ').loai, 'goi-y');
for (const cau of ['kể chuyện cười đi', 'bầu cua tôm cá ngày xưa ông bà hay chơi vui lắm', 'chúc Tết ông bà', 'cô hỏi bao giờ cưới', 'mấy ngày nữa tết', 'đừng mở tiến lên', 'mình nhớ nhà quá'])
    assert.equal(hieu(cau), null, cau);
for (const cau of ['ừ', 'ok', 'mở đi', 'được', 'có']) assert.equal(dongY(cau), true, cau);
for (const cau of ['thôi', 'không', 'khoan đã', 'hủy']) assert.equal(dongY(cau), false, cau);
assert.equal(dongY('cách chơi bầu cua'), null);

// Mỗi việc trong danh sách phải có chỗ thật trên web
for (const [id, v] of Object.entries(VIEC)) {
    if (v.hoi) assert.ok(ma.includes("Hoi.add('" + v.hoi + "'") || ma.includes("['" + v.hoi + "', '"), id + ': không có màn Hội xuân ' + v.hoi);
    else if (v.tet) assert.ok(trang.includes('id="panel-' + v.tet + '"'), id + ': không có hộp ' + v.tet);
    else if (v.deloc) assert.ok(['hohang', 'chiso', 've'].includes(v.deloc), id);
    else {
        const chon = v.bam.split(' ').pop();
        const co = chon.startsWith('#') ? trang.includes('id="' + chon.slice(1) + '"') : trang.includes(chon.slice(1, -1));
        assert.ok(co, id + ': không tìm thấy ' + v.bam);
    }
}
// Danh sách mã AI được đề nghị phải nằm trong danh sách trang làm được
import('../may-chu/worker.mjs').then(({ LENH, khaySan, catKhay, GOI_Y }) => {
    for (const id of Object.keys(LENH)) assert.ok(VIEC[id], 'máy chủ đề nghị mã lạ: ' + id);
    for (let i = 0; i < 5; i++) catKhay(GOI_Y[0], { traLoi: 'c' + i });
    assert.equal(khaySan(GOI_Y[0]), null, 'chưa đủ khay thì vẫn hỏi AI');
    catKhay(GOI_Y[0], { traLoi: 'c5' });
    assert.ok(khaySan(GOI_Y[0]).traLoi);
    console.log('troly: ổn,', Object.keys(VIEC).length, 'việc');
});
