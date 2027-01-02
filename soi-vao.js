// Cửa vào "Sói Về Ăn Tết": trò nặng gần 280 KB mã, nên chỉ tải khi có người mở trò hay cầm link mời.
// Tệp nào của trò đổi thì tăng số ?v= ở đây (soi-tho.js cũng ghi số của soi-core.js và soi-may.js).
const SoiVao = (() => {
    const TEP = ['soi-core.js?v=12', 'soi-may.js?v=6', 'soi-ban.js?v=6', 'soi-giong-moc.js?v=4', 'soi-am.js?v=2', 'soi-san.js?v=3', 'soi-lap.js?v=10', 'soi.js?v=16'];
    let dang = null;
    const the = (ten, dat) => new Promise((ok, hong) => {
        const o = Object.assign(document.createElement(ten), dat, { onload: ok, onerror: () => { o.remove(); hong(new Error('Chưa tải được trò. Kiểm tra mạng rồi thử lại nhé.')); } });
        document.head.append(o);
    });
    const daCo = new Set();
    const mot = async (ten, dat, khoa) => { if (daCo.has(khoa)) return; await the(ten, dat); daCo.add(khoa); };
    /** Tải cả trò, một lần cho mỗi phiên; hỏng giữa chừng thì lần sau chỉ tải phần còn thiếu. */
    const nap = () => dang ||= (async () => {
        TEP.forEach(src => { if (!daCo.has(src)) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href: src })); });
        const css = mot('link', { rel: 'stylesheet', href: 'soi.css?v=13' }, 'css');
        for (const src of TEP) await mot('script', { src, async: false }, src);
        await css;
    })().catch(error => { dang = null; throw error; });

    function cho(stage) {
        stage.innerHTML = '<p class="hoi-note" role="status">Đang mở cổng làng…</p>';
        const con = () => document.getElementById('screen-hoi').dataset.view === 'soi' && stage.firstElementChild?.matches('[role=status]');
        nap().then(() => { if (con()) Soi.sanh(stage); }, error => {
            if (!con()) return;
            stage.innerHTML = '<p class="hoi-note" role="status"></p><button type="button" class="btn btn-gold">Thử lại</button>';
            stage.firstElementChild.textContent = error.message; stage.querySelector('button').onclick = () => cho(stage);
        });
    }
    // Chạm vào sạp là bắt đầu tải, khỏi đợi nhấc tay.
    document.addEventListener('pointerdown', e => { if (e.target.closest?.('[data-hoi=soi]')) nap().catch(() => { /* Màn trò sẽ báo. */ }); }, { passive: true });

    // Tải xong thì soi.js tự đăng ký lại hai chỗ này bằng bản thật.
    Hoi.add('soi', 'Sói Về Ăn Tết', cho, () => '<div class="chay-bien"><button data-hoi="soi"><img class="chay-bia" src="art/3d/soi-bia.webp?v=2" width="960" height="720" alt="" loading="lazy"><span><strong>Sói Về Ăn Tết</strong><em>Ma Sói ngày Tết: ai là sói đội lốt khách?</em></span></button></div>');
    Moi.them('soi', {
        ten: () => { try { return JSON.parse(localStorage.getItem('lixi-soi-v1'))?.ten || ''; } catch { return ''; } },
        async vao(...o) { await nap(); return Moi.cach('soi').vao(...o); }
    });
    /** Làng còn mở không: hỏi thẳng máy chủ, khỏi tải trò (ô nhập mã chung hỏi cả những mã không phải của Sói). Địa chỉ khớp soi-ban.js. */
    async function coLang(ma) {
        let may = 'https://lixi-masoi.lixi-may-man.workers.dev';
        if (['localhost', '127.0.0.1'].includes(location.hostname)) { may = `http://${location.hostname}:8787`; try { may = localStorage.getItem('lixi-soi-may') || may; } catch { /* Giữ địa chỉ mặc định. */ } }
        const res = await fetch(may + '/co/' + ma, { signal: AbortSignal.timeout?.(7000) }); return res.ok && !!(await res.json()).co;
    }
    return { nap, coLang };
})();
