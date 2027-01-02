/* ============================================
   ÂM THANH TẾT
   Tiếng và nhạc là mẫu thu thật, nhẹ tai, ghép sẵn thành vài tệp MP3 nhỏ trong art/am/ (xem art/am/NGUON.txt),
   dựng lại bằng tools/am/tieng.py và tools/am/nhac.py. Sound phát tiếng, Nhac phát nhạc nền.
   Cách dùng ở README, mục "Chuyển động, hiệu ứng và âm thanh".
   ============================================ */

// Tải một tệp tiếng: lấy ở kho hình trước (đỡ tốn dung lượng Firebase), hỏng thì lấy cùng tên miền. Giải nén được cả khi chưa chạm trang.
const AmTep = (() => {
    const kho = typeof document === 'undefined' ? '' : document.documentElement?.dataset?.kho || '';
    const lay = url => fetch(url).then(response => { if (!response.ok) throw new Error('mã ' + response.status); return response.arrayBuffer(); });
    return async (file, tanSo = 32000, kenh = 2) => {
        const bytes = await (kho ? lay(kho + file).catch(() => lay(file)) : lay(file));
        const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        return new Promise((resolve, reject) => new Ctx(kenh, 1, tanSo).decodeAudioData(bytes, resolve, reject));
    };
})();

/**
 * Gói nhiều câu nói trong một tệp mp3 (24 kHz, một kênh, tools/giong). Gói về tới đâu thì câu nằm tới đó dùng được ngay,
 * và chỉ giải mã đúng câu cần nói: mạng chậm khỏi đợi cả gói, máy yếu khỏi giữ hai phút tiếng trong bộ nhớ.
 * cau(at, dur) trả { buffer, tu }: tiếng của câu và giây bắt đầu trong buffer.
 */
