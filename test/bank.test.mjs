// Ai đọc, ghi được thông tin ngân hàng. Chạy: npm test
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { after, before, beforeEach, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { get, ref, remove, set, update } from 'firebase/database';

const CODE = '123456';
const ROOM = `rooms/${CODE}`;
const BANK = `bankInfos/${CODE}`;
const guest = { firebase: { sign_in_provider: 'anonymous' } };

const room = (extra = {}) => ({
    code: CODE, name: 'Tết', mode: 'wheel', maxTurns: 1, isOpen: true, ownerId: 'host',
    prizes: [{ name: '50,000d', weight: 1, value: 50000 }, { name: '10,000d', weight: 1, value: 10000 }],
    ...extra
});
const players = Object.fromEntries(['an', 'binh', 'eve'].map(u => [u, { name: 'An', joinedAt: 1 }]));
const bank = (uid, extra = {}) => ({
    uid, playerName: 'An', bankName: 'VCB', bankAccount: '0123456789', bankHolder: 'NGUYEN VAN AN',
    time: '2027-02-06T00:00:00.000Z', ...extra
});

let env;
const as = uid => (uid ? env.authenticatedContext(uid, uid === 'host' ? {} : guest) : env.unauthenticatedContext()).database();
const seed = data => env.withSecurityRulesDisabled(c => update(ref(c.database()), data));

before(async () => {
    env = await initializeTestEnvironment({
        projectId: 'demo-lixi-bank',
        database: { rules: readFileSync(new URL('../database.rules.json', import.meta.url), 'utf8') }
    });
});
beforeEach(async () => {
    await env.clearDatabase();
    await seed({ [ROOM]: room(), [`games/${CODE}/players`]: players, [`${BANK}/an`]: bank('an') });
});
after(() => env?.cleanup());

// ---------- Đọc thông tin ngân hàng ----------
test('chủ phòng đọc được mọi thông tin ngân hàng của phòng mình', async () => {
    await assertSucceeds(get(ref(as('host'), BANK)));
});
test('người chưa đăng nhập không đọc được thông tin ngân hàng', async () => {
    await assertFails(get(ref(as(null), BANK)));
    await assertFails(get(ref(as(null), `${BANK}/an`)));
});
test('người chơi khác có mã phòng không đọc được thông tin ngân hàng', async () => {
    await assertFails(get(ref(as('eve'), BANK)));
    await assertFails(get(ref(as('eve'), `${BANK}/an`)));
});
test('chủ của phòng khác không đọc được thông tin ngân hàng', async () => {
    await seed({ 'rooms/999999': room({ code: '999999', ownerId: 'eve' }) });
    await assertFails(get(ref(as('eve'), BANK)));
});
test('người chơi chỉ đọc lại được thông tin của chính mình', async () => {
    await assertSucceeds(get(ref(as('an'), `${BANK}/an`)));
    await assertFails(get(ref(as('an'), BANK)));
});

// ---------- Ghi thông tin ngân hàng ----------
test('người chơi gửi và sửa được thông tin của chính mình', async () => {
    await assertSucceeds(set(ref(as('binh'), `${BANK}/binh`), bank('binh')));
    await assertSucceeds(set(ref(as('binh'), `${BANK}/binh`), bank('binh', { bankAccount: '999' })));
});
test('người chơi gửi được chỉ ảnh QR', async () => {
    await assertSucceeds(set(ref(as('binh'), `${BANK}/binh`),
        bank('binh', { bankName: '', bankAccount: '', bankHolder: '', qrImage: 'data:image/png;base64,AAAA' })));
});
test('không ai sửa, xoá hay gửi thay được thông tin của người khác', async () => {
    for (const uid of [null, 'eve']) {
        await assertFails(set(ref(as(uid), `${BANK}/an`), bank('an', { bankAccount: '666' })));
        await assertFails(remove(ref(as(uid), `${BANK}/an`)));
        await assertFails(remove(ref(as(uid), BANK)));
        await assertFails(set(ref(as(uid), `${BANK}/binh`), bank('binh')));
    }
});
test('không giả uid của người khác trong nội dung gửi', async () => {
    await assertFails(set(ref(as('eve'), `${BANK}/eve`), bank('an')));
});
test('người chơi không giả được mục dữ liệu cũ', async () => {
    const { uid, ...old } = bank('an');
    await assertFails(set(ref(as('eve'), `${BANK}/old9`), old));
    await assertFails(set(ref(as('eve'), `${BANK}/eve`), old));
});
test('không gửi được dưới tên khác với tên đã vào phòng', async () => {
    await assertFails(set(ref(as('eve'), `${BANK}/eve`), bank('eve', { playerName: 'Bình' })));
});
test('chưa vào phòng thì không gửi được', async () => {
    await assertFails(set(ref(as('la'), `${BANK}/la`), bank('la')));
});
test('không gửi được dữ liệu sai dạng', async () => {
    const mine = ref(as('eve'), `${BANK}/eve`);
    await assertFails(set(mine, bank('eve', { qrImage: 'javascript:alert(1)' })));
    await assertFails(set(mine, bank('eve', { playerName: 'x'.repeat(200) })));
    await assertFails(set(mine, bank('eve', { bankAccount: 'x'.repeat(200) })));
    await assertFails(set(mine, bank('eve', { la: 'trường lạ' })));
});
test('không gửi được vào phòng không tồn tại', async () => {
    await assertFails(set(ref(as('an'), 'bankInfos/000000/an'), bank('an')));
});

// ---------- Không chiếm được quyền chủ phòng ----------
test('người chơi không đổi được chủ phòng để đọc thông tin ngân hàng', async () => {
    await assertFails(set(ref(as('eve'), ROOM), room({ ownerId: 'eve' })));
    await assertFails(set(ref(as('eve'), `${ROOM}/ownerId`), 'eve'));
    await assertFails(remove(ref(as('eve'), `${ROOM}/ownerId`)));
});
test('người chơi không ghi đè được phòng', async () => {
    await assertFails(set(ref(as('eve'), ROOM), room({ name: 'Bị sửa' })));
    await assertFails(set(ref(as('eve'), `${ROOM}/prizes`), null));
});
test('người chơi không xoá được phòng', async () => {
    await assertFails(remove(ref(as('eve'), ROOM)));
});
test('không tạo được phòng đứng tên người khác', async () => {
    await assertFails(set(ref(as('eve'), 'rooms/222222'), room({ code: '222222' })));
});
test('không tạo lại được phòng đã xoá khi còn thông tin ngân hàng cũ', async () => {
    await seed({ [ROOM]: null });
    await assertFails(set(ref(as('eve'), ROOM), room({ ownerId: 'eve' })));
});

// ---------- Dữ liệu cũ nằm trong phòng ----------
test('phòng còn thông tin ngân hàng kiểu cũ chỉ chủ phòng đọc được', async () => {
    await seed({ [`${ROOM}/bankInfos`]: { old1: bank('an') } });
    await assertFails(get(ref(as(null), ROOM)));
    await assertFails(get(ref(as('eve'), ROOM)));
    await assertFails(get(ref(as('eve'), `${ROOM}/bankInfos`)));
    await assertSucceeds(get(ref(as('host'), ROOM)));
});
test('chủ phòng chuyển được thông tin kiểu cũ sang chỗ mới', async () => {
    const { uid, ...old } = bank('an');
    await seed({ [`${ROOM}/bankInfos`]: { old1: old } });
    await assertSucceeds(update(ref(as('host')), { [`${BANK}/old1`]: old, [`${ROOM}/bankInfos`]: null }));
    await assertSucceeds(get(ref(as(null), ROOM)));
});
test('không ghi thêm được thông tin ngân hàng vào phòng', async () => {
    await assertFails(set(ref(as('an'), `${ROOM}/bankInfos/x`), bank('an')));
});

// ---------- Chủ phòng và người vào phòng ----------
test('tạo phòng, khoá phòng và xoá phòng cùng thông tin ngân hàng', async () => {
    await assertSucceeds(set(ref(as('host'), 'rooms/222222'), room({ code: '222222' })));
    await assertSucceeds(set(ref(as('host'), ROOM), room({ isOpen: false })));
    await assertSucceeds(update(ref(as('host')), { [ROOM]: null, [BANK]: null }));
});
test('ai có mã phòng cũng đọc được phòng để vào chơi', async () => {
    await assertSucceeds(get(ref(as(null), ROOM)));
});

// ---------- Storage trong app.js ----------
function storage(uid) {
    const db = env.authenticatedContext(uid).database();
    const ctx = vm.createContext({ db, console: { ...console, error() { } }, document: { addEventListener() { } }, window: {} });
    return vm.runInContext(readFileSync(new URL('../app.js', import.meta.url), 'utf8') + ';Storage', ctx);
}
const infosOf = code => new Promise(res => { const S = storage('host'); S.onBankInfoChange(code, v => { S.offBankInfoChange(code); res(v); }); });

test('gửi thông tin: chủ phòng nhận được, gửi lại thì thay bản cũ của chính mình', async () => {
    const { uid, ...info } = bank('binh');
    await storage('binh').sendBankInfo(CODE, 'binh', info);
    await storage('binh').sendBankInfo(CODE, 'binh', { ...info, bankAccount: '999' });
    const mine = (await infosOf(CODE)).filter(b => b.uid === 'binh');
    assert.deepEqual([...mine.map(b => b.bankAccount)], ['999']);
});
test('người trùng tên không nhận thay được tiền', async () => {
    const S = storage('host'), infos = [bank('eve', { bankAccount: '666' }), bank('an')];
    assert.equal(S.bankInfoOf(infos, { uid: 'an', playerName: 'An' }).bankAccount, '0123456789');
    assert.equal(S.bankInfoOf([infos[0]], { uid: 'an', playerName: 'An' }), undefined);
});
test('xoá phòng thì xoá luôn thông tin ngân hàng', async () => {
    assert.equal(await storage('host').deleteRoom(CODE), true);
    await env.withSecurityRulesDisabled(async c => assert.equal((await get(ref(c.database(), BANK))).exists(), false));
});
test('mở bảng điều khiển chuyển dữ liệu cũ ra khỏi phòng', async () => {
    const { uid, ...old } = bank('an', { playerName: 'Cũ' });
    await seed({ [`${ROOM}/bankInfos`]: { k: old } });
    assert.equal(await storage('host').moveOldBankInfos(CODE, { k: old }), true);
    assert.ok((await infosOf(CODE)).some(b => b.playerName === 'Cũ'));
    await assertSucceeds(get(ref(as('eve'), ROOM)));
});
