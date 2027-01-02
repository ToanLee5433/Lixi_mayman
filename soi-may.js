// Bà con máy của Sói Về Ăn Tết. Mỗi "cái đầu" chỉ nhận đúng phần mà người ngồi ghế đó được thấy (SoiCore.xem),
// nên không thể nhìn trộm vai. Dùng cho làng tập, và cho máy chơi thử hàng trăm ván để cân bộ vai.
const SoiMay = (() => {
    const C = typeof SoiCore !== 'undefined' ? SoiCore : require('./soi-core.js');
    const MOT = new Set(['boi', 'neu', 'phao', 'lang', 'hang', 'mut', 'canh', 'ruou', 'tuan', 'tho', 'truong', 'mai']); // mỗi vai một người: hai người cùng nhận là có kẻ dối
    const soi = vai => C.laSoi(vai);
    const boc = (a, rnd) => a[Math.floor(rnd() * a.length)];
    const cao = (ds, diem, rnd, nhieu = 0) => { let tot = -Infinity, chon; for (const k of ds) { const d = diem(k) + rnd() * nhieu; if (d > tot) { tot = d; chon = k; } } return chon; };

    const taoDau = () => ({ khai: {}, ngo: {} });

    /** Đọc bàn cờ: ai đáng ngờ (ngo), ai chắc là sói hay không (biet), ai đang được làng tin. */
    function doc(o, dau, rnd) {
        const toi = o.toi, me = o.me, song = [], ngo = {}, biet = {};
        o.ghe.forEach((g, k) => { if (!g?.choi) return; if (g.song) song.push(k); ngo[k] = (dau.ngo[k] ||= rnd() * 14 - 7); if (g.vai && k !== toi) biet[k] = soi(g.vai); });
        const cong = (k, n) => { if (k in ngo) ngo[k] += n; };
        const toiSoi = soi(me.vai);
        // Chuyện riêng của mình.
        if (!toiSoi) for (const g of me.ghi) {
            if (g.k === 'boi') biet[g.x] = g.soi;
            else if (g.k === 'mut') { const a = biet[g.x], b = biet[g.y]; if (!g.cung) { cong(g.x, 10); cong(g.y, 10); } if (a !== undefined) cong(g.y, (a === g.cung) ? 45 : -30); if (b !== undefined) cong(g.x, (b === g.cung) ? 45 : -30); }
            else if (g.k === 'hang') for (const k of g.ai) cong(k, g.n === 0 ? -25 : g.n >= g.ai.length ? 45 : 18);
            else if (g.k === 'canh') { const chet = o.soLang.some(l => l.k === 'dem' && l.d === g.d && l.ra.includes(g.x)); for (const k of g.ai) cong(k, chet ? 55 : 8); }
        }
        // Lời nhận vai giữa làng.
        const theoVai = {};
        for (const c of o.khai) if (MOT.has(c.vai)) (theoVai[c.vai] ||= new Set()).add(c.g);
        const tin = {};
        const lo = {}; // quẻ nào đã được thẻ lật chứng thực hay vạch trần
        for (const k of o.khai) if (k.vai === 'boi' && k.x >= 0 && o.ghe[k.x]?.vai) lo[k.g] = soi(o.ghe[k.x].vai) === k.kq || (o.ghe[k.x].vai === 'non' && !k.kq) ? (lo[k.g] ?? 1.2) : -.6;
        for (const c of o.khai) {
            let w = tin[c.g];
            if (w === undefined) {
                w = (theoVai[c.vai]?.size || 0) > 1 ? .45 : 1;
                if (biet[c.g] === true) w = -.5;
                else if (MOT.has(c.vai) && c.vai === me.vai && c.g !== toi) { w = -.6; biet[c.g] = true; } // nhận đúng vai của mình là nói dối
                if (lo[c.g] !== undefined) w = lo[c.g] < 0 ? lo[c.g] : Math.max(w, lo[c.g]); // quẻ trước đã lộ đúng sai thì tin theo đó
                tin[c.g] = w;
            }
            if (c.g === toi) continue;
            if (c.vai === 'boi' && c.x >= 0) cong(c.x, (c.kq ? 38 : -18) * w * ((dau.tinAi ||= {})[c.g] ??= rnd() * 1.1)); // người tin nhiều, người tin ít
            else if (c.vai === 'mut' && c.x >= 0 && c.y >= 0) { if (!c.kq) { cong(c.x, 8 * w); cong(c.y, 8 * w); } if (biet[c.x] !== undefined) cong(c.y, (biet[c.x] === c.kq ? 30 : -20) * w); if (biet[c.y] !== undefined) cong(c.x, (biet[c.y] === c.kq ? 30 : -20) * w); }
            else if (c.vai === 'canh' && c.y >= 0) cong(c.y, 26 * w);
            else if (c.x >= 0) cong(c.x, 7 * w);
        }
        for (const [g, w] of Object.entries(tin)) { const k = Number(g); if (k === toi) continue; if (w < 0) cong(k, 45); else if (w < 1) cong(k, 16); else cong(k, -18); }
        // Ai bỏ phiếu cho ai, và người bị đuổi hoá ra là gì.
        for (const l of o.soLang) {
            if (l.k !== 'bo') continue;
            for (const [g, x] of Object.entries(l.bo)) {
                const ai = Number(g);
                if (x === toi && !toiSoi) cong(ai, 6);
                const vai = l.bi >= 0 ? o.ghe[l.bi]?.vai : null;
                if (vai && x === l.bi) cong(ai, soi(vai) ? -7 : vai === 'bom' ? 0 : 3);
                else if (vai && soi(vai) && ai !== l.bi) cong(ai, 3);
            }
        }
        for (const x of Object.values(o.nghi || {})) cong(x, 3);
        for (const [k, s] of Object.entries(biet)) ngo[k] = s ? 200 : Math.min(ngo[k], -70);
        const khaiSong = vai => o.khai.filter(c => c.vai === vai && o.ghe[c.g]?.song && c.g !== toi).map(c => c.g);
        return { toi, me, song, ngo, biet, tin, theoVai, khaiSong };
    }

    /** Những việc nên làm lúc này. Trả về danh sách lệnh, theo đúng thứ tự. */
    function lam(o, dau, rnd = Math.random) {
        const me = o.me; if (!me || o.pha === 'cho' || o.pha === 'het') return [];
        const pha = o.pha, ra = [];
        if (pha === 'chia') return me.song ? [{ t: 'san' }] : [];
        // Đêm mà không có việc thì khỏi nghĩ: đỡ máy yếu khi đo cán cân.
        if ((pha === 'dem' || pha === 'dem2') && me.song && rnd() < .3) ra.push({ t: 'cui', n: 1 + Math.floor(rnd() * 3) }); // thức thì thêm củi nồi bánh
        if ((pha === 'dem' || pha === 'dem2') && (!me.song || !me.duoc?.length)) return ra;
        const t = doc(o, dau, rnd), { toi, song, ngo, biet } = t;
        const khac = song.filter(k => k !== toi), bay = me.bay || [], toiSoi = soi(me.vai);
        const la = khac.filter(k => !toiSoi || !bay.includes(k)); // không phải đồng bọn
        // Làng có người muốn bị đuổi (Bờm, Bà Mất Gà) thì người ta dè dặt hơn: phải nghi thật mới treo.
        const deDat = !toiSoi && (o.bai?.includes('bom') || o.bai?.includes('no'));
        const nghiNhat = (ds = la, nhieu = 14) => cao(ds, k => ngo[k] || 0, rnd, nhieu);
        const tinNhat = (ds = khac) => cao(ds, k => -(ngo[k] || 0), rnd, 14);
        const thayBoi = () => t.khaiSong('boi').filter(k => !bay.includes(k));
        const chonDuoc = ds => ds.filter(k => me.duoc?.includes(k));

        if (pha === 'dem' || pha === 'dem2') {
            const d = me.duoc, v = me.viec;
            let x, y;
            if (v === 'can') {
                const theo = Object.values(me.bayChon || {}).filter(k => d.includes(k));
                const quy = chonDuoc(thayBoi()), lo = chonDuoc([...new Set(o.khai.filter(c => c.vai !== 'dan').map(c => c.g))].filter(k => o.ghe[k]?.song));
                x = theo.length && rnd() < .9 ? theo[0] : quy.length && rnd() < .75 ? boc(quy, rnd) : lo.length && rnd() < .45 ? boc(lo, rnd) : rnd() < .55 ? cao(d, k => -(ngo[k] || 0), rnd, 40) : boc(d, rnd);
            }
            else if (v === 'boi' || v === 'tai') { const chua = d.filter(k => biet[k] === undefined && !me.ghi.some(g => (g.k === 'boi' || g.k === 'tai') && g.x === k)); x = nghiNhat(chua.length ? chua : d, 30); }
            else if (v === 'mut') { x = nghiNhat(d, 30); y = tinNhat(d.filter(k => k !== x)); }
            else if (v === 'neu') { const quy = chonDuoc(thayBoi()); x = quy.length && rnd() < .8 ? boc(quy, rnd) : rnd() < .25 && d.includes(toi) ? toi : tinNhat(d); }
            else if (v === 'canh') { const quy = chonDuoc(thayBoi()); x = quy.length && rnd() < .6 ? boc(quy, rnd) : rnd() < .5 ? tinNhat(d) : boc(d, rnd); }
            else if (v === 'ruou') x = nghiNhat(d, 20);
            else if (v === 'tuan') { x = nghiNhat(d.filter(k => k !== toi), 10); if ((ngo[x] || 0) < 38) x = toi; }
            else if (v === 'ho') { const quy = chonDuoc(thayBoi()); x = quy.length && rnd() < .5 ? boc(quy, rnd) : boc(d, rnd); }
            else if (v === 'dia') { x = boc(d, rnd); y = boc(d.filter(k => k !== x), rnd); }
            else if (v === 'trang') { const dan = d.filter(k => bay.includes(k)); x = dan.length && rnd() < (dan.length > 1 ? .8 : .4) ? boc(dan, rnd) : -1; }
            else if (v === 'doi') { x = boc(d, rnd); y = boc(d.filter(k => k !== x), rnd); }
            else if (v === 'thuoc') {
                const cuu = me.can >= 0 && (me.can === toi || thayBoi().includes(me.can) || rnd() < .45);
                const ai = nghiNhat(d.filter(k => k !== toi && k !== me.can), 8);
                return [...ra, { t: 'chon', cuu, x: me.thuoc.doc && o.d >= 2 && (ngo[ai] || 0) > 48 ? ai : -1 }];
            }
            else if (v === 'nha') { const ds = chonDuoc([...new Set(o.khai.map(c => c.g))]); x = ds.length ? boc(ds, rnd) : boc(d, rnd); }
            else if (v === 'trao') x = rnd() < .6 ? nghiNhat(d, 30) : boc(d, rnd);
            else x = nghiNhat(d, 20);
            if (x === undefined) return ra;
            return [...ra, { t: 'chon', x, ...(y !== undefined ? { y } : {}) }];
        }

        if (pha === 'sang') {
            if (!me.song && me.vietSo) { const x = nghiNhat(khac, 20); if (x !== undefined) ra.push({ t: 'so', x }); }
            return ra;
        }
        if (pha === 'phao') return o.phaoAi === toi ? [{ t: 'chon', x: nghiNhat(la, 10) ?? -1 }] : [];

        // ----- Ban ngày -----
        const daKhai = o.khai.some(c => c.d === o.d && c.g === toi);
        const biTo = o.khai.filter(c => c.vai === 'boi' && c.x === toi && c.kq && o.ghe[c.g]?.song).map(c => c.g);
        const chiTay = o.nghi ? Object.values(o.nghi).filter(x => x === toi).length : 0;
        const khai = (vai, them = {}) => { dau.khai[o.d] = true; dau.vaiKhai = vai; ra.push({ t: 'khai', vai, ...them }); };
        const que = () => me.ghi.filter(g => g.k === 'boi' && o.ghe[g.x]?.song).sort((a, b) => b.soi - a.soi || b.d - a.d)[0];
        const nhanThat = () => {
            if (me.vai === 'boi') { const g = que(); return g ? khai('boi', { x: g.x, kq: g.soi }) : khai('boi'); }
            if (me.vai === 'mut') { const g = me.ghi.filter(g => g.k === 'mut').at(-1); return g ? khai('mut', { x: g.x, y: g.y, kq: g.cung }) : khai('mut'); }
            if (me.vai === 'hang') { const g = me.ghi.filter(g => g.k === 'hang').at(-1); return g ? khai('hang', { kq: g.n }) : khai('hang'); }
            if (me.vai === 'canh') { const g = me.ghi.filter(g => g.k === 'canh').at(-1); return g ? khai('canh', { x: g.x, y: g.ai[0] ?? -1 }) : khai('canh'); }
            const x = nghiNhat(khac, 8);
            khai(C.VAI[me.vai].phe === 'lang' ? me.vai : 'dan', x === undefined ? {} : { x });
        };
        const nhanGia = () => { // sói (hay kẻ phá) giả làm thầy bói
            const toCao = biTo[0] ?? (thayBoi()[0]);
            const x = toCao !== undefined && rnd() < .8 ? toCao : boc(la, rnd);
            if (x !== undefined) khai('boi', { x, kq: true });
        };
        const ep = pha === 'bien' && o.bi === toi; // đang phải phân trần
        const keTrom = me.vai === 'no' && me.muc >= 0 && o.ghe[me.muc]?.song ? me.muc : -1; // người Bà Mất Gà đang nghi
        const doiGa = keTrom >= 0 && o.d >= 2; // từ ngày hai mới tính

        if ((pha === 'ban' || ep) && me.song && o.cam !== toi && !daKhai) {
            if (toiSoi) {
                if (dau.vaiKhai === 'boi') nhanGia();
                else if (biTo.length) { if (rnd() < .85) nhanGia(); else khai('dan'); }
                else if (ep) { if (rnd() < .45) nhanGia(); else khai('dan'); }
                else if (rnd() < (thayBoi().length ? .3 : .08) && !bay.some(k => o.khai.some(c => c.g === k && c.vai === 'boi'))) nhanGia();
            } else if (me.vai === 'bom' || me.hoaBom) { if (rnd() < .08) nhanGia(); }
            else if (keTrom >= 0) { if (doiGa && rnd() < .45) khai('boi', { x: keTrom, kq: true }); }
            else if (C.VAI[me.vai].phe === 'rieng') { if (ep) khai('dan'); }
            else {
                const g = que();
                if (me.vai === 'boi' && (g?.soi && rnd() < .85 || biTo.length || ep || o.khai.some(c => c.vai === 'boi' && c.g !== toi) || o.d >= 3 && rnd() < .6)) nhanThat();
                else if ((me.vai === 'mut' || me.vai === 'canh' || me.vai === 'hang') && (ep || chiTay >= 2 || o.d >= 2 && rnd() < .35)) nhanThat();
                else if (ep || biTo.length) nhanThat();
            }
        }

        if (pha === 'ban') {
            if (!me.song) { if (rnd() < .6) { const y = nghiNhat(khac, 10); if (y !== undefined) ra.push({ t: 'doanDuoi', x: y }); } return ra; }
            const x = doiGa ? keTrom : nghiNhat(la.filter(k => k !== keTrom));
            if (x !== undefined && o.cam !== toi) ra.push({ t: 'nghi', x });
            if (me.vai === 'truong' && !o.matPhep && o.d >= 2 && rnd() < .5) ra.push({ t: 'go' });
            ra.push({ t: 'san' });
        } else if (pha === 'bo') {
            if (!me.song) { if (me.so && !me.thien) ra.push({ t: 'bo', x: nghiNhat(khac, 10) ?? -1 }); return ra; }
            const phieu = {}; for (const x of Object.values(o.bo || {})) if (x >= 0) phieu[x] = (phieu[x] || 0) + 1;
            let x;
            if (doiGa) x = keTrom;
            else if (toiSoi) { const dong = la.filter(k => phieu[k]); x = cao(dong.length ? dong : la, k => (ngo[k] || 0) * .5 + (phieu[k] || 0) * 14 + (thayBoi().includes(k) ? 20 : 0), rnd, 20); if (rnd() < .35) { const ban = bay.filter(k => k !== toi && o.ghe[k]?.song && phieu[k]); if (ban.length) x = ban[0]; } }
            else { x = cao(khac.filter(k => k !== keTrom), k => (ngo[k] || 0) + (phieu[k] || 0) * 3, rnd, 30); if ((ngo[x] || 0) < (deDat ? 24 : 8) && rnd() < (deDat ? .7 : .15)) x = -1; }
            // Bỏ lại thì chỉ chọn trong những người hoà; đôi uyên ương không bỏ phiếu nhau.
            const duoc = k => k !== me.thuong && (!o.boLai || o.boLai.includes(k));
            if (x >= 0 && !duoc(x)) x = cao(khac.filter(duoc), k => (toiSoi && bay.includes(k) ? -200 : ngo[k] || 0) + (phieu[k] || 0) * 3, rnd, 20) ?? -1;
            if (x !== undefined) ra.push({ t: 'bo', x });
        } else if (pha === 'bien') {
            if (ep) ra.push({ t: 'san' });
        } else if (pha === 'phan') {
            if (!me.song || o.bi === toi) return ra;
            let duoi;
            if (toiSoi) duoi = !bay.includes(o.bi) || (ngo[o.bi] > 120 && rnd() < .3);
            else if (keTrom >= 0 && o.bi === keTrom) duoi = doiGa;
            else if (biet[o.bi] !== undefined) duoi = biet[o.bi];
            else { const c = o.khai.filter(c => c.g === o.bi).at(-1), tinDuoc = c && c.vai !== 'dan' && (t.theoVai[c.vai]?.size || 0) === 1 && t.tin[o.bi] > 0; duoi = (ngo[o.bi] || 0) + rnd() * 50 - (tinDuoc ? 34 : 0) > (deDat ? 40 : 16); }
            ra.push({ t: 'phan', duoi: duoi && o.bi !== me.thuong });
        }
        return ra;
    }

    // ---------- Chơi thử cả ván, không hiện gì, để đo cán cân ----------
    const hat = s => () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
    function van(bai, seed, cfg = {}) {
        const n = bai.length, rnd = hat(seed), S = C.taoPhong('MOPHONG', 0), tuy = { soi: 0 };
        S.moPhong = true;
        for (const v of bai) if (v === 'soi') tuy.soi++; else if (v !== 'dan') tuy[v] = 1;
        for (let i = 0; i < n; i++) C.vao(S, 'u' + i, 'n' + i, i);
        S.cfg = { ...S.cfg, che: 'tuy', tuy, latBai: true, yen: true, xuNhanh: false, ...cfg };
        let now = 1000;
        if (!C.lam(S, 'u0', { t: 'bat' }, now, rnd).ok) return null;
        const dau = Array.from({ length: n }, taoDau);
        const mot = () => {
            const thuTu = [...dau.keys()].sort(() => rnd() - .5);
            for (const i of thuTu) { if (S.van.pha === 'het') return; for (const a of lam(C.xem(S, 'u' + i, now), dau[i], rnd)) { if (a.t === 'san' && S.van.pha === 'ban') continue; C.lam(S, 'u' + i, a, now, rnd); } }
        };
        for (let buoc = 0; S.van.pha !== 'het' && buoc < 260; buoc++) {
            const pha = S.van.pha;
            if (pha !== 'chia' && pha !== 'xu') mot();
            if (pha === 'ban') mot(); // vòng hai để người bị tố kịp đáp
            if (S.van.pha !== pha) continue;
            now = Math.max(now, S.van.het); C.den(S, now, rnd);
        }
        const v = S.van;
        return { phe: v.pha === 'het' ? v.thang.phe : 'hoa', d: v.d };
    }
    const BA = ['doi', 'bom', 'no', 'trang', 'ho', 'dia']; // các kiểu thắng không thuộc Làng hay Sói
    const moi = () => ({ van: 0, phe: { lang: 0, soi: 0, doi: 0, bom: 0, no: 0, trang: 0, ho: 0, dia: 0, hoa: 0 }, ngay: 0 });
    function cong(ket, r) { if (!r) return; ket.van++; ket.phe[r.phe]++; ket.ngay += r.d; }
    function thu(bai, soVan = 300, seed = 1) { const ket = moi(); for (let k = 0; k < soVan; k++) cong(ket, van(bai, seed * 7919 + k)); return ket; }
    /** Chơi thử từng đợt nhỏ để máy yếu không bị đứng hình. Trả về hàm dừng. */
    function thuDan(bai, soVan, khiCo, seed = 1) {
        const ket = moi(); let dung = false, k = 0;
        const dot = () => {
            if (dung) return;
            const t0 = Date.now();
            while (k < soVan && Date.now() - t0 < 24) cong(ket, van(bai, seed * 7919 + k++));
            khiCo(ket, k >= soVan);
            if (k < soVan) setTimeout(dot, 16);
        };
        setTimeout(dot, 0);
        return () => { dung = true; };
    }
    // ---------- Tự cân: thử đổi từng chút (thêm bớt sói, thêm bớt một vai) cho tới khi hai phe ngang sức ----------
    const tiLe = k => { const lang = k.phe.lang / k.van * 100, soi = k.phe.soi / k.van * 100; return { lang: Math.round(lang), soi: Math.round(soi), ba: Math.max(0, 100 - Math.round(lang) - Math.round(soi)), van: k.van, rieng: Object.fromEntries(BA.filter(v => k.phe[v]).map(v => [v, Math.round(k.phe[v] / k.van * 100)])) }; };
    const lech = r => Math.abs(r.lang - r.soi) + Math.max(0, r.ba - 20);
    function canTu(bai, { soVan = 70, vong = 6, khiThu, hetGio = 20000 } = {}) {
        const n = bai.length, t0 = Date.now(), nho = {};
        const doi = (b, bo, them) => { const m = b.slice(); const i = m.indexOf(bo); if (i < 0) return null; m[i] = them; return m; };
        const doThu = b => { const khoa = b.slice().sort().join(); if (nho[khoa]) return nho[khoa]; const r = tiLe(thu(b, soVan, 5)); khiThu?.(Object.keys(nho).length + 1); return nho[khoa] = { bai: b, ...r }; };
        let tot = doThu(bai);
        for (let v = 0; v < vong && lech(tot) > 6 && Date.now() - t0 < hetGio; v++) {
            const b = tot.bai, yeuLang = tot.lang > tot.soi, ung = [], co = new Set(b);
            if (yeuLang) { // làng đang mạnh: thêm sức cho sói
                ung.push(doi(b, 'dan', 'soi'));
                for (const vai of ['non', 'trao', 'nha', 'con', 'tai']) if (!co.has(vai)) ung.push(doi(b, 'soi', vai));
                for (const vai of ['boi', 'canh', 'hang', 'lang']) ung.push(doi(b, vai, 'dan'));
            } else { // sói đang mạnh: thêm người cho làng
                ung.push(doi(b, 'soi', 'dan'));
                for (const vai of ['boi', 'neu', 'lang', 'phao', 'hang', 'tuan', 'canh', 'mut']) if (!co.has(vai)) ung.push(doi(b, 'dan', vai));
                for (const vai of ['non', 'trao', 'nha', 'con', 'tai']) ung.push(doi(b, vai, 'soi'));
            }
            const ds = ung.filter(m => m && !C.loiBo(m, n));
            let hon = false;
            for (const m of ds.slice(0, 5)) {
                if (Date.now() - t0 > hetGio) break;
                const r = doThu(m);
                if (lech(r) < lech(tot) - 3) { tot = r; hon = true; break; }
            }
            if (!hon) break;
        }
        return tot;
    }
    return { taoDau, lam, doc, van, moi, cong, thu, thuDan, tiLe, canTu };
})();
if (typeof module !== 'undefined') module.exports = SoiMay;
