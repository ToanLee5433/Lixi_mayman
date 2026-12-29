/* ============================================
   ÂM THANH TẾT
   Mọi tiếng đều do mã dựng ra (đàn tranh, đàn bầu, sáo, trống, chiêng, xu, pháo...),
   không tải tệp nào. Gồm ba phần: AmSac dựng sóng âm, Sound phát, Nhac là nhạc nền tự hoà tấu.
   Cách dùng ở README, mục "Chuyển động, hiệu ứng và âm thanh".
   ============================================ */

const AmSac = (() => {
    const TAU = Math.PI * 2;
    const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const blank = (rate, seconds) => new Float32Array(Math.ceil(rate * seconds));

    // Cộng hưởng tắt dần: thân gỗ, vành kim loại, mặt trống đều là tổng của vài âm như thế này.
    function ring(out, rate, at, freq, amp, t60) {
        if (freq > rate * .45) return;
        const r = Math.exp(-6.9 / (t60 * rate)), w = TAU * freq / rate, k = 2 * r * Math.cos(w), rr = r * r;
        let a = 0, b = amp * Math.sin(w), i = Math.max(0, Math.floor(at * rate));
        for (const end = Math.min(out.length, i + Math.ceil(t60 * rate)); i < end; i++) { const y = b; out[i] += a; b = k * b - rr * a; a = y; }
    }
    const rings = (out, rate, at, base, list, amp = 1, stretch = 1) => list.forEach(([ratio, level, t60]) => ring(out, rate, at, base * ratio, level * amp, t60 * stretch));

    // Nhiễu qua lọc dải có tần số trượt: giấy, gió, tiếng nổ, tiếng vỗ tay.
    function hiss(out, rate, { at = 0, time, from, to = from, q = 1, amp = 1, rise = .004, low = false, bumpy = 0, seed = 7, fall = 3 }) {
        const random = dice(seed), start = Math.floor(at * rate), n = Math.floor(time * rate);
        let s1 = 0, s2 = 0, a1 = 0, a2 = 0, a3 = 0, grain = 1, aim = 1, fade = 1, step = 0;
        for (let i = 0; i < n && start + i < out.length; i++) {
            const u = i / n;
            if (i % 16 === 0) { const g = Math.tan(Math.PI * Math.min(.45, from * Math.pow(to / from, u) / rate)); a1 = 1 / (1 + g * (g + 1 / q)); a2 = g * a1; a3 = g * a2; fade = Math.pow(1 - u, fall); step = (Math.pow(Math.max(0, 1 - (i + 16) / n), fall) - fade) / 16; }
            if (bumpy) { if (i % 90 === 0) aim = 1 - bumpy + bumpy * 2.2 * Math.pow(random(), 3); grain += (aim - grain) * .05; }
            const x = random() * 2 - 1, v3 = x - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
            s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
            out[start + i] += (low ? v2 : v1) * amp * grain * Math.min(1, i / (rise * rate)) * fade; fade += step;
        }
    }
    // Âm có cao độ trượt, kèm hoạ âm: mặt trống, đàn bầu, sáo, tiếng rít của pháo.
    function tone(out, rate, { at = 0, time, pitch, amp = 1, rise = .003, fall = 2, parts = [1], env }) {
        const start = Math.floor(at * rate), n = Math.floor(time * rate);
        let phase = 0;
        for (let i = 0; i < n && start + i < out.length; i++) {
            const t = i / rate, u = i / n;
            phase += TAU * pitch(t, u) / rate;
            let y = 0; for (let k = 0; k < parts.length; k++) if (parts[k]) y += parts[k] * Math.sin(phase * (k + 1));
            out[start + i] += y * amp * Math.min(1, i / (rise * rate)) * (env ? env(t, u) : Math.pow(1 - u, fall));
        }
    }
    // Dây gảy (Karplus-Strong): đàn tranh dây thép, đàn nguyệt dây tơ.
    function pluck(rate, freq, seconds, { bright = .5, t60 = 1.8, seed = 3, spot = .13 } = {}) {
        const out = blank(rate, seconds), period = rate / freq, size = Math.floor(period - .5), frac = period - .5 - size;
        const line = new Float32Array(size), random = dice(seed);
        let soft = 0; for (let i = 0; i < size; i++) { soft += (random() * 2 - 1 - soft) * (.25 + bright * .7); line[i] = soft; }
        const gap = Math.max(1, Math.floor(size * spot)), raw = line.slice(); // gảy gần ngựa đàn thì tiếng đanh
        for (let i = 0; i < size; i++) line[i] = raw[i] - .85 * raw[(i + size - gap) % size];
        const loss = Math.pow(10, -3 / (t60 * freq)), blend = .5 - bright * .32, allpass = (1 - frac) / (1 + frac);
        let i = 0, last = 0, x1 = 0, y1 = 0;
        for (let n = 0; n < out.length; n++) {
            const x = line[i]; out[n] = x;
            const y = loss * ((1 - blend) * x + blend * last); last = x;
            const z = allpass * (y - y1) + x1; x1 = y; y1 = z; line[i] = z;
            i = (i + 1) % size;
        }
        for (let n = 0, edge = Math.min(out.length, Math.floor(.03 * rate)); n < edge; n++) out[out.length - 1 - n] *= n / edge;
        return out;
    }
    const stereo = (rate, seconds) => [blank(rate, seconds), blank(rate, seconds)];
    const wide = (pair, x, paint) => { paint(pair[0], 1 - Math.max(0, x)); paint(pair[1], 1 + Math.min(0, x)); };
    // Rải một hạt tiếng ngắn đã dựng sẵn vào hai kênh: hàng trăm tiếng vỗ, tiếng lép bép chỉ tốn phép cộng
    const drop = (pair, start, grain, x, level) => wide(pair, x, (out, side) => { const k = level * side, n = Math.min(grain.length, out.length - start); for (let i = 0; i < n; i++) out[start + i] += grain[i] * k; });

    const metal = [[1, 1, .5], [1.404, .8, .42], [1.66, .7, .36], [2.33, .6, .3], [2.9, .45, .22]];
    const wood = [[1, 1, .13], [2.56, .55, .06], [4.2, .3, .035]];
    const skin = [[1.59, .5, .22], [2.14, .36, .16], [2.65, .22, .12], [2.92, .18, .1]];
    const gong = [[1, .7, 3.6], [1.006, .6, 3.4], [2.01, .5, 2.8], [2.42, .55, 2.6], [2.44, .4, 2.4], [3.02, .4, 2], [3.9, .32, 1.5], [5.17, .24, 1.1], [6.42, .16, .8], [8.1, .1, .5]];
    const bell = [[1, 1, 1.1], [2.756, .45, .6], [5.404, .24, .3], [8.93, .1, .16]];

    function drum(out, rate, at, base, amp, long) {
        tone(out, rate, { at, time: long, amp, pitch: t => base * (1 + 1.15 * Math.exp(-t * 34)), fall: 3.2 });
        rings(out, rate, at, base, skin, amp * .34, long / .7);
        hiss(out, rate, { at, time: .05, from: 1400, to: 500, q: .6, amp: amp * .8, seed: 11 + Math.floor(base) });
    }
    function clap(out, rate, at, x, amp, seed) { hiss(out, rate, { at, time: .03, from: 900 + x * 1500, q: 1.6, amp, rise: .0008, fall: 2, seed }); }

    // Mỗi tiếng là một hàm nhận tần số lấy mẫu, trả về một kênh hoặc hai kênh.
    const make = {
        // ----- Nhạc cụ -----
        tranh: r => pluck(r, 523.25, 2.2, { bright: .7, t60: 3.2 }).map(x => Math.tanh(x * 1.9)),
        nguyet: r => pluck(r, 174.61, 1.4, { bright: .34, t60: 1.9, spot: .2, seed: 9 }).map(x => Math.tanh(x * 1.8)),
        sao: r => {
            const out = blank(r, 1.5);
            tone(out, r, { time: 1.5, parts: [1, .34, .13, .05], rise: .05, amp: .7, pitch: t => 698.46 * (1 - .03 * Math.exp(-t * 26)) * (1 + .006 * Math.min(1, t * 2) * Math.sin(TAU * 5.3 * t)), env: (t, u) => (1 - .1 * Math.sin(TAU * 5.3 * t)) * Math.min(1, (1 - u) * 5) });
            hiss(out, r, { time: 1.45, from: 2300, q: 1.2, amp: .1, rise: .02, fall: .6 }); return out;
        },
        bau: r => { const out = blank(r, 1.6); tone(out, r, { time: 1.6, parts: [1, .42, .2, .1], pitch: t => 349.23 * (1 + .012 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 3)), fall: 1.9, amp: .8 }); return out; },
        trong: r => { const out = blank(r, .95); drum(out, r, 0, 66, 1, .9); return out.map(x => Math.tanh(x * 1.5)); },
        trongcon: r => { const out = blank(r, .42); drum(out, r, 0, 172, .9, .36); return out; },
        cac: r => { const out = blank(r, .18); rings(out, r, 0, 980, wood, .8); hiss(out, r, { time: .012, from: 3800, amp: .7 }); return out; },
        chieng: r => {
            const out = blank(r, 3.4); rings(out, r, 0, 131, gong, .3);
            const late = blank(r, 3.4); rings(late, r, .05, 131 * 3.3, [[1.4, .3, 1.6], [1.93, .24, 1.2], [2.6, .18, .9]], .4); for (let i = 0; i < out.length; i++) out[i] += late[i] * Math.min(1, i / (r * .16));
            hiss(out, r, { time: .06, from: 420, q: .7, amp: .5 }); return out;
        },
        chach: r => { const out = blank(r, .8); rings(out, r, 0, 1710, [[1, .3, .5], [1.47, .3, .45], [1.83, .3, .5], [2.41, .3, .4], [2.97, .3, .36], [3.62, .3, .3]], .5); hiss(out, r, { time: .75, from: 7200, q: .7, amp: .8, fall: 3.5 }); return out; },
        chuong: r => { const out = blank(r, 1.2); rings(out, r, 0, 1396.9, bell, .8); return out; },
        // ----- Chạm, giấy, gỗ -----
        cham: r => { const out = blank(r, .16); rings(out, r, 0, 740, wood, .8); return out; },
        nac: r => { const out = blank(r, .07); rings(out, r, 0, 1480, [[1, 1, .035], [2.2, .6, .02], [3.4, .4, .012]], .9); return out; },
        loi: r => { const out = blank(r, .34); rings(out, r, 0, 330, [[1, 1, .15], [2.5, .4, .06]], .8); rings(out, r, .13, 262, [[1, 1, .19], [2.5, .4, .06]], .8); return out; },
        giay: r => { const out = blank(r, .34); hiss(out, r, { time: .34, from: 2600, to: 1700, q: .5, bumpy: .85, rise: .03, fall: 1.4, amp: .9 }); return out; },
        xe: r => {
            const out = blank(r, .42), random = dice(23); hiss(out, r, { time: .4, from: 2400, to: 5200, q: .6, bumpy: .7, rise: .02, fall: 1, amp: .5 });
            for (let i = 0; i < 46; i++) hiss(out, r, { at: .38 * Math.pow(random(), .8), time: .006, from: 2500 + random() * 4000, q: .8, amp: .5 + random() * .8, rise: .0004, seed: 31 + i }); return out;
        },
        cao: r => { const out = blank(r, .15); hiss(out, r, { time: .15, from: 4600, to: 5600, q: .8, bumpy: .6, rise: .02, fall: 1.1, amp: .9 }); return out; },
        vut: r => { const out = blank(r, .42); hiss(out, r, { time: .42, from: 380, to: 2900, q: 1.1, rise: .2, fall: 1.4, amp: 1.2 }); return out; },
        lat: r => { const out = blank(r, .24); hiss(out, r, { time: .16, from: 900, to: 3600, q: .9, rise: .07, fall: 1, amp: .8 }); rings(out, r, .13, 1150, wood, .5); return out; },
        // ----- Lộc -----
        xu: r => { const out = blank(r, .6); rings(out, r, 0, 2790, metal, .5, .7); rings(out, r, .055, 3320, metal, .6, .9); return out; },
        xuroi: r => { const pair = stereo(r, 1.7), random = dice(41); for (let i = 0; i < 34; i++) { const at = 1.35 * Math.pow(random(), 1.25), f = 2300 + random() * 1900, x = random() * 2 - 1, level = .16 + random() * .22; wide(pair, x, (out, side) => rings(out, r, at, f, metal, level * side, .5)); } return pair; },
        votay: r => {
            const pair = stereo(r, 2.3), random = dice(57);
            const hands = Array.from({ length: 28 }, (_, i) => { const one = blank(r, .031); clap(one, r, 0, i / 27, 1, 60 + i * 37); return one; }); // 28 đôi tay, mỗi đôi vỗ nhiều cái
            for (let i = 0; i < 330; i++) { const at = 2.1 * random(), loud = Math.min(1, at * 4) * Math.min(1, (2.3 - at) * 1.1), x = random() * 2 - 1; drop(pair, Math.floor(at * r), hands[Math.floor(random() * 28)], x, .5 * loud * (.7 + random() * .5)); } return pair;
        },
        // ----- Pháo -----
        phao: r => {
            const pair = stereo(r, 1.9), random = dice(71);
            for (let i = 0, at = .02; at < 1.65; i++, at += .018 + random() * .075) { const x = random() * 2 - 1, big = .35 + random() * .65, f = 700 + random() * 2300; const one = blank(r, .09); hiss(one, r, { time: .035 + big * .05, from: f, to: f * .4, q: .5, amp: big, rise: .0005, seed: 80 + i }); tone(one, r, { time: .06, amp: .2 * big, pitch: t => 150 * Math.exp(-t * 12) + 60 }); drop(pair, Math.floor(at * r), one, x, 1); }
            return pair;
        },
        rit: r => { const out = blank(r, .9); tone(out, r, { time: .85, amp: .18, rise: .12, parts: [1, .2], pitch: (t, u) => 620 + 1500 * Math.pow(u, .7) + 26 * Math.sin(TAU * 21 * t), env: (t, u) => Math.sin(Math.PI * Math.min(1, u * 1.04)) }); hiss(out, r, { time: .88, from: 900, to: 3600, q: 1.4, rise: .3, fall: .7, amp: .35 }); return out; },
        no: r => {
            const pair = stereo(r, 1.9), random = dice(93), low = blank(r, 1.9);
            tone(low, r, { time: .8, amp: .8, pitch: t => 46 + 95 * Math.exp(-t * 20), fall: 2.6 }); hiss(low, r, { time: 1.15, from: 720, to: 110, q: .55, low: true, amp: 1.5, rise: .002, fall: 3 });
            pair.forEach(out => { for (let i = 0; i < out.length; i++) out[i] += low[i]; });
            for (let i = 0; i < 60; i++) { const at = .28 + 1.4 * Math.pow(random(), 1.3), x = random() * 2 - 1, f = 2600 + random() * 4200; const one = blank(r, .013); hiss(one, r, { time: .012, from: f, q: .9, amp: .42 * (1 - at / 2), rise: .0004, seed: 140 + i }); drop(pair, Math.floor(at * r), one, x, 1); }
            return pair;
        },
        bum: r => { const out = blank(r, .7); tone(out, r, { time: .65, pitch: t => 42 + 120 * Math.exp(-t * 24), fall: 2.4 }); hiss(out, r, { time: .3, from: 500, to: 90, q: .6, low: true, amp: .9 }); return out; },
        // ----- Trò chơi -----
        bop: r => { const out = blank(r, .2); tone(out, r, { time: .15, pitch: (t, u) => 260 + 620 * Math.pow(u, .6), fall: 1.6, amp: .8, parts: [1, .2] }); hiss(out, r, { time: .05, from: 1500, to: 700, q: .8, amp: .4 }); return out; },
        roi: r => { const out = blank(r, .2); tone(out, r, { time: .16, pitch: t => 88 + 150 * Math.exp(-t * 40), fall: 2.4 }); rings(out, r, 0, 410, wood, .22); return out; },
        hat: r => { const out = blank(r, .12); rings(out, r, 0, 1180, [[1, 1, .05], [2.3, .5, .03], [3.7, .35, .02]], .7); hiss(out, r, { time: .008, from: 3000, amp: .4 }); return out; },
        xucxac: r => { const out = blank(r, .3), random = dice(17); for (let i = 0; i < 9; i++) rings(out, r, random() * .15, 1900 + random() * 1500, [[1, 1, .06], [2.1, .7, .04], [3.3, .4, .025]], .22 + random() * .3); return out; },
        bat: r => { const out = blank(r, .9); rings(out, r, 0, 1240, [[1, 1, .7], [2.18, .7, .42], [3.61, .5, .26], [5.2, .3, .15]], .5); hiss(out, r, { time: .3, from: 700, to: 2400, q: 1, rise: .1, amp: .4 }); return out; },
        chia: r => { const out = blank(r, .14); hiss(out, r, { time: .1, from: 1900, to: 4200, q: .8, rise: .03, fall: 1.2, amp: .8 }); hiss(out, r, { at: .075, time: .02, from: 1500, amp: .9 }); return out; },
        dap: r => { const out = blank(r, .26); tone(out, r, { time: .2, pitch: t => 82 + 130 * Math.exp(-t * 42), fall: 3 }); hiss(out, r, { time: .07, from: 1900, to: 800, q: .5, amp: 1.3, rise: .0006 }); return out; },
        xoe: r => { const out = blank(r, .4); for (let i = 0; i < 9; i++) hiss(out, r, { at: i * .035 + i * i * .0008, time: .028, from: 2200 + i * 240, q: .8, amp: .5 + i * .05, rise: .001, seed: 5 + i }); return out; },
        tim: r => { const out = blank(r, .6); tone(out, r, { time: .2, pitch: t => 44 + 34 * Math.exp(-t * 30), fall: 2 }); tone(out, r, { at: .22, time: .22, amp: .75, pitch: t => 40 + 28 * Math.exp(-t * 30), fall: 2 }); return out; },
        len: r => { const out = blank(r, 1.5); hiss(out, r, { time: 1.5, from: 300, to: 5200, q: 2.2, rise: 1.25, fall: .35, amp: 1 }); tone(out, r, { time: 1.5, amp: .12, rise: 1.1, parts: [1, .4, .2], pitch: (t, u) => 174 * Math.pow(4, u), env: (t, u) => (.6 + .4 * Math.sin(TAU * (6 + 10 * u) * t)) * Math.min(1, (1 - u) * 14) }); return out; },
        // Dê kêu: dây thanh rung giật qua ba cộng hưởng của miệng
        be: r => {
            const n = .78, source = blank(r, n), out = blank(r, n); let phase = 0;
            for (let i = 0; i < source.length; i++) { const t = i / r, u = t / n, f = (352 + 46 * Math.sin(Math.PI * Math.min(1, u * 1.7)) - 74 * u) * (1 + .045 * Math.sin(TAU * 9.2 * t)); phase = (phase + f / r) % 1; source[i] = (phase * 2 - 1) * Math.min(1, t * 22) * Math.min(1, (1 - u) * 5) * (.62 + .38 * Math.sin(TAU * 9.2 * t + .6)); }
            for (const [f, q, amp] of [[760, 5, 1], [1580, 7, .75], [2750, 8, .4]]) { const g = Math.tan(Math.PI * f / r), a1 = 1 / (1 + g * (g + 1 / q)), a2 = g * a1, a3 = g * a2; let s1 = 0, s2 = 0; for (let i = 0; i < out.length; i++) { const v3 = source[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3; s1 = 2 * v1 - s1; s2 = 2 * v2 - s2; out[i] += v1 * amp / q * 2; } }
            return out;
        },
        // Đàn bầu tụt giọng: thua mà vẫn phải cười
        tut: r => { const out = blank(r, 2.05), notes = [[0, 392, 370], [.3, 370, 349], [.6, 349, 330], [.9, 330, 214]]; notes.forEach(([at, a, b], i) => { const last = i === 3, time = last ? 1.1 : .34; tone(out, r, { at, time, parts: [1, .45, .24, .12], amp: .7, rise: .012, fall: last ? 1.3 : .8, pitch: (t, u) => a * Math.pow(b / a, last ? Math.pow(u, 1.6) : u * .3) * (1 + (last ? .03 : .008) * Math.sin(TAU * 6 * t)) }); }); return out; }
    };
    // Chuẩn hoá để mọi tiếng cùng đỉnh, mức to nhỏ chỉ chỉnh ở bảng của Sound.
    function render(name, rate) {
        const made = make[name](rate), sides = Array.isArray(made) ? made : [made];
        let peak = 0; for (const side of sides) for (let i = 0; i < side.length; i++) { const x = Math.abs(side[i]); if (x > peak) peak = x; }
        const k = peak ? .92 / peak : 0; for (const side of sides) { for (let i = 0; i < side.length; i++) side[i] *= k; const end = Math.min(side.length, Math.floor(rate * .006)); for (let i = 0; i < end; i++) side[side.length - 1 - i] *= i / end; }
        return sides;
    }
    return { names: Object.keys(make), render };
})();
// Chính tệp này cũng chạy trong luồng phụ (xem Sound.warm): nhận tên tiếng, dựng xong gửi sóng âm về, trang không khựng
if (typeof document === 'undefined' && typeof postMessage === 'function') onmessage = ({ data }) => { for (const name of data) { const sides = AmSac.render(name, 44100); postMessage({ name, sides }, sides.map(side => side.buffer)); } };
const AM_SRC = typeof document === 'undefined' ? '' : document.currentScript?.src;

