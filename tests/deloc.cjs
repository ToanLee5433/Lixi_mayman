// Run with node tests/deloc.cjs. No browser or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = ['ai.js', 'deloc-brain.js'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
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
for (const hoiGi of ['kể chuyện ông táo cho con nghe', 'mùng 2 này tui buồn quá', 'viết thơ về mâm ngũ quả miền bắc']) assert.doesNotMatch(say(hoiGi).text, /tháng Chạp|Tết mẹ|Nải chuối/, hoiGi);
console.log('Dê Lộc tests passed.');
