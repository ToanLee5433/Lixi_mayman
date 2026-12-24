// Run with node tests/local-tools.cjs. No browser, network or Firebase required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Exercise the actual browser scripts with reproducible choices. Neither
// document nor any storage APIs are available during inference or splitting.
const math = Object.create(Math);
const load = (file, name) => vm.runInNewContext(
    fs.readFileSync(path.join(__dirname, '..', file), 'utf8') + '\n' + name,
    { Math: math }, { filename: file }
);
const ai = load('ai.js', 'TetAI');
const budget = load('budget.js', 'Budget');
const initial = Object.freeze({ kind: 'wish', choice: 0, tone: 0 });
const intents = [
    // Prompt, activity, recipient (or verse length), tone, theme.
    ['Viết lời chúc Tết ông bà bình an', 'wish', 1, 0, 1],
    ['chuc ong ba suc khoe', 'wish', 1, 0, 1],
    ['Chúc bố mẹ ở xa', 'wish', 2, 0, 3],
    ['Chúc người yêu ngọt ngào', 'wish', 3, 0, null],
    ['CHUC HOI BAN THAT HAI HUOC', 'wish', 4, 1, null],
    ['Chúc sếp năm mới thành công', 'wish', 5, 0, 2],
    ['Tri ân thầy cô nhân Tết'.normalize('NFD'), 'wish', 6, 0, 4],
    ['cau doi 5 chu sum vay', 'couplet', 0, 0, 0],
    ['Câu đối đỏ bảy chữ tài lộc', 'couplet', 1, 2, 2],
    ['Thử thách đoán ý cho cả nhà', 'challenge', 0, 1, null],
    ['tro choi dong vai cho hoi ban', 'challenge', 1, 2, null],
    ['Mời đồng nghiệp vào phòng thật trang trọng', 'invite', 2, 2, null],
    ['ru hoi ban vao phong li xi', 'invite', 1, 0, null]
];
for (const [prompt, ...expected] of intents) {
    const { kind, choice, tone, theme } = ai.infer(prompt, initial);
    assert.deepEqual([kind, choice, tone, theme], expected, prompt);
}

// One independently loaded model per simulated visitor. Each starts from a
// different activity than the one requested. These are regression examples,
// not an estimate of real-world language accuracy or a Firebase load test.
const visitors = [
    ['Chúc mừng năm mới đồng nghiệp trang trọng', 'wish', 5, 2, /đồng nghiệp/],
    ['chuc mung nam moi dong nghiep trang trong', 'wish', 5, 2, /đồng nghiệp/],
    ['Chúc anh chị em công ty thật nhiều sức khỏe', 'wish', 5, 0, /khỏe/],
    ['Chúc ba, năm mới bình an!', 'wish', 2, 0, /^Con chúc ba /, 'Ba'],
    ['Chúc bà, năm mới bình an!', 'wish', 1, 0, /^Cháu kính chúc bà /, 'Bà'],
    ['chuc ba noi binh an', 'wish', 1, 0, /bà nội/, 'Bà nội'],
    ['Chúc ba má năm mới mạnh khỏe', 'wish', 2, 0, /ba má/, 'Ba má'],
    ['Chúc sếp năm mới thật nhiều thành công', 'wish', 5, 0, /Kính chúc sếp/, 'Sếp'],
    ['Chúc mẹ năm mới thật nhiều sức khỏe', 'wish', 2, 0, /Con chúc mẹ /, 'Mẹ'],
    ['Cảm ơn cô giáo nhân dịp Tết', 'wish', 6, 0, /biết ơn/, 'Cô'],
    ['Chúc đối tác một năm làm ăn phát đạt', 'wish', 5, 0, /Quý đối tác/, 'Quý đối tác'],
    ['Chúc bố mẹ quê nhà, con ăn Tết xa quê', 'wish', 2, 0, /xa|đoàn tụ/],
    ['Xin câu đối 7 chữ chúc bố mẹ sức khỏe', 'couplet', 1, 1, /\n/],
    ['5 chu tai loc', 'couplet', 0, 2, /\n/],
    ['Câu đối bảy chữ chúc cả nhà năm mới vui vẻ', 'couplet', 1, 0, /\n/],
    ['Thử thách chúc Tết ba câu cho cả nhà', 'challenge', 0, 0, /cả nhà/],
    ['Tro choi li xi cho dong nghiep doan tu', 'challenge', 1, 1, /đồng nghiệp đoán/],
    ['Lời mời vào chơi thử thách vui nhộn', 'invite', 0, 1, /phòng lì xì/],
    ['Mời hội bạn vào phòng chúc Tết nhau', 'invite', 1, 0, /hội bạn/],
    ['Mời gia đình đón năm mới', 'invite', 0, 0, /cả nhà/]
];
for (const [prompt, kind, choice, tone, match, recipient] of visitors) {
    const app = load('ai.js', 'TetAI');
    const previous = kind === 'wish' ? {kind:'challenge',choice:1,tone:2} : initial;
    for (const n of [0, .5, 1 - Number.EPSILON]) {
        math.random = () => n;
        const draft = app.generate(prompt, previous);
        assert.deepEqual([draft.kind, draft.choice, draft.tone], [kind, choice, tone], prompt);
        assert.equal(app.recipient(draft), recipient, prompt);
        assert.match(draft.text, match, prompt);
        assert.ok(draft.text.length <= (kind === 'wish' || kind === 'couplet' ? 136 : 160));
    }
}
const privateDraft = ai.generate('Chúc mẹ Qqq999 đầu năm', initial);
assert.doesNotMatch(JSON.stringify(privateDraft), /qqq999/i);
assert.equal(ai.recipient({...privateDraft, person: '__proto__'}), undefined);
assert.equal(ai.recipient({...privateDraft, choice: 1}), undefined);

