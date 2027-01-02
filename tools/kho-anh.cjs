// Hình, phông chữ và ba bài nhạc nền của trang đặt ở GitHub Pages của chính kho mã này (.github/workflows/kho-anh.yml),
// để mỗi khách mới chỉ lấy khoảng một phần ba dung lượng từ Firebase Hosting. Mã nguồn vẫn viết đường dẫn
// thường 'art/…'; lúc đóng gói mới viết lại. Hosting vẫn giữ đủ hình nên kho hỏng thì trang tự quay về (mau.js, sw.js).
const fs = require('node:fs');
const path = require('node:path');
const KHO = 'https://toanhang543303.me/Lixi_mayman/';
const trongKho = file => /^art\/(?:3d|anh|den-thanh)\/.+\.webp$|^art\/am\/[\w-]+\.mp3$|^art\/giong\/(?:c\/)?[\w-]+\.mp3$|^art\/3d\/(?:chay|de-noi|(?:duxuan|chua|den-thanh)[\w-]*)\.bin$|^art\/ve\/nao\.bin$|^art\/fonts\/.+\.woff2$|^music[123]\.mp3$/.test(file);

// Hình nền đầu trang và phông tiêu đề được tải trước để trang hiện nhanh, nên ở lại cùng tên miền.
const oLai = /art\/(?:3d\/nen(?:-\w+)?\.webp|fonts\/phudu-latin-900-)/;
const sang = (kho, text) => text.replace(/(^|[\s,"'(])(art\/(?:3d|anh)\/[^\s,"')]*)/g, (all, truoc, file) => oLai.test(file) ? all : truoc + kho + file);
function vietLai(file, text, kho = KHO) {
    if (file === 'sw.js') return thay(text, "const KHO_ANH = '';", `const KHO_ANH = '${kho}';`);
    if (file === 'index.html') {
        const goc = new URL(kho).origin;
        text = thay(text, '<html lang="vi">', `<html lang="vi" data-kho="${kho}">`);
        text = thay(text, '    <link rel="preload" ', `    <link rel="preconnect" href="${goc}">\n    <link rel="preconnect" href="${goc}" crossorigin>\n    <link rel="preload" `);
    }
    if (file.endsWith('.css')) {
        return text.replace(/url\("(art\/fonts\/[^"]+)"\) format\("woff2"\)/g, (all, font) => oLai.test(font) ? all : `url("${kho}${font}") format("woff2"),${all}`)
            .replace(/url\(art\/3d\/[^)]+\)/g, all => sang(kho, all));
    }
    if (file === 'index.html') text = text.replace(/<image (?:data-)?href="art\/[^"]*"/g, all => sang(kho, all));
    // Chỉ thẻ <img>. Hình vẽ lên canvas (new Image) vẫn gọi cùng tên miền để còn xuất được ảnh; đã có sw.js thì sw.js lấy từ kho.
    return text.replace(/\b(?:src|srcset)="[^"]*"/g, all => sang(kho, all));
}
function thay(text, cu, moi) {
    if (!text.includes(cu)) throw new Error('Không thấy chỗ cần viết lại: ' + cu.trim());
    return text.replace(cu, () => moi);
}

// Trước khi đưa lên: kho phải có đủ và đúng từng tệp, không thì cứ dùng hình trên Firebase.
async function sanSang(root, files, kho = KHO) {
    const cho = files.filter(trongKho), loi = [];
    const lam = async () => {
        for (let file; (file = cho.pop());) {
            try {
                const response = await fetch(kho + file, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
                // Chuyển hướng thì CSP chặn địa chỉ mới, dù ở đây tải theo vẫn được.
                if (!response.ok) throw new Error('mã ' + response.status + (response.headers.get('location') ? ', chuyển sang ' + response.headers.get('location') : ''));
                if (response.headers.get('access-control-allow-origin') !== '*') throw new Error('thiếu CORS');
                if (!Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync(path.join(root, file)))) throw new Error('khác bản trong mã nguồn');
            } catch (error) { loi.push(file + ': ' + error.message); if (loi.length > 4) cho.length = 0; }
        }
    };
    await Promise.all(Array.from({ length: 12 }, lam));
    return loi;
}
module.exports = { KHO, trongKho, vietLai, sanSang };
