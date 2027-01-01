// Gom những câu nằm sẵn trong mã (câu rao lô tô, vè của Dê, lời mẹ đếm) ra các tệp <bộ>-loi.json cho công cụ tạo tiếng.
// Chạy sau khi sửa câu trong hoi-data.js hay deloc-brain.js: node tools/giong/loi-co-san.cjs  (tests/giong.cjs nhắc nếu quên)
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const goc = file => fs.readFileSync(path.join(__dirname, '../..', file), 'utf8');

function loto() {
    const D = vm.runInNewContext(goc('hoi-data.js') + '\nHoiData', {});
    const rao = [];
    for (let duoi = 0; duoi < 10; duoi++) for (let k = 0; k < 3; k++) rao.push([...D.rao(duoi, () => k)].join(' '));
    return { rao, so: Array.from({ length: 90 }, (_, i) => 'Số ' + D.spell(i + 1) + '!'), kinh: ['Kinh! Có người kinh rồi bà con ơi!'] };
}

function ve() {
    const m = goc('deloc-brain.js').match(/const verses = (\{[\s\S]*?\n {4}\});/);
    const verses = vm.runInNewContext('(' + m[1] + ')', {});
    const cau = ['Ve vẻ vè ve', 'Nghe vè Đinh Mùi', 'Ai thấy cũng vui', ...Object.values(verses).flat(), 'Năm mới bình an|Cười vang cả bàn', 'Vè đến đây thôi|Cho Dê đĩa xôi'].flatMap(x => x.split('|'));
    return { ve: [...new Set(cau)], ten: ['Có người bạn này'] };
}

// Lời mẹ trong "Mẹ đếm tới ba!": khớp chữ hiện trên màn ở chay.js và chay-core.js.
function me() {
    const C = require('../../chay-core.js');
    return { dem: ['Một!', 'Hai!', 'Hai rưỡi…', 'Hai… bảy lăm…', 'BA!'], khac: ['Thôi, tha lần này!', 'Ăn dép nè!'], goi: C.loiMe };
}

const ghi = (ten, data) => fs.writeFileSync(path.join(__dirname, ten), JSON.stringify(data, null, 1) + '\n');
if (require.main === module) { ghi('loto-loi.json', loto()); ghi('ve-loi.json', ve()); ghi('me-loi.json', me()); console.log('Đã ghi loto-loi.json, ve-loi.json, me-loi.json'); }
module.exports = { loto, ve, me };
