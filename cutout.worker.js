// Một worker cho mỗi phiên ghép ảnh. Worker chỉ TẢI VỀ thư viện và hai mô hình đã ghim mã băm.
// Không bao giờ đưa dữ liệu của người dùng vào địa chỉ, nội dung yêu cầu hay bộ nhớ lâu dài.
const vendor = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'node_modules/@mediapipe/tasks-vision/' : 'vendor/vision-1.5.0/';
const files = [
    { name: 'wasm', size: 13793926, url: 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.wasm',
        hash: 'sha384-91ZwdQ513oxh14wrzNxsT6Sdy7K+AL5uw4wabSZTqM/UaRipfuujVW7j2XBjq1yi' },
    { name: 'face', size: 3758596, url: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
        hash: 'sha256-ZBhOIpsmMQe8K4BMZiXbE0H/K7cxh0sLzC/mVE4Lyf8=' },
    { name: 'hair', size: 16371837, url: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/1/selfie_multiclass_256x256.tflite',
        hash: 'sha256-xnSLElOpkGfvcffibKcQls1Em676jxAZAOojAWUH4OA=' }
];
const total = files.reduce((sum, file) => sum + file.size, 0);
let loaded = 0, shown = -1;

function progress(bytes) {
    loaded += bytes;
    const percent = Math.min(99, Math.floor(loaded / total * 100));
    if (percent > shown) { shown = percent; self.postMessage({ progress: percent }); }
}

async function asset({ url, hash, size }) {
    const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'force-cache' });
    if (!response.ok) throw new Error('asset');
    const bytes = new Uint8Array(size), reader = response.body.getReader();
    let at = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (at + value.length > size) throw new Error('asset size');
        bytes.set(value, at); at += value.length;
        progress(value.length);
    }
    const [kind, expected] = [hash.slice(0, 6), hash.slice(7)];
    const digest = new Uint8Array(await crypto.subtle.digest(kind === 'sha384' ? 'SHA-384' : 'SHA-256', bytes));
    if (btoa(String.fromCharCode(...digest)) !== expected) throw new Error('asset integrity');
    return bytes;
}

async function prepare() {
    importScripts(vendor + 'vision_bundle.js');
    const [binary, face, hair] = await Promise.all(files.map(asset));
    const wasm = URL.createObjectURL(new Blob([binary], { type: 'application/wasm' }));
    const fileset = { wasmLoaderPath: vendor + 'wasm/vision_wasm_internal.js', wasmBinaryPath: wasm };
    try {
        const landmarker = await Vision.FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetBuffer: face, delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 6,
            minFaceDetectionConfidence: .45, minFacePresenceConfidence: .45
        });
        const segmenter = await Vision.ImageSegmenter.createFromOptions(fileset, {
            baseOptions: { modelAssetBuffer: hair, delegate: 'CPU' },
            runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false
        });
        return { landmarker, segmenter };
    } finally { URL.revokeObjectURL(wasm); }
}

// Chỉ giữ các mốc cần để căn đầu: hai mắt, cằm, đỉnh trán, hai bên má.
function faces(models, picture) {
    const found = models.landmarker.detect(picture).faceLandmarks.map(points => {
        const at = (...ids) => ids.reduce((sum, id) => [sum[0] + points[id].x * picture.width / ids.length,
            sum[1] + points[id].y * picture.height / ids.length], [0, 0]);
        return { eyeA: at(33, 133), eyeB: at(263, 362), chin: at(152), top: at(10), left: at(234), right: at(454) };
    });
    return found.sort((a, b) => a.chin[0] - b.chin[0]);
}

const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function blurRows(from, width, radius) {
    const out = new Float32Array(from.length);
    for (let row = 0; row < from.length; row += width) {
        let sum = 0;
        for (let x = -radius; x < width; x++) {
            if (x + radius < width) sum += from[row + x + radius];
            if (x - radius > 0) sum -= from[row + x - radius - 1];
            if (x >= 0) out[row + x] = sum / (2 * radius + 1);
        }
    }
    return out;
}

// Ảnh vào đã được xoay thẳng, cằm nằm ở (chinX, chinY), một "đơn vị" dài unit điểm ảnh.
// Giữ tóc, da mặt, kính và đoạn cổ. Bỏ áo, nền và người đứng cạnh.
function head(models, picture, { chinX, chinY, unit }) {
    const { width, height } = picture, n = width * height;
    const alpha = new Uint8ClampedArray(n), skin = new Uint8ClampedArray(n), throat = new Uint8ClampedArray(n);
    models.segmenter.segment(picture, result => {
        const [, hair, body, face, , other] = result.confidenceMasks.map(mask => mask.getAsFloat32Array());
        const whole = new Float32Array(n);
        for (let i = 0; i < n; i++) whole[i] = hair[i] + body[i] + face[i];
        const soft = blurRows(whole, width, Math.round(unit * .13));
        for (let i = 0; i < n; i++) {
            const x = Math.abs(i % width - chinX) / unit, y = (Math.floor(i / width) - chinY) / unit;
            const neck = (1 - step(.6, .82, x)) * (1 - step(.9, 1.3, y));
            // Mép cổ được làm mềm để hòa vào phần cổ vẽ thêm; đường hàm và tóc giữ nguyên.
            const value = hair[i] * (1 - step(.7, 1.3, y)) + face[i] + body[i] * neck * step(.5, .97, soft[i]) + other[i] * (1 - step(-.35, .05, y)) * (1 - step(1, 1.4, x));
            throat[i] = 255 * step(.8, .97, body[i]) * (1 - step(.4, .55, x)) * step(-.3, -.1, y) * (1 - step(.7, .9, y));
            alpha[i] = 255 * step(.62, .98, value);
            skin[i] = 255 * step(.7, .95, face[i]);
        }
    });
    // Chỉ giữ mảng liền với khuôn mặt chính.
    const keep = new Uint8Array(n), queue = [];
    const seed = Math.round(chinY - .7 * unit) * width + Math.round(chinX);
    if (alpha[seed] < 60) return null;
    keep[seed] = 1; queue.push(seed);
    while (queue.length) {
        const i = queue.pop(), x = i % width;
        for (const j of [x ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
            if (j >= 0 && j < n && !keep[j] && alpha[j] > 24) { keep[j] = 1; queue.push(j); }
        }
    }
    for (let i = 0; i < n; i++) if (!keep[i]) alpha[i] = 0;
    return { alpha, skin, throat, width, height };
}

let ready;
self.onmessage = async ({ data }) => {
    try {
        const models = await (ready ||= prepare());
        if (data.kind === 'faces') return self.postMessage({ faces: faces(models, data.picture) });
        const result = head(models, data.picture, data.place);
        if (!result) return self.postMessage({ error: 'subject' });
        self.postMessage(result, [result.alpha.buffer, result.skin.buffer, result.throat.buffer]);
    } catch { self.postMessage({ error: 'unavailable' }); }
};
