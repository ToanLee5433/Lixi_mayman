// Tam sao thất bản Tết: mỗi người viết một câu, chuyền nhau vẽ rồi đoán, cuối ván cả bàn mở sổ coi câu chuyện méo mó tới đâu.
// Dùng chung bàn (choi-ban.js) và tờ giấy (vedoan.js); dữ liệu ở choiBan/{mã}/chuyen/{ván}. Chỉ tải khi vào bàn vẽ.
const TamSao = (() => {
    const CAU = ('Bà Nội đếm tiền lì xì|Con chó ăn vụng bánh chưng|Ông Táo cưỡi cá chép đi trễ|Bé Na giấu bao lì xì trong dép|Con mèo ngủ trên mâm ngũ quả|Chú Ba hát karaoke bể loa|Con dê đội nón đi chợ hoa|Ba treo câu đối bị ngược|'
        + 'Mẹ rượt con gà quanh sân|Ông nội tập múa lân|Em bé khóc vì pháo nổ|Con trâu đeo kính mát|Bác Tư rửa một núi chén|Bà ngoại gói bánh tét khổng lồ|Cả họ hỏi bao giờ cưới|Thằng Tí trốn dưới gầm bàn|'
        + 'Con rồng xông đất nhà mình|Ông đồ viết chữ lên quả dưa|Chị Hai chụp hình với cây mai|Kẹt xe trên đường về quê|Heo đất mập quá nứt bụng|Cậu Năm chơi lô tô thua sạch|Cô Sáu bưng mâm cỗ bị té|Con vịt mặc áo dài|'
        + 'Nồi bánh chưng sôi trào|Con khỉ giấu túi hạt dưa|Cây quất treo đầy bao đỏ|Táo quân đi máy bay|Ba ngủ quên đêm giao thừa|Bé Bo ăn sạch mứt dừa|Con cá chép bay lên trời|Dê Lộc bán hoa đào|Cả nhà đánh đu ngoài sân|'
        + 'Con chuột khiêng củ dưa hành|Ngoại xem bói đầu năm|Con chó canh mâm cơm cúng|Ông bụt phát lì xì|Dì Út sơn móng tay cho mèo|Cả nhà chen nhau một tấm hình|Con voi đi chúc Tết').split('|');
    const CX = [['😂', 'Cười xỉu'], ['❤️', 'Dễ thương'], ['👏', 'Vẽ đỉnh'], ['😱', 'Hết hồn'], ['🧧', 'Đáng lì xì'], ['🐐', 'Dê chịu thua']];

    // ---------- Luật (không đụng giao diện, chạy được bằng node) ----------
    // Câu gợi ý: thường chỉ là một đồ vật, con vật, món ăn (lấy từ hai mức đầu của bộ từ); đề Khó mới dùng cả câu.
    const goiYDe = kho => kho ? CAU : VeNaoChung().DE.slice(0, 2).flat().map(t => t[0]);
    const laVe = s => s % 2 === 1; // bước lẻ thì vẽ, bước chẵn thì viết
    const giayBuoc = (s, t) => laVe(s) ? t : Math.max(45, Math.round(t / 2));
    const cuonCua = (s, p, n) => ((p - s) % n + n) % n; // bước s, người ở chỗ p đang giữ cuốn nào
    const nguoiGiu = (s, cuon, n) => (cuon + s) % n;
    /** Chỗ của một tài khoản trong danh sách người chơi của ván, -1 nếu vào sau. */
    const choCua = (ng, uid) => { const k = Object.keys(ng || {}).find(i => ng[i].u === uid); return k === undefined ? -1 : Number(k); };
    const coMat = (ghe, uid, r) => Object.values(ghe || {}).some(q => q.u === uid && q.r === r && q.o === 1);
    /** Đủ bài để qua bước chưa: ai còn ngồi đều đã nộp. Mười giây đầu vẫn đợi người chưa kịp vào; quá giờ 4 giây thì qua luôn. */
    function quaBuoc(d, ghe, r, t, now, giay) { // giay: thể lệ khác (thi vẽ) tự đưa số giây của bước
        const b = d.buoc; if (!b || typeof b.b !== 'number') return false;
        if (now >= b.b + (giay || giayBuoc(b.s, t)) * 1000 + 4000) return true;
        const nop = d.bai?.[b.s] || {}, ds = Object.entries(d.ng || {});
        return ds.some(([p]) => nop[p]) && ds.every(([p, q]) => nop[p] || (now > b.b + 10000 && !coMat(ghe, q.u, r)));
    }
    /** So câu đầu với câu cuối để Dê bình một câu. */
    function loiDe(dau, cuoi) {
        const V = VeNaoChung(); if (V.chuan(dau) === V.chuan(cuoi)) return 'Trời đất, y chang luôn! Nhà này thần giao cách cảm.';
        const tach = x => new Set(V.boDau(x).split(' ').filter(c => c && !/^(con|cai|cay|qua|trai|chiec|cu|bong|doi|ngoi)$/.test(c))), a = tach(dau), b = tach(cuoi), chung = [...a].filter(x => b.has(x)).length, giong = chung / Math.max(1, a.size, b.size);
        return giong >= .7 ? 'Trời đất, y chang luôn! Nhà này thần giao cách cảm.' : giong >= .25 ? 'Còn dính lại chút xíu. Vậy cũng giỏi rồi.' : `Từ “${dau}” mà ra “${cuoi}”. Tam sao thất bản đúng nghĩa!`;
    }
    const VeNaoChung = () => typeof VeNao !== 'undefined' ? VeNao : require('./vedoan-nao.js');
    /** Gói cả tờ giấy thành một chuỗi: bớt điểm thừa, vẫn quá dài thì bớt thêm. */
    function goiTranh(tranh, tran = 15000) {
        const V = VeNaoChung(); if (!tranh.net.length) return '';
        for (let e = 1.5, lan = 0; ; e *= 1.8, lan++) {
            const s = 'vp' + tranh.giay + ';' + tranh.net.map(n => 'b' + n.m.toString(32) + n.c + V.goiDiem(V.bot(n.p, e))).join(';');
            if (s.length <= tran) return s; if (lan > 6) return s.slice(0, s.lastIndexOf(';', tran));
        }
    }
    const moTranh = c => VeNaoChung().ap({ net: [], giay: 0 }, String(c).slice(1));
    const sachCau = t => String(t ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);

    // ---------- Bắt đầu ván (chủ bàn) ----------
    async function batDau(ban, t, kho, m = 'ts') {
        const ds = Object.values(ban.data.ghe || {}).filter((q, i, a) => a.findIndex(x => x.u === q.u) === i).map(q => ({ u: q.u, n: q.n }));
        if (ds.length < 3) throw new Error('Cần ít nhất ba người.');
        for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
        const cu = ban.data.van?.r || 0, r = cu + 1, gio = firebase.database.ServerValue.TIMESTAMP, ref = db.ref('choiBan/' + ban.ma);
        const ghi = { van: { r, s: crypto.getRandomValues(new Uint32Array(1))[0], b: gio, n: ds.length, t, m, ...(kho && { k: 1 }) }, ...Object.fromEntries(ds.map((q, i) => [`chuyen/${r}/ng/${i}`, q])), [`chuyen/${r}/buoc`]: { s: 0, b: gio } };
        if (cu) await ref.child('chuyen/' + cu).remove().catch(() => {}); // dọn sổ ván trước cho nhẹ bàn
        await ref.update(ghi);
    }

    // ---------- Màn chơi ----------
    /** o: { ban, dan(viec) làm sau khi màn đã vẽ, giay, bangMau, ganDo, veTranh, net, moSan, dongHo, gio, keu, no, mung, nhac, mau, ve(lobby), vanNua() } */
    function vao(o) {
        const { ban: b, keu, veTranh } = o, B = ChoiBan, esc = B.esc, v = b.data.van, r = v.r, N = v.n, kho = v.k === 1, t = Math.round((v.t || 150) * (kho ? 1.5 : 1)), DS = goiYDe(kho), ref = db.ref(`choiBan/${b.ma}/chuyen/${r}`);
        let d = {}, dong = false, lap = 0, khoa = '', dangNop = -1, daNop = new Set(), nhap = {}, henQua = 0, moCu = '', daCx = {}, tim = {}, g = null, macDinh = null;
        const s = o.moSan(`<header class="ve-tren"><button class="gop-nho" data-v="thoat" aria-label="Rời ván">✕</button><div class="ve-de" data-v="de"></div>${o.dongHo}<button class="gop-nho" data-v="tieng" aria-label="Âm thanh">♪</button></header>
            <ul class="ve-hang ts-hang" data-v="hang"></ul><p class="ts-cau" data-v="cau" hidden></p><div class="ve-to"><canvas data-v="ve" aria-label="Tờ giấy"></canvas><div class="ve-the" data-v="the"></div></div>${o.bangMau(false).replace('data-v="do"', 'data-v="do" hidden')}
            <div class="ts-so" data-v="so" hidden></div><div class="ts-duoi" data-v="duoi"></div>`, () => thoat(), () => d.buoc && d.buoc.s < N && toi() >= 0 ? { cau: 'Cả bàn đang chuyền tay dở. Rời ván hả?' } : null);
        const { $ } = s, toi = () => choCua(d.ng, b.uid), ten = p => d.ng?.[p]?.u === b.uid ? 'Bạn' : d.ng?.[p]?.n || 'Ai đó', laChu = () => b.chu() === b.ghe;
        const thoat = () => { b.trangThai({ o: 3 }); api.dong(); o.ve(); };
        const the = html => { const x = $('the'); x.hidden = !html; if (html) x.innerHTML = html; };
        const tranhVao = c => { const tr = moTranh(c), x = $('ve'); g.moi(); g.tranh.giay = tr.giay; g.tranh.net = tr.net; g.lai(); return x; };
        const bai = (buoc, cho) => d.bai?.[buoc]?.[cho] || '';
        const nop = async (buoc, noiDung) => {
            const p = toi(); if (p < 0 || daNop.has(buoc) || !noiDung) return; daNop.add(buoc); khoa = '';
            try { await ref.child(`bai/${buoc}/${p}`).set(noiDung); } catch { if (!d.bai?.[buoc]?.[p]) { daNop.delete(buoc); khoa = ''; App.showToast('Chưa gửi được, thử bấm lại nhé.', 'error'); } }
        };
        /** Hết giờ: có gì nộp nấy, để người sau khỏi nhận tờ trắng. */
        const nopGap = buoc => nop(buoc, laVe(buoc) ? goiTranh(g.tranh) : (sachCau($('duoi').querySelector('input')?.value) ? 't' + sachCau($('duoi').querySelector('input').value) : 't' + DS[Math.floor(Math.random() * DS.length)]));

        function hang() {
            const buoc = d.buoc?.s ?? 0, xong = buoc >= N, ds = Object.entries(d.ng || {});
            $('hang').classList.toggle('dong', ds.length > 5); $('hang').innerHTML = ds.map(([p, q], i) => `<li class="${!xong && d.bai?.[buoc]?.[p] ? 'trung' : ''}${coMat(b.data.ghe, q.u, r) ? '' : ' vang'}" style="--m:${o.mau[i % 8]}"><i>${!xong && d.bai?.[buoc]?.[p] ? '✓' : esc([...q.n][0].toUpperCase())}</i><b>${q.u === b.uid ? 'Bạn' : esc(q.n)}</b></li>`).join('');
        }
        function manBuoc(buoc) {
            const p = toi(), ve = laVe(buoc), cuon = p < 0 ? -1 : cuonCua(buoc, p, N), truoc = buoc && p >= 0 ? bai(buoc - 1, nguoiGiu(buoc - 1, cuon, N)) : '', xong = p >= 0 && (daNop.has(buoc) || !!bai(buoc, p));
            s.nen.dataset.p = 'ts'; $('cau').hidden = true; $('so').hidden = true; $('ve').parentNode.hidden = false; $('do').hidden = true; $('gio').hidden = false;
            $('de').innerHTML = `<span>Bước ${buoc + 1}/${N}</span><b>${p < 0 ? 'Đợi nha' : xong ? 'Gửi rồi!' : ve ? 'Vẽ nha' : buoc ? 'Đoán tranh' : kho ? 'Viết câu' : 'Ra đề'}</b>`;
            if (p < 0 || xong) { g.moi(); the(`<b>${p < 0 ? 'Đợi ván sau nha' : 'Đã chuyền đi'}</b><span>${p < 0 ? 'Bàn đang chơi dở. Cuối ván bạn coi sổ chung với cả nhà.' : 'Đợi cả nhà làm xong là qua bước liền.'}</span>`); $('duoi').innerHTML = ''; return; }
            if (ve) {
                const cau = truoc.startsWith('t') ? truoc.slice(1) : DS[(v.s + buoc * 7 + cuon) % DS.length];
                g.moi(); macDinh(); the(''); $('do').hidden = false; $('cau').textContent = cau; $('cau').hidden = false;
                $('duoi').innerHTML = '<button class="btn btn-gold btn-lg btn-block" data-v="xong" disabled>Vẽ xong, chuyền đi</button>';
                $('duoi').querySelector('button').onclick = () => { const c = goiTranh(g.tranh); if (c) { keu('giay'); nop(buoc, c); } };
                return;
            }
            let goiY = [];
            const doiGoiY = () => { goiY = [...DS].sort(() => Math.random() - .5).slice(0, 3); the(`<span>${kho ? 'Viết một câu cho người sau vẽ.' : 'Nghĩ một đồ vật, con vật hay món ăn cho người sau vẽ.'} Bí thì chọn:</span><div class="ve-ba">${goiY.map((c, i) => `<button type="button" class="btn" data-g="${i}">${esc(c)}</button>`).join('')}</div><button type="button" class="text-button" data-g="doi">Đổi ba gợi ý khác</button>`); $('the').querySelectorAll('[data-g]').forEach(x => { x.onclick = () => { if (x.dataset.g === 'doi') { keu('lat'); doiGoiY(); return; } $('duoi').querySelector('input').value = goiY[x.dataset.g]; keu('nac'); }; }); };
            if (buoc === 0) { g.moi(); doiGoiY(); }
            else if (truoc.startsWith('v')) { the(''); tranhVao(truoc); }
            else { g.moi(); the('<b>Tờ này bị bỏ trống</b><span>Viết đại một câu cho người sau vẽ nha.</span>'); }
            $('duoi').innerHTML = `<form><input class="input-field" maxlength="60" autocomplete="off" enterkeyhint="send" aria-label="${buoc ? 'Đoán bức tranh' : 'Đề của bạn'}" placeholder="${buoc ? 'Đoán: tranh này vẽ gì?' : kho ? 'Câu của bạn' : 'Ví dụ: con mèo'}"><button class="btn btn-gold">Gửi</button></form>`;
            const o2 = $('duoi').querySelector('input'); o2.value = nhap[buoc] || ''; o2.oninput = () => { nhap[buoc] = o2.value; };
            $('duoi').querySelector('form').onsubmit = e => { e.preventDefault(); const c = sachCau(o2.value); if (!c) { o2.focus(); return; } o2.blur(); keu('giay'); nop(buoc, 't' + c); };
        }

        // ---------- Mở sổ ----------
        // Tranh tự vẽ lại từng nét. Mỗi khung chỉ vẽ thêm đoạn mới, không vẽ lại cả tờ, để máy yếu khỏi khựng.
        const tranhNho = (canvas, c, chay) => {
            const tr = moTranh(c), x = canvas.getContext('2d'), S = canvas.width;
            if (!chay || matchMedia('(prefers-reduced-motion:reduce)').matches) { veTranh(x, tr, S); return; }
            veTranh(x, { giay: tr.giay, net: [] }, S);
            const tong = tr.net.reduce((a, n) => a + n.p.length, 0), bd = performance.now(); let k = 0, da = 0; // nét đang vẽ và số điểm đã vẽ của nét đó
            let xong = 0;
            const khung = now => {
                if (dong || !canvas.isConnected) return;
                const den = Math.ceil(tong * Math.min(1, (now - bd) / 1400));
                while (k < tr.net.length && xong + da < den) {
                    const n = tr.net[k], them = Math.min(n.p.length, den - xong);
                    if (them > da) o.net(x, { ...n, p: n.p.slice(0, them) }, S, Math.max(1, da - 1));
                    da = them; if (da < n.p.length) break; xong += da; da = 0; k++;
                }
                if (den < tong) requestAnimationFrame(khung);
            };
            requestAnimationFrame(khung);
        };
        const to = (cuon, i, chay) => {
            const p = nguoiGiu(i, cuon, N), c = bai(i, p), li = document.createElement('li'); li.className = laVe(i) ? 'ts-ve' : 'ts-viet';
            li.innerHTML = `<small>${esc(ten(p))} ${i === 0 ? 'mở chuyện' : laVe(i) ? 'vẽ' : 'đoán'}</small>${!c ? '<p class="ts-trong">bỏ trống</p>' : c[0] === 'v' ? '<canvas width="480" height="480"></canvas>' : `<p>${esc(c.slice(1))}</p>`}`;
            if (c[0] === 'v') tranhNho(li.querySelector('canvas'), c, chay); return li;
        };
        const lat = m => ref.child('mo').set(m).catch(() => {});
        function manSo() {
            const m = d.mo || { b: 0, i: 0 }; $('cau').hidden = true; $('ve').parentNode.hidden = true; $('do').hidden = true; $('gio').hidden = true; $('so').hidden = false; s.nen.dataset.p = 'so';
            if (m.b >= N) return manHet();
            const chu = esc(ten(nguoiGiu(0, m.b, N))); $('de').innerHTML = `<span>Mở sổ · cuốn ${m.b + 1}/${N}</span><b>Chuyện của ${chu}</b>`;
            let ds = $('so').querySelector('ol'); if (!ds || ds.dataset.cuon !== String(m.b)) { $('so').innerHTML = `<ol data-cuon="${m.b}"></ol>`; ds = $('so').querySelector('ol'); }
            while (ds.querySelectorAll('li:not(.ts-de)').length <= m.i) { const i = ds.querySelectorAll('li:not(.ts-de)').length; ds.append(to(m.b, i, i === m.i)); keu(i ? 'lat' : 'mo'); }
            if (m.i >= N - 1 && !ds.querySelector('.ts-de')) {
                const chuoi = Array.from({ length: N }, (_, i) => bai(i, nguoiGiu(i, m.b, N))), chuViet = chuoi.filter(c => c[0] === 't').map(c => c.slice(1)), li = document.createElement('li'); li.className = 'ts-de';
                li.innerHTML = `<img src="art/3d/dau-vui.webp?v=net1" alt="Dê Lộc" width="44" height="44"><p>${esc(chuViet.length > 1 ? loiDe(chuViet[0], chuViet.at(-1)) : 'Cuốn này bí ẩn quá, tui chịu.')}</p>`; ds.append(li);
            }
            requestAnimationFrame(() => { $('so').scrollTop = $('so').scrollHeight; });
            const cuoi = m.i >= N - 1;
            $('duoi').innerHTML = `<div class="ts-cx" role="group" aria-label="Thả cảm xúc">${CX.map(([e, ten2], i) => `<button type="button" data-cx="${i}" aria-label="${ten2}">${e}</button>`).join('')}</div>${laChu() ? `<button class="btn btn-gold btn-lg btn-block" data-v="lat">${!cuoi ? 'Lật tiếp' : m.b < N - 1 ? 'Cuốn kế' : 'Xong, coi lại cả sổ'}</button>` : `<p>Đợi ${esc(b.data.ghe?.[b.chu()]?.n || 'chủ bàn')} lật tiếp.</p>`}`;
            const nutLat = $('duoi').querySelector('[data-v=lat]'); if (nutLat) nutLat.onclick = () => { nutLat.disabled = true; lat(!cuoi ? { b: m.b, i: m.i + 1 } : { b: m.b + 1, i: 0 }); };
            $('duoi').querySelectorAll('[data-cx]').forEach(x => { x.onclick = () => { const gan = daCx[b.ghe]?.n || 0; ref.child('cx/' + b.ghe).set({ e: Number(x.dataset.cx), n: gan + 1, b: m.b }).catch(() => {}); }; });
        }
        function bay(e) {
            const x = document.createElement('span'); x.className = 'ts-bay'; x.textContent = CX[e][0]; x.style.left = 10 + Math.random() * 75 + '%'; s.nen.append(x); setTimeout(() => x.remove(), 1800);
        }
        /** Một cuốn thành ảnh dài kiểu cuộn giấy sơn mài, gửi cho cả nhà. */
        async function luu(cuon, nut) {
            await document.fonts.load('900 60px "Phudu"', 'Tam sao').catch(() => {});
            const chuoi = Array.from({ length: N }, (_, i) => ({ p: nguoiGiu(i, cuon, N), c: bai(i, nguoiGiu(i, cuon, N)), i })).filter(x => x.c), W = 900, c = document.createElement('canvas'), x = c.getContext('2d');
            const dong2 = (chu, rong) => { const ds = []; let h = ''; for (const tu of chu.split(' ')) { const thu = h ? h + ' ' + tu : tu; if (x.measureText(thu).width > rong && h) { ds.push(h); h = tu; } else h = thu; } if (h) ds.push(h); return ds; };
            x.font = '700 38px "Be Vietnam Pro"'; const khoi = chuoi.map(k => k.c[0] === 'v' ? { ...k, cao: 560 } : { ...k, dong: dong2(k.c.slice(1), W - 200), cao: 0 }); for (const k of khoi) if (!k.cao) k.cao = 96 + k.dong.length * 50;
            c.width = W; c.height = 190 + khoi.reduce((a, k) => a + k.cao + 24, 0) + 90;
            const nen = x.createLinearGradient(0, 0, 0, c.height); nen.addColorStop(0, '#a30d16'); nen.addColorStop(1, '#4a040a'); x.fillStyle = nen; x.fillRect(0, 0, W, c.height); x.strokeStyle = '#ffcf6a'; x.lineWidth = 6; x.strokeRect(22, 22, W - 44, c.height - 44);
            x.textAlign = 'center'; x.fillStyle = '#ffe08a'; x.font = '900 60px Phudu'; x.fillText('TAM SAO THẤT BẢN', W / 2, 108); x.fillStyle = '#fff3cf'; x.font = '600 30px "Be Vietnam Pro"'; x.fillText(`Chuyện của ${d.ng[nguoiGiu(0, cuon, N)]?.n || 'cả nhà'}`, W / 2, 156);
            let y = 190; const hinh = document.createElement('canvas'); hinh.width = hinh.height = 480;
            for (const k of khoi) {
                x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(70, y, W - 140, k.cao, 22); x.fill(); x.fillStyle = '#8a5230'; x.font = '600 26px "Be Vietnam Pro"'; x.fillText(`${d.ng[k.p]?.n || 'Ai đó'} ${k.i === 0 ? 'mở chuyện' : laVe(k.i) ? 'vẽ' : 'đoán'}`, W / 2, y + 42);
                if (k.c[0] === 'v') { veTranh(hinh.getContext('2d'), moTranh(k.c), 480); x.drawImage(hinh, (W - 480) / 2, y + 60); } else { x.fillStyle = '#4a0a10'; x.font = '700 38px "Be Vietnam Pro"'; k.dong.forEach((h, i) => x.fillText(h, W / 2, y + 96 + i * 50)); }
                y += k.cao + 24;
            }
            x.fillStyle = '#ffe08a'; x.font = '600 30px "Be Vietnam Pro"'; x.fillText(location.host || 'lixi-may-man.web.app', W / 2, c.height - 52);
            const blob = await new Promise(rs => c.toBlob(rs, 'image/png')), tep = blob && new File([blob], 'tam-sao-tet.png', { type: 'image/png' });
            try { if (tep && navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep], text: 'Tam sao thất bản nhà mình nè.' }); return; } } catch (error) { if (error.name === 'AbortError') return; }
            Hoi.kit.savePng(c, 'tam-sao-tet.png'); nut.textContent = 'Đã lưu về máy';
        }
        function manHet() {
            const nhat = Object.entries(tim).sort((a, c) => c[1] - a[1])[0];
            $('de').innerHTML = '<span>Hết ván</span><b>Cả sổ nè</b>';
            $('so').innerHTML = `<ul class="ts-cuon">${Array.from({ length: N }, (_, c) => { const dau = bai(0, nguoiGiu(0, c, N)); return `<li><div><b>${esc(ten(nguoiGiu(0, c, N)))}${nhat && Number(nhat[0]) === c ? ' · được thả tim nhiều nhất' : ''}</b><span>${esc(dau ? dau.slice(1) : 'bỏ trống')}</span></div><button type="button" class="btn" data-luu="${c}">Lưu ảnh</button></li>`; }).join('')}</ul>`;
            $('so').querySelectorAll('[data-luu]').forEach(x => { x.onclick = () => luu(Number(x.dataset.luu), x); });
            $('duoi').innerHTML = '<div data-v="cho"></div><button type="button" class="text-button" data-v="ra">Về bàn</button>';
            $('duoi').querySelector('[data-v=ra]').onclick = thoat; choVan();
            keu('win'); o.mung(2, $('de'));
        }
        // Khách bấm "Sẵn sàng" (mục x của ghế), chủ bàn thấy được mấy người rồi mới mở ván nữa.
        function choVan() {
            const x = $('duoi').querySelector('[data-v=cho]'); if (!x) return;
            const dau = r % 9 + 1, ghe = b.data.ghe || {}, chu = b.chu(), khach = Object.entries(ghe).filter(([i, q]) => Number(i) !== chu && q.r === r && q.o === 1), du = khach.filter(([, q]) => q.x === dau).length, roi = ghe[b.ghe]?.x === dau, k = `${laChu()}:${du}/${khach.length}:${roi}`;
            if (x.dataset.k === k) return; x.dataset.k = k;
            x.innerHTML = laChu() ? `<button type="button" class="btn btn-gold btn-lg btn-block">Ván nữa</button>${khach.length ? `<p>Sẵn sàng ${du}/${khach.length}</p>` : ''}` : roi ? `<p>Đã sẵn sàng. Đợi ${esc(ghe[chu]?.n || 'chủ bàn')} mở ván.</p>` : '<button type="button" class="btn btn-gold btn-lg btn-block">Sẵn sàng ván nữa</button>';
            const n = x.querySelector('button'); if (n) n.onclick = () => { n.disabled = true; if (!laChu()) { b.trangThai({ x: dau }); return; } o.vanNua().catch(() => { n.disabled = false; App.showToast('Chưa mở được ván mới. Đợi vài giây rồi bấm lại nhé.', 'error'); }); };
        }

        function nhip() {
            if (dong || !d.buoc || !d.ng) return; const buoc = d.buoc.s, now = B.bayGio();
            if (buoc >= N) { const m = d.mo || { b: 0, i: 0 }, k = `so:${m.b}:${m.i}:${laChu()}`; if (k !== khoa) { if (!khoa.startsWith('so:')) { o.nhac('', 0); keu('chieng'); } khoa = k; hang(); manSo(); } return; }
            const p = toi(), xong = p >= 0 && (daNop.has(buoc) || !!bai(buoc, p)), k = `${laVe(buoc) ? 've' : 'viet'}:${buoc}:${xong}:${p}`;
            if (k !== khoa) { const moi = !khoa.includes(`:${buoc}:`); khoa = k; manBuoc(buoc); if (moi) { keu('trongcon'); try { navigator.vibrate?.(60); } catch { /* máy không rung */ } } hang(); }
            const tong = giayBuoc(buoc, t), con = typeof d.buoc.b === 'number' ? d.buoc.b + tong * 1000 - now : tong * 1000; o.gio($('gio'), con, tong);
            if (p >= 0 && !xong && con <= 0) nopGap(buoc);
            // Ai cũng đẩy được sang bước kế; chủ bàn đẩy trước, máy khác đợi thêm một nhịp phòng chủ bàn rớt mạng.
            if (!quaBuoc(d, b.data.ghe, r, t, now)) henQua = 0; else if (!henQua) henQua = now + (laChu() ? 500 : 2000 + Math.random() * 800);
            else if (now >= henQua) { henQua = now + 3000; ref.child('buoc').set({ s: buoc + 1, b: firebase.database.ServerValue.TIMESTAMP }).catch(() => {}); }
        }
        const nghe = snap => {
            if (dong) return; d = snap.val() || {};
            for (const [i, q] of Object.entries(d.cx || {})) { const cu = daCx[i]; daCx[i] = q; if (cu === undefined && moCu === '') continue; if (cu?.n !== q.n) { bay(q.e); tim[q.b] = (tim[q.b] || 0) + 1; keu('hat', { vol: .5 }); } }
            moCu = 'roi'; hang(); nhip();
        };
        const api = {
            r, get tranh() { return g?.tranh; }, get buoc() { return d.buoc?.s; }, get cho() { return toi(); },
            doi(phan) { if (phan === 'ghe') { hang(); if (khoa.startsWith('so:')) { khoa = ''; } choVan(); nhip(); } },
            dong() { if (dong) return; dong = true; clearInterval(lap); ref.off('value', nghe); g?.bo(); s.dong(true); o.dong?.(); }
        };
        s.bo = () => api.dong();
        b.trangThai({ r, o: 1, s: 0, h: 0 }); the('<b>Tam sao thất bản!</b><span>Ra đề, chuyền nhau vẽ rồi đoán. Cuối ván mở sổ cười chung.</span>');
        // Dựng màn qua vài khung hình: khung đầu hiện ngay, tờ giấy và dữ liệu vào sau, máy yếu không đứng hình.
        o.dan(() => {
            if (dong) return;
            g = o.giay($('ve'), { duoc: () => !dong && khoa.startsWith('ve:') && daNop.has(d.buoc.s) === false, sua: () => { const x = $('duoi').querySelector('[data-v=xong]'); if (x) x.disabled = !g.tranh.net.length; } }); macDinh = o.ganDo($('do'), g);
            o.dan(() => { if (dong) return; o.nhac('hoi'); ref.on('value', nghe); lap = setInterval(nhip, 250); });
        });
        return api;
    }
    return { CAU, goiYDe, CX, laVe, giayBuoc, cuonCua, nguoiGiu, choCua, coMat, quaBuoc, loiDe, goiTranh, moTranh, sachCau, batDau, vao };
})();
if (typeof module !== 'undefined') module.exports = TamSao;
