// Gọi thoại: trạm chuyển tiếp (TURN) lấy từ cauHinh/turn, hỏng ở đâu cũng vẫn gọi thẳng được.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'bai-thoai.js'), 'utf8') + '\nthis.BaiThoai = BaiThoai;';
const URL_OK = 'https://lixi.metered.live/api/v1/turn/credentials?apiKey=abc_123-x';
const RELAYS = [{ urls: 'stun:stun.relay.metered.ca:80' }, { urls: 'turn:a.relay.metered.ca:80', username: 'u', credential: 'c' }, { urls: 'turns:a.relay.metered.ca:443?transport=tcp', username: 'u', credential: 'c' }];
const tick = () => new Promise(r => setTimeout(r, 0));

async function run({ config = { url: URL_OK }, rest, fetch: answer, permit, slow } = {}) {
    const made = [], fetched = [], voices = [], tracks = [], sent = [], timers = new Set(); let mail;
    const track = { stopped: false, stop() { this.stopped = true; } }; tracks.push(track);
    class PC {
        constructor(options) { made.push(options.iceServers); this.iceGatheringState = slow ? 'gathering' : 'complete'; this.signalingState = 'stable'; if (slow) setTimeout(() => this.onicecandidate?.({ candidate: { type: 'relay' } }), 5); }
        addTrack() {} close() {} async createOffer() { return {}; } async setLocalDescription() { this.localDescription = { sdp: 's' }; }
    }
    const box = { child: () => ({ on: (_e, f) => { mail = f; }, off() {}, set: async v => { sent.push(v); }, remove: async () => {} }) };
    const context = {
        console, Promise, AbortController, setTimeout: (f, ms, ...a) => slow && ms === 4000 && !a.length ? 0 : setTimeout(f, Math.min(ms, 20), ...a), clearTimeout,
        setInterval: f => { timers.add(f); return f; }, clearInterval: f => timers.delete(f),
        RTCPeerConnection: PC, window: {}, document: { body: { appendChild: x => x }, createElement: () => ({}) },
        navigator: { mediaDevices: { getUserMedia: async () => { if (permit) await permit; return { getTracks: () => tracks, getAudioTracks: () => tracks }; } } },
        App: { showToast() {} },
        RoomService: { rest: rest || (async p => { assert.equal(p, 'cauHinh/turn'); return config; }) },
        fetch: async (u, o) => { fetched.push(u); assert.equal(o.credentials, 'omit'); return answer ? answer(u, o) : { ok: true, json: async () => RELAYS }; }
    };
    vm.createContext(context); vm.runInContext(code, context);
    const root = { querySelector: () => null, querySelectorAll: () => [] };
    const table = { seat: 0, data: { ghe: { 0: { n: 'A' }, 1: { n: 'B', v: 7 } } }, mail: () => box, voice: async v => { voices.push(v); } };
    context.BaiThoai.attach(table, { root, matOf: () => null });
    return { context, made, fetched, voices, sent, track, table };
}
const turnOn = async t => { let click; t.context.BaiThoai.open({ addEventListener: (_e, f) => { click = f; }, dataset: {}, hidden: true, isConnected: false }, t.table); click({ target: { closest: () => ({ dataset: { th: 'vao' } }) }, stopPropagation() {} }); for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 3)); };

(async () => {
    let t = await run();
    await tick(); assert.equal(t.fetched.length, 0, 'chưa bật micro thì không gọi Metered');
    await turnOn(t);
    assert.deepEqual(t.fetched, [URL_OK]);
    const servers = t.made[0];
    assert.equal(servers.filter(s => s.username).length, 2, 'có đủ trạm chuyển tiếp');
    assert.equal(servers.length, 3, 'một mục STUN của trang cộng hai TURN, bỏ STUN thừa');
    t.context.BaiThoai.stop();

    for (const [name, options] of [
        ['chưa cấu hình', { config: null }],
        ['đọc cấu hình lỗi', { rest: async () => { throw new Error('rest-401'); } }],
        ['địa chỉ lạ', { config: { url: 'https://example.com/api/v1/turn/credentials?apiKey=a' } }],
        ['Metered từ chối', { fetch: async () => ({ ok: false, json: async () => ({ error: 'Invalid API Key' }) }) }],
        ['mất mạng', { fetch: async () => { throw new TypeError('network'); } }],
        ['treo', { rest: () => new Promise(() => {}) }]
    ]) {
        t = await run(options); await turnOn(t);
        assert.equal(t.made.length, 1, name + ': vẫn gọi');
        assert.equal(t.made[0].length, 1, name + ': chỉ còn STUN');
        t.context.BaiThoai.stop();
    }

    // Trạm chuyển tiếp làm trình duyệt gom đường rất lâu: có đường qua trạm là gửi lời hẹn, không đợi hết 4 giây.
    t = await run({ slow: true }); await turnOn(t); assert.equal(t.sent.length, 1, 'đã gửi lời hẹn'); t.context.BaiThoai.stop();

    // Rời bàn trong lúc đang xin quyền micro thì không được bật micro sau đó.
    let allow; t = await run({ permit: new Promise(r => { allow = r; }) });
    await turnOn(t); t.context.BaiThoai.stop(); allow(); for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 3));
    assert.equal(t.track.stopped, true, 'micro phải tắt'); assert.deepEqual(t.voices, []); assert.equal(t.context.BaiThoai.on, false);
    console.log('thoai: ok');
})().catch(error => { console.error(error); process.exit(1); });