const AmGoi = file => {
    const MAU = 576, TAN = 24000, LECH = 1681; // mẫu mỗi khung; khung thông tin đầu tệp và độ trễ bộ giải mã, đo ra cố định
    const KBIT = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    const kho = document.documentElement.dataset.kho || '', khung = [], cho = new Set(), giu = new Map();
    let u = new Uint8Array(0), dai = 0, doc = -1, het = false, la = false, hong = null, ca = null;
    const giai = bytes => new Promise((ok, loi) => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, TAN).decodeAudioData(bytes, ok, loi));
    // Dò chỗ bắt đầu từng khung mp3 trong phần đã về. Tệp không đúng kiểu thì la = true: đợi đủ rồi giải cả gói như cũ.
    function dem() {
        if (doc < 0) { if (dai < 10) return; doc = u[0] === 0x49 && u[1] === 0x44 ? 10 + ((u[6] & 127) << 21 | (u[7] & 127) << 14 | (u[8] & 127) << 7 | u[9] & 127) : 0; }
        while (!la && doc + 4 <= dai) {
            const kbit = KBIT[u[doc + 2] >> 4];
            if (u[doc] !== 0xff || (u[doc + 1] & 0xfe) !== 0xf2 || (u[doc + 2] >> 2 & 3) !== 1 || !kbit) { la = khung.length < 3; break; }
            const sau = doc + Math.floor(72000 * kbit / TAN) + (u[doc + 2] >> 1 & 1);
            if (sau > dai) break;
            khung.push(doc); doc = sau;
        }
    }
    const bao = () => { dem(); cho.forEach(f => f()); };
    const nhan = doan => {
        if (dai + doan.length > u.length) { const moi = new Uint8Array(Math.max(dai + doan.length, u.length * 2)); moi.set(u.subarray(0, dai)); u = moi; }
        u.set(doan, dai); dai += doan.length;
    };
    async function tai(url) {
        const res = await fetch(url, { priority: 'low' }); if (!res.ok) throw new Error('mã ' + res.status); // hình và luật chơi về trước
        u = new Uint8Array(Number(res.headers.get('content-length')) || 1 << 18); dai = 0; khung.length = 0; doc = -1; la = false;
        if (!res.body?.getReader) { nhan(new Uint8Array(await res.arrayBuffer())); return; }
        for (const r = res.body.getReader(); ;) { const { done, value } = await r.read(); if (done) return; nhan(value); bao(); }
    }
    const xong = (kho ? tai(kho + file).catch(() => tai(file)) : tai(file)).then(() => { het = true; bao(); }, error => { hong = error; cho.forEach(f => f()); throw error; });
    xong.catch(() => { /* Nơi gọi cau() nhận lỗi. */ });
    const caGoi = async (at) => { await xong; return { buffer: await (ca ||= giai(u.slice(0, dai).buffer)), tu: at }; };
    // Câu còn nằm xa phần đã về: xin thẳng đúng khúc đó (khoảng 10 KB). Mọi khung trong gói dài bằng nhau nên tính ra chỗ được.
    async function xinKhuc(dau, cuoi) {
        const dai1 = khung[2] - khung[1], tu = khung[1] + (dau - 1) * dai1, den = tu + (cuoi - dau) * dai1 - 1;
        const res = await fetch((kho || '') + file, { headers: { Range: `bytes=${tu}-${den}` }, priority: 'high' });
        if (res.status !== 206) { res.body?.cancel().catch(() => { /* Máy chủ gửi cả gói thì thôi. */ }); throw new Error('không chia khúc'); }
        const b = new Uint8Array(await res.arrayBuffer()); if (b[0] !== 0xff || (b[1] & 0xfe) !== 0xf2) throw new Error('lệch khúc');
        return giai(b.buffer);
    }
    async function lay(at, dur) {
        const mau = Math.round(at * TAN) + LECH, dau = Math.max(1, Math.floor(mau / MAU) - 4), cuoi = Math.ceil((mau + dur * TAN) / MAU) + 2; // bốn khung trước để bộ giải mã kịp vào đà
        const veToi = n => new Promise((ok, loi) => { const f = () => { if (hong) loi(hong); else if (la || het || khung.length > n) ok(); else return; cho.delete(f); }; cho.add(f); f(); });
        await veToi(3);
        if (!la && !het && cuoi - khung.length > 120) try { return { buffer: await Promise.any([xinKhuc(dau, cuoi), veToi(cuoi).then(() => { if (la || khung.length <= cuoi) throw 0; return giai(u.slice(khung[dau], khung[cuoi]).buffer); })]), tu: (mau - dau * MAU) / TAN }; } catch { /* Đợi gói về như thường. */ }
        await veToi(cuoi);
        if (la || khung.length <= dau) return caGoi(at);
        try { return { buffer: await giai(u.slice(khung[dau], khung[cuoi] ?? dai).buffer), tu: (mau - dau * MAU) / TAN }; } catch { return caGoi(at); }
    }
    return {
        xong,
        cau(at, dur) {
            if (!giu.has(at)) { giu.set(at, lay(at, dur)); giu.get(at).catch(() => giu.delete(at)); if (giu.size > 24) giu.delete(giu.keys().next().value); }
            return giu.get(at);
        }
    };
};

