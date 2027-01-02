// Bày đồ thờ đã nặn (xuan-den-thanh.js) vào các toà đền Thánh của cảnh chùa Keo ngoài trời.
// Toạ độ theo gốc quần thể; mô hình tính bằng mét, còn cảnh 1 đơn vị = 1/0,7 m.
// Mỗi cụm được gộp thành một khối và dùng chung chất liệu với nhà cửa, để máy yếu chỉ thêm vài lượt vẽ.
import * as T from './three.js?v=188';
import { napKho, dungDenThanh } from './xuan-den-thanh.js?v=cd27';
import { tai } from './chay-canh.js?v=viec1';
import { tho, hop, tien, tru, datTamBao, datBanBen, mangTot } from './xuan-chua.js?v=cd27';

const TI_LE = .72, SAN = .3;   // SAN: mặt nền các toà
const nghi = () => new Promise(r => setTimeout(r));   // nhường một khung hình giữa hai cụm, máy yếu khỏi đứng hình

/** Bớt tam giác: dồn các đỉnh cùng màu nằm trong một ô vuông cạnh `o` về một đỉnh.
 *  Tra ô bằng bảng băm số nguyên: ghép khoá bằng chuỗi làm điện thoại yếu đứng hình vài giây. */
function thua(P, N, C, I, o) {
    const nv = P.length / 3, moi = new Uint32Array(nv), dau = new Uint32Array(nv), tong = new Float64Array(nv * 6), dem = new Uint32Array(nv), m = o > .09 ? 6 : 4;   // nhìn xa thì gộp cả sắc độ gần nhau
    let co = 16; while (co < nv * 2) co *= 2;
    const bang = new Int32Array(co), K = new Int32Array(nv * 4);
    let n = 0;
    for (let i = 0; i < nv; i++) {
        const x = Math.round(P[i * 3] / o), y = Math.round(P[i * 3 + 1] / o), z = Math.round(P[i * 3 + 2] / o), nx = N[i * 3], nz = N[i * 3 + 2];
        // hai mặt ngược nhau (vải, ván mỏng) không được dồn làm một, kẻo triệt pháp tuyến thành vệt đen
        const d = (C[i * 4] >> m) | (C[i * 4 + 1] >> m) << 4 | (C[i * 4 + 2] >> m) << 8 | (nx * .36 + N[i * 3 + 1] * .8 + nz * .48 > 0) << 12 | (o < .03 ? (nx > .3) << 13 | (nx < -.3) << 14 | (nz > .3) << 15 | (nz < -.3) << 16 : 0);
        let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(d, 49979687)) & (co - 1), j;
        while ((j = bang[h] - 1) >= 0 && (K[j * 4] !== x || K[j * 4 + 1] !== y || K[j * 4 + 2] !== z || K[j * 4 + 3] !== d)) h = (h + 1) & (co - 1);
        if (j < 0) { j = n++; bang[h] = n; K[j * 4] = x; K[j * 4 + 1] = y; K[j * 4 + 2] = z; K[j * 4 + 3] = d; dau[j] = i; }
        for (let t = 0; t < 3; t++) { tong[j * 6 + t] += P[i * 3 + t]; tong[j * 6 + 3 + t] += N[i * 3 + t]; }
        dem[j]++; moi[i] = j;
    }
    const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), C2 = new Uint8Array(n * 4), I2 = new Uint32Array(I.length);
    for (let j = 0; j < n; j++) {
        const dai = Math.hypot(tong[j * 6 + 3], tong[j * 6 + 4], tong[j * 6 + 5]) || 1;
        for (let t = 0; t < 3; t++) { P2[j * 3 + t] = tong[j * 6 + t] / dem[j]; N2[j * 3 + t] = tong[j * 6 + 3 + t] / dai; }
        C2.set(C.subarray(dau[j] * 4, dau[j] * 4 + 4), j * 4);
    }
    let s = 0;
    for (let i = 0; i < I.length; i += 3) { const a = moi[I[i]], b = moi[I[i + 1]], c = moi[I[i + 2]]; if (a !== b && b !== c && a !== c) { I2[s++] = a; I2[s++] = b; I2[s++] = c; } }
    return [P2, N2, C2, I2.slice(0, s)];
}

