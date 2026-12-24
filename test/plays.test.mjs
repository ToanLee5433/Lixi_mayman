// Chạy: npm test (cần Java, Firebase Database emulator tự tải về lần đầu)
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/database';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const CODE = '123456';
const TIMESTAMP = firebase.database.ServerValue.TIMESTAMP;
firebase.setLogLevel('silent');
let env;

// Nạp đúng app.js của trang web, mỗi người dùng một bản riêng nối vào emulator
function client(uid, provider = 'anonymous') {
    const db = env.authenticatedContext(uid, { firebase: { sign_in_provider: provider } }).database();
    const quiet = { ...console, warn() { }, error() { } };
    const ctx = vm.createContext({ db, firebase, crypto, console: quiet, setTimeout, clearTimeout, document: { addEventListener() { } }, window: {} });
    const { Storage, App } = vm.runInContext(read('app.js') + ';({ Storage, App })', ctx);
    return { uid, db, Storage, App };
}
const prize = (name, value, weight = 10) => ({ name, value, weight });
async function makeRoom(extra = {}) {
    const host = client('host', 'password');
    const room = { code: CODE, name: 'Tết', mode: 'wheel', maxTurns: 1, isOpen: true, removePrizeOnWin: false, ownerId: 'host', createdAt: new Date().toISOString(), prizes: [prize('10k', 10000), prize('20k', 20000)], ...extra };
    assert.equal(await host.Storage.createRoom(CODE, room), true);
    return host;
}
async function join(uid, name = uid) {
    const c = client(uid); c.name = name;
    assert.equal(await c.Storage.addPlayer(CODE, uid, name), true);
    c.play = () => c.Storage.playTurn(CODE, { uid, name: c.name });
    return c;
}

before(async () => {
    const [host, port] = (process.env.FIREBASE_DATABASE_EMULATOR_HOST || '127.0.0.1:9000').split(':');
    env = await initializeTestEnvironment({ projectId: 'demo-lixi', database: { host, port: +port, rules: read('database.rules.json') } });
});
beforeEach(() => env.clearDatabase());
after(() => env.cleanup());

test('đổi tên không có thêm lượt', async () => {
    const host = await makeRoom(), an = await join('an', 'An');
    assert.ok((await an.play()).prize);
    an.name = 'Tên khác';
    assert.equal((await an.play()).error, 'Hết lượt!');
    // Gọi thẳng cơ sở dữ liệu cũng không đổi được tên hay chơi thêm
    await assertFails(an.db.ref(`games/${CODE}/players/an/name`).set('Tên khác'));
    await assertFails(an.db.ref(`games/${CODE}/players/an`).remove());
    await assertFails(an.db.ref(`games/${CODE}`).update({ 'plays/1': { uid: 'an', playerName: 'An', slot: 1, turn: 1, bonus: 0, time: TIMESTAMP }, 'turns/an/1': 1 }));
    await assertFails(an.db.ref(`games/${CODE}`).update({ 'plays/1': { uid: 'an', playerName: 'An', slot: 1, turn: 0, bonus: 0, time: TIMESTAMP }, 'turns/an/0': 1 }));
    assert.equal((await host.Storage.getRoom(CODE)).history.length, 1);
});

test('hai người chơi cùng lúc đều được lưu', async () => {
    const host = await makeRoom(), a = await join('a'), b = await join('b');
    const [ra, rb] = await Promise.all([a.play(), b.play()]);
    const h = (await host.Storage.getRoom(CODE)).history;
    assert.deepEqual([...h.map(x => x.uid)].sort(), ['a', 'b']);
    assert.equal(h.find(x => x.uid === 'a').prizeName, ra.prize.name);
    assert.equal(h.find(x => x.uid === 'b').prizeName, rb.prize.name);
});

test('30 người chơi cùng lúc đều được lưu, chủ phòng khoá/mở phòng không làm mất kết quả', async () => {
    const host = await makeRoom();
    const all = await Promise.all(Array.from({ length: 30 }, (_, i) => join('p' + i)));
    const res = await Promise.all([...all.map(c => c.play()), host.Storage.updateRoom(CODE, { name: 'Đổi tên phòng' })]);
    assert.deepEqual(res.slice(0, 30).filter(r => r.error), []);
    const r = await host.Storage.getRoom(CODE);
    assert.equal(new Set(r.history.map(x => x.uid)).size, 30);
    assert.equal(r.players.length, 30);
});

test('một người mở hai tab cũng chỉ có một lượt', async () => {
    const host = await makeRoom(), a = await join('a'), tab2 = client('a');
    await Promise.all([a.play(), tab2.Storage.playTurn(CODE, { uid: 'a', name: 'a' })]);
    assert.equal((await host.Storage.getRoom(CODE)).history.length, 1);
});

