// Sói Về Ăn Tết (Ma Sói bản Tết): luật chơi và quản trò. Thuần tính toán, không đụng mạng hay màn hình,
// nên máy chủ (may-chu/soi) và chế độ chơi tập trên máy dùng chung đúng một bộ luật. Thiết kế ở may-chu/soi/THIET-KE.md.
// Trạng thái thật (S) chỉ nằm ở máy chủ. Mỗi người chỉ nhận phần của mình qua xem(S, người).
const SoiCore = (() => {
    const TOI_DA = 16, IT_NHAT = 5;
    // phe: lang (bà con), soi, rieng (phe thứ ba, đạt điều kiện là ván dừng và thắng một mình). bay: đi săn cùng bầy sói. muc: vai dễ hay khó (1 ai cũng chơi được, 3 cần tính). dem2: việc làm ở lượt đêm thứ hai.
    // hai: đêm chọn hai người. diem: ước lượng vai đó nghiêng cán cân về làng (dương) hay sói (âm), chỉ để gợi ý cách sửa bộ vai.
    const VAI = {
        dan: { ten: 'Bà Con', quen: 'Dân làng', phe: 'lang', muc: 1, diem: 1 },
        boi: { ten: 'Thầy Bói', quen: 'Tiên Tri', phe: 'lang', muc: 1, diem: 7 },
        neu: { ten: 'Chú Dựng Nêu', quen: 'Bảo Vệ', phe: 'lang', muc: 1, diem: 4 },
        phao: { ten: 'Anh Đốt Pháo', quen: 'Thợ Săn', phe: 'lang', muc: 1, diem: 3 },
        lang: { ten: 'Bà Lang', quen: 'Phù Thủy', phe: 'lang', muc: 2, diem: 5, dem2: 1 },
        hang: { ten: 'Bác Hàng Xóm', quen: 'Người Gác Gấu', phe: 'lang', muc: 1, diem: 4 },
        mut: { ten: 'Bà Tám Chuyện', quen: 'Thám Tử', phe: 'lang', muc: 2, diem: 4, hai: 1 },
        canh: { ten: 'Bác Canh Bánh', quen: 'Người Rình', phe: 'lang', muc: 2, diem: 4 },
        ruou: { ten: 'Thím Nấu Rượu', quen: 'Người Chặn Lượt', phe: 'lang', muc: 2, diem: 3 },
        tuan: { ten: 'Anh Tuần Đinh', quen: 'Vệ Binh', phe: 'lang', muc: 2, diem: 3 },
        tho: { ten: 'Cụ Thượng Thọ', quen: 'Già Làng', phe: 'lang', muc: 1, diem: 3 },
        truong: { ten: 'Trưởng Thôn', quen: 'Trưởng Làng', phe: 'lang', muc: 2, diem: 2 },
        mai: { ten: 'Bà Mối', quen: 'Thần Tình Yêu', phe: 'lang', muc: 2, diem: -2, hai: 1 },
        soi: { ten: 'Sói', quen: 'Ma Sói', phe: 'soi', muc: 1, diem: -6 },
        non: { ten: 'Sói Đội Nón', quen: 'Sói Ẩn Mình', phe: 'soi', muc: 1, diem: -8 },
        nha: { ten: 'Sói Mạch Nha', quen: 'Sói Bịt Miệng', phe: 'soi', muc: 2, diem: -7, dem2: 1 },
        trao: { ten: 'Sói Vu Oan', quen: 'Sói Gài Tội', phe: 'soi', muc: 2, diem: -8, dem2: 1 },
        con: { ten: 'Sói Con', quen: 'Sói Con', phe: 'soi', muc: 2, diem: -8 },
        tai: { ten: 'Sói Tai Thính', quen: 'Sói Tiên Tri', phe: 'soi', muc: 3, diem: -8, dem2: 1 },
        bom: { ten: 'Thằng Bờm', quen: 'Kẻ Chán Đời', phe: 'rieng', muc: 1, diem: -1 },
        no: { ten: 'Bà Mất Gà', quen: 'Đao Phủ', phe: 'rieng', muc: 2, diem: -2 },
        trang: { ten: 'Sói Ăn Mảnh', quen: 'Sói Trắng', phe: 'rieng', muc: 3, diem: -5, dem2: 1, bay: 1 },
        ho: { ten: 'Hồ Ly Tinh', quen: 'Sát Nhân', phe: 'rieng', muc: 3, diem: -6 },
        dia: { ten: 'Anh Kẹo Kéo', quen: 'Người Thổi Sáo', phe: 'rieng', muc: 3, diem: -4, hai: 1 }
    };
    const DAC_BIET = Object.keys(VAI).filter(v => v !== 'dan' && v !== 'soi'); // mỗi vai đặc biệt tối đa một người
    // Sói theo nghĩa đi săn, bị soi ra sói, bị làng tính là sói: cả bầy và Sói Trắng. Phe thắng thì xem VAI[vai].phe.
    const laSoi = vai => VAI[vai]?.phe === 'soi' || !!VAI[vai]?.bay;
    const uocLuong = bai => bai.reduce((t, v) => t + (VAI[v]?.diem || 0), 0);

    // Giây của từng chặng. Đêm dài đúng bằng nhau dù ai bấm nhanh hay chậm, để không ai đoán được gì qua nhịp.
    const GIO = { chia: 30, dem: 30, dem2: 16, sang: 14, sangYen: 9, bo: 45, bien: 25, phan: 15, xu: 9, phao: 16 };
    // hoCach: mấy đêm Hồ Ly tha một người (1 là đêm nào cũng tha, đổi được để so khi cân).
    const SUC = { hoCach: 1 };
    const NHANH = { chia: 14, dem: 16, dem2: 10, sang: 9, sangYen: 6, bo: 30, bien: 10, phan: 10, xu: 7, phao: 10 };
    // Nhịp mặc định là thong thả: mỗi chuyện đủ lâu để đọc và hiểu trước khi sang chuyện sau.
    const THONG = { chia: 40, dem: 35, dem2: 20, sang: 26, sangYen: 15, bo: 60, bien: 40, phan: 22, xu: 16, phao: 20 };
    const giayBan = (song, nhip) => nhip === 'nhanh' ? 25 : nhip === 'vua' ? Math.min(150, 45 + song * 9) : Math.min(210, 75 + song * 12);

    const soSoi = n => n <= 6 ? 1 : n <= 11 ? 2 : 3; // như luật Thiên Hắc: 2 sói tới 11 người, 3 từ 12 người
    /*BO_VAI*/
    // Bộ vai chọn sẵn cho từng cỡ làng, đã cho máy chơi thử để cân (tools/can-bang-soi.cjs). Số đầu là tổng số sói.
    const BO = {
        moi: { 5: '1 boi phao', 6: '1 boi neu', 7: '2 boi neu lang phao', 8: '2 boi neu phao hang', 9: '2 boi neu phao', 10: '2 boi neu lang phao', 11: '2 boi neu phao tho', 12: '3 boi neu lang phao tho', 13: '3 boi neu phao tho', 14: '3 boi neu lang phao tho', 15: '3 boi neu lang phao tho hang', 16: '3 boi neu lang phao tho truong' },
        quen: { 5: ['1 neu mai'], 6: ['2 boi truong lang'], 7: ['2 trao con boi neu'], 8: ['2 boi canh lang bom'], 9: ['2 boi lang phao non bom tuan'], 10: ['2 nha boi lang mut no'], 11: ['3 boi hang lang mai non trang tho no'], 12: ['3 boi neu lang phao mai hang truong no'], 13: ['3 boi lang phao mai ruou non no trang'], 14: ['3 con boi neu lang hang mai tuan truong non no trang'], 15: ['3 boi truong lang mut mai tuan ruou hang non no trang'], 16: ['3 boi neu lang tho truong ruou tuan non con no trang'] },
        loan: { 5: ['1 mai tuan'], 6: ['1 hang tai'], 7: ['2 boi canh phao bom'], 8: ['2 boi mut neu bom'], 9: ['2 boi lang con tuan bom'], 10: ['2 canh tuan boi non dia'], 11: ['3 tai non hang mut trang'], 12: ['3 non con boi lang mut mai tuan trang'], 13: ['3 non con boi lang mut mai tuan no trang'], 14: ['3 tai nha boi lang hang mai tuan no trang'], 15: ['3 tai non boi lang mut ruou truong trang no'], 16: ['3 non nha trao boi neu lang mut hang tuan canh no trang'] }
    };
    // Số đo của chính các bộ trên: [% làng thắng, % sói thắng, số ván người máy chơi, % ván mỗi phe thứ ba thắng]. Trống là chưa đo.
    const BO_SO = {
        moi: {  },
        quen: {  },
        loan: {  }
    };
    /*HET_BO_VAI*/
    function tachBo(chuoi, n) {
        const [soi, ...vai] = chuoi.split(' '), bai = vai.filter(v => VAI[v]);
        let thuong = Number(soi) - bai.filter(laSoi).length;
        while (thuong-- > 0) bai.unshift('soi');
        while (bai.length < n) bai.push('dan');
        return bai;
    }
    /** Bộ vai chủ làng tự chọn: tuy = { soi: số sói thường, <vai>: 1, ... }. Còn lại là Bà Con. */
    function baiTuy(n, tuy) {
        const bai = [];
        for (let i = 0; i < Math.max(0, Math.min(5, tuy.soi | 0)); i++) bai.push('soi');
        for (const v of DAC_BIET) if (tuy[v]) bai.push(v);
        while (bai.length < n) bai.push('dan');
        return bai;
    }
    /** Bộ vai này chơi được không. Trả về '' hoặc lý do. */
    function loiBo(bai, n) {
        const soi = bai.filter(laSoi).length;
        if (bai.length > n) return `Nhiều vai hơn số người. Bớt ${bai.length - n} vai nhé.`;
        if (!soi) return 'Làng chưa có sói nào.';
        if (bai.includes('trang') && (soi < 2 || n < 8)) return `${VAI.trang.ten} cần làng từ 8 người và có bầy sói để trà trộn.`;
        if (bai.includes('ho') && n < 9) return `${VAI.ho.ten} cần làng từ 9 người.`;
        if (bai.includes('no') && n < 10) return `${VAI.no.ten} cần làng từ 10 người.`;
        if (soi * 2 >= n) return 'Sói đông bằng nửa làng là thắng ngay từ đầu. Bớt sói nhé.';
        return '';
    }
    /** Bộ vai cho n người. che: 'quen', 'moi' (ít vai cho người mới), 'loan' (nhiều vai), 'tuy' (chủ làng tự chọn). */
    function boVai(n, che = 'quen', tuy = null, lan = 0) {
        if (che === 'tuy' && tuy) return baiTuy(n, tuy);
        const m = Math.max(IT_NHAT, Math.min(TOI_DA, n));
        if (che === 'moi') return tachBo(BO.moi[m], n);
        const ds = (BO[che] || BO.quen)[m];
        return tachBo(ds[lan % ds.length], n);
    }

    // ---------- Phòng ----------
    const sach = (chu, dai) => String(chu ?? '').normalize('NFC').replace(/[\u0000-\u001f<>\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, dai);
    const che = chu => chu.replace(/\d[\d .-]{6,}\d/g, '•••'); // số dài (tài khoản, điện thoại) không cho lọt vào làng
    function taoPhong(ma, now) {
        return { ma, tao: now, chu: '', cfg: { che: 'quen', tuy: {}, latBai: true, yen: true, xuNhanh: false, nhip: 'thong', nhanh: false, soTao: false }, ghe: Array(TOI_DA).fill(null), van: null, chat: [], soVan: 0, soTin: 0 };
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
    function baoTin(S, k, them = {}) {
        const lan = S.van.lan ||= {}, t = { id: ++S.soTin, k, d: S.van.d, loi: Math.floor(S.van.hat * 12) + (lan[k] = (lan[k] || 0) + 1), ...them };
        if (S.van.baoPhep && ['duoi', 'sang', 'no'].includes(k)) { t.phep = true; S.van.baoPhep = false; } // Cụ mất vì tay làng: báo một lần
        S.van.tin.push(t); if (S.van.tin.length > 40) S.van.tin.shift(); return t;
    }
    function chang(S, pha, giay, now) { const v = S.van; v.pha = pha; v.tu = now; v.het = now + giay * 1000; v.san = {}; }
    const nhipCua = S => S.cfg.nhanh ? 'nhanh' : S.cfg.nhip || 'thong';
    const gio = S => ({ nhanh: NHANH, vua: GIO }[nhipCua(S)] || THONG);

    function batDau(S, now, rnd) {
        const ai = S.ghe.map((g, i) => g && !g.off ? i : -1).filter(i => i >= 0);
        if (ai.length < IT_NHAT) return { ok: false, loi: 'it' };
        const bai = boVai(ai.length, S.cfg.che, S.cfg.tuy, S.soVan);
        if (loiBo(bai, ai.length)) return { ok: false, loi: 'vai' };
        S.ghe.forEach((g, i) => { if (g?.off) S.ghe[i] = null; });
        const chia = tron(bai.slice(), rnd);
        S.soVan++; S.chat = [];
        S.van = { d: 0, pha: 'chia', matPhep: false, baoPhep: false, boLai: null, tu: now, het: 0, hat: rnd(), bai, p: {}, doi: null, neuTruoc: -1, ruouTruoc: -1, camTruoc: -1, cam: -1, hai: 0, doiLan: {}, moi: {}, khai: [], thuoc: { cuu: 1, doc: 1 }, soiChon: -1, soiChon2: -1, bo: {}, phan: {}, bi: -1, san: {}, tin: [], cho: [], sau: '', thang: null, so: [], log: [] };
        ai.forEach((i, k) => { const vai = chia[k]; S.van.p[i] = { vai, song: true, lat: false, chon: -1, chon2: -1, ghi: [], nghi: -1, so: S.cfg.soTao ? 1 : 0, thien: false, doan: [], banh: 0, ra: null, mang: vai === 'tho' ? 1 : 0, hoaBom: false, dan: vai === 'tuan' ? 1 : 0, muc: -1, truong: false, diemMat: 0, duocTin: 0, biNghi: 0, cui: 0, cuiN: 0, doanDuoi: -1, doanDuoiD: 0, tienTri: 0, trung: 0 }; });
        const v = S.van;
        for (const i of ai) if (v.p[i].vai === 'no') { const con = ai.filter(k => k !== i && VAI[v.p[k].vai].phe === 'lang' && v.p[k].vai !== 'truong'); if (con.length) v.p[i].muc = con[Math.floor(rnd() * con.length)]; else { v.p[i].hoaBom = true; v.p[i].ghi.push({ d: 0, k: 'matno', x: -1 }); } }
        chang(S, 'chia', gio(S).chia, now);
        baoTin(S, 'mo', { n: ai.length, soi: bai.filter(laSoi).length });
        return { ok: true };
    }

    // Đêm: mọi người cùng chọn một người, việc chọn ấy nghĩa là gì tuỳ vai. Màn hình và thời gian như nhau.
    function batDem(S, now) {
        const v = S.van; v.d++; v.soiChon = -1; v.soiChon2 = -1; v.cam = -1; v.bo = {}; v.phan = {}; v.bi = -1; v.nghi = {}; v.cuiDem = 0;
        for (const i of nguoiVan(S)) { const p = v.p[i]; p.chon = -1; p.chon2 = -1; p.chonDem = -1; p.chonDem2 = -1; p.cuu = false; p.cuiN = 0; }
        chang(S, 'dem', gio(S).dem, now);
        baoTin(S, 'dem');
    }
    const HAI = ['doi', 'mut', 'dia'];
    const hetPhep = (S, vai) => S.van.matPhep && VAI[vai].phe === 'lang';
    const viecDem = (S, i) => { // việc của ghế i trong chặng hiện tại
        const v = S.van, p = v.p[i];
        if (!p?.song) return null;
        const het = hetPhep(S, p.vai);
        if (v.pha === 'dem') {
            if (laSoi(p.vai)) return 'can';
            if (het) return 'nghi';
            if (['boi', 'mut', 'neu', 'canh', 'ruou', 'dia'].includes(p.vai)) return p.vai;
            if (p.vai === 'tuan') return v.d >= 2 && p.dan ? 'tuan' : 'nghi';
            if (p.vai === 'ho') return v.d % SUC.hoCach === 0 ? 'ho' : 'nghi';
            if (p.vai === 'mai' && v.d === 1 && !v.doi) return 'doi';
            return 'nghi';
        }
        if (v.pha === 'dem2') {
            if (p.vai === 'lang') return het ? 'tin' : 'thuoc';
            if (p.vai === 'trang') return v.d % 2 === 0 ? 'trang' : 'tin'; // cách đêm mới được cắn sói
            return VAI[p.vai].dem2 ? p.vai : 'tin';
        }
        return null;
    };
    const coDem2 = S => S.van.bai.some(x => VAI[x].dem2); // chặng thứ hai luôn có khi làng có vai cần, kể cả họ đã rời làng
    /** Ai được chọn ai trong đêm. */
    function chonDuoc(S, i, x) {
        const v = S.van, q = v.p[x], viec = viecDem(S, i);
        if (!q?.song) return false;
        switch (viec) {
            case 'can': case 'trao': case 'tai': return !laSoi(q.vai);
            case 'nha': return !laSoi(q.vai) && x !== v.camTruoc;
            case 'boi': case 'nghi': case 'tin': case 'mut': case 'canh': case 'ho': case 'trang': return x !== i; // Sói Trắng chạm người ngoài bầy là bỏ lượt
            case 'ruou': return x !== i && x !== v.ruouTruoc;
            case 'dia': return x !== i && !v.doiLan[x];
            case 'neu': return x !== v.neuTruoc;
            case 'doi': case 'thuoc': case 'tuan': return true;
            default: return false;
        }
    }
    function chotSoi(S, rnd, tru = -1) { // cả bầy chọn ai nhiều nhất; bằng phiếu thì bốc thăm; không ai chọn thì sói đi bừa để làng khỏi đứng im
        const v = S.van, dem = {};
        const bay = conSong(S).filter(i => laSoi(v.p[i].vai));
        if (!bay.length) return -1;
        for (const i of bay) { const x = v.p[i].chon; if (x >= 0 && x !== tru && v.p[x]?.song && !laSoi(v.p[x].vai)) dem[x] = (dem[x] || 0) + 1; }
        let nhat = Object.keys(dem).map(Number);
        if (nhat.length) { const cao = Math.max(...nhat.map(x => dem[x])); nhat = nhat.filter(x => dem[x] === cao); }
        else nhat = conSong(S).filter(i => i !== tru && !laSoi(v.p[i].vai));
        return nhat.length ? nhat[Math.floor(rnd() * nhat.length)] : -1;
    }
    function hetDem1(S, now, rnd) {
        const v = S.van;
        v.soiChon = v.d === 1 && S.cfg.yen ? -1 : chotSoi(S, rnd);
        v.soiChon2 = v.hai === v.d && v.soiChon >= 0 ? chotSoi(S, rnd, v.soiChon) : -1;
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
        for (const i of nguoiVan(S)) { const p = v.p[i]; p.chonDem = p.chon; p.chonDem2 = p.chon2; }
        if (!coDem2(S)) return hetDem(S, now, rnd);
        for (const i of nguoiVan(S)) { v.p[i].chon = -1; v.p[i].chon2 = -1; }
        chang(S, 'dem2', gio(S).dem2, now);
        const lang = conSong(S).find(i => v.p[i].vai === 'lang');
        if (lang !== undefined && !v.matPhep && v.soiChon >= 0 && v.thuoc.cuu) v.p[lang].ghi.push({ d: v.d, k: 'can', x: v.soiChon });
        baoTin(S, 'lang');
    }
    function hetDem(S, now, rnd) {
        const v = S.van, song = conSong(S), chet = [], hai = v.pha === 'dem2';
        const ai = vai => song.find(i => v.p[i].vai === vai);
        const chon = i => v.p[i].chonDem ?? -1, chon2 = i => v.p[i].chonDem2 ?? -1, sau = i => hai ? v.p[i].chon : -1;
        // Thím Nấu Rượu chuốc ai thì người đó mất lượt đêm nay.
        const thim = v.matPhep ? undefined : ai('ruou');
        let say = thim === undefined ? -1 : chon(thim);
        if (say === thim || say === v.ruouTruoc || !v.p[say]?.song) say = -1;
        v.ruouTruoc = say;
        const tinh = vai => { const i = ai(vai); return i === say || hetPhep(S, vai) ? undefined : i; }; // còn tỉnh và còn phép để làm việc
        const ghe = {}, qua = (nha, i) => { if (nha >= 0 && i !== undefined && i !== nha) (ghe[nha] ||= new Set()).add(i); };
        if (thim !== undefined && say >= 0) qua(say, thim);

        const trao = tinh('trao'), vuOan = trao === undefined ? -1 : sau(trao);
        if (vuOan >= 0) qua(vuOan, trao);
        const raSoi = y => y === vuOan || (laSoi(v.p[y].vai) && v.p[y].vai !== 'non'); // thầy bói, cô mứt, bác hàng xóm chỉ thấy được chừng này

        const neu = tinh('neu');
        let dung = neu === undefined ? -1 : chon(neu);
        if (dung >= 0 && dung === v.neuTruoc) dung = -1;
        v.neuTruoc = dung; qua(dung, neu);

        const lang = tinh('lang');
        let cuu = false, doc = -1;
        if (lang !== undefined && hai) {
            const p = v.p[lang];
            if (p.cuu && v.thuoc.cuu && v.soiChon >= 0) { cuu = true; v.thuoc.cuu = 0; qua(v.soiChon, lang); }
            if (p.chon >= 0 && v.thuoc.doc && v.p[p.chon]?.song && p.chon !== lang) { doc = p.chon; v.thuoc.doc = 0; qua(doc, lang); }
        }

        // Một đòn vào nhà ai: nêu giữ được. Cụ chỉ đỡ được một lần sói cắn; Hồ Ly thì sói cắn không chết.
        const cu = new Set(), hut = new Set();
        const don = (x, cach) => {
            if (x < 0 || x === dung || chet.some(c => c[0] === x)) return;
            if (cach === 'soi' && v.p[x].vai === 'ho') { hut.add(x); return; }
            if (cach === 'soi' && v.p[x].mang > 0) { v.p[x].mang = 0; cu.add(x); return; }
            chet.push([x, cach]);
        };
        const tinhTao = song.filter(i => laSoi(v.p[i].vai) && i !== say), daDi = new Set();
        for (const x of [v.soiChon, v.soiChon2]) {
            if (x < 0) continue;
            const ranh = tinhTao.filter(i => !daDi.has(i)), theo = ranh.filter(i => chon(i) === x);
            const di = theo.length ? theo : ranh.length ? ranh : tinhTao;
            if (!di.length) continue; // cả bầy say thì khỏi đi săn
            const soi = di[Math.floor(rnd() * di.length)]; daDi.add(soi); qua(x, soi);
            if (cuu && x === v.soiChon) continue;
            don(x, 'soi');
        }
        const trang = tinh('trang'); // Sói Trắng: cách đêm được lẻn cắn một con trong bầy
        let anSoi = -1;
        if (trang !== undefined && hai && v.d % 2 === 0) { const y = sau(trang); if (y >= 0 && y !== trang && v.p[y]?.song && laSoi(v.p[y].vai)) { anSoi = y; qua(y, trang); don(y, 'trang'); } }
        const ho = tinh('ho');
        let moi = -1;
        if (ho !== undefined && v.d % SUC.hoCach === 0) { moi = chon(ho); if (moi >= 0 && moi !== ho && v.p[moi]?.song) { qua(moi, ho); don(moi, 'ho'); } else moi = -1; }
        const tuan = tinh('tuan');
        let ban = -1;
        if (tuan !== undefined && v.d >= 2 && v.p[tuan].dan) { ban = chon(tuan); if (ban >= 0 && ban !== tuan && v.p[ban]?.song) { v.p[tuan].dan = 0; qua(ban, tuan); don(ban, 'tuan'); } else ban = -1; }
        if (doc >= 0 && !chet.some(c => c[0] === doc)) chet.push([doc, 'thuoc']);

        const nha = tinh('nha'), kep = nha === undefined ? -1 : sau(nha);
        if (kep >= 0 && kep !== v.camTruoc && v.p[kep]?.song && !laSoi(v.p[kep].vai)) { v.cam = kep; qua(kep, nha); } else v.cam = -1;
        v.camTruoc = v.cam;
        const tai = tinh('tai'), nghe = tai === undefined ? -1 : sau(tai);
        if (nghe >= 0) qua(nghe, tai);
        const dia = tinh('dia'), moiLan = [];
        if (dia !== undefined) for (const y of [chon(dia), chon2(dia)]) if (y >= 0 && y !== dia && v.p[y]?.song && !v.doiLan[y]) { v.doiLan[y] = true; moiLan.push(y); qua(y, dia); }
        const mai = ai('mai');
        if (v.d === 1 && v.doi && mai !== undefined && mai !== say) for (const y of v.doi) qua(y, mai);
        const boi = tinh('boi'), soiAi = boi === undefined ? -1 : chon(boi); qua(soiAi, boi);
        const mut = tinh('mut');
        let cap = null;
        if (mut !== undefined) { const a = chon(mut), b = chon2(mut); if (a >= 0 && b >= 0 && a !== b) { cap = [a, b]; qua(a, mut); qua(b, mut); } }
        const canh = tinh('canh'), trong = canh === undefined ? -1 : chon(canh);

        const phe = y => y === vuOan ? 'soi' : v.p[y].vai === 'non' ? 'lang' : VAI[v.p[y].vai].phe === 'rieng' ? 'r' + y : VAI[v.p[y].vai].phe;
        const canhHai = i => { const vong = conSong(S).slice().sort((a, b) => a - b), k = vong.indexOf(i), t = vong[(k + vong.length - 1) % vong.length], p = vong[(k + 1) % vong.length]; return [...new Set([t, p])].filter(y => y !== i); };
        const xom = []; // Bác Hàng Xóm nhận thư sau khi đã biết ai mất trong đêm
        // Mỗi người còn sống nhận đúng một lá thư đêm, để nhìn ai cũng như ai.
        for (const i of song) {
            const p = v.p[i];
            let thu = { d: v.d, k: 'mo', c: Math.floor(rnd() * 24) };
            if (i === say) thu = { d: v.d, k: 'say' };
            else if (hetPhep(S, p.vai)) { /* hết phép: đêm chỉ còn giấc mơ */ }
            else if (p.vai === 'boi') { if (soiAi >= 0) thu = { d: v.d, k: 'boi', x: soiAi, soi: raSoi(soiAi) }; }
            else if (p.vai === 'mut') { if (cap) thu = { d: v.d, k: 'mut', x: cap[0], y: cap[1], cung: phe(cap[0]) === phe(cap[1]) }; }
            else if (p.vai === 'hang') { xom.push(i); thu = null; }
            else if (p.vai === 'canh') { if (trong >= 0) thu = { d: v.d, k: 'canh', x: trong, ai: [...(ghe[trong] || [])].filter(k => k !== i).sort((a, b) => a - b) }; }
            else if (p.vai === 'tai') thu = nghe >= 0 ? { d: v.d, k: 'tai', x: nghe, vai: v.p[nghe].vai, can: v.soiChon } : { d: v.d, k: 'soi', x: v.soiChon, x2: v.soiChon2 };
            else if (p.vai === 'trang' && anSoi >= 0) thu = { d: v.d, k: 'trang', x: anSoi };
            else if (laSoi(p.vai)) thu = { d: v.d, k: 'soi', x: v.soiChon, x2: v.soiChon2 };
            else if (p.vai === 'neu' && dung >= 0) thu = { d: v.d, k: 'neu', x: dung };
            else if (cu.has(i)) thu = { d: v.d, k: 'cu' };
            else if (p.vai === 'lang') thu = { d: v.d, k: 'thuoc', cuu: cuu ? v.soiChon : -1, doc };
            else if (p.vai === 'ruou' && say >= 0) thu = { d: v.d, k: 'ruou', x: say };
            else if (p.vai === 'ho' && (moi >= 0 || hut.has(i))) thu = { d: v.d, k: 'ho', x: moi, ...(hut.has(i) ? { hut: true } : {}) };
            else if (p.vai === 'tuan' && ban >= 0) thu = { d: v.d, k: 'tuan', x: ban };
            else if (p.vai === 'dia' && moiLan.length) thu = { d: v.d, k: 'dia', ai: moiLan };
            if (v.doi && v.d === 1 && v.doi.includes(i)) p.ghi.push({ d: v.d, k: 'doi', x: v.doi.find(y => y !== i) });
            if (p.vai === 'no' && v.d === 1 && p.muc >= 0) p.ghi.push({ d: v.d, k: 'no', x: p.muc });
            if (moiLan.includes(i)) p.ghi.push({ d: v.d, k: 'lan', ai: Object.keys(v.doiLan).map(Number) });
            if (thu) p.ghi.push(thu);
        }
        const ra = loaiNguoi(S, chet), ds = ra.map(c => c[0]).sort((a, b) => a - b); // xếp theo ghế, thứ tự không mách ai chết vì gì
        for (const i of xom) if (v.p[i].song) { const ke = canhHai(i); v.p[i].ghi.push({ d: v.d, k: 'hang', n: ke.filter(raSoi).length, ai: ke }); }
        if (v.cam >= 0 && !v.p[v.cam].song) v.cam = -1;
        v.so = S.cfg.soTao ? ds.slice() : []; // những người được viết sớ để lại (luật nhà, mặc định tắt)
        v.log.push({ d: v.d, k: 'dem', ra: ds, can: v.soiChon, can2: v.soiChon2, dung, cuu, doc, say, kep: v.cam, moi, boi: soiAi, boiSoi: soiAi >= 0 && raSoi(soiAi), mut: cap, canh: trong, tai: nghe, trang: anSoi, tuan: ban, dia: moiLan, oan: vuOan }); // chỉ lộ lúc tàn cuộc
        chang(S, 'sang', ra.length ? gio(S).sang : gio(S).sangYen, now);
        baoTin(S, ra.length ? 'sang' : 'yen', { ra: ds, ...(v.cam >= 0 ? { cam: v.cam } : {}) });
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
            if (p.vai === 'phao' && !v.matPhep) v.cho.push(i);
            // Làng tự tay làm Cụ mất (treo, thuốc, pháo, gậy) thì bà con hết phép.
            if (p.vai === 'tho' && !v.matPhep && ['bo', 'thuoc', 'phao', 'tuan'].includes(cach)) v.matPhep = v.baoPhep = true;
            if (p.vai === 'con') v.hai = v.d + 1; // đêm sau cả bầy nổi điên, tha hai người
            if (v.doi?.includes(i)) { const y = v.doi.find(k => k !== i); if (v.p[y]?.song) hang.push([y, 'doi']); }
        }
        // Bà Mất Gà: đuổi đúng người bà nghi, đúng điều kiện (xem duoi) thì bà hả dạ; còn lại bà quay ra ăn vạ như Thằng Bờm.
        for (const k of nguoiVan(S)) {
            const q = v.p[k];
            if (q.vai !== 'no' || q.muc < 0 || v.p[q.muc].song) continue;
            const x = q.muc; q.muc = -1;
            if (!q.song) continue;
            if (q.duNo && v.p[x].ra.cach === 'bo') q.doiDuoc = true;
            else { q.hoaBom = true; q.ghi.push({ d: v.d, k: 'matno', x }); }
        }
        return ra;
    }

    // Thứ tự khi hai điều kiện đến cùng lúc: đôi khác phe, Ông Địa, Hồ Ly, Sói Trắng, rồi mới tới Làng và Sói.
    function thangChua(S) {
        const v = S.van, song = conSong(S), soi = song.filter(i => laSoi(v.p[i].vai)).length;
        if (!song.length) return 'soi';
        const ai = vai => song.find(i => v.p[i].vai === vai), ho = ai('ho'), dia = ai('dia'), trang = ai('trang');
        // Đôi uyên ương khác phe còn đúng hai đứa thì hai đứa thắng.
        if (v.doi && song.length <= 2 && v.doi.every(i => v.p[i].song) && VAI[v.p[v.doi[0]].vai].phe !== VAI[v.p[v.doi[1]].vai].phe) return 'doi';
        if (dia !== undefined && song.every(i => i === dia || v.doiLan[i])) return 'dia';
        if (ho !== undefined) return song.length <= 2 ? 'ho' : ''; // còn kẻ săn một mình thì chưa phe nào được tính là thắng
        if (trang !== undefined && soi === 1 && song.length <= 2) return 'trang';
        if (!soi) return 'lang';
        if (soi >= song.length - soi) return 'soi';
        return '';
    }
    /** ai: người thắng, để trống thì tính theo phe. Vai thứ ba thắng là thắng một mình. */
    function ketThuc(S, phe, now, ai) {
        const v = S.van;
        ai ||= nguoiVan(S).filter(i => phe === 'doi' ? v.doi.includes(i) : ['ho', 'dia', 'trang'].includes(phe) ? v.p[i].vai === phe : VAI[v.p[i].vai].phe === phe);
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
        nhat('tientri', () => true, i => v.p[i].tienTri);
        nhat('cui', () => true, i => v.p[i].cui);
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
        const v = S.van; v.boLai = null; v.bo = {}; v.phan = {}; v.bi = -1; v.nghi = {};
        for (const i of nguoiVan(S)) v.p[i].nghi = -1;
        chang(S, 'ban', giayBan(conSong(S).length, nhipCua(S)), now);
        baoTin(S, 'ban');
    }
    function batBo(S, now) { S.van.bo = {}; S.van.boLai = null; chang(S, 'bo', gio(S).bo, now); baoTin(S, 'bo'); }
    const nang = (S, i) => S.van.p[i].truong && !S.van.matPhep ? 2 : 1;
    const nguoiThuong = (S, i) => S.van.doi?.includes(i) ? S.van.doi.find(k => k !== i) : -2; // đôi uyên ương không bỏ phiếu đuổi nhau
    function demPhieu(S) {
        const dem = {};
        for (const [g, x] of Object.entries(S.van.bo)) { const i = Number(g); dem[x] = (dem[x] || 0) + (S.van.p[i].song ? nang(S, i) : 1); }
        return dem;
    }
    function hetBo(S, now) {
        const v = S.van, dem = demPhieu(S);
        const xep = Object.entries(dem).map(([x, n]) => [Number(x), n]).filter(([x]) => x >= 0).sort((a, b) => b[1] - a[1]);
        const cao = xep[0]?.[1] || 0, dauBang = cao > (dem[-1] || 0) ? xep.filter(x => x[1] === cao).map(x => x[0]).sort((a, b) => a - b) : [];
        const bi = dauBang.length === 1 ? dauBang[0] : -1;
        v.log.push({ d: v.d, k: 'bo', bo: { ...v.bo }, bi });
        // Hoà ở đầu bảng thì bỏ lại đúng một lần, chỉ chọn trong những người hoà.
        if (dauBang.length > 1 && !v.boLai) { v.boLai = dauBang; v.bo = {}; chang(S, 'bo', gio(S).bo, now); baoTin(S, 'lai'); return; }
        for (const g of Object.keys(v.bo)) { const p = v.p[g]; if (!p.song) p.so = 0; } // phiếu sớ của Táo dùng một lần
        if (bi < 0) { chang(S, 'xu', gio(S).xu, now); v.sau = 'dem'; baoTin(S, 'hoa'); return; }
        v.bi = bi;
        if (S.cfg.xuNhanh) return duoi(S, now);
        chang(S, 'bien', gio(S).bien, now); baoTin(S, 'bien', { ai: bi });
    }
    function duoi(S, now) {
        const v = S.van, i = v.bi, p = v.p[i];
        // Chỉ tính từ ngày hai, và chính bà đã bỏ phiếu đuổi người ấy.
        for (const k of nguoiVan(S)) { const q = v.p[k]; if (q.vai === 'no') q.duNo = v.d >= 2 && q.muc === i && (S.cfg.xuNhanh ? v.bo[k] === i : v.phan[k] === true); }
        for (const k of nguoiVan(S)) { const q = v.p[k]; if (!q.song && q.doanDuoiD === v.d && q.doanDuoi === i) { q.tienTri++; q.trung = v.d; } } // Táo đoán trúng người bị đuổi
        const ra = loaiNguoi(S, [[i, 'bo']]);
        v.so = [];
        chang(S, 'xu', gio(S).xu, now); v.sau = 'dem';
        // Bờm bị đuổi, hay Bà Mất Gà đuổi được đúng người: ván dừng ngay, trước cả tràng pháo.
        const bom = p.vai === 'bom' || !!p.hoaBom;
        const no = nguoiVan(S).find(k => v.p[k].doiDuoc);
        if (bom) p.lat = true;
        if (no !== undefined) { v.p[no].doiDuoc = false; v.p[no].lat = true; }
        // Bà Mất Gà ăn vạ thành công vẫn là Bà Mất Gà thắng, không phải Thằng Bờm.
        const anVa = bom && p.vai === 'no';
        baoTin(S, 'duoi', { ra: ra.map(c => c[0]), bom: bom && !anVa, ...(anVa ? { anVa } : {}), ...(no !== undefined ? { no } : {}) });
        if (bom) { ketThuc(S, anVa ? 'no' : 'bom', now, [i]); if (anVa) v.tin.at(-1).anVa = true; } else if (no !== undefined) ketThuc(S, 'no', now, [no]);
    }
    function hetPhan(S, now) {
        const v = S.van, phieu = Object.values(v.phan), d = phieu.filter(x => x).length;
        const bo = v.log.findLast(l => l.k === 'bo'); if (bo) bo.phan = { ...v.phan }; // lá Tha/Đuổi công khai lúc công bố, ghi vào sổ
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
    /** Câu nhận vai hiện trong chuyện làng. */
    function cauKhai(S, c) {
        const ten = i => nhoNhat(S, i);
        let chu = `Tui là ${VAI[c.vai].ten}.`;
        if (c.x >= 0 && c.vai === 'boi') chu += ` Soi ${ten(c.x)}: ${c.kq ? 'SÓI' : 'không phải sói'}.`;
        else if (c.x >= 0 && c.vai === 'mut' && c.y >= 0) chu += ` ${ten(c.x)} với ${ten(c.y)}: ${c.kq ? 'cùng phe' : 'khác phe'}.`;
        else if (c.vai === 'hang' && c.kq !== null) chu += ` Đêm qua ${c.kq ? `có ${Number(c.kq)} sói` : 'không có sói'} ngồi cạnh tui.`;
        else if (c.x >= 0 && c.vai === 'canh') chu += c.y >= 0 ? ` Đêm qua ${ten(c.y)} ghé nhà ${ten(c.x)}.` : ` Đêm qua không ai ghé nhà ${ten(c.x)}.`;
        else if (c.x >= 0) chu += ` Tui nghi ${ten(c.x)}.`;
        return chu;
    }
    function ghiChat(S, k, i, chu) {
        if (S.moPhong) return null;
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
        return v.pha === 'chia' || v.cam === i ? '' : 'lang';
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
            if (m.tuy && typeof m.tuy === 'object') { c.tuy = {}; for (const k of DAC_BIET) if (m.tuy[k]) c.tuy[k] = 1; c.tuy.soi = Number.isInteger(m.tuy.soi) ? Math.max(0, Math.min(5, m.tuy.soi)) : 1; }
            for (const k of ['latBai', 'yen', 'xuNhanh', 'nhanh', 'soTao']) if (typeof m[k] === 'boolean') c[k] = m[k];
            if (['thong', 'vua', 'nhanh'].includes(m.nhip)) { c.nhip = m.nhip; c.nhanh = m.nhip === 'nhanh'; }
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
            if (HAI.includes(viec)) {
                const y = Number.isInteger(m.y) ? m.y : -1;
                if (x >= 0 && !chonDuoc(S, i, x) || y >= 0 && (!chonDuoc(S, i, y) || y === x)) return ko('chon');
                p.chon = x; p.chon2 = y; return ok();
            }
            if (x !== -1 && !chonDuoc(S, i, x)) return ko('chon');
            if (viec === 'thuoc') { // hai bình riêng nhau: cuu bật tắt bình cứu, x là người nhận thuốc ngủ
                if (m.cuu === true && (!v.thuoc.cuu || v.soiChon < 0)) return ko('chon');
                if (x >= 0 && (!v.thuoc.doc || x === i)) return ko('chon');
                if (typeof m.cuu === 'boolean') p.cuu = m.cuu;
                if (Number.isInteger(m.x)) p.chon = x;
                return ok();
            }
            if (viec === 'tin' && x >= 0 && p.tinDem !== v.d) { p.tinDem = v.d; v.p[x].duocTin++; }
            p.chon = x; return ok();
        }
        if (m.t === 'nghi') { // chỉ tay giữa làng, ai cũng thấy
            if (pha !== 'ban' || !p.song || v.cam === i || !(x === -1 || v.p[x]?.song && x !== i)) return ko('pha');
            if (x >= 0 && p.nghi !== x) v.p[x].biNghi++;
            p.nghi = x; return ok();
        }
        if (m.t === 'khai') { // nhận vai trước cả làng, thật giả tuỳ người
            if (!['ban', 'bo', 'bien', 'phan'].includes(pha) || !p.song || v.cam === i) return ko('pha');
            if (!VAI[m.vai]) return ko('chon');
            const ghe = k => Number.isInteger(k) && v.p[k] && k !== i ? k : -1;
            const c = { d: v.d, g: i, vai: m.vai, x: ghe(m.x), y: ghe(m.y), kq: typeof m.kq === 'boolean' ? m.kq : Number.isInteger(m.kq) ? Math.max(0, Math.min(2, m.kq)) : null };
            const cu = v.khai.findIndex(k => k.d === c.d && k.g === i);
            if (cu >= 0 && JSON.stringify(v.khai[cu]) === JSON.stringify(c)) return ok();
            if (cu >= 0 && (p.soKhai = (p.soKhai || 0) + 1) > 12) return ko('nhieu'); // đổi lời hoài thì thôi
            if (cu >= 0) v.khai.splice(cu, 1);
            v.khai.push(c); if (v.khai.length > 60) v.khai.shift();
            const t = ghiChat(S, 'lang', i, cauKhai(S, c));
            return { ok: true, chat: t };
        }
        if (m.t === 'bo') {
            if (pha !== 'bo' || !(x === -1 || v.p[x]?.song && x !== i)) return ko('pha');
            if (!p.song && (!p.so || p.thien)) return ko('so');
            if (v.boLai && x >= 0 && !v.boLai.includes(x)) return ko('lai');
            if (x >= 0 && x === nguoiThuong(S, i)) return ko('thuong');
            v.bo[i] = x;
            const cho = conSong(S).filter(k => !S.ghe[k]?.off);
            if (cho.every(k => k in v.bo)) v.het = Math.min(v.het, now + 4000); // ai cũng bỏ rồi: còn 4 giây đổi ý
            return ok();
        }
        if (m.t === 'phan') {
            if (pha !== 'phan' || !p.song || i === v.bi) return ko('pha');
            if (m.duoi && v.bi === nguoiThuong(S, i)) return ko('thuong');
            v.phan[i] = !!m.duoi;
            if (conSong(S).filter(k => k !== v.bi && !S.ghe[k]?.off).every(k => k in v.phan)) v.het = Math.min(v.het, now + 2500);
            return ok();
        }
        if (m.t === 'go') { if (p.vai !== 'truong' || !p.song || p.truong || v.matPhep || (pha !== 'ban' && pha !== 'bo')) return ko('pha'); p.truong = true; p.lat = true; baoTin(S, 'go', { ai: i }); return ok(); }
        // Nồi bánh đêm: ai còn thức (người sống nào cũng vậy) thêm củi. Chỉ lộ tổng số que, không lộ ai thêm.
        if (m.t === 'cui') { if (!p.song || (pha !== 'dem' && pha !== 'dem2')) return ko('pha'); const n = Math.max(0, Math.min(20 - p.cuiN, Math.max(1, Math.min(5, m.n | 0)))); p.cuiN += n; p.cui += n; v.cuiDem += n; return ok(); }
        // ----- Táo (người đã rời làng) -----
        if (p.song) return ko('song');
        if (m.t === 'so') { // lá sớ để lại: một lần, ngay sau đêm mình rời làng, trước khi được mở thiên nhãn
            if (pha !== 'sang' || !v.so.includes(i) || p.daSo || p.thien || !v.p[x]?.song) return ko('so');
            p.daSo = true; baoTin(S, 'so', { ai: i, x }); return ok();
        }
        if (m.t === 'thien') { if (pha === 'sang' && v.so.includes(i) && !p.daSo) return ko('so'); p.thien = true; p.so = 0; delete v.bo[i]; return ok(); }
        if (m.t === 'doan') { if (p.thien) return ko('thien'); if (!v.p[x]) return ko('chon'); const k = p.doan.indexOf(x); if (k >= 0) p.doan.splice(k, 1); else { p.doan.push(x); if (p.doan.length > v.bai.filter(laSoi).length) p.doan.shift(); } return ok(); }
        if (m.t === 'banh') { p.banh = Math.min(999, p.banh + Math.max(1, Math.min(10, m.n | 0))); return ok(); }
        if (m.t === 'doanDuoi') { if (pha !== 'ban' && pha !== 'bo') return ko('pha'); if (x !== -1 && !v.p[x]?.song) return ko('chon'); p.doanDuoi = x; p.doanDuoiD = v.d; return ok(); }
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
                else if (soiXem && laSoi(q.vai)) o.vai = q.vai === 'trang' ? 'soi' : q.vai; // bầy sói biết nhau, không biết ai là Sói Trắng
                if (q.lat || cuoi) o.lat = true; // thẻ đã lật cho cả làng
                if (q.truong) o.truong = true;
            }
            return o;
        });
        const o = { ma: S.ma, toi: i, chu: gheCua(S, S.chu), ghe, cfg: S.cfg, gio: now, chat: S.chat.filter(t => i >= 0 && docDuoc(S, i, t.k)).slice(-50) };
        if (!v) { o.pha = 'cho'; return o; }
        Object.assign(o, { pha: v.pha, d: v.d, tu: v.tu, het: v.het, bai: v.bai.slice().sort(), tin: v.tin.slice(-8), bi: v.bi, soVan: S.soVan, san: Object.keys(v.san).map(Number) });
        if (v.pha === 'ban') o.nghi = Object.fromEntries(nguoiVan(S).filter(k => v.p[k].song && v.p[k].nghi >= 0).map(k => [k, v.p[k].nghi]));
        if (['bo', 'bien', 'phan', 'xu'].includes(v.pha)) o.bo = v.bo;
        if (v.pha === 'phan') { o.daPhan = Object.keys(v.phan).map(Number); if (v.phan[i] !== undefined) o.phanToi = v.phan[i]; } // chỉ mình thấy lá của mình
        if (v.pha === 'xu') o.phan = v.phan;
        if (v.pha === 'phao') o.phaoAi = v.cho[0];
        if (v.cam >= 0 && !['dem', 'dem2'].includes(v.pha)) o.cam = v.cam;
        o.khai = v.khai;
        if (v.matPhep) o.matPhep = true;
        if (['dem', 'dem2', 'sang'].includes(v.pha) && v.cuiDem) o.cui = v.cuiDem;
        if (v.pha === 'bo' && v.boLai) o.boLai = v.boLai;
        // Sổ làng: chỉ những gì cả làng đã thấy tận mắt.
        o.soLang = v.log.map(l => l.k === 'dem' ? { d: l.d, k: 'dem', ra: l.ra } : { d: l.d, k: 'bo', bo: l.bo, bi: l.bi, ...(l.phan && !(v.pha === 'phan' && l === v.log.at(-1)) ? { phan: l.phan } : {}) });
        if (v.pha === 'het') Object.assign(o, { thang: v.thang, nhatKy: v.log, doi: v.doi, banh: nguoiVan(S).reduce((t, k) => t + v.p[k].banh, 0) });
        if (p) {
            const me = { vai: p.vai, song: p.song, ghi: p.ghi, chon: p.chon, chon2: p.chon2, viec: viecDem(S, i), kenh: kenhDuoc(S, i), cuu: !!p.cuu };
            if (me.viec) { me.duoc = ghe.map((_, k) => k).filter(k => chonDuoc(S, i, k)); if (HAI.includes(me.viec)) me.hai = true; }
            if (p.vai === 'no') { me.muc = p.muc; me.hoaBom = p.hoaBom; }
            if (p.vai === 'dia') me.conLai = conSong(S).filter(k => k !== i && !v.doiLan[k]).length;
            if (p.vai === 'dia' || v.doiLan[i]) me.lan = Object.keys(v.doiLan).map(Number); // người bị mê nhận ra nhau
            if (v.doiLan[i]) me.trongLan = true;
            if (hetPhep(S, p.vai)) me.hetPhep = true;
            if (p.vai === 'tuan') me.dan = p.dan;
            if (laSoi(p.vai) && v.hai === v.d) me.doiCan = true;
            if (laSoi(p.vai)) {
                me.bay = nguoiVan(S).filter(k => laSoi(v.p[k].vai));
                if (v.pha === 'dem' && p.song) me.bayChon = Object.fromEntries(me.bay.filter(k => v.p[k].song && v.p[k].chon >= 0).map(k => [k, v.p[k].chon]));
            }
            if (p.vai === 'lang') { me.thuoc = v.thuoc; if (v.pha === 'dem2' && p.song && v.thuoc.cuu && !v.matPhep) me.can = v.soiChon; }
            if (v.doi?.includes(i) && (v.d > 1 || v.pha !== 'dem')) me.thuong = v.doi.find(k => k !== i);
            if (v.pha === 'phao' && v.cho[0] === i) me.duoc = conSong(S);
            if (!p.song) {
                Object.assign(me, { so: p.so, thien: p.thien, doan: p.doan, banh: p.banh, vietSo: v.pha === 'sang' && v.so.includes(i) && !p.daSo && !p.thien, doanDuoi: p.doanDuoiD === v.d ? p.doanDuoi : -1, tienTri: p.tienTri, trung: p.trung === v.d });
                me.banhChung = nguoiVan(S).reduce((t, k) => t + (v.p[k].song ? 0 : v.p[k].banh), 0);
                if (thien) me.dem = { soiChon: v.soiChon, chon: Object.fromEntries(conSong(S).filter(k => v.p[k].chon >= 0 && v.p[k].vai !== 'dan').map(k => [k, v.p[k].chon])), doi: v.doi };
            }
            o.me = me;
        }
        return o;
    }

    return { TOI_DA, IT_NHAT, VAI, DAC_BIET, BO, BO_SO, GIO, SUC, CAU_DEM, laSoi, boVai, baiTuy, loiBo, uocLuong, soSoi, cauKhai, taoPhong, vao, roi, rot, lam, den, han, xem, gheCua, sach };
})();
if (typeof module !== 'undefined') module.exports = SoiCore;
