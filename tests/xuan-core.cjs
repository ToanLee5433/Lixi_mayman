// Luật của Du xuân rước lộc: đường đi thông, lửa công bằng, quẻ đúng tục và không dọa ai.
const assert = require('node:assert/strict'); const C = require('../xuan-core.js');
let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
// Lối đi: mọi chặng tới được, về phải theo ngả khác, vào cửa phải ra cửa trái.
for (const nga of ['tay', 'dong']) {
    let a = { ...C.NHA };
    for (const b of C.buoc.slice(0, -1)) {
        const t = C.toi(b, nga); assert(t && C.trong(t.x, t.z), `${b} phải đứng được`);
        const ve = b === 've', ds = C.loi(a, t, ve ? nga : ['sucsac', 'muoi'].includes(b) ? C.nguoc(nga) : '', b === 'cuavao' ? 'trai' : b === 'cuara' ? 'phai' : '');
        let p = a; for (const q of ds) { const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .4); for (let i = 1; i <= n; i++) { const x = p.x + (q.x - p.x) * i / n, z = p.z + (q.z - p.z) * i / n; assert(C.trong(x, z), `${nga} ${b} vướng ở ${x.toFixed(1)},${z.toFixed(1)}`); if (b === 'cuavao' && Math.abs(z + 35) < 1) assert(x > 0); if (b === 'cuara' && Math.abs(z + 35) < 1) assert(x < 0); if (z > 10 && z < 60) { if (ve) assert(nga === 'tay' ? x < 0 : x > 0, 'về ngả khác'); else if (b === 'sucsac') assert(nga === 'tay' ? x > 0 : x < 0); } } p = q; }
        a = t;
    }
}
for (let i = 0; i < 4000; i++) { const [x, z] = C.giu((rnd() - .5) * 110, rnd() * 190 - 90); assert(C.trong(x, z), `kéo về ${x},${z}`); }
for (const n of C.nha) { assert(!C.trong(n.x, n.z)); assert(C.trong(n.cx, n.cz)); for (const m of C.nha) if (m !== n) assert(Math.hypot(m.x - n.x, m.z - n.z) > 7.5, `nhà ${n.i} đè nhà ${m.i}`); }
assert(C.dai(C.duong.tay) > 120);
// Lửa: để mặc thì sẽ tắt, che đúng lúc thì bùng và còn cháy sau ba phút, che hoài thì ngộp.
const thu = (cach, giay) => { const g = C.taoLua(rnd); for (let t = 0; t < giay && g.muc > 0; t += .05) g.chay(.05, cach(g)); return g; };
assert(thu(() => false, 200).tat); assert(thu(() => true, 60).tat);
const kheo = thu(g => g.pha !== 'yen', 180); assert(kheo.muc > .5 && kheo.bung >= 10);
{ const g = C.taoLua(rnd); let n = 0; while (g.pha !== 'gio') g.chay(.05, false); while (g.pha === 'gio') g.chay(.05, false); assert(g.muc > .3, 'lỡ một cơn gió thì chưa tắt'); }
// Lửa phản ứng chậm nửa giây vẫn giữ được: người chơi bình thường không bị phạt.
{ let c = 0; const g = thu(q => { if (q.pha === 'bao' && q.con < .8) c = 1; if (q.pha === 'yen') c = 0; return !!c; }, 120); assert(g.muc > .4); }
assert.deepEqual([.5, .9, 1.05, 1.3].map(C.muoi), ['voi', 'bang', 'ngon', 'tran']);
let duoc = 0; for (let i = 0; i < 4000; i++) duoc += C.keo(rnd).duoc; assert(duoc > 1800 && duoc < 2200);
// Quẻ: đủ 36, thơ đúng 6 và 8 chữ, đúng luật bằng trắc, không trùng, không dọa.
assert.equal(C.que.length, 36); assert.deepEqual([0, 1, 2].map(h => C.que.filter(q => q[0] === h).length), [12, 12, 12]); assert.equal(new Set(C.que.map(q => q[1])).size, 36);
const tieng = c => c.replace(/[^\p{L}\s]/gu, '').trim().split(/\s+/), bang = t => !/[\u0301\u0309\u0303\u0323]/.test(t.normalize('NFD'));
for (const q of C.que) {
    const [l, b] = [tieng(q[2]), tieng(q[3])]; assert.equal(l.length, 6, q[2]); assert.equal(b.length, 8, q[3]);
    assert(bang(l[1]) && !bang(l[3]) && bang(l[5]) && bang(b[1]) && !bang(b[3]) && bang(b[5]) && bang(b[7]), `lạc thanh: ${q[2]} / ${q[3]}`);
    assert(!/xấu|hạn|chết|bệnh|tai họa|xui|mất tiền/i.test(q.slice(1).join(' ').replace('Mất cái gì', '')), q[1]);
}
for (const [, g] of C.hoi) assert.equal(g.length, 3);
assert.equal(C.conGiap(2027), 7); assert.equal(C.conGiap(1999), 3); assert.equal(C.conGiap(2003), 7);
// Chuỗi vị trí: gói rồi mở ra như cũ, chuỗi lạ thì bỏ.
for (let i = 0; i < 500; i++) { const a = { cg: i % 12, ao: i % 6, x: rnd() * 100 - 50, z: rnd() * 180 - 85, h: rnd() * 6.2, dang: i % 5, lua: rnd(), loi: i % 6, lan: i % 36, nha: i * 8 % 4096, do: i % 16 }, p = C.dong(a), b = C.mo(p); assert.equal(p.length, 17); assert(Math.abs(a.x - b.x) < .06 && Math.abs(a.z - b.z) < .06 && Math.abs(a.lua - b.lua) < .07 && a.nha === b.nha && a.do === b.do && a.cg === b.cg); }
for (const p of ['', null, 5, 'zzzzzzzzzzzzzzzzz', '<b>', '0'.repeat(18)]) assert.equal(C.mo(p), null);
// Tờ xăm: đủ 36 tờ, mỗi số một tờ, đọc lại vẫn y vậy, lời không dọa ai.
const X = require('../xuan-xam.js'); assert.equal(X.to.length, 36); assert.equal(new Set(X.to.map(t => t[0])).size, 36);
assert.deepEqual([...Array(36).keys()].map(X.so).sort((a, b) => a - b), Array.from({ length: 36 }, (_, i) => i + 1)); for (let i = 0; i < 36; i++) assert.equal(X.tuSo(X.so(i)), i);
for (let i = 0; i < 36; i++) { const d = X.doc(i, C.que[i][0]); assert.deepEqual(d, X.doc(i, C.que[i][0])); assert.equal(X.to[i].length, 9); assert.equal(d.viec.length, 7); assert.equal(d.mua.length, 4); assert(C.giap[d.quyNhan] && d.mau && d.thang); for (const c of [d.nam, d.chuyen, ...d.binh, ...d.mua.map(m => m[1]), ...d.viec.map(v => v[1])]) { assert(typeof c === 'string' && c.length > 3 && c.length < 190, c); assert(!/đại hạn|tai họa|xui xẻo|tang|phá sản|chết/i.test(c), c); } }
assert.deepEqual([1, 4, 5, 10, 11, 15, 20, 21, 24, 25, 34, 36].map(X.chuSo), ['một', 'bốn', 'năm', 'mười', 'mười một', 'mười lăm', 'hai mươi', 'hai mươi mốt', 'hai mươi tư', 'hai mươi lăm', 'ba mươi tư', 'ba mươi sáu']);
// Hoa mai rải đủ dày và luôn nằm chỗ đi tới được; câu đố có ba lựa chọn khác nhau.
for (const n of ['tay', 'dong']) { const h = C.hoa(n, .04, .95); assert(h.length > 25 && h.length < 60, `${n} ${h.length} bông`); for (const q of h) assert(C.trong(q.x, q.z)); }
for (const d of C.doVui) { assert.equal(new Set(d[1]).size, 3); assert(d[1][d[2]]); } assert(!C.trong(C.TU.x, C.TU.z));
console.log('Du xuân: lối đi, lửa, quẻ, chuỗi vị trí đều đúng.');
// Các gói hình tách ra (người, từng cái đầu, làng) phải khớp từng đỉnh với gói gốc.
{ const { giai, goiCua } = require('../tools/art3d/tach-duxuan.cjs'), tep = t => require('node:path').join(__dirname, '..', 'art', '3d', t), goc = giai(tep('duxuan.bin'));
    const tach = {}; for (const g of new Set(Object.keys(goc).map(goiCua))) for (const [t, m] of Object.entries(giai(tep(g)))) { assert(goiCua(t) === g && !tach[t]); tach[t] = m; }
    assert.deepEqual(Object.keys(tach).sort(), Object.keys(goc).sort(), 'chạy lại node tools/art3d/tach-duxuan.cjs');
    for (const t of Object.keys(goc)) assert.deepStrictEqual(tach[t], goc[t], `${t} lệch gói gốc: chạy lại node tools/art3d/tach-duxuan.cjs`); }
console.log('Du xuân: các gói hình khớp gói gốc.');
