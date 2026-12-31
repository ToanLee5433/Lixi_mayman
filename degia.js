// Dê giả: cả bàn biết một từ, riêng một người (Dê giả) chỉ biết chủ đề. Vẽ chung một tờ, mỗi lượt một nét,
// hai vòng rồi bầu xem ai là Dê giả. Bị bắt mà đoán trúng từ thì Dê giả vẫn thắng.
// Dùng chung bàn và sổ chuyền (chuyen/{ván}) với tamsao.js. N người: bước 0..2N-1 là các nét, 2N bầu, 2N+1 đoán từ, sau đó coi kết quả.
const DeGia = (() => {
    const CHU_DE = {
        'Món ăn': 'bánh chưng|bánh tét|tô phở|bánh mì|quả trứng|xúc xích|cây kem|bánh kem|ly trà|kẹo mút',
        'Con vật': 'con dê|con gà|con heo|con trâu|con mèo|con rồng|con voi|con khỉ|con cá|con cua|con rắn|con ngựa',
        'Đồ trong nhà': 'cái quạt|nồi cơm điện|tủ lạnh|đồng hồ|cái chổi|bình hoa|đôi đũa|cái ghế|cái giường|ấm trà|cái thang|đèn lồng',
        'Đồ ngày Tết': 'bao lì xì|cây mai|cành đào|đèn lồng|nón lá|mâm ngũ quả|pháo hoa|câu đối|cây nêu|đầu lân|hộp mứt|cây quất',
        'Hoa trái': 'hoa mai|hoa đào|dưa hấu|quả quất|nải chuối|quả dứa|quả bưởi|quả xoài|chùm nho|hoa sen|quả dừa|quả táo',
        'Đi lại': 'xe đạp|xe máy|ô tô|xe buýt|máy bay|tàu hoả|thuyền buồm|xích lô|trực thăng|khinh khí cầu'
    };
    // Chỉ có khi chủ bàn chọn đề Khó.
    const CHU_DE_KHO = { ...CHU_DE, 'Việc làm ngày Tết': 'múa lân|gói bánh|đếm tiền|kéo co|đánh đu|câu cá|nhảy dây|hát karaoke|quét nhà|rửa chén' };
    const NET = 45, BAU = 45, DOAN = 25, VONG = 2;
    const MUC = [1, 4, 5, 6, 2, 7, 8, 0]; // mỗi người một màu mực (chỉ số trong bảng màu chung), để soi được ai vẽ nét nào

    // ---------- Luật (không đụng giao diện, chạy được bằng node) ----------
    const bam = c => { let h = 2166136261; for (const x of String(c)) h = Math.imul(h ^ x.codePointAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
    /** Đề của ván, mọi máy tính giống nhau từ số ngẫu nhiên của ván. */
    function deCua(hat, n, kho) {
        const bo = kho ? CHU_DE_KHO : CHU_DE, ten = Object.keys(bo)[bam(hat + ':chu-de') % Object.keys(bo).length], ds = bo[ten].split('|'), tu = ds[bam(hat + ':tu') % ds.length];
        const xep = a => [...a].sort((x, y) => bam(hat + ':' + x) - bam(hat + ':' + y));
        return { chuDe: ten, tu, gia: bam(hat + ':de-gia') % n, chon: xep([tu, ...xep(ds.filter(x => x !== tu)).slice(0, 5)]) };
    }
    function demPhieu(d, n) {
        const ph = Array(n).fill(0); for (let p = 0; p < n; p++) { const c = d.bai?.[2 * n]?.[p], q = Number(String(c || '').slice(1)); if (c && c !== 't-' && q !== p && q >= 0 && q < n) ph[q]++; }
        return ph;
    }
    /** Bị bắt khi nhiều phiếu nhất và không hoà với ai. */
    const biBat = (ph, gia) => ph[gia] > 0 && ph.every((x, p) => p === gia || x < ph[gia]);
    function pha(d, n, s, gia) { return s < VONG * n ? 've' : s === VONG * n ? 'bau' : s === VONG * n + 1 && biBat(demPhieu(d, n), gia) ? 'doan' : 'kq'; }

    async function batDau(ban, t, kho) { await TamSao.batDau(ban, t, kho, 'gia'); }

    // ---------- Màn chơi ----------
    function vao(o) {
        const { ban: b, keu, veTranh } = o, B = ChoiBan, esc = B.esc, v = b.data.van, r = v.r, N = v.n, ref = db.ref(`choiBan/${b.ma}/chuyen/${r}`), de = deCua(v.s, N, v.k === 1);
        let d = {}, dong = false, lap = 0, khoa = '', daNop = new Set(), henQua = 0, g = null, chon = null, daKeu = -1, soNet = 0, chay = 0;
        const s = o.moSan(`<header class="ve-tren"><button class="gop-nho" data-v="thoat" aria-label="Rời ván">✕</button><div class="ve-de" data-v="de"></div>${o.dongHo}<button class="gop-nho" data-v="tieng" aria-label="Âm thanh">♪</button></header>
            <ul class="ve-hang ts-hang gia-hang" data-v="hang"></ul><button type="button" class="gia-vai" data-v="vai"></button><div class="ve-to"><canvas data-v="ve" aria-label="Tờ giấy chung"></canvas><div class="ve-the" data-v="the"></div></div>
            <div class="ts-duoi" data-v="duoi"></div>`, () => thoat(), () => d.buoc && d.buoc.s <= VONG * N && toi() >= 0 ? { cau: 'Cả bàn đang chơi dở. Rời ván hả?' } : null);
        const { $ } = s, toi = () => TamSao.choCua(d.ng, b.uid), laChu = () => b.chu() === b.ghe;
        const ten = p => d.ng?.[p]?.u === b.uid ? 'Bạn' : d.ng?.[p]?.n || 'Ai đó', tenThat = p => d.ng?.[p]?.n || 'Ai đó', mauCua = p => o.muc[MUC[p % MUC.length]];
        const thoat = () => { b.trangThai({ o: 3 }); api.dong(); o.ve(); };
        const the = html => { const x = $('the'); x.hidden = !html; if (html) x.innerHTML = html; };
        const nop = async (buoc, noiDung) => {
            const p = toi(); if (p < 0 || daNop.has(buoc) || !noiDung) return; daNop.add(buoc); khoa = '';
            try { await ref.child(`bai/${buoc}/${p}`).set(noiDung); } catch { if (!d.bai?.[buoc]?.[p]) { daNop.delete(buoc); khoa = ''; App.showToast('Chưa gửi được, thử bấm lại nhé.', 'error'); } }
        };

        // Vai của mình chỉ hiện khi đang giữ ngón tay, để người ngồi cạnh không liếc được.
        let giu = false;
        function veVai() {
            const x = $('vai'), p = toi(), lo = d.buoc && pha(d, N, d.buoc.s, de.gia) === 'kq';
            x.innerHTML = lo ? `<small>Chủ đề: ${esc(de.chuDe)}</small><b>Từ là “${esc(de.tu)}”</b>`
                : `<small>Chủ đề: ${esc(de.chuDe)}</small><b>${p < 0 ? 'Bạn đang coi ké' : !giu ? '👆 Giữ để xem vai của bạn' : p === de.gia ? 'Bạn là Dê giả! Giả bộ biết đi.' : 'Từ: ' + esc(de.tu)}</b>`;
            x.classList.toggle('lo', giu && p >= 0 && !lo);
        }
        const xem = co => () => { giu = co; veVai(); };
        $('vai').onpointerdown = xem(true); $('vai').onpointerup = $('vai').onpointercancel = $('vai').onpointerleave = xem(false);
        $('vai').onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') xem(true)(); }; $('vai').onkeyup = $('vai').onblur = xem(false); $('vai').oncontextmenu = e => e.preventDefault();

        /** Các nét đã chốt trước bước `den`, theo đúng thứ tự vẽ. */
        const cacNet = den => { const ds = []; for (let i = 0; i < Math.min(den, VONG * N); i++) { const c = d.bai?.[i]?.[i % N]; if (c && c[0] === 'v') ds.push(...TamSao.moTranh(c).net.map(n => ({ ...n, m: MUC[(i % N) % MUC.length] }))); } return ds; };
        // Nét người khác mới chốt thì chạy ra từ từ cho cả bàn kịp soi.
        function treoTranh(ds) {
            const moi = ds.length > soNet && ds.length - soNet === 1; soNet = ds.length; cancelAnimationFrame(chay);
            if (!moi || matchMedia('(prefers-reduced-motion:reduce)').matches) { g.tranh.net = ds; g.lai(); return; }
            const n = ds.at(-1), x = $('ve').getContext('2d'), bd = performance.now(); let da = 1; g.tranh.net = ds.slice(0, -1); g.lai(); g.tranh.net = ds;
            const khung = now => { if (dong) return; const den = Math.max(1, Math.ceil(n.p.length * Math.min(1, (now - bd) / 700))); if (den > da) { o.net(x, { ...n, p: n.p.slice(0, den) }, $('ve').width, Math.max(1, da - 1)); da = den; } if (den < n.p.length) chay = requestAnimationFrame(khung); };
            chay = requestAnimationFrame(khung);
        }
        function hang() {
            const buoc = d.buoc?.s ?? 0, ph = d.buoc ? pha(d, N, buoc, de.gia) : 've', dangVe = ph === 've' ? buoc % N : -1;
            $('hang').classList.toggle('dong', N > 5);
            $('hang').innerHTML = Object.entries(d.ng || {}).map(([p, q]) => { const i = Number(p), xong = ph === 'bau' && d.bai?.[buoc]?.[p]; return `<li class="${i === dangVe ? 've' : ''}${xong ? ' trung' : ''}${TamSao.coMat(b.data.ghe, q.u, r) ? '' : ' vang'}" style="--m:${mauCua(i)}"><i>${xong ? '✓' : ph === 'kq' && i === de.gia ? '!' : esc([...q.n][0].toUpperCase())}</i><b>${ph === 'kq' && i === de.gia ? '🐐 ' : ''}${q.u === b.uid ? 'Bạn' : esc(q.n)}</b></li>`; }).join('');
        }
        const nutHai = (a, b2) => `<div class="thi-hai">${a}${b2}</div>`;
        function manVe(buoc, p) {
            const ve = buoc % N, cuaToi = p === ve && !daNop.has(buoc) && !d.bai?.[buoc]?.[p];
            $('de').innerHTML = `<span>Vòng ${Math.floor(buoc / N) + 1}/${VONG} · một nét</span><b>${cuaToi ? 'Tới bạn!' : esc(ten(ve)) + ' vẽ'}</b>`;
            treoTranh(cacNet(buoc)); the('');
            if (buoc === 0 && p >= 0 && !cuaToi) the(`<b>Dê giả!</b><span>Giữ dải vàng phía trên để xem vai. Rồi mỗi người vẽ đúng một nét lên tờ chung.</span>`);
            if (cuaToi) { g.but.m = MUC[p % MUC.length]; g.but.c = 1; $('duoi').innerHTML = `<p>Vẽ đúng một nét, đủ để phe mình nhận ra, đừng để Dê giả đoán được từ.</p>${nutHai('<button type="button" class="btn" data-v="lai" disabled>Vẽ lại</button>', '<button type="button" class="btn btn-gold" data-v="chot" disabled>Chốt nét</button>')}`; }
            else $('duoi').innerHTML = `<p>${p < 0 ? 'Bạn vào sau, ván sau vẽ chung nhé.' : 'Coi kỹ nét này, lát còn bầu.'}</p>`;
            const lai = $('duoi').querySelector('[data-v=lai]'), chot = $('duoi').querySelector('[data-v=chot]');
            if (lai) { lai.onclick = () => { if (g.tranh.net.length > soNet) { g.lui(); lai.disabled = chot.disabled = true; } }; chot.onclick = () => { const n = g.tranh.net[soNet]; if (n) { keu('giay'); nop(buoc, TamSao.goiTranh({ giay: 0, net: [n] })); } }; }
        }
        const conNet = () => { const x = $('duoi').querySelector('[data-v=chot]'); if (x) x.disabled = $('duoi').querySelector('[data-v=lai]').disabled = g.tranh.net.length <= soNet; };
        function manBau(buoc, p) {
            const daBau = p >= 0 ? d.bai?.[buoc]?.[p] : '', xong = daNop.has(buoc) || !!daBau; if (daBau) chon = Number(daBau.slice(1));
            $('de').innerHTML = `<span>Bầu</span><b>${xong ? 'Bầu rồi!' : 'Bắt Dê giả!'}</b>`; the(''); treoTranh(cacNet(VONG * N));
            $('duoi').innerHTML = `<div class="gia-bau" role="group" aria-label="Chọn người bạn nghi">${Object.keys(d.ng).map(Number).map(i => `<button type="button" data-p="${i}" style="--m:${mauCua(i)}" aria-pressed="${chon === i}" ${i === p || p < 0 || xong ? 'disabled' : ''}><i></i>${i === p ? 'Bạn' : esc(tenThat(i))}</button>`).join('')}</div>${p < 0 ? '' : xong ? '<p>Đợi cả nhà bầu xong.</p>' : `<button type="button" class="btn btn-gold btn-lg btn-block" data-v="bau" ${chon === null ? 'disabled' : ''}>Bầu là Dê giả</button>`}`;
            const nut = $('duoi').querySelector('[data-v=bau]');
            $('duoi').querySelectorAll('[data-p]').forEach(x => { x.onclick = () => { chon = Number(x.dataset.p); keu('nac'); $('duoi').querySelectorAll('[data-p]').forEach(y => y.setAttribute('aria-pressed', String(y === x))); if (nut) nut.disabled = false; }; });
            if (nut) nut.onclick = () => { keu('giay'); nop(buoc, 't' + chon); };
        }
        function manDoan(buoc, p) {
            const laGia = p === de.gia;
            $('de').innerHTML = `<span>Lộ mặt rồi!</span><b>${laGia ? 'Đoán từ gỡ lại' : esc(tenThat(de.gia)) + ' đang đoán'}</b>`; the(''); treoTranh(cacNet(VONG * N));
            $('duoi').innerHTML = `<p>${laGia ? 'Bạn bị bắt rồi. Đoán trúng từ thì vẫn thắng.' : esc(tenThat(de.gia)) + ' là Dê giả! Nếu đoán trúng từ thì vẫn thắng.'}</p>${laGia ? `<div class="gia-doan" role="group" aria-label="Đoán từ">${de.chon.map((t, i) => `<button type="button" class="btn" data-t="${i}">${esc(t)}</button>`).join('')}</div>` : ''}`;
            $('duoi').querySelectorAll('[data-t]').forEach(x => { x.onclick = () => { keu('giay'); $('duoi').querySelectorAll('[data-t]').forEach(y => { y.disabled = true; }); nop(buoc, 't' + x.dataset.t); }; });
        }
        const ketQua = () => {
            const ph = demPhieu(d, N), bat = biBat(ph, de.gia), c = d.bai?.[VONG * N + 1]?.[de.gia], doan = c ? de.chon[Number(c.slice(1))] : '';
            return { ph, bat, doan, giaThang: !bat || doan === de.tu };
        };
        function manKq() {
            const k = ketQua(), gia = tenThat(de.gia), p = toi();
            $('de').innerHTML = `<span>Hết ván</span><b>${k.giaThang ? 'Dê giả thắng!' : 'Cả bàn thắng!'}</b>`; the(''); treoTranh(cacNet(VONG * N));
            const vi = !k.bat ? `${gia} là Dê giả mà thoát được. Diễn quá đạt.` : k.doan === de.tu ? `Bắt được ${gia}, nhưng ${gia} đoán trúng “${de.tu}”.` : `Bắt đúng ${gia}${k.doan ? `, đoán “${k.doan}” trật lất` : ' rồi'}. Mắt cả nhà tinh thiệt.`;
            const phieu = Object.keys(d.ng).map(Number).filter(i => k.ph[i]).sort((a, c2) => k.ph[c2] - k.ph[a]).map(i => `${tenThat(i)} ${k.ph[i]}`).join(', ');
            $('duoi').innerHTML = `<div class="thi-de"><img src="art/3d/dau-vui.webp?v=net1" alt="Dê Lộc" width="44" height="44"><p>${esc(vi)}<small>${phieu ? 'Phiếu: ' + esc(phieu) : 'Không ai bầu.'}</small></p></div><div data-v="cho"></div>${nutHai('<button type="button" class="btn" data-v="luu">Lưu ảnh</button>', '<button type="button" class="btn" data-v="ra">Về bàn</button>')}`;
            $('duoi').querySelector('[data-v=ra]').onclick = thoat; $('duoi').querySelector('[data-v=luu]').onclick = e => luu(e.currentTarget); choVan();
        }
        /** Ảnh tờ vẽ chung kèm đáp án, để gửi cho cả nhà. */
        async function luu(nut) {
            await document.fonts.load('900 60px "Phudu"', 'Dê giả').catch(() => {});
            const k = ketQua(), W = 900, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = 1180;
            const nen = x.createLinearGradient(0, 0, 0, c.height); nen.addColorStop(0, '#a30d16'); nen.addColorStop(1, '#4a040a'); x.fillStyle = nen; x.fillRect(0, 0, W, c.height); x.strokeStyle = '#ffcf6a'; x.lineWidth = 6; x.strokeRect(22, 22, W - 44, c.height - 44);
            x.textAlign = 'center'; x.fillStyle = '#ffe08a'; x.font = '900 60px Phudu'; x.fillText('DÊ GIẢ', W / 2, 114); x.fillStyle = '#fff3cf'; x.font = '600 32px "Be Vietnam Pro"'; x.fillText(`Từ: ${de.tu} (${de.chuDe.toLowerCase()})`, W / 2, 164);
            const hinh = document.createElement('canvas'); hinh.width = hinh.height = 760; veTranh(hinh.getContext('2d'), { giay: 0, net: cacNet(VONG * N) }, 760); x.drawImage(hinh, 70, 200);
            x.font = '700 34px "Be Vietnam Pro"'; x.fillText(`Dê giả là ${tenThat(de.gia)}. ${k.giaThang ? 'Dê giả thắng!' : 'Cả bàn thắng!'}`, W / 2, 1024, W - 100);
            const ds = Object.keys(d.ng).map(Number); x.font = '600 28px "Be Vietnam Pro"'; const o2 = (W - 120) / Math.min(4, ds.length);
            ds.forEach((i, j) => { const X = 60 + o2 * (j % 4 + .5), Y = 1074 + Math.floor(j / 4) * 40; x.fillStyle = mauCua(i) === '#2b1512' ? '#fff3cf' : mauCua(i); x.beginPath(); x.arc(X - Math.min(o2 / 2 - 20, x.measureText(tenThat(i)).width / 2 + 16), Y - 9, 10, 0, 7); x.fill(); x.fillStyle = '#fff3cf'; x.fillText(tenThat(i), X, Y, o2 - 48); });
            const blob = await new Promise(rs => c.toBlob(rs, 'image/png')), tep = blob && new File([blob], 'de-gia-tet.png', { type: 'image/png' });
            try { if (tep && navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep], text: 'Ván Dê giả nhà mình nè.' }); return; } } catch (error) { if (error.name === 'AbortError') return; }
            Hoi.kit.savePng(c, 'de-gia-tet.png'); nut.textContent = 'Đã lưu về máy';
        }
        // Khách bấm "Sẵn sàng" (mục x của ghế), chủ bàn thấy được mấy người rồi mới mở ván nữa.
        function choVan() {
            const x = $('duoi').querySelector('[data-v=cho]'); if (!x) return;
            const dau = r % 9 + 1, ghe = b.data.ghe || {}, chu = b.chu(), khach = Object.entries(ghe).filter(([i, q]) => Number(i) !== chu && q.r === r && q.o === 1), du = khach.filter(([, q]) => q.x === dau).length, roi = ghe[b.ghe]?.x === dau, k = `${laChu()}:${du}/${khach.length}:${roi}`;
            if (x.dataset.k === k) return; x.dataset.k = k;
            x.innerHTML = laChu() ? `<button type="button" class="btn btn-gold btn-lg btn-block">Ván nữa</button>${khach.length ? `<p>Sẵn sàng ${du}/${khach.length}</p>` : ''}` : roi ? `<p>Đã sẵn sàng. Đợi ${esc(ghe[chu]?.n || 'chủ bàn')} mở ván.</p>` : '<button type="button" class="btn btn-gold btn-lg btn-block">Sẵn sàng ván nữa</button>';
            const n = x.querySelector('button'); if (n) n.onclick = () => { n.disabled = true; if (!laChu()) { b.trangThai({ x: dau }); return; } o.vanNua().catch(() => { n.disabled = false; App.showToast('Chưa mở được ván mới. Đợi vài giây rồi bấm lại nhé.', 'error'); }); };
        }

        /** Đủ điều kiện qua bước chưa. Lượt vẽ chỉ đợi đúng người đang vẽ; bầu thì đợi cả bàn. */
        function duocQua(buoc, ph, now) {
            const bd = d.buoc.b; if (typeof bd !== 'number') return false;
            if (ph === 'bau') return TamSao.quaBuoc(d, b.data.ghe, r, 0, now, BAU);
            const p = ph === 've' ? buoc % N : de.gia, giay = ph === 've' ? NET : DOAN;
            return !!d.bai?.[buoc]?.[p] || now >= bd + giay * 1000 + 4000 || (now > bd + 10000 && !TamSao.coMat(b.data.ghe, d.ng[p]?.u, r));
        }
        function nhip() {
            if (dong || !g || !d.buoc || !d.ng) return; const buoc = d.buoc.s, ph = pha(d, N, buoc, de.gia), now = B.bayGio(), p = toi();
            const xong = daNop.has(buoc) || (p >= 0 && !!d.bai?.[buoc]?.[p]);
            const k = `${buoc}:${ph}:${xong}:${p}:${ph === 'kq' ? laChu() : ph === 've' ? cacNet(buoc).length : ''}`;
            if (k !== khoa) {
                khoa = k; s.nen.dataset.p = 'gia';
                if (ph === 've') manVe(buoc, p); else if (ph === 'bau') manBau(buoc, p); else if (ph === 'doan') manDoan(buoc, p); else manKq();
                if (daKeu !== buoc) {
                    daKeu = buoc;
                    if (ph === 've' && p === buoc % N) { keu('be'); try { navigator.vibrate?.(60); } catch { /* máy không rung */ } } else if (ph === 've') keu('nac'); else if (ph === 'bau') keu('chieng'); else if (ph === 'doan') keu('hat'); else { keu('win'); o.mung(2, $('de')); }
                    if (ph === 'bau') o.nhac('', 0);
                }
                hang(); veVai();
            }
            const giay = ph === 've' ? NET : ph === 'bau' ? BAU : DOAN; $('gio').hidden = ph === 'kq';
            if (ph === 'kq') return;
            const con = typeof d.buoc.b === 'number' ? d.buoc.b + giay * 1000 - now : giay * 1000; o.gio($('gio'), con, giay);
            // Hết giờ mà đã vẽ nét thì chốt giùm.
            if (ph === 've' && p === buoc % N && !xong && con <= 0 && g.tranh.net.length > soNet) nop(buoc, TamSao.goiTranh({ giay: 0, net: [g.tranh.net[soNet]] }));
            // Ai cũng đẩy được sang bước kế; chủ bàn đẩy trước, máy khác đợi thêm một nhịp phòng chủ bàn rớt mạng.
            if (!duocQua(buoc, ph, now)) henQua = 0; else if (!henQua) henQua = now + (laChu() ? (ph === 've' ? 900 : 500) : 2400 + Math.random() * 800);
            else if (now >= henQua) { henQua = now + 3000; ref.child('buoc').set({ s: buoc + 1, b: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); }
        }
        const nghe = snap => { if (dong) return; d = snap.val() || {}; hang(); nhip(); };
        const api = {
            r, get tranh() { return g?.tranh; }, get buoc() { return d.buoc?.s; }, get cho() { return toi(); },
            doi(phan) { if (phan === 'ghe' && d.ng) { hang(); choVan(); nhip(); } },
            dong() { if (dong) return; dong = true; clearInterval(lap); cancelAnimationFrame(chay); ref.off('value', nghe); g?.bo(); s.dong(true); o.dong?.(); }
        };
        s.bo = () => api.dong();
        b.trangThai({ r, o: 1, s: 0, h: 0 }); veVai(); the('<b>Dê giả!</b><span>Cả bàn biết một từ, riêng một người chỉ biết chủ đề.</span>');
        // Dựng màn qua vài khung hình, máy yếu không đứng hình.
        o.dan(() => {
            if (dong) return;
            g = o.giay($('ve'), {
                duoc: () => !dong && !!d.buoc && d.buoc.s < VONG * N && toi() === d.buoc.s % N && !daNop.has(d.buoc.s) && !d.bai?.[d.buoc.s]?.[toi()],
                them: () => g.tranh.net.length <= soNet, sua: () => conNet()
            });
            o.dan(() => { if (dong) return; o.nhac('hoi'); ref.on('value', nghe); lap = setInterval(nhip, 250); });
        });
        return api;
    }
    return { CHU_DE, CHU_DE_KHO, NET, BAU, DOAN, VONG, MUC, deCua, demPhieu, biBat, pha, batDau, vao };
})();
if (typeof module !== 'undefined') module.exports = DeGia;
