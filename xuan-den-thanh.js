// Đồ thờ khu đền Thánh chùa Keo (Thiền sư Dương Không Lộ), dựng rời để cảnh chùa ghép vào.
// Khối ở art/3d/den-thanh*.bin (tools/art3d/den/), chữ Hán ở art/den-thanh/*.webp (chép nét theo ảnh).
// dungDenThanh(U) trả { vat, nhom: { tuongDong, phuQuoc, thieuHuong, giaRoi, nguaHong, nguaBach, longDinh, chapKich, thieuTa, thieuHuu, thuyenRong } },
// mỗi cụm gốc ở giữa sàn, mặt trước nhìn +z, đơn vị mét.
import * as T from './three.js?v=188';
import { tai } from './chay-canh.js?v=viec1';
import { vatVS, vatFS } from './xuan-chua.js?v=cd23';

export const napKho = (nhe, goc = '') => tai(null, `${goc}art/3d/den-thanh${nhe ? '-nhe' : ''}.bin?v=den9`);

export async function dungDenThanh(U, { nhe = false, goc = '' } = {}) {
    const FS = vatFS(U.uDenC.value.length / 4), rac = [];
    const vat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vatVS, fragmentShader: FS, uniforms: U }); rac.push(vat);
    const kho = await napKho(nhe, goc);
    const dat = (nhom, ten, x = 0, y = 0, z = 0, { ry = 0, s = 1, lat = false } = {}) => {
        const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.set(lat ? -s : s, s, s); g.name = ten;
        for (const p of kho[ten] || []) g.add(new T.Mesh(p.g, vat));
        nhom.add(g); return g;
    };
    const nhom = { tuongDong: new T.Group(), phuQuoc: new T.Group(), thieuHuong: new T.Group(), giaRoi: new T.Group(), nguaHong: new T.Group(), nguaBach: new T.Group(), longDinh: new T.Group(), chapKich: new T.Group(), thieuTa: new T.Group(), thieuHuu: new T.Group(), thuyenRong: new T.Group() };
    for (const [k, g] of Object.entries(nhom)) g.name = k;

    // Chữ: nét trắng trên nền đen chép theo ảnh, tô lên tấm gỗ son. Tấm tự sáng theo đèn toà (MeshBasic).
    const anh = ten => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `${goc}art/den-thanh/${ten}.webp?v=den9`; });
    const toMau = async (ten, nen, muc, vien) => {
        const a = await anh(ten); if (!a) return null;
        const c = document.createElement('canvas'); c.width = a.width; c.height = a.height;
        const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(a, 0, 0);
        const d = x.getImageData(0, 0, c.width, c.height), p = d.data, A = new T.Color(nen), B = new T.Color(muc), V = new T.Color(vien || nen);
        for (let i = 0; i < p.length; i += 4) {
            const j = i / 4, cot = j % c.width, hang = (j / c.width) | 0, m = p[i] / 255;
            const bong = vien && (p[Math.max(0, i - 4 * (c.width * 2 + 2))] / 255) > .5 && m < .5;
            const k = bong ? V : null, vang = .82 + .18 * Math.sin(cot * .11 + hang * .07);
            p[i] = 255 * (k ? k.r : A.r + (B.r * vang - A.r) * m);
            p[i + 1] = 255 * (k ? k.g : A.g + (B.g * vang - A.g) * m);
            p[i + 2] = 255 * (k ? k.b : A.b + (B.b * vang - A.b) * m);
        }
        x.putImageData(d, 0, 0);
        const ra = new T.CanvasTexture(c); ra.anisotropy = 4; rac.push(ra); return ra;
    };
    const tam = async (nhomX, ten, x, y, z, w, h, nen = '#5c2a2e', muc = '#e9b64c', vien = '#1a0503') => {
        const map = await toMau(ten, nen, muc, vien); if (!map) return null;
        const m = new T.MeshBasicMaterial({ map }); rac.push(m);
        const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.name = ten; nhomX.add(o); return o;
    };
    // chữ Việt trên hòm và biển (chép đúng chữ thấy ở đền)
    const chuViet = (dong, w = 512, h = 160, co = 62) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const x = c.getContext('2d'); x.fillStyle = '#e8b53c'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = `700 ${co}px "Times New Roman", serif`; dong.forEach((d, i) => x.fillText(d, w / 2, h * (i + .5) / dong.length));
        const t = new T.CanvasTexture(c); t.colorSpace = 'srgb'; rac.push(t);
        const m = new T.MeshBasicMaterial({ map: t, transparent: true }); rac.push(m); return m;
    };
    const chuHom = chuViet(['HÒM CÔNG ĐỨC']);
    const hom = (nhomX, x, y, z, { ry = 0, s = 1 } = {}) => {
        const g = dat(nhomX, 'hom', x, y, z, { ry, s });
        const o = new T.Mesh(new T.PlaneGeometry(.42, .13), chuHom); o.position.set(0, .52, .19); g.add(o); return g;
    };
    const kinh = new T.MeshBasicMaterial({ color: '#cfe6e0', transparent: true, opacity: .06, depthWrite: false }); rac.push(kinh);

    // ----- Ban tượng đồng trước cửa cung cấm: tủ kính giữa, hai hạc chầu, mõ bên trái, chuông bên phải -----
    const td = nhom.tuongDong;
    dat(td, 'khung_dai_tu', 0, 0, -.72);
    // đại tự đọc từ phải sang: 萬古英靈; hai ô thả xuống đọc từ phải sang: 嚴肅
    const chu = [['o-linh', -.75, 2.89], ['o-anh', -.25, 2.89], ['o-co', .25, 2.89], ['o-van', .75, 2.89], ['o-tuc', -.98, 2.47], ['o-nghiem', .98, 2.47]];
    await Promise.all(chu.map(([t, x, y], i) => tam(td, t, x, y, -.72 - .005, i < 4 ? .41 : .33, i < 4 ? .39 : .35)));
    // bệ hai cấp đỡ tủ kính
    dat(td, 'an_son', 0, 0, -.34, { s: .98 });
    const Y = .93;
    dat(td, 'kham_kinh', 0, Y, -.34);
    dat(td, 'sen_den', -.44, Y + .09, -.26, { s: 1.12 }); dat(td, 'sen_den', .44, Y + .09, -.26, { s: 1.12, lat: true });
    if (kho.tuong_thanh) dat(td, 'tuong_thanh', 0, Y + .08, -.36);
    for (const s of [-1, 1]) {
        const t = new T.Mesh(new T.PlaneGeometry(1.08, 1.4), kinh); t.position.set(0, Y + .79, -.34 + s * .32); td.add(t);
    }
    // án lễ phía trước
    dat(td, 'an_son', 0, 0, .42, { s: .86 });
    const M = .81;
    dat(td, 'lu_huong', 0, M, .4, { s: .82 });
    for (const s of [-1, 1]) {
        dat(td, 'binh_hoa', s * .66, M, .34, { s: .8 }); dat(td, 'hoa_vang', s * .66, M + .36, .34, { s: .85, ry: s });
        dat(td, 'chan_den', s * .47, M, .44, { s: .78 });
        dat(td, s < 0 ? 'buoi' : 'cam', s * .27, M, .5, { s: .62 });
    }
    dat(td, 'tao', -.3, M, .24, { s: .7 }); dat(td, 'oan', .33, M, .24, { s: .62 });
    // hòm công đức đứng trước án, lệch trái về phía mõ (theo ảnh chụp chéo)
    hom(td, -.5, 0, 1.0, { s: .88, ry: .1 });
    dat(td, 'huong_vong', .17, M, .3, { s: .8 });
    dat(td, 'hop_le', -.52, M, .22, { s: .62 }); dat(td, 'hop_le_xanh', .53, M, .22, { s: .55 });
    dat(td, 'hac', -1.25, 0, .02, { s: .9 }); dat(td, 'hac', 1.25, 0, .02, { s: .9, lat: true });
    dat(td, 'mo', -1.6, 0, .74, { ry: .35, s: 1.12 }); dat(td, 'chuong', 1.6, 0, .78, { ry: -.35, s: 1.3 });

    // ----- Toà Phụ Quốc: hương án bảo vật, ngai phủ áo sau giá kiếm, cửa võng trên cao, án son đặt lễ phía trước -----
    const pq = nhom.phuQuoc, MA = 1.45;
    // tấm chạm thủng: tranh nướng bóng sẵn (tools/art3d/den/huong_an.py), chỗ thủng trong suốt; cong theo dáng chân quỳ
    const cham = async (cha, ten, w, h, x, y, z, { ry = 0, phong = 0 } = {}) => {
        const a = await anh(ten); if (!a) return;
        let nguon = a;
        if (nhe) { nguon = document.createElement('canvas'); nguon.width = a.width >> 1; nguon.height = a.height >> 1; nguon.getContext('2d').drawImage(a, 0, 0, nguon.width, nguon.height); }
        const map = new T.CanvasTexture(nguon); map.colorSpace = 'srgb'; map.anisotropy = 4; rac.push(map);
        const m = new T.MeshBasicMaterial({ map, alphaTest: .5, side: T.DoubleSide, color: '#e6dccf' }); rac.push(m);
        const hinh = new T.PlaneGeometry(w, h, 1, phong ? 8 : 1); rac.push(hinh);
        const p = hinh.attributes.position;
        for (let i = 0; i < p.count; i++) { const v = p.getY(i) / h + .5; p.setZ(i, phong * v * v); }
        const o = new T.Mesh(hinh, m); o.position.set(x, y, z); o.rotation.y = ry; o.name = ten; cha.add(o);
    };
    dat(pq, 'cua_vong', 0, 0, -.86);
    dat(pq, 'huong_an', 0, 0, 0);
    await Promise.all([
        cham(pq, 'cua-vong', 2.72, 1.6, 0, 2.25, -.86),
        cham(pq, 'cham-da-ca', 2.04, .46, 0, .43, .69, { phong: .05 }),
        cham(pq, 'cham-da-ca', 2.04, .46, 0, .43, -.69, { phong: .05, ry: Math.PI }),
        cham(pq, 'cham-da-ca-hong', 1.32, .46, 1.065, .43, 0, { phong: .05, ry: Math.PI / 2 }),
        cham(pq, 'cham-da-ca-hong', 1.32, .46, -1.065, .43, 0, { phong: .05, ry: -Math.PI / 2 }),
    ]);
    dat(pq, 'ngai_ao', 0, MA + .07, -.4, { s: 1.16 });
    dat(pq, 'gia_kiem', 0, MA, -.07, { s: .82 });
    // đầu rồng nặn riêng: hai đầu tay ngai (sơn then điểm vàng), hai góc cửa võng (thếp vàng)
    for (const s of [-1, 1]) {
        dat(pq, 'dau_rong', s * .41, MA + .07 + .65, -.17, { s: 1.15, ry: s * .14, lat: s < 0 });
        dat(pq, 'dau_rong_vang', s * 1.1, 2.76, -.79, { s: 2.1, ry: -s * .5, lat: s < 0 });
        dat(pq, 'den_tho', s * 1.0, MA, .02);
    }
    dat(pq, 'lu_huong_lon', .02, MA, .3);
    dat(pq, 'huong_vong', .13, MA + .27, .3, { s: .7 });
    dat(pq, 'dinh_nghe', -.34, MA, .33); dat(pq, 'nghe', -.34, MA, .33);
    const bien = dat(pq, 'bien_ha', 0, MA, .68);
    const chuBien = (() => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 180;
        const x = c.getContext('2d'); x.fillStyle = '#ffd834'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '700 42px Arial, sans-serif'; x.fillText('HƯƠNG ÁN CHÙA KEO', 256, 58, 490); x.fillText('BẢO VẬT QUỐC GIA', 256, 122, 490);
        const t = new T.CanvasTexture(c); t.anisotropy = 4; rac.push(t);
        const m = new T.MeshBasicMaterial({ map: t, transparent: true }); rac.push(m); return m;
    })();
    const chuB = new T.Mesh(new T.PlaneGeometry(.53, .186), chuBien); chuB.position.set(0, .135, .019); bien.add(chuB);
    for (const s of [-1, 1]) {
        dat(pq, 'binh_hoa', s * .84, MA, .34, { s: .85 }); dat(pq, 'hoa_vang', s * .84, MA + .39, .34, { s: .9, ry: s });
        dat(pq, 'chan_den', s * .6, MA, .52, { s: .8 });
        dat(pq, 'oan', s * .52, MA, .12, { s: .62 });
    }
    // hai cột treo ván câu đối lòng mo: cột bên trái người xem mang vế "Việt địa…", bên phải "Nam thiên…"
    await Promise.all([[-1, 'cot-trai'], [1, 'cot-phai']].map(async ([s, ten]) => {
        const g = dat(pq, 'cot_cau_doi', s * 1.56, 0, .9, { ry: -s * .12 });
        const a = await anh(ten); if (!a) return;
        let nguon = a;
        if (nhe) { nguon = document.createElement('canvas'); nguon.width = a.width >> 1; nguon.height = a.height >> 1; nguon.getContext('2d').drawImage(a, 0, 0, nguon.width, nguon.height); }
        const map = new T.CanvasTexture(nguon); map.colorSpace = 'srgb'; map.anisotropy = 4; rac.push(map);
        const m = new T.MeshBasicMaterial({ map, color: '#e6dccf' }); rac.push(m);
        const hinh = new T.CylinderGeometry(.2, .2, 2.34, 24, 1, true, -1.3, 2.6); rac.push(hinh);
        const van = new T.Mesh(hinh, m); van.position.y = 1.6; van.name = ten; g.add(van);
    }));
    // án son đặt lễ chay trước hương án
    dat(pq, 'an_son', 0, 0, 1.28, { s: .8 });
    const ML = .752;
    for (const s of [-1, 1]) {
        dat(pq, 'hop_le', s * .6, ML, 1.28, { s: .68 });
        dat(pq, s < 0 ? 'buoi' : 'cam', s * .17, ML, 1.4, { s: .68 });
        dat(pq, 'hoa_hong', s * .35, ML + .02, 1.23, { s: .48 });
    }
    dat(pq, 'tao', 0, ML, 1.27, { s: .68 });
    hom(pq, -1.14, 0, 1.52, { ry: .2, s: .85 }); hom(pq, 1.14, 0, 1.52, { ry: -.2, s: .85 });

    // ----- Đôi ngựa thờ: mỗi con một nhóm, gốc giữa sàn, mặt quay +z; cảnh đặt ở x -4,3 (hồng) và +4,3 (bạch) -----
    for (const [cum, mon] of [[nhom.nguaHong, 'ngua_hong'], [nhom.nguaBach, 'ngua_bach']]) dat(cum, mon);
    const yem = await anh('yem-ngua');
    if (yem) {
        const map = new T.CanvasTexture(yem); map.colorSpace = 'srgb'; map.anisotropy = 4; rac.push(map);
        const m = new T.MeshBasicMaterial({ map, color: '#e6dccf', side: T.DoubleSide }); rac.push(m);
        const hinh = new T.PlaneGeometry(1, 1, 8, 32); rac.push(hinh);
        const p = hinh.attributes.position, uv = hinh.attributes.uv;
        for (let i = 0; i < p.count; i++) {
            // tấm phủ to: ôm lưng rồi rủ thẳng xuống hai bên sườn, gấu hơi xoè
            const d = (uv.getY(i) - .5) * 1.2, r = .25, q = r * Math.PI / 2, ra = Math.max(0, Math.abs(d) - q), z = -.31 + .52 * uv.getX(i);
            const a = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, d / r));
            p.setXYZ(i, r * Math.sin(a) + Math.sign(d) * ra * (.16 + .05 * Math.sin(z * 38)), 1.185 + .254 * Math.cos(a) - ra, z);
        }
        for (const cum of [nhom.nguaHong, nhom.nguaBach]) { const o = new T.Mesh(hinh, m); o.name = 'yem'; cum.add(o); }
    }

    // ----- Toà Giá Roi, gian hồi phải (nhìn vào): ba long đình có bánh xe, một đỏ hai vàng, dựa tường quay vào giữa -----
    for (const [i, mon] of ['long_dinh_do', 'long_dinh_vang', 'long_dinh_vang'].entries()) {
        const x = (i - 1) * 1.55;
        dat(nhom.longDinh, mon, x, 0, 0);
        for (const s of [-1, 1]) dat(nhom.longDinh, 'dau_rong_nho', x + s * .665, 1.735, 0, { ry: s * Math.PI / 2, s: .85 });
    }
    // ----- Gian hồi trái: giá chấp kích, bát bửu, quay vào giữa -----
    for (const x of [-.95, .95]) dat(nhom.chapKich, 'gia_chap_kich', x, 0, 0, { lat: x > 0 });

    // ----- Toà Thiêu Hương: bên tả treo khánh đồng, bên hữu treo chuông đồng; mỗi bên một khám mái đỏ sau án thấp -----
    const chuDau = chuViet(['HÒM', 'TIỀN DẦU NHANG'], 512, 200, 52);
    const banKham = g => {
        dat(g, 'kham_do', 0, 0, -.52); dat(g, 'do_kham', 0, 0, -.52);
        dat(g, 'an_den', 0, 0, .12);
        const A = .642;
        dat(g, 'bat_su', 0, A, -.02); dat(g, 'huong_vong', 0, A + .17, -.02, { s: .7 });
        dat(g, 'tao', 0, A, .26, { s: .7 });
        for (const s of [-1, 1]) {
            dat(g, 'binh_hoa', s * .40, A, .02, { s: .6 }); dat(g, 'hoa_vang', s * .40, A + .27, .02, { s: .65, ry: s });
            dat(g, s < 0 ? 'hop_le' : 'oan', s * .52, A, .2, { s: .6 });
        }
        const h = dat(g, 'hom_dau', 0, 0, .70);
        const o = new T.Mesh(new T.PlaneGeometry(.52, .20), chuDau); o.position.set(0, .19, .186); h.add(o);
    };
    banKham(nhom.thieuTa); banKham(nhom.thieuHuu);
    dat(nhom.thieuTa, 'khanh', -.95, 2.6, .35, { ry: .25 });
    dat(nhom.thieuTa, 'thuyen_nho', 1.15, 0, .35, { ry: -1.25 });
    dat(nhom.thieuTa, 'khay_roi', 1.35, 0, -.5, { ry: -.25 });
    dat(nhom.thieuHuu, 'chuong_treo', -.95, 2.75, .35);
    dat(nhom.thieuHuu, 'kieu_mui', 1.5, 0, 0, { ry: Math.PI / 2 - .15 });
    // thuyền rồng có mui, biển tên đúng như ở đền (dòng chữ nhỏ dưới biển không đọc được nên không chép)
    dat(nhom.thuyenRong, 'thuyen_rong', 0, 0, 0);
    dat(nhom.thuyenRong, 'dau_rong_nho', 1.22, .93, 0, { ry: Math.PI / 2, s: 1.15 });
    {
        const bg = new T.MeshBasicMaterial({ color: '#8e1c14' }), hinh = new T.PlaneGeometry(.5, .15); rac.push(bg, hinh);
        const a = new T.Mesh(hinh, bg); a.position.set(0, .56, .345); const chu_ = new T.Mesh(hinh, chuViet(['THUYỀN RỒNG'], 512, 154, 60)); chu_.position.z = .002; a.add(chu_); nhom.thuyenRong.add(a);
    }

    return { vat, nhom, rac };
}
