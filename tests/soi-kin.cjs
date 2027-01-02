// Soi lộ vai: lén đổi vai (và lựa chọn đêm) của hai người còn kín thì dữ liệu gửi cho người thứ ba phải y nguyên.
// Chạy mọi bộ chọn sẵn bằng người máy. node tests/soi-kin.cjs [số ván mỗi bộ]
const assert = require('node:assert/strict');
const C = require('../soi-core.js'), M = require('../soi-may.js');
const goc = C.xem, soVan = Number(process.argv[2]) || 6;
let soat = 0, hat = 7; const pha = {}, vaiNguoi = new Set(), vaiDoi = new Set();
const rnd = () => (hat = (hat * 48271) % 2147483647) / 2147483647;
C.xem = (S, u, now) => {
    const o = goc(S, u, now), v = S.van, i = C.gheCua(S, u), p = v?.p[i];
    if (!p || v.pha === 'het' || (!p.song && p.thien) || rnd() > .2) return o;
    const soi = C.laSoi(p.vai), kin = Object.keys(v.p).map(Number).filter(k => k !== i && v.p[k].song && !v.p[k].lat && !(soi && C.laSoi(v.p[k].vai)));
    if (kin.length < 2) return o;
    const a = kin.splice(Math.floor(rnd() * kin.length), 1)[0], b = kin[Math.floor(rnd() * kin.length)], T = structuredClone(S), q = T.van.p;
    [q[a].vai, q[b].vai] = [q[b].vai, q[a].vai]; [q[a].chon, q[b].chon] = [q[b].chon, q[a].chon]; [q[a].chon2, q[b].chon2] = [q[b].chon2, q[a].chon2];
    assert.equal(JSON.stringify(goc(T, u, now)), JSON.stringify(o), `${p.vai} (ghế ${i}) ở chặng ${v.pha} nhận dữ liệu đổi theo vai kín của ${v.p[a].vai} và ${v.p[b].vai}`);
    soat++; pha[v.pha] = (pha[v.pha] || 0) + 1; vaiNguoi.add(p.vai); vaiDoi.add(v.p[a].vai).add(v.p[b].vai);
    return o;
};
let bo = 0;
for (const che of ['moi', 'quen', 'loan']) for (let n = C.IT_NHAT; n <= C.TOI_DA; n++) for (let lan = 0; lan < 3; lan++) {
    const bai = C.boVai(n, che, null, lan); bo++;
    for (let k = 0; k < soVan; k++) assert.ok(M.van(bai, n * 1000 + lan * 100 + k, { latBai: k % 2 === 0 }));
}
// Vai không có trong bộ chọn sẵn (Hồ Ly Tinh) vẫn phải được soát.
for (const n of [9, 13]) { const bai = C.baiTuy(n, { soi: 2, ho: 1, boi: 1, neu: 1, lang: 1, canh: 1 }); bo++; for (let k = 0; k < soVan; k++) assert.ok(M.van(bai, 900 + n * 10 + k, { latBai: k % 2 === 0 })); }
const tatCa = Object.keys(C.VAI).length;
assert.ok(vaiNguoi.size >= tatCa, `mới soát ${vaiNguoi.size}/${tatCa} vai: ` + Object.keys(C.VAI).filter(x => !vaiNguoi.has(x)));
console.log(`soi-kin: OK, ${bo} bộ, ${soat} lần soát, ${vaiNguoi.size}/${tatCa} vai nhìn, ${vaiDoi.size} vai bị đổi`, JSON.stringify(pha));
