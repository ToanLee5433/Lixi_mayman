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
        ['Giao thừa đón năm Đinh Mùi rơi vào đêm nào của tháng Chạp?', ['Đêm 29', 'Đêm 30', 'Đêm 31', 'Đêm nào sếp cho nghỉ'], 'Tháng Chạp năm nay thiếu, chỉ có 29 ngày. Ai hẹn “30 Tết trả nợ” là có tính toán cả đấy.'],
        ['Ông Táo về trời bằng gì?', ['Cá chép', 'Ngựa sắt', 'Rùa vàng', 'Xe công nghệ, đang tăng giá'], 'Cá chép đưa Táo quân lên trời ngày 23 tháng Chạp, gợi tích cá chép hóa rồng.'],
        ['“Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết...”?', ['Thầy', 'Bạn', 'Xóm', 'Ở nhà ngủ'], 'Mùng ba là ngày học trò nhớ ơn thầy cô.'],
        ['Vì sao nhiều nhà miền Nam không bày chuối trên mâm ngũ quả?', ['Nghe giống “chúi nhủi”', 'Chuối nhanh chín', 'Chuối nặng quá', 'Khỉ sẽ tới xông đất'], 'Ở miền Bắc thì ngược lại, nải chuối xanh nằm dưới đỡ cả mâm.'],
        ['Mãng cầu, dừa, đu đủ, xoài đọc lái thành câu gì?', ['Cầu vừa đủ xài', 'Cầu đủ vừa xoay', 'Mãn nguyện đủ đầy', 'Mua đi đừng xót'], 'Người Nam đọc “dừa” gần như “vừa”, “xoài” gần như “xài”.'],
        ['Vì sao nhiều nhà kiêng đổ rác ba ngày đầu năm?', ['Sợ đổ mất lộc', 'Xe rác nghỉ Tết', 'Sợ hàng xóm nhìn', 'Do người trẻ tự nghĩ ra để lười'], 'Rác được gom vào góc nhà, chờ qua những ngày đầu năm mới đem đi.'],
        ['Trong truyền thuyết, ai làm ra bánh chưng, bánh giầy?', ['Lang Liêu', 'Mai An Tiêm', 'Thạch Sanh', 'Bà Năm đầu ngõ'], 'Lang Liêu dâng vua Hùng bánh vuông tượng đất và bánh tròn tượng trời.'],
        ['Mai An Tiêm gắn với loại quả nào?', ['Dưa hấu', 'Khế', 'Thị', 'Quả báo'], 'Bị đày ra đảo hoang, ông trồng được giống dưa ruột đỏ. Khởi nghiệp từ con số không đúng nghĩa.'],
        ['Cây nêu thường được hạ vào ngày nào?', ['Mùng 7 tháng Giêng', 'Mùng 1 tháng Giêng', '23 tháng Chạp', 'Khi nào hàng xóm hạ thì hạ'], 'Lễ hạ nêu, còn gọi là khai hạ, khép lại những ngày Tết.'],
        ['Lễ hóa vàng thường làm vào ngày nào nhất?', ['Mùng 3', 'Mùng 10', 'Rằm tháng Giêng', 'Ngày lĩnh lương'], 'Đây là lễ tiễn ông bà sau ba ngày Tết. Tùy nhà, tùy vùng có thể làm hôm khác.'],
        ['Bánh tét thường gói bằng lá gì?', ['Lá chuối', 'Lá dong', 'Lá sen', 'Lá thư tay'], 'Bánh chưng miền Bắc thường dùng lá dong, bánh tét thường dùng lá chuối.'],
        ['Mặt nào không có trên xúc xắc bầu cua?', ['Mực', 'Nai', 'Bầu', 'Tôm'], 'Sáu mặt là nai, bầu, gà, cá, cua, tôm. Mực đang bận nằm trên bếp than.'],
        ['Con giáp nào người Việt có mà người Trung Quốc dùng con vật khác?', ['Mèo', 'Dê', 'Rồng', 'Con nhà người ta'], 'Tuổi Mão ở Việt Nam là mèo, ở Trung Quốc là thỏ.'],
        ['Trước năm 2027, năm Đinh Mùi gần nhất là năm nào?', ['1967', '1979', '2015', 'Năm mẹ bảo “hồi mẹ bằng tuổi con”'], 'Can chi lặp lại sau 60 năm. 2015 cũng là năm Mùi nhưng là Ất Mùi.'],
        ['Năm con dê này nối tiếp năm con gì?', ['Ngựa', 'Khỉ', 'Rắn', 'Con deadline'], 'Bính Ngọ nhường chỗ cho Đinh Mùi, sau đó tới Mậu Thân.'],
        ['“Mỗi năm hoa đào nở, lại thấy...”?', ['Ông đồ già', 'Bà bán mứt', 'Cô hàng xóm', 'Quảng cáo nước ngọt'], 'Hai câu mở đầu bài “Ông đồ” của Vũ Đình Liên.'],
        ['Bàn ô ăn quan có bao nhiêu ô dân?', ['10', '8', '12', 'Tùy hôm đó còn phấn không'], 'Mười ô dân và hai ô quan ở hai đầu.'],
        ['Màu trắng óng ánh trên giấy tranh Đông Hồ đến từ đâu?', ['Vỏ con điệp', 'Bột gạo nếp', 'Nhũ bạc', 'Kim tuyến móng tay'], 'Vỏ điệp nghiền mịn, trộn hồ rồi quét lên giấy dó, gọi là giấy điệp.'],
        ['“Đầu năm mua muối, cuối năm mua...”?', ['Vôi', 'Vàng', 'Gạo', 'Vé về quê, giá chát'], 'Muối đầu năm cho mặn mà. Vôi cuối năm để quét lại nhà cửa.'],
        ['Rằm tháng Giêng còn gọi là gì?', ['Tết Nguyên tiêu', 'Tết Đoan ngọ', 'Tết Hàn thực', 'Tết bù'], 'Tết Đoan ngọ là mùng 5 tháng 5, Tết Hàn thực là mùng 3 tháng 3 âm lịch.'],
        ['Xông đất nghĩa là gì?', ['Bước vào nhà người khác đầu tiên trong năm', 'Đi mua đất đầu năm', 'Đốt trầm quanh vườn', 'Chạy vào nhà lấy mứt'], 'Người xông đất được tin là mang vía của mình tới cho cả năm.'],
        ['Hoa nào hay chưng Tết ở miền Nam?', ['Mai vàng', 'Hoa sữa', 'Hoa gạo', 'Hoa mắt vì dọn nhà'], 'Miền Nam chuộng mai vàng, miền Bắc chuộng hoa đào.']
    ];
    const quizRanks = [[8, 'Trạng nguyên bánh chưng', 'Trả lời đúng hết. Tết này được miễn rửa bát.'], [6, 'Thám hoa mứt dừa', 'Hiểu Tết hơn nhiều người lớn trong họ.'], [4, 'Cử nhân hạt dưa', 'Đủ kiến thức để ngồi mâm trên.'], [2, 'Thí sinh bàn trẻ con', 'Ngồi gần ông bà thêm ít hôm là lên hạng.'], [0, 'Du khách mới đáp', 'Không sao, Tết năm nào cũng có, học dần.']];

    // ---------- Đọc theo nhịp ----------
    const decks = {
        tet: { name: 'Đồ Tết', items: [['banhchung', 'Bánh chưng'], ['lixi', 'Lì xì'], ['hoadao', 'Hoa đào'], ['hoamai', 'Hoa mai'], ['denlong', 'Lồng đèn'], ['de', 'Con dê'], ['duahau', 'Dưa hấu'], ['nhip', 'Cái trống']] },
        ln: { name: 'Líu lưỡi L và N', items: [['non', 'Nón'], ['la', 'Lá'], ['nai', 'Nai'], ['lon', 'Lợn'], ['nen', 'Nến'], ['lua', 'Lửa'], ['noi', 'Nồi'], ['mangcau', 'Na']] },
        baucua: { name: 'Bầu cua', items: faces }
    };
    // Vòng sau nhanh hơn và trộn nhiều hình hơn.
    const rounds = [[92, 2], [104, 3], [116, 4], [130, 5], [146, 6], [164, 8]];
    function beatRow(deck, level) {
        const pool = shuffle(decks[deck].items).slice(0, rounds[level][1]);
        const row = Array.from({ length: 8 }, (_, i) => (i < pool.length ? pool[i] : pick(pool)));
        return shuffle(row);
    }

    // Bộ số có hạt giống (mulberry32), dùng cho bàn chung.
    const seeded = seed => { let s = seed >>> 0; return n => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); }; };

    return { seeded, random, shuffle, pick, faces, settle, newBoard, play, moves, think, worth, quanCell, ticket, fullRow, verses, spell, fruits, regions, judgeTray, words, newYear, calendar, customs, yearName, firstFoot, quiz, quizRanks, decks, rounds, beatRow };
})();
