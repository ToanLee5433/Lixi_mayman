// Nghi lễ đi chùa Keo làm bằng tay: sắm lễ, châm hương, đặt lễ, khấn, lạy, hạ lễ, thụ lộc. Cảnh 3D do xuan-chua-le.js lo, tệp này lo tờ thao tác.
// Nguồn từng điểm ở docs/NGHI-LE-CHUA-KEO.md. Chỗ nào chùa Keo không công bố quy định thì theo tục chung và nói rõ trong “Vì sao làm vậy?”.
// Web không hỏi, không lưu tên hay điều người đi lễ khấn.

export const LE_VAT = [ // chay: true thì dâng được; không thì chạm vào sẽ nghe vì sao để lại
    { id: 'huong', ten: 'Hương', chay: true },
    { id: 'hoa', ten: 'Hoa sen', chay: true, canh: 0 },
    { id: 'qua', ten: 'Ngũ quả', chay: true, canh: 1 },
    { id: 'oan', ten: 'Oản', chay: true, canh: 2 },
    { id: 'xoi', ten: 'Xôi chè', chay: true },
    { id: 'nuoc', ten: 'Nước sạch', chay: true },
    { id: 'ga', ten: 'Gà luộc', chay: false, vi: 'Bàn Phật chỉ dâng đồ chay. Có chùa cho đặt lễ mặn ở ban Đức Ông hay ban Thánh, còn ở hội chùa Keo lễ dâng là đồ chay. Để gà ở nhà.', viDen: 'Ở hội chùa Keo lễ dâng là đồ chay, nên mâm này cũng không đặt gà.' },
    { id: 'ma', ten: 'Vàng mã', chay: false, vi: 'Lễ Phật không dâng vàng mã, tiền âm phủ. Giáo hội khuyên không đốt đồ mã ở nơi thờ tự.', viDen: 'Mâm này chỉ sắm lễ chay, không đặt vàng mã, tiền âm phủ.' },
    { id: 'tien', ten: 'Tiền lẻ', chay: false, vi: 'Đừng đặt tiền lên ban thờ hay tay tượng. Muốn công đức thì lát nữa bỏ vào hòm.', viDen: 'Đừng đặt tiền lên ban thờ hay tay tượng. Tiền công đức thì bỏ vào hòm.' }
];

/** Khay đã đủ để bưng đi chưa: có hương và ít nhất một món chay nữa. Người đi lễ vẫn được đi tiếp với ít hơn, đây chỉ là lời nhắc. */
export const nhacKhay = ds => !ds.includes('huong') ? 'Thiếu nén hương. Chạm “Hương” để lấy.' : ds.length < 2 ? 'Thêm hoa hoặc quả cho mâm lễ.' : 'Mâm lễ vậy là đủ. Quý ở lòng thành, không cần mâm cao.';

/** Hôm nay đi chùa khác ngày thường ra sao. am: {ngay, thang, nhuan}; mai: ngày âm hôm sau (tháng Chạp có năm thiếu, hôm 29 đã là ba mươi Tết); hoi: lễ hội của chùa Keo hôm nay (xuan-le-hoi.js) hoặc null. */
export function ngayLe(am, hoi, mai) {
    if (hoi) return { ten: hoi.ten, loi: hoi.loi };
    const { ngay, thang, nhuan } = am;
    if (!nhuan && thang === 1 && ngay <= 3) return { ten: 'Ba ngày Tết', loi: 'Người đi lễ rất đông. Đi chậm, xếp hàng, thắp một nén, khấn ngắn để người sau còn lễ.' };
    if (!nhuan && thang === 1 && ngay <= 15) return { ten: 'Đầu xuân', loi: 'Từ giao thừa đến rằm tháng Giêng là mùa đi lễ đầu năm, cầu cho cả nhà một năm bình an.' };
    if (ngay === 1) return { ten: 'Ngày mùng Một', loi: 'Nhiều người đi chùa cầu cho cả tháng bình an. Mâm lễ vẫn là đồ chay.' };
    if (ngay === 15) return { ten: 'Ngày rằm', loi: 'Ngày rằm chùa đông hơn thường. Mâm lễ vẫn là đồ chay.' };
    if (thang === 12 && mai?.thang === 1) return { ten: 'Ba mươi Tết', loi: 'Tối ba mươi nhiều người đi lễ tạ năm cũ, đón giao thừa.' };
    return { ten: 'Ngày thường', loi: 'Chùa vắng, thong thả lễ. Mùng Một, rằm và Tết đông hơn.' };
}

