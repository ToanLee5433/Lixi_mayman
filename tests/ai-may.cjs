// Máy chủ AI và phần gọi từ trang: chặn nơi lạ, chặn lời riêng tư, lỗi thì trả null.
const assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm');
(async () => {
    const { default: worker, dungApp } = await import('../may-chu/worker.mjs');
    const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
    const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
    const sign = async claim => {
        const body = enc({ alg: 'RS256', kid: 'k1' }) + '.' + enc(claim);
        return body + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', privateKey, Buffer.from(body))).toString('base64url');
    };
    const claim = { iss: 'https://firebaseappcheck.googleapis.com/912090490369', aud: ['projects/912090490369'], sub: '1:912090490369:web:16dab9a11b7257c870c200', exp: Date.now() / 1000 + 600 };
    const jwks = { keys: [{ ...await crypto.subtle.exportKey('jwk', publicKey), kid: 'k1' }] };
    const tai = async () => ({ ok: true, json: async () => jwks });
    const token = await sign(claim);
    assert.equal(await dungApp(token, Date.now(), tai), true);
    assert.equal(await dungApp(await sign({ ...claim, sub: 'app khác' }), Date.now(), tai), false);
    assert.equal(await dungApp(await sign({ ...claim, exp: 1 }), Date.now(), tai), false);
    assert.equal(await dungApp(token.slice(0, -8) + 'AAAAAAAA', Date.now(), tai), false);

    let sent;
    const env = { AI: { run: async (_, body) => { sent = body; return { choices: [{ message: { content: '```json\n{"traLoi":"Chào bạn","net":"vui","khanCap":false}\n```' } }] }; } } };
    const call = (body, headers = {}) => worker.fetch(new Request('https://x.test', { method: 'POST', body: JSON.stringify(body), headers: { origin: 'https://lixi-may-man.web.app', 'x-firebase-appcheck': token, ...headers } }), env);
    const tin = [{ vai: 'user', chu: 'chào dê' }];
    assert.equal((await call({ viec: 'de', tin }, { origin: 'https://trang-la.test' })).status, 403);
    assert.equal((await call({ viec: 'de', tin }, { 'x-firebase-appcheck': 'gia' })).status, 401);
    assert.equal((await call({ viec: 'làm bài hộ', tin })).status, 400);
    const ok = await call({ viec: 'de', tin });
    assert.equal(ok.status, 200);
    assert.equal((await ok.json()).traLoi, 'Chào bạn');
    assert.equal(sent.messages[0].role, 'system');
    env.AI.run = async () => { throw new Error('hết hạn mức'); };
    assert.equal((await call({ viec: 'de', tin })).status, 502);

    let calls = 0, status = 200;
    const store = new Map();
    const ctx = { location: { hostname: 'localhost' }, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
        fetch: async () => { calls++; return { ok: status === 200, status, json: async () => ({ traLoi: 'ổn' }) }; }, AbortController, setTimeout, clearTimeout, Date };
    const AiMay = vm.runInNewContext(fs.readFileSync(__dirname + '/../ai-may.js', 'utf8') + ';AiMay', ctx);
    AiMay.datUrl('');
    assert.equal(await AiMay.hoi('de', tin), null, 'chưa có địa chỉ thì không gọi');
    assert.equal(calls, 0);
    AiMay.datUrl('https://x.test');
    assert.equal((await AiMay.hoi('de', tin)).traLoi, 'ổn');
    for (const t of ['số tài khoản 0123456789', 'mã otp của mình', 'a@b.com', '0123/456/789', '0123,456,789']) assert.equal(AiMay.riengTu(t), true, t);
    for (const t of ['chúc bà 80 tuổi', 'lì xì 500.000đ được không']) assert.equal(AiMay.riengTu(t), false, t);
    status = 502;
    assert.equal(await AiMay.hoi('de', tin), null);
    const before = calls;
    assert.equal(await AiMay.hoi('de', tin), null, 'vừa lỗi thì nghỉ, dùng AI trên máy');
    assert.equal(calls, before);
    console.log('ai-may: ổn');
})();
