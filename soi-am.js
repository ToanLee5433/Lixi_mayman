// Tiếng của Sói Về Ăn Tết: trống đình, mõ, tiếng hú, gà gáy, pháo, gió, dế, đàn tranh. Tự tổng hợp bằng WebAudio,
// không tải thêm tệp nào ngoài giọng ông từ (art/giong/soi.mp3).
const SoiAm = (() => {
    let ac = null, ra, vang, nhacRa, nenRa, ghi = null, giong = null, nguon = null, tatHet = false;
    const onNao = [];
    function mo() {
        if (ac) { ac.resume?.(); return ac; }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        const nen = ac.createDynamicsCompressor(); nen.threshold.value = -14; nen.ratio.value = 4;
        ra = ac.createGain(); ra.gain.value = .9; ra.connect(nen); nen.connect(ac.destination);
        if (ac.createMediaStreamDestination) { ghi = ac.createMediaStreamDestination(); nen.connect(ghi); }
        // Vang sân đình: đáp ứng xung tự sinh, tắt dần trong hai giây.
        const dai = Math.floor(ac.sampleRate * 2), ir = ac.createBuffer(2, dai, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < dai; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / dai) ** 3.2; }
        const cv = ac.createConvolver(); cv.buffer = ir; vang = ac.createGain(); vang.gain.value = .32; vang.connect(cv); cv.connect(ra);
        nhacRa = ac.createGain(); nhacRa.gain.value = .5; nhacRa.connect(ra); nhacRa.connect(vang);
        nenRa = ac.createGain(); nenRa.gain.value = .6; nenRa.connect(ra);
        return ac;
    }
    let ON = null;
    function on() { // một giây nhiễu trắng dùng chung
        if (ON) return ON;
        ON = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
        const d = ON.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        return ON;
    }
    const bao = (g, t, dinh, len, tat) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(dinh, t + len); g.gain.exponentialRampToValueAtTime(.0001, t + len + tat); };
    function song(kieu, f, t, dai, dinh, { den = null, len = .005, vao = ra, vong = 0 } = {}) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = kieu; o.frequency.setValueAtTime(f, t); if (den) o.frequency.exponentialRampToValueAtTime(den, t + dai);
        bao(g, t, dinh, len, dai); o.connect(g); g.connect(vao); if (vong) { const s = ac.createGain(); s.gain.value = vong; g.connect(s); s.connect(vang); }
        o.start(t); o.stop(t + len + dai + .05);
    }
    function xi(t, dai, dinh, loai, f, { den = null, q = 1, len = .003, vao = ra, vong = 0 } = {}) {
        const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = on(); s.loop = true; l.type = loai; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (den) l.frequency.exponentialRampToValueAtTime(den, t + dai);
        bao(g, t, dinh, len, dai); s.connect(l); l.connect(g); g.connect(vao); if (vong) { const v = ac.createGain(); v.gain.value = vong; g.connect(v); v.connect(vang); }
        s.start(t, Math.random()); s.stop(t + len + dai + .05);
    }
    const TIENG = {
        trong(t, manh = 1) { song('sine', 150, t, .7, .95 * manh, { den: 48, vong: .8 }); song('triangle', 92, t, .35, .35 * manh, { den: 60 }); xi(t, .09, .35 * manh, 'lowpass', 900, { vong: .5 }); },
        mo(t) { song('sine', 880, t, .09, .45, { den: 640, vong: .6 }); xi(t, .02, .18, 'bandpass', 2200, { q: 3 }); },
        chieng(t) { [196, 297, 403, 521, 762].forEach((f, i) => song('sine', f, t, 3.2 - i * .4, .2 / (1 + i * .5), { len: .01, vong: .7 })); },
        vut(t) { xi(t, .45, .28, 'bandpass', 400, { den: 3200, q: 1.4, len: .06, vong: .4 }); },
        thoi(t) { xi(t, .32, .2, 'lowpass', 2400, { den: 200, len: .02 }); },
        hu(t) {
            for (const [lech, to] of [[1, .15], [1.012, .1], [.5, .08]]) {
                const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(), rung = ac.createOscillator(), sau = ac.createGain();
                o.type = 'sawtooth'; l.type = 'lowpass'; l.frequency.value = 950; l.Q.value = 4;
                const f = (x, luc) => o.frequency.linearRampToValueAtTime(x * lech, t + luc);
                o.frequency.setValueAtTime(260 * lech, t); f(560, .7); f(610, 1.5); f(560, 2.1); f(300, 3);
                rung.frequency.value = 5.5; sau.gain.value = 9; rung.connect(sau); sau.connect(o.frequency);
                g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(to, t + .5); g.gain.setValueAtTime(to, t + 2.1); g.gain.exponentialRampToValueAtTime(.0001, t + 3.1);
                o.connect(l); l.connect(g); g.connect(ra); g.connect(vang); o.start(t); rung.start(t); o.stop(t + 3.2); rung.stop(t + 3.2);
            }
        },
        ga(t) { [[0, .16, 620, 900], [.2, .14, 760, 1060], [.38, .75, 1150, 720]].forEach(([d, dai, a, b]) => { song('sawtooth', a, t + d, dai, .11, { den: b, len: .03, vong: .5 }); song('square', a * 2, t + d, dai, .025, { den: b * 2, len: .03 }); }); },
        cao(t) { for (let i = 0; i < 3; i++) xi(t + i * .11, .16, .6, 'highpass', 5200, { den: 900, vong: .5 }); song('sawtooth', 220, t, .5, .16, { den: 55 }); },
        vo(t) { xi(t, .12, .4, 'highpass', 3000, { vong: .6 }); for (let i = 0; i < 6; i++) song('sine', 1500 + Math.random() * 2600, t + Math.random() * .16, .12, .07, { vong: .7 }); },
        phao(t, n = 14) { for (let i = 0; i < n; i++) { const d = t + i * .085 + Math.random() * .04; xi(d, .09, .5, 'lowpass', 5000, { den: 500, vong: .35 }); song('sine', 140, d, .08, .28, { den: 50 }); } },
        no(t) { xi(t, .7, .8, 'lowpass', 3000, { den: 120, vong: .8 }); song('sine', 120, t, .6, .8, { den: 30 }); },
        tim(t) { song('sine', 70, t, .14, .85, { den: 45 }); song('sine', 62, t + .2, .16, .6, { den: 40 }); },
        len(t) { [523, 587, 698, 784, 880, 1047, 1175, 1397].forEach((f, i) => song('triangle', f, t + i * .09, .7, .09, { vong: .9 })); },
        cham(t) { song('sine', 520, t, .12, .2, { den: 780 }); },
        lat(t) { xi(t, .14, .25, 'bandpass', 1800, { den: 700, q: 1 }); song('triangle', 392, t + .06, .4, .12, { vong: .8 }); song('triangle', 587, t + .12, .5, .1, { vong: .8 }); },
        thang(t) { [392, 440, 523, 587, 784].forEach((f, i) => { gay(f, t + i * .14, .5); }); TIENG.trong(t + .75); TIENG.chieng(t + .8); }
    };
    // Dây đàn gảy (Karplus-Strong), tính sẵn theo từng nốt.
    const DAY = new Map();
    function gay(f, t, to = .35, vao = nhacRa) {
        let b = DAY.get(f);
        if (!b) {
            const sr = ac.sampleRate, n = Math.round(sr / f), dai = Math.floor(sr * 1.8), vd = new Float32Array(n);
            for (let i = 0; i < n; i++) vd[i] = Math.random() * 2 - 1;
            b = ac.createBuffer(1, dai, sr); const d = b.getChannelData(0);
            for (let i = 0, k = 0; i < dai; i++, k = (k + 1) % n) { d[i] = vd[k]; vd[k] = (vd[k] + vd[(k + 1) % n]) * .4975; }
            DAY.set(f, b);
        }
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = to; s.connect(g); g.connect(vao); s.start(t);
    }
    // Khúc đàn ngũ cung tự đặt: vui khi ngày, chậm và trầm khi đêm.
    const KHUC = { ngay: { nhip: .36, no: [392, 0, 440, 523, 0, 587, 523, 440, 392, 0, 330, 392, 440, 0, 0, 0, 523, 0, 587, 659, 0, 587, 523, 440, 523, 0, 440, 392, 392, 0, 0, 0] }, dem: { nhip: .62, no: [196, 0, 0, 233, 0, 0, 262, 0, 233, 0, 196, 0, 0, 0, 147, 0, 0, 175, 0, 0, 196, 0, 0, 0] } };
    let khuc = null, henKhuc = 0, moc = 0, buoc = 0;
    function nhac(ten) {
        if (!ac || khuc === ten) return;
        khuc = ten; clearInterval(henKhuc); if (!ten) return;
        moc = ac.currentTime + .15; buoc = 0;
        henKhuc = setInterval(() => { const k = KHUC[khuc]; while (moc < ac.currentTime + .5) { const f = k.no[buoc++ % k.no.length]; if (f && !tatHet) gay(f, moc, khuc === 'dem' ? .24 : .2); moc += k.nhip; } }, 150);
    }
    // Nền: gió, lửa lách tách, dế kêu đêm.
    let gio = null, henNen = 0, dem = false;
    function canh(laDem) {
        if (!ac) return; dem = laDem;
        if (!gio) {
            const s = ac.createBufferSource(), l = ac.createBiquadFilter(), g = ac.createGain();
            s.buffer = on(); s.loop = true; l.type = 'bandpass'; l.frequency.value = 320; l.Q.value = .8; g.gain.value = .02;
            s.connect(l); l.connect(g); g.connect(nenRa); s.start(); gio = { g, l };
            henNen = setInterval(() => {
                if (ac.state !== 'running') return;
                const t = ac.currentTime + .05;
                gio.l.frequency.linearRampToValueAtTime(220 + Math.random() * 360, t + .4);
                for (let i = 0; i < 4; i++) if (Math.random() < .55) xi(t + Math.random() * .5, .012 + Math.random() * .02, .05 + Math.random() * .1, 'bandpass', 1200 + Math.random() * 3000, { q: 2, vao: nenRa });
                if (dem && Math.random() < .7) for (let i = 0; i < 5; i++) song('sine', 4300, t + i * .055, .025, .012, { vao: nenRa });
            }, 500);
        }
        gio.g.gain.linearRampToValueAtTime(laDem ? .06 : .018, ac.currentTime + 1.5);
    }
    async function nap(url) {
        if (!mo()) return;
        // Địa chỉ data: tự giải mã, vì trang bị khóa kết nối (CSP) có thể chặn fetch.
        const du = url.startsWith('data:') ? Uint8Array.from(atob(url.slice(url.indexOf(',') + 1)), c => c.charCodeAt(0)).buffer : await (await fetch(url)).arrayBuffer();
        giong = await ac.decodeAudioData(du).catch(() => null);
    }
    /** Ông từ đọc một câu; trả về số giây. */
    function noi(doan) {
        if (!ac || !giong || !doan) return 0;
        try { nguon?.stop(); } catch { /* đã dừng */ }
        const [tu, dai] = doan; nguon = ac.createBufferSource(); nguon.buffer = giong; const g = ac.createGain(); g.gain.value = 1.25;
        nguon.connect(g); g.connect(ra); nguon.start(0, tu, dai);
        const t = ac.currentTime; nhacRa.gain.cancelScheduledValues(t); nhacRa.gain.setTargetAtTime(.18, t, .1); nhacRa.gain.setTargetAtTime(.5, t + dai, .4);
        return dai;
    }
    /** Ngừng câu ông từ đang đọc, nhạc to lại. */
    function ngat() { if (!nguon) return; try { nguon.stop(); } catch { /* đã dừng */ } nguon = null; const t = ac.currentTime; nhacRa.gain.cancelScheduledValues(t); nhacRa.gain.setTargetAtTime(.5, t, .2); }
    /** Tắt nhạc và tiếng nền (máy không làm loa). */
    function nghi() { nhac(null); clearInterval(henNen); if (gio) { gio.g.gain.linearRampToValueAtTime(.0001, ac.currentTime + .3); const cu = gio; gio = null; setTimeout(() => { try { cu.g.disconnect(); } catch { /* đã ngắt */ } }, 500); } try { nguon?.stop(); } catch { /* đã dừng */ } }
    const phat = (ten, tre = 0, ...a) => { if (ac && !tatHet) TIENG[ten](ac.currentTime + .02 + tre, ...a); };
    function tat(v) { tatHet = v; if (ra) ra.gain.value = v ? 0 : .9; }
    return { mo, phat, nhac, canh, nghi, nap, noi, ngat, tat, dangTat: () => tatHet, luong: () => ghi?.stream };
})();
if (typeof module === 'object' && module.exports) module.exports = SoiAm;
