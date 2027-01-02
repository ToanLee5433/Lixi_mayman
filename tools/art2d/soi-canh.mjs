// Cảnh làng của Sói Về Ăn Tết: trời, trăng, núi, lũy tre, mái đình, cây nêu, cành đào, sân gạch, nồi bánh chưng, lửa, đèn lồng, thẻ vai.
import { svg, doc, toa, mo, vien, moi, rand, soi, soiKhongLo, nguoi, DAN, tron, bau, duong, net } from './soi-net.mjs';

const GIO = {
    dem: { troi: [[0, '#05071c'], [.28, '#121745'], [.46, '#2c2766'], [.58, '#533574']], nui1: '#221f55', nui2: '#181845', tre: '#0a0d28', dinh: '#0d0c26', ngoi: '#241d46', san: ['#241b3c', '#0e0a1c'], mach: '#4a3760', suong: '#8d9be0' },
    chieu: { troi: [[0, '#17123f'], [.24, '#43206a'], [.42, '#a8325f'], [.56, '#ff7a45']], nui1: '#4d2a63', nui2: '#38204f', tre: '#170f2c', dinh: '#1d1030', ngoi: '#46203f', san: ['#6e3550', '#241026'], mach: '#a35a5a', suong: '#ffb08a' },
    ngay: { troi: [[0, '#3d6fc4'], [.26, '#7fb2e8'], [.44, '#ffd59a'], [.58, '#ff9f6b']], nui1: '#8d7fb4', nui2: '#6d6aa0', tre: '#2d5a3f', dinh: '#5a2f2a', ngoi: '#a4432f', san: ['#c98a5c', '#8a5236'], mach: '#7a442c', suong: '#fff2d8' }
};
function la(x, y, dai, goc, mau) { return `<path d="M0 0 Q${dai * .45} ${-dai * .16} ${dai} 0 Q${dai * .45} ${dai * .16} 0 0Z" fill="${mau}" transform="translate(${x} ${y}) rotate(${goc})"/>`; }
function tre(r, x, cao, nghieng, mau, day = 14) {
    let s = '', dinhX = x + nghieng, y0 = 900, cong = (t) => ({ x: x + nghieng * t * t, y: y0 - cao * t });
    for (let i = 0; i < 9; i++) { const a = cong(i / 9), b = cong((i + 1) / 9); s += net(`M${a.x} ${a.y} L${b.x} ${b.y - 3}`, mau, day * (1 - i * .07)); }
    for (let i = 3; i <= 9; i++) {
        const p = cong(i / 9);
        for (let k = 0; k < 7; k++) { const trai = r() < .5; s += la(p.x + (r() - .5) * 50, p.y + (r() - .5) * 50, 46 + r() * 44, trai ? 150 + r() * 70 : -20 + r() * 70, mau); }
    }
    return s;
}
function hoaDao(r, x, y, k = 1) {
    let s = '';
    for (let i = 0; i < 5; i++) { const a = i * 72 + r() * 20, ra = a * Math.PI / 180; s += bau(x + Math.sin(ra) * 11 * k, y - Math.cos(ra) * 11 * k, 9 * k, 11 * k, r() < .4 ? '#ff9dbb' : '#ff7aa2', `transform="rotate(${a} ${x + Math.sin(ra) * 11 * k} ${y - Math.cos(ra) * 11 * k})"`); }
    return s + tron(x, y, 5 * k, '#ffd36a') + tron(x, y, 2 * k, '#b3364f');
}
function canhDao(hat) {
    const r = rand(hat), go = '#1c0f1e';
    const nhanh = [['M-30 150 C80 160 130 230 232 238 C290 244 318 280 356 292', 15], ['M90 178 C130 140 160 106 228 104 C252 102 272 86 290 70', 8], ['M160 220 C170 270 150 300 160 350', 7], ['M230 238 C262 210 300 214 338 196', 6], ['M30 158 C60 210 44 250 66 296', 8]];
    let s = nhanh.map(([d, w]) => net(d, go, w)).join('');
    for (const [x, y] of [[232, 238], [356, 292], [290, 70], [228, 104], [160, 350], [338, 196], [66, 296], [120, 200], [300, 262], [180, 120], [150, 290], [40, 240], [262, 212], [96, 166]]) {
        s += hoaDao(r, x + r() * 10, y + r() * 10, .8 + r() * .55);
        if (r() < .7) s += hoaDao(r, x + 26 - r() * 52, y + 24 - r() * 48, .55 + r() * .35);
        s += tron(x + 20 - r() * 40, y - 14, 5, '#e85d88');
    }
    return s;
}
function maiDinh(g) {
    const v = GIO[g], dem = g === 'dem';
    const mai = (y, w, h, x = 420) => `${duong(`M${x - w} ${y} C${x - w - 20} ${y - 14} ${x - w - 34} ${y - 40} ${x - w - 24} ${y - 62} C${x - w + 10} ${y - 30} ${x - w * .62} ${y - h * .45} ${x - w * .5} ${y - h} L${x + w * .5} ${y - h} C${x + w * .62} ${y - h * .45} ${x + w - 10} ${y - 30} ${x + w + 24} ${y - 62} C${x + w + 34} ${y - 40} ${x + w + 20} ${y - 14} ${x + w} ${y} Q${x} ${y + 22} ${x - w} ${y} Z`, v.ngoi)}
        ${Array.from({ length: 19 }, (_, i) => { const t = (i - 9) / 9.6; return net(`M${x + t * w * .5} ${y - h + 6} Q${x + t * w * .72} ${y - h * .4} ${x + t * w * .93} ${y + 6}`, v.dinh, 5, 'opacity=".55"'); }).join('')}
        ${net(`M${x - w * .5} ${y - h} H${x + w * .5}`, v.dinh, 13)}${net(`M${x - w} ${y} Q${x} ${y + 22} ${x + w} ${y}`, dem ? '#ff9a3c' : '#5a1d14', 3, `opacity="${dem ? .6 : .8}"`)}`;
    const cot = [220, 300, 540, 620].map(x => `<rect x="${x - 11}" y="660" width="22" height="130" fill="${v.dinh}"/>`).join('');
    const quang = toa([[0, '#ffb24a', dem ? .85 : 0], [1, '#ffb24a', 0]]);
    return `<defs>${quang.def}</defs>${cot}<rect x="232" y="668" width="376" height="122" fill="${v.dinh}"/>
        ${[[300, 70], [420, 104], [540, 70]].map(([x, w]) => `${bau(x, 742, w, 70, quang.url)}<rect x="${x - w * .36}" y="700" width="${w * .72}" height="90" rx="4" fill="${dem ? '#e8893a' : '#3a1712'}"/>${net(`M${x} 700 V790 M${x - w * .36} 736 H${x + w * .36} M${x - w * .18} 700 V790 M${x + w * .18} 700 V790`, v.dinh, 5)}`).join('')}
        ${mai(672, 250, 78)}${mai(598, 150, 62)}
        <rect x="370" y="612" width="100" height="34" rx="5" fill="#8f1a1c" stroke="#f2c14e" stroke-width="4"/>${[392, 420, 448].map(x => tron(x, 629, 7, '#f2c14e')).join('')}`;
}
function cayNeu(g) {
    const than = g === 'dem' ? '#0b0d24' : '#5d7a2f';
    return `${net('M742 905 C748 640 744 420 722 250 C714 196 690 168 652 168', than, 13)}${[760, 640, 520, 400, 300].map(y => net(`M${y > 500 ? 736 : 728} ${y} h20`, than, 5)).join('')}
        ${net('M652 168 v26', '#f2c14e', 3)}<circle cx="652" cy="206" r="14" fill="none" stroke="#f2c14e" stroke-width="5"/>
        ${duong('M652 220 q-22 40 -8 96 q10 -12 16 2 q-2 -40 10 -92 Z', '#d42a2f')}${net('M650 240 v56', '#f2c14e', 3, 'stroke-dasharray="6 9"')}
        ${[[730, 330], [738, 360], [724, 300]].map(([x, y], i) => la(x, y, 44, 160 - i * 30, '#c8202b')).join('')}`;
}
export function nen(g, { khongLo = false, lop = null } = {}) {
    const v = GIO[g], dem = g !== 'ngay', r = rand(11);
    const troi = doc(v.troi), san = doc([[0, v.san[0]], [1, v.san[1]]]), quangTrang = toa([[0, dem ? '#cfe0ff' : '#fff6cf', .75], [.34, dem ? '#7f9bff' : '#ffd98a', .22], [1, '#7f9bff', 0]]);
    const trang = toa([[0, '#fffdf0'], [.72, dem ? '#f4efd2' : '#fff0b0'], [1, dem ? '#cfd0d8' : '#ffd05a']], .42, .4, .62);
    const anhLua = toa([[0, '#ff8a2c', dem ? .75 : .18], [.45, '#ff5a1e', dem ? .25 : .05], [1, '#ff5a1e', 0]]), m = mo(22), m2 = mo(9), toi = doc([[0, '#000', 0], [1, '#000', dem ? .55 : .15]]);
    const T = khongLo ? { x: 420, y: 350, r: 262, q: 430 } : { x: 604, y: 262, r: dem ? 108 : 86, q: 250 };
    let sao = ''; if (dem) for (let i = 0; i < 170; i++) { const x = r() * 840, y = r() * 520; sao += tron(x.toFixed(1), y.toFixed(1), (r() < .08 ? 2.6 : .6 + r() * 1.1).toFixed(1), '#fff', `opacity="${(.25 + r() * .7).toFixed(2)}"`); }
    const may = (x, y, w, o) => `<g filter="${m.url}" opacity="${o}">${bau(x, y, w, 20, v.suong)}${bau(x + w * .4, y - 16, w * .6, 18, v.suong)}</g>`;
    let gach = '';
    for (let i = 0; i < 13; i++) { const y = 850 + i * i * 5.6 + i * 12; gach += net(`M0 ${y} H840`, v.mach, 2 + i * .18, 'opacity=".42"'); const buoc = 70 + i * 17; for (let x = (i % 2) * buoc / 2 - 40; x < 900; x += buoc) gach += net(`M${x} ${y} L${420 + (x - 420) * 1.14} ${y + i * 11.2 + 18}`, v.mach, 2, 'opacity=".34"'); }
    const L = {
        troi: `<rect width="840" height="1000" fill="${troi.url}"/>${lop ? '' : sao}
            ${lop ? '' : `${tron(T.x, T.y, T.q, quangTrang.url)}${tron(T.x, T.y, T.r, trang.url)}${dem && !khongLo ? [[568, 232, 20], [640, 296, 28], [626, 216, 10], [578, 318, 13]].map(([x, y, s]) => tron(x, y, s, '#c9c6b8', 'opacity=".35"')).join('') : ''}`}
            ${may(470, 318, 170, dem ? .3 : .75)}${may(730, 226, 130, dem ? .24 : .6)}${may(150, 410, 210, dem ? .16 : .55)}`,
        xa: `${duong('M0 660 C90 590 140 560 210 600 C280 640 330 520 430 548 C520 574 560 650 650 590 C720 546 790 580 840 560 V900 H0 Z', v.nui1)}
            <g filter="${m2.url}" opacity=".28">${bau(420, 690, 520, 34, v.suong)}</g>
            ${duong('M0 760 C80 700 180 690 260 730 C360 780 470 690 580 720 C680 750 760 690 840 706 V900 H0 Z', v.nui2)}`,
        giua: `${[[-10, 520, 60], [40, 640, 20], [96, 430, 46], [150, 330, 30]].map(([x, c, ng]) => tre(r, x, c, ng, v.tre)).join('')}
            ${[[850, 520, -70], [800, 390, -34], [690, 250, 16]].map(([x, c, ng]) => tre(r, x, c, ng, v.tre, 12)).join('')}
            ${khongLo ? `<svg x="120" y="50" width="600" height="600" viewBox="0 -12 400 412" overflow="visible">${soiKhongLo()}</svg>` : ''}
            ${maiDinh(g)}${cayNeu(g)}`,
        san: `<rect y="786" width="840" height="894" fill="${san.url}"/>${gach}
            <g filter="${m.url}">${bau(420, 800, 520, 26, v.suong, `opacity="${dem ? .3 : .6}"`)}</g>
            ${lop ? '' : bau(420, 1190, 470, 400, anhLua.url)}
            <rect y="1300" width="840" height="380" fill="${toi.url}"/>`,
        dao: `<g>${canhDao(5)}</g>`
    };
    return svg(840, 1680, `<defs>${troi.def}${san.def}${quangTrang.def}${trang.def}${anhLua.def}${m.def}${m2.def}${toi.def}</defs>${lop ? L[lop] : Object.values(L).join('')}`);
}
/** Nồi bánh chưng trên ông đầu rau, chưa kể lửa. Khung 360×300. */
export function noi() {
    const dong = doc([[0, '#e6a35a'], [.5, '#a85a2a'], [1, '#4c2412']], 0, 0, 1, 0), v = vien({ day: 6 });
    const than = toa([[0, '#000', .6], [1, '#000', 0]]);
    return svg(360, 300, `<defs>${dong.def}${v.def}${than.def}</defs>
        ${bau(180, 268, 176, 30, than.url)}
        ${[['M34 260 L150 232', 22], ['M326 262 L214 230', 22], ['M80 282 L196 240', 18], ['M286 282 L166 240', 18]].map(([d, w]) => net(d, '#3a1f16', w) + net(d, '#7a4326', w * .35, 'opacity=".8"')).join('')}
        <g filter="${v.url}">
        ${duong('M78 96 C66 170 80 236 180 242 C280 236 294 170 282 96 Z', dong.url)}
        ${bau(180, 96, 112, 30, '#8a4a22')}${bau(180, 92, 100, 25, '#2a140a')}
        ${[[140, 90, -12], [196, 82, 9], [226, 96, -6], [168, 100, 5]].map(([x, y, a]) => `<g transform="rotate(${a} ${x} ${y})"><rect x="${x - 24}" y="${y - 22}" width="48" height="34" rx="4" fill="#4f8f34" stroke="#234417" stroke-width="3"/>${net(`M${x} ${y - 22} v34 M${x - 24} ${y - 6} h48`, '#f0dc9c', 3.5)}</g>`).join('')}
        ${net('M70 112 C40 112 40 156 74 158 M290 112 C320 112 320 156 286 158', '#7a4020', 11)}
        ${net('M86 140 Q180 170 274 140', '#ffd9a0', 4, 'opacity=".45"')}</g>
        ${[[44, 254], [316, 256], [180, 276]].map(([x, y]) => duong(`M${x - 26} ${y + 22} L${x - 14} ${y - 20} Q${x} ${y - 30} ${x + 14} ${y - 20} L${x + 26} ${y + 22} Z`, '#5b3a34')).join('')}`);
}
export function lua() {
    const a = doc([[0, '#ff3d12', 0], [.35, '#ff5a14'], [1, '#ffb02a']]), b = doc([[0, '#ffb02a', 0], [.4, '#ffc42f'], [1, '#fff3b0']]), m = mo(3), q = toa([[0, '#ffb02a', .8], [1, '#ff5a14', 0]]);
    const ngon = (x, y, w, h, f, ng = 0) => duong(`M${x - w} ${y} C${x - w * 1.1} ${y - h * .35} ${x - w * .1} ${y - h * .5} ${x + ng} ${y - h} C${x + w * .2} ${y - h * .55} ${x + w * 1.15} ${y - h * .4} ${x + w} ${y} Q${x} ${y + w * .5} ${x - w} ${y} Z`, f);
    return svg(300, 180, `<defs>${a.def}${b.def}${m.def}${q.def}</defs>${bau(150, 140, 150, 42, q.url)}<g filter="${m.url}">
        ${ngon(72, 150, 30, 96, a.url, -16)}${ngon(232, 150, 30, 104, a.url, 18)}${ngon(112, 154, 34, 136, a.url, -6)}${ngon(190, 154, 34, 128, a.url, 10)}${ngon(150, 158, 40, 150, a.url, 2)}
        ${ngon(106, 154, 20, 74, b.url, -4)}${ngon(196, 154, 20, 70, b.url, 6)}${ngon(150, 158, 26, 92, b.url, 0)}</g>`);
}
export function denLong() {
    const d = toa([[0, '#fff0a8'], [.35, '#ff8a2c'], [1, '#b3131d']], .5, .48, .6), q = toa([[0, '#ff9a3c', .6], [1, '#ff9a3c', 0]]);
    return svg(160, 240, `<defs>${d.def}${q.def}</defs>${tron(80, 112, 80, q.url)}${net('M80 0 V58', '#1a0d12', 3)}
        <rect x="52" y="54" width="56" height="14" rx="5" fill="#3a1a10" stroke="#f2c14e" stroke-width="3"/>${bau(80, 112, 50, 46, d.url)}
        ${[12, 30, 46].map(w => bau(80, 112, w, 46, 'none', 'stroke="#8f1016" stroke-width="2.4" opacity=".7"')).join('')}
        <rect x="58" y="156" width="44" height="12" rx="4" fill="#3a1a10" stroke="#f2c14e" stroke-width="3"/>${[66, 73, 80, 87, 94].map(x => net(`M${x} 170 q${(x - 80) * .25} 28 ${(x - 80) * .35} 52`, '#f2c14e', 2.5)).join('')}`);
}