const people = ['cả nhà', 'ông bà', 'bố mẹ', 'người thương', 'hội bạn', 'đồng nghiệp', 'thầy cô'];
const topics = ['', 'sum vầy', 'sức khỏe', 'tài lộc', 'ở xa', 'tri ân'];
const draws = [0, .25, .5, .75, 1 - Number.EPSILON];
let generated = 0;
for (const [kind, count] of Object.entries({ wish: people.length, couplet: 2, challenge: 2, invite: 3 })) {
    for (let choice = 0; choice < count; choice++) {
        for (let tone = 0; tone < 3; tone++) {
            const current = Object.freeze({ kind, choice, tone });
            for (const topic of kind === 'wish' ? topics : ['']) {
                for (const first of draws) for (const next of draws) {
                    let calls = 0;
                    math.random = () => calls++ === 0 ? first : next;
                    const draft = ai.generate(topic, current);
                    assert.deepEqual([draft.kind, draft.choice, draft.tone], [kind, choice, tone], topic);
                    const { text } = draft;
                    const limit = kind === 'wish' || kind === 'couplet' ? 136 : 160;
                    assert.ok(text.trim().length > 0 && text.length <= limit, text);
                    assert.doesNotMatch(text, /undefined|null|NaN/);
                    if (kind === 'wish') assert.ok(text.includes(people[choice]), text);
                    if (kind === 'challenge') assert.match(text, choice ? /hội bạn/ : /cả nhà/);
                    if (kind === 'invite') assert.match(text, /phòng lì xì/);
                    if (kind === 'couplet') {
                        const lengths = text.split('\n').map(line => line.trim().split(/\s+/u).length);
                        assert.deepEqual(lengths, choice ? [7, 7] : [5, 5], text);
                        const [first, second] = text.normalize('NFD').split('\n');
                        const risingOrBroken = /[\u0301\u0303\u0309\u0323]/u;
                        assert.match(first.split(' ').at(-1), risingOrBroken, text);
                        assert.doesNotMatch(second.split(' ').at(-1), risingOrBroken, text);
                    }
                    generated++;
                }
            }
        }
    }
}

for (const amount of ['1000000', '1.000.000', '1,000,000', ' 1 000 000 ']) {
    assert.equal(budget.parse(amount), 1_000_000);
}
for (const amount of ['', '-100', '1.25', '1.23.456', '1,000.000', '1e6', '50k']) {
    assert.ok(Number.isNaN(budget.parse(amount)), amount);
}
for (const [total, count] of [[0, 2], [5, 6], [100, 1], [500, 13], [100, 2.5], [20.5, 3], [NaN, 2], [2_000_000_001, 2]]) {
    assert.equal(budget.split(total, count, 'mix').length, 0);
}

let allocations = 0;
for (let n = 2; n <= 12; n++) {
    const max = n * 1_000_000_000;
    const totals = [n, n + 1, 99, 1_000, 88_888, 500_000, 1_234_567, 1_000_000_000, max - n, max - 1, max];
    for (const mode of ['mix', 'equal', 'big']) for (const total of totals) {
        for (const draw of mode === 'mix' ? draws : [0]) {
            math.random = () => draw;
            const values = budget.split(total, n, mode);
            const label = mode + ' ' + total + ' / ' + n;
            assert.equal(values.length, n, label);
            assert.equal(values.reduce((sum, v) => sum + v, 0), total, label);
            assert.ok(values.every(v => Number.isInteger(v) && v >= 1 && v <= 1_000_000_000), label);
            assert.ok(values.every((v, i) => !i || v <= values[i - 1]), label);
            if (mode === 'equal') assert.ok(values[0] - values.at(-1) <= 1, label);
            if (mode === 'big' && total > n && total <= max - (n - 1)) assert.ok(values[0] > values[1], label);
            allocations++;
        }
    }
}
console.log('Passed:', intents.length, 'intent cases,', visitors.length, 'isolated model sessions,', generated, 'drafts,', allocations, 'budget allocations.');