const Sound = (() => {
    const F = 349.23, steps = [-5, -3, 0, 2, 4]; // ngũ cung pha: đô rê fa sol la, bậc 2 là chủ âm
    const ratio = step => Math.pow(2, (steps[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);
    const base = { tranh: 523.25, nguyet: 174.61, sao: 698.46, bau: 349.23, chuong: 1396.9 }; // cao độ thật của từng mẫu
    // Mức to nhỏ, độ vang và khoảng nghỉ tối thiểu giữa hai lần kêu (ms) của từng tiếng
    const mix = {
        tranh: [.42, .3], nguyet: [.5, .15], sao: [.26, .4], bau: [.4, .35], trong: [.8, .2], trongcon: [.5, .18], cac: [.3, .14], chieng: [.5, .4, 200], chach: [.2, .25], chuong: [.22, .4],
        cham: [.38, .06, 30], nac: [.34, .04, 14], loi: [.36, .1, 120], giay: [.3, .08, 60], xe: [.42, .1, 90], cao: [.2, .03, 55], vut: [.3, .15, 60], lat: [.34, .1, 40],
        xu: [.24, .18, 24], xuroi: [.34, .22, 300], votay: [.34, .25, 700], phao: [.48, .28, 700], rit: [.3, .25, 60], no: [.62, .4, 70], bum: [.8, .2, 80],
        bop: [.36, .1], roi: [.4, .06, 30], hat: [.38, .08, 20], xucxac: [.34, .12, 60], bat: [.3, .22, 100], chia: [.32, .05, 20], dap: [.62, .1, 40], xoe: [.34, .06, 100], tim: [.75, 0, 300], len: [.26, .25, 400], be: [.4, .15, 160], tut: [.46, .3, 500]
    };
    // Câu nhạc ghép từ nhiều tiếng: [tên, lúc nào, { pitch, note, vol, pan }]
    const sweep = (from, to, gap, at = 0, vol = .8) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => ['tranh', at + i * gap, { note: from + i * Math.sign(to - from), vol: vol * (.6 + .4 * i / Math.abs(to - from)), pan: -.5 + i / Math.abs(to - from) }]);
    const lion = at => [[0, 1], [.24, .8], [.48, 1], [.6, .7], [.72, 1], [.96, .8], [1.08, .8], [1.2, 1.1]].flatMap(([t, vol], i) => [['trong', at + t, { vol }], i % 2 ? ['cac', at + t + .06, { vol: .8 }] : ['chach', at + t, { vol: .55 + vol * .2 }]]);
    const cues = {
        // Tên cũ, giữ cho mọi nơi đang gọi
        click: [['cham', 0, {}]], tick: [['nac', 0, {}]], flip: [['lat', 0, {}]], tear: [['xe', 0, {}]], paper: [['giay', 0, {}]], foil: [['cao', 0, {}]], error: [['loi', 0, {}]],
        drum: [0, .22, .44, .58, .72, 1].map((t, i) => ['trong', t, { vol: i === 5 ? 1.1 : .75, pitch: i % 2 ? 1.06 : 1 }]),
        win: [...sweep(2, 9, .034), ['chuong', .28, { note: 12 }], ['xu', .26, {}], ['trongcon', .27, { vol: .8 }], ['tranh', .3, { note: 12 }], ['tranh', .3, { note: 7, vol: .7 }]],
        bigwin: [['chieng', 0, {}], ['bum', 0, { vol: .8 }], ...sweep(0, 12, .036, .1), ...lion(.5), ['xuroi', .55, {}], ['votay', .7, {}], ['chuong', .58, { note: 14 }], ['chuong', .72, { note: 17, vol: .7 }]],
        // Tên mới
        nohu: [['chieng', 0, { vol: 1.2 }], ['bum', 0, {}], ['phao', .35, {}], ...sweep(0, 14, .034, .1, 1), ...lion(.5), ...lion(1.9), ['xuroi', .5, {}], ['xuroi', 1.5, { pitch: 1.12 }], ['votay', .8, {}], ['votay', 2.4, { pitch: .94 }], ...sweep(14, 4, .03, 1.75, .7), ...sweep(4, 17, .03, 2.15, .9), ['chieng', 3.3, { pitch: 1.2, vol: .8 }]],
        thua: [['tut', 0, {}]], ankhach: [['nguyet', 0, { note: -1, vol: .8 }], ['tranh', .1, { note: 1, vol: .7 }]],
        chop: [['dap', 0, {}], ['bum', .02, {}], ['chieng', .03, { pitch: 1.35, vol: .8 }], ['trong', .22, { vol: .8 }], ['trong', .36, {}], ['chach', .36, {}]],
        chuyen: [['vut', 0, { vol: .55 }]], mo: [['tranh', 0, { note: 4, vol: .6 }], ['tranh', .06, { note: 7, vol: .7 }]], dong: [['tranh', 0, { note: 6, vol: .5 }], ['tranh', .06, { note: 3, vol: .5 }]],
        phaohoa: [['rit', 0, { vol: .7 }], ['no', .8, {}]], dem: [['trong', 0, { vol: .8 }], ['cac', 0, {}]],
        dung: [['tranh', 0, { note: 7 }], ['tranh', .07, { note: 9 }], ['chuong', .14, { note: 12, vol: .8 }]],
        lenbac: [...sweep(4, 12, .03), ['chach', .26, { vol: .7 }], ['trongcon', .26, {}]]
    };

    const store = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch { /* Chỉ giữ trong tab này. */ } } };
    const saved = Number.parseFloat(store.get('lixi-am-luong'));
    const buffers = new Map(), last = new Map(), late = new Map(); // late: tiếng gọi lúc luồng phụ chưa dựng xong
    const quick = new Set(['cham', 'nac', 'hat', 'cac', 'lat', 'cao', 'chia', 'loi', 'xu', 'dap', 'roi', 'bop']); // ngắn, dựng tại chỗ không đáng kể
    let volume = Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : .8, voices = 0, heard = 0, warming = false, worker = null;

    const S = {
        ctx: null, out: null, vang: null, mix, cues,
        get on() { return document.getElementById('game-sound')?.checked !== false; },
        get volume() { return volume; },
        set volume(value) { volume = Math.min(1, Math.max(0, Number(value) || 0)); store.set('lixi-am-luong', volume); if (this.out) this.out.gain.setTargetAtTime(volume, this.ctx.currentTime, .02); },
        get heardAt() { return heard; }, // lần cuối có tiếng, để nút bấm khỏi kêu chồng
        init() {
            if (!this.ctx && navigator.userActivation?.hasBeenActive === false) return false;
            if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; } this.wire(); }
            if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
            this.warm();
            return true;
        },
        // out: nút âm lượng chung. Tiếng riêng của trò nào thì nối vào Sound.out, đừng nối thẳng ra loa.
        wire() {
            const c = this.ctx, press = c.createDynamicsCompressor();
            press.threshold.value = -15; press.knee.value = 14; press.ratio.value = 5; press.attack.value = .003; press.release.value = .2;
            this.out = c.createGain(); this.out.gain.value = volume; const last = c.createGain(); last.gain.value = .62; // chừa chỗ cho nhạc nền, tiếng thắng lớn khỏi chói tai
            this.out.connect(press).connect(last).connect(c.destination);
            this.vang = c.createGain(); this.vang.gain.value = .55;
            // Tiếng vang của sân đình: nhiễu tắt dần, càng về sau càng trầm
            const length = Math.floor(c.sampleRate * 1.15), room = c.createBuffer(2, length, c.sampleRate), echo = c.createConvolver();
            for (let side = 0; side < 2; side++) { const data = room.getChannelData(side); let low = 0; for (let i = 0; i < length; i++) { const u = i / length; low += (Math.random() * 2 - 1 - low) * (.75 - .6 * u); data[i] = low * Math.pow(1 - u, 3.4) * (i < 400 ? i / 400 : 1); } }
            echo.buffer = room; this.vang.connect(echo).connect(this.out);
        },
        primeOnGesture() {
            const resume = () => { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); };
            for (const name of ['pointerup', 'touchend', 'keydown']) document.addEventListener(name, resume, { passive: true });
        },
        // Dựng sẵn mọi tiếng ở luồng phụ, tiếng hay dùng trước. Máy không có luồng phụ thì dựng lúc rảnh, mỗi nhịp một tiếng.
        warm() {
            if (warming) return; warming = true;
            const first = ['cham', 'nac', 'lat', 'xu', 'tranh', 'giay', 'vut', 'trong', 'bum', 'tim', 'xe', 'cac', 'chieng', 'phao', 'xuroi', 'votay', 'len', 'chuong', 'chach', 'trongcon', 'roi'];
            const slow = () => { const list = first.slice(), idle = window.requestIdleCallback || (fn => setTimeout(fn, 60)), next = () => { const name = list.shift(); if (!name) return; this.buffer(name); idle(next); }; idle(next); };
            let left = AmSac.names.length;
            const quit = () => { worker?.terminate(); worker = null; late.clear(); };
            try { worker = new Worker(AM_SRC); } catch { return slow(); }
            worker.onmessage = ({ data: { name, sides } }) => {
                if (!buffers.has(name)) this.keep(name, sides);
                // Tiếng tới trễ một chút thì vẫn phát, nốt nhạc trễ thì bỏ kẻo dồn cục
                const calls = late.get(name) || [], now = this.ctx.currentTime; late.delete(name);
                for (const [when, opt] of calls) if (now - when < (opt.note === undefined ? .5 : .06)) this.voice(name, Math.max(now, when), opt);
                if (!--left) quit();
            };
            worker.onerror = () => { quit(); slow(); };
            worker.postMessage([...first, ...AmSac.names.filter(name => !first.includes(name))]);
        },
        keep(name, sides) {
            const made = this.ctx.createBuffer(sides.length, sides[0].length, 44100);
            sides.forEach((data, i) => made.copyToChannel(data, i)); buffers.set(name, made); return made;
        },
        buffer(name) { return buffers.get(name) || this.keep(name, AmSac.render(name, 44100)); },
        // Phát một tiếng lẻ vào lúc `when` (giờ của ctx)
        voice(name, when, opt = {}) {
            // Đang có luồng phụ dựng thì chờ nó, dựng tại chỗ sẽ làm khựng đúng lúc ăn mừng
            if (worker && !buffers.has(name) && !quick.has(name)) { if (!late.has(name)) late.set(name, []); late.get(name).push([when, opt]); return null; }
            const { pitch = 1, note, vol = 1, pan = 0, bend, to } = opt;
            const c = this.ctx, [level, wet] = mix[name] || [.4, .1];
            if (voices > 56) return null;
            const node = c.createBufferSource(), gain = c.createGain();
            node.buffer = this.buffer(name);
            const rate = pitch * (note === undefined ? 1 : F * ratio(note - 2) / (base[name] || F));
            node.playbackRate.setValueAtTime(rate, when);
            if (bend) { node.playbackRate.setValueAtTime(rate * bend, when); node.playbackRate.exponentialRampToValueAtTime(rate, when + .09); }
            gain.gain.value = level * vol; let tail = node.connect(gain);
            if (pan && c.createStereoPanner) { const side = c.createStereoPanner(); side.pan.value = Math.max(-1, Math.min(1, pan)); tail = tail.connect(side); }
            tail.connect(to || this.out);
            if (wet) { const send = c.createGain(); send.gain.value = wet; tail.connect(send).connect(this.vang); }
            voices++; node.onended = () => { voices--; node.disconnect(); gain.disconnect(); };
            node.start(when); return node;
        },
        // Sound.play('win') hoặc Sound.play('xu', { pitch, note, vol, pan: -1..1, delay: giây })
        play(name, { pitch = 1, note, vol = 1, pan = 0, delay = 0 } = {}) {
            if (!this.on || !volume || !this.init()) return;
            const parts = cues[name] || (mix[name] && [[name, 0, {}]]); if (!parts) return;
            const now = performance.now(), rest = mix[name]?.[2] || 0;
            if (!delay && rest && now - (last.get(name) || -1e9) < rest) return;
            last.set(name, now); heard = now;
            const at = this.ctx.currentTime + .005 + delay;
            for (const [part, when, own] of parts) this.voice(part, at + when, { ...own, note: own.note ?? note, pitch: pitch * (own.pitch || 1) * (own.note === undefined && note === undefined ? 1 + (Math.random() - .5) * .05 : 1), vol: vol * (own.vol ?? 1), pan: own.pan ?? pan });
            if (parts.length > 12) this.hush(.35, parts.at(-1)[1] + 1.4);
        },
        // Nốt ngũ cung: bậc 2 là chủ âm, cộng 5 là lên một quãng tám. Combo càng dài thì gọi bậc càng cao.
        note(step, { by = 'tranh', vol = 1, pan = 0, delay = 0, bend } = {}) {
            if (!this.on || !volume || !this.init()) return;
            heard = performance.now(); this.voice(by, this.ctx.currentTime + .005 + delay, { note: step, vol, pan, bend });
        },
        // Tiếng nhiễu ngắn, giữ cho nơi gọi cũ
        noise(time, freq, vol) { this.play(freq < 400 ? 'bum' : 'giay', { vol: vol * 2.4 }); },
        // Tiếng kéo dài theo tay (cào vé, kéo thiệp): gọi rub liên tục, tự tắt khi ngừng gọi
        rub(name, speed) { this.play(name, { vol: Math.min(1.3, .35 + speed), pitch: .85 + Math.min(.5, speed * .4) }); },
        // Nhạc nền lùi xuống nhường chỗ cho tiếng thắng
        hush(level = .35, seconds = 2) {
            Nhac.hush(level, seconds);
            const music = document.getElementById('bgMusic'); if (!music || music.paused) return;
            const full = this.musicVolume; music.volume = Math.max(.02, full * level);
            clearTimeout(this.back); this.back = setTimeout(() => { let k = level; const up = setInterval(() => { k = Math.min(1, k + .08); music.volume = full * k; if (k >= 1) clearInterval(up); }, 60); }, seconds * 1000);
        },
        get musicVolume() { const n = Number.parseFloat(store.get('lixi-nhac-luong')); return Number.isFinite(n) ? n : .55; },
        set musicVolume(value) { store.set('lixi-nhac-luong', value); const music = document.getElementById('bgMusic'); if (music) music.volume = value; Nhac.loud(); }
    };
    return S;
})();

