// Quy tắc của thongKe: ai cũng cộng được đúng một vào ô của hôm nay, ngoài ra không sửa, xoá hay ghi gì khác. Chạy trong npm run test:rooms.
const assert = require('node:assert/strict');
const at = (path, extra = '') => `http://127.0.0.1:9000/thongKe/${path}.json?ns=demo-lixi${extra}`;
const day = shift => 'd' + (Math.floor((Date.now() + 25200000) / 86400000) + (shift || 0)), today = day();
const plus = { '.sv': { increment: 1 } };
const send = async (path, body, method = 'PATCH') => (await fetch(at(path, method === 'BEACON' ? '&print=silent&x-http-method-override=PATCH' : ''), { method: method === 'BEACON' ? 'POST' : method, body: body === undefined ? undefined : JSON.stringify(body) })).status;
const read = async path => (await fetch(at(path))).json();
(async () => {
    await fetch(at(''), { method: 'DELETE', headers: { Authorization: 'Bearer owner' } });
    // Đúng cách trang gửi: POST kèm x-http-method-override, nhiều ô một lần, không cần đăng nhập.
    assert.equal(await send('ngay/' + today, { nguoi: plus, 'man-gui': plus }, 'BEACON'), 204);
    const many = await Promise.all(Array.from({ length: 30 }, () => send('ngay/' + today, { nguoi: plus }, 'BEACON')));
    assert.deepEqual([...new Set(many)], [204]);
    assert.deepEqual(await read('ngay/' + today), { 'man-gui': 1, nguoi: 31 }, 'cộng cùng lúc không mất lượt nào');
    assert.equal(await send('loi/' + today, { 'app_1932_TypeError': plus, 'bao-host-create_0_BaoLoi': plus }, 'BEACON'), 204);
    // Phá số.
    const bad = async (path, body, label, method) => assert.equal(await send(path, body, method), 401, label);
    await bad('ngay/' + today, { nguoi: { '.sv': { increment: 5 } } }, 'cộng nhiều hơn một');
    await bad('ngay/' + today, { nguoi: 0 }, 'đặt lại số'); await bad('ngay/' + today, { nguoi: null }, 'xoá ô'); await bad('ngay/' + today, { moi: 'chữ' }, 'ghi chữ'); await bad('ngay/' + today, { moi: 7 }, 'bịa số đầu');
    await bad('ngay/' + today, undefined, 'xoá ngày', 'DELETE'); await bad('ngay', undefined, 'xoá hết', 'DELETE'); await bad('ngay/' + today, { a: 1 }, 'ghi đè ngày', 'PUT');
    await bad('ngay/' + day(-1), { nguoi: plus }, 'ngày qua'); await bad('ngay/' + day(1), { nguoi: plus }, 'ngày mai'); await bad('ngay/khac', { nguoi: plus }, 'ngày bậy');
    await bad('ngay/' + today, { 'Gọi 0912345678': plus }, 'tên ô bậy'); await bad('ngay/' + today, { nguoi: { x: 1 } }, 'ô lồng nhau');
    await bad('loi/' + today, { 'Trúng thưởng gọi số này': plus }, 'chữ trong mã lỗi'); await bad('loi/' + today, { app_1932_0912345678: plus }, 'số điện thoại trong mã lỗi'); await bad('khac', { a: plus }, 'chỗ khác');
    assert.equal((await read('ngay/' + today)).nguoi, 31);
    const range = await (await fetch(at('ngay', `&orderBy="$key"&startAt="${day(-29)}"`))).json(); assert.deepEqual(Object.keys(range), [today]);
    console.log('OK: anyone can add one to today, nobody can change, delete or write anything else.');
})().catch(error => { console.error(error); process.exit(1); });
