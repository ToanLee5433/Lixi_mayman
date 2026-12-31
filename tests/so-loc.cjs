// Luật tính của Sổ lộc Tết.
const assert = require('node:assert');
const SoLoc = require('../so-loc.js');

assert.equal(SoLoc.parseMoney('50k'), 50000);
assert.equal(SoLoc.parseMoney('200.000 ₫'), 200000);
assert.equal(SoLoc.parseMoney('1,5tr'), 1500000);
assert.equal(SoLoc.parseMoney('100 nghìn'), 100000);
assert.equal(SoLoc.parseMoney('2 củ'), 2000000);
assert.equal(SoLoc.parseMoney('một cái ôm'), null);
assert.equal(SoLoc.parseMoney('0'), null);
assert.equal(SoLoc.parseMoney('999999tr'), null);
for (const [text, value] of [['1tr5', 1500000], ['2 triệu 250', 2250000], ['1.000k', 1000000], ['1,250tr', 1250000], ['1tr50', null], ['5 trứng', null]]) assert.equal(SoLoc.parseMoney(text), value, text);

// Hai người trùng tên khác tài khoản vẫn là hai dòng; lượt thêm lượt không tính.
const wins = SoLoc.roomWins([
    { uid: 'a', playerName: 'Na', prizeName: '50.000 ₫', value: 50000 },
    { uid: 'b', playerName: 'Na', prizeName: 'Một cái ôm', value: 0 },
    { uid: 'c', playerName: 'Bo', prizeName: 'Thêm 1 lượt', value: 0, prizeValue: -1, extraTurnGranted: true },
    { uid: 'c', playerName: 'Bo', prizeName: '20.000 ₫', value: 20000 },
    { playerName: 'Tí', prizeName: 'Thêm 2 lượt', value: 1 }
]);
assert.equal(wins.length, 3);
const rows = SoLoc.tally(wins, [{ name: ' bo ', value: 100000, gift: '' }, { name: 'na', value: 0, gift: 'áo mới' }]);
assert.deepEqual(rows.map(r => [r.name, r.total, r.count]), [['Bo', 120000, 2], ['Na', 50000, 1], ['na', 0, 1], ['Na', 0, 1]]);
assert.deepEqual(rows.find(r => r.name === 'na').gifts, ['áo mới']);
// Đã bật giấu tiền thì tải lại trang vẫn giấu; đọc sổ không được thì cũng giấu.
const kho = new Map();
global.preferences = { getItem: k => kho.has(k) ? kho.get(k) : null, setItem: (k, v) => kho.set(k, v) };
assert.equal(SoLoc.saved().giau, false);
SoLoc.save({ ...SoLoc.saved(), giau: true });
assert.equal(SoLoc.saved().giau, true);
kho.set(SoLoc.KEY, '{hỏng');
assert.equal(SoLoc.saved().giau, true);
console.log('so-loc: ok');
