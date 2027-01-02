// Phần lõi tiếng nói dùng chung. Hai đường:
//  - Câu viết sẵn (rao lô tô, vè, chuyện cười): tệp thu trước art/giong/c/<mã>.mp3, chỉ tải khi cần (tools/giong/tao.py).
//  - Câu sinh lúc chạy (Dê trả lời): giọng đọc tiếng Việt của máy, chọn bản tự nhiên nhất, đọc từng câu có chỗ nghỉ.
// Chữ luôn hiện trên màn, nên tắt tiếng hay máy không có giọng vẫn hiểu hết.
const Giong = (() => {
    // ---------- Câu thu sẵn ----------
    function ma(chu) {
        let h = 0x811c9dc5;
        for (const b of new TextEncoder().encode(String(chu).normalize('NFC'))) h = Math.imul(h ^ b, 0x01000193) >>> 0;
        return h.toString(36);
    }
    const daCo = new Map();
    function coThu(bo, chu) {
        if (typeof GiongCo === 'undefined' || !GiongCo[bo]) return false;
        if (!daCo.has(bo)) daCo.set(bo, new Set(GiongCo[bo].split(' ')));
        return daCo.get(bo).has(ma(chu));
    }
    const kho = new Map();
    function tai(url) {
        if (!kho.has(url)) {
            // AmTep (am.js): lấy ở kho hình trước cho đỡ tốn dung lượng Firebase, hỏng thì lấy cùng tên miền.
            kho.set(url, AmTep(url, 24000, 1).catch(() => { kho.delete(url); return null; }));
            if (kho.size > 60) kho.delete(kho.keys().next().value);
        }
        return kho.get(url);
    }
    const url = chu => `art/giong/c/${ma(chu)}.mp3?v=${GiongCo.v}`;
    // luon: nơi gọi có nút tắt tiếng riêng (Dê), không theo nút tắt tiếng chung.
    const nghe = luon => { try { return (luon || Sound.on) && Sound.init() && !!Sound.ctx; } catch { return false; } };
    const dangPhat = new Set();
    let luot = 0;

    function ngung() {
        luot++;
        dangPhat.forEach(s => { try { s.stop(); } catch { /* Đã đọc xong. */ } });
        dangPhat.clear();
        window.speechSynthesis?.cancel();
    }
    /** Tải trước các câu sắp cần. */
    function cho(bo, ds) { if (nghe()) ds.forEach(c => coThu(bo, c) && tai(url(c))); }

    /**
     * Đọc lần lượt các câu thu sẵn của một bộ. Trả false nếu bộ chưa có đủ các câu này (để nơi gọi tự lo).
     * nhip: tốc độ người nghe chọn (1 là thường). nghi: giây nghỉ giữa hai câu. vua: tổng số giây được phép, dài hơn thì đọc nhanh lên chút.
     * moi(i): gọi khi bắt đầu câu thứ i. xong(): gọi khi hết (đọc xong, đang tắt tiếng hay tải hỏng), không gọi nếu bị cắt ngang.
     */
    function cau(bo, ds, { nghi = .28, vua = 0, nhip = 1, to = 1.4, cham = 900, luon = false, dan = false, moi, xong } = {}) {
        ds = [].concat(ds);
        if (!ds.every(c => coThu(bo, c))) return false;
        if (!nghe(luon)) { if (xong) setTimeout(xong); return true; }
        if (dan) { noiDan(ds, { nghi, nhip, to, cham, luon, moi, xong }); return true; }
        const toi = ++luot, luc = performance.now();
        dangPhat.forEach(s => { try { s.stop(); } catch { /* Đã đọc xong. */ } });
        dangPhat.clear();
        window.speechSynthesis?.cancel();
        Promise.all(ds.map(c => tai(url(c)))).then(bufs => {
            // Mạng chậm tới mức tiếng ra quá trễ thì thôi, đọc lệch màn còn kỳ hơn.
            if (toi !== luot) return;
            if (!bufs.every(Boolean) || performance.now() - luc > cham || !nghe(luon)) return xong?.();
            const ctx = Sound.ctx, dai = bufs.reduce((s, b) => s + b.duration, 0) + nghi * (bufs.length - 1);
            // nhip: người nghe chỉnh đọc nhanh chậm; giữ trong khoảng hẹp để giọng không méo.
            const toc = (vua && dai > vua ? Math.min(1.14, dai / vua) : 1) * Math.min(1.2, Math.max(.85, nhip));
            let at = ctx.currentTime + .02;
            bufs.forEach((buffer, i) => {
                const src = ctx.createBufferSource(), gain = ctx.createGain();
                src.buffer = buffer; src.playbackRate.value = toc; gain.gain.value = to;
                src.connect(gain).connect(Sound.out);
                src.start(at);
                if (moi) setTimeout(() => { if (toi === luot) moi(i); }, (at - ctx.currentTime) * 1000);
                at += (buffer.duration + nghi) / toc;
                dangPhat.add(src);
                src.onended = () => { dangPhat.delete(src); if (toi === luot && i === bufs.length - 1) xong?.(); };
            });
        });
        return true;
    }

    /** Lời dài nhiều khúc: có khúc đầu là đọc ngay, hai khúc kế tải sẵn trong lúc đọc; bị cắt ngang thì không tải tiếp. */
    function noiDan(ds, { nghi, nhip, to, cham, luon, moi, xong }) {
        ngung();
        const toi = luot, luc = performance.now(), toc = Math.min(1.2, Math.max(.85, nhip));
        const doc = i => {
            const cho = tai(url(ds[i]));
            ds.slice(i + 1, i + 3).forEach(c => tai(url(c)));
            cho.then(buffer => {
                if (toi !== luot) return;
                if (!buffer || !nghe(luon) || (i === 0 && performance.now() - luc > cham)) return xong?.();
                const ctx = Sound.ctx, src = ctx.createBufferSource(), gain = ctx.createGain();
                src.buffer = buffer; src.playbackRate.value = toc; gain.gain.value = to;
                src.connect(gain).connect(Sound.out);
                dangPhat.add(src);
                src.onended = () => {
                    dangPhat.delete(src);
                    if (toi !== luot) return;
                    if (i === ds.length - 1) return xong?.();
                    setTimeout(() => { if (toi === luot) doc(i + 1); }, nghi * 1000);
                };
                src.start();
                moi?.(i);
            });
        };
        doc(0);
    }

    // ---------- Giọng đọc của máy ----------
    // Bản "tự nhiên" (Edge, Samsung, Apple bản nâng cao) nghe khác hẳn bản cơ bản, nên ưu tiên trước.
    const diem = v => (/natural|neural|online/i.test(v.name) ? 8 : 0) + (/enhanced|premium|nâng cao/i.test(v.name + v.voiceURI) ? 6 : 0) + (/google/i.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0);
    /** { v: giọng tiếng Việt tốt nhất, coDs: máy đã nạp danh sách giọng chưa }. rieng: lời riêng tư, chỉ dùng giọng nằm trong máy. */
    function giongViet({ rieng = false } = {}) {
        let ds = [];
        try { ds = window.speechSynthesis?.getVoices() || []; } catch { /* Không có giọng đọc. */ }
        const vi = ds.filter(v => /^vi([-_]|$)/i.test(v.lang) && (!rieng || v.localService)).sort((a, b) => diem(b) - diem(a));
        return { v: vi[0], coDs: ds.length > 0 };
    }
    // Chữ viết tắt trên màn thì đọc thành lời, ký hiệu trang trí thì bỏ: "50k" -> "50 nghìn", "7h30" -> "7 giờ 30".
    const loiNoi = text => String(text)
        .replace(/(^|\n)[ \t]*[-•*][ \t]+/g, '$1').replace(/[*_#`“”"]/g, '').replace(/\p{Extended_Pictographic}/gu, '')
        .replace(/(\d{1,3}(?:\.\d{3})+|\d+) ?(?:đ|vnđ|vnd)(?![\p{L}])/giu, '$1 đồng')
        .replace(/(\d+) ?k(?![\p{L}\d])/giu, '$1 nghìn')
        .replace(/(^|[^\p{L}\d])([01]?\d|2[0-3])h([0-5]\d)?(?![\p{L}\d])/gu, (_, truoc, gio, phut) => truoc + gio + ' giờ' + (phut ? ' ' + phut : ''))
        .replace(/(ngày|mùng|mồng|hôm) (\d{1,2})\/(\d{1,2})(?![\d/])/giu, '$1 $2 tháng $3')
        .replace(/ ?\(([^()]*)\)/g, ', $1,').replace(/ [–—-] /g, ', ').replace(/[ \t]{2,}/g, ' ').replace(/ (?=[,.!?…:;])/g, '').replace(/,(?=\s*[,.!?…:;])/g, '');
    // Tách thành từng câu để ngắt nghỉ đúng chỗ, và để Chrome khỏi cắt ngang câu đọc dài quá 15 giây.
    function tach(text) {
        return loiNoi(text).replace(/([^.!?…\s])[ \t]*\n+/g, '$1. ').replace(/\n+/g, ' ')
            .match(/.+?(?:[.!?…]+(?=\s|$)|$)/g)?.map(c => c.trim()).filter(c => /[\p{L}\p{N}]/u.test(c)) || [];
    }
    const nghiSau = c => /(…|\.\.\.)$/.test(c) ? 420 : /[?!]$/.test(c) ? 260 : 190;
    /**
     * Đọc một đoạn chữ bằng giọng máy. Trả false nếu máy không có giọng hợp (nơi gọi chỉ hiện chữ).
     * cao/nhanh giữ gần mức thường: ép cao quá thì giọng nào cũng thành giọng máy. Giọng "tự nhiên" thì càng ít ép càng giống người.
     * Mỗi câu một vẻ: câu hỏi nhích cao, câu reo nhanh hơn, câu chốt cuối chậm lại.
     */
    function noi(text, { cao = 1.08, nhanh = 1, rieng = false, moi, tu, xong } = {}) {
        const synth = window.speechSynthesis, { v, coDs } = giongViet({ rieng });
        const ds = tach(text);
        if (!synth || !ds.length || (!v && (coDs || rieng))) return false;
        ngung();
        const toi = luot;
        const that = v && /natural|neural|online|enhanced|premium|nâng cao/i.test(v.name + v.voiceURI) ? 1 + (cao - 1) * .35 : cao;
        const nhip = (c, i) => nhanh * (/!$/.test(c) ? 1.05 : ds.length > 1 && i === ds.length - 1 ? .95 : 1);
        const doc = i => {
            if (toi !== luot) return;
            if (i >= ds.length) return xong?.();
            const u = new SpeechSynthesisUtterance(ds[i]);
            u.lang = 'vi-VN'; if (v) u.voice = v;
            u.rate = nhip(ds[i], i); u.pitch = /\?$/.test(ds[i]) ? that + .05 : that;
            if (tu) u.onboundary = tu;
            let qua = false;
            const tiep = () => { if (qua) return; qua = true; setTimeout(() => doc(i + 1), nghiSau(ds[i])); };
            u.onend = u.onerror = tiep;
            setTimeout(tiep, 1500 + ds[i].length * 130 / nhanh); // có máy không báo đọc xong
            moi?.(i);
            synth.speak(u);
        };
        doc(0);
        return true;
    }

    return { ma, coThu, cho, cau, noi, tach, giongViet, ngung };
})();
if (typeof module === 'object') module.exports = Giong;
