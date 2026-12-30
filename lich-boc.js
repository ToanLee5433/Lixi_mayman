// Lịch bóc Tết: mỗi ngày xé một tờ lịch bloc, sắm một món đón Tết. Sổ chỉ nằm trên máy người xem.
// Luật và chữ trên tờ lịch ở lich-core.js; tệp này lo phần nhìn, bóc, gửi lời chúc và khoe.
(() => {
    const C = LichCore, kit = Hoi.kit, KHOA = 'lixi-lich-v1';
    const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
    const doc = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
    let nho = null, tam = null; // tam: bản giữ trong tab khi máy chặn lưu trữ
    const ghi = () => { tam = nho; try { localStorage.setItem(KHOA, JSON.stringify(nho)); } catch { /* Chỉ giữ trong tab này. */ } };
    const gon = iso => `${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`;
    const hinh = id => `art/3d/h-${id}.webp?v=tro7`;
    const dia = () => location.origin + location.pathname + '?hoi=boclich';

    // Việc vui mỗi ngày đã có sẵn trong trang, gom một chỗ để khỏi đi tìm.
    const VIEC = [
        ['que', 'Gieo quẻ', nay => doc('lixi-fortune-v1')?.day === nay],
        ['nguphuc', 'Bao Ngũ Phúc', nay => { const p = doc('lixi-gop-v1')?.phuc; return p?.day === nay && !p.tickets; }],
        ['gopqua', 'Mâm hôm nay', nay => { const d = doc('lixi-gop-v1')?.daily; return d?.day === nay && d.tries > 0; }],
        ['dechay', 'Đường chạy hôm nay', nay => { const n = doc('lixi-chay-v1')?.ngay; return n?.d === nay && n.luot > 0; }],
        ['vedoan', 'Sáu tranh hôm nay', nay => doc('lixi-ve-v1')?.ngay?.d === nay],
        ['duxuan', 'Bốc số đầu năm', nay => doc('lixi-duxuan-v1')?.que?.d === nay]
    ];

    function view(stage) {
        const $ = s => stage.querySelector(s), nay = kit.today();
        nho = C.so(doc(KHOA) || tam, nay); ghi(); // ghi ngay để ngày đầu ghé được nhớ
        let dang = false, chucThu = 0;
        stage.innerHTML = `<div class="lb">
                <div class="lb-trai">
                    <div class="lb-khoi"><div class="lb-gay"><i aria-hidden="true"></i><p id="lb-dau"></p><i aria-hidden="true"></i></div><div class="lb-tam" id="lb-tam"></div></div>
                    <div class="lb-nut" id="lb-nut"></div>
                </div>
                <div class="lb-phai">
                    <section class="khung lb-hom" id="lb-hom" hidden></section>
                    <section class="khung lb-goc" id="lb-goc"></section>
                    <section class="khung lb-viec" id="lb-viec"></section>
                    <p class="lb-cuoi"><button class="text-button" type="button" id="lb-nhac">Nhắc mình mỗi sáng tới Tết</button><button class="text-button" type="button" data-hoi="lich">Xem lịch Tết đầy đủ</button></p>
                </div>
            </div>`;

        function dau() {
            const t = C.to(nay), con = t.conTet;
            $('#lb-dau').textContent = con > 1 ? `Còn ${con} ngày tới Tết` : con === 1 ? 'Tối nay giao thừa!' : con > -15 ? 'Đang Tết rồi!' : 'Lịch Tết Đinh Mùi';
        }

        // ---------- Tờ lịch và tờ quà nằm dưới ----------
        function to(iso, con) {
            const t = C.to(iso), bu = iso !== nay;
            return `<div class="lb-to${t.do_ ? ' do' : ''}" id="lb-to" role="button" tabindex="0" aria-label="Tờ lịch ${THU[t.thu]} ngày ${gon(iso)}, ${t.chuAm} âm lịch. Bấm để bóc.">
                <p class="lb-thang"><span>Tháng ${t.thang}</span><span>${t.nam}</span></p>
                <p class="lb-thu">${THU[t.thu]}${bu && con > 1 ? ' <small>tờ bỏ lỡ</small>' : ''}</p>
                <b class="lb-so">${t.ngay}</b>
                <p class="lb-am">${t.chuAm} âm lịch</p>
                <p class="lb-cc">Ngày ${t.canChi}, năm ${t.namAm}</p>
                <p class="lb-cadao">${t.caDao}</p>
                <span class="lb-keo" aria-hidden="true"></span>
            </div>`;
        }
        function qua(mon, so, cuong) {
            const trong = mon
                ? `<p class="lb-nhan">Dưới tờ lịch có</p><img src="art/3d/h-${mon.id}.webp?v=tro7" width="220" height="220" alt=""><h2>${mon.ten}</h2><p>${mon.loi}</p><p class="lb-dem">Góc Tết ${so}/${C.MON.length}</p>`
                : '<p class="lb-nhan">Đồ sắm đủ rồi</p><img src="art/3d/h-lixi.webp?v=tro7" width="220" height="220" alt=""><h2>Thêm chút lộc</h2><p>Tờ này biếu bạn 20 hạt dưa.</p>';
            return `<div class="lb-qua${cuong ? ' lo' : ''}">${cuong ? '<span class="lb-cuong" aria-hidden="true"></span>' : ''}${trong}</div>`;
        }

        function tamLich() {
            const cho = C.choBoc(nho, nay), n = C.soMon(nho), box = $('#lb-tam'), nut = $('#lb-nut');
            if (cho.length) {
                const mon = C.MON[nho.da.length] || null;
                box.innerHTML = qua(mon, n + 1, false) + to(cho[0], cho.length);
                nut.innerHTML = `<button class="btn btn-gold btn-lg btn-block" type="button" id="lb-boc">Bóc tờ lịch</button><p class="lb-meo">${cho.length > 1 ? `Còn ${cho.length} tờ chưa bóc, bóc lần lượt cho tới hôm nay.` : nho.da.length ? 'Chạm vào tờ lịch, hoặc nắm góc kéo xuống cho đã tay.' : 'Mỗi ngày bóc một tờ, sắm một món đón Tết.'}</p>`;
                nghe($('#lb-to'));
                $('#lb-boc').onclick = () => boc();
            } else {
                box.innerHTML = qua(nho.da.length <= C.MON.length ? C.MON[nho.da.length - 1] : null, n, true);
                xong();
            }
        }
        function xong() {
            const mai = C.MON[nho.da.length];
            $('#lb-nut').innerHTML = `<p class="lb-mai">${mai ? `<img class="lb-bong" src="art/3d/h-${mai.id}.webp?v=tro7" width="56" height="56" alt=""><span><b>Mai có tờ mới.</b> Một món nữa đang đợi dưới đó.</span>` : '<span><b>Mai có tờ mới,</b> kèm lời chúc và chuyện nên kiêng.</span>'}</p>`;
        }

        // ---------- Bóc ----------
        function boc() {
            const trang = $('#lb-to'); if (dang || !trang) return;
            const kq = C.boc(nho, nay); if (!kq.ngay) return;
            dang = true; nho = kq.state; ghi(); kit.earn(kq.mon ? 10 : 20);
            kit.sound('tear'); if (typeof Sound !== 'undefined' && Sound.on) navigator.vibrate?.(25);
            $('#lb-nut').innerHTML = '';
            const duoi = $('#lb-tam .lb-qua'); duoi.classList.add('lo');
            const sau = () => {
                dang = false;
                Vfx.celebrate(kq.du ? 4 : kq.mon ? 2 : 1, duoi.querySelector('img'));
                goc(); hom(); viec();
                const con = C.choBoc(nho, nay).length;
                if (!con) { xong(); return; }
                $('#lb-nut').innerHTML = `<button class="btn btn-gold btn-lg btn-block" type="button" id="lb-tiep">Tới tờ kế (còn ${con})</button>`;
                $('#lb-tiep').onclick = () => { tamLich(); $('#lb-to')?.focus({ preventScroll: true }); };
            };
            if (kit.calm()) { trang.remove(); sau(); return; }
            trang.classList.remove('dang-keo'); trang.classList.add('xe'); trang.removeAttribute('role'); trang.tabIndex = -1;
            kit.later(sau, 420); kit.later(() => trang.remove(), 900);
        }
        function nghe(trang) {
            const keoGoc = trang.querySelector('.lb-keo');
            let x = 0, y = 0, keo = false, lech = false;
            const tra = () => ['--dx', '--dy', '--r'].forEach(k => trang.style.removeProperty(k));
            keoGoc.onpointerdown = e => { keo = true; lech = false; x = e.clientX; y = e.clientY; keoGoc.setPointerCapture(e.pointerId); trang.classList.add('dang-keo'); kit.sound('paper'); };
            keoGoc.onpointermove = e => {
                if (!keo) return;
                const dx = e.clientX - x, dy = Math.max(-16, e.clientY - y);
                if (Math.hypot(dx, dy) > 8) lech = true;
                trang.style.setProperty('--dx', dx * .45 + 'px'); trang.style.setProperty('--dy', dy * .6 + 'px'); trang.style.setProperty('--r', dx * .05 + 'deg');
                if (dy > 130) { keo = false; boc(); }
            };
            keoGoc.onpointerup = e => {
                if (!keo) return; keo = false; trang.classList.remove('dang-keo');
                if (e.clientY - y > 55 || Math.hypot(e.clientX - x, e.clientY - y) > 90) boc(); else tra();
            };
            keoGoc.onpointercancel = () => { keo = false; trang.classList.remove('dang-keo'); tra(); };
            trang.onclick = () => { if (lech) { lech = false; return; } boc(); };
            trang.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boc(); } };
        }

        // ---------- Hôm nay: nên, kiêng và một lời chúc gửi đi ----------
        function hom() {
            const box = $('#lb-hom'); box.hidden = !nho.da.includes(nay); if (box.hidden) return;
            const t = C.to(nay), chuc = C.CHUC[(C.CHUC.indexOf(t.chuc) + chucThu) % C.CHUC.length];
            box.innerHTML = `<h2>Hôm nay, ${THU[t.thu].toLowerCase()} ${gon(nay)}</h2>
                <dl class="lb-le"><div class="nen"><dt>Nên</dt><dd>${t.nen}</dd></div><div class="kieng"><dt>Kiêng</dt><dd>${t.kieng}</dd></div></dl>
                <p class="lb-gio"><b>Giờ tốt:</b> ${t.gio.map(g => `${g} <small>${C.gioCua(g)}</small>`).join(' · ')}</p>
                <h3>Gửi một lời chúc hôm nay</h3><p class="lb-chuc">${chuc}</p>
                <div class="lb-hai"><button class="btn btn-gold" type="button" id="lb-gui">Gửi cho người thân</button><button class="btn" type="button" id="lb-doi">Câu khác</button></div>`;
            $('#lb-doi').onclick = () => { chucThu++; kit.sound('flip'); hom(); $('#lb-doi').focus({ preventScroll: true }); };
            $('#lb-gui').onclick = e => gui(chuc, e.currentTarget);
        }
        async function gui(chu, nut) {
            const nhan = nut.textContent, bao = t => { nut.textContent = t; kit.later(() => { nut.textContent = nhan; }, 2600); };
            try {
                if (navigator.share) { await navigator.share({ title: 'Lịch bóc Tết', text: chu, url: dia() }); return; }
                await navigator.clipboard.writeText(chu + '\n' + dia()); bao('Đã chép, dán gửi thôi');
            } catch (error) { if (error.name !== 'AbortError') bao('Máy không cho chia sẻ'); }
        }

        // ---------- Góc Tết: những món đã sắm ----------
        function goc() {
            const n = C.soMon(nho), tong = C.MON.length;
            $('#lb-goc').innerHTML = `<h2>Góc Tết của bạn <span>${n}/${tong}</span></h2>
                <ul class="lb-o">${C.MON.map((m, i) => i < n
                    ? `<li class="co"><img src="art/3d/h-${m.id}.webp?v=tro7" width="72" height="72" alt="" loading="lazy"><span>${m.ten}</span></li>`
                    : `<li class="${i === n ? 'ke' : ''}"><i aria-hidden="true">?</i><span>${i === n ? 'Tờ kế' : ''}</span></li>`).join('')}</ul>
                <p>${n === tong ? 'Đủ đồ đón Tết. Khoe cho cả nhà biết đi.' : n ? 'Mỗi tờ lịch thêm một món. Lỡ một hai hôm vẫn bóc bù được.' : 'Xé tờ đầu tiên là có món đầu tiên.'}</p>
                ${n >= 3 ? '<button class="btn btn-block" type="button" id="lb-khoe">Khoe góc Tết</button>' : ''}`;
            const nut = $('#lb-khoe'); if (nut) nut.onclick = () => khoe(n, nut);
        }
        async function khoe(n, nut) {
            const nhan = nut.textContent; nut.disabled = true; nut.textContent = 'Đang gói ảnh…';
            try {
                const canvas = await ve(n), blob = await new Promise(done => canvas.toBlob(done, 'image/png'));
                const file = new File([blob], 'goc-tet.png', { type: 'image/png' });
                if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], text: `Nhà mình sắm được ${n}/${C.MON.length} món đón Tết. Xem góc Tết của bạn tới đâu? ${dia()}` });
                else await kit.savePng(canvas, 'goc-tet.png');
            } catch (error) { if (error.name !== 'AbortError') App.showToast('Chưa gói được ảnh, thử lại sau nha.'); }
            finally { if (nut.isConnected) { nut.disabled = false; nut.textContent = nhan; } }
        }
        async function ve(n) {
            const canvas = document.createElement('canvas'), W = 1080, H = 1350; canvas.width = W; canvas.height = H;
            const c = canvas.getContext('2d');
            await document.fonts.load('900 90px "Phudu"', 'Góc Tết nhà mình').catch(() => {});
            const nen = c.createRadialGradient(W / 2, 0, 0, W / 2, 0, H); nen.addColorStop(0, '#c4121c'); nen.addColorStop(.55, '#82080f'); nen.addColorStop(1, '#3d0307');
            c.fillStyle = nen; c.fillRect(0, 0, W, H);
            c.strokeStyle = '#f0b64a'; c.lineWidth = 6; c.strokeRect(30, 30, W - 60, H - 60);
            c.textAlign = 'center'; c.fillStyle = '#ffd263'; c.font = '900 92px "Phudu","Be Vietnam Pro",sans-serif'; c.fillText('Góc Tết nhà mình', W / 2, 150);
            const con = C.to(nay).conTet; c.fillStyle = '#fff0d2'; c.font = '700 38px "Be Vietnam Pro",sans-serif';
            c.fillText(`Đã sắm ${n}/${C.MON.length} món · ${con > 0 ? `còn ${con} ngày tới Tết` : 'đang Tết'}`, W / 2, 215);
            const imgs = await Promise.all(C.MON.slice(0, n).map(m => { const i = new Image(); i.src = m.hinh; return i.decode().then(() => i, () => null); }));
            const cot = 4, rong = 240, cao = 140, trai = (W - cot * rong) / 2, tren = 260;
            C.MON.forEach((m, i) => {
                const x = trai + (i % cot) * rong + rong / 2, y = tren + Math.floor(i / cot) * cao + 58;
                const img = imgs[i];
                if (img) { const s = 96 / Math.max(img.naturalWidth, img.naturalHeight); c.drawImage(img, x - img.naturalWidth * s / 2, y - 8 - img.naturalHeight * s / 2, img.naturalWidth * s, img.naturalHeight * s); c.fillStyle = '#fff0d2'; c.font = '600 23px "Be Vietnam Pro",sans-serif'; c.fillText(m.ten, x, y + 62, rong - 12); return; }
                c.setLineDash([10, 9]); c.lineWidth = 3; c.strokeStyle = '#f0b64a66'; c.beginPath(); c.arc(x, y, 50, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
            });
            c.fillStyle = '#ffdf9a'; c.font = '600 34px "Be Vietnam Pro",sans-serif'; c.fillText(location.host || 'lixi-may-man.web.app', W / 2, H - 70);
            return canvas;
        }

        // ---------- Việc vui hôm nay ----------
        function viec() {
            const xongViec = VIEC.map(([, , lam]) => lam(nay)), n = xongViec.filter(Boolean).length;
            $('#lb-viec').innerHTML = `<h2>Việc vui hôm nay <span>${n}/${VIEC.length}</span></h2><div class="lb-viecs">${VIEC.map(([id, ten], i) => `<button type="button" class="${xongViec[i] ? 'xong' : ''}" ${id === 'que' ? 'data-lb="que"' : `data-hoi="${id}"`}><i aria-hidden="true"></i><span>${ten}</span></button>`).join('')}</div>`;
            const que = $('[data-lb=que]'); que.onclick = () => document.getElementById('hn-que').click();
        }
        const hop = document.getElementById('festival-dialog');
        hop.addEventListener('close', viec); kit.onLeave(() => hop.removeEventListener('close', viec));

        // ---------- Nhắc mỗi sáng: một lịch hẹn trên máy, không cần thông báo đẩy ----------
        $('#lb-nhac').onclick = () => {
            const goi = iso => iso.replaceAll('-', '');
            const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Hoi xuan//Lich boc Tet//VI', 'BEGIN:VEVENT', 'UID:boc-lich-2027@hoi-xuan', 'DTSTAMP:20261230T000000Z',
                `DTSTART:${goi(C.cong(nay, 1))}T010000Z`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY;UNTIL=20270206T010000Z', 'SUMMARY:Bóc tờ lịch Tết hôm nay', `DESCRIPTION:${dia()}`, `URL:${dia()}`,
                'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Bóc tờ lịch Tết', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''];
            const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); link.download = 'boc-lich-tet.ics'; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000);
            App.showToast('Mở tệp vừa tải để thêm vào lịch trên máy. Muốn thôi nhắc thì xoá lịch hẹn đó.');
        };
        if (nay >= '2027-02-05') $('#lb-nhac').hidden = true;

        dau(); tamLich(); goc(); viec(); hom();
    }
    Hoi.add('boclich', 'Lịch bóc Tết', view);
})();
