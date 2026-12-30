// Chạy trong Firebase Emulator (npm run test:rooms). Cho nhiều máy khách chơi "Nổ Như Pháo" thật qua quy tắc
// phaoBan, phaoKin, phaoThoai, rồi thử nhìn trộm bài, đi thay người khác, lật láo, soi quá tay, rớt chủ bàn.
const assert = require('node:assert/strict'), vm = require('node:vm'), { readFileSync } = require('node:fs'), { join } = require('node:path');
const { initializeApp } = require('@firebase/app');
const { getAuth, connectAuthEmulator, signInAnonymously } = require('@firebase/auth');
const D = require('@firebase/database'), P = require('../phao-core.js');
const projectId = process.env.GCLOUD_PROJECT || 'demo-lixi'; assert.equal(projectId, 'demo-lixi');
const warn = console.warn; console.warn = (...a) => { if (!/permission_denied/.test(a.join(' '))) warn(...a); }; // Lần bị từ chối là chủ ý thử
const source = vm.compileFunction(readFileSync(join(__dirname, '../phao-ban.js'), 'utf8') + '\nreturn PhaoBan;', ['PhaoCore', 'db', 'auth', 'firebase', 'RoomService', 'setTimeout', 'setInterval', 'module']);
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (check, label, limit = 120000) => { const end = Date.now() + limit; while (!check()) { if (Date.now() > end) assert.fail('chờ quá lâu: ' + label); await wait(40); } };
const denied = async (action, label) => { try { await action; } catch (error) { assert.match(String(error.code || error.message), /permission.?denied/i, label); return; } assert.fail(label + ': phải bị từ chối'); };
function shim(raw, path = '') { // Đủ phần của SDK compat mà phao-ban.js dùng
    const here = path ? D.ref(raw, path) : D.ref(raw), stops = new Map();
    return { child: p => shim(raw, path + '/' + p), get: () => D.get(here), set: v => D.set(here, v), update: v => D.update(here, v), remove: () => D.remove(here), onDisconnect: () => D.onDisconnect(here), on(_, fn) { stops.set(fn, D.onValue(here, fn)); }, off(_, fn) { if (fn) stops.get(fn)?.(); else stops.forEach(stop => stop()); } };
}
let serial = 0;
async function client(name, { speed = 8, signIn = true } = {}) {
    const app = initializeApp({ apiKey: 'demo-key', authDomain: `${projectId}.firebaseapp.com`, databaseURL: `https://${projectId}.firebaseio.com`, projectId }, 'phao-' + name + ++serial);
    const auth = getAuth(app), raw = D.getDatabase(app); connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); D.connectDatabaseEmulator(raw, '127.0.0.1', 9000);
    if (signIn) await signInAnonymously(auth);
    const refs = new Map(), db = { ref: path => { if (!refs.has(path || '')) refs.set(path || '', shim(raw, path)); return refs.get(path || ''); }, goOffline: () => D.goOffline(raw), goOnline: () => D.goOnline(raw) };
    const service = { connect: async () => {}, hold: async () => { D.goOnline(raw); return () => D.goOffline(raw); } };
    const ban = source(P, db, auth, { database: { ServerValue: { TIMESTAMP: D.serverTimestamp() } } }, service, (fn, ms) => setTimeout(fn, ms / speed), (fn, ms) => setInterval(fn, ms / speed), undefined);
    return { name, ban, db, uid: auth.currentUser?.uid, at: path => D.ref(raw, path), off: () => D.goOffline(raw) };
}
const rule = (t = 'bai', c = 'loai', so = 4) => ({ t, c, m: true, so, b: true });
/** Người chơi tự đi khi tới lượt, mỗi ván dùng kính lúp một lần nếu được. */
function auto(table) {
    let busy = false;
    table.events = []; table.soiThay = [];
    table.onEvent = async su => { table.events.push(...su.map(e => e.k)); };
    table.onChange = () => {
        const S = table.S; if (busy || !S || table.me < 0) return;
        const do_ = P.coTheDo(S, table.me), mine = (S.pha === 'choi' && S.luot === table.me && table.tay) || (S.pha === 'dot' && S.thua === table.me) || do_;
        if (!mine) return; busy = true;
        setTimeout(async () => {
            try {
                const s = table.S; if (!s) return;
                let move = null;
                if (s.pha === 'dot' && s.thua === table.me) move = { k: 'dot' };
                else if (P.coTheDo(s, table.me)) move = { k: 'do' };
                else if (s.pha === 'choi' && s.luot === table.me) {
                    if (s.cuoi && s.cuoi.g !== table.me && s.bua[table.me].soi && !table.nhin) move = { k: 'soi', p: s.kieu === 'bai' ? s.cuoi.c[0] : 2 };
                    else move = P.may(s, table.me, table.tay, 'bac', table.nhin ? { nhin: table.nhin.v } : {});
                    if (move?.k === 'soi' && table.nhin) move = { k: 'bat' };
                }
                if (move && await table.send(move) && move.k === 'soi') table.soiThay.push(move.p);
            } finally { busy = false; setTimeout(() => table.onChange?.(), 20); }
        }, S.pha === 'dot' && !do_ && S.che === 'phe' && P.nguoiSong(S).some(g => P.coTheDo(S, g)) ? 700 : 30); // người thua đợi một nhịp cho người nhà kịp đỡ
    };
}
async function gather(people, options) {
    const tables = [await people[0].ban.create(people[0].name, options, 'ti')];
    for (const p of people.slice(1)) tables.push(await p.ban.join(tables[0].code, p.name, 'na'));
    tables.forEach(t => { t.lost = 0; t.onLost = () => t.lost++; });
    await until(() => tables.every(t => Object.keys(t.data?.ghe || {}).length === people.length), 'đủ người'); return tables;
}
const clean = S => JSON.parse(JSON.stringify(S));

