/* ============================================
   CHỮ ÔNG ĐỒ BẰNG PHÔNG THƯ PHÁP
   Hai phông của Thái Hiếu (art/fonts/LICENSE-thai-hieu.txt): "đại tự" cho chữ lớn, "tiểu tự" cho thơ và lạc khoản.
   Ở đây: nạp phông, xếp chữ vào khung, và cho thầy "viết": mực đi theo đường bút ghi trong chu-duong.js
   (đúng thứ tự nét, dấu đánh sau cùng); thiếu đường bút thì mực loang dọc theo nét.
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

    const daDo = new Map(); // đo chữ cỡ 1000 tốn thời gian trên máy yếu: nhớ lại
    function doNho(chu, phong) {
        const k = phong + '|' + chu; let m = daDo.get(k);
        if (!m) { if (daDo.size > 600) daDo.clear(); daDo.set(k, m = do_(chu, phong, 1000)); }
        return m;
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

    // ---------- Mực đi theo đường bút ----------
    const DUONG = () => (typeof ChuDuong === 'undefined' ? null : ChuDuong);
    const docNet = s => s.split('|').map(q => {
        q = q.trim(); const sau = q[0] === '+';
        return { sau, p: (sau ? q.slice(1) : q).trim().split(/\s+/).map(v => v.split(',').map(Number)) };
    });
    /**
     * Đường bút của một dòng chữ, đúng thứ tự viết: hết các chữ cái của một tiếng rồi mới tới dấu, gạch ngang, chấm.
     * ho: 'lon' | 'nho'. do(chuỗi): { rong, l, r, a, d } ở cỡ 1000. Trả về [{ p: [[x, y]...], dau, to? }] đơn vị 1/1000 cỡ chữ.
     */
    function duong(chu, ho, doChu) {
        const db = DUONG()?.[ho];
        if (!db) return null;
        const chuoi = String(chu).normalize('NFC'), co = k => Object.hasOwn(db.net, k) || Object.hasOwn(db.ghep, k), ra = [];
        let sauDo = [], i = 0;
        const het = () => { sauDo.forEach((n, k) => ra.push({ ...n, dau: k === 0 })); sauDo = []; };
        while (i < chuoi.length) {
            if (/\s/.test(chuoi[i])) { het(); i++; continue; }
            // Phông tiểu tự nối liền vài cụm (ươ, ôi…): lấy cụm dài nhất có đường bút riêng
            const dai = [3, 2].find(n => i + n <= chuoi.length && co(chuoi.slice(i, i + n))) || 1;
            const k = chuoi.slice(i, i + dai), x = doChu(chuoi.slice(0, i + dai)).rong - doChu(k).rong;
            const doi = p => p.map(([a, b]) => [a + x, b]);
            const dauTieng = i === 0 || /\s/.test(chuoi[i - 1]);
            i += dai;
            if (!co(k)) { // dấu câu, chữ số…: bút quét từ trên xuống cho phủ hết hình
                const m = doChu(k), cx = x + (m.r - m.l) / 2;
                if (m.l + m.r > 0) ra.push({ p: [[cx, -m.a], [cx, m.d]], to: (m.l + m.r) / 2 + 20, dau: dauTieng });
                continue;
            }
            const [goc, ...dauRoi] = Object.hasOwn(db.net, k) ? [k] : db.ghep[k];
            docNet(db.net[goc]).forEach((n, j) => (n.sau ? sauDo : ra).push({ p: doi(n.p), dau: dauTieng && j === 0 }));
            [...dauRoi].sort((a, b) => a[1] - b[1]).forEach(([mau, , x0, y0, x1, y1]) => {
                docNet(db.mau[mau]).forEach(n => sauDo.push({ p: doi(n.p.map(([u, v]) => [x0 + u / 100 * (x1 - x0), y0 + v / 100 * (y1 - y0)])) }));
            });
        }
        het();
        return ra;
    }

    /** Lấy điểm cách đều trên đường cong mượt đi qua các mốc (Catmull-Rom). */
    function lamMuot(p, buoc) {
        if (p.length < 2) return p.slice();
        const ra = [p[0]];
        for (let i = 0; i + 1 < p.length; i++) {
            const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
            const n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / buoc));
            for (let k = 1; k <= n; k++) {
                const t = k / n, t2 = t * t, t3 = t2 * t;
                ra.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)));
            }
        }
        return ra;
    }

    /**
     * Hành trình đầu bút: nets (toạ độ điểm ảnh) thành các mốc [lúc, x, y, nét, bề rộng ép], lúc tính bằng quãng đường.
     * em: cỡ chữ (điểm ảnh). Nhịp đều từ nét đầu tới nét cuối, giữa hai nét có một quãng nhấc bút.
     */
    function hanhTrinh(nets, em) {
        const buoc = Math.max(1, em * .004), moc = [], nhip = [];
        let t = 0, truoc = null;
        nets.forEach((n, so) => {
            const p = lamMuot(n.p, buoc);
            if (truoc) t += em * .05 + Math.min(em * .35, Math.hypot(p[0][0] - truoc[0], p[0][1] - truoc[1]) * .3);
            if (n.dau) nhip.push(t);
            p.forEach((q, i) => { if (i) t += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]); moc.push([t, q[0], q[1], so, n.to || 0]); });
            t += em * .02; // chấm, nét cụt cũng phải thấy được
            truoc = p[p.length - 1];
        });
        return { moc, max: Math.max(1, t), nhip };
    }

    /** Khoảng cách (chamfer 3-4, chia 3) từ mỗi điểm bằng 1 tới điểm bằng 0 gần nhất. */
    function* cach(a, w, h) {
        const d = new Float32Array(w * h);
        for (let i = 0; i < d.length; i++) d[i] = a[i] ? 1e6 : 0;
        const lay = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
        for (let y = 0; y < h; y++) { if (y % 24 === 23) yield; for (let x = 0; x < w; x++) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], lay(x - 1, y) + 3, lay(x, y - 1) + 3, lay(x - 1, y - 1) + 4, lay(x + 1, y - 1) + 4); } }
        for (let y = h - 1; y >= 0; y--) { if (y % 24 === 23) yield; for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) d[i] = Math.min(d[i], lay(x + 1, y) + 3, lay(x, y + 1) + 3, lay(x + 1, y + 1) + 4, lay(x - 1, y + 1) + 4); } }
        for (let i = 0; i < d.length; i++) d[i] /= 3;
        return d;
    }

    /** Xếp các điểm theo lúc mực tới, đếm theo từng khắc thay vì so từng cặp (nhanh hơn hẳn trên máy yếu). */
    function theoLuc(d, ds) {
        let lon = 0; for (const i of ds) if (d[i] > lon) lon = d[i];
        const dem = new Int32Array((lon * 2 | 0) + 2), ra = new Int32Array(ds.length);
        for (const i of ds) dem[(d[i] * 2 | 0) + 1]++;
        for (let k = 1; k < dem.length; k++) dem[k] += dem[k - 1];
        for (const i of ds) ra[dem[d[i] * 2 | 0]++] = i;
        return ra;
    }

    /**
     * alpha (w × h) và hành trình đầu bút → d: lúc mực hiện ở từng điểm (-1 là không có mực).
     * Đầu bút quét đĩa mực rộng theo bề dày nét tại chỗ đó; chỗ đĩa không tới (xơ cọ) theo điểm mực liền kề.
     */
    function* lichTung(alpha, w, h, ht, em) {
        const N = w * h, muc = new Uint8Array(N), dac = new Uint8Array(N);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            if (alpha[y * w + x] <= 20) continue;
            dac[y * w + x] = 1;
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) muc[(y + dy) * w + x + dx] = 1;
        }
        // Khép các kẽ xơ cọ để đo đúng bề dày nét
        const kin = Math.max(1, Math.round(em * .0107));
        const ngoai = yield* cach(dac.map(v => 1 - v), w, h), no = new Uint8Array(N);
        for (let i = 0; i < N; i++) no[i] = ngoai[i] <= kin ? 1 : 0;
        const sau = yield* cach(no, w, h), khep = new Uint8Array(N);
        for (let i = 0; i < N; i++) khep[i] = sau[i] > kin || dac[i] ? 1 : 0;
        const day = yield* cach(khep, w, h);
        yield;
        // Mỗi mảng mực rời mang một số, để bút đi ở nét này không làm hiện mảng bên cạnh
        const nhan = new Int32Array(N), hang = new Int32Array(N);
        const quanh = (i, f) => { const x = i % w, y = (i - x) / w; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) f((y + dy) * w + x + dx); };
        for (let i = 0, id = 0; i < N; i++) {
            if (nhan[i] || !(muc[i] || khep[i])) continue;
            nhan[i] = ++id; hang[0] = i;
            for (let dau = 0, cuoi = 1; dau < cuoi; dau++) quanh(hang[dau], q => { if (!nhan[q] && (muc[q] || khep[q])) { nhan[q] = id; hang[cuoi++] = q; } });
        }
        yield;
        const d = new Float32Array(N).fill(-1), hut = Math.round(em * .0143);
        const min = Math.max(2, em * .0129), max = Math.max(3, em * .0857), them = Math.max(1.2, em * .0071);
        let nx = -1e9, ny = -1e9, nr = 0, net = -1;
        for (let n = 0; n < ht.moc.length; n++) {
            if (n % 16 === 15) yield;
            const [t, mx, my, so, ep] = ht.moc[n];
            // Đĩa mực sát đĩa trước gần như không thêm gì: bỏ qua cho máy yếu đỡ tính
            if (so === net && ht.moc[n + 1]?.[3] === so && (mx - nx) ** 2 + (my - ny) ** 2 < (nr * .3) ** 2) continue;
            // Bắt đầu đĩa mực ở giữa bề dày nét gần đầu bút nhất
            let cx = Math.round(mx), cy = Math.round(my), tot = -1e9;
            for (let y = cy - hut, y1 = cy + hut; y <= y1; y++) for (let x = Math.round(mx) - hut; x <= Math.round(mx) + hut; x++) {
                if (x < 0 || y < 0 || x >= w || y >= h || !day[y * w + x]) continue;
                const diem = day[y * w + x] - .35 * Math.sqrt((x - mx) * (x - mx) + (y - my) * (y - my));
                if (diem > tot) { tot = diem; cx = x; cy = y; }
            }
            const trong = cx >= 0 && cy >= 0 && cx < w && cy < h, id = trong ? nhan[cy * w + cx] : 0;
            const r = ep || Math.max(min, Math.min(max, (trong ? day[cy * w + cx] : 0) * 1.25 + them));
            nx = mx; ny = my; nr = r; net = so;
            for (let y = Math.max(0, Math.ceil(cy - r)); y <= Math.min(h - 1, cy + r); y++) for (let x = Math.max(0, Math.ceil(cx - r)); x <= Math.min(w - 1, cx + r); x++) {
                const i = y * w + x;
                if (d[i] < 0 && muc[i] && (ep || !id || nhan[i] === id) && (x - cx) ** 2 + (y - cy) ** 2 <= r * r) d[i] = t;
            }
        }
        yield;
        let cuoi = 0;
        for (let i = 0; i < N; i++) if (d[i] >= 0) hang[cuoi++] = i;
        hang.set(theoLuc(d, hang.subarray(0, cuoi)));
        for (let dau = 0; dau < cuoi; dau++) { const j = hang[dau]; quanh(j, q => { if (muc[q] && d[q] < 0) { d[q] = d[j] + 1; hang[cuoi++] = q; } }); }
        yield;
        // Mảng mực rời đường bút không chạm tới: hiện theo mốc gần nó nhất
        for (let i = 0; i < N; i++) {
            if (!muc[i] || d[i] >= 0) continue;
            const x = i % w, y = (i - x) / w; let gan = 1e12;
            for (let k = 0; k < ht.moc.length; k += 3) { const [t, a, b] = ht.moc[k], l = (a - x) ** 2 + (b - y) ** 2; if (l < gan) { gan = l; d[i] = t; } }
        }
        for (let i = 0; i < N; i++) if (d[i] > ht.max) d[i] = ht.max;
        return d;
    }
    const lich = (...a) => { const g = lichTung(...a); let n; do n = g.next(); while (!n.done); return n.value; };

    const to_ = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const thuTuCua = d => { const ds = []; for (let i = 0; i < d.length; i++) if (d[i] >= 0) ds.push(i); return theoLuc(d, ds); };
    /**
     * Chuẩn bị một mảnh để viết dần: ảnh mực đúng màu, hành trình đầu bút, và nap() tính lúc hiện của từng điểm khi tới lượt.
     * mau: hàm đặt fillStyle cho một context cỡ W×H.
     */
    function soan(m, W, H, mau) {
        const x = Math.max(0, Math.floor(m.hop.x0)), y = Math.max(0, Math.floor(m.hop.y0));
        const w = Math.max(1, Math.min(W, Math.ceil(m.hop.x1)) - x), h = Math.max(1, Math.min(H, Math.ceil(m.hop.y1)) - y);
        const ca = to_(W, H), cc = ca.getContext('2d'); cc.fillStyle = mau(cc); ve(cc, m);
        const muc = to_(w, h); muc.getContext('2d').drawImage(ca, -x, -y);
        const nets = duong(m.chu, m.phong === LON ? 'lon' : 'nho', s => doNho(s, m.phong));
        // Dòng chữ nhỏ giữ nguyên cỡ; chữ lớn thu lại cho máy yếu đỡ nặng
        const s = m.dong ? 1 : Math.min(1, (nets ? 320 : 230) / Math.max(w, h)), sw = Math.max(1, Math.round(w * s)), sh = Math.max(1, Math.round(h * s));
        const alpha = () => {
            const nhoC = to_(sw, sh), n = nhoC.getContext('2d', { willReadFrequently: true }); n.drawImage(muc, 0, 0, sw, sh);
            const du = n.getImageData(0, 0, sw, sh).data, a = new Uint8Array(sw * sh);
            for (let i = 0; i < a.length; i++) a[i] = du[i * 4 + 3];
            return a;
        };
        const bai = { x, y, w, h, muc, sw, sh };
        if (nets?.length) {
            const k = m.co / 1000, em = m.co * s;
            const ht = hanhTrinh(nets.map(n => ({ ...n, p: n.p.map(([a, b]) => [(m.x + a * k - x) * s, (m.y + b * k - y) * s]), to: n.to && n.to * k * s })), em);
            return Object.assign(bai, { max: ht.max, dai: ht.max / s, moc: ht.nhip, but: ht.moc, s, *nap() { const a = alpha(); yield; bai.d = yield* lichTung(a, sw, sh, ht, em); yield; bai.thuTu = thuTuCua(bai.d); } });
        }
        if (m.dong) return { x, y, w, h, muc, dai: w }; // thiếu đường bút: dòng nhỏ hiện từ trái sang phải
        const kq = loang(alpha(), sw, sh);
        return Object.assign(bai, { d: kq.d, max: kq.max, thuTu: thuTuCua(kq.d), dai: kq.max / s, moc: kq.dauCum, *nap() {} });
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
        // Soạn từng mảnh rồi tính lúc mực hiện, mỗi khung hình chỉ làm vài mili giây để máy yếu khỏi đứng hình
        const bai = []; let tong = 1, thoi = 1, soanXong = false;
        const viec = (function* () {
            for (const m of manh) { bai.push(soan(m, W, H, mau)); yield; }
            tong = bai.reduce((s, b) => s + b.dai + 30, 0) || 1; thoi = ms || Math.min(5200, 900 + tong * 2.2); soanXong = true;
            for (const b of bai) { if (b.nap && !hienLuon) yield* b.nap(); b.san = true; yield; }
        })();
        const lamViec = han => { const bd = performance.now(); while (performance.now() - bd < han && !viec.next().done) { /* làm tiếp */ } };
        let i = 0, batDau = 0, qua = 0, but = null, tam = null, anh = null, nhoCtx = null, daLoang = 0, cumSau = 0;
        // Chỉ vẽ lại vùng của mảnh đang viết, không vẽ lại cả tờ mỗi khung hình
        const veLai = b => { c.clearRect(b.x, b.y, b.w, b.h); c.drawImage(daCo, b.x, b.y, b.w, b.h, b.x, b.y, b.w, b.h); };
        let lanVe = 0, nghi = 0;
        let oBut = 0;
        const xongManh = b => { cu.drawImage(b.muc, b.x, b.y); veLai(b); qua += b.dai + 30; i++; tam = null; daLoang = 0; cumSau = 0; oBut = 0; };
        const buoc = now => {
            if (huy) return;
            if (hienLuon) while (!soanXong) viec.next();
            else {
                lamViec(7);
                if (!soanXong || (bai[i] && !bai[i].san)) { // mực chưa soạn kịp: thầy dừng bút đợi, giờ viết không trôi
                    if (!lanVe) { lanVe = now; moi?.(null, 0); }
                    if (batDau) batDau += now - nghi;
                    nghi = now; khung = requestAnimationFrame(buoc); return;
                }
            }
            if (batDau && nghi) batDau += now - nghi;
            nghi = 0; batDau ||= now;
            if (!hienLuon && now - lanVe < 30) { khung = requestAnimationFrame(buoc); return; } // 30 hình mỗi giây là đủ mượt
            lanVe = now;
            const t = hienLuon ? tong : (now - batDau) / thoi * tong;
            while (i < bai.length && t >= qua + bai[i].dai) xongManh(bai[i]);
            const b = bai[i];
            if (b) {
                veLai(b);
                const u = Math.max(0, Math.min(1, (t - qua) / b.dai));
                if (!b.nap) { // không có đường bút cho dòng nhỏ: mực đi từ trái sang phải
                    const rong = Math.max(1, Math.round(b.w * u));
                    if (u > 0) c.drawImage(b.muc, 0, 0, rong, b.h, b.x, b.y, rong, b.h);
                    but = u > 0 ? { x: b.x + rong, y: b.y + b.h * (.52 + .16 * Math.sin(rong / 9)) } : but;
                } else {
                    if (!tam) { tam = to_(b.w, b.h); nhoCtx = to_(b.sw, b.sh); anh = nhoCtx.getContext('2d').createImageData(b.sw, b.sh); keu?.(); }
                    const toi = u * b.max;
                    let gan = null, xaGan = 1e9, x0 = b.sw, y0 = b.sh, x1 = -1, y1 = -1; // vùng mực mới hiện
                    while (daLoang < b.thuTu.length && b.d[b.thuTu[daLoang]] <= toi) {
                        const p = b.thuTu[daLoang++]; anh.data[p * 4 + 3] = 255;
                        const cot = p % b.sw, dongAnh = (p - cot) / b.sw;
                        if (cot < x0) x0 = cot; if (cot > x1) x1 = cot; if (dongAnh < y0) y0 = dongAnh; if (dongAnh > y1) y1 = dongAnh;
                        const x = b.x + (p % b.sw + .5) * b.w / b.sw, y = b.y + (Math.floor(p / b.sw) + .5) * b.h / b.sh;
                        const l = but ? Math.hypot(x - but.x, y - but.y) : 0;
                        if (b.d[p] > toi - 4 && l < xaGan) { xaGan = l; gan = { x, y }; }
                    }
                    if (b.but) { // đầu bút đi đúng đường đã ghi, lúc nhấc bút thì lướt sang đầu nét sau
                        while (oBut + 1 < b.but.length && b.but[oBut + 1][0] <= toi) oBut++;
                        const [t0, x0, y0] = b.but[oBut], [t1, x1, y1] = b.but[oBut + 1] || b.but[oBut], f = t1 > t0 ? Math.max(0, Math.min(1, (toi - t0) / (t1 - t0))) : 0;
                        but = { x: b.x + (x0 + (x1 - x0) * f) / b.s, y: b.y + (y0 + (y1 - y0) * f) / b.s };
                    } else if (gan) but = but && xaGan < 60 ? { x: but.x + (gan.x - but.x) * .5, y: but.y + (gan.y - but.y) * .5 } : gan;
                    if (cumSau < b.moc.length && toi >= b.moc[cumSau]) { if (cumSau) keu?.(); cumSau++; }
                    if (x1 >= 0) { // chỉ ghép lại đúng vùng vừa đổi, không ghép cả mảnh mỗi khung hình
                        nhoCtx.getContext('2d').putImageData(anh, 0, 0, x0, y0, x1 - x0 + 1, y1 - y0 + 1);
                        const x = tam.getContext('2d'), kx = b.w / b.sw, ky = b.h / b.sh;
                        const ax = Math.max(0, Math.floor((x0 - 1) * kx)), ay = Math.max(0, Math.floor((y0 - 1) * ky));
                        x.save(); x.beginPath(); x.rect(ax, ay, Math.ceil((x1 + 2) * kx) - ax, Math.ceil((y1 + 2) * ky) - ay); x.clip();
                        x.clearRect(0, 0, b.w, b.h); x.drawImage(nhoCtx, 0, 0, b.w, b.h);
                        x.globalCompositeOperation = 'source-in'; x.drawImage(b.muc, 0, 0); x.restore();
                    }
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

    return { nap, hoa, chia, xep, dong, ve, loang, duong, hanhTrinh, lich, viet, sanSang: () => san };
})();

if (typeof module !== 'undefined') module.exports = ChuPhong;
