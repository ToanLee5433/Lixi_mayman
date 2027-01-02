// Toàn cảnh hội chùa Keo: tam quan, hồ trước chùa, sân, chùa Hộ, hành lang, gác chuông, người xem, trò hội xuân và đám rước hội thu.
// Nguồn thứ tự đám rước, thuyền cò cốc, chèo cạn: dsvh.gov.vn/le-hoi-chua-keo-1348. Trò hội xuân: chuakeo.com.vn (lễ khai chỉ 2026).
// Số gian và số đo lấy từ chuakeo.com.vn (tổng thể, tam quan, chùa Phật, đền Thánh, gác chuông) và dsvh.gov.vn; 1 đơn vị = 1/0,7 mét.
// Dựng bằng mã, đặt xa làng và xa gian chùa; chỉ tải khi đi lễ hoặc xem hội.
// Nhà cửa, sân, hồ, cây nằm ở xuan-keo-nha.js; tệp này lo trời, nước, người và trò hội.
import * as T from './three.js?v=188';
import { tho, hop, tien, tru, cau, ong, cung } from './xuan-chua.js?v=cd27';
import { dungKeo } from './xuan-keo-nha.js?v=cd27';
import { bayDen, baySoSinh, bayPhat } from './xuan-den-bay.js?v=cd27';

export const ZH = -600;
const PI = Math.PI;

