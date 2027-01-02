// Nhà cửa, sân vườn, hồ, cây, biển của chùa Keo ngoài trời. Mặt bằng ở xuan-keo-so-do.js.
// Hình dáng theo ảnh chụp tại chùa (2017–2026, chỉ nhìn làm mẫu, không dùng ảnh): gỗ lim để mộc đã bạc màu, ngói mũi hài đỏ sẫm loang rêu,
// mái đao cong có bờ nóc xám và con kìm, đầu hồi viền trắng, tường ván gỗ, cột trên chân tảng đá, cổng đá nhỏ hai bên tam quan nội.
// Số đo các toà, số cửa, đường quanh hồ: bảng đối chiếu 02/01/2027 (chuakeo.com.vn, báo 2024–2025), 1 đơn vị = 1/0,7 mét.
// Phần dựng giản lược: chạm khắc, vì kèo chi tiết, đồ thờ; nhà Tổ, nhà Mẫu, nhà Tứ Ân và vườn tháp chỉ ước theo ảnh trên cao.
// Nội dung thắp hương theo biển đỏ chụp tại chùa 12/2025 (ảnh che mất một phần chữ).
import * as T from './three.js?v=188';
import { tho, hop, tien, tru, cau, ong, cung } from './xuan-chua.js?v=cd27';
import { HO } from './xuan-keo-so-do.js?v=cd27';

const PI = Math.PI;
const GO = '#6a4a34', GO_DAM = '#3e2a1e', GO_BAC = '#85705c', DA_ = '#a29d92', DA_DAM = '#77736a', NGOI = '#9c4a2c', NGOI_CU = '#7d3f2a', NOC = '#8d877a', VOI = '#cfc7b6';
const GACH = '#a95c41', CO = '#5c7a3a', CO_SAN = '#6b8c3e', DONG = '#7a5c30';

/** Bọc một túi hình để cả cụm quay quanh trục đứng và dời tới (ox, oz). */
function xoay(t, goc, ox, oz) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), a = new T.Vector3(), s3 = new T.Vector3(), c = Math.cos(goc), s = Math.sin(goc);
    return {
        them(g, mau, k, { p = [0, 0, 0], r = [0, 0, 0], s: ti = [1, 1, 1] } = {}) {
            m.compose(a.set(...p), q.setFromEuler(e.set(...r)), s3.set(...ti)); const P = [], N = [];
            for (let i = 0; i < g.p.length; i += 3) {
                v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m); P.push(ox + v.x * c + v.z * s, v.y, oz - v.x * s + v.z * c);
                v.set(g.n[i] / ti[0], g.n[i + 1] / ti[1], g.n[i + 2] / ti[2]).applyQuaternion(q).normalize(); N.push(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);
            }
            t.them({ p: P, n: N, i: g.i, u: g.u }, mau, k);
        }
    };
}

/** Lưới mặt cong từ hàm f(u, v); pháp tuyến luôn hướng lên trời. */
function mat(f, n, m) {
    const p = [], nn = [], i = [];
    for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) p.push(...f(k / n * 2 - 1, j / m));
    const o = n + 1, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), lay = (V, a, b) => V.set(p[(b * o + a) * 3], p[(b * o + a) * 3 + 1], p[(b * o + a) * 3 + 2]);
    for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = j * o + k; i.push(a, a + 1, a + o + 1, a, a + o + 1, a + o); }
    const u = new T.Vector3(), v = new T.Vector3();
    for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { u.copy(lay(A, Math.min(n, k + 1), j)).sub(lay(B, Math.max(0, k - 1), j)); v.copy(lay(A, k, Math.min(m, j + 1))).sub(lay(B, k, Math.max(0, j - 1))); C.crossVectors(u, v).normalize(); if (C.y < 0) C.negate(); nn.push(C.x, C.y, C.z); }
    return { p, n: nn, i };
}
const tamGiac = (a, b, c, n) => ({ p: [...a, ...b, ...c], n: [...n, ...n, ...n], i: [0, 1, 2] });

/**
 * Mái ngói, nóc chạy theo trục x. chia: phần mái bốn phía tính từ giọt tranh lên (0 = mái hai dốc bít đốc).
 * nhac: độ vểnh của góc đao; kim: có con kìm hai đầu nóc.
 */
function mai(t, { x = 0, y, z = 0, w, d, cao, chia = .58, nhac = .5, mau = NGOI, kim = true, nhe = false, day = false, voi = VOI, noc = NOC }) {
    const W = w / 2, D = d / 2, Rr = chia ? Math.max(W * .4, W - D * .72) : W, g = chia;
    const nuaW = v => g && v < g ? W - (W - Rr) * (v / g) : Rr, Y = (u, v) => y + cao * (.52 * v + .48 * v * v) + nhac * Math.pow(Math.abs(u), 5) * Math.pow(1 - v, 3);
    const n = nhe ? 8 : 12, m = nhe ? 5 : 8, canhVien = nhe ? 3 : 4, hang = j => !g ? j : j < .5 ? j * 2 * g : g + (j - .5) * 2 * (1 - g);
    for (const s of [1, -1]) {
        t.them(mat((u, j) => { const v = hang(j); return [x + u * nuaW(v), Y(u, v), z + s * D * (1 - v)]; }, n, m), mau, 5);
        if (g) t.them(mat((u, j) => { const v = j * g; return [x + s * nuaW(v), Y(u, v), z + u * D * (1 - v)]; }, n, nhe ? 3 : 4), mau, 5);
        // giọt tranh (hàng ngói viền sẫm) dọc mép mái
        t.them(ong(cung(nhe ? 8 : 12, a => { const u = a * 2 - 1; return [x + u * W, Y(u, 0) - .04, z + s * D]; }), .065, canhVien), '#4a2a1c', 6);
        if (g) t.them(ong(cung(nhe ? 6 : 8, a => { const u = a * 2 - 1; return [x + s * W, Y(u, 0) - .04, z + u * D]; }), .065, canhVien), '#4a2a1c', 6);
        // đầu hồi: vỉ gỗ, hai bờ chảy quét vôi, miếng che nóc chạm
        const ya = Y(0, g), yc = Y(0, 1), dz = D * (1 - g), gx = x + s * (Rr - .03);
        t.them(tamGiac([gx, ya, z + dz], [gx, ya, z - dz], [gx, yc, z], [s, 0, 0]), GO_DAM, 6);
        for (const k of [1, -1]) t.them(ong(cung(6, a => { const v = g + (1 - g) * a; return [x + s * (Rr + .08), Y(0, v) + .03, z + k * D * (1 - v)]; }), .095, 5), voi, 8);
        t.them(cau(8), voi, 8, { p: [x + s * (Rr + .1), yc - .34 * Math.min(1, cao), z], s: [.07, .24 * Math.min(1, cao), .16 * Math.min(1, cao)] });
        // bờ guột và đầu đao cong ở bốn góc
        for (const k of [1, -1]) {
            if (g) t.them(ong(cung(8, a => { const v = g * (1 - a); return [x + s * nuaW(v), Y(1, v) + .06, z + k * D * (1 - v)]; }), .095, 5), noc, 8);
            if (g && nhac > .2) { const c = [x + s * W, Y(1, 0) + .02, z + k * D], q = (a, b) => [c[0] + s * a, c[1] + b, c[2] + k * a]; t.them(day ? ong([c, q(.18, .09), q(.28, .24), q(.22, .36)], a => .18 - .1 * a, 5) : ong([c, q(.2, .12), q(.3, .36), q(.22, .56), q(.08, .52)], a => .11 - .08 * a, 5), noc, 8); }
        }
    }
    // bờ nóc và con kìm
    const yr = Y(0, 1);
    t.them(hop(Rr * 2, .26, .2), noc, 8, { p: [x, yr + .09, z] }); t.them(hop(Rr * 2 + .06, .07, .28), DA_DAM, 8, { p: [x, yr + .25, z] });
    if (kim) for (const s of [1, -1]) { t.them(ong([[x + s * (Rr - .05), yr + .14, z], [x + s * (Rr + .16), yr + .36, z], [x + s * (Rr + .06), yr + .66, z], [x + s * (Rr - .2), yr + .68, z], [x + s * (Rr - .22), yr + .52, z]], a => .15 - .1 * a, 6), DA_DAM, 8); t.them(cau(8), DA_DAM, 8, { p: [x + s * (Rr - .05), yr + .26, z], s: [.17, .17, .13] }); }
}

/** Cột gỗ tròn đứng trên chân tảng đá. Hai đầu cột khuất trong chân tảng và mái nên không dựng nắp; máy yếu ít cạnh hơn. */
let canhCot = 8;
function cot(t, x, z, h, r = .14, y = 0) {
    t.them(tien([[r * 1.75, 0], [r * 1.65, .07], [r * 1.25, .15], [0, .15]], canhCot), DA_, 8, { p: [x, y, z] });
    t.them(tien([[r, 0], [r * .9, h]], canhCot), GO, 6, { p: [x, y + .13, z] });
}
/** Vách ván gỗ giữa hai cột, phía trên là con tiện cho thoáng. Chạy theo x (doc = false) hoặc theo z. */
function vach(t, x, z, dai, y, h, doc = false, song = true) {
    const q = doc ? xoay(t, PI / 2, x, z) : xoay(t, 0, x, z), duoi = song ? h * .64 : h;
    q.them(hop(dai, duoi, .1), GO, 6, { p: [0, y + duoi / 2, 0] });
    q.them(hop(dai, .09, .16), GO_DAM, 6, { p: [0, y + duoi, 0] }); q.them(hop(dai, .14, .18), GO_DAM, 6, { p: [0, y + h - .07, 0] });
    if (song) { for (let a = -dai / 2 + .14; a < dai / 2 - .08; a += .2) q.them(hop(.055, h - duoi, .055), GO_BAC, 6, { p: [a, y + (h + duoi) / 2, 0] }); q.them(hop(dai, h - duoi, .02), '#150d08', 0, { p: [0, y + (h + duoi) / 2, -.06] }); }
}
/** Bộ cửa bức bàn: hai cánh gỗ, khe giữa, khung và ngưỡng cao. */
function cua(t, x, z, rong, y, h) {
    for (const s of [-1, 1]) { t.them(hop(rong * .45, h * .86, .09), '#55351f', 6, { p: [x + s * rong * .235, y + h * .45, z] }); t.them(cau(6), DONG, 1, { p: [x + s * rong * .06, y + h * .46, z + .07], s: [.045, .045, .03] }); }
    t.them(hop(rong, .16, .22), GO_DAM, 6, { p: [x, y + .08, z] }); t.them(hop(rong, .12, .18), GO_DAM, 6, { p: [x, y + h * .93, z] }); t.them(hop(rong - .05, h, .02), '#150d08', 0, { p: [x, y + h / 2, z - .08] });
}

/**
 * Bộ cửa nhiều cánh: rong × cao là ô cửa, bậu cao nguong đặt trên nền y. mo: cánh đã mở, gập sát hai khung (quay vào phía -z).
 */
