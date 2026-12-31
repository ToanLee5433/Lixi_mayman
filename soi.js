// Sói Về Ăn Tết: sảnh, phòng chờ, màn chơi và quản trò. Luật ở soi-core.js, chỗ nối ở soi-ban.js, lời ông từ ở soi-giong-moc.js.
// Nguyên tắc: nhìn màn hình, nghe tiếng, máy rung ở ai cũng như nhau; chuyện riêng chỉ hiện khi giữ nút "xem thẻ".
const Soi = (() => {
    const C = SoiCore, B = SoiBan, kit = Hoi.kit, esc = ChoiBan.esc, khoa = 'lixi-soi-v1';
    let nho = { ten: '', mat: Math.floor(Math.random() * 9), loa: null, van: 0 }; // lần đầu cho mặt ngẫu nhiên, khỏi cả làng giống nhau
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(khoa)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const luu = () => { try { localStorage.setItem(khoa, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    luu(); // nhớ luôn mặt vừa bốc cho lần sau
    const keu = (ten, o) => { try { Sound.play(ten, o); } catch { /* Không có tiếng vẫn chơi được. */ } };
    const rung = x => { if (!kit.calm()) try { navigator.vibrate?.(x); } catch { /* Máy không rung. */ } };

    const MAT = ['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di'];
    const MAU = ['#d8261c', '#f3a21b', '#2f8f4e', '#2d7fd0', '#9b4fc4', '#ec6b93', '#16a2a0', '#b5651d', '#e85d24', '#5566d6', '#6a9a1f', '#c2367a', '#1f8a70', '#a8423f', '#7a6ad0', '#c79a12'];
    const anhMat = m => `art/3d/n-${MAT[m % MAT.length]}-hoi.webp?v=tro1`;
    const anhVai = v => `art/3d/soi-${v}.webp?v=1`;
    const THE = { // mỗi vai: thắng khi nào, đêm làm gì, mẹo cho người mới
        dan: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi (chỉ để tính điểm).', 'Nghe kỹ, hỏi vặn, rồi bỏ phiếu.'],
        soi: ['Sói đông bằng bà con còn lại.', 'Cùng bầy chọn một người tha về hang.', 'Ban ngày làm bộ hiền, chỉ tay người khác.'],
        non: ['Sói đông bằng bà con còn lại.', 'Cùng bầy chọn một người tha về hang.', 'Thầy Bói soi bạn chỉ thấy bà con. Cứ tự tin.'],
        boi: ['Đuổi hết sói khỏi làng.', 'Gieo quẻ: chọn một người, biết có phải sói không.', 'Giữ quẻ tới lúc chắc, lộ sớm là sói tha.'],
        neu: ['Đuổi hết sói khỏi làng.', 'Dựng nêu trước nhà một người (cả nhà mình), sói không vào được.', 'Không giữ một nhà hai đêm liền.'],
        lang: ['Đuổi hết sói khỏi làng.', 'Được biết sói nhắm ai. Cứu một lần, cho thuốc ngủ một lần.', 'Đừng phí thuốc ngay đêm đầu.'],
        phao: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Khi rời làng, đốt pháo kéo theo một người.'],
        mai: ['Đuổi hết sói khỏi làng, hoặc đôi mình ghép sống tới cuối.', 'Đêm đầu se duyên hai người.', 'Một người trong đôi rời làng thì người kia đi theo.'],
        tho: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Sói cắn lần đầu không sao đâu.'],
        truong: ['Đuổi hết sói khỏi làng.', 'Đêm chọn người bạn thấy khả nghi.', 'Ban ngày gõ mõ lộ thẻ, lá phiếu tính đôi.'],
        bom: ['Làng bỏ phiếu đuổi trúng bạn là bạn thắng.', 'Đêm chọn người bạn thấy khả nghi.', 'Làm sao cho người ta nghi, mà đừng lộ liễu quá.']
    };
    const PHE = { lang: 'Phe làng', soi: 'Phe sói', rieng: 'Phe riêng mình' };
    const DEM_VIEC = { can: 'Tha ai về hang đêm nay?', boi: 'Gieo quẻ xem ai là sói', neu: 'Dựng nêu giữ nhà ai?', doi: 'Se duyên: chọn hai người', nghi: 'Bạn nghi ai là sói?', tin: 'Bạn tin ai nhất?', thuoc: 'Cứu, cho thuốc ngủ, hay giữ thuốc?' };
    const MO = ['Mơ thấy nồi bánh chưng biết nói: “Coi chừng người ngồi bên”.', 'Mơ thấy bà Nội hỏi bao giờ cưới. Tỉnh dậy còn run.', 'Mơ thấy lì xì toàn tờ năm trăm. Đếm chưa xong thì gà gáy.', 'Mơ thấy con mèo nhà hàng xóm đội nón lá.', 'Mơ thấy mình gói bánh mà thiếu lạt.', 'Mơ thấy cây mai nở hoa đúng giao thừa.', 'Mơ thấy sói đi chợ Tết mua mứt dừa.', 'Mơ thấy ông đồ viết tặng chữ “Nghi”.', 'Mơ thấy cả làng múa lân, lân ngáp.', 'Mơ thấy tràng pháo nổ toàn giấy đỏ.', 'Mơ thấy chén chè kho chạy mất.', 'Mơ thấy dê nói tiếng người: “Ngủ tiếp đi”.', 'Mơ thấy trúng bầu cua ba con cua.', 'Mơ thấy đi xông đất nhầm nhà.', 'Mơ thấy dưa hành biến thành dưa hấu.', 'Mơ thấy áo dài mới bị chật.', 'Mơ thấy cả nhà chụp ảnh mà thiếu một người.', 'Mơ thấy cành đào chỉ đường ra đình.', 'Mơ thấy mâm ngũ quả cãi nhau.', 'Mơ thấy tiếng cốc cốc ngoài cổng.', 'Mơ thấy ai đó rửa lá dong lúc nửa đêm.', 'Mơ thấy ông Táo quên mũ.', 'Mơ thấy mình được mừng tuổi hai lần.', 'Mơ thấy con gà trống ngủ quên.'];
    const GIAI = { mat: ['Mắt tinh nhất', 'đêm nghi trúng sói'], tin: ['Được tin nhất', 'lượt đặt niềm tin'], tao: ['Táo tâu trúng', 'con sói đoán đúng'], banh: ['Thợ gói bánh', 'cái bánh gói trên trời'], dien: ['Sói diễn sâu', 'lần bị chỉ tay'] };

    // ---------- Tiếng ông từ: chỉ câu không có tên người, ai nghe cũng như ai ----------
    let tiengLoi = null, dangPhat = null, hangDoi = [];
    async function napLoi() {
        if (tiengLoi || typeof SoiGiong === 'undefined') return tiengLoi;
        try { Sound.init(); if (!Sound.ctx) return null; tiengLoi = await AmTep('art/giong/soi.mp3?v=1'); } catch { tiengLoi = null; }
        return tiengLoi;
    }
    async function doc(loai, k) {
        if (!Sound.on || typeof SoiGiong === 'undefined') return;
        const ds = SoiGiong.moc[loai]; if (!ds) return;
        const buf = await napLoi(); if (!buf || !Sound.ctx) return;
        hangDoi.push(ds[k % ds.length]); phatTiep(buf);
    }
    function phatTiep(buf) {
        if (dangPhat || !hangDoi.length) return;
        const [tu, dai] = hangDoi.shift(), n = Sound.ctx.createBufferSource();
        n.buffer = buf; n.connect(Sound.out); n.onended = () => { if (dangPhat === n) { dangPhat = null; phatTiep(buf); } };
        dangPhat = n; n.start(0, tu, dai);
    }
    const imLoi = () => { hangDoi = []; try { dangPhat?.stop(); } catch { /* đã xong */ } dangPhat = null; };
    const cauLoi = (loai, k) => { const ds = typeof SoiGiong !== 'undefined' ? SoiGiong.loi[loai] : null; return ds ? ds[k % ds.length] : ''; };
    // Tiếng đêm: dế kêu và mõ canh, tự tổng hợp nên không phải tải.
    let de = null;
    function dem(on) {
        if (!on) { if (de) { clearInterval(de.hen); de = null; } return; }
        if (de || !Sound.on) return;
        de = { hen: setInterval(() => {
            const c = Sound.ctx; if (!c || c.state !== 'running' || document.hidden) return;
            const t = c.currentTime;
            for (let i = 0; i < 5; i++) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 4300 + Math.random() * 60; g.gain.setValueAtTime(0, t + i * .055); g.gain.linearRampToValueAtTime(.025, t + i * .055 + .01); g.gain.linearRampToValueAtTime(0, t + i * .055 + .035); o.connect(g).connect(Sound.out); o.start(t + i * .055); o.stop(t + i * .055 + .04); }
        }, 1300) };
    }

    // ==================== SẢNH ====================
    let man = null; // màn chơi đang mở
    const chonMat = () => `<div class="soi-mat" role="group" aria-label="Chọn mặt">${MAT.map((_, i) => `<button type="button" data-mat="${i}" aria-pressed="${i === nho.mat % MAT.length}"><img src="${anhMat(i)}" alt="" loading="lazy"></button>`).join('')}</div>`;
    function sanh(stage, maSan = '') {
        const ten = nho.ten || (() => { try { return localStorage.getItem('lixi-last-name') || ''; } catch { return ''; } })();
        stage.innerHTML = `<div class="soi-sanh">
            <header class="soi-bia"><img src="art/3d/soi-bia.webp?v=1" width="960" height="720" alt="Sói đội nón lá lấp ló sau bà con trong sân đình đêm ba mươi"><p>Ma Sói ngày Tết · 5 đến 16 người · mỗi người một điện thoại</p></header>
            <div class="khung soi-vao">
                <label class="hoi-field">Tên bạn<input class="input-field" data-s="ten" maxlength="20" autocomplete="nickname" value="${esc(ten)}" placeholder="Ví dụ: Tí nhà bà Tư"></label>
                <button type="button" class="btn btn-gold btn-lg btn-block" data-s="mo">Mở làng mới</button>
                <form class="gop-vao" data-s="vao"><input class="input-field" data-s="ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã làng 6 chữ" aria-label="Mã làng" value="${esc(maSan)}"><button class="btn">Vào làng</button></form>
                <button type="button" class="btn btn-block" data-s="tap">Chơi tập với bà con máy</button>
                <p class="soi-mat-nhan">Mặt của bạn trong làng</p>
                ${chonMat()}
            </div>
            <section class="soi-cac" aria-labelledby="soi-cac-ten"><h2 id="soi-cac-ten">Ai trong làng</h2><ul>${Object.keys(C.VAI).map(v => `<li><button type="button" data-vai="${v}"><img src="${anhVai(v)}" alt="" loading="lazy" width="480" height="480"><b>${C.VAI[v].ten}</b></button></li>`).join('')}</ul><p data-s="giai" aria-live="polite">Bấm vào một nhân vật để biết vai đó làm gì.</p></section>
        </div>`;
        const $ = s => stage.querySelector(`[data-s=${s}]`);
        stage.querySelector('.soi-mat').onclick = e => { const b = e.target.closest('[data-mat]'); if (!b) return; nho.mat = Number(b.dataset.mat); luu(); stage.querySelectorAll('[data-mat]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
        stage.querySelector('.soi-cac ul').onclick = e => { const b = e.target.closest('[data-vai]'); if (!b) return; const v = b.dataset.vai, [thang, dem_, meo] = THE[v]; $('giai').innerHTML = `<b>${C.VAI[v].ten}</b> · ${PHE[C.VAI[v].phe]}. ${esc(dem_)} ${esc(meo)} <i>Thắng khi: ${esc(thang.toLowerCase())}</i>`; };
        const layTen = () => { const t = ChoiBan.tenSach($('ten').value); if (!t) { App.showToast('Cho xin cái tên để cả làng còn gọi.', 'error'); $('ten').focus(); return ''; } nho.ten = t; luu(); return t; };
        const vaoLang = async (nut, lam) => {
            const t = layTen(); if (!t) return;
            const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang mở cổng làng…';
            try { Sound.init(); const ban = await lam(t); if (!stage.isConnected) { ban.dong(); return; } choi(ban); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : B.LOI.mang, 'error'); }
            finally { nut.disabled = false; nut.textContent = cu; }
        };
        $('mo').onclick = e => vaoLang(e.currentTarget, t => B.taoLang(t, nho.mat));
        $('vao').onsubmit = e => { e.preventDefault(); const ma = ChoiBan.sach($('ma').value); if (!ChoiBan.dung(ma)) return App.showToast('Mã làng gồm 6 chữ cái.', 'error'); vaoLang(e.target.querySelector('button'), t => B.vaoLang(ma, t, nho.mat)); };
        $('tap').onclick = () => { Sound.init(); choi(B.tap(ChoiBan.tenSach($('ten').value) || 'Bạn', nho.mat)); };
    }

    // ==================== MÀN CHƠI ====================
    function choi(ban) {
        man?.dong(false);
        const nen = document.createElement('div'); nen.className = 'soi-man'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-label', 'Sói Về Ăn Tết');
        nen.innerHTML = `<header class="soi-dau">
                <button type="button" class="soi-nut-tron" data-a="roi" aria-label="Rời làng"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
                <div class="soi-ten"><b data-m="tieude">Làng</b><span data-m="phu"></span></div>
                <button type="button" class="soi-nut-tron" data-a="loa" aria-pressed="false" aria-label="Loa quản trò"><svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path class="song" d="M16 9a4 4 0 010 6M18.5 6.5a8 8 0 010 11"/></svg></button>
                <button type="button" class="soi-nut-tron soi-mic" data-b="thoai" aria-label="Gọi thoại" aria-expanded="false"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>
                <button type="button" class="soi-nut-tron" data-a="huong" aria-label="Cách chơi"><b>?</b></button>
            </header>
            <div class="soi-gio" aria-hidden="true"><i data-m="vach"></i></div>
            <div class="soi-than">
                <main class="soi-lang">
                    <div class="soi-quan" aria-live="polite"><p data-m="loi"></p><time data-m="con"></time></div>
                    <div data-m="san"></div>
                </main>
                <aside class="soi-chat" data-m="chat" hidden aria-label="Chuyện trong làng"><header><b data-m="kenh">Chuyện làng</b><button type="button" class="soi-nut-tron" data-a="chat" aria-label="Đóng">×</button></header><ol data-m="tin"></ol><form data-m="go"><input class="input-field" maxlength="140" autocomplete="off" enterkeyhint="send" aria-label="Nhắn cả làng"><button class="btn btn-gold">Gửi</button></form></aside>
            </div>
            <footer class="soi-chan">
                <div class="soi-hanh" data-m="hanh"></div>
                <div class="soi-duoi"><button type="button" class="soi-xem" data-a="xem" aria-describedby="soi-xem-giai"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><span>Giữ xem thẻ</span><i data-m="thu" hidden></i></button><button type="button" class="soi-xem soi-mo-chat" data-a="chat"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg><span data-m="nhay">Chuyện làng</span><i data-m="moi" hidden></i></button></div>
                <p class="soi-an" id="soi-xem-giai">Giữ nút để xem thẻ, thả tay là giấu. Đừng để người bên cạnh liếc thấy.</p>
            </footer>
            <div class="soi-the-kin" data-m="the" hidden></div>
            <div class="bai-thoai soi-thoai" data-m="bthoai" hidden></div>`;
        document.body.append(nen); document.body.classList.add('gop-dang-choi');
        const $ = m => nen.querySelector(`[data-m=${m}]`);
        const cu = new Map(); // vùng -> HTML đã vẽ, không đổi thì không vẽ lại
        const ve = (m, html) => { if (cu.get(m) !== html) { cu.set(m, html); $(m).innerHTML = html; } };
        let v = null, tinCu = null, chonTam = null, chonDem = '', chatDoc = 0, chatMo = false, dong = false, vongGio = 0, loiHien = '';
        const desktop = matchMedia('(min-width:900px)');
        const loaBat = () => nho.loa ?? (v ? v.toi === v.chu || ban.local : false);

        const ten = i => v.ghe[i]?.n || 'ai đó';
        const toi = () => v.me, ghe = i => v.ghe[i];
        const anhGhe = i => anhMat(ghe(i)?.mat || 0);
        const songDs = () => v.ghe.map((g, i) => g?.song ? i : -1).filter(i => i >= 0);
        // Máy có thể biết nhiều hơn (vai mình, bầy mình) nhưng sân đình chỉ vẽ thẻ đã lật cho cả làng: liếc qua vai không đoán được gì.
        const lo = i => { const g = ghe(i); return !!g?.vai && (g.lat || v.pha === 'het' || !!v.me?.thien); };
        const haiNguoi = () => v.pha === 'dem' && v.d === 1 && v.bai.includes('mai'); // có Bà Mối thì đêm đầu ai cũng chạm hai người
        const dangChon = () => { const me = v.me; if (chonTam) return chonTam; if (me.viec === 'thuoc') return me.cuu ? [me.can] : me.chon >= 0 ? [me.chon] : []; return [me.chon, me.viec === 'doi' ? me.chon2 : -1].filter(x => x >= 0); };
        const thu = g => {
            switch (g.k) {
                case 'boi': return `Quẻ đêm ${g.d}: <b>${esc(ten(g.x))}</b> ${g.soi ? '<em class="do">là SÓI</em>' : 'không phải sói'}.`;
                case 'soi': return g.x >= 0 ? `Đêm ${g.d}: bầy sói nhắm <b>${esc(ten(g.x))}</b>.` : `Đêm ${g.d}: bầy sói chỉ nhận mặt nhau.`;
                case 'neu': return `Đêm ${g.d}: bạn dựng nêu trước nhà <b>${esc(ten(g.x))}</b>.`;
                case 'cu': return 'Đêm qua sói mò tới, Cụ gậy cho một phát. Lần sau thì không đỡ được nữa.';
                case 'thuoc': return g.cuu >= 0 ? `Đêm ${g.d}: bạn đã cứu <b>${esc(ten(g.cuu))}</b>.` : g.doc >= 0 ? `Đêm ${g.d}: bạn cho <b>${esc(ten(g.doc))}</b> uống thuốc ngủ.` : `Đêm ${g.d}: bạn giữ thuốc.`;
                case 'can': return `Sói đang nhắm <b>${esc(ten(g.x))}</b>.`;
                case 'doi': return `Tơ hồng: bạn với <b>${esc(ten(g.x))}</b> thương nhau. Một người rời làng thì người kia đi theo.`;
                default: return MO[g.c % MO.length];
            }
        };

        // ---------- Quản trò: lời dẫn theo từng chuyện ----------
        function loiTin(t) {
            const ai = t.ai !== undefined ? esc(ten(t.ai)) : '';
            const ra = (t.ra || []).map(i => `<b>${esc(ten(i))}</b>`).join(' và ');
            const cau = cauLoi(t.k === 'mo' ? 'mo' : t.k === 'het' ? 'het_' + t.phe : t.bom ? 'bom' : t.k, t.loi);
            const them = { sang: ra ? ` Vắng ${ra}.` : '', duoi: ra ? ` (${ra})` : '', bien: ` <b>${ai}</b>, nói đi.`, phan: ` <b>${ai}</b>.`, go: ` <b>${ai}</b>.`, phao: ` (<b>${ai}</b>)`, no: ra ? ` ${ra} đi theo.` : '' }[t.k] || '';
            if (t.k === 'so') return `${cau} <b>${ai}</b> để lại: “Coi chừng <b>${esc(ten(t.x))}</b>”.`;
            if (t.k === 'mo') return `${cau} Làng có ${t.n} người, trong đó ${t.soi} sói.`;
            return cau + them;
        }
        function keChuyen(t) {
            const loai = t.k === 'mo' ? 'mo' : t.k === 'het' ? 'het_' + t.phe : t.bom ? 'bom' : t.k;
            loiHien = loiTin(t); $('loi').innerHTML = loiHien;
            $('loi').classList.remove('hien'); void $('loi').offsetWidth; $('loi').classList.add('hien');
            if (loaBat()) { if (t.k === 'dem' || t.k === 'ban' || t.k === 'het') imLoi(); doc(loai, t.loi); if (t.k === 'mo') doc('chia', 0); }
            if (['dem', 'sang', 'yen', 'bo', 'het'].includes(t.k)) rung(t.k === 'dem' ? [60, 80, 60] : [120]); // ai cũng rung như nhau
            if (t.k === 'dem') keu('trong', { vol: .8 }); else if (t.k === 'sang' || t.k === 'yen') keu('chuong', { note: 12 });
            else if (t.k === 'bo') keu('dem'); else if (t.k === 'no') keu('phao'); else if (t.k === 'het') keu('bigwin'); else if (t.k === 'duoi') keu('chieng', { vol: .5 });
        }

        // ---------- Ghế trong sân đình ----------
        function oGhe(i, o = {}) {
            const g = ghe(i); if (!g) return '';
            const la = [`soi-ghe`, g.song === false ? 'ra' : '', g.off ? 'vang' : '', i === v.toi ? 'minh' : '', o.chon ? 'chon' : '', o.mo ? 'mo' : ''].filter(Boolean).join(' ');
            const the = lo(i) ? `<img class="vai" src="${anhVai(g.vai)}" alt="${C.VAI[g.vai].ten}">` : g.song === false ? `<img class="vai" src="${anhVai('tao')}" alt="Đã lên trời">` : '';
            const dau = (o.phieu?.length ? `<span class="phieu" aria-label="${o.phieu.length} phiếu">${o.phieu.map(k => `<i style="--m:${MAU[k]}"></i>`).join('')}</span>` : '') + (o.so ? `<span class="so">${o.so}</span>` : '');
            const nhan = o.nhan || (g.off ? 'rớt mạng' : lo(i) && (g.song === false || v.pha === 'het') ? C.VAI[g.vai].ten : g.truong ? 'Trưởng thôn' : '');
            const bam = o.bam ? `data-ghe="${i}"` : 'disabled';
            return `<li><button type="button" class="${la}" ${bam} style="--m:${MAU[i]}" data-g="${i}" aria-pressed="${!!o.chon}"><span class="mat"><img src="${anhGhe(i)}" alt="">${the}</span><b>${esc(g.n)}${i === v.toi && g.n !== 'Bạn' ? ' (bạn)' : ''}</b>${nhan ? `<small>${esc(nhan)}</small>` : ''}${dau}</button></li>`;
        }
        const luoi = (cach) => `<ul class="soi-luoi n${Math.min(16, v.ghe.filter(Boolean).length)}">${v.ghe.map((g, i) => g && (g.choi || v.pha === 'cho') ? cach(i, g) : '').join('')}</ul>`;

        // ---------- Phòng chờ ----------
        function veCho() {
            const n = v.ghe.filter(g => g && !g.off).length, chuLang = v.chu === v.toi, cfg = v.cfg;
            const url = ChoiBan.link({ hoi: 'soi', ban: ban.ma });
            const boi = C.boVai(Math.max(5, n), cfg.che, cfg.tuy), dem_ = {};
            boi.forEach(x => { dem_[x] = (dem_[x] || 0) + 1; });
            const boVaiHtml = `<ul class="soi-bo">${Object.entries(dem_).map(([x, k]) => `<li><img src="${anhVai(x)}" alt=""><span>${C.VAI[x].ten}${k > 1 ? ` ×${k}` : ''}</span></li>`).join('')}</ul>`;
            const tuy = cfg.che === 'tuy' ? `<div class="soi-tuy">${C.DAC_BIET.map(x => `<label><input type="checkbox" data-tuy="${x}" ${cfg.tuy?.[x] ? 'checked' : ''}><img src="${anhVai(x)}" alt=""><span>${C.VAI[x].ten}</span></label>`).join('')}<label class="so">Số sói <select data-tuy="soi">${[1, 2, 3, 4, 5].map(k => `<option ${k === (cfg.tuy?.soi || C.soSoi(n)) ? 'selected' : ''}>${k}</option>`).join('')}</select></label></div>` : '';
            const luat = `<div class="soi-luat">${[['latBai', 'Lật thẻ khi ai rời làng'], ['yen', 'Đêm đầu chưa ai bị tha'], ['xuNhanh', 'Xử nhanh, khỏi phân trần'], ['nhanh', 'Đồng hồ nhanh, ván ngắn']].map(([k, t]) => `<label><input type="checkbox" data-luat="${k}" ${cfg[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
            ve('san', `<div class="soi-cho">
                <div class="khung soi-ma"><p>Mã làng</p><b>${ban.ma}</b><button type="button" class="btn ${chuLang && n < 5 ? 'btn-gold' : ''}" data-a="moi">Gửi link vào nhóm nhà</button><button type="button" class="text-button" data-a="qr">Hiện mã QR</button><div data-m2="qr" class="gop-qr" hidden></div></div>
                <p class="soi-dem">${n} người trong sân${n < 5 ? `, cần thêm ${5 - n}` : ''}</p>
                ${luoi((i) => oGhe(i, { nhan: i === v.chu ? 'Chủ làng' : '' }))}
                <div class="khung soi-caidat">${chuLang ? `<div class="soi-che" role="group" aria-label="Bộ vai">${[['quen', 'Làng quen'], ['moi', 'Làng mới'], ['loan', 'Làng loạn'], ['tuy', 'Tự chọn']].map(([k, t]) => `<button type="button" data-che="${k}" aria-pressed="${cfg.che === k}">${t}</button>`).join('')}</div>` : `<p><b>Bộ vai</b> do chủ làng chọn</p>`}${boVaiHtml}${chuLang ? tuy + luat : ''}</div>
            </div>`);
            ve('hanh', chuLang ? `<button type="button" class="btn btn-gold btn-lg btn-block" data-a="bat" ${n < 5 ? 'disabled' : ''}>${n < 5 ? `Đợi đủ 5 người (${n}/5)` : 'Đêm xuống, chia thẻ'}</button>` : `<p class="soi-cho-chu">Chờ ${esc(ten(v.chu))} bắt đầu nha.</p>`);
            if (cu.get('qrHien')) veQr();
        }
        function veQr() { const hop = $('san').querySelector('[data-m2=qr]'); if (hop && !hop.childElementCount) { hop.hidden = false; ChoiBan.qr(hop, ChoiBan.link({ hoi: 'soi', ban: ban.ma })); } else if (hop) hop.hidden = false; }

        // ---------- Các chặng ----------
        function veChia() {
            const me = toi();
            ve('san', me ? `<div class="soi-chia"><button type="button" class="soi-the-to" data-a="xem" aria-label="Giữ để lật thẻ"><span class="lung"><img src="art/3d/soi-tao.webp?v=1" alt=""><b>Giữ tay để lật thẻ</b><small>Che cho kỹ nha</small></span></button><p>Cả làng đang xem thẻ (${v.san.length}/${songDs().length} đã nhớ)</p></div>` : khach());
            ve('hanh', me ? `<button type="button" class="btn btn-gold btn-lg btn-block" data-a="san" ${v.san.includes(v.toi) ? 'disabled' : ''}>${v.san.includes(v.toi) ? 'Chờ cả làng nhớ thẻ' : 'Mình nhớ rồi'}</button>` : '');
        }
        const khach = () => `<div class="soi-khach">${luoi(i => oGhe(i))}<p>Làng đang dở ván. Ván sau bạn vào chơi chung.</p></div>`;
        function veDem() {
            const me = toi();
            if (!me) return ve('san', khach()), ve('hanh', '');
            if (!me.song) return veTao();
            const chon = dangChon(), hai = haiNguoi();
            ve('san', `<div class="soi-dem-man"><h2>${hai ? 'Chạm hai người' : 'Chạm một người'}</h2><p>Giữ nút xem thẻ để biết đêm nay chạm để làm gì.</p>${luoi(i => oGhe(i, { bam: ghe(i).song, chon: chon.includes(i), mo: !ghe(i).song }))}</div>`);
            ve('hanh', `<div class="soi-cau">${C.CAU_DEM.map((c, k) => `<button type="button" data-cau="${k}">${c}</button>`).join('')}</div>`);
        }
        function veSang() {
            const tinDem = [...v.tin].reverse().find(t => t.k === 'sang' || t.k === 'yen'), ra = tinDem?.ra || [];
            const vietSo = toi()?.vietSo;
            ve('san', `<div class="soi-sang">${ra.length ? `<ul class="soi-ra">${ra.map(i => `<li><img src="${anhVai(lo(i) ? ghe(i).vai : 'tao')}" alt=""><b>${esc(ten(i))}</b><span>${lo(i) ? C.VAI[ghe(i).vai].ten : 'lên trời làm Táo'}</span></li>`).join('')}</ul>` : `<div class="soi-yen"><img src="${anhVai('neu')}" alt=""><b>Cả làng bình yên</b></div>`}
                ${vietSo ? `<h3>Viết lá sớ để lại: bạn nghi ai?</h3>${luoi(i => oGhe(i, { bam: ghe(i).song, mo: !ghe(i).song }))}` : luoi(i => oGhe(i))}</div>`);
            ve('hanh', vietSo ? '<p class="soi-cho-chu">Chạm một người để tâu lên trời. Chỉ một lần.</p>' : '<p class="soi-cho-chu">Ai cũng có thư đêm. Giữ nút xem thẻ để đọc.</p>');
        }
        const demPhieu = () => { const d = {}; for (const [g, x] of Object.entries(v.bo || {})) (d[x] ||= []).push(Number(g)); return d; };
        function veBan() {
            const me = toi(), song = me?.song, chiDem = {};
            for (const [g, x] of Object.entries(v.nghi || {})) (chiDem[x] ||= []).push(Number(g));
            const minh = v.nghi?.[v.toi] ?? -1;
            ve('san', `<div>${me && !me.song ? taoThe() : `<p class="soi-nhac">${song ? 'Chạm vào ai đó để chỉ tay. Cả làng đều thấy.' : ''}</p>`}${luoi(i => oGhe(i, me && !song ? { bam: !me.thien && i !== v.toi, chon: me.doan.includes(i), phieu: chiDem[i], mo: ghe(i).song === false } : { bam: song && ghe(i).song && i !== v.toi, chon: i === minh, phieu: chiDem[i], mo: ghe(i).song === false }))}</div>`);
            if (!me) return ve('hanh', '');
            const sanSang = v.san.includes(v.toi), can = Math.ceil(songDs().filter(i => !ghe(i).off).length * .66);
            ve('hanh', song ? `<div class="soi-hang"><button type="button" class="btn btn-gold" data-a="san" ${sanSang ? 'disabled' : ''}>${sanSang ? 'Đã sẵn sàng' : 'Bỏ phiếu thôi'} (${v.san.length}/${can})</button></div>` : hanhTao());
        }
        function veBo() {
            const me = toi(), dem_ = demPhieu(), minh = v.bo?.[v.toi], duocBo = me && (me.song || (me.so && !me.thien));
            ve('san', `<div>${me && !me.song ? `<p class="soi-nhac">${me.so && !me.thien ? 'Bạn còn đúng một lá phiếu sớ. Dùng lúc nào tuỳ bạn.' : ''}</p>` : '<p class="soi-nhac">Chạm vào người bạn muốn đuổi. Đổi ý được tới khi hết giờ.</p>'}${luoi(i => oGhe(i, { bam: duocBo && ghe(i).song && i !== v.toi, chon: minh === i, phieu: dem_[i], mo: ghe(i).song === false }))}</div>`);
            ve('hanh', !me ? '' : duocBo ? `<button type="button" class="btn ${minh === -1 ? 'btn-gold' : ''} btn-block" data-a="hoa" aria-pressed="${minh === -1}">Không đuổi ai${dem_[-1] ? ` (${dem_[-1].length})` : ''}</button>` : hanhTao());
        }
        function veBien(phan) {
            const i = v.bi, me = toi(), toiBi = i === v.toi;
            const dem_ = demPhieu();
            const phanRoi = v.daPhan?.includes(v.toi);
            ve('san', `<div class="soi-bien"><ul class="soi-luoi n1">${oGhe(i, { phieu: dem_[i] })}</ul><p>${toiBi ? 'Tới lượt bạn phân trần. Nói bằng mic hoặc nhắn vào chuyện làng.' : phan ? 'Tha hay đuổi?' : `Nghe ${esc(ten(i))} phân trần.`}</p>${phan ? `<p class="soi-nhac">${v.daPhan?.length || 0} người đã bỏ</p>` : ''}</div>`);
            if (!me || !me.song) return ve('hanh', me ? hanhTao() : '');
            if (!phan) return ve('hanh', toiBi ? '<button type="button" class="btn btn-gold btn-block" data-a="san">Mình nói xong rồi</button>' : '<button type="button" class="btn btn-block" data-a="chat">Hỏi một câu</button>');
            ve('hanh', toiBi ? '<p class="soi-cho-chu">Làng đang quyết số phận bạn.</p>' : `<div class="cap-nut soi-phan"><button type="button" class="btn" data-phan="0" aria-pressed="${phanRoi && !v.phan}">Tha</button><button type="button" class="btn btn-gold" data-phan="1">Đuổi</button></div>`);
        }
        function veXu() {
            const t = [...v.tin].reverse().find(x => ['duoi', 'tha', 'hoa', 'no', 'xit'].includes(x.k)), ra = t?.ra || [];
            const phieu = Object.values(v.phan || {}), duoiN = phieu.filter(Boolean).length;
            ve('san', `<div class="soi-sang">${ra.length ? `<ul class="soi-ra">${ra.map(i => `<li><img src="${anhVai(lo(i) ? ghe(i).vai : 'tao')}" alt=""><b>${esc(ten(i))}</b><span>${lo(i) ? C.VAI[ghe(i).vai].ten : 'lên trời làm Táo'}</span></li>`).join('')}</ul>` : `<div class="soi-yen"><img src="${anhVai('dan')}" alt=""><b>${t?.k === 'xit' ? 'Pháo xịt' : 'Không ai phải đi'}</b></div>`}${phieu.length ? `<p class="soi-nhac">Đuổi ${duoiN} · Tha ${phieu.length - duoiN}</p>` : ''}${luoi(i => oGhe(i))}</div>`);
            ve('hanh', toi() && !toi().song ? hanhTao() : '');
        }
        function vePhao() {
            const minh = v.phaoAi === v.toi, me = toi();
            ve('san', `<div><p class="soi-nhac">${minh ? 'Bạn còn một tràng pháo. Chạm vào người bạn muốn kéo theo.' : `${esc(ten(v.phaoAi))} đang châm pháo…`}</p>${luoi(i => oGhe(i, { bam: minh && ghe(i).song, chon: minh && me.chon === i, mo: ghe(i).song === false }))}</div>`);
            ve('hanh', minh ? '<button type="button" class="btn btn-block" data-a="thoi">Thôi, không đốt</button>' : me && !me.song ? hanhTao() : '');
        }

        // ---------- Táo: người đã rời làng vẫn có việc vui ----------
        const taoThe = () => {
            const me = toi();
            return `<div class="soi-tao"><img src="${anhVai('tao')}" alt=""><div><b>Bạn đã lên trời làm Táo</b><span>${me.thien ? 'Thiên nhãn đang mở: bạn thấy hết. Đừng mách người dưới trần nha.' : me.so ? 'Còn một lá phiếu sớ. Đoán sói ở dưới để cuối ván lãnh giải.' : 'Đoán sói ở dưới để cuối ván lãnh giải.'}</span></div></div>`;
        };
        const hanhTao = () => {
            const me = toi();
            return `<div class="soi-hang"><button type="button" class="btn soi-banh" data-a="banh">Gói bánh · ${me.banhChung || 0}</button>${me.thien ? '' : `<button type="button" class="btn" data-a="thien">Mở thiên nhãn</button>`}</div>`;
        };
        function veTao() {
            const me = toi(), dem_ = me.dem, phieu = {};
            if (dem_) for (const [k, x] of Object.entries(dem_.chon || {})) (phieu[x] ||= []).push(Number(k));
            ve('san', `<div>${taoThe()}${dem_ ? `<p class="soi-nhac">${dem_.soiChon >= 0 ? `Sói đã nhắm ${esc(ten(dem_.soiChon))}.` : 'Chấm màu là người này đang được ai chọn.'}</p>` : '<p class="soi-nhac">Chạm để đánh dấu người bạn đoán là sói.</p>'}${luoi(i => oGhe(i, { bam: !me.thien && i !== v.toi, chon: me.doan.includes(i), phieu: phieu[i], mo: ghe(i).song === false }))}</div>`);
            ve('hanh', hanhTao());
        }

        // ---------- Cuối ván ----------
        function veHet() {
            const t = v.thang, toiThang = t.ai.includes(v.toi) || ghe(v.toi)?.thangRieng;
            const bom = v.ghe.map((g, i) => g?.thangRieng ? i : -1).filter(i => i >= 0);
            const tieu = t.phe === 'lang' ? 'Làng thắng, sạch bóng sói!' : t.phe === 'soi' ? 'Bầy sói thắng!' : 'Đôi uyên ương thắng!';
            const nk = v.nhatKy.map(l => l.k === 'dem' ? `<li><b>Đêm ${l.d}</b> ${l.can >= 0 ? `Sói nhắm ${esc(ten(l.can))}.` : 'Sói chưa ra tay.'} ${l.dung >= 0 ? `Nêu dựng trước nhà ${esc(ten(l.dung))}.` : ''} ${l.cuu ? 'Bà Lang cứu.' : ''} ${l.doc >= 0 ? `Thuốc ngủ cho ${esc(ten(l.doc))}.` : ''} ${l.ra.length ? `Rời làng: ${l.ra.map(i => esc(ten(i))).join(', ')}.` : 'Không ai rời làng.'}</li>` : `<li><b>Ngày ${l.d}</b> ${l.bi >= 0 ? `${esc(ten(l.bi))} bị đưa ra phân xử.` : 'Phiếu không ngã ngũ.'}</li>`).join('');
            ve('san', `<div class="soi-het"><div class="soi-thang ${t.phe}"><img src="${anhVai(t.phe === 'soi' ? 'soi' : t.phe === 'doi' ? 'mai' : 'dan')}" alt=""><h2>${tieu}</h2><p>${toiThang ? 'Bạn thắng ván này. Nhận bao lì xì tinh thần!' : toi() ? 'Ván sau phục thù nha.' : ''}${bom.length ? ` Thằng Bờm ${esc(ten(bom[0]))} cũng thắng riêng.` : ''}</p></div>
                ${luoi(i => oGhe(i, { nhan: ghe(i).vai ? C.VAI[ghe(i).vai].ten : '' }))}
                <ul class="soi-giai">${t.giai.map(g => `<li><b>${GIAI[g.ten][0]}</b><span>${g.ai.map(i => esc(ten(i))).join(', ')} · ${g.diem} ${GIAI[g.ten][1]}</span></li>`).join('')}${v.banh ? `<li><b>Nồi bánh trên trời</b><span>Các Táo gói được ${v.banh} cái</span></li>` : ''}</ul>
                <details class="soi-nhatky"><summary>Nhật ký làng: chuyện gì đã xảy ra</summary><ol>${nk}</ol></details></div>`);
            ve('hanh', v.chu === v.toi ? `<div class="cap-nut"><button type="button" class="btn" data-a="dung">Đổi bộ vai</button><button type="button" class="btn btn-gold" data-a="bat">Chơi ván nữa</button></div>` : `<p class="soi-cho-chu">Chờ ${esc(ten(v.chu))} mở ván mới.</p>`);
        }

        // ---------- Chuyện làng ----------
        function veChat() {
            const me = toi(), dem_ = v.pha === 'dem' || v.pha === 'dem2', ngu = dem_ && !!me?.song;
            const ds = ngu ? [] : v.chat.filter(t => t.k !== 'soi');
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

        // ---------- Vẽ lại theo chặng ----------
        function veTat() {
            if (!v) return;
            const pha = v.pha, song = v.me ? v.me.song : true;
            nen.dataset.pha = pha; nen.dataset.toi = pha === 'dem' || pha === 'dem2' ? 'dem' : pha === 'ban' || pha === 'sang' ? 'ngay' : pha === 'bo' || pha === 'bien' || pha === 'phan' ? 'toi' : 'thuong';
            $('tieude').textContent = pha === 'cho' ? (ban.local ? 'Làng tập chơi' : `Làng ${ban.ma}`) : pha === 'chia' ? 'Chia thẻ' : pha === 'het' ? 'Tàn cuộc' : pha === 'dem' || pha === 'dem2' ? `Đêm ${v.d}` : `Ngày ${v.d}`;
            $('phu').textContent = v.bai && pha !== 'cho' ? `${ban.local ? 'Làng tập · ' : ''}Còn ${songDs().length} người · ${v.bai.filter(C.laSoi).length} sói lúc đầu` : ban.local ? 'Bà con máy chơi cùng' : 'Sói Về Ăn Tết';
            const conToi = v.me && !ban.local;
            $('thu').hidden = !(v.me?.ghi?.length && (pha === 'sang' || pha === 'ban'));
            nen.querySelector('.soi-xem').hidden = !v.me || pha === 'cho' || pha === 'het';
            nen.querySelector('.soi-an').hidden = !v.me || pha === 'cho' || pha === 'het';
            nen.querySelector('[data-a=loa]').setAttribute('aria-pressed', String(loaBat()));
            nen.querySelector('[data-b=thoai]').hidden = !!ban.local;
            if (!ban.local && typeof BaiThoai !== 'undefined') BaiThoai.khoa(!conToi || pha === 'het' ? '' : !song ? 'Bạn đã lên trời làm Táo nên làng không còn nghe tiếng bạn.' : pha === 'dem' || pha === 'dem2' ? 'Làng đang ngủ nên micro tạm khóa tới sáng.' : '');
            dem(Sound.on && (pha === 'dem' || pha === 'dem2') && !kit.calm());
            if (pha === 'cho') veCho();
            else if (pha === 'chia') veChia();
            else if (pha === 'dem' || pha === 'dem2') veDem();
            else if (pha === 'sang') veSang();
            else if (pha === 'ban') veBan();
            else if (pha === 'bo') veBo();
            else if (pha === 'bien') veBien(false);
            else if (pha === 'phan') veBien(true);
            else if (pha === 'xu') veXu();
            else if (pha === 'phao') vePhao();
            else if (pha === 'het') veHet();
            veChat();
            if (!$('the').hidden) veThe();
        }

        // ---------- Thẻ kín: chỉ hiện khi đang giữ nút ----------
        function veThe() {
            const me = toi(); if (!me) return;
            const [thang, demViec, meo] = THE[me.vai], vai = C.VAI[me.vai];
            const bay = me.bay ? `<p class="bay">Bầy sói: ${me.bay.map(i => `<b>${esc(ten(i))}</b>`).join(', ')}</p>` : '';
            const thuong = me.thuong !== undefined ? `<p class="thuong">Người thương: <b>${esc(ten(me.thuong))}</b></p>` : '';
            const thuoc = me.thuoc ? `<p>Thuốc cứu: ${me.thuoc.cuu ? 'còn' : 'đã dùng'} · Thuốc ngủ: ${me.thuoc.doc ? 'còn' : 'đã dùng'}</p>` : '';
            const dem_ = v.pha === 'dem' || v.pha === 'dem2';
            let dem = '';
            if (dem_ && me.song) {
                const chon = dangChon().map(i => `<b>${esc(ten(i))}</b>`).join(' và ');
                if (me.viec === 'thuoc') dem = `${me.can >= 0 ? `Sói đang nhắm <b>${esc(ten(me.can))}</b>. ${me.thuoc.cuu ? 'Chạm người đó để cứu. ' : ''}` : ''}${me.thuoc.doc ? 'Chạm người khác để cho thuốc ngủ. ' : ''}Chạm chính bạn để giữ thuốc.<br>${me.cuu ? `Đang cứu <b>${esc(ten(me.can))}</b>.` : me.chon >= 0 && me.chon !== v.toi ? `Đang cho <b>${esc(ten(me.chon))}</b> uống thuốc ngủ.` : 'Đang giữ thuốc.'}`;
                else dem = `${DEM_VIEC[me.viec] || DEM_VIEC.nghi}${chon ? `<br>Bạn đang chọn ${chon}.` : ''}`;
                const bayChon = Object.entries(me.bayChon || {}).filter(([k]) => Number(k) !== v.toi);
                if (bayChon.length) dem += `<br>${bayChon.map(([k, x]) => `${esc(ten(Number(k)))} chọn <b>${esc(ten(x))}</b>`).join(', ')}.`;
                dem = `<p class="viec"><b>Đêm nay:</b> ${dem}</p>`;
            }
            const soiNoi = me.bay ? v.chat.filter(t => t.k === 'soi').slice(-2).map(t => `<li><b>${esc(t.n)}</b>: ${esc(t.s)}</li>`).join('') : '';
            const moNhac = me.vai === 'truong' && me.song && !ghe(v.toi).truong && (v.pha === 'ban' || v.pha === 'bo') ? '<p class="bay">Gõ mõ lộ thẻ: đóng thẻ rồi giữ lên mặt mình một giây.</p>' : '';
            const thuDs = me.ghi.slice(-3).reverse().map(g => `<li>${thu(g)}</li>`).join('');
            ve('the', `<div class="soi-the-mo phe-${vai.phe}"><img src="${anhVai(me.vai)}" alt=""><h3>${vai.ten}</h3><p class="phe">${PHE[vai.phe]}</p><p><b>Thắng khi</b> ${esc(thang.toLowerCase())}</p><p><b>Việc của bạn:</b> ${esc(demViec.toLowerCase())}</p>${dem}${dem ? '' : `<p class="meo">${esc(meo)}</p>`}${bay}${soiNoi ? `<ul>${soiNoi}</ul>` : ''}${thuong}${thuoc}${moNhac}${thuDs ? `<h4>Thư đêm</h4><ul>${thuDs}</ul>` : ''}</div>`);
        }
        let giuThe = false;
        const moThe = () => { if (!toi() || v.pha === 'cho') return; giuThe = true; veThe(); $('the').hidden = false; rung(20); };
        const dongThe = () => { if (!giuThe) return; giuThe = false; $('the').hidden = true; ve('the', ''); };
        // Giữ lên mặt mình: chỉ có tác dụng với Trưởng thôn, không để lộ nút nào trên màn.
        let henMo = 0;
        const thoiMo = () => clearTimeout(henMo);
        nen.addEventListener('pointerdown', e => {
            const me = toi(), o = e.target.closest('li')?.querySelector('.soi-ghe');
            if (!o || Number(o.dataset.g) !== v?.toi || me?.vai !== 'truong' || !me.song || ghe(v.toi).truong || (v.pha !== 'ban' && v.pha !== 'bo')) return;
            henMo = setTimeout(() => { keu('nac'); ban.gui({ t: 'go' }); }, 900);
        });
        for (const su of ['pointerup', 'pointercancel', 'pointerleave']) nen.addEventListener(su, thoiMo);
        nen.addEventListener('pointerdown', e => { if (e.target.closest('[data-a=xem]')) { e.preventDefault(); moThe(); } });
        for (const su of ['pointerup', 'pointercancel', 'blur']) addEventListener(su, dongThe);
        nen.addEventListener('contextmenu', e => { if (e.target.closest('[data-a=xem]')) e.preventDefault(); });
        const phim = e => {
            if (e.target.closest?.('[data-a=xem]') && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (e.type === 'keydown') { if (!giuThe) moThe(); } else dongThe(); }
        };
        nen.addEventListener('keydown', phim); nen.addEventListener('keyup', phim);

        // ---------- Bấm ----------
        // Ban đêm ai chạm cũng thấy y như nhau: một dấu ✓. Chạm để làm gì thì chỉ thẻ kín nói.
        function chamDem(g) {
            const me = toi(), viec = me.viec, duoc = me.duoc || [], cu = dangChon();
            const khong = () => App.showToast('Đêm nay không chạm được nhà này. Chọn nhà khác nha.');
            const doi2 = () => (cu.includes(g) ? cu.filter(x => x !== g) : [...cu, g].slice(-2));
            if (viec === 'thuoc') {
                const lenh = g === me.can && me.thuoc.cuu ? { t: 'chon', cuu: true } : g === v.toi ? { t: 'chon', x: -1 } : me.thuoc.doc ? { t: 'chon', x: g } : null;
                if (!lenh) return khong();
                chonTam = haiNguoi() ? doi2() : [g]; return void ban.gui(lenh);
            }
            if (!duoc.includes(g)) return khong();
            if (viec === 'doi') { chonTam = doi2(); return void ban.gui({ t: 'chon', x: chonTam[0] ?? -1, y: chonTam[1] ?? -1 }); }
            chonTam = haiNguoi() ? doi2() : cu[0] === g ? [] : [g];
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
            if (bam.dataset.cau !== undefined) { keu('tick', { vol: .4 }); ban.gui({ t: 'chat', cau: Number(bam.dataset.cau) }); App.showToast('Đã thì thầm.'); return; }
            if (bam.dataset.phan !== undefined) { keu('click'); ban.gui({ t: 'phan', duoi: bam.dataset.phan === '1' }); return; }
            if (bam.dataset.che) return void ban.gui({ t: 'cfg', che: bam.dataset.che });
            if (g !== null) {
                keu('tick', { vol: .5 }); rung(15);
                if (pha === 'dem' || pha === 'dem2') {
                    if (!me.song) return void ban.gui({ t: 'doan', x: g });
                    chamDem(g); return veTat();
                }
                if (pha === 'phao') return void ban.gui({ t: 'chon', x: g });
                if (me && !me.song && pha !== 'bo' && pha !== 'sang') return void ban.gui({ t: 'doan', x: g });
                if (pha === 'sang') return void ban.gui({ t: 'so', x: g });
                if (pha === 'ban') return void ban.gui({ t: 'nghi', x: v.nghi?.[v.toi] === g ? -1 : g });
                if (pha === 'bo') return void ban.gui({ t: 'bo', x: g });
                return;
            }
            if (a === 'roi') return roi();
            if (a === 'huong') return void HuongDan?.mo('soi', { tu: 'choi' });
            if (a === 'loa') { nho.loa = !loaBat(); luu(); bam.setAttribute('aria-pressed', String(nho.loa)); if (!nho.loa) imLoi(); else { Sound.init(); napLoi(); } App.showToast(nho.loa ? 'Máy này đọc lời quản trò. Cả phòng chung một loa là hay nhất.' : 'Đã tắt giọng quản trò trên máy này.'); return; }
            if (a === 'chat') return moChat(!chatMo || desktop.matches);
            if (a === 'moi') return void ChoiBan.gui('Sói Về Ăn Tết', `Vào làng ${ban.ma} chơi Ma Sói ngày Tết với mình nè!`, ChoiBan.link({ hoi: 'soi', ban: ban.ma }), bam);
            if (a === 'qr') { cu.set('qrHien', true); bam.hidden = true; return veQr(); }
            if (a === 'bat') { Sound.init(); napLoi(); bam.disabled = true; setTimeout(() => { bam.disabled = false; }, 1500); return void ban.gui({ t: 'bat' }); }
            if (a === 'dung') return void ban.gui({ t: 'dung' });
            if (a === 'san') return void ban.gui({ t: 'san' });
            if (a === 'hoa') return void ban.gui({ t: 'bo', x: -1 });
            if (a === 'thoi') return void ban.gui({ t: 'chon', x: -1 });
            if (a === 'thien') { if (await App.ask('Mở thiên nhãn là thấy hết vai và chuyện ban đêm, đổi lại mất lá phiếu sớ. Mở hả?', 'Mở')) ban.gui({ t: 'thien' }); return; }
            if (a === 'banh') { keu('hat', { vol: .5 }); bam.classList.remove('nay'); void bam.offsetWidth; bam.classList.add('nay'); banhCho++; return; }
        });
        nen.addEventListener('change', e => {
            const x = e.target.dataset;
            if (x.luat) ban.gui({ t: 'cfg', [x.luat]: e.target.checked });
            if (x.tuy) { const tuy = { ...v.cfg.tuy }; if (x.tuy === 'soi') tuy.soi = Number(e.target.value); else tuy[x.tuy] = e.target.checked; ban.gui({ t: 'cfg', tuy }); }
        });
        $('go').onsubmit = e => { e.preventDefault(); const o = e.target.querySelector('input'), s = o.value.trim(); if (!s) return; if (ban.gui({ t: 'chat', s })) o.value = ''; };
        // Táo bấm gói bánh liên tục thì gom lại gửi một lần cho đỡ tốn lượt.
        let banhCho = 0; const goiBanh = setInterval(() => { if (banhCho) { ban.gui({ t: 'banh', n: banhCho }); banhCho = 0; } }, 1500);

        // ---------- Đồng hồ ----------
        let daNhac = '';
        function gio() {
            if (!v?.het || v.pha === 'het') { $('con').textContent = ''; $('vach').style.transform = 'scaleX(0)'; return; }
            const con = Math.max(0, v.het - ban.bayGio()), tong = Math.max(1, v.het - v.tu);
            $('con').textContent = Math.ceil(con / 1000) + 's';
            $('vach').style.transform = `scaleX(${Math.min(1, con / tong).toFixed(3)})`;
            const khoaNhac = v.pha + v.tu;
            if ((v.pha === 'dem' || v.pha === 'dem2') && con < 7000 && con > 5000 && daNhac !== khoaNhac) { daNhac = khoaNhac; if (loaBat() && v.pha === 'dem') doc('gap', 0); rung(40); }
        }
        vongGio = setInterval(gio, 250);

        const huyNghe = ban.on(moi => {
            const chang = moi.pha + (moi.d || 0) + (moi.tu || 0);
            if (chang !== chonDem) { chonDem = chang; chonTam = null; dongThe(); }
            v = moi;
            const tinMoi = v.tin || [];
            if (tinCu === null) { tinCu = tinMoi.at(-1)?.id || 0; if (tinMoi.length) { loiHien = loiTin(tinMoi.at(-1)); $('loi').innerHTML = loiHien; } }
            else for (const t of tinMoi) if (t.id > tinCu) { tinCu = t.id; keChuyen(t); }
            if (v.pha === 'cho') { tinCu = 0; $('loi').innerHTML = v.toi === v.chu ? 'Rủ đủ người rồi mình bắt đầu. Đông càng vui.' : 'Ngồi xích lại, đợi chủ làng bắt đầu.'; }
            veTat(); gio();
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
                huyNghe(); clearInterval(vongGio); clearInterval(goiBanh); dem(false); imLoi();
                for (const su of ['pointerup', 'pointercancel', 'blur']) removeEventListener(su, dongThe);
                desktop.removeEventListener('change', thayMan);
                ban.dong(roiLang !== false); Moi.roi(ban.ma);
                nen.remove(); document.body.classList.remove('gop-dang-choi'); man = null;
            }
        };
        man = api;
        window.Lui?.lop(nen, () => { if (!$('the').hidden) return dongThe(); if (chatMo && !desktop.matches) return moChat(false); if (!$('bthoai').hidden) { $('bthoai').hidden = true; return; } roi(); });
    }

    // ---------- Vào từ link mời ----------
    Moi.them('soi', { ten: () => nho.ten, async vao(ma, tenKhach, con) {
        const ban = await B.vaoLang(ma, tenKhach, nho.mat);
        if (!con()) { ban.dong(); return; }
        nho.ten = tenKhach; luu(); Hoi.open('soi'); choi(ban);
    } });
    const bia = '<img class="chay-bia" src="art/3d/soi-bia.webp?v=1" width="960" height="720" alt="" loading="lazy">';
    Hoi.add('soi', 'Sói Về Ăn Tết', stage => sanh(stage), () => `<div class="chay-bien"><button data-hoi="soi">${bia}<span><strong>Sói Về Ăn Tết</strong><em>Ma Sói ngày Tết: ai là sói đội lốt khách?</em></span></button></div>`);
    return { sanh, choi };
})();
