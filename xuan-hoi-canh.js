// Toàn cảnh hội chùa Keo: tam quan, hồ trước chùa, sân, chùa Hộ, hành lang, gác chuông, người xem, trò hội xuân và đám rước hội thu.
// Nguồn thứ tự đám rước, thuyền cò cốc, chèo cạn: dsvh.gov.vn/le-hoi-chua-keo-1348. Trò hội xuân: chuakeo.com.vn (lễ khai chỉ 2026).
// Dựng bằng mã, đặt xa làng và xa gian chùa; chỉ tải khi tới ngày hội hoặc khi người chơi bấm xem trước.
import * as T from './three.js?v=188';
import { tho, hop, tien, tru, cau, ong, cung } from './xuan-chua.js?v=hoi2';

export const ZH = -600;
const PI = Math.PI;

const chung = `uniform vec3 uCam;uniform float uT,uDem;varying vec3 vW,vN;
vec3 chanTroi(){return mix(vec3(.62,.74,.86),vec3(.012,.017,.045),uDem);}
vec3 suong(vec3 c,vec3 W){float d=max(0.,length(W-uCam)-30.);return mix(c,chanTroi(),1.-exp(-d*d*.00006));}
vec3 denLong(vec3 W,vec3 N){vec3 a=vec3(0.);for(int i=0;i<6;i++){vec3 L=vec3(i<2?0.:i<4?-6.:6.,2.6,${ZH}.+(i<2?float(i)*13.-9.:(i==2||i==4)?-3.:12.));vec3 v=L-W;float q=dot(v,v);a+=vec3(1.,.55,.2)*(max(dot(N,v/sqrt(q+.01)),0.)*.8+.2)*(5./(3.+q*.35));}return a;}`;
const vs = `attribute vec4 aC;varying vec3 vC,vW,vN;varying float vK;uniform float uT;
void main(){vK=aC.a;vC=pow(aC.rgb/255.,vec3(2.2));vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
if(vK>6.5&&vK<7.5){w.x+=sin(uT*2.1+w.x*1.7+w.y*2.3)*.06;w.z+=cos(uT*1.7+w.x*2.1+w.y)*.09;}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
// k: 0 mờ, 1 bóng, 2 vàng, 3 tự sáng, 5 mái ngói, 7 vải và lá bay
const fs = `${chung}varying vec3 vC;varying float vK;
void main(){float k=floor(vK+.5);vec3 c=vC,N=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)N=-N;
if(k==5.){float r=abs(fract(vW.x*3.6)-.5),h=abs(fract(vW.y*5.5)-.5);float xa=smoothstep(70.,20.,length(uCam-vW));c*=1.+xa*(.28*smoothstep(.2,.5,r)-.22*smoothstep(.32,.5,h)-.08);}
vec3 S=normalize(vec3(.45,.75,.5));float nang=max(dot(N,S),0.),tr=N.y*.5+.5,bong=mix(.62,1.,smoothstep(-.1,1.1,vW.y));
vec3 ngay=c*(mix(vec3(.34,.27,.22),vec3(.52,.60,.76),tr)+vec3(1.,.86,.62)*nang*.95)*bong;
vec3 dem=c*(vec3(.045,.055,.120)+vec3(.09,.11,.20)*max(dot(N,normalize(vec3(-.5,.7,.3))),0.)+denLong(vW,N)*.9)*bong;
vec3 o=mix(ngay,dem,uDem);
if(k==1.||k==2.){float s=pow(max(dot(N,normalize(S+V)),0.),k==2.?20.:44.);o+=vec3(1.,.82,.45)*s*(k==2.?.55:.18)*(1.-uDem*.6);if(k==2.)o+=c*.12;}
if(k==3.)o=c*(1.1+.25*uDem+.06*sin(uT*7.+vW.x*4.));
gl_FragColor=vec4(suong(o,vW),1.);
#include <colorspace_fragment>
}`;
const nuocFS = `${chung}
void main(){vec2 p=vW.xz;vec3 V=normalize(uCam-vW);
float a=sin(p.x*2.3+uT*1.1)+sin(p.y*3.1-uT*.8+p.x)+sin((p.x+p.y)*1.4+uT*.6);vec3 N=normalize(vec3(cos(p.x*2.3+uT*1.1)*.05+cos((p.x+p.y)*1.4+uT*.6)*.04,1.,cos(p.y*3.1-uT*.8+p.x)*.06));
float fr=pow(1.-max(dot(N,V),0.),3.);vec3 ngay=mix(vec3(.030,.130,.125),vec3(.38,.56,.72),fr*.85+.06)+vec3(.05,.07,.06)*max(0.,a-1.2);
vec3 R=reflect(-V,N);float trang=pow(max(dot(R,normalize(vec3(-.30,.20,-.93))),0.),90.);vec3 dem=mix(vec3(.004,.012,.030),vec3(.02,.035,.085),fr)+vec3(.9,.85,.6)*trang*.8+vec3(1.,.5,.15)*pow(max(0.,sin(p.x*1.05)*sin(p.y*.9+uT*.4)),8.)*(.10+.08*max(0.,a));
gl_FragColor=vec4(suong(mix(ngay,dem,uDem),vW),1.);
#include <colorspace_fragment>
}`;
const troiFS = `varying vec3 p;uniform float uDem,uT;
float nh(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
float on(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(nh(i),nh(i+vec2(1,0)),f.x),mix(nh(i+vec2(0,1)),nh(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(p);float y=max(d.y,0.);vec2 u=d.xz/(y+.22);
vec3 ngay=mix(vec3(.62,.74,.86),vec3(.13,.33,.72),smoothstep(0.,.5,y));float m=on(u*1.7+uT*.01)*.65+on(u*4.3)*.35;ngay=mix(ngay,vec3(.93,.94,.95),smoothstep(.52,.8,m)*smoothstep(.01,.12,y)*.85);
vec3 dem=mix(vec3(.012,.017,.045),vec3(.003,.005,.020),smoothstep(0.,.5,y));
vec2 g=vec2(atan(d.x,d.z)*55.,d.y*80.),i=floor(g),f=fract(g)-.5;dem+=vec3(.8,.85,1.)*step(.975,nh(i))*smoothstep(.16,0.,length(f))*smoothstep(.03,.15,y);
vec3 mt=normalize(vec3(-.17,.105,-.98));float a=distance(d,mt);dem+=vec3(1.,.93,.68)*smoothstep(.034,.030,a)*(.92-.18*smoothstep(.45,.75,on(d.xy*160.)))+vec3(.35,.33,.28)*exp(-a*a*260.)*.5;
gl_FragColor=vec4(mix(ngay,dem,uDem),1.);
#include <colorspace_fragment>
}`;

// ---------- Mái đao cong: bốn mái, góc mái vểnh ----------
function mai(t, x, y, z, w, d, cao, mau = '#7a3320', song = .62) {
    const R = w * song, n = 10, m = 5;
    const mat = (f) => { const p = [], nn = [], i = []; for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) p.push(...f(k / n * 2 - 1, j / m)); const o = n + 1; for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = j * o + k; i.push(a, a + 1, a + o + 1, a, a + o + 1, a + o); }
        const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const q = (a, b) => A.set(p[(b * o + a) * 3], p[(b * o + a) * 3 + 1], p[(b * o + a) * 3 + 2]).clone(); const u = q(Math.min(n, k + 1), j).sub(q(Math.max(0, k - 1), j)), v = q(k, Math.min(m, j + 1)).sub(q(k, Math.max(0, j - 1))); C.crossVectors(u, v).normalize(); if (C.y < 0) C.negate(); nn.push(C.x, C.y, C.z); } return { p, n: nn, i }; };
    const len = (u, v) => y + cao * Math.pow(v, 1.6) + .34 * Math.pow(Math.abs(u), 4) * (1 - v);
    for (const s of [1, -1]) {
        t.them(mat((u, v) => [x + u * (w / 2 + (R / 2 - w / 2) * v), len(u, v), z + s * d / 2 * (1 - v)]), mau, 5);
        t.them(mat((u, v) => [x + s * (w / 2 + (R / 2 - w / 2) * v), len(u, v), z + u * d / 2 * (1 - v)]), mau, 5);
        t.them(ong(cung(14, a => { const u = a * 2 - 1; return [x + u * w / 2, len(u, 0) - .03, z + s * d / 2]; }), .055, 5), '#3a1a10', 0);
        for (const sx of [1, -1]) { t.them(ong(cung(8, v => [x + sx * (w / 2 + (R / 2 - w / 2) * v), len(1, v) + .05, z + s * d / 2 * (1 - v)]), .075, 5), '#c9b9a0', 0);
            const yg = len(1, 0); t.them(ong([[x + sx * w / 2, yg, z + s * d / 2], [x + sx * (w / 2 + .3), yg + .16, z + s * (d / 2 + .16)], [x + sx * (w / 2 + .36), yg + .46, z + s * (d / 2 + .1)], [x + sx * (w / 2 + .22), yg + .58, z + s * d / 2]], a => .085 - .055 * a, 5), '#3a1a10', 0); }
    }
    t.them(hop(R + .1, .2, .16), '#8a4a30', 0, { p: [x, y + cao + .05, z] });
    for (const sx of [1, -1]) t.them(ong([[x + sx * R / 2, y + cao + .05, z], [x + sx * (R / 2 + .24), y + cao + .28, z], [x + sx * (R / 2 + .08), y + cao + .5, z]], a => .09 - .04 * a, 5), '#3a1a10', 0);
}

// ---------- Người (bản nhẹ, dùng cho người xem và đám rước) ----------
const DA = '#d49a74';
/** Một người đứng tại (x,y,z) quay mặt theo h. mu: 'non' | 'khan' | ''; tay: 'xuoi' | 'truoc' | 'gio' */
function nguoi(t, x, y, z, h, { ao = '#7a3a2a', quan = '#2a2220', mu = 'khan', mauMu = '#1c1412', cao = 1, tay = 'xuoi', dai = '' } = {}) {
    const c = Math.cos(h), s = Math.sin(h), P = (lx, ly, lz) => [x + (lx * c + lz * s) * cao, y + ly * cao, z + (-lx * s + lz * c) * cao], K = [cao, cao, cao];
    for (const d of [-.085, .085]) t.them(ong([P(d, 0, 0), P(d, .42, 0)], .062 * cao, 4), quan, 0);
    t.them(tien([[0, .34], [.23, .35], [.2, .58], [.17, .86], [.09, .97], [0, .99]], 7), ao, 0, { p: [x, y, z], s: K });
    if (dai) t.them(tien([[.2, .6], [.195, .68]], 7), dai, 0, { p: [x, y, z], s: K });
    t.them(cau(6), DA, 0, { p: P(0, 1.1, 0), s: [.12 * cao, .13 * cao, .12 * cao] });
    t.them(cau(6), '#1c1412', 0, { p: P(0, 1.15, -.025), s: [.128 * cao, .11 * cao, .128 * cao] });
    if (mu === 'non') t.them(tien([[.29, 1.17], [.14, 1.29], [0, 1.36]], 9), '#e4cd92', 0, { p: [x, y, z], s: K });
    else if (mu === 'khan') t.them(tien([[.125, 1.16], [.135, 1.21], [.09, 1.25], [0, 1.25]], 7), mauMu, 0, { p: [x, y, z], s: K });
    const dich = tay === 'gio' ? [.27, 1.25, .1] : tay === 'truoc' ? [.1, .72, .27] : [.25, .5, .03];
    for (const d of [-1, 1]) t.them(ong([P(d * .15, .86, 0), P(d * (tay === 'xuoi' ? .23 : .24), tay === 'gio' ? 1.02 : .68, .04), P(d * dich[0], dich[1], dich[2])], .045 * cao, 4), ao, 0);
}
/** Cờ hội ngũ sắc trên cán. */
function coHoi(t, x, z, h = 2.9, i = 0) {
    const NGU = ['#d8241c', '#1f8a3a', '#f2b80c', '#2456c8', '#f4ead0'], a = NGU[i % 5], b = NGU[(i + 2) % 5];
    t.them(ong([[x, 0, z], [x, h, z]], .035, 4), '#6a4020', 0); t.them(cau(6), '#f0c050', 2, { p: [x, h + .08, z], s: [.07, .1, .07] });
    t.them(hop(.72, .72, .02), b, 7, { p: [x + .4, h - .4, z] }); t.them(hop(.44, .44, .03), a, 7, { p: [x + .4, h - .4, z] });
    for (let k = 0; k < 4; k++) t.them(hop(.07, .16, .015), '#f2a012', 7, { p: [x + .12 + k * .19, h - .84, z] });
}

export function dungHoi(uCam, uT, { nhe = false } = {}) {
    const goc = new T.Group(); goc.position.z = ZH; goc.visible = false; const rac = [];
    const U = { uCam, uT, uDem: { value: 0 } };
    const vat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: fs, uniforms: U }); rac.push(vat);
    const luoi = (t, cha = goc, m = vat) => { const g = t.xong(), o = new T.Mesh(g, m); o.frustumCulled = false; cha.add(o); rac.push(g); return o; };
    const nhom = (ve, cha = goc) => { const g = new T.Group(), t = tho(); ve(t); luoi(t, g); cha.add(g); return g; };
    let hat = 7; const r = () => (hat = (hat * 16807) % 2147483647) / 2147483647, chon = a => a[Math.floor(r() * a.length)];
    const AO = ['#8a2a1c', '#5a2a6a', '#1e4a7a', '#2a6a4a', '#b06a14', '#6a3a1a', '#a8304a', '#2a2a3a', '#c89a2a', '#e8e0cc'];

    // ----- Trời, đất, hồ -----
    { const g = new T.SphereGeometry(170, 32, 16), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uDem: U.uDem, uT }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: troiFS }), o = new T.Mesh(g, m); o.renderOrder = -1; o.frustumCulled = false; goc.add(o); rac.push(g, m); }
    const dat = tho(); const P = (w, d, x, y, z, c, k = 0) => dat.them(hop(w, .1, d), c, k, { p: [x, y - .05, z] });
    // đất vườn quanh chùa (chừa lòng hồ: x -6.8..6.8, z 7..17.4)
    P(90, 47, 0, -.03, -16.5, '#5c7a3a'); P(38.2, 10.4, -25.9, -.03, 12.2, '#5c7a3a'); P(38.2, 10.4, 25.9, -.03, 12.2, '#5c7a3a'); P(90, 22, 0, -.03, 28.4, '#5c7a3a');
    P(17, 14.6, 0, 0, -2.6, '#a4583a'); for (let i = 0; i < 17; i++) for (let j = 0; j < 14; j++) if ((i + j) % 2) P(.96, .96, -8 + i, .006, -9.4 + j, chon(['#ad6040', '#984f34', '#b06846']));
    P(2.4, 17, 0, .012, -1.4, '#8a8078'); // đường lát giữa sân
    for (const s of [-1, 1]) { P(3.6, 14, s * 8.6, .008, 12.4, '#9a8a72'); P(17, 2.2, 0, .01, s < 0 ? 5.9 : 18.5, '#9a8a72'); }
    // kè đá quanh hồ
    for (const [w, d, x, z] of [[14.2, .45, 0, 7], [14.2, .45, 0, 17.4], [.45, 10.4, -6.9, 12.2], [.45, 10.4, 6.9, 12.2]]) dat.them(hop(w, .34, d), '#8a8a86', 0, { p: [x, .06, z] });
    luoi(dat);
    { const g = new T.PlaneGeometry(13.6, 10.2); g.rotateX(-PI / 2); const m = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW,vN;void main(){vN=vec3(0.,1.,0.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: nuocFS }), o = new T.Mesh(g, m); o.position.set(0, .04, 12.2); goc.add(o); rac.push(g, m); }

    // ----- Kiến trúc: tam quan ngoại, tam quan nội, chùa Hộ, các toà sau, gác chuông, hành lang -----
    const nha = tho();
    const cot = (x, z, h, rr = .16, c = '#5a2c18') => { nha.them(tru(rr + .07, rr + .05, .14, 8), '#a8a49a', 0, { p: [x, 0, z] }); nha.them(tru(rr, rr * .92, h, 8), c, 1, { p: [x, .1, z] }); };
    // tam quan ngoại
    for (const x of [-2.4, -.9, .9, 2.4]) cot(x, 20.6, 2.3, .15); nha.them(hop(5.4, .24, .4), '#5a2c18', 1, { p: [0, 2.45, 20.6] }); mai(nha, 0, 2.6, 20.6, 6.4, 2.2, .95);
    // tam quan nội: ba gian, cửa gỗ chạm mở
    for (const x of [-3.9, -1.5, 1.5, 3.9]) for (const z of [4.1, 5.1]) cot(x, z, 1.85, .15);
    nha.them(hop(8.4, .2, 1.3), '#4a2412', 1, { p: [0, 2.0, 4.6] }); for (const s of [-1, 1]) { nha.them(hop(.1, 1.6, 1.15), '#6a3018', 1, { p: [s * 1.38, .95, 5.55], r: [0, s * .35, 0] }); nha.them(hop(.12, .7, .6), '#c08a30', 2, { p: [s * 1.36, 1.15, 5.55], r: [0, s * .35, 0] }); for (const d of [2.1, 3.3]) nha.them(hop(.8, 1.25, .12), '#5a2a16', 1, { p: [s * d, .85, 4.6] }); }
    mai(nha, 0, 2.12, 4.6, 8.8, 2.2, .82); nha.them(hop(1.5, .36, .08), '#7a1a10', 1, { p: [0, 1.82, 5.28] }); nha.them(hop(1.3, .22, .1), '#f0b848', 2, { p: [0, 1.82, 5.3] });
    // chùa Hộ bảy gian
    nha.them(hop(16.2, .42, 3.8), '#8a8a86', 0, { p: [0, .21, -11.6] }); for (let i = 0; i < 3; i++) nha.them(hop(4.4, .14, .36), '#9a9a94', 0, { p: [0, .07 + i * .14, -9.2 - i * .3] });
    for (let i = 0; i <= 7; i++) { const x = -7.4 + i * 14.8 / 7; cot(x, -10.3, 2.9, .19); }
    nha.them(hop(15.2, 2.6, .3), '#3a1a10', 0, { p: [0, 1.72, -12.2] }); for (let i = 0; i < 7; i++) { const x = -7.4 + (i + .5) * 14.8 / 7; for (const s of [-1, 1]) { nha.them(hop(.82, 2.1, .1), i === 3 || i === 2 || i === 4 ? '#8a2418' : '#6a3018', 1, { p: [x + s * .45, 1.5, -12.02] }); nha.them(cau(6), '#f0b448', 2, { p: [x + s * .14, 1.5, -11.94], s: [.08, .08, .04] }); } nha.them(hop(1.9, .16, .1), '#c08a30', 2, { p: [x, 2.68, -12.0] }); }
    nha.them(hop(15.6, .26, .3), '#5a2c18', 1, { p: [0, 3.06, -10.3] }); mai(nha, 0, 3.15, -11.5, 17.2, 5.2, 2.2, '#743020', .72);
    // ống muống, tam bảo, đền Thánh: lớp mái nối phía sau
    for (const [w, z, h, d] of [[9, -15.6, 3.5, 3.6], [12.4, -19.4, 3.9, 4.2], [10.4, -24, 3.6, 4.4]]) { nha.them(hop(w - 1.6, h, d - 1.4), '#4a2416', 0, { p: [0, h / 2, z] }); for (let i = 0; i <= 5; i++) cot(-(w - 1.4) / 2 + i * (w - 1.4) / 5, z + d / 2 - .55, h, .14); mai(nha, 0, h, z, w, d, 1.7, '#6c2c1e', .68); }
    // gác chuông ba tầng mái trên bệ đá
    nha.them(hop(6.4, .7, 5.4), '#8a8a86', 0, { p: [0, .35, -30] }); nha.them(hop(5.8, .16, 4.8), '#a4a49c', 0, { p: [0, .78, -30] });
    { let y = .85; for (const [b, h, w] of [[2.1, 3.1, 6.6], [1.6, 2.3, 5.4], [1.15, 2.0, 4.4]]) { for (const x of [-b, -b / 3, b / 3, b]) for (const z of [-b * .75, b * .75]) nha.them(ong([[x, y, -30 + z], [x, y + h, -30 + z]], .15, 6), '#6a341c', 1);
        for (const yy of [y + .5, y + h - .55]) for (const z of [-b * .75, b * .75]) nha.them(ong([[-b - .15, yy, -30 + z], [b + .15, yy, -30 + z]], .06, 4), '#6a341c', 1);
        mai(nha, 0, y + h - .15, -30, w, w * .8, 1.05, '#7a3320', .52); y += h + .55; }
        nha.them(tien([[.5, 4.75], [.46, 5.25], [.3, 5.75], [.1, 5.9], [0, 5.92]], 14), '#8a6a2a', 2, { p: [0, -.25, -30 + 1.25] }); nha.them(hop(1.1, .62, .14), '#6a7068', 0, { p: [0, 2.5, -28.55] }); }
    // hành lang hai bên
    for (const sx of [-1, 1]) { for (let i = 0; i < 12; i++) { const z = 2.6 - i * 2.55; cot(sx * 10.1, z, 2.1, .12); cot(sx * 11.7, z, 2.1, .12); } nha.them(hop(.24, 2.1, 28.4), '#b8956a', 0, { p: [sx * 11.85, 1.05, -11.4] });
        const g = nhom(t => mai(t, 0, 2.15, 0, 29.4, 2.8, .95, '#6c2c1e', .93)); g.position.set(sx * 11, 0, -11.4); g.rotation.y = PI / 2; }
    // cau, đa, đào quanh chùa
    const cayCau = (x, z, h) => { nha.them(ong([[x, 0, z], [x + .08, h * .5, z], [x + .02, h, z]], .09, 6), '#9a9484', 0); nha.them(ong([[x + .02, h, z], [x + .02, h + .5, z]], .11, 6), '#5a8a3a', 0); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; nha.them(ong([[x, h + .45, z], [x + Math.cos(a) * .55, h + .85, z + Math.sin(a) * .55], [x + Math.cos(a) * 1.25, h + .35, z + Math.sin(a) * 1.25]], u => .11 - .09 * u, 4), '#3e7a2c', 7); } };
    for (const s of [-1, 1]) { cayCau(s * 8.6, -8.6, 5.2); cayCau(s * 9.2, 2.4, 4.4); }
    const cayTan = (x, z, to, mauLa) => { nha.them(ong([[x, 0, z], [x + .2, to * 1.1, z]], to * .22, 6), '#5a3a22', 0); for (let i = 0; i < (nhe ? 7 : 12); i++) { const a = r() * PI * 2, d = r() * to * .9; nha.them(cau(8), chon(mauLa), 7, { p: [x + Math.cos(a) * d, to * (1.35 + r() * .8), z + Math.sin(a) * d], s: [to * (.45 + r() * .3), to * (.34 + r() * .2), to * (.45 + r() * .3)] }); } };
    for (const s of [-1, 1]) { for (const [z, to] of [[22, 2], [11, 1.5], [-1, 1.8], [-16, 2.4], [-28, 2.8], [-37, 2.6]]) cayTan(s * (14.5 + r() * 2), z, to, ['#2e5a26', '#3e6e2c', '#4e7e30']); }
    for (let i = 0; i < 9; i++) cayTan(-24 + i * 6 + r() * 2, -41 - r() * 5, 2.6, ['#33602a', '#466f34', '#547a3c']);
    // cờ hội dọc bờ hồ và mép sân
    let iCo = 0; for (const s of [-1, 1]) { for (const z of [6.4, 10, 13.8, 17.6]) coHoi(nha, s * 10.3, z, 3.1, iCo++); for (const z of [-7.4, -3.6, .2]) coHoi(nha, s * 7.9, z, 3.3, iCo++); }
    for (const x of [-4.4, 4.4]) coHoi(nha, x, -9.5, 3.8, iCo++);
    // dây đèn lồng ngang sân
    for (const z of [-8.9, -2.2]) { nha.them(ong(cung(20, u => [-8 + u * 16, 3.6 - Math.sin(u * PI) * .5, z]), .012, 3), '#3a1a10', 0); for (let i = 1; i < 12; i++) { const u = i / 12; nha.them(cau(8), '#ff4a1c', 3, { p: [-8 + u * 16, 3.38 - Math.sin(u * PI) * .5, z], s: [.17, .2, .17] }); nha.them(tru(.07, .07, .05, 6), '#f0b448', 2, { p: [-8 + u * 16, 3.15 - Math.sin(u * PI) * .5, z] }); } }
    // lư hương lớn trước chùa Hộ
    nha.them(hop(1.5, .42, 1.2), '#8a8a86', 0, { p: [0, .21, -7.9] }); nha.them(tien([[0, .42], [.3, .44], [.56, .72], [.56, 1.02], [.42, 1.16], [.5, 1.24], [.5, 1.28], [0, 1.24]], 14), '#8a6a2a', 2, { p: [0, 0, -7.9] });
    for (let i = 0; i < 14; i++) nha.them(ong([[(r() - .5) * .6, 1.22, -7.9 + (r() - .5) * .5], [(r() - .5) * .7, 1.75, -7.9 + (r() - .5) * .6]], .012, 3), '#b8341a', 0);
    luoi(nha);

    // ----- Người xem đứng vòng quanh sân và hai bờ hồ (bốn đám nhún lệch nhịp) -----
    const xem = [0, 1, 2, 3].map(() => tho());
    const dung_ = (x, z, h) => nguoi(chon(xem), x, 0, z, h, { ao: chon(AO), mu: r() < .45 ? 'non' : r() < .6 ? 'khan' : '', mauMu: chon(['#1c1412', '#8a1a12']), cao: .82 + r() * .3, tay: r() < .12 ? 'gio' : r() < .25 ? 'truoc' : 'xuoi' });
    const thua = nhe ? 1.75 : 1;
    for (const s of [-1, 1]) {
        for (let z = -7.6; z < 2.4; z += .62 * thua) for (const x of [6.4, 7.3]) dung_(s * (x + (r() - .5) * .5), z + (r() - .5) * .4, -s * PI / 2 + (r() - .5) * .7);
        for (let z = 7.4; z < 17.4; z += .7 * thua) for (const x of [9.75, 10.8]) if (r() < .85) dung_(s * (x + (r() - .5) * .5), z + (r() - .5) * .4, -s * PI / 2 + (r() - .5) * .8);
        for (let x = 2.4; x < 7.6; x += .8 * thua) dung_(s * x, 19.3 + (r() - .5) * .5, PI + (r() - .5) * .6);
        for (let x = 3.6; x < 8.6; x += .7 * thua) dung_(s * x, -8.9 + (r() - .5) * .35, (r() - .5) * .5);
    }
    const dam = xem.map(t => { const g = new T.Group(); luoi(t, g); goc.add(g); return g; });

    // ----- Hội xuân -----
    const xuan = new T.Group(); goc.add(xuan);
    const BEP = [-3.4, 0, 1.3];
    const vit = [], boi = [];
    {
        const t = tho();
        // ba đội kéo lửa nấu cơm, đội đầu là đội của người chơi
        for (const [i, [bx, bz]] of [[BEP[0], BEP[2]], [-4.7, -1.4], [-4.7, -4.4]].entries()) {
            for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + .5; t.them(cau(8), '#8a5a3a', 0, { p: [bx + Math.cos(a) * .34, .15, bz + Math.sin(a) * .34], s: [.16, .22, .16] }); }
            t.them(tien([[0, .28], [.22, .3], [.36, .46], [.36, .62], [.2, .74], [.24, .8], [0, .86]], 12), '#5a2a1a', 1, { p: [bx, 0, bz] });
            const tx = bx + (i ? -.95 : .55), tz = bz + (i ? .2 : .4); t.them(hop(.85, .09, .15), '#e0bc60', 0, { p: [tx, .06, tz] }); t.them(ong([[tx - .33, .14, tz], [tx, .4, tz], [tx + .33, .14, tz]], .03, 4), '#e0bc60', 0); t.them(ong([[tx, .1, tz], [tx, .6, tz]], .035, 5), '#e0bc60', 0);
            if (i) { nguoi(t, bx - .95, -.16, bz + .65, PI - .4, { ao: '#b8241c', mu: 'khan', mauMu: '#f2b80c', tay: 'truoc', cao: .92 }); nguoi(t, bx + .7, -.16, bz - .35, -1, { ao: '#b8241c', mu: 'khan', mauMu: '#f2b80c', tay: 'truoc', cao: .92 }); t.them(cau(6), '#ffb040', 3, { p: [bx, .14, bz + .12], s: [.13, .17, .13] }); }
        }
        // bàn cờ bỏi giữa sân bên phải: quân là tấm biển cắm đứng, hai người cầm quân
        const qx = 4.1, qz = -3.6; t.them(hop(3.6, .05, 3.9), '#d8b878', 0, { p: [qx, .03, qz] });
        for (let i = 0; i < 9; i++) t.them(hop(.035, .02, 3.4), '#5a3418', 0, { p: [qx - 1.52 + i * .38, .065, qz] }); for (let i = 0; i < 10; i++) t.them(hop(3.05, .02, .035), '#5a3418', 0, { p: [qx, .065, qz - 1.7 + i * .378] });
        for (const [hang, mau] of [[0, '#c81e1e'], [2, '#c81e1e'], [3, '#c81e1e'], [6, '#1a1a22'], [7, '#1a1a22'], [9, '#1a1a22']]) for (let i = hang === 2 || hang === 7 ? 1 : 0; i < 9; i += hang === 3 || hang === 6 ? 2 : hang === 2 || hang === 7 ? 6 : 2) { const x = qx - 1.52 + i * .38, z = qz - 1.7 + hang * .378; t.them(ong([[x, 0, z], [x, .42, z]], .018, 3), '#8a6a30', 0); t.them(hop(.22, .24, .04), '#f4ead0', 0, { p: [x, .54, z] }); t.them(hop(.13, .15, .05), mau, 0, { p: [x, .54, z] }); }
        nguoi(t, qx - .6, 0, qz + 2.3, PI, { ao: '#1e4a7a', mu: 'khan', tay: 'truoc' }); nguoi(t, qx + .6, 0, qz - 2.35, 0, { ao: '#6a3a1a', mu: 'khan', tay: 'truoc' });
        // cầu ngô: thân tre vươn ra mặt hồ, đầu cầu treo cờ thưởng
        t.them(ong([[6.9, .3, 9.2], [4.6, .72, 9.2], [2.3, .95, 9.2]], .1, 8), '#c8aa58', 1); for (const x of [6.7, 4.5]) for (const d of [-.3, .3]) t.them(ong([[x, 0, 9.2 + d], [x, x > 5 ? .34 : .72, 9.2]], .045, 4), '#8a6a30', 0);
        t.them(ong([[2.3, .9, 9.2], [2.3, 2.1, 9.2]], .025, 4), '#c8a050', 0); t.them(hop(.46, .32, .02), '#d8241c', 7, { p: [2.55, 1.92, 9.2] });
        // trọng tài đánh trống ở bờ hồ
        t.them(tien([[0, .5], [.34, .52], [.44, .82], [.34, 1.12], [0, 1.14]], 12), '#a8241a', 1, { p: [-8.3, 0, 7.6] }); nguoi(t, -8.9, 0, 7.6, PI / 2, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' });
        luoi(t, xuan);
    }
    const leoCau = nhom(t => nguoi(t, 0, 0, 0, -PI / 2, { ao: '#e8980c', quan: '#6a2a1a', mu: 'khan', mauMu: '#c81e1e', tay: 'gio', cao: .85 }), xuan);
    for (let i = 0; i < 6; i++) vit.push(nhom(t => { t.them(cau(8), '#f4ead8', 0, { p: [0, .16, 0], s: [.17, .14, .24] }); t.them(cau(8), '#f4ead8', 0, { p: [0, .34, .2], s: [.09, .09, .09] }); t.them(cau(6), '#f29a1c', 0, { p: [0, .33, .3], s: [.04, .025, .07] }); t.them(ong([[0, .18, .12], [0, .33, .2]], .05, 4), '#f4ead8', 0); }, xuan));
    for (let i = 0; i < 3; i++) boi.push(nhom(t => nguoi(t, 0, -.72, 0, 0, { ao: chon(['#b06a14', '#2a6a4a', '#a8304a']), mu: 'khan', mauMu: '#c81e1e', tay: 'truoc' }), xuan));

    // ----- Hội thu: đám rước theo thứ tự Cục Di sản liệt kê, đi vòng ra mạn Đông hồ rồi về mạn Tây -----
    const thu = new T.Group(); goc.add(thu);
    const DUONG = [[0, -6.6], [2.3, -3], [2.2, 2.6], [0, 5.9], [8.4, 6.4], [8.4, 18], [0, 19], [-8.4, 18], [-8.4, 6.4], [0, 5.9], [-2.2, 2.6], [-2.3, -3]];
    const doan = DUONG.map((a, i) => { const b = DUONG[(i + 1) % DUONG.length]; return { a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; }), DAI = doan.reduce((s, d) => s + d.l, 0);
    const tren = s => { s = ((s % DAI) + DAI) % DAI; for (const d of doan) { if (s <= d.l) { const u = s / d.l; return [d.a[0] + (d.b[0] - d.a[0]) * u, d.a[1] + (d.b[1] - d.a[1]) * u]; } s -= d.l; } return DUONG[0]; };
    const hang = []; let lui = 0;
    const them = (dai, ve) => { const g = nhom(ve, thu); hang.push({ g, s: lui + dai / 2 }); lui += dai; };
    const doi = (o, cach = .42, n = 2) => t => { for (let i = 0; i < n; i++) nguoi(t, (i - (n - 1) / 2) * cach * 2, 0, 0, 0, o); };
    // khiêng: hai đòn dọc, trai làng hai bên
    const khieng = (t, dai, n) => { for (const x of [-.42, .42]) t.them(ong([[x, .92, -dai / 2], [x, .92, dai / 2]], .05, 6), '#8f150f', 1); for (let i = 0; i < n; i++) for (const x of [-.66, .66]) nguoi(t, x, 0, -dai / 2 + .22 + i * (dai - .44) / Math.max(1, n - 1), 0, { ao: '#b8241c', quan: '#c8a878', mauMu: '#f2b80c', tay: 'truoc', cao: .9 }); };
    for (let i = 0; i < 2; i++) them(.95, doi({ ao: '#6a4426', mu: 'khan', mauMu: '#5a3418', tay: 'truoc', cao: .9 }));                       // đội tập phúc, áo nâu
    for (let i = 0; i < 2; i++) them(1.0, t => { for (const x of [-.45, .45]) { nguoi(t, x, 0, 0, 0, { ao: '#1e4a7a', mu: 'khan', mauMu: '#c81e1e', cao: .74, tay: 'truoc' }); coHoi(t, x, .18, 2.2, i * 2 + (x > 0 ? 1 : 0)); } }); // mục đồng cầm cờ thần
    them(1.8, t => { for (const [x, mau] of [[-.52, '#a8281c'], [.52, '#ece6da']]) { const E = (rx, ry, rz, px, y, z, c = mau, k = 1) => t.them(cau(8), c, k, { p: [x + px, y, z], s: [rx, ry, rz] }); t.them(hop(.5, .1, 1.2), '#6a3a1a', 1, { p: [x, .22, 0] }); for (const dx of [-.27, .27]) for (const z of [-.44, .44]) t.them(tru(.14, .14, .06, 8), '#4a2412', 1, { p: [x + dx - .03, .14, z], r: [0, 0, PI / 2] });
        E(.22, .25, .48, 0, .98, -.05); for (const dx of [-.13, .13]) for (const z of [-.32, .27]) t.them(ong([[x + dx, .27, z], [x + dx, .86, z]], .06, 4), mau, 1); t.them(ong([[x, 1.05, .27], [x, 1.4, .47], [x, 1.58, .5]], u => .16 - .06 * u, 6), mau, 1); E(.1, .12, .21, 0, 1.62, .6); E(.05, .34, .06, 0, 1.5, .36, '#2a1a12', 0); E(.25, .09, .22, 0, 1.2, -.05, '#f0b448', 2); t.them(hop(.5, .3, .32), '#c81e1e', 0, { p: [x, 1.02, -.05] }); } }); // ngựa hồng, ngựa bạch
    them(1.7, t => { t.them(hop(1.0, .14, 1.3), '#7a1a10', 1, { p: [0, .45, 0] }); for (const x of [-.56, .56]) t.them(tru(.28, .28, .08, 12), '#4a2412', 1, { p: [x - .04, .28, 0], r: [0, 0, PI / 2] }); t.them(tien([[0, -.32], [.3, -.28], [.4, 0], [.3, .28], [0, .32]], 12), '#a8241a', 1, { p: [0, .92, .25], r: [PI / 2, 0, 0] }); t.them(cau(10), '#c89a30', 2, { p: [0, 1.05, -.42], s: [.32, .32, .07] }); for (const x of [-.4, .4]) t.them(ong([[x, .5, -.42], [x, 1.46, -.42]], .03, 4), '#6a4020', 0); t.them(ong([[-.4, 1.46, -.42], [.4, 1.46, -.42]], .03, 4), '#6a4020', 0); nguoi(t, 0, 0, 1.0, PI, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' }); nguoi(t, 0, 0, -1.0, 0, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' }); }); // xe trống, chiêng
    for (let i = 0; i < 2; i++) them(1.05, t => { for (const x of [-.45, .45]) { nguoi(t, x, 0, 0, 0, { ao: '#2a2a3a', mu: 'khan', mauMu: '#8a1a12', tay: 'truoc' }); t.them(ong([[x, .2, .24], [x, 2.1, .24]], .022, 4), '#8f150f', 1); t.them(cau(8), '#f0b448', 2, { p: [x, 2.22, .24], s: [.13, .17, .05] }); t.them(cau(6), '#c81e1e', 0, { p: [x, 2.0, .24], s: [.07, .07, .07] }); } }); // bát bửu
    for (let i = 0; i < 2; i++) them(.95, t => { for (const x of [-.45, .45]) { nguoi(t, x, 0, 0, 0, { ao: '#1e4a7a', mu: 'khan', tay: 'truoc' }); if (i) t.them(ong([[x - .18, .82, .24], [x + .22, .98, .3]], .028, 5), '#c8a050', 1); else { t.them(cau(8), '#8a5a2a', 1, { p: [x, .76, .28], s: [.14, .14, .06] }); t.them(ong([[x, .8, .28], [x + .22, 1.14, .26]], .02, 4), '#5a3418', 1); } } }); // phường bát âm
    for (let i = 0; i < 2; i++) them(.95, t => { for (const x of [-.45, .45]) { nguoi(t, x, 0, 0, 0, { ao: '#a8304a', dai: '#f2b80c', mu: 'khan', mauMu: '#a8304a', tay: 'gio', cao: .86 }); for (const d of [-.24, .24]) { t.them(ong([[x + d, 1.05, .1], [x + d * 1.5, 1.38, .1]], .02, 4), '#c8a050', 1); t.them(cau(6), '#f0b448', 2, { p: [x + d * 1.5, 1.42, .1], s: [.05, .05, .02] }); } } }); // múa sênh tiền
    const thuyen = (t, dai, y, than, vien) => { t.them(ong(cung(14, u => [0, y + .34 * Math.pow(Math.abs(u * 2 - 1), 2.4), (u - .5) * dai]), u => .06 + .19 * Math.sin(u * PI), 8), than, 1); t.them(ong(cung(14, u => [0, y + .17 + .34 * Math.pow(Math.abs(u * 2 - 1), 2.4), (u - .5) * dai * .94]), .035, 4), vien, 2); };
    them(1.9, t => { khieng(t, 1.6, 2); thuyen(t, 1.6, 1.08, '#b8860c', '#f6d060'); t.them(hop(.3, .34, .5), '#8f150f', 1, { p: [0, 1.38, 0] }); mai(t, 0, 1.55, 0, .6, .75, .22, '#c89a2a'); }); // giá tiểu đĩnh
    for (let i = 0; i < 2; i++) them(1.05, t => { for (const x of [-.45, .45]) { nguoi(t, x, 0, 0, 0, { ao: '#8a2a1c', mu: 'khan', mauMu: '#f2b80c', tay: 'truoc' }); t.them(ong([[x, .15, .24], [x, 2.25, .24]], .024, 4), '#8f150f', 1); t.them(tien([[0, 2.2], [.07, 2.3], [0, 2.62]], 6), '#d8c070', 2, { p: [x, 0, .24] }); } }); // chấp kích
    them(3.2, t => { khieng(t, 2.8, 4); thuyen(t, 3.0, 1.16, '#c81e1e', '#f6d060'); t.them(ong([[0, 1.45, 1.42], [0, 1.85, 1.62], [0, 1.9, 1.85]], u => .14 - .04 * u, 7), '#f0b448', 2); t.them(cau(8), '#1a0a06', 0, { p: [0, 1.96, 1.9], s: [.05, .05, .05] }); t.them(ong([[0, 1.45, -1.42], [0, 1.9, -1.68], [0, 2.25, -1.6]], u => .12 - .09 * u, 5), '#f0b448', 2); for (const z of [-.5, .45]) t.them(hop(.44, .38, .5), '#8f150f', 1, { p: [0, 1.5, z] }), mai(t, 0, 1.7, z, .8, .8, .24, '#c89a2a'); }); // giá thuyền rồng sơn son thếp vàng
    them(2.3, t => { khieng(t, 2.1, 3); t.them(hop(.95, .14, .95), '#8f150f', 1, { p: [0, 1.06, 0] }); for (const x of [-.4, .4]) for (const z of [-.4, .4]) t.them(ong([[x, 1.1, z], [x, 2.1, z]], .045, 5), '#f0b448', 2); t.them(tien([[0, 1.15], [.14, 1.18], [.22, 1.36], [0, 1.4]], 10), '#b9883a', 2); mai(t, 0, 2.1, 0, 1.4, 1.4, .34, '#8f150f', .3); mai(t, 0, 2.52, 0, .8, .8, .28, '#c89a2a', .25); t.them(cau(8), '#ffd26a', 2, { p: [0, 2.92, 0], s: [.09, .14, .09] }); }); // long đình
    them(2.2, t => { khieng(t, 2.0, 3); t.them(hop(.8, .12, 1.15), '#f0b448', 2, { p: [0, 1.06, 0] }); t.them(hop(.7, .44, 1.0), '#8f150f', 1, { p: [0, 1.34, 0] }); t.them(hop(.82, .08, 1.18), '#f0b448', 2, { p: [0, 1.6, 0] }); t.them(tien([[0, 1.62], [.12, 1.64], [.2, 1.82], [.16, 1.9], [0, 1.9]], 10), '#b9883a', 2); for (const z of [-.4, .4]) { t.them(tien([[0, 1.62], [.06, 1.72], [.04, 1.96], [0, 2.0]], 8), '#e8d8b0', 1, { p: [0, 0, z] }); t.them(cau(6), '#ffb040', 3, { p: [0, 2.06, z], s: [.04, .07, .04] }); } }); // nhang án
    for (let i = 0; i < 3; i++) them(.95, t => { for (const x of [-.75, -.25, .25, .75]) nguoi(t, x + (r() - .5) * .1, 0, (r() - .5) * .3, 0, { ao: chon(AO), mu: r() < .5 ? 'non' : 'khan', cao: .85 + r() * .2 }); });
    // thuyền cò cốc: tám em áo vàng khăn đỏ bơi dầm, một người đánh mõ, một người lái
    const coCoc = new T.Group(); thu.add(coCoc); const dam2 = [];
    nhom(t => { thuyen(t, 4.4, .16, '#6a2412', '#f0b448'); t.them(ong([[0, .4, 2.15], [0, .86, 2.42], [0, 1.02, 2.3]], u => .09 - .04 * u, 6), '#f0b448', 2);
        for (let i = 0; i < 4; i++) for (const x of [-.15, .15]) nguoi(t, x, -.08, -.9 + i * .55, 0, { ao: '#f2c40c', quan: '#6a2a1a', mu: '', cao: .6, tay: 'truoc' });
        for (let i = 0; i < 4; i++) for (const x of [-.15, .15]) for (const d of [-.05, .05]) t.them(cau(5), '#d8241c', 0, { p: [x + d, .7, -.9 + i * .55], s: [.045, .055, .045] });
        for (const z of [1.5, -1.55]) nguoi(t, 0, .05, z, z > 0 ? PI : 0, { ao: '#f2c40c', dai: '#c81e1e', mu: 'khan', mauMu: '#f2c40c', cao: .82, tay: 'truoc' });
        t.them(cau(8), '#8a3a1a', 1, { p: [0, .6, 1.2], s: [.14, .11, .14] }); }, coCoc);
    for (const x of [-1, 1]) dam2.push(nhom(t => { for (let i = 0; i < 4; i++) { const z = -.9 + i * .55; t.them(ong([[x * .14, .14, z], [x * .74, -.28, z]], .022, 4), '#c8a050', 0); t.them(hop(.1, .24, .06), '#c8a050', 0, { p: [x * .77, -.31, z], r: [0, 0, x * .95] }); } }, coCoc)); for (const d of dam2) d.position.y = .34;

    // cây phướn dựng ở sân cỏ trước tam quan ngoại từ ngày 11 tháng 9, đứng suốt hội thu
    const phuon = nhom(t => { t.them(ong([[-4.6, 0, 21.6], [-4.6, 8.2, 21.6]], .09, 6), '#6a5a20', 1); t.them(ong([[-4.6, 8.2, 21.6], [-4.1, 8.65, 21.6], [-3.65, 8.3, 21.6]], .05, 5), '#6a5a20', 1);
        ['#d8241c', '#f2b80c', '#1f8a3a', '#f2b80c', '#d8241c', '#2456c8', '#d8241c'].forEach((c, i) => t.them(hop(.72, .66, .02), c, 7, { p: [-3.65, 7.85 - i * .68, 21.6] })); });

    // ----- Đêm rằm: chèo cạn chầu Thánh của mười hai trai chân kiệu -----
    const dem = new T.Group(); goc.add(dem); const cheo = [];
    for (let i = 0; i < 12; i++) { const g = nhom(t => { nguoi(t, 0, 0, 0, PI, { ao: '#b8241c', quan: '#c8a878', mauMu: '#f2b80c', tay: 'truoc' }); t.them(ong([[.34, 1.2, -.18], [-.12, .18, -.5]], .03, 5), '#d8a84a', 1); t.them(hop(.13, .34, .05), '#d8a84a', 1, { p: [-.15, .15, -.52], r: [0, 0, -.45] }); }, dem); g.position.set((i % 2 ? 1 : -1) * 1.5, 0, 2.2 - Math.floor(i / 2) * 1.25); cheo.push(g); }
    nhom(t => { t.them(tien([[0, .6], [.4, .62], [.52, .98], [.4, 1.34], [0, 1.36]], 12), '#a8241a', 1, { p: [3.4, 0, .8] }); nguoi(t, 3.4, 0, 1.75, PI, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' }); for (const x of [-3.2, 3.2]) for (const z of [-5.4, -2.4, 2.4]) { t.them(ong([[x, 0, z], [x, 1.25, z]], .03, 4), '#6a4020', 0); t.them(cau(8), '#ff7a2a', 3, { p: [x, 1.42, z], s: [.17, .21, .17] }); } }, dem);

    const S0 = 33;   // đầu đoàn rước lúc mở màn đứng ở mạn Đông bờ hồ
    let lucVao = null;
    return {
        goc,
        batDau() { lucVao = null; },
        /** c: { hoi: 'xuan' | 'thu' | 'phuon', dem: đêm rằm, bep: 0..1 } */
        ve(c, t, themLua) {
            const laDem = c.hoi === 'thu' && c.dem; U.uDem.value += ((laDem ? 1 : 0) - U.uDem.value) * .08;
            phuon.visible = c.hoi === 'thu' || c.hoi === 'phuon'; xuan.visible = c.hoi === 'xuan'; thu.visible = c.hoi === 'thu' && !laDem; dem.visible = laDem;
            dam.forEach((g, i) => { g.position.y = Math.abs(Math.sin(t * (2.2 + i * .35) + i * 1.9)) * .045; });
            if (xuan.visible) {
                const u = (t * .09) % 2, v = u < 1 ? u : 2 - u; leoCau.position.set(6.5 - v * 3.6, .45 + v * .5 + Math.abs(Math.sin(t * 5)) * .03, 9.2); leoCau.rotation.z = Math.sin(t * 4.3) * .17; leoCau.rotation.y = u < 1 ? 0 : PI;
                vit.forEach((g, i) => { const a = t * (.22 + (i % 3) * .05) + i * 1.9; g.position.set(-2 + Math.cos(a) * (1.4 + i * .5), .03, 12.6 + Math.sin(a * 1.3) * (1 + (i % 3))); g.rotation.y = Math.atan2(-Math.sin(a) * (1.4 + i * .5), Math.cos(a * 1.3) * 1.3 * (1 + (i % 3))); });
                boi.forEach((g, i) => { const a = t * .24 + i * 2.1 - .5; g.position.set(-2 + Math.cos(a) * (2 + i * .6), Math.sin(t * 3 + i) * .06, 12.6 + Math.sin(a * 1.3) * (1.4 + i * .5)); g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a * 1.3)); });
                if (c.bep > 0) { const k = c.bep; themLua(BEP[0], .14, ZH + BEP[2] + .14, .3 + .8 * k, 51); themLua(BEP[0] + .14, .12, ZH + BEP[2], .75 * k, 57); if (k > .5) themLua(BEP[0] - .16, .12, ZH + BEP[2] - .06, k - .25, 63); }
            }
            if (thu.visible) {
                lucVao ??= t; const dau = S0 + (t - lucVao) * .55;
                for (const h of hang) { const s = dau - h.s, [x, z] = tren(s), [ax, az] = tren(s + .45), [bx, bz] = tren(s - .45); h.g.position.set(x, Math.abs(Math.sin(t * 4.6 + h.s * 2)) * .035, z); h.g.rotation.y = Math.atan2(ax - bx, az - bz); }
                const a = t * .17, x = Math.sin(a) * 2.9, z = 12.2 - Math.cos(a) * 2.2; coCoc.position.set(x, .02 + Math.sin(t * 1.7) * .02, z); coCoc.rotation.y = Math.atan2(Math.cos(a) * 2.9, Math.sin(a) * 2.2);
                const nhip = Math.sin(t * 3.4); for (const d of dam2) d.rotation.x = nhip * .42; dam2[0].rotation.z = -Math.max(0, -Math.cos(t * 3.4)) * .1; dam2[1].rotation.z = -dam2[0].rotation.z;
            }
            if (dem.visible) cheo.forEach((g, i) => { const n = Math.sin(t * 2.2 - Math.floor(i / 2) * .22); g.rotation.x = -n * .2; g.position.y = Math.max(0, n) * .05; });
        },
        bo() { for (const x of rac) x.dispose(); }
    };
}
