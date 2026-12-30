// Luật của "Nổ Như Pháo": nói xạo đêm 30, dây pháo dài dần, ai thua kèo thì châm.
// Hai trò: 'bai' (úp bài, kêu món) và 'xuc' (lắc bát xúc xắc bầu cua, hô số con).
// Năm kiểu: 'loai' (nổ là ra, ai còn lại thì thắng), 'phe' (Nội đấu Ngoại, đỡ pháo cho nhau), 'loc' (mỗi vòng một biến cố),
// 'tep' (ống sáu quả, ván ngắn) và 'giaothua' (không ai bị loại, đếm vết nhọ tới giao thừa).
// Mọi máy tự tính ván từ cùng một danh sách nước đi, nên ở đây không có gì ngẫu nhiên: số may rủi nằm sẵn trong nước đi.
const PhaoCore = (() => {
    const ONG = 12, ONG_TEP = 6, TAY = 5, TOI_DA = 3, MOI = 1, DAU = 2, VAN_GIAO_THUA = 6;
    const CHE = ['loai', 'phe', 'loc', 'tep', 'giaothua'];
    // Biến cố của kiểu Lộc trời: ten hiện thành chữ to, y là dòng nói luật của vòng.
    const BIEN_CO = [
        { id: 'am', ten: 'Mưa phùn', y: 'Pháo ẩm, dây chỉ tính một nửa' },
        { id: 'gio', ten: 'Gió lộng', y: 'Dây pháo mồi sẵn ba quả' },
        { id: 'oan', ten: 'Kỵ vu oan', y: 'Hô “Xạo!” trật thì châm gấp đôi' },
        { id: 'nguoc', ten: 'Đi giật lùi', y: 'Vòng này đi ngược chiều' },
        { id: 'vang', ten: 'Dê Lộc đi chơi', y: 'Dê Lộc, con lộc hết thế được' },
        { id: 'thantai', ten: 'Thần Tài gõ cửa', y: 'Châm không nổ được trả nước hoặc dầu' }
    ];
    const phe = g => g % 2; // ghế chẵn là phe Nội, ghế lẻ là phe Ngoại: ngồi xen kẽ quanh mâm
    const DE = 3; // lá Dê Lộc thế được mọi món
    const MON = ['Bánh chưng', 'Hoa mai', 'Lì xì', 'Dê Lộc'];
    const CON = ['Nai', 'Bầu', 'Gà', 'Cá', 'Cua', 'Tôm']; // đúng thứ tự trên tờ bầu cua: hô bằng số con thì phải đứng sau mới được
    const HINH_CON = ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'];
    const bo = n => { const moi = n > 4 ? 9 : 6; return [...Array(moi).fill(0), ...Array(moi).fill(1), ...Array(moi).fill(2), ...Array(n > 4 ? 3 : 2).fill(DE)]; };

    /** Số 32 bit từ một chuỗi: mọi máy ra cùng một số từ cùng giờ máy chủ, không ai tự chọn được. */
    function bam(chu) {
        let h = 2166136261;
        for (let i = 0; i < chu.length; i++) h = Math.imul(h ^ chu.charCodeAt(i), 16777619);
        h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909);
        return (h ^ h >>> 16) >>> 0;
    }
    const tiLe = chu => bam(chu) / 4294967296;

    function tron(list, random = Math.random) {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    }
    /** Chia cho mỗi người còn chơi năm lá, hoặc lắc cho mỗi bát năm viên. Người đã nổ không có gì. */
    function chia(kieu, n, song, random = Math.random) {
        if (kieu === 'xuc') return Array.from({ length: n }, (_, g) => (song[g] ? Array.from({ length: TAY }, () => Math.floor(random() * 6)) : []));
        const bai = tron(bo(n), random); let k = 0;
        return Array.from({ length: n }, (_, g) => (song[g] ? bai.slice(k, k += TAY) : []));
    }

    const ghe = n => Array.from({ length: n }, (_, i) => i);
    function tao(n, { kieu = 'bai', che = 'loai', bua = true } = {}) {
        const khong = () => Array(n).fill(0);
        return {
            n, kieu, che, ong: che === 'tep' ? ONG_TEP : ONG, coBua: !!bua, le: null, leSo: -1, chieu: 1,
            do: Array(n).fill(che === 'phe'), daDo: false, duocDo: -1, truoc: [-1, -1], pheThang: -1,
            vong: 0, mon: 0, day: 0, luot: 0, pha: 'cho', phaiBat: false,
            song: Array(n).fill(true), dot: khong(), nhot: khong(), con: khong(),
            bua: ghe(n).map(() => ({ nuoc: bua, soi: bua, dau: bua })),
            cuoi: null, up: [], mo: {}, bat: null, thua: -1, hang: [], noVong: khong(), lotXet: null, // noVong: ai bị loại ở vòng nào
            ke: { xao: khong(), lot: khong(), bat: khong(), trung: khong(), hut: khong(), phao: khong() } // để trao danh hiệu cuối ván
        };
    }
    const sao = S => ({ ...S, do: [...S.do], truoc: [...S.truoc], song: [...S.song], dot: [...S.dot], nhot: [...S.nhot], con: [...S.con], bua: S.bua.map(b => ({ ...b })), up: S.up.map(u => ({ ...u })), mo: { ...S.mo }, hang: [...S.hang], noVong: [...S.noVong], ke: Object.fromEntries(Object.entries(S.ke).map(([k, v]) => [k, [...v]])) });
    const nguoiSong = S => ghe(S.n).filter(g => S.song[g]);
    function ke(S, g, dk = () => true) { // ghế kế tiếp theo chiều đi thoả điều kiện
        for (let i = 1; i <= S.n; i++) { const h = ((g + i * (S.chieu || 1)) % S.n + S.n) % S.n; if (S.song[h] && dk(h)) return h; }
        return -1;
    }
    /** Người đi sau g. Chơi phe thì luôn sang phe bên kia, tiếp từ người vừa đi của phe đó để ai cũng tới lượt. */
    function sauLuot(S, g, dk = () => true) {
        if (S.che !== 'phe') return ke(S, g, x => x !== g && dk(x));
        const kia = 1 - phe(g), tu = S.truoc[kia] >= 0 ? S.truoc[kia] : g;
        return ke(S, tu, x => phe(x) === kia && dk(x));
    }
    /** Người sẽ đi sau người đang tới lượt, để mâm gắn nhãn "Kế". -1 là không có ai khác. */
    function keTiep(S) {
        if (S.pha !== 'choi') return -1;
        let h = S.kieu === 'bai' ? sauLuot(S, S.luot, x => S.con[x] > 0) : -1;
        if (h < 0) h = sauLuot(S, S.luot);
        return h === S.luot ? -1 : h;
    }
    /** Lá (hay con) có được tính là đúng món không. Dê Lộc đi chơi thì hết thế được. */
    const dungLa = (S, x) => x === S.mon || (x === DE && S.le !== 'vang');
    const conLoc = S => (S.le === 'vang' ? -1 : S.mon);
    /** Sau một lượt: úp bài thì tới người còn bài, không còn ai thì người kế buộc phải bắt. */
    function toiLuot(S, g) {
        S.truoc[phe(g)] = g;
        if (S.kieu === 'xuc') { S.luot = sauLuot(S, g); S.phaiBat = !coTheHo(S); return; }
        let h = sauLuot(S, g, x => S.con[x] > 0);
        if (h < 0) h = sauLuot(S, g);
        S.luot = h;
        S.phaiBat = S.con[h] === 0 || (!!S.cuoi && !nguoiSong(S).some(x => x !== h && S.con[x] > 0));
    }
    /** Số viên đang nằm dưới các bát. */
    const tongVien = S => nguoiSong(S).length * TAY;
    /** Lời hô này có cao hơn lời trước không. */
    const caoHon = (S, so, con) => Number.isInteger(so) && Number.isInteger(con) && so >= 1 && so <= tongVien(S) && con >= 0 && con < 6 && con !== S.mon && (!S.cuoi || so > S.cuoi.so || (so === S.cuoi.so && con > S.cuoi.con));
    function coTheHo(S) { for (let con = 0; con < 6; con++) if (caoHon(S, tongVien(S), con)) return true; return false; }
    /** Số con thấp nhất được hô cho một con vật (0 là không hô được nữa). */
    function thapNhat(S, con) { for (let so = S.cuoi ? Math.max(1, S.cuoi.so) : 1; so <= tongVien(S); so++) if (caoHon(S, so, con)) return so; return 0; }
    /** Đếm trong các bát đã mở: con được hô cộng con lộc. */
    const demCon = (mo, con, loc) => Object.values(mo).flat().filter(v => v === con || v === loc).length;

    function sangVongMoi(S, su) {
        S.day = 0; S.cuoi = null; S.bat = null; S.mo = {}; S.con = S.con.map(() => 0); S.phaiBat = false;
        const song = nguoiSong(S);
        if (S.che === 'phe') {
            if (new Set(song.map(phe)).size < 2) { S.pha = 'het'; S.pheThang = phe(song[0]); S.hang.unshift(...song); su.push({ k: 'het', nhat: song[0], phe: S.pheThang }); return; }
        } else if (S.che !== 'giaothua' && song.length === 1) { S.pha = 'het'; S.hang.unshift(song[0]); su.push({ k: 'het', nhat: song[0] }); return; }
        if (S.che === 'giaothua' && S.vong >= VAN_GIAO_THUA) {
            S.pha = 'het';
            S.lotXet = [...S.ke.lot]; // số đã dùng để xếp hạng, ván cuối lật bài sau đó còn cộng thêm
            S.hang = ghe(S.n).sort((a, b) => S.nhot[a] - S.nhot[b] || S.ke.trung[b] - S.ke.trung[a] || S.ke.lot[b] - S.ke.lot[a] || S.dot[a] - S.dot[b] || a - b);
            su.push({ k: 'het', nhat: S.hang[0] }); return;
        }
        S.pha = 'chia';
    }

    /** Nước đi hợp lệ thì trả { ok, s, su }: trạng thái mới và chuyện vừa xảy ra để màn hình diễn. */
    function di(S0, m) {
        const fail = why => ({ ok: false, s: S0, loi: why });
        if (!m || typeof m !== 'object') return fail('trống');
        const g = m.g, S = sao(S0), su = [];
        if (m.k === 'chia') { // mon: món của vòng (úp bài) hoặc con lộc (xúc xắc), dau: ai đi trước khi chưa ai thua
            if (S.pha !== 'cho' && S.pha !== 'chia') return fail('chưa hết vòng');
            const song = nguoiSong(S); if (song.length < 2) return fail('hết người');
            if (!Number.isInteger(m.mon) || m.mon < 0 || m.mon >= (S.kieu === 'xuc' ? 6 : 3)) return fail('món lạ');
            if (S.che === 'loc') { // le trong [0,1) là số may rủi, biến cố không lặp hai vòng liền
                if (!(m.le >= 0 && m.le < 1)) return fail('thiếu biến cố');
                const so = BIEN_CO.length;
                S.leSo = S.leSo < 0 ? Math.floor(m.le * so) : (S.leSo + 1 + Math.floor(m.le * (so - 1))) % so;
                S.le = BIEN_CO[S.leSo].id; S.chieu = S.le === 'nguoc' ? -1 : 1;
            }
            S.vong++; S.mon = m.mon; S.day = S.le === 'gio' ? 3 : MOI; S.cuoi = null; S.up = []; S.mo = {}; S.bat = null; S.daDo = false; S.duocDo = -1;
            S.con = ghe(S.n).map(x => (S.song[x] ? TAY : 0));
            let dau = S.thua >= 0 ? S.thua : m.dau;
            if (!(Number.isInteger(dau) && dau >= 0 && dau < S.n)) dau = song[0];
            if (!S.song[dau]) dau = ke(S, dau);
            S.luot = dau; S.thua = -1; S.phaiBat = false; S.pha = 'choi';
            su.push({ k: 'chia', mon: S.mon, luot: dau, vong: S.vong, le: S.le, cuoi: S.che === 'giaothua' && S.vong === VAN_GIAO_THUA });
            return { ok: true, s: S, su };
        }
        if (!(Number.isInteger(g) && g >= 0 && g < S.n && S.song[g])) return fail('ghế sai');
        if (m.k === 'up') { // c: vị trí các lá trong tay (0..4), dau: bùa châm dầu, mat: vẻ mặt
            if (S.kieu !== 'bai' || S.pha !== 'choi' || S.luot !== g || S.phaiBat) return fail('chưa tới lượt úp');
            const c = m.c;
            if (!Array.isArray(c) || c.length < 1 || c.length > TOI_DA || c.length > S.con[g] || new Set(c).size !== c.length || c.some(p => !Number.isInteger(p) || p < 0 || p >= TAY)) return fail('lá sai');
            if (S.up.some(u => u.g === g && u.c.some(p => c.includes(p)))) return fail('lá đã úp rồi');
            if (m.dau && !S.bua[g].dau) return fail('hết bùa');
            const them = c.length + (m.dau ? DAU : 0);
            if (m.dau) S.bua[g].dau = false;
            S.con[g] -= c.length;
            S.day = Math.min(S.ong, S.day + them);
            S.cuoi = { g, c: [...c] };
            S.up.push({ g, c: [...c], mat: m.mat || 0, that: null });
            toiLuot(S, g);
            su.push({ k: 'up', g, so: c.length, dau: !!m.dau, mat: m.mat || 0, day: S.day, them });
            return { ok: true, s: S, su };
        }
        if (m.k === 'keu') { // so con, con vật
            if (S.kieu !== 'xuc' || S.pha !== 'choi' || S.luot !== g || S.phaiBat) return fail('chưa tới lượt hô');
            if (!caoHon(S, m.so, m.con)) return fail('phải hô cao hơn');
            if (m.dau && !S.bua[g].dau) return fail('hết bùa');
            const them = 1 + (m.dau ? DAU : 0);
            if (m.dau) S.bua[g].dau = false;
            S.day = Math.min(S.ong, S.day + them);
            S.cuoi = { g, so: m.so, con: m.con };
            S.up.push({ g, so: m.so, con: m.con, mat: m.mat || 0, that: null });
            toiLuot(S, g);
            su.push({ k: 'keu', g, so: m.so, con: m.con, dau: !!m.dau, mat: m.mat || 0, day: S.day, them });
            return { ok: true, s: S, su };
        }
        if (m.k === 'soi') { // kính lúp: người tới lượt soi một lá, hoặc một viên, của người vừa đi
            if (S.pha !== 'choi' || S.luot !== g || !S.cuoi || S.cuoi.g === g) return fail('không soi được');
            if (!S.bua[g].soi) return fail('hết bùa');
            if (S.kieu === 'bai' ? !S.cuoi.c.includes(m.p) : !(Number.isInteger(m.p) && m.p >= 0 && m.p < TAY)) return fail('soi chỗ lạ');
            S.bua[g].soi = false;
            su.push({ k: 'soi', g, d: S.cuoi.g, p: m.p });
            return { ok: true, s: S, su };
        }
        if (m.k === 'bat') { // hô "Xạo!"
            if (S.pha !== 'choi' || S.luot !== g || !S.cuoi || S.cuoi.g === g) return fail('không có gì để bắt');
            S.bat = g; S.pha = 'lat'; S.mo = {}; S.ke.bat[g]++;
            su.push({ k: 'bat', g, d: S.cuoi.g });
            return { ok: true, s: S, su };
        }
        if (m.k === 'lat') { // lật: úp bài thì người bị bắt lật đúng các lá đã úp; xúc xắc thì mỗi người mở bát mình
            if (S.pha !== 'lat' || !S.cuoi) return fail('chưa ai bắt');
            const v = m.v, can = S.kieu === 'bai' ? S.cuoi.c.length : TAY, tran = S.kieu === 'bai' ? DE : 5;
            if (!Array.isArray(v) || v.length !== can || v.some(x => !Number.isInteger(x) || x < 0 || x > tran)) return fail('bài lạ');
            if (S.kieu === 'bai') {
                if (S.cuoi.g !== g) return fail('không phải bài của bạn');
                const xao = v.some(x => !dungLa(S, x)), thua = xao ? g : S.bat;
                S.up[S.up.length - 1].that = !xao;
                if (xao) S.ke.trung[S.bat]++; else S.ke.hut[S.bat]++;
                S.thua = thua; S.pha = 'dot';
                su.push({ k: 'lat', g, bat: S.bat, v: [...v], xao, thua, day: S.day });
                return { ok: true, s: S, su };
            }
            if (S.mo[g]) return fail('mở rồi');
            S.mo[g] = [...v];
            su.push({ k: 'mobat', g, v: [...v] });
            if (nguoiSong(S).every(x => S.mo[x])) {
                const { so, con, g: d } = S.cuoi, dem = demCon(S.mo, con, conLoc(S)), xao = dem < so, thua = xao ? d : S.bat;
                S.up[S.up.length - 1].that = !xao;
                if (xao) S.ke.trung[S.bat]++; else S.ke.hut[S.bat]++;
                S.thua = thua; S.pha = 'dot';
                su.push({ k: 'lat', g: d, bat: S.bat, dem, so, con, loc: conLoc(S), mo: { ...S.mo }, xao, thua, day: S.day });
            }
            return { ok: true, s: S, su };
        }
        if (m.k === 'do') { // đỡ pháo: người cùng phe nhận dây pháo về ống mình, mỗi người một lần mỗi ván
            if (!coTheDo(S, g)) return fail('không đỡ được');
            const cho = S.thua;
            S.do[g] = false; S.daDo = true; S.duocDo = cho; S.thua = g;
            su.push({ k: 'do', g, cho });
            return { ok: true, s: S, su };
        }
        if (m.k === 'dot') { // châm dây pháo. x trong [0,1) là số may rủi; nuoc: hắt gáo nước còn nửa dây
            if (S.pha !== 'dot' || S.thua !== g) return fail('không phải bạn châm');
            if (!(m.x >= 0 && m.x < 1)) return fail('thiếu may rủi');
            if (m.nuoc && !S.bua[g].nuoc) return fail('hết bùa');
            const goc = daiDay(S), dayDot = m.nuoc ? Math.ceil(goc / 2) : goc;
            if (m.nuoc) S.bua[g].nuoc = false;
            const conLai = S.ong - S.dot[g];
            const viTri = Math.floor(m.x * conLai); // quả đùng nằm đâu trong số pháo còn lại của người này
            const no = viTri < dayDot, truoc = S.dot[g];
            S.ke.phao[g] += no ? viTri + 1 : dayDot;
            let tra = null;
            if (no) {
                S.nhot[g]++;
                if (S.che !== 'giaothua') { S.song[g] = false; S.hang.unshift(g); S.noVong[g] = S.vong; S.dot[g] = S.ong; } else S.dot[g] = 0;
            } else {
                S.dot[g] += dayDot;
                if (S.le === 'thantai' && S.coBua) { // lá bùa đã dùng từ trước, không trả ngay gáo nước vừa hắt
                    // Không trả kính lúp: quy tắc máy chủ chỉ cho mỗi người soi một lần mỗi ván.
                    tra = ['nuoc', 'dau'].find(b => !S.bua[g][b] && !(b === 'nuoc' && m.nuoc)) || null;
                    if (tra) S.bua[g][tra] = true;
                }
            }
            su.push({ k: 'dot', g, day: dayDot, goc, nuoc: !!m.nuoc, no, qua: no ? viTri + 1 : dayDot, truoc, sau: S.dot[g], tra });
            sangVongMoi(S, su);
            return { ok: true, s: S, su };
        }
        return fail('nước lạ');
    }
    /** Dây pháo phải châm: vòng giao thừa và hô trật ngày kỵ vu oan thì gấp đôi, mưa phùn thì còn một nửa. */
    function daiDay(S) {
        let n = S.day;
        if (S.che === 'giaothua' && S.vong === VAN_GIAO_THUA) n *= 2;
        if (S.le === 'am') n = Math.ceil(n / 2);
        if (S.le === 'oan' && S.pha === 'dot' && S.thua === S.bat) n *= 2;
        return Math.min(S.ong, n);
    }
    /** Ghế g có đỡ được dây pháo đang chờ châm không. */
    const coTheDo = (S, g) => S.che === 'phe' && S.pha === 'dot' && !S.daDo && g !== S.thua && S.song[g] && S.do[g] && phe(g) === phe(S.thua);

    /** Vòng xong, bài được lật hết: ghi ai chém gió trót lọt. tay[g] là năm lá đã chia (chỉ dùng cho úp bài). */
    function soKet(S, tay) {
        if (S.kieu !== 'bai') return S;
        const s = sao(S);
        s.up.forEach(u => {
            if (!tay[u.g] || !u.c.every(p => Number.isInteger(tay[u.g][p]))) return;
            const that = u.c.every(p => dungLa(s, tay[u.g][p]));
            const biBat = u.that !== null; u.that = that;
            if (!that) { s.ke.xao[u.g]++; if (!biBat) s.ke.lot[u.g]++; }
        });
        return s;
    }
    /** Như trên cho trò xúc xắc: lời hô nào sai với các bát thật thì là chém. */
    function soKetXuc(S, bat) {
        if (S.kieu !== 'xuc') return S;
        const s = sao(S);
        s.up.forEach((u, i) => {
            const that = demCon(bat, u.con, conLoc(s)) >= u.so, biBat = i === s.up.length - 1 && u.that !== null;
            u.that = that; if (!that) { s.ke.xao[u.g]++; if (!biBat) s.ke.lot[u.g]++; }
        });
        return s;
    }

    // ---------- Xếp thẻ tên trên đầu người (chỉ là hình học, để đây cho kiểm được bằng node) ----------
    /**
     * Mỗi thẻ: x giữa, y đáy, rong, cao; uuTien thì được đứng đúng chỗ; truoc = độ lệch đang dùng.
     * Trả về chỗ đặt không cái nào đè cái nào, gần đầu người nhất, nằm trong khung { rong, tren, duoi }.
     */
    function xepThe(ds, { rong: W, tren, duoi }) {
        const dat = [], kep = (v, a, b) => Math.max(a, Math.min(b, v));
        const cham = (a, x, y) => dat.some(b => Math.abs(x - b.x) < (a.rong + b.rong) / 2 + 1 && y - a.cao < b.y + 1 && b.y - b.cao < y + 1);
        for (const a of [...ds].sort((m, n) => (n.uuTien || 0) - (m.uuTien || 0) || n.y - m.y)) {
            const trai = a.rong / 2 + 2, phai = W - a.rong / 2 - 2, cao = tren + a.cao;
            const x0 = kep(a.x, trai, phai), y0 = kep(a.y, cao, duoi);
            let x = x0, y = y0;
            if (cham(a, x0, y0)) { // thử sát bốn phía các thẻ đã đặt, lấy chỗ trống gần nhất
                const xs = [x0, trai, phai], ys = [y0, cao], cu = a.truoc;
                for (const b of dat) { const ke = (a.rong + b.rong) / 2 + 2; xs.push(b.x - ke, b.x + ke); ys.push(b.y - b.cao - 2, b.y + a.cao + 2); }
                if (cu) { xs.push(x0 + cu[0]); ys.push(y0 + cu[1]); }
                let tot = Infinity;
                for (const cx of xs) for (const cy of ys) {
                    if (cx < trai || cx > phai || cy < cao || cy > duoi || cham(a, cx, cy)) continue;
                    let gia = Math.abs(cx - x0) + Math.abs(cy - y0) * (cy > y0 ? 1.6 : 1); // đẩy xuống thì che mặt, nên đắt hơn
                    if (cu && Math.abs(cx - x0 - cu[0]) < 4 && Math.abs(cy - y0 - cu[1]) < 4) gia -= 24; // đang ở đâu thì ưu tiên ở yên
                    if (gia < tot) { tot = gia; x = cx; y = cy; }
                }
            }
            dat.push({ ...a, x, y, lech: [x - x0, y - y0] });
        }
        return dat;
    }

    /** Hai người trùng tên thì ghi thêm chỗ ngồi. ds: [{ n: tên, ghe: ghế ở bàn, từ 6 trở lên là máy }]. */
    function tenRieng(ds) {
        const khoa = x => String(x.n).trim().toLocaleLowerCase('vi'), dem = new Map();
        ds.forEach(x => dem.set(khoa(x), (dem.get(khoa(x)) || 0) + 1));
        return ds.map(x => (dem.get(khoa(x)) > 1 ? `${x.n} · ${x.ghe < 6 ? 'ghế ' + (x.ghe + 1) : 'máy'}` : x.n));
    }

    // ---------- Xác suất ----------
    /** Cơ nổ (0..1) khi châm một dây dài `day` mà người đó đã đốt `dot` quả trong ống `ong` quả. */
    const nguyCo = (dot, day, ong = ONG) => Math.min(1, Math.max(0, day) / Math.max(1, ong - dot));
    const toHop = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
    /** Khả năng một người cầm ít hơn `can` lá đúng, khi tay họ là TAY lá rút từ `tong` lá lạ trong đó có `dung` lá đúng. */
    function thieuLa(tong, dung, can) {
        let p = 0;
        for (let k = 0; k < Math.min(can, TAY + 1); k++) p += toHop(dung, k) * toHop(tong - dung, TAY - k) / toHop(tong, TAY);
        return Math.min(1, p);
    }
    /** Khả năng có ít nhất `can` viên trúng trong `n` viên úp, mỗi viên trúng `q`: 1/3 khi có con lộc, 1/6 khi không. */
    function duCon(n, can, q = 1 / 3) { if (can <= 0) return 1; if (can > n) return 0; let p = 0; for (let k = can; k <= n; k++) p += toHop(n, k) * q ** k * (1 - q) ** (n - k); return p; }

    // ---------- Họ hàng do máy chơi ----------
    // xao: hay chém cỡ nào. gan: dám hô "Xạo!" cỡ nào. tat: vẻ mặt lộ tẩy [lúc xạo, lúc thật]. ngo: đoán sai bao nhiêu.
    const HO_HANG = {
        co: { ten: 'Cô Út', xao: .24, gan: .1, tat: { mat: 1, xao: .72, that: .12 }, ngo: .3, cham: 1.6 },
        chu: { ten: 'Chú Ba', xao: .4, gan: .06, tat: { mat: 2, xao: .74, that: .2 }, ngo: .14, cham: 1 },
        bac: { ten: 'Bác Cả', xao: .17, gan: -.06, tat: { mat: 3, xao: .55, that: .12 }, ngo: .08, cham: 1.2 },
        ba: { ten: 'Bà Nội', xao: .3, gan: 0, tat: { mat: 1, xao: .16, that: .58 }, ngo: .03, cham: 1.05 } // bà diễn ngược
    };
    const MAT = ['Tỉnh bơ', 'Toát mồ hôi', 'Thề thốt', 'Liếc ngang', 'Cười đểu'];
    /** Vẻ mặt đi kèm lượt đi của máy. */
    function vanMat(ai, xao, random = Math.random) {
        const t = HO_HANG[ai]?.tat; if (!t) return 0;
        if (random() < (xao ? t.xao : t.that)) return t.mat;
        return random() < .08 ? 4 : 0;
    }

    /** Máy tính nước đi. tay: năm lá hoặc năm viên của mình. nhin: thứ vừa soi được. */
    function may(S, g, tay, ai = 'chu', { random = Math.random, nhin = null } = {}) {
        const nguoi = HO_HANG[ai] || HO_HANG.chu;
        if (S.pha === 'lat') {
            if (S.kieu === 'bai') return S.cuoi?.g === g ? { k: 'lat', g, v: S.cuoi.c.map(p => tay[p]) } : null;
            return S.song[g] && !S.mo[g] ? { k: 'lat', g, v: [...tay] } : null;
        }
        if (S.pha === 'dot' && S.thua === g) {
            const day = daiDay(S), co = nguyCo(S.dot[g], day, S.ong);
            return { k: 'dot', g, x: random(), nuoc: S.bua[g].nuoc && day >= 3 && (co >= .45 || day >= S.ong * 7 / 12) };
        }
        if (S.pha === 'dot') return mayDo(S, g);
        if (S.pha !== 'choi' || S.luot !== g) return null;
        return S.kieu === 'xuc' ? mayXuc(S, g, tay, nguoi, ai, random, nhin) : mayBai(S, g, tay, nguoi, ai, random, nhin);
    }
    /** Máy cùng phe đỡ khi người kia nguy hơn mình hẳn. */
    function mayDo(S, g) {
        if (!coTheDo(S, g)) return null;
        const day = daiDay(S), ho = nguyCo(S.dot[S.thua], day, S.ong), minh = nguyCo(S.dot[g], day, S.ong);
        return ho >= .4 && minh <= ho - .2 ? { k: 'do', g } : null;
    }
    function nguongBat(S, g, d, nguoi) { // đáng hô "Xạo!" khi khả năng họ chém cao hơn ngưỡng này
        const day = daiDay(S), minhNo = nguyCo(S.dot[g], day, S.ong), hoNo = nguyCo(S.dot[d], day, S.ong);
        return { minhNo, nguong: (minhNo + .12) / (minhNo + hoNo + .24) - nguoi.gan };
    }
    function mayBai(S, g, tay, nguoi, ai, random, nhin) {
        const dung = x => dungLa(S, x);
        const daUp = new Set(S.up.filter(u => u.g === g).flatMap(u => u.c));
        const conTay = tay.map((x, p) => p).filter(p => !daUp.has(p) && tay[p] !== null && tay[p] !== undefined);
        const that = conTay.filter(p => dung(tay[p])), gia = conTay.filter(p => !dung(tay[p]));
        if (S.cuoi && S.cuoi.g !== g) {
            const d = S.cuoi.g, bai = bo(S.n), tongDung = bai.filter(dung).length;
            const minhDung = tay.filter(x => x !== null && x !== undefined && dung(x)).length;
            const daKeu = S.up.filter(u => u.g === d).reduce((n, u) => n + u.c.length, 0);
            // Cầm không đủ lá đúng so với số đã kêu thì chắc chắn có lá giả; còn lại tính thêm thói chém của người ta.
            const thieu = thieuLa(bai.length - TAY, Math.max(0, tongDung - minhDung), daKeu);
            let p = thieu + (1 - thieu) * (.2 + .06 * (S.cuoi.c.length - 1)) + (random() - .5) * nguoi.ngo * 2;
            if (nhin !== null) p = dung(nhin) ? p * (S.cuoi.c.length > 1 ? .7 : 0) : 1;
            const { minhNo, nguong: n0 } = nguongBat(S, g, d, nguoi), nguong = n0 + (that.length ? .06 : -.14);
            if (S.phaiBat || p > nguong) return { k: 'bat', g };
            if (S.bua[g].soi && nhin === null && p > nguong - .16 && minhNo >= .25) return { k: 'soi', g, p: S.cuoi.c[Math.floor(random() * S.cuoi.c.length)] };
        }
        if (S.phaiBat || !conTay.length) return S.cuoi ? { k: 'bat', g } : null;
        let c;
        if (!that.length || (gia.length && random() < nguoi.xao)) {
            c = tron(gia, random).slice(0, !that.length ? (random() < .72 ? 1 : 2) : 1);
            if (that.length && random() < nguoi.xao * .5) c = [...c, that[0]].slice(0, TOI_DA); // trộn thật giả
        } else {
            const thuong = that.filter(p => tay[p] !== DE), uuTien = thuong.length ? thuong : that; // giữ Dê Lộc phòng khi bí
            c = tron(uuTien, random).slice(0, Math.max(1, Math.min(uuTien.length, random() < .55 ? 1 : random() < .75 ? 2 : 3)));
        }
        if (!c.length) c = [conTay[0]];
        const xaoThat = c.some(p => !dung(tay[p]));
        const dau = S.bua[g].dau && !xaoThat && c.length >= 2 && S.day <= S.ong * 7 / 12 && random() < .45; // châm dầu lúc nói thật để gài
        return { k: 'up', g, c, mat: vanMat(ai, xaoThat, random), dau };
    }
    function mayXuc(S, g, tay, nguoi, ai, random, nhin) {
        const loc = conLoc(S), q = loc < 0 ? 1 / 6 : 1 / 3;
        const coMinh = con => tay.filter(v => v === con || v === loc).length;
        const lạ = tongVien(S) - TAY;
        if (S.cuoi && S.cuoi.g !== g) {
            const { so, con, g: d } = S.cuoi;
            let p = 1 - duCon(lạ - (nhin === null ? 0 : 1), so - coMinh(con) - (nhin === con || nhin === loc ? 1 : 0), q); // khả năng lời hô trước là sai
            // Người ta hô con nào thường vì có con đó trong bát.
            p = Math.max(0, p - .1) + (random() - .5) * nguoi.ngo * 2;
            const { minhNo, nguong } = nguongBat(S, g, d, nguoi);
            if (S.phaiBat || p > nguong + .06) return { k: 'bat', g };
            if (S.bua[g].soi && nhin === null && p > nguong - .14 && minhNo >= .25) return { k: 'soi', g, p: Math.floor(random() * TAY) };
        }
        if (S.phaiBat) return { k: 'bat', g };
        const ung = [];
        for (let con = 0; con < 6; con++) {
            if (con === S.mon) continue;
            let thap = thapNhat(S, con); if (!thap) continue;
            if (!S.cuoi) thap = Math.max(thap, coMinh(con) + Math.round(lạ * q) - 2); // mở màn thì hô sát sức bát, đừng đếm từ một
            for (let so = thap; so <= Math.min(thap + 1, tongVien(S)); so++) ung.push({ so, con, p: duCon(lạ, so - coMinh(con), q) });
        }
        if (!ung.length) return { k: 'bat', g };
        ung.sort((a, b) => b.p - a.p || a.so - b.so);
        let chon = ung[Math.floor(random() * Math.min(3, ung.length))];
        if (random() < nguoi.xao) { const lieu = ung.filter(u => u.p < .45 && u.so <= (S.cuoi ? S.cuoi.so + 1 : Math.ceil(tongVien(S) / 3))); if (lieu.length) chon = lieu[Math.floor(random() * lieu.length)]; }
        // Đến lời hô chắc ăn cũng không còn thì bắt luôn còn hơn hô bừa.
        if (S.cuoi && S.cuoi.g !== g && ung[0].p < .14 && random() < .8) return { k: 'bat', g };
        const xao = chon.p < .5;
        const dau = S.bua[g].dau && chon.p > .8 && S.day <= S.ong * 7 / 12 && random() < .35;
        return { k: 'keu', g, so: chon.so, con: chon.con, mat: vanMat(ai, xao, random), dau };
    }

    return { tenRieng, xepThe, ONG, ONG_TEP, TAY, TOI_DA, MOI, DAU, DE, MON, CON, HINH_CON, MAT, VAN_GIAO_THUA, CHE, BIEN_CO, phe, dungLa, conLoc, coTheDo, mayDo, bo, bam, tiLe, tron, chia, tao, di, soKet, soKetXuc, daiDay, nguyCo, thieuLa, duCon, demCon, caoHon, thapNhat, tongVien, may, vanMat, HO_HANG, nguoiSong, ke, keTiep };
})();
if (typeof module !== 'undefined') module.exports = PhaoCore;
