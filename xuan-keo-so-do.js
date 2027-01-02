// Mặt bằng chùa Keo (Thần Quang tự, xã Vũ Tiên, tỉnh Hưng Yên). Dùng chung cho cảnh 3D (xuan-keo-nha.js) và sơ đồ đi dạo.
// Đơn vị: 1 = 1/0,7 mét. Trục: +z là Nam (phía cổng), +x là Đông. Tam quan nội ở z = 0.
// Nguồn: sơ đồ khuôn viên dựng tại chùa (ảnh báo Dân Việt 12/2025): thứ tự toà, nhà Tổ sau gác chuông, nhà Mẫu phía Đông,
// nhà Tứ Ân phía Tây, hai hành lang gập vào gác chuông. Số đo và số gian: chuakeo.com.vn (2025). Ba hồ: ảnh chụp trên cao.
// Kích thước ba hồ, sân, đường quanh hồ, hành lang: theo bảng đối chiếu 02/01/2027 (chuakeo.com.vn, báo 2025).
// Chưa có nguồn: vị trí hai hồ bên so với sân, các nhà phía sau; những phần đó ước theo ảnh chụp trên cao.

// [x0, x1, z0, z1]
export const HO = [
    [-38.85, 38.85, 4, 27.4],    // hồ trước chùa: 111 × 33,5 m
    [16.3, 38.9, -81.5, -1],     // hồ Đông: 32,3 × 115 m
    [-40, -16.3, -81.5, -1]      // hồ Tây: 33,9 × 115 m
];

// Các toà: tên trên sơ đồ, tâm (x, z), ngang × sâu
export const NHA = [
    { id: 'tqngoai', x: 0, z: 31.4, w: 9.2, d: 5.4 },
    { id: 'tqnoi', x: 0, z: 0, w: 8.1, d: 3.8 },
    { id: 'ongho', x: 0, z: -23.4, w: 17.15, d: 7.7 },
    { id: 'ongmuong', x: 0, z: -30.4, w: 4.9, d: 6.3 },
    { id: 'tambao', x: 0, z: -35.8, w: 6.3, d: 4.8 },
    { id: 'giaroi', x: 0, z: -45.6, w: 13.3, d: 6.8 },
    { id: 'thieuhuong', x: 0, z: -52.2, w: 13.3, d: 5.3 },
    { id: 'phuquoc', x: 0, z: -58.1, w: 4.8, d: 6.5 },
    { id: 'thuongdien', x: 0, z: -64.4, w: 7, d: 6 },
    { id: 'gacchuong', x: 0, z: -75.5, w: 6, d: 6.25 },
    { id: 'hlang_d', x: 12.35, z: -49, w: 2.9, d: 56.2 },
    { id: 'hlang_t', x: -12.35, z: -49, w: 2.9, d: 56.2 },
    { id: 'hlang_dn', x: 7.5, z: -75.7, w: 7.7, d: 2.8 },
    { id: 'hlang_tn', x: -7.5, z: -75.7, w: 7.7, d: 2.8 },
    { id: 'nhamau', x: 16.4, z: -89.5, w: 5.6, d: 15 },
    { id: 'nhatuan', x: -16.4, z: -89.5, w: 5.6, d: 15 },
    { id: 'nhato', x: 0, z: -103, w: 17, d: 6.6 }
];

