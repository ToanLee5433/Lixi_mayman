// Tiếng dựng bằng mã: không vỡ, không lệch, đúng cao độ, và mọi câu nhạc chỉ gọi tiếng có thật.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..'), read = name => fs.readFileSync(path.join(root, name), 'utf8');
const box = { module: {}, localStorage: { getItem: () => null, setItem() { } }, document: { getElementById: () => null, addEventListener() { } }, performance, console };
box.window = box; vm.createContext(box); vm.runInContext(read('am.js') + ';this.Sound = Sound; this.Nhac = Nhac;', box);
const { AmSac } = box.module.exports, { Sound } = box, rate = 44100;
for (const name of AmSac.names) {
    const start = performance.now(), sides = AmSac.render(name, rate), took = performance.now() - start;
    assert.ok(sides.length <= 2 && took < 400, name + ' dựng quá lâu: ' + took);
    let peak = 0; for (const side of sides) { for (const x of side) { assert.ok(Number.isFinite(x), name + ' có mẫu hỏng'); peak = Math.max(peak, Math.abs(x)); } assert.ok(Math.abs(side.at(-1)) < .02, name + ' bị cắt ngang ở cuối'); }
    assert.ok(peak > .85 && peak < .93, name + ' sai mức: ' + peak); assert.ok(Sound.mix[name], name + ' thiếu trong bảng mức to nhỏ');
}
// Đàn tranh, sáo, đàn bầu phải đúng nốt, nếu không combo nghe phô
for (const [name, want] of [['tranh', 523.25], ['sao', 698.46], ['bau', 349.23]]) {
    const [wave] = AmSac.render(name, rate), from = Math.floor(.2 * rate); let best = 0, at = 0;
    for (let lag = Math.floor(rate / want * .8); lag < rate / want * 1.25; lag++) { let sum = 0; for (let i = 0; i < 8192; i++) sum += wave[from + i] * wave[from + i + lag]; if (sum > best) { best = sum; at = lag; } }
    assert.ok(Math.abs(rate / at / want - 1) < .02, `${name} lệch nốt: ${rate / at} thay vì ${want}`);
}
for (const [cue, parts] of Object.entries(Sound.cues)) for (const [name, when] of parts) assert.ok(Sound.mix[name] && when >= 0, `câu ${cue} gọi tiếng lạ ${name}`);
// Mọi chỗ gọi Sound.play trong trang đều trúng một tiếng có thật
for (const file of fs.readdirSync(root).filter(name => /\.js$/.test(name))) for (const [, name] of read(file).matchAll(/Sound\.play\('([\w-]+)'/g)) assert.ok(Sound.cues[name] || Sound.mix[name], `${file} gọi tiếng lạ ${name}`);
console.log('am: ok');
