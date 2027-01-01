/* ============================================
   SẠP XIN CHỮ ÔNG ĐỒ (màn của Hội xuân)
   Chọn chữ hoặc gõ chữ riêng, xem thầy viết lên liễn, hoặc tự tay tô lấy bản của mình.
   Phông chữ ở chu-phong.js, giấy mực và phần tô ở chu-but.js.
   ============================================ */
(() => {
    const W = 900, H = 1440;
    const D = HoiData, kit = Hoi.kit;
    const thoCuaTa = ['Đầu năm xin chữ lấy may', 'Treo lên để nhớ những ngày sum vầy'];
    const nho = { chu: 'Phúc', giay: 'dieu', muc: null, tranh: 'mai', ten: '' };
    try { Object.assign(nho, JSON.parse(localStorage.getItem('lixi-chu-v1'))); } catch { /* Lần đầu, hoặc trình duyệt chặn lưu. */ }
    const luu = () => { try { localStorage.setItem('lixi-chu-v1', JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab. */ } };
    const tam = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const e = s => String(s).replace(/[&<>"']/g, k => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[k]));

    /** Chữ khách gõ: chỉ nhận chữ quốc ngữ, tối đa hai tiếng. */
    function sach(s) {
        const t = String(s).normalize('NFC').trim().replace(/\s+/g, ' ');
        if (!t) return ['', 'Con muốn xin chữ gì thì gõ vào đây đã.'];
        if (t.split(' ').length > 2 || t.length > 11) return ['', 'Chữ treo cho đẹp chỉ một hai tiếng, tối đa 11 ký tự thôi con.'];
        if ([...t].some(c => c !== ' ' && (!/\p{L}/u.test(c) || !ChuNet.viet(c)))) return ['', 'Thầy đồ chỉ viết chữ, không viết số hay dấu lạ.'];
        return [t.split(' ').map(w => w[0].toLocaleUpperCase('vi') + w.slice(1).toLocaleLowerCase('vi')).join(' '), ''];
    }
    const trongSo = chu => D.words.find(w => w[0] === chu);

    function view(stage) {
        const $ = s => stage.querySelector(s), $$ = s => [...stage.querySelectorAll(s)];
        // Điều đã lưu trong máy có thể cũ hoặc bị sửa: thứ gì không hợp thì về mặc định
        nho.chu = String(nho.chu); nho.ten = String(nho.ten || '').slice(0, 28);
        if (!trongSo(nho.chu) && !sach(nho.chu)[0]) nho.chu = 'Phúc';
        if (!Object.hasOwn(ChuBut.giay, nho.giay)) nho.giay = 'dieu';
        if (!Object.hasOwn(ChuBut.tranh, nho.tranh)) nho.tranh = 'mai';
        const mucHop = () => (nho.muc && ChuBut.muc[nho.muc]) ? nho.muc : ChuBut.giay[nho.giay][1].muc;
        const nutChon = (ten, ds, chon, lop = '') => ds.map(([k, t, mau]) => `<button type="button" class="${lop}" data-${ten}="${k}" aria-pressed="${k === chon}">${mau ? `<i style="--mau:${mau}" aria-hidden="true"></i>` : ''}${t}</button>`).join('');
        const mauGiay = { dieu: '#c81420', hong: '#f09a98', do: '#ead3a2', xuyen: '#fbf7ee', then: '#220c09' }, mauMuc = { den: '#140b09', vang: '#f4c552', son: '#b4101a', trang: '#fdf6e8' };
        stage.innerHTML = `<div class="hoi-table xc">
            <div class="xc-tranh"><canvas id="xc-lien" width="${W}" height="${H}" role="img"></canvas><button type="button" class="btn btn-gold btn-lg" data-xc="to">Tự tay tô chữ này</button></div>
            <div class="khung xc-ban">
                <p class="hoi-mc" id="hoi-say" role="status"></p>
                <div class="xc-chu" role="group" aria-label="Chọn chữ">${D.words.map(([w]) => `<button type="button" data-chu="${w}">${w}</button>`).join('')}<button type="button" class="xc-thay" data-xc="thay">Thầy chọn giúp con</button></div>
                <form class="xc-khac" autocomplete="off"><input class="input-field" maxlength="11" enterkeyhint="done" placeholder="Hoặc tên bạn…" aria-label="Chữ muốn xin"><button class="btn">Xin</button></form>
                <div class="xc-hai"><button type="button" class="btn" data-xc="lai">Xem thầy viết</button><button type="button" class="btn" data-xc="tai">Tải liễn về</button></div>
                <button type="button" class="text-button" data-xc="gui" hidden>Gửi liễn cho người thân</button>
                <fieldset class="xc-nhom"><legend>Giấy</legend><div>${nutChon('giay', Object.entries(ChuBut.giay).map(([k, v]) => [k, v[0], mauGiay[k]]), nho.giay, 'xc-mau')}</div></fieldset>
                <fieldset class="xc-nhom"><legend>Mực</legend><div>${nutChon('muc', Object.entries(ChuBut.muc).map(([k, v]) => [k, v[0], mauMuc[k]]), mucHop(), 'xc-mau')}</div></fieldset>
                <fieldset class="xc-nhom"><legend>Tranh</legend><div>${nutChon('tranh', Object.entries(ChuBut.tranh), nho.tranh)}</div></fieldset>
                <label class="hoi-field">Đề tặng (không bắt buộc)<input class="input-field" id="xc-ten" maxlength="28" autocomplete="off" placeholder="Ví dụ: Kính tặng bà nội"></label>
                <p class="hoi-note">In ra treo trong nhà hoặc đặt làm hình nền. Ông đồ không nhận chuyển khoản.<br>Nét chữ: <a href="https://fontzin.com/font-thu-phap-tet/" target="_blank" rel="noopener">phông thư pháp của Thái Hiếu</a>.</p>
            </div></div>`;
        if (typeof XuongChu !== 'undefined') XuongChu.gan(stage, 'xinchu');
        const canvas = $('#xc-lien'), c = canvas.getContext('2d');
        const nen = tam(W, H), mat = tam(W, H), chuNho = tam(W, H);
        let khung, lop = null, cuaBan = null, nhuomLai = null, trienDong = 0, hoatHinh = null, anhTrien = 0, phuDong = null, song = true;
        $('#xc-ten').value = nho.ten;

        const baiTho = () => trongSo(nho.chu)?.slice(2) || thoCuaTa;
        let nenCu = '';
        const veGiay = () => { nenCu = ''; khung = ChuBut.lien(nen.getContext('2d'), W, H, nho.giay); };
        const veTranh = () => { ChuBut.diem(nen.getContext('2d'), nho.tranh, khung, nho.giay === 'then' || nho.giay === 'dieu'); nenCu = nho.giay + nho.tranh; };
        function veNen() { if (nenCu !== nho.giay + nho.tranh) { veGiay(); veTranh(); } } // đổi chữ thì giấy cũ dùng lại
        const khungChu = () => ({ x: khung.x + 34, y: khung.y + 78, w: khung.w - 68, h: 546 }); // chừa triện đầu liễn
        function netNho() {
            const giua = khung.x + khung.w / 2, ds = [];
            if (nho.ten) ds.push(...ChuBut.xepDong(nho.ten, giua, khung.y + 684, 30, khung.w - 90));
            // Chữ nhỏ ngắt thành bốn hàng so le như ông đồ vẫn viết dưới chữ lớn
            const [sau, tamChu] = baiTho(), dau = nho.ten ? 766 : 706, cach = nho.ten ? 80 : 88;
            const doi = (cau, n) => { const tu = cau.split(' '); return [tu.slice(0, n), tu.slice(n)].map(t => t.join(' ')); };
            [...doi(sau, 3), ...doi(tamChu, 4)].forEach((hang, i) => ds.push(...ChuBut.xepDong(hang, giua + [-70, 40, -40, 24][i], khung.y + dau + i * cach, 31, khung.w - 120)));
            const phai = khung.x + khung.w - 142;
            ds.push(...ChuBut.xepDong('Xuân Đinh Mùi', phai, khung.y + 1128, 24, 236));
            if (cuaBan) ds.push(...ChuBut.xepDong('Chữ tự tay tô', phai, khung.y + 1168, 19, 220));
            return ds;
        }
        /** Chồng các lớp: giấy, chữ lớn (của thầy hoặc của khách), chữ nhỏ, triện. */
        function chong(but) {
            c.clearRect(0, 0, W, H); c.drawImage(nen, 0, 0);
            if (cuaBan) cuaBan.ve(c, khungChu(), nhuomLai); else ChuBut.inMuc(c, mat);
            ChuBut.inMuc(c, chuNho);
            if (trienDong) {
                const k = 1 + (1 - trienDong) * .9;
                c.save(); c.globalAlpha = trienDong; c.translate(khung.x + khung.w - 90, khung.y + 1040); c.scale(k, k); ChuBut.trien(c, 0, 0, 104, cuaBan ? 'Tự bút' : 'Hội xuân', nho.giay === 'dieu' ? { nen: '#7c0410', net: '#ffd77a' } : {}); c.restore();
                c.save(); c.globalAlpha = trienDong; ChuBut.trien(c, khung.x + 46, khung.y + 46, 52, 'Nghênh xuân', nho.giay === 'dieu' ? { nen: '#ffd25a', net: '#8a0410' } : {}); c.restore();
            }
            if (but) ChuBut.veBut(c, but.x, but.y, Math.sin(but.x / 37) * .07, 1, 1.15);
        }
        function dung() { hoatHinh?.huy(); hoatHinh = null; cancelAnimationFrame(anhTrien); }
        /** Viết hết ngay một lớp bằng màu mực đang chọn. */
        function vietNgay(lopMuc, nets) { const x = lopMuc.getContext('2d'); x.clearRect(0, 0, W, H); x.fillStyle = ChuBut.mauMuc(x, mucHop()); ChuBut.veHet(x, nets); }
        function dongTrien(dienTiep) {
            if (!dienTiep || kit.calm()) { trienDong = 1; chong(); return; }
            const bd = performance.now();
            const nhip = now => {
                trienDong = Math.min(1, (now - bd) / 210); chong();
                if (trienDong < 1) { anhTrien = requestAnimationFrame(nhip); return; }
                kit.sound('dap'); kit.sound('chieng', { vol: .5, pitch: 1.5 });
                const o = canvas.getBoundingClientRect(), k = o.width / W, x = o.left + (khung.x + khung.w - 90) * k, y = o.top + (khung.y + 1040) * k;
                if (y > 0 && y < innerHeight) { Vfx.burst(x, y, 'nhu', { n: 18, power: 280, colour: '#ffd77a' }); Vfx.ring({ x, y }, { size: 170, life: .45 }); }
                Vfx.shake(canvas, 4, 200);
            };
            anhTrien = requestAnimationFrame(nhip);
        }
        /** Vẽ lại liễn. dien: cho thầy viết từng nét; không thì hiện luôn. */
        function treo(dien) {
            dung(); luu();
            const tho = trongSo(nho.chu);
            canvas.setAttribute('aria-label', `Liễn chữ ${nho.chu} viết thư pháp. ${baiTho()[0]}, ${baiTho()[1]}`);
            $$('[data-chu]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.chu === nho.chu)));
            $('#hoi-say').textContent = cuaBan ? `Liễn chữ ${nho.chu} do chính tay bạn tô. Treo được rồi đấy.` : tho ? `Chữ ${tho[0]}: ${tho[1]}` : `Chữ ${nho.chu}: chữ của riêng nhà mình, thầy viết cẩn thận từng nét.`;
            if (!lop) return;
            veNen();
            [mat, chuNho].forEach(t => t.getContext('2d').clearRect(0, 0, W, H));
            trienDong = 0;
            const lon = cuaBan ? [] : ChuBut.xep(nho.chu, khungChu()), nhoNet = netNho();
            const vietNho = () => { hoatHinh = ChuBut.viet(chuNho, nhoNet, { ms: 6500, moi: but => chong(but), tieng: false, ngay: !dien, mau: mucHop() }); hoatHinh.xong.then(ok => { if (ok && song) dongTrien(dien); }); };
            if (!dien || cuaBan) { vietNgay(mat, lon); vietNho(); return; }
            kit.sound('paper');
            hoatHinh = ChuBut.viet(mat, lon, { ms: lon[0]?.phong ? 1800 + lon.length * 1500 : Math.min(4200, 1200 + lon.length * 250), moi: but => chong(but), mau: mucHop() });
            hoatHinh.xong.then(ok => { if (ok && song) vietNho(); });
        }
        const nhinLien = () => { if (innerWidth <= 760 || innerHeight <= 560) canvas.scrollIntoView({ block: 'start', behavior: kit.calm() ? 'auto' : 'smooth' }); };
        function xinChu(chu) { nho.chu = chu; cuaBan = null; treo(true); nhinLien(); }

        // ---------- Tự tay tô ----------
        function moTo() {
            dung();
            const chu = nho.chu, phu = document.createElement('dialog');
            phu.className = 'xc-phu'; phu.setAttribute('aria-label', `Tự tô chữ ${chu}`);
            phu.innerHTML = `<header><h2>Tô chữ ${e(chu)}</h2><span data-v="dem" role="status"></span><button type="button" class="xc-dong" data-v="dong" aria-label="Đóng">✕</button></header>
                <div class="xc-khung"><canvas tabindex="0" aria-label="Tờ giấy có hình chữ ${e(chu)} để tô. Đưa ngón tay quét mực vào trong chữ. Không tô được thì bấm Thầy viết hộ."></canvas></div>
                <div class="xc-chan"><p data-v="loi" role="status">Quét ngón tay cho mực kín chữ. Đổi mực giữa chừng để chữ mang màu của riêng bạn.</p>
                    <div class="xc-muc" role="group" aria-label="Màu mực">${nutChon('mucto', Object.entries(ChuBut.muc).map(([k, v]) => [k, v[0], mauMuc[k]]), mucHop(), 'xc-mau')}</div>
                    <div class="xc-hai"><button type="button" class="btn" data-v="lai">Viết lại</button><button type="button" class="btn" data-v="ho">Thầy viết hộ</button><button type="button" class="btn btn-gold" data-v="treo" hidden>Treo lên liễn</button></div></div>`;
            const v = s => phu.querySelector(`[data-v="${s}"]`), truoc = document.activeElement;
            document.body.appendChild(phu); phu.showModal(); document.documentElement.classList.add('xc-khoa');
            const to = phu.querySelector('canvas'), o = to.parentElement.getBoundingClientRect(), ti = Math.min(2, devicePixelRatio || 1);
            const rong = Math.max(240, o.width), cao = Math.max(220, Math.min(o.height, rong * 1.6)), k = Math.min(ti, 1100 / Math.max(rong, cao));
            to.width = Math.round(rong * k); to.height = Math.round(cao * k); to.style.width = rong + 'px'; to.style.height = cao + 'px';
            // Xoay máy giữa chừng hay nút dưới cao thêm: thu giấy cho vừa, chữ đã tô giữ nguyên
            const vua = () => { const b = to.parentElement.getBoundingClientRect(), ty = Math.min(1, b.width / rong, b.height / cao); to.style.width = rong * ty + 'px'; to.style.height = cao * ty + 'px'; };
            const canh = new ResizeObserver(vua); canh.observe(to.parentElement);
            const XONG = { gioi: 'Thầy gật gù: tô gọn và chắc tay lắm, treo ngay đầu sạp.', kha: 'Có hồn đấy. Thêm vài Tết nữa là mở sạp được.', tam: 'Nét bay bổng, đậm chất riêng. Chữ của mình là quý nhất.' };
            const loiDau = v('loi').textContent;
            let mucTo = mucHop(), tay;
            // Một lượt tô. Viết lại sau khi đã xong là trải tờ mới, chữ và mực đang chọn giữ nguyên.
            const batDau = () => {
                tay = ChuBut.to(to, chu, { giay: nho.giay, muc: mucTo, tienDo: (da, tong) => { v('dem').textContent = da >= tong ? 'Xong chữ' : da >= 68 ? `Đã tô ${da}% · còn chỗ nhấp nháy` : `Đã tô ${da}%`; } });
                const luot = tay;
                luot.xong.then(({ diem, ho }) => {
                    if (!phu.isConnected || luot !== tay) return;
                    v('loi').textContent = ho ? 'Thầy đỡ bút nốt cho. Vẫn là lộc của con.' : diem >= 84 ? XONG.gioi : diem >= 66 ? XONG.kha : XONG.tam;
                    v('lai').disabled = false; v('ho').hidden = true; v('treo').hidden = false; v('treo').focus({ preventScroll: true });
                    phu.classList.add('xong'); kit.sound('win', { vol: .7 }); Vfx.burst(to, 'nhu', { n: 30, power: 420 });
                });
            };
            batDau();
            let daDong = false;
            const dong = giu => {
                if (daDong) return; daDong = true;
                canh.disconnect(); if (phu.open) phu.close(); phu.remove(); document.documentElement.classList.remove('xc-khoa'); phuDong = null;
                if (!giu) tay.huy();
                truoc?.focus?.({ preventScroll: true });
                if (!song) return;
                if (giu) { cuaBan = tay; nhuomLai = null; treo(true); nhinLien(); } else treo(false);
            };
            // Phím Esc và nút lùi của điện thoại (lui.js) đều đóng hộp này
            phu.addEventListener('cancel', ev => { ev.preventDefault(); dong(false); });
            phu.addEventListener('close', () => dong(false));
            phuDong = () => dong(false);
            v('dong').onclick = () => dong(false);
            v('lai').onclick = () => {
                kit.sound('paper');
                if (!phu.classList.contains('xong')) { tay.lamLai(); return; }
                tay.huy(); phu.classList.remove('xong');
                v('treo').hidden = true; v('ho').hidden = false; v('ho').disabled = false; v('loi').textContent = loiDau;
                batDau();
            };
            v('ho').onclick = () => { v('ho').disabled = v('lai').disabled = true; v('dem').textContent = 'Đang viết'; tay.vietHo(); };
            // Mực trong hộp tô chỉ cho nét tay của khách; chữ thơ trên liễn vẫn theo mực đã chọn ở sạp
            phu.querySelectorAll('[data-mucto]').forEach(b => { b.onclick = () => { mucTo = b.dataset.mucto; tay.doiMuc(mucTo); phu.querySelectorAll('[data-mucto]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
            v('treo').onclick = () => { kit.seal('xinchu'); dong(true); };
            v('dong').focus({ preventScroll: true });
        }

        // ---------- Điều khiển ----------
        $$('[data-chu]').forEach(b => { b.onclick = () => xinChu(b.dataset.chu); });
        $('[data-xc="thay"]').onclick = () => {
            const [chu, nghia] = D.pick(D.words.filter(w => w[0] !== nho.chu));
            xinChu(chu); $('#hoi-say').textContent = `Thầy nhìn mặt, vuốt râu rồi cho chữ ${chu}. ${nghia}`;
        };
        $('.xc-khac').onsubmit = ev => {
            ev.preventDefault(); const o = ev.target.querySelector('input'), [chu, loi] = sach(o.value);
            if (!chu) { $('#hoi-say').textContent = loi; kit.sound('dap', { vol: .4 }); return; }
            o.blur(); xinChu(chu);
        };
        $('[data-xc="to"]').onclick = () => { if (lop) moTo(); };
        $('[data-xc="lai"]').onclick = () => { cuaBan = null; treo(true); nhinLien(); };
        const anh = () => { dung(); if (!cuaBan) vietNgay(mat, ChuBut.xep(nho.chu, khungChu())); vietNgay(chuNho, netNho()); trienDong = 1; chong(); kit.seal('xinchu'); };
        const tenTep = () => 'xin-chu-' + nho.chu.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '-') + '.png';
        $('[data-xc="tai"]').onclick = () => { if (!lop) return; anh(); kit.savePng(canvas, tenTep()); };
        const gui = $('[data-xc="gui"]');
        try { gui.hidden = !navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { gui.hidden = true; }
        gui.onclick = () => {
            if (!lop) return; anh();
            canvas.toBlob(async blob => { if (!blob) return; try { await navigator.share({ files: [new File([blob], tenTep(), { type: 'image/png' })], text: `Tặng nhà mình chữ ${nho.chu} đầu năm` }); } catch { /* Người dùng đóng bảng chia sẻ. */ } }, 'image/png');
        };
        for (const [ten, khoa] of [['giay', 'giay'], ['muc', 'muc'], ['tranh', 'tranh']]) {
            $$(`[data-${ten}]`).forEach(b => {
                b.onclick = () => {
                    nho[khoa] = b.dataset[ten];
                    if (khoa === 'giay') { nho.muc = null; $$('[data-muc]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.muc === mucHop()))); }
                    $$(`[data-${ten}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
                    if (khoa !== 'tranh') nhuomLai = mucHop();
                    kit.sound('paper', { vol: .5 }); treo(false); nhinLien();
                };
            });
        }
        let hen; $('#xc-ten').oninput = ev => { nho.ten = ev.target.value.trim(); clearTimeout(hen); hen = setTimeout(() => treo(false), 280); };
        kit.onLeave(() => { song = false; clearTimeout(hen); dung(); phuDong?.(); cuaBan?.huy(); });
        $('#hoi-say').textContent = 'Thầy đang mài mực, đợi thầy một chút…';
        // Màn hiện ra trước, rồi mới trải giấy và vẽ tranh, mỗi thứ một nhịp để máy yếu khỏi đứng hình
        const nhip = viec => new Promise(xong => requestAnimationFrame(() => setTimeout(() => { if (song) viec(); xong(); })));
        const traiGiay = nhip(veGiay).then(() => nhip(veTranh)).then(() => nhip(chong));
        Promise.all([traiGiay, ChuBut.nap(), document.fonts.load('900 28px "Phudu"', 'HỘI XUÂN NGHÊNH TỰ BÚT'), document.fonts.load('700 20px "Be Vietnam Pro"', 'Xuân ộ')]).catch(() => {}).then(() => { if (!canvas.isConnected) return; lop = true; treo(true); });
    }

    Hoi.add('xinchu', 'Xin chữ ông đồ', view);
})();
