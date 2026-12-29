// Nút lùi của điện thoại (và vuốt lùi) đóng hộp đang mở hoặc quay về màn trước, thay vì thoát hẳn web.
// Mỗi khi rời trang chủ, một mục "chốt" được thêm vào lịch sử trình duyệt; bấm lùi là rút chốt ra.
// Gộp quả và Chiếu bài tự giữ chốt riêng nằm trên chốt này, nên khi đang chơi thì chúng xử lý trước.
(() => {
    const CHOT = 'lixi-lui';
    const active = () => document.querySelector('.screen.active');
    const dialogs = () => [...document.querySelectorAll('dialog[open]')];
    const boxes = () => [...document.querySelectorAll('.modal.active,.modal-overlay.active')];
    const away = () => !!(dialogs().length || boxes().length || document.documentElement.classList.contains('dang-chieu') || (active() && active().id !== 'screen-home'));

    function chot() {
        if (history.state?.[CHOT] || document.body.classList.contains('gop-dang-choi') || !away()) return;
        // Các màn mở bằng link xoá phần #… bằng replaceState nên có thể đã xoá dấu của mục hiện tại: đóng dấu lại.
        if (chot.co) history.replaceState({ [CHOT]: true }, '');
        else history.pushState({ [CHOT]: true }, '');
        chot.co = true;
    }

    function lui() {
        const dialog = dialogs().at(-1);
        if (dialog) {
            // Giống phím Esc: hộp nào chặn đóng thì vẫn chặn được.
            if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) dialog.close();
            return true;
        }
        const box = boxes().at(-1);
        if (box) { box.classList.remove('active'); return true; }
        const tv = document.querySelector('[data-tv="dong"]');
        if (tv && document.documentElement.classList.contains('dang-chieu')) { tv.click(); return true; }
        const screen = active();
        if (!screen || screen.id === 'screen-home') return false;
        const button = screen.querySelector('.back-btn,.hoi-back,#btn-leave-result');
        if (button) button.click(); else App.showScreen('screen-home');
        return true;
    }

    addEventListener('popstate', event => {
        if (event.state?.[CHOT]) return; // vừa rút chốt của một trò chơi, chốt của trang vẫn còn
        if (!chot.co) return;
        chot.co = false;
        if (lui()) setTimeout(chot); // còn ở màn khác hoặc trò đang giữ người chơi lại thì chốt tiếp
        else history.back(); // đang ở trang chủ: để người ta đi, đừng bắt bấm hai lần
    });

    new MutationObserver(chot).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open', 'data-screen'] });
    new MutationObserver(chot).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    for (const box of document.querySelectorAll('.modal,.modal-overlay')) new MutationObserver(chot).observe(box, { attributes: true, attributeFilter: ['class'] });
    chot();
})();
