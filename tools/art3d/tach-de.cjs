// Tách riêng chú Dê Lộc 3D từ art/3d/chay.bin thành art/3d/de-noi.bin cho trợ lý (troly-de.js),
// để mở khung chat khỏi phải tải cả con phố. Chạy lại khi chay.bin đổi: node tools/art3d/tach-de.cjs
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const root = path.resolve(__dirname, '../..');

let buf = fs.readFileSync(path.join(root, 'art/3d/chay.bin'));
if (buf[0] === 31 && buf[1] === 139) buf = zlib.gunzipSync(buf);
const jl = buf.readUInt32LE(0), nv = buf.readUInt32LE(4), ni = buf.readUInt32LE(8);
const head = JSON.parse(buf.subarray(12, 12 + jl).toString());
const [ti, khuc] = head.de;

// Giải hiệu số thành giá trị thật, cùng cách với chay-canh.js
let o = 12 + jl;
const pos = new Int16Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 4), idx = new Uint16Array(ni);
for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + (buf[o + i] | buf[o + nv + i] << 8) << 16 >> 16; pos[i * 3 + k] = s; } o += nv * 2; }
for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + buf[o + i] << 24 >> 24; nor[i * 3 + k] = s; } o += nv; }
for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + buf[o + i] & 255; col[i * 4 + k] = s; } o += nv; }
for (const [, parts] of Object.values(head)) for (const [, , , , i, ic] of parts) {
    let moi = 0;
    for (let k = 0; k < ic; k++) { const c = moi - (buf[o + i + k] | buf[o + ni + i + k] << 8); idx[i + k] = c; if (c === moi) moi++; }
}

// Gói lại đúng định dạng cũ, chỉ còn các khúc của dê
const P = [], N = [], C = [], I = [];
let tv = 0, ti2 = 0;
const parts = khuc.map(([n, goc, v, vc, i, ic]) => {
    P.push(pos.subarray(v * 3, (v + vc) * 3)); N.push(nor.subarray(v * 3, (v + vc) * 3)); C.push(col.subarray(v * 4, (v + vc) * 4)); I.push(idx.subarray(i, i + ic));
    const moiKhuc = [n, goc, tv, vc, ti2, ic]; tv += vc; ti2 += ic; return moiKhuc;
});
const noi = (list, Loai) => { const out = new Loai(list.reduce((s, a) => s + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length; } return out; };
const pa = noi(P, Int16Array), na = noi(N, Int8Array), ca = noi(C, Uint8Array), ia = noi(I, Uint16Array);
let json = JSON.stringify({ de: [ti, parts] }); json += ' '.repeat((4 - Buffer.byteLength(json) % 4) % 4);
const dau = Buffer.alloc(12); dau.writeUInt32LE(Buffer.byteLength(json), 0); dau.writeUInt32LE(tv, 4); dau.writeUInt32LE(ti2, 8);
const out = [dau, Buffer.from(json)];
for (let k = 0; k < 3; k++) {
    const lo = Buffer.alloc(tv), hi = Buffer.alloc(tv); let truoc = 0;
    for (let i = 0; i < tv; i++) { const d = (pa[i * 3 + k] - truoc) & 0xffff; truoc = pa[i * 3 + k]; lo[i] = d & 255; hi[i] = d >> 8; }
    out.push(lo, hi);
}
for (const [a, step] of [[na, 3], [ca, 4]]) for (let k = 0; k < step; k++) {
    const b = Buffer.alloc(tv); let truoc = 0;
    for (let i = 0; i < tv; i++) { b[i] = (a[i * step + k] - truoc) & 255; truoc = a[i * step + k]; }
    out.push(b);
}
const lo = Buffer.alloc(ti2), hi = Buffer.alloc(ti2);
for (const [, , , , i, ic] of parts) { let moi = 0; for (let k = i; k < i + ic; k++) { const m = (moi - ia[k]) & 0xffff; if (ia[k] === moi) moi++; lo[k] = m & 255; hi[k] = m >> 8; } }
out.push(lo, hi);
const dich = path.join(root, 'art/3d/de-noi.bin');
fs.writeFileSync(dich, zlib.gzipSync(Buffer.concat(out), { level: 9 }));
console.log('de-noi.bin:', tv, 'đỉnh,', ti2 / 3, 'mặt,', Math.round(fs.statSync(dich).size / 1024), 'KB');
console.log(parts.map(p => p[0] + ' gốc ' + p[1].join(' ')).join('; '));

// In các vùng màu trên khúc đầu để biết mắt và miệng nằm đâu
const dauDe = parts.find(p => p[0] === 'dau');
const nhom = new Map();
for (let i = dauDe[2]; i < dauDe[2] + dauDe[3]; i++) {
    const r = ca[i * 4], g = ca[i * 4 + 1], b = ca[i * 4 + 2];
    const key = [r, g, b].map(x => Math.round(x / 40) * 40).join(',');
    const x = pa[i * 3] * ti, y = pa[i * 3 + 1] * ti, z = pa[i * 3 + 2] * ti;
    const m = nhom.get(key) || { n: 0, min: [9, 9, 9], max: [-9, -9, -9] };
    m.n++; [x, y, z].forEach((v, k) => { m.min[k] = Math.min(m.min[k], v); m.max[k] = Math.max(m.max[k], v); });
    nhom.set(key, m);
}
for (const [k, m] of [...nhom].sort((a, b) => b[1].n - a[1].n).slice(0, 40)) console.log(k.padEnd(14), m.n, 'x', m.min[0].toFixed(2), m.max[0].toFixed(2), 'y', m.min[1].toFixed(2), m.max[1].toFixed(2), 'z', m.min[2].toFixed(2), m.max[2].toFixed(2));
