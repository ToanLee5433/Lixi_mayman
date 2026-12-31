// Cách chơi Tiến lên và Lá Cuối bằng hình, dùng đúng lá bài của bàn. Luật lấy theo bai-core.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    // ---------- Lá bài: cùng tấm hình ghép và cùng cách chia ô như bai.js ----------
    const SO = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
    const CHAT = { b: 0, c: 1, r: 2, o: 3 }; // bích, chuồn, rô, cơ
    // tl(v, 'Q', 'o', x, y, w): một lá Tiến lên tại (x%, y%), rộng w cqw
    function tl(v, so, chat, x, y, w = 11, lop = '') {
        const r = SO.indexOf(so), s = CHAT[chat];
        return `<span class="la la-tl ${s > 1 ? 'do' : 'den'} hd-la ${lop}" style="left:${x}%;top:${y}%;--w:${w}cqw;--x:${(r / 12 * 100).toFixed(3)}%;--y:${(s / 3 * 100).toFixed(3)}%"></span>`;
    }
    // Lá Cuối: mau 0 Đào, 1 Mai, 2 Trúc, 3 Mây; so là '0'..'9', 'ngu', 'quay', 'hai', 'gio', 'bon'
    function lc(v, mau, so, x, y, w = 13, lop = '') {
        const dacBiet = so === 'gio' || so === 'bon', cot = { ngu: 10, quay: 11, hai: 12 }[so] ?? Number(so);
        const px = dacBiet ? 100 : cot / 13 * 100, py = dacBiet ? (so === 'gio' ? 0 : 100 / 3) : mau / 3 * 100;
        return `<span class="la la-lc mau-${dacBiet ? 'x' : mau} hd-la ${lop}" style="left:${x}%;top:${y}%;--w:${w}cqw;--x:${px.toFixed(3)}%;--y:${py.toFixed(3)}%"></span>`;
    }
    // Một nhóm lá xếp chồng nhau, tâm tại (x, y)
    const nhom = (v, ds, x, y, w, buoc = .62) => ds.map(([so, chat], i) => tl(v, so, chat, x + (i - (ds.length - 1) / 2) * w * buoc, y, w)).join('');
    const mat = (nv, kieu = 'hoi') => `art/3d/n-${nv}-${kieu}.webp?v=tro1`;
    const m = (ten, loi, hinh, nen = 'sang') => ({ ten, loi, hinh, nen });

    // ==================== TIẾN LÊN ====================
    const tayBai = (v, y, chon = -1, mo = []) => [['3', 'c'], ['5', 'r'], ['6', 'b'], ['7', 'c'], ['9', 'o'], ['J', 'r'], ['2', 'b']]
        .map(([so, c], i) => tl(v, so, c, 11 + i * 13, y - (i === chon ? 8 : 0), 13, (i === chon ? 'hd-nang ' : '') + (mo.includes(i) ? 'hd-toi-mo' : ''))).join('');
    const tienlen = {
        nen: 'sang',
        buoc: [
            {
                ten: 'Đánh hết bài trước là thắng',
                loi: 'Mỗi người cầm 13 lá. Lần lượt đánh bài ra giữa chiếu, ai sạch tay trước thì về nhất.',
                hinh: v => [['bac', 'Còn 5 lá', 17], ['co', 'Còn 8 lá', 83]].map(([nv, t, x]) => v.hinh(mat(nv), x, 26, 21) + v.chu(t, x, 46, 'nhan')).join('')
                    + v.hinh(mat('ti', 'ung'), 50, 24, 27) + v.chu('Bạn: 0 lá, về nhất!', 50, 46, 'vang')
                    + nhom(v, [['7', 'b'], ['7', 'r']], 50, 74, 15)
            },
            {
                ten: '3 nhỏ nhất, 2 (heo) lớn nhất',
                loi: 'Số bằng nhau thì xét chất: bích nhỏ nhất, rồi chuồn, rô, cơ lớn nhất.',
                hinh: v => ['3', '4', '5', '6', '7', '8', '9'].map((s, i) => tl(v, s, 'b', 11 + i * 13, 17, 11.500)).join('')
                    + ['10', 'J', 'Q', 'K', 'A', '2'].map((s, i) => tl(v, s, 'b', 17.500 + i * 13, 41, 11.500, s === '2' ? 'hd-sang-la' : '')).join('')
                    + v.chu('Nhỏ → lớn', 50, 57, 'nhan')
                    + ['b', 'c', 'r', 'o'].map((c, i) => tl(v, '8', c, 20 + i * 20, 76, 12)).join('')
                    + v.chu('♠ < ♣ < ♦ < ♥', 50, 94, 'vang')
            },
            {
                ten: 'Chạm lá để chọn, rồi bấm Đánh',
                loi: 'Chạm thêm lá để ghép bộ. Chạm lại lá đã chọn để bỏ. Bí quá thì bấm Gợi ý.',
                hinh: v => tayBai(v, 40, 4) + v.tay(63, 40) + v.nut('Bỏ lượt', 19, 80, 28, '') + v.nut('Gợi ý', 50, 80, 28, '') + v.nut('Đánh 9♥', 81, 80, 30)
            },
            {
                ten: 'Đến lượt: đánh cùng kiểu và lớn hơn',
                loi: 'Người ta ra 1 lá thì bạn ra 1 lá lớn hơn. Người ta ra đôi thì bạn ra đôi. Lá không đỡ được sẽ mờ đi.',
                hinh: v => v.chu('Trên chiếu', 22, 9, 'nhan') + tl(v, '8', 'r', 22, 32, 15)
                    + v.chu('✓ Đỡ được', 66, 9, 'luc') + tl(v, 'Q', 'b', 66, 32, 15)
                    + v.chu('Trên chiếu', 22, 57, 'nhan') + nhom(v, [['8', 'b'], ['8', 'r']], 22, 79, 14)
                    + v.chu('✕ Lẻ không đỡ đôi', 68, 57, 'do') + tl(v, 'A', 'o', 68, 79, 14)
            },
            {
                ten: 'Những bộ được đánh',
                loi: 'Sảnh và đôi thông không được có heo. Sảnh phải từ 3 lá liền nhau.',
                hinh: v => tl(v, '6', 'o', 10, 14, 9) + v.chu('Lẻ', 10, 29, '')
                    + nhom(v, [['8', 'b'], ['8', 'r']], 33, 14, 9) + v.chu('Đôi', 33, 29, '')
                    + nhom(v, [['J', 'b'], ['J', 'c'], ['J', 'o']], 58, 14, 9) + v.chu('Ba lá', 58, 29, '')
                    + nhom(v, [['5', 'b'], ['5', 'c'], ['5', 'r'], ['5', 'o']], 84, 14, 9, .5) + v.chu('Tứ quý', 84, 29, '')
                    + nhom(v, [['7', 'b'], ['8', 'c'], ['9', 'r'], ['10', 'o'], ['J', 'b']], 30, 47, 10, .66) + v.chu('Sảnh\n(3 lá trở lên)', 77, 47, '')
                    + nhom(v, [['4', 'b'], ['4', 'r'], ['5', 'c'], ['5', 'o'], ['6', 'b'], ['6', 'r']], 34, 78, 10, .66) + v.chu('Ba đôi thông\n(3 đôi liền)', 80, 78, '')
            },
            {
                ten: 'Không đỡ được thì Bỏ lượt',
                loi: 'Bỏ rồi thì nghỉ tới hết vòng đó. Cả bàn bỏ hết, người đánh lá cuối cùng được mở vòng mới, đánh bộ gì cũng được.',
                hinh: v => tl(v, 'A', 'o', 50, 22, 15) + [['bac', 17, 'Bỏ'], ['co', 50, 'Bỏ'], ['chu', 83, 'Bỏ']].map(([nv, x, t]) => v.hinh(mat(nv), x, 56, 19) + v.chu(t, x, 72, 'do')).join('')
                    + v.nut('Bỏ lượt', 50, 87, 34, '') + v.tay(60, 88)
            },
            {
                ten: 'Chặt heo',
                loi: 'Heo (2) lớn nhất nhưng bị tứ quý hoặc ba đôi thông chặt. Người bị chặt mất điểm cho người chặt.',
                hinh: v => tl(v, '2', 'o', 24, 30, 20) + v.sai(36, 14) + v.chu('Heo', 24, 56, 'nhan')
                    + v.mui('M60 30 H38', '#d3121b') + nhom(v, [['5', 'b'], ['5', 'c'], ['5', 'r'], ['5', 'o']], 74, 30, 15, .42) + v.chu('Tứ quý chặt', 74, 56, 'do')
                    + nhom(v, [['4', 'b'], ['4', 'r'], ['5', 'c'], ['5', 'o'], ['6', 'b'], ['6', 'r']], 40, 80, 11, .62) + v.chu('hoặc 3 đôi\nthông', 82, 80, '')
            }
        ],
        luat: [
            { ten: 'So bài lớn nhỏ', muc: [
                m('Cùng kiểu, so lá lớn nhất', 'Đôi 9 cơ lớn hơn đôi 9 rô. Sảnh phải cùng số lá, so lá cao nhất.', v => nhom(v, [['9', 'b'], ['9', 'o']], 50, 28, 30) + nhom(v, [['9', 'c'], ['9', 'r']], 50, 74, 30)),
                m('Đôi thông dài hơn', 'Đôi thông nhiều đôi hơn đè đôi thông ít đôi hơn.', v => nhom(v, [['3', 'b'], ['3', 'c'], ['4', 'b'], ['4', 'c'], ['5', 'b'], ['5', 'c'], ['6', 'b'], ['6', 'c']], 50, 50, 24, .5))
            ] },
            { ten: 'Chặt', muc: [
                m('Một heo', 'Bị chặt bởi tứ quý, ba đôi thông hoặc bốn đôi thông.', v => tl(v, '2', 'o', 50, 50, 46)),
                m('Đôi heo', 'Chỉ tứ quý hoặc bốn đôi thông trở lên mới chặt được. Ba heo thì không ai chặt.', v => nhom(v, [['2', 'r'], ['2', 'o']], 50, 50, 40)),
                m('Tứ quý', 'Bốn đôi thông chặt được tứ quý (trừ tứ quý heo). Tứ quý chặt được ba đôi thông.', v => nhom(v, [['8', 'b'], ['8', 'c'], ['8', 'r'], ['8', 'o']], 50, 50, 34, .45)),
                m('Bốn đôi thông đánh chen', 'Có bốn đôi thông trở lên thì chặt heo hoặc chặt tứ quý, đôi thông được cả khi chưa tới lượt hay đã bỏ vòng.', v => nhom(v, [['3', 'b'], ['3', 'r'], ['4', 'b'], ['4', 'r'], ['5', 'b'], ['5', 'r'], ['6', 'b'], ['6', 'r']], 50, 50, 24, .5)),
                m('Bị chặt giá bao nhiêu', 'Heo đen 1 điểm, heo đỏ 2, tứ quý hoặc ba đôi thông 3, bốn đôi thông 4. Chặt chồng lên nhau thì người bị chặt sau cùng trả hết.', v => tl(v, '2', 'b', 28, 36, 30) + tl(v, '2', 'o', 72, 36, 30) + v.chu('1', 28, 80, 'vang to') + v.chu('2', 72, 80, 'vang to'))
            ] },
            { ten: 'Vào ván', muc: [
                m('Ai đi trước', 'Ván đầu đủ bốn người: ai cầm 3 bích đi trước và phải đánh kèm lá đó. Ván sau người về nhất đi trước.', v => tl(v, '3', 'b', 50, 50, 46)),
                m('Tới trắng', 'Chia xong mà có tứ quý heo, sảnh từ 3 tới A, năm đôi thông hoặc sáu đôi thì thắng ngay, khỏi đánh.', v => nhom(v, [['2', 'b'], ['2', 'c'], ['2', 'r'], ['2', 'o']], 50, 50, 36, .5)),
                m('Hết giờ (bàn nhiều máy)', 'Máy bỏ lượt hộ; nếu bạn đang mở vòng thì đánh lá nhỏ nhất.', v => v.chu('⏳', 50, 50, 'to'))
            ] },
            { ten: 'Tính điểm', muc: [
                m('Đếm lá (mặc định)', 'Có người hết bài là xong ván. Mỗi lá còn trên tay ai thì người đó mất 1 điểm cho người thắng.', v => tl(v, '4', 'b', 30, 40, 30) + tl(v, 'K', 'r', 70, 40, 30) + v.chu('−2 điểm', 50, 84, 'do vua')),
                m('Nhất nhì ba bét', 'Đánh tới khi còn một người. Bốn người: +3, +1, −1, −3. Ba người: +3, 0, −3.', v => v.chu('+3', 28, 30, 'vang vua') + v.chu('+1', 72, 30, 'nhan vua') + v.chu('−1', 28, 70, 'nhan vua') + v.chu('−3', 72, 70, 'do vua')),
                m('Cóng', 'Kiểu nhất nhì: chưa đánh được lá nào mà đã có người về nhất thì mất thêm 3 điểm.', v => v.hinh(mat('chu', 'gat'), 50, 44, 66) + v.chu('−3', 50, 86, 'do vua')),
                m('Thối heo, thối tứ quý', 'Kiểu nhất nhì: hết ván còn giữ heo hay tứ quý trên tay thì bị trừ thêm (heo đen 1, heo đỏ 2, tứ quý 3).', v => tl(v, '2', 'o', 50, 50, 46) + v.sai(78, 20))
            ] }
        ],
        chi: { khung: '.bai-san[data-tro=tienlen]', goiY: goiYTienlen }
    };

    // ==================== LÁ CUỐI ====================
    const chieu = (v, x, y, w) => lc(v, 0, '5', x, y, w);
    const lacuoi = {
        nen: 'sang',
        buoc: [
            {
                ten: 'Đánh hết bài trước là thắng',
                loi: 'Mỗi người 7 lá. Lần lượt đánh ra giữa chiếu, ai sạch tay trước thì thắng.',
                hinh: v => [['ba', 'Còn 4 lá', 17], ['co', 'Còn 6 lá', 83]].map(([nv, t, x]) => v.hinh(mat(nv), x, 28, 21) + v.chu(t, x, 48, 'nhan')).join('')
                    + v.hinh(mat('na', 'ung'), 50, 26, 27) + v.chu('Bạn: 0 lá, thắng!', 50, 48, 'vang') + chieu(v, 50, 77, 18)
            },
            {
                ten: 'Ra lá cùng màu hoặc cùng số',
                loi: 'Màu đang đánh hiện ngay cạnh lá giữa chiếu. Trùng màu hoặc trùng số với lá đó là đánh được.',
                hinh: v => v.chu('Giữa chiếu: 5 Đào', 50, 8, 'nhan') + chieu(v, 50, 30, 17)
                    + lc(v, 0, '2', 18, 68, 16) + v.dung(27, 55) + v.chu('Cùng màu', 18, 91, 'luc')
                    + lc(v, 3, '5', 50, 68, 16) + v.dung(59, 55) + v.chu('Cùng số', 50, 91, 'luc')
                    + lc(v, 2, '7', 82, 68, 16) + v.sai(91, 55) + v.chu('Không được', 82, 91, 'do')
            },
            {
                ten: 'Chạm lá, rồi bấm Đánh',
                loi: 'Lá không đánh được sẽ mờ đi. Mỗi lượt đánh đúng một lá.',
                hinh: v => [[0, '2'], [3, '5'], [2, '7'], [1, '1'], [3, '8']].map(([mau, so], i) => lc(v, mau, so, 16 + i * 17, i === 1 ? 33 : 41, 16, i === 1 ? 'hd-nang' : i >= 2 ? 'hd-toi-mo' : '')).join('')
                    + v.tay(33, 34) + v.nut('Rút bài', 30, 82, 34, '') + v.nut('Đánh', 72, 82, 34)
            },
            {
                ten: 'Không có lá đánh được: rút bài',
                loi: 'Bấm Rút bài hoặc chạm vào nọc. Lá rút ra đánh được thì đánh luôn, không thì bấm Giữ lại, qua lượt.',
                hinh: v => v.o('', 28, 40, 22, 32, 'khoi') + `<span class="la la-lung hd-la" style="left:28%;top:40%;--w:18cqw"></span>` + v.tay(31, 42)
                    + v.mui('M40 40 H62') + lc(v, 0, '9', 72, 40, 18, 'hd-sang-la') + v.nut('Giữ lại, qua lượt', 50, 84, 60, '')
            },
            {
                ten: 'Năm lá đặc biệt',
                loi: 'Ngủ nướng, Quay xe, Khách tới đánh theo màu. Đổi gió và Họ hàng đánh lúc nào cũng được rồi chọn màu mới.',
                hinh: v => [['ngu', 0, 'Người kế\nmất lượt', 17, 20], ['quay', 3, 'Đổi chiều', 50, 20], ['hai', 2, 'Người kế\nrút 2', 83, 20], ['gio', 0, 'Chọn màu', 31, 69], ['bon', 0, 'Chọn màu,\nngười kế rút 4', 69, 69]]
                    .map(([so, mau, t, x, y]) => lc(v, mau, so, x, y, 14) + v.chu(t, x, y + 24, '')).join('')
            },
            {
                ten: 'Còn một lá phải hô "Lá cuối!"',
                loi: 'Còn 2 lá, đến lượt thì bấm Hô trước khi đánh. Quên mà bị người khác bắt trước khi người kế đi, bạn rút 2 lá.',
                hinh: v => lc(v, 0, '2', 36, 30, 20) + lc(v, 1, '6', 64, 30, 20) + v.nut('Hô “Lá cuối!”', 50, 68, 52, 'btn-red') + v.tay(66, 69)
                    + v.chu('Quên: +2 lá', 50, 90, 'do')
            }
        ],
        luat: [
            { ten: 'Lá cộng', muc: [
                m('Đỡ lá cộng (khi bàn cho cộng dồn)', 'Bị +2 thì ra +2 hoặc +4 để dồn cho người sau. Bị +4 chỉ đỡ được bằng +4.', v => lc(v, 2, 'hai', 30, 50, 36) + lc(v, 0, 'bon', 70, 50, 36)),
                m('Không đỡ được', 'Rút đủ số lá đang dồn rồi mất lượt. Bàn tắt cộng dồn thì luôn phải rút.', v => `<span class="la la-lung hd-la" style="left:42%;top:45%;--w:40cqw"></span>` + v.chu('+4', 72, 78, 'do to'))
            ] },
            { ten: 'Lượt đi', muc: [
                m('Quay xe khi còn hai người', 'Hai người thì Quay xe giống Ngủ nướng: bạn đi tiếp.', v => lc(v, 3, 'quay', 50, 50, 44)),
                m('Hết nọc', 'Nọc cạn mà cả bàn lần lượt bỏ lượt thì ai ít điểm nhất thắng.', v => v.chu('Nọc: 0', 50, 50, 'nhan vua')),
                m('Hết giờ (bàn nhiều máy)', 'Máy đánh hộ.', v => v.chu('⏳', 50, 50, 'to'))
            ] },
            { ten: 'Tính điểm', muc: [
                m('Lá còn trên tay', 'Mỗi lá trừ 1 điểm, lá +2 trừ 2, lá +4 trừ 4. Người thắng được cộng đúng bằng tổng điểm cả bàn bị trừ.', v => lc(v, 1, '4', 25, 40, 26) + lc(v, 2, 'hai', 52, 40, 26) + lc(v, 0, 'bon', 79, 40, 26) + v.chu('1 · 2 · 4', 50, 85, 'vang vua'))
            ] }
        ],
        chi: { khung: '.bai-san[data-tro=lacuoi]', goiY: goiYLacuoi }
    };

    // Đang ở sảnh thì nút cuối sổ tay mở luôn một ván với máy
    const choiThu = () => { const nut = document.getElementById('b-may'); return nut && !document.querySelector('.bai-san') ? () => nut.click() : null; };
    tienlen.choiThu = lacuoi.choiThu = choiThu;

    // ---------- Bàn tay chỉ trong ván đầu ----------
    const hien = e => e && !e.hidden && e.getBoundingClientRect().height > 0;
    const coCua = khung => khung.querySelector('.bai-to:not([hidden]),#b-xem:not([hidden]),.bai-ket');
    const loRa = e => { const ke = e.nextElementSibling; return ke ? Math.max(14, ke.getBoundingClientRect().left - e.getBoundingClientRect().left) : 0; };
    const tro = (khoa, o, loi) => ({ khoa, o, loi, rong: loRa(o) });
    function theChung(khung, daXem, them) {
        for (const [khoa, o, loi] of them) if (hien(o) && !daXem(khoa)) return { khoa, o, loi, hieu: true };
        return 'het';
    }
    function goiYTienlen(khung, daXem) {
        const $ = s => khung.querySelector(s);
        if (coCua(khung)) return null;
        const cuaToi = $('.bai-toi')?.classList.contains('luot');
        const la = [...khung.querySelectorAll('#b-tay .la')];
        if (!la.length) return null;
        if (!cuaToi) return daXem('bai') ? null : { khoa: 'bai', o: $('#b-tay'), loi: 'Bài của bạn đây. Tới lượt thì phần này sáng lên, mình sẽ chỉ tiếp.', hieu: true };
        const danh = $('[data-b=danh]'), bo = $('[data-b=bo]'), chon = la.filter(e => e.getAttribute('aria-pressed') === 'true');
        if (la.length < 13 && !chon.length && !daXem('goi')) return theChung(khung, daXem, [
            ['goi', $('[data-b=goi]:not(:disabled)'), 'Bí thì bấm Gợi ý, máy chọn lá giúp bạn.'],
            ['xep', $('[data-b=xep]'), 'Xếp bài theo bộ để dễ thấy đôi, sảnh.'],
            ['hoi', $('[data-b=luat]'), 'Quên bộ nào hay cách chặt thì bấm dấu hỏi.']
        ]);
        if (la.length < 13 && daXem('goi')) return theChung(khung, daXem, [['xep', $('[data-b=xep]'), 'Xếp bài theo bộ để dễ thấy đôi, sảnh.'], ['hoi', $('[data-b=luat]'), 'Quên bộ nào hay cách chặt thì bấm dấu hỏi.']]);
        const baBich = /3 bích/.test($('#b-bao').textContent) && $('#b-tay .la[data-la="0"]'); // ván đầu phải đánh kèm 3 bích
        if (chon.length) {
            if (danh && !danh.disabled) return { khoa: 'danh', o: danh, loi: 'Bấm Đánh để ra bài.' };
            if (baBich && !chon.includes(baBich)) return tro('babich', baBich, 'Ván đầu phải đánh kèm 3 bích. Chạm thêm lá này.');
            return tro('bochon', chon[chon.length - 1], 'Bộ này chưa đánh được. Chạm thêm lá cho đủ bộ, hoặc chạm lại để bỏ.');
        }
        if (baBich) return tro('babich', baBich, 'Bạn có 3 bích nên đi trước. Chạm lá này.');
        const danhDuoc = la.filter(e => !e.classList.contains('mo'));
        if (bo && !bo.disabled && !danhDuoc.length) return { khoa: 'bo', o: bo, loi: 'Không có gì lớn hơn. Bấm Bỏ lượt.' };
        const moVong = !bo || bo.disabled;
        return tro('chon', danhDuoc[0] || la[0], moVong ? 'Bạn mở vòng: chạm lá muốn đánh (một lá, đôi hoặc sảnh).' : 'Chạm lá muốn đỡ. Lá mờ là không đỡ được.');
    }
    function goiYLacuoi(khung, daXem) {
        const $ = s => khung.querySelector(s);
        if (coCua(khung)) return null;
        const cuaToi = $('.bai-toi')?.classList.contains('luot');
        const la = [...khung.querySelectorAll('#b-tay .la')];
        if (!la.length) return null;
        const ho = $('[data-b=ho]');
        if (ho && ho.getAttribute('aria-pressed') !== 'true' && !daXem('ho')) return { khoa: 'ho', o: ho, loi: 'Sắp còn một lá: bấm Hô “Lá cuối!” trước khi đánh.' };
        if (!cuaToi) return daXem('bai') ? null : { khoa: 'bai', o: $('#b-tay'), loi: 'Bài của bạn đây. Tới lượt thì phần này sáng lên, mình sẽ chỉ tiếp.', hieu: true };
        const danh = $('[data-b=danh]'), rut = $('.bai-nut [data-b=rut]'), giu = $('[data-b=bo]'), chon = la.find(e => e.getAttribute('aria-pressed') === 'true');
        if (la.length < 7 && !chon && !daXem('hoi')) return theChung(khung, daXem, [['hoi', $('[data-b=luat]'), 'Quên lá đặc biệt làm gì thì bấm dấu hỏi.']]);
        if (daXem('hoi')) return 'het';
        if (chon) return danh && !danh.disabled ? { khoa: 'danh', o: danh, loi: 'Bấm Đánh.' } : tro('bochon', chon, 'Lá này không khớp. Chạm lại để bỏ, chọn lá sáng.');
        const danhDuoc = la.filter(e => !e.classList.contains('mo'));
        if (danhDuoc.length) return tro('chon', danhDuoc.find(e => e.classList.contains('vua-rut')) || danhDuoc[0], 'Chạm một lá sáng: cùng màu hoặc cùng số với lá giữa chiếu.');
        if (rut && !rut.disabled) return { khoa: 'rut', o: rut, loi: 'Không có lá khớp. Bấm Rút bài.' };
        return giu ? { khoa: 'giu', o: giu, loi: 'Lá vừa rút không khớp. Bấm Giữ lại, qua lượt.' } : null;
    }

    HuongDan.them('tienlen', tienlen);
    HuongDan.them('lacuoi', lacuoi);
})();