/** “ngày mùng 4 tháng Giêng năm Đinh Mùi” */
export const ngayKhan = (am, tenNam) => `ngày ${am.ngay <= 10 ? 'mùng ' : ''}${am.ngay} tháng ${am.thang === 1 ? 'Giêng' : am.thang === 12 ? 'Chạp' : am.thang}${am.nhuan ? ' nhuận' : ''} năm ${tenNam}`;

export const KHAN = {
    ducOng: ng => ['Nam mô A Di Đà Phật! (ba lần)', 'Con kính lạy Đức Ông Tu Đạt Tôn Giả, cùng chư vị Hộ pháp nơi cửa chùa.', `Hôm nay là ${ng}, con tên là … , ở … .`, 'Con xin được vào lễ Phật, giữ lòng trang nghiêm.'],
    phat: ng => ['Nam mô A Di Đà Phật! (ba lần)', 'Con lạy mười phương chư Phật, chư Bồ Tát.', `Hôm nay là ${ng}.`, 'Con tên là … , ở … . Thành tâm dâng hương hoa, lễ chay.', 'Cúi xin gia hộ cho cả nhà bình an, mạnh khỏe, trên thuận dưới hoà.', 'Con nguyện bớt giận, làm lành, hồi hướng cho ông bà cha mẹ.', 'Nam mô A Di Đà Phật! (ba lần)'],
    thanh: ng => ['Con kính lạy Đức Thánh Dương Không Lộ.', `Hôm nay là ${ng}.`, 'Con tên là … , ở … . Thành tâm dâng nén hương, lễ mọn.', 'Con nhớ ơn Ngài. Xin cho gia đình con bình an, làm ăn ngay thẳng.', 'Con xin bái tạ.'],
    ha: () => ['Con xin phép chư vị cho con được hạ lễ, thụ lộc.', 'Con xin bái tạ.']
};

