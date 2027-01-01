// Cảnh 3D của Dê chạy Tết. Mô hình ở art/3d/chay.bin (tools/art3d/chay.py), vẽ bằng three.js (giấy phép MIT).
// Trục: x ngang, y lên, chạy về phía -z; quãng đường d nằm ở z = -d.
import * as T from './three.js?v=188';
import { dungMe, dungDep } from './chay-me.js?v=1';

const LAN = 2.3, KHUC = 24, XA = 108;
const daMo = {};
export async function tai(baoTien, tep = 'art/3d/chay.bin?v=chay1') { // tải và mở gói mô hình, mỗi gói một lần; Du xuân cũng dùng
    if (daMo[tep]) return daMo[tep];
    const kho = document.documentElement.dataset.kho; // kho hình trên GitHub, hỏng thì lấy ở Firebase
    let res = kho ? await fetch(kho + tep, { credentials: 'omit' }).catch(() => null) : null; if (!res?.ok) res = await fetch(tep); if (!res.ok) throw new Error('Không tải được hình');
    let buf = await res.arrayBuffer(); baoTien?.(.7);
    const dau = new Uint8Array(buf, 0, 2);
    if (dau[0] === 31 && dau[1] === 139) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const b = new Uint8Array(buf), [jl, nv, ni] = new Uint32Array(buf, 0, 3); const head = JSON.parse(new TextDecoder().decode(b.subarray(12, 12 + jl)));
    let o = 12 + jl; const pos = new Int16Array(nv * 3), nor = new Int8Array(nv * 3), col = new Uint8Array(nv * 4), idx = new Uint16Array(ni);
    for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + (b[o + i] | b[o + nv + i] << 8) << 16 >> 16; pos[i * 3 + k] = s; } o += nv * 2; }
    for (let k = 0; k < 3; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + b[o + i] << 24 >> 24; nor[i * 3 + k] = s; } o += nv; }
    for (let k = 0; k < 4; k++) { let s = 0; for (let i = 0; i < nv; i++) { s = s + b[o + i] & 255; col[i * 4 + k] = s; } o += nv; }
    const khoMau = {};
    for (const [ten, [ti, khuc]] of Object.entries(head)) khoMau[ten] = khuc.map(([n, goc, v, vc, i, ic]) => {
        const g = new T.BufferGeometry(), p = new Float32Array(vc * 3); for (let k = 0; k < vc * 3; k++) p[k] = pos[v * 3 + k] * ti;
        const chi = idx.subarray(i, i + ic); let moi = 0; for (let k = 0; k < ic; k++) { const c = moi - (b[o + i + k] | b[o + ni + i + k] << 8); chi[k] = c; if (c === moi) moi++; }
        g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nor.subarray(v * 3, (v + vc) * 3), 3, true));
        g.setAttribute('aC', new T.BufferAttribute(col.subarray(v * 4, (v + vc) * 4), 4, false)); g.setIndex(new T.BufferAttribute(chi, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
        return { n, goc, g };
    });
    baoTien?.(1); return daMo[tep] = khoMau;
}

// Đường cong nhẹ xuống phía xa cho giống đang chạy trên lưng đồi; mọi chất liệu dùng chung một phép uốn.
const uon = { value: .0011 }, uonNgang = { value: 0 };
const themUon = shader => {
    shader.uniforms.uUon = uon; shader.uniforms.uNgang = uonNgang;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUon,uNgang;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{float zz=mvPosition.z*mvPosition.z;mvPosition.y-=zz*uUon;mvPosition.x+=zz*uNgang;gl_Position=projectionMatrix*mvPosition;}');
};
// Tấm dựng đứng (bóng lời, tên, quầng đèn) dùng shader riêng của three nên phải uốn điểm neo ở đây, không thì ở xa chúng treo lơ lửng rồi mới tụt xuống đầu nhân vật.
const themUonHinh = shader => {
    shader.uniforms.uUon = uon; shader.uniforms.uNgang = uonNgang;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float uUon,uNgang;')
        .replace('vec4 mvPosition = modelViewMatrix[ 3 ];', 'vec4 mvPosition = modelViewMatrix[ 3 ];\n{float zz=mvPosition.z*mvPosition.z;mvPosition.y-=zz*uUon;mvPosition.x+=zz*uNgang;}');
};
const tamDung = o => { const m = new T.SpriteMaterial(o); m.onBeforeCompile = themUonHinh; return m; };
export function chatLieu(aoMau) {
    const m = new T.MeshStandardMaterial({ roughness: .7, metalness: 0 }); m.userData = { sang: { value: 1.25 }, ao: { value: new T.Color(aoMau || '#ffffff') }, doi: { value: aoMau ? 1 : 0 }, chop: { value: 0 } };
    m.onBeforeCompile = shader => {
        themUon(shader); shader.uniforms.uSang = m.userData.sang; shader.uniforms.uAo = m.userData.ao; shader.uniforms.uDoi = m.userData.doi; shader.uniforms.uChop = m.userData.chop;
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(pow(aC.rgb/255.,vec3(2.2)),aC.a);');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;uniform vec3 uAo;uniform float uSang,uDoi,uChop;')
            .replace('#include <color_fragment>', 'float kC=floor(vC.a+.5);vec3 mC=vC.rgb;if(uDoi>.5&&kC<.5&&mC.r>max(mC.g,mC.b)*4.){mC=uAo*(mC.r/.49);}diffuseColor.rgb=mC;')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kC<.5?.74:kC<1.5?.3:.26;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kC>1.5&&kC<2.5?.85:0.;')
            .replace('#include <emissivemap_fragment>', 'if(kC>2.5)totalEmissiveRadiance+=mC*uSang;else totalEmissiveRadiance+=mC*(kC>1.5?.2:.07);totalEmissiveRadiance+=vec3(uChop);');
    };
    return m;
}
const hoaTiet = (w, h, ve) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
const ngau = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };

const KHU = [ // trời trên, trời dưới, sương, ánh trời, ánh đất, nắng, độ sáng đèn
    { tren: '#0b0a2e', duoi: '#8a1f4a', suong: '#5a1840', troi: '#8f86ff', dat: '#6b2412', nang: '#ffb877', nm: 1.5, hm: 1.7, den: 1.5, sao: 1 },
    { tren: '#3a2b86', duoi: '#ff9a5c', suong: '#ee8a63', troi: '#ffc6b0', dat: '#8a3b2a', nang: '#ffd08a', nm: 2.6, hm: 1.9, den: 1.05, sao: .25 },
    { tren: '#3f9fe0', duoi: '#ffe9b8', suong: '#d9e8c4', troi: '#dff2ff', dat: '#7a8a3a', nang: '#fff0c4', nm: 3.0, hm: 2.1, den: .85, sao: 0 }
];

export function dungCanh(canvas, kho, { ao = '#c30811', non = false, nhe = false } = {}) {
    kho.ho_me ||= dungMe(T); kho.dep ||= dungDep(T);
    const may = new T.WebGLRenderer({ canvas, antialias: !nhe, powerPreference: 'high-performance' }); may.outputColorSpace = T.SRGBColorSpace; may.toneMapping = T.NeutralToneMapping; may.toneMappingExposure = 1.02;
    const canh = new T.Scene(), cam = new T.PerspectiveCamera(62, 1, .1, 190); canh.fog = new T.Fog('#5a1840', 40, XA);
    const troi = new T.HemisphereLight('#fff', '#333', 1.6), nang = new T.DirectionalLight('#fff', 2); nang.position.set(4, 9, 6); canh.add(troi, nang, nang.target);
    { // phản chiếu cho đồ bóng và vàng: một phòng tranh nhỏ
        const s = new T.Scene(), nen = new T.Mesh(new T.SphereGeometry(8, 16, 12), new T.MeshBasicMaterial({ color: '#4a2530', side: T.BackSide })); s.add(nen);
        for (const [x, y, z, r, c] of [[-4, 5, 3, 2, '#fff6e0'], [5, 4, -2, 1.4, '#ffcf7a'], [0, 6, -4, 2, '#ffffff'], [-5, 0, -4, 1.4, '#ff6a4a'], [4, 1, 5, 1.6, '#ffe0b0']]) { const m = new T.Mesh(new T.SphereGeometry(r, 12, 8), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(4) })); m.position.set(x, y, z); s.add(m); }
        const p = new T.PMREMGenerator(may); canh.environment = p.fromScene(s, .05).texture; canh.environmentIntensity = .55; p.dispose();
    }
    const chung = chatLieu(), cua = {}; const boDe = mau => cua[mau] ||= chatLieu(mau);

    // ---------- Trời ----------
    // Số ngẫu nhiên cho mây và sao lấy từ bảng 64×64, không dùng sin() trong shader: mỗi card đồ hoạ làm tròn sin() một kiểu nên mây bị vệt cắt ở mép ô.
    const hatTroi = new Uint8Array(64 * 64 * 4); { let x = 20270206; for (let i = 0; i < hatTroi.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; hatTroi[i] = x >>> 24; } }
    const bangTroi = new T.DataTexture(hatTroi, 64, 64); bangTroi.needsUpdate = true;
    const troiMat = new T.ShaderMaterial({
        side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, sao: { value: 1 }, t: { value: 0 }, bang: { value: bangTroi } },
        vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 p;uniform vec3 a,b;uniform float sao,t;uniform sampler2D bang;
            float h(vec2 q){return texelFetch(bang,ivec2(floor(q+.5))&63,0).r;}
            float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
            void main(){float y=max(p.y,0.);vec3 c=mix(b,a,pow(smoothstep(-.02,.62,y),.72));vec2 u=p.xz/(y+.3)*vec2(1.6,3.2)+20.;
            float m=smoothstep(.52,.95,n(u*vec2(1.,1.3)+vec2(t*.01,0.))*.62+n(u*vec2(2.6,3.4))*.38);c=mix(c,mix(b,vec3(1.,.93,.82),.55),m*.5*smoothstep(.0,.12,y)*smoothstep(.75,.3,y));
            vec2 g=floor(vec2(atan(p.x,-p.z)*70.,p.y*70.));vec2 gf=fract(vec2(atan(p.x,-p.z)*70.,p.y*70.))-.5;float s=step(.985,h(g))*smoothstep(.34,.05,length(gf)*(1.+h(g+9.)));c+=sao*s*smoothstep(.1,.35,y)*(.55+.45*sin(t*2.+h(g+3.)*40.));gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
            }`
    });
    const vom = new T.Mesh(new T.SphereGeometry(170, 32, 20), troiMat); vom.frustumCulled = false; canh.add(vom);
    const dia = hoaTiet(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const trang = new T.Sprite(new T.SpriteMaterial({ map: hoaTiet(256, 256, c => { const g = c.createRadialGradient(128, 128, 40, 128, 128, 128); g.addColorStop(0, 'rgba(255,240,200,.75)'); g.addColorStop(.4, 'rgba(255,214,140,.25)'); g.addColorStop(1, 'rgba(255,200,120,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(128, 128, 56, 0, 7); c.fill(); c.fillStyle = 'rgba(226,196,130,.5)'; for (const [x, y, r] of [[108, 112, 13], [146, 136, 18], [120, 152, 9], [152, 102, 8]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }), fog: false, depthWrite: false })); trang.scale.setScalar(44); canh.add(trang);

    // ---------- Mặt đường theo khu ----------
    const vaDuong = [
        (c, w, h) => { const r = ngau(7); c.fillStyle = '#6d5a66'; c.fillRect(0, 0, w, h); const q = 32; for (let y = 0; y < h / q; y++) for (let x = -1; x < w / 64 + 1; x++) { const s = 96 + r() * 34; c.fillStyle = `rgb(${s + 14},${s - 2},${s + 8})`; const X = x * 64 + (y % 2) * 32; c.beginPath(); c.roundRect(X + 2, y * q + 2, 60, q - 4, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(X + 7, y * q + 4, 48, 3); } },
        (c, w, h) => { const r = ngau(11); c.fillStyle = '#8c3f2c'; c.fillRect(0, 0, w, h); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const s = r() * 26, doc = (x + y) % 2; c.fillStyle = `rgb(${188 + s},${92 + s * .7},${62 + s * .6})`; for (let k = 0; k < 2; k++) { c.beginPath(); doc ? c.roundRect(x * 32 + 1 + k * 16, y * 32 + 1, 14, 30, 3) : c.roundRect(x * 32 + 1, y * 32 + 1 + k * 16, 30, 14, 3); c.fill(); } } for (let i = 0; i < 46; i++) { c.fillStyle = ['#ffb3cb', '#ffd84a', '#ff7fa6'][i % 3]; c.beginPath(); c.ellipse(r() * w, r() * h, 5, 3, r() * 6, 0, 7); c.fill(); } },
        (c, w, h) => { const r = ngau(17); c.fillStyle = '#c99a5e'; c.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const s = r(); c.fillStyle = s < .5 ? 'rgba(120,78,36,.16)' : 'rgba(255,232,180,.2)'; c.beginPath(); c.ellipse(r() * w, r() * h, 3 + r() * 13, 2 + r() * 5, r() * 3, 0, 7); c.fill(); } for (const x of [w / 3, w * 2 / 3]) for (let y = 0; y < h; y += 13) { c.fillStyle = ['#6fae3c', '#8ac64c', '#4f8f30'][Math.floor(r() * 3)]; c.beginPath(); c.ellipse(x + (r() - .5) * 20, y, 3, 9, (r() - .5) * 1.2, 0, 7); c.fill(); } }
    ];
    const vaLe = [
        (c, w, h) => { c.fillStyle = '#85707c'; c.fillRect(0, 0, w, h); const r = ngau(3); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const s = r() * 22; c.fillStyle = (x + y) % 2 ? `rgb(${168 + s},${134 + s},${132 + s})` : `rgb(${140 + s},${98 + s},${104 + s})`; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } },
        (c, w, h) => { c.fillStyle = '#d9b48a'; c.fillRect(0, 0, w, h); const r = ngau(5); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const s = r() * 20; c.fillStyle = (x + y) % 2 ? `rgb(${226 + s},${190 + s},${150 + s})` : `rgb(${206 + s},${150 + s},${118 + s})`; c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } },
        (c, w, h) => { c.fillStyle = '#5f9a36'; c.fillRect(0, 0, w, h); const r = ngau(9); for (let i = 0; i < 1300; i++) { c.strokeStyle = ['#7dbb45', '#4b8229', '#97cf58', '#6aa53a'][i % 4]; c.lineWidth = 2; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 8, y - 5 - r() * 9); c.stroke(); } for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#ffe27a' : '#fff'; c.beginPath(); c.arc(r() * w, r() * h, 3, 0, 7); c.fill(); } }
    ];
    const matDuong = (ve, w, h, rx, ry) => { const t = hoaTiet(w, h, ve); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = Math.min(8, may.capabilities.getMaxAnisotropy()); const m = new T.MeshStandardMaterial({ map: t, roughness: .82 }); m.onBeforeCompile = themUon; return m; };
    const nenDuong = vaDuong.map(v => matDuong(v, 512, 512, 1, KHUC / 7)), nenLe = vaLe.map((v, i) => matDuong(v, 256, 256, i === 2 ? 5 : 3, KHUC / (i === 2 ? 7 : 4)));
    const tam = (w, d) => { const g = new T.PlaneGeometry(w, d, 1, 8); g.rotateX(-Math.PI / 2); return g; };
    const gDuong = tam(7.2, KHUC), gLe = tam(15, KHUC), gBo = (() => { const g = new T.PlaneGeometry(.26, KHUC, 1, 8); g.rotateX(-Math.PI / 2); return g; })();
    const matBo = [0, 1, 2].map(i => { const m = new T.MeshStandardMaterial({ color: ['#e8c27a', '#ffe4b0', '#8a6a3c'][i], roughness: .6 }); m.onBeforeCompile = themUon; return m; });
    const bongMat = new T.MeshBasicMaterial({ map: dia, color: '#12040c', transparent: true, opacity: .55, depthWrite: false }); bongMat.onBeforeCompile = themUon;
    const gBong = new T.PlaneGeometry(1, 1); gBong.rotateX(-Math.PI / 2);
    const quangMat = tamDung({ map: dia, color: '#ff8a3a', transparent: true, opacity: .5, blending: T.AdditiveBlending, depthWrite: false, fog: false });

    // ---------- Lấy mô hình từ kho, trả về kho khi khuất ----------
    const ranh = {}, gan = new Set();
    function lay(ten, mat = chung) {
        const p = (ranh[ten] ||= []).pop(); if (p) { p.visible = true; canh.add(p); return p; }
        const g = new T.Group(); g.userData = { ten, k: {} };
        for (const q of kho[ten]) { const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); g.add(m); g.userData.k[q.n] = m; m.userData.goc = q.goc; }
        canh.add(g); return g;
    }
    const tra = g => { canh.remove(g); gan.delete(g); ranh[g.userData.ten].push(g); };

    // ---------- Phố hai bên ----------
    const khuc = new Map(), khuCua = d => Math.floor(Math.max(0, d) / 600) % 3;
    function dungKhuc(i) {
        const d = i * KHUC, k = khuCua(d + 1), r = ngau((i + 7) * 7919 % 99991 + 1), ds = [], g = new T.Group(); for (let n = 0; n < 4; n++) r();
        const nen = new T.Mesh(gDuong, nenDuong[k]); nen.position.set(0, 0, -d - KHUC / 2); g.add(nen);
        for (const s of [-1, 1]) { const le = new T.Mesh(gLe, nenLe[k]); le.position.set(s * 11.1, k === 2 ? .02 : .12, -d - KHUC / 2); g.add(le); const bo = new T.Mesh(gBo, matBo[k]); bo.position.set(s * 3.68, k === 2 ? .05 : .15, -d - KHUC / 2); g.add(bo); }
        canh.add(g);
        const dat = (ten, x, z, quay = 0, ti = 1, y = .1) => { const m = lay(ten); m.position.set(x, y, -(d + z)); m.rotation.set(0, quay, 0); m.scale.setScalar(ti); ds.push(m); if (kho[ten + '_x']) { m.userData.xa = undefined; gan.add(m); } return m; };
        const quang = (x, y, z, c, ti) => { const q = new T.Sprite(quangMat); q.position.set(x, y, -(d + z)); q.scale.setScalar(ti); g.add(q); };
        for (const s of [-1, 1]) {
            const mat = s < 0 ? 0 : Math.PI;
            if (k === 0) {
                let z = 1.8; while (z < KHUC) { const n = 1 + Math.floor(r() * 4), w = [0, 3.6, 3.2, 3.4, 3.8][n]; if (z + w > KHUC + 1) break; dat('nha' + n, s * 6.9, z + w / 2 - 1.8, mat); z += w + .12; }
                dat('cotden', s * 4.35, 4 + (s > 0 ? 9 : 0), s < 0 ? 0 : Math.PI); quang(s * 3.35, 3.7, 4 + (s > 0 ? 9 : 0), 0, 3.4);
                if (r() < .6) dat(r() < .5 ? 'caydao' : 'caymai', s * 4.75, 14 + r() * 5 - (s > 0 ? 9 : 0), r() * 6, .82);
            } else if (k === 1) {
                for (const z of [4, 12.5, 20]) { const q = r(); if (q < .55) dat('saphoa', s * 6.3, z, mat, 1.12); else { dat(q < .78 ? 'caydao' : 'caymai', s * 5.3, z - 1.6, r() * 6, 1.05 + r() * .3); dat(q < .7 ? 'caymai' : 'quat', s * 6.5, z + 1.7, r() * 6, 1.1); } }
                dat('nha' + (1 + Math.floor(r() * 4)), s * 11.4, 6, mat, 1.1); dat('nha' + (1 + Math.floor(r() * 4)), s * 11.4, 17, mat, 1.1); if (r() < .4) dat('neu', s * 4.5, 23, s < 0 ? 0 : Math.PI);
            } else {
                dat('tre', s * (6.4 + r() * 2), 3 + r() * 4, r() * 6, 1.05); if (r() < .6) dat('tre', s * (9 + r() * 2.5), 11 + r() * 4, r() * 6, 1.15);
                const q = r(); if (q < .45) dat('nhala', s * 7.6, 16, mat, 1.1); else if (q < .75) dat('trau', s * 6, 15, r() * 6, 1.1); else dat('rom', s * 6.4, 16, 0, 1.15);
                if (r() < .55) dat('rom', s * 12, 21, 0, 1.2); if (r() < .4) dat('neu', s * 4.8, 10, s < 0 ? 0 : Math.PI); if (r() < .5) dat('caydao', s * 4.9, 21.5, r() * 6, .9);
            }
        }
        if (k === 0 || (k === 1 && i % 2)) dat('daydem', 0, 12, 0, 1, 1.3);
        if (Math.abs(d + KHUC / 2 - Math.round((d + KHUC / 2) / 600) * 600) <= KHUC / 2 && d > 100) dat('cong', 0, Math.round((d + KHUC / 2) / 600) * 600 - d, 0, 1, 0);
        khuc.set(i, { g, ds });
    }
    function phoTheo(d) {
        for (const m of gan) { const xa = -m.position.z - d > 34; if (m.userData.xa !== xa) { m.userData.xa = xa; m.children[0].geometry = kho[m.userData.ten + (xa ? '_x' : '')][0].g; } }
        const a = Math.floor((d - 10) / KHUC), b = Math.floor((d + XA) / KHUC);
        for (const [i, k] of khuc) if (i < a || i > b) { canh.remove(k.g); k.ds.forEach(tra); khuc.delete(i); }
        for (let i = a; i <= b; i++) if (!khuc.has(i)) { dungKhuc(i); if (khuc.size > 4) break; } // mỗi khung hình dựng tối đa một khúc khi đang chạy
    }

    // ---------- Hạt: xu văng, bụi, giấy màu, pháo hoa ----------
    const SO = nhe ? 160 : 420, hat = { p: new Float32Array(SO * 3), v: new Float32Array(SO * 3), c: new Float32Array(SO * 3), s: new Float32Array(SO), l: new Float32Array(SO), t: new Float32Array(SO), g: new Float32Array(SO), i: 0 };
    const gHat = new T.BufferGeometry(); gHat.setAttribute('position', new T.BufferAttribute(hat.p, 3)); gHat.setAttribute('mau', new T.BufferAttribute(hat.c, 3)); gHat.setAttribute('co', new T.BufferAttribute(hat.s, 1));
    const mHat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao: { value: 800 } }, vertexShader: 'attribute vec3 mau;attribute float co;varying vec3 vM;uniform float cao;void main(){vM=mau;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(120.,co*cao/max(.5,-q.z));}', fragmentShader: 'varying vec3 vM;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,r);gl_FragColor=vec4(vM*(a*a+.6*smoothstep(.35,0.,r)),1.);}' });
    const diem = new T.Points(gHat, mHat); diem.frustumCulled = false; canh.add(diem);
    const mauTam = new T.Color();
    function phun(x, y, z, n, { mau = ['#ffd263'], luc = 4, len = 3, co = .22, song = .7, nang: roi = 9, vz = 0 } = {}) {
        if (nhe) n = Math.ceil(n * .5);
        for (let k = 0; k < n; k++) { const i = hat.i = (hat.i + 1) % SO, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), q = luc * (.4 + .6 * Math.random()); hat.p.set([x, y, z], i * 3); hat.v.set([Math.cos(a) * Math.sin(b) * q, Math.sin(a) * Math.sin(b) * q + len, Math.cos(b) * q + vz], i * 3); mauTam.set(mau[Math.floor(Math.random() * mau.length)]); hat.c.set([mauTam.r, mauTam.g, mauTam.b], i * 3); hat.s[i] = co * (.6 + .8 * Math.random()); hat.l[i] = hat.t[i] = song * (.6 + .7 * Math.random()); hat.g[i] = roi; }
    }
    function hatChay(dt) {
        for (let i = 0; i < SO; i++) { if (hat.t[i] <= 0) { hat.s[i] = 0; continue; } hat.t[i] -= dt; const k = i * 3; hat.v[k + 1] -= hat.g[i] * dt; for (let q = 0; q < 3; q++) hat.p[k + q] += hat.v[k + q] * dt; if (hat.t[i] < hat.l[i] * .4) hat.s[i] *= .92; }
        for (const a of ['position', 'mau', 'co']) gHat.attributes[a].needsUpdate = true;
    }

    // ---------- Nhân vật ----------
    const bong = ti => { const b = new T.Mesh(gBong, bongMat); b.scale.set(ti, 1, ti); b.renderOrder = 1; canh.add(b); return b; };
    function taoDe(mau, doiNon) {
        const mat = boDe(mau), g = new T.Group(), k = {}; for (const q of kho.de) { const m = new T.Mesh(q.g, q.n === 'dau' ? chung : mat); m.position.set(...q.goc); g.add(m); k[q.n] = m; m.userData.goc = q.goc; }
        if (doiNon) { const n = new T.Mesh(kho.non[0].g, chung); n.scale.setScalar(1.12); n.position.set(0, .84, 0); n.rotation.x = -.12; k.dau.add(n); }
        const goc = new T.Group(); goc.add(g); canh.add(goc); return { goc, g, k, bong: bong(2), pha: 0, mat };
    }
    // Dáng chạy, nhảy, trượt, bay, ngã; p là pha bước chân.
    function dang(n, s, dt) {
        const { k, g } = n, y0 = s.nguoi ? 1.47 : .5; n.pha += dt * (s.v || 0) * .92; const p = n.pha, sin = Math.sin(p), cos = Math.cos(p), chay = Math.min(1, (s.v || 0) / 8), em = 1 - Math.exp(-dt * 16);
        const muc = n.muc ||= { ngua: 0, ha: 0, tayT: 0, tayP: 0, chanT: 0, chanP: 0, xoe: 0, nghieng: 0, xoay: 0 };
        let m;
        if (s.kieu === 'truot') m = { ngua: -1.05, ha: -.34, tayT: -2.2, tayP: -2.2, chanT: 1.0, chanP: .75, xoe: .3 };
        else if (s.kieu === 'nhay') m = { ngua: .12, ha: 0, tayT: 2.5, tayP: 2.3, chanT: 1.15, chanP: -.75, xoe: .35 };
        else if (s.kieu === 'bay') m = { ngua: .95, ha: .1, tayT: 2.9, tayP: 2.9, chanT: -.35 + sin * .18, chanP: -.35 - sin * .18, xoe: .22 };
        else if (s.kieu === 'nga') m = { ngua: -1.45, ha: -.42, tayT: 2.4, tayP: 2.4, chanT: .7, chanP: .3, xoe: .8 };
        else if (s.kieu === 'vui') m = { ngua: 0, ha: Math.abs(Math.sin(s.t * 6)) * .32, tayT: 2.7 + Math.sin(s.t * 12) * .25, tayP: 2.7 - Math.sin(s.t * 12) * .25, chanT: .1, chanP: -.1, xoe: .4 };
        else if (s.kieu === 'dung') m = { ngua: 0, ha: Math.sin(s.t * 2.4) * .015, tayT: .12 + Math.sin(s.t * 2.4) * .05, tayP: .12 - Math.sin(s.t * 2.4) * .05, chanT: 0, chanP: 0, xoe: .06 };
        else m = { ngua: .2 * chay, ha: Math.abs(cos) * .15 * chay, tayT: sin * 1.15 * chay + .25, tayP: -sin * 1.15 * chay + .25, chanT: -sin * 1.15 * chay, chanP: sin * 1.15 * chay, xoe: .12 };
        for (const q in m) muc[q] += (m[q] - muc[q]) * (s.kieu ? em : Math.min(1, em * 2.4)); muc.nghieng += ((s.lech || 0) - muc.nghieng) * em;
        g.rotation.set(muc.ngua, 0, -muc.nghieng * .3 + (s.kieu ? 0 : sin * .05 * chay), 'YXZ'); g.position.y = y0 + muc.ha;
        k.tayT.rotation.set(-muc.tayT, 0, -muc.xoe); k.tayP.rotation.set(-muc.tayP, 0, muc.xoe); k.chanT.rotation.x = -muc.chanT; k.chanP.rotation.x = -muc.chanP;
        k.than.rotation.y = s.kieu ? 0 : sin * .1 * chay; k.dau.rotation.set(-muc.ngua * (s.kieu === 'bay' ? .85 : s.kieu === 'truot' ? .55 : .6) + (s.kieu ? 0 : Math.abs(cos) * .06 * chay), muc.nghieng * -.35 + (s.nhin || 0), s.kieu ? 0 : -sin * .06 * chay);
        if (k.khan) k.khan.rotation.set(-.55 * chay + Math.sin(p * 1.7) * .16 - muc.ngua * .3, Math.sin(p * .9) * .2, 0); if (k.duoi) k.duoi.rotation.set(Math.sin(p * 2) * .3, Math.cos(p * 2) * .45, 0);
        if (k.khan && k.dau) k.khan.position.set(k.khan.userData.goc[0], k.khan.userData.goc[1], k.khan.userData.goc[2]);
    }
    function taoNguoi(ten) { const g = new T.Group(), k = {}; for (const q of kho['ho_' + ten]) { const m = new T.Mesh(q.g, chung); m.position.set(...q.goc); g.add(m); k[q.n] = m; m.userData.goc = q.goc; } const goc = new T.Group(); goc.add(g); canh.add(goc); return { goc, g, k, bong: bong(2), pha: 0 }; }

    // Bong bóng lời hỏi
    const loi = {};
    function bongLoi(chu) {
        const mat = loi[chu] ||= tamDung({ depthWrite: false, map: hoaTiet(512, 176, (c, w) => { c.font = '700 54px "Be Vietnam Pro",sans-serif'; const r = Math.min(w - 12, c.measureText(chu).width + 56), x = (w - r) / 2; c.fillStyle = '#fffaf0'; c.strokeStyle = '#c8141b'; c.lineWidth = 7; c.beginPath(); c.roundRect(x, 8, r, 112, 40); c.fill(); c.stroke(); c.beginPath(); c.moveTo(w / 2 - 22, 116); c.lineTo(w / 2, 164); c.lineTo(w / 2 + 22, 116); c.fill(); c.stroke(); c.fillRect(w / 2 - 20, 106, 40, 13); c.fillStyle = '#5a0a10'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(chu, w / 2, 66, r - 40); }) });
        const s = new T.Sprite(mat); s.scale.set(3.4, 1.17, 1); return s;
    }
    function nhan(chu, mau = '#ffd263') { const s = new T.Sprite(tamDung({ depthTest: false, transparent: true, map: hoaTiet(384, 96, (c, w, h) => { c.font = '700 50px "Be Vietnam Pro",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = 'rgba(40,4,10,.85)'; c.strokeText(chu, w / 2, h / 2, w - 20); c.fillStyle = mau; c.fillText(chu, w / 2, h / 2, w - 20); }) })); s.scale.set(1.7, .42, 1); return s; }

    // ---------- Vật trên đường ----------
    const vatRa = new Map(), quaRa = new Map(); let de = taoDe(ao, non), duoi = null; const khach = new Map();
    function vatTheo(g, t, dt) {
        for (const [o, m] of vatRa) if (o.z < g.d - 14 || !m.con) { tra(m.g); if (m.b) canh.remove(m.b); if (m.s) canh.remove(m.s); vatRa.delete(o); }
        for (const h of g.road.hang) {
            if (h.z < g.d - 12) continue; if (h.z > g.d + 104) break;
            for (const o of h.o) {
                let m = vatRa.get(o);
                if (!m) { const q = lay(o.k); m = { g: q, con: true, b: bong(o.k === 'xetai' ? 5.4 : o.c === 'truot' ? 0.01 : 2.7), nay: 0 }; if (o.hoi !== undefined && hoiChu) { m.s = bongLoi(hoiChu[o.hoi]); canh.add(m.s); } q.rotation.set(0, 0, 0); q.scale.setScalar(o.k.startsWith('ho_') ? 1 : 1); vatRa.set(o, m); }
                const z = -g.xe(o, g.d), x = o.l * LAN; let y = o.k.startsWith('ho_') ? 1.75 : 0;
                if (o.vo) { m.nay += dt; m.g.position.set(x + (o.l || .6) * m.nay * 9, y + m.nay * 7 - m.nay * m.nay * 14, z - m.nay * 9); m.g.rotation.set(m.nay * 7, m.nay * 5, m.nay * 4); m.b.visible = false; if (m.s) m.s.visible = false; if (m.nay > 1.1) m.con = false; continue; }
                if (o.k.startsWith('ho_')) { const k = m.g.userData.k; y += Math.abs(Math.sin(t * 5 + o.z)) * .09; k.tayT.rotation.set(-2.5 + Math.sin(t * 9 + o.z) * .35, 0, -.35); k.tayP.rotation.set(-.9 + Math.sin(t * 7) * .15, 0, .1); k.dau.rotation.set(0, Math.sin(t * 3 + o.z) * .16, Math.sin(t * 5) * .06); }
                else if (o.k === 'lan') { m.g.userData.k.dau.rotation.set(Math.sin(t * 8 + o.z) * .2, Math.sin(t * 4 + o.z) * .35, 0); m.g.userData.k.dau.position.y = 1.25 + Math.abs(Math.sin(t * 8)) * .16; }
                else if (o.k === 'xemay') { y = Math.abs(Math.sin(t * 22)) * .025; m.g.rotation.z = Math.sin(t * 3 + o.z) * .05; }
                else if (o.k === 'phoi') m.g.rotation.x = Math.sin(t * 2.2 + o.z) * .025;
                m.g.position.set(x, y, z); m.b.position.set(x, .03, z);
                if (m.s) { const xa = g.xe(o, g.d) - g.d, k = Math.max(.52, Math.min(1, (xa + 5) / 24)); m.s.visible = xa > 2.5; m.s.scale.set(3.4 * k, 1.17 * k, 1); m.s.position.set(x * .7 + camX * .3, (o.k === 'lan' ? 3.05 : 2.8) + .58 * k, z + .3); }
            }
        }
        for (const [q, m] of quaRa) if (q.an || q.z < g.d - 4) { tra(m); quaRa.delete(q); }
        for (const q of g.road.qua) {
            if (q.z < g.d - 3 || q.an) continue; if (q.z > g.d + 86) break;
            let m = quaRa.get(q); if (!m) { m = lay(q.k === 'nem' ? 'bao' : q.k); m.scale.setScalar(q.k === 'xu' ? 1.05 : q.k === 'bao' ? .95 : 1.25); m.rotation.set(0, 0, 0); quaRa.set(q, m); }
            if (g.nam > 0 && q.k === 'xu' && q.z - g.d < 9 && Math.abs(q.y - g.y) < 4) { q.x ??= q.l * LAN; q.x += (g.x - q.x) * .22; q.y += (g.y + 1 - q.y) * .22; }
            m.position.set(q.x ?? q.l * LAN, q.y + (q.k === 'xu' ? 0 : Math.sin(t * 3 + q.z) * .12), -q.z); m.rotation.y = t * (q.k === 'xu' ? 3.6 : 2) + q.z * .35;
        }
    }
    // Dép mẹ ném: vòng đỏ báo làn sắp dính, chiếc dép bay vòng từ sau lưng tới rồi nằm lại trên đường.
    const vongMat = new T.MeshBasicMaterial({ color: '#ff3b30', transparent: true, opacity: .85, depthWrite: false }); vongMat.onBeforeCompile = themUon;
    const vongDich = new T.Mesh(new T.RingGeometry(.62, .92, 28), vongMat); vongDich.rotation.x = -Math.PI / 2; vongDich.renderOrder = 2; vongDich.visible = false; canh.add(vongDich);
    let chiecDep = null, depNem = null;
    function depTheo(g, t, meX) {
        const q = g.dep;
        if (q && q !== depNem?.q) { chiecDep ||= lay('dep'); chiecDep.visible = true; depNem = { q, x0: meX, nam: null }; }
        if (!depNem) { vongDich.visible = false; return; }
        const x = depNem.q.l * LAN;
        if (g.dep === depNem.q) { // đang bay
            const p = Math.max(0, Math.min(1, 1 - depNem.q.t / 1.25)), e = p * p;
            chiecDep.position.set(depNem.x0 + (x - depNem.x0) * p, 1.9 * (1 - e) + .15 + Math.sin(p * Math.PI) * 2.3, -g.d + 2.4 * (1 - p)); chiecDep.rotation.set(p * 13, p * 7, .4);
            vongDich.visible = true; vongDich.position.set(x, .06, -g.d - .1); vongDich.scale.setScalar(1 + .16 * Math.sin(t * 22)); depNem.nam = g.d;
        } else { vongDich.visible = false; chiecDep.position.set(x, .12, -depNem.nam - .4); chiecDep.rotation.set(0, .6, 0); if (g.d > depNem.nam + 7 || g.d < depNem.nam - 1) { chiecDep.visible = false; depNem = null; } }
    }
    let hoiChu = null, rung = 0, camX = 0, camY = 3.5, camZ = 6.2, fov = 62, tyLe = 1, mauKhu = null, pha = 0, tuaPhao = 0;
    const A = new T.Color(), B = new T.Color(); const hoa = (o, a, b, k, nhanh) => o.lerp(A.set(a).lerp(B.set(b), k), nhanh);
    function troiTheo(d, nhanh) {
        const v = Math.floor(d / 600), o = d - v * 600, a = KHU[((v % 3) + 3) % 3], b = KHU[(v + 1) % 3], k = T.MathUtils ? 0 : Math.max(0, Math.min(1, (o - 470) / 130)); const e = Math.max(0, Math.min(1, (o - 470) / 130)) || k;
        hoa(troiMat.uniforms.a.value, a.tren, b.tren, e, nhanh); hoa(troiMat.uniforms.b.value, a.duoi, b.duoi, e, nhanh); hoa(canh.fog.color, a.suong, b.suong, e, nhanh); hoa(troi.color, a.troi, b.troi, e, nhanh); hoa(troi.groundColor, a.dat, b.dat, e, nhanh); hoa(nang.color, a.nang, b.nang, e, nhanh);
        const s = (x, y) => x + (y - x) * e; nang.intensity = s(a.nm, b.nm); troi.intensity = s(a.hm, b.hm); chung.userData.sang.value = s(a.den, b.den); for (const m of Object.values(cua)) m.userData.sang.value = s(a.den, b.den); troiMat.uniforms.sao.value = s(a.sao, b.sao); quangMat.opacity = .5 * s(a.den, b.den) / 1.5; trang.material.opacity = .25 + .75 * s(a.sao, b.sao); mauKhu = e < .5 ? a : b;
    }
    function co() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; may.setPixelRatio(Math.min(devicePixelRatio || 1, nhe ? 1.25 : 2) * tyLe); may.setSize(w, h, false); cam.aspect = w / h; mHat.uniforms.cao.value = h * may.getPixelRatio() * .9; }

    const api = {
        T, cam, phun, co, get cho() { return may.info.render; },
        datHoi(ds) { hoiChu = ds; }, rung(x) { rung = Math.max(rung, x); },
        thayDe(mau, coNon) { canh.remove(de.goc, de.bong); de = taoDe(mau, coNon); },
        chat(x) { tyLe = x; co(); }, chop(x) { de.mat.userData.chop.value = x; },
        don() { for (const m of vatRa.values()) { tra(m.g); canh.remove(m.b); if (m.s) canh.remove(m.s); } vatRa.clear(); if (chiecDep) chiecDep.visible = false; depNem = null; vongDich.visible = false; for (const m of quaRa.values()) tra(m); quaRa.clear(); for (const k of khach.values()) { canh.remove(k.goc, k.bong, k.ten); } khach.clear(); if (duoi) { canh.remove(duoi.goc, duoi.bong); duoi = null; } for (const k of khuc.values()) { canh.remove(k.g); k.ds.forEach(tra); } khuc.clear(); de.muc = null; camX = 0; },
        // Người chạy khác trong ván đua: bóng dê khoác áo màu riêng, có tên trên đầu.
        nguoiKhac(id, ten, mau) { let k = khach.get(id); if (!k) { k = taoDe(mau); k.ten = nhan(ten); canh.add(k.ten); k.d = 0; k.x = 0; khach.set(id, k); } return k; },
        boKhac(id) { const k = khach.get(id); if (k) { canh.remove(k.goc, k.bong, k.ten); khach.delete(id); } },
        ve(g, s, dt) { // s: {t, che: 'choi'|'sanh'|'ket', dich, khach: [{id,ten,mau,d,x,y,v,kieu}]}
            const t = s.t; pha += dt; troiMat.uniforms.t.value = t; phoTheo(g.d); troiTheo(g.d, s.che === 'sanh' ? 1 : Math.min(1, dt * 4)); vatTheo(g, t, dt);
            const kieu = s.kieu || (g.bay > 0 ? 'bay' : g.truot > 0 ? 'truot' : g.y > .02 ? 'nhay' : '');
            dang(de, { v: g.choang > .3 ? 2 : g.v, kieu, lech: (g.l * LAN - g.x) / 1.4, t, nhin: s.nhin }, dt);
            de.goc.position.set(g.x, g.y + (kieu === 'bay' ? .3 : 0), -g.d); de.goc.rotation.y = s.che === 'sanh' ? (s.xoay ?? 0) : Math.PI + (g.l * LAN - g.x) * -.22; de.goc.visible = !(g.mien > 0 && !g.xong && g.bay <= 0 && Math.floor(t * 14) % 3 === 0 && s.che === 'choi');
            de.bong.position.set(g.x, .035, -g.d); { const c = 2.1 / (1 + g.y * .28); de.bong.scale.set(c, 1, c); }
            // Bà Nội đuổi theo
            const gan = s.che === 'sanh' ? 0 : s.duoi ?? 0; if (gan > 0 || duoi) {
                duoi ||= Object.assign(taoNguoi('me'), { sau: 2.6 }); duoi.g.scale.setScalar(gan > 1.5 ? .84 : .62); duoi.sau += ((gan > 1.5 ? .7 : gan > 0 ? 2.1 : 4.4) - duoi.sau) * Math.min(1, dt * (gan > 1.5 ? 5 : 3)); const v = gan > 1.5 ? 0 : g.v;
                dang(duoi, { v, kieu: gan > 1.5 ? 'dung' : '', nguoi: true, t }, dt); duoi.k.tayP.rotation.set(-2.6 + Math.sin(t * 12) * .5, 0, .2); const nua = Math.tan(fov * Math.PI / 360) * cam.aspect * Math.max(3, camZ - duoi.sau), le = Math.max(.9, Math.min(2.6, nua - .2)); // mẹ bám sát mép màn hình, chừa làn đang chạy và chỗ dép rơi cho người chơi thấy
                const dich = gan > 1.5 ? g.x * .9 + .95 : camX + (g.x > .6 ? -le : le); duoi.x = duoi.x === undefined ? dich : duoi.x + (dich - duoi.x) * Math.min(1, dt * 5); // dê sang mép bên này thì mẹ vòng qua mép kia, không nhảy cóc
                duoi.goc.position.set(duoi.x, 0, -g.d + duoi.sau); duoi.goc.rotation.y = Math.PI + (gan > 1.5 ? .5 : 0); duoi.bong.position.set(duoi.goc.position.x, .035, duoi.goc.position.z); if (!gan && duoi.sau > 3.6) { canh.remove(duoi.goc, duoi.bong); duoi = null; }
            }
            depTheo(g, t, duoi ? duoi.goc.position.x : g.x + 1.2);
            let canh2 = 0; for (const n of s.khach || []) { const k = api.nguoiKhac(n.id, n.ten, n.mau); const xa = Math.abs(n.d - g.d) < 95; k.goc.visible = k.bong.visible = k.ten.visible = xa; if (!xa) continue; k.x += (n.x - k.x) * Math.min(1, dt * 12); dang(k, { v: n.v, kieu: n.kieu, lech: (n.x - k.x) * .7, t }, dt); k.goc.position.set(k.x, n.y || 0, -n.d); k.goc.rotation.y = Math.PI; k.bong.position.set(k.x, .035, -n.d); const truoc = n.d - g.d, sat = Math.abs(k.x - g.x) < 1.1 && truoc < 12, rong = Math.max(0, Math.tan(fov * Math.PI / 360) * cam.aspect * (camZ + truoc) - .85);
                k.ten.visible = truoc > 2; k.ten.position.set(Math.max(camX - rong, Math.min(camX + rong, k.x + (sat ? (canh2++ % 2 ? -1.4 : 1.4) : 0))), (n.y || 0) + 2.75, -n.d); }
            if (s.dich) { if (!api.cot) { api.cot = lay('cong'); } api.cot.position.set(0, 0, -s.dich); api.cot.rotation.set(0, 0, 0); } else if (api.cot) { tra(api.cot); api.cot = null; }
            // Pháo hoa trên trời đêm
            if (!nhe && mauKhu?.sao > .5 && (tuaPhao -= dt) < 0) { tuaPhao = .8 + Math.random() * 1.6; phun((Math.random() - .5) * 60, 22 + Math.random() * 16, -g.d - 78, 34, { mau: [['#ffd263', '#fff1b0'], ['#ff6a8a', '#ffc4d8'], ['#7fe8c0', '#d8fff0'], ['#ff8a4a', '#ffe0a0']][Math.floor(Math.random() * 4)], luc: 10, len: 1, co: 1.6, song: 1.5, nang: 3.4 }); }
            hatChay(dt); rung = Math.max(0, rung - dt * 2.4);
            const doc = cam.aspect < 1, em = 1 - Math.exp(-dt * 9), hep = Math.max(0, .62 - cam.aspect) * 5;
            if (s.che === 'sanh') { cam.position.set(Math.sin(t * .25) * .5 + (doc ? 0 : 1.55), 1.75, -g.d + (doc ? 7.4 : 5.4)); cam.lookAt(doc ? 0 : 1.55, doc ? .6 : 1.05, -g.d); fov = 46; }
            else {
                const bay = g.bay > 0 ? 1 : 0; camX += (g.x * .62 - camX) * em; camY += ((bay ? 8.7 : 3.75 + g.y * .32 + hep * .35) - camY) * em * .7; camZ += ((bay ? 7.2 : 6.1 + hep) - camZ) * em * .5; const f = (doc ? 63 : 55) + (g.v - 11) * .55 + bay * 6; fov += (f - fov) * em * .4; const r = rung * rung * .35;
                cam.position.set(camX + (Math.random() - .5) * r, camY + (Math.random() - .5) * r, -g.d + camZ); cam.lookAt(camX * .9, 1.3 + g.y * .35 + bay * 1.7, -g.d - 7.5); cam.rotation.z += (g.l * LAN - g.x) * -.012;
            }
            uonNgang.value = Math.sin(g.d / 190) * .0009 * (s.che === 'choi' ? 1 : 0);
            if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } vom.position.copy(cam.position); trang.position.set(cam.position.x + 40, 58, cam.position.z - 140); nang.position.set(4, 9, -g.d + 7); nang.target.position.set(0, 0, -g.d - 4);
            may.render(canh, cam);
        },
        // Ảnh bìa: Mẹ đuổi sát một bên, máy quay đặt phía trước nhìn ngược lại (gọi ngay sau ve(), toDataURL liền tay).
        bia(d) {
            if (duoi) { duoi.goc.position.set(-1.5, 0, -d + 2.6); duoi.goc.rotation.y = Math.PI + .16; duoi.bong.position.set(-1.5, .035, -d + 2.6); duoi.g.scale.setScalar(.95); }
            de.goc.position.set(.72, 0, -d); de.goc.rotation.y = Math.PI - .42; de.bong.position.set(.72, .035, -d);
            for (let i = Math.floor((d - 110) / KHUC); i <= d / KHUC; i++) if (!khuc.has(i)) dungKhuc(i); // nhìn ngược nên cần phố ở phía sau
            const bay = lay('dep'); bay.position.set(-.28, 2.95, -d + 1.1); bay.rotation.set(.5, .3, -.9); bay.scale.setScalar(.85);
            cam.position.set(0, 2.25, -d - 5.6); cam.lookAt(0, 1.2, -d + 1); cam.fov = 44; cam.updateProjectionMatrix(); vom.position.copy(cam.position); uonNgang.value = 0; may.render(canh, cam);
        },
        chup(v, n, f) { cam.position.set(...v); cam.lookAt(...n); cam.fov = f; cam.updateProjectionMatrix(); vom.position.copy(cam.position); may.render(canh, cam); }, // chụp ảnh bìa
        chieu(x, y, d) { const v = new T.Vector3(x, y, -d).project(cam); return [(v.x + 1) / 2 * canvas.clientWidth, (1 - v.y) / 2 * canvas.clientHeight]; },
        bo() { api.don(); for (const m of [chung, vongMat, ...Object.values(cua), ...nenDuong, ...nenLe, ...matBo, bongMat, quangMat, troiMat, mHat]) { m.map?.dispose(); m.dispose(); } gHat.dispose(); canh.environment?.dispose(); may.dispose(); may.forceContextLoss(); }
    };
    co(); return api;
}