/* Nhạc nền tự hoà tấu: một bài gốc 16 nhịp giọng pha trưởng ngũ cung, nhạc cụ thêm bớt theo mức căng của trò chơi.
   Nhac.start('hoi' | 'dem' | 'gay'), Nhac.level(0..3), Nhac.stop(). Không tải gì từ mạng. */
const Nhac = (() => {
    // Mỗi nốt: [bậc ngũ cung hoặc null, số móc đơn]. Tám móc đơn một nhịp.
    const tune = [
        [[7, 2], [8, 1], [9, 1], [8, 2], [7, 2]], [[6, 2], [7, 1], [6, 1], [5, 2], [null, 2]], [[5, 1], [6, 1], [7, 2], [9, 1], [8, 1], [7, 2]], [[6, 1], [7, 1], [8, 4], [null, 2]],
        [[7, 2], [8, 1], [9, 1], [10, 2], [9, 2]], [[8, 1], [9, 1], [8, 1], [7, 1], [6, 2], [null, 2]], [[5, 1], [6, 1], [7, 2], [8, 1], [6, 1], [5, 2]], [[6, 1], [8, 1], [7, 4], [null, 2]],
        [[10, 2], [10, 1], [11, 1], [12, 2], [11, 2]], [[10, 1], [11, 1], [10, 1], [9, 1], [8, 2], [null, 2]], [[9, 2], [9, 1], [10, 1], [11, 2], [10, 2]], [[9, 1], [10, 1], [9, 1], [8, 1], [7, 2], [null, 2]],
        [[7, 1], [8, 1], [9, 2], [10, 1], [9, 1], [8, 2]], [[7, 1], [6, 1], [5, 2], [6, 2], [null, 2]], [[5, 1], [6, 1], [7, 1], [9, 1], [8, 2], [6, 2]], [[7, 6], [null, 2]]
    ];
    const bass = [[2, 5], [1, 4], [2, 5], [0, 3], [2, 5], [3, 1], [0, 3], [2, 5], [2, 5], [0, 3], [1, 4], [2, 5], [2, 5], [1, 4], [0, 3], [2, 5]]; // bậc gốc và bậc năm của từng nhịp
    const styles = { hoi: { bpm: 112, low: 1 }, dem: { bpm: 78, low: 0 }, gay: { bpm: 134, low: 2 } };
    const beats = { // 8 móc đơn: trống con, phách, trống cái
        con: [1, 0, .5, .7, 1, 0, .8, 0], cac: [0, .5, .8, 0, 0, .6, .8, .5], cai: [1, 0, 0, 0, .8, 0, 0, 0]
    };
    let timer = 0, bar = 0, slot = 0, next = 0, style = styles.hoi, level = 1, aim = 1, gain = null, wanted = null, round = 0, melody = [];
    const jitter = () => (Math.random() - .5) * .012, touch = () => .85 + Math.random() * .3;

    function lay(at, unit) { // xếp nốt của một móc đơn
        const S = Sound, play = (name, when, opt) => S.voice(name, Math.max(S.ctx.currentTime, when), { ...opt, to: gain }), pair = bass[bar], lead = round % 2 ? 'sao' : 'tranh';
        if (slot === 0) { melody = []; let k = 0; for (const [note, length] of tune[bar]) { melody[k] = [note, length]; k += length; } level += Math.sign(aim - level); }
        const hit = melody[slot];
        if (hit && hit[0] !== null) {
            const [note, length] = hit, soft = style === styles.dem;
            if (lead === 'tranh' || soft) { play('tranh', at + jitter(), { note, vol: .8 * touch(), pan: -.15, bend: length >= 2 && Math.random() < .3 ? .945 : undefined }); if (length >= 2 && Math.random() < .35) play('tranh', at - .055 + (soft ? .02 : 0), { note: note - 1, vol: .35, pan: -.15 }); }
            if (lead === 'sao') { if (length >= 2 || !soft) play('sao', at + jitter(), { note, vol: length >= 2 ? .8 : .55, pan: .2 }); if (level >= 2) play('tranh', at + unit * .5, { note: note - 5, vol: .4, pan: -.3 }); }
        }
        if (slot === 0) play('nguyet', at, { note: pair[0] - 2, vol: .8 }); if (slot === 4) play('nguyet', at, { note: pair[1] - 2, vol: .6 });
        if (level >= 1 && slot % 2) play('tranh', at + jitter(), { note: pair[slot % 4 === 1 ? 0 : 1] + 5, vol: .26 * touch(), pan: .4 });
        if (level >= 1 && beats.cac[slot] && style !== styles.dem) play('cac', at, { vol: beats.cac[slot] * .34, pan: .3 });
        if (level >= 2 && beats.con[slot]) play('trongcon', at, { vol: beats.con[slot] * .5, pitch: slot % 4 ? 1.12 : 1, pan: -.1 });
        if (level >= 2 && beats.cai[slot]) play('trong', at, { vol: beats.cai[slot] * .5 });
        if (level >= 3 && slot % 2 === 0) play('chach', at, { vol: slot % 4 ? .5 : .32, pan: .25 });
        if (level >= 3) play('nguyet', at + unit * .5, { note: pair[slot % 2] + 3, vol: .34, pan: -.35 });
        if (level >= 2 && bar % 8 === 7 && slot >= 6) [0, .5].forEach(k => play('trong', at + unit * k, { vol: .5 + k * .2, pitch: 1.1 }));
    }
    function run() {
        const c = Sound.ctx; if (!c || c.state !== 'running' || document.hidden) { next = 0; return; }
        const unit = 60 / style.bpm / 2;
        if (!next || next < c.currentTime - .2) next = c.currentTime + .08;
        while (next < c.currentTime + .28) { lay(next, unit); next += unit; if (++slot === 8) { slot = 0; if (++bar === tune.length) { bar = 0; round++; } } }
    }
    const api = {
        get playing() { return !!timer; }, get now() { return wanted; },
        loud() { if (gain) gain.gain.setTargetAtTime(Sound.musicVolume * .9, Sound.ctx.currentTime, .1); },
        start(name = 'hoi', at = styles[name]?.low ?? 1) {
            style = styles[name] || styles.hoi; wanted = name; aim = at;
            if (timer) return true; if (!Sound.init()) return false;
            if (!gain) { gain = Sound.ctx.createGain(); gain.connect(Sound.ctx.destination); }
            const t = Sound.ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(Math.max(.001, Sound.musicVolume * .9), t + .8);
            level = at; bar = slot = round = next = 0; timer = setInterval(run, 70); run(); return true;
        },
        level(n) { aim = Math.max(0, Math.min(3, Math.round(n))); },
        stop() { wanted = null; if (!timer) return; clearInterval(timer); timer = 0; const t = Sound.ctx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(.0001, t, .18); },
        hush(k, seconds) { if (!timer) return; const t = Sound.ctx.currentTime, full = Sound.musicVolume * .9; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(full * k, t, .05); gain.gain.setTargetAtTime(full, t + seconds, .5); }
    };
    return api;
})();

if (typeof module !== 'undefined') module.exports = { AmSac };
