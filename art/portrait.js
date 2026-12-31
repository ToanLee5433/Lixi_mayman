// Phông cảnh, trang phục và cách dựng ảnh Tết. Mọi hình đều là nhân vật và bối cảnh 3D vẽ sẵn;
// chỉ phần đầu lấy từ ảnh của khách. Một "đơn vị" bằng khoảng 10 cm trên người lớn, gốc ở chân cổ áo.
const PortraitArt = (() => {
    const WIDTH = 1080, HEIGHT = 1350, folder = 'art/anh/';
    const version = new URL(document.currentScript.src).search;
    // tone: màu ánh sáng phủ lên người để hợp với cảnh.
    const scenes = [
        { id: 'phong', name: 'Phòng khách', tone: [255, 214, 170, .22], shade: .28 },
        { id: 'studio', name: 'Vòng nguyệt', tone: [255, 220, 190, .16], shade: .2 },
        { id: 'pho', name: 'Phố lồng đèn', tone: [255, 190, 130, .34], shade: .34 },
        { id: 'vuon', name: 'Vườn đào', tone: [255, 236, 232, .12], shade: .12 },
        { id: 'san', name: 'Sân nhà nội', tone: [255, 236, 208, .16], shade: .14 },
        { id: 'cho', name: 'Chợ hoa', tone: [255, 236, 208, .16], shade: .14 },
        { id: 'phaohoa', name: 'Đêm pháo hoa', tone: [255, 204, 172, .26], shade: .26 }
    ];
    const outfits = [
        { id: 'nu-do', name: 'Áo dài đỏ', group: 'nu', hat: 'man-do' },
        { id: 'nu-hong', name: 'Áo dài hồng đào', group: 'nu', hat: 'man-hong' },
        { id: 'nu-nga', name: 'Áo dài ngà', group: 'nu', hat: 'man-do' },
        { id: 'nu-ngoc', name: 'Áo dài ngọc', group: 'nu', hat: 'man-ngoc' },
        { id: 'nu-vang', name: 'Áo dài hoàng yến', group: 'nu', hat: 'man-vang' },
        { id: 'ba-tim', name: 'Áo dài gấm tím', group: 'nu', hat: 'man-tim' },
        { id: 'vest-nu', name: 'Vest đỏ', group: 'nu' },
        { id: 'vest-xanh', name: 'Vest xanh than', group: 'nam' },
        { id: 'vest-den', name: 'Vest đen nơ đỏ', group: 'nam' },
        { id: 'vest-be', name: 'Vest nâu sữa', group: 'nam' },
        { id: 'nam-lam', name: 'Ngũ thân lam', group: 'nam', hat: 'dong-lam' },
        { id: 'nam-do', name: 'Ngũ thân đỏ', group: 'nam', hat: 'dong-do' },
        { id: 'ong-gam', name: 'Ngũ thân gấm nâu', group: 'nam', hat: 'dong-nau' },
        { id: 'gai-do', name: 'Áo dài đỏ bé', group: 'be', hat: 'man-do' },
        { id: 'gai-hong', name: 'Áo dài hồng bé', group: 'be', hat: 'man-hong' },
        { id: 'trai-xanh', name: 'Ngũ thân bé', group: 'be', hat: 'dong-xanh' },
        { id: 'trai-vest', name: 'Vest bé', group: 'be' }
    ];
    const hands = new Set(['nu-do', 'nu-hong', 'nu-nga', 'nu-ngoc', 'nu-vang', 'ba-tim', 'gai-do', 'gai-hong']);
    const HAND_SKIN = [214, 164, 134];
    const outfit = id => outfits.find(item => item.id === id) || outfits[0];
    const scene = id => scenes.find(item => item.id === id) || scenes[0];

    // --- Tải hình, mỗi hình một lần ---
    const cache = new Map();
    function image(path) {
        if (!cache.has(path)) {
            const img = new Image();
            img.src = folder + path + '.webp' + version;
            const job = img.decode().then(() => img);
            job.catch(() => cache.delete(path));
            cache.set(path, job);
        }
        return cache.get(path);
    }
    const thumb = path => folder + 'nho/' + path + '.webp' + version;
    async function kit(person) {
        const item = outfit(person.outfit);
        const [front, back, hand, hat, goat] = await Promise.all([
            image(item.id), image(item.id + '-sau'), hands.has(item.id) ? image(item.id + '-tay') : null,
            person.hat && item.hat ? image(item.hat) : null, person.head ? null : image('de')
        ]);
        return { front, back, hand, hat, goat };
    }

    // --- Xếp chỗ: người lớn hàng sau, trẻ em và người lớn thứ tư trở đi đứng hàng trước ---
    function arrange(people) {
        const kids = people.filter(p => outfit(p.outfit).group === 'be');
        const adults = people.filter(p => !kids.includes(p));
        const lead = adults.length > 3 ? Math.ceil(people.length / 2) : adults.length;
        const back = adults.length ? adults.slice(0, lead) : [];
        const front = adults.length ? [...adults.slice(lead)] : [];
        kids.forEach((kid, i) => i % 2 ? front.push(kid) : front.unshift(kid));
        const rows = back.length ? [back, front] : [front, []];
        const widest = Math.max(rows[0].length, rows[1].length);
        const scale = [0, 124, 118, 100, 90, 78, 70][widest] || 72;
        rows.forEach((row, r) => row.forEach((person, i) => {
            const kid = kids.includes(person), gap = scale * (r && row.length > 1 && back.length > 1 && row.length < back.length ? 3.3 : r && back.length === 2 ? 2.9 : kid ? 3.5 : 3.55);
            // Một bé đứng cùng một hoặc ba người lớn thì lệch sang bên để không che mặt áo.
            const nudge = r && row.length === 1 && back.length % 2 ? scale * (back.length === 1 ? 2.15 : 1.75) : 0;
            person.x = WIDTH / 2 + (i - (row.length - 1) / 2) * gap + nudge - (r === 0 && back.length === 1 && front.length === 1 ? scale * .95 : 0);
            person.y = (back.length ? 0 : 60) + (back.length === 1 && !front.length ? 590 : front.length ? 520 : 560) + r * scale * (kid ? 3.3 : 2.95);
            person.scale = scale * (r && !kid ? 1.04 : 1);
            person.row = r;
        }));
    }

    // --- Dựng một người lên mặt vẽ riêng ---
    const SPRITE = { left: 3.6, top: 4.4, width: 7.2, height: 15 };
    const board = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) });
    function tinted(img, skin) {
        const layer = board(img.naturalWidth, img.naturalHeight), c = layer.getContext('2d', { willReadFrequently: true });
        c.drawImage(img, 0, 0);
        const box = [layer.width * .25, layer.height * .3, layer.width * .5, layer.height * .35].map(Math.round);
        const pixels = c.getImageData(...box), d = pixels.data, k = skin.map((v, i) => Math.max(.72, Math.min(1.3, v / HAND_SKIN[i])));
        for (let i = 0; i < d.length; i += 4) { d[i] *= k[0]; d[i + 1] *= k[1]; d[i + 2] *= k[2]; }
        c.putImageData(pixels, box[0], box[1]);
        return layer;
    }
    // Phần cổ nối đầu với áo, lấy đúng màu cổ hai bên trong ảnh nên không thấy đường ghép.
    function neck(c, head, w, top) {
        const [left, right] = head.neck, tone = (k, m) => `rgb(${left.map((v, i) => (v + (right[i] - v) * k) * m)})`;
        const side = c.createLinearGradient(-w, 0, w, 0);
        for (const [at, k, m] of [[0, 0, .8], [.2, 0, .97], [.38, .15, 1], [.62, .85, 1], [.8, 1, .97], [1, 1, .8]]) side.addColorStop(at, tone(k, m));
        c.fillStyle = side;
        c.beginPath(); c.moveTo(-w * .94, top - .5); c.quadraticCurveTo(-w * .92, top + .4, -w * 1.1, .5);
        c.lineTo(w * 1.1, .5); c.quadraticCurveTo(w * .92, top + .4, w * .94, top - .5); c.fill();
    }
    function build(person, art, light, unit) {
        const layer = board(SPRITE.width * unit, SPRITE.height * unit), c = layer.getContext('2d');
        c.imageSmoothingQuality = 'high';
        c.scale(unit, unit); c.translate(SPRITE.left, SPRITE.top);
        const item = outfit(person.outfit), kid = item.group === 'be';
        const garment = img => c.drawImage(img, -3.6, -1, 7.2, 7.2 * img.height / img.width);
        garment(art.back);
        // Đầu: cằm nằm ngay trên cổ áo, trẻ em nhỏ hơn một chút.
        // Ảnh ghép tay đã chỉnh cỡ và vị trí bên trong khung nên không áp thêm lần nữa.
        const own = person.head?.source ? 0 : 1, fx = person.fx * own, fy = person.fy * own;
        const size = (kid ? .9 : item.group === 'nu' ? .97 : 1.04) * (own ? person.size / 100 : 1), chin = kid ? -.24 : -.3;
        if (person.head) {
            neck(c, person.head, kid ? .42 : item.group === 'nu' ? .52 : .6, chin + fy);
            c.save(); c.translate(fx, chin + fy); c.rotate(person.tilt * Math.PI / 180); c.scale(size, size);
            const { sprite, unit: u, chinX, chinY } = person.head;
            c.drawImage(sprite, -chinX / u, -chinY / u, sprite.width / u, sprite.height / u);
            if (art.hat) hatOn(c, art.hat, person.head);
            c.restore();
        } else {
            const s = size * 1.02;
            c.drawImage(art.goat, fx - 2.2 * s, chin + fy - 2.95 * s, 4.4 * s, 4.4 * s * art.goat.height / art.goat.width);
        }
        // Bóng cằm chỉ đổ lên áo ở phía trước, không in lên cổ.
        const coat = board(layer.width, layer.height), k = coat.getContext('2d');
        k.imageSmoothingQuality = 'high'; k.setTransform(c.getTransform());
        k.drawImage(art.front, -3.6, -1, 7.2, 7.2 * art.front.height / art.front.width);
        k.globalCompositeOperation = 'source-atop';
        const drop = k.createRadialGradient(0, -.5, .1, 0, -.5, 1.35);
        drop.addColorStop(0, 'rgba(40,4,0,.26)'); drop.addColorStop(1, 'rgba(40,4,0,0)');
        k.fillStyle = drop; k.fillRect(-1.4, -1, 2.8, 2.4);
        c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(coat, 0, 0); c.restore(); coat.width = 0;
        if (art.hand) garment(person.head ? tinted(art.hand, person.head.skin) : art.hand);
        // Ánh sáng của cảnh
        c.globalCompositeOperation = 'multiply';
        const paint = board(layer.width, layer.height), p = paint.getContext('2d');
        p.drawImage(layer, 0, 0); p.globalCompositeOperation = 'source-in';
        const [r, g, b, a] = light.tone;
        p.fillStyle = `rgb(${255 - (255 - r) * a * 1.5},${255 - (255 - g) * a * 1.5},${255 - (255 - b) * a * 1.5})`; p.fillRect(0, 0, paint.width, paint.height);
        const foot = p.createLinearGradient(0, SPRITE.top * unit, 0, (SPRITE.top + 7) * unit);
        foot.addColorStop(.3, 'rgba(70,10,20,0)'); foot.addColorStop(1, `rgba(50,6,14,${light.shade})`);
        p.globalCompositeOperation = 'source-atop'; p.fillStyle = foot; p.fillRect(0, 0, paint.width, paint.height);
        c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(paint, 0, 0);
        paint.width = 0;
        return layer;
    }
    // Khăn đóng hoặc mấn: gốc ảnh nằm ở chân tóc, hai đơn vị ảnh bằng bề ngang đầu.
    function hatOn(c, img, head) {
        const dome = !img.src.includes('dong'), k = head.span / 2 * (dome ? .97 : 1.04), w = 4.4 * k;
        c.drawImage(img, -w / 2 + head.midX, -head.brow - (dome ? 2.36 : 2.3) * k, w, w * img.height / img.width);
    }

    function cover(c, img) { c.drawImage(img, 0, 0, WIDTH, HEIGHT); }
    function plaque(c, note, signature) {
        const x = 118, y = 1150, w = 844, h = 164;
        c.save();
        c.shadowColor = 'rgba(30,0,4,.55)'; c.shadowBlur = 34; c.shadowOffsetY = 10;
        const lacquer = c.createLinearGradient(0, y, 0, y + h);
        lacquer.addColorStop(0, '#9c0a16'); lacquer.addColorStop(1, '#5d050d');
        const plate = (d, r) => { c.beginPath(); c.roundRect ? c.roundRect(x + d, y + d, w - 2 * d, h - 2 * d, r) : c.rect(x + d, y + d, w - 2 * d, h - 2 * d); };
        plate(0, 26); c.fillStyle = lacquer; c.fill();
        c.shadowColor = 'transparent';
        const gold = c.createLinearGradient(x, y, x + w, y + h);
        for (const [at, color] of [[0, '#ffe2a0'], [.3, '#d9902a'], [.55, '#ffe9b8'], [.8, '#c97c1c'], [1, '#ffd980']]) gold.addColorStop(at, color);
        c.strokeStyle = gold; c.lineWidth = 6; c.stroke(); plate(13, 16); c.lineWidth = 2; c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#ffe2a0';
        const fits = size => {
            c.font = `700 ${size}px "Charm","Be Vietnam Pro",sans-serif`;
            const lines = [];
            for (const part of note.split(/\n+/)) {
                let line = '';
                for (const word of part.split(/\s+/)) {
                    const next = (line + ' ' + word).trim();
                    if (line && c.measureText(next).width > w - 90) { lines.push(line); line = word; } else line = next;
                }
                if (line) lines.push(line);
            }
            return lines;
        };
        const room = signature ? 94 : 128;
        let size = 54, lines = fits(size);
        while (size > 22 && lines.length * size * 1.12 > room) lines = fits(size -= 2);
        const middle = y + (signature ? 64 : h / 2);
        lines.forEach((line, i) => c.fillText(line, WIDTH / 2, middle + (i - (lines.length - 1) / 2) * size * 1.12, w - 70));
        if (signature) {
            c.font = '600 25px "Be Vietnam Pro",sans-serif'; c.fillStyle = '#fff6e6';
            c.fillText(signature, WIDTH / 2, y + h - 34, w - 90);
        }
        c.restore();
    }
    // ready: { back, front } là hai lớp cảnh; people đã có .art và chỗ đứng.
    function paint(target, layers, people, look, text, active, numbers) {
        const c = target.getContext('2d'), ratio = target.width / WIDTH;
        c.setTransform(ratio, 0, 0, ratio, 0, 0); c.imageSmoothingQuality = 'high';
        c.clearRect(0, 0, WIDTH, HEIGHT);
        cover(c, layers.back);
        for (const person of [...people].sort((a, b) => a.row - b.row || a.y + a.dy - b.y - b.dy)) {
            if (!person.art) continue;
            const unit = person.scale * ratio, key = [person.outfit, person.head?.id, person.hat, person.size, person.tilt, person.fx, person.fy, look.id, unit].join();
            if (person.key !== key) {
                if (person.sprite) person.sprite.width = 0;
                person.sprite = build(person, person.art, look, unit); person.key = key;
            }
            const s = person.scale, x = person.x + person.dx - SPRITE.left * s, y = person.y + person.dy - SPRITE.top * s;
            c.save();
            c.shadowColor = 'rgba(30,2,6,.5)'; c.shadowBlur = 26 * ratio; c.shadowOffsetX = 7 * ratio; c.shadowOffsetY = 9 * ratio;
            if (active === person) { c.shadowColor = '#ffd76a'; c.shadowBlur = 30 * ratio; c.shadowOffsetX = c.shadowOffsetY = 0; }
            c.drawImage(person.sprite, x, y, SPRITE.width * s, SPRITE.height * s);
            c.restore();
        }
        cover(c, layers.front);
        plaque(c, text.note, text.signature);
        c.strokeStyle = '#e9b455'; c.lineWidth = 5; c.strokeRect(17, 17, WIDTH - 34, HEIGHT - 34);
        c.strokeStyle = 'rgba(255,226,160,.7)'; c.lineWidth = 1.5; c.strokeRect(27, 27, WIDTH - 54, HEIGHT - 54);
        // Số khớp với nút ảnh nhỏ bên dưới, gắn sát vai ngoài để không đè mặt người đứng trước hay bảng lời chúc.
        // Chỉ vẽ ở bản xem, ảnh tải về không có.
        if (numbers && people.length > 1) people.forEach((person, i) => {
            const side = person.x + person.dx > WIDTH / 2 ? 1 : -1;
            const x = Math.max(56, Math.min(WIDTH - 56, person.x + person.dx + side * 1.55 * person.scale)), y = person.y + person.dy + .75 * person.scale;
            c.beginPath(); c.arc(x, y, 28, 0, 7); c.fillStyle = person === active ? '#ffd76a' : '#fff8ea'; c.fill();
            c.lineWidth = 5; c.strokeStyle = '#8d0912'; c.stroke();
            c.fillStyle = '#3a0d0a'; c.font = '700 34px "Be Vietnam Pro", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, x, y + 2);
            c.textBaseline = 'alphabetic';
        });
    }
    // Người ở gần nhất tại điểm chạm
    function hit(people, x, y) {
        return [...people].sort((a, b) => b.row - a.row).find(p => {
            const u = (x - p.x - p.dx) / p.scale, v = (y - p.y - p.dy) / p.scale;
            return v > -3.4 && v < 9 && Math.abs(u) < (v < .1 ? 1.25 : 2.1);
        });
    }
    return { WIDTH, HEIGHT, scenes, outfits, outfit, scene, image, thumb, kit, arrange, paint, hit };
})();
