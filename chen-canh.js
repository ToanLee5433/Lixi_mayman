// Cảnh 3D của Chen Chợ Tết: cả phiên chợ dựng bằng code (không tải mô hình), vẽ bằng three.js (giấy phép MIT).
// Trục: y lên, người xem đứng phía +z. Nút bấm của từng ô là HTML đặt đè đúng chỗ sạp (chen.js hỏi vị trí qua o(i)).
import * as T from './three.js?v=188';

const PI = Math.PI, TAU = PI * 2;
const kep = (v, a, b) => Math.max(a, Math.min(b, v));
const em = (dt, k) => 1 - Math.exp(-dt * k);
const ngau = (a, b) => a + Math.random() * (b - a);
const nhun = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const COT = 2.25; // khoảng cách giữa hai ô
const CO_BIEN = 1.56; // bề ngang biển hàng
const NGUOI = { // theo bộ hình họ hàng của trang
    ba: { toc: '#e9e4de', ao: '#7b2fa8', quan: '#2b1540', non: 'khan' }, bac: { toc: '#d8d8d4', ao: '#1f56b8', quan: '#1c2333', non: 'xep' },
    chu: { toc: '#24140e', ao: '#0f8a55', quan: '#22302a', non: 'mu' }, co: { toc: '#2b140c', ao: '#ff5f90', quan: '#3a2030', non: 'la' },
    ti: { toc: '#22130d', ao: '#f4a51c', quan: '#31406a', non: 'chom' }, na: { toc: '#2a130b', ao: '#e23a34', quan: '#4a2230', non: 'bui' },
    hai: { toc: '#1d1512', ao: '#e5661a', quan: '#24324a', non: 'mu' }, tu: { toc: '#20110c', ao: '#12979c', quan: '#173438', non: 'la' }
};
const BAT = { hoa: '#e8337c', qua: '#13924a', banh: '#c9780f', tap: '#d81f1b' }; // màu viền ô theo loại hàng
const MAT_O = '#fff3d6'; // mặt ô màu kem, nổi hẳn trên nền gạch tối
// Trời theo giờ chợ: nền, nắng, độ nắng, trời hắt, đất hắt, độ hắt, đèn sáng cỡ nào
const GIO = [
    ['#f2a27a', '#ffe0b8', 1.9, '#ffe9d6', '#8a3a2a', 1.35, .12],
    ['#e8b46a', '#fff1d0', 2.2, '#fff6e2', '#8a4a2a', 1.35, 0],
    ['#c95a46', '#ffb56a', 2.1, '#ffd2a8', '#6a2a2a', 1.2, .35],
    ['#2a1446', '#d4dcff', 1.6, '#cfc4ff', '#7a4038', 1.9, .9],
    ['#0e0826', '#d0d6ff', 1.55, '#c4b8ff', '#6e3438', 1.85, 1]
];

// ---------- Hình khối ----------
function khoi(pos, nor, idx) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    g.setIndex(idx); return g;
}
/** Tiện tròn: đường viền [bán kính, cao] từ dưới lên. */
function xoay(vien, n = 20) {
    const P = vien.length, pos = [], nor = [], idx = [];
    const phap = vien.map((_, i) => { const a = vien[Math.max(0, i - 1)], b = vien[Math.min(P - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
    for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < P; i++) { const [r, y] = vien[i]; pos.push(r * s, y, r * c); nor.push(phap[i][0] * s, phap[i][1], phap[i][0] * c); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < P - 1; i++) { const a = j * P + i, b = a + P; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    return khoi(pos, nor, idx);
}
/** Ống đi qua các điểm; r là số hoặc hàm theo 0..1. */
function ong(diem, r, n = 6) {
    const P = diem.map(p => new T.Vector3(...p)), pos = [], nor = [], idx = [];
    let nn = null;
    for (let i = 0; i < P.length; i++) {
        const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
        nn ||= Math.abs(t.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
        nn = nn.sub(t.clone().multiplyScalar(nn.dot(t))).normalize();
        const bi = t.clone().cross(nn), rr = typeof r === 'function' ? r(i / (P.length - 1)) : r;
        for (let j = 0; j <= n; j++) { const a = j / n * TAU, v = nn.clone().multiplyScalar(Math.cos(a)).add(bi.clone().multiplyScalar(Math.sin(a))); nor.push(v.x, v.y, v.z); pos.push(P[i].x + v.x * rr, P[i].y + v.y * rr, P[i].z + v.z * rr); }
    }
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    return khoi(pos, nor, idx);
}
/** Hộp bo cạnh. Cùng cỡ thì dùng lại, cả chợ có hàng trăm hộp giống nhau. */
const hopKho = new Map();
function hop(w, h, d, r = .05) {
    const khoa = w + ',' + h + ',' + d + ',' + r;
    let g = hopKho.get(khoa);
    if (!g) hopKho.set(khoa, g = hopMoi(w, h, d, r));
    return g;
}
function hopMoi(w, h, d, r) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const pos = [], nor = [], idx = [], nua = [w / 2, h / 2, d / 2], nac = a => [-a, -a + r, a - r, a];
    for (let k = 0; k < 3; k++) for (const dau of [1, -1]) {
        const u = (k + 1) % 3, v = (k + 2) % 3, U = nac(nua[u]), V = nac(nua[v]), goc = pos.length / 3, m = V.length;
        for (const a of U) for (const b of V) {
            const p = [0, 0, 0]; p[k] = dau * nua[k]; p[u] = a; p[v] = b;
            const c = p.map((x, i) => kep(x, -nua[i] + r, nua[i] - r)), e = p.map((x, i) => x - c[i]), l = Math.hypot(...e) || 1;
            pos.push(...c.map((x, i) => x + e[i] / l * r)); nor.push(...e.map(x => x / l));
        }
        for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = goc + i * m + j, b = a + m; dau > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    return khoi(pos, nor, idx);
}
/** Mái hai dốc (lăng trụ tam giác), dài theo x. */
function mai(w, h, d) {
    const x = w / 2, z = d / 2, pos = [], nor = [], idx = [];
    const mat = (ds, n) => { const g = pos.length / 3; ds.forEach(p => { pos.push(...p); nor.push(...n); }); for (let i = 1; i < ds.length - 1; i++) idx.push(g, g + i, g + i + 1); };
    const l = Math.hypot(h, z);
    mat([[-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0]], [0, z / l, h / l]);
    mat([[x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, h, 0]], [0, z / l, -h / l]);
    mat([[x, 0, z], [x, 0, -z], [x, h, 0]], [1, 0, 0]);
    mat([[-x, 0, -z], [-x, 0, z], [-x, h, 0]], [-1, 0, 0]);
    return khoi(pos, nor, idx);
}
// Quả cầu có ba cỡ mặt: bông hoa, hạt nhỏ li ti thì ít mặt, khối to mới cần tròn kỹ
const CAU = [new T.SphereGeometry(1, 6, 4), new T.SphereGeometry(1, 9, 6), new T.SphereGeometry(1, 14, 10)], CAU_MIN = new T.SphereGeometry(1, 22, 16), TRU = new T.CylinderGeometry(1, 1, 1, 14), NON = new T.CylinderGeometry(0, 1, 1, 14);

let cauBot = 0;
/** Gom nhiều khối thành một lưới tô màu theo đỉnh: cả dãy sạp chỉ tốn vài lượt vẽ. */
function Gom() {
    const cha = new T.Object3D(), o = new T.Object3D(), mt = new T.Matrix4(), mr = new T.Matrix4(), q = new T.Quaternion(), mau = new T.Color(), p = [], n = [], c = [], idx = [];
    const g = {
        tai(x = 0, y = 0, z = 0, ry = 0, s = 1) { cha.position.set(x, y, z); cha.rotation.set(0, ry, 0); cha.scale.setScalar(s); cha.updateMatrix(); return g; },
        them(geo, color, at = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0]) {
            o.position.set(...at); o.rotation.set(...rot); o.scale.set(...(typeof s === 'number' ? [s, s, s] : s)); o.updateMatrix();
            // Tính thẳng bằng số: hàm này chạy cho hàng chục nghìn đỉnh, tạo vectơ cho từng đỉnh thì máy yếu khựng cả giây.
            const P = geo.attributes.position.array, N = geo.attributes.normal.array, goc = p.length / 3, sx = o.scale.x || 1, sy = o.scale.y || 1, sz = o.scale.z || 1;
            const M = mt.multiplyMatrices(cha.matrix, o.matrix).elements, R = mr.makeRotationFromQuaternion(q.multiplyQuaternions(cha.quaternion, o.quaternion)).elements; mau.set(color);
            for (let i = 0; i < P.length; i += 3) {
                const x = P[i], y = P[i + 1], z = P[i + 2], a = N[i] / sx, b = N[i + 1] / sy, e = N[i + 2] / sz, l = Math.sqrt(a * a + b * b + e * e) || 1;
                p.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]);
                n.push((R[0] * a + R[4] * b + R[8] * e) / l, (R[1] * a + R[5] * b + R[9] * e) / l, (R[2] * a + R[6] * b + R[10] * e) / l);
                c.push(mau.r, mau.g, mau.b);
            }
            const I = geo.index.array; for (let i = 0; i < I.length; i++) idx.push(goc + I[i]);
            return g;
        },
        hop(w, h, d, color, at, rot, r) { return g.them(hop(w, h, d, r), color, at, 1, rot); },
        cau(r, color, at, s = [1, 1, 1]) { const to = r * Math.max(...s), muc = to < .1 ? 0 : to < .24 ? 1 : 2; return g.them(CAU[Math.max(0, muc - cauBot)], color, at, [r * s[0], r * s[1], r * s[2]]); },
        tru(r, h, color, at, rot) { return g.them(TRU, color, at, [r, h, r], rot); },
        non(r, h, color, at, rot) { return g.them(NON, color, at, [r, h, r], rot); },
        get trong() { return !p.length; },
        luoi(chat, { bong = true, nhan = true } = {}) {
            const geo = new T.BufferGeometry();
            geo.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); geo.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(c), 3));
            geo.setIndex(idx); const m = new T.Mesh(geo, chat); m.castShadow = bong; m.receiveShadow = nhan; return m;
        }
    };
    return g.tai();
}

/** Tranh vẽ lên canvas làm vân. */
function tranh(w, h, ve) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ve(x, w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData.lai = () => { x.clearRect(0, 0, w, h); ve(x, w, h); t.needsUpdate = true; }; return t;
}

