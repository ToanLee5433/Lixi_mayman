// Dê chạy Tết: đường nào cũng phải qua được, luật va chạm đúng, họ hàng khó dần.
const assert = require('node:assert/strict'); const C = require('../chay-core.js');
const run = (seed, opt = {}, sai = 0, met = 3000) => { const g = C.tao({ seed, ...opt }), m = C.may(g, C.rng(seed + 9), sai); const e = {}; for (let i = 0; i < 60 * 260 && !g.xong && g.d < met; i++) { m(); g.chay(1 / 60 + 1e-9); for (const x of g.lay()) e[x.k] = (e[x.k] || 0) + 1; } return { g, e }; };
let xu = 0, hong = [];
for (let s = 1; s <= 150; s++) { const { g, e } = run(s); if (g.xong || e.vap || e.quet) hong.push([s, Math.round(g.d), g.boi?.k, e.vap, e.quet]); xu += g.xu; }
assert.deepEqual(hong, [], 'đường không qua được'); assert.ok(xu / 150 > 300);
const same = [run(5).g.diem, run(5).g.diem]; assert.equal(same[0], same[1]);
{ const g = C.tao({ seed: 3 }); for (let i = 0; i < 60 * 90 && !g.xong; i++) g.chay(1 / 60 + 1e-9); assert.ok(g.xong && g.d < 700, 'đứng yên thì phải bị tóm'); g.cuu(); assert.equal(g.xong, false); }
const v = {}; for (const r of C.doiThu) { let t = 0; for (let s = 1; s <= 40; s++) { const { g } = run(s, { dua: 1000, nhanh: r.nhanh }, r.sai, 1e9); assert.equal(g.ly, 'dich'); t += g.t; } v[r.id] = t / 40; }
console.log('về đích (giây):', Object.fromEntries(Object.entries(v).map(([k, x]) => [k, +x.toFixed(1)])));
assert.ok(v.co > v.chu && v.chu > v.bac && v.bac > v.ba);
console.log('Chay core: ok');
