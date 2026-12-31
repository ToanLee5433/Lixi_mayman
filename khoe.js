// Khoe lộc: số lộc hé từng chữ cho hồi hộp, và tấm thiệp ảnh giữ làm kỷ niệm.
// Dùng chung cho Gửi bao, Bao giật và Cây lời chúc. Ảnh vẽ ngay trên máy, không tải lên đâu cả.
const Khoe = {
    // Bản che của số lộc: chữ số thành dấu hỏi, quà bằng chữ thành ba dấu hỏi.
    che(text) { return /\d/.test(text) ? text.replace(/\d/g, '?') : '? ? ?'; },
    // Mở dần từ phải qua trái: ba số 0 ra trước, chữ số quyết định ra sau cùng.
    async mo(el, text, alive = () => true) {
        if (Motion.reduced) { el.textContent = text; return; }
        const hidden = this.che(text), places = [...text].map((c, i) => /\d/.test(c) ? i : -1).filter(i => i >= 0);
        el.textContent = hidden;
        if (!places.length) {
            Sound.play('drum', { vol: .7 });
            await Motion.wait(900);
            if (alive()) el.textContent = text;
            return;
        }
        const shown = [...hidden];
        const put = (i, c) => { shown[i] = c; el.textContent = shown.join(''); };
        for (let n = places.length - 1; n >= 0; n--) {
            const i = places[n], quick = places.length - 1 - n < 3 && n > 0;
            await Motion.wait(quick ? 110 : 320);
            if (!alive()) return;
            // Chữ số đầu nhảy vài vòng rồi mới đứng lại.
            if (!n) {
                Sound.play('drum', { vol: .7 });
                for (let spin = 0; spin < 9; spin++) {
                    put(i, String(1 + (spin * 4) % 9));
                    await Motion.wait(60 + spin * 12);
                    if (!alive()) return;
                }
            }
            put(i, text[i]);
            Sound.play('hat', { pitch: 1 + (places.length - n) * .08 });
        }
    },

    // ---------- Tấm thiệp ảnh ----------
    display: '"Phudu", sans-serif',
    body: '"Be Vietnam Pro", Arial, sans-serif',
    picture(src) {
        const image = new Image();
        image.src = src;
        return image.decode().then(() => image, () => null);
    },
    // Ngắt dòng theo từ. Chữ dài không có dấu cách thì cắt theo ký tự.
    wrap(ctx, text, max) {
        const lines = [''];
        for (const word of String(text || '').split(' ')) {
            const joined = lines.at(-1) ? lines.at(-1) + ' ' + word : word;
            if (ctx.measureText(joined).width <= max) { lines[lines.length - 1] = joined; continue; }
            if (lines.at(-1)) lines.push('');
            for (const c of word) {
                if (ctx.measureText(lines.at(-1) + c).width > max) lines.push('');
                lines[lines.length - 1] += c;
            }
        }
        return lines.filter(Boolean);
    },
    // the: { dau, tren, to, duoi, loi } cho một bao, hoặc { dau, tren, cay, ds: [{ ten, loi }] } cho cả cây.
    async ve(the) {
        await Promise.all([document.fonts?.load('900 80px "Phudu"', 'Khoe lộc 100.000đ'), document.fonts?.load('600 40px "Be Vietnam Pro"', 'Chúc mừng năm mới')]).catch(() => { });
        const art = name => this.picture('art/3d/' + name + '.webp?v=gam1');
        const [left, right, drum, goat, tree] = await Promise.all([art('canh-mai'), art('canh-dao'), art('trong'), the.ds ? null : art('de-vui'), the.cay ? this.picture(the.cay) : null]);
        const measure = document.createElement('canvas').getContext('2d');
        measure.font = '600 36px ' + this.body;
        const wishes = (the.ds || []).map(w => ({ name: w.ten, lines: this.wrap(measure, w.loi, 850) }));
        const tall = wish => 92 + wish.lines.length * 50;
        const height = the.ds ? 900 + wishes.reduce((sum, w) => sum + tall(w) + 20, 0) + 130 : 1350;
        // Cây đông lời chúc thì thu nhỏ ảnh lại, máy yếu khỏi hết bộ nhớ.
        const scale = height > 5000 ? Math.max(.5, 5000 / height) : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(1080 * scale); canvas.height = Math.round(height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Máy không vẽ được ảnh.');
        ctx.scale(scale, scale);
        const gold = (top, bottom) => { const g = ctx.createLinearGradient(0, top, 0, bottom); [[0, '#fff3c4'], [.4, '#ffd263'], [.75, '#f5a92a'], [1, '#ffcf6a']].forEach(stop => g.addColorStop(...stop)); return g; };
        const line = (text, y, size, weight, family, color, max = 900) => {
            ctx.fillStyle = color;
            do { ctx.font = weight + ' ' + size + 'px ' + family; size -= 4; } while (ctx.measureText(text).width > max && size > 22);
            ctx.fillText(text, 540, y, max);
        };
        const card = (x, y, w, h) => {
            ctx.beginPath(); ctx.roundRect(x, y, w, h, 40); ctx.fillStyle = '#fff6e6'; ctx.fill();
            ctx.lineWidth = 5; ctx.strokeStyle = gold(y, y + h); ctx.stroke();
        };
        const ground = ctx.createRadialGradient(540, 620, 60, 540, 620, 1000);
        ground.addColorStop(0, '#d92a22'); ground.addColorStop(.4, '#a50d18'); ground.addColorStop(1, '#420408');
        ctx.fillStyle = ground; ctx.fillRect(0, 0, 1080, height);
        if (drum) { ctx.globalAlpha = .35; ctx.drawImage(drum, 130, 340, 820, 820); ctx.globalAlpha = 1; }
        if (left) ctx.drawImage(left, -230, -110, 560, 560 * left.naturalHeight / left.naturalWidth);
        if (right) ctx.drawImage(right, 750, -110, 560, 560 * right.naturalHeight / right.naturalWidth);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        line(the.dau, 130, 92, 900, this.display, gold(80, 180), 800);
        if (the.ds) {
            line(the.tren, 214, 40, 600, this.body, '#fff0d2', 700);
            if (tree) ctx.drawImage(tree, 230, 245, 620, 620);
            let y = 890;
            for (const wish of wishes) {
                const h = tall(wish);
                card(60, y, 960, h);
                line(wish.name, y + 46, 36, 700, this.body, '#c20f19', 860);
                wish.lines.forEach((text, i) => line(text, y + 100 + i * 50, 36, 600, this.body, '#3a0d0a', 880));
                y += h + 20;
            }
        } else {
            card(90, 230, 900, 320);
            line(the.tren, 296, 40, 600, this.body, '#3a0d0a', 820);
            line(the.to, 398, 150, 900, this.display, '#c20f19', 820);
            line(the.duoi, 500, 36, 600, this.body, '#3a0d0a', 820);
            ctx.font = '600 36px ' + this.body;
            const said = the.loi ? this.wrap(ctx, the.loi, 780).slice(0, 4) : [];
            let top = 590;
            if (said.length) {
                const h = 50 + said.length * 50;
                card(120, top, 840, h);
                said.forEach((text, i) => line(text, top + 50 + i * 50, 36, 600, this.body, '#3a0d0a', 800));
                top += h + 20;
            }
            const size = Math.min(640, 1200 - top);
            if (goat) ctx.drawImage(goat, 540 - size / 2, 1200 - size, size, size * goat.naturalHeight / goat.naturalWidth);
        }
        line('Tết Đinh Mùi 2027', height - 66, 44, 900, this.display, gold(height - 90, height - 40));
        ctx.lineWidth = 6; ctx.strokeStyle = gold(0, height); ctx.beginPath(); ctx.roundRect(24, 24, 1032, height - 48, 40); ctx.stroke();
        return canvas;
    },
    // Vẽ xong thì cho xem tấm thiệp trước, bấm mới gửi: điện thoại nào cũng mở được bảng chia sẻ.
    async luu(the, button) {
        if (button?.disabled) return;
        if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
        try {
            const canvas = await this.ve(the);
            const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', .9));
            if (!blob) throw new Error('Không xuất được ảnh.');
            this.xem(blob);
        } catch (error) {
            console.error(error);
            App.showToast('Máy này chưa vẽ được thiệp. Chụp màn hình giữ làm kỷ niệm nha.', 'error');
        } finally {
            if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
        }
    },
    xem(blob) {
        const name = 'li-xi-may-man.jpg', url = URL.createObjectURL(blob);
        const file = typeof File === 'function' ? new File([blob], name, { type: 'image/jpeg' }) : null;
        const sharable = Boolean(file && navigator.share && navigator.canShare?.({ files: [file] }));
        const box = document.createElement('dialog');
        box.className = 'festival-dialog khoe-xem';
        box.setAttribute('aria-label', 'Thiệp kỷ niệm');
        box.innerHTML = '<div class="khoe-anh"><img alt="Tấm thiệp kỷ niệm"></div><p>Nhấn giữ vào ảnh cũng lưu được.</p>'
            + '<div class="gui-hai"><button type="button" class="btn btn-outline">Đóng</button><button type="button" class="btn btn-gold"></button></div>';
        box.querySelector('img').src = url;
        const [close, send] = box.querySelectorAll('button');
        const download = () => {
            const link = document.createElement('a');
            link.href = url; link.download = name; link.click();
            App.showToast('Đã tải ảnh thiệp về máy.', 'success');
        };
        send.textContent = sharable ? 'Gửi ảnh' : 'Tải ảnh về';
        send.onclick = async () => {
            if (!sharable) return download();
            try { await navigator.share({ files: [file] }); }
            catch (error) { if (error.name !== 'AbortError') download(); }
        };
        close.onclick = () => box.close();
        box.addEventListener('close', () => { box.remove(); URL.revokeObjectURL(url); }, { once: true });
        document.body.append(box);
        box.showModal();
    }
};

if (typeof module !== 'undefined') module.exports = Khoe;
