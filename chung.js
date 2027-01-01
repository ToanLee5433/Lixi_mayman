// Bàn chung của Lô tô, Bầu cua, Ô ăn quan và Đố vui: mỗi người một điện thoại, mời bằng link hoặc mã.
// Dùng bàn choiBan của ChoiBan (choi-ban.js). Lá vé, lồng số và đề đều sinh từ hạt giống của ván nên máy nào
// cũng tự tính ra giống nhau, không cần máy chủ. Người rành kỹ thuật dò ra trước được: hạt dưa chỉ để vui.
// Kèm nút phóng to cho kiểu cả nhà nhìn chung một màn hình.
const Chung = (() => {
    const B = ChoiBan, D = HoiData, kit = Hoi.kit, esc = B.esc;
    const MAU = ['#ff5f95', '#0c8a5c', '#1f54c4', '#e08a00', '#7a2cb0', '#e8590c', '#0b8a99', '#8a5a34'];
    const TRO = {
        loto: { nut: 'Bắt đầu rao', mo: 'Mỗi người một tờ vé trên máy mình, nghe chung một lồng số. Ai đủ hàng hô Kinh trước thì ăn.' },
        baucua: { nut: 'Úp bát, mời đặt', mo: 'Ai cũng đặt hạt dưa trên máy mình, chủ bàn lắc, cả bàn thấy cùng một bát.' },
        oanquan: { nut: 'Bắt đầu ván', mo: 'Hai người hai máy, ai ở đâu cũng đấu được. Người vào sau thì ngồi coi.' },
        dovui: { nut: 'Bắt đầu đố', mo: 'Cả bàn cùng làm tám câu, đúng và nhanh thì nhiều điểm.' }
    };
    const keu = (ten, o) => kit.sound(ten, o), no = (el, kieu, o) => { try { Vfx.burst(el, kieu, o); } catch { /* không có hiệu ứng */ } }, mung = (bac, el) => { try { Vfx.celebrate(bac, el); } catch { /* như trên */ } };
    let ten = '', ban = null, tro = null, san = null, xem = null;
    try { ten = localStorage.getItem('lixi-chung-ten') || localStorage.getItem('lixi-last-name') || ''; } catch { /* Điền lại cũng được. */ }
    const nhoTen = t => { ten = t; try { localStorage.setItem('lixi-chung-ten', t); } catch { /* như trên */ } };

    // ---------- Chung cho bốn trò ----------
    const ghe = () => ban?.data.ghe || {};
    const dsGhe = () => Object.entries(ghe()).map(([i, q]) => [Number(i), q]).sort((a, b) => a[0] - b[0]);
    const laChu = () => !!ban && ban.chu() === ban.ghe;
    // Hai người trùng tên thì kèm số ghế, không thì "Chờ An" chẳng biết An nào.
    const tenGhe = i => { if (i === ban.ghe) return 'Bạn'; const n = ghe()[i]?.n; return !n ? 'Ai đó' : dsGhe().some(([j, q]) => j !== i && q.n === n) ? `${n} · ghế ${i + 1}` : n; };
    const cham = i => `<i class="chung-cham" style="--m:${MAU[i]}">${esc([...(ghe()[i]?.n || '?')][0].toUpperCase())}</i>`;
    const coVan = () => { const v = ban?.data.van; return v && typeof v.b === 'number' ? v : null; };
    async function batDau(nut) {
        nut.disabled = true;
        try { await ban.batDau(); } catch { nut.disabled = false; App.showToast('Chờ vài giây rồi bấm lại nhé.', 'error'); }
    }
    const nutChu = (nhan, lop = '') => laChu() ? `<button class="btn btn-gold btn-lg btn-block ${lop}" data-c="batdau">${nhan}</button>` : `<p class="chung-cho">Chờ ${esc(tenGhe(ban.chu()))} bắt đầu.</p>`;
    // Ván mở thì kéo phần chơi lên đầu màn, khỏi phải tự vuốt qua khung mã bàn.
    const toiCho = el => requestAnimationFrame(() => { if (el.isConnected && !document.body.classList.contains('dang-to')) el.scrollIntoView({ block: 'start', behavior: kit.calm() ? 'auto' : 'smooth' }); });
    const ganBatDau = box => { const n = box.querySelector('[data-c=batdau]'); if (n) n.onclick = () => batDau(n); };

    // Hết ván: khách bấm "Chơi tiếp" để báo đã sẵn sàng (ghi vào mục o của ghế), chủ bàn thấy được mấy người rồi.
    function veTiep(el, r) {
        const dau = r % 3 + 1, khac = dsGhe().filter(([i]) => i !== ban.chu()), san2 = khac.filter(([, q]) => q.o === dau).length, roi2 = ghe()[ban.ghe]?.o === dau;
        const k = `${r}:${laChu()}:${san2}/${khac.length}:${roi2}:${ban.chu()}`;
        if (el.dataset.k === k) return;
        el.dataset.k = k;
        if (laChu()) { el.innerHTML = `<button class="btn btn-gold btn-lg btn-block" data-c="batdau">Ván nữa</button>${khac.length ? `<p class="chung-cho">Sẵn sàng ${san2}/${khac.length}</p>` : ''}`; ganBatDau(el); return; }
        el.innerHTML = roi2 ? `<p class="chung-cho">Đã sẵn sàng. Đợi ${esc(tenGhe(ban.chu()))} mở ván.</p>` : '<button class="btn btn-gold btn-lg btn-block" data-c="tiep">Chơi tiếp</button>';
        const n = el.querySelector('[data-c=tiep]'); if (n) n.onclick = () => { n.disabled = true; ban.trangThai({ o: dau }); };
    }

    // ---------- Lô tô ----------
    const NHIP = 4200, CHO_DAU = 3000;
    function loto(box) {
        let cu = '', dem = -1, ve = null, tui = [], idx = [], danh = new Set(), thang = [], lap = 0, daThuong = 0, doc = laChu();
        const coGiong = () => Giong.coThu('loto', 'Số một!') || !!Giong.giongViet().v;
        // Giọng người rao thu sẵn; câu nào chưa thu thì giọng của máy. Phải vừa một nhịp rao nên dài quá thì đọc nhanh lên.
        const noi = ds => { if (doc && Sound.on && !Giong.cau('loto', ds, { nghi: .2, vua: NHIP / 1000 - .15, cham: 1500 })) Giong.noi(ds.join(' '), { cao: 1 }); };
        const veCua = (s, i) => D.ticket(D.seeded(s + 7919 * (i + 1)));
        const $ = s => box.querySelector(`[data-c=${s}]`);
        const thieu = (to, n) => Math.min(...to.map(hang => hang.filter(x => x && !(idx[x] < n)).length));
        // Ai kinh hợp lệ: đúng ván, và tờ vé của ghế đó thật sự đủ một hàng ở số lượng đã rao lúc hô. Ai hô sớm nhất thì thắng.
        function kinhs(v) {
            const ds = dsGhe().filter(([i, q]) => q.r === v.r && q.h > 0 && D.fullRow(veCua(v.s, i), x => idx[x] < q.h) >= 0), it = Math.min(...ds.map(([, q]) => q.h));
            return ds.filter(([, q]) => q.h === it);
        }
        function dung() {
            const v = coVan();
            if (!v) { box.innerHTML = `<div class="khung"><p class="hoi-mc">Đủ người thì bắt đầu. Ai vào giữa ván vẫn có vé ngay.</p>${nutChu('Bắt đầu rao')}</div>`; ganBatDau(box); return; }
            tui = D.shuffle(Array.from({ length: 90 }, (_, i) => i + 1), D.seeded(v.s)); idx = []; tui.forEach((n, i) => { idx[n] = i; });
            ve = veCua(v.s, ban.ghe); danh = new Set(); dem = -1; thang = [];
            box.innerHTML = `<div class="hoi-table hoi-loto"><div class="khung hoi-caller"><div class="hoi-ball" data-c="bong" aria-live="polite">?</div><p class="hoi-mc" data-c="cau">Lồng số sắp quay.</p><div class="hoi-recent" data-c="vua" role="group" aria-label="Các số vừa ra"></div><p class="chung-dem" data-c="dem"></p><div class="hoi-actions"><button class="btn btn-gold" data-c="kinh" disabled>Chờ số</button></div><div data-c="ket" role="status"></div><details class="chung-bang"><summary>Bảng 90 số</summary><div class="hoi-ninety" data-c="bang">${Array.from({ length: 90 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div></details></div>
                <div class="khung hoi-paper"><div class="hoi-ticket" data-c="ve">${ve.map((hang, r) => hang.map(n => n ? `<button data-so="${n}" data-h="${r}" aria-pressed="false">${n}</button>` : '<i></i>').join('')).join('')}</div>
                <ul class="chung-diem" data-c="ds"></ul>
                <label class="hoi-check" data-c="doc-hang"><input type="checkbox" data-c="doc" ${doc ? 'checked' : ''}> Đọc số thành tiếng</label></div></div>`;
            if (innerWidth <= 560) $('ve').after(box.querySelector('.chung-bang'));
            toiCho(box.firstChild); if (document.body.classList.contains('dang-to') && innerWidth >= 600) box.querySelector('.chung-bang').open = true;
            $('doc-hang').hidden = !coGiong(); $('doc').onchange = e => { doc = e.target.checked; };
            box.querySelectorAll('[data-so]').forEach(b => { b.onclick = () => {
                const n = Number(b.dataset.so);
                if (!(idx[n] < dem)) { $('cau').textContent = `Số ${n} chưa ra mà. Đừng nôn.`; return; }
                if (danh.has(n)) danh.delete(n); else danh.add(n);
                const on = danh.has(n); b.setAttribute('aria-pressed', String(on)); keu(on ? 'dap' : 'lat', { vol: .5 });
                if (on && ve[b.dataset.h].every(x => !x || danh.has(x))) { $('kinh').classList.add('goi'); no($('kinh'), 'sao', { n: 10 }); keu('dung'); }
            }; });
            $('kinh').onclick = () => {
                const v2 = coVan(); if (!v2 || thang.length) return;
                if (D.fullRow(ve, n => idx[n] < dem && danh.has(n)) < 0) { $('cau').textContent = 'Kinh hụt! Phải đánh đủ một hàng đã.'; keu('error'); return; }
                $('kinh').disabled = true; ban.trangThai({ r: v2.r, h: dem });
            };
            nhip();
        }
        function diem() {
            const v = coVan(), o = $('ds'); if (!v || !o) return;
            o.innerHTML = dsGhe().map(([i, q]) => { const t = thieu(veCua(v.s, i), Math.max(0, dem)); return `<li>${cham(i)}<b>${esc(tenGhe(i))}</b><span>${thang.some(x => x[0] === i) ? 'Kinh rồi!' : t <= 0 ? 'đủ hàng, chưa hô' : t === 1 ? 'chờ một số' : `còn ${t} số`}</span>${q.s ? `<em>thắng ${q.s}</em>` : ''}</li>`; }).join('');
        }
        function nhip() {
            const v = coVan(); if (!v || !$('bong')) return;
            thang = kinhs(v);
            let n = Math.max(0, Math.min(90, Math.floor((B.bayGio() - v.b - CHO_DAU) / NHIP) + 1)); if (thang.length) n = thang[0][1].h;
            if (n !== dem) {
                const moi = n === dem + 1; dem = n;
                // Chưa rao số nào thì nút chỉ là chỗ chờ, người mới khỏi tưởng đó là nút bắt đầu.
                if (n && $('kinh').textContent !== 'Kinh!') { $('kinh').textContent = 'Kinh!'; $('kinh').disabled = false; }
                if (n) {
                    const so = tui[n - 1], cau = D.rao(so, D.seeded(v.s * 91 + so)); $('bong').textContent = so; $('bong').classList.remove('pop'); void $('bong').offsetWidth; $('bong').classList.add('pop');
                    $('cau').innerHTML = `<span class="ve-rao">${cau[0]}<br>${cau[1]}<br></span><b>Số ${D.spell(so)}!</b>`; $('vua').innerHTML = tui.slice(Math.max(0, n - 7), n - 1).reverse().map(x => `<span>${x}</span>`).join('');
                    if (moi && !thang.length) { keu('xucxac', { vol: .6 }); noi([cau.join(' '), `Số ${D.spell(so)}!`]); }
                    // Số kế đã biết trước, tải sẵn tiếng để rao đúng nhịp cả khi mạng chậm.
                    const ke = tui[n]; if (doc && ke) Giong.cho('loto', [D.rao(ke, D.seeded(v.s * 91 + ke)).join(' '), `Số ${D.spell(ke)}!`]);
                }
                [...$('bang').children].forEach((s, i) => s.classList.toggle('on', idx[i + 1] < n));
                $('dem').textContent = n ? `Đã rao ${n} số. Vào muộn thì mở bảng 90 số mà dò.` : '';
                diem();
            }
            const ket = $('ket'), chu = thang.map(([i]) => tenGhe(i)).join(' và ');
            if (thang.length && ket.dataset.ai !== chu) {
                ket.dataset.ai = chu; const minh = thang.some(x => x[0] === ban.ghe);
                // Tin thắng hiện ngay chỗ quả bóng đang nhìn, không nằm khuất dưới tờ vé.
                $('bong').textContent = 'Kinh!'; $('bong').classList.add('da-kinh'); const cuoi = tui[thang[0][1].h - 1], hangThang = thang.map(([i]) => { const to = veCua(v.s, i), du = to.map((hang, r) => [hang, r]).filter(([hang]) => hang.every(x => !x || idx[x] < thang[0][1].h)), [hang, r] = du.find(([h]) => h.includes(cuoi)) || du[0]; return { i, r, so: hang.filter(Boolean) }; });
                // Ghi đủ năm số của hàng trúng cho cả nhà dò, vé của người thắng thì viền riêng hàng đó.
                $('cau').innerHTML = `<b>${esc(chu)} đã Kinh sau ${thang[0][1].h} số!</b>${hangThang.map(q => `<span class="hang-trung">Hàng trúng: ${q.so.map(x => x === cuoi ? `<b>${x}</b>` : x).join(' · ')}</span>`).join('')}`; $('dem').textContent = '';
                hangThang.filter(q => q.i === ban.ghe).forEach(q => box.querySelectorAll(`[data-h="${q.r}"]`).forEach(o => o.classList.add('win')));
                $('kinh').hidden = true; diem(); noi(['Kinh! Có người kinh rồi bà con ơi!']);
                if (minh) { mung(3, $('bong')); if (daThuong !== v.r) { daThuong = v.r; kit.earn(50); ban.trangThai({ s: (ghe()[ban.ghe]?.s || 0) + 1 }); } } else keu('thua');
            }
            if (thang.length) veTiep(ket, v.r);
        }
        lap = setInterval(nhip, 250);
        return { dong() { clearInterval(lap); Giong.ngung(); }, doi(phan) { const v = coVan(), k = v ? String(v.r) : ''; if (k !== cu || (!v && phan === 'ghe')) { cu = k; dung(); } else { nhip(); if (phan === 'ghe') diem(); } } , dung };
    }

    // ---------- Bầu cua ----------
    const MAT = D.faces.map(f => f[0]);
    const goiDat = (vong, cuoc) => vong.toString(36).padStart(3, '0') + MAT.map(m => Math.min(1295, cuoc[m] || 0).toString(36).padStart(2, '0')).join('') + '00';
    const moDat = p => typeof p === 'string' && p.length === 17 ? { vong: parseInt(p.slice(0, 3), 36), cuoc: Object.fromEntries(MAT.map((m, i) => [m, parseInt(p.slice(3 + i * 2, 5 + i * 2), 36) || 0])) } : null;
    const goiBat = d => 1 + d.reduce((t, m) => t * 6 + MAT.indexOf(m), 0), moBat = h => { let x = h - 1; const d = []; for (let i = 0; i < 3; i++) { d.unshift(MAT[x % 6]); x = Math.floor(x / 6); } return d; };
    const tong = c => Object.values(c).reduce((a, b) => a + b, 0);
    function baucua(box) {
        let vong = 0, mo = 0, cuoc = {}, chip = 10, xong = 0, chuaDung = true, dauVong = 0, lon = 0; // lon: số vòng lớn nhất đã thấy
        const $ = s => box.querySelector(`[data-c=${s}]`);
        const chuQ = () => ghe()[ban.chu()];
        // Vòng và bát do chủ bàn giữ ở ghế của mình: r là số vòng, h là 0 khi bát úp, khác 0 khi đã mở.
        const doc = () => { const q = chuQ(); return { vong: q?.r || 0, bat: q?.h || 0 }; };
        function dung() {
            box.innerHTML = `<div class="hoi-table"><div class="khung hoi-bowlside"><p class="hoi-mc" data-c="noi" role="status"></p><div class="hoi-plate" data-c="dia"><span class="hoi-dice" data-c="xx"></span><span class="hoi-bowl" data-c="bat"><img src="art/3d/h-bat.webp?v=tro7" width="448" height="292" alt="Bát úp"></span></div><p class="chung-dem" data-c="dat"></p><div data-c="chu"></div></div>
                <div class="khung hoi-betside"><div class="hoi-purse"><span class="hoi-seed">${HoiArt.svg('hatdua')}</span><b data-c="tui"></b><span>hạt dưa</span><button class="text-button" data-c="rut">Rút hết về</button></div>
                <div class="hoi-mat">${D.faces.map(([id, n]) => `<button data-mat="${id}">${HoiArt.svg(id)}<span>${n}</span><b hidden></b><em></em></button>`).join('')}</div>
                <div class="hoi-chips"><span>Mỗi lần chạm đặt</span><div class="hoi-seg" role="group" aria-label="Số hạt mỗi lần đặt">${[5, 10, 50].map(n => `<button type="button" data-chip="${n}" aria-pressed="${n === chip}">${n}</button>`).join('')}</div></div>
                <ul class="chung-diem" data-c="ds"></ul></div></div>`;
            box.querySelectorAll('[data-chip]').forEach(b => { b.onclick = () => { chip = Number(b.dataset.chip); box.querySelectorAll('[data-chip]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
            box.querySelectorAll('[data-mat]').forEach(b => { b.onclick = () => {
                const n = doc(); if (!n.vong || n.bat) { $('noi').textContent = n.vong ? 'Bát mở rồi, chờ vòng sau nhé.' : 'Chủ bàn úp bát rồi mới đặt được.'; return; }
                if (tong(cuoc) + chip > kit.seeds) { $('noi').textContent = `Còn ${kit.seeds - tong(cuoc)} hạt chưa đặt, hạ mức xuống nào.`; return; }
                cuoc[b.dataset.mat] = (cuoc[b.dataset.mat] || 0) + chip; keu('chia', { vol: .7 }); gui(); ve();
            }; });
            $('rut').onclick = () => { if (doc().bat) return; cuoc = {}; gui(); ve(); };
        }
        const gui = () => ban.trangThai({ p: goiDat(vong, cuoc), s: Math.min(999999, kit.seeds) });
        function ve() {
            const n = doc(), dat = dsGhe().map(([i, q]) => [i, i === ban.ghe ? { vong, cuoc } : moDat(q.p), q]).filter(([, d]) => d && d.vong === n.vong), bat = n.bat ? moBat(n.bat) : null;
            const minh = MAT.filter(m => cuoc[m]).map(m => `${D.faces.find(f => f[0] === m)[1]} · ${cuoc[m]} hạt`).join(', '), roiDat = dat.filter(([, d]) => tong(d.cuoc)).length;
            $('dat').textContent = !n.vong || n.bat ? '' : [minh ? `Đã đặt ${minh}.` : '', laChu() ? `${roiDat}/${dsGhe().length} người đã đặt.` : ''].filter(Boolean).join(' ');
            $('tui').textContent = (kit.seeds - (n.bat ? 0 : tong(cuoc))).toLocaleString('vi-VN');
            $('rut').hidden = !!n.bat || !tong(cuoc);
            box.querySelectorAll('[data-mat]').forEach(b => {
                const id = b.dataset.mat, mine = cuoc[id] || 0, huy = b.querySelector('b'); huy.hidden = !mine; huy.textContent = mine;
                b.querySelector('em').innerHTML = dat.filter(([, d]) => d.cuoc[id]).map(([i]) => cham(i)).join('');
                b.classList.toggle('hit', !!bat && bat.includes(id));
                b.setAttribute('aria-label', D.faces.find(f => f[0] === id)[1] + (mine ? ', bạn đặt ' + mine : ''));
            });
            $('ds').innerHTML = dsGhe().map(([i, q]) => { const d = dat.find(x => x[0] === i)?.[1], c = d ? tong(d.cuoc) : 0, loi = d && bat ? D.settle(d.cuoc, bat) - c : 0;
                return `<li>${cham(i)}<b>${esc(tenGhe(i))}${i === ban.chu() ? ' <small>nhà cái</small>' : ''}</b><span>${bat ? (c ? (loi > 0 ? `lời ${loi}` : loi < 0 ? `thua ${-loi}` : 'huề') : 'không đặt') : c ? `đặt ${c}` : n.vong ? 'đang nghĩ' : ''}</span><em>${(i === ban.ghe ? kit.seeds : q.s).toLocaleString('vi-VN')} hạt</em></li>`; }).join('');
        }
        function capNhat() {
            if (chuaDung) { chuaDung = false; dung(); dauVong = doc().bat ? doc().vong : 0; }
            const n = doc(); lon = Math.max(lon, n.vong);
            // Vòng 0 giữa chừng là nhà cái vừa đổi hay rớt mạng một lát: giữ tiền đang đặt, chờ họ về hoặc người mới úp bát.
            if (n.vong && n.vong !== vong) { vong = n.vong; cuoc = {}; mo = 0; $('bat').className = 'hoi-bowl'; $('xx').innerHTML = ''; if (vong) { $('noi').textContent = `Vòng ${vong}: bát úp rồi, đặt đi bà con!`; keu('bat'); gui(); toiCho(box); } }
            if (!vong) $('noi').textContent = 'Đủ người thì úp bát. Ai cũng đặt trên máy của mình.';
            else if (!n.vong) $('noi').textContent = 'Nhà cái vừa rời, đợi một chút rồi úp bát vòng mới.';
            if (n.bat && mo !== vong) {
                mo = vong; const d = moBat(n.bat); $('xx').innerHTML = d.map(m => `<i class="sang">${HoiArt.svg(m)}</i>`).join(''); $('bat').className = 'hoi-bowl open'; keu('bat');
                const dat = tong(cuoc), ve2 = D.settle(cuoc, d), ten3 = d.map(m => D.faces.find(f => f[0] === m)[1]).join(', ');
                let chu = `Vòng ${vong}: ${ten3}.`;
                if (dat && xong !== vong && dauVong !== vong) {
                    xong = vong; kit.earn(ve2 - dat);
                    const minh = MAT.filter(m => cuoc[m]).map(m => `${D.faces.find(f => f[0] === m)[1]} ${cuoc[m]}`).join(', ');
                    if (ve2 > dat) mung(2, $('xx')); else if (ve2 < dat) keu('thua');
                    chu += ` Bạn đặt ${minh}: ${ve2 > dat ? `lời ${ve2 - dat}` : ve2 < dat ? `thua ${dat - ve2}` : 'huề vốn'}, còn ${kit.seeds.toLocaleString('vi-VN')} hạt.`;
                    if (kit.seeds < 5) { kit.earn(100 - kit.seeds); chu += ' Hết hạt, bà ngoại dúi thêm 100.'; }
                    ban.trangThai({ s: kit.seeds });
                }
                $('noi').textContent = chu;
            }
            const nut = $('chu'), khoa = `${laChu()}:${vong}:${n.vong}:${n.bat ? 1 : 0}:${ban.chu()}`;
            if (nut.dataset.k !== khoa) {
                nut.dataset.k = khoa;
                nut.innerHTML = !laChu() ? `<p class="chung-cho">${esc(tenGhe(ban.chu()))} làm nhà cái.</p>` : `<button class="btn btn-gold btn-lg btn-block" data-c="lac">${!vong ? 'Úp bát, mời đặt' : n.bat || !n.vong ? 'Úp bát vòng mới' : 'Mở bát!'}</button>`;
                const lac = $('lac'); if (lac) lac.onclick = () => {
                    lac.disabled = true; const nay = doc();
                    if (!nay.vong || nay.bat) { const cao = Math.max(lon, ...dsGhe().map(([, q]) => q.r || 0)); keu('xucxac'); ban.trangThai({ r: (cao % 9999) + 1, h: 0 }); }
                    else ban.trangThai({ h: goiBat([0, 1, 2].map(() => MAT[D.random(6)])) });
                    setTimeout(() => { lac.disabled = false; }, 800);
                };
            }
            ve();
        }
        return { dong() {}, doi: capNhat };
    }

    // ---------- Đố vui ----------
    const HOI_GIAY = 15000, LO_GIAY = 5000, SO_CAU = 8;
    function dovui(box) {
        let van = 0, de = [], khoa = '', lap = 0, diem = 0, lam = 0, chon = {}, som = [];
        const nguoiLam = v => dsGhe().filter(([, q]) => q.r === v.r);
        const daLam = ([i, q], c) => (i === ban.ghe ? lam : q.h) > c;
        // Mỗi câu kết thúc sớm được bao lâu (đơn vị 0,1 giây) do chủ bàn ghi vào mục "đoán", máy nào cũng đọc chung.
        const docSom = v => { const q = ban.data.doan?.[ban.chu()]; return q && Math.floor(q.k / 1000) === v.r ? String(q.t).split('.').map(x => parseInt(x, 36) || 0) : []; };
        function lich(t) {
            let dau = 0;
            for (let i = 0; i < SO_CAU; i++) {
                const dai = HOI_GIAY - (som[i] || 0) * 100;
                if (t < dau + dai + LO_GIAY) return { i, dau, du: t - dau, lo: t - dau >= dai };
                dau += dai + LO_GIAY;
            }
            return { i: SO_CAU, dau, du: 0, lo: false };
        }
        const $ = s => box.querySelector(`[data-c=${s}]`);
        const bang = v => { const o = $('ds'); if (!o) return; o.innerHTML = dsGhe().map(([i, q]) => [i, q.r === v.r ? (i === ban.ghe ? diem : q.s) : 0]).sort((a, b) => b[1] - a[1]).map(([i, s]) => `<li>${cham(i)}<b>${esc(tenGhe(i))}</b><em>${s} điểm</em></li>`).join(''); };
        function ve() {
            const v = coVan();
            if (!v) { if (khoa !== 'cho' + laChu()) { khoa = 'cho' + laChu(); box.innerHTML = `<div class="khung hoi-quiz"><p class="hoi-mc">Tám câu, mỗi câu 15 giây. Đúng và nhanh thì nhiều điểm.</p>${nutChu('Bắt đầu đố')}</div>`; ganBatDau(box); } return; }
            if (v.r !== van) {
                van = v.r; const toi = ghe()[ban.ghe], cu = toi?.r === v.r; diem = cu ? toi.s : 0; lam = cu ? toi.h : 0; chon = {}; som = []; ban.trangThai({ r: v.r, s: diem, h: lam });
                const R = D.seeded(v.s); de = D.shuffle(D.quiz, R).slice(0, SO_CAU).map(q => ({ cau: q[0], dap: D.shuffle(q[1], R), dung: q[1][0], giai: q[2] })); khoa = '';
            }
            docSom(v).forEach((x, i) => { som[i] = Math.max(som[i] || 0, x); });
            const t = B.bayGio() - v.b - 3000, { i, dau, du, lo } = t < 0 ? { i: -1, dau: 0, du: 0, lo: false } : lich(t), k = `${v.r}:${i >= SO_CAU ? 'het' : i}:${lo}:${laChu()}`;
            if (k !== khoa) {
                khoa = k;
                if (i < 0) { box.innerHTML = '<div class="khung hoi-quiz"><p class="hoi-mc">Chuẩn bị nghe đề…</p></div>'; keu('mo'); toiCho(box); }
                else if (i >= SO_CAU) {
                    const cao = Math.max(0, ...dsGhe().filter(([, q]) => q.r === v.r).map(([, q]) => q.s));
                    const sai = de.map((q, j) => [q, j]).filter(([q, j]) => chon[j] !== undefined && q.dap[chon[j]] !== q.dung), dung = de.filter((q, j) => chon[j] !== undefined && q.dap[chon[j]] === q.dung).length;
                    box.innerHTML = `<div class="khung hoi-quiz hoi-result"><h2>${diem && diem >= cao ? 'Bạn đứng đầu bàn!' : 'Hết đề rồi'}</h2><p>Bạn đúng ${dung}/${SO_CAU} câu. Điểm gồm 100 mỗi câu đúng, cộng thêm cho ai nhanh tay.</p><ul class="chung-diem" data-c="ds"></ul><div data-c="tiep"></div>${sai.length ? `<details class="chung-bang"><summary>Xem lại ${sai.length} câu sai</summary><ol class="chung-sai">${sai.map(([q, j]) => `<li><b>${q.cau}</b><br>Bạn chọn: ${q.dap[chon[j]]}. Đáp án: <b>${q.dung}</b>.<br>${q.giai}</li>`).join('')}</ol></details>` : ''}</div>`; bang(v); if (diem && diem >= cao) mung(3, box.firstChild); kit.earn(Math.round(diem / 20));
                } else {
                    const q = de[i];
                    box.innerHTML = `<div class="khung hoi-quiz"><p class="hoi-caumay">Câu ${i + 1}/${SO_CAU} <span data-c="giay"></span></p><h2>${q.cau}</h2><div class="hoi-answers">${q.dap.map((a, j) => `<button class="btn" data-j="${j}">${a}</button>`).join('')}</div><div data-c="giai" role="status">${lo ? `<p><b>${chon[i] === undefined ? 'Hết giờ.' : q.dap[chon[i]] === q.dung ? 'Đúng rồi!' : 'Trật rồi.'}</b> ${q.giai}</p>` : ''}</div><p class="chung-dem" data-c="chot"></p><ul class="chung-diem" data-c="ds"></ul></div>`;
                    box.querySelectorAll('[data-j]').forEach(b => {
                        const j = Number(b.dataset.j), dung = q.dap[j] === q.dung; b.disabled = lo || chon[i] !== undefined;
                        if (chon[i] === j) b.classList.add('chon'); if (lo) { b.classList.toggle('ok', dung); b.classList.toggle('no', chon[i] === j && !dung); }
                        b.onclick = () => {
                            const conLai = v.b + 3000 + dau + HOI_GIAY - B.bayGio(); if (chon[i] !== undefined || conLai <= 0) return;
                            chon[i] = j; b.classList.add('chon'); box.querySelectorAll('[data-j]').forEach(x => { x.disabled = true; }); keu('nac');
                            // Câu đã làm trước khi tải lại trang thì không cộng lần nữa.
                            if (i >= lam) { lam = i + 1; if (dung) diem += 100 + Math.floor(conLai / 1000) * 5; ban.trangThai({ r: v.r, h: lam, s: diem }); }
                        };
                    });
                    if (lo && chon[i] !== undefined) keu(q.dap[chon[i]] === q.dung ? 'dung' : 'error');
                    bang(v);
                    // Đồng hồ đang chạy nên không bắt ai tự cuộn: câu mới thì đưa đủ bốn đáp án vào màn, mở đáp án thì lộ lời giải.
                    if (!lo) toiCho(box.firstChild); else requestAnimationFrame(() => $('giai')?.scrollIntoView({ block: 'nearest', behavior: kit.calm() ? 'auto' : 'smooth' }));
                }
            }
            const g = $('giay'); if (g) g.textContent = lo ? '' : `còn ${Math.max(0, Math.ceil((HOI_GIAY - du) / 1000))} giây`;
            if (i >= SO_CAU && $('tiep')) veTiep($('tiep'), v.r);
            const o = $('chot'); if (!o || i < 0 || i >= SO_CAU) return;
            const ds = nguoiLam(v), xong = ds.filter(x => daLam(x, i)), cho = ds.filter(x => !daLam(x, i));
            const chu = lo ? '' : chon[i] === undefined ? (xong.length ? `${xong.length}/${ds.length} người đã trả lời.` : '') : cho.length ? `Đã chốt. Đợi ${cho.map(([j]) => tenGhe(j)).join(', ')}… (${xong.length}/${ds.length})` : `${ds.length}/${ds.length} đã trả lời.`;
            if (o.textContent !== chu) o.textContent = chu;
            // Cả bàn chốt rồi thì chủ bàn cho mở đáp án sau một giây, khỏi ngồi chờ hết giờ.
            if (laChu() && !lo && ds.length && !cho.length && !som[i] && HOI_GIAY - du > 1500) {
                som[i] = Math.floor((HOI_GIAY - du - 1000) / 100);
                ban.doan(v.r * 1000 + 100, Array.from({ length: SO_CAU }, (_, j) => (som[j] || 0).toString(36)).join('.'));
            }
        }
        lap = setInterval(ve, 250);
        return { dong() { clearInterval(lap); }, doi(phan) { ve(); if (phan === 'ghe' && coVan()) bang(coVan()); } };
    }

    // ---------- Ô ăn quan ----------
    // Cả thế cờ gói trong một chuỗi 35 ký tự ở mục "đoán" của ghế: máy nào cầm nước mới hơn thì máy kia theo.
    const goiCo = (b, nuoc) => b.dan.map(x => x.toString(36).padStart(2, '0')).join('') + (b.quan[0] + 2 * b.quan[1]) + b.score.map(x => (x + 648).toString(36).padStart(2, '0')).join('') + b.turn + (b.over ? 1 : 0) + nuoc;
    const moCo = t => { if (typeof t !== 'string' || t.length < 32) return null; const so = i => parseInt(t.slice(i, i + 2), 36), q = Number(t[24]); const b = { dan: Array.from({ length: 12 }, (_, i) => so(i * 2)), quan: [q & 1, q >> 1 & 1], score: [so(25) - 648, so(27) - 648], turn: Number(t[29]), over: t[30] === '1' }; return [...b.dan, ...b.score].every(Number.isFinite) ? { co: b, nuoc: t.slice(31) } : null; };
    function oanquan(box) {
        let van = 0, ban2 = null, dem = 0, khoa = '', xongVan = false;
        const hai = () => dsGhe().slice(0, 2).map(([i]) => i);
        const moiNhat = v => hai().map(i => ban.data.doan?.[i]).filter(q => q && Math.floor(q.k / 1000) === v.r).sort((a, b) => b.k - a.k)[0];
        const luu = (v, b, n, nuoc) => ban.doan(v.r * 1000 + 100 + n, goiCo(b, nuoc));
        function ve() {
            const v = coVan(), ds = hai(), k = `${v?.r || 0}:${ds.join()}`;
            if (!v || ds.length < 2) { const k2 = 'cho:' + k + laChu(); if (khoa !== k2) { khoa = k2; ban2?.dong(); ban2 = null; box.innerHTML = `<div class="khung"><p class="hoi-mc">${ds.length < 2 ? 'Chờ thêm một người nữa. Gửi link cho đối thủ đi.' : 'Đủ hai người rồi.'}</p>${ds.length < 2 ? '' : nutChu('Bắt đầu ván')}</div>`; ganBatDau(box); van = 0; } return; }
            if (khoa !== k) {
                khoa = k; van = v.r; dem = 0; xongVan = false; ban2?.dong();
                const ghe2 = ds.indexOf(ban.ghe);
                box.innerHTML = '<div data-c="co"></div><p class="chung-cho" data-c="tiso" hidden></p><div data-c="lai"></div>';
                ban2 = Hoi.quan(box.querySelector('[data-c=co]'), { ghe: ghe2, ten: ds.map((i, p) => i === ban.ghe ? 'Bạn' : ghe()[i].n),
                    di(nuoc, b) { dem += 1; luu(coVan(), b, dem, nuoc); },
                    het(diemCo) { xongVan = true; const lai = box.querySelector('[data-c=lai]'), tiso = box.querySelector('[data-c=tiso]'); box.querySelector('.hoi-score')?.after(tiso, lai); veTiep(lai, van);
                        // Người thắng tự ghi một ván vào ghế mình; h nhớ ván đã ghi để tải lại trang không cộng thêm.
                        const toi = ghe()[ban.ghe], dau = van % 100 + 1;
                        if (diemCo && ghe2 >= 0 && diemCo[ghe2] > diemCo[1 - ghe2] && toi && toi.h !== dau) ban.trangThai({ s: (toi.s || 0) + 1, h: dau }); } });
            }
            const tiso = box.querySelector('[data-c=tiso]');
            if (tiso) { const q = ds.map(i => [i === ban.ghe ? 'Bạn' : ghe()[i].n, ghe()[i].s || 0]); tiso.hidden = !q.some(x => x[1]); tiso.textContent = `Tỉ số cả buổi: ${q.map(([n, s]) => `${n} ${s}`).join(' · ')}`; }
            if (dem === 0 && !box.dataset.toi) { box.dataset.toi = '1'; toiCho(box); }
            if (xongVan) veTiep(box.querySelector('[data-c=lai]'), van);
            const q = moiNhat(v);
            if (q && ban2) { const n = q.k % 1000 - 100, d = moCo(q.t); if (d && n > dem) { dem = n; ban2.nhan(d.nuoc, d.co, n); if (hai().includes(ban.ghe)) luu(v, d.co, n, d.nuoc); } }
        }
        return { dong() { ban2?.dong(); }, doi: ve };
    }

    // ---------- Khung bàn ----------
    const VE = { loto, baucua, oanquan, dovui };
    function ai() {
        const o = san?.querySelector('[data-c=ai]'); if (!o) return;
        const ds = dsGhe(); san.querySelector('[data-c=so]').textContent = `${ds.length} người`;
        o.innerHTML = ds.map(([i]) => `<li>${cham(i)}${esc(tenGhe(i))}${i === ban.chu() ? ' <small>chủ bàn</small>' : ''}</li>`).join('');
        const chu = ban.chu();
        if (chuCu && chuCu.i !== chu && !ghe()[chuCu.i] && ghe()[chu]) App.showToast(`${chuCu.n} đã rời bàn, ${tenGhe(chu)} làm chủ bàn.`);
        if (ghe()[chu]) chuCu = { i: chu, n: ghe()[chu].n };
        const dau = san.querySelector('.chung-dau'), dangChoi = !!coVan() || (tro === 'baucua' && (ghe()[chu]?.r || 0) > 0);
        dau.classList.toggle('gon', dangChoi && !dau.dataset.mo);
    }
    let chuCu = null;
    function moBanRa(stage) {
        chuCu = null;
        const ma = ban.ma, url = B.link({ hoi: tro, ban: ma });
        san = document.createElement('div'); san.className = 'chung';
        san.innerHTML = `<div class="khung chung-dau"><p><span>Mã bàn</span><b>${ma}</b><span data-c="so"></span></p><button class="btn btn-gold" data-c="moi">Gửi link mời</button><button class="btn" data-c="qr-nut" aria-expanded="false">Mã QR</button><button class="text-button" data-c="them">Mời thêm</button><button class="text-button" data-c="roi">Rời bàn</button><div class="gop-qr" data-c="qr" hidden></div><ul data-c="ai"></ul></div><div data-c="choi"></div>`;
        stage.innerHTML = ''; stage.append(san);
        const $ = s => san.querySelector(`[data-c=${s}]`);
        $('them').onclick = () => { const d = san.querySelector('.chung-dau'); d.dataset.mo = '1'; d.classList.remove('gon'); };
        $('moi').onclick = e => B.gui(Hoi.ten(tro), `Vào bàn ${Hoi.ten(tro)} với ${ten || 'mình'}, mã ${ma}.`, url, e.currentTarget);
        $('qr-nut').onclick = e => { const q = $('qr'); q.hidden = !q.hidden; e.currentTarget.setAttribute('aria-expanded', String(!q.hidden)); if (!q.hidden && !q.childElementCount) B.qr(q, url); };
        $('roi').onclick = () => { const id = tro; roi(); Hoi.open(id); };
        xem = VE[tro]($('choi'));
        ban.khiDoi = phan => { if (phan === 'ghe' || phan === 'van') ai(); xem?.doi(phan); };
        ban.khiMat = () => { const id = tro; roi(); App.showToast('Bàn đã dọn hoặc mạng rớt. Mở bàn khác nhé.', 'error'); if (document.getElementById('screen-hoi').classList.contains('active')) Hoi.open(id); };
        ai(); xem.doi('ghe');
    }
    function roi() { xem?.dong(); xem = null; san = null; const b = ban; ban = null; tro = null; b?.roi(); }
    const vaoBan = (b, id) => { if (ban) roi(); ban = b; tro = id; b.khiDoi = null; };

    /** hoi.js gọi trước khi vẽ sạp: đang ngồi bàn của trò này thì vẽ bàn, không vẽ kiểu chơi một mình. */
    function chiem(id, stage) {
        if (!ban || tro !== id) return false;
        moBanRa(stage); kit.onLeave(() => roi()); return true;
    }
    /** hoi.js gọi sau khi vẽ sạp: thêm khung mở bàn chung ở cuối, và nút đưa lên đầu trang. */
    function gan(id, stage) {
        const o = TRO[id]; if (!o) return;
        const khung = document.createElement('section'); khung.className = 'khung chung-mo';
        khung.innerHTML = `<h2>Chơi chung nhiều máy</h2><p>${o.mo}</p>${B.khungBan({ ten: () => ten })}`;
        const len = document.createElement('button'); len.type = 'button'; len.className = 'btn btn-gold chung-len'; len.textContent = 'Chơi chung';
        len.onclick = () => { khung.scrollIntoView({ block: 'start', behavior: kit.calm() ? 'auto' : 'smooth' }); khung.querySelector('[data-b=ten]').focus({ preventScroll: true }); };
        stage.prepend(len); stage.append(khung);
        B.gan(khung, { tro: id, ten: () => ten, luuTen: nhoTen, vao: b => { vaoBan(b, id); Hoi.open(id); } });
    }
    for (const id of Object.keys(TRO)) Moi.them(id, { ten: () => ten, async vao(ma, t, con) { // khách tới từ thẻ mời
        const b = await B.vaoBan(ma, id, t); if (!con()) { b.roi(); return; }
        nhoTen(t); vaoBan(b, id); Hoi.open(id);
    } });
    return { chiem, gan, get ban() { return ban; }, goiCo, moCo, goiDat, moDat, goiBat, moBat };
})();

// Phóng to: cả nhà nhìn chung một màn hình thì phần trò chơi chiếm trọn màn, chữ và hình to theo.
const PhongTo = (() => {
    const TRO = { loto: 1, baucua: 1, oanquan: 1, dovui: 1, nhip: 1 };
    const NGANG = { oanquan: 1 }; // bàn dài: điện thoại cầm dọc thì phóng to là xoay ngang luôn (xoay.js)
    let san = null, nut = null, theo = null, dong = null, khoaMan = null;
    function can() {
        const o = san?.firstElementChild; if (!o) return;
        o.style.zoom = 1; const rong = Xoay.rong() - (san.classList.contains('ngang') ? 150 : 24), cao = Xoay.cao() - (san.classList.contains('ngang') ? 20 : 72), k = Math.min(rong / o.offsetWidth, cao / o.offsetHeight);
        // Cao quá màn (điện thoại cầm dọc) thì giữ vừa bề ngang rồi cuộn, đừng thu nhỏ đi.
        o.style.zoom = Math.max(1, Math.min(2.6, k)).toFixed(2);
    }
    function thoat() {
        if (!san) return;
        const s = san; san = null; Xoay.go(s); theo?.disconnect(); removeEventListener('resize', can); removeEventListener('keydown', phim); document.removeEventListener('fullscreenchange', het);
        s.classList.remove('hoi-to'); document.body.classList.remove('dang-to'); if (s.firstElementChild) s.firstElementChild.style.zoom = ''; dong?.remove(); khoaMan?.release().catch(() => {}); khoaMan = null;
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    }
    const phim = e => { if (e.key === 'Escape') thoat(); }, het = () => { if (!document.fullscreenElement) thoat(); };
    async function vao(stage, ngang) {
        san = stage; stage.classList.add('hoi-to'); document.body.classList.add('dang-to'); if (innerWidth >= 600) stage.querySelectorAll('.chung-bang').forEach(d => { d.open = true; });
        dong = document.createElement('button'); dong.type = 'button'; dong.className = 'btn hoi-thu'; dong.textContent = 'Thu nhỏ'; dong.onclick = thoat; document.body.append(dong);
        addEventListener('resize', can); addEventListener('keydown', phim);
        const quay = ngang && innerHeight > innerWidth; // đang cầm dọc thì xoay.js lo cả toàn màn hình
        if (ngang) Xoay.gan(stage, { kieu: 'ngang', doi: () => requestAnimationFrame(can) });
        if (!quay) try { await document.documentElement.requestFullscreen?.(); document.addEventListener('fullscreenchange', het); } catch { /* iPhone không cho toàn màn: khung phủ vẫn đủ. */ }
        try { khoaMan = await navigator.wakeLock?.request('screen'); } catch { /* Màn có tắt thì chạm lại. */ }
        if (!san) return;
        theo = new MutationObserver(() => { requestAnimationFrame(can); }); theo.observe(stage, { childList: true });
        requestAnimationFrame(can); setTimeout(can, 350);
    }
    document.addEventListener('hoi:mo', e => {
        thoat(); nut?.remove(); nut = null;
        if (!TRO[e.detail]) return;
        const stage = document.getElementById('hoi-stage'), len = stage.querySelector('.chung-len');
        // Một hàng hai nút gọn: chơi chung và phóng to, để phần chơi nằm cao nhất có thể.
        nut = document.createElement('div'); nut.className = 'hoi-thanh';
        const to = document.createElement('button'); to.type = 'button'; to.className = 'btn hoi-phong'; const ngang = NGANG[e.detail] && Xoay.cam(); to.textContent = ngang && innerHeight > innerWidth ? '⛶ Chơi ngang' : len ? '⛶ Phóng to' : '⛶ Phóng to màn hình'; to.onclick = () => vao(stage, ngang);
        if (len) nut.append(len);
        nut.append(to); stage.before(nut);
    });
    return { thoat };
})();