// Những chỗ đi tới được. stand: chỗ người đứng; qua: điểm đi vòng trước khi tới (tránh đồ trong nhà); may: [x, cao, z, nhìn x, nhìn cao, nhìn z, góc ống kính (không ghi = 60)] khi tới nơi.
export const NOI = [
    { id: 'cong', ten: 'Tam quan ngoại', stand: [0, 40], may: [-4.4, 1.4, 46.4, 1.9, 2.5, 31, 62], loi: 'Cổng ngoài ba gian hai chái, mở bốn phía, trước có bốn trụ biểu. Qua cổng là hồ nước trước chùa.' },
    { id: 'ho', ten: 'Hồ trước chùa', stand: [17.5, 28.7], may: [21, 1.8, 33, 4, 2.0, 8], loi: 'Chùa có ba hồ bao ba mặt. Người đi lễ đi đường lát đá rộng hơn hai mét vòng quanh đầu hồ để sang tam quan nội.' },
    { id: 'tqnoi', ten: 'Tam quan nội', stand: [1.6, 2.4], may: [6.2, 1.4, 11, -.4, 2.3, 0, 62], loi: 'Cửa giữa là đôi cánh gỗ chạm rồng chầu, thường đóng. Đi vào bằng hai cổng đá nhỏ hai bên. Trước cổng có hai cột cờ.' },
    { id: 'ongho', ten: 'Chùa Ông Hộ', stand: [6.4, -16.2], may: [11.4, 1.4, -12.9, -.4, 2.3, -20.4, 64], loi: 'Toà bảy gian đầu tiên của khu thờ Phật. Thắp hương ở lư công đồng ngoài sân, không mang hương vào trong chùa.' },
    { id: 'ongmuong', ten: 'Ống muống', stand: [.72, -31], may: [.35, 1.9, -27.5, .05, 1, -35, 66], ro: true, loi: 'Ống muống nối chùa Ông Hộ với điện Phật. Giữa toà là khám Cửu Long với tượng Thích Ca sơ sinh, nhìn vào trong là ban Tam bảo.' },
    { id: 'vuondai', ten: 'Điện thờ Phật', stand: [8.6, -34.2], may: [10.6, 1.5, -40, 6.4, 2.4, -30, 62], loi: 'Hai bên ống muống và điện Phật là vườn cây đại có lan can đá, hành lang chạy dọc phía ngoài.' },
    { id: 'hanhlang', ten: 'Hành lang', stand: [12.65, -55.2], may: [12.25, 1.38, -50.5, 12.3, 1.75, -70, 66], ro: true, loi: 'Hai dãy hành lang chạy dọc hai bên khu thờ Phật và đền Thánh, cột gỗ mở vào sân, phía ngoài bưng ván.' },
    { id: 'denthanh', ten: 'Đền Thánh', stand: [2.5, -49.4], qua: [[4.6, -41.3], [4.6, -49.2]], may: [1.0, 1.75, -45.4, 3.6, 1.05, -50.4, 66], ro: true, loi: 'Đền thờ Thiền sư Dương Không Lộ ở sau chùa Phật: Giá Roi, Thiêu Hương, Phụ Quốc rồi Thượng Điện.' },
    { id: 'gacchuong', ten: 'Gác chuông', stand: [3.5, -72.4], may: [8.2, 1.4, -65.2, -.5, 4.6, -75.5, 70], loi: 'Gác chuông gỗ ba tầng, mười hai mái đao, cao khoảng 11,5 mét. Tầng dưới treo khánh đá, các tầng trên treo chuông đồng.' },
    { id: 'vuonthap', ten: 'Vườn tháp', stand: [-.6, -87], may: [1.4, 1.4, -81.5, -2.2, 1.9, -92], loi: 'Sau gác chuông là vườn cây và những ngôi tháp gạch, lối đi xuống nhà Tổ, nhà Mẫu.' },
    { id: 'nhato', ten: 'Nhà Tổ, nhà Mẫu', stand: [0, -96], may: [3.4, 1.4, -89.5, -.8, 2.3, -103, 62], loi: 'Nhà Tổ ở chính giữa phía sau, phủ Mẫu ở bên Đông, nhà Tứ Ân ở bên Tây.' }
];

// Đường đi: điểm nút và các đoạn nối. Đi lại chỉ theo những đoạn này nên không xuyên tường, không rơi xuống hồ.
// Vào chùa Ông Hộ bằng bộ cửa giữa, sang ống muống bằng hai cửa bên (bộ cửa giữa phía trong thường đóng).
export const NUT = {
    cong: [0, 40], tqng: [0, 31.4], boN: [0, 28.4], dN: [40.3, 28.4], tN: [-40.3, 28.4], dB: [40.3, 2.4], tB: [-40.3, 2.4], boB: [0, 2.4],
    gd: [16, 2.4], gt: [-16, 2.4], gdT: [16, -.6], gtT: [-16, -.6], mdB: [15, -4], mtB: [-15, -4], sdB: [14.3, -16.4], stB: [-14.3, -16.4], ongho: [0, -16.4],
    ld: [2.7, -16.4], lg: [2.7, -19.4], hoS: [0, -21], hoT: [0, -22.3], hoG: [0, -24.9],
    cd: [1.75, -25.8], ct: [-1.75, -25.8], omD: [1.75, -28.4], omT: [-1.75, -28.4], ttD: [1.75, -32.8], ttT: [-1.75, -32.8], tb: [0, -33],
    cgd: [9.9, -17.6], cgt: [-9.9, -17.6], cdd: [9.9, -23], cdt: [-9.9, -23], hd1: [9.4, -33], ht1: [-9.4, -33], hd2: [9.4, -40.9], ht2: [-9.4, -40.9], denthanh: [0, -40.9],
    hd3: [9.4, -68.3], ht3: [-9.4, -68.3], sau: [0, -68.5], ngd: [15.2, -68.3], ngt: [-15.2, -68.3], rd: [15.2, -80.5], rt: [-15.2, -80.5], vd: [9, -80.5], vt: [-9, -80.5], vg: [0, -80.5],
    hlv: [12.2, -41.5], hlg: [12.2, -55], vuonthap: [0, -82], s1: [0, -96.5], sd: [11, -96.5], st: [-11, -96.5]
};
export const DOAN = 'cong-tqng tqng-boN boN-dN boN-tN dN-dB tN-tB dB-gd tB-gt gd-boB boB-gt gd-gdT gt-gtT gdT-mdB gtT-mtB mdB-sdB mtB-stB sdB-ongho stB-ongho ongho-ld ld-lg lg-hoS hoS-hoT hoT-hoG hoG-cd hoG-ct cd-omD ct-omT omD-ttD omT-ttT ttD-tb ttT-tb sdB-cgd stB-cgt cgd-cdd cgt-cdt cdd-hd1 cdt-ht1 hd1-hd2 ht1-ht2 hd2-denthanh ht2-denthanh hd2-hd3 hd2-hlv hlv-hlg ht2-ht3 hd3-sau ht3-sau hd3-ngd ht3-ngt ngd-rd ngt-rt rd-vd rt-vt vd-vg vt-vg vg-vuonthap vuonthap-s1 s1-sd s1-st'.split(' ').map(d => d.split('-'));

