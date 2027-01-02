// Cách chơi bằng hình, dùng chung cho mọi trò. Nội dung từng trò nằm ở các tệp hd-*.js, mở tới trò nào mới tải tệp đó
// (đổi nội dung thì tăng ?v ở bảng DS và ở thẻ huong-dan.js trong index.html).
// Ba lớp: sổ tay mỗi bước một hình (tự mở lần đầu, bỏ qua được), trang "đủ luật" cũng bằng hình,
// và bàn tay chỉ ngay trên màn chơi thật trong lượt đầu.
const HuongDan = (() => {
    const KHOA = 'lixi-huong-dan';
    const so = {}, dangTai = {};
    const DS = { // trò: tên, hình ở mục lục, tệp nội dung
        chencho: ['Chen Chợ Tết', 'art/3d/cc-bia.webp?v=chen1', 'hd-chen.js?v=hd1'],
        tienlen: ['Tiến lên', 'art/3d/bai-quat-tl.webp?v=la1', 'hd-bai.js?v=hd1'],
        lacuoi: ['Lá Cuối', 'art/3d/bai-quat-lc.webp?v=la1', 'hd-bai.js?v=hd1'],
        phao: ['Nổ Như Pháo', 'art/3d/phao-bia.webp?v=1', 'hd-phao.js?v=hd1'],
        soi: ['Sói Về Ăn Tết', 'art/3d/soi-bia.webp?v=2', 'hd-soi.js?v=5'],
        oanquan: ['Ô ăn quan', 'art/3d/i-banquan.webp?v=tro7', 'hd-quan.js?v=hd2'],
        duxuan: ['Du xuân rước lộc', 'art/3d/xuan-bia.webp?v=xuan3', 'hd-xuan.js?v=hd1'],
        dechay: ['Mẹ đếm tới ba!', 'art/3d/chay-bia.webp?v=me1', 'hd-chay.js?v=viec2'],
        vedoan: ['Vẽ đoán Tết', 'art/3d/ve-bia.webp?v=ve1', 'hd-vedoan.js?v=hd2'],
        doantranh: ['Đoán tranh', 'art/3d/dau-vui.webp?v=net1', 'hd-vedoan.js?v=hd2'],
        tamsao: ['Tam sao thất bản', 'art/3d/dau-soc.webp?v=net1', 'hd-vedoan.js?v=hd2'],
        thive: ['Thi vẽ bầu chọn', 'art/3d/dau-cool.webp?v=net1', 'hd-vedoan.js?v=hd2'],
        degia: ['Dê giả', 'art/3d/dau-nghi.webp?v=net1', 'hd-vedoan.js?v=hd2'],
        gopqua: ['Gộp quả', 'art/3d/q-duahau.webp?v=tro4', 'hd-gop.js?v=hd1'],
        nguphuc: ['Săn Ngũ Phúc', 'art/3d/bao-0.webp?v=gam1', 'hd-gop.js?v=hd1'],
        baucua: ['Bầu cua', 'art/3d/i-batlac.webp?v=tro7', 'hd-le.js?v=hd4'],
        loto: ['Lô tô', 'art/3d/i-loto.webp?v=tro7', 'hd-le.js?v=hd4'],
        dovui: ['Đố vui Tết', 'art/3d/i-dovui.webp?v=tro7', 'hd-le.js?v=hd4'],
        nhip: ['Đọc theo nhịp', 'art/3d/i-nhip.webp?v=tro7', 'hd-le.js?v=hd4'],
        nguqua: ['Bày mâm ngũ quả', 'art/3d/i-nguqua.webp?v=tro7', 'hd-le.js?v=hd4'],
        phaohoa: ['Bắn pháo hoa', 'art/3d/i-phao.webp?v=tro7', 'hd-le.js?v=hd4'],
        xinchu: ['Xin chữ ông đồ', 'art/3d/i-but.webp?v=tro7', 'hd-le.js?v=hd4']
    };
    let nho = { xem: {}, chi: {} };
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(KHOA)) }; } catch { /* Máy chặn lưu thì lần nào cũng như lần đầu. */ }
    const luu = () => { try { localStorage.setItem(KHOA, JSON.stringify(nho)); } catch { /* như trên */ } };
    // Trình duyệt do máy điều khiển (bài thử tự động) thì không tự bật hộp, muốn thử thì đặt lixi-huong-dan-thu.
    const tuBat = () => !navigator.webdriver || !!localStorage.getItem('lixi-huong-dan-thu');
    const tinh = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Đồ vẽ hình ----------
    // Mọi vị trí tính theo phần trăm của khung hình, cỡ theo cqw, nên khung to nhỏ gì cũng giữ đúng bố cục.
    const TAY = '<svg viewBox="0 0 48 58" aria-hidden="true"><path d="M17 4c2.800 0 4.500 2 4.500 4.800V27l1.500-.3c0-2.200 1.600-3.600 3.600-3.600s3.400 1.400 3.400 3.600v.9c.4-1.700 1.900-2.800 3.600-2.800 2.100 0 3.400 1.500 3.400 3.700v1.2c.5-1.300 1.800-2.200 3.200-2.200 2 0 3.300 1.600 3.300 3.800V40c0 9.500-6 15.500-14.800 15.500h-3c-6 0-9.800-3-13.400-8.2L5 37c-1.600-2.300-1.100-4.900.8-6.200 1.9-1.300 4.2-.8 5.800 1l1 1.3V8.8C12.600 6 14.200 4 17 4z" fill="#fff6e6" stroke="#6d040b" stroke-width="2.600" stroke-linejoin="round"/></svg>';
    const cho = (x, y, them = '') => `left:${x}%;top:${y}%;${them}`;
    // Gắn tiền tố hd- cho mọi lớp phụ: trang đã có sẵn .sap, .the, .to... với kiểu khác
    const lp = lop => lop.split(' ').filter(Boolean).map(c => c.startsWith('hd-') ? c : 'hd-' + c).join(' ');
    const ve = {
        hinh: (src, x, y, w, lop = '', them = '') => `<img class="hd-anh ${lp(lop)}" style="${cho(x, y, `width:${w}cqw;${them}`)}" src="${src}" alt="" draggable="false">`,
        chu: (text, x, y, lop = '', them = '') => `<span class="hd-chu ${lp(lop)}" style="${cho(x, y, them)}">${text}</span>`,
        o: (html, x, y, w, h, lop = '', them = '') => `<span class="hd-hop-o ${lp(lop)}" style="${cho(x, y, `width:${w}cqw;height:${h}cqw;${them}`)}">${html}</span>`,
        // Ngón tay chỉ đúng điểm (x, y). cham: nhấp xuống đó.
        tay: (x, y, lop = 'nhap') => `<span class="hd-tay ${lp(lop)}" style="${cho(x, y)}"><i></i>${TAY}</span>`,
        // Đường mũi tên, toạ độ 0..100 theo cả hai chiều của khung
        mui: (d, mau = '#fff3a0', lop = '') => `<svg class="hd-mui ${lp(lop)}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${mau}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 9" vector-effect="non-scaling-stroke"/></svg>`,
        nut: (text, x, y, w, lop = 'btn-gold') => ve.o(`<span class="btn ${lop}" style="width:${w}cqw;min-height:11cqw;padding:1cqw 2cqw;font-size:4.200cqw">${text}</span>`, x, y, w, 11),
        dung: (x, y) => ve.chu('✓', x, y, 'dau dung'),
        sai: (x, y) => ve.chu('✕', x, y, 'dau sai')
    };

    // ---------- Sổ tay ----------
    let hop = null;
    function dong() { if (hop?.open) hop.close(); }
    function mo(id, { tu = '', luat = false } = {}) {
        const tro = so[id];
        if (!tro) { if (DS[id]) nap(id).then(() => so[id] && mo(id, { tu, luat })); return !!DS[id]; }
        dong();
        nho.xem[id] = 1; luu();
        const truocDo = document.activeElement;
        hop = document.createElement('dialog');
        hop.className = 'hd-hop'; hop.tabIndex = -1; hop.setAttribute('aria-labelledby', 'hd-ten'); hop.dataset.tro = id;
        hop.innerHTML = `<header><h2 id="hd-ten">Cách chơi ${tro.ten}</h2><button type="button" class="hd-x" aria-label="Đóng hướng dẫn">✕</button></header><div class="hd-than"></div><footer></footer>`;
        document.body.append(hop);
        const than = hop.querySelector('.hd-than'), chan = hop.querySelector('footer');
        let i = 0;
        const choiThu = () => { const fn = tro.choiThu?.(); dong(); if (fn) { delete nho.chi[id]; luu(); fn(); } };
        function buoc(k) {
            i = Math.max(0, Math.min(tro.buoc.length - 1, k));
            hop.style.height = '';
            const b = tro.buoc[i], cuoi = i === tro.buoc.length - 1, coThu = !!tro.choiThu?.();
            than.innerHTML = `<figure class="hd-canh ${lp(b.nen || tro.nen || '')}" aria-hidden="true">${b.hinh(ve)}</figure><div class="hd-chong">${tro.buoc.map((s, n) => `<div class="hd-loi" ${n === i ? 'aria-live="polite"' : 'aria-hidden="true" data-an'}><h3>${s.ten}</h3>${s.loi ? `<p>${s.loi}</p>` : ''}</div>`).join('')}</div>`;
            than.scrollTop = 0;
            chan.innerHTML = `<div class="hd-cham-buoc" role="group" aria-label="Bước ${i + 1} trên ${tro.buoc.length}">${tro.buoc.map((_, n) => `<button type="button" data-hd="den" data-k="${n}" aria-label="Bước ${n + 1}" ${n === i ? 'aria-current="step"' : ''}></button>`).join('')}</div>
                <div class="hd-nut"><button type="button" class="btn" data-hd="lui" ${i ? '' : 'disabled'}>Lùi</button><button type="button" class="btn ${cuoi ? 'btn-red' : 'btn-gold'}" data-hd="${cuoi ? (coThu ? 'thu' : 'dong') : 'toi'}">${cuoi ? (coThu ? 'Chơi thử' : 'Hiểu rồi') : 'Tiếp'}</button></div>
                <div class="hd-phu">${tro.luat?.length ? '<button type="button" class="hd-link" data-hd="luat">Luật đầy đủ</button>' : ''}<button type="button" class="hd-link" data-hd="dong">${tu === 'dau' ? 'Bỏ qua' : 'Đóng'}</button></div>`;
        }
        function dayDu() {
            if (hop.open) hop.style.height = `${hop.offsetHeight}px`; // đổi sang trang luật thì hộp không co giãn
            than.innerHTML = `<div class="hd-luat">${tro.luat.map(nhom => `<section><h3>${nhom.ten}</h3>${nhom.muc.map(m => `<article><figure class="hd-canh hd-nho ${lp(m.nen || tro.nen || '')}" aria-hidden="true">${m.hinh(ve)}</figure><div><h4>${m.ten}</h4><p>${m.loi}</p></div></article>`).join('')}</section>`).join('')}</div>`;
            than.scrollTop = 0;
            chan.innerHTML = '<div class="hd-nut"><button type="button" class="btn" data-hd="den" data-k="0">Từng bước</button><button type="button" class="btn btn-gold" data-hd="dong">Đóng</button></div>';
        }
        hop.addEventListener('click', event => {
            if (event.target === hop || event.target.closest('.hd-x')) return dong();
            const nut = event.target.closest('[data-hd]'); if (!nut) return;
            const viec = nut.dataset.hd;
            if (viec === 'dong') return dong();
            if (viec === 'thu') return choiThu();
            if (viec === 'luat') return dayDu();
            buoc(viec === 'toi' ? i + 1 : viec === 'lui' ? i - 1 : Number(nut.dataset.k));
            if (!event.detail) chan.querySelector('[data-hd=toi],[data-hd=thu],[data-hd=dong]')?.focus({ preventScroll: true });
        });
        hop.addEventListener('keydown', event => {
            event.stopPropagation(); // phím 1 tới 6, mũi tên không lọt xuống bàn chơi bên dưới
            if (!than.querySelector('.hd-loi')) return;
            if (event.key === 'ArrowRight') buoc(i + 1); else if (event.key === 'ArrowLeft') buoc(i - 1);
        });
        let x0 = null, y0 = 0; // vuốt ngang để qua bước
        than.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
        than.addEventListener('pointerup', e => {
            if (x0 === null || !than.querySelector('.hd-loi')) return;
            const dx = e.clientX - x0; x0 = null;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.clientY - y0) * 1.500) buoc(i - Math.sign(dx));
        });
        const cai = hop;
        cai.addEventListener('close', () => { cai.remove(); if (hop === cai) hop = null; truocDo?.focus?.({ preventScroll: true }); });
        if (luat && tro.luat) dayDu(); else buoc(0);
        // Tải trước hình của cả sổ tay, lật trang không bị trống trên mạng chậm
        const anh = new Set(tro.buoc.flatMap(b => [...b.hinh(ve).matchAll(/<img[^>]*? src="([^"]+)"/g)].map(m => m[1])));
        anh.forEach(src => { new Image().src = src; });
        hop.showModal();
        hop.focus({ preventScroll: true });
        return true;
    }

    // ---------- Bàn tay chỉ trên màn chơi thật ----------
    // tro.chi = { khung: '.lớp-bàn', goiY(khung, daXem) } trả về { khoa, o: phần tử cần chỉ, loi, hieu: có nút "Hiểu rồi" }
    // hoặc null (đang không có gì để chỉ), hoặc 'het'. Thêm rong: bề ngang lộ ra của đích; vung: vùng bóng nói phải tránh.
    // keo: { dx, dy, man } thì bàn tay làm mẫu cú vuốt (px), không khoanh đích; loi rỗng thì không có bóng nói.
    let lop = null, dongHo = 0;
    const daThay = new Set(), daCuon = {}; // daCuon: số lần đã cuộn tới đích, đủ 3 nghĩa là đã chỉ được hoặc thôi
    function tatChi(id) { if (id) { nho.chi[id] = 1; luu(); } lop?.remove(); lop = null; }
    function dayLo() { // mép dưới còn nhìn thấy: trừ thanh điều hướng, trừ khi màn chơi phủ kín lên nó
        const thanh = document.querySelector('nav[aria-label="Điều hướng chính"]'), r = thanh?.getBoundingClientRect();
        if (!r?.height || r.top < innerHeight / 2) return innerHeight;
        const tren = document.elementsFromPoint(r.left + 12, r.top + r.height / 2).find(e => !e.closest('.hd-chi'));
        return thanh.contains(tren) ? r.top : innerHeight;
    }
    function ve1(id, g, khung) {
        const o = g.o, r = o.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(o).visibility === 'hidden') { lop?.remove(); lop = null; return; }
        // Thanh dưới của điện thoại đè lên trang: đích khuất thì cuộn tới một lần, không bao giờ chỉ vào chỗ bị che
        const day = dayLo();
        if (!g.keo) {
            const k = id + g.khoa, cu = daCuon[k] ||= { n: 0, luc: 0 };
            if ((r.bottom > day + 4 || r.top < 0) && r.height < day - 90 && cu.n < 3) {
                if (performance.now() - cu.luc < 900) return; // đang cuộn, chờ tới nơi
                cu.n++; cu.luc = performance.now(); // trang có thể tự cuộn chỗ khác ngay lúc này, nên thử vài lần
                o.scrollIntoView({ block: 'center', behavior: document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
                return;
            }
            const giua = r.top + r.height / 2;
            if (giua > day - 6 || giua < 6) { lop?.remove(); lop = null; return; }
            cu.n = 3; // đã chỉ được một lần thì người chơi cuộn đi đâu cũng không kéo lại nữa
        }
        const rongDich = g.rong ? Math.min(r.width, g.rong) : r.width; // lá xếp chồng: chỉ vào phần còn lộ ra
        if (!lop?.isConnected) {
            lop = document.createElement('div'); lop.className = 'hd-chi';
            lop.innerHTML = `<i class="hd-vong"></i><span class="hd-tay hd-nhap"><i></i>${TAY}</span><div class="hd-bong" role="status"><p></p><div><button type="button" class="hd-hieu">Hiểu rồi</button><button type="button" class="hd-tat">Tắt chỉ tay</button></div></div>`;
            document.body.append(lop);
            lop.querySelector('.hd-tat').onclick = event => { event.stopPropagation(); tatChi(lop.dataset.tro); };
            lop.querySelector('.hd-hieu').onclick = event => { event.stopPropagation(); daThay.add(lop.dataset.tro + lop.dataset.khoa); lop.remove(); lop = null; };
        }
        const vung = g.vung?.getBoundingClientRect() || r; // bóng nói đứng ngoài vùng này, khỏi che bàn chơi
        const dau = [id, g.khoa, g.loi, !!g.hieu, vung.top | 0, r.left | 0, r.top | 0, rongDich | 0, r.height | 0, innerWidth, innerHeight].join();
        if (lop.dataset.dau === dau) return; // không đổi gì thì khỏi tính lại bố cục
        lop.dataset.dau = dau; lop.dataset.tro = id; lop.dataset.khoa = g.khoa;
        const vong = lop.querySelector('.hd-vong'), tay = lop.querySelector('.hd-tay'), bong = lop.querySelector('.hd-bong'), p = bong.querySelector('p');
        vong.hidden = !!g.keo; bong.hidden = !!g.keo && !g.loi;
        tay.classList.toggle('hd-keo', !!g.keo); tay.classList.toggle('hd-nhap', !g.keo);
        if (g.keo) { // vuốt ở khoảng giữa dưới màn hình, ngang tầm ngón cái
            const x = g.keo.man ? innerWidth / 2 : r.left + r.width / 2, y = g.keo.man ? innerHeight * .68 : r.top + r.height / 2; // man: theo màn hình, không theo đích
            tay.classList.remove('hd-nguoc'); tay.style.cssText = `left:${x - g.keo.dx / 2}px;top:${y - g.keo.dy / 2}px;--dx:${g.keo.dx}px;--dy:${g.keo.dy}px`;
            if (g.loi) { // lời nhắc nằm dưới ngón tay
                p.textContent = g.loi; bong.querySelector('.hd-hieu').hidden = true;
                bong.style.left = `${Math.max(8, Math.min(innerWidth - bong.offsetWidth - 8, x - bong.offsetWidth / 2))}px`;
                bong.style.top = `${Math.min(innerHeight - bong.offsetHeight - 8, y + 56)}px`;
            }
            return;
        }
        vong.style.cssText = `left:${r.left - 5}px;top:${r.top - 5}px;width:${rongDich + 10}px;height:${r.height + 10}px`;
        if (p.textContent !== g.loi) p.textContent = g.loi;
        bong.querySelector('.hd-hieu').hidden = !g.hieu;
        const rong = innerWidth, cao = day, tren = r.top + r.height / 2 > cao / 2; // đích ở nửa dưới thì bóng nói nằm phía trên
        // Ngón chỉ vào phần dưới của đích; đích sát đáy quá thì chỉ từ trên xuống
        const nguoc = r.top + r.height * .6 + 62 > cao;
        tay.classList.toggle('hd-nguoc', nguoc);
        tay.style.left = `${r.left + rongDich / 2}px`; tay.style.top = `${r.top + r.height * (nguoc ? .35 : .6)}px`;
        const bw = bong.offsetWidth, bh = bong.offsetHeight;
        bong.style.left = `${Math.max(8, Math.min(rong - bw - 8, r.left + rongDich / 2 - bw / 2))}px`;
        bong.style.top = `${Math.max(8, Math.min(cao - bh - 8, tren ? vung.top - bh - (nguoc && !g.vung ? 66 : 14) : vung.bottom + (g.vung ? 14 : 56)))}px`;
    }
    function canChi() {
        const hopDangMo = document.querySelector('dialog[open]');
        const man = document.getElementById('screen-hoi'), dang = man?.classList.contains('active') && man.dataset.view;
        if (dang && !so[dang] && !nho.chi[dang] && tuBat()) nap(dang); // bàn chờ đổi trò không báo hoi:mo
        for (const [id, tro] of Object.entries(so)) {
            if (!tro.chi) continue;
            const khung = document.querySelector(tro.chi.khung);
            if (!khung || nho.chi[id]) continue;
            if (hopDangMo || !tuBat()) break;
            const g = tro.chi.goiY(khung, k => daThay.has(id + k));
            if (g === 'het') { tatChi(id); continue; }
            if (g?.o) { ve1(id, g, khung); return; }
            break;
        }
        lop?.remove(); lop = null;
    }

    // ---------- Chỗ mở lại ----------
    function themNutTrang(id) { // nút "Cách chơi" cạnh tên trò trên trang của trò
        const ten = document.getElementById('hoi-title'); if (!ten) return;
        document.getElementById('hd-nut-trang')?.remove();
        if (!DS[id]) return;
        const nut = document.createElement('button');
        nut.type = 'button'; nut.id = 'hd-nut-trang'; nut.className = 'hd-nut-trang'; nut.dataset.hdMo = id;
        nut.innerHTML = `<i aria-hidden="true">?</i> Cách chơi bằng hình`;
        ten.after(nut);
    }
    function mucLuc() { // trong hộp "Hướng dẫn" của cả trang
        const box = document.getElementById('hd-muc-luc'); if (!box) return;
        box.innerHTML = Object.entries(DS).map(([id, [ten, bia]]) => `<button type="button" data-hd-mo="${id}"><img src="${bia}" alt="" width="120" height="120" loading="lazy"><span>${ten}</span></button>`).join('');
    }
    function them(id, tro) { so[id] = { ten: DS[id][0], bia: DS[id][1], ...tro }; }
    function nap(id) { // tải nội dung của một trò khi cần tới
        if (so[id] || !DS[id]) return Promise.resolve();
        const tep = DS[id][2];
        return dangTai[tep] ||= new Promise(xong => {
            const s = document.createElement('script');
            s.src = tep; s.onload = xong; s.onerror = () => { delete dangTai[tep]; s.remove(); xong(); };
            document.head.append(s);
        });
    }

    document.addEventListener('click', event => {
        const nut = event.target.closest('[data-hd-mo]');
        if (nut) { // nút đầu trang theo trò đang mở, vì bàn chờ đổi trò được
            event.preventDefault(); const dang = nut.id === 'hd-nut-trang' && document.getElementById('screen-hoi').dataset.view; mo(dang && DS[dang] ? dang : nut.dataset.hdMo); return;
        }
        if (event.target.closest('[data-panel=guide]')) mucLuc();
    });
    document.addEventListener('hoi:mo', event => {
        const id = event.detail;
        themNutTrang(id);
        if (DS[id] && (!nho.xem[id] || !nho.chi[id]) && tuBat()) nap(id).then(() => setTimeout(() => {
            const man = document.getElementById('screen-hoi');
            if (man.classList.contains('active') && man.dataset.view === id && !document.querySelector('dialog[open]') && !nho.xem[id]) mo(id, { tu: 'dau' });
        }, 450));
    });
    document.addEventListener('DOMContentLoaded', () => { dongHo ||= setInterval(canChi, 300); mucLuc(); });

    return { them, mo, dong, ve, tinh, nap, co: id => !!DS[id], get tro() { return so; }, batLaiChi: id => { delete nho.chi[id]; daThay.clear(); luu(); } };
})();
