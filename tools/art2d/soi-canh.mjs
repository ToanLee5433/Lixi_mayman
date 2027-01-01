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
export function nen(g, { khongLo = false } = {}) {
    const v = GIO[g], dem = g !== 'ngay', r = rand(11);
    const troi = doc(v.troi), san = doc([[0, v.san[0]], [1, v.san[1]]]), quangTrang = toa([[0, dem ? '#cfe0ff' : '#fff6cf', .75], [.34, dem ? '#7f9bff' : '#ffd98a', .22], [1, '#7f9bff', 0]]);
    const trang = toa([[0, '#fffdf0'], [.72, dem ? '#f4efd2' : '#fff0b0'], [1, dem ? '#cfd0d8' : '#ffd05a']], .42, .4, .62);
    const anhLua = toa([[0, '#ff8a2c', dem ? .75 : .18], [.45, '#ff5a1e', dem ? .25 : .05], [1, '#ff5a1e', 0]]), m = mo(22), m2 = mo(9), toi = doc([[0, '#000', 0], [1, '#000', dem ? .55 : .15]]);
    const T = khongLo ? { x: 420, y: 350, r: 262, q: 430 } : { x: 604, y: 262, r: dem ? 108 : 86, q: 250 };
    let sao = ''; if (dem) for (let i = 0; i < 170; i++) { const x = r() * 840, y = r() * 520; sao += tron(x.toFixed(1), y.toFixed(1), (r() < .08 ? 2.6 : .6 + r() * 1.1).toFixed(1), '#fff', `opacity="${(.25 + r() * .7).toFixed(2)}"`); }
    const may = (x, y, w, o) => `<g filter="${m.url}" opacity="${o}">${bau(x, y, w, 20, v.suong)}${bau(x + w * .4, y - 16, w * .6, 18, v.suong)}</g>`;
    let gach = '';
    for (let i = 0; i < 13; i++) { const y = 850 + i * i * 5.6 + i * 12; gach += net(`M0 ${y} H840`, v.mach, 2 + i * .18, 'opacity=".42"'); const buoc = 70 + i * 17; for (let x = (i % 2) * buoc / 2 - 40; x < 900; x += buoc) gach += net(`M${x} ${y} L${420 + (x - 420) * 1.14} ${y + i * 11.2 + 18}`, v.mach, 2, 'opacity=".34"'); }
    return svg(840, 1680, `<defs>${troi.def}${san.def}${quangTrang.def}${trang.def}${anhLua.def}${m.def}${m2.def}${toi.def}</defs>
        <rect width="840" height="1000" fill="${troi.url}"/>${sao}
        ${tron(T.x, T.y, T.q, quangTrang.url)}${tron(T.x, T.y, T.r, trang.url)}
        ${dem && !khongLo ? [[568, 232, 20], [640, 296, 28], [626, 216, 10], [578, 318, 13]].map(([x, y, s]) => tron(x, y, s, '#c9c6b8', 'opacity=".35"')).join('') : ''}
        ${may(470, 318, 170, dem ? .3 : .75)}${may(730, 226, 130, dem ? .24 : .6)}${may(150, 410, 210, dem ? .16 : .55)}
        ${duong('M0 660 C90 590 140 560 210 600 C280 640 330 520 430 548 C520 574 560 650 650 590 C720 546 790 580 840 560 V900 H0 Z', v.nui1)}
        <g filter="${m2.url}" opacity=".28">${bau(420, 690, 520, 34, v.suong)}</g>
        ${duong('M0 760 C80 700 180 690 260 730 C360 780 470 690 580 720 C680 750 760 690 840 706 V900 H0 Z', v.nui2)}
        ${[[-10, 520, 60], [40, 640, 20], [96, 430, 46], [150, 330, 30]].map(([x, c, ng]) => tre(r, x, c, ng, v.tre)).join('')}
        ${[[850, 520, -70], [800, 390, -34], [690, 250, 16]].map(([x, c, ng]) => tre(r, x, c, ng, v.tre, 12)).join('')}
        ${khongLo ? `<svg x="120" y="50" width="600" height="600" viewBox="0 -12 400 412" overflow="visible">${soiKhongLo()}</svg>` : ''}
        ${maiDinh(g)}${cayNeu(g)}
        <rect y="786" width="840" height="894" fill="${san.url}"/>${gach}
        <g filter="${m.url}">${bau(420, 800, 520, 26, v.suong, `opacity="${dem ? .3 : .6}"`)}</g>
        ${bau(420, 1190, 470, 400, anhLua.url)}
        <rect y="1300" width="840" height="380" fill="${toi.url}"/>
        <g>${canhDao(5)}</g>`);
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
        <svg x="66" y="98" width="468" height="468" viewBox="0 0 400 400">${soi({ vienSoi: { trang: '#fff3c8', lua: '#ff7a2c', day: 9 } })}</svg>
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
