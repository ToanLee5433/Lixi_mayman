// Luật "Nổ Như Pháo": chơi trọn hàng nghìn ván máy, các nước sai bị từ chối, bàn chơi một mình chạy tới hết.
const assert = require('assert');
const P = require('../phao-core.js');
global.PhaoCore = P;
const B = require('../phao-ban.js');

let seed = 7; const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const AI = ['co', 'chu', 'bac', 'ba'];

function choi(n, kieu, che) {
    let S = P.tao(n, { kieu, che }), hands = [], buoc = 0, soi = null;
    while (S.pha !== 'het') {
        assert(++buoc < 4000, `kẹt ${kieu} ${che} ${n} ở ${S.pha}`);
        let m;
        if (S.pha === 'cho' || S.pha === 'chia') { hands = P.chia(kieu, n, S.song, random); m = { k: 'chia', mon: Math.floor(random() * (kieu === 'xuc' ? 6 : 3)), dau: 0 }; }
        else {
            const g = S.pha === 'choi' ? S.luot : S.pha === 'dot' ? S.thua : kieu === 'bai' ? S.cuoi.g : P.nguoiSong(S).find(x => !S.mo[x]);
            m = P.may(S, g, hands[g], AI[g % 4], { random, nhin: soi });
            assert(m, `máy bí ${kieu} ${che} ${S.pha}`);
            soi = m.k === 'soi' ? hands[S.cuoi.g][m.p] : null;
        }
        const r = P.di(S, m);
        assert(r.ok, `nước sai ${r.loi} ${JSON.stringify(m)} ${S.pha}`);
        S = r.s;
        assert(S.day <= P.ONG && S.dot.every(d => d >= 0 && d <= P.ONG));
        if (r.su.some(e => e.k === 'dot')) S = kieu === 'bai' ? P.soKet(S, hands) : P.soKetXuc(S, hands);
    }
    assert.strictEqual(new Set(S.hang).size, n, 'bảng xếp hạng đủ người');
    if (che === 'giaothua') assert.strictEqual(S.vong, P.VAN_GIAO_THUA);
    else assert.strictEqual(P.nguoiSong(S).length, 1);
    return S;
}

for (const kieu of ['bai', 'xuc']) for (const che of ['loai', 'giaothua']) for (let n = 2; n <= 6; n++) for (let i = 0; i < 60; i++) choi(n, kieu, che);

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
    for (const kieu of ['bai', 'xuc']) for (const che of ['loai', 'giaothua']) for (let i = 0; i < 6; i++) {
        const t = B.solo({ kieu, che, soNguoi: 2 + i % 5 });
        let dem = 0;
        const minh = () => {
            const S = t.S;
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