test('không xem trước, không tự chọn, không sửa được giải', async () => {
    await makeRoom(); const a = await join('a');
    await assertFails(a.db.ref(`draws/${CODE}`).once('value'));
    await assertFails(a.db.ref(`draws/${CODE}/0`).once('value'));
    await assertFails(a.db.ref(`draws/${CODE}/0`).set({ name: '500k', value: 500000 }));
    const claim = { uid: 'a', playerName: 'a', slot: 0, turn: 0, bonus: 0, time: TIMESTAMP };
    const at = (slot, extra) => a.db.ref(`games/${CODE}`).update({ ['plays/' + slot]: { ...claim, slot, ...extra }, 'turns/a/0': slot });
    await assertFails(at(0, { prizeName: '500k', value: 500000 }));
    await assertFails(at(0, { bonus: 5 }));
    await assertFails(at(0, { uid: 'b' }));
    await assertFails(at(0, { playerName: 'Người khác' }));
    await assertFails(at(3));
    await assertFails(a.db.ref(`games/${CODE}/plays/0`).set(claim)); // thiếu mục turns
    await assertSucceeds(at(0));
    await assertFails(a.db.ref(`games/${CODE}/plays/0`).update({ prizeName: '500k', value: 500000 }));
    await assertFails(a.db.ref(`games/${CODE}/plays/0`).remove());
    const { prize: won } = await a.play();
    await assertFails(a.db.ref(`games/${CODE}/plays/0`).update({ prizeName: won.name === '10k' ? '20k' : '10k' }));
    await assertFails(a.db.ref(`games/${CODE}/turns/a/0`).remove());
    await assertFails(a.db.ref(`games/${CODE}`).remove());
});

test('người chơi không sửa được phòng', async () => {
    await makeRoom(); const a = await join('a');
    await assertFails(a.db.ref(`rooms/${CODE}/maxTurns`).set(99));
    await assertFails(a.db.ref(`rooms/${CODE}/ownerId`).set('a'));
    await assertFails(a.db.ref(`rooms/${CODE}`).remove());
});

test('rớt mạng sau khi dùng lượt: chơi tiếp đúng lượt đó', async () => {
    const host = await makeRoom(), a = await join('a');
    const finish = a.Storage.finishPlay; let calls = 0;
    a.Storage.finishPlay = async () => { calls++; throw new Error('offline'); };
    a.Storage.pause = async () => { };
    assert.ok((await a.play()).error); assert.ok(calls > 0);
    a.Storage.finishPlay = finish;
    let r = await host.Storage.getRoom(CODE);
    assert.equal(r.pending.length, 1); assert.equal(r.history.length, 0);
    assert.ok((await a.play()).prize);
    r = await host.Storage.getRoom(CODE);
    assert.equal(r.pending.length, 0); assert.equal(r.history.length, 1);
});

test('chủ phòng ghi nốt được kết quả của người bị rớt mạng', async () => {
    const host = await makeRoom(), a = await join('a');
    a.Storage.finishPlay = async () => { throw new Error('offline'); }; a.Storage.pause = async () => { };
    await a.play();
    await host.Storage.finishPlay(CODE, 0);
    assert.equal((await host.Storage.getRoom(CODE)).history[0].uid, 'a');
});

test('"Thêm 1 lượt" (value -1) chỉ cộng cho người trúng', async () => {
    await makeRoom({ prizes: [prize('Thêm 1 lượt', -1), prize('Thêm 1 lượt', -1)] });
    const a = await join('a'), b = await join('b');
    const first = await a.play();
    assert.equal(a.Storage.turnsLeft(first.room, { uid: 'a' }), 1);
    assert.equal(b.Storage.turnsLeft(first.room, { uid: 'b' }), 1);
    assert.ok((await a.play()).prize); assert.ok((await a.play()).prize);
});

test('mỗi giải một lần: không trùng giải khi nhiều người chơi cùng lúc, hết giải thì dừng', async () => {
    const host = await makeRoom({ removePrizeOnWin: true, prizes: ['A', 'B', 'C', 'D'].map((n, i) => prize(n, (i + 1) * 1000)) });
    const all = await Promise.all(Array.from({ length: 6 }, (_, i) => join('p' + i)));
    const res = await Promise.all(all.map(c => c.play()));
    assert.deepEqual(res.filter(r => r.prize).map(r => r.prize.name).sort(), ['A', 'B', 'C', 'D']);
    assert.equal(res.filter(r => r.error === 'Đã hết giải thưởng!').length, 2);
    assert.equal((await host.Storage.getRoom(CODE)).prizes.length, 0);
});