function boCua(t, x, z, rong, y, cao, { la = 6, mo = false, nguong = .32, thong = false } = {}) {
    const duoi = y + nguong, tren = duoi + cao, b = rong / la;
    t.them(hop(rong + .2, nguong, .2), GO_DAM, 6, { p: [x, y + nguong / 2, z] }); if (!thong) t.them(hop(rong + .2, .11, .17), GO_DAM, 6, { p: [x, tren + .055, z] });
    for (const s of [-1, 1]) t.them(hop(.1, cao, .16), GO_DAM, 6, { p: [x + s * (rong / 2 + .05), duoi + cao / 2, z] });
    if (mo) { for (const s of [-1, 1]) for (let i = 0; i < la / 2; i++) t.them(hop(.035, cao - .03, b - .03), i % 2 ? '#4a2e1b' : '#55351f', 6, { p: [x + s * (rong / 2 - .025 - i * .045), duoi + cao / 2, z - b / 2 - .06] }); return; }
    t.them(hop(rong, cao, .02), '#1e120a', 0, { p: [x, duoi + cao / 2, z] });   // lót sau khe cánh, khỏi nhìn xuyên
    for (let i = 0; i < la; i++) t.them(hop(b - .025, cao - .03, .07), i % 2 ? '#4a2e1b' : '#55351f', 6, { p: [x - rong / 2 + (i + .5) * b, duoi + cao / 2, z] });
    for (const s of [-1, 1]) t.them(cau(6), DONG, 1, { p: [x + s * .07, duoi + cao * .5, z + .06], s: [.04, .04, .03] });
}
/** Ván bít hai bên ô cửa và con tiện phía trên, cho kín một gian từ cột tới cột (a..b) có cửa rộng rong tại cx. */
function quanhCua(t, a, b, z, cx, rong, y, h, cao, nguong, thong = false) {
    for (const [u, v] of [[a, cx - rong / 2 - .1], [cx + rong / 2 + .1, b]]) if (v - u > .07) vach(t, (u + v) / 2, z, v - u, y, h, false, false);
    const tren = y + nguong + cao + .11, du = y + h - tren;
    if (du > .08 && !thong) { for (let q = cx - rong / 2; q <= cx + rong / 2 + .01; q += .2) t.them(hop(.055, du, .055), GO_BAC, 6, { p: [q, tren + du / 2, z] }); t.them(hop(rong + .2, .1, .16), GO_DAM, 6, { p: [cx, y + h - .05, z] }); }
}

/**
 * Một toà nhà gỗ: w × d, số gian, cột hiên cao h, cột cái cao hCai. hien: hiên trước để trống.
 * truoc/sau/hoi: có vách hay để thông. cuaGiua: số bộ cửa ở giữa mặt trước.
 * cotX: chỗ đặt cột theo x (thay cho chia đều); truocVe/sauVe(a, b, z, thu): tự dựng vách của gian thứ thu, từ a tới b.
 */
function toa(t, { x = 0, z, w, d, gian, h = 1.9, hCai = 2.5, caoMai = 2.1, hien = 0, truoc = true, sau = true, hoi = true, cuaGiua = 5, nen = .3, chia = .56, nhac = .5, mau = NGOI, nhe, cotX, truocVe, sauVe, r: rc = .14, rCai = .17 }) {
    t.them(hop(w + .6, nen, d + .6), DA_DAM, 8, { p: [x, nen / 2, z] }); t.them(hop(w + .36, .04, d + .36), GACH, 4, { p: [x, nen + .01, z] });
    for (let i = 0; i < 2; i++) t.them(hop(Math.min(5, w * .4), nen / 2 * (2 - i), .3), DA_, 8, { p: [x, nen / 4 * (2 - i), z + d / 2 + .45 + i * .3] });
    let xs, chai = 0;
    if (cotX) xs = cotX.map(a => x + a);
    else { const bc = (w - .4) / (gian + (gian >= 5 ? 1 : 0)); chai = gian >= 5 ? bc / 2 : 0; xs = []; for (let i = 0; i <= gian; i++) xs.push(x - w / 2 + .2 + chai + i * bc); if (chai) { xs.unshift(x - w / 2 + .2); xs.push(x + w / 2 - .2); } }
    const zt = z + d / 2 - .25, zs = z - d / 2 + .25, zv = hien ? zt - hien : zt - .18, zv2 = zs + .18;
    for (const cx of xs) { cot(t, cx, zt, h, rc, nen); cot(t, cx, zs, h, rc, nen); if (hien) cot(t, cx, zv, hCai - .25, rCai, nen); if (!nhe || d > 5) cot(t, cx, z - d * .14, cx === xs[0] || cx === xs[xs.length - 1] ? h : hCai, rCai, nen); }
    // xà hiên và đầu bảy đỡ mái đua
    for (const [zz, s] of [[zt, 1], [zs, -1]]) { t.them(hop(xs[xs.length - 1] - xs[0] + .2, .17, .18), GO_DAM, 6, { p: [x, nen + h + .06, zz] }); for (const cx of xs) t.them(ong([[cx, nen + h - .2, zz], [cx, nen + h - .02, zz + s * .35], [cx, nen + h - .06, zz + s * .62]], a => .1 - .045 * a, 4), GO, 6); }
    for (let i = 0; i + 1 < xs.length; i++) {
        const a = xs[i], b = xs[i + 1], giua = (a + b) / 2, rong = b - a - .22, thu = i - (chai ? 1 : 0), cuaO = thu >= 0 && thu < gian && Math.abs(thu - (gian - 1) / 2) < cuaGiua / 2;
        if (truoc) { if (truocVe) truocVe(a + rc, b - rc, zv, thu); else if (cuaO) cua(t, giua, zv, rong, nen, h * .96); else vach(t, giua, zv, rong, nen, h * .96); }
        if (sau) { if (sauVe) sauVe(a + rc, b - rc, zv2, thu); else vach(t, giua, zv2, rong, nen, h * .96); }
    }
    if (hoi) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const a = zv2, b = zv, l = (b - a) / 2; vach(t, x + s * (cotX ? xs[xs.length - 1] - x : w / 2 - .2), a + l * (i + .5), l - .2, nen, h * .96, true); }
    mai(t, { x, y: nen + h + .12, z, w: w + 1.7, d: d + 1.5, cao: caoMai, chia, nhac, mau, nhe });
}
/** Vách chạy dọc trục z tại x, từ z0 tới z1, chừa các ô cửa nách cua (tâm z). rong/cao: ô cửa; song: cửa sổ chấn song thay ván đặc phía trên. */
function vachDoc(t, x, z0, z1, cua_, y, h, { rong = .42, cao = 1.02, nguong = .32, song = false } = {}) {
    let a = z0;
    const doan = (u, v) => {
        if (v - u < .08) return; const zc = (u + v) / 2, dai = v - u;
        if (!song) { vach(t, x, zc, dai, y, h, true); return; }
        t.them(hop(.1, .77, dai), GO, 6, { p: [x, y + .385, zc] }); t.them(hop(.16, .09, dai), GO_DAM, 6, { p: [x, y + .77, zc] }); t.them(hop(.18, .14, dai), GO_DAM, 6, { p: [x, y + h - .07, zc] });
        for (let q = u + .1; q < v - .05; q += .19) t.them(hop(.055, h - .8, .055), GO_BAC, 6, { p: [x, y + .77 + (h - .8) / 2, q] });
    };
    for (const zc of [...cua_].sort((p, q) => p - q)) {
        doan(a, zc - rong / 2 - .08); a = zc + rong / 2 + .08;
        const tren = y + nguong + cao;
        t.them(hop(.2, nguong, rong + .16), GO_DAM, 6, { p: [x, y + nguong / 2, zc] }); t.them(hop(.16, Math.max(.1, y + h - tren), rong + .16), GO_DAM, 6, { p: [x, tren + Math.max(.1, y + h - tren) / 2, zc] });
        for (const k of [-1, 1]) { t.them(hop(.15, cao, .08), GO_DAM, 6, { p: [x, y + nguong + cao / 2, zc + k * (rong / 2 + .04)] }); t.them(hop(rong / 2 - .02, cao - .02, .035), '#55351f', 6, { p: [x - Math.sign(x) * rong / 4, y + nguong + cao / 2, zc + k * (rong / 2 - .02)] }); }   // cánh mở vào trong
    }
    doan(a, z1);
}
/**
 * Toà có nóc chạy theo trục bắc nam (ống muống, Phụ Quốc): vách hai bên, mỗi bên có cửa nách ở các gian cuaGian (0 là gian phía Bắc),
 * ngoài vách là hiên rộng hien. cotTrong: cột cái cách tim nhà.
 */
function ongMuong(t, { z, w, d, h = 1.9, hCai = h + .55, caoMai = 1.4, nen = .3, cotTrong = w / 2 - 1.15, cuaGian = [], hien = 0, song = false, nhe }) {
    const W = w / 2 - .2, N = W + hien;
    t.them(hop((N + .3) * 2, nen, d), DA_DAM, 8, { p: [0, nen / 2, z] }); t.them(hop((N + .2) * 2, .04, d), GACH, 4, { p: [0, nen + .01, z] });
    const buocZ = (d - .5) / 3;
    for (let i = 0; i <= 3; i++) for (const s of [-1, 1]) { const cz = z - d / 2 + .25 + i * buocZ; cot(t, s * W, cz, h, .14, nen); cot(t, s * cotTrong, cz, hCai, .147, nen); if (hien) cot(t, s * N, cz, h - .18, .11, nen); }
    for (const s of [-1, 1]) {
        t.them(hop(.17, .16, d), GO_DAM, 6, { p: [s * W, nen + h + .06, z] });
        vachDoc(t, s * W, z - d / 2 + .25, z + d / 2 - .25, cuaGian.map(i => z - d / 2 + .25 + (i + .5) * buocZ), nen, h * .96, { song });
        if (hien) t.them(hop(.14, .13, d - .3), GO_DAM, 6, { p: [s * N, nen + h - .14, z] });
    }
    mai(xoay(t, PI / 2, 0, z), { y: nen + h + .06, w: d + .9, d: N * 2 + 1.1, cao: caoMai, chia: 0, nhac: .1, mau: NGOI_CU, kim: false, nhe });
}

