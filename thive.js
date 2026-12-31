// Thi vẽ bầu chọn: cả bàn vẽ cùng một đề, treo tranh giấu tên, bầu tranh khoái nhất. Ba vòng.
// Dùng chung bàn, sổ chuyền (chuyen/{ván}) và luật qua bước với tamsao.js; bước s: s%3 = 0 vẽ, 1 bầu, 2 coi kết quả.
const ThiVe = (() => {
    // Đề thường: một đồ vật, con vật, món ăn. Đề Khó (chủ bàn chọn) mới dùng cả câu chuyện.
    const DE = ('nồi bánh chưng|cây mai|con dê|bao lì xì|mâm ngũ quả|xe máy|cá chép|heo đất|đèn lồng|quả dưa hấu|pháo hoa|con rồng|bình hoa|ấm trà|nón lá|áo dài|con gà trống|đầu lân|cây quất|hộp mứt|'
        + 'ngôi nhà|con mèo|bánh tét|con trâu|cái quạt|tô phở|cây kem|xe đạp|chiếc thuyền|con cá|cành đào|ông mặt trời|con voi|cái trống|chiếc ô tô|con bướm|bông sen|quả dứa|máy bay|con cua').split('|');
    const CAU = ('Ông Táo đi trễ|Con dê diện đồ Tết|Nồi bánh chưng khổng lồ|Cái mặt lúc nhận lì xì|Cái mặt khi bị hỏi bao giờ cưới|Con mèo phá mâm cỗ|Cây mai đẹp nhất xóm|Bà Nội múa lân|Heo đất đòi nghỉ việc|'
        + 'Chợ hoa ngày ba mươi|Pháo hoa đêm giao thừa|Con rồng chúc Tết|Ông đồ bí chữ|Mâm ngũ quả lạ đời|Xe máy chở cả cái Tết|Em bé diện áo dài|Con gà gáy sai giờ|Bữa cơm tất niên|Dọn nhà đón Tết|'
        + 'Con chuột nhà giàu|Lì xì to nhất thế giới|Ông nội hát karaoke|Kẹt xe về quê|Con cá chép tập bay|Con trâu du xuân|Cây quất biết đi|Ván bầu cua cháy túi|Người tuyết ăn Tết|Dê Lộc xông đất|'
        + 'Cái bụng sau ba ngày Tết|Mẹ đi chợ Tết|Con khỉ bán dưa|Chị Hai chụp hình du xuân|Hộp mứt chỉ còn mứt gừng|Con voi mặc áo mới|Thằng Tí đốt pháo|Cả nhà chen một tấm hình|Ngôi nhà mơ ước năm mới').split('|');
    const VONG = 3, CUOI = VONG * 3 - 1, BAU = 40, KQ = 30;

    // ---------- Luật (không đụng giao diện, chạy được bằng node) ----------
    const phaCua = s => ['ve', 'bau', 'kq'][s % 3], vongCua = s => Math.floor(s / 3), giayBuoc = (s, t) => [t, BAU, KQ][s % 3];
    const deCua = (hat, k, kho) => { const ds = kho ? CAU : DE; return ds[(hat % ds.length + k * 13) % ds.length]; };
    /** Số phiếu của từng tranh ở vòng k: {chỗ: phiếu}. Phiếu cho chính mình hay cho chỗ không có tranh thì bỏ. */
    function demPhieu(d, k) {
        const phieu = {}; for (const [p, c] of Object.entries(d.bai?.[k * 3] || {})) if (c) phieu[p] = 0;
        for (const [q, c] of Object.entries(d.bai?.[k * 3 + 1] || {})) { const p = String(c || '').slice(1); if (p !== q && p in phieu) phieu[p]++; }
        return phieu;
    }
    /** Mỗi phiếu 100 điểm, tranh nhiều phiếu nhất vòng được thêm 50. */
    function tinhDiem(d, soVong) {
        const diem = {}; for (const p of Object.keys(d.ng || {})) diem[p] = 0;
        for (let k = 0; k < soVong; k++) { const ph = demPhieu(d, k), nhat = Math.max(0, ...Object.values(ph)); for (const [p, n] of Object.entries(ph)) diem[p] = (diem[p] || 0) + n * 100 + (nhat && n === nhat ? 50 : 0); }
        return diem;
    }
    /** Treo tranh theo thứ tự xáo giống nhau ở mọi máy, để khỏi đoán ra ai vẽ theo chỗ ngồi. */
    const thuTu = (ds, hat, k) => { const bam = p => { let h = 2166136261; for (const c of `${hat}:${k}:${p}`) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }; return [...ds].sort((a, c) => bam(a) - bam(c)); };

    async function batDau(ban, t, kho) { await TamSao.batDau(ban, t, kho, 'thi'); }

    // ---------- Màn chơi ----------
    function vao(o) {
        const { ban: b, keu, veTranh } = o, B = ChoiBan, esc = B.esc, v = b.data.van, r = v.r, kho = v.k === 1, t = Math.round((v.t || 150) * (kho ? 1.5 : 1)), ref = db.ref(`choiBan/${b.ma}/chuyen/${r}`);
        let d = {}, dong = false, lap = 0, khoa = '', daNop = new Set(), henQua = 0, moCu = false, daCx = {}, g = null, macDinh = null, chon = null, daKeu = -1;
        const s = o.moSan(`<header class="ve-tren"><button class="gop-nho" data-v="thoat" aria-label="Rời ván">✕</button><div class="ve-de" data-v="de"></div>${o.dongHo}<button class="gop-nho" data-v="tieng" aria-label="Âm thanh">♪</button></header>
            <ul class="ve-hang ts-hang thi-hang" data-v="hang"></ul><p class="ts-cau" data-v="cau" hidden></p><div class="ve-to"><canvas data-v="ve" aria-label="Tờ giấy"></canvas><div class="ve-the" data-v="the"></div></div>${o.bangMau(false).replace('data-v="do"', 'data-v="do" hidden')}
            <div class="ts-so" data-v="so" hidden></div><div class="ts-duoi" data-v="duoi"></div>`, () => thoat(), () => d.buoc && d.buoc.s < CUOI && toi() >= 0 ? { cau: 'Cuộc thi đang dở. Rời ván hả?' } : null);
        const { $ } = s, toi = () => TamSao.choCua(d.ng, b.uid), laChu = () => b.chu() === b.ghe;
        const tenThat = p => d.ng?.[p]?.n || 'Ai đó', ten = p => d.ng?.[p]?.u === b.uid ? 'Bạn' : tenThat(p);
        const thoat = () => { b.trangThai({ o: 3 }); api.dong(); o.ve(); };
        const the = html => { const x = $('the'); x.hidden = !html; if (html) x.innerHTML = html; };
        const nop = async (buoc, noiDung) => {
            const p = toi(); if (p < 0 || daNop.has(buoc) || !noiDung) return; daNop.add(buoc); khoa = '';
            try { await ref.child(`bai/${buoc}/${p}`).set(noiDung); } catch { if (!d.bai?.[buoc]?.[p]) { daNop.delete(buoc); khoa = ''; App.showToast('Chưa gửi được, thử bấm lại nhé.', 'error'); } }
        };
        function hang() {
            const buoc = d.buoc?.s ?? 0, kq = phaCua(buoc) === 'kq', diem = tinhDiem(d, vongCua(buoc) + (kq ? 1 : 0)), ds = Object.entries(d.ng || {});
            $('hang').classList.toggle('dong', ds.length > 5); $('hang').innerHTML = ds.map(([p, q], i) => { const xong = !kq && d.bai?.[buoc]?.[p]; return `<li class="${xong ? 'trung' : ''}${TamSao.coMat(b.data.ghe, q.u, r) ? '' : ' vang'}" style="--m:${o.mau[i % 8]}"><i>${xong ? '✓' : esc([...q.n][0].toUpperCase())}</i><b>${q.u === b.uid ? 'Bạn' : esc(q.n)}</b><span>${diem[p] || 0}</span></li>`; }).join('');
        }
        // Treo tranh: mỗi khung hình vẽ một bức, máy yếu không khựng.
        function treo(o2, ds) {
            let i = 0; const ke = () => { if (dong || i >= ds.length) return; const [canvas, c] = ds[i++]; if (canvas.isConnected) veTranh(canvas.getContext('2d'), TamSao.moTranh(c), canvas.width); requestAnimationFrame(ke); }; requestAnimationFrame(ke);
        }
        const tranhVong = k => thuTu(Object.keys(d.bai?.[k * 3] || {}).filter(p => d.bai[k * 3][p]), v.s, k);

        function manVe(buoc, p) {
            const k = vongCua(buoc), xong = p >= 0 && (daNop.has(buoc) || !!d.bai?.[buoc]?.[p]);
            $('so').hidden = true; $('ve').parentNode.hidden = false; $('do').hidden = true; $('cau').hidden = false; $('cau').textContent = deCua(v.s, k, kho);
            $('de').innerHTML = `<span>Vòng ${k + 1}/${VONG}</span><b>${p < 0 ? 'Đợi nha' : xong ? 'Nộp rồi!' : 'Vẽ nha'}</b>`;
            if (p < 0 || xong) { g.moi(); the(`<b>${p < 0 ? 'Đợi ván sau nha' : 'Đã nộp tranh'}</b><span>${p < 0 ? 'Bàn đang thi dở. Ván sau bạn vào thi chung.' : 'Đợi cả nhà vẽ xong là treo tranh liền.'}</span>`); $('duoi').innerHTML = ''; return; }
            g.moi(); macDinh(); the(''); $('do').hidden = false;
            $('duoi').innerHTML = '<button class="btn btn-gold btn-lg btn-block" data-v="xong" disabled>Vẽ xong, nộp tranh</button>';
            $('duoi').querySelector('button').onclick = () => { const c = TamSao.goiTranh(g.tranh); if (c) { keu('giay'); nop(buoc, c); } };
        }
        function manBau(buoc, p) {
            const k = vongCua(buoc), ds = tranhVong(k), daBau = p >= 0 ? d.bai?.[buoc]?.[p] : '', xong = p >= 0 && (daNop.has(buoc) || !!daBau), duoc = ds.filter(q => q !== String(p));
            if (daBau) chon = daBau.slice(1);
            $('so').hidden = false; $('ve').parentNode.hidden = true; $('do').hidden = true; $('cau').hidden = false; $('cau').textContent = deCua(v.s, k, kho);
            $('de').innerHTML = `<span>Vòng ${k + 1}/${VONG}</span><b>${p < 0 ? 'Cả nhà đang bầu' : xong ? 'Bầu rồi!' : 'Bầu tranh'}</b>`;
            let ul = $('so').querySelector('.thi-phong');
            if (!ul || ul.dataset.k !== `bau${k}` || Number(ul.dataset.n) !== ds.length) {
                $('so').innerHTML = ds.length ? `<ul class="thi-phong" data-k="bau${k}" data-n="${ds.length}">${ds.map((q, i) => `<li><button type="button" data-p="${q}" aria-label="Tranh số ${i + 1}" aria-pressed="false"><canvas width="360" height="360"></canvas><span></span></button></li>`).join('')}</ul>` : '<p class="thi-trong">Vòng này chưa ai kịp vẽ.</p>';
                ul = $('so').querySelector('.thi-phong'); if (ul) treo(o, ds.map((q, i) => [ul.children[i].querySelector('canvas'), d.bai[k * 3][q]]));
                ul?.querySelectorAll('button').forEach(x => { x.onclick = () => { if (x.disabled) return; chon = x.dataset.p; keu('nac'); danhDau(); }; });
            }
            const danhDau = () => {
                const roi = p >= 0 && daNop.has(buoc) || !!d.bai?.[buoc]?.[p];
                ul?.querySelectorAll('button').forEach((x, i) => { const cua = x.dataset.p === String(p); x.disabled = p < 0 || cua || roi; x.classList.toggle('minh', cua); x.setAttribute('aria-pressed', String(x.dataset.p === chon)); x.querySelector('span').textContent = cua ? 'Tranh của bạn' : x.dataset.p === chon ? (roi ? 'Phiếu của bạn' : 'Đang chọn') : `Tranh ${i + 1}`; });
                const nut = $('duoi').querySelector('[data-v=bau]'); if (nut) nut.disabled = chon === null || !duoc.includes(chon);
            };
            $('duoi').innerHTML = p < 0 ? '' : xong ? '<p>Đợi cả nhà bầu xong.</p>' : '<button class="btn btn-gold btn-lg btn-block" data-v="bau" disabled>Bầu tranh này</button>';
            const nut = $('duoi').querySelector('[data-v=bau]'); if (nut) nut.onclick = () => { keu('giay'); nop(buoc, 't' + chon); };
            danhDau();
            if (p >= 0 && !xong && !duoc.length) nop(buoc, 't-'); // không có tranh nào để bầu thì khỏi bắt cả nhà đợi
        }
        function manKq(buoc) {
            const k = vongCua(buoc), phieu = demPhieu(d, k), ds = Object.keys(phieu).sort((a, c) => phieu[c] - phieu[a]), nhat = Math.max(0, ...Object.values(phieu)), dan = ds.filter(p => nhat && phieu[p] === nhat), cuoi = buoc >= CUOI;
            $('so').hidden = false; $('ve').parentNode.hidden = true; $('do').hidden = true; $('cau').hidden = false; $('cau').textContent = deCua(v.s, k, kho);
            $('de').innerHTML = `<span>Vòng ${k + 1}/${VONG}</span><b>${cuoi ? 'Chung cuộc' : 'Kết quả'}</b>`;
            const loi = !ds.length ? 'Vòng này trắng tay, vòng sau vẽ lẹ nha.' : !dan.length ? 'Không ai bầu hết trơn. Dê bầu cho cả làng.' : dan.length > 1 ? `Hoà rồi, ${dan.map(ten).join(' với ')} đều đỉnh.` : `${ten(dan[0])} ăn đậm nhất vòng này.`;
            const diem = tinhDiem(d, k + 1), bang = Object.keys(diem).sort((a, c) => diem[c] - diem[a]), quan = bang.filter(p => diem[p] === diem[bang[0]]);
            const binh = !cuoi ? loi : !diem[bang[0]] ? 'Cả bàn hoà không điểm. Ván này Dê ăn hết mứt.' : quan.length > 1 ? `${quan.map(ten).join(' với ')} đồng giải nhất. Chia lì xì đi!` : `Giải nhất phòng tranh: ${ten(quan[0])}. Vỗ tay!`;
            $('so').innerHTML = `${cuoi ? `<ol class="thi-bang">${bang.map((p, i) => `<li class="${diem[p] === diem[bang[0]] ? 'dau' : ''}"><i>${diem[p] === diem[bang[0]] ? '🏆' : i + 1}</i><b>${esc(ten(p))}</b><span>${diem[p]} điểm</span></li>`).join('')}</ol>` : ''}
                <div class="thi-de"><img src="art/3d/dau-vui.webp?v=net1" alt="Dê Lộc" width="44" height="44"><p>${esc(binh)}</p></div>
                <ul class="thi-phong">${ds.map(p => `<li class="${dan.includes(p) ? 'dau' : ''}"><figure><canvas width="360" height="360"></canvas><figcaption><b>${esc(ten(p))}</b><span>${phieu[p]} phiếu</span></figcaption></figure></li>`).join('')}</ul>`;
            const canvas = $('so').querySelectorAll('canvas'); treo(o, ds.map((p, i) => [canvas[i], d.bai[k * 3][p]]));
            $('so').scrollTop = 0;
            $('duoi').innerHTML = `<div class="ts-cx" role="group" aria-label="Thả cảm xúc">${TamSao.CX.map(([e, ten2], i) => `<button type="button" data-cx="${i}" aria-label="${ten2}">${e}</button>`).join('')}</div>${cuoi ? '<div data-v="cho"></div><div class="thi-hai"><button type="button" class="btn" data-v="luu">Lưu ảnh</button><button type="button" class="btn" data-v="ra">Về bàn</button></div>' : laChu() ? '<button class="btn btn-gold btn-lg btn-block" data-v="tiep">Vòng kế</button>' : `<p>Đợi ${esc(b.data.ghe?.[b.chu()]?.n || 'chủ bàn')} mở vòng kế.</p>`}`;
            $('duoi').querySelectorAll('[data-cx]').forEach(x => { x.onclick = () => { ref.child('cx/' + b.ghe).set({ e: Number(x.dataset.cx), n: (daCx[b.ghe]?.n || 0) + 1, b: k }).catch(() => {}); }; });
            const tiep = $('duoi').querySelector('[data-v=tiep]'); if (tiep) tiep.onclick = () => { tiep.disabled = true; quaBuocKe(buoc); };
            if (cuoi) { $('duoi').querySelector('[data-v=ra]').onclick = thoat; $('duoi').querySelector('[data-v=luu]').onclick = e => luu(e.currentTarget); choVan(); }
        }
        const quaBuocKe = buoc => ref.child('buoc').set({ s: buoc + 1, b: firebase.database.ServerValue.TIMESTAMP }).catch(() => {});

        /** Ảnh phòng tranh: tranh thắng mỗi vòng và bảng điểm, để gửi cho cả nhà. */
        async function luu(nut) {
            await document.fonts.load('900 60px "Phudu"', 'Phòng tranh').catch(() => {});
            const thang = []; for (let k = 0; k < VONG; k++) { const ph = demPhieu(d, k), p = thuTu(Object.keys(ph), v.s, k).sort((a, c) => ph[c] - ph[a])[0]; if (p !== undefined) thang.push({ k, p, c: d.bai[k * 3][p], n: ph[p] }); }
            const diem = tinhDiem(d, VONG), bang = Object.keys(diem).sort((a, c) => diem[c] - diem[a]), W = 900, c = document.createElement('canvas'), x = c.getContext('2d');
            c.width = W; c.height = 200 + thang.length * 684 + bang.length * 56 + 130;
            const nen = x.createLinearGradient(0, 0, 0, c.height); nen.addColorStop(0, '#a30d16'); nen.addColorStop(1, '#4a040a'); x.fillStyle = nen; x.fillRect(0, 0, W, c.height); x.strokeStyle = '#ffcf6a'; x.lineWidth = 6; x.strokeRect(22, 22, W - 44, c.height - 44);
            x.textAlign = 'center'; x.fillStyle = '#ffe08a'; x.font = '900 60px Phudu'; x.fillText('PHÒNG TRANH TẾT', W / 2, 114); x.fillStyle = '#fff3cf'; x.font = '600 30px "Be Vietnam Pro"'; x.fillText('Tranh được bầu nhiều nhất mỗi vòng', W / 2, 162);
            let y = 200; const hinh = document.createElement('canvas'); hinh.width = hinh.height = 520;
            for (const q of thang) {
                x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(150, y, W - 300, 660, 24); x.fill(); veTranh(hinh.getContext('2d'), TamSao.moTranh(q.c), 520); x.drawImage(hinh, (W - 520) / 2, y + 30);
                x.fillStyle = '#4a0a10'; x.font = '700 32px "Be Vietnam Pro"'; x.fillText(deCua(v.s, q.k, kho), W / 2, y + 596, W - 340); x.fillStyle = '#8a5230'; x.font = '600 28px "Be Vietnam Pro"'; x.fillText(`${tenThat(q.p)} vẽ, ${q.n} phiếu`, W / 2, y + 638); y += 684;
            }
            x.font = '700 34px "Be Vietnam Pro"'; bang.forEach((p, i) => { x.fillStyle = i ? '#fff3cf' : '#ffe08a'; x.fillText(`${i + 1}. ${tenThat(p)}: ${diem[p]} điểm`, W / 2, y + 40 + i * 56); });
            x.fillStyle = '#ffe08a'; x.font = '600 30px "Be Vietnam Pro"'; x.fillText(location.host || 'lixi-may-man.web.app', W / 2, c.height - 52);
            const blob = await new Promise(rs => c.toBlob(rs, 'image/png')), tep = blob && new File([blob], 'phong-tranh-tet.png', { type: 'image/png' });
            try { if (tep && navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep], text: 'Phòng tranh Tết nhà mình nè.' }); return; } } catch (error) { if (error.name === 'AbortError') return; }
            Hoi.kit.savePng(c, 'phong-tranh-tet.png'); nut.textContent = 'Đã lưu về máy';
        }
        // Khách bấm "Sẵn sàng" (mục x của ghế), chủ bàn thấy được mấy người rồi mới mở ván nữa.
        function choVan() {
            const x = $('duoi').querySelector('[data-v=cho]'); if (!x) return;
            const dau = r % 9 + 1, ghe = b.data.ghe || {}, chu = b.chu(), khach = Object.entries(ghe).filter(([i, q]) => Number(i) !== chu && q.r === r && q.o === 1), du = khach.filter(([, q]) => q.x === dau).length, roi = ghe[b.ghe]?.x === dau, k = `${laChu()}:${du}/${khach.length}:${roi}`;
            if (x.dataset.k === k) return; x.dataset.k = k;
            x.innerHTML = laChu() ? `<button type="button" class="btn btn-gold btn-lg btn-block">Ván nữa</button>${khach.length ? `<p>Sẵn sàng ${du}/${khach.length}</p>` : ''}` : roi ? `<p>Đã sẵn sàng. Đợi ${esc(ghe[chu]?.n || 'chủ bàn')} mở ván.</p>` : '<button type="button" class="btn btn-gold btn-lg btn-block">Sẵn sàng ván nữa</button>';
            const n = x.querySelector('button'); if (n) n.onclick = () => { n.disabled = true; if (!laChu()) { b.trangThai({ x: dau }); return; } o.vanNua().catch(() => { n.disabled = false; App.showToast('Chưa mở được ván mới. Đợi vài giây rồi bấm lại nhé.', 'error'); }); };
        }
        function bay(e) {
            const x = document.createElement('span'); x.className = 'ts-bay'; x.textContent = TamSao.CX[e]?.[0] || ''; x.style.left = 10 + Math.random() * 75 + '%'; s.nen.append(x); setTimeout(() => x.remove(), 1800);
        }

        function nhip() {
            if (dong || !d.buoc || !d.ng) return; const buoc = d.buoc.s, pha = phaCua(buoc), now = B.bayGio(), p = toi();
            const xong = p >= 0 && pha !== 'kq' && (daNop.has(buoc) || !!d.bai?.[buoc]?.[p]);
            // Lúc bầu, tranh nộp muộn vẫn được treo thêm; lúc coi kết quả, quyền chủ bàn đổi thì đổi nút.
            const k = `${buoc}:${xong}:${p}:${pha === 'bau' ? tranhVong(vongCua(buoc)).length : pha === 'kq' ? laChu() + ':' + Object.values(demPhieu(d, vongCua(buoc))).join() : ''}`;
            if (k !== khoa) {
                khoa = k; s.nen.dataset.p = pha === 've' ? 'ts' : 'so';
                if (daKeu !== buoc) { daKeu = buoc; chon = null; if (pha === 've') { keu('trongcon'); o.nhac('hoi'); try { navigator.vibrate?.(60); } catch { /* máy không rung */ } } else if (pha === 'bau') keu('chieng'); else { keu('win'); if (buoc >= CUOI) { o.nhac('', 0); o.mung(2, $('de')); } } }
                if (pha === 've') manVe(buoc, p); else if (pha === 'bau') manBau(buoc, p); else manKq(buoc);
                hang();
            }
            $('gio').hidden = buoc >= CUOI; if (buoc >= CUOI) return;
            const tong = giayBuoc(buoc, t), con = typeof d.buoc.b === 'number' ? d.buoc.b + tong * 1000 - now : tong * 1000; o.gio($('gio'), con, tong);
            // Hết giờ vẽ: có gì nộp nấy, tờ trắng thì thôi.
            if (pha === 've' && p >= 0 && !xong && con <= 0) nop(buoc, TamSao.goiTranh(g.tranh));
            // Ai cũng đẩy được sang bước kế; chủ bàn đẩy trước, máy khác đợi thêm một nhịp phòng chủ bàn rớt mạng.
            if (!TamSao.quaBuoc(d, b.data.ghe, r, t, now, tong)) henQua = 0; else if (!henQua) henQua = now + (laChu() ? 500 : 2000 + Math.random() * 800);
            else if (now >= henQua) { henQua = now + 3000; quaBuocKe(buoc); }
        }
        const nghe = snap => {
            if (dong) return; d = snap.val() || {};
            for (const [i, q] of Object.entries(d.cx || {})) { const cu = daCx[i]; daCx[i] = q; if (cu === undefined && !moCu) continue; if (cu?.n !== q.n) { bay(q.e); keu('hat', { vol: .5 }); } }
            moCu = true; hang(); nhip();
        };
        const api = {
            r, get tranh() { return g?.tranh; }, get buoc() { return d.buoc?.s; }, get cho() { return toi(); },
            doi(phan) { if (phan === 'ghe' && d.ng) { hang(); choVan(); nhip(); } },
            dong() { if (dong) return; dong = true; clearInterval(lap); ref.off('value', nghe); g?.bo(); s.dong(true); o.dong?.(); }
        };
        s.bo = () => api.dong();
        b.trangThai({ r, o: 1, s: 0, h: 0 }); the('<b>Thi vẽ bầu chọn!</b><span>Cả nhà vẽ cùng một đề, rồi bầu bức khoái nhất.</span>');
        // Dựng màn qua vài khung hình, máy yếu không đứng hình.
        o.dan(() => {
            if (dong) return;
            g = o.giay($('ve'), { duoc: () => !dong && !!d.buoc && phaCua(d.buoc.s) === 've' && toi() >= 0 && !daNop.has(d.buoc.s), sua: () => { const x = $('duoi').querySelector('[data-v=xong]'); if (x) x.disabled = !g.tranh.net.length; } }); macDinh = o.ganDo($('do'), g);
            o.dan(() => { if (dong) return; ref.on('value', nghe); lap = setInterval(nhip, 250); });
        });
        return api;
    }
    return { DE, CAU, VONG, CUOI, BAU, KQ, phaCua, vongCua, giayBuoc, deCua, demPhieu, tinhDiem, thuTu, batDau, vao };
})();
if (typeof module !== 'undefined') module.exports = ThiVe;
