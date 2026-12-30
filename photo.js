// Tiệm ảnh Tết: ghép khuôn mặt vào trang phục và phông cảnh 3D, hoàn toàn trên máy của khách.
// Ảnh gốc, mặt đã tách và ảnh ghép chỉ tồn tại khi hộp thoại đang mở.
const Photo = (() => {
    const $ = name => document.getElementById('photo-' + name);
    const limit = (n, min, max) => Math.max(min, Math.min(n, max));
    const board = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
    const version = new URL(document.currentScript.src).search;
    const constrained = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    const MAX = 6, CROP = 512, UNIT = CROP / 5.6, FINE = constrained ? 1 : 2;
    const squads = [
        ['vest-xanh'], ['vest-xanh', 'nu-do'], ['vest-xanh', 'gai-do', 'nu-hong'], ['nam-lam', 'nu-do', 'trai-xanh', 'gai-do'],
        ['ong-gam', 'nu-hong', 'ba-tim', 'trai-vest', 'gai-do'], ['ong-gam', 'vest-xanh', 'ba-tim', 'nu-do', 'trai-xanh', 'gai-hong']
    ];
    const people = [], raw = {};
    let dialog, canvas, active, look, layers, raf, drag, worker, timeout, idle, busy, saving, revision = 0, serial = 0, wanted, allowed;
    let cancelDecode, cancelExport, cancelJob, downloadUrl, downloadTimer;

    // Trả bộ nhớ ngay. Trên điện thoại, chờ trình duyệt tự dọn có thể hết hạn mức canvas.
    function release(surface) { if (surface) surface.width = surface.height = 0; }
    function loose(head) { release(head?.sprite); release(head?.source); }
    function drop(person) { release(person.sprite); loose(person.head); person.sprite = person.head = person.key = null; }
    const newcomer = outfit => ({ outfit, head: null, hat: false, size: 100, tilt: 0, fx: 0, fy: 0, dx: 0, dy: 0, x: 540, y: 600, row: 0, scale: 100 });
    function status(text, wait = false) { $('status').textContent = text; $('status').classList.toggle('dang-cho', wait); }
    const words = () => ({ note: $('note').value.trim() || 'Xuân về đoàn viên, cả nhà bình an!', signature: $('signature').value.trim() });
    function schedule() {
        if (dialog.open && !raf) raf = requestAnimationFrame(() => {
            raf = 0;
            if (dialog.open && layers) PortraitArt.paint(canvas, layers, people, look, words(), drag && active, true);
        });
    }

    // --- Nạp hình theo cảnh và trang phục đang chọn ---
    async function refresh() {
        const ticket = wanted = {};
        // Trong lúc tải hình thì giữ ảnh cũ (nếu có) và báo đang dựng, không để một khoảng đỏ trống.
        canvas.parentElement.classList.add('dang-dung');
        PortraitArt.arrange(people);
        controls();
        try {
            const [back, front, ...kits] = await Promise.all([PortraitArt.image('canh-' + look.id), PortraitArt.image('canh-truoc'),
                ...people.map(PortraitArt.kit), document.fonts?.load('700 54px "Charm"', 'Tết đoàn viên').catch(() => null)]);
            if (ticket !== wanted || !dialog.open) return;
            layers = { back, front };
            people.forEach((person, i) => { person.art = kits[i]; person.key = null; });
            schedule();
            canvas.parentElement.classList.remove('dang-dung');
        } catch {
            if (ticket !== wanted || !dialog.open) return;
            canvas.parentElement.classList.remove('dang-dung');
            status('Chưa tải được hình trang trí. Kiểm tra mạng rồi chọn lại phông cảnh.');
        }
    }

    // --- Bộ xử lý AI trên máy ---
    function stopWorker() { clearTimeout(idle); worker?.terminate(); worker = null; }
    function ask(message, transfer) {
        clearTimeout(idle);
        return new Promise((resolve, reject) => {
            const end = (act, value) => { clearTimeout(timeout); if (cancelJob === stop) cancelJob = null; act(value); };
            const stop = () => end(reject, new Error('stop'));
            const fail = reason => { stopWorker(); end(reject, new Error(reason)); };
            const arm = seconds => { clearTimeout(timeout); timeout = setTimeout(() => fail('timeout'), seconds * 1000); };
            cancelJob = stop;
            worker ||= new Worker('cutout.worker.js' + version);
            worker.onmessage = ({ data }) => {
                if ('progress' in data) {
                    status(`Đang tải bộ xử lý AI về máy, ${data.progress}%. Chỉ tải một lần.`, true); arm(40); return;
                }
                if (data.error === 'unavailable') return fail('unavailable');
                idle = setTimeout(stopWorker, constrained ? 25000 : 60000);
                end(resolve, data);
            };
            worker.onerror = worker.onmessageerror = () => fail('unavailable');
            arm(40);
            worker.postMessage(message, transfer);
        });
    }
    // Xoay cho hai mắt nằm ngang, đưa cằm về một điểm cố định, rồi nhờ worker tách tóc, mặt và cổ.
    async function cut(source, face) {
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
        const angle = Math.atan2(face.eyeB[1] - face.eyeA[1], face.eyeB[0] - face.eyeA[0]);
        const unit = (far(face.top, face.chin) / 1.78 + far(face.left, face.right) / 1.44) / 2;
        const turn = ([x, y]) => {
            const a = x - face.chin[0], b = y - face.chin[1];
            return [(a * Math.cos(angle) + b * Math.sin(angle)) / unit, (-a * Math.sin(angle) + b * Math.cos(angle)) / unit];
        };
        const top = turn(face.top), cheeks = mid(turn(face.left), turn(face.right));
        // Tâm ngang nằm giữa cằm và hai má để đầu quay nhẹ vẫn đứng đúng trên cổ.
        const shift = cheeks[0] * .85;
        const place = { chinX: CROP / 2, chinY: CROP * .69, unit: UNIT };
        const draw = scale => {
            const target = board(CROP * scale, CROP * scale), c = target.getContext('2d', { willReadFrequently: true });
            c.imageSmoothingQuality = 'high';
            c.scale(scale, scale); c.translate(place.chinX, place.chinY); c.scale(UNIT / unit, UNIT / unit);
            c.translate(-shift * unit, 0); c.rotate(-angle); c.translate(-face.chin[0], -face.chin[1]);
            c.drawImage(source, 0, 0);
            return target;
        };
        const small = draw(1), picture = small.getContext('2d').getImageData(0, 0, CROP, CROP);
        const colors = new Uint8ClampedArray(picture.data);
        release(small);
        const data = await ask({ kind: 'head', picture, place }, [picture.data.buffer]);
        if (!data.alpha) return null;
        const sum = [0, 0, 0, 0], left = [0, 0, 0, 0], right = [0, 0, 0, 0];
        for (let i = 0; i < data.skin.length; i++) {
            const y = Math.floor(i / CROP), x = i % CROP;
            const add = (into, w) => { into[0] += colors[i * 4] * w; into[1] += colors[i * 4 + 1] * w; into[2] += colors[i * 4 + 2] * w; into[3] += w; };
            if (data.skin[i] > 128) add(sum, 1);
            // Màu cổ thật đo riêng nửa trái và nửa phải, để phần cổ vẽ thêm cùng bên sáng, bên tối.
            if (data.throat[i] > 160 && x < place.chinX - UNIT * .12) add(left, 1);
            if (data.throat[i] > 160 && x > place.chinX + UNIT * .12) add(right, 1);
        }
        if (sum[3] < 400) return null;
        const mean = list => list.slice(0, 3).map(v => v / list[3]);
        // Kéo ảnh quá tối hoặc quá sáng về gần ánh sáng của trang phục, giữ nguyên nước da tương đối.
        const skin = mean(sum), bright = skin[0] * .3 + skin[1] * .59 + skin[2] * .11;
        const gain = limit((174 / bright) ** .78, .86, 1.9), warm = [gain * 1.015, gain, gain * .965];
        const head = draw(FINE), hc = head.getContext('2d', { willReadFrequently: true });
        const pixels = hc.getImageData(0, 0, head.width, head.height), d = pixels.data;
        for (let i = 0; i < d.length; i += 4) { d[i] *= warm[0]; d[i + 1] *= warm[1]; d[i + 2] *= warm[2]; }
        hc.putImageData(pixels, 0, 0);
        const mask = board(CROP, CROP), mc = mask.getContext('2d'), alpha = mc.createImageData(CROP, CROP);
        for (let i = 0; i < data.alpha.length; i++) alpha.data[i * 4 + 3] = data.alpha[i];
        mc.putImageData(alpha, 0, 0);
        hc.setTransform(1, 0, 0, 1, 0, 0); hc.globalCompositeOperation = 'destination-in'; hc.imageSmoothingQuality = 'high';
        hc.drawImage(mask, 0, 0, head.width, head.height);
        release(mask);
        // Bề ngang đầu đo trên dải trán để khăn đóng và mấn vừa vặn.
        const line = Math.round(place.chinY + (top[1] + .12) * UNIT); let a = CROP, b = 0;
        for (let x = 0; x < CROP; x++) if (data.alpha[line * CROP + x] > 128) { a = Math.min(a, x); b = Math.max(b, x); }
        const wide = b > a ? (b - a) / UNIT : 1.7;
        const lit = color => color.map((v, i) => Math.min(255, v * warm[i]));
        return {
            id: ++serial, sprite: head, unit: UNIT * FINE, chinX: place.chinX * FINE, chinY: place.chinY * FINE,
            skin: lit(skin), neck: [left, right].map(side => lit(side[3] > 120 ? mean(side) : skin.map((v, i) => v * [.8, .72, .68][i]))),
            span: limit(wide, 1.45, 2), midX: b > a ? ((a + b) / 2 - place.chinX) / UNIT : 0, brow: -top[1] - .1
        };
    }
    // Khi máy không chạy được AI: khung bầu dục, các thanh chỉnh sẽ phóng và dời ảnh bên trong khung.
    function oval(source) {
        const head = { id: 0, source, sprite: board(CROP, CROP), unit: UNIT, chinX: CROP / 2, chinY: CROP * .69,
            skin: [214, 164, 134], neck: [[180, 128, 100], [180, 128, 100]], span: 1.6, midX: 0, brow: 1.6 };
        frame({ head, size: 100, fx: 0, fy: 0, tilt: 0 });
        return head;
    }
    function frame({ head, size, fx, fy }) {
        const { source, sprite, chinX, chinY } = head, c = sprite.getContext('2d'), h = UNIT * 2.3, w = UNIT * 1.62;
        const side = Math.min(source.width, source.height * .8), k = h / side * (size / 100) ** 5;
        c.clearRect(0, 0, CROP, CROP);
        c.save(); c.beginPath(); c.ellipse(chinX, chinY - h / 2, w / 2, h / 2, 0, 0, Math.PI * 2); c.clip();
        c.translate(chinX + fx * 2.2 * size / 100 * UNIT, chinY - h / 2 + fy * 3.4 * size / 100 * UNIT); c.scale(k, k);
        c.drawImage(source, -source.width / 2, -Math.min(source.height, side * 1.15) / 2);
        c.restore();
        head.id = ++serial;
    }
    function checkDimensions(w, h) {
        if (!w || !h || w*h > 50000000 || Math.max(w/h,h/w) > 8) throw new Error('size');
    }
    // Read the dimensions of common phone images before allocating the decoded
    // pixels. Large JPEGs may have EXIF blocks before their frame header.
    async function dimensions(file) {
        const bytes = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
        if (bytes.byteLength < 24) throw new Error('file');
        if (bytes.getUint32(0) === 0x89504e47) return [bytes.getUint32(16), bytes.getUint32(20)];
        if (bytes.getUint32(0) === 0x52494646 && bytes.getUint32(8) === 0x57454250 && bytes.byteLength >= 30) {
            const format = bytes.getUint32(12);
            if (format === 0x56503858) return [1+(bytes.getUint32(24,true)&0xffffff), 1+(bytes.getUint32(26,true)>>>8)];
            if (format === 0x56503820) return [bytes.getUint16(26,true)&0x3fff,bytes.getUint16(28,true)&0x3fff];
            if (format === 0x5650384c) {
                const size = bytes.getUint32(21, true);
                return [1+(size&0x3fff), 1+((size>>>14)&0x3fff)];
            }
        }
        if (bytes.getUint16(0) !== 0xffd8) throw new Error('file');
        let i = 2;
        while (i + 8 < bytes.byteLength && bytes.getUint8(i) === 0xff) {
            const marker = bytes.getUint8(i+1);
            if (marker === 0xff) { i++; continue; }
            if (marker >= 0xc0 && marker <= 0xcf && ![0xc4,0xc8,0xcc].includes(marker)) {
                return [bytes.getUint16(i+7),bytes.getUint16(i+5)];
            }
            const length = bytes.getUint16(i+2);
            if (marker === 0xda || length < 2) break;
            i += 2 + length;
        }
        return null;
    }
    async function decode(file) {
        const epoch = revision;
        let image, url;
        const clearSource = () => {
            if (image?.close) image.close(); else image?.removeAttribute('src');
            if (url) URL.revokeObjectURL(url);
            image = url = null;
            if (cancelDecode === clearSource) cancelDecode = null;
        };
        cancelDecode = clearSource;
        timeout = setTimeout(() => { if (epoch === revision) { cancel(); controls(); status('Đọc ảnh quá lâu. Hãy chọn ảnh nhỏ hơn.'); } }, 15000);
        try {
            const size = await dimensions(file), edge = constrained ? 1400 : 2000;
            if (epoch !== revision) return null;
            if (size) {
                checkDimensions(...size);
                if (window.createImageBitmap && Math.max(...size) > edge) {
                    const side = size[0] > size[1] ? 'resizeWidth' : 'resizeHeight';
                    try { image = await createImageBitmap(file, { [side]: edge, resizeQuality: 'high' }); }
                    catch { /* Trình duyệt cũ đọc bằng thẻ ảnh ở dưới. */ }
                }
            }
            if (epoch !== revision) return null;
            if (!image) {
                image = new Image(); image.src = url = URL.createObjectURL(file);
                await image.decode();
            }
            if (epoch !== revision || !dialog.open) return null;
            const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
            checkDimensions(w, h);
            const scale = Math.min(1, edge / Math.max(w, h)), source = board(Math.round(w * scale), Math.round(h * scale));
            source.getContext('2d').drawImage(image, 0, 0, source.width, source.height);
            return source;
        } finally { if (epoch === revision) clearTimeout(timeout); clearSource(); }
    }
    // Mặt đầu tiên vào người đang chọn, các mặt còn lại vào chỗ trống kế tiếp.
    function seat(head) {
        let person = active && !active.head ? active : people.find(p => !p.head);
        if (!person && people.length < MAX) { person = newcomer(squads[5].find(id => !people.some(p => p.outfit === id)) || 'nu-do'); people.push(person); }
        if (!person) return false;
        person.head = head; person.size = 100; person.tilt = person.fx = person.fy = 0;
        active = person;
        return true;
    }
    async function add(files, swap) {
        files = [...files].slice(0, MAX);
        if (!files.length || !dialog.open || busy || saving) return;
        if (files.some(file => !/^image\/(png|jpeg|webp)$/.test(file.type) || !file.size || file.size > 16 * 1024 * 1024)) {
            status('Hãy dùng ảnh JPG, PNG hoặc WebP dưới 16 MB.'); return;
        }
        if (navigator.connection?.saveData && !worker && !allowed) {
            allowed = true; status('Máy đang bật tiết kiệm dữ liệu. Ghép mặt cần tải khoảng 22 MB một lần. Chọn ảnh lại nếu bạn đồng ý tải.'); return;
        }
        const epoch = ++revision;
        let placed = 0, left = 0, missing = 0, source;
        busy = true;
        if (swap && active) { loose(active.head); active.head = null; }
        controls();
        try {
            for (const file of files) {
                status('Đang đọc ảnh…', true);
                source = await decode(file);
                if (epoch !== revision || !source) return;
                let faces = null;
                try {
                    status('Đang tìm khuôn mặt…', true);
                    const picture = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, source.width, source.height);
                    faces = (await ask({ kind: 'faces', picture }, [picture.data.buffer])).faces;
                } catch (error) { if (epoch !== revision || error.message === 'stop') return; }
                if (epoch !== revision) return;
                if (!faces) {
                    const head = oval(source);
                    if (seat(head)) { placed++; source = null; }
                    raw.manual = true;
                } else {
                    if (!faces.length) missing++;
                    for (const [i, face] of (swap ? faces.slice(0, 1) : faces).entries()) {
                        if (people.every(p => p.head) && people.length >= MAX) { left++; continue; }
                        status(faces.length > 1 ? `Đang mặc đồ Tết cho người ${i + 1}/${faces.length}…` : 'Đang mặc đồ Tết…', true);
                        const head = await cut(source, face).catch(() => null);
                        if (epoch !== revision) { release(head?.sprite); return; }
                        if (head && seat(head)) placed++; else missing++;
                        await refresh();
                    }
                }
                release(source); source = null;
            }
            tab('mat');
            status(raw.manual ? 'Máy chưa chạy được phần tìm mặt. Kéo các thanh bên dưới để đưa mặt vào khung bầu dục.' :
                !placed ? 'Chưa thấy khuôn mặt nào đủ rõ. Thử ảnh nhìn thẳng, đủ sáng, không che mặt.' :
                left ? `Đã đủ ${MAX} người. Còn ${left} khuôn mặt chưa có chỗ.` :
                missing ? `Đã ghép ${placed} khuôn mặt. Có ảnh chưa thấy mặt rõ.` :
                people.some(p => !p.head) ? `Đã ghép ${placed} khuôn mặt. Còn chỗ của Dê đóng thế, thêm ảnh để đổi vai.` : 'Cả nhà đã lên đồ! Kéo từng người trên ảnh để xếp chỗ.');
        } catch (error) {
            if (epoch !== revision) return;
            status(error.message === 'size' ? 'Hãy dùng ảnh tối đa 50 megapixel, tỉ lệ không quá 8:1.' : 'Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG khác.');
        } finally {
            release(source);
            if (epoch === revision) { busy = false; raw.manual = false; refresh(); }
        }
    }
    function cancel() {
        revision++; clearTimeout(timeout);
        cancelDecode?.(); cancelJob?.(); stopWorker();
        busy = false;
    }

    // --- Lưu và chia sẻ ---
    function revokeDownload() {
        clearTimeout(downloadTimer);
        if (downloadUrl) URL.revokeObjectURL(downloadUrl);
        downloadUrl = null;
    }
    function encode(target) {
        return new Promise(resolve => {
            const finish = blob => { clearTimeout(timer); if (cancelExport === finish) cancelExport = null; resolve(blob); };
            cancelExport = finish;
            const timer = setTimeout(finish, 15000);
            try { target.toBlob(finish, 'image/png'); } catch { finish(); }
        });
    }
    async function save(share) {
        if (saving || busy || !dialog.open || !layers) return;
        const epoch = revision, copies = people.map(person => ({ ...person, sprite: null, key: null }));
        let target;
        saving = true; controls();
        try {
            target = board(PortraitArt.WIDTH, PortraitArt.HEIGHT);
            PortraitArt.paint(target, layers, copies, look, words());
            const blob = await encode(target);
            if (epoch !== revision || !dialog.open) return;
            if (!blob) throw new Error('encode');
            const file = new File([blob], 'anh-tet-doan-vien.png', { type: 'image/png' });
            if (share && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: 'Ảnh Tết đoàn viên' });
            else {
                revokeDownload();
                downloadUrl = URL.createObjectURL(blob);
                Object.assign(document.createElement('a'), { download: file.name, href: downloadUrl }).click();
                downloadTimer = setTimeout(revokeDownload, 30000);
                status('Đã lưu ảnh 1080 × 1350. Gửi vào nhóm gia đình thôi!');
            }
        } catch (error) {
            if (epoch === revision && error.name !== 'AbortError') status('Chưa thể lưu ảnh. Thử lại bằng nút Tải ảnh.');
        } finally {
            release(target); copies.forEach(person => release(person.sprite));
            saving = false; if (dialog.open) controls();
        }
    }

    // --- Bảng điều khiển ---
    function tab(name) {
        dialog.querySelectorAll('[data-photo-tab]').forEach(b => {
            const on = b.dataset.photoTab === name;
            b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
            $('tab-' + b.dataset.photoTab).hidden = !on;
        });
    }
    function tile(box, items, current, src, choose) {
        while (box.childElementCount > items.length) box.lastElementChild.remove();
        items.forEach((item, i) => {
            let b = box.children[i];
            if (!b) {
                b = document.createElement('button'); b.type = 'button';
                const img = new Image(); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
                b.append(img, document.createElement('span')); box.append(b);
            }
            const path = src(item);
            if (b.firstChild.getAttribute('src') !== path) b.firstChild.src = path;
            b.lastChild.textContent = item.name; b.setAttribute('aria-pressed', String(item.id === current)); b.onclick = () => choose(item);
        });
    }
    function chips() {
        const box = $('layers');
        while (box.childElementCount > people.length) box.lastElementChild.remove();
        people.forEach((person, i) => {
            const b = box.children[i] || document.createElement('button');
            b.type = 'button'; b.setAttribute('aria-pressed', String(person === active));
            b.setAttribute('aria-label', `Người ${i + 1}, ${PortraitArt.outfit(person.outfit).name}${person.head ? '' : ', chưa có ảnh mặt'}`);
            const id = person.head ? 'm' + person.head.id : 'de';
            if (b.dataset.mat !== id) {
                b.dataset.mat = id;
                const face = board(96, 96), c = face.getContext('2d');
                if (person.head) {
                    const { sprite, unit, chinX, chinY } = person.head, s = unit * 2.7;
                    c.drawImage(sprite, chinX - s / 2, chinY - s * .93, s, s, 0, 0, 96, 96);
                } else PortraitArt.image('de').then(img => c.drawImage(img, 4, 6, 88, 88 * img.height / img.width)).catch(() => {});
                b.replaceChildren(face, document.createElement('b'));
            }
            b.lastChild.textContent = i + 1; b.lastChild.hidden = people.length < 2;
            b.onclick = () => { active = person; controls(); };
            if (!b.parentNode) box.append(b);
        });
        box.hidden = false;
    }
    function controls() {
        chips();
        $('cancel').hidden = !busy;
        $('add').disabled = $('input').disabled = !!busy || !!saving;
        $('download').disabled = $('share').disabled = !!busy || !!saving;
        const item = active && PortraitArt.outfit(active.outfit);
        tile($('scenes'), PortraitArt.scenes, look.id, s => PortraitArt.thumb('canh-' + s.id), s => { look = s; refresh(); });
        const group = raw.group || item?.group || 'nu';
        dialog.querySelectorAll('[data-photo-group]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.photoGroup === group)));
        tile($('outfits'), PortraitArt.outfits.filter(o => o.group === group), active?.outfit, o => PortraitArt.thumb(o.id), o => {
            if (!active) return;
            active.outfit = o.id; if (!o.hat) active.hat = false; raw.group = null; refresh();
        });
        $('hat-row').hidden = !item?.hat || !active.head;
        $('hat').checked = !!active?.hat;
        $('hat-name').textContent = item?.hat?.startsWith('dong') ? 'Đội khăn đóng' : 'Đội mấn';
        $('count').value = String(people.length);
        $('more').disabled = people.length >= MAX || !!busy; $('less').disabled = people.length <= 1 || !!busy;
        $('face-tools').hidden = !active?.head; $('face-empty').hidden = !!active?.head;
        if (active?.head) for (const [key, name] of [['size', 'size'], ['tilt', 'tilt'], ['fx', 'side'], ['fy', 'lift']]) {
            $(name).value = key[0] === 'f' ? Math.round(active[key] * 100) * (key === 'fy' ? -1 : 1) : active[key];
        }
        schedule();
    }
    function squad(n) {
        cancel(); drag = null;
        const heads = people.filter(p => p.head).map(p => p.head);
        people.forEach(p => { release(p.sprite); p.head = null; });
        people.length = 0;
        squads[n - 1].forEach(id => people.push(newcomer(id)));
        heads.forEach((head, i) => { if (people[i]) people[i].head = head; else loose(head); });
        active = people.find(p => !p.head) || people[0]; raw.group = null;
        refresh();
    }
    function shuffle() {
        const pick = list => list[Math.floor(Math.random() * list.length)], used = new Set();
        look = pick(PortraitArt.scenes.filter(s => s !== look));
        for (const person of people) {
            const { group } = PortraitArt.outfit(person.outfit);
            let choices = PortraitArt.outfits.filter(o => o.group === group && !used.has(o.id));
            if (!choices.length) choices = PortraitArt.outfits.filter(o => o.group === group);
            const next = pick(choices); used.add(next.id);
            person.outfit = next.id; person.hat = !!next.hat && !!person.head && Math.random() < .4;
        }
        raw.group = null; refresh();
    }
    function clearEditor() {
        cancel(); cancelExport?.(); revokeDownload();
        cancelAnimationFrame(raf); raf = 0; saving = false; wanted = null;
        people.forEach(drop); people.length = 0;
        active = drag = layers = null; raw.group = null;
        $('layers').replaceChildren();
        $('note').value = $('signature').value = $('input').value = '';
        canvas.width = canvas.width;
        canvas.parentElement.classList.remove('dang-dung');
    }
    const point = e => {
        const box = canvas.getBoundingClientRect(), k = PortraitArt.WIDTH / box.width;
        return [(e.clientX - box.left) * k, (e.clientY - box.top) * k];
    };
    function init() {
        dialog = $('dialog'); canvas = $('canvas');
        canvas.width = constrained ? 648 : 864; canvas.height = canvas.width * 1.25;
        document.getElementById('open-photo').onclick = () => open();
        let swap = false;
        $('add').onclick = () => { swap = false; $('input').multiple = true; $('input').click(); };
        $('swap').onclick = () => { swap = true; $('input').multiple = false; $('input').click(); };
        $('input').onchange = e => { const files = [...e.target.files]; e.target.value = ''; add(files, swap); };
        $('cancel').onclick = () => { cancel(); refresh(); status('Đã dừng. Bạn có thể thêm ảnh lại bất cứ lúc nào.'); };
        $('remove').onclick = () => { if (!active) return; loose(active.head); active.head = null; active.hat = false; refresh(); status('Đã bỏ khuôn mặt này. Dê vào đóng thế.'); };
        $('more').onclick = () => { people.push(newcomer(squads[5].find(id => !people.some(p => p.outfit === id)) || 'nu-ngoc')); active = people.at(-1); raw.group = null; refresh(); };
        $('less').onclick = () => {
            const gone = people.findLast ? people.findLast(p => !p.head) || people.at(-1) : people.at(-1);
            drop(gone); people.splice(people.indexOf(gone), 1); if (!people.includes(active)) active = people[0]; refresh();
        };
        $('shuffle').onclick = shuffle;
        $('hat').onchange = e => { active.hat = e.target.checked; refresh(); };
        $('reset').onclick = () => { if (!active) return; Object.assign(active, { size: 100, tilt: 0, fx: 0, fy: 0, dx: 0, dy: 0 }); if (active.head?.source) frame(active); controls(); };
        for (const [name, key, k] of [['size', 'size', 1], ['tilt', 'tilt', 1], ['side', 'fx', .01], ['lift', 'fy', -.01]]) {
            $(name).oninput = e => { if (active) { active[key] = Number(e.target.value) * k; if (active.head?.source) frame(active); schedule(); } };
        }
        dialog.querySelectorAll('[data-photo-group]').forEach(b => { b.onclick = () => { raw.group = b.dataset.photoGroup; controls(); }; });
        const tabs = [...dialog.querySelectorAll('[data-photo-tab]')];
        tabs.forEach((b, i) => {
            b.onclick = () => tab(b.dataset.photoTab);
            b.onkeydown = e => {
                const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? tabs.length - 1 : 0)) % tabs.length];
                if (next !== b) { e.preventDefault(); tab(next.dataset.photoTab); next.focus(); }
            };
        });
        $('note').oninput = $('signature').oninput = schedule;
        $('close').onclick = () => dialog.close();
        // Nút lùi hay Esc khi đã ghép ảnh thì hỏi lại, lỡ tay là mất công chọn từng tấm.
        dialog.oncancel = event => {
            if (!people.some(p => p.head)) return; // chưa ghép mặt nào thì đóng luôn
            event.preventDefault();
            App.ask('Ảnh đang ghép sẽ mất luôn. Đóng tiệm ảnh hả?', 'Đóng').then(ok => { if (ok) dialog.close(); });
        };
        dialog.onclose = () => { if (!dialog.open) clearEditor(); };
        window.addEventListener('pagehide', () => { if (dialog.open) dialog.close(); clearEditor(); });
        for (const type of ['dragover', 'drop']) dialog.addEventListener(type, e => {
            if (![...e.dataTransfer.types].includes('Files')) return;
            e.preventDefault(); if (type === 'drop') add(e.dataTransfer.files);
        });
        // Kéo để xếp chỗ. Vuốt dọc ở chỗ trống vẫn cuộn trang.
        canvas.addEventListener('touchstart', e => {
            const [x, y] = point(e.touches[0]);
            if (e.touches.length === 1 && PortraitArt.hit(people, x, y) === active) e.preventDefault();
        }, { passive: false });
        canvas.onpointerdown = e => {
            if (!e.isPrimary) return;
            const [x, y] = point(e), person = PortraitArt.hit(people, x, y);
            if (!person) return;
            const same = person === active;
            active = person; raw.group = null;
            if (same || e.pointerType === 'mouse') { canvas.setPointerCapture(e.pointerId); drag = { x, y, dx: person.dx, dy: person.dy }; }
            controls();
        };
        canvas.onpointermove = e => {
            const [x, y] = point(e);
            if (!drag) { if (e.pointerType === 'mouse') canvas.style.cursor = PortraitArt.hit(people, x, y) ? 'grab' : ''; return; }
            if (!e.isPrimary) return;
            active.dx = limit(drag.dx + x - drag.x, -620, 620); active.dy = limit(drag.dy + y - drag.y, -260, 420); schedule();
        };
        canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { if (drag) { drag = null; schedule(); } };
        canvas.onkeydown = e => {
            if (!active || !e.key.startsWith('Arrow')) return;
            e.preventDefault();
            const amount = e.shiftKey ? 45 : 12;
            active.dx = limit(active.dx + (e.key === 'ArrowRight' ? amount : e.key === 'ArrowLeft' ? -amount : 0), -620, 620);
            active.dy = limit(active.dy + (e.key === 'ArrowDown' ? amount : e.key === 'ArrowUp' ? -amount : 0), -260, 420);
            schedule();
        };
        $('download').onclick = () => save(false);
        $('share').onclick = () => save(true);
        $('share').hidden = !navigator.share || !navigator.canShare;
    }
    function open(note = '') {
        if (dialog.open) return;
        // Sự kiện đóng đến trễ, nên dọn lại nếu mở ngay trong cùng một nhịp.
        if (layers || busy || people.length) clearEditor();
        look = PortraitArt.scenes[0];
        dialog.showModal(); dialog.scrollTop = 0;
        $('note').value = note || 'Xuân về đoàn viên, cả nhà bình an!';
        $('signature').value = '';
        tab('canh');
        status('Dê đang đóng thế cả nhà. Chọn ảnh riêng hay ảnh chụp chung đều được, miễn mặt rõ và không bị tay che.');
        squad(4);
    }
    return { init, open };
})();
