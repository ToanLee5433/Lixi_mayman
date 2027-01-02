// Lồng tiếng nhân vật trên bàn bài. Giọng đọc sẵn (tools/giong), mỗi nhân vật một tệp nhỏ, chỉ tải khi người đó ngồi vào bàn.
// Không cho nói liên tục: câu thường cách nhau ít nhất vài giây, câu lớn (chặt, hô lá cuối) mới được chen ngang.
const BaiGiong = (() => {
    // Mỗi nhân vật một giọng riêng đã thu đúng tuổi, đúng tính (tools/giong/vai.json).
    const vai = new Set(['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co', 'di']);
    // Độ quan trọng: 3 luôn nói, 2 gần như luôn, 1 thỉnh thoảng.
    const nang = { lacuoi: 3, quenho: 3, toitrang: 3, chat: 3, tuquy: 2, thong: 2, nhat: 2, motla: 2, congto: 2, bichat: 2, heo: 1, sanh: 1, bet: 1, cong: 1, cam: 1, doichieu: 1, doimau: 1, chao: 1, bo: 0 };
    const kho = new Map(), vua = {};
    let ban = 0, muc = 0, xong = 0, dang = null;
    const tai = who => {
        if (!kho.has(who)) { const goi = AmGoi(`art/giong/bai-${who}.mp3?v=vn1`); kho.set(who, goi); goi.xong.catch(() => kho.delete(who)); }
        return kho.get(who);
    };
    const nghe = () => { try { return Sound.on && Sound.init() && Sound.ctx; } catch { return false; } };
    return {
        // Tải trước giọng của những người đang ngồi
        warm(faces) { if (nghe()) faces.forEach(f => vai.has(f) && tai(f)); },
        // Trả về câu vừa nói (để hiện bong bóng), hoặc null nếu lúc này nên im.
        say(face, loai, { pan = 0, delay = 0 } = {}) {
            const who = face, lines = BaiGiongMoc.loi[loai], w = nang[loai] ?? 1; if (!vai.has(who) || !lines || !nghe()) return null;
            const now = performance.now() + delay * 1000;
            if (w < 3 && (now < xong + 300 && w <= muc || w < 2 && now - ban < 6000 || w === 0 && Math.random() > .18)) return null;
            let i = Math.floor(Math.random() * lines.length); if (i === vua[loai]) i = (i + 1) % lines.length; vua[loai] = i;
            const [at, dur] = BaiGiongMoc.moc[who][loai][i], start = now; ban = now; muc = w; xong = now + dur * 1000;
            tai(who).cau(at, dur).catch(() => null).then(cau => {
                const late = (performance.now() - start) / 1000; if (!cau || late > .9 || !nghe()) return; // tải chậm quá thì thôi, nói trễ còn kỳ hơn
                const ctx = Sound.ctx, src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner?.(); src.buffer = cau.buffer; gain.gain.value = 1.5;
                if (w >= 3 && dang) try { dang.stop(); } catch { /* Đã nói xong. */ }
                if (side) { side.pan.value = pan; src.connect(gain).connect(side).connect(Sound.out); } else src.connect(gain).connect(Sound.out);
                src.start(ctx.currentTime + Math.max(0, -late), cau.tu, dur); dang = src; src.onended = () => { if (dang === src) dang = null; };
            });
            return lines[i];
        },
        stop() { if (dang) try { dang.stop(); } catch { /* Đã nói xong. */ } dang = null; xong = 0; }
    };
})();
