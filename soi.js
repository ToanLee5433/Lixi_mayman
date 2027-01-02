// Sói Về Ăn Tết: sảnh, phòng chờ, màn chơi và quản trò. Luật ở soi-core.js, chỗ nối ở soi-ban.js, lời ông từ ở soi-giong-moc.js.
// Nguyên tắc: nhìn màn hình, nghe tiếng, máy rung ở ai cũng như nhau; chuyện riêng chỉ hiện khi giữ nút "xem thẻ".
const Soi = (() => {
    const C = SoiCore, B = SoiBan, kit = Hoi.kit, esc = ChoiBan.esc, khoa = 'lixi-soi-v1';
    let nho = { ten: '', mat: Math.floor(Math.random() * 9), loa: null, van: 0 }; // lần đầu cho mặt ngẫu nhiên, khỏi cả làng giống nhau
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(khoa)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const luu = () => { try { localStorage.setItem(khoa, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    luu(); // nhớ luôn mặt vừa bốc cho lần sau
    const rung = x => { if (!kit.calm()) try { navigator.vibrate?.(x); } catch { /* Máy không rung. */ } };

    const MAT = ['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di', 'ong', 'mo', 'duong', 'bi', 'ca', 'thim', 'ut'];
    const MAU = ['#d8261c', '#f3a21b', '#2f8f4e', '#2d7fd0', '#9b4fc4', '#ec6b93', '#16a2a0', '#b5651d', '#e85d24', '#5566d6', '#6a9a1f', '#c2367a', '#1f8a70', '#a8423f', '#7a6ad0', '#c79a12'];
    const hinh = ten => `art/2d/soi/${ten}.webp?v=3`;
    const anhMat = m => hinh('n-' + MAT[m % MAT.length]);
    const anhVai = v => hinh('vai-' + v);
    // Kho hình cho sân khấu: tải dần, khung hình nào chưa có hình thì bỏ qua hình đó.
    const KHO = {}, dangTai = {};
    const napHinh = ten => dangTai[ten] ||= new Promise(xong => { const i = new Image(); i.onload = () => { KHO[ten] = i; xong(i); }; i.onerror = () => { delete dangTai[ten]; xong(null); }; i.src = hinh(ten); });
    const HINH_CANH = ['lop-troi-dem', 'lop-troi-chieu', 'lop-troi-ngay', 'lop-xa-dem', 'lop-xa-ngay', 'lop-giua-dem', 'lop-giua-ngay', 'lop-san-dem', 'lop-san-ngay', 'lop-dao', 'trang', 'mat-troi', 'noi', 'lua', 'den-long', 'soi-bong'];
    const CHON_SAN = 'lixi-soi-lap';
    const HINH_CHUYEN = ['ca-chep', 'mu-tao', 'may-tao', 'mo-go', 'dui', 'quat-mo', 'cuon-so'];
    const napMat = m => ['n-', 'ngu-', 'chop-', 'so-'].forEach(k => napHinh(k + MAT[m % MAT.length]));
    const THE = { // mỗi vai: thắng khi nào, đêm làm gì, mẹo cho người mới
        dan: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi (chỉ để tính điểm).', 'Nghe kỹ, hỏi vặn, rồi bỏ phiếu.'],
        boi: ['Đuổi hết sói khỏi làng.', 'Gieo quẻ: chọn một người, biết có phải sói không.', 'Giữ quẻ tới lúc chắc, lộ sớm là sói tha.'],
        neu: ['Đuổi hết sói khỏi làng.', 'Dựng nêu trước nhà một người (cả nhà mình), sói không vào được.', 'Không giữ một nhà hai đêm liền.'],
        lang: ['Đuổi hết sói khỏi làng.', 'Được biết sói nhắm ai. Một bình cứu, một bình ngủ li bì, cần thì dùng cả hai trong một đêm.', 'Đừng phí bình ngay đêm đầu.'],
        phao: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Khi rời làng, đốt pháo kéo theo một người.'],
        mai: ['Đuổi hết sói khỏi làng. Đôi khác phe thì sống làm hai người cuối cùng.', 'Đêm đầu se duyên hai người.', 'Hai người trong đôi sống chết có nhau, và không được bỏ phiếu đuổi nhau.'],
        tho: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Sói cắn lần đầu không sao. Làng mà tự tay làm bạn mất thì bà con hết phép.'],
        truong: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Ban ngày gõ mõ lộ thẻ, lá phiếu tính đôi.'],
        mut: ['Đuổi hết sói khỏi làng.', 'Đêm nghe ngóng hai người, biết họ cùng phe hay khác phe.', 'Đem người bạn tin chắc ra so với người đáng ngờ.'],
        hang: ['Đuổi hết sói khỏi làng.', 'Sáng ra biết trong hai người còn sống ngồi sát bạn có mấy sói.', 'Có người rời làng là hàng xóm đổi, để ý ghế.'],
        canh: ['Đuổi hết sói khỏi làng.', 'Đêm thức canh một nhà, biết ai ghé qua đó.', 'Canh nhà hay bị nhắm: sói tới là lộ.'],
        ruou: ['Đuổi hết sói khỏi làng.', 'Đêm mời một người say, lượt đêm đó của họ không tính. Không mời một người hai đêm liền.', 'Chuốc trúng sói có khi cả làng được ngủ yên.'],
        tuan: ['Đuổi hết sói khỏi làng.', 'Từ đêm thứ hai, vung gậy đúng một lần.', 'Chắc hãy đánh. Nhầm bà con là làng mất người.'],
        soi: ['Sói đông bằng bà con còn lại.', 'Cùng bầy chọn một người tha về hang.', 'Ban ngày làm bộ hiền, chỉ tay người khác.'],
        non: ['Sói đông bằng bà con còn lại.', 'Cùng bầy chọn một người tha về hang.', 'Thầy Bói soi bạn chỉ thấy bà con. Cứ tự tin.'],
        nha: ['Sói đông bằng bà con còn lại.', 'Cùng bầy tha mồi, rồi dán miệng một người: hôm sau họ không nói được.', 'Dán miệng người sắp tố bạn.'],
        trao: ['Sói đông bằng bà con còn lại.', 'Cùng bầy tha mồi, rồi vu oan một người: đêm đó ai soi họ cũng thấy như sói.', 'Vu người làng đang tin để gây rối.'],
        con: ['Sói đông bằng bà con còn lại.', 'Cùng bầy tha mồi. Bạn rời làng thì đêm sau bầy tha hai người.', 'Làng biết vậy nên ngại đụng bạn. Cứ lì.'],
        tai: ['Sói đông bằng bà con còn lại.', 'Cùng bầy tha mồi, rồi nghe lén một người để biết đúng vai của họ.', 'Tìm Thầy Bói, Bà Lang cho bầy.'],
        bom: ['Làng bỏ phiếu đuổi trúng bạn là ván dừng, một mình bạn thắng.', 'Đêm chọn người bạn thấy khả nghi.', 'Làm sao cho người ta nghi, mà đừng lộ liễu quá.'],
        no: ['Từ ngày thứ hai, làng đuổi đúng người bạn nghi trộm gà, có cả phiếu của bạn. Ván dừng, một mình bạn thắng.', 'Xem thẻ để biết bạn nghi ai (người đó không hay biết). Đêm chọn người bạn thấy khả nghi.', 'Người đó mất kiểu khác thì bạn quay ra ăn vạ: bị làng đuổi là thắng.'],
        trang: ['Bạn là con sói duy nhất còn lại, và làng còn nhiều nhất một người khác.', 'Cùng bầy tha mồi. Đêm chẵn (2, 4, 6) được lẻn cắn thêm một con sói.', 'Bầy không biết bạn là Sói Ăn Mảnh. Giấu cho kỹ.'],
        ho: ['Còn nhiều nhất hai người mà bạn vẫn đứng đó.', 'Đêm nào cũng tha một người.', 'Sói cắn bạn không chết. Thầy Bói soi chỉ thấy như bà con.'],
        dia: ['Ai còn lại trong làng cũng đã mê tiếng loa của bạn.', 'Mỗi đêm mê thêm hai người.', 'Người bị mê nhận ra nhau, nhưng không biết bạn là ai.']
    };
    const PHE = { lang: 'Phe làng', soi: 'Phe sói', rieng: 'Phe thứ ba' };
    const thongTinVai = v => { const [thang, viec, meo] = THE[v]; return { phe: `${PHE[C.VAI[v].phe]} (như ${C.VAI[v].quen})`, thang: thang.toLowerCase(), viec, meo }; };
    const DEM_VIEC = { can: 'Tha ai về hang đêm nay?', boi: 'Gieo quẻ xem ai là sói', neu: 'Dựng nêu giữ nhà ai?', doi: 'Se duyên: chọn hai người', nghi: 'Bạn nghi ai là sói?', tin: 'Bạn tin ai nhất?', thuoc: 'Cứu, cho thuốc ngủ, hay giữ thuốc?',
        mut: 'Nghe ngóng hai người: cùng phe hay khác phe?', canh: 'Thức canh nhà ai đêm nay?', ruou: 'Mời ai say để họ mất lượt?', tuan: 'Vung gậy vào ai? Chạm chính mình là cất gậy.', ho: 'Đêm nay tha ai?', dia: 'Đêm nay mê hai người nào?', trang: 'Lẻn cắn con sói nào? Chạm chính mình là thôi.',
        nha: 'Dán miệng ai cho ngày mai?', trao: 'Vu oan cho ai để thầy bói soi nhầm?', tai: 'Nghe lén ai để biết vai?' };
    // Cảnh ngắn khi dùng phép: [kiểu hạt bay, câu nói]. cuu, ngu là hai bình thuốc của Bà Lang.
    const PHEP = { can: ['cao', 'Bầy sói nhắm'], boi: ['que', 'Gieo quẻ'], neu: ['neu', 'Dựng nêu giữ'], doi: ['tim', 'Se tơ hồng cho'], nghi: ['kinh', 'Để mắt tới'], tin: ['tim', 'Đặt niềm tin vào'], mut: ['noi', 'Nghe ngóng'], canh: ['den', 'Thức canh nhà'], ruou: ['ruou', 'Mời rượu'], tuan: ['gay', 'Vung gậy vào'], ho: ['lua', 'Hồ ly tha'], dia: ['nhac', 'Rủ mê'], trang: ['cao', 'Lẻn cắn'], nha: ['nha', 'Dán miệng'], trao: ['trao', 'Vu oan cho'], tai: ['tai', 'Nghe lén'], cuu: ['la', 'Cho thuốc cứu'], ngu: ['ngu', 'Cho thuốc ngủ'] };
    const hatPhep = '<i></i>'.repeat(8);
    // Vai hiện kèm mỗi lá thư đêm trong làng tập.
    const VAI_THU = { boi: 'boi', soi: 'soi', trang: 'trang', say: 'ruou', mut: 'mut', hang: 'hang', canh: 'canh', tai: 'tai', ruou: 'ruou', ho: 'ho', tuan: 'tuan', dia: 'dia', lan: 'dia', no: 'no', matno: 'no', neu: 'neu', cu: 'tho', thuoc: 'lang', can: 'lang', doi: 'mai' };
    const MO = ['Mơ thấy nồi bánh chưng biết nói: “Coi chừng người ngồi bên”.', 'Mơ thấy bà Nội hỏi bao giờ cưới. Tỉnh dậy còn run.', 'Mơ thấy lì xì toàn tờ năm trăm. Đếm chưa xong thì gà gáy.', 'Mơ thấy con mèo nhà hàng xóm đội nón lá.', 'Mơ thấy mình gói bánh mà thiếu lạt.', 'Mơ thấy cây mai nở hoa đúng giao thừa.', 'Mơ thấy sói đi chợ Tết mua mứt dừa.', 'Mơ thấy ông đồ viết tặng chữ “Nghi”.', 'Mơ thấy cả làng múa lân, lân ngáp.', 'Mơ thấy tràng pháo nổ toàn giấy đỏ.', 'Mơ thấy chén chè kho chạy mất.', 'Mơ thấy dê nói tiếng người: “Ngủ tiếp đi”.', 'Mơ thấy trúng bầu cua ba con cua.', 'Mơ thấy đi xông đất nhầm nhà.', 'Mơ thấy dưa hành biến thành dưa hấu.', 'Mơ thấy áo dài mới bị chật.', 'Mơ thấy cả nhà chụp ảnh mà thiếu một người.', 'Mơ thấy cành đào chỉ đường ra đình.', 'Mơ thấy mâm ngũ quả cãi nhau.', 'Mơ thấy tiếng cốc cốc ngoài cổng.', 'Mơ thấy ai đó rửa lá dong lúc nửa đêm.', 'Mơ thấy ông Táo quên mũ.', 'Mơ thấy mình được mừng tuổi hai lần.', 'Mơ thấy con gà trống ngủ quên.'];
    const GIAI = { mat: ['Mắt tinh nhất', 'đêm nghi trúng sói'], tin: ['Được tin nhất', 'lượt đặt niềm tin'], tao: ['Táo tâu trúng', 'con sói đoán đúng'], banh: ['Thợ gói bánh', 'cái bánh gói trên trời'], dien: ['Sói diễn sâu', 'lần bị chỉ tay'], tientri: ['Táo tiên tri', 'lần đoán trúng người bị đuổi'], cui: ['Người giữ lửa', 'que củi thêm vào bếp'] };

    // ---------- Tiếng: trống, mõ, gà, sói tự tổng hợp (soi-am.js); giọng ông từ chỉ đọc câu không có tên người ----------
    const coTieng = () => { try { return Sound.on; } catch { return true; } };
    let napGiong = null;
    function moTieng() {
        if (typeof SoiAm === 'undefined') return;
        SoiAm.mo(); SoiAm.tat(!coTieng());
        napGiong ||= SoiAm.nap('art/giong/soi.mp3?v=4').catch(() => { napGiong = null; });
    }
    const am = (ten, tre, ...a) => { if (typeof SoiAm !== 'undefined' && coTieng()) SoiAm.phat(ten, tre, ...a); };
    const cauLoi = (loai, k) => { const ds = typeof SoiGiong !== 'undefined' ? SoiGiong.loi[loai] : null; return ds ? ds[k % ds.length] : ''; };

    // ==================== SẢNH ====================
    let man = null; // màn chơi đang mở
    const chonMat = () => `<div class="soi-mat" role="group" aria-label="Chọn mặt">${MAT.map((_, i) => `<button type="button" data-mat="${i}" aria-pressed="${i === nho.mat % MAT.length}" aria-label="Mặt số ${i + 1}"><img src="${anhMat(i)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    /** Bìa sống ở sảnh: làng đêm ba mươi, lâu lâu sói nhô lên sau đình. */
    let veBia = null; // bật, tắt tấm bìa sống ở phòng chờ
    function biaSong(canvas) {
        if (typeof SoiSan === 'undefined') return;
        const mat = [6, 4, 0, 7, 2, 1, 5, 3, 8];
        [...HINH_CANH].forEach(napHinh); mat.forEach(napMat);
        const S = SoiSan.tao(canvas, KHO, { tenGhe: false });
        S.ngoi(mat.map((m, k) => ({ khoa: k, mat: MAT[m], ten: '' })));
        S.anhSang.toi = .34; S.vungTrong(40, canvas.clientHeight - 6);
        let hen = 2.5, phao = 6;
        S.datLop((x, W, H, t) => {
            if (!canvas.isConnected) return S.dung();
            if (t > hen) { hen = t + 11; S.soiTroi(4.2); S.ghes().forEach(g => { g.so = 1; }); S.cho(2).then(() => S.ghes().forEach(g => { g.so = 0; })); }
            if (t > phao) { phao = t + 4 + Math.random() * 4; S.phaoHoa(120 + Math.random() * 600, 300 + Math.random() * 200); }
        });
        // Khuất khỏi màn hình, hay ván đang mở đè lên trên, thì ngừng vẽ: IntersectionObserver không biết chuyện bị che.
        let thay = true;
        veBia = () => S.tam(!thay || document.body.classList.contains('gop-dang-choi'));
        if (window.IntersectionObserver) new IntersectionObserver(ds => { thay = ds[ds.length - 1].isIntersecting; veBia(); }).observe(canvas);
    }
    function sanh(stage, maSan = '') {
        const ten = nho.ten || (() => { try { return localStorage.getItem('lixi-last-name') || ''; } catch { return ''; } })();
        stage.innerHTML = `<div class="soi-sanh">
            <header class="soi-bia"><div class="soi-bia-canh"><canvas role="img" aria-label="Bà con quây quanh nồi bánh chưng trong đêm ba mươi, bóng sói khổng lồ nhô lên sau đình"></canvas></div><p>5 đến 16 người, mỗi người một điện thoại</p></header>
            <div class="khung soi-vao">
                <label class="hoi-field">Tên bạn<input class="input-field" data-s="ten" maxlength="20" autocomplete="nickname" value="${esc(ten)}" placeholder="Ví dụ: Tí nhà bà Tư"></label>
                <div class="soi-mo"><button type="button" class="btn btn-gold btn-lg btn-block" data-s="mo">Mở làng mới</button><button type="button" class="btn btn-block" data-s="tap">Chơi tập với bà con máy</button></div>
                <form class="gop-vao" data-s="vao"><input class="input-field" data-s="ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã làng 6 chữ" aria-label="Mã làng" value="${esc(maSan)}"><button class="btn">Vào làng</button></form>
                <p class="soi-mat-nhan">Mặt của bạn trong làng</p>
                ${chonMat()}
            </div>
            <section class="soi-cac" aria-labelledby="soi-cac-ten"><h2 id="soi-cac-ten">Ai trong làng (${Object.keys(C.VAI).length} vai)</h2><div data-s="cac">${['lang', 'soi', 'rieng'].map(phe => `<h3>${PHE[phe]}</h3><ul>${Object.keys(C.VAI).filter(v => C.VAI[v].phe === phe).map(v => `<li><button type="button" data-vai="${v}"><img src="${anhVai(v)}" alt="" loading="lazy" width="192" height="192"><b>${C.VAI[v].ten}</b></button></li>`).join('')}</ul>`).join('')}</div><div data-s="giai" aria-live="polite"><p>Bấm vào một nhân vật để xem thẻ vai và việc của họ.</p></div></section>
        </div>`;
        const $ = s => stage.querySelector(`[data-s=${s}]`);
        biaSong(stage.querySelector('.soi-bia canvas'));
        stage.querySelector('.soi-mat').onclick = e => { const b = e.target.closest('[data-mat]'); if (!b) return; nho.mat = Number(b.dataset.mat); luu(); stage.querySelectorAll('[data-mat]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
        $('cac').onclick = e => {
            const b = e.target.closest('[data-vai]'); if (!b) return;
            const v = b.dataset.vai, [thang, dem_, meo] = THE[v];
            stage.querySelectorAll('[data-vai]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            $('giai').innerHTML = `<div class="soi-gioi"><span class="soi-bai"><img src="${hinh('the-' + v)}" alt="Thẻ ${C.VAI[v].ten}"><b>${C.VAI[v].ten}</b></span><div><p class="phe">${PHE[C.VAI[v].phe]}</p><p>${esc(dem_)}</p><p>${esc(meo)}</p><p><i>Thắng khi: ${esc(thang.toLowerCase())}</i></p></div></div>`;
            moTieng(); am('lat');
        };
        const layTen = () => { const t = ChoiBan.tenSach($('ten').value); if (!t) { App.showToast('Cho xin cái tên để cả làng còn gọi.', 'error'); $('ten').focus(); return ''; } nho.ten = t; luu(); return t; };
        const vaoLang = async (nut, lam) => {
            const t = layTen(); if (!t) return;
            const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang mở cổng làng…';
            try { moTieng(); const ban = await lam(t); if (!stage.isConnected) { ban.dong(); return; } choi(ban); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : B.LOI.mang, 'error'); }
            finally { nut.disabled = false; nut.textContent = cu; }
        };
        $('mo').onclick = e => vaoLang(e.currentTarget, t => B.taoLang(t, nho.mat));
        $('vao').onsubmit = e => { e.preventDefault(); const ma = ChoiBan.sach($('ma').value); if (!ChoiBan.dung(ma)) return App.showToast('Mã làng gồm 6 chữ cái.', 'error'); vaoLang(e.target.querySelector('button'), t => B.vaoLang(ma, t, nho.mat)); };
        $('tap').onclick = () => { moTieng(); moLapTap(ChoiBan.tenSach($('ten').value) || 'Bạn'); };
    }
    /** Làng tập: chọn số người, bộ vai, xem cán cân rồi mới vào ván. Nhớ lựa chọn cho lần sau. */
    function moLapTap(ten, vaoXong) {
        let cu = {};
        try { cu = JSON.parse(localStorage.getItem(CHON_SAN)) || {}; } catch { /* Chưa chọn lần nào. */ }
        const lop = SoiLap.mo({
            n: cu.n || 8, cfg: cu.cfg || { che: 'moi' }, doiN: true, nut: 'Vào ván', thongTin: thongTinVai, hinhThe: v => hinh('the-' + v),
            xong(cfg, n) {
                try { localStorage.setItem(CHON_SAN, JSON.stringify({ n, cfg })); } catch { /* Chỉ giữ cho ván này. */ }
                moTieng(); vaoXong?.(); choi(B.tap(ten, nho.mat, n, cfg));
            }
        });
        window.Lui?.lop(document.querySelector('.soi-lap'), () => lop.dong());
    }

    // ==================== MÀN CHƠI ====================
    function choi(ban) {
        man?.dong(false);
        const nen = document.createElement('div'); nen.className = 'soi-man'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-label', 'Sói Về Ăn Tết');
        nen.innerHTML = `<div class="soi-khung">
                <canvas class="soi-canh" aria-hidden="true"></canvas>
                <ul class="soi-cho-ngoi" data-m="ghe" aria-label="Bà con trong sân đình"></ul>
                <header class="soi-dau">
                    <button type="button" class="soi-nut-tron" data-a="roi" aria-label="Rời làng"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
                    <div class="soi-ten"><b data-m="tieude">Làng</b><span data-m="phu"></span></div>
                    <button type="button" class="soi-nut-tron" data-a="loa" aria-pressed="false" aria-label="Loa quản trò"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="song" d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg></button>
                    <button type="button" class="soi-nut-tron soi-mic" data-b="thoai" aria-label="Gọi thoại" aria-expanded="false"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>
                    <button type="button" class="soi-nut-tron" data-a="huong" aria-label="Cách chơi"><b>?</b></button>
                </header>
                <div class="soi-gio" aria-hidden="true"><i data-m="vach"></i></div>
                <ol class="soi-buocdi" data-m="buocdi" aria-label="Đang ở bước nào" hidden></ol>
                <div class="soi-quan" aria-live="polite"><span class="soi-ong" data-m="ong" aria-hidden="true"><img src="${hinh('ong-tu')}" alt=""><img class="noi" src="${hinh('ong-tu-noi')}" alt=""></span><p data-m="loi"></p><time data-m="con"></time><button type="button" class="soi-boqua" data-a="im" data-m="boqua" hidden><span>Bỏ qua lời kể</span></button></div>
                <main class="soi-giua" data-m="giua"><div class="soi-tren" data-m="tren"></div><div class="soi-tua" data-m="tua" aria-live="polite"></div></main>
                <footer class="soi-chan">
                    <p class="soi-nhac" data-m="nhac"></p>
                    <div class="soi-hanh" data-m="hanh"></div>
                    <div class="soi-duoi"><button type="button" class="soi-xem" data-a="xem" aria-label="Giữ xem thẻ, thả tay là giấu"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Giữ xem thẻ</span><i data-m="thu" hidden></i></button><button type="button" class="soi-xem soi-mo-chat" data-a="chat"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg><span data-m="nhay">Chuyện làng</span><i data-m="moi" hidden></i></button><button type="button" class="soi-xem soi-mo-so" data-a="so" aria-label="Sổ làng" hidden><svg viewBox="0 0 24 24"><path d="M6 3h11a2 2 0 012 2v16H7a2 2 0 01-2-2V4a1 1 0 011-1zM9 8h6M9 12h6"/></svg><span>Sổ</span></button></div>
                </footer>
                <section class="soi-bang" data-m="bang" hidden><header><b data-m="bangten"></b><button type="button" class="soi-nut-tron" data-a="dongbang" aria-label="Đóng">×</button></header><div class="soi-bang-nd" data-m="bangnd"></div></section>
                <div class="soi-the-kin" data-m="the" hidden></div>
            </div>
            <aside class="soi-chat" data-m="chat" hidden aria-label="Chuyện trong làng"><header><b data-m="kenh">Chuyện làng</b><button type="button" class="soi-nut-tron" data-a="chat" aria-label="Đóng">×</button></header><ol data-m="tin"></ol><form data-m="go"><input class="input-field" maxlength="140" autocomplete="off" enterkeyhint="send" aria-label="Nhắn cả làng"><button class="btn btn-gold">Gửi</button></form></aside>
            <div class="bai-thoai soi-thoai" data-m="bthoai" hidden></div>`;
        document.body.append(nen); document.body.classList.add('gop-dang-choi'); veBia?.();
        const $ = m => nen.querySelector(`[data-m=${m}]`);
        const cu = new Map(); // vùng -> HTML đã vẽ, không đổi thì không vẽ lại
        const ve = (m, html) => { if (cu.get(m) !== html) { cu.set(m, html); $(m).innerHTML = html; } };
        let v = null, tinCu = null, chonTam = null, chonDem = '', chatDoc = 0, chatMo = false, dong = false, vongGio = 0, bangMo = '', lapPhong = null, moLapSau = false, xemVai = '';
        const desktop = matchMedia('(min-width:900px)');
        const loaBat = () => nho.loa ?? (v ? v.toi === v.chu || ban.local : false);

        const ten = i => v.ghe[i]?.n || 'ai đó';
        const toi = () => v.me, ghe = i => v.ghe[i];
        const songDs = () => v.ghe.map((g, i) => g?.song ? i : -1).filter(i => i >= 0);
        // Máy có thể biết nhiều hơn (vai mình, bầy mình) nhưng sân đình chỉ vẽ thẻ đã lật cho cả làng: liếc qua vai không đoán được gì.
        const lo = i => { const g = ghe(i); return !!g?.vai && (g.lat || v.pha === 'het' || !!v.me?.thien); };
        const haiNguoi = () => v.pha === 'dem' ? v.bai.includes('mut') || v.bai.includes('dia') || v.d === 1 && v.bai.includes('mai') : v.pha === 'dem2' && v.bai.includes('lang'); // làng có vai chọn hai thì ai cũng chạm hai, khỏi lộ
        /** Việc đêm nay của mình, nói rõ: đang chọn ai, bầy chọn ai. */
        function viecDemNay(me) {
            const chon = dangChon().map(i => `<b>${esc(ten(i))}</b>`).join(' và ');
            let dem;
            if (me.viec === 'thuoc') {
                const dang = [me.cuu ? `Đang cứu <b>${esc(ten(me.can))}</b>.` : '', me.chon >= 0 && me.chon !== v.toi ? `Đang cho <b>${esc(ten(me.chon))}</b> uống thuốc ngủ.` : ''].filter(Boolean).join(' ');
                dem = `${me.can >= 0 ? `Sói đang nhắm <b>${esc(ten(me.can))}</b>. ${me.thuoc.cuu ? 'Chạm người đó để cứu. ' : ''}` : ''}${me.thuoc.doc ? 'Chạm người khác để cho thuốc ngủ. ' : ''}Chạm chính bạn để cất cả hai bình.<br>${dang || 'Đang giữ thuốc.'}`;
            }
            else dem = `${DEM_VIEC[me.viec] || DEM_VIEC.nghi}${chon ? `<br>Bạn đang chọn ${chon}.` : ''}`;
            const bayChon = Object.entries(me.bayChon || {}).filter(([k]) => Number(k) !== v.toi);
            if (bayChon.length) dem += `<br>${bayChon.map(([k, x]) => `${esc(ten(Number(k)))} chọn <b>${esc(ten(x))}</b>`).join(', ')}.`;
            return dem;
        }
        const dangChon = () => { const me = v.me; if (chonTam) return chonTam; if (me.viec === 'thuoc') return [me.cuu ? me.can : -1, me.chon].filter(x => x >= 0); return [me.chon, me.hai ? me.chon2 : -1].filter(x => x >= 0); };
        const thu = g => {
            const b = i => `<b>${esc(ten(i))}</b>`;
            switch (g.k) {
                case 'boi': return `Quẻ đêm ${g.d}: ${b(g.x)} ${g.soi ? '<em class="do">là SÓI</em>' : 'không phải sói'}.`;
                case 'soi': return g.x >= 0 ? `Đêm ${g.d}: bầy sói nhắm ${b(g.x)}${g.x2 >= 0 ? ` và ${b(g.x2)}` : ''}.` : `Đêm ${g.d}: bầy sói chỉ nhận mặt nhau.`;
                case 'trang': return `Đêm ${g.d}: bạn lẻn cắn mất ${b(g.x)} trong bầy.`;
                case 'say': return `Đêm ${g.d}: bạn say mèm vì rượu nếp, đêm đó chẳng làm được gì.`;
                case 'mut': return `Đêm ${g.d}: ${b(g.x)} và ${b(g.y)} ${g.cung ? '<em>cùng phe</em>' : '<em class="do">khác phe</em>'}.`;
                case 'hang': return `Sáng ${g.d}: ngồi sát bạn là ${g.ai.map(b).join(' và ')}, trong đó ${g.n ? `có <b>${g.n}</b> sói` : 'không có sói'}.`;
                case 'canh': return `Đêm ${g.d}: ghé nhà ${b(g.x)} ${g.ai.length ? `có ${g.ai.map(b).join(', ')}` : 'không có ai'}.`;
                case 'tai': return `Đêm ${g.d}: nghe lén ra ${b(g.x)} là <b>${C.VAI[g.vai].ten}</b>.${g.can >= 0 ? ` Bầy nhắm ${b(g.can)}.` : ''}`;
                case 'ruou': return `Đêm ${g.d}: bạn mời ${b(g.x)} say mèm.`;
                case 'ho': return g.hut ? `Đêm ${g.d}: sói mò tới nhưng không làm gì được bạn.${g.x >= 0 ? ` Bạn tha ${b(g.x)}.` : ''}` : `Đêm ${g.d}: bạn mò tới nhà ${b(g.x)}.`;
                case 'tuan': return `Đêm ${g.d}: bạn vung gậy vào ${b(g.x)}.`;
                case 'dia': return `Đêm ${g.d}: bạn mê thêm ${g.ai.map(b).join(' và ')}.`;
                case 'lan': { const ban_ = g.ai.filter(i => i !== v.toi); return `Đêm ${g.d}: bạn mê tiếng loa kẹo kéo.${ban_.length ? ` Đang mê cùng bạn: ${ban_.map(b).join(', ')}.` : ''}`; }
                case 'no': return `Nhà bạn mất con gà cúng, bạn đinh ninh ${b(g.x)} bắt. Từ ngày hai, làng đuổi người đó bằng có cả phiếu của bạn là bạn thắng.`;
                case 'matno': return g.x >= 0 ? `Hết đòi gà ở ${b(g.x)} được rồi. Giờ bạn ăn vạ: làng đuổi bạn là bạn thắng.` : 'Chẳng biết ai bắt gà. Bạn quay ra ăn vạ: làng đuổi bạn là bạn thắng.';
                case 'neu': return `Đêm ${g.d}: bạn dựng nêu trước nhà ${b(g.x)}.`;
                case 'cu': return 'Đêm qua sói mò tới, bạn đỡ được. Lần sau thì không đỡ được nữa.';
                case 'thuoc': return `Đêm ${g.d}: ${[g.cuu >= 0 ? `bạn cứu ${b(g.cuu)}` : '', g.doc >= 0 ? `bạn cho ${b(g.doc)} uống thuốc ngủ` : ''].filter(Boolean).join(', ') || 'bạn giữ thuốc'}.`;
                case 'can': return `Sói đang nhắm ${b(g.x)}.`;
                case 'doi': return `Tơ hồng: bạn với ${b(g.x)} thương nhau. Một người rời làng thì người kia đi theo.`;
                default: return MO[g.c % MO.length];
            }
        };

        // ---------- Sân khấu ----------
        const S = SoiSan.tao(nen.querySelector('.soi-canh'), KHO, { tenGhe: false });
        [...HINH_CANH].forEach(napHinh);
        setTimeout(() => HINH_CHUYEN.forEach(napHinh), 600);
        const oLi = new Map(); // ghế (theo máy chủ) -> ô nút phủ trên người
        const st = i => S.ghes().find(g => g.khoa === i);
        const dangDien = new Set(); // ghế đang diễn cảnh rời làng: tạm vẽ như còn ngồi
        let hang = Promise.resolve(), soCanh = 0, tuaHen = 0, chuaDien = true;
        const itDong = () => kit.calm() || document.hidden;
        const demNha = () => v.pha === 'dem' || v.pha === 'dem2';
        /** Xếp cảnh nối tiếp nhau. Máy đang ẩn hay muốn ít chuyển động thì bỏ qua phần diễn. */
        // Diễn xong cảnh cuối thì máy quay về đúng chỗ của chặng đang chơi, khỏi kẹt mãi ở người vừa bị soi đèn.
        const dienCanh = lam => { if (itDong() || soCanh > 3) return false; soCanh++; hang = hang.then(() => dong ? null : lam()).catch(() => {}).then(() => { soCanh--; if (!soCanh && v && !dong) mayQuay(); }); return true; };
        function tua(chu, phu = '', giay = 3.2) {
            const el = $('tua'); clearTimeout(tuaHen);
            el.innerHTML = chu ? `<h2>${chu}</h2>${phu ? `<p>${phu}</p>` : ''}` : '';
            el.classList.remove('hien'); void el.offsetWidth; if (chu) el.classList.add('hien');
            nen.classList.toggle('soi-dang-tua', !!chu); // lúc chia thẻ, tên trò hiện thì thẻ nhường chỗ
            if (v && v.cfg.nhip === 'thong' && !v.cfg.nhanh) giay *= 1.4;
            if (chu && giay) tuaHen = setTimeout(() => { el.innerHTML = ''; el.classList.remove('hien'); nen.classList.remove('soi-dang-tua'); }, giay * 1000);
        }

        /** Vẽ vòng người theo đúng trạng thái hiện tại; mình luôn ngồi giữa phía dưới. */
        function dongBo() {
            const co = v.ghe.map((g, i) => g && (g.choi || v.pha === 'cho') ? i : -1).filter(i => i >= 0);
            const dau = Math.max(0, co.indexOf(v.toi)), thuTu = [...co.slice(dau), ...co.slice(0, dau)];
            thuTu.forEach(i => napMat(ghe(i).mat));
            S.ngoi(thuTu.map(i => ({ khoa: i, mat: MAT[ghe(i).mat % MAT.length], ten: ghe(i).n })));
            const dem_ = demNha(), chon = v.me && v.me.song ? (dem_ ? dangChon() : v.pha === 'ban' ? [v.nghi?.[v.toi] ?? -1] : v.pha === 'bo' ? [v.bo?.[v.toi] ?? -1] : []) : v.me && (v.pha === 'ban' || v.pha === 'bo') ? [v.me.doanDuoi ?? -1] : [];
            const phieu = demPhieu(), nhat = v.pha === 'bo' ? Object.entries(phieu).filter(([x]) => x >= 0).sort((a, b) => b[1].length - a[1].length)[0]?.[0] : undefined;
            for (const i of thuTu) {
                const g = ghe(i), s = st(i), mat = g.choi && g.song === false && !dangDien.has(i);
                if (!s || dangDien.has(i)) continue;
                if (mat && !s.ma) S.toiDan(s, { ma: 1 }, chuaDien ? 0 : .8); else if (!mat) s.ma = 0;
                s.mo = mat ? 0 : g.off ? .45 : 1; s.den = mat ? 0 : 1;
                s.ngu = dem_ ? 1 : 0; s.denSang = dem_ ? 0 : 1;
                s.chon = chon.includes(i) ? 1 : 0;
                S.toiDan(s, { sangLen: chon.includes(i) ? 1 : String(i) === nhat ? .7 : 0 }, .3);
                s.ngoiNo = v.pha === 'phao' && v.phaoAi === i ? 1 : 0;
                if (v.pha !== 'bien' && v.pha !== 'phan') s.so = 0; else s.so = i === v.bi ? 1 : 0;
            }
        }
        /** Trời, đèn đóm, máy quay theo chặng. */
        function canhTroi(ngay = false) {
            const p = v.pha, t = ngay ? 0 : 2.2;
            const troi = p === 'dem' || p === 'dem2' || p === 'chia' ? [1, 0, 0] : p === 'sang' || p === 'ban' ? [0, 0, 1] : p === 'het' ? (v.thang?.phe === 'lang' ? [0, 0, 1] : ['soi', 'trang', 'ho'].includes(v.thang?.phe) ? [1, 0, 0] : [0, 1, 0]) : [0, 1, 0];
            const toiMan = { cho: .12, chia: .36, dem: .7, dem2: .76, bo: .16, bien: .5, phan: .55, xu: .2, phao: .5, het: troi[0] ? .45 : 0 }[p] ?? 0;
            S.toiDan(S.troi, { dem: troi[0], chieu: troi[1], ngay: troi[2] }, t);
            S.toiDan(S.anhSang, { toi: toiMan }, t);
            S.toiDan(S.dien, { trang: troi[0], troiMoc: troi[2] }, t);
            S.dien.hoaRoi = 1;
            mayQuay(ngay);
        }
        function mayQuay(ngay = false) {
            const p = v.pha, xet = p === 'bien' || p === 'phan' ? st(v.bi) : p === 'phao' ? st(v.phaoAi) : null;
            S.dien.rieng = xet ? xet.i : -1;
            if (soCanh) return; // đang diễn dở thì để cảnh tự cầm máy quay
            // Nhích nhẹ thôi: đèn đã rọi riêng người bị xét, còn cả làng vẫn phải thấy mặt nhau.
            if (xet) S.nhin(xet, 1.05, 1.2, .3); else S.veNha(ngay ? 0 : 1.2);
        }
        const amNen = () => {
            if (typeof SoiAm === 'undefined' || !napGiong && !loaBat()) return;
            if (loaBat() && coTieng() && v.pha !== 'cho') { const d = demNha() || v.pha === 'chia'; SoiAm.canh(d); SoiAm.nhac(d ? 'dem' : v.pha === 'sang' || v.pha === 'ban' || v.pha === 'het' ? 'ngay' : null); }
            else SoiAm.nghi();
        };

        // ---------- Các cảnh diễn ----------
        const chetDan = async (i, kieu) => { // một người rời làng: kieu 'dem' có vết cào, 'phao' có tràng pháo
            const s = st(i); if (!s) { dangDien.delete(i); return; }
            await S.nhin(s, 1.55, .8);
            am('tim'); am('tim', .5); await S.cho(.8);
            if (kieu === 'dem') { am('cao'); S.cao3(); S.chop(.5, '190,10,20'); S.rung(24); s.lac = 1; await S.cho(.35); }
            else { am('phao', 0, 14); await S.phaoNo(s); am('no'); S.chop(.55, '255,210,150'); }
            S.voDen(s); am('vo');
            const conLai = S.ghes().filter(x => x !== s && x.mo > .5); conLai.forEach(x => { x.so = 1; });
            await S.cho(.5);
            tua(esc(s.ten), lo(i) ? `${C.VAI[ghe(i).vai].ten} về trời làm Táo` : 'về trời làm Táo', 3.2);
            s.ngu = 0; am('len', .2); S.veNha(1.6);
            await S.hoaTao(s);
            conLai.forEach(x => { x.so = 0; });
            dangDien.delete(i); s.mo = 0; s.den = 0; await S.toiDan(s, { ma: 1 }, .6);
        };
        /** Giữ những người vừa rời làng ở lại ghế cho tới khi diễn xong cảnh của họ. */
        function lichRa(ra, kieu, bom) {
            if (!ra.length || itDong() || soCanh > 3) return;
            ra.forEach(i => dangDien.add(i));
            dienCanh(async () => {
                if (bom) { const s = st(ra[0]); if (s) { await S.nhin(s, 1.5, .8); am('thang'); tua(v.ghe[ra[0]]?.vai === 'no' ? 'Bà Mất Gà!' : 'Thằng Bờm!', 'Làng đuổi trúng ý rồi', 3); await S.bomMua(s); } }
                await S.cho(kieu === 'dem' ? 1 : .2);
                for (const [k, i] of ra.entries()) {
                    if (k === 1 && kieu === 'phao-doi') { const a = st(ra[0]), b = st(i); if (a && b) { am('chieng'); S.veNha(.8); await S.toHong(a, b, true); } }
                    await chetDan(i, kieu === 'dem' ? 'dem' : k && kieu === 'phao-doi' ? 'lang-le' : 'phao');
                }
                S.veNha(1); if (v && !dong) { dongBo(); veGhe(); canhTroi(); }
            });
        }
        function dienTin(t) {
            const ra = t.ra || [];
            if (t.k === 'mo') dienCanh(async () => {
                am('vut'); am('hu', .3); const bong = S.soiTroi(3.4); S.rung(8); await S.cho(1.3);
                tua('Sói Về<br>Ăn Tết', `Làng có ${t.n} người, trong đó ${t.soi} sói`, 3); am('trong'); am('trong', .3); am('no', .6); S.phaoHoa(220, 330); await S.cho(.5); S.phaoHoa(640, 420); am('phao', 0, 8); await bong;
            });
            else if (t.k === 'dem') {
                tua(`Đêm ${t.d}`, 'Cả làng tắt đèn đi ngủ', 2.4);
                for (let k = 0; k < 3; k++) am('trong', k * .75, 1 - k * .2);
                am('thoi', .9); am('thoi', 1.3); am('hu', 2.4);
                dienCanh(async () => { await S.cho(1.4); S.soiRinh(5.2, t.d % 2 === 1); }); // máy nào cũng thấy bóng sói y như nhau
            }
            else if (t.k === 'sang') { am('ga'); tua('Trời sáng rồi', '', 1.6); lichRa(ra, 'dem'); }
            else if (t.k === 'yen') { am('ga'); tua('Cả làng bình yên', 'Đêm qua không ai phải đi', 3); dienCanh(async () => { await S.cho(1.2); am('len'); S.mung(); }); }
            else if (t.k === 'duoi') { am('chieng'); lichRa(ra, ra.length > 1 ? 'phao-doi' : 'phao', t.bom || t.anVa); }
            else if (t.k === 'no') { tua('Đì đoàng!', '', 1.6); lichRa(ra, ra.length > 1 ? 'phao-doi' : 'phao'); }
            else if (t.k === 'xit') { am('thoi'); tua('Pháo xịt', 'Không ai bị kéo theo', 2.6); dienCanh(async () => { const s = st(t.ai); if (s) S.khoiBung(s, 12); await S.cho(.8); }); }
            else if (t.k === 'lai') { am('chieng'); am('trong', .3); tua('Hoà phiếu!', 'Bỏ lại một lần', 2.4); }
            else if (t.k === 'tha' || t.k === 'hoa') { am('len'); tua(t.k === 'tha' ? 'Làng tha' : 'Phiếu không ngã ngũ', t.k === 'tha' ? 'Còn ở lại gói bánh' : 'Hôm nay không đuổi ai', 3); dienCanh(async () => { await S.cho(.4); S.mung(); await S.cho(1); }); }
            else if (t.k === 'go') dienCanh(async () => { const s = st(t.ai); if (!s) return; am('mo', .35); am('mo', .77); am('mo', 1.19); tua(esc(s.ten), 'gõ mõ: Trưởng thôn đây!', 2.6); await S.nhin(s, 1.45, .35); await S.goMo(s); S.veNha(.8); });
            else if (t.k === 'so') dienCanh(async () => { const s = st(t.ai); if (!s) return; am('lat'); am('len', .9); tua('Có sớ từ trên trời', '', 2.4); await S.soXuong(s); });
            else if (t.k === 'bo') { am('chieng'); tua('Bỏ phiếu', 'Ai đáng ngờ nhất?', 2); }
            else if (t.k === 'bien') { am('trong'); am('trong', .35); tua(esc(ten(t.ai)), 'lên phân trần', 2.4); }
            else if (t.k === 'phan') { am('trong'); am('tim', .4); tua('Tha hay đuổi?', '', 2); }
            else if (t.k === 'phao') { am('vut'); tua(esc(ten(t.ai)), 'đang châm pháo…', 2.4); }
            else if (t.k === 'het') dienCanh(async () => {
                const phe = t.phe;
                if (phe === 'soi' || phe === 'trang' || phe === 'ho') { am('hu'); am('trong', 1.2); const bong = S.soiTroi(4); S.rung(14); await S.cho(1.2); S.rung(20); am('thang', .2); await bong; }
                else if (phe === 'lang') { am('thang'); am('no', .8); for (let k = 0; k < 5; k++) { S.phaoHoa(140 + Math.random() * 560, 260 + Math.random() * 220); am('phao', .1, 6); await S.cho(.45); } S.mung(); }
                else { const doi = v.doi?.map(st).filter(Boolean); am('len'); am('thang', .6); if (doi?.length === 2) await S.toHong(doi[0], doi[1], false, 3); S.mung(); }
            });
        }
        /** Lá phiếu, lời chỉ tay mới thì cho bay từ người bỏ sang người bị chỉ. */
        function dienPhieu(cuV) {
            const loai = v.pha === 'bo' ? 'bo' : v.pha === 'ban' ? 'nghi' : '';
            if (!loai || !cuV || cuV.pha !== v.pha || itDong()) return;
            let tre = 0;
            for (const [k, x] of Object.entries(v[loai] || {})) {
                const i = Number(k);
                if (x < 0 || cuV[loai]?.[k] === x) continue;
                const a = st(i), b = st(x);
                if (!a || !b || a === b || tre > 5) continue;
                S.cho(tre * .14).then(() => { if (dong) return; am('vut'); S.phieu(a.i, b.i, loai === 'bo' ? .62 : .45).then(() => { if (loai === 'bo') am('trong', 0, .45); else am('cham'); }); });
                tre++;
            }
        }

        // ---------- Quản trò: lời dẫn theo từng chuyện ----------
        // Câu nào chưa thu giọng thì vẫn hiện chữ.
        const LOI_DU = { lai: 'Hoà phiếu rồi! Bỏ lại một lần, chỉ chọn trong những người đang hoà.', het_ho: 'Hồ ly lừa được cả làng lẫn bầy sói.', het_dia: 'Cả làng mê tiếng loa kẹo kéo rồi.', het_bom: 'Thằng Bờm được toại nguyện, cười khoái chí.', het_no: 'Bà Mất Gà đuổi được kẻ bà nghi, hả dạ lắm.', het_trang: 'Sói Ăn Mảnh dọn sạch cả bầy lẫn làng.' };
        function loiTin(t) {
            const ai = t.ai !== undefined ? esc(ten(t.ai)) : '';
            const ra = (t.ra || []).map(i => `<b>${esc(ten(i))}</b>`).join(' và ');
            const khoaCau = t.k === 'mo' ? 'mo' : t.k === 'het' ? 'het_' + t.phe : t.bom ? 'bom' : t.k;
            const cau = t.anVa && t.k === 'het' ? 'Bà Mất Gà ăn vạ thành công. Cả làng mắc bẫy.' : cauLoi(khoaCau, t.loi) || LOI_DU[khoaCau] || '';
            const them = { sang: ra ? ` Vắng ${ra}.` : '', duoi: ra ? ` (${ra})` : '', bien: ` <b>${ai}</b>, nói đi.`, phan: ` <b>${ai}</b>.`, go: ` <b>${ai}</b>.`, phao: ` (<b>${ai}</b>)`, no: ra ? ` ${ra} đi theo.` : '' }[t.k] || '';
            if (t.k === 'so') return `${cau} <b>${ai}</b> để lại: “Coi chừng <b>${esc(ten(t.x))}</b>”.`;
            if (t.k === 'mo') return `${cau} Làng có ${t.n} người, trong đó ${t.soi} sói.`;
            const kem = (t.cam !== undefined ? ` <b>${esc(ten(t.cam))}</b> bị dính mạch nha, hôm nay không nói được.` : '') + (t.no !== undefined ? ` <b>${esc(ten(t.no))}</b> đuổi được đúng kẻ mình nghi bắt gà!` : '') + (t.phep ? ' Cụ mất vì tay làng, tổ tiên giận: từ nay phe làng hết phép.' : '');
            return cau + them + kem;
        }
        // Giọng đọc xếp hàng, miệng ông từ mấp máy theo câu đang đọc.
        // Câu đang đọc luôn đọc cho hết. Lời nhắc còn xếp hàng mà đã sang chuyện khác thì bỏ; kết quả thì vẫn đọc.
        const LOI_NHAC = /^(mo|chia|dem|lang|gap|ban|bo|bien|phan)$/;
        let hangDoc = [], henDoc = 0, henMieng = 0, lanDoc = 0;
        const nutBoQua = hien => { $('boqua').hidden = !hien; };
        const mieng = giay => { const o = $('ong'); o.classList.add('noi'); clearTimeout(henMieng); henMieng = setTimeout(() => o.classList.remove('noi'), giay * 1000); };
        const imLoi = () => { lanDoc++; hangDoc = []; clearTimeout(henDoc); henDoc = 0; nutBoQua(false); if (typeof SoiAm !== 'undefined') SoiAm.ngat(); $('ong').classList.remove('noi'); };
        /** Bỏ câu mở đầu, còn chuyện đang chờ sau nó (trời tối rồi) thì vẫn kể. */
        function boQua() { const con = hangDoc.filter(([l]) => l !== 'mo' && l !== 'chia'); imLoi(); hangDoc = con; if (con.length) docTiep(); }
        async function docTiep() {
            const lan = lanDoc; henDoc = -1; await napGiong;
            if (lan !== lanDoc) return; // đã bảo im trong lúc còn đang tải giọng
            const [loai, doan] = hangDoc.shift() || [];
            if (!doan || dong || !loaBat() || !coTieng()) { henDoc = 0; nutBoQua(false); return; }
            const giay = SoiAm.noi(doan) || doan[1]; mieng(giay);
            nutBoQua(loai === 'mo' || loai === 'chia'); // phần mở đầu dài, ai thuộc luật rồi thì bỏ qua được
            henDoc = setTimeout(docTiep, giay * 1000 + 220);
        }
        function doc(loai, k) {
            if (typeof SoiGiong === 'undefined' || typeof SoiAm === 'undefined') return;
            const ds = SoiGiong.moc[loai]; if (!ds) return;
            const doan = ds[k % ds.length];
            if (!loaBat() || !coTieng()) return mieng(Math.min(3, doan[1]));
            moTieng(); hangDoc.push([loai, doan]); if (!henDoc) docTiep();
        }
        function hienLoi(html) { const el = $('loi'); el.innerHTML = html; el.classList.remove('hien'); void el.offsetWidth; el.classList.add('hien'); }
        function keChuyen(t) {
            const loai = t.k === 'mo' ? 'mo' : t.k === 'het' ? 'het_' + t.phe : t.bom ? 'bom' : t.k;
            hienLoi(loiTin(t));
            hangDoc = hangDoc.filter(([l]) => !LOI_NHAC.test(l));
            // Câu mở màn chỉ kể ở ván đầu của làng; làng chọn đi nhanh thì khỏi kể.
            if (!(t.k === 'mo' && (v.soVan > 1 || v.cfg.nhanh) || t.anVa && t.k === 'het')) doc(loai, t.loi);
            if (t.k === 'mo') doc('chia', 0);
            if (['dem', 'sang', 'yen', 'bo', 'het'].includes(t.k)) rung(t.k === 'dem' ? [60, 80, 60] : [120]); // ai cũng rung như nhau
            dienTin(t);
        }

        // ---------- Ô nút phủ trên từng người ----------
        const BAN_NGAY = ['ban', 'bo', 'bien', 'phan', 'xu'];
        const demPhieu = () => { const d = {}; for (const [g, x] of Object.entries(v.bo || {})) (d[x] ||= []).push(Number(g)); return d; };
        const chiDem = () => { const d = {}; for (const [g, x] of Object.entries(v.nghi || {})) (d[x] ||= []).push(Number(g)); return d; };
        /** Ghế i trong chặng này: bấm được không, đang chọn chưa, ai đang chỉ, ghi chú gì. */
        function oTrang(i) {
            const me = toi(), g = ghe(i), p = v.pha, song = g.song !== false, o = {};
            if (p === 'cho') return { nhan: i === v.chu ? 'Chủ làng' : '' };
            if (!me) return o;
            if (p === 'dem' || p === 'dem2') {
                if (me.song) return { bam: song, chon: dangChon().includes(i) };
                return { bam: !me.thien && song && i !== v.toi, chon: me.doan.includes(i), phieu: me.dem ? Object.entries(me.dem.chon || {}).filter(([, x]) => x === i).map(([k]) => Number(k)) : undefined };
            }
            if (p === 'sang') return me.vietSo ? { bam: song } : me.song ? {} : { bam: !me.thien && song && i !== v.toi, chon: me.doan.includes(i) };
            if (p === 'ban') return me.song ? { bam: song && i !== v.toi, chon: v.nghi?.[v.toi] === i, phieu: chiDem()[i] } : { bam: song && i !== v.toi, chon: me.doanDuoi === i, phieu: chiDem()[i] };
            if (p === 'bo' && !me.song && !(me.so && !me.thien)) return { bam: song && i !== v.toi, chon: me.doanDuoi === i, phieu: demPhieu()[i], nang: true }; // Táo đoán người bị đuổi
            if (p === 'bo') { const duocBo = me.song || (me.so && !me.thien), hop = !v.boLai || v.boLai.includes(i); return { bam: duocBo && song && hop && i !== v.toi && i !== me.thuong, chon: v.bo?.[v.toi] === i, phieu: demPhieu()[i], nang: true, nhan: v.boLai?.includes(i) ? 'đang hoà' : '' }; }
            if (p === 'bien' || p === 'phan') return { phieu: i === v.bi ? demPhieu()[i] : undefined, nang: true };
            if (p === 'phao') return { bam: v.phaoAi === v.toi && song, chon: v.phaoAi === v.toi && me.chon === i };
            if (p === 'xu' && !me.song && !me.thien) return { bam: song && i !== v.toi, chon: me.doan.includes(i) };
            return o;
        }
        function veGhe() {
            const ul = $('ghe'), con = new Set();
            ul.classList.toggle('soi-dong', v.ghe.filter(g => g?.choi).length >= 10); // làng đông thì bảng tên nhỏ lại
            v.ghe.forEach((g, i) => {
                if (!g || !(g.choi || v.pha === 'cho')) return;
                con.add(i);
                let li = oLi.get(i);
                if (!li) {
                    li = document.createElement('li'); li.innerHTML = '<button type="button" class="soi-ghe"><span class="mat"></span></button>';
                    oLi.set(i, li); ul.append(li);
                }
                const nut = li.firstChild, o = oTrang(i), ra = g.choi && g.song === false && !dangDien.has(i); const dongBon = !!ban.local && !!v.me?.bay?.includes(i) && i !== v.toi && !ra;
                const la = ['soi-ghe', ra ? 'ra' : '', g.off ? 'vang' : '', i === v.toi ? 'minh' : '', o.chon ? 'chon' : '', dongBon ? 'dong-bon' : ''].filter(Boolean).join(' ');
                const dangNoi = nut.querySelector('.mat.dang-noi') ? ' dang-noi' : '';
                if (nut.dataset.la !== la) { nut.dataset.la = la; nut.className = la; }
                nut.dataset.g = i; if (o.bam) nut.dataset.ghe = i; else delete nut.dataset.ghe;
                nut.disabled = !o.bam; nut.setAttribute('aria-pressed', String(!!o.chon)); nut.style.setProperty('--m', MAU[i]);
                const xung = BAN_NGAY.includes(v.pha) && !ra ? v.khai?.filter(c => c.g === i).at(-1) : null;
                const lat = lo(i) && !dangDien.has(i), nhan = o.nhan || (g.off ? 'rớt mạng' : lat && (ra || v.pha === 'het') ? C.VAI[g.vai].ten : v.cam === i && !ra ? 'dính miệng' : g.truong ? 'Trưởng thôn' : xung ? `xưng ${C.VAI[xung.vai].ten}` : '');
                const so = o.phieu?.length ? o.phieu.reduce((s, k) => s + (o.nang && !v.matPhep && ghe(k)?.truong && ghe(k).song ? 2 : 1), 0) : 0;
                const html = `<span class="mat${dangNoi}"></span>${lat ? `<img class="soi-huy" src="${anhVai(g.vai)}" alt="${C.VAI[g.vai].ten}">` : ''}<span class="soi-bien-ten"><b>${esc(g.n)}${i === v.toi && g.n !== 'Bạn' ? ' (bạn)' : ''}</b>${nhan ? `<small>${esc(nhan)}</small>` : ''}</span>${so ? `<span class="phieu" aria-label="${so} phiếu"><b>${so}</b>${o.phieu.map(k => `<i style="--m:${MAU[k]}"></i>`).join('')}</span>` : ''}`;
                if (nut.dataset.nd !== html) { nut.dataset.nd = html; nut.innerHTML = html; }
            });
            for (const [i, li] of oLi) if (!con.has(i)) { li.remove(); oLi.delete(i); }
        }
        // Mỗi khung hình, ô nút bám theo người trên sân khấu (máy quay đi đâu, nút theo đó).
        S.datLop(() => {
            for (const g of S.ghes()) {
                const li = oLi.get(g.khoa); if (!li) continue;
                const [x, y, w, h] = S.oGhe(g), k = `${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)}`;
                if (li.dataset.o !== k) { li.dataset.o = k; li.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; li.style.width = `${Math.round(w)}px`; li.style.height = `${Math.round(h)}px`; }
            }
        });
        /** Vùng trống giữa lời dẫn và nút bấm, để xếp vòng người vào đó. */
        function doVung() {
            const c = nen.querySelector('.soi-canh').getBoundingClientRect(), g = $('giua').getBoundingClientRect(), t = $('tren').getBoundingClientRect();
            if (g.height > 60) S.vungTrong(g.top - c.top + (v?.pha === 'chia' ? 0 : t.height), g.bottom - c.top);
        }
        const quanSat = new ResizeObserver(doVung); quanSat.observe($('giua')); quanSat.observe($('tren'));

        // ---------- Các chặng ----------
        const nhac = chu => ve('nhac', chu);
        function veCho() {
            const n = v.ghe.filter(g => g && !g.off).length, chuLang = v.chu === v.toi;
            ve('tren', `<div class="soi-ma"><p>Mã làng <b>${ban.ma}</b></p><div class="soi-ma-nut"><button type="button" class="btn btn-sm${chuLang && n < 5 ? ' btn-gold' : ''}" data-a="moi">Gửi link vào nhóm nhà</button><button type="button" class="btn btn-sm" data-a="qr">Mã QR</button></div><p class="soi-dem">${n} người trong sân${n < 5 ? `, cần thêm ${5 - n}` : ''}</p></div>`);
            if (chuLang && moLapSau) { moLapSau = false; setTimeout(moLapPhong, 0); }
            if (lapPhong) lapPhong.doiN(n);
            ve('hanh', `<div class="soi-hang">${chuLang ? `<button type="button" class="btn" data-a="lap">Chọn vai</button><button type="button" class="btn btn-gold" data-a="bat" ${n < 5 ? 'disabled' : ''}>${n < 5 ? `Đợi đủ 5 (${n}/5)` : 'Đêm xuống, chia thẻ'}</button>` : '<button type="button" class="btn" data-a="bovai">Xem bộ vai</button>'}</div>`);
            nhac(chuLang ? '' : `Chờ ${esc(ten(v.chu))} bắt đầu nha.`);
        }
        function moLapPhong() {
            if (lapPhong || dong || v.pha !== 'cho' || v.chu !== v.toi) return;
            lapPhong = SoiLap.mo({
                n: Math.max(C.IT_NHAT, v.ghe.filter(g => g && !g.off).length), cfg: v.cfg, doiN: false, nut: 'Dùng bộ vai này', thongTin: thongTinVai, hinhThe: x => hinh('the-' + x),
                xong(cfg) { lapPhong = null; ban.gui({ t: 'cfg', ...cfg }); }, dong() { lapPhong = null; }
            });
        }
        function bangBoVai() {
            const n = Math.max(C.IT_NHAT, v.ghe.filter(g => g && !g.off).length), cfg = v.cfg;
            const bai = v.bai || C.boVai(n, cfg.che, cfg.tuy), dem_ = {}; bai.forEach(x => { dem_[x] = (dem_[x] || 0) + 1; });
            const so = SoiLap.daDo(bai);
            return `<p>Bộ vai cho ${bai.length} người. Chạm vào vai để xem việc.</p><ul class="soi-bo">${Object.entries(dem_).map(([x, k]) => `<li><button type="button" data-xemvai="${x}"><img src="${anhVai(x)}" alt=""><span>${C.VAI[x].ten}${k > 1 ? ` ×${k}` : ''}</span></button></li>`).join('')}</ul>${so ? `<p><b class="soi-can-nhan ${SoiLap.danhGia(so).muc}">${SoiLap.danhGia(so).nhan}</b> Người máy chơi thử: Làng thắng ${so.lang}%, Sói ${so.soi}%${so.ba ? `, phe ba ${so.ba}%` : ''}.</p>` : ''}<div data-m="vaigiai">${xemVai ? `<div class="soi-gioi"><span class="soi-bai"><img src="${hinh('the-' + xemVai)}" alt=""><b>${C.VAI[xemVai].ten}</b></span><div><p class="phe">${PHE[C.VAI[xemVai].phe]}</p><p>${THE[xemVai][1]}</p><p><i>Thắng khi: ${thongTinVai(xemVai).thang}</i></p></div></div>` : ''}</div>`;
        }
        // ---------- Nhận vai trước làng ----------
        let nhap = { vai: '', x: -1, y: -1, kq: null };
        function bangKhai() {
            const vaiCo = [...new Set(['dan', ...v.bai.filter(x => C.VAI[x].phe !== 'soi' && !C.VAI[x].bay)])];
            const ghe_ = (khoa, chon, bo) => `<div class="soi-chon-ghe">${songDs().filter(i => i !== v.toi && i !== bo).map(i => `<button type="button" data-${khoa}="${i}" aria-pressed="${i === chon}" style="--m:${MAU[i]}">${esc(ten(i))}</button>`).join('')}</div>`;
            const hai = (khoa, ds) => `<div class="soi-chon-ghe">${ds.map(([k, t]) => `<button type="button" data-kq="${k}" aria-pressed="${String(nhap.kq) === k}">${t}</button>`).join('')}</div>`;
            const x = nhap.vai;
            let them = '';
            if (x === 'boi') them = `<h4>Đêm qua soi ai?</h4>${ghe_('kx', nhap.x)}<h4>Thấy gì?</h4>${hai('kq', [['true', 'Là SÓI'], ['false', 'Không phải sói']])}`;
            else if (x === 'mut') them = `<h4>So hai người nào?</h4>${ghe_('kx', nhap.x, nhap.y)}${ghe_('ky', nhap.y, nhap.x)}<h4>Kết quả</h4>${hai('kq', [['true', 'Cùng phe'], ['false', 'Khác phe']])}`;
            else if (x === 'hang') them = `<h4>Mấy sói ngồi sát bạn?</h4>${hai('kq', [['0', 'Không có'], ['1', 'Một'], ['2', 'Hai']])}`;
            else if (x === 'canh') them = `<h4>Bạn canh nhà ai?</h4>${ghe_('kx', nhap.x, nhap.y)}<h4>Ai ghé qua? (bỏ trống nếu không ai)</h4>${ghe_('ky', nhap.y, nhap.x)}`;
            else if (x) them = `<h4>Bạn nghi ai? (không bắt buộc)</h4>${ghe_('kx', nhap.x)}`;
            const du = x && (x === 'boi' ? nhap.x >= 0 && nhap.kq !== null : x === 'mut' ? nhap.x >= 0 && nhap.y >= 0 && nhap.kq !== null : x === 'hang' ? nhap.kq !== null : x === 'canh' ? nhap.x >= 0 : true);
            return `<p>Nói thật hay nói dối là tuỳ bạn. Cả làng sẽ nghe.</p><h4>Tui là…</h4><div class="soi-chon-vai">${vaiCo.map(k => `<button type="button" data-kv="${k}" aria-pressed="${k === x}"><img src="${anhVai(k)}" alt=""><span>${C.VAI[k].ten}</span></button>`).join('')}</div>${them}<button type="button" class="btn btn-gold btn-block" data-a="khaiGui" ${du ? '' : 'disabled'}>Nói cho cả làng nghe</button>`;
        }
        function bangSo() {
            const ngay = new Map(), o = d => ngay.get(d) || ngay.set(d, { mat: null, khai: [], bo: null }).get(d);
            for (const l of v.soLang || []) if (l.k === 'dem') o(l.d).mat = l.ra; else o(l.d).bo = l;
            for (const c of v.khai || []) o(c.d).khai.push(c);
            const ds = [...ngay].sort((a, b) => b[0] - a[0]);
            if (!ds.length) return '<p>Sổ còn trống. Qua đêm đầu là có chuyện để ghi.</p>';
            const t = i => `<b>${esc(ten(i))}</b>`;
            return ds.map(([d, x]) => {
                const phieu = {}; if (x.bo) for (const [g, y] of Object.entries(x.bo.bo)) (phieu[y] ||= []).push(Number(g));
                return `<h3>Ngày ${d}</h3>${x.mat ? `<p>${x.mat.length ? `Đêm trước vắng ${x.mat.map(t).join(', ')}.` : 'Đêm trước cả làng bình yên.'}</p>` : ''}${x.khai.length ? `<ul class="soi-so">${x.khai.map(c => `<li style="--m:${MAU[c.g]}">${t(c.g)}: ${esc(C.cauKhai({ ghe: v.ghe }, c))}</li>`).join('')}</ul>` : ''}${x.bo ? `<ul class="soi-so">${Object.entries(phieu).sort((a, b) => b[1].length - a[1].length).map(([y, ai]) => `<li>${Number(y) < 0 ? 'Không đuổi' : `Đuổi ${t(Number(y))}`}: ${ai.map(i => esc(ten(i))).join(', ')}</li>`).join('') || '<li>Không ai bỏ phiếu.</li>'}</ul>` : ''}${x.bo?.phan && Object.keys(x.bo.phan).length ? `<p>Phân xử ${t(x.bo.bi)}: ${Object.entries(x.bo.phan).map(([g, y]) => `${esc(ten(Number(g)))} ${y ? 'đuổi' : 'tha'}`).join(', ')}.</p>` : ''}`;
            }).join('');
        }
        // Kể lại cả ván: ai làm gì đêm nào, ban ngày làng quyết ra sao, và chỗ nào xoay cờ.
        function keLai() {
            const t = i => `<b>${esc(ten(i))}</b>`, cua = vai => { const i = v.ghe.findIndex(g => g?.vai === vai && g.choi); return i < 0 ? '' : `${C.VAI[vai].ten} ${t(i)}`; };
            const soiLa = i => C.laSoi(ghe(i)?.vai), chuChot = i => ['boi', 'lang', 'phao', 'neu'].includes(ghe(i)?.vai);
            let xoay = false;
            return v.nhatKy.map(l => {
                if (l.k === 'dem') {
                    const d = [];
                    if (l.say >= 0) d.push(`${cua('ruou')} chuốc say ${t(l.say)}.`);
                    if (l.dung >= 0) d.push(`${cua('neu')} dựng nêu trước nhà ${t(l.dung)}.`);
                    d.push(l.can >= 0 ? `Bầy sói nhắm ${t(l.can)}${l.can2 >= 0 ? ` và ${t(l.can2)}` : ''}.` : 'Bầy sói chưa ra tay.');
                    if (l.cuu) d.push(`${cua('lang')} cứu ${t(l.can)}.`);
                    if (l.doc >= 0) d.push(`${cua('lang')} cho ${t(l.doc)} uống thuốc ngủ.`);
                    if (l.boi >= 0) d.push(`${cua('boi')} soi ${t(l.boi)}: ${l.boiSoi ? 'ra sói' : 'không phải sói'}.`);
                    if (l.oan >= 0) d.push(`${cua('trao')} vu oan ${t(l.oan)}.`);
                    if (l.kep >= 0) d.push(`${cua('nha')} dán miệng ${t(l.kep)}.`);
                    if (l.tai >= 0) d.push(`${cua('tai')} nghe lén ${t(l.tai)}.`);
                    if (l.canh >= 0) d.push(`${cua('canh')} canh nhà ${t(l.canh)}.`);
                    if (l.mut) d.push(`${cua('mut')} dò ${t(l.mut[0])} với ${t(l.mut[1])}.`);
                    if (l.moi >= 0) d.push(`${cua('ho')} mò tới ${t(l.moi)}.`);
                    if (l.trang >= 0) d.push(`${cua('trang')} lẻn cắn ${t(l.trang)}.`);
                    if (l.tuan >= 0) d.push(`${cua('tuan')} vung gậy vào ${t(l.tuan)}.`);
                    if (l.dia?.length) d.push(`${cua('dia')} mê thêm ${l.dia.map(t).join(' và ')}.`);
                    return `<li class="dem"><h4>Đêm ${l.d}</h4><ul>${d.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul><p>${l.ra.length ? `Sáng ra vắng ${l.ra.map(i => `${t(i)} (${C.VAI[ghe(i).vai].ten})`).join(', ')}.` : 'Sáng ra không ai vắng nhà.'}</p></li>`;
                }
                const bo = Object.entries(l.bo).filter(([, x]) => x === l.bi).map(([g]) => t(Number(g)));
                const duoi = l.bi >= 0 && (l.phan ? Object.values(l.phan).filter(Boolean).length > Object.values(l.phan).length / 2 : ghe(l.bi)?.song === false);
                let nhan = '';
                if (duoi && !xoay && (soiLa(l.bi) || chuChot(l.bi))) { xoay = true; nhan = `<em class="xoay">Bước ngoặt: ${soiLa(l.bi) ? 'làng bắt trúng sói' : 'làng tự bỏ mất người giỏi'}</em>`; }
                return `<li class="ngay"><h4>Ngày ${l.d}</h4><p>${l.bi < 0 ? 'Phiếu không ngã ngũ.' : `${bo.join(', ')} đưa ${t(l.bi)} ra phân xử. ${duoi ? `Làng đuổi, hoá ra là <b>${C.VAI[ghe(l.bi).vai].ten}</b>.` : 'Làng tha.'}`}</p>${nhan}</li>`;
            }).join('');
        }
        function bangGiai() {
            const t = v.thang;
            const vai = v.ghe.map((g, i) => g?.vai && g.choi ? `<li><img src="${anhVai(g.vai)}" alt=""><span>${esc(g.n)}<small>${C.VAI[g.vai].ten}</small></span></li>` : '').join('');
            return `<ul class="soi-giai">${t.giai.map(g => `<li><b>${GIAI[g.ten][0]}</b><span>${g.ai.map(i => esc(ten(i))).join(', ')} · ${g.diem} ${GIAI[g.ten][1]}</span></li>`).join('')}${v.banh ? `<li><b>Nồi bánh trên trời</b><span>Các Táo gói được ${v.banh} cái</span></li>` : ''}</ul><h3>Ai là ai</h3><ul class="soi-ai">${vai}</ul><h3>Chuyện đã xảy ra</h3><ol class="soi-nhatky soi-kelai">${keLai()}</ol>`;
        }
        function bang(loai) {
            bangMo = loai;
            $('bang').hidden = !loai;
            if (!loai) { xemVai = ''; return; }
            $('bangten').textContent = { giai: 'Kể lại cả ván', qr: `Mã làng ${ban.ma}`, khai: 'Nhận vai', so: 'Sổ làng' }[loai] || 'Bộ vai';
            if (loai === 'qr') { ve('bangnd', '<div class="gop-qr"></div><p>Giơ cho người bên cạnh quét.</p>'); const h = $('bangnd').querySelector('.gop-qr'); if (!h.childElementCount) ChoiBan.qr(h, ChoiBan.link({ hoi: 'soi', ban: ban.ma })); }
            else ve('bangnd', loai === 'giai' ? bangGiai() : loai === 'khai' ? bangKhai() : loai === 'so' ? bangSo() : bangBoVai());
        }
        function veChia() {
            const me = toi();
            ve('tren', me ? `<div class="soi-chia"><button type="button" class="soi-the-to" data-a="xem" aria-label="Giữ để lật thẻ"><img src="${hinh('the-lung')}" alt=""><b>Giữ tay để lật thẻ</b></button><p>Đã nhớ thẻ: ${v.san.length}/${songDs().length}</p></div>` : '');
            // Chưa lật thẻ thì chỉ có một việc là lật: nút "Mình nhớ rồi" hiện sau, khỏi ai bấm qua mà không biết mình là ai.
            const san = v.san.includes(v.toi), xemRoi = san || daXem === v.soVan;
            ve('hanh', me && xemRoi ? `<button type="button" class="btn btn-gold btn-lg btn-block" data-a="san" ${san ? 'disabled' : ''}>${san ? 'Chờ cả làng nhớ thẻ' : 'Mình nhớ rồi'}</button>` : '');
            nhac(!me ? 'Làng đang dở ván. Ván sau bạn vào chơi chung.' : xemRoi ? 'Che cho kỹ, đừng để người bên cạnh liếc thấy.' : 'Giữ tay lên lá bài để biết bạn là ai. Thả ra là giấu liền.');
        }
        const dauDe = (chu, phu = '') => `<div class="soi-dau-de"><b>${chu}</b>${phu ? `<span>${phu}</span>` : ''}</div>`;
        const taoThe = () => {
            const me = toi();
            return `<div class="soi-tao"><b>${me.trung ? 'Bạn đoán trúng người bị đuổi!' : 'Bạn đã lên trời làm Táo'}</b><span>${me.thien ? 'Bạn thấy hết rồi. Đừng mách người dưới trần nha.' : me.so ? 'Còn một lá phiếu sớ.' : 'Đêm đoán sói, ngày đoán ai bị đuổi. Trúng thì cuối ván lãnh giải.'}${me.tienTri ? ` Đã đoán trúng ${me.tienTri} lần.` : ''}</span></div>`;
        };
        const hanhTao = () => {
            const me = toi();
            return `<div class="soi-hang soi-tao-nut"><button type="button" class="btn soi-banh" data-a="banh">Gói bánh · ${me.banhChung || 0}</button>${me.thien ? '' : `<button type="button" class="btn" data-a="thien">Thiên nhãn</button>`}${ban.local ? '<button type="button" class="btn btn-gold" data-a="tua">Tua hết ván</button>' : ''}</div>`;
        };
        // ---------- Bảng công bố: đêm qua, kiểm phiếu, Tha hay Đuổi ----------
        const nutCui = () => `<button type="button" class="soi-cui" data-a="cui">Thêm củi nồi bánh${v.cui ? ` · ${v.cui}` : ''}</button>`;
        const chip = (i, them = '') => `<span class="soi-chip" style="--m:${MAU[i]}">${esc(ten(i))}${them}</span>`;
        const vangDem = () => (v.soLang || []).findLast(l => l.k === 'dem' && l.d === v.d)?.ra;
        const vaiLo = i => ghe(i)?.vai && (ghe(i).lat || v.pha === 'het') ? C.VAI[ghe(i).vai].ten : '';
        // Làng tập chỉ có một người thật: thư đêm bày luôn ra sáng, khỏi phải giữ thẻ mới biết.
        const thuSang = () => {
            const ds = ban.local ? (v.me?.ghi || []).filter(g => g.d === v.d) : []; if (!ds.length) return '';
            return `<div class="soi-rieng"><b>Riêng bạn</b><ul>${ds.map(g => `<li><img src="${anhVai(VAI_THU[g.k] || v.me.vai)}" alt=""><span>${thu(g)}</span></li>`).join('')}</ul></div>`;
        };
        function baoSang() {
            const ra = vangDem(); if (!ra) return '';
            const thu_ = !ban.local && v.me?.ghi?.some(g => g.d === v.d && g.k !== 'mo');
            return `<div class="soi-bao${ra.length ? ' tre' : ''}"><b>Đêm ${v.d} đã qua</b>${ra.length
                ? `<ul>${ra.map(i => `<li>${chip(i)} đã về trời${vaiLo(i) ? `, vốn là <em>${vaiLo(i)}</em>` : ''}</li>`).join('')}</ul>`
                : '<p>Cả làng còn đủ, không ai vắng nhà.</p>'}${v.cam >= 0 ? `<p>${chip(v.cam)} bị dính mạch nha, hôm nay không nói được.</p>` : ''}${v.matPhep ? '<p>Phe làng đã hết phép.</p>' : ''}${v.cui ? `<p class="cui">Nồi bánh đêm qua được thêm ${v.cui} que củi.</p>` : ''}${thu_ ? '<p class="thu">Bạn có thư đêm. Giữ nút xem thẻ để đọc.</p>' : ''}${thuSang()}</div>`;
        }
        function kiemPhieu() {
            const l = (v.soLang || []).findLast(x => x.k === 'bo' && x.d === v.d); if (!l) return '';
            const d = {}; for (const [g, x] of Object.entries(l.bo)) (d[x] ||= []).push(Number(g));
            const nang_ = ds => ds.reduce((s, k) => s + (!v.matPhep && ghe(k)?.truong ? 2 : 1), 0);
            const ds = Object.entries(d).map(([x, ai]) => [Number(x), ai, nang_(ai)]).sort((a, b) => (a[0] < 0) - (b[0] < 0) || b[2] - a[2]);
            if (!ds.length) return '<div class="soi-bao"><b>Kiểm phiếu</b><p>Không ai bỏ phiếu.</p></div>';
            return `<div class="soi-bao soi-kiem"><b>Kiểm phiếu</b><ol>${ds.slice(0, 4).map(([x, ai, so], k) => `<li style="--k:${k}"${x === l.bi ? ' class="dau"' : ''}><span class="ai">${x < 0 ? 'Không đuổi' : esc(ten(x))}</span><b>${so}</b><small>${ai.map(i => chip(i)).join('')}</small></li>`).join('')}</ol></div>`;
        }
        function congBo() {
            const l = (v.soLang || []).findLast(x => x.k === 'bo' && x.d === v.d), la = Object.entries(v.phan || {});
            if (!la.length) return l && l.bi >= 0 && v.cfg.xuNhanh ? kiemPhieu() : kiemPhieu() + (l?.bi < 0 ? '<div class="soi-bao"><p>Phiếu không ngã ngũ. Hôm nay không ai phải đi.</p></div>' : '');
            const i = l?.bi ?? v.bi, duoi = ghe(i)?.song === false;
            return `<div class="soi-bao soi-cong"><b>Làng quyết về ${esc(ten(i))}</b><p class="la">${la.map(([g, x], k) => `<span style="--k:${k};--m:${MAU[g]}" class="soi-chip ${x ? 'duoi' : 'tha'}">${esc(ten(Number(g)))} <i>${x ? 'Đuổi' : 'Tha'}</i></span>`).join('')}</p><p class="dau ${duoi ? 'duoi' : 'tha'}" style="--k:${la.length}">${duoi ? 'Đuổi' : 'Tha'}</p>${duoi && vaiLo(i) ? `<p class="la-ai" style="--k:${la.length + 2}">${esc(ten(i))} là <em>${vaiLo(i)}</em></p>` : ''}</div>`;
        }
        const nutTiep = () => ban.local ? '<button type="button" class="btn btn-gold btn-block" data-a="tiep">Xem xong, đi tiếp</button>' : '';

        /** Chữ và nút của chặng đang chơi (người và cảnh đã nằm trên sân khấu). */
        function veChang() {
            const p = v.pha, me = toi();
            if (p === 'cho') return veCho();
            if (p === 'chia') return veChia();
            if (p === 'het') {
                const t = v.thang, toiThang = t.ai.includes(v.toi);
                const tieu = { lang: 'Làng thắng, sạch bóng sói!', soi: 'Bầy sói thắng!', doi: 'Đôi uyên ương thắng!', ho: 'Hồ Ly Tinh thắng!', dia: 'Anh Kẹo Kéo thắng!', bom: 'Thằng Bờm thắng!', no: 'Bà Mất Gà thắng!', trang: 'Sói Ăn Mảnh thắng!' }[t.phe];
                const laGi = me ? `Bạn là ${C.VAI[me.vai].ten}. ` : '';
                const CANH_THANG = { lang: 'Cả làng quây bên nồi bánh, sói hết đường về.', soi: 'Bầy sói ngồi vào mâm cỗ, sân đình vắng tanh.', doi: 'Hai người nắm tay nhau đón giao thừa.', ho: 'Chỉ còn bóng hồ ly cười dưới trăng.', dia: 'Cả làng lắc lư theo tiếng loa kẹo kéo.', bom: 'Thằng Bờm lăn ra cười, đúng ý nó rồi.', no: 'Bà Mất Gà hả dạ, chửi thêm một bài cho sướng miệng.', trang: 'Một mình một mâm, không chia ai miếng nào.' };
                const mat_ = t.ai.filter(i => ghe(i)?.vai).map((i, k) => `<figure style="--k:${k}"><img src="${anhVai(ghe(i).vai)}" alt=""><figcaption>${esc(ten(i))}</figcaption></figure>`).join('');
                ve('tren', `<div class="soi-thang ${t.phe}"><h2>${tieu}</h2><p class="canh">${CANH_THANG[t.phe] || ''}</p><div class="soi-thang-mat${t.ai.length < 3 ? ' to' : ''}">${mat_}</div><p>${toiThang ? laGi + 'Ván này bạn thắng, nhận bao lì xì tinh thần!' : me ? laGi + 'Ván này bạn thua, ván sau phục thù nha.' : ''}</p></div>`);
                ve('hanh', `<button type="button" class="btn btn-block" data-a="giai">Kể lại cả ván và trao giải</button>${v.chu === v.toi ? `<div class="soi-hang"><button type="button" class="btn" data-a="dung">Đổi bộ vai</button><button type="button" class="btn btn-gold" data-a="bat">Chơi ván nữa</button></div>` : ''}`);
                return nhac(v.chu === v.toi ? '' : `Chờ ${esc(ten(v.chu))} mở ván mới.`);
            }
            if (!me) { ve('tren', ''); ve('hanh', ''); return nhac('Làng đang dở ván. Ván sau bạn vào chơi chung.'); }
            const song = me.song, tao = !song;
            let tren = tao ? taoThe() : '', hanh = tao ? hanhTao() : '', loi = '';
            if (p === 'dem' || p === 'dem2') {
                if (song && ban.local) { tren = dauDe(me.hai ? 'Chạm hai người' : 'Chạm một người'); hanh = nutCui(); loi = viecDemNay(me); } // chơi với máy thì chẳng ai nhìn trộm: nói thẳng việc, khỏi thì thầm che
                else if (song) { tren = dauDe(haiNguoi() ? 'Chạm hai người' : 'Chạm một người'); hanh = `<div class="soi-cau" role="group" aria-label="Câu thì thầm"><p>Thì thầm (ai cũng có, để khỏi lộ)</p>${C.CAU_DEM.map((c, k) => `<button type="button" data-cau="${k}">${c}</button>`).join('')}</div>` + nutCui(); loi = 'Giữ nút xem thẻ để biết chạm làm gì.'; }
                else loi = me.dem ? (me.dem.soiChon >= 0 ? `Sói đã nhắm ${esc(ten(me.dem.soiChon))}.` : 'Chấm màu là người này đang được ai chọn.') : 'Chạm để đánh dấu người bạn đoán là sói.';
            } else if (p === 'sang') {
                if (me.vietSo) { tren = dauDe('Viết lá sớ để lại', 'Bạn nghi ai?') + tren; loi = 'Chạm một người để tâu lên trời. Chỉ một lần.'; }
                else { tren = baoSang() + (tao ? tren : ''); hanh = nutTiep() + hanh; }
            } else if (p === 'ban') {
                const ra_ = vangDem();
                if (ra_ && !tao) tren = `<div class="soi-nhe">${ra_.length ? `Đêm qua vắng ${ra_.map(i => chip(i)).join(' ')}` : 'Đêm qua không ai vắng nhà'}</div>`;
                const sanSang = v.san.includes(v.toi), can = Math.ceil(songDs().filter(i => !ghe(i).off).length * .66);
                if (song) { hanh = `<div class="soi-hang soi-ban-nut">${v.cam === v.toi ? '' : '<button type="button" class="btn" data-a="khai">Nhận vai</button>'}<button type="button" class="btn btn-gold" data-a="san" ${sanSang ? 'disabled' : ''}>${sanSang ? `Đợi cả làng (${v.san.length}/${can})` : 'Bàn xong, bỏ phiếu'}</button></div>`; const chi = v.nghi?.[v.toi]; loi = v.cam === v.toi ? 'Bạn bị dính mạch nha: không nói, không chỉ, vẫn bỏ phiếu.' : chi >= 0 ? `Bạn đang chỉ <b>${esc(ten(chi))}</b>.` : 'Chạm một người để chỉ tay.'; }
            } else if (p === 'bo') {
                const dem_ = demPhieu(), minh = v.bo?.[v.toi], duocBo = song || (me.so && !me.thien);
                if (duocBo) { hanh = `<button type="button" class="btn ${minh === -1 ? 'btn-gold' : ''} btn-block" data-a="hoa" aria-pressed="${minh === -1}">Không đuổi ai${dem_[-1] ? ` (${dem_[-1].length})` : ''}</button>`; loi = minh >= 0 ? `Phiếu của bạn: <b>${esc(ten(minh))}</b>. Còn giờ thì đổi được.` : minh === -1 ? 'Bạn chọn không đuổi ai.' : !song ? 'Bạn còn đúng một lá phiếu sớ.' : v.boLai ? 'Hoà phiếu: chọn một trong những người đang hoà.' : 'Chạm người bạn muốn đuổi.'; }
            } else if (p === 'bien') {
                const toiBi = v.bi === v.toi;
                if (!tao) tren = kiemPhieu();
                loi = toiBi ? (ban.local ? 'Tới lượt bạn phân trần. Gõ vào Chuyện làng hay bấm Nhận vai, rồi bấm Nói xong.' : 'Tới lượt bạn phân trần. Nói bằng mic hoặc nhắn vào chuyện làng.') : `Nghe ${esc(ten(v.bi))} phân trần.`;
                if (song) hanh = toiBi ? `<div class="soi-hang soi-ban-nut">${v.cam === v.toi ? '' : '<button type="button" class="btn" data-a="khai">Nhận vai</button>'}<button type="button" class="btn btn-gold" data-a="san">Nói xong</button></div>` : '<button type="button" class="btn btn-block" data-a="chat">Hỏi một câu</button>';
            } else if (p === 'phan') {
                if (!tao) tren = kiemPhieu();
                loi = `${v.daPhan?.length || 0} người đã bỏ`;
                const thuongBi = me.thuong === v.bi;
                if (song) { hanh = v.bi === v.toi ? '' : `<div class="soi-phan"><button type="button" class="btn" data-phan="0" aria-pressed="${v.phanToi === false}">Tha</button>${thuongBi ? '' : `<button type="button" class="btn btn-gold" data-phan="1" aria-pressed="${v.phanToi === true}">Đuổi</button>`}</div>`; if (v.phanToi !== undefined) loi = `Bạn chọn <b>${v.phanToi ? 'Đuổi' : 'Tha'}</b>. ${loi}.`; if (v.bi === v.toi) loi = 'Làng đang quyết số phận bạn.'; else if (thuongBi && v.phanToi === undefined) loi = 'Người thương của bạn: bạn chỉ có thể tha.'; }
            } else if (p === 'xu') {
                
                loi = ''; // bảng công bố đã đếm phiếu rồi
                tren = congBo() + (tao ? tren : ''); hanh = nutTiep() + hanh;
            } else if (p === 'phao') {
                const minh = v.phaoAi === v.toi;
                loi = minh ? 'Bạn còn một tràng pháo. Chạm vào người bạn muốn kéo theo.' : `${esc(ten(v.phaoAi))} đang châm pháo…`;
                if (minh) hanh = '<button type="button" class="btn btn-block" data-a="thoi">Thôi, không đốt</button>';
            }
            if (tao && (p === 'ban' || p === 'bo' && !(me.so && !me.thien))) loi = me.doanDuoi >= 0 ? `Bạn đoán hôm nay làng đuổi <b>${esc(ten(me.doanDuoi))}</b>.` : 'Chạm người bạn đoán hôm nay làng sẽ đuổi.';
            ve('tren', tren); ve('hanh', hanh); nhac(loi);
        }

        // ---------- Chuyện làng ----------
        // Câu mới thì hiện bong bóng ngay trên đầu người nói: cuộc cãi diễn ra giữa sân, khỏi mở khung chat mới biết.
        let bongDen = null;
        function noiTrenDau(ds) {
            const dau = bongDen === null, tu = bongDen || 0;
            bongDen = ds.at(-1)?.id || tu;
            if (dau || chatMo && !desktop.matches) return;
            for (const t of ds) {
                const li = t.id > tu && t.k === 'lang' && ghe(t.g)?.song !== false ? oLi.get(t.g) : null;
                if (!li) continue;
                li.querySelector('.soi-noi')?.remove();
                const bong = document.createElement('span'); bong.className = 'soi-noi'; bong.textContent = t.s;
                const s = st(t.g), x = s ? S.oGhe(s)[0] + S.oGhe(s)[2] / 2 : 0, rong = $('ghe').clientWidth;
                if (x < rong * .33) bong.classList.add('trai'); else if (x > rong * .67) bong.classList.add('phai');
                li.append(bong); li.classList.add('dang-noi-chu');
                setTimeout(() => { bong.remove(); if (!li.querySelector('.soi-noi')) li.classList.remove('dang-noi-chu'); }, 5000);
            }
        }
        function veChat() {
            const me = toi(), dem_ = v.pha === 'dem' || v.pha === 'dem2', ngu = dem_ && !!me?.song;
            const ds = ngu ? [] : v.chat.filter(t => t.k !== 'soi');
            if (!ngu) noiTrenDau(ds);
            const kenh = me ? me.kenh : v.pha === 'cho' || v.pha === 'het' ? 'lang' : '';
            const moi = ds.filter(t => t.id > chatDoc && t.g !== v.toi).length;
            if (chatMo) chatDoc = ds.at(-1)?.id || chatDoc;
            $('moi').hidden = chatMo || !moi; $('moi').textContent = moi > 9 ? '9+' : moi;
            const cuoi = ds.at(-1);
            $('nhay').textContent = !chatMo && moi && cuoi ? `${cuoi.n}: ${cuoi.s}` : 'Chuyện làng';
            const hop = $('tin'), cuoiCung = hop.scrollHeight - hop.scrollTop - hop.clientHeight < 60;
            const truoc = cu.get('tin');
            ve('tin', ds.length ? ds.map(t => `<li class="${t.k}${t.g === v.toi ? ' minh' : ''}"><b style="--m:${MAU[t.g]}">${esc(t.n)}</b><span>${esc(t.s)}</span></li>`).join('') : `<li class="trong">${ngu ? 'Làng đang ngủ. Sáng ra mình nói tiếp.' : 'Chưa ai nói gì. Mở lời đi.'}</li>`);
            if (truoc !== cu.get('tin') && (cuoiCung || !truoc)) hop.scrollTop = hop.scrollHeight;
            const go = $('go'), o = go.querySelector('input');
            go.hidden = !kenh;
            o.placeholder = kenh === 'tao' ? 'Tám chuyện trên trời…' : 'Nhắn cả làng…';
            $('kenh').textContent = dem_ && me?.song ? 'Đêm: làng đang ngủ' : kenh === 'tao' ? 'Táo tám chuyện' : 'Chuyện làng';
        }

        // ---------- Đang ở đâu trong một ngày ----------
        const BUOC = ['Đêm', 'Sáng', 'Bàn', 'Phiếu', 'Xử'];
        let buocCu = 0;
        function veBuoc() {
            const p = v.pha, k = { dem: 0, dem2: 0, sang: 1, ban: 2, bo: 3, bien: 4, phan: 4, xu: 4 }[p] ?? (p === 'phao' ? buocCu : -1);
            $('buocdi').hidden = k < 0;
            if (k < 0) return;
            buocCu = k;
            ve('buocdi', BUOC.map((t, i) => `<li class="${i < k ? 'qua' : i === k ? 'day' : ''}"${i === k ? ' aria-current="step"' : ''}>${t}</li>`).join(''));
        }

        // ---------- Vẽ lại theo chặng ----------
        function veTat() {
            if (!v) return;
            const pha = v.pha, song = v.me ? v.me.song : true;
            nen.dataset.pha = pha; nen.dataset.toi = demNha() ? 'dem' : 'ngay';
            $('tieude').textContent = pha === 'cho' ? (ban.local ? 'Làng tập chơi' : `Làng ${ban.ma}`) : pha === 'chia' ? 'Chia thẻ' : pha === 'het' ? 'Tàn cuộc' : demNha() ? `Đêm ${v.d}` : `Ngày ${v.d}`;
            $('phu').textContent = v.bai && pha !== 'cho' ? `Còn ${songDs().length} người · ${v.bai.filter(C.laSoi).length} sói lúc đầu` : ban.local ? 'Bà con máy chơi cùng' : 'Sói Về Ăn Tết';
            const conToi = v.me && !ban.local;
            $('thu').hidden = !(v.me?.ghi?.length && (pha === 'sang' || pha === 'ban'));
            nen.querySelector('[data-a=xem].soi-xem').hidden = !v.me || pha === 'cho' || pha === 'het';
            nen.querySelector('[data-a=loa]').setAttribute('aria-pressed', String(loaBat()));
            nen.querySelector('[data-b=thoai]').hidden = !!ban.local;
            if (!ban.local && typeof BaiThoai !== 'undefined') BaiThoai.khoa(!conToi || pha === 'het' ? '' : !song ? 'Bạn đã lên trời làm Táo nên làng không còn nghe tiếng bạn.' : demNha() ? 'Làng đang ngủ nên micro tạm khóa tới sáng.' : '');
            veBuoc(); dongBo(); veGhe(); veChang(); veChat(); amNen();
            if (lapPhong && pha !== 'cho') { lapPhong.dong(); lapPhong = null; }
            if (bangMo === 'giai' && pha !== 'het' || bangMo === 'qr' && pha !== 'cho' || bangMo === 'khai' && !(pha === 'ban' || pha === 'bien' && v.bi === v.toi)) bang('');
            else if (bangMo) bang(bangMo);
            nen.querySelector('[data-a=so]').hidden = !v.me || pha === 'cho';
            if (!$('the').hidden) veThe();
            doVung();
        }

        // ---------- Thẻ kín: chỉ hiện khi đang giữ nút ----------
        function veThe() {
            const me = toi(); if (!me) return;
            const [thang, demViec, meo] = THE[me.vai], vai = C.VAI[me.vai];
            const bay = me.bay ? `<p class="bay">Bầy sói: ${me.bay.map(i => `<b>${esc(ten(i))}</b>`).join(', ')}</p>` : '';
            const thuong = me.thuong !== undefined ? `<p class="thuong">Người thương: <b>${esc(ten(me.thuong))}</b> (không bỏ phiếu đuổi nhau được)</p>` : '';
            const thuoc = (me.thuoc ? `<p>Thuốc cứu: ${me.thuoc.cuu ? 'còn' : 'đã dùng'} · Thuốc ngủ: ${me.thuoc.doc ? 'còn' : 'đã dùng'}</p>` : '')
                + (me.dan !== undefined ? `<p>Gậy tuần đinh: ${me.dan ? 'còn một cú' : 'đã vung'}</p>` : '')
                + (me.muc >= 0 ? `<p class="thuong">Bạn nghi bắt gà: <b>${esc(ten(me.muc))}</b></p>` : me.hoaBom ? '<p class="thuong">Giờ bạn ăn vạ: làng đuổi bạn là bạn thắng.</p>' : '')
                + (me.conLai !== undefined ? `<p>Đã mê ${me.lan.length} người, còn ${me.conLai} người chưa mê.</p>` : '')
                + (me.trongLan ? '<p class="thuong">Bạn đang mê tiếng loa của Anh Kẹo Kéo.</p>' : '')
                + (me.hetPhep ? '<p class="bay">Cụ mất vì tay làng: bạn hết phép.</p>' : '')
                + (me.doiCan ? '<p class="bay">Bầy nổi điên: đêm nay tha được hai nhà.</p>' : '');
            const dem_ = v.pha === 'dem' || v.pha === 'dem2';
            const dem = dem_ && me.song ? `${phepThe(me)}<p class="viec"><b>Đêm nay:</b> ${viecDemNay(me)}</p>` : '';
            const soiNoi = me.bay ? v.chat.filter(t => t.k === 'soi').slice(-2).map(t => `<li><b>${esc(t.n)}</b>: ${esc(t.s)}</li>`).join('') : '';
            const moNhac = me.vai === 'truong' && me.song && !ghe(v.toi).truong && (v.pha === 'ban' || v.pha === 'bo') ? '<p class="bay">Gõ mõ lộ thẻ: đóng thẻ rồi giữ lên mặt mình một giây.</p>' : '';
            const thuDs = me.ghi.slice(-3).reverse().map(g => `<li>${thu(g)}</li>`).join('');
            ve('the', `<div class="soi-the-mo phe-${vai.phe}"><span class="soi-bai"><img src="${hinh('the-' + me.vai)}" alt=""><b>${vai.ten}</b></span><div class="soi-the-chu"><p class="phe">${PHE[vai.phe]} (như ${vai.quen})</p><p><b>Thắng khi</b> ${esc(thang.toLowerCase())}</p><p><b>Việc của bạn:</b> ${esc(demViec.toLowerCase())}</p>${dem}${dem ? '' : `<p class="meo">${esc(meo)}</p>`}${bay}${soiNoi ? `<ul>${soiNoi}</ul>` : ''}${thuong}${thuoc}${moNhac}${thuDs ? `<h4>Thư đêm</h4><ul>${thuDs}</ul>` : ''}</div></div>`);
        }
        let giuThe = false, daXem = -1; // ván mà người này đã lật thẻ của mình
        const moThe = () => { if (!toi() || v.pha === 'cho') return; giuThe = true; daXem = v.soVan; veThe(); $('the').hidden = false; rung(20); am('lat'); };
        const dongThe = () => { if (!giuThe) return; giuThe = false; $('the').hidden = true; ve('the', ''); if (v?.pha === 'chia') { veChia(); doVung(); } };
        // Giữ lên mặt mình: chỉ có tác dụng với Trưởng thôn, không để lộ nút nào trên màn.
        let henMo = 0;
        const thoiMo = () => clearTimeout(henMo);
        nen.addEventListener('pointerdown', e => {
            const me = toi(), o = e.target.closest('li')?.querySelector('.soi-ghe');
            if (!o || Number(o.dataset.g) !== v?.toi || me?.vai !== 'truong' || !me.song || ghe(v.toi).truong || (v.pha !== 'ban' && v.pha !== 'bo')) return;
            henMo = setTimeout(() => { am('mo'); ban.gui({ t: 'go' }); }, 900);
        });
        for (const su of ['pointerup', 'pointercancel', 'pointerleave']) nen.addEventListener(su, thoiMo);
        nen.addEventListener('pointerdown', e => { moTieng(); if (e.target.closest('[data-a=xem]')) { e.preventDefault(); moThe(); } });
        for (const su of ['pointerup', 'pointercancel', 'blur']) addEventListener(su, dongThe);
        nen.addEventListener('contextmenu', e => { if (e.target.closest('[data-a=xem]')) e.preventDefault(); });
        const phim = e => {
            if (e.target.closest?.('[data-a=xem]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (e.type === 'keydown') { if (!giuThe) moThe(); } else dongThe(); }
        };
        nen.addEventListener('keydown', phim); nen.addEventListener('keyup', phim);

        // ---------- Bấm ----------
        // Cảnh dùng phép: huy hiệu vai bay từ chỗ mình tới người được chọn. Chỉ làng tập mới diễn giữa sân;
        // làng nhiều máy thì cảnh nằm trong thẻ kín, ai ngồi cạnh liếc qua cũng không đoán được vai.
        function dienPhep(kieu, x) {
            const toiNha = oLi.get(x), nha = oLi.get(v.toi); if (!toiNha || !nha) return;
            const goc = nen.getBoundingClientRect(), tam = li => { const r = li.getBoundingClientRect(); return [r.left + r.width / 2 - goc.left, r.top + r.height * .42 - goc.top]; };
            const [x0, y0] = tam(nha), [x1, y1] = tam(toiNha), el = document.createElement('span');
            el.className = 'soi-phep ' + PHEP[kieu][0] + (itDong() ? ' dung' : '');
            el.style.cssText = `left:${x1}px;top:${y1}px;--dx:${x0 - x1}px;--dy:${y0 - y1}px`;
            el.innerHTML = `<span class="hat">${hatPhep}</span><img src="${anhVai(v.me.vai)}" alt=""><b>${PHEP[kieu][1]} ${esc(ten(x))}</b>`;
            nen.append(el); setTimeout(() => el.remove(), 1900);
            // Câu chú thích không được lòi khỏi mép màn.
            const chu = el.querySelector('b'), nua = chu.offsetWidth / 2, du = Math.max(8 + nua - x1, Math.min(0, goc.width - 8 - nua - x1));
            if (du) chu.style.marginLeft = du + 'px';
        }
        function phepThe(me) {
            const chon = dangChon().filter(x => x >= 0 && x !== v.toi); if (!chon.length) return '';
            const dong = me.viec === 'thuoc'
                ? chon.map(x => [me.cuu && x === me.can ? 'cuu' : 'ngu', [x]])
                : [[me.viec, chon]];
            return dong.filter(([k]) => PHEP[k]).map(([k, ds]) => `<div class="soi-phep-the ${PHEP[k][0]}"><span class="hinh"><span class="hat">${hatPhep}</span><img src="${anhVai(me.vai)}" alt=""></span><b>${PHEP[k][1]} ${ds.map(x => esc(ten(x))).join(' và ')}</b></div>`).join('');
        }

        // Ban đêm ai chạm cũng thấy y như nhau: một dấu ✓. Chạm để làm gì thì chỉ thẻ kín nói.
        function chamDem(g) {
            const me = toi(), viec = me.viec, duoc = me.duoc || [], cu = dangChon();
            const khong = () => App.showToast('Đêm nay không chạm được nhà này. Chọn nhà khác nha.');
            const doi2 = () => (cu.includes(g) ? cu.filter(x => x !== g) : [...cu, g].slice(-2));
            if (viec === 'thuoc') {
                const co = cu.includes(g), cuu = g === me.can && me.thuoc.cuu;
                const lenh = cuu ? { t: 'chon', cuu: !co } : g === v.toi ? { t: 'chon', cuu: false, x: -1 } : me.thuoc.doc ? { t: 'chon', x: co ? -1 : g } : null;
                if (!lenh) return khong();
                chonTam = g === v.toi ? [g] : co ? cu.filter(x => x !== g) : [...cu.filter(x => cuu || x === me.can && me.thuoc.cuu), g];
                if (ban.local && !co && g !== v.toi) dienPhep(cuu ? 'cuu' : 'ngu', g);
                return void ban.gui(lenh);
            }
            if (!duoc.includes(g)) return khong();
            const dien = () => { if (ban.local && PHEP[viec] && g !== v.toi && chonTam.includes(g) && !cu.includes(g)) dienPhep(viec, g); };
            if (me.hai) { chonTam = doi2(); dien(); return void ban.gui({ t: 'chon', x: chonTam[0] ?? -1, y: chonTam[1] ?? -1 }); }
            chonTam = !ban.local && haiNguoi() ? doi2() : cu[0] === g ? [] : [g]; // làng tập khỏi phải che: việc chọn một thì chỉ một dấu
            dien();
            ban.gui({ t: 'chon', x: chonTam.includes(g) ? g : chonTam[0] ?? -1 });
        }
        function moChat(mo) {
            chatMo = mo; $('chat').hidden = !mo && !desktop.matches; nen.classList.toggle('co-chat', mo);
            if (desktop.matches) { chatMo = true; $('chat').hidden = false; }
            veChat(); if (mo && !desktop.matches) { const o = $('go').querySelector('input'); $('tin').scrollTop = $('tin').scrollHeight; if (!$('go').hidden) o.focus({ preventScroll: true }); }
        }
        async function roi() {
            if (dong) return;
            const dangChoi = v && !['cho', 'het'].includes(v.pha) && v.me?.song && !ban.local;
            if (dangChoi && !await App.ask('Đang dở ván. Ra khỏi làng rồi vẫn vào lại được bằng mã. Ra hả?', 'Ra')) return;
            api.dong(true);
        }
        nen.addEventListener('click', async e => {
            const bam = e.target.closest('button'); if (!bam || !v) return;
            const a = bam.dataset.a, g = bam.dataset.ghe !== undefined ? Number(bam.dataset.ghe) : null, me = toi(), pha = v.pha;
            if (bam.dataset.b === 'thoai') { if (typeof BaiThoai === 'undefined') return; const h = $('bthoai'); h.hidden = !h.hidden; bam.setAttribute('aria-expanded', String(!h.hidden)); if (!h.hidden) BaiThoai.open(h, ban); return; }
            if (bam.dataset.cau !== undefined) { am('cham'); ban.gui({ t: 'chat', cau: Number(bam.dataset.cau) }); App.showToast('Đã thì thầm.'); return; }
            if (bam.dataset.phan !== undefined) { am('mo'); ban.gui({ t: 'phan', duoi: bam.dataset.phan === '1' }); return; }
            if (bam.dataset.xemvai) { xemVai = bam.dataset.xemvai; return bang('bovai'); }
            if (bam.dataset.kv) { nhap = { vai: bam.dataset.kv, x: -1, y: -1, kq: null }; return bang('khai'); }
            if (bam.dataset.kx !== undefined) { const k = Number(bam.dataset.kx); nhap.x = nhap.x === k ? -1 : k; return bang('khai'); }
            if (bam.dataset.ky !== undefined) { const k = Number(bam.dataset.ky); nhap.y = nhap.y === k ? -1 : k; return bang('khai'); }
            if (bam.dataset.kq !== undefined) { const k = bam.dataset.kq; nhap.kq = k === 'true' ? true : k === 'false' ? false : Number(k); return bang('khai'); }
            if (g !== null) {
                am('cham'); rung(15); const s_ = st(g); if (s_) s_.nhay = .8;
                if (pha === 'dem' || pha === 'dem2') {
                    if (!me.song) return void ban.gui({ t: 'doan', x: g });
                    chamDem(g); return veTat();
                }
                if (pha === 'phao') return void ban.gui({ t: 'chon', x: g });
                if (me && !me.song && (pha === 'ban' || pha === 'bo' && !(me.so && !me.thien))) return void ban.gui({ t: 'doanDuoi', x: me.doanDuoi === g ? -1 : g });
                if (me && !me.song && pha !== 'bo' && pha !== 'sang') return void ban.gui({ t: 'doan', x: g });
                if (pha === 'sang') return void ban.gui({ t: 'so', x: g });
                if (pha === 'ban') return void ban.gui({ t: 'nghi', x: v.nghi?.[v.toi] === g ? -1 : g });
                if (pha === 'bo') return void ban.gui({ t: 'bo', x: g });
                return;
            }
            if (a === 'roi') return roi();
            if (a === 'huong') return void HuongDan?.mo('soi', { tu: 'choi' });
            if (a === 'im') return boQua();
            if (a === 'loa') { nho.loa = !loaBat(); luu(); bam.setAttribute('aria-pressed', String(nho.loa)); if (!nho.loa) imLoi(); else moTieng(); amNen(); App.showToast(nho.loa ? 'Máy này đọc lời quản trò. Cả phòng chung một loa là hay nhất.' : 'Đã tắt giọng quản trò trên máy này.'); return; }
            if (a === 'chat') return moChat(!chatMo || desktop.matches);
            if (a === 'moi') return void ChoiBan.gui('Sói Về Ăn Tết', `Vào làng ${ban.ma} chơi Ma Sói ngày Tết với mình nè!`, ChoiBan.link({ hoi: 'soi', ban: ban.ma }), bam);
            if (a === 'qr') return bang('qr');
            if (a === 'bovai') return bang('bovai');
            if (a === 'lap') return moLapPhong();
            if (a === 'khai') { nhap = { vai: '', x: -1, y: -1, kq: null }; return bang('khai'); }
            if (a === 'khaiGui') { ban.gui({ t: 'khai', ...nhap }); am('lat'); return bang(''); }
            if (a === 'so') return bang(bangMo === 'so' ? '' : 'so');
            if (a === 'giai') return bang('giai');
            if (a === 'dongbang') return bang('');
            if (a === 'bat') { moTieng(); bang(''); bam.disabled = true; setTimeout(() => { bam.disabled = false; }, 1500); return void ban.gui({ t: 'bat' }); }
            if (a === 'dung') {
                if (ban.local) return moLapTap(ghe(v.toi)?.n || 'Bạn', () => api.dong(true));
                moLapSau = true; return void ban.gui({ t: 'dung' });
            }
            if (a === 'san') return void ban.gui({ t: 'san' });
            if (a === 'tiep') return void ban.gui({ t: 'tiep' });
            if (a === 'hoa') return void ban.gui({ t: 'bo', x: -1 });
            if (a === 'thoi') return void ban.gui({ t: 'chon', x: -1 });
            if (a === 'thien') { if (await App.ask(`Mở thiên nhãn là thấy hết vai và chuyện ban đêm${me.so ? ', đổi lại mất lá phiếu sớ' : ''}. Mở hả?`, 'Mở')) ban.gui({ t: 'thien' }); return; }
            if (a === 'tua') { am('mo'); return void ban.tua?.(); }
            if (a === 'banh') { am('mo'); bam.classList.remove('nay'); void bam.offsetWidth; bam.classList.add('nay'); banhCho++; return; }
            if (a === 'cui') { am('mo'); bam.classList.remove('nay'); void bam.offsetWidth; bam.classList.add('nay'); cuiCho++; return; }
        });
        $('go').onsubmit = e => { e.preventDefault(); const o = e.target.querySelector('input'), s = o.value.trim(); if (!s) return; if (ban.gui({ t: 'chat', s })) o.value = ''; };
        // Táo bấm gói bánh liên tục thì gom lại gửi một lần cho đỡ tốn lượt.
        let banhCho = 0, cuiCho = 0; const goiBanh = setInterval(() => { if (banhCho) { ban.gui({ t: 'banh', n: banhCho }); banhCho = 0; } if (cuiCho && demNha()) ban.gui({ t: 'cui', n: Math.min(5, cuiCho) }); cuiCho = 0; }, 1500);

        // ---------- Đồng hồ ----------
        let daNhac = '';
        // Đổi chữ ngay trong nút chữ cũ, và chỉ khi khác: thay nút chữ mới là trình duyệt tính lại kiểu cho cả trang (vì body:has).
        const chuCon = $('con').appendChild(document.createTextNode(''));
        const datCon = (chu, ty) => { if (chuCon.data !== chu) chuCon.data = chu; if ($('vach').style.transform !== ty) $('vach').style.transform = ty; };
        function gio() {
            nen.classList.toggle('soi-gon', S.gon()); // máy ì thì lớp chữ, nút cũng bỏ bớt bóng và nhịp lắc
            if (!v?.het || v.pha === 'het' || ban.local && (v.pha === 'sang' || v.pha === 'xu')) return datCon('', 'scaleX(0)'); // làng tập đợi người chơi bấm, khỏi đếm
            const con = Math.max(0, v.het - ban.bayGio()), tong = Math.max(1, v.het - v.tu);
            datCon(Math.ceil(con / 1000) + 's', `scaleX(${Math.min(1, con / tong).toFixed(2)})`);
            const khoaNhac = v.pha + v.tu;
            if ((v.pha === 'dem' || v.pha === 'dem2') && con < 7000 && con > 5000 && daNhac !== khoaNhac) { daNhac = khoaNhac; if (v.pha === 'dem') doc('gap', 0); rung(40); }
        }
        vongGio = setInterval(gio, 250);

        const huyNghe = ban.on(moi => {
            const chang = moi.pha + (moi.d || 0) + (moi.tu || 0), cuV = v, doiChang = chang !== chonDem;
            if (doiChang) { chonDem = chang; chonTam = null; dongThe(); }
            v = moi;
            const tinMoi = v.tin || [], moiTin = [];
            // Làng tập chia thẻ xong mới mở màn này, nên lời mở màn đã nằm sẵn: vẫn coi là chuyện mới để ông từ kể.
            if (tinCu === null && v.pha === 'chia' && tinMoi.at(-1)?.k === 'mo') tinCu = tinMoi.at(-1).id - 1;
            if (tinCu === null) { tinCu = tinMoi.at(-1)?.id || 0; if (tinMoi.length) hienLoi(loiTin(tinMoi.at(-1))); }
            else for (const t of tinMoi) if (t.id > tinCu) { tinCu = t.id; moiTin.push(t); }
            if (v.pha === 'cho') { tinCu = 0; hienLoi(v.toi === v.chu ? 'Rủ đủ người rồi mình bắt đầu. Đông càng vui.' : 'Ngồi xích lại, đợi chủ làng bắt đầu.'); if (cuV && cuV.pha !== 'cho') { tua(''); dangDien.clear(); } }
            // Tua một lèo thì chỉ kể chuyện chót, khỏi đọc lại cả mấy đêm.
            for (const t of moiTin.length > 6 && v.pha === 'het' ? moiTin.slice(-1) : moiTin) keChuyen(t); // giữ người vừa rời làng lại ghế trước khi vẽ trạng thái mới
            veTat();
            if (doiChang) canhTroi(chuaDien);
            dienPhieu(cuV); gio(); chuaDien = false;
        });
        ban.onTu = chu => { if (chu) App.showToast(chu, 'error'); };
        ban.onMat = chu => { App.showToast(chu, 'error'); api.dong(false); };
        ban.onChange = () => { nen.classList.toggle('mat-mang', !ban.connected); };
        const thayMan = () => { if (desktop.matches) { chatMo = true; $('chat').hidden = false; } else { chatMo = false; $('chat').hidden = true; nen.classList.remove('co-chat'); } veChat(); };
        desktop.addEventListener('change', thayMan); thayMan();

        if (!ban.local) {
            Moi.ngoi('soi', ban.ma);
            if (typeof BaiThoai !== 'undefined') BaiThoai.attach(ban, { root: nen, nameAt: g => nen.querySelector(`.soi-ghe[data-g="${g}"]`), matOf: g => nen.querySelector(`.soi-ghe[data-g="${g}"] .mat`), seatOf: g => Number(g) });
        }
        const api = {
            dong(roiLang) {
                if (dong) return; dong = true;
                huyNghe(); clearInterval(vongGio); clearInterval(goiBanh); clearTimeout(tuaHen); imLoi(); clearTimeout(henMieng); quanSat.disconnect(); S.dung(); if (typeof SoiAm !== 'undefined') SoiAm.nghi();
                for (const su of ['pointerup', 'pointercancel', 'blur']) removeEventListener(su, dongThe);
                desktop.removeEventListener('change', thayMan);
                ban.dong(roiLang !== false); Moi.roi(ban.ma); lapPhong?.dong(); lapPhong = null;
                nen.remove(); document.body.classList.remove('gop-dang-choi'); veBia?.(); man = null;
            }
        };
        man = api;
        window.Lui?.lop(nen, () => { if (!$('the').hidden) return dongThe(); if (bangMo) return bang(''); if (chatMo && !desktop.matches) return moChat(false); if (!$('bthoai').hidden) { $('bthoai').hidden = true; return; } roi(); });
    }

    // ---------- Vào từ link mời ----------
    Moi.them('soi', { ten: () => nho.ten, async vao(ma, tenKhach, con) {
        const ban = await B.vaoLang(ma, tenKhach, nho.mat);
        if (!con()) { ban.dong(); return; }
        nho.ten = tenKhach; luu(); Hoi.open('soi'); choi(ban);
    } });
    const bia = '<img class="chay-bia" src="art/3d/soi-bia.webp?v=2" width="960" height="720" alt="" loading="lazy">';
    Hoi.add('soi', 'Sói Về Ăn Tết', stage => sanh(stage), () => `<div class="chay-bien"><button data-hoi="soi">${bia}<span><strong>Sói Về Ăn Tết</strong><em>Ma Sói ngày Tết: ai là sói đội lốt khách?</em></span></button></div>`);
    return { sanh, choi };
})();
