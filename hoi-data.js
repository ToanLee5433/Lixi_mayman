// Nội dung và luật chơi của Hội xuân. Không đụng tới trang, mạng hay phòng lì xì,
// nên chạy thẳng được trong tests/hoi-logic.cjs.
const HoiData = (() => {
    const random = n => {
        if (typeof crypto === 'undefined' || !crypto.getRandomValues) return Math.floor(Math.random() * n);
        // Bỏ phần dư để mọi mặt có xác suất bằng nhau.
        const limit = Math.floor(4294967296 / n) * n, box = new Uint32Array(1);
        do crypto.getRandomValues(box); while (box[0] >= limit);
        return box[0] % n;
    };
    const shuffle = (list, r = random) => { // r(n): số ngẫu nhiên từ 0 tới n-1; bàn chung truyền bộ có hạt giống để mọi máy ra giống nhau
        const out = [...list];
        for (let i = out.length - 1; i > 0; i--) { const j = r(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
        return out;
    };
    const pick = list => list[random(list.length)];

    // ---------- Bầu cua ----------
    const faces = [['nai', 'Nai'], ['bau', 'Bầu'], ['ga', 'Gà'], ['ca', 'Cá'], ['cua', 'Cua'], ['tom', 'Tôm']];
    // Đặt trúng thì lấy lại phần đã đặt, cộng thêm một phần cho mỗi viên ra đúng mặt.
    const settle = (bets, dice) => faces.reduce((sum, [face]) => {
        const hits = dice.filter(d => d === face).length;
        return sum + (hits ? (bets[face] || 0) * (hits + 1) : 0);
    }, 0);

    // Bà con ngồi chung chiếu: mỗi người một kiểu đặt. Chỉ cho vui, không ăn hạt của ai.
    const baCon = [['ba', 'Bà Năm'], ['tu', 'Chú Tư'], ['na', 'Bé Na']];
    function baConDat(nho, r = random) { // nho: { ba: con ruột của Bà Năm, thua: số ván hụt liền, ra: xúc xắc ván trước }
        const mat = () => faces[r(6)][0];
        const ba = !nho.ba || nho.thua >= 3 ? mat() : nho.ba;
        return { ba, tu: nho.ra?.length ? nho.ra[r(3)] : mat(), na: mat() }; // Chú Tư hay theo con vừa ra
    }
    // Việc xin lộc: mỗi lúc ba việc, xong việc nào được thưởng và có việc khác thế vào.
    const ten = f => faces.find(x => x[0] === f)[1];
    const trung = v => Object.keys(v.bets).filter(f => v.bets[f] && v.dice.includes(f));
    const bcViec = [
        ...faces.map(([f]) => ({ id: f, chu: `Đặt ${ten(f)} và trúng`, can: 1, thuong: 15, hop: v => trung(v).includes(f) })),
        { id: 'doi', chu: 'Trúng một con ra từ hai viên trở lên', can: 1, thuong: 25, hop: v => trung(v).some(f => v.dice.filter(d => d === f).length > 1) },
        { id: 'lien', chu: 'Thắng hai ván liền', can: 2, thuong: 30, lien: true, hop: v => trung(v).length > 0 },
        { id: 'bacua', chu: 'Đặt ba cửa trở lên và trúng', can: 1, thuong: 15, hop: v => Object.keys(v.bets).length >= 3 && trung(v).length > 0 },
        { id: 'theoba', chu: 'Đặt theo Bà Năm mà trúng', can: 1, thuong: 20, hop: v => trung(v).includes(v.baCon.ba) },
        { id: 'rieng', chu: 'Trúng khi cả ba bà con đều trật', can: 1, thuong: 30, hop: v => trung(v).length > 0 && !Object.values(v.baCon).some(f => v.dice.includes(f)) },
        { id: 'nam', chu: 'Thắng cho đủ năm ván', can: 5, thuong: 35, hop: v => trung(v).length > 0 },
        { id: 'bao', chu: 'Gặp bão: ba viên giống nhau', can: 1, thuong: 60, hop: v => v.dice.every(d => d === v.dice[0]) }
    ];
    const bcMoi = (dang, vua, r = random) => { // một việc mới, không trùng việc đang làm, tối đa một việc đặt theo con
        const coCon = dang.some(id => faces.some(f => f[0] === id));
        const con = bcViec.filter(x => !dang.includes(x.id) && x.id !== vua && !(coCon && faces.some(f => f[0] === x.id)));
        return con[r(con.length)].id;
    };
    // Tính một ván vào ba việc đang làm. Trả về việc mới, tiến độ mới và những việc vừa xong.
    function bcTinh(viec, dem, van, r = random) {
        const moi = [...viec], so = { ...dem }, xong = [];
        viec.forEach((id, i) => {
            const q = bcViec.find(x => x.id === id);
            if (q.hop(van)) so[id] = (so[id] || 0) + 1; else if (q.lien) so[id] = 0;
            if ((so[id] || 0) >= q.can) { xong.push(q); delete so[id]; moi[i] = bcMoi(moi, id, r); }
        });
        return { viec: moi, dem: so, xong };
    }
    const bcDanh = n => [...[[15, 'Trùm bầu cua'], [8, 'Dân chơi đầu xuân'], [3, 'Tay lắc của xóm']].find(x => n >= x[0]) || [0, 'Khách ghé chiếu']][1];

    // ---------- Ô ăn quan ----------
    // Ô 0 và ô 6 là quan. Ô 1–5 của người chơi 0, ô 7–11 của người chơi 1.
    const quanCell = i => i % 6 === 0;
    const sideOf = i => (i > 0 && i < 6 ? 0 : 1);
    const newBoard = () => ({ dan: Array.from({ length: 12 }, (_, i) => (quanCell(i) ? 0 : 5)), quan: [1, 1], score: [0, 0], turn: 0, over: false });
    const copyBoard = b => ({ dan: [...b.dan], quan: [...b.quan], score: [...b.score], turn: b.turn, over: b.over });
    const worth = (b, i) => b.dan[i] + (quanCell(i) ? b.quan[i / 6] * 10 : 0);
    const mine = p => (p ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5]);
    // Trả về từng bước để giao diện diễn lại đúng thứ tự.
    function play(before, cell, dir) {
        const b = copyBoard(before), steps = [], p = b.turn;
        if (b.over || quanCell(cell) || sideOf(cell) !== p || !b.dan[cell]) return null;
        const next = i => (i + dir + 12) % 12;
        let at = cell;
        for (let guard = 0; guard < 300; guard++) {
            let hand = b.dan[at];
            b.dan[at] = 0;
            steps.push({ type: 'lift', at, hand });
            while (hand) { at = next(at); b.dan[at]++; hand--; steps.push({ type: 'drop', at, hand }); }
            at = next(at);
            if (worth(b, at) && !quanCell(at)) continue;
            // Ô trống rồi đến ô có quân thì ăn, và ăn tiếp nếu thế cờ lặp lại.
            while (!worth(b, at) && worth(b, next(at))) {
                const prey = next(at), gain = worth(b, prey);
                b.score[p] += gain;
                b.dan[prey] = 0;
                if (quanCell(prey)) b.quan[prey / 6] = 0;
                steps.push({ type: 'eat', at: prey, gain });
                at = next(prey);
            }
            break;
        }
        if (!worth(b, 0) && !worth(b, 6)) {
            for (const player of [0, 1]) for (const i of mine(player)) { b.score[player] += b.dan[i]; b.dan[i] = 0; }
            b.over = true;
            steps.push({ type: 'end' });
        } else {
            b.turn = 1 - p;
            if (mine(b.turn).every(i => !b.dan[i])) {
                // Hết dân thì rải lại 5 quân. Điểm âm nghĩa là đang vay đối thủ.
                for (const i of mine(b.turn)) b.dan[i] = 1;
                b.score[b.turn] -= 5;
                steps.push({ type: 'refill', player: b.turn });
            }
        }
        return { board: b, steps };
    }
    const moves = b => mine(b.turn).filter(i => b.dan[i]).flatMap(i => [[i, 1], [i, -1]]);
    function search(b, depth, me, alpha, beta) {
        if (b.over || !depth) return b.score[me] - b.score[1 - me];
        const mover = b.turn === me;
        let best = mover ? -Infinity : Infinity;
        for (const [cell, dir] of moves(b)) {
            const value = search(play(b, cell, dir).board, depth - 1, me, alpha, beta);
            if (mover) { best = Math.max(best, value); alpha = Math.max(alpha, best); } else { best = Math.min(best, value); beta = Math.min(beta, best); }
            if (alpha >= beta) break;
        }
        return best;
    }
    function think(b, depth) {
        const options = shuffle(moves(b));
        if (!depth) return options[0];
        let best = options[0], value = -Infinity;
        for (const option of options) {
            const v = search(play(b, ...option).board, depth - 1, b.turn, -Infinity, Infinity);
            if (v > value) { value = v; best = option; }
        }
        return best;
    }

    // Số điểm một nước ăn được (chỉ tính quân ăn, không tính lúc gom cuối ván).
    const nuocAn = (b, cell, dir) => play(b, cell, dir)?.steps.reduce((t, s) => t + (s.gain || 0), 0) || 0;
    // Thế cờ hôm nay: máy nào cũng dựng ra cùng một thế từ ngày. Đi thử vài nước ngẫu nhiên tới khi gặp thế
    // có đúng một hai nước ăn đậm hẳn, còn lại ăn ít hơn: phải nhìn mới ra.
    function quanDe(key) {
        let hat = 0;
        for (const ch of key) hat = Math.imul(hat, 31) + ch.charCodeAt(0) | 0;
        const r = seeded(hat);
        for (let lan = 0; lan < 2000; lan++) {
            let b = newBoard();
            for (let n = 4 + r(10); n > 0 && !b.over; n--) { const m = moves(b); b = play(b, ...m[r(m.length)]).board; }
            if (b.over || b.turn !== 0) continue;
            const board = { ...copyBoard(b), score: [0, 0] }, ds = moves(board), an = ds.map(m => nuocAn(board, ...m)), best = Math.max(...an);
            const dam = ds.filter((m, i) => an[i] === best);
            if (ds.length >= 6 && best >= 7 && dam.length <= 2 && new Set(an).size >= 3) return { board, best, nuoc: dam[0] };
        }
        const board = newBoard(), m = moves(board).sort((x, y) => nuocAn(board, ...y) - nuocAn(board, ...x))[0];
        return { board, best: nuocAn(board, ...m), nuoc: m };
    }

    // ---------- Lô tô ----------
    // Tờ 9 × 9, mỗi hàng và mỗi cột có đúng 5 số. Cột đầu 1–9, cột cuối 80–90.
    function ticket(r = random) {
        const rows = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r), cols = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8], r);
        const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
        for (let c = 0; c < 9; c++) {
            const low = c ? c * 10 : 1, high = c === 8 ? 90 : c * 10 + 9;
            const numbers = shuffle(Array.from({ length: high - low + 1 }, (_, i) => low + i), r).slice(0, 5).sort((a, b) => a - b);
            for (let r = 0; r < 9; r++) if ([0, 1, 2, 4, 7].includes((rows[r] + cols[c]) % 9)) grid[r][c] = numbers.shift();
        }
        return grid;
    }
    const fullRow = (grid, has) => grid.findIndex(row => row.every(n => !n || has(n)));
    // Mỗi câu lục bát mở bằng chữ số cuối của con số sắp ra.
    const verses = [
        ['Mười phần vẹn cả mười phần,', 'nhà trên xóm dưới quây quần đón xuân.'],
        ['Một cành mai thắm đầu sân,', 'nghe câu chúc Tết bước chân rộn ràng.'],
        ['Hai tay nâng chén trà sen,', 'kính dâng cha mẹ, ánh đèn lung linh.'],
        ['Ba ngày Tết rộn tiếng cười,', 'đi qua ngõ xóm gặp người chúc nhau.'],
        ['Bốn mùa xuân đến đầu tiên,', 'mở phong bao đỏ chút duyên đầu ngày.'],
        ['Năm màu ngũ quả trên bàn,', 'dâng lên tiên tổ nén nhang đầu mùa.'],
        ['Sáu câu vọng cổ ngân nga,', 'bên nồi bánh tét cả nhà thức canh.'],
        ['Bảy ngày nêu đứng giữa sân,', 'tới hôm hạ xuống còn xuân trong nhà.'],
        ['Tám phương bè bạn về đây,', 'chén trà chưa nguội đã đầy chuyện vui.'],
        ['Chín con cá chép theo nhau,', 'đưa ông Táo cưỡi qua cầu mây xanh.']
    ];
    const digits = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    function spell(n) {
        if (n < 10) return digits[n];
        const tens = Math.floor(n / 10), unit = n % 10;
        const head = tens === 1 ? 'mười' : digits[tens] + ' mươi';
        if (!unit) return head;
        return head + ' ' + (unit === 5 ? 'lăm' : unit === 1 && tens > 1 ? 'mốt' : unit === 4 && tens > 1 ? 'tư' : digits[unit]);
    }

    // ---------- Mâm ngũ quả ----------
    const fruits = {
        chuoi: ['Chuối xanh', 'Nải chuối như bàn tay ngửa, nâng đỡ và che chở cả nhà.'],
        buoi: ['Bưởi', 'Quả tròn căng, mong an khang thịnh vượng.'],
        phatthu: ['Phật thủ', 'Quả như bàn tay Phật, cầu được chở che.'],
        cam: ['Cam', 'Sắc cam rực rỡ, mong một năm tươi sáng.'],
        hong: ['Hồng', 'Màu đỏ thắm, mong việc hồng phát.'],
        mangcau: ['Mãng cầu', '“Cầu” trong cầu chúc, mở đầu câu ước của người miền Nam.'],
        dua: ['Dừa', 'Người Nam đọc gần như “vừa”, mong vừa đủ.'],
        dudu: ['Đu đủ', '“Đủ” đầy, không thiếu món nào.'],
        xoai: ['Xoài', 'Người Nam đọc gần như “xài”, tiêu gì cũng có.'],
        sung: ['Sung', 'Sung túc, sung sức, sung cả năm.'],
        thom: ['Dứa (thơm)', 'Nhiều mắt nhiều chồi, chúc con cháu đông vui.'],
        duahau: ['Dưa hấu', 'Ruột đỏ như son, mong may mắn đầu năm.'],
        thanhlong: ['Thanh long', 'Tên có rồng, dáng cũng như rồng bay.']
    };
    const regions = {
        bac: { name: 'Miền Bắc', note: 'Nải chuối xanh nằm dưới đỡ cả mâm, bưởi hoặc phật thủ ngồi giữa. Màu quả gợi ngũ hành.', suggest: ['chuoi', 'buoi', 'cam', 'hong', 'phatthu'], avoid: {} },
        trung: { name: 'Miền Trung', note: 'Có gì cúng nấy, cốt ở lòng thành. Mâm thường chọn quả tròn, thơm, vị ngọt.', suggest: ['thanhlong', 'duahau', 'thom', 'xoai', 'mangcau'], avoid: {} },
        nam: { name: 'Miền Nam', note: 'Đọc tên quả thành câu ước: cầu, sung, vừa, đủ, xài.', suggest: ['mangcau', 'sung', 'dua', 'dudu', 'xoai'], avoid: {
            chuoi: 'Người Nam nghe “chuối” ra “chúi nhủi”, nên hay để dành ăn chứ không bày.',
            cam: 'Nghe “cam” lại nhớ câu “quýt làm cam chịu”, nên nhiều nhà miền Nam tránh.' } }
    };
    function judgeTray(region, tray) {
        const r = regions[region], has = f => tray.includes(f);
        if (region === 'nam' && ['mangcau', 'sung', 'dua', 'dudu', 'xoai'].every(has)) return ['Cầu sung vừa đủ xài', 'Đọc tên quả lên là thành lời chúc. Mâm này bà ngoại duyệt liền, khỏi bàn.'];
        if (region === 'nam' && ['mangcau', 'dua', 'dudu', 'xoai'].every(has)) return ['Cầu vừa đủ xài', 'Bốn quả đã đủ câu, quả thứ năm góp vui cho xôm. Ví cũng thấy an tâm.'];
        const wrong = tray.find(f => r.avoid[f]);
        if (wrong) return ['Đẹp, mà ngoại hơi khựng', r.avoid[wrong]];
        const match = tray.filter(f => r.suggest.includes(f)).length;
        if (match === 5) return ['Mâm chuẩn ' + r.name.toLowerCase(), 'Bày xong lùi lại ba bước ngắm, rồi chụp gửi nhóm gia đình là đúng quy trình.'];
        if (match >= 3) return ['Mâm hợp lòng người', 'Vừa có nếp quen, vừa có nét riêng. Cô hàng xóm sẽ hỏi mua quả ở đâu.'];
        return ['Mâm phá cách', 'Không giống ai nhưng đủ năm quả, đủ lòng thành. Cổ điển để người khác lo.'];
    }

    // ---------- Khách nhờ bày mâm ----------
    // Chỗ trên mâm: n là nải chuối nằm đáy; g giữa trên cùng, t trái, p phải; c, a, b phía trước.
    const mamCho = coChuoi => (coChuoi ? ['g', 't', 'p', 'c'] : ['g', 't', 'p', 'a', 'b']);
    const tenCho = { g: 'giữa, cao nhất', t: 'bên trái', p: 'bên phải' };
    // Mỗi điều khách dặn: q là các quả được tính, n là số quả tối thiểu, o là chỗ phải ngồi, khong là tuyệt đối đừng.
    const d = (chu, q, them) => ({ chu, q: q.split(' '), n: 1, ...them });
    const chuongMam = ['Chợ sớm 23 Tết', 'Chiều 29, ai cũng vội', 'Đêm giao thừa'];
    const mamKhach = [
        { nv: 'ba', ten: 'Bà Nội', mo: 'Bà dặn nghen: bày sao cho đọc lên thành câu “cầu sung vừa đủ xài”. Chạm quả nào là biết nghĩa quả đó.',
            dk: [d('Một quả đọc lên là “cầu”', 'mangcau'), d('Một quả đọc lên là “sung”', 'sung'), d('Một quả đọc lên là “vừa”', 'dua'), d('Một quả đọc lên là “đủ”', 'dudu'), d('Một quả đọc lên là “xài”', 'xoai')],
            khen: 'Đúng ý bà! Năm nay tiêu gì cũng có, mà vẫn còn dư.' },
        { nv: 'bac', ten: 'Bác Cả', mo: 'Mâm nhà bác kiểu Bắc. Làm cho ngay ngắn, bác còn mời khách.',
            dk: [d('Nải chuối xanh đỡ dưới đáy', 'chuoi'), d('Quả tròn căng như cái trống con, ngồi giữa trên cao', 'buoi', { o: 'g' }), d('Thêm quả cam rực rỡ', 'cam'), d('Và quả đỏ thắm, tên trùng một màu', 'hong')],
            khen: 'Chuẩn mâm Bắc. Bác gật đầu ba cái, hiếm lắm đấy.' },
        { nv: 'ti', ten: 'Bé Tí', mo: 'Con thích quả nào “ngầu” cơ! Mà đừng có chuối, con lỡ ăn hết rồi.',
            dk: [d('Quả mang tên con rồng', 'thanhlong'), d('Quả bự Mai An Tiêm trồng ngoài đảo', 'duahau'), d('Quả đội chùm lá trên đầu như tóc con', 'thom'), d('Không có chuối (con ăn rồi)', 'chuoi', { khong: true })],
            khen: 'Ngầu quá trời! Mâm này con được ăn trước hông?' },
        { nv: 'co', ten: 'Cô Út', mo: 'Cô mới đi làm tóc, mâm cũng phải đẹp đôi: đỏ hai bên cho cân.',
            dk: [d('Bên trái một quả vỏ đỏ hồng', 'hong thanhlong', { o: 't' }), d('Bên phải cũng một quả vỏ đỏ hồng', 'hong thanhlong', { o: 'p' }), d('Giữa trên cao là quả như bàn tay Phật', 'phatthu', { o: 'g' })],
            khen: 'Cân hai bên như mới đo. Cô chụp đăng liền!' },
        { nv: 'chu', ten: 'Chú Năm', mo: 'Chú ở miền Nam. Năm ngoái chú “chúi nhủi” đủ rồi, “cam chịu” cũng đủ rồi.',
            dk: [d('Đừng cho chuối vào', 'chuoi', { khong: true }), d('Đừng cho cam vào', 'cam', { khong: true }), d('Quả có chữ “đủ” ngồi giữa trên cao', 'dudu', { o: 'g' }), d('Cầu được ước thấy: có quả đọc là “cầu”', 'mangcau')],
            khen: 'Ngon lành! Năm nay chú chỉ có đủ và được, không có cam chịu.' },
        { nv: 'na', ten: 'Bé Na', mo: 'Con tên Na đó! Quả trùng tên con phải ngồi cao nhất, không thì con dỗi.',
            dk: [d('Quả trùng tên con ngồi giữa trên cao (người Bắc gọi là na)', 'mangcau', { o: 'g' }), d('Quả nhiều mắt, đội lá, đứng bên trái con', 'thom', { o: 't' }), d('“Há miệng chờ...” quả gì thì cho con quả đó', 'sung'), d('Đừng có chuối, chuối che mất con', 'chuoi', { khong: true })],
            khen: 'Con ngồi cao nhất! Con hết dỗi rồi, thưởng cô chú một cái ôm.' },
        { nv: 'di', ten: 'Dì Bảy', mo: 'Dì xem ngũ hành: xanh đỡ dưới, hai quả vàng cho ấm, một quả đỏ cho vượng.',
            dk: [d('Nải xanh đỡ dưới đáy', 'chuoi'), d('Hai quả màu vàng tươi (không tính cam)', 'phatthu thom', { n: 2 }), d('Một quả vỏ đỏ hồng', 'hong thanhlong'), d('Một quả xanh ngồi giữa trên cao', 'mangcau dua duahau', { o: 'g' })],
            khen: 'Xanh vàng đỏ đủ cả, dì thấy nhà sáng lên một nấc.' },
        { nv: 'hai', ten: 'Anh Hai', mo: 'Em bày kiểu tiết kiệm giùm anh: vừa đủ thôi, đừng “xài” nữa, anh hết lương rồi.',
            dk: [d('Đừng cho xoài (xài) vào mâm', 'xoai', { khong: true }), d('Quả đọc là “vừa” ngồi bên trái', 'dua', { o: 't' }), d('Quả đọc là “đủ” ngồi bên phải', 'dudu', { o: 'p' }), d('Cho sếp tăng lương: quả đỏ thắm mong việc hồng phát', 'hong'), d('Một quả tên nghe là thấy sung túc', 'sung')],
            khen: 'Vừa đủ, không xài! Anh sống sót qua Tết rồi em ơi.' },
        { nv: 'tu', ten: 'Chị Tư hàng quả', mo: 'Tui bán quả hai chục năm, đố mà tui chịu. Bày theo đúng lời rao của tui coi.',
            dk: [d('Quýt làm, ai chịu? Quả đó đứng giữa trên cao', 'cam', { o: 'g' }), d('Quả ruột đỏ như son, ngồi bên phải', 'duahau', { o: 'p' }), d('Quả bên trong tên có chữ “thanh”', 'thanhlong'), d('Quả Trung thu trẻ con gọt làm chó bông', 'buoi'), d('Quả thơm mà ở Bắc gọi là dứa, ngồi bên trái', 'thom', { o: 't' })],
            khen: 'Trời đất, giải được thiệt hả? Tui cho thêm bó rau thơm!' },
        { nv: 'bac', ten: 'Bác Cả', mo: 'Khách quý sắp tới. Hai quả đỏ, hai quả vàng, một quả xanh đặt chính giữa.',
            dk: [d('Hai quả vỏ đỏ hồng', 'hong thanhlong', { n: 2 }), d('Hai quả vàng tươi (không tính cam)', 'phatthu thom', { n: 2 }), d('Quả xanh đặt giữa trên cao', 'mangcau dua duahau', { o: 'g' })],
            khen: 'Bác mời khách ngắm mâm trước rồi mới mời nước.' },
        { nv: 'ba', ten: 'Bà Nội', mo: 'Giao thừa rồi, bà đố câu cuối. Nghĩ cho kỹ, trật thì bà cười thôi chứ không la.',
            dk: [d('Bàn tay Phật che chở, ngồi giữa trên cao', 'phatthu', { o: 'g' }), d('Quả đựng nước ngọt, đọc nghe như “vừa”, ngồi bên trái', 'dua', { o: 't' }), d('Quả Mai An Tiêm, ngồi bên phải', 'duahau', { o: 'p' }), d('Mong việc hồng phát', 'hong'), d('Há miệng ra là chờ được', 'sung')],
            khen: 'Cháu bà giỏi nhất xóm. Vô đây bà lì xì cái nào!' },
        { nv: 'deloc', ten: 'Dê Lộc', mo: 'Be be! Dê muốn mâm nào không bị Dê ăn mất trước giao thừa. Bí mật nằm trong lời Dê.',
            dk: [d('Chuối là Dê ăn mất, đừng cho vào', 'chuoi', { khong: true }), d('Mâm phải “cầu vừa đủ”: đủ ba quả ấy', 'mangcau dua dudu', { n: 3 }), d('Đủ lên cao nhất cho Dê với không tới', 'dudu', { o: 'g' }), d('Cầu đứng bên trái', 'mangcau', { o: 't' }), d('Vừa đứng bên phải', 'dua', { o: 'p' }), d('Thêm một quả vàng tươi (không tính cam)', 'phatthu thom'), d('Và một quả vỏ đỏ hồng', 'hong thanhlong')],
            khen: 'Be! Dê chịu thua, mâm này để cúng giao thừa đã.' }
    ];
    // Xét từng điều khách dặn trên mâm đang bày; cho là { quả: chỗ }.
    const mamKiem = (don, cho) => don.dk.map(dk => {
        const co = dk.q.filter(q => cho[q] && (!dk.o || cho[q] === dk.o)).length;
        return dk.khong ? !dk.q.some(q => cho[q]) : co >= dk.n;
    });
    // Tìm một mâm làm vừa lòng khách, ưu tiên gần với mâm đang bày (để mách một bước nhỏ).
    function mamGiai(don, dang = {}) {
        const ids = Object.keys(fruits);
        let tot = null, diem = -1;
        const chon = (start, set) => {
            if (set.length === 5) {
                const coChuoi = set.includes('chuoi'), cho = coChuoi ? { chuoi: 'n' } : {}, con = set.filter(q => q !== 'chuoi'), o = mamCho(coChuoi);
                if (don.dk.some(dk => !dk.o && (dk.khong ? dk.q.some(q => set.includes(q)) : dk.q.filter(q => set.includes(q)).length < dk.n))) return;
                const xep = (i, used) => {
                    if (i === con.length) {
                        if (!mamKiem(don, cho).every(Boolean)) return;
                        const s = set.filter(q => dang[q]).length * 10 + set.filter(q => dang[q] === cho[q]).length;
                        if (s > diem) { diem = s; tot = { ...cho }; }
                        return;
                    }
                    for (const slot of o) if (!used.has(slot)) { cho[con[i]] = slot; used.add(slot); xep(i + 1, used); used.delete(slot); delete cho[con[i]]; }
                };
                xep(0, new Set());
                return;
            }
            for (let i = start; i <= ids.length - (5 - set.length); i++) chon(i + 1, [...set, ids[i]]);
        };
        chon(0, []);
        return tot;
    }
    // Câu đố mỗi quả chỉ khớp đúng một quả: dùng cho đơn mỗi ngày.
    const mamDo = {
        chuoi: 'Cả nải như bàn tay ngửa đỡ cả mâm', buoi: 'Tép mọng, Trung thu gọt làm chó bông', phatthu: 'Nhìn như bàn tay Phật', cam: 'Quýt làm, quả này chịu',
        hong: 'Tên quả trùng tên một màu', mangcau: 'Người Bắc gọi quả này là na', dua: 'Đựng nước ngọt, đọc nghe như “vừa”', dudu: 'Trong tên có chữ “đủ”',
        xoai: 'Đọc lên nghe như “xài”', sung: 'Há miệng chờ quả này rụng', thom: 'Nhiều mắt, đầu đội chùm lá nhọn', duahau: 'Mai An Tiêm trồng ngoài đảo hoang', thanhlong: 'Trong tên có con rồng'
    };
    const khachNgay = [['ba', 'Bà Nội'], ['bac', 'Bác Cả'], ['chu', 'Chú Năm'], ['co', 'Cô Út'], ['di', 'Dì Bảy'], ['hai', 'Anh Hai'], ['na', 'Bé Na'], ['ti', 'Bé Tí'], ['tu', 'Chị Tư hàng quả']];
    // Đơn của một ngày: ai mở trang hôm đó cũng gặp cùng khách, cùng câu đố.
    function mamNgay(key, mo = 'Đơn riêng hôm nay, cả xóm cùng giải một đề. Đoán đúng quả, đặt đúng chỗ nghen!') {
        let hat = 0;
        for (const ch of key) hat = Math.imul(hat, 31) + ch.charCodeAt(0) | 0;
        const r = seeded(hat), set = shuffle(Object.keys(fruits), r).slice(0, 5), coChuoi = set.includes('chuoi');
        const con = set.filter(q => q !== 'chuoi'), cho = shuffle(mamCho(coChuoi), r), [nv, ten] = khachNgay[r(khachNgay.length)];
        let dinh = 0;
        const dk = con.map((q, i) => (tenCho[cho[i]] && dinh < 2 ? (dinh++, d(`${mamDo[q]}, ngồi ${tenCho[cho[i]]}`, q, { o: cho[i] })) : d(mamDo[q], q)));
        if (coChuoi) dk.unshift(d(mamDo.chuoi, 'chuoi'));
        return { nv, ten, mo, dk, khen: 'Giải trúng phóc! Tết này mâm nhà ai cũng nhờ tới bạn.' };
    }

    // ---------- Xin chữ ----------
    const words = [
        ['Bình An', 'Chữ cho cả nhà: đi đâu cũng yên, về nhà là vui.', 'Trước sân hoa nở đầy cành', 'Cả nhà khỏe mạnh, yên lành quanh năm'],
        ['Phúc', 'Điều lành trong nhà, con cháu quây quần.', 'Phúc như nước chảy về nguồn', 'Trong nhà êm ấm, ngoài vườn nở hoa'],
        ['Lộc', 'Tài lộc và những điều may được nhận.', 'Lộc xuân hé nụ đầu cành', 'Siêng năng gieo hạt ắt thành mùa vui'],
        ['Thọ', 'Kính tặng ông bà, mong sống lâu mạnh khỏe.', 'Tóc mây điểm trắng hiên nhà', 'Còn nghe cháu gọi ông bà mỗi xuân'],
        ['An', 'Bình an, chữ được xin cho cả gia đình.', 'An nhiên một chén trà xuân', 'Ngoài kia gió lạnh, trong sân nắng về'],
        ['Tâm', 'Giữ lòng ngay, làm việc có tâm.', 'Tâm ngay nói một lời thôi', 'Đi muôn dặm vẫn có người tin yêu'],
        ['Đạt', 'Học hành, thi cử, công việc đều tới nơi.', 'Bút nghiên dậy sớm thức khuya', 'Đường xa một bước cũng về tới nơi'],
        ['Hiếu', 'Nhớ ơn cha mẹ, chữ của ngày mùng một.', 'Đi đâu cũng nhớ quê nhà', 'Tết này về sớm với cha mẹ mình'],
        ['Nhẫn', 'Bình tĩnh trước chuyện nhỏ, để dành sức cho chuyện lớn.', 'Nhịn đi một chút giận hờn', 'Ngày mai nhìn lại thấy còn có nhau'],
        ['Duyên', 'Dành cho người đang được cả họ hỏi thăm.', 'Duyên lành chẳng hẹn mà nên', 'Một câu chúc Tết làm quen cả đời'],
        ['Vượng', 'Làm ăn hưng thịnh, cửa nhà rộn ràng.', 'Cửa nhà rộn bước khách qua', 'Buôn may bán đắt, đầu ra rõ ràng'],
        ['Học', 'Cho sĩ tử, và cho cả người đi làm vẫn học.', 'Mỗi ngày nhặt một điều hay', 'Cuối năm nhìn lại thấy đầy hành trang'],
        ['Vui', 'Không cầu kỳ. Vui là được.', 'Vui từ mâm cỗ đầu xuân', 'Vui sang tới lúc xếp quần áo đi']
    ];

    // ---------- Lịch Tết Đinh Mùi (tháng Chạp thiếu, không có ngày 30) ----------
    const newYear = Date.UTC(2027, 1, 5, 17); // 0 giờ ngày 6/2/2027 ở Việt Nam
    const calendar = [
        { date: '2027-01-30', lunar: '23 tháng Chạp', title: 'Tiễn ông Công, ông Táo', body: 'Nhà nhà dọn bếp, làm mâm cơm tiễn Táo quân về trời báo cáo chuyện một năm. Cá chép là phương tiện đi lại, nhớ thả nhẹ tay và đừng thả cả túi ni lông.', tasks: ['Lau bếp cho Táo quân đỡ mách', 'Mua cá chép hoặc cá giấy'] },
        { date: '2027-02-01', lunar: '25 tháng Chạp', title: 'Tảo mộ, dựng nêu', body: 'Nhiều nhà thăm mộ, mời ông bà về ăn Tết. Cây nêu được dựng quanh dịp này ở nơi còn giữ tục, xua điều dữ khi các Táo vắng nhà.', tasks: ['Hẹn anh em đi tảo mộ', 'Đánh bóng lư hương'] },
        { date: '2027-02-03', lunar: '27 tháng Chạp', title: 'Gói bánh, đi chợ Tết', body: 'Miền Bắc gói bánh chưng lá dong, miền Nam gói bánh tét lá chuối. Đêm canh nồi bánh là lúc chuyện cũ được kể lại lần thứ mười mà vẫn vui.', tasks: ['Mua lá, nếp, đậu, thịt', 'Phân công người canh nồi', 'Rinh đào, mai hoặc quất về'] },
        { date: '2027-02-05', lunar: '29 tháng Chạp', title: 'Tất niên và giao thừa', body: 'Năm nay tháng Chạp chỉ có 29 ngày, nên bữa tất niên và phút giao thừa đều rơi vào hôm nay. Mâm cơm mời tổ tiên, rồi cả nhà thức đón năm mới.', tasks: ['Dọn nhà xong trước giao thừa', 'Bày mâm ngũ quả', 'Gọi người ở xa về hoặc gọi điện'] },
        { date: '2027-02-06', lunar: 'Mùng 1 tháng Giêng', title: 'Tết cha, xông đất, mừng tuổi', body: 'Người đầu tiên bước vào nhà là người xông đất. Con cháu chúc Tết bên nội, người lớn mừng tuổi. Nhiều nhà kiêng đổ rác vì sợ đổ luôn lộc.', tasks: ['Chuẩn bị bao lì xì', 'Chúc Tết ông bà trước khi xin lộc'] },
        { date: '2027-02-07', lunar: 'Mùng 2 tháng Giêng', title: 'Tết mẹ', body: 'Ngày về bên ngoại. Chuẩn bị tinh thần trả lời câu “bao giờ” với nhiều biến thể.', tasks: ['Về thăm bên ngoại'] },
        { date: '2027-02-08', lunar: 'Mùng 3 tháng Giêng', title: 'Tết thầy, hóa vàng', body: 'Học trò thăm thầy cô. Nhiều gia đình làm lễ hóa vàng tiễn ông bà sau ba ngày ăn Tết cùng con cháu, có nơi làm vào ngày khác.', tasks: ['Nhắn tin hoặc ghé thăm thầy cô'] },
        { date: '2027-02-12', lunar: 'Mùng 7 tháng Giêng', title: 'Khai hạ, hạ cây nêu', body: 'Hạ nêu, khép lại những ngày Tết. Dưa hành cũng đã tới giới hạn chịu đựng của mọi người.', tasks: ['Cất đồ trang trí', 'Giải cứu bánh chưng còn lại'] },
        { date: '2027-02-20', lunar: 'Rằm tháng Giêng', title: 'Tết Nguyên tiêu', body: 'Đêm trăng tròn đầu tiên của năm. Người Việt có câu “Cúng quanh năm không bằng rằm tháng Giêng”.', tasks: ['Đi chùa hoặc ăn chay một bữa'] }
    ];
    const customs = [
        ['Nên', 'Xông đất', 'Mời người vui tính, xởi lởi bước vào nhà đầu tiên sau giao thừa.'],
        ['Nên', 'Mừng tuổi', 'Phong bao đỏ là lời chúc, tiền bên trong bao nhiêu cũng quý. Trao và nhận bằng hai tay.'],
        ['Nên', 'Hái lộc, xin chữ', 'Đi chùa đầu năm, xin một chữ treo trong nhà. Cành lộc thì mua hoặc xin, đừng bẻ cây công viên.'],
        ['Nên', 'Mua muối', 'Tục ngữ có câu “Đầu năm mua muối, cuối năm mua vôi”. Muối mặn mà như tình nghĩa.'],
        ['Kiêng', 'Quét nhà, đổ rác', 'Ba ngày Tết quét gọn vào góc, sợ thần tài đi theo ki rác. Lý do chính đáng nhất để lười.'],
        ['Kiêng', 'Cho lửa, cho nước', 'Lửa đỏ là may, nước là tiền vô như nước, nên nhiều nhà không cho vào mùng 1.'],
        ['Kiêng', 'Làm vỡ bát đĩa', 'Vỡ dễ gợi chuyện chia lìa. Lỡ vỡ thì cứ cười rồi gom cẩn thận kẻo đứt tay.'],
        ['Kiêng', 'Đòi nợ, cãi nhau', 'Chuyện căng để sau Tết. Người nợ bạn cũng rất ủng hộ tục này.']
    ];

    // ---------- Xông đất ----------
    const animals = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
    const stems = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
    const animalOf = year => ((year - 4) % 12 + 12) % 12;
    const yearName = year => stems[year % 10] + ' ' + animals[animalOf(year)];
    function relation(a, b) {
        if (a === b) return 'same';
        const gap = Math.abs(a - b);
        if (gap === 6) return 'clash';
        if (gap % 4 === 0) return 'trio';
        if ((a + b) % 12 === 1) return 'pair';
        return 'plain';
    }
    function firstFoot(host, guest) {
        const h = animalOf(host), g = animalOf(guest), withHost = relation(h, g), withYear = relation(g, 7);
        const reasons = [];
        let score = 60;
        const names = animals[g] + ' và ' + animals[h];
        if (withHost === 'trio') { score += 25; reasons.push(names + ' nằm trong nhóm tam hợp.'); }
        else if (withHost === 'pair') { score += 25; reasons.push(names + ' là cặp lục hợp.'); }
        else if (withHost === 'clash') { score -= 30; reasons.push(names + ' là cặp xung theo quan niệm xưa.'); }
        else if (withHost === 'same') { score += 5; reasons.push('Khách và gia chủ cùng tuổi ' + animals[g] + ', dễ nói chuyện.'); }
        else reasons.push(names + ' không hợp cũng không xung.');
        if (withYear === 'pair') { score += 14; reasons.push('Tuổi Ngọ lục hợp với năm Mùi.'); }
        else if (withYear === 'clash') { score -= 15; reasons.push('Tuổi Sửu xung với năm Mùi.'); }
        else if (withYear === 'same') { score -= 8; reasons.push('Tuổi Mùi đang là năm tuổi, nhiều nhà ngại xông đất.'); }
        else if (withYear === 'trio') reasons.push('Hợi, Mão, Mùi tam hợp với năm nhưng cũng đang tam tai, nên coi như hòa.');
        const verdict = score >= 85 ? ['Mời gấp', 'Đặt lịch từ bây giờ kẻo nhà khác mời mất.']
            : score >= 60 ? ['Mời được', 'Thêm nụ cười tươi và bao lì xì là đủ đẹp.']
                : ['Mời vào giờ thứ hai', 'Nhờ người khác bước vào trước một bước, xong vào ăn bánh bình thường.'];
        return { score: Math.max(20, Math.min(99, score)), reasons, title: verdict[0], body: verdict[1], host: yearName(host), guest: yearName(guest) };
    }

    // ---------- Đố vui ----------
    // Đáp án đầu tiên là đáp án đúng, giao diện tự xáo.
    const quiz = [
        ['Giao thừa đón năm Đinh Mùi rơi vào đêm nào của tháng Chạp?', ['Đêm 29', 'Đêm 30', 'Đêm 31', 'Đêm nào sếp cho nghỉ'], 'Tháng Chạp năm nay thiếu, chỉ có 29 ngày. Ai hẹn “30 Tết trả nợ” là có tính toán cả đấy.', 2],
        ['Ông Táo về trời bằng gì?', ['Cá chép', 'Ngựa sắt', 'Rùa vàng', 'Xe công nghệ, đang tăng giá'], 'Cá chép đưa Táo quân lên trời ngày 23 tháng Chạp, gợi tích cá chép hóa rồng.', 1],
        ['“Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết...”?', ['Thầy', 'Bạn', 'Xóm', 'Ở nhà ngủ'], 'Mùng ba là ngày học trò nhớ ơn thầy cô.', 1],
        ['Vì sao nhiều nhà miền Nam không bày chuối trên mâm ngũ quả?', ['Nghe giống “chúi nhủi”', 'Chuối nhanh chín', 'Chuối nặng quá', 'Khỉ sẽ tới xông đất'], 'Ở miền Bắc thì ngược lại, nải chuối xanh nằm dưới đỡ cả mâm.', 2],
        ['Mãng cầu, dừa, đu đủ, xoài đọc lái thành câu gì?', ['Cầu vừa đủ xài', 'Cầu đủ vừa xoay', 'Mãn nguyện đủ đầy', 'Mua đi đừng xót'], 'Người Nam đọc “dừa” gần như “vừa”, “xoài” gần như “xài”.', 1],
        ['Vì sao nhiều nhà kiêng đổ rác ba ngày đầu năm?', ['Sợ đổ mất lộc', 'Xe rác nghỉ Tết', 'Sợ hàng xóm nhìn', 'Do người trẻ tự nghĩ ra để lười'], 'Rác được gom vào góc nhà, chờ qua những ngày đầu năm mới đem đi.', 1],
        ['Trong truyền thuyết, ai làm ra bánh chưng, bánh giầy?', ['Lang Liêu', 'Mai An Tiêm', 'Thạch Sanh', 'Bà Năm đầu ngõ'], 'Lang Liêu dâng vua Hùng bánh vuông tượng đất và bánh tròn tượng trời.', 2],
        ['Mai An Tiêm gắn với loại quả nào?', ['Dưa hấu', 'Khế', 'Thị', 'Quả báo'], 'Bị đày ra đảo hoang, ông trồng được giống dưa ruột đỏ. Khởi nghiệp từ con số không đúng nghĩa.', 2],
        ['Cây nêu thường được hạ vào ngày nào?', ['Mùng 7 tháng Giêng', 'Mùng 1 tháng Giêng', '23 tháng Chạp', 'Khi nào hàng xóm hạ thì hạ'], 'Lễ hạ nêu, còn gọi là khai hạ, khép lại những ngày Tết.', 2],
        ['Lễ hóa vàng thường làm vào ngày nào nhất?', ['Mùng 3', 'Mùng 10', 'Rằm tháng Giêng', 'Ngày lĩnh lương'], 'Đây là lễ tiễn ông bà sau ba ngày Tết. Tùy nhà, tùy vùng có thể làm hôm khác.', 2],
        ['Bánh tét thường gói bằng lá gì?', ['Lá chuối', 'Lá dong', 'Lá sen', 'Lá thư tay'], 'Bánh chưng miền Bắc thường dùng lá dong, bánh tét thường dùng lá chuối.', 2],
        ['Mặt nào không có trên xúc xắc bầu cua?', ['Mực', 'Nai', 'Bầu', 'Tôm'], 'Sáu mặt là nai, bầu, gà, cá, cua, tôm. Mực đang bận nằm trên bếp than.', 1],
        ['Con giáp nào người Việt có mà người Trung Quốc dùng con vật khác?', ['Mèo', 'Dê', 'Rồng', 'Con nhà người ta'], 'Tuổi Mão ở Việt Nam là mèo, ở Trung Quốc là thỏ.', 2],
        ['Trước năm 2027, năm Đinh Mùi gần nhất là năm nào?', ['1967', '1979', '2015', 'Năm mẹ bảo “hồi mẹ bằng tuổi con”'], 'Can chi lặp lại sau 60 năm. 2015 cũng là năm Mùi nhưng là Ất Mùi.', 3],
        ['Năm con dê này nối tiếp năm con gì?', ['Ngựa', 'Khỉ', 'Rắn', 'Con deadline'], 'Bính Ngọ nhường chỗ cho Đinh Mùi, sau đó tới Mậu Thân.', 1],
        ['“Mỗi năm hoa đào nở, lại thấy...”?', ['Ông đồ già', 'Bà bán mứt', 'Cô hàng xóm', 'Quảng cáo nước ngọt'], 'Hai câu mở đầu bài “Ông đồ” của Vũ Đình Liên.', 2],
        ['Bàn ô ăn quan có bao nhiêu ô dân?', ['10', '8', '12', 'Tùy hôm đó còn phấn không'], 'Mười ô dân và hai ô quan ở hai đầu.', 1],
        ['Màu trắng óng ánh trên giấy tranh Đông Hồ đến từ đâu?', ['Vỏ con điệp', 'Bột gạo nếp', 'Nhũ bạc', 'Kim tuyến móng tay'], 'Vỏ điệp nghiền mịn, trộn hồ rồi quét lên giấy dó, gọi là giấy điệp.', 3],
        ['“Đầu năm mua muối, cuối năm mua...”?', ['Vôi', 'Vàng', 'Gạo', 'Vé về quê, giá chát'], 'Muối đầu năm cho mặn mà. Vôi cuối năm để quét lại nhà cửa.', 1],
        ['Rằm tháng Giêng còn gọi là gì?', ['Tết Nguyên tiêu', 'Tết Đoan ngọ', 'Tết Hàn thực', 'Tết bù'], 'Tết Đoan ngọ là mùng 5 tháng 5, Tết Hàn thực là mùng 3 tháng 3 âm lịch.', 3],
        ['Xông đất nghĩa là gì?', ['Bước vào nhà người khác đầu tiên trong năm', 'Đi mua đất đầu năm', 'Đốt trầm quanh vườn', 'Chạy vào nhà lấy mứt'], 'Người xông đất được tin là mang vía của mình tới cho cả năm.', 2],
        ['Hoa nào hay chưng Tết ở miền Nam?', ['Mai vàng', 'Hoa sữa', 'Hoa gạo', 'Hoa mắt vì dọn nhà'], 'Miền Nam chuộng mai vàng, miền Bắc chuộng hoa đào.', 1],
        ['Tết Nguyên đán bắt đầu từ ngày nào âm lịch?', ['Mùng 1 tháng Giêng', 'Rằm tháng Chạp', '23 tháng Chạp', 'Ngày được nghỉ làm'], 'Nguyên đán nghĩa là buổi sớm đầu tiên của năm.', 1],
        ['Hoa nào là biểu tượng Tết miền Bắc?', ['Hoa đào', 'Hoa phượng', 'Hoa sen', 'Hoa tay'], 'Miền Bắc chuộng đào, miền Nam chuộng mai.', 1],
        ['Bánh chưng có hình gì?', ['Vuông', 'Tròn', 'Tam giác', 'Hình trái tim cho lãng mạn'], 'Bánh chưng vuông tượng cho đất.', 1],
        ['Phong bao lì xì quen thuộc nhất có màu gì?', ['Đỏ', 'Tím than', 'Xám tro', 'Màu tùy lương'], 'Đỏ là màu của may mắn và niềm vui.', 1],
        ['Năm Đinh Mùi là năm con gì?', ['Dê', 'Khỉ', 'Chó', 'Con ngoan trò giỏi'], 'Mùi là Dê, nên năm nay Dê Lộc được làm chủ.', 1],
        ['Cây nêu ngày Tết thường làm bằng cây gì?', ['Tre', 'Chuối', 'Phượng', 'Cột điện đầu ngõ'], 'Người xưa chọn cây tre cao, thẳng để dựng nêu.', 1],
        ['Món muối chua nào hay ăn kèm bánh chưng?', ['Dưa hành', 'Dưa leo dầm đá', 'Kim chi xoài', 'Mứt tắc'], '“Thịt mỡ, dưa hành” là cặp bài trùng ngày Tết.', 1],
        ['Con giáp nào đứng đầu mười hai con giáp?', ['Chuột', 'Rồng', 'Hổ', 'Heo, vì ăn trước'], 'Thứ tự mở đầu bằng Tý, tức là chuột.', 1],
        ['Ở miền Nam, ngày Tết hay nấu canh gì mong “khổ” đi qua?', ['Canh khổ qua', 'Canh chua me', 'Canh bí đỏ', 'Canh gì cũng khổ'], 'Khổ qua nhồi thịt: mong cái khổ qua đi.', 1],
        ['Loại hạt nào hay được cắn tách tách khi tiếp khách ngày Tết?', ['Hạt dưa', 'Hạt gạo', 'Hạt mưa', 'Hạt giống tâm hồn'], 'Hạt dưa đỏ, vừa cắn vừa chuyện trò.', 1],
        ['Mứt dừa làm từ phần nào của quả dừa?', ['Cùi dừa', 'Vỏ dừa', 'Gáo dừa', 'Nước dừa'], 'Cùi dừa bào mỏng, ngâm đường rồi sên khô.', 1],
        ['Trong mười hai con giáp, sau Mùi là con gì?', ['Thân (khỉ)', 'Dậu (gà)', 'Ngọ (ngựa)', 'Tỵ (rắn)'], 'Mùi rồi tới Thân, nên 2028 là năm Mậu Thân.', 1],
        ['Ông Công, ông Táo về trời ngày nào?', ['23 tháng Chạp', 'Mùng 3 tháng Giêng', '30 tháng Chạp', 'Rằm tháng Tám'], 'Nhà nhà tiễn Táo quân hôm 23 tháng Chạp.', 2],
        ['Tranh dân gian Đông Hồ ra đời ở tỉnh nào?', ['Bắc Ninh', 'Nam Định', 'Quảng Nam', 'Lâm Đồng'], 'Làng Đông Hồ thuộc vùng Kinh Bắc, tỉnh Bắc Ninh.', 2],
        ['Làng hoa đào nổi tiếng nhất Hà Nội là làng nào?', ['Nhật Tân', 'Bát Tràng', 'Vạn Phúc', 'Đồng Xuân'], 'Đào Nhật Tân có tiếng từ lâu đời.', 2],
        ['“Thịt mỡ, dưa hành, câu đối đỏ. Cây nêu, tràng pháo, bánh chưng...” gì?', ['Xanh', 'Vàng', 'Thơm', 'Ngon'], 'Đôi câu đối gói đủ hương vị Tết xưa.', 2],
        ['Ở TP. Hồ Chí Minh, đường hoa Tết quen thuộc nằm trên phố nào?', ['Nguyễn Huệ', 'Hàng Mã', 'Lê Duẩn', 'Tạ Hiện'], 'Đường hoa Nguyễn Huệ mở mỗi dịp Tết.', 2],
        ['Làng hoa Sa Đéc nổi tiếng thuộc tỉnh nào?', ['Đồng Tháp', 'Lâm Đồng', 'Hải Dương', 'Thanh Hóa'], 'Sa Đéc cung cấp hoa Tết cho khắp miền Tây và hơn thế.', 2],
        ['Tháng Chạp là tháng nào trong năm âm lịch?', ['Tháng 12', 'Tháng 1', 'Tháng 10', 'Tháng lĩnh thưởng'], 'Tháng Giêng mở đầu năm, tháng Chạp khép lại.', 2],
        ['Ngũ hành gồm những gì?', ['Kim, Mộc, Thủy, Hỏa, Thổ', 'Xuân, Hạ, Thu, Đông, Tết', 'Đông, Tây, Nam, Bắc, Giữa', 'Chua, Cay, Mặn, Ngọt, Đắng'], 'Mâm ngũ quả miền Bắc hay chọn màu theo ngũ hành.', 2],
        ['Bánh giầy tròn tượng trưng cho gì?', ['Trời', 'Đất', 'Mặt trống', 'Cái bụng sau Tết'], 'Bánh giầy tượng trời, bánh chưng tượng đất.', 2],
        ['Lễ hội gò Đống Đa mở vào mùng mấy Tết?', ['Mùng 5', 'Mùng 1', 'Mùng 10', 'Mùng 15'], 'Hội nhớ chiến thắng của vua Quang Trung đầu xuân Kỷ Dậu.', 2],
        ['Hội chùa Hương khai hội vào ngày nào?', ['Mùng 6 tháng Giêng', 'Mùng 1 tháng Giêng', 'Rằm tháng Bảy', '23 tháng Chạp'], 'Từ mùng 6, khách đi đò suối Yến vào động Hương Tích.', 2],
        ['Hội Lim, hội quan họ nổi tiếng, diễn ra vào tháng mấy âm lịch?', ['Tháng Giêng', 'Tháng Tư', 'Tháng Tám', 'Tháng Chạp'], 'Liền anh liền chị hát quan họ giữa mùa xuân.', 2],
        ['“Khai bút” đầu năm là làm gì?', ['Viết những chữ đầu tiên của năm', 'Mua bút mới', 'Khoe chữ ký', 'Mở hộp bút cũ'], 'Người đi học hay khai bút để cầu học hành tấn tới.', 2],
        ['“Tống cựu nghinh tân” nghĩa là gì?', ['Tiễn cái cũ, đón cái mới', 'Tổng vệ sinh nhà mới', 'Tặng quà cho người thân', 'Tân trang xe cũ'], 'Đúng tinh thần đêm giao thừa.', 2],
        ['Trong truyền thuyết, cá chép vượt Vũ Môn thì hóa thành gì?', ['Rồng', 'Phượng', 'Lân', 'Món kho riềng'], 'Vì vậy cá chép gợi ý chí vươn lên và chở được Táo quân.', 2],
        ['Ai là người trồng ra giống dưa hấu trong sự tích?', ['Mai An Tiêm', 'Lang Liêu', 'Sơn Tinh', 'Cuội'], 'Chuyện kể từ thời Hùng Vương.', 1],
        ['Chiến thắng Ngọc Hồi, Đống Đa đầu xuân diễn ra năm nào?', ['1789', '1771', '1802', '1954'], 'Vua Quang Trung đại phá quân Thanh dịp Tết Kỷ Dậu 1789.', 3],
        ['Bài thơ “Chợ Tết” tả phiên chợ quê là của ai?', ['Đoàn Văn Cừ', 'Xuân Quỳnh', 'Huy Cận', 'Tản Đà'], 'Thơ Đoàn Văn Cừ như một bức tranh chợ Tết đủ màu.', 3],
        ['Bài thơ “Mùa xuân nho nhỏ” là của ai?', ['Thanh Hải', 'Nguyễn Du', 'Tố Hữu', 'Trần Đăng Khoa'], 'Sau này được Trần Hoàn phổ nhạc.', 3],
        ['“Xuân đương tới, nghĩa là xuân đương qua” là câu thơ của ai?', ['Xuân Diệu', 'Hàn Mặc Tử', 'Nguyễn Bính', 'Chế Lan Viên'], 'Câu trong bài “Vội vàng”.', 3],
        ['Nhạc sĩ nào viết bài “Ly rượu mừng”?', ['Phạm Đình Chương', 'Trịnh Công Sơn', 'Văn Cao', 'Phạm Tuyên'], 'Bài hát chúc mọi nhà, mọi nghề một mùa xuân vui.', 3],
        ['Bài “Mùa xuân đầu tiên” quen thuộc là của nhạc sĩ nào?', ['Văn Cao', 'Hoàng Vân', 'An Thuyên', 'Trần Tiến'], 'Văn Cao viết bài này cho mùa xuân 1976.', 3],
        ['Ban nhạc nào hát “Happy New Year”, bài cứ Tết là vang khắp phố?', ['ABBA', 'The Beatles', 'Boney M', 'Westlife'], 'ABBA là ban nhạc Thụy Điển.', 3],
        ['Đinh Mùi thuộc mệnh nạp âm nào?', ['Thiên Hà Thủy', 'Lư Trung Hỏa', 'Đại Lâm Mộc', 'Sa Trung Kim'], 'Thiên Hà Thủy là nước trên trời, chung với Bính Ngọ.', 3],
        ['Có bao nhiêu thiên can?', ['10', '12', '8', '60'], 'Mười can ghép với mười hai chi thành vòng 60 năm.', 3],
        ['Làng tranh Sình nổi tiếng ở đâu?', ['Huế', 'Hà Nội', 'Bắc Ninh', 'Cần Thơ'], 'Tranh làng Sình chủ yếu dùng để thờ cúng.', 3],
        ['Tranh Hàng Trống là dòng tranh Tết của nơi nào?', ['Hà Nội', 'Huế', 'Hội An', 'Vũng Tàu'], 'Phố Hàng Trống ở khu phố cổ Hà Nội.', 3],
        ['Hội xuân Yên Tử khai hội vào ngày nào?', ['Mùng 10 tháng Giêng', 'Mùng 2 tháng Giêng', 'Rằm tháng Giêng', 'Mùng 3 tháng Ba'], 'Khách hành hương leo núi lên chùa Đồng.', 3],
        ['Người Tày, người Thái hay chơi trò gì trong hội xuân, tung quả vải qua vòng trên cao?', ['Ném còn', 'Đánh đáo', 'Kéo co', 'Bịt mắt bắt dê'], 'Quả còn khâu bằng vải, tua nhiều màu.', 2]
    ];
    // ---------- Đường lên mâm trên ----------
    // Mỗi tầng năm câu; muc là số câu lấy từ mức dễ, vừa, khó.
    const tang = [
        { ten: 'Bàn trẻ con', muc: [5, 0, 0] }, { ten: 'Mâm ngoài hiên', muc: [3, 2, 0] }, { ten: 'Mâm giữa nhà', muc: [1, 4, 0] },
        { ten: 'Mâm trên', muc: [0, 3, 2] }, { ten: 'Ghế Trạng nguyên', muc: [0, 1, 4] }
    ];
    // Bốc đề cho một tầng, ưu tiên câu chưa từng trả lời đúng (biet). Trả về số thứ tự câu.
    function raDe(muc, biet = [], r = random) {
        const da = new Set(biet);
        return muc.flatMap((n, m) => {
            const ca = quiz.map((q, i) => i).filter(i => quiz[i][3] === m + 1);
            return [...shuffle(ca.filter(i => !da.has(i)), r), ...shuffle(ca.filter(i => da.has(i)), r)].slice(0, n);
        });
    }
    // Đề của một ngày: cả xóm chung một đề, từ dễ tới khó.
    function deNgay(key) {
        let hat = 7;
        for (const ch of key) hat = Math.imul(hat, 31) + ch.charCodeAt(0) | 0;
        return raDe([2, 2, 1], [], seeded(hat));
    }
    const quizRanks = [[8, 'Trạng nguyên bánh chưng', 'Trả lời đúng hết. Tết này được miễn rửa bát.'], [6, 'Thám hoa mứt dừa', 'Hiểu Tết hơn nhiều người lớn trong họ.'], [4, 'Cử nhân hạt dưa', 'Đủ kiến thức để ngồi mâm trên.'], [2, 'Thí sinh bàn trẻ con', 'Ngồi gần ông bà thêm ít hôm là lên hạng.'], [0, 'Du khách mới đáp', 'Không sao, Tết năm nào cũng có, học dần.']];

    // ---------- Đọc theo nhịp ----------
    // Thêm câu rao cho đỡ lặp: mỗi đuôi số ba câu.
    const raoThem = [
        [['Mười ngày đếm ngược chờ mong,', 'áo hồng em diện, má hồng em xinh.'], ['Mười năm xa xứ nay về,', 'mẹ ra đầu ngõ khóc nhè mới vui.']],
        [['Một năm mới lại bắt đầu,', 'lì xì chưa thấy đã cầu bình an.'], ['Một nồi thịt kho thơm lừng,', 'ăn hoài không ngán, xin đừng nhắc cân.']],
        [['Hai tay bưng đĩa mứt gừng,', 'cay cay đầu lưỡi, xin đừng chê nha.'], ['Hai bên câu đối đỏ tươi,', 'ông đồ múa bút, miệng cười hề hà.']],
        [['Ba hôm chưa rửa chén đâu,', 'mẹ lườm một cái, cúi đầu đi ngay.'], ['Ba con gà trống gáy vang,', 'cả làng thức dậy rộn ràng đón xuân.']],
        [['Bốn phương con cháu sum vầy,', 'bà ngoại cười móm cả ngày không thôi.'], ['Bốn giờ đã dậy gói nem,', 'tới trưa ngủ gật, cho em làm giùm.']],
        [['Năm nay Đinh Mùi là đây,', 'dê vàng gõ cửa, lộc đầy quanh sân.'], ['Năm anh năm chị năm nơi,', 'Tết về đủ mặt, cả trời tiếng vui.']],
        [['Sáu giờ trống đánh đầu thôn,', 'con Vàng sợ quá chạy dồn vô mùng.'], ['Sáu đòn bánh tét treo cao,', 'ăn hoài chưa hết, chẳng sao để dành.']],
        [['Bảy giờ mẹ gọi dậy đi,', 'chúc Tết ông nội, còn gì ngủ thêm.'], ['Bảy bà chuyện vãn ngoài hiên,', 'hỏi con lương tháng có tiền chưa con.']],
        [['Tám giờ mở sòng bầu cua,', 'thua vài hột dưa cũng đùa cho vui.'], ['Tám giờ cụ vẫn còn dai,', 'kinh liền ba ván không ai sánh bằng.']],
        [['Chín tầng mây đỏ ráng chiều,', 'nhà ai nổi lửa, khói nhiều bánh chưng.'], ['Chín giờ còn chửa thấy chồng,', 'đi mua lá chuối hay rong chợ hoa.']]
    ];
    const rao = (n, r = random) => [verses[n % 10], ...raoThem[n % 10]][r(3)];
    // Những số còn thiếu để một hàng đủ, tính trên các hàng chỉ còn đúng một số.
    const dangCho = (grid, has) => grid.map(row => row.filter(n => n && !has(n))).filter(thieu => thieu.length === 1).map(thieu => thieu[0]);
    const ltDanh = n => [[10, 'Vua lô tô của xóm'], [3, 'Tay dò có số'], [1, 'Đã biết mùi Kinh'], [0, 'Mới ngồi chiếu']].find(x => n >= x[0])[1];

    const decks = {
        tet: { name: 'Đồ Tết', items: [['banhchung', 'Bánh chưng'], ['lixi', 'Lì xì'], ['hoadao', 'Hoa đào'], ['hoamai', 'Hoa mai'], ['denlong', 'Lồng đèn'], ['de', 'Con dê'], ['duahau', 'Dưa hấu'], ['nhip', 'Cái trống']] },
        ln: { name: 'Líu lưỡi L và N', items: [['non', 'Nón'], ['la', 'Lá'], ['nai', 'Nai'], ['lon', 'Lợn'], ['nen', 'Nến'], ['lua', 'Lửa'], ['noi', 'Nồi'], ['mangcau', 'Na']] },
        baucua: { name: 'Bầu cua', items: faces }
    };
    // Vòng sau nhanh hơn và trộn nhiều hình hơn.
    const rounds = [[92, 2], [104, 3], [116, 4], [130, 5], [146, 6], [164, 8]];
    // Bốn luật đọc: cùng trống, cùng hình, khác cái đầu phải nghĩ.
    const luatNhip = [
        { id: 'thuong', ten: 'Đọc thường', loi: 'Trống gõ tới hình nào thì đọc tên hình đó.' },
        { id: 'nguoc', ten: 'Đọc ngược', loi: 'Ô sáng chạy từ cuối về đầu. Mắt quen trái sang phải là líu ngay.' },
        { id: 'be', ten: 'Dê kêu Be', loi: 'Mỗi vòng có một hình cấm gọi tên: gặp nó thì kêu “Be!”.' },
        { id: 'up', ten: 'Úp hình', loi: 'Nhìn lúc đếm trống, vô nhịp là hình úp hết. Đọc theo trí nhớ, đọc xong ô nào lật ô đó.' }
    ];
    const phatNoi = ['uống một ly trà cho thông giọng', 'kêu tiếng dê ba lần thật to', 'chúc cả nhà một câu thật dài không được vấp', 'bóc quýt mời người ngồi bên', 'kể một chuyện Tết hồi nhỏ', 'đi rót nước cho bà', 'làm mặt dê cho cả nhà chụp một tấm'];
    // Bộ “Nhà mình”: tách tên người nhà gõ vào, bỏ trùng, tối đa tám người.
    const tenNha = chu => [...new Set(String(chu).split(/[,;\n]+/).map(t => t.trim().replace(/\s+/g, ' ').slice(0, 10)).filter(Boolean))].slice(0, 8);
    // Hình cấm của luật “Dê kêu Be”: hình có mặt ít ô nhất trong hàng.
    const hinhCam = row => { const dem = o => row.filter(x => x[1] === o[1]).length, it = Math.min(...row.map(dem)); return pick(row.filter(o => dem(o) === it)); };
    function beatRow(deck, level) { // deck: khoá bộ hình, hoặc danh sách hình tự chọn
        const pool = shuffle(Array.isArray(deck) ? deck : decks[deck].items).slice(0, rounds[level][1]);
        const row = Array.from({ length: 8 }, (_, i) => (i < pool.length ? pool[i] : pick(pool)));
        return shuffle(row);
    }

    // Bộ số có hạt giống (mulberry32), dùng cho bàn chung.
    const seeded = seed => { let s = seed >>> 0; return n => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); }; };

    return { seeded, random, shuffle, pick, faces, settle, baCon, baConDat, bcViec, bcMoi, bcTinh, bcDanh, newBoard, play, moves, think, nuocAn, quanDe, worth, quanCell, ticket, fullRow, verses, rao, dangCho, ltDanh, spell, fruits, regions, judgeTray, chuongMam, mamKhach, mamKiem, mamGiai, mamNgay, mamCho, tang, raDe, deNgay, words, newYear, calendar, customs, yearName, firstFoot, quiz, quizRanks, decks, rounds, beatRow, luatNhip, phatNoi, tenNha, hinhCam };
})();