/** Gộp mọi khối cùng chất liệu `cu` trong `nhom` thành khối dùng chất liệu `moi`; tấm chữ giữ riêng. */
function gop(nhom, cu, moi, rac, muc, o_ = [.01, .05]) {
    nhom.updateMatrixWorld(true);
    const ve = [], goc = nhom.matrixWorld.clone().invert(); nhom.traverse(o => { if (o.isMesh && o.material === cu) ve.push(o); });
    if (!ve.length) return nhom;
    let nv = 0, ni = 0; for (const o of ve) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Uint8Array(nv * 4), I = new Uint32Array(ni), M = new T.Matrix4(), v = new T.Vector3();
    let a = 0, b = 0;
    for (const o of ve) {
        const { position: p, normal: n, aC } = o.geometry.attributes, id = o.geometry.index.array, lat = M.multiplyMatrices(goc, o.matrixWorld).determinant() < 0;
        for (let i = 0; i < p.count; i++) {
            v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, (a + i) * 3); v.fromBufferAttribute(n, i).transformDirection(M).toArray(N, (a + i) * 3);
            const k = o.parent.name === 'tuong_thanh' ? [.62, .53, .42] : [1, 1, 1];   // tượng đồng: chất liệu ngoài trời làm đồng bạc phếch, hạ sắc cho ra màu đồng hun
            C.set([aC.getX(i) * k[0], aC.getY(i) * k[1], aC.getZ(i) * k[2], aC.getW(i)], (a + i) * 4);
        }
        // khối lật gương thì đảo chiều tam giác, nếu không bóng đổ bị ngược
        for (let i = 0; i < id.length; i += 3) { I[b + i] = a + id[i]; I[b + i + 1] = a + id[i + (lat ? 2 : 1)]; I[b + i + 2] = a + id[i + (lat ? 1 : 2)]; }
        a += p.count; b += id.length; o.removeFromParent();
    }
    // hai mức chi tiết: đứng gần thì ô dồn đỉnh chừng 2 cm, đứng xa (nhìn qua cửa) thì thô hơn nhiều
    const hai = o_.map(o => {
        const [P2, N2, C2, I2] = thua(P, N, C, I, o), g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(P2, 3)); g.setAttribute('normal', new T.BufferAttribute(N2, 3)); g.setAttribute('aC', new T.BufferAttribute(C2, 4)); g.setIndex(new T.BufferAttribute(I2, 1)); g.computeBoundingSphere();
        const khoi = new T.Mesh(g, moi); nhom.add(khoi); rac.push(g); return khoi;
    });
    hai[1].visible = false; muc.push([nhom, ...hai]);
    return nhom;
}

/** Thích Ca sơ sinh trong khám Cửu Long trên bệ giữa toà Ống Muống. Mô hình 1 đơn vị chừng 0,32 m, khám nhìn về +z (phía khách vào).
 *  Bản nhẹ hiện trước; máy khoẻ tới sát mới tải bản đẹp thay vào. Trả hàm theoMay gọi mỗi khung hình. */
export async function baySoSinh(goc, { vat, rac, uCam, nhe }) {
    const nhom = new T.Group(); nhom.position.set(0, 1.02, -30.4); nhom.scale.setScalar(.32 * .7); goc.add(nhom);
    // áo vàng chanh dưới ánh sáng ngoài trời chói như dạ quang: hạ về sắc lụa vàng cũ
    const diu = g => { const h = g.clone(), a = h.attributes.aC; for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * .8, a.getY(i) * .66, a.getZ(i) * .75); rac.push(h); return h; };
    const lay = async (duoi, khuc) => {
        const kho = await tai(null, `art/3d/chua-so-sinh${duoi}.bin?v=cd27`), ds = [];
        for (const ten in kho) if (ten !== 'so_sinh_than') for (const q of kho[ten]) if (q.n === khuc) { const o = new T.Mesh(ten === 'so_sinh_ao' ? diu(q.g) : q.g, vat); o.frustumCulled = false; nhom.add(o); ds.push(o); }   // so_sinh_than là mình trần lớp dưới, không hiện cùng áo
        return ds;
    };
    const tam = await lay('-nhe', 'xa'), giua = new T.Vector3(); let dep = null;
    return () => {
        nhom.updateWorldMatrix(true, false); const o = giua.setFromMatrixPosition(nhom.matrixWorld), xa = Math.hypot(uCam.value.x - o.x, uCam.value.z - o.z);
        nhom.visible = xa < 16;
        if (!nhe && !dep && xa < 3.5) dep = !mangTot('chua-so-sinh') ? true : lay('', 'gan').then(() => { nhom.remove(...tam); }).catch(e => console.warn(e));
    };
}

