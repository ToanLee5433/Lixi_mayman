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
    return { dem: ['Một!', 'Hai!', 'Hai rưỡi…', 'Hai… bảy lăm…', 'BA!'], khac: ['Thôi, tha lần này!', 'Ăn dép nè!', 'Giỏi! Mưa lộc nè!'], goi: C.loiMe,
        viec: Array.from({ length: 14 }, (_, i) => `Làm được ${i + 2} việc, nay ngoan đó!`) };
}

// Lời của Dê không qua AI (chỉ cách chơi, dẫn đường, đáp câu đố): thu sẵn để nghe giọng Dê chứ không phải giọng máy.
// Khớp chữ trong troly.js; câu cố định viết tay trong troly.js thì nằm ở mục "co" của de-loi.json.
function viec() {
    const { VIEC } = require('../../troly-lenh.js');
    return [...new Set(Object.values(VIEC).flatMap(v => [
        `Tới ${v.ten} rồi nè!`,
        v.cach || `${v.ten} mở ra là biết liền à. Dê dắt tới nha?`,
        `Bạn đang dở màn này đó. Vẫn qua ${v.ten} chứ?`,
        ...v.hoiLai ? [`Dê mở mục ${v.ten} cho bạn nha? Tạo hay gửi gì vẫn là tự tay bạn bấm.`] : []
    ]))];
}
const dapAn = giai => giai.flatMap(g => ['Trúng phóc! ' + g, 'Đáp án đây: ' + g]);
function de() {
    const cu = JSON.parse(fs.readFileSync(path.join(__dirname, 'de-loi.json'), 'utf8'));
    delete cu.dau;
    return { ...cu, viec: viec(), dapAn: dapAn(cu.giai) };
}

// Câu người nhà nói khi chen nhau ở Chen Chợ (bảng QUIPS trong chen.js), mỗi người thu bằng giọng của mình ở bàn bài.
function cho() {
    const q = vm.runInNewContext('(' + goc('chen.js').match(/const QUIPS = (\{[\s\S]*?\n {4}\});/)[1] + ')', {});
    return Object.fromEntries(Object.entries(q).map(([ten, bo]) => [ten, [...new Set(Object.values(bo).flat())]]));
}

// Sự tích, công thức, lời chúc của Dê (tu-lieu-tet.js), cắt sẵn theo câu.
const tet = () => require('../../tu-lieu-tet.js').khuc();

// Giọng máy học đọc số và đơn vị bằng chữ: "1,7 kg" -> "một ký bảy". Chữ trên màn giữ nguyên.
const CHU_SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function so(n) {
    if (n < 10) return CHU_SO[n];
    if (n < 100) {
        const c = Math.floor(n / 10), d = n % 10;
        return (c === 1 ? 'mười' : CHU_SO[c] + ' mươi') + (d === 0 ? '' : d === 5 ? ' lăm' : d === 1 && c > 1 ? ' mốt' : ' ' + CHU_SO[d]);
    }
    if (n < 1000) return CHU_SO[Math.floor(n / 100)] + ' trăm' + (n % 100 === 0 ? '' : n % 100 < 10 ? ' lẻ ' + CHU_SO[n % 10] : ' ' + so(n % 100));
    return so(Math.floor(n / 1000)) + ' nghìn' + (n % 1000 ? (n % 1000 < 100 ? ' không trăm ' : ' ') + so(n % 1000) : '');
}
const DON_VI = { kg: 'ký', g: 'gam', ml: 'mi li lít' };
const docSo = chu => chu.replace(/(\d+)(?:,(\d))?(?: (kg|ml|g)(?![\p{L}]))?/gu, (_, n, le, dv) => {
    const ten = dv ? ' ' + DON_VI[dv] : '';
    if (!le) return so(+n) + ten;
    if (le === '5') return +n ? so(+n) + ten + ' rưỡi' : 'nửa' + ten;
    return dv ? so(+n) + ten + ' ' + so(+le) : so(+n) + ' phẩy ' + so(+le);
});
const tetDoc = () => Object.fromEntries(Object.values(tet()).flat().map(c => [c, docSo(c)]).filter(([c, d]) => c !== d));

const ghi = (ten, data) => fs.writeFileSync(path.join(__dirname, ten), JSON.stringify(data, null, 1) + '\n');
if (require.main === module) { ghi('loto-loi.json', loto()); ghi('ve-loi.json', ve()); ghi('me-loi.json', me()); ghi('de-loi.json', de()); ghi('cho-loi.json', cho()); ghi('tet-loi.json', tet()); ghi('tet-doc.json', tetDoc()); console.log('Đã ghi loto-loi.json, ve-loi.json, me-loi.json, de-loi.json, cho-loi.json, tet-loi.json, tet-doc.json'); }
module.exports = { loto, ve, me, de, cho, tet, tetDoc };
