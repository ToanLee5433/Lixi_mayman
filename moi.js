/* ============================================
   Thẻ mời. Ai mở link mời thì thấy ngay đúng bàn hay đúng phòng đó, chỉ điền tên rồi vào thẳng.
   ?room=7 số là phòng lì xì, ?hoi=trò&ban=6 chữ là bàn chơi. Địa chỉ được giữ tới khi vào xong,
   nên lỡ tải lại trang cũng không mất lời mời; đang ngồi bàn mà tải lại thì tự về đúng ghế cũ.
   ============================================ */
const Moi = (() => {
    const TRO = {
        tienlen: { ten: 'Tiến lên miền Nam', goc: 'baiBan', ghe: 4, hinh: 'art/3d/bai-quat-tl.webp?v=la1', co: [480, 326] },
        lacuoi: { ten: 'Lá Cuối', goc: 'baiBan', ghe: 6, hinh: 'art/3d/bai-quat-lc.webp?v=la1', co: [480, 326] },
        gopqua: { ten: 'Gộp quả', goc: 'hoiBan', ghe: 8, hinh: 'art/3d/q-duahau.webp?v=tro4', co: [200, 200] },
        dechay: { ten: 'Mẹ đếm tới ba!', goc: 'choiBan', ma: 'chay', ghe: 8, hinh: 'art/3d/chay-bia.webp?v=me1', co: [960, 720], bia: true },
        vedoan: { ten: 'Vẽ đoán Tết', goc: 'choiBan', ma: 've', ghe: 8, hinh: 'art/3d/ve-bia.webp?v=ve1', co: [960, 720], bia: true },
        duxuan: { ten: 'Du xuân rước lộc', goc: 'choiBan', ma: 'xuan', ghe: 8, hinh: 'art/3d/xuan-bia.webp?v=xuan3', co: [960, 720], bia: true, loai: 'làng' },
        phao: { ten: 'Nổ Như Pháo', goc: 'phaoBan', ghe: 6, hinh: 'art/3d/phao-bia.webp?v=1', co: [960, 720], bia: true, loai: 'mâm' },
        loto: { ten: 'Lô tô', goc: 'choiBan', ma: 'loto', ghe: 8, hinh: 'art/3d/i-loto.webp?v=gam1', co: [360, 360] },
        baucua: { ten: 'Bầu cua', goc: 'choiBan', ma: 'baucua', ghe: 8, hinh: 'art/3d/i-batlac.webp?v=gam1', co: [360, 360] },
        oanquan: { ten: 'Ô ăn quan', goc: 'choiBan', ma: 'oanquan', ghe: 8, hinh: 'art/3d/i-banquan.webp?v=gam1', co: [360, 360] },
        dovui: { ten: 'Đố vui Tết', goc: 'choiBan', ma: 'dovui', ghe: 8, hinh: 'art/3d/i-dovui.webp?v=gam1', co: [360, 360] },
        chencho: { ten: 'Chen Chợ Tết', goc: 'chenBan', ghe: 4, hinh: 'art/3d/cc-bia.webp?v=chen1', co: [960, 720], bia: true }
    };
    const PHONG = { ten: 'Phòng lì xì', hinh: 'art/3d/i-boc.webp?v=gam1', co: [360, 360], loai: 'phòng' };
    const NGOI = 'lixi-dang-ngoi', vaoTro = {}, dungBan = ma => /^[A-HJ-NP-Z]{6}$/.test(ma), dungPhong = ma => /^\d{6,7}$/.test(ma);
    const $ = id => document.getElementById(id), active = () => $('screen-moi').classList.contains('active');

    // ---------- Đọc link và mã ----------
    /** Hiểu link hay mã khách dán vào: { k: 'phong' | tên trò | 'ban' (chưa rõ trò) | 'the' (link có dấu #), ma } */
    function hieu(chu) {
        chu = String(chu || '').trim();
        const link = chu.match(/https?:\/\/\S+/)?.[0];
        if (link) {
            let url; try { url = new URL(link); } catch { return null; }
            const ma = url.searchParams.get('room') || '', tro = url.searchParams.get('hoi'), ban = (url.searchParams.get('ban') || '').toUpperCase();
            if (dungPhong(ma)) return { k: 'phong', ma };
            if (TRO[tro] && dungBan(ban)) return { k: tro, ma: ban };
            return /^#(bao|giat|cay|nha)=/.test(url.hash) ? { k: 'the', ma: url.hash } : null;
        }
        const so = chu.match(/(?<!\d)\d{7}(?!\d)/)?.[0] || (dungPhong(chu.replace(/\s/g, '')) ? chu.replace(/\s/g, '') : '');
        if (so) return { k: 'phong', ma: so };
        const ban = chu.toUpperCase().replace(/[\s-]/g, '');
        return dungBan(ban) ? { k: 'ban', ma: ban } : null;
    }
    const link = (h => h?.k === 'the' ? null : h)(hieu(location.href)); // link lúc mở trang

    // ---------- Địa chỉ và chỗ đang ngồi ----------
    const diaChi = duoi => { if (location.search !== duoi) history.replaceState(history.state, '', location.pathname + duoi); };
    const nho = chu => { try { if (chu) sessionStorage.setItem(NGOI, chu); else sessionStorage.removeItem(NGOI); } catch { /* Tải lại thì điền tên lần nữa. */ } };
    const cho = () => { try { return sessionStorage.getItem(NGOI); } catch { return ''; } };
    let dangNgoi = '';
    /** Vừa ngồi vào bàn, hoặc bàn vừa đổi trò: địa chỉ trang thành link của chính bàn này. */
    function ngoi(tro, ma) { dangNgoi = ma; nho(tro + ':' + ma); diaChi('?' + new URLSearchParams({ hoi: tro, ban: ma })); }
    function roi(ma) { if (!dangNgoi || (ma && ma !== dangNgoi)) return; dangNgoi = ''; nho(''); diaChi(''); }
    /** Địa chỉ chỉ được giữ link bàn, link phòng khi còn ở thẻ mời (kể cả ghé đăng nhập) hay còn ngồi trong bàn đó.
     *  Rời bằng lối nào cũng vậy: logo, thanh trên, nút lùi về mục lịch sử cũ còn chép link. */
    function soat() {
        const q = new URLSearchParams(location.search), ma = q.get('room') || q.get('ban'), man = document.body.dataset.screen;
        if (!ma && !the && q.has('hoi') && man && man !== 'screen-hoi') return diaChi(''); // đã ra khỏi trò thì bỏ tên trò
        if (!ma || the?.dang) return; // đang vào thì vao() tự lo
        if (the && (man === 'screen-moi' || man === 'screen-auth')) return;
        if (the) return dong();
        if (dangNgoi !== ma || (man !== 'screen-hoi' && !document.body.classList.contains('gop-dang-choi'))) diaChi('');
    }

    // ---------- Thẻ ----------
    let the = null, tat = null;
    const tenCu = k => { let ten = ''; try { ten = vaoTro[k]?.ten() || preferences.getItem('lixi-last-name') || ''; } catch { /* chưa có tên */ } const u = App.currentUser; return ten || (u && !u.isAnonymous && u.displayName) || ''; };
    const nguoi = (list, o) => { // ai đang ngồi: vài chữ cái đầu và một câu
        const hop = $('moi-ngoi'); hop.hidden = !list.length; if (!list.length) return;
        hop.querySelector('span').replaceChildren(...list.slice(0, 5).map(n => { const i = document.createElement('i'); i.textContent = [...n][0].toUpperCase(); return i; }));
        hop.querySelector('b').textContent = (list.length > 2 ? list.slice(0, 2).join(', ') + ' và ' + (list.length - 2) + ' người nữa' : list.join(' và ')) + (list.length >= o.ghe ? ' đã ngồi kín' : ' đang ngồi chờ');
    };
    function ve() {
        const { k, ma } = the, o = TRO[k] || PHONG, loai = o.loai || 'bàn', phong = k === 'phong', man = $('screen-moi');
        man.innerHTML = `<button type="button" class="back-btn" id="moi-ve">Trang chủ</button>
            <div class="khung moi-the"><img class="moi-hinh${o.bia ? ' moi-bia' : ''}" src="${o.hinh}" width="${o.co[0]}" height="${o.co[1]}" alt="">
                <p class="moi-ai" id="moi-ai">${phong ? 'Có người mời bạn bóc lì xì' : `Bạn được mời vào ${loai}`}</p><h1 id="moi-tieu">${phong ? 'Phòng lì xì' : o.goc === 'baiBan' && !the.biet ? 'Bàn bài' : o.ten}</h1><p class="moi-ma">Mã ${loai} <b>${ma}</b></p>
                <p class="moi-ngoi" id="moi-ngoi" hidden><span aria-hidden="true"></span><b></b></p>
                <form id="moi-form" novalidate><label for="moi-ten">Tên của bạn</label><input class="input-field" id="moi-ten" maxlength="20" autocomplete="nickname" enterkeyhint="go" placeholder="Ví dụ: Tí nhà bà Tư">
                    <p class="moi-loi" id="moi-loi" role="alert"></p><button type="submit" class="btn btn-gold btn-lg btn-block" id="moi-vao"></button>
                    <button type="button" class="text-button" id="moi-google" hidden>Đăng nhập Google rồi vào</button></form>
                <p class="moi-ghi" id="moi-ghi">${phong ? 'Không cần tài khoản. Chủ phòng thấy tên bạn điền.' : `Không cần tài khoản. Người cùng ${loai} thấy tên và điểm của bạn.`}</p></div>`;
        $('moi-ten').value = tenCu(k); nut();
        $('moi-ve').onclick = () => { dong(); App.showScreen('screen-home'); };
        $('moi-ten').oninput = () => { $('moi-loi').textContent = ''; };
        $('moi-vao').onmousedown = event => event.preventDefault(); // giữ bàn phím tới lúc bấm xong, kẻo trang dịch làm trượt nút
        $('moi-form').onsubmit = event => { event.preventDefault(); vao(); };
        $('moi-google').onclick = () => { try { preferences.setItem('lixi-last-name', $('moi-ten').value.trim()); } catch { /* điền lại sau */ } App.requireAccount('screen-moi'); };
    }
    const nut = ban => { const b = $('moi-vao'), o = TRO[the.k] || PHONG; b.disabled = !!ban; b.textContent = ban || (the.k === 'phong' ? 'Vào bóc lì xì' : 'Vào ' + (o.loai || 'bàn') + (o.goc === 'baiBan' && the.biet ? ' ' + o.ten : '')); };
    const loi = text => { $('moi-loi').textContent = text; };
    /** Bàn không còn: nói rõ rồi mở lối khác, đừng để khách đứng trước cái nút bấm hoài không được. */
    function het(text) {
        const { k } = the, o = TRO[k]; tat?.(); $('moi-ai').textContent = 'Tiếc quá'; $('moi-ngoi').hidden = true; $('moi-ghi').textContent = text;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-gold btn-lg btn-block'; b.textContent = `Tự mở ${o.loai || 'bàn'} mới`;
        b.onclick = () => { dong(); Hoi.open(k); }; $('moi-form').replaceWith(b);
    }
    function mo(moi) {
        dong(true); the = { ...moi, luot: Symbol() }; ve(); App.showScreen('screen-moi'); if (TRO[the.k]) xem(); else bia();
    }
    // Phòng lì xì: đọc bìa thư mời để khách biết đúng phòng nào. Nối sẵn luôn nên bấm vào cũng nhanh hơn.
    async function bia() {
        const { luot, ma } = the, con = () => the?.luot === luot && !the.dang;
        if (ma.length !== 7) return;
        try {
            await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously(); await window.loadFairDb();
            const b = (await Fair.cover(ma).get()).data();
            if (!b || !con()) return;
            $('moi-ai').textContent = 'Bạn được mời bóc lì xì'; $('moi-tieu').textContent = b.name;
            if (b.limit) $('moi-ghi').textContent = 'Có ' + b.limit + ' bao, ai nhanh thì được. Không cần tài khoản.';
        } catch { /* mạng chập chờn: thẻ vẫn dùng được */ }
    }
    function dong(giu) { tat?.(); tat = null; the = null; if (!giu) { nho(''); diaChi(''); } }

    // Nhìn vào bàn trước khi ngồi: còn mở không, trò gì, ai đang ngồi.
    async function xem() {
        const { luot, ma } = the, con = () => the?.luot === luot;
        try {
            await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously(); if (!con()) return;
            // Đọc bằng REST: khách còn đang cầm thẻ thì chưa chiếm chỗ nào trong 100 chỗ nối, bàn kín chỗ vẫn xem được ai đang ngồi.
            const o = TRO[the.k], doc = phan => RoomService.rest(o.goc + '/' + ma + '/' + phan);
            // Bàn bài, mâm pháo, sạp chợ ghi ghế chủ ở ô `lai`; bàn khác thì ghế nhỏ số nhất là chủ.
            const bai = o.goc === 'baiBan';
            const [tao, loai, lai, dau] = await Promise.all([doc('tao'), doc(bai ? 'luat/g' : 'tro'), doc('lai').catch(() => null), doc('ghe').catch(() => null)]);
            if (!con() || the.dang) return;
            if (!tao) return het('Bàn này đã dọn, hoặc link bị cụt mất chữ. Bạn mở bàn khác rồi rủ lại cả nhóm nhé.');
            // Link cũ có thể ghi sai trò, hoặc chủ bàn vừa đổi trò: tin theo dữ liệu của bàn.
            const that = Object.keys(TRO).find(k => TRO[k].goc === o.goc && (k === loai || TRO[k].ma === loai));
            if (that && (that !== the.k || bai)) { const ten = $('moi-ten').value; the.biet = true; if (that !== the.k) diaChi('?' + new URLSearchParams({ hoi: that, ban: ma })); the.k = that; ve(); if (ten) $('moi-ten').value = ten; }
            const nghe = all => {
                if (!con() || !$('moi-ngoi')) return;
                all ||= {};
                const chu = all[lai ?? Math.min(...Object.keys(all).filter(i => all[i]).map(Number))];
                if (chu?.n && chu.u !== auth.currentUser?.uid) $('moi-ai').textContent = 'Bạn được mời vào ' + (TRO[the.k].loai || 'bàn') + ' của ' + String(chu.n).slice(0, 20);
                nguoi(Object.values(all).filter(s => s?.n && s.on !== false && s.u !== auth.currentUser?.uid).map(s => String(s.n).slice(0, 20)), TRO[the.k]);
            };
            nghe(dau);
            // Ba giây xem lại một lần: ai mới ngồi vào, chủ bàn có vừa đổi giữa Tiến lên và Lá Cuối không.
            const xemLai = setInterval(async () => {
                if (!con()) return clearInterval(xemLai);
                if (document.hidden || the.dang) return;
                const [ghe, moi] = await Promise.all([doc('ghe'), bai ? doc('luat/g') : null]).catch(() => []);
                if (!con() || the.dang || ghe === undefined) return;
                if (bai && moi !== the.k && TRO[moi]?.goc === 'baiBan') { const ten = $('moi-ten').value; the.k = moi; ve(); $('moi-ten').value = ten; $('moi-ghi').textContent = `Chủ bàn vừa đổi sang ${TRO[moi].ten}.`; diaChi('?' + new URLSearchParams({ hoi: moi, ban: ma })); }
                nghe(ghe);
            }, 3000);
            tat = () => { clearInterval(xemLai); tat = null; };
        } catch (error) {
            if (con() && !the.dang && /permission|rest-401/i.test(error?.code || error?.message || '')) het('Bàn này mở đã hơn một ngày nên đóng rồi. Bạn mở bàn mới nhé.');
            // Mạng chập chờn thì thôi, khách vẫn điền tên được; bấm vào sẽ báo rõ.
        }
    }
    async function vao() {
        const luot = the.luot, { k, ma } = the, con = () => the?.luot === luot && active(), ten = $('moi-ten').value.normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
        if (!ten) { loi('Cho xin cái tên để cả nhà biết ai vào.'); $('moi-ten').focus(); return; }
        if (!navigator.onLine) return loi('Máy đang mất mạng. Có mạng lại rồi bấm vào nhé.');
        the.dang = true; loi(''); nut('Đang vào…'); $('moi-google').hidden = true;
        try {
            if (k === 'phong') {
                await App.joinRoom({ ten, ma, con, nut: $('moi-vao'), giup: $('moi-ghi') });
                if (the?.luot === luot && !active()) { dong(true); diaChi(''); }
            } else {
                await vaoTro[k].vao(ma, ten, con);
                if (the?.luot === luot && !active()) { try { preferences.setItem('lixi-last-name', ten); } catch { /* lần sau điền lại */ } dong(true); soat(); }
            }
        } catch (error) {
            if (!con()) { if (the?.luot === luot) { the.dang = false; nut(); soat(); } return; } // khách đã bỏ đi giữa chừng
            const chu = /[À-ỹ]/.test(error?.message || '') ? error.message : 'Chưa vào được. Kiểm tra mạng rồi bấm lại nhé.';
            the.dang = false; nut(); if (/Thử lại nhé/.test(chu)) $('moi-vao').textContent = 'Thử lại'; loi(chu); $('moi-google').hidden = !(k === 'phong' && /Google/.test(chu));
        }
    }

    /** Mỗi trò báo cách vào bàn của mình: { ten(): tên đang nhớ, vao(ma, ten, con): ngồi vào rồi mở màn của trò; con() sai nghĩa là khách đã bỏ đi }. */
    function them(tro, cach) { vaoTro[tro] = cach; }
    /** Khách tự dán mã bàn 6 chữ mà không nói trò nào: hỏi hết các nơi giữ bàn. */
    async function timBan(ma) {
        await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously();
        // Hỏi bằng REST để tìm bàn không cần chỗ nối. Bàn chen chợ chỉ đọc được từng phần, nên hỏi đúng ô giờ mở.
        const hoi = duong => RoomService.rest(duong).catch(() => null);
        const thay = await Promise.all(['baiBan', 'hoiBan', 'choiBan', 'phaoBan'].map(goc => hoi(goc + '/' + ma)));
        const cho = await hoi('chenBan/' + ma + '/tao');
        if (thay[0]?.tao) return thay[0].luat?.g || 'tienlen';
        if (thay[1]?.tao) return 'gopqua';
        if (cho) return 'chencho';
        if (thay[3]?.tao) return 'phao';
        return thay[2]?.tao ? Object.keys(TRO).find(k => TRO[k].ma === thay[2].tro) : null;
    }
    /** Mở đúng chỗ theo link hay mã khách dán. Trả về lời báo lỗi, hoặc '' khi đã mở. */
    async function moTheo(chu) {
        const h = hieu(chu); if (!h) return 'Chưa đọc được link hay mã này. Bạn chép lại nguyên link người ta gửi nhé.';
        if (h.k === 'the') { location.hash = h.ma; location.reload(); return ''; }
        let k = h.k; if (k === 'ban') { try { k = await timBan(h.ma); } catch { return 'Chưa tìm được bàn. Kiểm tra mạng rồi thử lại nhé.'; } if (!k) return 'Không có bàn nào mang mã ' + h.ma + '. Bạn hỏi lại người mời nhé.'; }
        diaChi('?' + (k === 'phong' ? 'room=' + h.ma : new URLSearchParams({ hoi: k, ban: h.ma }))); mo({ k, ma: h.ma }); return '';
    }
    document.addEventListener('DOMContentLoaded', () => {
        // Rời thẻ bằng lối khác (thanh trên, nút lùi) cũng nhả chỗ nối.
        new MutationObserver(() => { if (!active()) tat?.(); }).observe($('screen-moi'), { attributes: true, attributeFilter: ['class'] });
        if (link) { mo(link); if (cho() === link.k + ':' + link.ma && $('moi-ten').value) vao(); } // đang ngồi mà lỡ tải lại: về đúng ghế cũ
        else setTimeout(soat); // địa chỉ cụt hay mã sai: dọn sau khi hoi.js đã đọc tên trò trong địa chỉ
        new MutationObserver(soat).observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
        addEventListener('popstate', () => setTimeout(soat)); // chạy sau khi lui.js và trò chơi đã đổi màn xong
        setTimeout(() => document.documentElement.classList.remove('cho-link'));
    });
    return { them, ngoi, roi, hieu, moTheo, mo, get link() { return link; }, get the() { return the; } };
})();
if (typeof module !== 'undefined') module.exports = Moi;
