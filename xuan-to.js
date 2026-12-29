// Tờ xăm của Du xuân: mở ra đọc trên màn hình và vẽ thành hình để lưu. Lời nằm ở xuan-xam.js, thơ và hạng ở xuan-core.js.
const XuanTo = (() => {
    const C = XuanCore, X = XuanXam, mauHang = ['#b8141b', '#a8560c', '#176a4a'];
    /** i: quẻ thứ mấy, h: việc đã khấn hỏi (0..6) hoặc -1 khi chỉ đọc lại. */
    function html(i, h = -1) {
        const q = C.que[i], d = X.doc(i, q[0]), hoi = d.viec[h];
        return `<article class="to-xam h${q[0]}" aria-label="Tờ xăm số ${d.so}"><i class="to-truc" aria-hidden="true"></i><div class="to-giay">
            <header><div class="to-so"><small>Xăm số</small><b>${d.so}</b></div><div><h2>${q[1]}</h2><span class="to-hang">Quẻ ${C.hang[q[0]]}</span></div></header>
            <p class="to-tho">${q[2]}<br>${q[3]}</p>
            ${hoi ? `<section class="to-hoi"><h3>Bạn hỏi ${hoi[0].toLowerCase()}</h3><p>${hoi[1]}</p></section>` : ''}
            <section><h3>Cả năm Đinh Mùi</h3><p>${d.nam}</p></section>
            <section class="to-mua">${d.mua.map(([m, c], k) => `<div class="m${k}"><b>${m}</b><span>${c}</span></div>`).join('')}</section>
            <section><h3>Tích xưa: ${d.tich}</h3><p>${d.chuyen}</p></section>
            <section><h3>Xem từng việc</h3><dl>${d.viec.map(([t, c], k) => k === h ? '' : `<div><dt>${t}</dt><dd>${c}</dd></div>`).join('')}</dl></section>
            <section class="to-may"><div><i style="--m:${d.mau[1]}"></i><span>Màu hợp</span><b>${d.mau[0]}</b></div><div><i class="trang">${d.thang === 'Một' ? 11 : d.thang === 'Chạp' ? 12 : ['Giêng', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười'].indexOf(d.thang) + 1}</i><span>Tháng vui</span><b>${d.thang === 'Một' ? 'Mười Một' : d.thang}</b></div><div><i class="tuoi">${C.giap[d.quyNhan][0]}</i><span>Quý nhân</span><b>tuổi ${C.giap[d.quyNhan][1]}</b></div></section>
            <section class="to-nho"><h3>Một việc nhỏ nên làm</h3><p>${q[4]}</p></section>
            <footer><p>“${d.binh[0]}, ${d.binh[1].charAt(0).toLowerCase() + d.binh[1].slice(1)}.”</p><small>Lời viết để vui và nhắc nhau sống tử tế. Việc lớn vẫn do mình quyết.</small></footer></div><i class="to-truc" aria-hidden="true"></i></article>`;
    }
    /** Vẽ tờ xăm thành hình đứng, vừa khổ tin 9:16 để gửi Zalo hay đăng. */
    async function hinh(i, h = -1, ten = '') {
        const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), serif = getComputedStyle(document.documentElement).getPropertyValue('--serif') || 'serif', sans = '"Be Vietnam Pro",sans-serif', q = C.que[i], d = X.doc(i, q[0]), M = mauHang[q[0]];
        await Promise.all([document.fonts?.load(`900 60px ${serif}`, 'Xăm số ẩữợ'), document.fonts?.load(`600 30px ${sans}`, 'Xăm ẩữợ'), document.fonts?.load(`700 30px ${sans}`, 'Xăm ẩữợ')]).catch(() => {});
        const g = c.createRadialGradient(W / 2, 700, 100, W / 2, 900, 1200); g.addColorStop(0, '#8e1418'); g.addColorStop(1, '#2a0508'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        const hop = (x, y, w, h2, r, mau) => { c.fillStyle = mau; c.beginPath(); c.roundRect(x, y, w, h2, r); c.fill(); }, truc = y => { const t = c.createLinearGradient(0, y, 0, y + 40); t.addColorStop(0, '#5a2a10'); t.addColorStop(.35, '#d79a52'); t.addColorStop(1, '#4a1e0a'); hop(38, y, W - 76, 40, 20, t); for (const x of [18, W - 58]) hop(x, y - 5, 40, 50, 14, '#e8b03a'); };
        c.save(); c.shadowColor = '#000a'; c.shadowBlur = 40; c.shadowOffsetY = 14; const p = c.createLinearGradient(70, 0, W - 70, 0); p.addColorStop(0, '#f1d6a0'); p.addColorStop(.1, '#fff0cb'); p.addColorStop(.9, '#fff3d6'); p.addColorStop(1, '#eed097'); c.fillStyle = p; c.fillRect(70, 74, W - 140, H - 190); c.restore(); c.strokeStyle = '#c99a4a'; c.lineWidth = 3; c.strokeRect(94, 128, W - 188, H - 298); truc(54); truc(H - 136);
        const chu = (s, x, y, co, mau, { f = serif, dam = 900, can = 'left', rong = 860 } = {}) => { c.font = `${dam} ${co}px ${f}`; c.textAlign = can; c.textBaseline = 'alphabetic'; c.fillStyle = mau; c.fillText(s, x, y, rong); };
        const doan = (s, x, y, rong, co, mau, dong = 1.42, dam = 600) => { c.font = `${dam} ${co}px ${sans}`; c.textAlign = 'left'; c.fillStyle = mau; let l = ''; for (const t of s.split(' ')) { const m = l ? l + ' ' + t : t; if (c.measureText(m).width > rong && l) { c.fillText(l, x, y); y += co * dong; l = t; } else l = m; } c.fillText(l, x, y); return y + co * dong; };
        hop(130, 168, 190, 190, 26, M); chu('XĂM SỐ', 225, 214, 30, '#ffe6b0', { f: sans, dam: 700, can: 'center' }); chu(d.so, 225, 330, 122, '#fff6de', { can: 'center' }); chu(q[1], 356, 254, 68, '#8a0c12', { rong: 580 }); hop(356, 286, 236, 58, 29, M); chu(`Quẻ ${C.hang[q[0]]}`, 474, 327, 34, '#fff3d0', { f: sans, dam: 700, can: 'center' });
        c.fillStyle = '#c99a4a'; c.fillRect(130, 396, 820, 3); c.fillRect(130, 558, 820, 3); chu(q[2], W / 2, 464, 43, '#3a0d0a', { f: sans, dam: 700, can: 'center' }); chu(q[3], W / 2, 526, 43, '#3a0d0a', { f: sans, dam: 700, can: 'center' });
        let y = 622; const muc = (t, s) => { chu(t, 130, y, 36, '#9a0d14'); y = doan(s, 130, y + 44, 820, 30, '#3a0d0a') + 24; }; if (d.viec[h]) muc(`Hỏi ${d.viec[h][0].toLowerCase()}`, d.viec[h][1]); muc('Cả năm Đinh Mùi', d.nam);
        y -= 26; d.mua.forEach(([m, s], k) => { const x = 130 + k % 2 * 420, y1 = y + (k >> 1) * 136; hop(x, y1, 400, 122, 18, ['#ffd6de', '#d9ecc0', '#ffdca6', '#d5e2ee'][k]); chu(m, x + 20, y1 + 40, 32, ['#a81a48', '#2e6b1c', '#a8500a', '#234c7a'][k]); doan(s, x + 20, y1 + 74, 364, 24, '#3a0d0a', 1.3); }); y += 322;
        for (const [t, s] of d.viec.filter((v, k) => k !== h)) { if (y > 1440) break; chu(t, 130, y, 28, '#9a0d14', { f: sans, dam: 700 }); y = doan(s, 310, y, 640, 27, '#3a0d0a', 1.34) + 8; }
        const y2 = Math.max(y + 8, 1500); hop(130, y2, 820, 100, 20, '#fbe0a6'); [['Màu hợp', d.mau[0]], ['Tháng vui', d.thang === 'Một' ? 'Mười Một' : d.thang], ['Quý nhân', 'tuổi ' + C.giap[d.quyNhan][1]]].forEach(([a, b], k) => { const x = 267 + k * 273; chu(a, x, y2 + 38, 24, '#7a4a1a', { f: sans, dam: 600, can: 'center' }); chu(b, x, y2 + 80, 36, '#8a0c12', { can: 'center' }); });
        chu(`“${d.binh[0]}, ${d.binh[1].charAt(0).toLowerCase() + d.binh[1].slice(1)}.”`, W / 2, y2 + 160, 36, '#8a0c12', { can: 'center', rong: 820 }); chu(`${ten ? ten + ' bốc xăm' : 'Bốc xăm'} đầu năm ở lixi-may-man.web.app`, W / 2, H - 52, 32, '#ffe0a0', { f: sans, dam: 700, can: 'center' }); return cv;
    }
    return { html, hinh };
})();
