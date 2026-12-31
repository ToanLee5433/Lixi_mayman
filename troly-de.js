// Dê Lộc 3D trong khung trợ lý: đứng thở, nghe, nghĩ, nói (miệng cử động) và mừng.
// Mô hình là chính chú dê của trò Dê chạy Tết (art/3d/de-noi.bin, tách bằng tools/art3d/tach-de.cjs).
// Chỉ tải khi mở khung. Máy không vẽ được 3D thì troly.js giữ hình vẽ sẵn.
import * as T from './three.js?v=188';
import { tai } from './chay-canh.js?v=may3';

// Màu đỉnh nằm trong mô hình; kênh cuối cho biết loại bề mặt (vải, bóng, vàng, tự sáng), như ở chay-canh.js.
function chatLieu() {
    const m = new T.MeshStandardMaterial({ roughness: .7, metalness: 0 });
    m.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aC;varying vec4 vC;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=vec4(pow(aC.rgb/255.,vec3(2.2)),aC.a);');
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vC;')
            .replace('#include <color_fragment>', 'float kC=floor(vC.a+.5);diffuseColor.rgb=vC.rgb;')
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kC<.5?.74:kC<1.5?.3:.26;')
            .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kC>1.5&&kC<2.5?.85:0.;')
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vC.rgb*(kC>2.5?1.25:kC>1.5?.2:.07);');
    };
    return m;
}

