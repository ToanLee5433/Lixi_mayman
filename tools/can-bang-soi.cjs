// Cân các bộ vai chọn sẵn của Sói Về Ăn Tết: người máy chơi thử, đổi từng chút cho tới khi hai phe ngang sức.
//   node tools/can-bang-soi.cjs [moi quen loan] [--n=7,8] [--luong=4]   đo và cân, ghi kết quả vào tools/can-bang-soi.json
//   node tools/can-bang-soi.cjs loan --n=10 --het              bộ nào còn lệch: thử hết mọi cách đổi một vai, lấy cách tốt nhất
//   node tools/can-bang-soi.cjs --ghi                          chép bộ vai và số đo từ tệp đó vào soi-core.js
const fs = require('node:fs');
const path = require('node:path');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const C = require('../soi-core.js');
const M = require('../soi-may.js');

const KET = path.join(__dirname, 'can-bang-soi.json');
const LOI = path.join(__dirname, '..', 'soi-core.js');
const SOTIM = 150;   // số ván khi dò bộ vai
const SOVAN = workerData?.van || Number(process.argv.find(a => a.startsWith('--van='))?.slice(6)) || 500; // số ván đo lại bộ được chọn
const HET = workerData?.het || process.argv.includes('--het');
const NGHIENG = 0;   // làng được phép nhỉnh hơn sói chừng này; chuẩn là ngang nhau vì chưa có số đo người thật

const dacSoi = v => C.laSoi(v) && v !== 'soi';
const baiCua = (s, vai, n) => { const bai = [...Array(Math.max(0, s - vai.filter(dacSoi).length)).fill('soi'), ...vai]; while (bai.length < n) bai.push('dan'); return bai; };

function can(che, n) {
    const nho = {};
    const moi = che === 'moi', loan = che === 'loan';
    const THEM_LANG = moi ? ['boi', 'neu', 'phao', 'tho', 'hang'] : ['boi', 'neu', 'phao', 'lang', 'hang', 'mut', 'canh', 'ruou', 'tuan', 'tho', 'truong', 'mai'];
    const THEM_SOI = moi ? ['non'] : ['non', 'nha', 'trao', 'con', 'tai'];
    const coBaDau = () => loan && n >= 7;
    function do_(s, vai) {
        const khoa = s + ' ' + vai.slice().sort().join(' ');
        if (khoa in nho) return nho[khoa];
        const bai = baiCua(s, vai, n);
        if (C.loiBo(bai, n) || bai.filter(C.laSoi).length !== s) return nho[khoa] = null;
        // Làng mới, làng quen luôn có Thầy Bói. Sói Tráo Bao chỉ có nghĩa khi làng có người đi dò phe.
        if (!loan && !vai.includes('boi')) return nho[khoa] = null;
        if (vai.includes('trao') && !vai.some(v => v === 'boi' || v === 'mut' || v === 'hang')) return nho[khoa] = null;
        const k = M.tiLe(M.thu(bai, SOTIM, 5)), ba = k.ba;
        const coBa = vai.some(v => v === 'ho' || v === 'dia');
        const diem = Math.abs(k.lang - k.soi - NGHIENG)
            + (coBa ? Math.max(0, 10 - ba) + Math.max(0, ba - 20) : ba)
            + Math.abs(s - C.soSoi(n)) * 4
            + (coBaDau() && !vai.some(v => C.VAI[v].phe === 'rieng') ? 8 : 0)
            + (loan ? Math.max(0, Math.round(n * .45) - vai.length) * 3 : 0);
        return nho[khoa] = { s, vai, lang: k.lang, soi: k.soi, ba, diem };
    }
    const chuoi = moi ? C.BO.moi[n] : C.BO[che][n][0];
    const [s0, ...v0] = chuoi.split(' ');
    let tot = do_(Number(s0), v0) || do_(C.soSoi(n), ['boi']);
    const t0 = Date.now();
    for (let vong = 0; vong < 6 && tot.diem > 9 && Date.now() - t0 < 600000; vong++) {
        const ung = [], co = new Set(tot.vai);
        if (tot.lang - tot.soi > NGHIENG) {
            ung.push([tot.s + 1, tot.vai]);
            for (const v of THEM_SOI) if (!co.has(v) && tot.vai.filter(dacSoi).length < tot.s) ung.push([tot.s, [...tot.vai, v]]);
            for (const v of ['boi', 'canh', 'neu', 'lang', 'hang']) if (co.has(v) && !(moi && v === 'boi') && tot.vai.length > 2) ung.push([tot.s, tot.vai.filter(x => x !== v)]);
        } else {
            if (tot.s > 1) ung.push([tot.s - 1, tot.vai]);
            for (const v of THEM_LANG) if (!co.has(v)) ung.push([tot.s, [...tot.vai, v]]);
            for (const v of tot.vai.filter(dacSoi)) ung.push([tot.s, tot.vai.filter(x => x !== v)]);
        }
        if (tot.ba > 20) for (const v of tot.vai.filter(x => C.VAI[x].phe === 'rieng' || x === 'mai')) ung.push([tot.s, tot.vai.filter(x => x !== v)]);
        ung.sort(() => Math.random() - .5);
        let hon = false;
        for (const [s, vai] of HET ? ung : ung.slice(0, 5)) {
            const r = do_(s, vai);
            if (r && r.diem < tot.diem - 2) { tot = r; hon = true; if (!HET) break; }
        }
        if (!hon && (HET || vong > 2)) break;
    }
    const cuoi = M.tiLe(M.thu(baiCua(tot.s, tot.vai, n), SOVAN, 11));
    return { che, n, bo: [tot.s, ...tot.vai].join(' '), lang: cuoi.lang, soi: cuoi.soi, ba: cuoi.ba, rieng: cuoi.rieng, van: cuoi.van };
}

