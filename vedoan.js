// Vẽ đoán Tết: vẽ cho Dê Lộc đoán (một mình, tranh mỗi ngày, sổ 100 hình) và vẽ cho cả bàn đoán (tối đa tám máy).
// Luật, từ ngữ và mạng nhận hình ở vedoan-nao.js; bàn chung ở choi-ban.js.
const VeDoan = (() => {
    const V = VeNao, B = ChoiBan, kit = Hoi.kit, khoa = 'lixi-ve-v1', esc = B.esc, vn = n => Math.round(n).toLocaleString('vi-VN');
    const MAU = ['#2b1512', '#d3141c', '#f07a12', '#f6b91a', '#1e8a4c', '#1c62c9', '#7d3ab5', '#ee5d92', '#8a5230', '#8f8a86', '#7fd0f0', '#fffdf6'];
    const TEN = ['Mực đen', 'Đỏ son', 'Cam', 'Vàng', 'Xanh lá', 'Xanh dương', 'Tím', 'Hồng đào', 'Nâu', 'Xám', 'Xanh trời', 'Tẩy'], GIAY = ['#fffdf6', '#ffe9c2', '#ffd3dc', '#cfeaf7', '#d9efcf', '#241a3a'], CO = [7, 15, 34, 78];
    const TAY = 11, MAUGHE = ['#ff5f95', '#0c8a5c', '#1f54c4', '#e08a00', '#7a2cb0', '#e8590c', '#0b8a99', '#8a5a34'], mat = m => `art/3d/dau-${m}.webp?v=net1`;
    let nho = { ten: '', cao: 0, so: {}, ngay: {}, kieu: 'ky', nhip: 'vua', che: 'doan' };
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(khoa)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const luu = () => { try { localStorage.setItem(khoa, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    const keu = (ten, o) => { try { Sound.play(ten, o); } catch { /* Không có tiếng vẫn chơi được. */ } };
    const no = (el, kieu, o) => { try { Vfx.burst(el, kieu, o); } catch { /* không có hiệu ứng */ } }, mung = (bac, el) => { try { Vfx.celebrate(bac, el); } catch { /* như trên */ } };
    const nhac = (ten, muc) => { try { if (muc !== undefined) Nhac.level(muc); else App.gameMusic(ten); } catch { /* như trên */ } };
    const chon = ds => ds[Math.floor(Math.random() * ds.length)];
    const dan = viec => requestAnimationFrame(() => setTimeout(viec)); // đợi trình duyệt vẽ xong khung hiện tại rồi mới làm tiếp

    // ---------- Tờ giấy ----------
    function net(c, n, S, tu = 0) { // vẽ một nét, đường cong đi qua trung điểm nên không gãy khúc
        const k = S / 1024, p = n.p; if (!p.length) return; c.strokeStyle = c.fillStyle = n.m === TAY ? net.giay : MAU[n.m]; c.lineWidth = Math.max(CO[n.c] * k, S < 400 ? 2.6 : 1); c.lineCap = c.lineJoin = 'round';
        if (p.length < 3) { c.beginPath(); c.moveTo(p[0][0] * k, p[0][1] * k); c.lineTo(p.at(-1)[0] * k + .01, p.at(-1)[1] * k); c.stroke(); return; }
        const giua = i => [(p[i - 1][0] + p[i][0]) / 2 * k, (p[i - 1][1] + p[i][1]) / 2 * k]; let i = Math.max(1, tu); c.beginPath(); if (i === 1) c.moveTo(p[0][0] * k, p[0][1] * k); else c.moveTo(...giua(i - 1)); if (i === 1) { c.lineTo(...giua(1)); i = 2; }
        for (; i < p.length; i++) c.quadraticCurveTo(p[i - 1][0] * k, p[i - 1][1] * k, ...giua(i)); c.lineTo(p.at(-1)[0] * k, p.at(-1)[1] * k); c.stroke();
    }
    function veTranh(c, tranh, S, nen = true) { net.giay = GIAY[tranh.giay || 0]; if (nen) { c.fillStyle = net.giay; c.fillRect(0, 0, S, S); } for (const n of tranh.net) net(c, n, S); }
    function giay(ve, o = {}) { // o: { duoc(), them() còn được đặt nét mới không, tin(chu), sua(nhacBut) }
        const c = ve.getContext('2d'), tranh = { net: [], giay: 0 }; let S = 0, but = { m: 0, c: 1 }, tay = null, cho = '', hen = 0;
        const lai = () => { if (S) veTranh(c, tranh, S); };
        const co = () => { const r = ve.getBoundingClientRect(), s = Math.round(Math.min(1400, r.width * Math.min(2.5, devicePixelRatio || 1))); if (!s || s === S) return; S = ve.width = ve.height = s; lai(); };
        const xem = new ResizeObserver(co); xem.observe(ve); co();
        const gui = () => { clearTimeout(hen); hen = 0; if (!cho) return; const s = cho; cho = ''; o.tin?.(s); };
        const nap = s => { if (cho.length + s.length > 860) gui(); cho += (cho ? ';' : '') + s; if (!hen) hen = setTimeout(gui, 130); };
        let choDiem = []; const dayDiem = () => { while (choDiem.length) nap('n' + V.goiDiem(choDiem.splice(0, 150))); };
        const diem = e => { const r = ve.getBoundingClientRect(), q = v => Math.max(0, Math.min(1023, Math.round(v))); return [q((e.clientX - r.left) / r.width * 1024), q((e.clientY - r.top) / r.height * 1024)]; };
        ve.onpointerdown = e => {
            if (tay !== null || !o.duoc?.() || o.them?.() === false || e.button > 0) return; e.preventDefault(); document.activeElement?.blur?.(); tay = e.pointerId; try { ve.setPointerCapture(tay); } catch { /* vẫn vẽ được */ }
            const p = diem(e); tranh.net.push({ ...but, p: [p] }); net.giay = GIAY[tranh.giay]; net(c, tranh.net.at(-1), S); nap(`b${but.m.toString(32)}${but.c}` + V.goiDiem([p])); keu('cao', { vol: .5, pitch: .8 + Math.random() * .3 }); o.sua?.();
        };
        ve.onpointermove = e => {
            if (tay !== e.pointerId) return; const n = tranh.net.at(-1); if (!n || !o.duoc?.()) { nha(e); return; } const tu = n.p.length;
            for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = diem(q), a = n.p.at(-1); if (Math.hypot(p[0] - a[0], p[1] - a[1]) >= 5) { n.p.push(p); choDiem.push(p); } }
            if (n.p.length > tu) { net.giay = GIAY[tranh.giay]; net(c, n, S, Math.max(1, tu - 1)); if (choDiem.length > 5) dayDiem(); o.sua?.(); }
        };
        const nha = e => { if (tay !== e.pointerId) return; tay = null; dayDiem(); o.sua?.(true); }; ve.onpointerup = ve.onpointercancel = nha;
        const lam = tin => { if (tay !== null) { tay = null; dayDiem(); } V.ap(tranh, tin); lai(); nap(tin); o.sua?.(true); };
        return {
            tranh, but, lai, gui() { dayDiem(); gui(); }, lui() { if (tranh.net.length) { lam('u'); keu('giay', { vol: .6 }); } }, xoa() { if (tranh.net.length) { lam('x'); keu('giay'); } }, nenGiay(i) { lam('p' + i); keu('giay', { vol: .7 }); },
            nhan(tin) { const truoc = tranh.net.length, dai = tranh.net.at(-1)?.p.length || 0; V.ap(tranh, tin); if (/(^|;)[uxp]/.test(tin)) { lai(); return; } net.giay = GIAY[tranh.giay]; if (truoc) net(c, tranh.net[truoc - 1], S, Math.max(1, dai - 1)); for (let i = truoc; i < tranh.net.length; i++) net(c, tranh.net[i], S); },
            moi() { tay = null; choDiem = []; cho = ''; clearTimeout(hen); hen = 0; tranh.net = []; tranh.giay = 0; lai(); }, bo() { xem.disconnect(); clearTimeout(hen); }
        };
    }
    const BUT = ['nhỏ', 'vừa', 'to', 'rất to'], nhanBut = g => `${TEN[g.but.m]}, bút ${BUT[g.but.c]}`;
    const bangMau = mot => `<div class="ve-do ${mot ? 'mot' : ''}" data-v="do"><p class="ve-chon" data-v="chon" aria-live="polite">Mực đen, bút vừa</p><div class="ve-mau" role="group" aria-label="Màu mực">${MAU.map((m, i) => mot && i > 5 ? '' : `<button data-mau="${i}" style="--m:${m}" class="${i === TAY ? 'tay' : ''}" aria-label="${TEN[i]}" aria-pressed="${i === 0}"></button>`).join('')}</div>
        <div class="ve-co"><div role="group" aria-label="Cỡ bút">${CO.slice(0, mot ? 3 : 4).map((s, i) => `<button data-co="${i}" aria-label="Bút cỡ ${i + 1}" aria-pressed="${i === 1}"><i style="--s:${[6, 11, 18, 27][i]}px"></i></button>`).join('')}</div>${mot ? '' : '<button data-v="nen" aria-label="Đổi màu giấy"><svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z M5 9h14 M9 4v16"/></svg></button>'}<button data-v="lui" aria-label="Bỏ nét vừa vẽ"><svg viewBox="0 0 24 24"><path d="M9 6 4 11l5 5 M4 11h10a5 5 0 0 1 0 10h-3"/></svg></button><button data-v="xoa" aria-label="Xoá hết"><svg viewBox="0 0 24 24"><path d="M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5"/></svg></button></div></div>`;
    function ganDo(hop, g) {
        const chu = () => { hop.querySelector('[data-v=chon]').textContent = nhanBut(g); };
        const bam = (kieu, i) => hop.querySelectorAll(`[data-${kieu}]`).forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset[kieu]) === i)));
        hop.querySelectorAll('[data-mau]').forEach(b => { b.onclick = () => { g.but.m = Number(b.dataset.mau); bam('mau', g.but.m); keu('nac'); chu(); hop.style.setProperty('--muc', g.but.m === TAY ? '#8a5230' : MAU[g.but.m]); }; });
        hop.querySelectorAll('[data-co]').forEach(b => { b.onclick = () => { g.but.c = Number(b.dataset.co); bam('co', g.but.c); keu('nac'); chu(); }; });
        const n = s => hop.querySelector(`[data-v=${s}]`); n('lui').onclick = () => g.lui(); n('xoa').onclick = () => g.xoa(); let nen = 0; if (n('nen')) n('nen').onclick = () => { nen = (nen + 1) % GIAY.length; g.nenGiay(nen); };
        return () => { g.but.m = 0; g.but.c = 1; nen = 0; bam('mau', 0); bam('co', 1); chu(); hop.style.setProperty('--muc', MAU[0]); };
    }

    // ---------- Khung phủ kín màn hình, dùng cho cả hai kiểu ----------
    let san = null;
    // hoi() trả về câu hỏi trước khi rời ván đang dở, hoặc null nếu cứ thế mà ra.
    function moSan(html, thoat, hoi) {
        san?.dong(true);
        const nen = document.createElement('div'); nen.className = 've-san'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-modal', 'true'); nen.setAttribute('aria-label', 'Vẽ đoán Tết'); nen.innerHTML = html; document.body.append(nen); document.body.classList.add('gop-dang-choi');
        nen.tabIndex = -1; nen.style.outline = 'none'; nen.focus({ preventScroll: true }); // phím Esc ăn ngay cả khi không có ô nào đang chọn
        const vv = window.visualViewport, cao = () => { if (!vv) return; nen.style.height = vv.height + 'px'; nen.style.top = vv.offsetTop + 'px'; nen.classList.toggle('go', innerHeight - vv.height > 120); }; vv?.addEventListener('resize', cao); vv?.addEventListener('scroll', cao); cao();
        let het = false;
        // Nút ✕, phím Esc và nút lùi của máy đi cùng một đường: đang dở ván thì hỏi trước.
        const raSan = async () => { const h = hoi?.(); if (h) { h.dung?.(); if (!(await App.ask(h.cau, 'Thoát'))) return h.tiep?.(); } thoat(); };
        window.Lui?.lop(nen, raSan);
        nen.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.preventDefault(); raSan(); return; } if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && e.target.tagName !== 'INPUT') { e.preventDefault(); nen.querySelector('[data-v=lui]')?.click(); return; }
            if (e.key !== 'Tab') return; const all = [...nen.querySelectorAll('button:not(:disabled),input')].filter(x => x.offsetParent !== null), mep = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === mep) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
        });
        App.nutAm(nen.querySelector('[data-v=tieng]'));
        nen.querySelector('[data-v=thoat]').onclick = raSan;
        const s = { nen, $: q => nen.querySelector(`[data-v=${q}]`), dong(im) { if (het) return; het = true; vv?.removeEventListener('resize', cao); vv?.removeEventListener('scroll', cao); s.bo?.(); nen.remove(); document.body.classList.remove('gop-dang-choi'); nhac(null); if (san === s) san = null; } };
        return san = s;
    }
    const dongHo = '<div class="ve-gio" data-v="gio" role="timer"><i></i><b></b></div>';
    function gio(el, con, tong) { const s = Math.max(0, Math.ceil(con / 1000)); el.style.setProperty('--con', Math.max(0, Math.min(1, con / tong / 1000)).toFixed(3)); const b = el.querySelector('b'); if (b.textContent !== String(s)) { b.textContent = s; el.classList.toggle('gap', s <= 10); if (s <= 5 && s > 0) keu('tim', { vol: .7 }); } }

    // ---------- Vẽ cho Dê Lộc đoán ----------
    const SO = 6;
    // chen: Dê được chốt giữa chừng khi đã đủ nét. Không chen thì chỉ chốt lúc bấm Xong hoặc hết giờ.
    const KIEU = {
        ky: { ten: 'Vẽ kỹ', giay: 120, mo: '2 phút một tranh. Dê chỉ chốt khi bạn bấm Xong hoặc hết giờ, vẽ càng giống càng nhiều điểm.' },
        nhanh: { ten: 'Nhanh tay', giay: 45, chen: true, mo: '45 giây. Vẽ đủ nét là Dê chen ngang chốt liền, càng sớm càng nhiều điểm.' },
        motnet: { ten: 'Một nét', giay: 75, mo: 'Chỉ một nét duy nhất. Nhấc tay lên là Dê chấm luôn.' },
        nham: { ten: 'Nhắm mắt', giay: 90, mo: 'Giấy trắng trơn trong lúc vẽ. Bấm Xong mới biết mình vẽ ra cái gì.' },
        itnet: { ten: 'Năm nét', giay: 120, toiDa: 5, mo: 'Chỉ được năm nét, mỗi nét phải đáng đồng tiền.' }
    };
    const lung = ['{x} hả? Nhìn tội quá.', 'Ủa, {x}?', 'Hay là {x}?', 'Có mùi {x} đâu đây.', '{x}, đúng hông? Chưa chắc nha.', 'Hồi nhỏ tui cũng vẽ {x} vậy đó.', 'Bà Nội nói là {x}.', '{x}? Mà sao nó buồn vậy?', 'Cái này… {x}?'];
    const mo = ['Vẽ đi, tui coi nè.', 'Cứ vẽ từ từ, tui đợi.', 'Tui đeo kính rồi đó.'], thua = ['Trời ơi, {x} đó hả? Tui xin lỗi {x}.', '{x} mà vẽ vậy, {x} nó kiện đó.', 'Thôi tui đi khám mắt. Hoá ra là {x}.', 'Picasso cũng phải hỏi lại: {x} thiệt hả?'], thang = ['Ra rồi, {x}!', '{x} chứ gì nữa!', 'Đẹp đó, {x}!', '{x}! Tui giỏi quá trời.'], gan = ['Khoan… hông phải. {x}!', 'Nhìn kỹ lại thì là {x}.', 'À không, {x} mới đúng.'];
    const cau = (ds, x) => { const s = chon(ds).replace(/\{x\}/g, x); return s[0].toUpperCase() + s.slice(1); };
    const NHIET = ['Nguội', 'Ấm rồi', 'Nóng lắm', 'Dê thấy rõ'];
    /** Độ dài nét tính trên tờ 1024: dùng để Dê không chốt khi mới quẹt vài đường. */
    const muc = ds => ds.reduce((t, n) => t + n.p.reduce((u, p, i) => u + (i ? Math.hypot(p[0] - n.p[i - 1][0], p[1] - n.p[i - 1][1]) : 0), 0), 0);
    const duNet = ds => { const d = muc(ds); return d > 2200 || (ds.length >= 3 && d > 1300); };
    const deNgay = () => { const R = V.rng(V.hash('ve-' + kit.today())), ds = [...V.LOP]; const o = []; while (o.length < SO) o.push(...ds.splice(Math.floor(R() * ds.length), 1)); return o; };
    function deMoi() { const chua = V.LOP.filter(x => !nho.so[x]), ds = [], het = [...V.LOP]; while (ds.length < SO) { const nguon = ds.length < 4 && chua.length ? chua : het, x = nguon.splice(Math.floor(Math.random() * nguon.length), 1)[0]; if (!ds.includes(x)) ds.push(x); } return ds; }
    async function motMinh(ngay = false) {
        const kieu = ngay || !KIEU[nho.kieu] ? 'ky' : nho.kieu, K = KIEU[kieu], GIAY_VE = K.giay;
        const de = ngay ? deNgay() : deMoi(), kq = []; let i = -1, che = 'tai', bat = 0, lap = 0, doanLuc = 0, noiLuc = 0, nhacLuc = 0, chac = 0, daNoi = new Set(), ds = [], sua = false, dong = false, tiep = null, hoiLuc = 0, dangNgam = false;
        const s = moSan(`<header class="ve-tren"><button class="gop-nho" data-v="thoat" aria-label="Thoát">✕</button><div class="ve-de" data-v="de"></div><button class="btn btn-gold ve-xong" data-v="xong" hidden>Xong</button><button class="gop-nho" data-v="tieng" aria-label="Âm thanh">♪</button></header>
            <div class="ve-noi"><img data-v="mat" src="${mat('cool')}" alt="Dê Lộc" width="84" height="84"><p data-v="noi" aria-live="polite">Đợi tui lau kính cái.</p>${dongHo}</div>
            <div class="ve-to${kieu === 'nham' ? ' nham' : ''}"><canvas data-v="ve" aria-label="Giấy vẽ"></canvas><div class="ve-the" data-v="the"><b>Đang gọi Dê Lộc…</b></div></div>${bangMau(true)}<div class="ve-cham" data-v="cham" hidden></div>`, () => het(), () => che === 'het' || che === 'tai' ? null
            : { cau: 'Ván vẽ đang dở sẽ bỏ luôn. Thoát hả?', dung: () => { hoiLuc = performance.now(); }, tiep: () => { bat += performance.now() - hoiLuc; hoiLuc = 0; } });
        const { $ } = s, g = giay($('ve'), {
            duoc: () => che === 've', them: () => g.tranh.net.length < (kieu === 'motnet' ? 1 : K.toiDa || 900),
            sua: nhac_ => { sua = true; nhacLuc = nhac_ ? performance.now() : 0; chac = nhac_ ? chac : 0; if (kieu === 'motnet' && nhac_ && che === 've' && g.tranh.net.length) { if (muc(g.tranh.net) < 100) g.xoa(); else cham(); } }
        }), macDinh = ganDo($('do'), g);
        if (kieu === 'motnet' || kieu === 'itnet') $('do').querySelectorAll('[data-v=lui],[data-v=xoa]').forEach(b => { b.hidden = true; });
        const noi = (chu, m) => { const p = $('noi'); p.textContent = chu; if (m) $('mat').src = mat(m); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; };
        s.bo = () => { dong = true; cancelAnimationFrame(lap); g.bo(); document.removeEventListener('visibilitychange', an); };
        const het = () => { s.dong(); Hoi.open('vedoan'); }; const cho = ms => new Promise(r => setTimeout(r, ms));
        let nghi = 0; const an = () => { if (che !== 've') return; if (document.hidden) nghi = performance.now(); else if (nghi) { bat += performance.now() - nghi; nghi = 0; } }; document.addEventListener('visibilitychange', an);
        const tieuDe = () => { const x = de[i], con = K.toiDa ? K.toiDa - g.tranh.net.length : 0; $('de').innerHTML = `<b>${esc(x)}</b><span><i class="ve-nhiet" data-muc="0">${NHIET[0]}</i>${K.toiDa ? ` còn ${con} nét` : ''}</span>`; };
        function theDe() {
            i++; if (i >= de.length) { tongKet(); return; } che = 'the'; g.moi(); macDinh(); ds = []; daNoi = new Set(); chac = 0; $('cham').hidden = true; $('do').hidden = false; $('xong').hidden = true; $('ve').parentNode.classList.toggle('nham', kieu === 'nham'); $('de').innerHTML = `<span>Tranh ${i + 1}/${SO}, ${K.ten.toLowerCase()}</span>`; gio($('gio'), GIAY_VE * 1000, GIAY_VE); noi(chon(mo), 'cool');
            const t = $('the'); t.hidden = false; t.innerHTML = `<span>Vẽ trong ${GIAY_VE} giây</span><b>${esc(de[i])}</b><button class="btn btn-gold btn-lg">Vẽ luôn</button><small>Vẽ một nét là nút Xong sáng lên.</small>`; keu('mo'); t.querySelector('button').onclick = () => { t.hidden = true; che = 've'; tieuDe(); $('xong').hidden = kieu === 'motnet'; $('xong').disabled = true; bat = performance.now(); doanLuc = noiLuc = bat; nhacLuc = 0; keu('trongcon'); }; t.querySelector('button').focus({ preventScroll: true });
        }
        const sao = k => `<span class="ve-sao" aria-label="${k} sao">${[1, 2, 3].map(j => `<i class="${j <= k ? 'co' : ''}">★</i>`).join('')}</span>`;
        async function cham(qua = (performance.now() - bat) / 1000) {
            if (che !== 've') return; che = 'xong'; $('xong').hidden = true; $('ve').parentNode.classList.remove('nham');
            const x = de[i], tranh = { net: g.tranh.net.map(n => ({ ...n, p: n.p })), giay: 0 }; const ngam = setTimeout(() => { if (!dong) noi('Khoan, để tui ngắm kỹ cái.', 'nghi'); }, 350);
            const top = tranh.net.length ? await V.doan(tranh.net) : []; clearTimeout(ngam); if (dong) return; const hang = top.findIndex(d => d[0] === x), p = hang < 0 ? 0 : top[hang][1];
            let k = hang === 0 && p > .7 ? 3 : hang === 0 ? 2 : hang > 0 && hang < 3 && p > .05 ? 1 : 0, nhinLai = false;
            // Mắt trên máy chưa ra mà tranh đã đủ nét: nhờ AI đám mây nhìn lại. Chỉ có thể thêm sao, lỗi hay chậm thì thôi.
            if (!k && muc(tranh.net) > 900 && typeof AiMay !== 'undefined' && AiMay.bat()) {
                clearTimeout(ngam); noi('Khoan, để tui đeo kính nhìn lại.', 'nghi');
                const to = document.createElement('canvas'); to.width = to.height = 256; veTranh(to.getContext('2d'), tranh, 256);
                const doan = await Promise.race([AiMay.nhin(to.toDataURL('image/png').split(',')[1]), cho(5000)]); if (dong) return;
                if (doan?.some(d => V.chuan(d) === V.chuan(x))) { k = 1; nhinLai = true; }
            }
            const trung = k > 0;
            const diem = trung ? [0, 30, 55, 70][k] + Math.round(p * 30) + Math.round(Math.max(0, 1 - qua / GIAY_VE) * (K.chen ? 80 : 22)) : 0, tuong = !trung ? top[0]?.[0] || '' : '';
            kq.push({ x, trung, tranh, tuong, diem, sao: k });
            if (!tranh.net.length) { noi(`Chưa vẽ gì hết trơn. Tui đợi ${x} nãy giờ.`, 'soc'); keu('loi'); }
            else if (trung && hang === 0) { noi(cau(thang, x), 'vui'); $('ve').parentNode.classList.add('trung'); mung(k === 3 ? 2 : 1, $('ve')); keu('dung'); }
            else if (nhinLai) { noi(cau(gan, x), 'vui'); $('ve').parentNode.classList.add('trung'); keu('dung'); }
            else if (trung) { noi(`${cau(['{x}?'], top[0][0])}`, 'nghi'); keu('hat'); await cho(900); if (dong) return; noi(cau(gan, x), 'vui'); $('ve').parentNode.classList.add('trung'); keu('dung'); }
            else { noi(cau(thua, x), 'soc'); keu('loi'); }
            if (trung && !nho.so[x]) { const c = V.cat(tranh); nho.so[x] = c || 1; luu(); }
            $('do').hidden = true; const o = $('cham'); o.hidden = false;
            o.innerHTML = `<div class="ve-diem">${sao(k)}<b>+${diem}</b></div>${top.length ? `<ol aria-label="Dê thấy gì trong tranh">${top.slice(0, 3).map(d => `<li class="${d[0] === x ? 'dung' : ''}" style="--p:${Math.max(.04, d[1]).toFixed(2)}"><span>${esc(d[0])}</span><em>${Math.max(1, Math.round(d[1] * 100))}%</em></li>`).join('')}</ol>` : ''}<button class="btn btn-gold btn-block">${i + 1 < SO ? 'Tranh tiếp' : 'Xem điểm'}</button>`;
            const b = o.querySelector('button'); tiep = () => { tiep = null; $('ve').parentNode.classList.remove('trung'); theDe(); }; b.onclick = () => tiep?.(); b.focus({ preventScroll: true });
        }
        function vong() {
            if (dong) return; lap = requestAnimationFrame(vong); const now = performance.now(); if (che !== 've' || document.hidden || hoiLuc) return; const qua = (now - bat) / 1000; gio($('gio'), (GIAY_VE - qua) * 1000, GIAY_VE);
            if (qua >= GIAY_VE) { cham(qua); return; }
            if (now - doanLuc < 350) return; doanLuc = now; const net = g.tranh.net; $('xong').disabled = !net.length;
            if (sua && !dangNgam) { sua = false; if (muc(net) < 120) ds = []; else { const j = i; dangNgam = true; V.doan(net).then(kq => { dangNgam = false; if (j === i && che === 've' && g.tranh.net.length) ds = kq; }); } }
            const x = de[i], hang = ds.findIndex(d => d[0] === x), p = hang < 0 ? 0 : ds[hang][1], nhiet = hang === 0 && p > .5 ? 3 : hang >= 0 && hang < 3 && p > .1 ? 2 : hang >= 0 && p > .03 ? 1 : 0;
            const o = $('de').querySelector('.ve-nhiet'); if (o && o.dataset.muc !== String(nhiet)) { o.dataset.muc = nhiet; o.textContent = NHIET[nhiet]; if (nhiet > 1) keu('nac'); }
            if (K.toiDa) { const sp = $('de').querySelector('span'); if (sp?.lastChild?.nodeType === 3) sp.lastChild.textContent = ` còn ${K.toiDa - net.length} nét`; }
            // Nhanh tay: chỉ chen khi đã đủ nét, đã nhấc bút và Dê chắc liền ba nhịp.
            if (K.chen) { chac = hang === 0 && p > .6 && duNet(net) && qua > 4 && nhacLuc && now - nhacLuc > 500 ? chac + 1 : 0; if (chac >= 3) { cham(qua); return; } }
            if (ds.length && muc(net) > 500 && now - noiLuc > 2600) { const q = ds.find(d => d[0] !== x && !daNoi.has(d[0]) && d[1] > .06); if (q) { noiLuc = now; daNoi.add(q[0]); noi(cau(lung, q[0]), chon(['nghi', 'cool', 'soc'])); keu('hat', { vol: .5 }); } }
        }
        $('xong').onclick = () => cham();
        function tongKet() {
            che = 'het'; $('cham').hidden = true; $('xong').hidden = true; const diem = kq.reduce((t, k) => t + k.diem, 0), trung = kq.filter(k => k.trung).length, ky = !ngay && diem > nho.cao; if (ky) nho.cao = diem; if (ngay && nho.ngay.d !== kit.today()) nho.ngay = { d: kit.today(), diem, trung }; luu(); kit.earn(trung * 5 + (ngay && trung === SO ? 30 : 0));
            const bac = trung === SO ? 'Hoạ sĩ quốc dân' : trung >= 4 ? 'Vẽ có nghề' : trung >= 2 ? 'Tay vẽ triển vọng' : 'Trừu tượng cấp cao', h = document.createElement('div'); h.className = 'gop-ket ve-ket';
            h.innerHTML = `<div class="khung"><h2>${bac}</h2><p class="ve-tong"><b data-v="tong">0</b> điểm, Dê đoán ra ${trung}/${SO}${ky ? '. Kỷ lục mới!' : ''}</p><ul class="ve-phong">${kq.map((k, j) => `<li class="${k.trung ? 'co' : ''}"><canvas width="240" height="240" data-j="${j}"></canvas><b>${esc(k.x)}</b><span>${k.sao ? '★'.repeat(k.sao) : k.tuong ? `Dê tưởng ${esc(k.tuong)}` : 'Bó tay'}</span></li>`).join('')}</ul><div class="gop-nut"><button class="btn btn-gold btn-lg" data-v="nua">${ngay ? 'Vẽ bộ khác' : 'Vẽ sáu tranh nữa'}</button><button class="btn" data-v="khoe">Khoe tranh</button><button class="text-button" data-v="ra">Về sạp</button></div></div>`;
            s.nen.append(h); kq.forEach((k, j) => veTranh(h.querySelector(`[data-j="${j}"]`).getContext('2d'), k.tranh, 240)); const dem = h.querySelector('[data-v=tong]'); try { Vfx.count(dem, 0, diem); } catch { dem.textContent = vn(diem); } if (kit.calm()) dem.textContent = vn(diem);
            mung(trung === SO ? 4 : trung >= 4 ? 3 : trung >= 2 ? 2 : 1, h.querySelector('h2')); h.querySelector('[data-v=nua]').onclick = () => { s.dong(true); motMinh(); }; h.querySelector('[data-v=ra]').onclick = het; h.querySelector('[data-v=khoe]').onclick = e => khoe(kq, bac, diem, trung, ngay, e.currentTarget); h.querySelector('.btn').focus({ preventScroll: true });
        }
        try { await V.tai(); if (dong) return; nhac('hoi'); lap = requestAnimationFrame(vong); theDe(); }
        catch { if (dong) return; noi('Mạng rớt, kính tui mờ căm.', 'buon'); $('the').innerHTML = '<b>Chưa gọi được Dê Lộc</b><button class="btn btn-gold">Thử lại</button>'; $('the').querySelector('button').onclick = () => { s.dong(true); motMinh(ngay); }; }
    }
    async function khoe(kq, bac, diem, trung, ngay, nut) {
        const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, x = c.getContext('2d'); await document.fonts.load('900 84px "Phudu"', bac).catch(() => {});
        const nen = x.createLinearGradient(0, 0, 0, H); nen.addColorStop(0, '#a30d16'); nen.addColorStop(1, '#4a040a'); x.fillStyle = nen; x.fillRect(0, 0, W, H); x.strokeStyle = '#ffcf6a'; x.lineWidth = 6; x.strokeRect(28, 28, W - 56, H - 56); x.textAlign = 'center'; x.fillStyle = '#ffe08a'; x.font = '900 84px Phudu'; x.fillText(bac.toUpperCase(), W / 2, 150); x.fillStyle = '#fff3cf'; x.font = '600 38px "Be Vietnam Pro"'; x.fillText(`Dê Lộc đoán ra ${trung}/${SO} tranh, ${vn(diem)} điểm`, W / 2, 214);
        const nho2 = document.createElement('canvas'); nho2.width = nho2.height = 300; const y2 = nho2.getContext('2d'); kq.forEach((k, j) => { const X = 66 + j % 3 * 324, Y = 262 + Math.floor(j / 3) * 440; veTranh(y2, k.tranh, 300); x.fillStyle = '#fffdf6'; x.beginPath(); x.roundRect(X - 6, Y - 6, 312, 412, 22); x.fill(); x.drawImage(nho2, X, Y); x.fillStyle = '#5a0a10'; x.font = '700 32px "Be Vietnam Pro"'; x.fillText(k.x, X + 150, Y + 346, 290); x.fillStyle = k.trung ? '#0a7a45' : '#a8202a'; x.font = '600 24px "Be Vietnam Pro"'; x.fillText(k.trung ? 'Đoán ra' : k.tuong ? `Dê tưởng ${k.tuong}` : 'Bó tay', X + 150, Y + 384, 290); });
        x.fillStyle = '#ffe08a'; x.font = '900 54px Phudu'; x.fillText('VẼ ĐOÁN TẾT', W / 2, 1218); x.fillStyle = '#fff3cf'; x.font = '600 32px "Be Vietnam Pro"'; x.fillText(location.host || 'lixi-may-man.web.app', W / 2, 1272);
        const url = B.link({ hoi: 'vedoan' }), chu = `${ngay ? 'Sáu tranh hôm nay' : 'Vẽ đoán Tết'}: ${kq.map(k => k.trung ? '🟩' : '🟥').join('')} ${vn(diem)} điểm. Tới lượt bạn.`;
        const blob = await new Promise(r => c.toBlob(r, 'image/png')), tep = blob && new File([blob], 've-doan-tet.png', { type: 'image/png' });
        try { if (tep && navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep], text: chu + '\n' + url }); return; } } catch (error) { if (error.name === 'AbortError') return; }
        kit.savePng(c, 've-doan-tet.png'); nut.textContent = 'Đã lưu tranh về máy';
    }

    // ---------- Vẽ cho cả bàn đoán ----------
    let ban = null, veGhe = null, vanChoi = null;
    const xungPha = () => V.pha(ban.data, B.bayGio()), dangVe = () => { const p = ban && !ban.data.van?.m && xungPha(); return p && p.p !== 'cho' && p.p !== 'het' && p.ngoi.length > 1; };
    // Tam sao thất bản chỉ tải khi có người vào bàn vẽ, trang chủ khỏi nặng thêm.
    let dangNap = null;
    const napTS = () => dangNap ||= new Promise((xong, hong) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'tamsao.css?v=gia1'; const s = document.createElement('script'); s.src = 'tamsao.js?v=de1'; s.async = false; const s2_ = document.createElement('script'); s2_.src = 'thive.js?v=de1'; s2_.async = false; const s3 = document.createElement('script'); s3.src = 'degia.js?v=de1'; s3.async = false; s3.onload = xong; s.onerror = s2_.onerror = s3.onerror = () => { dangNap = null; s.remove(); s2_.remove(); s3.remove(); l.remove(); hong(new Error('Chưa tải được trò. Kiểm tra mạng rồi thử lại.')); }; document.head.append(l, s, s2_, s3); });
    let lanMo = 0;
    function moVan() {
        const b = ban, r = b.data.van.r, lan = ++lanMo, kieu = b.data.van.m; // không ghi kiểu là đoán tranh
        // Mở màn ở khung hình sau: cú bấm "Bắt đầu" kịp hiện phản hồi trước, máy yếu không đứng hình.
        const mo = () => dan(() => { if (lan !== lanMo || ban !== b || vanChoi || b.data.van.r !== r) return; if (!kieu) { vaoVan(); return; } vanChoi = kieuMan(kieu).vao({ muc: MAU, ban: b, dan, giay, bangMau, ganDo, veTranh, net, moSan, dongHo, gio, keu, mung, nhac, mau: MAUGHE, ve: () => ban && choBan(document.getElementById('hoi-stage')), vanNua: () => batDau(), dong: () => { vanChoi = null; } }); vanChoi.r = r; });
        if (kieu) napTS().then(mo, e => App.showToast(e.message, 'error')); else mo();
    }
    function vaoVan() {
        const b = ban, v = b.data.van, me = b.ghe; let g, lap = 0, dong = false, cu = '', tu = '', daChon = 0, roiLuc = 0, tuK = 0, daXem = {}, cong = {}, deLuc = 0, k0 = 0, nhacMuc = -1, daRa = [], guiCuoi = 0;
        // Sổ điểm của ván nằm trên bàn: rời ván giữa chừng rồi "Vào ván đang vẽ" không mất điểm, cũng không được cộng hai lần.
        const so = b.so?.r === v.r ? b.so : (b.so = { r: v.r, diem: 0, trung: 0, daTinh: new Set(), luot: [] }); if (so.trung) { tu = so.tu; tuK = so.trung; }
        const p0 = V.pha(b.data, B.bayGio()); b.trangThai({ r: v.r, s: Math.min(999999, so.diem), o: 1, h: p0.p === 've' ? p0.k : 0, x: 0 });
        const s = moSan(`<header class="ve-tren"><button class="gop-nho" data-v="thoat" aria-label="Rời ván">✕</button><div class="ve-de" data-v="de"></div>${dongHo}<button class="gop-nho" data-v="tieng" aria-label="Âm thanh">♪</button></header><ul class="ve-hang" data-v="hang"></ul>
            <div class="ve-to"><canvas data-v="ve" aria-label="Tranh đang vẽ"></canvas><div class="ve-the" data-v="the"></div></div>${bangMau(false).replace('data-v="do"', 'data-v="do" hidden')}
            <div class="ve-duoi" data-v="duoi"><ol class="ve-loi" data-v="loi" aria-live="polite"></ol><form data-v="form"><input class="input-field" data-v="doan" maxlength="40" autocomplete="off" autocapitalize="off" autocorrect="off" enterkeyhint="send" placeholder="Đoán đi, không cần bỏ dấu" aria-label="Câu đoán"><button class="btn btn-gold">Đoán</button></form></div>`, () => thoat(),
            () => pNay && pNay.p !== 'het' ? { cau: 'Cả bàn đang chơi dở. Rời ván hả?' } : null);
        const { $ } = s; let pNay = null, macDinh;
        const thoat = () => { if (vanChoi !== api) return; b.trangThai({ o: 3 }); s.dong(); ban && choBan(document.getElementById('hoi-stage')); };
        s.bo = () => { dong = true; clearInterval(lap); g?.bo(); vanChoi = null; };
        const ten = i => i === b.ghe ? 'Bạn' : b.data.ghe?.[i]?.n || 'Ai đó', loi = (html, lop = '') => { const o = $('loi'), li = document.createElement('li'); li.className = lop; li.innerHTML = html; o.append(li); while (o.children.length > 30) o.firstChild.remove(); o.scrollTop = 1e6; };
        const the = html => { const t = $('the'); t.hidden = !html; if (html) t.innerHTML = html; };
        // so.luot: điểm của mình theo từng lượt, để cuối ván biết điểm từ đâu ra
        const themDiem = (n, k) => { if (so.daTinh.has(k)) return; so.daTinh.add(k); so.diem += n; so.luot.push([tu, n]); b.trangThai({ s: Math.min(999999, so.diem) }); };
        function hang() { const p = pNay, ds = Object.entries(b.data.ghe || {}).filter(([, q]) => q.r === v.r && q.o === 1).sort((a, c) => c[1].s - a[1].s); $('hang').innerHTML = ds.map(([i, q]) => `<li class="${p?.g === Number(i) ? 've' : ''} ${p?.trung?.[i] ? 'trung' : ''}" style="--m:${MAUGHE[i]}"><i>${p?.g === Number(i) ? '✎' : esc([...q.n][0].toUpperCase())}</i><b>${Number(i) === b.ghe ? 'Bạn' : esc(q.n)}</b><span>${vn(q.s)}</span></li>`).join(''); }
        const o_ = p => { const phan = p.qua / 1000 / p.tong, mo2 = phan > .72 ? 2 : phan > .45 ? 1 : 0; let dem = 0; return `<span class="ve-o" aria-label="${p.d.split(' ').length} tiếng">${(tuK === p.k && tu ? tu : p.d.split(' ').map(n => '_'.repeat(Number(n) || 1)).join(' ')).split(' ').map(t => `<i>${[...t].map(c => { const hien = tuK === p.k && tu && (dem === 0 && mo2 > 0 || dem === 3 && mo2 > 1); dem++; return `<u>${hien ? esc(c) : ''}</u>`; }).join('')}</i>`).join('')}</span>`; };
        async function moDe(tuChon, p) { if (daChon === p.k) return; daChon = p.k; tu = tuChon; tuK = p.k; daRa.push(tu); the('<b>Chuẩn bị bút…</b>'); try { const h = await V.maHoa(`${b.ma}:${p.k}`, tu); await b.moLuot(p.k, h, V.goiY(tu), V.giayDe(b.data.van.t || V.T, V.muc(tu))); if (p.k % 100) b.xoaNet(p.k - 1); } catch { daChon = 0; tuK = 0; } }
        async function timTu(p) { for (const t of V.DE.flat()) { if (await V.maHoa(`${b.ma}:${p.k}`, t[0]) === p.h) { if (!daRa.includes(t[0])) daRa.push(t[0]); if (k0 === p.k && !dong) { tu = t[0]; tuK = p.k; } return; } } }
        function doiPha(p) { // chỉ chạy khi sang pha mới
            const toi = p.g === b.ghe; s.nen.dataset.p = p.p; s.nen.classList.toggle('toi', toi && p.p === 've'); $('do').hidden = !(toi && p.p === 've'); $('duoi').classList.toggle('xem', toi);
            if (p.p === 'mo') { the(`<b>Vào tiệc vẽ!</b><span>${p.n} lượt, đề càng khó càng được thêm giờ. Cả bàn đoán ra là qua lượt liền.</span>`); keu('chieng'); nhac('hoi'); }
            else if (p.p === 'chon') {
                g.moi(); $('de').innerHTML = `<span>Lượt ${p.i + 1}/${p.n}</span>`; $('de')._d = ''; $('form').hidden = true;
                if (toi) { const ba = V.baTu(Math.random, daRa, b.data.van.k === 1), thuong = t => `${['Dễ', 'Vừa', 'Khó, thưởng thêm', 'Rất khó, thưởng thêm'][V.muc(t)]} · ${V.giayDe(b.data.van.t || V.T, V.muc(t))} giây`; the(`<span>Tới lượt bạn vẽ. Chọn một:</span><div class="ve-ba">${ba.map((t, i) => `<button class="btn ${i === 1 ? 'btn-gold' : ''}" data-t="${i}">${esc(t)}<small>${thuong(t)}</small></button>`).join('')}</div>`); $('the').querySelectorAll('[data-t]').forEach(x => { x.onclick = () => moDe(ba[x.dataset.t], p); }); $('the').tu = ba; keu('be'); try { navigator.vibrate?.(60); } catch { /* máy không rung */ } }
                else the(`<b>${esc(ten(p.g))} đang chọn đề</b><span>Chuẩn bị đoán nha</span>`);
            } else if (p.p === 've') {
                k0 = p.k; guiCuoi = 0; g.moi(); macDinh(); the(''); $('loi').innerHTML = ''; daXem = Object.fromEntries(Object.entries(b.data.doan || {}).map(([i, q]) => [i, q.n])); cong = {}; keu('trongcon'); deLuc = performance.now() + 9000;
                if (toi) { $('form').hidden = true; if (tuK !== p.k) timTu(p); } else { if (tuK !== p.k) tu = ''; timTu(p); b.ngheNet(p.k, (i, t) => { if (!dong && k0 === p.k) g.nhan(t); }); $('form').hidden = so.trung === p.k; $('doan').disabled = false; $('doan').value = ''; if (!matchMedia('(pointer:coarse)').matches) $('doan').focus({ preventScroll: true }); loi(`${esc(ten(p.g))} vẽ, bạn đoán.`, 'nhe'); }
            } else if (p.p === 'lo') {
                g.gui(); const so = Object.keys(p.trung).length, x = tuK === p.k ? tu : ''; $('form').hidden = true; $('doan').blur(); if (toi && so) themDiem(so * 25 + V.muc(x) * 10, p.k);
                the(`<span>Đáp án</span><b>${esc(x) || 'Bí mật'}</b><span>${so ? `${so} người đoán ra` : toi ? 'Không ai đoán ra. Nghệ thuật khó hiểu mà.' : 'Không ai đoán ra. Tại người vẽ hết.'}</span>`); keu(so ? 'win' : 'thua');
            } else if (p.p === 'het') ketThuc();
            if (p.p === 'lo' || p.p === 'chon') nhac('', 0);
        }
        function nhip() {
            if (dong || !g) return; const nay = B.bayGio(), l = b.data.luot, r2 = b.data.ghe || {}; if (l && typeof l.b !== 'number') return; roiLuc = l && r2[l.g]?.r === v.r && r2[l.g]?.o === 1 ? 0 : roiLuc || nay;
            const p = pNay = V.pha(b.data, nay, roiLuc); if (p.p === 'cho') return; const ma = `${p.p}:${p.k ?? ''}:${p.p === 'chon' ? p.g : ''}`; if (ma !== cu) { cu = ma; doiPha(p); hang(); if (dong) return; }
            if (p.p === 'chon') { gio($('gio'), p.con, 15); if (p.g === b.ghe && p.con < 2500 && daChon !== p.k && $('the').tu) moDe($('the').tu[0], p); }
            else if (p.p === 've') {
                gio($('gio'), p.con, p.tong); const m = p.con < 15000 ? 3 : p.con < p.tong * 500 ? 2 : 1; if (m !== nhacMuc) nhac('', nhacMuc = m); const de = p.g === b.ghe ? `<span>Bạn vẽ</span><b>${esc(tu)}</b>` : so.trung === p.k ? `<span>Bạn đoán ra</span><b>${esc(tu)}</b>` : o_(p); if ($('de').innerHTML !== de && $('de')._d !== de) { $('de').innerHTML = de; $('de')._d = de; }
                if (p.g !== b.ghe && performance.now() > deLuc && V.san && g.tranh.net.length) { deLuc = performance.now() + 11000; V.doan(g.tranh.net).then(kq => { if (dong || pNay?.p !== 've' || pNay.k !== p.k || so.trung === p.k || tuK !== p.k) return; const d = kq.find(q => q[1] > .12 && V.chuan(q[0]) !== V.chuan(tu) && !V.gan(q[0], tu || 'x')); if (d) loi(`<b>Dê Lộc</b> ${esc(cau(lung, d[0]))}`, 'de'); }); }
            } else if (p.con) gio($('gio'), p.con, 7);
        }
        $('form').onsubmit = async e => {
            e.preventDefault(); const o = $('doan'), t = B.tenSach2(o.value), p = pNay; if (!t || p?.p !== 've' || p.g === b.ghe || so.trung === p.k) return; o.value = '';
            if (await V.maHoa(`${b.ma}:${p.k}`, t) === p.h) { so.trung = p.k; tu = so.tu = V.chuan(t); tuK = p.k; const n = V.diemDoan(p.b, B.bayGio(), p.tong); b.trung(p.k); themDiem(n, p.k); $('doan').disabled = true; $('doan').blur(); loi(`Đúng rồi! +${n} điểm`, 'dung'); mung(2, $('de')); keu('dung'); $('form').hidden = true; return; }
            if (tuK === p.k && V.gan(t, tu)) { loi(`<b>${esc(t)}</b> gần đúng rồi, ráng chút!`, 'gan'); keu('hat'); return; }
            b.doan(p.k, t); if (tuK === p.k && V.chungChu(t, tu)) { loi(`<b>${esc(t)}</b> đúng được một chữ rồi đó!`, 'gan'); keu('hat'); return; } loi(`Bạn đoán “<b>${esc(t)}</b>” · thử lại`); keu('nac');
        };
        function doi(phan) {
            if (phan === 'doan') for (const [i, q] of Object.entries(b.data.doan || {})) { if (daXem[i] === q.n) continue; daXem[i] = q.n; if (Number(i) !== b.ghe && q.k === k0 && pNay?.p === 've') { loi(`<b style="color:${MAUGHE[i]}">${esc(ten(i))}</b> ${esc(q.t)}`); keu('hat', { vol: .5 }); } }
            if (phan === 'trung' && pNay?.p === 've') for (const i of Object.keys(b.data.trung?.[k0] || {})) if (!cong[i]) { cong[i] = 1; if (Number(i) !== b.ghe) { loi(`${esc(ten(i))} đoán ra rồi!`, 'dung'); keu('xu'); if (pNay.g === b.ghe) no($('ve'), 'sao'); } }
            nhip(); if (phan === 'ghe' || phan === 'trung') hang();
            const cho = s.nen.querySelector('.ve-ket [data-v=cho]'); if (cho && phan === 'ghe') choVan(cho);
        }
        function ketThuc() {
            clearInterval(lap); const ds = Object.entries(b.data.ghe || {}).filter(([, q]) => q.r === v.r).map(([i, q]) => [Number(i), Number(i) === b.ghe ? { ...q, s: so.diem } : q]).sort((a, c) => c[1].s - a[1].s), h = document.createElement('div'), nhat = ds[0]?.[0] === b.ghe, hang = ds.findIndex(([i]) => i === b.ghe); h.className = 'gop-ket ve-ket'; if (b.chu() === b.ghe && k0) b.xoaNet(k0); kit.earn(nhat ? 40 : 15);
            h.innerHTML = `<div class="khung"><h2>${ds.length < 2 ? 'Cả bàn về hết rồi' : hang >= 0 && so.diem === ds[0][1].s && ds[1][1].s === so.diem ? 'Đồng hạng nhất!' : nhat ? 'Bạn về nhất!' : hang > 0 ? `Bạn về ${['nhì', 'ba', 'tư', 'năm', 'sáu', 'bảy', 'tám'][hang - 1]} · kém ${vn(ds[0][1].s - so.diem)} điểm` : `${esc(ds[0][1].n)} về nhất`}</h2><ol class="gop-hang">${ds.map(([i, q]) => `<li class="${i === b.ghe ? 'toi' : ''}"><i class="chay-cham" style="--m:${MAUGHE[i]}"></i><b>${esc(ten(i))}</b><i>${vn(q.s)}</i></li>`).join('')}</ol>${so.luot.length ? `<details${hang >= 0 && ds.length > 1 && Math.abs(ds[0][1].s - ds[1][1].s) <= 10 ? ' open' : ''}><summary>Điểm của bạn từng lượt</summary><ul>${so.luot.map(([x, n]) => `<li>${esc(x || 'Lượt vẽ')}: +${vn(n)}</li>`).join('')}</ul></details>` : ''}<div class="gop-nut"><div data-v="cho"></div><button class="text-button" data-v="ra">Về bàn</button></div></div>`;
            s.nen.append(h); mung(nhat ? 4 : 2, h.querySelector('h2')); h.querySelector('[data-v=ra]').onclick = thoat; choVan(h.querySelector('[data-v=cho]')); h.querySelector('button').focus({ preventScroll: true });
        }
        // Hết ván: khách bấm "Sẵn sàng" (ghi vào mục x của ghế), chủ bàn thấy được mấy người rồi mới mở ván nữa.
        function choVan(o) {
            const dau = v.r % 9 + 1, ghe = b.data.ghe || {}, chu = b.chu(), laChu = chu === b.ghe, khach = Object.entries(ghe).filter(([i, q]) => Number(i) !== chu && q.r === v.r && q.o === 1), du = khach.filter(([, q]) => q.x === dau).length, roi = ghe[b.ghe]?.x === dau, k = `${laChu}:${du}/${khach.length}:${roi}:${chu}`;
            if (o.dataset.k === k) return;
            o.dataset.k = k;
            o.innerHTML = laChu ? `<button class="btn btn-gold btn-lg" data-v="nua">Ván nữa</button>${khach.length ? `<p>Sẵn sàng ${du}/${khach.length}</p>` : ''}` : roi ? `<p>Đã sẵn sàng. Đợi ${esc(ten(chu))} mở ván.</p>` : '<button class="btn btn-gold btn-lg" data-v="san">Sẵn sàng ván nữa</button>';
            const n = o.querySelector('[data-v=nua]'); if (n) n.onclick = () => { n.disabled = true; batDau().catch(() => { n.disabled = false; App.showToast('Chờ vài giây rồi bấm lại nhé.', 'error'); }); };
            const t = o.querySelector('[data-v=san]'); if (t) t.onclick = () => { t.disabled = true; b.trangThai({ x: dau }); };
        }
        const api = { doi, r: v.r, dong: () => s.dong(true), get pha() { return pNay; }, get g() { return g; }, get tu() { return tu; }, get diem() { return so.diem; }, moDe }; vanChoi = api; hang();
        // Khung đầu hiện ngay; tờ giấy và nhịp ván vào ở khung sau, máy yếu không đứng hình.
        dan(() => { if (dong) return; g = giay($('ve'), { duoc: () => pNay?.p === 've' && pNay.g === b.ghe, tin: t => { if (pNay && pNay.k === k0) b.guiNet(k0, guiCuoi++, t); } }); macDinh = ganDo($('do'), g); dan(() => { if (dong) return; V.tai().catch(() => {}); lap = setInterval(nhip, 200); nhip(); }); });
        return api;
    }
    const nhip = () => V.NHIP[nho.nhip] ? nho.nhip : 'vua';
    const CHE = { doan: ['Đoán tranh', 'Một người vẽ, cả bàn đua đoán.'], ts: ['Tam sao', 'Tam sao thất bản: nghĩ một thứ, chuyền nhau vẽ rồi đoán. Từ ba người.'], thi: ['Thi vẽ', 'Cả bàn vẽ cùng một đề, rồi bầu bức khoái nhất. Từ ba người.'], gia: ['Dê giả', 'Một người không biết từ. Cả bàn vẽ chung, mỗi lượt một nét, rồi bắt cho ra. Từ ba người.'] }, kieuMan = m => m === 'thi' ? ThiVe : m === 'gia' ? DeGia : TamSao, che = () => CHE[nho.che] ? nho.che : 'doan';
    const batDau = () => { const t = V.NHIP[nhip()][1]; const k = nho.de === 'kho'; return che() !== 'doan' ? napTS().then(() => kieuMan(che()).batDau(ban, t, k)) : ban.batDau({ n: V.soLuot(Object.keys(ban.data.ghe || {}).length), t, ...(k && { k: 1 }) }); };
    const HD = { doan: 'doantranh', ts: 'tamsao', thi: 'thive', gia: 'degia' }; // tên trang cách chơi bằng hình của từng kiểu
    // Chủ bàn chọn kiểu chơi và nhịp chơi ngay trên nút Bắt đầu; chỉ chủ bàn thấy.
    function chonNhip(stage, nutBatDau) {
        const h = document.createElement('div'); h.className = 've-nhip';
        h.innerHTML = `<p>Kiểu chơi</p><div class="ve-kieu ve-che" role="group" aria-label="Kiểu chơi">${Object.entries(CHE).map(([k, [ten]]) => `<button type="button" data-che="${k}" aria-pressed="${k === che()}">${ten}</button>`).join('')}</div><small data-che-mo>${CHE[che()][1]}</small><button type="button" class="hd-ve-nut" data-hd-mo="${HD[che()]}"><i aria-hidden="true">?</i> Xem cách chơi bằng hình</button><p>Đề vẽ</p><div class="ve-kieu ve-de-kho" role="group" aria-label="Đề vẽ">${[['de', 'Dễ vẽ', 'đồ vật, con vật'], ['kho', 'Khó', 'thêm việc, cảnh']].map(([k, ten, mo]) => `<button type="button" data-de="${k}" aria-pressed="${(nho.de === 'kho') === (k === 'kho')}">${ten}<small>${mo}</small></button>`).join('')}</div><div data-gio ${che() === 'gia' ? 'hidden' : ''}><p>Giờ vẽ mỗi lượt</p><div class="ve-kieu" role="group" aria-label="Giờ vẽ mỗi lượt">${Object.entries(V.NHIP).map(([k, [ten, s]]) => `<button type="button" data-nhip="${k}" aria-pressed="${k === nhip()}">${ten}<small>${s} giây</small></button>`).join('')}</div></div>`;
        h.querySelectorAll('[data-nhip]').forEach(x => { x.onclick = () => { nho.nhip = x.dataset.nhip; luu(); keu('nac'); h.querySelectorAll('[data-nhip]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); }; });
        h.querySelectorAll('[data-de]').forEach(x => { x.onclick = () => { nho.de = x.dataset.de; luu(); keu('nac'); h.querySelectorAll('[data-de]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); }; });
        nutBatDau.before(h); const hien = () => { h.hidden = !ban || ban.chu() !== ban.ghe || !!dangVe(); if (h.hidden || che() === 'doan' || Object.keys(ban.data.ghe || {}).length >= 3) return; nutBatDau.disabled = true; const cho = stage.querySelector('[data-b=cho]'); if (cho) cho.textContent = 'Kiểu này cần từ ba người. Gửi link rủ thêm đi.'; };
        h.querySelectorAll('[data-che]').forEach(x => { x.onclick = () => { nho.che = x.dataset.che; luu(); keu('nac'); h.querySelectorAll('[data-che]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); h.querySelector('[data-che-mo]').textContent = CHE[che()][1]; h.querySelector('[data-hd-mo]').dataset.hdMo = HD[che()]; h.querySelector('[data-gio]').hidden = che() === 'gia'; if (che() !== 'doan') napTS().catch(() => {}); veGhe?.(); }; });
        return hien;
    }
    function choBan(stage) {
        const vaoLuon = dangVe(); veGhe = B.phongCho(stage, ban, { hoi: 'vedoan', tieuDe: 'Vẽ đoán Tết', moi: ma => `Vào bàn vẽ ${ma} với ${nho.ten || 'mình'}. Vẽ xấu càng vui.`, anh: MAUGHE.map((_, i) => mat(['cool', 'vui', 'nghi', 'soc'][i % 4])), nut: 'Bắt đầu vẽ', dangBan: () => false, batDau, roi: () => { roiBan(); sanh(stage); } }); kit.onLeave(roiBan);
        const veCu = veGhe, anHien = chonNhip(stage, stage.querySelector('[data-b=batdau]')); veGhe = () => { veCu(); anHien(); }; anHien();
        const nutVao = lam => { const n = document.createElement('button'); n.className = 'btn btn-gold btn-lg btn-block'; n.textContent = 'Vào ván đang vẽ'; n.onclick = lam; const cu = stage.querySelector('[data-b=batdau]'); cu.after(n); cu.style.display = 'none'; };
        if (vaoLuon) nutVao(() => { if (dangVe()) s2(); else choBan(stage); });
        const v = ban.data.van, b = ban;
        if (v?.m) db.ref(`choiBan/${b.ma}/chuyen/${v.r}/buoc/s`).get().then(x => { const o = stage.querySelector('[data-b=batdau]'); if (ban === b && !vanChoi && o && x.exists() && x.val() < (v.m === 'thi' ? 8 : v.m === 'gia' ? v.n * 2 + 1 : v.n)) nutVao(s2); }, () => {});
    }
    function vaoBan(b) { ban = b; b.r = b.data.van?.r || 0; b.khiDoi = doi; b.khiMat = matBan; napTS().catch(() => {}); }
    Moi.them('vedoan', { ten: () => nho.ten, async vao(ma, ten, con) { // khách tới từ thẻ mời
        const b = await B.vaoBan(ma, 've', ten); if (!con()) { b.roi(); return; }
        nho.ten = ten; luu(); vaoBan(b); Hoi.open('vedoan');
    } });
    const s2 = () => { ban.r = ban.data.van.r; moVan(); };
    function roiBan() { if (ban && !vanChoi) { const b = ban; ban = null; b.roi(); } }
    function matBan() { const b = ban; ban = null; vanChoi?.dong(); b?.roi(); App.showToast('Bàn đã dọn hoặc mạng rớt. Mở bàn khác nhé.', 'error'); if (document.getElementById('screen-hoi').classList.contains('active')) Hoi.open('vedoan'); }
    function doi(phan) {
        if (!ban) return; const v = ban.data.van; if (phan === 'van' && v && v.r > ban.r && typeof v.b === 'number') { ban.r = v.r; vanChoi?.dong(); moVan(); return; }
        if (vanChoi) vanChoi.doi(phan); else if (phan === 'ghe') veGhe?.();
    }

    // ---------- Sạp ----------
    const bia = '<img class="chay-bia" src="art/3d/ve-bia.webp?v=ve1" width="960" height="720" alt="Dê Lộc đeo kính nheo mắt đoán bức tranh con cua nguệch ngoạc">';
    function sanh(stage) {
        if (ban) { choBan(stage); return; } const n = nho.ngay.d === kit.today() ? nho.ngay : null, co = V.LOP.filter(x => nho.so[x]).length;
        stage.innerHTML = `<div class="gop-sanh"><section class="gop-chinh">${bia}<div><h2>Bạn vẽ, Dê đoán</h2><div class="ve-kieu" role="group" aria-label="Kiểu chơi">${Object.entries(KIEU).map(([k, v]) => `<button data-kieu="${k}" aria-pressed="${k === (KIEU[nho.kieu] ? nho.kieu : 'ky')}">${v.ten}</button>`).join('')}</div><p data-s="mo">${(KIEU[nho.kieu] || KIEU.ky).mo}</p><button class="btn btn-gold btn-lg" data-s="ve">Vẽ sáu tranh</button><p class="gop-kyluc">${nho.cao ? `Kỷ lục của bạn ${vn(nho.cao)} điểm` : 'Vẽ xấu cũng được, Dê không chê. Chê nhẹ thôi.'}</p></div></section>
            <section class="khung"><h2>Sáu tranh hôm nay</h2><p>Hôm nay cả nước vẽ chung sáu đề này. Mỗi ngày một lần, khoe điểm vào nhóm nhà.</p><p class="gop-kyluc">${n ? `Hôm nay bạn được ${vn(n.diem)} điểm, Dê đoán ra ${n.trung}/${SO}.` : 'Bạn chưa vẽ hôm nay.'}</p><button class="btn btn-gold btn-block" data-s="ngay" ${n ? 'disabled' : ''}>${n ? 'Mai có đề mới' : 'Vẽ đề hôm nay'}</button></section>
            <section class="khung ve-truc"><h2>Vẽ cho cả nhà đoán</h2><p>Mỗi người một điện thoại, tối đa tám người. Đua đoán tranh, hoặc chơi tam sao thất bản: viết một câu rồi chuyền nhau vẽ.</p>${B.khungBan({ ten: () => nho.ten })}</section>
            <section class="khung ve-so"><h2>Sổ 100 hình</h2><p>Dê đoán ra hình nào thì tranh của bạn được dán vào sổ. Đã có <b>${co}/100</b>.</p><div class="ve-thanh"><i style="width:${co}%"></i></div><button class="btn btn-block" data-s="so">Mở sổ coi</button><div class="ve-dan" data-s="dan" hidden></div></section>
            <p class="ve-nguon">Dê Lộc học nhìn tranh từ bộ dữ liệu <a href="https://github.com/googlecreativelab/quickdraw-dataset" target="_blank" rel="noopener">Quick, Draw!</a> của Google (giấy phép CC BY 4.0). Tranh vẽ một mình không rời khỏi máy bạn. Tranh ở bàn chung chỉ gửi cho người trong bàn.</p></div>`;
        const $ = s => stage.querySelector(`[data-s=${s}]`); $('ve').onclick = () => motMinh(); $('ngay').onclick = () => motMinh(true);
        stage.querySelectorAll('[data-kieu]').forEach(b => { b.onclick = () => { nho.kieu = b.dataset.kieu; luu(); keu('nac'); stage.querySelectorAll('[data-kieu]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); $('mo').textContent = KIEU[nho.kieu].mo; }; });
        $('so').onclick = e => { const d = $('dan'); d.hidden = !d.hidden; e.currentTarget.textContent = d.hidden ? 'Mở sổ coi' : 'Gấp sổ lại'; keu('lat'); if (d.hidden || d.children.length) return; d.innerHTML = V.LOP.map((x, i) => `<figure class="${nho.so[x] ? 'co' : ''}">${nho.so[x] ? `<canvas width="120" height="120" data-j="${i}"></canvas>` : '<span>?</span>'}<figcaption>${esc(x)}</figcaption></figure>`).join(''); d.querySelectorAll('canvas').forEach(c => { const luu2 = nho.so[V.LOP[c.dataset.j]], t = { net: [], giay: 0 }; if (typeof luu2 === 'string') V.ap(t, luu2); veTranh(c.getContext('2d'), t, 120); }); };
        B.gan(stage.querySelector('.ve-truc'), { tro: 've', ten: () => nho.ten, luuTen: ten => { nho.ten = ten; luu(); }, vao: b => { vaoBan(b); choBan(stage); } });
        kit.onLeave(roiBan);
    }
    Hoi.add('vedoan', 'Vẽ đoán Tết', sanh, () => `<div class="chay-bien"><button data-hoi="vedoan">${bia}<span><strong>Vẽ đoán Tết</strong><em>Trò mới. Bạn vẽ, Dê Lộc đoán bậy, cả nhà cười.</em></span></button></div>`);
    return { motMinh, get san() { return san; }, get ban() { return ban; }, get van() { return vanChoi; } };
})();
