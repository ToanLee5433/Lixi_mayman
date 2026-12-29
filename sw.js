// Giữ một bản trang trong máy để mở được khi mất mạng. Chỉ giữ tệp cùng tên miền:
// phòng, tài khoản và mọi thứ của Firebase luôn đi thẳng ra mạng, không lưu lại ở đây.
const KHO = 'lixi-1';
const TRANG = '/';
const CHO_MANG = 4000; // sóng chập chờn quá lâu thì mở bản đã giữ

const giuDuoc = url => url.origin === self.location.origin && url.pathname !== '/sw.js' &&
    !/^\/(__|vendor)\//.test(url.pathname) && !/\.mp3$/.test(url.pathname);
const laTrang = url => url.pathname === '/' || url.pathname === '/index.html';

// Cất một tệp; bản ?v= cũ của chính tệp đó thì bỏ để kho khỏi phình.
async function cat(kho, request, response) {
    if (response.status !== 200 || response.redirected) return;
    const url = new URL(request.url || request, self.location.href);
    if (url.search) {
        for (const cu of await kho.keys(url.href, { ignoreSearch: true })) {
            if (cu.url !== url.href) await kho.delete(cu);
        }
    }
    await kho.put(url.href, response);
}

// Lấy những tệp chưa có. Trình duyệt vừa tải xong nên đa số lấy lại từ đệm, không tốn thêm dung lượng.
async function giu(danhSach) {
    const kho = await caches.open(KHO);
    await Promise.all(danhSach.map(async dia => {
        const url = new URL(dia, self.location.href);
        if (!giuDuoc(url) || laTrang(url) || await kho.match(url.href)) return;
        try { await cat(kho, url.href, await fetch(url.href)); } catch { /* lần sau lấy */ }
    }));
}

async function cai() {
    const kho = await caches.open(KHO);
    const trang = await fetch(TRANG, { cache: 'no-cache' });
    if (trang.status !== 200) throw new Error('Chưa tải được trang');
    const html = await trang.clone().text();
    await kho.put(new URL(TRANG, self.location.href).href, trang);
    await giu([...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+\.(?:js|css|woff2|webmanifest)(?:\?[^"]*)?)"/g)].map(m => m[1]));
}

self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(cai());
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        for (const ten of await caches.keys()) if (ten.startsWith('lixi-') && ten !== KHO) await caches.delete(ten);
        await self.clients.claim();
    })());
});

self.addEventListener('message', event => {
    if (event.data?.viec === 'giu' && Array.isArray(event.data.tep)) event.waitUntil(giu(event.data.tep));
});

// Trang: ưu tiên bản mới trên mạng, mất mạng mới dùng bản đã giữ.
async function moTrang(event) {
    const kho = await caches.open(KHO), khoa = new URL(TRANG, self.location.href).href;
    const mang = fetch(event.request).then(async response => {
        await cat(kho, khoa, response.clone());
        return response;
    });
    event.waitUntil(mang.catch(() => {}));
    const cu = await kho.match(khoa);
    if (!cu) return mang;
    const tre = new Promise(resolve => setTimeout(resolve, CHO_MANG, cu));
    return Promise.race([mang.catch(() => cu), tre]);
}

// Tệp: trả bản đã giữ ngay, rồi âm thầm hỏi lại mạng cho lần sau.
async function moTep(event) {
    const kho = await caches.open(KHO), { request } = event;
    const cu = await kho.match(request.url);
    const mang = fetch(request).then(async response => {
        await cat(kho, request, response.clone());
        return response;
    });
    event.waitUntil(mang.catch(() => {}));
    if (cu) return cu;
    // Mất mạng mà chỉ còn bản ?v= khác của tệp thì vẫn hơn là trang hỏng.
    return mang.catch(async error => {
        const khac = await kho.match(request.url, { ignoreSearch: true });
        if (khac) return khac;
        // Hình chưa giữ thì để trống, đừng hiện biểu tượng ảnh hỏng.
        if (request.destination === 'image') return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>', { headers: { 'Content-Type': 'image/svg+xml' } });
        throw error;
    });
}

self.addEventListener('fetch', event => {
    const { request } = event, url = new URL(request.url);
    if (request.method !== 'GET' || request.headers.has('range') || !giuDuoc(url)) return;
    if (request.mode === 'navigate') {
        if (laTrang(url)) event.respondWith(moTrang(event));
        return;
    }
    event.respondWith(moTep(event));
});
