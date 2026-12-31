// Runs inside the Firebase emulator (npm run test:rooms). Checks choiBan rules: live races and draw-and-guess tables.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
const { initializeApp, deleteApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously } = require('@firebase/auth');
const { getDatabase, connectDatabaseEmulator, ref, get, set, update, remove, serverTimestamp, query, orderByValue, endAt, limitToFirst } = require('@firebase/database');
const projectId = process.env.GCLOUD_PROJECT || 'demo-lixi';
assert.equal(projectId, 'demo-lixi');
async function client(name, signIn = true) {
    const app = initializeApp({ apiKey: 'demo-key', authDomain: `${projectId}.firebaseapp.com`, databaseURL: `https://${projectId}.firebaseio.com`, projectId }, 'choi-' + name), auth = getAuth(app), db = getDatabase(app);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000);
    if (signIn) await signInAnonymously(auth);
    return { app, uid: auth.currentUser?.uid, at: path => ref(db, path) };
}
const denied = async (action, label) => { try { await action; } catch (error) { assert.match(String(error.code || error.message), /permission.?denied/i, label); return; } assert.fail(label + ': expected rejection'); };
const admin = (path, data) => fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-lixi`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify(data) }).then(r => assert.equal(r.ok, true));
const doi = ms => new Promise(r => setTimeout(r, ms));
(async () => {
    const [an, binh, chi, khach] = await Promise.all([client('an'), client('binh'), client('chi'), client('khach', false)]);
    const seat = (who, extra) => ({ u: who.uid, n: 'Tí', at: serverTimestamp(), r: 0, s: 0, h: 0, x: 0, o: 0, ...extra });
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', code = Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * 24)]).join(''), T = 'choiBan/' + code, moi = (who, tro = 've') => ({ tao: serverTimestamp(), tro, ghe: { 0: seat(who) } });
    await denied(set(khach.at(T), moi(an)), 'signed-out create'); await denied(set(an.at('choiBan/abc123'), moi(an)), 'bad code');
    await denied(set(an.at(T), { ...moi(an), tao: 5 }), 'fake creation time'); await denied(set(an.at(T), moi(binh)), 'create for another person');
    await denied(set(an.at(T), moi(an, 'khac')), 'unknown game'); await denied(set(an.at(T), { ...moi(an), rac: 'x' }), 'unknown field');
    await denied(set(an.at(T), { ...moi(an), luot: { k: 100, g: 0, h: 'a'.repeat(64), d: '3', b: serverTimestamp() } }), 'turn planted at creation');
    // bàn chung của bốn sạp Hội xuân (chung.js)
    for (const [i, tro] of ['loto', 'baucua', 'oanquan', 'dovui'].entries()) {
        const B2 = 'choiBan/SAPSA' + 'ABCD'[i];
        await admin(B2, null); await set(an.at(B2), moi(an, tro)); await set(binh.at(B2 + '/ghe/1'), seat(binh, { p: '00100000000000000', r: 1, h: 216, s: 999999 }));
        if (tro === 'oanquan') await set(binh.at(B2 + '/doan/1'), { k: 1101, t: '05'.repeat(12) + '3' + 'i0i0' + '10' + '2p', n: 2 });
        await admin(B2, null);
    }
    await set(an.at(T), moi(an));
    await denied(get(an.at('choiBan')), 'list every table'); await denied(get(khach.at(T)), 'signed-out read'); await denied(set(binh.at(T), moi(binh)), 'take over a fresh table'); await denied(set(an.at(T + '/tro'), 'chay'), 'switch game');
    await denied(set(binh.at(T + '/ghe/0'), seat(binh)), 'taken seat'); await denied(set(binh.at(T + '/ghe/8'), seat(binh)), 'ninth seat'); await denied(set(binh.at(T + '/ghe/1'), seat(binh, { n: 'x'.repeat(21) })), 'long name'); await denied(set(binh.at(T + '/ghe/1'), seat(binh, { la: 1 })), 'unknown seat field');
    await set(binh.at(T + '/ghe/1'), seat(binh)); await update(binh.at(T + '/ghe/1'), { r: 1, s: 120, h: 400, x: -3, o: 1 });
    for (const bad of [{ s: 1e6 }, { s: -1 }, { h: 1.5 }, { x: 10 }, { o: 4 }, { o: true }]) await denied(update(binh.at(T + '/ghe/1'), bad), 'bad status ' + JSON.stringify(bad));
    await denied(update(an.at(T + '/ghe/1'), { s: 1 }), 'change another score'); await denied(remove(an.at(T + '/ghe/1')), 'remove another player');
    const H = 'ab'.repeat(32), luot = (g, k, extra) => ({ k, g, h: H, d: '3 4', b: serverTimestamp(), ...extra });
    await denied(set(an.at(T + '/luot'), luot(0, 100)), 'turn before a round'); await denied(set(chi.at(T + '/van'), { r: 1, s: 1, b: serverTimestamp(), n: 4 }), 'start without a seat');
    for (const t of [5, 301, 90.5, '120']) await denied(set(an.at(T + '/van'), { r: 1, s: 7, b: serverTimestamp(), n: 4, t }), 'bad turn length ' + t);
    await set(an.at(T + '/van'), { r: 1, s: 7, b: serverTimestamp(), n: 4, t: 120 }); await denied(set(binh.at(T + '/van'), { r: 2, s: 7, b: serverTimestamp(), n: 4 }), 'restart at once');
    await denied(set(binh.at(T + '/luot'), luot(0, 100)), 'turn in another name'); await denied(set(an.at(T + '/luot'), luot(0, 100, { h: 'bánh chưng' })), 'word in the open'); await denied(set(an.at(T + '/luot'), luot(0, 100, { w: 'x' })), 'extra turn field'); await denied(set(an.at(T + '/luot'), luot(0, 100, { x: 9999 })), 'turn far too long');
    await set(an.at(T + '/luot'), luot(0, 100)); await denied(set(binh.at(T + '/luot'), luot(1, 101)), 'grab the pen at once');
    await set(an.at(T + '/net/100/0'), 'abc'); await denied(set(an.at(T + '/net/100/0'), 'abd'), 'rewrite a stroke'); await denied(set(an.at(T + '/net/100/1'), 'x'.repeat(901)), 'huge stroke'); await denied(set(an.at(T + '/net/99/1'), 'x'), 'stroke in an old turn');
    await denied(set(binh.at(T + '/net/100/1'), 'x'), 'scribble on the drawing'); await denied(set(chi.at(T + '/net/100/1'), 'x'), 'outsider scribble');
    await denied(set(an.at(T + '/trung/100/0'), serverTimestamp()), 'drawer guesses'); await denied(set(an.at(T + '/trung/100/1'), serverTimestamp()), 'guess for another'); await denied(set(binh.at(T + '/trung/100/1'), 5), 'fake guess time'); await denied(set(binh.at(T + '/trung/101/1'), serverTimestamp()), 'guess a later turn');
    await set(binh.at(T + '/trung/100/1'), serverTimestamp()); await denied(set(binh.at(T + '/trung/100/1'), serverTimestamp()), 'guess twice');
    await set(binh.at(T + '/doan/1'), { k: 100, t: 'con gà', n: 1 }); await denied(set(binh.at(T + '/doan/0'), { k: 100, t: 'con gà', n: 1 }), 'chat in another name'); await denied(set(binh.at(T + '/doan/1'), { k: 100, t: 'x'.repeat(41), n: 2 }), 'long guess'); await denied(set(chi.at(T + '/doan/2'), { k: 100, t: 'hi', n: 1 }), 'outsider guess');
    await doi(3300); await denied(set(binh.at(T + '/luot'), luot(1, 100)), 'same turn again'); await set(binh.at(T + '/luot'), luot(1, 101, { x: 225 })); await denied(set(an.at(T + '/net/100/2'), 'x'), 'draw after the turn');
    await denied(remove(chi.at(T + '/net/100')), 'outsider clears'); await remove(an.at(T + '/net/100')); await denied(remove(an.at(T + '/luot')), 'remove the turn'); await denied(remove(an.at(T + '/van')), 'remove a round');
    await set(an.at(T + '/nem/1/0'), { n: 2, q: 3, r: 1 }); await denied(set(an.at(T + '/nem/0/1'), { n: 2, q: 3, r: 1 }), 'throw in another name'); await denied(set(an.at(T + '/nem/0/0'), { n: 1, q: 1, r: 1 }), 'throw at yourself');
    // Tam sao thất bản: sổ chuyền tay. Chỗ của ai người đó viết, viết một lần; bước chỉ tiến từng nấc.
    {
        const M = 'choiBan/TAMSAB', ng = (who, n) => ({ u: who.uid, n }), nguoi = { 0: ng(an, 'A'), 1: ng(binh, 'B') };
        await admin(M, null); await denied(set(an.at(M), { ...moi(an), chuyen: { 1: { buoc: { s: 0, b: 5 } } } }), 'book planted at creation');
        await set(an.at(M), moi(an)); await set(binh.at(M + '/ghe/1'), seat(binh));
        const mo1 = { van: { r: 1, s: 3, b: serverTimestamp(), n: 3, t: 120, m: 'ts' }, 'chuyen/1/ng/0': nguoi[0], 'chuyen/1/ng/1': nguoi[1], 'chuyen/1/buoc': { s: 0, b: serverTimestamp() } };
        await denied(update(chi.at(M), mo1), 'outsider starts a chain'); await denied(update(an.at(M), { ...mo1, van: { ...mo1.van, m: 'khac' } }), 'unknown mode');
        await denied(set(an.at(M + '/chuyen/1/ng/0'), nguoi[0]), 'players before the round'); await update(an.at(M), mo1);
        await denied(set(an.at(M + '/van/m'), 'khac'), 'unknown game kind'); await denied(set(an.at(M + '/van/k'), 2), 'unknown word level'); await denied(set(an.at(M + '/chuyen/1/bai/20/0'), 'tx1'), 'step too far'); await denied(set(an.at(M + '/chuyen/1/ng/1'), ng(an, 'A')), 'retake a place'); await denied(set(chi.at(M + '/chuyen/1/ng/2'), ng(chi, 'C')), 'outsider joins the list');
        await set(an.at(M + '/chuyen/1/bai/0/0'), 'tbánh chưng'); await set(binh.at(M + '/chuyen/1/bai/0/1'), 'tcon dê');
        await denied(set(an.at(M + '/chuyen/1/bai/0/0'), 'tkhác'), 'rewrite an entry'); await denied(set(an.at(M + '/chuyen/1/bai/1/1'), 'tx1'), 'write in another place');
        await denied(set(chi.at(M + '/chuyen/1/bai/1/0'), 'tx1'), 'outsider writes'); await denied(set(an.at(M + '/chuyen/1/bai/1/0'), 'v' + 'x'.repeat(16000)), 'huge drawing'); await denied(set(an.at(M + '/chuyen/1/bai/1/0'), 'xyz'), 'unknown entry');
        await set(an.at(M + '/chuyen/1/bai/1/0'), 'v' + 'x'.repeat(15000));
        await denied(set(an.at(M + '/chuyen/1/buoc'), { s: 2, b: serverTimestamp() }), 'skip a step'); await denied(set(chi.at(M + '/chuyen/1/buoc'), { s: 1, b: serverTimestamp() }), 'outsider advances'); await denied(set(an.at(M + '/chuyen/1/buoc'), { s: 1, b: 5 }), 'fake step time');
        await set(binh.at(M + '/chuyen/1/buoc'), { s: 1, b: serverTimestamp() }); await denied(set(an.at(M + '/chuyen/1/buoc'), { s: 1, b: serverTimestamp() }), 'advance twice');
        await set(an.at(M + '/chuyen/1/mo'), { b: 0, i: 1 }); await denied(set(chi.at(M + '/chuyen/1/mo'), { b: 0, i: 2 }), 'outsider turns the page'); await denied(set(an.at(M + '/chuyen/1/mo'), { b: 9, i: 0 }), 'no such book');
        await set(binh.at(M + '/chuyen/1/cx/1'), { e: 2, n: 1, b: 0 }); await denied(set(binh.at(M + '/chuyen/1/cx/0'), { e: 2, n: 1, b: 0 }), 'react as another'); await denied(set(binh.at(M + '/chuyen/1/cx/1'), { e: 6, n: 2, b: 0 }), 'unknown reaction');
        await denied(set(an.at(M + '/chuyen/1/la'), 1), 'unknown node'); await denied(remove(chi.at(M + '/chuyen/1')), 'outsider throws the book away');
        await remove(binh.at(M + '/chuyen/1')); assert.equal((await get(an.at(M + '/chuyen'))).exists(), false); await admin(M, null);
    }
    // Du xuân: chỗ đứng và dáng gói trong một chuỗi 17 ký tự ở ghế của chính mình.
    const cho17 = '0a1b2c3d4e5f6g7h8'; await update(binh.at(T + '/ghe/1'), { p: cho17 }); assert.equal((await get(an.at(T + '/ghe/1/p'))).val(), cho17);
    for (const bad of ['', 'x', cho17 + '1', cho17.toUpperCase(), 'chữ có dấu dài 17', 17]) await denied(update(binh.at(T + '/ghe/1'), { p: bad }), 'bad position ' + bad); await denied(update(an.at(T + '/ghe/1'), { p: cho17 }), 'move another player');
    await denied(remove(an.at(T)), 'remove a table with others'); await denied(set(an.at(T + '/tao'), serverTimestamp()), 'reset table age');
    await remove(binh.at(T + '/ghe/1')); await remove(an.at(T)); assert.equal((await get(an.at(T))).exists(), false);
    // Bàn bỏ quên quá sáu giờ thì người khác dùng lại được mã.
    await admin(T, { tao: Date.now() - 7 * 36e5, tro: 've', ghe: { 0: { u: 'cu', n: 'Cũ', at: Date.now() - 7 * 36e5 } } }); await set(binh.at(T), moi(binh, 'xuan')); await admin(T, null);
    // Bàn bỏ hoang: banMo chỉ cho xem mã bàn quá một ngày, và ai cũng dọn giúp được; bàn còn mới thì không.
    const B = 'banMo/' + code, gio = 36e5, chu = tuoi => String(Date.now() - tuoi), cu = (who, tuoi, n = 5) => query(who.at('banMo'), orderByValue(), endAt(chu(tuoi)), limitToFirst(n));
    await denied(set(an.at(B), chu(0)), 'list a table that does not exist');
    await set(an.at(T), moi(an)); for (const bad of [Date.now(), chu(gio), chu(-gio), 'x', '9'.repeat(13)]) await denied(set(an.at(B), bad), 'bad opening time ' + bad);
    await denied(set(khach.at(B), chu(0)), 'signed-out listing'); await set(an.at(B), chu(0));
    await denied(get(an.at('banMo')), 'list open tables'); await denied(get(query(an.at('banMo'), orderByValue(), limitToFirst(5))), 'list without an age'); await denied(get(cu(an, gio)), 'list recent tables'); await denied(get(cu(an, 48 * gio, 50)), 'list too many'); await denied(get(cu(khach, 48 * gio)), 'signed-out list');
    await denied(remove(binh.at(B)), 'hide a live table from cleaning'); await denied(update(binh.at('/'), { [T]: null, [B]: null }), 'clean a live table');
    await admin(T, { tao: Date.now() - 23 * gio, tro: 've', ghe: { 3: { u: 'cu', n: 'Cũ', at: 5 } } }); await denied(remove(binh.at(T)), 'clean a table younger than a day');
    await admin(T, { tao: Date.now() - 26 * gio, tro: 've', ghe: { 3: { u: 'cu', n: 'Cũ', at: 5 } }, net: { 100: { 0: 'abc' } } }); await admin(B, chu(26 * gio));
    // Người lạ biết mã nhờ danh sách dọn thì cũng không được xem tên hay nét vẽ còn sót trong bàn đó.
    await denied(get(chi.at(T)), 'read an abandoned table'); await denied(get(chi.at(T + '/net')), 'read abandoned drawings');
    assert.equal((await get(cu(chi, 25 * gio))).hasChild(code), true); await update(chi.at('/'), { [T]: null, [B]: null });
    assert.equal((await get(chi.at(T))).exists(), false); assert.equal((await get(cu(chi, 25 * gio))).hasChild(code), false);
    await admin(B, chu(26 * gio)); await remove(chi.at(B)); // còn sót mã mà bàn đã mất thì cũng dọn được
    // Máy vào bàn đã quá hạn bị từ chối đọc: phải báo bàn đã đóng, không bảo người ta đi kiểm tra mạng.
    const cam = async () => { throw new Error('Permission denied'); }, nhanh = { get: cam, child: () => nhanh };
    const ChoiBan = vm.runInNewContext(fs.readFileSync('choi-ban.js', 'utf8') + ';ChoiBan', { RoomService: { connect: async () => {}, hold: async () => () => {} }, auth: { currentUser: { uid: 'u' } }, db: { ref: () => nhanh }, crypto: globalThis.crypto });
    await assert.rejects(ChoiBan.vaoBan('ABCDEF', 've', 'Tí'), /hơn một ngày/);
    await Promise.all([an, binh, chi, khach].map(c => deleteApp(c.app))); console.log('Choi ban: ok'); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
