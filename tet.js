// The three activities run entirely in the browser and never write to a room.
const Tet = (() => {
    const el = id => document.getElementById(id);
    const dialog = el('festival-dialog');
    const fortunes = [
        ['Lộc gõ cửa', 'Một lời mời bất ngờ có thể dẫn đến một cuộc gặp thật vui. Thử nhận lời nhé!', 'Đỏ son'],
        ['Bình an', 'Một bữa cơm thong thả cùng người thương sẽ là món quà quý nhất hôm nay.', 'Xanh ngọc'],
        ['Như ý', 'Việc đã dự định bấy lâu có thể bắt đầu bằng một bước nhỏ ngay hôm nay.', 'Vàng mai'],
        ['Sum vầy', 'Có người đang mong được nghe giọng bạn. Gọi một cuộc điện thoại chúc Tết nhé!', 'Hồng đào'],
        ['Khởi sắc', 'Một ý tưởng hay sẽ đến khi bạn thử làm điều quen thuộc theo cách mới.', 'Cam quýt'],
        ['Hoan hỉ', 'Kể một câu chuyện vui hồi nhỏ, biết đâu cả nhà sẽ có thêm một kỷ niệm mới.', 'Tím mận'],
        ['Gặp duyên', 'Một câu chúc chân thành sẽ kéo hai người lâu ngày không gặp lại gần nhau.', 'Xanh lam'],
        ['Thuận buồm', 'Kế hoạch đầu năm sẽ nhẹ nhàng hơn khi có một người bạn đồng hành.', 'Xanh lá'],
        ['Vạn phúc', 'Một điều tử tế bạn làm hôm nay có thể trở thành niềm vui của cả tuần.', 'Đỏ gạch'],
        ['An nhiên', 'Đừng quên dành một buổi sáng cho chính mình, một tách trà và một bản nhạc.', 'Trắng kem']
    ];
    const challenges = {
        family: [
            'Kể tên 5 món ăn ngày Tết, mỗi món bắt đầu bằng một chữ cái khác nhau.',
            'Hát một đoạn nhạc xuân bằng tiếng “la” để cả nhà đoán tên bài.',
            'Chúc Tết mọi người bằng một câu có đủ ba từ “mai”, “vui” và “lộc”.',
            'Diễn tả việc gói bánh chưng bằng động tác để người bên cạnh đoán.',
            'Kể một kỷ niệm Tết hồi nhỏ mà ít ai trong nhà biết.',
            'Mời cả nhà tạo dáng như đang nhận một bao lì xì khổng lồ.',
            'Nói một điều bạn biết ơn về người ngồi bên trái.',
            'Kể tên các con giáp theo thứ tự, bắt đầu từ tuổi của bạn.',
            'Chúc Tết bằng hai câu thơ lục bát có tên người đối diện.',
            'Kể tên 4 loại bánh mứt trên bàn Tết trong một hơi.',
            'Đóng vai bà ngoại mời khách ăn thêm, mời sao cho không ai từ chối nổi.',
            'Đọc một câu ca dao hoặc tục ngữ có chữ “xuân”, “Tết” hoặc “năm”.',
            'Bắt chước tiếng ba con vật trong mười hai con giáp để cả nhà đoán.',
            'Kể mâm ngũ quả nhà mình năm nay nên có những gì, và vì sao.',
            'Nắm tay người bên phải và khen một điều họ làm giỏi nhất trong nhà.',
            'Hát chúc mừng năm mới theo giọng của một người trong nhà.',
            'Tả một món ăn Tết mà không nói tên nó, ai đoán được thì bạn qua lượt.',
            'Nói ba điều ước cho cả nhà trong năm Đinh Mùi.',
            'Đi một vòng quanh mâm kiểu múa lân, miệng đánh trống tùng tùng.',
            'Kể lần lì xì đầu tiên bạn còn nhớ: ai cho, tiêu vào gì.',
            'Chúc người lớn tuổi nhất một câu chưa ai trong bàn từng nói.'
        ],
        friends: [
            'Đọc lời chúc năm mới như một bình luận viên bóng đá đang tường thuật bàn thắng.',
            'Dùng 3 động tác để mô tả một người trong nhóm cho cả hội đoán.',
            'Kể tên 5 bài nhạc Tết. Hát một câu trong bài cuối cùng.',
            'Nói một lời chúc năm mới thật vui mà không dùng từ “chúc” và “năm”.',
            'Kể một chuyện vui của hội mình bằng đúng 10 từ.',
            'Đặt biệt danh ngày Tết cho ba người bạn, mỗi tên có một loại trái cây.',
            'Quảng cáo một chiếc bánh chưng như thể đó là món đồ công nghệ mới ra mắt.',
            'Chọn một người bạn và cùng nhau diễn tả cảnh đi chợ Tết không dùng lời.',
            'Nói liên tiếp 5 câu có vần “ang” mà không lặp từ cuối.',
            'Diễn cảnh bị họ hàng hỏi lương, và cách bạn lảng sang chuyện khác.',
            'Rao bán một cành đào ế đêm 29 Tết sao cho ai cũng muốn mua.',
            'Đọc một vế đối, người bên cạnh đối lại trong mười giây.',
            'Kể một lời hứa đầu năm ngoái của mình, rồi thú thật đã làm tới đâu.',
            'Bắt chước dáng đi của một người trong hội để cả bàn đoán.',
            'Đổi lời một bài nhạc xuân thành lời than hết tiền sau Tết.',
            'Dự báo vận năm mới cho người đối diện theo giọng thầy bói vui tính.',
            'Kể tên 6 việc phải làm trước giao thừa, không được ấp úng.',
            'Làm bình luận viên tường thuật cảnh gói bánh chưng đang tới hồi gay cấn.',
            'Mời một người nhảy cùng bạn mười giây, không có nhạc cũng nhảy.',
            'Nói một câu tiếng “Tết” bằng ba giọng vùng miền.',
            'Kể chuyện một cái Tết đáng nhớ nhất, chỉ được dùng đúng ba câu.'
        ]
    };
    const phat = [
        'Hát một câu nhạc xuân thật to.', 'Rót trà mời người lớn tuổi nhất bàn.', 'Khen thật lòng từng người đang chơi.',
        'Tạo dáng ông Thần Tài và giữ nguyên năm giây.', 'Bóc giúp cả bàn một đĩa hạt dưa hoặc một quả.',
        'Kể một lần bị hỏi “bao giờ cưới” hay “được mấy điểm”.', 'Bắt chước giọng một người trong nhà cho cả bàn đoán.',
        'Chúc người vừa được điểm cao nhất một câu thật kêu.', 'Múa lân tại chỗ mười nhịp.', 'Dọn giúp một món trên bàn.'
    ];
    const wishes = [
        'Năm mới vạn sự như ý, sức khoẻ dồi dào, cả nhà mình luôn đầy ắp tiếng cười!',
        'Chúc bạn một năm nhiều chuyến đi, nhiều cuộc gặp và thật nhiều điều khiến bạn mỉm cười.',
        'Mong mọi ngày đều có niềm vui nhỏ, mọi nẻo đường đều có người thương đồng hành.',
        'Xuân sang rực rỡ như hoa, bình an gõ cửa, cả nhà an vui!',
        'Chúc năm mới công việc thuận lợi, dự định thành công, tan làm đúng giờ và luôn vui khoẻ!'
    ];
    const themes = {
        ruby: ['#6d040b', '#ee2f27', ['#ffc93d', '#f0930f']], teal: ['#03382a', '#18a375', ['#ff9dba', '#e63d74']], plum: ['#c96a0c', '#ffd869', ['#ff9dba', '#e63d74']]
    };
    const goat = new Image(); // chỉ tải khi mở phần làm thiệp
    let timer, party = 'family', deck = [], wish = 0, frame;
    const dailyKey = 'lixi-fortune-v1';
    const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    function fortune(draw) {
        let item;
        try { item = JSON.parse(localStorage.getItem(dailyKey)); } catch { /* Storage unavailable. */ }
        if (!item || item.day !== today() || !fortunes[item.index]) item = null;
        if (!item && draw) {
            item = { day: today(), index: Math.floor(Math.random() * fortunes.length), number: 1 + Math.floor(Math.random() * 99) };
            try { localStorage.setItem(dailyKey, JSON.stringify(item)); } catch { /* A private session may be temporary. */ }
        }
        const [name, body, color] = item ? fortunes[item.index] : ['Một quẻ mỗi ngày', 'Nghĩ đến một điều bạn mong ước rồi gieo quẻ để nhận lời chúc đầu năm.'];
        el('fortune-title').textContent = name;
        el('fortune-body').textContent = body;
        el('fortune-luck').textContent = item ? color + '  ·  Số may mắn ' + item.number + '  ·  Mai gieo tiếp nhé!' : '';
        el('fortune-next').hidden = !!item;
        // Lá quẻ có sẵn nút lưu và khoe; chỉ khi thiếu tệp lá quẻ mới cần nút chép chữ.
        const la = typeof Que !== 'undefined';
        el('fortune-copy').hidden = !item || la; el('fortune-copy').textContent = 'Sao chép lời quẻ';
        if (la) Que.hien(item, [name, body, color], draw);
    }
    function stopTimer() {
        clearInterval(timer);
        el('challenge-timer').hidden = true;
        el('challenge-start').textContent = 'Bấm giờ 30 giây';
        delete el('challenge-start').dataset.xong;
        el('challenge-lai').hidden = true;
    }
    function nextChallenge() {
        stopTimer();
        if (!deck.length) {
            deck = [...challenges[party]];
            for (let i = deck.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [deck[i], deck[j]] = [deck[j], deck[i]];
            }
            if (deck.at(-1) === el('challenge-text').textContent) deck.reverse();
        }
        el('challenge-text').textContent = deck.pop(); if (dialog.open) { Sound.play('lat'); Vfx.pop(el('challenge-text'), 1.06, 300); }
    }
    function startTimer() {
        const timerEl = el('challenge-timer');
        if (el('challenge-start').dataset.xong) { Vfx.celebrate(2, el('challenge-start')); nextChallenge(); return; }
        if (!timerEl.hidden) { stopTimer(); return; }
        const end = Date.now() + 30000;
        timerEl.hidden = false;
        timerEl.textContent = '30 giây';
        el('challenge-start').textContent = 'Dừng đồng hồ';
        timer = setInterval(() => {
            const seconds = Math.ceil((end - Date.now()) / 1000);
            if (seconds > 0 && seconds <= 5 && timerEl.textContent !== seconds + ' giây') { Sound.play('dem'); Vfx.pop(timerEl, 1.3, 320); }
            timerEl.textContent = seconds > 0 ? seconds + ' giây' : 'Hết giờ!';
            if (seconds <= 0) {
                clearInterval(timer);
                el('challenge-start').textContent = 'Làm được rồi!';
                el('challenge-start').dataset.xong = '1';
                el('challenge-lai').hidden = false;
                Sound.play('chop'); Vfx.burst(timerEl, 'giay', { n: 30 });
            }
        }, 250);
    }
    // ---------- Thi cả nhà: chuyền một máy, mỗi người một thử thách, có điểm và hình phạt vui ----------
    let thi = null, thiHen, soNguoi = 4, soVong = 3;
    const tenKey = 'lixi-thi-ten', goiY = ['Bà', 'Ba', 'Mẹ', 'Bé Na', 'Cô Út', 'Chú Tư', 'Anh Hai', 'Ông'];
    const tron = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function h(tag, cls, text) { const node = document.createElement(tag); if (cls) node.className = cls; if (text !== undefined) node.textContent = text; if (tag === 'button') node.type = 'button'; return node; }
    function nut(text, cls, viec, id) { const b = h('button', cls, text); b.onclick = viec; if (id) b.id = id; return b; }
    function cap(...nuts) { const row = h('div', 'cap-nut'); row.append(...nuts); return row; }
    function chon(nhan, ds, dang, viec) {
        const box = h('div'), row = h('div', 'thi-chon'); row.setAttribute('role', 'group'); row.setAttribute('aria-label', nhan);
        for (const [giaTri, ten] of ds) {
            const b = nut(ten, '', () => { viec(giaTri); row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
            b.setAttribute('aria-pressed', String(giaTri === dang)); row.append(b);
        }
        box.append(h('p', 'thi-nhan', nhan), row); return box;
    }
    const oTen = () => [...el('panel-thi').querySelectorAll('.thi-ten input')];
    function dungThiGio() { clearInterval(thiHen); thiHen = 0; }
    function lapDanh() {
        let cu = []; try { cu = JSON.parse(localStorage.getItem(tenKey)) || []; } catch { /* Không nhớ cũng được. */ }
        let nhom = party;
        const ds = h('div', 'thi-ten'), dem = h('output', 'thi-so');
        const veO = () => {
            const dang = [...ds.querySelectorAll('input')].map(i => i.value);
            ds.replaceChildren(...Array.from({ length: soNguoi }, (_, i) => {
                const o = h('input', 'input-field'); o.maxLength = 14; o.autocomplete = 'off'; o.placeholder = goiY[i];
                o.value = dang[i] ?? cu[i] ?? ''; o.setAttribute('aria-label', 'Tên người thứ ' + (i + 1)); return o;
            }));
            dem.textContent = soNguoi + ' người';
        };
        const bot = nut('−', 'thi-dem', () => { if (soNguoi > 2) { soNguoi--; veO(); } }), them = nut('+', 'thi-dem', () => { if (soNguoi < 8) { soNguoi++; veO(); } });
        bot.setAttribute('aria-label', 'Bớt một người'); them.setAttribute('aria-label', 'Thêm một người');
        if (cu.length) soNguoi = Math.min(8, Math.max(2, cu.length));
        const hang = h('div', 'thi-hang'); hang.append(h('p', 'thi-nhan', 'Ai chơi?'), bot, dem, them);
        veO();
        const phan = [
            h('p', 'thi-loi', 'Chuyền một máy quanh bàn. Làm kịp 30 giây được 2 điểm, làm trễ được 1, chịu thua thì lãnh phạt.'),
            hang, ds,
            chon('Mấy vòng', [[2, '2 vòng'], [3, '3 vòng'], [5, '5 vòng']], soVong, v => { soVong = v; }),
            chon('Chơi với ai', [['family', 'Cả nhà'], ['friends', 'Hội bạn']], nhom, v => { nhom = v; }),
        ];
        const chan = h('div', 'thi-day'); chan.append(chanSetup());
        return [...phan, chan];
        function chanSetup() { return cap(nut('Quay lại', 'btn btn-outline', () => open('challenge')), nut('Bắt đầu', 'btn btn-gold', () => {
                const ten = oTen().map((o, i) => o.value.trim() || o.placeholder || 'Người ' + (i + 1));
                try { localStorage.setItem(tenKey, JSON.stringify(oTen().map(o => o.value.trim()))); } catch { /* Không nhớ cũng được. */ }
                thi = { ten, vong: soVong, luot: 0, diem: ten.map(() => 0), doi: ten.map(() => 1), nhom, bai: [], phat: [], buoc: 'chuyen', cau: '', con: 30 };
                veThi(); Sound.play('chop');
            }, 'thi-batdau')); }
    }
    const boc = () => { if (!thi.bai.length) thi.bai = tron(challenges[thi.nhom]); return thi.bai.pop(); };
    const ai = () => thi.luot % thi.ten.length;
    function cham(diem) {
        dungThiGio(); thi.diem[ai()] += diem;
        if (diem) { Sound.play(diem > 1 ? 'win' : 'chop'); Vfx.burst(el('panel-thi'), 'giay', { n: diem * 14 }); sangLuot(); }
        else { if (!thi.phat.length) thi.phat = tron(phat); thi.cau = thi.phat.pop(); thi.buoc = 'phat'; Sound.play('thua'); veThi(); }
    }
    function sangLuot() {
        thi.luot++; thi.buoc = thi.luot >= thi.ten.length * thi.vong ? 'het' : 'chuyen';
        veThi(); if (thi.buoc === 'het') { Sound.play('bigwin'); Vfx.celebrate(3, el('panel-thi')); }
    }
    function chayGio() {
        dungThiGio();
        thiHen = setInterval(() => {
            const o = el('thi-gio'); if (!o) return dungThiGio();
            const con = Math.max(0, Math.ceil((thi.het - Date.now()) / 1000));
            if (con !== thi.con) {
                thi.con = con; o.textContent = con ? con + ' giây' : 'Hết giờ!';
                if (con && con <= 5) { Sound.play('dem'); Vfx.pop(o, 1.25, 300); }
                if (!con) { Sound.play('chop'); el('thi-duoc').textContent = 'Xong, +1'; dungThiGio(); }
            }
        }, 250);
    }
    function veThi() {
        const box = el('panel-thi');
        if (!thi) { box.replaceChildren(...lapDanh()); return; }
        dungThiGio();
        const n = thi.ten.length, ten = thi.ten[ai()], vong = Math.floor(thi.luot / n) + 1;
        const dau = () => h('p', 'thi-vong', 'Vòng ' + vong + '/' + thi.vong + ' · ' + thi.ten.map((t, i) => (t + ' ' + thi.diem[i]).replace(/ /g, '\u00a0')).join(' · '));
        const bo = nut('Bỏ ván này', 'text-button thi-bo', () => { thi = null; veThi(); });
        if (thi.buoc === 'chuyen') {
            box.replaceChildren(dau(), h('p', 'thi-dua', 'Đưa máy cho'), h('h3', 'thi-nguoi', ten),
                nut('Mở thử thách', 'btn btn-gold btn-lg btn-block', () => { thi.cau = boc(); thi.buoc = 'lam'; thi.con = 30; thi.het = Date.now() + 30000; veThi(); Sound.play('lat'); }, 'thi-mo-cau'), bo);
        } else if (thi.buoc === 'lam') {
            const gio = h('strong', 'thi-gio', thi.con ? thi.con + ' giây' : 'Hết giờ!'); gio.id = 'thi-gio';
            const cau = h('p', 'thi-cau', thi.cau); cau.id = 'thi-cau';
            const doi = nut(thi.doi[ai()] ? 'Đổi câu khác (còn 1 lần)' : 'Hết lượt đổi câu', 'text-button', () => { thi.doi[ai()]--; thi.cau = boc(); thi.con = 30; thi.het = Date.now() + 30000; veThi(); Sound.play('lat'); });
            doi.disabled = !thi.doi[ai()];
            box.replaceChildren(dau(), h('h3', 'thi-nguoi', ten), cau, gio,
                cap(nut('Chịu thua', 'btn btn-outline', () => cham(0), 'thi-chiu'), nut(thi.con ? 'Xong, +2' : 'Xong, +1', 'btn btn-gold', () => cham(thi.con ? 2 : 1), 'thi-duoc')), doi);
            if (thi.con) chayGio();
        } else if (thi.buoc === 'phat') {
            box.replaceChildren(dau(), h('p', 'thi-dua', ten + ' lãnh phạt'), h('p', 'thi-cau', thi.cau),
                nut('Phạt xong rồi', 'btn btn-gold btn-block', sangLuot, 'thi-phat-xong'), bo);
        } else {
            const xep = thi.ten.map((t, i) => [t, thi.diem[i]]).sort((a, b) => b[1] - a[1]);
            const nhat = xep.filter(x => x[1] === xep[0][1]).map(x => x[0]);
            const bang = h('ol', 'thi-bang');
            for (const [t, d] of xep) {
                const li = h('li', d === xep[0][1] ? 'nhat' : ''); li.append(h('b', '', String(1 + xep.filter(x => x[1] > d).length)), h('span', '', t), h('strong', '', d + ' điểm')); bang.append(li);
            }
            const loi = 'Thi thử thách Tết: ' + xep.map(([t, d]) => t + ' ' + d + ' điểm').join(', ') + '. Vào chơi thử: ' + location.origin + location.pathname;
            const khoe = nut('Khoe kết quả', 'btn btn-outline', async () => {
                try { if (navigator.share) await navigator.share({ text: loi }); else { await navigator.clipboard.writeText(loi); khoe.textContent = 'Đã sao chép'; } }
                catch (err) { if (err.name !== 'AbortError') khoe.textContent = 'Chưa gửi được'; }
            });
            box.replaceChildren(h('p', 'thi-dua', nhat.length > 1 ? 'Đồng hạng nhất' : 'Vua thử thách'), h('h3', 'thi-nguoi', nhat.join(', ')), bang,
                cap(khoe, nut('Chơi ván nữa', 'btn btn-gold', () => { thi = null; veThi(); })));
        }
        dialog.scrollTop = 0;
    }
    function renderCard() {
        cancelAnimationFrame(frame);
        const canvas = el('card-preview'), ctx = canvas.getContext('2d');
        const [ground, ray, bloom] = themes[el('card-theme').value];
        const ink = '#3a0d0a', display = '"Phudu", sans-serif';
        const glow = ctx.createRadialGradient(540, 200, 40, 540, 400, 760);
        glow.addColorStop(0, ray); glow.addColorStop(1, ground);
        ctx.fillStyle = glow; ctx.fillRect(0, 0, 1080, 810);
        const gold = ctx.createLinearGradient(0, 200, 300, 760);
        [[0, '#fff3c4'], [.4, '#ffd263'], [.7, '#d98a1c'], [1, '#ffe08a']].forEach(stop => gold.addColorStop(...stop));
        // Vân đồng tâm mờ như mặt trống đồng
        ctx.strokeStyle = '#ffd98a2e'; ctx.lineWidth = 3;
        for (let r = 90; r < 700; r += r % 3 ? 26 : 44) { ctx.beginPath(); ctx.arc(540, 170, r, 0, 7); ctx.stroke(); }
        // Tờ giấy ở giữa, chú dê ngó qua mép trên
        if (goat.complete && goat.naturalWidth) ctx.drawImage(goat, 400, 4, 280, 280 * goat.naturalHeight / goat.naturalWidth);
        ctx.save(); ctx.shadowColor = '#2a020680'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 14;
        ctx.beginPath(); ctx.roundRect(80, 226, 920, 520, 40); ctx.fillStyle = '#fff8ea'; ctx.fill(); ctx.restore();
        ctx.strokeStyle = gold; ctx.lineWidth = 6; ctx.stroke();
        for (const [x, y, r] of [[84, 234, 54], [166, 206, 32], [996, 740, 58], [912, 768, 34], [1002, 636, 32], [82, 322, 28]]) {
            ctx.save(); ctx.translate(x, y); ctx.scale(r / 50, r / 50);
            const petal = ctx.createRadialGradient(0, 0, 6, 0, 0, 54);
            petal.addColorStop(0, bloom[1]); petal.addColorStop(.55, bloom[0]); petal.addColorStop(1, '#ffffff');
            ctx.shadowColor = '#2a020666'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
            for (let i = 0; i < 5; i++) {
                ctx.rotate(Math.PI * 2 / 5);
                ctx.fillStyle = petal; ctx.beginPath(); ctx.ellipse(0, -27, 21, 26, 0, 0, 7); ctx.fill();
            }
            ctx.shadowColor = 'transparent'; ctx.fillStyle = '#ffd263';
            for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * .7) * 12, Math.sin(i * .7) * 12, 3, 0, 7); ctx.fill(); }
            ctx.restore();
        }
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#c20f19'; ctx.font = '900 82px ' + display; ctx.fillText('Chúc mừng năm mới', 540, 322, 780);
        ctx.fillStyle = ink; ctx.font = '700 38px "Be Vietnam Pro", sans-serif';
        ctx.fillText('Gửi ' + (el('card-recipient').value.trim() || 'người thương'), 540, 400, 800);
        const msg = el('card-message').value.trim() || wishes[0];
        ctx.font = '400 36px "Be Vietnam Pro", sans-serif';
        const lines = [''];
        for (const word of msg.split(/(\n)|[^\S\n]+/u).filter(Boolean)) {
            if (word === '\n') { if (lines.at(-1)) lines.push(''); continue; }
            const line = (lines.at(-1) + ' ' + word).trim();
            if (ctx.measureText(line).width > 780 && lines.at(-1)) lines.push(word);
            else lines[lines.length - 1] = line;
        }
        const step = Math.min(54, 200 / lines.length);
        ctx.font = '400 ' + Math.min(36, Math.floor(step * 0.78)) + 'px "Be Vietnam Pro", sans-serif';
        lines.forEach((line, i) => ctx.fillText(line, 540, 526 + (i - (lines.length - 1) / 2) * step, 800));
        ctx.fillStyle = '#c20f19'; ctx.font = '700 42px ' + display;
        ctx.fillText(el('card-from').value.trim() || 'Thân mến', 540, 690, 760);
    }
    async function saveCard(share) {
        renderCard();
        const blob = await new Promise(resolve => el('card-preview').toBlob(resolve, 'image/png'));
        if (!blob) return;
        const filename = 'thiep-chuc-tet.png';
        if (share && window.File && navigator.canShare) {
            const files = [new File([blob], filename, { type: blob.type })];
            try {
                if (navigator.canShare({ files })) return await navigator.share({ files, title: 'Chúc mừng năm mới!' });
            } catch (err) { if (err.name === 'AbortError') return; }
        }
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = filename; link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
    function open(panel) {
        const section = el('panel-' + panel);
        dialog.querySelectorAll('section').forEach(item => { item.hidden = item !== section; });
        el('dialog-title').textContent = section.dataset.heading;
        if (panel === 'fortune') fortune(false);
        if (panel === 'challenge' && !el('challenge-text').textContent) nextChallenge();
        if (panel === 'thi') { stopTimer(); veThi(); }
        if (panel === 'card') {
            renderCard();
            document.fonts?.load('900 64px "Phudu"', 'Chúc mừng năm mới').then(renderCard, renderCard);
            goat.src ||= 'art/3d/dau-vui.webp?v=gam1';
            goat.decode().then(renderCard, () => {});
            el('share-card').hidden = !navigator.share || !navigator.canShare;
        }
        if (typeof XuongChu !== 'undefined') XuongChu.gan(dialog, panel === 'card' ? 'thiep' : null, dialog.querySelector('.dialog-heading'));
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
    }
    function init() {
        document.querySelectorAll('[data-panel]').forEach(button => {
            button.addEventListener('click', () => open(button.dataset.panel));
        });
        el('close-dialog').onclick = () => dialog.close();
        dialog.addEventListener('click', event => {
            const { left, right, top, bottom } = dialog.getBoundingClientRect();
            if (event.target === dialog && (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom)) dialog.close();
        });
        dialog.addEventListener('close', () => { stopTimer(); dungThiGio(); });
        el('thi-vao').onclick = () => open('thi');
        const theHd = [...dialog.querySelectorAll('.guide-the [role=tab]')];
        theHd.forEach(tab => { tab.onclick = () => {
            for (const t of theHd) { const on = t === tab; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); el(t.getAttribute('aria-controls')).hidden = !on; }
        }; });
        el('guide-tao').onclick = () => { dialog.close(); el('btn-role-host').click(); };
        el('guide-join').onclick = () => { dialog.close(); App.showScreen('screen-player-join'); };
        el('guide-tro').onclick = () => { dialog.close(); App.showScreen('screen-home'); el('tab-choi').click(); };
        el('account').onclick = () => {
            if (App.currentUser && !App.currentUser.isAnonymous) open('account');
            else App.requireAccount('screen-home');
        };
        el('fortune-next').onclick = async () => {
            // Lắc ống xăm một hồi rồi quẻ mới rơi ra
            const button = el('fortune-next'), tube = document.querySelector('#panel-fortune img'); if (button.disabled) return;
            button.disabled = true; button.textContent = 'Đang lắc ống xăm…';
            if (!Vfx.quiet()) for (let i = 0; i < 6; i++) { Sound.play('xucxac', { pitch: .8 + i * .05, pan: i % 2 ? .3 : -.3 }); Vfx.shake(tube, 9 + i * 2, 210); await new Promise(done => setTimeout(done, 190)); }
            fortune(false); // qua ngày mới trong lúc hộp còn mở thì dọn lá cũ
            let the; try { the = JSON.parse(localStorage.getItem(dailyKey)); } catch { the = null; }
            Sound.play('bat'); if (typeof Que !== 'undefined' && the?.day !== today()) await Que.the('✿');
            button.disabled = false; button.textContent = 'Gieo quẻ hôm nay'; fortune(true);
            if (typeof Que === 'undefined') { Vfx.celebrate(2, tube); Vfx.pop(el('fortune-title'), 1.3, 520); }
        };
        el('fortune-copy').onclick = async () => {
            try {
                await navigator.clipboard.writeText(el('fortune-title').textContent + ' — ' + el('fortune-body').textContent);
                el('fortune-copy').textContent = 'Đã sao chép';
            } catch { el('fortune-copy').textContent = 'Chọn lời quẻ để sao chép'; }
        };
        el('fortune-xam').onclick = () => { dialog.close(); Hoi.open('duxuan'); };
        el('challenge-next').onclick = nextChallenge;
        el('challenge-lai').onclick = () => { stopTimer(); startTimer(); };
        el('challenge-start').onclick = startTimer;
        document.querySelectorAll('[data-party]').forEach(button => {
            button.onclick = () => {
                party = button.dataset.party;
                document.querySelectorAll('[data-party]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
                deck = []; nextChallenge();
            };
        });
        el('panel-card').oninput = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(renderCard); };
        el('another-wish').onclick = () => {
            wish = (wish + 1) % wishes.length;
            el('card-message').value = wishes[wish]; renderCard();
        };
        el('card-zoom').onclick = el('card-preview').onclick = () => App.zoom(el('card-preview'), 'Thiệp chúc Tết');
        el('save-card').onclick = () => saveCard(false);
        el('share-card').onclick = () => saveCard(true);
        function network() { el('offline-note').hidden = navigator.onLine; }
        window.addEventListener('online', network);
        window.addEventListener('offline', network);
        network();
    }
    return { init, open, close: () => dialog.close() };
})();