// Máy yếu: bộ tô bóng tự viết, ngắn nên dựng nhanh và vẽ nhẹ; ánh sáng cộng sẵn trong đó, màu gần như bản đầy đủ.
function chatLieuNhe() {
    return new T.ShaderMaterial({
        vertexShader: `attribute vec4 aC;varying vec4 vC;varying vec3 vN,vV;
void main(){vC=vec4(pow(aC.rgb/255.,vec3(2.2)),aC.a);vN=normalMatrix*normal;vec4 mv=modelViewMatrix*vec4(position,1.);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
        fragmentShader: `varying vec4 vC;varying vec3 vN,vV;
void main(){vec3 n=normalize(vN),v=normalize(vV),l=normalize(vec3(.37,.55,.75));float k=floor(vC.a+.5);
vec3 sang=mix(vec3(.19,.01,.01),vec3(1.,.9,.79),.5+.5*n.y)*.67+vec3(1.,.76,.43)*max(dot(n,l),0.)*.7+vec3(1.,.68,.19)*max(dot(n,vec3(-.64,.43,-.64)),0.)*.45;
vec3 c=vC.rgb*sang+vC.rgb*(k>2.5?1.25:k>1.5?.2:.07);
if(k>.5&&k<2.5)c+=pow(max(dot(n,normalize(l+v)),0.),28.)*(k>1.5?vC.rgb*1.6:vec3(.35));
gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`
    });
}

// Tìm các đỉnh lòng miệng và lưỡi trên khúc đầu để uốn chúng khi nói. Mắt dê núp sau kính nên khỏi chớp.
function vungMieng(g) {
    const p = g.attributes.position.array, c = g.attributes.aC.array, mieng = [];
    for (let i = 0; i < p.length / 3; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], r = c[i * 4], gr = c[i * 4 + 1];
        // đỏ sẫm hoặc hồng đậm, nằm thấp ở giữa mõm
        if (Math.abs(x) < .19 && y > .01 && y < .215 && z > .4 && r > 60 && gr < 150 && r > gr * 1.6) mieng.push(i);
    }
    const goc = p.slice(), giua = mieng.reduce((s, i) => s + goc[i * 3 + 1], 0) / (mieng.length || 1);
    return { p, goc, mieng, giua };
}

/**
 * Dựng chú dê vào canvas. Trả về { trangThai, phatAm, dung, huy, so } hoặc ném lỗi nếu máy không vẽ được.
 * nhe: máy yếu (ít điểm ảnh, ít khung hình). tinh: người dùng muốn giảm chuyển động. onYeu: vẽ vẫn ì thì báo để đổi sang hình.
 */
export async function dungDe(canvas, { tinh = false, nhe = false, ep = false, onYeu } = {}) {
    // Máy chỉ vẽ được 3D bằng CPU thì thà dùng hình còn hơn giật.
    (globalThis.__do ||= []).push(['bat dau', Math.round(performance.now())]);
    const may = new T.WebGLRenderer({ canvas, alpha: true, antialias: !nhe, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !ep });
    (globalThis.__do ||= []).push(['tao renderer', Math.round(performance.now())]);
    let netToiDa = nhe ? 1 : 2, cham = 0;
    let kho;
    try { kho = await tai(null, 'art/3d/de-noi.bin?v=1'); }
    catch (error) { may.dispose(); throw error; }
    (globalThis.__do ||= []).push(['tai mo hinh', Math.round(performance.now())]);
    may.outputColorSpace = T.SRGBColorSpace; may.toneMapping = T.NeutralToneMapping; may.setClearColor(0, 0);
    const canh = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .1, 40);
    canh.add(new T.HemisphereLight('#fff4e6', '#7a1a20', 2.1));
    const nang = new T.DirectionalLight('#ffe2b0', 2.2); nang.position.set(2.5, 4, 5); canh.add(nang);
    const sau = new T.DirectionalLight('#ffd27a', 1.4); sau.position.set(-3, 2, -3); canh.add(sau);
    const mat = nhe ? chatLieuNhe() : chatLieu(), de = new T.Group(), k = {};
    for (const q of kho.de) {
        const g = q.g.clone(); g.setAttribute('position', q.g.attributes.position.clone()); // bản riêng để uốn, không đụng trò Dê chạy
        const m = new T.Mesh(g, mat); m.position.set(...q.goc); m.userData.goc = q.goc; k[q.n] = m; de.add(m);
    }
    canh.add(de);
    // Dựng bộ tô bóng ở nền để khung chat và trò đang mở không bị khựng.
    cam.position.set(0, .95, 6); cam.lookAt(0, .74, 0);
    (globalThis.__do ||= []).push(['truoc bien dich', Math.round(performance.now())]);
    may.compile(canh, cam);
    (globalThis.__do ||= []).push(['compile goi xong', Math.round(performance.now())]);
    await may.compileAsync(canh, cam);
    (globalThis.__do ||= []).push(['bien dich xong', Math.round(performance.now())]);
    const vung = vungMieng(k.dau.geometry);

    let trang = 'cho', tu = performance.now(), mo = .15, dich = .15, khung = 0, chay = true, nhip = 0, huy = false, veLuc = 0;
    const uon = () => {
        const { p, goc } = vung;
        const h = .28 + mo * 1.45; // khép gần kín tới há to
        for (const i of vung.mieng) p[i * 3 + 1] = vung.giua + (goc[i * 3 + 1] - vung.giua) * h - mo * .012;
        k.dau.geometry.attributes.position.needsUpdate = true;
    };
    const co = () => {
        const r = canvas.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        may.setPixelRatio(Math.min(devicePixelRatio || 1, netToiDa)); may.setSize(r.width, r.height, false);
        cam.aspect = r.width / r.height;
        // Khung ngang hay dọc đều thấy đủ đầu và tay
        const cao = 2.75, rong = 2.5, xa = Math.max(cao, rong / cam.aspect) / 2 / Math.tan(cam.fov * Math.PI / 360);
        cam.position.set(0, .95, xa + .35); cam.lookAt(0, .74, 0); cam.updateProjectionMatrix();
        return true;
    };
    function ve(now) {
        const t = now / 1000, qua = (now - tu) / 1000;
        dich = trang === 'noi' ? (now < nhip ? 1 : .25 + .75 * Math.abs(Math.sin(t * 11.3) * Math.sin(t * 6.1 + 1))) : trang === 'vui' ? .8 : trang === 'nghe' ? .05 : trang === 'nghi' ? 0 : .22;
        mo += (dich - mo) * .45;
        uon();
        const a = { dau: [0, 0, 0], tayT: [0, 0, 0], tayP: [0, 0, 0], xoay: 0, nhun: Math.sin(t * 2.1) * .012 };
        a.dau[0] = Math.sin(t * 1.3) * .02; a.dau[1] = Math.sin(t * .7) * .09;
        if (trang === 'nghe') { a.dau = [.06, .04, .17 + Math.sin(t * 3) * .025]; a.tayP = [-.5, 0, 1.75]; }
        else if (trang === 'nghi') { a.dau = [-.14, .28 + Math.sin(t * 1.7) * .08, -.12]; a.tayT = [-1.5, 0, .55]; }
        else if (trang === 'noi') { a.dau = [Math.sin(t * 5.2) * .045, Math.sin(t * 2.3) * .14, Math.sin(t * 3.1) * .035]; a.tayT = [-.35 + Math.sin(t * 3.3) * .3, 0, -.45]; a.tayP = [-.35 + Math.cos(t * 2.7) * .3, 0, .45]; }
        else if (trang === 'vui') { const n = Math.abs(Math.sin(qua * 7)) * Math.max(0, 1 - qua / 1.6); a.nhun = n * .16; a.tayT = [0, 0, -2.3 - Math.sin(qua * 14) * .25]; a.tayP = [0, 0, 2.3 + Math.sin(qua * 14) * .25]; a.xoay = Math.sin(qua * 4) * .2 * Math.max(0, 1 - qua / 1.6); if (qua > 1.8) trang = 'cho'; }
        const em = (o, r) => { o.rotation.x += (r[0] - o.rotation.x) * .18; o.rotation.y += (r[1] - o.rotation.y) * .18; o.rotation.z += (r[2] - o.rotation.z) * .18; };
        em(k.dau, a.dau); em(k.tayT, a.tayT); em(k.tayP, a.tayP);
        de.rotation.y += (a.xoay - de.rotation.y) * .2; de.position.y = a.nhun;
        k.than.scale.y = 1 + Math.sin(t * 2.1) * .012; k.duoi.rotation.y = Math.sin(t * (trang === 'vui' ? 16 : 3)) * .35; k.khan.rotation.x = Math.sin(t * 2.6) * .08;
        may.render(canh, cam);
    }
    // Đo nhịp thật: khung nào cũng tới trễ thì giảm độ nét, vẫn trễ thì xin đổi sang hình vẽ sẵn.
    let truoc = 0;
    const doNhip = (now, nhipMuon) => {
        const tre = truoc ? now - truoc - nhipMuon : 0; truoc = now;
        cham = Math.max(0, cham + (tre > 45 ? 1 : -.25));
        if (cham < 12) return;
        cham = 0;
        if (netToiDa > .75) { netToiDa = netToiDa > 1 ? 1 : .75; co(); }
        else if (!ep) onYeu?.();
    };
    const vong = now => {
        khung = 0;
        if (!chay || huy) return;
        khung = requestAnimationFrame(vong);
        // Đứng chờ thì ít hình hơn là đủ mượt, đỡ tốn pin
        const nhipMuon = trang === 'cho' ? (nhe ? 66 : 33) : (nhe ? 33 : 16);
        if (now - veLuc < nhipMuon - 2) return;
        veLuc = now; doNhip(now, nhipMuon); ve(now);
    };
    const tiep = () => { if (chay && !huy && !khung && !tinh) khung = requestAnimationFrame(vong); };
    const rs = new ResizeObserver(() => { if (co() && (tinh || !khung)) ve(performance.now()); });
    rs.observe(canvas);
    (globalThis.__do ||= []).push(['truoc khung dau', Math.round(performance.now())]);
    if (co()) ve(performance.now());
    (globalThis.__do ||= []).push(['khung dau xong', Math.round(performance.now())]);
    tiep();
    return {
        trangThai(ten) { trang = ten; tu = performance.now(); if (tinh) { mo = ten === 'noi' || ten === 'vui' ? .7 : .2; ve(tu); } },
        /** Giọng đọc vừa sang tiếng mới: há miệng một nhịp. */
        phatAm() { nhip = performance.now() + 110; },
        dung(dungLai) { chay = !dungLai; if (dungLai) { cancelAnimationFrame(khung); khung = 0; truoc = 0; } else { if (co()) ve(performance.now()); tiep(); } },
        so: { dinh: vung.p.length / 3, mieng: vung.mieng.length },
        huy() { huy = true; cancelAnimationFrame(khung); rs.disconnect(); for (const m of Object.values(k)) m.geometry.dispose(); mat.dispose(); may.dispose(); may.forceContextLoss?.(); }
    };
}
