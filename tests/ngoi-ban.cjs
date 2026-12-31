// Vào bàn chơi chung: chỉ báo hết ghế khi đọc lại đúng là hết; còn ghế mà máy chủ từ chối thì thử lại, rồi báo chưa nối được.
// Kèm: hai nơi cùng đăng nhập ẩn danh một lúc chỉ được tạo một tài khoản (hai tài khoản là khách bị từ chối mọi ghế).
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const doc = f => readFileSync(join(__dirname, '..', f), 'utf8');

const nguoi = i => ({ u: 'khac' + i, n: 'Người ' + i, on: true, t: Date.now(), at: Date.now() });
const day = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, nguoi(i)]));
/** ghe: người đang ngồi. chan(): true thì lần ghi ghế này bị từ chối. */
function may(ghe, chan) {
    const store = { tao: Date.now(), tro: 've', ghe };
    const doc = p => p.split('/').filter(Boolean).slice(2).reduce((o, k) => o?.[k], store);
    const ref = p => ({
        child: c => ref(p + '/' + c),
        get: async () => { const v = doc(p); return { val: () => v ?? null, exists: () => v != null }; },
        set: async v => { const m = /\/ghe\/(\d)$/.exec(p); if (!m) return; if (chan(store)) throw Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' }); store.ghe[m[1]] = v; },
        update: async () => {}, remove: async () => {}, on() {}, off() {},
        onDisconnect: () => ({ remove: async () => {}, update: async () => {}, cancel: async () => {} })
    });
    return { store, db: { ref: p => ref(p || ''), update: async () => {} } };
}
function nap(file, ten, db) {
    const context = {
        db, auth: { currentUser: { uid: 'toi' }, signInAnonymously: async () => {} }, Moi: { ngoi() {}, roi() {} }, App: { showToast() {} },
        RoomService: { connect: async () => {}, hold: async () => () => {} }, firebase: { database: { ServerValue: { TIMESTAMP: 0 } } },
        BaiCore: require('../bai-core.js'), ChenCore: require('../chen-core.js'), PhaoCore: require('../phao-core.js'),
        setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, crypto: globalThis.crypto, document: { addEventListener() {}, getElementById: () => null, querySelector: () => null }, window: {}
    };
    return vm.runInNewContext(doc(file) + '\n;' + ten, context);
}
const TRO = [
    ['choi-ban.js', 'ChoiBan', 8, (b) => b.vaoBan('ABCDEF', 've', 'An')],
    ['gop-ban.js', 'GopBan', 8, (b) => b.join('ABCDEF', 'An')],
    ['bai-ban.js', 'BaiBan', 6, (b) => b.join('ABCDEF', 'An')],
    ['chen-ban.js', 'ChenBan', 4, (b) => b.join('ABCDEF', 'An', 'ti')],
    ['phao-ban.js', 'PhaoBan', 6, (b) => b.join('ABCDEF', 'An', 'ti')]
];
async function ghe() {
    for (const [file, ten, so, vao] of TRO) {
        const thu = async (seats, chan) => { const m = may(seats, chan); try { await vao(nap(file, ten, m.db)); return { m }; } catch (error) { return { m, loi: error.message }; } };
        const ngoi = m => Object.values(m.store.ghe).filter(s => s.u === 'toi').length;
        let r = await thu({ 0: nguoi(0) }, () => true);
        assert.match(r.loi, /Chưa kết nối được với bàn/, file + ': còn ghế thì không được báo đầy');
        r = await thu(day(so), () => false);
        assert.match(r.loi, /đủ .* người|hết ghế/, file + ': hết ghế thật');
        let lan = 0; r = await thu({ 0: nguoi(0) }, () => ++lan <= so - 1); // cả lượt đầu bị từ chối
        assert.equal(r.loi, undefined, file + ': tự thử lại một lần'); assert.equal(ngoi(r.m), 1, file + ': đúng một ghế');
        const sat = day(so); delete sat[so - 1];
        r = await thu(sat, store => { store.ghe[so - 1] = nguoi(so - 1); return true; }); // người khác giành mất ghế cuối
        assert.match(r.loi, /đủ .* người|hết ghế/, file + ': mất ghế cuối thì báo đầy');
    }
}
async function dangNhap() {
    let taiKhoan = 0;
    const auth = { currentUser: null, useEmulator() {}, signInAnonymously() { const n = ++taiKhoan; return new Promise(r => setTimeout(() => { this.currentUser = { uid: 'u' + n }; r({ user: this.currentUser }); }, 5)); } };
    const db = { goOffline() {}, goOnline() {}, useEmulator() {} };
    const context = {
        location: { hostname: 'example.test' }, App: { initAuth: r => r() }, console, setTimeout, clearTimeout,
        document: { createElement: () => ({ remove() {} }), head: { append: s => queueMicrotask(() => s.onload()) }, querySelector: () => null, addEventListener() {} },
        firebase: { apps: [1], initializeApp() {}, database: () => db, auth: () => auth }
    };
    context.window = context; // trong trình duyệt window.db cũng là db
    await vm.runInNewContext(doc('firebase-client.js') + '\n;RoomService', context).connect();
    const window = context;
    const [a, b] = await Promise.all([window.auth.signInAnonymously(), window.auth.signInAnonymously()]);
    assert.equal(taiKhoan, 1, 'hai nơi cùng đăng nhập chỉ tạo một tài khoản'); assert.equal(a.user.uid, b.user.uid);
    await window.auth.signInAnonymously(); assert.equal(taiKhoan, 2, 'xong rồi thì lần sau hỏi lại máy chủ như cũ');
}
(async () => { await dangNhap(); await ghe(); console.log('Ngồi bàn: ok'); })().catch(error => { console.error(error); process.exit(1); });
