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
    const rnd = seeded(seed), tuy = { soi: Math.floor(rnd() * 3) };
    for (const v of C.DAC_BIET) if (rnd() < .3) tuy[v] = 1;
    // Bộ tự chọn bốc bừa mà không chơi được thì lùi về bộ quen.
    if (che === 'tuy' && C.loiBo(C.baiTuy(n, tuy), n)) che = 'quen';
    const S = lang(n, { che, tuy, latBai: rnd() < .7, yen: rnd() < .5, xuNhanh: rnd() < .3, soTao: rnd() < .4 });
    let now = 1000;
    assert.ok(C.lam(S, 'u0', { t: 'bat' }, now, rnd).ok);
    const lenh = ['chon', 'chon', 'chon', 'nghi', 'bo', 'bo', 'phan', 'san', 'chat', 'so', 'thien', 'doan', 'banh', 'go', 'mic', 'khai', 'cui', 'doanDuoi'];
    for (let buoc = 0; S.van.pha !== 'het'; buoc++) {
        assert.ok(buoc < 3000, `ván ${n} người hạt ${seed} không kết thúc`);
        for (let k = 0; k < n * 2; k++) {
            const u = 'u' + Math.floor(rnd() * n), x = Math.floor(rnd() * (n + 2)) - 1;
            C.lam(S, u, { t: lenh[Math.floor(rnd() * lenh.length)], vai: Object.keys(C.VAI)[Math.floor(rnd() * 24)], kq: rnd() < .5, x, y: Math.floor(rnd() * n), duoi: rnd() < .7, cuu: rnd() < .2, cau: rnd() < .5 ? 1 : undefined, s: 'alo', n: 3 }, now, rnd);
            if (S.van.pha === 'het') break;
        }
        if (rnd() < .3) kinDao(S, now);
        if (S.van.pha !== 'het') { now = Math.max(now, S.van.het); assert.ok(C.den(S, now, rnd)); }
    }
    return S.van.thang.phe;
}
const thang = {};
for (let n = C.IT_NHAT; n <= C.TOI_DA; n++)
    for (let seed = 1; seed <= 16; seed++) {
        const phe = vanNgauNhien(n, seed * 31 + n, ['quen', 'moi', 'loan', 'tuy'][seed % 4]);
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
    bai.forEach((vai, i) => { const p = S.van.p[i]; p.vai = vai; p.mang = vai === 'tho' ? 1 : 0; p.dan = vai === 'tuan' ? 1 : 0; p.muc = -1; p.hoaBom = false; });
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
{ // Thằng Bờm bị làng đuổi thì ván dừng, một mình Bờm thắng.
    const S = vanDinhSan(['soi', 'bom', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    qua(S); qua(S); qua(S); assert.equal(S.van.pha, 'bo');
    for (const i of songCua(S)) if (i !== 1) lam(S, i, { t: 'bo', x: 1 });
    qua(S); assert.equal(S.van.pha, 'het'); assert.equal(S.van.thang.phe, 'bom'); assert.deepEqual(S.van.thang.ai, [1]);
}
{ // Sói cắn Bờm thì Bờm chẳng được gì.
    const S = vanDinhSan(['soi', 'bom', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 1 }); qua(S); qua(S); assert.equal(S.van.p[1].song, false); assert.notEqual(S.van.pha, 'het');
}
const toiBo = S => { for (let k = 0; S.van.pha !== 'bo' && k < 8; k++) qua(S); assert.equal(S.van.pha, 'bo'); };
{ // Hoà ở đầu bảng thì bỏ lại đúng một lần, chỉ trong những người hoà; vẫn hoà thì không ai đi.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    toiBo(S); lam(S, 0, { t: 'bo', x: 2 }); lam(S, 3, { t: 'bo', x: 0 }); qua(S);
    assert.equal(S.van.pha, 'bo'); assert.deepEqual(S.van.boLai, [0, 2]); assert.deepEqual(C.xem(S, 'u1', 0).boLai, [0, 2]);
    assert.equal(lam(S, 1, { t: 'bo', x: 4 }).ok, false);
    lam(S, 0, { t: 'bo', x: 2 }); lam(S, 3, { t: 'bo', x: 0 }); qua(S);
    assert.equal(S.van.tin.at(-1).k, 'hoa'); assert.ok(songCua(S).includes(0) && songCua(S).includes(2));
}
{ // Trưởng Thôn gõ mõ thì phiếu tính đôi; luật nhà cho Táo còn đúng một phiếu sớ.
    const S = vanDinhSan(['soi', 'truong', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true, soTao: true });
    lam(S, 0, { t: 'chon', x: 5 }); qua(S); toiBo(S);
    assert.ok(lam(S, 5, { t: 'bo', x: 0 }).ok); assert.ok(lam(S, 1, { t: 'go' }).ok);
    const x = songCua(S).find(i => i > 1);
    lam(S, 1, { t: 'bo', x: 0 }); lam(S, 0, { t: 'bo', x }); lam(S, x, { t: 'bo', x: 2 === x ? 3 : 2 }); qua(S);
    assert.equal(S.van.p[0].song, false); assert.equal(S.van.p[5].so, 0);
}
{ // Mặc định người đã rời làng không còn lá phiếu nào.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 5 }); qua(S); toiBo(S);
    assert.equal(lam(S, 5, { t: 'bo', x: 0 }).ok, false);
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
    const S = vanDinhSan(['soi', 'boi', 'dan', 'dan', 'dan', 'dan'], { soTao: true });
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
// ---------- Vai mới ----------
const thu = (S, i) => S.van.p[i].ghi.at(-1);
const toiBan = S => { for (let k = 0; S.van.pha !== 'ban' && k < 6; k++) qua(S); assert.equal(S.van.pha, 'ban'); };
const toiDem = S => { for (let k = 0; S.van.pha !== 'dem' && k < 8; k++) qua(S); assert.equal(S.van.pha, 'dem'); };
{ // Sói Mạch Nha dán miệng: hôm sau người đó không nói, không chỉ, không nhận vai được, nhưng vẫn bỏ phiếu.
    const S = vanDinhSan(['nha', 'soi', 'dan', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    lam(S, 0, { t: 'chon', x: 3 }); lam(S, 1, { t: 'chon', x: 3 }); qua(S); assert.equal(S.van.pha, 'dem2');
    assert.ok(lam(S, 0, { t: 'chon', x: 2 }).ok); qua(S);
    assert.equal(S.van.cam, 2); assert.equal(S.van.tin.at(-1).cam, 2); toiBan(S);
    assert.equal(lam(S, 2, { t: 'chat', s: 'ư ư' }).ok, false);
    assert.equal(lam(S, 2, { t: 'khai', vai: 'dan' }).ok, false);
    assert.equal(lam(S, 2, { t: 'nghi', x: 1 }).ok, false);
    qua(S); assert.equal(S.van.pha, 'bo'); assert.ok(lam(S, 2, { t: 'bo', x: 0 }).ok);
}
{ // Sói Tráo Bao làm bà con soi ra như sói, chỉ trong đêm đó.
    const S = vanDinhSan(['trao', 'boi', 'dan', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 6 }); lam(S, 1, { t: 'chon', x: 3 }); qua(S); lam(S, 0, { t: 'chon', x: 3 }); qua(S);
    assert.equal(thu(S, 1).soi, true);
}
{ // Sói Con rời làng thì đêm sau bầy tha được hai người.
    const S = vanDinhSan(['con', 'soi', 'dan', 'dan', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    qua(S); toiBan(S); qua(S); assert.equal(S.van.pha, 'bo');
    for (const i of songCua(S)) if (i !== 0) lam(S, i, { t: 'bo', x: 0 });
    qua(S); assert.equal(S.van.p[0].song, false); toiDem(S);
    assert.equal(C.xem(S, 'u1', 0).me.doiCan, true);
    const truoc = songCua(S).length; lam(S, 1, { t: 'chon', x: 2 }); qua(S);
    assert.equal(songCua(S).length, truoc - 2);
}
{ // Hồ Ly: đêm nào cũng giết, sói cắn không chết, bói ra không phải sói, còn nó thì sói chưa thắng.
    assert.ok(C.loiBo(C.baiTuy(8, { soi: 1, ho: 1 }), 8));
    assert.equal(C.loiBo(C.baiTuy(9, { soi: 2, ho: 1 }), 9), '');
    const S = vanDinhSan(['soi', 'ho', 'boi', 'dan', 'dan', 'dan', 'dan', 'dan', 'dan']);
    assert.equal(C.xem(S, 'u1', 0).me.viec, 'ho');
    lam(S, 1, { t: 'chon', x: 4 }); lam(S, 0, { t: 'chon', x: 1 }); lam(S, 2, { t: 'chon', x: 1 }); qua(S);
    assert.equal(S.van.p[4].song, false); assert.equal(S.van.p[1].song, true);
    assert.equal(thu(S, 1).hut, true); assert.equal(thu(S, 2).soi, false);
    for (const i of [2, 3, 5]) S.van.p[i].song = false;
    for (const i of [6]) S.van.p[i].song = false;
    toiDem(S); lam(S, 1, { t: 'chon', x: 7 }); lam(S, 0, { t: 'chon', x: 8 }); qua(S); qua(S);
    assert.notEqual(S.van.thang?.phe, 'soi'); assert.equal(S.van.thang.phe, 'ho'); assert.deepEqual(S.van.thang.ai, [1]);
}
{ // Anh Kẹo Kéo mỗi đêm mê hai người, người bị mê nhận ra nhau; ai còn lại cũng mê thì thắng.
    const S = vanDinhSan(['soi', 'dia', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 1, { t: 'chon', x: 2, y: 3 }); lam(S, 0, { t: 'chon', x: 4 }); qua(S);
    assert.deepEqual(C.xem(S, 'u1', 0).me.lan, [2, 3]); assert.deepEqual(C.xem(S, 'u2', 0).me.lan, [2, 3]);
    assert.equal(C.xem(S, 'u5', 0).me.lan, undefined);
    toiDem(S); lam(S, 1, { t: 'chon', x: 0, y: 5 }); lam(S, 0, { t: 'chon', x: 3 }); qua(S); qua(S);
    assert.equal(S.van.pha, 'het'); assert.equal(S.van.thang.phe, 'dia');
}
{ // Sói Ăn Mảnh đi cùng bầy (bầy không biết), cách đêm cắn một con sói, thắng khi chỉ còn mình nó là sói.
    assert.ok(C.loiBo(C.baiTuy(8, { soi: 0, trang: 1 }), 8)); assert.equal(C.loiBo(C.baiTuy(8, { soi: 1, trang: 1 }), 8), '');
    const S = vanDinhSan(['trang', 'soi', 'boi', 'dan', 'dan', 'dan', 'dan', 'dan']);
    assert.equal(C.xem(S, 'u1', 0).ghe[0].vai, 'soi'); assert.equal(C.xem(S, 'u1', 0).me.viec, 'can');
    lam(S, 2, { t: 'chon', x: 0 }); lam(S, 0, { t: 'chon', x: 3 }); qua(S);
    assert.equal(C.xem(S, 'u0', 0).me.viec, 'tin'); qua(S); assert.equal(thu(S, 2).soi, true);
    toiDem(S); lam(S, 0, { t: 'chon', x: 4 }); qua(S);
    assert.equal(C.xem(S, 'u0', 0).me.viec, 'trang'); assert.ok(lam(S, 0, { t: 'chon', x: 1 }).ok);
    for (const i of [6, 7]) S.van.p[i].song = false;
    qua(S); assert.equal(S.van.p[1].song, false); qua(S);
    assert.notEqual(S.van.pha, 'het', 'còn ba người thì chưa xong');
    toiDem(S); lam(S, 0, { t: 'chon', x: 2 }); qua(S); qua(S); qua(S);
    assert.equal(S.van.thang.phe, 'trang'); assert.deepEqual(S.van.thang.ai, [0]);
}
const duoiNguoi = (S, x, ai) => { toiBo(S); for (const i of ai) lam(S, i, { t: 'bo', x }); qua(S); };
{ // Bà Mất Gà: từ ngày hai, bà còn sống và chính bà bỏ phiếu đuổi đúng người bà nghi thì bà thắng.
    assert.ok(C.loiBo(C.baiTuy(9, { soi: 2, no: 1 }), 9)); assert.equal(C.loiBo(C.baiTuy(10, { soi: 2, no: 1 }), 10), '');
    const bai = ['soi', 'no', 'dan', 'dan', 'dan', 'dan'];
    const moiVan = () => { const S = vanDinhSan(bai, { xuNhanh: true }); S.van.p[1].muc = 2; return S; };
    let S = moiVan(); duoiNguoi(S, 2, [1, 3, 4]);
    assert.equal(S.van.p[2].song, false); assert.notEqual(S.van.pha, 'het', 'ngày đầu chưa tính'); assert.equal(S.van.p[1].hoaBom, true);
    S = moiVan(); S.van.d = 2; duoiNguoi(S, 2, [1, 3, 4]);
    assert.equal(S.van.thang.phe, 'no'); assert.deepEqual(S.van.thang.ai, [1]);
    S = moiVan(); S.van.d = 2; duoiNguoi(S, 2, [3, 4]);
    assert.notEqual(S.van.pha, 'het', 'bà không bỏ phiếu thì không tính'); assert.equal(S.van.p[1].hoaBom, true);
    S = moiVan(); lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.equal(S.van.p[1].hoaBom, true); assert.ok(S.van.p[1].ghi.some(g => g.k === 'matno'));
    S.van.d = 2; duoiNguoi(S, 1, [0, 3, 4]); assert.equal(S.van.thang.phe, 'no', 'ăn vạ thành công vẫn là Bà Mất Gà thắng'); assert.deepEqual(S.van.thang.ai, [1]);
}
{ // Nồi bánh đêm chỉ lộ tổng; Táo đoán đúng người bị đuổi thì được tính.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan'], { xuNhanh: true });
    S.van.pha = 'dem'; lam(S, 1, { t: 'cui', n: 3 }); lam(S, 2, { t: 'cui', n: 99 });
    assert.equal(S.van.cuiDem, 8); assert.equal(C.xem(S, 'u0', S.van.tu).cui, 8); assert.equal(C.xem(S, 'u0', S.van.tu).me.cui, undefined);
    S.van.pha = 'ban'; S.van.p[5].song = false; S.van.p[5].ra = { d: 1, cach: 'bo' }; lam(S, 5, { t: 'doanDuoi', x: 2 }); assert.equal(C.xem(S, 'u5', S.van.tu).me.doanDuoi, 2);
    duoiNguoi(S, 2, [1, 3, 4]); assert.equal(S.van.p[5].tienTri, 1);
}
{ // Có phiên phân trần thì tính lá "đuổi" cuối cùng của bà.
    for (const duoi of [true, false]) {
        const S = vanDinhSan(['soi', 'no', 'dan', 'dan', 'dan', 'dan']); S.van.p[1].muc = 2; S.van.d = 2;
        duoiNguoi(S, 2, [1, 3, 4]); qua(S); assert.equal(S.van.pha, 'phan');
        lam(S, 1, { t: 'phan', duoi }); for (const i of [0, 3, 4]) lam(S, i, { t: 'phan', duoi: true }); qua(S);
        assert.equal(S.van.thang?.phe, duoi ? 'no' : undefined);
    }
}
{ // Bà Lang dùng được cả hai bình trong một đêm.
    const S = vanDinhSan(['soi', 'lang', 'dan', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.ok(lam(S, 1, { t: 'chon', cuu: true }).ok); assert.ok(lam(S, 1, { t: 'chon', x: 0 }).ok); qua(S);
    assert.equal(S.van.p[2].song, true); assert.equal(S.van.p[0].song, false); assert.deepEqual(S.van.thuoc, { cuu: 0, doc: 0 });
}
{ // Bà Lang say thì không tốn bình.
    const S = vanDinhSan(['soi', 'ruou', 'lang', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 1, { t: 'chon', x: 2 }); lam(S, 0, { t: 'chon', x: 3 }); qua(S); lam(S, 2, { t: 'chon', cuu: true }); qua(S);
    assert.equal(S.van.p[3].song, false); assert.deepEqual(S.van.thuoc, { cuu: 1, doc: 1 }); assert.equal(thu(S, 2).k, 'say');
}
{ // Làng tự tay đuổi Cụ thì phe làng mất phép: bói không còn, Trưởng Thôn không gõ mõ được.
    const S = vanDinhSan(['soi', 'tho', 'boi', 'truong', 'phao', 'dan', 'dan'], { xuNhanh: true });
    duoiNguoi(S, 1, [0, 2, 3, 5]);
    assert.equal(S.van.matPhep, true); assert.equal(S.van.tin.at(-1).phep, true); assert.equal(C.xem(S, 'u6', 0).matPhep, true);
    toiDem(S); assert.equal(C.xem(S, 'u2', 0).me.viec, 'nghi'); assert.equal(C.xem(S, 'u2', 0).me.hetPhep, true);
    assert.equal(lam(S, 3, { t: 'go' }).ok, false);
    lam(S, 0, { t: 'chon', x: 4 }); qua(S); qua(S); assert.notEqual(S.van.pha, 'phao');
}
{ // Sói cắn Cụ hai lần thì làng không mất phép.
    const S = vanDinhSan(['soi', 'tho', 'boi', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 1 }); qua(S); assert.equal(thu(S, 1).k, 'cu'); toiDem(S);
    lam(S, 0, { t: 'chon', x: 1 }); qua(S); assert.equal(S.van.p[1].song, false); assert.equal(S.van.matPhep, false);
}
{ // Đôi uyên ương không bỏ phiếu đuổi nhau.
    const S = vanDinhSan(['soi', 'mai', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 1, { t: 'chon', x: 2, y: 3 }); lam(S, 0, { t: 'chon', x: -1 }); qua(S); toiBo(S);
    assert.equal(lam(S, 2, { t: 'bo', x: 3 }).ok, false); assert.equal(lam(S, 3, { t: 'bo', x: 2 }).ok, false);
    assert.ok(lam(S, 2, { t: 'bo', x: 0 }).ok); assert.equal(C.xem(S, 'u2', 0).me.thuong, 3);
}
{ // Lá "tha hay đuổi" chỉ người bỏ mới thấy mình chọn gì.
    const S = vanDinhSan(['soi', 'dan', 'dan', 'dan', 'dan', 'dan']);
    S.van.bi = 0; S.van.phan = {}; S.van.pha = 'phan'; S.van.het = S.van.tu + 10000;
    assert.ok(lam(S, 2, { t: 'phan', duoi: true }).ok);
    assert.equal(C.xem(S, 'u2', 0).phanToi, true);
    assert.equal(C.xem(S, 'u3', 0).phanToi, undefined);
}
{ // Thím Nấu Rượu mời ai say thì người đó mất lượt.
    const S = vanDinhSan(['soi', 'ruou', 'boi', 'dan', 'dan', 'dan']);
    lam(S, 1, { t: 'chon', x: 2 }); lam(S, 2, { t: 'chon', x: 0 }); lam(S, 0, { t: 'chon', x: 3 }); qua(S);
    assert.equal(thu(S, 2).k, 'say'); assert.equal(thu(S, 1).x, 2);
}
{ // Anh Tuần Đinh đêm đầu chưa được đánh; đêm sau vung gậy đúng một lần.
    const S = vanDinhSan(['soi', 'tuan', 'dan', 'dan', 'dan', 'dan', 'dan', 'dan']);
    assert.equal(C.xem(S, 'u1', 0).me.viec, 'nghi');
    lam(S, 0, { t: 'chon', x: 7 }); qua(S); toiDem(S);
    assert.ok(lam(S, 1, { t: 'chon', x: 0 }).ok); qua(S);
    assert.equal(S.van.p[0].song, false); assert.equal(S.van.p[1].dan, 0);
}
{ // Hàng xóm mất trong đêm thì Bác tính người còn sống kế tiếp.
    const S = vanDinhSan(['soi', 'hang', 'dan', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 2 }); qua(S);
    assert.deepEqual(thu(S, 1).ai, [0, 3]); assert.equal(thu(S, 1).n, 1);
}
{ // Bác Hàng Xóm đếm sói ngồi sát; Bà Tám Chuyện so phe; Bác Canh Bánh thấy ai ghé.
    const S = vanDinhSan(['soi', 'hang', 'mut', 'canh', 'dan', 'dan', 'dan']);
    lam(S, 0, { t: 'chon', x: 5 }); lam(S, 2, { t: 'chon', x: 0, y: 4 }); lam(S, 3, { t: 'chon', x: 5 }); qua(S);
    assert.equal(thu(S, 1).n, 1); assert.equal(thu(S, 2).cung, false);
    assert.deepEqual(thu(S, 3).ai, [0]);
}
{ // Nhận vai: cả làng nghe và thấy, mỗi ngày một lời (nói lại thì thay), nói dối cũng được.
    const S = vanDinhSan(['soi', 'boi', 'dan', 'dan', 'dan', 'dan']);
    assert.equal(lam(S, 0, { t: 'khai', vai: 'boi', x: 2, kq: true }).ok, false, 'đêm thì chưa');
    toiBan(S);
    assert.ok(lam(S, 0, { t: 'khai', vai: 'boi', x: 2, kq: true }).ok);
    assert.ok(lam(S, 0, { t: 'khai', vai: 'boi', x: 3, kq: false }).ok);
    const o = C.xem(S, 'u4', 0);
    assert.equal(o.khai.length, 1); assert.equal(o.khai[0].x, 3); assert.ok(o.chat.at(-1).s.includes(S.ghe[3].n));
    assert.ok(!o.ghe[0].vai, 'nhận vai không làm lộ thẻ thật');
}
console.log('soi-core: OK', JSON.stringify(thang));
