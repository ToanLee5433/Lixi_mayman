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
for (const cau of ['kể chuyện về con mèo nhà mình', 'đi ăn quán không', 'tết này về nhà sớm nha', 'bà bán cua ở chợ', 'mình không muốn chơi bầu cua nữa đâu buồn lắm', 'bầu cua tôm cá ngày xưa ông bà hay chơi vui lắm', 'chúc Tết ông bà', 'cô hỏi bao giờ cưới', 'mấy ngày nữa tết', 'đừng mở tiến lên', 'mình nhớ nhà quá'])
    assert.equal(hieu(cau), null, cau);
// Ma Sói: mở được, chỉ được luật, còn hỏi vai ai thì Dê đứng ngoài
for (const cau of ['mở ma sói', 'choi ma soi', 'mở sói về ăn tết']) assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['mo', 'soi'], cau);
for (const cau of ['ma sói chơi sao', 'luật ma sói']) assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['chi', 'soi'], cau);
for (const cau of ['ai là sói', 'Dê ơi đoán giúp ai là sói', 'chú Ba có phải sói không', 'tui là vai gì', 'vai của nó là gì']) assert.equal(hieu(cau)?.loai, 'vai', cau);
for (const cau of ['nước có phải sôi không', 'con ma sói đó đáng sợ không ta']) assert.equal(hieu(cau), null, cau);
// Giọng ba miền và chữ máy chép lệch vẫn ra đúng trò
for (const [cau, id] of Object.entries({ 'tiếng nên': 'tienlen', 'mở tiếng lênh đi': 'tienlen', 'cho tui chơi lô tô hông': 'loto', 'mở dê chại': 'dechay', 'mở chen trợ tết': 'chencho', 'sin trữ ông đồ': 'xinchu',
    'mở gộp wả': 'gopqua', 'bầu qua': 'baucua', 'vẻ đoáng': 'vedoan', 'mở pháo wa': 'phaohoa', 'nổ nhu pháo': 'phao', 'coi lịch cái nè': 'lich' }))
    assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['mo', id], cau);
for (const [cau, id] of Object.entries({ 'chơi lô tô răng': 'loto', 'bầu cua chơi làm sao': 'baucua', 'chỉ tui chơi ô ăn quang': 'oanquan' }))
    assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.id], ['chi', id], cau);
// Câu nhờ không nói tên, nói tiếp chuyện vừa nhắc, và mấy việc của chính khung chat
for (const [cau, ids] of Object.entries({ 'tui muốn đánh bài': 'tienlen', 'muốn chụp hình': 'anh', 'nhà sáu người chơi gì': 'phao', 'có hai đứa thì chơi gì': 'oanquan', 'một mình chơi gì cho vui': 'dechay' }))
    assert.deepEqual([hieu(cau)?.loai, hieu(cau)?.ids?.[0]], ['goi-y', ids], cau);
assert.deepEqual(hieu('mở cái đó đi', 'tienlen'), { loai: 'mo', id: 'tienlen' });
assert.deepEqual(hieu('cái đó chơi sao', 'loto'), { loai: 'chi', id: 'loto' });
assert.equal(hieu('mở cái đó đi'), null);
for (const [cau, loai] of Object.entries({ 'kể chuyện cười đi': 'chuyen', 'kể nữa đi': 'chuyen', 'kể chuyện vui nghe coi': 'chuyen', 'đố mình một câu': 'do', 'đố tui đi': 'do', 'nói lại đi': 'lap', 'nói chậm lại': 'cham', 'nói nhanh lên': 'nhanh', 'tắt nhạc': 'nhac', 'bật nhạc tết': 'nhac', 'tạm biệt': 'dong' }))
    assert.equal(hieu(cau)?.loai, loai, cau);
for (const cau of ['hông', 'khỏi', 'thôi khỏi']) assert.equal(dongY(cau), false, cau);
for (const cau of ['ừa', 'triển', 'chơi luôn']) assert.equal(dongY(cau), true, cau);
for (const cau of ['ừ', 'ok', 'mở đi', 'được', 'có']) assert.equal(dongY(cau), true, cau);
for (const cau of ['thôi', 'không', 'khoan đã', 'hủy']) assert.equal(dongY(cau), false, cau);
assert.equal(dongY('cách chơi bầu cua'), null);

// Chuyện và câu đố viết sẵn: ngắn, không trùng, câu đố nào cũng có đáp án
const { truyen, do: cauDo } = require('../troly-chuyen.js');
assert.ok(truyen.length >= 15 && new Set(truyen).size === truyen.length);
for (const c of truyen) assert.ok(c.split(/\s+/).length <= 55, 'chuyện dài quá: ' + c.slice(0, 30));
for (const [hoiDo, dap, giai] of cauDo) assert.ok(hoiDo.endsWith('?') && dap.length && giai, hoiDo);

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
// Hỏi một lá bài thì không trả nguyên bài cách chơi.
for (const cau of ['trong lá cuối, lá họ hàng là lá gì', 'lá họ hàng là gì', 'lá quay xe trong lá cuối là gì']) assert.equal(hieu(cau), null, cau);
assert.equal(hieu('cách chơi lá cuối')?.loai, 'chi');
import('../may-chu/worker.mjs').then(({ LENH, khaySan, catKhay, GOI_Y }) => {
    for (const id of Object.keys(LENH)) assert.ok(VIEC[id], 'máy chủ đề nghị mã lạ: ' + id);
    for (let i = 0; i < 5; i++) catKhay(GOI_Y[0], { traLoi: 'c' + i });
    assert.equal(khaySan(GOI_Y[0]), null, 'chưa đủ khay thì vẫn hỏi AI');
    catKhay(GOI_Y[0], { traLoi: 'c5' });
    assert.ok(khaySan(GOI_Y[0]).traLoi);
    console.log('troly: ổn,', Object.keys(VIEC).length, 'việc');
});