// Những nền nhà đi qua được: [x0, x1, z0, z1, cao]; và các bậu cửa: [z, cao bậu].
const NEN = [[-4.6, 4.6, 28.5, 34.3, .31], [-8.9, 8.9, -27.5, -19.25, .25], [-3.1, 3.1, -33.6, -27.5, .25], [-3.5, 3.5, -38.5, -33.6, .25], [-6.95, 6.95, -49.3, -42, .3], [10.95, 13.75, -77, -23.2, .2], [-13.75, -10.95, -77, -23.2, .2]];
const BAU = [-22.3, -26.82];
/** Độ cao chân người ở (x, z): lên nền nhà thì cao dần ở mép, qua bậu cửa thì nhấc chân. */
export function caoNen(x, z) {
    let h = 0;
    for (const [x0, x1, z0, z1, c] of NEN) { const k = Math.min(x - x0, x1 - x, z - z0, z1 - z) / .4 + .5; if (k > 0) h = Math.max(h, c * Math.min(1, k)); }
    if (h > 0 && Math.abs(x) < 3) for (const b of BAU) { const d = Math.abs(z - b) / .5; if (d < 1) h += .34 * Math.cos(d * Math.PI / 2); }
    return h;
}

/** Chỗ trên mạng đường gần điểm (x, z) nhất: { l: cách bao xa, a, b: hai đầu đoạn, p: [x, z] }. */
export function ganDuong(x, z) {
    let gan = null;
    for (const [a, b] of DOAN) {
        const [ax, az] = NUT[a], [bx, bz] = NUT[b], vx = bx - ax, vz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1))), px = ax + vx * k, pz = az + vz * k, l = Math.hypot(px - x, pz - z);
        if (!gan || l < gan.l) gan = { l, a, b, p: [px, pz] };
    }
    return gan;
}
const dai = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const gon = ds => ds.filter((q, i) => !i || dai(q, ds[i - 1]) > .05);

/** Đường ngắn nhất từ chỗ đang đứng (x, z) tới điểm nút dich. Trả về danh sách [x, z], bắt đầu ở chỗ đang đứng. */
export function duongDi(x, z, dich) {
    // Bước vào mạng đường ở chỗ gần nhất trên các đoạn, khỏi quay lại điểm nút cũ.
    const gan = ganDuong(x, z);
    const ke = {}; for (const [a, b] of DOAN) { const l = Math.hypot(NUT[a][0] - NUT[b][0], NUT[a][1] - NUT[b][1]); (ke[a] ||= []).push([b, l]); (ke[b] ||= []).push([a, l]); }
    const xa = {}, truoc = {}, con = new Set(Object.keys(NUT));
    for (const k of [gan.a, gan.b]) xa[k] = Math.hypot(NUT[k][0] - gan.p[0], NUT[k][1] - gan.p[1]);
    while (con.size) {
        let u = null; for (const k of con) if (xa[k] !== undefined && (u === null || xa[k] < xa[u])) u = k;
        if (u === null || u === dich) break; con.delete(u);
        for (const [v, l] of ke[u] || []) if (xa[v] === undefined || xa[u] + l < xa[v]) { xa[v] = xa[u] + l; truoc[v] = u; }
    }
    const nut = []; for (let k = dich; k; k = truoc[k]) nut.unshift(NUT[k]);
    return gon([[x, z], gan.p, ...nut]);
}

/** Đường tới một chỗ bất kỳ (chạm xuống đất): đi tới chỗ trên mạng đường gần chỗ chạm nhất. */
export function duongToi(x, z, tx, tz) {
    const dich = ganDuong(tx, tz), dau = ganDuong(x, z), la = (p, q) => (p.a === q.a && p.b === q.b);
    if (la(dau, dich)) return gon([[x, z], dau.p, dich.p]);
    const doDai = ds => ds.reduce((s, q, i) => s + (i ? dai(q, ds[i - 1]) : 0), 0);
    return [dich.a, dich.b].map(k => gon([...duongDi(x, z, k), dich.p])).sort((p, q) => doDai(p) - doDai(q))[0];
}
