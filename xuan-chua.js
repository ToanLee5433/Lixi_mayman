// Trong lòng Tam bảo của chùa làng: dựng bằng mã (không tải thêm mô hình), đặt xa ngôi làng để chỉ vẽ một bên.
// dungChua() dựng cảnh, xuan-canh.js gọi mỗi khung hình; diLe() (xuan-chua-le.js) dẫn buổi lễ.
import * as T from './three.js?v=188';
import { tai as taiGoi } from './chay-canh.js?v=viec1';

export const LU = [0, 0, 5.6], HOM = [2.05, 0, -11.0], HP = [4.2, 0, -7.6], KC = [2.35, 0, -6.6];
export const Z0 = -300; // cửa chùa nằm ở z = Z0, đi vào là z giảm dần, bàn Phật ở Z0 - 15
const PI = Math.PI;

// ---------- Thợ nặn hình: gom mọi khối cùng chất liệu vào một lưới ----------
const mau = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** Chỗ đứng của tượng, dùng chung cho cảnh trong chùa và điện Phật nhìn thấy trên bản đồ đi bộ. dat(tên, x, y, z, cỡ, bè ngang). */
export function datTamBao(dat) {
    const ngoi = (x, day, z, co, than, ngang = 1) => { dat('dai_sen', x, day + .56 * co, z, co, ngang); for (const ten of than) dat(ten, x, day + .56 * co, z, co); };
    for (const x of [-1.5, 0, 1.5]) ngoi(x, 3.18, -15.35, .9, [x < 0 ? 'than_ngoi_phap' : 'than_ngoi', 'dau_phat']);   // ở Keo pho bên trái người xem giơ tay
    // lớp giữa, trước ba pho Tam Thế: Quan Âm Chuẩn Đề mười hai tay
    ngoi(0, 2.55, -14.3, .86, ['than_cd', 'dau_cd', 'cd_tay'], 1.2);
    // hai góc trước: Phổ Hiền cưỡi voi trắng bên trái người xem, Văn Thù cưỡi sư tử xanh bên phải
    // ở Keo Phổ Hiền ngồi đài sen trên voi, Văn Thù ngồi thẳng trên lưng sư tử
    dat('voi', -1.9, 1.85, -13.2, .6); ngoi(-1.9, 2.27, -13.25, .62, ['than_bt', 'dau_ph', 'tay_bt']);
    dat('su_tu', 1.9, 1.85, -13.2, .6); for (const ten of ['than_bt', 'dau_vt', 'tay_bt']) dat(ten, 1.9, 2.27, -13.25, .62);
    // đứng trước bệ: Phật A Di Đà tiếp dẫn
    dat('dai_sen', 0, .74, -12.3, .42); dat('than_dung', 0, .74, -12.3, .8); dat('dau_phat', 0, .74 + 2.42 * .8 - 1.3 * .68, -12.3, .68);   // đầu nhỏ hơn thân cho đúng dáng người đứng
}
export function datBanBen(dat) {
    // ban Đức Ông: pho chính, hai quan hầu ngồi lui sau
    dat('than_duc_ong', -6.15, 1.51, -5.72, .82); dat('quan_hau_1', -6.84, 1.31, -5.93, .6); dat('quan_hau_2', -5.46, 1.31, -5.93, .6);
    dat('quan_sau_1', -6.74, 2.46, -5.97, .5); dat('quan_sau_2', -6.15, 2.6, -5.99, .48); dat('quan_sau_3', -5.56, 2.46, -5.97, .5);
    // ban Đức Thánh Hiền: pho chính, hai chú tiểu đứng hầu
    dat('than_thanh_hien', 6.15, 1.51, -5.72, .84); dat('tieu_dong', 5.4, 1.31, -5.86, .72); dat('tieu_dong', 6.9, 1.31, -5.86, .72);
}

