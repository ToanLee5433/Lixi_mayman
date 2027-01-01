// Chạy trong Firebase Emulator (npm run test:rooms). Cho nhiều máy khách chơi thật qua quy tắc baiBan, baiKin,
// rồi thử nhìn trộm bài, đánh bài không phải của mình, cướp lượt, rớt mạng giữa ván.
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const { initializeApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously } = require('@firebase/auth');
const D = require('@firebase/database'), BaiCore = require('../bai-core.js');
const projectId = process.env.GCLOUD_PROJECT || 'demo-lixi'; assert.equal(projectId, 'demo-lixi');
const warn = console.warn; console.warn = (...a) => { if (!/permission_denied/.test(a.join(' '))) warn(...a); }; // Lần bị từ chối là chủ ý thử
const source = vm.compileFunction(readFileSync(join(__dirname, '../bai-ban.js'), 'utf8') + '\nreturn BaiBan;', ['BaiCore', 'db', 'auth', 'firebase', 'RoomService', 'setTimeout', 'module']);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, label, limit = 150000) => { const end = Date.now() + limit; while (!check()) { if (Date.now() > end) assert.fail('chờ quá lâu: ' + label); await wait(40); } };
const denied = async (action, label) => { try { await action; } catch (error) { assert.match(String(error.code || error.message), /permission.?denied/i, label); return; } assert.fail(label + ': phải bị từ chối'); };
function shim(raw, path = '') { // Đủ phần của SDK compat mà bai-ban.js dùng
    const here = path ? D.ref(raw, path) : D.ref(raw), stops = new Map();
    return { child: p => shim(raw, path + '/' + p), get: () => D.get(here), set: v => D.set(here, v), update: v => D.update(here, v), remove: () => D.remove(here), onDisconnect: () => D.onDisconnect(here), on(_, fn) { stops.set(fn, D.onValue(here, fn)); }, off(_, fn) { if (fn) stops.get(fn)?.(); else stops.forEach(stop => stop()); } };
}
async function client(name, { speed = 25, signIn = true, core = BaiCore } = {}) {
    const app = initializeApp({ apiKey: 'demo-key', authDomain: `${projectId}.firebaseapp.com`, databaseURL: `https://${projectId}.firebaseio.com`, projectId }, 'bai-' + name);
    const auth = getAuth(app), raw = D.getDatabase(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(raw, '127.0.0.1', 9000);
    if (signIn) await signInAnonymously(auth);
    const refs = new Map(), db = { ref: path => { if (!refs.has(path || '')) refs.set(path || '', shim(raw, path)); return refs.get(path || ''); }, goOffline: () => D.goOffline(raw), goOnline: () => D.goOnline(raw) };
    const ban = source(core, db, auth, { database: { ServerValue: { TIMESTAMP: D.serverTimestamp() } } }, { connect: async () => D.goOnline(raw), hold: async () => { D.goOnline(raw); return () => D.goOffline(raw); } }, (fn, ms) => setTimeout(fn, ms / speed), undefined);
    return { name, ban, db, uid: auth.currentUser?.uid, at: path => D.ref(raw, path) };
}
const rule = (g, m = true) => ({ g, m, c: true });
async function gather(people, options) {
    const tables = [await people[0].ban.create(people[0].name, options)];
    for (const p of people.slice(1)) tables.push(await p.ban.join(tables[0].code, p.name));
    tables.forEach(t => { t.lost = []; t.bad = 0; t.onLost = why => t.lost.push(why || 'mất bàn'); t.onMove = ({ events }) => { if (events.some(e => e.t === 'duoi')) t.bad++; }; });
    await until(() => tables.every(t => Object.keys(t.data?.ghe || {}).length === people.length), 'đủ người'); return tables;
}
const ended = tables => until(() => tables.every(t => t.S?.phase === 'het' && t.data.van.het), 'hết ván', 150000);

async function secrets(lan = 0) { // Bài kín: chỉ đọc được đúng ô của mình
    const people = await Promise.all(['An', 'Bình', 'Chi'].map(n => client(n + lan, { speed: 1 }))), outsider = await client('Lạ' + lan), guest = await client('Khách' + lan, { signIn: false });
    const tables = await gather(people, rule('tienlen')), code = tables[0].code, K = 'baiKin/' + code, T = 'baiBan/' + code + '/van', [an, binh, chi] = people;
    await denied(D.get(guest.at('baiBan/' + code)), 'chưa đăng nhập'); await denied(D.get(an.at('baiBan')), 'liệt kê bàn'); await denied(D.set(binh.at(T), { b: D.serverTimestamp() }), 'không phải chủ bàn mà mở ván');
    await denied(D.set(outsider.at('baiBan/' + code + '/lai'), '5'), 'người lạ giành chủ bàn'); await denied(D.set(binh.at('baiBan/' + code + '/lai'), '1'), 'giành chủ bàn đang ngồi đó'); await denied(D.set(binh.at('baiBan/' + code + '/ghe/0/n'), 'x'), 'đổi tên người khác');
    await tables[0].start(); await until(() => tables.every(t => t.hands[t.me]?.length === 13) && Object.keys(tables[0].hands).length === 2, 'có bài');
    // Khoảng 3% ván bốn người có ghế tới trắng: ván xong ngay khi vừa chia, không còn lượt nào để thử cướp. Chia bàn khác.
    if (tables.some(t => Object.values(t.hands).some(h => BaiCore.TienLen.instant(h)))) { for (const t of tables) await t.leave(); await deleteAll([...people, outsider, guest]); return secrets(lan + 1); }
    const van = tables[0].data.van, hands = tables.map(t => t.hands[t.me]); assert.equal(van.k, 3); assert.equal(new Set(hands.flat()).size, 39);
    assert.deepEqual(tables.map(t => Object.keys(t.hands).length), [2, 1, 1], 'chỉ chủ bàn giữ bài của máy');
    for (const p of [an, binh, chi, outsider]) { await denied(D.get(p.at(K)), 'đọc hết các lớp'); await denied(D.get(p.at(K + '/0')), 'đọc cả lớp'); await denied(D.get(p.at(K + '/2/v')), 'đọc chiều ngược'); }
    const pos = Object.keys(van.chu).find(k => van.chu[k] === String(tables[1].me)); // vị trí của Bình
    await denied(D.get(an.at(`${K}/0/p/${pos}`)), 'chủ bàn dò bài người khác'); await denied(D.get(chi.at(`${K}/0/p/${pos}`)), 'dò bài người khác'); assert.equal(typeof (await D.get(binh.at(`${K}/0/p/${pos}`))).val(), 'string');
    let open = 0; for (let j = 0; j < 52; j++) try { await D.get(chi.at(`${K}/2/p/${BaiCore.pad(j)}`)); open++; } catch { /* đúng là kín */ } assert.equal(open, 13, 'lớp cuối chỉ mở 13 ô của mình');
    const layer = BaiCore.layer(52); await denied(D.set(chi.at(K + '/2'), { b: van.b, ...layer }), 'đổi lớp xáo sau khi chia');
    await until(() => tables[0].S.phase === 'choi', 'có người đi trước');
    const foe = tables[0], n = foe.data.van.moc.n + 1, send = (who, raw, extra = {}) => D.update(who.at(T), { ['nuoc/' + n]: { n, t: D.serverTimestamp(), s: '0', ...raw }, moc: { n, t: D.serverTimestamp(), k: '0' }, ...extra });
    const card = c => ({ [BaiCore.pad(c)]: true });
    await denied(send(an, { g: String(tables[0].me), k: 'danh', c: card(hands[1][0]) }), 'đánh lá của người khác'); await denied(send(chi, { g: String(tables[1].me), k: 'bo' }), 'đánh thay ghế người khác'); await denied(send(outsider, { g: '0', k: 'bo' }), 'người ngoài đánh');
    await denied(send(an, { g: String(tables[0].me), k: 'rut', tu: '052', den: '053' }, { 'chu/000': String(tables[0].me) }), 'cướp vị trí đã chia'); await denied(D.set(an.at(`${T}/quyen/${tables[1].me}`), an.uid), 'chủ bàn giành ghế người đang ngồi'); await denied(D.set(chi.at(T + '/moc/t'), D.serverTimestamp()), 'kéo dài đồng hồ');
    await denied(D.remove(an.at('baiBan/' + code)), 'xoá bàn đang có người'); await denied(D.set(an.at(T), van), 'chia lại giữa ván'); await denied(D.set(chi.at(T + '/xong'), true), 'mở bài lần nữa');
    // Người sửa trang vẫn gửi được nước sai luật bằng bài của chính mình: cả bàn cùng mời ra, ván chạy tiếp.
    const who = [0, 2].find(i => tables[i].me !== tables[1].S.turn), seat = tables[who].me; await send(people[who], { g: String(seat), k: 'danh', c: card(hands[who][0]) });
    // Xem trên máy của Bình, vì hai máy kia vừa tự ghi thử nên bản nháp trong máy họ bị nhiễu.
    await until(() => tables[1].S.dead.includes(seat), 'mời người gian ra'); assert.deepEqual(tables[1].S.dead, [seat]); for (const t of tables) await t.leave(); await deleteAll(people);
}
async function talk() { // Nhắn tin, chọn nhân vật, hẹn gọi thoại: ai chỉ viết được phần của mình, lời hẹn chỉ người nhận đọc được
    const people = await Promise.all(['Nói', 'Nghe', 'Hóng'].map(n => client(n))), outsider = await client('Ngoài'), tables = await gather(people.slice(0, 3), rule('tienlen')), [a, b, c] = people, code = tables[0].code, G = 'baiBan/' + code, V = 'baiThoai/' + code;
    const [sa, sb] = tables.map(t => t.seat);
    await tables[0].chat('Chúc mừng năm mới'); await until(() => tables[1].data.chat?.[sa]?.s === 'Chúc mừng năm mới', 'tin tới');
    await wait(600); await denied(D.set(b.at(`${G}/chat/${sa}`), { t: D.serverTimestamp(), s: 'giả giọng' }), 'nhắn thay người khác'); await denied(D.set(outsider.at(`${G}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x' }), 'người ngoài bàn nhắn');
    await denied(D.set(b.at(`${G}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x'.repeat(101) }), 'tin quá dài');
    await tables[1].voice(123456); await until(() => tables[0].data.ghe[sb].v === 123456, 'bật micro'); await denied(D.set(a.at(`${G}/ghe/${sb}/v`), 5), 'bật micro thay người khác');
    const offer = { k: 'offer', a: 1, b: 2, s: 'v=0' };
    await D.set(a.at(`${V}/${sb}/${sa}`), offer); assert.equal((await D.get(b.at(`${V}/${sb}`))).val()[sa].s, 'v=0');
    for (const p of [a, c, outsider]) await denied(D.get(p.at(`${V}/${sb}`)), 'đọc lời hẹn của người khác');
    await denied(D.set(c.at(`${V}/${sb}/${sa}`), offer), 'hẹn mạo danh'); await denied(D.set(outsider.at(`${V}/${sb}/${tables[2].seat}`), offer), 'người ngoài hẹn');
    await denied(D.set(a.at(`${V}/${sb}/${sa}`), { ...offer, s: 'x'.repeat(12001) }), 'lời hẹn quá dài');
    await D.remove(b.at(`${V}/${sb}/${sa}`));
    await Promise.all(tables.map(t => t.leave())); await wait(500);
    assert.equal((await D.get(outsider.at(G))).exists(), false, 'cả bàn rời cùng lúc thì bàn vẫn được dọn'); await deleteAll([...people, outsider]);
}
async function nhatBet() { // Kiểu nhất nhì ba bét (tắt đếm lá): các bàn khác ở đây chạy đếm lá, mọi máy vẫn tính ra như nhau
    const people = await Promise.all(['Đếm', 'Lá'].map(n => client(n))), tables = await gather(people, { g: 'tienlen', m: true, c: false });
    await tables[0].start(); await until(() => tables.every(t => t.round === 1 && t.stage === 'choi'), 'vào ván'); tables.forEach(t => t.setAuto(true)); await ended(tables);
    assert.deepEqual(tables[0].S, tables[1].S); assert.ok(!tables[0].S.dem); assert.equal(tables[0].seats().reduce((n, s) => n + s.total, 0), 0); for (const t of tables) await t.leave();
}
async function bonGhe() { // Chủ bàn Lá Cuối chọn bàn bốn thì máy chỉ ngồi bù tới bốn; số ghế khác bị chặn
    const people = [await client('Bốn')], [t] = await gather(people, rule('lacuoi')); await denied(D.set(people[0].at(`baiBan/${t.code}/luat/s`), 5), 'bàn năm ghế');
    await t.setRule({ s: 4 }); await until(() => t.data.luat.s === 4, 'đổi số ghế'); await t.start(); await until(() => t.round === 1 && t.S, 'chia bài'); assert.equal(t.seats().length, 4); await t.leave(); await deleteAll(people);
}
async function deleteAll(people) { people.forEach(p => p.db.goOffline()); }
async function full(game, names, m) { // Cả ván do máy khách tự đánh, hai ván liền
    const people = await Promise.all(names.map(n => client(n + game))), tables = await gather(people, rule(game, m));
    for (let round = 1; round <= 2; round++) { // Chờ qua lá mở đầu: gặp lá xấu thì bàn chia lại và tắt tự đánh
        await tables[0].start(); await until(() => tables.every(t => t.round === round && t.stage === 'choi' && t.S.phase !== 'mo'), 'vào ván ' + round); tables.forEach(t => t.setAuto(true)); await ended(tables);
        for (const t of tables) { assert.deepEqual(t.S, tables[0].S, 'mọi máy tính ra cùng kết quả'); assert.deepEqual(t.S.dead, []); assert.equal(t.bad, 0); assert.deepEqual(t.lost, []); }
    }
    if (m) assert.equal(tables[0].seats().length, game === 'lacuoi' ? 6 : 4, 'máy ngồi bù cho đủ bàn');
    assert.equal(tables[0].seats().reduce((a, s) => a + s.total, 0), 0); const code = tables[0].code, moves = tables[0].data.van.moc.n;
    for (const t of tables) await t.leave(); return [game, names.length, moves, code];
}
async function dropout() { // Rớt mạng: máy đánh hộ, có mạng lại thì lấy lại ghế. Chủ bàn mất thì người khác lên thay.
    const people = await Promise.all(['Dê', 'Tí', 'Sửu'].map(n => client(n, { speed: 3 }))), tables = await gather(people, rule('lacuoi')); const [host, a, b] = tables;
    await host.start(); await until(() => tables.every(t => t.hands[t.me]?.length === 7 && t.S.phase !== 'mo'), 'có bài'); tables.forEach(t => t.setAuto(true)); const seat = a.me;
    people[1].db.goOffline(); await until(() => host.seats()[seat].off, 'thấy rớt mạng'); await until(() => host.data.van.quyen[seat] === people[0].uid || host.S.phase === 'het', 'chủ bàn đánh hộ', 60000);
    people[1].db.goOnline(); if (host.S.phase !== 'het') await until(() => host.data.van.quyen[seat] === people[1].uid || host.S.phase === 'het', 'lấy lại ghế');
    a.setAuto(true); people[0].db.goOffline(); await until(() => b.data.lai !== '0', 'có chủ bàn mới', 60000); await until(() => [a, b].every(t => t.S.phase === 'het'), 'ván vẫn xong khi mất chủ bàn', 150000);
    assert.deepEqual(a.S, b.S); assert.deepEqual(b.S.dead, []); await a.leave(); await b.leave();
}
async function reopen() { // Lá mở đầu là Họ hàng cộng 4: chia lại, giữ nguyên số ván và người đi trước
    let bad; const L = { ...BaiCore.LaCuoi, badStart: id => (bad ??= id) === id }, core = { ...BaiCore, LaCuoi: L, games: { ...BaiCore.games, lacuoi: L } };
    const people = await Promise.all([client('Lật', { core }), client('Lại', { core: { ...BaiCore, LaCuoi: L, games: core.games } })]), tables = await gather(people, rule('lacuoi', false)); await tables[0].start(); await until(() => bad !== undefined, 'lá mở đầu'); const dau = tables[0].data.van.dau;
    await until(() => tables.every(t => t.S.phase === 'choi' && t.hands[t.me]?.length === 7), 'chia lại', 60000); assert.deepEqual(tables.map(t => [t.round, t.S.dau, t.lost.length]), [[1, dau, 0], [1, dau, 0]]); for (const t of tables) await t.leave();
}
async function idle(lan = 0) { // Người ngồi đó mà không bấm: hết 25 giây tự bỏ lượt. Người vào giữa ván ngồi thay ghế của máy.
    const [an, moi] = [await client('Lơ đãng' + lan), await client('Tới trễ' + lan)], [t] = await gather([an], rule('tienlen'));
    await t.start(); await until(() => t.S?.phase === 'het' || t.stage === 'choi' && Object.keys(t.hands).length === 4, 'có bài');
    // Ghế nào tới trắng thì ván xong ngay khi vừa chia, người vào sau không còn giữa ván để ngồi thay máy. Chia bàn khác, như ở secrets.
    if (t.S.phase === 'het' || Object.values(t.hands).some(h => BaiCore.TienLen.instant(h))) { await t.leave(); await deleteAll([an, moi]); return idle(lan + 1); }
    const late = await moi.ban.join(t.code, 'Tới trễ'); await until(() => late.me >= 0 && late.S && late.hands[late.me]?.length === late.S.counts[late.me], 'ngồi thay máy');
    assert.equal(late.S.phase === 'het', false); assert.equal(t.data.van.quyen[late.me], moi.uid); late.setAuto(true);
    let acted = false; t.onMove = ({ m }) => { if (m.g === t.me && ['danh', 'bo'].includes(m.k)) acted = true; }; await until(() => acted || t.S.phase === 'het', 'hết giờ tự đi', 90000);
    t.setAuto(true); await ended([t, late]); assert.ok(late.me >= 0, 'vào giữa ván và có đánh thì ván đó tính cho mình'); await late.leave(); await t.leave();
}
// Lõi bài sắp sẵn: ghế "trang" cầm tứ quý heo (tới trắng), ghế 3 cầm 3 bích, các ghế khác không tới trắng.
function sap(trang) {
    for (;;) {
        const list = BaiCore.shuffled(52), dat = (cho, la) => { const b = list.indexOf(la); [list[cho], list[b]] = [list[b], list[cho]]; };
        [48, 49, 50, 51].forEach((la, i) => dat(trang + 4 * i, la)); dat(3, 0);
        if ([0, 1, 2, 3].every(g => g === trang || !BaiCore.TienLen.instant(list.filter((_, p) => p % 4 === g)))) return { ...BaiCore, layer: () => { const p = {}, v = {}; list.forEach((to, from) => { p[BaiCore.pad(from)] = BaiCore.pad(to); v[BaiCore.pad(to)] = BaiCore.pad(from); }); return { p, v }; } };
    }
}
// Khách vào ngồi ghế máy sau khi ván đã xong: chỉ xem kết quả, không bị tính ván đó, ván sau mới được chia.
async function vaoSau(kieu) {
    const thuong = kieu === 'xong' || kieu === 'lá cuối', game = kieu === 'lá cuối' ? 'lacuoi' : 'tienlen'; // thường: chia ngẫu nhiên, máy đánh tới hết ván
    const core = thuong ? BaiCore : sap(2), speed = kieu === 'giữa chừng' ? 1 : 25;
    // Khách cũng góp một lớp xáo ở ván sau: lớp giữ nguyên vị trí, để ván sau vẫn đúng bộ bài đã sắp.
    const giuNguyen = thuong ? BaiCore : { ...BaiCore, layer: n => { const p = {}; for (let i = 0; i < n; i++) p[BaiCore.pad(i)] = BaiCore.pad(i); return { p, v: { ...p } }; } };
    const [an, moi] = [await client('Chủ ' + kieu, { core, speed }), await client('Sau ' + kieu, { core: giuNguyen, speed })], [t] = await gather([an], rule(game));
    await t.start(); if (thuong) { await until(() => t.stage === 'choi' && t.S.phase !== 'mo', 'vào ván'); t.setAuto(true); }
    if (kieu !== 'giữa chừng') await ended([t]);
    const may = t.seats()[1].n, late = await moi.ban.join(t.code, 'Sau ' + kieu);
    if (kieu === 'giữa chừng') assert.notEqual(t.S.phase, 'het', 'khách phải ngồi vào trước khi có người tới trắng');
    await until(() => late.stage === 'choi' && late.S?.phase === 'het' && t.data.ghe[1], 'khách thấy kết quả'); await wait(300);
    assert.equal(late.me, -1, kieu + ': khách không bị tính ván đã xong'); assert.deepEqual([t.seats()[1].n, late.seats()[1].n], [may, may], 'ván vừa xong vẫn đứng tên họ hàng máy');
    if (!thuong) { assert.equal(late.S.win, 'Tứ quý heo'); assert.equal(late.trang.length, 13, 'khách thấy được bài tới trắng'); }
    assert.ok(late.lineup().people.includes(late.seat), 'ván sau có phần');
    if (kieu !== 'giữa chừng') { await t.start(); await until(() => late.round >= 1 && late.me === 1 && late.S && (late.S.phase === 'het' || late.hands[1]?.length > 0), 'ván sau được chia'); if (kieu === 'tới trắng') { await ended([t, late]); await wait(300); assert.equal(late.me, 1, 'được chia từ đầu thì ván tới trắng vẫn tính'); } }
    await late.leave(); await t.leave();
}
(async () => {
    const jobs = { secrets, talk, 'nhất bét': nhatBet, 'bốn ghế': bonGhe, 'tienlen 4': () => full('tienlen', ['A', 'B', 'C', 'D'], false), 'tienlen 2 + may': () => full('tienlen', ['E', 'F'], true), 'lacuoi 6': () => full('lacuoi', ['G', 'H', 'I', 'K', 'L', 'M'], false), 'lacuoi 3 + may': () => full('lacuoi', ['N', 'O', 'P'], true), dropout, idle, 'lat lai': reopen, 'vào sau ván xong': () => vaoSau('xong'), 'vào sau tới trắng': () => vaoSau('tới trắng'), 'vào ngay trước tới trắng': () => vaoSau('giữa chừng'), 'vào sau ván Lá Cuối': () => vaoSau('lá cuối') };
    const wanted = process.argv.slice(2), list = Object.entries(jobs).filter(([k]) => !wanted.length || wanted.includes(k));
    const got = await Promise.allSettled(list.map(async ([k, job]) => { const begin = Date.now(), extra = await job(); console.log('ok', k, Date.now() - begin, 'ms', extra || ''); }));
    got.forEach((r, i) => { if (r.status === 'rejected') console.error('HỎNG', list[i][0], r.reason); });
    if (got.some(r => r.status === 'rejected')) process.exit(1);
    console.log('Bai tables: ok'); process.exit(0);
})();