/** Điện Phật và chùa Ông Hộ trên bản đồ đi bộ: cùng các pho (bản nhẹ) và cùng chỗ đứng với cảnh trong chùa (xuan-chua.js),
 *  thu nhỏ cho vừa toà ngoài trời, dồn thưa đỉnh vì chỉ nhìn qua cửa hay đứng ngoài bệ. Trả hàm theoMay gọi mỗi khung hình.
 *  Chỗ đặt Đức Ông, Thánh Hiền (hai đầu chùa Ông Hộ) và Hộ pháp (hai bên lối sang ống muống) theo lệ chung của chùa Bắc. */
export async function bayPhat(goc, { vat, rac, uCam }) {
    const kho = {}; await Promise.all(['chua-tuong', 'chua-ban-ben', 'chua-ho-phap', 'chua-kim-cuong'].map(async ten => { kho[ten] = await tai(null, `art/3d/${ten}-nhe.bin?v=cd27`); }));
    const tamVat = new T.MeshBasicMaterial(), muc = [], cum = [];
    const nhom = (x, z, s) => { const g = new T.Group(); g.position.set(x, .22, z); g.scale.setScalar(s); return g; };
    const dat = (g, bo) => (ten, x, y, z, co, ngang = 1) => { for (const q of kho[bo][ten] || []) if (q.n === 'xa') { const m = new T.Mesh(q.g, tamVat); m.position.set(x, y, z); m.scale.set(co * ngang, co, co * ngang); g.add(m); } };
    const khoi = (g, ve) => { const t = tho(); ve(t); const h = t.xong(); rac.push(h); g.add(new T.Mesh(h, tamVat)); };
    const be = (t, w, h, d, x, z, mau = '#7d1410') => { t.them(hop(w, h, d), mau, 1, { p: [x, h / 2, z] }); t.them(hop(w + .08, .06, d + .08), '#a87a28', 2, { p: [x, h - .03, z] }); t.them(hop(w + .03, .03, d + .03), '#a87a28', 2, { p: [x, .06, z] }); };
    const xong = async (g, o, hien) => { await nghi(); gop(g, tamVat, vat, rac, muc, o); goc.add(g); cum.push([g, hien]); };
    const trongTam = (x, z) => Math.abs(x) < 10 && z < -8 && z > -42, trongHo = (x, z) => Math.abs(x) < 14 && z < -8 && z > -40;

    // Tam bảo: đo theo cảnh trong chùa, thu .46, lưng tầng cao nhất sát vách Bắc điện Phật (z -38)
    const tam = nhom(0, -38 + .46 * 15.6, .46);
    datTamBao(dat(tam, 'chua-tuong'));
    khoi(tam, t => {
        // bệ theo cảnh trong chùa: ba bệ lục giác của Tam Thế, bệ giật cấp của Chuẩn Đề
        be(t, 4.2, 2.75, 1.4, 0, -15.7); be(t, 4.6, 2.3, 1.1, 0, -14.3, '#6a100d'); be(t, 5, 1.57, .8, 0, -13.25);
        for (const x of [-1.5, 0, 1.5]) for (const [r0, r1, h, y, mau, k] of [[.6, .63, .07, 2.75, '#a87a28', 2], [.52, .52, .34, 2.82, '#7d1410', 1], [.64, .58, .06, 3.15, '#a87a28', 2]]) t.them(tru(r0, r1, h, 6), mau, k, { p: [x, y, -15.35], r: [0, Math.PI / 6, 0] });
        for (const [w, d, h, y, mau, k] of [[1.42, .82, .06, 2.33, '#a87a28', 2], [1.24, .68, .09, 2.405, '#7d1410', 1], [1.34, .76, .04, 2.46, '#a87a28', 2]]) t.them(hop(w, h, d), mau, k, { p: [0, y, -14.3] }); be(t, 1, .74, .7, 0, -12.3, '#6a100d');
        be(t, 3, 1.08, .8, 0, -11.45, '#8f150f');   // hương án, bát hương, đôi chân nến
        t.them(tien([[0, 0], [.16, 0], [.25, .06], [.27, .2], [.2, .27], [.23, .32], [0, .3]], 12), '#b9883a', 2, { p: [0, 1.08, -11.45] });
        for (const s of [-1, 1]) { t.them(tru(.05, .09, .42, 8), '#b9883a', 2, { p: [s * .8, 1.08, -11.45] }); t.them(tru(.035, .035, .24, 8), '#c8241c', 1, { p: [s * .8, 1.5, -11.45] }); t.them(tru(.02, .045, .11, 6), '#ffb84a', 3, { p: [s * .8, 1.74, -11.45] }); }
    });
    await xong(tam, [.075, .17], trongTam);

    // Đức Ông (bên trái người vào) và Đức Thánh Hiền (bên phải) ở hai đầu chùa Ông Hộ
    const ben = [-1, 1].map(s => nhom(s * 6.2 - s * .6 * 6.15, -26.35 + .6 * 5.72, .6)), d0 = dat(ben[0], 'chua-ban-ben'), d1 = dat(ben[1], 'chua-ban-ben');
    datBanBen((ten, x, ...con) => (x < 0 ? d0 : d1)(ten, x, ...con));
    for (const [i, g] of ben.entries()) {
        const x = (i ? 1 : -1) * 6.15;
        khoi(g, t => { be(t, 2.1, 1.31, .8, x, -5.75, '#6a100d'); be(t, 1, 1.51, .7, x, -5.68); be(t, 2, 2.46, .22, x, -6.05, '#6a100d'); });
        await xong(g, [.05, .11], trongHo);
    }

    // Hai pho Hộ pháp trong khám trên bệ đá (ông Ác bên trái, ông Thiện bên phải người vào); mỗi bên thêm một pho Kim Cương phía lối giữa
    for (const [ten, kim, s] of [['ho_phap_ac', 'kim_cuong_2', -1], ['ho_phap_thien', 'kim_cuong_1', 1]]) {
        const g = nhom(s * 3.45, -26.25, .6);
        khoi(g, t => {
            for (const [rx, rz, h, y, mau] of [[1.1, .68, .07, 0, '#6e6a72'], [1.04, .63, .24, .07, '#8a857c'], [1.1, .68, .06, .31, '#a09ca4']]) t.them(tru(1, 1, h, 20), mau, 0, { p: [0, y, 0], s: [rx, 1, rz] });
            t.them(hop(2.5, 3.5, .08), '#3d0907', 1, { p: [0, 1.75, -.72] });
            for (const d of [-1, 1]) { t.them(hop(.16, 3.75, .12), '#8f150f', 1, { p: [d * 1.22, 1.88, .55] }); t.them(hop(.04, 3.75, .02), '#a87a28', 2, { p: [d * 1.22, 1.88, .62] }); }
            t.them(hop(2.5, .5, .06), '#6a100d', 1, { p: [0, 3.42, .55] }); t.them(hop(2.62, .09, .12), '#a87a28', 2, { p: [0, 3.76, .55] }); t.them(hop(2.5, .035, .06), '#a87a28', 2, { p: [0, 3.14, .57] });
        });
        dat(g, 'chua-ho-phap')(ten, 0, .37, 0, .9);
        await xong(g, [.05, .11], trongHo);
        const k = nhom(s * 2.34, -25.65, .6);
        khoi(k, t => { t.them(tru(.52, .56, .26, 14), '#8a857c', 0); t.them(tru(.57, .57, .05, 14), '#a09ca4', 0, { p: [0, .26, 0] }); });
        dat(k, 'chua-kim-cuong')(kim, 0, .31, 0, .9);
        await xong(k, [.05, .11], trongHo);
    }
    const o = new T.Vector3();
    return () => {
        const x = uCam.value.x, z = uCam.value.z - goc.position.z;
        for (const [g, hien] of cum) g.visible = hien(x, z);
        for (const [g, gan, xa] of muc) { g.updateWorldMatrix(true, false); o.copy(gan.geometry.boundingSphere.center).applyMatrix4(g.matrixWorld); const sat = Math.hypot(x - o.x, z - (o.z - goc.position.z)) < 4.5; gan.visible = sat; xa.visible = !sat; }   // đo từ giữa khối tượng
    };
}

