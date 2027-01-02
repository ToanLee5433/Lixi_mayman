// Thiết lập làng trước khi vào ván: số người, bộ vai ba phe, luật, và thước cán cân đo bằng người máy chơi thử.
const SoiLap = (() => {
    const C = SoiCore;
    const anh = v => `art/2d/soi/vai-${v}.webp?v=3`;
    const LUAT = [['latBai', 'Lật thẻ khi ai rời làng'], ['yen', 'Đêm đầu chưa ai bị tha'], ['xuNhanh', 'Xử nhanh, khỏi phân trần'], ['soTao', 'Táo còn một lá phiếu sớ (luật nhà)']];
    const NHIP = [['thong', 'Thong thả'], ['vua', 'Vừa'], ['nhanh', 'Nhanh']];
    const CHE = [['moi', 'Làng mới'], ['quen', 'Làng quen'], ['loan', 'Làng loạn'], ['tuy', 'Tự chọn']];
    const NHOM = [['soi', 'Phe Sói'], ['lang', 'Phe Làng'], ['rieng', 'Phe thứ ba']];
    const MUC = { 1: 'Dễ', 2: 'Vừa', 3: 'Khó' };

    /** Bộ vai dạng đếm {soi: số sói thường, <vai>: 1} lấy từ một bộ bài. */
    const dem = bai => { const t = { soi: 0 }; for (const v of bai) if (v === 'soi') t.soi++; else if (v !== 'dan') t[v] = 1; return t; };
    /** Số liệu đã đo sẵn nếu đúng là một bộ chọn sẵn. */
    function daDo(bai) {
        const n = bai.length, khoa = bai.slice().sort().join();
        for (const che of ['quen', 'moi', 'loan']) {
            const so = C.BO_SO?.[che]?.[n];
            if (so && C.boVai(n, che).slice().sort().join() === khoa) return { lang: so[0], soi: so[1], ba: Math.max(0, 100 - so[0] - so[1]), van: so[2] || 120, rieng: so[3], xong: true };
        }
        return null;
    }
    /** Làng và Sói chênh nhau không quá 6 điểm mới gọi là cân. */
    function danhGia(r) {
        const lech = Math.abs(r.lang - r.soi);
        if (r.ba > 25 || lech > 16) return { muc: 'lech', nhan: 'Lệch' };
        return lech > 6 ? { muc: 'hoi', nhan: 'Hơi lệch' } : { muc: 'can', nhan: 'Cân' };
    }
    /** Lời khuyên bằng tiếng người từ con số đo được. */
    function loiKhuyen(r, bai) {
        const co = new Set(bai), ten = v => C.VAI[v].ten, soSoi = bai.filter(C.laSoi).length;
        if (r.ba > 25) { const ai = ['bom', 'no', 'ho', 'dia', 'trang', 'mai'].find(v => co.has(v)); return `Phe thứ ba dễ thắng quá${ai ? `, thử bỏ ${ten(ai)}` : ''}.`; }
        const lech = r.lang - r.soi;
        if (Math.abs(lech) <= 6) return 'Phe nào cũng có cửa thắng.';
        const nho = bai.length === 5 ? ' Làng 5 người quá ít nên khó cân hẳn.' : '';
        const muc = Math.abs(lech) <= 16 ? ' nhỉnh hơn một chút' : Math.abs(lech) > 45 ? ' đang lợi nhiều' : ' đang lợi';
        if (lech > 0) { const bot = ['boi', 'canh', 'hang', 'lang', 'neu'].find(v => co.has(v)); return `Phe Làng${muc}. Thử thêm một Sói${bot ? ` hoặc bớt ${ten(bot)}` : ''}.${nho}`; }
        const them = ['boi', 'neu', 'lang', 'hang', 'phao'].find(v => !co.has(v));
        return `Phe Sói${muc}. ${soSoi > 1 ? 'Thử bớt một Sói' : 'Thử thêm người giúp làng'}${them ? `${soSoi > 1 ? ' hoặc thêm ' : ': '}${ten(them)}` : ''}.${nho}`;
    }

    /** Nói rõ cột Phe ba gồm những ai. */
    function noiPheBa(r, bai) {
        const ba = bai.filter(v => C.VAI[v].phe === 'rieng');
        if (!ba.length) return bai.includes('mai') ? 'Không có vai phe ba, cột Phe ba chỉ tính đôi uyên ương khác phe.' : 'Bộ này không có vai phe thứ ba.';
        const ds = ba.map(v => C.VAI[v].ten + (r?.rieng ? ` ${r.rieng[v] || 0}%` : '')).join(', ');
        return `Phe ba thắng một mình, ván dừng: ${ds}.`;
    }

    /**
     * Mở màn thiết lập. opt: { n, cfg, doiN, nut, thongTin(vai) -> {phe, viec, thang, meo}, hinhThe(vai), xong(cfg, n), dong() }.
     * Trả về { dong, doiN(n) }.
     */
    function mo(opt) {
        let n = opt.n, dong = false, tho = null, dungDan = null, henDo = 0, lan = 0, ketQua = null, theMo = '';
        const cfg = { che: 'quen', latBai: true, yen: true, xuNhanh: false, nhanh: false, soTao: false, ...opt.cfg };
        cfg.nhip = cfg.nhanh ? 'nhanh' : cfg.nhip || 'thong';
        let tuy = cfg.che === 'tuy' && cfg.tuy ? { ...cfg.tuy } : dem(C.boVai(n, cfg.che));
        const nen = document.createElement('div'); nen.className = 'soi-lap'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-modal', 'true'); nen.setAttribute('aria-label', 'Thiết lập làng');
        nen.innerHTML = `<div class="soi-lap-khung">
            <header><button type="button" class="soi-nut-tron" data-l="dong" aria-label="Quay lại"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><h2>Thiết lập làng</h2></header>
            <div class="soi-lap-cuon">
                <section class="soi-can" data-m="can" aria-live="polite">
                    <div class="soi-can-thanh" aria-hidden="true"><i class="l"></i><i class="b"></i><i class="s"></i></div>
                    <p class="soi-can-so"><span class="l">Làng <b></b></span><span class="b">Phe ba <b></b></span><span class="s">Sói <b></b></span></p>
                    <p class="soi-can-loi" data-m="loi"></p>
                    <p class="soi-can-ba" data-m="ba"></p>
                    <div class="soi-can-duoi"><small data-m="do"></small><button type="button" data-l="can">Tự cân giúp tôi</button></div>
                </section>
                <div class="soi-che" role="group" aria-label="Bộ vai chọn sẵn">${CHE.map(([k, t]) => `<button type="button" data-che="${k}">${t}</button>`).join('')}</div>
                ${opt.doiN ? `<div class="soi-buoc soi-nguoi"><b>Số người chơi</b><button type="button" data-n="-1" aria-label="Bớt người">−</button><output data-m="n"></output><button type="button" data-n="1" aria-label="Thêm người">+</button></div>` : ''}
                ${NHOM.map(([phe, ten]) => `<section class="soi-nhom phe-${phe}"><h3>${ten} <span data-dem="${phe}"></span></h3>
                    ${phe === 'soi' ? `<div class="soi-buoc"><img src="${anh('soi')}" alt=""><b>Sói thường</b><button type="button" data-soi="-1" aria-label="Bớt sói">−</button><output data-m="soi"></output><button type="button" data-soi="1" aria-label="Thêm sói">+</button></div>` : ''}
                    <ul>${C.DAC_BIET.filter(v => C.VAI[v].phe === phe).map(v => `<li data-o="${v}"><button type="button" class="the" data-the="${v}" aria-label="Xem thẻ ${C.VAI[v].ten}"><img src="${anh(v)}" alt="" loading="lazy" width="192" height="192"><b>${C.VAI[v].ten}</b><small>${MUC[C.VAI[v].muc]}</small></button><button type="button" class="chon" data-bat="${v}" aria-pressed="false"><i aria-hidden="true"></i></button></li>`).join('')}</ul></section>`).join('')}
                <section class="soi-nhom"><h3>Nhịp ván</h3><div class="soi-che soi-nhip" role="group" aria-label="Nhịp ván">${NHIP.map(([k, t]) => `<button type="button" data-nhip="${k}" aria-pressed="${cfg.nhip === k}">${t}</button>`).join('')}</div></section>
                <section class="soi-nhom"><h3>Luật làng</h3><div class="soi-luat">${LUAT.map(([k, t]) => `<label><input type="checkbox" data-luat="${k}" ${cfg[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></section>
            </div>
            <footer><p data-m="tom"></p><button type="button" class="btn btn-gold btn-lg btn-block" data-l="xong">${opt.nut}</button></footer>
            <div class="soi-lap-the" data-m="the" hidden></div>
        </div>`;
        document.body.append(nen);
        document.documentElement.classList.add('soi-khoa');
        const $ = m => nen.querySelector(`[data-m="${m}"]`);
        const bai = () => C.baiTuy(n, tuy);
        const loiBai = () => C.loiBo(bai(), n);

        function ve() {
            const b = bai(), soi = b.filter(C.laSoi).length, ba = b.filter(v => C.VAI[v].phe === 'rieng').length, loi = loiBai();
            nen.querySelectorAll('[data-che]').forEach(x => x.setAttribute('aria-pressed', x.dataset.che === cfg.che));
            nen.querySelectorAll('[data-o]').forEach(li => {
                const v = li.dataset.o, co = !!tuy[v];
                li.classList.toggle('co', co);
                const nut = li.querySelector('.chon'); nut.setAttribute('aria-pressed', co); nut.setAttribute('aria-label', `${co ? 'Bỏ' : 'Thêm'} ${C.VAI[v].ten}`);
            });
            if (opt.doiN) $('n').textContent = n;
            $('soi').textContent = tuy.soi;
            nen.querySelector('[data-dem=soi]').textContent = soi;
            nen.querySelector('[data-dem=lang]').textContent = n - soi - ba;
            nen.querySelector('[data-dem=rieng]').textContent = ba;
            const danSo = b.filter(v => v === 'dan').length;
            $('tom').textContent = loi || `${n} người: ${soi} sói, ${n - soi - ba} làng${danSo ? ` (${danSo} Bà Con)` : ''}${ba ? `, ${ba} phe ba` : ''}.`;
            $('tom').classList.toggle('loi', !!loi);
            nen.querySelector('[data-l=xong]').disabled = !!loi;
            if (theMo) veThe();
        }
        function veCan(r, dangDo) {
            const can = $('can');
            can.classList.toggle('dang-do', !!dangDo);
            if (r) {
                for (const [lop, x] of [['l', r.lang], ['b', r.ba], ['s', r.soi]]) { can.querySelector(`.soi-can-thanh .${lop}`).style.flexGrow = x; can.querySelector(`.soi-can-so .${lop} b`).textContent = x + '%'; }
                const d = danhGia(r);
                $('loi').innerHTML = `<b class="soi-can-nhan ${d.muc}">${d.nhan}</b> ${loiKhuyen(r, bai())}`;
                $('ba').textContent = noiPheBa(r, bai());
            }
        }
        const dungTho = () => { tho?.terminate(); tho = null; dungDan?.(); dungDan = null; };
        // Đo ở luồng riêng cho màn hình mượt. Máy nào không cho mở luồng thì đo từng đợt nhỏ ngay trên trang.
        function moTho(khiCo) {
            dungTho();
            const id = ++lan;
            let viec = null, doi = false;
            const doTaiCho = () => {
                if (dong || id !== lan || doi || !viec) return;
                doi = true; tho?.terminate(); tho = null;
                if (viec.lenh === 'do') dungDan = SoiMay.thuDan(viec.bai, viec.bai.length > 12 ? 100 : viec.soVan, (ket, xong) => { if (!dong && id === lan) khiCo({ ...SoiMay.tiLe(ket), xong }); }, 3);
                else setTimeout(() => { if (!dong && id === lan) khiCo({ ...SoiMay.canTu(viec.bai, { soVan: 30, hetGio: 7000 }), xong: true }); }, 60);
            };
            try { tho = new Worker(SoiLap.tho); } catch { tho = null; }
            if (tho) { tho.onmessage = e => { if (!dong && e.data.id === lan) khiCo(e.data); }; tho.onerror = e => { e.preventDefault?.(); doTaiCho(); }; }
            return msg => { viec = msg; if (tho) tho.postMessage({ id, ...msg }); else doTaiCho(); };
        }
        function doCan() {
            clearTimeout(henDo); dungTho(); lan++;
            ketQua = null;
            $('ba').textContent = '';
            if (loiBai()) { $('do').textContent = ''; $('loi').textContent = loiBai(); $('can').classList.add('dang-do'); return; }
            $('ba').textContent = noiPheBa(null, bai());
            const san = daDo(bai());
            if (san) { ketQua = san; veCan(san); $('do').textContent = `Đo sẵn: người máy đã chơi thử ${san.van} ván.`; return; }
            $('can').classList.add('dang-do'); $('do').textContent = 'Người máy đang chơi thử…'; $('loi').textContent = 'Chờ chút để đo cán cân nhé.';
            henDo = setTimeout(() => {
                const gui = moTho(m => { ketQua = m; veCan(m, !m.xong && m.van < 40); $('do').textContent = m.xong ? `Người máy đã chơi thử ${m.van} ván, số có thể xê dịch vài điểm.` : `Đã chơi thử ${m.van} ván…`; if (m.xong) dungTho(); });
                gui({ lenh: 'do', bai: bai(), soVan: 400 });
            }, 350);
        }
        function tuCan() {
            if (loiBai()) tuy = dem(C.boVai(n, 'quen'));
            const nut = nen.querySelector('[data-l=can]'); nut.disabled = true; nut.textContent = 'Đang thử đổi vai…';
            const xongNut = () => { nut.disabled = false; nut.textContent = 'Tự cân giúp tôi'; };
            const gui = moTho(m => {
                if (!m.xong) { $('do').textContent = `Đang thử bộ vai thứ ${m.thu}…`; return; }
                xongNut(); dungTho();
                const truoc = bai().slice().sort().join();
                tuy = dem(m.bai); cfg.che = 'tuy'; ve();
                App.showToast(truoc === m.bai.slice().sort().join() ? 'Chưa tìm được cách đổi nào cân hơn.' : 'Đã đổi vai. Đo lại cho chắc nhé.', 'info');
                doCan(); // số lúc dò ít ván và dễ đẹp hơn thật, nên đo lại từ đầu
            });
            $('can').classList.add('dang-do');
            gui({ lenh: 'can', bai: bai() });
        }
        function doiBo(che) {
            cfg.che = che;
            if (che !== 'tuy') tuy = dem(C.boVai(n, che));
            const nut = nen.querySelector('[data-l=can]'); nut.disabled = false; nut.textContent = 'Tự cân giúp tôi';
            ve(); doCan();
        }
        function bat(v) {
            if (tuy[v]) delete tuy[v];
            else {
                // Làng đầy thì vai sói mới thế chỗ một sói thường; vai khác thì báo hết chỗ ở chân màn.
                if (C.laSoi(v) && tuy.soi > 0) tuy.soi--;
                tuy[v] = 1;
            }
            doiBo('tuy');
        }
        function veThe() {
            const v = theMo, o = opt.thongTin(v), co = v === 'soi' || v === 'dan' ? null : !!tuy[v];
            $('the').innerHTML = `<div class="soi-lap-to phe-${C.VAI[v].phe}" role="dialog" aria-label="${C.VAI[v].ten}"><span class="soi-bai"><img src="${opt.hinhThe(v)}" alt=""><b>${C.VAI[v].ten}</b></span><div><p class="phe">${o.phe} · ${MUC[C.VAI[v].muc].toLowerCase()}</p><p><b>Việc:</b> ${o.viec}</p><p><b>Thắng khi</b> ${o.thang}</p><p class="meo">${o.meo}</p></div>
                <div class="soi-hang">${co === null ? '' : `<button type="button" class="btn ${co ? '' : 'btn-gold'}" data-bat="${v}">${co ? 'Bỏ khỏi làng' : 'Thêm vào làng'}</button>`}<button type="button" class="btn" data-l="gap">Đóng</button></div></div>`;
        }
        const moThe = v => { theMo = v; veThe(); $('the').hidden = false; $('the').querySelector('button')?.focus(); };
        const gapThe = () => { theMo = ''; $('the').hidden = true; };
        function dongMan(bao = true) {
            if (dong) return;
            dong = true; clearTimeout(henDo); dungTho(); nen.remove(); removeEventListener('keydown', phim);
            if (!document.querySelector('.soi-man')) document.documentElement.classList.remove('soi-khoa');
            if (bao) opt.dong?.();
        }
        const phim = e => { if (e.key === 'Escape') { e.stopPropagation(); if (theMo) gapThe(); else dongMan(); } };
        addEventListener('keydown', phim);
        nen.addEventListener('click', e => {
            if (e.target === $('the')) return gapThe();
            const o = e.target.closest('button'); if (!o) return;
            const d = o.dataset;
            if (d.l === 'dong') dongMan();
            else if (d.l === 'gap') gapThe();
            else if (d.l === 'can') tuCan();
            else if (d.l === 'xong') { const ra = { che: cfg.che, tuy, latBai: cfg.latBai, yen: cfg.yen, xuNhanh: cfg.xuNhanh, nhip: cfg.nhip, nhanh: cfg.nhip === 'nhanh', soTao: cfg.soTao }; dongMan(false); opt.xong(ra, n); }
            else if (d.che) doiBo(d.che);
            else if (d.nhip) { cfg.nhip = d.nhip; nen.querySelectorAll('[data-nhip]').forEach(x => x.setAttribute('aria-pressed', x === o)); }
            else if (d.the) moThe(d.the);
            else if (d.bat) bat(d.bat);
            else if (d.n) doiNguoi(n + Number(d.n));
            else if (d.soi) { tuy.soi = Math.max(0, Math.min(5, tuy.soi + Number(d.soi))); doiBo('tuy'); }
        });
        nen.addEventListener('change', e => { const k = e.target.dataset?.luat; if (k) cfg[k] = e.target.checked; });
        function doiNguoi(moi) {
            moi = Math.max(C.IT_NHAT, Math.min(C.TOI_DA, moi));
            if (moi === n) return;
            n = moi;
            if (cfg.che !== 'tuy') tuy = dem(C.boVai(n, cfg.che));
            ve(); doCan();
        }
        ve(); doCan();
        nen.querySelector('[data-l=dong]').focus();
        return { dong: () => dongMan(false), doiN: doiNguoi };
    }

    return { mo, dem, daDo, danhGia, loiKhuyen, tho: 'soi-tho.js?v=10' };
})();
