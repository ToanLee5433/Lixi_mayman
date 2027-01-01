// Luật của Dê chạy Tết: sinh đường, chạy, nhảy, trượt, va chạm. Không vẽ gì, chạy được trong node để thử.
// Cùng một hạt giống thì mọi máy có cùng một con đường, nên đua chung và thách nhau mới công bằng.
const ChayCore = (() => {
    const LAN = 2.3, BUOC = 1 / 60, KHU = 600;
    const vat = { // cách né, nửa bề dài
        chung: ['nhay', .5], ghe: ['nhay', .45], ganh: ['nhay', .45], phaohop: ['nhay', .4],
        bang: ['truot', .15], phoi: ['truot', .3],
        quat: ['ne', .7], xemay: ['ne', 1.1], xetai: ['ne', 2.3], quay: ['ne', .5], lan: ['ne', 1.2], ho_co: ['ne', .4], ho_bac: ['ne', .4], ho_chu: ['ne', .4]
    };
    const loai = { nhay: ['chung', 'ghe', 'ganh', 'phaohop'], truot: ['bang', 'phoi'], ne: ['quat', 'xemay', 'xetai', 'quay', 'lan', 'ho_co', 'ho_bac', 'ho_chu', 'xemay'] };
    const boi = ['namcham', 'non', 'phaobay', 'hoa2'];
    const khu = ['Phố đèn lồng', 'Chợ hoa chiều', 'Đường làng sớm mai'];
    const chuc = [[0, 'Dê mới biết đi'], [150, 'Dê chạy bộ'], [400, 'Dê né họ hàng'], [800, 'Dê giao bánh chưng'], [1400, 'Dê đua phố cổ'], [2200, 'Dê bay qua Tết'], [3400, 'Dê không ai hỏi kịp'], [5000, 'Dê huyền thoại']];
    const chucCua = met => chuc.filter(c => c[0] <= met).at(-1)[1];
    const hoi = ['Bao giờ cưới?', 'Lương mấy triệu?', 'Có người yêu chưa?', 'Sao gầy thế?', 'Bao giờ sinh con?', 'Học trường gì?', 'Thưởng Tết nhiêu?', 'Nhớ cô không?', 'Ăn thêm bát nữa!', 'Sao mập ra vậy?', 'Bao giờ mua nhà?', 'Hát một bài đi!'];
    // Lời mẹ gọi theo: lúc xuất phát và trên bảng hết lượt.
    const loiMe = ['Chưa dọn nhà mà đi đâu?!', 'Lá dong ai rửa?', 'Lau cửa chưa mà chạy?', 'Suốt ngày đi chơi!', 'Mâm ngũ quả ai bày?', 'Áo mới để mùng Một mặc!', 'Đứng lại! Ăn cơm chưa?', 'Con nhà người ta có chạy đâu!', 'Mẹ nói lần cuối đó!', 'Đi đâu? Gói bánh đã!'];
    const NEM = 1.25, GIO = 1.2; // giây từ lúc mẹ giơ dép tới lúc dép rơi; từ lúc vấp tới lúc mẹ giơ dép
    // Việc mẹ giao: làm từng việc một, xong thì được điểm và mưa lì xì. Đổi hạt giống thì đổi thứ tự, làm hết vòng thì khó thêm.
    const VIEC = [
        { k: 'nhay', ten: 'Nhảy qua đồ', so: 4, them: 2 },
        { k: 'truot', ten: 'Chui dây phơi', so: 3, them: 1 },
        { k: 'xu', ten: 'Gom xu cho mẹ', so: 40, them: 15 },
        { k: 'suyt', ten: 'Lách xe sát nút', so: 2, them: 1 },
        { k: 'sach', ten: 'Mét không vấp', so: 250, them: 100 }
    ];
    const MUA = 7, HAN = 700; // giây mưa lì xì; quá ngần này mét chưa xong thì mẹ đổi việc khác
    function thuTuViec(seed) {
        const r = rng(hash('viec' + seed)), a = [...VIEC];
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        if (a[0].k === 'suyt') [a[0], a[1]] = [a[1], a[0]]; // việc đầu tiên phải làm được ngay
        return a;
    }
    const doiThu = [ // sai: xác suất hụt một chướng ngại, nhanh: tốc độ so với bạn
        { id: 'co', name: 'Cô Út', sai: .2, nhanh: .97, win: 'Cô vừa chạy vừa livestream vẫn hơn con nha.', lose: 'Cô nhường, cô mang giày cao gót mà.' },
        { id: 'chu', name: 'Chú Ba', sai: .13, nhanh: 1, win: 'Hồi xưa chú chạy trốn nợ, à nhầm, chạy bộ.', lose: 'Tại chú vừa ăn no xong thôi.' },
        { id: 'bac', name: 'Bác Cả', sai: .085, nhanh: 1.01, win: 'Thanh niên bây giờ yếu quá.', lose: 'Bác để cháu thắng cho có động lực.' },
        { id: 'ba', name: 'Mẹ', sai: .04, nhanh: 1.025, win: 'Mẹ mang một chiếc dép còn nhanh hơn con mang hai.', lose: 'Giỏi! Về mẹ lì xì, rồi đi rửa lá dong.' }
    ];
    function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const hash = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
    const tocDo = (d, dua) => dua ? Math.min(17, 11.5 + d * .007) : Math.min(24, 11 + d * .0068);

    // ---------- Đường ----------
    function duong(seed, dua = 0) {
        const r = rng(seed), hang = [], qua = []; let z = 34, p = 0, stt = 0, nghi = 0, bosau = 260 + r() * 60; const cam = [-1, -1, -1];
        const pick = a => a[Math.floor(r() * a.length)];
        function them() {
            const v = tocDo(z, dua), kho = Math.min(1, z / 1600), quaCong = Math.abs(z - Math.round(z / KHU) * KHU) < 9 && z > 100;
            stt++;
            if (dua && z > dua - 14) { z += 40; return; }
            if (quaCong || (nghi > 7 + r() * 5)) { // Quãng nghỉ: rải xu
                nghi = 0;
                const l = p, n = 6; for (let i = 0; i < n; i++) qua.push({ k: 'xu', l, z: z + i * 1.7, y: .9 }); z += n * 1.7 + v * .7; return;
            }
            nghi++;
            const cu = p, doi = r() < .5; if (doi) p = Math.max(-1, Math.min(1, p + (r() < .5 ? -1 : 1)));
            if (cam[p + 1] > z) p = [cu, 0, -1, 1].find(l => cam[l + 1] <= z && Math.abs(l - cu) <= 1) ?? cu;
            const o = [], day = .42 + .42 * kho;
            for (let l = -1; l <= 1; l++) {
                if (cam[l + 1] > z) continue;
                let k = null;
                if (l === p) { if (r() < .3 + .22 * kho && z > 60) k = pick(r() < .62 ? loai.nhay : loai.truot); }
                else if (r() < day) { const q = r(); k = pick(q < .58 ? loai.ne : q < .82 ? loai.nhay : loai.truot); }
                if (!k) continue;
                const vatNay = { k, c: vat[k][0], n: vat[k][1], l, z, i: stt };
                if (k === 'xemay') { vatNay.chay = .4; cam[l + 1] = z + 19; }
                if (k.startsWith('ho_') || k === 'lan') vatNay.hoi = Math.floor(r() * hoi.length);
                o.push(vatNay);
            }
            hang.push({ z, p, o }); const toi = o.find(x => x.l === p);
            // Xu chỉ đúng đường đi: vồng qua chỗ phải nhảy, sát đất chỗ phải trượt.
            if (toi?.c === 'nhay') for (let i = -2; i <= 2; i++) qua.push({ k: 'xu', l: p, z: z + i * v * .085, y: 1.95 - i * i * .22 });
            else if (toi) for (let i = -2; i <= 2; i++) qua.push({ k: 'xu', l: p, z: z + i * 1.5, y: .5 });
            else if (r() < .6) for (let i = 0; i < 4; i++) qua.push({ k: 'xu', l: p, z: z - 2.4 + i * 1.6, y: .9 });
            else if (r() < .3) qua.push({ k: 'bao', l: p, z, y: 1.1 });
            if (z > bosau) { bosau = z + 230 + r() * 160; qua.push({ k: pick(dua ? ['namcham', 'non', 'nem', 'nem'] : boi), l: p, z: z + v * .42, y: 1.15 }); }
            z += v * Math.max(.74, 1.18 - .3 * kho - r() * .16) + (o.some(x => x.k === 'xetai') ? 3.2 : 0);
        }
        return { hang, qua, toi(d) { while (z < d) them(); qua.sort((a, b) => a.z - b.z); } };
    }

    // ---------- Một lượt chạy ----------
    function tao(options = {}) {
        const dua = options.dua || 0, road = duong(options.seed ?? 1, dua), nhanh = options.nhanh || 1;
        const g = {
            d: 0, x: 0, y: 0, vy: 0, l: 0, v: 11, diem: 0, xu: 0, bao: 0, t: 0, truot: 0, choang: 0, mien: 0, ganDuoi: 0, bay: 0, nam: 0, doi: 0, khien: false,
            xong: false, ly: '', suyt: 0, dua, road, nem: 0, cuuRoi: false, vuot: 0, dep: null, depCho: 0, neDep: 0, mua: 0, viec: null, xongViec: 0
        };
        let ra = [], lCu = 0, luiLai = 0, hangI = 0, quaI = 0, bayTu = -1, cho = null, xaNhat = 0, lucNhay = -9; road.toi(140);
        const bao = (k, more) => ra.push({ k, ...more });
        // giu: việc đang làm dở từ lượt trước { bo: thứ tự, thu: đang ở việc thứ mấy, co: đã được bao nhiêu }. Đường hôm nay và kèo thách không truyền, để ai cũng như ai.
        const ds = dua ? null : thuTuViec(options.giu?.bo ?? options.seed ?? 1); let viecThu = options.giu?.thu || 0, mocSach = 0;
        function giao() { const v = ds[viecThu % ds.length]; g.viec = { k: v.k, ten: v.ten, so: viecThu, can: v.so + v.them * Math.floor(viecThu / ds.length), co: 0, tu: g.d }; mocSach = g.d; }
        if (ds) { giao(); if (g.viec.k !== 'sach') g.viec.co = Math.max(0, Math.min(g.viec.can - 1, options.giu?.co || 0)); } // chạy không vấp thì lượt nào tính lượt đó
        function lam(k, so = 1) {
            const v = g.viec; if (!v || v.k !== k) return;
            v.co = Math.min(v.can, v.co + so); if (v.co < v.can) return;
            g.xongViec++; g.diem += 100; g.mua = MUA; g.doi = Math.max(g.doi, MUA); bao('xongviec', { ten: v.ten }); viecThu++; giao();
        }
        const vapMot = () => { mocSach = g.d; if (g.viec?.k === 'sach') g.viec.co = 0; };
        const xe = (o, d) => o.chay && o.z - d < 40 ? o.z + o.chay * (o.z - d) : o.chay ? o.z + o.chay * 40 : o.z;
        function va(o) {
            if (g.mien > 0 || o.vo) return;
            if (g.khien) { g.khien = false; g.mien = 1.1; o.vo = true; bao('khien', { o }); return; }
            if (dua) { o.vo = true; g.choang = 1.05; g.mien = 2.3; g.vuot++; bao('va', { o }); return; }
            if (o.c === 'nhay' && g.ganDuoi <= 0) { o.vo = true; g.ganDuoi = 7; g.mien = .9; g.choang = .16; g.depCho = GIO; vapMot(); bao('vap', { o }); return; }
            g.xong = true; g.ly = 'va'; g.boi = o; bao('chet', { o });
        }
        function depChay(h) {
            // Mẹ chỉ ném sau khi mình vấp, và đợi tới lúc chỗ dép rơi nằm giữa hai dãy chướng ngại: nhảy hay đổi làn đều né được.
            if (g.depCho > 0 && (g.depCho -= h) <= 0) {
                const roi = g.d + g.v * NEM;
                if (g.bay > 0 || g.ganDuoi <= NEM) g.depCho = 0;
                else if (road.hang.some(r => Math.abs(r.z - roi) < g.v * .36)) g.depCho = h; // chưa thoáng, bước sau thử lại
                else { g.depCho = 0; g.dep = { l: g.l, t: NEM }; bao('depnem'); }
            }
            if (!g.dep || (g.dep.t -= h) > 0) return;
            const trung = g.bay <= 0 && g.mien <= 0 && g.t - lucNhay > .2 && Math.abs(g.dep.l * LAN - g.x) < 1.1, l = g.dep.l; // đang nhảy hay vừa chạm đất đều là né được
            g.dep = null;
            if (!trung) { g.neDep++; g.diem += 25; g.ganDuoi = 0; bao('depne', { l }); } // né được dép là mẹ tha luôn
            else if (g.khien) { g.khien = false; g.mien = 1.1; bao('khien', { l }); }
            else { g.ganDuoi = 7; g.mien = .9; g.choang = .16; vapMot(); bao('deptrung', { l }); } // trúng dép chỉ bị mẹ đếm, không bao giờ hết lượt
        }
        function buoc() {
            const h = BUOC; if (g.xong) return; g.t += h;
            for (const k of ['truot', 'mien', 'ganDuoi', 'nam', 'doi', 'mua']) if (g[k] > 0) { g[k] = Math.max(0, g[k] - h); if (!g[k]) bao('het', { c: k }); }
            const dich = tocDo(g.d, dua) * nhanh * (g.bay > 0 ? 1.35 : 1);
            if (g.choang > 0) { g.choang -= h; g.v += ((dua ? 0 : dich * .7) - g.v) * .25; } else g.v += (dich - g.v) * (dua ? .05 : .08);
            g.d += g.v * h; g.diem += g.v * h * (g.doi > 0 ? 2 : 1);
            const muc = g.l * LAN, can = 15.5 * h; g.x += Math.max(-can, Math.min(can, muc - g.x));
            if (g.bay > 0) { g.bay -= h; g.y += (5.6 - g.y) * .07; g.vy = 0; if (g.bay <= 0) { g.bay = 0; g.mien = 1.6; bao('het', { c: 'bay' }); } }
            else if (g.y > 0 || g.vy > 0) {
                g.y += g.vy * h; g.vy -= 36 * h;
                if (g.y <= 0) { g.y = 0; g.vy = 0; bao('dat'); if (cho === 'truot') { g.truot = .62; bao('truot'); } else if (cho === 'nhay') nhay(); cho = null; }
            }
            if (g.y > 0) lucNhay = g.t;
            road.toi(g.d + 130);
            if (!dua) depChay(h);
            if (g.viec) { if (g.viec.k === 'sach') lam('sach', Math.floor(g.d - mocSach) - g.viec.co); if (g.d - g.viec.tu > Math.max(HAN, g.viec.k === 'sach' ? g.viec.can + 500 : 0)) { viecThu++; giao(); bao('doiviec'); } }
            while (hangI < road.hang.length && road.hang[hangI].z < g.d - 12) hangI++;
            for (let i = hangI; i < road.hang.length && road.hang[i].z < g.d + 26; i++) for (const o of road.hang[i].o) {
                const z = xe(o, g.d), xa = Math.abs(z - g.d), ngang = Math.abs(o.l * LAN - g.x);
                if (o.qua) continue;
                if (z < g.d - o.n - .5) { o.qua = true; if (o.c === 'ne' && !o.vo && ngang < LAN * 1.2 && g.t - luiLai < .34 && g.bay <= 0 && lCu === o.l) { g.suyt++; g.diem += 10; bao('suyt', { o }); lam('suyt'); } continue; }
                if (g.bay > 0 || xa > o.n + .3 || ngang > 1.02) continue;
                if (o.c === 'nhay' && g.y > .62) { if (!o.tinh) { o.tinh = true; lam('nhay'); } continue; }
                if (o.c === 'truot' && (g.truot > 0 || g.y > 2.7)) { if (!o.tinh && g.truot > 0) { o.tinh = true; lam('truot'); } continue; }
                if (o.c === 'ne' && g.y > 3.2) continue;
                // Tạt ngang vào hông xe thì dội về làn cũ, không tính là đâm thẳng.
                if (o.c === 'ne' && ngang > .75 && lCu !== g.l && g.t - luiLai < .3 && xa < o.n && g.mien <= 0 && !g.khien) {
                    const ve = lCu; lCu = g.l; g.l = ve; luiLai = -9;
                    if (g.ganDuoi > 0 && !dua) { g.xong = true; g.ly = 'va'; g.boi = o; bao('chet', { o }); return; }
                    g.ganDuoi = 7; g.mien = .35; g.depCho = GIO; vapMot(); bao('quet', { o }); continue;
                }
                va(o); if (g.xong) return;
            }
            while (quaI < road.qua.length && road.qua[quaI].z < g.d - 3) quaI++;
            for (let i = quaI; i < road.qua.length && road.qua[i].z < g.d + 14; i++) {
                const q = road.qua[i]; if (q.an) continue;
                const xa = Math.abs(q.z - g.d), ngang = Math.abs((q.x ?? q.l * LAN) - g.x), cao = Math.abs(q.y - (g.y + (g.truot > 0 ? .5 : 1)));
                if (!(xa < .75 && ngang < 1 && cao < 1.25) && !(g.nam > 0 && q.k === 'xu' && q.z - g.d < 11 && xa < 11 && q.y < 4)) continue;
                q.an = true;
                if (q.k === 'xu') { g.xu += g.mua > 0 ? 2 : 1; g.diem += 2 * (g.doi > 0 ? 2 : 1); bao('xu', { q }); lam('xu'); }
                else if (q.k === 'bao') { g.bao++; g.xu += 10; g.diem += 20; bao('bao', { q }); }
                else {
                    if (q.k === 'namcham') g.nam = 9; else if (q.k === 'hoa2') g.doi = 10; else if (q.k === 'non') g.khien = true; else if (q.k === 'nem') g.nem++;
                    else if (q.k === 'phaobay') { g.bay = 5.2; g.truot = 0; const v = tocDo(g.d) * 1.35; let l = g.l; const r = rng(Math.floor(q.z)); for (let z = g.d + v * .9; z < g.d + v * 4.7; z += 2.1) { if (r() < .16) l = Math.max(-1, Math.min(1, l + (r() < .5 ? -1 : 1))); road.qua.push({ k: 'xu', l, z, y: 6.5 }); } road.qua.sort((a, b) => a.z - b.z); quaI = 0; while (road.qua[quaI].z < g.d - 3) quaI++; }
                    bao('bua', { q });
                }
            }
            if (Math.floor(g.d / KHU) > Math.floor(xaNhat / KHU)) bao('khu', { n: Math.floor(g.d / KHU) }); xaNhat = Math.max(xaNhat, g.d);
            if (dua && g.d >= dua) { g.d = dua; g.xong = true; g.ly = 'dich'; bao('dich'); }
        }
        function nhay() { if (g.bay > 0 || g.xong) return; if (g.y > .02) { if (g.vy < -3 && g.y < 1.1) cho = 'nhay'; return; } g.truot = 0; g.vy = 12.2; g.y = .01; bao('nhay'); }
        function truot() { if (g.bay > 0 || g.xong) return; if (g.y > .02) { g.vy = Math.min(g.vy, -19); cho = 'truot'; return; } g.truot = .62; bao('truot'); }
        function sang(h) { if (g.xong || g.choang > .3) return; const l = Math.max(-1, Math.min(1, g.l + h)); if (l === g.l) { bao('le', { h }); return; } lCu = g.l; g.l = l; luiLai = g.t; bao('sang', { h }); }
        let du = 0;
        Object.assign(g, {
            nhay, cui: truot, sang, xe,
            chay(dt) { du += Math.min(dt, .1); while (du >= BUOC) { du -= BUOC; buoc(); } },
            lay() { const e = ra; ra = []; return e; },
            cuu() { g.xong = false; g.cuuRoi = true; g.mien = 2.6; g.ganDuoi = 0; g.choang = 0; g.v = 8; g.dep = null; g.depCho = 0; for (const h of road.hang) if (h.z > g.d - 5 && h.z < g.d + 22) for (const o of h.o) o.vo = true; }
        });
        return g;
    }
    // Máy chạy: đi theo đường thoáng mà bộ sinh đường đã chừa, thỉnh thoảng hụt.
    function may(g, r, sai = 0) {
        let nhin = null, hut = false, lam = false;
        return () => {
            if (g.xong) return; const v = Math.max(6, g.v), h = g.road.hang.find(h => h.z + Math.max(.5, ...h.o.map(o => o.n)) > g.d - .4); if (!h) return;
            if (h !== nhin) { nhin = h; hut = r() < sai; lam = false; }
            if (g.l !== h.p && Math.abs(g.x - g.l * LAN) < .2 && !hut) g.sang(Math.sign(h.p - g.l));
            const o = h.o.find(o => o.l === h.p); if (!o || hut || lam || o.vo) return; const s = (o.z - g.d) / v;
            if (o.c === 'nhay' && s < .3) { g.nhay(); lam = true; } else if (o.c === 'truot' && s < .26 && g.y <= .02) { g.cui(); lam = true; }
        };
    }
    return { LAN, KHU, NEM, MUA, VIEC, thuTuViec, vat, loai, boi, khu, chuc, chucCua, hoi, loiMe, doiThu, rng, hash, tocDo, duong, tao, may };
})();
if (typeof module !== 'undefined') module.exports = ChayCore;
