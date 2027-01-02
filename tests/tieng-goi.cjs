// Gói tiếng nói về dần: câu lấy từ phần đã về phải giống hệt câu cắt từ cả gói, và câu đầu có được trước khi gói về hết.
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
let khuc = 0; const goc = path.join(__dirname, '..'), cho = ms => new Promise(r => setTimeout(r, ms));
(async () => {
    const may = http.createServer(async (q, r) => {
        const ten = new URL(q.url, 'http://x').pathname;
        if (ten === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<meta charset="utf-8"><script src="/am.js"></script><script src="/bai-giong-moc.js"></script><script src="/phao-giong-moc.js"></script>'); }
        const tep = path.join(goc, ten); if (!fs.existsSync(tep)) { r.writeHead(404); return r.end(); }
        const b = fs.readFileSync(tep), kh = /bytes=(\d+)-(\d+)/.exec(q.headers.range || ""); if (kh) { khuc++; const d = b.subarray(+kh[1], +kh[2] + 1); r.writeHead(206, { "content-length": d.length, "content-range": `bytes ${kh[1]}-${kh[2]}/${b.length}` }); return r.end(d); } r.writeHead(200, { 'content-length': b.length, 'content-type': ten.endsWith('.js') ? 'text/javascript' : 'audio/mpeg' });
        if (!/cham/.test(q.url)) return r.end(b);
        for (let i = 0; i < b.length; i += 7001) { r.write(b.subarray(i, i + 7001)); await cho(60); } r.end();
    }).listen(0); await new Promise(r => may.once('listening', r));
    const trinh = await chromium.launch({ ...(process.env.CHROMIUM_PATH && { executablePath: process.env.CHROMIUM_PATH }) }), p = await trinh.newPage();
    try {
        await p.goto(`http://127.0.0.1:${may.address().port}/`);
        const kq = await p.evaluate(async () => {
            const ra = [], giong = (a, b) => { let x = 0, y = 0, z = 0; for (let i = 0; i < a.length; i++) { x += a[i] * b[i]; y += a[i] ** 2; z += b[i] ** 2; } return x / Math.sqrt(y * z || 1); };
            for (const [tep, moc] of [['phao-tu', Object.values(PhaoGiongMoc.moc.tu)], ['phao-ba', Object.values(PhaoGiongMoc.moc.ba)], ['bai-di', Object.values(BaiGiongMoc.moc.di).flat()], ['bai-ti', Object.values(BaiGiongMoc.moc.ti).flat()]]) {
                const ca = (await AmTep(`art/giong/${tep}.mp3`, 24000, 1)).getChannelData(0), goi = AmGoi(`art/giong/${tep}.mp3?cham`), t = performance.now(); let kem = 1, lan = 0, dau = 0, du = 0; goi.xong.then(() => { du = performance.now() - t; });
                for (const [at, dur] of moc) {
                    const { buffer, tu } = await goi.cau(at, dur); dau ||= performance.now() - t; lan++;
                    const n = Math.min(Math.floor(dur * 24000), ca.length - Math.round(at * 24000)), i = Math.round(tu * 24000), a = Math.round(at * 24000);
                    kem = Math.min(kem, giong(ca.subarray(a, a + n), buffer.getChannelData(0).subarray(i, i + n)));
                }
                await goi.xong; ra.push({ tep, lan, kem, dau, du });
            }
            // Câu cuối gói, lúc gói mới về chút xíu: phải xin được đúng khúc, không đợi cả gói
            { const ca = (await AmTep('art/giong/phao-hai.mp3', 24000, 1)).getChannelData(0), goi = AmGoi('art/giong/phao-hai.mp3?cham'), t = performance.now(), [at, dur] = Object.values(PhaoGiongMoc.moc.hai).at(-3); const { buffer, tu } = await goi.cau(at, dur), dau = performance.now() - t; await goi.xong; const n = Math.floor(dur * 24000), i = Math.round(tu * 24000), a = Math.round(at * 24000); ra.push({ tep: 'phao-hai câu cuối', lan: 1, kem: giong(ca.subarray(a, a + n), buffer.getChannelData(0).subarray(i, i + n)), dau, du: performance.now() - t }); }
            const hong = await AmGoi('art/giong/khong-co.mp3').cau(0, 1).then(() => 'có', () => 'lỗi'); return { ra, hong };
        });
        for (const r of kq.ra) { assert.ok(r.kem > .995, `${r.tep}: có câu lệch ${r.kem}`); assert.ok(r.dau < r.du / 3, `${r.tep}: câu đầu ${r.dau} ms, cả gói ${r.du} ms`); }
        assert.equal(kq.hong, 'lỗi'); assert.ok(khuc > 0, 'không xin khúc nào');
        console.log('tieng-goi: ok', kq.ra.map(r => `${r.tep} ${r.lan} câu, giống ${r.kem.toFixed(4)}, câu đầu ${Math.round(r.dau)} ms trên ${Math.round(r.du)} ms`).join('; '));
    } finally { await trinh.close(); may.close(); }
})().catch(e => { console.error(e); process.exit(1); });
