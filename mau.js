// Chạy ngay ở đầu trang: đặt màu nền khách đã chọn và các cờ hiệu ứng trước khi vẽ,
// để trang không loé đỏ rồi mới đổi màu, và trình duyệt khỏi tính kiểu lại cả trang khi app.js, cho.js chạy.
{
    const data = document.documentElement.dataset, saved = key => { try { return localStorage.getItem(key); } catch { return null; } };
    const light = saved('lixi-nhe') === 'yes';
    data.theme = saved('lixi-theme') || 'classic';
    data.motion = light || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'full';
    data.performance = light ? 'lite' : 'full';
    data.canh = navigator.deviceMemory <= 2 || navigator.hardwareConcurrency <= 2 ? 'it' : 'du';
    // Mở bằng link mời thì giấu trang chủ cho tới khi thẻ mời hiện (moi.js), khỏi loé một màn không liên quan.
    if (/[?&](?:room=\d{6,7}|ban=[A-Za-z]{6})(?!\w)/.test(location.search)) {
        const goc = document.documentElement.classList; goc.add('cho-link');
        setTimeout(() => goc.remove('cho-link'), 30000); // mạng 3G tải hết mã cũng mất cả chục giây; quá nửa phút mới coi là hỏng và bày trang ra
    }
}
// Mức hiệu ứng của cả web, quyết định ở một chỗ: du (đủ cảnh), vua (bỏ pháo hoa nền), it (máy yếu: cảnh đứng yên, vẽ ít điểm ảnh hơn).
// Đọc bằng May.muc, May.yeu, May.tiLe(tối đa). Thấy giật thì gọi May.ha(); ai cần biết thì nghe sự kiện 'may:ha'.
// Mức đã hạ được nhớ tới khi đóng thẻ, để chuyển màn hay tải lại không giật lại từ đầu.
window.May = (() => {
    const data = document.documentElement.dataset;
    try { const nho = sessionStorage.getItem('lixi-muc'); if (nho === 'it' || (nho === 'vua' && data.canh === 'du')) data.canh = nho; } catch { /* không cho nhớ */ }
    let dangDo = false, luc = 0, xau = 0;
    function ha() {
        if (data.canh === 'it') return;
        data.canh = data.canh === 'du' ? 'vua' : 'it';
        try { sessionStorage.setItem('lixi-muc', data.canh); } catch { /* không cho nhớ */ }
        dispatchEvent(new CustomEvent('may:ha', { detail: data.canh }));
    }
    // Đo 60 khung ngay sau một cú chạm hay cuộn, là lúc đang có chuyển động. Hơn 40% khung chậm quá 24ms, hai lần liền, mới hạ.
    function doNhip() {
        if (dangDo || data.canh === 'it' || data.motion === 'reduce' || document.hidden || performance.now() - luc < (xau ? 1500 : 8000)) return;
        dangDo = true;
        const gaps = []; let truoc = 0;
        requestAnimationFrame(function buoc(now) {
            if (document.hidden) { dangDo = false; return; }
            if (truoc) gaps.push(now - truoc);
            truoc = now;
            if (gaps.length < 60) return void requestAnimationFrame(buoc);
            dangDo = false; luc = performance.now();
            if (gaps.sort((a, b) => a - b)[36] < 24) { xau = 0; return; }
            if (++xau >= 2) { xau = 0; ha(); }
        });
    }
    // Mấy giây đầu trang còn đang tải, khựng lúc đó không nói lên máy yếu
    addEventListener('load', () => setTimeout(() => {
        for (const su of ['pointerdown', 'scroll']) addEventListener(su, () => setTimeout(doNhip, 200), { capture: true, passive: true });
    }, 4000), { once: true });
    return {
        ha,
        get muc() { return data.canh; },
        get yeu() { return data.canh === 'it'; },
        tiLe: max => Math.min(devicePixelRatio || 1, max, data.canh === 'du' ? max : data.canh === 'vua' ? 1.5 : 1.25)
    };
})();
// Bản trên mạng lấy hình từ kho GitHub (tools/kho-anh.cjs). Kho không trả lời thì đổi sang bản cùng tên trên Firebase.
{
    const kho = document.documentElement.dataset.kho, nha = text => text.replaceAll(kho, '');
    const nen = rules => {
        for (const rule of rules) {
            if (rule.style?.backgroundImage.includes(kho)) rule.style.backgroundImage = rule.style.backgroundImage.replaceAll(kho, new URL('.', location.href).href);
            else if (rule.cssRules) nen(rule.cssRules);
        }
    };
    const doi = img => {
        if (img.dataset.href) img.dataset.href = nha(img.dataset.href);
        if (img instanceof SVGImageElement) return void (img.href.baseVal.startsWith(kho) && img.setAttribute('href', nha(img.href.baseVal)));
        for (const name of ['srcset', 'src']) if (img.getAttribute(name)?.includes(kho)) img.setAttribute(name, nha(img.getAttribute(name)));
    };
    // Một hình hỏng là cả kho đang có chuyện: đổi luôn hình còn lại, khỏi chờ từng cái báo lỗi.
    const veNha = () => {
        for (const sheet of document.styleSheets) try { nen(sheet.cssRules); } catch { /* tệp kiểu chưa tải xong */ }
        document.querySelectorAll('img,image').forEach(doi);
    };
    let hong = false;
    if (kho) addEventListener('error', event => {
        if (!/^(?:img|image)$/i.test(event.target.tagName || '')) return;
        doi(event.target);
        if (hong) return;
        hong = true;
        veNha();
        addEventListener('load', veNha); // phần cuối trang có thể chưa tới
        // Hình dựng sau này: có cái hỏng từ lúc chưa gắn vào trang nên không báo lỗi tới đây, gắn vào là đổi luôn
        new MutationObserver(list => { for (const { addedNodes } of list) for (const node of addedNodes) if (node.nodeType === 1) { if (node.matches('img,image')) doi(node); node.querySelectorAll('img,image').forEach(doi); } }).observe(document, { subtree: true, childList: true });
    }, true);
}
// Hộp thoại đang mở, ô chữ đang gõ: ghi thành lớp trên <html>. Trước đây là body:has(...) trong style.css,
// khiến mỗi lần đổi một dòng chữ trong trò, trình duyệt lại tính kiểu cho cả trang và máy yếu bị giật.
{
    const goc = document.documentElement, dat = (ten, co) => { if (goc.classList.contains(ten) !== co) goc.classList.toggle(ten, co); };
    const soat = () => {
        dat('mo-hop', !!document.querySelector('dialog[open]'));
        dat('dang-go', !!document.activeElement?.matches('input:not([type=checkbox],[type=radio],[type=range],[type=file]),textarea'));
    };
    new MutationObserver(soat).observe(goc, { subtree: true, attributes: true, attributeFilter: ['open', 'data-screen'] });
    // Hộp hay ô chữ bị gỡ khỏi trang lúc còn mở thì không có tín hiệu riêng, nên soát lại sau mỗi cú chạm và mỗi lần đổi màn
    for (const ten of ['focusin', 'focusout', 'click', 'keyup']) addEventListener(ten, () => setTimeout(soat), true);
    for (const ten of ['popstate', 'hoi:mo', 'pageshow']) addEventListener(ten, () => setTimeout(soat), true);
}
