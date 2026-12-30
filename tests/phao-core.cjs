// Luật "Nổ Như Pháo": chơi trọn hàng nghìn ván máy, các nước sai bị từ chối, bàn chơi một mình chạy tới hết.
const assert = require('assert');
const P = require('../phao-core.js');
global.PhaoCore = P;
const B = require('../phao-ban.js');

let seed = 7; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const AI = ['co', 'chu', 'bac', 'ba'];

function choi(n, kieu, che) {
    let S = P.tao(n, { kieu, che }), hands = [], buoc = 0, soi = null, truocLe = null;
    while (S.pha !== 'het') {
        assert(++buoc < 4000, `kẹt ${kieu} ${che} ${n} ở ${S.pha}`);
        let m;
        if (S.pha === 'cho' || S.pha === 'chia') { hands = P.chia(kieu, n, S.song, random); m = { k: 'chia', mon: Math.floor(random() * (kieu === 'xuc' ? 6 : 3)), dau: 0, le: random() }; }
        else {
            const g = S.pha === 'choi' ? S.luot : S.pha === 'dot' ? S.thua : kieu === 'bai' ? S.cuoi.g : P.nguoiSong(S).find(x => !S.mo[x]);
            const do_ = S.pha === 'dot' ? P.nguoiSong(S).map(h => P.mayDo(S, h)).find(Boolean) : null;
            m = do_ || P.may(S, g, hands[g], AI[g % 4], { random, nhin: soi });
            assert(m, `máy bí ${kieu} ${che} ${S.pha}`);
            soi = m.k === 'soi' ? hands[S.cuoi.g][m.p] : null;
        }
        const ke = P.keTiep(S), r = P.di(S, m);
        assert(r.ok, `nước sai ${r.loi} ${JSON.stringify(m)} ${S.pha}`);
        // Nhãn "Kế" trên mâm phải đúng người thật sự đi sau.
        if ((m.k === 'up' || m.k === 'keu') && m.g === S.luot && r.s.pha === 'choi') assert.strictEqual(r.s.luot, ke === -1 ? r.s.luot : ke, `người đi sau khác nhãn Kế ${kieu} ${che}`);
        if (m.k === 'up' || m.k === 'keu') { if (che === 'phe' && r.s.pha === 'choi') assert.notStrictEqual(P.phe(r.s.luot), P.phe(m.g), 'phe: lượt phải sang bên kia'); }
        if (m.k === 'chia' && che === 'loc') { assert(r.s.le && r.s.le !== truocLe, 'biến cố không lặp'); truocLe = r.s.le; dem.le.add(r.s.le); }
        if (m.k === 'do') dem.do++;
        if (r.su.some(e => e.tra)) dem.tra++;
        S = r.s;
        assert(S.day <= S.ong && S.dot.every(d => d >= 0 && d <= S.ong));
        if (r.su.some(e => e.k === 'dot')) S = kieu === 'bai' ? P.soKet(S, hands) : P.soKetXuc(S, hands);
    }
    assert.strictEqual(new Set(S.hang).size, n, 'bảng xếp hạng đủ người');
    if (che !== 'giaothua') { // ai bị loại đều ghi vòng, hạng dưới bị loại trước
        const loai = S.hang.filter(g => !S.song[g]).map(g => S.noVong[g]);
        assert(loai.every(v => v >= 1) && loai.every((v, i) => !i || v < loai[i - 1]), 'thứ hạng theo vòng bị nổ ' + loai);
        assert(P.nguoiSong(S).every(g => S.noVong[g] === 0));
    } else assert.strictEqual(S.lotXet?.length, n);
    if (che === 'giaothua') assert.strictEqual(S.vong, P.VAN_GIAO_THUA);
    else if (che === 'phe') { const con = P.nguoiSong(S); assert(con.length >= 1 && con.every(g => P.phe(g) === S.pheThang), 'chỉ còn một phe'); assert(con.includes(S.hang[0]), 'phe thắng đứng đầu'); }
    else assert.strictEqual(P.nguoiSong(S).length, 1);
    (dem.vong[che] ||= []).push(S.vong);
    return S;
}
const dem = { le: new Set(), do: 0, tra: 0, vong: {} };

