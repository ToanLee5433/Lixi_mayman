/* ============================================
   CHỮ ÔNG ĐỒ BẰNG PHÔNG THƯ PHÁP
   Hai phông của Thái Hiếu (art/fonts/LICENSE-thai-hieu.txt): "đại tự" cho chữ lớn, "tiểu tự" cho thơ và lạc khoản.
   Ở đây: nạp phông, xếp chữ vào khung, và cho thầy "viết" bằng cách để mực loang dọc theo nét.
   chu-but.js gọi vào; không nạp được phông thì chu-but.js tự dùng bộ chữ vẽ tay (chu-net.js, chu-mau.js).
   ============================================ */
const ChuPhong = (() => {
    const LON = 'Ong Do Dai', NHO = 'Ong Do Tieu'; // khai báo @font-face ở xin-chu.css
    let san = false, dangNap = null, maBut = null;

    /** Nạp hai phông (chỉ khi cần, chừng 340 KB). Trả về Promise<true nếu dùng được>. */
    function nap(cho = 7000) {
        if (san) return Promise.resolve(true);
        if (!dangNap) {
            dangNap = Promise.all([document.fonts.load(`100px "${LON}"`, 'Phúc Đỗ'), document.fonts.load(`40px "${NHO}"`, 'Xuân ộ')])
                .then(([a, b]) => { san = a.length > 0 && b.length > 0; if (!san) dangNap = null; return san; }, () => { dangNap = null; return false; });
        }
        return Promise.race([dangNap, new Promise(r => setTimeout(() => r(san), cho))]);
    }

    /** Ông đồ viết hoa chữ đầu mỗi tiếng, không viết in cả chữ. */
    const hoa = chu => String(chu).normalize('NFC').trim().split(/\s+/).map(t => t.charAt(0).toLocaleUpperCase('vi') + t.slice(1).toLocaleLowerCase('vi')).join(' ');

    // ---------- Xếp chữ ----------
    /** so: số đo từng tiếng ở cỡ em {l, r, a, d}. Chọn xếp chồng hay viết một hàng, cái nào chữ to hơn thì lấy. */
    function chia(so, { x, y, w, h }, em) {
        const phuong = [], cach = em * .2;
        { // Một hàng, các tiếng cùng chân chữ
            const rong = so.reduce((s, m) => s + m.l + m.r, 0) + cach * (so.length - 1), a = Math.max(...so.map(m => m.a)), d = Math.max(...so.map(m => m.d));
            let cx = -rong / 2;
            const o = so.map(m => { const q = { x: cx + m.l, y: (a - d) / 2 }; cx += m.l + m.r + cach; return q; });
            phuong.push({ kieu: 'ngang', rong, cao: a + d, o });
        }
        if (so.length > 1) { // Chồng từng tiếng, so le như ông đồ treo liễn
            const chong = -em * .06, rongNhat = Math.max(...so.map(m => m.l + m.r)), le = rongNhat * .06;
            const cao = so.reduce((s, m) => s + m.a + m.d, 0) + chong * (so.length - 1);
            let cy = -cao / 2;
            const o = so.map((m, i) => { const q = { x: -(m.r - m.l) / 2 + (i % 2 ? le : -le), y: cy + m.a }; cy += m.a + m.d + chong; return q; });
            phuong.push({ kieu: 'doc', rong: rongNhat + le * 2, cao, o });
        }
        const co = p => Math.min(w / p.rong, h / p.cao), tot = phuong.reduce((a, b) => (co(b) > co(a) ? b : a)), k = co(tot);
        return { kieu: tot.kieu, k, o: tot.o.map(q => ({ x: x + w / 2 + q.x * k, y: y + h / 2 + q.y * k })) };
    }

    let thuoc = null;
    function do_(chu, phong, co) {
        thuoc ||= document.createElement('canvas').getContext('2d');
        thuoc.font = `${co}px "${phong}"`; thuoc.textAlign = 'left'; thuoc.textBaseline = 'alphabetic';
        const m = thuoc.measureText(chu);
        return { l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent, rong: m.width };
    }

    /** Chữ lớn trong khung {x, y, w, h}: mỗi tiếng một mảnh. Chưa có phông thì trả về null. */
    function xep(chu, khung) {
        if (!san) return null;
        const tieng = hoa(chu).split(' ').slice(0, 4), em = 200, so = tieng.map(t => do_(t, LON, em));
        const { k, o } = chia(so, khung, em);
        return tieng.map((t, i) => ({ phong: LON, chu: t, co: em * k, x: o[i].x, y: o[i].y, hop: hopChu(o[i].x, o[i].y, so[i], k) }));
    }
    const hopChu = (x, y, m, k) => ({ x0: x - m.l * k - 3, y0: y - m.a * k - 3, x1: x + m.r * k + 3, y1: y + m.d * k + 3 });

    /** Một dòng chữ nhỏ, giữa tại x, chân chữ tại y. co là chiều cao thân chữ thường, dài quá rong thì thu lại. */
    function dong(chu, x, y, co, rong) {
        if (!san) return null;
        const chuoi = String(chu).normalize('NFC');
        let cao = co * 2.75, m = do_(chuoi, NHO, cao);
        if (m.l + m.r > rong) { const k = rong / (m.l + m.r); cao *= k; m = do_(chuoi, NHO, cao); }
        const trai = x - (m.l + m.r) / 2 + m.l;
        return [{ phong: NHO, chu: chuoi, co: cao, x: trai, y, hop: hopChu(trai, y, m, 1), dong: true }];
    }

    /** Tô một mảnh bằng fillStyle đang đặt. */
    function ve(c, m) {
        c.save(); c.font = `${m.co}px "${m.phong}"`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(m.chu, m.x, m.y); c.restore();
    }

    // ---------- Mực loang theo nét ----------
    /**
     * alpha: độ đậm từng điểm của chữ (w × h). Trả về d: thứ tự mực tới từng điểm (-1 là không có mực), max: điểm cuối.
     * Mực đi dọc theo nét từ đầu bút trên bên trái; từng cụm nét từ trái sang phải, dấu nhỏ đánh sau cùng.
     */
    function loang(alpha, w, h) {
        const muc = new Uint8Array(w * h); // nở ra một điểm để mép chữ không bị cắt
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (alpha[y * w + x] <= 20) continue;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) muc[(y + dy) * w + x + dx] = 1;
        }
        const ke = [[-1, 0, 2], [1, 0, 2], [0, -1, 2], [0, 1, 2], [-1, -1, 3], [1, -1, 3], [-1, 1, 3], [1, 1, 3]]; // đi chéo dài gấp rưỡi
        const lan = (i, f) => { const x = i % w, y = (i - x) / w; for (const [dx, dy, gia] of ke) { const a = x + dx, b = y + dy; if (a >= 0 && a < w && b >= 0 && b < h && muc[b * w + a]) f(b * w + a, gia); } };
        const thuocCum = new Int32Array(w * h).fill(-1), cum = [];
        for (let i = 0; i < w * h; i++) {
            if (!muc[i] || thuocCum[i] >= 0) continue;
            const id = cum.length, ds = [i]; thuocCum[i] = id;
            let trai = w, dau = i, diem = 1e9;
            for (let n = 0; n < ds.length; n++) {
                const j = ds[n], x = j % w, y = (j - x) / w, uu = x + y * .9;
                trai = Math.min(trai, x); if (uu < diem) { diem = uu; dau = j; }
                lan(j, q => { if (thuocCum[q] < 0) { thuocCum[q] = id; ds.push(q); } });
            }
            cum.push({ co: ds.length, trai, dau });
        }
        const lonNhat = Math.max(1, ...cum.map(c => c.co)), nho = c => c.co < lonNhat * .18;
        cum.sort((a, b) => nho(a) - nho(b) || a.trai - b.trai);
        const d = new Float32Array(w * h).fill(-1), dauCum = [];
        let truoc = 0;
        for (const c of cum) {
            const xa = new Int32Array(w * h).fill(1e9), xo = [[c.dau]]; // hàng đợi theo khoảng cách
            xa[c.dau] = 0; let cuoi = 0; dauCum.push(truoc);
            for (let g = 0; g < xo.length; g++) for (const j of xo[g] || []) {
                if (xa[j] !== g) continue;
                d[j] = truoc + g / 2; cuoi = Math.max(cuoi, g / 2);
                lan(j, (q, gia) => { const moi = g + gia; if (moi < xa[q]) { xa[q] = moi; (xo[moi] ||= []).push(q); } });
            }
            truoc += cuoi + 6; // nhấc bút sang cụm sau
        }
        return { d, max: Math.max(1, truoc - 6), dauCum };
    }

    const to_ = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    /** Chuẩn bị một mảnh để viết dần: ảnh mực đúng màu và thứ tự loang. mau: hàm đặt fillStyle cho một context cỡ W×H. */
    function soan(m, W, H, mau) {
        const x = Math.max(0, Math.floor(m.hop.x0)), y = Math.max(0, Math.floor(m.hop.y0));
        const w = Math.max(1, Math.min(W, Math.ceil(m.hop.x1)) - x), h = Math.max(1, Math.min(H, Math.ceil(m.hop.y1)) - y);
        const ca = to_(W, H), cc = ca.getContext('2d'); cc.fillStyle = mau(cc); ve(cc, m);
        const muc = to_(w, h); muc.getContext('2d').drawImage(ca, -x, -y);
        if (m.dong) return { x, y, w, h, muc, dai: w };
        const s = Math.min(1, 230 / Math.max(w, h)), sw = Math.max(1, Math.round(w * s)), sh = Math.max(1, Math.round(h * s));
        const nhoC = to_(sw, sh), n = nhoC.getContext('2d', { willReadFrequently: true }); n.drawImage(muc, 0, 0, sw, sh);
        const du = n.getImageData(0, 0, sw, sh).data, alpha = new Uint8Array(sw * sh);
        for (let i = 0; i < alpha.length; i++) alpha[i] = du[i * 4 + 3];
        const kq = loang(alpha, sw, sh);
        const thuTu = []; kq.d.forEach((v, i) => { if (v >= 0) thuTu.push(i); }); thuTu.sort((a, b) => kq.d[a] - kq.d[b]);
        return { x, y, w, h, muc, sw, sh, d: kq.d, max: kq.max, thuTu, dai: kq.max / s, moc: kq.dauCum };
    }

    /**
     * Viết dần các mảnh lên lớp mat (giữ nguyên thứ đã có trên đó).
     * o: { ms, mau: c => fillStyle, moi(đầu bút | null, phần đã viết), keu(), ngay: () => bool }
     * Trả về { xong: Promise<boolean>, huy(), ngay() }
     */
    function viet(mat, manh, { ms, mau, moi, keu, lien = false } = {}) {
        const c = mat.getContext('2d'), W = mat.width, H = mat.height;
        const daCo = to_(W, H), cu = daCo.getContext('2d'); cu.drawImage(mat, 0, 0);
        let huy = false, khung = 0, xongRoi, hienLuon = lien;
        const hua = new Promise(r => { xongRoi = r; });
        const bai = manh.map(m => soan(m, W, H, mau));
        const tong = bai.reduce((s, b) => s + b.dai + 30, 0) || 1, thoi = ms || Math.min(5200, 900 + tong * 2.2);
        let i = 0, batDau = 0, qua = 0, but = null, tam = null, anh = null, nhoCtx = null, daLoang = 0, cumSau = 0;
        const xep = () => { c.clearRect(0, 0, W, H); c.drawImage(daCo, 0, 0); };
        const xongManh = b => { cu.drawImage(b.muc, b.x, b.y); qua += b.dai + 30; i++; tam = null; daLoang = 0; cumSau = 0; };
        const buoc = now => {
            if (huy) return;
            batDau ||= now;
            const t = hienLuon ? tong : (now - batDau) / thoi * tong;
            while (i < bai.length && t >= qua + bai[i].dai) xongManh(bai[i]);
            xep();
            const b = bai[i];
            if (b) {
                const u = Math.max(0, Math.min(1, (t - qua) / b.dai));
                if (b.d === undefined) { // dòng chữ nhỏ: mực đi từ trái sang phải
                    const rong = Math.max(1, Math.round(b.w * u));
                    if (u > 0) c.drawImage(b.muc, 0, 0, rong, b.h, b.x, b.y, rong, b.h);
                    but = u > 0 ? { x: b.x + rong, y: b.y + b.h * (.52 + .16 * Math.sin(rong / 9)) } : but;
                } else {
                    if (!tam) { tam = to_(b.w, b.h); nhoCtx = to_(b.sw, b.sh); anh = nhoCtx.getContext('2d').createImageData(b.sw, b.sh); keu?.(); }
                    const toi = u * b.max;
                    let gan = null, xaGan = 1e9;
                    while (daLoang < b.thuTu.length && b.d[b.thuTu[daLoang]] <= toi) {
                        const p = b.thuTu[daLoang++]; anh.data[p * 4 + 3] = 255;
                        const x = b.x + (p % b.sw + .5) * b.w / b.sw, y = b.y + (Math.floor(p / b.sw) + .5) * b.h / b.sh;
                        const l = but ? Math.hypot(x - but.x, y - but.y) : 0;
                        if (b.d[p] > toi - 4 && l < xaGan) { xaGan = l; gan = { x, y }; }
                    }
                    if (gan) but = but && xaGan < 60 ? { x: but.x + (gan.x - but.x) * .5, y: but.y + (gan.y - but.y) * .5 } : gan;
                    if (cumSau < b.moc.length && toi >= b.moc[cumSau]) { if (cumSau) keu?.(); cumSau++; }
                    nhoCtx.getContext('2d').putImageData(anh, 0, 0);
                    const x = tam.getContext('2d');
                    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, b.w, b.h); x.drawImage(nhoCtx, 0, 0, b.w, b.h);
                    x.globalCompositeOperation = 'source-in'; x.drawImage(b.muc, 0, 0);
                    c.drawImage(tam, b.x, b.y);
                }
            }
            const xong = i >= bai.length;
            moi?.(xong ? null : but, Math.min(1, t / tong));
            if (xong) { xongRoi(true); return; }
            khung = requestAnimationFrame(buoc);
        };
        if (hienLuon) buoc(performance.now()); else khung = requestAnimationFrame(buoc);
        return { xong: hua, huy() { huy = true; cancelAnimationFrame(khung); xongRoi(false); }, ngay() { if (huy) return; hienLuon = true; cancelAnimationFrame(khung); buoc(performance.now()); } };
    }

    return { nap, hoa, chia, xep, dong, ve, loang, viet, sanSang: () => san };
})();

if (typeof module !== 'undefined') module.exports = ChuPhong;