/** Một dãy hành lang từ (x0,z0) tới (x1,z1): tường ván phía ngoài cao 1,85 m, hàng cột mở phía sân. trong = +1/-1 chọn bên mở; thong: gian để trống cho lối qua. */
function hanhLang(t, x0, z0, x1, z1, gian, trong, nhe, thong = []) {
    const dai = Math.hypot(x1 - x0, z1 - z0), goc = Math.atan2(-(z1 - z0), x1 - x0), q = xoay(t, goc, (x0 + x1) / 2, (z0 + z1) / 2), s = trong, ngang = 2.8, h = 1.65, nen = .18, van = 1.3;
    q.them(hop(dai + .1, nen, ngang), DA_DAM, 8, { p: [0, nen / 2, 0] }); q.them(hop(dai, .03, ngang - .3), GACH, 4, { p: [0, nen + .01, 0] });
    for (let i = 0; i <= gian; i++) { const a = -dai / 2 + .1 + i * (dai - .2) / gian; cot(q, a, s * (ngang / 2 - .25), h, .12, nen); cot(q, a, -s * (ngang / 2 - .25), h, .12, nen); q.them(ong([[a, h - .02, s * (ngang / 2 - .25)], [a, h + .16, s * (ngang / 2 + .18)]], .07, 4), GO, 6); }
    for (const b of [s, -s]) q.them(hop(dai, .15, .16), GO_DAM, 6, { p: [0, h + nen, b * (ngang / 2 - .25)] });
    // vì kèo để lộ (ảnh trong lòng hành lang): quá giang gối hai đầu cột, trụ trốn đỡ nóc, hai kẻ dốc, một thanh rường; xà nóc và xà giữa mái chạy dọc dãy
    const b0 = ngang / 2 - .25;
    for (let i = 0; i <= gian; i++) { const a = -dai / 2 + .1 + i * (dai - .2) / gian; q.them(hop(.13, .17, b0 * 2 + .2), GO, 6, { p: [a, h + nen + .07, 0] }); q.them(hop(.11, .68, .11), GO, 6, { p: [a, h + nen + .49, 0] }); q.them(hop(.09, .09, b0 * 1.1), GO, 6, { p: [a, h + nen + .45, 0] }); for (const b of [1, -1]) q.them(ong([[a, h + nen + .2, b * b0], [a, h + nen + .93, 0]], .065, 4), GO, 6); }
    for (const [z, y] of [[0, .95], [-b0 / 2, .58], [b0 / 2, .58]]) q.them(hop(dai, .1, .11), GO_DAM, 6, { p: [0, h + nen + y, z] });
    // ván bưng phía ngoài: chân xây gạch, ván dọc hẹp đã bạc màu, nẹp trên (ảnh VietnamPlus O10)
    const vanBac = (a, r) => { const z = -s * (ngang / 2 - .25), n = Math.max(2, Math.round(r / .25)), w = r / n; q.them(hop(r, .24, .11), '#9a5238', 4, { p: [a, nen + .12, z] }); for (let k = 0; k < n; k++) q.them(hop(w - .034, van - .24, .07), ['#8c7358', '#6c5843', '#7d654d'][(k * 5 + Math.round(a * 3) + 90) % 3], 6, { p: [a - r / 2 + (k + .5) * w, nen + .24 + (van - .24) / 2, z] }); q.them(hop(r, .09, .13), GO_DAM, 6, { p: [a, nen + van, z] }); };
    for (let i = 0; i < gian; i++) { const a = -dai / 2 + .1 + (i + .5) * (dai - .2) / gian, r = (dai - .2) / gian - .2; if (thong.includes(i)) { const cua = .92, c = (r - cua) / 2, zc = -s * (ngang / 2 - .25); for (const k of [-1, 1]) { vanBac(a + k * (cua + c) / 2, c); q.them(hop(.09, h - .08, .15), GO_DAM, 6, { p: [a + k * cua / 2, nen + (h - .08) / 2, zc] }); } q.them(hop(cua + .09, .1, .15), GO_DAM, 6, { p: [a, nen + 1.48, zc] }); q.them(hop(.06, 1.42, cua - .06), GO_BAC, 6, { p: [a - cua / 2 + .07, nen + .73, zc - s * (cua / 2 + .02)] }); continue; } vanBac(a, r); }
    mai(q, { y: h + .26, w: dai + .3, d: ngang + 1.15, cao: 1.05, chia: 0, nhac: .06, mau: NGOI_CU, kim: false, nhe });
}

