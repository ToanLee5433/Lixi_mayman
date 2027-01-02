// Keep the production bundle limited to browser assets, including the font licences.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.firebase', 'spark-public');
const { KHO, vietLai, sanSang } = require('./kho-anh.cjs');
require('./tet-collection.cjs').verify();
const visionFiles = ['vision_bundle.js', 'wasm/vision_wasm_internal.js', 'LICENSE', 'NOTICE'];
const visionPrefix = 'vendor/vision-1.5.0/';
const vision = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision');
if (require(path.join(vision, 'package.json')).version !== '1.5.0') throw new Error('Check MediaPipe version');
const assets = [
    ...visionFiles.map(file => visionPrefix + file),
    'photo.js', 'photo.css', 'art/tet-collection.js', 'art/portrait.js', 'cutout.worker.js',
    ...['', 'nho/'].flatMap(folder => fs.readdirSync(path.join(root, 'art/anh', folder))
        .filter(name => /^[a-z-]+\.webp$/.test(name)).map(name => 'art/anh/' + folder + name)),
    'soi-vao.js', 'soi-core.js', 'soi-may.js', 'soi-tho.js', 'soi-lap.js', 'soi-ban.js', 'soi-giong-moc.js', 'soi-am.js', 'soi-san.js', 'soi.js', 'soi.css', 'art/giong/soi.mp3', 'hd-soi.js',
    'index.html', 'chen-core.js', 'chen-ban.js', 'chen.js', 'chen-canh.js', 'chen.css', 'mau.js', 'theme.css', 'style.css', 'cho.js', 'app.js', 'que.js', 'que.css', 'tet.js', 'xuong-chu.js', 'xuong-chu.css', 'fair.js', 'ai.js', 'studio.js', 'studio.css', 'budget.js', 'budget.css', 'am.js', 'xoay.js', 'vfx.js', 'dong.css', 'reveal.js', 'reveal.css', 'payout.js', 'payout.css', 'giong-co.js', 'giong.js', 'tu-lieu-tet.js', 'deloc-brain.js', 'deloc.js', 'deloc.css', 'troly-lenh.js', 'troly-chuyen.js', 'troly.js', 'troly-de.js', 'troly.css', 'art/3d/de-noi.bin', 'ai-may.js', 'hoi.js', 'hoi.css', 'lich-core.js', 'lich-boc.js', 'lich-boc.css', 'chu-net.js', 'chu-mau.js', 'chu-duong.js', 'chu-phong.js', 'chu-but.js', 'xin-chu.js', 'xin-chu.css', 'hoi-data.js', 'hoi-art.js', 'gop-core.js', 'gop-ban.js', 'gop.js', 'gop.css', 'choi-ban.js', 'chung.js', 'chay-core.js', 'chay-canh.js', 'chay-me.js', 'chay.js', 'chay.css', 'three.js', 'xuan-core.js', 'xuan-xam.js', 'xuan-to.js', 'xuan-canh.js', 'xuan-le-hoi.js', 'xuan-chua.js', 'xuan-chua-le.js', 'xuan-le-nghi.js', 'xuan-le-diem.js', 'xuan-le-nghi.css', 'xuan-hoi-canh.js', 'xuan-keo-so-do.js', 'xuan-keo-nha.js', 'xuan-keo-dao.js', 'xuan-den-thanh.js', 'xuan-den-bay.js', 'xuan.js', 'xuan.css', 'vedoan.js', 'vedoan-nao.js', 'huong-dan.js', 'huong-dan.css', 'hd-chen.js', 'hd-bai.js', 'hd-phao.js', 'hd-quan.js', 'hd-xuan.js', 'hd-chay.js', 'hd-vedoan.js', 'hd-gop.js', 'hd-le.js', 'tamsao.js', 'tamsao.css', 'thive.js', 'degia.js', 'vedoan.css', 'art/3d/chay.bin', 'art/ve/nao.bin', 'bai-core.js', 'bai-ban.js', 'bai.js', 'bai.css', 'bai-thoai.js', 'bai-giong.js', 'bai-giong-moc.js', 'phao-core.js', 'phao-ban.js', 'phao-canh.js', 'phao-giong.js', 'phao-giong-moc.js', 'phao.js', 'phao.css', 'so-loc.js', 'so-loc.css', 'khoe.js', 'gui.js', 'gui.css', 'giat.js', 'giat.css', 'cay.js', 'cay.css', 'giao-thua.js', 'giao-thua.css', 'firebase-client.js', 'tv.js', 'tv.css', 'hen-gio.js', 'hen-gio.css', 'phong-nhanh.js', 'phong-nhanh.css', 'giai.js', 'giai.css', 'quay.js', 'quay.css', 'cai.js', 'cai.css', 'sw.js', 'lui.js', 'moi.js', 'moi.css', 'an-core.js', 'an.js', 'an.css', 'rieng-tu.js', 'dem.js', 'so-lieu.js', 'so-lieu.css',    'music1.mp3', 'music2.mp3', 'music3.mp3',
    ...['cham', 'le', ...['hoi', 'dem', 'gay'].flatMap(ten => ['nhac-' + ten, 'nhac-' + ten + '-nhip'])].map(ten => 'art/am/' + ten + '.mp3'), 'art/am/NGUON.txt',
    // Tiếng nói: gói của từng vai và từng câu thu sẵn, chỉ tải khi trò cần tới (tools/giong).
    ...fs.readdirSync(path.join(root, 'art', 'giong')).filter(name => /^(?:bai|phao)-[a-z]+\.mp3$/.test(name)).map(name => 'art/giong/' + name),
    ...fs.readdirSync(path.join(root, 'art', 'giong', 'c')).filter(name => /^[0-9a-z]+\.mp3$/.test(name)).map(name => 'art/giong/c/' + name),
    ...fs.readdirSync(path.join(root, 'art', 'den-thanh')).filter(name => /^[a-z-]+\.webp$/.test(name)).map(name => 'art/den-thanh/' + name),
    // Mô hình Du xuân và chùa: lấy hết theo tên, thêm gói mới khỏi sợ quên ghi vào đây.
    ...fs.readdirSync(path.join(root, 'art', '3d')).filter(name => /^(?:duxuan|chua|den-thanh)[a-z0-9-]*\.bin$/.test(name)).map(name => 'art/3d/' + name),
    'art/mark.svg',
    '404.html', 'manifest.webmanifest', 'art/og.jpg', 'art/icon-180.png', 'art/icon-192.png', 'art/icon-512.png',
    ...fs.readdirSync(path.join(root, 'art', '2d', 'soi')).filter(name => /^[a-z0-9-]+\.webp$/.test(name)).map(name => 'art/2d/soi/' + name),
    ...fs.readdirSync(path.join(root, 'art', '3d')).filter(name => /^[a-z0-9-]+\.webp$/.test(name)).map(name => 'art/3d/' + name),
    ...fs.readdirSync(path.join(root, 'art', 'fonts'))
        .filter(name => /^(?:be-vietnam-pro|lora|dela-gothic-one|phudu|charm|thai-hieu)-[a-z0-9-]+\.woff2$|^LICENSE-(?:be-vietnam-pro|lora|dela-gothic-one|phudu|charm|thai-hieu)\.txt$/.test(name))
        .map(name => 'art/fonts/' + name)
];
// Hình mà người đã cài web được giữ sẵn trong máy (cai.js). Kèm đúng ?v= như trang đang gọi để khỏi tải hai lần.
const giuList = 'art/giu.json';
const danChieu = assets.filter(file => /\.(?:js|html|css)$/.test(file) && !file.startsWith(visionPrefix))
    .map(file => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
const version = name => (danChieu.match(new RegExp(name.replace(/\./g, '\\.') + '\\?v=[\\w.-]+')) || [name])[0];
const giu = assets.filter(file => /^art\/3d\/.+\.webp$/.test(file) && !/-(?:vua|lon)\.webp$/.test(file)).map(version);

// The photo worker verifies every download. Check its pinned hashes before shipping.
const worker = fs.readFileSync(path.join(root, 'cutout.worker.js'), 'utf8');
const wasm = fs.readFileSync(path.join(vision, 'wasm/vision_wasm_internal.wasm'));
const sri = (name, bytes) => name + '-' + crypto.createHash(name).update(bytes).digest('base64');
if (!worker.includes(sri('sha384', wasm)) || (worker.match(/hash: 'sha256-[\w+/]{43}='/g) || []).length !== 2 ||
    !worker.includes('/face_landmarker/float16/1/') || !worker.includes('/selfie_multiclass_256x256/float32/1/')) {
    throw new Error('Photo worker integrity check failed');
}

// Guard against accidentally adding a second Google key or calling remote AI.
// The existing Firebase web config is public. Rotate its fingerprint if it changes.
const firebaseKeyHash = 'a217a1d7561ac21f8aa3f06e79231d0c280702512b625c642c23a9d492073cd1';
for (const file of assets) {
    if (file.startsWith(visionPrefix) || !/\.(?:js|html|css|svg)$/.test(file)) continue;
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    if (file.endsWith('.js')) { if (['three.js', 'chay-canh.js', 'chay-me.js', 'xuan-canh.js', 'phao-canh.js', 'chen-canh.js', 'troly-de.js', 'xuan-chua.js', 'xuan-chua-le.js', 'xuan-hoi-canh.js', 'xuan-keo-so-do.js', 'xuan-keo-nha.js', 'xuan-keo-dao.js', 'xuan-le-nghi.js', 'xuan-le-diem.js', 'xuan-den-thanh.js', 'xuan-den-bay.js'].includes(file)) require('node:child_process').execFileSync(process.execPath, ['--input-type=module', '--check', '-'], { input: source }); else new vm.Script(source, { filename: file }); }
    const keys = source.match(/(?:AIza[\w-]{35}|AQ\.[\w.-]{20,})/g) || [];
    const allowed = file === 'firebase-client.js' && keys.length === 1 &&
        crypto.createHash('sha256').update(keys[0]).digest('hex') === firebaseKeyHash;
    if ((!allowed && (keys.length || file === 'firebase-client.js')) ||
        /-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:generativelanguage|firebasevertexai|aiplatform)\.googleapis\.com/i.test(source)) {
        throw new Error('Unexpected key or remote AI endpoint in ' + file);
    }
}
fs.mkdirSync(output, { recursive: true });
// Copies left by earlier builds. Anything else unexpected still stops the build.
const oldArt = ['spring', 'de-dau', 'photo', 'ink', 'packet', 'fortune', 'card', 'challenge', 'de', 'vong', 'cao', 'boc', 'dao', 'banh', 'phao', 'canh', 'hohang', 'chiso', 've'].map(name => 'art/' + name + '.svg');
const oldFruit = ['xoai', 'mangcau', 'thanhlong', 'buoi', 'dua', 'duahau'].map(name => 'art/3d/g-' + name + '.webp');
const oldMats = ['coi-hoa', 'coi-vien', 'coi', 'gach-vien', 'gach'].map(name => 'art/3d/ban-' + name + '.webp'); // mặt chiếu đã thay
for (const file of ['play.css', 'tet.css', 'art/models/selfie_segmenter.tflite', ...oldArt, ...oldFruit, ...oldMats]) {
    if (!assets.includes(file)) fs.rmSync(path.join(output, file), { force: true });
}
for (const file of fs.readdirSync(output, { recursive: true, withFileTypes: true })) {
    const relative = path.relative(output, path.join(file.parentPath, file.name)).split(path.sep).join('/');
    if (file.isSymbolicLink() || (!file.isDirectory() && ![...assets, giuList].includes(relative))) {
        throw new Error('Unexpected item in the generated Hosting folder: ' + relative);
    }
}
const total = files => files.reduce((n, file) => n + fs.statSync(path.join(output, file)).size, 0);
(async () => {
// firebase deploy chạy với --kho: hỏi kho hình trước, thiếu một tệp thì để hình ở Firebase như cũ.
let kho = false;
if (process.argv.includes('--kho')) {
    const loi = await sanSang(root, assets);
    kho = !loi.length;
    console.log(kho ? 'Kho hình đủ và đúng, trang lấy hình từ ' + KHO : 'KHO HÌNH CHƯA SẴN SÀNG, trang vẫn lấy hình từ Firebase:\n  ' + loi.join('\n  '));
}
for (const file of assets) {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const source = file.startsWith(visionPrefix) ? path.join(vision, file.slice(visionPrefix.length)) : path.join(root, file);
    if (kho && !file.startsWith(visionPrefix) && /\.(?:js|css)$|^index\.html$/.test(file)) fs.writeFileSync(destination, vietLai(file, fs.readFileSync(source, 'utf8')));
    else fs.copyFileSync(source, destination);
}
fs.writeFileSync(path.join(output, giuList), JSON.stringify(giu));
console.log('Prepared', assets.length, 'public files for Firebase Hosting.');
const musicBytes = total(assets.filter(file => /(?:^music\d|\/nhac-[\w-]+)\.mp3$/.test(file)));
const publicBytes = total(assets);
console.log('20 full cold downloads without compression (MB):', {
    excludingMusic: (20 * (publicBytes - musicBytes) / 1e6).toFixed(2),
    includingAllSongs: (20 * publicBytes / 1e6).toFixed(2)
});
})().catch(error => { console.error(error); process.exit(1); });