// Xưởng chữ: một ô trong ngăn Đồ Tết cho bốn món viết lách. Mỗi món vẫn mở bằng hộp hay màn riêng của nó,
// thanh bốn nút trên đầu để đổi qua lại. Món nào mở ra cũng gọi XuongChu.gan.
const XuongChu = (() => {
    const MON = {
        loi: ['Lời chúc', () => Studio.open('wish')],
        thiep: ['Thiệp', () => Tet.open('card')],
        ve: ['Vè tên', () => DeLoc.open('ve')],
        xinchu: ['Xin chữ', () => Hoi.open('xinchu')]
    };
    const oManXinChu = () => !!document.querySelector('#screen-hoi.active[data-view=xinchu]');
    function doi(mon) {
        document.querySelectorAll('dialog[open]').forEach(d => d.close());
        // Đang đứng sẵn ở màn xin chữ thì đóng hộp là đủ, mở lại sẽ mất chữ đang tô.
        if (!(mon === 'xinchu' && oManXinChu())) MON[mon][1]();
        [...document.querySelectorAll('.xuong-doi [aria-current]')].find(b => b.offsetParent)?.focus({ preventScroll: true });
    }
    /** khung: hộp hay màn vừa mở. dang: món đang mở, null là khung đang dùng cho việc khác. sau: thanh nằm ngay dưới phần tử này. */
    function gan(khung, dang, sau) {
        const bay = !!dang && (!!document.querySelector('#screen-home.active') || oManXinChu());
        // Ba hộp của xưởng mặc cùng một khung (xuong-chu.css): cùng cỡ, cùng tên, thanh đổi đứng yên một chỗ.
        if (khung.matches('dialog')) {
            khung.classList.toggle('xuong-hop', bay);
            const ten = khung.querySelector(':scope > :is(.dialog-heading,.dl-dau) h2');
            if (bay) { if (ten.textContent !== 'Xưởng chữ') ten.dataset.ten = ten.textContent; ten.textContent = 'Xưởng chữ'; }
            else if (ten.textContent === 'Xưởng chữ') ten.textContent = ten.dataset.ten;
        }
        let thanh = khung.querySelector(':scope > .xuong-doi');
        // Đang giữa phòng hay ván (mời vào phòng, màn kết quả) thì không bày thanh đổi, kẻo bấm nhầm là rời chỗ đó.
        if (!bay) { if (thanh) thanh.hidden = true; return; }
        if (!thanh) {
            thanh = document.createElement('nav');
            thanh.className = 'xuong-doi';
            thanh.setAttribute('aria-label', 'Xưởng chữ');
            for (const [mon, [ten]] of Object.entries(MON)) {
                const nut = document.createElement('button');
                nut.type = 'button'; nut.dataset.xuong = mon; nut.textContent = ten;
                nut.onclick = () => { if (!nut.hasAttribute('aria-current')) doi(mon); };
                thanh.append(nut);
            }
            if (sau) sau.after(thanh); else khung.prepend(thanh);
        }
        thanh.hidden = false;
        for (const nut of thanh.children) {
            if (nut.dataset.xuong === dang) nut.setAttribute('aria-current', 'true'); else nut.removeAttribute('aria-current');
        }
    }
    return { gan };
})();
