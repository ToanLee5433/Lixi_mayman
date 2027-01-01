// Nổ Như Pháo: sảnh, màn chơi, lời thoại, tiếng động. Luật ở phao-core.js, bàn chơi ở phao-ban.js, cảnh 3D ở phao-canh.js (chỉ tải khi vào chơi).
const Phao = (() => {
    const P = PhaoCore, B = PhaoBan, kit = Hoi.kit, esc = ChoiBan.esc, khoa = 'lixi-phao-v1';
    let nho = { ten: '', mat: 'ti', kieu: 'bai', che: 'loai', so: 4, hoc: {}, van: 0, thang: 0, no: 0 };
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(khoa)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const luu = () => { try { localStorage.setItem(khoa, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    const keu = (ten, o) => { try { Sound.play(ten, o); } catch { /* Không có tiếng vẫn chơi được. */ } };
    const rungMay = x => { if (!kit.calm()) try { navigator.vibrate?.(x); } catch { /* Máy không rung. */ } };
    const nhac = ten => { try { App.gameMusic(ten); } catch { /* như trên */ } };
    const muc = n => { try { Nhac.level(n); } catch { /* như trên */ } };
    const nghi = ms => new Promise(r => setTimeout(r, kit.calm() ? ms * .6 : ms));
    const boc = a => a[Math.floor(Math.random() * a.length)];
    // Ba nét mặt có sẵn: 'hoi' cười nhẹ, 'ung' cười toe, 'gat' quạu (dành cho mặt ám khói).
    const anhMat = (m, tam = 'hoi') => `art/3d/n-${m}-${tam}.webp?v=tro1`;
    const MON_HINH = ['banhchung', 'hoamai', 'lixi', 'de'];
    const anhMon = m => `art/3d/h-${MON_HINH[m]}.webp?v=tro7`, anhCon = c => `art/3d/h-${P.HINH_CON[c]}.webp?v=tro7`;
    const TEN_KIEU = { bai: 'Úp bài', xuc: 'Lắc bầu cua' }, TEN_CHE = { loai: 'Đấu loại', phe: 'Nội đấu Ngoại', loc: 'Lộc trời', tep: 'Pháo tép', giaothua: 'Đêm giao thừa' };
    // Mỗi kiểu chơi: một dòng ngắn trên nút, một đoạn giải thích khi đã chọn.
    const CHE_GIAI = {
        loai: ['Còn một người sạch mặt', 'Nổ là ra khỏi mâm. Còn một người ngồi sạch mặt thì thắng.'],
        phe: ['Hai phe, đỡ pháo cho nhau', 'Ngồi xen kẽ thành hai phe, lượt luôn sang phe bên kia. Mỗi người được đỡ dây pháo cho người nhà một lần. Phe nào ám khói hết trước thì thua.'],
        loc: ['Mỗi vòng một biến cố', 'Vòng nào cũng có chuyện: mưa phùn làm pháo ẩm, đi giật lùi, Thần Tài gõ cửa… Ai còn lại cuối cùng thì thắng.'],
        tep: ['Ống 6 quả, rất dễ nổ', 'Ống pháo chỉ còn sáu quả nên châm phát nào cũng run. Ván ngắn hơn, hợp lúc chờ cơm.'],
        giaothua: ['Sáu vòng, không ai bị loại', 'Không ai bị loại. Sáu vòng tới giao thừa, ai ít lần ám khói nhất thắng. Vòng cuối dây pháo gấp đôi.']
    };
    const TEN_PHE = ['Nội', 'Ngoại'], MAU_PHE = ['#d8141b', '#157a45'], TEN_BUA = { nuoc: 'Gáo nước', soi: 'Kính lúp', dau: 'Châm dầu', do: 'Đỡ pháo' };
    const NGAN_BUA = { nuoc: 'Nước', soi: 'Lúp', dau: 'Dầu', do: 'Đỡ' };
    const HINH_BUA = { nuoc: '<path d="M12 3c3.5 4.5 6 7.8 6 11a6 6 0 01-12 0c0-3.2 2.5-6.5 6-11z"/>', soi: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>', dau: '<path d="M12 3c1 4 5.5 5.5 5.5 11a5.5 5.5 0 01-11 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 1.5-2.5-.5-5.5 1-9z"/>', do: '<path d="M12 3l7.5 3v5.5c0 4.5-3 8-7.5 9.5-4.500-1.500-7.500-5-7.500-9.500V6z"/>' };
    // Bấm vào bùa lúc chưa dùng được thì nói rõ khi nào dùng.
    const GIAI_BUA = { nuoc: () => 'Gáo nước: tới lượt bạn châm dây thì hắt, dây còn một nửa.', soi: k => `Kính lúp: tới lượt bạn thì soi trộm một ${k === 'bai' ? 'lá' : 'viên'} của người vừa đi.`, dau: () => 'Châm dầu: bật trong lượt của bạn, dây dài thêm 2 quả.', do: () => 'Đỡ pháo: người cùng phe sắp châm thì bạn đỡ giùm, mỗi ván một lần.' };
    const cheDs = chon => `<div class="phao-che" role="group" aria-label="Kiểu chơi">${P.CHE.map(c => `<button type="button" data-che="${c}" aria-pressed="${c === chon}"><b>${TEN_CHE[c]}</b><small>${CHE_GIAI[c][0]}</small></button>`).join('')}</div>`;
    const bienCo = id => P.BIEN_CO.find(b => b.id === id);
    const GIAI = {
        bai: 'Mỗi vòng có một món. Úp 1 đến 3 lá và nói toàn món đó. Người kế tin thì úp tiếp, không tin thì hô “Xạo!”. Dê Lộc thế được mọi món.',
        xuc: 'Mỗi người lắc năm viên bầu cua rồi úp bát. Lần lượt đoán cả bàn có ít nhất mấy con gì, người sau phải đoán cao hơn. Con lộc tính cho mọi con.'
    };
    // Năm vẻ mặt đi kèm lời nói, để bắt nhau bằng mặt (hay bị gạt bằng mặt).
    const matVe = i => {
        const mieng = ['<path d="M8 16h8"/>', '<path d="M7 16.500q1.500-2 3 0t3 0t3 0" />', '<path d="M8 14.500q4 6 8 0z" fill="#8a1a1a"/>', '<path d="M9.500 16h5"/>', '<path d="M8 15q5 3 9-2"/>'][i];
        const mat = i === 3 ? '<circle cx="10.500" cy="10" r="1.500" fill="#3a1206"/><circle cx="17" cy="10" r="1.500" fill="#3a1206"/>' : i === 4 ? '<path d="M7 10q2-2.500 4 0"/><path d="M14 10h4"/>' : '<circle cx="9" cy="10.500" r="1.500" fill="#3a1206"/><circle cx="15" cy="10.500" r="1.500" fill="#3a1206"/>';
        const them = i === 1 ? '<path d="M19.500 4.500q3 4 0 5.500q-3-1.500 0-5.500z" fill="#5ac4ff" stroke="none"/>' : i === 2 ? '<path d="M18 15l3-6M20.500 16l2.500-5" />' : '';
        return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.500" fill="#ffc98f" stroke="none"/><g fill="none" stroke="#3a1206" stroke-width="1.700" stroke-linecap="round">${mat}${mieng}${them}</g></svg>`;
    };
    const MAT_BIEU = ['thuong', 'lo', 'thethot', 'liec', 'deu'];
    // Lời thoại lấy từ cùng danh sách đã thu giọng (tools/giong/phao-loi.json), nên bong bóng chữ và tiếng luôn khớp.
    const L = PhaoGiongMoc.loi, CHOC = L.choc, DAP = L.dap;
    const loi = k => boc(L[k]), thuong = c => c[0].toLowerCase() + c.slice(1);

    // ---------- Sảnh ----------
    let van = null, canhMo = null;
    const taiCanh = () => canhMo ||= import('./phao-canh.js?v=4').catch(error => { canhMo = null; throw error; });
    const nut = (ten, ds, chon, nhan) => `<div class="hoi-seg" role="group" aria-label="${nhan}">${ds.map(([v, t]) => `<button type="button" data-${ten}="${v}" aria-pressed="${String(v) === String(chon)}">${t}</button>`).join('')}</div>`;
    function sanh(stage) {
        const moi = new URLSearchParams(location.search), ma = moi.get('hoi') === 'phao' ? B.clean(moi.get('ban')) : '';
        stage.innerHTML = `<div class="phao-sanh">
            <figure class="phao-bia"><img src="art/3d/phao-bia.webp?v=1" width="960" height="720" alt="Họ hàng ngồi quanh mâm, giữa mâm là dây pháo"></figure>
            <div class="phao-mo"><button class="btn btn-gold btn-lg" data-s="ngay">Chơi ngay</button><button class="btn btn-red btn-lg" data-s="ru">Rủ cả nhà</button><p class="phao-giai" data-s="tom"></p></div>
            <p class="hoi-lead">Tết đến, cả nhà ngồi quanh mâm chém gió. Ai xạo bị bắt, hoặc bắt trật, thì châm dây pháo của mình.</p>
            <div class="khung phao-chon">
                ${nut('kieu', [['bai', 'Úp bài'], ['xuc', 'Lắc bầu cua']], nho.kieu, 'Trò chơi')}
                <p class="phao-giai" data-s="giai">${GIAI[nho.kieu]}</p>
                <p class="phao-nhan">Kiểu chơi</p>
                ${cheDs(nho.che)}
                <p class="phao-giai" data-s="giaiche"></p>
                <p class="phao-nhan">Bạn ngồi mâm với bộ mặt nào?</p>
                <div class="phao-mat" role="group" aria-label="Nhân vật của bạn">${B.MAT_NGUOI.map(m => `<button type="button" data-mat="${m}" aria-pressed="${m === nho.mat}"><img src="${anhMat(m)}" alt="" width="60" height="66" loading="lazy"><span>${B.TEN_MAT[m]}</span></button>`).join('')}</div>
                <p class="phao-nhan">Chơi với họ hàng ngay trên máy</p>
                ${nut('so', [3, 4, 5, 6].map(n => [n, n + ' người']), nho.so, 'Số người một mâm')}
                <button class="btn btn-gold btn-lg btn-block" data-s="solo">Trải chiếu, chơi luôn</button>
                <p class="phao-nhan">Hoặc rủ người thật, mỗi người một điện thoại, có nhắn tin và gọi thoại</p>
                <label class="hoi-field">Tên bạn<input class="input-field" data-s="ten" maxlength="20" autocomplete="nickname" value="${esc(nho.ten)}" placeholder="Ví dụ: Tí nhà bà Tư"></label>
                <button class="btn btn-red btn-lg btn-block" data-s="mo">Mở bàn rủ cả nhà</button>
                <form class="gop-vao" data-s="vao"><input class="input-field" data-s="ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn" value="${esc(ma)}"><button class="btn">Vào bàn</button></form>
            </div>
        </div>`;
        const $ = s => stage.querySelector(`[data-s=${s}]`);
        const veChe = () => {
            $('giaiche').textContent = CHE_GIAI[nho.che][1];
            const phe = nho.che === 'phe', so = phe ? (nho.so >= 5 ? 6 : 4) : nho.so; // hai phe phải bằng người
            stage.querySelectorAll('[data-so]').forEach(b => { b.hidden = phe && Number(b.dataset.so) % 2 === 1; b.setAttribute('aria-pressed', String(Number(b.dataset.so) === so)); });
            $('tom').textContent = `Chơi ngay với họ hàng trên máy: ${TEN_KIEU[nho.kieu].toLowerCase()}, ${TEN_CHE[nho.che]}, ${so} người. Đổi ở bên dưới.`;
        };
        veChe();
        for (const k of ['kieu', 'che', 'so', 'mat']) stage.querySelectorAll(`[data-${k}]`).forEach(b => {
            b.onclick = () => { stage.querySelectorAll(`[data-${k}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); nho[k] = k === 'so' ? Number(b.dataset[k]) : b.dataset[k]; luu(); keu('click'); if (k === 'kieu') $('giai').textContent = GIAI[nho.kieu]; if (k !== 'mat') veChe(); };
        });
        $('solo').onclick = $('ngay').onclick = () => choi(B.solo({ kieu: nho.kieu, che: nho.che, soNguoi: nho.so, ten: $('ten').value.trim().slice(0, 20) || B.TEN_MAT[nho.mat], mat: nho.mat }));
        // Có tên rồi thì mở bàn luôn; chưa có thì đưa tới ô gõ tên.
        $('ru').onclick = () => { if (ChoiBan.tenSach($('ten').value)) return $('mo').click(); $('ten').scrollIntoView({ block: 'center', behavior: kit.calm() ? 'auto' : 'smooth' }); $('ten').focus({ preventScroll: true }); App.showToast('Gõ tên bạn rồi bấm Mở bàn rủ cả nhà.'); };
        const ngoi = async (b, lam) => {
            const ten = ChoiBan.tenSach($('ten').value) || ''; if (!ten) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('ten').focus(); return; }
            if (stage.dataset.dangVao) { App.showToast('Đang vào bàn rồi, đợi một chút nha.'); return; }
            stage.dataset.dangVao = '1'; nho.ten = ten; luu(); const cu = b.textContent; b.disabled = true; b.textContent = 'Đang kê mâm…';
            try { const t = await lam(ten); if (!stage.isConnected || !stage.contains(b)) { t.leave(); return; } choi(t); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error?.message || '') ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); }
            finally { delete stage.dataset.dangVao; if (b.isConnected) { b.disabled = false; b.textContent = cu; } }
        };
        $('mo').onclick = e => ngoi(e.currentTarget, ten => B.create(ten, { t: nho.kieu, c: nho.che, m: true, so: nho.so, b: true }, nho.mat));
        $('vao').onsubmit = e => { e.preventDefault(); const m = B.clean($('ma').value); if (!B.valid(m)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; } ngoi(e.target.querySelector('button'), ten => B.join(m, ten, nho.mat)); };
        taiCanh().catch(() => {}); // tải trước cảnh 3D để bấm chơi là có ngay
    }

    // ---------- Màn chơi ----------
    function choi(table) {
        van?.dong(true);
        const nen = document.createElement('div'); nen.className = 'phao-san'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-modal', 'true'); nen.setAttribute('aria-label', 'Nổ Như Pháo');
        nen.innerHTML = `<div class="phao-canh"><canvas aria-label="Mâm chơi: họ hàng ngồi quanh mâm"></canvas><div class="phao-the-ds" data-c="the"></div>
                <header class="phao-tren"><button class="phao-tron" data-c="thoat" aria-label="Rời bàn">✕</button><p class="phao-bien" data-c="bien"></p>
                    <button class="phao-tron" data-c="thoai" data-b="thoai" aria-label="Gọi thoại" hidden><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>
                    <button class="phao-tron" data-c="noi" aria-label="Chọc nhau, nhắn tin"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><i data-c="moi" hidden></i></button>
                    <button class="phao-tron" data-c="tieng"></button><button class="phao-tron" data-c="luat" data-hd-mo="phao" aria-label="Cách chơi">?</button></header>
                <div class="phao-nhat" data-c="nhat" aria-live="polite"></div>
                <div class="phao-meo khung" data-c="meo" role="note" hidden></div>
                <p class="phao-day" data-c="day" hidden></p>
                <div class="phao-chu" data-c="chu" aria-live="assertive"></div>
                <div class="phao-nho" data-c="nhobui" hidden></div>
                <span class="phao-loi-toi" data-c="loi" hidden></span>
                <div class="phao-tai" data-c="tai"><img src="art/3d/dau-cool.webp?v=gam1" width="380" height="338" alt=""><b>Đang dọn mâm…</b></div>
            </div>
            <div class="phao-duoi" data-c="duoi"></div>
            <div class="phao-bang" data-c="bang" hidden><div data-c="bangthan"></div><div class="phao-am" data-c="am" hidden><span>Nhạc nền</span></div></div>
            <div class="phao-thoai" data-c="bthoai" hidden></div>
            <div class="phao-ket" data-c="ket" hidden></div>`;
        document.body.append(nen); document.body.classList.add('gop-dang-choi');
        const $ = s => nen.querySelector(`[data-c=${s}]`), ve = nen.querySelector('canvas');
        let canh = null, closed = false, dien = 0, choDo = { vong: 0, den: 0 }, chon = [], matChon = 0, dau = false, nuoc = false, conChon = -1, soChon = 1, khung = 0, chat = [], chatThay = {}, emoThay = {}, moiTin = 0, ketHien = false, bongHen = {}, xepLan = '', nhatKy = [];
        const me = () => table.me, S = () => table.S, seats = () => table.seats();
        // Trước ván (bàn trực tiếp) thì người đang chờ ngồi quanh mâm, có thẻ tên và bong bóng như trong ván.
        const trongCho = () => !table.local && !S();
        const choNgoi = () => { const ds = Object.entries(table.data?.ghe || {}).filter(([, x]) => x && x.on !== false).map(([i, x]) => ({ n: x.n, face: B.MAT_NGUOI[x.m] || 'ti', ghe: Number(i) })), rieng = P.tenRieng(ds); return ds.map((x, k) => ({ ...x, goc: x.n, n: rieng[k] })); };
        const ngoiDs = () => trongCho() ? choNgoi() : seats();
        const toiG = () => trongCho() ? Math.max(0, choNgoi().findIndex(x => x.ghe === table.seat)) : me();
        const ten = g => g === me() ? 'Bạn' : seats()[g]?.n || 'Ai đó', tenGiua = g => g === me() ? 'bạn' : ten(g), mat = g => ngoiDs()[g]?.face || 'ti';
        const san = () => !closed && !dien && table.connected !== false;
        const thap = matchMedia('(max-height:700px) and (orientation:portrait), (max-height:380px) and (orientation:landscape)'), hep = matchMedia('(max-width:380px)');
        const tua = () => !!table.dangTua?.(), cho = ms => nghi(tua() ? ms * .35 : ms);
        const doiNhip = () => canh?.tocDo(tua() ? 2.5 : 1);
        const choLai = s => { dong(true); choi(B.solo({ kieu: s.kieu, che: s.che, soNguoi: s.n, ten: table.seats()[0]?.n, mat: table.seats()[0]?.face })); };

        // ----- Lời nói -----
        function noi(g, chu, giay = 2.2, tieng = chu, nang = 1) {
            if (closed || g === null || g === undefined) return;
            const q = g === toiG() ? $('loi') : nen.querySelector(`.phao-the[data-g="${g}"] q`); if (!q) return;
            q.textContent = chu; q.hidden = false; q.classList.remove('hien'); void q.offsetWidth; q.classList.add('hien');
            if (g !== toiG()) keoVao(q.parentElement);
            clearTimeout(bongHen[g]); bongHen[g] = setTimeout(() => { q.hidden = true; }, giay * (tua() ? 500 : 1000));
            canh?.noi(g, Math.min(1.8, chu.length * .06));
            if (!tua()) try { PhaoGiong.say(mat(g), tieng, { nang }); } catch { /* Không có giọng cũng được. */ } // đang tua thì giọng chồng nhau
        }
        function keoVao(t) { // bong bóng của người ngồi sát mép được kéo vào trong màn
            const q = t.firstElementChild; if (!q || q.hidden || !t.dataset.p) return;
            const [x, y] = t.dataset.p.split(',').map(Number), nua = q.offsetWidth / 2, rong = ve.clientWidth;
            t.classList.toggle('duoi', y - q.offsetHeight - 40 < mepTren + 2); // sát biển món thì nói xuống phía dưới thẻ tên
            q.style.translate = Math.round(Math.max(6 + nua - x, Math.min(0, rong - 6 - nua - x))) + 'px';
        }
        function chu(noiDung, lop = '', giay = 1.6) { // chữ to đóng dấu giữa màn
            const h = $('chu'), e = document.createElement('p'); e.className = lop; e.innerHTML = noiDung; h.replaceChildren(e); setTimeout(() => e.remove(), giay * 1000);
        }

        // Người đi sau, chỉ chỉ ra khi còn từ ba người: còn hai thì ai cũng biết.
        const nguoiKe = s => (s && P.nguoiSong(s).length > 2 ? P.keTiep(s) : -1);

        // ----- Thẻ tên trên đầu từng người -----
        function veThe() {
            const s = S(), ds = ngoiDs(), h = $('the'), minh = toiG(); if (!ds.length) { h.innerHTML = ''; h.dataset.k = ''; return; }
            const hai = (s?.che || table.data?.luat?.c) === 'phe';
            const khoaThe = ds.map(x => x.n + x.face).join('|') + minh + (s ? '' : 'cho') + hai;
            if (h.dataset.k !== khoaThe) { h.dataset.k = khoaThe; h.innerHTML = ds.map((x, g) => g === minh ? '' : `<div class="phao-the" data-g="${g}"><q hidden></q><span class="phao-ten"><b>${esc(x.goc || x.n)}</b>${x.goc && x.n !== x.goc ? `<u>${esc(x.n.slice(x.goc.length + 3))}</u>` : ''}<em></em></span><span class="phao-ong" role="img"></span></div>`).join(''); }
            h.classList.toggle('gon', ds.length > 4 && (ve.clientWidth < 400 || ve.clientHeight < 400)); // bàn đông, mâm hẹp: thẻ tên xếp gọn
            const thanh = nen.querySelector('.phao-tren'), dong_ = $('nhat').lastElementChild || thanh; if (thanh) mepTren = dong_.getBoundingClientRect().bottom - ve.getBoundingClientRect().top + 4; // thẻ tên đứng dưới dòng nhắc, cộng cả nhịp nảy của thẻ đang tới lượt
            ds.forEach((x, g) => {
                const t = h.querySelector(`[data-g="${g}"]`); if (!t) return;
                const tong = s?.ong || P.ONG, con = s ? tong - s.dot[g] : tong, chet = s && !s.song[g];
                t.classList.toggle('phe0', hai && P.phe(g) === 0); t.classList.toggle('phe1', hai && P.phe(g) === 1);
                t.classList.toggle('luot', !!s && s.pha === 'choi' && s.luot === g); t.classList.toggle('chet', !!chet); t.classList.toggle('vang', !!x.off);
                t.querySelector('.phao-ong').innerHTML = chet || !s ? '' : ong(con, tong); t.querySelector('.phao-ong').setAttribute('aria-label', `còn ${con} quả trong ống${hai ? ', phe ' + TEN_PHE[P.phe(g)] : ''}`);
                t.querySelector('em').textContent = !s ? '' : chet ? 'Ám khói' : x.off ? 'đang nối lại' : s.che === 'giaothua' && s.nhot[g] ? `Nhọ ${s.nhot[g]}` : s.kieu === 'bai' && s.pha === 'choi' ? `${s.con[g]} lá` : '';
                const ten_ = t.querySelector('.phao-ten'), ong_ = t.querySelector('.phao-ong'); ten_.classList.toggle('ke-sau', g === nguoiKe(s)); t.dataset.w = Math.max(ten_.offsetWidth, ong_.offsetWidth); t.dataset.h = ten_.offsetHeight + ong_.offsetHeight + 3;
            });
        }
        let mepTren = 56; // đáy của thanh trên cùng, tính trong khung mâm; thẻ tên không leo quá mép này
        const ong = (con, tong) => Array.from({ length: tong }, (_, i) => `<i class="${i < con ? 'con' : ''}"></i>`).join('');
        function theoNguoi() { // thẻ tên đi theo đầu nhân vật khi máy quay lia
            if (closed) return; khung = requestAnimationFrame(theoNguoi);
            if (!canh) return;
            const w = ve.clientWidth, s = S(), lam = s?.pha === 'dot' ? s.thua : s?.pha === 'choi' ? s.luot : -1, ds = [];
            for (const t of $('the').children) {
                const g = Number(t.dataset.g), p = canh.viTri(g); if (!p) continue;
                ds.push({ t, x: p.x, y: Math.max(96, p.y), rong: Number(t.dataset.w) || 90, cao: Number(t.dataset.h) || 34, uuTien: g === lam ? 1 : 0, truoc: t.dataset.l ? t.dataset.l.split(',').map(Number) : null });
            }
            for (const a of P.xepThe(ds, { rong: w, tren: mepTren, duoi: ve.clientHeight - 40 })) {
                const x = Math.round(a.x), y = Math.round(a.y), k = x + ',' + y; a.t.dataset.l = a.lech.map(Math.round).join();
                if (a.t.dataset.p !== k) { a.t.dataset.p = k; a.t.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; keoVao(a.t); }
            }
        }

        // ----- Biển trên cùng và dây pháo -----
        function veBien() {
            const s = S(), b = $('bien');
            if (!s || !s.vong) { b.innerHTML = `<span><b>${TEN_KIEU[table.data?.luat?.t || s?.kieu || nho.kieu]}</b><small>${TEN_CHE[table.data?.luat?.c || s?.che || nho.che]}</small></span>`; $('day').hidden = true; return; }
            const cuoi = s.che === 'giaothua' && s.vong === P.VAN_GIAO_THUA;
            const chieu = P.nguoiSong(s).length > 2 ? ` <i class="vong-muiten${s.chieu < 0 ? ' nguoc' : ''}" role="img" aria-label="lượt đi ${s.chieu < 0 ? 'ngược' : 'theo'} chiều kim đồng hồ"></i>` : '';
            const vong = (s.che === 'giaothua' ? `vòng ${s.vong}/${P.VAN_GIAO_THUA}` : `vòng ${s.vong}`) + chieu;
            b.innerHTML = s.kieu === 'bai' ? `<img src="${anhMon(s.mon)}" alt=""><span><b>${esc(P.MON[s.mon])}</b><small>Món ${vong}</small></span>` : `<img src="${anhCon(s.mon)}" alt=""><span><b>${esc(P.CON[s.mon])}</b><small>Con lộc ${vong}</small></span>`;
            const d = $('day'); d.hidden = !(s.pha === 'choi' || s.pha === 'lat' || s.pha === 'dot'); const n = P.daiDay(s), bc = bienCo(s.le);
            const doi = cuoi || (s.le === 'oan' && s.pha === 'dot' && s.thua === s.bat);
            d.innerHTML = `${bc ? `<small>${bc.y}</small>` : ''}Dây pháo <b>${n}</b> quả${doi ? ' (gấp đôi)' : ''}`; d.classList.toggle('nong', n >= s.ong * 7 / 12); d.classList.toggle('bc', !!bc);
        }

        // ----- Bảng dưới -----
        // Trạng thái nào cũng dùng một khung (bạn và bùa, câu nhắc, vùng chơi, bộ mặt, một hàng nút) cao y như nhau,
        // nên mâm phía trên không phải co giãn theo từng lượt.
        const toiLuot = () => S()?.pha === 'choi' && S().luot === me() && me() >= 0;
        let lucDa = '', lucNao = 0;
        function veDuoi() {
            const h = $('duoi'), s = S(); if (closed) return;
            if (!table.local && !s) return veCho(h);
            veNhat();
            if (s && me() < 0) { h.className = 'phao-duoi'; h.innerHTML = '<p class="phao-bao">Bạn đang ngồi xem. Ván sau vào chung nhé.</p>'; return; }
            const g = s ? me() : toiG(), kieu = s?.kieu || table.data?.luat?.t || nho.kieu, chet = !!s && !s.song[g];
            const o = !s ? { loi: 'Đang chia bài…', giua: kieu === 'bai' ? laUp() : vienDs(), nut: choDoi('') }
                : s.pha === 'dot' && s.thua === g ? veCham(s, g)
                : P.coTheDo(s, g) ? veDo(s, g)
                : chet ? veChet(s)
                : kieu === 'bai' ? bai(s, g) : xuc(s, g);
            // Tới lúc bạn quyết thì bảng sáng lên, có tiếng chuông nhỏ và rung nhẹ đúng một lần.
            const luc = !s || chet ? '' : toiLuot() ? `l${s.vong}.${s.up.length}` : s.pha === 'dot' && s.thua === g ? `d${s.vong}` : P.coTheDo(s, g) ? `o${s.vong}` : '';
            if (luc && luc !== lucDa) { lucNao = Date.now(); keu('denluot', { vol: .45 }); rungMay(25); }
            lucDa = luc;
            h.className = `phao-duoi dang-choi${luc ? ' toi-luot' : ''}${luc && Date.now() - lucNao < 1400 ? ' moi-toi' : ''}`;
            h.innerHTML = `<i class="phao-gio" hidden></i>${minhToi(s, g, chet)}<p class="phao-bao phao-loi"><span>${o.loi}</span></p><div class="phao-giua">${o.giua || ''}</div>${thap.matches ? '' : `<div class="phao-phu">${o.phu || ''}</div>`}<div class="phao-nut">${o.nut || ''}</div>`;
            const bar = h.querySelector('.phao-gio'); if (bar) gio(bar);
            h.querySelectorAll('[data-h]').forEach(b => { b.onclick = () => bam(b.dataset.h, b); });
            veMeo(s, g);
        }
        // Lần đầu tới lượt thì nói ngắn ba lá bùa làm gì; bấm "Hiểu rồi" hay đi một nước là thôi.
        function veMeo(s, g) {
            const h = $('meo'), hien = !!s && typeof HuongDan === 'undefined' && !nho.hoc.bua && !dien && toiLuot() && s.song[g]; // đợi diễn xong mới hiện
            if (h.hidden !== !hien) h.hidden = !hien;
            if (!hien || h.firstChild) return;
            const dong_ = (k, chu2) => `<li><svg viewBox="0 0 24 24" aria-hidden="true">${HINH_BUA[k]}</svg><span><b>${NGAN_BUA[k]}</b> ${chu2}</span></li>`;
            h.innerHTML = `<b>${s.che === 'phe' ? 'Bốn' : 'Ba'} lá bùa, mỗi lá dùng một lần</b><ul>${dong_('nuoc', 'Bạn phải châm thì hắt, dây còn một nửa.')}${dong_('soi', `Soi trộm 1 ${s.kieu === 'bai' ? 'lá' : 'viên'} của người vừa đi.`)}${dong_('dau', 'Bật trước khi đi, dây dài thêm 2 quả.')}${s.che === 'phe' ? dong_('do', 'Người cùng phe sắp châm, bạn châm giùm.') : ''}</ul><button type="button" class="btn btn-gold">Hiểu rồi</button>`;
            h.querySelector('button').onclick = () => { hocBua(); keu('click'); };
        }
        const hocBua = () => { if (!nho.hoc.bua) { nho.hoc.bua = 1; luu(); } $('meo').hidden = true; };
        const dungDuoc = (s, g, k) => k === 'nuoc' ? s.pha === 'dot' && s.thua === g : k === 'do' ? P.coTheDo(s, g) : toiLuot() && (k === 'soi' ? !!s.cuoi && s.cuoi.g !== g && !table.nhin : !s.phaiBat);
        function minhToi(s, g, chet) {
            const tong = s?.ong || P.ONG, con = s ? tong - s.dot[g] : tong, hai = s?.che === 'phe', nhot = chet || !!s?.nhot[g];
            const bua = ['nuoc', 'soi', 'dau', ...(hai ? ['do'] : [])].map(k => {
                const co = !s || !!(k === 'do' ? s.do[g] : s.bua[g][k]), dung = !!s && co && !chet && dungDuoc(s, g, k), bat = co && ((k === 'nuoc' && nuoc) || (k === 'dau' && dau));
                return `<button type="button" class="phao-chip${co ? '' : ' het'}${dung ? ' dung-duoc' : ''}" data-h="bua" data-b="${k}" aria-pressed="${!!bat}" aria-label="${TEN_BUA[k]}, ${co ? 'còn' : 'đã dùng'}"><svg viewBox="0 0 24 24" aria-hidden="true">${HINH_BUA[k]}</svg><span>${NGAN_BUA[k]}</span></button>`;
            }).join('');
            return `<div class="phao-minh${hai ? ' phe' + P.phe(g) : ''}${g === nguoiKe(s) ? ' ke-sau' : ''}"><img id="b-mat" class="${nhot ? 'nhot' : ''}" src="${anhMat(mat(g), nhot ? 'gat' : 'hoi')}" alt=""><div><b>${chet ? 'Ám khói rồi' : hai ? `Phe ${TEN_PHE[P.phe(g)]}` : `Ống còn ${con}`}</b><span class="phao-ong to" role="img" aria-label="ống còn ${con} quả">${chet ? '' : ong(con, tong)}</span></div><div class="phao-bua" aria-label="Bùa, mỗi ván một lần">${bua}</div></div>`;
        }
        // Câu nhắc luôn nhắc lại người vừa đi nói gì, khỏi phải nhớ bong bóng thoại đã tắt.
        const cauDoan = s => `<b>${esc(ten(s.cuoi.g))}</b> ${s.kieu === 'bai' ? `úp ${s.cuoi.c.length} lá, nói là <b>${esc(P.MON[s.mon])}</b>` : `đoán cả bàn có ít nhất <b>${s.cuoi.so} ${esc(P.CON[s.cuoi.con])}</b>`}.`;
        function loiBan(s, g) {
            if (s.pha === 'choi' && s.luot === g) {
                if (table.nhin) return `Soi trộm một ${s.kieu === 'bai' ? 'lá' : 'viên'} của ${esc(ten(table.nhin.d))}: <img src="${s.kieu === 'bai' ? anhMon(table.nhin.v) : anhCon(table.nhin.v)}" alt=""> <b>${esc((s.kieu === 'bai' ? P.MON : P.CON)[table.nhin.v])}</b>`;
                if (s.phaiBat) return `${s.cuoi ? cauDoan(s) + ' ' : ''}Hết đường rồi, hô “Xạo!” thôi.`;
                if (s.kieu === 'bai') return s.cuoi ? `${cauDoan(s)} Tin thì úp tiếp, không thì hô “Xạo!”.` : `Bạn mở màn. Úp 1 đến ${P.TOI_DA} lá, nói là <b>${esc(P.MON[s.mon])}</b>.`;
                return s.cuoi ? `${cauDoan(s)} Đoán cao hơn, hoặc hô “Xạo!”.` : 'Bạn mở màn. Chọn con rồi đoán đi!';
            }
            if (s.pha === 'choi') return s.cuoi ? cauDoan(s) : `${esc(ten(s.luot))} mở màn vòng này.`;
            if (s.pha === 'lat') return 'Lật lên coi nào…';
            if (s.pha === 'dot') return `${esc(ten(s.thua))} chuẩn bị châm pháo…`;
            return s.pha === 'het' ? 'Hết ván.' : 'Sắp chia vòng mới…';
        }
        const loiCho = s => {
            const g = s.pha === 'choi' ? s.luot : s.pha === 'dot' ? s.thua : -1;
            if (g >= 0 && seats()[g]?.off) return `${esc(ten(g))} đang nối lại, máy đánh giùm`;
            if (s.pha === 'choi') return `${s.cuoi?.g === me() ? 'Đã chốt. ' : ''}Đợi ${esc(ten(s.luot))}`;
            return s.pha === 'het' ? 'Hết ván' : ''; // lật, châm, chia: câu nhắc phía trên đã nói rồi, ở đây chỉ ba chấm
        };
        const choDoi = chu2 => `<span class="phao-doi">${chu2}<i></i><i></i><i></i></span>`;
        const chocNhanh = () => `<div class="phao-choc-nhanh" role="group" aria-label="Chọc cả mâm">${CHOC.slice(0, 3).map(c => `<button type="button" data-h="choc" data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
        const nutXao = (s, g) => toiLuot() && s.cuoi && s.cuoi.g !== g ? `<button class="btn btn-red btn-lg phao-xao" data-h="bat" ${san() ? '' : 'disabled'}>Xạo!</button>` : '';
        function veCham(s, g) {
            const day = P.daiDay(s), dd = nuoc && s.bua[g].nuoc ? Math.ceil(day / 2) : day, co = Math.round(P.nguyCo(s.dot[g], dd, s.ong) * 100), con = s.ong - s.dot[g];
            // Còn người nhà đỡ được thì nút châm đợi ba giây, kẻo bấm vội người ta chưa kịp đỡ.
            const coDo = P.nguoiSong(s).some(x => P.coTheDo(s, x));
            if (coDo && choDo.vong !== s.vong) { choDo = { vong: s.vong, den: Date.now() + 3200 }; setTimeout(() => { if (!closed && !dien) veDuoi(); }, 3300); }
            const doi = coDo && Date.now() < choDo.den;
            return {
                loi: doi ? `Châm dây <b>${dd} quả</b>. Đợi coi người nhà có đỡ không…` : `Bạn phải châm dây <b>${dd} quả</b>.`,
                phu: s.bua[g].nuoc ? '<p class="phao-ghi">Hắt gáo nước thì dây chỉ còn một nửa.</p>' : '',
                giua: `<div class="phao-xacsuat"><p><b class="phao-co">${co}%</b> cơ nổ</p><span class="phao-cay" role="img" aria-label="châm ${dd} trong ${con} quả còn lại">${Array.from({ length: con }, (_, i) => `<i class="${i < dd ? 'cham' : ''}"></i>`).join('')}</span><small>${con} quả còn trong ống, có đúng một quả đùng</small></div>`,
                nut: `${s.bua[g].nuoc ? `<button class="btn" data-h="nuoc" aria-pressed="${nuoc}">${nuoc ? 'Đã cầm gáo nước' : 'Hắt gáo nước'}</button>` : ''}<button class="btn btn-gold btn-lg phao-cham" data-h="cham" ${san() && !doi ? '' : 'disabled'}>Châm ngòi</button>`
            };
        }
        function veDo(s, g) {
            const day = P.daiDay(s), ho = Math.round(P.nguyCo(s.dot[s.thua], day, s.ong) * 100), tui = Math.round(P.nguyCo(s.dot[g], day, s.ong) * 100);
            return {
                loi: `<b>${esc(ten(s.thua))}</b> cùng phe sắp châm dây <b>${day} quả</b>. Đỡ giùm không?`,
                phu: '<p class="phao-ghi">Mỗi ván bạn đỡ được một lần.</p>',
                giua: `<div class="phao-so-sanh"><p><small>${esc(ten(s.thua))} châm</small><b>${ho}%</b><small>cơ nổ</small></p><p class="toi"><small>Bạn đỡ</small><b>${tui}%</b><small>cơ nổ</small></p></div>`,
                nut: `<button class="btn btn-gold btn-lg phao-cham" data-h="do" ${san() ? '' : 'disabled'}>Đỡ giùm ${esc(ten(s.thua))}</button>`
            };
        }
        // Bị loại rồi vẫn biết bao giờ tới lượt chơi lại: còn mấy người, ai đã sẵn sàng, có tua phần máy đấu được không.
        function veChet(s) {
            const con = P.nguoiSong(s).length, het = s.pha === 'het';
            const loi = het ? 'Hết ván rồi.' : s.che === 'phe' ? `Ngồi coi nha. Còn <b>${con} người</b>, phe nào hết người trước thì thua.` : `Ngồi coi nha. Còn <b>${con} người</b>, tới khi còn một là hết ván.`;
            const giua = `<div class="phao-choc-luoi">${CHOC.slice(0, thap.matches ? 2 : 4).map(c => `<button type="button" data-h="choc" data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
            if (het) return { loi, giua, nut: choDoi('Hết ván') };
            if (table.local) return { loi, giua, nut: `<button class="btn" data-h="tua" aria-pressed="${!!table.nhanh}">${table.nhanh ? 'Đang tua nhanh' : 'Tua nhanh'}</button><button class="btn btn-gold btn-lg" data-h="moi">Chơi ván mới</button>` };
            const ss = table.sanSang(), n = table.nguoiThat(), chu2 = table.isHost();
            const nutTua = n?.ngoai ? `<button class="btn" data-h="tua" aria-pressed="${n.toi}">${n.da === n.tong ? 'Đang tua nhanh' : n.da ? `Tua nhanh ${n.da}/${n.tong}` : 'Tua nhanh'}</button>` : '';
            const nutSan = chu2 ? '' : ss.toi ? '<button class="btn" disabled>Đã sẵn sàng</button>' : '<button class="btn btn-gold btn-lg" data-h="san">Sẵn sàng ván sau</button>';
            const phu = n?.ngoai && n.da > 0 && n.da < n.tong ? (n.toi ? 'Đợi người kia đồng ý tua.' : 'Có người muốn tua nhanh. Bấm để đồng ý.') : chu2 && ss.tong ? `Đã sẵn sàng ván sau: ${ss.da}/${ss.tong}` : ss.toi ? 'Chủ mâm thấy rồi. Cứ ngồi coi tiếp.' : '';
            return { loi, giua, phu: phu && `<p class="phao-ghi">${phu}</p>`, nut: nutSan + nutTua || choDoi('Bạn giữ mâm, ván sau chia tiếp') };
        }
        const laUp = () => `<div class="phao-tay" style="--n:${P.TAY}">${'<i class="phao-la up"></i>'.repeat(P.TAY)}</div>`;
        function bai(s, g) {
            const tay = table.tay, daUp = new Set(s.up.filter(u => u.g === g).flatMap(u => u.c)), toi = toiLuot(), danh = toi && !s.phaiBat;
            chon = chon.filter(p => !daUp.has(p)); if (!toi) chon = [];
            const la = tay ? tay.map((m, p) => daUp.has(p) ? '' : `<button type="button" class="phao-la${chon.includes(p) ? ' chon' : ''}${P.dungLa(s, m) ? ' dung' : ''}" data-h="la" data-p="${p}" ${danh ? '' : 'disabled'} aria-pressed="${chon.includes(p)}" aria-label="${esc(P.MON[m])}${P.dungLa(s, m) ? ', đúng món' : ''}"><img src="${anhMon(m)}" alt=""><span>${esc(P.MON[m])}</span></button>`).join('') : '';
            const conLa = P.TAY - daUp.size;
            return {
                loi: loiBan(s, g),
                giua: !tay ? laUp() : conLa ? `<div class="phao-tay" style="--n:${conLa}">${la}</div>` : '<p class="phao-bao">Bạn đã úp hết bài.</p>',
                phu: danh ? vemat() : toi ? '' : chocNhanh(),
                nut: toi ? `${danh ? vemat1() : ''}${nutXao(s, g)}${danh ? `<button class="btn btn-gold btn-lg" data-h="up" ${chon.length && san() ? '' : 'disabled'}>${chon.length ? `Úp ${chon.length} lá` : 'Chọn lá để úp'}</button>` : ''}` : choDoi(loiCho(s))
            };
        }
        const vienDs = (tay = [], loc = -1, toi = false) => `<div class="phao-vien" aria-label="Bát của bạn">${tay.length ? tay.map(v => `<i class="${v === loc ? 'loc' : ''}${toi && (v === conChon || v === loc) ? ' hop' : ''}"><img src="${anhCon(v)}" alt="${esc(P.CON[v])}"></i>`).join('') : '<i class="up"></i>'.repeat(P.TAY)}</div>`;
        function xuc(s, g) {
            const tay = table.tay || [], toi = toiLuot(), danh = toi && !s.phaiBat;
            let so = '', chonCon = '';
            if (danh) {
                if (conChon < 0 || conChon === s.mon || !P.thapNhat(s, conChon)) { const dem = Array.from({ length: 6 }, (_, c) => tay.filter(v => v === c).length); conChon = [0, 1, 2, 3, 4, 5].filter(c => c !== s.mon && P.thapNhat(s, c)).sort((a, b) => dem[b] - dem[a])[0] ?? -1; }
                const itNhat = conChon >= 0 ? P.thapNhat(s, conChon) : 0; soChon = Math.max(itNhat, Math.min(P.tongVien(s), soChon || itNhat)); if (!s.cuoi && soChon < 2) soChon = Math.max(itNhat, 2);
                so = `<div class="phao-so" role="group" aria-label="Số con"><button type="button" data-h="bot" aria-label="Bớt một" ${soChon > itNhat ? '' : 'disabled'}>−</button><b>${soChon}</b><button type="button" data-h="them" aria-label="Thêm một" ${soChon < P.tongVien(s) ? '' : 'disabled'}>+</button></div>`;
                chonCon = `<div class="phao-con" role="group" aria-label="Con gì">${P.CON.map((c, i) => `<button type="button" data-h="con" data-c="${i}" aria-pressed="${i === conChon}" ${i === s.mon || !P.thapNhat(s, i) ? 'disabled' : ''} aria-label="${c}"><img src="${anhCon(i)}" alt=""></button>`).join('')}</div>`;
            }
            return {
                loi: loiBan(s, g),
                giua: vienDs(tay, P.conLoc(s), toi) + (danh ? chonCon : s.cuoi ? `<p class="phao-dang-doan">Đang đoán <b>${s.cuoi.so}</b><img src="${anhCon(s.cuoi.con)}" alt="${esc(P.CON[s.cuoi.con])}"></p>` : ''),
                phu: danh ? vemat() : toi ? '' : chocNhanh(),
                nut: toi ? `${danh ? vemat1() : ''}${nutXao(s, g)}${danh ? so + (conChon >= 0 ? `<button class="btn btn-gold btn-lg" data-h="keu" ${san() ? '' : 'disabled'}><span>Đoán</span> <span>${soChon} ${P.CON[conChon]}</span></button>` : '') : ''}` : choDoi(loiCho(s))
            };
        }
        // Máy thấp thì năm bộ mặt gom thành một nút cạnh hàng nút bấm, chạm là đổi mặt kế.
        const vemat = () => thap.matches ? '' : `<div class="phao-vemat" role="group" aria-label="Làm bộ mặt gì"><span>Bộ mặt:</span>${P.MAT.map((m, i) => `<button type="button" data-h="mat" data-m="${i}" aria-pressed="${i === matChon}" aria-label="${m}" title="${m}">${matVe(i)}</button>`).join('')}</div>`;
        const vemat1 = () => thap.matches ? `<button type="button" class="phao-mat1" data-h="mat" data-m="${(matChon + 1) % P.MAT.length}" aria-label="Bộ mặt: ${P.MAT[matChon]}. Chạm để đổi">${matVe(matChon)}</button>` : '';
        function gio(bar) {
            const con = table.remaining(); if (con === null) return;
            const het = S().pha === 'dot' ? B.CHAM : B.LUOT; bar.hidden = false; bar.style.setProperty('--p', Math.max(0, con / het)); bar.classList.toggle('gap', con < 8000);
        }
        const dongHo = setInterval(() => { const bar = $('duoi').querySelector('.phao-gio'); if (bar && !dien) gio(bar); if (!table.local && table.connected === false) $('day').textContent = 'Mất mạng, đang nối lại…'; }, 500);

        async function bam(viec, b) {
            const s = S(); if (!s) return;
            if (viec === 'la') { const p = Number(b.dataset.p); chon = chon.includes(p) ? chon.filter(x => x !== p) : chon.length < P.TOI_DA ? [...chon, p] : [...chon.slice(1), p]; keu('click'); return veDuoi(); }
            if (viec === 'bua') {
                const k = b.dataset.b, g = me(); if (g < 0) return;
                if (!(k === 'do' ? s.do[g] : s.bua[g][k])) return App.showToast(`${TEN_BUA[k]} bạn dùng rồi. Mỗi ván một lần.`);
                if (k === 'do' || !s.song[g] || !dungDuoc(s, g, k)) return App.showToast(GIAI_BUA[k](s.kieu));
                if (k === 'dau' && !dau) App.showToast('Đã bật châm dầu: lượt này dây dài thêm 2 quả.');
                viec = k;
            }
            if (viec === 'mat') { matChon = Number(b.dataset.m); keu('tick'); canh?.bieuCam(me(), MAT_BIEU[matChon]); return veDuoi(); }
            if (viec === 'dau') { dau = !dau; keu(dau ? 'phao' : 'click', { vol: .4 }); return veDuoi(); }
            if (viec === 'nuoc') { nuoc = !nuoc; keu('click'); return veDuoi(); }
            if (viec === 'con') { conChon = Number(b.dataset.c); soChon = P.thapNhat(s, conChon); keu('click'); return veDuoi(); }
            if (viec === 'bot' || viec === 'them') { soChon += viec === 'them' ? 1 : -1; keu('tick'); return veDuoi(); }
            if (viec === 'choc') return choc(b.dataset.t);
            if (viec === 'tua') {
                keu('click');
                if (table.local) table.nhanh = !table.nhanh; else table.tua(!table.nguoiThat()?.toi).catch(() => App.showToast('Chưa báo được, thử lại nhé.', 'error'));
                doiNhip(); return veDuoi();
            }
            if (viec === 'san') { keu('click'); table.ready().catch(() => App.showToast('Chưa báo được, thử lại nhé.', 'error')); return veDuoi(); }
            if (viec === 'moi') { choLai(s); return; }
            if (!san()) return;
            let move = null;
            if (viec === 'up') move = { k: 'up', c: [...chon].sort((a, z) => a - z), mat: matChon, dau };
            if (viec === 'keu') move = { k: 'keu', so: soChon, con: conChon, mat: matChon, dau };
            if (viec === 'bat') move = { k: 'bat' };
            if (viec === 'soi') move = { k: 'soi', p: s.kieu === 'bai' ? boc(s.cuoi.c) : Math.floor(Math.random() * P.TAY) };
            if (viec === 'cham') move = { k: 'dot', nuoc: nuoc && s.bua[me()].nuoc };
            if (viec === 'do') move = { k: 'do' };
            if (!move) return;
            if (!$('meo').hidden) hocBua();
            nen.querySelectorAll('.phao-nut .btn, .phao-chip').forEach(x => { x.disabled = true; });
            const ok = await table.send(move);
            if (!ok) { App.showToast('Nước này không đi được, thử lại nhé.', 'error'); veDuoi(); return; }
            chon = []; dau = false; nuoc = false; if (viec !== 'soi') matChon = 0;
        }

        // ----- Dòng nhắc: một chuyện gần nhất trên mâm, chạm vào thì xem lại cả ván -----
        function ghi(e, s) {
            const a = g => `<b>${esc(ten(g))}</b>`, z = g => `<b>${esc(tenGiua(g))}</b>`;
            const them = (h, g) => { nhatKy.push({ h, g, vong: s.vong }); };
            const noiThem = h => { const d = nhatKy.at(-1); if (d) { d.h += ' · ' + h; d.g = -1; } else them(h, -1); };
            if (e.k === 'up') them(`${a(e.g)} úp ${e.so} lá, nói là <b>${esc(P.MON[s.mon])}</b>`, e.g);
            else if (e.k === 'keu') them(`${a(e.g)} đoán có ít nhất <b>${e.so} ${esc(P.CON[e.con])}</b>`, e.g);
            else if (e.k === 'bat') them(`${a(e.g)} hô “Xạo!” với ${z(e.d)}`, -1);
            else if (e.k === 'lat') { const h = `${a(e.bat)} bắt ${z(e.g)} · ${s.kieu === 'bai' ? `${a(e.g)} ${e.xao ? 'nói xạo' : 'nói thật'}` : `đếm được ${e.dem} ${esc(P.CON[e.con])}, ${e.xao ? `thiếu (cần ${e.so})` : `đủ ${e.so}`}`}`, d = nhatKy.at(-1); if (d) { d.h = h; d.g = -1; } else them(h, -1); }
            else if (e.k === 'do') noiThem(`${a(e.g)} đỡ giùm`);
            else if (e.k === 'dot') noiThem(`${a(e.g)} châm ${e.day} quả, ${e.no ? '<b>nổ!</b>' : 'không nổ'}`);
            else return;
            nhatKy = nhatKy.slice(-24); veNhat();
        }
        function veNhat() {
            const s = S(), g = me();
            // Câu vừa nói đã nằm ngay trên tay bài thì trên mâm chỉ để chuyện trước đó, khỏi đọc hai lần.
            const duoiTay = s?.pha === 'choi' && s.cuoi && g >= 0 && s.song[g] && !table.nhin;
            let d = nhatKy.at(-1); if (duoiTay && d && d.g === s.cuoi.g && d.vong === s.vong) d = nhatKy.at(-2);
            const h = $('nhat'), moi = d ? d.h : ''; if (h.dataset.k === moi) return; h.dataset.k = moi;
            h.innerHTML = d ? `<button type="button" aria-label="Xem lại diễn biến ván này">${d.h}</button>` : '';
            if (d) h.firstChild.onclick = () => moBang(true);
        }

        // ----- Diễn lại từng chuyện vừa xảy ra -----
        async function onEvent(su, s) {
            if (closed) return; dien++;
            try {
                for (const e of su) {
                    if (closed) return;
                    doiNhip();
                    if (e.k === 'vao') { nhatKy = []; veNhat(); await dungMam(); continue; }
                    if (e.k === 'up' || e.k === 'keu' || e.k === 'bat' || e.k === 'do') ghi(e, s);
                    if (e.k === 'chia') { if (e.vong === 1) { nhatKy = []; veNhat(); } await chia(e, s); }
                    else if (e.k === 'up' || e.k === 'keu') await noiBai(e, s);
                    else if (e.k === 'soi') { if (e.g === me()) { keu('flip'); } else { noi(e.g, loi('soi'), 1.8); keu('flip', { vol: .5 }); } canh?.cuChi(e.g, 'up'); await cho(e.g === me() ? 200 : 900); }
                    else if (e.k === 'bat') await batXao(e, s);
                    else if (e.k === 'mobat') { const mo = s.mo[e.g] || e.v; await canh?.moBat(e.g, mo, mo.map(v => v === s.cuoi.con || v === P.conLoc(s))); if (e.g === me()) veDuoi(); }
                    else if (e.k === 'lat') await ketLuan(e, s);
                    else if (e.k === 'do') await doPhao(e, s);
                    else if (e.k === 'dot') await chamPhao(e, s);
                    else if (e.k === 'soilai') await soiLai(e, s);
                    else if (e.k === 'het') setTimeout(() => ketVan(), 2400);
                    if (e.k === 'lat' || e.k === 'dot') ghi(e, s); // diễn xong mới ghi, kẻo lộ kết quả trước
                    veThe(); veBien();
                }
            } finally { dien--; if (!closed) { veThe(); veBien(); veDuoi(); } }
        }
        async function chia(e, s) {
            chon = []; matChon = 0; dau = false; nuoc = false; conChon = -1; soChon = 1;
            canh?.thuBai(); canh?.nhinVe(e.luot);
            seats().forEach((x, g) => { if (s.song[g]) { canh?.bieuCam(g, 'thuong'); if (!s.nhot[g]) canh?.tinhLai(g); } });
            if (s.kieu === 'xuc') canh?.lac(s.song); else { canh?.xepBat(false); keu('baichia'); setTimeout(() => keu('baichia', { pitch: 1.1 }), 180); setTimeout(() => keu('baixoe', { vol: .7 }), 380); }
            canh?.thoiTiet(e.le || null);
            const bc = bienCo(e.le);
            if (bc) { // biến cố ra trước, món của vòng ra sau
                keu('chieng'); chu(`<small>Vòng ${e.vong}, biến cố</small>${bc.ten}<small>${bc.y}</small>`, 'bc', 2.1);
                noi(e.luot, L.bc[P.BIEN_CO.indexOf(bc)], 2.4); veThe(); await cho(2200); if (closed) return;
            }
            canh?.dayDai(s.day);
            const cuoi = e.cuoi; muc(cuoi ? 3 : s.vong >= 4 ? 2 : 1);
            if (cuoi) { keu('chieng'); canh?.noHoa(8); chu('<small>Vòng cuối</small>Giao thừa!<small>Dây pháo gấp đôi</small>', 'vang', 2.2); }
            else chu(`<small>Vòng ${e.vong}</small><img src="${s.kieu === 'bai' ? anhMon(s.mon) : anhCon(s.mon)}" alt="">${s.kieu === 'bai' ? esc(P.MON[s.mon]) : 'Lộc ' + esc(P.CON[s.mon])}`, 'mon', 1.6);
            veThe(); veDuoi();
            if (e.vong === 1) seats().forEach((x, g) => { if (g !== me() && x.bot) setTimeout(() => noi(g, L['chao_' + x.face]?.[0] || 'Chơi thôi!', 1.7, undefined, 0), 600 + (g - 1) * 1500); });
            await cho(cuoi ? 2100 : s.kieu === 'xuc' ? 1600 : 1300);
        }
        async function noiBai(e, s) {
            let chu2, doan;
            if (e.k === 'up') { const c = L.mon[s.mon * 3 + e.so - 1], d = Math.random() < .5 ? loi('dan') : ''; chu2 = d ? `${d} ${thuong(c)}` : c; doan = d ? [d, c] : [c]; }
            else { const d = loi('it'), con = L.con[e.con]; chu2 = `${d} ${e.so} con ${con}`; doan = [d, L.dem[e.so - 1], con]; }
            if (e.dau) { const them = loi('dau'); chu2 += ' ' + them; doan.push(them); }
            noi(e.g, chu2, 2.8, doan);
            if (e.g !== me() || e.mat) canh?.bieuCam(e.g, MAT_BIEU[e.mat] || 'thuong', 3.2);
            if (e.mat === 2) canh?.cuChi(e.g, 'the'); if (e.mat === 4) canh?.cuChi(e.g, 'cuoi');
            if (e.k === 'up') canh?.up(e.g, e.so); else canh?.cuChi(e.g, e.mat === 2 ? 'the' : 'keu');
            canh?.dayDai(e.day); if (e.dau) keu('phao', { vol: .5 });
            canh?.nhinVe(s.luot); veThe(); veBien(); if (e.g === me()) veDuoi();
            await cho(e.g === me() ? 600 : 1100);
        }
        async function batXao(e) {
            noi(e.g, loi('bat'), 2, undefined, 2); canh?.cuChi(e.g, 'bat'); canh?.bieuCam(e.g, 'gian', 3); canh?.bieuCam(e.d, 'lo', 4); canh?.nhinVe(e.d);
            chu('Xạo!', 'xao', 1.2); keu('chop'); rungMay(60);
            await cho(1100);
        }
        async function ketLuan(e, s) {
            if (s.kieu === 'bai') {
                const dung = e.v.map(x => P.dungLa(s, x));
                await canh?.lat(e.v, dung);
            } else await cho(700);
            const xao = e.xao, thua = e.thua, duoc = thua === e.g ? e.bat : e.g;
            if (s.kieu === 'xuc') chu(`<small>Đếm được</small><img src="${anhCon(e.con)}" alt="">${e.dem}/${e.so}<small>${xao ? 'Xạo rồi!' : 'Đủ thiệt!'}</small>`, xao ? 'xao' : 'that', 2);
            else chu(xao ? 'Xạo thiệt!' : 'Nói thật!', xao ? 'xao' : 'that', 1.6);
            keu(xao ? 'thua' : 'dung');
            canh?.bieuCam(thua, 'soc', 3); canh?.bieuCam(duoc, 'vui', 3); canh?.cuChi(duoc, 'cuoi');
            noi(thua, loi('lo'), 2); setTimeout(() => noi(duoc, loi('that'), 2), 900);
            if (nho.hoc) nho.hoc.lat = 1;
            await cho(s.kieu === 'xuc' ? 2000 : 1500);
        }
        async function doPhao(e) { // người nhà đỡ dây pháo
            canh?.cuChi(e.g, 'the'); canh?.bieuCam(e.g, 'vui', 2.5); canh?.nhinVe(e.g); keu('chieng', { vol: .7 });
            chu('<small>' + esc(ten(e.g)) + ' nhận dây</small>Đỡ pháo!', 'do', 1.6); noi(e.g, loi('doi'), 2.4);
            setTimeout(() => { noi(e.cho, loi('camon'), 2); canh?.bieuCam(e.cho, 'vui', 2); }, 1100);
            veThe(); veBien(); veDuoi(); await cho(1900);
        }
        // Pháo nổ tới đâu thì chữ, chớp và cả mâm giật tới đó, không đợi khói tan.
        let daNo = false;
        function noNgay() {
            daNo = true; rungMay(90); if (closed) return;
            const mam = nen.querySelector('.phao-canh'); mam.classList.remove('nin'); chu('Đùng!', 'dung', 2.8);
            if (kit.calm()) return;
            const chop = document.createElement('i'); chop.className = 'phao-chop'; mam.append(chop); setTimeout(() => chop.remove(), 600);
            mam.animate([{ translate: '0 0' }, { translate: '-11px 7px' }, { translate: '9px -6px' }, { translate: '-6px -3px' }, { translate: '4px 3px' }, { translate: '0 0' }], { duration: 420 });
        }
        async function chamPhao(e, s) {
            const toi = e.g === me(), truoc = e.truoc;
            canh?.nhinVe(e.g); veThe(); veBien();
            if (toi) veDuoi();
            if (e.nuoc) { canh?.dayDai(e.goc); noi(e.g, loi('nuoc'), 1.6); await cho(500); await canh?.tuoi(e.day); }
            $('day').innerHTML = `${toi ? 'Bạn' : esc(ten(e.g))} châm <b>${e.day}</b> quả, cơ nổ <b>${Math.round(P.nguyCo(truoc, e.day, s.ong) * 100)}%</b>`; $('day').hidden = false; $('day').classList.remove('bc');
            // Cả mâm nín thở: quanh màn tối dần theo nhịp tim, người ngoài cuộc đứa lo đứa khoái.
            daNo = false; nen.querySelector('.phao-canh').classList.add('nin');
            seats().forEach((x, g) => { if (g !== e.g && s.song[g]) canh?.bieuCam(g, g % 2 ? 'lo' : 'deu', 4); });
            muc(3); await canh?.cham(e.g, { day: e.day, no: e.no, qua: e.qua });
            if (closed) return;
            nen.querySelector('.phao-canh').classList.remove('nin');
            if (e.no) {
                canh?.nhot(e.g, s.nhot[e.g]); canh?.cuChi(e.g, 'no'); if (!s.song[e.g]) canh?.chet(e.g); else canh?.bieuCam(e.g, 'nho', 4);
                if (!daNo) chu('Đùng!', 'dung', 1.3); noi(e.g, loi('no'), 2.2, undefined, 2); setTimeout(() => keu('votay', { vol: .5 }), 600);
                if (toi) { nho.no++; luu(); rungMay([120, 60, 200]); bui(); }
                seats().forEach((x, g) => { if (g !== e.g && s.song[g]) { canh?.bieuCam(g, 'vui', 3); canh?.cuChi(g, 'cuoi'); } });
                await cho(1700);
            } else {
                canh?.cuChi(e.g, 'tho'); canh?.bieuCam(e.g, 'vui', 2); chu('Hú hồn!', 'thoat', 1.2); keu('votay', { vol: .35 });
                canh?.noi(e.g, .9); try { PhaoGiong.say(mat(e.g), loi('thoat'), { nang: 1 }); } catch { /* Không có giọng cũng được. */ } // chỉ nghe, không bong bóng: bài vừa lật còn đang nằm đó
                if (e.tra && toi) App.showToast(`Thần Tài trả lại bạn lá ${TEN_BUA[e.tra]}.`, 'success');
                await cho(1000);
            }
            muc(1); canh?.nhinVe(null);
        }
        function bui() { // mặt mình ám khói: muội đen phủ quanh màn
            const b = $('nhobui'); b.hidden = false; b.classList.remove('tan'); void b.offsetWidth; b.classList.add('tan'); setTimeout(() => { b.hidden = true; }, 3600);
        }
        async function soiLai(e, s) { // cuối vòng: ai xạo mà thoát thì khoe
            if (s.kieu === 'bai') canh?.thuBai(); else for (let g = 0; g < s.n; g++) if (e.cu[g]?.length && !s.mo[g]) canh?.moBat(g, e.cu[g], e.cu[g].map(v => s.up.length && (v === s.up.at(-1).con || v === P.conLoc(s))));
            const thoat = [...new Set(s.up.filter(u => u.that === false).map(u => u.g))].filter(g => g !== s.thua && g !== s.duocDo); // người được đỡ đã bị bắt, không khoe
            thoat.filter(g => g !== me()).slice(0, 2).forEach((g, i) => setTimeout(() => { noi(g, loi('xaoThoat'), 2.4); canh?.bieuCam(g, 'deu', 2.4); canh?.cuChi(g, 'cuoi'); }, i * 500));
            if (thoat.includes(me()) && e.cu) noi(me(), loi('xaoThoat'), 2);
            await cho(thoat.length ? 1400 : 500);
        }

        // ----- Hết ván -----
        function ketVan() {
            const s = S(); if (closed || !s || s.pha !== 'het' || ketHien) return; ketHien = true;
            const g0 = me(), thang = s.hang[0], hai = s.che === 'phe', minh = hai ? g0 >= 0 && P.phe(g0) === s.pheThang : thang === g0;
            if (g0 >= 0) { nho.van++; if (minh) nho.thang++; luu(); kit.earn(minh ? 60 : 20); }
            canh?.thoiTiet(null); canh?.mung(thang); keu(minh ? 'bigwin' : 'win'); nhac('hoi');
            const tieuDe = hai ? (minh ? 'Phe mình thắng!' : `Phe ${TEN_PHE[s.pheThang]} thắng!`) : minh ? 'Bạn ngồi sạch mặt!' : esc(ten(thang)) + ' thắng!';
            const daCo = new Set(); // mỗi người một danh hiệu, để cả mâm cùng có phần
            const giai = (k, ten2, chu2) => { const g = [...s.ke[k].keys()].filter(x => !daCo.has(x) && s.ke[k][x] > 0).sort((a, b) => s.ke[k][b] - s.ke[k][a])[0]; if (g === undefined) return ''; daCo.add(g); return `<li><img src="${anhMat(mat(g), 'ung')}" alt=""><span><b>${ten2}</b>${esc(ten(g))} ${chu2(s.ke[k][g], g)}</span></li>`; };
            const h = $('ket'); h.hidden = false;
            // Nói rõ vì sao hạng trên hạng dưới: đấu loại thì xét vòng bị nổ, đêm giao thừa thì xét số lần rồi tới thành tích.
            const gt = s.che === 'giaothua', lot = s.lotXet || s.ke.lot;
            const ghiHang = g => {
                if (!gt) return s.noVong[g] ? `nổ vòng ${s.noVong[g]}` : 'sạch mặt';
                const chinh = s.nhot[g] ? `ám khói ${s.nhot[g]} lần` : 'sạch mặt';
                return s.hang.some(x => x !== g && s.nhot[x] === s.nhot[g]) ? `${chinh}<small>bắt trúng ${s.ke.trung[g]}, chém lọt ${lot[g]}</small>` : chinh;
            };
            const vi = gt ? 'Bằng số lần ám khói thì ai bắt trúng nhiều hơn xếp trên, rồi tới chém lọt, rồi đốt ít pháo.' : 'Ai trụ được lâu hơn thì xếp trên.';
            h.innerHTML = `<div class="khung phao-ket-hop"><div class="phao-ket-dau"><img class="phao-vua" src="${anhMat(mat(thang), 'ung')}" alt=""><h2>${tieuDe}</h2></div>
                <div class="phao-ket-than"><ol class="phao-hang">${s.hang.map((g, i) => `<li class="${g === g0 ? 'toi' : ''}"><b>${i + 1}</b><img class="${s.nhot[g] ? 'nhot' : ''}" src="${anhMat(mat(g), s.nhot[g] ? 'gat' : 'hoi')}" alt=""><span>${esc(ten(g))}${hai ? ` <i class="phao-phe phe${P.phe(g)}">${TEN_PHE[P.phe(g)]}</i>` : ''}</span><em>${ghiHang(g)}</em></li>`).join('')}</ol><p class="phao-xet">${vi}</p>
                <ul class="phao-giai-thuong">${giai('xao', 'Vua chém gió', n => `xạo ${n} lượt`)}${giai('trung', 'Mắt thần', (n, g) => `bắt ${s.ke.bat[g]} lần, đúng ${n}`)}${giai('hut', 'Đa nghi nhất nhà', n => `bắt trật ${n} lần`)}${giai('phao', 'Vua đốt pháo', n => `châm ${n} quả`)}</ul></div>
                <p class="phao-ss" aria-live="polite" hidden></p><div class="phao-nut"></div></div>`;
            veKetNut();
            h.querySelector('[data-k=lai], [data-k=khoe]')?.focus({ preventScroll: true });
        }
        // Hàng nút cuối ván. Khách bấm "Chơi tiếp" để báo, chủ bàn thấy bao nhiêu người đã sẵn mà không phải đợi.
        function veKetNut() {
            const h = $('ket'), hop = h.querySelector('.phao-nut'), s = S(); if (!hop || !s) return;
            const chu2 = table.local || table.isHost(), ss = table.local ? null : table.sanSang();
            const chuBan = () => { const d = table.data, x = d?.ghe?.[d.lai], ds = choNgoi(); return { ten: esc(ds.find(y => y.ghe === Number(d?.lai))?.n || x?.n || 'chủ bàn'), mang: !x || x.on === false }; };
            const tt = h.querySelector('.phao-ss');
            let loi2 = '';
            if (ss && chu2) loi2 = ss.tong ? `Sẵn sàng <b>${ss.da}/${ss.tong}</b>. Bạn bấm Ván nữa là chơi luôn.` : '';
            else if (ss) { const c = chuBan(); loi2 = c.mang ? `<b>${c.ten}</b> đang nối lại. Đợi một chút, hết người giữ bàn thì người khác lên thay.` : ss.toi ? `Đã sẵn sàng <b>${ss.da}/${ss.tong}</b>. Đợi <b>${c.ten}</b> mở ván mới…` : `Bấm Chơi tiếp để báo <b>${c.ten}</b> bạn còn chơi.`; }
            tt.hidden = !loi2; tt.innerHTML = loi2;
            const khoa2 = `${chu2}${!!ss?.toi}`; if (hop.dataset.khoa === khoa2) return; hop.dataset.khoa = khoa2;
            hop.innerHTML = `${chu2 ? '<button class="btn btn-gold btn-lg" data-k="lai">Ván nữa</button>' : ss.toi ? '' : '<button class="btn btn-gold btn-lg" data-k="lai">Chơi tiếp</button>'}<button class="btn" data-k="khoe">Khoe ảnh mặt nhọ</button><button class="text-button" data-k="ve">Rời bàn</button>`;
            const q = k => hop.querySelector(`[data-k=${k}]`);
            if (q('lai')) q('lai').onclick = async e => {
                if (table.local) { choLai(S()); return; }
                const b = e.currentTarget; b.disabled = true;
                try { await (chu2 ? table.start() : table.ready()); }
                catch (error) { b.disabled = false; App.showToast(chu2 ? error.message || 'Chưa mở được ván mới.' : 'Chưa báo được, thử lại nhé.', 'error'); }
            };
            q('khoe').onclick = e => khoe(S(), e.currentTarget);
            q('ve').onclick = () => dong();
        }
        async function khoe(s, b) {
            b.disabled = true;
            try {
                const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
                const nap = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
                await document.fonts.load('800 90px Phudu').catch(() => {});
                const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#2a0b24'); g.addColorStop(.5, '#7c1118'); g.addColorStop(1, '#4a0710'); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350);
                x.strokeStyle = '#ffc445'; x.lineWidth = 10; x.strokeRect(30, 30, 1020, 1290); x.textAlign = 'center';
                x.fillStyle = '#ffd766'; x.font = '800 108px Phudu, sans-serif'; x.fillText('NỔ NHƯ PHÁO', 540, 170);
                x.fillStyle = '#fff1d6'; x.font = '600 38px "Be Vietnam Pro", sans-serif'; x.fillText('Mâm Tết nhà mình, ' + TEN_KIEU[s.kieu].toLowerCase() + ', ' + TEN_CHE[s.che].toLowerCase(), 540, 232);
                const anh = await Promise.all(s.hang.map(gg => nap(anhMat(mat(gg), s.nhot[gg] ? 'gat' : gg === s.hang[0] ? 'ung' : 'hoi'))));
                const veMat = (i, cx, cy, w, nhot) => { const a = anh[i]; if (!a) return; const h2 = w * a.height / a.width, o = document.createElement('canvas'); o.width = w; o.height = h2; const y = o.getContext('2d'); y.drawImage(a, 0, 0, w, h2); if (nhot) { y.globalCompositeOperation = 'source-atop'; for (const [px, py, r] of [[.42, .5, .2], [.62, .44, .16], [.5, .66, .18], [.36, .34, .1], [.66, .62, .12]]) { const q = y.createRadialGradient(px * w, py * h2, 0, px * w, py * h2, r * w); q.addColorStop(0, 'rgba(20,14,12,.82)'); q.addColorStop(1, 'rgba(20,14,12,0)'); y.fillStyle = q; y.fillRect(0, 0, w, h2); } } x.drawImage(o, cx - w / 2, cy - h2 / 2); };
                veMat(0, 540, 455, 390, s.nhot[s.hang[0]] > 0);
                x.fillStyle = '#ffd766'; x.font = '800 66px Phudu, sans-serif'; x.fillText(s.che === 'phe' ? `Phe ${TEN_PHE[s.pheThang]} thắng` : `${seats()[s.hang[0]].n} thắng`, 540, 730);
                const con = s.hang.slice(1), o = 1000 / Math.max(1, con.length);
                con.forEach((gg, i) => { const cx = 40 + o * (i + .5); veMat(i + 1, cx, 920, Math.min(230, o - 10), s.nhot[gg] > 0); x.fillStyle = '#fff1d6'; x.font = '700 34px "Be Vietnam Pro", sans-serif'; x.fillText(seats()[gg].n, cx, 1080, o - 16); x.fillStyle = '#ffb4a0'; x.font = '500 28px "Be Vietnam Pro", sans-serif'; x.fillText(s.che !== 'giaothua' && s.noVong[gg] ? `nổ vòng ${s.noVong[gg]}` : s.nhot[gg] ? `ám khói ${s.nhot[gg]}` : 'sạch mặt', cx, 1124, o - 16); });
                x.fillStyle = '#ffd766'; x.font = '600 40px "Be Vietnam Pro", sans-serif'; x.fillText('Rủ cả nhà chơi: ' + location.host, 540, 1262);
                const blob = await new Promise(r => c.toBlob(r, 'image/png')); const tep = blob && new File([blob], 'no-nhu-phao.png', { type: 'image/png' });
                if (tep && navigator.canShare?.({ files: [tep] })) await navigator.share({ files: [tep], title: 'Nổ Như Pháo' }); else await kit.savePng(c, 'no-nhu-phao.png');
            } catch (error) { if (error?.name !== 'AbortError') App.showToast('Chưa tạo được ảnh. Chụp màn hình cũng được nhé.', 'error'); }
            finally { b.disabled = false; }
        }

        // ----- Chọc nhau, nhắn tin, gọi thoại -----
        function choc(chu2) {
            if (table.local) {
                noi(me(), chu2, 2.2, undefined, 0); keu('tinnhan', { vol: .6 });
                const ds = seats().map((x, g) => g).filter(g => g !== me() && S()?.song[g]); if (ds.length && Math.random() < .7) { const g = boc(ds); setTimeout(() => { noi(g, boc(DAP), 2.2, undefined, 0); canh?.bieuCam(g, boc(['vui', 'deu', 'gian']), 2); canh?.cuChi(g, 'cuoi'); }, 900); }
                return;
            }
            table.chat(chu2).catch(() => App.showToast('Nói chậm lại chút nhé.', 'error'));
        }
        function veBang(xemSu = !!$('bangthan').querySelector('.phao-su')?.open) {
            const h = $('bangthan');
            h.innerHTML = `<div class="phao-bang-dau"><b>Chọc nhau cho vui</b><button class="phao-tron" data-k="dong" aria-label="Đóng">✕</button></div>
                <details class="phao-su"${xemSu ? ' open' : ''}><summary>Diễn biến ván này</summary><ol>${nhatKy.map(d => `<li><small>Vòng ${d.vong}</small> ${d.h}</li>`).join('') || '<li>Chưa có gì.</li>'}</ol></details>
                <div class="phao-choc">${CHOC.map(c => `<button type="button" class="btn" data-k="choc" data-t="${esc(c)}">${esc(c)}</button>`).join('')}</div>
                ${table.local ? '' : `<ul class="phao-tin">${chat.slice(-30).map(m => `<li><b>${esc(m.n)}</b> ${esc(m.s)}</li>`).join('') || '<li class="trong">Chưa ai nói gì.</li>'}</ul><form class="phao-go"><input class="input-field" maxlength="100" placeholder="Nhắn cả mâm" aria-label="Tin nhắn" autocomplete="off"><button class="btn btn-gold">Gửi</button></form>`}`;
            h.querySelector('[data-k=dong]').onclick = () => { $('bang').hidden = true; };
            h.querySelectorAll('[data-k=choc]').forEach(b => { b.onclick = () => { choc(b.dataset.t); $('bang').hidden = true; }; });
            const f = h.querySelector('form'); if (f) { f.onsubmit = ev => { ev.preventDefault(); const i = f.querySelector('input'), v = i.value.trim(); if (!v) return; table.chat(v).then(() => { i.value = ''; }, () => App.showToast('Gửi chậm lại chút nhé.', 'error')); }; const ul = h.querySelector('.phao-tin'); ul.scrollTop = ul.scrollHeight; }
        }
        function moBang(xemSu) { const h = $('bang'); h.hidden = false; $('bthoai').hidden = true; veBang(xemSu); moiTin = 0; $('moi').hidden = true; const ol = h.querySelector('.phao-su ol'); ol.scrollTop = ol.scrollHeight; }
        $('noi').onclick = () => { if ($('bang').hidden) moBang(false); else $('bang').hidden = true; };
        function nghe() { // tin nhắn mới của từng ghế
            for (const [i, m] of Object.entries(table.data?.chat || {})) {
                if (!m || chatThay[i] === m.t) continue; const cu = chatThay[i] !== undefined || Date.now() - m.t < 15000; chatThay[i] = m.t; if (!cu) continue;
                const g = ngoiDs().findIndex(x => x.ghe === Number(i)), n = ngoiDs()[g]?.n || table.data.ghe?.[i]?.n || 'Khách'; chat.push({ n, s: B.tidy(m.s) }); if (chat.length > 60) chat.shift();
                if (g >= 0 && canh) noi(g, B.tidy(m.s), 3, undefined, 0); else if (!S()) App.showToast(`${n}: ${B.tidy(m.s)}`);
                if (Number(i) !== table.seat) { keu('tinnhan', { vol: .5 }); if ($('bang').hidden) { moiTin++; $('moi').hidden = false; } }
                if (!$('bang').hidden) veBang();
            }
        }

        // ----- Sảnh chờ của bàn trực tiếp -----
        function veCho(h) {
            const d = table.data; h.className = 'phao-duoi'; if (!d?.luat) { h.innerHTML = '<p class="phao-bao">Đang kê mâm…</p>'; return; }
            const host = table.isHost(), l = d.luat, ghe = d.ghe || {}, ds = Object.keys(ghe).map(Number).filter(i => ghe[i].on !== false), url = ChoiBan.link({ hoi: 'phao', ban: table.code });
            const du = table.lineup().total, hai = l.c === 'phe', thieu = du < 2 || (hai && du % 2 === 1);
            ds.sort((a, b) => a - b);
            const tenCho = P.tenRieng(ds.map(i => ({ n: ghe[i].n, ghe: i })));
            const khoaCho = JSON.stringify([host, l, ds.map(i => [i, ghe[i].n, ghe[i].m]), table.code]);
            if (h.dataset.k === khoaCho && h.querySelector('.phao-cho')) return; h.dataset.k = khoaCho;
            h.innerHTML = `<div class="phao-cho"><div class="phao-ma"><span>Mã bàn</span><b>${table.code}</b><button class="btn btn-gold" data-k="gui">Gửi link vào nhóm nhà</button><details><summary>Mã QR</summary><div class="gop-qr" data-k="qr"></div></details></div>
                <ol class="phao-ghe">${ds.map((i, thu) => `<li><img src="${anhMat(B.MAT_NGUOI[ghe[i].m] || 'ti')}" alt=""><b>${esc(tenCho[thu])}</b>${i === Number(d.lai) ? '<span>chủ mâm</span>' : i === table.seat ? '<span>bạn</span>' : ''}${hai ? `<i class="phao-phe phe${P.phe(thu)}">${TEN_PHE[P.phe(thu)]}</i>` : ''}</li>`).join('')}${l.m && du > ds.length ? `<li class="may"><span>+${du - ds.length} họ hàng ngồi cho đủ</span></li>` : ''}</ol>
                ${host ? `${nut('kieu', [['bai', 'Úp bài'], ['xuc', 'Lắc bầu cua']], l.t, 'Trò chơi')}${cheDs(l.c)}
                    <label class="hoi-check"><input type="checkbox" data-k="may" ${l.m ? 'checked' : ''}> Cho họ hàng ngồi cho đủ ${nut('so', (hai ? [4, 6] : [3, 4, 5, 6]).map(n => [n, n]), hai ? du : l.so || 4, 'Số người')}</label>
                    ${hai && thieu ? '<p class="phao-bao">Hai phe cần số người chẵn. Bật cho họ hàng ngồi cho đủ nhé.</p>' : ''}
                    <div class="phao-bd"><button class="btn btn-gold btn-lg btn-block" data-k="batdau" ${thieu ? 'disabled' : ''}>Bắt đầu</button></div>` : `<p class="phao-bao">${TEN_KIEU[l.t]}, ${TEN_CHE[l.c]}. ${CHE_GIAI[l.c][1]} Chờ chủ mâm bắt đầu nhé.</p>`}</div>`;
            const q = k => h.querySelector(`[data-k=${k}]`);
            q('gui').onclick = e => ChoiBan.gui('Nổ Như Pháo', `Vô chơi Nổ Như Pháo với cả nhà nè, mã bàn ${table.code}. Ai xạo bị bắt là châm pháo!`, url, e.currentTarget);
            h.querySelector('details').ontoggle = e => { const box = q('qr'); if (e.target.open && !box.childElementCount) ChoiBan.qr(box, url); };
            if (!host) return;
            h.querySelectorAll('[data-kieu],[data-che],[data-so]').forEach(b => { b.onclick = ev => { ev.preventDefault(); const k = b.dataset.kieu ? { t: b.dataset.kieu } : b.dataset.che ? { c: b.dataset.che } : { so: Number(b.dataset.so) }; table.setRule(k).catch(() => {}); }; });
            q('may').onchange = () => table.setRule({ m: q('may').checked }).catch(() => {});
            q('batdau').onclick = async e => { e.currentTarget.disabled = true; try { await table.start(); } catch (error) { App.showToast(error.message || 'Chưa bắt đầu được.', 'error'); h.dataset.k = ''; veDuoi(); } };
        }

        // ----- Dựng mâm -----
        const banGhe = (ds, che) => ds.map((x, g) => ({ face: x.face, mau: che === 'phe' ? MAU_PHE[P.phe(g)] : null }));
        async function dungMam() {
            if (!canh) return;
            const ds = seats(); if (!ds.length) return;
            const k = ds.map(x => x.face).join() + me() + S()?.che; $('ket').hidden = true; ketHien = false;
            if (xepLan !== k) { xepLan = k; canh.xep(banGhe(ds, S()?.che), me() < 0 ? 0 : me()); }
            canh.thoiTiet(null);
            canh.thuBai(); canh.xepBat(false);
            ds.forEach((x, g) => canh.tinhLai(g));
        }
        function thayDoi() {
            if (closed) return;
            if (!table.local) { if (!dien) veThe(); nghe(); const d = table.data; if (d && !table.S && canh) { const ds = Object.keys(d.ghe || {}).map(Number).filter(i => d.ghe[i].on !== false); const khoaCho = ds.map(i => i + ':' + d.ghe[i].m).join() + d.luat?.c; if (xepLan !== 'cho' + khoaCho) { xepLan = 'cho' + khoaCho; const mine = Math.max(0, ds.indexOf(table.seat)); canh.xep(banGhe(ds.map(i => ({ face: B.MAT_NGUOI[d.ghe[i].m] || 'ti' })), d.luat?.c), mine); ds.forEach((i, g) => { if (g !== mine) canh.bieuCam(g, 'vui', 1.5); }); } } for (const [i, x] of Object.entries(d?.ghe || {})) { if (!x?.e || emoThay[i] === x.e) continue; emoThay[i] = x.e; } }
            doiNhip();
            if (dien) return;
            $('thoai').hidden = table.local;
            if (table.S?.pha !== 'het' && !$('ket').hidden) { $('ket').hidden = true; ketHien = false; }
            veThe(); veBien(); veDuoi();
            if (!$('ket').hidden) veKetNut();
            if (table.S?.pha === 'het') setTimeout(() => ketVan(), 1500);
        }

        // ----- Vào và rời -----
        function hoiRoi() {
            const dang = table.S && table.S.pha !== 'het' && me() >= 0;
            if (!dang) return dong();
            App.ask(table.local ? 'Bỏ ván đang chơi?' : 'Rời bàn giữa ván? Người máy sẽ đánh giúp bạn.', 'Rời bàn').then(ok => { if (ok) dong(); });
        }
        function dong(im) {
            if (closed) return; closed = true; van = null;
            cancelAnimationFrame(khung); clearInterval(dongHo); thap.removeEventListener('change', doiCo); Object.values(bongHen).forEach(clearTimeout); removeEventListener('keydown', phim);
            if (!table.local && typeof BaiThoai !== 'undefined') BaiThoai.stop();
            try { PhaoGiong.stop(); } catch { /* Không có giọng. */ }
            table.onEvent = table.onChange = table.onLost = null; table.leave(); if (!table.local) Moi.roi(table.code);
            canh?.huy(); canh = null; nen.remove(); document.body.classList.remove('gop-dang-choi'); nhac(null);
            if (!im && document.getElementById('screen-hoi').classList.contains('active')) Hoi.open('phao');
        }
        const doiCo = () => { if (!closed && !dien) veDuoi(); };
        thap.addEventListener('change', doiCo);
        const phim = e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; e.preventDefault(); if (!$('bang').hidden) $('bang').hidden = true; else hoiRoi(); };
        $('thoat').onclick = hoiRoi; addEventListener('keydown', phim);
        window.Lui?.lop(nen, () => { if (!$('bang').hidden) $('bang').hidden = true; else if (!$('bthoai').hidden) $('bthoai').hidden = true; else hoiRoi(); });
        App.nutAm($('tieng')); nhac('dem'); muc(1);
        if (hep.matches || !table.local) { $('am').append(nen.querySelector('[data-nhac]')); $('am').hidden = false; } // hết chỗ: nút nhạc dời vào bảng tin nhắn cho biển món đọc được
        van = { dong, table };
        table.onEvent = onEvent; table.onChange = thayDoi;
        table.onLost = () => { if (closed) return; dong(); App.showToast('Mâm đã dọn hoặc ghế có người khác ngồi. Mở bàn khác nhé.', 'error'); };
        if (!table.local) {
            Moi.ngoi('phao', table.code);
            if (typeof BaiThoai !== 'undefined') BaiThoai.attach(table, { root: nen, nameAt: g => nen.querySelector(`.phao-the[data-g="${g}"]`), matOf: g => nen.querySelector(`.phao-the[data-g="${g}"]`), seatOf: g => Number(table.data?.van?.cho?.[g]) });
            $('thoai').onclick = () => { const h = $('bthoai'); h.hidden = !h.hidden; $('bang').hidden = true; if (!h.hidden) BaiThoai.open(h, table); };
        }
        veDuoi(); veBien();
        taiCanh().then(m => {
            if (closed) return;
            canh = m.dungCanh(ve, { nhe: document.documentElement.dataset.canh === 'it', calm: kit.calm(), ten: { mon: P.MON, con: P.CON }, onTieng: tiengCanh, onNo: () => noNgay() });
            $('tai').remove(); theoNguoi();
            if (table.local) { canh.xep(banGhe(seats(), S().che), 0); xepLan = seats().map(x => x.face).join() + 0 + S().che; veThe(); setTimeout(() => { if (!closed) table.start(); }, 500); }
            else thayDoi();
            try { PhaoGiong.warm(seats().map(x => x.face)); } catch { /* Không có giọng. */ }
        }).catch(() => { $('tai')?.querySelector('b') && ($('tai').querySelector('b').textContent = 'Máy chưa dựng được cảnh 3D. Kiểm tra mạng rồi thử lại nhé.'); });
    }
    const TIENG = { bai: ['baidat', { vol: .55 }], dung: ['dung', { vol: .7 }], sai: ['loi', { vol: .8 }], xucxac: ['xucxac', {}], bat: ['bat', { vol: .6 }], dap: ['dap', { vol: .55 }], them: ['hat', { vol: .6 }], nuoc: ['vut', { vol: .9, pitch: .55 }], nhang: ['rit', { vol: .45, pitch: 1.25 }], phaohoa: ['no', { vol: .2, pitch: .9 }] };
    function tiengCanh(ten, o) {
        if (ten === 'lep-bep') { keu('bop', { vol: 1, pitch: 1.4 + (o?.i || 0) * .04 }); keu('bum', { vol: .3, pitch: 2 }); return; }
        if (ten === 'dung-phao') { keu('no', { vol: 1 }); keu('bum', { vol: 1, pitch: .8 }); keu('phao', { vol: .7, delay: .15 }); return; }
        const q = TIENG[ten]; if (q) keu(q[0], q[1]);
    }

    // ---------- Vào từ link mời ----------
    Moi.them('phao', { ten: () => nho.ten, async vao(ma, tenKhach, con) {
        const t = await B.join(ma, tenKhach, nho.mat);
        if (!con()) { t.leave(); return; }
        nho.ten = tenKhach; luu(); Hoi.open('phao'); choi(t);
    } });
    const bia = '<img class="chay-bia" src="art/3d/phao-bia.webp?v=1" width="960" height="720" alt="" loading="lazy">';
    Hoi.add('phao', 'Nổ Như Pháo', sanh, () => `<div class="chay-bien phao-bien-hoi"><button data-hoi="phao">${bia}<span><strong>Nổ Như Pháo</strong><em>Trò mới ngày Tết. Nói xạo bị bắt thì châm pháo.</em></span></button></div>`);
    return { choi, sanh };
})();
