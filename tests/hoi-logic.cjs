// Run with node tests/hoi-logic.cjs. Checks the fair's rules without a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const load = (file, name) => vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8') + '\n' + name, {}, { filename: file });
const plain = value => JSON.parse(JSON.stringify(value));
const H = load('hoi-data.js', 'HoiData'), Art = load('hoi-art.js', 'HoiArt');

// Bầu cua: 1, 2, 3 viên trúng trả lại phần đặt cộng 1, 2, 3 phần.
assert.equal(H.settle({ ga: 10 }, ['cua', 'ca', 'tom']), 0);
assert.equal(H.settle({ ga: 10 }, ['ga', 'ca', 'tom']), 20);
assert.equal(H.settle({ ga: 10, ca: 5 }, ['ga', 'ga', 'ca']), 40);
assert.equal(H.settle({ ga: 10 }, ['ga', 'ga', 'ga']), 40);

// Ô ăn quan: nước mở đầu tính tay. Ô 3 rải 4-5-6-7-8, bốc ô 9 rải 10-11-0-1-2,
// ô 3 trống nên ăn ô 4 (6 quân), rồi ô 5 có quân nên dừng.
let opening = H.play(H.newBoard(), 3, 1);
assert.deepEqual(plain(opening.board.dan), [1, 6, 6, 0, 0, 6, 1, 6, 6, 0, 6, 6]);
assert.deepEqual(plain(opening.board.score), [6, 0]);
assert.equal(H.play(H.newBoard(), 8, 1), null, 'cannot move from the other side');
assert.equal(H.play(H.newBoard(), 0, 1), null, 'cannot move a quan cell');
// Ăn quan được 10 điểm. Ô kế tiếp là quan còn quân thì mất lượt.
const custom = (dan, extra) => ({ ...plain(H.newBoard()), dan, ...extra });
let eaten = H.play(custom([0, 5, 0, 1, 0, 0, 0, 5, 5, 5, 5, 5]), 3, 1);
assert.equal(eaten.board.score[0], 10);
assert.deepEqual(plain(eaten.board.quan), [1, 0]);
let blocked = H.play(custom([0, 5, 0, 0, 1, 1, 0, 5, 5, 5, 5, 5]), 4, 1);
assert.equal(blocked.board.score[0], 0);
// Hết dân thì rải lại 5 quân từ điểm của mình, có thể thành số âm.
let refill = H.play(custom([5, 0, 1, 0, 0, 0, 5, 0, 0, 0, 0, 0]), 2, 1);
assert.deepEqual(plain(refill.board.dan.slice(7)), [1, 1, 1, 1, 1]);
assert.equal(refill.board.score[1], -5);
// Tổng luôn là 70 (50 dân và 2 quan), ván đấu có điểm dừng.
let finished = 0;
for (let game = 0; game < 400; game++) {
    let b = H.newBoard(), n = 0;
    while (!b.over && n++ < 400) {
        const move = H.think(b, 0);
        const result = H.play(b, ...move);
        // Diễn lại các bước phải ra đúng bàn cờ mà giao diện sẽ hiển thị.
        const dan = [...b.dan];
        for (const s of result.steps) {
            if (s.type === 'lift' || s.type === 'eat') dan[s.at] = 0;
            if (s.type === 'drop') dan[s.at]++;
            if (s.type === 'refill') for (const i of s.player ? [7, 8, 9, 10, 11] : [1, 2, 3, 4, 5]) dan[i] = 1;
            if (s.type === 'end') dan.fill(0);
        }
        b = result.board;
        assert.deepEqual(dan, plain(b.dan));
        assert.equal(b.score[0] + b.score[1] + [...b.dan.keys()].reduce((sum, i) => sum + H.worth(b, i), 0), 70);
    }
    if (b.over) finished++;
}
assert.ok(finished > 390, 'finished ' + finished);
let strong = 0;
for (let game = 0; game < 20; game++) {
    let b = H.newBoard(), n = 0;
    while (!b.over && n++ < 200) b = H.play(b, ...H.think(b, b.turn ? 3 : 0)).board;
    if (b.score[1] > b.score[0]) strong++;
}
assert.ok(strong >= 16, 'the hard level should beat random play, won ' + strong);

// Lô tô: mỗi hàng, mỗi cột 5 số, đúng cột, không trùng.
for (let i = 0; i < 500; i++) {
    const t = H.ticket();
    for (const row of t) assert.equal(row.filter(Boolean).length, 5);
    for (let c = 0; c < 9; c++) {
        const col = t.map(row => row[c]).filter(Boolean);
        assert.equal(new Set(col).size, 5);
        for (const n of col) assert.ok(n >= 1 && n <= 90 && Math.min(8, Math.floor(n / 10)) === c);
    }
    assert.equal(H.fullRow(t, n => t[4].includes(n)), 4);
    assert.equal(H.fullRow(t, () => false), -1);
}
assert.deepEqual([4, 10, 14, 15, 21, 24, 35, 90].map(H.spell), ['bốn', 'mười', 'mười bốn', 'mười lăm', 'hai mươi mốt', 'hai mươi tư', 'ba mươi lăm', 'chín mươi']);

