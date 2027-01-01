// Luật Sói Về Ăn Tết: ván nào cũng kết thúc, không ai thấy vai người khác, từng vai làm đúng việc.
const assert = require('node:assert/strict');
const C = require('../soi-core.js');

const seeded = seed => () => { seed = seed + 0x6D2B79F5 | 0; let x = Math.imul(seed ^ seed >>> 15, 1 | seed); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
function lang(n, cfg = {}) {
    const S = C.taoPhong('ABCDEF', 0);
    for (let i = 0; i < n; i++) assert.ok(C.vao(S, 'u' + i, 'Người ' + i, i).ok);
    assert.ok(C.lam(S, 'u0', { t: 'cfg', ...cfg }, 0).ok);
    return S;
}
const vaiCua = (S, vai) => Object.keys(S.van.p).map(Number).filter(i => S.van.p[i].vai === vai);
const songCua = S => Object.keys(S.van.p).map(Number).filter(i => S.van.p[i].song);

// Không ai thấy vai người khác: chỉ được thấy vai mình, vai đã lật, bầy sói biết nhau, Táo mở thiên nhãn, và cuối ván.
function kinDao(S, now) {
    for (let u = 0; u < C.TOI_DA; u++) {
        if (!S.ghe[u]) continue;
        const o = C.xem(S, S.ghe[u].u, now), v = S.van;
        if (!v || v.pha === 'het') continue;
        const p = v.p[u], soi = p && C.laSoi(p.vai), thien = p && !p.song && p.thien;
        o.ghe.forEach((g, k) => {
            if (!g?.vai || k === u) return;
            assert.ok(v.p[k].lat || thien || (soi && C.laSoi(v.p[k].vai)), `ghế ${u} thấy vai ghế ${k} ở chặng ${v.pha}`);
        });
        if (!thien) o.ghe.forEach((g, k) => assert.ok(!g?.ra?.cach, `ghế ${u} biết ghế ${k} rời làng vì gì ở chặng ${v.pha}`));
        const s = JSON.stringify(o);
        for (const khoa of ['"hat"', '"thuoc":{"cuu"', '"neuTruoc"', '"soiChon"', '"log"']) {
            if (khoa === '"thuoc":{"cuu"' && p?.vai === 'lang') continue;
            if (khoa === '"soiChon"' && thien) continue;
            assert.ok(!s.includes(khoa), `ghế ${u} nhận dữ liệu kín ${khoa} ở ${v.pha}`);
        }
        if (o.me) assert.ok(soi || (!o.me.bay && !o.me.bayChon));
        for (const t of o.chat) if (t.k === 'soi') assert.ok(soi || thien, 'người thường đọc được chat của sói');
        for (const t of o.chat) if (t.k === 'tao') assert.ok(p && !p.song, 'người sống đọc được chuyện của Táo');
        if (v.pha !== 'cho') assert.ok(!('doi' in o) || v.pha === 'het');
    }
}

// Người chơi bấm lung tung, có cả lệnh sai, thì ván vẫn phải tới hồi kết.
function vanNgauNhien(n, seed, che) {
    const rnd = seeded(seed), S = lang(n, { che, latBai: rnd() < .7, yen: rnd() < .5, xuNhanh: rnd() < .3 });
    let now = 1000;
    assert.ok(C.lam(S, 'u0', { t: 'bat' }, now, rnd).ok);
    const lenh = ['chon', 'chon', 'chon', 'nghi', 'bo', 'bo', 'phan', 'san', 'chat', 'so', 'thien', 'doan', 'banh', 'go', 'mic'];
    for (let buoc = 0; S.van.pha !== 'het'; buoc++) {
        assert.ok(buoc < 3000, `ván ${n} người hạt ${seed} không kết thúc`);
        for (let k = 0; k < n * 2; k++) {
            const u = 'u' + Math.floor(rnd() * n), x = Math.floor(rnd() * (n + 2)) - 1;
            C.lam(S, u, { t: lenh[Math.floor(rnd() * lenh.length)], x, y: Math.floor(rnd() * n), duoi: rnd() < .7, cuu: rnd() < .2, cau: rnd() < .5 ? 1 : undefined, s: 'alo', n: 3 }, now, rnd);
            if (S.van.pha === 'het') break;
        }
        if (rnd() < .3) kinDao(S, now);
        if (S.van.pha !== 'het') { now = Math.max(now, S.van.het); assert.ok(C.den(S, now, rnd)); }
    }
    return S.van.thang.phe;
}
const thang = {};
for (let n = C.IT_NHAT; n <= C.TOI_DA; n++)
    for (let seed = 1; seed <= 150; seed++) {
        const phe = vanNgauNhien(n, seed * 31 + n, ['quen', 'moi', 'loan'][seed % 3]);
        thang[phe] = (thang[phe] || 0) + 1;
    }
assert.ok(thang.lang && thang.soi, JSON.stringify(thang));

// Bộ vai luôn đủ người, ít nhất một sói và sói chưa thắng ngay từ đầu.
for (let n = C.IT_NHAT; n <= C.TOI_DA; n++) for (const che of ['quen', 'moi', 'loan']) {
    const bai = C.boVai(n, che), soi = bai.filter(C.laSoi).length;
    assert.equal(bai.length, n); assert.ok(soi >= 1 && soi < n - soi, `${n} ${che} ${bai}`);
}

// ---------- Từng vai ----------
function vanDinhSan(bai, cfg = {}) {
    const S = lang(bai.length, { yen: false, ...cfg });
    C.lam(S, 'u0', { t: 'bat' }, 0, seeded(1));
    bai.forEach((vai, i) => { const p = S.van.p[i]; p.vai = vai; p.mang = vai === 'tho' ? 1 : 0; });
    S.van.bai = bai.slice();
    qua(S); assert.equal(S.van.pha, 'dem');
    return S;
}
function qua(S) { assert.ok(C.den(S, S.van.het, seeded(2))); }
const lam = (S, i, m) => C.lam(S, 'u' + i, m, S.van.tu, seeded(3));

{ // Đêm không được kết thúc sớm dù ai cũng đã chọn.
    const S = vanDinhSan(['soi', 'boi', 'neu', 'dan', 'dan']), han = S.van.het;
    for (let i = 0; i < 5; i++) assert.ok(lam(S, i, { t: 'chon', x: (i + 3) % 5 }).ok, 'ghế ' + i);
    assert.equal(S.van.het, han); assert.equal(C.den(S, han - 1), false);
}
{ // Sói cắn, Chú Dựng Nêu giữ được, không giữ một nhà hai đêm liền.
    const S = vanDinhSan(['soi', 'boi', 'neu', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 3 }); lam(S, 2, { t: 'chon', x: 3 }); lam(S, 1, { t: 'chon', x: 0 }); qua(S);
    assert.equal(S.van.pha, 'sang'); assert.ok(S.van.p[3].song); assert.equal(S.van.tin.at(-1).k, 'yen');
    assert.equal(S.van.p[1].ghi.at(-1).soi, true);
    qua(S); assert.equal(S.van.pha, 'ban'); qua(S); qua(S); qua(S); assert.equal(S.van.pha, 'dem');
    assert.equal(lam(S, 2, { t: 'chon', x: 3 }).ok, false);
}
{ // Sói Đội Nón soi ra bà con; Cụ Thượng Thọ chịu được một lần cắn.
    const S = vanDinhSan(['non', 'boi', 'tho', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 2 }); lam(S, 1, { t: 'chon', x: 0 }); qua(S);
    assert.ok(S.van.p[2].song); assert.equal(S.van.p[1].ghi.at(-1).soi, false);
}
{ // Bà Lang cứu được một lần, thuốc ngủ được một lần, và chặng của bà luôn có.
    const S = vanDinhSan(['soi', 'lang', 'dan', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 2 }); qua(S); assert.equal(S.van.pha, 'dem2');
    assert.equal(C.xem(S, 'u1', 0).me.can, 2);
    assert.ok(lam(S, 1, { t: 'chon', cuu: true }).ok); qua(S);
    assert.ok(S.van.p[2].song); assert.equal(S.van.thuoc.cuu, 0);
    qua(S); qua(S); qua(S); qua(S); assert.equal(S.van.pha, 'dem');
    lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.equal(lam(S, 1, { t: 'chon', cuu: true }).ok, false);
    assert.ok(lam(S, 1, { t: 'chon', x: 0 }).ok); qua(S);
    assert.equal(S.van.p[0].song, false); assert.equal(S.van.p[2].song, false);
}
{ // Bà Mối ghép đôi: một người đi thì người kia đi theo.
    const S = vanDinhSan(['soi', 'mai', 'dan', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 1, { t: 'chon', x: 2, y: 3 }); lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.equal(S.van.p[2].song, false); assert.equal(S.van.p[3].song, false);
}
{ // Anh Đốt Pháo rời làng thì kéo được một người; kéo trúng sói cuối thì làng thắng.
    const S = vanDinhSan(['soi', 'phao', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 1 }); qua(S); qua(S); assert.equal(S.van.pha, 'phao');
    assert.ok(lam(S, 1, { t: 'chon', x: 0 }).ok); C.den(S, S.van.het); qua(S);
    assert.equal(S.van.pha, 'het'); assert.equal(S.van.thang.phe, 'lang');
}
{ // Thằng Bờm bị làng đuổi thì thắng riêng, ván vẫn chơi tiếp.
    const S = vanDinhSan(['soi', 'bom', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    qua(S); qua(S); qua(S); assert.equal(S.van.pha, 'bo');
    const truoc = songCua(S);
    for (const i of truoc) if (i !== 1) lam(S, i, { t: 'bo', x: 1 });
    qua(S); assert.equal(S.van.p[1].thangRieng, true); assert.notEqual(S.van.pha, 'het');
}
{ // Phiếu hoà thì không ai phải đi; Táo còn đúng một phiếu sớ; Trưởng Thôn gõ mõ thì phiếu tính đôi.
    const S = vanDinhSan(['soi', 'truong', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    lam(S, 0, { t: 'chon', x: 5 }); qua(S); qua(S); qua(S);
    lam(S, 0, { t: 'bo', x: 2 }); lam(S, 3, { t: 'bo', x: 0 }); qua(S);
    assert.equal(S.van.tin.at(-1).k, 'hoa'); qua(S); lam(S, 0, { t: 'chon', x: -1 });
    qua(S); qua(S); qua(S); assert.equal(S.van.pha, 'bo');
    assert.ok(lam(S, 5, { t: 'bo', x: 0 }).ok); assert.ok(lam(S, 1, { t: 'go' }).ok);
    const x = songCua(S).find(i => i > 1);
    lam(S, 1, { t: 'bo', x: 0 }); lam(S, 0, { t: 'bo', x }); lam(S, x, { t: 'bo', x: 2 === x ? 3 : 2 }); qua(S);
    assert.equal(S.van.p[0].song, false); assert.equal(S.van.p[5].so, 0);
}
{ // Đôi uyên ương khác phe còn lại hai đứa thì thắng chung.
    const S = vanDinhSan(['soi', 'mai', 'dan', 'dan', 'dan']);
    S.van.doi = [0, 1]; S.van.p[2].song = false; S.van.p[3].song = false;
    lam(S, 0, { t: 'chon', x: 4 }); qua(S); qua(S);
    assert.equal(S.van.thang.phe, 'doi');
}
{ // Rớt mạng giữa ván: ghế còn nguyên, vào lại đúng vai.
    const S = vanDinhSan(['soi', 'boi', 'neu', 'dan', 'dan']);
    C.rot(S, 'u0'); assert.equal(S.chu, 'u1');
    assert.equal(C.vao(S, 'u0', 'Tên khác', 3).i, 0); assert.equal(C.xem(S, 'u0', 0).me.vai, 'soi');
    C.roi(S, 'u3'); assert.ok(S.ghe[3]);
    C.vao(S, 'la', 'Khách', 0); assert.equal(C.lam(S, 'la', { t: 'chat', s: 'soi là ai' }, 0).ok, false);
    assert.ok(!C.xem(S, 'la', 0).ghe.some(g => g?.vai));
}
{ // Sớ để lại phải viết trước khi được mở thiên nhãn.
    const S = vanDinhSan(['soi', 'boi', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.equal(lam(S, 2, { t: 'thien' }).ok, false);
    assert.ok(lam(S, 2, { t: 'so', x: 0 }).ok); assert.equal(lam(S, 2, { t: 'so', x: 1 }).ok, false);
    assert.ok(lam(S, 2, { t: 'thien' }).ok); assert.equal(C.xem(S, 'u2', 0).ghe[0].vai, 'soi');
    assert.equal(C.xem(S, 'u3', 0).ghe[0].vai, undefined);
}
{ // Người đang được mời phân trần mà đã rớt thì cả làng khỏi đợi hết giờ; đêm thì giữ nguyên giờ.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
    const het = S.van.het; C.rot(S, 'u2', S.van.tu); assert.equal(S.van.het, het, 'đêm không được ngắn đi');
    C.vao(S, 'u2', '', 0); lam(S, 0, { t: 'chon', x: 5 }); qua(S); qua(S); qua(S);
    assert.equal(S.van.pha, 'bo');
    for (const i of [0, 1, 3, 4]) assert.ok(lam(S, i, { t: 'bo', x: 2 }).ok);
    C.rot(S, 'u2', S.van.tu); assert.ok(S.van.het - S.van.tu <= 4000, 'ai còn nối cũng bỏ phiếu rồi thì không đợi người rớt');
    qua(S); assert.equal(S.van.pha, 'bien'); assert.ok(S.van.het - S.van.tu <= 8000);
}
{ // Ông từ không đọc một câu hai lần liền: mỗi loại câu đi vòng lần lượt.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan', 'dan', 'dan']), dem = [];
    let cu = 0;
    for (let k = 0; k < 60 && S.van.pha !== 'het'; k++) { for (const t of S.van.tin) if (t.id > cu) { cu = t.id; if (t.k === 'dem') dem.push(t.loi); } qua(S); }
    assert.ok(dem.length > 1); dem.slice(1).forEach((x, i) => assert.equal(x - dem[i], 1));
}
console.log('soi-core: OK', JSON.stringify(thang));
