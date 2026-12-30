// Cảnh 3D của "Nổ Như Pháo": đêm giao thừa, chiếu hoa giữa sân, họ hàng ngồi quanh mâm, giữa mâm là dây pháo.
// Mọi hình đều dựng bằng code (không tải mô hình); vẽ bằng three.js (giấy phép MIT). Trục: y lên, người chơi ngồi phía +z.
import * as T from './three.js?v=188';

const PI = Math.PI, TAU = PI * 2;
const kep = (v, a, b) => Math.max(a, Math.min(b, v));
const em = (dt, k) => 1 - Math.exp(-dt * k);
const raNhanh = t => 1 - (1 - t) ** 3;
const nhun = t => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const ngau = (a, b) => a + Math.random() * (b - a);

// ---------- Hình khối (bản three.js rút gọn không có sẵn nên tự dựng) ----------
function khoi(pos, nor, idx, uv) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(nor), 3));
    if (uv) g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx); return g;
}
/** Tiện tròn: đường viền [bán kính, cao] đi từ dưới lên. */
function xoay(vien, n = 28) {
    const P = vien.length, pos = [], nor = [], uv = [], idx = [];
    const phap = vien.map((_, i) => { const a = vien[Math.max(0, i - 1)], b = vien[Math.min(P - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
    for (let j = 0; j <= n; j++) {
        const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a);
        for (let i = 0; i < P; i++) { const [r, y] = vien[i]; pos.push(r * s, y, r * c); nor.push(phap[i][0] * s, phap[i][1], phap[i][0] * c); uv.push(j / n, i / (P - 1)); }
    }
    for (let j = 0; j < n; j++) for (let i = 0; i < P - 1; i++) { const a = j * P + i, b = a + P; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    return khoi(pos, nor, idx, uv);
}
/** Ống đi qua các điểm; r là số hoặc hàm theo 0..1. */
function ong(diem, r, n = 8) {
    const P = diem.map(p => new T.Vector3(...p)), pos = [], nor = [], idx = [];
    let nn = null;
    for (let i = 0; i < P.length; i++) {
        const t = P[Math.min(P.length - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
        nn ||= Math.abs(t.y) < .9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0);
        nn = nn.sub(t.clone().multiplyScalar(nn.dot(t))).normalize();
        const bi = t.clone().cross(nn), rr = typeof r === 'function' ? r(i / (P.length - 1)) : r;
        for (let j = 0; j <= n; j++) {
            const a = j / n * TAU, v = nn.clone().multiplyScalar(Math.cos(a)).add(bi.clone().multiplyScalar(Math.sin(a)));
            nor.push(v.x, v.y, v.z); pos.push(P[i].x + v.x * rr, P[i].y + v.y * rr, P[i].z + v.z * rr);
        }
    }
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    return khoi(pos, nor, idx);
}
const cung = (rx, ry, a0, a1, n = 14, z = 0, cong = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * rx, Math.sin(a) * ry, z - cong * (Math.cos(a) * Math.cos(a))]; });
/** Hộp bo cạnh. */
function hopTron(w, h, d, r) {
    const pos = [], nor = [], idx = [], nua = [w / 2, h / 2, d / 2];
    const nac = a => [-a, -a + r * .3, -a + r, 0, a - r, a - r * .3, a];
    for (let k = 0; k < 3; k++) for (const dau of [1, -1]) {
        const u = (k + 1) % 3, v = (k + 2) % 3, U = nac(nua[u]), V = nac(nua[v]), goc = pos.length / 3, m = V.length;
        for (const a of U) for (const b of V) {
            const p = [0, 0, 0]; p[k] = dau * nua[k]; p[u] = a; p[v] = b;
            const c = p.map((x, i) => kep(x, -nua[i] + r, nua[i] - r)), e = p.map((x, i) => x - c[i]), l = Math.hypot(...e) || 1;
            pos.push(...c.map((x, i) => x + e[i] / l * r)); nor.push(...e.map(x => x / l));
        }
        for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < m - 1; j++) {
            const a = goc + i * m + j, b = a + m;
            dau > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
    }
    return khoi(pos, nor, idx);
}
function sao(R = 1, r = .45, canh = 5) {
    const pos = [0, 0, 0], nor = [0, 0, 1], idx = [];
    for (let i = 0; i < canh * 2; i++) { const a = i / canh * PI + PI / 2, q = i % 2 ? r : R; pos.push(Math.cos(a) * q, Math.sin(a) * q, 0); nor.push(0, 0, 1); idx.push(0, i + 1, (i + 1) % (canh * 2) + 1); }
    return khoi(pos, nor, idx);
}

// ---------- Tranh vẽ lên canvas ----------
function tranh(w, h, ve) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); ve(x, w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData = { c, x, ve: () => { x.clearRect(0, 0, w, h); ve(x, w, h); t.needsUpdate = true; } }; return t;
}
const khoAnh = {};
function napAnh(url, xong) { // ảnh có sẵn của trang (hình nặn 3D), vẽ lại lên canvas khi tải xong
    let a = khoAnh[url];
    if (!a) { a = khoAnh[url] = new Image(); a.cho = []; a.onload = () => { a.cho.forEach(f => f()); a.cho = []; }; a.src = url; }
    if (a.complete && a.naturalWidth) xong(); else a.cho.push(xong);
    return a;
}

export const MON_ANH = ['banhchung', 'hoamai', 'lixi', 'de'];
export const CON_ANH = ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'];
const HINH = n => `art/3d/h-${n}.webp?v=tro7`;

export const NGUOI = { // theo đúng bộ hình họ hàng của trang (tools/art3d/tro.py)
    ba: { toc: '#e9e4de', ao: '#7b2fa8', quan: '#2b1540' }, bac: { toc: '#d8d8d4', ao: '#1f56b8', quan: '#1c2333' },
    chu: { toc: '#24140e', ao: '#0f8a55', quan: '#22302a' }, co: { toc: '#2b140c', ao: '#ff5f90', quan: '#3a2030' },
    ti: { toc: '#22130d', ao: '#f4a51c', quan: '#31406a' }, na: { toc: '#2a130b', ao: '#e23a34', quan: '#4a2230' },
    hai: { toc: '#1d1512', ao: '#e5661a', quan: '#24324a' }, tu: { toc: '#20110c', ao: '#12979c', quan: '#173438' }
};

export function dungCanh(canvas, { nhe = false, calm = false, ten = { mon: ['Bánh chưng', 'Hoa mai', 'Lì xì', 'Dê Lộc'], con: ['Nai', 'Bầu', 'Gà', 'Cá', 'Cua', 'Tôm'] }, onNo = null, onTieng = null } = {}) {
    const may = new T.WebGLRenderer({ canvas, antialias: !nhe, powerPreference: 'high-performance' });
    may.outputColorSpace = T.SRGBColorSpace; may.toneMapping = T.NeutralToneMapping; may.toneMappingExposure = 1.05;
    const canh = new T.Scene(); canh.fog = new T.Fog('#12092a', 16, 34);
    const cam = new T.PerspectiveCamera(36, 1, .2, 120);
    let lang = false; // đang tính bù lúc không vẽ thì đừng kêu dồn một lượt
    const keu = (ten2, o) => { if (!lang) onTieng?.(ten2, o); };

    // ---------- Ánh sáng ----------
    const troi = new T.HemisphereLight('#a9a6ff', '#5a2014', 1.35); canh.add(troi);
    const trang = new T.DirectionalLight('#ffe2b4', 1.9); trang.position.set(3.5, 8, 6); canh.add(trang, trang.target);
    const den = new T.PointLight('#ff8a3a', 14, 14, 2); den.position.set(0, 3.6, .4); canh.add(den);
    const chop = new T.PointLight('#ffd27a', 0, 16, 1.6); chop.position.set(0, 2, 0); canh.add(chop);
    { // một căn phòng nhỏ để đồ bóng, đồ vàng có cái mà phản chiếu
        const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(8, 16, 12), new T.MeshBasicMaterial({ color: '#3a1d2c', side: T.BackSide })));
        for (const [x, y, z, r, c] of [[-4, 5, 3, 2, '#fff2d8'], [5, 4, -2, 1.4, '#ffb35a'], [0, 6, -4, 2, '#c8d0ff'], [-5, 0, -4, 1.4, '#ff5a3a'], [3, 1, 6, 1.8, '#ffe6c0']]) { const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(4) })); m.position.set(x, y, z); s.add(m); }
        const p = new T.PMREMGenerator(may); canh.environment = p.fromScene(s, .05).texture; canh.environmentIntensity = .6; p.dispose();
    }
    const chat = new Map();
    function mau(c, nham = .48, them = {}) { // chất liệu dùng chung theo màu
        const k = c + nham + JSON.stringify(them); if (!chat.has(k)) chat.set(k, new T.MeshStandardMaterial({ color: c, roughness: nham, metalness: 0, ...them })); return chat.get(k);
    }
    const vang = mau('#ffc445', .28, { metalness: .75 });
    function dat(g, m, x = 0, y = 0, z = 0, cha = canh) { const o = new T.Mesh(g, m); o.position.set(x, y, z); cha.add(o); return o; }
    const nhom = (x = 0, y = 0, z = 0, cha = canh) => { const g = new T.Group(); g.position.set(x, y, z); cha.add(g); return g; };
    const G = { cau: new T.SphereGeometry(1, 24, 18), cauNhe: new T.SphereGeometry(1, 12, 9), tru: new T.CylinderGeometry(1, 1, 1, 16), non: new T.CylinderGeometry(0, 1, 1, 12), tron: new T.CircleGeometry(1, 24) };
    function cau(r, m, x, y, z, cha, sx = 1, sy = 1, sz = 1, nhe2 = false) { const o = dat(nhe2 ? G.cauNhe : G.cau, m, x, y, z, cha); o.scale.set(r * sx, r * sy, r * sz); return o; }
    function tru(r, h, m, x, y, z, cha) { const o = dat(G.tru, m, x, y, z, cha); o.scale.set(r, h, r); return o; }

    // ---------- Trời đêm, sân, chiếu ----------
    const troiMat = new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, fog: false,
        vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.04,.012,.07),vec3(.003,.005,.028),smoothstep(-.05,.45,y));
            c+=vec3(.05,.012,.01)*smoothstep(.12,-.05,y);gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
            }`
    });
    const vom = dat(new T.SphereGeometry(60, 32, 16), troiMat); vom.frustumCulled = false;
    // Trời, sân, chiếu rộng nhất mà nằm sau mọi thứ: vẽ sau cùng thì chỗ bị che khỏi phải tô (ảnh y như cũ, card đồ họa nhẹ hơn).
    vom.renderOrder = 3;
    const dia = tranh(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const quang = (x, y, z, c, s, o = .5) => { const m = new T.Sprite(new T.SpriteMaterial({ map: dia, color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); canh.add(m); return m; };

    const gach = tranh(256, 256, (c, w, h) => {
        c.fillStyle = '#4a1d18'; c.fillRect(0, 0, w, h);
        for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const s = (x * 37 + y * 91) % 23; c.fillStyle = `rgb(${112 + s},${48 + s / 2},${38 + s / 3})`; c.beginPath(); c.roundRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28, 4); c.fill(); }
    });
    gach.wrapS = gach.wrapT = T.RepeatWrapping; gach.repeat.set(9, 9);
    const san = dat(new T.PlaneGeometry(44, 44), new T.MeshStandardMaterial({ map: gach, roughness: .9 })); san.rotation.x = -PI / 2; san.position.y = -.02; san.renderOrder = 2;

    const anhChieu = {};
    const chieuTex = tranh(1024, 1024, (c, w, h) => { // chiếu cói hoa: nền kem dệt sọc, viền đỏ, chữ song hỷ giữa
        c.fillStyle = '#e9d5a4'; c.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 6) { c.fillStyle = (y / 6) % 2 ? 'rgba(150,104,44,.16)' : 'rgba(255,246,212,.28)'; c.fillRect(0, y, w, 3); }
        for (let x = 0; x < w; x += 22) { c.fillStyle = 'rgba(132,92,40,.12)'; for (let y = (x % 44) / 4; y < h; y += 12) c.fillRect(x, y, 2, 6); }
        const a = anhChieu.tam, v = anhChieu.vien;
        if (a?.complete && a.naturalWidth) c.drawImage(a, w * .2, h * .2, w * .6, h * .6);
        if (v?.complete && v.naturalWidth) c.drawImage(v, 0, 0, w, h);
        else { c.strokeStyle = '#b3302b'; c.lineWidth = 46; c.strokeRect(34, 34, w - 68, h - 68); }
    });
    anhChieu.tam = napAnh('art/3d/chieu-tam.webp?v=la2', () => chieuTex.userData.ve());
    anhChieu.vien = napAnh('art/3d/chieu-vien.webp?v=la2', () => chieuTex.userData.ve());
    chieuTex.anisotropy = Math.min(8, may.capabilities.getMaxAnisotropy());
    const chieu = dat(new T.PlaneGeometry(9.6, 9.6), new T.MeshStandardMaterial({ map: chieuTex, roughness: .85 })); chieu.rotation.x = -PI / 2; chieu.position.set(0, 0, -.6); chieu.renderOrder = 1;

    // ---------- Mâm son và đồ trên mâm ----------
    const R = 2.02;
    dat(xoay([[0, 0], [R - .25, 0], [R - .12, .16], [R, .36], [R + .06, .42], [R - .02, .47], [R - .14, .42], [R - .2, .34], [0, .34]], 56), mau('#8a1016', .26));
    const vanMam = tranh(512, 512, (c, w) => {
        const m = w / 2; c.fillStyle = '#9d1219'; c.beginPath(); c.arc(m, m, m, 0, TAU); c.fill();
        c.strokeStyle = 'rgba(255,200,90,.75)'; c.fillStyle = 'rgba(255,200,90,.75)';
        for (const [r, l] of [[m * .97, 5], [m * .9, 2], [m * .5, 3], [m * .44, 1.5]]) { c.lineWidth = l; c.beginPath(); c.arc(m, m, r, 0, TAU); c.stroke(); }
        for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; c.save(); c.translate(m + Math.cos(a) * m * .7, m + Math.sin(a) * m * .7); c.rotate(a); c.beginPath(); for (let k = 0; k < 5; k++) { const b = k / 5 * TAU; c.ellipse(Math.cos(b) * 9, Math.sin(b) * 9, 8, 5, b, 0, TAU); } c.fill(); c.restore(); }
    });
    const mat = dat(new T.CircleGeometry(R - .18, 56), new T.MeshStandardMaterial({ map: vanMam, roughness: .34 }), 0, .345, 0); mat.rotation.x = -PI / 2;
    const vienVang = dat(ong(cung(R + .03, R + .03, 0, TAU, 72).map(([x, y]) => [x, 0, y]), .025, 6), vang, 0, .43, 0);
    const MAT_MAM = .35;

    function banhChung(x, z, q) { const g = nhom(x, MAT_MAM, z); g.rotation.y = q; dat(hopTron(.42, .16, .42, .05), mau('#2f7d2a', .55), 0, .09, 0, g); for (const d of [-.1, .1]) { dat(hopTron(.035, .175, .44, .012), mau('#e7d394', .6), d, .09, 0, g); dat(hopTron(.44, .175, .035, .012), mau('#e7d394', .6), 0, .09, d, g); } dat(hopTron(.14, .02, .14, .008), mau('#d8141b', .4), 0, .178, 0, g).rotation.y = PI / 4; }
    function khayMut(x, z) { const g = nhom(x, MAT_MAM, z); dat(xoay([[0, 0], [.24, 0], [.3, .09], [.27, .1], [.22, .035], [0, .035]], 6), mau('#c8141b', .25), 0, 0, 0, g); const c = ['#ff9a2a', '#ffd84a', '#ff5f90', '#9ed04a', '#fff3da', '#c33bd6']; for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .03 + (i % 5) * .036; cau(.045, mau(c[i % c.length], .3), Math.cos(a) * r, .075, Math.sin(a) * r, g, 1, .75, 1, true); } }
    function hatDua(x, z) { const g = nhom(x, MAT_MAM, z); dat(xoay([[0, 0], [.15, 0], [.23, .07], [.2, .08], [0, .025]], 20), mau('#f4efe2', .2), 0, 0, 0, g); for (let i = 0; i < 26; i++) { const a = i * 2.39, r = Math.sqrt(i / 26) * .15; const h = cau(.028, mau(i % 3 ? '#b3121a' : '#2a0e10', .25), Math.cos(a) * r, .05 + (1 - r / .15) * .025, Math.sin(a) * r, g, 1, .35, 1.5, true); h.rotation.y = a; } }
    function amTra(x, z) { const g = nhom(x, MAT_MAM, z); const su = mau('#f7f1e4', .16), lam = mau('#1f56b8', .2); cau(.19, su, 0, .17, 0, g, 1, .85, 1); dat(ong(cung(.19, .19, 0, TAU, 32).map(([a, b]) => [a, 0, b]), .012, 6), lam, 0, .17, 0, g); dat(ong([[.16, .16, 0], [.27, .2, 0], [.33, .3, 0]], k => .035 - k * .018), su, 0, 0, 0, g); dat(ong(cung(.09, .09, PI / 2, PI * 1.5).map(([a, b]) => [a - .18, b + .17, 0]), .022), su, 0, 0, 0, g); cau(.04, vang, 0, .35, 0, g); for (const [cx, cz] of [[.3, .22], [.08, .32]]) dat(xoay([[0, 0], [.045, 0], [.08, .09], [.068, .09], [.04, .02], [0, .02]], 16), su, cx, 0, cz, g); }
    banhChung(-1.3, -.82, .5); banhChung(-1.5, -.55, -.2); khayMut(1.38, -.75); hatDua(1.62, -.05); amTra(-1.62, .08);

    // ---------- Đèn lồng, câu đối, đào, quất ----------
    const denLong = [];
    function long(x, y, z, s) {
        const g = nhom(x, y, z); g.scale.setScalar(s);
        dat(xoay([[0, -.34], [.16, -.34], [.34, -.2], [.42, 0], [.34, .2], [.16, .34], [0, .34]], 20), mau('#e3161d', .35, { emissive: new T.Color('#a80808'), emissiveIntensity: .75 }), 0, -.45, 0, g);
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; dat(ong([[.16, -.34], [.345, -.2], [.428, 0], [.345, .2], [.16, .34]].map(([r, h]) => [Math.sin(a) * r, h, Math.cos(a) * r]), .008, 4), vang, 0, -.45, 0, g); }
        tru(.17, .08, vang, 0, -.08, 0, g); tru(.17, .08, vang, 0, -.82, 0, g); tru(.008, .14, vang, 0, .03, 0, g);
        for (let i = 0; i < 7; i++) tru(.01, .3, mau('#ffc445', .5), (i - 3) * .028, -1.02, Math.sin(i * 2) * .03, g);
        const q = quang(x, y - .45 * s, z + .2, '#ff6a2a', 1.9 * s, .34); denLong.push({ g, q, pha: ngau(0, 6) });
    }
    long(-2.45, 4.35, -3.3, .9); long(2.45, 4.35, -3.3, .9); long(-4.6, 3.9, -4.4, .8); long(4.6, 3.9, -4.4, .8); long(0, 5.05, -4.6, .62);
    dat(ong([[-7, 4.6, -4.8], [-4.6, 3.93, -4.4], [-2.45, 4.38, -3.3], [-1.2, 4.75, -3.9], [0, 5.07, -4.6], [1.2, 4.75, -3.9], [2.45, 4.38, -3.3], [4.6, 3.93, -4.4], [7, 4.6, -4.8]], .012, 5), mau('#2a1208', .8));
    function cauDoi(x, chu) {
        const g = nhom(x, 0, -5.3); g.rotation.y = x < 0 ? .18 : -.18;
        tru(.09, 4.2, mau('#4a220c', .6), 0, 2.1, -.08, g);
        const t = tranh(128, 512, (c, w, h) => { c.fillStyle = '#b80d15'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd25a'; c.lineWidth = 7; c.strokeRect(9, 9, w - 18, h - 18); c.fillStyle = '#ffdf7a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Phudu, "Be Vietnam Pro", sans-serif'; const tu = chu.split(' '); tu.forEach((s, i) => c.fillText(s, w / 2, 62 + i * (h - 124) / Math.max(1, tu.length - 1), w - 30)); });
        document.fonts?.load('700 44px Phudu').then(() => t.userData.ve()).catch(() => {});
        dat(new T.PlaneGeometry(.66, 2.64), new T.MeshStandardMaterial({ map: t, roughness: .55, emissive: new T.Color('#3a0404'), emissiveIntensity: .6 }), 0, 2.3, .03, g);
    }
    cauDoi(-3.95, 'TẾT ĐẾN CƯỜI VANG NHÀ'); cauDoi(3.95, 'XUÂN SANG NỔ RỘN SÂN');
    function hoaDao(x, z, s) {
        const g = nhom(x, 0, z); g.scale.setScalar(s); const go = mau('#4a2414', .8);
        dat(xoay([[0, 0], [.3, 0], [.42, .24], [.36, .62], [.2, .74], [.25, .84], [.2, .86], [0, .86]], 24), mau('#1f56b8', .2), 0, 0, 0, g);
        const nhanh = [[[0, .8, 0], [.05, 1.5, 0], [-.25, 2.1, .1], [-.2, 2.8, 0]], [[.03, 1.4, 0], [.45, 1.9, .1], [.75, 2.55, 0]], [[-.2, 2.05, .1], [-.75, 2.4, .15], [-1.05, 2.9, .1]], [[.4, 1.85, .1], [.9, 1.95, .25], [1.25, 2.25, .2]]];
        nhanh.forEach(n => dat(ong(n, k => .06 - k * .045, 6), go, 0, 0, 0, g));
        const hoa = sao(1, .72, 5), hong = mau('#ff86ac', .5, { emissive: new T.Color('#5a1030'), emissiveIntensity: .45, side: T.DoubleSide }), sam = mau('#ff5f8e', .5, { emissive: new T.Color('#4a0820'), emissiveIntensity: .45, side: T.DoubleSide }), nhuy = mau('#ffe27a', .4);
        let k = 0; nhanh.forEach(n => { for (let i = 1; i < n.length; i++) for (let j = 0; j < 7; j++) { const t = (j + .5) / 7, p = n[i - 1].map((v, q) => v + (n[i][q] - v) * t); k++; const b = dat(hoa, k % 3 ? hong : sam, p[0] + Math.sin(k * 7.3) * .13, p[1] + Math.cos(k * 3.1) * .12, p[2] + .08 + Math.sin(k * 1.7) * .08, g); b.scale.setScalar(.055 + (k % 4) * .012); b.rotation.set(Math.sin(k) * .5, Math.cos(k * 2) * .5, k); if (k % 3 === 0) cau(.018, nhuy, b.position.x, b.position.y, b.position.z + .02, g, 1, 1, 1, true); } });
    }
    function cayQuat(x, z, s) {
        const g = nhom(x, 0, z); g.scale.setScalar(s);
        dat(xoay([[0, 0], [.34, 0], [.46, .5], [.5, .56], [.42, .58], [.4, .52], [0, .52]], 20), mau('#b3121a', .24), 0, 0, 0, g); tru(.06, .5, mau('#4a2414', .8), 0, .76, 0, g);
        const la = [mau('#1f7a34', .6), mau('#2e9a3e', .55), mau('#17622c', .65)], qua = mau('#ff8c1a', .24, { emissive: new T.Color('#5a2400'), emissiveIntensity: .35 });
        for (let i = 0; i < 46; i++) { const t = i / 46, y = .95 + t * 1.45, r = (1 - t) * .62 + .1, a = i * 2.4; cau(.17 - t * .05, la[i % 3], Math.cos(a) * r * .72, y, Math.sin(a) * r * .72, g, 1, .8, 1, true); if (i % 3 === 1) cau(.07, qua, Math.cos(a) * (r * .72 + .17), y - .03, Math.sin(a) * (r * .72 + .17), g, 1, 1, 1, true); }
        cau(.07, vang, 0, 2.55, 0, g);
    }
    hoaDao(-4.35, -3.5, 1.05); cayQuat(4.3, -3.4, 1.15);
    // Nhà ngói phía sau sân: tường vôi, mái đỏ, cửa gỗ, đèn trong nhà hắt ra
    const ngoi = tranh(256, 128, (c, w, h) => { c.fillStyle = '#5c1c17'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10 - 20; x < w; x += 20) { c.fillStyle = y % 32 ? '#8a2f22' : '#99372a'; c.beginPath(); c.moveTo(x + 1, y); c.lineTo(x + 19, y); c.arc(x + 10, y + 6, 9.5, 0, PI); c.fill(); } });
    ngoi.wrapS = ngoi.wrapT = T.RepeatWrapping;
    function mai(w, y, z, cha) { // hai mái dốc và nóc
        for (const s2 of [1, -1]) { const t = ngoi.clone(); t.needsUpdate = true; t.repeat.set(w / 2.2, 1); const m = dat(new T.PlaneGeometry(w, 1.5), new T.MeshStandardMaterial({ map: t, roughness: .7, side: T.DoubleSide }), 0, y + .5, z + s2 * .55, cha); m.rotation.x = -s2 * .82; }
        dat(hopTron(w + .2, .16, .2, .06), mau('#3a100c', .7), 0, y + 1.02, z, cha);
        for (const s2 of [-1, 1]) cau(.14, mau('#3a100c', .7), s2 * (w / 2 + .1), y + 1.1, z, cha, 1, 1.3, 1);
    }
    for (const [x, w, h, zz] of [[-7.6, 3.4, 1.7, -11], [0, 6.2, 2.1, -12], [7.6, 3.4, 1.8, -11]]) {
        const g = nhom(x, 0, zz);
        dat(hopTron(w, h, 1, .06), mau('#b98a45', .85), 0, h / 2, 0, g); mai(w + .7, h, 0, g);
        const cua = x === 0 ? [-1.9, 0, 1.9] : [0];
        for (const dx of cua) {
            dat(new T.PlaneGeometry(1.15, 1.55), new T.MeshBasicMaterial({ color: '#ffb04a', fog: false }), dx, .78, .52, g);
            for (const s2 of [-1, 1]) { const c2 = dat(hopTron(.5, 1.55, .06, .02), mau('#4a200e', .6), dx + s2 * .42, .78, .56, g); c2.rotation.y = s2 * .5; }
            dat(new T.PlaneGeometry(1.3, .2), new T.MeshBasicMaterial({ color: '#c8141b', fog: false }), dx, 1.68, .53, g);
            for (const s2 of [-1, 1]) dat(new T.PlaneGeometry(.14, 1.3), new T.MeshBasicMaterial({ color: '#c8141b', fog: false }), dx + s2 * .78, .9, .53, g);
        }
        quang(x, .9, zz + 1.2, '#ff9a3a', w * .9, .22);
    }

    // ---------- Hạt sáng, khói, xác pháo, pháo hoa ----------
    const SO = nhe ? 240 : 640, hat = { p: new Float32Array(SO * 3), v: new Float32Array(SO * 3), c: new Float32Array(SO * 3), s: new Float32Array(SO), l: new Float32Array(SO), t: new Float32Array(SO), g: new Float32Array(SO), k: new Float32Array(SO), i: 0 };
    const gHat = new T.BufferGeometry(); const thuoc = (a, n) => { const at = new T.BufferAttribute(a, n); at.setUsage(T.DynamicDrawUsage); return at; };
    gHat.setAttribute('position', thuoc(hat.p, 3)); gHat.setAttribute('mau', thuoc(hat.c, 3)); gHat.setAttribute('co', thuoc(hat.s, 1));
    const mHat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao: { value: 800 } }, vertexShader: 'attribute vec3 mau;attribute float co;varying vec3 vM;uniform float cao;void main(){vM=mau;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(160.,co*cao/max(.5,-q.z));}', fragmentShader: 'varying vec3 vM;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,r);gl_FragColor=vec4(vM*(a*a+.7*smoothstep(.4,0.,r)),1.);}' });
    const diem = new T.Points(gHat, mHat); diem.frustumCulled = false; canh.add(diem);
    const mauTam = new T.Color();
    function phun(x, y, z, n, { mau: m = ['#ffd263'], luc = 3, len = 1.6, co = .12, song = .6, nang = 7, keo = 1.2 } = {}) {
        if (nhe || calm) n = Math.ceil(n * .5);
        for (let k = 0; k < n; k++) { const i = hat.i = (hat.i + 1) % SO, a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), q = luc * ngau(.35, 1); hat.p.set([x, y, z], i * 3); hat.v.set([Math.cos(a) * Math.sin(b) * q, Math.sin(a) * Math.sin(b) * q + len, Math.cos(b) * q], i * 3); mauTam.set(m[k % m.length]); hat.c.set([mauTam.r, mauTam.g, mauTam.b], i * 3); hat.s[i] = co * ngau(.6, 1.4); hat.l[i] = hat.t[i] = song * ngau(.6, 1.3); hat.g[i] = nang; hat.k[i] = keo; }
    }
    function hatChay(dt) {
        for (let i = 0; i < SO; i++) {
            if (hat.t[i] <= 0) { hat.s[i] = 0; continue; }
            hat.t[i] -= dt; const k = i * 3, h = Math.max(0, 1 - hat.k[i] * dt); hat.v[k + 1] -= hat.g[i] * dt;
            for (let q = 0; q < 3; q++) { hat.v[k + q] *= h; hat.p[k + q] += hat.v[k + q] * dt; }
            if (hat.t[i] < hat.l[i] * .5) hat.s[i] *= Math.max(0, 1 - dt * 3.5);
        }
        for (const a of ['position', 'mau', 'co']) gHat.attributes[a].needsUpdate = true;
    }
    const khoiTex = tranh(128, 128, (c, w) => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = (i / 26) * 34, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, g = c.createRadialGradient(x, y, 0, x, y, 30); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
    const khoiKho = Array.from({ length: nhe ? 14 : 26 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: khoiTex, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; canh.add(s); return { s, t: 0, l: 1, v: new T.Vector3(), c0: 1, c1: 2, o: .6 }; });
    let khoiI = 0;
    function khoiBay(x, y, z, n, { mau: m = '#cfc3c8', co = 1, lan = .6, song = 1.6, o = .55, len = .5 } = {}) {
        for (let k = 0; k < n; k++) { const q = khoiKho[khoiI = (khoiI + 1) % khoiKho.length]; q.s.visible = true; q.s.material.color.set(m); q.s.position.set(x + ngau(-.2, .2), y + ngau(-.15, .15), z + ngau(-.2, .2)); q.v.set(ngau(-lan, lan), ngau(.1, len), ngau(-lan, lan)); q.t = q.l = song * ngau(.7, 1.3); q.c0 = co * .4; q.c1 = co * ngau(1.1, 1.7); q.o = o; }
    }
    function khoiChay(dt) {
        for (const q of khoiKho) { if (q.t <= 0) continue; q.t -= dt; const p = 1 - Math.max(0, q.t) / q.l; q.s.position.addScaledVector(q.v, dt); q.v.multiplyScalar(1 - dt * 1.5); q.s.scale.setScalar(q.c0 + (q.c1 - q.c0) * raNhanh(p)); q.s.material.opacity = q.o * Math.min(1, p * 8) * (1 - p); if (q.t <= 0) q.s.visible = false; }
    }
    // Xác pháo đỏ rơi xuống chiếu và nằm lại: càng chơi lâu sân càng ra Tết.
    const XAC = nhe ? 220 : 520, xacGeo = new T.PlaneGeometry(.11, .065), xacMat = new T.MeshStandardMaterial({ roughness: .6, side: T.DoubleSide, emissive: new T.Color('#3a0306'), emissiveIntensity: .5 });
    const xac = new T.InstancedMesh(xacGeo, xacMat, XAC); xac.instanceMatrix.setUsage(T.DynamicDrawUsage); xac.frustumCulled = false; canh.add(xac);
    const xacDl = Array.from({ length: XAC }, () => ({ song: false, p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), w: new T.Vector3() }));
    const tam = new T.Object3D(); tam.scale.setScalar(0); tam.updateMatrix(); for (let i = 0; i < XAC; i++) { xac.setMatrixAt(i, tam.matrix); xac.setColorAt(i, new T.Color('#e3161d')); } let xacI = 0, xacDong = true;
    function phaoGiay(x, y, z, n, luc = 2.4, mauXac = ['#e3161d', '#ff3b30', '#b80d15', '#ff6a5a', '#ffd25a']) {
        if (nhe || calm) n = Math.ceil(n * .6);
        for (let k = 0; k < n; k++) { const i = xacI = (xacI + 1) % XAC, q = xacDl[i], a = Math.random() * TAU, m = luc * ngau(.2, 1); q.song = true; q.p.set(x, y, z); q.v.set(Math.cos(a) * m, ngau(.6, luc * 1.15), Math.sin(a) * m); q.r.set(ngau(0, 6), ngau(0, 6), ngau(0, 6)); q.w.set(ngau(-9, 9), ngau(-9, 9), ngau(-9, 9)); xac.setColorAt(i, mauTam.set(mauXac[k % mauXac.length])); }
        xac.instanceColor.needsUpdate = true; xacDong = true;
    }
    function xacChay(dt) {
        if (!xacDong) return; let con = false;
        for (let i = 0; i < XAC; i++) {
            const q = xacDl[i]; if (!q.song) continue;
            q.v.y -= 7 * dt; q.v.multiplyScalar(1 - dt * 1.6); q.p.addScaledVector(q.v, dt); q.r.x += q.w.x * dt; q.r.y += q.w.y * dt; q.r.z += q.w.z * dt;
            const trenMam = Math.hypot(q.p.x, q.p.z) < R - .15, san2 = (trenMam ? MAT_MAM : 0) + .012 + (i % 7) * .0015;
            if (q.p.y <= san2) { q.p.y = san2; q.song = false; q.r.set(-PI / 2, 0, q.r.z); }
            else con = true;
            tam.position.copy(q.p); tam.rotation.copy(q.r); tam.scale.setScalar(1); tam.updateMatrix(); xac.setMatrixAt(i, tam.matrix);
        }
        xac.instanceMatrix.needsUpdate = true; xacDong = con;
    }
    let phaoHoaCho = 2, phaoHoaDay = 0;
    const MAU_HOA = [['#ffd263', '#fff2c0'], ['#ff5a6a', '#ffd0d4'], ['#6ae0ff', '#e0f8ff'], ['#8aff7a', '#e8ffd8'], ['#ff8cf0', '#ffe0fa'], ['#ff9a3a', '#ffe2a8']];
    function noHoa() { const x = ngau(-9, 9), y = ngau(5.2, 8), z = ngau(-14, -10), m = MAU_HOA[Math.floor(Math.random() * MAU_HOA.length)]; phun(x, y, z, 54, { mau: m, luc: 4.2, len: .4, co: .3, song: 1.3, nang: 1.8, keo: 1.5 }); quang0.position.set(x, y, z); quang0.material.color.set(m[0]); quang0.userData.t = .5; keu('phaohoa'); }
    const quang0 = quang(0, 6, -12, '#ffffff', 7, 0); quang0.userData.t = 0;
    { // sao đêm
        const n = 90, p = new Float32Array(n * 3), c = new Float32Array(n * 3), s = new Float32Array(n);
        for (let i = 0; i < n; i++) { p.set([ngau(-30, 30), ngau(4, 22), ngau(-34, -20)], i * 3); c.set([.9, .85, 1], i * 3); s[i] = ngau(.08, .24); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('mau', new T.BufferAttribute(c, 3)); g.setAttribute('co', new T.BufferAttribute(s, 1));
        const sm = mHat.clone(); sm.uniforms = mHat.uniforms; sm.fog = false; const d = new T.Points(g, sm); d.frustumCulled = false; canh.add(d);
    }

    // ---------- Họ hàng ----------
    const RX = .56, RY = .545, RZ = .515;
    const matTruoc = (x, y) => RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2));
    const truc = new T.Vector3(0, 0, 1);
    const sat = (o, x, y, them = 0) => { const z = matTruoc(x, y); o.position.set(x, y, z + them); o.quaternion.setFromUnitVectors(truc, new T.Vector3(x / RX ** 2, y / RY ** 2, z / RZ ** 2).normalize()); return o; };
    const DA = '#ffc59a';
    function taoNguoi(kieu, mauDem) {
        const d = NGUOI[kieu] || NGUOI.ti, goc = nhom(), than = nhom(0, 0, 0, goc), dem = dat(xoay([[0, 0], [.6, 0], [.7, .07], [.62, .13], [0, .15]], 24), mau(mauDem || '#a8131a', .7), 0, 0, 0, goc);
        const da = new T.MeshStandardMaterial({ color: DA, roughness: .42 }), ao = mau(d.ao, .34), toc = new T.MeshStandardMaterial({ color: d.toc, roughness: .42 }), dam = mau('#3a1708', .35), son = mau('#c22a2a', .3);
        for (const s of [-1, 1]) cau(.3, mau(d.quan, .6), s * .34, .26, .28, goc, 1.3, .6, 1); // hai chân xếp bằng
        dat(xoay([[0, .16], [.5, .18], [.57, .42], [.53, .72], [.4, 1.02], [.22, 1.16], [0, 1.19]], 30), ao, 0, 0, 0, than);
        dat(ong(cung(.17, .17, 0, TAU, 24).map(([x, z]) => [x, 0, z]), .035), mau(kieu === 'ti' || kieu === 'na' ? '#fff3da' : '#ffd25a', .4), 0, 1.14, .02, than);
        for (let i = 0; i < 3; i++) cau(.032, vang, 0, .98 - i * .17, .45 + i * .046, than, 1, 1, 1, true);
        const tay = [-1, 1].map(s => {
            const vai = nhom(s * .42, .98, .02, than);
            dat(ong([[0, 0, 0], [s * .08, -.2, .02], [s * .11, -.42, .1], [s * .08, -.54, .26]], k => .145 - k * .035, 10), ao, 0, 0, 0, vai);
            cau(.145, ao, 0, 0, 0, vai);
            const ban = nhom(s * .06, -.58, .34, vai); cau(.115, da, 0, 0, 0, ban, 1, .9, 1.05); cau(.052, da, -s * .09, .02, .05, ban, 1, 1, 1, true);
            return { vai, ban, s };
        });
        const dau = nhom(0, 1.67, .03, than);
        tru(.15, .18, da, 0, -.46, 0, dau);
        cau(1, da, 0, 0, 0, dau, RX, RY, RZ);
        for (const s of [-1, 1]) { cau(.115, da, s * .55, -.02, -.02, dau, .65, 1, .8); cau(.05, mau('#e8906a', .5), s * .585, -.02, .02, dau, .5, 1, .6, true); }
        const trang2 = mau('#ffffff', .2), den2 = mau('#2a1206', .12);
        const mat = [-1, 1].map(s => {
            const g = nhom(0, 0, 0, dau); sat(g, s * .2, .03, -.022);
            cau(.103, trang2, 0, 0, 0, g, 1, 1.14, .5);
            const ngui = nhom(0, -.005, .036, g); cau(.064, den2, 0, 0, 0, ngui, 1, 1.1, .55); cau(.022, mau('#ffffff', .1, { emissive: new T.Color('#ffffff'), emissiveIntensity: .8 }), .022, .03, .037, ngui, 1, 1, .5, true);
            const mi = dat(ong(cung(.11, .075, 0, PI), .022), dam, 0, -.02, .07, g); mi.visible = false;
            const may2 = nhom(0, 0, 0, dau); sat(may2, s * .21, .215, .012); const long2 = dat(ong(cung(.11, .045, PI * .15, PI * .85, 10), k => .018 + Math.sin(k * PI) * .012), toc.color.getHSL({}).l > .6 ? mau('#cfc9c2', .5) : dam, 0, -.03, 0, may2);
            return { g, ngui, mi, may: may2, long: long2, s };
        });
        const mui = nhom(0, 0, 0, dau); sat(mui, 0, -.085, .005); cau(.062, mau('#f7ad82', .45), 0, 0, 0, mui);
        for (const s of [-1, 1]) { const ma = dat(new T.CircleGeometry(.095, 20), mau('#ff6f7e', .6, { transparent: true, opacity: .55, depthWrite: false }), 0, 0, 0, dau); sat(ma, s * .335, -.12, .012); ma.scale.y = .72; }
        const mieng = nhom(0, 0, 0, dau); sat(mieng, 0, -.245, .012);
        const M = {
            cuoi: dat(ong(cung(.13, .085, PI * 1.12, PI * 1.88, 12, 0, .02).map(([x, y, z]) => [x, y + .06, z]), .024), son, 0, 0, 0, mieng),
            thang: dat(ong([[-.09, 0, 0], [0, -.004, .006], [.09, 0, 0]], .022), son, 0, 0, 0, mieng),
            deu: dat(ong([[-.11, -.012, -.01], [-.03, -.03, .006], [.05, -.012, .006], [.12, .05, -.012]], .024), son, 0, 0, 0, mieng),
            meu: dat(ong(cung(.11, .065, PI * .15, PI * .85, 12, 0, .015).map(([x, y, z]) => [x, y - .045, z]), .024), son, 0, 0, 0, mieng),
            song: dat(ong(Array.from({ length: 13 }, (_, i) => [-.11 + i * .0183, Math.sin(i * 1.55) * .022, -.001 * Math.abs(i - 6)]), .02), son, 0, 0, 0, mieng),
            mo: nhom(0, -.01, 0, mieng), o: nhom(0, -.01, 0, mieng)
        };
        cau(.11, mau('#5a0a10', .4), 0, 0, -.018, M.mo, 1.05, .8, .42); cau(.06, mau('#ff6d6d', .35), 0, -.04, .012, M.mo, 1.1, .55, .5); cau(.075, trang2, 0, .048, .006, M.mo, 1.05, .26, .4, true);
        cau(.058, mau('#5a0a10', .4), 0, 0, -.006, M.o, 1, 1.2, .45);
        const moHoi = nhom(.4, .24, .4, dau); { const nuoc = mau('#8fd8ff', .08, { emissive: new T.Color('#1a6a9a'), emissiveIntensity: .5 }); cau(.052, nuoc, 0, 0, 0, moHoi); const n = dat(G.non, nuoc, 0, .072, 0, moHoi); n.scale.set(.044, .09, .044); } moHoi.visible = false;
        // Tóc và phụ kiện riêng từng người
        const chom = (r, dai, nghieng, sx = 1) => { const o = dat(new T.SphereGeometry(r, 28, 14, 0, TAU, 0, PI * dai), toc, 0, .02, -.015, dau); o.rotation.x = nghieng; o.scale.set(RX / .56 * sx, RY / .56, RZ / .52); return o; };
        if (kieu === 'ba') { chom(.583, .47, -.52); cau(.21, toc, 0, .57, -.14, dau, 1, .85, 1); dat(ong(cung(.55, .5, 0, TAU, 40).map(([x, z]) => [x, 0, z]), .034), mau('#d8141b', .35), 0, .3, -.02, dau).rotation.x = -.34; for (const s of [-1, 1]) { const k = nhom(0, 0, 0, dau); sat(k, s * .2, .025, .075); dat(ong(cung(.135, .135, 0, TAU, 26), .013), vang, 0, 0, 0, k); } dat(ong([[-.07, .05, .57], [0, .08, .59], [.07, .05, .57]], .011), vang, 0, 0, 0, dau); }
        if (kieu === 'bac') { chom(.578, .42, -.75); const non = nhom(0, .46, -.04, dau); non.rotation.z = -.16; cau(.47, mau('#7a4a24', .7), 0, 0, 0, non, 1.04, .34, 1); dat(ong(cung(.37, .37, 0, TAU, 30).map(([x, z]) => [x, -.06, z]), .045), mau('#5a3416', .7), 0, 0, 0, non); cau(.045, mau('#5a3416', .7), 0, .17, 0, non); for (const s of [-1, 1]) dat(ong([[0, -.155, .512], [s * .09, -.175, .505], [s * .19, -.14, .47]], k => .045 - k * .03, 8), mau('#f2f0ea', .5), 0, 0, 0, dau); }
        if (kieu === 'chu') { chom(.585, .45, -.55); cau(.2, toc, .08, .48, .12, dau, 1.5, .55, 1.1); const kinh = nhom(0, .385, .39, dau); kinh.rotation.x = -.75; const trong = mau('#2a78ff', .08, { metalness: .6 }); for (const s of [-1, 1]) { const m = dat(new T.CircleGeometry(.12, 20), trong, s * .15, 0, .02, kinh); m.scale.y = .7; dat(ong(cung(.125, .09, 0, TAU, 24), .014), vang, s * .15, 0, .022, kinh); } dat(ong([[-.04, .02, .03], [.04, .02, .03]], .012), vang, 0, 0, 0, kinh); }
        if (kieu === 'co') { chom(.59, .5, -.48); cau(.23, toc, 0, .6, -.06, dau, 1, .88, 1); dat(ong([[-.34, .68, -.06], [.36, .76, -.06]], .018), vang, 0, 0, 0, dau); cau(.045, mau('#d8141b', .25), .38, .765, -.06, dau); dat(ong(cung(.545, .5, 0, TAU, 40).map(([x, z]) => [x, 0, z]), .036), mau('#d8141b', .35), 0, .31, -.02, dau).rotation.x = -.36; for (const s of [-1, 1]) { cau(.05, vang, s * .575, -.15, .02, dau); for (const t of [-1, 1]) cau(.16, toc, s * .42, .06 + t * .09, -.2, dau, .8, 1, 1); } }
        if (kieu === 'ti') { chom(.585, .43, -.55); for (const [x, y, z, r] of [[0, .58, .02, .14], [.07, .68, .03, .09], [.11, .74, .06, .055]]) cau(r, toc, x, y, z, dau); cau(.17, toc, -.14, .4, .3, dau, 1.3, .5, .9); }
        if (kieu === 'na') { chom(.59, .5, -.46); for (const s of [-1, 1]) { cau(.19, toc, s * .46, .4, -.08, dau); dat(ong(cung(.1, .1, 0, TAU, 20).map(([x, z]) => [x, 0, z]), .034), mau('#d8141b', .35), s * .37, .31, -.06, dau).rotation.z = -s * .85; } for (const s of [-1, 0, 1]) cau(.13, toc, s * .19, .4, .32, dau, 1.1, .62, .8); }
        if (kieu === 'hai') { chom(.588, .46, -.55); cau(.2, toc, -.1, .46, .18, dau, 1.6, .6, 1); dat(ong(cung(.63, .66, 0, PI, 26), .032), mau('#22242c', .3), 0, -.02, -.04, dau); for (const s of [-1, 1]) { const o = tru(.17, .12, mau('#e3161d', .25), s * .64, -.03, -.03, dau); o.rotation.z = PI / 2; const i = tru(.1, .14, mau('#22242c', .3), s * .655, -.03, -.03, dau); i.rotation.z = PI / 2; } }
        if (kieu === 'tu') { chom(.59, .52, -.44); for (const s of [-1, 1]) dat(ong([[s * .48, .1, -.05], [s * .54, -.25, -.02], [s * .46, -.52, .06]], k => .14 - k * .08, 10), toc, 0, 0, 0, dau); const non = dat(xoay([[0, .36], [.86, 0], [.82, -.01], [0, .3]], 36), mau('#efd9a0', .7, { side: T.DoubleSide }), 0, .38, -.06, dau); non.rotation.x = -.16; for (const k of [.28, .52, .76]) dat(ong(cung(.86 * k, .86 * k, 0, TAU, 36).map(([x, z]) => [x, 0, z]), .006, 4), mau('#c9a860', .8), 0, .38 + .362 * (1 - k), -.06, dau).rotation.x = -.16; }
        // Nổ rồi: tóc dựng ngược, mặt nhọ, mắt còn trắng dã
        const xu = nhom(0, .1, -.03, dau); xu.visible = false;
        for (let i = 0; i < 22; i++) { const a = i * 2.39, h = .35 + (i % 7) * .09, r = Math.sqrt(1 - h * h); const o = dat(G.non, toc, Math.cos(a) * r * .55, h * .62, Math.sin(a) * r * .5 - .02, xu); o.scale.set(.085, .34 + (i % 3) * .07, .085); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a) * r, h, Math.sin(a) * r).normalize()); }
        const choang = nhom(0, .86, 0, dau); choang.visible = false; { const g = sao(); for (let i = 0; i < 3; i++) { const o = dat(g, new T.MeshBasicMaterial({ color: '#ffd84a', side: T.DoubleSide }), 0, 0, 0, choang); o.scale.setScalar(.09); o.userData.a = i * TAU / 3; } }
        return { kieu, goc, than, dem, dau, tay, mat, M, moHoi, xu, choang, da, toc, mauToc: toc.color.clone(), nhot: 0, nhotHien: 0, chet: false, bieu: 'thuong', bieuDen: 0, cuChi: null, noiDen: 0, pha: ngau(0, 9), chop: ngau(1, 4), nhin: 0, nhinHien: 0 };
    }

    const BIEU = { // miệng, mắt (mở), tròng lệch x, mày: cao và xoay, mồ hôi, mắt cười
        thuong: ['cuoi', 1, 0, 0, 0, false], lo: ['song', 1.05, 0, .025, -.38, true], thethot: ['mo', 1.1, 0, .055, -.16, false],
        liec: ['thang', .8, .036, 0, .06, false], deu: ['deu', .68, .018, .01, .22, false], vui: ['mo', 1, 0, .05, -.05, false, true],
        soc: ['o', 1.3, 0, .09, -.2, false], gian: ['meu', .85, 0, -.02, .42, false], nho: ['o', 1.22, 0, .05, -.3, false], tiu: ['meu', .7, 0, .02, -.34, false]
    };
    function veMat(n, t, dt) {
        const b = BIEU[n.bieu] || BIEU.thuong, [mieng, mo, lech, cao, nghieng, mh, cuoiMat] = b;
        const dang = n.noiDen > t ? (Math.floor(t * 9) % 2 ? 'mo' : mieng === 'mo' ? 'thang' : mieng) : mieng;
        for (const k in n.M) n.M[k].visible = k === dang;
        n.chop -= dt; const chopMat = n.chop < .12; if (n.chop < 0) n.chop = ngau(1.8, 4.8);
        for (const m of n.mat) {
            m.mi.visible = !!cuoiMat; m.g.children[0].visible = m.ngui.visible = !cuoiMat;
            const k = em(dt, 16); m.g.scale.y += ((chopMat && !cuoiMat ? .12 : mo) - m.g.scale.y) * k; m.g.scale.x += ((mo > 1.15 ? 1.12 : 1) - m.g.scale.x) * k;
            const liec = lech + (n.bieu === 'lo' ? Math.sin(t * 7) * .016 : 0) + kep(n.nhinHien * .07, -.035, .035);
            m.ngui.position.x += (liec - m.ngui.position.x) * k; const co = n.bieu === 'soc' || n.bieu === 'nho' ? .72 : 1; m.ngui.scale.setScalar(co);
            m.long.position.y += (-.03 + cao + (n.bieu === 'liec' && m.s > 0 ? .05 : 0) + (n.bieu === 'deu' && m.s > 0 ? .045 : 0) - m.long.position.y) * k;
            m.long.rotation.z += (m.s * nghieng - m.long.rotation.z) * k;
        }
        n.moHoi.visible = mh; if (mh) { const p = (t * .7 + n.pha) % 1; n.moHoi.position.set(.4 + p * .03, .28 - p * .34, .4 - p * .04); n.moHoi.scale.setScalar(Math.min(1, p * 5, (1 - p) * 4)); }
    }

    // ---------- Chỗ ngồi ----------
    let ghe = [], me = 0, choNhin = null, soNguoi = 0;
    const GOC = { 1: [0], 2: [-35, 35], 3: [-52, 0, 52], 4: [-63, -22, 22, 63], 5: [-72, -36, 0, 36, 72] };
    function xep(nguoi, toi = 0) {
        ghe.forEach(x => x.n && canh.remove(x.n.goc)); ghe = []; me = toi; soNguoi = nguoi.length;
        const khac = []; for (let i = 1; i < nguoi.length; i++) khac.push((toi + i) % nguoi.length);
        const goc = GOC[khac.length] || GOC[5];
        nguoi.forEach((ng, g) => {
            if (g === toi) { ghe[g] = { x: 0, z: 2.5, n: null, bat: new T.Vector3(0, MAT_MAM, 1.38), tay: new T.Vector3(0, 1, 3) }; return; }
            const a = goc[khac.indexOf(g)] * PI / 180, x = Math.sin(a) * 3.08, z = -Math.cos(a) * 2.72 + .06;
            const n = taoNguoi(ng.face, ng.mau); n.goc.position.set(x, 0, z); n.goc.rotation.y = Math.atan2(-x, -z) * .5; n.goc.scale.setScalar(khac.length > 3 ? .94 : 1.04);
            ghe[g] = { x, z, n, bat: new T.Vector3(x * .47, MAT_MAM, z * .47), tay: new T.Vector3(x * .72, 1, z * .72) };
        });
        taoBat(); vua();
    }

    // ---------- Máy quay ----------
    const may0 = { dich: new T.Vector3(0, 1, -.3), xa: 12, cao: .5 }, mq = { dich: new T.Vector3(0, 1, -.3), xa: 12 };
    let rong = 1, caoK = 1, rung = 0, zoom = null;
    const thu = new T.Vector3();
    function datMay(dich, xa, cao) { cam.position.set(dich.x, dich.y + Math.sin(cao) * xa, dich.z + Math.cos(cao) * xa); cam.lookAt(dich.x, dich.y, dich.z); cam.updateMatrixWorld(); }
    function vua() { // tìm khoảng cách gần nhất mà vẫn thấy đủ mọi người, dù màn dọc hay ngang
        const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; rong = w; caoK = h;
        may.setPixelRatio(Math.min(window.devicePixelRatio || 1, nhe ? 1.25 : w * h > 500000 ? 1.6 : 2)); may.setSize(w, h, false);
        cam.aspect = w / h; cam.updateProjectionMatrix(); mHat.uniforms.cao.value = h * may.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360));
        may0.cao = (w / h > 1.35 ? 22 : 25) * PI / 180; may0.dich.set(0, w / h > 1.35 ? 1.05 : 1.0, -.55);
        const diemCan = [[0, MAT_MAM, 1.75], [-1.95, .45, .2], [1.95, .45, .2]];
        ghe.forEach(g => { if (g?.n) diemCan.push([g.x, 2.62, g.z], [g.x - .66, 1.1, g.z], [g.x + .66, 1.1, g.z]); });
        if (diemCan.length < 4) diemCan.push([-3, 2.6, -2], [3, 2.6, -2]);
        const tranTren = Math.max(.4, Math.min(.93, 1 - 2 * 92 / h)); // chừa chỗ cho biển món và thẻ tên ở mép trên
        const doc = () => { let tren = -9, duoi = 9, ngang = 0; for (const p of diemCan) { thu.set(...p).project(cam); tren = Math.max(tren, thu.y); duoi = Math.min(duoi, thu.y); ngang = Math.max(ngang, Math.abs(thu.x)); } return { tren, duoi, ngang }; };
        let xa = 7;
        for (; xa < 30; xa += .2) { datMay(may0.dich, xa, may0.cao); const k = doc(); if (k.ngang <= .965 && k.tren - k.duoi <= tranTren + .97) break; }
        may0.xa = xa;
        // Màn cao dư chỗ thì hạ mâm xuống nửa dưới cho trời đêm, đèn lồng, pháo hoa có chỗ và mâm nằm gần tay người chơi.
        datMay(may0.dich, xa, may0.cao); const { tren, duoi } = doc();
        const doi = Math.max(tren - tranTren, Math.min((tren + duoi) / 2 + (w / h > 1.35 ? .1 : .22), duoi + .97));
        may0.dich.y += doi * xa * Math.tan(cam.fov * PI / 360);
        mq.dich.copy(may0.dich); mq.xa = may0.xa;
    }

    // ---------- Bài ----------
    const anhBai = {};
    function veBai(m) { // mặt trước lá bài món m
        return tranh(256, 356, (c, w, h) => {
            const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fffaf0'); g.addColorStop(1, '#ffe9bd'); c.fillStyle = g; c.fillRect(0, 0, w, h);
            c.strokeStyle = m === 3 ? '#e39a12' : '#c8141b'; c.lineWidth = 16; c.strokeRect(10, 10, w - 20, h - 20); c.strokeStyle = '#ffcc55'; c.lineWidth = 4; c.strokeRect(24, 24, w - 48, h - 48);
            const a = anhBai[m]; if (a?.complete && a.naturalWidth) c.drawImage(a, 28, 52, 200, 200);
            c.fillStyle = '#7a0d12'; c.textAlign = 'center'; c.font = '800 34px Phudu, "Be Vietnam Pro", sans-serif'; c.fillText(ten.mon[m], w / 2, h - 62, w - 56);
            if (m === 3) { c.font = '600 20px "Be Vietnam Pro", sans-serif'; c.fillText('thế được mọi món', w / 2, h - 36); }
        });
    }
    const luaBai = MON_ANH.map((n, i) => { const t = veBai(i); anhBai[i] = napAnh(HINH(n), () => t.userData.ve()); return t; });
    const lungBai = tranh(256, 356, (c, w, h) => {
        c.fillStyle = '#9d0f16'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffc445'; c.lineWidth = 12; c.strokeRect(12, 12, w - 24, h - 24);
        c.strokeStyle = 'rgba(255,196,69,.45)'; c.lineWidth = 3; for (let i = -h; i < w + h; i += 36) { c.beginPath(); c.moveTo(i, 24); c.lineTo(i + h, h); c.moveTo(i, 24); c.lineTo(i - h, h); c.stroke(); }
        c.fillStyle = '#9d0f16'; c.beginPath(); c.arc(w / 2, h / 2, 74, 0, TAU); c.fill(); c.strokeStyle = '#ffc445'; c.lineWidth = 6; c.stroke();
        c.fillStyle = '#ffd766'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 60px Phudu, "Be Vietnam Pro", sans-serif'; c.fillText('NỔ', w / 2, h / 2 + 4);
    });
    document.fonts?.load('800 60px Phudu').then(() => { lungBai.userData.ve(); luaBai.forEach(t => t.userData.ve()); }).catch(() => {});
    const gBai = new T.PlaneGeometry(.46, .64);
    const vatLungBai = new T.MeshStandardMaterial({ map: lungBai, roughness: .35 }), vatLua = luaBai.map(t => new T.MeshStandardMaterial({ map: t, roughness: .42, emissive: new T.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .12 }));
    function laBai() { const g = nhom(); const lung = dat(gBai, vatLungBai, 0, 0, .004, g); const truocM = dat(gBai, vatLua[0], 0, 0, -.004, g); truocM.rotation.y = PI; return { g, truocM }; }
    const bay = []; // các đồ đang bay theo đường cong
    function bayToi(o, toi, quay, { t = .42, cao = .7, tre = 0, co = null, xong = null } = {}) {
        const i = bay.findIndex(b => b.o === o); if (i >= 0) bay.splice(i, 1);
        bay.push({ o, tu: o.position.clone(), toi: toi.clone(), q0: o.quaternion.clone(), q1: new T.Quaternion().setFromEuler(quay), s0: o.scale.x, s1: co ?? o.scale.x, t: -tre, d: t, cao, xong });
    }
    function bayChay(dt) {
        for (let i = bay.length - 1; i >= 0; i--) {
            const b = bay[i]; b.t += dt; if (b.t < 0) continue; const p = Math.min(1, b.t / b.d), e = raNhanh(p);
            b.o.position.lerpVectors(b.tu, b.toi, e); b.o.position.y += Math.sin(p * PI) * b.cao; b.o.quaternion.slerpQuaternions(b.q0, b.q1, e); b.o.scale.setScalar(b.s0 + (b.s1 - b.s0) * e);
            if (p >= 1) { bay.splice(i, 1); b.xong?.(); }
        }
    }
    let chong = [], soChong = 0;
    function up(g, k) { // ghế g đặt k lá úp xuống giữa mâm
        const tu = ghe[g]?.tay || new T.Vector3(0, 1, 3), la = [];
        for (let i = 0; i < k; i++) {
            const c = laBai(); c.g.position.copy(tu); c.g.scale.setScalar(.9);
            const toi = new T.Vector3(ghe[g].x * .05 + (i - (k - 1) / 2) * .2 + ngau(-.12, .12), MAT_MAM + .016 + soChong * .0042, ghe[g].z * .07 + ngau(-.14, .14) - .12);
            soChong++;
            bayToi(c.g, toi, new T.Euler(-PI / 2, 0, ngau(-.5, .5), 'XYZ'), { tre: i * .09, co: 1, xong: () => keu('bai') });
            la.push(c);
        }
        chong.push({ g, la }); cuChi(g, 'up');
    }
    function thuBai() {
        for (const luot of chong) for (const c of luot.la) bayToi(c.g, new T.Vector3(ngau(-.3, .3) - 4.6, 2.2, -1), new T.Euler(ngau(0, 3), ngau(0, 3), ngau(0, 3)), { t: .5, cao: .6, co: .2, xong: () => canh.remove(c.g) });
        chong = []; soChong = 0; vongBai.forEach(v => canh.remove(v)); vongBai.length = 0;
    }
    const vongBai = [], gVong = new T.RingGeometry(.34, .42, 32);
    function lat(mat2, dung) { // lật các lá của lượt cuối, từng lá một, cho cả bàn thấy
        const luot = chong[chong.length - 1]; if (!luot) return Promise.resolve();
        const n = luot.la.length;
        return new Promise(xong => {
            luot.la.forEach((c, i) => {
                c.truocM.material = vatLua[mat2[i]] || vatLua[0];
                const x = (i - (n - 1) / 2) * .86, toi = new T.Vector3(x, 1.12, .92);
                bayToi(c.g, toi, new T.Euler(-.5, PI, 0), {
                    t: .55, cao: .5, tre: i * .42, co: 1.5, xong: () => {
                        keu(dung[i] ? 'dung' : 'sai'); phun(x, 1.12, .95, 16, { mau: dung[i] ? ['#8aff7a', '#eaffd8'] : ['#ff5a4a', '#ffd0c8'], luc: 2, len: .6, co: .11 });
                        const v = dat(gVong, new T.MeshBasicMaterial({ color: dung[i] ? '#6ee05a' : '#ff3b30', transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false }), x, MAT_MAM + .03, 1.18); v.rotation.x = -PI / 2; vongBai.push(v);
                        if (i === n - 1) setTimeout(xong, 650);
                    }
                });
            });
        });
    }

    // ---------- Bát và xúc xắc bầu cua ----------
    let bat = [];
    const conTex = CON_ANH.map(n => { let a; const t = tranh(160, 160, (c, w) => { c.fillStyle = '#fff6e2'; c.fillRect(0, 0, w, w); c.strokeStyle = '#c8141b'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, w - 8); if (a?.complete && a.naturalWidth) c.drawImage(a, 12, 12, 136, 136); }); a = napAnh(HINH(n), () => t.userData.ve()); return t; });
    const vatCon = conTex.map(t => new T.MeshStandardMaterial({ map: t, roughness: .3, emissive: new T.Color('#ffffff'), emissiveMap: t, emissiveIntensity: .12 }));
    const gXuc = hopTron(.27, .27, .27, .05), gMatXuc = new T.PlaneGeometry(.215, .215);
    function xucXac() { const g = nhom(); dat(gXuc, mau('#fff6e2', .28), 0, 0, 0, g); const tren = dat(gMatXuc, vatCon[0], 0, .137, 0, g); tren.rotation.x = -PI / 2; const truocM = dat(gMatXuc, vatCon[1], 0, 0, .137, g); const phai = dat(gMatXuc, vatCon[2], .137, 0, 0, g); phai.rotation.y = PI / 2; const trai = dat(gMatXuc, vatCon[3], -.137, 0, 0, g); trai.rotation.y = -PI / 2; return { g, tren, ben: [truocM, phai, trai] }; }
    const xanh = tranh(256, 128, (c, w, h) => { c.fillStyle = '#f7f1e4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f56b8'; c.fillRect(0, 12, w, 7); c.fillRect(0, 26, w, 3); c.fillRect(0, h - 20, w, 4); for (let x = 16; x < w; x += 42) { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; c.beginPath(); c.ellipse(x + Math.cos(a) * 9, 64 + Math.sin(a) * 9, 8, 5, a, 0, TAU); c.fill(); } } });
    const gBat = xoay([[.52, 0], [.53, .05], [.47, .24], [.32, .38], [.18, .43], [.19, .5], [.13, .52], [0, .52]], 36), vatBat = new T.MeshStandardMaterial({ map: xanh, roughness: .14, side: T.DoubleSide });
    function taoBat() {
        bat.forEach(b => { canh.remove(b.up); b.xuc.forEach(x => canh.remove(x.g)); }); bat = ghe.map((g, i) => {
            const up2 = dat(gBat, vatBat, g.bat.x, MAT_MAM, g.bat.z); up2.visible = false; up2.scale.setScalar(i === me ? 1 : .92);
            return { up: up2, xuc: [], lac: 0, mo: false, goc: g.bat.clone() };
        });
    }
    function xepBat(hien, song) { bat.forEach((b, i) => { b.up.visible = hien && (!song || song[i]); b.up.position.copy(b.goc); b.up.rotation.set(0, 0, 0); b.mo = false; b.xuc.forEach(x => canh.remove(x.g)); b.xuc = []; }); }
    function lac(song) { xepBat(true, song); bat.forEach((b, i) => { if (b.up.visible) b.lac = 1.05 + i * .06; }); keu('xucxac'); }
    function moBat(g, vien, trung) { // nhấc bát ghế g, xúc xắc hiện ra, viên trúng thì nhảy lên
        const b = bat[g]; if (!b || b.mo) return Promise.resolve(); b.mo = true; b.lac = 0; cuChi(g, 'up');
        const lui = g === me ? new T.Vector3(b.goc.x + 1.15, MAT_MAM, b.goc.z + .1) : new T.Vector3(b.goc.x * 1.36, MAT_MAM + .05, b.goc.z * 1.36);
        b.up.position.copy(b.goc); bayToi(b.up, lui, new T.Euler(g === me ? 0 : -.5, 0, g === me ? -.45 : 0), { t: .4, cao: .9 }); keu('bat');
        const CHO = [[-.29, -.12], [.02, -.2], [.31, -.1], [-.14, .17], [.18, .18]];
        vien.forEach((v, i) => {
            const x = xucXac(), ben = [0, 1, 2, 3, 4, 5].filter(k => k !== v); x.tren.material = vatCon[v]; x.ben.forEach((m, k) => m.material = vatCon[ben[(i + k) % 5]]);
            const [dx, dz] = CHO[i]; x.g.position.set(b.goc.x + dx, MAT_MAM + .14, b.goc.z + dz); x.g.rotation.y = ngau(-.35, .35); x.g.scale.setScalar(.01); x.trung = !!trung?.[i]; x.tre = .12 + i * .06; x.t = 0; x.y0 = MAT_MAM + .14; b.xuc.push(x);
        });
        return new Promise(r => setTimeout(r, 560));
    }
    function xucChay(dt, t) {
        for (const b of bat) {
            if (b.lac > 0) { b.lac -= dt; const k = Math.max(0, Math.min(1, b.lac)); b.up.position.set(b.goc.x + Math.sin(t * 43) * .05 * k, b.goc.y + Math.abs(Math.sin(t * 27)) * .34 * k, b.goc.z + Math.cos(t * 37) * .05 * k); b.up.rotation.z = Math.sin(t * 31) * .2 * k; if (b.lac <= 0) { b.up.position.copy(b.goc); b.up.rotation.z = 0; keu('dap'); } }
            for (const x of b.xuc) { x.t += dt; const p = kep((x.t - x.tre) / .35, 0, 1); x.g.scale.setScalar(Math.max(.01, nhun(p))); if (x.trung) x.g.position.y = x.y0 + Math.abs(Math.sin((x.t - x.tre) * 5)) * .14 * (p >= 1 ? 1 : 0); }
        }
    }

    // ---------- Dây pháo ----------
    const gVo = xoay([[0, -.23], [.08, -.23], [.092, -.2], [.092, .2], [.08, .23], [0, .23]], 14), vatPhao = mau('#e3161d', .34, { emissive: new T.Color('#4a0406'), emissiveIntensity: .7 });
    const dayNhom = nhom(), coc = nhom();
    for (const s of [-1, 1]) { tru(.045, .95, mau('#7a5a24', .55), s * 1.55, MAT_MAM + .47, -.62, coc); cau(.075, vang, s * 1.55, MAT_MAM + .97, -.62, coc); tru(.12, .07, mau('#4a220c', .6), s * 1.55, MAT_MAM + .035, -.62, coc); }
    const choPhao = (i, n = 12) => { const x = -1.33 + i * (2.66 / Math.max(1, n - 1)); return new T.Vector3(x, MAT_MAM + .95 - .2 * (1 - (x / 1.55) ** 2) - .27, -.62); };
    const day2 = dat(ong(Array.from({ length: 25 }, (_, i) => { const x = -1.55 + i * (3.1 / 24); return [x, MAT_MAM + .95 - .2 * (1 - (x / 1.55) ** 2), -.62]; }), .016, 5), mau('#ffd25a', .5));
    let phao = [], xaDay = 0;
    function motQua(i) {
        const g = nhom(0, 0, 0, dayNhom); const than = dat(gVo, vatPhao, 0, 0, 0, g); than.rotation.z = (i % 2 ? 1 : -1) * .16;
        for (const y of [-.15, .15]) tru(.096, .045, vang, 0, y, 0, than);
        dat(ong([[0, .23, 0], [.012, .28, 0], [-.012, .32, 0]], .009, 4), mau('#2a1208', .8), 0, 0, 0, than);
        g.position.copy(choPhao(i)); return { g, t: 0, chay: false };
    }
    function dayDai(n) { // dây pháo trên mâm dài n quả
        while (phao.length < n) { const q = motQua(phao.length); q.g.scale.setScalar(.01); q.tre = (phao.length - xaDay) * .1; phao.push(q); setTimeout(() => keu('them'), Math.max(0, q.tre * 1000)); phun(q.g.position.x, q.g.position.y, q.g.position.z, 8, { mau: ['#ffd263', '#fff2c0'], luc: 1.4, len: .5, co: .09, song: .45 }); }
        while (phao.length > n) dayNhom.remove(phao.pop().g);
        xaDay = phao.length;
    }
    function phaoHien(dt) { for (const q of phao) { if (q.xong) continue; q.t += dt; const k = (q.t - (q.tre || 0)) * 3.2; q.g.scale.setScalar(k >= 1 ? 1 : k <= 0 ? .01 : Math.max(.01, nhun(k))); q.xong = k >= 1; } }
    function tuoi(con) { // hắt gáo nước: còn lại `con` quả
        const bo = phao.splice(con); xaDay = phao.length;
        for (let i = 0; i < 46; i++) phun(ngau(-.4, 1.4), ngau(1.3, 2), -.62, 2, { mau: ['#6ac8ff', '#d8f2ff'], luc: 1.2, len: -.4, co: .1, song: .7, nang: 9 });
        keu('nuoc'); bo.forEach((q, i) => bayToi(q.g, new T.Vector3(q.g.position.x + ngau(-.3, .3), MAT_MAM + .08, ngau(-.2, .3)), new T.Euler(0, ngau(0, 3), PI / 2), { t: .45, cao: .2, tre: .15 + i * .04, xong: () => setTimeout(() => dayNhom.remove(q.g), 500) }));
        return new Promise(r => setTimeout(r, 750));
    }
    const tia = quang(0, 0, 0, '#ffb340', .7, 0);
    const nhang = nhom(); { const than = tru(.016, 1.1, mau('#a8572a', .7), 0, .55, 0, nhang); than.position.y = .55; cau(.035, new T.MeshBasicMaterial({ color: '#ff7a1a' }), 0, 0, 0, nhang); } nhang.visible = false;
    function noLon(p, g) { // quả đùng
        chop.position.set(p.x, p.y + .4, p.z + .5); chop.intensity = 90; rung = calm ? 0 : 1;
        phun(p.x, p.y, p.z, 120, { mau: ['#ffd263', '#fff6d8', '#ff7a2a', '#ff3b30'], luc: 7, len: 1.4, co: .26, song: .75, nang: 5, keo: 2.6 });
        khoiBay(p.x, p.y, p.z, 12, { mau: '#8a7a80', co: 2.1, lan: 1.6, song: 2.2, o: .75, len: 1 });
        phaoGiay(p.x, p.y, p.z, 190, 4.6);
        songXung(p); keu('dung-phao'); onNo?.(g);
    }
    const songDs = []; const gSong = new T.RingGeometry(.72, 1, 40);
    function songXung(p) { const m = dat(gSong, new T.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }), p.x, p.y, p.z); m.lookAt(cam.position); songDs.push({ m, t: 0 }); }
    function songChay(dt) { for (let i = songDs.length - 1; i >= 0; i--) { const s = songDs[i]; s.t += dt; const p = s.t / .5; s.m.scale.setScalar(.2 + raNhanh(Math.min(1, p)) * 1.9); s.m.material.opacity = .4 * Math.max(0, 1 - p); if (p >= 1) { canh.remove(s.m); s.m.material.dispose(); songDs.splice(i, 1); } } }

    let dot = null; // cảnh châm pháo đang diễn
    function cham(g, { day, no, qua }) {
        return new Promise(xong => {
            dayDai(day); const c = ghe[g], toi = g === me;
            const giua = toi ? new T.Vector3(0, 1.35, 1.85) : new T.Vector3(c.x * .66, 1.34, c.z * .66 + .42);
            const rong2 = Math.min(1.9, .22 * day), cho = i => new T.Vector3(giua.x - rong2 / 2 + (day === 1 ? rong2 / 2 : i * rong2 / (day - 1)), giua.y + Math.sin(i / Math.max(1, day - 1) * PI) * -.1, giua.z);
            phao.forEach((q, i) => { q.xong = true; q.g.scale.setScalar(1); bayToi(q.g, cho(i), new T.Euler(0, 0, 0), { t: .55, cao: .7, tre: i * .035, co: toi ? 1 : 1.1 }); });
            coc.visible = day2.visible = false; choNhin = g; zoom = { dich: new T.Vector3(toi ? 0 : c.x * .5, toi ? 1.1 : 1.25, toi ? .7 : c.z * .45), xa: may0.xa * (toi ? .74 : .66) };
            if (c.n) { bieuCam(g, 'lo'); }
            nhang.visible = true; const d = cho(0); nhang.position.set(d.x - 1.2, d.y - .7, d.z + .5); nhang.rotation.z = -.9;
            bayToi(nhang, new T.Vector3(d.x - .04, d.y - .26, d.z + .06), new T.Euler(0, 0, -.55), { t: .8, cao: 0, tre: .5 });
            dot = { g, no, qua, day, i: 0, t: -1.45, xong, giua };
            keu('nhang');
        });
    }
    function dotChay(dt) {
        if (!dot) return; dot.t += dt;
        const q = phao[dot.i];
        if (dot.t < 0) { if (dot.t > -.25 && q) { tia.position.copy(q.g.position); tia.position.y -= .22; tia.material.opacity = .9; } return; }
        if (dot.cho) { if (dot.t >= 0) ketDot(); return; }
        nhang.visible = false;
        if (!q) { dot.cho = true; dot.t = -.5; tia.material.opacity = 0; return; }
        // ngòi cháy tới quả kế: nhịp dồn dần, quả cuối nín thở lâu hơn
        const nhip = dot.i >= dot.qua - 1 && dot.no ? .72 : Math.max(.2, .46 - dot.i * .03);
        const p = Math.min(1, dot.t / nhip), dich = q.g.position;
        tia.position.set(dich.x - .1 + p * .1, dich.y + .26, dich.z + .05); tia.material.opacity = .95; tia.scale.setScalar(.55 + Math.sin(dot.t * 40) * .15);
        phun(tia.position.x, tia.position.y, tia.position.z, 2, { mau: ['#ffd263', '#fff6d8'], luc: 1.1, len: .6, co: .07, song: .3 });
        q.g.position.x = q.x0 ??= q.g.position.x; if (p > .45) q.g.position.x = q.x0 + Math.sin(dot.t * 60) * .025 * p;
        if (p < 1) return;
        const vt = q.g.position.clone(); dayNhom.remove(q.g); phao.splice(dot.i, 1); dot.t = 0;
        const thuTu = dot.day - phao.length; // quả thứ mấy vừa nổ
        if (dot.no && thuTu === dot.qua) {
            noLon(vt, dot.g); tia.material.opacity = 0;
            phao.forEach((r, i) => bayToi(r.g, new T.Vector3(vt.x + ngau(-2, 2), MAT_MAM, vt.z + ngau(-.6, 1.4)), new T.Euler(ngau(0, 3), ngau(0, 3), ngau(0, 3)), { t: .6, cao: 1.3, tre: i * .02, xong: () => dayNhom.remove(r.g) }));
            phao = []; dot.cho = true; dot.t = -1.6;
        } else {
            chop.position.copy(vt); chop.intensity = 16; rung = calm ? 0 : .22;
            phun(vt.x, vt.y, vt.z, 26, { mau: ['#ffd263', '#fff2c0', '#ff6a2a'], luc: 3, len: .5, co: .13, song: .4, keo: 3 });
            khoiBay(vt.x, vt.y, vt.z, 2, { co: .7, song: .9, o: .45 }); phaoGiay(vt.x, vt.y, vt.z, 16, 2); keu('lep-bep', { i: thuTu });
        }
    }
    function ketDot() {
        const { xong, no } = dot; dot = null; nhang.visible = false; tia.material.opacity = 0;
        phao.forEach(q => dayNhom.remove(q.g)); phao = []; xaDay = 0;
        coc.visible = day2.visible = true; zoom = null; choNhin = null; xong(no);
    }

    // ---------- Cử chỉ và cảm xúc ----------
    function bieuCam(g, ten2, giay = 0) { const n = ghe[g]?.n; if (!n || (n.chet && ten2 !== 'nho')) return; n.bieu = ten2; n.bieuDen = giay ? gio + giay : 0; }
    function noi(g, giay = 1.6) { const n = ghe[g]?.n; if (n) n.noiDen = gio + giay; }
    function cuChi(g, ten2, dich = null) { const n = ghe[g]?.n; if (n && !n.chet) n.cuChi = { ten: ten2, t: 0, dich }; }
    function nhinVe(g) { choNhin = g; }
    function nhot(g, muc) { const n = ghe[g]?.n; if (n) n.nhot = muc; }
    function chet(g) { const n = ghe[g]?.n; if (!n || n.chet) return; n.chet = true; n.nhot = Math.max(1, n.nhot); n.bieu = 'nho'; n.bieuDen = 0; n.cuChi = null; }
    function tinhLai(g) { const n = ghe[g]?.n; if (!n) return; n.chet = false; n.nhot = 0; n.bieu = 'thuong'; }
    function mung(g) { const n = ghe[g]?.n; const x = n ? ghe[g].x : 0, z = n ? ghe[g].z : 2; for (let k = 0; k < 6; k++) setTimeout(() => { phun(x + ngau(-.8, .8), ngau(2.4, 3.3), z + .2, 36, { mau: MAU_HOA[k % MAU_HOA.length], luc: 3, len: .5, co: .16, song: 1, nang: 2.5, keo: 2 }); phaoGiay(x, 2.8, z, 26, 2.2, ['#ffd25a', '#ff5f90', '#6ae0ff', '#8aff7a']); keu('phaohoa'); }, k * 260); if (n) { n.bieu = 'vui'; n.bieuDen = 0; n.cuChi = { ten: 'vui', t: 0 }; } phaoHoaDay = 6; }

    const DEN_DO = new T.Color('#2b211e'), DA0 = new T.Color(DA);
    function nguoiChay(n, c, g, t, dt) {
        if (n.bieuDen && t > n.bieuDen) { n.bieu = n.chet ? 'nho' : n.nhot > 0 ? 'tiu' : 'thuong'; n.bieuDen = 0; }
        // mặt nhọ dần dần
        n.nhotHien += (Math.min(1, n.nhot) - n.nhotHien) * em(dt, 5);
        n.da.color.copy(DA0).lerp(DEN_DO, n.nhotHien * (n.nhot > 1 ? .82 : .66)); n.da.roughness = .42 + n.nhotHien * .4;
        n.xu.visible = n.nhotHien > .5; n.toc.color.copy(n.mauToc).lerp(DEN_DO, n.nhotHien * .5);
        n.choang.visible = n.chet; if (n.chet) n.choang.children.forEach(s => { const a = s.userData.a + t * 2.6; s.position.set(Math.cos(a) * .46, Math.sin(a * 2) * .04, Math.sin(a) * .34); s.rotation.z = t * 3; });
        // quay đầu nhìn người đang tới lượt
        let nhin = 0;
        if (choNhin !== null && choNhin !== g && ghe[choNhin]) { const d = ghe[choNhin], huong = Math.atan2(d.x - c.x, d.z - c.z) - n.goc.rotation.y; nhin = kep(Math.atan2(Math.sin(huong), Math.cos(huong)) * .5, -.55, .55); }
        else if (choNhin === g) nhin = -n.goc.rotation.y * .5;
        n.nhinHien += (nhin - n.nhinHien) * em(dt, 5);
        const tho = Math.sin(t * 1.9 + n.pha);
        n.than.scale.set(1, 1 + tho * .012, 1);
        let dauX = tho * .018, dauZ = Math.sin(t * .8 + n.pha) * .05, nghieng = 0, nhun2 = 0;
        const tayDich = n.tay.map(a => ({ x: -.32 + tho * .03, z: a.s * .04, y: 0 }));
        if (n.chet) { dauZ = .22 + Math.sin(t * 1.4) * .06; dauX = .16; nghieng = .07; tayDich.forEach((a, i) => { a.x = -.05; a.z = n.tay[i].s * .3; }); }
        if (n.cuChi) {
            const q = n.cuChi; q.t += dt; const u = q.t, hinh = d => Math.sin(Math.min(1, u / d) * PI);
            if (q.ten === 'up') { tayDich[1].x = -.32 - hinh(.6) * 1.15; tayDich[1].z = -hinh(.6) * .25; nghieng = -hinh(.6) * .1; if (u > .6) n.cuChi = null; }
            else if (q.ten === 'keu') { tayDich[0].x = -.32 - hinh(1) * .9; tayDich[0].z = -.3 * hinh(1); tayDich[1].x = tayDich[0].x; tayDich[1].z = -tayDich[0].z; dauX -= hinh(1) * .14; if (u > 1) n.cuChi = null; }
            else if (q.ten === 'bat') { const k = Math.min(1, u / .22); tayDich[1].x = -.32 - 1.45 * k; tayDich[1].z = -.12 * k; nghieng = -.2 * k; dauX -= .08 * k; nhun2 = hinh(.3) * .14; if (u > 1.5) n.cuChi = null; }
            else if (q.ten === 'the') { tayDich[1].x = -.7 * Math.min(1, u * 5); tayDich[1].z = 1.9 * Math.min(1, u * 5); dauZ -= .08; if (u > 1.6) n.cuChi = null; }
            else if (q.ten === 'vui') { nhun2 = Math.abs(Math.sin(u * 8)) * .18; tayDich.forEach((a, i) => { a.z = n.tay[i].s * (2.3 + Math.sin(u * 16) * .2); a.x = -.4; }); if (u > 2.4) n.cuChi = null; }
            else if (q.ten === 'no') { const k = Math.max(0, 1 - u * 1.3); nghieng = .38 * k; nhun2 = k * .3; tayDich.forEach((a, i) => { a.z = n.tay[i].s * 2.1 * k; a.x = -.5; }); dauX -= .3 * k; if (u > 1.3) n.cuChi = null; }
            else if (q.ten === 'tho') { dauX += hinh(1.2) * .22; nghieng = -hinh(1.2) * .06; if (u > 1.2) n.cuChi = null; }
            else if (q.ten === 'cuoi') { nhun2 = Math.abs(Math.sin(u * 11)) * .09; dauZ += Math.sin(u * 11) * .06; dauX -= .1; if (u > 1.6) n.cuChi = null; }
        }
        const k = em(dt, 12);
        n.tay.forEach((a, i) => { a.vai.rotation.x += (tayDich[i].x - a.vai.rotation.x) * k; a.vai.rotation.z += (tayDich[i].z - a.vai.rotation.z) * k; });
        n.than.rotation.x += (nghieng - n.than.rotation.x) * k; n.than.position.y += (nhun2 - n.than.position.y) * em(dt, 20);
        n.dau.rotation.x += (dauX - n.dau.rotation.x) * k; n.dau.rotation.y = n.nhinHien + Math.sin(t * .5 + n.pha * 2) * .05; n.dau.rotation.z += (dauZ - n.dau.rotation.z) * k;
        veMat(n, t, dt);
    }

    // ---------- Thời tiết của biến cố ----------
    let kieuTroi = null, troiCho = 0;
    function troiChay(dt) {
        if (!kieuTroi || calm) return; troiCho -= dt; if (troiCho > 0) return;
        if (kieuTroi === 'am') { troiCho = .03; phun(ngau(-5, 5), ngau(4, 5.6), ngau(-3, 2.4), 2, { mau: ['#9fd4ff', '#e6f6ff'], luc: .12, len: -4.6, co: nhe ? .07 : .06, song: .8, nang: 3 }); }
        else if (kieuTroi === 'gio') { troiCho = .09; phaoGiay(ngau(-5, 2), ngau(3.6, 4.8), ngau(-2.4, 1.6), 1, .5, ['#ff86ac', '#ff5f8e', '#ffd0dd']); }
        else if (kieuTroi === 'thantai') { troiCho = .1; phaoGiay(ngau(-3.4, 3.4), ngau(3.6, 4.8), ngau(-2, 1.4), 1, .3, ['#ffd25a', '#ffb31a', '#fff0b0']); phun(ngau(-3, 3), ngau(2, 4), ngau(-2, 1), 1, { mau: ['#ffe27a'], luc: .2, len: .1, co: .16, song: .5, nang: 0 }); }
    }
    function thoiTiet(kieu) { kieuTroi = ['am', 'gio', 'thantai'].includes(kieu) ? kieu : null; troiCho = 0; }

    // ---------- Vòng vẽ ----------
    let gio = 0, truocGio = 0, lanVe = 0, khung = 0, dung = false, demKhung = 0, tocDo = 1;
    function buoc(dt) { // cảnh đi thêm dt giây (chưa vẽ)
        gio += dt; const t = gio;
        ghe.forEach((c, g) => c.n && nguoiChay(c.n, c, g, t, dt));
        bayChay(dt); xucChay(dt, t); phaoHien(dt); dotChay(dt); troiChay(dt); hatChay(dt); khoiChay(dt); xacChay(dt); songChay(dt);
        for (const d of denLong) { d.g.rotation.z = Math.sin(t * .9 + d.pha) * .05; d.q.material.opacity = .3 + Math.sin(t * 3.1 + d.pha) * .05; }
        den.intensity = 14 + Math.sin(t * 7) * .5 + Math.sin(t * 13) * .35; chop.intensity *= Math.max(0, 1 - dt * 9); if (chop.intensity < .05) chop.intensity = 0;
        if (quang0.userData.t > 0) { quang0.userData.t -= dt; quang0.material.opacity = Math.max(0, quang0.userData.t) * .7; }
        phaoHoaCho -= dt; if (phaoHoaCho <= 0) { if (!calm) noHoa(); phaoHoaCho = phaoHoaDay > 0 ? (phaoHoaDay--, ngau(.3, .7)) : ngau(3.5, 7); }
        const k = em(dt, zoom ? 3.4 : 2.6), d = zoom || may0; mq.dich.lerp(d.dich, k); mq.xa += (d.xa - mq.xa) * k;
        datMay(mq.dich, mq.xa, may0.cao);
        if (rung > 0) { rung = Math.max(0, rung - dt * 2.2); const q = rung * rung * .24; cam.position.x += ngau(-q, q); cam.position.y += ngau(-q, q); cam.updateMatrixWorld(); }
    }
    // Chạy theo đồng hồ thật, chia bước nhỏ: máy yếu vẽ ít khung hình thì cảnh giật hơn chứ không chậm đi.
    function toiGio(ms) {
        let con = (truocGio ? Math.min(6, (ms - truocGio) / 1000) : .016) * tocDo; truocGio = ms;
        while (con > 1e-4) { const dt = Math.min(.05, con); buoc(dt); con -= dt; }
    }
    // Lúc chỉ ngồi chờ thì 30 khung một giây là đủ mượt, có chuyện mới vẽ 60; cửa sổ không được chọn thì vẽ thưa hơn nữa.
    // Card đồ họa liền của laptop vẽ một khung mất khoảng 20 ms, để chạy hết cỡ là nóng máy và đơ cả tab bên cạnh.
    const dangDien = () => !!(dot || bay.length || zoom || rung > 0 || xacDong || songDs.length || chop.intensity > .5
        || Math.abs(mq.xa - may0.xa) > .05 || mq.dich.distanceTo(may0.dich) > .02 || bat.some(b => b.lac > 0) || ghe.some(c => c.n?.cuChi));
    function ve(ms) {
        if (dung) return; khung = requestAnimationFrame(ve);
        const chon = document.hasFocus?.() ?? true, nhip = dangDien() ? (chon ? 60 : 30) : chon ? 30 : 15;
        if (ms - lanVe < 1000 / nhip - 4) return;
        lanVe = ms;
        if (++demKhung % 20 === 0 && (canvas.clientWidth !== rong || canvas.clientHeight !== caoK) && canvas.clientWidth) vua();
        toiGio(ms);
        may.render(canh, cam);
    }
    // Tab bị ẩn hay cửa sổ bị che thì trình duyệt ngừng gọi vòng vẽ, mà màn chơi còn đợi diễn xong (lật bài, châm pháo).
    // Đứng ở đó thì cả bàn đứng theo nếu máy này đang giữ bàn, nên lúc ấy vẫn cho cảnh đi tiếp, chỉ không vẽ.
    const giuNhip = setInterval(() => { const ms = performance.now(); if (ms - truocGio < 300) return; lang = true; try { toiGio(ms); } finally { lang = false; } }, 250);
    vua(); khung = requestAnimationFrame(ve);

    const chieuRa = new T.Vector3();
    function viTri(g, cao = 2.5) { // chỗ trên màn hình (px trong canvas) để đặt tên và lời nói của ghế g
        const c = ghe[g]; if (!c) return null;
        if (g === me) return { x: rong / 2, y: caoK - 8, toi: true };
        chieuRa.set(c.x, cao * (c.n?.goc.scale.x || 1), c.z).project(cam); return { x: (chieuRa.x + 1) / 2 * rong, y: (1 - chieuRa.y) / 2 * caoK };
    }
    function huy() {
        dung = true; cancelAnimationFrame(khung); clearInterval(giuNhip);
        canh.traverse(o => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.(); }); });
        canh.environment?.dispose?.(); may.dispose(); may.forceContextLoss?.();
    }
    return { thoiTiet, xep, viTri, up, thuBai, lat, xepBat, lac, moBat, dayDai, tuoi, cham, bieuCam, noi, cuChi, nhinVe, nhot, chet, tinhLai, mung, phaoGiay, noHoa: n => { phaoHoaDay = n; phaoHoaCho = 0; }, tocDo: k => { tocDo = k; }, vua, huy, veThu: () => may.render(canh, cam), get dangDot() { return !!dot; } };
}
