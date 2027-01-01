/* ============================================
   LÁ QUẺ: quẻ nhanh mỗi ngày hiện thành một lá xăm có thầy viết tên quẻ bằng bút lông.
   tet.js bốc quẻ và lưu, tệp này chỉ lo dựng lá, diễn và lưu ảnh. Quẻ nào cũng lành.
   ============================================ */
const Que = (() => {
    const W = 900, H = 1400;
    // Theo đúng thứ tự quẻ trong tet.js: [câu sáu, câu tám, lộc, duyên, sức, nên, kiêng]
    const LA = [
        ['Cửa nhà vừa hé đầu xuân,', 'Lộc đâu đã đứng ngoài sân đợi chào.', 5, 4, 4, 'nhận lời mời đầu tiên trong ngày', 'tắt chuông điện thoại'],
        ['Mâm cơm đủ mặt cả nhà,', 'Bình an là món đậm đà nhất năm.', 3, 4, 5, 'ăn cơm nhà, khen người nấu', 'lướt mạng giữa mâm'],
        ['Việc chi ấp ủ bấy lâu,', 'Bước đầu một bước, về sau thuận đà.', 4, 3, 5, 'làm ngay bước nhỏ nhất', 'hẹn để mai tính'],
        ['Người xa nhớ tiếng người gần,', 'Một câu a lô bằng ngàn quà xuân.', 3, 5, 4, 'gọi cho người lâu chưa gọi', 'nhắn mỗi cái mặt cười'],
        ['Việc quen thử đổi một chiều,', 'Ý hay nảy lộc, thêm nhiều niềm vui.', 5, 3, 4, 'thử một con đường khác', 'chê ý tưởng của chính mình'],
        ['Chuyện xưa đem kể quanh bàn,', 'Tiếng cười giòn rụm hơn tràng pháo tre.', 3, 5, 4, 'kể một chuyện hồi nhỏ', 'nhịn cười'],
        ['Lâu rồi chưa gặp người quen,', 'Một lời chúc ấm, thắp đèn nhớ nhau.', 4, 5, 3, 'chúc một câu thật lòng', 'hỏi bao giờ cưới'],
        ['Có người chung một con thuyền,', 'Sóng to cũng hóa êm liền như ao.', 4, 4, 4, 'rủ thêm một người làm chung', 'ôm hết việc một mình'],
        ['Cho đi một chút thảo thơm,', 'Phúc về gấp bội, ấm hơn nồi chè.', 4, 4, 5, 'làm một việc tốt nho nhỏ', 'đợi được khen mới làm'],
        ['Sớm mai pha một ấm trà,', 'Nghe chim ríu rít, việc nhà để sau.', 3, 4, 5, 'dành nửa giờ cho riêng mình', 'đọc tin nhắn công việc']
    ];
    const chuSo = n => '✿'.repeat(n);
    let hop, canvas, c, luot = 0, hoatHinh = null, khung = 0;
    const el = id => document.getElementById(id);
    const yen = () => typeof Vfx !== 'undefined' && Vfx.quiet();
    const tam = () => { const t = document.createElement('canvas'); t.width = W; t.height = H; return t; };

    function dung() {
        if (hop) return;
        hop = document.createElement('div'); hop.className = 'que-hop'; hop.hidden = true;
        hop.innerHTML = `<canvas class="que-la" width="${W}" height="${H}" role="img"></canvas>
            <div class="que-nut"><button type="button" class="btn btn-gold" data-que="luu">Lưu ảnh</button><button type="button" class="btn" data-que="khoe">Khoe quẻ</button></div>`;
        const panel = el('panel-fortune'); panel.querySelector('img').after(hop);
        canvas = hop.querySelector('canvas'); c = canvas.getContext('2d');
        canvas.onclick = () => hoatHinh?.ngay();
        hop.querySelector('[data-que=luu]').onclick = () => Hoi.kit.savePng(canvas, ten);
        hop.querySelector('[data-que=khoe]').onclick = event => khoe(event.currentTarget);
    }
    let ten = 'que-dau-nam.png', loi = '';
    /** Đưa một tấm ảnh vẽ trên web sang máy chia sẻ; máy không nhận ảnh thì chép lời kèm link. */
    async function khoe(nut, tranh = canvas, ten2 = ten, loi2 = loi) {
        try {
            const blob = await new Promise(done => tranh.toBlob(done, 'image/png'));
            const tep = blob && new File([blob], ten2, { type: 'image/png' });
            if (tep && navigator.canShare?.({ files: [tep] })) { await navigator.share({ files: [tep], text: loi2 }); return; }
            await navigator.clipboard.writeText(loi2 + '\n' + location.origin + location.pathname);
            nut.textContent = 'Đã chép, dán vào nhóm';
        } catch (error) { if (error.name !== 'AbortError') nut.textContent = 'Máy không cho chia sẻ'; }
    }

    // ---------- Vẽ lá ----------
    function dong(ctx, chu, x, y, rong, cao) {
        const tu = chu.split(' '); let hang = '';
        for (const t of tu) {
            if (hang && ctx.measureText(hang + ' ' + t).width > rong) { ctx.fillText(hang, x, y); y += cao; hang = t; }
            else hang = hang ? hang + ' ' + t : t;
        }
        ctx.fillText(hang, x, y);
        return y + cao;
    }
    function phanDuoi(ctx, o, q, body, mau) {
        const giua = o.x + o.w / 2;
        ctx.textAlign = 'center'; ctx.fillStyle = '#fff4da';
        ctx.font = '500 36px "Be Vietnam Pro", sans-serif';
        dong(ctx, body, giua, o.y + 604, o.w - 90, 50);
        ctx.strokeStyle = '#f5cf6b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(o.x + 90, o.y + 752); ctx.lineTo(o.x + o.w - 90, o.y + 752); ctx.stroke();
        [['Tài lộc', q[2]], ['Tình duyên', q[3]], ['Sức khỏe', q[4]]].forEach(([nhan, n], i) => {
            const y = o.y + 820 + i * 62;
            ctx.textAlign = 'left'; ctx.fillStyle = '#fff4da'; ctx.font = '700 40px "Be Vietnam Pro", sans-serif'; ctx.fillText(nhan, o.x + 120, y);
            ctx.fillStyle = '#ffd45e'; ctx.font = '48px serif'; ctx.fillText(chuSo(n), o.x + 390, y + 3);
            ctx.globalAlpha = .28; ctx.fillText(chuSo(5 - n), o.x + 390 + ctx.measureText(chuSo(n)).width, y + 3); ctx.globalAlpha = 1;
        });
        ctx.textAlign = 'center'; ctx.font = '500 36px "Be Vietnam Pro", sans-serif'; ctx.fillStyle = '#ffe7a8';
        dong(ctx, 'Nên ' + q[5] + '.', giua, o.y + 1022, o.w - 60, 46);
        dong(ctx, 'Kiêng ' + q[6] + '.', giua, o.y + 1076, o.w - 60, 46);
        ctx.font = '600 30px "Be Vietnam Pro", sans-serif'; ctx.fillStyle = '#f5cf6b';
        ctx.fillText('Màu may mắn: ' + mau + '  ·  Xuân Đinh Mùi', giua, o.y + 1132);
    }

    /** item: {day, index, number}; quẻ chưa bốc thì null. moi: vừa bốc, thầy viết từng nét. */
    async function hien(item, [name, body, mau] = [], moi = false) {
        const panel = el('panel-fortune');
        if (!panel) return;
        dung();
        const lan = ++luot; hoatHinh?.huy(); hoatHinh = null; cancelAnimationFrame(khung);
        const q = item && LA[item.index];
        hop.hidden = !q; panel.classList.toggle('co-la', !!q);
        if (!q) return;
        const ngay = `${Number(item.day.slice(8))}/${Number(item.day.slice(5, 7))}`;
        ten = `que-${item.day}.png`;
        loi = `Quẻ ngày ${ngay} của mình: ${name}. ${q[0]} ${q[1]} Cả nhà gieo thử coi.`;
        canvas.setAttribute('aria-label', `Lá quẻ ${name}, số may mắn ${item.number}. ${q[0]} ${q[1]} ${body} Tài lộc ${q[2]} trên 5, tình duyên ${q[3]} trên 5, sức khỏe ${q[4]} trên 5. Nên ${q[5]}. Kiêng ${q[6]}.`);
        c.clearRect(0, 0, W, H);
        // Thiếu phông thư pháp (mạng yếu) thì vẫn có lá quẻ, chữ vẽ bằng ngòi bút sẵn có.
        await Promise.all([ChuBut.nap(), document.fonts.load('900 44px "Phudu"', 'NGÀY SỐ MAY MẮN'), document.fonts.load('700 40px "Be Vietnam Pro"', 'Tài lộc ộ'), document.fonts.load('500 36px "Be Vietnam Pro"', 'Nên ậ')]).catch(() => {});
        if (lan !== luot) return;
        hop.querySelector('[data-que=khoe]').textContent = 'Khoe quẻ';
        const nen = tam(), muc = tam(), tho = tam(), duoi = tam();
        const nc = nen.getContext('2d'), o = ChuBut.lien(nc, W, H, 'dieu'), giua = o.x + o.w / 2;
        nc.save(); nc.globalCompositeOperation = 'destination-over'; nc.fillStyle = '#fdf0d5'; nc.fillRect(0, 0, W, H); nc.restore(); // ảnh gửi đi không bị viền đen
        nc.textAlign = 'center'; nc.fillStyle = '#ffd77a'; nc.font = '900 44px "Phudu", sans-serif'; nc.fillText(`NGÀY ${ngay}  ·  SỐ MAY MẮN ${item.number}`, giua, o.y + 72);
        const lon = ChuBut.xep(name, { x: o.x + 40, y: o.y + 100, w: o.w - 80, h: 300 });
        // Hai câu thơ in chữ thẳng cho dễ đọc trên điện thoại; bút lông chỉ dành cho tên quẻ.
        const tc = tho.getContext('2d'); tc.textAlign = 'center'; tc.fillStyle = '#ffe7a8'; tc.font = 'italic 700 42px "Be Vietnam Pro", sans-serif';
        tc.fillText(q[0], giua, o.y + 456, o.w - 40); tc.fillText(q[1], giua, o.y + 520, o.w - 40);
        phanDuoi(duoi.getContext('2d'), o, q, body, mau);
        let mo = 0, hienTho = 0; // hienTho: 0 đến 2, mỗi câu thơ mở dần từ trái sang
        const chong = but => {
            c.clearRect(0, 0, W, H); c.drawImage(nen, 0, 0); ChuBut.inMuc(c, muc);
            [o.y + 400, o.y + 470].forEach((y, i) => {
                const phan = Math.min(1, Math.max(0, hienTho - i));
                if (phan) c.drawImage(tho, 0, y, W * phan, 66, 0, y, W * phan, 66);
            });
            if (mo) {
                c.globalAlpha = mo; c.drawImage(duoi, 0, 0);
                const k = 1 + (1 - mo) * .9;
                c.save(); c.translate(o.x + o.w - 96, o.y + 880); c.scale(k, k); ChuBut.trien(c, 0, 0, 92, 'Lộc', { nen: '#ffd25a', net: '#8a0410' }); c.restore();
                c.globalAlpha = 1;
            }
            if (but) ChuBut.veBut(c, but.x, but.y, Math.sin(but.x / 37) * .07, 1, 1.15);
        };
        const ngayLap = !moi || yen();
        let boQua = false;
        // Chạy một nhịp từ 0 tới 1; chạm vào lá hoặc máy giảm chuyển động thì tới đích luôn.
        const chay = (ms, ve1) => new Promise(done => {
            const bd = performance.now();
            const nhip = now => { if (lan !== luot) return done(false); const t = ngayLap || boQua ? 1 : Math.min(1, (now - bd) / ms); ve1(t); chong(); if (t < 1) khung = requestAnimationFrame(nhip); else done(true); };
            if (ngayLap || boQua) nhip(bd); else khung = requestAnimationFrame(nhip);
        });
        const ve = async () => {
            const cham = canvas.onclick; canvas.onclick = () => { boQua = true; hoatHinh?.ngay(); };
            const nut = [...hop.querySelectorAll('button')]; nut.forEach(b => { b.disabled = true; }); // đang viết dở thì chưa lưu
            hoatHinh = ChuBut.viet(muc, lon, { ms: lon[0]?.phong ? 900 + lon.length * 800 : 2200, moi: chong, ngay: ngayLap, mau: 'vang' });
            if (!await hoatHinh.xong || lan !== luot) return;
            if (!await chay(1100, t => { hienTho = t * 2; })) return;
            if (!await chay(420, t => { mo = t; })) return;
            canvas.onclick = cham;
            nut.forEach(b => { b.disabled = false; });
            if (moi) { Sound.play('chieng', { vol: .6, pitch: 1.3 }); Vfx.celebrate(2, canvas); }
        };
        ve();
    }

    /** Thẻ tre bật khỏi ống trước khi lá quẻ hiện. */
    function the(so) {
        if (yen()) return Promise.resolve();
        const ong = el('panel-fortune').querySelector('img'), thanh = document.createElement('div');
        thanh.className = 'que-the'; thanh.setAttribute('aria-hidden', 'true'); thanh.innerHTML = `<b>${so}</b>`;
        thanh.style.left = (ong.offsetLeft + ong.offsetWidth / 2) + 'px'; thanh.style.top = ong.offsetTop + 'px';
        el('panel-fortune').append(thanh);
        return new Promise(done => setTimeout(() => { thanh.remove(); done(); }, 950));
    }
    return { hien, the, khoe, LA };
})();
if (typeof module !== 'undefined') module.exports = Que;
