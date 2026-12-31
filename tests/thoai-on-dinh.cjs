// Gọi thoại lúc mạng chập chờn và bàn đông người.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const code = fs.readFileSync(path.join(__dirname, '..', 'bai-thoai.js'), 'utf8') + '\nthis.BaiThoai = BaiThoai;';
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)); };

const FIXED = { urls: ['turn:r.example.com:3478'], username: 'f', credential: 'g' };
async function table({ seat = 0, ghe = { 0: { n: 'A' }, 1: { n: 'B', v: 7 } }, speak = true, config = { servers: [FIXED] } } = {}) {
    let clock = 1e6, step = null, listen = null, heardAt = null, allowed = true, asked = 0; const pcs = [], sent = [], voices = [], held = new Set(), inbox = {}, toasts = [], audios = [], taps = {}, micTracks = [], classes = new Set();
    class PC {
        constructor(options) { pcs.push(this); this.options = options; this.tracks = 0; this.iceGatheringState = 'complete'; this.signalingState = 'stable'; this.connectionState = 'new'; this.closed = false; }
        addTrack() { this.tracks++; } close() { this.closed = true; } to(state) { this.connectionState = state; this.onconnectionstatechange?.(); }
        async createOffer() { return {}; } async createAnswer() { return {}; } async setLocalDescription() { this.localDescription = { sdp: 'sdp' + pcs.indexOf(this) }; }
        async setRemoteDescription() { if (this.closed) throw new Error('closed'); }
        async getStats() { return new Map([['in', { type: 'inbound-rtp', kind: 'audio', packetsReceived: this.packets || 0 }]]); }
    }
    const path = p => ({
        on: (_e, f) => { listen = f; heardAt = p; }, off() { listen = null; heardAt = null; },
        set: async v => { sent.push([p, v]); },
        remove: async () => { const [to, from] = p.split('/'); if (from !== undefined && inbox[from]) { delete inbox[from]; listen?.({ val: () => ({ ...inbox }) }); } } // Firebase báo thay đổi ngay tại máy
    });
    const element = () => { const el = { muted: false, plays: 0, async play() { this.plays++; if (!allowed) throw new Error('NotAllowedError'); }, remove() {} }; audios.push(el); return el; };
    const context = {
        console, Promise, AbortController, setTimeout, clearTimeout, Date: { now: () => clock },
        setInterval: f => { step = f; return 1; }, clearInterval: () => { step = null; },
        RTCPeerConnection: PC, window: {}, document: { body: { appendChild: x => x }, createElement: element, addEventListener: (e, f) => { (taps[e] ||= []).push(f); } },
        navigator: { userAgent: 'test', mediaDevices: { getUserMedia: async () => { asked++; const track = { enabled: true, stopped: false, stop() { this.stopped = true; } }; micTracks.push(track); return { getTracks: () => [track], getAudioTracks: () => [track] }; } } },
        App: { showToast: text => toasts.push(text) }, BaiBan: { labels: list => list.map(([, n]) => n) },
        RoomService: { rest: async () => config, keep: (t, pausable) => { assert.ok(!pausable); held.add(t); }, drop: t => held.delete(t) }
    };
    vm.createContext(context); vm.runInContext(code, context);
    const attrs = {}, button = { classList: { toggle: (name, on) => { on ? classes.add(name) : classes.delete(name); } }, setAttribute: (k, v) => { attrs[k] = v; } };
    const root = { querySelector: q => q === '[data-b=thoai]' ? button : null, querySelectorAll: () => [] };
    const ban = { seat, connected: true, data: { ghe }, mail: () => ({ child: path }), voice: async v => { voices.push(v); if (ban.data.ghe[ban.seat]) ban.data.ghe[ban.seat].v = v; } };
    context.BaiThoai.attach(ban, { root, matOf: () => null });
    let click; const box = { addEventListener: (_e, f) => { click = f; }, dataset: {}, hidden: false, isConnected: true, innerHTML: '' };
    context.BaiThoai.open(box, ban);
    const press = async th => { click({ target: { closest: () => ({ dataset: { th } }) }, stopPropagation() {} }); await settle(); };
    if (speak) await press('vao'); else await settle();
    const tick = async (ms = 500) => { clock += ms; step?.(); await settle(); };
    const deliver = async offers => { Object.assign(inbox, offers); listen?.({ val: () => ({ ...inbox }) }); await settle(); };
    const tap = async () => { (taps.pointerup || []).forEach(f => f()); await settle(); };
    const offers = () => sent.filter(([, v]) => v.k === 'offer').map(([p, v]) => `${p} b=${v.b}`);
    return { context, ban, attrs, pcs, sent, voices, held, tick, deliver, press, tap, offers, toasts, audios, box, classes, micTracks, asked: () => asked, running: () => !!step, heard: () => heardAt, autoplay: v => { allowed = v; } };
}
const hear = async (t, from = 1, v = 7) => { await t.deliver({ [from]: { k: 'offer', a: v, b: 0, s: 'loi' + from + '-' + v + '-' + t.pcs.length } }); };
const receive = (t, i = t.pcs.length - 1) => { t.pcs[i].ontrack({ streams: [{ from: i }] }); };
const flow = async (t, i = t.pcs.length - 1) => { t.pcs[i].packets = (t.pcs[i].packets || 0) + 50; await t.tick(); };
const up = async (t, i = t.pcs.length - 1) => { receive(t, i); t.pcs[i].to('connected'); await flow(t, i); }; // thông đường và có tiếng thật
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
    async 'bạn chơi tắt micro: nối đường để họ nghe, thông rồi mới bỏ đường cũ'() {
        const t = await table(); t.pcs[0].to('connected'); t.ban.data.ghe[1].v = 0; await t.tick(); assert.equal(t.offers().at(-1), '1/0 b=0'); assert.equal(t.pcs[0].closed, false, 'họ còn đang nghe mình qua đường cũ');
        t.pcs[1].to('connected'); await t.tick(); await t.tick(2000); assert.equal(t.pcs[0].closed, true); assert.equal(open(t.pcs), 1);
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
    },
    async 'chưa bật micro mà có người nói: nghe được ngay, không hỏi quyền micro, chỉ đi qua trạm'() {
        const t = await table({ speak: false }); await hear(t);
        assert.equal(t.pcs.length, 1); assert.equal(t.pcs[0].options.iceTransportPolicy, 'relay', 'không lộ địa chỉ mạng của người chỉ nghe');
        assert.ok(t.pcs[0].options.iceServers.every(s => s.username), 'chỉ dùng trạm chuyển tiếp'); assert.equal(t.pcs[0].tracks, 0);
        assert.deepEqual(t.sent.map(([p, v]) => [p, v.k, v.a, v.b]), [['1/0', 'answer', 0, 7]]);
        assert.equal(t.asked(), 0); assert.deepEqual(t.voices, []); assert.equal(t.held.size, 0);
        receive(t); assert.equal(t.audios.length, 1); assert.equal(t.audios[0].plays, 1);
    },
    async 'không có trạm chuyển tiếp thì không tự nối'() {
        const t = await table({ speak: false, config: null }); await hear(t); assert.equal(t.pcs.length, 0); assert.equal(t.sent.length, 0);
    },
    async 'người nói gọi cả người chưa bật micro, dù ghế mình lớn hơn'() {
        const t = await table({ seat: 2, ghe: { 0: { n: 'A' }, 1: { n: 'B', v: 0 }, 2: { n: 'C' } } });
        assert.deepEqual(t.offers().sort(), ['0/2 b=0', '1/2 b=0']); assert.ok(t.sent.every(([, v]) => v.a === t.voices[0])); assert.ok(t.pcs.every(p => p.tracks === 1 && !p.options.iceTransportPolicy));
    },
    async 'người đang nghe bật micro thì người nói nối lại hai chiều'() {
        const t = await table({ ghe: { 0: { n: 'A' }, 1: { n: 'B' } } }); t.pcs[0].to('connected'); t.ban.data.ghe[1].v = 9; await t.tick();
        assert.equal(t.pcs[0].closed, false, 'người nghe chưa mất tiếng trong lúc nối'); assert.deepEqual(t.offers(), ['1/0 b=0', '1/0 b=9']);
        await up(t, 1); await t.tick(2000); assert.equal(t.pcs[0].closed, true); assert.equal(open(t.pcs), 1);
    },
    async 'đang nghe mà bật micro: đường cũ vẫn phát tới khi đường mới có tiếng'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); await t.press('vao');
        assert.equal(t.pcs.at(-1).tracks, 1); assert.equal(t.offers().at(-1), '1/0 b=7'); assert.equal(t.pcs[0].closed, false, 'chưa được bỏ đường cũ');
        assert.match(t.box.innerHTML, /Đang nối mic, tiếng có thể ngắt vài giây/);
        receive(t, 1); t.pcs[1].to('connected'); await t.tick(3000); assert.equal(t.pcs[0].closed, false, 'đường mới chưa có tiếng thì vẫn nghe đường cũ');
        assert.equal(t.audios.length, 1); assert.equal(t.audios[0].srcObject.from, 0);
        await flow(t, 1); assert.equal(t.audios.length, 1, 'dùng lại khung tiếng đã được phép phát, không chồng hai giọng'); assert.equal(t.audios[0].srcObject.from, 1);
        await t.tick(2000); assert.equal(t.pcs[0].closed, true); assert.equal(open(t.pcs), 1); assert.doesNotMatch(t.box.innerHTML, /có thể ngắt/);
    },
    async 'đang nghe mà bật micro, đường chỉ nghe chưa thông thì làm lại luôn'() {
        const t = await table({ speak: false }); await hear(t); await t.press('vao'); assert.equal(t.pcs[0].closed, true); assert.equal(open(t.pcs), 1);
    },
    async 'lời mời hai chiều tới trước khi kịp thấy cờ micro: vẫn giữ đường cho người nghe'() {
        const t = await table({ seat: 1, ghe: { 0: { n: 'A' }, 1: { n: 'B' } } }); t.pcs[0].to('connected'); await t.tick();
        t.ban.data.ghe[0].v = 9; await t.deliver({ 0: { k: 'offer', a: 9, b: t.voices[0], s: 'moi' } }); assert.equal(t.pcs.length, 2); assert.equal(t.pcs[0].closed, false);
    },
    async 'rời mic vẫn nghe: tiếng bạn chơi không đứt trong lúc đổi đường'() {
        const t = await table(); await up(t, 0); await t.press('roi');
        assert.equal(t.micTracks[0].stopped, true); assert.equal(t.voices.at(-1), 0); assert.equal(t.pcs[0].closed, false);
        await hear(t); await up(t, 1); await t.tick(2000); assert.equal(t.pcs[0].closed, true); assert.equal(open(t.pcs), 1); assert.equal(t.audios.length, 1); assert.equal(t.audios[0].srcObject.from, 1);
    },
    async 'người nói tắt micro thì bỏ cả đường đang giữ tạm'() {
        const t = await table(); await up(t, 0); await t.press('roi'); t.ban.data.ghe[1].v = 0; await t.tick(); assert.equal(open(t.pcs), 0);
    },
    async 'rời bàn lúc đang đổi đường thì đóng hết'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); await t.press('vao'); t.ban.onGone(); assert.equal(open(t.pcs), 0);
    },
    async 'bấm Thôi nói thì tắt micro nhưng vẫn nghe được'() {
        const t = await table(); await t.press('roi');
        assert.equal(t.voices.at(-1), 0); assert.equal(t.micTracks[0].stopped, true); assert.equal(t.held.size, 0); assert.equal(open(t.pcs), 0); assert.equal(t.running(), true);
        await t.tick(); await hear(t); assert.equal(open(t.pcs), 1); assert.equal(t.sent.at(-1)[1].k, 'answer');
    },
    async 'người nói tắt micro thì người nghe đóng đường, bật lại thì nghe tiếp'() {
        const t = await table({ speak: false }); await hear(t); t.ban.data.ghe[1].v = 0; await t.tick(); assert.equal(open(t.pcs), 0);
        t.ban.data.ghe[1].v = 8; await hear(t, 1, 8); await t.tick(); assert.equal(open(t.pcs), 1);
    },
    async 'rời bàn thì ngừng nghe hẳn'() {
        const t = await table({ speak: false }); await hear(t); t.ban.onGone();
        assert.equal(open(t.pcs), 0); assert.equal(t.running(), false); assert.equal(t.heard(), null); await hear(t); assert.equal(t.pcs.length, 1);
    },
    async 'trình duyệt chặn tự phát tiếng: chạm vào màn hình là nghe'() {
        const t = await table({ speak: false }); t.autoplay(false); await hear(t); receive(t); await settle(); t.pcs[0].to('connected');
        assert.equal(t.toasts.length, 1); assert.match(t.toasts[0], /B đang nói.*Chạm/);
        t.autoplay(true); await t.tap(); assert.equal(t.audios[0].plays, 2); await t.tap(); assert.equal(t.audios[0].plays, 2, 'nghe được rồi thì thôi');
    },
    async 'người chưa bật micro được báo ai đang nói, một lần thôi'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); t.pcs[0].to('disconnected'); t.pcs[0].to('connected'); await flow(t);
        assert.equal(t.toasts.length, 1); assert.match(t.toasts[0], /B đang nói, bạn nghe được/);
        await t.tick(); assert.ok(t.classes.has('co-tieng'), 'nút micro nhấp nháy'); assert.match(t.box.innerHTML, /Đang nói, bạn nghe được/);
        await t.press('vao'); await t.tick(); assert.ok(!t.classes.has('co-tieng'));
    },
    async 'người nói thấy ai đang nghe, ai chưa'() {
        const t = await table({ ghe: { 0: { n: 'A' }, 1: { n: 'B' }, 2: { n: 'C' } } });
        t.pcs[0].to('connected'); await t.tick(); assert.match(t.box.innerHTML, /<b>B<\/b><span[^>]*>Đang nghe bạn/); assert.match(t.box.innerHTML, /<b>C<\/b><span[^>]*>Đang nối/);
        t.pcs[1].to('failed'); await t.tick(); assert.match(t.box.innerHTML, /<b>C<\/b><span[^>]*>Chưa nghe được bạn/);
    },
    async 'tắt tiếng bàn thì không nghe nữa, mở lại là nghe ngay'() {
        const t = await table({ speak: false }); await hear(t); receive(t); await t.tick(); await t.press('im'); assert.equal(t.audios[0].muted, true);
        t.ban.data.ghe[2] = { n: 'C', v: 5 }; await hear(t, 2, 5); receive(t); assert.equal(t.audios[1].muted, true);
        await t.press('im'); assert.ok(t.audios.every(a => !a.muted)); assert.equal(t.pcs.length, 2, 'không phải nối lại');
    },
    async 'khung không có chỗ đóng nào khác thì có nút đóng'() {
        const t = await table({ speak: false }); await t.tick(); assert.doesNotMatch(t.box.innerHTML, /data-th="dong"/);
        t.box.dataset.dong = '1'; await t.tick(); assert.match(t.box.innerHTML, /data-th="dong"/); await t.press('dong'); assert.equal(t.box.hidden, true);
    },
    async 'chưa nhận được gói tiếng nào thì chưa báo là đang nói'() {
        const t = await table({ speak: false }); await t.tick(); assert.match(t.box.innerHTML, /<b>B<\/b><span[^>]*>Đang nối/);
        await hear(t); receive(t); t.pcs[0].to('connected'); await t.tick(); assert.equal(t.toasts.length, 0); assert.doesNotMatch(t.box.innerHTML, /Đang nói/);
        await flow(t); assert.match(t.box.innerHTML, /Đang nói, bạn nghe được/); assert.equal(t.toasts.length, 1);
    },
    async 'đang nói mà chưa nhận được tiếng bên kia thì chưa ghi là nghe được'() {
        const t = await table(); receive(t, 0); t.pcs[0].to('connected'); await t.tick(); assert.doesNotMatch(t.box.innerHTML, /Nghe và nói được/); await flow(t); assert.match(t.box.innerHTML, /Nghe và nói được/);
    },
    async 'chờ lâu không có tiếng: báo người nghe, có nút thử nối lại'() {
        const t = await table({ speak: false }); await hear(t); t.pcs[0].to('connected'); await t.tick(); await t.tick(3000); assert.doesNotMatch(t.box.innerHTML, /data-th="lai"/);
        await t.tick(6000); assert.match(t.box.innerHTML, /Chưa nhận được tiếng của B/); assert.match(t.box.innerHTML, /data-th="lai"/); assert.ok(t.classes.has('loi-tieng'));
        await t.tick(); assert.equal(t.toasts.length, 1); assert.match(t.toasts[0], /Chưa nhận được tiếng của B/);
        await t.press('lai'); const [to, v] = t.sent.at(-1); assert.equal(to, '1/0'); assert.deepEqual([v.k, v.a, v.b], ['answer', 0, 7]); assert.match(v.s, /^lai:/); assert.equal(t.pcs[0].closed, true);
        assert.doesNotMatch(t.box.innerHTML, /data-th="lai"/, 'đang thử lại');
        await hear(t); await up(t); assert.match(t.box.innerHTML, /Đang nói, bạn nghe được/); assert.ok(!t.classes.has('loi-tieng'));
    },
    async 'người nói được nhờ nối lại thì gọi lại, mỗi lời nhờ một lần'() {
        const t = await table({ ghe: { 0: { n: 'A' }, 1: { n: 'B' } } }); t.pcs[0].to('connected'); await t.tick();
        const nho = { 1: { k: 'answer', a: 0, b: t.voices[0], s: 'lai:5' } };
        await t.deliver({ ...nho }); assert.equal(t.pcs[0].closed, true); assert.deepEqual(t.offers(), ['1/0 b=0', '1/0 b=0']); assert.equal(open(t.pcs), 1);
        await t.deliver({ ...nho }); assert.equal(t.pcs.length, 2);
    },
    async 'hai người cùng nói, ghế nhỏ bấm thử lại thì tự gọi lại'() {
        const t = await table(); await t.tick(9000); await t.press('lai'); assert.deepEqual(t.offers(), ['1/0 b=7', '1/0 b=7']); assert.equal(open(t.pcs), 1);
    },
    async 'hai người cùng nói, ghế lớn bấm thử lại thì nhờ ghế nhỏ gọi'() {
        const t = await table({ seat: 1, ghe: { 0: { n: 'A', v: 7 }, 1: { n: 'B' } } }); await t.tick(); await t.tick(9000); await t.press('lai');
        const [to, v] = t.sent.at(-1); assert.equal(to, '0/1'); assert.deepEqual([v.k, v.a, v.b], ['answer', t.voices[0], 7]); assert.match(v.s, /^lai:/);
    },
    async 'bật micro xong thông cả bàn thì tự thu bảng, mở lại thì để yên'() {
        const t = await table(); await t.tick(); assert.equal(t.box.hidden, false); assert.ok(t.classes.has('dang-cho'), 'biểu tượng mic cho biết đang nối');
        await up(t, 0); await t.tick(); assert.equal(t.box.hidden, false, 'đợi một nhịp cho người ta kịp thấy đã thông'); await t.tick(1500); assert.equal(t.box.hidden, true); assert.equal(t.attrs['aria-expanded'], 'false'); assert.ok(t.classes.has('bat') && !t.classes.has('dang-cho'));
        t.context.BaiThoai.open(t.box, t.ban); t.box.hidden = false; await t.tick(); await t.tick(3000); assert.equal(t.box.hidden, false);
    },
    async 'chưa thông thì bảng vẫn mở'() {
        const t = await table({ ghe: { 0: { n: 'A' }, 1: { n: 'B' }, 2: { n: 'C' } } }); await up(t, 0); await t.tick(3000); assert.equal(t.box.hidden, false);
    },
    async 'tạm tắt mic hiện trên biểu tượng'() {
        const t = await table(); await up(t, 0); await t.press('tat'); assert.ok(t.classes.has('tam-tat') && !t.classes.has('bat')); await t.press('tat'); assert.ok(!t.classes.has('tam-tat') && t.classes.has('bat'));
    },
    async 'ba nút tắt nói rõ tắt cái gì'() {
        const t = await table(); await up(t, 0); assert.match(t.box.innerHTML, />Tạm tắt mic</); assert.match(t.box.innerHTML, />Rời mic, vẫn nghe</); assert.match(t.box.innerHTML, />Tắt loa bàn</);
        await t.press('tat'); await t.press('im'); assert.match(t.box.innerHTML, />Mở lại mic</); assert.match(t.box.innerHTML, />Mở loa bàn</);
    },
    async 'đường cũ đứt trước khi đường mới có tiếng thì gắn luôn tiếng đường mới'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); await t.press('vao'); receive(t, 1); t.pcs[0].to('failed'); await t.tick();
        assert.equal(t.audios.at(-1).srcObject.from, 1);
    },
    async 'vừa bật lại rời mic khi đường mới chưa có tiếng thì vẫn giữ đường đang nghe'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); await t.press('vao'); receive(t, 1); t.pcs[1].to('connected'); await t.press('roi');
        assert.equal(t.pcs[0].closed, false); assert.equal(t.pcs[1].closed, true); assert.equal(t.audios[0].srcObject.from, 0);
    },
    async 'đang xin quyền micro thì bảng không tự đóng'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0);
        let allow; t.context.navigator.mediaDevices.getUserMedia = () => new Promise(done => { allow = done; });
        await t.press('vao'); await t.tick(); await t.tick(3000); assert.equal(t.box.hidden, false); assert.equal(typeof allow, 'function');
    },
    async 'không gọi được tới ai thì biểu tượng mic báo lỗi chứ không quay mãi'() {
        const t = await table({ ghe: { 0: { n: 'A' }, 1: { n: 'B' } } }); t.pcs[0].to('failed'); await t.tick(); assert.ok(t.classes.has('loi-tieng') && !t.classes.has('dang-cho'));
    },
    async 'nối lại thì dùng lại khung tiếng đã được phép phát, rời bàn mới bỏ'() {
        const t = await table({ speak: false }); await hear(t); await up(t, 0); t.pcs[0].to('failed'); await hear(t); await up(t, 1);
        assert.equal(t.audios.length, 1, 'iPhone chặn khung tiếng mới tạo lúc không ai chạm'); assert.equal(t.audios[0].srcObject.from, 1);
        let removed = 0; t.audios[0].remove = () => { removed++; }; t.context.BaiThoai.stop(); assert.equal(removed, 1); assert.equal(t.audios[0].srcObject, null);
    },
    async 'ngồi chưa bật micro, đổi ghế thì nghe hộp thư ghế mới'() {
        const t = await table({ speak: false }); assert.equal(t.heard(), '0'); t.ban.seat = 2; t.ban.data.ghe[2] = { n: 'A' }; await t.tick(); assert.equal(t.heard(), '2');
    }
};
(async () => {
    let failed = 0;
    for (const [name, run] of Object.entries(cases)) try { await run(); } catch (error) { failed++; console.error('HỎNG:', name, '-', error.message.split('\n')[0]); }
    console.log(failed ? `thoai-on-dinh: ${failed}/${Object.keys(cases).length} hỏng` : 'thoai-on-dinh: ok'); process.exit(failed ? 1 : 0);
})();