// ---------- Hình vẽ ----------
const SVG = (vb, than, lop = '') => `<svg class="${lop}" viewBox="${vb}" aria-hidden="true">${than}</svg>`;
const canhSen = (x, y, r, mau) => [-60, -30, 30, 60, 0].map(g => `<ellipse cx="${x}" cy="${y - r * .55}" rx="${r * .3}" ry="${r * .62}" fill="${mau}" stroke="#8a1a3a" stroke-width="1" transform="rotate(${g} ${x} ${y})"/>`).join('');
const HINH = { // mỗi món vẽ trong khung 48×48
    huong: '<g stroke="#c8542a" stroke-width="2.6" stroke-linecap="round"><path d="M17 42 22 9M24 42V7M31 42 26 9"/></g><g fill="#ffb64a"><circle cx="22" cy="8" r="2.6"/><circle cx="24" cy="6" r="2.6"/><circle cx="26" cy="8" r="2.6"/></g><rect x="17" y="29" width="14" height="7" rx="2" fill="#e8b040"/>',
    hoa: `<path d="M24 30v13" stroke="#3a8a3a" stroke-width="3"/><ellipse cx="24" cy="42" rx="14" ry="4" fill="#2f7a3a"/>${canhSen(24, 32, 22, '#f59ab8')}<circle cx="24" cy="29" r="4" fill="#ffd263"/>`,
    qua: '<ellipse cx="24" cy="39" rx="20" ry="5" fill="#b8862a"/><circle cx="14" cy="31" r="8" fill="#f2a20c"/><circle cx="33" cy="31" r="8" fill="#d8301c"/><circle cx="24" cy="28" r="9" fill="#3a9a30"/><circle cx="19" cy="19" r="6.5" fill="#f2d23a"/><path d="M26 22c2-9 9-11 12-8-1 6-6 10-12 8z" fill="#f2c40c"/>',
    oan: '<ellipse cx="24" cy="42" rx="18" ry="4" fill="#c81e1e"/><path d="M11 41 15 31h18l4 10z" fill="#d8241c"/><path d="M15 31 18 22h12l3 9z" fill="#f2a20c"/><path d="M18 22 20.5 14h7L30 22z" fill="#2e8a3a"/><path d="M20.5 14 24 6l3.500 8z" fill="#f2d23a"/>',
    xoi: '<ellipse cx="18" cy="40" rx="16" ry="5" fill="#e8e2d2"/><path d="M4 39c0-18 28-18 28 0z" fill="#f4b62a"/><g fill="#ffe08a"><circle cx="13" cy="31" r="1.6"/><circle cx="20" cy="29" r="1.6"/><circle cx="24" cy="35" r="1.6"/></g><path d="M29 31h17l-3 11H32z" fill="#f6f1e4" stroke="#2a5ab0" stroke-width="1.4"/><ellipse cx="37.500" cy="31" rx="8.500" ry="2.600" fill="#c88a4a"/>',
    nuoc: '<path d="M13 14h22l-3 28H16z" fill="#f6f1e4" stroke="#2a5ab0" stroke-width="2"/><ellipse cx="24" cy="15" rx="10.500" ry="3.400" fill="#9fd4f0"/><path d="M15.500 27c5 3 12 3 17 0" stroke="#2a5ab0" stroke-width="1.600" fill="none"/>',
    ga: '<ellipse cx="24" cy="39" rx="20" ry="5" fill="#e8e2d2"/><path d="M8 35c0-12 14-14 22-9 2-8 7-12 11-9-3 2-3 5-2 8 4 9-6 14-16 14S9 40 8 35z" fill="#f2c45a"/><path d="M40 17l4 2-4 2z" fill="#e0761a"/><circle cx="38" cy="18" r="1.300" fill="#3a1a08"/>',
    ma: '<g stroke="#b8862a" stroke-width="1.400"><rect x="7" y="17" width="30" height="20" rx="2" fill="#f6d27a" transform="rotate(-9 22 27)"/><rect x="12" y="19" width="30" height="20" rx="2" fill="#ffe9a8" transform="rotate(6 27 29)"/></g><circle cx="27" cy="29" r="6" fill="#d8301c"/>',
    tien: '<g fill="#7fbf8a" stroke="#2f7a3a" stroke-width="1.400"><rect x="6" y="15" width="32" height="18" rx="2"/><rect x="11" y="22" width="32" height="18" rx="2"/></g><circle cx="27" cy="31" r="5" fill="#d8f0d0"/>'
};
const hinhVat = id => SVG('0 0 48 48', HINH[id], 'ln-vat');
const mam = ds => SVG('0 0 320 132', `<ellipse cx="160" cy="92" rx="156" ry="38" fill="#3a0a08" stroke="#e8b040" stroke-width="3"/><ellipse cx="160" cy="88" rx="138" ry="29" fill="#8f1a12"/>` + ds.map((id, i) => { const n = ds.length, x = 160 + (i - (n - 1) / 2) * Math.min(52, 260 / Math.max(1, n)); return `<svg x="${x - 30}" y="${38 + (i % 2) * 13}" width="60" height="60" viewBox="0 0 48 48">${HINH[id]}</svg>`; }).join(''), 'ln-mam');
/** Người đi lễ nhìn nghiêng: dung (đứng chắp tay), xa (cúi xá), quy (quỳ), lay (năm vóc sát đất). */
const AO = '#8a4a2a', DA = '#e8b088', TOC = '#241c1a';
const dau = (x, y) => `<circle cx="${x}" cy="${y}" r="12" fill="${DA}"/><path d="M${x - 12} ${y + 1}c-2-18 22-20 23-5-8-2-15-1-23 5z" fill="${TOC}"/>`;
const net = (d, w, m = AO) => `<path d="${d}" fill="none" stroke="${m}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const DANG = {
    dung: net('M74 128V100', 13, '#3a2418') + net('M74 100V58', 26) + net('M74 64 90 78 100 60', 9) + net('M100 61l4-10', 7, DA) + dau(77, 35),
    xa: net('M70 128 66 98', 13, '#3a2418') + net('M66 96 92 66', 26) + net('M88 70 92 92 108 80', 9) + net('M108 80l7-8', 7, DA) + dau(108, 52),
    quy: net('M96 124H56', 13, '#3a2418') + net('M96 122 72 118', 15) + net('M70 118V78', 26) + net('M70 84 86 98 96 80', 9) + net('M96 80l4-9', 7, DA) + dau(73, 55),
    lay: net('M74 126H42', 13, '#3a2418') + net('M72 124 60 110', 15) + net('M60 108 108 114', 26) + net('M104 116 122 127 142 126', 9) + net('M142 126h11', 7, DA) + dau(126, 112)
};
const nguoi = d => SVG('0 0 190 140', `<ellipse cx="95" cy="132" rx="80" ry="6" fill="#0005"/>` + Object.entries(DANG).map(([k, v]) => `<g data-dang="${k}"${k === d ? '' : ' hidden'}>${v}</g>`).join(''), 'ln-nguoi');
const BUP = SVG('0 0 120 120', `<path d="M60 12c-9 14-19 34-19 55 0 10 3 17 8 22l-9 24h18l2-101z" fill="${DA}" stroke="#8a4a2a" stroke-width="2.500" stroke-linejoin="round"/><path d="M60 12c9 14 19 34 19 55 0 10-3 17-8 22l9 24H62L60 12z" fill="#f2c49c" stroke="#8a4a2a" stroke-width="2.500" stroke-linejoin="round"/><path d="M60 20v82M50 45c2 14 3 27 2 40M70 45c-2 14-3 27-2 40" stroke="#8a4a2a" stroke-width="1.400" fill="none"/>`, 'ln-tay');
const huong = n => SVG('0 0 220 150', `<g class="ln-nen"><rect x="178" y="78" width="14" height="52" rx="3" fill="#d8241c"/><path d="M185 46c10 14 9 26 0 30-9-4-10-16 0-30z" fill="#ffb64a"/><path d="M185 60c5 7 4 13 0 15-4-2-5-8 0-15z" fill="#fff1c0"/><rect x="168" y="128" width="34" height="8" rx="3" fill="#b8862a"/></g>
    <g class="ln-que">${(n === 3 ? [-12, 0, 12] : [0]).map(d => `<g transform="translate(${d} 0) rotate(${d * .35} 96 130)"><path d="M96 128V28" stroke="#c8542a" stroke-width="4" stroke-linecap="round"/><path d="M96 66V28" stroke="#7a3a1a" stroke-width="5" stroke-linecap="round"/><g class="ln-lua"><path d="M96 4c9 12 8 22 0 26-8-4-9-14 0-26z" fill="#ff9a3a"/><path d="M96 14c4 6 4 11 0 13-4-2-4-7 0-13z" fill="#fff1c0"/></g><circle class="ln-than" cx="96" cy="27" r="4" fill="#ff6a2a"/><path class="ln-khoi" d="M96 22c-10-7 9-10 0-20" fill="none" stroke="#e8e2d2" stroke-width="2.500" stroke-linecap="round"/></g>`).join('')}</g>
    <g class="ln-bat"><path d="M52 112h88c-2 20-16 30-44 30s-42-10-44-30z" fill="#b8862a"/><ellipse cx="96" cy="112" rx="47" ry="8" fill="#d8c090"/><path d="M62 126c20 8 48 8 68 0" stroke="#ffe08a" stroke-width="2" fill="none"/></g>`, 'ln-huong');
const HOM = SVG('0 0 220 130', '<rect x="40" y="44" width="140" height="78" rx="6" fill="#8f1a12" stroke="#e8b040" stroke-width="4"/><rect x="32" y="34" width="156" height="16" rx="5" fill="#b8862a"/><rect x="86" y="39" width="48" height="6" rx="3" fill="#1a0a06"/><text x="110" y="82" text-anchor="middle" fill="#ffd86a" font-size="17" font-weight="800">HÒM TIỀN</text><text x="110" y="104" text-anchor="middle" fill="#ffd86a" font-size="17" font-weight="800">DẦU NHANG</text><g class="ln-bao"><rect x="93" y="4" width="34" height="26" rx="3" fill="#d8241c" stroke="#ffd263" stroke-width="2"/><circle cx="110" cy="17" r="6" fill="#ffd263"/></g>', 'ln-hom');
const VE = SVG('0 0 320 104', [[10, 'Áo dài tay, quần dài', '<path d="M22 16 38 8h16l16 8 10 22-12 5-4-10v25H28V33l-4 10-12-5z" fill="#6a8ab0"/><path d="M32 58h28l3 30H50l-4-22-4 22H29z" fill="#3a4a6a"/>'], [116, 'Bỏ mũ, để dép ngoài', '<path d="M18 40c0-30 52-30 52 0z" fill="#e8e2d2"/><path d="M10 40h68" stroke="#e8e2d2" stroke-width="6" stroke-linecap="round"/><g fill="#c81e1e"><ellipse cx="34" cy="70" rx="9" ry="19"/><ellipse cx="58" cy="70" rx="9" ry="19"/></g>'], [222, 'Đi nhẹ, nói khẽ', `<circle cx="44" cy="48" r="36" fill="${DA}"/><path d="M26 38h12M50 38h12" stroke="#5a2a10" stroke-width="4" stroke-linecap="round"/><path d="M36 66h16" stroke="#8a2a1a" stroke-width="4" stroke-linecap="round"/><rect x="40" y="46" width="9" height="40" rx="4.500" fill="#d89a70"/>`]].map(([x, , h]) => `<svg x="${x}" y="4" width="88" height="96" viewBox="0 0 88 96">${h}</svg>`).join(''), 'ln-ve') + '<div class="ln-nhan"><span>Áo quần kín đáo</span><span>Bỏ mũ, để dép ngoài</span><span>Đi nhẹ, nói khẽ</span></div>';

// ---------- Các bước ----------
const vi = (chu, nguon) => `<details class="ln-vi"><summary>Vì sao làm vậy?</summary><p>${chu}${nguon ? ` <small>Theo ${nguon}.</small>` : ''}</p></details>`;

/**
 * u: { nen, bang(ten, chu, than, boqua) => $v, bam(nut), doi(promise), cho(ms), het(), keu(ten, o), rung(ms), nutGiu(nut, khi), nhanh, am, tenNam, hoi }
 * Mỗi hàm là một tờ việc; “p.dang” và máy quay do người gọi đặt qua các hàm dang, xong.
 */
/**
 * Chỗ cho người đi lễ đứng nép một bên một ban: không đè lên tượng, lễ vật trên màn hình và thấy được phía trên bảng việc.
 * may: { e, n, f } máy quay đích; W, H: cỡ khung; top: mép trên bảng việc; lx, ly: độ đẩy khung hình (xuan.js);
 * mep: mép phải phần còn nhìn thấy (bảng việc nằm bên); che: [x0, x1, y0, y1, z0, z1] hộp bao tượng và lễ vật; tam: [x, z] giữa ban. Trả [x, z, cỡ], hết chỗ thì null.
 */
export function choDung({ may: { e, n, f }, W, H, top, lx = 0, ly = 0, mep = W, che, tam, ti = .6, rong = 6.6 }) {
    const tru = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nhan = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], chuan = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
    const t = chuan(tru(n, e)), p = chuan([-t[2], 0, t[0]]), l = [p[1] * t[2] - p[2] * t[1], p[2] * t[0] - p[0] * t[2], p[0] * t[1] - p[1] * t[0]], k = Math.tan(f * Math.PI / 360);
    const khung = diem => {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (const q of diem) { const d = tru(q, e), z = nhan(d, t); if (z < .3) return null; const x = (nhan(d, p) / (z * k * W / H) + 1) / 2 * W - lx * W, y = (1 - nhan(d, l) / (z * k)) / 2 * H - ly * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        return { x0, y0, x1, y1 };
    };
    const goc = [], [a0, a1, b0, b1, c0, c1] = che; for (const x of [a0, a1]) for (const y of [b0, b1]) for (const z of [c0, c1]) goc.push([x, y, z]);
    const C = khung(goc); if (!C) return null;
    for (const co of [ti, ti * .75]) {   // cỡ thường trước, chật thì thử nhỏ hơn
        const cao = 1.75 * co, ban = .6 * co;   // dê cao và rộng chừng này, sừng tính cả
        // gần ban trước, từ lệch ít tới lệch nhiều; đứng giữa khung không tính là nép sang bên
        for (let dz = rong < 2 ? .5 : 1; dz <= 8; dz += .5) for (let dx = rong < 2 ? .8 : 1.2; dx <= 4.4; dx += .4) for (const s of [-1, 1]) {
            const x = tam[0] + s * dx, z = tam[1] + dz; if (Math.abs(x) > rong) continue;
            const h = Math.hypot(tam[0] - x, tam[1] - z), vx = (tam[0] - x) / h * .8 * co, vz = (tam[1] - z) / h * .8 * co, than = [];   // chừa chỗ phía trước để khi lạy không lấn vào ban
            for (const y of [0, cao]) for (const a of [-ban, ban]) for (const b of [-ban, ban]) than.push([x + a, y, z + b], [x + vx, y * .6, z + vz]);
            const g = khung(than);
            if (!g || g.x0 < 4 || g.x1 > mep - 4 || g.y0 < 64 || g.y1 > top + (g.y1 - g.y0) * .3 || g.y1 - g.y0 < 40) continue;
            const giua = (g.x0 + g.x1) / 2; if (giua > mep * .36 && giua < mep * .64) continue;
            if (g.x0 < C.x1 + 8 && g.x1 > C.x0 - 8 && g.y0 < C.y1 + 8 && g.y1 > C.y0 - 8) continue;
            return [x, z, co];
        }
    }
    return null;
}

export function nghiLe(u) {
    const { bang, bam, doi, cho, het, keu, rung, nhanh } = u;
    const ng = ngayKhan(u.am, u.tenNam);
    const to = (ten, chu, than, lop = 'cao') => { const $v = bang(ten, chu, than), goc = u.nen.querySelector('.xuan-viec'); goc.classList.add(...lop.split(' ')); goc.scrollTop = 0; return Object.assign($v, { goc, q: s => goc.querySelector(s), qa: s => [...goc.querySelectorAll(s)] }); };
    const nut = (chu, v = 'g', them = 'btn-gold btn-block btn-lg') => `<button class="btn ${them}" data-v="${v}">${chu}</button>`;
    const cuoi = $v => $v('g').scrollIntoView?.({ block: 'nearest' });
    const datDang = ($v, d) => { for (const g of $v.qa('.ln-nguoi [data-dang]')) g.toggleAttribute('hidden', g.dataset.dang !== d); };
    const khanHtml = ds => `<blockquote class="ln-khan">${ds.map(d => `<span>${d}</span>`).join('')}</blockquote>`;

    /** Xem hôm nay là ngày gì, ăn mặc ra sao. */
    async function chuanBi() {
        const n = ngayLe(u.am, u.hoi, u.mai);
        const $v = to('Trước khi vào lễ', '', `<p class="ln-ngay"><b>${n.ten}.</b> ${n.loi}</p>${VE}${vi('Nơi thờ tự là chốn trang nghiêm. Ăn mặc kín vai, kín gối, không chạm tượng và đồ thờ, không đùa to.', 'chỉ dẫn của phatgiao.org.vn về chùa Keo và các báo VnEconomy, Vietnam Tourism')}${nut('Sắm lễ')}`);
        await bam($v('g')); keu('giay', { vol: .6 });
    }
    /** Chọn món đặt lên mâm; trả về danh sách món đã chọn. den: mâm dâng ở đền Thánh, không phải bàn Phật. */
    async function samLe(den = false) {
        const dau = den ? 'Sắm lễ chay dâng Đức Thánh.' : 'Bàn Phật dâng đồ chay.';
        const $v = to('Sắm mâm lễ chay', 'Chạm món muốn dâng. Chạm lại để bỏ ra.', `<div class="ln-khay sam" data-v="khay">${mam([])}</div><p class="ln-loi" data-v="noi" role="status">${dau}</p><div class="ln-chon">${LE_VAT.map(v => `<button data-id="${v.id}" aria-pressed="false">${hinhVat(v.id)}<span>${v.ten}</span></button>`).join('')}</div>${nut('Bưng mâm lễ đi')}`);
        $v.goc.classList.add('ln-sam');
        const chon = [];
        $v('g').disabled = true;
        for (const b of $v.qa('.ln-chon button')) b.onclick = () => {
            const v = LE_VAT.find(x => x.id === b.dataset.id);
            if (!v.chay) { $v('noi').textContent = (den && v.viDen) || v.vi; $v('noi').classList.add('nhac'); keu('cac', { vol: .4 }); return; }
            const i = chon.indexOf(v.id); if (i < 0) chon.push(v.id); else chon.splice(i, 1);
            b.setAttribute('aria-pressed', String(i < 0)); keu(i < 0 ? 'giay' : 'dap', { vol: .5 }); rung(12);
            $v('khay').innerHTML = mam(chon); $v('noi').textContent = chon.length ? nhacKhay(chon) : dau; $v('noi').classList.remove('nhac'); $v('g').disabled = !chon.length;
        };
        await bam($v('g')); return chon;
    }
    /** Chọn số nén, châm, vẫy tắt lửa, vái, cắm. xong('cham'|'vai'|'cam') để người gọi đổi dáng nhân vật và thắp nén trong cảnh. */
    async function thapHuong(xong) {
        let $v = to('Thắp hương ngoài sân', 'Thắp ở lư hương trước chùa. Số nén lẻ.', `<div class="ln-so">${[1, 3].map(n => `<button data-n="${n}">${huong(n)}<b>${n} nén</b><span>${n === 1 ? 'đủ lòng thành' : 'Phật, Pháp, Tăng'}</span></button>`).join('')}</div>${vi('Nhiều chùa khuyên chỉ thắp một nén, đặt ở lư ngoài sân cho đỡ khói và giữ gìn gỗ cổ; có nơi quen thắp ba nén.', 'VOV (TS Dương Hoàng Lộc), Hoatieu, Vietnam Tourism')}`);
        const n = await doi(new Promise(r => $v.qa('[data-n]').forEach(b => { b.onclick = () => r(Number(b.dataset.n)); }))); het(); keu('giay', { vol: .5 });
        $v = to('Châm hương', 'Đưa đầu hương vào ngọn nến, giữ tới khi hương bén.', `<div class="ln-canh" data-v="hinh">${huong(n)}</div>${nut('Giữ để châm hương', 'g', 'btn-gold btn-block btn-lg xuan-giu')}`);
        const sv = $v.q('.ln-huong'); sv.classList.add('nghieng');
        await giu($v('g'), 1.8, x => { sv.classList.toggle('cham', x); if (x) keu('len', { vol: .35 }); }); het();
        sv.classList.remove('nghieng'); sv.classList.add('chay'); keu('xoe', { vol: .6 }); xong('cham');
        $v = to('Tắt ngọn lửa', 'Vẫy nhẹ tay cho lửa tắt, để than hồng. Đừng thổi bằng miệng.', `<div class="ln-canh">${huong(n)}</div>${nut('Vẫy nhẹ')}`);
        const sv2 = $v.q('.ln-huong'); sv2.classList.add('chay');
        await bam($v('g')); $v('g').disabled = true; sv2.classList.add('vay'); keu('vut', { vol: .5 }); await cho(900 * nhanh + 100); sv2.classList.remove('chay', 'vay'); sv2.classList.add('than');
        $v = to('Nâng hương, vái ba vái', 'Cầm hương bằng hai tay, đưa ngang trán, cúi đầu.', `<div class="ln-canh">${nguoi('dung')}<ol class="xuan-lay" aria-label="Đã vái 0 trên 3"><li></li><li></li><li></li></ol></div>${nut('Vái')}`);
        await vai($v, 3, () => xong('vai'));
        $v = to('Cắm hương vào bát', 'Cắm cho thẳng, ngay ngắn.', `<div class="ln-canh">${huong(n)}</div>${nut('Cắm hương')}`);
        const sv3 = $v.q('.ln-huong'); sv3.classList.add('than', 'cobat', 'chocam');
        await bam($v('g')); $v('g').disabled = true; sv3.classList.add('cam'); keu('dap', { vol: .5, pitch: 1.2 }); rung(20); xong('cam'); await cho(1100 * nhanh + 200);
        return n;
    }
    /** Bấm vái đủ số lần; mỗi lần hình người cúi rồi đứng. */
    async function vai($v, lan, moiLan, sau = 'dung') {
        const cham = $v.qa('.xuan-lay li');
        for (let i = 0; i < lan; i++) {
            await bam($v('g')); $v('g').disabled = true; datDang($v, sau === 'quy' ? 'lay' : 'xa'); keu('cac', { vol: .35, pitch: .8 }); moiLan?.(i);
            await cho(700 * nhanh + 150); datDang($v, sau); cham[i].className = 'xong'; cham[i].parentElement.setAttribute('aria-label', `Đã làm ${i + 1} trên ${lan}`); await cho(250); $v('g').disabled = false;
        }
        $v('g').disabled = true; await cho(300);
    }
    /** Giữ nút cho đầy. */
    function giu(b, giay, khi) {
        let dang = false, k = 0, luc = performance.now(); u.nutGiu(b, x => { dang = x; khi?.(x); });
        return doi(new Promise(r => { const f = () => { if (u.dungLai()) return r(); const n = performance.now(), d = Math.min(.05, (n - luc) / 1000); luc = n; k = Math.max(0, k + (dang ? d / giay : -d * .4)); b.style.setProperty('--k', Math.min(1, k)); if (k >= 1) { b.disabled = true; rung(25); return r(); } requestAnimationFrame(f); }; f(); }));
    }
    /** Khấn: chắp tay búp sen, đọc thầm bài khấn. */
    async function khan(ten, ds, chu = 'Chắp tay búp sen trước ngực, đọc thầm. Chỗ “…” xưng tên và nơi ở của mình.') {
        const $v = to(ten, chu, `<div class="ln-khanh">${BUP}${khanHtml(ds)}</div>${vi('Khấn là thưa trình: xưng danh vị, ngày tháng, tên và nơi ở, rồi điều lành mong ước. Bài trên là mẫu rút gọn theo cấu trúc khấn thông dụng, nói bằng lời của mình cũng được. Web không hỏi và không lưu.', 'Hoatieu; chuahue.vn về chắp tay búp sen')}${nut('Con khấn xong', 'g')}`);
        await bam($v('g')); keu('chuong', { vol: .7, pitch: .55 }); rung(20);
    }
    /** Lễ một ban phụ: khấn (nếu có bài) rồi vái ba vái. */
    async function vaiBan(ten, chu, bai, viSao, moiLan) {
        const $v = to(ten, chu, `${bai ? khanHtml(bai) : ''}<div class="ln-canh">${nguoi('dung')}<ol class="xuan-lay" aria-label="Đã vái 0 trên 3"><li></li><li></li><li></li></ol></div>${viSao}${nut('Vái')}`);
        await vai($v, 3, moiLan);
    }
    /** Lạy (quỳ) hoặc vái (đứng) đủ số lần. moiLan(cach, i) để nhân vật trong cảnh cúi theo. */
    async function lay(ten, lan, chu, viSao, moiLan) {
        let $v = to(ten, chu, `<div class="ln-cach"><button data-c="lay">${nguoi('lay')}<b>Quỳ lạy ${lan} lạy</b></button><button data-c="vai">${nguoi('xa')}<b>Đứng vái ${lan} vái</b><span>khi đau chân, khó quỳ</span></button></div>${viSao}`);
        const cach = await doi(new Promise(r => $v.qa('[data-c]').forEach(b => { b.onclick = () => r(b.dataset.c); }))); het();
        const quy = cach === 'lay';
        $v = to(ten, quy ? 'Quỳ chếch một bên, không quỳ chính giữa. Trán, hai khuỷu tay, hai gối chạm đất.' : 'Đứng chếch một bên, không đứng chính giữa. Chắp tay, cúi người.', `<div class="ln-canh">${nguoi(quy ? 'quy' : 'dung')}<ol class="xuan-lay" aria-label="Đã làm 0 trên ${lan}">${'<li></li>'.repeat(lan)}</ol></div>${nut(quy ? 'Lạy' : 'Vái')}`);
        moiLan(cach, -1);
        await vai($v, lan, i => moiLan(cach, i), quy ? 'quy' : 'dung');
        return cach;
    }
    /** Đặt từng món lên ban bằng hai tay. dat(mon) trả về khi món đã nằm trên ban. */
    async function datLe(chon, ten, chu, dat) {
        const $v = to(ten, chu, `<div class="ln-khay" data-v="khay">${mam(chon)}</div><div class="ln-chon it">${chon.map(id => { const v = LE_VAT.find(x => x.id === id); return `<button data-id="${id}">${hinhVat(id)}<span>${v.ten}</span></button>`; }).join('')}</div><p class="ln-loi" data-v="noi" role="status">Chạm từng món để đặt lên ban, hai tay nâng.</p>${nut('Đặt cả mâm', 'g', 'btn-block')}`);
        const con = [...chon], cho_ = [];
        await doi(new Promise(r => {
            const dua = id => { const i = con.indexOf(id); if (i < 0) return; con.splice(i, 1); const b = $v.q(`.ln-chon [data-id="${id}"]`); b.disabled = true; $v('khay').innerHTML = mam(con); keu('giay', { vol: .5 }); rung(12); cho_.push(dat(LE_VAT.find(x => x.id === id))); $v('noi').textContent = con.length ? `Còn ${con.length} món trên mâm.` : 'Lễ đã bày ngay ngắn.'; if (!con.length) { $v('g').disabled = true; r(); } };
            $v.qa('.ln-chon button').forEach(b => { b.onclick = () => dua(b.dataset.id); });
            $v('g').onclick = async () => { $v('g').disabled = true; for (const id of [...con]) { if (u.dungLai()) break; dua(id); await cho(220 * nhanh + 60).catch(() => {}); } };
        }));
        await doi(Promise.all(cho_)); het(); await cho(500);
    }
    /** Công đức vào hòm, tuỳ tâm, chỉ tượng trưng. */
    async function congDuc(dat) {
        const $v = to('Công đức tuỳ tâm', 'Bỏ vào hòm, không đặt lên ban thờ hay tay tượng. Web không nhận tiền, đây chỉ là phong bao tượng trưng.', `<div class="ln-canh">${HOM}</div><div class="cap-nut"><button class="btn" data-v="k">Không đặt</button><button class="btn btn-gold" data-v="g">Bỏ phong bao</button></div>`);
        const co = await doi(new Promise(r => { $v('g').onclick = () => r(true); $v('k').onclick = () => r(false); })); het(); $v('g').disabled = $v('k').disabled = true;
        if (co) { $v.q('.ln-hom').classList.add('bo'); keu('giay', { vol: .7 }); dat(); await cho(1200 * nhanh + 200); }
        return co;
    }
    /** Xin phép, hạ mâm xuống, nhận lộc mang về. */
    async function haLe(chon, ten, loi) {
        await khan(ten, KHAN.ha(), 'Khi hương gần tàn, vái ba vái, khấn xin hạ lễ rồi mới bưng mâm xuống.');
        const loc = chon.filter(id => id !== 'huong' && id !== 'nuoc');
        const $v = to('Hạ lễ, thụ lộc', loc.length ? 'Lộc mang về chia cho cả nhà cùng hưởng.' : 'Lễ đã tạ xong.', `<div class="ln-khay">${mam(loc)}</div>${loi ? `<p class="ln-cau">“${loi}”</p>` : ''}${vi('Đợi hết một tuần hương mới hạ lễ; hạ từ ban ngoài vào ban trong. Đồ lễ hạ xuống là lộc, cả nhà chia nhau.', 'VOH và các bài hướng dẫn văn khấn')}${nut('Hai tay bưng lộc')}`);
        await bam($v('g')); keu('win', { vol: .6 }); rung(35);
    }
    return { to, chuanBi, samLe, thapHuong, khan, vaiBan, lay, datLe, congDuc, haLe, vi, nut, hinhVat };
}
