// One worker per active editing session. Only the pinned library and model
// are fetched. Never include user data in URLs, request bodies or storage.
const vendor = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'node_modules/@mediapipe/tasks-vision/' : 'vendor/vision-1.5.0/';

async function asset(url, integrity) {
    const response = await fetch(url, {
        integrity, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'force-cache'
    });
    if (!response.ok) throw new Error('asset');
    return response;
}

async function prepare() {
    importScripts(vendor + 'vision_bundle.js');
    const [binary, weights] = await Promise.all([
        asset('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.wasm',
            'sha384-91ZwdQ513oxh14wrzNxsT6Sdy7K+AL5uw4wabSZTqM/UaRipfuujVW7j2XBjq1yi'),
        asset('art/models/selfie_segmenter.tflite?v=191ac952', 'sha256-GRrJUprlBu4L7vprLJRaFy2rnQfR6AKikKTkA4ImZYs=')
    ]);
    const wasm = URL.createObjectURL(await binary.blob());
    try {
        return await Vision.ImageSegmenter.createFromOptions({
            wasmLoaderPath: vendor + 'wasm/vision_wasm_internal.js', wasmBinaryPath: wasm
        }, {
            baseOptions: { modelAssetBuffer: new Uint8Array(await weights.arrayBuffer()), delegate: 'CPU' },
            runningMode: 'IMAGE', outputConfidenceMasks: true, outputCategoryMask: false
        });
    } finally { URL.revokeObjectURL(wasm); }
}

// The synchronous callback borrows the mask instead of copying a second
// float buffer. Only the small, owned alpha channel leaves the worker.
function sendMask(result) {
    const mask = result.confidenceMasks.at(-1);
    const values = mask.getAsFloat32Array();
    const alpha = new Uint8ClampedArray(values.length);
    let covered = 0;
    for (let i = 0; i < values.length; i++) {
        const a = Math.max(0, Math.min(1, (values[i] - .18) / .62));
        alpha[i] = 255 * a * a * (3 - 2 * a);
        if (a > .5) covered++;
    }
    if (covered < values.length * .012 || covered > values.length * .99) {
        self.postMessage({ error: 'subject' });
    } else {
        self.postMessage({ alpha, width: mask.width, height: mask.height }, [alpha.buffer]);
    }
}

let ready;
self.onmessage = async ({data}) => {
    try {
        const model = await (ready ||= prepare());
        model.segment(data, sendMask);
    } catch { self.postMessage({ error: 'unavailable' }); }
};
