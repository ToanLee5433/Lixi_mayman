// Nút lùi của điện thoại (và vuốt lùi) đi ra đúng MỘT lớp: đóng hộp hay bảng đang mở, rời bàn (giữa ván thì hỏi),
// rồi về nơi đã bấm vào. Bàn đã rời, ván đã xong, màn đăng nhập đã qua thì không bao giờ hiện lại.
//
// Đây là tệp DUY NHẤT được thêm mốc lịch sử hay nghe popstate. Màn mới: dùng App.showScreen là tự có nút lùi.
// Trò phủ kín màn hình: gọi Lui.lop(khung, motBuocLui) sau khi đã gắn khung vào trang. Khung bị gỡ là lớp tự mất.
// Lịch sử trình duyệt chỉ chứa mốc giữ chỗ, mỗi lớp một mốc.
// Chrome bỏ qua mọi mốc thêm vào lúc người ta vừa lùi mà chưa chạm gì, khi đó lùi lần nữa là văng khỏi web.
// Vì vậy sau khi lùi không bao giờ thêm mốc mới, chỉ đi tới lại mốc cũ (history.go).
(() => {
    const thay = history.replaceState.bind(history);
    let o = 0;               // đang đứng ở mốc thứ mấy, 0 là mốc lúc vào trang
    let dinh = 0;            // mốc xa nhất còn đi tới được
    let dia = location.href; // địa chỉ trang đang muốn hiện, mốc cũ có thể còn giữ địa chỉ đã bỏ
    let dangNhay = 0;        // đang chờ history.go của chính mình
    let vuaLui = false;      // vừa đi trong lịch sử và chưa chạm gì thêm
    let trongLui = false, hen = false, veLai = false;
    let vet = [], cuoi = 'home'; // đường đã đi từ trang chủ tới đây
    const cuon = {};
    let rieng = [];

    history.scrollRestoration = 'manual'; // tự nhớ chỗ cuộn, để trình duyệt nhớ hộ là trang giật lung tung
    // Nơi khác sửa địa chỉ thì vẫn giữ số mốc.
    history.replaceState = (state, title, url) => { thay({ ...state, lui: o }, title, url); dia = location.href; };
    history.replaceState(history.state, '');

    const man = () => document.querySelector('.screen.active');
    const khoa = () => {
        const s = man(), id = s?.id || 'screen-home';
        return id === 'screen-home' ? 'home' : id === 'screen-hoi' ? 'hoi:' + (s.dataset.view || 'hub') : id;
    };
    // Trang nào đáng quay lại khi đã đi tiếp từ nó: danh sách lịch sử phòng, các sạp Hội xuân,
    // và trang vừa hỏi đăng nhập. Phòng chờ, ô nhập mã, thẻ mời, kết quả thì qua rồi là thôi.
    const giu = (truoc, toi) => toi === 'screen-auth' || truoc === 'screen-history' || (truoc.startsWith('hoi:') && !/^screen-(game-|result)/.test(toi));

    function theoDoi() {
        const k = khoa();
        if (k === cuoi) return;
        if (k === 'home') vet = [];
        else if (vet.includes(k)) vet.length = vet.indexOf(k) + 1;
        else if (k === 'hoi:hub') vet = [k];
        else vet = [...vet.filter(p => giu(p, k)), k];
        cuoi = k;
        const cho = veLai && cuon[k];
        veLai = false;
        if (cho) {
            const tra = () => { if (khoa() === k) window.scrollTo({ top: cho, behavior: 'instant' }); };
            tra(); requestAnimationFrame(tra);
        }
    }

    function veTrang(k) {
        if (k.startsWith('hoi:')) Hoi.open(k.slice(4));
        else App.showScreen(k === 'home' ? 'screen-home' : k);
    }

    // Đi ra khỏi trang đang xem.
    function raTrang() {
        const s = man(), cha = vet.at(-2) || 'home';
        veLai = true;
        if (/^screen-(game-|result)/.test(s.id)) return App.leaveGame();
        // Về trang chủ thì bấm đúng nút quay lại của màn, để màn tự dọn phần của nó.
        const nut = cha === 'home' && s.id !== 'screen-hoi' && s.querySelector('.back-btn,.hoi-back');
        if (nut) nut.click(); else veTrang(cha);
    }

    function hopThoai(d) {
        // Giống phím Esc: hộp nào chặn đóng thì tự lo.
        if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close();
    }

    // Những thứ nút lùi gỡ được, từ dưới lên trên. Phần tử cuối là thứ gỡ trước.
    function lop() {
        const t = vet.map(() => raTrang);
        const id = man()?.id;
        if (id === 'screen-host-create') for (let i = 1; i < (window.PhongNhanh?.step || 1); i++) t.push(() => PhongNhanh.back());
        if (id === 'screen-result' && ['payout-form', 'payout-other'].some(x => document.getElementById(x)?.offsetParent)) t.push(() => App.showPayoutStep('gate'));
        if (document.body.classList.contains('dang-to')) t.push(() => PhongTo.thoat());
        if (document.documentElement.classList.contains('dang-chieu')) t.push(() => document.querySelector('[data-tv="dong"]')?.click());
        rieng = rieng.filter(x => x.khung.isConnected);
        t.push(...rieng.map(x => x.lui));
        for (const box of document.querySelectorAll('.modal.active,.modal-overlay.active')) t.push(() => box.classList.remove('active'));
        for (const d of document.querySelectorAll('dialog[open]')) t.push(() => hopThoai(d));
        return t;
    }

    function nhay(n) {
        dangNhay = setTimeout(() => { dangNhay = 0; }, 1000);
        history.go(n);
    }

    // Cho số mốc khớp với số lớp đang mở.
    function dongBo() {
        hen = false;
        if (dangNhay) return;
        theoDoi();
        const muon = lop().length;
        if (muon < o) nhay(muon - o);
        else if (muon > o) {
            if (!vuaLui) { while (o < muon) history.pushState({ lui: ++o }, ''); dinh = o; dia = location.href; }
            else if (Math.min(muon, dinh) > o) nhay(Math.min(muon, dinh) - o);
        }
    }
    // Đợi mọi thay đổi trong cùng một lượt xong đã: đóng ván cũ mở ván mới thì không đụng lịch sử.
    const sau = () => { if (!hen) { hen = true; queueMicrotask(dongBo); } };

    addEventListener('popstate', event => {
        const moi = event.state?.lui;
        if (moi === undefined) { // link dạng #... vừa tạo một mốc mới
            o += 1; dinh = o;
            thay({ ...event.state, lui: o }, ''); dia = location.href;
            return void setTimeout(dongBo);
        }
        const cu = o;
        o = moi; vuaLui = true;
        if (location.href !== dia) thay(history.state, '', dia);
        if (dangNhay) { clearTimeout(dangNhay); dangNhay = 0; return dongBo(); }
        if (moi < cu) {
            theoDoi();
            const tren = lop().at(-1);
            if (!tren) { if (moi > 0) history.back(); return; } // không còn gì để gỡ thì để người ta đi
            trongLui = true;
            try { tren(); } finally { trongLui = false; }
        }
        setTimeout(dongBo); // hộp và màn đổi xong mới đếm lại
    });
    // Mốc cũ mang địa chỉ #... khác: địa chỉ đã được trả lại ở trên, đừng mở lại màn đã rời.
    addEventListener('hashchange', event => { if (event.newURL !== location.href) event.stopImmediatePropagation(); }, true);

    const cham = event => {
        if (!event.isTrusted || trongLui) return;
        if (event.type === 'click') veLai = !!event.target.closest?.('.back-btn,.hoi-back');
        if (vuaLui) { vuaLui = false; setTimeout(dongBo); }
    };
    for (const kieu of ['click', 'keydown']) addEventListener(kieu, cham, true);
    addEventListener('scroll', () => { cuon[khoa()] = window.scrollY; }, { passive: true });

    const xem = (node, options) => new MutationObserver(sau).observe(node, options);
    xem(document.body, { attributes: true, attributeFilter: ['class', 'data-screen'], childList: true });
    xem(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(sau).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open', 'data-view'] });
    for (const id of ['screen-result', 'screen-host-create']) new MutationObserver(sau).observe(document.getElementById(id), { subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
    for (const box of document.querySelectorAll('.modal,.modal-overlay')) xem(box, { attributes: true, attributeFilter: ['class'] });

    window.Lui = {
        /** Đăng ký một lớp phủ. motBuocLui() lùi một bước trong lớp đó: đóng bảng, hỏi rời bàn, hay đóng hẳn. */
        lop(khung, motBuocLui) {
            rieng.push({ khung, lui: motBuocLui });
            if (khung.parentNode !== document.body) xem(khung.parentNode, { childList: true });
            sau();
        }
    };
    sau();
})();
