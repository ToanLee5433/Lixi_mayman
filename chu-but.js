/* ============================================
   BÚT LÔNG ÔNG ĐỒ
   Vẽ chữ trong ChuNet bằng ngòi bút lông (nét đậm, nét thanh, đầu bút tròn, đuôi xước),
   giấy đỏ, giấy dó, liễn treo, triện son, tranh điểm xuyết, và phần người chơi tự tay tô chữ.
   Không tải tệp nào; dùng chung cho sạp xin chữ và các trò khác. Cách gọi ở README, mục "Xin chữ".
   ============================================ */
const ChuBut = (() => {
    const tron = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
    const bam = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const nhieu = x => { const i = Math.floor(x), f = x - i; return bam(i) + (bam(i + 1) - bam(i)) * f * f * (3 - 2 * f); };
    const to_ = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const tiep = (ten, opt) => { try { Sound.play(ten, opt); } catch { /* Không có âm thanh vẫn viết được. */ } };
    const lang = () => document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Xếp chữ ----------
    // Chữ sau chui vào đâu dưới chữ hoa đầu: [x, y, cỡ]
    const nep = {
        A: [126, 10, .8], B: [128, 14, .76], C: [86, -18, .74], D: [122, 6, .76], Đ: [124, 8, .76], E: [98, -4, .76], G: [122, -6, .72], H: [118, 6, .8],
        I: [56, 8, .8], K: [120, 6, .74], L: [76, -30, .8], M: [164, 6, .76], N: [138, 20, .74], O: [112, 4, .74], P: [58, 30, .86], Q: [124, 6, .72],
        R: [128, 14, .7], S: [92, 4, .76], T: [80, 34, .84], U: [134, 6, .76], V: [112, 30, .8], X: [116, 6, .76], Y: [112, 8, .78]
    };
    // Chữ hay xin được thầy sắp riêng: xê chỗ chữ sau, thêm nét phóng.
    const rieng = {
        'phúc': { phong: ['232,20,2 244,42,4 214,60,5 150,70,4 70,76,2 18,92,1'] },
        'lộc': { nep: [86, -38, .8] },
        'thọ': { nep: [80, 38, .84] },
        'tâm': { phong: ['210,14,2 222,38,4 190,56,5 120,62,3 40,70,1'] },
        'đạt': { nep: [128, 14, .78] },
        'đỗ': { nep: [146, 6, .82] },
        'vui': { phong: ['232,16,2 236,42,3 204,58,4 130,66,3 58,74,1'] }
    };

    function xepTieng(tieng) {
        const [dau, ...duoi] = [...tieng.normalize('NFC')], cacNet = [];
        const lon = ChuNet.chu(dau.toLocaleUpperCase('vi'));
        // Chữ ghép: chỉ nét phóng mới xước đuôi, chỉ chữ hoa mới có phi bạch, không thì rối mắt
        const them = (nets, dx, dy, k, ngoi, them = { bachKhong: true }) => nets.forEach(n => cacNet.push({ d: ChuNet.dich(n, dx, dy, k), pen: ngoi, kho: false, ...them }));
        if (!lon) return cacNet;
        const but = lon.laHoa ? 40 : 31;
        them(lon.nets, 0, 0, 1, but, {});
        if (!duoi.length) return cacNet;
        const goc = dau.normalize('NFD')[0].toLocaleUpperCase('vi'), khoa = tieng.toLocaleLowerCase('vi'), rg = rieng[khoa] || {};
        const [x0, y0, k] = rg.nep || nep[dau.toLocaleUpperCase('vi') === 'Đ' ? 'Đ' : goc] || [lon.rong * .7, 6, .8];
        let x = x0;
        for (const c of duoi) {
            const g = ChuNet.chu(c.toLocaleLowerCase('vi'));
            if (!g) continue;
            them(g.nets, x + 12, y0, k, 31 * Math.sqrt(k));
            x += (g.rong + 3) * k;
        }
        (rg.phong || []).forEach(s => them(ChuNet.doc(s), 0, 0, 1, 26, { kho: true }));
        return cacNet;
    }

    const hopCua = nets => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const { d } of nets) for (const [x, y] of d) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
        return nets.length ? { x0, y0, x1, y1 } : { x0: 0, y0: 0, x1: 1, y1: 1 };
    };

    /** Xếp chữ lớn vào khung {x, y, w, h}: mỗi tiếng một hàng, nghiêng nhẹ theo tay viết. */
    function xep(chu, khung) {
        const sanCo = typeof ChuMau !== 'undefined' && ChuMau.tim(chu);
        if (sanCo) return vuaKhung(sanCo, khung);
        const hang = String(chu).trim().split(/\s+/).slice(0, 4).map(xepTieng).filter(n => n.length);
        const tat = [];
        let dayTren = 0;
        hang.forEach((nets, i) => {
            const nghieng = nets.map(n => ({ ...n, d: n.d.map(([x, y, p]) => [x - y * .1, y, p]) }));
            const h = hopCua(nghieng), dx = -(h.x0 + h.x1) / 2 + (hang.length > 1 ? (i % 2 ? 14 : -14) : 0), dy = i ? dayTren - h.y0 + 6 : 0;
            nghieng.forEach(n => tat.push({ ...n, d: n.d.map(([x, y, p]) => [x + dx, y + dy, p]) }));
            dayTren = h.y1 + dy;
        });
        // Một tiếng chưa có nét phóng thì thầy đưa thêm một đường dài dưới chân
        if (hang.length === 1 && tat.length && !rieng[String(chu).trim().toLocaleLowerCase('vi')]?.phong) {
            const h = hopCua(tat), r = h.x1 - h.x0, y = h.y1 + 26;
            if (r > 110) tat.push({ pen: 30, kho: true, d: [[h.x1 - r * .04, y - 8, 2], [h.x1 - r * .2, y + 6, 6], [h.x0 + r * .55, y + 14, 9], [h.x0 + r * .24, y + 12, 8], [h.x0 - r * .02, y + 28, 5]] });
        }
        return vuaKhung(tat, khung);
    }

    function vuaKhung(nets, { x, y, w, h }, toiDa = 3.4) {
        // Đo cả bề ngang ngòi chứ không chỉ đường giữa nét, chữ mập không được lấn ra ngoài khung
        const mep = nets.map(n => ({ d: n.d.flatMap(([a, b, p]) => { const r = n.pen * (.075 + .925 * Math.pow(tron(p, 0, 10) / 10, 1.85)) * .56; return [[a - r, b - r], [a + r, b + r]]; }) }));
        const hop = hopCua(mep), le = 8, k = Math.min(toiDa, w / (hop.x1 - hop.x0 + le * 2), h / (hop.y1 - hop.y0 + le * 2));
        const dx = x + w / 2 - (hop.x0 + hop.x1) / 2 * k, dy = y + h / 2 - (hop.y0 + hop.y1) / 2 * k;
        return nets.map(n => ({ ...n, ds: null, pen: n.pen * k, d: n.d.map(([a, b, p]) => [a * k + dx, b * k + dy, p]) }));
    }

    /** Một dòng chữ nhỏ (thơ, lạc khoản), viết cùng bộ nét. co là chiều cao thân chữ thường. */
    function xepDong(dong, x, y, co, rong) {
        const nets = []; let cx = 0;
        const k = co / 100;
        for (const c of String(dong).normalize('NFC')) {
            if (c === ' ') { cx += 50; continue; }
            const g = ChuNet.chu(c);
            if (!g) continue;
            const kk = g.laHoa ? .62 : 1;
            g.nets.forEach(n => nets.push({ pen: co * (g.laHoa ? .23 : .24), d: ChuNet.dich(n, cx, 0, kk), kho: false, bachKhong: true }));
            cx += (g.rong - 1) * kk + 4;
        }
        const tong = cx * k, ep = tong > rong ? rong / tong : 1;
        return nets.map(n => ({ pen: n.pen * ep, d: n.d.map(([a, b, p]) => [x + (a - b * .12 - cx / 2) * k * ep, y + b * k * ep, p]) }));
    }

    // ---------- Ngòi bút ----------
    function catmull(a, b, c, d, t) {
        const dai = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(q[0] - p[0], q[1] - p[1])));
        const t1 = dai(a, b), t2 = t1 + dai(b, c), t3 = t2 + dai(c, d), u = t1 + (t2 - t1) * t;
        const pha = (p, q, tp, tq) => [p[0] + (q[0] - p[0]) * (u - tp) / (tq - tp), p[1] + (q[1] - p[1]) * (u - tp) / (tq - tp)];
        const a1 = pha(a, b, 0, t1), a2 = pha(b, c, t1, t2), a3 = pha(c, d, t2, t3);
        const b1 = pha(a1, a2, 0, t2), b2 = pha(a2, a3, t1, t3);
        return pha(b1, b2, t1, t2);
    }
    /** Chia một nét thành các dấu ngòi cách đều, kèm hướng đi và lực. */
    function rai(net, hat) {
        const d = net.d, buoc = tron(net.pen * .055, .55, 2.2), ds = [];
        const moc = d.length < 2 ? [d[0], d[0]] : d;
        const truoc = [2 * moc[0][0] - moc[1][0], 2 * moc[0][1] - moc[1][1]], cuoi = moc.length - 1;
        const sau = [2 * moc[cuoi][0] - moc[cuoi - 1][0], 2 * moc[cuoi][1] - moc[cuoi - 1][1]];
        let conLai = 0, px = moc[0][0], py = moc[0][1];
        ds.push({ x: px, y: py, p: moc[0][2], s: 0 });
        let s = 0;
        for (let i = 0; i < cuoi; i++) {
            const a = i ? moc[i - 1] : truoc, b = moc[i], c = moc[i + 1], e = i + 2 <= cuoi ? moc[i + 2] : sau;
            const n = Math.max(6, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.min(buoc, 1) * 1.6));
            for (let j = 1; j <= n; j++) {
                const t = j / n, [x, y] = catmull(a, b, c, e, t), l = Math.hypot(x - px, y - py);
                conLai += l; s += l; px = x; py = y;
                const luc = b[2] + (c[2] - b[2]) * t, min = net.pen * (.075 + .925 * Math.pow(tron(luc, 0, 10) / 10, 1.85));
                if (conLai >= tron(min * .24, .5, buoc)) { conLai = 0; ds.push({ x, y, p: luc, s }); }
            }
        }
        const dai = s || 1;
        // Chỉ nét kết bằng cú phất dài mới xước; chữ nhỏ thì không, nhìn như in lỗi
        const kho = net.kho ?? (!net.mau && net.pen > 14 && moc[cuoi][2] <= 3 && dai > net.pen * 4.5);
        ds.forEach((m, i) => {
            const q = ds[Math.min(ds.length - 1, i + 2)], r = ds[Math.max(0, i - 2)], l = Math.hypot(q.x - r.x, q.y - r.y) || 1;
            m.tx = (q.x - r.x) / l; m.ty = (q.y - r.y) / l; m.u = m.s / dai; m.hat = hat; m.kho = kho;
        });
        const bach = !net.bachKhong && phiBach(ds, net.pen, dai, hat);
        if (bach) ds.forEach(m => { m.bach = bach; });
        return ds;
    }
    /** Chọn một, hai vệt giấy lộ ra ở phía trong khúc cong của những nét to và dài. */
    function phiBach(ds, pen, dai, hat) {
        const to = Math.max(...ds.map(m => m.p));
        if (pen <= 30 || dai < pen * 2.6 || to < 6.5) return null;
        return [0, 1].filter(k => bam(hat * 3.1 + k * 17) < (k ? .45 : .85)).map(k => {
            const a = (k ? .52 : .1) + bam(hat + k) * .16, b = Math.min(.96, a + .24 + bam(hat * 2 + k) * .2);
            const dau = ds[Math.floor(a * (ds.length - 1))], cuoi = ds[Math.floor(b * (ds.length - 1))];
            const phia = dau.tx * cuoi.ty - dau.ty * cuoi.tx >= 0 ? 1 : -1; // tâm khúc cong nằm bên nào
            return [a, b, phia * (.2 + bam(hat * 7 + k) * .12), .045 + bam(hat * 9 + k) * .03];
        });
    }
    const beRong = (m, pen) => pen * (.075 + .925 * Math.pow(tron(m.p, 0, 10) / 10, 1.85)) * (.92 + .12 * Math.max(0, m.ty) - .05 * Math.max(0, -m.ty)) * (.99 + .02 * nhieu(m.s / (pen * .4) + m.hat));

    /** Một đoạn sợi lông: kéo dài theo hướng đi để các dấu liền nhau, không thành chấm. */
    function doc(c, m, x, y, r) { c.beginPath(); c.ellipse(x, y, Math.max(r, 2.6), Math.max(.3, r), Math.atan2(m.ty, m.tx), 0, 7); c.fill(); }
    /** Đặt ngòi tại một chỗ. Mọi thứ tính từ vị trí nên vẽ dần từng khúc vẫn ra đúng một nét. */
    function cham(c, m, pen, dau) {
        const w = beRong(m, pen);
        const elip = (x, y, rx, ry) => { c.beginPath(); c.ellipse(x, y, Math.max(.35, rx), Math.max(.3, ry), -.72, 0, 7); c.fill(); };
        const TU = .66, kho = m.kho ? tron((m.u - TU) / (1 - TU), 0, 1) : 0;
        if (kho <= 0) {
            elip(m.x, m.y, w * .53, w * .45);
            // Đầu bút của chữ ghép: chỗ đặt ngòi xuống mực ứ thành giọt (chữ mẫu đã tự định bề ngang)
            if (dau === 'giot' && m.p >= 6) { elip(m.x - w * .08, m.y - w * .1, w * .56, w * .45); elip(m.x - w * .18, m.y - w * .2, w * .3, w * .25); }
            return;
        }
        // Đuôi xước: lõi mực thu dần, lông bút tách thành từng sợi liền, sợi ngắn sợi dài
        const loi = tron(1 - kho / .5, 0, 1);
        if (loi) elip(m.x, m.y, w * .53 * loi, w * .45 * loi);
        const soi = 9, nx = -m.ty, ny = m.tx, goc = Math.atan2(ny, nx) + .72, nua = w * Math.hypot(.53 * Math.cos(goc), .45 * Math.sin(goc));
        for (let k = 0; k < soi; k++) {
            const het = k === 3 ? 1 : .28 + .72 * bam(k * 3 + m.hat), con = tron((het - kho) / .16, 0, 1);
            if (!con) continue;
            const r = nua / soi * (.85 + .55 * bam(k * 5 + m.hat)) * (.35 + .65 * con), lech = (k / (soi - 1) - .5) * 2 * (nua - r);
            doc(c, m, m.x + nx * lech, m.y + ny * lech, r);
        }
    }
    /** Khoét phi bạch phía sau ngòi nên không bị mực mới lấp lại. */
    function xuoc(c, ds, i, pen) {
        const m = ds[i];
        if (!m?.bach) return;
        for (const [a, b, lech, day] of m.bach) {
            if (m.u < a || m.u > b) continue;
            const w = beRong(m, pen), r = w * day * Math.sin(Math.PI * (m.u - a) / (b - a));
            if (w < pen * .34 || r < .3) continue;
            c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = .85;
            for (const [them, co] of [[0, 1], [.085, .55], [-.07, .4]]) {
                const xa = w * (lech + them);
                if (nhieu(m.s / (pen * .5) + them * 90 + m.hat) > .16) doc(c, m, m.x - m.ty * xa, m.y + m.tx * xa, r * co * .8);
            }
            c.restore();
        }
    }
    const tre = (ds, pen) => Math.ceil(pen * 1.6); // số dấu ngòi phải đi qua rồi mới khoét
    /** Vẽ các dấu ngòi từ tu đến den của một nét, khoét phi bạch theo sau. */
    function veDoan(c, ds, pen, tu, den, mau) {
        const lui = tre(ds, pen);
        for (let i = tu; i < den; i++) { cham(c, ds[i], pen, i === 0 && !mau && 'giot'); if (i >= lui) xuoc(c, ds, i - lui, pen); }
        if (den >= ds.length) for (let i = Math.max(0, ds.length - lui); i < ds.length; i++) xuoc(c, ds, i, pen);
    }
    function veNet(c, net, hat) {
        const ds = net.ds || (net.ds = rai(net, hat));
        veDoan(c, ds, net.pen, 0, ds.length, net.mau);
        return ds;
    }
    /** Vẽ trọn các nét bằng màu mực đang đặt. */
    function veHet(c, nets) { nets.forEach((n, i) => veNet(c, n, i * 13 + 1)); }

    // ---------- Mực ----------
    const muc = {
        den: ['Mực tàu', c => '#140b09'],
        vang: ['Kim nhũ', (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); ['#fff1b0', '#f4c552', '#fff6c8', '#d99a22', '#ffe394', '#c9871a', '#ffefb0'].forEach((m, i, a) => g.addColorStop(i / (a.length - 1), m)); return g; }],
        son: ['Son đỏ', c => '#b4101a'],
        trang: ['Ngân nhũ', c => '#fdf6e8']
    };
    const oMuc = new Map();
    /** Màu mực đã thấm vân giấy, dùng làm fillStyle để viết thẳng, khỏi phải tô lại cả tờ mỗi khung hình. */
    function mauMuc(c, kieu) {
        const { width: W, height: H } = c.canvas, loai = muc[kieu] ? kieu : 'den', khoa = `${loai} ${W}x${H}`;
        let o = oMuc.get(khoa);
        if (!o) {
            o = to_(W, H); const x = o.getContext('2d');
            x.fillStyle = muc[loai][1](x, W, H); x.fillRect(0, 0, W, H);
            if (oMuc.size > 7) oMuc.clear();
            oMuc.set(khoa, o);
        }
        return c.createPattern(o, 'no-repeat');
    }
    /** Đổi màu toàn bộ mực đang có trên một lớp. */
    function nhuom(c, kieu) {
        c.save(); c.globalCompositeOperation = 'source-in'; c.fillStyle = mauMuc(c, kieu); c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore();
    }
    const inMuc = (c, lop, x = 0, y = 0) => { c.drawImage(lop, x, y); };

    // ---------- Giấy ----------
    const giay = {
        dieu: ['Giấy điều', { nen: ['#e8352b', '#c81420', '#a50d1a'], nhu: '#ffd25a', soi: '#ffb0a0', muc: 'den', phu: 'vang' }],
        hong: ['Hồng đào', { nen: ['#f8b7ae', '#f09a98', '#e27c84'], nhu: '#fff0c4', soi: '#fff4f0', muc: 'den', phu: 'son' }],
        do: ['Giấy dó', { nen: ['#f4e3bd', '#ead3a2', '#dcbd85'], nhu: '#c79231', soi: '#9b7442', muc: 'den', phu: 'son' }],
        xuyen: ['Xuyến chỉ', { nen: ['#fffdf7', '#f7f1e4', '#eae2cf'], nhu: '#d8b15a', soi: '#b3a68c', muc: 'den', phu: 'son' }],
        then: ['Then gấm', { nen: ['#3a1712', '#220c09', '#120504'], nhu: '#f2bd46', soi: '#8a5a32', muc: 'vang', phu: 'vang' }]
    };
    function xucXac(hat) { let s = hat; return () => (s = s * 16807 % 2147483647) / 2147483647; }
    function toGiay(c, x, y, w, h, kieu) {
        const g = (giay[kieu] || giay.dieu)[1], r = xucXac(97);
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
        const nen = c.createRadialGradient(x + w * .46, y + h * .34, w * .06, x + w / 2, y + h / 2, Math.hypot(w, h) * .62);
        g.nen.forEach((m, i) => nen.addColorStop(i / 2, m)); c.fillStyle = nen; c.fillRect(x, y, w, h);
        // Xơ giấy
        c.strokeStyle = g.soi; c.lineCap = 'round';
        for (let i = 0; i < w * h / 900; i++) {
            const a = x + r() * w, b = y + r() * h, l = 4 + r() * 16, q = r() * 6.3;
            c.globalAlpha = .06 + r() * .14; c.lineWidth = .5 + r() * .9; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + Math.cos(q) * l * .5 + r() * 5 - 2.5, b + Math.sin(q) * l * .5, a + Math.cos(q) * l, b + Math.sin(q) * l); c.stroke();
        }
        // Rắc nhũ vàng: mảnh to thưa, bụi nhỏ dày
        c.fillStyle = g.nhu;
        for (let i = 0; i < w * h / 2600; i++) {
            const a = x + r() * w, b = y + r() * h, to = r() < .07 ? 4 + r() * 7 : .7 + r() * 2.2;
            c.globalAlpha = .28 + r() * .5; c.beginPath(); c.moveTo(a, b - to * r()); c.lineTo(a + to, b - to * .2 * r()); c.lineTo(a + to * r(), b + to * .7); c.lineTo(a - to * .6 * r(), b + to * .3); c.fill();
        }
        c.globalAlpha = 1; c.restore();
    }

    function chuTho(c, a, b, co) { // chữ Thọ tròn dệt trên gấm
        c.beginPath(); c.arc(a, b, co, 0, 7); c.moveTo(a + co * .62, b); c.arc(a, b, co * .62, 0, 7);
        for (let i = 0; i < 4; i++) { const q = i * Math.PI / 2; c.moveTo(a + Math.cos(q) * co * .62, b + Math.sin(q) * co * .62); c.lineTo(a + Math.cos(q) * co, b + Math.sin(q) * co); }
        c.moveTo(a - co * .32, b - co * .2); c.lineTo(a + co * .32, b - co * .2); c.moveTo(a - co * .32, b + co * .2); c.lineTo(a + co * .32, b + co * .2); c.moveTo(a, b - co * .42); c.lineTo(a, b + co * .42); c.stroke();
    }
    /** Liễn treo: dây, hai trục gỗ, lụa gấm viền quanh, lòng là tờ giấy. Trả về khung tờ giấy. */
    function lien(c, W, H, kieu) {
        const long = { x: 78, y: 138, w: W - 156, h: H - 252 }, lua = { x: 30, y: 66, w: W - 60, h: H - 126 };
        c.clearRect(0, 0, W, H);
        c.strokeStyle = '#7a1a10'; c.lineWidth = 5; c.beginPath(); c.moveTo(W * .3, 52); c.quadraticCurveTo(W / 2, -6, W / 2, 10); c.quadraticCurveTo(W / 2, -6, W * .7, 52); c.stroke();
        c.fillStyle = '#e9b64a'; c.beginPath(); c.arc(W / 2, 13, 9, 0, 7); c.fill();
        const gam = c.createLinearGradient(lua.x, 0, lua.x + lua.w, 0);
        ['#14402f', '#1f6a4a', '#19553c', '#237552', '#14402f'].forEach((m, i) => gam.addColorStop(i / 4, m));
        c.save(); c.shadowColor = '#00000066'; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = gam; c.fillRect(lua.x, lua.y, lua.w, lua.h); c.restore();
        c.save(); c.beginPath(); c.rect(lua.x, lua.y, lua.w, lua.h); c.rect(long.x, long.y, long.w, long.h); c.clip('evenodd');
        c.strokeStyle = '#f0cf7a'; c.globalAlpha = .34; c.lineWidth = 2;
        for (let b = lua.y + 20, hang = 0; b < lua.y + lua.h + 30; b += 39, hang++) for (let a = lua.x + 6 + (hang % 2) * 39; a < lua.x + lua.w + 30; a += 78) chuTho(c, a, b, 15);
        c.restore();
        c.strokeStyle = '#f5cf6b'; c.lineWidth = 7; c.strokeRect(long.x - 9, long.y - 9, long.w + 18, long.h + 18); c.lineWidth = 2; c.strokeRect(long.x - 18, long.y - 18, long.w + 36, long.h + 36);
        toGiay(c, long.x, long.y, long.w, long.h, kieu);
        for (const y of [lua.y - 14, lua.y + lua.h - 12]) {
            const go = c.createLinearGradient(0, y, 0, y + 30);
            ['#3a1608', '#a85a26', '#d08a45', '#6b2e10', '#2a0f05'].forEach((m, i) => go.addColorStop(i / 4, m));
            c.fillStyle = go; c.beginPath(); c.roundRect(14, y, W - 28, 30, 9); c.fill();
            for (const a of [0, W - 26]) { const v = c.createLinearGradient(0, y - 5, 0, y + 35); ['#8a5a10', '#ffe9a0', '#d99a22', '#7a4a08'].forEach((m, i) => v.addColorStop(i / 3, m)); c.fillStyle = v; c.beginPath(); c.roundRect(a, y - 5, 26, 40, 9); c.fill(); }
        }
        return long;
    }

    /** Triện vuông khắc chữ, cạnh sứt như đá thật. */
    function trien(c, x, y, co, chu, { nen = '#b3121c', net = '#ffe9c2' } = {}) {
        const r = xucXac(41); c.save(); c.translate(x, y); c.rotate(-.03);
        const nua = co / 2, mep = () => (r() - .5) * co * .045;
        c.fillStyle = nen; c.beginPath(); c.moveTo(-nua, -nua);
        for (let i = 1; i <= 8; i++) c.lineTo(-nua + co * i / 8, -nua + mep());
        for (let i = 1; i <= 8; i++) c.lineTo(nua + mep(), -nua + co * i / 8);
        for (let i = 1; i <= 8; i++) c.lineTo(nua - co * i / 8, nua + mep());
        for (let i = 1; i <= 8; i++) c.lineTo(-nua + mep(), nua - co * i / 8);
        c.fill();
        c.strokeStyle = net; c.lineWidth = co * .035; c.strokeRect(-nua * .84, -nua * .84, co * .84, co * .84);
        const tu = String(chu).toLocaleUpperCase('vi').split(/\s+/).slice(0, 2);
        c.fillStyle = net; c.textAlign = 'center'; c.textBaseline = 'middle';
        const lon = co * (tu.length > 1 ? .31 : .36);
        c.font = `900 ${lon}px Phudu, "Be Vietnam Pro", sans-serif`;
        tu.forEach((t, i) => c.fillText(t, 0, tu.length > 1 ? (i ? co * .19 : -co * .17) : 0, co * .7));
        // Lỗ rỗ của son đóng tay
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = nen; c.globalAlpha = .5;
        for (let i = 0; i < 46; i++) { c.beginPath(); c.arc((r() - .5) * co, (r() - .5) * co, r() * co * .016, 0, 7); c.fill(); }
        c.restore();
    }

    // ---------- Tranh điểm xuyết ----------
    const tranh = { mai: 'Mai vàng', dao: 'Đào phai', truc: 'Trúc', sen: 'Sen', khong: 'Để trơn' };
    function diemHoa(c, x, y, r, canh, giua, goc) {
        c.save(); c.translate(x, y); c.rotate(goc);
        for (let i = 0; i < 5; i++) {
            c.rotate(Math.PI * .4);
            const g = c.createRadialGradient(0, 0, r * .1, 0, -r * .55, r * .8); g.addColorStop(0, canh[0]); g.addColorStop(1, canh[1]);
            c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-r * .72, -r * .3, -r * .6, -r * 1.1, 0, -r); c.bezierCurveTo(r * .6, -r * 1.1, r * .72, -r * .3, 0, 0); c.fill();
        }
        c.strokeStyle = giua; c.fillStyle = giua; c.lineWidth = r * .07;
        for (let i = 0; i < 7; i++) { c.rotate(Math.PI * 2 / 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -r * .42); c.stroke(); c.beginPath(); c.arc(0, -r * .45, r * .08, 0, 7); c.fill(); }
        c.restore();
    }
    /** Vẽ một góc tranh vào khung tờ giấy (góc dưới bên trái). */
    function diem(c, kieu, khung, toi) {
        const { x, y, w, h } = khung, r = xucXac(2027);
        const net = (chuoi, pen, mau) => { c.fillStyle = mau; const n = { pen, d: ChuNet.doc(chuoi)[0].map(([a, b, p]) => [x + a, y + h - b, p]) }; veNet(c, n, 5); return n; };
        c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
        // Thu tranh về góc dưới trái, chừa chỗ cho bốn hàng chữ nhỏ
        c.translate(x, y + h); c.scale(.78, .78); c.translate(-x, -y - h);
        if (kieu === 'mai' || kieu === 'dao') {
            const canh = kieu === 'mai' ? ['#fff3a0', '#f5b50c'] : ['#ffe3ea', '#ee5f86'], giua = kieu === 'mai' ? '#a2470c' : '#8d1538', than = toi ? '#7a4a24' : '#3b1d0f';
            const nhanh = [['-20,20,10 40,80,10 62,150,8 128,188,7 150,262,5 196,298,2', 30], ['62,150,7 150,142,6 214,172,4 292,160,2', 17], ['128,188,5 108,262,4 126,338,2', 13], ['40,80,6 120,62,5 196,86,4 262,62,2', 15], ['150,262,4 214,282,2', 9]];
            const diemTren = nhanh.map(([s, pen]) => net(s, pen, than));
            const nhuy = [];
            diemTren.forEach((n, i) => n.ds.forEach((m, j) => { if (j % (kieu === 'mai' ? 46 : 40) === 30 && r() < .8) nhuy.push([m.x + (r() - .5) * 34, m.y + (r() - .5) * 34]); }));
            nhuy.forEach(([a, b], i) => { if (i % 4 === 3) { c.fillStyle = canh[1]; c.beginPath(); c.arc(a, b, 5 + r() * 3, 0, 7); c.fill(); } else diemHoa(c, a, b, 13 + r() * 12, canh, giua, r() * 6); });
        } else if (kieu === 'truc') {
            const than = toi ? '#3f8a58' : '#1e5c3c', la = toi ? '#54a86c' : '#17472f';
            for (const [a, pen] of [[62, 22], [118, 16]]) for (let k = 0; k < 3; k++) net(`${a + k * 8},${k * 92 - 14},9 ${a + k * 8 + 3},${k * 92 + 34},7 ${a + k * 8 + 6},${k * 92 + 74},9`, pen * (1 - k * .14), than);
            for (const [a, b] of [[86, 212], [140, 178], [78, 126], [168, 92], [106, 262]]) for (let k = 0; k < 4; k++) {
                const q = -.5 + k * .45 + (r() - .5) * .2, l = 72 + r() * 50;
                net(`${a},${b},1 ${a + Math.cos(q) * l * .4},${b - Math.sin(q) * l * .4},9 ${a + Math.cos(q) * l},${b - Math.sin(q) * l - 14},1`, 20, la);
            }
        } else if (kieu === 'sen') {
            const cuong = toi ? '#4f8a5a' : '#2c5a3a';
            net('110,-20,7 100,90,5 126,180,4', 11, cuong); net('196,-20,6 214,60,4 204,110,3', 9, cuong);
            const la = c.createRadialGradient(x + 214, y + h - 112, 8, x + 214, y + h - 112, 92); la.addColorStop(0, '#8fbf7c'); la.addColorStop(1, '#2f6b45');
            c.fillStyle = la; c.beginPath(); c.ellipse(x + 214, y + h - 112, 92, 34, -.12, 0, 7); c.fill();
            c.strokeStyle = '#1d4a2e'; c.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const q = i * .7; c.beginPath(); c.moveTo(x + 214, y + h - 112); c.quadraticCurveTo(x + 214 + Math.cos(q) * 40, y + h - 112 + Math.sin(q) * 14 - 6, x + 214 + Math.cos(q) * 84, y + h - 112 + Math.sin(q) * 29); c.stroke(); }
            const bx = x + 128, by = y + h - 186;
            for (const [q, l, wd] of [[-1.25, 70, 22], [1.25, 70, 22], [-.75, 82, 25], [.75, 82, 25], [-.3, 92, 27], [.3, 92, 27], [0, 100, 26]]) {
                c.save(); c.translate(bx, by); c.rotate(q); const g = c.createLinearGradient(0, 0, 0, -l); g.addColorStop(0, '#fff6ee'); g.addColorStop(1, '#e8588a');
                c.fillStyle = g; c.strokeStyle = '#b8356b88'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 4); c.bezierCurveTo(-wd * 1.3, -l * .3, -wd * .7, -l * .8, 0, -l); c.bezierCurveTo(wd * .7, -l * .8, wd * 1.3, -l * .3, 0, 4); c.fill(); c.stroke(); c.restore();
            }
        }
        c.restore();
    }

    // ---------- Cây bút ----------
    function veBut(c, x, y, lech, mo, co = 1) {
        c.save(); c.globalAlpha = mo; c.translate(x, y); c.scale(co, co); c.rotate(.46 + lech);
        const ong = (nua, tu, den, mau) => { const g = c.createLinearGradient(-nua, 0, nua, 0); mau.forEach((m, i) => g.addColorStop(i / (mau.length - 1), m)); c.fillStyle = g; c.beginPath(); c.roundRect(-nua, den, nua * 2, tu - den, nua * .5); c.fill(); };
        ong(14, -96, -430, ['#4a220c', '#c07a3a', '#e8b272', '#8a4a1c', '#3f1d08']); ong(18, -70, -116, ['#7a4706', '#ffe9a0', '#d8981f', '#6d3a04']); ong(10, -424, -452, ['#8a0810', '#ff6a50', '#700408']);
        const long = c.createLinearGradient(-18, 0, 18, 0); long.addColorStop(0, '#0c0504'); long.addColorStop(.42, '#54392e'); long.addColorStop(1, '#070201');
        c.fillStyle = long; c.beginPath(); c.moveTo(-16, -74); c.bezierCurveTo(-24, -40, -8, -18, 0, 0); c.bezierCurveTo(10, -18, 24, -40, 16, -74); c.fill(); c.restore();
    }

    /** Viết dần các nét lên lớp mực. moi(đầu bút) gọi mỗi khung hình để chồng lại tranh. */
    function viet(mat, nets, { ms = 3200, moi, tieng = true, ngay = false, mau = 'den' } = {}) {
        const c = mat.getContext('2d'), mucViet = mauMuc(c, mau);
        let khung = 0, huy = false, xongRoi;
        const hua = new Promise(r => { xongRoi = r; });
        const lich = []; let tong = 0, cu = null;
        nets.forEach((net, i) => {
            const ds = net.ds || (net.ds = rai(net, i * 13 + 1));
            const nhac = cu ? Math.hypot(ds[0].x - cu.x, ds[0].y - cu.y) * .28 + 26 : 0;
            const bd = tong + nhac; let t = bd;
            const moc = ds.map((m, j) => (t += j ? (m.s - ds[j - 1].s) * (.62 + m.p / 14) : 0));
            lich.push({ net, ds, bd, moc, tu: cu }); tong = t; cu = ds.at(-1);
        });
        let n = 0, daVe = 0, batDau = 0, daKeu = -1;
        const buoc = now => {
            if (huy) return;
            batDau ||= now;
            const t = ngay || lang() ? tong : (now - batDau) / ms * tong;
            let but = null;
            while (n < lich.length) {
                const l = lich[n];
                if (t < l.bd) { if (l.tu) { const u = tron(1 - (l.bd - t) / Math.max(1, l.bd - (l.tu ? lich[n - 1].moc.at(-1) : 0)), 0, 1), a = l.tu, b = l.ds[0]; but = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - Math.sin(u * Math.PI) * 26, nhac: true }; } break; }
                if (tieng && daKeu !== n && !ngay) { daKeu = n; if (l.net.pen > 14) tiep('cao', { vol: .45, pitch: .5 + (n % 4) * .08 }); }
                c.fillStyle = mucViet;
                let den = daVe; while (den < l.ds.length && l.moc[den] <= t) den++;
                if (den > daVe) { veDoan(c, l.ds, l.net.pen, daVe, den, l.net.mau); daVe = den; }
                but = l.ds[Math.max(0, daVe - 1)];
                if (daVe < l.ds.length) break;
                n++; daVe = 0;
            }
            const xong = n >= lich.length;
            moi?.(xong ? null : but, Math.min(1, t / tong));
            if (xong) { xongRoi(true); return; }
            khung = requestAnimationFrame(buoc);
        };
        if (ngay || lang()) buoc(performance.now()); else khung = requestAnimationFrame(buoc);
        return { xong: hua, huy() { huy = true; cancelAnimationFrame(khung); xongRoi(false); }, ngay() { if (huy) return; ngay = true; cancelAnimationFrame(khung); buoc(performance.now()); } };
    }

    // ---------- Người chơi tự tay tô ----------
    /**
     * canvas: khung người chơi vẽ (giữ nguyên width, height của nó). chu: chữ cần tô.
     * o: { giay, muc, do (đỡ tay, mặc định có), tienDo(đã, tổng) }
     * Trả về { xong: Promise<{diem, ho}>, vietHo(), lamLai(), doiMuc(k), doTay(bật), ve(ctx, khung), mat, huy() }
     */
    function to(canvas, chu, o = {}) {
        const W = canvas.width, H = canvas.height, c = canvas.getContext('2d');
        const kg = giay[o.giay] ? o.giay : 'dieu';
        let kieuMuc = o.muc || giay[kg][1].muc, do_ = o.do !== false;
        // Đường viền giấy tính theo bề ngang, khung rộng thì chữ phải chừa lề trên dưới cho khỏi đè viền
        const le = Math.max(W, H) * .02 + Math.min(W, H) * .03, nets = xep(chu, { x: le, y: le, w: W - le * 2, h: H - le * 2 });
        const nen = to_(W, H), mat = to_(W, H), mo = to_(W, H);
        const cm = mat.getContext('2d');
        let mucTay = mauMuc(cm, kieuMuc), banSao = null;
        toGiay(nen.getContext('2d'), 0, 0, W, H, kg);
        { const n = nen.getContext('2d'); n.strokeStyle = giay[kg][1].nhu; n.lineWidth = Math.max(3, W * .007); n.strokeRect(W * .02, W * .02, W - W * .04, H - W * .04); }
        // Khuôn mờ: cả chữ, người chơi nhìn theo mà đưa tay
        { const m = mo.getContext('2d'); m.fillStyle = kg === 'then' ? '#fff2c8' : '#3a0805'; veHet(m, nets); }
        const dich = nets.map((net, i) => {
            const ds = net.ds || (net.ds = rai(net, i * 13 + 1)), cach = Math.max(1, Math.round(Math.max(9, net.pen * .42) / tron(net.pen * .055, .55, 2.2)));
            const diem = ds.filter((m, j) => j % cach === 0 || j === ds.length - 1);
            return { ds, diem, pen: net.pen, trung: new Uint8Array(diem.length), xong: false };
        });
        const sai = Math.max(30, W * .05);
        let hienTai = 0, tay = null, dangViet = null, khung = 0, huy = false, lech = 0, soLech = 0, nhoHo = false, ketThuc;
        const hua = new Promise(r => { ketThuc = r; });
        const phu = () => dich[hienTai];

        function hienKhung(now = 0) {
            c.drawImage(nen, 0, 0);
            const d = phu();
            if (d) {
                c.globalAlpha = .17; c.drawImage(mo, 0, 0);
                const sang = kg === 'then' || kg === 'dieu' ? '#fff3c4' : '#8a1008';
                c.globalAlpha = .34; c.fillStyle = sang; d.ds.forEach((m, j) => { if (j % 2 === 0) cham(c, m, d.pen, j === 0); });
                c.globalAlpha = 1;
            }
            inMuc(c, mat);
            if (d) {
                const sang = kg === 'then' || kg === 'dieu' ? '#fff8dc' : '#9a1208';
                // Đường dẫn chấm và chấm đặt bút
                c.save(); c.setLineDash([2, 15]); c.lineCap = 'round'; c.lineWidth = 5; c.strokeStyle = sang; c.lineDashOffset = lang() ? 0 : -(now / 40) % 17;
                c.beginPath(); d.ds.forEach((m, j) => { if (j) c.lineTo(m.x, m.y); else c.moveTo(m.x, m.y); }); c.stroke(); c.restore();
                const dau = d.ds[0], dap = lang() ? 0 : Math.sin(now / 190) * 3, bk = Math.max(13, W * .019) + dap;
                c.fillStyle = '#ffd25a'; c.strokeStyle = '#5a0a06'; c.lineWidth = 4; c.beginPath(); c.arc(dau.x, dau.y, bk, 0, 7); c.fill(); c.stroke();
                c.fillStyle = '#5a0a06'; c.font = `700 ${Math.round(bk * 1.2)}px "Be Vietnam Pro", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(hienTai + 1), dau.x, dau.y + 1);
                const q = d.ds[Math.min(d.ds.length - 1, Math.max(3, Math.round(W * .06 / tron(d.pen * .055, .55, 2.2))))];
                const goc = Math.atan2(q.ty, q.tx); c.save(); c.translate(q.x, q.y); c.rotate(goc); c.fillStyle = '#ffd25a'; c.strokeStyle = '#5a0a06'; c.lineWidth = 3; c.beginPath(); c.moveTo(16, 0); c.lineTo(-8, -12); c.lineTo(-2, 0); c.lineTo(-8, 12); c.closePath(); c.stroke(); c.fill(); c.restore();
            }
            if (tay?.hien) veBut(c, tay.x, tay.y, tron((tay.x - tay.cx) / 90, -.2, .2), .96, W / 900);
        }
        const nhip = now => { if (huy) return; hienKhung(now); if (phu() && !lang() && canvas.isConnected) khung = requestAnimationFrame(nhip); };
        const lamMoi = () => { cancelAnimationFrame(khung); if (!huy) khung = requestAnimationFrame(nhip); };

        const chamMuc = (x, y) => {
            for (let i = 0; i < dich.length; i++) {
                const d = dich[i]; if (d.xong) continue;
                const tam = i === hienTai ? sai : sai * .6;
                for (let j = 0; j < d.diem.length; j++) if (!d.trung[j] && Math.hypot(d.diem[j].x - x, d.diem[j].y - y) <= tam) d.trung[j] = 1;
            }
        };
        function xet() {
            let doi = false;
            dich.forEach(d => {
                if (d.xong) return;
                const du = d.trung.reduce((a, b) => a + b, 0) / d.trung.length;
                if (du >= (d.diem.length <= 3 ? .5 : .8) && (d.trung[d.trung.length - 1] || du > .9 || d.diem.length <= 3)) { d.xong = true; doi = true; }
            });
            if (!doi) return;
            while (hienTai < dich.length && dich[hienTai].xong) hienTai++;
            o.tienDo?.(dich.filter(d => d.xong).length, dich.length);
            tiep('dung', { vol: .35, pitch: 1 + hienTai * .03 });
            if (hienTai >= dich.length) hoanTat();
        }
        function hoanTat() {
            if (dangViet === false) return;
            dangViet = false; tay = null; cancelAnimationFrame(khung); hienKhung();
            const diemSo = soLech ? tron(Math.round(100 - lech / soLech / sai * 55), 40, 100) : 100;
            ketThuc({ diem: diemSo, ho: nhoHo });
        }
        // Lực ngòi theo chỗ đang tô và theo tay nhanh hay chậm
        function gan(x, y) {
            const d = phu(); let tot = null, xa = 1e9;
            if (d) for (let j = 0; j < d.ds.length; j += 2) {
                const m = d.ds[j], l = Math.hypot(m.x - x, m.y - y) + Math.abs(j - tay.j) * .12;
                if (l < xa) { xa = l; tot = m; tay.moiJ = j; }
            }
            return tot && Math.hypot(tot.x - x, tot.y - y) < sai * 1.3 ? tot : null;
        }
        function di(x, y, luc) {
            const g = gan(x, y), dt = Math.max(8, luc - tay.luc), v = Math.hypot(x - tay.gx, y - tay.gy) / dt;
            tay.gx = x; tay.gy = y; tay.luc = luc;
            chamMuc(x, y);
            if (g) { tay.j = tay.moiJ; lech += Math.hypot(g.x - x, g.y - y); soLech++; }
            const nx = g && do_ ? x + (g.x - x) * .55 : x, ny = g && do_ ? y + (g.y - y) * .55 : y;
            const pen = phu()?.pen || W * .045;
            const muon = (g ? g.p : 6.5) * tron(1.14 - v * .16, .6, 1.1);
            tay.p += (muon - tay.p) * .4;
            const doan = Math.hypot(nx - tay.x, ny - tay.y), n = Math.max(1, Math.ceil(doan / tron(pen * .055, .55, 2.2)));
            const tx = doan ? (nx - tay.x) / doan : 0, ty = doan ? (ny - tay.y) / doan : 1;
            cm.fillStyle = mucTay;
            for (let i = 1; i <= n; i++) {
                const t = i / n; tay.s += doan / n;
                cham(cm, { x: tay.x + (nx - tay.x) * t, y: tay.y + (ny - tay.y) * t, p: tay.p, tx, ty, s: tay.s, u: 0, hat: tay.hat }, tay.pen = pen, false);
            }
            tay.cx = tay.x; tay.x = nx; tay.y = ny;
            tay.keu += doan; if (tay.keu > W * .11) { tay.keu = 0; tiep('cao', { vol: .22, pitch: .5 + Math.random() * .25 }); }
        }
        const cho = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - canvas.clientLeft) * W / canvas.clientWidth, (e.clientY - r.top - canvas.clientTop) * H / canvas.clientHeight]; };
        const xuong = e => {
            if (huy || dangViet !== null || tay || e.button > 0) return; e.preventDefault();
            try { canvas.setPointerCapture(e.pointerId); } catch { /* vẫn tô được */ }
            const [x, y] = cho(e), pen = phu()?.pen || W * .045;
            tay = { id: e.pointerId, x, y, cx: x, gx: x, gy: y, p: 6, s: 0, j: 0, keu: 0, luc: e.timeStamp, hat: Math.random() * 90, pen, hien: e.pointerType === 'mouse' };
            const g = gan(x, y); if (g) { tay.p = Math.max(2, g.p); tay.j = tay.moiJ; if (do_) { tay.x = x + (g.x - x) * .55; tay.y = y + (g.y - y) * .55; } }
            cm.fillStyle = mucTay; cham(cm, { x: tay.x, y: tay.y, p: tay.p, tx: 0, ty: 1, s: 0, u: 0, hat: tay.hat }, pen, false);
            chamMuc(x, y); tiep('paper', { vol: .3 }); lamMoi();
        };
        const keo = e => {
            if (!tay || e.pointerId !== tay.id) return; e.preventDefault();
            for (const q of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) di(...cho(q), q.timeStamp || e.timeStamp);
            if (lang()) hienKhung();
        };
        const nhac = e => { if (!tay || e.pointerId !== tay.id) return; tay = null; xet(); if (!huy && dangViet === null) lamMoi(); };
        canvas.style.touchAction = 'none';
        canvas.addEventListener('pointerdown', xuong); canvas.addEventListener('pointermove', keo);
        canvas.addEventListener('pointerup', nhac); canvas.addEventListener('pointercancel', nhac);
        const thoi = () => { canvas.removeEventListener('pointerdown', xuong); canvas.removeEventListener('pointermove', keo); canvas.removeEventListener('pointerup', nhac); canvas.removeEventListener('pointercancel', nhac); };

        lamMoi();
        document.fonts?.load('700 20px "Be Vietnam Pro"').then(() => { if (!huy && dangViet === null) lamMoi(); }).catch(() => {});
        o.tienDo?.(0, dich.length);

        return {
            xong: hua, mat,
            vietHo() {
                if (huy || dangViet !== null) return;
                const con = nets.filter((n, i) => !dich[i].xong); nhoHo = con.length > 0; tay = null; cancelAnimationFrame(khung);
                hienTai = dich.length;
                dangViet = viet(mat, con, { mau: kieuMuc, ms: Math.min(2600, 500 + con.length * 160), moi: but => { hienKhung(); if (but) veBut(c, but.x, but.y, 0, 1, W / 900); } });
                dangViet.xong.then(ok => { if (!ok || huy) return; dich.forEach(d => { d.xong = true; }); o.tienDo?.(dich.length, dich.length); dangViet = null; hoanTat(); });
            },
            lamLai() {
                if (huy || dangViet !== null) return false;
                cm.clearRect(0, 0, W, H); dich.forEach(d => { d.xong = false; d.trung.fill(0); }); hienTai = 0; lech = soLech = 0; o.tienDo?.(0, dich.length); lamMoi(); return true;
            },
            doiMuc(k) { if (muc[k]) { kieuMuc = k; mucTay = mauMuc(cm, k); nhuom(cm, k); hienKhung(); } },
            doTay(bat) { do_ = !!bat; },
            /** Vẽ chữ người chơi đã viết vào khung {x, y, w, h} của một canvas khác. */
            ve(ctx, k, kieu = kieuMuc) {
                const hop = hopCua(nets), le = Math.max(...nets.map(n => n.pen)), sx = hop.x0 - le, sy = hop.y0 - le, sw = hop.x1 - hop.x0 + le * 2, sh = hop.y1 - hop.y0 + le * 2;
                // Bản sao đổi màu chỉ làm lại khi đổi mực hoặc chữ chưa tô xong
                if (!banSao || banSao.kieu !== kieu || dangViet !== false) {
                    const t = banSao?.t || to_(W, H), x = t.getContext('2d'); x.clearRect(0, 0, W, H); x.drawImage(mat, 0, 0); nhuom(x, kieu); banSao = { t, kieu };
                }
                const ty = Math.min(k.w / sw, k.h / sh);
                ctx.drawImage(banSao.t, sx, sy, sw, sh, k.x + (k.w - sw * ty) / 2, k.y + (k.h - sh * ty) / 2, sw * ty, sh * ty);
            },
            huy() { if (huy) return; huy = true; cancelAnimationFrame(khung); thoi(); dangViet?.huy?.(); }
        };
    }

    /** Vẽ một chữ đã viết xong vào khung {x, y, w, h}. o: { muc } */
    function ve(c, chu, khung, o = {}) {
        const W = Math.max(1, Math.round(khung.w)), H = Math.max(1, Math.round(khung.h)), mat = to_(W, H);
        const m = mat.getContext('2d'); m.fillStyle = mauMuc(m, o.muc); veHet(m, xep(chu, { x: 0, y: 0, w: W, h: H }));
        inMuc(c, mat, khung.x, khung.y);
    }

    return { xep, xepDong, veHet, viet, to, ve, toGiay, lien, trien, diem, veBut, mauMuc, inMuc, muc, giay, tranh, hopCua };
})();