/** Cắt một khối gộp lớn thành từng ô theo mặt bằng, chung đỉnh: phần sau lưng và ngoài khung hình thì card đồ hoạ bỏ qua. */
function chiaVung(o, rac) {
    const g = o.geometry, P = g.attributes.position.array, I = g.index.array, ds = new Map();
    for (let i = 0; i < I.length; i += 3) {
        const a = I[i] * 3, x = P[a], z = P[a + 2], k = (x < -8 ? 0 : x < 8 ? 1 : 2) * 4 + (z < -62 ? 0 : z < -26 ? 1 : z < 14 ? 2 : 3);
        let q = ds.get(k); if (!q) ds.set(k, q = []); q.push(I[i], I[i + 1], I[i + 2]);
    }
    g.computeBoundingSphere();
    for (const [k, q] of ds) {
        const h = new g.constructor(); for (const ten in g.attributes) h.setAttribute(ten, g.attributes[ten]);
        h.setIndex(new g.index.constructor(new I.constructor(q), 1));
        let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
        for (let i = 0; i < q.length; i++) { const a = q[i] * 3, x = P[a], y = P[a + 1], z = P[a + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
        h.boundingSphere = g.boundingSphere.clone(); h.boundingSphere.center.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); h.boundingSphere.radius = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + .2;
        const m = new o.constructor(h, o.material); m.matrixAutoUpdate = false; m.userData.bac = k % 4; if (o.userData.ngoaiRia) m.userData.ngoaiRia = true; o.parent.add(m); m.updateMatrix(); rac.push(h); // đứng yên, khỏi tính lại mỗi khung
    }
    o.parent.remove(o);
}

export function dungKeo({ goc, luoi, nhom, rac, nhe = false, nuoc }) {
    canhCot = nhe ? 6 : 8;
    let hat = 11; const r = () => (hat = (hat * 16807) % 2147483647) / 2147483647, chon = a => a[Math.floor(r() * a.length)];

    const la_ = [];   // hai cánh cửa giữa tam quan nội
    let doLe = null, doCat = null, anTam = null;   // đồ lễ bày ra ngày lễ, và lúc cất
    // Dựng từng khối rồi trả máy cho trình duyệt một nhịp, điện thoại yếu không đứng hình lúc mở chùa.
    let lan = 0, bien = null;
    const nghi = () => new Promise(r => setTimeout(r));
    const san = (async () => {
        // ---------- Đất, sân, lối đi ----------
        const dat = tho();
        const P = (x0, x1, z0, z1, y, c, k = 0) => dat.them(hop(x1 - x0, .1, z1 - z0), c, k, { p: [(x0 + x1) / 2, y - .05, (z0 + z1) / 2] });
        // cỏ nền, chừa đúng ba hồ
        const [hN, hD, hT] = HO, zBac = hD[2];
        P(-95, 95, -135, zBac, -.03, CO, 9); P(-95, 95, hD[3], hN[2], -.03, CO, 9); P(-95, 95, hN[3], 66, -.03, CO, 9);
        for (const [a, b] of [[-95, hT[0]], [hT[1], hD[0]], [hD[1], 95]]) P(a, b, zBac, hD[3], -.03, CO, 9);
        for (const [a, b] of [[-95, hN[0]], [hN[1], 95]]) P(a, b, hN[2], hN[3], -.03, CO, 9);
        // đường lát đá rộng 2,1 m vòng quanh hai đầu hồ trước, bến bậc đá giữa hồ
        P(-41.05, 41.05, 1.75, 3.25, .012, DA_, 8); P(-41.05, 41.05, 27.75, 29.25, .012, DA_, 8); for (const s of [-1, 1]) P(s < 0 ? -41.05 : 39.55, s < 0 ? -39.55 : 41.05, 3.25, 27.75, .012, DA_, 8);
        for (let i = 0; i < 4; i++) dat.them(hop(3.4, .1, .42), DA_, 8, { p: [0, .06 - i * .05, 3.9 + i * .36] });
        for (const s of [-1, 1]) dat.them(hop(.36, .42, 1.6), DA_DAM, 8, { p: [s * 1.95, .1, 4.5] });
        // sân cổng trong, sân cỏ trước chùa Ông Hộ (39,5 × 15,25 m) và sân gạch quanh
        P(-9, 9, -2.6, 1.75, .016, GACH, 4); P(-15.9, 15.9, -19.6, -13.7, .018, GACH, 4); P(-15.9, 15.9, -3.1, -2.6, .017, GACH, 4); for (const s of [-1, 1]) P(s < 0 ? -15.9 : 13.8, s < 0 ? -13.8 : 15.9, -13.7, -3.1, .018, GACH, 4);
        P(-13.8, 13.8, -13.7, -3.1, .02, CO_SAN, 9);
        for (const [w, d, x, z] of [[27.9, .22, 0, -13.7], [27.9, .22, 0, -3.1], [.22, 10.6, -13.8, -8.4], [.22, 10.6, 13.8, -8.4]]) dat.them(hop(w, .16, d), DA_, 8, { p: [x, .06, z] });
        // sân trong hai hành lang, lát gạch suốt từ chùa Ông Hộ tới gác chuông
        P(-14, 14, -79, -19.6, .01, GACH, 4);
        // phía sau gác chuông: sân, vườn tháp, lối xuống nhà Tổ
        for (const s of [-1, 1]) P(s < 0 ? -16 : 14, s < 0 ? -14 : 16, -79, -1, .014, GACH, 4);
        P(-16, 16, -82, -79, .014, GACH, 4); P(-1.3, 1.3, -96, -82, .016, GACH, 4); for (const s of [-1, 1]) P(s * 9 - .9, s * 9 + .9, -96, -82, .016, GACH, 4); P(-13.4, 13.4, -99.4, -94.6, .018, GACH, 4); P(-13, 13, -110, -99.4, .012, GACH, 4);
        // trước tam quan ngoại: sân đá, sân gạch dài ra đường, vườn ô bàn cờ hai bên
        P(-3.9, 3.9, 34.1, 41.2, .02, DA_, 8); P(-3.9, 3.9, 30, 34.1, .016, GACH, 4); P(-3.9, 3.9, 41.2, 56, .016, GACH, 4);
        for (const s of [-1, 1]) { for (const z of [33.6, 41, 48.4, 55.6]) P(s < 0 ? -27 : 5.4, s < 0 ? -5.4 : 27, z - .45, z + .45, .014, GACH, 4); for (const x of [5.4, 12.6, 19.8, 27]) P(s * x - .45, s * x + .45, 33.6, 55.6, .016, GACH, 4); }
        // đê và đường trước chùa; bãi xe phía Đông
        P(-95, 95, 58, 60, .5, '#6d8a43', 9); P(-95, 95, 60, 65, .55, '#55565a', 0); P(-95, 95, 65, 68, .3, '#6d8a43', 9);
        P(49, 78, -44, 44, .016, '#b9b4a8', 8);
        // bờ kè đá ba hồ
        for (const [x0, x1, z0, z1] of HO) for (const [w, d, x, z] of [[x1 - x0 + .5, .45, (x0 + x1) / 2, z0], [x1 - x0 + .5, .45, (x0 + x1) / 2, z1], [.45, z1 - z0, x0, (z0 + z1) / 2], [.45, z1 - z0, x1, (z0 + z1) / 2]]) dat.them(hop(w, .42, d), DA_DAM, 8, { p: [x, -.08, z] });
        // bóng ngả về phía tây bắc dưới mái và tán
        for (const [x0, x1, z0, z1] of [[-10.6, 8.4, -28.2, -27.4], [-7.6, 6, -55.6, -54.9], [-5.6, 2.6, -79.4, -78.6]]) P(x0, x1, z0, z1, .022, '#6a3c2c', 4);
        luoi(dat).renderOrder = 1; // nền vẽ sau nhà để card đồ hoạ bỏ qua phần bị che
        for (const [x0, x1, z0, z1] of HO) { const g = new T.PlaneGeometry(x1 - x0 - .3, z1 - z0 - .3); g.rotateX(-PI / 2); const o = new T.Mesh(g, nuoc); o.position.set((x0 + x1) / 2, -.06, (z0 + z1) / 2); o.frustumCulled = false; goc.add(o); rac.push(g); }

        // ---------- Tam quan ngoại: ba gian hai chái, bốn mặt để trống, bốn trụ biểu ----------
        const nha = tho();
        {
            // 13,1 × 7,66 m, cao 6,25 m; lòng nhà hai chái 1,4 m và ba gian 2,8 m; bốn trụ biểu cao 2,7 - 3,8 - 3,8 - 2,7 m
            nha.them(hop(9.2, .3, 5.7), DA_DAM, 8, { p: [0, .15, 31.4] }); nha.them(hop(8.9, .04, 5.4), GACH, 4, { p: [0, .31, 31.4] });
            for (let i = 0; i < 2; i++) nha.them(hop(3.4, .13, .3), DA_, 8, { p: [0, .065 + (1 - i) * .12, 34.3 + i * .28] });
            for (const x of [-3.92, -2.94, -.98, .98, 2.94, 3.92]) for (const z of [29.4, 30.65, 32.15, 33.4]) { const giua = z > 30 && z < 33 && Math.abs(x) < 3.5; cot(nha, x, z, giua ? 2.4 : 1.82, giua ? .15 : .13, .3); }
            for (const z of [29.4, 33.4]) nha.them(hop(8.1, .16, .16), GO_DAM, 6, { p: [0, 2.18, z] });
            for (const z of [30.65, 32.15]) nha.them(hop(6, .18, .18), GO_DAM, 6, { p: [0, 2.74, z] });
            mai(nha, { y: 2.3, z: 31.4, w: 10.2, d: 6.6, cao: 2, chia: .6, nhac: .6, nhe });
            for (const [x, h] of [[-1.5, 1.5], [1.5, 1.5], [-3.5, .74], [3.5, .74]]) {
                nha.them(hop(.56, .2, .56), DA_DAM, 8, { p: [x, .1, 39.6] }); nha.them(hop(.36, h, .36), DA_, 8, { p: [x, .2 + h / 2, 39.6] });
                nha.them(hop(.52, .12, .52), DA_DAM, 8, { p: [x, h + .24, 39.6] }); nha.them(hop(.34, .36, .34), DA_, 8, { p: [x, h + .48, 39.6] }); nha.them(hop(.5, .1, .5), DA_DAM, 8, { p: [x, h + .7, 39.6] }); nha.them(tien([[0, 0], [.17, .06], [.2, .18], [.08, .32], [0, .42]], 8), DA_, 8, { p: [x, h + .74, 39.6] });
            }
        }
        await nghi();
        // ---------- Tam quan nội: cửa giữa chạm rồng đóng; hai cổng đá nhỏ và tường hoa thấp hai bên ----------
        {
            // 11,6 × 5,4 m; ba gian 3,2 - 3,4 - 3,2 m; cửa giữa 2,47 × 2,25 m, hai cánh
            nha.them(hop(8.1, .28, 4), DA_DAM, 8, { p: [0, .14, 0] });
            const xs = [-3.43, -1.19, 1.19, 3.43];
            for (const x of xs) { cot(nha, x, 1.6, 1.9, .14, .26); cot(nha, x, 0, 2.6, .17, .26); cot(nha, x, -1.6, 1.9, .14, .26); }
            for (const z of [-1.6, 1.6]) nha.them(hop(7.1, .17, .18), GO_DAM, 6, { p: [0, 2.2, z] });
            nha.them(hop(7.1, .2, .3), GO_DAM, 6, { p: [0, 2.38, 0] });
            // khung cửa giữa và ván bưng phía trên
            for (const s of [-1, 1]) nha.them(hop(.14, 1.62, .18), GO_DAM, 6, { p: [s * .96, 1.07, 0] });
            nha.them(hop(2.16, .14, .2), GO_DAM, 6, { p: [0, 1.92, 0] }); nha.them(hop(2.1, .32, .07), GO, 6, { p: [0, 2.13, 0] });
            // cánh cửa giữa: nền chạm nổi, đôi rồng chầu mặt nguyệt giản lược; hai cánh mở được trong ngày hội
            const K = .76;   // hoa văn thu theo bề ngang cánh
            for (const s of [-1, 1]) {
                const g = nhom(t => {
                    const X = x => x * K - s * .92;
                    t.them(hop(.82, 1.54, .12), '#7d6450', 6, { p: [X(s * .57), 1.07, .02] }); t.them(hop(.9, 1.62, .05), GO_DAM, 6, { p: [X(s * .58), 1.09, -.05] });
                    for (const k of [1, -1]) {
                        t.them(ong(cung(20, u => [X(s * (.14 + .78 * u)), .6 + .92 * u + .16 * Math.sin(u * PI * 3), .02 + k * .09]), u => .045 - .026 * u, 5), '#9a8064', 6);
                        t.them(cau(8), '#9a8064', 6, { p: [X(s * .22), .64, .02 + k * .1], s: [.09, .085, .05] });
                        for (const [a, b] of [[.3, 1.46], [.72, .68], [.45, 1.1], [.86, 1.0], [.2, 1.18]]) t.them(ong(cung(8, u => [X(s * a + Math.cos(u * 5) * .1 * (1 - u)), b + Math.sin(u * 5) * .09 * (1 - u), .02 + k * .08]), .019, 4), '#8d735a', 6);
                    }
                    if (s > 0) for (const k of [1, -1]) t.them(cau(12), '#a08a6a', 6, { p: [X(0), 1.64, k * .1], s: [.14, .14, .05] });
                });
                g.position.x = s * .92; la_.push([g, s]);
                vach(nha, s * 2.31, 0, 2.06, .28, 1.9);
            }
            mai(nha, { y: 2.3, z: 0, w: 8.9, d: 5.4, cao: 1.75, chia: .6, nhac: .55, nhe });
            for (const s of [-1, 1]) {
                // cổng đá nhỏ: hai trụ, vòm, hai tầng mũ
                const gx = s * 16; for (const k of [-1, 1]) { nha.them(hop(.46, 1.9, .6), VOI, 8, { p: [gx + k * .8, .95, 0] }); nha.them(hop(.58, .18, .72), DA_, 8, { p: [gx + k * .8, .09, 0] }); }
                nha.them(ong(cung(12, u => { const a = u * PI; return [gx - Math.cos(a) * .62, 1.5 + Math.sin(a) * .42, 0]; }), .15, 5), VOI, 8);
                nha.them(hop(2.12, .36, .62), VOI, 8, { p: [gx, 2.12, 0] }); nha.them(hop(.9, .2, .66), '#5a574e', 0, { p: [gx, 2.12, 0] });
                mai(nha, { x: gx, y: 2.3, w: 2.6, d: 1.15, cao: .34, chia: .5, nhac: .3, mau: '#8a8478', kim: false, nhe: true });
                nha.them(hop(1.0, .5, .42), VOI, 8, { p: [gx, 2.82, 0] });
                mai(nha, { x: gx, y: 3.04, w: 1.5, d: .84, cao: .34, chia: .5, nhac: .26, mau: '#8a8478', kim: false, nhe: true });
                nha.them(tien([[0, 0], [.14, .06], [.17, .16], [.05, .34], [0, .4]], 8), DA_, 8, { p: [gx, 3.42, 0] });
                // tường hoa thấp (1,1 m) từ tam quan ra tới cổng đá và quá cổng một đoạn
                for (const [a, b] of [[3.6, 14.95], [17.05, 20.4]]) { nha.them(hop(b - a, .13, .28), DA_, 8, { p: [s * (a + b) / 2, .705, 0] }); nha.them(hop(b - a, .18, .34), DA_DAM, 8, { p: [s * (a + b) / 2, .09, 0] }); for (let x = a + .12; x < b; x += nhe ? .52 : .36) nha.them(hop(.13, .5, .16), DA_, 8, { p: [s * x, .39, 0] }); }
            }
        }
        await nghi();
        // ---------- Chùa Phật: chùa Ông Hộ bảy gian, ống muống ba gian, điện Phật ba gian ----------
        // Chùa Ông Hộ: 7 gian × 3,5 m, sâu 11 m, cao 7 m. Năm bộ cửa ở năm gian giữa, bộ chính giữa mở.
        // Sang ống muống: bộ cửa giữa phía sau thường đóng (6 cánh), đi bằng hai cửa bên (2 cánh).
        toa(nha, {
            z: -23.4, w: 17.15, d: 7.7, gian: 7, h: 2.03, hCai: 2.94, caoMai: 2.55, hien: 2.5, nen: .22, chia: .52, nhac: .6, r: .175, rCai: .18, nhe,
            cotX: [0, 1, 2, 3, 4, 5, 6, 7].map(i => -8.575 + i * 2.45),
            truocVe: (a, b, z, thu) => { const cx = (a + b) / 2; if (thu < 1 || thu > 5) { vach(nha, cx, z, b - a, .22, 2); return; } boCua(nha, cx, z, 1.72, .22, 1.5, { mo: thu === 3 }); quanhCua(nha, a, b, z, cx, 1.72, .22, 2, 1.5, .32); },
            sauVe: (a, b, z, thu) => {
                const giua = (a + b) / 2;
                if (thu === 3) { boCua(nha, 0, z, 1.86, .22, 1.25); quanhCua(nha, a, b, z, 0, 1.86, .22, 2, 1.25, .32); }
                else if (thu === 2 || thu === 4) { const cx = Math.sign(giua) * 1.75; boCua(nha, cx, z, .68, .22, 1.25, { la: 2, mo: true }); quanhCua(nha, a, b, z, cx, .68, .22, 2, 1.25, .32); }
                else vach(nha, giua, z, b - a, .22, 2);
            }
        });
        // Ống muống 7 × 9 m, vách gỗ, mỗi bên hai cửa nách ra vườn (gian 1 và 3), có hiên hẹp
        ongMuong(nha, { z: -30.4, w: 4.8, d: 6.3, h: 1.54, hCai: 2.22, nen: .22, cotTrong: 1.05, cuaGian: [0, 2], hien: .7, nhe });
        // bàn thờ gian giữa ống muống: bệ gỗ sơn son thếp cũ đỡ khám Cửu Long (xuan-den-bay.js đặt khám lên mặt bệ, y 1,02):
        // chân quỳ, thân thắt, diềm cánh sen dưới mặt bệ; lưng có vách sơn sẫm để đi vòng ra sau không nhìn vào lưng khám (chưa có ảnh lưng)
        { const Z = -30.4, SON_C = '#6e130f', SON_S = '#3d0907', VANG_C = '#8c682a', vien = (w, h, d, y, m = VANG_C, k = 2, z = Z) => nha.them(hop(w, h, d), m, k, { p: [0, y, z] });
          vien(.86, .07, .66, .255, SON_S, 1); vien(.8, .03, .6, .305); vien(.68, .5, .5, .57, SON_C, 1); vien(.72, .025, .54, .335); vien(.72, .025, .54, .815);
          vien(.78, .09, .6, .87, SON_S, 1); vien(.86, .035, .66, .935); vien(.82, .04, .62, .975, SON_C, 1); vien(.84, .012, .64, 1.0);
          for (const s of [-1, 1]) for (const dz of [-.29, .29]) nha.them(hop(.1, .12, .07), SON_S, 1, { p: [s * .37, .25, Z + dz] });
          // cánh sen quanh diềm bệ, xen hai sắc thếp
          for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) { nha.them(cau(6), i % 2 ? VANG_C : '#6f4c1c', 2, { p: [i * .057, .872, Z + s * .305], s: [.03, .045, .012] }); }
          for (let i = -4; i <= 4; i++) for (const s of [-1, 1]) nha.them(cau(6), i % 2 ? VANG_C : '#6f4c1c', 2, { p: [s * .395, .872, Z + i * .063], s: [.012, .045, .033] });
          // ô chạm mặt trước: khung thếp, giữa là hoa sen nổi
          vien(.46, .32, .01, .57, SON_S, 1, Z + .252); for (const y of [.41, .73]) vien(.48, .016, .016, y, VANG_C, 2, Z + .255);
          for (const x of [-.232, .232]) nha.them(hop(.016, .33, .016), VANG_C, 2, { p: [x, .57, Z + .255] });
          for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; nha.them(cau(6), VANG_C, 2, { p: [Math.cos(a) * .055, .57 + Math.sin(a) * .055, Z + .262], s: [.028, .028, .008] }); } nha.them(cau(8), '#a8842f', 2, { p: [0, .57, Z + .266], s: [.028, .028, .012] });
          // vách lưng sơn sẫm viền thếp; kỷ thấp phía trước đặt bát hương đồng
          vien(.46, .58, .04, 1.31, '#2a0605', 1, -30.62); vien(.52, .04, .055, 1.62, VANG_C, 2, -30.62); for (const x of [-.245, .245]) nha.them(hop(.03, .6, .055), VANG_C, 2, { p: [x, 1.31, -30.62] });
          vien(.46, .3, .2, .37, SON_S, 1, -29.99); vien(.54, .035, .26, .54, SON_C, 1, -29.99); vien(.55, .012, .27, .56, VANG_C, 2, -29.99); }
        nha.them(tien([[0, 0], [.065, .01], [.105, .1], [.085, .115], [0, .11]], 12), '#8a6a34', 2, { p: [0, .566, -29.99] });
        for (const k of [-1, 0, 1]) { nha.them(ong([[k * .025, .66, -29.99], [k * .045, .9, -29.99]], .005, 4), '#6a1e14', 1); nha.them(cau(5), '#e87a2a', 3, { p: [k * .045, .905, -29.99], s: [.009, .012, .009] }); }   // ba nén hương
        // Điện Phật (Tam bảo) 9 × 6,9 m, mặt trước thông sang ống muống, hai hiên bên 1,2 m
        toa(nha, { z: -35.8, w: 6.3, d: 4.8, gian: 3, h: 1.8, hCai: 2.65, caoMai: 2.15, nen: .22, truoc: false, mau: NGOI_CU, nhe, cotX: [-3.15, -1.05, 1.05, 3.15] });
        for (const s of [-1, 1]) { for (const z of [-33.65, -35.1, -36.55, -38]) cot(nha, s * 3.99, z, 1.62, .11, .22); nha.them(hop(.14, .13, 4.5), GO_DAM, 6, { p: [s * 3.99, 1.86, -35.8] }); nha.them(hop(1.05, .22, 5.1), DA_DAM, 8, { p: [s * 3.75, .11, -35.8] }); }
        for (const x of [-3.15, -1.05, 1.05, 3.15]) cot(nha, x, -38.51, 1.62, .11, .22);   // hiên sau Tam bảo 0,8 m
        nha.them(hop(6.6, .22, .66), DA_DAM, 8, { p: [0, .11, -38.38] }); nha.them(hop(6.5, .13, .14), GO_DAM, 6, { p: [0, 1.86, -38.51] });
        // cổng gỗ Đông, Tây giữa chùa Ông Hộ và đầu hành lang
        for (const s of [-1, 1]) { const gx = s * 9.9; for (const k of [-.75, .75]) for (const z of [-21, -20.2]) cot(nha, gx + k, z, 1.7, .11); nha.them(hop(1.8, .16, .16), GO_DAM, 6, { p: [gx, 1.86, -20.6] }); for (const k of [-.5, .5]) nha.them(hop(.4, 1.6, .08), '#55351f', 6, { p: [gx + k, .85, -21] }); mai(nha, { x: gx, y: 1.9, z: -20.6, w: 2.2, d: 1.9, cao: .85, chia: 0, nhac: .05, mau: NGOI_CU, kim: false, nhe: true }); }
        await nghi();
        // ---------- Đền Thánh: Giá Roi, Thiêu Hương (5 gian 3,4 - 3,4 - 3,2 - 3,4 - 3,4 m), Phụ Quốc, Thượng Điện ----------
        const GIAN_DEN = [-5.88, -3.5, -1.12, 1.12, 3.5, 5.88];
        toa(nha, { z: -45.6, w: 13.3, d: 6.8, gian: 5, h: 1.9, hCai: 2.7, caoMai: 2.5, truoc: false, sau: false, hoi: false, chia: 0, nhac: .16, mau: NGOI_CU, nhe, cotX: GIAN_DEN });
        // Thiêu Hương: hiên trước rộng 1,75 m cho đôi ngựa thờ; ba bộ cửa 2,5 × 1,88 m ở ba gian giữa, mở
        toa(nha, { z: -52.2, w: 13.3, d: 5.3, gian: 5, h: 2.0, hCai: 2.95, caoMai: 2.2, hien: 1.23, sau: false, hoi: false, nhac: .6, r: .155, nhe, cotX: GIAN_DEN,
            truocVe: (a, b, z, thu) => { const cx = (a + b) / 2; if (thu < 1 || thu > 3) { vach(nha, cx, z, b - a, .3, 1.92); return; } boCua(nha, cx, z, 1.75, .3, 1.32, { mo: true, nguong: .12, thong: thu === 2 }); quanhCua(nha, a, b, z, cx, 1.75, .3, 1.92, 1.32, .12, thu === 2); } });   // gian giữa để thoáng phía trên cho thấy trọn án công đồng
        // Phụ Quốc: vách chấn song cao 1,1 m, mỗi bên một cửa nách ở gian đầu, hiên 1 m
        ongMuong(nha, { z: -58.1, w: 4.8, d: 6.53, h: 2.0, hCai: 2.82, caoMai: 1.75, cotTrong: 1.1, cuaGian: [2], hien: .7, song: true, nhe });
        toa(nha, { z: -64.4, w: 7, d: 6, gian: 3, h: 2.0, hCai: 2.9, caoMai: 2.6, cuaGiua: 3, nhac: .6, nen: .49, mau: NGOI_CU, nhe });   // Thượng Điện: nền cao 0,7 m, cửa đóng
        // Giá Roi: nhang án, lư hương, giá chiêng hai đầu, đại tự và câu đối (đồ bày quanh năm)
        // án tạm bằng khối: xuan-den-bay.js ẩn đi khi đồ thờ đã nặn tải xong (mất mạng thì vẫn còn án)
        anTam = nhom(t => { t.them(hop(1.7, .8, .6), '#8f150f', 1, { p: [0, .7, -46.6] }); t.them(hop(1.9, .1, .7), '#f0b448', 2, { p: [0, 1.14, -46.6] }); t.them(tien([[0, 1.18], [.14, 1.2], [.22, 1.38], [0, 1.44]], 10), '#b9883a', 2, { p: [0, 0, -46.6] });
            t.them(hop(1.0, .9, 1.0), '#8f150f', 1, { p: [0, .75, -52.4] }); });
        for (const s of [-1, 1]) { nha.them(cau(10), '#c89a30', 2, { p: [s * 4.4, 1.3, -46.4], s: [.4, .4, .08] }); for (const d of [-.5, .5]) nha.them(ong([[s * 4.4 + d, .3, -46.4], [s * 4.4 + d, 1.9, -46.4]], .04, 4), '#6a2a14', 1); nha.them(ong([[s * 4.4 - .5, 1.9, -46.4], [s * 4.4 + .5, 1.9, -46.4]], .04, 4), '#6a2a14', 1); }
        for (const x of [-1.34, 1.34, -3.6, 3.6]) nha.them(hop(.17, 1.4, .04), '#8f150f', 1, { p: [x, 1.35, -42.66] });
        // Hai bộ bát bửu là đồ lễ: ngày lễ bày hai bên nhang án Giá Roi, ngày thường cất trên giá ở hai gian đầu Thiêu Hương
        const batBuu = (t, x, z, y0, cao) => { t.them(ong([[x, y0, z], [x, cao, z]], .028, 4), '#8f150f', 1); t.them(cau(8), '#f0b448', 2, { p: [x, cao + .12, z], s: [.13, .17, .05] }); };
        doLe = nhom(t => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) batBuu(t, s * (1.5 + i * .4), -46.8, .3, 2.0); });
        doCat = nhom(t => { for (const s of [-1, 1]) { const x = s * 4.7; for (let i = 0; i < 4; i++) batBuu(t, x + (i - 1.5) * .25, -54.2, .3, 1.75); for (const y of [.55, 1.35]) t.them(hop(1.15, .07, .12), '#6a2a14', 1, { p: [x, y, -54.2] }); for (const d of [-.56, .56]) t.them(hop(.08, 1.1, .3), '#6a2a14', 1, { p: [x + d, .85, -54.2] }); } });
        doLe.visible = false;
        // Phụ Quốc: hai vườn nhỏ, mỗi bên một bể nước 5,5 × 3,8 m
        for (const s of [-1, 1]) { nha.them(hop(3.85, .5, 2.66), DA_, 8, { p: [s * 5.25, .25, -58.1] }); nha.them(hop(3.45, .04, 2.26), '#27505a', 1, { p: [s * 5.25, .51, -58.1] }); }

        // ---------- Gác chuông: ba tầng, mười hai mái đao; tầng một treo khánh đá, các tầng trên treo chuông ----------
        {
            const GZ = -75.5; // chừa sân giữa Thượng Điện và gác chuông như trong ảnh chụp
            nha.them(hop(6.6, .4, 6.9), DA_, 8, { p: [0, .2, GZ] }); nha.them(hop(6.9, .16, 7.2), DA_DAM, 8, { p: [0, .08, GZ] }); for (let i = 0; i < 2; i++) nha.them(hop(1.4, .13, .3), DA_, 8, { p: [0, .07 + (1 - i) * .13, GZ + 3.6 + i * .27] });
            for (const x of [-1.08, 1.08]) for (const z of [-1.12, 1.12]) nha.them(tien([[0, 0], [.46, 0], [.4, .18], [.3, .3], [0, .3]], 12), DA_, 8, { p: [x, .4, GZ + z] });
            const BO_GAC = '#554a40', BO_GAC_V = '#93897a', GO_XAM = '#5c4738', GO_XAM_DAM = '#3a2b21', NGOI_GAC = '#6c3524';   // gỗ lim bạc nắng ngả nâu, ngói loang rêu sẫm (ảnh hiện trạng)
            // con tiện: thân tiện phình thắt như ảnh, chỉ thay cho các thanh lan can
            const conTien = (x, y, z, cao, r = .045) => nha.them(tien([[r * .7, 0], [r, cao * .2], [r * .45, cao * .42], [r * 1.1, cao * .64], [r * .5, cao * .86], [r * .7, cao]], nhe ? 4 : 6), GO_BAC, 6, { p: [x, y, z] });
            const quanh = (nuaX, nuaZ, y, cao, buoc, lan, cacMat = [-nuaZ, nuaZ]) => {
                const thanh = (x, z) => lan ? conTien(x, y, z, cao) : nha.them(hop(.08, cao, .08), GO_BAC, 6, { p: [x, y + cao / 2, z] });
                for (let x = -nuaX; x <= nuaX + .01; x += nuaX * 2 / Math.round(nuaX * 2 / buoc)) for (const z of cacMat) thanh(x, GZ + z);
                for (let z = -nuaZ; z <= nuaZ + .01; z += nuaZ * 2 / Math.round(nuaZ * 2 / buoc)) for (const s of [-nuaX, nuaX]) thanh(s, GZ + z);
                if (lan) for (const yy of [y, y + cao]) { for (const z of cacMat) nha.them(hop(nuaX * 2 + .1, .09, .1), GO_DAM, 6, { p: [0, yy, GZ + z] }); for (const s of [-nuaX, nuaX]) nha.them(hop(.1, .09, nuaZ * 2 + .1), GO_DAM, 6, { p: [s, yy, GZ] }); }
            };
            for (const [x, z] of [[-2.9, -3.05], [-1, -3.05], [1, -3.05], [2.9, -3.05], [-2.9, 3.05], [-1, 3.05], [1, 3.05], [2.9, 3.05], [-2.9, -1.05], [-2.9, 1.05], [2.9, -1.05], [2.9, 1.05]]) cot(nha, x, GZ + z, 1.8, .16, .4);
            for (const x of [-1.08, 1.08]) for (const z of [-1.12, 1.12]) cot(nha, x, GZ + z, 6.09, .228, .4); // bốn cột cái suốt ba tầng
            // tầng một: lan can cao 1,25 m, mặt Nam chừa ba lối vào rộng 1,3 m
            quanh(2.86, 3.0, .52, .87, .24, true, [-3]);
            for (const [a, b] of [[-2.86, -2.4], [-1.5, -.46], [.46, 1.5], [2.4, 2.86]]) { for (const yy of [.52, 1.39]) nha.them(hop(b - a, .09, .1), GO_DAM, 6, { p: [(a + b) / 2, yy, GZ + 3] }); for (let x = a + .06; x < b; x += .22) conTien(x, .52, GZ + 3, .87, .055); }
            for (const [x, r_] of [[-1.95, 1.72], [0, 1.82], [1.95, 1.72]]) vach(nha, x, GZ - 3.05, r_, .4, 1.8, false, false);
            /** Tầng dui gỗ xếp chồng (con sơn) đỡ mái: mỗi lớp vươn ra xa hơn lớp dưới. */
            const dui = (nuaX, nuaZ, y, lop) => { for (let k = 0; k < lop; k++) { const a = nuaX + k * .3, b = nuaZ + k * .3, yy = y + k * .17; for (const z of [-b, b]) nha.them(hop(a * 2, .08, .1), GO_XAM, 6, { p: [0, yy, GZ + z] }); for (const s of [-a, a]) nha.them(hop(.1, .08, b * 2), GO_XAM, 6, { p: [s, yy, GZ] }); for (let i = -6; i <= 6; i++) { for (const s of [-1, 1]) { nha.them(hop(.09, .15, .42), GO_XAM_DAM, 6, { p: [i * a / 6.2, yy + .09, GZ + s * (b - .05)] }); nha.them(hop(.42, .15, .09), GO_XAM_DAM, 6, { p: [s * (a - .05), yy + .09, GZ + i * b / 6.2] }); } } } };
            /** Cột gỗ ở bốn góc và giữa mỗi mặt của một tầng gác. */
            const cotGac = (nua, y0, y1) => { for (const x of [-nua, 0, nua]) for (const z of [-nua, 0, nua]) if (x || z) nha.them(ong([[x, y0, GZ + z], [x, y1, GZ + z]], .12, 6), GO_XAM, 6); };
            // Sàn tầng hai cao 3,92 m (5,7 × 5,9 m), tầng ba 6,46 m (3,6 × 3,8 m), thượng lương khoảng 11,5 m
            // Mái đua vừa phải và đặt cao theo ảnh chụp, để thấy rõ diềm, lan can, cột và các lớp đấu củng giữa ba tầng mái.
            dui(2.9, 3.05, 1.74, 3);
            mai(nha, { y: 2.25, z: GZ, w: 9.3, d: 9.5, cao: .82, chia: .999, nhac: .5, kim: false, nhe, day: true, mau: NGOI_GAC, voi: BO_GAC_V, noc: BO_GAC });
            // tầng hai: ván cổ mái, diềm chạm, lan can, cột, đấu củng, mái
            for (const s of [-1, 1]) { nha.them(hop(3.9, .46, .06), GO_DAM, 6, { p: [0, 2.72, GZ + s * 2.0] }); nha.them(hop(.06, .46, 4.06), GO_DAM, 6, { p: [s * 1.95, 2.72, GZ] }); }
            nha.them(hop(3.98, .16, 4.13), GO_DAM, 6, { p: [0, 3.14, GZ] }); for (const s of [-1, 1]) { nha.them(hop(4.04, .3, .08), GO_XAM, 6, { p: [0, 3.0, GZ + s * 2.08] }); nha.them(hop(.08, .3, 4.2), GO_XAM, 6, { p: [s * 2.02, 3.0, GZ] }); }
            // dải chạm nổi dưới lan can tầng hai: từng ô hoa lá xen gờ
            for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) { nha.them(cau(6), GO_BAC, 6, { p: [i * .31, 3.0, GZ + s * 2.13], s: [.11, .1, .03] }); nha.them(cau(6), GO_BAC, 6, { p: [s * 2.07, 3.0, GZ + i * .32], s: [.03, .1, .11] }); }
            quanh(1.93, 2.0, 3.22, .52, .17, true); cotGac(1.7, 3.2, 5.0); quanh(1.6, 1.66, 3.8, .55, .34, false); dui(1.72, 1.77, 4.4, 4);
            mai(nha, { y: 5.08, z: GZ, w: 6.8, d: 7.0, cao: .6, chia: .999, nhac: .45, kim: false, nhe, day: true, mau: NGOI_GAC, voi: BO_GAC_V, noc: BO_GAC });
            // tầng ba và mái trên cùng (nóc chạy Bắc Nam nên đầu hồi tam giác ngó ra sân)
            nha.them(hop(2.5, .14, 2.65), GO_DAM, 6, { p: [0, 4.92, GZ] }); cotGac(1.08, 4.95, 6.85); quanh(1.22, 1.3, 5.4, .36, .16, true); quanh(1.0, 1.06, 5.8, .36, .3, false); dui(1.1, 1.16, 6.12, 4);
            nha.them(hop(2.41, .1, 2.5), GO_DAM, 6, { p: [0, 6.12, GZ] });   // sàn thượng lương, khuất trong mái trên cùng
            mai(xoay(nha, PI / 2, 0, GZ), { y: 6.86, w: 5.9, d: 5.7, cao: 1.38, chia: .34, nhac: .45, nhe, day: true, mau: NGOI_GAC, voi: BO_GAC_V, noc: BO_GAC });
            // khánh đá tầng một, chuông lớn tầng hai, chuông nhỏ tầng trên
            nha.them(ong([[-.85, 2.0, GZ + 1.35], [.85, 2.0, GZ + 1.35]], .06, 5), GO_DAM, 6); nha.them(tien([[0, 0], [.42, .02], [.3, .27], [.07, .42], [0, .42]], 12), '#b3ada0', 8, { p: [0, 1.28, GZ + 1.35], s: [1, 1, .14] }); for (const x of [-.16, .16]) nha.them(ong([[x, 1.64, GZ + 1.35], [x, 2.0, GZ + 1.35]], .012, 3), '#3a2a1a', 0);
            nha.them(tien([[.35, 0], [.31, .08], [.3, .3], [.27, .74], [.2, 1.1], [.07, 1.26], [0, 1.26]], 14), DONG, 1, { p: [0, 3.24, GZ + 1.3] }); // chuông lớn đúc 1698, tầng hai: cao 1,8 m
            nha.them(tien([[.245, 0], [.215, .06], [.203, .2], [.18, .52], [.12, .79], [0, .854]], 12), DONG, 1, { p: [0, 5.06, GZ + .75] }); // chuông tầng ba: cao 1,22 m
            nha.them(tien([[.165, 0], [.145, .05], [.14, .15], [.12, .4], [.07, .58], [0, .63]], 10), DONG, 1, { p: [0, 6.22, GZ] }); // chuông trên cùng: cao 0,9 m
            // thang gỗ lên tầng và hai bảng chữ xanh ở tầng trệt
            for (const d of [-.3, .3]) nha.them(ong([[-1.6 + d, .4, GZ + .6], [-1.6 + d, 3.14, GZ - 1.6]], .055, 4), GO, 6); for (let i = 1; i < 10; i++) nha.them(hop(.66, .06, .2), GO_BAC, 6, { p: [-1.6, .4 + i * .274, GZ + .6 - i * .22] });
            for (const x of [-.7, 1.9]) { nha.them(hop(.62, .5, .06), '#1c4a9a', 0, { p: [x, 1.25, GZ + 2.4] }); for (const d of [-.22, .22]) nha.them(hop(.05, .65, .05), GO_DAM, 6, { p: [x + d, .72, GZ + 2.4] }); }
        }
        await nghi();
        // ---------- Hai hành lang: 28 gian thẳng 2,75 m, một gian nối phía trước, 4 gian ngoặt vào hai bên gác chuông ----------
        // Mỗi dãy hai cửa sau ra hai hồ (chuakeo.com.vn); nguồn không ghi ở gian nào: đặt ở gian 5 và 19 tính từ phía Bắc.
        for (const s of [-1, 1]) { const x = s * 12.35; hanhLang(nha, x, -77.1, x, -23.2, 28, s, nhe, [4, 18]); hanhLang(nha, x, -23.2, x, -20.9, 1, s, nhe); hanhLang(nha, s * 3.65, -75.7, s * 11.35, -75.7, 4, s, nhe); }
        // ---------- Phía sau: nhà Tổ giữa, nhà Mẫu bên Đông, nhà Tứ Ân bên Tây ----------
        for (const s of [-1, 1]) toa(xoay(nha, -s * PI / 2, s * 16.4, -89.5), { z: 0, w: 15, d: 4.6, gian: 7, h: 1.75, hCai: 2.4, caoMai: 1.7, chia: 0, nhac: .08, cuaGiua: 3, mau: NGOI_CU, nhe });
        toa(nha, { z: -103, w: 17, d: 6, gian: 7, h: 1.85, hCai: 2.6, caoMai: 2.4, cuaGiua: 5, nhe });
        chiaVung(luoi(nha), rac); lan++;

        await nghi();
        // ---------- Đồ ngoài sân: lư hương công đồng, cột đèn đồng, bia, ghế, tháp, cờ ----------
        const do_ = tho();
        {
            // lư hương đồng ba chân giữa hai cột đèn đồng, trước chùa Ông Hộ
            const z = -17.4, tuLu = do_.moc();
            do_.them(tru(.86, .8, .16, 20), DA_, 8, { p: [0, 0, z] });
            for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2; do_.them(ong([[Math.sin(a) * .42, .62, z + Math.cos(a) * .42], [Math.sin(a) * .56, .36, z + Math.cos(a) * .56], [Math.sin(a) * .5, .16, z + Math.cos(a) * .5]], u => .12 - .05 * u, 6), DONG, 1); }
            do_.them(tien([[0, .46], [.34, .5], [.6, .72], [.64, .98], [.52, 1.14], [.56, 1.2], [.6, 1.3], [.48, 1.3], [0, 1.22]], 18), DONG, 1, { p: [0, 0, z] });
            for (const s of [-1, 1]) do_.them(ong([[s * .55, 1.0, z], [s * .86, 1.14, z], [s * .82, 1.4, z], [s * .6, 1.5, z], [s * .62, 1.3, z]], .055, 6), DONG, 1);
            for (let i = 0; i < 26; i++) { const x = (r() - .5) * .7, dz = (r() - .5) * .6, cao = 1.62 + r() * .3; do_.them(ong([[x, 1.26, z + dz], [x * 1.2, cao, z + dz * 1.2]], .009, 3), '#8a2a14', 0); do_.them(cau(4), '#c9c2b4', 0, { p: [x * 1.2, cao + .01, z + dz * 1.2], s: [.015, .025, .015] }); }
            for (const s of [-1, 1]) { const x = s * 1.9; do_.them(tien([[0, 0], [.34, 0], [.3, .14], [.14, .24], [.1, .92], [.17, 1.0], [.1, 1.06], [0, 1.06]], 12), DONG, 1, { p: [x, 0, z] }); do_.them(cau(10), DONG, 1, { p: [x, 1.24, z], s: [.22, .2, .22] }); do_.them(cau(6), '#1c140a', 0, { p: [x, 1.24, z], s: [.17, .11, .23] }); for (const [y, k] of [[1.46, 1], [1.78, .74]]) { do_.them(tien([[0, 0], [.4 * k, 0], [.3 * k, .07], [.09 * k, .17], [0, .19]], 8), DONG, 1, { p: [x, y, z] }); do_.them(tru(.07, .07, .14, 6), DONG, 1, { p: [x, y + .17 * k, z] }); } do_.them(tien([[0, 0], [.09, .06], [.07, .14], [0, .26]], 8), DONG, 1, { p: [x, 2.02, z] }); }
            do_.thu(tuLu, 0, z, .74);   // miệng lư ngang ngực người, đúng như ảnh chụp trước chùa Hộ
            // hai bia đá dưới hiên, có hàng lan can gỗ
            for (const s of [-1, 1]) { const x = s * 7.4; do_.them(hop(1.1, .16, .5), DA_DAM, 8, { p: [x, .4, -20.3] }); do_.them(hop(.78, 1.16, .16), DA_, 8, { p: [x, 1.06, -20.3] }); do_.them(cau(10), DA_, 8, { p: [x, 1.64, -20.3], s: [.39, .17, .08] }); for (let k = -3; k <= 3; k++) do_.them(hop(.05, .55, .05), GO, 6, { p: [x + k * .22, .58, -19.8] }); do_.them(hop(1.44, .06, .08), GO_DAM, 6, { p: [x, .86, -19.8] }); }
            // ghế đá trắng quanh sân
            for (const s of [-1, 1]) for (const [x, zz] of [[13.2, -6], [13.2, -12], [10.65, -36.4]]) { do_.them(hop(.42, .09, 1.4), VOI, 0, { p: [s * x, .46, zz] }); for (const d of [-.5, .5]) do_.them(hop(.34, .42, .16), VOI, 0, { p: [s * x, .21, zz + d] }); do_.them(hop(.07, .36, 1.4), VOI, 0, { p: [s * (x + .24), .72, zz] }); }
        }
        // vườn tháp sau gác chuông
        const thap = (x, z, ti) => {
            let y = 0, w = 1.5 * ti; do_.them(hop(w + .6, .22, w + .6), DA_DAM, 8, { p: [x, .11, z] }); y = .22;
            for (let i = 0; i < 3; i++) { const h = (i ? .68 : 1.05) * ti; do_.them(hop(w, h, w), i % 2 ? '#8f7a66' : '#9a846e', 8, { p: [x, y + h / 2, z] }); do_.them(hop(w * .32, h * .52, .04), '#33261c', 0, { p: [x, y + h * .46, z + w / 2] }); y += h; do_.them(hop(w + .34, .11, w + .34), '#6a5a4a', 8, { p: [x, y + .05, z] }); for (const a of [-1, 1]) for (const b of [-1, 1]) do_.them(ong([[x + a * (w / 2 + .12), y + .08, z + b * (w / 2 + .12)], [x + a * (w / 2 + .24), y + .3 * ti, z + b * (w / 2 + .24)]], u => .06 - .04 * u, 4), '#6a5a4a', 8); y += .11; w *= .76; }
            do_.them(tien([[0, 0], [w * .5, .06], [w * .58, .2 * ti], [w * .22, .42 * ti], [0, .62 * ti]], 10), '#8f7a66', 8, { p: [x, y, z] });
        };
        for (const [x, z, ti] of [[-4.4, -86.5, 1.05], [4.4, -86.5, 1.2], [-6.6, -91.6, .85], [5.8, -92, .9]]) thap(x, z, ti);
        // hai cột cờ trước tam quan nội: cờ Phật giáo phía Tây, cờ Tổ quốc phía Đông (theo ảnh chụp trên cao)
        for (const s of [-1, 1]) {
            const x = s * 9.6, cao = 12.5, cz = 1.1; do_.them(tru(.7, .6, .3, 12), DA_, 8, { p: [x, 0, cz] }); do_.them(ong([[x, .3, cz], [x, cao, cz]], u => .11 - .06 * u, 7), '#8a3a20', 6); do_.them(cau(8), '#f0c050', 2, { p: [x, cao + .1, cz], s: [.11, .15, .11] });
            if (s < 0) ['#2456b8', '#f2c40c', '#d8241c', '#f4f0e6', '#f08a1c'].forEach((c, i) => do_.them(hop(.3, 1.35, .02), c, 7, { p: [x + .2 + i * .3, cao - .75, cz] }));
            else { do_.them(hop(1.9, 1.3, .02), '#d5201a', 7, { p: [x + 1.05, cao - .73, cz] }); for (const mz of [cz + .025, cz - .025]) for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, q = (g, rr) => [x + 1.05 + Math.sin(g) * rr, cao - .73 + Math.cos(g) * rr, mz]; do_.them({ p: [...q(a, .44), ...q(a + PI / 5, .17), ...q(a - PI / 5, .17), x + 1.05, cao - .73, mz], n: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], i: [0, 1, 3, 2, 0, 3] }, '#ffd81c', 7); } }
        }
        luoi(do_); lan++;

        await nghi();
        // ---------- Cây ----------
        const cay = tho();
        const la = (x, y, z, rx, ry, c) => cay.them(cau(nhe ? 5 : 6), c, 7, { p: [x, y, z], s: [rx, ry, rx] });
        /** Cây bàng, cây xanh tán rộng ven hồ. */
        const bang = (x, z, to, mauLa = ['#3a6a2a', '#4a7c30', '#568a36', '#2e5a26']) => {
            cay.them(ong([[x, 0, z], [x + to * .06, to * .8, z - to * .04], [x, to * 1.5, z]], u => to * (.17 - .09 * u), 6), '#5a4432', 6);
            for (let i = 0; i < 3; i++) { const a = r() * PI * 2; cay.them(ong([[x, to * .9, z], [x + Math.cos(a) * to * .5, to * 1.45, z + Math.sin(a) * to * .5], [x + Math.cos(a) * to * .95, to * 1.7, z + Math.sin(a) * to * .95]], u => to * (.07 - .05 * u), 4), '#5a4432', 6); }
            for (let i = 0; i < (nhe ? 7 : 12); i++) { const a = r() * PI * 2, d = Math.sqrt(r()) * to * 1.15; la(x + Math.cos(a) * d, to * (1.55 + r() * .65), z + Math.sin(a) * d, to * (.42 + r() * .26), to * (.26 + r() * .16), chon(mauLa)); }
        };
        /** Cây đại (hoa sứ): cành mập, đầu tháng Giêng đã rụng lá, chỉ còn ít nụ. */
        const dai = (x, z, to) => {
            const canh = (a, y, ra, cao, ro) => { const c = [x + Math.cos(a) * ra, y + cao, z + Math.sin(a) * ra]; return c; };
            cay.them(ong([[x, 0, z], [x + .08 * to, .6 * to, z + .04 * to], [x, 1.0 * to, z]], u => to * (.19 - .06 * u), 7), '#8d8272', 6);
            for (let i = 0; i < 4; i++) {
                const a = i * 1.62 + r(), m = canh(a, .9 * to, .5 * to, .45 * to), d = canh(a + .25, 1.35 * to, .95 * to, .42 * to);
                cay.them(ong([[x, .95 * to, z], m, d], u => to * (.11 - .055 * u), 5), '#958a7a', 6);
                for (let k = 0; k < (nhe ? 2 : 3); k++) { const b = a + (k - 1) * .8, n = [d[0] + Math.cos(b) * .34 * to, d[1] + (.22 + r() * .25) * to, d[2] + Math.sin(b) * .34 * to]; cay.them(ong([d, n], u => to * (.055 - .02 * u), 4), '#9d9282', 6); cay.them(cau(4), r() < .3 ? '#f4ecd2' : '#6a7a42', 7, { p: n, s: [.07 * to, .07 * to, .07 * to] }); }
            }
        };
        /** Vườn cây đại có lan can đá thấp bao quanh. */
        const vuonDai = (x, z, w, d) => {
            cay.them(hop(w, .1, d), '#6a5a3a', 9, { p: [x, .05, z] });
            for (const [a, b, px, pz] of [[w, .14, x, z - d / 2], [w, .14, x, z + d / 2], [.14, d, x - w / 2, z], [.14, d, x + w / 2, z]]) { cay.them(hop(a, .09, b), DA_, 8, { p: [px, .6, pz] }); cay.them(hop(a, .14, b), DA_DAM, 8, { p: [px, .07, pz] }); }
            for (let a = -w / 2; a <= w / 2 + .01; a += w / Math.round(w / .42)) for (const b of [-d / 2, d / 2]) cay.them(hop(.1, .46, .1), DA_, 8, { p: [x + a, .34, z + b] });
            for (let b = -d / 2; b <= d / 2 + .01; b += d / Math.round(d / .42)) for (const a of [-w / 2, w / 2]) cay.them(hop(.1, .46, .1), DA_, 8, { p: [x + a, .34, z + b] });
        };
        for (const s of [-1, 1]) {
            vuonDai(s * 5.4, -32.9, 2.3, 10.8); dai(s * 5.4, -29.4, 1.5); dai(s * 5.4, -35.4, 1.3);   // vườn đại 3,25 × 15,45 m
            dai(s * 10.5, -39.6, 1.2); dai(s * 10.6, -70.2, 1.5); la(s * 7.6, .42, -58.1, .34, .3, '#3e6a2e');
        }
        /** Bụi cắt tròn. */
        const bui = (x, z, to = .42) => { cay.them(cau(8), '#3f6c30', 7, { p: [x, to * .92, z], s: [to, to * .86, to] }); cay.them(tru(.07, .07, to * .4, 5), '#4a3626', 6, { p: [x, 0, z] }); };
        for (const s of [-1, 1]) for (const x of [2.6, 5.5, 8.4, 11.3]) bui(s * x, -13.2, .64);
        for (const s of [-1, 1]) for (const x of [5.8, 12.4, 18.8, 25.2, 31.6, 38]) bui(s * x, 4.15, .72);
        const cau_ = (x, z, h) => { cay.them(ong([[x, 0, z], [x + .08, h * .5, z], [x + .02, h, z]], .075, 5), '#9a9484', 6); cay.them(ong([[x + .02, h, z], [x + .02, h + .5, z]], .1, 5), '#5a8a3a', 0); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + x + z, cx = Math.cos(a), cz = Math.sin(a), len = i % 2 ? 1.05 : 1.3; cay.them(mat((u, j) => { const d = len * j, w = .24 * Math.sin(PI * (j * .88 + .08)), y = h + .45 + (i % 2 ? 1.05 : .75) * j - (i % 2 ? .75 : .95) * j * j - Math.abs(u) * w * .6; return [x + cx * d - cz * u * w, y, z + cz * d + cx * u * w]; }, 2, 4), i % 2 ? '#4a8a30' : '#3a7228', 7); } };   // tàu lá bản dẹt rủ hai mép
        for (const s of [-1, 1]) { for (const z of [-4.2, -6.9, -9.6, -12.3]) cau_(s * 13.15, z, 4.5 + r() * .8); for (const x of [6.2, 9.7]) cau_(s * x, -3.75, 4.5 + r() * .8); for (const x of [4, 7, 10]) cau_(s * x, -12.35, 4.5 + r() * .8); }
        for (const s of [-1, 1]) { bang(s * 7.2, -2.4, 1.45); bang(s * 11.9, -.9, 1.5); }
        // hàng rào cây cắt thấp quanh sân cỏ (ảnh Nhân Dân U4)
        for (const [w, d, x, z] of [[27.1, .3, 0, -3.42], [27.1, .3, 0, -13.42], [.3, 9.7, -13.52, -8.42], [.3, 9.7, 13.52, -8.42]]) cay.them(hop(w, .3, d), '#456f2c', 7, { p: [x, .17, z] });
        // hàng cây trên dải bờ hẹp giữa hành lang và hai hồ bên
        for (const s of [-1, 1]) for (let z = -7; z > -66; z -= 5.4) bang(s * (15.4 + r() * .35), z + r() * 1.4, 1.25 + r() * .45);
        // đa cổ thụ bên cổng ngoài, có rễ phụ
        for (const [x, z, to] of [[-8.6, 32, 3.3], [9.6, 37.5, 2.5]]) { bang(x, z, to, ['#2c5424', '#37662a', '#457532']); for (let i = 0; i < 9; i++) { const a = r() * PI * 2, d = (.3 + r() * .65) * to; cay.them(ong([[x + Math.cos(a) * d, to * 1.5, z + Math.sin(a) * d], [x + Math.cos(a) * d * .9, 0, z + Math.sin(a) * d * .9]], .035, 3), '#6a5a46', 6); } }
        // vườn trước cổng, bờ hồ hai đầu, sau chùa
        for (const s of [-1, 1]) {
            for (const x of [9, 16.2, 23.4]) for (const z of [37.3, 44.7, 52]) if (!(s * x > 7 && s * x < 13 && z < 40) && !(s < 0 && x < 10 && z < 40)) bang(s * x, z, .85 + r() * .6);
            for (let z = 29; z > -104; z -= 8.5) bang(s * (46.6 + r() * 1.5), z + r() * 3, 2 + r() * .8);
            for (let x = 24; x < 44; x += 6.4) bang(s * x, -85 - r() * 3, 1.8 + r() * .6);
            for (let i = 0; i < 5; i++) { const x = s * (3 + r() * 5), z = -80.5 - r() * 3; bui(x, z, .36 + r() * .2); }
            bang(s * 12.2, -82.8, 1.3); cau_(s * 7.2, -98.4, 5.4); cau_(s * 11.6, -98, 6);
        }
        for (let x = -36; x <= 36; x += 5.6) bang(x + r() * 2, -113 - r() * 6, 2.2 + r());
        chiaVung(luoi(cay), rac); lan++;

        await nghi();
        // ---------- Xung quanh: xóm phía Tây, dãy quán mái đỏ bên bãi xe phía Đông ----------
        const xom = tho();
        for (let i = 0; i < (nhe ? 12 : 22); i++) { const x = -53 - r() * 22, z = -70 + r() * 110, w = 4 + r() * 3, d = 3 + r() * 2, h = 1.8 + r() * 1.8; xom.them(hop(w, h, d), chon(['#d8d0c0', '#c8b49a', '#b8c4c0', '#e0d4b0']), 0, { p: [x, h / 2, z] }); mai(xom, { x, y: h, z, w: w + .6, d: d + .6, cao: 1.1, chia: 0, nhac: 0, mau: chon(['#a8402a', '#8a3a2a', '#3a6a8a']), kim: false, nhe: true }); }
        for (let i = 0; i < 9; i++) { const z = -38 + i * 9.4; for (const x of [49.6, 53.4]) for (const dz of [-3.6, 3.6]) xom.them(ong([[x, 0, z + dz], [x, 2, z + dz]], .08, 4), '#6a6a66', 0); mai(xoay(xom, PI / 2, 51.5, z), { y: 2, w: 8.4, d: 5, cao: .9, chia: 0, nhac: 0, mau: '#b8382a', kim: false, nhe: true }); }
        const rung = luoi(xom); rung.userData.ngoaiRia = true; chiaVung(rung, rac);   // chia vùng để xóm ngoài tầm mắt khỏi vẽ

        bien = bienTen({ goc, luoi, rac }); lan++;
    })();
    let mo = 0;
    /** sang: làm tối biển về đêm; cua: mở (true) hay đóng hai cánh cửa giữa tam quan nội. */
    // khuat(true): khách đang ở trong chùa Phật, cất xóm ngoài rìa và dãy nhà phía Bắc (sau đền Thánh, vách và mái che hết)
    return { san, khuat(an) { for (const o of goc.children) if (o.userData.bac === 0 || o.userData.ngoaiRia) o.visible = !an; }, anTam: () => anTam, lan: () => lan, sang: k => bien?.sang(k), le(bat) { if (doLe) { doLe.visible = bat; doCat.visible = !bat; } }, cua(m) { mo += ((m ? 1 : 0) - mo) * .08; for (const [g, s] of la_) g.rotation.y = -s * 1.45 * mo; } };
}