// ---------- Thẻ vai kiểu tranh khắc gỗ ----------
function khung(nenMau, than, r) {
    const giay = '#f3dfb4', muc = '#2a1510';
    let diep = ''; for (let i = 0; i < 260; i++) diep += tron((r() * 600).toFixed(1), (r() * 900).toFixed(1), (r() * 2.2).toFixed(1), r() < .5 ? '#fff' : '#a2763c', `opacity="${(.2 + r() * .4).toFixed(2)}"`);
    const goc = (x, y, sx, sy) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${net('M0 70 V14 Q0 0 14 0 H70', muc, 7)}${net('M14 58 V30 Q14 14 30 14 H58 M30 30 q22 -4 20 14 q-2 12 -14 8', muc, 5)}</g>`;
    return svg(600, 900, `<rect width="600" height="900" rx="34" fill="${giay}"/>${diep}
        <rect x="26" y="26" width="548" height="848" rx="16" fill="${nenMau}" stroke="${muc}" stroke-width="8"/>
        <svg x="30" y="30" width="540" height="840" viewBox="30 30 540 840">${than}</svg>
        <rect x="44" y="44" width="512" height="812" rx="8" fill="none" stroke="${giay}" stroke-width="3" opacity=".7"/>
        ${goc(52, 52, 1, 1)}${goc(548, 52, -1, 1)}
        <path d="M44 700 Q300 662 556 700 V856 H44 Z" fill="${giay}" stroke="${muc}" stroke-width="7" stroke-linejoin="round"/>
        <path d="M60 718 Q300 682 540 718" fill="none" stroke="${muc}" stroke-width="3"/>`);
}
function tia(cx, cy, mau, o) { return Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12; return duong(`M${cx} ${cy} L${cx + Math.cos(a - .06) * 700} ${cy + Math.sin(a - .06) * 700} L${cx + Math.cos(a + .06) * 700} ${cy + Math.sin(a + .06) * 700} Z`, mau, `opacity="${o}"`); }).join(''); }
const NEN_THE = '#9c1822';
export function theSoi() {
    const r = rand(21);
    const than = `${tia(300, 330, '#ff6a3a', .22)}${tron(300, 300, 228, '#f8e7b0')}${tron(300, 300, 228, 'none', 'stroke="#2a1510" stroke-width="8"')}${tron(300, 300, 252, 'none', 'stroke="#f2c14e" stroke-width="5" stroke-dasharray="4 16"')}
        <svg x="66" y="98" width="468" height="468" viewBox="0 0 400 400">${soi({ vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 5 } })}</svg>
        ${duong('M30 640 C90 590 130 650 190 612 C240 582 270 640 330 620 C400 596 430 660 500 616 C530 598 560 620 570 610 V760 H30 Z', '#2a1510')}
        <g transform="translate(24 560) scale(.62)">${canhDao(9)}</g>`;
    return khung(NEN_THE, than, r);
}
export function theDan(k, hat) {
    const r = rand(hat);
    const than = `${tia(300, 300, '#f8e7b0', .16)}${tron(300, 300, 218, '#f8e7b0')}${tron(300, 300, 218, 'none', 'stroke="#2a1510" stroke-width="8"')}${tron(300, 300, 244, 'none', 'stroke="#f2c14e" stroke-width="5" stroke-dasharray="4 16"')}
        <svg x="66" y="150" width="468" height="550" viewBox="0 0 400 470">${nguoi({ ...DAN[k], vien: { day: 5 } })}</svg>
        <g transform="translate(380 40) scale(-.55 .55) translate(-380 0)">${canhDao(3)}</g>`;
    return khung(NEN_THE, than, r);
}

// ---------- Đồ vật cho các cảnh động ----------
export function matTrang() {
    const q = toa([[0, '#fffdf0'], [.72, '#f4efd2'], [1, '#cfd0d8']], .42, .4, .62);
    return svg(240, 240, `<defs>${q.def}</defs>${tron(120, 120, 116, q.url)}${[[84, 90, 22], [158, 154, 30], [142, 70, 11], [94, 176, 14], [176, 100, 8]].map(([x, y, r]) => tron(x, y, r, '#c9c6b8', 'opacity=".34"')).join('')}`);
}
export function matTroi() {
    const q = toa([[0, '#fffbe0'], [.7, '#ffe27a'], [1, '#ffb13d']]);
    return svg(240, 240, `<defs>${q.def}</defs>${tron(120, 120, 116, q.url)}`);
}
/** Cá chép chở ông Táo về trời, mình cong, vảy vàng đỏ, đầu quay sang trái. Khung 420×320. */
export function caChep() {
    const than = doc([[0, '#ffd45a'], [.5, '#ff8a2a'], [1, '#d6341f']]), vay = doc([[0, '#fff0a8', .95], [1, '#ff5a2a', .9]]), v = vien({ day: 6 });
    const vayDs = []; for (let h = 0; h < 5; h++) for (let i = 0; i < 9; i++) vayDs.push([132 + i * 25 + (h % 2) * 12, 130 + h * 24 + Math.sin((i + 1) / 3) * 10]);
    const id = moi('cc'), hinh = 'M40 172 C58 110 130 84 206 96 C286 108 322 148 344 150 C336 164 336 190 346 204 C316 206 282 246 206 250 C124 254 60 226 40 172 Z';
    return svg(420, 320, `<defs>${than.def}${vay.def}${v.def}<clipPath id="${id}"><path d="${hinh}"/></clipPath></defs><g filter="${v.url}">
        ${duong('M330 166 C362 128 374 86 414 66 C408 110 420 136 386 172 C420 200 410 238 416 286 C378 262 360 228 330 190 Z', '#e8432a')}
        ${net('M344 176 C372 150 384 120 402 90 M346 182 C374 206 388 236 406 268 M348 178 C370 174 382 176 392 176', '#ffd45a', 4)}
        ${duong('M150 104 C176 54 236 40 298 62 C270 72 262 92 264 124 Z', '#e8432a')}${net('M178 98 C196 74 226 62 262 64 M212 100 C224 84 240 76 258 76', '#ffd45a', 4)}
        ${duong('M196 232 C204 272 236 296 276 292 C256 272 258 254 262 236 Z', '#e8432a')}
        ${duong(hinh, than.url)}
        <g clip-path="url(#${id})">${vayDs.map(([x, y]) => net(`M${x} ${y} q18 14 0 28`, vay.url, 5)).join('')}</g>
        ${duong('M40 172 C58 116 108 96 138 102 C118 130 116 208 142 244 C96 236 52 212 40 172 Z', '#ffb03a')}
        ${tron(92, 146, 19, '#fffaf0')}${tron(88, 148, 11, '#1a0805')}${tron(93, 142, 4, '#fff')}
        ${net('M42 182 Q66 196 90 188', '#8a1f14', 7)}${net('M46 190 C20 206 18 232 34 244 M66 196 C58 220 66 240 84 244', '#ffd45a', 5)}
        ${duong('M150 190 C176 184 204 200 214 228 C184 232 158 218 150 190 Z', '#ffd45a')}
    </g>`);
}
export function muTao() {
    return svg(220, 110, `${[[-1, 26], [1, 194]].map(([p, x]) => `${bau(x, 66, 30, 13, '#1a1016', `transform="rotate(${p * -10} ${x} 66)"`)}${bau(x, 66, 22, 8, 'none', 'stroke="#f2c14e" stroke-width="3"')}`).join('')}
        ${duong('M52 92 C48 44 72 16 110 16 C148 16 172 44 168 92 Q110 74 52 92 Z', '#1a1016')}
        ${net('M56 80 Q110 62 164 80', '#f2c14e', 8)}${tron(110, 46, 13, '#f2c14e')}${tron(110, 46, 6, '#d4222c')}${net('M78 38 q10 12 0 24 M142 38 q-10 12 0 24', '#f2c14e', 4)}`);
}
/** Lưng thẻ: đồng tiền, trăng và đôi mắt sói lấp ló. Khung 600×900. */
export function theLung() {
    const r = rand(77), muc = '#2a1510', vang = '#f2c14e';
    const tien = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${tron(0, 0, 30, 'none', `stroke="${vang}" stroke-width="5"`)}<rect x="-9" y="-9" width="18" height="18" fill="none" stroke="${vang}" stroke-width="4"/></g>`;
    let luoi = ''; for (let y = 90; y < 860; y += 90) for (let x = 90 + ((y / 90) % 2) * 45; x < 560; x += 90) luoi += tien(x, y, .62);
    const than = `<g opacity=".32">${luoi}</g>${tron(300, 450, 190, '#7c0f18')}${tron(300, 450, 190, 'none', `stroke="${vang}" stroke-width="10"`)}${tron(300, 450, 214, 'none', `stroke="${vang}" stroke-width="5" stroke-dasharray="4 16"`)}
        ${tron(300, 450, 150, '#f8e7b0')}
        <svg x="160" y="318" width="280" height="280" viewBox="0 0 400 400">${soi({ bong: true })}</svg>
        <g transform="translate(20 40) scale(.6)">${canhDao(4)}</g><g transform="translate(580 860) scale(-.6 -.6)">${canhDao(8)}</g>`;
    return khung2('#9c1822', than, r, muc);
}
function khung2(nenMau, than, r, muc) {
    const giay = '#f3dfb4';
    return svg(600, 900, `<rect width="600" height="900" rx="34" fill="${giay}"/><rect x="26" y="26" width="548" height="848" rx="16" fill="${nenMau}" stroke="${muc}" stroke-width="8"/>
        <svg x="30" y="30" width="540" height="840" viewBox="30 30 540 840">${than}</svg><rect x="44" y="44" width="512" height="812" rx="8" fill="none" stroke="${giay}" stroke-width="3" opacity=".7"/>`);
}