for (const kieu of ['bai', 'xuc']) for (const che of P.CHE) for (const n of che === 'phe' ? [4, 6] : [2, 3, 4, 5, 6]) for (let i = 0; i < 60; i++) choi(n, kieu, che);
assert.strictEqual(dem.le.size, P.BIEN_CO.length, 'mọi biến cố đều từng xảy ra');
assert.deepStrictEqual(P.tenRieng([{ n: 'An', ghe: 0 }, { n: 'Bình', ghe: 1 }, { n: 'an ', ghe: 2 }]), ['An · ghế 1', 'Bình', 'an  · ghế 3'], 'trùng tên thì ghi ghế');
assert.deepStrictEqual(P.tenRieng([{ n: 'Bà Nội', ghe: 0 }, { n: 'Bà Nội', ghe: 9 }]), ['Bà Nội · ghế 1', 'Bà Nội · máy']);
assert(dem.do > 20 && dem.tra > 0, `đỡ pháo ${dem.do}, trả bùa ${dem.tra}`);
if (process.env.DEM) for (const [che, v] of Object.entries(dem.vong)) console.log(che, 'trung bình', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1), 'vòng');

// Luật riêng của từng kiểu.
const vong = (che, le, kieu = 'bai') => { const T = P.tao(4, { kieu, che }); return P.di(T, { k: 'chia', mon: 0, dau: 0, le: (P.BIEN_CO.findIndex(b => b.id === le) + .5) / P.BIEN_CO.length }).s; };
{ // Nội đấu Ngoại: đỡ pháo một lần, chỉ người cùng phe.
    let T = vong('phe'); T = P.di(T, { k: 'up', g: 0, c: [0] }).s; assert.strictEqual(T.luot, 1);
    T = P.di(T, { k: 'up', g: 1, c: [0] }).s; assert.strictEqual(T.luot, 2, 'sang phe Nội, tới người kế của phe');
    T = P.di(T, { k: 'bat', g: 2 }).s; T = P.di(T, { k: 'lat', g: 1, v: [1] }).s; assert.strictEqual(T.thua, 1);
    assert(!P.di(T, { k: 'do', g: 0 }).ok, 'phe kia không đỡ'); assert(!P.di(T, { k: 'do', g: 1 }).ok, 'không tự đỡ');
    const D = P.di(T, { k: 'do', g: 3 }); assert(D.ok); assert.strictEqual(D.s.thua, 3); assert(!D.s.do[3]);
    assert(!P.di(D.s, { k: 'do', g: 1 }).ok, 'mỗi dây chỉ đỡ một lần'); assert(!P.di(D.s, { k: 'dot', g: 1, x: .5 }).ok); assert(P.di(D.s, { k: 'dot', g: 3, x: .99 }).ok);
    assert(!P.di(vong('loai'), { k: 'do', g: 2 }).ok);
}
assert.strictEqual(vong('loc', 'gio').day, 3);
{ let T = vong('loc', 'am'); T = P.di(T, { k: 'up', g: 0, c: [0, 1, 2] }).s; assert.strictEqual(T.day, 4); assert.strictEqual(P.daiDay(T), 2, 'mưa phùn còn một nửa'); }
{ let T = vong('loc', 'nguoc'); T = P.di(T, { k: 'up', g: 0, c: [0] }).s; assert.strictEqual(T.luot, 3, 'đi giật lùi'); }
for (const [le, xao] of [['vang', true], ['gio', false]]) { let T = vong('loc', le); T = P.di(T, { k: 'up', g: 0, c: [0] }).s; T = P.di(T, { k: 'bat', g: 1 }).s; T = P.di(T, { k: 'lat', g: 0, v: [P.DE] }).s; assert.strictEqual(T.thua, xao ? 0 : 1, 'Dê Lộc đi chơi thì hết thế được'); }
{ let T = vong('loc', 'oan'); T = P.di(T, { k: 'up', g: 0, c: [0] }).s; T = P.di(T, { k: 'bat', g: 1 }).s; T = P.di(T, { k: 'lat', g: 0, v: [0] }).s; assert.strictEqual(P.daiDay(T), 4, 'vu oan thì gấp đôi'); }
{ let T = vong('loc', 'thantai'); T = P.di(T, { k: 'up', g: 0, c: [0], dau: true }).s; T = P.di(T, { k: 'bat', g: 1 }).s; T = P.di(T, { k: 'lat', g: 0, v: [1] }).s; const r = P.di(T, { k: 'dot', g: 0, x: .999 }); assert.strictEqual(r.su[0].tra, 'dau'); assert(r.s.bua[0].dau); }
{ let T = vong('loc', 'thantai'); T = P.di(T, { k: 'up', g: 0, c: [0] }).s; T = P.di(T, { k: 'bat', g: 1 }).s; T = P.di(T, { k: 'lat', g: 0, v: [1] }).s; T.bua[0].soi = false; const r = P.di(T, { k: 'dot', g: 0, x: .999 }); assert.strictEqual(r.su[0].tra, null, 'kính lúp mỗi ván một lần: máy chủ không cho soi lại nên Thần Tài không trả lá này'); assert(!r.s.bua[0].soi); }
{ let T = vong('tep'); assert.strictEqual(T.ong, 6); T = P.di(T, { k: 'up', g: 0, c: [0, 1, 2], dau: true }).s; assert.strictEqual(T.day, 6); assert.strictEqual(P.nguyCo(0, P.daiDay(T), T.ong), 1); }
assert(!P.di(P.tao(3, { che: 'loc' }), { k: 'chia', mon: 0, dau: 0 }).ok, 'lộc trời phải có biến cố');

