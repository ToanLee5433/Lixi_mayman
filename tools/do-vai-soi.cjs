// Đo từng vai của Sói Về Ăn Tết bằng người máy, một luồng.
//   node tools/do-vai-soi.cjs [--van=500] [--n=7,9,12]   thêm từng vai vào một làng cơ bản, xem ba phe đổi ra sao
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

{
    const cu = [];
    for (const n of lay('n', '7,9,12').split(',').map(Number)) {
        const ds = [null, ...C.DAC_BIET.filter(v => v !== 'boi' && v !== 'neu')];
        for (const v of ds) {
            const bai = lang(n, v);
            if (C.loiBo(bai, n)) continue;
            const r = do_(bai);
            cu.push({ n, vai: v || '', ...r });
            ghiRa('do-vai-soi.json', cu);
            console.log(`${n} ${v || '(gốc)'}: làng ${r.lang} sói ${r.soi} ba ${r.ba} ${JSON.stringify(r.rieng)}`);
        }
    }
}