export function tho() {
    const P = [], N = [], C = [], U = [], I = [], m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), n3 = new T.Vector3(), t3 = new T.Vector3();
    function them(g, mauHex, k, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
        const goc = P.length / 3, [cr, cg, cb] = mau(mauHex); q.setFromEuler(e.set(r[0], r[1], r[2])); m4.compose(t3.set(p[0], p[1], p[2]), q, s3.set(s[0], s[1], s[2]));
        for (let i = 0; i < g.p.length; i += 3) {
            v.set(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m4); P.push(v.x, v.y, v.z);
            n3.set(g.n[i] / s[0], g.n[i + 1] / s[1], g.n[i + 2] / s[2]).applyQuaternion(q).normalize(); N.push(n3.x, n3.y, n3.z); C.push(cr, cg, cb, k);
            U.push(g.u ? g.u[i / 3 * 2] : 0, g.u ? g.u[i / 3 * 2 + 1] : 0);
        }
        for (const x of g.i) I.push(x + goc);
    }
    function xong() {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aC', new T.BufferAttribute(new Uint8Array(C), 4)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(I), 1)); g.computeBoundingSphere(); return g;
    }
    // thu nhỏ mọi khối nặn từ mốc `tu` về đúng cỡ người, giữ chân tại chỗ (x, z)
    const moc = () => P.length, thu = (tu, x, z, k) => { for (let i = tu; i < P.length; i += 3) { P[i] = x + (P[i] - x) * k; P[i + 1] *= k; P[i + 2] = z + (P[i + 2] - z) * k; } };
    return { them, xong, moc, thu };
}
export const hop = (w, h, d) => {
    const p = [], n = [], i = [], a = w / 2, b = h / 2, c = d / 2;
    for (const [nx, ny, nz, q] of [[0, 0, 1, [[-a, -b, c], [a, -b, c], [a, b, c], [-a, b, c]]], [0, 0, -1, [[a, -b, -c], [-a, -b, -c], [-a, b, -c], [a, b, -c]]], [1, 0, 0, [[a, -b, c], [a, -b, -c], [a, b, -c], [a, b, c]]], [-1, 0, 0, [[-a, -b, -c], [-a, -b, c], [-a, b, c], [-a, b, -c]]], [0, 1, 0, [[-a, b, c], [a, b, c], [a, b, -c], [-a, b, -c]]], [0, -1, 0, [[-a, -b, -c], [a, -b, -c], [a, -b, c], [-a, -b, c]]]]) {
        const o = p.length / 3; for (const v of q) { p.push(...v); n.push(nx, ny, nz); } i.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    return { p, n, i };
};
/** Tiện: xoay đường viền [[bán kính, cao], ...] đi từ dưới lên quanh trục đứng. */
export const tien = (vien, seg = 18) => {
    const p = [], n = [], i = [], m = vien.length;
    for (let j = 0; j < m; j++) {
        const a = vien[Math.max(0, j - 1)], b = vien[Math.min(m - 1, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1, nr = dy / l, ny = -dr / l;
        for (let k = 0; k <= seg; k++) { const t = k / seg * PI * 2, c = Math.cos(t), s = Math.sin(t); p.push(vien[j][0] * s, vien[j][1], vien[j][0] * c); n.push(nr * s, ny, nr * c); }
    }
    for (let j = 0; j < m - 1; j++) for (let k = 0; k < seg; k++) { const a = j * (seg + 1) + k, b = a + seg + 1; i.push(a, a + 1, b + 1, a, b + 1, b); }
    return { p, n, i };
};
export const tru = (r0, r1, h, seg = 14) => tien([[0, 0], [r0, 0], [r0, .001], [r1, h - .001], [r1, h], [0, h]], seg);
const cauG = new Map();
export const cau = (seg = 14) => { let g = cauG.get(seg); if (!g) { const v = []; for (let j = 0; j <= seg * .7 | 0; j++) { const a = -PI / 2 + PI * j / (seg * .7 | 0); v.push([Math.cos(a), Math.sin(a)]); } cauG.set(seg, g = tien(v, seg)); } return g; };
/** Ống uốn theo các điểm; r là số hoặc hàm theo 0..1. */
export const ong = (ds, r, seg = 7) => {
    const p = [], n = [], i = [], T3 = ds.map(d => new T.Vector3(...d)), tiep = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), tr = new T.Vector3(0, 0, 1), m = T3.length;
    T3.forEach((q, j) => {
        tiep.subVectors(T3[Math.min(m - 1, j + 1)], T3[Math.max(0, j - 1)]).normalize(); if (Math.abs(tiep.dot(tr)) > .95) tr.set(1, 0, 0);
        a.crossVectors(tiep, tr).normalize(); b.crossVectors(tiep, a).normalize(); tr.crossVectors(a, tiep).normalize();
        const rr = typeof r === 'function' ? r(j / (m - 1)) : r;
        for (let k = 0; k <= seg; k++) { const t = k / seg * PI * 2, c = Math.cos(t), s = Math.sin(t), nx = a.x * c + b.x * s, ny = a.y * c + b.y * s, nz = a.z * c + b.z * s; p.push(q.x + nx * rr, q.y + ny * rr, q.z + nz * rr); n.push(nx, ny, nz); }
    });
    for (let j = 0; j < m - 1; j++) for (let k = 0; k < seg; k++) { const x = j * (seg + 1) + k, y = x + seg + 1; i.push(x, x + 1, y + 1, x, y + 1, y); }
    return { p, n, i };
};
/** Dải phẳng giữa hai đường (mặt quay ra +z), có toạ độ ảnh theo khung bao. */
const dai = (tren, duoi, z = 0) => {
    const p = [], n = [], i = [], u = [], x0 = tren[0][0], x1 = tren.at(-1)[0], y1 = Math.max(...tren.map(a => a[1])), y0 = Math.min(...duoi.map(a => a[1]));
    tren.forEach((a, j) => { for (const q of [a, duoi[j]]) { p.push(q[0], q[1], z); n.push(0, 0, 1); u.push((q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0)); } });
    for (let j = 0; j < tren.length - 1; j++) { const a = j * 2; i.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    return { p, n, i, u };
};
const phang = (w, h) => dai([[-w / 2, h / 2], [w / 2, h / 2]], [[-w / 2, -h / 2], [w / 2, -h / 2]]);
export const cung = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n));

// ---------- Chất liệu ----------
// DEN: số đèn tính trên mỗi điểm ảnh; máy yếu tính ít đèn hơn và bỏ bóng phản chiếu trên gạch.
const chungGL = DEN => `uniform vec4 uDenC[${DEN}];uniform vec3 uCam;uniform float uT,uSang,uTam,uNgay;varying vec3 vW,vN;
vec3 nang(vec3 c,vec3 N){return c*(mix(vec3(.34,.27,.22),vec3(.52,.60,.76),N.y*.5+.5)+vec3(1.,.86,.62)*max(dot(N,normalize(vec3(.45,.75,.5))),0.)*.95);}
void sang(vec3 W,vec3 N,vec3 V,float bong,out vec3 d,out vec3 s){d=vec3(0.);s=vec3(0.);for(int i=0;i<${DEN};i++){vec4 f=uDenC[i];if(f.w<=.001)continue;vec3 v=f.xyz-W;float q=dot(v,v);float t=max(0.,1.-q/(f.w*f.w));t*=t;if(t<=0.)continue;vec3 l=v/sqrt(q+.02);float a=t*(.22+.9/(1.+q*.55));d+=a*(max(dot(N,l),0.)*.82+.18)*vec3(1.,.62,.28);s+=a*pow(max(dot(N,normalize(l+V)),0.),bong)*vec3(1.,.78,.46);}}
vec3 khoi(vec3 c,vec3 W){float d=length(W-uCam);return mix(c,vec3(.050,.026,.020)*(1.+uSang*1.4),1.-exp(-d*d*.0007));}`;
export const vatVS = `attribute vec4 aC;varying vec3 vC,vW,vN;varying vec2 vU;varying float vK;
void main(){vK=aC.a;vC=pow(aC.rgb/255.,vec3(2.2));vU=uv;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const vatFS = DEN => `${chungGL(DEN)}varying vec3 vC;varying vec2 vU;varying float vK;
#ifdef ANH
uniform sampler2D uAnh;
#endif
void main(){float k=floor(vK+.5);vec3 c=vC,N=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)N=-N;
#ifdef ANH
vec4 tx=texture2D(uAnh,vU);if(tx.a<.35)discard;c=tx.rgb;k=(c.r>.32&&c.g>.15)?2.:1.;
#endif
vec3 d,s;
#ifdef TUONG
sang(vW,N,V,k==2.?22.:k==1.?44.:12.,d,s);
#else
sang(vW,N,V,k==2.?34.:k==1.?52.:12.,d,s);
#endif

float ngoai=smoothstep(-.02,.1,vW.z-(${Z0}.));
float ao=mix(.52,1.,max(smoothstep(-.05,.85,vW.y),smoothstep(.2,.85,N.y)))*mix(1.,.5,smoothstep(4.4,6.8,vW.y));
vec3 nen=mix(vec3(.110,.066,.050)+vec3(.100,.066,.052)*(N.y*.5+.5),vec3(.052,.060,.130)+vec3(.04,.045,.09)*(N.y*.5+.5),ngoai)*(.85+uSang*.85);
vec3 cua=mix(vec3(.15,.11,.10),vec3(.10,.09,.13),ngoai)*max(dot(N,normalize(vec3(.22,.35,.9))),0.)*(.75+uSang*.55);
vec3 o=c*(nen+cua+d*(.62+.45*uSang))*ao;
#ifdef TUONG
if(k==1.)o+=s*.16+c*.16;
#endif
if(k==1.)o+=s*.20+vec3(.45,.16,.06)*pow(1.-max(dot(N,V),0.),4.)*.16;
if(k==2.){vec3 R=reflect(-V,N);
#ifdef TUONG
float troi=smoothstep(-.35,.9,R.y),vin=pow(1.-max(dot(N,V),0.),3.);o=c*(nen*1.5+cua*1.6+d*(.70+.40*uSang)+.22+.30*troi)*ao+c*s*1.15+vec3(1.,.76,.42)*(s*.34+vin*.05)+c*pow(max(dot(R,normalize(vec3(.25,.45,.86))),0.),12.)*.5;
#else
float b=smoothstep(-.55,.85,R.y*1.1+.28*sin(R.x*5.+R.z*3.));o=mix(c*vec3(.16,.11,.07),c*vec3(.86,.80,.62),b)*(.52+.48*uSang)*ao+c*d*.34+c*s*1.5+vec3(1.,.82,.45)*pow(max(dot(R,normalize(vec3(.25,.45,.86))),0.),22.)*.32*(.5+uSang);
#endif
}
if(k==3.){o=c*(1.04+.07*sin(uT*8.+vW.x*5.+vW.y*3.))+c*c*.35;}
if(k==7.)o=c*(nen*1.5+cua*1.4+d*(.7+.4*uSang)+.10)*ao;
o*=1.-uTam*.55*smoothstep(1.5,6.,length(vW.xz-vec2(0.,${Z0}.-14.6)));
float ban=ngoai*uNgay;vec3 sangNgay=k==3.?c*1.2:nang(c,N)*mix(.72,1.,smoothstep(-.05,.9,vW.y));
gl_FragColor=vec4(mix(khoi(o,vW),sangNgay,ban),1.);
#include <colorspace_fragment>
}`;
// Nền gạch Bát Tràng, chiếu hoa trải trước hương án, thềm đá ngoài cửa
const datFS = DEN => `${chungGL(DEN)}
float nh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 w=vW.xz-vec2(0.,${Z0}.);vec3 N=vec3(0.,1.,0.),V=normalize(uCam-vW);
vec2 g=w/.62;vec2 f=abs(fract(g)-.5),fw=fwidth(g)*1.1+.002;float khe=max(smoothstep(.485-fw.x,.485,f.x),smoothstep(.485-fw.y,.485,f.y));float xa=smoothstep(22.,6.,length(uCam-vW));
float m=nh(floor(g)),m2=nh(floor(w*26.));vec3 c=mix(vec3(.19,.050,.028),vec3(.31,.105,.050),m)*(.88+.22*m2*xa)*(1.-.6*khe*xa);
if(w.y>0.){c=mix(mix(vec3(.055,.058,.082),vec3(.085,.088,.115),m),mix(vec3(.30,.085,.040),vec3(.40,.140,.065),m)*(.9+.2*m2*xa),uNgay)*(1.-.5*khe);}
float chieu=0.;
for(int i=0;i<3;i++){vec4 r=i==0?vec4(0.,-8.7,2.15,1.35):i==1?vec4(-5.6,-10.2,1.25,1.):vec4(5.6,-10.2,1.25,1.);vec2 q=abs(w-r.xy)-r.zw;float trong=step(max(q.x,q.y),0.);if(trong>0.){float vien=step(-.16,max(q.x,q.y)),vien2=step(-.28,max(q.x,q.y))*(1.-vien);float soi=.5+.5*sin(w.x*62.),dan=step(.5,fract(w.y*11.+step(.5,fract(w.x*5.5))*.5));vec3 ch=mix(vec3(.50,.30,.085),vec3(.62,.41,.13),dan)*(.85+.15*soi*xa+(1.-xa)*.07);ch=mix(ch,vec3(.34,.030,.018),vien);ch=mix(ch,vec3(.07,.19,.07),vien2*step(.4,fract((w.x+w.y)*3.2)));float hoa=length(vec2(fract(w.x*1.4)-.5,fract((w.y+.35)*1.4)-.5));ch=mix(ch,vec3(.40,.045,.03),smoothstep(.2,.15,hoa)*smoothstep(.07,.11,hoa)*(1.-vien)*(1.-vien2)*xa);c=ch;chieu=1.;}}
vec3 d,s;sang(vW,N,V,chieu>0.?14.:70.,d,s);float ngoai=step(0.,w.y);
float ao=mix(1.,.45,smoothstep(2.6,.4,length(max(abs(w-vec2(0.,-14.4))-vec2(2.9,2.6),0.))))*mix(1.,.55,smoothstep(6.6,8.,abs(w.x)));
vec3 o=c*(mix(vec3(.23,.15,.12),vec3(.09,.10,.22),ngoai)*(.8+uSang*.9)+d*(.72+.45*uSang))*ao+s*(chieu>0.?.04:.22*(1.-khe));
#ifndef NHE
vec3 R=reflect(-V,N);float fr=pow(1.-max(dot(N,V),0.),3.);for(int i=0;i<${DEN};i++){vec4 L=uDenC[i];if(L.w<=.001||chieu>0.)continue;vec3 v=L.xyz-vW;vec3 l=normalize(v);float h=max(dot(normalize(R.xz),normalize(l.xz)),0.);o+=vec3(1.,.56,.2)*pow(h,120.)*exp(-pow((R.y-l.y)*3.2,2.))*L.w*.020*fr*max(0.,1.-dot(v,v)/(L.w*L.w*6.));}
#endif
o*=1.-uTam*.45;gl_FragColor=vec4(mix(khoi(o,vW),nang(c,vec3(0.,1.,0.))*mix(.75,1.,ao),ngoai*uNgay),1.);
#include <colorspace_fragment>
}`;

// ---------- Ảnh vẽ: hoành phi, câu đối, chạm trổ, hào quang ----------
function anh(w, h, ve) { const c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const CHU = 'Phudu,"Be Vietnam Pro",sans-serif';
function khung(c, w, h, vien = 16) { c.fillStyle = '#e8b040'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a0a0a'; c.fillRect(vien * .55, vien * .55, w - vien * 1.1, h - vien * 1.1); c.fillStyle = '#f0c050'; c.fillRect(vien, vien, w - vien * 2, h - vien * 2); c.fillStyle = '#86100c'; c.fillRect(vien + 5, vien + 5, w - vien * 2 - 10, h - vien * 2 - 10); }
/** Ván sơn son chạm hoa dây thếp vàng, chỗ của câu đối. */
const hoanhPhi = () => anh(1280, 240, (c, w, h) => {
    const o = (x, rong) => { c.fillStyle = '#7c110b'; c.fillRect(x, 22, rong, h - 44); c.strokeStyle = '#d89a34'; c.lineWidth = 6; c.strokeRect(x + 3, 25, rong - 6, h - 50); };
    c.fillStyle = '#4a0a07'; c.fillRect(0, 0, w, h); c.strokeStyle = '#e0a838'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 150px "Noto Serif CJK TC","Noto Serif TC","Songti TC",SimSun,"MS Mincho",serif';
    let x = 26; o(x, 62); x += 72;
    for (const chu of '光燈月日') { o(x, 220); c.fillStyle = '#f2c35a'; c.fillText(chu, x + 110, h / 2 + 6); x += 230; if (x < w - 230) { o(x, 62); x += 72; } }
    o(x, w - 26 - x);
});
const vanCham = () => anh(160, 960, (c, w, h) => { khung(c, w, h, 14); c.strokeStyle = '#e0a838'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); for (let y = 60; y <= h - 60; y += 6) c.lineTo(w / 2 + Math.sin(y / 46) * 30, y); c.stroke(); for (let i = 0; i < 9; i++) { const y = 100 + i * 95, d = i % 2 ? 1 : -1, x = w / 2 + Math.sin(y / 46) * 30; c.fillStyle = '#f0c050'; for (let j = 0; j < 6; j++) { const a = j / 6 * PI * 2; c.beginPath(); c.ellipse(x + Math.cos(a) * 17, y + Math.sin(a) * 17, 12, 7, a, 0, 7); c.fill(); } c.fillStyle = '#86100c'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.beginPath(); c.moveTo(x, y + 30); c.quadraticCurveTo(x + d * 44, y + 36, x + d * 30, y + 62); c.stroke(); } });
/** Chạm lộng: dây lá, hoa sen vàng trên nền son. */
const chamTro = (w = 1024, h = 512) => anh(w, h, c => {
    c.fillStyle = '#7a0f0a'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; const sen = (x, y, r) => { c.fillStyle = '#f2bc48'; for (let i = -3; i <= 3; i++) { c.save(); c.translate(x, y); c.rotate(i * .42); c.beginPath(); c.ellipse(0, -r * .62, r * .2, r * .62, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = '#86100c'; c.beginPath(); c.arc(x, y - r * .1, r * .17, 0, 7); c.fill(); c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(x, y - r * .1, r * .1, 0, 7); c.fill(); };
    const xoan = (x, y, r, d) => { c.beginPath(); for (let t = 0; t < 4.4; t += .2) { const rr = r * (1 - t / 5.2); c.lineTo(x + Math.cos(t * d - 1.6) * rr, y + Math.sin(t * d - 1.6) * rr); } c.stroke(); };
    c.strokeStyle = '#d89a30'; c.lineWidth = 11; for (let j = 0; j < 5; j++) for (let i = 0; i < 12; i++) { const x = i * w / 11 + (j % 2) * 44, y = j * h / 4.4 + 30; xoan(x, y, 42, (i + j) % 2 ? 1 : -1); c.beginPath(); c.moveTo(x, y - 42); c.quadraticCurveTo(x + 46, y - 62, x + 92, y - 24); c.stroke(); }
    for (let i = 0; i < 7; i++) sen(w * (i + .5) / 7, h * (i % 2 ? .62 : .5), i === 3 ? 92 : 62);
    c.strokeStyle = '#ffd86a'; c.lineWidth = 16; c.strokeRect(8, 8, w - 16, h - 16);
});
/** Ván bệ thờ: sơn son, khung vàng, hai rồng chầu ngọc chạm nổi thếp vàng (theo bệ ban Tam Bảo chùa Keo). */
const chamRong = () => anh(1024, 320, (c, w, h) => {
    c.fillStyle = '#6a100d'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#c9972f'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20); c.lineWidth = 3; c.strokeRect(26, 26, w - 52, h - 52);
    const net = (ds, r, m) => { c.strokeStyle = m; c.lineWidth = r; c.beginPath(); c.moveTo(ds[0], ds[1]); for (let i = 2; i + 5 < ds.length; i += 6) c.bezierCurveTo(ds[i], ds[i + 1], ds[i + 2], ds[i + 3], ds[i + 4], ds[i + 5]); c.stroke(); };
    const may = (x, y, r, d) => { c.beginPath(); for (let t = 0; t < 5; t += .25) { const q = r * (1 - t / 6); c.lineTo(x + Math.cos(t * d) * q, y + Math.sin(t * d) * q); } c.stroke(); };
    const rong = () => {
        const than = [70, 232, 110, 110, 190, 90, 232, 160, 272, 232, 340, 236, 372, 170, 396, 120, 396, 100, 420, 96];
        c.strokeStyle = '#a87822'; c.lineWidth = 5; for (const [x, y, r, d] of [[96, 92, 34, 1], [206, 262, 30, -1], [318, 82, 36, -1], [452, 258, 30, 1], [150, 62, 22, -1], [300, 282, 20, 1]]) may(x, y, r, d);
        for (const [x, y, dx] of [[128, 142, -1], [262, 218, 1], [366, 182, 1]]) { net([x, y, x + dx * 10, y + 30, x + dx * 24, y + 44, x + dx * 42, y + 52], 11, '#d8a436'); for (let k = -1; k <= 1; k++) net([x + dx * 42, y + 52, x + dx * 54, y + 54 + k * 9, x + dx * 60, y + 56 + k * 14, x + dx * 66, y + 52 + k * 20], 4, '#f0c45a'); }
        net(than, 40, '#8a5a14'); net(than, 32, '#d8a436'); net(than, 10, '#f4cd68');
        c.strokeStyle = '#7c4e10'; c.lineWidth = 3; const B = (a, b, cc, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * cc + t * t * t * d; };
        let x0 = than[0], y0 = than[1]; for (let i = 2; i + 5 < than.length; i += 6) { for (let t = .06; t < 1; t += .11) { const x = B(x0, than[i], than[i + 2], than[i + 4], t), y = B(y0, than[i + 1], than[i + 3], than[i + 5], t); c.beginPath(); c.arc(x, y, 12, .3, 2.6); c.stroke(); net([x, y - 17, x - 4, y - 28, x + 2, y - 34, x + 12, y - 36], 5, '#f0c45a'); c.strokeStyle = '#7c4e10'; c.lineWidth = 3; } x0 = than[i + 4]; y0 = than[i + 5]; }
        // đầu rồng quay vào giữa
        c.fillStyle = '#e0ac3c'; c.beginPath(); c.moveTo(404, 74); c.quadraticCurveTo(448, 58, 470, 84); c.lineTo(500, 88); c.quadraticCurveTo(506, 104, 488, 108); c.lineTo(450, 106); c.lineTo(484, 122); c.quadraticCurveTo(470, 140, 440, 132); c.quadraticCurveTo(408, 124, 404, 74); c.fill();
        c.fillStyle = '#6a100d'; c.beginPath(); c.arc(446, 84, 8, 0, 7); c.fill(); c.fillStyle = '#ffe7a0'; c.beginPath(); c.arc(447, 83, 3.5, 0, 7); c.fill();
        for (const ds of [[424, 68, 410, 40, 388, 36, 366, 44], [440, 66, 436, 38, 420, 26, 398, 24]]) net(ds, 8, '#f0c45a');
        for (let k = 0; k < 5; k++) net([408, 82 + k * 12, 382, 74 + k * 16, 372, 92 + k * 18, 346, 74 + k * 22], 6, '#eab84a');
        net([496, 92, 512, 70, 500, 52, 482, 56], 4, '#f4cd68'); net([470, 132, 478, 150, 466, 166, 448, 160], 4, '#f4cd68');
    };
    rong(); c.save(); c.translate(w, 0); c.scale(-1, 1); rong(); c.restore();
    const g = c.createRadialGradient(w / 2, 122, 4, w / 2, 122, 34); g.addColorStop(0, '#fff4c4'); g.addColorStop(1, '#d8851c'); c.fillStyle = g; c.beginPath(); c.arc(w / 2, 122, 28, 0, 7); c.fill();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .34; net([w / 2 + Math.cos(a) * 34, 122 + Math.sin(a) * 34, w / 2 + Math.cos(a) * 50 - 6, 122 + Math.sin(a) * 50, w / 2 + Math.cos(a) * 54 + 6, 122 + Math.sin(a) * 58, w / 2 + Math.cos(a) * 70, 122 + Math.sin(a) * 72], 6, '#eab84a'); }
    c.strokeStyle = '#c9972f'; c.lineWidth = 5; for (let i = 0; i < 9; i++) may(140 + i * 93, 292, 15, i % 2 ? 1 : -1);
});
/** Cửa sổ chữ Thọ: song gỗ trước nền trăng mờ. */
const chuTho = (nen = '#17204a') => anh(256, 256, (c, w) => { c.fillStyle = nen; c.fillRect(0, 0, w, w); c.strokeStyle = '#4a1c10'; c.lineWidth = 15; c.strokeRect(8, 8, w - 16, w - 16); c.lineWidth = 11; c.beginPath(); c.arc(w / 2, w / 2, 92, 0, 7); c.stroke(); for (let i = 0; i < 8; i++) { const a = i * PI / 4; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 44, w / 2 + Math.sin(a) * 44); c.lineTo(w / 2 + Math.cos(a) * 180, w / 2 + Math.sin(a) * 180); c.stroke(); } c.beginPath(); c.arc(w / 2, w / 2, 44, 0, 7); c.stroke(); c.strokeRect(w / 2 - 20, w / 2 - 20, 40, 40); });

// ---------- Dựng cảnh ----------
export function dungChua(uCam, uT, { nhe = false } = {}) {
    const goc = new T.Group(); goc.position.z = Z0; const rac = [];
    const DEN = nhe ? 6 : 12, FS = vatFS(DEN);
    // Trong điện tách riêng: cửa còn đóng thì không vẽ, cảnh ngoài thềm nhẹ hẳn.
    const trong = new T.Group(); goc.add(trong);
    const denU = new Float32Array(DEN * 4), U = { uDenC: { value: denU }, uCam, uT, uSang: { value: 0 }, uTam: { value: 0 }, uNgay: { value: 0 } };
    const vat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vatVS, fragmentShader: FS, uniforms: U }); rac.push(vat);
    // tượng: sơn son thếp vàng mòn, bóng mềm, không vân sọc như đồ mạ
    const matTuong = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vatVS, fragmentShader: FS, defines: { TUONG: 1 }, uniforms: U }); rac.push(matTuong);
    const coAnh = t => { const m = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vatVS, fragmentShader: FS, defines: { ANH: 1 }, uniforms: { ...U, uAnh: { value: t } } }); rac.push(m, t); return m; };
    const luoi = (t, mat = vat, cha = trong) => { const g = t.xong(), m = new T.Mesh(g, mat); cha.add(m); rac.push(g); return m; };
    const tam = (mat, w, h, x, y, z, ry = 0, hinh, cha) => { const t = tho(); t.them(hinh || phang(w, h), '#ffffff', 0); const m = luoi(t, mat, cha); m.position.set(x, y, z); m.rotation.y = ry; return m; };
    const G = tho(), N = tho(); // mọi thứ đứng yên: G trong điện, N ngoài thềm
    let vao = G;
    const H = (w, h, d, x, y, z, c, k = 0, r) => vao.them(hop(w, h, d), c, k, { p: [x, y, z], r });
    const Tr = (r0, r1, h, x, y, z, c, k = 0, seg = 14) => vao.them(tru(r0, r1, h, seg), c, k, { p: [x, y, z] });
    const Ca = (rx, ry, rz, x, y, z, c, k = 0, r, seg = 12) => vao.them(cau(nhe ? Math.max(6, seg - 4) : seg), c, k, { p: [x, y, z], s: [rx, ry, rz], r });
    const Ti = (vien, x, y, z, c, k = 0, seg = 18, s) => vao.them(tien(vien, nhe ? Math.max(8, seg - 6) : seg), c, k, { p: [x, y, z], s });
    const On = (ds, r, c, k = 0, seg = 6) => vao.them(ong(ds, r, seg), c, k);

    const LIM = '#584637', SON = '#8f150f', SONDAM = '#55100c', VANG = '#ffc452', GO = '#4a2312', DA = '#8a8690', DONG = '#b9883a';
    // Đèn và lửa: [x, y, z, bán kính sáng, cỡ lửa, đợt thắp (0 là cháy sẵn, 1..n theo thứ tự thắp)]
    const ngon = [];
    const lua = (x, y, z, co, dot, r = 0) => ngon.push({ x, y, z, co, dot, r });

    // ----- Tường, trần, cột -----
    const cuaDem = coAnh(chuTho()), cuaNgay = coAnh(chuTho('#9cc0e4')), cuaSo = [[], []];
    for (const s of [-1, 1]) {
        H(.3, 6.8, 18.4, s * 8.15, 3.4, -9.1, '#5c4c3e'); H(.1, 1.3, 18.2, s * 7.98, .65, -9.1, GO, 1); H(.12, .14, 18.2, s * 7.95, 1.36, -9.1, VANG, 2); H(.14, .3, 18.2, s * 7.95, 5.05, -9.1, SONDAM, 1);
        for (const z of [-4.6, -8.8, -15.4]) { cuaSo[0].push(tam(cuaDem, 1.9, 1.9, s * 7.96, 2.85, z, -s * PI / 2)); cuaSo[1].push(tam(cuaNgay, 1.9, 1.9, s * 7.96, 2.85, z, -s * PI / 2)); H(.14, .16, 2.2, s * 7.93, 3.88, z, GO, 1); H(.14, .16, 2.2, s * 7.93, 1.82, z, GO, 1); }
    }
    // Vách hậu và mái: gỗ để mộc ngả xám, giữa các rui thấy lòng ngói (theo ảnh ban Tam Bảo chùa Keo)
    H(16.6, 6.8, .3, 0, 3.4, -18.25, '#2e2620'); for (let i = 0; i < 30; i++) H(.52, 6.8, .05, -8 + i * .552, 3.4, -18.07, ['#574a3f', '#4e4238', '#5d5044'][i * 7 % 3]);
    for (const y of [2.5, 4.35]) H(16.4, .24, .2, 0, y, -17.96, '#46392f');
    for (let i = 0; i < 39; i++) { const x = -7.8 + i * .41; H(.14, .1, 3.1, x, 5.75, -16.75, '#4a3e34', 0, [.55, 0, 0]); if (i < 38) for (let j = 0; j < 7; j++) H(.25, .03, .34, x + .205, 4.96 + j * .23, -17.94 + j * .39, j % 2 ? '#8a7866' : '#97836e', 0, [.55, 0, 0]); }
    for (const [y, z] of [[5.05, -17.7], [6.15, -16.0]]) H(16.4, .22, .22, 0, y, z, '#54463a');
    H(16.6, .2, 18.6, 0, 6.85, -9.1, '#2a221c'); for (let i = 0; i < 17; i++) H(.16, .16, 18.4, -7.8 + i * .975, 6.68, -9.1, '#4a3d32');
    for (const z of [-3.4, -8, -11.2, -15.6]) { H(16.2, .34, .3, 0, 5.75, z, '#4c3f34'); H(16.2, .06, .32, 0, 5.56, z, '#6a5a4a'); for (const x of [-5.6, -2.85, 2.85, 5.6]) { H(.9, .16, .34, x, 5.5, z, GO, 1); H(.55, .16, .34, x, 5.36, z, GO, 1); } }
    for (const x of [-5.6, -2.85, 2.85, 5.6]) for (const z of [-3.4, -8, -11.2, -15.6]) {
        Ti([[.0, 0], [.42, 0], [.44, .1], [.36, .24], [.0, .24]], x, 0, z, DA, 0, 14);
        Ti([[.25, .24], [.27, 1.2], [.26, 3.6], [.22, 5.6]], x, 0, z, LIM, 1, 18);
        for (const y of [4.95]) Tr(.285, .285, .09, x, y, z, '#6a5848', 0, 18);
    }
    // ----- Câu đối trên hai cột giữa, hoành phi và cửa võng trước bàn Phật -----
    // Chưa có nguồn về chữ trên hoành phi, câu đối chùa Keo nên chỉ dựng ván sơn son chạm hoa, không đề chữ
    { const van = coAnh(vanCham()); for (const s of [-1, 1]) tam(van, .5, 3.0, s * 2.85, 2.65, -7.7); }
    const chamT = chamTro(), mCham = coAnh(chamT);
    { const xs = cung(64, t => -2.62 + 5.24 * t), duoi = x => 4.55 - Math.pow(Math.abs(x) / 2.62, 5) * 2.35 - .13 * Math.abs(Math.sin(x * 8.4));
        const t = tho(); t.them(dai(xs.map(x => [x, 5.35]), xs.map(x => [x, duoi(x)])), '#ffffff', 0); const m = luoi(t, mCham); m.position.z = -11.06;
        On(xs.map(x => [x, duoi(x), -11.03]), .045, VANG, 2); On(xs.map(x => [x, 5.36, -11.03]), .055, VANG, 2);
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) Ca(.09, .16, .06, s * (2.5 - k * .02), 2.28 - k * .27, -11, VANG, 2); }
    // Hoành phi 日月燈光 (Nhật Nguyệt Đăng Quang, đọc từ phải sang) theo ảnh Tam Bảo chùa Keo, VietnamPlus 01.11.2022
    tam(coAnh(hoanhPhi()), 3.9, .73, 0, 5.62, -10.7);

    // ----- Bàn thờ ba tầng -----
    // Bệ sơn son, gờ chỉ vàng; mặt trước bậc ngoài là hai ván chạm rồng, các bậc trên là dải chạm hẹp
    const mRong = coAnh(chamRong()), LACSON = '#6a100d', CHIVANG = '#c9972f';
    const bac = (w, h, d, z) => { H(w, h, d, 0, h / 2, z, LACSON, 1); H(w + .08, .05, d + .08, 0, h, z, CHIVANG, 2); H(w + .04, .06, d + .04, 0, h - .13, z, LACSON, 1); H(w + .06, .025, d + .06, 0, h - .18, z, CHIVANG, 2); H(w + .06, .08, d + .06, 0, .05, z, CHIVANG, 2); };
    bac(5.0, 1.55, 1.0, -13.2); bac(4.6, 2.3, 1.1, -14.3); bac(4.2, 2.75, 1.4, -15.7);
    for (const s of [-1, 1]) tam(mRong, 2.36, 1.14, s * 1.22, .72, -12.688);
    // Ba pho Tam Thế ngồi trên bệ lục giác riêng: sơn son, gờ vàng đứng ở góc, mỗi mặt một ô hoa văn (ảnh Tam Bảo chùa Keo, Giác Ngộ 07.03.2025)
    const beSau = (x, y, z, r, h) => {
        const mat = (r0, r1, cao, yy, m, k) => vao.them(tru(r0, r1, cao, 6), m, k, { p: [x, yy, z], r: [0, PI / 6, 0] });
        mat(r * 1.02, r * 1.1, .07, y, CHIVANG, 2); mat(r * .9, r * .9, h - .12, y + .06, LACSON, 1); mat(r * 1.1, r, .06, y + h - .06, CHIVANG, 2);   // tru() đặt gốc ở đáy
        for (let i = 0; i < 6; i++) { const g = PI / 6 + i * PI / 3; H(.035, h - .11, .035, x + Math.sin(g) * r * .9, y + h / 2, z + Math.cos(g) * r * .9, VANG, 2); }
        for (const g of [-PI / 3, 0, PI / 3]) {                                   // ba mặt trông thấy chạm rồng
            const xa = r * .9 * .866 + .006; tam(mRong, r * .8, h - .16, x + Math.sin(g) * xa, y + h / 2, z + Math.cos(g) * xa, g);
        }
    };
    for (const x of [-1.5, 0, 1.5]) beSau(x, 2.75, -15.35, .58, .46);
    for (const x of [-1.9, 1.9]) { H(1.42, .27, .8, x, 1.685, -13.2, LACSON, 1); H(1.48, .032, .86, x, 1.836, -13.2, CHIVANG, 2); }   // bệ gỗ dưới voi và sư tử
    // pho Chuẩn Đề ngồi trên bệ chữ nhật ba bậc thu dần lên, mỗi bậc viền vàng
    for (const [i, w, d] of [[0, 1.62, .94], [1, 1.34, .76], [2, 1.08, .6]]) { const y0 = 2.3 + i * .09; H(w, .065, d, 0, y0 + .032, -14.3, LACSON, 1); H(w + .05, .028, d + .05, 0, y0 + .078, -14.3, CHIVANG, 2); H(w - .16, .012, .012, 0, y0 + .034, -14.3 + d / 2 + .004, VANG, 2); }
    for (const [w, y, z] of [[4.5, 1.86, -13.738], [4.1, 2.47, -14.988]]) for (const s of [-1, 1]) tam(mRong, w / 2 - .06, .34, s * w / 4, y, z);

    // ----- Tượng: dáng ngồi thiền trên đài sen, vàng son, đặt cao và trang nghiêm -----
    function daiSen(x, y, z, r, cao, n) {
        Ti([[0, 0], [r * .92, 0], [r, cao * .14], [r * .66, cao * .34], [r * .62, cao * .5], [0, cao * .5]], x, y, z, SON, 1, 24);
        for (const [h, rr, lech, ngh, mm] of [[cao * .52, r * .82, 0, .62, VANG], [cao * .8, r * .9, .5, .42, '#ffd47a']]) for (let i = 0; i < n; i++) { const a = (i + lech) / n * PI * 2; G.them(cau(nhe ? 6 : 10), mm, 2, { p: [x + Math.sin(a) * rr, y + h, z + Math.cos(a) * rr * .82], s: [r * PI / n * .92, cao * .3, r * .07], r: [Math.cos(a) * ngh, a * .0 + Math.atan2(Math.sin(a), Math.cos(a)), 0] }); }
        Tr(r * .84, r * .84, cao * .14, x, y + cao * .88, z, VANG, 2, 24);
    }
    function tuong(x, y, z, k, { mu = false } = {}) { // k là cỡ; cao chừng 2.5k tính cả đài
        const p = (a, b, c) => [x + a * k, y + b * k, z + c * k], E = (rx, ry, rz, a, b, c, m, kk, r, seg) => Ca(rx * k, ry * k, rz * k, ...p(a, b, c), m, kk, r, seg), O = (ds, r, m, kk) => On(ds.map(q => p(...q)), typeof r === 'function' ? t => r(t) * k : r * k, m, kk, nhe ? 5 : 8);
        daiSen(x, y, z, 1.08 * k, .66 * k, nhe ? 12 : 18); const Y = .66;
        E(.92, .2, .6, 0, Y + .17, .02, '#e9a83c', 2, undefined, 20); for (const s of [-1, 1]) E(.34, .19, .3, s * .66, Y + .2, .22, VANG, 2); O([[-.72, Y + .2, .46], [-.25, Y + .13, .62], [.25, Y + .13, .62], [.72, Y + .2, .46]], .035, '#d8982e', 2);
        Ti([[0, 0], [.5, 0], [.44, .22], [.4, .45], [.46, .72], [.54, .92], [.5, 1.04], [.3, 1.13], [.14, 1.17], [.12, 1.3], [0, 1.3]].map(([a, b]) => [a * k, b * k]), x, y + (Y + .18) * k, z - .06 * k, '#f0b446', 2, 22, [1, 1, .68]);
        for (const s of [-1, 1]) { O([[s * .46, Y + 1.14, -.04], [s * .65, Y + .86, -.02], [s * .68, Y + .52, .1], [s * .42, Y + .42, .36], [s * .1, Y + .44, .46]], t => .155 - .075 * t, '#eaa93e', 2); E(.085, .045, .15, s * .08, Y + .45, .47, '#ffd47a', 2, [0, s * 1.0, 0]); }
        O([[.44, Y + 1.2, .1], [.22, Y + .98, .3], [-.08, Y + .74, .34], [-.38, Y + .58, .22]], .026, '#c98a28', 2); O([[-.44, Y + 1.2, .1], [-.3, Y + .96, .28], [-.24, Y + .72, .3]], .022, '#c98a28', 2); O([[-.17, Y + 1.3, .12], [0, Y + 1.18, .22], [.17, Y + 1.3, .12]], .018, '#c98a28', 2);
        const dau = Y + 1.64;
        E(.255, .31, .25, 0, dau, -.02, '#ffc95e', 2, undefined, 24); for (const s of [-1, 1]) { E(.048, .15, .06, s * .265, dau - .06, -.03, '#ffc95e', 2); E(.036, .045, .04, s * .27, dau - .2, -.02, '#ffc95e', 2); }
        for (const s of [-1, 1]) { O([[s * .04, dau + .072, .232], [s * .1, dau + .09, .226], [s * .165, dau + .072, .194]], .0055, '#8a5214', 0); O([[s * .05, dau - .004, .232], [s * .1, dau - .022, .233], [s * .15, dau - .002, .212]], .011, '#4a2408', 0); }
        O([[0, dau + .03, .245], [0, dau - .075, .272]], t => .014 + .018 * t, '#ffd47a', 2); O([[-.068, dau - .122, .228], [-.03, dau - .137, .246], [0, dau - .133, .248], [.03, dau - .137, .246], [.068, dau - .122, .228]], .011, '#a8401c', 1); E(.018, .018, .012, 0, dau + .11, .236, '#d8301c', 3);
        if (mu) { Ti([[.25, 0], [.27, .08], [.24, .14]].map(([a, b]) => [a * k, b * k]), x, y + (dau + .16) * k, z - .02 * k, VANG, 2, 20); for (let i = 0; i < 9; i++) { const a = -PI * .5 + i * PI / 8; E(.055, i === 4 ? .17 : .11, .03, Math.sin(a) * .24, dau + .34 + (i === 4 ? .05 : 0), Math.cos(a) * .22 - .02, '#ffd47a', 2); E(.022, .022, .02, Math.sin(a) * .265, dau + .24, Math.cos(a) * .245 - .02, '#d8301c', 3); } }
        else { E(.265, .2, .262, 0, dau + .15, -.045, '#b8781e', 2, undefined, 20); E(.12, .11, .12, 0, dau + .34, -.05, '#b8781e', 2); E(.04, .05, .04, 0, dau + .47, -.05, '#ffd47a', 2); if (!nhe) for (let j = 0; j < 3; j++) for (let i = 0, n = 18 - j * 4; i < n; i++) { const a = (i + j * .5) / n * PI * 2, b = .3 + j * .34; if (Math.cos(a) > .5 && j === 0) continue; E(.036, .036, .036, Math.sin(a) * Math.cos(b) * .265, dau + .15 + Math.sin(b) * .2, Math.cos(a) * Math.cos(b) * .26 - .045, '#c8882a', 2, undefined, 7); } }
    }
    // Bậc cao nhất: ba pho Tam Thế, khối nặn theo ảnh chùa Keo (tools/art3d/tuong.py), tải sau; không tải được thì dùng tượng đơn giản
    // Tượng nặn tải theo gói từng khu: bản nhẹ hiện ngay, máy khoẻ thay bản đẹp sau, lần lượt để khỏi tranh đường truyền
    let hang = Promise.resolve();
    const napTuong = (goiTen, xep) => {
        const lay = (duoi, khuc) => taiGoi(null, `art/3d/${goiTen}${duoi}.bin?v=cd26`).then(kho => {
            const cac = [];
            xep((ten, x, y, z, co, ngang = 1) => { for (const q of kho[ten] || []) if (q.n === khuc) { const m = new T.Mesh(q.g, matTuong); m.position.set(x, y, z); m.scale.set(co * ngang, co, co * ngang); trong.add(m); cac.push(m); } });
            return cac;
        });
        return lay('-nhe', 'xa').then(tam => { if (!nhe) hang = hang.then(() => lay('', 'gan')).then(() => { trong.remove(...tam); }).catch(e => console.warn(e)); });
    };
    { const k = .9, cho = [-1.5, 0, 1.5];
        napTuong('chua-tuong', datTamBao).catch(e => { console.warn(e); const t = tho(), cu = vao; vao = t; for (const x of cho) tuong(x, 3.18, -15.35, k); luoi(t); vao = cu; }); }
    // bệ gỗ kê sau hàng trên của ban Đức Ông
    H(1.9, .07, .18, -6.15, 2.43, -5.98, SON, 1); H(1.9, .012, .02, -6.15, 2.44, -5.885, VANG, 2);
    napTuong('chua-ban-ben', datBanBen).catch(e => console.warn(e));
    // Hai pho Hộ pháp ở lớp chùa Hộ, trước Tam Bảo: ông Thiện bên phải người xem, ông Ác bên trái (theo lệ chung),
    // hai đầu lân quay vào lối giữa. Khối nặn của luồng Hộ pháp (tuong_ho_phap.py), tải sau.
    for (const s of [-1, 1]) {
        const x = s * 4.22, bau = (rx, rz, h, y, m, k) => vao.them(tru(1, 1, h, nhe ? 20 : 32), m, k, { p: [x, y, HP[2]], s: [rx, 1, rz] });
        bau(1.1, .68, .07, 0, '#6e6a72', 0); bau(1.04, .63, .24, .07, DA, 0); bau(1.1, .68, .06, .31, '#a09ca4', 0);          // bệ đá, mặt trước cong
        H(2.5, 3.5, .08, x, 1.75, HP[2] - .72, SONDAM, 1);                                                                   // vách khám
        tam(mCham, 2.5, .62, x, 3.42, HP[2] + .55); H(2.62, .09, .12, x, 3.76, HP[2] + .55, VANG, 2); H(2.5, .035, .06, x, 3.1, HP[2] + .57, VANG, 2);
        for (const d of [-1, 1]) { H(.16, 3.75, .12, x + d * 1.22, 1.88, HP[2] + .55, SON, 1); H(.04, 3.75, .02, x + d * 1.22, 1.88, HP[2] + .62, VANG, 2); On(cung(26, t => [x + d * (1.13 - .3 * (1 - t) ** 2 - .07 * Math.sin(t * PI * 3) * (1 - t)), 2.15 + (1 - t) * .95, HP[2] + .6]), t => .018 + .028 * (1 - t), VANG, 2, 5); }
    }
    // Hai pho Kim Cương đứng cạnh Hộ pháp, phía lối giữa (khối nặn tuong_kim_cuong.py): giáp vảy bên phải người xem, áo đỏ bên trái
    for (const s of [-1, 1]) { vao.them(tru(.52, .56, .26, nhe ? 14 : 22), DA, 0, { p: [s * KC[0], 0, KC[2]] }); vao.them(tru(.57, .57, .05, nhe ? 14 : 22), '#a09ca4', 0, { p: [s * KC[0], .26, KC[2]] }); }
    napTuong('chua-kim-cuong', dat => {
        for (const [ten, s] of [['kim_cuong_2', -1], ['kim_cuong_1', 1]]) dat(ten, s * KC[0], .31, KC[2], .9);
    }).catch(e => console.warn(e));
    napTuong('chua-ho-phap', dat => {
        for (const [ten, s] of [['ho_phap_ac', -1], ['ho_phap_thien', 1]]) dat(ten, s * HP[0], .37, HP[2], .9);
    }).catch(e => console.warn(e));
    // bệ gỗ sơn son dưới pho đứng
    H(.7, .74, .5, 0, .37, -12.3, '#6a100d', 1); H(.76, .04, .56, 0, .72, -12.3, '#c9972f', 2);
    // Đèn hoa sen trên các tầng, thắp lần lượt từ ngoài vào
    const denSen = (x, y, z, dot, r = 0) => { Tr(.035, .05, .16, x, y, z, DONG, 2, 8); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; Ca(.032, .085, .018, x + Math.sin(a) * .07, y + .21, z + Math.cos(a) * .07, '#ff8ab0', 7, [Math.cos(a) * .6, a, 0], 8); } lua(x, y + .27, z, .34, dot, r); };
    [[2.42, 1.6, -12.76, 4], [1.32, 1.6, -12.78, 5], [.62, 1.6, -12.8, 6]].forEach(([x, y, z, dot]) => { for (const s of [-1, 1]) denSen(s * x, y, z, dot, s * x > 0 && x > 2 ? 2.6 : 0); });
    for (const s of [-1, 1]) { denSen(s * 1.05, 2.35, -13.9, 7, 3.2); denSen(s * .75, 2.8, -15.1, 8, 3.2); denSen(s * 2.0, 2.8, -15.05, 8); }
    for (const s of [-1, 1]) { // lọ hoa đại và mâm quả hai đầu tầng
        // hai lọ lớn men trắng xanh đặt dưới chân bệ như ảnh
        Ti([[0, 0], [.17, 0], [.27, .28], [.21, .56], [.12, .68], [.19, .8], [0, .8]], s * 1.92, 0, -12.3, '#2a5ab0', 1, 14);
        for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, x = s * 1.92 + Math.sin(a) * (.08 + (i % 3) * .04), y = .98 + (i % 4) * .09, z = -12.3 + Math.cos(a) * .1; On([[s * 1.92, .78, -12.3], [x, y, z]], .012, '#2f7d3a', 7, 4); Ca(.085, .055, .085, x, y, z, i % 3 ? '#ff7fa6' : '#ffd23a', 7, [.4, a, 0], 8); }
    }
    const mamQua = (x, y, z, k = 1) => { Ti([[0, 0], [.12 * k, 0], [.07 * k, .1 * k], [.3 * k, .16 * k], [.3 * k, .19 * k], [0, .19 * k]], x, y, z, DONG, 2, 16); [[-.15, 0, '#f2a20c'], [.15, 0, '#3a9a30'], [0, -.14, '#f2c40c'], [0, .14, '#e8481a'], [0, 0, '#f2a20c']].forEach(([a, b, c], i) => Ca(.11 * k, .105 * k, .11 * k, x + a * k, y + (.28 + (i === 4 ? .16 : 0)) * k, z + b * k, c, 7, undefined, 10)); };
    for (const s of [-1, 1]) mamQua(s * .95, 1.6, -13.05, .8);

    // ----- Hương án: bàn son chạm, bát hương, đôi chân nến, đôi lọ sen -----
    const HZ = -11.55, HY = 1.08;
    H(3.0, .12, .86, 0, HY - .06, HZ, SON, 1); H(3.1, .05, .94, 0, HY + .01, HZ, VANG, 2); tam(mCham, 2.6, .56, 0, .68, HZ + .36); H(2.72, .06, .05, 0, .36, HZ + .37, VANG, 2);
    for (const s of [-1, 1]) for (const z of [HZ + .34, HZ - .34]) On([[s * 1.38, HY - .1, z], [s * 1.48, .62, z], [s * 1.3, .24, z], [s * 1.46, .03, z]], .075, SONDAM, 1);
    Ti([[0, 0], [.16, 0], [.25, .06], [.27, .2], [.2, .27], [.23, .32], [.2, .32], [0, .3]], 0, HY + .03, HZ, DONG, 2, 20); for (const s of [-1, 1]) On([[s * .24, HY + .25, HZ], [s * .34, HY + .3, HZ], [s * .3, HY + .42, HZ]], .025, DONG, 2);
    const nhang = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? .11 : 0, x = Math.cos(a) * r, z = HZ + Math.sin(a) * r, y = HY + .82 - (i % 3) * .05; On([[x * .7, HY + .3, HZ + (z - HZ) * .7], [x * 1.2, y, HZ + (z - HZ) * 1.2]], .008, '#b8341a', 0, 4); Ca(.016, .02, .016, x * 1.2, y + .01, HZ + (z - HZ) * 1.2, '#ffb050', 3, undefined, 6); nhang.push([x * 1.2, y + .04, HZ + (z - HZ) * 1.2]); }
    for (const s of [-1, 1]) {
        Ti([[0, 0], [.14, 0], [.05, .08], [.035, .3], [.08, .36], [.03, .4], [.085, .5], [0, .5]], s * .72, HY + .03, HZ, DONG, 2, 14); Tr(.033, .033, .26, s * .72, HY + .52, HZ, '#d8241c', 1, 8); lua(s * .72, HY + .84, HZ, .42, 2, 4.4);
        Ti([[0, 0], [.11, 0], [.17, .14], [.1, .3], [.07, .38], [.11, .44], [0, .44]], s * 1.22, HY + .03, HZ - .08, '#e8e2d2', 1, 14);
        for (let i = 0; i < 5; i++) { const a = i * 1.25 + s, x = s * 1.22 + Math.sin(a) * .14 * (i ? 1 : 0), y = HY + .8 + (i % 3) * .14 + (i ? 0 : .22), z = HZ - .08 + Math.cos(a) * .1; On([[s * 1.22, HY + .44, HZ - .08], [x, y, z]], .011, '#2f7d3a', 7, 4); for (let j = 0; j < 6; j++) { const b = j / 6 * PI * 2; Ca(.032, .09, .018, x + Math.sin(b) * .04, y + .06, z + Math.cos(b) * .04, j % 2 ? '#ff8ab4' : '#ffb2cc', 7, [Math.cos(b) * .45, b, 0], 7); } }
    }
    // Đôi cây đèn đứng hai bên và đỉnh trầm
    for (const s of [-1, 1]) { Ti([[0, 0], [.3, 0], [.1, .16], [.06, 1.3], [.13, 1.42], [.05, 1.5], [.16, 1.66], [0, 1.66]], s * 2.15, 0, -11.75, DONG, 2, 14); Tr(.055, .055, .38, s * 2.15, 1.66, -11.75, '#d8241c', 1, 10); lua(s * 2.15, 2.16, -11.75, .6, 1, 6.2); }

    // ----- Ban Đức Thánh Hiền ở gian trước (chùa Keo thờ ở chùa Hộ) -----
    // bát hương sứ men trắng vẽ lam: chân đế, bầu phình, miệng loe, tro và chân nhang
    const batHuong = (x, y, z) => {
        const SU = '#e9e4d6', LAMSU = '#2c4f8f';
        Ti([[0, 0], [.085, 0], [.09, .02], [.07, .04], [.075, .055], [.125, .09], [.145, .14], [.13, .19], [.122, .2], [.14, .22], [.138, .235], [.12, .232], [0, .232]], x, y, z, SU, 1, 24);
        for (const [r, h] of [[.144, .125], [.137, .168], [.089, .018]]) Ti([[r, 0], [r + .004, .007], [r, .014]], x, y + h, z, LAMSU, 1, 24);
        for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; Ca(.018, .014, .008, x + Math.sin(a) * .148, y + .146, z + Math.cos(a) * .148, LAMSU, 1, [0, a, 0], 8); }
        Tr(.115, .118, .012, x, y + .234, z, '#9a9288', 0, 20);
        for (const [dx, dz, h] of [[-.045, .01, .34], [0, -.02, .38], [.05, .015, .33], [.01, .045, .31], [-.01, -.05, .29]]) { On([[x + dx * .6, y + .23, z + dz * .6], [x + dx, y + .23 + h, z + dz]], .0055, '#b8341a', 0, 4); Ca(.008, .014, .008, x + dx, y + .235 + h, z + dz, '#ffb050', 3, undefined, 6); }
    };
    // đĩa quả trên đế cao: nải chuối đỡ dưới, bưởi giữa, cam quýt chung quanh
    const bayQua = (x, y, z) => {
        Ti([[0, 0], [.075, 0], [.08, .015], [.035, .04], [.035, .085], [.17, .105], [.19, .128], [.175, .125], [0, .115]], x, y, z, DONG, 2, 24);
        for (let i = 0; i < 9; i++) { const a = -1.25 + i * .31, rx = Math.sin(a), rz = Math.cos(a) * .55;
            On([[x + rx * .07, y + .14, z + rz * .07], [x + rx * .15, y + .155, z + rz * .15], [x + rx * .175, y + .215, z + rz * .175]], t => .024 - .012 * t, '#e9b72c', 1, 7); Ca(.008, .012, .008, x + rx * .176, y + .225, z + rz * .176, '#4a3a10', 0, undefined, 6); }
        Ca(.098, .092, .098, x, y + .215, z - .015, '#9cae2c', 1, undefined, 18); Tr(.008, .01, .025, x, y + .312, z - .015, '#5a4a14', 0, 6);
        for (const [dx, dy, dz, m] of [[-.095, .19, .05, '#e8760e'], [.095, .19, .05, '#e8760e'], [-.035, .175, .095, '#f09012'], [.045, .178, .095, '#d8580c'], [0, .17, -.11, '#e8760e']]) { Ca(.043, .04, .043, x + dx, y + dy, z + dz, m, 1, undefined, 12); Ca(.02, .006, .01, x + dx + .01, y + dy + .04, z + dz, '#2f6a22', 0, [0, dx * 9, .3], 8); }
    };

    function banBen(s, z) {
        const x = s * 6.15; H(2.1, 1.25, .95, x, .62, z, SON, 1); H(2.2, .09, 1.05, x, 1.27, z, '#7a100a', 1); H(2.22, .025, .02, x, 1.29, z + .53, VANG, 2); tam(mCham, 1.8, .82, x, .62, z + .487);
        H(1.35, 2.2, .14, x, 2.45, z - .5, SONDAM, 1); H(1.55, .2, .2, x, 3.62, z - .48, VANG, 2); for (const d of [-1, 1]) H(.12, 2.2, .18, x + d * .72, 2.45, z - .48, VANG, 2);
        tam(mCham, 1.5, .42, x, 3.95, z - .38);
        // bệ gỗ đỏ kê pho chính: mặt bệ dày có gờ chỉ trên dưới, hai chân
        H(1.16, .07, .72, x, 1.465, z - .07, SON, 1); H(1.2, .022, .74, x, 1.502, z - .07, '#a81c12', 1); H(1.19, .02, .73, x, 1.426, z - .07, '#7a100a', 1); H(1.17, .008, .02, x, 1.47, z + .292, VANG, 2); for (const d of [-1, 1]) for (const dz of [-.3, .27]) H(.09, .11, .09, x + d * .5, 1.365, z - .07 + dz, SON, 1);   // bốn chân phản
        for (const d of [-1, 1]) { denSen(x + d * .9, 1.31, z + .4, 3, d === s * -1 ? 3.4 : 0); }
        bayQua(x - s * .42, 1.31, z + .42); batHuong(x + s * .42, 1.31, z + .42);
        nhang.push([x + s * .42, 1.89, z + .42]);
    }
    // bên trái người lễ là ban Đức Ông, bên phải là ban Đức Thánh Hiền
    banBen(-1, -5.6); banBen(1, -5.6);

    // ----- Hòm công đức hai bên trước hương án (chùa Keo ghi "Hòm tiền dầu nhang"), chỉ là tượng trưng -----
    const chuHom = coAnh(anh(512, 300, (c, w, h) => { khung(c, w, h, 16); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffd86a'; c.font = `900 76px ${CHU}`; c.fillText('HÒM TIỀN', w / 2, h * .36, w - 60); c.fillText('DẦU NHANG', w / 2, h * .67, w - 60); }));
    for (const s of [-1, 1]) { const x = s * HOM[0], z = HOM[2]; H(.86, .86, .62, x, .62, z, SON, 1); H(.96, .09, .72, x, 1.08, z, '#b8862a', 2); H(.34, .02, .07, x, 1.13, z, '#1a0a06', 0); H(.9, .19, .66, x, .095, z, LIM, 1); tam(chuHom, .74, .44, x, .66, z + .318); }

    // ----- Cửa bức bàn, thềm ngoài, mái hiên -----
    vao = N;
    const CW = 1.75, CH = 3.7;
    for (const s of [-1, 1]) {
        H(8.15 - CW, 6.8, .24, s * (CW + (8.15 - CW) / 2), 3.4, 0, '#6a2a14', 1);
        for (let i = 0; i < 4; i++) { const x = s * (CW + .75 + i * 1.5); H(1.2, 1.7, .05, x, 2.4, .13, SONDAM, 1); H(1.2, 1.7, .05, x, 2.4, -.13, SONDAM, 1); for (const d of [-.4, -.13, .13, .4]) { H(.07, 1.7, .05, x + d, 2.4, .165, VANG, 2); H(.07, 1.7, .05, x + d, 2.4, -.165, VANG, 2); } H(1.3, .1, .34, x, 3.3, 0, GO, 1); H(1.3, .1, .34, x, 1.5, 0, GO, 1); }
        H(.26, CH, .34, s * (CW + .13), CH / 2, 0, GO, 1); H(.07, CH, .36, s * CW, CH / 2, 0, VANG, 2);
        Ti([[0, 0], [.34, 0], [.3, .2], [0, .2]], s * 2.75, 0, 2.1, DA, 0, 12); Ti([[.2, .2], [.2, 4.4], [0, 4.4]], s * 2.75, 0, 2.1, SON, 1, 14);
        H(.5, .5, .5, s * 2.35, .25, .75, DA); Ca(.24, .3, .22, s * 2.35, .74, .75, DA, 0); Ca(.15, .15, .15, s * 2.35, 1.08, .83, DA, 0); // đôi sấu đá ngồi hai bên cửa
    }
    H(CW * 2, 2.9, .24, 0, CH + 1.5, 0, '#6a2a14', 1); H(CW * 2 + .5, .22, .34, 0, CH + .11, 0, GO, 1); H(CW * 2 + .5, .05, .36, 0, CH, 0, VANG, 2);
    H(CW * 2, .22, .26, 0, .11, 0, GO, 1); H(CW * 2, .03, .28, 0, .22, 0, '#7a4020', 1); // bậu cửa
    for (let k = 0; k < 2; k++) H(5.4 + k * .6, .14, .7, 0, -.07 - k * .14, 3.2 + k * .6, DA);
    // Lư hương lớn giữa sân trước thềm (chùa Keo đặt trước chùa Hộ): mỗi người thắp một nén ở đây
    { const [x, , z] = LU; H(1.5, .22, 1.1, x, .11, z, DA); H(1.25, .16, .9, x, .3, z, DA); for (const dx of [-.42, .42]) for (const dz of [-.22, .22]) On([[x + dx * 1.15, .38, z + dz * 1.3], [x + dx * 1.22, .56, z + dz * 1.35], [x + dx, .72, z + dz]], .07, DONG, 2);
        Ti([[0, .62], [.42, .64], [.56, .78], [.6, .98], [.5, 1.1], [.54, 1.16], [.6, 1.18], [.6, 1.22], [.5, 1.22], [0, 1.16]], x, 0, z, DONG, 2, 24, [1, 1, .72]); for (const d of [-1, 1]) On([[x + d * .56, 1.02, z], [x + d * .76, 1.1, z], [x + d * .72, 1.36, z], [x + d * .56, 1.3, z]], .045, DONG, 2);
        for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .34 * Math.sqrt((i + .5) / 26), nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r * .7, cao = 1.46 + (i % 5) * .05; On([[nx, 1.16, nz], [nx * 1.0 + Math.sin(i) * .03, cao, nz]], .007, '#9a4a28', 0, 4); Ca(.012, .016, .012, nx + Math.sin(i) * .03, cao + .008, nz, '#ff9a40', 3, undefined, 5); } }
    // Cành đào bên phải, cây quất bên trái: Tết ở ngay thềm chùa
    { let h = 11; const r = () => (h = h * 16807 % 2147483647) / 2147483647, chau = (x, z) => { Ti([[0, 0], [.3, 0], [.44, .2], [.4, .5], [.3, .56], [.34, .62], [0, .62]], x, 0, z, '#2a5ab0', 1, 16); Ti([[.43, .22], [.45, .27], [.42, .32]], x, 0, z, VANG, 2, 16); };
        chau(3.75, 1.35); On([[3.75, .6, 1.35], [3.68, 1.25, 1.35], [3.86, 1.8, 1.32], [3.74, 2.35, 1.35]], t => .09 - .06 * t, '#4a2a18', 0);
        for (const [y, dx, dz] of [[1.05, -.75, .2], [1.25, .7, .1], [1.55, -.55, -.2], [1.75, .58, .25], [2.0, -.38, .15], [2.2, .3, -.1]]) { const a = [3.76, y, 1.35], c = [3.75 + dx, y + .5, 1.35 + dz]; On([a, [3.75 + dx * .55, y + .16, 1.35 + dz * .5], c], t => .04 - .028 * t, '#4a2a18', 0, 5);
            for (let i = 0, n = nhe ? 6 : 12; i < n; i++) { const u = .3 + .7 * r(); Ca(.052, .045, .052, a[0] + (c[0] - a[0]) * u + (r() - .5) * .2, a[1] + (c[1] - a[1]) * u + (r() - .4) * .18, a[2] + (c[2] - a[2]) * u + (r() - .5) * .2, i % 4 ? '#ff9ab8' : '#ffd0de', 7, undefined, 6); } }
        chau(-3.75, 1.35); On([[-3.75, .6, 1.35], [-3.75, 1.1, 1.35]], .07, '#4a2a18', 0);
        for (const [y, rr] of [[1.15, .6], [1.6, .48], [2.0, .34], [2.3, .18]]) Ca(rr, rr * .62, rr, -3.75, y, 1.35, '#1f6b34', 7, undefined, 12);
        for (let i = 0, n = nhe ? 22 : 46; i < n; i++) { const y = 1.0 + r() * 1.35, rr = .62 - (y - 1.0) * .33, a = r() * PI * 2; Ca(.062, .062, .062, -3.75 + Math.sin(a) * rr, y, 1.35 + Math.cos(a) * rr, i % 5 ? '#ff9a14' : '#ffd23a', 7, undefined, 7); }
    }
    H(16.4, .16, 2.9, 0, 4.72, 1.5, SONDAM, 1, [.16, 0, 0]);
    for (let i = 0; i < 40; i++) vao.them(tru(.09, .09, 2.95, 7), i % 2 ? '#a83820' : '#8a2a18', 0, { p: [-7.9 + i * .405, 5.06, .06], r: [PI / 2 + .16, 0, 0] });
    for (let i = 0; i < 40; i++) Ca(.15, .13, .05, -7.9 + i * .405, 4.52, 3.0, '#6a1c12', 1, undefined, 8);
    tam(mCham, 3.4, .64, 0, 4.28, .2, 0, undefined, goc);
    vao = G;

    luoi(N, vat, goc); luoi(G);
    // Hai cánh cửa quay vào trong
    const canhCua = [-1, 1].map(s => {
        const t = tho(), w = CW - .02, x = -s * w / 2;
        t.them(hop(w, CH - .06, .1), '#7a1a10', 1, { p: [x, CH / 2, 0] });
        for (const f of [-1, 1]) {
            t.them(hop(w - .34, 1.5, .03), '#3e0c08', 1, { p: [x, 2.45, f * .058] }); for (const d of [-.44, -.15, .15, .44]) t.them(hop(.055, 1.5, .03), VANG, 2, { p: [x + d, 2.45, f * .075] }); for (const y of [2.05, 2.45, 2.85]) t.them(hop(w - .34, .055, .03), VANG, 2, { p: [x, y, f * .075] });
            t.them(hop(w - .34, .9, .03), '#5c100a', 1, { p: [x, .95, f * .058] }); t.them(ong(cung(20, u => [x + Math.cos(u * PI * 2) * .3, .95 + Math.sin(u * PI * 2) * .3, f * .08]), .025, 6), VANG, 2);
            t.them(cau(10), VANG, 2, { p: [-s * (w - .14), 1.75, f * .08], s: [.075, .075, .05] }); t.them(ong(cung(16, u => [-s * (w - .14) + Math.sin(u * PI * 2) * .09, 1.64 + Math.cos(u * PI * 2) * .09, f * .1]), .016, 5), DONG, 2);
        }
        const g = new T.Group(); g.position.set(s * CW, 0, 0); luoi(t, vat, g); goc.add(g); return g;
    });
    // Nén hương người đi lễ vừa cắm: hiện khi c.nen = true
    const nenKhach = new T.Group(); { const t = tho(); t.them(ong([[0, 1.14, 0], [0, 1.72, 0]], .012, 5), '#b8341a', 0); t.them(cau(8), '#ffb050', 3, { p: [0, 1.735, 0], s: [.024, .032, .024] }); luoi(t, vat, nenKhach); nenKhach.position.set(LU[0], LU[1], LU[2] + .12); nenKhach.visible = false; goc.add(nenKhach); }
    // Đôi dép khách bỏ ngoài thềm
    const dep = new T.Group(); goc.add(dep);
    { const t = tho(); [[-1.3, 1.05, '#c81e1e', .2], [-.82, 1.5, '#2450b8', -.3], [1.15, 1.2, '#0c8a5c', .15], [1.5, .8, '#7a2cb0', -.15]].forEach(([x, z, c, r]) => { for (const d of [-.11, .11]) { t.them(cau(10), c, 1, { p: [x + d, .05, z], s: [.085, .045, .19], r: [0, r, 0] }); t.them(ong([[x + d - .065, .06, z - .02], [x + d, .12, z - .09], [x + d + .065, .06, z - .02]], .014, 5), VANG, 2); } }); luoi(t, vat, dep); }

    // Trời ban ngày sau lưng người đi lễ (vào từ sạp thì đi cả quần thể giữa ban ngày)
    const troiNgay = (() => { const g = new T.SphereGeometry(70, 24, 12), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=max(normalize(p).y,0.);gl_FragColor=vec4(mix(vec3(.62,.74,.86),vec3(.14,.32,.70),pow(y,.6)),1.);\n#include <colorspace_fragment>\n}' }), o = new T.Mesh(g, m); o.renderOrder = -1; o.frustumCulled = false; o.visible = false; goc.add(o); rac.push(g, m); return o; })();
    // ----- Nền -----
    { const g = new T.PlaneGeometry(26, 36); g.rotateX(-PI / 2); const m = new T.ShaderMaterial({ vertexShader: 'varying vec3 vW,vN;void main(){vN=vec3(0.,1.,0.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: datFS(DEN), defines: nhe ? { NHE: 1 } : {}, uniforms: U }); const d = new T.Mesh(g, m); d.position.set(0, 0, -1); goc.add(d); rac.push(g, m); }

    // ----- Vật đung đưa: đèn lồng, hương vòng, phướn -----
    const treo = [];
    const dongTreo = (x, y, z, ve, bien, cha = trong) => { const g = new T.Group(), t = tho(); ve(t); luoi(t, vat, g); g.position.set(x, y, z); cha.add(g); treo.push({ g, pha: x * 1.7 + z, bien }); return g; };
    const denLong = t => { t.them(ong([[0, 0, 0], [0, -.7, 0]], .012, 4), VANG, 2); t.them(tien([[0, -1.38], [.16, -1.36], [.3, -1.18], [.32, -1.02], [.28, -.86], [.14, -.72], [0, -.7]], 14), '#ff3a1c', 3); for (const y of [-.72, -1.37]) t.them(tru(.15, .15, .06, 12), VANG, 2, { p: [0, y - .03, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; t.them(ong(cung(8, u => { const b = -PI / 2 + u * PI; return [Math.sin(a) * (.14 + .185 * Math.cos(b)), -1.04 + .34 * Math.sin(b), Math.cos(a) * (.14 + .185 * Math.cos(b))]; }), .008, 4), VANG, 2); } t.them(ong([[0, -1.4, 0], [0, -1.68, 0]], .03, 5), '#ffb020', 7); };
    for (const s of [-1, 1]) { dongTreo(s * 4.25, 5.6, -10.2, denLong, .05); dongTreo(s * 2.08, 4.45, 1.5, denLong, .06, goc); }
    const vong = [[-1.9, -8.9], [1.9, -8.9], [-4.3, -12.9], [4.3, -12.9]];
    for (const [x, z] of vong) dongTreo(x, 5.6, z, t => {
        t.them(ong([[0, 0, 0], [0, -.55, 0]], .008, 4), DONG, 2); t.them(ong(cung(nhe ? 90 : 170, u => [Math.cos(u * PI * 12) * (.07 + u * .36), -.55 - u * .78, Math.sin(u * PI * 12) * (.07 + u * .36)]), .016, nhe ? 4 : 5), '#c9952c', 7); t.them(hop(.2, .5, .012), '#ff3a2a', 1, { p: [0, -1.62, 0] }); t.them(hop(.14, .03, .02), VANG, 2, { p: [0, -1.48, 0] }); t.them(cau(6), '#ffb050', 3, { p: [Math.cos(PI * 12) * .43, -1.33, 0], s: [.03, .03, .03] });
    }, .018);
    for (const s of [-1, 1]) dongTreo(s * 7.3, 5.55, -6.7, t => { for (let i = 0; i < 5; i++) t.them(hop(.5, .5, .02), ['#a81410', '#d8901c', '#17704c', '#d8901c', '#a81410'][i], 7, { p: [0, -.45 - i * .52, 0] }); t.them(hop(.62, .07, .06), VANG, 2, { p: [0, -.14, 0] }); for (let i = 0; i < 5; i++) t.them(cau(8), VANG, 2, { p: [0, -.45 - i * .52, .02], s: [.1, .1, .02] }); t.them(ong([[0, -2.75, 0], [0, -3.05, 0]], .05, 5), '#ffb020', 7); }, .03);

    // ----- Sư thầy tụng kinh bên mõ, chuông gia trì bên kia -----
    const thay = new T.Group(); thay.position.set(2.3, 0, -10.35); thay.rotation.y = -1.15; trong.add(thay);
    const dauThay = new T.Group(), dui = new T.Group();
    { const t = tho(), DA2 = '#e6ae86', NAU = '#7a3c16', V = '#d8901c';
        t.them(tru(.62, .58, .14, 20), SON, 1); t.them(tru(.6, .6, .03, 20), VANG, 2, { p: [0, .1, 0] });
        t.them(cau(16), NAU, 7, { p: [0, .3, .04], s: [.58, .2, .42] });
        t.them(tien([[0, 0], [.42, 0], [.34, .2], [.27, .46], [.3, .68], [.27, .8], [.12, .88], [0, .89]], 18), NAU, 7, { p: [0, .32, -.04], s: [1, 1, .74] });
        t.them(ong([[-.24, 1.1, .02], [-.06, .9, .2], [.2, .66, .18], [.32, .46, .02]], .06, 7), V, 7);
        for (const s of [-1, 1]) { t.them(ong([[s * .25, 1.06, -.02], [s * .38, .76, .04], [s * .24, .6, .3]], u => .12 - .045 * u, 8), NAU, 7); t.them(cau(8), DA2, 0, { p: [s * .22, .6, .36], s: [.062, .055, .075] }); }
        t.them(ong([[-.17, 1.17, .04], [0, 1.08, .14], [.17, 1.17, .04]], .022, 6), V, 7);
        luoi(t, vat, thay);
        const d = tho(); d.them(cau(20), DA2, 0, { p: [0, .2, 0], s: [.17, .2, .175] }); for (const s of [-1, 1]) { d.them(cau(8), DA2, 0, { p: [s * .172, .18, -.01], s: [.028, .065, .04] }); d.them(ong([[s * .035, .215, .17], [s * .07, .2, .172], [s * .105, .216, .158]], .009, 4), '#3a1c0c', 0); }
        d.them(ong([[-.045, .11, .158], [0, .095, .17], [.045, .11, .158]], .01, 5), '#a8401c', 1); d.them(cau(6), DA2, 0, { p: [0, .16, .175], s: [.022, .03, .025] });
        luoi(d, vat, dauThay); dauThay.position.set(0, 1.18, -.02); thay.add(dauThay);
        const m = tho(); m.them(tru(.2, .22, .1, 14), SONDAM, 1, { p: [0, 0, 0] }); m.them(cau(16), '#a8200e', 1, { p: [0, .27, 0], s: [.22, .18, .2] }); m.them(ong(cung(12, u => [(u - .5) * .36, .25 + Math.sin(u * PI) * .012, .19 - Math.pow((u - .5) * 2, 2) * .06]), .018, 5), '#1c0a06', 0); for (const s of [-1, 1]) m.them(cau(8), VANG, 2, { p: [s * .1, .34, .16], s: [.028, .028, .02] }); m.them(ong([[-.16, .36, 0], [0, .47, 0], [.16, .36, 0]], .03, 6), VANG, 2);
        const mo = new T.Group(); mo.position.set(-.06, 0, .66); luoi(m, vat, mo); thay.add(mo);
        const c = tho(); c.them(ong([[0, 0, 0], [0, 0, .34]], .016, 5), GO, 1); c.them(cau(8), SON, 1, { p: [0, 0, .36], s: [.045, .045, .06] }); luoi(c, vat, dui); dui.position.set(-.18, .62, .34); thay.add(dui);
    }
    const CG = [-2.3, .62, -10.35];
    { const t = tho(); t.them(tru(.36, .32, .22, 16), SONDAM, 1); t.them(cau(14), '#c81e1e', 7, { p: [0, .25, 0], s: [.33, .09, .33] }); t.them(tien([[0, .28], [.2, .3], [.31, .42], [.34, .58], [.32, .62], [.28, .56], [.18, .4], [0, .36]], 24), DONG, 2); const g = new T.Group(); luoi(t, vat, g); g.position.set(CG[0], 0, CG[2]); trong.add(g); }
    const ripple = cung(2, u => u).map(() => { const g = new T.RingGeometry(.3, .34, 40), m = new T.MeshBasicMaterial({ color: '#ffd978', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }), r = new T.Mesh(g, m); r.rotation.x = -PI / 2; r.position.set(CG[0], CG[1] + .02, CG[2]); trong.add(r); rac.push(g, m); return r; });

    // ----- Lễ vật người đi lễ dâng lên: hoa sen, đĩa quả, oản bọc giấy ngũ sắc -----
    const leVat = [
        { o: [-.38, HY + .04, HZ + .12], ve: t => { t.them(tien([[0, 0], [.14, 0], [.2, .07], [.21, .09], [0, .08]], 16), '#e8e2d2', 1); for (const [x, z, k] of [[0, 0, 1.15], [-.1, .06, .8], [.1, .05, .85]]) { for (let j = 0; j < 8; j++) { const a = j / 8 * PI * 2; t.them(cau(8), j % 2 ? '#ff6f9e' : '#ffaac6', 7, { p: [x + Math.sin(a) * .045 * k, .15 * k, z + Math.cos(a) * .045 * k], s: [.035 * k, .09 * k, .018 * k], r: [Math.cos(a) * .6, a, 0] }); } t.them(cau(8), '#ffd23a', 7, { p: [x, .13 * k, z], s: [.032, .032, .032] }); } } },
        { o: [.38, HY + .04, HZ + .12], ve: t => { t.them(tien([[0, 0], [.08, 0], [.05, .05], [.22, .1], [.23, .12], [0, .11]], 16), DONG, 2); [[-.11, .02, '#f2a20c'], [.11, .01, '#3a9a30'], [0, -.09, '#f2c40c'], [0, .11, '#e8481a']].forEach(([x, z, c]) => t.them(cau(12), c, 7, { p: [x, .19, z], s: [.085, .082, .085] })); t.them(cau(12), '#f2a20c', 7, { p: [0, .31, 0], s: [.09, .088, .09] }); } },
        { o: [0, HY + .04, HZ + .3], ve: t => { t.them(tien([[0, 0], [.15, 0], [.18, .03], [0, .03]], 16), '#c81e1e', 1); const m = ['#d8241c', '#f2a20c', '#2e8a3a', '#f2d23a', '#d8508a']; for (let i = 0; i < 5; i++) t.them(tru(.11 - i * .017, .11 - (i + 1) * .017, .07, 16), m[i], 7, { p: [0, .03 + i * .07, 0] }); t.them(cau(8), VANG, 2, { p: [0, .41, 0], s: [.035, .045, .035] }); } }
    ].map(v => { const t = tho(); v.ve(t); const g = new T.Group(); luoi(t, vat, g); g.position.set(...v.o); g.visible = false; trong.add(g); return { g, o: v.o }; });
    // Lộc thầy trao: oản nhỏ kèm thẻ lời lành
    const loc = new T.Group(); { const t = tho(); ['#d8241c', '#f2a20c', '#2e8a3a', '#f2d23a', '#d8508a'].forEach((m, i) => t.them(tru(.15 - i * .022, .15 - (i + 1) * .022, .085, 16), m, 7, { p: [0, -.2 + i * .085, 0] })); t.them(cau(10), VANG, 2, { p: [0, .26, 0], s: [.045, .058, .045] }); t.them(hop(.1, .26, .012), '#fff0cf', 7, { p: [.17, -.04, .05], r: [0, 0, -.25] }); t.them(hop(.06, .18, .006), '#c81e1e', 1, { p: [.17, -.04, .06], r: [0, 0, -.25] }); luoi(t, vat, loc); loc.visible = false; trong.add(loc); }

    const haos = [];

    // ----- Quầng sáng quanh lửa, khói hương, bụi vàng, vệt trăng qua cửa sổ -----
    const NQ = ngon.length, qP = new Float32Array(NQ * 3), qS = new Float32Array(NQ), gQ = new T.BufferGeometry(); ngon.forEach((n, i) => qP.set([n.x, n.y + .04, n.z], i * 3)); gQ.setAttribute('position', new T.BufferAttribute(qP, 3)); gQ.setAttribute('co', new T.BufferAttribute(qS, 1));
    const cao = { value: 800 }, mQ = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao }, vertexShader: 'attribute float co;uniform float cao;varying float vA;void main(){vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;vA=clamp(co*4.,0.,1.);gl_PointSize=min(300.,co*cao/max(.5,-q.z));}', fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),2.6);gl_FragColor=vec4(vec3(1.,.55,.16)*a*.46*vA,1.);}' });
    const diemQ = new T.Points(gQ, mQ); diemQ.frustumCulled = false; diemQ.renderOrder = 4; trong.add(diemQ); rac.push(gQ, mQ);
    const NK = nhe ? 6 : 14, nguon = [...nhang, ...vong.map(([x, z]) => [x + .43, 4.3, z]), [LU[0] - .18, 1.6, LU[2]], [LU[0] + .02, 1.66, LU[2] + .1], [LU[0] + .2, 1.58, LU[2] - .08]], kP = new Float32Array(nguon.length * NK * 3), kF = new Float32Array(nguon.length * NK * 2), gK = new T.BufferGeometry();
    nguon.forEach((n, i) => { for (let j = 0; j < NK; j++) { kP.set(n, (i * NK + j) * 3); kF.set([j / NK + i * .137, (i * 7.3 + 1) % 6.28], (i * NK + j) * 2); } }); gK.setAttribute('position', new T.BufferAttribute(kP, 3)); gK.setAttribute('pha', new T.BufferAttribute(kF, 2));
    const mK = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { cao, uT, uSang: U.uSang }, vertexShader: 'attribute vec2 pha;uniform float cao,uT;varying float vA;void main(){float u=fract(uT*.085+pha.x);vec3 p=position;p.y+=u*1.7;p.x+=sin(u*7.+pha.y+uT*.5)*.17*u;p.z+=cos(u*5.+pha.y*2.)*.1*u;vA=smoothstep(0.,.08,u)*(1.-u)*(1.-u);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(220.,(.07+u*.42)*cao/max(.5,-q.z));}', fragmentShader: 'varying float vA;uniform float uSang;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.72,.60,.52)*(.55+.45*uSang),smoothstep(1.,0.,r)*vA*.30);}' });
    const diemK = new T.Points(gK, mK); diemK.frustumCulled = false; diemK.renderOrder = 5; trong.add(diemK); rac.push(gK, mK);
    const NB = nhe ? 70 : 240, bP = new Float32Array(NB * 3), bF = new Float32Array(NB), gB = new T.BufferGeometry(); { let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < NB; i++) { bP.set([(r() - .5) * 11, r() * 5.6, -2 - r() * 14], i * 3); bF[i] = r(); } } gB.setAttribute('position', new T.BufferAttribute(bP, 3)); gB.setAttribute('pha', new T.BufferAttribute(bF, 1));
    const mB = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao, uT, uSang: U.uSang, uLe: { value: 0 } }, vertexShader: 'attribute float pha;uniform float cao,uT,uLe;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uT*(.06+.08*pha)*(1.+uLe*2.),5.6);p.x+=sin(uT*.3+pha*40.)*.4;p.z+=cos(uT*.23+pha*31.)*.35;vA=(.35+.65*sin(uT*(1.+pha*2.)+pha*60.)*sin(uT*.7+pha*9.))*smoothstep(0.,.5,p.y);vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(40.,(.028+.03*pha+uLe*.03)*cao/max(.5,-q.z));}', fragmentShader: 'varying float vA;uniform float uSang,uLe;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.74,.34)*smoothstep(1.,0.,r)*max(0.,vA)*(.25+.35*uSang+uLe*.5),1.);}' });
    const diemB = new T.Points(gB, mB); diemB.frustumCulled = false; diemB.renderOrder = 6; trong.add(diemB); rac.push(gB, mB);
    const mT = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT }, vertexShader: 'varying vec2 u;varying float vD;void main(){u=uv;vec4 q=modelViewMatrix*vec4(position,1.);vD=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec2 u;varying float vD;uniform float uT;void main(){float a=sin(u.x*3.14159)*pow(u.y,1.4)*(.75+.25*sin(u.x*17.+uT*.25))*smoothstep(1.5,4.,vD);gl_FragColor=vec4(vec3(.24,.30,.55)*a*.17,1.);}' }); rac.push(mT);
    const trang = []; // vệt trăng, chỉ có ban đêm
    if (!nhe) for (const s of [-1, 1]) for (const z of [-4.6, -8.8]) { const t = tho(); t.them(dai([[-.85, 0], [.85, 0]], [[-1.25, -4.4], [1.25, -4.4]]), '#ffffff', 0); const o = luoi(t, mT); trang.push(o); o.position.set(s * 7.9, 3.5, z); o.rotation.set(0, -s * PI / 2, 0); o.rotateX(-.72); o.renderOrder = 3; }

    // ---------- Mỗi khung hình ----------
    let cu = 0, chuong = 9, guiChuong = 0, dotCu = 0;
    const api = {
        goc, cao,
        /** c: { cua 0..1, sang 0..1, le: [0..1]*3, tu: [x,y,z] chỗ lễ vật bay lên, mo: sư thầy gõ mõ, tam 0..1, chuong: số lần thỉnh, loc: 0..1, dep: đã bỏ dép, x,z: người đi lễ (toạ độ trong chùa) } */
        ve(c, t, dt, themLua, moi) {
            U.uTam.value += ((c.tam || 0) - U.uTam.value) * Math.min(1, dt * 2); mB.uniforms.uLe.value = U.uTam.value;
            const dich = .12 + .88 * (c.sang || 0); U.uSang.value += (dich - U.uSang.value) * Math.min(1, dt * 2.5);
            const mo = Math.min(1, Math.max(0, c.cua || 0)), em = mo * mo * (3 - 2 * mo); canhCua[0].rotation.y = em * 1.78; canhCua[1].rotation.y = -em * 1.78;
            dep.visible = !!c.dep; nenKhach.visible = !!c.nen;
            U.uNgay.value = c.ngayNgoai ? 1 : 0; troiNgay.visible = !!c.ngayNgoai; for (const o of cuaSo[0]) o.visible = !c.ngayNgoai; for (const o of cuaSo[1]) o.visible = !!c.ngayNgoai; for (const o of trang) o.visible = !c.ngayNgoai;
            trong.visible = (c.cua || 0) > 0 || (c.z || 0) < 0;
            // Đèn nến: đợt 0 cháy sẵn, các đợt sau theo tiến độ thắp
            const dot = Math.floor((c.sang || 0) * 8.01), ds = [];
            ngon.forEach((n, i) => {
                const chay = n.dot <= dot || (c.sang || 0) > .99, mo2 = !chay && (n.dot === 1 || n.dot === 3); const muc = chay ? 1 : mo2 ? .45 : 0; n.m = (n.m || 0) + (muc - (n.m || 0)) * Math.min(1, dt * 4);
                qS[i] = n.m * n.co * (2.5 + .18 * Math.sin(t * 9 + i * 2.7)); if (n.m > .05 && trong.visible) { themLua(n.x, n.y - .02, n.z + Z0, n.co * n.m * 1.05, 13 + i * 1.7); if (n.r) ds.push([n.x, n.y + .12, n.z + Z0, n.r * n.m * (1 + .02 * Math.sin(t * 11 + i))]); }
            });
            gQ.attributes.co.needsUpdate = true; if (dot > dotCu) { for (const n of ngon) if (n.dot > dotCu && n.dot <= dot) moi?.(n.x, n.y, n.z + Z0); } dotCu = dot;
            // Đèn lồng ngoài hiên và quầng sáng bàn Phật
            const cam = uCam.value; if (cam.z > Z0 - 1.5) ds.push([-2.6, 3.2, Z0 + 1.6, 4.6], [2.6, 3.2, Z0 + 1.6, 4.6]);   // đèn hiên chỉ tính khi máy còn ở ngoài cửa
            ds.push([0, 4.4, Z0 - 13.6, 5.2 + 1.6 * (c.sang || 0)], [0, 3.6, Z0 - 8.6, 4.4 + 3.2 * (c.sang || 0)], [0, 4.6, Z0 - 3.4, 6.5]);
            const p = [cam.x, 1.5, cam.z];   // máy yếu chỉ đủ vài đèn: ưu tiên đèn gần chỗ đang nhìn, để ban bên cũng có đèn soi mặt tượng
            ds.sort((a, b) => b[3] / (1 + Math.hypot(b[0] - p[0], b[2] - p[2]) * .18) - a[3] / (1 + Math.hypot(a[0] - p[0], a[2] - p[2]) * .18)); denU.fill(0); ds.slice(0, DEN).forEach((d, i) => denU.set(d, i * 4));
            for (const v of treo) { v.g.rotation.z = Math.sin(t * .9 + v.pha) * v.bien; v.g.rotation.x = Math.sin(t * .67 + v.pha * 2) * v.bien * .6; }
            // Sư thầy: gõ mõ đều, đầu gật nhẹ
            const nhip = c.mo ? (t * 1.55) % 1 : .5, go = c.mo ? (nhip < .14 ? nhip / .14 : Math.max(0, 1 - (nhip - .14) / .34)) : 0; dui.rotation.set(-.35 + go * .82, .34, 0); dauThay.rotation.x = .1 + (c.mo ? Math.sin(t * 1.55 * PI * 2 / 4) * .05 : 0);
            // Chuông gia trì: vòng sáng lan ra mỗi lần thỉnh
            if ((c.chuong || 0) !== guiChuong) { guiChuong = c.chuong || 0; chuong = 0; } chuong += dt; ripple.forEach((r, i) => { const u = (chuong - i * .22) / 1.5; r.material.opacity = u > 0 && u < 1 ? (1 - u) * .6 : 0; r.scale.setScalar(1 + Math.max(0, Math.min(1, u)) * 2.6); r.position.y = CG[1] + .04 + Math.max(0, u) * .25; });
            // Lễ vật bay lên hương án
            leVat.forEach((v, i) => { const u = c.le?.[i] || 0; v.g.visible = u > 0; if (!u) return; const e = 1 - Math.pow(1 - Math.min(1, u), 3), [ax, ay, az] = c.tu || [0, 1, -9]; v.g.position.set(ax + (v.o[0] - ax) * e, ay + (v.o[1] - ay) * e + Math.sin(e * PI) * .9, az + (v.o[2] - az) * e); v.g.rotation.y = (1 - e) * 5; v.g.scale.setScalar(1.15 + .25 * Math.sin(e * PI)); });
            { const u = c.loc || 0; loc.visible = u > 0 && u < 1; if (loc.visible) { const e = u * u * (3 - 2 * u), a = [thay.position.x - .4, 1.35, thay.position.z + .2], b = [c.x || 0, 1.5, (c.z || 0)]; loc.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e + Math.sin(e * PI) * 1.1, a[2] + (b[2] - a[2]) * e); loc.rotation.y = e * 6.283; loc.scale.setScalar(1.2 + .5 * Math.sin(e * PI)); } }
            haos.forEach((h, i) => { h.m.opacity = h.doduc * (.5 + .42 * U.uSang.value + .08 * Math.sin(t * 1.3 + i) + U.uTam.value * .1); h.o.rotation.z = i ? 0 : Math.sin(t * .11) * .12; h.o.scale.setScalar(1 + U.uTam.value * (i ? 0 : .08) + Math.sin(t * .8 + i) * .008); });
        },
        bo() { for (const x of rac) x.dispose(); }
    };
    return api;
}