const chung = `uniform vec3 uCam;uniform float uT,uDem;varying vec3 vW,vN;
vec3 chanTroi(){return mix(vec3(.62,.74,.86),vec3(.012,.017,.045),uDem);}
vec3 suong(vec3 c,vec3 W){float d=max(0.,length(W-uCam)-45.);return mix(c,chanTroi(),1.-exp(-d*d*.000028));}
vec3 denLong(vec3 W,vec3 N){vec3 a=vec3(0.);for(int i=0;i<6;i++){vec3 L=vec3(i<2?0.:i<4?-9.:9.,2.6,${ZH}.+(i<2?float(i)*14.-18.:(i==2||i==4)?-7.:-14.));vec3 v=L-W;float q=dot(v,v);a+=vec3(1.,.55,.2)*(max(dot(N,v/sqrt(q+.01)),0.)*.8+.2)*(5./(3.+q*.35));}return a;}`;
const vs = `attribute vec4 aC;varying vec3 vC,vW,vN;varying float vK;uniform float uT;
#ifdef CAT
attribute vec3 aO;uniform vec3 uCam,uDe;varying float vMo,vNho; // aO: tâm x, z và đỉnh của vật nhỏ chứa đỉnh này
#endif
void main(){
#ifdef CAT
vMo=0.;vNho=step(.001,aO.z);
if(vNho>.5){vec3 o=(modelMatrix*vec4(aO.x,aO.z,aO.y,1.)).xyz;vec2 a=uDe.xz-uCam.xz,f=o.xz-uCam.xz;float L=max(length(a),.01),t=dot(f,a)/L;if(t>0.&&t<L-.35&&o.y>mix(uCam.y,uDe.y,t/L)-.9)vMo=1.-smoothstep(.6,1.15,length(f-a*(t/L)));}
#endif
vK=aC.a;vC=pow(aC.rgb/255.,vec3(2.2));vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);
if(vK>6.5&&vK<7.5){w.x+=sin(uT*2.1+w.x*1.7+w.y*2.3)*.06;w.z+=cos(uT*1.7+w.x*2.1+w.y)*.09;}vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
// k: 0 mờ, 1 bóng, 2 vàng, 3 tự sáng, 4 gạch lát, 5 mái ngói, 6 gỗ, 7 vải và lá bay, 8 đá, 9 cỏ
// Hạt nhiễu lấy từ một ảnh 128x128 dựng sẵn: một lần đọc ảnh thay cho bốn phép sin, card yếu đỡ hẳn
const fs = `${chung}varying vec3 vC;varying float vK;uniform sampler2D uOn;
float nh(vec2 q){return texture2D(uOn,(q+.5)/128.).r;}
float on(vec2 q){vec2 i=floor(q),f=fract(q);return texture2D(uOn,(i+f*f*(3.-2.*f)+.5)/128.).r;}
#ifdef CAT
uniform vec3 uDe; // ngang ngực người đi
varying float vMo,vNho;
#endif
void main(){
#ifdef CAT
// Vật nhỏ, mảnh (cột, ngựa, cây) mờ nguyên cả vật; mảng lớn (mái, tường) chỉ mở đúng hình nón từ máy tới người đi (rộng dần về phía dê),
// mở hẳn ở giữa, chỉ viền hẹp là lấm tấm: mở rộng thì cột mái bên đường tan thành đám chấm nhiễu
float mo=vMo;
if(vNho<.5&&vW.y>uDe.y-.4){vec3 a=uDe-uCam,f=vW-uCam;float L=length(a),t=dot(f,a)/L;if(t<L-.4&&t>-1.){float q=length(f-a*(t/L)),r=.18+.55*clamp(t/L,0.,1.);mo=max(1.-smoothstep(r,r+.3,q),1.-smoothstep(1.3,1.8,length(f)));}}
if(mo>0.&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))<mo*1.01)discard;
#endif
float k=floor(vK+.5);vec3 c=vC,N=normalize(vN),V=normalize(uCam-vW);
vec3 Q=vW-vec3(0.,0.,${ZH}.);float xa=smoothstep(55.,12.,length(uCam-vW));
if(k==4.){ // gạch vuông nung đỏ, mạch vữa xám, viên đậm viên nhạt, chỗ ám rêu
vec2 g=Q.xz/.3;g.x+=.5*mod(floor(g.y),2.);vec2 f=abs(fract(g)-.5);float mach=smoothstep(.43,.48,max(f.x,f.y));
c*=1.+xa*(nh(floor(g))-.5)*.34;c=mix(c,vec3(.23,.2,.17),mach*xa*.7);c*=.86+.28*on(Q.xz*.45);}
else if(k==5.){ // ngói mũi hài: từng hàng so le, mép tròn đổ bóng, loang rêu
float u=abs(N.x)>abs(N.z)?Q.z:Q.x,h=Q.y*7.;
float uu=u*6.5+.5*mod(floor(h),2.),hh=h+abs(fract(uu)-.5)*.5;float hang=fract(hh);
c*=1.+xa*((nh(vec2(floor(uu),floor(hh)))-.5)*.3+.28*smoothstep(.15,.75,hang)-.4*smoothstep(.76,1.,hang)-.07);
float reu=on(vec2(u*3.3,Q.y*5.5))*.6+on(vec2(u*7.,Q.y*11.))*.4;c=mix(c,vec3(.09,.065,.035),smoothstep(.62,.9,reu)*.38); // rêu lấm tấm, không loang thành vệt
c=mix(c,vec3(.34,.16,.06),smoothstep(.66,.95,on(vec2(u*4.+7.,Q.y*6.5)))*.2);
if(dot(N,V)<0.){float t=u*3.2,m=1.-smoothstep(.12,.45,fwidth(t));c=vec3(.085,.045,.024)*(.9+.24*m*(smoothstep(.22,.34,abs(fract(t)-.5))-.4));}}
else if(k==6.){ // gỗ lim để mộc: thớ dọc, chỗ bạc màu
float u=(Q.x+Q.z)*11.,t=on(vec2(u,Q.y*1.3))*.7+on(vec2(u*3.,Q.y*3.))*.3;c*=.74+.52*mix(.5,t,.35+.65*xa);
c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*1.25,smoothstep(.55,.9,on(Q.xz*1.7+Q.y*2.1))*.4);}
else if(k==8.){ // đá và vữa cũ: lấm tấm, ố chân
float t=on(Q.xz*9.+Q.y*7.),v=on(Q.xz*1.4+Q.y*3.5);c*=.84+.3*mix(.5,t,xa);c=mix(c,vec3(.08,.085,.06),smoothstep(.56,.86,v)*.34);}
else if(k==9.){ // cỏ: mảng đậm nhạt
float t=on(Q.xz*.8),m=on(Q.xz*6.5);c*=.72+.34*t+.3*mix(.5,m,xa);c=mix(c,vec3(.2,.17,.07),smoothstep(.62,.9,on(Q.xz*.27+3.))*.35);}
if(!gl_FrontFacing)N=-N;
vec3 S=normalize(vec3(.45,.75,.5));float nang=max(dot(N,S),0.),tr=N.y*.5+.5,bong=mix(.62,1.,smoothstep(-.1,1.1,vW.y));
vec3 ngay=c*(mix(vec3(.34,.27,.22),vec3(.52,.60,.76),tr)+vec3(1.,.86,.62)*nang*.95)*bong;
vec3 o=ngay;
if(uDem>.002)o=mix(ngay,c*(vec3(.045,.055,.120)+vec3(.09,.11,.20)*max(dot(N,normalize(vec3(-.5,.7,.3))),0.)+denLong(vW,N)*.9)*bong,uDem); // ban ngày khỏi tính đèn lồng
if(k==1.||k==2.){float s=pow(max(dot(N,normalize(S+V)),0.),k==2.?20.:44.);o+=vec3(1.,.82,.45)*s*(k==2.?.55:.18)*(1.-uDem*.6);if(k==2.)o+=c*.12;}
if(k==3.)o=c*(1.1+.25*uDem+.06*sin(uT*7.+vW.x*4.));
gl_FragColor=vec4(suong(o,vW),1.);
#include <colorspace_fragment>
}`;
const nuocFS = `${chung}
void main(){vec2 p=vW.xz;vec3 V=normalize(uCam-vW);
float a=sin(p.x*2.3+uT*1.1)+sin(p.y*3.1-uT*.8+p.x)+sin((p.x+p.y)*1.4+uT*.6);vec3 N=normalize(vec3(cos(p.x*2.3+uT*1.1)*.016+cos((p.x+p.y)*1.4+uT*.6)*.012,1.,cos(p.y*3.1-uT*.8+p.x)*.018));
float fr=pow(1.-max(dot(N,V),0.),3.);vec3 ngay=mix(vec3(.048,.082,.043),vec3(.42,.55,.62),fr*.9+.07)*(.985+.008*a);
vec3 R=reflect(-V,N);float trang=pow(max(dot(R,normalize(vec3(-.30,.20,-.93))),0.),400.);vec3 dem=mix(vec3(.004,.012,.030),vec3(.02,.035,.085),fr)+vec3(.9,.85,.6)*trang*.09+vec3(1.,.5,.15)*pow(max(0.,sin(p.x*1.05)*sin(p.y*.9+uT*.4)),8.)*(.10+.08*max(0.,a))*(1.-smoothstep(9.,16.,abs(p.x)));
// Bóng tam quan nội, hai cổng đá, hàng cây và hai lá cờ bờ Bắc in xuống hồ trước: dò theo tia phản chiếu, không vẽ cảnh lần hai
float zz=vW.z-(${ZH}.);
if(zz>3.&&zz<30.&&R.z<-.02){float s=(zz-1.5)/-R.z,h=s*R.y+a*.11,x=p.x+s*R.x+a*.05,ax=abs(x),m=0.;vec3 b=vec3(.028,.055,.022);
if(h<1.5+.55*sin(x*1.7)+.4*sin(x*.63+2.)&&ax<40.)m=1.;
if(abs(ax-16.)<1.2&&h<3.3){b=vec3(.15,.14,.12);m=1.;}
if(ax<3.9&&h<2.4){b=vec3(.06,.034,.02);m=1.;}else if(ax<4.7&&h>=2.4&&h<4.4-max(0.,ax-2.6)*1.1){b=vec3(.17,.055,.028);m=1.;}
if(abs(ax+a*.05-9.6)<.16&&h<12.5){b=vec3(.12,.09,.07);m=.32;}
if(h>11.1&&h<12.4){if(x>9.7&&x<11.5){b=vec3(.45,.025,.018);m=1.;}else if(x>-9.4&&x<-7.9){b=mix(vec3(.03,.09,.34),vec3(.6,.4,.02),step(.5,fract(x*1.7)));m=1.;}}
ngay=mix(ngay,b,m*.62*(1.-fr*.35));}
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
/** Ngựa thờ bằng gỗ sơn: mình, cổ, đầu, bốn chân có khuỷu và móng, bờm, đuôi, yên phủ gấm, dây cương, tua đỏ, bệ bốn bánh. Mặt quay về +z.
 *  yen: màu da yên (lót đỏ khi khác đỏ). Đây là bản tạm, luồng đền Thánh dựng bản kỹ hơn thì thay nguyên hàm này. */
function nguaTho(t, mau, bom, yen) {
    const VANG_ = '#f0b448', DO = '#c01a14', GO_ = '#5a2a14';
    const E = (x, y, z, rx, ry, rz, c = mau, k = 1, rot) => t.them(cau(14), c, k, { p: [x, y, z], s: [rx, ry, rz], r: rot });
    const O = (ds, rr, c = mau, k = 1, seg = 9) => t.them(ong(ds, rr, seg), c, k);
    // bệ gỗ, lan can thấp, bốn bánh xe
    t.them(hop(.86, .1, 1.5), GO_, 1, { p: [0, .26, 0] }); t.them(hop(.92, .03, 1.56), VANG_, 2, { p: [0, .32, 0] });
    for (const x of [-.46, .46]) for (const z of [-.5, .5]) { t.them(tru(.17, .17, .07, 14), GO_, 1, { p: [x + .035, .17, z], r: [0, 0, PI / 2] }); t.them(cau(8), VANG_, 2, { p: [x * 1.09, .17, z], s: [.04, .05, .05] }); }
    // thân: mông, bụng, ngực liền một khối
    O([[0, 1.24, -.46], [0, 1.2, -.2], [0, 1.18, .08], [0, 1.24, .36]], u => .225 + .035 * Math.cos(u * PI * 2), mau, 1, 12);
    E(0, 1.25, -.44, .245, .255, .25); E(0, 1.24, .34, .225, .265, .22);
    // bốn chân: đùi, khuỷu, ống, móng; chân sau gập khoeo
    for (const x of [-.13, .13]) {
        O([[x, 1.2, .34], [x, .9, .37], [x, .84, .37]], u => .095 - .045 * u); E(x, .84, .375, .055, .06, .058); O([[x, .84, .37], [x, .6, .36], [x, .43, .37]], .036); t.them(tru(.07, .052, .09, 10), '#181210', 1, { p: [x, .33, .38] });
        O([[x, 1.22, -.4], [x * 1.05, .98, -.34], [x * 1.05, .8, -.5]], u => .12 - .07 * u); E(x * 1.05, .8, -.5, .055, .062, .06); O([[x * 1.05, .8, -.5], [x * 1.05, .6, -.47], [x * 1.05, .43, -.44]], .036); t.them(tru(.07, .052, .09, 10), '#181210', 1, { p: [x * 1.05, .33, -.43] });
    }
    // cổ vươn cong, đầu cúi nhẹ, mõm, tai, mắt, lỗ mũi
    O([[0, 1.32, .34], [0, 1.58, .52], [0, 1.82, .6], [0, 2.0, .63]], u => .185 - .08 * u, mau, 1, 12);
    O([[0, 2.02, .6], [0, 1.94, .74], [0, 1.8, .86], [0, 1.72, .91]], u => .125 - .062 * u + .012 * Math.sin(u * PI * 3), mau, 1, 12);
    E(0, 2.01, .62, .115, .125, .125); E(0, 1.72, .905, .068, .064, .072);
    for (const s of [-1, 1]) { t.them(tien([[0, 0], [.04, 0], [.026, .08], [0, .15]], 8), mau, 1, { p: [s * .07, 2.09, .57], r: [-.25, 0, -s * .22] }); E(s * .102, 2.0, .68, .018, .024, .03, '#120a06', 1); E(s * .106, 2.01, .69, .006, .007, .007, '#ffffff', 2); E(s * .038, 1.72, .97, .014, .018, .014, '#2a1210', 0); }
    // bờm rủ dọc gáy, chỏm trán, đuôi dài
    for (let i = 0; i < 12; i++) { const u = i / 11, y = 2.08 - .66 * u, z = .54 - .32 * u - .03 * Math.sin(u * PI); O([[0, y, z], [(i % 2 ? .07 : -.07), y - .07, z - .1], [(i % 2 ? .1 : -.1), y - .2, z - .12]], v => .045 - .032 * v, bom, 7, 5); }
    O([[0, 2.14, .63], [0, 2.12, .73], [0, 2.02, .79]], v => .04 - .03 * v, bom, 7, 5);
    for (const x of [-.04, 0, .04]) O([[x * .4, 1.36, -.62], [x * 1.4, 1.34, -.82], [x * 2.2, 1.02, -.86], [x * 2.6, .66, -.8]], v => .055 * Math.sin(Math.PI * (.15 + .8 * v)) + .008, bom, 7, 6);
    // yên phủ gấm đỏ viền vàng, tua hai bên
    t.them(cau(16), yen || DO, 1, { p: [0, 1.3, -.05], s: [.285, .2, .34] }); O(cung(20, u => { const a = u * PI; return [Math.cos(a) * .285, 1.24 + Math.sin(a) * .25, .27]; }), .018, VANG_, 2, 5); O(cung(20, u => { const a = u * PI; return [Math.cos(a) * .285, 1.24 + Math.sin(a) * .25, -.37]; }), .018, VANG_, 2, 5);
    for (const s of [-1, 1]) { t.them(hop(.025, .36, .58), yen || DO, 1, { p: [s * .275, 1.14, -.05] }); if (yen) t.them(hop(.018, .41, .64), DO, 1, { p: [s * .264, 1.13, -.05] });
        // dây cương vàng từ hàm thiếc vòng về yên
        O([[s * .075, 1.74, .88], [s * .15, 1.76, .62], [s * .2, 1.6, .3], [s * .17, 1.48, .1]], .012, VANG_, 2, 5); t.them(hop(.035, .035, .62), VANG_, 2, { p: [s * .278, .955, -.05] }); t.them(cau(10), VANG_, 2, { p: [s * .29, 1.17, -.05], s: [.02, .11, .11] }); for (let k = -2; k <= 2; k++) t.them(ong([[s * .28, .94, -.05 + k * .12], [s * .29, .82, -.05 + k * .12]], v => .012 + .012 * v, 5), DO, 7); }
    t.them(cau(12), '#8a1008', 1, { p: [0, 1.5, -.08], s: [.15, .07, .22] }); O([[-.14, 1.47, .11], [0, 1.6, .13], [.14, 1.47, .11]], .03, VANG_, 2, 6); O([[-.16, 1.47, -.27], [0, 1.6, -.3], [.16, 1.47, -.27]], .03, VANG_, 2, 6);
    // dây cương, đai ngực có nhạc vàng và tua
    const vong = (z, y, rr, c) => O(cung(18, u => { const a = u * PI * 2; return [Math.cos(a) * rr, y + Math.sin(a) * rr, z - Math.sin(a) * rr * .55]; }), .012, c, 1, 5);
    vong(.82, 1.81, .092, DO); vong(.66, 1.96, .135, DO);
    for (const s of [-1, 1]) { O([[s * .09, 1.8, .84], [s * .2, 1.62, .55], [s * .17, 1.52, .13]], .01, DO, 1, 4); E(s * .11, 1.82, .82, .02, .02, .02, VANG_, 2); }
    O(cung(16, u => { const a = u * PI; return [Math.cos(a) * .23, 1.42 - Math.sin(a) * .2, .34 + Math.sin(a) * .22]; }), .02, DO, 1, 5);
    for (let i = 0; i <= 6; i++) { const a = i / 6 * PI; E(Math.cos(a) * .23, 1.39 - Math.sin(a) * .2, .36 + Math.sin(a) * .23, .03, .03, .03, VANG_, 2); }
    t.them(ong([[0, 1.2, .58], [0, 1.02, .6]], v => .02 + .035 * v, 7), DO, 7);
}
function nguoi(t, x, y, z, h, { ao = '#7a3a2a', quan = '#2a2220', mu = 'khan', mauMu = '#1c1412', cao = .9, tay = 'xuoi', dai = '' } = {}) {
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

/** Ghi cho từng đỉnh của một vật nhỏ tâm (x, z) và độ cao đỉnh của vật ấy, để lúc chắn người đi thì mờ nguyên cả vật. */
function ganVat(g) {
    const P = g.attributes.position.array, I = g.index.array, n = P.length / 3, cha = new Int32Array(n);
    for (let i = 0; i < n; i++) cha[i] = i;
    const goc = i => { while (cha[i] !== i) i = cha[i] = cha[cha[i]]; return i; };
    for (let i = 0; i < I.length; i += 3) { const a = goc(I[i]); cha[goc(I[i + 1])] = a; cha[goc(I[i + 2])] = a; }
    const hop_ = new Map();
    for (let i = 0; i < n; i++) { const k = goc(i), x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let h = hop_.get(k); if (!h) hop_.set(k, h = [x, x, z, z, y]); if (x < h[0]) h[0] = x; if (x > h[1]) h[1] = x; if (z < h[2]) h[2] = z; if (z > h[3]) h[3] = z; if (y > h[4]) h[4] = y; }
    const O = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const h = hop_.get(goc(i)); if (h[1] - h[0] < 2.2 && h[3] - h[2] < 2.2 && h[4] > .6) { O[i * 3] = (h[0] + h[1]) / 2; O[i * 3 + 1] = (h[2] + h[3]) / 2; O[i * 3 + 2] = h[4]; } }
    g.setAttribute('aO', new g.attributes.position.constructor(O, 3));
}

export function dungHoi(uCam, uT, { nhe = false } = {}) {
    const goc = new T.Group(); goc.position.z = ZH; goc.visible = false; const rac = [];
    const U = { uCam, uT, uDem: { value: 0 }, uDe: { value: new T.Vector3() } };
    const anhOn = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = s * 16807 % 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = s >> 9 & 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const a = new T.CanvasTexture(c); a.wrapS = a.wrapT = 1000; a.minFilter = a.magFilter = 1006; a.generateMipmaps = false; return a; })(); // lặp lại, lọc thẳng
    U.uOn = { value: anhOn }; rac.push(anhOn);
    const vat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: fs, uniforms: U }); rac.push(vat);
    const vatCat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vs, fragmentShader: fs, uniforms: U, defines: { CAT: 1 } }); rac.push(vatCat);
    let dangCat = false, daDoi = 0;
    /** Đi lễ thì dùng bản biết đục vật chắn; ngày hội dùng bản thường (card đồ hoạ chạy nhanh hơn). */
    const doiVat = cat => { if (cat === dangCat && daDoi === keo.lan()) return; dangCat = cat; daDoi = keo.lan(); const tu = cat ? vat : vatCat, sang = cat ? vatCat : vat; goc.traverse(o => { if (o.material === tu) o.material = sang; }); };
    const luoi = (t, cha = goc, m = vat) => { const g = t.xong(); if (m === vat) ganVat(g); const o = new T.Mesh(g, m); o.frustumCulled = false; cha.add(o); rac.push(g); return o; };
    const nhom = (ve, cha = goc) => { const g = new T.Group(), t = tho(); ve(t); luoi(t, g); cha.add(g); return g; };
    let hat = 7; const r = () => (hat = (hat * 16807) % 2147483647) / 2147483647, chon = a => a[Math.floor(r() * a.length)];
    const AO = ['#8a2a1c', '#5a2a6a', '#1e4a7a', '#2a6a4a', '#b06a14', '#6a3a1a', '#a8304a', '#2a2a3a', '#c89a2a', '#e8e0cc'];

    // ----- Trời, đất, ba hồ -----
    { const g = new T.SphereGeometry(190, 32, 16), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uDem: U.uDem, uT }, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}', fragmentShader: troiFS }), o = new T.Mesh(g, m); o.renderOrder = -1; o.frustumCulled = false; goc.add(o); rac.push(g, m); }
    // Đất, ba hồ, toàn bộ nhà cửa, cây và biển theo mặt bằng chùa (xuan-keo-so-do.js).
    const nuoc = new T.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW,vN;void main(){vN=vec3(0.,1.,0.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: nuocFS }); rac.push(nuoc);
    const keo = dungKeo({ goc, luoi, nhom, rac, nhe, nuoc });
    // Thiêu Hương: đôi ngựa thờ hồng (đỏ son, theo trang của chùa) và bạch đứng trên bệ có bánh, đủ bờm, đuôi, yên cương và tua; quay chếch vào gian giữa
    // Ngựa đứng ở hiên, hai đầu, đầu quay vào giữa. Ngày rước thì ngựa theo đoàn nên hiên để trống.
    const nguaHien = [[-1, '#b02c18', '#ece6d8', '#1a1210'], [1, '#e9e3d5', '#b9ac93']].map(([sd, mau, bom, yen]) => { const g = nhom(t => nguaTho(t, mau, bom, yen)); g.position.set(sd * 4.69, .3, -50.4); g.rotation.y = -sd * 1.42; return g; });
    const co = tho(); let iCo = 0; for (const s of [-1, 1]) { for (const x of [5, 13, 20]) coHoi(co, s * x - (s < 0 ? .7 : 0), 3.75, 2.9, iCo++); for (const z of [-5, -10, -15]) coHoi(co, s * 15.3 - (s < 0 ? .8 : 0), z, 3.2, iCo++); for (const z of [7, 14, 21]) coHoi(co, s * 42 - (s < 0 ? .8 : 0), z, 3.0, iCo++); } for (const x of [-9.5, 8.8]) coHoi(co, x, -19, 3.8, iCo++);
    for (const z of [-9, -14.5]) { co.them(ong(cung(20, u => [-15.6 + u * 31.2, 3.7 - Math.sin(u * PI) * .6, z]), .012, 3), '#3a1a10', 0); for (const s of [-1, 1]) co.them(ong([[s * 15.6, 0, z], [s * 15.6, 3.75, z]], .05, 5), '#6a4020', 0); for (let i = 1; i < 18; i++) { const u = i / 18; co.them(cau(6), '#ff4a1c', 3, { p: [-15.6 + u * 31.2, 3.48 - Math.sin(u * PI) * .6, z], s: [.17, .2, .17] }); } }
    const coG = new T.Group(); luoi(co, coG); goc.add(coG);

    // ----- Người xem đứng quanh sân và hai bờ hồ (bốn đám nhún lệch nhịp; ngày thường chỉ một đám thưa) -----
    const xem = [0, 1, 2, 3].map(() => tho());
    const dung_ = (x, z, h, tay) => nguoi(chon(xem), x, 0, z, h, { ao: chon(AO), mu: r() < .45 ? 'non' : r() < .6 ? 'khan' : '', mauMu: chon(['#1c1412', '#8a1a12']), cao: .82 + r() * .3, tay: tay || (r() < .12 ? 'gio' : r() < .25 ? 'truoc' : 'xuoi') });
    const thua = nhe ? 1.75 : 1;
    for (const s of [-1, 1]) {
        for (let z = -17.5; z < -2.4; z += .85 * thua) for (const x of [13.6, 14.6]) if (r() < .8) dung_(s * (x + (r() - .5) * .5), z + (r() - .5) * .4, -s * PI / 2 + (r() - .5) * .7);
        for (let x = 2.5; x < 16; x += 1.1 * thua) if (Math.abs(x - 9.6) > 1) dung_(s * x, .68 + (r() - .5) * .2, (r() - .5) * .6);
        for (let x = 5.4; x < 22; x += 1.2 * thua) dung_(s * x, 30.9 + (r() - .5) * .7, PI + (r() - .5) * .6);
        for (let x = 10.5; x < 12.8; x += .8) dung_(s * x, -17.3 + (r() - .5) * .5, (r() - .5) * .5);
    }
    const dam = xem.map(t => { const g = new T.Group(); luoi(t, g); goc.add(g); return g; });
    // ngày thường: vài người đi lễ rải rác, người đứng ngắm hồ, người ngồi nghỉ bên hành lang
    const thuong = nhom(t => { for (const [x, z, h] of [[-8.2, 38.5, 2.6], [2.9, 35.5, -.4], [-13, 29.9, PI], [-12.3, 29.7, PI - .4], [41.7, 14, -1.9], [-14.2, -7, 1.7], [-13.6, -7.7, 1.2], [8.4, -18.6, -.6], [-1.8, -15.3, PI - .3], [10.55, -30, -1.4], [-4.4, -39.8, .5], [10.55, -63, -2], [4.6, -39.6, PI + .4], [5.3, -39.2, PI - .2], [-7.4, -70.4, .2], [-5.6, -70.2, 2.6], [.9, -69.8, -2.7], [1.6, -69.4, 2.9], [-2.2, -79, .4], [10.65, -50, PI], [2.4, -97.2, PI - .3], [-9, -95.6, 2.4]]) nguoi(t, x, 0, z, h, { ao: chon(['#6a4426', '#3a3a4a', '#5a2a6a', '#1e4a7a', '#7a3a2a']), mu: r() < .4 ? 'non' : 'khan', cao: .86 + r() * .18, tay: r() < .3 ? 'truoc' : 'xuoi' }); });

    // ----- Hội xuân -----
    const xuan = new T.Group(); goc.add(xuan);
    const BEP = [-5.2, 0, -6.2];
    const vit = [], boi = [];
    {
        const t = tho();
        // bốn đội kéo lửa nấu cơm, đội đầu là đội của người chơi; bà con cổ vũ đứng ngay sau
        for (const [i, [bx, bz]] of [[BEP[0], BEP[2]], [-8, -7.6], [-6.4, -10.2], [-3.6, -9.4]].entries()) {
            for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + .5; t.them(cau(8), '#8a5a3a', 0, { p: [bx + Math.cos(a) * .34, .15, bz + Math.sin(a) * .34], s: [.16, .22, .16] }); }
            t.them(tien([[0, .28], [.22, .3], [.36, .46], [.36, .62], [.2, .74], [.24, .8], [0, .86]], 12), '#5a2a1a', 1, { p: [bx, 0, bz] });
            const tx = bx + (i ? -.95 : .55), tz = bz + (i ? .2 : .45); t.them(hop(.85, .09, .15), '#e0bc60', 0, { p: [tx, .06, tz] }); t.them(ong([[tx - .33, .14, tz], [tx, .4, tz], [tx + .33, .14, tz]], .03, 4), '#e0bc60', 0); t.them(ong([[tx, .1, tz], [tx, .6, tz]], .035, 5), '#e0bc60', 0);
            if (i) { const m = ['#1e6a3a', '#1e4a9a', '#b06a14'][i - 1]; nguoi(t, bx - .95, -.16, bz + .65, PI - .4, { ao: m, mauMu: '#f2b80c', tay: 'truoc', cao: .92 }); nguoi(t, bx + .75, -.16, bz - .3, -1, { ao: m, mauMu: '#f2b80c', tay: 'truoc', cao: .92 }); t.them(cau(6), '#ffb040', 3, { p: [bx, .14, bz + .12], s: [.13, .17, .13] }); }
        }
        for (let x = -11; x < -1.6; x += .62 * thua) for (const z of [-12, -12.9]) nguoi(t, x + (r() - .5) * .3, 0, z + (r() - .5) * .3, (r() - .5) * .6, { ao: chon(AO), mu: r() < .5 ? 'non' : 'khan', cao: .85 + r() * .25, tay: r() < .45 ? 'gio' : 'truoc' });
        // bàn cờ bỏi: quân là tấm biển cắm đứng, hai người cầm quân
        const qx = 5.4, qz = -8.6; t.them(hop(3.6, .05, 3.9), '#d8b878', 0, { p: [qx, .05, qz] });
        for (let i = 0; i < 9; i++) t.them(hop(.035, .02, 3.4), '#5a3418', 0, { p: [qx - 1.52 + i * .38, .085, qz] }); for (let i = 0; i < 10; i++) t.them(hop(3.05, .02, .035), '#5a3418', 0, { p: [qx, .085, qz - 1.7 + i * .378] });
        for (const [hang, mau] of [[0, '#c81e1e'], [2, '#c81e1e'], [3, '#c81e1e'], [6, '#1a1a22'], [7, '#1a1a22'], [9, '#1a1a22']]) for (let i = hang === 2 || hang === 7 ? 1 : 0; i < 9; i += hang === 2 || hang === 7 ? 6 : 2) { const x = qx - 1.52 + i * .38, z = qz - 1.7 + hang * .378; t.them(ong([[x, 0, z], [x, .42, z]], .018, 3), '#8a6a30', 0); t.them(hop(.22, .24, .04), '#f4ead0', 0, { p: [x, .54, z] }); t.them(hop(.13, .15, .05), mau, 0, { p: [x, .54, z] }); }
        nguoi(t, qx - .6, 0, qz + 2.3, PI, { ao: '#1e4a7a', tay: 'truoc' }); nguoi(t, qx + .6, 0, qz - 2.35, 0, { ao: '#6a3a1a', tay: 'truoc' });
        // cầu ngô: thân tre vươn từ bờ bắc ra mặt hồ, đầu cầu treo cờ thưởng
        t.them(ong([[7.5, .3, 3.4], [7.5, .72, 6], [7.5, .95, 8.6]], .11, 8), '#c8aa58', 1); for (const z of [3.8, 6]) for (const d of [-.3, .3]) t.them(ong([[7.5 + d, 0, z], [7.5, z < 4 ? .34 : .72, z]], .045, 4), '#8a6a30', 0);
        t.them(ong([[7.5, .9, 8.6], [7.5, 2.1, 8.6]], .025, 4), '#c8a050', 0); t.them(hop(.46, .32, .02), '#d8241c', 7, { p: [7.75, 1.92, 8.6] });
        t.them(tien([[0, .5], [.34, .52], [.44, .82], [.34, 1.12], [0, 1.14]], 12), '#a8241a', 1, { p: [-10.6, 0, -2.6] }); nguoi(t, -11.2, 0, -2.6, PI / 2, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' });
        luoi(t, xuan);
    }
    const leoCau = nhom(t => nguoi(t, 0, 0, 0, 0, { ao: '#e8980c', quan: '#6a2a1a', mauMu: '#c81e1e', tay: 'gio', cao: .85 }), xuan);
    for (let i = 0; i < 7; i++) vit.push(nhom(t => { t.them(cau(8), '#f4ead8', 0, { p: [0, .16, 0], s: [.17, .14, .24] }); t.them(cau(8), '#f4ead8', 0, { p: [0, .34, .2], s: [.09, .09, .09] }); t.them(cau(6), '#f29a1c', 0, { p: [0, .33, .3], s: [.04, .025, .07] }); t.them(ong([[0, .18, .12], [0, .33, .2]], .05, 4), '#f4ead8', 0); }, xuan));
    for (let i = 0; i < 3; i++) boi.push(nhom(t => nguoi(t, 0, -.72, 0, 0, { ao: chon(['#b06a14', '#2a6a4a', '#a8304a']), mauMu: '#c81e1e', tay: 'truoc' }), xuan));

    // ----- Hội thu: đám rước theo thứ tự Cục Di sản liệt kê, đi vòng ra mạn Đông hồ rồi về mạn Tây -----
    // Đường đi qua cửa giữa tam quan nội rồi quanh đầu hồ là cách dựng lại, chưa tìm được nguồn tả lộ trình.
    const thu = new T.Group(); goc.add(thu);
    const DUONG = [[0, -16], [0, 2.2], [1.6, 2.5], [40.3, 2.5], [40.3, 28.5], [0, 28.5], [-40.3, 28.5], [-40.3, 2.5], [-1.6, 2.5], [0, 2.2]];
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
    const phuon = nhom(t => { t.them(ong([[-6, 0, 45], [-6, 9, 45]], .09, 6), '#6a5a20', 1); t.them(ong([[-6, 9, 45], [-5.5, 9.45, 45], [-5.05, 9.1, 45]], .05, 5), '#6a5a20', 1);
        ['#d8241c', '#f2b80c', '#1f8a3a', '#f2b80c', '#d8241c', '#2456c8', '#d8241c'].forEach((c, i) => t.them(hop(.76, .72, .02), c, 7, { p: [-5.05, 8.65 - i * .74, 45] })); });

    // ----- Đêm rằm: chèo cạn chầu Thánh của mười hai trai chân kiệu -----
    const dem = new T.Group(); goc.add(dem); const cheo = [];
    for (let i = 0; i < 12; i++) { const g = nhom(t => { nguoi(t, 0, 0, 0, PI, { ao: '#b8241c', quan: '#c8a878', mauMu: '#f2b80c', tay: 'truoc' }); t.them(ong([[.34, 1.2, -.18], [-.12, .18, -.5]], .03, 5), '#d8a84a', 1); t.them(hop(.13, .34, .05), '#d8a84a', 1, { p: [-.15, .15, -.52], r: [0, 0, -.45] }); }, dem); g.position.set((i % 2 ? 1 : -1) * 1.9, 0, -6 - Math.floor(i / 2) * 1.5); cheo.push(g); }
    nhom(t => { t.them(tien([[0, .6], [.4, .62], [.52, .98], [.4, 1.34], [0, 1.36]], 12), '#a8241a', 1, { p: [4.2, 0, -5] }); nguoi(t, 4.2, 0, -4, PI, { ao: '#b8241c', mauMu: '#b8241c', tay: 'truoc' }); for (const x of [-3.6, 3.6]) for (const z of [-16, -11, -6]) { t.them(ong([[x, 0, z], [x, 1.25, z]], .03, 4), '#6a4020', 0); t.them(cau(8), '#ff7a2a', 3, { p: [x, 1.42, z], s: [.17, .21, .17] }); } }, dem);

    const S0 = 66;   // đầu đoàn rước lúc mở màn đứng ở mạn Đông bờ hồ
    let lucVao = null, den = null;
    // Đồ thờ đền Thánh chỉ tải khi khách sắp tới: đi quá sân cỏ, vào chùa lễ, hay ngày hội.
    let dangTaiDen = null;
    let soSinh = null, phat = null, dangTaiPhat = null;
    const taiPhat = () => dangTaiPhat ||= keo.san.then(() => bayPhat(goc, { vat, rac, uCam })).then(f => { phat = f; daDoi = -1; }).catch(e => { dangTaiPhat = null; console.warn('Chưa tải được tượng trong chùa', e); });
    const taiDen = () => dangTaiDen ||= keo.san.then(() => { baySoSinh(goc, { vat, rac, uCam, nhe }).then(f => { soSinh = f; daDoi = -1; }).catch(e => console.warn('Chưa tải được khám Cửu Long', e)); }).then(() => bayDen(goc, { vat, rac, uCam, uT })).then(x => { den = x; const tam = keo.anTam(); if (tam) tam.visible = false; daDoi = -1; }).catch(e => console.warn('Chưa tải được đồ thờ đền Thánh', e));
    return {
        goc, san: keo.san, taiDen, taiPhat,
        batDau() { lucVao = null; },
        /** Chỗ đoàn rước đang đi (ở khoảng giữa đoàn), để máy quay bám theo. */
        giuaDoan(t) { return tren(S0 + (t - (lucVao ?? t)) * .55 - 15); },
        thuyen() { return [coCoc.position.x, coCoc.position.z]; },
        /** c: { hoi: 'xuan' | 'thu' | 'phuon', leHoi: hôm nay là ngày lễ, dem: đêm rằm, bep: 0..1 } */
        ve(c, t, themLua) {
            const laDem = c.hoi === 'thu' && c.dem; U.uDem.value += ((laDem ? 1 : 0) - U.uDem.value) * .08;
            phuon.visible = c.hoi === 'thu' || c.hoi === 'phuon'; xuan.visible = c.hoi === 'xuan'; thu.visible = c.hoi === 'thu' && !laDem; dem.visible = laDem;
            keo.sang(U.uDem.value); keo.cua(c.hoi === 'thu');
            keo.le(!!(c.hoi || c.leHoi)); const coNgua = !(c.hoi === 'thu' && !c.dem); const cz = uCam.value.z - ZH, trongChua = Math.abs(uCam.value.x) < 4.5 && cz < -26.8 && cz > -38.5 && uCam.value.y < 3;   // trong chùa Phật: vách che đền và các dãy phía sau
            keo.khuat(trongChua); for (const g of nguaHien) g.visible = coNgua && !den && cz < -24 && !trongChua;
            if (den) { for (const g of den.ngua) g.visible = coNgua; den.den.visible = cz < -24 && !trongChua; den.thuyen.visible = c.hoi === 'thu'; den.theoMay(); }   // đứng ngoài xa thì khỏi vẽ đồ trong đền
            if (!dangTaiDen && (c.hoi === 'thu' || uCam.value.z - ZH < -10)) taiDen();
            soSinh?.(); phat?.(); if (!dangTaiPhat && cz < -8) taiPhat();
            const theoDe = !c.hoi && c.de; if (theoDe) U.uDe.value.set(c.de.x, c.de.y, c.de.z); doiVat(!!theoDe);
            coG.visible = !!c.hoi; thuong.visible = !c.hoi; dam.forEach((g, i) => { g.visible = !!c.hoi; g.position.y = Math.abs(Math.sin(t * (2.2 + i * .35) + i * 1.9)) * .045; });
            if (xuan.visible) {
                const u = (t * .09) % 2, v = u < 1 ? u : 2 - u; leoCau.position.set(7.5, .45 + v * .5 + Math.abs(Math.sin(t * 5)) * .03, 4.2 + v * 3.8); leoCau.rotation.z = Math.sin(t * 4.3) * .17; leoCau.rotation.y = u < 1 ? 0 : PI;
                vit.forEach((g, i) => { const a = t * (.16 + (i % 3) * .04) + i * 1.9; g.position.set(2 + Math.cos(a) * (2 + i * .9), .03, 13 + Math.sin(a * 1.3) * (2 + (i % 3) * 1.6)); g.rotation.y = Math.atan2(-Math.sin(a) * (2 + i * .9), Math.cos(a * 1.3) * 1.3 * (2 + (i % 3) * 1.6)); });
                boi.forEach((g, i) => { const a = t * .18 + i * 2.1 - .5; g.position.set(1 + Math.cos(a) * (3 + i), Math.sin(t * 3 + i) * .06, 13 + Math.sin(a * 1.3) * (2.4 + i)); g.rotation.y = Math.atan2(-Math.sin(a), Math.cos(a * 1.3)); });
                if (c.bep > 0) { const k = c.bep; themLua(BEP[0], .14, ZH + BEP[2] + .14, .3 + .8 * k, 51); themLua(BEP[0] + .14, .12, ZH + BEP[2], .75 * k, 57); if (k > .5) themLua(BEP[0] - .16, .12, ZH + BEP[2] - .06, k - .25, 63); }
            }
            if (thu.visible) {
                lucVao ??= t; const dau = S0 + (t - lucVao) * .55;
                for (const h of hang) { const s = dau - h.s, [x, z] = tren(s), [ax, az] = tren(s + .45), [bx, bz] = tren(s - .45); h.g.position.set(x, Math.abs(Math.sin(t * 4.6 + h.s * 2)) * .035, z); h.g.rotation.y = Math.atan2(ax - bx, az - bz); h.g.scale.y = Math.abs(x) < 1.6 ? 1 - .28 * Math.max(0, Math.min(1, (3.6 - Math.abs(z)) / 1.5)) : 1; } // qua cửa thì hạ kiệu
                const a = t * .075, x = Math.sin(a) * 8, z = 15.6 - Math.cos(a) * 6; coCoc.position.set(x, .02 + Math.sin(t * 1.7) * .02, z); coCoc.rotation.y = Math.atan2(Math.cos(a) * 8, Math.sin(a) * 6);
                const nhip = Math.sin(t * 3.4); for (const d of dam2) d.rotation.x = nhip * .42; dam2[0].rotation.z = -Math.max(0, -Math.cos(t * 3.4)) * .1; dam2[1].rotation.z = -dam2[0].rotation.z;
            }
            if (dem.visible) cheo.forEach((g, i) => { const n = Math.sin(t * 2.2 - Math.floor(i / 2) * .22); g.rotation.x = -n * .2; g.position.y = Math.max(0, n) * .05; });
        },
        bo() { for (const x of rac) x.dispose(); }
    };
}
