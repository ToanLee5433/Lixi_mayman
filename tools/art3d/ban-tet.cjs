// Hai mặt bàn Tết cho bàn bài: "Chiếu điều" (đỏ thắm, hồi văn và mai vàng kim) và "Hoa đào" (lụa hồng phấn, cành đào).
//   node tools/art3d/ban-tet.cjs     ghi art/3d/ban-{dieu,dao}[-vien|-tam|-goc-tren|-goc-duoi].webp
// Vẽ bằng SVG rồi cho Chromium của Playwright đổi sang webp. Số ngẫu nhiên cố định nên chạy lại ra đúng hình cũ.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = path.join(__dirname, '..', '..', 'art', '3d');

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const f = n => Math.round(n * 10) / 10;
const doc = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const GOLD = '<linearGradient id="kim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".5" stop-color="#f0c25a"/><stop offset="1" stop-color="#ffdd8a"/></linearGradient>';

// ---------- cành hoa ----------
const bez = (p, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); };
function limb(p, w0, w1, color, n = 26) { // cành thon dần, hơi gồ ghề như cành già
    let s = '', a = p[0];
    for (let k = 1; k <= n; k++) {
        const b = bez(p, k / n), w = w0 + (w1 - w0) * (k / n);
        s += `<path d="M${f(a[0])} ${f(a[1])}L${f(b[0] + (rnd() - .5) * 2)} ${f(b[1] + (rnd() - .5) * 2)}" stroke="${color}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
        a = b;
    }
    return s;
}
const PETAL = {
    dao: 'M0 0C-.52-.3-.66-.94-.2-1.02L0-.86L.2-1.02C.66-.94.52-.3 0 0Z', // đào: cánh chẻ nhẹ ở đầu
    mai: 'M0 0C-.62-.22-.74-1.04 0-1.02C.74-1.04.62-.22 0 0Z'           // mai: cánh tròn
};
function bloom(x, y, r, st, rot = rnd() * 72) {
    let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">`;
    for (let k = 0; k < 5; k++) s += `<path transform="rotate(${k * 72}) scale(${f(r)})" d="${PETAL[st.petal]}" fill="${st.fill}" stroke="${st.edge}" stroke-width="${f(1.6 / r * 100) / 100}" stroke-linejoin="round"/>`;
    for (let k = 0; k < 5; k++) s += `<path transform="rotate(${k * 72})" d="M0 0L0 ${f(-r * .34)}" stroke="${st.vein}" stroke-width="${f(Math.max(1, r * .07))}" stroke-linecap="round"/>`;
    for (let k = 0; k < 9; k++) { const a = k * 40 * Math.PI / 180, d = r * (.36 + rnd() * .14); s += `<path d="M0 0L${f(Math.cos(a) * d)} ${f(Math.sin(a) * d)}" stroke="${st.nhi}" stroke-width="1.100"/><circle cx="${f(Math.cos(a) * d)}" cy="${f(Math.sin(a) * d)}" r="${f(r * .06)}" fill="${st.dot}"/>`; }
    return s + `<circle r="${f(r * .14)}" fill="${st.dot}"/></g>`;
}
const bud = (x, y, r, a, st) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><ellipse cy="${f(-r * .35)}" rx="${f(r * .72)}" ry="${f(r)}" fill="${st.fill}" stroke="${st.edge}" stroke-width="1.400"/><path d="M${f(-r * .62)} 0Q0 ${f(r * .15)} ${f(r * .62)} 0Q${f(r * .3)} ${f(r * .9)} 0 ${f(r * .95)}Q${f(-r * .3)} ${f(r * .9)} ${f(-r * .62)} 0Z" fill="${st.dai}"/></g>`;
const leaf = (x, y, len, a, st) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><path d="M0 0C${f(len * .3)} ${f(-len * .26)} ${f(len * .72)} ${f(-len * .2)} ${len} 0C${f(len * .72)} ${f(len * .2)} ${f(len * .3)} ${f(len * .26)} 0 0Z" fill="${st.leaf}"/><path d="M2 0Q${f(len * .5)} ${f(-len * .05)} ${f(len * .86)} 0" stroke="${st.gan}" stroke-width="1.200" fill="none"/></g>`;

// Cành mọc từ góc trên bên trái, vươn dọc mép trên và mép trái, chừa khoảng giữa cho lá bài.
function spray(st) {
    seed = 11; let s = '';
    s += limb([[-12, 44], [70, 44], [86, 112], [156, 128]], 22, 6, st.wood);
    s += limb([[46, 52], [96, 6], [150, 54], [238, 22]], 11, 2.5, st.wood);
    s += limb([[54, 66], [16, 120], [70, 160], [30, 240]], 10, 2.5, st.wood);
    s += limb([[128, 122], [150, 152], [146, 176], [182, 204]], 6, 2, st.wood);
    s += limb([[168, 36], [184, 60], [206, 62], [216, 82]], 4.500, 1.500, st.wood);
    s += limb([[40, 166], [62, 186], [80, 180], [96, 196]], 4.500, 1.500, st.wood);
    for (const [x, y, l, a] of [[108, 98, 34, 55], [190, 30, 32, -40], [214, 34, 26, 35], [40, 198, 32, 150], [56, 152, 28, 20], [160, 184, 28, 130], [146, 128, 30, -20], [84, 40, 30, -75]]) s += leaf(x, y, l, a, st);
    for (const [x, y, r, a] of [[242, 20, 9, 70], [28, 250, 9, 190], [188, 212, 8, 130], [218, 90, 8, 160], [102, 200, 8, 110], [232, 40, 6, 110], [18, 222, 6, 220]]) s += bud(x, y, r, a, st);
    for (const [x, y, r] of [[58, 50, 34], [146, 128, 29], [150, 42, 25], [36, 140, 26], [206, 26, 18], [114, 78, 18], [40, 222, 19], [176, 196, 21], [90, 190, 15], [210, 74, 14], [6, 84, 20], [96, 130, 13]]) s += bloom(x, y, r, st);
    for (const [x, y, a] of [[120, 232, 30], [262, 86, -50], [66, 262, 80]]) s += `<path transform="translate(${x} ${y}) rotate(${a}) scale(11)" d="${PETAL[st.petal]}" fill="${st.fill}" opacity=".8"/>`; // cánh rơi
    return s;
}
// Góc đối diện: một nhánh nhỏ hơn, vẽ như góc trên rồi xoay nửa vòng.
function sprig(st) {
    seed = 29; let s = '';
    s += limb([[-12, 30], [56, 22], [70, 82], [134, 86]], 15, 3, st.wood);
    s += limb([[36, 34], [20, 80], [52, 108], [34, 162]], 7, 2, st.wood);
    s += limb([[62, 50], [96, 20], [130, 42], [176, 22]], 6, 1.800, st.wood);
    for (const [x, y, l, a] of [[94, 82, 28, 50], [140, 32, 26, -30], [38, 128, 26, 160], [116, 84, 24, -25]]) s += leaf(x, y, l, a, st);
    for (const [x, y, r, a] of [[180, 20, 8, 80], [34, 168, 8, 180], [142, 90, 7, 100]]) s += bud(x, y, r, a, st);
    for (const [x, y, r] of [[46, 34, 27], [108, 78, 21], [130, 38, 16], [40, 104, 17], [70, 68, 12], [6, 60, 15]]) s += bloom(x, y, r, st);
    return doc(280, 280, `<g transform="rotate(180 140 140)">${s}</g>`);
}
const DAO = { petal: 'dao', wood: '#6b3323', fill: '#f4718f', edge: '#d3355e', vein: '#c22552', nhi: '#a81440', dot: '#ffd45a', dai: '#7b2f1c', leaf: '#5c9a46', gan: '#c9e6a8' };
const MAI = { petal: 'mai', wood: '#f2c768', fill: '#ffdc6a', edge: '#fff0bd', vein: '#c77a10', nhi: '#a8420a', dot: '#b81d12', dai: '#d69a2c', leaf: '#e9b14a', gan: '#a8321a' };

// ---------- hoa giữa ----------
function medallion(color, opacity) { // mặt trống đồng giản lược: sao mười hai cánh, vòng răng cưa, chim lạc bay
    const S = 440, c = S / 2, ring = (r, w) => `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
    const at = (r, a) => `${f(c + r * Math.cos(a))} ${f(c + r * Math.sin(a))}`;
    let star = '', saw = '', birds = '', dots = '';
    for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12 - Math.PI / 2; star += (k ? 'L' : 'M') + at(k % 2 ? 30 : 78, a); }
    for (let k = 0; k < 48; k++) { const a = k * Math.PI / 24; saw += `M${at(178, a)}L${at(196, a + Math.PI / 48)}L${at(178, a + Math.PI / 24)}Z`; }
    for (let k = 0; k < 6; k++) birds += `<g transform="rotate(${k * 60} ${c} ${c}) translate(${c} ${c - 138})"><path d="M-34 4C-18-2-6-4 6-1L34-9L20 0L40 2L16 7C8 14-6 14-14 7L-40 14L-28 6Z"/><path d="M-6-2C-8-20 2-30 16-33C8-22 10-12 14-3Z"/><circle cx="22" cy="-3" r="2" fill="#0000"/></g>`;
    for (let k = 0; k < 36; k++) { const a = k * Math.PI / 18; dots += `<circle cx="${f(c + 97 * Math.cos(a))}" cy="${f(c + 97 * Math.sin(a))}" r="3.800"/>`; }
    return doc(S, S, `<g opacity="${opacity}" fill="${color}"><path d="${star}Z"/><path d="${saw}"/>${birds}${dots}${ring(86, 5)}${ring(108, 4)}${ring(170, 4)}${ring(204, 6)}${ring(214, 2)}</g>`);
}

// ---------- viền chín mảnh (cắt 120 trên ảnh 360) ----------
function frame(band, mid, corner) {
    const S = 360, B = 120;
    const side = `<g id="canh">${mid}</g>`; // vẽ cho cạnh trên, ba cạnh kia xoay theo
    let s = `<defs>${GOLD}${side}<mask id="vanh"><rect width="${S}" height="${S}" fill="#fff"/><rect x="${B}" y="${B}" width="${S - 2 * B}" height="${S - 2 * B}" fill="#000"/></mask></defs><g mask="url(#vanh)">${band(S, B)}`;
    for (let k = 0; k < 4; k++) s += `<use href="#canh" transform="rotate(${k * 90} 180 180)"/>`;
    for (const [x, y] of [[0, 0], [S - B, 0], [0, S - B], [S - B, S - B]]) s += `<g transform="translate(${x} ${y})">${corner(B)}</g>`;
    return doc(S, S, s + '</g>');
}
// Chiếu điều: cạp vàng, hồi văn đỏ lặp mỗi 60 điểm, bốn góc hoa mai tám cánh.
const dieuVien = frame(
    (S, B) => `<rect width="${S}" height="${S}" fill="url(#kim)"/>${[[5, '#8e0f10', 10], [B - 9, '#8e0f10', 12], [B - 22, '#fff3c8', 5]].map(([q, c, w]) => `<rect x="${q}" y="${q}" width="${S - 2 * q}" height="${S - 2 * q}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}`,
    [120, 180].map(x => `<path d="M${x} 84H${x + 48}V30H${x + 12}V66H${x + 30}V48" fill="none" stroke="#a8150f" stroke-width="10" stroke-linejoin="miter"/>`).join(''),
    B => `<rect x="8" y="8" width="${B - 16}" height="${B - 16}" rx="10" fill="#a8150f" stroke="#fff0b8" stroke-width="6"/>${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path transform="translate(${B / 2} ${B / 2}) rotate(${a}) scale(${a % 90 ? 28 : 42})" d="${PETAL.mai}" fill="url(#kim)"/>`).join('')}<circle cx="${B / 2}" cy="${B / 2}" r="13" fill="#a8150f"/><circle cx="${B / 2}" cy="${B / 2}" r="6" fill="#ffe9a8"/>`);
// Hoa đào: viền sơn son, hai chỉ vàng, hoa vàng nhỏ chạy giữa.
const daoVien = frame(
    (S, B) => `<rect width="${S}" height="${S}" fill="#b81c24"/>${[[10, '#ffdc8a', 9], [B - 12, '#ffdc8a', 9], [B - 2, '#7d0d14', 5]].map(([q, c, w]) => `<rect x="${q}" y="${q}" width="${S - 2 * q}" height="${S - 2 * q}" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('')}`,
    [150, 210].map(x => `${[0, 72, 144, 216, 288].map(a => `<path transform="translate(${x} 59) rotate(${a}) scale(23)" d="${PETAL.dao}" fill="#ffe2a0"/>`).join('')}<circle cx="${x}" cy="59" r="7" fill="#b81c24"/><path d="M${x + 22} 59l8-8l8 8l-8 8Z" fill="#ffdc8a"/>`).join(''),
    B => `<rect x="10" y="10" width="${B - 20}" height="${B - 20}" rx="14" fill="#8f1019" stroke="#ffdc8a" stroke-width="8"/>${[0, 72, 144, 216, 288].map(a => `<path transform="translate(${B / 2} ${B / 2}) rotate(${a}) scale(40)" d="${PETAL.dao}" fill="#ffd3dd" stroke="#fff" stroke-width=".04"/>`).join('')}<circle cx="${B / 2}" cy="${B / 2}" r="11" fill="#ffc94d"/>`);

// ---------- nền lặp ----------
function dieuNen() { // chiếu cói nhuộm điều: sợi ngang, đường dệt dọc
    seed = 3; let s = '<rect width="96" height="96" fill="#c4221c"/>';
    for (let y = 0; y < 96; y += 4) s += `<rect y="${y}" width="96" height="2" fill="${rnd() > .5 ? '#d02f23' : '#cb2a20'}"/><rect y="${y + 3}" width="96" height="1" fill="#a9130f" opacity="${f(.3 + rnd() * .35)}"/>`;
    for (let x = 0; x < 96; x += 24) s += `<rect x="${x}" width="2" height="96" fill="#9d0f0d" opacity=".28"/>`;
    return doc(96, 96, s);
}
function daoNen() { // lụa hồng phấn, hoa chìm thật nhạt
    let s = '<rect width="128" height="128" fill="#fde0d6"/>';
    for (let k = 0; k < 128; k += 4) s += `<rect x="${k}" width="1" height="128" fill="#fff" opacity=".22"/><rect y="${k + 2}" width="128" height="1" fill="#f3bfb4" opacity=".2"/>`;
    for (const [x, y] of [[32, 32], [96, 96]]) s += [0, 72, 144, 216, 288].map(a => `<path transform="translate(${x} ${y}) rotate(${a}) scale(15)" d="${PETAL.dao}" fill="#f29a9a" opacity=".2"/>`).join('');
    return doc(128, 128, s);
}

const jobs = [
    ['ban-dieu', dieuNen(), .82], ['ban-dieu-vien', dieuVien, .86], ['ban-dieu-tam', medallion('#ffd678', .3), .62], ['ban-dieu-goc-tren', doc(280, 280, spray(MAI)), .84], ['ban-dieu-goc-duoi', sprig(MAI), .84],
    ['ban-dao', daoNen(), .84], ['ban-dao-vien', daoVien, .86], ['ban-dao-tam', medallion('#cf3550', .13), .62], ['ban-dao-goc-tren', doc(280, 280, spray(DAO)), .84], ['ban-dao-goc-duoi', sprig(DAO), .84]
];
(async () => {
    const browser = await chromium.launch(), page = await browser.newPage();
    for (const [name, svg, quality] of jobs) {
        const url = await page.evaluate(async ([svg, quality]) => {
            const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
            const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0);
            return c.toDataURL('image/webp', quality);
        }, [svg, quality]);
        const data = Buffer.from(url.split(',')[1], 'base64'); fs.writeFileSync(path.join(out, name + '.webp'), data); console.log(name, (data.length / 1024).toFixed(1), 'KB');
    }
    await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
