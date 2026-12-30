// Exercise Studio's public actions without a browser, network or Firebase.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scripts = ['ai.js', 'ai-may.js', 'studio.js'].map(filename => new vm.Script(
    fs.readFileSync(path.join(__dirname, '..', filename), 'utf8'), { filename }
));

function session(collection) {
    const nodes = new Map();
    function createElement() {
        return {
            classList: { toggle() {} },
            querySelectorAll: () => [],
            getBoundingClientRect: () => ({ bottom: 250 }),
            replaceChildren() {}, replaceWith() {}, setAttribute() {}, showModal() {}, focus() {}, setSelectionRange() {}
        };
    }
    const getElementById = id => {
        if (!nodes.has(id)) nodes.set(id, createElement());
        return nodes.get(id);
    };
    const tones = [0,1,2].map(studioTone => ({...createElement(),dataset:{studioTone}}));
    const createDialog = () => ({...createElement(), querySelectorAll: selector => selector === '[data-studio-tone]' ? tones : []});
    const storage = new Map();
    const page = vm.createContext({
        document: { getElementById, createElement: createDialog, body: { append() {} } },
        window: { innerHeight: 800 }, navigator: {}, location: { hostname: 'localhost' }, Option: function Option() {},
        localStorage: { getItem: k => storage.get(k), setItem: (k, v) => storage.set(k, v) }
    });
    scripts[0].runInContext(page);
    scripts[1].runInContext(page);
    if (collection !== undefined) {
        vm.runInContext('const TetCollection = ' + JSON.stringify(collection), page);
    }
    scripts[2].runInContext(page);
    const studio = vm.runInContext('Studio', page);
    const field = id => getElementById('studio-' + id);
    studio.open();
    return {
        field, storage, tones, studio,
        suggest(prompt = '', expected = 'Bộ sưu tập Tết') {
            field('idea').value = prompt;
            field('generate').onclick();
            assert.equal(field('source').textContent, expected, prompt);
            return field('text').textContent;
        }
    };
}

const local = 'Gợi ý trên máy';
const wish = { kind: 'wish', choice: 0, tone: 0, theme: 0, text: 'Chúc cả nhà mình một năm sum vầy.' };
for (const invalid of [undefined, null, false, [], {}, 'missing', [
    null, 12, {}, { ...wish, text: 42 }, { ...wish, text: '    ' },
    { ...wish, tone: '0' }, { ...wish, text: 'a'.repeat(137) },
    { ...wish, text: '<script>Invalid</script>' }, { ...wish, text: 'Ẩn\u202e chữ' }
]]) {
    assert.match(session(invalid).suggest('', local), /cả nhà/);
}

const custom = session([
    { ...wish, tone: 1 }, { ...wish, theme: 2 }, { ...wish, choice: 1 }, { ...wish, text: null },
    wish, wish, { ...wish, text: 'Đầu xuân, chúc cả nhà luôn bên nhau!' }
]);
assert.equal(custom.suggest(), wish.text);
custom.field('save').onclick();
assert.equal(JSON.parse(custom.storage.get('lixi-studio-favorites-v1'))[0].curated, true);
assert.equal(custom.suggest(), 'Đầu xuân, chúc cả nhà luôn bên nhau!');
assert.match(custom.suggest('', local), /cả nhà/);
custom.field('undo').onclick();
assert.equal(custom.field('source').textContent, 'Bộ sưu tập Tết');
const revised = custom.field('revision');
custom.field('edit').onclick();
revised.value = 'Tết nhà mình vui quá!';
custom.field('done').onclick();
assert.equal(custom.field('source').textContent, 'Lời của bạn');

const defaults = [0, 1, 1, 7, 5, 2, 6].map((theme, choice) => ({
    ...wish, choice, theme, text: 'Lời chúc số ' + choice
}));
const families = session(defaults);
for (const item of defaults) {
    families.field('choice').selectedIndex = item.choice;
    families.field('choice').onchange();
    assert.equal(families.suggest(), item.text);
}
const specific = session([
    { ...wish, choice: 2, theme: 1 }, { ...wish, choice: 2, theme: 3, text: 'Con nhớ bố mẹ ở quê nhà.' },
    { kind: 'challenge', choice: 1, tone: 1, theme: 7, text: 'Mời hội bạn đoán nhé!' }
]);
assert.match(specific.suggest('Chúc mẹ sức khỏe', local), /Con chúc mẹ /);
assert.equal(specific.suggest('chuc bo me o xa'), 'Con nhớ bố mẹ ở quê nhà.');
assert.match(specific.suggest('thử thách đồng nghiệp đoán từ', local), /đồng nghiệp/);
assert.equal(specific.suggest('thử thách hội bạn đoán từ'), 'Mời hội bạn đoán nhé!');
const other = session([
    { kind: 'couplet', choice: 1, tone: 2, text: 'Sai số chữ\nSai số chữ' },
    { kind: 'couplet', choice: 1, tone: 2, theme: 0, text: 'Tết đến muôn nhà vui đón lộc\r\nXuân về trăm họ rộn mừng công' },
    { kind: 'invite', choice: 2, tone: 2, text: 'Trân trọng mời đồng nghiệp cùng đón xuân!' }
]);
assert.equal(other.suggest('cau doi 7 chu tai loc'), 'Tết đến muôn nhà vui đón lộc\nXuân về trăm họ rộn mừng công');
assert.equal(other.suggest('Mời đồng nghiệp trang trọng'), 'Trân trọng mời đồng nghiệp cùng đón xuân!');
// Check the reviewed file, including all voices and special themes.
const release = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'art/tet-collection.js'), 'utf8') + '\nTetCollection');
for (const entry of release) {
    const page = session(release);
    const idea = entry.kind === 'wish' && entry.theme === 3 ? 'ở xa' :
        entry.kind === 'wish' && entry.theme === 4 ? 'tri ân' : '';
    page.studio.open(entry.kind);
    page.field('choice').selectedIndex = entry.choice;
    page.field('choice').onchange();
    page.tones[entry.tone].onclick();
    assert.equal(page.suggest(idea),entry.text);
    assert.notEqual(page.suggest(idea,local),entry.text);
}
console.log('Passed: collection matching, source labels, history, edits, saved items, local fallback.');
