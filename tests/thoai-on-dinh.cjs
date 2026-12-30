// Gọi thoại lúc mạng chập chờn và bàn đông người.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'bai-thoai.js'), 'utf8') + '\nthis.BaiThoai = BaiThoai;';
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)); };

async function table({ seat = 0, ghe = { 0: { n: 'A' }, 1: { n: 'B', v: 7 } } } = {}) {
    let clock = 1e6, step = null, listen = null, heardAt = null; const pcs = [], sent = [], voices = [], held = new Set(), inbox = {};
    class PC {
        constructor() { pcs.push(this); this.iceGatheringState = 'complete'; this.signalingState = 'stable'; this.connectionState = 'new'; this.closed = false; }
        addTrack() {} close() { this.closed = true; } to(state) { this.connectionState = state; this.onconnectionstatechange?.(); }
        async createOffer() { return {}; } async createAnswer() { return {}; } async setLocalDescription() { this.localDescription = { sdp: 'sdp' + pcs.indexOf(this) }; }
        async setRemoteDescription() { if (this.closed) throw new Error('closed'); }
    }
    const path = p => ({
        on: (_e, f) => { listen = f; heardAt = p; }, off() {},
        set: async v => { sent.push([p, v]); },
        remove: async () => { const [to, from] = p.split('/'); if (from !== undefined && inbox[from]) { delete inbox[from]; listen?.({ val: () => ({ ...inbox }) }); } } // Firebase báo thay đổi ngay tại máy
    });
    const context = {
        console, Promise, AbortController, setTimeout, clearTimeout, Date: { now: () => clock },
        setInterval: f => { step = f; return 1; }, clearInterval: () => {},
        RTCPeerConnection: PC, window: {}, document: { body: { appendChild: x => x }, createElement: () => ({}) },
        navigator: { mediaDevices: { getUserMedia: async () => ({ getTracks: () => [], getAudioTracks: () => [] }) } },
        App: { showToast() {} },
        RoomService: { rest: async () => null, keep: (t, pausable) => { assert.ok(!pausable); held.add(t); }, drop: t => held.delete(t) }
    };
    vm.createContext(context); vm.runInContext(code, context);
    const root = { querySelector: () => null, querySelectorAll: () => [] };
    const ban = { seat, connected: true, data: { ghe }, mail: () => ({ child: path }), voice: async v => { voices.push(v); if (ban.data.ghe[ban.seat]) ban.data.ghe[ban.seat].v = v; } };
    context.BaiThoai.attach(ban, { root, matOf: () => null });
    let click; context.BaiThoai.open({ addEventListener: (_e, f) => { click = f; }, dataset: {}, hidden: true, isConnected: false }, ban);
    click({ target: { closest: () => ({ dataset: { th: 'vao' } }) }, stopPropagation() {} }); await settle();
    const tick = async (ms = 500) => { clock += ms; step(); await settle(); };
    const deliver = async offers => { Object.assign(inbox, offers); listen({ val: () => ({ ...inbox }) }); await settle(); };
    return { context, ban, pcs, sent, voices, held, tick, deliver, heard: () => heardAt };
}
const open = pcs => pcs.filter(p => !p.closed).length;

const cases = {
    async 'mạng chớp làm mất cờ micro trên bàn thì tự ghi lại'() {
        const t = await table(); assert.equal(t.voices.length, 1);
        await t.tick(); assert.equal(t.voices.length, 1, 'cờ còn thì không ghi thêm');
        t.ban.data.ghe[0] = { n: 'A', on: true }; await t.tick(4000); assert.deepEqual(t.voices, [t.voices[0], t.voices[0]]);
    },
    async 'ghế bạn chơi chớp vắng vài giây thì tiếng đang nối vẫn giữ'() {
        const t = await table(); t.pcs[0].to('connected');
        t.ban.data.ghe[1] = { n: 'B', v: 7, on: false }; await t.tick(); assert.equal(open(t.pcs), 1);
        t.ban.data.ghe[1] = { n: 'B', on: true }; await t.tick(3000); assert.equal(open(t.pcs), 1, 'mất cờ tạm thời');
        t.ban.data.ghe[1] = { n: 'B', v: 7, on: true }; await t.tick(20000); assert.equal(t.pcs.length, 1, 'không nối lại');
        t.ban.data.ghe[1] = { n: 'B', v: 7, on: false }; await t.tick(); await t.tick(11000); assert.equal(open(t.pcs), 0, 'vắng lâu thì bỏ');
    },
    async 'bạn chơi tắt micro thì bỏ ngay'() {
        const t = await table(); t.pcs[0].to('connected'); t.ban.data.ghe[1].v = 0; await t.tick(); assert.equal(open(t.pcs), 0);
    },
    async 'hỏng lần nào cũng được nối lại, không chỉ một lần'() {
        const t = await table();
        for (let lan = 1; lan <= 4; lan++) { t.pcs.at(-1).to('connected'); await t.tick(60000); t.pcs.at(-1).to('failed'); await t.tick(7000); assert.equal(t.pcs.length, lan + 1, 'lần ' + lan); }
    },
    async 'không nối được chút nào thì thử vài lần rồi thôi'() {
        const t = await table(); for (let i = 0; i < 40; i++) { t.pcs.at(-1).to('failed'); await t.tick(30000); } assert.equal(t.pcs.length, 4);
    },
    async 'đứt thoáng qua thì chờ, đứt lâu mới nối lại'() {
        const t = await table(); t.pcs[0].to('connected'); await t.tick(60000);
        t.pcs[0].to('disconnected'); await t.tick(); await t.tick(3000); assert.equal(t.pcs.length, 1); t.pcs[0].to('connected'); await t.tick(60000); assert.equal(t.pcs.length, 1);
        t.pcs[0].to('disconnected'); await t.tick(9000); await t.tick(7000); assert.equal(t.pcs.length, 2);
    },
    async 'nhiều lời mời tới cùng lúc: mỗi người đúng một đường, trả lời đủ'() {
        const ghe = { 0: { n: 'A', v: 7 }, 1: { n: 'B', v: 8 }, 2: { n: 'C', v: 9 }, 3: { n: 'D' } };
        const t = await table({ seat: 3, ghe }), me = t.voices[0];
        await t.deliver(Object.fromEntries([0, 1, 2].map(i => [i, { k: 'offer', a: ghe[i].v, b: me, s: 'moi' + i }])));
        assert.equal(t.pcs.length, 3); assert.equal(open(t.pcs), 3);
        assert.deepEqual(t.sent.map(([p, v]) => p + ' ' + v.k).sort(), ['0/3 answer', '1/3 answer', '2/3 answer']);
    },
    async 'đang nói thì không để tab ẩn ngắt kết nối, tắt thì nhả'() {
        const t = await table(); assert.equal(t.held.size, 1); t.context.BaiThoai.stop(); assert.equal(t.held.size, 0);
    },
    async 'ngồi lại sang ghế khác thì nghe hộp thư ghế mới'() {
        const t = await table(); assert.equal(t.heard(), '0'); t.ban.seat = 2; t.ban.data.ghe[2] = { n: 'A' }; await t.tick(4000); assert.equal(t.heard(), '2');
    }
};
(async () => {
    let failed = 0;
    for (const [name, run] of Object.entries(cases)) try { await run(); } catch (error) { failed++; console.error('HỎNG:', name, '-', error.message.split('\n')[0]); }
    console.log(failed ? `thoai-on-dinh: ${failed}/${Object.keys(cases).length} hỏng` : 'thoai-on-dinh: ok'); process.exit(failed ? 1 : 0);
})();
