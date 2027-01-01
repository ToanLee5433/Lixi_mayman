// Chạy trong Firebase Emulator (npm run test:rooms). Nhiều máy khách đi chợ qua quy tắc chenBan, chenKin, chenThoai,
// rồi thử dòm lựa chọn của người khác, đi hộ, đổi ý sau khi chốt, rớt mạng giữa phiên.
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const { initializeApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously } = require('@firebase/auth');
const D = require('@firebase/database'), ChenCore = require('../chen-core.js');
const projectId = process.env.GCLOUD_PROJECT || 'demo-lixi'; assert.equal(projectId, 'demo-lixi');
const warn = console.warn; console.warn = (...a) => { if (!/permission_denied/.test(a.join(' '))) warn(...a); };
const source = vm.compileFunction(readFileSync(join(__dirname, '../chen-ban.js'), 'utf8') + '\nreturn ChenBan;', ['ChenCore', 'db', 'auth', 'firebase', 'RoomService', 'App', 'module', 'localStorage']);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, label, limit = 90000) => { const end = Date.now() + limit; while (!check()) { if (Date.now() > end) assert.fail('chờ quá lâu: ' + label); await wait(50); } };
const denied = async (action, label) => { try { await action; } catch (error) { assert.match(String(error.code || error.message), /permission.?denied/i, label); return; } assert.fail(label + ': phải bị từ chối'); };
function shim(raw, path = '') { // Đủ phần của SDK compat mà chen-ban.js dùng
    const here = path ? D.ref(raw, path) : D.ref(raw), stops = new Map();
    return { child: p => shim(raw, path + '/' + p), get: () => D.get(here), set: v => D.set(here, v), update: v => D.update(here, v), remove: () => D.remove(here), onDisconnect: () => D.onDisconnect(here), on(_, fn) { stops.set(fn, D.onValue(here, fn)); }, off(_, fn) { if (fn) stops.get(fn)?.(); else stops.forEach(stop => stop()); } };
}
async function client(name, { signIn = true } = {}) {
    const app = initializeApp({ apiKey: 'demo-key', authDomain: `${projectId}.firebaseapp.com`, databaseURL: `https://${projectId}.firebaseio.com`, projectId }, 'chen-' + name);
    const auth = getAuth(app), raw = D.getDatabase(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(raw, '127.0.0.1', 9000);
    if (signIn) await signInAnonymously(auth);
    const kho = new Map(); // localStorage riêng của máy này
    const db = { ref: path => shim(raw, path || ''), goOffline: () => D.goOffline(raw), goOnline: () => D.goOnline(raw) };
    const ban = source(ChenCore, db, auth, { database: { ServerValue: { TIMESTAMP: D.serverTimestamp() } } }, { connect: async () => {}, hold: async () => { D.goOnline(raw); return () => D.goOffline(raw); } }, { showToast() {} }, undefined, { getItem: k => kho.get(k) ?? null, setItem: (k, v) => kho.set(k, String(v)) });
    return { name, ban, db, uid: auth.currentUser?.uid, at: path => D.ref(raw, path) };
}
async function admin(path, value) {
    const response = await fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-lixi`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify(value) });
    assert.ok(response.ok, 'ghi quyền quản trị ' + path);
}
async function gather(people) {
    const tables = [await people[0].ban.create(people[0].name, 'ba')];
    for (const p of people.slice(1)) tables.push(await p.ban.join(tables[0].code, p.name, 'ti'));
    tables.forEach(t => { t.lost = []; t.onLost = why => t.lost.push(why || 'mất bàn'); });
    await until(() => tables.every(t => Object.keys(t.data?.ghe || {}).length === people.length), 'đủ người');
    return tables;
}
// Máy khách tự chọn mỗi khi tới phiên mới, như người đang bấm
function autoplay(tables) {
    const done = new Map(), timer = setInterval(() => tables.forEach(async t => {
        const S = t.S; if (!S || S.het || t.me < 0 || t.stop || t.chosen(t.me)) return;
        const key = `${t.data.van.id}/${S.r}`; if (done.get(t) === key) return; done.set(t, key);
        if (!await t.submit(t.me, ChenCore.bot(S, t.me, .7))) done.delete(t);
    }), 80);
    return () => clearInterval(timer);
}

async function secrets() {
    const [an, binh, chi] = await Promise.all(['An', 'Bình', 'Chi'].map(n => client(n))), outsider = await client('Lạ'), guest = await client('Khách', { signIn: false });
    const tables = await gather([an, binh, chi]), [a, b, c] = tables, code = a.code, G = 'chenBan/' + code, K = 'chenKin/' + code;
    await denied(D.get(guest.at(G)), 'chưa đăng nhập'); await denied(D.get(an.at('chenBan')), 'liệt kê bàn');
    assert.ok((await D.get(outsider.at(G + '/tao'))).val(), 'thẻ mời đọc được giờ mở'); assert.equal((await D.get(outsider.at(G + '/tro'))).val(), null);
    await denied(D.set(binh.at(G + '/van'), { b: D.serverTimestamp() }), 'không phải chủ bàn mà mở ván');
    await denied(D.set(binh.at(G + '/lai'), String(b.seat)), 'giành chủ bàn đang ngồi đó'); await denied(D.set(binh.at(`${G}/ghe/${a.seat}/n`), 'x'), 'đổi tên người khác');
    await denied(D.set(outsider.at(`${G}/ghe/3`), { u: an.uid, n: 'giả', nv: 'ti', on: true, t: D.serverTimestamp() }), 'ngồi bằng tên người khác');
    await denied(D.remove(an.at(G)), 'xoá bàn đang có người');

    await a.begin({ vong: 8, them: 1 });
    await until(() => tables.every(t => t.S && t.me >= 0), 'vào ván');
    assert.equal(a.S.n, 4); assert.deepEqual(a.S, b.S); assert.deepEqual(a.S, c.S);
    const id = a.data.van.ma, R = `${id}/1`;
    // Bình chốt trước: không ai đọc được, kể cả chủ bàn
    const nuoc = (t, c) => ({ c, to: ChenCore.ways(t.S.p[t.me].pos, c).keys().next().value, q: -1 });
    assert.equal(await b.submit(b.me, nuoc(b, 2)), true);
    for (const p of [an, binh, chi, outsider]) await denied(D.get(p.at(`${K}/${R}`)), 'đọc lựa chọn khi cả bàn chưa chốt');
    for (const p of [an, chi]) await denied(D.get(p.at(`${K}/${R}/${b.me}`)), 'dòm riêng một người');
    await denied(D.set(binh.at(`${K}/${R}/${b.me}`), { c: 3, to: 5, q: -1 }), 'đổi ý sau khi chốt');
    await denied(D.set(binh.at(`${K}/${R}/${c.me}`), { c: 3, to: 5, q: -1 }), 'đi hộ người khác');
    await denied(D.set(chi.at(`${K}/${R}/3`), { c: 3, to: 5, q: -1 }), 'không phải chủ bàn mà cầm ngựa máy');
    await denied(D.set(outsider.at(`${K}/${R}/${c.me}`), { c: 3, to: 5, q: -1 }), 'người ngoài đi hộ');
    await denied(D.set(chi.at(`${G}/xong/${R}/${c.me}`), D.serverTimestamp()), 'giơ cờ chốt khi chưa chọn gì');
    await denied(D.set(chi.at(`${K}/${R}/${c.me}`), { c: 7, to: 5, q: -1 }), 'lá không có thật');
    await denied(D.set(chi.at(`${K}/99/1/${c.me}`), { c: 1, to: 5, q: -1 }), 'ván không có');
    await denied(D.set(chi.at(`${K}/${R}/${c.me}`), { c: 1, to: 45, q: -1 }), 'ô không có trên bản đồ');
    await denied(D.set(binh.at(`${G}/xong/${R}/${b.me}`), D.serverTimestamp()), 'chốt lại lần nữa');
    await a.submit(a.me, nuoc(a, 1)); await c.submit(c.me, nuoc(c, 4));
    await until(() => tables.every(t => t.S.r === 2), 'sang phiên 2');
    assert.deepEqual(a.S, b.S, 'mọi máy tính ra cùng kết quả'); assert.deepEqual(a.S, c.S);
    assert.equal((await D.get(chi.at(`${K}/${R}`))).val()[b.me].c, 2, 'lật rồi thì cả bàn xem được');
    await denied(D.get(outsider.at(`${K}/${R}`)), 'người ngoài không xem lại được');

    // Nhắn tin và hẹn gọi thoại
    const [sa, sb, sc] = tables.map(t => t.seat), V = 'chenThoai/' + code;
    await a.chat('Chúc mừng năm mới'); await until(() => b.data.chat?.[sa]?.s === 'Chúc mừng năm mới', 'tin tới');
    await denied(D.set(binh.at(`${G}/chat/${sa}`), { t: D.serverTimestamp(), s: 'giả giọng' }), 'nhắn thay người khác');
    await denied(D.set(outsider.at(`${G}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x' }), 'người ngoài bàn nhắn');
    await denied(D.set(binh.at(`${G}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x'.repeat(101) }), 'tin quá dài');
    const heard = []; b.onChat = (i, text) => heard.push(text); // máy tự viết số tài khoản thẳng vào kho: máy nhận vẫn che
    await wait(700); await D.set(an.at(`${G}/chat/${sa}`), { t: D.serverTimestamp(), s: 'stk 0123456789 nha' });
    await until(() => heard.length, 'nhận tin viết thẳng'); assert.equal(heard[0], 'stk ••• nha');
    await b.voice(123456); await until(() => a.data.ghe[sb].v === 123456, 'bật micro');
    const offer = { k: 'offer', a: 1, b: 2, s: 'v=0' };
    await D.set(an.at(`${V}/${sb}/${sa}`), offer); assert.equal((await D.get(binh.at(`${V}/${sb}`))).val()[sa].s, 'v=0');
    for (const p of [an, chi, outsider]) await denied(D.get(p.at(`${V}/${sb}`)), 'đọc lời hẹn của người khác');
    await denied(D.set(chi.at(`${V}/${sb}/${sa}`), offer), 'hẹn mạo danh'); await denied(D.set(outsider.at(`${V}/${sb}/${sc}`), offer), 'người ngoài hẹn');

    for (const t of tables) await t.leave();
    await wait(400);
}

async function fullGames() { // Hai người hai máy, trọn ván, rồi chủ bàn mở ván mới
    const people = await Promise.all(['Mai', 'Lan'].map(n => client(n))), tables = await gather(people), [a, b] = tables, code = a.code;
    const stop = autoplay(tables);
    for (let game = 1; game <= 2; game++) {
        await a.begin({ vong: 8, them: 2 });
        await until(() => tables.every(t => t.data.van.id === game && t.S?.het), 'hết ván ' + game, 120000);
        assert.deepEqual(a.S, b.S, 'mọi máy tính ra cùng kết quả'); assert.equal(a.S.r, 8);
        if (game === 1) { // khách báo chơi tiếp, chủ bàn thấy đủ người
            assert.equal(a.sanSang().filter(x => x.san).length, 1);
            await b.ready();
            await until(() => a.sanSang().length === 2 && a.sanSang().every(x => x.san), 'khách báo sẵn sàng');
        }
    }
    stop();
    await a.leave();
    await until(() => b.data.lai === String(b.seat), 'người ở lại lên làm chủ bàn', 30000);
    await b.leave();
    await wait(400);
    const [x, y] = await Promise.all(['Dọn', 'Kiểm'].map(n => client(n)));
    assert.equal((await D.get(x.at(`chenBan/${code}/tao`))).val(), null, 'người cuối rời thì bàn được dọn');
}

async function hiddenHost() { // Chủ bàn chuyển app giữa lúc đang diễn: cảnh không bao giờ xong, bàn vẫn phải đi tiếp
    const people = await Promise.all(['Tý', 'Sửu'].map(n => client(n))), tables = await gather(people), [a, b] = tables;
    globalThis.document = { hidden: false };
    a.onRound = () => { globalThis.document.hidden = true; return new Promise(() => {}); };
    const stop = autoplay(tables);
    await a.begin({ vong: 8, them: 2 });
    await until(() => tables.every(t => t.S?.het), 'hết ván khi chủ bàn ẩn tab', 120000);
    assert.deepEqual(a.S, b.S, 'mọi máy tính ra cùng kết quả');
    stop(); delete globalThis.document; a.onRound = null;
    for (const t of tables) await t.leave();
}

async function dropout() { // Một người rớt mạng giữa ván: chủ bàn đi hộ. Vào lại thì ngồi đúng ghế cũ.
    const people = await Promise.all(['Tùng', 'Cúc'].map(n => client(n))), tables = await gather(people), [a, b] = tables, seat = b.seat;
    await a.begin({ vong: 8, them: 0 });
    await until(() => tables.every(t => t.S), 'vào ván');
    people[1].db.goOffline(); b.stop = true;
    const stop = autoplay(tables);
    await until(() => a.S.r >= 3, 'ván vẫn chạy khi một người rớt mạng', 60000);
    people[1].db.goOnline(); b.stop = false;
    await until(() => b.S.r >= a.S.r - 1 && a.data.ghe[seat].on, 'vào lại', 30000);
    await until(() => tables.every(t => t.S.het), 'hết ván', 120000);
    assert.deepEqual(a.S, b.S);
    stop(); for (const t of tables) await t.leave();
}

async function vaoSau() { // Người mới ngồi đúng ghế người vừa rời sau khi chợ đã tan: chỉ xem, không phải người đã đi phiên đó.
    const people = await Promise.all(['Ở', 'Rời'].map(n => client(n))), tables = await gather(people), [a, b] = tables, code = a.code, seat = b.seat;
    let stop = autoplay(tables); await a.begin({ vong: 8, them: 2 }); await until(() => tables.every(t => t.S?.het), 'hết ván', 120000); stop(); await b.leave();
    const moi = await client('Mới'), vao = async () => { const t = await moi.ban.join(code, 'Mới', 'co'); t.moLai = 0; t.onStart = () => t.moLai++; await until(() => t.S?.het, 'thấy chợ đã tan'); return t; };
    for (const lan of ['vừa vào', 'tải lại trang']) { const t = await vao(); assert.deepEqual([t.seat, t.me, t.humans, t.moLai], [seat, -1, [], 0], lan + ': chỉ xem, không bị mở bảng và không là người cũ'); if (lan === 'tải lại trang') {
        stop = autoplay([a, t]); await a.begin({ vong: 8, them: 2 }); await until(() => t.data.van.id === 2 && t.me >= 0, 'phiên sau được đi'); assert.equal(t.moLai, 1);
        await until(() => t.S.r >= 2, 'đang giữa ván'); t.stop = true; await t.leave(); const thay = await client('Thay'), u = await thay.ban.join(code, 'Thay', 'na'); stop(); stop = autoplay([a, u]);
        await until(() => u.S && u.me >= 0, 'vào giữa phiên thì đi tiếp ghế đó'); await until(() => a.S.het && u.S.het, 'hết ván', 120000); assert.ok(u.me >= 0); stop(); await u.leave(); await a.leave();
    } }
}

async function limits() { // Đủ bốn người thì thôi; bàn quá một ngày thì đóng
    const people = await Promise.all(['Một', 'Hai', 'Ba', 'Bốn'].map(n => client(n))), tables = await gather(people), late = await client('Trễ'), code = tables[0].code;
    await assert.rejects(late.ban.join(code, 'Trễ', 'co'), /đủ bốn người/);
    await assert.rejects(late.ban.join('ZZZZZZ', 'Trễ', 'co'), /Không thấy bàn/);
    late.db.goOnline(); // vào không được thì máy đã nhả chỗ nối
    for (const t of tables) t.onLost = null;
    await admin(`chenBan/${code}/tao`, Date.now() - 2 * 86400000);
    await denied(D.get(late.at(`chenBan/${code}`)), 'bàn cũ không đọc được');
    await D.remove(late.at(`chenBan/${code}`));
    for (const t of tables) await t.leave();
}

(async () => {
    const rules = await fetch('http://127.0.0.1:9000/.settings/rules.json?ns=demo-lixi', { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: readFileSync(join(__dirname, '../database.rules.json')) });
    assert.ok(rules.ok, 'nạp quy tắc');
    for (const [name, job] of Object.entries({ secrets, fullGames, hiddenHost, dropout, vaoSau, limits }).filter(([k]) => !process.argv[2] || k === process.argv[2])) { const begin = Date.now(); await job(); console.log('ok', name, Date.now() - begin, 'ms'); }
    console.log('Chen tables: ok'); process.exit(0);
})().catch(error => { console.error('HỎNG', error); process.exit(1); });
