/* ============================================
   Quay mặt lúc bóc bao.
   Hình camera và số lộc được vẽ chung lên một canvas rồi ghi thành video ngay trên máy.
   Không tải lên đâu cả; chỉ rời máy khi chính người chơi bấm gửi hoặc lưu.
   ============================================ */
const Quay = {
    W: 540, H: 960,
    TAIL: 5000, // quay thêm chừng này sau khi số lộc hiện ra
    LIMIT: 45000, // bóc lâu quá cũng tự dừng
    TYPES: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'],
    // Chữ theo từng trò: nút bật camera, lời dặn sau khi bật, chữ trên video lúc chờ số, lời nhắn khi không quay được.
    LOI: {
        bao: { nut: '🎥 Quay mặt lúc bóc', dan: 'Xong! Giờ bóc bao đi, máy tự quay.', cho: 'Đang bóc lì xì…', van: 'bóc' },
        vong: { nut: '🎥 Quay mặt lúc trúng', dan: 'Xong! Giờ quay vòng đi, máy tự ghi.', cho: 'Đang quay vòng…', van: 'quay' },
        cao: { nut: '🎥 Quay mặt lúc cào', dan: 'Xong! Giờ chọn vé cào đi, máy tự ghi.', cho: 'Đang cào vé…', van: 'cào' }
    },
    loi: null,
    cam: null, box: null, rec: null, prize: null, button: null, screen: null, watcher: null, raf: 0, turn: 0, timers: [],

    supported() {
        return typeof MediaRecorder === 'function' && Boolean(navigator.mediaDevices?.getUserMedia) &&
            typeof HTMLCanvasElement.prototype.captureStream === 'function';
    },
    el(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className || '';
        if (text) node.textContent = text;
        return node;
    },

    // Đặt nút "quay mặt" vào chỗ đã chừa sẵn trên màn sắp bóc.
    offer(slot, tro = 'bao') {
        this.cancel();
        this.watcher?.disconnect(); this.watcher = null;
        this.loi = this.LOI[tro];
        if (!slot) return;
        slot.replaceChildren();
        if (!this.supported()) return;
        const button = this.el('button', 'quay-nut', this.loi.nut);
        button.type = 'button';
        const note = this.el('p', 'quay-ghi', 'Video nằm trên máy bạn, không tải lên đâu cả.');
        note.setAttribute('aria-live', 'polite');
        button.onclick = () => this.cam ? this.cancel() : this.turnOn(button, note);
        slot.append(button, note);
        this.button = button;
        this.note = note;
        this.follow(slot.closest('.screen'));
    },
    // Rời màn đang giữ camera thì tắt luôn. Vòng quay và vé cào chuyển sang màn kết quả thì gọi lại hàm này để quay tiếp.
    follow(screen) {
        this.watcher?.disconnect(); this.watcher = null;
        if (!screen) return;
        this.watcher = new MutationObserver(() => { if (!screen.classList.contains('active')) this.cancel(); });
        this.watcher.observe(screen, { attributes: true, attributeFilter: ['class'] });
    },

    async turnOn(button, note) {
        const turn = this.turn;
        button.disabled = true;
        note.textContent = 'Bấm "Cho phép" khi máy hỏi quyền camera và micro nha.';
        // Tắt khử tiếng vọng để thu được cả tiếng trống, tiếng chuông của trang.
        const video = { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } };
        let stream;
        try {
            stream = await navigator.mediaDevices.getUserMedia({ video, audio: { echoCancellation: false, noiseSuppression: false } })
                // Không cho micro thì vẫn quay hình.
                .catch(() => navigator.mediaDevices.getUserMedia({ video }));
        } catch {
            if (turn !== this.turn) return;
            button.disabled = false;
            note.textContent = 'Chưa mở được camera. Nếu đang mở trong Zalo hay Facebook, hãy mở link bằng Chrome hoặc Safari. Không quay vẫn ' + this.loi.van + ' được như thường.';
            return;
        }
        // Người chơi đã bỏ đi trong lúc máy còn đang hỏi quyền.
        if (turn !== this.turn) return stream.getTracks().forEach(track => track.stop());
        this.cam = stream;
        this.prize = null;

        const box = this.box = this.el('div', 'quay-khung');
        const view = this.canvas = this.el('canvas');
        view.width = this.W; view.height = this.H;
        view.setAttribute('aria-label', 'Hình camera đang quay');
        const eye = this.eye = this.el('video', 'quay-mat');
        eye.muted = true; eye.playsInline = true; eye.srcObject = stream;
        this.status = this.el('span', 'quay-den', 'Sẵn sàng');
        box.append(view, eye, this.status);
        document.body.append(box);
        eye.play().catch(() => { });
        document.fonts?.load('900 90px Phudu', 'Lộc 0123456789đ').catch(() => { });

        button.disabled = false;
        button.textContent = 'Tắt camera';
        note.textContent = this.loi.dan;
        let last = 0;
        const paint = now => {
            this.raf = requestAnimationFrame(paint);
            if (now - last < 32) return;
            last = now;
            this.draw(now);
        };
        this.raf = requestAnimationFrame(paint);
    },

    draw(now) {
        const c = this.canvas.getContext('2d'), { W, H } = this, eye = this.eye;
        c.fillStyle = '#3d0207';
        c.fillRect(0, 0, W, H);
        const vw = eye.videoWidth, vh = eye.videoHeight;
        if (vw) {
            // Cắt cho đầy khung, lật như đang soi gương.
            const k = Math.max(W / vw, H / vh);
            c.save();
            c.translate(W, 0); c.scale(-1, 1);
            c.drawImage(eye, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k);
            c.restore();
        }
        const shade = c.createLinearGradient(0, H * .62, 0, H);
        shade.addColorStop(0, '#2a010400'); shade.addColorStop(1, '#2a0104f2');
        c.fillStyle = shade;
        c.fillRect(0, H * .62, W, H * .38);
        c.strokeStyle = '#ffd263'; c.lineWidth = 8;
        c.strokeRect(14, 14, W - 28, H - 28);

        const line = (text, y, size, color, weight = 900) => {
            c.font = weight + ' ' + size + 'px Phudu, "Be Vietnam Pro", sans-serif';
            const wide = c.measureText(text).width;
            if (wide > W - 70) c.font = weight + ' ' + Math.floor(size * (W - 70) / wide) + 'px Phudu, "Be Vietnam Pro", sans-serif';
            c.textAlign = 'center'; c.textBaseline = 'alphabetic';
            c.lineJoin = 'round'; c.lineWidth = size / 7; c.strokeStyle = '#4a0208';
            c.strokeText(text, W / 2, y);
            c.fillStyle = color;
            c.fillText(text, W / 2, y);
        };
        if (!this.prize) {
            line(this.loi.cho, H - 90, 46, '#fff4d6');
            return;
        }
        const age = Math.max(0, now - this.prize.at), grow = Math.min(1, age / 420);
        const pop = 1 + 2.4 * Math.pow(grow - 1, 3) + 1.4 * Math.pow(grow - 1, 2);
        // Xu vàng rơi, vị trí tính từ số thứ tự nên khỏi phải nhớ từng đồng.
        for (let i = 0; i < 26; i++) {
            const y = (age * (.28 + (i % 5) * .05) + i * 137) % (H + 200) - 120;
            if (age < 250 || y > age * .9) continue;
            c.beginPath();
            c.ellipse((i * 211) % W, y, 13 * Math.abs(Math.cos(age / 180 + i)) + 2, 14, 0, 0, 7);
            c.fillStyle = i % 3 ? '#ffd263' : '#ff9dba';
            c.fill();
        }
        if (this.prize.caption) line(this.prize.caption, H - 215, 40, '#fff4d6', 700);
        line(this.prize.amount, H - 110, Math.max(1, 96 * pop), '#ffd84d');
        line('Lì xì May Mắn · Tết 2027', H - 46, 26, '#fff4d6', 700);
    },

    // Bắt đầu ghi, gọi ở cái chạm đầu tiên vào bao.
    start() {
        if (!this.cam || this.rec) return;
        const picture = this.canvas.captureStream(30);
        this.cam.getAudioTracks().forEach(track => picture.addTrack(track));
        const type = this.TYPES.find(t => MediaRecorder.isTypeSupported(t)), chunks = [];
        let rec;
        try {
            rec = new MediaRecorder(picture, { ...(type && { mimeType: type }), videoBitsPerSecond: 2500000 });
            rec.start(500);
        } catch {
            this.note.textContent = 'Máy này không ghi được video. Cứ ' + this.loi.van + ' như thường nha.';
            return;
        }
        this.rec = rec;
        rec.ondataavailable = event => { if (event.data.size) chunks.push(event.data); };
        rec.onstop = () => {
            const mime = (rec.mimeType || type || 'video/webm').split(';')[0];
            if (this.rec === rec) this.cancel(); // đã dọn từ trước (rời màn) thì chỉ còn việc đưa video ra
            if (chunks.length) this.sheet(new Blob(chunks, { type: mime }));
        };
        this.status.textContent = '● Đang quay';
        this.box.classList.add('quay-dang');
        this.button.disabled = true;
        this.timers.push(setTimeout(() => this.stop(), this.LIMIT));
    },
    // Số lộc vừa lộ ra.
    reveal(amount, caption) {
        if (!this.cam) return;
        this.start();
        if (!this.rec || this.prize) return;
        this.prize = { amount, caption, at: performance.now() };
        this.timers.push(setTimeout(() => this.stop(), this.TAIL));
    },
    stop() {
        if (this.rec && this.rec.state !== 'inactive') this.rec.stop();
    },

    // Tắt camera. Đoạn chưa thấy số lộc thì bỏ; đã thấy rồi (bấm chơi tiếp sớm) thì vẫn đưa video ra.
    cancel() {
        this.turn++;
        this.timers.forEach(clearTimeout); this.timers = [];
        cancelAnimationFrame(this.raf);
        const rec = this.rec, keep = Boolean(this.prize);
        this.rec = null; this.prize = null;
        if (rec && rec.state !== 'inactive') { if (!keep) rec.onstop = null; rec.stop(); }
        this.cam?.getTracks().forEach(track => track.stop());
        this.cam = null;
        this.box?.remove(); this.box = null;
        if (this.button) { this.button.disabled = false; this.button.textContent = this.loi.nut; this.note.textContent = ''; }
    },
    // Bỏ hẳn nút (màn không quay được, ví dụ xem lại kết quả cũ).
    clear(slot) {
        this.cancel();
        this.follow(null);
        this.button = null;
        slot?.replaceChildren();
    },

    sheet(blob) {
        const name = 'boc-li-xi.' + (blob.type.includes('mp4') ? 'mp4' : 'webm');
        const url = URL.createObjectURL(blob), file = new File([blob], name, { type: blob.type });
        const dialog = this.el('dialog', 'quay-xem');
        dialog.setAttribute('aria-label', 'Video lúc mở lộc của bạn');
        const video = this.el('video');
        video.src = url; video.controls = true; video.playsInline = true; video.loop = true; video.autoplay = true;
        const note = this.el('p', '', 'Video chỉ nằm trên máy bạn. Đóng mà chưa lưu là mất.');
        const save = this.el('a', 'btn btn-block', 'Lưu về máy');
        save.href = url; save.download = name;
        const shut = this.el('button', 'quay-bo', 'Đóng');
        shut.type = 'button';
        shut.onclick = () => dialog.close();
        const parts = [this.el('h2', '', 'Mặt lúc thấy lộc đây!'), video];
        if (navigator.canShare?.({ files: [file] })) {
            const send = this.el('button', 'btn btn-gold btn-lg btn-block', 'Gửi video');
            send.type = 'button';
            send.onclick = () => navigator.share({ files: [file] }).catch(error => {
                if (error.name !== 'AbortError') note.textContent = 'Chưa gửi thẳng được. Bấm "Lưu về máy" rồi gửi qua Zalo nha.';
            });
            parts.push(send);
        }
        parts.push(save, note, shut);
        dialog.append(...parts);
        dialog.onclose = () => { dialog.remove(); URL.revokeObjectURL(url); };
        document.body.append(dialog);
        dialog.showModal();
    }
};
window.addEventListener('pagehide', () => Quay.cancel());
document.addEventListener('visibilitychange', () => {
    // Chuyển app giữa chừng: giữ đoạn đã quay; chưa quay thì tắt camera.
    if (!document.hidden) return;
    if (Quay.rec && Quay.prize) Quay.stop();
    else if (Quay.cam) Quay.cancel();
});
