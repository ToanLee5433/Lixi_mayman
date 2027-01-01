// Tiếng nói: lời trong mã khớp tiếng đã thu, mốc đủ cho từng vai, và phần chọn giọng máy đọc. Chạy: node tests/giong.cjs
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const doc = file => fs.readFileSync(path.join(root, file), 'utf8');
const json = file => JSON.parse(doc(file));
const nap = (files, name, env = {}) => vm.runInNewContext(files.map(doc).join('\n') + '\n' + name, { TextEncoder, setTimeout, ...env });

// ---------- Câu thu sẵn từng tệp ----------
const Giong = nap(['giong-co.js', 'giong.js'], 'Giong');
const { loto, ve, me, de, cho } = require('../tools/giong/loi-co-san.cjs');
assert.deepEqual(json('tools/giong/loto-loi.json'), JSON.parse(JSON.stringify(loto())), 'Câu rao đổi rồi: chạy node tools/giong/loi-co-san.cjs rồi tạo lại tiếng');
assert.deepEqual(json('tools/giong/ve-loi.json'), JSON.parse(JSON.stringify(ve())), 'Câu vè đổi rồi: chạy node tools/giong/loi-co-san.cjs rồi tạo lại tiếng');
assert.deepEqual(json('tools/giong/me-loi.json'), JSON.parse(JSON.stringify(me())), 'Lời mẹ đổi rồi: chạy node tools/giong/loi-co-san.cjs rồi tạo lại tiếng');
assert.deepEqual(json('tools/giong/de-loi.json'), JSON.parse(JSON.stringify(de())), 'Lời Dê đổi rồi: chạy node tools/giong/loi-co-san.cjs rồi tạo lại tiếng');
for (const bo of ['loto', 've', 'de', 'me']) {
    for (const cau of Object.values(json(`tools/giong/${bo}-loi.json`)).flat()) {
        assert.ok(Giong.coThu(bo, cau), `${bo}: chưa thu "${cau}"`);
        assert.ok(fs.statSync(path.join(root, `art/giong/c/${Giong.ma(cau)}.mp3`)).size > 1500, `${bo}: tệp tiếng rỗng cho "${cau}"`);
    }
}
assert.equal(Giong.coThu('loto', 'Câu này chưa thu.'), false);
assert.deepEqual(json('tools/giong/cho-loi.json'), JSON.parse(JSON.stringify(cho())), 'Câu ở Chen Chợ đổi rồi: chạy node tools/giong/loi-co-san.cjs rồi tạo lại tiếng');
for (const [ten, ds] of Object.entries(cho())) for (const cau of ds) {
    assert.ok(Giong.coThu('cho_' + ten, cau), `Chen Chợ: ${ten} chưa thu "${cau}"`);
    assert.ok(fs.statSync(path.join(root, `art/giong/c/${Giong.ma(cau)}.mp3`)).size > 1500, `Chen Chợ: tệp tiếng rỗng cho "${cau}"`);
}

// ---------- Gói tiếng của từng vai ----------
for (const [moc, bien, loi] of [['bai-giong-moc.js', 'BaiGiongMoc', 'loi.json'], ['phao-giong-moc.js', 'PhaoGiongMoc', 'phao-loi.json']]) {
    const m = nap([moc], bien), goc = json('tools/giong/' + loi), bo = moc.split('-')[0];
    assert.deepEqual(JSON.parse(JSON.stringify(m.loi)), goc, `${loi} đổi rồi mà chưa tạo lại tiếng`);
    for (const [ten, cho] of Object.entries(m.moc)) {
        assert.ok(fs.existsSync(path.join(root, `art/giong/${bo}-${ten}.mp3`)), `thiếu gói ${bo}-${ten}`);
        for (const [loai, ds] of Object.entries(goc)) {
            if (bo === 'bai') assert.equal(cho[loai].length, ds.length, `${ten} thiếu câu ${loai}`);
            else if (!loai.startsWith('chao_') || loai === 'chao_' + ten) for (const c of ds) assert.ok(cho[c]?.[1] > .15, `${ten} thiếu câu "${c}"`);
        }
    }
}

// ---------- Giọng đọc của máy ----------
const doc_ = [];
const giongGia = ds => ({
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    window: { speechSynthesis: { getVoices: () => ds, cancel() { }, speak(u) { doc_.push(u); u.onend(); } } }
});
const ds = [
    { name: 'Microsoft An', lang: 'vi-VN', localService: true, voiceURI: 'an' },
    { name: 'Microsoft HoaiMy Online (Natural)', lang: 'vi-VN', localService: false, voiceURI: 'my' },
    { name: 'Google US English', lang: 'en-US', localService: false, voiceURI: 'en' }
];
const may = env => { const g = giongGia(env); return nap(['giong.js'], 'Giong', { ...g, SpeechSynthesisUtterance: g.SpeechSynthesisUtterance }); };
assert.match(may(ds).giongViet().v.name, /Natural/, 'ưu tiên giọng tự nhiên');
assert.equal(may(ds).giongViet({ rieng: true }).v.name, 'Microsoft An', 'lời riêng tư chỉ dùng giọng trong máy');
assert.equal(may(ds.slice(2)).noi('Chào bạn.'), false, 'máy không có giọng Việt thì để nơi gọi tự lo');
assert.deepEqual(JSON.parse(JSON.stringify(Giong.tach('Chào “Tí” nha! Ăn mứt chưa?\nNgồi đây... chơi 🎉 chút'))), ['Chào Tí nha!', 'Ăn mứt chưa?', 'Ngồi đây...', 'chơi chút']);

const doc50 = Giong.tach('Lì xì **50k** (cho Tí) lúc 7h30 mùng 1/1 nha 🎉 - còn 200.000đ để dành.');
assert.deepEqual(JSON.parse(JSON.stringify(doc50)), ['Lì xì 50 nghìn, cho Tí, lúc 7 giờ 30 mùng 1 tháng 1 nha, còn 200.000 đồng để dành.']);
assert.ok(!/\(\?<[=!]/.test(doc('giong.js')), 'iPhone cũ không hiểu lookbehind');

(async () => {
    const g = may(ds);
    await new Promise(xong => assert.equal(g.noi('Một. Hai!', { xong }), true));
    assert.deepEqual(doc_.map(u => u.text), ['Một.', 'Hai!']);
    console.log('Tiếng nói: đạt.');
})();
