// Sói Về Ăn Tết (Ma Sói bản Tết): luật chơi và quản trò. Thuần tính toán, không đụng mạng hay màn hình,
// nên máy chủ (may-chu/soi) và chế độ chơi tập trên máy dùng chung đúng một bộ luật. Thiết kế ở may-chu/soi/THIET-KE.md.
// Trạng thái thật (S) chỉ nằm ở máy chủ. Mỗi người chỉ nhận phần của mình qua xem(S, người).
const SoiCore = (() => {
    const TOI_DA = 16, IT_NHAT = 5;
    // phe: lang (bà con), soi, rieng (thắng một mình). lenh: việc làm ban đêm.
    const VAI = {
        dan: { ten: 'Bà Con', phe: 'lang' },
        soi: { ten: 'Sói', phe: 'soi' },
        non: { ten: 'Sói Đội Nón', phe: 'soi' },
        boi: { ten: 'Thầy Bói', phe: 'lang' },
        neu: { ten: 'Chú Dựng Nêu', phe: 'lang' },
        lang: { ten: 'Bà Lang', phe: 'lang' },
        phao: { ten: 'Anh Đốt Pháo', phe: 'lang' },
        mai: { ten: 'Bà Mối', phe: 'lang' },
        tho: { ten: 'Cụ Thượng Thọ', phe: 'lang' },
        truong: { ten: 'Trưởng Thôn', phe: 'lang' },
        bom: { ten: 'Thằng Bờm', phe: 'rieng' }
    };
    const DAC_BIET = ['boi', 'neu', 'phao', 'lang', 'bom', 'mai', 'non', 'tho', 'truong'];
    const laSoi = vai => VAI[vai]?.phe === 'soi';

    // Giây của từng chặng. Đêm dài đúng bằng nhau dù ai bấm nhanh hay chậm, để không ai đoán được gì qua nhịp.
    const GIO = { chia: 30, dem: 30, dem2: 16, sang: 14, sangYen: 9, bo: 45, bien: 25, phan: 15, xu: 9, phao: 16 };
    const NHANH = { chia: 14, dem: 16, dem2: 10, sang: 9, sangYen: 6, bo: 30, bien: 10, phan: 10, xu: 7, phao: 10 };
    const giayBan = (song, nhanh) => nhanh ? 25 : Math.min(150, 45 + song * 9);

    const soSoi = n => n <= 6 ? 1 : n <= 10 ? 2 : n <= 13 ? 3 : 4;
    /** Bộ vai cho n người. che: 'quen' (tự chọn theo số người), 'moi' (ít vai cho người mới), 'loan' (nhiều vai), 'tuy' (chủ làng tự chọn). */
    function boVai(n, che = 'quen', tuy = null) {
        let soi = soSoi(n), rieng = [];
        if (che === 'moi') rieng = ['boi', 'neu'];
        else if (che === 'loan') rieng = ['boi', 'neu', 'lang', 'phao', 'bom', 'mai', 'tho', 'truong', 'non'];
        else if (che === 'tuy' && tuy) { soi = tuy.soi || soi; rieng = DAC_BIET.filter(v => tuy[v]); }
        else rieng = [['boi', 5], ['neu', 5], ['phao', 6], ['lang', 8], ['bom', 9], ['mai', 10], ['non', 10], ['tho', 11], ['truong', 12]].filter(([, tu]) => n >= tu).map(([v]) => v);
        soi = Math.max(1, Math.min(soi, Math.floor((n - 1) / 2)));
        const bai = [];
        if (rieng.includes('non') && soi >= 1) { bai.push('non'); soi--; }
        while (soi-- > 0) bai.push('soi');
        for (const v of rieng) if (v !== 'non' && bai.length < n) bai.push(v);
        while (bai.length < n) bai.push('dan');
        return bai;
    }

    // ---------- Phòng ----------
    const sach = (chu, dai) => String(chu ?? '').normalize('NFC').replace(/[\u0000-\u001f<>\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, dai);
    const che = chu => chu.replace(/\d[\d .-]{6,}\d/g, '•••'); // số dài (tài khoản, điện thoại) không cho lọt vào làng
    function taoPhong(ma, now) {
        return { ma, tao: now, chu: '', cfg: { che: 'quen', tuy: {}, latBai: true, yen: true, xuNhanh: false, nhanh: false }, ghe: Array(TOI_DA).fill(null), van: null, chat: [], soVan: 0, soTin: 0 };
    }
    const gheCua = (S, u) => S.ghe.findIndex(g => g?.u === u);
    const dangChoi = S => !!S.van && S.van.pha !== 'het';
    const trongVan = (S, i) => !!S.van?.p[i];
    function chonChu(S) { // chủ làng rời hay rớt thì người ngồi ghế nhỏ nhất đang nối lên thay
        const g = gheCua(S, S.chu);
        if (g >= 0 && !S.ghe[g].off) return;
        const moi = S.ghe.find(x => x && !x.off) || S.ghe.find(Boolean);
        S.chu = moi?.u || '';
    }
    function vao(S, u, ten, mat) {
        ten = sach(ten, 20);
        let i = gheCua(S, u);
        if (i >= 0) { S.ghe[i].off = false; if (ten && !trongVan(S, i)) S.ghe[i].n = ten; if (mat !== undefined && !trongVan(S, i)) S.ghe[i].mat = mat & 15; chonChu(S); return { ok: true, i }; }
        if (!ten) return { ok: false, loi: 'ten' };
        // Ghế của người đã rớt mạng khi còn ở phòng chờ (không trong ván) thì nhường được.
        i = S.ghe.findIndex((g, k) => !g && !trongVan(S, k));
        if (i < 0) i = S.ghe.findIndex((g, k) => g?.off && !trongVan(S, k));
        if (i < 0) return { ok: false, loi: 'day' };
        S.ghe[i] = { u, n: ten, mat: (mat || 0) & 15, off: false, v: 0 };
        chonChu(S);
        return { ok: true, i };
    }
    function roi(S, u, now) {
        const i = gheCua(S, u); if (i < 0) return;
        if (dangChoi(S) && trongVan(S, i)) { S.ghe[i].off = true; S.ghe[i].v = 0; } // đang dở ván thì giữ ghế để vào lại
        else S.ghe[i] = null;
        chonChu(S);
        xetLai(S, now);
    }
    function rot(S, u, now) { const i = gheCua(S, u); if (i < 0) return; S.ghe[i].off = true; S.ghe[i].v = 0; chonChu(S); xetLai(S, now); }
    /** Người đang được chờ đã rớt mạng thì cả làng khỏi ngồi đợi hết giờ. Đêm thì giữ nguyên giờ, để không ai đoán được gì. */
    function xetLai(S, now) {
        const v = S.van;
        if (!v || v.pha === 'het' || now === undefined) return;
        const con = k => !S.ghe[k]?.off, rut = ms => { v.het = Math.min(v.het, now + ms); };
        if (v.pha === 'bien' || v.pha === 'phao') { if (!con(v.pha === 'bien' ? v.bi : v.cho[0])) rut(8000); return; } // chừa vài giây cho người ta vào lại
        const song = conSong(S).filter(con);
        if (!song.length) return;
        if (v.pha === 'chia' && sanDu(S, conSong(S))) rut(1500);
        else if (v.pha === 'ban' && song.filter(k => v.san[k]).length >= Math.ceil(song.length * .66)) rut(1500);
        else if (v.pha === 'bo' && song.every(k => k in v.bo)) rut(4000);
        else if (v.pha === 'phan' && song.every(k => k === v.bi || k in v.phan)) rut(2500);
    }

    // ---------- Ván ----------
    const nguoiVan = S => Object.keys(S.van.p).map(Number);
    const conSong = S => nguoiVan(S).filter(i => S.van.p[i].song);
    const coVai = (S, vai) => S.van.bai.includes(vai);
    function tron(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    const nhoNhat = (S, i) => S.ghe[i]?.n || 'Người chơi';
    // loi: ông từ đọc câu thứ mấy của loại này. Mỗi loại đi vòng lần lượt (bắt đầu tuỳ ván), nên không đọc một câu hai lần liền.
    function baoTin(S, k, them = {}) { const lan = S.van.lan ||= {}, t = { id: ++S.soTin, k, d: S.van.d, loi: Math.floor(S.van.hat * 12) + (lan[k] = (lan[k] || 0) + 1), ...them }; S.van.tin.push(t); if (S.van.tin.length > 40) S.van.tin.shift(); return t; }
    function chang(S, pha, giay, now) { const v = S.van; v.pha = pha; v.tu = now; v.het = now + giay * 1000; v.san = {}; }
    const gio = S => S.cfg.nhanh ? NHANH : GIO;

    function batDau(S, now, rnd) {
        const ai = S.ghe.map((g, i) => g && !g.off ? i : -1).filter(i => i >= 0);
        if (ai.length < IT_NHAT) return { ok: false, loi: 'it' };
        S.ghe.forEach((g, i) => { if (g?.off) S.ghe[i] = null; });
        const bai = boVai(ai.length, S.cfg.che, S.cfg.tuy), chia = tron(bai.slice(), rnd);
        S.soVan++; S.chat = [];
        S.van = { d: 0, pha: 'chia', tu: now, het: 0, hat: rnd(), bai, p: {}, doi: null, neuTruoc: -1, thuoc: { cuu: 1, doc: 1 }, soiChon: -1, bo: {}, phan: {}, bi: -1, san: {}, tin: [], cho: [], sau: '', thang: null, so: [], log: [] };
        ai.forEach((i, k) => { S.van.p[i] = { vai: chia[k], song: true, lat: false, chon: -1, chon2: -1, ghi: [], nghi: -1, so: 1, thien: false, doan: [], banh: 0, ra: null, mang: chia[k] === 'tho' ? 1 : 0, truong: false, diemMat: 0, duocTin: 0, biNghi: 0 }; });
        chang(S, 'chia', gio(S).chia, now);
        baoTin(S, 'mo', { n: ai.length, soi: bai.filter(laSoi).length });
        return { ok: true };
    }

    // Đêm: mọi người cùng chọn một người, việc chọn ấy nghĩa là gì tuỳ vai. Màn hình và thời gian như nhau.
    function batDem(S, now) {
        const v = S.van; v.d++; v.soiChon = -1; v.bo = {}; v.phan = {}; v.bi = -1; v.nghi = {};
        for (const i of nguoiVan(S)) { const p = v.p[i]; p.chon = -1; p.chon2 = -1; }
        chang(S, 'dem', gio(S).dem, now);
        baoTin(S, 'dem');
    }
    const viecDem = (S, i) => { // việc của ghế i trong chặng hiện tại
        const v = S.van, p = v.p[i];
        if (!p?.song) return null;
        if (v.pha === 'dem') {
            if (laSoi(p.vai)) return 'can';
            if (p.vai === 'boi') return 'boi';
            if (p.vai === 'neu') return 'neu';
            if (p.vai === 'mai' && v.d === 1 && !v.doi) return 'doi';
            return 'nghi';
        }
        if (v.pha === 'dem2') return p.vai === 'lang' ? 'thuoc' : 'tin';
        return null;
    };
    /** Ai được chọn ai trong đêm. */
    function chonDuoc(S, i, x) {
        const v = S.van, q = v.p[x], viec = viecDem(S, i);
        if (!q?.song) return false;
        if (viec === 'can') return !laSoi(q.vai);
        if (viec === 'boi' || viec === 'nghi' || viec === 'tin') return x !== i;
        if (viec === 'neu') return x !== v.neuTruoc;
        if (viec === 'doi' || viec === 'thuoc') return true;
        return false;
    }
    function chotSoi(S, rnd) { // cả bầy chọn ai nhiều nhất; bằng phiếu thì bốc thăm; không ai chọn thì sói đi bừa để làng khỏi đứng im
        const v = S.van, dem = {};
        const bay = conSong(S).filter(i => laSoi(v.p[i].vai));
        if (!bay.length) return -1;
        for (const i of bay) { const x = v.p[i].chon; if (x >= 0 && v.p[x]?.song && !laSoi(v.p[x].vai)) dem[x] = (dem[x] || 0) + 1; }
        let nhat = Object.keys(dem).map(Number);
        if (nhat.length) { const cao = Math.max(...nhat.map(x => dem[x])); nhat = nhat.filter(x => dem[x] === cao); }
        else nhat = conSong(S).filter(i => !laSoi(v.p[i].vai));
        return nhat.length ? nhat[Math.floor(rnd() * nhat.length)] : -1;
    }
    function hetDem1(S, now, rnd) {
        const v = S.van;
        v.soiChon = v.d === 1 && S.cfg.yen ? -1 : chotSoi(S, rnd);
        for (const i of conSong(S)) {
            const p = v.p[i];
            if (viecDem(S, i) === 'nghi' && p.chon >= 0 && laSoi(v.p[p.chon]?.vai)) p.diemMat++;
        }
        const mai = conSong(S).find(i => v.p[i].vai === 'mai');
        if (v.d === 1 && mai !== undefined && !v.doi) {
            let a = v.p[mai].chon, b = v.p[mai].chon2;
            if (a >= 0 && b >= 0 && a !== b) v.doi = [a, b];
            else { const hai = tron(conSong(S).slice(), rnd).slice(0, 2); if (a >= 0) { hai[0] = a; if (hai[1] === a) hai[1] = conSong(S).find(x => x !== a); } v.doi = hai; }
        }
        if (coVai(S, 'lang')) { // chặng Bà Lang luôn có khi làng có vai này, kể cả bà đã rời làng hay hết thuốc
            for (const i of conSong(S)) { const p = v.p[i]; if (p.vai !== 'lang') { p.chonDem = p.chon; p.chon = -1; } else p.chonDem = -1; if (p.vai === 'lang') p.chon = -1; }
            chang(S, 'dem2', gio(S).dem2, now);
            const lang = conSong(S).find(i => v.p[i].vai === 'lang');
            if (lang !== undefined && v.soiChon >= 0 && v.thuoc.cuu) v.p[lang].ghi.push({ d: v.d, k: 'can', x: v.soiChon });
            baoTin(S, 'lang');
        } else { for (const i of conSong(S)) v.p[i].chonDem = v.p[i].chon; hetDem(S, now, rnd); }
    }
    function hetDem(S, now, rnd) {
        const v = S.van, song = conSong(S), chet = [];
        const chonCua = i => v.p[i].chonDem ?? -1;
        const neu = song.find(i => v.p[i].vai === 'neu');
        let dung = -1;
        if (neu !== undefined) { dung = chonCua(neu); if (dung >= 0 && dung === v.neuTruoc) dung = -1; }
        v.neuTruoc = dung;
        const lang = song.find(i => v.p[i].vai === 'lang');
        let cuu = false, doc = -1;
        if (lang !== undefined && v.pha === 'dem2') {
            const p = v.p[lang];
            if (p.cuu && v.thuoc.cuu && v.soiChon >= 0) { cuu = true; v.thuoc.cuu = 0; }
            else if (p.chon >= 0 && v.thuoc.doc && v.p[p.chon]?.song && p.chon !== lang) { doc = p.chon; v.thuoc.doc = 0; }
        }
        const x = v.soiChon;
        let cuDo = false;
        if (x >= 0 && x !== dung && !cuu) { if (v.p[x].mang > 0) { v.p[x].mang = 0; cuDo = true; } else chet.push([x, 'soi']); }
        if (doc >= 0 && !chet.some(c => c[0] === doc)) chet.push([doc, 'thuoc']);
        // Mỗi người còn sống nhận đúng một lá thư đêm, để nhìn ai cũng như ai.
        for (const i of song) {
            const p = v.p[i];
            let thu = { d: v.d, k: 'mo', c: Math.floor(rnd() * 24) };
            if (p.vai === 'boi') { const y = chonCua(i); if (y >= 0) thu = { d: v.d, k: 'boi', x: y, soi: v.p[y].vai === 'soi' }; }
            else if (laSoi(p.vai)) thu = { d: v.d, k: 'soi', x };
            else if (p.vai === 'neu' && dung >= 0) thu = { d: v.d, k: 'neu', x: dung };
            else if (p.vai === 'tho' && cuDo) thu = { d: v.d, k: 'cu' };
            else if (p.vai === 'lang') thu = { d: v.d, k: 'thuoc', cuu: cuu ? x : -1, doc };
            if (v.doi && v.d === 1 && v.doi.includes(i)) p.ghi.push({ d: v.d, k: 'doi', x: v.doi.find(y => y !== i) });
            p.ghi.push(thu);
            p.cuu = false;
        }
        const ra = loaiNguoi(S, chet), ds = ra.map(c => c[0]).sort((a, b) => a - b); // xếp theo ghế, thứ tự không mách ai chết vì gì
        v.so = ds.slice(); // những người được viết sớ để lại
        v.log.push({ d: v.d, k: 'dem', ra: ds, can: x, dung, cuu, doc });
        chang(S, 'sang', ra.length ? gio(S).sang : gio(S).sangYen, now);
        baoTin(S, ra.length ? 'sang' : 'yen', { ra: ds });
        if (!v.sau) v.sau = 'ban';
    }
    /** Cho rời làng, kéo theo người thương. Trả về danh sách [ghế, cách] thật sự rời. */
    function loaiNguoi(S, ds) {
        const v = S.van, ra = [], hang = ds.slice();
        while (hang.length) {
            const [i, cach] = hang.shift(), p = v.p[i];
            if (!p?.song) continue;
            p.song = false; p.ra = { d: v.d, cach }; ra.push([i, cach]);
            if (S.cfg.latBai) p.lat = true;
            if (p.vai === 'phao') v.cho.push(i);
            if (v.doi?.includes(i)) { const y = v.doi.find(k => k !== i); if (v.p[y]?.song) hang.push([y, 'doi']); }
        }
        return ra;
    }

    function thangChua(S) {
        const v = S.van, song = conSong(S), soi = song.filter(i => laSoi(v.p[i].vai)).length;
        // Đôi uyên ương khác phe còn đúng hai đứa thì hai đứa thắng.
        if (v.doi && song.length <= 2 && v.doi.every(i => v.p[i].song) && laSoi(v.p[v.doi[0]].vai) !== laSoi(v.p[v.doi[1]].vai)) return 'doi';
        if (!soi) return 'lang';
        if (soi >= song.length - soi) return 'soi';
        return '';
    }
    function ketThuc(S, phe, now) {
        const v = S.van;
        const ai = nguoiVan(S).filter(i => phe === 'doi' ? v.doi.includes(i) : VAI[v.p[i].vai].phe === phe);
        for (const i of nguoiVan(S)) v.p[i].lat = true;
        v.thang = { phe, ai, giai: traoGiai(S) };
        chang(S, 'het', 0, now); v.het = 0;
        baoTin(S, 'het', { phe });
    }
    function traoGiai(S) { // chuyện cuối ván cho ai cũng có cái để khoe
        const v = S.van, ds = nguoiVan(S), giai = [];
        const nhat = (ten, loc, diem) => { const c = ds.filter(loc).filter(i => diem(i) > 0); if (!c.length) return; const cao = Math.max(...c.map(diem)); giai.push({ ten, ai: c.filter(i => diem(i) === cao).slice(0, 3), diem: cao }); };
        const soi = ds.filter(i => laSoi(v.p[i].vai));
        nhat('mat', i => !laSoi(v.p[i].vai), i => v.p[i].diemMat);
        nhat('tin', () => true, i => v.p[i].duocTin);
        nhat('tao', i => !v.p[i].song, i => v.p[i].doan.filter(x => soi.includes(x)).length);
        nhat('banh', () => true, i => v.p[i].banh);
        if (soi.length) { const it = Math.min(...soi.map(i => v.p[i].biNghi)); giai.push({ ten: 'dien', ai: soi.filter(i => v.p[i].biNghi === it).slice(0, 3), diem: it }); }
        return giai;
    }

    // Sau mỗi lần có người rời làng: còn pháo chưa đốt thì đốt trước, rồi mới xét thắng thua, rồi đi tiếp.
    function diTiep(S, now) {
        const v = S.van;
        if (v.cho.length) { v.p[v.cho[0]].chon = -1; chang(S, 'phao', gio(S).phao, now); baoTin(S, 'phao', { ai: v.cho[0] }); return; }
        const phe = thangChua(S);
        if (phe) return ketThuc(S, phe, now);
        const sau = v.sau; v.sau = '';
        if (sau === 'ban') batBan(S, now); else batDem(S, now);
    }
    function batBan(S, now) {
        const v = S.van; v.bo = {}; v.phan = {}; v.bi = -1; v.nghi = {};
        for (const i of nguoiVan(S)) v.p[i].nghi = -1;
        chang(S, 'ban', giayBan(conSong(S).length, S.cfg.nhanh), now);
        baoTin(S, 'ban');
    }
    function batBo(S, now) { S.van.bo = {}; chang(S, 'bo', gio(S).bo, now); baoTin(S, 'bo'); }
    const nang = (S, i) => S.van.p[i].truong ? 2 : 1;
    function demPhieu(S) {
        const dem = {};
        for (const [g, x] of Object.entries(S.van.bo)) { const i = Number(g); dem[x] = (dem[x] || 0) + (S.van.p[i].song ? nang(S, i) : 1); }
        return dem;
    }
    function hetBo(S, now) {
        const v = S.van, dem = demPhieu(S);
        for (const g of Object.keys(v.bo)) { const p = v.p[g]; if (!p.song) p.so = 0; } // phiếu sớ của Táo dùng một lần
        const xep = Object.entries(dem).map(([x, n]) => [Number(x), n]).filter(([x]) => x >= 0).sort((a, b) => b[1] - a[1]);
        const bi = xep.length && xep[0][1] > (xep[1]?.[1] || 0) && xep[0][1] > (dem[-1] || 0) ? xep[0][0] : -1;
        v.log.push({ d: v.d, k: 'bo', bo: { ...v.bo }, bi });
        if (bi < 0) { chang(S, 'xu', gio(S).xu, now); v.sau = 'dem'; baoTin(S, 'hoa'); return; }
        v.bi = bi;
        if (S.cfg.xuNhanh) return duoi(S, now);
        chang(S, 'bien', gio(S).bien, now); baoTin(S, 'bien', { ai: bi });
    }
    function duoi(S, now) {
        const v = S.van, i = v.bi, p = v.p[i];
        const ra = loaiNguoi(S, [[i, 'bo']]);
        v.so = [];
        chang(S, 'xu', gio(S).xu, now); v.sau = 'dem';
        const bom = p.vai === 'bom';
        if (bom) { p.thangRieng = true; p.lat = true; }
        baoTin(S, 'duoi', { ra: ra.map(c => c[0]), bom });
    }
    function hetPhan(S, now) {
        const v = S.van, phieu = Object.values(v.phan), d = phieu.filter(x => x).length;
        if (d > phieu.length - d) return duoi(S, now);
        v.bi = -1; chang(S, 'xu', gio(S).xu, now); v.sau = 'dem'; baoTin(S, 'tha');
    }

    /** Hết giờ một chặng. */
    function den(S, now, rnd = Math.random) {
        const v = S.van;
        if (!v || v.pha === 'het' || now < v.het) return false;
        if (v.pha === 'chia') batDem(S, now);
        else if (v.pha === 'dem') hetDem1(S, now, rnd);
        else if (v.pha === 'dem2') hetDem(S, now, rnd);
        else if (v.pha === 'sang' || v.pha === 'xu') diTiep(S, now);
        else if (v.pha === 'ban') batBo(S, now);
        else if (v.pha === 'bo') hetBo(S, now);
        else if (v.pha === 'bien') { v.phan = {}; chang(S, 'phan', gio(S).phan, now); baoTin(S, 'phan', { ai: v.bi }); }
        else if (v.pha === 'phan') hetPhan(S, now);
        else if (v.pha === 'phao') { const i = v.cho.shift(), y = v.p[i].chon; const ra = y >= 0 && v.p[y]?.song ? loaiNguoi(S, [[y, 'phao']]) : []; baoTin(S, ra.length ? 'no' : 'xit', { ai: i, ra: ra.map(c => c[0]) }); if (ra.length) { chang(S, 'xu', gio(S).xu, now); if (!v.sau) v.sau = 'dem'; } else diTiep(S, now); }
        xetLai(S, now);
        return true;
    }
    const han = S => S.van && S.van.pha !== 'het' ? S.van.het : 0;

    // ---------- Người chơi làm gì ----------
    const sanDu = (S, ds) => ds.every(i => S.van.san[i] || S.ghe[i]?.off);
    function ghiChat(S, k, i, chu) {
        const t = { id: ++S.soTin, k, g: i, n: nhoNhat(S, i), s: chu, d: S.van?.d || 0 };
        S.chat.push(t); if (S.chat.length > 90) S.chat.shift();
        return t;
    }
    // Đêm không ai gõ chữ (gõ là lộ). Ai cũng có đúng ba câu bấm sẵn giống hệt nhau: sói bấm thì cả bầy đọc,
    // người khác bấm thì thành "nói mớ" chỉ Táo nghe. Nhìn tay, nhìn màn hình đều không biết ai là sói.
    const CAU_DEM = ['Người này nè', 'Đổi người đi', 'Ừ, chốt'];
    function kenhDuoc(S, i) { // kênh chat ghế i được viết lúc này
        const v = S.van, p = v?.p[i];
        if (!v || v.pha === 'het') return 'lang';
        if (!p) return ''; // khách vào giữa ván chỉ xem
        if (!p.song) return 'tao';
        if (v.pha === 'dem' || v.pha === 'dem2') return ''; // đêm chỉ dùng câu bấm sẵn
        return v.pha === 'chia' ? '' : 'lang';
    }
    const docDuoc = (S, i, k) => {
        const v = S.van, p = v?.p[i];
        if (k === 'lang' || !v || v.pha === 'het') return true;
        if (!p) return false;
        if (k === 'soi') return laSoi(p.vai) || (!p.song && p.thien);
        return !p.song; // tao
    };

    function lam(S, u, m, now, rnd = Math.random) {
        const i = gheCua(S, u), ko = loi => ({ ok: false, loi }), ok = () => ({ ok: true });
        if (i < 0) return ko('ghe');
        const v = S.van, p = v?.p[i], x = Number.isInteger(m.x) ? m.x : -1, chuLang = S.chu === u;
        if (m.t === 'mic') { const s = Number.isSafeInteger(m.v) && m.v >= 0 && m.v < 1e9 ? m.v : 0; S.ghe[i].v = s; return ok(); }
        if (m.t === 'chat') {
            let chu = che(sach(m.s, 140));
            const k = kenhDuoc(S, i);
            if (Number.isInteger(m.cau) && v && (v.pha === 'dem' || v.pha === 'dem2') && p?.song) {
                const soi = laSoi(p.vai);
                const cau = CAU_DEM[((m.cau % 3) + 3) % 3];
                return { ok: true, chat: ghiChat(S, soi ? 'soi' : 'tao', i, soi ? cau : cau + ' (nói mớ)') };
            }
            if (!k || !chu) return ko('chat');
            return { ok: true, chat: ghiChat(S, k, i, chu) };
        }
        if (m.t === 'cfg') {
            if (!chuLang || dangChoi(S)) return ko('chu');
            const c = S.cfg;
            if (['quen', 'moi', 'loan', 'tuy'].includes(m.che)) c.che = m.che;
            if (m.tuy && typeof m.tuy === 'object') { c.tuy = {}; for (const k of DAC_BIET) if (m.tuy[k]) c.tuy[k] = 1; if (Number.isInteger(m.tuy.soi)) c.tuy.soi = Math.max(1, Math.min(5, m.tuy.soi)); }
            for (const k of ['latBai', 'yen', 'xuNhanh', 'nhanh']) if (typeof m[k] === 'boolean') c[k] = m[k];
            return ok();
        }
        if (m.t === 'bat') { if (!chuLang) return ko('chu'); if (dangChoi(S)) return ko('dang'); return batDau(S, now, rnd); }
        if (m.t === 'dung') { if (!chuLang || !v || v.pha !== 'het') return ko('chu'); S.van = null; S.chat = []; S.ghe.forEach((g, k) => { if (g?.off) S.ghe[k] = null; }); return ok(); }
        if (!v || !p || v.pha === 'het') return ko('van');
        const pha = v.pha;

        if (m.t === 'san') { // "Nhớ rồi" lúc xem vai, "Bỏ phiếu thôi" lúc bàn
            if (!p.song || (pha !== 'chia' && pha !== 'ban' && pha !== 'bien')) return ko('pha');
            if (pha === 'bien') { if (i !== v.bi) return ko('pha'); v.het = now; den(S, now, rnd); return ok(); }
            v.san[i] = true;
            const song = conSong(S);
            if (pha === 'chia' && sanDu(S, song)) { v.het = now; den(S, now, rnd); }
            else if (pha === 'ban' && song.filter(k => v.san[k]).length >= Math.ceil(song.filter(k => !S.ghe[k]?.off).length * .66)) { v.het = now; den(S, now, rnd); }
            return ok();
        }
        if (m.t === 'chon') { // ban đêm
            if (pha === 'phao') { if (v.cho[0] !== i || !(x === -1 || v.p[x]?.song)) return ko('pha'); p.chon = x; v.het = Math.min(v.het, now + 1200); return ok(); }
            const viec = viecDem(S, i);
            if (!viec) return ko('pha');
            if (viec === 'doi') {
                const y = Number.isInteger(m.y) ? m.y : -1;
                if (x >= 0 && !chonDuoc(S, i, x) || y >= 0 && (!chonDuoc(S, i, y) || y === x)) return ko('chon');
                p.chon = x; p.chon2 = y; return ok();
            }
            if (x !== -1 && !chonDuoc(S, i, x)) return ko('chon');
            if (viec === 'thuoc') { if (m.cuu) { if (!v.thuoc.cuu || v.soiChon < 0) return ko('chon'); p.cuu = true; p.chon = -1; } else { if (x >= 0 && (!v.thuoc.doc || x === i)) return ko('chon'); p.cuu = false; p.chon = x; } return ok(); }
            if (viec === 'tin' && x >= 0 && p.tinDem !== v.d) { p.tinDem = v.d; v.p[x].duocTin++; }
            p.chon = x; return ok();
        }
        if (m.t === 'nghi') { // chỉ tay giữa làng, ai cũng thấy
            if (pha !== 'ban' || !p.song || !(x === -1 || v.p[x]?.song && x !== i)) return ko('pha');
            if (x >= 0 && p.nghi !== x) v.p[x].biNghi++;
            p.nghi = x; return ok();
        }
        if (m.t === 'bo') {
            if (pha !== 'bo' || !(x === -1 || v.p[x]?.song && x !== i)) return ko('pha');
            if (!p.song && (!p.so || p.thien)) return ko('so');
            v.bo[i] = x;
            const cho = conSong(S).filter(k => !S.ghe[k]?.off);
            if (cho.every(k => k in v.bo)) v.het = Math.min(v.het, now + 4000); // ai cũng bỏ rồi: còn 4 giây đổi ý
            return ok();
        }
        if (m.t === 'phan') {
            if (pha !== 'phan' || !p.song || i === v.bi) return ko('pha');
            v.phan[i] = !!m.duoi;
            if (conSong(S).filter(k => k !== v.bi && !S.ghe[k]?.off).every(k => k in v.phan)) v.het = Math.min(v.het, now + 2500);
            return ok();
        }
        if (m.t === 'go') { if (p.vai !== 'truong' || !p.song || p.truong || (pha !== 'ban' && pha !== 'bo')) return ko('pha'); p.truong = true; p.lat = true; baoTin(S, 'go', { ai: i }); return ok(); }
        // ----- Táo (người đã rời làng) -----
        if (p.song) return ko('song');
        if (m.t === 'so') { // lá sớ để lại: một lần, ngay sau đêm mình rời làng, trước khi được mở thiên nhãn
            if (pha !== 'sang' || !v.so.includes(i) || p.daSo || p.thien || !v.p[x]?.song) return ko('so');
            p.daSo = true; baoTin(S, 'so', { ai: i, x }); return ok();
        }
        if (m.t === 'thien') { if (pha === 'sang' && v.so.includes(i) && !p.daSo) return ko('so'); p.thien = true; p.so = 0; delete v.bo[i]; return ok(); }
        if (m.t === 'doan') { if (p.thien) return ko('thien'); if (!v.p[x]) return ko('chon'); const k = p.doan.indexOf(x); if (k >= 0) p.doan.splice(k, 1); else { p.doan.push(x); if (p.doan.length > v.bai.filter(laSoi).length) p.doan.shift(); } return ok(); }
        if (m.t === 'banh') { p.banh = Math.min(999, p.banh + Math.max(1, Math.min(10, m.n | 0))); return ok(); }
        return ko('la');
    }

    // ---------- Phần mỗi người được thấy ----------
    function xem(S, u, now) {
        const i = gheCua(S, u), v = S.van, p = v?.p[i];
        const cuoi = !v || v.pha === 'het', thien = !!p && !p.song && p.thien, soiXem = !!p && laSoi(p.vai);
        const ghe = S.ghe.map((g, k) => {
            const q = v?.p[k];
            if (!g && !q) return null;
            const o = { n: g?.n || 'Đã về', mat: g?.mat || 0, off: g ? g.off : true, v: g?.v || 0 };
            if (q) {
                o.choi = true; o.song = q.song;
                if (!q.song) o.ra = cuoi || thien ? q.ra : { d: q.ra.d }; // cách rời làng chỉ lộ khi tàn cuộc
                if (q.lat || cuoi || thien || k === i) o.vai = q.vai;
                else if (soiXem && laSoi(q.vai)) o.vai = q.vai; // bầy sói biết nhau
                if (q.lat || cuoi) o.lat = true; // thẻ đã lật cho cả làng
                if (q.truong) o.truong = true;
                if (q.thangRieng) o.thangRieng = true;
            }
            return o;
        });
        const o = { ma: S.ma, toi: i, chu: gheCua(S, S.chu), ghe, cfg: S.cfg, gio: now, chat: S.chat.filter(t => i >= 0 && docDuoc(S, i, t.k)).slice(-50) };
        if (!v) { o.pha = 'cho'; return o; }
        Object.assign(o, { pha: v.pha, d: v.d, tu: v.tu, het: v.het, bai: v.bai.slice().sort(), tin: v.tin.slice(-8), bi: v.bi, soVan: S.soVan, san: Object.keys(v.san).map(Number) });
        if (v.pha === 'ban') o.nghi = Object.fromEntries(nguoiVan(S).filter(k => v.p[k].song && v.p[k].nghi >= 0).map(k => [k, v.p[k].nghi]));
        if (['bo', 'bien', 'phan', 'xu'].includes(v.pha)) o.bo = v.bo;
        if (v.pha === 'phan') o.daPhan = Object.keys(v.phan).map(Number);
        if (v.pha === 'xu') o.phan = v.phan;
        if (v.pha === 'phao') o.phaoAi = v.cho[0];
        if (v.pha === 'het') Object.assign(o, { thang: v.thang, nhatKy: v.log, doi: v.doi, banh: nguoiVan(S).reduce((t, k) => t + v.p[k].banh, 0) });
        if (p) {
            const me = { vai: p.vai, song: p.song, ghi: p.ghi, chon: p.chon, chon2: p.chon2, viec: viecDem(S, i), kenh: kenhDuoc(S, i), cuu: !!p.cuu };
            if (me.viec) me.duoc = ghe.map((_, k) => k).filter(k => chonDuoc(S, i, k));
            if (laSoi(p.vai)) {
                me.bay = nguoiVan(S).filter(k => laSoi(v.p[k].vai));
                if (v.pha === 'dem' && p.song) me.bayChon = Object.fromEntries(me.bay.filter(k => v.p[k].song && v.p[k].chon >= 0).map(k => [k, v.p[k].chon]));
            }
            if (p.vai === 'lang') { me.thuoc = v.thuoc; if (v.pha === 'dem2' && p.song && v.thuoc.cuu) me.can = v.soiChon; }
            if (v.doi?.includes(i) && (v.d > 1 || v.pha !== 'dem')) me.thuong = v.doi.find(k => k !== i);
            if (v.pha === 'phao' && v.cho[0] === i) me.duoc = conSong(S);
            if (!p.song) {
                Object.assign(me, { so: p.so, thien: p.thien, doan: p.doan, banh: p.banh, vietSo: v.pha === 'sang' && v.so.includes(i) && !p.daSo && !p.thien });
                me.banhChung = nguoiVan(S).reduce((t, k) => t + (v.p[k].song ? 0 : v.p[k].banh), 0);
                if (thien) me.dem = { soiChon: v.soiChon, chon: Object.fromEntries(conSong(S).filter(k => v.p[k].chon >= 0 && (laSoi(v.p[k].vai) || ['boi', 'neu', 'lang', 'mai'].includes(v.p[k].vai))).map(k => [k, v.p[k].chon])), doi: v.doi };
            }
            o.me = me;
        }
        return o;
    }

    return { TOI_DA, IT_NHAT, VAI, DAC_BIET, GIO, CAU_DEM, laSoi, boVai, soSoi, taoPhong, vao, roi, rot, lam, den, han, xem, gheCua, sach };
})();
if (typeof module !== 'undefined') module.exports = SoiCore;