if (!isMainThread) {
    parentPort.on('message', ([che, n]) => parentPort.postMessage(can(che, n)));
} else if (process.argv.includes('--ghi')) {
    const ket = JSON.parse(fs.readFileSync(KET, 'utf8'));
    const bo = { moi: { ...C.BO.moi }, quen: {}, loan: {} }, so = { moi: {}, quen: {}, loan: {} };
    for (const che of ['quen', 'loan']) for (const n in C.BO[che]) bo[che][n] = [...C.BO[che][n]];
    for (const r of Object.values(ket)) {
        if (r.che === 'moi') bo.moi[r.n] = r.bo; else bo[r.che][r.n][0] = r.bo;
        so[r.che][r.n] = [r.lang, r.soi, r.van, r.rieng || {}];
    }
    const dong = o => '{ ' + Object.entries(o).map(([k, v]) => `${k}: ${JSON.stringify(v).replace(/"/g, "'").replace(/,/g, ', ')}`).join(', ') + ' }';
    let s = fs.readFileSync(LOI, 'utf8');
    const nl = s.includes('\r\n') ? '\r\n' : '\n';
    const khoi = ['/*BO_VAI*/',
        '    // Bộ vai chọn sẵn cho từng cỡ làng, đã cho máy chơi thử để cân (tools/can-bang-soi.cjs). Số đầu là tổng số sói.',
        '    const BO = {', `        moi: ${dong(bo.moi)},`, `        quen: ${dong(bo.quen)},`, `        loan: ${dong(bo.loan)}`, '    };',
        '    // Số đo của chính các bộ trên: [% làng thắng, % sói thắng, số ván người máy chơi, % ván mỗi vai thắng kèm đạt ý nguyện].',
        '    const BO_SO = {', `        moi: ${dong(so.moi)},`, `        quen: ${dong(so.quen)},`, `        loan: ${dong(so.loan)}`, '    };',
        '    /*HET_BO_VAI*/'].join(nl);
    const dau = s.indexOf('/*BO_VAI*/'), cuoi = s.indexOf('/*HET_BO_VAI*/') + '/*HET_BO_VAI*/'.length;
    s = s.slice(0, dau) + khoi + s.slice(cuoi);
    if (!/\bBO, BO_SO,/.test(s)) s = s.replace(/\bBO, /, 'BO, BO_SO, ');
    fs.writeFileSync(LOI, s);
    console.log(`Đã chép ${Object.keys(ket).length} bộ vào soi-core.js`);
} else {
    const che = process.argv.slice(2).filter(a => !a.startsWith('--'));
    const luong = Number(process.argv.find(a => a.startsWith('--luong='))?.slice(8) || 4);
    const viec = [];
    const chiN = process.argv.find(a => a.startsWith('--n='))?.slice(4).split(',').map(Number);
    for (const c of che.length ? che : ['quen', 'moi', 'loan']) for (let n = C.IT_NHAT; n <= C.TOI_DA; n++) if (!chiN || chiN.includes(n)) viec.push([c, n]);
    let ket = {};
    try { ket = JSON.parse(fs.readFileSync(KET, 'utf8')); } catch { /* Lần đo đầu. */ }
    let con = viec.length;
    for (let i = 0; i < luong; i++) {
        const w = new Worker(__filename, { workerData: { van: SOVAN, het: HET } });
        const tiep = () => { const v = viec.shift(); if (v) w.postMessage(v); else w.terminate(); };
        w.on('message', r => {
            ket[r.che + r.n] = r;
            fs.writeFileSync(KET, JSON.stringify(ket, null, 1) + '\n');
            console.log(`${r.che} ${r.n}: làng ${r.lang} sói ${r.soi} ba ${r.ba} | ${r.bo} (còn ${--con})`);
            tiep();
        });
        tiep();
    }
}
