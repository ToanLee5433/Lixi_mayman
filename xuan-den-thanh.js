// Đồ thờ khu đền Thánh chùa Keo (Thiền sư Dương Không Lộ), dựng rời để cảnh chùa ghép vào.
// Khối ở art/3d/den-thanh*.bin (tools/art3d/den/), chữ Hán ở art/den-thanh/*.webp (chép nét theo ảnh).
// dungDenThanh(U) trả { vat, nhom: { tuongDong, phuQuoc, thieuHuong, giaRoi } }, mỗi cụm gốc ở giữa sàn, mặt trước nhìn +z, đơn vị mét.
import * as T from './three.js?v=188';
import { tai } from './chay-canh.js?v=sua1';
import { vatVS, vatFS } from './xuan-chua.js';

export const napKho = (nhe, goc = '') => tai(null, `${goc}art/3d/den-thanh${nhe ? '-nhe' : ''}.bin?v=den1`);

export async function dungDenThanh(U, { nhe = false, goc = '' } = {}) {
    const FS = vatFS(U.uDenC.value.length / 4), rac = [];
    const vat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: vatVS, fragmentShader: FS, uniforms: U }); rac.push(vat);
    const kho = await napKho(nhe, goc);
    const dat = (nhom, ten, x = 0, y = 0, z = 0, { ry = 0, s = 1, lat = false } = {}) => {
        const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.set(lat ? -s : s, s, s); g.name = ten;
        for (const p of kho[ten] || []) g.add(new T.Mesh(p.g, vat));
        nhom.add(g); return g;
    };
    const nhom = { tuongDong: new T.Group(), phuQuoc: new T.Group(), thieuHuong: new T.Group(), giaRoi: new T.Group() };
    for (const [k, g] of Object.entries(nhom)) g.name = k;

    // Chữ: nét trắng trên nền đen chép theo ảnh, tô lên tấm gỗ son. Tấm tự sáng theo đèn toà (MeshBasic).
    const anh = ten => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = `${goc}art/den-thanh/${ten}.webp?v=den2`; });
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
    const tam = async (nhomX, ten, x, y, z, w, h, nen = '#3a0f0a', muc = '#e9b64c', vien = '#1a0503') => {
        const map = await toMau(ten, nen, muc, vien); if (!map) return null;
        const m = new T.MeshBasicMaterial({ map }); rac.push(m);
        const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.name = ten; nhomX.add(o); return o;
    };
    // chữ Việt trên hòm công đức (đúng chữ vàng như ở đền)
    const chuHom = (() => {
        const c = document.createElement('canvas'); c.width = 512; c.height = 160;
        const x = c.getContext('2d'); x.fillStyle = '#e8b53c'; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.font = '700 62px "Times New Roman", serif'; x.fillText('HÒM CÔNG ĐỨC', 256, 80);
        const t = new T.CanvasTexture(c); rac.push(t);
        const m = new T.MeshBasicMaterial({ map: t, transparent: true }); rac.push(m); return m;
    })();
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

    return { vat, nhom, rac };
}
