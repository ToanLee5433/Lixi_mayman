// Đếm ẩn danh: mỗi ngày bao nhiêu máy vào trang, mở phần nào, gặp lỗi gì. Xem ở #so-lieu (so-lieu.js).
// Chỉ gửi "cộng một" vào ô của hôm nay ở Realtime Database (thongKe), không kèm tên, mã máy hay nội dung nào.
// Mỗi máy cộng mỗi ô một lần một ngày. Gửi bằng một yêu cầu rời nên không chiếm kết nối của bàn chơi.
const Dem = (() => {
    const NOI = 'https://lixi-may-man-default-rtdb.asia-southeast1.firebasedatabase.app/thongKe/';
    const homNay = (time = Date.now()) => Math.floor((time + 25200000) / 86400000); // số ngày theo giờ Việt Nam, khớp quy tắc máy chủ
    // Không đếm bản chạy thử, máy tự động và người đã bật "đừng theo dõi".
    const dem = /^lixi-may-man\.(?:web\.app|firebaseapp\.com)$/.test(location.hostname) && !navigator.webdriver &&
        navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl && !/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent);
    const KEY = 'lixi-dem';
    // Danh sách ô, chép y trong database.rules.json: máy chủ từ chối tên lạ để không ai nhồi được dữ liệu rác. Thêm phần mới thì sửa cả hai nơi.
    const MUC = /^(nguoi|moi|da-cai|boc|anh-tet|man-hinh-tv|tao-phong|vao-phong|man-(host-create|player-join|host-dashboard|cho-mo|game-wheel|game-envelope|game-scratch|result|gui|nhan|giat|cay|giao-thua|so-loc|history|stats|moi)|tro-(hub|duxuan|dechay|vedoan|gopqua|nguphuc|chencho|tienlen|lacuoi|baucua|loto|oanquan|nhip|dovui|nguqua|xinchu|lich|boclich|phaohoa|phao|soi))$/;
    const MOT = { '.sv': { increment: 1 } };
    let so = { ngay: 0, da: [] }, cho = {}, hen = 0, lanDau = false;
    try {
        lanDau = !Object.keys(localStorage).some(key => key.startsWith('lixi'));
        so = JSON.parse(localStorage.getItem(KEY)) || so;
    } catch { /* máy chặn lưu trữ thì chỉ nhớ trong tab này */ }

    function gui() {
        clearTimeout(hen); hen = 0;
        const viec = cho; cho = {};
        for (const [o, muc] of Object.entries(viec)) {
            if (o.startsWith('ngay/')) them(o, muc).catch(() => {});
            else for (const ma of Object.keys(muc)) ghiLoi(o, ma);
        }
    }
    const them = (o, body) => fetch(NOI + o + '.json?print=silent&x-http-method-override=PATCH', { method: 'POST', keepalive: true, credentials: 'omit', body: JSON.stringify(body) });
    // Mỗi ngày chỉ có 100 ngăn lỗi (o0 đến o99). Ngăn đã có lỗi khác thì thử ngăn kế, tối đa bốn lần.
    async function ghiLoi(o, ma) {
        let ngan = 7;
        for (const chu of ma) ngan = (ngan * 31 + chu.charCodeAt(0)) % 100003;
        try { for (let i = 0; i < 4; i++) if ((await them(o, { ['o' + (ngan + i) % 100]: { ma, n: MOT } })).ok) return; } catch { /* mất mạng thì thôi */ }
    }
    function cong(loai, muc) {
        if (!dem) return;
        const ngay = homNay(), o = loai + '/d' + ngay, khoa = o[0] + muc;
        if (so.ngay !== ngay) so = { ngay, da: [] };
        if (so.da.includes(khoa) || so.da.length > 150) return;
        so.da.push(khoa);
        try { localStorage.setItem(KEY, JSON.stringify(so)); } catch { /* như trên */ }
        (cho[o] ||= {})[muc] = MOT;
        hen ||= setTimeout(gui, 2500);
    }
    const ghi = muc => { if (MUC.test(muc)) cong('ngay', muc); };
    const gon = (text, tru) => String(text || '').replace(/[^A-Za-z-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || tru;
    // Lỗi chỉ ghi tên tệp, số dòng và loại lỗi. Câu báo lỗi có thể dính tên người nên không gửi.
    function loi(tep, dong, loai) {
        const ma = String(tep).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^[^a-z]+/, '').slice(0, 30);
        if (ma.length > 1) cong('loi', ma + '_' + Math.min(99999, Math.max(0, Math.trunc(dong) || 0)) + '_' + gon(loai, 'Loi'));
    }
    const hong = (viec, error) => { if (error?.name !== 'AbortError') loi('hong-' + viec, 0, error?.code || 'Loi'); };

    // Tên tệp của chính trang; mã của tiện ích trình duyệt hay app khác chèn vào thì bỏ qua.
    const tepNha = dia => {
        try {
            const url = new URL(dia);
            if (url.origin === location.origin) return url.pathname === '/' ? 'index' : url.pathname.split('/').pop().replace(/\.\w+$/, '');
            return url.hostname === 'www.gstatic.com' && url.pathname.split('/').pop().replace(/\.\w+$/, '');
        } catch { return ''; }
    };
    addEventListener('error', event => {
        if (event instanceof ErrorEvent) {
            const tep = tepNha(event.filename);
            if (tep) loi(tep, event.lineno, event.error?.name || 'Error');
        } else if (/^(?:SCRIPT|LINK)$/.test(event.target?.tagName)) {
            const tep = tepNha(event.target.src || event.target.href);
            if (tep && navigator.onLine) loi('tai-' + tep, 0, 'KhongTai');
        }
    }, true);
    addEventListener('unhandledrejection', ({ reason }) => {
        const [, dia, dong] = String(reason?.stack || '').match(/(https?:\/\/[^\s()]+?):(\d+):\d+/) || [], tep = dia && tepNha(dia);
        if (tep) loi(tep, dong, reason.code || reason.name || 'Error');
    });

    // Màn nào được mở thì cộng cho màn đó. Trò trong Hội xuân tính riêng từng trò.
    let man = '', tro = '';
    function xem() {
        const id = document.body.dataset.screen || '', view = document.getElementById('screen-hoi')?.dataset.view || '';
        if (id === 'screen-hoi' ? id === man && view === tro : id === man) return;
        man = id; tro = view;
        ghi(id === 'screen-hoi' ? 'tro-' + view : 'man-' + id.slice(7));
    }
    function bat() {
        ghi('nguoi');
        if (lanDau) ghi('moi');
        if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) ghi('da-cai');
        const doi = new MutationObserver(xem), hoi = document.getElementById('screen-hoi');
        doi.observe(document.body, { attributes: true, attributeFilter: ['data-screen'] });
        if (hoi) doi.observe(hoi, { attributes: true, attributeFilter: ['data-view'] });
        for (const [id, muc] of [['photo-dialog', 'anh-tet']]) {
            const hop = document.getElementById(id);
            if (hop) new MutationObserver(() => { if (hop.open) ghi(muc); }).observe(hop, { attributes: true, attributeFilter: ['open'] });
        }
        new MutationObserver(() => { if (document.documentElement.classList.contains('dang-chieu')) ghi('man-hinh-tv'); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        xem();
    }
    if (dem) { bat(); addEventListener('pagehide', gui); document.addEventListener('visibilitychange', () => { if (document.hidden) gui(); }); }

    // Màn số liệu chỉ tải khi có người mở.
    let tai;
    const moSoLieu = () => (tai ||= Promise.all(['link', 'script'].map(ten => new Promise((xong, hongTai) => {
        const the = document.createElement(ten);
        if (ten === 'link') { the.rel = 'stylesheet'; the.href = 'so-lieu.css?v=khach1'; } else the.src = 'so-lieu.js?v=soi5';
        the.onload = xong; the.onerror = hongTai; document.head.append(the);
    })))).then(() => window.SoLieu.open(), () => { tai = null; App.showToast('Chưa mở được số liệu. Kiểm tra mạng rồi thử lại.', 'error'); });
    const tuDiaChi = () => { if (location.hash === '#so-lieu') moSoLieu(); };
    document.addEventListener('click', event => { if (event.target.closest('[data-so-lieu]')) { document.querySelector('dialog[open]')?.close(); moSoLieu(); } });
    addEventListener('hashchange', tuDiaChi);
    addEventListener('DOMContentLoaded', tuDiaChi);
    return { ghi, loi, hong, homNay, NOI, MUC, lanDau };
})();
window.Dem = Dem;
