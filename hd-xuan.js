// Cách chơi Du xuân rước lộc bằng hình. Chặng đường và luật lửa lấy theo xuan.js và xuan-core.js, đổi thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const H = ten => `art/3d/h-${ten}.webp?v=tro4`;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const chang = (v, ten, lam, y = 15) => v.o(`<b>${ten}</b><span>${lam}</span><u><i></i></u>`, 50, y, 84, 19, 'xuan-chang');
    const che = (v, x, y, w = 28) => v.o('Che<br>lửa', x, y, w, w, 'xuan-che');
    const lua = (v, muc, x, y) => v.o(`<i style="width:${muc}%"></i>`, x, y, 34, 4, 'xuan-lua') + v.hinh(H('lua'), x - 22, y, 9);
    const gio = v => v.mui('M4 34 Q22 26 38 34 T60 32', '#dff3ff') + v.mui('M2 47 Q20 40 34 47 T56 46', '#dff3ff');
    // Ba bát muối: vơi, đầy có ngọn, tràn
    const bat = (v, x, day, lop) => v.o(`<svg viewBox="0 0 80 70" aria-hidden="true">${day}<path d="M12 30h56l-7 30q-1 7-8 7H27q-7 0-8-7z" fill="#c8141b" stroke="#ffcf6a" stroke-width="3"/></svg>`, x, 46, 27, 25, lop);

    const buoc = [
        {
            ten: 'Đêm giao thừa: đi lễ rồi rước lửa về',
            loi: 'Đi một vòng từ nhà ra chùa, xin lửa rồi mang về nhà. Không có thua, chỉ có lộc.',
            hinh: v => v.hinh('art/3d/xuan-bia.webp?v=xuan3', 50, 50, 100) + v.chu('① Ra chùa', 22, 88, 'nhan') + v.chu('② Xin lửa', 51, 88, 'nhan') + v.chu('③ Về nhà', 79, 88, 'vang')
        },
        {
            ten: 'Kéo ngón tay để đi',
            loi: 'Kéo ở đâu trên màn hình cũng được. Ngại đi thì bấm Dẫn đường.',
            hinh: v => v.o('<i></i>', 30, 46, 30, 30, 'xuan-can') + v.mui('M30 46 L44 27') + v.tay(30, 46, 'keo')
                + v.nut('Dẫn đường', 74, 82, 36, '') + v.chu('hoặc', 46, 82, 'nhan')
        },
        {
            ten: 'Dòng trên cùng cho biết việc kế tiếp',
            loi: 'Đi theo tên chặng. Tới nơi thì bảng việc tự hiện lên.',
            hinh: v => chang(v, 'Mua muối đầu năm', 'Ghé hàng muối trước cổng chùa', 18) + v.mui('M50 68 V36') + v.hinh(H('denlong'), 22, 68, 16) + v.hinh('art/3d/dau-vui.webp?v=net1', 50, 74, 24) + v.hinh(H('hoadao'), 78, 68, 16)
        },
        {
            ten: 'Tới nơi: chạm hoặc giữ nút',
            loi: 'Nút có chữ “Giữ” thì đè ngón tay lên tới khi nút đầy màu.',
            hinh: v => v.nut('Xóc ống', 27, 36, 40) + v.tay(27, 39) + v.chu('Chạm', 27, 68, 'nhan')
                + v.nut('Giữ để khấn', 73, 36, 44, 'btn-gold hd-day') + v.tay(78, 39, 'de') + v.chu('Đè giữ', 73, 68, 'vang')
        },
        {
            ten: 'Gõ ống tre theo tiếng trống',
            loi: 'Vòng ngoài khép vừa khít nút thì gõ. Bốn nhịp đầu chỉ cần xem.',
            hinh: v => v.o('', 50, 45, 56, 56, 'xuan-khep') + v.o('Gõ', 50, 45, 32, 32, 'xuan-go') + v.tay(56, 54) + v.chu('Vừa khít thì gõ!', 50, 89, 'vang')
        },
        {
            ten: 'Đong muối đầy có ngọn mới đẹp',
            loi: 'Giữ nút để đổ, thấy muối vun ngọn thì thả tay. Tràn thì đong lại.',
            hinh: v => bat(v, 18, '<path d="M20 44h40l-3 14H23z" fill="#fff"/>', '') + bat(v, 50, '<path d="M14 31Q40-6 66 31z" fill="#fff"/>', 'sang-o') + bat(v, 82, '<path d="M6 36Q40-18 74 36l4 26-10-24z" fill="#fff"/>', '')
                + v.sai(18, 72) + v.dung(50, 72) + v.sai(82, 72) + v.chu('Vơi', 18, 87, 'nhan') + v.chu('Vun ngọn', 50, 87, 'vang') + v.chu('Tràn', 82, 87, 'nhan')
        },
        {
            ten: 'Rước lửa: sắp có gió thì giữ “Che lửa”',
            loi: 'Nghe tiếng rít là gió sắp tới: giữ ngay, gió lặng thì thả. Che mãi lửa cũng ngộp.',
            hinh: v => lua(v, 80, 68, 12) + gio(v) + che(v, 78, 62) + v.tay(82, 75, 'de') + v.chu('Vù…', 20, 20, 'to') + v.chu('Che đúng lúc,\nlửa bùng cao', 34, 78, 'vang')
        },
        {
            ten: 'Về nhà: nhận lộc đầu năm',
            loi: 'Xông đất, thắp bàn thờ, chúc Tết Bà. Bà mừng tuổi rồi bạn xem lại chuyến đi.',
            hinh: v => v.hinh(H('denlong'), 20, 36, 22) + v.hinh(H('lixi'), 50, 40, 36) + v.hinh('art/3d/dau-vui.webp?v=net1', 80, 36, 24) + v.chu('Xông đất → thắp đèn → chúc Bà', 50, 82, 'vang')
        }
    ];
    const luat = [
        { ten: 'Dọc đường', muc: [
            m('Nhặt hoa mai lộc', 'Đi qua là nhặt. Số hoa hiện ở góc trái. Mưa xuân thì mỗi bông tính hai.', v => v.hinh(H('hoamai'), 30, 50, 40) + v.chu('+1', 70, 50, 'vang to')),
            m('Thắp đèn giùm hàng xóm', 'Cầm lửa tới nhà còn tối, bấm Chia lửa. Người nhà đó xách đèn đi theo, tối đa sáu bạn.', v => v.hinh(H('denlong'), 50, 36, 40) + v.chu('Chia lửa', 50, 80, 'vang vua')),
            m('Lửa tắt thì xin lại', 'Đi tới nhà gần nhất, hàng xóm mở cửa cho xin. Chuyến đi không hỏng.', v => v.hinh(H('lua'), 50, 45, 36) + v.sai(72, 70)),
            m('Chuyện bất ngờ', 'Mỗi chuyến có thể gặp vịt con lạc mẹ, bác Trâu ra câu đố, mưa xuân. Giúp hoặc đoán đúng được thêm mai.', v => v.hinh('art/3d/dau-soc.webp?v=net1', 45, 56, 60) + v.chu('?', 78, 26, 'vang to'))
        ] },
        { ten: 'Ở chùa và đình', muc: [
            m('Vào cửa phải, ra cửa trái', 'Theo tục, chừa cửa giữa. Bấm Dẫn đường thì tự đi đúng cửa.', v => v.chu('Vào →', 74, 50, 'vang') + v.chu('← Ra', 26, 50, 'nhan')),
            m('Xin chữ rồi tô mực', 'Chọn một chữ, đưa ngón tay tô kín. Khó quá thì bấm Nhờ thầy viết hộ.', v => v.chu('PHÚC', 50, 50, 'to') + v.tay(60, 58)),
            m('Bốc số đầu năm', 'Xóc ống lấy thẻ, tung keo hỏi lại: một sấp một ngửa là được. Rồi tìm đúng ngăn lấy tờ xăm. Mỗi ngày một quẻ.', v => v.chu('36', 30, 50, 'do to') + v.dung(70, 50))
        ] },
        { ten: 'Đi chung và đi tiếp', muc: [
            m('Đi chung một làng', 'Tối đa tám người, mời bằng đường dẫn hoặc mã QR. Ai tắt lửa thì người đứng gần châm lại cho.', v => v.hinh('art/3d/dau-vui.webp?v=net1', 30, 50, 40) + v.hinh('art/3d/dau-cool.webp?v=net1', 70, 50, 40)),
            m('Đang dở mà phải nghỉ', 'Trong ngày hôm đó mở lại và bấm Đi tiếp là đi từ chỗ cũ.', v => v.nut('Đi tiếp', 50, 50, 56))
        ] }
    ];

    // ---------- Bàn tay chỉ trong chuyến đầu ----------
    let toiViec = false;
    function goiY(khung, daXem) {
        if (daXem('lua')) return 'het';
        const tai = khung.querySelector('[data-c=tai]');
        if (tai && !tai.hidden) return null;
        const viec = khung.querySelector('.xuan-viec:not([hidden])');
        const chi = (khoa, sel, loi, them) => { const o = (viec || khung).querySelector(sel); return o ? { khoa, o, loi, vung: viec || undefined, ...them } : null; };
        if (viec) {
            if (viec.querySelector('[data-v=sau]')) return chi('tuoi', '[data-v=di]', 'Bấm mũi tên chọn tuổi và màu áo, rồi bấm nút này.');
            if (viec.querySelector('.xuan-hai')) return chi('huong', '.xuan-hai [data-v=dong]', 'Chọn một hướng để đi. Hướng nào cũng lành.');
            toiViec = true;
            if (viec.querySelector('.xuan-go:not(.xuan-trong)')) return chi('nhip', '.xuan-go', 'Vòng ngoài khép vừa nút thì gõ.');
            if (viec.querySelector('[data-v=do]')) return chi('muoi', '[data-v=do]', 'Đè giữ để đổ muối, vun ngọn thì thả.');
            return chi('giu', '.xuan-giu', 'Đè ngón tay tới khi nút đầy màu.');
        }
        const nutChe = khung.querySelector('[data-c=che]');
        if (nutChe && !nutChe.hidden) return { khoa: 'lua', o: nutChe, loi: 'Nghe gió rít thì đè nút này, gió lặng thì thả.', hieu: true };
        return toiViec ? null : chi('di', '[data-c=di]', 'Kéo ngón tay trên màn hình để đi, hoặc bấm nút này.');
    }

    const choiThu = () => document.querySelector('.xuan-sanh [data-s=di]') && (() => document.querySelector('.xuan-sanh [data-s=di]')?.click());
    HuongDan.them('duxuan', { nen: 'dem', buoc, luat, chi: { khung: '.xuan-san', goiY }, choiThu });
})();
