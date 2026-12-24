// Keep the production bundle limited to browser assets, including the font licences.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.firebase', 'spark-public');
require('./tet-collection.cjs').verify();
const visionFiles = ['vision_bundle.js', 'wasm/vision_wasm_internal.js', 'LICENSE', 'NOTICE'];
const visionPrefix = 'vendor/vision-1.5.0/';
const vision = path.join(root, 'node_modules', '@mediapipe', 'tasks-vision');
if (require(path.join(vision, 'package.json')).version !== '1.5.0') throw new Error('Check MediaPipe version');
const model = fs.readFileSync(path.join(root, 'art/models/selfie_segmenter.tflite'));
const modelHash = crypto.createHash('sha256').update(model).digest('hex');
if (modelHash !==
    '191ac9529ae506ee0beefa6b2c945a172dab9d07d1e802a290a4e4038226658b') {
    throw new Error('Unexpected Selfie Segmenter model');
}
const assets = [
    ...visionFiles.map(file => visionPrefix + file),
    'photo.js', 'photo.css', 'art/tet-collection.js', 'art/portrait.js', 'cutout.worker.js', 'art/models/selfie_segmenter.tflite',
    'index.html', 'theme.css', 'style.css', 'cho.js', 'app.js', 'tet.js', 'fair.js', 'ai.js', 'studio.js', 'studio.css', 'budget.js', 'budget.css', 'reveal.js', 'reveal.css', 'payout.js', 'payout.css', 'deloc-brain.js', 'deloc.js', 'deloc.css', 'hoi.js', 'hoi.css', 'hoi-data.js', 'hoi-art.js', 'firebase-client.js',
    'music1.mp3', 'music2.mp3', 'music3.mp3',
    'art/mark.svg', 'art/de-dau.svg',
    ...fs.readdirSync(path.join(root, 'art', '3d')).filter(name => /^[a-z0-9-]+\.webp$/.test(name)).map(name => 'art/3d/' + name),
    ...fs.readdirSync(path.join(root, 'art', 'fonts'))
        .filter(name => /^(?:be-vietnam-pro|lora|dela-gothic-one|phudu|charm)-[a-z0-9-]+\.woff2$|^LICENSE-(?:be-vietnam-pro|lora|dela-gothic-one|phudu|charm)\.txt$/.test(name))
        .map(name => 'art/fonts/' + name)
];
// Check the exact SRI and versioned URL used by the photo worker before shipping.
const worker = fs.readFileSync(path.join(root, 'cutout.worker.js'), 'utf8');
const wasm = fs.readFileSync(path.join(vision, 'wasm/vision_wasm_internal.wasm'));
const sri = (name, bytes) => name + '-' + crypto.createHash(name).update(bytes).digest('base64');
if (!worker.includes(sri('sha384', wasm)) || !worker.includes(sri('sha256', model)) ||
    !worker.includes('selfie_segmenter.tflite?v=' + modelHash.slice(0, 8))) {
    throw new Error('Photo worker integrity check failed');
}

// Guard against accidentally adding a second Google key or calling remote AI.
// The existing Firebase web config is public. Rotate its fingerprint if it changes.
const firebaseKeyHash = 'a217a1d7561ac21f8aa3f06e79231d0c280702512b625c642c23a9d492073cd1';
for (const file of assets) {
    if (file.startsWith(visionPrefix) || !/\.(?:js|html|css|svg)$/.test(file)) continue;
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    if (file.endsWith('.js')) new vm.Script(source, { filename: file });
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
const oldArt = ['spring', 'photo', 'ink', 'packet', 'fortune', 'card', 'challenge', 'de', 'vong', 'cao', 'boc', 'dao', 'banh', 'phao', 'canh', 'hohang', 'chiso', 've'].map(name => 'art/' + name + '.svg');
for (const file of ['play.css', 'tet.css', ...oldArt]) {
    if (!assets.includes(file)) fs.rmSync(path.join(output, file), { force: true });
}
for (const file of fs.readdirSync(output, { recursive: true, withFileTypes: true })) {
    const relative = path.relative(output, path.join(file.parentPath, file.name)).split(path.sep).join('/');
    if (file.isSymbolicLink() || (!file.isDirectory() && !assets.includes(relative))) {
        throw new Error('Unexpected item in the generated Hosting folder: ' + relative);
    }
}
for (const file of assets) {
    const destination = path.join(output, file);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const source = file.startsWith(visionPrefix) ? path.join(vision, file.slice(visionPrefix.length)) : path.join(root, file);
    fs.copyFileSync(source, destination);
}
console.log('Prepared', assets.length, 'public files for Firebase Hosting.');
const total = files => files.reduce((n, file) => n + fs.statSync(path.join(output, file)).size, 0);
const musicBytes = total(assets.filter(file => file.endsWith('.mp3')));
const publicBytes = total(assets);
console.log('20 full cold downloads without compression (MB):', {
    excludingMusic: (20 * (publicBytes - musicBytes) / 1e6).toFixed(2),
    includingAllSongs: (20 * publicBytes / 1e6).toFixed(2)
});