test('mỗi giải một lần: giải cuối đang chờ ghi thì không bốc lại giải đó', async () => {
    const host = await makeRoom({ removePrizeOnWin: true, prizes: [prize('A', 1000)] });
    const a = await join('a'), b = await join('b');
    a.Storage.finishPlay = async () => { throw new Error('offline'); }; a.Storage.pause = async () => { };
    await a.play();
    await host.Storage.ensureDeck(CODE);
    assert.equal((await host.Storage.getRoom(CODE)).deckTo, 1);
    assert.equal((await b.play()).error, 'Đã hết giải thưởng!');
});

test('chủ phòng đổi giải trong lúc có người trúng: giải đã trúng không quay lại', async () => {
    const list = ['A', 'B', 'C'].map(n => prize(n, 1000));
    const host = await makeRoom({ removePrizeOnWin: true, prizes: list });
    const a = await join('a'), won = (await a.play()).prize.name;
    // Chủ phòng mở phần cài đặt trước khi a trúng, nên danh sách đang sửa vẫn còn giải đó
    assert.equal(await host.Storage.savePrizes(CODE, { removePrizeOnWin: true, maxTurns: 5 }, [...list, prize('D', 5000)], new Set()), true);
    const names = [];
    for (let i = 0; i < 3; i++) names.push((await a.play()).prize.name);
    assert.equal(names.includes(won), false);
    assert.deepEqual([...names, won].sort(), ['A', 'B', 'C', 'D']);
});

test('đổi giải và chơi đồng thời: mọi lượt đều được lưu', async () => {
    const host = await makeRoom();
    const all = await Promise.all(Array.from({ length: 8 }, (_, i) => join('p' + i)));
    const res = await Promise.all([...all.map(c => c.play()), host.Storage.savePrizes(CODE, { removePrizeOnWin: false }, [prize('50k', 50000), prize('50k', 50000)], new Set())]);
    assert.equal(res.pop(), true); assert.equal(res.every(r => r.prize), true);
    const late = await join('late');
    assert.equal((await late.play()).prize.name, '50k');
});

test('phòng khoá, hết hạn, hoặc vừa đặt lại', async () => {
    const host = await makeRoom(), a = await join('a');
    await host.Storage.updateRoom(CODE, { isOpen: false });
    assert.equal((await a.play()).error, 'Phòng đã khoá');
    await host.Storage.updateRoom(CODE, { isOpen: true, expiresAt: Date.now() - 1000 });
    await assertFails(a.db.ref(`games/${CODE}`).update({ 'plays/0': { uid: 'a', playerName: 'a', slot: 0, turn: 0, bonus: 0, time: TIMESTAMP }, 'turns/a/0': 0 }));
    await host.Storage.updateRoom(CODE, { expiresAt: null });
    assert.ok((await a.play()).prize);
    assert.equal(await host.Storage.resetRoom(CODE), true);
    assert.equal((await a.play()).error, 'Phòng vừa được đặt lại, vui lòng vào lại');
    await a.Storage.addPlayer(CODE, 'a', 'a');
    assert.ok((await a.play()).prize);
});

test('phòng tạo trước bản cập nhật vẫn dùng được, giữ lịch sử cũ', async () => {
    await env.withSecurityRulesDisabled(c => c.database().ref('rooms/' + CODE).set({
        code: CODE, name: 'Cũ', mode: 'wheel', maxTurns: 1, isOpen: true, ownerId: 'host', createdAt: new Date().toISOString(),
        prizes: [prize('10k', 10000), prize('20k', 20000)], players: [{ name: 'Cũ', uid: 'old' }], history: [{ playerName: 'Cũ', uid: 'old', prizeName: '10k', value: 10000, time: new Date().toISOString() }]
    }));
    const host = client('host', 'password');
    assert.equal(await host.Storage.ensureDeck(CODE), true);
    const old = await join('old', 'Cũ');
    assert.equal((await old.play()).error, 'Hết lượt!');
    const a = await join('a'); assert.ok((await a.play()).prize);
    assert.equal((await host.Storage.getRoom(CODE)).history.length, 2);
});

test('giải bốc sẵn theo đúng tỉ lệ và tự bổ sung khi sắp hết', async () => {
    const host = await makeRoom({ prizes: [prize('hiếm', 1, 10), prize('thường', 0, 90)] });
    const deck = host.Storage.buildDeck.call({ ...host.Storage, DECK_SIZE: 20000 }, [prize('hiếm', 1, 10), prize('thường', 0, 90)], false);
    const share = deck.filter(p => p.name === 'hiếm').length / deck.length;
    assert.ok(share > 0.085 && share < 0.115, 'tỉ lệ ' + share);
    await host.db.ref(`rooms/${CODE}/deckTo`).set(50);
    await host.Storage.ensureDeck(CODE);
    assert.equal((await host.Storage.getRoom(CODE)).deckTo, 550);
});
