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
            'Chúc Tết bằng hai câu thơ lục bát có tên người đối diện.'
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
            'Nói liên tiếp 5 câu có vần “ang” mà không lặp từ cuối.'
        ]
    };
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
        el('fortune-copy').hidden = !item; el('fortune-copy').textContent = 'Sao chép lời quẻ';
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
        dialog.addEventListener('close', stopTimer);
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
            button.disabled = false; button.textContent = 'Gieo quẻ hôm nay'; fortune(true);
            Sound.play('bat'); Vfx.celebrate(2, tube); Vfx.pop(el('fortune-title'), 1.3, 520);
        };
        el('fortune-copy').onclick = async () => {
            try {
                await navigator.clipboard.writeText(el('fortune-title').textContent + ' — ' + el('fortune-body').textContent);
                el('fortune-copy').textContent = 'Đã sao chép';
            } catch { el('fortune-copy').textContent = 'Chọn lời quẻ để sao chép'; }
        };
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
