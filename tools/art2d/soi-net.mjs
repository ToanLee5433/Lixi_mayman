// Nét vẽ của Sói Về Ăn Tết: mỗi hàm trả về một đoạn SVG. Ánh sáng chung cho cả trò: trăng lạnh viền từ trên phải,
// lửa bếp ấm viền từ dưới lên. Dựng ra webp bằng tools/art2d/soi.mjs, máy người chơi chỉ việc hiện ảnh.

// ---------- Đồ dùng chung ----------
let dem = 0;
export const moi = ten => `${ten}${++dem}`;
export function rand(hat) { let s = hat >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export const svg = (w, h, than, vb = `0 0 ${w} ${h}`) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${than}</svg>`;
export function doc(mau, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
    const id = moi('g');
    return { id, url: `url(#${id})`, def: `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${mau.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>` };
}
export function toa(mau, cx = .5, cy = .5, r = .5) {
    const id = moi('r');
    return { id, url: `url(#${id})`, def: `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${mau.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>` };
}
export function mo(dl) { const id = moi('b'); return { url: `url(#${id})`, def: `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${dl}"/></filter>` }; }
// Viền sáng: trăng (trên phải) và lửa (dưới).
export function vien({ trang = '#a9cdff', lua = '#ff9a3c', day = 7, aT = .85, aL = .9 } = {}) {
    const id = moi('v');
    return { url: `url(#${id})`, def: `<filter id="${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
        <feOffset in="SourceAlpha" dx="${-day}" dy="${day * .8}" result="o1"/><feComposite in="SourceAlpha" in2="o1" operator="out" result="e1"/><feGaussianBlur in="e1" stdDeviation="1.4" result="b1"/>
        <feFlood flood-color="${trang}" flood-opacity="${aT}"/><feComposite in2="b1" operator="in" result="c1"/><feComposite in="c1" in2="SourceAlpha" operator="in" result="trang"/>
        <feOffset in="SourceAlpha" dx="${day * .3}" dy="${-day * 1.25}" result="o2"/><feComposite in="SourceAlpha" in2="o2" operator="out" result="e2"/><feGaussianBlur in="e2" stdDeviation="2.2" result="b2"/>
        <feFlood flood-color="${lua}" flood-opacity="${aL}"/><feComposite in2="b2" operator="in" result="c2"/><feComposite in="c2" in2="SourceAlpha" operator="in" result="lua"/>
        <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="trang"/><feMergeNode in="lua"/></feMerge></filter>` };
}
const tron = (x, y, r, fill, them = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${them}/>`;
const bau = (x, y, rx, ry, fill, them = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${them}/>`;
const duong = (d, fill, them = '') => `<path d="${d}" fill="${fill}" ${them}/>`;
const net = (d, mau, day, them = '') => `<path d="${d}" fill="none" stroke="${mau}" stroke-width="${day}" stroke-linecap="round" stroke-linejoin="round" ${them}/>`;

// ---------- Người ----------
// Khung 400×470: đầu quanh (200,196), thân ngồi từ y=300.
const DA = { tre: ['#ffe0c2', '#f4b48a'], vua: ['#fbd3ac', '#e79e6f'], gia: ['#f2c69c', '#d58f63'], sam: ['#eab98c', '#c47c50'] };
export function nguoi(o) {
    const da = DA[o.da || 'vua'], gDa = toa([[0, da[0]], [.65, da[0]], [1, da[1]]], .5, .38, .68), gAo = doc([[0, o.ao[0]], [1, o.ao[1]]]), v = vien(o.vien);
    const ma = toa([[0, '#ff5a5f', .55], [1, '#ff5a5f', 0]]), toi = doc([[0, '#000', .34], [1, '#000', 0]]);
    const defs = gDa.def + gAo.def + v.def + ma.def + toi.def;
    const toc = o.toc || '#231514', tocSang = o.tocSang || '#4a2f2a';

    const sau = o.sau ? o.sau({ toc, tocSang }) : '';
    // Thân: vai xuôi, vạt áo, cổ đứng, khuy
    const chieu = o.ngoi ? `${bau(200, 486, 196, 38, '#c79a4e')}${bau(200, 486, 196, 38, 'none', 'stroke="#9b1f24" stroke-width="9"')}${bau(200, 486, 160, 28, 'none', 'stroke="#8a6428" stroke-width="4" stroke-dasharray="9 11"')}` : '';
    const dui = o.ngoi ? `${duong('M30 478 C34 438 100 420 200 428 C300 420 366 438 370 478 C372 506 318 516 252 506 C226 502 210 494 200 494 C190 494 174 502 148 506 C82 516 28 506 30 478 Z', o.ao[1])}${duong('M30 478 C34 438 100 420 200 428 C300 420 366 438 370 478 C372 506 318 516 252 506 C226 502 210 494 200 494 C190 494 174 502 148 506 C82 516 28 506 30 478 Z', '#0b0616', 'opacity=".42"')}${net('M62 470 C100 450 150 462 196 492 M338 470 C300 450 250 462 204 492', o.ao[0], 7, 'opacity=".6"')}${bau(176, 492, 26, 13, da[1], 'transform="rotate(14 176 492)"')}${bau(224, 492, 26, 13, da[1], 'transform="rotate(-14 224 492)"')}` : '';
    const than = `
        ${duong('M52 472 C54 392 92 330 148 312 L252 312 C308 330 346 392 348 472 Z', gAo.url)}
        ${duong('M52 472 C54 392 92 330 148 312 C122 350 108 400 112 472 Z', '#000', 'opacity=".16"')}
        ${duong('M348 472 C346 392 308 330 252 312 C280 350 292 400 288 472 Z', '#000', 'opacity=".24"')}
        ${net('M112 472 C110 420 118 380 136 356', '#000', 5, 'opacity=".28"')}${net('M288 472 C290 420 282 380 264 356', '#000', 5, 'opacity=".28"')}
        ${o.hoa ? hoaGam(o.hoa) : ''}
        ${duong('M168 262 L232 262 L236 316 Q200 338 164 316 Z', da[1])}
        ${duong('M168 262 L232 262 L233 290 Q200 312 167 290 Z', '#7a3a24', 'opacity=".35"')}
        ${duong('M150 312 Q200 346 250 312 L258 328 Q200 372 142 328 Z', o.co || '#f6e3bd')}
        ${net('M200 352 C214 386 232 402 262 414', o.nep || '#f6e3bd', 5)}
        ${[[214, 380], [240, 402], [262, 414]].map(([x, y]) => tron(x, y, 7, '#ffd36a', 'stroke="#8a5a10" stroke-width="2"')).join('')}`;

    const tai = [[100, 206], [300, 206]].map(([x, y]) => bau(x, y, 17, 23, da[1]) + bau(x, y, 8, 12, '#c06a4a', 'opacity=".45"')).join('');
    const mat = duong('M200 82 C270 82 304 128 304 188 C304 222 296 246 278 266 C256 292 228 304 200 304 C172 304 144 292 122 266 C104 246 96 222 96 188 C96 128 130 82 200 82 Z', gDa.url);
    const bongToc = duong('M104 160 C120 110 156 96 200 96 C244 96 280 110 296 160 C270 134 240 126 200 128 C160 126 130 134 104 160 Z', '#7a3418', 'opacity=".22"');

    const kieuMay = { hien: ['M136 166 Q160 154 186 164', 'M214 164 Q240 154 264 166'], quyet: ['M134 158 Q160 158 188 174', 'M212 174 Q240 158 266 158'], lo: ['M136 172 Q160 156 186 156', 'M214 156 Q240 156 264 172'], nhech: ['M136 168 Q160 158 186 166', 'M214 154 Q240 142 266 156'] };
    const may = kieuMay[o.may || 'hien'].map(d => net(d, o.mauMay || toc, o.dayMay || 8)).join('');
    const mot = (x, lia) => `
        <g>${bau(x, 200, 21, 18, '#fffaf2')}
        ${tron(x + lia, 203, 13, '#4a2413')}${tron(x + lia, 203, 7.5, '#130805')}
        ${tron(x + lia + 5, 197, 4.6, '#fff')}${tron(x + lia - 4, 209, 2.2, '#fff', 'opacity=".8"')}
        ${net(`M${x - 23} 196 Q${x} 176 ${x + 23} 195`, '#3a1c10', 6.5)}
        ${net(`M${x - 17} 217 Q${x} 224 ${x + 17} 217`, '#b0603f', 2.5, 'opacity=".5"')}</g>`;
    const nham = x => net(`M${x - 20} 198 Q${x} 220 ${x + 20} 198`, '#3a1c10', 6.5);
    const trong = x => `${bau(x, 199, 24, 23, '#fffaf2', 'stroke="#3a1c10" stroke-width="5"')}${tron(x, 202, 7, '#130805')}${tron(x + 3, 198, 2.4, '#fff')}`;
    const cacMat = o.mat === 'to' ? trong(160) + trong(240) : o.mat === 'nham' ? nham(160) + nham(240) : o.mat === 'nhay' ? mot(160, 1) + nham(240) : mot(160, o.lia ?? 1) + mot(240, o.lia ?? -1);
    const mui = net('M196 222 Q188 242 203 244', '#b96a45', 4.5) + bau(204, 238, 5, 3, '#fff', 'opacity=".4"');
    const mieng = {
        cuoi: duong('M172 262 Q200 290 228 262 Q200 272 172 262 Z', '#8e2b26', 'stroke="#6d1b1b" stroke-width="4" stroke-linejoin="round"'),
        ho: duong('M170 258 Q200 266 230 258 Q222 292 200 292 Q178 292 170 258 Z', '#6d1b1b') + duong('M176 261 Q200 268 224 261 L220 268 Q200 274 180 268 Z', '#fff') + bau(200, 284, 14, 6, '#e8636a'),
        nhech: net('M174 270 Q206 278 230 258', '#7a2420', 6),
        mim: net('M178 268 Q200 274 222 268', '#7a2420', 6),
        chu_o: bau(200, 270, 11, 14, '#6d1b1b')
    }[o.mieng || 'cuoi'];

    return `<defs>${defs}</defs>${chieu}<g filter="${v.url}">
        ${sau}${than}${tai}${mat}${bongToc}
        ${bau(136, 244, 30, 20, ma.url)}${bau(264, 244, 30, 20, ma.url)}
        ${may}${cacMat}${mui}${mieng}
        ${o.rau ? o.rau() : ''}${o.kinh ? kinh(o.kinh) : ''}
        ${o.truoc ? o.truoc({ toc, tocSang }) : ''}
        ${dui}${o.tay ? o.tay(da, o.ao) : ''}
    </g>`;
}
function hoaGam(mau) {
    const r = rand(7); let s = '';
    for (const [x, y] of [[110, 420], [152, 456], [96, 462], [290, 440], [250, 458], [310, 388], [90, 384]]) {
        s += Array.from({ length: 5 }, (_, i) => { const a = i * Math.PI * 2 / 5 + r(); return bau(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 7, mau, 'opacity=".5"'); }).join('') + tron(x, y, 4, '#ffe08a', 'opacity=".7"');
    }
    return s;
}
function kinh(loai) {
    return loai === 'den'
        ? `${[[160, 201], [240, 201]].map(([x, y]) => bau(x, y, 33, 28, '#140c10', 'stroke="#f2c14e" stroke-width="5"') + net(`M${x - 20} ${y - 6} Q${x - 10} ${y - 18} ${x + 4} ${y - 18}`, '#9fc7ff', 5, 'opacity=".8"')).join('')}${net('M193 196 Q200 188 207 196', '#f2c14e', 5)}`
        : `${[[160, 203], [240, 203]].map(([x, y]) => tron(x, y, 30, 'rgba(190,225,255,.16)', 'stroke="#caa24a" stroke-width="4.5"')).join('')}${net('M190 200 Q200 192 210 200', '#caa24a', 4.5)}`;
}
const tayOm = (da, ao, vat) => `
    ${duong('M70 472 C70 416 96 372 130 366 C150 380 168 408 184 426 L150 458 C132 440 124 428 114 424 C106 438 104 456 104 472 Z', ao[0])}
    ${duong('M330 472 C330 416 304 372 270 366 C250 380 232 408 216 426 L250 458 C268 440 276 428 286 424 C294 438 296 456 296 472 Z', ao[1])}
    ${vat}
    ${bau(170, 438, 21, 17, da[0], 'transform="rotate(30 170 438)"')}${bau(230, 438, 21, 17, da[1], 'transform="rotate(-30 230 438)"')}`;
export const vat = {
    chen: () => `${bau(200, 418, 34, 9, '#fff6e2')}${duong('M166 418 Q170 458 200 458 Q230 458 234 418 Z', '#f4ead2')}${net('M172 432 Q200 446 228 432', '#2d6fb0', 5)}${bau(200, 419, 27, 6, '#c8862e')}${net('M188 402 q-9 -14 2 -26 q9 -12 0 -24', '#fff', 5, 'opacity=".35"')}${net('M214 404 q9 -12 0 -22 q-8 -10 0 -20', '#fff', 4, 'opacity=".25"')}`,
    banh: () => `<g transform="translate(200 428) rotate(-4)">${duong('M-40 -30 H40 V34 H-40 Z', '#3f7a2e', 'stroke="#24471a" stroke-width="4" stroke-linejoin="round"')}${duong('M-40 -30 H0 V34 H-40 Z', '#57993c', 'opacity=".7"')}${net('M-40 2 H40 M0 -30 V34', '#e9d79a', 5)}</g>`,
    khong: () => ''
};
export const tay = cai => (da, ao) => tayOm(da, ao, vat[cai]());

// ---------- Chín khuôn mặt trong làng (cùng thứ tự với art/3d/n-*) ----------
const toc1 = (mau, d, them = '') => duong(d, mau, them);
const toc_bong = d => net(d, '#fff', 7, 'opacity=".18"');
export const DAN = {
    ti: { da: 'tre', ao: ['#e0342b', '#8e0f14'], co: '#ffd36a', may: 'hien', mieng: 'ho', tay: tay('banh'),
        truoc: ({ toc }) => toc1(toc, 'M166 92 C168 50 196 40 204 62 C216 40 246 56 232 92 C212 80 186 80 166 92 Z') + tron(200, 88, 9, '#ffd36a') + toc1(toc, 'M104 166 C96 150 102 130 118 124 C126 138 124 156 116 172 Z') + toc1(toc, 'M296 166 C304 150 298 130 282 124 C274 138 276 156 284 172 Z') },
    na: { da: 'tre', ao: ['#ff6f91', '#b02257'], co: '#fff1cf', hoa: '#ffd1dc', may: 'hien', mieng: 'cuoi', tay: tay('chen'),
        sau: ({ toc }) => [96, 304].map(x => tron(x, 112, 46, toc) + net(`M${x - 24} 96 Q${x} 74 ${x + 24} 96`, '#fff', 7, 'opacity=".18"')).join(''),
        truoc: ({ toc }) => toc1(toc, 'M96 196 C88 110 140 66 200 66 C260 66 312 110 304 196 C290 150 276 132 262 124 C250 142 226 148 208 124 C192 146 150 154 130 130 C114 146 102 168 96 196 Z') + toc_bong('M140 96 Q180 74 230 84') + [118, 282].map(x => `<g transform="translate(${x} 134)">${duong('M0 0 L-24 -14 L-22 16 Z M0 0 L24 -14 L22 16 Z', '#e51f2b')}${tron(0, 0, 8, '#ffd36a')}</g>`).join('') },
    hai: { da: 'sam', ao: ['#2f8f68', '#0f4a38'], co: '#f1dfae', may: 'quyet', mieng: 'nhech', dayMay: 10, tay: tay('chen'),
        truoc: ({ toc }) => toc1(toc, 'M94 188 C80 104 134 52 206 58 C276 62 322 112 306 192 C298 160 288 144 272 132 C262 120 250 128 240 112 C214 138 156 120 134 134 C112 148 102 164 94 188 Z') + duong('M98 140 Q200 104 302 140 L300 166 Q200 132 100 166 Z', '#c8202b') + net('M106 147 Q200 114 294 147', '#ffd36a', 4, 'stroke-dasharray="3 13"') + duong('M298 150 l36 -14 l-6 26 l20 12 l-44 2 Z', '#a5121d') },
    tu: { da: 'vua', ao: ['#1f9a9a', '#0b4f60'], co: '#fff4dc', may: 'hien', mieng: 'cuoi', tay: tay('chen'),
        sau: ({ toc }) => duong('M92 170 C70 250 78 330 108 372 L150 330 L250 330 L292 372 C322 330 330 250 308 170 Z', toc),
        truoc: ({ toc }) => toc1(toc, 'M98 190 C100 132 140 104 200 104 C260 104 300 132 302 190 C276 152 244 138 200 140 C156 138 124 152 98 190 Z') + duong('M200 18 L352 134 Q200 170 48 134 Z', '#e9c478') + duong('M200 18 L352 134 Q276 150 214 152 Z', '#b98c45', 'opacity=".55"') + [56, 82, 108].map((y, i) => net(`M${200 - (y - 18) * 1.31} ${y + i * 3} Q200 ${y + 14 + i * 7} ${200 + (y - 18) * 1.31} ${y + i * 3}`, '#9a7030', 3)).join('') + net('M48 134 Q200 170 352 134', '#7d5522', 6) + net('M108 150 C116 236 150 300 196 306 M292 150 C284 236 250 300 204 306', '#c8202b', 5, 'opacity=".9"') },
    ba: { da: 'gia', ao: ['#7c3f9c', '#3d1557'], co: '#f3e0c0', hoa: '#d9a4ef', toc: '#d9d6df', mauMay: '#b9b4c4', may: 'hien', mieng: 'mim', kinh: 'tron', tay: tay('chen'),
        sau: ({ toc }) => tron(200, 66, 44, toc) + net('M172 52 Q200 32 232 50', '#fff', 6, 'opacity=".5"'),
        truoc: ({ toc }) => toc1(toc, 'M96 198 C84 104 144 70 200 74 C256 70 316 104 304 198 C292 142 250 112 204 122 C196 102 190 108 192 122 C144 114 106 146 96 198 Z') + duong('M104 132 Q200 84 296 132 L292 150 Q200 106 108 150 Z', '#4a1030') + tron(200, 109, 8, '#36d08a') + [[100, 236], [300, 236]].map(([x, y]) => tron(x, y, 9, '#36d08a', 'stroke="#0d6b45" stroke-width="2"')).join('') },
    bac: { da: 'gia', ao: ['#8a4a23', '#43200c'], co: '#efd9a8', hoa: '#f2c14e', toc: '#e8e4e0', mauMay: '#e8e4e0', may: 'hien', mieng: 'mim', dayMay: 13, tay: tay('chen'),
        rau: () => duong('M148 252 C166 240 190 246 200 256 C210 246 234 240 252 252 C270 258 282 252 288 240 C292 274 262 282 238 274 C220 268 210 264 200 270 C190 264 180 268 162 274 C138 282 108 274 112 240 C118 252 130 258 148 252 Z', '#f4f1ec') + duong('M162 278 Q200 300 238 278 C240 330 220 372 200 396 C180 372 160 330 162 278 Z', '#f4f1ec') + net('M184 296 Q188 340 200 372 M216 296 Q212 330 206 354', '#c9c3ba', 3),
        truoc: () => duong('M100 158 C96 84 140 52 200 52 C260 52 304 84 300 158 C270 126 236 114 200 114 C164 114 130 126 100 158 Z', '#17121c') + net('M106 140 Q200 82 294 140 M112 114 Q200 62 288 114', '#4b3f58', 5) },
    chu: { da: 'sam', ao: ['#3567a8', '#122f5c'], co: '#f1dfae', may: 'nhech', mieng: 'cuoi', tay: tay('banh'),
        rau: () => duong('M152 258 C170 244 190 246 200 256 C210 246 230 244 248 258 C258 264 268 260 272 252 C272 278 244 278 224 270 C212 265 206 262 200 266 C194 262 188 265 176 270 C156 278 128 278 128 252 C132 260 142 264 152 258 Z', '#231514'),
        truoc: ({ toc }) => toc1(toc, 'M98 196 C92 160 96 138 110 126 L128 142 C112 156 106 172 104 198 Z M302 196 C308 160 304 138 290 126 L272 142 C288 156 294 172 296 198 Z') + duong('M88 142 C82 78 150 46 222 54 C296 62 326 108 306 142 C250 112 162 110 88 142 Z', '#6b3a22') + net('M96 136 C160 106 248 108 300 136', '#3a1c0e', 8) + tron(220, 56, 10, '#3a1c0e') },
    co: { da: 'vua', ao: ['#f0a81c', '#b55a06'], co: '#c8202b', nep: '#c8202b', hoa: '#e0342b', may: 'hien', mieng: 'cuoi', lia: 2, tay: tay('chen'),
        sau: ({ toc }) => duong('M88 180 C62 280 68 380 118 420 L140 320 L260 320 L282 420 C332 380 338 280 312 180 Z', toc) + net('M100 250 Q92 340 118 396', '#fff', 6, 'opacity=".14"'),
        truoc: ({ toc }) => toc1(toc, 'M94 206 C82 108 142 64 204 66 C268 68 318 112 306 206 C296 160 276 130 248 116 C216 150 160 162 120 150 C108 164 98 184 94 206 Z') + toc_bong('M146 92 Q200 70 258 92') + `<g transform="translate(284 130)">${Array.from({ length: 5 }, (_, i) => bau(0, -20, 15, 20, '#ff8fb1', `transform="rotate(${i * 72})"`)).join('')}${tron(0, 0, 10, '#ffd36a')}</g>` },
    di: { da: 'vua', ao: ['#6d4630', '#31190d'], co: '#d8313a', nep: '#d8b070', may: 'lo', mieng: 'mim', tay: tay('chen'),
        truoc: ({ toc }) => duong('M200 128 C176 106 142 112 124 138 C112 154 106 178 104 200 C88 186 80 150 92 118 C110 70 156 52 200 60 C244 52 290 70 308 118 C320 150 312 186 296 200 C294 178 288 154 276 138 C258 112 224 106 200 128 Z', '#151019') + net('M104 112 Q150 66 200 70 Q250 66 296 112', '#3d3250', 6) + toc1(toc, 'M200 128 C180 112 152 116 136 134 C162 124 184 130 200 144 C216 130 238 124 264 134 C248 116 220 112 200 128 Z') + net('M108 196 C120 262 150 300 190 308 M292 196 C280 262 250 300 210 308', '#151019', 6) },
    // Bảy khuôn mặt thêm cho làng đông: đủ mười sáu người không ai trùng ai.
    ong: { da: 'gia', ao: ['#31508f', '#15264d'], co: '#f2c14e', hoa: '#9fb8ee', toc: '#eceae6', mauMay: '#eceae6', may: 'hien', mieng: 'cuoi', dayMay: 11, tay: tay('chen'),
        rau: () => duong('M154 254 C172 242 190 246 200 256 C210 246 228 242 246 254 C252 268 232 270 216 266 C208 262 192 262 184 266 C168 270 148 268 154 254 Z', '#f4f1ec') + duong('M184 292 Q200 300 216 292 C216 316 208 336 200 346 C192 336 184 316 184 292 Z', '#f4f1ec'),
        truoc: ({ toc }) => duong('M96 188 C92 150 100 132 116 122 L128 142 C112 156 106 170 104 190 Z M304 188 C308 150 300 132 284 122 L272 142 C288 156 294 170 296 190 Z', toc) + duong('M98 140 C92 66 146 44 200 44 C254 44 308 66 302 140 C270 112 236 102 200 102 C164 102 130 112 98 140 Z', '#14121f') + [0, 1, 2].map(i => net(`M${104 + i * 8} ${122 - i * 20} Q200 ${74 - i * 18} ${296 - i * 8} ${122 - i * 20}`, '#3d3860', 5)).join('') },
    mo: { da: 'vua', ao: ['#37a862', '#0f5232'], co: '#fff1cf', hoa: '#c4f2cd', may: 'hien', mieng: 'mim', tay: tay('chen'),
        sau: ({ toc }) => tron(292, 268, 40, toc) + net('M268 250 Q296 232 322 254', '#fff', 6, 'opacity=".22"'),
        truoc: ({ toc }) => toc1(toc, 'M96 200 C84 112 138 66 200 66 C262 66 316 112 304 200 C292 150 262 120 224 112 C200 140 150 148 122 138 C108 154 100 174 96 200 Z') + toc_bong('M134 96 Q176 74 222 82') + net('M102 138 Q200 72 298 138', '#f2c14e', 9) + [[100, 236], [300, 236]].map(([x, y]) => tron(x, y, 8, '#ffd36a') + tron(x, y + 17, 11, '#ffd36a', 'opacity=".9"')).join('') },
    duong: { da: 'sam', ao: ['#6b7184', '#2a2e3d'], co: '#d8313a', nep: '#f2c14e', may: 'nhech', mieng: 'nhech', kinh: 'den', dayMay: 10, tay: tay('banh'),
        truoc: ({ toc }) => toc1(toc, 'M94 186 C78 96 132 44 214 50 C292 56 330 116 306 186 C300 150 286 124 260 112 C216 128 150 122 122 132 C106 146 98 164 94 186 Z') + net('M128 100 Q190 56 268 86', '#fff', 8, 'opacity=".2"') + net('M146 116 Q206 84 280 112', '#fff', 5, 'opacity=".14"') },
    bi: { da: 'tre', ao: ['#2f97ea', '#11528f'], co: '#fff', may: 'hien', mieng: 'ho', tay: tay('chen'),
        truoc: ({ toc }) => toc1(toc, 'M104 168 C118 128 150 120 168 134 C190 118 230 118 246 136 C266 120 290 136 296 168 C280 150 262 148 248 156 C230 138 196 140 180 156 C162 142 136 146 104 168 Z') + duong('M92 146 C86 66 142 36 200 36 C258 36 314 66 308 146 C262 118 138 118 92 146 Z', '#e0342b') + duong('M90 148 C140 118 260 118 310 148 L308 170 C262 142 138 142 92 170 Z', '#a5121d') + Array.from({ length: 13 }, (_, i) => net(`M${104 + i * 16} ${148 - Math.sin(i / 12 * Math.PI) * 20} v18`, '#ffd36a', 3, 'opacity=".5"')).join('') + tron(200, 30, 24, '#fff1cf') + tron(192, 22, 8, '#fff') },
    ca: { da: 'tre', ao: ['#e02a35', '#8a0b18'], co: '#ffd36a', nep: '#ffd36a', hoa: '#ffd36a', may: 'hien', mieng: 'cuoi', tay: tay('chen'),
        sau: ({ toc }) => duong('M90 180 C66 270 76 350 128 396 L150 320 L250 320 L272 396 C324 350 334 270 310 180 Z', toc),
        truoc: ({ toc }) => toc1(toc, 'M96 202 C86 118 140 76 200 76 C260 76 314 118 304 202 C292 160 274 138 250 128 C236 148 216 150 200 136 C184 150 164 148 150 128 C126 138 108 160 96 202 Z') + `<g transform="translate(0 48) scale(1 .78)">${duong('M76 150 C66 52 140 18 200 18 C260 18 334 52 324 150 C306 100 266 72 200 72 C134 72 94 100 76 150 Z', '#b3131d') + net('M82 128 C96 62 150 40 200 40 C250 40 304 62 318 128', '#ffd36a', 6) + net('M92 120 C110 80 152 58 200 58 C248 58 290 80 308 120', '#ffd36a', 3, 'stroke-dasharray="3 12"')}</g>` },
    thim: { da: 'vua', ao: ['#9a3478', '#4a113c'], co: '#f3e0c0', hoa: '#f4b6e0', may: 'hien', mieng: 'cuoi', tay: tay('banh'),
        truoc: ({ toc }) => toc1(toc, 'M100 190 C104 140 140 116 196 112 C150 134 118 158 100 190 Z M300 190 C296 140 260 116 204 112 C250 134 282 158 300 190 Z') + duong('M78 196 C68 88 134 52 200 52 C266 52 332 88 322 196 C318 240 300 262 284 270 C302 214 296 158 264 132 C240 112 216 106 200 130 C184 106 160 112 136 132 C104 158 98 214 116 270 C100 262 82 240 78 196 Z', '#17121c') + net('M104 112 Q150 66 200 66 Q250 66 296 112', '#43384f', 5) },
    ut: { da: 'vua', ao: ['#ee8a22', '#8a3f06'], co: '#fff4dc', may: 'nhech', mieng: 'cuoi', tay: tay('chen'),
        truoc: ({ toc }) => toc1(toc, 'M98 196 C94 160 100 140 114 130 L132 150 C116 162 108 178 104 198 Z M302 196 C306 160 300 140 286 130 L268 150 C284 162 292 178 296 198 Z M150 128 L168 160 L188 132 L206 158 L224 130 L244 156 L258 130 Z') + duong('M112 134 C108 60 150 42 200 42 C250 42 292 60 288 134 Z', '#3f7a2e') + duong('M60 150 C100 116 300 116 340 150 C340 168 306 168 290 158 C250 132 150 132 110 158 C94 168 60 168 60 150 Z', '#2f5f22') + net('M114 120 Q200 100 286 120', '#d8c27a', 7) }
};
export const CHIN = ['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di', 'ong', 'mo', 'duong', 'bi', 'ca', 'thim', 'ut'];

// ---------- Sói ----------
// Vẽ nửa phải rồi lật sang trái. Mỗi đoạn là [x1,y1,x2,y2,x,y] (đường cong) hoặc [x,y] (đường thẳng).
function doiXung(dau, doan) {
    const lat = x => 400 - x, cuoi = d => [d[d.length - 2], d[d.length - 1]];
    let s = `M${dau[0]} ${dau[1]}`;
    for (const d of doan) s += d.length === 6 ? ` C${d[0]} ${d[1]} ${d[2]} ${d[3]} ${d[4]} ${d[5]}` : ` L${d[0]} ${d[1]}`;
    for (let i = doan.length - 1; i >= 0; i--) {
        const d = doan[i], [x, y] = i ? cuoi(doan[i - 1]) : dau;
        s += d.length === 6 ? ` C${lat(d[2])} ${d[3]} ${lat(d[0])} ${d[1]} ${lat(x)} ${y}` : ` L${lat(x)} ${y}`;
    }
    return s + ' Z';
}
// Má có ba chỏm lông cong về phía sau, đủ xù mà nét vẫn gọn.
const MA_LONG = [
    [346, 156, 358, 180, 362, 200], [372, 214, 384, 228, 398, 238], [384, 240, 372, 242, 360, 240], [366, 252, 374, 264, 384, 278], [366, 278, 350, 274, 336, 270], [340, 282, 342, 294, 344, 308], [328, 304, 314, 298, 302, 292], [286, 332, 248, 366, 200, 378]
];
const DAU_SOI = doiXung([200, 92], [[222, 92, 240, 96, 256, 104], [274, 76, 292, 46, 314, 20], [332, 52, 342, 96, 340, 138], ...MA_LONG]);
const DAU_SOI_TO = doiXung([200, 98], [[222, 98, 238, 100, 252, 106], [270, 70, 292, 28, 320, -6], [336, 30, 340, 80, 336, 132], ...MA_LONG]);
const MOM = doiXung([200, 212], [[214, 214, 226, 228, 240, 236], [262, 246, 284, 246, 306, 250], [298, 260, 292, 264, 284, 268], [292, 278, 298, 290, 300, 300], [284, 300, 272, 304, 262, 310], [250, 338, 228, 358, 200, 364]]);

/** Đầu sói nhìn thẳng, khung 400×400, mắt ở (142,190) và (258,190). bong: chỉ lấy bóng đen với mắt sáng. */
export function soi({ bong = false, mieng = true, vienSoi, long: mauLong } = {}) {
    const v = vien(vienSoi || { trang: '#b7d4ff', lua: '#ff8a2c', day: 5 });
    const da = doc(mauLong || [[0, '#6b6f8c'], [.55, '#3d3e58'], [1, '#1d1a2c']]), trong = doc([[0, '#c9c4d4'], [1, '#6e6782']]), tai = doc([[0, '#7d3b52'], [1, '#2a1020']]);
    const mat = toa([[0, '#fff6b0'], [.45, '#ffc21a'], [1, '#e2570a']]), quang = toa([[0, '#ffb020', .9], [.4, '#ff8a10', .35], [1, '#ff8a10', 0]]);
    const dau = DAU_SOI;
    const matSoi = x => {
        const p = x < 200 ? 1 : -1;
        const hinh = `M${x - 34 * p} ${178} Q${x} ${168} ${x + 30 * p} ${202} Q${x - 2 * p} ${216} ${x - 30 * p} ${196} Z`;
        return `${tron(x, 192, 58, quang.url)}${duong(hinh, mat.url)}${bau(x, 193, 5, 15, '#1a0500')}${tron(x + 8, 184, 4, '#fff')}`;
    };
    const defs = `<defs>${v.def}${da.def}${trong.def}${tai.def}${mat.def}${quang.def}</defs>`;
    if (bong) return `${defs}<g filter="${v.url}">${duong(dau, '#0b0a1a')}</g>${matSoi(142)}${matSoi(258)}`;
    return `${defs}<g filter="${v.url}">
        ${duong(dau, da.url)}
        ${duong('M88 50 Q108 78 142 108 L82 148 Q76 92 88 50 Z', tai.url)}${duong('M312 50 Q292 78 258 108 L318 148 Q324 92 312 50 Z', tai.url)}
        ${duong(MOM, trong.url)}
        ${duong('M200 96 L214 150 L208 224 L200 232 L192 224 L186 150 Z', '#2a2840', 'opacity=".7"')}
        ${duong('M94 156 L186 188 L182 172 L120 140 Z', '#15121f')}${duong('M306 156 L214 188 L218 172 L280 140 Z', '#15121f')}
        ${matSoi(142)}${matSoi(258)}
        ${duong('M172 232 Q200 218 228 232 Q226 254 200 266 Q174 254 172 232 Z', '#100c16')}${bau(190, 232, 9, 5, '#8a86a0')}
        ${mieng ? `${duong('M148 284 Q200 300 252 284 Q240 336 200 340 Q160 336 148 284 Z', '#3a0a14')}${duong('M158 287 L172 292 L168 316 Z M186 294 L194 295 L190 308 Z M214 294 L206 295 L210 308 Z M242 287 L228 292 L232 316 Z', '#fff7e6')}${duong('M172 326 L182 308 L190 332 Z M228 326 L218 308 L210 332 Z', '#fff7e6')}${bau(200, 328, 18, 8, '#c8424e')}` : net('M200 266 V290 M166 306 Q200 288 234 306', '#100c16', 7)}
        ${net('M104 252 l-52 -6 M108 266 l-48 12 M296 252 l52 -6 M292 266 l48 12', '#d8d4e4', 2.5, 'opacity=".5"')}
    </g>`;
}
/** Đầu sói khổng lồ nhô lên sau làng, khung 400×400: tai nhọn cao, mắt rực, nanh lóe trong bóng tối. */
export function soiKhongLo() {
    const nen = doc([[0, '#0c0a1f'], [1, '#17102e']]), mat = toa([[0, '#fff6b0'], [.45, '#ffc21a'], [1, '#e2430a']]), quang = toa([[0, '#ffb020', .8], [.35, '#ff6a10', .3], [1, '#ff6a10', 0]]), v = vien({ trang: '#c3d8ff', lua: '#ff6a2c', day: 4, aL: .5 });
    const dau = DAU_SOI_TO;
    const matSoi = x => { const p = x < 200 ? 1 : -1; return `${tron(x, 196, 64, quang.url)}${duong(`M${x - 40 * p} 174 Q${x + 2 * p} 172 ${x + 34 * p} 208 Q${x - 8 * p} 222 ${x - 36 * p} 198 Z`, mat.url)}${bau(x, 196, 4.5, 15, '#1a0500')}${tron(x + 9, 186, 3.6, '#fff')}`; };
    const rang = (ds) => ds.map(([x, y, cao]) => duong(`M${x - 7} ${y} Q${x} ${y + 3} ${x + 7} ${y} L${x} ${y + cao} Z`, '#f4eeff')).join('');
    return `<defs>${nen.def}${mat.def}${quang.def}${v.def}</defs><g filter="${v.url}">${duong(dau, nen.url)}</g>
        ${duong('M84 36 Q104 70 134 110 L76 136 Q72 80 84 36 Z M316 36 Q296 70 266 110 L324 136 Q328 80 316 36 Z', '#3a1630')}
        ${net('M96 150 L178 188 M304 150 L222 188', '#37295c', 9)}${net('M200 130 L196 228 M204 130 L208 228', '#2a2048', 4)}
        ${matSoi(142)}${matSoi(258)}
        ${duong('M174 242 Q200 228 226 242 Q220 262 200 268 Q180 262 174 242 Z', '#000')}${bau(190, 241, 7, 4, '#8f86b8')}
        ${duong('M118 292 Q200 318 282 292 Q258 346 200 350 Q142 346 118 292 Z', '#3d0610')}
        ${rang([[136, 298, 26], [158, 303, 16], [180, 306, 13], [200, 307, 12], [220, 306, 13], [242, 303, 16], [264, 298, 26]])}
        ${[[158, 344, -22], [180, 349, -13], [220, 349, -13], [242, 344, -22]].map(([x, y, cao]) => duong(`M${x - 6} ${y} L${x} ${y + cao} L${x + 6} ${y} Z`, '#e6def5')).join('')}`;
}
export { tron, bau, duong, net };