// ---------- Mười một thẻ vai, cùng một nền đỏ để liếc qua không đoán được phe ----------
const vang = '#f2c14e', muc = '#2a1510', kem = '#f8e7b0';
const dongXu = (x, y, s = 1, g = 0) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})">${tron(0, 0, 30, vang, `stroke="${muc}" stroke-width="6"`)}<rect x="-10" y="-10" width="20" height="20" fill="${NEN_THE}" stroke="${muc}" stroke-width="5"/></g>`;
const phaoVien = (x, y, g) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-13" y="-30" width="26" height="60" rx="6" fill="#e02a2f" stroke="${muc}" stroke-width="5"/>${net('M-13 -17 H13 M-13 17 H13', vang, 6)}</g>`;
const tim = (x, y, s, mau = '#ff5a7a') => `<path d="M0 22 C-34 -4 -30 -30 -12 -30 C-4 -30 0 -22 0 -18 C0 -22 4 -30 12 -30 C30 -30 34 -4 0 22 Z" fill="${mau}" stroke="${muc}" stroke-width="4" transform="translate(${x} ${y}) scale(${s})"/>`;
const saoSang = (x, y, r, mau = '#fff6c8') => `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z" fill="${mau}"/>`;
const laThuoc = (x, y, g, dai = 70) => `<g transform="translate(${x} ${y}) rotate(${g})">${duong(`M0 0 Q${dai * .5} ${-dai * .36} ${dai} 0 Q${dai * .5} ${dai * .36} 0 0Z`, '#5aa84a', `stroke="${muc}" stroke-width="4"`)}${net(`M4 0 H${dai - 8}`, '#d6f0a8', 3)}</g>`;
/** Chân dung trong vòng tròn: bà con lấy từ soi-net, đồ nghề vẽ chồng lên (sau: nằm sau lưng, truoc: trước ngực). */
function chanDung(o, { sau = '', truoc = '', co = 1.17 } = {}) {
    return `${tia(300, 300, kem, .16)}${tron(300, 300, 218, kem)}${tron(300, 300, 218, 'none', `stroke="${muc}" stroke-width="8"`)}${tron(300, 300, 244, 'none', `stroke="${vang}" stroke-width="5" stroke-dasharray="4 16"`)}
        ${sau}<svg x="${300 - 200 * co}" y="150" width="${400 * co}" height="${470 * co}" viewBox="0 0 400 470">${nguoi({ ...o, vien: { day: 5 } })}</svg>${truoc}`;
}
const nenSoi = () => `${tia(300, 330, '#ff6a3a', .22)}${tron(300, 300, 228, kem)}${tron(300, 300, 228, 'none', `stroke="${muc}" stroke-width="8"`)}${tron(300, 300, 252, 'none', `stroke="${vang}" stroke-width="5" stroke-dasharray="4 16"`)}`;
/** Đầu sói giữa vòng, đồ nghề riêng của từng con vẽ đè lên. */
const soiTron = them => `${nenSoi()}<svg x="96" y="126" width="408" height="408" viewBox="0 0 400 400">${soi({ vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 5 } })}</svg>${them}<g transform="translate(590 560) scale(-.62 .62)">${canhDao(6)}</g>`;
const VE_THE = {
    tao: () => { const long_ = (hinh, x, y, w, h) => hinh.replace(/width="\d+" height="\d+"/, `x="${x}" y="${y}" width="${w}" height="${h}"`);
        return { than: chanDung({ ...DAN.chu, ao: ['#8fb4ff', '#3a57a8'], co: '#fff6e0', mieng: 'cuoi', mat: 'nhay', tay: null }, { truoc: long_(muTao(), 150, 178, 300, 150) + long_(mayTao(), 60, 470, 480, 192) + saoSang(130, 220, 24) + saoSang(478, 200, 18) }) }; },
    dan: () => ({ than: chanDung({ ...DAN.chu, tay: DAN.chu.tay }, { truoc: `<g transform="translate(380 40) scale(-.55 .55) translate(-380 0)">${canhDao(3)}</g>` }) }),
    soi: () => ({ than: `${tia(300, 330, '#ff6a3a', .22)}${tron(300, 300, 228, kem)}${tron(300, 300, 228, 'none', `stroke="${muc}" stroke-width="8"`)}${tron(300, 300, 252, 'none', `stroke="${vang}" stroke-width="5" stroke-dasharray="4 16"`)}
        <svg x="66" y="98" width="468" height="468" viewBox="0 0 400 400">${soi({ vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 5 } })}</svg>
        ${duong('M30 640 C90 590 130 650 190 612 C240 582 270 640 330 620 C400 596 430 660 500 616 C530 598 560 620 570 610 V760 H30 Z', muc)}<g transform="translate(24 560) scale(.62)">${canhDao(9)}</g>` }),
    non: () => ({ than: `${tia(300, 330, '#ff6a3a', .22)}${tron(300, 300, 228, kem)}${tron(300, 300, 228, 'none', `stroke="${muc}" stroke-width="8"`)}${tron(300, 300, 252, 'none', `stroke="${vang}" stroke-width="5" stroke-dasharray="4 16"`)}
        <svg x="66" y="150" width="468" height="468" viewBox="0 0 400 400">${soi({ mieng: false })}</svg>
        ${duong('M300 66 L548 300 Q300 366 52 300 Z', '#e9c478', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${duong('M300 66 L548 300 Q424 328 320 330 Z', '#b98c45', 'opacity=".55"')}
        ${[130, 180, 232].map((y, i) => net(`M${300 - (y - 66) * 1.06} ${y} Q300 ${y + 24 + i * 10} ${300 + (y - 66) * 1.06} ${y}`, '#9a7030', 4)).join('')}
        ${net('M150 322 C170 470 240 560 296 566 M450 322 C430 470 360 560 304 566', '#d4222c', 9)}${tron(300, 568, 15, '#d4222c', `stroke="${muc}" stroke-width="4"`)}${net('M292 578 l-22 40 M308 578 l20 42', '#d4222c', 8)}
        <g transform="translate(590 560) scale(-.62 .62)">${canhDao(6)}</g>` }),
    boi: () => ({ than: chanDung({ ...DAN.ong, ao: ['#3f367f', '#19133f'], kinh: 'den', mieng: 'mim', tay: null }, { truoc:
        `${dongXu(112, 250, 1, -14)}${dongXu(488, 214, .84, 18)}${dongXu(486, 410, 1.06, 8)}${dongXu(130, 452, .72, -24)}
        ${duong('M196 600 C196 540 250 520 300 520 C350 520 404 540 404 600 C404 640 356 660 300 660 C244 660 196 640 196 600 Z', '#6b4a24', `stroke="${muc}" stroke-width="7"`)}
        ${net('M300 522 V658 M244 534 Q262 596 240 650 M356 534 Q338 596 360 650 M204 590 Q300 566 396 590', '#3a2410', 6)}
        ${bau(206, 600, 30, 24, '#f4b48a', `stroke="${muc}" stroke-width="5"`)}${bau(394, 600, 30, 24, '#e79e6f', `stroke="${muc}" stroke-width="5"`)}${saoSang(158, 160, 26)}${saoSang(446, 138, 18)}${saoSang(498, 300, 13)}` }) }),
    neu: () => ({ than: chanDung({ ...DAN.hai, ao: ['#d2452c', '#7a1a10'], co: '#ffd36a', mieng: 'cuoi', may: 'quyet', tay: null }, { sau:
        `${net('M462 640 C476 440 480 250 448 120 C434 70 398 60 372 78', '#5d7a2f', 22)}${[540, 440, 340, 240].map(y => net(`M${462 + (y > 400 ? 6 : 4)} ${y} h30`, '#3f5a1c', 8)).join('')}
        ${net('M372 78 v34', vang, 5)}${tron(372, 128, 20, 'none', `stroke="${vang}" stroke-width="8"`)}${duong('M372 148 q-36 58 -14 140 q14 -18 24 4 q-4 -60 16 -134 Z', '#d42a2f', `stroke="${muc}" stroke-width="5"`)}${net('M368 176 v74', vang, 5, 'stroke-dasharray="8 12"')}`,
        truoc: `${net('M420 690 C446 620 462 560 466 500', '#5d7a2f', 24)}${bau(448, 558, 30, 36, '#eab98c', `stroke="${muc}" stroke-width="6"`)}<g transform="translate(-20 440) scale(.6)">${canhDao(12)}</g>` }) }),
    lang: () => ({ than: chanDung({ ...DAN.ba, ao: ['#1f7a5a', '#0a3d2c'], co: '#f3e0c0', hoa: '#a8e6c4', mieng: 'cuoi', tay: null }, { truoc:
        `${laThuoc(52, 330, -24, 96)}${laThuoc(70, 420, 18, 82)}${laThuoc(548, 290, 204, 90)}${laThuoc(530, 400, 160, 76)}
        <g transform="translate(206 556)">${tron(0, 20, 62, '#d98a2c', `stroke="${muc}" stroke-width="7"`)}${tron(0, -46, 38, '#e8a23c', `stroke="${muc}" stroke-width="7"`)}<rect x="-14" y="-100" width="28" height="28" rx="6" fill="#7a4020" stroke="${muc}" stroke-width="6"/>${net('M-34 -14 Q0 0 34 -14', '#d4222c', 10)}${bau(-22, 6, 12, 22, '#fff', 'opacity=".35"')}</g>
        <g transform="translate(392 590)">${duong('M-64 -18 Q-60 52 0 52 Q60 52 64 -18 Z', '#f4ead2', `stroke="${muc}" stroke-width="7"`)}${bau(0, -18, 64, 17, '#7a9a3a', `stroke="${muc}" stroke-width="6"`)}${net('M-44 12 Q0 34 44 12', '#2d6fb0', 8)}${net('M-14 -34 q-16 -26 4 -48 q18 -22 0 -44 M22 -38 q16 -22 0 -42', '#fff', 8, 'opacity=".55"')}</g>
        ${saoSang(462, 170, 22, '#d6ffd0')}${saoSang(126, 196, 16, '#d6ffd0')}` }) }),
    phao: () => ({ than: chanDung({ ...DAN.ti, ao: ['#f0a81c', '#a35406'], co: '#c8202b', mieng: 'ho', may: 'quyet', tay: null }, { truoc:
        `${net('M112 150 C96 300 130 430 110 590', muc, 7)}${[0, 1, 2, 3, 4, 5].map(i => phaoVien(94 + (i % 2) * 34, 210 + i * 66, i % 2 ? 38 : -38)).join('')}
        ${net('M384 612 L476 430', '#a5663a', 12)}${net('M476 430 L492 398', '#6d3a1c', 12)}${saoSang(498, 384, 40, '#fff3a0')}${saoSang(498, 384, 22, '#ff9a2c')}${[[540, 350, 10], [462, 340, 13], [548, 416, 8], [516, 318, 7]].map(([x, y, r]) => saoSang(x, y, r, '#ffd36a')).join('')}
        ${bau(402, 586, 34, 28, '#f4b48a', `stroke="${muc}" stroke-width="6"`)}` }) }),
    mai: () => ({ than: chanDung({ ...DAN.co, ao: ['#ff5f8a', '#a8143c'], co: '#ffd36a', nep: '#ffd36a', hoa: '#fff1cf', mieng: 'cuoi', mat: 'nhay', tay: null }, { truoc:
        `${net('M96 604 C40 470 150 420 190 500 C230 586 140 660 226 650 C300 640 300 560 372 560 C450 560 520 620 504 500 C496 440 540 420 552 380', '#e01b2a', 9)}
        ${tim(112, 226, 1.5)}${tim(486, 204, 1.1, '#ff8fab')}${tim(526, 332, .8)}
        <g transform="translate(404 556) rotate(-8)">${Array.from({ length: 9 }, (_, i) => { const a = (-160 + i * 17.5) * Math.PI / 180, b = a + 17.5 * Math.PI / 180; return duong(`M0 66 L${Math.cos(a) * 118} ${66 + Math.sin(a) * 118} L${Math.cos(b) * 118} ${66 + Math.sin(b) * 118} Z`, i % 2 ? '#fff1cf' : '#ffd36a', `stroke="${muc}" stroke-width="4" stroke-linejoin="round"`); }).join('')}${tron(0, 66, 10, '#d4222c', `stroke="${muc}" stroke-width="4"`)}${tron(0, -8, 14, '#ff7aa2')}</g>
        ${bau(404, 622, 30, 24, '#f4b48a', `stroke="${muc}" stroke-width="5"`)}` }) }),
    tho: () => ({ than: chanDung({ ...DAN.bac, ao: ['#f0b01c', '#a8600a'], co: '#c8202b', nep: '#c8202b', hoa: '#c8202b', tay: null, mieng: 'cuoi' }, { truoc:
        `${net('M470 690 C462 560 470 420 456 300 C448 240 486 214 510 240 C530 264 510 296 484 286', '#6d3a1c', 22)}${tron(468, 332, 24, '#d98a2c', `stroke="${muc}" stroke-width="6"`)}${tron(468, 302, 15, '#e8a23c', `stroke="${muc}" stroke-width="5"`)}${bau(462, 470, 28, 32, '#d58f63', `stroke="${muc}" stroke-width="6"`)}
        <g transform="translate(140 560)">${duong('M0 -62 C52 -48 72 -4 56 30 C40 64 8 70 0 56 C-8 70 -40 64 -56 30 C-72 -4 -52 -48 0 -62 Z', '#ff8f8a', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${net('M0 -50 Q-12 0 0 52', '#d64a58', 6)}${laThuoc(4, 58, 16, 70)}${laThuoc(-4, 58, 164, 70)}${bau(-24, -20, 10, 20, '#fff', 'opacity=".45"')}</g>
        ${bau(168, 622, 32, 26, '#f2c69c', `stroke="${muc}" stroke-width="5"`)}${saoSang(128, 190, 20)}${saoSang(520, 170, 24)}` }) }),
    truong: () => ({ than: chanDung({ ...DAN.duong, kinh: 'tron', ao: ['#2b2f5e', '#121436'], co: '#f2c14e', nep: '#f2c14e', hoa: '#8f9ad8', may: 'quyet', mieng: 'mim', tay: null, truoc: DAN.ong.truoc, rau: DAN.chu.rau }, { truoc:
        `<g transform="translate(262 584)">${duong('M-132 -14 C-132 -66 -70 -78 0 -78 C76 -78 136 -62 136 -12 C136 44 76 70 0 70 C-74 70 -132 42 -132 -14 Z', '#c8642a', `stroke="${muc}" stroke-width="8"`)}${net('M-78 -10 Q0 22 84 -10', '#3a140a', 20)}${net('M-96 -46 Q0 -76 100 -44', '#ffb070', 9, 'opacity=".7"')}${tron(112, 12, 12, vang, `stroke="${muc}" stroke-width="4"`)}${net('M118 20 q26 30 8 60', '#d4222c', 8)}</g>
        ${net('M448 520 L372 590', '#6d3a1c', 16)}${tron(372, 590, 24, '#a85a2a', `stroke="${muc}" stroke-width="6"`)}${bau(454, 514, 30, 26, '#eab98c', `stroke="${muc}" stroke-width="6"`)}
        ${net('M404 534 q-28 -8 -44 -34 M420 512 q-12 -24 -10 -50 M388 558 q-34 4 -60 -8', '#fff3c8', 7, 'opacity=".9"')}` }) }),
    bom: () => ({ than: chanDung({ ...DAN.ti, ao: ['#6fae3c', '#2f6214'], co: '#fff1cf', mieng: 'ho', mat: 'nhay', tay: null }, { truoc:
        `<g transform="translate(428 496) rotate(16)">${net('M0 96 L-6 196', '#8a6428', 20)}${duong('M0 104 C-86 96 -132 20 -118 -60 C-104 -138 -46 -176 0 -182 C46 -176 104 -138 118 -60 C132 20 86 96 0 104 Z', '#e0b865', `stroke="${muc}" stroke-width="8"`)}${Array.from({ length: 9 }, (_, i) => { const g = (i - 4) / 4; return net(`M0 100 Q${g * 60} ${-10} ${g * 104} ${-110 - (1 - Math.abs(g)) * 60}`, '#a5781f', 5); }).join('')}${net('M-112 -40 Q0 -8 112 -40', '#d4222c', 10)}</g>
        ${bau(420, 636, 32, 26, '#f4b48a', `stroke="${muc}" stroke-width="5"`)}${dongXu(126, 250, .7, 20)}${phaoVien(118, 450, -30)}<g transform="translate(160 590)">${duong('M-46 -34 H46 V34 H-46 Z', '#57993c', `stroke="${muc}" stroke-width="6" stroke-linejoin="round"`)}${net('M-46 0 H46 M0 -34 V34', '#f0dc9c', 8)}</g>${saoSang(470, 130, 22)}` }) }),
    mut: () => ({ than: chanDung({ ...DAN.thim, ao: ['#ff8a3d', '#b1440f'], co: '#fff1cf', mieng: 'chu_o', mat: 'nhay', tay: null }, { sau:
        `${[[112, 190, 78, '#fff6e0'], [500, 168, 64, '#ffd36a'], [520, 330, 46, '#fff6e0']].map(([x, y, r, m]) => `${bau(x, y, r, r * .72, m, `stroke="${muc}" stroke-width="7"`)}${duong(`M${x + (x < 300 ? 30 : -30)} ${y + r * .6} L${x + (x < 300 ? 66 : -66)} ${y + r * 1.1} L${x + (x < 300 ? 4 : -4)} ${y + r * .72} Z`, m, `stroke="${muc}" stroke-width="5" stroke-linejoin="round"`)}${[-1, 0, 1].map(k => tron(x + k * r * .36, y, r * .11, muc)).join('')}`).join('')}`,
        truoc: `<g transform="translate(398 532) rotate(-30)">${duong('M-26 -76 C6 -92 30 -70 30 -30 V34 C30 66 -2 78 -24 62 L-46 24 Z', '#f4b48a', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${net('M-14 -60 V-6 M6 -62 V-4', muc, 4, 'opacity=".5"')}</g>
        ${duong('M108 690 C116 606 188 566 262 590 L250 700 Z', '#ff8a3d', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${bau(244, 590, 30, 26, '#f4b48a', `stroke="${muc}" stroke-width="6"`)}${saoSang(470, 486, 20)}` }) }),
    hang: () => ({ than: chanDung({ ...DAN.thim, ao: ['#2f8fa0', '#10505e'], co: '#f3e0c0', mieng: 'chu_o', mat: 'to', may: 'lo', tay: null }, { truoc:
        `${Array.from({ length: 7 }, (_, i) => { const x = 92 + i * 69; return duong(`M${x - 24} 690 V${504 + (i % 2) * 20} L${x} ${472 + (i % 2) * 20} L${x + 24} ${504 + (i % 2) * 20} V690 Z`, i % 2 ? '#b98c45' : '#d4a85a', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`); }).join('')}${net('M60 560 H540 M60 630 H540', '#6d4a1c', 16)}
        ${bau(206, 492, 34, 24, '#f4b48a', `stroke="${muc}" stroke-width="6"`)}${bau(394, 492, 34, 24, '#e79e6f', `stroke="${muc}" stroke-width="6"`)}${net('M96 250 q-34 20 -30 62 M84 196 q-52 34 -50 100 M504 250 q34 20 30 62 M516 196 q52 34 50 100', vang, 9, 'opacity=".85"')}` }) }),
    canh: () => ({ than: chanDung({ ...DAN.chu, ao: ['#8a4a23', '#43200c'], co: '#ffd36a', mieng: 'mim', may: 'quyet', tay: null }, { truoc:
        `<g transform="translate(300 574)">${duong('M-108 -52 H108 L92 70 Q0 96 -92 70 Z', '#6b4a24', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${bau(0, -52, 108, 26, '#8a6428', `stroke="${muc}" stroke-width="7"`)}${[[-52, -64, -8], [6, -72, 4], [58, -60, 12]].map(([x, y, g]) => `<g transform="translate(${x} ${y}) rotate(${g})"><rect x="-28" y="-28" width="56" height="56" rx="6" fill="#4f8c35" stroke="${muc}" stroke-width="5"/>${net('M-28 0 H28 M0 -28 V28', '#f0dc9c', 7)}</g>`).join('')}${net('M-100 -4 Q0 26 100 -4', '#c79a4e', 9)}</g>
        ${duong('M150 700 C180 618 210 660 226 626 C250 682 270 630 300 622 C320 670 350 640 366 626 C384 668 420 630 450 700 Z', '#ff8a2a', `stroke="${muc}" stroke-width="6" stroke-linejoin="round"`)}${duong('M220 700 C250 650 276 684 300 648 C320 688 350 660 380 700 Z', '#ffd45a')}
        <g transform="translate(112 300)">${net('M0 -70 V-36', muc, 6)}${bau(0, 10, 44, 52, '#e0342b', `stroke="${muc}" stroke-width="6"`)}${net('M-22 -36 Q-40 10 -22 58 M22 -36 Q40 10 22 58', vang, 5)}<rect x="-24" y="-46" width="48" height="16" rx="4" fill="${vang}" stroke="${muc}" stroke-width="4"/><rect x="-24" y="56" width="48" height="16" rx="4" fill="${vang}" stroke="${muc}" stroke-width="4"/></g>${saoSang(488, 190, 22)}` }) }),
    ruou: () => ({ than: chanDung({ ...DAN.di, ao: ['#9a3f74', '#501838'], co: '#f3e0c0', mieng: 'cuoi', mat: 'nhay', tay: null }, { truoc:
        `<g transform="translate(236 566)">${duong('M-40 -96 H40 L34 -66 C96 -50 110 -6 100 34 C88 80 48 92 0 92 C-48 92 -88 80 -100 34 C-110 -6 -96 -50 -34 -66 Z', '#7a4020', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${duong('M-52 -118 Q0 -140 52 -118 L46 -88 H-46 Z', '#d4222c', `stroke="${muc}" stroke-width="6" stroke-linejoin="round"`)}${net('M-44 -92 H44', vang, 8)}<g transform="translate(0 14) rotate(45)"><rect x="-34" y="-34" width="68" height="68" fill="#d4222c" stroke="${muc}" stroke-width="5"/></g>${net('M-16 14 H16 M0 -2 V32 M-12 30 q12 -6 24 0', vang, 6)}${bau(-58, 0, 12, 30, '#fff', 'opacity=".25"')}</g>
        ${[[398, 612], [470, 590]].map(([x, y]) => `<g transform="translate(${x} ${y})">${duong('M-28 -20 Q-24 24 0 24 Q24 24 28 -20 Z', '#f4ead2', `stroke="${muc}" stroke-width="5"`)}${bau(0, -20, 28, 8, '#fff6c8', `stroke="${muc}" stroke-width="4"`)}</g>`).join('')}
        ${net('M430 520 q-24 -22 0 -44 q24 -22 0 -44 M480 500 q-18 -18 0 -36 q18 -18 0 -36', '#fff', 8, 'opacity=".55"')}${saoSang(124, 200, 20)}` }) }),
    tuan: () => ({ than: chanDung({ ...DAN.ca, ao: ['#3a5f9c', '#132448'], co: '#c8202b', mieng: 'mim', may: 'quyet', tay: null }, { sau:
        `${net('M118 690 L478 130', '#6d3a1c', 30)}${net('M118 690 L478 130', '#a5663a', 12)}${[.2, .5, .8].map(t => net(`M${118 + 360 * t - 20} ${690 - 560 * t - 13} l40 26`, vang, 9)).join('')}`,
        truoc: `${bau(206, 552, 36, 28, '#eab98c', `stroke="${muc}" stroke-width="6"`)}<g transform="translate(462 420)">${net('M0 -74 V-40', muc, 6)}${duong('M-36 -38 H36 L48 40 H-48 Z', '#ffd36a', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${net('M0 -38 V40', muc, 4)}<rect x="-52" y="40" width="104" height="18" rx="6" fill="#7a4020" stroke="${muc}" stroke-width="5"/><rect x="-42" y="-54" width="84" height="18" rx="6" fill="#7a4020" stroke="${muc}" stroke-width="5"/></g>${saoSang(120, 220, 20)}` }) }),
    nha: () => ({ than: soiTron(`${duong('M236 372 C270 350 332 350 366 374 C372 408 352 420 350 460 C348 492 318 494 318 462 C318 444 306 440 298 452 C296 500 288 556 264 552 C238 546 262 492 250 440 C240 420 228 400 236 372 Z', '#f2a93b', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${bau(270, 392, 22, 10, '#fff3c8', 'opacity=".75"')}
        ${net('M420 586 L506 470', '#d8b27a', 16)}${tron(518, 452, 46, '#e8902a', `stroke="${muc}" stroke-width="7"`)}${net('M494 452 a24 24 0 1 1 24 24 a14 14 0 1 1 10 -22', '#fff3c8', 7)}`) }),
    trao: () => ({ than: soiTron(`<g transform="translate(176 546)">${duong('M-92 150 C-88 40 -44 22 0 22 C44 22 88 40 92 150 Z', '#5a6070', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${tron(0, -34, 60, '#f4b48a', `stroke="${muc}" stroke-width="8"`)}${[[-44, -84, -18], [44, -84, 18]].map(([x, y, g]) => `<g transform="translate(${x} ${y}) rotate(${g})">${duong('M-26 26 L0 -46 L26 26 Z', '#3d3e58', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${duong('M-10 16 L0 -18 L10 16 Z', '#d86a80')}</g>`).join('')}${net('M-28 -40 l14 8 M28 -40 l-14 8', muc, 7)}${tron(0, -6, 10, muc)}${net('M62 -72 q18 22 8 40', '#8fd0ff', 9)}</g>
        <g transform="translate(450 560) rotate(-12)">${duong('M-160 -20 C-160 -36 -140 -40 -110 -38 L-30 -34 C-24 -62 24 -66 60 -54 L84 -44 V52 L40 58 C-10 66 -44 52 -40 30 L-150 12 C-170 8 -170 -14 -160 -20 Z', '#f4b48a', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}<rect x="66" y="-56" width="52" height="122" rx="10" fill="#e0342b" stroke="${muc}" stroke-width="7"/></g>
        ${net('M92 300 l-42 -22 M100 258 l-26 -38 M140 236 l-6 -44', vang, 10)}`) }),
    con: () => ({ than: `${nenSoi()}<svg x="130" y="150" width="340" height="340" viewBox="0 0 400 400">${soi({ mieng: false, vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 6 } })}</svg>
        ${duong('M196 476 L404 476 L300 640 Z', '#e0342b', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${net('M196 476 Q150 440 176 420 M404 476 Q450 440 424 420', vang, 9)}${tron(300, 526, 22, vang, `stroke="${muc}" stroke-width="5"`)}
        ${dongXu(112, 268, .9, -18)}${dongXu(492, 240, .7, 24)}<g transform="translate(590 560) scale(-.62 .62)">${canhDao(6)}</g>` }),
    tai: () => ({ than: soiTron(`${[[118, 172, -26], [482, 172, 26]].map(([x, y, g]) => `<g transform="translate(${x} ${y}) rotate(${g})">${duong('M0 -104 C52 -40 66 40 30 92 C10 60 -20 60 -44 88 C-62 20 -40 -50 0 -104 Z', '#5a5566', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${duong('M0 -66 C28 -24 36 24 18 58 C0 38 -14 40 -26 54 C-34 10 -24 -30 0 -66 Z', '#f29aa8')}</g>`).join('')}
        ${net('M70 340 q-34 40 0 80 M40 312 q-62 68 0 136 M530 340 q34 40 0 80 M560 312 q62 68 0 136', vang, 11)}`) }),
    no: () => { const long_ = (x, y, g, s = 1) => `<g transform="translate(${x} ${y}) rotate(${g}) scale(${s})">${duong('M0 -46 C26 -22 24 22 0 46 C-24 22 -26 -22 0 -46 Z', '#fff6e2', `stroke="${muc}" stroke-width="5"`)}${net('M0 -40 V58', '#c8642a', 5)}</g>`;
        return { than: chanDung({ ...DAN.ba, ao: ['#8a4a23', '#43200c'], co: '#ffd36a', mieng: 'ho', may: 'quyet', tay: null }, { sau:
            `${long_(92, 190, -34)}${long_(506, 150, 28, .8)}${long_(538, 318, -14, .7)}${long_(70, 360, 42, .6)}${net('M452 240 l40 -36 M474 276 l52 -14 M434 214 l18 -50', '#e01b2a', 13)}`,
            truoc: `<g transform="translate(196 574)">${duong('M-108 74 V-18 C-108 -104 108 -104 108 -18 V74 Z', 'rgba(60,30,12,.35)', `stroke="${muc}" stroke-width="8" stroke-linejoin="round"`)}${[-72, -36, 0, 36, 72].map(x => net(`M${x} ${-64 + Math.abs(x) * .3} V72`, '#c79a4e', 11)).join('')}${net('M-108 74 H108 M-106 2 H106', '#8a6428', 15)}${long_(2, 44, 76, .62)}</g>
            ${net('M438 690 L470 470', '#6d3a1c', 16)}${bau(466, 494, 32, 28, '#f4b48a', `stroke="${muc}" stroke-width="6"`)}` }) }; },
    trang: () => ({ than: `${nenSoi()}<svg x="96" y="110" width="408" height="408" viewBox="0 0 400 400">${soi({ vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 5 }, long: [[0, '#ffffff'], [.55, '#dfe3f0'], [1, '#a9b0c8']] })}</svg>
        <g transform="translate(300 590)">${bau(0, 24, 196, 54, '#b3131d', `stroke="${muc}" stroke-width="8"`)}${bau(0, 14, 170, 40, '#d4222c', `stroke="${vang}" stroke-width="5"`)}<g transform="translate(-86 -14)"><rect x="-40" y="-40" width="80" height="80" rx="8" fill="#4f8c35" stroke="${muc}" stroke-width="7"/>${net('M-40 0 H40 M0 -40 V40', '#f0dc9c', 10)}</g>${duong('M18 -6 C30 -56 96 -56 104 -8 C110 30 24 34 18 -6 Z', '#e9a33c', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${net('M96 -30 l34 -26', '#f6e3bd', 14)}${tron(134, -60, 11, '#f6e3bd', `stroke="${muc}" stroke-width="4"`)}${net('M-6 -58 L74 44 M16 -66 L96 36', '#a5663a', 8)}</g>
        ${saoSang(122, 170, 24)}${saoSang(486, 190, 18)}<g transform="translate(590 560) scale(-.62 .62)">${canhDao(6)}</g>` }),
    ho: () => { const duoi = Array.from({ length: 9 }, (_, i) => { const g = -112 + i * 28; return `<g transform="translate(300 420) rotate(${g})">${duong('M-18 0 C-70 -96 -52 -214 2 -262 C46 -214 70 -110 20 0 Z', i % 2 ? '#f07a22' : '#ff9a3c', `stroke="${muc}" stroke-width="7" stroke-linejoin="round"`)}${duong('M-22 -214 C-14 -244 -4 -256 2 -262 C14 -248 26 -232 30 -208 C14 -220 -6 -200 -22 -214 Z', '#fff6e2')}</g>`; }).join('');
        return { than: `${nenSoi()}${duoi}<g transform="translate(300 412)">
        ${duong('M-150 -176 L-62 -96 Q0 -114 62 -96 L150 -176 L138 -46 C176 6 150 40 108 58 C76 128 28 158 0 162 C-28 158 -76 128 -108 58 C-150 40 -176 6 -138 -46 Z', '#ff8a2a', `stroke="${muc}" stroke-width="9" stroke-linejoin="round"`)}
        ${duong('M-128 -140 L-80 -92 L-128 -56 Z M128 -140 L80 -92 L128 -56 Z', '#7a1a10')}
        ${duong('M-138 28 C-96 16 -58 38 -34 82 C-20 60 20 60 34 82 C58 38 96 16 138 28 C118 66 88 78 78 96 C52 134 22 152 0 154 C-22 152 -52 134 -78 96 C-88 78 -118 66 -138 28 Z', '#fff6e2')}
        ${[[-56, 1], [56, -1]].map(([x, p]) => `<g transform="translate(${x} -6) scale(${p} 1)">${duong('M-40 -14 Q-2 -36 36 6 Q-6 22 -40 -14 Z', vang, `stroke="${muc}" stroke-width="6" stroke-linejoin="round"`)}${bau(0, -6, 7, 16, muc)}${net('M-52 -34 Q-6 -52 34 -20', '#c8202b', 8)}</g>`).join('')}
        ${duong('M-20 78 Q0 68 20 78 Q10 100 0 102 Q-10 100 -20 78 Z', muc)}${net('M0 102 V116 M-30 112 Q0 138 30 112', muc, 7)}${duong('M0 -92 C14 -70 12 -54 0 -46 C-12 -54 -14 -70 0 -92 Z', '#d4222c')}</g>
        <g transform="translate(24 560) scale(.62)">${canhDao(9)}</g>` }; },
    dia: () => { const not_ = (x, y, s, m) => `<g transform="translate(${x} ${y}) scale(${s})">${net('M14 20 V-46 Q40 -40 42 -16', m, 11)}${bau(0, 22, 18, 13, m, `stroke="${muc}" stroke-width="4"`)}</g>`;
        return { than: chanDung({ ...DAN.ti, ao: ['#c23a8a', '#5c1040'], co: '#ffd36a', mieng: 'ho', mat: 'nhay', tay: null }, { sau:
            `${not_(96, 210, 1.2, '#fff6c8')}${not_(488, 150, 1, '#ffd36a')}${not_(534, 300, .8, '#ff8fab')}${not_(74, 380, .8, '#8fe0d0')}`,
            truoc: `<g transform="translate(164 566)"><rect x="-96" y="-104" width="192" height="220" rx="22" fill="#2b2f5e" stroke="${muc}" stroke-width="9"/>${tron(0, -46, 38, '#15152c', `stroke="${vang}" stroke-width="8"`)}${tron(0, -46, 14, '#8f9ad8')}${tron(0, 50, 54, '#15152c', `stroke="${vang}" stroke-width="8"`)}${tron(0, 50, 22, '#8f9ad8')}</g>
            <g transform="translate(402 520) rotate(28)">${net('M0 0 V130', '#3a3d55', 24)}${tron(0, -18, 40, '#c9c4d4', `stroke="${muc}" stroke-width="8"`)}${net('M-30 -30 L30 -6 M-30 -6 L30 -30', '#6e6782', 5)}${bau(0, 62, 32, 28, '#f4b48a', `stroke="${muc}" stroke-width="6"`)}</g>
            <g transform="translate(498 592) rotate(-16)">${net('M0 110 V-10', '#a5663a', 13)}${duong('M-26 -10 C-36 -74 -10 -108 14 -100 C44 -90 22 -62 34 -42 C46 -20 22 -4 -26 -10 Z', '#fff1cf', `stroke="${muc}" stroke-width="6" stroke-linejoin="round"`)}${net('M-16 -30 q26 -8 30 -48', '#e8a23c', 8)}</g>` }) }; }
};
export const VAI_THE = Object.keys(VE_THE);
/** Thẻ vai 600×900, chừa dải giấy dưới để trò viết tên. */
export function theVai(v) { const r = rand(31 + VAI_THE.indexOf(v) * 7); return khung(NEN_THE, VE_THE[v]().than, r); }

// ---------- Đồ vật cho từng chuyện trong làng ----------
export function moGo() {
    return svg(240, 200, `<g transform="translate(112 118)">${duong('M-100 -10 C-100 -52 -52 -62 0 -62 C58 -62 104 -48 104 -8 C104 36 58 56 0 56 C-56 56 -100 34 -100 -10 Z', '#c8642a', `stroke="${muc}" stroke-width="7"`)}${net('M-60 -8 Q0 16 66 -8', '#3a140a', 16)}${net('M-74 -36 Q0 -60 78 -34', '#ffb070', 7, 'opacity=".7"')}${tron(86, 10, 9, vang, `stroke="${muc}" stroke-width="3"`)}</g>`);
}
export function dui() { return svg(60, 160, `${net('M30 150 V44', '#6d3a1c', 14)}${tron(30, 34, 24, '#a85a2a', `stroke="${muc}" stroke-width="6"`)}${bau(22, 26, 7, 9, '#fff', 'opacity=".4"')}`); }
export function quatMo() {
    return svg(260, 320, `<g transform="translate(130 188)">${net('M0 88 L0 124', '#8a6428', 18)}${duong('M0 98 C-80 90 -120 20 -108 -54 C-96 -126 -42 -164 0 -170 C42 -164 96 -126 108 -54 C120 20 80 90 0 98 Z', '#e0b865', `stroke="${muc}" stroke-width="7"`)}${Array.from({ length: 9 }, (_, i) => { const g = (i - 4) / 4; return net(`M0 94 Q${g * 54} -10 ${g * 96} ${-102 - (1 - Math.abs(g)) * 56}`, '#a5781f', 4.5); }).join('')}${net('M-102 -36 Q0 -6 102 -36', '#d4222c', 9)}</g>`);
}
export function cuonSo() {
    return svg(260, 180, `<g>${duong('M40 34 H220 V146 H40 Z', '#f6e3bd', `stroke="${muc}" stroke-width="5" stroke-linejoin="round"`)}${[62, 84, 106, 128].map((y, i) => net(`M66 ${y} H${i === 3 ? 150 : 194}`, '#a5121d', 6, 'opacity=".8"')).join('')}${tron(190, 126, 17, '#c8202b')}${tron(190, 126, 8, vang)}
        ${[30, 230].map(x => `<rect x="${x - 16}" y="20" width="32" height="140" rx="16" fill="#c8202b" stroke="${muc}" stroke-width="5"/><rect x="${x - 10}" y="6" width="20" height="18" rx="7" fill="${vang}" stroke="${muc}" stroke-width="4"/><rect x="${x - 10}" y="156" width="20" height="18" rx="7" fill="${vang}" stroke="${muc}" stroke-width="4"/>`).join('')}</g>`);
}
export function mayTao() {
    const m = mo(2);
    return svg(300, 120, `<defs>${m.def}</defs><g filter="${m.url}">${[[70, 72, 56, 30], [130, 56, 66, 42], [196, 64, 62, 36], [240, 82, 44, 24], [150, 84, 104, 28]].map(([x, y, rx, ry]) => bau(x, y, rx, ry, '#eaf2ff')).join('')}${net('M40 84 q30 16 56 2 M180 92 q34 14 62 -2 M100 56 q22 -18 46 -4', '#9fc0f0', 5)}</g>`);
}
