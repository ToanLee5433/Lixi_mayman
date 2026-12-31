// CÓ LỘ ĐÁP ÁN câu đố ẩn (cùng an-core.js). Phần nhìn: mẩu giấy giấu ở vài nơi, tráp cất giấy, đêm ba mươi.
// Tự cắm vào trang bằng sự kiện 'hoi:mo' và bắt cú chạm ở cấp tài liệu; chỉ troly.js phải gọi An.de().
const An = (() => {
    const C = AnCore, KHOA = 'lixi-an-v1';
    let s = C.sach(null);
    try { s = C.sach(JSON.parse(localStorage.getItem(KHOA))); } catch { /* Lần đầu, hoặc trình duyệt chặn lưu. */ }
    const luu = () => { try { localStorage.setItem(KHOA, JSON.stringify(s)); } catch { /* Chỉ giữ trong tab này. */ } };
    const lang = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tao = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
    const nut = (text, cls, fn) => { const b = tao('button', cls, text); b.type = 'button'; if (fn) b.onclick = fn; return b; };
    const keu = (ten, o) => { try { Sound.play(ten, o); } catch { /* Không có tiếng vẫn chơi được. */ } };
    const chuong = () => { try { Sound.note(7, { vol: .8 }); Sound.note(9, { vol: .7, delay: .14 }); Sound.note(12, { vol: .6, delay: .3 }); } catch { /* như trên */ } };
    const bao = text => { try { App.showToast(text); } catch { /* Trang chưa sẵn sàng. */ } };
    const man = () => { const m = document.querySelector('.screen.active'); return m?.id === 'screen-hoi' ? m.dataset.view || '' : ''; };

    const HINH = '<svg viewBox="0 0 48 40" aria-hidden="true" focusable="false"><path class="an-bong" d="M5 9 32 5l3 3 4-2 8 4-3 9 3 6-4 15-14 1-3-3-5 3-15-2 2-10-3-6z"/><path class="an-to" d="M3 6 30 2l3 3 4-2 8 4-3 9 3 6-4 15-14 1-3-3-5 3-15-2 2-10-3-6z"/><path class="an-muc" d="M11 26c3-9 9-14 11-10s-5 12-6 9 6-10 10-9-2 9 1 9 6-6 9-7-1 8 4 6M25 11c2-3 6-3 4-1s-3 2-2 4"/></svg>';
    /** Mẩu giấy đỏ: chỗ nào giấu chữ thì ló cái này ra, chạm vào là lượm. */
    function mau(khi, lop = '') {
        const b = nut('', 'an-giay ' + lop, khi);
        b.setAttribute('aria-label', 'Một mẩu giấy đỏ cũ');
        b.innerHTML = HINH;
        return b;
    }
    /** Đặt mẩu giấy số i vào chỗ của nó, nếu đang đúng lượt và chưa đặt. */
    function hien(i, cha, lop, { sau = false, cuon = true } = {}) {
        if (s.buoc !== i || !cha?.isConnected) return;
        if ((sau ? cha.parentElement : cha).querySelector('.an-giay')) return;
        const b = mau(() => { b.remove(); luom(i); }, lop);
        if (sau) cha.after(b); else cha.append(b);
        chuong();
        if (cuon) b.scrollIntoView({ block: 'nearest', behavior: lang() ? 'auto' : 'smooth' });
    }
    function luom(i) {
        const truoc = s.buoc; s = C.nhat(s, i);
        if (s.buoc === truoc) return;
        luu(); goc(); keu('paper'); to(i);
    }

    // ---------- Hộp ----------
    function hop(lop, ten) {
        const d = tao('dialog', 'an-hop ' + lop);
        d.setAttribute('aria-label', ten);
        d.addEventListener('close', () => d.remove());
        document.body.append(d);
        return d;
    }
    /** Đôi câu đối theo số chữ đã lượm; chữ chưa có để ô trống. */
    function doi() {
        const box = tao('div', 'an-doi');
        for (const [ten, ds] of [['Vế trên', C.VE_TREN], ['Vế dưới', C.veDuoi(s)]]) {
            const p = tao('p'); p.setAttribute('aria-label', `${ten}: ${ds.map(c => c || 'ô trống').join(' ')}`);
            for (const c of ds) p.append(tao('span', c ? '' : 'trong', c.replace(',', '')));
            box.append(p);
        }
        return box;
    }
    function toGiay(i) {
        const [dau, than, dan] = C.GIAY[i], a = tao('article', 'an-to-giay');
        a.append(tao('p', 'an-goi', 'Bà nó,'));
        const p = tao('p', 'an-than'); p.append(tao('b', 'an-to-dau', dau), ' ' + than);
        a.append(p);
        if (dan) a.append(tao('p', 'an-dan', dan));
        return a;
    }
    /** Mở tờ vừa lượm. */
    function to(i) {
        const d = hop('an-mo', 'Tờ giấy đỏ');
        d.append(tao('p', 'an-nho', i ? `Tờ ${i + 1} trên 7` : 'Một mẩu giấy đỏ đã ngả màu, có người giấu ở đây. Bạn không hoa mắt đâu.'));
        if (C.CHU[i]) { const c = tao('p', 'an-chu'); c.append('Chữ lượm được ', tao('b', '', C.CHU[i])); d.append(c); }
        d.append(doi(), toGiay(i));
        if (!i) d.append(tao('p', 'an-nho', 'Giấy lượm được cất trong “Tráp của Ông” ở cuối trang chủ.'));
        d.append(i < 6 ? nut('Cất vào tráp', 'btn btn-gold btn-block', () => d.close()) : nut('Mở tráp, viết chữ cuối', 'btn btn-gold btn-block', () => { d.close(); trap(); }));
        d.showModal(); d.scrollTop = 0;
        d.querySelector('.btn-gold').focus({ preventScroll: true });
    }
    function trap() {
        const d = hop('an-trap', 'Tráp của Ông');
        const dau = tao('header'); dau.append(tao('h2', '', 'Tráp của Ông'), nut('Đóng', 'btn btn-sm', () => d.close()));
        d.append(dau, doi());
        const ds = tao('div', 'an-ds');
        for (let i = 0; i < s.buoc; i++) ds.append(toGiay(i));
        d.append(ds);
        if (s.xong) d.append(nut('Đọc lại thư của bà', 'btn btn-gold btn-block', () => { d.close(); dem(); }));
        else {
            if (s.buoc === 7) d.append(oCuoi(d));
            const goi = tao('div', 'an-goi-y'); goi.setAttribute('role', 'status');
            const xin = nut('', 'text-button', () => { s.goi = Math.min(3, s.goi + 1); luu(); veGoi(); });
            const veGoi = () => {
                goi.replaceChildren(...C.GOI[s.buoc].slice(0, s.goi).map(t => tao('p', '', 'Dê: ' + t)));
                xin.textContent = s.goi ? 'Gợi ý rõ hơn nữa' : 'Bí quá, xin Dê gợi ý';
                xin.hidden = s.goi >= 3;
            };
            veGoi(); d.append(goi, xin);
        }
        d.append(nut('Chơi lại từ đầu', 'text-button an-lai', e => {
            const b = e.currentTarget;
            if (b.dataset.chac) { s = C.sach(null); luu(); goc(); d.close(); return; }
            b.dataset.chac = '1'; b.textContent = 'Bấm lần nữa để cất hết giấy về chỗ cũ';
        }));
        d.showModal();
        d.querySelector('.an-ds article:last-child')?.scrollIntoView({ block: 'nearest' });
    }
    function oCuoi(d) {
        const f = tao('form', 'an-cuoi'); f.autocomplete = 'off';
        const o = tao('input', 'input-field'); o.maxLength = 40; o.setAttribute('aria-label', 'Chữ cuối của vế dưới'); o.placeholder = 'Chữ cuối…';
        const loi = tao('p', 'an-nho'); loi.setAttribute('role', 'status');
        f.append(o, tao('button', 'btn btn-gold', 'Viết'), loi);
        f.onsubmit = e => {
            e.preventDefault();
            const k = C.chuCuoi(o.value);
            if (k === 'dung') { d.close(); ketThuc(); return; }
            if (k === 'triam') { s.triam = true; luu(); o.value = ''; loi.textContent = 'Bạn đọc ra câu ông giấu rồi. Triện “Tri âm” là của bạn. Còn chữ cuối nữa thôi.'; chuong(); return; }
            loi.textContent = k === 'chau' ? 'Gần lắm. Còn một tiếng khác, đọc lên nghe êm hơn.' : o.value.trim() ? 'Chưa khớp. Đọc lại vế trên coi.' : '';
        };
        return f;
    }

    // ---------- Đêm ba mươi ----------
    function ketThuc() { s = { ...s, xong: true }; luu(); goc(); dem(true); }
    function lienDoc(ds, lop, moi) {
        const l = tao('div', 'an-lien ' + lop); l.setAttribute('aria-label', ds.join(' '));
        ds.forEach((c, i) => l.append(tao('span', moi && i === 6 ? 'moi' : '', c.replace(',', ''))));
        return l;
    }
    function dem(lanDau = false) {
        const d = hop('an-dem', 'Đêm ba mươi');
        d.append(nut('✕', 'an-dong', () => d.close()));
        d.lastChild.setAttribute('aria-label', 'Đóng');
        if (!lang()) {
            const hoa = tao('div', 'an-hoa'); hoa.setAttribute('aria-hidden', 'true');
            const n = window.May?.yeu ? 6 : 14;
            for (let i = 0; i < n; i++) { const c = tao('i'); c.style.cssText = `left:${(i * 67 + 11) % 100}%;animation-delay:${(i * .83) % 7}s;animation-duration:${7 + (i % 5)}s`; hoa.append(c); }
            d.append(hoa);
        }
        const cot = tao('div', 'an-hai-lien');
        const den = tao('div', 'an-den'); den.setAttribute('aria-hidden', 'true'); den.innerHTML = '<i></i><b></b>';
        // Đứng trước cửa nhìn vào: vế dưới treo bên trái, vế trên treo bên phải.
        cot.append(lienDoc(C.VE_DUOI, 'duoi', lanDau), den, lienDoc(C.VE_TREN, 'tren'));
        const chep = tao('p', 'an-chep'); chep.setAttribute('aria-hidden', 'true');
        chep.append(tao('span', '', C.VE_TREN.join(' ')), tao('span', '', C.VE_DUOI.join(' ')));
        d.append(tao('p', 'an-tua', 'Đêm ba mươi'), cot, chep);
        if (s.triam) d.append(tao('p', 'an-trien', 'Tri âm'));
        const thu = tao('div', 'an-thu'); thu.setAttribute('aria-live', 'polite');
        const cau = () => {
            const p = tao('p', 'an-bay'); p.setAttribute('aria-label', 'Đời tôi may nhất là gặp bà');
            C.GIAY.forEach(([dau], i) => { const x = tao('b', '', i ? dau.toLocaleLowerCase('vi') : dau); x.style.animationDelay = `${.3 + i * .45}s`; p.append(x, ' '); });
            return p;
        };
        const doan = [
            ['Con hả.', 'Mắt bà giờ kém lắm. Chữ ổng, bà chỉ đọc được mấy chữ to đầu tờ. Mà đọc vậy là đủ.'],
            [cau],
            [(s.triam ? 'Con đọc ra trước cả bà hả? Giống y ổng. ' : '') + 'Ổng biết tật bà nên mới viết to. Ông già khôn dễ sợ.'],
            ['Còn cái trò Dê Chạy Tết, bà xách dép rượt theo, đừng tưởng bà hỏi chuyện cưới xin. Tại con đi lẹ quá, bà chưa kịp dúi đòn bánh tét.'],
            ['Tết này về ăn cơm nghen. Cơm nóng.', 'Bà']
        ];
        const tiep = nut('Nghe bà nói', 'btn btn-gold btn-block', () => {
            const phan = doan.shift();
            for (const x of phan) thu.append(typeof x === 'function' ? x() : tao('p', x === 'Bà' ? 'an-ky' : '', x));
            keu('paper', { vol: .5 });
            if (doan.length) tiep.textContent = 'Đọc tiếp'; else { tiep.remove(); d.append(viec); }
            (doan.length ? tiep : viec).scrollIntoView({ block: 'nearest', behavior: lang() ? 'auto' : 'smooth' });
        });
        const viec = tao('div', 'an-viec');
        viec.append(
            nut('Tải đôi liễn về', 'btn btn-gold', e => taiLien(e.currentTarget)),
            nut('Nhắn về nhà', 'btn btn-gold', e => nhan(e.currentTarget)),
            nut('Xem lại bảy tờ giấy', 'text-button', () => { d.close(); trap(); })
        );
        d.append(thu, tiep);
        d.showModal(); d.scrollTop = 0;
        d.querySelector('.an-dong').focus({ preventScroll: true });
        if (lanDau) { keu('chieng', { vol: .6 }); setTimeout(() => { if (d.open) chuong(); }, lang() ? 0 : 2200); }
    }
    async function nhan(b) {
        const text = 'Tết này con về ăn cơm nha. Nhớ chừa chén cho con.';
        try {
            if (navigator.share) { await navigator.share({ text }); return; }
            await navigator.clipboard.writeText(text);
            b.textContent = 'Đã chép, dán gửi về nhà nhé';
        } catch (err) { if (err.name !== 'AbortError') b.textContent = 'Máy không cho gửi'; }
    }
    async function taiLien(b) {
        const W = 1080, H = 1440, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const c = cv.getContext('2d');
        try { await Promise.all([document.fonts.load('700 100px "Charm"', 'Đợi cửa chờ con'), document.fonts.load('700 52px "Charm"', 'Xuân Đinh Mùi 2027')]); } catch { /* Dùng chữ thường. */ }
        const nen = c.createLinearGradient(0, 0, 0, H); nen.addColorStop(0, '#3b0508'); nen.addColorStop(1, '#14090f');
        c.fillStyle = nen; c.fillRect(0, 0, W, H);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        for (const [x, ds] of [[120, C.VE_DUOI], [640, C.VE_TREN]]) {
            c.fillStyle = '#c4161d'; c.fillRect(x, 80, 320, 1220);
            c.strokeStyle = '#ffcf6a'; c.lineWidth = 6; c.strokeRect(x + 14, 94, 292, 1192);
            c.fillStyle = '#ffe3a0'; c.font = '700 100px "Charm", serif';
            ds.forEach((chu, i) => c.fillText(chu.replace(',', ''), x + 160, 190 + i * 168, 270));
        }
        c.fillStyle = '#ffe3a0'; c.font = '700 52px "Charm", serif'; c.fillText('Xuân Đinh Mùi 2027', W / 2, 1375);
        if (s.triam) { c.fillStyle = '#c4161d'; c.fillRect(490, 620, 100, 180); c.fillStyle = '#ffe3a0'; c.font = '700 56px "Charm", serif'; c.fillText('Tri', 540, 670); c.fillText('âm', 540, 750); }
        cv.toBlob(blob => {
            if (!blob) { b.textContent = 'Máy không tạo được ảnh'; return; }
            const a = tao('a'); a.href = URL.createObjectURL(blob); a.download = 'doi-lien-dinh-mui.png'; a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        }, 'image/png');
    }

    // ---------- Chân trang chủ ----------
    let chan = null;
    function goc() {
        const cuoi = document.querySelector('#screen-home .chan-cho');
        if (!cuoi) return;
        if (!chan) { chan = tao('div', 'an-chan'); cuoi.before(chan); }
        chan.replaceChildren();
        chan.classList.toggle('co', s.buoc > 0);
        if (!s.buoc) chan.append(mau(() => luom(0), 'an-lo'));
        else if (s.xong) { const b = nut('', 'an-nut an-den-nho', () => dem()); b.innerHTML = '<i aria-hidden="true"></i><span>Đèn nhà còn sáng</span>'; chan.append(b); }
        else { const b = nut('', 'an-nut', trap); b.innerHTML = HINH + `<span>Tráp của Ông · ${s.buoc}/7</span>`; chan.append(b); }
    }

    // ---------- Những chỗ giấu ----------
    const bay = () => document.getElementById('hoi-stage');
    let canhMam = null;
    document.addEventListener('hoi:mo', e => {
        canhMam?.disconnect(); canhMam = null;
        const san = document.getElementById('hoi-stage');
        if (!san) return;
        if (e.detail === 'boclich') hien(1, san.querySelector('.lb-khoi'), 'an-lich', { cuon: false });
        if (e.detail === 'nguqua' && s.buoc === 3) {
            canhMam = new MutationObserver(() => {
                const t = san.querySelector('#hoi-judge h2')?.textContent;
                if (t === 'Cầu sung vừa đủ xài' || t === 'Cầu vừa đủ xài') hien(3, san.querySelector('.hoi-mam-khung'), 'an-mam', { sau: true });
            });
            canhMam.observe(san, { childList: true, subtree: true });
        }
        if (e.detail === 'duxuan' && s.buoc === 5) for (const o of san.querySelectorAll('.xuan-so .so-tu > i')) { o.tabIndex = 0; o.setAttribute('role', 'button'); o.setAttribute('aria-label', 'Ngăn ' + o.textContent); }
    });
    const chuXong = () => setTimeout(() => { if (man() === 'xinchu') hien(4, bay()?.querySelector('.xc-tranh'), 'an-lien-giay'); }, lang() ? 100 : 1400);
    document.addEventListener('click', e => {
        const view = man();
        if (view === 'duxuan' && s.buoc === 5) {
            const o = e.target.closest?.('.xuan-so .so-tu > *');
            if (!o) return;
            const n = o.textContent.trim();
            if (n === '29') hien(5, o.parentElement, 'an-ngan', { sau: true });
            else if (o.tagName === 'I') { o.classList.remove('an-lac'); void o.offsetWidth; o.classList.add('an-lac'); keu('cham'); bao(`Ngăn ${n} trống.`); }
        }
        // Chọn chữ Nhẫn, gõ tay hay để thầy chọn giúp đều được.
        if (view === 'xinchu' && s.buoc === 4 && e.target.closest?.('.xc-ban button')) setTimeout(() => { if (document.querySelector('#screen-hoi [data-chu="Nhẫn"][aria-pressed="true"]')) chuXong(); }, 30);
    });
    document.addEventListener('keydown', e => {
        if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.xuan-so .so-tu > i[role=button]')) { e.preventDefault(); e.target.click(); }
    });
    document.addEventListener('submit', e => {
        if (e.target.matches?.('#hoi-launch') && s.buoc === 6) {
            const k = C.phao(document.getElementById('hoi-text').value);
            if (k === 'dung') setTimeout(() => { if (man() === 'phaohoa') hien(6, bay()?.querySelector('.hoi-sky'), 'an-troi', { cuon: false }); }, lang() ? 200 : 3400);
            else if (k === 'gan') bao('Gần lắm. Ông gọi dài thêm một tiếng nữa.');
            else if (k === 'khac') bao('Chưa phải tiếng đó. Coi lại đầu mỗi tờ giấy ông gọi sao.');
        }
        if (e.target.matches?.('.xc-khac')) {
            const t = C.tron(e.target.querySelector('input').value);
            if (s.buoc === 4 && t === 'nhan') chuXong();
            if (!s.buoc && t === 'ong') bao('Thầy đồ: “Ông đồ nhà này hả? Ổng hay nhét giấy đỏ dưới chân trang nhà.”');
            if (s.buoc === 7 && !s.xong && C.chuCuoi(e.target.querySelector('input').value) === 'dung') setTimeout(ketThuc, lang() ? 300 : 2600);
        }
    }, true);

    /** Dê Lộc hỏi qua đây trước (troly.js). Trả về null thì Dê trả lời như thường. */
    function de(text) {
        const r = C.de(s.buoc, text, s.xong);
        if (!r) return null;
        if (r.triam) { s.triam = true; luu(); chuong(); }
        const viec = r.nhat ? [nut('Nhận tờ giấy', 'btn btn-sm btn-red', e => { e.currentTarget.remove(); luom(2); })] : [];
        if (r.nhat) chuong();
        return { loi: r.loi, nut: viec };
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', goc); else goc();
    return { de };
})();
