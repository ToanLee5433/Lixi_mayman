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
    }, true);
}
