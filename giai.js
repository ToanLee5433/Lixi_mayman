// Giải thưởng của chủ phòng: xếp bậc cao thấp và phần tự đặt số tiền, tỉ lệ.
// Bậc tính theo số tiền so với các mức khác trong phòng, không theo độ hiếm: 10.000đ dù chỉ 1% vẫn là lộc nhỏ.
window.Giai = (() => {
    const KHOA = 'lixi-giai-rieng';
    const tien = value => Math.max(0, Number(value) || 0);
    const mucTien = prizes => [...new Set((prizes || []).map(p => tien(p.value)).filter(Boolean))];

    /** 0: không phải tiền, 2: có lộc, 3: lộc lớn, 4: to nhất phòng. Cả phòng một mức thì ai cũng là 2. */
    function bac(value, prizes) {
        const v = tien(value); if (!v) return 0;
        const muc = mucTien(prizes); if (muc.length < 2) return 2;
        const dinh = Math.max(...muc);
        return v >= dinh ? 4 : v > Math.min(...muc) && v >= dinh * .4 ? 3 : 2;
    }

    // ---------- Chia tỉ lệ, tính bằng phần vạn cho khỏi lệch số lẻ ----------
    // Chia `tong` cho các ô theo đúng tỉ lệ đang có giữa chúng, mỗi ô ít nhất một nấc.
    function chia(cu, tong, nac) {
        const n = cu.length, cong = cu.reduce((a, b) => a + b, 0);
        const le = cu.map(w => (cong ? w / cong : 1 / n) * tong / nac);
        const moi = le.map(x => Math.max(1, Math.floor(x)));
        let du = tong / nac - moi.reduce((a, b) => a + b, 0);
        const thu = le.map((x, i) => i).sort((a, b) => (le[b] % 1) - (le[a] % 1));
        for (let i = 0; du > 0; i++, du--) moi[thu[i % n]]++;
        while (du < 0) { const to = moi.indexOf(Math.max(...moi)); if (moi[to] <= 1) break; moi[to]--; du++; }
        return moi.map(x => x * nac);
    }
    const phanVan = p => Math.max(0, Math.round((Number(p.weight) || 0) * 100));
    const nacCua = list => list.every(w => w % 100 === 0) ? 100 : 1;
    const gan = (list, weights) => list.map((p, i) => ({ ...p, weight: weights[i] / 100 }));
    const tron = list => list.reduce((sum, p) => sum + phanVan(p), 0) === 10000;

    /** Thêm một giải: danh sách đang đủ 100% thì nhường chỗ cho giải mới, vẫn đủ 100%. */
    function them(list, giai) {
        const phan = Math.max(1, Math.round(100 / (list.length + 1))) * 100;
        if (!tron(list)) return [...list, { ...giai, weight: phan / 100 }];
        const cu = list.map(phanVan);
        return [...gan(list, chia(cu, 10000 - phan, nacCua(cu))), { ...giai, weight: phan / 100 }];
    }
    /** Bớt một giải: đang đủ 100% thì phần bỏ ra chia lại cho các giải còn lại. */
    function bot(list, i) {
        const con = list.filter((_, k) => k !== i);
        if (!tron(list)) return con;
        const cu = con.map(phanVan);
        return gan(con, chia(cu, 10000, nacCua(list.map(phanVan))));
    }
    /** Kéo về đúng 100%, giữ nguyên ô vừa gõ (nếu gõ hợp lý). */
    function can(list, giu) {
        const cu = list.map(phanVan), nac = nacCua(cu);
        const giuDuoc = giu >= 0 && giu < cu.length && cu[giu] > 0 && cu[giu] <= 10000 - (cu.length - 1) * nac;
        if (!giuDuoc) return gan(list, chia(cu, 10000, nac));
        const khac = chia(cu.filter((_, i) => i !== giu), 10000 - cu[giu], nac);
        khac.splice(giu, 0, cu[giu]);
        return gan(list, khac);
    }

    // ---------- Chữ cho người đặt giải ----------
    const laLuot = name => /^thêm\s+(?:1|một)\s+lượt$/iu.test(name.normalize('NFC').trim());
    // Gõ "50" hay "50000" đều là tiền: số trần dưới 1000 hiểu là nghìn đồng, như cách nói "lì xì 50".
    function docTien(name) {
        const text = name.trim();
        if (/^\d{1,3}$/.test(text)) return Number(text) * 1000;
        return typeof Payout !== 'undefined' ? Payout.amount(text) : 0;
    }
    const chuTien = value => value.toLocaleString('vi-VN') + 'đ';
    function hayTrung(weight) {
        if (!(weight > 0 && weight <= 100)) return '';
        if (weight >= 100) return 'lượt nào cũng trúng';
        const n = 100 / weight;
        return n >= 2.75 ? '1 trong ' + Math.round(n).toLocaleString('vi-VN') + ' lượt' : Math.max(1, Math.round(weight / 10)) + ' trong 10 lượt';
    }
    const goiN = { 4: 'To nhất', 3: 'Lộc lớn', 2: 'Lộc nhỏ' };

    const $ = id => document.getElementById(id);

    // Bảng quản lý phòng: một dòng ngay dưới mã, chủ phòng thấy ai vừa vào, ai vừa bốc được gì mà không phải cuộn.
    let tin = { code: '' };
    function tinPhong(room) {
        const o = $('phong-vua'), khach = room.players || [], luot = room.history || [];
        if (!o) return;
        if (tin.code !== room.code) tin = { code: room.code, khach: 0, luot: 0, chu: '', dinh: false };
        const last = luot.at(-1), moi = khach.at(-1);
        if (last && luot.length > tin.luot) {
            const to = bac(last.value, room.initialPrizes || room.prizes) === 4;
            const lam = { wheel: 'quay được', scratch: 'cào được' }[room.mode] || 'bóc được';
            tin.chu = (to ? '★ ' : '') + last.playerName + ' vừa ' + lam + ' ' + last.prizeName; tin.dinh = to;
        } else if (moi && khach.length > tin.khach) {
            const cho = khach.filter(p => !luot.some(h => h.uid === p.uid)).length;
            tin.chu = (moi.name || 'Ai đó') + ' vừa vào' + (cho > 1 ? ' · ' + cho + ' người đang chờ bốc' : ''); tin.dinh = false;
        }
        tin.khach = khach.length; tin.luot = luot.length;
        o.textContent = tin.chu; o.hidden = !tin.chu; o.classList.toggle('dinh', tin.dinh);
        $('room-guard').hidden = !!tin.chu;
    }
    let list, goc, nutCan, nhanh, nutRieng, vuaGo = -1;

    const dong = () => [...list.querySelectorAll('.prize-item')].map(row => {
        const [ten, tiLe] = row.querySelectorAll('input'), name = ten.value.trim();
        return { name, weight: Number(tiLe.value) || 0, value: laLuot(name) ? -1 : docTien(name) };
    });

    function ve() {
        const giai = dong(), muc = mucTien(giai);
        [...list.children].forEach((row, i) => {
            const p = giai[i]; let phu = row.querySelector('.giai-phu');
            if (!phu) {
                phu = document.createElement('div'); phu.className = 'giai-phu';
                phu.innerHTML = '<span class="giai-thanh"><i></i></span><span class="giai-chu"></span>';
                row.append(phu);
            }
            const b = bac(p.value, giai), giua = b === 2 && p.value > Math.min(...muc);
            row.dataset.bac = p.value < 0 ? 'luot' : b || 'qua';
            phu.querySelector('i').style.transform = 'scaleX(' + Math.min(1, Math.max(0, p.weight / 100)) + ')';
            const ten = p.value < 0 ? 'Thêm lượt' : p.value > 1e9 ? 'Tối đa 1 tỷ' : !b ? 'Quà' : muc.length < 2 ? 'Có lộc' : giua ? 'Lộc vừa' : goiN[b];
            // Đang gõ dở "50" thì nói luôn sẽ hiểu là bao nhiêu.
            const hieu = p.value > 0 && /^\d+$/.test(p.name) ? chuTien(p.value) : '';
            phu.querySelector('.giai-chu').textContent = [b === 4 ? '★ ' + ten : ten, hieu, hayTrung(p.weight)].filter(Boolean).join(' · ');
        });
        const tong = giai.reduce((sum, p) => sum + Math.round(p.weight * 100), 0);
        nutCan.hidden = tong === 10000 || giai.length < 2;
        const gan = vuaGo >= 0 && giai[vuaGo];
        nutCan.textContent = gan ? 'Cân cho đủ 100%, giữ ô ' + Number(gan.weight.toFixed(2)) + '%' : 'Cân cho đủ 100%';
        nhanh.querySelectorAll('button').forEach(nut => { nut.disabled = giai.length >= 12; });
    }

    // Đặt lại cả danh sách rồi báo cho phần tóm tắt và chia ngân sách như khi chủ phòng tự sửa.
    function dat(moi) {
        App.defaultPrizes = moi; App.renderPrizeList(moi); vuaGo = -1;
        list.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // ---------- Nhớ danh sách tự đặt ----------
    const hopLe = giai => giai.length >= 2 && giai.length <= 12 && tron(giai) && giai.every(p => p.name && p.weight >= .01 && p.value <= 1e9);
    function daNho() {
        try {
            const giai = JSON.parse(localStorage.getItem(KHOA));
            return Array.isArray(giai) && giai.every(p => typeof p?.name === 'string' && typeof p.weight === 'number' && typeof p.value === 'number') && hopLe(giai) ? giai : null;
        } catch { return null; }
    }
    function nho() {
        const giai = dong(); if (!hopLe(giai)) return;
        try { localStorage.setItem(KHOA, JSON.stringify(giai.map(p => ({ ...p, name: p.name.slice(0, 60) })))); } catch { /* máy chặn lưu thì thôi */ }
    }
    const coSan = () => !!document.querySelector('.prize-presets .pn-muc[aria-pressed="true"]:not(#preset-custom)');
    function danhDau() {
        const rieng = !coSan();
        nutRieng.setAttribute('aria-pressed', String(rieng));
        const giai = rieng ? dong() : daNho(), muc = giai && mucTien(giai);
        const khoang = muc?.length ? (muc.length > 1 ? chuTien(Math.min(...muc)) + ' đến ' + chuTien(Math.max(...muc)) : chuTien(muc[0])) : '';
        nutRieng.querySelector('small').textContent = khoang ? (rieng ? 'Đang dùng: ' : 'Lần trước: ') + khoang : 'Tự gõ số tiền và tỉ lệ';
    }

    function init() {
        list = $('prize-list'); goc = $('pn-tu-dat'); if (!list || !goc) return;
        const cot = document.createElement('div'); cot.className = 'giai-cot'; cot.setAttribute('aria-hidden', 'true');
        cot.innerHTML = '<span>Số tiền hoặc món quà</span><span>Tỉ lệ %</span>';
        list.before(cot);

        nutCan = document.createElement('button'); nutCan.type = 'button'; nutCan.className = 'btn btn-gold btn-block giai-can'; nutCan.hidden = true;
        nutCan.addEventListener('click', () => { dat(can(dong(), vuaGo)); nho(); Sound.play('dung'); });
        $('prize-list-total').after(nutCan);

        nhanh = document.createElement('div'); nhanh.className = 'giai-nhanh'; nhanh.setAttribute('role', 'group'); nhanh.setAttribute('aria-label', 'Thêm nhanh một giải');
        nhanh.innerHTML = '<p>Chạm để thêm nhanh</p>';
        for (const [chu, name, value] of [['10k', '10.000đ', 10000], ['20k', '20.000đ', 20000], ['50k', '50.000đ', 50000], ['100k', '100.000đ', 100000],
            ['200k', '200.000đ', 200000], ['500k', '500.000đ', 500000], ['May mắn', 'Chúc may mắn', 0], ['+1 lượt', 'Thêm 1 lượt', -1]]) {
            const nut = document.createElement('button'); nut.type = 'button'; nut.textContent = chu; nut.setAttribute('aria-label', 'Thêm giải ' + name);
            nut.addEventListener('click', () => {
                const giai = dong();
                if (giai.length >= 12) return App.showToast('Mỗi phòng có tối đa 12 giải.');
                dat(them(giai, { name, value })); nho(); Sound.play('click');
                list.lastElementChild.classList.add('giai-moi');
            });
            nhanh.append(nut);
        }
        const tuGo = $('btn-add-prize'); tuGo.before(nhanh); tuGo.textContent = '+ Tự gõ giải khác';
        // Giải gõ tay: bôi sẵn chữ "Giải mới" để gõ đè luôn.
        tuGo.addEventListener('click', () => { const o = list.lastElementChild?.querySelector('input'); if (o?.value === 'Giải mới') { o.focus(); o.select(); } });

        list.addEventListener('input', event => {
            const row = event.target.closest?.('.prize-item');
            if (row && event.target.type === 'number') vuaGo = [...list.children].indexOf(row);
            ve(); danhDau(); nho();
        });
        // Rời ô tên: số tiền viết lại cho gọn, "50" thành "50.000đ".
        list.addEventListener('change', event => {
            const o = event.target; if (o.type !== 'text') return;
            const value = laLuot(o.value) ? -1 : docTien(o.value);
            if (value > 0 && value <= 1e9 && o.value !== chuTien(value)) {
                o.value = chuTien(value);
                const p = App.defaultPrizes[[...list.children].indexOf(o.parentElement)]; if (p) p.name = o.value;
                o.dispatchEvent(new Event('input', { bubbles: true }));
            }
        });
        new MutationObserver(() => {
            [...list.querySelectorAll('input[type="number"]')].forEach(o => { o.inputMode = 'decimal'; });
            if (list.children.length) { ve(); danhDau(); }
        }).observe(list, { childList: true });

        nutRieng = document.createElement('button'); nutRieng.type = 'button'; nutRieng.id = 'preset-custom'; nutRieng.className = 'pn-muc';
        nutRieng.setAttribute('aria-pressed', 'false');
        nutRieng.innerHTML = '<img src="art/3d/i-but.webp?v=gam1" alt="" loading="lazy"><span><b>Tự đặt theo ý</b><small>Tự gõ số tiền và tỉ lệ</small></span>';
        nutRieng.addEventListener('click', () => {
            const nho_ = daNho();
            if (coSan() && nho_) {
                const bo = $('host-remove-prize');
                if (bo.dataset.tu === 'quy') { bo.checked = false; delete bo.dataset.tu; bo.dispatchEvent(new Event('input', { bubbles: true })); }
                document.querySelectorAll('.prize-presets button').forEach(b => b.setAttribute('aria-pressed', 'false'));
                dat(nho_);
            } else document.querySelectorAll('.prize-presets button').forEach(b => b.setAttribute('aria-pressed', 'false'));
            danhDau(); goc.open = true; Sound.play('click');
            requestAnimationFrame(() => cot.closest('.input-group').scrollIntoView({ block: 'start', behavior: App.lite ? 'auto' : 'smooth' }));
        });
        document.querySelector('#screen-host-create .prize-presets').append(nutRieng);
        // Chọn mức có sẵn hay chia ngân sách đều đổi ô đang sáng.
        document.querySelector('#screen-host-create .prize-presets').addEventListener('click', () => queueMicrotask(danhDau));
        $('btn-create-room').addEventListener('click', () => { if (!coSan()) nho(); }, true);
        danhDau();
    }
    if (typeof document !== 'undefined') init();

    return { bac, chia, them, bot, can, docTien, hayTrung, tinPhong, dong: () => dong() };
})();
