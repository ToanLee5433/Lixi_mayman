// Trợ lý Dê Lộc: khung chat có chú dê 3D, trò chuyện bằng chữ hoặc giọng nói, và nghe lệnh để mở mọi mục trên web.
// Việc làm được chỉ nằm trong TroLyLenh.VIEC (troly-lenh.js). AI chỉ được đề nghị, người dùng bấm mới chạy.
// Không đọc, không điền, không gửi số tài khoản; không chuyển tiền. Micro chỉ bật khi người dùng bấm.
const TroLy = (() => {
    const { VIEC, hieu, dongY, fold, nhacToi } = TroLyLenh;
    const make = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const button = (text, cls, onclick) => { const node = make('button', cls, text); node.type = 'button'; node.onclick = onclick; return node; };
    const doc = k => { try { return localStorage.getItem(k); } catch { return null; } };
    const ghi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* máy chặn lưu trữ */ } };
    const calm = () => (typeof Motion !== 'undefined' && Motion.reduced);
    const sound = type => { if (typeof Sound !== 'undefined') Sound.play(type); };
    const chon = list => list[Math.floor(Math.random() * list.length)];
    const sach = s => typeof s === 'string' ? s.replace(/[\u0000-\u0009\u000b-\u001f\u202a-\u202e*_#`]/g, '').trim().slice(0, 600) : '';

    let dialog, el = {}, pending = null, luot = 0, voiceOn = doc('lixi-troly-tieng') !== 'tat', bao = false;
    const lich = [];
    let choGhi = ''; // câu người dùng đang chờ ghép với lời đáp để nhớ
    // Nhớ cả lượt Dê tự đáp trên máy, để câu nói tiếp ("cái đó", "ngắn hơn") AI vẫn hiểu.
    function ghiLich(chu) {
        if (!choGhi) return;
        lich.push({ vai: 'user', chu: choGhi }, { vai: 'model', chu: String(chu).slice(0, 400) });
        lich.splice(0, lich.length - 8);
        choGhi = '';
    }
    let vuaNhac = '', loiCuoi = null, cauDo = null; // việc vừa nhắc, lời Dê vừa nói, câu đố đang chờ đáp
    let tocDoc = Number(doc('lixi-troly-toc')) || 1;

    // ---------- Chú dê ----------
    let de = null, dangDung = null, trang = 'cho', hetTrang = 0;
    const epBaChieu = () => doc('lixi-troly-3d') === 'ep'; // chỉ dùng khi chạy thử
    function mucMay() {
        // Đang có cảnh 3D khác trên màn (đang chơi) thì không dựng thêm, kẻo trò bị giật.
        if ([...document.querySelectorAll('canvas[data-engine]')].some(c => !dialog.contains(c) && c.getClientRects().length)) return 'hinh';
        if (window.May?.yeu || (typeof App !== 'undefined' && App.lite) || navigator.connection?.saveData || navigator.deviceMemory <= 1) return 'hinh';
        return navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 ? 'nhe' : 'day';
    }
    function trangThai(ten, ms) {
        trang = ten; clearTimeout(hetTrang);
        if (!dialog) return;
        el.san.dataset.trang = ten;
        de?.trangThai(ten);
        el.chu.textContent = { nghe: 'Dê đang nghe… bấm micro lần nữa để thôi', nghi: 'Dê đang nghĩ…' }[ten] || '';
        if (ms) hetTrang = setTimeout(() => trangThai('cho'), ms);
    }
    function thoiDe() { de?.huy(); de = null; el.san?.classList.remove('co-3d'); el.san?.querySelector('canvas')?.remove(); }
    function dungHinh() {
        const muc = mucMay();
        if (muc === 'hinh') return thoiDe();
        if (de) return de.dung(false);
        if (dangDung) return;
        const canvas = make('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        el.san.prepend(canvas);
        // Khung chat hiện ra trước, chú dê 3D tới sau.
        let boDi = false;
        dangDung = new Promise(xong => setTimeout(xong, 250))
            .then(() => import('./troly-de.js?v=viec1'))
            .then(m => m.dungDe(canvas, { nhe: muc === 'nhe', tinh: calm(), ep: epBaChieu(), onYeu: thoiDe }))
            .then(d => {
                if (!dialog.open || !canvas.isConnected) { boDi = true; d.huy(); canvas.remove(); return; }
                de = d; el.san.classList.add('co-3d'); d.trangThai(trang);
            })
            .catch(e => { console.warn('tl3d', e); canvas.remove(); }) // máy không vẽ được 3D hay mất mạng: giữ hình vẽ sẵn
            // Đóng rồi mở lại trong lúc đang dựng thì dựng lại cho khung mới.
            .finally(() => { dangDung = null; if (boDi && dialog.open) dungHinh(); });
    }

    // ---------- Giọng đọc ----------
    const synth = window.speechSynthesis;
    let dangDoc = 0, moKhoa = false;
    function ngungDoc() { dangDoc++; Giong.ngung(); if (trang === 'noi') trangThai('cho'); }
    // iPhone chỉ cho đọc sau một lần chạm, nên mở khoá ngay lúc người dùng bấm.
    function moGiong() { if (moKhoa || !synth || !voiceOn) return; moKhoa = true; try { synth.speak(new SpeechSynthesisUtterance('')); } catch { /* máy không có giọng */ } }
    function docTo(text) {
        ngungDoc();
        const lau = Math.min(9000, 600 + text.length * 55);
        if (!voiceOn) return trangThai('noi', lau);
        const toi = ++dangDoc, het = () => { if (toi === dangDoc) trangThai('cho'); };
        trangThai('noi', text.length * 110 + 4000); // phòng khi máy không báo đọc xong
        // Chuyện cười, câu đố đã thu sẵn thì Dê kể bằng giọng thu, có nhịp trước câu chốt.
        const nhip = typeof tocDoc === 'number' ? tocDoc : 1; // người dùng bảo Dê nói chậm lại hay nhanh lên
        if (Giong.cau('de', text, { nhip, luon: true, cham: 4000, moi: () => de?.phatAm(), xong: het })) return;
        // Sự tích, công thức, lời chúc trong tư liệu: giọng Dê thu theo từng câu.
        const manh = typeof TuLieuTet !== 'undefined' && TuLieuTet.manh(text);
        if (manh && Giong.cau('tet', manh, { dan: true, nhip, luon: true, cham: 4000, moi: () => de?.phatAm(), xong: het })) return;
        // Giọng đọc trên mạng thì chữ đi qua hãng trình duyệt: lời có số hay thư riêng thì chỉ dùng giọng trong máy.
        const rieng = AiMay.riengTu(text);
        if (Giong.noi(text, { cao: 1.15, nhanh: 1.04 * nhip, rieng, tu: () => de?.phatAm(), xong: het })) return;
        const { v, coDs } = Giong.giongViet();
        if (!bao && synth && coDs && !v) { bao = true; ghiChu('Máy này chưa có giọng đọc tiếng Việt nên Dê chỉ nhép miệng và viết chữ.'); }
        trangThai('noi', lau);
    }

    // ---------- Khung ----------
    const icon = d => '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    const ICON = {
        mic: icon('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
        dung: icon('<rect x="7" y="7" width="10" height="10" rx="2"/>'),
        loa: icon('<path d="M4 9v6h4l5 4V5L8 9H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
        cam: icon('<path d="M4 9v6h4l5 4V5L8 9H4zM17 9l5 6M22 9l-5 6"/>'),
        dong: icon('<path d="M6 6l12 12M6 18 18 6"/>'),
        gui: icon('<path d="M4 12 20 4l-5 16-3.5-6.5L4 12z"/>')
    };
    function build() {
        if (dialog) return;
        dialog = make('dialog', 'tl-hop');
        dialog.id = 'tl-hop';
        dialog.setAttribute('aria-label', 'Trợ lý Dê Lộc');
        // Chỉ có nhãn cố định trong khối này. Lời người dùng và lời AI luôn đi qua textContent.
        dialog.innerHTML = `
            <div class="tl-san" data-trang="cho">
                <img class="tl-anh" src="art/3d/dau-vui.webp?v=gam1" width="300" height="267" alt="">
                <p class="tl-chu" role="status"></p>
                <h2 tabindex="-1" autofocus>Dê Lộc</h2>
                <button type="button" class="tl-tron" data-tl="tieng"></button>
                <button type="button" class="tl-tron" data-tl="dong" aria-label="Đóng">${ICON.dong}</button>
            </div>
            <div class="tl-loi" role="log" aria-live="polite" tabindex="0" aria-label="Lời trò chuyện"></div>
            <div class="tl-goi" role="group" aria-label="Câu gợi ý"></div>
            <form class="tl-hoi">
                <button type="button" class="tl-mic" data-tl="mic" aria-pressed="false" aria-label="Nói cho Dê nghe">${ICON.mic}</button>
                <input class="input-field" maxlength="160" autocomplete="off" enterkeyhint="send" aria-label="Nhắn cho Dê Lộc" placeholder="Nhắn cho Dê…">
                <button class="tl-gui" aria-label="Gửi">${ICON.gui}</button>
            </form>
            <p class="tl-nho">Chữ và giọng bạn có thể được gửi tới dịch vụ AI, dịch vụ nghe của trình duyệt. Đừng đọc số tài khoản, mật khẩu.</p>`;
        document.body.append(dialog);
        const q = s => dialog.querySelector(s);
        el = { san: q('.tl-san'), chu: q('.tl-chu'), loi: q('.tl-loi'), goi: q('.tl-goi'), form: q('form'), cau: q('input'), mic: q('[data-tl=mic]'), tieng: q('[data-tl=tieng]') };
        nutTieng();
        q('[data-tl=dong]').onclick = () => dialog.close();
        el.tieng.onclick = () => { datTieng(!voiceOn); };
        el.mic.onclick = () => { moGiong(); AiMay.chuanBi(); nghe(); };
        el.cau.addEventListener('input', () => AiMay.chuanBi());
        el.form.onsubmit = e => {
            e.preventDefault();
            const text = el.cau.value.trim();
            if (!text) return el.cau.focus();
            el.cau.value = ''; moGiong(); hoi(text);
        };
        // Sự kiện đóng tới trễ: nếu khung đã mở lại rồi thì không dọn nữa.
        dialog.addEventListener('close', () => { if (dialog.open) return; ngungDoc(); ngungNghe(true); pending = null; luot++; thoiDe(); trangThai('cho'); });
        dialog.addEventListener('click', e => {
            const r = dialog.getBoundingClientRect();
            if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
        });
        document.addEventListener('visibilitychange', () => { if (document.hidden) { ngungDoc(); ngungNghe(true); de?.dung(true); } else if (dialog.open) de?.dung(false); });
        goiY(['Chơi gì cho vui?', 'Kể chuyện cười', 'Mở Tiến lên', 'Đố mình một câu', 'Cách chơi Bầu cua', 'Chúc Tết ông bà', 'Cô hỏi bao giờ cưới', 'Tạo phòng lì xì']);
        bong('de', 'Be! Dê Lộc trực Tết đây. Bấm micro rồi bảo “mở Tiến lên”, “tạo phòng”, “chỉ cách chơi lô tô”, hay tám chuyện gì cũng được.');
    }
    function nutTieng() {
        el.tieng.innerHTML = voiceOn ? ICON.loa : ICON.cam;
        el.tieng.setAttribute('aria-pressed', String(voiceOn));
        el.tieng.setAttribute('aria-label', voiceOn ? 'Tắt giọng Dê' : 'Bật giọng Dê');
    }
    function datTieng(bat) { voiceOn = bat; ghi('lixi-troly-tieng', bat ? 'bat' : 'tat'); if (!bat) ngungDoc(); if (el.tieng) nutTieng(); }
    function goiY(list) { el.goi.replaceChildren(...list.map(t => button(t, 'tl-chip', () => { moGiong(); hoi(t); }))); }
    function bong(cls, text) {
        const node = make('p', 'tl-bong tl-' + cls, text);
        el.loi.append(node);
        while (el.loi.childElementCount > 40) el.loi.firstElementChild.remove();
        el.loi.scrollTop = el.loi.scrollHeight;
        return node;
    }
    const ghiChu = text => bong('ghichu', text);
    /** Dê nói: hiện chữ, đọc to, kèm nút việc làm nếu có. */
    function noi(text, nut = [], { im = false } = {}) {
        el.loi.querySelectorAll('.tl-viec').forEach(n => n.remove());
        loiCuoi = { text, nut };
        ghiLich(text);
        const loi = bong('de', text);
        if (nut.length) { const row = make('div', 'tl-viec'); row.append(...nut); el.loi.append(row); el.loi.scrollTop = el.loi.scrollHeight; }
        // Lời dài hơn khung thì đứng ở đầu câu để đọc từ đầu, đừng nhảy xuống cuối.
        const dauCau = loi.getBoundingClientRect().top - el.loi.getBoundingClientRect().top + el.loi.scrollTop - 8;
        if (dauCau < el.loi.scrollTop) el.loi.scrollTop = dauCau;
        if (!im) docTo(text);
    }

    function open() {
        if (typeof Hoi === 'undefined' || typeof App === 'undefined') return;
        build();
        document.querySelectorAll('dialog[open]').forEach(d => { if (d !== dialog) d.close(); });
        an();
        if (!dialog.open) dialog.showModal();
        synth?.getVoices(); // vài trình duyệt nạp danh sách giọng sau lần gọi đầu
        dungHinh();
        if (matchMedia('(hover:hover) and (pointer:fine)').matches) el.cau.focus();
    }

    // ---------- Làm việc trên web ----------
    const man = () => document.querySelector('.screen.active');
    const manHoi = () => man()?.id === 'screen-hoi' ? man().dataset.view || 'hub' : '';
    const dangDo = () => /^screen-(game-|result|host-create|host-dashboard)/.test(man()?.id || '') || !['', 'hub'].includes(manHoi());
    function chay(id, ma) {
        const v = VIEC[id];
        if (v.home) App.showScreen('screen-home');
        if (v.hoi) Hoi.open(v.hoi);
        else if (v.tet) Tet.open(v.tet);
        else if (v.deloc) DeLoc.open(v.deloc);
        else document.querySelector(v.bam)?.click();
        if (ma) { const o = document.getElementById('player-room-code'); if (o) { o.value = ma; o.dispatchEvent(new Event('input', { bubbles: true })); } }
    }
    function moViec(id, { ma = '', chacRoi = false } = {}) {
        const v = VIEC[id];
        if (!v) return;
        vuaNhac = id;
        const lam = () => {
            pending = null;
            ghiLich('Dê mở ' + v.ten + ' cho bạn.');
            bong('de', chon(['Đi liền nha!', 'Dê dắt đi ngay!', 'Lên đường, be!']));
            trangThai('vui');
            const toi = ++luot, giong = voiceOn;
            setTimeout(() => {
                if (toi !== luot || !dialog.open) return;
                dialog.close();
                chay(id, ma);
                if (!v.deloc && !v.tet) thongBao(id, ma);
                if (giong) docNgoai('Tới ' + v.ten + ' rồi nè!');
            }, calm() ? 150 : 750);
        };
        const hoiLai = (v.hoiLai || dangDo() || ma) && !chacRoi;
        if (!hoiLai) return lam();
        pending = { lam };
        noi(ma ? 'Dê điền mã ' + ma + ' vào ô Vào phòng nha? Vào hay không là bạn bấm.'
            : v.hoiLai ? 'Dê mở mục ' + v.ten + ' cho bạn nha? Tạo hay gửi gì vẫn là tự tay bạn bấm.'
                : 'Bạn đang dở màn này đó. Vẫn qua ' + v.ten + ' chứ?',
            [button('Đi luôn', 'btn btn-sm btn-red', lam), button('Thôi', 'btn btn-sm', () => { pending = null; noi('Ừ thì thôi, Dê ngồi đây gặm mứt chờ.'); })]);
    }
    // Gọi lúc khung Dê vừa đóng: sự kiện đóng tới trễ và cắt tiếng đang đọc, nên đợi nó qua rồi mới nói.
    function docNgoai(text) { setTimeout(() => { if (!Giong.cau('de', text, { luon: true, cham: 4000 })) Giong.noi(text, { cao: 1.15 }); }, 60); }

    // Viên nhỏ sau khi Dê đã mở giúp: xem cách chơi hoặc gọi Dê tiếp.
    let vien, hetVien = 0;
    function an() { clearTimeout(hetVien); vien?.remove(); vien = null; }
    function thongBao(id, ma) {
        an();
        const v = VIEC[id];
        vien = make('div', 'tl-vien'); vien.setAttribute('role', 'status');
        const dau = make('img'); dau.src = 'art/3d/dau-vui.webp?v=gam1'; dau.alt = ''; dau.width = 38; dau.height = 34;
        const nut = make('div', 'tl-vien-nut');
        if (v.cach) nut.append(button('Cách chơi', 'btn btn-sm', () => { open(); chiCach(id); }));
        nut.append(button('Gọi Dê', 'btn btn-sm btn-red', open));
        vien.append(dau, make('span', '', ma ? 'Mã đã điền, nhập tên rồi bấm Vào phòng.' : v.ten + ' đây nè!'), nut);
        document.body.append(vien);
        hetVien = setTimeout(an, 7000);
    }
    function chiCach(id) {
        const v = VIEC[id], nut = [];
        vuaNhac = id;
        if (!v.cach) return noi(v.ten + ' mở ra là biết liền à. Dê dắt tới nha?', [button('Mở ' + v.ten, 'btn btn-sm btn-red', () => moViec(id))]);
        if (typeof HuongDan !== 'undefined' && HuongDan.co(id)) nut.push(button('Xem bằng hình', 'btn btn-sm btn-gold', () => { dialog.close(); HuongDan.mo(id); }));
        if (manHoi() !== id) nut.push(button('Mở ' + v.ten, 'btn btn-sm btn-red', () => moViec(id)));
        noi(v.cach, nut);
    }

    // ---------- Chuyện cười, câu đố: viết sẵn, chỉ tải khi hỏi tới ----------
    let kho = null;
    const napChuyen = () => kho ||= new Promise((ok, loi) => {
        const s = make('script'); s.src = 'troly-chuyen.js?v=1';
        s.onload = () => ok(TroLyChuyen);
        s.onerror = () => { s.remove(); kho = null; loi(new Error('chua tai duoc')); };
        document.head.append(s);
    });
    // Lần đầu bắt đầu ở chỗ bất kỳ, sau đó đi tiếp: hết vòng mới gặp lại.
    function luanPhien(ten, so) {
        const khoa = 'lixi-troly-' + ten, cu = doc(khoa), i = (cu === null ? Math.floor(Math.random() * so) : Number(cu) || 0) % so;
        ghi(khoa, String((i + 1) % so));
        return i;
    }
    const nutTiep = () => [button('Kể tiếp', 'btn btn-sm', () => { moGiong(); hoi('Kể chuyện cười'); }), button('Đố mình', 'btn btn-sm btn-gold', () => { moGiong(); hoi('Đố mình một câu'); })];
    async function keChuyen(loai) {
        const toi = ++luot;
        let c;
        try { c = await napChuyen(); } catch { return noi('Mạng yếu quá nên Dê chưa lấy được sổ chuyện. Bạn hỏi lại sau chút nha.'); }
        if (toi !== luot || !dialog.open) return;
        if (loai === 'chuyen') { trangThai('vui'); return noi(c.truyen[luanPhien('truyen', c.truyen.length)], nutTiep()); }
        const [hoiDo, dap, giai] = c.do[luanPhien('do', c.do.length)];
        cauDo = { dap, giai, sai: 0 };
        noi(hoiDo, [button('Chịu thua', 'btn btn-sm', () => { moGiong(); hoi('Chịu thua'); })]);
    }
    // Đáp án: bỏ chữ đệm ("là con dê" = "dê") rồi so.
    const BO = new Set('da la con cai qua trai hoa banh hat cay chac phai do day a nhe nha'.split(' '));
    const gon = s => fold(s).split(' ').filter(w => !BO.has(w)).join(' ');
    /** Trả true nếu câu này là lời đáp câu đố (đúng, sai hay chịu). */
    function dapDo(text) {
        const x = gon(text), dung = cauDo.dap.map(gon).some(k => k === x || (k.includes(' ') && (' ' + x + ' ').includes(' ' + k + ' ')));
        const chiu = /\b(khong biet|ko biet|hong biet|chiu|dau hang|bo cuoc|dap an|goi y di)\b/.test(fold(text));
        if (!dung && !chiu) {
            if (hieu(text, vuaNhac) || fold(text).split(' ').length > 6) { cauDo = null; return false; }
            if (!cauDo.sai++) { noi('Chưa trúng. Đoán lần nữa đi, hoặc nói “chịu” là Dê bật mí.'); return true; }
        }
        const { giai } = cauDo; cauDo = null;
        if (dung) trangThai('vui');
        noi((dung ? 'Trúng phóc! ' : 'Đáp án đây: ') + giai, [button('Đố câu nữa', 'btn btn-sm btn-gold', () => { moGiong(); hoi('Đố mình một câu'); }), button('Kể chuyện cười', 'btn btn-sm', () => { moGiong(); hoi('Kể chuyện cười'); })]);
        return true;
    }

    // Nói tới trò đang mở trên màn trước, rồi mới tới việc vừa nhắc.
    const dangNhac = () => VIEC[manHoi()] ? manHoi() : vuaNhac;

    // ---------- Trò chuyện ----------
    function khanCap(tra) {
        const goi = tra.calls?.map(n => { const a = make('a', 'btn btn-sm btn-red', n === '0963061414' ? 'Gọi Ngày Mai 096 306 1414' : 'Gọi ' + n); a.href = 'tel:' + n; return a; }) || [];
        choGhi = ''; // chuyện khẩn cấp không đưa vào lịch sử gửi AI
        ngungDoc(); noi(tra.text, goi, { im: true });
    }
    function traMay(tra, them = '') {
        const nut = [];
        if (tra.draft && ['wish', 'couplet'].includes(tra.draft.kind)) nut.push(button('Đưa vào thiệp', 'btn btn-sm', () => { dialog.close(); const who = TetAI.recipient(tra.draft); if (who) document.getElementById('card-recipient').value = who; document.getElementById('card-message').value = tra.draft.text; Tet.open('card'); }));
        if (tra.open) nut.push(button({ hohang: 'Vào phòng tập', chiso: 'Xem Chỉ số Tết', ve: 'Làm vè luôn' }[tra.open], 'btn btn-sm', () => { dialog.close(); DeLoc.open(tra.open); }));
        noi(tra.text + them, nut);
    }
    async function hoi(text) {
        bong('ban', text);
        ngungDoc();
        choGhi = '';
        const an = typeof An !== 'undefined' && !DeLocBrain.serious(text) && An.de(text); if (an) return noi(an.loi, an.nut);
        choGhi = AiMay.riengTu(text) ? '' : text.slice(0, 600);
        // Đang chờ "đi luôn hay thôi"
        if (pending) {
            const y = dongY(text), cho = pending;
            if (y === true) return cho.lam();
            pending = null;
            if (y === false) return noi('Ừ thì thôi, Dê ngồi đây gặm mứt chờ.');
        }
        const nguy = DeLocBrain.serious(text);
        if (nguy) return khanCap(nguy);
        if (cauDo && dapDo(text)) return;
        const l = hieu(text, dangNhac());
        if (l) {
            cauDo = null;
            if (l.loai === 'mo') return moViec(l.id, { ma: l.ma });
            if (l.loai === 'chi') return chiCach(l.id);
            if (l.loai === 'tien') return noi('Tiền nong thì Dê xin đứng ngoài nha: web không chuyển tiền, Dê cũng không đọc hay điền số tài khoản. Lì xì là chủ phòng tự tay trao, vừa trao vừa cười mới đúng Tết.');
            if (l.loai === 'im') return trangThai('cho');
            if (l.loai === 'tat-tieng') { datTieng(false); return noi('Rồi, Dê nói bằng chữ thôi.'); }
            if (l.loai === 'bat-tieng') { datTieng(true); moGiong(); return noi('Be! Dê có tiếng lại rồi đây.'); }
            if (l.loai === 'giup') return noi('Dê mở trò, tạo phòng, dẫn tới mục bạn cần, chỉ cách chơi, soạn lời chúc và tám chuyện Tết. Tiền và mật khẩu thì Dê không đụng.', ['tienlen', 'taophong', 'thiep'].map(id => button('Mở ' + VIEC[id].ten, 'btn btn-sm', () => moViec(id))));
            if (l.loai === 'goi-y') {
                vuaNhac = l.ids[0];
                const loi = l.doan ? 'Dê đoán bạn muốn cái này, bấm là tới liền.' : l.nguoi === 1 ? 'Một mình thì mấy món này vui nè.' : l.nguoi ? 'Có ' + l.nguoi + ' người thì mấy trò này vừa bàn nè.'
                    : 'Đông người thì Nổ Như Pháo cho rôm rả, hai ba người thì làm ván Tiến lên, một mình thì chạy trốn mẹ trong Mẹ đếm tới ba. Chọn đi bạn!';
                // Tên trò nằm trên nút, nhớ kèm để câu "cái đầu tiên" còn có nghĩa.
                ghiLich(loi + ' Gồm: ' + l.ids.map(id => VIEC[id].ten).join(', ') + '.');
                return noi(loi, l.ids.map(id => button(VIEC[id].ten, 'btn btn-sm', () => moViec(id))));
            }
            if (l.loai === 'chuyen' || l.loai === 'do') return keChuyen(l.loai);
            if (l.loai === 'ngay' && typeof LichCore !== 'undefined') {
                const iso = LichCore.sang(), am = LichCore.amLich(iso), [nam, thang, ngay] = iso.split('-').map(Number);
                const con = LichCore.cach(iso, LichCore.TET);
                return noi('Hôm nay ' + ['Chủ nhật', 'thứ Hai', 'thứ Ba', 'thứ Tư', 'thứ Năm', 'thứ Sáu', 'thứ Bảy'][LichCore.thu(iso)] + ' ngày ' + ngay + ' tháng ' + thang + ' năm ' + nam +
                    ', âm lịch là ' + (am.ngay <= 10 ? 'mùng ' : 'ngày ') + am.ngay + ' tháng ' + ({ 1: 'Giêng', 11: 'Một', 12: 'Chạp' }[am.thang] || am.thang) + (am.nhuan ? ' nhuận' : '') +
                    ', năm ' + LichCore.canChiNam(am.nam) + '.' + (con > 0 ? ' Còn ' + con + ' ngày nữa là mùng Một Tết.' : ''),
                    [button('Xem Lịch Tết', 'btn btn-sm btn-red', () => moViec('lich'))]);
            }
            if (l.loai === 'lap') return loiCuoi ? noi(loiCuoi.text, loiCuoi.nut) : noi('Dê đã nói gì đâu mà nhắc lại.');
            if (l.loai === 'cham' || l.loai === 'nhanh') {
                tocDoc = Math.round(Math.min(1.4, Math.max(.7, tocDoc + (l.loai === 'cham' ? -.2 : .2))) * 100) / 100;
                ghi('lixi-troly-toc', String(tocDoc));
                return noi(l.loai === 'cham' ? 'Rồi, Dê nói chậm lại cho dễ nghe nha.' : 'Rồi, Dê nói lẹ lên đây.');
            }
            if (l.loai === 'nhac') {
                const nut = document.getElementById('musicToggle');
                if (nut && (nut.getAttribute('aria-pressed') === 'true') !== l.bat) nut.click();
                return noi(l.bat ? 'Nhạc Tết lên nào!' : 'Tắt nhạc rồi nha.', [], { im: l.bat });
            }
            if (l.loai === 'dong') {
                const toi = ++luot;
                noi('Be! Dê đi gặm mứt đây, cần thì gọi nha.');
                return setTimeout(() => { if (toi === luot) dialog.close(); }, voiceOn ? 1800 : 700);
            }
        }
        // "Chỉ cách chơi" không nói tên: là trò đang mở trên màn.
        if (/\b(cach choi|choi sao|choi the nao|choi kieu gi|luat)\b/.test(fold(text)) && VIEC[manHoi()]) return chiCach(manHoi());
        const may = DeLocBrain.answer(text), toi = ++luot, hoiAi = text.slice(0, 600);
        if (may.serious) return khanCap(may);
        if (may.chac || !AiMay.bat() || AiMay.riengTu(text)) return traMay(may);
        trangThai('nghi');
        // Ba chấm nhảy hiện ngay lúc gửi; chữ về tới đâu thì có con trỏ nháy tới đó.
        const cham = bong('de tl-cho', '');
        cham.append(make('i'), make('i'), make('i'));
        cham.setAttribute('aria-label', 'Dê đang nghĩ');
        // Đợi hơi lâu thì Dê lên tiếng trước cho đỡ im (chỉ hiện chữ, không đọc).
        const dem = [[1200, chon(['Để Dê nghĩ cái đã…', 'Hừm, Dê đang nhai câu này…', 'Chờ Dê một nhịp nha…'])], [4500, 'Đường mạng hơi đông, Dê sắp nói xong rồi nè…']]
            .map(([ms, chu]) => setTimeout(() => { cham.classList.add('tl-dem'); cham.removeAttribute('aria-label'); cham.textContent = chu; el.loi.scrollTop = el.loi.scrollHeight; }, ms));
        const thoiDem = () => dem.forEach(clearTimeout);
        // Mục đang được nhắc, đang mở hay vừa nói tới: máy chủ chỉ chép luật của những mục này vào lời dặn.
        const ve = [...new Set([...nhacToi(text), manHoi(), vuaNhac])].filter(id => Object.hasOwn(VIEC, id)).slice(0, 3);
        const ai = await AiMay.hoi('de', [...lich, { vai: 'user', chu: hoiAi }], { troLy: true, ve }, undefined, dan => {
            const t = sach(dan);
            if (!t || toi !== luot || !dialog.open) return;
            // Chữ hiện dần trong bong bóng chờ; xong mới đọc thành tiếng cả câu.
            thoiDem();
            cham.classList.remove('tl-cho', 'tl-dem');
            cham.classList.add('tl-viet');
            cham.removeAttribute('aria-label');
            cham.textContent = t;
            el.loi.scrollTop = el.loi.scrollHeight;
        });
        thoiDem();
        cham.remove();
        if (toi !== luot || !dialog.open) return; // đã hỏi câu khác hoặc đã đóng
        if (ai?.khanCap) return khanCap(DeLocBrain.serious('muốn tự tử'));
        const chu = sach(ai?.traLoi);
        if (!chu) {
            choGhi = '';
            // Hết phần miễn phí trong ngày (làm mới lúc 7 giờ sáng giờ Việt Nam): nói thật, và chỉ việc Dê vẫn làm được.
            if (AiMay.hetHan()) return noi((may.unsure ? 'Hôm nay Dê trò chuyện nhiều quá nên đang nghỉ, khoảng 7 giờ sáng mai khoẻ lại.' : may.text) + ' Chuyện cười, câu đố, mở trò thì Dê vẫn làm được nha.', nutTiep());
            return traMay(may, navigator.onLine === false ? ' (Đang mất mạng nên Dê đáp tạm.)' : ' (Dê đang khản giọng nên đáp tạm; bảo mở trò thì Dê vẫn làm được nha.)');
        }
        if (Object.hasOwn(VIEC, ai.lenh)) vuaNhac = ai.lenh;
        const nut = Object.hasOwn(VIEC, ai.lenh) ? [button('Mở ' + VIEC[ai.lenh].ten, 'btn btn-sm btn-red', () => moViec(ai.lenh))] : [];
        noi(chu, nut);
    }

    // ---------- Nghe ----------
    const Nghe = window.SpeechRecognition || window.webkitSpeechRecognition;
    let may = null, ghiAm = null, boNghe = false;
    const trongApp = /Zalo|FBAN|FBAV|Instagram|Line\//i.test(navigator.userAgent);
    function nutMic(bat) {
        el.mic.setAttribute('aria-pressed', String(bat));
        el.mic.setAttribute('aria-label', bat ? 'Thôi nghe' : 'Nói cho Dê nghe');
        el.mic.innerHTML = bat ? ICON.dung : ICON.mic;
    }
    function hetNghe() { may = null; nutMic(false); if (trang === 'nghe') trangThai('cho'); }
    function ngungNghe(boLuon) {
        if (may) { const m = may; if (boLuon) { m.onresult = m.onend = m.onerror = null; m.abort(); hetNghe(); } else m.stop(); }
        if (ghiAm) { if (boLuon) ghiAm.bo = true; if (ghiAm.may.state !== 'inactive') ghiAm.may.stop(); }
    }
    const khongNghe = () => noi(trongApp ? 'Trình duyệt trong ứng dụng này chưa cho Dê nghe. Bạn mở web bằng Chrome hoặc Safari, hay bấm micro trên bàn phím để đọc thành chữ nha.' : 'Máy này chưa cho Dê nghe. Bạn bấm nút micro trên bàn phím để đọc thành chữ, hoặc gõ cho Dê cũng được.');
    const chanMic = () => noi('Dê chưa được phép dùng micro. Bạn mở quyền Micro cho trang này trong cài đặt trình duyệt rồi bấm lại nha.');
    // Máy đoán vài cách nghe: ưu tiên cách ra đúng câu đang chờ, rồi cách ra đúng tên trò.
    function chonNghe(ds) {
        const l = t => hieu(t, dangNhac());
        return (pending && ds.find(t => dongY(t) !== null)) || (cauDo && ds.find(t => cauDo.dap.map(gon).includes(gon(t)))) ||
            ds.find(t => ['mo', 'chi'].includes(l(t)?.loai)) || ds.find(l) || ds[0];
    }
    function nghe() {
        if (may || ghiAm) return ngungNghe(false);
        ngungDoc();
        if (!Nghe || boNghe) return thuGiong();
        const m = new Nghe(); let chot = '';
        m.lang = 'vi-VN'; m.interimResults = true; m.maxAlternatives = 5;
        m.onresult = e => {
            let tam = ''; chot = '';
            for (const r of e.results) {
                if (!r.isFinal) { tam += r[0].transcript; continue; }
                chot += chonNghe([...r].map(a => a.transcript));
            }
            el.cau.value = chot || tam;
        };
        m.onerror = e => {
            if (e.error === 'not-allowed') chanMic();
            else if (e.error === 'no-speech') noi('Dê chưa nghe thấy gì. Bấm micro rồi nói to hơn chút nha.');
            else if (e.error !== 'aborted') { boNghe = true; noi('Máy nghe của trình duyệt đang trục trặc. Bạn bấm micro lần nữa để Dê thử cách khác.'); }
        };
        m.onend = () => { hetNghe(); el.cau.value = ''; if (chot.trim()) hoi(chot.trim().slice(0, 160)); };
        try { m.start(); may = m; nutMic(true); trangThai('nghe'); }
        catch { boNghe = true; thuGiong(); }
    }
    // Trình duyệt không tự nghe được: ghi âm ngắn rồi nhờ máy chủ chép thành chữ.
    async function thuGiong() {
        if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder || !AiMay.bat()) return khongNghe();
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        catch { return chanMic(); }
        const thoi = () => stream.getTracks().forEach(t => t.stop());
        if (!dialog.open || ghiAm) return thoi();
        const rec = new MediaRecorder(stream), manh = [], phien = { may: rec, bo: false };
        rec.ondataavailable = e => manh.push(e.data);
        rec.onstop = async () => {
            clearTimeout(phien.het); thoi(); ghiAm = null; nutMic(false); trangThai('cho');
            if (phien.bo || !manh.length) return;
            trangThai('nghi');
            const toi = ++luot, chu = await AiMay.nghe(new Blob(manh, { type: rec.mimeType }));
            if (toi !== luot || !dialog.open) return;
            trangThai('cho');
            if (chu === null) return khongNghe();
            // Đoạn ồn hay quá ngắn, máy chép hay bịa câu quảng cáo kênh video
            if (!chu || /subscribe|đăng k[ýí] kênh|ghiền mì gõ|video hấp dẫn/i.test(chu)) return noi('Dê chưa nghe rõ, bạn nói lại nha.');
            hoi(chu.slice(0, 160));
        };
        ghiAm = phien; rec.start(); nutMic(true); trangThai('nghe');
        phien.het = setTimeout(() => ngungNghe(false), 8000);
    }

    return { open, hoi: text => { open(); hoi(text); } };
})();