// Thẻ tên: dù máy quay dồn cả bàn vào một góc cũng không cái nào đè cái nào hay chui lên trên thanh.
for (let lan = 0; lan < 3000; lan++) {
    const W = lan % 2 ? 320 : 360, khung = { rong: W, tren: 56, duoi: 300 }, gon = () => Math.random() * 40;
    const tam = [Math.random() * W, 60 + Math.random() * 120], don = lan % 3 === 0; // cứ ba lần một lần cả năm đầu dồn một chỗ
    const ds = Array.from({ length: 5 }, (_, i) => ({ id: i, x: don ? tam[0] + gon() : Math.random() * (W + 200) - 100, y: don ? tam[1] + gon() : Math.random() * 260, rong: 50 + Math.random() * 30, cao: 36 + Math.random() * 8, uuTien: i === 2 ? 1 : 0, truoc: lan % 5 ? [gon() - 20, gon() - 20] : null }));
    const ra = P.xepThe(ds, khung);
    assert.strictEqual(ra.length, 5);
    ra.forEach((a, i) => {
        assert(a.x - a.rong / 2 >= 0 && a.x + a.rong / 2 <= W && a.y - a.cao >= khung.tren - .01 && a.y <= khung.duoi, 'thẻ ra ngoài khung');
        for (const b of ra.slice(i + 1)) assert(Math.abs(a.x - b.x) >= (a.rong + b.rong) / 2 || a.y - a.cao >= b.y || b.y - b.cao >= a.y, `lần ${lan}: hai thẻ đè nhau`);
    });
}
{ const [a] = P.xepThe([{ x: 100, y: 150, rong: 60, cao: 40 }], { rong: 320, tren: 56, duoi: 300 }); assert.deepStrictEqual([a.x, a.y], [100, 150], 'không vướng ai thì đứng đúng đầu người'); }