// Lịch: tính ngày sóc theo giờ Việt Nam (Meeus). Lịch của ICU lệch một ngày ở
// tháng này vì sóc rơi vào 23:56 giờ Trung Quốc, nên không dùng để đối chiếu.
function newMoonDay(k) {
    const rad = Math.PI / 180, T = k / 1236.85, sin = Math.sin;
    const M = (2.5534 + 29.1053567 * k) * rad, m = (201.5643 + 385.81693528 * k + 0.0107582 * T * T) * rad;
    const F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T) * rad;
    const jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.4072 * sin(m) + 0.17241 * sin(M) + 0.01608 * sin(2 * m)
        + 0.01039 * sin(2 * F) + 0.00739 * sin(m - M) - 0.00514 * sin(m + M) + 0.00208 * sin(2 * M);
    return Math.floor((jde - 2440587.5) + (7 * 3600 - 70) / 86400); // ngày Unix theo giờ Việt Nam
}
const firstMoon = newMoonDay(335), lastMonth = newMoonDay(334), day = date => Date.parse(date + 'T00:00Z') / 864e5;
assert.equal(firstMoon, day('2027-02-06'));
assert.equal(firstMoon - lastMonth, 29, 'tháng Chạp thiếu');
H.calendar.forEach((item, i) => {
    const offset = [22, 24, 26, 28, 0, 1, 2, 6, 14][i];
    assert.equal(day(item.date), (i < 4 ? lastMonth : firstMoon) + offset, item.title);
    assert.match(item.lunar, new RegExp(i === 8 ? 'Rằm' : '(^| )' + (offset + 1) + ' '));
});
assert.equal(new Date(H.newYear).toISOString(), '2027-02-05T17:00:00.000Z');

// Tuổi và xông đất.
assert.deepEqual([1967, 1990, 2000, 2015, 2026, 2027].map(H.yearName), ['Đinh Mùi', 'Canh Ngọ', 'Canh Thìn', 'Ất Mùi', 'Bính Ngọ', 'Đinh Mùi']);
assert.ok(H.firstFoot(1983, 1990).score < H.firstFoot(1986, 1990).score, 'Ngọ goes with Dần better than with Hợi');
assert.match(H.firstFoot(1984, 1990).reasons[0], /xung/); // Tý – Ngọ
assert.match(H.firstFoot(1991, 1990).reasons[0], /lục hợp/); // Mùi – Ngọ
assert.match(H.firstFoot(1984, 1985).reasons[0], /lục hợp/); // Tý – Sửu

