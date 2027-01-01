// Cảnh 3D của Du xuân rước lộc. Cả làng là một bức sơn mài: chưa có lửa thì chỉ thấy nền then và nét vàng, lửa tới đâu son hiện tới đó.
// Mô hình ở art/3d/duxuan.bin (tools/art3d/duxuan.py), tách nhỏ cho web tải (tools/art3d/tach-duxuan.cjs): thân người, đồ cầm
// tay và đầu của người chơi tải trước để bước đi được ngay; đầu người khác và làng tải sau rồi hiện dần.
// Vẽ bằng three.js (giấy phép MIT). Trục: bắc là +z, tây là +x.
import * as T from './three.js?v=188';
import { tai as moGoi } from './chay-canh.js?v=viec1';
import { dungChua, Z0 } from './xuan-chua.js?v=cd19';
/* global XuanCore */ const C = XuanCore;
const taiDau = cg => moGoi(null, `art/3d/duxuan-dau${cg}.bin?v=xuan4`);
export const tai = async (bao, cg = 7) => { const [than, dau] = await Promise.all([moGoi(bao, 'art/3d/duxuan-nguoi.bin?v=xuan4'), taiDau(cg)]); return { ...than, ...dau }; };
let langMo = null; export const taiLang = () => langMo ||= moGoi(null, 'art/3d/duxuan-lang.bin?v=xuan4').catch(e => { langMo = null; throw e; });