// Nước sai bị từ chối, trạng thái giữ nguyên.
let S = P.tao(3, { kieu: 'bai' });
assert(!P.di(S, { k: 'up', g: 0, c: [0] }).ok, 'chưa chia mà úp được');
S = P.di(S, { k: 'chia', mon: 0, dau: 1 }).s;
assert.strictEqual(S.luot, 1);
assert(!P.di(S, { k: 'up', g: 0, c: [0] }).ok, 'chưa tới lượt');
assert(!P.di(S, { k: 'up', g: 1, c: [0, 0] }).ok, 'lá trùng');
assert(!P.di(S, { k: 'up', g: 1, c: [0, 1, 2, 3] }).ok, 'quá ba lá');
assert(!P.di(S, { k: 'bat', g: 1 }).ok, 'chưa ai úp mà bắt');
S = P.di(S, { k: 'up', g: 1, c: [0, 1], dau: true }).s;
assert.strictEqual(S.day, P.MOI + 2 + P.DAU);
assert(!S.bua[1].dau, 'bùa dùng rồi');
assert(!P.di(S, { k: 'lat', g: 1, v: [0, 0] }).ok, 'chưa bắt mà lật');
S = P.di(S, { k: 'bat', g: S.luot }).s;
assert(!P.di(S, { k: 'lat', g: 1, v: [0] }).ok, 'lật thiếu lá');
S = P.di(S, { k: 'lat', g: 1, v: [0, P.DE] }).s;
assert.strictEqual(S.thua, S.bat, 'nói thật thì người bắt thua');
assert(!P.di(S, { k: 'dot', g: S.thua, x: 1 }).ok);
assert(P.di(S, { k: 'dot', g: S.thua, x: .999 }).ok);
// Xúc xắc: phải hô cao hơn.
let X = P.di(P.tao(2, { kieu: 'xuc' }), { k: 'chia', mon: 0, dau: 0 }).s;
assert(!P.di(X, { k: 'keu', g: 0, so: 2, con: 0 }).ok, 'không hô con lộc');
X = P.di(X, { k: 'keu', g: 0, so: 3, con: 2 }).s;
assert(!P.di(X, { k: 'keu', g: 1, so: 3, con: 1 }).ok);
assert(!P.di(X, { k: 'keu', g: 1, so: 2, con: 5 }).ok);
assert(P.di(X, { k: 'keu', g: 1, so: 3, con: 3 }).ok);
// Giờ máy chủ ra cùng một số ở mọi máy.
assert.strictEqual(P.tiLe('ABCDEF:3:1798570000000'), P.tiLe('ABCDEF:3:1798570000000'));
assert.strictEqual(B.tidy('gọi 0987 654 321 nha'), 'gọi ••• nha');

// Bàn chơi một mình với họ hàng phải chạy tới hết ván.
(async () => {
    const real = global.setTimeout;
    global.setTimeout = fn => real(fn, 0);
    for (const kieu of ['bai', 'xuc']) for (const che of P.CHE) for (let i = 0; i < 6; i++) {
        const t = B.solo({ kieu, che, soNguoi: 2 + i % 5 });
        if (che === 'phe') assert([4, 6].includes(t.S.n), 'phe đủ chẵn');
        let dem = 0;
        const minh = () => {
            const S = t.S;
            if (P.coTheDo(S, 0) && P.mayDo(S, 0)) { real(() => t.send({ k: 'do' }), 0); return; }
            const toi = S.pha === 'choi' ? S.luot === 0 : S.pha === 'dot' && S.thua === 0;
            if (!toi || ++dem > 2000) return;
            const m = P.may(S, 0, t.tay, 'bac', { nhin: t.nhin?.v ?? null });
            real(() => t.send(m), 0);
        };
        t.onChange = minh;
        t.start();
        let hen;
        await Promise.race([t.ketThuc, new Promise((_, no) => { hen = real(() => no(new Error(`bàn một mình kẹt ${kieu} ${che} ${t.S.pha}`)), 4000); })]);
        clearTimeout(hen);
        assert.strictEqual(t.S.pha, 'het');
        await t.leave();
    }
    global.setTimeout = real;
    console.log('Nổ Như Pháo: luật và bàn chơi một mình OK.');
})().catch(error => { console.error(error); process.exit(1); });

// Tên người chơi là chữ do máy khác ghi vào phòng: chỗ nào ghép vào HTML cũng phải qua esc().
const nguon = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'phao.js'), 'utf8');
require('node:assert').deepStrictEqual(nguon.match(/\$\{ten\(/g), null, 'phao.js ghép tên người chơi vào chuỗi mà không qua esc()');

