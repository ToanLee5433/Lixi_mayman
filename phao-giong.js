// Giọng nhân vật của "Nổ Như Pháo". Câu đọc sẵn (tools/giong/phao.py), mỗi giọng một tệp nhỏ, chỉ tải khi người đó ngồi mâm.
// Một câu có thể ghép từ vài đoạn: ["Ít nhất,", "Ba con", "cua nha!"].
const PhaoGiong = (() => {
    const vai = { ti: ['ti', 1], na: ['na', 1], hai: ['hai', 1], tu: ['tu', 1], ba: ['tu', .92], bac: ['hai', .93], chu: ['hai', 1.06], co: ['tu', 1.07] };
    const kho = new Map(), dang = new Set();
    let xong = 0, muc = 0;
    const tai = who => {
        if (!kho.has(who)) kho.set(who, fetch('art/' + `giong/phao-${who}.mp3?v=1`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, fail) => Sound.ctx.decodeAudioData(b, ok, fail))).catch(() => { kho.delete(who); return null; }));
        return kho.get(who);
    };
    const nghe = () => { try { return Sound.on && Sound.init() && Sound.ctx && typeof PhaoGiongMoc !== 'undefined'; } catch { return false; } };
    const im = () => { dang.forEach(s => { try { s.stop(); } catch { /* Đã nói xong. */ } }); dang.clear(); xong = 0; };
    return {
        warm(faces) { if (nghe()) faces.forEach(f => vai[f] && tai(vai[f][0])); },
        // nang: 2 là câu lớn (bắt xạo, pháo nổ) được chen ngang; 1 là lời đang chơi; 0 là chuyện phiếm, chỉ nói khi đang im.
        say(face, cau, { nang = 1, pan = 0 } = {}) {
            const [who, cao] = vai[face] || []; if (!who || !nghe()) return;
            const doan = [].concat(cau).map(c => PhaoGiongMoc.moc[who]?.[c]).filter(Boolean); if (!doan.length) return;
            const now = performance.now();
            if (now < xong) { if (nang > muc || nang === 2) im(); else if (nang === 0) return; }
            const dai = doan.reduce((s, d) => s + d[1] / cao, 0) * 1000; muc = nang; xong = Math.max(now, xong) + dai;
            const cho = Math.max(0, xong - dai - now); // đang có người nói câu ngang hàng thì đợi nói xong
            if (cho > 1800) { xong -= dai; return; }
            tai(who).then(buffer => {
                const tre = performance.now() - now; if (!buffer || tre > 1200 || !nghe()) return; // tải chậm quá thì thôi, nói trễ còn kỳ hơn
                const ctx = Sound.ctx; let at = ctx.currentTime + Math.max(0, cho - tre) / 1000;
                for (const [bd, len] of doan) {
                    const src = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner?.(); src.buffer = buffer; src.playbackRate.value = cao; gain.gain.value = 1.45;
                    if (side) { side.pan.value = pan; src.connect(gain).connect(side).connect(Sound.out); } else src.connect(gain).connect(Sound.out);
                    src.start(at, bd, len); at += len / cao + .03; dang.add(src); src.onended = () => dang.delete(src);
                }
            });
        },
        stop: im
    };
})();