// Nội dung: đủ hình, đáp án không trùng, thơ đúng sáu và tám chữ.
for (const name of [...Object.keys(H.fruits), ...Object.values(H.decks).flatMap(d => d.items.map(i => i[0]))]) assert.ok(Art.has(name), name);
for (const [q, answers, why] of H.quiz) assert.ok(new Set(answers).size === 4 && why, q);
const count = line => line.trim().split(/\s+/).length;
for (const [six, eight] of [...H.verses, ...H.words.map(w => w.slice(2))]) assert.deepEqual([count(six), count(eight)], [6, 8], six);
for (const [key, region] of Object.entries(H.regions)) assert.match(H.judgeTray(key, region.suggest)[0], key === 'nam' ? /Cầu sung vừa đủ xài/ : /Mâm chuẩn/);
for (let i = 0; i < H.rounds.length; i++) assert.equal(H.beatRow('tet', i).length, 8);
// Khách nhờ bày mâm: đơn nào cũng giải được, mách nước ra mâm đúng, câu đố đơn mỗi ngày không lẫn quả.
assert.equal(H.mamKhach.length, 12);
for (const don of H.mamKhach) {
    const mam = H.mamGiai(don); assert.ok(mam, don.ten); assert.equal(Object.keys(mam).length, 5);
    assert.ok(H.mamKiem(don, mam).every(Boolean), don.ten); assert.ok(!H.mamKiem(don, {}).every(Boolean), don.ten);
    for (const dk of don.dk) for (const q of dk.q) assert.ok(H.fruits[q], q);
    const chuoi = !!mam.chuoi; for (const [q, o] of Object.entries(mam)) assert.ok(q === 'chuoi' ? o === 'n' : H.mamCho(chuoi).includes(o), don.ten);
}
for (let i = 0; i < 400; i++) {
    const key = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), don = H.mamNgay(key);
    assert.equal(don.dk.length, 5); assert.deepEqual(plain(H.mamNgay(key).dk), plain(don.dk));
    assert.equal(new Set(don.dk.map(d => d.q[0])).size, 5); assert.ok(don.dk.filter(d => d.o).length <= 2);
    if (i < 20) assert.ok(H.mamGiai(don), key);
}
// Đố vui: câu không trùng, tầng nào cũng ra đủ năm câu khác nhau, đề mỗi ngày ai cũng giống ai.
assert.equal(new Set(H.quiz.map(q => q[0])).size, H.quiz.length);
for (const q of H.quiz) assert.ok([1, 2, 3].includes(q[3]), q[0]);
for (const t of H.tang) {
    assert.equal(t.muc.reduce((a, b) => a + b), 5);
    const de = H.raDe(t.muc); assert.equal(new Set(de).size, 5, t.ten);
    assert.equal(H.raDe(t.muc, H.quiz.map((q, i) => i)).length, 5);
    const moi = H.raDe(t.muc, de); assert.ok(moi.every(i => !de.includes(i)), 'ưu tiên câu chưa biết: ' + t.ten);
}
assert.deepEqual(plain(H.deNgay('2027-01-01')), plain(H.deNgay('2027-01-01')));
assert.notDeepEqual(plain(H.deNgay('2027-01-01')), plain(H.deNgay('2027-01-02')));
// Bầu cua: việc xin lộc đếm đúng, xong thì thay việc khác, không trùng.
{
    const van = (bets, dice) => ({ bets, dice, baCon: { ba: 'nai', tu: 'ga', na: 'ca' } });
    let q = H.bcTinh(['cua', 'lien', 'bao'], {}, van({ cua: 5 }, ['cua', 'tom', 'bau']), () => 0);
    assert.deepEqual(plain(q.xong.map(x => x.id)), ['cua']); assert.equal(q.dem.lien, 1); assert.ok(!q.viec.includes('cua')); assert.equal(new Set(q.viec).size, 3);
    assert.equal(H.bcTinh(['lien', 'bao', 'doi'], { lien: 1 }, van({ cua: 5 }, ['nai', 'tom', 'bau'])).dem.lien, 0, 'hụt thì mất chuỗi');
    assert.deepEqual(plain(H.bcTinh(['theoba', 'rieng', 'doi'], {}, van({ nai: 5 }, ['nai', 'nai', 'bau'])).xong.map(x => x.id)), ['theoba', 'doi']);
    assert.deepEqual(plain(H.bcTinh(['rieng', 'bao', 'bacua'], {}, van({ tom: 5, bau: 5, cua: 5 }, ['tom', 'tom', 'tom'])).xong.map(x => x.id)), ['rieng', 'bao', 'bacua']);
    for (let i = 0; i < 300; i++) { let v = []; while (v.length < 3) v.push(H.bcMoi(v)); assert.equal(new Set(v).size, 3); assert.ok(v.filter(id => H.faces.some(f => f[0] === id)).length <= 1); }
    assert.equal(H.baConDat({ ba: 'cua', thua: 0 }).ba, 'cua'); assert.equal(H.bcDanh(0), 'Khách ghé chiếu'); assert.equal(H.bcDanh(9), 'Dân chơi đầu xuân');
}
// Lô tô: câu rao đủ cho mọi số, số đang chờ tính đúng.
for (let n = 1; n <= 90; n++) for (let k = 0; k < 3; k++) assert.equal(H.rao(n, () => k).length, 2);
assert.equal(H.rao(21, () => 0), H.verses[1]);
assert.deepEqual(plain(H.dangCho([[1, 0, 2], [3, 4, 0], [5, 6, 7]], n => [1, 3, 4, 5].includes(n))), [2]);
assert.equal(H.ltDanh(0), 'Mới ngồi chiếu'); assert.equal(H.ltDanh(4), 'Tay dò có số');
// Đọc theo nhịp: bộ tên người nhà và hàng tám ô.
assert.deepEqual(plain(H.tenNha(' Bà Nội, Ba;Má,, Ba , ' + 'x'.repeat(30))), ['Bà Nội', 'Ba', 'Má', 'x'.repeat(10)]);
assert.equal(H.tenNha('a,b,c,d,e,f,g,h,i,j').length, 8);
for (let l = 0; l < H.rounds.length; l++) assert.equal(H.beatRow([[null, 'Ba'], [null, 'Má']], l).length, 8);
assert.equal(H.luatNhip.length, 4);
assert.equal(H.hinhCam([[1, 'a'], [1, 'a'], [2, 'b'], [1, 'a']])[1], 'b');
// Thế cờ hôm nay: ngày nào cũng ra một thế chơi được, máy nào cũng như nhau, và nước đậm nhất đúng là đậm nhất.
for (let i = 0; i < 60; i++) {
    const k = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10), q = H.quanDe(k), an = H.moves(q.board).map(m => H.nuocAn(q.board, ...m));
    assert.deepEqual(plain(H.quanDe(k)), plain(q), k);
    assert.ok(q.board.turn === 0 && !q.board.over && !q.board.score[0] && !q.board.score[1], k);
    assert.equal(q.best, Math.max(...an), k); assert.equal(H.nuocAn(q.board, ...q.nuoc), q.best, k);
    assert.ok(q.best >= 7 && an.filter(x => x === q.best).length <= 2 && new Set(an).size >= 3, k);
}
console.log('Passed: bầu cua payouts, 420 ô ăn quan games, 500 lô tô tickets, lunar dates, content.');