const Sound = (() => {
    // Vị trí từng tiếng trong hai gói art/am/cham.mp3 và le.mp3: [gói, [bắt đầu, dài], ...], và tần số thật của các nhạc cụ.
    // Hai dòng dưới do tools/am/tieng.py ghi, đừng sửa tay.
    const BANG = {"cham":["cham",[0.25,0.1163]],"nac":["cham",[0.4563,0.018]],"loi":["cham",[0.5643,0.5375]],"giay":["cham",[1.1918,0.1933],[1.4751,0.2013]],"xe":["cham",[1.7663,0.4088],[2.2651,0.5529]],"cao":["cham",[2.9081,0.14]],"vut":["cham",[3.1381,0.42]],"lat":["cham",[3.6481,0.4122]],"xu":["cham",[4.1503,0.55],[4.7903,0.55]],"bop":["cham",[5.4303,0.054],[5.5743,0.0624]],"roi":["cham",[5.7267,0.2583],[6.075,0.257]],"hat":["cham",[6.422,0.0405]],"chia":["cham",[6.5525,0.26],[6.9025,0.26]],"bairut":["cham",[7.2525,0.5725],[7.915,0.5675]],"baidat":["cham",[8.5724,0.4122],[9.0747,0.5902],[9.7549,0.6008]],"baichia":["cham",[10.4457,0.22],[10.7557,0.22]],"baixoe":["cham",[11.0657,0.55]],"baitrang":["cham",[11.7057,1.1]],"tinnhan":["cham",[12.8957,0.397]],"denluot":["cham",[13.3826,0.4313]],"tranh":["le",[0.25,1.5],[1.84,1.5],[3.43,1.5],[5.02,0.5311]],"nguyet":["le",[5.6411,1.2]],"sao":["le",[6.9311,1.0]],"bau":["le",[8.0211,1.3]],"chuong":["le",[9.4111,1.1],[10.6011,1.1]],"trong":["le",[11.7911,0.896]],"trongcon":["le",[12.7771,0.35]],"cac":["le",[13.2171,0.14]],"chach":["le",[13.4471,0.5]],"chieng":["le",[14.0371,2.6]],"xuroi":["le",[16.7271,1.3759]],"votay":["le",[18.193,2.4]],"phao":["le",[20.683,1.8]],"rit":["le",[22.573,0.689]],"no":["le",[23.352,1.9]],"bum":["le",[25.342,0.8]],"xucxac":["le",[26.232,0.383],[26.7051,0.5208]],"bat":["le",[27.3158,0.7198]],"dap":["le",[28.1256,0.3102]],"xoe":["le",[28.5257,0.45]],"tim":["le",[29.0658,0.42]],"len":["le",[29.5757,1.5]],"be":["le",[31.1657,0.7386],[31.9943,0.8826]],"tut":["le",[32.9669,1.8]],"heo":["le",[34.8569,1.0],[35.9469,0.9]],"chem":["le",[36.9369,0.4302]],"dep":["le",[37.4571,0.507]],"thang":["le",[38.0541,1.7]],"thanglon":["le",[39.8441,3.0]]};
    const CAO = {"tranh":[176.06,349.56,699.44,1398.48],"nguyet":[174.64],"sao":[698.73],"bau":[348.39],"chuong":[1404.68,2099.63]};
    const F = 349.23, steps = [-5, -3, 0, 2, 4]; // ngũ cung pha: đô rê fa sol la, bậc 2 là chủ âm
    const ratio = step => Math.pow(2, (steps[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);
    // Mức to nhỏ, độ vang và khoảng nghỉ tối thiểu giữa hai lần kêu (ms) của từng tiếng
    const mix = {
        tranh: [.46, .22], nguyet: [.5, .12], sao: [.32, .3], bau: [.42, .25], trong: [1, .14], trongcon: [.45, .12], cac: [.34, .1], chieng: [.46, .3, 200], chach: [.22, .18], chuong: [.3, .3],
        cham: [.34, .03, 30], nac: [.24, .02, 14], loi: [.34, .05, 120], giay: [.34, .04, 60], xe: [.42, .05, 90], cao: [.2, .02, 55], vut: [.28, .08, 60], lat: [.4, .05, 40],
        xu: [.3, .1, 24], xuroi: [.34, .15, 300], votay: [.4, .15, 700], phao: [.4, .2, 700], rit: [.26, .15, 60], no: [.5, .3, 70], bum: [.6, .12, 80],
        bop: [.34, .06], roi: [.42, .04, 30], hat: [.34, .05, 20], xucxac: [.42, .08, 60], bat: [.4, .15, 100], chia: [.32, .03, 20], dap: [.5, .06, 40], xoe: [.38, .04, 100], tim: [.55, 0, 300], len: [.34, .18, 400], be: [.38, .1, 160], tut: [.46, .2, 500],
        thang: [.55, .15, 300], thanglon: [.6, .15, 900],
        // Chiếu bài
        bairut: [.42, .03, 40], baidat: [.55, .05, 60], baichia: [.34, .03, 20], baixoe: [.42, .03, 150], baitrang: [.4, .03, 600], heo: [.46, .08, 700], chem: [.5, .1, 200], dep: [.55, .08, 150], tinnhan: [.38, .05, 400], denluot: [.34, .08, 900]
    };
    const nhacCu = new Set(['tranh', 'nguyet', 'sao', 'bau', 'chuong', 'xu', 'tinnhan', 'denluot', 'thang', 'thanglon', 'tut']); // có cao độ rõ, không xê dịch ngẫu nhiên
    // Câu nhạc ghép từ nhiều tiếng: [tên, lúc nào, { pitch, note, vol, pan }]
    const sweep = (from, to, gap, at = 0, vol = .8) => Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => ['tranh', at + i * gap, { note: from + i * Math.sign(to - from), vol: vol * (.6 + .4 * i / Math.abs(to - from)), pan: -.4 + .8 * i / Math.abs(to - from) }]);
    const lion = at => [[0, 1], [.24, .7], [.48, .9], [.72, 1], [.96, .7], [1.2, 1.1]].flatMap(([t, vol], i) => [['trong', at + t, { vol }], i % 2 ? ['cac', at + t + .06, { vol: .7 }] : ['chach', at + t, { vol: .5 }]]);
    const cues = {
        // Tên cũ, giữ cho mọi nơi đang gọi
        click: [['cham', 0, {}]], tick: [['nac', 0, {}]], flip: [['lat', 0, {}]], tear: [['xe', 0, {}]], paper: [['giay', 0, {}]], foil: [['cao', 0, {}]], error: [['loi', 0, {}]],
        drum: [0, .22, .44, .58, .72, 1].map((t, i) => ['trong', t, { vol: i === 5 ? 1.1 : .7, pitch: i % 2 ? 1.06 : 1 }]),
        win: [['thang', 0, {}], ['xu', .42, { vol: .7 }]],
        bigwin: [['thanglon', 0, {}], ['chieng', 0, { vol: .5 }], ['votay', .55, {}], ['xuroi', .7, {}], ['xu', 1.3, {}]],
        // Tên mới
        nohu: [['chieng', 0, {}], ['bum', 0, {}], ['thanglon', .1, {}], ['phao', .4, { vol: .8 }], ...lion(1.5), ['xuroi', .7, {}], ['votay', 1, {}], ['no', 1.9, { vol: .7 }], ['xuroi', 2, { pitch: 1.1 }], ...sweep(4, 14, .06, 2.7, .7), ['thang', 3.4, {}]],
        thua: [['tut', 0, {}]], ankhach: [['nguyet', 0, { note: -1, vol: .8 }], ['tranh', .1, { note: 1, vol: .7 }]],
        chop: [['dap', 0, {}], ['bum', .02, { vol: .7 }], ['chieng', .03, { pitch: 1.3, vol: .6 }], ['trong', .22, { vol: .7 }], ['trong', .36, {}], ['chach', .36, {}]],
        chuyen: [['vut', 0, { vol: .6 }]], mo: [['tranh', 0, { note: 4, vol: .6 }], ['tranh', .07, { note: 7, vol: .7 }]], dong: [['tranh', 0, { note: 6, vol: .5 }], ['tranh', .07, { note: 3, vol: .5 }]],
        phaohoa: [['rit', 0, { vol: .7 }], ['no', .8, {}]], dem: [['trong', 0, { vol: .7 }], ['cac', 0, {}]],
        dung: [['tranh', 0, { note: 7, vol: .8 }], ['tranh', .08, { note: 9, vol: .8 }], ['chuong', .16, { note: 12, vol: .6 }]],
        lenbac: [...sweep(4, 12, .045, 0, .7), ['trongcon', .36, {}], ['chuong', .38, { note: 12 }]]
    };

    const store = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch { /* Chỉ giữ trong tab này. */ } } };
    const saved = Number.parseFloat(store.get('lixi-am-luong'));
    const goi = new Map(), san = new Map(), last = new Map(); // goi: đang tải, san: đã giải nén { buffer, lech }
    let volume = Number.isFinite(saved) ? Math.min(1, Math.max(0, saved)) : .8, voices = 0, heard = 0;
    // Đầu mỗi gói có một tiếng tách ở giây 0,1: đo xem bộ giải nén của máy đẩy lệch bao nhiêu
    function doLech(buffer) {
        const data = buffer.getChannelData(0), end = Math.min(data.length, buffer.sampleRate * .6 | 0); let i = 0;
        while (i < end && Math.abs(data[i]) < .2) i++;
        return i < end ? i / buffer.sampleRate - .1 : 0;
    }
    function nap(ten) {
        if (!goi.has(ten)) goi.set(ten, AmTep(`art/am/${ten}.mp3?v=1`).then(buffer => { san.set(ten, { buffer, lech: doLech(buffer) }); return true; }, () => { goi.delete(ten); return false; }));
        return goi.get(ten);
    }

    const S = {
        ctx: null, out: null, vang: null, mix, cues, bang: BANG, cao: CAO,
        get on() { return document.getElementById('game-sound')?.checked !== false; },
        get volume() { return volume; },
        set volume(value) { volume = Math.min(1, Math.max(0, Number(value) || 0)); store.set('lixi-am-luong', volume); if (this.out) this.out.gain.setTargetAtTime(volume, this.ctx.currentTime, .02); },
        get heardAt() { return heard; }, // lần cuối có tiếng, để nút bấm khỏi kêu chồng
        has: name => !!(cues[name] || mix[name]),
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
            this.out = c.createGain(); this.out.gain.value = volume; const last = c.createGain(); last.gain.value = .95;
            this.out.connect(press).connect(last).connect(c.destination);
            this.vang = c.createGain(); this.vang.gain.value = .55;
            // Tiếng vang của sân đình: nhiễu tắt dần, càng về sau càng trầm
            const length = Math.floor(c.sampleRate * 1.15), room = c.createBuffer(2, length, c.sampleRate), echo = c.createConvolver();
            // Tính từng đoạn ngắn: làm một mạch ngay lúc khách bấm lần đầu thì máy yếu khựng. Xong thì mới có vang.
            const kenh = [0, 1].map(side => ({ data: room.getChannelData(side), low: 0 })); let toi = 0;
            const tinh = () => {
                const het = Math.min(length, toi + 4000);
                for (const k of kenh) { let { data, low } = k; for (let i = toi; i < het; i++) { const u = i / length; low += (Math.random() * 2 - 1 - low) * (.75 - .6 * u); data[i] = low * Math.pow(1 - u, 3.4) * (i < 400 ? i / 400 : 1); } k.low = low; }
                if ((toi = het) < length) setTimeout(tinh, 8); else echo.buffer = room;
            };
            setTimeout(tinh, 60); this.vang.connect(echo).connect(this.out);
        },
        primeOnGesture() {
            const resume = () => { if (this.ctx && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); };
            for (const name of ['pointerup', 'touchend', 'keydown']) document.addEventListener(name, resume, { passive: true });
        },
        // Tải sẵn hai gói tiếng, gói hay dùng trước. nhe: khách chưa chạm gì thì chỉ lấy gói nhỏ (khoảng 100 KB)
        warm(nhe) { const nho = nap('cham'); return nhe ? nho : nho.then(() => nap('le')); },
        // Phát một tiếng lẻ vào lúc `when` (giờ của ctx)
        voice(name, when, opt = {}) {
            const entry = BANG[name]; if (!entry) return null;
            const [pack, ...cuts] = entry, loaded = san.get(pack), c = this.ctx;
            // Gói chưa tải xong: tới trễ một chút thì vẫn phát, nốt nhạc trễ thì bỏ kẻo dồn cục
            if (!loaded) { nap(pack).then(ok => { if (ok && c.currentTime - when < (opt.note === undefined ? .5 : .06)) this.voice(name, Math.max(c.currentTime, when), opt); }); return null; }
            const { pitch = 1, note, vol = 1, pan = 0, bend, to } = opt, [level, wet] = mix[name] || [.4, .05];
            if (voices > 40) return null;
            // Nhạc cụ: chọn mẫu gần nốt cần đàn nhất rồi chỉnh nhẹ tốc độ. Tiếng thường: đổi qua lại giữa vài bản thu cho đỡ lặp.
            const hz = CAO[name]; let pick = hz ? Math.min(1, hz.length - 1) : Math.random() * cuts.length | 0, rate = pitch;
            if (hz && note !== undefined) {
                const want = F * ratio(note - 2);
                pick = hz.reduce((best, f, i) => Math.abs(Math.log(want / f)) < Math.abs(Math.log(want / hz[best])) ? i : best, 0); rate = pitch * want / hz[pick];
            }
            const [at, long] = cuts[pick], node = c.createBufferSource(), gain = c.createGain();
            node.buffer = loaded.buffer;
            node.playbackRate.setValueAtTime(rate, when);
            if (bend) { node.playbackRate.setValueAtTime(rate * bend, when); node.playbackRate.exponentialRampToValueAtTime(rate, when + .09); }
            gain.gain.value = level * vol; let tail = node.connect(gain);
            if (pan && c.createStereoPanner) { const side = c.createStereoPanner(); side.pan.value = Math.max(-1, Math.min(1, pan)); tail = tail.connect(side); }
            tail.connect(to || this.out);
            if (wet) { const send = c.createGain(); send.gain.value = wet; tail.connect(send).connect(this.vang); }
            voices++; node.onended = () => { voices--; node.disconnect(); gain.disconnect(); };
            node.start(when, Math.max(0, at + loaded.lech), long + .03); return node;
        },
        // Sound.play('win') hoặc Sound.play('xu', { pitch, note, vol, pan: -1..1, delay: giây })
        play(name, { pitch = 1, note, vol = 1, pan = 0, delay = 0 } = {}) {
            if (!this.on || !volume || !this.init()) return;
            const parts = cues[name] || (mix[name] && [[name, 0, {}]]); if (!parts) return;
            const now = performance.now(), rest = mix[name]?.[2] || 0;
            if (!delay && rest && now - (last.get(name) || -1e9) < rest) return;
            last.set(name, now); heard = now;
            const at = this.ctx.currentTime + .005 + delay;
            for (const [part, when, own] of parts) this.voice(part, at + when, { ...own, note: own.note ?? note, pitch: pitch * (own.pitch || 1) * (nhacCu.has(part) ? 1 : 1 + (Math.random() - .5) * .05), vol: vol * (own.vol ?? 1), pan: own.pan ?? pan });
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

/* Nhạc nền: ba bản viết riêng cho trang (tools/am/nhac.py), thu bằng mẫu nhạc cụ thật, lặp liền vòng.
   Trò càng căng thì lớp trống và phách nổi lên. Chỉ tải khi có người nghe.
   Nhac.start('hoi' | 'dem' | 'gay'), Nhac.level(0..3), Nhac.stop(). */
const Nhac = (() => {
    const bai = { // phach: số phách một vòng, nhip: độ to của lớp trống ở từng mức
        hoi: { bpm: 92, phach: 128, low: 1, nhip: [0, 0, .8, 1.1] }, dem: { bpm: 68, phach: 64, low: 0, nhip: [0, 0, .6, .9] }, gay: { bpm: 116, phach: 128, low: 2, nhip: [0, 0, .8, 1.1] }
    };
    const daGiai = new Map(); // giữ tối đa hai bản đã giải nén cho đỡ tốn bộ nhớ
    let cur = null, wanted = null, aim = 1, master = null, pending = 0, truoc = null;
    const full = () => Sound.musicVolume * 1.1 * (document.hidden ? 0 : 1);
    function tai(name) {
        if (!daGiai.has(name)) {
            daGiai.set(name, Promise.all([AmTep(`art/am/nhac-${name}.mp3?v=1`), AmTep(`art/am/nhac-${name}-nhip.mp3?v=1`)]).catch(error => { daGiai.delete(name); throw error; }));
            while (daGiai.size > 2) daGiai.delete(daGiai.keys().next().value);
        }
        return daGiai.get(name);
    }
    function dung(old, fade) { // tắt êm một bản đang phát
        if (!old) return; const t = Sound.ctx.currentTime; old.gain.gain.cancelScheduledValues(t); old.gain.gain.setTargetAtTime(.0001, t, fade / 4);
        old.sources.forEach(source => source.stop(t + fade)); setTimeout(() => old.gain.disconnect(), fade * 1000 + 100);
    }
    function phat(name, [nen, trong]) {
        const c = Sound.ctx, t = c.currentTime + .05, info = bai[name], gain = c.createGain(), beat = c.createGain();
        gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(1, t + .9); gain.connect(master);
        beat.gain.value = info.nhip[aim]; beat.connect(gain);
        const sources = [[nen, info.phach, gain], [trong, 32, beat]].map(([buffer, phach, to]) => {
            // Tệp có kèm một giây đệm ở hai đầu nên lặp đoạn [1, 1 + dài vòng] là liền mạch
            const source = c.createBufferSource(); source.buffer = buffer; source.loop = true; source.loopStart = 1; source.loopEnd = 1 + phach * 60 / info.bpm; source.connect(to); source.start(t, 1); return source;
        });
        cur = { name, gain, beat, sources };
    }
    const ramp = (value, time) => { const t = Sound.ctx.currentTime; master.gain.cancelScheduledValues(t); master.gain.setTargetAtTime(value, t, time); };
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (master) ramp(full(), .15); });
    const api = {
        bai, get playing() { return !!wanted; }, get now() { return wanted; },
        loud() { if (master) ramp(full(), .1); },
        start(name = 'hoi', at) {
            if (!bai[name]) name = 'hoi';
            if (!Sound.init()) return false;
            wanted = name; aim = Math.max(0, Math.min(3, at ?? bai[name].low));
            if (!master) { master = Sound.ctx.createGain(); master.connect(Sound.ctx.destination); }
            ramp(full(), .05);
            if (cur?.name === name) { api.level(aim); return true; }
            const ticket = ++pending;
            new Promise(xong => setTimeout(xong)).then(() => truoc).then(() => ticket === pending ? tai(name) : Promise.reject(new Error('đã đổi bản'))).then(buffers => { if (ticket !== pending || wanted !== name) return; dung(cur, .9); phat(name, buffers); }, () => { if (ticket === pending) wanted = null; });
            return true;
        },
        /** Cảnh 3D đang tải thì nhạc đợi, kẻo mạng chậm phải chia đường. Đợi nhiều nhất 15 giây. */
        nhuong(viec) { const doi = truoc = Promise.race([viec.catch(() => {}), new Promise(xong => setTimeout(xong, 15000))]).then(() => { if (truoc === doi) truoc = null; }); return viec; },
        level(n) { aim = Math.max(0, Math.min(3, Math.round(n))); if (cur) cur.beat.gain.setTargetAtTime(bai[cur.name].nhip[aim], Sound.ctx.currentTime, .5); },
        stop() { wanted = null; pending++; dung(cur, .7); cur = null; },
        hush(k, seconds) { if (!cur) return; ramp(full() * k, .05); const t = Sound.ctx.currentTime; master.gain.setTargetAtTime(full(), t + seconds, .5); }
    };
    return api;
})();

// Tải sẵn gói tiếng nhỏ lúc máy rảnh, để cú chạm đầu tiên đã có tiếng. Khách tắt tiếng hoặc đang tiết kiệm dữ liệu thì thôi.
if (typeof addEventListener === 'function') addEventListener('load', () => (window.requestIdleCallback || (fn => setTimeout(fn, 1200)))(() => {
    let off = false; try { off = localStorage.getItem('lixi-sound') === 'off'; } catch { /* coi như đang bật */ }
    if (!off && !navigator.connection?.saveData) Sound.warm(true);
}), { once: true });

if (typeof module !== 'undefined') module.exports = { Sound, Nhac };
