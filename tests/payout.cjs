// Run with node tests/payout.cjs. Checks what a player is allowed to send, offline.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Payout = vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '..', 'payout.js'), 'utf8') + '\nPayout', {}, { filename: 'payout.js' }
);
const ok = { bankName: 'Vietcombank', bankAccount: '0123 456 789', bankHolder: 'NGUYEN VAN AN', hasQR: false };
const error = change => Payout.check({ ...ok, ...change }).error || '';

assert.equal(Payout.check(ok).error, undefined);
assert.equal(Payout.check(ok).bankAccount, '0123456789', 'spaces are removed from the account');
assert.match(error({ bankHolder: '' }), /đủ 3/);
assert.equal(Payout.check({ bankName: '', bankAccount: '', bankHolder: '', hasQR: true }).error, undefined);

// A number printed on a card is not an account number and must never be sent.
for (const card of ['9704 0000 0000 0018', '4111-1111-1111-1111', '5555555555554444']) {
    assert.match(error({ bankAccount: card }), /số in trên thẻ/, card);
    assert.match(error({ bankAccount: card, hasQR: true }), /số in trên thẻ/, 'also next to a QR image');
}
assert.equal(error({ bankAccount: '1903 1234 5678 9012' }), '', 'long account numbers are still accepted');

// Secrets in any field stop the form.
for (const text of ['OTP 123456', 'mật khẩu abc', 'mat khau abc', 'CVV 123']) {
    for (const field of ['bankName', 'bankAccount', 'bankHolder']) assert.match(error({ [field]: text }), /OTP/, field + ': ' + text);
}
assert.equal(error({ bankHolder: 'TRAN THI OTPA' }), '');
assert.match(error({ bankAccount: '<b>12' }), /Số tài khoản/);

assert.equal(Payout.mask('0123456789'), '•••• 6789');
assert.equal(Payout.mask('123'), '•••');
assert.equal(Payout.mask(''), '');
console.log('Payout checks passed offline.');

// Tên giải gõ kiểu người Việt: nhận ra tiền thì mới tính vào tổng, mã chuyển khoản và phiếu nhận.
for (const [name, value] of [
    ['50k', 50000], ['50K', 50000], ['100 nghìn', 100000], ['500 ngàn', 500000], ['50.000đ', 50000], ['200.000 ₫', 200000], ['200.000\u00a0₫', 200000],
    ['20000', 20000], ['1.000k', 1000000], ['1.000.000 đồng', 1000000], ['100.000 VNĐ', 100000], ['1tr', 1000000], ['1 triệu', 1000000], ['2 củ', 2000000],
    ['1,5tr', 1500000], ['1.5 triệu', 1500000], ['1,250tr', 1250000], ['1tr5', 1500000], ['2tr250', 2250000], ['2,5k', 2500], ['1,000k', 1000000],
    ['1tr50', 0], ['Chúc may mắn', 0], ['Lời chúc 2027', 0], ['1 củ khoai', 0], ['5 trứng', 0], ['', 0]
]) assert.equal(Payout.amount(name), value, JSON.stringify(name));

// VietQR: the text is checked against the published field layout, field by field, and its checksum.
{
    const read = text => {
        const out = {};
        for (let i = 0; i < text.length;) { const size = Number(text.slice(i + 2, i + 4)); out[text.slice(i, i + 2)] = text.slice(i + 4, i + 4 + size); i += 4 + size; }
        return out;
    };
    assert.equal(Payout.crc16('123456789'), '29B1', 'CRC-16/CCITT-FALSE check value');
    const text = Payout.vietqr({ bankName: 'Vietcombank', bankAccount: '0123456789', amount: 150000, note: 'Lì xì Tết phòng 7292435' });
    const top = read(text), napas = read(top['38']), target = read(napas['01']);
    assert.deepEqual([top['00'], top['01'], top['53'], top['54'], top['58']], ['01', '12', '704', '150000', 'VN']);
    assert.deepEqual([napas['00'], napas['02'], target['00'], target['01']], ['A000000727', 'QRIBFTTA', '970436', '0123456789']);
    assert.equal(read(top['62'])['08'], 'Li xi Tet phong 7292435');
    assert.equal(top['63'], Payout.crc16(text.slice(0, -4)));
    // Every bank offered in the form has a code, except the wallets, which bank apps cannot reach by account number.
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    const offered = [...html.match(/<datalist id="bank-list">(.*?)<\/datalist>/s)[1].matchAll(/value="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(offered.filter(name => !Payout.bin(name)), ['MoMo', 'ZaloPay']);
    assert.equal(Payout.bin('Ngân hàng Á Châu ???'), null);
    assert.equal(Payout.bin('constructor'), null);
    for (const bad of [{ bankName: 'MoMo' }, { bankAccount: '12' }, { bankAccount: '1'.repeat(20) }, { amount: 0 }, { amount: 1.5 }]) {
        assert.equal(Payout.vietqr({ bankName: 'ACB', bankAccount: '123456', amount: 1000, ...bad }), null);
    }
    console.log('OK: VietQR text, bank codes.');
}
