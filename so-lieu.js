// Màn Số liệu (#so-lieu): đọc các ô đếm của dem.js. Chỉ tải tệp này khi có người mở màn.
const SoLieu = (() => {
    const TEN = {
        'man-host-create': 'Mở màn Tạo phòng', 'tao-phong': 'Tạo phòng thành công', 'man-moi': 'Mở link mời (thẻ mời)', 'man-player-join': 'Mở màn Vào phòng', 'vao-phong': 'Vào được phòng', boc: 'Bốc lì xì trong phòng thật',
        'man-host-dashboard': 'Màn quản lý phòng', 'man-hinh-tv': 'Màn hình cả nhà trên TV', 'man-cho-mo': 'Chờ phòng hẹn giờ',
        'man-game-wheel': 'Vòng quay (cả chơi thử)', 'man-game-envelope': 'Bốc bao (cả chơi thử)', 'man-game-scratch': 'Cào thẻ (cả chơi thử)', 'man-result': 'Màn kết quả',
        'man-gui': 'Gửi bao qua link', 'man-nhan': 'Mở bao được gửi', 'man-giat': 'Bao giật', 'man-cay': 'Cây lời chúc', 'man-giao-thua': 'Đón giao thừa', 'man-so-loc': 'Sổ lộc Tết',
        'man-history': 'Lịch sử', 'man-stats': 'Thống kê cá nhân', 'anh-tet': 'Tiệm ảnh Tết', 'da-cai': 'Mở từ bản đã cài',
        'tro-hub': 'Sân Hội xuân', 'tro-duxuan': 'Du xuân rước lộc', 'tro-dechay': 'Mẹ đếm tới ba', 'tro-vedoan': 'Vẽ đoán Tết', 'tro-gopqua': 'Gộp quả', 'tro-nguphuc': 'Săn Ngũ Phúc', 'tro-chencho': 'Chen Chợ Tết', 'tro-tienlen': 'Tiến lên miền Nam', 'tro-lacuoi': 'Lá Cuối', 'tro-baucua': 'Bầu cua', 'tro-loto': 'Lô tô',
        'tro-oanquan': 'Ô ăn quan', 'tro-nhip': 'Đọc theo nhịp', 'tro-dovui': 'Đố vui Tết', 'tro-nguqua': 'Bày mâm ngũ quả', 'tro-xinchu': 'Xin chữ ông đồ', 'tro-lich': 'Lịch Tết', 'tro-boclich': 'Lịch bóc Tết', 'tro-phaohoa': 'Bắn pháo hoa', 'tro-phao': 'Nổ Như Pháo', 'tro-soi': 'Sói Về Ăn Tết',
    };
    const HONG = { 'tao-phong': 'Tạo phòng không được', 'vao-phong': 'Vào phòng không được', boc: 'Bốc lì xì không được', 'gui-tai-khoan': 'Gửi tài khoản không được' };
    const GB = 10, MB_KHACH = document.documentElement.dataset.kho ? .92 : 1.51; // đo trên web thật ngày 1/1/2027, chưa kể khách bật nhạc (nhạc ở kho)
    const so = n => Number(n || 0).toLocaleString('vi-VN');
    const ngayCua = d => new Date(d * 86400000); // d là số ngày theo giờ Việt Nam nên đọc bằng UTC
    const nhan = d => ngayCua(d).getUTCDate() + '/' + (ngayCua(d).getUTCMonth() + 1);
    const el = (ten, lop, chu) => { const node = document.createElement(ten); if (lop) node.className = lop; if (chu !== undefined) node.textContent = chu; return node; };
    let root, ky = 30, data = null, luot = 0;

    function build() {
        root = document.createElement('section');
        root.className = 'screen'; root.id = 'screen-so-lieu'; root.setAttribute('aria-labelledby', 'sl-tieu');
        root.innerHTML = `
            <button class="back-btn" type="button">Trang chủ</button>
            <h1 id="sl-tieu">Số liệu của trang</h1>
            <p class="sl-dau">Mỗi máy chỉ tính một lần mỗi ngày. Trang không biết ai là ai.</p>
            <div class="tabs" role="group" aria-label="Khoảng thời gian">${[7, 30, 90].map(n => `<button type="button" class="tab" data-ky="${n}">${n} ngày</button>`).join('')}</div>
            <div class="khung" id="sl-than" aria-live="polite"></div>`;
        root.querySelector('.back-btn').onclick = () => App.showScreen('screen-home');
        root.querySelectorAll('[data-ky]').forEach(nut => nut.onclick = () => { ky = Number(nut.dataset.ky); load(); });
        document.getElementById('screen-so-loc').after(root);
        new MutationObserver(() => { if (!root.classList.contains('active') && location.hash === '#so-lieu') history.replaceState(null, '', location.pathname + location.search); })
            .observe(root, { attributes: true, attributeFilter: ['class'] });
    }

    async function load() {
        const lan = ++luot, than = root.querySelector('#sl-than');
        root.querySelectorAll('[data-ky]').forEach(nut => { const chon = Number(nut.dataset.ky) === ky; nut.classList.toggle('active', chon); nut.setAttribute('aria-pressed', chon); });
        if (data) than.classList.add('sl-dang-tai'); else than.replaceChildren(el('p', '', 'Đang đọc số liệu…'));
        try {
            const tu = Math.min(Dem.homNay() - ky + 1, Dem.homNay() - ngayCua(Dem.homNay()).getUTCDate() + 1); // luôn đủ từ đầu tháng để ước tính dung lượng
            const [ngay, loi] = await Promise.all([['ngay', tu], ['loi', Dem.homNay() - Math.min(ky, 30) + 1]].map(async ([phan, dau]) => {
                const response = await fetch(`${Dem.NOI}${phan}.json?orderBy=%22%24key%22&startAt=%22d${dau}%22`, { credentials: 'omit', signal: AbortSignal.timeout?.(12000) });
                if (!response.ok) throw new Error(response.status);
                return await response.json() || {};
            }));
            if (lan !== luot) return;
            data = { ngay, loi: locLoi(loi) }; than.replaceChildren(...ve(data));
        } catch {
            if (lan !== luot) return;
            const lai = el('button', 'btn btn-gold', 'Thử lại'); lai.type = 'button'; lai.onclick = load;
            data = null; than.replaceChildren(el('p', '', 'Chưa đọc được số liệu. Kiểm tra mạng rồi thử lại.'), lai);
        } finally { if (lan === luot) than.classList.remove('sl-dang-tai'); }
    }

    // Ngăn lỗi { ma, n } thành { mã: số }. Chỉ nhận tên tệp có thật trên trang, để không ai mượn bảng này mà viết bậy.
    function locLoi(loi) {
        const tep = new Set(['index', 'so-lieu', ...[...document.querySelectorAll('script[src],link[href]')].map(the => (the.src || the.href).split('?')[0].split('/').pop().replace(/\.\w+$/, ''))]);
        return Object.fromEntries(Object.entries(loi).map(([d, cac]) => {
            const ra = {};
            for (const { ma, n } of Object.values(cac)) { const ten = String(ma).split('_')[0]; if (ten.startsWith('hong-') ? HONG[ten.slice(5)] : tep.has(ten.replace(/^tai-/, '')) || /^(?:tai-)?firebase-[a-z-]+-compat$/.test(ten)) ra[ma] = (ra[ma] || 0) + n; }
            return [d, ra];
        }));
    }
    // Cộng một ô qua các ngày trong kỳ.
    const gop = (nhom, tu) => {
        const tong = new Map();
        for (const [d, cac] of Object.entries(nhom)) if (Number(d.slice(1)) >= tu) for (const [ma, n] of Object.entries(cac)) {
            const cu = tong.get(ma) || { n: 0, cuoi: 0 }; tong.set(ma, { n: cu.n + n, cuoi: Math.max(cu.cuoi, Number(d.slice(1))) });
        }
        return tong;
    };

    function ve({ ngay, loi }) {
        const nay = Dem.homNay(), tu = nay - ky + 1, ds = Array.from({ length: ky }, (_, i) => ({ d: tu + i, n: ngay['d' + (tu + i)]?.nguoi || 0, moi: ngay['d' + (tu + i)]?.moi || 0 }));
        const tong = ds.reduce((a, x) => a + x.n, 0);
        const dau = el('div', 'sl-dau-bang'), hero = el('div', 'sl-hero');
        hero.append(el('span', 'sl-nhan', 'Hôm nay'), el('strong', '', so(ds.at(-1).n)), el('span', 'sl-nhan', 'người vào'));
        const o = (ten, gia, phu) => { const node = el('div', 'sl-o'); node.append(el('span', 'sl-nhan', ten), el('b', '', gia)); if (phu) node.append(el('small', '', phu)); return node; };
        dau.append(hero, o(`Trong ${ky} ngày`, so(tong), 'lượt người, cộng từng ngày'), o('Khách lần đầu', so(ds.reduce((a, x) => a + x.moi, 0)), 'máy chưa từng vào'));
        const ra = [dau];
        if (!tong && !Object.keys(ngay).length) return [...ra, el('p', 'sl-trong', 'Chưa có số nào. Trang bắt đầu đếm từ lúc bản này lên trang thật.')];

        ra.push(el('h2', '', 'Người vào mỗi ngày'), cot(ds), bang('Xem dạng bảng', ['Ngày', 'Người vào', 'Lần đầu'], [...ds].reverse().map(x => [nhan(x.d), so(x.n), so(x.moi)])));

        const dungGi = [...gop(ngay, tu)].filter(([ma]) => TEN[ma]).sort((a, b) => b[1].n - a[1].n);
        ra.push(el('h2', '', 'Mọi người dùng gì'));
        ra.push(dungGi.length ? thanh(dungGi.map(([ma, x]) => [TEN[ma], x.n])) : el('p', '', 'Chưa ai mở phần nào ngoài trang chủ.'));

        ra.push(el('h2', '', 'Lỗi khách gặp'), ...veLoi([...gop(loi, tu)].sort((a, b) => b[1].n - a[1].n)));

        const dauThang = nay - ngayCua(nay).getUTCDate() + 1, moi = Object.entries(ngay).reduce((a, [d, x]) => a + (Number(d.slice(1)) >= dauThang ? x.moi || 0 : 0), 0);
        const dung = moi * MB_KHACH / 1000, phan = Math.min(1, dung / GB), muc = el('div', 'sl-muc'), day = el('i');
        day.style.width = Math.max(phan * 100, dung ? 1 : 0) + '%'; muc.append(day);
        muc.setAttribute('role', 'img'); muc.setAttribute('aria-label', `Khoảng ${Math.round(phan * 100)} phần trăm mức miễn phí`);
        const ghi = el('p', '', `Khoảng ${dung.toLocaleString('vi-VN', { maximumFractionDigits: dung < 1 ? 2 : 1 })} trên ${GB} GB miễn phí của tháng, ước tính từ ${so(moi)} khách lần đầu. Chưa tính người nghe nhạc nền, mỗi bài khoảng 4 MB. `);
        const link = el('a', '', 'Số chính xác ở Firebase'); link.href = 'https://console.firebase.google.com/project/lixi-may-man/usage'; link.target = '_blank'; link.rel = 'noopener';
        ghi.append(link);
        if (phan >= .7) ghi.prepend(el('b', '', phan >= 1 ? 'Có thể đã vượt mức, trang có thể bị tắt. ' : 'Sắp chạm mức. '));
        ra.push(el('h2', '', 'Dung lượng tháng này'), muc, ghi);
        return ra;
    }

    function cot(ds) {
        const dinh = Math.max(...ds.map(x => x.n)), buoc = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 50000, 100000].find(b => b * 4 >= dinh) || Math.ceil(dinh / 4), tran = Math.max(1, Math.ceil(dinh / buoc)) * buoc;
        const khung = el('div', 'sl-bieu'), truc = el('div', 'sl-truc'), vung = el('div', 'sl-vung'), chu = el('div', 'sl-ngay'), meo = el('div', 'sl-meo');
        khung.setAttribute('role', 'group'); khung.setAttribute('aria-label', 'Biểu đồ cột: người vào mỗi ngày'); meo.hidden = true; meo.setAttribute('role', 'status');
        for (let v = 0; v <= tran; v += buoc) { const vach = el('span', '', so(v)); vach.style.bottom = v / tran * 100 + '%'; truc.append(vach); const ke = el('i', 'sl-ke'); ke.style.bottom = v / tran * 100 + '%'; vung.append(ke); }
        const cao = ds.reduce((a, x) => x.n > a.n ? x : a, ds[0]);
        for (const x of ds) {
            const o = el('button', 'sl-cot'), than = el('i'); o.type = 'button'; o.setAttribute('aria-label', `${nhan(x.d)}: ${so(x.n)} người, ${so(x.moi)} lần đầu`);
            than.style.height = x.n / tran * 100 + '%'; o.append(than);
            if (x === cao && x.n) { const dem = el('b', '', so(x.n)); dem.style.bottom = x.n / tran * 100 + '%'; o.append(dem); }
            const hien = () => { meo.replaceChildren(el('b', '', so(x.n) + ' người'), el('span', '', `${nhan(x.d)}, ${so(x.moi)} lần đầu`)); meo.hidden = false; const a = o.getBoundingClientRect(), k = khung.getBoundingClientRect(); meo.style.left = Math.min(k.width - 70, Math.max(70, a.left - k.left + a.width / 2)) + 'px'; };
            o.onpointerenter = o.onfocus = o.onclick = hien; o.onpointerleave = o.onblur = () => { meo.hidden = true; };
            vung.append(o);
        }
        const thua = Math.ceil(ds.length / (innerWidth < 480 ? 4 : 6)); // máy hẹp thì ít nhãn hơn để khỏi dính nhau
        ds.forEach((x, i) => chu.append(el('span', '', (ds.length - 1 - i) % thua ? '' : nhan(x.d))));
        khung.append(truc, vung, chu, meo); return khung;
    }
    function thanh(cac) {
        const bao = el('ul', 'sl-thanh'), dinh = cac[0][1];
        for (const [ten, n] of cac) {
            const dong = el('li'), ray = el('span', 'sl-ray'), day = el('i'); day.style.width = n / dinh * 100 + '%';
            ray.append(day, el('b', '', so(n))); dong.append(el('span', '', ten), ray); bao.append(dong);
        }
        return bao;
    }
    function veLoi(cac) {
        if (!cac.length) return [el('p', '', `Chưa ghi nhận lỗi nào trong ${Math.min(ky, 30)} ngày.`)];
        const dich = ma => {
            const [tep, dong, loai] = ma.split('_');
            if (tep.startsWith('hong-')) return [HONG[tep.slice(5)] || tep, loai === 'Loi' ? 'sai mã, sai tên hoặc mất mạng' : loai];
            if (tep.startsWith('tai-')) return ['Không tải được tệp ' + tep.slice(4), 'mạng yếu hoặc bị chặn'];
            return [`${tep}.js dòng ${dong}`, loai];
        };
        const chep = el('button', 'btn btn-sm', 'Chép danh sách lỗi'); chep.type = 'button';
        chep.onclick = () => navigator.clipboard.writeText(cac.map(([ma, x]) => `${ma}: ${x.n}, lần cuối ${nhan(x.cuoi)}`).join('\n')).then(() => App.showToast('Đã chép. Dán cho Claude để sửa.'), () => App.showToast('Chưa chép được.', 'error'));
        return [...(ky > 30 ? [el('p', '', 'Lỗi chỉ xem 30 ngày gần nhất.')] : []), bang('', ['Chỗ hỏng', 'Số máy', 'Lần cuối'], cac.slice(0, 40).map(([ma, x]) => [dich(ma), so(x.n), nhan(x.cuoi)])), chep];
    }
    function bang(tomTat, dau, dong) {
        const bao = el('div', 'sl-bang'), node = el('table'), hang = el('tr');
        dau.forEach(chu => { const th = el('th', '', chu); th.scope = 'col'; hang.append(th); });
        const dauBang = el('thead'), thanBang = el('tbody'); dauBang.append(hang);
        for (const o of dong) { const tr = el('tr'); o.forEach(x => { const td = el('td', '', Array.isArray(x) ? x[0] : x); if (Array.isArray(x)) td.append(el('small', '', x[1])); tr.append(td); }); thanBang.append(tr); }
        node.append(dauBang, thanBang); bao.append(node);
        if (!tomTat) return bao;
        const goi = el('details', 'sl-goi'); goi.append(el('summary', '', tomTat), bao); return goi;
    }
    return { open() { if (!root) build(); App.showScreen('screen-so-lieu'); load(); } };
})();
window.SoLieu = SoLieu;
