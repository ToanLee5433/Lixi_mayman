// Đo từng vai của Sói Về Ăn Tết bằng người máy, một luồng.
//   node tools/do-vai-soi.cjs suc [--van=300]          so vài mức sức của Hồ Ly Tinh và Ông Địa trên các bộ làng loạn có hai vai này
//   node tools/do-vai-soi.cjs vai [--van=500] [--n=7,9,12]   thêm từng vai vào một làng cơ bản, xem ba phe đổi ra sao
//   node tools/do-vai-soi.cjs manh [--van=500] [--n=7,9,12]  so hai mức sức của Cô Hàng Mứt và Khách Ở Đậu
const fs = require('node:fs');
const path = require('node:path');
const C = require('../soi-core.js');
const M = require('../soi-may.js');

const lay = (ten, mac) => process.argv.find(a => a.startsWith(`--${ten}=`))?.split('=')[1] || mac;
const VAN = Number(lay('van', 500));
const do_ = bai => M.tiLe(M.thu(bai, VAN, 11));
const ghiRa = (ten, data) => fs.writeFileSync(path.join(__dirname, ten), JSON.stringify(data, null, 1) + '\n');
// Làng cơ bản: đủ sói theo cỡ, Thầy Bói, Chú Dựng Nêu; thêm một vai cần đo vào chỗ Bà Con (hay chỗ sói thường).
const lang = (n, them) => { const bai = Array(C.soSoi(n)).fill('soi'); bai.push('boi', 'neu'); while (bai.length < n) bai.push('dan'); if (them) bai[bai.indexOf(C.laSoi(them) ? 'soi' : 'dan')] = them; return bai; };

if (process.argv[2] === 'suc') {
    const goc = { ...C.SUC };
    const muc = { ho: [{ hoSoi: true, hoCach: 3 }, { hoSoi: true, hoCach: 4 }, { hoSoi: false, hoCach: 4 }], dia: [{ diaDoi: .4 }, { diaDoi: .5 }, { diaDoi: .6 }] };
    for (const vai of ['dia', 'ho']) for (let n = C.IT_NHAT; n <= C.TOI_DA; n++) {
        const bai = C.boVai(n, 'loan');
        if (!bai.includes(vai)) continue;
        for (const m of muc[vai]) {
            Object.assign(C.SUC, goc, m);
            const r = do_(bai);
            console.log(`${vai} ${n} ${JSON.stringify(m)}: làng ${r.lang} sói ${r.soi} ba ${r.ba}`);
        }
    }
} else if (process.argv[2] === 'manh') {
    const goc = { ...C.SUC };
    for (const [vai, muc] of [['mut', [{ mutCach: 1 }, { mutCach: 2 }]], ['khach', [{ khachDo: 1 }, { khachDo: 0 }]]]) for (const n of lay('n', '7,9,12').split(',').map(Number)) for (const m of muc) {
        Object.assign(C.SUC, goc, m);
        const r = do_(lang(n, vai));
        console.log(`${vai} ${n} ${JSON.stringify(m)}: làng ${r.lang} sói ${r.soi} kèm ${JSON.stringify(r.rieng)}`);
    }
} else {
    const cu = [];
    for (const n of lay('n', '7,9,12').split(',').map(Number)) {
        const ds = [null, ...C.DAC_BIET.filter(v => v !== 'boi' && v !== 'neu')];
        for (const v of ds) {
            const bai = lang(n, v);
            if (C.loiBo(bai, n)) continue;
            const r = do_(bai);
            cu.push({ n, vai: v || '', ...r });
            ghiRa('do-vai-soi.json', cu);
            console.log(`${n} ${v || '(gốc)'}: làng ${r.lang} sói ${r.soi} ba ${r.ba} kèm ${JSON.stringify(r.rieng)}`);
        }
    }
}
