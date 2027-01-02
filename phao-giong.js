// Giọng nhân vật của "Nổ Như Pháo". Câu đọc sẵn (tools/giong/tao.py), mỗi giọng một tệp nhỏ, chỉ tải khi người đó ngồi mâm.
// Một câu có thể ghép từ vài đoạn: ["Ít nhất,", "Ba con", "cua nha!"].
const PhaoGiong = (() => {
    const vai = new Set(['ti', 'na', 'hai', 'tu', 'ba', 'bac', 'chu', 'co']); // mỗi người một giọng (tools/giong/vai.json)
    // Máy yếu giữ ít giọng trong bộ nhớ: họ hàng mượn giọng bốn người chơi (câu chào riêng thì thôi).
    const muon = { ba: 'tu', bac: 'hai', chu: 'hai', co: 'na' };
    const giong = face => (window.May?.yeu && muon[face]) || face;
    const kho = new Map(), dang = new Set();
    let xong = 0, muc = 0;
    const tai = who => {
        if (!kho.has(who)) { const goi = AmGoi(`art/giong/phao-${who}.mp3?v=vn1`); kho.set(who, goi); goi.xong.catch(() => kho.delete(who)); }
        return kho.get(who);
    };
    const nghe = () => { try { return Sound.on && Sound.init() && Sound.ctx && typeof PhaoGiongMoc !== 'undefined'; } catch { return false; } };
    const im = () => { dang.forEach(s => { try { s.stop(); } catch { /* Đã nói xong. */ } }); dang.clear(); xong = 0; };
    return {
        warm(faces) { if (nghe()) faces.forEach(f => vai.has(f) && tai(giong(f))); },
        // nang: 2 là câu lớn (bắt xạo, pháo nổ) được chen ngang; 1 là lời đang chơi; 0 là chuyện phiếm, chỉ nói khi đang im.
        say(face, cau, { nang = 1, pan = 0 } = {}) {
            if (!vai.has(face) || !nghe()) return;
            const who = giong(face);
            // "Ba con" + "cua nha!" có bản đọc liền một hơi thì dùng, nghe như một câu chứ không như ghép.
            const phan = [].concat(cau), moc = PhaoGiongMoc.moc[who] || {};
            for (let i = 0; i + 1 < phan.length; i++) if (moc[`${phan[i]} ${phan[i + 1]}`]) phan.splice(i, 2, `${phan[i]} ${phan[i + 1]}`);
            const doan = phan.map(c => moc[c]).filter(Boolean); if (!doan.length) return;
            const now = performance.now();
            if (now < xong) { if (nang > muc || nang === 2) im(); else if (nang === 0) return; }
            const dai = doan.reduce((s, d) => s + d[1], 0) * 1000; muc = nang; xong = Math.max(now, xong) + dai;
            const cho = Math.max(0, xong - dai - now); // đang có người nói câu ngang hàng thì đợi nói xong
            if (cho > 1800) { xong -= dai; return; }
            const goi = tai(who); Promise.all(doan.map(d => goi.cau(...d))).catch(() => null).then(cac => {
                const tre = performance.now() - now; if (!cac || tre > 1200 || !nghe()) return; // tải chậm quá thì thôi, nói trễ còn kỳ hơn
                const ctx = Sound.ctx; let at = ctx.currentTime + Math.max(0, cho - tre) / 1000;
                for (const [i, [, len]] of doan.entries()) {
                    const src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner?.(); src.buffer = cac[i].buffer; gain.gain.value = 1.45;
                    if (side) { side.pan.value = pan; src.connect(gain).connect(side).connect(Sound.out); } else src.connect(gain).connect(Sound.out);
                    src.start(at, cac[i].tu, len); at += len + .09; dang.add(src); src.onended = () => dang.delete(src);
                }
            });
        },
        stop: im
    };
})();
