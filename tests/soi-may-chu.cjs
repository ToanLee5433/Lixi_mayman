// Thử máy chủ làng thật (wrangler dev trên máy): vé sai bị từ chối, mỗi người chỉ nhận vai mình, rớt mạng vào lại đúng chỗ,
// và cả ván chạy tới hết. Chạy: npx wrangler dev -c may-chu/soi/wrangler.toml --port 8787 --var CHO_THU:1
// rồi: node tests/soi-may-chu.cjs  (đổi cổng bằng CONG_SOI)
const assert = require('node:assert/strict');
const C = require('../soi-core.js');
const GOC = 'http://localhost:5000', CONG = process.env.CONG_SOI || 8787;
const ma = () => Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
const b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const ve = sub => `${b({ alg: 'none', typ: 'JWT' })}.${b({ aud: 'demo-lixi', iss: 'https://securetoken.google.com/demo-lixi', sub, exp: Math.floor(Date.now() / 1000) + 3600 })}.`;
const cho = ms => new Promise(r => setTimeout(r, ms));
// Dùng WebSocket có sẵn của Node (22+), kèm được tiêu đề Origin như trình duyệt.

const moCong = (code, goc) => new WebSocket(`ws://127.0.0.1:${CONG}/ban/${code}`, { headers: { origin: goc } });
function noi(code, sub, ten, tao) {
    const ws = moCong(code, GOC);
    const may = { ws, sub, ten, v: null, loi: [], tin: [], thoai: [] };
    ws.addEventListener('message', e => { if (may.bo) return; const m = JSON.parse(e.data); if (m.t === 'v') { may.v = m.v; may.tin.push(m.v); } else if (m.t === 'thoai') may.thoai.push(m); else may.loi.push(m); });
    may.gui = o => ws.send(JSON.stringify(o));
    may.dong = () => new Promise(r => { ws.addEventListener('close', r, { once: true }); ws.close(); });
    return new Promise((ok, hong) => { ws.addEventListener('error', hong); ws.addEventListener('open', () => { may.gui({ t: 'vao', token: ve(sub), ten, mat: 1, tao }); ok(may); }); });
}
async function den(dk, loai, han = 90000) { const tu = Date.now(); while (!dk()) { assert.ok(Date.now() - tu < han, 'quá lâu: ' + loai); await cho(60); } }

(async () => {
    const code = ma();
    // Làng chưa có, vé bậy, trang lạ đều bị từ chối.
    const la = await noi(code, 'x', 'X', false); await den(() => la.loi.length, 'làng không có'); assert.equal(la.loi[0].loi, 'khong');
    const xau = moCong(code, 'https://trang-la.example');
    await new Promise(r => { xau.addEventListener('error', r); xau.addEventListener('open', () => assert.fail('trang lạ vào được')); });

    const chu = await noi(code, 'u0', 'Chủ', true); // làng mới: người tạo làm chủ
    await den(() => chu.v, 'tạo làng');
    const ds = [chu];
    for (let i = 1; i < 6; i++) ds.push(await noi(code, 'u' + i, 'Người ' + i, false));
    await den(() => ds.every(m => m.v?.ghe.filter(Boolean).length === 6), 'đủ sáu người');
    ds[3].gui({ t: 'bat' }); await den(() => ds[3].loi.length, 'không phải chủ'); assert.equal(ds[3].loi[0].loi, 'chu');
    chu.gui({ t: 'cfg', nhanh: true, yen: false }); chu.gui({ t: 'bat' });
    await den(() => ds.every(m => m.v.pha === 'chia'), 'chia vai');
    for (const m of ds) {
        assert.ok(m.v.me.vai);
        const thayVai = m.v.ghe.map((g, k) => g?.vai ? k : -1).filter(k => k >= 0);
        assert.ok(thayVai.every(k => k === m.v.toi || (C.laSoi(m.v.me.vai) && C.laSoi(m.v.ghe[k].vai))), 'thấy vai người khác: ' + JSON.stringify(thayVai));
    }
    // Gọi thoại: lời hẹn chỉ tới đúng người.
    ds[1].gui({ t: 'thoai', den: ds[2].v.toi, tin: { k: 'offer', s: 'thu' } });
    await den(() => ds[2].thoai.length, 'chuyển lời hẹn'); assert.equal(ds[2].thoai[0].tu, ds[1].v.toi); assert.ok(!ds[3].thoai.length);
    // Rớt mạng rồi vào lại đúng ghế, đúng vai.
    const vai = ds[4].v.me.vai, ghe = ds[4].v.toi;
    await ds[4].dong(); await den(() => chu.v.ghe[ghe].off, 'báo vắng');
    ds[4] = await noi(code, 'u4', 'Người 4', false); await den(() => ds[4].v, 'vào lại');
    assert.equal(ds[4].v.me.vai, vai); assert.equal(ds[4].v.toi, ghe);
    ds.forEach(m => m.gui({ t: 'san' }));
    await den(() => ds.every(m => m.v.pha === 'dem'), 'đêm');
    const han = chu.v.het;
    // Đêm: người thường bấm thì người khác không nhận thêm gói tin nào.
    const dan = ds.find(m => !C.laSoi(m.v.me.vai)), khac = ds.find(m => m !== dan && !C.laSoi(m.v.me.vai));
    await cho(300); const truoc = khac.tin.length;
    dan.gui({ t: 'chon', x: dan.v.me.duoc[0] }); await cho(400);
    assert.equal(khac.tin.length, truoc, 'người khác thấy có gói tin khi ai đó bấm trong đêm');
    ds.forEach(m => m.gui({ t: 'chon', x: m.v.me.duoc.at(-1) }));
    await cho(600); assert.equal(chu.v.pha, 'dem', 'đêm kết thúc sớm'); assert.equal(chu.v.het, han);
    // Chơi tới hết: ai tới lượt thì bấm bừa, máy chủ tự chuyển chặng theo giờ.
    let dem = 0;
    await den(() => {
        if (++dem % 20 === 0) for (const m of ds) {
            const v = m.v; if (!v.me) continue;
            const song = v.ghe.map((g, k) => g?.song ? k : -1).filter(k => k >= 0 && k !== v.toi);
            const x = song[Math.floor(Math.random() * song.length)];
            if (v.pha === 'ban') m.gui({ t: 'san' });
            if (v.pha === 'bo') m.gui({ t: 'bo', x });
            if (v.pha === 'phan') m.gui({ t: 'phan', duoi: true });
            if (v.pha === 'bien') m.gui({ t: 'san' });
            if (v.me.duoc?.length && (v.pha === 'dem' || v.pha === 'phao')) m.gui({ t: 'chon', x: v.me.duoc[0] });
        }
        return chu.v.pha === 'het';
    }, 'hết ván', 600000);
    assert.ok(chu.v.thang.phe); assert.ok(chu.v.ghe.filter(Boolean).every(g => g.vai));
    ds.forEach(m => m.ws.close());
    console.log('soi-may-chu: OK, phe thắng', chu.v.thang.phe, 'sau', chu.v.d, 'đêm');
    process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
