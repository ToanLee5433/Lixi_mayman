// Xoay ngang cho màn trò trên điện thoại. Android cho trang khoá hướng khi đang toàn màn hình; iPhone và
// trình duyệt trong Zalo thì không, nên trang tự quay khung trò 90 độ: cầm máy ngang là thấy đúng, kể cả
// khi máy đang khoá tự xoay. Máy đã tự xoay thì khỏi quay gì cả, chỉ đổi sang bố cục ngang (lớp "ngang", màn thấp dưới 350px thêm lớp "thap").
// Màn nào gắn vào đây thì đọc toạ độ qua Xoay (hop, diem, ra, rong, cao) để chạm và vuốt đúng chỗ.
window.Xoay = (() => {
    const KHOA = 'lixi-xoay', goc = document.documentElement;
    let nho = null; try { nho = localStorage.getItem(KHOA); } catch { /* Trình duyệt chặn lưu trữ. */ }
    let man = null; // màn đang gắn: { san, doi, luu, kieu }
    let tam = false, dangKhoa = false, daKhoa = false, toanMan = false, truoc = '';
    const HINH = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="9" width="18" height="11" rx="2.5"/><path d="M8 5.500A8 8 0 0 1 18.500 6M18.500 6V2.500M18.500 6H15"/></svg>';

    const cam = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600; // điện thoại
    const dung = () => innerHeight > innerWidth;
    const dang = () => goc.classList.contains('xoay-ngang');
    const rong = () => dang() ? innerHeight : innerWidth, cao = () => dang() ? innerWidth : innerHeight;
    const diem = (x, y) => dang() ? [y, innerWidth - x] : [x, y]; // cửa sổ -> trong khung đang quay
    const ra = (x, y) => dang() ? [innerWidth - y, x] : [x, y];   // trong khung -> cửa sổ
    function hop(el) { // getBoundingClientRect tính trong khung đang quay
        const b = el.getBoundingClientRect(); if (!dang()) return b;
        const left = b.top, top = innerWidth - b.right;
        return { left, top, width: b.height, height: b.width, right: left + b.height, bottom: top + b.width };
    }

    const laNgang = () => dang() || (daKhoa && !dung()); // đang thấy kiểu ngang do trang làm ra
    function ve() {
        const ngang = laNgang();
        man?.san.querySelectorAll('[data-xoay]').forEach(nut => {
            nut.hidden = !(cam() && (dung() || daKhoa)); // máy đã tự xoay thì xoay máy lại là xong
            if (nut.dataset.kieu !== String(ngang)) { nut.dataset.kieu = String(ngang); nut.innerHTML = `${HINH}<span>${ngang ? 'Dọc' : 'Ngang'}</span>`; nut.setAttribute('aria-label', ngang ? 'Chơi kiểu dọc' : 'Xoay ngang màn chơi'); }
        });
    }
    function dat() {
        const quay = !!man && cam() && dung() && !tam && !dangKhoa && man.kieu === 'ngang';
        goc.classList.toggle('xoay-ngang', quay);
        goc.style.setProperty('--xw', innerWidth + 'px'); goc.style.setProperty('--xh', innerHeight + 'px');
        const nay = quay + ':' + innerWidth + 'x' + innerHeight, doiKhung = nay !== truoc; truoc = nay;
        if (man) {
            const ngang = quay || (!dung() && innerHeight < 520);
            man.san.classList.toggle('xoay', quay); man.san.classList.toggle('ngang', ngang); man.san.classList.toggle('thap', ngang && cao() < 350);
            man.san.style.setProperty('--san-rong', rong() + 'px'); man.san.style.setProperty('--san-cao', cao() + 'px');
            ve(); man.doi?.(ngang);
        }
        if (doiKhung) dispatchEvent(new Event('xoay:doi'));
    }

    async function khoa() { // Android: toàn màn hình rồi khoá ngang. Chỗ không cho thì dùng cách quay khung.
        if (!goc.requestFullscreen || !screen.orientation?.lock) return dat();
        dangKhoa = true;
        const han = new Promise((_, hong) => setTimeout(() => hong(new Error('cho-lau')), 900));
        try {
            await Promise.race([(async () => {
                if (!document.fullscreenElement) { await goc.requestFullscreen({ navigationUI: 'hide' }); toanMan = true; }
                await screen.orientation.lock('landscape'); daKhoa = true;
            })(), han]);
            await new Promise(xong => setTimeout(xong, 220));
        } catch { /* iPhone, Zalo, máy tính bảng: thôi */ }
        dangKhoa = false;
        if (!man) return tra();
        dat();
    }
    function tra() {
        if (daKhoa) try { screen.orientation.unlock(); } catch { /* không khoá thì thôi */ }
        daKhoa = false;
        if (toanMan && document.fullscreenElement) document.exitFullscreen().catch(() => {});
        toanMan = false;
    }
    function chon(kieu) {
        if (!man) return;
        man.kieu = kieu; if (man.luu) { nho = kieu; try { localStorage.setItem(KHOA, kieu); } catch { /* Chỉ nhớ trong tab này. */ } }
        man.san.querySelector('.xoay-moi')?.remove();
        if (kieu === 'ngang' && cam() && dung()) khoa(); else { if (kieu !== 'ngang') tra(); dat(); }
    }
    // Gắn một màn phủ kín. luu: nhớ lựa chọn cho lần sau (bàn bài). kieu: ép kiểu lúc mở (phóng to ô ăn quan).
    function gan(san, { doi, luu = false, kieu } = {}) {
        man = { san, doi, luu, kieu: kieu || (luu ? nho : null) || 'doc' }; tam = false;
        dat();
        if (man.kieu === 'ngang' && cam() && dung() && !daKhoa && navigator.userActivation?.isActive) khoa();
    }
    function go(san) {
        if (man?.san !== san) return;
        man = null; san.classList.remove('xoay', 'ngang', 'thap');
        // Chia ván mới là gỡ rồi gắn lại ngay: đợi một nhịp mới trả màn hình.
        setTimeout(() => { if (man) return; tra(); dat(); }, 0);
    }
    // Lời mời xoay ngang, chỉ hiện khi khách chưa chọn bao giờ.
    function moi(cho) {
        if (!cam() || !dung() || nho || !man) return;
        const the = document.createElement('div'); the.className = 'xoay-moi'; the.setAttribute('role', 'group'); the.setAttribute('aria-label', 'Chơi ngang hay dọc');
        the.innerHTML = '<p>Chơi ngang?</p><button type="button" class="btn btn-gold" data-x="ngang">Xoay ngang</button><button type="button" class="btn" data-x="doc">Để dọc</button>';
        the.addEventListener('click', e => { const k = e.target.closest('[data-x]')?.dataset.x; if (k) chon(k); });
        cho.append(the); setTimeout(() => the.remove(), 9000); // không trả lời thì tự dẹp, nút Ngang vẫn nằm trên thanh
    }

    const goChu = el => el?.matches?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button])');
    // Bàn phím điện thoại luôn hiện theo chiều dọc của máy, nên đang gõ thì tạm trả khung về dọc.
    addEventListener('focusin', e => { if (dang() && goChu(e.target) && man?.san.contains(e.target)) { tam = true; dat(); } });
    addEventListener('focusout', () => { if (tam) setTimeout(() => { if (tam && !(goChu(document.activeElement) && man?.san.contains(document.activeElement))) { tam = false; dat(); } }, 300); });
    addEventListener('click', e => { const nut = e.target.closest?.('[data-xoay]'); if (nut && man?.san.contains(nut)) chon(laNgang() ? 'doc' : 'ngang'); });
    addEventListener('resize', dat);
    addEventListener('orientationchange', () => setTimeout(dat, 250));
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) { toanMan = false; daKhoa = false; } setTimeout(dat, 120); });

    return { gan, go, chon, moi, dang, hop, diem, ra, rong, cao, cam };
})();
