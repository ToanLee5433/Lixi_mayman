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
