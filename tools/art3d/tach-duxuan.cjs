// Tách gói mô hình Du xuân để vài giây là bước đi được: thân người và đồ cầm tay (tải trước), mỗi cái đầu một gói nhỏ
// (đầu của người chơi tải cùng lúc, đầu người khác tải sau), và làng (tải sau cùng).
// Chạy lại sau mỗi lần duxuan.py gói art/3d/duxuan.bin: node tools/art3d/tach-duxuan.cjs
// tests/xuan-core.cjs kiểm hai gói khớp gói gốc.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib');
const NGUOI = /^(than|longden|namhuong|motnen|ongtre|tuimuoi|cuonchu|canhloc|vit|tuiloc|ongque|thetre|manhkeo|baolixi|nganxam|cuonxam|hoaloc)$/;
const goc = path.join(__dirname, '..', '..', 'art', '3d');
const LOP = [[3, 2], [3, 1], [4, 1]]; // [số trục, số byte] của vị trí, pháp tuyến, màu; cùng cách giải trong tai() ở chay-canh.js

/** Giải một gói: { ten: [ti, [{ n, goc, v: [3 mảng], i }]] }, mỗi trục là mảng số nguyên như trong tệp. */
function giai(tep) {
    let b = fs.readFileSync(tep); if (b[0] === 31 && b[1] === 139) b = zlib.gunzipSync(b);
    const jl = b.readUInt32LE(0), nv = b.readUInt32LE(4), ni = b.readUInt32LE(8), head = JSON.parse(b.subarray(12, 12 + jl));
    let o = 12 + jl;
    const lop = LOP.map(([truc, cd]) => Array.from({ length: truc }, () => { const a = new Int32Array(nv), mat = cd === 2 ? 65535 : 255; let s = 0; for (let i = 0; i < nv; i++) { s = s + (cd === 2 ? b[o + i] | b[o + nv + i] << 8 : b[o + i]) & mat; a[i] = s; } o += nv * cd; return a; }));
    const idx = o, ra = {};
    for (const [ten, [ti, khuc]] of Object.entries(head)) ra[ten] = [ti, khuc.map(([n, g, v, vc, i, ic]) => {
        const chi = new Uint16Array(ic); let moi = 0; for (let k = 0; k < ic; k++) { const c = moi - (b[idx + i + k] | b[idx + ni + i + k] << 8); chi[k] = c; if (c === moi) moi++; }
        return { n, goc: g, lop: lop.map(truc => truc.map(a => a.slice(v, v + vc))), chi };
    })];
    return ra;
}

function goi(mo) {
    const head = {}, khuc = []; let nv = 0, ni = 0;
    for (const [ten, [ti, ds]] of Object.entries(mo)) head[ten] = [ti, ds.map(k => { const vc = k.lop[0][0].length, dong = [k.n, k.goc, nv, vc, ni, k.chi.length]; nv += vc; ni += k.chi.length; khuc.push(k); return dong; })];
    const json = Buffer.from(JSON.stringify(head)), dau = Buffer.alloc(12); dau.writeUInt32LE(json.length, 0); dau.writeUInt32LE(nv, 4); dau.writeUInt32LE(ni, 8);
    const phan = [dau, json];
    LOP.forEach(([truc, cd], l) => { for (let t = 0; t < truc; t++) { const ra = Buffer.alloc(nv * cd), mat = cd === 2 ? 65535 : 255; let i = 0, s = 0; for (const k of khuc) for (const x of k.lop[l][t]) { const d = x - s & mat; ra[i] = d & 255; if (cd === 2) ra[nv + i] = d >> 8; s = x; i++; } phan.push(ra); } });
    const ra = Buffer.alloc(ni * 2); let i = 0;
    for (const k of khuc) { let moi = 0; for (const c of k.chi) { const d = moi - c & 65535; ra[i] = d & 255; ra[ni + i] = d >> 8; if (c === moi) moi++; i++; } }
    phan.push(ra);
    return zlib.gzipSync(Buffer.concat(phan), { level: 9 });
}

/** Tên gói chứa một mô hình. */
const goiCua = t => /^dau\d+$/.test(t) ? `duxuan-${t}.bin` : NGUOI.test(t) ? 'duxuan-nguoi.bin' : 'duxuan-lang.bin';
module.exports = { giai, goiCua };
if (require.main === module) {
    const mo = giai(path.join(goc, 'duxuan.bin'));
    for (const ten of new Set(Object.keys(mo).map(goiCua))) {
        const ra = goi(Object.fromEntries(Object.entries(mo).filter(([t]) => goiCua(t) === ten)));
        fs.writeFileSync(path.join(goc, ten), ra); console.log(ten, Math.round(ra.length / 1024), 'KB');
    }
}