async function secrets() { // Bài kín: chỉ đọc được đúng bài của mình, nước đi chỉ của ghế mình
    const people = await Promise.all(['An', 'Bình', 'Chi'].map(n => client(n, { speed: 1 }))), outsider = await client('Lạ'), guest = await client('Khách', { signIn: false });
    const tables = await gather(people, rule()), [an, binh, chi] = people, code = tables[0].code, B = 'phaoBan/' + code, V = B + '/van', K = 'phaoKin/' + code;
    await denied(D.get(guest.at(B)), 'chưa đăng nhập'); await denied(D.get(an.at('phaoBan')), 'liệt kê bàn');
    await denied(D.set(binh.at(B + '/luat/so'), 3), 'khách đổi luật'); await denied(D.set(binh.at(B + '/lai'), '1'), 'giành chủ bàn đang ngồi'); await denied(D.set(binh.at(B + '/ghe/0/n'), 'x'), 'đổi tên người khác');
    await denied(D.set(binh.at(V), { b: 1, n: 2, k: 'bai', c: 'loai', cho: { 0: '0', 1: '1' }, ten: { 0: 'a', 1: 'b' }, mat: { 0: 'ti', 1: 'na' }, quyen: { 0: an.uid, 1: binh.uid }, moc: { n: 0, t: D.serverTimestamp() } }), 'không phải chủ bàn mà mở ván');
    await tables[0].start();
    await until(() => tables.every(t => t.S?.pha === 'choi' && t.tay?.length === P.TAY), 'có bài');
    const van = tables[0].data.van, vk = van.vk, seat = tables.map(t => t.me);
    assert.equal(van.n, 4); assert.deepEqual(Object.values(van.cho).sort(), ['0', '1', '2', '9']);
    for (const p of [an, binh, chi, outsider]) { await denied(D.get(p.at(K)), 'đọc hết bài'); await denied(D.get(p.at(`${K}/${vk}`)), 'đọc cả vòng'); }
    await denied(D.get(binh.at(`${K}/${vk}/${seat[0]}`)), 'xem bài chủ bàn'); await denied(D.get(chi.at(`${K}/${vk}/${seat[1]}`)), 'xem bài người khác');
    await denied(D.get(chi.at(`${K}/${vk}/${seat[1]}/p0`)), 'xem một lá người khác'); await denied(D.get(outsider.at(`${K}/${vk}/${seat[1]}/p0`)), 'người ngoài xem lá');
    assert.equal((await D.get(binh.at(`${K}/${vk}/${seat[1]}/p0`))).val(), tables[1].tay[0]);
    await denied(D.set(an.at(`${K}/${vk}/${seat[1]}/p0`), 3), 'chủ bàn đổi bài đã chia'); await denied(D.set(binh.at(`${K}/${vk}/${seat[1]}/p0`), 3), 'tự đổi bài mình');

    // Ghi nước đi thẳng vào máy chủ để thử gian lận.
    const next = () => tables[0].data.van.moc.n + 1;
    const send = (who, raw, n = next()) => D.update(who.at(V), { ['nuoc/' + n]: { n, t: D.serverTimestamp(), ...raw }, moc: { n, t: D.serverTimestamp() } });
    await denied(send(chi, { g: String(seat[1]), k: 'up', c: { p0: true }, m: 0 }), 'đi thay ghế người khác');
    await denied(send(outsider, { g: String(seat[1]), k: 'bat' }), 'người ngoài đi');
    await denied(send(binh, { g: String(seat[1]), k: 'bat' }, next() + 1), 'nhảy số nước đi');
    const sai = (tables[1].tay[0] + 1) % 4;
    await denied(send(binh, { g: String(seat[1]), k: 'lat', v: { p0: sai } }), 'lật láo bài mình');
    await denied(send(an, { k: 'mo', cu: { [seat[1]]: { p0: sai } } }), 'chủ bàn lật láo bài người khác');
    await denied(D.set(chi.at(V + '/moc/t'), D.serverTimestamp()), 'kéo dài đồng hồ'); await denied(D.set(an.at(V + '/nuoc/1/k'), 'bat'), 'sửa nước đã đi');

    // Kính lúp: phải ghi chỗ soi trước, đúng vòng, không soi mình, chỉ một lần mỗi ván, chỉ mở đúng một lá.
    const soi = (who, g, s, p, k = vk) => D.set(who.at(`${V}/soi/${who.uid}`), { g: String(g), k, s: String(s), p });
    await denied(soi(chi, seat[1], seat[0], 'p0'), 'soi bằng ghế người khác'); await denied(soi(chi, seat[2], seat[2], 'p0'), 'soi chính mình'); await denied(soi(chi, seat[2], seat[1], 'p0', '1111111111-1'), 'soi vòng khác');
    await denied(D.set(chi.at(`${V}/soi/${binh.uid}`), { g: String(seat[2]), k: vk, s: String(seat[1]), p: 'p0' }), 'ghi vào ô soi của người khác');
    await soi(chi, seat[2], seat[1], 'p2');
    assert.equal((await D.get(chi.at(`${K}/${vk}/${seat[1]}/p2`))).val(), tables[1].tay[2]);
    await denied(D.get(chi.at(`${K}/${vk}/${seat[1]}/p3`)), 'soi một lá, xem lá khác'); await denied(soi(chi, seat[2], seat[0], 'p0'), 'soi lần hai');

    // Nhắn tin, gọi thoại: ai chỉ viết phần của mình, lời hẹn chỉ người nhận đọc được.
    const [sa, sb, sc] = tables.map(t => t.seat), T = 'phaoThoai/' + code;
    await tables[0].chat('Chúc mừng năm mới'); await until(() => tables[1].data.chat?.[sa]?.s === 'Chúc mừng năm mới', 'tin tới');
    await wait(600); await denied(D.set(binh.at(`${B}/chat/${sa}`), { t: D.serverTimestamp(), s: 'giả giọng' }), 'nhắn thay người khác'); await denied(D.set(outsider.at(`${B}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x' }), 'người ngoài bàn nhắn');
    await denied(D.set(binh.at(`${B}/chat/${sb}`), { t: D.serverTimestamp(), s: 'x'.repeat(101) }), 'tin quá dài');
    await tables[1].voice(123456); await until(() => tables[0].data.ghe[sb].v === 123456, 'bật micro'); await denied(D.set(an.at(`${B}/ghe/${sb}/v`), 5), 'bật micro thay người khác');
    const offer = { k: 'offer', a: 1, b: 2, s: 'v=0' };
    await D.set(an.at(`${T}/${sb}/${sa}`), offer); assert.equal((await D.get(binh.at(`${T}/${sb}`))).val()[sa].s, 'v=0');
    for (const p of [an, chi, outsider]) await denied(D.get(p.at(`${T}/${sb}`)), 'đọc lời hẹn của người khác');
    await denied(D.set(chi.at(`${T}/${sb}/${sa}`), offer), 'hẹn mạo danh'); await denied(D.set(outsider.at(`${T}/${sb}/${sc}`), offer), 'người ngoài hẹn');
    await D.remove(binh.at(`${T}/${sb}/${sa}`));
    await denied(D.remove(an.at(B)), 'xoá bàn đang có người'); await denied(D.remove(binh.at(K)), 'khách xoá bài');
    for (const t of tables) await t.leave();
    for (const p of [...people, outsider, guest]) p.off();
}

async function full(kieu, che, so, humans) { // Cả ván: mọi máy tính ra y hệt nhau, rồi chơi ván nữa
    const people = await Promise.all(Array.from({ length: humans }, (_, i) => client(['An', 'Bình', 'Chi', 'Dậu'][i]))), tables = await gather(people, rule(kieu, che, so));
    tables.forEach(auto);
    for (let van = 0; van < 2; van++) {
        const cu = tables[0].data.van?.b;
        await tables[0].start();
        await until(() => tables.every(t => t.data.van.b !== cu && t.S?.pha === 'het'), `${kieu} ${che} hết ván ${van + 1}`, 240000);
        await until(() => { const nuoc = Object.values(tables[0].data.van.nuoc); return nuoc.filter(x => x.k === 'mo').length === nuoc.filter(x => x.k === 'dot').length; }, 'lật hết vòng cuối');
        await wait(800);
        for (const t of tables.slice(1)) assert.deepEqual(clean(t.S), clean(tables[0].S), 'hai máy tính khác nhau');
        const S = tables[0].S; assert.equal(S.hang.length, so);
        if (van === 0 && humans > 1) { // khách báo "Chơi tiếp", chủ bàn thấy, không ai báo hộ ai
            const [chu_, khach] = tables, b = chu_.data.van.b;
            assert.deepEqual(chu_.sanSang(), { tong: humans - 1, da: 0, toi: false });
            await denied(D.set(people[1].at(`phaoBan/${chu_.code}/ghe/${chu_.seat}/s`), b), 'báo sẵn sàng hộ chủ bàn');
            await denied(D.set(people[1].at(`phaoBan/${chu_.code}/ghe/${khach.seat}/s`), b - 1), 'báo sẵn sàng cho ván khác');
            await khach.ready();
            await until(() => chu_.sanSang().da === 1, 'chủ bàn thấy người sẵn sàng');
            assert.equal(khach.sanSang().toi, true);
        }
        if (che === 'giaothua') assert.equal(S.vong, P.VAN_GIAO_THUA);
    }
    const nuoc = Object.values(tables[0].data.van.nuoc);
    if (che === 'phe' && humans === so) assert.ok(nuoc.some(x => x.k === 'do'), 'cả bàn là người thật mà không ai đỡ pháo được');
    console.log(`  ${kieu}/${che} ${so} ghế, ${humans} người: ${nuoc.length} nước, soi ${tables.reduce((n, t) => n + t.soiThay.length, 0)} lần, đỡ ${nuoc.filter(x => x.k === 'do').length} lần`);
    for (const t of tables) { assert.equal(t.lost, 0); await t.leave(); }
    for (const p of people) p.off();
}

async function hostLeaves() { // Chủ bàn bỏ đi giữa ván: người khác nhận, máy đánh thay, ván vẫn xong
    const people = await Promise.all(['Chủ', 'Khách1', 'Khách2'].map(n => client(n))), tables = await gather(people, rule('bai', 'loai', 3));
    tables.forEach(auto); await tables[0].start();
    await until(() => tables.every(t => t.S?.pha === 'choi' && t.tay), 'vào ván');
    await tables[0].leave(); tables[0].onChange = null;
    await until(() => tables[1].S?.pha === 'het' && tables[2].S?.pha === 'het', 'ván vẫn xong', 240000);
    assert.notEqual(tables[1].data.lai, '0', 'đã đổi chủ bàn');
    await wait(800); assert.deepEqual(clean(tables[1].S), clean(tables[2].S));
    for (const t of tables.slice(1)) await t.leave();
    for (const p of people) p.off();
}

async function allLeave() { // Cả bàn rời cùng một lúc: mâm, bài và lời hẹn gọi thoại đều phải được dọn
    const people = await Promise.all(['An', 'Bình', 'Chi'].map(n => client(n))), tables = await gather(people, rule()), outsider = await client('Lạ'), code = tables[0].code;
    await tables[0].start(); await until(() => tables.every(t => t.S?.pha === 'choi'), 'vào ván');
    await Promise.all(tables.map(t => t.leave()));
    assert.equal((await D.get(outsider.at('phaoBan/' + code))).val(), null, 'mâm còn nằm lại sau khi cả bàn rời đi');
    for (const p of [...people, outsider]) p.off();
}

async function eliminated() { // Người thật bị loại hết thì rủ nhau tua: đủ cả mới tua, không ai đồng ý hộ ai
    const people = await Promise.all(['An', 'Bình'].map(n => client(n))), [an, binh] = people, tables = await gather(people, rule('bai', 'loai', 4)), [a, b] = tables, G = `phaoBan/${a.code}/ghe`;
    await a.start(); await until(() => tables.every(t => t.S?.pha === 'choi' && t.tay), 'vào ván');
    assert.deepEqual(a.nguoiThat(), { ngoai: false, tong: 2, da: 0, toi: false });
    const van = a.data.van.b, loai = () => tables.forEach(t => { t.S.song[a.me] = false; t.S.song[b.me] = false; }); // giả như cả hai đã ám khói
    loai(); assert.equal(a.nguoiThat().ngoai, true); assert.equal(a.dangTua(), false);
    await denied(D.set(binh.at(`${G}/${a.seat}/q`), van), 'đồng ý tua hộ người khác');
    await denied(D.set(binh.at(`${G}/${b.seat}/q`), van - 1), 'đồng ý tua cho ván khác');
    await a.tua(true); await until(() => b.nguoiThat().da === 1, 'thấy người đồng ý'); loai(); assert.equal(b.dangTua(), false);
    await b.tua(true); await until(() => a.nguoiThat().da === 2, 'đủ người đồng ý'); loai(); assert.equal(a.dangTua(), true);
    await a.tua(false); await until(() => b.nguoiThat().da === 1, 'bỏ ý'); loai(); assert.equal(b.dangTua(), false);
    await b.ready(); await until(() => a.sanSang().da === 1, 'người bị loại báo sẵn sàng giữa ván');
    for (const t of tables) await t.leave();
    for (const p of people) p.off();
}

async function hostAway() { // Chủ bàn bỏ máy đó đi: tới lượt mình quá giờ thì máy đánh giùm, bàn không đứng
    const people = [await client('Chủ')], [t] = await gather(people, rule('bai', 'loai', 2));
    await t.start();
    await until(() => Object.values(t.data?.van?.nuoc || {}).some(x => (x.k === 'up' || x.k === 'bat') && Number(x.g) === t.me), 'máy đánh giùm chủ bàn', 90000);
    await t.leave(); people[0].off();
}

(async () => {
    await secrets(); console.log('  bài kín, chống gian lận, nhắn tin, gọi thoại: ok');
    await full('bai', 'loai', 4, 3);
    await full('xuc', 'giaothua', 3, 2);
    await full('xuc', 'loai', 6, 4);
    await full('bai', 'giaothua', 2, 2);
    await full('bai', 'phe', 4, 4);
    await full('xuc', 'phe', 6, 2);
    await full('bai', 'loc', 4, 3);
    await full('xuc', 'loc', 3, 2);
    await full('bai', 'tep', 5, 3);
    await allLeave(); console.log('  cả bàn rời cùng lúc, mâm được dọn: ok');
    await hostLeaves(); console.log('  chủ bàn bỏ đi, ván vẫn xong: ok');
    await eliminated(); console.log('  người bị loại đồng ý tua, báo sẵn sàng sớm: ok');
    await hostAway(); console.log('  chủ bàn để máy đó, quá giờ máy đánh giùm: ok');
    console.log('Nổ Như Pháo: bàn trực tiếp OK.'); process.exit(0);
})().catch(error => { console.error(error); process.exit(1); });
