// Cách chơi Ô ăn quan bằng hình. Luật lấy theo play() trong hoi-data.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    // Chỗ từng ô trên hình, xếp như bàn thật: hàng dưới 1..5 trái sang phải, hàng trên 11..7, quan 0 và 6 hai đầu
    const COT = [23.500, 36.750, 50, 63.250, 76.500];
    const cho = i => i === 0 ? [9, 50] : i === 6 ? [91, 50] : i < 6 ? [COT[i - 1], 61] : [COT[11 - i], 39];
    const vien = n => Array.from({ length: Math.min(n, 9) }, () => '<i></i>').join('');
    /**
     * Một bàn cờ. so[i]: số dân trong ô; quan: ô quan nào còn quan; lop[i]: lớp làm nổi ('chon', 'sang', 'an', 'toi').
     * y: đẩy cả bàn lên xuống (phần trăm).
     */
    function ban(v, so, { quan = [true, true], lop = {}, y = 0 } = {}) {
        let html = '';
        for (let i = 0; i < 12; i++) {
            const [x, cy] = cho(i), laQuan = i % 6 === 0, to = laQuan && quan[i / 6], tong = so[i] + (to ? 10 : 0);
            html += v.o(`<span class="hd-soi">${to ? '<i class="to"></i>' : ''}${vien(so[i])}</span>${tong ? `<b>${tong}</b>` : ''}`, x, cy + y, 12, laQuan ? 33 : 16, `oq ${laQuan ? 'oq-quan' : ''} ${lop[i] ? 'oq-' + lop[i] : ''}`);
        }
        return html;
    }
    const DAU_VAN = [0, 5, 5, 5, 5, 5, 0, 5, 5, 5, 5, 5];
    const so = (o = {}) => DAU_VAN.map((n, i) => o[i] ?? 0);
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });

    const buoc = [
        {
            ten: 'Ăn được nhiều quân hơn thì thắng',
            loi: 'Hàng dưới là của bạn. Mỗi viên dân tính 1 điểm, mỗi viên quan to tính 10.',
            hinh: v => ban(v, DAU_VAN) + v.chu('Ô quan: 10', 14, 20, 'do') + v.chu('Ô dân: 5 viên', 50, 9, 'nhan') + v.chu('Bên đối thủ', 50, 22, '') + v.chu('Bên bạn', 50, 80, 'vang')
        },
        {
            ten: 'Chọn một ô của bạn, rồi chọn chiều',
            loi: 'Chạm một ô sáng ở hàng dưới, sau đó bấm Sang trái hoặc Sang phải.',
            hinh: v => ban(v, DAU_VAN, { lop: { 1: 'sang', 2: 'chon', 3: 'sang', 4: 'sang', 5: 'sang' }, y: -10 }) + v.tay(36.750, 52)
                + v.nut('← Sang trái', 29, 84, 38, '') + v.nut('Sang phải →', 71, 84, 38)
        },
        {
            ten: 'Bốc hết, rải mỗi ô một viên',
            loi: 'Quân trong ô bạn chọn được rải lần lượt từng viên theo chiều đã chọn.',
            hinh: v => ban(v, [0, 5, 0, 6, 6, 6, 1, 6, 5, 5, 5, 5], { lop: { 2: 'toi', 3: 'sang', 4: 'sang', 5: 'sang', 6: 'sang', 7: 'sang' } })
                + v.mui('M37 74 Q64 90 90 72') + v.mui('M92 30 Q86 16 77 30') + v.chu('Bốc ô này', 30, 88, 'nhan') + v.chu('+1 mỗi ô', 70, 89, 'vang')
        },
        {
            ten: 'Ô kế còn dân: bốc lên rải tiếp',
            loi: 'Viên cuối vừa rơi, nhìn ô ngay sau đó. Có dân thì bốc hết ô ấy rải tiếp.',
            hinh: v => ban(v, [0, 6, 0, 1, 7, 6, 1, 6, 5, 5, 5, 5], { lop: { 3: 'sang', 4: 'chon' } })
                + v.chu('Viên cuối rơi đây', 42, 84, 'nhan') + v.chu('Bốc ô này rải tiếp', 66, 16, 'vang') + v.mui('M63 24 V50', '#fff3a0') + v.tay(63.250, 63)
        },
        {
            ten: 'Ô kế trống, ô sau có quân: ăn!',
            loi: 'Bỏ qua ô trống, bạn được ăn hết quân trong ô ngay sau nó. Ăn được cả ô quan.',
            hinh: v => ban(v, [0, 1, 1, 1, 0, 8, 1, 6, 5, 5, 5, 5], { lop: { 3: 'sang', 5: 'an' } })
                + v.chu('Rơi cuối', 45, 83, 'nhan') + v.chu('Trống', 63.250, 93, '') + v.chu('Ăn 8!', 81, 83, 'do vua')
        },
        {
            ten: 'Cứ cách một ô trống là ăn tiếp',
            loi: 'Ăn xong, nếu lại gặp một ô trống rồi tới ô có quân thì ăn luôn ô đó.',
            hinh: v => ban(v, [0, 1, 0, 6, 0, 7, 1, 4, 5, 5, 5, 5], { lop: { 3: 'an', 5: 'an' } })
                + v.chu('Trống', 36.750, 82, '') + v.chu('Ăn ①', 50, 92, 'do') + v.chu('Trống', 63.250, 82, '') + v.chu('Ăn ②', 76.500, 92, 'do')
        },
        {
            ten: 'Khi nào mất lượt?',
            loi: 'Gặp hai ô trống liền nhau, hoặc ô kế là ô quan đang có quân, thì dừng.',
            hinh: v => ban(v, [0, 4, 1, 1, 0, 0, 1, 5, 5, 5, 5, 5], { lop: { 3: 'sang' } })
                + v.sai(63.250, 61) + v.sai(76.500, 61) + v.chu('Hai ô trống: dừng', 70, 83, 'do') + v.chu('Rơi cuối', 48, 94, 'nhan')
        },
        {
            ten: 'Hai ô quan trống thì hết ván',
            loi: 'Dân còn lại bên nào thì thuộc bên đó. Ai nhiều điểm hơn thì thắng.',
            hinh: v => ban(v, so({ 2: 3, 4: 1, 8: 2 }), { quan: [false, false], lop: { 0: 'sang', 6: 'sang' }, y: -8 })
                + v.chu('Bạn 38', 28, 80, 'vang vua') + v.chu('Máy 32', 72, 80, 'nhan vua')
        }
    ];
    const luat = [
        { ten: 'Ít gặp nhưng quan trọng', muc: [
            m('Hết dân thì rải lại', 'Tới lượt mà năm ô của bạn đều trống: lấy 5 điểm đã ăn rải lại mỗi ô một viên.', v => Array.from({ length: 5 }, (_, i) => v.o('<span class="hd-soi"><i></i></span>', 14 + i * 18, 40, 15, 20, 'oq oq-sang')).join('') + v.chu('−5 điểm', 50, 76, 'do vua')),
            m('Thiếu thì vay', 'Chưa đủ 5 điểm thì vay đối thủ, điểm hiện chữ “nợ”.', v => v.chu('nợ 3', 50, 50, 'do to')),
            m('Ô quan đã bị ăn', 'Sau khi quan bị ăn, ô đó tính như ô thường: trống thì vẫn là ô trống.', v => v.o('', 50, 50, 40, 80, 'oq oq-quan'))
        ] },
        { ten: 'Cách chơi khác', muc: [
            m('Đấu với người nhà', 'Bé Na dễ, Chú Tư vừa, Bà Năm khó. Hai người thì ngồi đối diện, mỗi người một hàng.', v => v.hinh('art/3d/n-ti-hoi.webp?v=tro1', 30, 52, 44) + v.hinh('art/3d/n-ba-hoi.webp?v=tro1', 72, 52, 44)),
            m('Bí thì mách nước', 'Đấu Bé Na thì mách thoải mái. Đấu Chú Tư, Bà Năm được mách ba lần mỗi ván.', v => v.chu('Mách', 50, 38, 'vang vua') + v.tay(50, 68)),
            m('Thế cờ hôm nay', 'Mỗi ngày một thế, đi đúng một nước. Ăn đậm nhất được ba sao.', v => v.chu('★★★', 50, 45, 'do to')),
            m('Luật mỗi nơi mỗi khác', 'Trên mạng có nơi tính “quan non”. Bàn ở đây không có luật đó: ăn được lúc nào cũng được.', v => v.chu('Quan non?', 50, 40, 'nhan vua') + v.sai(50, 70))
        ] }
    ];

    // ---------- Bàn tay chỉ trong ván đầu ----------
    let daDi = false;
    function goiY(khung, daXem) {
        const vung = khung.querySelector('.hoi-board'), $ = s => khung.querySelector(s), way = $('#hoi-way');
        if (daXem('hoi')) return 'het';
        if (way && !way.hidden && way.getBoundingClientRect().height) { daDi = true; return { khoa: 'chieu', vung, o: way.querySelector('[data-way="1"]'), loi: 'Chọn chiều rải: trái hoặc phải.' }; }
        const o = khung.querySelectorAll('.hoi-board button.can');
        if (!o.length) return null;
        if (daDi) return { khoa: 'hoi', o: document.getElementById('hd-nut-trang'), loi: 'Quên cách ăn thì bấm đây xem lại.', hieu: true };
        return { khoa: 'o', vung, o: o[Math.floor(o.length / 2)], loi: 'Chạm một ô sáng ở hàng dưới.' };
    }

    const choiThu = () => document.querySelector('.hoi-quan') ? () => document.querySelector('.hoi-board')?.scrollIntoView({ block: 'center' }) : null;
    HuongDan.them('oanquan', { nen: '', buoc, luat, chi: { khung: '.hoi-quan', goiY }, choiThu });
})();
