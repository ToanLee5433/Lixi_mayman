// Màn diễn thử của Sói Về Ăn Tết: một ván rút gọn để bấm thử phần nhìn, tiếng và nhịp dẫn. Không phải trò thật.
(async () => {
    const TAI = window.TAI, canvas = document.getElementById('san'), QUAY = /quay/.test(location.hash);
    const nap = url => new Promise(xong => { const i = new Image(); i.onload = () => xong(i); i.onerror = () => xong(null); i.src = url; });
    const anh = Object.fromEntries(await Promise.all(Object.entries(TAI.anh).map(async ([k, u]) => [k, await nap(u)])));
    await Promise.all(TAI.chu.map(([ten, url, day, dai]) => new FontFace(ten, `url(${url})`, { weight: day, unicodeRange: dai }).load().then(f => document.fonts.add(f)).catch(() => {})));
    const LOI = SoiGiong.loi, MOC = SoiGiong.moc;
    const LANG = [['chu', 'Bạn'], ['ba', 'Bà Tư'], ['ti', 'Tí'], ['co', 'Cô Ba'], ['hai', 'Anh Hai'], ['na', 'Bé Na'], ['bac', 'Bác Năm'], ['tu', 'Chị Tư'], ['di', 'Dì Út']].map(([mat, ten]) => ({ mat, ten }));

    const S = SoiSan.tao(canvas, anh, { gonSan: /gon/.test(location.hash), giuCo: /video/.test(location.hash) }), A = SoiAm, cho = S.cho;
    // ---------- Lớp chữ, nút, thẻ vẽ ngay trên sân khấu ----------
    const ui = { pha: '', gio: null, loi: null, nhac: '', nut: [], ten: null, the: null, mo: 0, tat: false };
    const VANG = ['#fff6cf', '#ffcf5c', '#e38a1e'];
    const SAN_CHU = new Map();
    function chuVang(x, chu, cx, y, co, a = 1) {
        const c = Math.round(Math.min(co, 70)), khoa = chu + c;
        let h = SAN_CHU.get(khoa);
        if (!h) {
            h = document.createElement('canvas'); const hx = h.getContext('2d'); hx.font = `900 ${c}px "Phudu", sans-serif`;
            const w = Math.ceil(hx.measureText(chu).width + c), cao = Math.ceil(c * 1.8);
            h.width = w * 2; h.height = cao * 2; h.rong = w; h.cao = cao; hx.scale(2, 2); veChuVang(hx, chu, w / 2, cao / 2, c); SAN_CHU.set(khoa, h);
        }
        const k = co / c; x.globalAlpha = a; x.drawImage(h, cx - h.rong * k / 2, y - h.cao * k / 2, h.rong * k, h.cao * k); x.globalAlpha = 1;
    }
    function veChuVang(x, chu, cx, y, co) {
        x.save(); x.font = `900 ${co}px "Phudu", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.shadowColor = 'rgba(0,0,0,.75)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.lineJoin = 'round';
        x.lineWidth = co * .16; x.strokeStyle = '#6d0f16'; x.strokeText(chu, cx, y);
        x.shadowColor = 'transparent';
        const g = x.createLinearGradient(0, y - co / 2, 0, y + co / 2); g.addColorStop(0, VANG[0]); g.addColorStop(.55, VANG[1]); g.addColorStop(1, VANG[2]);
        x.fillStyle = g; x.fillText(chu, cx, y); x.restore();
    }
    const xuongDong = (x, chu, rong) => { const ra = []; let d = ''; for (const tu of chu.split(' ')) { const thu = d ? d + ' ' + tu : tu; if (x.measureText(thu).width > rong && d) { ra.push(d); d = tu; } else d = thu; } if (d) ra.push(d); return ra; };
    S.datLop((x, W, H, t) => {
        x.setTransform(x.getTransform().a, 0, 0, x.getTransform().a, 0, 0);
        const ti = canvas.width / W; x.setTransform(ti, 0, 0, ti, 0, 0);
        if (ui.mo > 0) { x.fillStyle = `rgba(4,4,18,${ui.mo})`; x.fillRect(0, 0, W, H); }
        // Lời ông từ
        const l = ui.loi;
        if (ui.pha || l) { const g = x.createLinearGradient(0, 0, 0, 170); g.addColorStop(0, 'rgba(5,6,28,.85)'); g.addColorStop(1, 'rgba(5,6,28,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 170); }
        if (ui.pha) {
            x.font = '900 16px "Phudu", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
            const w = x.measureText(ui.pha).width + 30; x.fillStyle = 'rgba(20,12,44,.85)'; x.strokeStyle = 'rgba(255,207,92,.45)'; x.lineWidth = 1;
            x.beginPath(); x.roundRect(W / 2 - w / 2, 12, w, 34, 17); x.fill(); x.stroke(); x.fillStyle = '#f6e3bd'; x.fillText(ui.pha, W / 2, 30);
        }
        if (ui.gio) {
            const con = Math.max(0, ui.gio.het - t), k = con / ui.gio.dai, cx = W - 38, cy = 30;
            x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.arc(cx, cy, 20, 0, 7); x.stroke();
            x.strokeStyle = '#ffcf5c'; x.beginPath(); x.arc(cx, cy, 20, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); x.stroke();
            x.fillStyle = '#fff3cf'; x.font = '900 17px "Phudu", sans-serif'; x.textAlign = 'center'; x.fillText(Math.ceil(con), cx, cy + 1);
        }
        // nút loa
        x.save(); x.translate(38, 30); x.fillStyle = 'rgba(20,12,44,.85)'; x.beginPath(); x.arc(0, 0, 22, 0, 7); x.fill(); x.fillStyle = '#f6e3bd'; x.strokeStyle = '#f6e3bd'; x.lineWidth = 2.2; x.lineCap = 'round';
        x.beginPath(); x.moveTo(-9, -4); x.lineTo(-4, -4); x.lineTo(2, -9); x.lineTo(2, 9); x.lineTo(-4, 4); x.lineTo(-9, 4); x.closePath(); x.fill();
        x.beginPath(); if (ui.tat) { x.moveTo(6, -5); x.lineTo(13, 5); x.moveTo(13, -5); x.lineTo(6, 5); } else { x.arc(3, 0, 7, -.9, .9); x.moveTo(9, -8); x.arc(3, 0, 11, -.8, .8); } x.stroke(); x.restore();
        if (l) {
            const noi = t < l.het, hien = Math.min(1, (t - l.bat) * 5), rong = Math.min(W - 24, 420), trai = (W - rong) / 2, y = 54 - (1 - hien) * 12;
            x.save(); x.globalAlpha = hien;
            x.font = '700 18px "Charm", serif';
            const dong = xuongDong(x, l.chu, rong - 92), cao = Math.max(70, dong.length * 25 + 18);
            x.fillStyle = 'rgba(22,13,46,.9)'; x.strokeStyle = 'rgba(255,207,92,.55)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(trai, y, rong, cao, 18); x.fill(); x.stroke();
            // mặt ông từ, miệng mấp máy theo lời
            const cx = trai + 38, cy = y + cao / 2, r = 30;
            x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#f8e7b0'; x.fill(); x.clip();
            const m = anh[noi && Math.floor(t * 7) % 3 ? 'ong-tu-noi' : 'ong-tu']; if (m) x.drawImage(m, cx - 44, cy - 38 + (noi ? Math.sin(t * 9) * 1.2 : 0), 88, 88 * m.height / m.width);
            x.restore(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = '#ffcf5c'; x.lineWidth = 2.5; x.stroke();
            let con = Math.floor((t - l.bat) / Math.max(.01, l.het - l.bat) * l.chu.length * 1.15);
            x.fillStyle = '#fff3cf'; x.textAlign = 'left'; x.textBaseline = 'middle';
            dong.forEach((d, i) => { if (con > 0) x.fillText(d.slice(0, con), trai + 78, y + cao / 2 + (i - (dong.length - 1) / 2) * 25); con -= d.length + 1; });
            x.restore();
        }
        if (ui.ten && !ui.ten.nen) veTua();
        function veTua() {
            const k = Math.min(1, (t - ui.ten.bat) / .45), co = (ui.ten.co || Math.min(62, W * .158)) * (1 + (1 - S.EM.ra(k)) * 1.4);
            ui.ten.dong.forEach((d, i) => chuVang(x, d, W / 2, H * ui.ten.y + i * co * 1.12, co, Math.min(1, k * 2.5)));
        }
        veThe(x, W, H, t);
        // chân màn
        if (ui.nhac || ui.nut.length || ui.ten?.nen) { const g = x.createLinearGradient(0, H - 190, 0, H); g.addColorStop(0, 'rgba(8,5,26,0)'); g.addColorStop(.45, 'rgba(8,5,26,.85)'); g.addColorStop(1, '#08051a'); x.fillStyle = g; x.fillRect(0, H - 190, W, 190); }
        let y = H - 20;
        for (let i = ui.nut.length - 1; i >= 0; i--) {
            const n = ui.nut[i], h = n.phu ? 48 : 58, rong = Math.min(W - 40, 400);
            n.o = [(W - rong) / 2, y - h, rong, h]; y -= h + 12;
            const [bx, by, bw, bh] = n.o, xuong = n.an ? 3 : 0;
            x.save();
            if (!n.phu) { x.fillStyle = '#7a1418'; x.beginPath(); x.roundRect(bx, by + 5, bw, bh, 18); x.fill(); const g = x.createLinearGradient(0, by, 0, by + bh); g.addColorStop(0, '#ffe596'); g.addColorStop(.55, '#ffc23d'); g.addColorStop(1, '#ef9a1c'); S.quang('vang', W / 2, by + bh / 2, bw * .62, .34 + Math.sin(t * 3) * .14); x.fillStyle = g; }
            else { x.fillStyle = 'rgba(40,28,80,.94)'; }
            x.beginPath(); x.roundRect(bx, by + xuong, bw, bh, 18); x.fill(); x.shadowColor = 'transparent';
            if (n.phu) { x.strokeStyle = 'rgba(255,207,92,.5)'; x.lineWidth = 1.5; x.stroke(); }
            else { x.clip(); const q = ((t * .45) % 2.4) * bw - bw * .6; const g = x.createLinearGradient(bx + q, by, bx + q + 70, by + bh); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(bx, by, bw, bh); }
            x.fillStyle = n.phu ? '#f6e3bd' : '#4a1406'; x.font = `900 ${n.phu ? 18 : 21}px "Phudu", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n.chu, W / 2, by + bh / 2 + 1 + xuong);
            x.restore();
        }
        if (ui.ten?.nen) veTua();
        if (ui.nhac) chuVang(x, ui.nhac, W / 2, y - 14 + Math.sin(t * 3) * 2, 23);
    });
    function veThe(x, W, H, t) {
        const c = ui.the; if (!c) return;
        const dich = c.giu || c.ep ? 1 : 0;
        c.lat += (dich - c.lat) * .16;
        const vao = S.EM.nay(Math.min(1, (t - c.bat) / .7)), ra = c.di ? S.EM.vao(Math.min(1, (t - c.di) / .4)) : 0;
        const cao = Math.min(H * .54, W * .74 * 1.5), rong = cao / 1.5, cx = W / 2, cy = H * .47 + (1 - vao) * H * .42 - ra * H * .9;
        const goc = c.lat * Math.PI, mat = goc > Math.PI / 2, ngang = Math.max(.02, Math.abs(Math.cos(goc))), nghieng = Math.sin(t * 1.5) * .025 + (1 - vao) * 1.4;
        c.o = [cx - rong / 2, cy - cao / 2, rong, cao];
        x.save(); x.translate(cx, cy);
        x.save(); x.globalCompositeOperation = 'lighter'; x.rotate(t * .18);
        for (let i = 0; i < 14; i++) { x.rotate(Math.PI * 2 / 14); const g = x.createLinearGradient(0, 0, 0, cao * .8); g.addColorStop(0, `rgba(255,196,80,${.2 * (mat ? 1 : .6)})`); g.addColorStop(1, 'rgba(255,196,80,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(-26, cao * .8); x.lineTo(26, cao * .8); x.fill(); }
        x.restore();
        x.rotate(nghieng); x.scale(ngang * (1 + Math.sin(goc) * .05), 1 + Math.sin(goc) * .06);
        x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.roundRect(-rong / 2 + 6, -cao / 2 + 18, rong, cao, rong * .07); x.fill();
        x.fillStyle = '#f3dfb4'; x.beginPath(); x.roundRect(-rong / 2, -cao / 2, rong, cao, rong * .06); x.fill();
        const h = anh[mat ? c.mat : 'the-lung']; if (h) x.drawImage(h, -rong / 2, -cao / 2, rong, cao);
        if (mat) { x.fillStyle = '#9c1822'; x.font = `900 ${rong * .15}px "Phudu", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.ten, 0, cao * .36); }
        x.beginPath(); x.roundRect(-rong / 2, -cao / 2, rong, cao, rong * .06); x.clip();
        const q = ((t * .55 + c.lat) % 2.2) * rong * 1.6 - rong * 1.3, g = x.createLinearGradient(q, -cao / 2, q + rong * .6, cao / 2);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,245,200,.34)'); g.addColorStop(.55, 'rgba(160,220,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.globalCompositeOperation = 'soft-light'; x.fillStyle = g; x.fillRect(-rong / 2, -cao / 2, rong, cao);
        x.restore();
        if (c.duoi) { x.font = '600 15px "BVP", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#f6e3bd'; xuongDong(x, c.duoi, W - 56).forEach((d, i) => x.fillText(d, W / 2, cy + cao / 2 + 28 + i * 22)); }
        if (mat && !c.daLat) { c.daLat = true; A.phat('lat'); const [gx, gy] = [420, 900]; S.banTung(gx, gy, 30, { kieu: 'sao', v1: 620, g: 120, doi: 1.3, r: 12 }); }
    }

    // ---------- Chạm ----------
    let choChon = null;
    const viTri = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const trong = (p, o) => o && p[0] >= o[0] && p[0] <= o[0] + o[2] && p[1] >= o[1] && p[1] <= o[1] + o[3];
    canvas.addEventListener('pointerdown', e => {
        e.preventDefault(); const p = viTri(e); A.mo();
        if (Math.hypot(p[0] - 38, p[1] - 30) < 28) { ui.tat = !ui.tat; A.tat(ui.tat); return; }
        const n = ui.nut.find(n => trong(p, n.o)); if (n) { n.an = true; return; }
        if (ui.the && trong(p, ui.the.o)) { ui.the.giu = true; ui.the.daXem = true; canvas.setPointerCapture(e.pointerId); return; }
        const g = S.trungGhe(p[0], p[1]);
        if (g && choChon) { const f = choChon; if (f.duoc(g)) { choChon = null; f.xong(g); } return; }
        if (g) { g.nhay = 1; A.phat('cham'); }
    });
    const tha = e => {
        if (ui.the) ui.the.giu = false;
        const n = ui.nut.find(n => n.an); if (!n) return;
        n.an = false; if (e.type === 'pointerup' && trong(viTri(e), n.o)) { A.phat('mo'); n.lam(); }
    };
    canvas.addEventListener('pointerup', tha); canvas.addEventListener('pointercancel', tha);
    canvas.addEventListener('pointermove', e => { const [px, py] = viTri(e), [W, H] = S.kich(); S.toiDan(S.may, { nghiengX: (px / W - .5) * 1.6, nghiengY: (py / H - .5) }, .5, S.EM.ra); });
    window.addEventListener('deviceorientation', e => { if (e.gamma != null) { S.may.nghiengX = Math.max(-1, Math.min(1, e.gamma / 24)); S.may.nghiengY = Math.max(-1, Math.min(1, (e.beta - 45) / 30)); } });
    const bam = (chu, { phu = false, tu } = {}) => new Promise(xong => {
        const nut = { chu, phu, lam: () => { ui.nut = []; xong(chu); } }; ui.nut = [nut];
        if (QUAY && tu) cho(tu).then(() => { if (ui.nut[0] === nut) { A.phat('mo'); nut.lam(); } });
    });
    const chonNguoi = (duoc, tuChon, sau) => new Promise(xong => { choChon = { duoc, xong }; if (QUAY) cho(sau).then(() => { if (choChon) { choChon = null; xong(S.ghe(tuChon)); } }); });
    function noi(khoa, i = 0) {
        const moc = MOC[khoa][i], dai = moc[1];
        ui.loi = { chu: LOI[khoa][i], bat: S.gio(), het: S.gio() + dai };
        A.noi(moc);
        return cho(dai);
    }
    const ngheXong = () => { ui.loi = null; };

    // ---------- Các cảnh ----------
    async function khaiMan() {
        S.ngoi(LANG).forEach(g => { g.denSang = 0; });
        Object.assign(S.troi, { dem: 1, chieu: 0, ngay: 0 }); Object.assign(S.dien, { trang: 1, troiMoc: 0, vong: 1 }); S.anhSang.toi = .5;
        Object.assign(S.may, { x: 604, y: 360, z: 2.1 }); ui.mo = .35; ui.pha = ''; ui.the = null; ui.ten = null; ui.loi = null;
        await bam('Chạm để vào làng', { tu: .8 });
        ui.mo = 0; await A.nap(TAI.giong); A.canh(true); A.nhac('dem'); A.phat('chieng');
        S.veNha(3.6);
        await cho(1.4);
        const loi = noi('mo', 0);
        for (const g of S.ghes()) { await cho(.2); S.thapDen(g); A.phat('mo'); }
        await cho(1);
        A.phat('hu'); const bong = S.soiTroi(3.6); S.quay(420, 740, 1.03, 1.4);
        await cho(.9); S.rung(9); for (const g of S.ghes()) g.so = 1;
        await cho(1.3); for (const g of S.ghes()) g.so = 0;
        await loi; await bong; ngheXong(); S.veNha(1.2);
        ui.ten = { dong: ['Sói Về', 'Ăn Tết'], y: .16, bat: S.gio() };
        A.phat('trong'); A.phat('trong', .32); A.phat('no', .66); await cho(.66); S.rung(18); S.chop(.5, '255,190,110'); S.phaoHoa(220, 330); await cho(.4); S.phaoHoa(640, 420); A.phat('phao', 0, 8);
        await bam('Nhận thẻ vai', { tu: 1.6 });
        ui.ten = null;
    }
    async function chiaBai() {
        ui.pha = 'Chia thẻ'; S.toiDan(ui, { mo: .68 }, .5);
        A.phat('vut'); ui.the = { mat: 'the-soi', ten: 'Sói', lat: 0, giu: false, bat: S.gio(), duoi: '' };
        noi('chia', 0).then(ngheXong);
        ui.nhac = 'Giữ vào bài để lật';
        const c = ui.the;
        if (QUAY) cho(2.2).then(() => { c.ep = true; c.daXem = true; cho(2.6).then(() => { c.ep = false; }); });
        while (!c.daXem) await cho(.1);
        c.duoi = 'Đêm xuống, bạn chọn một người. Ngày lên, giả làm bà con.';
        ui.nhac = '';
        await bam('Nhớ rồi, úp bài', { tu: 3.6 });
        c.giu = false; c.ep = false; c.duoi = ''; c.di = S.gio() + .25; A.phat('vut', .25);
        await cho(.7); ui.the = null; ngheXong(); await S.toiDan(ui, { mo: 0 }, .4);
    }
    async function dem() {
        ui.pha = 'Đêm thứ nhất';
        A.nhac('dem'); A.canh(true);
        const loi = noi('dem', 0);
        for (let i = 0; i < 3; i++) { A.phat('trong', i * .75, 1 - i * .2); cho(i * .75).then(() => S.rung(5)); }
        await cho(1.2);
        S.toiDan(S.anhSang, { toi: .74 }, 3); S.quay(420, 900, 1.07, 3);
        for (const g of S.ghes()) { S.tatDen(g); A.phat('thoi'); g.ngu = 1; await cho(.24); }
        await loi; ngheXong();
        A.phat('hu', .4); S.soiRinh(5.2, true);
        ui.nhac = 'Chạm một người'; ui.gio = { het: S.gio() + 20, dai: 20 };
        const g = await chonNguoi(g => g.i !== 0, 3, 2.6);
        g.chon = 1; S.toiDan(g, { sangLen: 1 }, .35); g.nhay = 1; A.phat('tim'); A.phat('tim', .8);
        ui.nhac = ''; ui.gio = null; S.quay(420 + (g.x - 420) * .6, 840 + (g.y - 840) * .6, 1.45, 1.1);
        await cho(1.7);
        await S.toiDan(ui, { mo: 1 }, .8);
        g.chon = 0; g.sangLen = 0;
        return g;
    }
    async function sang(g) {
        ui.pha = 'Ngày thứ hai';
        Object.assign(S.may, { x: 420, y: 760, z: 1.12 });
        A.nhac(null); noi('gap', 0).then(ngheXong); await cho(1.1); A.phat('ga'); await cho(.7);
        A.canh(false); A.nhac('ngay');
        S.toiDan(ui, { mo: 0 }, 1.4); S.toiDan(S.troi, { dem: 0, ngay: 1 }, 3.2); S.toiDan(S.anhSang, { toi: 0 }, 2.6); S.toiDan(S.dien, { trang: 0, troiMoc: 1 }, 3.4); S.veNha(3);
        await cho(1.6);
        for (const x of S.ghes()) if (x !== g) { x.ngu = 0; x.nhay = .8; S.thapDen(x); A.phat('mo'); await cho(.14); }
        await cho(.6);
        await S.quay(420 + (g.x - 420) * .75, 840 + (g.y - 840) * .75, 1.75, .9);
        A.phat('tim'); await cho(.9);
        A.phat('cao'); S.cao3(); S.chop(.55, '190,10,20'); S.rung(26); g.lac = 1;
        await cho(.4); S.voDen(g); A.phat('vo'); for (const x of S.ghes()) if (x !== g) x.so = 1;
        await cho(.9);
        const loi = noi('sang', 1);
        S.veNha(1.6); g.ngu = 0; A.phat('len', .2); S.hoaTao(g);
        await cho(1.1); ui.ten = { dong: [g.ten, 'về trời làm Táo'], y: .865, co: Math.min(34, S.kich()[0] * .085), nen: true, bat: S.gio() };
        await loi; await cho(.6); ui.ten = null; ngheXong();
        for (const x of S.ghes()) x.so = 0;
    }
    async function boPhieu(nanNhan) {
        S.toiDan(S.troi, { ngay: 0, chieu: 1, dem: 0 }, 1.8); S.toiDan(S.anhSang, { toi: .22 }, 1.8); S.toiDan(S.dien, { troiMoc: 0 }, 1.8);
        A.nhac(null); A.phat('chieng');
        const loi = noi('bo', 0); await loi;
        ui.nhac = 'Đuổi ai khỏi làng?'; ui.gio = { het: S.gio() + 30, dai: 30 };
        const con = S.ghes().filter(x => x !== nanNhan && x.i !== 0).map(x => x.i);
        const bi = await chonNguoi(g => g.i !== 0 && g !== nanNhan, con[3], 2.4);
        ui.nhac = ''; ngheXong();
        bi.chon = 1; A.phat('vut'); await S.phieu(0, bi.i); A.phat('trong', 0, .7);
        // Bà con bỏ phiếu: lúc đầu giằng co, càng về sau trống càng dồn.
        const khac = con.filter(i => i !== bi.i), doiThu = S.ghe(khac[0]);
        const thuTu = [[khac[1], doiThu.i], [bi.i, 0], [khac[2], doiThu.i], [khac[3], bi.i], [khac[4], doiThu.i], [doiThu.i, bi.i], [khac[5] ?? khac[1], bi.i]];
        let nhip = .75;
        for (const [tu, den] of thuTu) {
            await cho(nhip * .35); A.phat('vut'); await S.phieu(tu, den); A.phat('trong', 0, .65);
            const dan = [...S.ghes()].sort((a, b) => b.phieu - a.phieu)[0];
            for (const x of S.ghes()) S.toiDan(x, { sangLen: x === dan ? .8 : 0 }, .3);
            S.quay(420 + (dan.x - 420) * .25, 840 + (dan.y - 840) * .25, 1.06 + dan.phieu * .03, .5);
            nhip *= .9;
        }
        ui.gio = null;
        A.phat('tim'); A.phat('tim', .55); A.phat('tim', 1.05);
        await S.quay(420 + (bi.x - 420) * .75, 840 + (bi.y - 840) * .75, 1.8, 1.3);
        const ra = noi('duoi', 0);
        bi.so = 1; bi.lac = 1;
        await cho(1.9);
        A.phat('phao', 0, 16); S.phaoNo(bi);
        await cho(1.5); S.khoiBung(bi, 30); A.phat('no'); S.chop(.6, '255,210,150');
        bi.chon = 0; bi.sangLen = 0; bi.phieu = 0; bi.so = 0; S.veNha(1.2);
        for (const x of S.ghes()) x.phieu = 0;
        S.voDen(bi); S.hoaTao(bi); A.phat('len', .3);
        await cho(1.6); await ra; ngheXong();
        return bi;
    }
    async function ketVan(bi) {
        ui.pha = 'Hé thẻ'; S.toiDan(ui, { mo: .66 }, .5); A.phat('vut');
        const c = ui.the = { mat: 'the-dan', ten: 'Bà Con', lat: 0, bat: S.gio(), duoi: '' };
        await cho(1.4); c.ep = true; await cho(1.2);
        c.duoi = `${bi.ten} chỉ là bà con lương thiện.`; A.phat('chieng', .2);
        await cho(2.6); c.di = S.gio(); await cho(.45); ui.the = null;
        // Sói thắng lượt này
        ui.pha = 'Đêm xuống';
        S.toiDan(ui, { mo: 0 }, .6); S.toiDan(S.troi, { chieu: 0, dem: 1 }, 2); S.toiDan(S.anhSang, { toi: .6 }, 2); S.toiDan(S.dien, { trang: 1 }, 2);
        A.canh(true); A.nhac('dem');
        for (const g of S.ghes()) if (g.mo > .5) { S.tatDen(g); A.phat('thoi'); g.so = 1; await cho(.16); }
        A.phat('hu'); S.soiTroi(5); S.rung(8);
        await cho(1.5); S.rung(20); A.phat('trong'); ui.ten = { dong: ['Sói lừa được', 'cả làng!'], y: .2, co: Math.min(44, S.kich()[0] * .11), bat: S.gio() };
        A.phat('thang', .3);
        await bam('Diễn lại từ đầu', { tu: 3 });
    }

    window.choXong = false;
    let vong = 0;
    do {
        await khaiMan();
        await chiaBai();
        const nanNhan = await dem();
        await sang(nanNhan);
        const bi = await boPhieu(nanNhan);
        await ketVan(bi);
        A.nhac(null); for (const g of S.ghes()) { g.mo = 1; }
        vong++;
    } while (!QUAY);
    window.choXong = true;
})();