export function dungCho(canvas, { nhe = false, calm = false, nha, o: CAC_O, ke: KE, mauGhe = ['#ff4d3d', '#ffc02e', '#22c58a', '#4f8dff'], doi = () => {} } = {}) {
    const SO_O = CAC_O.length, RONG = Math.max(...CAC_O.map(o => o.x)) + 1, CAO = Math.max(...CAC_O.map(o => o.y)) + 1, GX = (RONG - 1) / 2, GY = (CAO - 1) / 2;
    const may = new T.WebGLRenderer({ canvas, antialias: !nhe, powerPreference: 'high-performance' });
    may.outputColorSpace = T.SRGBColorSpace; may.toneMapping = T.NeutralToneMapping; may.toneMappingExposure = 1.02;
    if (!nhe) { may.shadowMap.enabled = true; may.shadowMap.autoUpdate = false; } // bóng nướng một lần, khỏi tốn máy
    may.debug.checkShaderErrors = /^(localhost|127\.)/.test(location.hostname) && !/khongkiem/.test(location.search); // hỏi lỗi bắt trang đợi card đồ hoạ; chỉ cần lúc viết mã
    const canh = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 1, 400);
    canh.fog = new T.Fog('#f2a27a', 120, 260);
    const troi = new T.HemisphereLight('#ffe9d6', '#8a3a2a', 1.35), nang = new T.DirectionalLight('#ffe0b8', 1.9);
    nang.position.set(-11, 25, 14); canh.add(troi, nang, nang.target);
    if (!nhe) { nang.castShadow = true; nang.shadow.mapSize.set(2048, 2048); const s = nang.shadow.camera; s.left = s.bottom = -19; s.right = s.top = 19; s.near = 2; s.far = 70; s.updateProjectionMatrix(); nang.shadow.bias = -.0006; nang.shadow.normalBias = .03; }

    cauBot = nhe ? 1 : 0; // máy yếu thì quả cầu bớt một bậc
    const chat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 });
    const bong = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .55 });
    const sang = new T.MeshBasicMaterial({ vertexColors: true }); // đèn lồng, ô cửa: tự sáng
    const vet = tranh(64, 64, c => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const hinhTron = tranh(64, 64, c => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(20,4,6,.55)'); g.addColorStop(1, 'rgba(20,4,6,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    function quang(cha, x, y, z, mau, co, o = .5, cong = true) { const m = new T.Sprite(new T.SpriteMaterial({ map: vet, color: mau, transparent: true, opacity: o, depthWrite: false, fog: false, ...(cong ? { blending: T.AdditiveBlending } : {}) })); m.position.set(x, y, z); m.scale.setScalar(co); cha.add(m); return m; }
    const bienKho = new Map();
    function bienHang(url, vien) { // đĩa nền kem viền màu, hình to ở giữa: nhìn một cái là biết ô bán gì
        const khoa = url + vien; let t = bienKho.get(khoa);
        if (!t) {
            const img = new Image();
            t = tranh(256, 256, c => {
                c.fillStyle = 'rgba(30,6,6,.35)'; c.beginPath(); c.arc(128, 136, 118, 0, TAU); c.fill();
                c.fillStyle = MAT_O; c.beginPath(); c.arc(128, 126, 112, 0, TAU); c.fill();
                c.strokeStyle = vien; c.lineWidth = 20; c.stroke();
                if (img.complete && img.naturalWidth) { const k = Math.min(178 / img.naturalWidth, 178 / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; c.drawImage(img, 128 - w / 2, 126 - h / 2, w, h); }
            });
            img.onload = () => { t.userData.lai(); ban = true; }; img.src = url; bienKho.set(khoa, t);
        }
        return t;
    }
    const tam = (url, co, vien) => { const s = new T.Sprite(new T.SpriteMaterial({ map: bienHang(url, vien), transparent: true, depthWrite: false, fog: false, toneMapped: false })); s.scale.setScalar(co); return s; };
    function chu(noi, { w = 256, h = 96, nen = '#b80d15', mau = '#ffdf7a', co = 56, vien = '#ffd25a' } = {}) {
        const t = tranh(w, h, c => { c.fillStyle = nen; c.beginPath(); c.roundRect(3, 3, w - 6, h - 6, 14); c.fill(); c.strokeStyle = vien; c.lineWidth = 6; c.stroke(); c.fillStyle = mau; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${co}px Phudu, "Be Vietnam Pro", sans-serif`; c.fillText(noi, w / 2, h / 2 + 3, w - 24); });
        document.fonts?.load(`900 ${co}px Phudu`).then(() => { t.userData.lai(); ban = true; }).catch(() => {});
        return t;
    }

    // ==================== DỰNG CHỢ ====================
    let ngang = null, the = null, bienO = {}, sap = [], dong = [], denQuang = [], khoi_ = [], ban = true;
    // Máy dọc thì chợ giữ nguyên bản đồ (7 ngang 11 sâu), màn rộng thì xoay một phần tư vòng
    const G = (gx, gy) => ngang ? [-(gy - GY) * COT, (gx - GX) * COT] : [(gx - GX) * COT, (gy - GY) * COT];
    const toaDo = i => G(CAC_O[i].x, CAC_O[i].y);
    const nua = () => ngang ? [GY * COT, GX * COT] : [GX * COT, GY * COT]; // nửa bề ngang, nửa bề sâu của chợ

    function nguoiNho(g, x, y, z, ao, non = 'la', toc = '#1d1512', s = 1, ry = 0) { // bà bán hàng, người đi chợ
        const t = (p, q) => [x + (p * Math.cos(ry) + q * Math.sin(ry)) * s, q * 0 + z + (-p * Math.sin(ry) + q * Math.cos(ry)) * s];
        g.them(xoay([[0, 0], [.2, 0], [.23, .12], [.16, .42], [.09, .5], [0, .52]], 14), ao, [x, y, z], s);
        g.cau(.17 * s, '#ffc59a', [x, y + .66 * s, z]);
        g.cau(.175 * s, toc, [x, y + .7 * s, z - .035 * s], [1, .95, 1]);
        for (const d of [-.06, .06]) { const [ex, ez] = t(d, .16); g.cau(.022 * s, '#2a1206', [ex, y + .66 * s, ez]); }
        if (non === 'la') g.non(.3 * s, .18 * s, '#f0d491', [x, y + .88 * s, z]);
        else g.tru(.18 * s, .07 * s, ao, [x, y + .82 * s, z]);
    }

    function matO(g, vien, mat = MAT_O) { // nền một ô cờ: viền màu đậm, mặt sáng
        g.hop(1.96, .1, 1.74, vien, [0, .05, 0]); g.hop(1.64, .12, 1.42, mat, [0, .07, 0]);
    }
    function sapHang(g, i, loai) {
        const mau = BAT[loai];
        matO(g, mau);
        g.hop(1.3, .26, .3, '#8a4a22', [0, .26, -.48]); g.hop(1.42, .06, .4, '#c98a48', [0, .42, -.48]);
        for (const x of [-.72, .72]) { g.tru(.045, .9, '#6a2f14', [x, .55, -.66]); g.cau(.07, '#e3ad4e', [x, 1.02, -.66]); }
        for (let k = 0; k < 7; k++) { // mái bạt ngắn, không che hàng
            const c = k % 2 ? '#fff0d0' : mau, x = -.72 + k * .24;
            g.hop(.242, .05, .3, c, [x, .98, -.6], [.5, 0, 0], .02); g.cau(.11, c, [x, .89, -.45], [1, .7, .3]);
        }
    }
    function nhaNgoi(g, gh) {
        const c = gh >= 0 ? mauGhe[gh] : '#c98a48';
        g.hop(1.86, .08, 1.62, '#c9a070', [0, .04, 0]);
        g.hop(1.34, .82, .9, '#f4ddb0', [0, .49, -.2]);
        g.them(mai(1.72, .6, 1.3), '#b0402a', [0, .88, -.2]);
        g.hop(1.76, .09, .1, '#5a1a10', [0, 1.5, -.2]);
        for (let k = 0; k < 8; k++) for (const s of [1, -1]) g.tru(.03, .72, '#8f2f1f', [-.74 + k * .212, 1.19, -.2 + s * .325], [s * .82, 0, 0]);
        g.hop(.34, .56, .05, '#6a2f14', [0, .36, .27]);
        for (const x of [-.25, .25]) g.hop(.09, .62, .04, '#c8141b', [x, .43, .28]);
        g.hop(.62, .12, .04, '#c8141b', [0, .76, .28]);
        g.tru(.03, 1.5, '#6a2f14', [.76, .8, .42]); g.hop(.42, .26, .03, c, [.55, 1.4, .42]); g.cau(.06, '#ffd25a', [.76, 1.58, .42]);
    }
    function dinhLang(g, gs) {
        g.hop(1.94, .22, 1.7, '#b9a58a', [0, .11, 0]); g.hop(1.2, .1, .3, '#a8937a', [0, .05, .94]);
        for (const x of [-.68, .68]) for (const z of [-.55, .25]) g.tru(.085, .8, '#b3121a', [x, .62, z]);
        g.hop(1.2, .7, .5, '#8a1a14', [0, .57, -.42]);
        g.hop(1.94, .12, 1.3, '#5a1a10', [0, 1.06, -.14]);
        g.them(mai(1.98, .42, 1.42), '#a8331f', [0, 1.1, -.14]);
        g.hop(1.1, .22, .5, '#8a1a14', [0, 1.55, -.14]);
        g.them(mai(1.36, .4, .9), '#c0452a', [0, 1.64, -.14]);
        for (const s of [-1, 1]) { gs.them(ong([[s * .92, 1.1, .56], [s * 1.04, 1.18, .62], [s * 1.06, 1.34, .62]], k => .06 - k * .04), '#ffc445'); gs.them(ong([[s * .66, 1.66, .3], [s * .76, 1.74, .34], [s * .78, 1.9, .34]], k => .05 - k * .035), '#ffc445'); gs.cau(.07, '#ffc445', [s * .4, 2.08, -.14]); }
        gs.cau(.11, '#ffc445', [0, 2.12, -.14]);
        gs.them(xoay([[0, 0], [.1, 0], [.2, .14], [.16, .26], [.2, .3], [0, .3]]), '#d8a23a', [0, .22, .5]);
    }
    const choRieng = g => matO(g, '#ffc445', '#b3121a'); // ông đồ, quầy pháo, bầu cua: ô đỏ viền vàng
    const HINH_O = { do: 'art/3d/i-chu.webp?v=gam1', phao: 'art/3d/i-phao.webp?v=gam1', baucua: 'art/3d/h-bau.webp?v=tro7' };

    function cayDao(g, x, z, s, mauHoa = ['#ff86ac', '#ffa8c4']) {
        g.tai(x, 0, z, x, s);
        g.them(xoay([[0, 0], [.24, 0], [.34, .2], [.28, .46], [.18, .54], [0, .54]]), '#1f56b8');
        const nhanh = [[[0, .5, 0], [.04, 1.05, 0], [-.2, 1.5, .08], [-.16, 2.0, 0]], [[.02, 1.0, 0], [.34, 1.34, .08], [.56, 1.8, 0]], [[-.16, 1.46, .08], [-.54, 1.7, .1], [-.76, 2.06, .08]]];
        nhanh.forEach(n => g.them(ong(n, k => .055 - k * .04, 5), '#4a2414'));
        let k = 0; nhanh.forEach(n => { for (let i = 1; i < n.length; i++) for (let j = 0; j < 6; j++) { const t = (j + .5) / 6, p = n[i - 1].map((v, q) => v + (n[i][q] - v) * t); k++; g.cau(.075 + (k % 3) * .016, mauHoa[k % 2], [p[0] + Math.sin(k * 7.3) * .13, p[1] + Math.cos(k * 3.1) * .12, p[2] + Math.sin(k * 1.7) * .13]); } });
        g.tai();
    }
    function cayQuat(g, x, z, s) {
        g.tai(x, 0, z, 0, s);
        g.them(xoay([[0, 0], [.26, 0], [.36, .38], [.4, .42], [.32, .44], [0, .42]]), '#b3121a'); g.tru(.05, .34, '#4a2414', [0, .58, 0]);
        for (let i = 0; i < 26; i++) { const t = i / 26, y = .7 + t * 1.1, r = (1 - t) * .46 + .08, a = i * 2.4; g.cau(.15 - t * .04, ['#1f7a34', '#2e9a3e', '#17622c'][i % 3], [Math.cos(a) * r * .7, y, Math.sin(a) * r * .7], [1, .8, 1]); if (i % 3 === 1) g.cau(.06, '#ff8c1a', [Math.cos(a) * (r * .7 + .14), y - .03, Math.sin(a) * (r * .7 + .14)]); }
        g.cau(.06, '#ffd25a', [0, 1.9, 0]); g.tai();
    }
    function longDen(gs, gg, x, y, z, s = 1) {
        gs.cau(.17 * s, '#ff3b22', [x, y, z], [1, .82, 1]);
        gg.tru(.075 * s, .05 * s, '#ffc445', [x, y + .15 * s, z]); gg.tru(.075 * s, .05 * s, '#ffc445', [x, y - .15 * s, z]);
        gg.tru(.018 * s, .16 * s, '#ffc445', [x, y - .25 * s, z]);
        const q = quang(the, x, y, z + .1, '#ff7a2a', 1.25 * s, 0); denQuang.push(q);
    }
    function dayDen(g, gs, gg, a, b, so) { // dây đèn lồng võng xuống
        const diem = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * .45, a[2] + (b[2] - a[2]) * t]; });
        g.them(ong(diem, .014, 4), '#3a1708');
        for (let k = 1; k <= so; k++) { const t = k / (so + 1); longDen(gs, gg, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * .45 - .2, a[2] + (b[2] - a[2]) * t, .8); }
    }

    // Bốn khoảng đất nằm giữa các phố: toạ độ tâm trên bản đồ
    const KHU = [[1.5, 2.5, '#486030', 'PHỐ HOA'], [4.5, 2.5, '#55602c', 'PHỐ QUẢ'], [1.5, 7.5, '#704426', 'XÓM BÁNH'], [4.5, 7.5, '#7c3426', 'SÂN HỘI']];
    function nenDat() { // gạch, phố lát đá nối các ô, bốn vườn giữa phố, sông hoa phía sau
        const W = 56, PX = nhe ? 1024 : 2048, k = PX / W, [hx, hz] = nua();
        const t = tranh(PX, PX, c => {
            const X = x => (x + W / 2) * k, Z = z => (z + W / 2) * k;
            const o = (x, z, w, d, r, mau) => { c.fillStyle = mau; c.beginPath(); c.roundRect(X(x - w / 2), Z(z - d / 2), w * k, d * k, r * k); c.fill(); };
            c.fillStyle = '#42201c'; c.fillRect(0, 0, PX, PX);
            const gach = PX / 40;
            for (let y = 0; y < PX; y += gach) for (let x = -gach * 2; x < PX; x += gach * 2) { const s = Math.abs((Math.round(x) * 7 + Math.round(y) * 13) % 13); c.fillStyle = `rgb(${82 + s},${38 + s / 2},${31 + s / 3})`; c.beginPath(); c.roundRect(x + (Math.round(y / gach) % 2) * gach + 2, y + 2, gach * 2 - 4, gach - 4, 4); c.fill(); }
            o(0, 0, hx * 2 + 3.2, hz * 2 + 3.2, 1.6, '#e3ad4e'); o(0, 0, hx * 2 + 2.9, hz * 2 + 2.9, 1.45, '#4a1f1a');
            for (const [gx, gy, mau] of KHU) { // vườn giữa phố
                const [x, z] = G(gx, gy), w = (ngang ? 4 : 2) * COT - 1.2, d = (ngang ? 2 : 4) * COT - 1.2;
                o(x, z, w + .3, d + .3, .9, '#f1d9a4'); o(x, z, w, d, .8, mau);
                for (let i = 0; i < 70; i++) { const u = ((i * 67) % 101) / 101 - .5, v = ((i * 41) % 97) / 97 - .5; c.fillStyle = i % 2 ? 'rgba(255,240,190,.14)' : 'rgba(40,20,0,.14)'; c.beginPath(); c.arc(X(x + u * (w - .3)), Z(z + v * (d - .3)), (.05 + (i % 3) * .03) * k, 0, TAU); c.fill(); }
                c.strokeStyle = 'rgba(255,208,110,.75)'; c.lineWidth = .08 * k; c.beginPath(); c.roundRect(X(x - w / 2 + .22), Z(z - d / 2 + .22), (w - .44) * k, (d - .44) * k, .6 * k); c.stroke();
            }
            const canh_ = KE.flatMap((ke, i) => ke.filter(j => j > i).map(j => [toaDo(i), toaDo(j)]));
            for (const [rong, mau] of [[1.3, '#1e0907'], [1.06, '#ffe9b8'], [.86, '#f6d488']]) { c.strokeStyle = mau; c.lineWidth = rong * k; c.lineCap = 'round'; for (const [a, b] of canh_) { c.beginPath(); c.moveTo(X(a[0]), Z(a[1])); c.lineTo(X(b[0]), Z(b[1])); c.stroke(); } }
            c.fillStyle = 'rgba(150,80,30,.35)'; for (const [a, b] of canh_) for (let q = 1; q < 6; q++) { c.beginPath(); c.arc(X(a[0] + (b[0] - a[0]) * q / 6), Z(a[1] + (b[1] - a[1]) * q / 6), .07 * k, 0, TAU); c.fill(); }
            for (let i = 0; i < SO_O; i++) { const [x, z] = toaDo(i); o(x, z + .06, 2.14, 1.92, .4, '#1e0907'); }
            // mặt trống đồng trước đình
            const dinh = CAC_O.findIndex(o => o.k === 'dinh'); if (dinh >= 0) { const [x, z] = toaDo(dinh), R = 1.35, cx = X(x), cz = Z(z + .1); c.strokeStyle = c.fillStyle = 'rgba(179,48,43,.85)'; for (const [r, l] of [[1, .09], [.82, .04], [.5, .05]]) { c.lineWidth = l * k; c.beginPath(); c.arc(cx, cz, R * r * k, 0, TAU); c.stroke(); } c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, r = (i % 2 ? .18 : .46) * R * k; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cz + Math.sin(a) * r); } c.fill(); }
            // sông
            const bo = Z(-hz - 3); c.fillStyle = '#e8c890'; c.fillRect(0, bo - 3.5 * k, PX, 3.8 * k);
            const nuoc = c.createLinearGradient(0, bo - 3.2 * k, 0, bo); nuoc.addColorStop(0, '#1c6f8a'); nuoc.addColorStop(1, '#2f9aa8'); c.fillStyle = nuoc; c.fillRect(0, bo - 3.25 * k, PX, 3.2 * k);
            c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = PX / 340; for (let i = 0; i < 90; i++) { const x = (i * 167 * PX / 1024) % PX, y = bo - 3 * k + (i * 53) % (2.7 * k); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 12, y - 5, x + 24, y); c.stroke(); }
        });
        t.anisotropy = Math.min(8, may.capabilities.getMaxAnisotropy());
        const m = new T.Mesh(new T.PlaneGeometry(W, W), new T.MeshStandardMaterial({ map: t, roughness: .9 })); m.rotation.x = -PI / 2; m.receiveShadow = true; the.add(m);
    }

    function bienTen(noi_, x, y, z, w = 2.1) { // biển tên phố, luôn quay mặt ra người xem
        const m = new T.Sprite(new T.SpriteMaterial({ map: chu(noi_, { w: 320, h: 96, co: 54 }), transparent: true, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.set(w, w * .3, 1); the.add(m);
    }
    function chauHoa(g, x, z, mau, s = 1) {
        g.them(xoay([[0, 0], [.14, 0], [.2, .26], [.16, .28], [0, .28]]), '#c8602a', [x, 0, z], s);
        for (let k = 0; k < 9; k++) g.cau(.075 * s, k % 3 ? mau : '#fff0d0', [x + Math.sin(k * 2.4) * .15 * s, (.34 + (k % 3) * .05) * s, z + Math.cos(k * 2.4) * .15 * s]);
        g.cau(.17 * s, '#2f7d2a', [x, .3 * s, z], [1, .6, 1]);
    }
    function banMam(g, x, z) { // mâm ngũ quả khổng lồ giữa phố quả
        g.tru(.75, .12, '#8a4a22', [x, .5, z]); for (let k = 0; k < 3; k++) g.tru(.07, .5, '#6a2f14', [x + Math.cos(k * 2.1) * .45, .25, z + Math.sin(k * 2.1) * .45]);
        g.tru(.82, .08, '#ffc445', [x, .6, z]);
        for (let k = 0; k < 9; k++) g.cau(.17, ['#8fbf3a', '#ffb21f', '#ff8c1a', '#2f8a34', '#e3161d'][k % 5], [x + Math.cos(k * .7) * .46, .78, z + Math.sin(k * .7) * .46]);
        for (let k = 0; k < 5; k++) g.cau(.19, ['#ffd23a', '#c9d94a', '#ff8c1a'][k % 3], [x + Math.cos(k * 1.26) * .2, 1.03, z + Math.sin(k * 1.26) * .2]);
        g.cau(.22, '#c9d94a', [x, 1.3, z], [1, 1.2, 1]);
    }
    function noiBanh(g, gs, x, z) {
        for (let k = 0; k < 3; k++) g.tru(.09, .9, '#5a2a12', [x + Math.cos(k * 2.1) * .12, .1, z + Math.sin(k * 2.1) * .12], [PI / 2, k * 2.1, 0]);
        g.them(xoay([[0, .18], [.34, .18], [.5, .4], [.5, .72], [.55, .8], [.46, .82], [0, .7]]), '#3a2a26', [x, 0, z]);
        for (let k = 0; k < 6; k++) g.hop(.26, .15, .26, '#2f7d2a', [x + Math.cos(k) * .22, .8 + (k % 2) * .08, z + Math.sin(k) * .22], [0, k, 0]);
        for (let k = 0; k < 7; k++) gs.non(.09, .3 + (k % 3) * .08, k % 2 ? '#ffd23a' : '#ff6a1a', [x + Math.cos(k * .9) * .3, .2, z + Math.sin(k * .9) * .3]);
    }
    function chongBanh(g, x, z) { for (const [dx, y, dz] of [[-.22, .12, 0], [.22, .12, .06], [0, .36, .03]]) { g.hop(.4, .22, .4, '#2f7d2a', [x + dx, y, z + dz]); g.hop(.06, .23, .41, '#e7d394', [x + dx, y, z + dz]); g.hop(.41, .23, .06, '#e7d394', [x + dx, y, z + dz]); } }
    function trongHoi(g, x, z) {
        for (const s of [-1, 1]) g.hop(.1, .5, .5, '#6a2f14', [x + s * .34, .25, z]);
        g.them(xoay([[0, -.38], [.34, -.38], [.46, 0], [.34, .38], [0, .38]]), '#c8141b', [x, .82, z], 1, [0, 0, PI / 2]);
        for (const s of [-1, 1]) g.tru(.34, .04, '#f4ead2', [x + s * .39, .82, z], [0, 0, PI / 2]);
        for (let k = 0; k < 10; k++) g.cau(.035, '#ffc445', [x - .3, .82 + Math.sin(k / 10 * TAU) * .38, z + Math.cos(k / 10 * TAU) * .38]);
    }
    function ao(g, x, z) { // ao sen
        g.tru(1.05, .08, '#c9a070', [x, .04, z]); g.tru(.92, .1, '#2f8fa0', [x, .05, z]);
        for (let k = 0; k < 7; k++) { const a = k * 2.3, r = .25 + (k % 3) * .2; g.tru(.17, .02, '#2f7d2a', [x + Math.cos(a) * r, .11, z + Math.sin(a) * r]); if (k % 2 === 0) { g.cau(.09, '#ff86ac', [x + Math.cos(a) * r, .19, z + Math.sin(a) * r], [1, .8, 1]); g.cau(.04, '#ffd25a', [x + Math.cos(a) * r, .27, z + Math.sin(a) * r]); } }
    }
    function cayNeu(g, gs, gg, x, z) {
        g.tru(.5, .22, '#8a4a22', [x, .11, z]); g.tru(.36, .12, '#e3ad4e', [x, .28, z]);
        g.them(ong([[x, .2, z], [x + .05, 1.8, z], [x - .04, 3.4, z], [x + .18, 4.5, z]], k => .11 - k * .06, 8), '#5f8f2a');
        for (let k = 1; k < 7; k++) g.tru(.12 - k * .007, .05, '#3f6a1c', [x, .25 + k * .55, z]);
        for (let k = 0; k < 16; k++) g.non(.07, .5, k % 2 ? '#4f9a2c' : '#2f7d2a', [x + .18 + Math.cos(k * 2.1) * .2, 4.55 + Math.sin(k) * .12, z + Math.sin(k * 2.1) * .2], [Math.sin(k * 2.1) * 1.9, 0, -Math.cos(k * 2.1) * 1.9]);
        g.hop(.4, 1.5, .04, '#d8141b', [x + .42, 3.2, z]); for (let k = 0; k < 4; k++) g.hop(.2, .2, .05, '#ffd25a', [x + .42, 3.72 - k * .34, z]);
        gg.tru(.34, .025, '#ffc445', [x + .1, 4.2, z]);
    }

    function* dungNen() { // mỗi yield là một chỗ được nghỉ cho máy vẽ khung khác
        const g = Gom(), gs = Gom(), gg = Gom(), [hx, hz] = nua();
        nenDat(); yield;
        // ----- Các ô của chợ -----
        for (let i = 0; i < SO_O; i++) {
            const [x, z] = toaDo(i), o = CAC_O[i];
            g.tai(x, 0, z); gg.tai(x, 0, z);
            if (o.k === 'sap') sapHang(g, i, o.loai);
            else if (o.k === 'nha') nhaNgoi(g, nha.indexOf(i));
            else if (o.k === 'dinh') dinhLang(g, gg);
            else { choRieng(g); const b = tam(HINH_O[o.k], 1.5, '#ffc445'); b.position.set(x, .9, z); the.add(b); bienO[i] = b; }
            g.tai(); gg.tai(); yield;
        }
        // ----- Bốn vườn giữa phố. a, b chạy -1..1 theo bề ngang, bề sâu của vườn
        const vuon = n => { const [x, z] = G(KHU[n][0], KHU[n][1]), wx = (ngang ? 1.5 : .72) * COT, wz = (ngang ? .66 : 1.45) * COT; return (a, b) => [x + a * wx, z + b * wz]; };
        const dat = (ham, P, ...them) => ham(g, ...P, ...them);
        let V = vuon(0); // phố hoa: ao sen, đào, mai, chậu hoa
        ao(g, ...V(0, .3)); dat(cayDao, V(-.55, -.6), 1.05); dat(cayDao, V(.62, -.25), .9, ['#ffcc33', '#ffe066']); dat(cayDao, V(-.5, .95), .75, ['#ffcc33', '#ffe066']);
        [[.55, .75, '#ff86ac'], [.1, -.8, '#ffcc33'], [-.75, -.1, '#ff5a3a'], [.78, .35, '#c33bd6']].forEach(([a, b, m]) => dat(chauHoa, V(a, b), m));
        bienTen('PHỐ HOA', V(0, 0)[0], 2.3, V(0, -.35)[1]); yield;
        V = vuon(1); // phố quả: mâm ngũ quả khổng lồ, quất
        banMam(g, ...V(0, .2)); dat(cayQuat, V(-.6, -.6), 1); dat(cayQuat, V(.62, -.55), .85); dat(cayQuat, V(.55, .85), .9);
        for (let n = 0; n < 7; n++) g.cau(.2, n % 2 ? '#2f7d2a' : '#3f9a3a', [V(-.62, .75)[0] + (n % 3) * .3 - .3, .18 + Math.floor(n / 3) * .26, V(-.62, .75)[1] + (n % 2) * .14], [1.15, 1, 1]);
        bienTen('PHỐ QUẢ', V(0, 0)[0], 2.3, V(0, -.35)[1]); yield;
        V = vuon(2); // xóm bánh: nồi bánh chưng, bà và các cháu gói bánh
        const [bx, bz] = V(0, .15); noiBanh(g, gs, bx, bz); noi = [bx, .9, bz];
        nguoiNho(g, bx - .9, 0, bz + .15, '#7b2fa8', 'khan', '#e9e4de', 1.2, PI / 2); nguoiNho(g, bx + .85, 0, bz + .3, '#e23a34', 'khan', '#1d1512', .8, -PI / 2);
        dat(chongBanh, V(-.5, -.65)); dat(chongBanh, V(.55, .8)); dat(cayDao, V(.62, -.5), .75);
        g.hop(1.2, .1, .7, '#c98a48', [V(-.35, .8)[0], .35, V(-.35, .8)[1]]); for (let n = 0; n < 4; n++) g.hop(.22, .03, .5, '#3f9a3a', [V(-.35, .8)[0] - .4 + n * .27, .43, V(-.35, .8)[1]], [0, n * .2, 0], .01);
        bienTen('XÓM BÁNH', V(0, 0)[0], 2.3, V(0, -.45)[1]); yield;
        V = vuon(3); // sân hội: cây nêu, trống, người xem hội
        const [nx, nz] = V(0, -.25); cayNeu(g, gs, gg, nx, nz); trongHoi(g, ...V(-.4, .65));
        nguoiNho(g, V(.35, .7)[0], 0, V(.35, .7)[1], '#12979c', 'la'); nguoiNho(g, V(.7, .5)[0], 0, V(.7, .5)[1], '#f4a51c', 'khan', '#1d1512', .75);
        bienTen('SÂN HỘI', V(0, 0)[0], 2.3, V(0, .25)[1]); yield;
        for (const [a, b] of [[-.85, -.9], [.85, -.9], [-.85, .95], [.85, .95]]) { const [x, z] = V(a, b); g.tru(.05, 2.3, '#6a2f14', [x, 1.15, z]); gg.cau(.08, '#ffc445', [x, 2.34, z]); dayDen(g, gs, gg, [nx + .05, 3.75, nz], [x, 2.28, z], 2); yield; }
        // ----- Cột đèn ở bốn góc đình, dây lồng đèn giăng qua ngã tư -----
        const cot = [[2.45, 4.45], [3.55, 4.45], [2.45, 5.55], [3.55, 5.55]].map(([gx, gy]) => G(gx, gy));
        for (const [x, z] of cot) { g.tru(.06, 2.6, '#8f1a14', [x, 1.3, z]); gg.cau(.1, '#ffc445', [x, 2.66, z]); }
        for (const [a, b] of [[0, 1], [2, 3], [0, 2], [1, 3]]) dayDen(g, gs, gg, [cot[a][0], 2.55, cot[a][1]], [cot[b][0], 2.55, cot[b][1]], 2);
        yield;
        // ----- Ngoài chợ: cây, nhà xóm, thuyền hoa trên sông, cổng chợ -----
        const bo = -hz - 3;
        for (let x = -hx - 9, i = 0; x <= hx + 9; x += 3.1, i++) { if (i % 2) cayDao(g, x, bo + .75, 1.05, i % 4 === 1 ? ['#ffcc33', '#ffe066'] : ['#ff86ac', '#ffa8c4']); else if (Math.abs(x) > 2.6) cayQuat(g, x, bo + .75, .95); yield; }
        for (let z = -hz + 1, i = 0; z <= hz + 3; z += 3.4, i++) for (const s of [-1, 1]) {
            const x = s * (hx + 2.5 + (i % 2) * .4);
            cayDao(g, x, z + (s > 0 ? 1.2 : 0), .9 + (i % 3) * .12, (i + (s > 0)) % 2 ? ['#ffcc33', '#ffe066'] : ['#ff86ac', '#ffa8c4']);
            g.tai(s * (hx + 4.4), 0, z + 1.7, -s * PI / 2, 1.15); nhaNgoi(g, -1); g.tai(); yield;
        }
        for (let x = -hx + 1, i = 0; x <= hx; x += 3.4, i++) { g.tai(x, 0, hz + 3.6, PI, 1.15); nhaNgoi(g, -1); g.tai(); cayQuat(g, x + 1.7, hz + 2.7, .8); yield; }
        for (const [x, s] of [[-hx - .5, 1], [2.6, -1], [hx + 3.4, 1]]) {
            g.tai(x, 0, bo - 1.65, .12 * s);
            g.them(xoay([[0, 0], [.34, .02], [.5, .2], [.52, .3], [0, .24]]), '#7a3d18', [0, .02, 0], [2.6, 1, 1]);
            for (let k = 0; k < 24; k++) g.cau(.11, ['#ffcc33', '#ff86ac', '#ff5a3a', '#fff0d0', '#c33bd6'][k % 5], [-.8 + (k % 8) * .2, .38 + (k % 3) * .03, -.2 + Math.floor(k / 8) * .2]);
            nguoiNho(g, s * 1.02, .22, 0, '#1f56b8', 'la', '#1d1512', .95);
            g.tai(); yield;
        }
        const cong = -hz - 1.75;
        const bang = new T.Mesh(new T.PlaneGeometry(4.2, 1.1), new T.MeshBasicMaterial({ map: chu('CHỢ TẾT', { w: 420, h: 110, co: 78 }), transparent: true }));
        bang.position.set(0, 3, cong + .05); bang.rotation.x = -.35; the.add(bang);
        for (const x of [-2.3, 2.3]) { g.tru(.12, 3.3, '#b3121a', [x, 1.65, cong]); gg.cau(.17, '#ffc445', [x, 3.4, cong]); longDen(gs, gg, x, 2.3, cong + .2, 1.3); }
        g.tai(0, 0, 0);
        yield; the.add(g.luoi(chat)); yield;
        the.add(gg.luoi(bong), gs.luoi(sang, { bong: false, nhan: false }));
    }

    // ----- Phần thay đổi theo phiên: hàng bày, bà bán, cửa đóng, tiền kèm -----
    function dungSap() {
        sap = CAC_O.map((o, i) => {
            if (o.k !== 'sap') return null;
            const [x, z] = toaDo(i), nhom = new T.Group(); nhom.position.set(x, 0, z); the.add(nhom);
            const mo = new T.Group(), nghi = new T.Group(); nhom.add(mo, nghi);
            const d = Gom(); d.hop(1.66, .08, 1.44, '#8f7360', [0, .11, 0]); d.tru(.13, 1.24, '#5d4536', [0, .26, -.05], [0, 0, PI / 2]); for (const x of [-.36, .36]) d.tru(.142, .09, '#caa878', [x, .26, -.05], [0, 0, PI / 2]); nghi.add(d.luoi(chat, { bong: false })); // bạt cuộn: sạp đang nghỉ
            const xu = Gom(); for (let k = 0; k < 9; k++) xu.tru(.1, .035, '#ffc445', [.56 + (k % 3) * .09 - .09, .17 + Math.floor(k / 3) * .04, .5 - (k % 2) * .07]); const tien = xu.luoi(bong, { bong: false }); tien.visible = false; mo.add(tien);
            mo.visible = false;
            return { nhom, mo, nghi, hang: null, tien, url: '', bay: ngau(0, 6) };
        });
    }

    // ----- Người đi chợ, khói nồi bánh, lân -----
    let noi = [0, 1, 0], lan = { m: null, i: -1 };
    function dungDong() {
        dong = ['#e23a34', '#1f56b8', '#0f8a55', '#ff5f90'].slice(0, nhe ? 0 : 2).map((ao, i) => {
            const g = Gom(); nguoiNho(g, 0, 0, 0, ao, i % 2 ? 'la' : 'khan', i % 3 ? '#1d1512' : '#d8d8d4', i % 3 === 2 ? .72 : .95);
            g.cau(.09, i % 2 ? '#2f7d2a' : '#d8141b', [.24, .28, .06]); // tay xách đồ Tết
            const m = g.luoi(chat, { bong: false }); the.add(m);
            const bong_ = new T.Mesh(new T.PlaneGeometry(.66, .66), new T.MeshBasicMaterial({ map: hinhTron, transparent: true, depthWrite: false })); bong_.rotation.x = -PI / 2; bong_.position.y = .015; m.add(bong_);
            const [cx, cz] = G(KHU[i % 4][0], KHU[i % 4][1]), to = i < 4 ? 1 : .7;
            return { m, cx, cz, rx: (ngang ? 1.55 : .82) * COT * to, rz: (ngang ? .8 : 1.55) * COT * to, v: (i % 2 ? 1 : -1) * (.16 + i * .012), a: i * 1.9, pha: i };
        });
        const l = new T.Group(), gl = Gom(); // đầu lân và thân vải
        gl.cau(.36, '#e3161d', [0, .78, .18], [1.15, 1, 1]); gl.cau(.3, '#ffc445', [0, .62, .34], [1.25, .55, .9]); gl.cau(.22, '#c8141b', [0, .48, .34], [1.2, .4, .9]);
        for (const s of [-1, 1]) { gl.cau(.14, '#fff8ea', [s * .18, .94, .44]); gl.cau(.075, '#1c1410', [s * .18, .94, .56]); gl.non(.1, .26, '#2f9a3e', [s * .3, 1.16, .1], [0, 0, -s * .5]); gl.cau(.12, '#fff3da', [s * .36, .72, .3]); }
        gl.cau(.1, '#ffd25a', [0, 1.16, .34]);
        for (let k = 0; k < 16; k++) gl.cau(.09, k % 2 ? '#fff3da' : '#ffd25a', [Math.cos(k / 16 * TAU) * .44, .78 + Math.sin(k / 16 * TAU) * .36, .12]);
        for (let k = 1; k < 5; k++) gl.cau(.3 - k * .032, k % 2 ? '#ffc445' : '#e3161d', [0, .62 - k * .035, .18 - k * .24], [1.1, .9, 1]);
        for (const [x, z] of [[-.2, .1], [.2, .1], [-.18, -.6], [.18, -.6]]) { gl.tru(.08, .4, '#f4a51c', [x, .2, z]); gl.cau(.1, '#e3161d', [x, .05, z + .04], [1, .55, 1.2]); }
        l.add(gl.luoi(chat)); l.visible = false; the.add(l); lan.m = l;
    }

    // ==================== NGỰA VÀ NGƯỜI CƯỠI ====================
    let dan = [];
    function taoNgua(nv, gh) {
        const d = NGUOI[nv] || NGUOI.ti, mau = mauGhe[gh], sam = '#' + new T.Color(mau).multiplyScalar(.55).getHexString(), goc = new T.Group(), than = new T.Group(); goc.add(than);
        const g = Gom();
        g.them(CAU_MIN, mau, [0, .62, 0], [.46, .3, .26]); g.them(CAU_MIN, mau, [.24, .66, 0], [.26, .29, .24]); g.them(CAU_MIN, mau, [-.25, .64, 0], [.27, .28, .25]);
        g.them(ong([[.28, .68, 0], [.46, .92, 0], [.54, 1.14, 0]], k => .17 - k * .05, 10), mau);
        g.them(CAU_MIN, mau, [.62, 1.19, 0], [.2, .17, .16]); g.them(CAU_MIN, '#fff0d8', [.76, 1.12, 0], [.13, .11, .12]);
        for (const s of [-1, 1]) { g.non(.055, .17, mau, [.54, 1.38, s * .08], [s * .25, 0, 0]); g.cau(.034, '#1c0c06', [.7, 1.23, s * .135]); g.cau(.012, '#ffffff', [.72, 1.245, s * .16]); g.cau(.02, '#8a4a3a', [.87, 1.14, s * .055]); }
        for (let k = 0; k < 7; k++) g.cau(.085 - k * .004, '#ffd25a', [.54 - k * .055, 1.34 - k * .095, 0], [1, 1, .75]);
        g.them(ong([[-.46, .7, 0], [-.66, .74, 0], [-.76, .56, 0], [-.74, .38, 0]], k => .07 + Math.sin(k * PI) * .06, 8), '#ffd25a');
        g.them(ong([[.52, 1.06, -.15], [.62, 1.02, 0], [.52, 1.06, .15]], .022), '#c8141b');
        g.hop(.46, .09, .56, '#c8141b', [-.04, .9, 0], [0, 0, 0], .04); g.hop(.5, .04, .59, '#ffd25a', [-.04, .85, 0]);
        for (const s of [-1, 1]) g.cau(.05, '#ffd25a', [.02, .7, s * .29]);
        than.add(g.luoi(chat, { bong: false }));
        const chan = [[.28, .13], [.28, -.13], [-.28, .13], [-.28, -.13]].map(([x, z]) => {
            const c = Gom(); c.them(ong([[0, 0, 0], [.01, -.26, 0], [0, -.45, 0]], k => .085 - k * .025, 8), mau); c.tru(.075, .09, sam, [0, -.47, 0]);
            const m = c.luoi(chat, { bong: false }); m.position.set(x, .52, z); than.add(m); return m;
        });
        // người cưỡi
        const r = Gom();
        for (const s of [-1, 1]) { r.them(ong([[-.04, 1.0, s * .14], [.14, .92, s * .28], [.16, .68, s * .3]], .075, 8), d.quan); r.cau(.085, '#3a1708', [.19, .65, s * .3], [1.2, .7, 1]); }
        r.them(xoay([[0, 0], [.2, 0], [.22, .14], [.18, .34], [.09, .42], [0, .43]], 16), d.ao, [-.05, .94, 0]);
        for (const s of [-1, 1]) { r.them(ong([[-.04, 1.28, s * .17], [.14, 1.14, s * .22], [.32, 1.12, s * .1]], .058, 8), d.ao); r.cau(.06, '#ffc59a', [.34, 1.12, s * .09]); }
        const dx = -.03, dy = 1.62;
        r.them(CAU_MIN, '#ffc59a', [dx, dy, 0], .29); r.them(CAU_MIN, d.toc, [dx - .045, dy + .055, 0], [.3, .285, .305]);
        // mặt hơi quay ra trước cho người xem thấy
        for (const [x, z] of [[.25, .085], [.165, .225]]) { r.cau(.04, '#1c0c06', [dx + x, dy + .005, z]); r.cau(.013, '#ffffff', [dx + x + .022, dy + .02, z + .024]); }
        r.cau(.045, '#ff8a80', [dx + .24, dy - .085, .04], [.5, .6, 1]); r.cau(.045, '#ff8a80', [dx + .1, dy - .085, .25], [1, .6, .5]);
        r.them(ong([[dx + .26, dy - .105, .1], [dx + .235, dy - .13, .15], [dx + .2, dy - .105, .2]], .014), '#8a2a20');
        if (d.non === 'la') { r.non(.46, .24, '#f0d491', [dx - .02, dy + .34, 0]); r.tru(.465, .02, '#c8a45a', [dx - .02, dy + .22, 0]); }
        else if (d.non === 'mu') { r.cau(.27, d.ao, [dx - .02, dy + .17, 0], [1, .65, 1]); r.hop(.2, .035, .3, d.ao, [dx + .23, dy + .17, .05], [0, -.3, -.12]); }
        else if (d.non === 'khan') { r.tru(.305, .11, d.ao, [dx - .03, dy + .19, 0]); r.cau(.11, d.toc, [dx - .3, dy + .02, 0]); }
        else if (d.non === 'xep') { r.tru(.29, .1, '#14284a', [dx - .02, dy + .24, 0]); r.cau(.06, '#14284a', [dx - .02, dy + .31, 0]); for (const s of [0, 1]) r.hop(.07, .02, .02, '#e9e4de', [dx + .265 - s * .06, dy - .075, .09 + s * .1], [0, -.5, s ? .2 : -.2]); }
        else if (d.non === 'bui') { for (const s of [-1, 1]) { r.cau(.13, d.toc, [dx - .06, dy + .28, s * .22]); r.cau(.055, '#e3161d', [dx, dy + .24, s * .27]); } }
        else { r.cau(.12, d.toc, [dx + .06, dy + .31, 0], [1, 1.2, 1]); r.tru(.295, .055, '#e3161d', [dx - .02, dy + .14, 0]); }
        const nguoi = r.luoi(chat, { bong: false }); than.add(nguoi);
        goc.scale.setScalar(TO_NGUA);
        const bong_ = new T.Mesh(new T.PlaneGeometry(1.7, 1.0), new T.MeshBasicMaterial({ map: hinhTron, transparent: true, depthWrite: false })); bong_.rotation.x = -PI / 2; bong_.position.y = .03; goc.add(bong_);
        const vienTrang = new T.Mesh(new T.RingGeometry(.8, .88, 32), new T.MeshBasicMaterial({ color: '#fff8ea', transparent: true, depthWrite: false, fog: false })); vienTrang.rotation.x = -PI / 2; vienTrang.position.y = .15; goc.add(vienTrang);
        const vongGhe = new T.Mesh(new T.RingGeometry(.56, .8, 32), new T.MeshBasicMaterial({ color: mau, transparent: true, opacity: .95, depthWrite: false })); vongGhe.rotation.x = -PI / 2; vongGhe.position.y = .15; goc.add(vongGhe);
        const moc = new T.Mesh(NON, new T.MeshBasicMaterial({ color: '#ffd23a', fog: false })); moc.scale.set(.2, .34, .2); moc.rotation.x = PI; moc.position.set(0, 2.55, 0); moc.visible = false; goc.add(moc);
        the.add(goc);
        return { goc, than, chan, moc, nguoi, gh, nv, pha: ngau(0, 6), dang: null, ruoi: 0, xuoi: gh % 2 ? -1 : 1 };
    }
    const TO_NGUA = 1.1, TO_DONG = .9;
    const CHO = [[[0, 0]], [[-.48, 0], [.48, 0]], [[-.62, -.05], [.62, -.05], [0, .5]], [[-.55, -.15], [.55, -.15], [-.55, .52], [.55, .52]]];
    function choDung(i, g, o) { // đứng trước sạp, đông thì dàn ra
        const k = Math.max(0, o.indexOf(g)), [dx, dz] = CHO[Math.max(0, o.length - 1)][k], [x, z] = toaDo(i);
        return new T.Vector3(x + dx, 0, z + .86 + dz);
    }
    let conNgua = [];
    function datNgua() {
        if (!the) return; // chợ chưa dựng: nhớ sẵn, dựng xong thì đặt
        const khoa = conNgua.map(c => c.nv).join();
        if (dan.length !== conNgua.length || dan.map(d => d.nv).join() !== khoa) { dan.forEach(d => the.remove(d.goc)); dan = conNgua.map((c, g) => taoNgua(c.nv, g)); }
        dan.forEach((d, g) => {
            const c = conNgua[g], o = conNgua.map((_, i) => i).filter(i => conNgua[i].pos === c.pos);
            d.moc.visible = !!c.minh;
            if (d.dang) return;
            d.goc.position.copy(choDung(c.pos, g, o)); d.goc.scale.setScalar(o.length > 2 ? TO_DONG : TO_NGUA);
            d.goc.rotation.y = d.xuoi > 0 ? -.35 : PI + .35;
        });
        ban = true;
    }

    // ==================== VÒNG SÁNG Ô ĐI TỚI ====================
    let vongSang = [], dsSang = [];
    const hinhVong = tranh(128, 128, c => { c.strokeStyle = '#fff'; c.lineWidth = 16; c.beginPath(); c.roundRect(9, 9, 110, 110, 22); c.stroke(); const g = c.createRadialGradient(64, 64, 20, 64, 64, 72); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); c.fillStyle = g; c.fill(); });
    function lamMo() { // đang chọn đường thì chỉ ô tới được là rõ
        const sangO = new Set(dsSang.map(x => x.i)), tap = dsSang.some(x => x.k === 'toi' || x.k === 'nghi');
        const dat = (m, i) => { if (m) m.material.opacity = tap && !sangO.has(i) ? .34 : 1; };
        sap.forEach((q, i) => dat(q?.hang, i)); for (const [i, m] of Object.entries(bienO)) dat(m, Number(i));
    }
    function datSang() {
        if (!the) return;
        lamMo();
        vongSang.forEach(m => { m.visible = false; });
        dsSang.forEach(({ i, k }, n) => {
            let m = vongSang[n];
            if (!m) { m = vongSang[n] = new T.Mesh(new T.PlaneGeometry(2.14, 1.98), new T.MeshBasicMaterial({ map: hinhVong, transparent: true, depthWrite: false, fog: false })); m.rotation.x = -PI / 2; const mui = new T.Mesh(NON, new T.MeshBasicMaterial({ fog: false })); mui.rotation.x = PI / 2; mui.scale.set(.2, .34, .2); m.add(mui); m.userData.mui = mui; the.add(m); }
            const [x, z] = toaDo(i); m.visible = true; m.position.set(x, .12, z + .03);
            const mau = k === 'chon' ? '#3dff9a' : k === 'cai' ? '#ff7a2a' : k === 'nghi' ? '#cdbfae' : '#ffe14a'; m.material.color.set(mau); m.userData.mui.material.color.set(mau); m.userData.k = k; m.userData.mui.visible = k === 'chon';
            m.userData.mui.position.set(0, 0, 2.5);
        });
        ban = true;
    }

    // ==================== HẠT: PHÁO HOA, BỤI, CÁNH HOA, XU ====================
    function heHat(so, cong) {
        const h = { p: new Float32Array(so * 3), v: new Float32Array(so * 3), c: new Float32Array(so * 3), s: new Float32Array(so), l: new Float32Array(so), t: new Float32Array(so), g: new Float32Array(so), k: new Float32Array(so), i: 0, so, song: 0 };
        const geo = new T.BufferGeometry(), at = (a, n) => { const x = new T.BufferAttribute(a, n); x.setUsage(T.DynamicDrawUsage); return x; };
        geo.setAttribute('position', at(h.p, 3)); geo.setAttribute('mau', at(h.c, 3)); geo.setAttribute('co', at(h.s, 1));
        const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, ...(cong ? { blending: T.AdditiveBlending } : {}), uniforms: { cao: { value: 1000 } }, vertexShader: 'attribute vec3 mau;attribute float co;varying vec3 vM;uniform float cao;void main(){vM=mau;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(180.,co*cao/max(.5,-q.z));}', fragmentShader: cong ? 'varying vec3 vM;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vM*(a*a+.8*smoothstep(.4,0.,r)),1.);\n#include <colorspace_fragment>\n}' : 'varying vec3 vM;void main(){float r=length((gl_PointCoord-.5)*vec2(1.,1.5))*2.;if(r>1.)discard;gl_FragColor=vec4(vM,1.-smoothstep(.7,1.,r));\n#include <colorspace_fragment>\n}' });
        const d = new T.Points(geo, m); d.frustumCulled = false; d.renderOrder = 5; canh.add(d);
        const tamMau = new T.Color();
        h.phun = (x, y, z, n, { mau = ['#ffd263'], luc = 3, len = 1.6, co = .14, song = .7, nang = 7, keo = 1.2, rong = 0 } = {}) => {
            if (calm) return; if (nhe) n = Math.ceil(n * .5);
            for (let q = 0; q < n; q++) { const i = h.i = (h.i + 1) % so, a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), f = luc * ngau(.35, 1); h.p.set([x + ngau(-rong, rong), y, z + ngau(-rong, rong)], i * 3); h.v.set([Math.cos(a) * Math.sin(b) * f, Math.sin(a) * Math.sin(b) * f + len, Math.cos(b) * f], i * 3); tamMau.set(mau[q % mau.length]); h.c.set([tamMau.r, tamMau.g, tamMau.b], i * 3); h.s[i] = co * ngau(.6, 1.4); h.l[i] = h.t[i] = song * ngau(.6, 1.3); h.g[i] = nang; h.k[i] = keo; }
            h.song = 2;
        };
        h.chay = dt => {
            if (h.song <= 0) return; let con = false;
            for (let i = 0; i < so; i++) {
                if (h.t[i] <= 0) { h.s[i] = 0; continue; }
                con = true; h.t[i] -= dt; const k = i * 3, hs = Math.max(0, 1 - h.k[i] * dt); h.v[k + 1] -= h.g[i] * dt;
                for (let q = 0; q < 3; q++) { h.v[k + q] *= hs; h.p[k + q] += h.v[k + q] * dt; }
                if (h.p[k + 1] < .04) { h.p[k + 1] = .04; h.v[k] *= .8; h.v[k + 2] *= .8; }
                if (h.t[i] < h.l[i] * .4) h.s[i] *= Math.max(0, 1 - dt * 3);
            }
            if (!con) h.song--;
            for (const a of ['position', 'mau', 'co']) geo.attributes[a].needsUpdate = true;
        };
        h.m = m; return h;
    }
    const lua = heHat(nhe ? 300 : 900, true), giay = heHat(nhe ? 200 : 600, false);

    // ==================== DỰNG LẠI KHI XOAY MÁY ====================
    let trangThai = {};
    function dung(moi) { if (ngang === moi) return false; for (const _ of dungTung(moi)); return true; }
    function* dungTung(moi) {
        ngang = moi;
        if (the) { canh.remove(the); the.traverse(o => { o.geometry?.dispose?.(); }); }
        the = new T.Group(); canh.add(the); denQuang = []; vongSang = []; dan = []; chan_ = []; vang = null; bienO = {};
        yield* dungNen(); dungSap(); yield; dungDong(); yield;
        for (const [i, s] of Object.entries(trangThai)) bay(Number(i), s);
        datNgua(); datSang(); datDuong(dsDuong); datVang(oVang); if (lan.i >= 0) datLan(lan.i);
        may.shadowMap.needsUpdate = true; ban = true;
    }

    // ==================== MÁY QUAY ====================
    let W = 1, H = 1, khung = { x: 0, y: 0, w: 1, h: 1 }, nghieng = .56;
    const hien = { x: 0, z: 0, d: 60 }, dich = { x: 0, z: 0, d: 60 }, toan = { x: 0, z: 0, d: 60 };
    let tay = false, rung = 0, nhanh = 4.5, daBao = [0, 0, 0];
    const v = new T.Vector3();
    function datMay(c, lac = 0) {
        cam.position.set(c.x + (lac ? ngau(-lac, lac) : 0), c.d * Math.cos(nghieng), c.z + c.d * Math.sin(nghieng) + (lac ? ngau(-lac, lac) : 0));
        cam.lookAt(c.x, 0, c.z); cam.updateMatrixWorld();
    }
    const chieu = (x, y, z) => { v.set(x, y, z).project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
    function vua(diem, o, toiThieu = 0) { // tìm chỗ đặt máy để các điểm nằm vừa trong khung o
        const c = { x: 0, z: 0, d: 60 }, giu = { p: cam.position.clone(), q: cam.quaternion.clone() };
        for (let k = 0; k < 9; k++) {
            datMay(c);
            let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
            for (const p of diem) { const [x, y] = chieu(...p); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
            c.d = Math.max(toiThieu, c.d * Math.max((x1 - x0) / o.w, (y1 - y0) / o.h));
            const moiPx = 2 * c.d * Math.tan(cam.fov * PI / 360) / H;
            c.x += ((x0 + x1) / 2 - (o.x + o.w / 2)) * moiPx; c.z += ((y0 + y1) / 2 - (o.y + o.h / 2)) * moiPx / Math.cos(nghieng);
        }
        cam.position.copy(giu.p); cam.quaternion.copy(giu.q); cam.updateMatrixWorld();
        return c;
    }
    const goc = (x, z) => [[x - 1.02, 0, z - .8], [x + 1.02, 0, z - .8], [x - 1.02, 0, z + 1.75], [x + 1.02, 0, z + 1.75], [x, 1.75, z - .5]];
    function tinhToan() {
        const ds = []; for (let i = 0; i < SO_O; i++) ds.push(...goc(...toaDo(i)));
        Object.assign(toan, vua(ds, khung));
        canh.fog.near = toan.d * 1.4; canh.fog.far = toan.d * 2.8; // sương chỉ phủ cảnh xa ngoài chợ, không làm tối bàn cờ
    }
    /** tren: tấm chữ đang che bao nhiêu px phía trên, chừa ra cho khỏi khuất chỗ cần xem. */
    const nhinO = (ds, sat = 2.8, tren = 0) => { const y = Math.max(khung.y, Math.min(tren, H * .45)); return vua(ds.flatMap(i => goc(...toaDo(i))), { ...khung, y, h: khung.y + khung.h - y }, toan.d / sat); };
    function ve_(c) { Object.assign(dich, c); tay = false; ban = true; }

    /** Dựng cảnh từng chút một, giữa chừng trả máy lại cho trang nên bàn đang chơi không khựng. Xong mới gọi khung(). */
    async function chuanBi(w, h, o, bay_, voi = () => false) { // voi(): người chơi đang đợi, chưa có bàn nào trước mặt, cứ làm một mạch
        const nghi = () => new Promise(xong => setTimeout(xong)), lat = o.w > o.h * 1.15;
        let tu = performance.now();
        for (const _ of dungTung(lat)) if (performance.now() - tu > (voi() ? 60 : 9)) { await nghi(); if (dong_) return; tu = performance.now(); }
        await nghi(); if (dong_) return;
        W = Math.max(1, w); H = Math.max(1, h); khung = o; nghieng = lat ? .7 : .52;
        cam.aspect = W / H; cam.updateProjectionMatrix(); tinhToan(); datMay(toan);
        for (const viec_ of bay_) { viec_(); if (!voi()) await nghi(); if (dong_) return; }
        // Card đồ hoạ biên dịch ở phía sau; máy không hỗ trợ thì khung đầu tự biên dịch như trước
        await Promise.race([may.compileAsync(canh, cam), new Promise(xong => setTimeout(xong, 6000))]);
        if (dong_) return;
        if (voi()) return;
        // Nạp sẵn từng tấm hình rồi vẽ thử một khung lúc chưa ai thấy, để khi thay vào thì khung đầu đã nhẹ
        may.setPixelRatio(Math.min(devicePixelRatio || 1, nhe ? 1.3 : 2)); may.setSize(W, H, false);
        const hinh = new Set(); canh.traverse(o => { if (o.material?.map) hinh.add(o.material.map); });
        for (const t of hinh) { may.initTexture(t); await nghi(); if (dong_) return; }
        // Đưa từng khối lên card đồ hoạ một: ẩn hết rồi hiện dần, mỗi khối một khung thử
        const khoi = []; the.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.position.count > 3000) { khoi.push(o); o.visible = false; } });
        const canBong = may.shadowMap.needsUpdate; may.shadowMap.needsUpdate = false; datMay(toan);
        may.render(canh, cam); await nghi(); if (dong_) return;
        for (const o of khoi) { o.visible = true; may.render(canh, cam); await nghi(); if (dong_) return; }
        if (canBong && !nhe) { may.shadowMap.needsUpdate = true; may.render(canh, cam); await nghi(); }
    }

    function doKhung(w, h, o) {
        moMan = true;
        W = Math.max(1, w); H = Math.max(1, h); khung = o;
        may.setPixelRatio(Math.min(devicePixelRatio || 1, nhe ? 1.3 : 2)); may.setSize(W, H, false);
        cam.aspect = W / H; cam.updateProjectionMatrix();
        const moi = o.w > o.h * 1.15; nghieng = moi ? .7 : .52;
        dung(moi); tinhToan();
        lua.m.uniforms.cao.value = giay.m.uniforms.cao.value = may.domElement.height / (2 * Math.tan(cam.fov * PI / 360));
        Object.assign(hien, toan); Object.assign(dich, toan); tay = false; datMay(hien); ve1(); doi();
    }

    // Kéo để xem quanh, chụm hai ngón hoặc lăn chuột để phóng
    function keo(dx, dy) { const moiPx = 2 * dich.d * Math.tan(cam.fov * PI / 360) / H, [rongX, rongZ] = nua(); dich.x = kep(dich.x - dx * moiPx, -rongX, rongX); dich.z = kep(dich.z - dy * moiPx / Math.cos(nghieng), -rongZ, rongZ); hien.x = dich.x; hien.z = dich.z; tay = true; ban = true; }
    function phong(k, px, py) {
        const truoc = dich.d; dich.d = kep(dich.d * k, toan.d * .2, toan.d * 1.02);
        const moiPx = 2 * (truoc - dich.d) * Math.tan(cam.fov * PI / 360) / H; // phóng vào chỗ đang chỉ
        if (px !== undefined) { dich.x += (px - W / 2) * moiPx; dich.z += (py - H / 2) * moiPx / Math.cos(nghieng); }
        if (dich.d >= toan.d * .99) { Object.assign(dich, toan); tay = false; } else tay = true;
        ban = true;
    }

    // ==================== DIỄN ====================
    const viec = []; // mỗi việc: (dt) => true khi xong
    const lam = (ms, buoc) => new Promise(xong => { let t = 0; viec.push(dt => { t += dt * 1000; const k = Math.min(1, t / Math.max(1, ms)); buoc(k, dt); if (k >= 1) { xong(); return true; } return false; }); ban = true; });

    async function phi(di, ms) { // cả đàn cùng phi qua từng ô
        const chay = di.map(({ g, c, tu, to, qua }) => {
            const o = di.filter(x => x.to === to).map(x => x.g), duong = qua;
            const diem = duong.map((i, k) => choDung(i, g, k === c ? o : k === 0 ? di.filter(x => x.tu === tu).map(x => x.g) : [g]));
            const n = dan[g]; if (!n) return null; n.dang = 'phi'; n.goc.scale.setScalar(TO_NGUA);
            return { n, diem, c, o, buoc: -1 };
        }).filter(Boolean);
        const dai = Math.max(1, ...chay.map(x => x.c)); let lanNhin = 0;
        await lam(ms, (k, dt) => {
            const u = k * dai;
            for (const x of chay) {
                const t = Math.min(x.c, u), a = Math.min(x.c - 1, Math.floor(t)), f = x.c ? t - a : 0, p = x.diem[a], q = x.diem[a + 1] || p;
                if (!x.c) continue;
                x.n.goc.position.lerpVectors(p, q, f); x.n.goc.position.y = Math.sin(f * PI) * .62;
                if (t < x.c) { x.n.goc.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x); x.n.than.rotation.z = Math.cos(f * PI) * .2; x.n.chan.forEach((m, j) => { m.rotation.z = Math.sin(f * TAU + (j < 2 ? 0 : PI)) * .85; }); }
                if (a !== x.buoc && t < x.c) { x.buoc = a; giay.phun(p.x, .08, p.z, 6, { mau: ['#f4e0b4', '#e8c890'], luc: 1.1, len: .5, co: .16, song: .45, nang: 2 }); }
                if (t > x.c - 1 && !calm) lua.phun(x.n.goc.position.x, .7, x.n.goc.position.z, 1, { mau: [mauGhe[x.n.gh], '#fff2c0'], luc: .5, len: .2, co: .2, song: .4, nang: 0 });
            }
            // máy quay bám theo cả đàn
            if (!tay && (lanNhin -= dt) <= 0) { lanNhin = .12; const ds = chay.flatMap(x => { const p = x.n.goc.position; return [[p.x - 1.3, 0, p.z - 1], [p.x + 1.3, 0, p.z + 1], [p.x, 2, p.z]]; }); Object.assign(dich, vua(ds, khung, toan.d / 2.6)); }
        });
        for (const x of chay) {
            x.n.dang = null; x.n.than.rotation.z = 0; x.n.chan.forEach(m => { m.rotation.z = 0; });
            x.n.xuoi = Math.cos(x.n.goc.rotation.y) >= 0 ? 1 : -1; x.n.goc.rotation.y = x.n.xuoi > 0 ? -.35 : PI + .35; x.n.goc.position.y = 0;
            x.n.goc.scale.setScalar(x.o.length > 2 ? TO_DONG : TO_NGUA);
            if (conNgua[x.n.gh]) conNgua[x.n.gh].pos = di.find(q => q.g === x.n.gh).to;
        }
        datNgua();
    }

    function vaCham(i, ai, thang) { // hai ngựa tới cùng một sạp: chồm lên, bụi bay, kẻ thắng nhảy cẫng
        const [x, z] = toaDo(i), cho = ai.map(g => dan[g]?.goc.position.clone());
        lua.phun(x, 1.1, z + .9, 46, { mau: ['#fff2c0', '#ffd263', '#ff7a3c'], luc: 4.6, len: 1, co: .26, song: .6, nang: 6 });
        giay.phun(x, .2, z + .9, 34, { mau: ['#f4e0b4', '#d8b880', '#fff0d0'], luc: 3, len: .8, co: .34, song: .9, nang: 2, keo: 2.4, rong: .5 });
        rung = .18;
        ai.forEach(g => { const n = dan[g]; if (n) n.dang = 'va'; });
        return lam(calm ? 80 : 1250, k => ai.forEach((g, j) => {
            const n = dan[g]; if (!n || !cho[j]) return;
            const ben = cho[j].x >= x ? 1 : -1, thua = g !== thang;
            const day = k < .35 ? -Math.sin(k / .35 * PI) * .34 : 0; // lao vào nhau rồi bật ra
            n.goc.rotation.y = ben > 0 ? PI + .2 : -.2;
            n.goc.position.set(cho[j].x + ben * day + (thua && k > .5 ? ben * (k - .5) * .7 : 0), Math.max(0, thua ? Math.sin(Math.min(1, k * 2.2) * PI) * .5 : Math.abs(Math.sin(k * PI * 3)) * .75), cho[j].z);
            n.than.rotation.z = k < .4 ? Math.sin(k / .4 * PI) * .6 : thua ? -Math.sin(Math.min(1, (k - .4) / .3) * PI / 2) * .12 : .12 * Math.sin(k * 20);
            n.chan.forEach((m, q) => { m.rotation.z = Math.sin(k * 26 + q * 1.6) * (k < .5 ? .7 : .25); });
        })).then(() => { ai.forEach(g => { const n = dan[g]; if (!n) return; n.dang = null; n.than.rotation.z = 0; n.chan.forEach(m => { m.rotation.z = 0; }); }); datNgua(); });
    }

    let hoaCho = 0;
    function phaoHoa(n = 1) { for (let k = 0; k < n; k++) lam(k * 260, () => {}).then(() => { const x = dich.x + ngau(-4, 4), z = dich.z + ngau(-4, 2), m = [['#ffd263', '#fff2c0'], ['#ff5a6a', '#ffd0d4'], ['#6ae0ff', '#e0f8ff'], ['#8aff7a', '#e8ffd8'], ['#ff8cf0', '#ffe0fa']][Math.floor(Math.random() * 5)]; lua.phun(x, ngau(3.5, 5.5), z, 90, { mau: m, luc: 5.4, len: .4, co: .3, song: 1.3, nang: 2.2, keo: 1.6 }); }); }

    // Sạp vàng: cột sáng, thỏi vàng xoay, biển cộng lộc
    let vang = null, oVang = -1;
    function datVang(i) {
        oVang = i; if (!the) return;
        if (!vang) {
            const nhom = new T.Group(), thoi = Gom();
            thoi.cau(.24, '#ffc92e', [0, 0, 0], [1.5, .62, .8]); thoi.cau(.15, '#ffe98a', [0, .12, 0], [1, .9, 1]); for (const s of [-1, 1]) thoi.cau(.13, '#ffb000', [s * .33, .1, 0], [.8, 1, .9]);
            const m = thoi.luoi(bong, { bong: false }); m.position.y = 2.6; m.scale.setScalar(.8); nhom.add(m);
            const cot = new T.Mesh(new T.CylinderGeometry(.45, .8, 3.4, 20, 1, true), new T.MeshBasicMaterial({ map: tranh(8, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,215,90,0)'); g.addColorStop(1, 'rgba(255,215,90,.55)'); c.fillStyle = g; c.fillRect(0, 0, 8, 128); }), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); cot.position.y = 1.7; nhom.add(cot);
            const vien = new T.Mesh(new T.RingGeometry(.84, 1.06, 40), new T.MeshBasicMaterial({ color: '#ffd23a', transparent: true, depthTest: false, depthWrite: false, fog: false })); vien.position.set(0, .9, .06); vien.rotation.x = -.5; nhom.add(vien);
            quang(nhom, 0, 2.6, 0, '#ffd23a', 1.3, .4);
            const bien = new T.Sprite(new T.SpriteMaterial({ map: chu('VÀNG +4', { w: 256, h: 90, co: 50, nen: '#8a5a00', mau: '#fff6c8' }), transparent: true, depthTest: false, fog: false })); bien.position.y = 1.95; bien.scale.set(1.6, .56, 1); bien.renderOrder = 6; nhom.add(bien);
            vang = { nhom, thoi: m };
        }
        if (vang.nhom.parent !== the) the.add(vang.nhom);
        vang.nhom.visible = i >= 0; if (i >= 0) { const [x, z] = toaDo(i); vang.nhom.position.set(x, 0, z); }
        ban = true;
    }
    // Dấu chân trên đường sẽ đi
    let chan_ = [], dsDuong = [];
    function datDuong(qua = []) {
        dsDuong = qua; if (!the) return; chan_.forEach(m => { m.visible = false; });
        let n = 0;
        for (let k = 1; k < qua.length; k++) { const [ax, az] = toaDo(qua[k - 1]), [bx, bz] = toaDo(qua[k]);
            for (const f of [.34, .66, 1]) {
                let m = chan_[n]; if (!m) { m = chan_[n] = new T.Mesh(new T.CircleGeometry(.24, 16), new T.MeshBasicMaterial({ color: '#3dff9a', transparent: true, depthTest: false, fog: false })); m.rotation.x = -PI / 2; m.renderOrder = 4; }
                if (m.parent !== the) the.add(m);
                m.visible = true; m.position.set(ax + (bx - ax) * f, .16, az + (bz - az) * f + .86); m.scale.setScalar(f === 1 ? 1.5 : 1); n++;
            }
        }
        ban = true;
    }

    function datLan(i) { lan.i = i; if (!lan.m) return; lan.m.visible = i >= 0; if (i >= 0) { const [x, z] = toaDo(i); lan.m.position.set(x - .78, 0, z + .72); } ban = true; }
    function bay(i, s) { // cập nhật một sạp
        trangThai[i] = s; const q = sap[i]; if (!q) return;
        const mo = !!s.hinh; q.mo.visible = mo || !!s.het; q.nghi.visible = !mo && !s.het;
        if (q.url !== (s.hinh || '')) {
            if (q.hang) { q.mo.remove(q.hang); q.hang.material.dispose(); q.hang = null; }
            q.url = s.hinh || '';
            if (s.hinh) { q.hang = tam(s.hinh, CO_BIEN, BAT[CAC_O[i].loai]); q.hang.position.set(0, .9, .08); q.mo.add(q.hang); q.moi = 0; }
        }
        q.tien.visible = mo && s.them > 0; lamMo(); ban = true;
    }

    // ==================== VÒNG VẼ ====================
    let moMan = false, khungHinh = 0, truoc = performance.now(), dong_ = false, gioHien = null, gioDich = 0, doGio = 1, denSang = 0, T0 = 0, lanVe = 0;
    const mauA = new T.Color(), mauB = new T.Color();
    function troiGio(k) {
        const a = gioHien || GIO[k], b = GIO[k], t = doGio;
        const tron = (x, y, mau) => mau.copy(mauA.set(x)).lerp(mauB.set(y), t);
        tron(a[0], b[0], canh.fog.color); may.setClearColor(canh.fog.color);
        tron(a[1], b[1], nang.color); nang.intensity = a[2] + (b[2] - a[2]) * t; tron(a[3], b[3], troi.color); tron(a[4], b[4], troi.groundColor); troi.intensity = a[5] + (b[5] - a[5]) * t;
        denSang = a[6] + (b[6] - a[6]) * t;
    }
    function datGio(k) { if (k === gioDich && gioHien) return; gioHien = doGio < 1 && gioHien ? gioHien : GIO[gioDich]; gioDich = k; doGio = 0; ban = true; }
    function ve1() { datMay(hien, rung); may.render(canh, cam); }
    function lap(now) {
        if (dong_) return;
        khungHinh = requestAnimationFrame(lap);
        if (!moMan) { truoc = now; return; } // còn đang dựng, chưa có gì để vẽ
        const dt = Math.min(.05, (now - truoc) / 1000); truoc = now;
        if (document.hidden) return;
        T0 += dt;
        const dangDien = viec.length > 0 || rung > 0 || lua.song > 0 || Math.abs(hien.d - dich.d) + Math.abs(hien.x - dich.x) + Math.abs(hien.z - dich.z) > .02;
        // lúc yên thì vẽ 30 hình một giây cho đỡ nóng máy
        lanVe += dt; if (!dangDien && !ban && lanVe < 1 / 31) return;
        const b = Math.min(.1, lanVe); lanVe = 0; ban = false;
        for (let i = viec.length - 1; i >= 0; i--) if (viec[i](b)) viec.splice(i, 1);
        const k = em(b, nhanh);
        hien.x += (dich.x - hien.x) * k; hien.z += (dich.z - hien.z) * k; hien.d += (dich.d - hien.d) * k;
        rung = Math.max(0, rung - b * .5);
        if (doGio < 1) { doGio = Math.min(1, doGio + b / 1.6); troiGio(gioDich); if (doGio >= 1) { gioHien = GIO[gioDich]; may.shadowMap.needsUpdate = true; } }
        if (!calm) {
            for (const q of sap) if (q?.hang) { q.moi = Math.min(1, (q.moi ?? 1) + b * 2.4); const s = CO_BIEN * (q.moi < 1 ? nhun(q.moi) : 1); q.hang.scale.setScalar(s); q.hang.position.y = .9 + Math.sin(T0 * 2.2 + q.bay) * .025; }
            for (const d of dong) { d.a += d.v * b; const x = d.cx + Math.cos(d.a) * d.rx, z = d.cz + Math.sin(d.a) * d.rz; d.m.rotation.y = Math.atan2(-Math.sin(d.a) * d.rx * Math.sign(d.v), Math.cos(d.a) * d.rz * Math.sign(d.v)); d.m.position.set(x, Math.abs(Math.sin(T0 * 6 + d.pha)) * .06, z); }
            for (const n of dan) if (!n.dang) { n.than.position.y = Math.sin(T0 * 2.6 + n.pha) * .025; n.nguoi.rotation.z = Math.sin(T0 * 1.7 + n.pha) * .012; }
            for (const n of dan) if (n.moc.visible) { n.moc.position.y = 2.55 + Math.sin(T0 * 5) * .14; n.moc.rotation.y += b * 3; }
            if (lan.m?.visible) { lan.m.position.y = Math.abs(Math.sin(T0 * 5)) * .22; lan.m.rotation.set(Math.sin(T0 * 10) * .08, Math.sin(T0 * 2.4) * .5, Math.sin(T0 * 5) * .1); }
            if (Math.random() < b * 9) giay.phun(noi[0] + ngau(-.2, .2), noi[1] + .1, noi[2] + ngau(-.2, .2), 1, { mau: ['#fff6ea', '#e8e0e4'], luc: .15, len: .7, co: .2, song: 1.1, nang: -.5, keo: .4 });
            if (Math.random() < b * (nhe ? 2 : 5)) giay.phun(hien.x + ngau(-7, 7), ngau(4, 6), hien.z + ngau(-7, 5), 1, { mau: ['#ff9ec0', '#ffd23a', '#ff7aa8'], luc: .3, len: -.3, co: .17, song: 4.5, nang: .55, keo: .7 });
            if (gioDich === 4 && (hoaCho -= b) <= 0) { hoaCho = ngau(.8, 2); phaoHoa(1); }
        }
        vongSang.forEach(m => { if (!m.visible) return; const s = 1 + (m.userData.k === 'chon' ? .06 : .035) * Math.sin(T0 * 7); m.scale.set(s, s, 1); m.material.opacity = m.userData.k === 'toi' ? .75 + .25 * Math.sin(T0 * 7) : 1; m.userData.mui.position.z = 2.45 + Math.abs(Math.sin(T0 * 5)) * .3; });
        if (vang?.nhom.visible && !calm) { vang.thoi.rotation.y += b * 2.2; vang.thoi.position.y = 2.6 + Math.sin(T0 * 3) * .1; }
        chan_.forEach((m, i) => { if (m.visible) m.material.opacity = calm ? .9 : .45 + .5 * Math.max(0, Math.sin(T0 * 6 - i * .5)); });
        denQuang.forEach((q, i) => { q.material.opacity = denSang * (.5 + .08 * Math.sin(T0 * 3 + i)); });
        lua.chay(b); giay.chay(b);
        ve1();
        // máy quay đã đi (kể cả do người chơi kéo) thì báo để đặt lại nút các ô
        if (Math.abs(daBao[0] - hien.x) + Math.abs(daBao[1] - hien.z) + Math.abs(daBao[2] - hien.d) > .004 || rung > 0) { daBao = [hien.x, hien.z, hien.d]; doi(); }
    }
    canvas.addEventListener('webglcontextrestored', () => { may.shadowMap.needsUpdate = true; ban = true; }); // máy lấy lại card đồ hoạ thì nướng lại bóng
    khungHinh = requestAnimationFrame(lap);
    // Tab bị ẩn hay cửa sổ bị che thì vòng vẽ dừng, mà màn chơi còn đợi diễn xong: lúc ấy cho các việc đang diễn xong luôn.
    const giuNhip = setInterval(() => { if (!document.hidden && performance.now() - truoc < 300) return; for (let i = viec.length - 1; i >= 0; i--) if (viec[i](1e3)) viec.splice(i, 1); }, 250);

    return {
        khung: doKhung,
        chuanBi,
        get thongKe() { return { ...may.info.render }; },
        /** Chỗ của ô i trên màn hình (px trong khung vẽ). */
        o(i) {
            const [x, z] = toaDo(i), [trai] = chieu(x - 1.04, 0, z), [phai] = chieu(x + 1.04, 0, z), tren = chieu(x, 1.5, z - .55)[1], duoi = chieu(x, 0, z + 1.02)[1];
            return { x: trai, y: tren, w: phai - trai, h: duoi - tren };
        },
        sap: bay,
        lay(i) { if (trangThai[i]) bay(i, { ...trangThai[i], hinh: null, het: true, them: 0 }); },
        lan: datLan,
        vang: datVang,
        duong: datDuong,
        /** Cạnh một ô trên màn hình đang rộng bao nhiêu px: để biết lúc nào đủ chỗ ghi chữ. */
        get co() { return chieu(hien.x + COT / 2, 0, hien.z)[0] - chieu(hien.x - COT / 2, 0, hien.z)[0]; },
        ngua(ds) { conNgua = ds.map(x => ({ ...x })); datNgua(); },
        sang(ds) { dsSang = ds; datSang(); },
        phi,
        /** Đưa máy tới mấy ô này; không đưa gì thì về toàn cảnh. */
        nhin(ds, sat, tren) { ve_(ds?.length ? nhinO(ds, sat, tren) : tren ? nhinO(CAC_O.map((_, i) => i), 1, tren) : toan); },
        get tuDo() { return tay; },
        keo, phong,
        gio: datGio,
        vaCham,
        no(i) { const [x, z] = toaDo(i); rung = .32; lua.phun(x, .8, z + .4, 90, { mau: ['#ff3b22', '#ffb02a', '#fff2c0'], luc: 5.5, len: 1.8, co: .3, song: .8, nang: 7 }); giay.phun(x, .5, z + .4, 80, { mau: ['#e3161d', '#ff3b30', '#b80d15', '#ffd25a'], luc: 5, len: 3, co: .18, song: 1.8, nang: 8, keo: 1 }); },
        xu(i, n = 26) { const [x, z] = toaDo(i); lua.phun(x, 1.2, z + .3, n, { mau: ['#ffd263', '#fff2c0', '#ffb02a'], luc: 2.6, len: 2.6, co: .2, song: .8, nang: 8 }); },
        mung(i) { const [x, z] = i >= 0 ? toaDo(i) : [hien.x, hien.z]; giay.phun(x, 2.2, z, 90, { mau: ['#e3161d', '#ffd25a', '#22c58a', '#4f8dff', '#ff86ac'], luc: 4.5, len: 3, co: .2, song: 2.2, nang: 5, keo: 1, rong: 1 }); phaoHoa(3); },
        phaoHoa,
        dong() { dong_ = true; cancelAnimationFrame(khungHinh); clearInterval(giuNhip); the?.traverse(o => o.geometry?.dispose?.()); may.dispose(); may.forceContextLoss?.(); }
    };
}
