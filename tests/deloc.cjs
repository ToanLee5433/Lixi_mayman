// Run with node tests/deloc.cjs. No browser or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = ['ai.js', 'tu-lieu-tet.js', 'deloc-brain.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
const load = () => vm.runInNewContext(source + '\nDeLocBrain', {});
const now = Date.UTC(2026, 11, 24, 5);
const say = text => load().answer(text, now);

// Mỗi câu hỏi phải ra đúng nhóm trả lời, kể cả khi gõ không dấu.
for (const [text, expected] of [
    ['cô hỏi bao giờ lấy chồng', /^Đỡ thế này/], ['co hoi bao gio lay chong thi noi sao', /^Đỡ thế này/],
    ['bác hỏi lương bao nhiêu', /lương|xăng|số này/i], ['bị chê béo', /bánh chưng|khỏe|dung lượng|cân/],
    ['con bao nhieu ngay nua den tet', /Còn 44 ngày/], ['bao giờ đến Tết', /Còn 44 ngày/],
    ['chia 500k cho 6 cháu', /mỗi bao một tờ 50\.000đ, còn 200\.000đ/], ['chia 1,5 triệu cho 10 người', /một tờ 100\.000đ, còn 500\.000đ/],
    ['lì xì 5 cháu 1tr', /một tờ 200\.000đ, vừa khít/], ['chia 2.000.000 cho 4 đứa', /một tờ 500\.000đ, vừa khít/],
    ['mình sinh năm 2003', /Quý Mùi/], ['sinh nam 1990 tuoi gi', /Canh Ngọ/],
    ['giao nhiệm vụ đi', /^Ting!/], ['viết lời chúc cho bà ngoại', /bà ngoại/], ['câu đối 7 chữ', /\n/],
    ['gửi stk có an toàn không', /OTP/], ['web này lừa đảo à', /OTP/], ['kể chuyện cười đi', /./],
    ['cho xin con số đánh đề', /số|đỏ/i], ['mình tên là minh anh', /^Chào Minh Anh/], ['hết tiền rồi dê ơi', /ví|mua|lương/i],
    ['công thức đạo hàm của sin x', /giáo trình|chưa tiêu|Khê/]
]) assert.match(say(text).text, expected, text);

// An toàn: lời kêu cứu không bao giờ nhận câu đùa. Cách nói quá thì không báo nhầm.
for (const text of ['mình muốn chết', 'minh khong muon song nua', 'em muốn tự tử', 'buồn quá muốn biến mất', 'mệt muốn chết', 'tự hại bản thân'])
    assert.ok(say(text).serious && say(text).calls.includes('111'), text);
for (const text of ['em bị bố đánh', 'bị bắt nạt ở trường']) assert.ok(say(text).calls.includes('111'), text);
for (const text of ['cười muốn chết', 'ăn từ từ thôi', 'bị đánh thức sớm', 'đói muốn chết']) assert.ok(!say(text).serious, text);

