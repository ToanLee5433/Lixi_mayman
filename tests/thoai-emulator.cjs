// cauHinh/turn (địa chỉ xin khoá trạm chuyển tiếp): người đã vào thì đọc được, không ai ghi được từ trang. Chạy trong npm run test:rooms.
const assert = require('node:assert/strict');
const url = token => `http://127.0.0.1:9000/cauHinh/turn.json?ns=demo-lixi${token ? '&auth=' + token : ''}`;
const owner = { Authorization: 'Bearer owner' };

(async () => {
    const value = { url: 'https://lixi.metered.live/api/v1/turn/credentials?apiKey=thu' };
    assert.equal((await fetch(url(), { method: 'PUT', headers: owner, body: JSON.stringify(value) })).status, 200);
    const { idToken } = await (await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' })).json();
    assert.equal((await fetch(url())).status, 401, 'chưa đăng nhập không đọc được');
    assert.deepEqual(await (await fetch(url(idToken))).json(), value);
    assert.equal((await fetch(url(idToken), { method: 'PUT', body: JSON.stringify({ url: 'x' }) })).status, 401, 'trang không ghi được');
    assert.equal((await fetch(url(idToken), { method: 'DELETE' })).status, 401, 'trang không xoá được');
    assert.deepEqual(await (await fetch(url(idToken))).json(), value);
    await fetch(url(), { method: 'DELETE', headers: owner });
    console.log('thoai-emulator: ok');
})().catch(error => { console.error(error); process.exit(1); });
