// Cài web lên màn hình chính và giữ trang trong máy (sw.js) để mở được khi mất mạng.
(() => {
    const ua = navigator.userAgent;
    const trongUngDung = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\/|TikTok|musical_ly/i.test(ua);
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const daCai = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const kho = {
        doc() { try { return localStorage.getItem('lixi-cai-an'); } catch { return null; } },
        ghi() { try { localStorage.setItem('lixi-cai-an', '1'); } catch { /* bị chặn thì lần sau hỏi lại */ } }
    };
    let loiMoi = null, dai = null;

    // Người đã cài thì giữ sẵn cả hình của những màn chưa mở. Danh sách do tools/prepare-hosting.cjs viết ra.
    const hinhCaTrang = () => fetch('art/giu.json').then(r => r.ok ? r.json() : []).catch(() => []);

    async function giuTrang(caHinh) {
        if (!('serviceWorker' in navigator)) return;
        const sw = (await navigator.serviceWorker.ready).active;
        const kho = document.documentElement.dataset.kho;
        const tep = performance.getEntriesByType('resource').map(e => e.name)
            .filter(ten => ten.startsWith(location.origin + '/') || (kho && ten.startsWith(kho)));
        sw?.postMessage({ viec: 'giu', tep: caHinh ? tep.concat(await hinhCaTrang()) : tep });
    }

    function batDauGiu() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('sw.js').then(() => giuTrang(daCai)).catch(() => { });
    }
    const luc = () => (window.requestIdleCallback || setTimeout)(batDauGiu);
    if (document.readyState === 'complete') luc(); else addEventListener('load', luc, { once: true });

    function cachLam(google) {
        if (trongUngDung) return {
            mo: google ? 'Google không cho đăng nhập bên trong Zalo, Facebook. Mở trang bằng trình duyệt là được:' : 'Bạn đang mở trong Zalo, Facebook hoặc một ứng dụng khác nên chưa cài được.',
            buoc: ['Chạm nút ⋯ ở góc trên.', 'Chọn “Mở bằng trình duyệt” (Chrome hoặc Safari).', google ? 'Ở đó, chạm “Tiếp tục với Google” lần nữa.' : 'Ở đó, chạm “Cài lên máy” lần nữa.'],
            chep: true
        };
        if (ios) return {
            mo: 'iPhone và iPad cài qua nút Chia sẻ:',
            buoc: ['Chạm nút Chia sẻ (ô vuông có mũi tên đi lên).', 'Kéo xuống, chọn “Thêm vào Màn hình chính”.', 'Chạm “Thêm”. Biểu tượng chú dê sẽ nằm cạnh các ứng dụng.']
        };
        return {
            mo: 'Cài từ trình đơn của trình duyệt:',
            buoc: ['Mở trình đơn ⋮ của trình duyệt.', 'Chọn “Cài đặt ứng dụng” hoặc “Thêm vào màn hình chính”.', 'Nếu không thấy, hãy mở trang bằng Chrome hoặc Edge.']
        };
    }

    function huongDan(google = false) {
        const { mo, buoc, chep } = cachLam(google);
        const box = document.createElement('dialog');
        box.className = 'festival-dialog cai-hop';
        box.setAttribute('aria-labelledby', 'cai-ten');
        box.innerHTML = '<img src="art/icon-192.png" width="192" height="192" alt=""><h2 id="cai-ten"></h2><p></p><ol></ol>' +
            (chep ? '<button type="button" class="btn btn-gold btn-block" data-chep>Sao chép địa chỉ trang</button>' : '') +
            '<form method="dialog"><button class="btn btn-outline btn-block">Đã hiểu</button></form>';
        box.querySelector('h2').textContent = google ? 'Mở bằng trình duyệt' : 'Cài Lì Xì lên máy';
        box.querySelector('p').textContent = mo;
        box.querySelector('ol').append(...buoc.map(chu => Object.assign(document.createElement('li'), { textContent: chu })));
        const nutChep = box.querySelector('[data-chep]');
        if (nutChep) nutChep.onclick = () => {
            // Đang đứng ở link mời hay link quà mà chép mỗi trang chủ thì ra trình duyệt ngoài là mất dấu.
            const dia = google && (location.search || /^#(bao|giat|cay|nha)=/.test(location.hash)) ? location.href : location.origin + '/';
            (navigator.clipboard ? navigator.clipboard.writeText(dia) : Promise.reject())
                .then(() => { nutChep.textContent = 'Đã sao chép'; })
                .catch(() => { nutChep.textContent = dia; });
        };
        box.addEventListener('close', () => box.remove(), { once: true });
        document.body.append(box);
        box.showModal();
    }

    async function caiDat() {
        if (!loiMoi) return huongDan();
        const moi = loiMoi;
        loiMoi = null; // mỗi lời mời của trình duyệt chỉ dùng được một lần
        moi.prompt();
        await moi.userChoice;
    }

    function boNut() {
        dai?.remove();
        dai = null;
        document.querySelectorAll('[data-cai]').forEach(nut => { nut.hidden = true; });
    }

    function hienDai() {
        const sau = document.querySelector('.chan-cho'); // cuối trang: chen vào giữa thì trang nhảy đúng lúc khách sắp bấm
        if (dai || daCai || kho.doc() || !sau || !(loiMoi || ios || trongUngDung)) return;
        dai = document.createElement('aside');
        dai.className = 'cai-dai';
        dai.innerHTML = '<img src="art/icon-192.png" width="192" height="192" alt=""><p><b>Cài Lì Xì lên máy</b><span>Mở một chạm, mất sóng vẫn vào được.</span></p>' +
            '<button type="button" class="btn btn-sm btn-gold" data-cai>Cài</button><button type="button" class="cai-dong" aria-label="Ẩn lời mời cài">✕</button>';
        dai.querySelector('.cai-dong').onclick = () => { kho.ghi(); dai.remove(); dai = null; };
        sau.before(dai);
    }

    window.Cai = { trongUngDung, moNgoai: () => huongDan(true) };
    if (trongUngDung) document.getElementById('auth-nho').hidden = false;
    document.addEventListener('click', event => { if (event.target.closest('[data-cai]')) caiDat(); });
    if (daCai) return boNut();
    addEventListener('beforeinstallprompt', event => { event.preventDefault(); loiMoi = event; hienDai(); });
    addEventListener('appinstalled', () => { loiMoi = null; kho.ghi(); boNut(); giuTrang(true); });
    hienDai();
})();
