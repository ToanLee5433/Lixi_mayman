// Hội xuân: các sạp trò chơi và tục lệ Tết. Chạy trọn trong trình duyệt,
// điểm chỉ để vui, không đọc hay ghi gì vào phòng lì xì.
const Hoi = (() => {
    const D = HoiData, art = HoiArt.svg;
    const storeKey = 'lixi-hoi-v1';
    const vn = n => n.toLocaleString('vi-VN');
    let root, stage, current = null, cleanup = [], store = { seeds: 100, seals: [], tasks: [], beat: 0 };
    try { store = { ...store, ...JSON.parse(localStorage.getItem(storeKey)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    if (!Array.isArray(store.seals)) store.seals = [];
    if (!Array.isArray(store.tasks)) store.tasks = [];
    if (!Number.isFinite(store.seeds) || store.seeds < 0) store.seeds = 100;
    const save = () => { try { localStorage.setItem(storeKey, JSON.stringify(store)); } catch { /* Chỉ giữ trong tab này. */ } };
    const calm = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sound = (type, opt) => { try { Sound.play(type, opt); } catch { /* Không có âm thanh vẫn chơi được. */ } };
    const note = (step, opt) => { try { Sound.note(step, opt); } catch { /* Như trên. */ } };
    // Nhạc nền của sạp: lên khi khách bắt đầu chơi, tự trả lại khi rời sạp
    let tuned = false;
    const song = (name, level) => { tuned = true; App.gameMusic(name); if (level !== undefined) Nhac.level(level); };
    const beat = ms => (calm() ? 0 : ms); // nhịp diễn, máy tắt chuyển động thì qua luôn
    const $ = selector => stage.querySelector(selector);
    const $$ = selector => [...stage.querySelectorAll(selector)];

    // Mọi hẹn giờ gắn với sạp đang mở và bị huỷ khi rời sạp.
    const later = (fn, ms) => { const id = setTimeout(fn, ms); cleanup.push(() => clearTimeout(id)); return id; };
    const every = (fn, ms) => { const id = setInterval(fn, ms); cleanup.push(() => clearInterval(id)); return id; };
    const wait = ms => new Promise(resolve => later(resolve, ms));
    function leave() { cleanup.forEach(fn => fn()); cleanup = []; if (tuned) { tuned = false; App.gameMusic(null); } }

    const stalls = [
        ['nhip', 'nhip', 'dao', 'Đọc theo nhịp', 'Trống dồn, hình tới, líu lưỡi là uống nước.'],
        ['baucua', 'batlac', 'son', 'Bầu cua', 'Lắc bát chơi một mình, hoặc mỗi người một máy.'],
        ['loto', 'loto', 'mai', 'Lô tô', 'Mỗi người một vé trên máy mình, ai Kinh trước ăn.'],
        ['oanquan', 'banquan', 'dong', 'Ô ăn quan', 'Đấu với máy, hoặc với người ở máy khác.'],
        ['dovui', 'dovui', 'cham', 'Đố vui Tết', 'Leo năm tầng mâm, hoặc cả bàn thi nhanh.'],
        ['nguqua', 'nguqua', 'mai', 'Bày mâm ngũ quả', 'Khách dặn sao bày vậy, đố cả xóm.'],
        ['xinchu', 'but', 'son', 'Xin chữ ông đồ', 'Thầy viết từng nét, bạn cũng tự tô được.'],
        ['lich', 'neu', 'dong', 'Lịch Tết', 'Đếm ngược, việc cần làm, tuổi xông đất.'],
        ['phaohoa', 'phao', 'cham', 'Bắn pháo hoa', 'Canh pháo nở đúng đỉnh, viết tên lên trời.']
    ];
    const extra = {}; // Trò thêm vào từ tệp khác qua Hoi.add
    const titleOf = id => extra[id]?.title || stalls.find(s => s[0] === id)[3];
    function seal(id) { if (!store.seals.includes(id)) { store.seals.push(id); save(); } }

    async function share(text, button) {
        const url = location.origin + location.pathname + '?hoi=' + current;
        try {
            if (navigator.share) { await navigator.share({ title: 'Hội xuân Đinh Mùi', text, url }); return; }
            await navigator.clipboard.writeText(text + '\n' + url);
            button.textContent = 'Đã sao chép, dán vào nhóm nhà thôi';
        } catch (err) { if (err.name !== 'AbortError') button.textContent = 'Máy không cho chia sẻ'; }
    }
    async function savePng(canvas, name) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob); link.download = name; link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    }
    const segmented = (name, label, options, chosen) => `<div class="hoi-seg" role="group" aria-label="${label}">` +
        options.map(([value, text]) => `<button type="button" data-${name}="${value}" aria-pressed="${value === chosen}">${text}</button>`).join('') + '</div>';
    const onSegment = (name, fn) => $$(`[data-${name}]`).forEach(button => {
        button.onclick = () => { $$(`[data-${name}]`).forEach(b => b.setAttribute('aria-pressed', String(b === button))); fn(button.dataset[name]); };
    });
    const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
    const daysTo = date => Math.round((Date.parse(date) - Date.parse(today())) / 864e5);

    // ---------- Cổng hội ----------
    function hub() {
        // Mọi nhãn đếm ngày đều tính tới mùng 1 theo ngày lịch, như ô lịch ngoài trang chủ.
        const left = daysTo('2027-02-06'), done = store.seals.length;
        stage.innerHTML = `<p class="hoi-lead">${left > 1 ? `Còn <b>${left} ngày</b> nữa tới Tết. Vào hội khởi động trước cho đỡ bỡ ngỡ.` : left === 1 ? 'Đêm nay giao thừa! Dọn nhà xong chưa mà vào đây?' : 'Năm Đinh Mùi tới rồi! Rủ cả nhà vào hội cho xôm.'}</p>
            ${Object.values(extra).map(e => e.banner?.() || '').join('')}
            <div class="day-sap hoi-stalls vao">${stalls.map(([id, picture, colour, name, text], i) => `<button class="sap sap-${colour}" style="--thu:${i}" data-hoi="${id}">${HoiArt.svg(picture).replace('hoi-art', 'hoi-art sap-hinh')}<strong>${name}</strong><span>${text}</span>${store.seals.includes(id) ? '<i class="hoi-seal">đã<br>ghé</i>' : ''}</button>`).join('')}</div>
            <p class="hoi-progress" role="status">${done === stalls.length ? 'Đủ chín dấu ghé sạp. Bạn chính thức là Hội trưởng Hội xuân, quyền lợi gồm có danh hiệu này.' : done ? `Bạn đã ghé ${done} trên ${stalls.length} sạp. Ghé đủ sẽ được phong chức.` : 'Ghé đủ chín sạp để được phong chức. Chức gì thì tới đó biết.'}</p>`;
    }

    // ---------- Đọc theo nhịp ----------
    const beatRanks = [[6, 'Lưỡi không xương thật'], [5, 'MC đám cưới tương lai'], [4, 'Phát thanh viên của xóm'], [3, 'Người kể chuyện có tâm'], [2, 'Cần thêm một ly trà'], [0, 'Lưỡi đang nghỉ Tết sớm']];
    function nhip() {
        let deck = 'tet', names = true, playing = false, level = 0, luat = 'thuong', cam = null; // cam: hình cấm gọi tên của vòng này
        const nh = store.nhip = { ky: {}, nha: 'Bà Nội, Ba, Má, Út', ...store.nhip };
        const nhaMinh = () => { const t = D.tenNha(nh.nha); return (t.length > 1 ? t : ['Bà Nội', 'Ba', 'Má', 'Út']).map(ten => [null, ten]); };
        const boHinh = () => (deck === 'nha' ? nhaMinh() : D.decks[deck].items);
        const tamHang = () => [...boHinh(), ...boHinh(), ...boHinh(), ...boHinh()].slice(0, 8); // hàng xem trước khi chưa chơi
        stage.innerHTML = `<div class="khung hoi-beat">
            <p class="hoi-mc" id="hoi-say" role="status">Nghe bốn tiếng trống lấy đà, rồi đọc to tên từng hình đúng nhịp. Mỗi vòng một nhanh.</p>
            <div class="nh-bo">${segmented('deck', 'Bộ hình', [...Object.entries(D.decks).map(([key, d]) => [key, d.name]), ['nha', 'Nhà mình']], deck)}</div>
            <label class="hoi-field nh-nha" id="nh-nha" hidden>Tên người nhà, cách nhau bằng dấu phẩy<input class="input-field" id="nh-ten" maxlength="100" autocomplete="off"></label>
            <div class="nh-luat" id="nh-luat" role="group" aria-label="Luật đọc"></div>
            <p class="nh-cam" id="nh-cam" role="status" hidden></p>
            <div class="hoi-beat-grid" id="hoi-row"></div>
            <div class="hoi-actions"><button class="btn btn-gold btn-lg" id="hoi-go">Vào nhịp</button><button class="btn" id="hoi-oops" hidden>Líu lưỡi rồi!</button></div>
            <div class="hoi-options"><label class="hoi-check"><input type="checkbox" id="hoi-names" checked> Hiện tên dưới hình</label><label class="hoi-check"><input type="checkbox" id="hoi-slow"> Tập chậm (không tính kỷ lục)</label></div>
            <p class="hoi-note">Trang không nghe giọng đâu: đọc sai thì tự bấm “Líu lưỡi rồi!”. Chơi cả nhóm thì chuyền máy theo vòng tròn, cả nhà bấm giúp. Hình phạt do bà nội quyết.</p></div>`;
        const chu = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const hinh = ([picture, name]) => (picture ? art(picture) : `<span class="nh-ten">${chu(name)}</span>`);
        const show = row => {
            $('#hoi-row').innerHTML = row.map((o, i) => `<figure style="--thu:${i}">${hinh(o)}${o[0] ? `<figcaption>${chu(o[1])}</figcaption>` : ''}</figure>`).join('');
            $('#hoi-row').classList.toggle('no-names', !names);
            $('#hoi-row').classList.remove('nh-up');
        };
        function veLuat() {
            $('#nh-luat').innerHTML = D.luatNhip.map(l => `<button type="button" data-luat="${l.id}" aria-pressed="${l.id === luat}" ${playing ? 'disabled' : ''}><span>${l.ten}</span><i>${nh.ky[l.id] ? `kỷ lục ${nh.ky[l.id]}/${D.rounds.length}` : 'chưa thử'}</i></button>`).join('');
            $$('[data-luat]').forEach(b => { b.onclick = () => { luat = b.dataset.luat; cam = null; $('#nh-cam').hidden = true; $('#hoi-say').textContent = D.luatNhip.find(l => l.id === luat).loi; veLuat(); show(tamHang()); sound('hat', { pitch: 1.2 }); }; });
        }
        veLuat(); show(tamHang());
        const music = document.getElementById('bgMusic');
        let nhacTam = false; // nhạc nền chỉ tắt tạm cho rõ trống, hết lượt hay rời sạp thì mở lại
        const traNhac = () => { if (nhacTam) { nhacTam = false; App.playMusic(true); } };
        const audio = () => { try { return document.getElementById('game-sound').checked && Sound.init() ? Sound.ctx : null; } catch { return null; } };
        // Vòng càng sau dàn trống càng đông: trống cái, thêm phách, trống con, rồi chập choã
        const under = [2, 4, 1, 3];
        function drum(time, beat, gap) {
            const hit = (name, at, opt) => Sound.voice(name, time + gap * at, opt), strong = beat % 4 === 0;
            hit('trong', 0, { vol: strong ? 1 : .6, pitch: strong ? 1 : 1.18 });
            if (beat < 4) { hit('cac', 0, { vol: 1 }); if (beat === 3) { hit('trong', .5, { vol: .6, pitch: 1.3 }); hit('trong', .75, { vol: .75, pitch: 1.3 }); } return; }
            hit('nguyet', 0, { note: under[(beat >> 1) % 4], vol: strong ? .8 : .5 });
            if (level >= 1) hit('cac', .5, { vol: .7, pan: .3 });
            if (level >= 2) hit('trongcon', .5, { vol: .7, pan: -.3 });
            if (level >= 3) hit('chach', beat % 2 ? 0 : .5, { vol: .7 });
            if (level >= 4) hit('trongcon', .75, { vol: .55, pitch: 1.2, pan: .3 });
        }
        // Đồng hồ âm thanh giữ nhịp đều, hình chạy theo cùng mốc thời gian.
        function measure(bpm, row, resume) {
            return new Promise(resolve => {
                const ctx = audio(), gap = 60 / bpm, begin = performance.now() + 140, base = ctx ? ctx.currentTime + 0.14 : 0;
                let beat = -1, queued = 0, frame;
                const cells = $$('#hoi-row figure'), thuTu = luat === 'nguoc' ? [...cells].reverse() : cells;
                const tick = () => {
                    const time = (performance.now() - begin) / 1000;
                    while (ctx && queued < 12 && base + queued * gap < ctx.currentTime + 0.12) { drum(Math.max(ctx.currentTime, base + queued * gap), queued, gap); queued++; }
                    const now = Math.floor(time / gap);
                    if (now !== beat && now >= 0) {
                        beat = now;
                        if (beat < 4) { $('#hoi-say').innerHTML = `<b class="hoi-dem">${['Bốn', 'Ba', 'Hai', 'Một'][beat]}</b>`; }
                        if (beat >= 4 && thuTu[beat - 4]) { const o = thuTu[beat - 4]; Vfx.burst(o, 'sao', { n: 5, power: 190, scale: .9 }); if (beat % 4 === 0) Vfx.ring(o, { size: 170, life: .4, mo: .6 }); }
                        if (beat === 4) { $('#hoi-say').innerHTML = `<b class="hoi-dem">Đọc!</b>`; if (luat === 'up') $('#hoi-row').classList.add('nh-up'); }
                        thuTu.forEach((cell, i) => { cell.classList.toggle('on', i === beat - 4); cell.classList.toggle('past', i < beat - 4); });
                    }
                    if (!resume.live) { cancelAnimationFrame(frame); resolve(false); return; }
                    if (time >= gap * 12) { cells.forEach(cell => { cell.classList.remove('on'); cell.classList.add('past'); }); resolve(true); return; }
                    frame = requestAnimationFrame(tick);
                };
                tick();
            });
        }
        let run = { live: false };
        const stop = () => { run.live = false; };
        cleanup.push(() => { stop(); traNhac(); });
        const cheers = ['Ngon! Trống nhanh hơn nhé.', 'Chưa líu à? Bá khí đấy.', 'Hàng xóm bắt đầu ngó sang.', 'Cô MC hội chợ vừa xin số bạn.', 'Vòng cuối. Hít một hơi thật sâu.'];
        function finish(cleared) {
            playing = false; stop(); traNhac(); $('#hoi-row').closest('.khung').classList.remove('dang-nhip');
            const chamQua = $('#hoi-slow').checked, moi = !chamQua && cleared > (nh.ky[luat] || 0);
            if (moi) nh.ky[luat] = cleared;
            if (!chamQua && luat === 'thuong') store.beat = Math.max(store.beat || 0, cleared);
            $('#hoi-slow').disabled = false; $('#nh-ten').disabled = false; save(); seal('nhip'); veLuat(); $('#nh-cam').hidden = true; $('#hoi-row').classList.remove('nh-up');
            const rank = beatRanks.find(r => cleared >= r[0])[1], tenLuat = D.luatNhip.find(l => l.id === luat).ten;
            $('#hoi-say').innerHTML = `${cleared === D.rounds.length ? `Đã chạy hết <b>${cleared} vòng</b>. Trang không nghe giọng, bạn đọc đúng cả thì nhận danh hiệu` : `Dừng sau <b>${cleared} trên ${D.rounds.length} vòng</b>. Danh hiệu:`} <b>${rank}</b>.${moi && cleared > 1 ? ' Kỷ lục mới!' : nh.ky[luat] > cleared ? ` Kỷ lục luật này là ${nh.ky[luat]}.` : ''}${cleared < D.rounds.length ? ` <span class="nh-phat">Bà nội phạt: ${D.pick(D.phatNoi)}.</span>` : ''}`;
            $('#hoi-oops').hidden = true;
            $('#hoi-go').hidden = false; $('#hoi-go').textContent = 'Chơi lại';
            $$('[data-deck]').forEach(b => { b.disabled = false; });
            let button = $('#hoi-brag');
            if (!button) { button = document.createElement('button'); button.className = 'btn'; button.id = 'hoi-brag'; $('.hoi-actions').append(button); }
            button.hidden = false; button.textContent = 'Thách bạn bè';
            button.onclick = () => share(`Tôi đọc theo nhịp Tết (luật ${tenLuat}) qua ${cleared}/${D.rounds.length} vòng, danh hiệu “${rank}”. Bạn trụ được mấy vòng?`, button);
            const row = $('#hoi-row');
            if (cleared === D.rounds.length) Vfx.celebrate(3, row); else if (cleared >= 3) Vfx.celebrate(2, row); else { sound('thua'); Vfx.shake(row, 9); }
        }
        $('#hoi-go').onclick = async () => {
            if (playing) return;
            playing = true; level = 0; run = { live: true };
            const mine = run;
            if (!music.paused || App._danNhac) { nhacTam = true; App.playMusic(false); }
            $('#hoi-go').hidden = true; $('#hoi-oops').hidden = false; if ($('#hoi-brag')) $('#hoi-brag').hidden = true;
            $$('[data-deck],[data-luat]').forEach(b => { b.disabled = true; }); $('#hoi-slow').disabled = true; $('#nh-ten').disabled = true;
            const khung = $('#hoi-row').closest('.khung'); khung.classList.add('dang-nhip'); khung.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
            while (mine.live && level < D.rounds.length) {
                const hang = D.beatRow(deck === 'nha' ? nhaMinh() : deck, level);
                show(hang);
                cam = luat === 'be' ? D.hinhCam(hang) : null;
                $('#nh-cam').hidden = !cam;
                if (cam) { $('#nh-cam').innerHTML = `Gặp ${hinh(cam)} <b>${chu(cam[1])}</b> thì kêu <b>Be!</b>`; Vfx.pop($('#nh-cam'), 1.08); }
                const ok = await measure(D.rounds[level][0] * ($('#hoi-slow').checked ? .7 : 1), null, mine);
                if (!ok || !mine.live) return;
                level++;
                if (level < D.rounds.length) { sound('lenbac'); Vfx.burst($('#hoi-row'), 'giay', { n: 16 + level * 5, power: 620 }); $('#hoi-say').textContent = `Vòng ${level} xong. ${cheers[level - 1]}`; await wait(1500); }
            }
            if (mine.live) finish(level);
        };
        $('#hoi-oops').onclick = () => { if (playing) finish(level); };
        $('#hoi-names').onchange = event => { names = event.target.checked; $('#hoi-row').classList.toggle('no-names', !names); };
        onSegment('deck', value => { deck = value; $('#nh-nha').hidden = deck !== 'nha'; show(tamHang()); });
        $('#nh-ten').value = nh.nha;
        $('#nh-ten').oninput = event => { nh.nha = event.target.value; save(); if (!playing) show(tamHang()); };
    }

    // ---------- Bầu cua ----------
    function baucua() {
        const say = {
            start: ['Xuống hạt dưa đi bà con, bát sắp úp rồi!', 'Linh cảm đầu năm mách con gì thì đặt con đó.', 'Nhìn con nào nó nháy mắt lại thì đặt.'],
            shake: ['Lắc cho đều, lắc cho kêu...', 'Đừng nhìn bát, nhìn nhà cái kìa!', 'Ai đang chắp tay đó, thấy rồi nha.'],
            wait: ['Bát úp rồi. Chạm vào bát để mở, hoặc hồi hộp thêm chút.', 'Im lặng nào. Tim đập đủ chưa? Chạm vào bát để mở.'],
            lose: ['Hụt rồi! Tiền đi thay... à, hạt dưa đi thay người.', 'Con đó hôm nay về quê rồi.', 'Thua keo này, bóc hạt dưa keo khác.'],
            win: ['Trúng rồi! Cả chiếu quay sang nhìn bạn.', 'Tay này đi hái lộc là hết cây.', 'Có lộc! Nhớ chia hạt dưa cho người ngồi bên.'],
            triple: ['Bão! Ba con giống nhau, cả xóm nghe tiếng hú!']
        };
        let bets = {}, last = {}, chip = 10, state = 'bet', dice = ['ga', 'cua', 'ca'], solo = true, scene = null, pulse; // scene: hạt dưa và cửa đặt đang diễn lúc mở bát
        const bc = store.bc = { viec: [], dem: {}, xong: 0, so: [], ba: '', thua: 0, ...store.bc };
        bc.viec = bc.viec.filter(id => D.bcViec.some(q => q.id === id)).slice(0, 3);
        while (bc.viec.length < 3) bc.viec.push(D.bcMoi(bc.viec));
        let chieu; // con mỗi người bà con đặt ván này
        const moiVan = () => { chieu = D.baConDat({ ba: bc.ba, thua: bc.thua, ra: bc.so.at(-1) }); if (chieu.ba !== bc.ba) { bc.ba = chieu.ba; bc.thua = 0; } };
        const anhBaCon = { ba: 'n-ba-hoi', tu: 'n-chu-hoi', na: 'n-ti-hoi' };
        const dauNguoi = id => `<img src="art/3d/${anhBaCon[id]}.webp?v=tro1" width="24" height="24" alt="">`;
        const tenMat = f => D.faces.find(x => x[0] === f)[1];
        moiVan();
        stage.innerHTML = `<div class="hoi-table">
            <div class="khung hoi-bowlside">
                <p class="hoi-mc" id="hoi-say" role="status">${D.pick(say.start)}</p>
                <button class="hoi-plate" id="hoi-plate" aria-label="Mở bát" disabled><span class="hoi-dice" id="hoi-dice"></span><span class="hoi-bowl" id="hoi-bowl">${bowl()}</span></button>
                ${segmented('solo', 'Cách chơi', [['1', 'Một mình'], ['0', 'Chỉ lắc cho cả nhà']], '1')}
            </div>
            <div class="khung hoi-betside">
                <div class="hoi-purse"><span class="hoi-seed">${art('hatdua')}</span><b id="hoi-seeds"></b><span>hạt dưa</span><button class="text-button" id="hoi-clear">Rút hết về</button></div>
                <ul class="bc-nguoi" id="bc-nguoi" aria-label="Bà con ngồi chung chiếu"></ul>
                <div class="hoi-mat">${D.faces.map(([id, name]) => `<button data-face="${id}" aria-label="${name}">${art(id)}<span>${name}</span><b hidden></b></button>`).join('')}</div>
                <div class="hoi-chips"><span>Mỗi lần chạm đặt</span>${segmented('chip', 'Số hạt dưa mỗi lần đặt', [['5', '5'], ['10', '10'], ['50', '50']], '10')}<button class="btn btn-sm" id="hoi-again" hidden>Đặt như ván trước</button></div>
                <button class="btn btn-gold btn-lg btn-block" id="hoi-roll">Lắc bát</button>
                <p class="hoi-note">Hạt dưa chỉ để vui, không đổi được ra tiền. Trúng một con ăn một, hai con ăn hai, ba con ăn ba.</p>
            </div>
            <section class="khung bc-viec" aria-label="Việc xin lộc"><h2>Việc xin lộc</h2><p class="bc-danh" id="bc-danh"></p><ul id="bc-viec"></ul><div class="bc-so" id="bc-so"></div></section></div>`;
        function bowl() { return '<img src="art/3d/h-bat.webp?v=tro4" width="448" height="292" alt="">'; }
        const total = () => Object.values(bets).reduce((a, b) => a + b, 0);
        const drawDice = () => { $('#hoi-dice').innerHTML = dice.map(face => `<i>${art(face)}</i>`).join(''); };
        function veChieu(ra) { // ra: xúc xắc vừa mở, để đánh dấu ai trúng
            $('#bc-nguoi').innerHTML = D.baCon.map(([id, ten]) => `<li class="${ra ? (ra.includes(chieu[id]) ? 'trung' : 'trat') : ''}">${dauNguoi(id)}<span>${ten}<b>${tenMat(chieu[id])}</b></span></li>`).join('');
            $$('[data-face]').forEach(o => { o.querySelector('em')?.remove(); const ai = D.baCon.filter(([id]) => chieu[id] === o.dataset.face); if (ai.length) o.insertAdjacentHTML('beforeend', `<em aria-hidden="true">${ai.map(([id]) => dauNguoi(id)).join('')}</em>`); });
        }
        function veViec(moi = []) {
            $('#bc-danh').innerHTML = `Đã xong <b>${bc.xong}</b> việc · ${D.bcDanh(bc.xong)}`;
            $('#bc-viec').innerHTML = bc.viec.map(id => { const q = D.bcViec.find(x => x.id === id), da = bc.dem[id] || 0; return `<li class="${moi.includes(id) ? 'moi' : ''}"><span>${q.chu}${q.can > 1 ? ` <i>${da}/${q.can}</i>` : ''}</span><b>+${q.thuong}</b></li>`; }).join('');
            $('#bc-so').innerHTML = bc.so.length ? `<span>Mấy ván trước</span>${bc.so.slice(-5).map(van => `<span class="bc-van" role="img" aria-label="${van.map(tenMat).join(', ')}">${van.map(f => art(f)).join('')}</span>`).join('')}` : '';
        }
        function refresh() {
            $('#hoi-seeds').textContent = vn(scene ? scene.seeds : store.seeds);
            $$('[data-face]').forEach(button => {
                const amount = (scene ? scene.bets : bets)[button.dataset.face] || 0, badge = button.querySelector('b');
                badge.hidden = !amount; badge.textContent = amount;
                button.setAttribute('aria-label', D.faces.find(f => f[0] === button.dataset.face)[1] + (amount ? ', đã đặt ' + amount : ''));
            });
            $('#hoi-clear').hidden = !total() || state !== 'bet';
            const before = Object.values(last).reduce((a, b) => a + b, 0);
            $('#hoi-again').hidden = !before || total() > 0 || state !== 'bet' || before > store.seeds;
            $('#hoi-roll').textContent = state === 'ready' ? 'Mở bát!' : state === 'shake' ? 'Đang lắc...' : state === 'open' ? 'Mở rồi, mở rồi...' : 'Lắc bát';
            $('#hoi-roll').disabled = state === 'shake' || state === 'open';
            $('#hoi-plate').disabled = state !== 'ready';
        }
        async function settleUp() {
            // Tính xong và lưu trước rồi mới diễn, nên rời sạp giữa chừng cũng không lệch hạt nào.
            const bowl = $('#hoi-bowl'), purse = $('#hoi-seeds'), was = store.seeds, staked = total(), back = D.settle(bets, dice), triple = dice.every(face => face === dice[0]);
            state = 'open'; clearInterval(pulse); seal('baucua'); store.seeds += back; last = bets; bets = {}; scene = { seeds: was, bets: last };
            let vuaXong = [], viecMoi = [], truoc = bc.viec;
            if (solo) {
                const kq = D.bcTinh(bc.viec, bc.dem, { bets: last, dice, baCon: chieu });
                vuaXong = kq.xong; viecMoi = kq.viec.filter(id => !truoc.includes(id)); bc.viec = kq.viec; bc.dem = kq.dem; bc.xong += vuaXong.length;
                store.seeds += vuaXong.reduce((a, q) => a + q.thuong, 0);
            }
            bc.thua = dice.includes(chieu.ba) ? 0 : bc.thua + 1; bc.so = [...bc.so, dice].slice(-8);
            const broke = solo && store.seeds < 5; if (broke) store.seeds = 100;
            save(); refresh();
            bowl.className = 'hoi-bowl open'; $('#hoi-plate').classList.remove('cho'); sound('bat'); sound('vut', { delay: .05, vol: .7 }); Vfx.burst($('#hoi-dice'), 'bui', { n: 14, power: 260 });
            await wait(beat(440));
            const cubes = $$('#hoi-dice i');
            for (let i = 0; i < 3; i++) {
                const tile = $(`[data-face="${dice[i]}"]`), hit = solo && last[dice[i]];
                cubes[i].classList.add('sang'); tile.classList.add('hit'); note(4 + i * 2, { vol: .9 }); sound('trong', { vol: .5, pitch: 1 + i * .08 });
                Vfx.ring(cubes[i], { size: 130, life: .4 }); if (hit) { Vfx.pop(tile, 1.09); Vfx.burst(tile, 'sao', { n: 12, power: 260 }); sound('chuong', { note: 9 + i * 2 }); }
                await wait(beat(270));
            }
            const names = dice.map(face => D.faces.find(f => f[0] === face)[1]).join(', ');
            let text = names + '. ';
            if (!solo) text += triple ? say.triple[0] : 'Nhà cái chung chi đi nào!';
            else if (triple && back) text += say.triple[0] + ` Lời ${back - staked} hạt.`;
            else if (back > staked) text += D.pick(say.win) + ` Lời ${back - staked} hạt.`;
            else if (back) text += back === staked ? 'Huề vốn, coi như tập thể dục tay.' : `Gỡ lại được ${back} hạt, còn hơn không.`;
            else text += D.pick(say.lose);
            if (broke) text += ' Hết sạch hạt dưa, bà ngoại dúi thêm 100 hạt và dặn chơi ít thôi.';
            if (solo && !vuaXong.length) { // một người bà con lên tiếng cho rôm rả
                const [id, ten] = D.pick(D.baCon), duoc = dice.includes(chieu[id]), con = tenMat(chieu[id]);
                const loi = duoc ? { ba: `${con} của bà đó, thấy chưa!`, tu: 'Tui nói rồi mà!', na: 'Trúng rồi, cho con kẹo!' } : { ba: `Con ${con} nay ngủ quên rồi.`, tu: 'Ván sau gỡ, ván sau gỡ.', na: `Huhu, con ${con} trốn mất.` };
                text += ` ${ten}: “${loi[id]}”`;
            }
            if (vuaXong.length) text += ` Xong ${vuaXong.length > 1 ? vuaXong.length + ' việc' : 'một việc'} xin lộc, thêm ${vuaXong.reduce((a, q) => a + q.thuong, 0)} hạt!`;
            $('#hoi-say').textContent = text;
            if (solo) veChieu(dice);
            veViec(viecMoi);
            if (vuaXong.length) later(() => { Vfx.burst($('#hoi-say'), 'xu', { n: 14 }); Vfx.pop($('#hoi-say'), 1.05); sound('chuong', { note: 14 }); }, beat(380));
            // Cửa trật thì hạt bị gom về bát, cửa trúng thì hạt chạy về túi.
            const lost = Object.keys(last).filter(f => !dice.includes(f)), won = Object.keys(last).filter(f => dice.includes(f));
            lost.forEach(f => Vfx.fly($(`[data-face="${f}"]`), $('#hoi-dice'), { n: 5, kind: 'hat', size: 20, time: .5 })); if (lost.length) sound('chia', { delay: .1 });
            if (triple && (back || !solo)) { Vfx.shake($('.hoi-table'), 9); Vfx.celebrate(back ? 4 : 3, $('#hoi-dice')); } else if (back > staked) Vfx.celebrate(back - staked >= 60 ? 3 : 2, $('#hoi-dice')); else if (solo && !back) sound('thua'); else sound('ankhach');
            won.forEach(f => Vfx.fly($(`[data-face="${f}"]`), $('.hoi-seed'), { n: Math.min(12, 3 + Math.ceil(last[f] / 8)), kind: 'hat', size: 24, time: .7, each: i => { if (i < 9) sound('hat', { pitch: 1 + i * .05, vol: .8 }); } }));
            scene = null; state = 'bet'; refresh();
            if (won.length || broke || vuaXong.length) { purse.textContent = vn(was); await wait(beat(560)); if (state === 'bet' && !total()) { Vfx.count(purse, was, store.seeds, { ms: 700, show: n => vn(Math.round(n)) }); Vfx.pop($('.hoi-purse'), 1.06); } }
        }
        async function roll() {
            if (state === 'ready') return settleUp();
            if (state !== 'bet') return;
            $('#hoi-seeds').chay = -1; // số đang chạy thì dừng lại
            if (solo && !total()) { $('#hoi-say').textContent = 'Chưa đặt con nào mà. Chạm vào một con đi đã.'; return; }
            state = 'shake'; refresh(); save(); song('hoi', 1);
            // Trên điện thoại nút lắc nằm dưới bàn, nên kéo màn hình về chỗ cái bát.
            const side = $('.hoi-bowlside');
            if (side.getBoundingClientRect().top < 0) side.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
            $$('[data-face]').forEach(b => b.classList.remove('hit'));
            if (bc.so.length && $('#bc-nguoi li.trung, #bc-nguoi li.trat')) { moiVan(); veChieu(); }
            $('#hoi-bowl').className = 'hoi-bowl';
            $('#hoi-say').textContent = D.pick(say.shake);
            await wait(calm() ? 60 : 380); sound('bat'); sound('dap', { vol: .5, pitch: 1.4 });
            dice = Array.from({ length: 3 }, () => D.faces[D.random(6)][0]); drawDice();
            $('#hoi-plate').classList.add('shaking');
            Nhac.level(2); for (let i = 0; i < 8; i++) { sound('xucxac', { vol: .8 + i * .06, pitch: .92 + i * .03, pan: i % 2 ? .25 : -.25 }); if (i % 2) sound('trongcon', { vol: .6 }); await wait(calm() ? 30 : 165); }
            const plate = $('#hoi-plate'), seat = plate.getBoundingClientRect(); plate.classList.remove('shaking'); plate.classList.add('cho');
            sound('bat', { pitch: .82 }); sound('dap'); Vfx.shake($('.hoi-bowlside'), 6, 300); Vfx.burst(seat.left + seat.width / 2, seat.top + seat.height * .84, 'bui', { n: 16, power: 380 });
            // Bát úp rồi thì tim đập, tối đa mười nhịp cho đỡ ồn
            let thumps = 0; pulse = every(() => { if (++thumps > 10 || state !== 'ready') clearInterval(pulse); else sound('tim', { vol: .7 + thumps * .04 }); }, 1000);
            state = 'ready'; $('#hoi-say').textContent = D.pick(say.wait); refresh();
        }
        $('#hoi-roll').onclick = $('#hoi-plate').onclick = roll;
        $$('[data-face]').forEach(button => {
            button.onclick = () => {
                if (state !== 'bet' || !solo) return;
                if (store.seeds < chip) { $('#hoi-say').textContent = `Còn ${store.seeds} hạt thôi, hạ mức đặt xuống nào.`; return; }
                $$('.hit').forEach(b => b.classList.remove('hit'));
                if ($('#bc-nguoi li.trung, #bc-nguoi li.trat')) { moiVan(); veChieu(); }
                bets[button.dataset.face] = (bets[button.dataset.face] || 0) + chip;
                store.seeds -= chip; song('hoi', 1); const stack = Math.min(7, 1 + Math.round(chip / 8)); $('#hoi-seeds').chay = -1; refresh();
                sound('chia', { vol: .7 }); Vfx.fly($('.hoi-seed'), button.querySelector('b'), { n: stack, kind: 'hat', size: 20, time: .32, gap: .04, each: i => { sound('hat', { pitch: 1 + i * .07 }); if (!i) Vfx.pop(button.querySelector('b'), 1.35, 260); } });
            };
        });
        const refund = () => { store.seeds += total(); bets = {}; };
        $('#hoi-clear').onclick = () => { if (state === 'bet') { $('#hoi-seeds').chay = -1; refund(); refresh(); sound('chia'); } };
        $('#hoi-again').onclick = () => { if ($('#bc-nguoi li.trung, #bc-nguoi li.trat')) { moiVan(); veChieu(); } bets = { ...last }; store.seeds -= total(); $('#hoi-seeds').chay = -1; refresh(); sound('chia'); Object.keys(bets).forEach(f => Vfx.fly($('.hoi-seed'), $(`[data-face="${f}"]`), { n: 3, kind: 'hat', size: 20, time: .35, each: () => sound('hat') })); };
        onSegment('chip', value => { chip = Number(value); });
        onSegment('solo', value => {
            if (state === 'bet') refund();
            solo = value === '1';
            $('.hoi-betside').classList.toggle('watch', !solo);
            $('.bc-viec').hidden = !solo;
            $('#hoi-say').textContent = solo ? D.pick(say.start) : 'Đặt máy giữa chiếu, cả nhà tự đặt kẹo bên ngoài. Máy lo phần lắc.';
            refresh();
        });
        // Rời sạp giữa chừng thì trả lại phần đang đặt.
        cleanup.push(() => { refund(); save(); });
        drawDice(); veChieu(); veViec(); refresh();
    }

    // ---------- Lô tô ----------
    function vietVoice() { try { return speechSynthesis.getVoices().find(v => /^vi/i.test(v.lang)); } catch { return null; } }
    function loto() {
        const rivals = ['Bà Năm', 'Chú Tư', 'Bé Na'];
        let mode = 'play', grid, bots, bag, called, marked, live = false, timer, speed = 4200, winner = null, ruot = 0; // ruot: số ruột chọn trước khi rao
        const so = store.lt = { van: 0, thang: 0, chuoi: 0, nhanh: 0, ...store.lt };
        cleanup.push(() => { clearTimeout(timer); try { speechSynthesis.cancel(); } catch { /* Không có giọng đọc. */ } });
        stage.innerHTML = `<div class="hoi-table hoi-loto">
            <div class="khung hoi-caller">
                <div class="hoi-ball" id="hoi-ball" aria-live="polite"></div>
                <p class="hoi-mc" id="hoi-verse"></p>
                <p class="lt-cho" id="lt-cho" role="status"></p>
                <div class="hoi-recent" id="hoi-recent" role="group" aria-label="Các số vừa ra"></div>
                <div class="hoi-actions"><button class="btn btn-gold" id="hoi-start"></button><button class="btn" id="hoi-next" hidden>Số tiếp</button></div>
            </div>
            <div class="khung hoi-paper"><div id="hoi-sheet"></div><div id="hoi-sheet-tools"></div>
                ${segmented('mode', 'Cách chơi', [['play', 'Dò vé'], ['call', 'Rao cho cả nhà']], 'play')}
                <div class="hoi-options"><label class="hoi-check"><input type="checkbox" id="hoi-fast"> Rao nhanh</label><label class="hoi-check" id="hoi-voice-row"><input type="checkbox" id="hoi-voice" checked> Đọc thành tiếng</label></div></div></div>`;
        const voiceRow = () => { $('#hoi-voice-row').hidden = !vietVoice(); };
        voiceRow();
        try { speechSynthesis.addEventListener('voiceschanged', voiceRow); cleanup.push(() => speechSynthesis.removeEventListener('voiceschanged', voiceRow)); } catch { /* Không hỗ trợ. */ }
        function speak(text) {
            const voice = vietVoice();
            if (!voice || !$('#hoi-voice').checked) return;
            speechSynthesis.cancel(); Nhac.hush(.4, 3.5);
            const line = new SpeechSynthesisUtterance(text);
            line.voice = voice; line.lang = voice.lang; line.rate = speed < 3500 ? 1.15 : 1;
            speechSynthesis.speak(line);
        }
        function drawSheet() {
            $('.hoi-caller #hoi-kinh')?.remove();
            if (mode === 'call') {
                $('#lt-cho').textContent = '';
                $('#hoi-sheet').innerHTML = `<div class="hoi-ninety">${Array.from({ length: 90 }, (_, i) => `<span class="${called.has(i + 1) ? 'on' : ''}">${i + 1}</span>`).join('')}</div>`;
                $('#hoi-sheet-tools').innerHTML = '<p class="hoi-note">Dùng tờ lô tô giấy ở nhà, hoặc mỗi người mở trang này để lấy một tờ vé riêng. Ai đủ năm số một hàng thì hô “Kinh!”, rồi dò lại trên bảng.</p>';
                return;
            }
            $('#hoi-sheet').innerHTML = `<div class="hoi-ticket">${grid.map((row, r) => row.map((n, c) => n ? `<button data-cell="${r}-${c}" aria-pressed="${marked.has(n)}"${n === ruot ? ' class="ruot"' : ''}>${n}</button>` : '<i></i>').join('')).join('')}</div>`;
            $('#hoi-sheet-tools').innerHTML = `<div class="hoi-actions"><button class="btn btn-gold" id="hoi-kinh" ${called.size ? '' : 'disabled'}>${called.size ? 'Kinh!' : 'Chờ số'}</button><button class="btn" id="hoi-swap" ${called.size && !winner ? 'disabled' : ''}>Đổi vé khác</button></div>
                <ul class="hoi-rivals">${rivals.map((name, i) => `<li><b>${name}</b> <span data-bot="${i}"></span></li>`).join('')}</ul><p class="lt-so" id="lt-so"></p>`;
            $('.hoi-caller .hoi-actions').append($('#hoi-kinh'));
            $$('[data-cell]').forEach(button => {
                const r = Number(button.dataset.cell[0]);
                button.onclick = () => {
                    const n = Number(button.textContent);
                    if (!called.size) { // chưa rao: chạm để chọn số ruột
                        ruot = ruot === n ? 0 : n; $$('.hoi-ticket .ruot').forEach(x => x.classList.remove('ruot')); if (ruot) { button.classList.add('ruot'); Vfx.pop(button, 1.25); } sound('hat', { pitch: 1.3 });
                        $('#hoi-verse').textContent = ruot ? `Số ruột của bạn là ${n}. Ra số đó có lộc 10 hạt dưa.` : 'Bỏ số ruột rồi. Chạm số khác cũng được.';
                        return;
                    }
                    if (!live && !called.has(n)) return;
                    if (!called.has(n)) { $('#hoi-verse').textContent = `Số ${n} chưa ra mà. Dò kỹ lại nào, đừng nôn.`; return; }
                    if (marked.has(n)) marked.delete(n); else marked.add(n);
                    const on = marked.has(n); button.setAttribute('aria-pressed', String(on));
                    if (!on) { sound('lat', { vol: .6 }); veCho(); return; }
                    // Hàng càng gần đủ thì nốt đàn càng cao; đủ năm số thì nút Kinh nhảy lên gọi
                    const near = grid[r].filter(x => x && marked.has(x)).length; veCho();
                    button.classList.add('dau'); sound('dap', { vol: .5, pitch: 1.7 }); note(3 + near * 2, { vol: .8 }); Vfx.burst(button, 'nhu', { n: 6, power: 200 }); Vfx.ring(button, { size: 70, life: .32, colour: '#ff9a7a' });
                    if (near === 4) { Nhac.level(2); sound('tim', { delay: .2 }); }
                    if (near === 5) { $('#hoi-kinh').classList.add('goi'); Vfx.burst($('#hoi-kinh'), 'sao', { n: 10 }); sound('dung', { delay: .15 }); }
                };
            });
            $('#hoi-swap').onclick = () => { reset(); };
            $('#hoi-kinh').onclick = () => {
                if (!live) return;
                const row = D.fullRow(grid, n => called.has(n) && marked.has(n));
                if (row >= 0) return finish('Bạn', row);
                $('#hoi-verse').textContent = 'Kinh hụt! Cả hội cười nghiêng ngả. Phải đủ năm số đã ra trên cùng một hàng.'; sound('error'); Vfx.shake($('.hoi-ticket'), 8); $('#hoi-kinh').classList.remove('goi');
            };
            drawRivals(); veCho(); veSo();
        }
        function drawRivals() {
            if (mode === 'call') return;
            bots.forEach((sheet, i) => {
                const best = Math.max(...sheet.map(row => row.filter(n => n && called.has(n)).length)), cho = D.dangCho(sheet, n => called.has(n));
                $(`[data-bot="${i}"]`).textContent = best >= 5 ? 'Kinh rồi!' : cho.length ? `đang chờ số ${cho.slice(0, 3).join(', ')}` : `trúng nhiều nhất ${best} số một hàng`;
                $(`[data-bot="${i}"]`).classList.toggle('gay', cho.length > 0);
            });
        }
        // Đủ bốn số đã đánh trên một hàng thì hiện số đang chờ, ô đó nhấp nháy.
        function veCho() {
            const cho = mode === 'play' && !winner ? D.dangCho(grid, n => called.has(n) && marked.has(n)) : [];
            $('#lt-cho').textContent = cho.length ? `Bạn đang chờ số ${cho.join(', ')}!` : '';
            $$('[data-cell]').forEach(b => b.classList.toggle('cho', cho.includes(Number(b.textContent))));
        }
        function veSo() {
            const o = $('#lt-so'); if (!o) return;
            o.innerHTML = so.van ? `<b>${D.ltDanh(so.thang)}</b> · thắng ${so.thang}/${so.van} ván${so.chuoi > 1 ? ` · đang thắng liền ${so.chuoi}` : ''}${so.nhanh ? ` · nhanh nhất ${so.nhanh} số` : ''}` : 'Chưa rao thì chạm một số trên vé để làm số ruột.';
        }
        function reset() {
            clearTimeout(timer); live = false; winner = null; ruot = 0;
            grid = D.ticket(); bots = rivals.map(() => D.ticket()); marked = new Set(); called = new Set();
            bag = D.shuffle(Array.from({ length: 90 }, (_, i) => i + 1));
            $('#hoi-ball').textContent = '?'; $('#hoi-ball').classList.remove('da-kinh'); $('#hoi-recent').innerHTML = '';
            $('#hoi-verse').textContent = mode === 'call' ? 'Máy làm người rao. Cả nhà cầm vé sẵn chưa?' : 'Chạm số trùng khi nghe rao. Đủ năm số một hàng thì Kinh trước ba đối thủ.';
            $('#hoi-start').textContent = 'Bắt đầu rao'; $('#hoi-start').hidden = false; $('#hoi-next').hidden = true;
            drawSheet();
        }
        function schedule(ms = speed) { clearTimeout(timer); if (live) timer = setTimeout(draw, ms); }
        function draw() {
            if (!live) return;
            if (!bag.length) { live = false; $('#hoi-verse').textContent = 'Hết 90 số rồi. Nghỉ tay ăn miếng mứt đã.'; $('#hoi-start').textContent = 'Ván mới'; $('#hoi-next').hidden = true; return; }
            const n = bag.pop(), verse = D.rao(n);
            called.add(n);
            { const kinh = $('#hoi-kinh'); if (kinh?.disabled) { kinh.disabled = false; kinh.textContent = 'Kinh!'; } }
            $('#hoi-ball').textContent = n; $('#hoi-ball').classList.remove('pop'); void $('#hoi-ball').offsetWidth; $('#hoi-ball').classList.add('pop'); Vfx.ring($('#hoi-ball'), { size: 230, life: .5, mo: .6, wait: .2 }); Vfx.burst($('#hoi-ball'), 'nhu', { n: 8, power: 260 });
            $('#hoi-verse').innerHTML = `<span class="ve-rao">${verse[0]}<br>${verse[1]}<br></span><b>Số ${D.spell(n)}!</b>`;
            $('#hoi-recent').innerHTML = [...called].slice(-7, -1).reverse().map(x => `<span>${x}</span>`).join('');
            sound('xucxac', { vol: .7 }); sound('bop', { delay: .2, pitch: 1.1 }); note(3 + n % 6, { delay: .22, vol: .8 }); speak((speed < 3500 ? '' : verse.join(' ') + ' ') + 'Số ' + D.spell(n));
            if (mode === 'call') { const spot = $$('.hoi-ninety span')[n - 1]; spot.classList.add('on'); Vfx.pop(spot, 1.5); }
            else {
                if (n === ruot) {
                    store.seeds += 10; save();
                    $('#hoi-verse').insertAdjacentHTML('beforeend', '<br><b class="lt-ruot">Số ruột của bạn đó! +10 hạt dưa.</b>');
                    later(() => { Vfx.burst($(`.hoi-ticket .ruot`), 'xu', { n: 12 }); sound('chuong', { note: 12 }); }, beat(250));
                }
                drawRivals(); veCho(); $('#hoi-swap').disabled = true;
                const done = bots.findIndex(sheet => D.fullRow(sheet, x => called.has(x)) >= 0);
                // Đối thủ hô sau một nhịp, để người chơi kịp giành phần thắng.
                if (done >= 0) { clearTimeout(timer); timer = setTimeout(() => { if (live) finish(rivals[done]); }, speed * 0.85); return; }
            }
            schedule();
        }
        function finish(name, row) {
            live = false; clearTimeout(timer); winner = name; seal('loto');
            let thuong = 0;
            so.van++;
            if (name === 'Bạn') { so.thang++; so.chuoi++; so.nhanh = so.nhanh ? Math.min(so.nhanh, called.size) : called.size; thuong = 15 + 5 * Math.min(4, so.chuoi); store.seeds += thuong; } else so.chuoi = 0;
            save(); veCho(); veSo();
            $('#hoi-ball').textContent = 'Kinh!'; $('#hoi-ball').classList.add('da-kinh');
            $('#hoi-start').textContent = 'Ván mới'; $('#hoi-start').hidden = false; $('#hoi-next').hidden = true; $('#hoi-swap').disabled = false;
            const to = name === 'Bạn' ? grid : bots[rivals.indexOf(name)], trung = to[name === 'Bạn' ? row : D.fullRow(to, x => called.has(x))].filter(Boolean), cuoi = [...called].at(-1);
            const hangTrung = `<span class="hang-trung">Hàng trúng: ${trung.map(x => x === cuoi ? `<b>${x}</b>` : x).join(' · ')}</span>`;
            if (name === 'Bạn') {
                $('#hoi-kinh').classList.remove('goi'); $$(`[data-cell^="${row}-"]`).forEach((b, i) => later(() => { b.classList.add('win'); Vfx.pop(b, 1.3); note(4 + i * 2); Vfx.burst(b, 'sao', { n: 7 }); }, beat(i * 110))); later(() => Vfx.celebrate(3, $('.hoi-ticket')), beat(620));
                $('#hoi-verse').innerHTML = `<b>Kinh! Bạn thắng sau ${called.size} số, lộc ${thuong} hạt dưa.</b>${hangTrung}`; speak('Kinh! Có người kinh rồi bà con ơi!');
            } else {
                $('#hoi-verse').innerHTML = `<b>${name} hô Kinh mất rồi!</b>${hangTrung}${D.pick(['Chậm một nhịp thôi. Ván sau gỡ.', 'Nghi có buff nhưng không có bằng chứng.', 'Ngồi cạnh người may, hy vọng lây chút vía.'])}`; sound('thua');
            }
        }
        $('#hoi-start').onclick = () => {
            if (live) { live = false; clearTimeout(timer); $('#hoi-start').textContent = 'Rao tiếp'; return; }
            if (winner || !bag.length) reset();
            live = true; song('hoi', 0); $('#hoi-start').textContent = 'Tạm dừng'; $('#hoi-next').hidden = mode !== 'call';
            const vanMoi = !called.size;
            draw();
            // Cuộn sau khi câu rao đã vẽ xong, không thì đang cuộn lại bị khựng nửa chừng.
            if (vanMoi && !document.body.classList.contains('dang-to')) later(() => $('.hoi-loto').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }), 120);
        };
        $('#hoi-next').onclick = () => { if (live) draw(); };
        $('#hoi-fast').onchange = event => { speed = event.target.checked ? 2400 : 4200; };
        // Điện thoại thấp: mở ra là đưa bàn lên đầu, thấy đủ tờ vé trước khi bấm rao. Nút lùi của máy vẫn về sạp.
        if (innerWidth <= 560 && innerHeight <= 700) later(() => $('.hoi-loto')?.scrollIntoView({ block: 'start' }), 150);
        onSegment('mode', value => { mode = value; reset(); });
        reset();
    }

    // ---------- Ô ăn quan ----------
    // net: bàn chung hai máy (chung.js): { ghe: 0 đi trước, 1, -1 là người coi; ten: [hai tên]; di(nước, thế cờ); het() }
    function oanquan(box = stage, net = null) {
        let cho = null;
        let board = D.newBoard(), rival = net ? 'x' : '2', chosen = null, busy = false, speed = 190, luot = 0; // luot: số nước đã đi
        const taunt = { gain: ['Ăn đậm! Đối thủ ngồi thẳng lưng lên rồi.', 'Quơ một mẻ, tay nhanh hơn mắt.', 'Nước này bà ngoại cũng phải gật gù.'] };
        // Ba người nhà ngồi đối diện, mỗi người một sức cờ. ten, thưởng lần đầu hạ được, câu khi ăn được, câu khi bị ăn.
        const MAY = {
            0: ['Bé Na', 30, ['Hí hí, Na ăn được rồi nè!', 'Na đi đại mà trúng.', 'Mẹ ơi coi con ăn nè!'], ['Ơ, mấy viên đó của Na mà!', 'Ăn gian, Na chưa kịp nhìn.', 'Thôi nhường đó.']],
            2: ['Chú Tư', 60, ['Chú ăn nhẹ thôi, chưa làm gì đâu.', 'Thấy chưa, phải tính trước một bước.', 'Lộc đầu năm, chú xin.'], ['Được đó, nước này chú không ngờ.', 'Khá! Ai chỉ con vậy?', 'Chú mải uống trà thôi nha.']],
            5: ['Bà Năm', 120, ['Bà chơi cái này từ hồi bờ tre còn xanh.', 'Từ từ con, còn dài.', 'Bà lấy về nấu chè.'], ['Giỏi, bà khen thiệt lòng.', 'Con ăn khéo quá ta.', 'Ừ, để bà coi lại.']]
        };
        store.quan = { thang: {}, me: 0, ...store.quan };
        const so = store.quan;
        let de = null, mach = 0; // de: thế cờ hôm nay đang giải; mach: số lần đã xin mách trong ván
        const spots = Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, r = 5 + 6.1 * Math.sqrt(i); return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; });
        box.innerHTML = `<div class="khung hoi-quan">
            <p class="hoi-mc" id="hoi-say" role="status"></p>
            <div class="hoi-score"><div data-score="1"><span></span><b></b></div><p class="vong hoi-luot" id="hoi-luot"><i class="vong-muiten" aria-hidden="true" hidden></i><span></span></p><div data-score="0"><span></span><b></b></div></div>
            <svg class="hoi-soi" aria-hidden="true"><defs><radialGradient id="hoi-soi" cx=".34" cy=".3" r=".8"><stop stop-color="#fffdf4"/><stop offset=".5" stop-color="#f6e2b8"/><stop offset="1" stop-color="#b07a36"/></radialGradient><radialGradient id="hoi-soi-to" cx=".36" cy=".28" r=".85"><stop stop-color="#ff8a70"/><stop offset=".45" stop-color="#d3121b"/><stop offset="1" stop-color="#5e040a"/></radialGradient></defs></svg><div class="hoi-board" id="hoi-board">${Array.from({ length: 12 }, (_, i) => `<button class="${D.quanCell(i) ? 'quan' : 'dan'}" data-cell="${i}" style="grid-area:c${i}"></button>`).join('')}<span class="hoi-tay" id="hoi-tay" hidden aria-hidden="true"></span></div>
            <div class="hoi-way" id="hoi-way" hidden><button class="btn" data-way="-1">← Sang trái</button><button class="btn" data-way="1">Sang phải →</button></div>
            <div class="quan-kq" id="quan-kq" role="status" hidden></div>
            <div class="hoi-quan-tools">${segmented('rival', 'Đối thủ', [['0', 'Bé Na<small>dễ</small>'], ['2', 'Chú Tư<small>vừa</small>'], ['5', 'Bà Năm<small>khó</small>'], ['x', 'Hai người<small>một máy</small>']], rival)}
                <div class="quan-nut"><button type="button" class="btn btn-sm" id="quan-mach">Mách nước</button><button type="button" class="btn btn-sm" id="quan-de">Thế cờ hôm nay</button><button type="button" class="btn btn-sm" id="hoi-new">Ván mới</button></div>
                <p class="quan-so" id="quan-so" hidden></p></div></div>`;
        const people = () => net ? net.ten : de ? ['Bạn', 'Đậm nhất'] : (rival === 'x' ? ['Người dưới', 'Người trên'] : ['Bạn', MAY[rival][0]]);
        const canPlay = i => !busy && !board.over && !de?.xong && !D.quanCell(i) && (i < 6 ? 0 : 1) === board.turn && board.dan[i] > 0 && (net ? board.turn === net.ghe : rival === 'x' || board.turn === 0);
        function paintCell(i, dan, quan, extra = '') {
            const cell = $(`[data-cell="${i}"]`), count = dan[i], big = D.quanCell(i) && quan[i / 6], k = count < 8 ? 1.55 : count < 15 ? 1.2 : 1;
            cell.innerHTML = `<svg viewBox="0 0 100 ${D.quanCell(i) ? 170 : 100}" aria-hidden="true"><g transform="translate(0 ${D.quanCell(i) ? 35 : 0})">${big ? '<ellipse cx="50" cy="50" rx="33" ry="44" class="big"/>' : ''}${spots.slice(0, Math.min(24, count)).map(([x, y]) => `<circle cx="${(50 + (x - 50) * k).toFixed(1)}" cy="${(50 + (y - 50) * k).toFixed(1)}" r="${7.5 * k}"/>`).join('')}</g></svg><b>${count + (big ? 10 : 0) || ''}</b>`;
            cell.className = (D.quanCell(i) ? 'quan' : 'dan') + (extra ? ' ' + extra : '') + (canPlay(i) ? ' can' : '') + (chosen === i ? ' chosen' : '');
            cell.disabled = !canPlay(i);
            cell.setAttribute('aria-label', (D.quanCell(i) ? 'Ô quan' : `Ô dân hàng ${i < 6 ? 'dưới' : 'trên'}, cột ${i < 6 ? i : 12 - i}`) + ', ' + (count + (big ? 10 : 0)) + ' điểm');
        }
        // Đang rải thì mũi tên chỉ chiều quân đi (sang phải ở hàng dưới là ngược kim đồng hồ), rải xong chỉ còn số lượt.
        function dauLuot(dir = 0) {
            const mui = $('#hoi-luot i'); mui.hidden = !dir; mui.classList.toggle('nguoc', dir > 0);
            $('#hoi-luot span').textContent = de ? 'Một nước' : board.over ? `${luot} lượt` : `Lượt ${dir ? luot : luot + 1}`;
            $('#hoi-luot').setAttribute('aria-label', $('#hoi-luot span').textContent + (dir ? `, đang rải ${dir > 0 ? 'ngược' : 'theo'} chiều kim đồng hồ` : ''));
        }
        function paint() {
            for (let i = 0; i < 12; i++) paintCell(i, board.dan, board.quan);
            people().forEach((name, p) => {
                const box = $(`[data-score="${p}"]`);
                box.querySelector('span').textContent = name; box.querySelector('b').textContent = board.score[p] < 0 ? 'nợ ' + -board.score[p] : board.score[p];
                box.classList.toggle('turn', !board.over && board.turn === p);
            });
            if (de) { $('[data-score="1"] b').textContent = de.xong ? de.best : '?'; $('[data-score="1"]').classList.remove('turn'); }
            dauLuot();
            $('#hoi-way').hidden = chosen === null;
            // Đấu Bé Na là ván tập: nút chiều nói luôn đi hướng đó ăn được mấy điểm.
            if (chosen !== null) $$('[data-way]').forEach(b => {
                const way = Number(b.dataset.way), chu = way < 0 ? '← Sang trái' : 'Sang phải →';
                if (!net && !de && rival === '0') { const an = D.nuocAn(board, chosen, chosen > 6 ? -way : way); b.innerHTML = `${chu}<small>${an ? `ăn ${an}` : 'chưa ăn'}</small>`; } else b.textContent = chu;
                b.classList.remove('goi');
            });
            if (!net) nutPhu();
            // Bên trên ngồi đối diện nên trái phải trên màn hình bị đảo so với chiều đi.
            $('#hoi-way').classList.toggle('top', chosen !== null && (net?.ghe === 1 ? chosen < 6 : chosen > 6));
        }
        const luotMach = () => (rival === '0' ? Infinity : 3 - mach);
        function nutPhu() {
            const m = $('#quan-mach'), nay = so.ngay?.k === today() ? so.ngay : null;
            m.hidden = rival === 'x' || !!de;
            m.textContent = rival === '0' ? 'Mách nước' : `Mách nước (${Math.max(0, 3 - mach)})`;
            m.disabled = busy || board.over || board.turn !== 0 || luotMach() <= 0;
            $('#quan-de').textContent = nay ? `Thế cờ hôm nay ${'★'.repeat(nay.sao)}${'☆'.repeat(3 - nay.sao)}` : 'Thế cờ hôm nay';
            const t = so.thang, dong = $('#quan-so');
            dong.hidden = !so.me && !Object.keys(t).length;
            dong.textContent = `Sổ cờ: thắng ${Object.entries(MAY).map(([k, v]) => `${v[0]} ${t[k] || 0}`).join(' · ')} ván.${so.me ? ` Mẻ đậm nhất ${so.me} điểm.` : ''}`;
        }
        // Viền ô nên bốc và nút chiều nên bấm; người chơi vẫn tự đi.
        function chiNuoc([o, dir]) {
            chosen = o; paint();
            const nut = $(`[data-way="${o > 6 ? -dir : dir}"]`); nut.classList.add('goi');
            const an = D.nuocAn(board, o, dir);
            $('#hoi-say').textContent = `Thử ô đang viền, rải ${nut.dataset.way < 0 ? 'sang trái' : 'sang phải'}: ${an ? `ăn ngay ${an} điểm.` : 'chưa ăn gì nhưng giữ được thế.'}`;
            nut.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); sound('nac');
        }
        const ngayDe = k => `${Number(k.slice(8))}/${Number(k.slice(5, 7))}`;
        function giaiDe() {
            restart();
            const k = today(); de = { ...D.quanDe(k), k };
            board = { ...de.board, dan: [...de.board.dan], quan: [...de.board.quan], score: [0, 0] };
            $$('[data-rival]').forEach(b => b.setAttribute('aria-pressed', 'false'));
            $('#hoi-say').textContent = `Thế cờ ngày ${ngayDe(k)}: chỉ một nước thôi. Tìm nước ăn được nhiều điểm nhất.`;
            paint(); $('#hoi-board').scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
        }
        function deXong(an) {
            const sao = an >= de.best ? 3 : an >= de.best * .6 ? 2 : an > 0 ? 1 : 0, cu = so.ngay?.k === de.k ? so.ngay : null;
            let thuong = 0;
            if (!cu) { thuong = sao * 10; kit.earn(thuong); }
            so.ngay = { k: de.k, sao: Math.max(sao, cu?.sao || 0) }; save(); seal('oanquan');
            const chuoiSao = '★'.repeat(sao) + '☆'.repeat(3 - sao), k = de.k;
            $('#hoi-say').textContent = sao === 3 ? 'Đúng nước đậm nhất! Bà Năm gật đầu.' : an ? 'Có ăn, nhưng còn nước đậm hơn.' : 'Nước này chưa ăn được gì. Thử lại coi.';
            const kq = $('#quan-kq'); kq.hidden = false;
            kq.innerHTML = `<b class="quan-sao" aria-label="${sao} trên 3 sao">${chuoiSao}</b><p>Bạn ăn ${an} điểm, nước đậm nhất ăn ${de.best}.${thuong ? ` Thưởng ${thuong} hạt dưa.` : ''}</p>
                <div class="quan-nut"><button type="button" class="btn" data-de="lai">Thử lại</button>${sao === 3 ? '<button type="button" class="btn btn-gold" data-de="khoe">Khoe với cả nhà</button>' : '<button type="button" class="btn btn-gold" data-de="chi">Xem nước đậm nhất</button>'}</div>`;
            kq.querySelector('[data-de=lai]').onclick = giaiDe;
            const khoe = kq.querySelector('[data-de=khoe]'), chi = kq.querySelector('[data-de=chi]');
            if (khoe) khoe.onclick = () => share(`Thế cờ ô ăn quan ngày ${ngayDe(k)}: mình ăn được ${an} điểm, ${chuoiSao}. Cả nhà thử coi.`, khoe);
            if (chi) chi.onclick = () => { const nuoc = de.nuoc; giaiDe(); chiNuoc(nuoc); };
            if (sao === 3) Vfx.celebrate(3, $('#hoi-board')); else if (!an) sound('thua');
            nutPhu();
            kq.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
        }
        function ended() {
            const [a, b] = board.score, names = people(); seal('oanquan');
            let thuong = 0;
            if (!net && rival !== 'x' && a > b) { thuong = so.thang[rival] ? 0 : MAY[rival][1]; if (thuong) kit.earn(thuong); so.thang[rival] = (so.thang[rival] || 0) + 1; save(); }
            if (!net) nutPhu();
            const diem = n => (n < 0 ? `nợ ${-n}` : n);
            $('#hoi-say').textContent = a === b ? `Hòa ${diem(a)} đều. Dắt nhau đi ăn chè cho công bằng.` : a > b
                ? (rival === 'x' ? `${names[0]} thắng ${diem(a)}–${diem(b)}. Người thua rót trà.` : `Bạn thắng ${diem(a)}–${diem(b)}! ${rival === '5' ? 'Hạ được Bà Năm, về khoe cả họ được rồi.' : 'Quan về tay, dân cũng về theo.'}${thuong ? ` Lần đầu hạ ${names[1]}, thưởng ${thuong} hạt dưa.` : ''}`)
                : (rival === 'x' || net ? `${names[1]} thắng ${diem(b)}–${diem(a)}. Người thua rót trà.` : `${names[1]} thắng ${diem(b)}–${diem(a)}. Bảo là nhường cũng được, không ai kiểm tra đâu.`);
            if (a === b) sound('ankhach'); else if (a > b || rival === 'x') Vfx.celebrate(rival === '5' ? 4 : 3, $('#hoi-board')); else sound('thua');
        }
        let game = 0;
        async function go(cell, dir, tuXa) {
            const mine = game, mover = board.turn, result = D.play(board, cell, dir);
            if (!result) return;
            if (net && !tuXa) net.di(`${cell.toString(36)}${dir > 0 ? 'p' : 't'}`, result.board);
            busy = true; chosen = null; $('#hoi-way').hidden = true; luot++; dauLuot(dir);
            const dan = [...board.dan], quan = [...board.quan], score = [...board.score];
            let gained = 0, before = -1, held = 0, count = 0, meals = 0;
            // Chỉ vẽ lại ô vừa đổi. Tay bốc quân đi trước, tới ô nào thả xuống ô đó.
            const mark = (i, look) => { if (before >= 0 && before !== i) paintCell(before, dan, quan); paintCell(i, dan, quan, look); before = i; };
            const hand = $('#hoi-tay');
            const reach = (i, ms) => { const cell = $(`[data-cell="${i}"]`); hand.style.transitionDuration = ms + 'ms'; hand.style.translate = `${cell.offsetLeft + cell.offsetWidth / 2}px ${cell.offsetTop + cell.offsetHeight / 2}px`; };
            const hold = n => { held = n; hand.hidden = !n || calm(); hand.innerHTML = Array.from({ length: Math.min(7, n) }, (_, i) => `<i style="--a:${i}"></i>`).join('') + `<b>${n}</b>`; };
            for (let i = 0; i < 12; i++) paintCell(i, dan, quan);
            for (const step of result.steps) {
                let pause = calm() ? 60 : speed;
                if (step.type === 'lift') { reach(step.at, 0); hold(dan[step.at]); dan[step.at] = 0; mark(step.at, 'lift'); sound('chia'); sound('hat', { pitch: .8 }); pause *= 1.5; }
                if (step.type === 'drop') {
                    reach(step.at, pause * .7); await wait(pause * .62); if (mine !== game) return;
                    hold(held - 1); dan[step.at]++; mark(step.at, 'drop'); sound('hat', { pitch: 1 + Math.min(12, count) * .035, pan: (step.at % 6) / 6 - .5 }); note(2 + count++ % 10, { vol: .32 }); pause *= .38;
                }
                if (step.type === 'eat') {
                    const big = D.quanCell(step.at) && quan[step.at / 6], cell = $(`[data-cell="${step.at}"]`), box = $(`[data-score="${mover}"] b`), old = score[mover];
                    dan[step.at] = 0; if (D.quanCell(step.at)) quan[step.at / 6] = 0; score[mover] += step.gain; gained += step.gain; mark(step.at, 'eat'); hold(0);
                    note(5 + meals * 2); sound('bop', { pitch: 1 + meals * .1 }); meals++; Vfx.ring(cell, { size: big ? 260 : 150, life: .45 }); Vfx.burst(cell, 'sao', { n: big ? 24 : 9 });
                    if (big) { sound('chop'); Vfx.shake($('#hoi-board'), 9); Vfx.rays(cell, { size: 420, life: 1.2, mo: .4 }); Vfx.burst(cell, 'xu', { n: 22 }); }
                    Vfx.fly(cell, box, { n: Math.min(9, step.gain), kind: 'soi', size: 20, time: .5, gap: .04, each: i => sound('hat', { pitch: 1.2 + i * .06, vol: .7 }) }).then(() => { if (mine === game) { Vfx.count(box, old, score[mover], { ms: 260 }); Vfx.pop(box, 1.35); } }); pause = big ? 1100 : 660;
                }
                if (step.type === 'refill') { $('#hoi-say').textContent = people()[step.player] + ' hết dân, lấy 5 quân rải lại.'; sound('chia'); pause = 900; }
                await wait(pause);
                if (mine !== game) return;
            }
            hold(0);
            board = result.board; busy = false; if (de) de.xong = true;
            if (!net && !de && rival !== 'x' && mover === 0 && gained > so.me) { so.me = gained; save(); }
            paint();
            const cuoi = [...result.steps].reverse().find(s => s.type === 'drop'); // ô vừa rải tới, để người kia nhìn ra nước đi
            if (cuoi && !board.over) $(`[data-cell="${cuoi.at}"]`).classList.add('cuoi');
            if (cho) { const [n, c, k] = cho; cho = null; return nhan(n, c, k); }
            if (de) return deXong(gained);
            if (board.over) { ended(); return net?.het(board.score); }
            const who = people()[mover];
            // Việc quan trọng đứng trước: tới lượt ai, rồi mới tới chuyện vừa ăn được gì.
            const luotAi = (net ? board.turn === net.ghe : rival !== 'x' && board.turn === 0) ? 'Tới lượt bạn.' : `Lượt ${people()[board.turn]}.`;
            $('#hoi-say').textContent = `${luotAi} ` + (gained ? `${who} vừa ăn ${gained} điểm. ${net || rival === 'x' ? D.pick(taunt.gain) : `${MAY[rival][0]}: “${D.pick(MAY[rival][mover === 1 ? 2 : 3])}”`}` : `${who} vừa rải, không ăn được gì.`);
            if (rival !== 'x' && board.turn === 1) {
                busy = true; paint(); await wait(750); if (mine !== game) return;
                const move = D.think(board, Number(rival)); busy = false; go(...move);
            }
        }
        function restart() { game++; luot = 0; busy = false; de = null; mach = 0; $('#quan-kq').hidden = true; $('#hoi-tay').hidden = true; chosen = null; board = D.newBoard(); $('#hoi-say').textContent = rival === 'x' ? 'Oẳn tù tì chọn người đi trước, người đó ngồi phía dưới.' : rival === '0' ? 'Bạn đi trước. Chọn một ô ở hàng dưới, nút chiều sẽ mách ăn được mấy.' : 'Bạn đi trước. Chọn một ô ở hàng dưới.'; paint(); }
        $$('[data-cell]').forEach(button => { button.onclick = () => { const i = Number(button.dataset.cell); if (!canPlay(i)) return; chosen = chosen === i ? null : i; if (chosen !== null) requestAnimationFrame(() => $('#hoi-way button')?.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' })); song('hoi', 0); sound('hat', { pitch: chosen === null ? .8 : 1.1 }); note(5, { vol: .5 }); paint(); }; });
        $$('[data-way]').forEach(button => { button.onclick = () => { if (chosen === null) return; const way = Number(button.dataset.way); go(chosen, chosen > 6 ? -way : way); }; });
        cleanup.push(() => { game++; });
        $('#hoi-new').onclick = () => { $$('[data-rival]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.rival === rival))); restart(); };
        $('#quan-de').onclick = giaiDe;
        $('#quan-mach').onclick = () => { if ($('#quan-mach').disabled) return; const nuoc = D.think(board, 4); if (rival !== '0') mach++; chiNuoc(nuoc); };
        onSegment('rival', value => { rival = value; restart(); });
        restart();
        if (!net) return;
        $('.hoi-quan-tools').hidden = true;
        $('#hoi-board').classList.toggle('lat', net.ghe === 1); // người ngồi ghế hai thấy hàng của mình ở dưới
        $('#hoi-say').textContent = net.ghe < 0 ? `Đang xem (hai ghế đã có người): ${net.ten[0]} đấu với ${net.ten[1]}.` : net.ghe === 0 ? 'Bạn đi trước. Chọn một ô ở hàng dưới.' : `${net.ten[0]} đi trước. Hàng dưới là của bạn.`;
        // Nước của máy kia: đi lại được từ thế cờ đang thấy thì diễn, không thì đặt thẳng thế cờ mới.
        function nhan(nuoc, moi, so) {
            if (busy) { cho = [nuoc, moi, so]; return; }
            const cell = parseInt(nuoc[0], 36), dir = nuoc[1] === 'p' ? 1 : -1, thu = D.play(board, cell, dir);
            if (thu && JSON.stringify(thu.board) === JSON.stringify(moi)) { luot = so - 1; return go(cell, dir, true); }
            game++; luot = so; busy = false; chosen = null; $('#hoi-tay').hidden = true; board = moi; paint();
            if (board.over) { ended(); net.het(board.score); }
        }
        return { nhan, dong() { game++; } };
    }

    // ---------- Đố vui ----------
    function dovui() {
        store.quiz = { sao: [], biet: [], ...store.quiz };
        const so = store.quiz, good = ['Chuẩn không cần chỉnh.', 'Ông bà gật đầu.', 'Đúng rồi, thưởng miếng mứt.', 'Kiến thức này ngồi mâm trên được.'], bad = ['Chưa đúng, nhưng tự tin là tốt.', 'Bác cả vừa ho nhẹ một tiếng.', 'Giả vờ bấm nhầm đi.', 'Trượt, mà trượt rất nghệ.'];
        const nhaBan = [['ba', 'Bà Nội'], ['chu', 'Chú Năm'], ['co', 'Cô Út']];
        let tang = -1, ds, index, right, run, dung, giup, loc, khoa = null; // tang: -1 là đề hôm nay; loc: câu nào có phong bao
        // Vẽ trong một khung riêng để nút và thẻ "Chơi chung" (chung.js thêm vào sạp) không bị xóa mỗi lần sang câu
        stage.innerHTML = '<div id="do-than"></div>';
        const than = $('#do-than'), chon = [];
        const moTang = i => !i || (so.sao[i - 1] || 0) > 0;
        const tiepTheo = () => { const i = D.tang.findIndex((t, k) => !so.sao[k]); return i < 0 ? D.tang.findIndex((t, k) => so.sao[k] < 3) : i; };
        const sao = n => '★'.repeat(n) + '☆'.repeat(3 - n);
        const ngayGon = k => k.slice(8, 10).replace(/^0/, '') + '/' + k.slice(5, 7).replace(/^0/, '');
        const veDinh = () => $('.hoi-quiz').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });

        function banDo() {
            const nay = so.ngay?.k === today() ? so.ngay : null, goi = tiepTheo();
            than.innerHTML = `<div class="khung hoi-quiz do-ban"><h2>Đường lên mâm trên</h2><p>Mỗi tầng năm câu, đúng ba câu là được lên. Đúng cả năm được ba sao.</p>
                <ol class="do-thang">${D.tang.map((t, i) => `<li><button type="button" data-tang="${i}" class="${i === goi ? 'toi' : ''}" ${moTang(i) ? '' : 'disabled'}><b>${i + 1}</b><span>${t.ten}</span><i>${moTang(i) ? sao(so.sao[i] || 0) : 'chưa mở'}</i></button></li>`).reverse().join('')}</ol>
                <button class="btn btn-gold btn-lg btn-block" id="do-leo">${goi < 0 ? 'Leo lại từ tầng 1' : `Leo tầng ${goi + 1}: ${D.tang[goi].ten}`}</button>
                <button class="btn btn-block" id="do-ngay">${nay ? `Đề ngày ${ngayGon(nay.k)}: đúng ${nay.d}/5, làm lại` : `Đề hôm nay ${ngayGon(today())}`}</button>
                <p class="hoi-note">Sổ hiểu biết Tết: đã trả lời đúng <b>${so.biet.length}/${D.quiz.length}</b> câu.</p></div>`;
            $$('[data-tang]').forEach(b => { b.onclick = () => choi(Number(b.dataset.tang)); });
            $('#do-leo').onclick = () => choi(Math.max(0, goi));
            $('#do-ngay').onclick = () => choi(-1);
        }
        function choi(i) {
            clearTimeout(khoa); tang = i; index = right = run = 0; dung = [];
            ds = i < 0 ? D.deNgay(today()) : D.raDe(D.tang[i].muc, so.biet);
            giup = { bo: true, nha: true, doi: true };
            loc = D.random(ds.length);
            song('hoi', 1); ask(); veDinh();
        }
        function ask() {
            const id = ds[index], [question, answers] = D.quiz[id], order = D.shuffle(answers);
            than.innerHTML = `<div class="khung hoi-quiz"><div class="do-dau"><button type="button" class="text-button" id="do-ra">‹ Bản đồ</button><span>${tang < 0 ? `Đề ngày ${ngayGon(today())}` : `Tầng ${tang + 1} · ${D.tang[tang].ten}`}</span></div>
                <div class="hoi-dots" role="img" aria-label="Câu ${index + 1} trên ${ds.length}">${ds.map((q, i) => `<i class="${i < index ? (dung[i] ? 'ok' : 'no') : i === index ? 'now' : ''}"></i>`).join('')}</div>
                <p class="hoi-caumay">Câu ${index + 1}/${ds.length}${index === loc ? ' <b class="do-loc">Câu có lộc: đúng được 20 hạt dưa</b>' : ''}</p><h2>${question}</h2><div class="hoi-answers">${order.map(a => `<button class="btn">${a}</button>`).join('')}</div>
                <div class="do-giup" role="group" aria-label="Trợ giúp, mỗi thứ một lần một lượt">${[['bo', 'Bỏ hai'], ['nha', 'Hỏi cả nhà'], ['doi', 'Đổi câu']].map(([k, ten]) => `<button type="button" class="btn" data-giup="${k}" ${giup[k] ? '' : 'disabled'}>${ten}</button>`).join('')}</div><div id="hoi-why" role="status"></div></div>`;
            $('#do-ra').onclick = () => banDo();
            const nut = $$('.hoi-answers button');
            $$('[data-giup]').forEach(b => { b.onclick = () => {
                const loai = b.dataset.giup; if (!giup[loai]) return;
                giup[loai] = false; b.disabled = true; sound('lat');
                if (loai === 'bo') D.shuffle(order.map((a, i) => i).filter(i => order[i] !== answers[0] && !nut[i].disabled)).slice(0, 2).forEach(i => { nut[i].disabled = true; nut[i].classList.add('bo'); });
                if (loai === 'doi') {
                    const moi = D.raDe([1, 2, 3].map(m => (m === D.quiz[id][3] ? ds.length + 1 : 0)), so.biet).find(k => !ds.includes(k));
                    if (moi !== undefined) { ds[index] = moi; ask(); }
                }
                if (loai === 'nha') {
                    // Cả nhà thường đúng ở câu dễ, câu khó thì cãi nhau loạn lên
                    const tin = [.9, .75, .55][D.quiz[id][3] - 1];
                    $('#hoi-why').innerHTML = `<ul class="do-nha">${nhaBan.map(([nv, ten]) => {
                        const con = order.filter((a, i) => !nut[i].disabled), sai = con.filter(a => a !== answers[0]);
                        const chon = D.random(100) < tin * 100 || !sai.length ? answers[0] : D.pick(sai);
                        return `<li><img src="art/3d/n-${nv}-hoi.webp?v=tro1" width="40" height="44" alt=""><span><b>${ten}:</b> “${D.pick(['Chắc luôn là', 'Theo tui thì', 'Hồi đó người ta nói'])} ${chon}”</span></li>`;
                    }).join('')}</ul>`;
                    $('#hoi-why').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
                }
            }; });
            nut.forEach((button, i) => {
                button.onclick = () => {
                    const ok = order[i] === answers[0];
                    dung[index] = ok; run = ok ? run + 1 : 0; if (ok) { right++; if (!so.biet.includes(id)) so.biet.push(id); if (index === loc) { store.seeds += 20; } save(); }
                    $('.hoi-dots .now').className = ok ? 'ok nhay' : 'no nhay';
                    nut.forEach((b, j) => { b.disabled = true; b.classList.remove('bo'); b.classList.toggle('ok', order[j] === answers[0]); b.classList.toggle('no', b === button && !ok); });
                    $$('[data-giup]').forEach(b => { b.disabled = true; });
                    chon[index] = order[i];
                    $('#hoi-why').innerHTML = `<p><b>${D.pick(ok ? good : bad)}</b> ${D.quiz[id][2]}</p><button class="btn btn-gold">${index + 1 < ds.length ? 'Câu tiếp theo' : 'Xem kết quả'}</button>`;
                    // Đúng liền mấy câu thì tiếng đàn leo cao dần
                    if (ok) { for (let i = 0; i < Math.min(5, 1 + run); i++) note(4 + run + i * 2, { delay: i * .06 }); sound('chuong', { note: 9 + run, delay: .12 }); Vfx.burst(button, 'hoa', { n: 8 + run * 4 }); Vfx.burst(button, 'sao', { n: 6 + run * 3 }); if (run >= 3 || index === loc) { sound('lenbac', { delay: .3 }); Vfx.burst(button, 'xu', { n: index === loc ? 22 : run * 4 }); } }
                    else { sound('error'); Vfx.shake(button, 9); }
                    const next = $('#hoi-why button'); next.onclick = () => { index++; if (index < ds.length) { ask(); veDinh(); } else result(); }; next.focus({ preventScroll: true });
                    next.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
                };
            });
        }
        function result() {
            seal('dovui');
            const n = right < 3 ? 0 : right - 2, sai = ds.map((id, i) => [D.quiz[id], chon[i], dung[i]]).filter(x => !x[2]);
            let thuong = 0, tren = '', loi = '';
            if (tang < 0) {
                const truoc = so.ngay?.k === today();
                if (!truoc) thuong = 10 + right * 4;
                so.ngay = { k: today(), d: Math.max(right, truoc ? so.ngay.d : 0) };
                tren = `Đề ngày ${ngayGon(today())}`; loi = right === 5 ? 'Trúng cả năm, khỏi bàn!' : 'Mai có đề mới, nhớ ghé.';
            } else {
                const cu = so.sao[tang] || 0;
                if (n > cu) { thuong = (n - cu) * 15; so.sao[tang] = n; }
                tren = !n ? 'Còn thiếu chút xíu' : tang === D.tang.length - 1 ? 'Trạng nguyên bánh chưng!' : `Được lên ${D.tang[tang + 1].ten.toLowerCase()}!`;
                loi = !n ? `Đúng ${3 - right} câu nữa là lên. Đề sau đổi câu khác, không ai tính sổ.` : n === 3 ? 'Ba sao tròn trịa. Tết này được miễn rửa bát.' : 'Lên được rồi. Muốn đủ ba sao thì làm lại tầng này.';
            }
            store.seeds += thuong; save();
            const len = tang >= 0 && n && tang + 1 < D.tang.length ? tang + 1 : null;
            const o = dung.map(d => (d ? '🟩' : '🟥')).join('');
            than.innerHTML = `<div class="khung hoi-quiz hoi-result">${art(right > 3 ? 'banhchung' : 'hatdua')}<p>Đúng <b id="hoi-dung">${right}</b> trên ${ds.length} câu</p><h2>${tren}</h2>
                ${tang >= 0 ? `<p class="mam-sao" role="img" aria-label="${n} trên 3 sao">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' : ''}" style="--thu:${i}">★</span>`).join('')}</p>` : `<p class="do-o" role="img" aria-label="Đúng ${right} trên 5">${o}</p>`}
                <p>${loi}${thuong ? ` <b>+${thuong} hạt dưa.</b>` : ''}</p>
                <div class="hoi-actions"><button class="btn btn-gold" id="hoi-again">${len !== null ? 'Lên tầng tiếp' : tang >= 0 ? (n ? 'Làm lại' : 'Thử đề khác') : 'Leo mâm'}</button><button class="btn" id="hoi-share">Thách cả họ</button></div>
                <button type="button" class="text-button" id="do-ra">‹ Về bản đồ</button></div>`;
            if (sai.length) $('.hoi-result').insertAdjacentHTML('beforeend', `<details class="chung-bang"><summary>Xem lại ${sai.length} câu chưa đúng</summary><ol class="chung-sai">${sai.map(([q, c]) => `<li><b>${q[0]}</b><br>Bạn chọn: ${c}. Đáp án: <b>${q[1][0]}</b>.<br>${q[2]}</li>`).join('')}</ol></details>`);
            const hinh = $('.hoi-result .hoi-art');
            if (tang === D.tang.length - 1 && n) Vfx.celebrate(4, hinh); else if (right > 2) Vfx.celebrate(right === 5 ? 3 : 2, hinh); else sound('ankhach');
            Vfx.count($('#hoi-dung'), 0, right, { ms: 700 }); veDinh();
            $('#hoi-again').onclick = () => (len !== null ? choi(len) : tang >= 0 ? choi(tang) : choi(Math.max(0, tiepTheo())));
            $('#do-ra').onclick = () => banDo();
            $('#hoi-share').onclick = event => share(tang < 0 ? `Đố vui Tết ngày ${ngayGon(today())}: ${o} ${right}/5. Cả nhà làm thử coi.` : `Tôi ${n ? 'leo tới' : 'đang leo'} “${D.tang[tang].ten}” trong đố vui Tết, đúng ${right}/5 câu. Ai ngồi mâm cao hơn tôi nào?`, event.currentTarget);
        }
        // Khách mới vào là có câu hỏi ngay; khách quen thấy bản đồ để chọn
        if (so.sao.length || so.biet.length) banDo(); else { tang = 0; index = right = run = 0; dung = []; ds = D.raDe(D.tang[0].muc); giup = { bo: true, nha: true, doi: true }; loc = 1 + D.random(ds.length - 1); ask(); }
    }

    // ---------- Mâm ngũ quả ----------
    // Mỗi quả là một ảnh dựng đúng chỗ trên mâm (tools/art3d/ngu_qua.py), số là [trái, trên, rộng, cao] trong khung 1080 × 960.
    const CHO_QUA = /*nq-cho*/{"buoi-a":[313,325,251,339],"buoi-b":[521,325,254,339],"buoi-c":[417,327,253,340],"buoi-g":[399,137,290,396],"buoi-p":[582,232,276,369],"buoi-t":[233,232,270,369],"cam-a":[320,419,236,242],"cam-b":[527,420,235,238],"cam-c":[423,422,237,236],"cam-g":[406,254,271,276],"cam-p":[588,338,254,258],"cam-t":[241,338,255,258],"chuoi-n":[240,190,593,353],"dua-a":[324,388,231,270],"dua-b":[531,387,231,271],"dua-c":[427,390,232,272],"dua-g":[411,212,265,314],"dua-p":[592,301,250,294],"dua-t":[245,301,249,294],"duahau-a":[309,385,254,275],"duahau-b":[517,385,254,274],"duahau-c":[412,387,256,276],"duahau-g":[394,209,292,318],"duahau-p":[577,298,275,298],"duahau-t":[227,298,276,298],"dudu-a":[335,391,205,264],"dudu-b":[542,391,207,270],"dudu-c":[438,394,207,266],"dudu-g":[424,219,236,307],"dudu-p":[604,306,224,295],"dudu-t":[257,306,220,289],"hong-a":[314,464,242,197],"hong-b":[520,464,243,197],"hong-c":[416,467,244,195],"hong-g":[399,303,278,227],"hong-p":[580,385,264,214],"hong-t":[233,385,261,212],"mangcau-a":[322,383,229,272],"mangcau-b":[530,383,228,272],"mangcau-c":[425,385,230,274],"mangcau-g":[409,209,262,313],"mangcau-p":[591,297,247,295],"mangcau-t":[242,297,247,295],"phatthu-a":[288,406,302,257],"phatthu-b":[504,405,300,260],"phatthu-c":[391,408,310,260],"phatthu-g":[370,238,354,295],"phatthu-p":[578,323,310,279],"phatthu-t":[206,323,317,277],"sung-a":[288,444,285,223],"sung-b":[495,444,285,224],"sung-c":[391,447,286,223],"sung-g":[370,280,327,257],"sung-p":[554,364,308,242],"sung-t":[205,363,308,243],"thanhlong-a":[320,352,229,303],"thanhlong-b":[527,351,229,303],"thanhlong-c":[422,354,231,304],"thanhlong-g":[406,170,262,352],"thanhlong-p":[588,262,249,330],"thanhlong-t":[240,262,247,328],"thom-a":[285,261,266,395],"thom-b":[497,261,267,395],"thom-c":[391,262,267,397],"thom-g":[369,65,306,459],"thom-p":[557,164,289,430],"thom-t":[198,164,290,425],"trang":[193,525,695,165],"xoai-a":[290,465,316,195],"xoai-b":[498,465,319,200],"xoai-c":[393,468,319,197],"xoai-g":[372,304,365,231],"xoai-p":[557,386,346,225],"xoai-t":[207,386,341,216]};
    function nguqua() {
        let region = 'nam', cho = {}, fresh = [], chon = null; // cho: quả nào ngồi chỗ nào; chon: quả đang cầm để đổi chỗ
        let che = 'khach', don = null, man = 0, dau = [], truot = 0, mach = 0, xong = 0, dang = false, deChua = false, moSo = false; // man: thứ tự khách, -1 là đơn hôm nay, -2 khách vãng lai
        store.mam = { sao: {}, ...store.mam };
        const sao = () => store.mam.sao, moKhoa = i => !i || sao()[i - 1], daQua = () => D.mamKhach.filter((k, i) => sao()[i]).length;
        const ngayGon = k => k.slice(8, 10).replace(/^0/, '') + '/' + k.slice(5, 7).replace(/^0/, '');
        const sachSao = n => '★'.repeat(n) + '☆'.repeat(3 - n);
        const tep = (qua, c) => `art/3d/nq-${qua}-${c}.webp?v=nq1`, dat = () => Object.keys(cho);
        const TO = 'buoi phatthu thom duahau dudu'.split(' '), NHO = 'cam hong sung'.split(' ');
        const uu = qua => (cho.chuoi ? ['g', 't', 'p', 'c'] : TO.includes(qua) ? ['g', 't', 'p', 'a', 'b'] : NHO.includes(qua) ? ['a', 'b', 't', 'p', 'g'] : ['t', 'p', 'g', 'a', 'b']);
        const trong = qua => uu(qua).find(c => !Object.values(cho).includes(c));
        function them(qua) {
            if (qua !== 'chuoi') { cho[qua] = trong(qua); return [qua]; }
            const khac = dat(); cho = { chuoi: 'n' }; khac.forEach(q => { cho[q] = trong(q); }); return ['chuoi'];
        }
        function bo(qua) {
            delete cho[qua]; if (qua !== 'chuoi') return;
            const khac = dat(); cho = {}; khac.forEach(q => { cho[q] = trong(q); });
        }
        stage.innerHTML = `${segmented('che', 'Cách chơi', [['khach', 'Khách nhờ bày'], ['tudo', 'Bày tự do']], che)}
            <div class="hoi-table hoi-fruit"><section class="khung mam-don" id="mam-don"></section><div class="khung hoi-altar">${segmented('region', 'Vùng miền', Object.entries(D.regions).map(([key, r]) => [key, r.name]), region)}<div class="hoi-mam-khung"><div id="hoi-scene"></div><button type="button" class="hoi-mam-to" id="hoi-mam-to" aria-label="Xem mâm to">⛶</button></div><div id="hoi-judge" role="status"></div></div>
            <div class="khung"><p class="hoi-mc" id="hoi-say"></p><div class="hoi-basket">${Object.entries(D.fruits).map(([key, [name]]) => `<button data-fruit="${key}" aria-pressed="false">${art(key)}<span>${name}</span></button>`).join('')}</div><button class="btn btn-sm" id="hoi-empty">Bày lại từ đầu</button></div></div><button type="button" class="hoi-xem-mam" id="hoi-xem-mam" hidden></button>`;
        // Chọn quả ở hàng dưới mà mâm đã trôi khỏi màn hình thì có nút đưa về xem.
        const xem = $('#hoi-xem-mam');
        const canh = new IntersectionObserver(([o]) => { xem.hidden = o.isIntersecting || !dat().length || !!xong; }, { threshold: .35 });
        canh.observe($('#hoi-scene')); cleanup.push(() => canh.disconnect());
        xem.onclick = () => $('.hoi-altar').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
        // Mâm trên điện thoại nhỏ: chạm ⛶ để ngắm cả mâm cho rõ (nút lùi của máy cũng đóng được).
        $('#hoi-mam-to').onclick = () => {
            const hop = document.createElement('dialog'); hop.className = 'hoi-mam-hop'; hop.setAttribute('aria-label', 'Mâm ngũ quả');
            hop.innerHTML = `${scene(false)}<button type="button" class="btn btn-gold">Đóng</button>`;
            hop.onclick = () => hop.close(); hop.onclose = () => hop.remove(); stage.append(hop); hop.showModal();
        };
        const anh = (href, x, y, w, h, them2 = '') => `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}"${them2}/>`;
        function scene(cham) {
            const list = dat().sort((a, b) => 'ngtpabc'.indexOf(cho[a]) - 'ngtpabc'.indexOf(cho[b]));
            const fruit = list.map(qua => {
                const o = CHO_QUA[qua + '-' + cho[qua]]; if (!o) return '';
                const [x, y, w, h] = o, moi = fresh.includes(qua), cam = chon === qua && cham;
                return `<ellipse cx="${x + w / 2}" cy="${y + h - 14}" rx="${w * .42}" ry="${Math.min(26, h * .09)}" fill="url(#hq-bong)"/><g${moi ? ' class="qua-roi"' : cam ? ' class="qua-cam"' : ''}>${anh(tep(qua, cho[qua]), x, y, w, h)}</g>`;
            }).join('');
            const nut = cham ? list.filter(q => q !== 'chuoi').map(qua => { const [x, y, w, h] = CHO_QUA[qua + '-' + cho[qua]] || [0, 0, 0, 0]; return `<ellipse class="qua-nut" data-qua="${qua}" cx="${x + w / 2}" cy="${y + h / 2}" rx="${w * .42}" ry="${h * .42}" fill="transparent"/>`; }).join('') : '';
            const lua = [108, 973].map((x, i) => `<circle class="nen-sang" cx="${x}" cy="462" r="92" fill="url(#hq-lua)"/><path class="nen-lua" d="M${x} 428c16 24 22 38 16 51-6 13-26 13-32 0-6-13 0-27 16-51Z" fill="url(#hq-ngon)"/>`).join('');
            const vanh = list.length === 5 && CHO_QUA.trang ? anh('art/3d/nq-trang.webp?v=nq1', ...CHO_QUA.trang, cham ? ' class="qua-trang"' : '') : '';
            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 960" width="1200" height="1067" role="img" aria-label="Mâm ngũ quả đang có ${list.length} loại quả">
                <defs><radialGradient id="hq-lua"><stop stop-color="#ffe9a0" stop-opacity=".6"/><stop offset=".4" stop-color="#ff9a2e" stop-opacity=".2"/><stop offset="1" stop-color="#ff9a2e" stop-opacity="0"/></radialGradient><radialGradient id="hq-ngon" cy=".7"><stop stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffd14a"/><stop offset="1" stop-color="#ff6a12"/></radialGradient><radialGradient id="hq-bong"><stop stop-color="#1c0602" stop-opacity=".55"/><stop offset="1" stop-color="#1c0602" stop-opacity="0"/></radialGradient></defs>
                ${anh('art/3d/nq-nen.webp?v=nq1', 0, 0, 1080, 960)}${lua}${fruit}${vanh}${nut}</svg>`;
        }
        function paint(message) {
            const tray = dat();
            $('#hoi-scene').innerHTML = scene(true);
            // Quả trước che quả sau, nên chạm đâu thì lấy quả có tâm gần ngón tay nhất, không lấy lớp nằm trên
            $('#hoi-scene svg').onclick = e => {
                let trung = null, gan = 1.6;
                $$('#hoi-scene .qua-nut').forEach(n => { const r = n.getBoundingClientRect(), k = ((e.clientX - r.x) * 2 / r.width - 1) ** 2 + ((e.clientY - r.y) * 2 / r.height - 1) ** 2; if (k < gan) { gan = k; trung = n; } });
                trung ||= e.target.closest('.qua-nut');
                if (trung) doiCho(trung.dataset.qua);
            };
            $$('[data-fruit]').forEach(b => b.setAttribute('aria-pressed', String(tray.includes(b.dataset.fruit))));
            const khach = che === 'khach';
            xem.textContent = khach && dang ? 'Về sửa mâm ↑' : khach && tray.length === 5 ? 'Đủ 5 quả · Dâng mâm ↑' : `Xem mâm · ${tray.length}/5 quả ↑`; if (!tray.length || xong) xem.hidden = true;
            $('#hoi-say').textContent = message || (khach ? 'Chạm quả để bày, mỗi quả có một ý nghĩa. Chạm 2 quả trên mâm để đổi chỗ.' : D.regions[region].note + ' Chọn năm loại quả.');
            const altar = $('.hoi-altar'), vuaDu = tray.length === 5 && !altar.classList.contains('mam-du');
            altar.classList.toggle('mam-du', tray.length === 5);
            if (vuaDu) later(() => altar.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }), 120);
            if (tray.length === 5) document.dispatchEvent(new CustomEvent('hoi:mam', { detail: { vung: khach ? 'nam' : region, qua: [...tray] } }));
            if (khach) { chamDon(); return; }
            if (tray.length < 5) { $('#hoi-judge').innerHTML = `<p>Đã bày ${tray.length}/5 quả.${tray.length > 1 ? ' Chạm 2 quả để đổi chỗ.' : ''}</p>`; return; }
            const [title, text] = D.judgeTray(region, tray); seal('nguqua');
            $('#hoi-judge').innerHTML = `<h2>${title}</h2><p>${text}</p><button class="btn btn-gold" id="hoi-photo">Tải ảnh mâm quả</button>`;
            $('#hoi-photo').onclick = () => photo(title);
        }
        function doiCho(qua) {
            if (xong) return;
            fresh = []; dau = []; dang = false;
            if (!chon || chon === qua) { chon = chon ? null : qua; sound('vut', { vol: .4, pitch: 1.4 }); paint(chon ? `Đang cầm ${D.fruits[qua][0].toLowerCase()}. Chạm quả khác để đổi chỗ.` : ''); return; }
            const a = chon; chon = null; [cho[a], cho[qua]] = [cho[qua], cho[a]]; fresh = [a, qua]; sound('roi', { vol: .5 });
            nap([a, qua]).then(() => paint('Đổi chỗ rồi. Ngắm lại coi thuận mắt chưa.'));
        }
        // Tải ảnh quả trước khi cho rơi xuống mâm, mạng chậm thì cũng không đợi quá một giây rưỡi
        const nap = list => Promise.race([Promise.all(list.map(q => { const i = new Image(); i.src = tep(q, cho[q]); return i.decode().catch(() => {}); })), new Promise(done => later(done, 1500))]);
        async function photo(title) {
            // Ảnh SVG không tự tải được tệp ngoài, nên nhúng sẵn từng hình vào trước khi vẽ
            let source = scene(false);
            for (const url of new Set(source.match(/art\/3d\/[a-z-]+\.webp(?:\?v=\w+)?/g))) {
                const blob = await (await fetch(url)).blob();
                source = source.replaceAll(url, await new Promise(done => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.readAsDataURL(blob); }));
            }
            const picture = new Image(); picture.src = 'data:image/svg+xml,' + encodeURIComponent(source);
            await picture.decode(); await document.fonts.load('900 66px "Phudu"', title);
            const canvas = document.createElement('canvas'), c = canvas.getContext('2d'); canvas.width = 1200; canvas.height = 1260;
            c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 1200, 1260); c.drawImage(picture, 0, 0, 1200, 1067); c.fillStyle = '#e39a24'; c.fillRect(0, 1067, 1200, 8); c.fillStyle = '#3a0d0a';
            c.textAlign = 'center'; c.font = '900 66px "Phudu", sans-serif'; c.fillText(title, 600, 1160, 1100);
            c.font = '600 32px "Be Vietnam Pro", sans-serif'; c.fillText('Mâm ngũ quả ' + (che === 'khach' ? 'bày cho ' + don.ten : D.regions[region].name) + ', Tết Đinh Mùi 2027', 600, 1220, 1100);
            savePng(canvas, 'mam-ngu-qua.png');
        }
        $$('[data-fruit]').forEach(button => {
            button.onclick = async () => {
                const key = button.dataset.fruit, [name, meaning] = D.fruits[key];
                fresh = []; chon = null;
                if (xong) return;
                button.classList.remove('mach'); dau = []; dang = false;
                if (cho[key]) { bo(key); sound('vut', { vol: .5, pitch: 1.3 }); await nap(dat()); paint(`Đã lấy ${name.toLowerCase()} xuống. Ăn vụng thì nhớ để lại vỏ.`); return; }
                if (dat().length === 5) { $('#hoi-say').textContent = 'Đủ năm quả rồi. Chạm một quả trên danh sách để đổi.'; return; }
                fresh = them(key); song('dem'); sound('vut', { vol: .5 });
                await nap(fresh); if (!cho[key]) return;
                const so = dat().length; sound('roi', { delay: beat(260) / 1000, pitch: 1.25 - so * .06 }); note(3 + so, { delay: beat(260) / 1000 });
                const ky = che === 'tudo' && D.regions[region].avoid[key];
                paint(`${name}: ${meaning}${ky ? ' Nhưng khoan: ' + ky : ''}`);
                if (che === 'khach' && so === 3 && deChua) later(deAnVung, 500);
                later(() => { const box = $('#hoi-scene').getBoundingClientRect(); if (box.bottom < 0) return; Vfx.burst(box.left + box.width / 2, box.top + box.height * .68, 'bui', { n: 10, power: 200 }); if (che === 'tudo' && so === 5 && dat().length === 5) { const clash = dat().some(f => D.regions[region].avoid[f]); Vfx.celebrate(clash ? 1 : 3, $('#hoi-scene')); } }, beat(300));
            };
        });
        $('#hoi-empty').onclick = () => { if (xong) { moDon(man); return; } cho = {}; fresh = []; chon = null; dau = []; dang = false; sound('chia'); paint(); };
        onSegment('region', value => { region = value; fresh = []; chon = null; paint(); });
        onSegment('che', value => { che = value; sound('lat', { vol: .6 }); if (che === 'khach') moDon(man); else veTuDo(); });

        // ----- Khách nhờ bày: đọc lời dặn, bày mâm, dâng lên nghe chấm -----
        const mat = (nv, mood) => nv === 'deloc' ? `art/3d/dau-${{ hoi: 'nghi', ung: 'vui', gat: 'soc' }[mood]}.webp?v=gam1` : `art/3d/n-${nv}-${mood}.webp?v=tro1`;
        function banDo() {
            const nut = (i, chu, nhan, mo) => `<button type="button" data-man="${i}" aria-pressed="${i === man}" aria-label="${nhan}" ${mo ? '' : 'disabled'}>${chu}</button>`;
            const tong = Object.values(sao()).reduce((a, b) => a + b, 0);
            return `<div class="mam-them"><button type="button" id="mam-so" aria-expanded="${moSo}">Sổ khách · ${tong}/36 ★</button>${nut(-1, `Đơn hôm nay${store.mam.ngay?.k === today() ? ' ✓' : ''}`, 'Đơn hôm nay', daQua())}${daQua() === D.mamKhach.length ? nut(-2, 'Vãng lai', 'Khách vãng lai', true) : ''}</div>
                <div class="mam-ban-do" id="mam-ban-do" role="group" aria-label="Chọn khách" ${moSo ? '' : 'hidden'}>${D.mamKhach.map((k, i) => nut(i, `<b>${i + 1}</b><i>${sao()[i] ? '★'.repeat(sao()[i]) : ''}</i>`, `Khách ${i + 1}, ${k.ten}${sao()[i] ? `, ${sao()[i]} sao` : moKhoa(i) ? '' : ', chưa mở'}`, moKhoa(i))).join('')}</div>`;
        }
        function veDon() {
            const tren = man >= 0 ? `Khách ${man + 1}/${D.mamKhach.length} · ${D.chuongMam[man / 4 | 0]}` : man === -1 ? `Đơn ngày ${ngayGon(today())}` : 'Khách vãng lai';
            $('#mam-don').innerHTML = `<div class="mam-khach"><img id="mam-mat" src="${mat(don.nv, 'hoi')}" width="72" height="80" alt=""><div><small>${tren}</small><h2>${don.ten}</h2><p>${don.mo}</p></div></div>
                <ul class="mam-dan">${don.dk.map(dk => `<li>${dk.chu}</li>`).join('')}</ul>${banDo()}`;
            $$('[data-man]').forEach(b => { b.onclick = () => { sound('lat', { vol: .6 }); moSo = false; moDon(Number(b.dataset.man)); }; });
            $('#mam-so').onclick = e => { moSo = !moSo; $('#mam-ban-do').hidden = !moSo; e.currentTarget.setAttribute('aria-expanded', String(moSo)); sound('lat', { vol: .5 }); };
        }
        function datLai() { cho = {}; fresh = []; chon = null; dau = []; truot = 0; mach = 0; xong = 0; dang = false; $$('.mach').forEach(b => b.classList.remove('mach')); $('.mam-de')?.remove(); }
        function moDon(i) {
            man = i; datLai();
            don = i >= 0 ? D.mamKhach[i] : i === -1 ? D.mamNgay(today()) : D.mamNgay(String(D.random(1e9)), 'Ghé ngang nhờ bày giùm một mâm. Đoán đúng quả, đặt đúng chỗ nghen!');
            deChua = (i >= 3 || i < 0) && D.random(3) === 0;
            $('#mam-don').hidden = false; $('.hoi-altar .hoi-seg').hidden = true; $('.hoi-fruit').classList.add('co-khach'); $('#hoi-empty').textContent = 'Bày lại từ đầu';
            veDon(); paint();
        }
        function veTuDo() {
            datLai(); $('#mam-don').hidden = true; $('.hoi-altar .hoi-seg').hidden = false; $('.hoi-fruit').classList.remove('co-khach'); $('#hoi-empty').textContent = 'Bày lại từ đầu'; paint();
        }
        function chamDon() {
            const so = dat().length, box = $('#hoi-judge');
            $$('.mam-dan li').forEach((li, i) => { li.className = dau[i] === undefined ? '' : dau[i] ? 'ok' : 'no'; });
            if (xong) return;
            const dung = dau.filter(Boolean).length, anh = $('#mam-mat');
            if (anh && !dang) anh.src = mat(don.nv, 'hoi');
            box.innerHTML = `${dang ? `<p><b>Gần rồi!</b> Đúng ${dung}/${don.dk.length} điều. Xem dấu ✗ rồi sửa.</p>` : `<p>Đã bày ${so}/5 quả.</p>`}
                <div class="mam-nut"><button class="btn" id="mam-mach">Mách nước</button><button class="btn btn-gold" id="mam-dang" ${so < 5 ? 'disabled' : ''}>Dâng mâm</button></div>`;
            $('#mam-mach').onclick = machNuoc;
            $('#mam-dang').onclick = dangMam;
        }
        function machNuoc() {
            const dich = D.mamGiai(don, cho); if (!dich) return;
            const ten = q => D.fruits[q][0].toLowerCase(), thua = dat().find(q => !dich[q]), thieu = Object.keys(dich).find(q => !cho[q]);
            const lech = dat().find(q => dich[q] && dich[q] !== cho[q] && don.dk.some(dk => dk.o && dk.q.includes(q)));
            let loi, nut;
            if (thua && (dat().length === 5 || !thieu)) { loi = `Chị Tư mách nhỏ: cất ${ten(thua)} đi.`; nut = thua; }
            else if (thieu) { loi = `Chị Tư mách nhỏ: thêm ${ten(thieu)}.`; nut = thieu; }
            else if (lech) { const kia = dat().find(q => cho[q] === dich[lech]); loi = kia ? `Chị Tư mách nhỏ: chạm ${ten(lech)} rồi chạm ${ten(kia)} trên mâm để đổi chỗ.` : `Chị Tư mách nhỏ: ${ten(lech)} chưa ngồi đúng chỗ, cất xuống rồi bày lại.`; }
            else { $('#hoi-say').textContent = 'Mâm đang đúng rồi đó, dâng lên đi!'; return; }
            mach++; sound('chuong', { note: 12 }); $$('.mach').forEach(b => b.classList.remove('mach'));
            $('#hoi-say').textContent = loi;
            if (nut) { const b = $(`[data-fruit="${nut}"]`); b.classList.add('mach'); b.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); }
        }
        function dangMam() {
            if (xong || dat().length < 5) return;
            dau = D.mamKiem(don, cho); dang = true; chon = null; fresh = [];
            const anh = $('#mam-mat');
            if (!dau.every(Boolean)) {
                truot++; anh.src = mat(don.nv, 'gat'); Vfx.shake(anh, 7); sound('ankhach'); paint('Khách lắc đầu nhẹ. Sửa mâm rồi dâng lại, không ai tính sổ đâu.');
                $('#mam-don').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
                return;
            }
            xong = Math.max(1, 3 - truot - mach); seal('nguqua');
            anh.src = mat(don.nv, 'ung'); Vfx.pop(anh, 1.25);
            let thuong = 0, len = '';
            const truoc = daQua();
            if (man >= 0) {
                if (xong > (sao()[man] || 0)) { thuong = (xong - (sao()[man] || 0)) * 10; sao()[man] = xong; }
                if (daQua() > truoc && daQua() % 4 === 0) len = ['Phụ bếp nhà ngoại', 'Tay bày mâm có hạng', 'Nghệ nhân mâm cỗ'][daQua() / 4 - 1];
            } else if (man === -1) { if (store.mam.ngay?.k !== today()) thuong = 30; store.mam.ngay = { k: today(), sao: Math.max(xong, store.mam.ngay?.k === today() ? store.mam.ngay.sao : 0) }; }
            else thuong = 5;
            store.seeds += thuong; save();
            veDon(); $('#mam-mat').src = mat(don.nv, 'ung'); paint(`${don.ten}: “${don.khen}”`);
            const tiep = man >= 0 && man + 1 < D.mamKhach.length ? man + 1 : man >= 0 || man === -2 ? -2 : null;
            $('#hoi-judge').innerHTML = `<p class="mam-sao" role="img" aria-label="${xong} trên 3 sao">${[0, 1, 2].map(i => `<span class="${i < xong ? 'on' : ''}" style="--thu:${i}">★</span>`).join('')}</p>
                ${len ? `<h2>Lên chức: ${len}!</h2>` : ''}<p>“${don.khen}”${thuong ? ` <b>+${thuong} hạt dưa.</b>` : ''}</p>
                <div class="mam-nut"><button class="btn" id="hoi-photo">Tải ảnh</button>${tiep === null ? '<button class="btn btn-gold" id="mam-khoe">Khoe cả nhà</button>' : `<button class="btn btn-gold" id="mam-tiep">${tiep === -2 ? 'Khách vãng lai' : 'Khách kế tiếp'}</button>`}</div>`;
            $('#hoi-photo').onclick = () => photo(`${don.ten} chấm ${xong}/3 sao`);
            if ($('#mam-tiep')) $('#mam-tiep').onclick = () => { moDon(tiep); $('#mam-don').scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); };
            if ($('#mam-khoe')) $('#mam-khoe').onclick = e => share(`Đơn mâm ngũ quả ngày ${ngayGon(today())}: tôi được ${sachSao(xong)}. Cả nhà giải thử coi.`, e.currentTarget);
            for (let i = 0; i < 3 + xong * 2; i++) note(4 + i * 2, { delay: i * .07 });
            sound('chuong', { note: 14, delay: .3 }); Vfx.celebrate(len ? 4 : xong + 1, $('#hoi-scene')); Vfx.burst($('#hoi-scene'), 'hoa', { n: 14 + xong * 8 });
        }
        // Dê ăn vụng: thò đầu ra xin quả, chạm vào đuổi thì được hạt dưa. Không lấy mất gì của mâm.
        function deAnVung() {
            if (xong || che !== 'khach' || !deChua || $('.mam-de')) return;
            deChua = false;
            const de = document.createElement('button'); de.type = 'button'; de.className = 'mam-de';
            de.innerHTML = '<span>Cho Dê xin trái!</span><img src="art/3d/dau-vui.webp?v=gam1" width="76" height="68" alt="">';
            de.setAttribute('aria-label', 'Dê ăn vụng, chạm để đuổi');
            de.onclick = () => { if (de.disabled) return; de.disabled = true; store.seeds += 5; save(); sound('bop', { pitch: 1.3 }); Vfx.burst(de, 'sao', { n: 10 }); de.querySelector('span').textContent = 'Be! +5 hạt dưa đền nè'; later(() => de.remove(), 1400); };
            $('.hoi-mam-khung').append(de); sound('bat', { pitch: 1.6, vol: .6 });
            later(() => { if (!de.disabled) de.remove(); }, 6000);
        }
        const dau1 = D.mamKhach.findIndex((k, i) => !sao()[i]);
        moDon(dau1 >= 0 ? dau1 : -1);
    }

    // ---------- Lịch Tết ----------
    function lich() {
        const HINH = ['ca', 'neu', 'banhchung', 'mam', 'lixi', 'hoadao', 'non', 'hoamai', 'denlong']; // mỗi mốc một món, theo thứ tự D.calendar
        const moiViec = D.calendar.flatMap((item, i) => item.tasks.map((_, j) => `${i}-${j}`));
        const nextUp = D.calendar.find(item => daysTo(item.date) >= 0);
        const day = date => new Date(date + 'T12:00Z').toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });
        const distance = date => { const n = daysTo(date); return n > 1 ? `còn ${n} ngày` : n === 1 ? 'ngày mai' : n === 0 ? 'hôm nay' : 'đã qua'; };
        const years = chosen => Array.from({ length: 81 }, (_, i) => 2018 - i).map(y => `<option value="${y}" ${y === chosen ? 'selected' : ''}>${y} (${D.yearName(y)})</option>`).join('');
        stage.innerHTML = `<div class="khung hoi-count"><div><h2 id="hoi-count-title">Tới giao thừa Đinh Mùi</h2><p>0 giờ thứ Bảy 6/2/2027. Năm nay không có ngày 30 Tết, tháng Chạp chỉ tới 29.</p></div><div class="hoi-clock" id="hoi-clock" role="timer"></div></div>
            <div class="hoi-table hoi-cal"><section class="khung"><h2>Từ tiễn Táo quân tới rằm</h2>
            <div class="lich-san" id="lich-san" role="status"><p>Nhà mình sắm sửa <b></b> việc</p><div aria-hidden="true"><i></i></div><span></span></div><ol class="hoi-days">${D.calendar.map((item, i) => `<li class="${daysTo(item.date) < 0 ? 'past' : item === nextUp ? 'next' : ''}"><div class="hoi-date"><img class="lich-hinh" src="art/3d/h-${HINH[i]}.webp?v=tro7" width="72" height="72" alt="" loading="lazy"><b>${item.lunar}</b><span>${day(item.date)}</span><i>${distance(item.date)}</i></div><div><h3>${item.title}</h3><p>${item.body}</p>${item.tasks.map((task, j) => `<label class="hoi-check"><input type="checkbox" data-task="${i}-${j}" ${store.tasks.includes(i + '-' + j) ? 'checked' : ''}> ${task}</label>`).join('')}</div></li>`).join('')}</ol><button class="btn" id="hoi-ics">Thêm vào lịch trên máy</button></section>
            <div class="hoi-side"><section class="khung"><h2>Ai xông đất nhà mình?</h2><p>Theo quan niệm tam hợp, lục hợp và xung tuổi. Xem cho vui, người vui vẻ tử tế thì tuổi nào cũng đáng mời.</p><label class="hoi-field">Năm sinh gia chủ<select class="input-field" id="hoi-host">${years(1975)}</select></label><label class="hoi-field">Năm sinh khách<select class="input-field" id="hoi-guest">${years(1990)}</select></label><button class="btn btn-gold btn-block" id="hoi-match">Xem hợp không</button><div id="hoi-foot" role="status"></div></section>
            <section class="khung"><h2>Nên và kiêng</h2><dl class="hoi-customs">${D.customs.map(([kind, title, text]) => `<div class="${kind === 'Nên' ? 'do' : 'dont'}"><dt><i>${kind}</i> ${title}</dt><dd>${text}</dd></div>`).join('')}</dl><p class="hoi-note">Tục lệ khác nhau theo vùng và theo nhà. Hỏi ông bà mình là chuẩn nhất.</p></section></div></div>`;
        let was = Infinity, shown = [];
        function clock() {
            const left = D.newYear - Date.now();
            if (left <= 0) { if (was !== Infinity) { open('phaohoa'); return; } $('#hoi-count-title').textContent = 'Chúc mừng năm mới Đinh Mùi!'; $('#hoi-clock').innerHTML = '<button class="btn btn-gold" data-hoi="phaohoa">Bắn pháo hoa</button>'; return; }
            was = left; const s = Math.floor(left / 1000), parts = [[Math.floor(s / 86400), 'ngày'], [Math.floor(s / 3600) % 24, 'giờ'], [Math.floor(s / 60) % 60, 'phút'], [s % 60, 'giây']];
            $('#hoi-clock').innerHTML = parts.map(([n, unit], i) => `<span><b${shown.length && shown[i] !== n ? ' class="lat"' : ''}>${String(n).padStart(2, '0')}</b>${unit}</span>`).join(''); shown = parts.map(p => p[0]);
        }
        clock(); if (was !== Infinity) every(clock, 1000);
        seal('lich');
        // Thanh sẵn sàng và con dấu "Xong" cho mốc nào làm đủ việc.
        function sanSang() {
            const n = moiViec.filter(t => store.tasks.includes(t)).length, phan = n / moiViec.length, hop = $('#lich-san');
            hop.querySelector('b').textContent = `${n}/${moiViec.length}`;
            hop.querySelector('i').style.transform = `scaleX(${phan})`;
            hop.querySelector('span').textContent = !n ? 'Việc nào xong thì tick, coi nhà mình tới đâu rồi.' : n === moiViec.length ? 'Xong hết! Tết này nhà mình nhất xóm.' : phan >= .5 ? 'Quá nửa rồi, đem mứt ra nếm trước được.' : 'Khởi động tốt, làm tiếp nào.';
            $$('.hoi-days > li').forEach((li, i) => { const viec = D.calendar[i].tasks; li.classList.toggle('lich-du', viec.length > 0 && viec.every((_, j) => store.tasks.includes(`${i}-${j}`))); });
        }
        $$('[data-task]').forEach(box => { box.onchange = () => {
            const li = box.closest('li'), truoc = li.classList.contains('lich-du');
            store.tasks = store.tasks.filter(t => t !== box.dataset.task); if (box.checked) { store.tasks.push(box.dataset.task); sound('dung'); Vfx.burst(box, 'hoa', { n: 9, power: 330 }); } save();
            sanSang();
            if (!truoc && li.classList.contains('lich-du')) { sound('win'); Vfx.celebrate(2, li.querySelector('.lich-hinh')); }
        }; });
        sanSang();
        $('#hoi-match').onclick = () => {
            const host = Number($('#hoi-host').value), guest = Number($('#hoi-guest').value), r = D.firstFoot(host, guest);
            $('#hoi-foot').innerHTML = `<h3>${r.title}</h3><p>${r.body}</p><p class="hoi-note">Gia chủ ${r.host}, khách ${r.guest}. ${r.reasons.join(' ')} Ai sinh tháng 1 hoặc tháng 2 có thể vẫn thuộc năm âm lịch trước.</p>`; if (r.score >= 60) { sound('win'); Vfx.burst($('#hoi-foot h3'), 'tim', { n: 12 }); Vfx.burst($('#hoi-foot h3'), 'hoa', { n: 20 }); } else sound('ankhach');
        };
        $('#hoi-ics').onclick = () => {
            const clean = text => text.replace(/([,;\\])/g, '\\$1'), compact = date => date.replaceAll('-', '');
            const after = date => new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10);
            // Dòng .ics dài tối đa 75 byte, nên mỗi sự kiện chỉ ghi tiêu đề ngắn.
            const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hoi xuan//Tet 2027//VI', ...D.calendar.flatMap((item, i) => ['BEGIN:VEVENT', `UID:tet-2027-${i}@hoi-xuan`, 'DTSTAMP:20261224T000000Z', 'DTSTART;VALUE=DATE:' + compact(item.date), 'DTEND;VALUE=DATE:' + compact(after(item.date)), 'SUMMARY:' + clean(item.title), 'DESCRIPTION:' + clean(item.lunar), 'END:VEVENT']), 'END:VCALENDAR', ''];
            const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); link.download = 'lich-tet-2027.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        };
    }

    // ---------- Pháo hoa ----------
    function phaohoa() {
        const types = [['', 'Ngẫu nhiên'], ['cuc', 'Hoa cúc'], ['lieu', 'Liễu rủ'], ['vong', 'Vòng tròn'], ['no', 'Lép bép'], ['tim', 'Trái tim']];
        stage.innerHTML = `<div class="dh-chon" id="dh-chon" role="group" aria-label="Chơi đêm hội"></div>
            <div class="hoi-sky"><canvas id="hoi-sky" aria-label="Bầu trời pháo hoa, chạm để bắn"></canvas><p id="hoi-sky-hint">Chạm lên trời để bắn</p></div>
            <form class="khung hoi-launch" id="hoi-launch"><label class="hoi-field">Viết lên trời<input class="input-field" id="hoi-text" maxlength="14" autocomplete="off" value="Chúc Tết!"></label><button class="btn btn-gold btn-lg">Bắn chữ</button><button class="btn btn-lg" type="button" id="hoi-many">Bắn một tràng</button>${segmented('kieu', 'Kiểu pháo', types, '')}</form><p class="hoi-under">Pháo này không khói, nổ giòn cỡ nào cũng không ai gõ cửa nhắc nhở. Đêm khuya thì nhớ vặn nhỏ tiếng.</p>`;
        const canvas = $('#hoi-sky'), sky = new KhungHat(canvas, { max: 9000 }); let kind = '', rest = performance.now();
        sky.setup(); cleanup.push(() => sky.close());
        const wide = () => canvas.clientWidth, high = () => canvas.clientHeight;
        function launch(x, y, { wait = 0, type = kind, size = 1, loud = 1 } = {}) {
            const w = wide(), h = high(), { parts, pop } = Vfx.shell(x, y, { wait, type: type || undefined, floor: h, from: calm() ? false : null, size: size * Math.max(.5, Math.min(1.05, Math.min(w, h) / 480)) * (.85 + Math.random() * .3), rich: calm() ? .35 : w < 560 ? .7 : 1 }), pan = x / w * 1.4 - .7;
            sky.add(parts); if (!calm()) sound('rit', { delay: wait + .001, pan, vol: .5 * loud, pitch: .9 + Math.random() * .25 }); sound('no', { delay: pop + .001, pan, vol: (.65 + Math.random() * .35) * loud, pitch: .85 + Math.random() * .3 });
        }
        const letters = text => { const pop = Vfx.write(sky, text); if (!calm()) sound('rit', { vol: .6 }); sound('no', { delay: pop + .001 }); for (let i = 0; i < 6; i++) note(5 + i, { delay: pop + .4 + i * .07, vol: .8 }); };
        const begin = () => { rest = performance.now(); seal('phaohoa'); $('#hoi-sky-hint').hidden = true; song('dem', 1); };
        // Không ai bắn thì trời tự nổ lác đác cho vui, tiếng nhỏ thôi
        every(() => { if (!hoi && !calm() && !document.hidden && performance.now() - rest > 2600) { rest = performance.now() - 400 * Math.random(); launch(wide() * (.15 + Math.random() * .7), high() * (.15 + Math.random() * .35), { type: '', loud: .35 }); } }, 500);
        canvas.onpointerdown = event => { const box = canvas.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top; if (hoi) return cham(x, y); begin(); $('.dh-ket')?.remove(); launch(x, Math.min(high() * .85, y)); };
        $('#hoi-launch').onsubmit = async event => { event.preventDefault(); const text = $('#hoi-text').value.trim() || '2027'; begin(); rest += 2600; document.activeElement?.blur(); await document.fonts.load('900 80px "Phudu"', text).catch(() => {}); if (canvas.isConnected) { letters(text); canvas.scrollIntoView({ block: 'nearest' }); } };
        // Một tràng: dồn dập dần, kết bằng ba quả liễu thật to
        $('#hoi-many').onclick = () => { begin(); rest += 3000; const n = calm() ? 3 : 11; for (let i = 0; i < n; i++) launch(wide() * (.1 + Math.random() * .8), high() * (.14 + Math.random() * .38), { wait: 2.1 * Math.pow(i / n, .8) }); if (!calm()) [.22, .78, .5].forEach((x, i) => launch(wide() * x, high() * (i === 2 ? .24 : .34), { wait: 2.35 + (i === 2 ? .25 : 0), type: kind || 'lieu', size: 1.3 })); canvas.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); };
        onSegment('kieu', value => { kind = value; begin(); launch(wide() * (.3 + Math.random() * .4), high() * .34); });
        later(() => document.fonts.load('900 80px "Phudu"', '2027').catch(() => {}).then(() => { if (canvas.isConnected && !hoi) letters('2027'); }), 350);

        // ----- Đêm hội: pháo bay lên, chạm đúng lúc vòng khép lại thì nở to -----
        const DEM = [
            { ten: 'Xóm nhỏ', so: 10, bay: 1.7, cach: 1.15, doi: 0, chu: [] },
            { ten: 'Đầu làng', so: 16, bay: 1.45, cach: .95, doi: .2, chu: ['PHÚC'] },
            { ten: 'Giao thừa', so: 24, bay: 1.25, cach: .78, doi: .35, chu: ['LỘC', 'THỌ'] }
        ];
        store.phao = { sao: [], diem: [], ...store.phao };
        let hoi = null; // lượt đang chơi
        const khung = $('.hoi-sky');
        const sao = n => '★'.repeat(n) + '☆'.repeat(3 - n);
        function veChon() {
            $('#dh-chon').innerHTML = `<b>Đêm hội</b>` + DEM.map((d, i) => { const mo = !i || store.phao.sao[i - 1]; return `<button type="button" data-dem="${i}" ${mo ? '' : 'disabled'} aria-label="Đêm ${i + 1}, ${d.ten}${mo ? '' : ', chưa mở'}"><span>${d.ten}</span><i>${mo ? sao(store.phao.sao[i] || 0) : 'chưa mở'}</i></button>`; }).join('');
            $$('[data-dem]').forEach(b => { b.onclick = () => vaoDem(Number(b.dataset.dem)); });
        }
        function lichBan(d) { // giờ bắn và chỗ nở của từng quả, tính sẵn cả đêm
            const ds = []; let t = 1.1;
            while (ds.length < d.so) {
                const doi = ds.length + 2 <= d.so && Math.random() < d.doi, y = () => .2 + Math.random() * .3;
                if (doi) ds.push({ t, x: .14 + Math.random() * .26, y: y() }, { t, x: .6 + Math.random() * .26, y: y() });
                else ds.push({ t, x: .14 + Math.random() * .72, y: y() });
                t += d.cach * (.85 + Math.random() * .3) * (doi ? 1.4 : 1);
            }
            d.chu.forEach((chu, i) => { ds[Math.round((i + 1) * (ds.length - 1) / d.chu.length)].chu = chu; });
            if (d.doi) { const trong = ds.filter(q => !q.chu); trong[D.random(trong.length)].de = true; }
            return ds;
        }
        function vaoDem(i) {
            const d = DEM[i];
            dung(); sky.clear(); $('.dh-ket')?.remove();
            hoi = { i, d, ds: lichBan(d), diem: 0, combo: 0, dai: 0, dinh: 0, hay: 0, kha: 0, xong: 0, hen: [] };
            stage.classList.add('dang-hoi'); $('#hoi-sky-hint').hidden = true;
            khung.insertAdjacentHTML('beforeend', `<div class="dh-bang"><span id="dh-ten">Đêm ${i + 1} · ${d.ten}</span><b id="dh-diem">0</b><button type="button" id="dh-dung" aria-label="Dừng đêm hội">✕</button></div><p class="dh-nhac" id="dh-nhac">Chạm khi vòng sáng khép lại</p>`);
            $('#dh-dung').onclick = () => { dung(); veChon(); };
            seal('phaohoa'); song('dem', 1); sound('trong'); sound('trong', { delay: .3 }); sound('trong', { delay: .55, pitch: 1.3 });
            const luot = hoi;
            luot.ds.forEach(q => luot.hen.push(later(() => { if (hoi === luot) phong(q); }, q.t * 1000)));
            document.fonts.load('900 80px "Phudu"', 'PHÚC LỘC THỌ').catch(() => {});
            khung.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
        }
        function phong(q) {
            const w = wide(), h = high(), bay = hoi.d.bay, X = q.x * w, Y = q.y * h, sx = X + (Math.random() - .5) * 80, mau = q.chu || q.de ? [1, .84, .35] : [1, .95, .86];
            const cong = { x: (X - sx) * .5, y: (Y - h) * .82 }, hat = [{ hinh: 'dom', x: sx, y: h, toi: { x: X, y: Y }, cong, life: bay + .1, size: q.chu ? 38 : 30, to: 18, mau, sang: 1 }];
            if (!calm()) for (let i = 0; i < 10; i++) { const u = i / 10, s = u * u * (3 - 2 * u), v = 1 - s; hat.push({ hinh: 'dom', x: v * v * sx + 2 * v * s * (sx + cong.x) + s * s * X, y: v * v * h + 2 * v * s * (h + cong.y) + s * s * Y, vx: (Math.random() - .5) * 26, vy: 20 + Math.random() * 40, drag: 1, size: 11, to: 2, life: .5, mau: [1, .78, .3], sang: 1, wait: u * bay }); }
            sky.add(hat); sound('rit', { vol: .35, pitch: 1 + Math.random() * .2, pan: q.x * 1.4 - .7 });
            const nut = document.createElement('span'); nut.className = 'dh-vong' + (q.chu ? ' chu' : q.de ? ' de' : ''); nut.style.left = X + 'px'; nut.style.top = Y + 'px';
            nut.innerHTML = `<i></i><b>${q.chu || (q.de ? '<img src="art/3d/dau-vui.webp?v=gam1" width="44" height="39" alt="Dê">' : '')}</b>`;
            khung.append(nut);
            nut.firstChild.animate([{ transform: 'scale(2.7)', opacity: .2 }, { transform: 'scale(1)', opacity: 1 }], { duration: bay * 1000, easing: 'linear', fill: 'forwards' });
            Object.assign(q, { X, Y, nut, dinh: performance.now() + bay * 1000 });
            const luot = hoi;
            q.het = later(() => { if (hoi === luot && !q.roi) lo(q); }, (bay + .42) * 1000);
            luot.hen.push(q.het);
        }
        function chu(q, loi, lop) {
            const t = document.createElement('span'); t.className = 'dh-loi ' + lop; t.textContent = loi; t.style.left = Math.max(92, Math.min(wide() - 92, q.X)) + 'px'; t.style.top = q.Y + 'px';
            khung.append(t); later(() => t.remove(), 800);
        }
        function cham(x, y) {
            const now = performance.now(), w = wide();
            let q = null, gan = Infinity;
            for (const c of hoi.ds) {
                if (!c.nut || c.roi) continue;
                const lech = (now - c.dinh) / 1000; if (lech < -.55 || lech > .42) continue;
                const diem = Math.abs(lech) + (x === null ? 0 : Math.hypot(x - c.X, y - c.Y) / w * .8);
                if (diem < gan) { gan = diem; q = c; }
            }
            if (!q) { if (x !== null) sky.add([{ hinh: 'sao', x, y, size: 34, to: 6, life: .35, mau: [1, .9, .6], sang: 1 }]); return; }
            const lech = (now - q.dinh) / 1000, a = Math.abs(lech), muc = a <= .13 ? 2 : a <= .27 ? 1 : 0;
            q.roi = true; q.nut.remove(); clearTimeout(q.het);
            hoi[['kha', 'hay', 'dinh'][muc]]++; hoi.combo = muc ? hoi.combo + 1 : 0; hoi.dai = Math.max(hoi.dai, hoi.combo);
            const them = Math.round([30, 60, 100][muc] * (1 + Math.min(hoi.combo, 20) / 20)) + (q.de ? 50 : 0); hoi.diem += them;
            const fit = Math.max(.5, Math.min(1.05, Math.min(w, high()) / 480)), yeu = calm() || window.May?.yeu;
            const no = (nx, ny, opt) => sky.add(Vfx.shell(nx, ny, { from: false, floor: high(), size: fit * [.55, .85, 1.15][muc], rich: yeu ? .35 : w < 560 ? .6 : .9, ...opt }).parts);
            sound('no', { vol: [.45, .7, .95][muc], pitch: .9 + Math.random() * .2, pan: q.X / w * 1.4 - .7 });
            if (q.de) { no(q.X, q.Y, { type: 'tim' }); chu(q, `Be! Dê tặng 50 điểm`, 'dinh'); sound('bat', { pitch: 1.6 }); }
            else if (q.chu && muc) { const pop = Vfx.write(sky, q.chu, { top: .1, tall: .42, stay: 1.5 }); sound('no', { delay: pop + .001 }); chu(q, `${q.chu}! +${them}`, 'dinh'); sound('chuong', { note: 14, delay: .2 }); }
            else { no(q.X, q.Y, muc === 2 ? { type: ['cuc', 'doi', 'vong', 'lieu'][hoi.combo % 4] } : {}); chu(q, `${[lech < 0 ? 'Hơi sớm' : 'Trễ xíu', 'Hay lắm!', 'Đúng đỉnh!'][muc]} +${them}`, ['kha', 'hay', 'dinh'][muc]); }
            if (muc === 2) note(5 + Math.min(12, hoi.combo), { delay: .05, vol: .8 });
            if (hoi.combo && hoi.combo % 5 === 0) { chu({ X: w / 2, Y: high() * .62 }, `Liền ${hoi.combo} quả! Cả xóm vỗ tay`, 'dinh'); sound('votay', { vol: .7 }); Nhac.level(2); }
            $('#dh-diem').textContent = vn(hoi.diem); xongQua();
        }
        function lo(q) { // không chạm kịp thì pháo xịt nhẹ, không mất gì
            q.roi = true; q.nut.remove(); hoi.combo = 0;
            sky.add(Array.from({ length: 7 }, (_, i) => ({ hinh: 'dom', x: q.X, y: q.Y, vx: Math.cos(i) * 60, vy: Math.sin(i) * 60, g: 120, drag: 2, size: 8, to: 1, life: .5, mau: [1, .7, .4], sang: 1 })));
            chu(q, 'Xịt nhẹ', 'xit'); sound('lat', { vol: .5 }); xongQua();
        }
        function xongQua() {
            $('#dh-nhac')?.remove();
            const luot = hoi;
            if (++luot.xong === luot.d.so) luot.hen.push(later(() => { if (hoi === luot) ketDem(); }, 1600));
        }
        function dung() {
            if (!hoi) return;
            hoi.hen.forEach(clearTimeout); hoi = null;
            stage.classList.remove('dang-hoi'); $$('.dh-bang,.dh-vong,.dh-loi,.dh-nhac').forEach(n => n.remove()); rest = performance.now() + 2500;
        }
        function ketDem() {
            const { i, d, diem, dai, dinh, hay, kha } = hoi;
            const ti = (dinh + hay * .7 + kha * .35) / d.so, n = ti >= .75 ? 3 : ti >= .45 ? 2 : dinh + hay + kha >= d.so * .3 ? 1 : 0, cu = store.phao.sao[i] || 0, ky = diem > (store.phao.diem[i] || 0);
            const thuong = Math.max(0, n - cu) * 15;
            store.phao.sao[i] = Math.max(n, cu); store.phao.diem[i] = Math.max(diem, store.phao.diem[i] || 0); store.seeds += thuong; save();
            dung(); veChon();
            const tiep = i + 1 < DEM.length && store.phao.sao[i] > 0;
            khung.insertAdjacentHTML('beforeend', `<div class="dh-ket" role="status"><h2>${['Mải ngắm quá trời!', 'Xóm có nghe tiếng!', 'Cả làng trầm trồ!', 'Đẹp nhất đêm giao thừa!'][n]}</h2>
                <p class="mam-sao" role="img" aria-label="${n} trên 3 sao">${[0, 1, 2].map(k => `<span class="${k < n ? 'on' : ''}" style="--thu:${k}">★</span>`).join('')}</p>
                <p><b>${vn(diem)} điểm</b>${ky ? ' · kỷ lục mới' : ''}<br>${dinh} quả đúng đỉnh · dài nhất ${dai} quả liền${thuong ? ` · +${thuong} hạt dưa` : ''}${n ? '' : '<br>Chạm khi vòng sáng vừa khít là có sao.'}</p>
                <div class="mam-nut"><button class="btn" id="dh-lai">Chơi lại</button><button class="btn btn-gold" id="dh-tiep">${tiep ? 'Đêm tiếp' : 'Khoe cả nhà'}</button></div>
                <button type="button" class="text-button" id="dh-dong">Đóng, bắn tự do</button></div>`);
            $('#dh-lai').onclick = () => vaoDem(i);
            $('#dh-tiep').onclick = e => (tiep ? vaoDem(i + 1) : share(`Tôi canh pháo giao thừa được ${vn(diem)} điểm, ${sao(n)}. Cả nhà bắn thử coi ai hơn.`, e.currentTarget));
            $('#dh-dong').onclick = () => $('.dh-ket').remove();
            $('.dh-ket').scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
            if (n > 1) { $('#hoi-text').value ||= '2027'; const fit = calm() ? 0 : n * 3; for (let k = 0; k < fit; k++) launch(wide() * (.1 + Math.random() * .8), high() * (.1 + Math.random() * .3), { wait: k * .18, loud: .6 }); sound('votay'); }
            else sound('chuong', { note: 9 });
            for (let k = 0; k < 2 + n * 2; k++) note(4 + k * 2, { delay: k * .08 });
        }
        const phim = e => { if (hoi && (e.code === 'Space' || e.code === 'Enter') && !e.repeat) { e.preventDefault(); cham(null, null); } };
        const an = () => { if (hoi && document.hidden) { dung(); veChon(); } }; // qua ứng dụng khác thì dừng, quay lại bấm chơi lại
        document.addEventListener('keydown', phim); document.addEventListener('visibilitychange', an);
        cleanup.push(() => { document.removeEventListener('keydown', phim); document.removeEventListener('visibilitychange', an); hoi = null; stage.classList.remove('dang-hoi'); });
        veChon();
    }

    const views = { hub, nhip, baucua, loto, oanquan, dovui, nguqua, lich, phaohoa };
    const veNha = id => id === 'hub' || id === 'boclich'; // lịch bóc mở từ trang chủ, lùi là về trang chủ
    function render(id) {
        leave(); current = id;
        root.dataset.view = id;
        document.getElementById('hoi-title').textContent = id === 'hub' ? 'Hội xuân Đinh Mùi' : titleOf(id);
        document.getElementById('hoi-back').textContent = root.dataset.ve === 'do' ? 'Đồ Tết' : veNha(id) ? 'Trang chủ' : 'Các sạp khác';
        const chung = typeof Chung !== 'undefined' ? Chung : null; // bàn chung nhiều máy (chung.js)
        if (!chung?.chiem(id, stage)) { views[id](); chung?.gan(id, stage); }
        document.dispatchEvent(new CustomEvent('hoi:mo', { detail: id }));
        // Địa chỉ nhớ đang xem trò nào, để điện thoại tự tải lại (qua Zalo rồi quay về) vẫn đúng chỗ. Ra khỏi trò thì moi.js dọn.
        if (new URLSearchParams(location.search).get('hoi') !== id) history.replaceState(history.state, '', location.pathname + '?hoi=' + id);
    }
    // Cho trò lớn nằm ở tệp riêng: thêm màn mới và dùng chung hạt dưa, âm thanh, hẹn giờ.
    function add(id, title, view, banner) { extra[id] = { title, banner }; views[id] = () => view(stage); }
    const kit = {
        later, every, wait, sound, calm, today, daysTo, savePng, save, seal,
        onLeave: fn => cleanup.push(fn),
        get seeds() { return store.seeds; },
        earn(n) { store.seeds = Math.max(0, store.seeds + Math.round(n)); save(); }
    };
    function open(id = 'hub') {
        if (!views[id]) id = 'hub';
        // Bấm sạp ngay trong ngăn Đồ Tết thì nút lùi đưa về ngăn đó, không lạc sang danh sách Hội xuân.
        const tuDoTet = !root.classList.contains('active') && !!document.querySelector('#screen-home.active #tab-do[aria-selected=true]');
        App.showScreen('screen-hoi');
        // Trang đang bận quay thưởng thì App giữ nguyên màn hiện tại.
        if (!root.classList.contains('active')) return;
        root.dataset.ve = tuDoTet ? 'do' : '';
        render(id); window.scrollTo({ top: 0, behavior: 'instant' });
        const title = document.getElementById('hoi-title'); title.tabIndex = -1; title.focus({ preventScroll: true });
    }
    function init() {
        root = document.getElementById('screen-hoi'); stage = document.getElementById('hoi-stage');
        document.addEventListener('click', event => { const button = event.target.closest('[data-hoi]'); if (button) { document.querySelector('dialog[open]')?.close(); open(button.dataset.hoi); } });
        document.getElementById('hoi-back').onclick = () => { if (root.dataset.ve === 'do' || veNha(current)) App.showScreen('screen-home'); else open('hub'); };
        new MutationObserver(() => { if (!root.classList.contains('active') && current) { leave(); current = null; stage.innerHTML = ''; } }).observe(root, { attributes: true, attributeFilter: ['class'] });
        const wanted = new URLSearchParams(location.search).get('hoi');
        if (wanted && !Moi.link) open(wanted);
    }
    document.addEventListener('DOMContentLoaded', init);
    return { open, add, kit, ten: titleOf, quan: (box, net) => oanquan(box, net) };
})();

// Hâm sẵn chữ. Mỗi cỡ chữ và độ đậm, lần đầu dùng tới trình duyệt phải chuẩn bị riêng; một trò có hơn chục kiểu nên
// dồn hết vào lúc mở thì máy yếu khựng nửa giây tới một giây. Ở đây làm dần từng kiểu một lúc máy rảnh và khách đang không chạm gì.
{
    const V = 'Be Vietnam Pro', P = 'Phudu', rong = innerWidth >= 1000;
    // [phông, độ đậm, cỡ px, giãn chữ px]: các kiểu mà từ hai trò trở lên cùng dùng
    const kieu = [[P, 900, 17.6], [V, 400, 16], [V, 600, 14.72], ...(rong ? [[P, 900, 35.2, .176], [P, 900, 24.8, .124], [V, 400, 14.08], [P, 900, 48, .24]]
        : [[P, 900, 19.2, .096], [V, 600, 15.2], [V, 600, 14.08], [V, 700, 14.72], [V, 600, 16], [P, 900, 28.8, .144], [V, 400, 15.2]]),
        [V, 400, 17.28], [V, 700, 14.4], [V, 600, 17.28], [V, 600, 13.76], [V, 400, 14.4], [V, 700, 12.8], [V, 400, 14.72], [V, 700, 13.76],
        [V, 600, 15.68], [P, 900, 17.6, .088], [V, 400, 19.2], [V, 400, 14.88], [V, 700, 12.16], [V, 400, 13.44], [V, 600, 12.8]];
    const CHU = 'aăâbcdđeêghiklmnoôơpqrstuưvxy àáảãạ ằắẳẵặ ầấẩẫậ èéẻẽẹ ềếểễệ ìíỉĩị òóỏõọ ồốổỗộ ờớởỡợ ùúủũụ ừứửữự ỳýỷỹỵ ABCDĐEGHIKLMNOPQRSTUVXY 0123456789 .,:!?';
    const ranh = window.requestIdleCallback ? f => requestIdleCallback(f) : f => setTimeout(f, 120);
    const MANH = CHU.match(/.{1,9}/gu); // mỗi lát chỉ vài chữ, để không lát nào đủ dài thành một cú khựng
    let cham = 0, hop = null, manh = 0, nghi = 60;
    const ban = () => { cham = performance.now(); }, su = ['pointerdown', 'pointermove', 'scroll', 'keydown', 'touchmove'];
    const buoc = () => {
        if (!kieu.length) { hop?.remove(); su.forEach(t => removeEventListener(t, ban, true)); return; }
        // Đang chơi, đang chạm hay trang bị che thì nhường, lát nữa thử lại
        if (document.hidden || performance.now() - cham < 900 || document.querySelector('#screen-hoi.active')) { setTimeout(() => ranh(buoc), 700); return; }
        const [ho, dam, co, gian = 0] = kieu[0], phong = `${dam} ${co}px "${ho}"`;
        if (!document.fonts.check(phong, 'aạ')) { kieu.shift(); manh = 0; } else { // phông chưa tải thì bỏ qua, không tải thêm chỉ để hâm
            if (!hop) { hop = document.createElement('div'); hop.setAttribute('aria-hidden', 'true'); hop.style.cssText = 'position:fixed;left:-999px;top:0;width:300px;height:10px;visibility:hidden;pointer-events:none;contain:strict'; document.body.append(hop); }
            const p = document.createElement('p'); p.style.cssText = `font:${phong};letter-spacing:${gian || 'normal'}${gian ? 'px' : ''}`; p.textContent = MANH[manh]; hop.replaceChildren(p);
            const t = performance.now(); void p.offsetWidth;
            nghi = Math.min(400, 40 + (performance.now() - t) * 4); // máy càng yếu càng nghỉ lâu giữa hai lát
            if (++manh >= MANH.length) { manh = 0; kieu.shift(); }
        }
        setTimeout(() => ranh(buoc), nghi);
    };
    su.forEach(t => addEventListener(t, ban, { capture: true, passive: true }));
    const bat = () => setTimeout(() => ranh(buoc), 1500);
    if (document.readyState === 'complete') bat(); else addEventListener('load', bat);
}