const BD = { x: -60, z: -100, w: 120, d: 208, o: 256 }, DEN = 8; // vùng bản đồ sáng và số ngọn lửa tính cùng lúc
const ngau = seed => () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
const hoaTiet = (w, h, ve) => { const c = document.createElement('canvas'); c.width = w; c.height = h; ve(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; };

const chungGL = `uniform sampler2D uSang,uNhieu;uniform vec4 uMap,uDen[${DEN}];uniform vec3 uCam,uSuong;uniform float uT,uXuan;
float nh(vec2 p){return texture2D(uNhieu,p).r;}
vec3 lua(vec3 W,vec3 N,vec3 V,float bong,out float gan,out float loe){vec3 s=vec3(0.);gan=0.;loe=0.;for(int i=0;i<${DEN};i++){vec4 f=uDen[i];if(f.w<=.001)continue;vec3 d=f.xyz-W;float q=dot(d,d);float t=max(0.,1.-q/(f.w*f.w));t*=t;vec3 l=d/sqrt(q+.05);float a=t*(.35+.95/(1.+q*.09));gan=max(gan,t);s+=a*(max(dot(N,l),0.)*.75+.25)*vec3(1.,.64,.32);loe+=a*pow(max(dot(N,normalize(l+V)),0.),bong);}return s;}
vec3 phu(vec3 c,vec3 W){float d=length(W-uCam);float f=1.-exp(-d*d*.00034*(1.-.86*uXuan));return mix(c,uSuong,f);}`;
const dinhGL = `attribute vec4 aC;varying vec3 vC,vW,vN;varying float vK;uniform float uT;
void main(){vK=aC.a;vC=pow(aC.rgb/255.,vec3(2.2));vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
if(vK>6.5&&vK<7.5){w.xz+=vec2(sin(uT*1.3+w.x*.7+w.y),cos(uT*1.1+w.z*.8))*.035;}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const vatGL = `${chungGL}varying vec3 vC,vW,vN;varying float vK;uniform vec3 uAo,uLong;uniform float uMo,uChop,uNgay;
void main(){float k=floor(vK+.5);vec3 c=vC,N=normalize(vN),V=normalize(uCam-vW);if(!gl_FrontFacing)N=-N;
if(k==4.)c=uAo*clamp(c.r/.578,0.,1.3);if(k==5.)c=uLong*clamp(c.r/.686,0.,1.3);
if(k==6.){float ngang=abs(N.x)>abs(N.z)?vW.z:vW.x;float h=vW.y*2.6+length(vW.xz)*.0;vec2 g=vec2(ngang*3.1+step(.5,fract(h*.5))*.5,h);vec2 f=fract(g);float vay=smoothstep(.0,.35,f.y)*(.72+.28*sin(f.x*3.14159));float xa=smoothstep(60.,18.,length(uCam-vW));c*=mix(.8,.5+.75*vay,xa)*(.86+.28*nh(floor(g)*.137));}
if(k==7.){float l=nh(vW.xz*.55+vW.y*.4)*.6+nh(vW.zy*1.3)*.4;c*=.55+.95*l;}
vec2 uv=(vW.xz-uMap.xy)*uMap.zw;vec4 L=texture2D(uSang,uv);float gan,loe;vec3 s=lua(vW,N,V,k==1.||k==4.?46.:k==2.?26.:14.,gan,loe);
float r=max(max(L.r,uMo),gan),n=nh(vW.xz*.09+vW.y*.13)*.65+nh(vW.xz*.31-vW.y*.27)*.35;float e=smoothstep(.10,.52,r*1.25-n*.3);
float vien=pow(1.-max(dot(N,V),0.),2.6);float tr=N.y*.5+.5;
vec3 toi=vec3(.0045,.0060,.0140)+c*vec3(.115,.125,.190)+vec3(.34,.30,.32)*vien*.075+vec3(.012,.018,.042)*tr*.6;
vec3 sang=c*(vec3(.24,.20,.24)+vec3(.21,.19,.29)*tr+vec3(1.,.62,.32)*L.g*.85+s*1.75+uXuan*vec3(.36,.24,.17));
if(k==0.)sang+=c*smoothstep(.22,.7,min(c.r,min(c.g,c.b)))*vec3(.30,.31,.34);
sang+=vec3(1.,.72,.4)*loe*(k==1.||k==4.?.42:.12)+vec3(.9,.45,.2)*vien*.09;
if(k==2.){vec3 R=reflect(-V,N);float b=smoothstep(-.35,.75,R.y+.35*nh(R.xz*.4+.3))+.8*smoothstep(.55,1.,R.y);vec3 v=mix(vec3(.20,.075,.012),vec3(1.,.64,.19),b);sang=v*(vec3(.32)+.7*L.g+1.15*(1.-exp(-s*.85)))+vec3(1.,.78,.40)*min(loe,.9)*.62;toi=vec3(.085,.062,.040)*(.4+b)+vec3(.7,.42,.12)*vien*.16;}
if(k==3.){float chay=.9+.1*sin(uT*7.+vW.x*3.+vW.z*2.);toi=c*.16+vec3(.5,.3,.12)*vien*.12;sang=c*(1.05+.35*L.g)*chay+c*c*.55;}
vec3 o=mix(toi,sang,e);float bien=smoothstep(.02,.3,e)*smoothstep(.98,.55,e);float hat=step(.80,nh(floor(vW.xz*11.+vW.y*7.)*.173));o+=vec3(1.,.66,.2)*bien*hat*(.35+.35*sin(uT*3.+n*40.));
o+=uChop;
if(uNgay>0.){vec3 ngay=c*(mix(vec3(.34,.27,.22),vec3(.52,.60,.76),N.y*.5+.5)+vec3(1.,.86,.62)*max(dot(N,normalize(vec3(.45,.75,.5))),0.)*.95)*(k==3.?2.:1.);o=mix(phu(o,vW),ngay,uNgay);}else o=phu(o,vW);
gl_FragColor=vec4(o,1.);
#include <colorspace_fragment>
}`;
const datGL = `${chungGL}varying vec3 vW;uniform sampler2D uDat;
float khe(vec2 g,float w){vec2 f=abs(fract(g)-.5),a=fwidth(g)*1.2+.001;vec2 e=smoothstep(vec2(.5-w)-a,vec2(.5-w),f);return max(e.x,e.y);}
void main(){vec3 V=normalize(uCam-vW),N=vec3(0.,1.,0.);vec2 uv=(vW.xz-uMap.xy)*uMap.zw;vec4 D=texture2D(uDat,uv),L=texture2D(uSang,uv);float du=D.r,sa=D.g,nu=smoothstep(.45,.6,D.b);float xa=length(uCam-vW),ro=smoothstep(46.,14.,xa);
float n1=nh(vW.xz*.07),n2=nh(vW.xz*.41),n3=nh(vW.xz*1.7);vec3 co=mix(vec3(.030,.072,.022),vec3(.075,.135,.032),n2)*(.7+.6*n3)*(.75+.5*n1);
vec2 q=mat2(.7071,.7071,-.7071,.7071)*vW.xz*2.1;vec2 o1=vec2(q.x*.5+step(1.,mod(q.y,2.))*.5,q.y);float g1=khe(o1,.045)*ro;float m1=nh(floor(o1)*.219);vec3 gach=mix(vec3(.30,.085,.045),vec3(.43,.15,.075),m1)*(.8+.35*n3)*(1.-.62*g1);
vec2 o2=vW.xz*.92;float g2=khe(o2,.022)*ro;float m2=nh(floor(o2)*.317);vec3 lat=mix(vec3(.34,.17,.10),vec3(.50,.29,.17),m2)*(.82+.3*n3)*(1.-.55*g2);
float mep=smoothstep(.42,.58,du),mes=smoothstep(.42,.58,sa);vec3 c=mix(mix(co,gach,mep),lat,mes);float uot=max(mep,mes);
float song=(nh(vW.xz*.16+uT*.012)+nh(vW.xz*.23-uT*.015)-1.)*.5;if(nu>.5)N=normalize(vec3(song*.22+(nh(vW.xz*.9+uT*.05)-.5)*.08,1.,(nh(vW.zx*.8-uT*.04)-.5)*.08));else N=normalize(vec3((n3-.5)*.10,1.,(n2-.5)*.10));
c=mix(c,vec3(.010,.022,.030),nu);float gan,loe;vec3 s=lua(vW,N,V,60.,gan,loe);
vec3 R=reflect(-V,N);float bg=0.;for(int i=0;i<${DEN};i++){vec4 f=uDen[i];if(f.w<=.001)continue;vec3 d=f.xyz-vW;float q2=dot(d,d);vec3 l=d/sqrt(q2);vec2 a=normalize(R.xz+1e-4),b=normalize(l.xz+1e-4);float h=max(dot(a,b),0.);bg+=pow(h,90.)*exp(-pow((R.y-l.y)*2.6,2.))*f.w*.11*max(0.,1.-q2/(f.w*f.w*5.));}
float r=max(L.r,gan),e=smoothstep(.10,.52,r*1.25-(n1*.4+n2*.6)*.3);float net=smoothstep(.12,.5,max(du,sa))*smoothstep(.95,.5,max(du,sa));
float fr=pow(1.-max(dot(N,V),0.),3.);vec3 tr=mix(vec3(.034,.036,.085),vec3(.008,.011,.032),clamp(R.y*1.8,0.,1.));
vec3 toi=vec3(.0050,.0070,.0160)+c*vec3(.190,.205,.310)+vec3(.50,.32,.13)*net*(.09+.12*n2)+vec3(.35,.19,.05)*max(g1*mep*(1.-mes),g2*mes)*.045+tr*fr*.55*max(uot*.7,nu*1.5);
vec3 sang=c*(vec3(.27,.23,.28)+vec3(1.,.62,.32)*L.g*.95+s*1.75+uXuan*vec3(.18,.12,.10))+tr*fr*mix(.5,1.6,nu)+vec3(.55,.30,.09)*net*.22;
vec3 o=mix(toi,sang,e)*(1.-.75*(1.-D.a)*(1.-nu));o+=vec3(1.,.55,.22)*bg*(nu>.5?1.5:.34*uot+.05);
o+=vec3(1.,.55,.2)*L.g*nu*.12*(.5+song);float bien=smoothstep(.02,.3,e)*smoothstep(.98,.55,e);float hat=step(.83,nh(floor(vW.xz*9.)*.173));o+=vec3(1.,.66,.2)*bien*hat*(.4+.4*sin(uT*3.+n2*40.))*ro;
if(nu>.5)o+=vec3(1.,.8,.5)*step(.985,nh(floor(vW.xz*3.+song*3.)*.271))*.10*(.5+.5*sin(uT*2.+n3*30.));
gl_FragColor=vec4(phu(o,vW),1.);
#include <colorspace_fragment>
}`;

// chiChua: chỉ vào chùa lễ rồi về, khỏi dựng làng (đỡ vài giây trên máy yếu).
export function dungCanh(canvas, khoDau, { nhe = false, giu = false, chiChua = false } = {}) {
    const kho = { ...khoDau }; let daBo = false; // gói làng tới sau thì thêm vào bản riêng này, gói đã nhớ sẵn giữ nguyên
    let sanHoi = null;
    const may = new T.WebGLRenderer({ canvas, antialias: !nhe, powerPreference: 'high-performance', preserveDrawingBuffer: giu }); may.outputColorSpace = T.SRGBColorSpace; may.setClearColor('#262b46');
    may.debug.checkShaderErrors = false; // dò lỗi shader bắt máy đứng chờ card đồ hoạ dịch xong mới đi tiếp
    const canh = new T.Scene(), cam = new T.PerspectiveCamera(52, 1, .1, 260);
    const hat64 = new Uint8Array(128 * 128 * 4); { const r = ngau(20270206); for (let i = 0; i < hat64.length; i++) hat64[i] = r() * 256; }
    const bangNhieu = new T.DataTexture(hat64, 128, 128); bangNhieu.wrapS = bangNhieu.wrapT = T.RepeatWrapping; bangNhieu.magFilter = bangNhieu.minFilter = T.LinearFilter; bangNhieu.needsUpdate = true;
    const du = new Uint8Array(BD.o * BD.o * 4), bangSang = new T.DataTexture(du, BD.o, BD.o); bangSang.magFilter = bangSang.minFilter = T.LinearFilter; bangSang.needsUpdate = true;
    const denU = Array.from({ length: DEN }, () => new Float32Array(4)); denU.phang = new Float32Array(DEN * 4);
    const U = { uSang: { value: bangSang }, uNhieu: { value: bangNhieu }, uMap: { value: [BD.x, BD.z, 1 / BD.w, 1 / BD.d] }, uDen: { value: denU.phang }, uCam: { value: cam.position }, uSuong: { value: new T.Color().setRGB(.020, .026, .062) }, uT: { value: 0 }, uXuan: { value: 0 }, uNgay: { value: 0 } };
    const matVat = (them = {}) => new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: dinhGL, fragmentShader: vatGL, uniforms: { ...U, uAo: { value: new T.Color('#c81e1e') }, uLong: { value: new T.Color('#fff') }, uMo: { value: 0 }, uChop: { value: 0 }, ...them } });
    const chung = matVat();

    // ---------- Bản đồ sáng: R là phần sơn đã hiện, G là ánh đèn nhà ----------
    let suaSang = false;
    function toSang(x, z, r, muc = 1, den = 0) {
        const px = BD.w / BD.o, pz = BD.d / BD.o, a = Math.max(0, Math.floor((x - r - BD.x) / px)), b = Math.min(BD.o - 1, Math.ceil((x + r - BD.x) / px)), c = Math.max(0, Math.floor((z - r - BD.z) / pz)), d = Math.min(BD.o - 1, Math.ceil((z + r - BD.z) / pz));
        for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) {
            const k = 1 - Math.hypot(BD.x + (i + .5) * px - x, BD.z + (j + .5) * pz - z) / r; if (k <= 0) continue; const o = (j * BD.o + i) * 4, s = Math.min(1, k * 1.7);
            const v = s * s * (3 - 2 * s) * muc * 255; if (v > du[o]) { du[o] = v; suaSang = true; } if (den) { const g = k * k * den * 255; if (g > du[o + 1]) { du[o + 1] = g; suaSang = true; } }
        }
    }

    // ---------- Mặt đất ----------
    const gocDat = (c, w, h) => {
        const X = x => (x - BD.x) / BD.w * w, Z = z => (z - BD.z) / BD.d * h, t = w / BD.w; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.lineCap = c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
        const tron = (x, z, r, mau, mem) => { c.fillStyle = mau; c.filter = mem ? `blur(${mem}px)` : 'none'; c.beginPath(); c.arc(X(x), Z(z), r * t, 0, 7); c.fill(); };
        c.filter = 'blur(2.5px)'; c.strokeStyle = '#f00'; c.lineWidth = 5.6 * t; for (const ds of Object.values(C.duong)) { c.beginPath(); ds.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[1]))); c.stroke(); }
        c.fillStyle = '#0f0'; for (const [k, r] of [['nha', 8.4], ['quang', 8.8], ['dinh', 6.8], ['chua', 13.6]]) { const s = C.san[k]; c.beginPath(); c.arc(X(s[0]), Z(s[1]), r * t, 0, 7); c.fill(); } c.fillRect(X(-9), Z(-45), 18 * t, 14 * t); c.fillRect(X(-10), Z(-67), 20 * t, 14 * t);
        c.fillStyle = '#00f'; c.beginPath(); c.ellipse(X(0), Z(42), 17.5 * t, 21 * t, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(X(-3), Z(24), 11 * t, 9 * t, 0, 0, 7); c.fill(); c.filter = 'none';
    };
    const datTex = hoaTiet(1024, 1024, gocDat); datTex.flipY = false; datTex.anisotropy = 4;
    const dat = new T.Mesh(new T.PlaneGeometry(320, 380), new T.ShaderMaterial({ vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: datGL, uniforms: { ...U, uDat: { value: datTex } } })); dat.rotation.x = -Math.PI / 2; if (!chiChua) canh.add(dat);

    // ---------- Trời đêm ba mươi: không trăng, chỉ có sao ----------
    const troi = new T.Mesh(new T.SphereGeometry(230, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uNhieu: U.uNhieu, uT: U.uT, uXuan: U.uXuan }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform sampler2D uNhieu;uniform float uT,uXuan;
        void main(){float y=max(p.y,0.);vec3 c=mix(vec3(.034,.040,.096),vec3(.0055,.0085,.0330),pow(smoothstep(0.,.6,y),.6))+vec3(.055,.020,.012)*smoothstep(.13,.0,y);c+=uXuan*mix(vec3(.130,.050,.060),vec3(.022,.012,.050),smoothstep(0.,.5,y));vec2 u=p.xz/(y+.35);float m=texture2D(uNhieu,u*.035+uT*.0006).r*.6+texture2D(uNhieu,u*.09).r*.4;c+=vec3(.020,.020,.042)*smoothstep(.45,.8,m)*smoothstep(.0,.2,y)*smoothstep(.9,.3,y);
        vec2 g=vec2(atan(p.x,p.z)*42.,p.y*60.),i=floor(g),f=fract(g)-.5;float h=texelFetch(uNhieu,ivec2(i)&127,0).r,h2=texelFetch(uNhieu,ivec2(i+31.)&127,0).g;f-=(vec2(h2,texelFetch(uNhieu,ivec2(i+57.)&127,0).b)-.5)*.6;float s=step(.93,h)*smoothstep(.12*(.5+h2),.0,length(f))*smoothstep(.06,.3,y);c+=s*mix(vec3(1.,.8,.5),vec3(.8,.85,1.),h2)*(.45+.4*sin(uT*1.7+h2*50.));gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        }` })); troi.frustumCulled = false; if (!chiChua) canh.add(troi);

    // ---------- Dựng làng: gom vật đứng yên theo ô để vẽ ít lệnh ----------
    let chuong = null, lan = null, coLang = false; const matLan = matVat({ uMo: { value: .9 } });
    const o = {}, m4 = new T.Matrix4(), v3 = new T.Vector3(), eu = new T.Euler(), qt = new T.Quaternion(), ti3 = new T.Vector3(), bo = [];
    // Vật to thì máy quay không chui vào: [x, z, bán kính]
    const vatChan = [-6, 0, 6].flatMap(x => [[x, -3.4, 6.2], [x, -73.4, 7.4]]), chanMay = { dongrom: 1.8, gianngoi: 4, gianla: 4, bonlua: 1.8, gacchuong: 3 }, thanCay = [], doThan = { cayneu: .75, caytre: 1.5, dada: 2.1 };
    function dat1(ten, x, z, quay = 0, ti = 1, y = 0, chi) {
        if (chanMay[ten]) vatChan.push([x, z, chanMay[ten] * ti]); if (doThan[ten]) thanCay.push([x, z, doThan[ten] * ti]);
        for (const q of kho[ten]) { if (chi && !chi.includes(q.n)) continue; const k = Math.floor((x + 60) / 34) + '_' + Math.floor((z + 100) / 34); (o[k] ||= []).push([q.g, m4.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(0, quay, 0)), ti3.setScalar(ti)).clone(), q.goc]); }
    }
    const dong1 = (ten, x, z, quay = 0, ti = 1, y = 0, mat = chung) => { const g = new T.Group(), k = {}; for (const q of kho[ten]) { const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); g.add(m); k[q.n] = m; } g.position.set(x, y, z); g.rotation.y = quay; g.scale.setScalar(ti); g.userData.k = k; canh.add(g); return g; };
    const PI = Math.PI;
    function bayLang() {
    const r0 = ngau(77);
    dat1('gianha', 0, 95.2, PI); dat1('chua', 0, -73.4); dat1('dinh', 0, -3.4, PI); dat1('tamquan', 0, -35); dat1('gacchuong', 10.4, -57, -.9, 1, 0, ['a', 'chu']); dat1('luhuong', 0, -50, 0, 1.1); dat1('dada', -8.6, -60.4, .4, 1.15); dat1('ongdo', -9.4, -46, .95); dat1('hangmuoi', 7.2, -19.4, PI + .75); dat1('bonlua', -3.9, -12.4, 0, 1.05); dat1('banque', 3.9, -11.6, PI - .15); dat1('tuxam', C.TU.x, C.TU.z, C.TU.quay);
    chuong = dong1('gacchuong', 10.4, -57, -.9); chuong.userData.k.a.visible = chuong.userData.k.chu.visible = false;
    vatChan.push([C.TU.x, C.TU.z, 1.3]);
    for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) dat1('tuongda', s * (9 + i * 4), -35, s > 0 ? 0 : PI); for (let i = 0; i < 11; i++) dat1('tuongda', s * 23, -37 - i * 4, s > 0 ? PI / 2 : -PI / 2); dat1('denda', s * 2.6, -42.5); dat1('denda', s * 4.6, -63.5); dat1('denda', s * 5.6, -30.2); dat1('gocdao', s * 7.5, -63.6, s, 1.15); dat1('gocmai', s * 5.4, -8.2, s, 1); dat1('gocdao', s * 5.4, 89.4, s * 2, 1.1); dat1('gocmai', s * 13, -40, s, 1.2); dat1('gocquat', s * 3.3, 89.6, 0, .95); }
    dat1('cayneu', -6.6, 80, .6, 1.12); dat1('bangcho', 0, 76.6, 0, 1.1); dat1('cayneu', 7.4, -28.4, 2.4); dat1('contrau', 20, 61, 2.2); dat1('dongrom', 21, 66, 0, 1.2); dat1('dongrom', -20, 71, 1, 1.1); dat1('gongganh', -6.6, -18.6, .8, 1);
    for (const n of C.nha) { dat1(n.kieu, n.x, n.z, n.quay, 1.02); const c = Math.cos(n.quay), s = Math.sin(n.quay); dat1(n.i % 2 ? 'gocdao' : 'gocmai', n.x + c * 3.4 + s * 2.5, n.z - s * 3.4 + c * 2.5, n.i, .85); if (n.i % 3 !== 2) dat1('cayneu', n.x - c * 3.9 + s * 2.6, n.z + s * 3.9 + c * 2.6, n.quay, .92); }
    for (const ten of ['tay', 'dong']) for (let i = 0; i < 26; i++) for (const s of [-1, 1]) {
        const p = C.diem(ten, (i + .5) / 26), nx = -p.dz * s, nz = p.dx * s, gan = C.nha.some(n => Math.hypot(n.x - (p.x + nx * 6), n.z - (p.z + nz * 6)) < 5.6), x = p.x + nx * 3.35, z = p.z + nz * 3.35, q = r0();
        if (C.vung.some(v => v[4] > 3 && Math.hypot(x - v[0], z - v[1]) < v[4] + .8)) continue;
        if (!gan) { dat1('ranga', x, z, Math.atan2(-p.dz, p.dx), 1.02); const xa = 5.4 + r0() * 3.4; if (Math.hypot(p.x + nx * xa, (p.z + nz * xa - 40) * .8) > 21) dat1(q < .62 ? 'caytre' : q < .8 ? 'gocdao' : 'dongrom', p.x + nx * (xa + (q < .8 ? 0 : 2.6)), p.z + nz * (xa + (q < .8 ? 0 : 2.6)), r0() * 6, 1 + r0() * .4); } else if (q < .75) dat1('khomcay', x + nx * .4, z + nz * .4, r0() * 6, 1);
        if (i % 6 === 2 && s > 0) dat1('denda', p.x + nx * 2.9, p.z + nz * 2.9);
    }
    for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283, x = Math.cos(a) * (47 + r0() * 9), z = 26 + Math.sin(a) * (72 + r0() * 8); if (z > -36 || Math.abs(x) > 26) dat1('caytre', x, z, r0() * 6, 1.3 + r0() * .7); }
    for (let i = 0; i < 9; i++) dat1('caytre', -16 + i * 4, -84 - r0() * 5, r0() * 6, 1.7); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; dat1('khomcay', Math.cos(a) * 18.5, 42 + Math.sin(a) * 22, r0() * 6, 1.2); }
    dat1('dayden', 0, 0, 0, 1, 0, []); for (const [ten, t] of [['tay', .2], ['tay', .7], ['dong', .2], ['dong', .7]]) { const p = C.diem(ten, t); dat1('dayden', p.x, p.z, Math.atan2(p.dx, p.dz), .62, .5); }
    lan = dong1('lan', 0, 0, 0, 1, -9, matLan); { const k = lan.userData.k; k.dau.add(k.ham); k.ham.position.sub(k.dau.position); }
    }
    /** Gộp một ô làng thành một khối vẽ; ngắt sau mỗi vật để việc dựng chia được qua nhiều khung hình. */
    function* gopO(ds) {
        let nv = 0, ni = 0; for (const [g] of ds) { nv += g.attributes.position.count; ni += g.index.count; }
        const P = new Float32Array(nv * 3), N = new Int8Array(nv * 3), A = new Uint8Array(nv * 4), I = new Uint32Array(ni); let a = 0, b = 0;
        for (const [g, M, goc] of ds) {
            const p = g.attributes.position.array, n = g.attributes.normal.array, e = M.elements, s = Math.hypot(e[0], e[1], e[2]);
            for (let i = 0; i < p.length; i += 3) { const x = p[i] + goc[0], y = p[i + 1] + goc[1], z = p[i + 2] + goc[2]; P[a * 3 + i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[a * 3 + i + 1] = e[5] * y + e[13]; P[a * 3 + i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[a * 3 + i] = (e[0] * n[i] + e[8] * n[i + 2]) / s; N[a * 3 + i + 1] = n[i + 1]; N[a * 3 + i + 2] = (e[2] * n[i] + e[10] * n[i + 2]) / s; }
            A.set(g.attributes.aC.array, a * 4); const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[b + i] = ix[i] + a; a += p.length / 3; b += ix.length;
            yield;
        }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3, true)); g.setAttribute('aC', new T.BufferAttribute(A, 4)); g.setIndex(new T.BufferAttribute(I, 1)); g.computeBoundingSphere(); canh.add(new T.Mesh(g, chung)); bo.push(g);
    }
    if (kho.chua && !chiChua) { coLang = true; bayLang(); for (const ds of Object.values(o)) for (const _ of gopO(ds)); } // gói đầy đủ (công cụ chụp hình) thì dựng một hơi

    // ---------- Ngọn lửa, quầng sáng, hạt ----------
    const LUA = 40, luaP = new Float32Array(LUA * 3), luaC = new Float32Array(LUA * 2), gLua = new T.BufferGeometry(); gLua.setAttribute('position', new T.BufferAttribute(luaP, 3)); gLua.setAttribute('co', new T.BufferAttribute(luaC, 2));
    const cao = { value: 800 }, mLua = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao, uT: U.uT, uNhieu: U.uNhieu, uGio: { value: 0 } }, vertexShader: 'attribute vec2 co;varying float vH;uniform float cao;void main(){vH=co.y;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(420.,co.x*cao/max(.4,-q.z));}', fragmentShader: `varying float vH;uniform float uT,uGio;uniform sampler2D uNhieu;void main(){vec2 p=vec2(gl_PointCoord.x-.5,.86-gl_PointCoord.y)*2.;float h=p.y*.62;float n=texture2D(uNhieu,vec2(p.x*.05+vH*.37,p.y*.045-uT*.035)).r-.5;p.x+=n*.55*max(p.y,0.)+uGio*max(p.y,0.)*max(p.y,0.)*.45;float w=.34*sqrt(max(0.,1.-h))*smoothstep(-.28,.16,p.y);float d=abs(p.x)/max(w,.001);float a=smoothstep(1.,.25,d)*smoothstep(1.02,.5,h)*step(-.3,p.y);float l=smoothstep(.62,.0,d)*smoothstep(.72,.1,h);vec3 c=mix(vec3(1.,.22,.03),vec3(1.,.66,.18),a)*a*1.1+vec3(1.,.92,.68)*l*.8;float q=length((gl_PointCoord-vec2(.5,.62))*2.);c+=vec3(1.,.36,.08)*pow(max(0.,1.-q),2.2)*.42;gl_FragColor=vec4(c,1.);}` });
    const diemLua = new T.Points(gLua, mLua); diemLua.frustumCulled = false; diemLua.renderOrder = 5; canh.add(diemLua);
    const SO = nhe ? 320 : 1200, H = { p: new Float32Array(SO * 3), v: new Float32Array(SO * 3), c: new Float32Array(SO * 3), s: new Float32Array(SO), s0: new Float32Array(SO), l: new Float32Array(SO), t: new Float32Array(SO), g: new Float32Array(SO), i: 0 }, gHat = new T.BufferGeometry(); gHat.setAttribute('position', new T.BufferAttribute(H.p, 3)); gHat.setAttribute('mau', new T.BufferAttribute(H.c, 3)); gHat.setAttribute('co', new T.BufferAttribute(H.s, 1));
    const mHat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { cao }, vertexShader: 'attribute vec3 mau;attribute float co;varying vec3 vM;uniform float cao;void main(){vM=mau;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=min(160.,co*cao/max(.4,-q.z));}', fragmentShader: 'varying vec3 vM;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,0.,r);gl_FragColor=vec4(vM*(a*a+.6*smoothstep(.35,0.,r)),1.);}' });
    const diemHat = new T.Points(gHat, mHat); diemHat.frustumCulled = false; diemHat.renderOrder = 6; canh.add(diemHat); const mau = new T.Color();
    function phun(x, y, z, n, { m = ['#ffd263'], luc = 3, len = 2, co = .16, song = .8, nang = 5, rong = 0 } = {}) {
        if (nhe) n = Math.ceil(n * .5); for (let k = 0; k < n; k++) { const i = H.i = (H.i + 1) % SO, a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), q = luc * (.5 + .5 * Math.random()); H.p.set([x + (Math.random() - .5) * rong, y + (Math.random() - .5) * rong * .4, z + (Math.random() - .5) * rong], i * 3); H.v.set([Math.cos(a) * Math.sin(b) * q, Math.cos(b) * q + len, Math.sin(a) * Math.sin(b) * q], i * 3); mau.set(m[Math.floor(Math.random() * m.length)]); H.c.set([mau.r, mau.g, mau.b], i * 3); H.s0[i] = co * (.6 + .8 * Math.random()); H.l[i] = H.t[i] = song * (.6 + .7 * Math.random()); H.g[i] = nang; }
    }
    function hatChay(dt) { for (let i = 0; i < SO; i++) { if (H.t[i] <= 0) { H.s[i] = 0; continue; } H.t[i] -= dt; const k = i * 3, u = H.t[i] / H.l[i]; H.v[k + 1] -= H.g[i] * dt; const f = 1 - dt * .9; H.v[k] *= f; H.v[k + 2] *= f; for (let q = 0; q < 3; q++) H.p[k + q] += H.v[k + q] * dt; H.s[i] = H.s0[i] * Math.min(1, u * 2.2); } for (const a of ['position', 'mau', 'co']) gHat.attributes[a].needsUpdate = true; }

    // Chỗ cần tới: cột sáng vàng và vòng tròn dưới đất.
    const mMoc = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uT;void main(){float a=pow(1.-u.y,2.)*(.30+.12*sin(uT*2.6))+smoothstep(.04,.0,abs(fract(u.y*2.5-uT*.35)-.5))*.10*(1.-u.y);gl_FragColor=vec4(vec3(1.,.62,.2)*a,1.);}' });
    const moc = new T.Group(); { const c = new T.Mesh(new T.CylinderGeometry(.75, .75, 5.5, 28, 1, true), mMoc); c.position.y = 2.75; const v = new T.Mesh(new T.RingGeometry(.72, .86, 40), new T.MeshBasicMaterial({ color: '#ffc45a', transparent: true, opacity: .9, depthWrite: false, side: T.DoubleSide })); v.rotation.x = -PI / 2; v.position.y = .06; moc.add(c, v); } canh.add(moc);
    const vongMinh = new T.Mesh(new T.RingGeometry(.62, .76, 40), new T.MeshBasicMaterial({ color: '#ffd263', transparent: true, opacity: .85, depthWrite: false })); vongMinh.rotation.x = -PI / 2; vongMinh.renderOrder = 2; vongMinh.visible = false; canh.add(vongMinh);
    const mBong = new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){float r=length(u-.5)*2.;gl_FragColor=vec4(0.,0.,0.,.62*smoothstep(1.,.1,r));}' }), gBong = new T.PlaneGeometry(1.7, 1.7); gBong.rotateX(-PI / 2);

    // ---------- Nhân vật ----------
    const vatTay = ['longden', 'namhuong', 'motnen', 'ongtre'], deoLung = { tuimuoi: [.46, .42, .1], cuonchu: [-.08, .74, -.46], canhloc: [-.46, .5, .12], ongtre: [.34, .5, -.36] };
    function taoNguoi(cg, mauAo, ti = 1) {
        const mat = matVat(); mat.uniforms.uAo.value.set(mauAo); mat.uniforms.uLong.value.set(C.giap[cg]?.[2] || (cg === 12 ? '#7f9a3e' : '#8fb59a')); mat.uniforms.uMo.value = .9;
        const goc = new T.Group(), g = new T.Group(), k = {}; goc.add(g); const dau = kho['dau' + cg];
        for (const q of [...kho.than, ...dau || kho[Object.keys(kho).find(t => /^dau\d/.test(t))]]) { const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); m.userData.goc = q.goc; g.add(m); k[q.n] = m; }
        const tay = {}; for (const t of vatTay) { const h = new T.Group(); for (const q of kho[t]) { const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); h.add(m); } h.position.set(.12, -.44, .06); h.visible = false; (k.tayP || g).add(h); tay[t] = h; }
        const deo = {}; for (const [t, p] of Object.entries(deoLung)) { const h = new T.Group(); for (const q of kho[t]) { const m = new T.Mesh(q.g, mat); m.position.set(...q.goc); h.add(m); } h.position.set(...p); if (t === 'cuonchu') h.rotation.set(-.18, 0, .8); if (t === 'canhloc') h.rotation.z = .3; if (t === 'ongtre') { h.rotation.set(0, 0, -.7); h.scale.setScalar(.8); } h.visible = false; k.than.add(h); deo[t] = h; }
        const bong = new T.Mesh(gBong, mBong); bong.renderOrder = 1; bong.position.y = .04; goc.add(bong); goc.scale.setScalar(ti); canh.add(goc); const n = { goc, g, k, tay, deo, mat, cg, pha: 0, muc: null, dau: new T.Vector3() }; if (!dau) choDau(n); return n;
    }
    // Đầu chưa tải xong thì đội tạm đầu đã có, tới nơi thì thay.
    function choDau(n, lan = 0) {
        taiDau(n.cg).then(them => {
            if (daBo) return; Object.assign(kho, them);
            for (const ten of ['dau', 'duoi']) if (n.k[ten]) { n.g.remove(n.k[ten]); delete n.k[ten]; }
            for (const q of kho['dau' + n.cg]) { const m = new T.Mesh(q.g, n.mat); m.position.set(...q.goc); m.userData.goc = q.goc; n.g.add(m); n.k[q.n] = m; }
        }).catch(() => { if (!daBo && lan < 3) setTimeout(() => choDau(n, lan + 1), 3000); });
    }
    /** Dáng: '' đi đứng, 'che' che lửa, 'vai' vái, 'vui' mừng, 'giu' cầm đồ trước ngực, 'lac' lắc ống quẻ. */
    function dang(n, s, dt) {
        const { k, g } = n, v = s.v || 0, di = Math.min(1, v / 3), t = s.t; n.pha += dt * (3.2 + v * 1.55) * (di > .05 ? 1 : 0); const sin = Math.sin(n.pha), cos = Math.cos(n.pha), th = Math.sin(t * 2.1 + n.cg), em = 1 - Math.exp(-dt * 11);
        let m = { goi: 0, ngua: .09 * di, tayT: sin * .75 * di + .08, tayP: -sin * .75 * di + .08, xoeT: .1, xoeP: .1, dau: 0, nay: Math.abs(cos) * .07 * di };
        if (s.tay) m.tayP = s.tay === 'longden' ? 1.05 + th * .03 : s.tay === 'ongtre' ? .7 : 1.32; if (s.tay === 'namhuong' || s.tay === 'motnen') m.xoeP = -.18;
        if (s.dang === 'che') Object.assign(m, { tayT: 1.55, xoeT: -.62, ngua: .2, dau: -.1 }); else if (s.dang === 'vai') Object.assign(m, { tayT: 1.75, tayP: 1.75, xoeT: -.42, xoeP: -.42, ngua: .1 + .32 * Math.max(0, Math.sin(t * 2.2)) }); else if (s.dang === 'giu') Object.assign(m, { tayT: 1.35, tayP: 1.35, xoeT: -.3, xoeP: -.3 });
        else if (s.dang === 'lac') Object.assign(m, { tayT: 1.5 + Math.sin(t * 26) * .16, tayP: 1.5 + Math.sin(t * 26) * .16, xoeT: -.35, xoeP: -.35, ngua: .08 }); else if (s.dang === 'quy') Object.assign(m, { goi: 1.5, nay: -.3, tayT: 1.4, tayP: 1.4, xoeT: -.42, xoeP: -.42, ngua: .06 });
        else if (s.dang === 'lay') Object.assign(m, { goi: 1.5, nay: -.34, tayT: 2.05, tayP: 2.05, xoeT: -.25, xoeP: -.25, ngua: 1.12, dau: .25 }); else if (s.dang === 'vui') Object.assign(m, { tayT: 2.75 + Math.sin(t * 11) * .2, tayP: 2.75 - Math.sin(t * 11) * .2, xoeT: .35, xoeP: .35, nay: Math.abs(Math.sin(t * 6)) * .2 });
        if (s.chap && !s.dang) Object.assign(m, { tayT: 1.4, tayP: 1.4, xoeT: -.42, xoeP: -.42, ngua: .05 });
        const c = n.muc ||= { ...m }; for (const q in m) c[q] += (m[q] - c[q]) * (di > .05 && (q === 'tayT' || q === 'tayP' || q === 'nay') ? Math.min(1, em * 2) : em);
        g.position.y = .46 + c.nay; g.rotation.set(c.ngua, 0, sin * .045 * di); k.tayT.rotation.set(-c.tayT, 0, -c.xoeT); k.tayP.rotation.set(-c.tayP, 0, c.xoeP); k.chanT.rotation.x = sin * .7 * di + c.goi - (c.goi > .01 ? c.ngua * c.goi / 1.5 : 0); k.chanP.rotation.x = -sin * .7 * di + c.goi - (c.goi > .01 ? c.ngua * c.goi / 1.5 : 0); k.dau.rotation.set(c.dau - c.ngua * .5 + th * .02, Math.sin(t * .7 + n.cg) * .1 * (1 - di) + (s.nhin || 0), -sin * .05 * di + th * .015); if (k.duoi) k.duoi.rotation.set(0, Math.sin(t * 3 + n.cg) * .25 + sin * .2 * di, 0);
        for (const q of vatTay) n.tay[q].visible = s.tay === q; for (const q in deoLung) n.deo[q].visible = !!s.deo?.has(q); if (s.tay) { const h = n.tay[s.tay]; h.rotation.x = c.tayP - c.ngua; }
        n.goc.position.set(s.x, s.y || 0, s.z); if (s.ti) n.goc.scale.setScalar(s.ti); let q = s.h - n.goc.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); n.goc.rotation.y += n.moi ? q * (1 - Math.exp(-dt * 10)) : q; n.moi = true;
    }
    const dauLua = (n, ten) => { const h = n.tay[ten]; h.updateWorldMatrix(true, false); return n.dau.set(0, ten === 'longden' ? -.21 : ten === 'motnen' ? .41 : .5, ten === 'longden' ? .475 : 0).applyMatrix4(h.matrixWorld); };
    const boNguoi = n => { canh.remove(n.goc); n.mat.dispose(); n.ten && (canh.remove(n.ten), n.ten.material.map.dispose(), n.ten.material.dispose()); n.loi && canh.remove(n.loi); };
    let tenMinh = null; const vPhai = new T.Vector3(), vNhan = new T.Vector3();
    /** Nhãn của người đang ở trong khung thì nằm trọn trong khung: lệch ra mép nào thì dời vào mép đó, rộng quá thì thu nhỏ. */
    function giuNhan(s) {
        if (!s?.visible) return; s.scale.set(2.5, .547, 1); vNhan.copy(s.position).applyMatrix4(cam.matrixWorldInverse); const z = -vNhan.z; if (z < .3) return;
        vNhan.copy(s.position).project(cam); const x = vNhan.x; if (Math.abs(x) > 1.02) return; const k = cam.projectionMatrix.elements[0] / z, le = .96; let nua = s.userData.nua * k; if (nua > le) { s.scale.multiplyScalar(le / nua); nua = le; }
        const d = Math.max(-le + nua, Math.min(le - nua, x)) - x; if (d) s.position.addScaledVector(vPhai.setFromMatrixColumn(cam.matrixWorld, 0), d / k);
    }
    function nhan(chu, nen = false) { const s = new T.Sprite(new T.SpriteMaterial({ depthTest: false, transparent: true, map: hoaTiet(512, 112, (c, w, h) => { c.font = `700 ${nen ? 46 : 44}px "Be Vietnam Pro",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const l = Math.min(w - 10, c.measureText(chu).width + 48); if (nen) { c.fillStyle = '#fff8e6'; c.beginPath(); c.roundRect((w - l) / 2, 12, l, 84, 40); c.fill(); c.fillStyle = '#5a0a10'; } else { c.lineWidth = 11; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,4,8,.9)'; c.strokeText(chu, w / 2, h / 2, w - 24); c.fillStyle = '#ffe3a0'; } c.fillText(chu, w / 2, h / 2, w - 40); }) })); s.material.map.colorSpace = T.SRGBColorSpace; s.scale.set(2.5, .547, 1); { const c = s.material.map.image.getContext('2d'); c.font = `700 ${nen ? 46 : 44}px "Be Vietnam Pro",sans-serif`; s.userData.nua = Math.min(502, c.measureText(chu).width + 48) / 512 * 1.25; } s.renderOrder = 9; canh.add(s); return s; }

    const npc = { thaydo: taoNguoi(12, '#2b2a33'), rua: taoNguoi(13, '#8a5a1a'), muoi: taoNguoi(11, '#0c8a5c', .95), e1: taoNguoi(0, '#e8980c', .66), e2: taoNguoi(9, '#f0508a', .7), e3: taoNguoi(3, '#2450b8', .62) }; let ba = null, toiN = null; const khach = new Map();
    const quayVe = (x, z, a, b) => Math.atan2(a - x, b - z);
    const vit = [0, 1, 2].map(() => dong1('vit', 0, 40, 0, 1.2, .02)), tui = [0, 1, 2].map(() => { const g = dong1('tuiloc', 0, 0, 0, 1.15, -9); const v = new T.Mesh(new T.RingGeometry(.5, .62, 32), new T.MeshBasicMaterial({ color: '#ff8a5a', transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide })); v.rotation.x = -PI / 2; canh.add(v); g.userData.v = v; return g; });
    const ong = dong1('ongque', 0, 0, 0, 1, -9, matVat({ uMo: { value: 1 } })), the = dong1('thetre', 0, 0, 0, 1, -9, ong.children[0].material), keoG = [0, 1].map(() => dong1('manhkeo', 0, 0, 0, 1, -9, ong.children[0].material)), bao = dong1('baolixi', 0, 0, 0, 1, -9, ong.children[0].material);

    // ---------- Tủ xăm: ngăn kéo rời, biển số, tờ xăm cuộn ----------
    const NG = .255, tuG = new T.Group(); tuG.position.set(C.TU.x, 0, C.TU.z); tuG.rotation.y = C.TU.quay; canh.add(tuG);
    const nganO = n => [((n - 1) % 6 - 2.5) * NG, 1.207 + (2.5 - Math.floor((n - 1) / 6)) * NG], bienSo = hoaTiet(1152, 1152, (c, w) => { const o = w / 6; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let n = 1; n <= 36; n++) { const x = ((n - 1) % 6 + .5) * o, y = (Math.floor((n - 1) / 6) + .5) * o - 20; c.fillStyle = '#e0a53a'; c.beginPath(); c.roundRect(x - 63, y - 45, 126, 90, 20); c.fill(); c.fillStyle = '#fff0cc'; c.beginPath(); c.roundRect(x - 57, y - 39, 114, 78, 15); c.fill(); c.fillStyle = '#86090f'; c.font = '900 72px Phudu,"Be Vietnam Pro",sans-serif'; c.fillText(n, x, y + 4); } }); bienSo.colorSpace = T.SRGBColorSpace; bienSo.anisotropy = 4;
    const mBien = new T.MeshBasicMaterial({ map: bienSo, transparent: true, depthWrite: false, color: '#e8d8c4' }), bien = new T.Mesh(new T.PlaneGeometry(NG * 6, NG * 6), mBien); bien.position.set(0, 1.207, .325); tuG.add(bien);
    const ngan = dong1('nganxam'), bienN = new T.Mesh(new T.PlaneGeometry(NG, NG), mBien); bienN.position.z = .028; ngan.add(bienN); tuG.add(ngan); const cuon = dong1('cuonxam', 0, 0, 0, 1, -9, ong.children[0].material);
    // ---------- Hoa mai lộc, vịt lạc, con lân, mưa xuân ----------
    const hoaG = Array.from({ length: nhe ? 12 : 22 }, () => dong1('hoaloc', 0, 0, 0, .62, -9, ong.children[0].material)), vitLac = dong1('vit', 0, 0, 0, 1.15, -9), vitMe = [2.1, 1.1, 1.05].map(ti => dong1('vit', 0, 0, 0, ti, -9));
    const MUA = nhe ? 160 : 420, gMua = new T.BufferGeometry(); { const a = new Float32Array(MUA * 12), b = new Float32Array(MUA * 8), ix = new Uint16Array(MUA * 6); for (let i = 0; i < MUA; i++) { const q = [Math.random(), Math.random(), Math.random()]; for (let j = 0; j < 4; j++) { a.set(q, (i * 4 + j) * 3); b.set([j % 2 - .5, j >> 1], (i * 4 + j) * 2); } ix.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6); } gMua.setAttribute('position', new T.BufferAttribute(a, 3)); gMua.setAttribute('goc', new T.BufferAttribute(b, 2)); gMua.setIndex(new T.BufferAttribute(ix, 1)); }
    const mMua = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, uTam: { value: new T.Vector3() }, uMua: { value: 0 } }, vertexShader: 'attribute vec2 goc;uniform float uT;uniform vec3 uTam;varying float vA;void main(){vec3 q=position;q.y=fract(q.y-uT*(.55+.25*q.x));q.x=fract(q.x+uT*.03);vec3 w=vec3(uTam.x+(q.x-.5)*22.,q.y*8.,uTam.z+(q.z-.5)*22.);vec4 v=viewMatrix*vec4(w,1.);v.x+=goc.x*.022;v.xy+=vec2(.03,.34)*goc.y;vA=goc.y*smoothstep(0.,.1,q.y);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float vA;uniform float uMua;void main(){gl_FragColor=vec4(vec3(.62,.52,.60)*vA*uMua*.55,1.);}' }), mua = new T.Mesh(gMua, mMua); mua.frustumCulled = false; mua.renderOrder = 7; mua.visible = false; canh.add(mua);

    // ---------- Máy quay ----------
    const mq = { e: new T.Vector3(0, 4, 90), n: new T.Vector3(0, 1, 84), h: PI, f: 52, moi: true }, dE = new T.Vector3(), dN = new T.Vector3(); let rung = 0, phaoCho = 0, tyLe = 1;
    const den = []; const themDen = (x, y, z, r) => den.push([x, y, z, r]); let soLua = 0; const themLua = (x, y, z, co, h) => { if (soLua < LUA) { luaP.set([x, y, z], soLua * 3); luaC.set([co, h], soLua * 2); soLua++; } };
    function co() { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1; may.setPixelRatio(Math.min(devicePixelRatio || 1, nhe ? 1.25 : 2) * tyLe); may.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cao.value = h * may.getPixelRatio() * .95; }
    const nhaSang = new Set(); let chuongG = 0, chuongV = 0, chayV = 0;

    let chua = null;
    const api = {
        /** Dựng trong lòng chùa khi lần đầu bước vào, khỏi tốn gì cho người chỉ đi ngoài làng. */
        chua() { if (!chua) { chua = dungChua(U.uCam, U.uT, { nhe }); chua.cao.value = cao.value; canh.add(chua.goc); } return chua; },
        /** Sân hội: mô-đun xuan-hoi-canh.js chỉ tải khi cần, dựng một lần. */
        hoi(dung) { if (!sanHoi) { sanHoi = dung(U.uCam, U.uT, { nhe }); canh.add(sanHoi.goc); } sanHoi.batDau(); return sanHoi; },
        /** Gói làng tới: dựng dần, ô gần người chơi trước. Mỗi khung hình chỉ chen thêm chừng nửa thời gian của một khung để đi lại không khựng. */
        async dungLang(them, gan, che = false) { // che: còn màn chờ đậy thì làm một mạch cho nhanh
            if (chiChua || coLang || daBo) return; coLang = true; Object.assign(kho, them); bayLang();
            const xa = ([k]) => { const [i, j] = k.split('_').map(Number); return Math.hypot((i + .5) * 34 - 60 - gan.x, (j + .5) * 34 - 100 - gan.z); };
            let t0 = performance.now(), muc = che ? 120 : 14;
            const nghi = async () => { const a = performance.now(); await new Promise(r => requestAnimationFrame(() => setTimeout(r))); t0 = performance.now(); if (!che) muc = Math.min(60, Math.max(14, (t0 - a) * .5)); };
            for (const [, ds] of Object.entries(o).sort((a, b) => xa(a) - xa(b))) {
                for (const _ of gopO(ds)) if (performance.now() - t0 > muc) { await nghi(); if (daBo) return; }
                await nghi(); if (daBo) return; // khối vừa xong lên card đồ hoạ ở một khung riêng
            }
        },
        cam, co, phun, toSang, dongU: U, get cho() { return may.info.render; }, rung(x) { rung = Math.max(rung, x); }, chat(x) { tyLe = x; co(); },
        thayAo(cg, a) { if (toiN) boNguoi(toiN); toiN = taoNguoi(cg, a); if (ba) boNguoi(ba); ba = taoNguoi(cg, '#7a2cb0', .96); },
        thapNha(i) { if (nhaSang.has(i)) return false; nhaSang.add(i); const n = C.nha[i], c = Math.cos(n.quay), s = Math.sin(n.quay); toSang(n.x, n.z, 11, 1, .85); toSang(n.x + s * 3, n.z + c * 3, 6, 1, 1); phun(n.cx, 1.6, n.cz, 40, { luc: 3.4, m: ['#ffd263', '#ff7a3a', '#fff1c0'] }); return true; },
        /** Tâm mặt ngăn số n của tủ xăm; ra là khoảng nhô ra trước mặt tủ, dx dy lệch theo mặt tủ. */
        nganTu(n, ra = .34, dx = 0, dy = 0) { const [x, y] = n ? nganO(n) : [0, 1.207], s = Math.sin(C.TU.quay), c = Math.cos(C.TU.quay), a = x + dx; return [C.TU.x + a * c + ra * s, y + dy, C.TU.z - a * s + ra * c]; },
        danhChuong() { chuongV = .9; chayV = 1; }, xoaSang() { du.fill(0); suaSang = true; nhaSang.clear(); },
        chieu(x, y, z) { v3.set(x, y, z).project(cam); return [(v3.x + 1) / 2 * canvas.clientWidth, (1 - v3.y) / 2 * canvas.clientHeight, v3.z < 1]; },
        /** Điểm [x, z] trên mặt đất dưới ngón tay (px, py trong khung hình); null nếu chạm lên trời. */
        chamDat(px, py) { v3.set(px / canvas.clientWidth * 2 - 1, 1 - py / canvas.clientHeight * 2, .5).unproject(cam).sub(cam.position); const t = -cam.position.y / v3.y; return t > 0 && Number.isFinite(t) ? [cam.position.x + v3.x * t, cam.position.z + v3.z * t] : null; },
        /** Điểm trên mặt đất dưới ngón tay. */
        cham(px, py) { v3.set(px / canvas.clientWidth * 2 - 1, 1 - py / canvas.clientHeight * 2, .5).unproject(cam).sub(cam.position); if (v3.y > -.02) return null; const k = -cam.position.y / v3.y; return { x: cam.position.x + v3.x * k, z: cam.position.z + v3.z * k }; },
        get huongMay() { return mq.h; }, xoayMay(d) { mq.tay = Math.max(-2.6, Math.min(2.6, (mq.tay || 0) + d)); mq.tayLuc = 2.5; }, catMay() { mq.moi = true; },
        phaoHoa() { const n = nhe ? 60 : 130, a = (Math.random() - .5) * .95 + mq.h, d = 48 + Math.random() * 22, y = 20 + Math.random() * 18, x = cam.position.x + Math.sin(a) * d, z = cam.position.z + Math.cos(a) * d, bang = [['#ffd263', '#fff1b0'], ['#ff5a6a', '#ffc4b0'], ['#7fe8c0', '#e8fff0'], ['#ff8a3a', '#ffe0a0'], ['#ff8ad0', '#ffe0f0']][Math.floor(Math.random() * 5)]; phun(x, y, z, n, { m: bang, luc: 13, len: 1.5, co: 1.35, song: 1.7, nang: 4 }); phun(x, y, z, n >> 2, { m: ['#fff6d8'], luc: 4, len: 1, co: 1.8, song: .7, nang: 2 }); U.uXuan.value = Math.min(1.3, U.uXuan.value + .14); },
        /** s: { t, toi, khach[], dich, may, lua, gio, buoc, sangQue, keo, the, bao, tui[], ba, noi } */
        ve(s, dt) {
            if (chiChua && !s.chua) return;
            const t = s.t; U.uT.value = t; den.length = 0; soLua = 0; const p = s.toi; mLua.uniforms.uGio.value += ((s.gio || 0) - mLua.uniforms.uGio.value) * Math.min(1, dt * 5); U.uXuan.value += ((s.xuan || 0) - U.uXuan.value) * Math.min(1, dt * 1.2);
            // Người chơi và khách
            if (toiN) { dang(toiN, { ti: 1, ...p, t }, dt); toiN.goc.visible = !s.anToi; const ten = p.tay; if (ten && ten !== 'ongtre') { const d = dauLua(toiN, ten); if (ten === 'longden') themDen(d.x, d.y, d.z, 7.5 + Math.sin(t * 5) * .15); else if (ten === 'motnen') themDen(d.x, d.y + .1, d.z, 5.5); else if (p.lua > 0) { const l = p.lua, b = p.bung > 0 ? 1.5 : 1; themLua(d.x, d.y + .02, d.z, (.42 + .5 * l) * b, 1); themDen(d.x, d.y + .25, d.z, (5 + 6 * l) * (b > 1 ? 1.25 : 1) * (1 + Math.sin(t * 13) * .015)); if (Math.random() < dt * 14 * l) phun(d.x, d.y + .15, d.z, 1, { m: ['#ffb347'], luc: .5, len: 1, co: .06, song: .8, nang: -.6 }); } else if (Math.random() < dt * 9) phun(d.x, d.y, d.z, 1, { m: ['#30262a'], luc: .2, len: .6, co: .35, song: 1.6, nang: -.2 }); } }
            if (s.minhTen && !tenMinh) tenMinh = nhan('Bạn'); if (tenMinh) { tenMinh.visible = !!s.minhTen && !s.anToi; tenMinh.position.set(p.x, (s.khach || []).some(q => q.ten && Math.hypot(q.x - p.x, q.z - p.z) < 3) ? 2.4 : 1.95, p.z); } vongMinh.visible = !!s.minh; if (s.minh) { vongMinh.position.set(p.x, .06, p.z); vongMinh.scale.setScalar(1 + Math.sin(t * 3) * .04); }
            const co2 = new Set(); for (const q of s.khach || []) {
                co2.add(q.id); let n = khach.get(q.id); if (n && (n.cg !== q.cg || n.ao !== q.ao)) { boNguoi(n); n = null; } if (!n) { n = taoNguoi(q.cg, C.ao[q.ao][1], q.ti || 1); n.ao = q.ao; if (q.ten) n.ten = nhan(q.ten); khach.set(q.id, n); }
                dang(n, { ...q, t }, dt); if (q.tay) { const d = dauLua(n, q.tay); if (q.den === false) { if (q.tay !== 'longden') themLua(d.x, d.y, d.z, .5, q.hat); } else if (q.tay === 'longden') themDen(d.x, d.y, d.z, 6.5); else if (q.lua > 0) { themLua(d.x, d.y, d.z, .4 + .5 * q.lua, q.hat ?? 2 + q.id); themDen(d.x, d.y + .2, d.z, 5 + 5 * q.lua); } } n.ten?.position.set(q.x, 1.95 + (q.cao || 0), q.z);
                if (q.noi !== n.noi) { if (n.loi) { canh.remove(n.loi); n.loi.material.map.dispose(); n.loi.material.dispose(); n.loi = null; } n.noi = q.noi; if (q.noi) n.loi = nhan(q.noi, true); } if (n.loi) n.loi.position.set(q.x, 2.45 + (q.cao || 0), q.z);
            }
            for (const [id, n] of khach) if (!co2.has(id)) { boNguoi(n); khach.delete(id); }
            // Người trong làng
            const nho = (n, x, z, h, them = {}) => { n.goc.visible = Math.hypot(x - p.x, z - p.z) < 46; if (n.goc.visible) dang(n, { x, z, h, t, ...them }, dt); };
            nho(npc.thaydo, -10.1, -46.5, .95); nho(npc.rua, -5.3, -10.9, quayVe(-5.3, -10.9, p.x, p.z), { dang: s.buoc === 'lua' ? 'giu' : '' }); nho(npc.muoi, 7.95, -18.6, PI + .75, { dang: s.buoc === 'muoi' ? 'giu' : '' });
            const ss = s.sucsac; for (const [i, k] of ['e1', 'e2', 'e3'].entries()) { const a = -.8 + i * .8; if (!ss) { npc[k].goc.visible = false; continue; } const x = ss.x + ss.nx * (1.9 + (i === 1 ? .35 : 0)) + ss.dx * a * 1.15, z = ss.z + ss.nz * (1.9 + (i === 1 ? .35 : 0)) + ss.dz * a * 1.15; nho(npc[k], x, z, quayVe(x, z, p.x, p.z), { tay: i === 1 ? 'ongtre' : '', dang: s.nhip ? 'vui' : '', t: t + i * .3 }); if (npc[k].goc.visible && s.nhip) npc[k].goc.position.y = Math.abs(Math.sin(t * 6 + i)) * .12; }
            if (ba) nho(ba, 1.9, 90.2, quayVe(1.9, 90.2, p.x, p.z), { dang: s.ba || '' });
            for (const [i, v] of vit.entries()) { const a = t * .06 + i * .34; v.position.set(Math.cos(a) * 9, .02 + Math.sin(t * 2 + i) * .02, 40 + Math.sin(a) * 12); v.rotation.y = -a; }
            // Lửa cố định: bồn lửa đình, nến bàn thờ, đèn đá đã thắp
            const ngoai = s.chua?.ngoai && sanHoi; if (sanHoi) { sanHoi.goc.visible = !!ngoai; if (ngoai) { s.chua.de = s.chua.xuyen && !s.anToi && Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < 16 ? { x: p.x, y: 1.05, z: p.z } : null; sanHoi.ve(s.chua, t, themLua); } } U.uNgay.value = ngoai ? (s.chua.hoi === 'thu' && s.chua.dem ? 0 : 1) : s.chua?.ngayNgoai && p.z > Z0 + .1 ? 1 : 0;
            if (chua) { chua.goc.visible = !!s.chua && !ngoai; if (s.chua && !ngoai) { const c = s.chua; c.x = p.x; c.z = p.z - Z0; chua.cao.value = cao.value; chua.ve(c, t, dt, themLua, (x, y, z) => phun(x, y + .05, z, 10, { m: ['#ffd263', '#fff1c0'], luc: .7, len: .9, co: .07, song: .8, nang: .5 })); themDen(0, 3.2, Z0 - 8.4, 9.5 + 3 * c.sang); themDen(-2.4, 2.6, Z0 - 11.4, 5 + 2 * c.sang); themDen(2.4, 2.6, Z0 - 11.4, 5 + 2 * c.sang); themDen(0, 3, Z0 - 3, 7); } }
            if (s.lang !== false && !s.chua) { themLua(-3.9, 1.45, -12.4, 2.5, 7); themLua(-3.75, 1.3, -12.2, 1.7, 9); themDen(-3.9, 2.1, -12.4, 10.5 + Math.sin(t * 9) * .3); if (Math.random() < dt * 12) phun(-3.9, 1.8, -12.4, 1, { m: ['#ff9a3a', '#ffd263'], luc: .7, len: 2, co: .08, song: 1.5, nang: -.5, rong: .7 }); }
            if (s.tho) { for (const x of [-1.05, 1.05]) themLua(x, 1.86, 93.25, .34, 11 + x); themDen(0, 2.3, 93, 9); }
            if (s.nhang > 0) { if (Math.random() < dt * 9 * s.nhang) phun((Math.random() - .5) * .8, 2.3, -50 + (Math.random() - .5) * .8, 1, { m: ['#3a2a2c', '#33302f'], luc: .12, len: .55, co: .8, song: 3.4, nang: -.05 }); themDen(0, 2.2, -50, 6); }
            // Cận cảnh thì thắp thêm một ngọn phía người xem để mặt nhân vật không chìm trong tối
            if (s.may && (s.may.f || 60) <= 50) { const { e, n } = s.may; themDen(n[0] + (e[0] - n[0]) * .5, n[1] + 1.1, n[2] + (e[2] - n[2]) * .5, 5.4); }
            // Chuông
            chuongV += (-chuongG * 26 - chuongV * .55) * dt; chuongG += chuongV * dt; chayV = Math.max(0, chayV - dt * 2.4); if (chuong) { chuong.userData.k.chuong.rotation.x = chuongG * .16; chuong.userData.k.chay.rotation.x = Math.sin(chayV * PI) * -.32; }
            // Đồ cận cảnh
            const dat3 = (g, v) => { if (!v) { g.position.y = -9; return; } g.position.set(v.x, v.y, v.z); g.rotation.set(v.rx || 0, v.ry || 0, v.rz || 0); g.scale.setScalar(v.ti || 1); }; dat3(ong, s.ong); dat3(the, s.the); dat3(keoG[0], s.keo?.[0]); dat3(keoG[1], s.keo?.[1]); dat3(bao, s.bao); dat3(cuon, s.cuon);
            bien.visible = !!s.tu; ngan.visible = !!s.tu?.n; if (ngan.visible) { const [x, y] = nganO(s.tu.n); ngan.position.set(x + (s.tu.lac || 0), y, .33 + .3 * (s.tu.mo || 0)); ngan.rotation.set(0, 0, (s.tu.lac || 0) * 2); const o = bienN.geometry.attributes.uv, a = (s.tu.n - 1) % 6 / 6, b = 1 - Math.floor((s.tu.n - 1) / 6) / 6; o.array.set([a, b, a + 1 / 6, b, a, b - 1 / 6, a + 1 / 6, b - 1 / 6]); o.needsUpdate = true; }
            { let i = 0; if (s.hoa) for (const q of s.hoa) { if (i >= hoaG.length) break; if (Math.hypot(q.x - p.x, q.z - p.z) > 34) continue; const g = hoaG[i++]; g.position.set(q.x, .72 + Math.sin(t * 2.4 + q.i) * .09, q.z); g.rotation.y = t * 1.9 + q.i * .7; } for (; i < hoaG.length; i++) hoaG[i].position.y = -9; }
            { const v = s.vit; if (!v) { vitLac.position.y = -9; for (const g of vitMe) g.position.y = -9; } else { const nh = Math.abs(Math.sin(t * (v.theo && !v.xong ? 11 : 4))) * .07; vitLac.position.set(v.x, .03 + nh, v.z); vitLac.rotation.set(0, v.h || 0, Math.sin(t * 11) * .08); vitMe.forEach((g, i) => { const a = i * 2.2 + (v.xong ? t * 1.5 : 0), r = i ? .85 : 0; g.position.set(v.mx + Math.cos(a) * r, .03 + (v.xong ? Math.abs(Math.sin(t * 7 + i)) * .16 : 0), v.mz + Math.sin(a) * r); g.rotation.y = quayVe(v.mx, v.mz, p.x, p.z) + (i ? Math.sin(t + i) * .5 : 0); }); } }
            if (lan) { const l = s.lan; if (!l) lan.position.y = -9; else { const k = lan.userData.k, n = t * (5 + 3 * l.hang), e = .35 + .65 * l.hang, nh = Math.max(0, Math.sin(n)) ** 2; lan.position.set(l.x + Math.sin(t * 1.1) * .5 * e, nh * .34 * e + (l.nhay || 0), l.z); lan.rotation.set(-(l.nhay || 0) * .5, l.h + Math.sin(t * 1.7) * .4 * e, 0); k.dau.rotation.set(Math.sin(n) * .26 * e - .06 - (l.nhay || 0) * .4, Math.sin(n * .5) * .4 * e, Math.sin(n * .5 + 1) * .22 * e); k.ham.rotation.x = .1 + Math.max(0, Math.sin(n * 2)) * .42; k.than.rotation.set(0, Math.sin(n * .5 - .6) * .1 * e, Math.sin(n - .7) * .05 * e); k.duoi.rotation.set(Math.sin(n * 1.3) * .2, 0, Math.sin(n * 2) * .5); for (let i = 0; i < 4; i++) k['c' + i].rotation.x = Math.sin(n + (i % 3 ? 3.14 : 0)) * .55 * e; } }
            mMua.uniforms.uMua.value += ((s.mua ? 1 : 0) - mMua.uniforms.uMua.value) * Math.min(1, dt * .8); mua.visible = mMua.uniforms.uMua.value > .02; if (mua.visible) mMua.uniforms.uTam.value.set(cam.position.x * .4 + p.x * .6, 0, cam.position.z * .4 + p.z * .6);
            tui.forEach((g, i) => { const v = s.tui?.[i]; dat3(g, v && { ...v, ry: t * 1.4 + i, rz: Math.sin(t * 2 + i) * .2 }); g.userData.v.visible = !!v; if (v) { g.userData.v.position.set(v.x, .07, v.z); g.userData.v.scale.setScalar(.7 + v.y * .16); } });
            moc.visible = !!s.dich; if (s.dich) { moc.position.set(s.dich.x, .02, s.dich.z); moc.children[1].scale.setScalar(1 + Math.sin(t * 3) * .07); }
            // Hiện sơn theo bước chân
            if (s.laySang) toSang(p.x, p.z, s.laySang, .86, 0); if (suaSang && (api.lan = (api.lan || 0) + 1) % (nhe ? 6 : 3) === 0) { bangSang.needsUpdate = true; suaSang = false; }
            if (s.canhHoa && Math.random() < dt * 8) phun(p.x + (Math.random() - .5) * 14, 4.5, p.z + (Math.random() - .5) * 14, 1, { m: ['#a83a5a', '#b87a1a'], luc: .5, len: -.3, co: .13, song: 4, nang: .25 });
            if (s.gio > .3) for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { phun(p.x - 5 + Math.random() * 3, .5 + Math.random() * 2.4, p.z + (Math.random() - .5) * 9, 1, { m: ['#6a4a2a', '#59606e'], luc: .4, len: .1, co: .09, song: 1.1, nang: 0 }); H.v[H.i * 3] = 8; }
            if (s.xuan > 0 && !nhe) for (let i = 0; i < 3; i++) if (Math.random() < dt * 16) { const n = C.nha[Math.floor(Math.random() * C.nha.length)]; phun(n.x + (Math.random() - .5) * 7, 1 + Math.random() * 2, n.z + (Math.random() - .5) * 7, 1, { m: ['#ffb347', '#ff7a3a', '#ffd263'], luc: .3, len: 1.1, co: .34, song: 5, nang: -.15 }); }
            if (s.phao && (phaoCho -= dt) < 0) { phaoCho = (s.may ? .1 : .28) + Math.random() * (s.may ? .28 : .6); api.phaoHoa(); s.no?.(); }
            hatChay(dt); gLua.setDrawRange(0, soLua); gLua.attributes.position.needsUpdate = gLua.attributes.co.needsUpdate = true;
            den.sort((a, b) => Math.hypot(a[0] - p.x, a[2] - p.z) - Math.hypot(b[0] - p.x, b[2] - p.z)); denU.phang.fill(0); den.slice(0, DEN).forEach((d, i) => denU.phang.set(d, i * 4));
            // Máy quay
            const doc = cam.aspect < 1, hep = Math.max(0, .75 - cam.aspect), em = mq.moi ? 1 : 1 - Math.exp(-dt * (s.may ? s.may.em || 3.6 : 5)); let f = doc ? 60 : 50;
            if (p.z > 87.5 && !s.may) { const q = Math.atan2(Math.sin(-mq.h), Math.cos(-mq.h)); mq.h = mq.moi ? 0 : mq.h + q * (1 - Math.exp(-dt * 4)); } if (s.may) { const m = s.may, l = m.xa && doc ? 1 + hep * m.xa : 1; dE.set(m.n[0] + (m.e[0] - m.n[0]) * l, m.n[1] + (m.e[1] - m.n[1]) * l, m.n[2] + (m.e[2] - m.n[2]) * l); dN.set(...m.n); f = m.f || f; mq.h = Math.atan2(dN.x - dE.x, dN.z - dE.z); if (s.nhin) { const a = dN.x - dE.x, b = dN.z - dE.z, c1 = Math.cos(s.nhin[0]), s1 = Math.sin(s.nhin[0]); dN.x = dE.x + a * c1 + b * s1; dN.z = dE.z - a * s1 + b * c1; dN.y += s.nhin[1] * Math.hypot(a, b); } if (s.chua && !s.chua.ngoai) dE.x = Math.max(-7.6, Math.min(7.6, dE.x)); }
            else { mq.tayLuc = Math.max(0, (mq.tayLuc || 0) - dt); if (!mq.tayLuc) mq.tay = (mq.tay || 0) * (1 - Math.min(1, dt * 2)); if (p.v > .4) { let q = p.h - mq.h; q = Math.atan2(Math.sin(q), Math.cos(q)); if (s.dan || Math.abs(q) < 2.5) mq.h += q * (1 - Math.exp(-dt * 1.5)); } if (mq.moi && p.z <= 87.5) mq.h = p.h; const h = mq.h + (mq.tay || 0), dn = mq.dn = (mq.dn || 0) + (Math.min(6, s.doan || 0) - (mq.dn || 0)) * Math.min(1, dt), y = 3.5 + hep * 1.7 + dn * .32; let d = 6.3 + hep * 3.4 + dn * .42; for (let i = 0; i < 7 && vatChan.some(([x, z, r]) => [1, .6].some(k => Math.hypot(p.x - Math.sin(h) * d * k - x, p.z - Math.cos(h) * d * k - z) < r * (k < 1 ? .8 : 1))); i++) d *= .82; dE.set(p.x - Math.sin(h) * d, y, p.z - Math.cos(h) * d); dN.set(p.x + Math.sin(h) * 1.7, 1.35, p.z + Math.cos(h) * 1.7); if (p.z > 86.5) { dE.y = 2.6; dE.x = p.x - Math.sin(h) * 4.6; dE.z = p.z - Math.cos(h) * 4.6; } }
            mq.e.lerp(dE, em); mq.n.lerp(dN, em);
            // Máy quay không chui vào thân cây: chạm thân nào thì trượt vòng ra ngoài thân ấy
            if (!s.may) for (const [x, z, r] of thanCay) { const a = mq.e.x - x, b = mq.e.z - z, l = Math.hypot(a, b); if (l < r) { const k = r / (l || 1); mq.e.x = x + a * k; mq.e.z = z + b * k; } }
            mq.f += (f - mq.f) * em; mq.lx = (mq.lx || 0) + ((s.lech?.[0] || 0) - (mq.lx || 0)) * em; mq.ly = (mq.ly || 0) + ((s.lech?.[1] || 0) - (mq.ly || 0)) * em; { const w = canvas.width, h = canvas.height; if (Math.abs(mq.lx) + Math.abs(mq.ly) > .002) cam.setViewOffset(w, h, mq.lx * w, mq.ly * h, w, h); else if (cam.view?.enabled) cam.clearViewOffset(); } mq.moi = false; rung = Math.max(0, rung - dt * 2); const r = rung * rung * .12; cam.position.set(mq.e.x + (Math.random() - .5) * r, mq.e.y + (Math.random() - .5) * r, mq.e.z); cam.lookAt(mq.n); if (cam.fov !== mq.f) { cam.fov = mq.f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); troi.position.copy(cam.position);
            giuNhan(tenMinh); for (const n of khach.values()) { giuNhan(n.ten); giuNhan(n.loi); }
            may.render(canh, cam);
        },
        chup() { return canvas.toDataURL('image/jpeg', .9); }, kichThuoc(w, h) { mq.lx = mq.ly = 0; cam.clearViewOffset(); may.setPixelRatio(1); may.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cao.value = h * .95; },
        bo() { daBo = true; for (const n of [toiN, ba, ...khach.values(), ...Object.values(npc)]) if (n) boNguoi(n); for (const g of bo) g.dispose(); chua?.bo(); sanHoi?.bo(); for (const x of [vongMinh.geometry, vongMinh.material, chung, dat.material, dat.geometry, troi.material, troi.geometry, datTex, bangSang, bangNhieu, mLua, mHat, gLua, gHat, mMoc, mBong, gBong]) x.dispose(); may.dispose(); may.forceContextLoss(); }
    };
    co(); return api;
}
