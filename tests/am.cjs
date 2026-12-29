// Tiếng là tệp thu sẵn: mọi tên được gọi đều có thật, bảng vị trí nằm trong tệp, nhạc đủ dài để lặp, và gói vẫn nhẹ.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..'), read = name => fs.readFileSync(path.join(root, name), 'utf8');
const box = { module: {}, localStorage: { getItem: () => null, setItem() { } }, document: { getElementById: () => null, addEventListener() { } }, performance, console };
box.window = box; vm.createContext(box); vm.runInContext(read('am.js'), box);
const { Sound, Nhac } = box.module.exports;

// Độ dài tệp MP3: cộng từng khung
function seconds(file) {
    const data = fs.readFileSync(path.join(root, file)); let at = 0, total = 0;
    if (data.toString('latin1', 0, 3) === 'ID3') at = 10 + ((data[6] << 21) | (data[7] << 14) | (data[8] << 7) | data[9]);
    while (at + 4 <= data.length) {
        assert.ok(data[at] === 0xff && (data[at + 1] & 0xfe) === 0xfa, file + ' hỏng ở byte ' + at); // MPEG-1 lớp III
        const rate = [44100, 48000, 32000][(data[at + 2] >> 2) & 3], kbps = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320][data[at + 2] >> 4];
        at += Math.floor(144000 * kbps / rate) + ((data[at + 2] >> 1) & 1); total += 1152 / rate;
    }
    return total;
}
const packs = { cham: seconds('art/am/cham.mp3'), le: seconds('art/am/le.mp3') };
assert.deepEqual(Object.keys(Sound.bang).sort(), Object.keys(Sound.mix).sort(), 'bảng vị trí và bảng mức to nhỏ phải cùng tên');
for (const [name, [pack, ...cuts]] of Object.entries(Sound.bang)) {
    assert.ok(packs[pack] && cuts.length, name + ' không có trong gói');
    for (const [at, long] of cuts) assert.ok(at >= .25 && long > .01 && at + long < packs[pack], `${name} nằm ngoài tệp ${pack}`);
    if (Sound.cao[name]) assert.equal(Sound.cao[name].length, cuts.length, name + ' thiếu tần số');
}
for (const name of ['tranh', 'nguyet', 'sao', 'bau', 'chuong']) assert.ok(Sound.cao[name]?.every(hz => hz > 100 && hz < 2500), name + ' chưa đo nốt');
for (const [cue, parts] of Object.entries(Sound.cues)) for (const [name, when] of parts) assert.ok(Sound.bang[name] && when >= 0, `câu ${cue} gọi tiếng lạ ${name}`);
// Mọi chỗ gọi tiếng trong trang đều trúng một tiếng có thật, kể cả các hàm gọi tắt play(), sound(), ring() của từng trò
for (const file of fs.readdirSync(root).filter(name => /\.js$/.test(name) && name !== 'three.js')) {
    const source = read(file);
    for (const [, name] of source.matchAll(/Sound\.play\('([\w-]+)'/g)) assert.ok(Sound.cues[name] || Sound.mix[name], `${file} gọi tiếng lạ ${name}`);
    for (const [, name] of source.matchAll(/Sound\.voice\('([\w-]+)'|\bhit\('([\w-]+)'/g)) assert.ok(!name || Sound.mix[name], `${file} gọi tiếng lạ ${name}`);
}
// Nhạc: tệp đủ dài cho đoạn lặp [1 giây, 1 giây + một vòng]
for (const [name, { bpm, phach }] of Object.entries(Nhac.bai)) for (const [file, beats] of [[`art/am/nhac-${name}.mp3`, phach], [`art/am/nhac-${name}-nhip.mp3`, 32]]) {
    assert.ok(seconds(file) >= 1 + beats * 60 / bpm + .5, file + ' ngắn hơn vòng lặp');
    assert.ok(fs.statSync(path.join(root, file)).size < 750e3, file + ' nặng quá');
}
assert.ok(fs.statSync(path.join(root, 'art/am/cham.mp3')).size + fs.statSync(path.join(root, 'art/am/le.mp3')).size < 450e3, 'gói tiếng nặng quá');
assert.match(read('art/am/NGUON.txt'), /MIT[\s\S]*Frank Wen/);
console.log('am: ok');
