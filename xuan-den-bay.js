// Bày đồ thờ đã nặn (xuan-den-thanh.js) vào các toà đền Thánh của cảnh chùa Keo ngoài trời.
// Toạ độ theo gốc quần thể; mô hình tính bằng mét, còn cảnh 1 đơn vị = 1/0,7 m.
// Mỗi cụm được gộp thành một khối và dùng chung chất liệu với nhà cửa, để máy yếu chỉ thêm vài lượt vẽ.
import * as T from './three.js?v=188';
import { napKho, dungDenThanh } from './xuan-den-thanh.js?v=cd22';
import { tai } from './chay-canh.js?v=viec1';

const TI_LE = .72, SAN = .3;   // SAN: mặt nền các toà

/** Bớt tam giác: dồn các đỉnh cùng màu nằm trong một ô vuông cạnh `o` về một đỉnh. */
function thua(P, N, C, I, o) {
    const so = new Map(), moi = new Uint32Array(P.length / 3), dau = [], tong = [], dem = [];
    for (let i = 0; i < moi.length; i++) {
        const k = Math.round(P[i * 3] / o) + ',' + Math.round(P[i * 3 + 1] / o) + ',' + Math.round(P[i * 3 + 2] / o) + ',' + (C[i * 4] >> 4) + ',' + (C[i * 4 + 1] >> 4) + ',' + (C[i * 4 + 2] >> 4) + ',' + (N[i * 3] * .36 + N[i * 3 + 1] * .8 + N[i * 3 + 2] * .48 > 0) + (o < .03 ? ',' + (N[i * 3] > .3) + (N[i * 3] < -.3) + (N[i * 3 + 2] > .3) + (N[i * 3 + 2] < -.3) : '');   // hai mặt ngược nhau (vải, ván mỏng) không được dồn làm một, kẻo triệt pháp tuyến thành vệt đen
        let j = so.get(k);
        if (j === undefined) { j = dau.length; so.set(k, j); dau.push(i); tong.push(0, 0, 0, 0, 0, 0); dem.push(0); }
        for (let t = 0; t < 3; t++) { tong[j * 6 + t] += P[i * 3 + t]; tong[j * 6 + 3 + t] += N[i * 3 + t]; }
        dem[j]++; moi[i] = j;
    }
    const n = dau.length, P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), C2 = new Uint8Array(n * 4), I2 = [];
    for (let j = 0; j < n; j++) {
        const dai = Math.hypot(tong[j * 6 + 3], tong[j * 6 + 4], tong[j * 6 + 5]) || 1;
        for (let t = 0; t < 3; t++) { P2[j * 3 + t] = tong[j * 6 + t] / dem[j]; N2[j * 3 + t] = tong[j * 6 + 3 + t] / dai; }
        C2.set(C.subarray(dau[j] * 4, dau[j] * 4 + 4), j * 4);
    }
    for (let i = 0; i < I.length; i += 3) { const a = moi[I[i]], b = moi[I[i + 1]], c = moi[I[i + 2]]; if (a !== b && b !== c && a !== c) I2.push(a, b, c); }
    return [P2, N2, C2, new Uint32Array(I2)];
}

/** Gộp mọi khối cùng chất liệu `cu` trong `nhom` thành khối dùng chất liệu `moi`; tấm chữ giữ riêng. */
function gop(nhom, cu, moi, rac, muc) {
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
    const hai = [.01, .05].map(o => {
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
    const lay = async (duoi, khuc) => {
        const kho = await tai(null, `art/3d/chua-so-sinh${duoi}.bin?v=cd22`), ds = [];
        for (const ten in kho) if (ten !== 'so_sinh_than') for (const q of kho[ten]) if (q.n === khuc) { const o = new T.Mesh(q.g, vat); o.frustumCulled = false; nhom.add(o); ds.push(o); }   // so_sinh_than là mình trần lớp dưới, không hiện cùng áo
        return ds;
    };
    const tam = await lay('-nhe', 'xa'), giua = new T.Vector3(); let dep = null;
    return () => {
        nhom.updateWorldMatrix(true, false); const o = giua.setFromMatrixPosition(nhom.matrixWorld), xa = Math.hypot(uCam.value.x - o.x, uCam.value.z - o.z);
        nhom.visible = xa < 16;
        if (!nhe && !dep && xa < 3.5) dep = lay('', 'gan').then(() => { nhom.remove(...tam); }).catch(e => console.warn(e));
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
    const cum = (z, ve) => { const g = new T.Group(); g.position.z = z; ve(g); xep(den, gop(g, d.vat, vat, rac, muc), 0, z, { y: 0, s: 1 }); };

    // Giá Roi: nhang án son, lư hương, đôi chân đèn, đôi bình hoa. Mặt án ở y 1,19 (chỗ đặt lễ chay, xem xuan-le-diem.js).
    cum(-46.6, g => {
        mon(g, 'an_son', 0, SAN, 0, .95);
        mon(g, 'lu_huong', 0, 1.19, -.08, .9);
        for (const s of [-1, 1]) { mon(g, 'chan_den', s * .8, 1.19, -.06, .7); mon(g, 'binh_hoa', s * .55, 1.19, -.12, .62); mon(g, 'hoa_vang', s * .55, 1.45, -.12, .6, s); }
    });
    // Thiêu Hương: án bát hương công đồng dưới mái nhỏ
    cum(-52.4, g => { mon(g, 'an_son', 0, SAN, 0, [.6, .957, 1.2]); mon(g, 'lu_huong_lon', 0, 1.2, 0, .78); });

    // Giá Roi: long đình ở hồi phải, giá chấp kích ở hồi trái (theo ảnh chụp tại đền)
    const datCum = (ten, x, z, o) => xep(den, gop(d.nhom[ten], d.vat, vat, rac, muc), x, z, o);
    datCum('longDinh', 5.9, -45.6, { ry: -Math.PI / 2 });
    datCum('chapKich', -5.9, -45.6, { ry: Math.PI / 2 });
    datCum('thieuTa', 4.7, -53);          // bên tả của Thánh là phía Đông (+x)
    datCum('thieuHuu', -4.7, -53);
    datCum('phuQuoc', 0, -57.5);          // hương án bảo vật, ngai, cửa võng
    datCum('tuongDong', 0, -60.8);        // ban tượng đồng trước cửa cung cấm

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
