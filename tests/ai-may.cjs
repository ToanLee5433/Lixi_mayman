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

    // Hết phần miễn phí trong ngày thì báo riêng; lỗi khác thì nhờ mô hình dự phòng.
    env.AI.run = async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); };
    const het = await call({ viec: 'de', tin });
    assert.deepEqual([het.status, (await het.json()).loi], [503, 'het']);
    const dung = [];
    env.AI.run = async model => { dung.push(model); if (dung.length === 1) throw new Error('trục trặc'); return { response: '{"traLoi":"Bấm nút nguqua nha anh","khanCap":false,"lenh":"lạ"}' }; };
    const du = await (await call({ viec: 'de', tin, thamSo: { troLy: true, ve: ['tienlen', 'không có'] } })).json();
    assert.equal(dung.length, 2); assert.notEqual(dung[0], dung[1]);
    assert.deepEqual([du.traLoi, du.lenh], ['Bấm nút Mâm ngũ quả nha anh', undefined], 'mã việc đọc ra thành tên, mã lạ thì bỏ');
    // Lời dặn trợ lý có ngày hôm nay và đúng phần luật được nhắc.
    env.AI.run = async (_, body) => { sent = body; return { response: '{"traLoi":"ừ","khanCap":false}' }; };
    await call({ viec: 'de', tin: [{ vai: 'user', chu: 'chơi tiến lên chặt heo bằng chi' }], thamSo: { troLy: true } });
    assert.match(sent.messages[0].content, /^Hôm nay /); assert.match(sent.messages[0].content, /Chặt một lá heo/); assert.doesNotMatch(sent.messages[0].content, /Lá Cuối: tối đa/);
    const { homNay, loiDo, loiDan, lichGon, luongNhanh, laToan, LENH, SO } = await import('../may-chu/worker.mjs');
    // Luồng đầu đứng im thì xin luồng thứ hai và dùng cái ra chữ trước; luồng kịp thì không xin thêm.
    const chu = (t, ms) => new ReadableStream({ async start(c) { await new Promise(r => setTimeout(r, ms)); try { c.enqueue(new TextEncoder().encode('data: ' + JSON.stringify({ response: t }) + '\n\n')); c.close(); } catch { /* đã bị bỏ */ } } });
    let soLan = 0;
    const nhanh = await luongNhanh(async () => ++soLan === 1 ? chu('chậm', 150) : chu('nhanh', 5), 20);
    assert.deepEqual([soLan, nhanh.dau.value], [2, 'nhanh']);
    soLan = 0;
    assert.equal((await luongNhanh(async () => { soLan++; return chu('kịp', 1); }, 200)).dau.value, 'kịp');
    assert.equal(soLan, 1);
    await assert.rejects(luongNhanh(async () => { await new Promise(r => setTimeout(r, 30)); throw new Error('4006 neurons'); }, 10), /4006/);
    // Phép tính thì dặn nói phép tính trước; chuyện buồn thì dặn nghe trước; xin kể chuyện thì được dài hơn.
    const hoi = chu => [{ vai: 'user', chu }], luc = Date.parse('2027-01-02T03:00:00Z');
    for (const c of ['15 nhân 12 bằng mấy', 'mười lăm cộng tám là mấy', 'cái bánh chia 8 phần, ăn 3 phần thì còn mấy phần', 'lì xì 500 nghìn chia cho 4 đứa']) assert.equal(laToan(hoi(c)), true, c);
    for (const c of ['con tui sinh 2015 là tuổi gì', 'ông mắt kém làm sao cho chữ to', 'cách chơi lá cuối', 'chúc bà một câu']) assert.equal(laToan(hoi(c)), false, c);
    for (const c of ['ghệ chia tay đúng 29 tết, buồn xỉu', 'tết này không về quê được', 'đi làm cả năm mà bị mất việc']) assert.match(loiDan(hoi(c), null, luc), /đang buồn hay bực/, c);
    for (const c of ['ông mắt kém làm sao cho chữ to', 'vuốt xuống để trượt hả', 'rót trà mời khách sao cho đúng']) assert.doesNotMatch(loiDan(hoi(c), null, luc), /đang buồn hay bực/, c);
    assert.match(loiDan(hoi('kể sự tích cây nêu'), null, luc), /dài tới 150 chữ/);
    assert.doesNotMatch(loiDan(hoi('mở bầu cua'), null, luc), /dài tới 150 chữ/);
    // Tên trò và luật theo đúng mã trò.
    assert.equal(LENH.dechay, 'Mẹ đếm tới ba!');
    assert.match(SO.chencho, /nhiều lộc nhất thắng/);
    // Lời dặn chỉ dài thêm khi cần, và lượt cũ được cắt bớt.
    const u = chu => ({ vai: 'user', chu }), m = chu => ({ vai: 'model', chu });
    const tron = loiDan([u('15 nhân 12 bằng mấy')]);
    assert.doesNotMatch(tron, /Ngày chắc chắn|Làm đúng yêu cầu|hỏi xoáy/);
    assert.match(loiDan([u('cúng ông táo sao dê')]), /Ngày chắc chắn.*mũ áo ông Táo/);
    assert.match(loiDan([u('chúc mẹ tui một câu'), m('...'), u('ngắn hơn đi')]), /Làm đúng yêu cầu/);
    const dai = 'a'.repeat(400), gon = lichGon([u('1'), m(dai), u('2'), m(dai), u('3'), m(dai), u('4'), m(dai), u('5')]);
    assert.deepEqual([gon.length, gon[0].chu, gon[1].chu.length, gon[5].chu.length], [7, '2', 200, 400]);
    assert.match(homNay(Date.parse('2027-01-01T03:00:00Z')), /thứ Sáu 1\/1\/2027, âm lịch ngày 24 tháng Một \(11\) năm Bính Ngọ; còn 36 ngày/);
    assert.equal(loiDo('{"khanCap": false, "traLoi": "Chào \\"bạn\\" n'), 'Chào "bạn" n');
    assert.equal(loiDo('{"khanCap": true, "traLoi": "đừng'), '', 'chuyện khẩn cấp không hiện chữ của AI');
    // Câu đối sai số tiếng thì cho viết lại một lần.
    let lan = 0;
    env.AI.run = async () => ({ response: ++lan === 1 ? '{"vanBan":"Xuân về vui\\nTết đến nhà"}' : '{"vanBan":"Xuân sang hoa đua nở\\nTết đến lộc đầy nhà"}' });
    const doi = await (await call({ viec: 'viet', tin, thamSo: { cauDoi: 5 } })).json();
    assert.deepEqual([lan, doi.vanBan], [2, 'Xuân sang hoa đua nở\nTết đến lộc đầy nhà']);
    // Chữ hiện dần: mỗi dòng một mẩu, cuối cùng là cả câu.
    const su = t => 'data: ' + JSON.stringify({ choices: [{ delta: { content: t } }] }) + '\n\n';
    env.AI.run = async () => new Blob([su('{"khanCap": false, "traLoi": "Chào'), su(' bạn nha", "net": "vui"}'), 'data: [DONE]\n\n']).stream();
    const dan = await call({ viec: 'de', tin, thamSo: { troLy: true, dong: true } });
    assert.match(dan.headers.get('content-type'), /ndjson/);
    const dongVe = await dan.text();
    assert.deepEqual(dongVe.trim().split('\n').map(d => JSON.parse(d)), [{ c: 'Chào' }, { c: ' bạn nha' }, { xong: { khanCap: false, traLoi: 'Chào bạn nha', net: 'vui' } }]);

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

    // Trang đọc chữ hiện dần, và biết khi hết phần miễn phí trong ngày.
    ctx.TextDecoder = TextDecoder;
    AiMay.datUrl('https://x.test');
    ctx.fetch = async () => new Response(dongVe, { headers: { 'content-type': 'application/x-ndjson' } });
    const thay = [];
    assert.equal((await AiMay.hoi('de', tin, { troLy: true }, undefined, t => thay.push(t))).traLoi, 'Chào bạn nha');
    assert.deepEqual(thay, ['Chào', 'Chào bạn nha']);
    ctx.fetch = async () => new Response('{"loi":"het"}', { status: 503 });
    assert.equal(AiMay.hetHan(), false);
    assert.equal(await AiMay.hoi('de', tin), null);
    assert.equal(AiMay.hetHan(), true);
    console.log('ai-may: ổn');
})();
