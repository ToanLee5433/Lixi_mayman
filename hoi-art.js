// Hình trong Hội xuân: ảnh đất sét đắp nổi ở art/3d (h-*.webp, dựng bằng tools/art3d) và biểu tượng 3D dùng chung với trang chủ (i-*.webp).
const HoiArt = (() => {
    const small = 'nai bau ga ca cua tom chuoi buoi phatthu cam hong mangcau dua dudu xoai sung thom duahau thanhlong neu banhchung lixi hoadao hoamai denlong de non nen noi la lon lua hatdua'.split(' ');
    const shared = 'batlac banquan loto dovui but phao nhip nguqua'.split(' ');
    const has = name => small.includes(name) || shared.includes(name);
    const src = name => 'art/3d/' + (shared.includes(name) ? 'i-' : 'h-') + name + '.webp' + (shared.includes(name) ? '' : '?v=tro1');
    const svg = (name, attributes = 'alt=""') => `<img class="hoi-art" src="${src(name)}" width="200" height="200" ${attributes}>`;
    // Để đặt trong một tranh SVG lớn hơn, khung 100 × 100
    const group = name => `<image href="${src(name)}" width="100" height="100"/>`;
    return { svg, group, has, src };
})();
