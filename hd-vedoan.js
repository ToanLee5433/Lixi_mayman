// Cách chơi Vẽ đoán Tết bằng hình. Luật và điểm lấy theo vedoan.js và vedoan-nao.js, đổi thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const mat = ten => `art/3d/dau-${ten}.webp?v=net1`;
    // Tờ giấy, có thể kèm con cua vẽ nguệch ngoạc (nua: mới được một phần)
    const CUA = '<ellipse cx="50" cy="44" rx="20" ry="14"/><path d="M34 52l-12 8M36 56l-8 12M66 52l12 8M64 56l8 12"/>';
    const CANG = '<path d="M33 37Q18 34 20 22M20 22l-7-6M20 22l7-8M67 37Q82 34 80 22M80 22l-7-8M80 22l7-6M43 31v-8M57 31v-8"/>';
    const giay = (v, x, y, w, ve = CUA + CANG) => v.o(`<svg viewBox="0 0 100 80" aria-hidden="true"><g fill="none" stroke="#d3141c" stroke-width="3" stroke-linecap="round">${ve}</g></svg>`, x, y, w, w * .8, 've-to');
    const mau = (v, y) => ['#2b1512', '#d3141c', '#f07a12', '#f6b91a', '#1e8a4c', '#1c62c9'].map((c, i) => v.o('', 20 + i * 12, y, 8, 8, i === 1 ? 've-mau ve-chon' : 've-mau', `background:${c}`)).join('');

    const buoc = [
        {
            ten: 'Bạn vẽ, Dê Lộc đoán',
            loi: 'Dê nhìn ra hình bạn vẽ thì bạn được điểm. Vẽ xấu cũng được.',
            hinh: v => v.hinh('art/3d/ve-bia.webp?v=ve1', 50, 50, 100)
        },
        {
            ten: 'Đọc đề rồi bấm “Vẽ luôn”',
            loi: 'Mỗi ván sáu tranh, mỗi tranh một món hay con vật.',
            hinh: v => v.o('', 50, 50, 74, 62, 've-to') + v.chu('Vẽ trong 45 giây', 50, 27, '', 'color:#5a1608') + v.chu('con cua', 50, 43, 'to', 'color:#a30d16') + v.nut('Vẽ luôn', 50, 65, 40) + v.tay(58, 68)
        },
        {
            ten: 'Đè ngón tay rồi kéo để vẽ',
            loi: 'Chọn màu và cỡ bút ở dưới. Có tẩy và hoàn tác.',
            hinh: v => giay(v, 50, 42, 66, CUA + '<path d="M33 37Q18 34 20 22"/>') + v.tay(30, 28, 'keo hd-ve') + mau(v, 89)
        },
        {
            ten: 'Nhìn xem Dê đã gần ra chưa',
            loi: 'Dòng nhỏ dưới đề đổi dần khi nét vẽ rõ hơn. Chưa ra thì vẽ thêm chi tiết.',
            hinh: v => v.hinh(mat('nghi'), 20, 30, 24) + v.chu('Hay là con nhện?', 63, 30, 'nhan vua') + ['Nguội', 'Ấm rồi', 'Nóng lắm', 'Dê thấy rõ'].map((t, i) => v.chu(t, [29, 71, 29, 71][i], i < 2 ? 60 : 77, i === 3 ? 'vang' : 'nhan')).join('') + v.chu('→', 50, 60) + v.chu('→', 50, 77) + v.chu('càng vẽ rõ càng nóng', 50, 91, 'be')
        },
        {
            ten: 'Vẽ xong thì bấm “Xong”',
            loi: 'Hết giờ Dê cũng tự chấm. Đoán trúng ngay câu đầu được nhiều sao hơn.',
            hinh: v => v.nut('Xong', 78, 14, 26) + v.tay(82, 17) + giay(v, 36, 46, 56) + v.hinh(mat('vui'), 80, 52, 24) + v.chu('Con cua!', 80, 70, 'vang') + v.chu('★★★', 36, 85, 'to')
        },
        {
            ten: 'Chơi cả nhà: một người vẽ, cả bàn đoán',
            loi: 'Gõ đáp án vào ô, không cần bỏ dấu. Đoán càng sớm càng nhiều điểm.',
            hinh: v => giay(v, 40, 38, 58) + v.hinh(mat('cool'), 82, 20, 18) + v.hinh(mat('vui'), 82, 46, 18) + v.o('<span>con cua</span>', 39, 82, 54, 13, 've-go') + v.nut('Đoán', 82, 82, 26) + v.tay(86, 86)
        }
    ];
    const kieu = (chu, x = 50) => v => v.chu(chu, x, 50, 'vang to');
    const luat = [
        { ten: 'Năm kiểu vẽ một mình', muc: [
            m('Vẽ kỹ', '45 giây một tranh. Dê chỉ chốt khi bạn bấm Xong hoặc hết giờ.', kieu('45s')),
            m('Nhanh tay', '20 giây. Vẽ đủ nét là Dê chen ngang chốt luôn, càng sớm càng nhiều điểm.', kieu('20s')),
            m('Một nét', '30 giây, chỉ một nét. Nhấc tay lên là chấm.', kieu('1 nét')),
            m('Nhắm mắt', '30 giây, giấy trắng trơn trong lúc vẽ. Bấm Xong mới thấy mình vẽ gì.', kieu('?')),
            m('Năm nét', '40 giây, được đúng năm nét.', kieu('5 nét'))
        ] },
        { ten: 'Đề hôm nay và sổ hình', muc: [
            m('Sáu tranh hôm nay', 'Cả nước vẽ chung sáu đề, mỗi ngày một lần. Khoe điểm vào nhóm nhà.', v => v.chu('6 đề', 50, 50, 'do to')),
            m('Sổ 100 hình', 'Hình nào Dê đoán ra thì tranh của bạn được dán vào sổ.', v => giay(v, 32, 36, 34) + giay(v, 68, 66, 34))
        ] },
        { ten: 'Cả bàn cùng chơi', muc: [
            m('Gợi ý hiện dần', 'Lúc đầu chỉ thấy số ô chữ. Gần hết 80 giây thì lộ thêm một hai chữ cái.', v => v.chu('_ _ c _', 50, 50, 'vua')),
            m('Ai được điểm', 'Người đoán đúng được từ 50 điểm, sớm thì thêm. Người vẽ được điểm cho mỗi người đoán ra, đề khó được thêm.', v => v.hinh(mat('vui'), 30, 46, 40) + v.chu('+', 62, 46, 'vang to') + giay(v, 80, 50, 30)),
            m('Mời người nhà', 'Tối đa tám người, mỗi người một điện thoại, mời bằng đường dẫn hoặc mã.', v => v.hinh(mat('cool'), 30, 50, 40) + v.hinh(mat('vui'), 70, 50, 40))
        ] }
    ];

    // ---------- Bàn tay chỉ trong tranh đầu tiên (chơi một mình) ----------
    function goiY(khung, daXem) {
        if (khung.dataset.p) return null; // bàn chung: người đang gõ phím, đừng chen vào
        if (khung.querySelector('[data-v=cham]:not([hidden]) button')) return daXem('xong') || daXem('ve') ? 'het' : null;
        const de = khung.querySelector('[data-v=the]:not([hidden]) button');
        if (de) return { khoa: 'de', o: de, loi: 'Đọc đề rồi bấm đây để vẽ.' };
        const xong = khung.querySelector('[data-v=xong]');
        if (xong && !xong.hidden && !xong.disabled) return { khoa: 'xong', o: xong, loi: 'Vẽ xong thì bấm Xong để Dê chấm.' };
        const to = khung.querySelector('[data-v=ve]');
        return to && (xong && !xong.hidden) ? { khoa: 've', o: to, keo: { dx: 110, dy: -50 }, loi: '' } : null;
    }

    const choiThu = () => document.querySelector('[data-s=ve]') && (() => document.querySelector('[data-s=ve]')?.click());
    HuongDan.them('vedoan', { nen: '', buoc, luat, chi: { khung: '.ve-san', goiY }, choiThu });
})();
