// Mẹ đếm tới ba! (tên cũ Dê chạy Tết): màn chơi, sảnh, đua nhiều máy. Luật ở chay-core.js, cảnh 3D ở chay-canh.js (chỉ tải khi vào chơi).
const Chay = (() => {
    const C = ChayCore, B = ChoiBan, kit = Hoi.kit, khoa = 'lixi-chay-v1', esc = B.esc;
    const vn = n => Math.round(n).toLocaleString('vi-VN'), giay = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' giây';
    const ao = [
        ['son', 'Áo dài son', '#c30811', false, 0], ['ngoc', 'Áo ngọc bích', '#0c8a5c', false, 120], ['hong', 'Áo hoa đào', '#ff5f95', false, 160], ['cham', 'Áo chàm, đội nón', '#1f54c4', true, 220],
        ['tim', 'Áo tím Huế', '#7a2cb0', true, 260], ['vang', 'Áo hoàng bào', '#f0a010', false, 400], ['den', 'Áo đại ca', '#26222e', false, 600]
    ];
    const mauGhe = ['#ff5f95', '#0c8a5c', '#1f54c4', '#f0a010', '#7a2cb0', '#ff7a1a', '#12a5b5', '#8a5a34'];
    let nho = { ky: 0, ten: '', ao: 'son', co: ['son'], thang: [], day: false, ngay: {} };
    try { nho = { ...nho, ...JSON.parse(localStorage.getItem(khoa)) }; } catch { /* Trình duyệt chặn lưu trữ. */ }
    const luu = () => { try { localStorage.setItem(khoa, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    const homNay = () => { const d = kit.today(); if (nho.ngay?.d !== d) { nho.ngay = { d, luot: 0, cao: 0 }; luu(); } return nho.ngay; };
    const keu = (ten, o) => { try { Sound.play(ten, o); } catch { /* Không có tiếng vẫn chơi được. */ } };
    const not = (bac, o) => { try { Sound.note(bac, o); } catch { /* như trên */ } };
    const nhac = (ten, muc) => { try { if (muc !== undefined) Nhac.level(muc); else App.gameMusic(ten); } catch { /* như trên */ } };
    const maHinh = id => id === 'ba' ? 'me' : id; // hàng 'ba' giờ là Mẹ, giữ mã cũ để ai thắng rồi vẫn còn
    // Mẹ gọi bằng giọng thu sẵn (tools/giong, vai "me"); câu chưa thu thì nhờ giọng của máy. Chữ luôn hiện trên màn.
    // cham ngắn: tiếng tới trễ thì bỏ, đừng đếm lệch với chữ.
    const noiMe = (chu, nhanhCham = 1, thu = chu, to = 1.5) => { try { if (Sound.on && !Giong.cau('me', thu, { cham: 350, to })) Giong.noi(chu, { cao: 1.15, nhanh: nhanhCham }); } catch { /* Không có giọng đọc. */ } };
    const rungMay = x => { if (!kit.calm()) try { navigator.vibrate?.(x); } catch { /* Máy không rung. */ } };

    const hoi = new URLSearchParams(location.search); let moi = null;
    if (hoi.get('hoi') === 'dechay') {
        const ma = B.sach(hoi.get('ban') || ''), moc = Number(hoi.get('moc'));
        if (!B.dung(ma) && Number.isInteger(moc) && moc > 0 && moc < 1e6) moi = { k: 'thach', moc, ten: B.tenSach(hoi.get('ten')) || 'Bạn của bạn', ngay: hoi.get('ngay') };
    }

    // ---------- Màn chơi phủ kín ----------
    let van = null, canhMo = null;
    const taiCanh = bao => canhMo ||= import('./chay-canh.js?v=viec1').then(async m => ({ m, kho: await m.tai(bao) })).catch(error => { canhMo = null; throw error; });
    function choi(o = {}) { // o: {kieu: 'dai'|'ngay'|'ho'|'ban', doi, ban, r, seed, moc, xong}
        van?.dong(true);
        const nen = document.createElement('div'); nen.className = 'chay-san'; nen.setAttribute('role', 'dialog'); nen.setAttribute('aria-modal', 'true'); nen.setAttribute('aria-label', 'Mẹ đếm tới ba');
        nen.innerHTML = `<canvas class="chay-ve" tabindex="0" aria-label="Đường chạy. Mũi tên trái phải để đổi làn, lên để nhảy, xuống để trượt."></canvas>
            <div class="chay-mua" data-c="mua" aria-hidden="true" hidden>${Array.from({ length: 10 }, (_, i) => `<i style="left:${(i * 37 + 5) % 96}%;--t:${1.5 + i % 4 * .3}s;--tre:${-(i * .43 % 2).toFixed(2)}s"></i>`).join('')}</div>
            <div class="chay-viec" data-c="viec" hidden><span>Mẹ giao: <span data-c="viecten"></span></span><b data-c="viecso"></b></div>
            <div class="chay-tren"><button class="gop-nho" data-c="thoat" aria-label="Thoát">✕</button><div class="chay-diem"><b data-c="diem">0</b><span data-c="phu"></span></div><div class="chay-xu"><img src="art/3d/h-xu.webp?v=tro4" alt="Xu"><b data-c="xu">0</b></div><button class="gop-nho" data-c="tieng" aria-label="Âm thanh">♪</button></div>
            <div class="chay-dua" data-c="dua" hidden></div><ul class="chay-bua" data-c="bua" aria-hidden="true"></ul><p class="chay-hien" data-c="hien" role="status"></p><p class="chay-dem" data-c="dem" hidden></p>
            <div class="chay-cauhoi" data-c="cauhoi" hidden></div><div class="chay-me" data-c="me" role="status" hidden><img src="art/3d/n-me-gat.webp?v=me1" alt="Mẹ"><b data-c="loi"></b></div><button class="btn btn-gold chay-nem" data-c="nem" hidden></button><p class="chay-day" data-c="day" hidden></p>
            <div class="chay-tai" data-c="tai"><img src="art/3d/dau-cool.webp?v=net1" alt=""><b>Đang dọn đường cho dê…</b><i><u data-c="thanh"></u></i></div>
            <div class="chay-tu" data-c="tu" hidden></div><div class="gop-ket" data-c="ket" hidden></div>`;
        document.body.append(nen); document.body.classList.add('gop-dang-choi');
        const $ = s => nen.querySelector(`[data-c=${s}]`), ve = nen.querySelector('canvas');
        const dua = o.kieu === 'ho' || o.kieu === 'ban' ? 1000 : 0, seed = o.seed ?? (o.kieu === 'ngay' ? C.hash('chay-' + kit.today()) : crypto.getRandomValues(new Uint32Array(1))[0]);
        // Chạy tự do thì việc mẹ giao làm dở được giữ sang lượt sau; đường hôm nay và kèo thách ai cũng bắt đầu như nhau.
        const giu = (!o.kieu || o.kieu === 'dai') && !o.moc ? (nho.viec ||= { bo: crypto.getRandomValues(new Uint32Array(1))[0], thu: 0, co: 0 }) : null;
        const nhoViec = () => { if (!giu || !g.viec) return; giu.thu = g.viec.so; giu.co = g.viec.k === 'sach' ? 0 : g.viec.co; luu(); };
        let g = C.tao({ seed, dua, giu }), canh = null, che = 'tai', khung = 0, truoc = 0, t = 0, dongRoi = false, dangHoi = false, chuoi = 0, chuoiLuc = 0, duoi = 1, dau = 0, guiLuc = 0, mucNhac = -1, tb = 16, chat = 1, demKhung = 0, xoay = .4, xoayTay = 0, nemDaNhan = {}, hetLuc = 0;
        const doi = o.doi && { ...o.doi, g: C.tao({ seed, dua, nhanh: o.doi.nhanh }), nemLuc: 9 + Math.random() * 6 }; if (doi) doi.may = C.may(doi.g, Math.random, doi.sai);
        const banGhe = () => Object.entries(o.ban?.data.ghe || {}).filter(([i, s]) => Number(i) !== o.ban.ghe && s.r === o.r).map(([i, s]) => [Number(i), s]); const noi = {};
        const aoNay = () => ao.find(a => a[0] === nho.ao) || ao[0];
        const kichThuoc = new ResizeObserver(() => canh?.co()); kichThuoc.observe(ve);
        // Bảng mẹ gọi: lời dặn lúc xuất phát, và đếm "một, hai, hai rưỡi…" suốt lúc mẹ áp sát.
        let meHen = 0, demMuc = 0;
        const meNoi = (chu, { lop = '', lau = 2200, doc = chu, toc = 1, thu = chu } = {}) => { const e = $('me'); $('loi').textContent = chu; e.className = 'chay-me ' + lop; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; $('day').hidden = true; clearTimeout(meHen); if (lau) meHen = setTimeout(() => { e.hidden = true; }, lau); if (doc) noiMe(doc, toc, thu, lop === 'ba' ? 2.1 : 1.5); };
        const DEM = [null, ['Một!', 'Một!', 1], ['Hai!', 'Hai!', 1], ['Hai rưỡi…', 'Hai rưỡi', .85], ['Hai… bảy lăm…', 'Hai, bảy mươi lăm', .8]];
        // Tải trước mọi câu của mẹ để lúc đếm bật tiếng ngay.
        if (!dua) try { Giong.cho('me', [...DEM.slice(1).map(d => d[0]), 'BA!', 'Thôi, tha lần này!', 'Ăn dép nè!', 'Giỏi! Mưa lộc nè!', ...C.loiMe]); } catch { /* Không có tiếng vẫn chơi được. */ }
        function demMe() {
            if (dua || che !== 'choi') return;
            const con = g.ganDuoi, muc = con <= 0 ? 0 : con > 5 ? 1 : con > 3.4 ? 2 : con > 1.7 ? 3 : 4;
            if (muc === demMuc) return; const truoc = demMuc; demMuc = muc;
            if (!muc) { if (truoc) meNoi('Thôi, tha lần này!', { lop: 'tha', lau: 1600, doc: 'Thôi tha lần này' }); return; }
            const [chu, doc, toc] = DEM[muc], goi = muc === 1 && nho.ten ? `${nho.ten} ơi! ` : '';
            meNoi(goi + chu, { lop: 'dem', lau: 0, doc: goi + doc, toc, thu: chu }); keu('trong', { vol: .55 });
        }
        let hienHen = 0; const hien = (chu, lop = '') => { const e = $('hien'); e.textContent = chu; e.className = 'chay-hien ' + lop; void e.offsetWidth; e.classList.add('bat'); clearTimeout(hienHen); hienHen = setTimeout(() => e.classList.remove('bat'), 1300); };

        // ---------- Tủ áo, chờ xuất phát ----------
        function tuAo() {
            che = 'sanh'; nen.classList.add('o-tu'); const h = $('tu'); h.hidden = false; let i = Math.max(0, ao.findIndex(a => a[0] === nho.ao));
            const ve2 = () => {
                const a = ao[i], co = nho.co.includes(a[0]), du = kit.seeds >= a[4]; canh.thayDe(a[2], a[3]);
                h.innerHTML = `<div class="chay-ao"><button class="gop-nho" data-a="-1" aria-label="Áo trước">‹</button><div><b>${a[1]}</b><span>${co ? (nho.ao === a[0] ? 'Đang mặc' : 'Đã có trong tủ') : `${a[4]} hạt dưa, bạn có ${vn(kit.seeds)}`}</span></div><button class="gop-nho" data-a="1" aria-label="Áo sau">›</button></div>
                    ${co ? '<button class="btn btn-gold btn-lg" data-a="chay">Chạy!</button>' : `<button class="btn btn-gold btn-lg" data-a="mua" ${du ? '' : 'disabled'}>${du ? 'Mua áo này' : 'Chưa đủ hạt dưa'}</button><button class="btn" data-a="cu">Mặc áo cũ, chạy luôn</button>`}`;
                h.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => {
                    const k = b.dataset.a; if (k === '1' || k === '-1') { i = (i + Number(k) + ao.length) % ao.length; if (nho.co.includes(ao[i][0])) { nho.ao = ao[i][0]; luu(); } keu('vut', { vol: .5 }); ve2(); h.querySelector(`[data-a="${k}"]`)?.focus(); return; }
                    if (k === 'mua') { kit.earn(-a[4]); nho.co.push(a[0]); nho.ao = a[0]; luu(); keu('win'); try { Vfx.celebrate(2, h.querySelector('.chay-ao')); } catch { /* không có hiệu ứng */ } ve2(); return; }
                    if (k === 'cu') canh.thayDe(aoNay()[2], aoNay()[3]); h.hidden = true; nen.classList.remove('o-tu'); xuatPhat();
                }; });
                h.querySelector('.btn-gold')?.focus({ preventScroll: true });
            }; ve2();
        }
        const cho = ms => new Promise(r => setTimeout(r, ms));
        async function xuatPhat() {
            che = 'dem'; $('phu').textContent = phu(); ve.focus({ preventScroll: true }); if (dua) $('dua').hidden = false;
            const hop = $('dem'), dem = async chu => { if (dongRoi) return; hop.hidden = false; hop.textContent = chu; hop.style.animation = 'none'; void hop.offsetWidth; hop.style.animation = ''; keu(chu === 'Chạy!' ? 'be' : 'trong', { vol: .8 }); };
            if (o.kieu === 'ban') { // mọi máy xuất phát theo giờ máy chủ
                const luc = o.b + 5000; for (const n of [3, 2, 1]) { const con = luc - n * 1000 - B.bayGio(); if (con > 0) await cho(con); if (dongRoi) return; if (luc - B.bayGio() > (n - 1) * 1000) await dem(String(n)); } const con = luc - B.bayGio(); if (con > 0) await cho(con);
            } else for (const n of dua ? ['3', '2', '1'] : []) { await dem(n); await cho(700); }
            if (dongRoi) return; await dem('Chạy!'); setTimeout(() => { hop.hidden = true; }, 600);
            che = dangHoi ? 'nghi' : 'choi'; dau = performance.now(); truoc = dau; g.lay(); nhac('gay'); mucNhac = -1; if (!nho.day) dayChoi(); else if (!dua) meNoi(C.loiMe[Math.floor(Math.random() * C.loiMe.length)]);
            if (o.kieu === 'ban') o.ban.trangThai({ r: o.r, h: 0, x: 0, s: 0, o: 1 });
        }
        const phu = () => o.kieu === 'ngay' ? 'Đường hôm nay' : o.kieu === 'ho' ? `Đua với ${o.doi.name}` : o.kieu === 'ban' ? 'Đua cả bàn' : o.moc ? `Vượt ${o.moc.ten}: ${vn(o.moc.diem)}` : nho.ky ? `Kỷ lục ${vn(nho.ky)}` : 'Lượt đầu tiên';
        function dayChoi() {
            const cam = matchMedia('(pointer:coarse)').matches, buoc = cam ? ['Vuốt trái, phải để đổi làn', 'Vuốt lên để nhảy', 'Vuốt xuống để trượt'] : ['← → để đổi làn', '↑ để nhảy', '↓ để trượt']; let i = 0; const e = $('day');
            buoc.unshift('Dê tự chạy, bạn né và nhặt xu');
            const tiep = () => { if (dongRoi || che !== 'choi' || i >= buoc.length) { e.hidden = true; if (i >= buoc.length) { nho.day = true; luu(); } return; } e.textContent = buoc[i++]; e.hidden = !$('me').hidden; setTimeout(tiep, 2300); }; tiep();
        }

        // ---------- Chuyện xảy ra trên đường ----------
        const viTri = (x, y, d) => { const r = ve.getBoundingClientRect(), p = canh.chieu(x, y, d); return [r.left + p[0], r.top + p[1]]; };
        function xay(e) {
            const X = g.x, Y = g.y + 1, Z = -g.d;
            if (e.k === 'xu') { chuoi = t - chuoiLuc < .75 ? Math.min(14, chuoi + 1) : 0; chuoiLuc = t; not(2 + chuoi, { vol: .5 }); canh.phun(X, Y, Z - .3, 5, { mau: ['#ffd263', '#fff3c0'], luc: 2.4, len: 1.6, co: .2, song: .4, vz: -g.v * .8 }); }
            else if (e.k === 'bao') { keu('xu'); hien('Lì xì! +10 xu'); canh.phun(X, Y, Z, 22, { mau: ['#ffd263', '#ff5a3a', '#fff'], luc: 4, vz: -g.v * .8 }); }
            else if (e.k === 'bua') { const k = e.q.k; keu(k === 'phaobay' ? 'phao' : 'dung'); canh.phun(X, Y, Z, 26, { mau: ['#7fe8ff', '#ffd263', '#fff'], luc: 5, vz: -g.v * .8 }); hien({ namcham: 'Nam châm hút xu', non: 'Nón lá đỡ một lần', phaobay: 'Bay lên nào!', hoa2: 'Lộc nhân đôi', nem: 'Có câu hỏi để ném!' }[k], 'to'); rungMay(30); }
            else if (e.k === 'nhay') { keu('bop', { vol: .6 }); canh.phun(X, .15, Z, 5, { mau: ['#c9a58a'], luc: 1.6, len: .8, co: .3, song: .35 }); }
            else if (e.k === 'truot') keu('vut', { vol: .6 }); else if (e.k === 'sang') keu('vut', { vol: .28, pitch: 1.3 });
            else if (e.k === 'dat') { keu('roi', { vol: .4 }); canh.phun(X, .12, Z, 8, { mau: ['#d9b89a', '#a88'], luc: 2.2, len: .7, co: .34, song: .4 }); }
            else if (e.k === 'suyt') { hien(['Suýt!', 'Né đẹp!', 'Hú hồn!', 'Lách như xe ôm!'][g.suyt % 4] + ' +10', 'suyt'); keu('dung', { vol: .5 }); }
            else if (e.k === 'vap' || e.k === 'quet') { rung(.8); keu('loi'); hien(e.k === 'vap' ? 'Vấp rồi!' : 'Quẹt xe!', 'xau'); rungMay([40, 40, 40]); canh.phun(X, Y, Z, 16, { mau: ['#fff', '#ffcf7a'], luc: 5 }); }
            else if (e.k === 'khien') { rung(.6); keu('manh'); hien('Nón đỡ giùm một cú'); canh.phun(X, Y, Z, 26, { mau: ['#e0b04a', '#fff'], luc: 6 }); }
            else if (e.k === 'va') { rung(1); keu('loi'); hien('Té rồi, dậy chạy tiếp!', 'xau'); rungMay([60, 40, 60]); canh.phun(X, Y, Z, 20, { mau: ['#fff', '#ff8a4a'], luc: 5 }); }
            else if (e.k === 'depnem') { keu('vut', { pitch: .7 }); meNoi('Ăn dép nè!', { lop: 'nem', lau: 1200 }); rungMay(20); }
            else if (e.k === 'depne') { keu('dung', { vol: .6 }); hien('Né dép, mẹ tha! +25', 'suyt'); canh.phun(e.l * C.LAN, .2, Z, 10, { mau: ['#ffc414', '#d9b89a'], luc: 3, len: 1, co: .3, song: .4 }); }
            else if (e.k === 'deptrung') { rung(.8); keu('loi'); hien('Trúng dép!', 'xau'); rungMay([40, 40, 40]); canh.phun(X, Y, Z, 16, { mau: ['#ffc414', '#fff'], luc: 5 }); demMuc = 0; }
            else if (e.k === 'khu') { hien(C.khu[e.n % 3], 'to'); keu('chieng'); }
            else if (e.k === 'xongviec') { keu('win'); rungMay(30); hien('Xong việc! +100', 'to'); if (!(g.ganDuoi > 0)) meNoi('Giỏi! Mưa lộc nè!', { lop: 'tha', lau: 1800 }); $('mua').classList.toggle('it', tb > 17.3 || !!window.May?.yeu); $('mua').hidden = chat < .6; /* chỉ máy đuối hẳn mới bỏ lì xì rơi */ canh.phun(X, Y + 1, Z, 30, { mau: ['#ffd263', '#ff5a3a', '#fff3c0'], luc: 6, vz: -g.v * .8 }); }
            else if (e.k === 'het' && e.c === 'mua') $('mua').hidden = true;
            else if (e.k === 'chet') { rung(1.3); keu('thua'); rungMay([90, 50, 140]); if (!dua) meNoi('BA!', { lop: 'ba', lau: 1450, doc: 'Ba!' }); demMuc = 0; canh.phun(X, Y, Z, 34, { mau: ['#fff', '#ffd263', '#ff5a3a'], luc: 7 }); hetLuc = t; che = 'nga'; nhac('', 0); setTimeout(() => { if (!dongRoi && che === 'nga') tongKet(); }, 1500); }
            else if (e.k === 'dich') veDich();
        }
        const rung = x => { if (!kit.calm()) canh.rung(x); };
        function trungHoi(ten, cau) { const e = $('cauhoi'); e.innerHTML = `<b>${esc(C.hoi[cau % C.hoi.length])}</b><span>${esc(ten)} hỏi</span>`; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; keu('be', { pitch: .8 }); g.v *= .72; clearTimeout(e._h); e._h = setTimeout(() => { e.hidden = true; }, 2300); }
        function nemDi() {
            if (che !== 'choi' || g.nem < 1) return; const cau = Math.floor(Math.random() * C.hoi.length);
            if (doi) { g.nem--; doi.g.choang = .5; doi.g.v *= .5; hien(`Bạn hỏi ${doi.name}: ${C.hoi[cau]}`); }
            else { const ds = banGhe().filter(([, s]) => s.o === 1).map(([i, s]) => [i, s, noi[i]?.d ?? s.h]).sort((a, b) => a[2] - b[2]); const dich = ds.find(q => q[2] >= g.d) || ds.at(-1); if (!dich) return; g.nem--; o.ban.nem(dich[0], cau, o.r); hien(`Bạn hỏi ${dich[1].n}: ${C.hoi[cau]}`); }
            keu('vut'); nutNem();
        }
        // Chỉ ghi lên màn khi chữ thật sự đổi: ghi mỗi khung thì trình duyệt phải dàn trang 60 lần mỗi giây, máy yếu thấy giật.
        const daGhi = {}, ghiChu = (k, chu) => { chu = String(chu); if (daGhi[k] === chu) return false; daGhi[k] = chu; $(k).textContent = chu; return true; };
        const nutNem = () => { const b = $('nem'); b.hidden = !dua || g.nem < 1; b.textContent = `Hỏi khó đối thủ${g.nem > 1 ? ' ×' + g.nem : ''}`; };
        function onBan(phan) { // tin từ bàn đua
            if (phan === 'nem' && che === 'choi') for (const [tu, q] of Object.entries(o.ban.data.nem?.[o.ban.ghe] || {})) { if (q.r !== o.r) continue; const cu = nemDaNhan[tu] || 0; if (q.n > cu) { nemDaNhan[tu] = q.n; trungHoi(o.ban.data.ghe?.[tu]?.n || 'Ai đó', q.q); } }
            if (phan === 'ghe') { const con = new Set(banGhe().map(q => q[0])); for (const i in noi) if (!con.has(Number(i))) { canh?.boKhac('g' + i); delete noi[i]; } for (const [i, s] of banGhe()) { const n = noi[i] ||= { d: s.h, v: 11, luc: performance.now() }; const kc = s.h - n.that; if (n.that === undefined || kc !== 0) { const now = performance.now(); if (n.that !== undefined) n.v = n.v * .5 + Math.max(0, Math.min(22, kc / Math.max(.15, (now - n.luc) / 1000))) * .5; n.that = s.h; n.luc = now; } } if (che === 'ket') bangDua(); }
        }

        // ---------- Vòng vẽ ----------
        function lap(now) {
            if (dongRoi) return; khung = requestAnimationFrame(lap); const thoi = now - truoc; const dt = Math.min(.05, Math.max(.001, thoi / 1000)); truoc = now; t += dt;
            tb += (Math.min(80, thoi) - tb) * .05; if (++demKhung > 90 && che === 'choi') { demKhung = 0; if (tb > 25 && chat > .5) { chat = Math.max(.5, chat * .82); canh.chat(chat); } }
            if (che === 'choi') { g.chay(dua ? Math.min(.25, thoi / 1000) : dt); if (doi) { doi.may(); doi.g.chay(dt); doi.g.lay(); if (t > doi.nemLuc && !doi.g.xong) { doi.nemLuc = t + 11 + Math.random() * 9; if (doi.g.d < g.d + 30) trungHoi(doi.name, Math.floor(Math.random() * C.hoi.length)); } } for (const e of g.lay()) { xay(e); if (che !== 'choi') break; } if (e2()) nutNem(); demMe(); duoi = !dua && (g.ganDuoi > 0 || g.dep || g.t < 2.6) ? 1 : 0; bang(now); }
            else if (doi && che === 'ket' && !doi.g.xong) { doi.may(); doi.g.chay(dt); doi.g.lay(); }
            const khach = [];
            if (doi) khach.push({ id: 'may', ten: doi.name, mau: { co: '#ff5f95', chu: '#0c8a5c', bac: '#1f54c4', ba: '#7a2cb0' }[doi.id], d: doi.g.d, x: doi.g.x, y: doi.g.y, v: doi.g.v, kieu: doi.g.truot > 0 ? 'truot' : doi.g.y > .02 ? 'nhay' : '' });
            for (const [i, s] of o.ban ? banGhe() : []) { const n = noi[i]; if (!n) continue; const dich = n.that + n.v * Math.min(1, (now - n.luc) / 1000); if (s.o === 1) n.d += n.v * dt + (dich - n.d) * Math.min(1, dt * 3); else n.d = s.h; const kieu = Math.round(s.x / 3), l = s.x - kieu * 3; n.y = (n.y || 0) + ((kieu === 1 ? 1.3 : 0) - (n.y || 0)) * Math.min(1, dt * 12); khach.push({ id: 'g' + i, ten: s.n, mau: mauGhe[i], d: Math.min(dua, n.d), x: l * C.LAN, y: n.y, v: s.o === 1 ? n.v : 0, kieu: s.o === 2 ? 'vui' : kieu === 1 ? 'nhay' : kieu === -1 ? 'truot' : '' }); }
            if (che === 'choi') for (let i = khach.length; i--;) if (khach[i].d < g.d - 1.6) khach.splice(i, 1); // người ở sau lưng sẽ che mất đường
            if (che === 'sanh') xoay += ((xoayTay || Math.sin(t * .7) * .55) - xoay) * Math.min(1, dt * 6);
            canh.ve(g, { t, che: che === 'sanh' ? 'sanh' : che === 'dem' && !dua ? 'choi' : 'choi', xoay, khach, dich: dua, duoi: che === 'nga' || (che === 'ket' && !dua) ? 2 : che === 'dem' && !dua ? 1 : duoi, kieu: che === 'sanh' || che === 'dem' ? 'dung' : che === 'nga' || (che === 'ket' && g.ly === 'va') ? 'nga' : che === 'ket' ? 'vui' : '' }, dt);
        }
        let nemCu = 0; const e2 = () => nemCu !== g.nem && ((nemCu = g.nem), true);
        let bangLuc = 0;
        function bang(now) {
            const m = g.bay > 0 ? 3 : dua ? (g.d > dua * .75 ? 3 : g.d > dua * .4 ? 2 : 1) : Math.min(3, Math.floor(g.d / 450)); if (m !== mucNhac) { mucNhac = m; nhac('', m); }
            if (now - bangLuc < 90) return; bangLuc = now;
            ghiChu('diem', dua ? `${Math.floor(g.d)} m` : vn(g.diem)); ghiChu('xu', g.xu);
            const w = g.viec, ow = $('viec'), an = !w || g.xong; if (ow.hidden !== an) ow.hidden = an;
            // Việc đếm theo mét thì nhảy từng 5 mét cho đỡ dàn trang liên tục
            if (w) { const co = w.k === 'sach' && w.co < w.can ? w.co - w.co % 5 : w.co; ghiChu('viecten', w.ten); if (ghiChu('viecso', `${co}/${w.can}`)) ow.style.setProperty('--con', (co / w.can).toFixed(2)); }
            const b = []; if (g.khien) b.push(['h-non', 1]); if (g.nam > 0) b.push(['h-namcham', g.nam / 9]); if (g.doi > 0) b.push(['h-hoamai', g.doi / 10]); if (g.bay > 0) b.push(['i-phao', g.bay / 5.2]);
            const ten = b.map(q => q[0]).join(); if (daGhi.bua !== ten) { daGhi.bua = ten; $('bua').innerHTML = b.map(q => `<li><img src="art/3d/${q[0]}.webp" alt=""></li>`).join(''); }
            b.forEach((q, i) => { const con = (Math.ceil(q[1] * 24) / 24).toFixed(2), li = $('bua').children[i]; if (li.dataset.con !== con) { li.dataset.con = con; li.style.setProperty('--con', con); } }); // vòng đếm giờ nhích từng nấc, không vẽ lại mỗi khung
            if (dua) { const ds = [['Bạn', g.d, aoNay()[2], 1], ...(doi ? [[doi.name, doi.g.d, '#ff5f95']] : banGhe().map(([i, s]) => [s.n, noi[i]?.d ?? s.h, mauGhe[i]]))], hang = 1 + ds.filter(q => q[1] > g.d + .01).length; $('dua').innerHTML = `<b>Hạng ${hang}</b><div>${ds.reverse().map(q => `<i class="${q[3] ? 'toi' : Math.abs(q[1] - g.d) < dua * .06 ? 'ben' : ''}" style="left:${(q[1] / dua * 100).toFixed(1)}%;--m:${q[2]}">${q[3] ? 'Bạn' : esc([...q[0]][0])}</i>`).join('')}</div>`; }
            if (o.ban && che === 'choi' && now - guiLuc > 340) { guiLuc = now; o.ban.trangThai({ r: o.r, h: Math.floor(g.d), x: g.l + (g.truot > 0 ? -3 : g.y > .3 ? 3 : 0), o: 1 }); }
        }

        // ---------- Hết lượt ----------
        function bangKet(html, gan) { const h = $('ket'); if (dua && g.xong) ghiChu('diem', `${dua} m`); $('dua').hidden = true; $('viec').hidden = true; $('mua').hidden = true; $('hien').classList.remove('bat'); h.innerHTML = `<div class="khung chay-bangket">${html}</div>`; h.hidden = false; gan(s => h.querySelector(`[data-k=${s}]`)); h.querySelector('.btn')?.focus({ preventScroll: true }); }
        function tongKet() {
            che = 'ket'; const met = Math.floor(g.d), diem = Math.floor(g.diem), ngay = o.kieu === 'ngay', kyCu = ngay ? homNay().cao : nho.ky, moiKy = diem > kyCu, vuot = o.moc && diem > o.moc.diem; const cuu = !g.cuuRoi && kit.seeds >= 50;
            const cau = g.xongViec > 1 ? `Làm được ${g.xongViec} việc, nay ngoan đó!` : C.loiMe[Math.floor(Math.random() * C.loiMe.length)]; $('me').hidden = true;
            // Mẹ nói thành tiếng câu trên bảng, chờ tiếng thua dứt; chưa có giọng thu thì chỉ hiện chữ.
            setTimeout(() => { if (!dongRoi && che === 'ket' && Sound.on) try { Giong.cau('me', cau, { cham: 900 }); } catch { /* Không có tiếng cũng được. */ } }, 500);
            const dong = vuot ? `Bạn vượt ${esc(o.moc.ten)} (${vn(o.moc.diem)}) rồi. Gửi lại cho họ đỡ buồn.` : moiKy && kyCu ? `Kỷ lục mới, hơn mốc cũ ${vn(diem - kyCu)} điểm.` : kyCu && !moiKy ? `Thiếu ${vn(kyCu - diem + 1)} điểm là phá kỷ lục. Tức không?` : `Chạy được ${vn(met)} mét thì mẹ đếm tới ba.`;
            const ghi = () => { if (tongKet.xong) return; tongKet.xong = true; nhoViec(); if (ngay) { const n = homNay(); n.luot++; n.cao = Math.max(n.cao, diem); } else nho.ky = Math.max(nho.ky, diem); luu(); kit.earn(Math.min(150, g.xu * .6 + met / 40) + Math.min(60, g.xongViec * 10)); };
            const con = ngay ? 3 - homNay().luot - (tongKet.xong ? 0 : 1) : 1;
            bangKet(`<div class="chay-tom"><img src="art/3d/n-me-gat.webp?v=me1" alt="Mẹ"><p>“${esc(cau)}”</p></div><p class="gop-chuc">${esc(C.chucCua(met))}</p><h2 class="gop-to" data-k="so">${vn(diem)}</h2><p class="gop-cau">${dong}</p><p class="gop-so"><span>Quãng đường <b>${vn(met)} m</b></span><span>Xu nhặt <b>${g.xu}</b></span><span>Né sát <b>${g.suyt}</b></span><span>Việc mẹ <b>${g.xongViec}</b></span></p>${giu && g.viec && g.viec.k !== 'sach' && g.viec.co ? `<p class="gop-cau">Còn <b>${g.viec.can - g.viec.co}</b> nữa là xong “${g.viec.ten}”.</p>` : ''}
                <div class="gop-nut">${cuu ? '<button class="btn btn-red" data-k="cuu">Năn nỉ mẹ (50 hạt dưa), chạy tiếp</button>' : ''}${con > 0 ? `<button class="btn btn-gold btn-lg" data-k="lai">${ngay ? `Thử lại (còn ${con} lượt)` : 'Chạy lại'}</button>` : '<p>Hết ba lượt hôm nay. Mai có đường mới.</p>'}<button class="btn" data-k="khoe">Thách bạn bè</button><div class="chay-phu"><button class="text-button" data-k="ao">Tủ áo của dê</button><button class="text-button" data-k="ra">Về sạp</button></div></div>`, q => {
                if (moiKy && diem > 200) { try { Vfx.celebrate(vuot || kyCu ? 3 : 2, q('so')); } catch { /* không có hiệu ứng */ } } try { Vfx.count(q('so'), 0, diem); } catch { /* giữ số có sẵn */ }
                if (cuu) q('cuu').onclick = () => { kit.earn(-50); $('ket').hidden = true; g.cuu(); che = 'choi'; truoc = performance.now(); nhac('gay'); mucNhac = -1; keu('be'); hien('Mẹ tha. Chạy lẹ!'); demMuc = 0; ve.focus({ preventScroll: true }); };
                if (con > 0) q('lai').onclick = () => { ghi(); lai(); }; q('ra').onclick = () => { ghi(); dong2(); }; q('ao').onclick = () => { ghi(); lai(true); };
                q('khoe').onclick = e => { ghi(); const b = e.currentTarget, ten = hoiTen(b); if (ten) B.gui('Mẹ đếm tới ba!', ngay ? `Đường hôm nay của Mẹ đếm tới ba: tôi được ${vn(diem)} điểm. Cả nước chung một con đường, bạn thử đi.` : `Tôi chạy ${vn(met)} mét thì mẹ đếm tới ba, được ${vn(diem)} điểm. Bạn trốn mẹ giỏi hơn không?`, B.link({ hoi: 'dechay', moc: diem, ten, ...(ngay ? { ngay: kit.today() } : {}) }), b); };
            }); if (!cuu) ghi(); else nen._ghi = ghi;
        }
        function hoiTen(nut) {
            if (nho.ten) return nho.ten; if (!nen.querySelector('.gop-ten')) { const f = document.createElement('form'); f.className = 'gop-ten'; f.innerHTML = '<input class="input-field" maxlength="20" placeholder="Tên bạn để đối thủ nhớ mặt" aria-label="Tên bạn" required><button class="btn btn-gold">Xong</button>'; f.onsubmit = e => { e.preventDefault(); const ten = B.tenSach(f.firstChild.value); if (!ten) return; nho.ten = ten; luu(); f.remove(); nut.click(); }; nut.after(f); f.firstChild.focus(); } return '';
        }
        function veDich() {
            che = 'ket'; nhac('', 0); const ms = Math.round(g.t * 1000); $('cauhoi').hidden = true; $('nem').hidden = true; for (let i = 0; i < 4; i++) setTimeout(() => canh.phun((i - 1.5) * 2, 4, -g.d - 1, 40, { mau: ['#ffd263', '#ff5a3a', '#7fe8c0', '#ff9ec0'], luc: 7, song: 1.4, co: .3 }), i * 180);
            if (o.kieu === 'ban') { g.ms = Math.max(1, Math.round(B.bayGio() - o.b - 5000)); o.ban.trangThai({ r: o.r, h: dua, x: 0, s: g.ms, o: 2 }); keu('win'); setTimeout(bangDua, 1100); return; }
            const thang = !doi.g.xong; g.ms = ms; keu(thang ? 'bigwin' : 'thua');
            setTimeout(() => {
                if (dongRoi) return; const d = o.doi; if (thang && !nho.thang.includes(d.id)) nho.thang.push(d.id); luu(); kit.earn(thang ? 40 : 10); const ke = thang && C.doiThu[C.doiThu.findIndex(x => x.id === d.id) + 1];
                bangKet(`<img class="gop-ketmat" src="art/3d/n-${maHinh(d.id)}-${thang ? 'ung' : 'gat'}.webp?v=${d.id === 'ba' ? 'me1' : 'tro1'}" alt=""><h2>${thang ? `Thắng ${d.name}!` : `${d.name} về trước`}</h2><p class="gop-cau">“${esc(thang ? d.lose : d.win)}”</p><p class="gop-tyso">${giay(ms)}${thang ? `, hơn ${Math.max(1, Math.round(dua - doi.g.d))} mét` : `, kém ${giay(Math.max(100, ms - doi.g.t * 1000))}`}</p><div class="gop-nut">${ke ? `<button class="btn btn-gold btn-lg" data-k="ke">Gặp ${ke.name}</button>` : ''}<button class="btn ${ke ? '' : 'btn-gold btn-lg'}" data-k="lai">${thang ? 'Đua lại' : 'Phục thù'}</button><button class="text-button" data-k="ra">Về sạp</button></div>`, q => {
                    if (thang) try { Vfx.celebrate(ke ? 3 : 4, nen.querySelector('.gop-ketmat')); } catch { /* không có hiệu ứng */ } if (ke) q('ke').onclick = () => lai(false, ke); q('lai').onclick = () => lai(); q('ra').onclick = () => dong2();
                });
            }, 1300);
        }
        function bangDua() {
            if (dongRoi || !g.ms) return; const ds = [[o.ban.ghe, { n: 'Bạn', s: g.ms, o: 2, h: dua }, 1], ...banGhe()].sort((a, b) => (b[1].o === 2) - (a[1].o === 2) || (a[1].o === 2 ? a[1].s - b[1].s : b[1].h - a[1].h)), hang = ds.findIndex(q => q[2]), chuBan = o.ban.chu() === o.ban.ghe, conChay = ds.some(q => q[1].o !== 2), lanDau = $('ket').hidden;
            bangKet(`<h2>${hang === 0 ? 'Bạn về nhất!' : `Bạn hạng ${hang + 1}`}</h2><ol class="gop-hang">${ds.map(([i, s], k) => `<li class="${k === hang ? 'toi' : ''}"><i class="chay-cham" style="--m:${mauGhe[i]}"></i><b>${esc(s.n)}</b><i>${s.o === 2 ? (ds.some(([j, q]) => j !== i && q.o === 2 && giay(q.s) === giay(s.s)) ? `${(s.s / 1000).toFixed(3).replace('.', ',')} giây` : giay(s.s)) : `${s.h} m`}</i></li>`).join('')}</ol><div class="gop-nut">${chuBan ? `<button class="btn btn-gold btn-lg" data-k="nua" ${conChay ? 'disabled' : ''}>${conChay ? 'Chờ mọi người về đích' : 'Đua ván nữa'}</button>` : '<p>Chờ chủ bàn mở ván nữa.</p>'}<button class="text-button" data-k="ra">Về bàn</button></div>`, q => {
                if (chuBan) q('nua').onclick = e => { e.currentTarget.disabled = true; o.ban.batDau().catch(() => { App.showToast('Chờ vài giây rồi bấm lại nhé.', 'error'); bangDua(); }); }; q('ra').onclick = () => dong2();
            }); if (lanDau) { kit.earn(hang === 0 ? 40 : 15); try { Vfx.celebrate(hang === 0 ? 3 : 1, nen.querySelector('h2')); } catch { /* không có hiệu ứng */ } }
        }
        function lai(coTu = false, doiMoi) { const moiO = { ...o, seed: undefined, doi: doiMoi || o.doi, tuAo: coTu }; giuLui = true; dong(true); choi(moiO); }

        // ---------- Điều khiển ----------
        let nam = null;
        ve.onpointerdown = e => { nam = [e.clientX, e.clientY, e.pointerId]; try { ve.setPointerCapture(e.pointerId); } catch { /* vẫn vuốt được */ } };
        ve.onpointermove = e => {
            if (!nam || nam[2] !== e.pointerId) return; const x = e.clientX - nam[0], y = e.clientY - nam[1];
            if (che === 'sanh') { xoayTay = (xoayTay || xoay) + x * .012; nam[0] = e.clientX; return; } if (che !== 'choi' || Math.max(Math.abs(x), Math.abs(y)) < 22) return;
            if (Math.abs(x) > Math.abs(y)) g.sang(Math.sign(x)); else if (y < 0) g.nhay(); else g.cui(); nam = [e.clientX, e.clientY, null]; // mỗi lần vuốt một lệnh
        };
        ve.onpointerup = ve.onpointercancel = () => { nam = null; };
        nen.addEventListener('keydown', e => {
            if (e.key === 'Escape') { e.preventDefault(); raSan(); return; }
            if (e.key === 'Tab') { const all = [...nen.querySelectorAll('button:not(:disabled),input,canvas')].filter(x => x.offsetParent !== null), mep = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement === mep) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); } return; }
            if (che !== 'choi' || e.repeat) { if (che === 'choi' && /^(Arrow| )/.test(e.key)) e.preventDefault(); return; }
            const k = e.key.toLowerCase(); if (k === 'arrowleft' || k === 'a') g.sang(-1); else if (k === 'arrowright' || k === 'd') g.sang(1); else if (k === 'arrowup' || k === 'w' || k === ' ') g.nhay(); else if (k === 'arrowdown' || k === 's') g.cui(); else if (k === 'e' || k === 'enter') nemDi(); else return; e.preventDefault();
        });
        $('nem').onclick = () => { nemDi(); ve.focus({ preventScroll: true }); };
        App.nutAm($('tieng')); $('tieng').addEventListener('click', () => ve.focus({ preventScroll: true }));
        $('thoat').onclick = () => raSan();
        const an = () => { if (document.hidden && che === 'choi' && !dua) { che = 'nghi'; bangKet('<h2>Dê đang thở</h2><p class="gop-cau">Họ hàng cũng dừng lại uống nước.</p><div class="gop-nut"><button class="btn btn-gold btn-lg" data-k="tiep">Chạy tiếp</button></div>', q => { q('tiep').onclick = () => { $('ket').hidden = true; g.mien = Math.max(g.mien, 1.2); truoc = performance.now(); che = 'choi'; ve.focus({ preventScroll: true }); }; }); } };
        document.addEventListener('visibilitychange', an);
        let giuLui = false;
        // Nút ✕, phím Esc và vuốt lùi (vuốt đổi làn từ mép màn rất dễ dính) đi chung một đường: đang chạy thì dừng lại hỏi trước.
        async function raSan() {
            if (che !== 'choi' && che !== 'dem' && che !== 'nghi') return dong2();
            const dung = che === 'choi'; dangHoi = true; if (dung) che = 'nghi';
            const ok = await App.ask('Đang chạy dở, về sạp luôn hả?', 'Về sạp'); dangHoi = false;
            if (ok) return dong2();
            // Đang dừng vì chính câu hỏi này thì chạy tiếp; dừng vì tắt màn thì để nút "Chạy tiếp" lo.
            if (che === 'nghi' && $('ket').hidden) { g.mien = Math.max(g.mien, 1.2); truoc = performance.now(); che = 'choi'; ve.focus({ preventScroll: true }); }
        }
        window.Lui?.lop(nen, raSan);
        const dong2 = () => { nen._ghi?.(); dong(); };
        function dong(im) {
            if (dongRoi) return; dongRoi = true; nhoViec(); cancelAnimationFrame(khung); kichThuoc.disconnect(); document.removeEventListener('visibilitychange', an); canh?.bo(); nhac(null);
            if (o.ban && che !== 'ket') o.ban.trangThai({ o: 3 }); nen.remove(); if (van === api) van = null; document.body.classList.remove('gop-dang-choi'); if (im) return; o.xong ? o.xong() : Hoi.open('dechay');
        }
        const api = { dong, onBan, get che() { return che; }, get g() { return g; }, doi, r: o.r, kieu: o.kieu }; van = api;
        (async () => {
            try {
                const { m, kho } = await taiCanh(x => { const e = nen.querySelector('[data-c=thanh]'); if (e) e.style.transform = `scaleX(${x})`; }); if (dongRoi) return; await document.fonts?.load('700 54px "Be Vietnam Pro"', 'Bao giờ cưới?').catch(() => {});
                const a = aoNay(); canh = m.dungCanh(ve, kho, { ao: a[2], non: a[3], nhe: kit.calm() || document.documentElement.dataset.canh === 'it' }); canh.datHoi(C.hoi); $('tai').hidden = true; truoc = performance.now(); khung = requestAnimationFrame(lap);
                if (o.kieu === 'ban') onBan('ghe'); if (o.kieu === 'ban' || o.tuAo === false || (o.kieu === 'dai' && !o.tuAo && !nho.ky)) xuatPhat(); else tuAo(); // người mới bấm một lần là chạy luôn
            } catch (error) { console.warn(error); if (dongRoi) return; $('tai').innerHTML = '<img src="art/3d/dau-buon.webp?v=net1" alt=""><b>Máy này chưa chạy được cảnh 3D</b><span>Kiểm tra mạng, hoặc cập nhật trình duyệt rồi thử lại. Gộp quả và các sạp khác vẫn chơi bình thường.</span><button class="btn btn-gold" data-c="ra">Về sạp</button>'; $('ra').onclick = () => dong2(); }
        })();
        return api;
    }

    // ---------- Sảnh ----------
    let ban = null, veGhe = null;
    // Việc mẹ giao còn dở: nhắc ngay ở sảnh cho có cớ chạy tiếp.
    const viecDo = () => { const q = nho.viec; if (!q?.co) return ''; const v = C.thuTuViec(q.bo)[q.thu % C.VIEC.length]; return `<p class="gop-kyluc">Việc mẹ giao còn dở: ${v.ten} ${q.co}/${v.so + v.them * Math.floor(q.thu / C.VIEC.length)}</p>`; };
    const bia = '<img class="chay-bia" src="art/3d/chay-bia.webp?v=me1" width="960" height="720" alt="Dê Lộc chạy giữa phố đèn lồng, mẹ giơ dép tổ ong đuổi theo sau">';
    function sanh(stage) {
        if (ban) { choBan(stage); return; } const n = homNay(), con = Math.max(0, 3 - n.luot), th = moi?.k === 'thach' ? moi : null, mo = Math.min(C.doiThu.length - 1, nho.thang.length);
        stage.innerHTML = `<div class="gop-sanh"><section class="gop-chinh">${bia}<div>${th ? `<h2>${esc(th.ten)} thách bạn</h2><p>Mốc phải vượt là <b>${vn(th.moc)} điểm</b>${th.ngay === kit.today() ? ' ở Đường hôm nay' : ''}. Im lặng là thua.</p><button class="btn btn-gold btn-lg" data-s="thach">Nhận kèo</button>` : `<h2>Chạy đi, mẹ đếm đó!</h2><button class="btn btn-gold btn-lg" data-s="dai">${nho.ky ? 'Chọn áo rồi chạy' : 'Chạy ngay'}</button>${viecDo()}<p>Chưa dọn nhà đã trốn đi chơi. Mẹ đầu còn cuốn lô, tay giơ dép tổ ong đuổi theo. Vấp một cái là nghe mẹ đếm: một… hai… hai rưỡi…</p><p class="gop-kyluc">${nho.ky ? `Kỷ lục của bạn ${vn(nho.ky)} điểm` : 'Chưa có kỷ lục. Chạy thử một vòng đi.'}</p>`}</div></section>
            <section class="khung"><h2>Đường hôm nay</h2><p>Hôm nay ai vào cũng chạy đúng con đường này, cùng xe, cùng xu. So điểm mới công bằng.</p><p class="gop-kyluc">${n.cao ? `Cao nhất hôm nay ${vn(n.cao)}. ` : ''}Còn ${con} lượt.</p><button class="btn btn-gold btn-block" data-s="ngay" ${con ? '' : 'disabled'}>${con ? 'Vào đường hôm nay' : 'Mai có đường mới'}</button></section>
            <section class="khung"><h2>Đua với họ hàng</h2><p>Một nghìn mét. Vấp thì đứng dậy chạy tiếp, ai về trước thì thắng.</p><div class="gop-ho">${C.doiThu.map((d, i) => `<button data-ho="${d.id}" ${i > mo ? 'disabled' : ''}><img src="art/3d/n-${maHinh(d.id)}-${nho.thang.includes(d.id) ? 'ung' : 'hoi'}.webp?v=${d.id === 'ba' ? 'me1' : 'tro1'}" alt="" loading="lazy"><b>${d.name}</b><span>${i > mo ? `Thắng ${C.doiThu[i - 1].name} trước` : nho.thang.includes(d.id) ? 'Đã thắng' : ['Vừa chạy vừa livestream', 'Bụng to, chạy bền', 'Ngày nào cũng đi bộ', 'Trùm cuối'][i]}</span></button>`).join('')}</div></section>
            <section class="khung chay-truc"><h2>Đua với người thật</h2><p>Mỗi người một điện thoại, tối đa tám dê trên một con đường. Nhặt được câu hỏi thì ném vô mặt đứa đang dẫn đầu.</p>${B.khungBan({ ten: () => nho.ten })}</section></div>`;
        const $ = s => stage.querySelector(`[data-s=${s}]`); if (th) $('thach').onclick = () => { moi = null; choi({ kieu: th.ngay === kit.today() && con ? 'ngay' : 'dai', moc: { diem: th.moc, ten: th.ten } }); }; else $('dai').onclick = () => choi({ kieu: 'dai' });
        $('ngay').onclick = () => choi({ kieu: 'ngay' }); stage.querySelectorAll('[data-ho]').forEach(b => { b.onclick = () => choi({ kieu: 'ho', doi: C.doiThu.find(d => d.id === b.dataset.ho) }); });
        B.gan(stage.querySelector('.chay-truc'), { tro: 'chay', ten: () => nho.ten, luuTen: ten => { nho.ten = ten; luu(); }, vao: b => { moi = null; vaoBan(b); choBan(stage); } });
        kit.onLeave(roiBan);
    }
    function vaoBan(b) { ban = b; b.r = b.data.van?.r || 0; b.khiDoi = doi; b.khiMat = mat; }
    Moi.them('dechay', { ten: () => nho.ten, async vao(ma, ten, con) { // khách tới từ thẻ mời
        const b = await B.vaoBan(ma, 'chay', ten); if (!con()) { b.roi(); return; }
        nho.ten = ten; luu(); moi = null; vaoBan(b); Hoi.open('dechay');
    } });
    const dangDua = () => { const v = ban?.data.van; return v && Object.entries(ban.data.ghe || {}).some(([i, s]) => Number(i) !== ban.ghe && s.r === v.r && s.o === 1); };
    function choBan(stage) {
        taiCanh().catch(() => {}); // tải sẵn cảnh trong lúc chờ để cả bàn cùng xuất phát
        veGhe = B.phongCho(stage, ban, { hoi: 'dechay', tieuDe: 'Mẹ đếm tới ba!', moi: ma => `Vào bàn đua dê ${ma} với ${nho.ten || 'mình'}. Về bét thì rửa chén.`, anh: mauGhe.map(() => 'art/3d/dau-cool.webp?v=net1'), nut: 'Vào vạch xuất phát', dangBan: dangDua, batDau: () => ban.batDau(), roi: () => { roiBan(); sanh(stage); } }); kit.onLeave(roiBan);
    }
    function roiBan() { if (ban && !van) { const b = ban; ban = null; b.roi(); } }
    function mat() { const b = ban; ban = null; van?.dong(true); b?.roi(); App.showToast('Bàn đã dọn hoặc mạng rớt. Mở bàn khác nhé.', 'error'); if (document.getElementById('screen-hoi').classList.contains('active')) Hoi.open('dechay'); }
    function doi(phan) {
        if (!ban) return; const v = ban.data.van; if (phan === 'van' && v && v.r > ban.r && typeof v.b === 'number') { ban.r = v.r; const b = ban; choi({ kieu: 'ban', ban: b, r: v.r, b: v.b, seed: v.s, xong: () => { if (ban) choBan(document.getElementById('hoi-stage')); } }); return; }
        if (van?.kieu === 'ban') van.onBan(phan); else if (phan === 'ghe' || phan === 'van') veGhe?.();
    }
    Hoi.add('dechay', 'Mẹ đếm tới ba!', sanh, () => `<div class="chay-bien"><button data-hoi="dechay">${bia}<span><strong>Mẹ đếm tới ba!</strong><em>Mẹ cầm dép đuổi sau lưng, xe chở đào trước mặt.</em></span></button></div>`);
    return { choi, get van() { return van; }, get ban() { return ban; } };
})();
