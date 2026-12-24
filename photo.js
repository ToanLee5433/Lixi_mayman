// Private editor. Bitmaps and generated masks exist only while the dialog is open.
const Photo = (() => {
    const $ = name => document.getElementById('photo-' + name);
    const limit = (n, min, max) => Math.max(min, Math.min(n, max));
    const board = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
    const version = new URL(document.currentScript.src).search;
    const constrained = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    const list = [];
    let dialog, canvas, active, theme, raf, drag, worker, timeout, idle, loading, saving, revision = 0;
    let cancelDecode, cancelExport, downloadUrl, downloadTimer;
    let background, foreground;

    // Reset the backing store immediately. On mobile, waiting for GC between
    // imports can exhaust the browser's canvas memory limit.
    function release(surface) {
        if (surface) surface.width = surface.height = 0;
    }
    function dispose(layer) {
        release(layer.original);
        release(layer.subject);
        layer.original = layer.subject = null;
    }
    function updateArt() {
        background ||= board(canvas.width, canvas.height);
        foreground ||= board(canvas.width, canvas.height);
        for (const [layer, paint] of [[background,PortraitArt.back],[foreground,PortraitArt.front]]) {
            const c = layer.getContext('2d');
            c.setTransform(canvas.width/1080, 0, 0, canvas.height/1350, 0, 0);
            c.clearRect(0,0,1080,1350);
            paint(c,theme);
        }
        dialog.querySelectorAll('[data-frame]').forEach(b => b.setAttribute('aria-pressed', String(theme === b.dataset.frame)));
        schedule();
    }
    function caption(c) {
        const dark = theme === 'peach';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        const title = (text, y, size, max) => {
            c.font = '400 ' + size + 'px "Dela Gothic One",sans-serif';
            c.lineWidth = size * .24; c.lineJoin = 'round'; c.strokeStyle = '#2a1410'; c.strokeText(text, 540, y, max);
            c.fillStyle = '#fffaf0'; c.fillText(text, 540, y, max);
        };
        title('Xuân đoàn viên',178,88,860);
        c.fillStyle = dark ? '#2a1410' : '#fffaf0';
        const note = $('note').value.trim() || 'Tết bình an, nhà đầy ắp tiếng cười!';
        const signature = $('signature').value.trim();
        const lines = [];
        c.font = '600 42px "Be Vietnam Pro",sans-serif';
        for (const paragraph of note.split(/\n+/)) {
            let current = '';
            for (const word of paragraph.split(/\s+/)) {
                const next = (current + ' ' + word).trim();
                if (current && lines.length < 3 && c.measureText(next).width > 810) {
                    lines.push(current); current = word;
                } else current = next;
            }
            if (lines.length >= 4) lines[3] += ' ' + current;
            else lines.push(current);
        }
        const step = Math.min(57, (signature ? 122 : 157) / lines.length);
        c.font = '600 ' + Math.floor(step*.79) + 'px "Be Vietnam Pro",sans-serif';
        lines.forEach((line,i) => c.fillText(line,540,(signature ? 1181 : 1212) + (i - (lines.length-1)/2)*step,802));
        if (signature) {
            c.fillStyle = dark ? '#9c1016' : '#ffc629';
            c.font = '400 35px "Dela Gothic One",sans-serif';
            c.fillText(signature,540,1277,792);
        }
    }
    function place(layer, i) {
        const n = list.length;
        const picture = layer.cut && layer.subject || layer.original;
        const box = layer.cut && layer.subject ? layer.box : [0,0,picture.width,picture.height];
        const [sx,sy,w,h] = box;
        const zoom = layer.zoom / 100;
        const scale = Math.min((n===1 ? 1000 : n===2 ? 605 : 430)/w, (n===1 ? 905 : n===2 ? 790 : 705)/h);
        const width = w*scale*zoom, height = h*scale*zoom;
        const x = 540 + (i-(n-1)/2)*(n===2 ? 428 : 300) + layer.dx;
        const y = (n===1 ? 712 : 765) + layer.dy;
        return { picture,sx,sy,w,h, dx:x-width/2,dy:y-height/2,width,height };
    }
    function render(target = canvas, final = false) {
        const c = target.getContext('2d');
        c.setTransform(1,0,0,1,0,0);
        c.clearRect(0,0,target.width,target.height);
        c.scale(target.width / 1080,target.height / 1350);
        if (final) PortraitArt.back(c,theme);
        else c.drawImage(background,0,0,1080,1350);
        c.save(); c.beginPath(); c.rect(23,236,1034,952); c.clip();
        list.forEach((layer,i) => {
            const {picture,sx,sy,w,h,dx,dy,width,height} = place(layer,i);
            c.save();
            if (picture === layer.original) {
                c.beginPath();
                if (c.roundRect) c.roundRect(dx,dy,width,height,36);
                else c.rect(dx,dy,width,height);
                c.lineWidth = 15; c.strokeStyle = '#ffdc92'; c.stroke(); c.clip();
            }
            c.drawImage(picture,sx,sy,w,h,dx,dy,width,height);
            c.restore();
        });
        c.restore();
        if (final) PortraitArt.front(c,theme);
        else c.drawImage(foreground,0,0,1080,1350);
        caption(c);
    }
    function schedule() {
        if (dialog.open && !raf) raf = requestAnimationFrame(() => {
            raf = 0;
            if (dialog.open) render();
        });
    }
    function controls() {
        const cutting = loading === 'cut';
        $('cancel').hidden = !loading;
        $('cancel').textContent = cutting ? 'Dùng ảnh gốc' : 'Dừng đọc ảnh';
        $('pick').hidden = !!list.length || !!loading;
        $('adjust').hidden = !active;
        $('add').hidden = list.length === 3 || !list.length;
        $('add').disabled = !!loading || !!saving;
        $('download').disabled = $('share').disabled = !!loading || !!saving;
        $('remove').disabled = loading === 'decode' || !!saving;
        canvas.classList.toggle('movable', !!active);
        const buttons = $('layers');
        while (buttons.childElementCount > list.length) buttons.lastElementChild.remove();
        list.forEach((_, i) => {
            const btn = buttons.children[i] || document.createElement('button');
            btn.textContent = 'Ảnh ' + (i+1);
            btn.disabled = !!loading;
            btn.setAttribute('aria-pressed', String(list[i] === active));
            btn.onclick = () => {
                active = list[i]; drag = null;
                status(active.cut ? 'Đang dùng ảnh đã tách nền.' : 'Đang dùng ảnh gốc.');
                controls();
            };
            if (!btn.parentNode) buttons.append(btn);
        });
        if (active) {
            $('size').value = active.zoom;
            $('scale').textContent = active.zoom + '%';
            $('cut').checked = active.cut || cutting;
            $('cut').disabled = loading === 'decode' || !!saving;
        }
        schedule();
    }
    function reset() {
        if (!active) return;
        Object.assign(active,{zoom:100,dx:0,dy:0});
        controls();
    }
    function stopWorker() {
        clearTimeout(idle);
        worker?.terminate();
        worker = null;
    }
    function cancel() {
        revision++;
        clearTimeout(timeout);
        cancelDecode?.();
        stopWorker();
        loading = null;
    }
    function status(msg) { $('status').textContent = msg; }
    function maskLayer(layer, {alpha, width, height}) {
        if (!width || !height || width > 640 || height > 640 || alpha.length !== width * height) throw new Error('mask');
        const mask = board(width,height), ctx = mask.getContext('2d');
        const img = ctx.createImageData(width,height);
        let left=width,right=0,top=height,bottom=0;
        for (let i=0; i<alpha.length; i++) {
            img.data[i*4+3] = alpha[i];
            if (alpha[i] < 35) continue;
            const x = i%width, y = Math.floor(i/width);
            left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        }
        if (right < left || bottom < top) throw new Error('empty mask');
        ctx.putImageData(img,0,0);
        const original = layer.original;
        const output = board(original.width,original.height), c = output.getContext('2d');
        try {
            c.drawImage(original,0,0);
            c.globalCompositeOperation = 'destination-in';
            c.drawImage(mask,0,0,output.width,output.height);
        } catch (error) {
            release(output);
            throw error;
        } finally { release(mask); }
        const u = output.width/width, v = output.height/height;
        layer.box = [left*u,top*v,(right-left+1)*u,(bottom-top+1)*v];
        layer.subject = output; layer.cut = true;
    }
    function separate(layer) {
        if (!worker && navigator.onLine === false) {
            status('Đang ngoại tuyến. Bạn có thể lưu ảnh gốc hoặc bật lại Tách nền AI khi có mạng.');
            controls();
            return;
        }
        const epoch = ++revision;
        clearTimeout(idle);
        loading = 'cut';
        controls();
        status(worker ? 'Đang tách nền trên máy…' : 'Đang tách nền trên máy… Lần đầu cần tải bộ xử lý AI khoảng 14 MB.');
        const finish = data => {
            if (epoch !== revision || loading !== 'cut') return;
            clearTimeout(timeout);
            loading = null;
            if (data.alpha || data.error === 'subject') {
                worker.onmessage = worker.onmessageerror = worker.onerror = null;
                idle = setTimeout(stopWorker, constrained ? 25000 : 60000);
            } else stopWorker();
            if (data.alpha) {
                try {
                    maskLayer(layer,data);
                    status(list.length === 3 ? 'Đã tách nền. Chọn từng ảnh để căn lại vị trí.' :
                        'Đã tách nền. Kéo ảnh để căn vị trí hoặc thêm người thân.');
                } catch { stopWorker(); status('Chưa đủ bộ nhớ để tách nền. Đã giữ ảnh gốc.'); }
            } else if (data.error === 'subject') status('Chưa nhận ra người. Thử ảnh rõ mặt hơn hoặc giữ nguyên ảnh gốc.');
            else if (data.error === 'timeout') status('Tách nền quá lâu. Đã giữ ảnh gốc. Bạn có thể bật lại Tách nền AI.');
            else status('Chưa tách được nền. Bạn có thể dùng ảnh gốc hoặc bật lại Tách nền AI.');
            controls();
        };
        let small;
        try {
            const original = layer.original, scale = Math.min(1,640/Math.max(original.width,original.height));
            small = board(Math.round(original.width*scale),Math.round(original.height*scale));
            const c = small.getContext('2d');
            c.drawImage(original,0,0,small.width,small.height);
            const picture = c.getImageData(0,0,small.width,small.height);
            worker ||= new Worker('cutout.worker.js' + version);
            worker.onmessage = ({data}) => finish(data);
            worker.onerror = worker.onmessageerror = () => finish({});
            timeout = setTimeout(() => finish({error:'timeout'}),30000);
            worker.postMessage(picture,[picture.data.buffer]);
        } catch { finish({}); }
        finally { release(small); }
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
    async function add(file) {
        if (!file || !dialog.open || loading || saving || list.length >= 3) return;
        if (!/^image\/(png|jpeg|webp)$/.test(file.type) || !file.size || file.size > 16*1024*1024) {
            status('Hãy dùng ảnh JPG, PNG hoặc WebP dưới 16 MB.'); return;
        }
        const epoch = ++revision;
        loading = 'decode'; controls(); status('Đang đọc ảnh…');
        let image, url, original;
        const clearSource = () => {
            if (image?.close) image.close();
            else image?.removeAttribute('src');
            if (url) URL.revokeObjectURL(url);
            image = url = null;
            if (cancelDecode === clearSource) cancelDecode = null;
        };
        cancelDecode = clearSource;
        timeout = setTimeout(() => {
            if (epoch !== revision) return;
            cancel(); controls(); status('Đọc ảnh quá lâu. Hãy chọn ảnh nhỏ hơn.');
        },15000);
        try {
            const size = await dimensions(file);
            if (epoch !== revision) return;
            const edge = constrained ? 1080 : 1400;
            if (size) {
                checkDimensions(...size);
                if (window.createImageBitmap && Math.max(...size) > edge) {
                    const side = size[0] > size[1] ? 'resizeWidth' : 'resizeHeight';
                    try { image = await createImageBitmap(file, { [side]: edge, resizeQuality: 'high' }); }
                    catch { /* Older browsers can decode via HTMLImageElement below. */ }
                }
            }
            if (epoch !== revision) return;
            if (!image) {
                image = new Image();
                image.src = url = URL.createObjectURL(file);
                await image.decode();
            }
            if (epoch !== revision || !dialog.open) return;
            const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
            checkDimensions(w,h);
            const scale = Math.min(1,edge/Math.max(w,h));
            original = board(Math.round(w*scale),Math.round(h*scale));
            original.getContext('2d').drawImage(image,0,0,original.width,original.height);
            clearTimeout(timeout); clearSource();
            loading = drag = null;
            active = { original, subject:null, cut:false, zoom:100, dx:0, dy:0 };
            list.push(active);
            original = null;
            if (!worker && navigator.connection?.saveData) {
                controls(); status('Tiết kiệm dữ liệu đang bật. Chọn Tách nền AI nếu muốn tải mô hình.');
            } else separate(active);
        } catch (error) {
            if (epoch !== revision) return;
            clearTimeout(timeout); loading = null; controls();
            status(error.message === 'size' ? 'Hãy dùng ảnh tối đa 50 megapixel, tỉ lệ không quá 8:1.' :
                'Không đọc được ảnh. Hãy thử ảnh JPG hoặc PNG nhỏ hơn.');
        } finally { release(original); clearSource(); }
    }
    function revokeDownload() {
        clearTimeout(downloadTimer);
        if (downloadUrl) URL.revokeObjectURL(downloadUrl);
        downloadUrl = null;
    }
    function encode(target) {
        return new Promise(resolve => {
            const finish = blob => {
                clearTimeout(timer);
                if (cancelExport === finish) cancelExport = null;
                resolve(blob);
            };
            cancelExport = finish;
            const timer = setTimeout(finish, 15000);
            try { target.toBlob(finish, 'image/png'); }
            catch { finish(); }
        });
    }
    async function save(share) {
        if (saving || loading || !dialog.open) return;
        const epoch = revision;
        let target;
        saving = true;
        controls();
        try {
            if (document.fonts?.status === 'loading') {
                await Promise.race([document.fonts.ready,new Promise(resolve => setTimeout(resolve,1500))]);
            }
            if (epoch !== revision || !dialog.open) return;
            target = board(1080,1350);
            render(target,true);
            const blob = await encode(target);
            release(target); target = null;
            if (epoch !== revision || !dialog.open) return;
            if (!blob) throw new Error('encode');
            const file = new File([blob],'anh-tet-doan-vien.png',{type:'image/png'});
            if (share && navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files:[file], title:'Xuân đoàn viên' });
            } else {
                revokeDownload();
                downloadUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.download = file.name; a.href = downloadUrl; a.click();
                downloadTimer = setTimeout(revokeDownload, 30000);
                status('Đã tạo ảnh PNG 1080 × 1350.');
            }
        } catch (e) {
            if (epoch === revision && e.name !== 'AbortError') status('Chưa thể lưu ảnh. Thử lại bằng nút Tải ảnh PNG.');
        } finally {
            release(target);
            if (epoch === revision) { saving = false; controls(); }
        }
    }
    function move(dx,dy) {
        if (!active) return;
        active.dx = limit(dx,-665,665);
        active.dy = limit(dy,-425,425);
        schedule();
    }
    function clearEditor() {
        cancel();
        cancelExport?.();
        revokeDownload();
        cancelAnimationFrame(raf); raf = 0;
        saving = false;
        list.forEach(dispose); list.length = 0;
        release(background); release(foreground);
        active = drag = background = foreground = null;
        $('layers').replaceChildren();
        $('note').value = $('signature').value = $('input').value = '';
        // Reset the transform and discard any composited pixels.
        canvas.width = canvas.width;
    }
    function init() {
        dialog = $('dialog'); canvas = $('canvas');
        if (constrained) { canvas.width = 480; canvas.height = 600; }
        const cancelButton = document.createElement('button');
        cancelButton.id = 'photo-cancel'; cancelButton.hidden = true;
        cancelButton.type = 'button'; cancelButton.className = 'btn btn-sm btn-outline';
        $('status').after(cancelButton);
        cancelButton.onclick = () => {
            const cutting = loading === 'cut';
            cancel();
            status(cutting ? 'Đang dùng ảnh gốc. Bật Tách nền AI để thử lại.' : 'Đã dừng đọc ảnh.');
            controls();
        };
        document.getElementById('open-photo').onclick = () => open();
        $('pick').onclick = $('add').onclick = () => $('input').click();
        $('input').onchange = e => { add(e.target.files[0]); e.target.value = ''; };
        $('remove').onclick = () => {
            if (!active) return;
            cancel(); drag = null;
            dispose(active);
            list.splice(list.indexOf(active),1); active = list.at(-1);
            status(active ? 'Đã bỏ ảnh. Chọn ảnh để căn chỉnh.' : 'Chọn tối đa 3 ảnh để ghép chung.');
            controls();
        };
        $('reset').onclick = reset;
        $('size').oninput = e => {
            active.zoom = Number(e.target.value); $('scale').textContent = active.zoom + '%'; schedule();
        };
        $('cut').onchange = () => {
            if (loading === 'cut') { cancelButton.click(); return; }
            if ($('cut').checked && !active.subject) { separate(active); return; }
            active.cut = $('cut').checked;
            status(active.cut ? 'Đang dùng ảnh đã tách nền.' : 'Đang dùng ảnh gốc.');
            schedule();
        };
        $('note').oninput = $('signature').oninput = schedule;
        $('close').onclick = () => dialog.close();
        dialog.onclose = () => { if (!dialog.open) clearEditor(); };
        window.addEventListener('pagehide', () => {
            if (dialog.open) dialog.close();
            clearEditor();
        });
        dialog.querySelectorAll('[data-frame]').forEach(btn => {
            btn.onclick = () => {
                if (theme === btn.dataset.frame) return;
                theme = btn.dataset.frame; updateArt();
            };
        });
        canvas.onpointerdown = e => {
            if (!active || !e.isPrimary) return;
            canvas.setPointerCapture(e.pointerId);
            drag = { x:e.clientX, y:e.clientY, dx:active.dx, dy:active.dy };
        };
        canvas.onpointermove = e => {
            if (!drag || !e.isPrimary) return;
            const scale = 1080/canvas.getBoundingClientRect().width;
            move(drag.dx + (e.clientX-drag.x)*scale,drag.dy + (e.clientY-drag.y)*scale);
        };
        canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = () => { drag = null; };
        canvas.onkeydown = e => {
            if (!active || !e.key.startsWith('Arrow')) return;
            e.preventDefault();
            const amount = e.shiftKey ? 45 : 12;
            move(active.dx + (e.key === 'ArrowRight' ? amount : e.key === 'ArrowLeft' ? -amount : 0),
                active.dy + (e.key === 'ArrowDown' ? amount : e.key === 'ArrowUp' ? -amount : 0));
        };
        $('download').onclick = () => save(false);
        $('share').onclick = () => save(true);
        $('share').hidden = !navigator.share || !navigator.canShare;
    }
    function open(note = '') {
        if (dialog.open) return;
        // close events are queued; the editor can be reopened in the same task.
        if (background || loading || list.length) clearEditor();
        theme = 'son';
        dialog.showModal(); dialog.scrollTop = 0;
        $('note').value = note || 'Dù gần hay xa, mình vẫn có nhau. Chúc cả nhà một năm an vui!';
        status('Ghép tối đa 3 ảnh vào cùng một khung. AI tách nền ngay trên máy.');
        updateArt(); controls();
        document.fonts?.ready.then(schedule);
    }
    return { init, open };
})();
