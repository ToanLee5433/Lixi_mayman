// Chỗ đặt lễ và góc máy của các ban trong buổi đi lễ chùa Keo. Cảnh chùa, đền dựng ở xuan-chua.js, xuan-hoi-canh.js: khi ban dời chỗ thì chỉ sửa ở đây.
import * as T from './three.js?v=188';
import { tho, hop, tien, tru, cau } from './xuan-chua.js?v=cd27';

// mat: những điểm quanh mặt tượng, xuan.js đẩy khung hình cho mặt nằm trọn phía trên bảng việc. rong: người lễ chỉ nép trong khoảng |x| này (toà hẹp).
// may: [máy x, y, z, nhìn x, y, z, góc mở]. Chùa Phật tính theo gốc cửa chùa (Z0), đền Thánh theo gốc quần thể (ZH).
// Ở ngoài trời, xuan.js đẩy khung hình lên cho khỏi bị bảng việc che, nên điểm nhìn đặt cao hơn án khoảng nửa đơn vị.
export const DIEM = {
    // che: [x0, x1, y0, y1, z0, z1] bao tượng và lễ vật, người đi lễ không được đè lên; tam: [x, z] giữa ban
    chinhDien: { may: [.35, 3.2, -2.5, -.05, 2.15, -12, 56], che: [-2.6, 3.9, 1.1, 5.6, -15.6, -11.2], tam: [0, -11.4], mat: [[0, 2.5, -12.1], [0, 5.25, -15.35], [-1.5, 5.25, -15.35], [1.5, 5.25, -15.35]] },
    ducOng: { may: [-3.96, 2.8, -2.04, -6.15, 2.35, -5.6, 48], che: [-7.2, -5.2, 1.2, 3.8, -6.1, -5.2], tam: [-6.15, -5.6], mat: [[-6.15, 2.45, -5.5], [-6.15, 3.15, -5.5]] },
    thanhHien: { may: [3.96, 2.8, -2.04, 6.15, 2.35, -5.6, 48], che: [5.2, 7.1, 1.2, 3.8, -6.1, -5.2], tam: [6.15, -5.6], mat: [[6.15, 2.45, -5.5], [6.15, 3.15, -5.5]] },
    giaRoi: {
        may: [0, 2.4, -42.9, 0, 1.85, -46.6, 58], che: [-1.1, 1.1, 1.1, 1.75, -46.8, -46.2], tam: [0, -46.6], mat: [[0, 1.19, -46.4], [0, 1.6, -46.68]], tu: [0, .6, -44.6],   // tu: chỗ món lễ bay lên từ tay người dâng
        mon: { hoa: [-.5, 1.19, -46.44], xoi: [-.27, 1.19, -46.4], nuoc: [0, 1.19, -46.36], oan: [.27, 1.19, -46.4], qua: [.52, 1.19, -46.44] }
    },
    // pho tượng đồng ở hiên sau toà Phụ Quốc, trước cửa cung cấm: lễ Đức Thánh tại đây
    tuongDong: { may: [0, 1.85, -58.6, 0, 1.45, -61, 50], che: [-.5, .5, 1.0, 1.8, -61.3, -60.4], tam: [0, -60.5], rong: 1.75, mat: [[0, 1.35, -60.9], [0, 1.78, -60.9]] },
    congDong: { may: [0, 1.75, -48.75, -.1, 1.2, -52.4, 56], che: [-.7, .7, .7, 2.1, -52.9, -51.9], tam: [0, -52.4], mat: [[0, 1.2, -52.4], [0, 1.85, -52.4]] }
};

const VE = {
    hoa: t => { t.them(tien([[0, 0], [.14, 0], [.2, .07], [.21, .09], [0, .08]], 16), '#e8e2d2', 1); for (const [x, z, k] of [[0, 0, 1.15], [-.1, .06, .8], [.1, .05, .85]]) { for (let j = 0; j < 8; j++) { const a = j / 4 * Math.PI; t.them(cau(8), j % 2 ? '#ff6f9e' : '#ffaac6', 7, { p: [x + Math.sin(a) * .045 * k, .15 * k, z + Math.cos(a) * .045 * k], s: [.035 * k, .09 * k, .018 * k], r: [Math.cos(a) * .6, a, 0] }); } t.them(cau(8), '#ffd23a', 7, { p: [x, .13 * k, z], s: [.032, .032, .032] }); } },
    qua: t => { t.them(tien([[0, 0], [.08, 0], [.05, .05], [.22, .1], [.23, .12], [0, .11]], 16), '#b9883a', 2); for (const [x, z, c] of [[-.11, .02, '#f2a20c'], [.11, .01, '#3a9a30'], [0, -.09, '#f2c40c'], [0, .11, '#e8481a']]) t.them(cau(12), c, 7, { p: [x, .19, z], s: [.085, .082, .085] }); t.them(cau(12), '#f2a20c', 7, { p: [0, .31, 0], s: [.09, .088, .09] }); },
    oan: t => { t.them(tien([[0, 0], [.15, 0], [.18, .03], [0, .03]], 16), '#c81e1e', 1); ['#d8241c', '#f2a20c', '#2e8a3a', '#f2d23a', '#d8508a'].forEach((m, i) => t.them(tru(.11 - i * .017, .11 - (i + 1) * .017, .07, 16), m, 7, { p: [0, .03 + i * .07, 0] })); t.them(cau(8), '#f0b448', 2, { p: [0, .41, 0], s: [.035, .045, .035] }); },
    xoi: t => { t.them(tien([[0, 0], [.1, 0], [.13, .03], [0, .03]], 16), '#e8e2d2', 1); t.them(cau(12), '#f2b80c', 7, { p: [0, .03, 0], s: [.11, .09, .11] }); },
    nuoc: t => { t.them(hop(.3, .02, .09), '#8f150f', 1, { p: [0, .01, 0] }); for (const x of [-.09, 0, .09]) t.them(tru(.022, .033, .06, 10), '#e8e2d2', 1, { p: [x, .02, 0] }); }
};

/** Bày lễ lên nhang án Giá Roi trong quần thể (goc = quanThe.goc). dat(id, 0..1) cho món bay lên ban; don() khi hạ lễ. */
export function leDen(goc) {
    let vat = null;
    goc.traverse(o => { const m = o.material; if (o.isMesh && o.geometry.attributes.aC && m.side === T.DoubleSide && (!vat || vat.defines?.CAT)) vat = m; });   // cùng chất liệu với nhà cửa
    const mon = new Map(), { tu, mon: cho } = DIEM.giaRoi;
    return {
        dat(id, u) {
            if (!vat || !VE[id] || !cho[id]) return;
            let g = mon.get(id);
            if (!g) { const t = tho(); VE[id](t); g = new T.Mesh(t.xong(), vat); g.frustumCulled = false; goc.add(g); mon.set(id, g); }
            const e = 1 - Math.pow(1 - Math.min(1, u), 3), o = cho[id];
            g.position.set(tu[0] + (o[0] - tu[0]) * e, tu[1] + (o[1] - tu[1]) * e + Math.sin(e * Math.PI) * .45, tu[2] + (o[2] - tu[2]) * e);
        },
        don() { for (const g of mon.values()) { goc.remove(g); g.geometry.dispose(); } mon.clear(); }
    };
}