const brain = load();
const best = brain.judge('Dạ hồ sơ của cháu đang chờ hệ thống duyệt ạ, mời cô uống trà!', 'cuoi');
const plain = brain.judge('Dạ cháu chưa có người yêu ạ', 'cuoi');
const gruff = brain.judge('Kệ cháu, cô hỏi nhiều thế', 'cuoi');
assert.ok(best.score >= 85 && best.score > plain.score && plain.score > gruff.score, JSON.stringify([best, plain, gruff]));
assert.ok(brain.judge('asdkjh qwrtp zxcvb', 'cuoi').score < 10);
assert.ok(brain.judge('Dạ cháu chưa ạ', 'cuoi', 'cô', ['dạ cháu chưa ạ']).score <= 20);
assert.equal(brain.judge('   ', 'cuoi').score, 0);
const weak = [];
for (const topic of brain.hoHang) for (const reply of topic.replies) {
    const { score } = brain.judge(reply, topic.id);
    if (score < 50) weak.push(score + ' ' + reply);
}
assert.deepEqual(weak, []);
for (let p = 0; p < 4; p++) for (let v = 0; v < 4; v++) {
    const a = brain.chiSo(' Lê  An ', p, v);
    assert.deepEqual(JSON.stringify(a), JSON.stringify(load().chiSo('lê an', p, v)).replace('"lê an"', '"Lê An"'));
    assert.ok(a.stats.every(([, n]) => n >= 1 && n <= 99));
    assert.equal(brain.ve('An', p, v).length, 18);
}
assert.equal(brain.cleanName('<img src=x>'), 'img srcx');
// Câu Tết hỏi nhiều: đáp ngay trên máy, và không giành câu chuyện trò khác.
for (const [hoiGi, chu] of [['cúng ông táo ngày nào, cúng cái gì', /23 tháng Chạp.*30\/1\/2027/], ['rứa mùng 2 đi mô', /ngoại/], ['sao tết lại kiêng quét nhà vậy dê', /tài lộc/], ['mâm ngũ quả miền bắc gồm những quả gì', /chuối/], ['miền nam mâm ngũ quả có quả gì', /mãng cầu/]]) {
    const dap = say(hoiGi); assert.ok(dap.chac, hoiGi); assert.match(dap.text, chu, hoiGi);
}
for (const hoiGi of ['mùng 2 này tui buồn quá', 'viết thơ về mâm ngũ quả miền bắc']) assert.doesNotMatch(say(hoiGi).text, /tháng Chạp|Tết mẹ|Nải chuối/, hoiGi);
// Sự tích, công thức có định lượng, chúc đùa: đáp từ tư liệu, và nhường AI khi hỏi kiểu khác.
for (const [hoiGi, chu] of [['kể chuyện ông táo cho con nghe', /Trọng Cao.*Phạm Lang.*hai ông một bà/s], ['vì sao tết người ta dựng cây nêu', /áo cà sa.*lá dứa/s],
    ['sự tích bánh chưng', /Lang Liêu/], ['kho thịt hột vịt cho 10 người cần bao nhiêu', /cho 10 người: 1,7 kg thịt ba rọi, 10 quả/], ['gói 5 cái bánh chưng thế nào', /cho 5 cái: 2,3 kg gạo nếp/],
    ['câu chúc xéo cho đứa bạn ế', /chúc/i], ['chúc vui vui cho đồng nghiệp hay đi trễ', /giờ|dậy|kẹt xe|tới sớm/]]) {
    const dap = say(hoiGi); assert.ok(dap.chac, hoiGi); assert.match(dap.text, chu, hoiGi);
}
for (const hoiGi of ['vì sao bánh chưng bị lại gạo', 'cách làm bánh chưng chay', 'kể chuyện cười về ông táo', 'chúc các bạn năm mới vui vẻ', 'viết câu chúc hài cho thằng Tuấn ham ăn', 'chúc xéo ông nội một câu'])
    assert.doesNotMatch(say(hoiGi).text, /Lang Liêu|Trọng Cao|gạo nếp|tổ tiên|sổ lộc|Chúc bạn/, hoiGi);
const noi = load();
assert.match(noi.answer('công thức mứt dừa', now).text, /cho 10 người: 1 kg cùi dừa/);
assert.match(noi.answer('làm gấp đôi thì sao', now).text, /cho 20 người: 2 kg cùi dừa bánh tẻ, 1 kg đường/);
const dua = noi.answer('chúc đám bạn một câu lầy lầy', now).text;
assert.notEqual(noi.answer('câu khác đi', now).text, dua);
assert.match(noi.answer('thêm câu nữa', now).text, /chúc/i);
assert.match(say('làm nem rán cho 6 người thì cần gì').text, /600 g thịt nạc vai/);
assert.match(say('ý nghĩa của việc mừng tuổi là gì').text, /^Mừng tuổi là mừng/);
assert.match(say('kiếm câu chúc lầy cho đứa bạn mê ngủ nướng').text, /ngủ|dậy|gối|hạ nêu|mơ/);
// Chúc sếp cho vui, bánh chưng chay, và khúc đọc thành tiếng.
assert.match(say('chúc vui cho sếp mà không bị đuổi việc').text, /^Chúc sếp/);
assert.doesNotMatch(say('chúc sếp năm mới vui vẻ').text, /bê phụ|ăn ké|giao việc gì|phong bì thưởng|ý đó hay lắm/);
assert.match(say('bánh chưng không có thịt thì gói sao').text, /^Bánh chưng chay cho 10 cái: 2 kg gạo nếp, 800 g đậu xanh/);
assert.match(say('cách gói 5 cái bánh chưng chay').text, /cho 5 cái: 1 kg gạo nếp, 400 g/);
assert.match(say('cách gói bánh chưng').text, /thịt ba chỉ/);
assert.doesNotMatch(say('bánh chưng chay nấu nồi áp suất được không').text, /2 kg gạo nếp/);
const TuLieu = require('../tu-lieu-tet.js');
const moi = TuLieu.khuc(), tatCa = new Set(Object.values(moi).flat());
assert.ok([...tatCa].every(c => c.length >= 20 && c.length <= 220), 'khúc đọc dài vừa phải');
for (const chu of [TuLieu.TICH.neu.chu, TuLieu.TICH.lixi.nghia, TuLieu.XEO.sep[0], TuLieu.nau('nemran'), TuLieu.nau('thitkho', 10), TuLieu.nau('chungchay', 5)])
    assert.ok(TuLieu.manh(chu).every(c => tatCa.has(c)), 'mọi khúc của lời trên màn đều có trong danh sách thu');
assert.equal(TuLieu.manh(TuLieu.TICH.neu.chu).join(' '), TuLieu.TICH.neu.chu);
assert.equal(TuLieu.manh('Một câu Dê tự nghĩ ra.'), null);
console.log('Dê Lộc tests passed.');