/** Trả { den, ngua, thuyen, theoMay }: đồ thờ trong đền, đôi ngựa (ẩn khi ngựa theo đám rước), thuyền rồng ngày hội và hàm đổi mức chi tiết mỗi khung hình. */
export async function bayDen(goc, { vat, rac, uCam, uT }) {
    const [d, kho] = await Promise.all([dungDenThanh({ uDenC: { value: new Float32Array(4) }, uCam, uT }, { nhe: true }), napKho(true)]);
    rac.push(...d.rac);
    const den = new T.Group(), ngua = [], muc = [];
    const xep = (cha, g, x, z, { y = SAN, ry = 0, s = TI_LE } = {}) => { g.position.set(x, y, z); g.rotation.y = ry; typeof s === 'number' ? g.scale.setScalar(s) : g.scale.set(...s); cha.add(g); return g; };
    const mon = (cha, ten, x, y, z, s, ry = 0) => { const g = new T.Group(); for (const p of kho[ten] || []) g.add(new T.Mesh(p.g, d.vat)); return xep(cha, g, x, z, { y, ry, s }); };
    // cụm dựng tại chỗ: tâm nhóm đặt ở tâm cụm để biết máy đang xa hay gần
    const cum = async (z, ve) => { await nghi(); const g = new T.Group(); g.position.z = z; ve(g); xep(den, gop(g, d.vat, vat, rac, muc), 0, z, { y: 0, s: 1 }); };

    // Giá Roi: án gỗ nhỏ giữa toà (mặt án ở y 1,19, chỗ đặt lễ chay, xem xuan-le-diem.js) và lư hương
    await cum(-46.6, g => { mon(g, 'ke_an', 0, SAN, 0, [1.2, 1.047, 1.047]); mon(g, 'lu_huong', 0, 1.19, -.08, .9); });
    // Giá Roi: long đình ở hồi phải, giá chấp kích ở hồi trái (theo ảnh chụp tại đền)
    const datCum = async (ten, x, z, o) => { await nghi(); xep(den, gop(d.nhom[ten], d.vat, vat, rac, muc), x, z, o); };
    await datCum('longDinh', 5.9, -45.6, { ry: -Math.PI / 2 });
    await datCum('chapKich', -5.9, -45.6, { ry: Math.PI / 2 });
    await datCum('thieuTa', 4.7, -53);          // bên tả của Thánh là phía Đông (+x)
    await datCum('thieuHuu', -4.7, -53);
    await datCum('thieuHuong', 0, -52.4);       // án công đồng giữa toà, cuốn thư trên cửa phía sau
    await datCum('bienLon', 0, -42.75, { y: 1.72 });   // 李世國師 trên cửa giữa toà Giá Roi
    await datCum('bienNho', 0, -48.6, { y: 1.86 });    // 大法師 phía trong, sau án
    await datCum('cauDoiGiaRoi', 0, -42.28, { y: -.09 });   // đôi ván câu đối áp hai cột ngoài gian giữa
    await datCum('phuQuoc', 0, -57.5);          // hương án bảo vật, ngai, cửa võng
    await datCum('tuongDong', 0, -60.8);        // ban tượng đồng trước cửa cung cấm

    await nghi();
    for (const [ten, s] of [['nguaHong', -1], ['nguaBach', 1]]) ngua.push(xep(goc, gop(d.nhom[ten], d.vat, vat, rac, muc), s * 4.69, -50.4, { ry: -s * 1.42 }));
    // Thuyền rồng rước hội: ngày thường cất, chỉ bày trong hội thu; chỗ đặt trước tam quan nội là ước (chưa có ảnh chỉ vị trí)
    const thuyen = xep(goc, gop(d.nhom.thuyenRong, d.vat, vat, rac, muc), -6.9, .35, { y: .02 }); thuyen.visible = false;
    goc.add(den);
    const tam = new T.Vector3();
    /** Chọn mức chi tiết theo chỗ máy quay đang đứng. */
    const theoMay = () => {
        for (const [nhom, gan, xa] of muc) { const o = tam.setFromMatrixPosition(nhom.matrixWorld), sat = Math.hypot(uCam.value.x - o.x, uCam.value.z - o.z) < 5.6; gan.visible = sat; xa.visible = !sat; }
    };
    return { den, ngua, thuyen, theoMay };
}