/** Biển chữ: ba biển thật của chùa (đỏ, xanh) và các biển chỉ đường kiểu gỗ. Gộp chung một ảnh, một lệnh vẽ. */
function bienTen({ goc, luoi, rac }) {
    // [chữ dòng 1, dòng 2, x, y (tâm biển), z, hướng, rộng, kiểu, có cọc]
    const BIEN = [
        ['CHÙA KEO', 'Thần Quang tự', 5.2, 1.5, 42.6, 0, 2.3, 'go', 1],
        ['Đường quanh hồ', '← Tam quan nội →', -4.6, 1.5, 29.6, 0, 2.3, 'go', 1],
        ['← Lối vào', 'Tam quan nội', 14.4, 1.5, 3.9, -.25, 2.1, 'go', 1],
        ['Lối vào →', 'Tam quan nội', -14.4, 1.5, 3.9, .25, 2.1, 'go', 1],
        ['CHÙA ÔNG HỘ', 'Điện thờ Phật ↑', 8.8, 1.5, -3.6, 0, 2.2, 'go', 1],
        ['QUÝ KHÁCH VUI LÒNG THẮP HƯƠNG', 'Ở LƯ CÔNG ĐỒNG NGOÀI SÂN', -3.9, 1.25, -17.9, 0, 2.6, 'do', 1],
        ['ĐỀN THÁNH ↑', 'Gác chuông · Nhà Tổ', 10.8, 1.55, -26.5, -PI / 2, 1.8, 'go', 0],
        ['NƠI SẮP LỄ', '', -10.8, 1.35, -29, PI / 2, 1.5, 'do', 0],
        ['ĐỀN THÁNH', 'Thiền sư Không Lộ', 7.4, 1.5, -38.6, 0, 1.9, 'go', 1],
        ['GÁC CHUÔNG ↑', 'Nhà Tổ, Phủ Mẫu', 7.5, 1.5, -57.5, 0, 1.8, 'go', 1],
        ['NHÀ TỔ - PHỦ MẪU', 'NHÀ TỨ ÂN', 1.9, 1.5, -71.2, 0, 1.6, 'xanh', 0],
        ['LỐI XUỐNG', 'NHÀ TỔ, NHÀ MẪU', 12.6, 1.3, -79.6, 0, 1.8, 'do', 1],
        ['NHÀ TỔ', '← Tứ Ân · Phủ Mẫu →', 4.6, 1.5, -95.4, 0, 2.2, 'go', 1]
    ];
    // biển cắm cọc ngoài lối đi: hạ và thu cho vừa tầm người, khỏi che cả màn khi máy đi ngang
    for (const b of BIEN) if (b[8]) { b[3] *= .7; b[6] *= .76; }
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d'), O = [512, 128];
    const KIEU = { go: ['#f3e4c0', '#5a2a14', '#4a1408'], do: ['#b3160f', '#f6d060', '#fff1c0'], xanh: ['#1c4a9a', '#dfe8ff', '#ffffff'] };
    BIEN.forEach(([a, b, , , , , , kieu], i) => {
        const x = i % 2 * O[0], y = Math.floor(i / 2) * O[1], [nen, vien, chu] = KIEU[kieu];
        c.fillStyle = vien; c.fillRect(x, y, O[0], O[1]); c.fillStyle = nen; c.fillRect(x + 7, y + 7, O[0] - 14, O[1] - 14); c.fillStyle = chu; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 52px "Be Vietnam Pro",sans-serif'; c.fillText(a, x + O[0] / 2, y + (b ? 44 : 66), O[0] - 30); if (b) { c.font = '700 40px "Be Vietnam Pro",sans-serif'; c.fillText(b, x + O[0] / 2, y + 94, O[0] - 30); }
    });
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const P = [], U = [], I = [], cocT = tho();
    BIEN.forEach(([, , x, y, z, h, w, , coc], i) => {
        const cao = w / 4, cx = Math.cos(h), sx = Math.sin(h), u0 = i % 2 * .5, v1 = 1 - Math.floor(i / 2) / 8, v0 = v1 - 1 / 8, o = P.length / 3, dx = cx * w / 2, dz = -sx * w / 2, nx = sx * .06, nz = cx * .06;
        P.push(x - dx + nx, y - cao / 2, z - dz + nz, x + dx + nx, y - cao / 2, z + dz + nz, x + dx + nx, y + cao / 2, z + dz + nz, x - dx + nx, y + cao / 2, z - dz + nz); U.push(u0, v0, u0 + .5, v0, u0 + .5, v1, u0, v1); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        cocT.them(hop(w + .08, cao + .08, .08), '#4a2a18', 6, { p: [x, y, z], r: [0, h, 0] });
        if (coc) for (const k of [-.36, .36]) cocT.them(hop(.09, y, .09), '#4a2a18', 6, { p: [x + cx * w * k, y / 2, z - sx * w * k] });
    });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I);
    const m = new T.MeshBasicMaterial({ map: tex }), o = new T.Mesh(g, m); o.frustumCulled = false; goc.add(o); rac.push(g, m, tex); luoi(cocT);
    return { sang: k => m.color.setScalar(1 - .6 * k) };
}
