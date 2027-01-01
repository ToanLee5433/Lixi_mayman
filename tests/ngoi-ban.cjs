// Vào bàn chơi chung: chỉ báo hết ghế khi đọc lại đúng là hết; còn ghế mà máy chủ từ chối thì thử lại, rồi báo chưa nối được.
// Lần báo nối đầu tiên không ghi lại ghế (rời ngay không để ghế ma), rớt mạng thật mới ngồi lại, rời sát nhau vẫn dọn được bàn.
// Kèm: hai nơi cùng đăng nhập ẩn danh một lúc chỉ được tạo một tài khoản (hai tài khoản là khách bị từ chối mọi ghế).
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const doc = f => readFileSync(join(__dirname, '..', f), 'utf8');

const nguoi = i => ({ u: 'khac' + i, n: 'Người ' + i, on: true, t: Date.now(), at: Date.now() });
const day = n => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, nguoi(i)]));
/** ghe: người đang ngồi. chan(): true thì lần ghi ghế này bị từ chối. */
function may(ghe, chan) {
    const store = { tao: Date.now(), tro: 've', ghe }, mang = new Set(), nghe = new Set();
    let ghi = 0; // số lần mình ghi ghế
    const anh = v => ({ val: () => v ?? null, exists: () => v != null });
    const doc = p => p.split('/').filter(Boolean).slice(2).reduce((o, k) => o?.[k], store);
    const goc = p => /^\/?\w+Ban\/[A-Z]{6}$/.test(p), ghePath = p => /\/ghe\/(\d)$/.exec(p), xoa = () => { delete store.tao; delete store.ghe; };
    const ref = p => ({
        child: c => ref(p + '/' + c),
        // Đọc máy chủ mất một vòng mạng; ghế trống hết thì nhánh ghe không còn.
        get: async () => { await new Promise(r => setTimeout(r)); const v = doc(p); return anh(v && typeof v === 'object' && !Object.keys(v).length ? null : v); },
        set: async v => { const m = ghePath(p); if (!m) return; if (chan(store)) throw Object.assign(new Error('permission_denied'), { code: 'PERMISSION_DENIED' }); (store.ghe ||= {})[m[1]] = v; if (v.u !== 'khac0') ghi++; },
        update: async v => { for (const [k, x] of Object.entries(v || {})) if (goc(k) && x === null) xoa(); },
        remove: async () => { const m = ghePath(p); if (m) delete store.ghe?.[m[1]]; else if (goc(p)) xoa(); },
        on(_, cb) { if (p === '.info/connected') { mang.add(cb); cb(anh(true)); } else if (goc(p)) nghe.add(cb); },
        off(_, cb) { mang.delete(cb); nghe.delete(cb); },
        onDisconnect: () => ({ remove: async () => {}, update: async () => {}, cancel: async () => {} })
    });
    return {
        store, db: { ref: p => ref(p || '') }, ghi: () => ghi,
        noi: v => mang.forEach(cb => cb(anh(v))), // .info/connected đổi
        day: () => nghe.forEach(cb => cb(anh(structuredClone(store)))) // máy chủ đẩy cả bàn về
    };
}
function nap(file, ten, db, uid = 'toi') {
    const context = {
        db, auth: { currentUser: { uid }, signInAnonymously: async () => {} }, Moi: { ngoi() {}, roi() {} }, App: { showToast() {} },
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
const cho = () => new Promise(r => setTimeout(r, 20)), roi = b => (b.roi || b.leave).call(b);
const cuaToi = m => Object.values(m.store.ghe || {}).filter(s => s.u === 'toi').length;
const botGhe = m => { for (const [i, s] of Object.entries(m.store.ghe || {})) if (s.u === 'toi') delete m.store.ghe[i]; };
async function ngoiLai() {
    for (const [file, ten, , vao] of TRO) {
        const moi = async () => { const m = may({ 0: nguoi(0) }, () => false); return { m, b: await vao(nap(file, ten, m.db)) }; };
        let { m, b } = await moi(); await cho();
        assert.equal(m.ghi(), 1, file + ': lần báo nối đầu tiên không ghi lại ghế');
        ({ m, b } = await moi()); await roi(b); await cho();
        assert.equal(cuaToi(m), 0, file + ': rời ngay sau khi vào thì không còn ghế');
        ({ m, b } = await moi()); await cho(); botGhe(m); m.noi(false); m.noi(true); for (let i = 0; i < 50 && !cuaToi(m); i++) await cho(); // máy bận thì chậm hơn một nhịp
        assert.equal(cuaToi(m), 1, file + ': rớt mạng rồi nối lại thì ngồi lại');
        ({ m, b } = await moi()); await cho(); m.noi(false); m.noi(true); await roi(b); await cho();
        assert.equal(cuaToi(m), 0, file + ': rời đúng lúc đang ngồi lại thì không để ghế ma');
    }
    // Hai người Chen Chợ rời sát nhau, máy nào cũng còn thấy người kia: bàn vẫn phải được dọn.
    const m = may({}, () => false), [a, b] = [await nap('chen-ban.js', 'ChenBan', m.db, 'a').join('ABCDEF', 'A', 'ti'), await nap('chen-ban.js', 'ChenBan', m.db, 'b').join('ABCDEF', 'B', 'na')];
    m.day(); await Promise.all([a.leave(), b.leave()]); await cho();
    assert.equal(m.store.tao, undefined, 'người cuối rời Chen Chợ thì bàn được dọn');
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
(async () => { await dangNhap(); await ghe(); await ngoiLai(); console.log('Ngồi bàn: ok'); })().catch(error => { console.error(error); process.exit(1); });
