// Dê chạy Tết: đường nào cũng phải qua được, luật va chạm đúng, họ hàng khó dần.
const assert = require('node:assert/strict'); const C = require('../chay-core.js');
const run = (seed, opt = {}, sai = 0, met = 3000) => { const g = C.tao({ seed, ...opt }), m = C.may(g, C.rng(seed + 9), sai); const e = {}; for (let i = 0; i < 60 * 260 && !g.xong && g.d < met; i++) { m(); g.chay(1 / 60 + 1e-9); for (const x of g.lay()) e[x.k] = (e[x.k] || 0) + 1; } return { g, e }; };
let xu = 0, hong = [];
for (let s = 1; s <= 150; s++) { const { g, e } = run(s); if (g.xong || e.vap || e.quet || e.depnem) hong.push([s, Math.round(g.d), g.boi?.k, e.vap, e.quet, e.depnem]); xu += g.xu; }
assert.deepEqual(hong, [], 'đường không qua được'); assert.ok(xu / 150 > 300);
const same = [run(5).g.diem, run(5).g.diem]; assert.equal(same[0], same[1]);
{ const g = C.tao({ seed: 3 }); for (let i = 0; i < 60 * 90 && !g.xong; i++) g.chay(1 / 60 + 1e-9); assert.ok(g.xong && g.d < 700, 'đứng yên thì phải bị tóm'); g.cuu(); assert.equal(g.xong, false); }
// Dép chỉ bay sau khi vấp (ở đây ép mẹ ném mỗi 400 m), lần nào cũng có nhịp nhảy né được mà không vướng gì, né xong thì mẹ tha.
const SO = +process.env.DUONG || 24; // đủ 150 con đường: DUONG=150 (lâu hơn 5 phút)
{ const nhip = [.12, .3, .5, .7]; let nem = 0;
  for (let s = 1; s <= SO; s++) { const chon = [];
    for (;;) { const g = C.tao({ seed: s }), m = C.may(g, C.rng(s + 9)); let moc = 300, k = -1, hong = '';
        for (let i = 0; i < 60 * 200 && !hong && g.d < 3000; i++) { if (g.d > moc && g.bay <= 0 && !g.dep) { moc += 400; g.ganDuoi = 7; g.depCho = 1.2; } if (g.dep && g.dep.t < nhip[chon[k] || 0] && g.y === 0) g.nhay(); m();
            // Người thật đang trên không vẫn vuốt xuống khi tới băng rôn, vuốt lên trước khi chạm đất để nhảy tiếp; máy chạy thì không, nên làm thay.
            if (g.y > 0 && g.vy < 0 && g.road.hang.some(h => h.z > g.d && h.z - g.d < g.v * .3 && h.o.some(o => o.l === g.l && o.c === 'truot'))) g.cui();
            if (g.y > 0 && g.y < 1.1 && g.vy < -3 && g.road.hang.some(h => h.z > g.d && h.z - g.d < g.v * .5 && h.o.some(o => o.l === g.l && o.c === 'nhay'))) g.nhay(); g.chay(1 / 60 + 1e-9);
            for (const x of g.lay()) { if (x.k === 'depnem') k++; if (x.k === 'depne') assert.equal(g.ganDuoi, 0); if (['deptrung', 'vap', 'quet', 'chet'].includes(x.k)) hong ||= `${x.k} ở mét ${Math.round(g.d)}`; } }
        if (!hong) { nem += k + 1; break; }
        assert.ok(k >= 0 && (chon[k] = (chon[k] || 0) + 1) < nhip.length, `hạt ${s}: không nhịp nào né được dép, ${hong}`); } }
  assert.ok(nem > SO * 4, `mới ném ${nem} lần`); }
// Việc mẹ giao: máy chạy làm xong được vài việc, cùng hạt giống thì cùng thứ tự, xong việc là có mưa lì xì; đua thì không có.
{ let xong = 0, doi = 0; for (let s = 1; s <= SO; s++) { const { g, e } = run(s, {}, 0, 2500); xong += g.xongViec; doi += e.doiviec || 0; assert.equal(g.xongViec, e.xongviec || 0); }
  assert.ok(xong >= SO * 3, `mới xong ${xong} việc`); console.log('việc mỗi lượt 2,5 km:', (xong / SO).toFixed(1), 'đổi việc:', (doi / SO).toFixed(1));
  assert.deepEqual(C.thuTuViec(7).map(v => v.k), C.thuTuViec(7).map(v => v.k)); for (let s = 1; s <= 200; s++) assert.notEqual(C.thuTuViec(s)[0].k, 'suyt'); assert.equal(C.tao({ seed: 1, dua: 1000 }).viec, null);
  const g = C.tao({ seed: 1 }), m = C.may(g, C.rng(10), 0); let thay = 0; for (let i = 0; i < 60 * 120 && !thay; i++) { m(); g.chay(1 / 60 + 1e-9); if (g.lay().some(x => x.k === 'xongviec')) thay = 1; } assert.ok(thay && g.mua > 0 && g.doi > 0); }
// Việc làm dở được giữ sang lượt sau: đúng việc, đúng số; chạy không vấp thì tính lại từ đầu.
{ for (let bo = 1; bo <= 20; bo++) { const ds = C.thuTuViec(bo); for (let thu = 0; thu < 7; thu++) { const g = C.tao({ seed: 99, giu: { bo, thu, co: 2 } }); assert.equal(g.viec.k, ds[thu % ds.length].k); assert.equal(g.viec.co, g.viec.k === 'sach' ? 0 : Math.min(2, g.viec.can - 1)); assert.equal(g.viec.so, thu); } }
  assert.ok(C.tao({ seed: 1, giu: { bo: 3, thu: 0, co: 1e9 } }).viec.co < C.tao({ seed: 1, giu: { bo: 3, thu: 0 } }).viec.can); }
const v = {}; for (const r of C.doiThu) { let t = 0; for (let s = 1; s <= 40; s++) { const { g } = run(s, { dua: 1000, nhanh: r.nhanh }, r.sai, 1e9); assert.equal(g.ly, 'dich'); t += g.t; } v[r.id] = t / 40; }
console.log('về đích (giây):', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, +x.toFixed(1)])));
assert.ok(v.co > v.chu && v.chu > v.bac && v.bac > v.ba);
console.log('Chay core: ok');
