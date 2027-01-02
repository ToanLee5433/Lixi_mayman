// Sân khấu của Sói Về Ăn Tết: vẽ cả làng lên một canvas có máy quay, nhiều lớp chiều sâu, ánh lửa, đèn lồng,
// người biết thở, chớp mắt, ngủ, giật mình. Trò chơi chỉ ra lệnh ("trời tối", "lá phiếu bay tới ghế 3"), còn diễn là việc ở đây.
// Không biết gì về vai: mọi cảnh đêm giống hệt nhau ở mọi máy.
const SoiSan = (() => {
    const RONG = 840, CAO = 1680;
    const kep = (v, a, b) => Math.max(a, Math.min(b, v)), tron = (a, b, k) => a + (b - a) * k;
    const EM = { deu: k => k, ra: k => 1 - (1 - k) ** 3, vao: k => k ** 3, em: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, nay: k => { const c = 2.2; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; } };
    const ngau = (a, b) => a + Math.random() * (b - a);

    function tao(canvas, anh, { tenGhe = true, gonSan = false, giuCo = false } = {}) {
        const ctx = canvas.getContext('2d', { alpha: false });
        const toi = document.createElement('canvas'), tx = toi.getContext('2d');
        const itDong = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        let W = 390, H = 844, ti = 2, ty = 1, t = 0, truoc = 0, chay = true, khung = 0, chamDan = 0, gon = gonSan, chamHan = 0, rat = false; // gon: máy ì; rat: đã gọn mà vẫn ì
        const VONG = { x: 420, y: 965, rx: 290, ry: 318 }; // vòng chỗ ngồi; dẹt lại khi màn thấp
        const NHA = { x: 420, y: 840, z: 1 }; // chỗ đứng mặc định của máy quay
        let oNha = true; // máy quay đang ở chỗ mặc định (hay đang bay về đó)
        let anToan = null; // [trên, dưới]: vùng màn hình không bị chữ và nút che
        const may = { x: 420, y: 840, z: 1, rung: 0, nghiengX: 0, nghiengY: 0 };
        const troi = { dem: 1, chieu: 0, ngay: 0 }, anhSang = { toi: .3, chop: 0, mau: '255,240,220' };
        const dien = { trang: 1, troiMoc: 0, hoaRoi: 1, vong: 1, long: 1, loa: 1, rieng: -1 }; // rieng: ghế được rọi đèn một mình
        let dsGhe = [], hieuUng = [], hat = [], hen = [], chuyen = [], nut = [], lop = null;

        // ---------- Đồng hồ và chuyển động ----------
        const cho = giay => new Promise(xong => hen.push({ luc: t + giay, xong }));
        function toiDan(vat, dich, giay, em = EM.em) {
            chuyen = chuyen.filter(c => !(c.vat === vat && Object.keys(dich).some(k => k in c.dich) && (c.xong(), true)));
            return new Promise(xong => {
                if (!giay || (itDong && vat === may)) { Object.assign(vat, dich); xong(); return; }
                chuyen.push({ vat, dich, tu: Object.fromEntries(Object.keys(dich).map(k => [k, vat[k]])), bat: t, giay, em, xong });
            });
        }
        const quay = (x, y, z, giay = 1.4, em) => { oNha = false; return toiDan(may, { x, y, z }, giay, em); };
        const veNha = (giay = 1.4) => { const p = quay(NHA.x, NHA.y, NHA.z, giay); oNha = true; return p; };
        /** Nghiêng máy quay về một ghế. */
        const nhin = (g, z = 1.5, giay = 1.1, phan = .75) => quay(420 + (g.x - 420) * phan, NHA.y + (g.y - NHA.y) * phan, NHA.z * z, giay);
        const rung = (manh = 14) => { if (!itDong) may.rung = Math.max(may.rung, manh); };
        const chop = (manh = .8, mau = '255,240,220') => { anhSang.chop = manh; anhSang.mau = mau; };

        // ---------- Toạ độ ----------
        const ti0 = () => Math.max(W / RONG, H / CAO);
        function bienDoi(sau) { // sau: 0 là tít xa, 1 là mặt sân nơi bà con ngồi
            const z = 1 + (may.z - 1) * Math.min(1, sau), s = ti0() * z;
            let cx = 420 + (may.x - 420) * sau + may.nghiengX * (sau - .6) * 40 + (gon ? 0 : Math.sin(t * .23) * 5 * (sau - .5));
            let cy = 840 + (may.y - 840) * sau + may.nghiengY * (sau - .6) * 24;
            // Nghiêng sát một người ngồi mép cũng không được lòi ra ngoài tranh.
            const nx = W / 2 / s, ny = H / 2 / s;
            if (nx * 2 <= RONG) cx = kep(cx, nx, RONG - nx);
            if (ny * 2 <= CAO) cy = kep(cy, ny, CAO - ny);
            const rx = may.rung ? ngau(-1, 1) * may.rung : 0, ry = may.rung ? ngau(-1, 1) * may.rung : 0;
            return [s, W / 2 - cx * s + rx, H / 2 - cy * s + ry];
        }
        const dat = sau => { const [s, dx, dy] = bienDoi(sau); ctx.setTransform(ti * s, 0, 0, ti * s, ti * dx, ti * dy); };
        const manHinh = () => ctx.setTransform(ti, 0, 0, ti, 0, 0);
        const raManHinh = (x, y, sau = 1) => { const [s, dx, dy] = bienDoi(sau); return [x * s + dx, y * s + dy, s]; };
        const raTheGioi = (px, py) => { const [s, dx, dy] = bienDoi(1); return [(px - dx) / s, (py - dy) / s]; };
        function co() {
            const r = canvas.getBoundingClientRect();
            W = Math.max(1, r.width); H = Math.max(1, r.height);
            ti = Math.min(rat ? .85 : gon ? 1.1 : 2, window.devicePixelRatio || 1);
            canvas.width = Math.round(W * ti); canvas.height = Math.round(H * ti);
            ty = rat ? 6 : gon ? 5 : 3; toi.width = Math.ceil(W / ty); toi.height = Math.ceil(H / ty);
            vua();
        }
        /** Xếp vòng người cho vừa vùng trống giữa lời dẫn và nút bấm. */
        function vua() {
            const [tren, duoi] = anToan || [H * .12, H * .88], s = ti0();
            const ry = kep(((duoi - tren) / s - 260) / 2, 145, 318); // màn thấp thì ép vòng dẹt thêm cho khỏi lấn nút
            const giua = ((tren + duoi) / 2 - H / 2) / s; // giữa vùng trống lệch giữa màn bao nhiêu
            const y = kep(955 - giua, H / 2 / s, Math.max(H / 2 / s, CAO - H / 2 / s));
            const vy = kep(y + giua + 4, 860, 1120); // máy quay kẹt ở mép thì dời cả vòng người
            const doi = Math.abs(NHA.y - y) > 1; NHA.y = y;
            if (oNha && doi) { if (t < 1) { chuyen = chuyen.filter(c => c.vat !== may); Object.assign(may, { x: NHA.x, y, z: NHA.z }); } else veNha(.45); }
            if (Math.abs(ry - VONG.ry) > 3 || Math.abs(vy - VONG.y) > 3) { VONG.ry = ry; VONG.y = vy; xepCho(t > 1); }
        }
        const vungTrong = (tren, duoi) => { if (anToan && Math.abs(anToan[0] - tren) < 2 && Math.abs(anToan[1] - duoi) < 2) return; anToan = [tren, duoi]; vua(); };

        // ---------- Hình mềm dùng chung ----------
        const cham = (mau) => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${mau},1)`); g.addColorStop(.4, `rgba(${mau},.45)`); g.addColorStop(1, `rgba(${mau},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
        const DOM = { lua: cham('255,150,50'), vang: cham('255,214,90'), trang: cham('235,240,255'), khoi: cham('170,165,200'), do: cham('255,60,40'), suong: cham('150,165,235') };
        const ve = (ten, x, y, w, h) => { const a = anh[ten]; if (a) ctx.drawImage(a, x, y, w, h ?? w * a.height / a.width); };
        const quang = (loai, x, y, r, a = 1) => { ctx.globalAlpha = kep(a, 0, 1); ctx.drawImage(DOM[loai], x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; };

        let TAT = null;
        function denTat() {
            if (TAT || !anh['den-long']) return TAT;
            TAT = document.createElement('canvas'); TAT.width = 160; TAT.height = 240;
            const x = TAT.getContext('2d'); x.drawImage(anh['den-long'], 0, 0, 160, 240); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(12,8,24,.74)'; x.fillRect(0, 0, 160, 240);
            return TAT;
        }
        // Lỗ sáng trong màn đêm dùng chung một chấm mờ vẽ sẵn.
        const LO = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return c; })();

        // ---------- Ghế ----------
        function choNgoi(n) {
            const mu = n > 12 ? 4 : n > 9 ? 2.8 : 2, diem = [], dai = [0];
            for (let i = 0; i <= 720; i++) {
                const a = Math.PI / 2 + i * Math.PI / 360, c = Math.cos(a), s = Math.sin(a);
                diem.push([VONG.x + VONG.rx * Math.sign(c) * Math.abs(c) ** (2 / mu), VONG.y + VONG.ry * Math.sign(s) * Math.abs(s) ** (2 / mu)]);
                if (i) dai.push(dai[i - 1] + Math.hypot(diem[i][0] - diem[i - 1][0], diem[i][1] - diem[i - 1][1]));
            }
            return { buoc: dai[720] / n, cho: Array.from({ length: n }, (_, k) => diem[dai.findIndex(d => d >= k * dai[720] / n)]) };
        }
        const gheMoi = (mat, ten, khoa) => ({ khoa, mat, ten, x: 420, y: VONG.y, w: 150, nghiengX: 0, nhay: 0, lac: 0, ngu: 0, so: 0, mo: 1, den: 1, denSang: 1, choN: ngau(1, 5), chopDen: 0, pha: ngau(0, 6), chon: 0, phieu: 0, sangLen: 0, ma: 0, ngoiNo: 0, vao: 1 });
        function xepCho(em = false) {
            const n = dsGhe.length; if (!n) return;
            const { buoc, cho: o } = choNgoi(n), w = kep(buoc * 1.02, 118, 188);
            dsGhe.forEach((g, i) => {
                const [x, y] = o[i], gan = 1 + (y - VONG.y) / VONG.ry * .07;
                g.i = i;
                if (em && g.daNgoi) toiDan(g, { x, y, w: w * gan }, .6); else Object.assign(g, { x, y, w: w * gan, daNgoi: true });
            });
        }
        /** ds: [{ khoa, mat, ten }] theo thứ tự quanh vòng, người đầu ngồi giữa phía dưới. Ai còn đó thì giữ nguyên trạng thái. */
        function ngoi(ds) {
            const cu = new Map(dsGhe.map(g => [g.khoa, g])), dau = !dsGhe.length;
            dsGhe = ds.map(({ mat, ten, khoa }, i) => {
                let g = cu.get(khoa ?? i);
                if (!g) { g = gheMoi(mat, ten, khoa ?? i); if (!dau) { g.vao = 0; toiDan(g, { vao: 1 }, .55, EM.nay); } }
                g.mat = mat; g.ten = ten; return g;
            });
            xepCho(true);
            return dsGhe;
        }
        const ghe = i => dsGhe[i];
        const cao = g => g.w * 394 / 300;

        function veTao(g) { // người đã rời làng: ngồi mây, đội mũ cánh chuồn, lơ lửng trên chiếu trống
            const h = cao(g), w = g.w * .74, noi = Math.sin(t * 1.7 + g.pha) * 7, y = g.y - h * .1 + noi;
            ctx.save(); ctx.globalAlpha = .34 * g.ma; ctx.fillStyle = '#05030d'; ctx.beginPath(); ctx.ellipse(g.x, g.y + h * .45, g.w * .4, h * .06, 0, 0, Math.PI * 2); ctx.fill();
            ctx.globalCompositeOperation = 'lighter'; quang('trang', g.x, y, w * .8, .2 * g.ma); ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = .78 * g.ma;
            ve('n-' + g.mat, g.x - w / 2, y - w * .72, w, w * 394 / 300);
            ve('mu-tao', g.x - w * .34, y - w * .74, w * .68, w * .34);
            ctx.globalAlpha = .96 * g.ma; ve('may-tao', g.x - w * .68, y + w * .24, w * 1.36, w * .55);
            ctx.restore();
        }
        function veNgoi(g) { // tràng pháo đang cháy ngòi cạnh ghế
            const h = cao(g), x = g.x - g.w * .42;
            for (let i = 0; i < 5; i++) { ctx.save(); ctx.translate(x + (i % 2 ? 9 : -9), g.y - h * .3 + i * 24); ctx.rotate(i % 2 ? .6 : -.6); ctx.fillStyle = '#d42a2f'; ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-8, -17, 16, 34, 4); ctx.fill(); ctx.stroke(); ctx.restore(); }
            ctx.globalCompositeOperation = 'lighter'; quang('vang', x, g.y - h * .3 - 22, 22 + Math.sin(t * 31) * 7); ctx.globalCompositeOperation = 'source-over';
            if (Math.random() < .5) them({ kieu: 'sao', x, y: g.y - h * .3 - 22, vx: ngau(-120, 120), vy: ngau(-170, -20), g: 300, doi: ngau(.25, .6), r: ngau(3, 7) });
        }
        function veGhe(g) {
            if (g.ma > .01) veTao(g);
            if (g.mo <= .01 || g.vao <= .01) return;
            const h = cao(g), tho = 1 + Math.sin(t * (g.ngu ? 1.4 : 2.2) + g.pha) * .012;
            const nhay = g.nhay > 0 ? Math.sin((1 - g.nhay) * Math.PI) * 34 : 0, lac = g.lac > 0 ? Math.sin(g.lac * 34) * g.lac * 12 : 0;
            const chopMat = g.chopDen > 0;
            const ten = (g.so > .5 ? 'so-' : g.ngu > .5 ? 'ngu-' : chopMat ? 'chop-' : 'n-') + g.mat;
            ctx.save();
            ctx.globalAlpha = g.mo;
            ctx.translate(g.x + lac, g.y + h / 2);
            quang('khoi', 0, -12, g.w * .62, 0);
            ctx.globalAlpha = .5 * g.mo; ctx.fillStyle = '#05030d'; ctx.beginPath(); ctx.ellipse(0, -h * .05, g.w * .52, h * .09, 0, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = g.mo;
            if (g.sangLen > 0) { ctx.globalCompositeOperation = 'lighter'; quang('vang', 0, -h * .42, g.w * .95, g.sangLen * .75 * g.mo); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = g.mo; }
            ctx.translate(0, -nhay);
            ctx.rotate(g.nghiengX + Math.sin(t * .9 + g.pha) * .008 + (g.ngu ? Math.sin(t * .6 + g.pha) * .02 + .03 * (g.i % 2 ? 1 : -1) : 0));
            ctx.scale(g.vao / Math.sqrt(tho), tho * g.vao);
            ve(ten, -g.w / 2, -h, g.w, h);
            ctx.restore();
            if (g.den > .01) veDen(g, h);
            if (g.ngoiNo) veNgoi(g);
        }
        function veDen(g, h) { // đèn của mỗi người: còn sáng là còn sống
            const x = g.x + g.w * .44, y = g.y + h * .18, w = g.w * .27;
            ctx.save(); ctx.globalAlpha = g.mo * g.den;
            if (g.denSang > .05) { ctx.globalCompositeOperation = 'lighter'; quang('lua', x, y + w * .7, w * 1.25, .5 * g.denSang * g.mo * (.9 + Math.sin(t * 9 + g.pha) * .1)); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = g.mo * g.den; }
            const hinh = g.denSang < .5 ? denTat() : anh['den-long']; if (hinh) ctx.drawImage(hinh, x - w / 2, y - w * .05, w, w * 1.5);
            ctx.restore();
        }
        function veTen(g) {
            if (!tenGhe || g.mo < .3) return;
            const [px, py, s] = raManHinh(g.x, g.y + cao(g) / 2 - 12);
            if (py < -30 || py > H + 30) return;
            ctx.save(); ctx.globalAlpha = g.mo * dien.vong;
            ctx.font = '600 14px "BVP", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            // đo chữ một lần cho mỗi cỡ chỗ ngồi
            const toiDa = Math.round(Math.max(52, g.w * ti0() * 1.15));
            if (g.nhanCho !== toiDa) { let c = g.ten; while (ctx.measureText(c).width > toiDa - 10 && c.length > 2) c = c.slice(0, -2) + '…'; g.nhan = c; g.nhanRong = ctx.measureText(c).width + 14; g.nhanCho = toiDa; }
            const chu = g.nhan, w = g.nhanRong;
            ctx.beginPath(); ctx.roundRect(px - w / 2, py - 10, w, 20, 10);
            ctx.fillStyle = g.chon ? '#ffc23d' : g.i === 0 ? '#c8202b' : 'rgba(20,12,44,.9)'; ctx.fill();
            if (g.i === 0 && !g.chon) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#ffcf5c'; ctx.stroke(); }
            ctx.fillStyle = g.chon ? '#4a1406' : '#f6e3bd'; ctx.fillText(chu, px, py + 1);
            if (g.phieu > 0) {
                const bx = px + g.w * s * .34, by = py - cao(g) * s * .82, r = 13 * (1 + g.nhayPhieu * .7);
                ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fillStyle = '#c8202b'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffcf5c'; ctx.stroke();
                ctx.fillStyle = '#fff3cf'; ctx.font = `900 ${Math.round(r * 1.25)}px "Phudu", sans-serif`; ctx.fillText(g.phieu, bx, by + 1);
            }
            ctx.restore();
        }

        // ---------- Hạt: tàn lửa, khói, cánh đào, đom đóm, xác pháo ----------
        function them(o) { if (hat.length < (rat ? 45 : gon ? 110 : 260)) hat.push({ tuoi: 0, doi: 1, vx: 0, vy: 0, g: 0, r: 4, quay: ngau(0, 6), xoay: 0, sau: 1, ...o }); }
        const banTung = (x, y, n, o) => { for (let i = 0; i < n; i++) { const a = ngau(0, Math.PI * 2), v = ngau(o.v0 ?? 60, o.v1 ?? 320); them({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.len ?? 0), g: o.g ?? 300, doi: ngau(.6, o.doi ?? 1.5), r: ngau(3, o.r ?? 8), kieu: o.kieu, xoay: ngau(-8, 8), mau: o.mau?.[i % o.mau.length] }); } };
        let henHoa = 0, henLua = 0, henKhoi = 0, henDom = 0;
        function sinhHat(dt) {
            if ((henLua -= dt) < 0) { henLua = gon ? .16 : .07; them({ kieu: 'tan', x: VONG.x + ngau(-48, 48), y: VONG.y + 40, vx: ngau(-25, 25), vy: ngau(-220, -110), g: -20, doi: ngau(.8, 1.8), r: ngau(3, 7) }); }
            if ((henKhoi -= dt) < 0 && !rat) { henKhoi = gon ? .7 : .38; them({ kieu: 'khoi', x: VONG.x + ngau(-30, 30), y: VONG.y - 40, vx: ngau(-6, 20), vy: ngau(-70, -45), doi: 4, r: ngau(22, 34) }); }
            if ((henHoa -= dt) < 0 && dien.hoaRoi) { henHoa = gon ? .9 : .4; them({ kieu: 'hoa', x: ngau(0, 520), y: ngau(-20, 260), vx: ngau(20, 70), vy: ngau(50, 100), doi: 12, r: ngau(7, 13), xoay: ngau(-3, 3), sau: 1.25 }); }
            if ((henDom -= dt) < 0 && troi.dem > .6) { henDom = gon ? 1.2 : .55; them({ kieu: 'dom', x: ngau(40, 800), y: ngau(700, 1300), vx: ngau(-18, 18), vy: ngau(-24, 6), doi: ngau(3, 6), r: ngau(6, 11) }); }
        }
        function veHat(h) {
            const k = h.tuoi / h.doi, a = Math.min(1, k * 6, (1 - k) * 2.5);
            if (h.kieu === 'tan') { ctx.globalCompositeOperation = 'lighter'; quang('lua', h.x, h.y, h.r * 1.8, a); ctx.globalCompositeOperation = 'source-over'; }
            else if (h.kieu === 'khoi') quang('khoi', h.x, h.y, h.r * (1 + k * 2.4), a * .16);
            else if (h.kieu === 'dom') { ctx.globalCompositeOperation = 'lighter'; quang('vang', h.x, h.y, h.r, a * (.5 + Math.sin(t * 5 + h.quay) * .5) * troi.dem); ctx.globalCompositeOperation = 'source-over'; }
            else if (h.kieu === 'sao') { ctx.globalCompositeOperation = 'lighter'; quang('vang', h.x, h.y, h.r * 2.2 * (1 - k * .6), a); ctx.globalCompositeOperation = 'source-over'; }
            else {
                ctx.save(); ctx.globalAlpha = a; ctx.translate(h.x, h.y); ctx.rotate(h.quay);
                if (h.kieu === 'hoa') { ctx.scale(1, .35 + Math.abs(Math.sin(t * 2 + h.quay)) * .65); ctx.fillStyle = h.r > 10 ? '#ff7aa2' : '#ffa9c2'; ctx.beginPath(); ctx.ellipse(0, 0, h.r, h.r * .68, 0, 0, Math.PI * 2); ctx.fill(); }
                else { ctx.fillStyle = h.mau || '#e0252d'; ctx.fillRect(-h.r, -h.r * .45, h.r * 2, h.r * .9); }
                ctx.restore(); ctx.globalAlpha = 1;
            }
        }

        // ---------- Hiệu ứng theo cảnh (vẽ một đoạn rồi tự biến) ----------
        function hieu(doi, veNo, sau = 'tren') { return new Promise(xong => hieuUng.push({ bat: t, doi, veNo, sau, xong })); }
        const veHieu = tang => { for (const h of hieuUng) if (h.sau === tang) { ctx.save(); h.veNo(Math.min(1, (t - h.bat) / h.doi), t - h.bat); ctx.restore(); } };

        /** Lá phiếu đỏ bay vòng cung từ người bỏ sang người bị chỉ. */
        function phieu(tu, den, giay = .62) {
            const a = ghe(tu), b = ghe(den), x0 = a.x, y0 = a.y - 60, x1 = b.x, y1 = b.y - 50, cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - 260;
            a.nhay = 1;
            const diem = k => [(1 - k) ** 2 * x0 + 2 * (1 - k) * k * cx + k * k * x1, (1 - k) ** 2 * y0 + 2 * (1 - k) * k * cy + k * k * y1];
            return hieu(giay, k => {
                const e = EM.em(k);
                ctx.globalCompositeOperation = 'lighter';
                for (let i = 10; i >= 0; i--) { const [x, y] = diem(Math.max(0, e - i * .025)); quang(i ? 'do' : 'vang', x, y, 40 - i * 2.6, (1 - i / 11) * .8); }
                ctx.globalCompositeOperation = 'source-over';
                const [x, y] = diem(e); ctx.translate(x, y); ctx.rotate(e * 9);
                ctx.fillStyle = '#d42a2f'; ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(-17, -28, 34, 56, 5); ctx.fill(); ctx.stroke();
                ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.stroke();
            }).then(() => { b.lac = 1; b.phieu++; b.nhayPhieu = 1; rung(6); banTung(x1, y1, 10, { kieu: 'xac', v1: 240, mau: ['#e0252d', '#ffd36a'] }); });
        }
        /** Ba vết móng cào ngang màn hình. */
        const cao3 = () => hieu(1.15, k => {
            manHinh(); const dai = EM.ra(Math.min(1, k * 3.2)), mo = 1 - Math.max(0, (k - .55) / .45);
            ctx.globalAlpha = mo; ctx.lineCap = 'round';
            for (let i = 0; i < 3; i++) {
                const x0 = W * (.88 - i * .19), y0 = H * (.16 + i * .03), x1 = W * (.5 - i * .19), y1 = H * (.72 + i * .03);
                const pts = []; for (let j = 0; j <= 24 * dai; j++) { const u = j / 24; pts.push([tron(x0, x1, u) + Math.sin(u * Math.PI) * 44, tron(y0, y1, u), Math.sin(u * Math.PI)]); }
                for (const [mau, day] of [['rgba(255,30,20,.45)', 46], ['#b3101c', 24], ['#ffe9d8', 7]]) {
                    ctx.strokeStyle = mau; for (let j = 1; j < pts.length; j++) { ctx.lineWidth = Math.max(1, day * pts[j][2]); ctx.beginPath(); ctx.moveTo(pts[j - 1][0], pts[j - 1][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.stroke(); }
                }
            }
        }, 'man');
        /** Khói đen bùng lên quanh một ghế. */
        function khoiBung(g, n = 26) { for (let i = 0; i < n; i++) them({ kieu: 'khoi', x: g.x + ngau(-70, 70), y: g.y + ngau(-40, 90), vx: ngau(-120, 120), vy: ngau(-200, -20), doi: ngau(.9, 1.7), r: ngau(38, 70) }); }
        function tatDen(g, khoi = true) { g.denSang = 0; if (khoi) for (let i = 0; i < 6; i++) them({ kieu: 'khoi', x: g.x + g.w * .44 + ngau(-8, 8), y: g.y + 10, vx: ngau(-12, 20), vy: ngau(-90, -40), doi: ngau(1, 2), r: ngau(9, 17) }); }
        function thapDen(g) { g.denSang = 1; banTung(g.x + g.w * .44, g.y + 30, 6, { kieu: 'sao', v1: 120, g: -40, doi: .8 }); }
        function voDen(g) { g.den = 0; banTung(g.x + g.w * .44, g.y + 30, 24, { kieu: 'xac', v1: 420, g: 700, r: 10, mau: ['#b3131d', '#ff8a2c', '#3a1a10', '#f2c14e'] }); }
        /** Người bị loại đội mũ cánh chuồn, cưỡi cá chép bay về trời. */
        function hoaTao(g) {
            const x0 = g.x, y0 = g.y, mat = g.mat, w0 = g.w; g.mo = 0; khoiBung(g);
            return hieu(3.4, (k, s) => {
                const len = EM.vao(Math.max(0, (k - .22) / .78)), hien = Math.min(1, s * 2.4);
                const x = x0 + Math.sin(len * Math.PI * 1.7) * 210 + (420 - x0) * len, y = y0 - 40 * EM.ra(Math.min(1, k * 4)) - len * (y0 - 120) + Math.sin(s * 5) * 9;
                const co = (1 + Math.sin(Math.min(1, k * 4) * Math.PI) * .18 + .14) * (1 - len * .62), w = w0 * co;
                ctx.globalCompositeOperation = 'lighter'; quang('vang', x, y, w * 1.5, .6 * hien * (1 - len * .4)); ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = hien * (k > .93 ? (1 - k) / .07 : 1);
                ctx.translate(x, y); ctx.rotate(Math.cos(len * Math.PI * 1.7) * .16 * Math.min(1, len * 4));
                ve('n-' + mat, -w / 2, -w * .86, w, w * 394 / 300);
                ve('mu-tao', -w * .34, -w * .86, w * .68, w * .34);
                ve('ca-chep', -w * .95, -w * .02 + Math.sin(s * 9) * 4, w * 1.9, w * 1.45);
                if (s % .06 < .032) them({ kieu: 'sao', x: x + ngau(-w * .4, w * .7), y: y + ngau(w * .3, w * .9), vx: ngau(-30, 30), vy: ngau(20, 90), doi: ngau(.5, 1.2), r: ngau(5, 11) });
            });
        }
        /** Bóng sói khổng lồ: trồi sau đình (khai màn) hoặc lướt ngang trời đêm (ban đêm, máy nào cũng như nhau). */
        const soiTroi = (giay = 4.2) => hieu(giay, (k, s) => {
            const len = EM.ra(Math.min(1, s / 1.5)), w = 700 + Math.sin(s * 2) * 10, y = 900 - len * 800, a = Math.min(1, s * 1.6) * (k > .88 ? (1 - k) / .12 : 1);
            ctx.globalAlpha = a; ve('soi-bong', 420 - w / 2, y, w, w);
            ctx.globalCompositeOperation = 'lighter';
            const mat = a * (.75 + Math.sin(s * 7) * .25); quang('lua', 420 - w * .15, y + w * .475, w * .15, mat); quang('lua', 420 + w * .15, y + w * .475, w * .15, mat);
        }, 'sauDinh');
        const soiRinh = (giay = 5, tuTrai = true) => hieu(giay, (k, s) => {
            const w = 540, x = tron(-w, RONG, tuTrai ? k : 1 - k), y = 215 + Math.sin(k * Math.PI * 3) * 26;
            ctx.globalAlpha = Math.sin(k * Math.PI) * .92; ve('soi-bong', x, y, w, w);
        }, 'sauDinh');
        /** Dây pháo nổ dồn tại một ghế, xác pháo đỏ bay đầy sân. */
        function phaoNo(g) {
            let lan = 0;
            return hieu(1.5, (k, s) => {
                const n = 12, con = n - Math.floor(k * n);
                for (let i = 0; i < con; i++) { ctx.save(); ctx.translate(g.x + (i % 2 ? 16 : -16), g.y - 210 + i * 27); ctx.rotate(i % 2 ? .6 : -.6); ctx.fillStyle = '#d42a2f'; ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-9, -20, 18, 40, 4); ctx.fill(); ctx.stroke(); ctx.restore(); }
                while (lan < k * n) { const y = g.y - 210 + (n - 1 - lan) * 27; lan++; banTung(g.x, y, 12, { kieu: 'xac', v1: 520, g: 520, doi: 2.6, r: 11 }); banTung(g.x, y, 5, { kieu: 'sao', v1: 260, g: 0, doi: .45 }); rung(11); chop(.28, '255,200,120'); }
            });
        }
        /** Pháo hoa nổ trên trời đình. */
        function phaoHoa(x = ngau(140, 700), y = ngau(180, 480), mau = ['#ffd36a', '#ff5a6a', '#7be0ff', '#9dff8a'][Math.floor(Math.random() * 4)]) {
            const tia = Array.from({ length: gon ? 26 : 44 }, (_, i) => [i / (gon ? 26 : 44) * Math.PI * 2, ngau(130, 250)]);
            chop(.18, '255,220,180');
            return hieu(1.6, k => {
                ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = mau; ctx.lineCap = 'round';
                const e = EM.ra(k); ctx.globalAlpha = 1 - k;
                for (const [a, v] of tia) { const r = v * e, r0 = r * .74, roi = k * k * 90; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 + roi * .7); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r + roi); ctx.stroke(); }
            }, 'troi');
        }

        /** Trưởng thôn gõ mõ lộ thẻ: mõ hiện trên đầu, gõ ba hồi, sóng tiếng lan ra. */
        function goMo(g) {
            let hoi = 0;
            g.nhay = 1;
            return hieu(2.2, (k, s) => {
                const len = EM.nay(Math.min(1, s / .4)), x = g.x, y = g.y - cao(g) * .75, w = 150 * len;
                ctx.globalAlpha = k > .85 ? (1 - k) / .15 : 1;
                ve('mo-go', x - w / 2, y - w * .42, w, w * .83);
                const pha = (s - .35) % .42, go = s > .35 && hoi < 3;
                ve('dui', x + w * .26 + (go && pha < .12 ? -14 : 10), y - w * .72 + (go && pha < .12 ? 26 : 0), w * .24, w * .64);
                if (go && s - .35 >= hoi * .42) { hoi++; rung(7); banTung(x, y, 9, { kieu: 'sao', v1: 260, g: 0, doi: .5 }); g.nhay = .7; }
                ctx.strokeStyle = '#ffd36a';
                for (let i = 0; i < hoi; i++) { const r = (s - .35 - i * .42) * 260; if (r > 0 && r < 240) { ctx.globalAlpha = (1 - r / 240) * .8; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(x, y, 40 + r, 0, Math.PI * 2); ctx.stroke(); } }
            });
        }
        /** Thằng Bờm được đuổi đúng ý: phe phẩy quạt mo, giấy ngũ sắc tung trời. */
        function bomMua(g) {
            let lan = 0;
            return hieu(3.2, (k, s) => {
                const x = g.x + g.w * .5, y = g.y - 40, w = 140 * EM.nay(Math.min(1, s / .4));
                if (s > lan * .45) { lan++; g.nhay = 1; banTung(g.x, g.y - 120, 26, { kieu: 'xac', v1: 520, g: 420, doi: 2, r: 10, mau: ['#ffd36a', '#ff5a6a', '#7be0ff', '#9dff8a', '#fff'] }); }
                ctx.globalAlpha = k > .88 ? (1 - k) / .12 : 1;
                ctx.translate(x, y + w * .3); ctx.rotate(Math.sin(s * 11) * .45);
                ve('quat-mo', -w / 2, -w * 1.1, w, w * 1.23);
            });
        }
        /** Tơ hồng nối đôi; dut: đứt làm hai khi một người rời làng. */
        function toHong(a, b, dut = false, giay = 2.6) {
            const diem = k => { const cx = (a.x + b.x) / 2, cy = Math.min(a.y, b.y) - 190; return [(1 - k) ** 2 * a.x + 2 * (1 - k) * k * cx + k * k * b.x, (1 - k) ** 2 * (a.y - 20) + 2 * (1 - k) * k * cy + k * k * (b.y - 20)]; };
            let daDut = false;
            return hieu(giay, (k, s) => {
                const dai = EM.em(Math.min(1, s / .9)), tach = dut ? EM.vao(Math.max(0, Math.min(1, (s - 1.3) / .8))) : 0;
                ctx.globalAlpha = k > .86 ? (1 - k) / .14 : 1; ctx.lineCap = 'round';
                for (const [mau, day] of [['rgba(255,60,90,.35)', 18], ['#ff2d4d', 6], ['#ffd3da', 2]]) {
                    ctx.strokeStyle = mau; ctx.lineWidth = day;
                    for (const [tu, den, huong] of dut ? [[0, .5, -1], [1, .5, 1]] : [[0, 1, 0]]) {
                        ctx.beginPath();
                        for (let j = 0; j <= 24; j++) { const u = tu + (den - tu) * (j / 24) * (dut ? Math.min(1, dai) : dai), [x, y] = diem(u), roi = tach * (1 - Math.abs(u - (huong < 0 ? 0 : 1)) * 1.2) * 0 + tach * (j / 24) ** 2 * 260; const Y = y + roi + Math.sin(u * 26 + s * 7) * 5; j ? ctx.lineTo(x, Y) : ctx.moveTo(x, Y); }
                        ctx.stroke();
                    }
                }
                if (dai > .5) {
                    const [x, y] = diem(.5), co = (1 + Math.sin(s * 8) * .1) * EM.nay(Math.min(1, (s - .45) / .5));
                    const timVe = (dx, goc, nua) => { ctx.save(); ctx.translate(x + dx, y + tach * 150); ctx.rotate(goc); ctx.scale(co * 2.1, co * 2.1); if (nua) { ctx.beginPath(); ctx.rect(nua < 0 ? -40 : 0, -40, 40, 80); ctx.clip(); } ctx.fillStyle = '#ff4d6d'; ctx.strokeStyle = '#fff1cf'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-32, -4, -28, -28, -11, -28); ctx.bezierCurveTo(-3, -28, 0, -20, 0, -16); ctx.bezierCurveTo(0, -20, 3, -28, 11, -28); ctx.bezierCurveTo(28, -28, 32, -4, 0, 20); ctx.fill(); ctx.stroke(); ctx.restore(); };
                    if (tach > .01) { timVe(-tach * 60, -tach * .8, -1); timVe(tach * 60, tach * .8, 1); if (!daDut) { daDut = true; banTung(x, y, 24, { kieu: 'xac', v1: 300, g: 400, mau: ['#ff4d6d', '#ffd3da'] }); } }
                    else timVe(0, 0, 0);
                }
            });
        }
        /** Lá sớ của Táo bay xuống giữa làng rồi mở ra. */
        function soXuong(g) {
            const x0 = g.x, y0 = g.y - 60;
            return hieu(2.6, (k, s) => {
                const e = EM.em(Math.min(1, s / 1.1)), x = tron(x0, VONG.x, e), y = tron(y0, VONG.y - 130, e) - Math.sin(e * Math.PI) * 120, w = tron(70, 300, e);
                ctx.globalCompositeOperation = 'lighter'; quang('vang', x, y, w * .8, .6); ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = k > .86 ? (1 - k) / .14 : 1;
                ctx.translate(x, y); ctx.rotate((1 - e) * 5); ve('cuon-so', -w / 2, -w * .35, w, w * .69);
                if (s % .08 < .04) them({ kieu: 'sao', x: x + ngau(-w * .4, w * .4), y: y + ngau(-20, 40), vy: ngau(20, 90), doi: ngau(.5, 1), r: ngau(4, 9) });
            });
        }
        /** Cả làng nhảy lên mừng, hoa bung giữa sân. */
        function mung() {
            dsGhe.filter(g => g.mo > .5).forEach((g, i) => cho(i * .07).then(() => { g.nhay = 1; }));
            banTung(VONG.x, VONG.y - 60, gon ? 20 : 46, { kieu: 'xac', v1: 620, len: 260, g: 420, doi: 2.2, r: 9, mau: ['#ff7aa2', '#ffa9c2', '#ffd36a', '#fff1cf'] });
        }

        // ---------- Một khung hình ----------
        function veLop(ten, sau, a = 1, y = 0, h = CAO) { if (a <= .01 || !anh[ten]) return; dat(sau); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(anh[ten], 0, y, RONG, h); ctx.globalAlpha = 1; }
        const SAO = Array.from({ length: 90 }, () => [ngau(0, RONG), ngau(0, 560), ngau(.8, 2.6), ngau(0, 6)]);
        function veTroi() {
            manHinh(); ctx.fillStyle = '#05071c'; ctx.fillRect(0, 0, W, H);
            if (troi.ngay < .99) veLop('lop-troi-dem', .12, 1, 0, 1000);
            veLop('lop-troi-chieu', .12, troi.chieu, 0, 1000);
            veLop('lop-troi-ngay', .12, troi.ngay, 0, 1000);
            dat(.1);
            if (troi.dem > .05) { ctx.fillStyle = '#fff'; for (const [x, y, r, p] of SAO) { ctx.globalAlpha = troi.dem * (.45 + Math.sin(t * 2.2 + p) * .4); ctx.fillRect(x, y, r, r); } ctx.globalAlpha = 1; }
            if (dien.trang > .01 && troi.ngay < .99) { const y = 330 - (1 - dien.trang) * -520; ctx.globalCompositeOperation = 'lighter'; quang('trang', 604, y, 260, .34 * dien.trang); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = dien.trang; ve('trang', 502, y - 102, 204); ctx.globalAlpha = 1; }
            if (dien.troiMoc > .01) { const y = 640 - dien.troiMoc * 380; ctx.globalCompositeOperation = 'lighter'; quang('vang', 230, y, 300, .6 * dien.troiMoc); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = dien.troiMoc; ve('mat-troi', 150, y - 80, 160); ctx.globalAlpha = 1; }
            veHieu('troi');
        }
        const NEN = document.createElement('canvas'), nx = NEN.getContext('2d');
        let khoaNen = '', khoaCho = '';
        function veNen() { // trời, núi, đình, sân: khi máy ì và cảnh đứng yên thì chép lại nguyên tấm đã dựng
            const dong = hieuUng.some(h => h.sau === 'sauDinh' || h.sau === 'troi');
            const khoa = !gon || dong ? '' : [may.x, may.y, may.z, may.nghiengX, may.nghiengY, troi.dem, troi.chieu, troi.ngay, dien.trang, dien.troiMoc, canvas.width, may.rung].map(v => Math.round(v * 100)).join();
            const yen = khoa && khoa === khoaCho; khoaCho = khoa; // chỉ dựng tấm nền khi cảnh đã đứng yên
            if (khoa && khoa === khoaNen) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(NEN, 0, 0); return; }
            veTroi();
            const ngayKin = troi.ngay >= .99; // ngày hẳn rồi thì khỏi vẽ lớp đêm bị che
            if (!ngayKin) veLop('lop-xa-dem', .35);
            veLop('lop-xa-ngay', .35, Math.max(troi.ngay, troi.chieu * .6));
            if (!gon) veSuong(.4, 730, .24 * (.4 + troi.dem), 14, 0);
            dat(.55); veHieu('sauDinh');
            if (!ngayKin) veLop('lop-giua-dem', .62);
            veLop('lop-giua-ngay', .62, Math.max(troi.ngay, troi.chieu * .55));
            if (!ngayKin) veLop('lop-san-dem', 1);
            veLop('lop-san-ngay', 1, Math.max(troi.ngay, troi.chieu * .7));
            if (yen) { if (NEN.width !== canvas.width || NEN.height !== canvas.height) { NEN.width = canvas.width; NEN.height = canvas.height; } nx.drawImage(canvas, 0, 0); khoaNen = khoa; }
        }
        function veSuong(sau, y, a, toc, pha) {
            dat(sau);
            for (let i = 0; i < 3; i++) { const x = ((t * toc + i * 370 + pha) % 1200) - 180; ctx.globalAlpha = a; ctx.drawImage(DOM.suong, x - 280, y - 55, 560, 110); }
            ctx.globalAlpha = 1;
        }
        function veNoi() {
            dat(1);
            const rung_ = .9 + Math.sin(t * 13) * .05 + Math.sin(t * 31) * .05;
            ctx.globalCompositeOperation = 'lighter'; quang('lua', VONG.x, VONG.y + 58, 210 * rung_, .55); ctx.globalCompositeOperation = 'source-over';
            ve('noi', VONG.x - 132, VONG.y - 118, 264, 220);
            for (const [lech, co, pha, a] of [[0, 1, 0, 1], [-52, .64, 2.1, .85], [52, .68, 4.3, .85]]) {
                const cao_ = 1 + Math.sin(t * 11 + pha) * .12 + Math.sin(t * 23 + pha) * .07, rong = 1 + Math.sin(t * 17 + pha) * .06, w = 228 * co * rong, h = 136 * co * cao_;
                ctx.save(); ctx.translate(VONG.x + lech, VONG.y + 112); ctx.transform(1, 0, Math.sin(t * 7 + pha) * .09, 1, 0, 0);
                ctx.globalCompositeOperation = lech ? 'lighter' : 'source-over'; ctx.globalAlpha = a; ve('lua', -w / 2, -h, w, h); ctx.restore();
            }
        }
        function veToi() { // màn đêm phủ, khoét sáng quanh bếp và quanh đèn của từng người
            const rieng = dsGhe[dien.rieng], d = rieng ? Math.max(anhSang.toi, .6) : anhSang.toi; if (d <= .02) return;
            tx.globalCompositeOperation = 'source-over'; tx.globalAlpha = 1; tx.clearRect(0, 0, toi.width, toi.height);
            tx.fillStyle = `rgba(3,4,22,${d})`; tx.fillRect(0, 0, toi.width, toi.height);
            tx.globalCompositeOperation = 'destination-out';
            const khoet = (x, y, r, a, sau = 1) => { const [px, py, s] = raManHinh(x, y, sau), R = r * s / ty; tx.globalAlpha = kep(a, 0, 1); tx.drawImage(LO, px / ty - R, py / ty - R, R * 2, R * 2); };
            khoet(VONG.x, VONG.y + 50, (rieng ? 240 : 470) + Math.sin(t * 9) * 10, rieng ? .7 : .92);
            if (rieng) { khoet(rieng.x, rieng.y - 20, 250, 1); manHinh(); ctx.drawImage(toi, 0, 0, toi.width * ty, toi.height * ty); return; }
            if (dien.trang > .1) khoet(604, 330, 260, .7 * dien.trang, .1);
            for (const g of dsGhe) { if (g.den > .5 && g.denSang > .05 && g.mo > .2) khoet(g.x + g.w * .3, g.y, 190, .72 * g.denSang); if (g.sangLen > .05) khoet(g.x, g.y - 20, 210, g.sangLen); }
            manHinh(); ctx.drawImage(toi, 0, 0, toi.width * ty, toi.height * ty);
        }
        function khungHinh(ms) {
            if (!chay) return;
            khung = requestAnimationFrame(khungHinh);
            // Máy yếu mà sân đang yên thì vẽ 30 hình một giây là đủ, chừa sức cho ngón tay bấm.
            if (gon && (rat || !chuyen.length && !hieuUng.length) && truoc && ms - truoc < 31) return;
            const dt = Math.min(.05, truoc ? (ms - truoc) / 1000 : 0), thuc = truoc ? ms - truoc : 16; truoc = ms; t += dt;
            // Máy ì thì tự bớt hạt, bớt điểm ảnh.
            chamDan = thuc > 24 ? chamDan + 1 : Math.max(0, chamDan - 1);
            if (!gon && !giuCo && chamDan > 24) { gon = true; co(); }
            chamHan = gon && thuc > 55 ? chamHan + 1 : Math.max(0, chamHan - 1);
            if (gon && !rat && !giuCo && chamHan > 20) { rat = true; co(); }
            for (const c of [...chuyen]) { const k = kep((t - c.bat) / c.giay, 0, 1); for (const n in c.dich) c.vat[n] = tron(c.tu[n], c.dich[n], c.em(k)); if (k >= 1) { chuyen.splice(chuyen.indexOf(c), 1); c.xong(); } }
            for (const h of [...hen]) if (t >= h.luc) { hen.splice(hen.indexOf(h), 1); h.xong(); }
            may.rung = may.rung > .5 ? may.rung * Math.pow(.004, dt) : 0;
            anhSang.chop = Math.max(0, anhSang.chop - dt * 2.6);
            for (const g of dsGhe) {
                g.nhay = Math.max(0, g.nhay - dt * 2.4); g.lac = Math.max(0, g.lac - dt * 2); g.nhayPhieu = Math.max(0, (g.nhayPhieu || 0) - dt * 3);
                if (g.chopDen > 0) g.chopDen -= dt; else if ((g.choN -= dt) < 0) { g.choN = ngau(1.6, 5.5); g.chopDen = .13; }
            }
            sinhHat(dt);
            for (const h of hat) { h.tuoi += dt; h.vy += h.g * dt; h.x += h.vx * dt + (h.kieu === 'hoa' || h.kieu === 'dom' ? Math.sin(t * 2 + h.quay) * 30 * dt : 0); h.y += h.vy * dt; h.quay += h.xoay * dt; if (h.kieu === 'xac' && h.y > 1330 && h.vy > 0) { h.vy = 0; h.vx *= .8; h.g = 0; h.xoay = 0; } }
            hat = hat.filter(h => h.tuoi < h.doi);

            veNen();
            if (troi.dem > .4 && dien.loa) { dat(.62); ctx.globalCompositeOperation = 'lighter'; for (const [x, y, p] of [[70, 600, 0], [778, 540, 2.4], [716, 690, 4.1]]) if (Math.sin(t * .8 + p) > -.35 && Math.sin(t * 5.3 + p * 3) < .985) { quang('vang', x - 13, y, 18, troi.dem * dien.loa); quang('vang', x + 13, y, 18, troi.dem * dien.loa); } ctx.globalCompositeOperation = 'source-over'; }
            dat(.62); for (const [x, y, w, p] of [[96, 470, 92, 0], [748, 520, 82, 2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.3 + p) * .09); ctx.globalCompositeOperation = 'lighter'; quang('lua', 0, w * .7, w, .3 * (.4 + troi.dem)); ctx.globalCompositeOperation = 'source-over'; ve('den-long', -w / 2, 0, w, w * 1.5); ctx.restore(); }
            dat(1);
            const xep = [...dsGhe].sort((a, b) => a.y - b.y);
            ctx.globalAlpha = 1;
            if (dien.vong > .01) for (const g of xep) if (g.y <= VONG.y + 30) veGhe(g);
            veNoi();
            if (dien.vong > .01) for (const g of xep) if (g.y > VONG.y + 30) veGhe(g);
            if (!gon) veSuong(1.1, 1330, .2 * troi.dem, 22, 500);
            veToi();
            dat(1); for (const h of hat) if (h.kieu !== 'hoa') veHat(h);
            veHieu('tren');
            dat(1.25); for (const h of hat) if (h.kieu === 'hoa') veHat(h);
            dat(1.35); if (anh['lop-dao'] && !rat) { ctx.save(); ctx.translate(-60, 40); ctx.rotate(Math.sin(t * .7) * .012); ctx.drawImage(anh['lop-dao'], 0, -40, RONG, CAO); ctx.restore(); }
            manHinh(); for (const g of dsGhe) veTen(g);
            veHieu('man');
            lop?.(ctx, W, H, t, dt);
            if (anhSang.chop > 0) { manHinh(); ctx.fillStyle = `rgba(${anhSang.mau},${anhSang.chop})`; ctx.fillRect(0, 0, W, H); }
            for (const h of [...hieuUng]) if (t - h.bat >= h.doi) { hieuUng.splice(hieuUng.indexOf(h), 1); h.xong(); }
        }

        const oGhe = g => { const [px, py, sc] = raManHinh(g.x, g.y), h = cao(g); return [px - g.w * sc / 2, py - h * sc / 2, g.w * sc, h * sc]; };
        const trungGhe = (px, py) => {
            const [x, y] = raTheGioi(px, py);
            let hay = null, gan = 1e9;
            for (const g of dsGhe) { const h = cao(g); if (g.mo > .3 && Math.abs(x - g.x) < g.w * .5 && y > g.y - h * .5 && y < g.y + h * .55) { const d = Math.hypot(x - g.x, y - g.y); if (d < gan) { gan = d; hay = g; } } }
            return hay;
        };
        const quanSat = new ResizeObserver(co); quanSat.observe(canvas); co();
        khung = requestAnimationFrame(khungHinh);
        return {
            may, troi, anhSang, dien, cho, toiDan, quay, veNha, nhin, vungTrong, rung, chop, ngoi, ghe, oGhe, trungGhe, hieu, them, banTung, raManHinh, goMo, bomMua, toHong, soXuong, mung,
            phieu, cao3, khoiBung, tatDen, thapDen, voDen, hoaTao, soiTroi, soiRinh, phaoNo, phaoHoa,
            ghes: () => dsGhe, datLop: fn => { lop = fn; }, ve: (ten, ...a) => ve(ten, ...a), quang: (...a) => quang(...a), ctx, cao, EM,
            kich: () => [W, H], gio: () => t, gon: () => gon,
            tam(v) { if (v === !chay) return; chay = !v; cancelAnimationFrame(khung); if (chay) { truoc = 0; khung = requestAnimationFrame(khungHinh); } },
            dung() { chay = false; cancelAnimationFrame(khung); quanSat.disconnect(); }
        };
    }
    return { tao, EM };
})();
if (typeof module === 'object' && module.exports) module.exports = SoiSan;
