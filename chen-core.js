// Chen Chợ Tết: luật chơi và họ hàng do máy đi. Thuần tính toán nên chạy được bằng node.
// Cả bàn cùng lúc chọn một lá bước và chỗ tới, lật ra rồi đi. Tới sạp một mình thì được hàng, đụng nhau
// thì người đi ít bước hơn tới trước. Mọi may rủi đều sinh từ một hạt giống, nên máy nào tính cũng ra như nhau.
const ChenCore = (() => {
    // ---------- Bàn: chợ lớn 45 ô, phố ngoài một vòng, hai phố giữa cắt nhau ở đình ----------
    // Chữ: N nhà, D đình, O ông đồ, P pháo, B bầu cua, h q b t sạp hoa, quả, bánh, tạp. Dấu chấm là khoảng trống.
    const BAN_DO = [
        'NhhOqqN',
        'h..h..q',
        'B..q..q',
        'h..t..P',
        't..O..q',
        'PqbDthO',
        'b..b..t',
        'b..t..t',
        'B..q..B',
        'b..b..t',
        'NbbPttN'
    ];
    const RONG = BAN_DO[0].length, CAO = BAN_DO.length;
    const KIEU = { N: { k: 'nha' }, D: { k: 'dinh' }, O: { k: 'do' }, P: { k: 'phao' }, B: { k: 'baucua' }, h: { k: 'sap', loai: 'hoa' }, q: { k: 'sap', loai: 'qua' }, b: { k: 'sap', loai: 'banh' }, t: { k: 'sap', loai: 'tap' } };
    const TILES = BAN_DO.flatMap((hang, y) => [...hang].flatMap((c, x) => c === '.' ? [] : [{ ...KIEU[c], x, y }]));
    const N = TILES.length;
    const oTai = (x, y) => TILES.findIndex(t => t.x === x && t.y === y);
    const NEXT = TILES.map(t => [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => oTai(t.x + dx, t.y + dy)).filter(i => i >= 0)); // ô kề
    const HOMES = [oTai(0, CAO - 1), oTai(RONG - 1, 0), oTai(0, 0), oTai(RONG - 1, CAO - 1)]; // ghế 0 góc dưới trái; hai người thì ngồi chéo góc
    const STALLS = TILES.map((t, i) => t.k === 'sap' ? i : -1).filter(i => i >= 0);
    // Đi đúng c bước, không quay ngược lại bước vừa đi. Trả về ô tới được, kèm đường đi (đường gặp trước).
    const nho = new Map();
    function ways(from, c) {
        const key = from * 16 + c;
        if (!nho.has(key)) {
            const out = new Map();
            const walk = (at, prev, path) => { if (path.length > c) { if (!out.has(at)) out.set(at, path.slice()); return; } for (const n of NEXT[at]) if (n !== prev) { path.push(n); walk(n, at, path); path.pop(); } };
            walk(from, -1, [from]); nho.set(key, out);
        }
        return nho.get(key);
    }
    const path = (from, to, c) => ways(from, c).get(to);

    // ---------- Hàng Tết ----------
    const FRUITS = ['mangcau', 'dua', 'dudu', 'xoai']; // mâm "cầu vừa đủ xài"
    const CHU = { mangcau: 'Cầu', dua: 'Vừa', dudu: 'Đủ', xoai: 'Xài' };
    const CAKE = ['la', 'nep', 'nhan'];
    const FLOWERS = ['dao', 'mai'];
    // Hàng bánh cho đúng thứ mình còn thiếu, nên sạp chỉ bày "đồ gói bánh"
    const BAG = { qua: FRUITS, banh: ['banh'], hoa: FLOWERS, tap: ['ga', 'lixi', 'do', 'lixi'] };
    const NAMES = { mangcau: 'Mãng cầu', dua: 'Dừa', dudu: 'Đu đủ', xoai: 'Xoài', banh: 'Đồ gói bánh', la: 'Lá dong', nep: 'Gạo nếp', nhan: 'Nhân thịt', dao: 'Cành đào', mai: 'Cành mai', ga: 'Gà cúng', lixi: 'Lì xì', do: 'Vế đối' };
    const FRUIT_POINTS = [0, 1, 3, 7, 12];
    const CAKE_POINTS = 10, PAIR_POINTS = 8, GA_POINTS = 4, HOA_FIRST = 6, HOA_SECOND = 3;
    const SWEET_MAX = 4, PHAO_MAX = 2;
    const moHang = n => n * 2 + 9; // số sạp mở mỗi phiên
    const VANG = 4; // sạp vàng: phiên nào cũng có một, ai giành được thêm lộc

    // ---------- Người đi chợ: mỗi người một mẹo ----------
    const CHARS = {
        ba: { ten: 'Bà Nội', meo: 'Mặc cả', ta: 'Đụng nhau mà bằng bước thì Bà được hàng.' },
        bac: { ten: 'Bác Cả', meo: 'Vườn nhà', ta: 'Vào chợ đã có sẵn một trái trong giỏ và 2 lộc.' },
        chu: { ten: 'Chú Ba', meo: 'Gan cóc tía', ta: 'Dính pháo thì được đền 2 lộc.' },
        co: { ten: 'Cô Út', meo: 'Duyên chợ', ta: 'Bị chen mất hàng vẫn được dúi 3 lộc.' },
        ti: { ten: 'Tí', meo: 'Nhanh nhảu', ta: 'Giành nhau ở sạp thường thì được tính như đi ít hơn một bước.' },
        na: { ten: 'Na', meo: 'Khéo tay', ta: 'Mỗi nồi bánh chưng được thêm 5 lộc.' },
        hai: { ten: 'Anh Hai', meo: 'Trùm pháo', ta: 'Mang sẵn 2 quả pháo.' },
        tu: { ten: 'Chị Tư', meo: 'Mát tay hoa', ta: 'Mỗi cành hoa được thêm 1 lộc.' }
    };

    // ---------- Chuyện trong phiên chợ ----------
    const EVENTS = {
        lan: { ten: 'Múa lân', ta: 'Lân ghé một sạp: ai tới đó cũng được thêm 5 lộc.' },
        hoa: { ten: 'Chợ hoa xả hàng', ta: 'Phiên này sạp hoa cho hẳn hai cành.' },
        phaomung: { ten: 'Đốt pháo mừng', ta: 'Cả bàn được phát thêm một quả pháo.' },
        giup: { ten: 'Hàng xóm dúi lộc', ta: 'Ai đang ít lộc nhất được dúi thêm 4 lộc.' },
        giaothua: { ten: 'Phiên giao thừa', ta: 'Phiên cuối! Mọi sạp kèm thêm 3 lộc.' }
    };

    // ---------- Số ngẫu nhiên đi theo hạt giống ----------
    function mix(...parts) {
        let h = 2166136261;
        for (const ch of parts.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
        h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909);
        return (h ^ h >>> 16) >>> 0;
    }
    const below = (n, ...parts) => mix(...parts) % n;
    const chance = (...parts) => mix(...parts) / 4294967296;

    // ---------- Ván ----------
    const teamOf = (S, g) => S.doi ? g % 2 : g;
    const same = (S, a, b) => teamOf(S, a) === teamOf(S, b);
    const fullHand = () => [1, 2, 3, 4, 5, 6];
    // Số bước đem ra so khi đụng nhau
    const reach = (S, g, c, i) => c - (S.p[g].nv === 'ti' && i !== S.vang ? 1 : 0); // i: ô đang giành
    const eventAt = (S, r) => {
        if (r === S.rounds) return 'giaothua';
        if (r % 3 !== 0) return '';
        const order = ['lan', 'hoa', 'phaomung', 'giup'];
        for (let i = order.length - 1; i > 0; i--) { const j = below(i + 1, S.hat, 'thutu', i);[order[i], order[j]] = [order[j], order[i]]; }
        return order[(r / 3 - 1) % order.length];
    };

    /** players: [{ nv }] theo ghế. rounds: số phiên. doi: chia đội Nội Ngoại. hat: hạt giống của ván. */
    function create({ players, rounds = 10, doi = false, hat = 1 }) {
        const n = players.length;
        const S = {
            n, rounds, doi: !!(doi && n === 4), hat: String(hat), seed: mix('chen', hat), r: 1, het: false,
            p: players.map((p, g) => ({ nv: CHARS[p.nv] ? p.nv : 'ti', pos: HOMES[g], nha: HOMES[g], tay: fullHand(), phao: p.nv === 'hai' ? 2 : 1, gio: {}, loc: 0, chen: 0 })),
            sap: TILES.map(() => null), su: '', lan: -1, vang: -1
        };
        S.p.forEach((p, g) => { if (p.nv === 'bac') { p.gio[FRUITS[below(FRUITS.length, S.hat, 'vuon', g)]] = 1; p.loc = 2; } });
        open(S);
        return S;
    }
    // Mở một phiên: bày hàng lên sạp trống, công bố chuyện của phiên.
    function open(S, vua = []) { // vua: sạp vừa bán xong, phiên này chưa kịp bày lại
        S.su = eventAt(S, S.r);
        // Mở thêm sạp cho đủ số, ưu tiên sạp đang đóng lâu nhất (theo thứ tự xáo của phiên này)
        // Chợ mở gần người: ô càng nhiều người tới được thì càng dễ mở sạp
        const toi = S.p.map(p => new Set(p.tay.flatMap(c => [...ways(p.pos, c).keys()]))), dong_nguoi = i => toi.filter(t => t.has(i)).length;
        const diem = i => Math.min(2, dong_nguoi(i)) * 900 + below(1400, S.seed, 'mo', S.r, i);
        const mo = STALLS.filter(i => S.sap[i]).length, dong = STALLS.filter(i => !S.sap[i] && !vua.includes(i)).sort((a, b) => diem(b) - diem(a));
        for (const i of dong.slice(0, Math.max(0, moHang(S.n) - mo))) {
            const bag = BAG[TILES[i].loai];
            S.sap[i] = { h: bag[below(bag.length, S.seed, 'hang', S.r, i)], l: 0 };
        }
        const coHang = STALLS.filter(i => S.sap[i]);
        const hot = i => dong_nguoi(i) * 1000 + below(900, S.seed, 'vang', S.r, i);
        S.vang = coHang.reduce((a, b) => hot(b) > hot(a) ? b : a, coHang[0]);
        S.lan = S.su === 'lan' ? coHang[below(coHang.length, S.seed, 'lan', S.r)] : -1;
    }

    // Một lá đi được tới vài ô, tuỳ rẽ lối nào.
    const options = (S, g) => S.p[g].tay.flatMap(c => [...ways(S.p[g].pos, c).keys()].map(to => ({ c, to })));
    const legal = (S, g, move) => !!move && S.p[g].tay.includes(move.c) && ways(S.p[g].pos, move.c).has(move.to) && (move.q == null || move.q < 0 || (S.p[g].phao > 0 && STALLS.includes(move.q)));
    /** Nước mặc định khi ai đó để hết giờ: lá to nhất, lối đầu tiên, không đặt pháo. */
    const fallback = (S, g) => { const c = Math.max(...S.p[g].tay); return { c, to: ways(S.p[g].pos, c).keys().next().value, q: -1 }; };

    // ---------- Tính lộc ----------
    /** Giỏ hàng của một người, hoặc cả đội nếu chơi đội. */
    function basket(S, g) {
        const gio = {};
        S.p.forEach((p, i) => { if (same(S, g, i)) for (const [h, k] of Object.entries(p.gio)) gio[h] = (gio[h] || 0) + k; });
        return gio;
    }
    const crew = (S, g) => S.p.map((_, i) => i).filter(i => same(S, g, i));
    function parts(S, g, gio = basket(S, g)) {
        const has = h => gio[h] || 0, members = crew(S, g), perk = nv => members.some(i => S.p[i].nv === nv);
        let qua = 0;
        for (let lop = 1; ; lop++) { const k = FRUITS.filter(f => has(f) >= lop).length; if (!k) break; qua += FRUIT_POINTS[k]; }
        const noi = Math.min(...CAKE.map(has)), banh = noi * (CAKE_POINTS + (perk('na') ? 5 : 0));
        const doiCau = Math.floor(has('do') / 2), doi = doiCau * PAIR_POINTS + has('do') % 2;
        const canh = has('dao') + has('mai'), hoa = canh * (perk('tu') ? 2 : 1), ga = has('ga') * GA_POINTS;
        return { qua, banh, noi, doi, hoa, canh, ga, loc: members.reduce((s, i) => s + S.p[i].loc, 0) };
    }
    /** Thưởng nhà nhiều hoa nhất, nhì. Bằng nhau thì mỗi nhà đều được; không có cành nào thì không thưởng. */
    function flowerBonus(S) {
        const teams = [...new Set(S.p.map((_, g) => teamOf(S, g)))];
        const canh = Object.fromEntries(teams.map(t => [t, parts(S, S.p.findIndex((_, g) => teamOf(S, g) === t)).canh]));
        const ranks = [...new Set(Object.values(canh).filter(c => c > 0))].sort((a, b) => b - a);
        return Object.fromEntries(teams.map(t => [t, canh[t] && canh[t] === ranks[0] ? HOA_FIRST : canh[t] && canh[t] === ranks[1] && teams.length > 2 ? HOA_SECOND : 0]));
    }
    function score(S, g, bonus = S.het) {
        const x = parts(S, g), thuong = bonus ? flowerBonus(S)[teamOf(S, g)] : 0;
        return { ...x, thuong, tong: x.qua + x.banh + x.doi + x.hoa + x.ga + x.loc + thuong };
    }
    function ranking(S) {
        const teams = [...new Set(S.p.map((_, g) => teamOf(S, g)))];
        const rows = teams.map(t => { const ghe = S.p.map((_, g) => g).filter(g => teamOf(S, g) === t); return { doi: t, ghe, ...score(S, ghe[0]) }; });
        rows.sort((a, b) => b.tong - a.tong || b.canh - a.canh || b.loc - a.loc);
        rows.forEach((row, i) => { row.hang = i && row.tong === rows[i - 1].tong && row.canh === rows[i - 1].canh && row.loc === rows[i - 1].loc ? rows[i - 1].hang : i; });
        return rows;
    }

    // ---------- Lật bài: giải quyết một phiên ----------
    /**
     * moves[g] = { c: lá bước, to: ô tới, q: ô đặt pháo hoặc -1 }. muoi: số khó đoán trước (giờ máy chủ) trộn vào hạt giống phiên sau.
     * Trả về { S, ev }: trạng thái mới và diễn biến theo đúng thứ tự để màn hình diễn lại.
     */
    function resolve(prev, moves, muoi = 0) {
        const S = JSON.parse(JSON.stringify(prev)), ev = [];
        if (S.het) return { S, ev };
        const play = S.p.map((_, g) => legal(prev, g, moves[g]) ? { c: moves[g].c, to: moves[g].to, q: moves[g].q ?? -1 } : fallback(prev, g));
        if (S.su === 'phaomung') S.p.forEach((p, g) => { if (p.phao < PHAO_MAX) { p.phao++; ev.push({ t: 'muaphao', g, i: -1, them: 1, l: 0 }); } });
        if (S.su === 'giup') {
            const tong = S.p.map((_, g) => score(S, g, false).tong), min = Math.min(...tong);
            const duoc = S.p.map((_, g) => g).filter((g, i, all) => tong[g] === min && all.findIndex(x => tong[x] === min && same(S, x, g)) === i);
            duoc.forEach(g => { S.p[g].loc += 4; ev.push({ t: 'giup', g, l: 4 }); });
        }
        play.forEach((m, g) => { if (m.q >= 0) S.p[g].phao--; });
        const to = play.map(m => m.to);
        ev.push({ t: 'di', di: play.map((m, g) => ({ g, c: m.c, tu: prev.p[g].pos, to: to[g], qua: path(prev.p[g].pos, to[g], m.c) })) });
        S.p.forEach((p, g) => { p.pos = to[g]; });

        const at = i => S.p.map((_, g) => g).filter(g => to[g] === i), vua = [];
        for (let i = 0; i < N; i++) {
            const den = at(i), tile = TILES[i];
            const phao = play.map((m, g) => m.q === i ? g : -1).filter(g => g >= 0);
            if (tile.k !== 'sap') {
                if (!den.length) continue;
                if (tile.k === 'dinh') den.forEach(g => { S.p[g].loc += 3; ev.push({ t: 'dinh', g, i, l: 3 }); });
                else if (tile.k === 'do') den.forEach(g => { S.p[g].gio.do = (S.p[g].gio.do || 0) + 1; ev.push({ t: 'do', g, i }); });
                else if (tile.k === 'phao') den.forEach(g => { const them = S.p[g].phao < PHAO_MAX ? 1 : 0; S.p[g].phao += them; if (!them) S.p[g].loc += 2; ev.push({ t: 'muaphao', g, i, them, l: them ? 0 : 2 }); });
                else if (tile.k === 'baucua') den.forEach(g => {
                    const chon = below(6, S.seed, 'con', S.r, g), lac = [0, 1, 2].map(k => below(6, S.seed, 'lac', S.r, g, k)), trung = lac.filter(x => x === chon).length, l = 2 + 2 * trung;
                    S.p[g].loc += l; ev.push({ t: 'baucua', g, i, chon, lac, l });
                });
                else if (tile.k === 'nha') { // về nhà mình thì được mẹ dúi lộc, ghé nhà người ta là xông đất, cả hai cùng vui
                    den.forEach(g => {
                        const chu = HOMES.indexOf(i);
                        if (chu === g) { S.p[g].loc += 3; ev.push({ t: 'venha', g, i, l: 3 }); }
                        else if (chu < S.n) { S.p[g].loc += 2; S.p[chu].loc += 1; ev.push({ t: 'xongdat', g, chu, i, l: 2 }); }
                        else { S.p[g].loc += 1; ev.push({ t: 'dinh', g, i, l: 1 }); }
                    });
                }
                continue;
            }
            if (i === S.lan) den.forEach(g => { S.p[g].loc += 5; ev.push({ t: 'lan', g, i, l: 5 }); });
            const sot = den.filter(g => phao.length && !phao.some(o => same(S, o, g)));
            if (phao.length) ev.push({ t: 'phao', i, chu: phao, sot });
            sot.filter(g => S.p[g].nv === 'chu').forEach(g => { S.p[g].loc += 2; ev.push({ t: 'den', g, i, l: 2 }); });
            const tranh = den.filter(g => !sot.includes(g));
            const stall = S.sap[i];
            if (!stall) continue; // sạp đóng cửa: tới thì ngắm thôi
            if (!tranh.length) { stall.l = Math.min(SWEET_MAX, stall.l + 1); continue; }
            const nho = Math.min(...tranh.map(g => reach(prev, g, play[g].c, i)));
            let thang = tranh.filter(g => reach(prev, g, play[g].c, i) === nho);
            if (thang.length > 1) {
                const ba = thang.filter(g => S.p[g].nv === 'ba');
                if (ba.length === 1) { thang = ba; }
                else if (thang.every(g => same(S, g, thang[0]))) thang = [thang[0]];
            }
            const winner = thang.length === 1 ? thang[0] : -1;
            const thua = tranh.filter(g => g !== winner && (winner < 0 || !same(S, g, winner)));
            if (tranh.length > 1) {
                ev.push({ t: 'chen', i, ai: tranh, thang: winner });
                thua.forEach(g => { const l = S.p[g].nv === 'co' ? 3 : 1; S.p[g].loc += l; S.p[g].chen++; ev.push({ t: 'anui', g, i, l }); });
            }
            if (winner < 0) { stall.l = Math.min(SWEET_MAX, stall.l + 1); continue; }
            const p = S.p[winner], vang = i === prev.vang, them = stall.l + (vang ? VANG : 0) + (S.su === 'giaothua' ? 3 : 0), count = S.su === 'hoa' && tile.loai === 'hoa' ? 2 : 1;
            const gioNay = basket(S, winner), h = stall.h === 'banh' ? [...CAKE].sort((a, b) => (gioNay[a] || 0) - (gioNay[b] || 0))[0] : stall.h;
            const truoc = parts(S, winner);
            let lixi = 0;
            if (h === 'lixi') { lixi = [3, 3, 4, 4, 5, 5, 6, 8][below(8, S.seed, 'lixi', S.r, i)]; p.loc += lixi; }
            else p.gio[h] = (p.gio[h] || 0) + count;
            p.loc += them;
            const sau = parts(S, winner);
            ev.push({ t: 'hang', g: winner, i, h, so: h === 'lixi' ? 0 : count, lixi, them, vang });
            if (sau.noi > truoc.noi) ev.push({ t: 'noibanh', g: winner, so: sau.noi });
            const du = gio => FRUITS.every(f => (gio[f] || 0) >= 1);
            if (FRUITS.includes(h) && du(basket(S, winner)) && basket(S, winner)[h] === 1) ev.push({ t: 'ngu_qua', g: winner });
            if (h === 'do' && basket(S, winner).do % 2 === 0) ev.push({ t: 'doicau', g: winner });
            S.sap[i] = null; vua.push(i);
        }
        // Lá đã đi thì bỏ; còn một lá thì nhận lại cả bộ
        S.p.forEach((p, g) => { p.tay.splice(p.tay.indexOf(play[g].c), 1); if (p.tay.length <= 1) { p.tay = fullHand(); ev.push({ t: 'botay', g }); } });
        if (S.r >= S.rounds) { S.het = true; ev.push({ t: 'het' }); return { S, ev }; }
        S.r++; S.seed = mix(S.seed, muoi, play.map(m => m.c + ':' + m.to + ':' + m.q).join(','));
        open(S, vua);
        return { S, ev };
    }

    // ---------- Máy đi chợ ----------
    const WORTH = { dinh: 3, baucua: 3, phao: 1.6, nha: 1 };
    /** Một món hàng đáng giá bao nhiêu với người này, tính cả cơ hội ghép bộ về sau. */
    function worth(S, g, h, so = 1) {
        const gio = basket(S, g), now = parts(S, g, gio), add = { ...gio, [h]: (gio[h] || 0) + so }, next = parts(S, g, add);
        const delta = (next.qua + next.banh + next.doi + next.hoa + next.ga) - (now.qua + now.banh + now.doi + now.hoa + now.ga);
        const left = Math.max(0, S.rounds - S.r) / Math.max(1, S.rounds);
        if (h === 'lixi') return 4.6;
        if (h === 'banh') { const have = CAKE.map(x => gio[x] || 0), low = Math.min(...have), miss = have.filter(x => x === low).length; return miss === 1 ? CAKE_POINTS : 3.6 * left + .4; }
        if (h === 'do') return delta + ((gio.do || 0) % 2 ? 0 : 3 * left);
        if (FLOWERS.includes(h)) return delta + 1.4 * so;
        if (FRUITS.includes(h)) return delta + 1.6 * left;
        return delta;
    }
    function tileValue(S, g, i) {
        const tile = TILES[i];
        if (tile.k === 'sap') {
            const stall = S.sap[i];
            if (!stall) return 0;
            return worth(S, g, stall.h, S.su === 'hoa' && tile.loai === 'hoa' ? 2 : 1) + (i === S.vang ? VANG : 0) + stall.l + (S.su === 'giaothua' ? 3 : 0) + (i === S.lan ? 5 : 0);
        }
        if (tile.k === 'do') return worth(S, g, 'do');
        if (tile.k === 'phao') return S.p[g].phao < PHAO_MAX ? WORTH.phao : 2;
        if (tile.k === 'nha') { const chu = HOMES.indexOf(i); return chu === g ? 3 : chu < S.n ? 1.8 : 1; }
        return WORTH[tile.k] || 0;
    }
    // Đoán đối thủ sẽ đi đâu: chỗ càng đáng giá càng dễ chọn, lá nhỏ được ưa hơn một chút.
    function guess(S, o) {
        const opts = options(S, o).map(x => ({ ...x, v: tileValue(S, o, x.to) }));
        const w = opts.map(x => Math.exp(x.v / 2.2)), sum = w.reduce((a, b) => a + b, 0);
        return opts.map((x, k) => ({ ...x, p: w[k] / sum }));
    }
    const near = (S, i) => [1, 2, 3].reduce((n, c) => n + [...ways(i, c).keys()].filter(to => S.sap[to]).length, 0);
    /** skill 0..1: càng cao càng ít đi ẩu. rnd: hàm số ngẫu nhiên [0, 1). */
    function bot(S, g, skill = .7, rnd = Math.random) {
        const foes = S.p.map((_, i) => i).filter(i => !same(S, i, g)).map(o => ({ o, opts: guess(S, o) }));
        const scored = options(S, g).map(x => {
            let v = 0;
            const value = tileValue(S, g, x.to), stall = TILES[x.to].k === 'sap' && !!S.sap[x.to];
            if (stall) {
                let win = 1;
                for (const f of foes) {
                    const mine = reach(S, g, x.c, x.to), beat = f.opts.filter(y => y.to === x.to && (reach(S, f.o, y.c, x.to) < mine || (reach(S, f.o, y.c, x.to) === mine && S.p[g].nv !== 'ba'))).reduce((s, y) => s + y.p, 0);
                    win *= 1 - beat * (.35 + .65 * skill);
                }
                const lanBonus = x.to === S.lan ? 5 : 0;
                v += lanBonus + (value - lanBonus) * win + (1 - win);
            } else v += value;
            v += skill * .18 * near(S, x.to); // đứng chỗ gần nhiều sạp thì phiên sau dễ chọn
            // Lá nhỏ là vũ khí giành hàng: đừng phí vào chỗ rẻ
            v -= skill * Math.max(0, 4 - x.c) * (value < 3 ? .8 : .15);
            return { ...x, v: v + (rnd() - .5) * (1 - skill) * 9 };
        }).sort((a, b) => b.v - a.v);
        const pick = scored[0];
        let q = -1;
        if (S.p[g].phao > 0 && foes.length) {
            const urgency = S.r / S.rounds > .7 ? .8 : 1;
            const traps = STALLS.filter(i => i !== pick.to && S.sap[i]).map(i => {
                let v = 0;
                for (const f of foes) { v += f.opts.filter(y => y.to === i).reduce((s, y) => s + y.p, 0) * Math.max(0, tileValue(S, f.o, i)); }
                return { i, v: v * (foes.length > 1 ? 1 : 1.4) };
            }).sort((a, b) => b.v - a.v);
            if (traps[0] && traps[0].v > (3.2 + 2.5 * skill) * urgency && rnd() < .3 + .5 * skill) q = traps[Math.min(traps.length - 1, rnd() < skill ? 0 : 1)].i;
        }
        return { c: pick.c, to: pick.to, q };
    }

    return { TILES, N, HOMES, STALLS, NEXT, RONG, CAO, VANG, ways, path, reach, moHang, CHU, FRUITS, CAKE, FLOWERS, NAMES, CHARS, EVENTS, FRUIT_POINTS, CAKE_POINTS, PAIR_POINTS, GA_POINTS, HOA_FIRST, HOA_SECOND, create, resolve, options, legal, fallback, score, ranking, basket, parts, flowerBonus, teamOf, same, bot, guess, tileValue, eventAt, mix, below };
})();
if (typeof module !== 'undefined') module.exports = ChenCore;
