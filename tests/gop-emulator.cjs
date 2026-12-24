// Runs inside the Firebase emulator (npm run test:rooms). Checks hoiBan rules for live fruit tables.
const assert = require('node:assert/strict');
const { initializeApp, deleteApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously } = require('@firebase/auth');
const { getDatabase, connectDatabaseEmulator, ref, get, set, update, remove, serverTimestamp } = require('@firebase/database');
const projectId = process.env.GCLOUD_PROJECT || 'demo-lixi';
assert.equal(projectId, 'demo-lixi');
async function client(name, signIn = true) {
    const app = initializeApp({ apiKey: 'demo-key', authDomain: `${projectId}.firebaseapp.com`, databaseURL: `https://${projectId}.firebaseio.com`, projectId }, 'gop-' + name), auth = getAuth(app), db = getDatabase(app);
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); connectDatabaseEmulator(db, '127.0.0.1', 9000);
    if (signIn) await signInAnonymously(auth);
    return { app, uid: auth.currentUser?.uid, at: path => ref(db, path) };
}
const denied = async (action, label) => { try { await action; } catch (error) { assert.match(String(error.code || error.message), /permission.?denied/i, label); return; } assert.fail(label + ': expected rejection'); };
const admin = (path, data) => fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-lixi`, { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify(data) }).then(r => assert.equal(r.ok, true));
(async () => {
    const [an, binh, chi, khach] = await Promise.all([client('an'), client('binh'), client('chi'), client('khach', false)]);
    const seat = (who, extra) => ({ u: who.uid, n: 'Tí', at: serverTimestamp(), r: 0, s: 0, h: 0, b: 0, o: 0, ...extra });
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ', code = Array.from({ length: 6 }, () => letters[Math.floor(Math.random() * 24)]).join(''), T = 'hoiBan/' + code;
    await denied(set(khach.at(T), { tao: serverTimestamp(), ghe: { 0: seat(an) } }), 'signed-out create');
    await denied(set(an.at('hoiBan/abc123'), { tao: serverTimestamp(), ghe: { 0: seat(an) } }), 'bad code');
    await denied(set(an.at(T), { tao: 5, ghe: { 0: seat(an) } }), 'fake creation time');
    await denied(set(an.at(T), { tao: serverTimestamp(), ghe: { 0: seat(binh) } }), 'create for another person');
    await denied(set(an.at(T), { tao: serverTimestamp(), ghe: { 0: seat(an) }, rac: 'x' }), 'unknown field');
    await set(an.at(T), { tao: serverTimestamp(), ghe: { 0: seat(an) } });
    await denied(get(an.at('hoiBan')), 'list every table'); await denied(get(khach.at(T)), 'signed-out read');
    assert.equal((await get(binh.at(T))).val().ghe[0].n, 'Tí');
    await denied(set(binh.at(T), { tao: serverTimestamp(), ghe: { 0: seat(binh) } }), 'take over a fresh table');
    await denied(set(binh.at(T + '/van'), { r: 1, s: 1, b: serverTimestamp() }), 'start without a seat');
    await denied(set(binh.at(T + '/ghe/0'), seat(binh)), 'taken seat'); await denied(set(binh.at(T + '/ghe/8'), seat(binh)), 'ninth seat');
    await denied(set(binh.at(T + '/ghe/1'), seat(binh, { n: 'x'.repeat(21) })), 'long name'); await denied(set(binh.at(T + '/ghe/1'), seat(binh, { la: 1 })), 'unknown seat field');
    await set(binh.at(T + '/ghe/1'), seat(binh));
    await update(binh.at(T + '/ghe/1'), { r: 1, s: 120, h: 40, b: 3, o: 0 });
    for (const bad of [{ s: 100000 }, { s: -1 }, { s: 1.5 }, { s: '9' }, { h: 101 }, { b: 11 }, { o: true }]) await denied(update(binh.at(T + '/ghe/1'), bad), 'bad status ' + JSON.stringify(bad));
    await denied(update(an.at(T + '/ghe/1'), { s: 1 }), 'change another score'); await denied(remove(an.at(T + '/ghe/1')), 'remove another player');
    await set(binh.at(T + '/van'), { r: 1, s: 7, b: serverTimestamp() });
    await denied(set(an.at(T + '/van'), { r: 2, s: 7, b: serverTimestamp() }), 'restart at once');
    await denied(remove(an.at(T + '/van')), 'remove a round');
    await set(an.at(T + '/nem/1/0'), { n: 2, q: 3, r: 1 });
    await denied(set(an.at(T + '/nem/0/1'), { n: 2, q: 3, r: 1 }), 'throw in another name'); await denied(set(chi.at(T + '/nem/1/2'), { n: 2, q: 3, r: 1 }), 'throw without a seat');
    await denied(set(an.at(T + '/nem/0/0'), { n: 1, q: 1, r: 1 }), 'throw at yourself'); await denied(set(an.at(T + '/nem/1/0'), { n: 501, q: 3, r: 1 }), 'too many');
    await denied(remove(an.at(T)), 'remove a table with others'); await denied(set(an.at(T + '/tao'), serverTimestamp()), 'reset table age');
    await remove(binh.at(T + '/ghe/1')); await remove(an.at(T)); assert.equal((await get(an.at(T))).exists(), false);
    // Bàn bỏ quên quá sáu giờ thì người khác dùng lại được mã.
    await admin(T, { tao: Date.now() - 7 * 36e5, ghe: { 0: { u: 'cu', n: 'Cũ', at: Date.now() - 7 * 36e5 } } });
    await set(binh.at(T), { tao: serverTimestamp(), ghe: { 0: seat(binh) } });
    // Tám người vào cùng lúc, mỗi người một ghế.
    const crowd = await Promise.all(Array.from({ length: 7 }, (_, i) => client('dong' + i)));
    await Promise.all(crowd.map(async who => { for (let i = 0; i < 8; i++) try { await set(who.at(`${T}/ghe/${i}`), seat(who)); return; } catch { /* Ghế có người, thử ghế kế. */ } throw new Error('no seat'); }));
    assert.equal(new Set(Object.values((await get(an.at(T + '/ghe'))).val()).map(s => s.u)).size, 8);
    await denied(get(an.at('bankInfos')), 'bank info stays closed'); await denied(get(an.at('rooms')), 'rooms stay closed');
    await admin(T, null); await Promise.all([an, binh, chi, khach, ...crowd].map(c => deleteApp(c.app)));
    console.log('Gop qua tables: ok'); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
