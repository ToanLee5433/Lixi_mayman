// Cách chơi Nổ Như Pháo bằng hình. Luật lấy theo phao-core.js và phao-ban.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const h = ten => `art/3d/h-${ten}.webp?v=tro7`;
    const mat = (nv, tam = 'hoi') => `art/3d/n-${nv}-${tam}.webp?v=tro1`;
    const MON = { banhchung: 'Bánh chưng', hoamai: 'Hoa mai', lixi: 'Lì xì', de: 'Dê Lộc' };
    // Lá bài y như lá trên tay ở bàn (lớp .phao-la của phao.css)
    const la = (mon, x, y, w, lop = '') => `<span class="phao-la hd-phao-la hd-la ${lop}" style="left:${x}%;top:${y}%;width:${w}cqw"><img src="${h(mon)}" alt="" draggable="false"><span>${MON[mon]}</span></span>`;
    const up = (x, y, w) => `<span class="phao-la up hd-phao-la hd-la" style="left:${x}%;top:${y}%;width:${w}cqw"></span>`;
    // Ống pháo: n quả còn lại, cham quả đầu sắp bị châm
    const ong = (v, x, y, n, cham, w = 70) => v.o(`<span class="hd-ong">${Array.from({ length: n }, (_, i) => `<i class="${i < cham ? 'cham' : ''}"></i>`).join('')}</span>`, x, y, w, 12);
    const vien = (v, con, x, y, w = 14) => v.o(`<img src="${h(con)}" alt="">`, x, y, w, w, 'kem vien');
    const BUA = {
        nuoc: ['Nước', '<path d="M12 3c3.500 4.500 6 7.800 6 11a6 6 0 01-12 0c0-3.200 2.500-6.500 6-11z"/>'],
        soi: ['Lúp', '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>'],
        dau: ['Dầu', '<path d="M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 01-11 0c0-2.500 1.500-4 2.500-5 0 2 1 3 2 3 1.500-2.500-.500-5.500 1-9z"/>'],
        do: ['Đỡ', '<path d="M12 3l7.500 3v5.500c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V6z"/>']
    };
    const bua = (v, k, x, y, w = 17) => v.o(`<svg viewBox="0 0 24 24" aria-hidden="true">${BUA[k][1]}</svg><span>${BUA[k][0]}</span>`, x, y, w, w, 'bua');
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });

    const buoc = [
        {
            ten: 'Đừng để pháo nổ vào mặt',
            loi: 'Cả nhà ngồi quanh mâm chơi trò nói xạo. Ai thua phải châm pháo, nổ là ra khỏi mâm. Còn một người sạch mặt thì thắng.',
            hinh: v => [['chu', 'gat', 17], ['ba', 'gat', 83]].map(([nv, t, x]) => v.hinh(mat(nv, t), x, 40, 24, '', 'filter:brightness(.45) saturate(.5)') + v.chu('Nổ!', x, 18, 'do vua') + v.chu('Ra mâm', x, 64, '')).join('')
                + v.hinh(mat('ti', 'ung'), 50, 40, 34) + v.chu('Bạn thắng', 50, 68, 'vang vua') + v.hinh('art/3d/h-phao.webp?v=tro7', 50, 86, 16)
        },
        {
            ten: 'Úp lá và nói toàn món của vòng',
            loi: 'Mỗi vòng có một món. Úp 1 đến 3 lá, lá nào cũng tính là món đó, dù thật hay xạo. Dê Lộc thế được mọi món.',
            hinh: v => v.chu('Vòng này: Bánh chưng', 50, 9, 'vang') + la('banhchung', 18, 38, 18, 'chon') + la('hoamai', 40, 38, 18, 'chon') + la('banhchung', 62, 40, 18) + la('de', 84, 40, 18)
                + v.tay(68, 71) + v.nut('Úp 2 lá', 50, 70, 46) + v.chu('1 lá thật, 1 lá xạo. Người khác không thấy!', 50, 90, 'nhan hd-be')
        },
        {
            ten: 'Người kế: tin hay hô "Xạo!"',
            loi: 'Tin thì bạn úp tiếp lá của mình. Không tin thì bấm Xạo! để lật các lá người trước vừa úp.',
            hinh: v => v.hinh(mat('co'), 20, 30, 24) + v.chu('“2 lá bánh chưng”', 58, 18, 'nhan') + up(48, 44, 15) + up(64, 44, 15)
                + v.nut('Xạo!', 30, 80, 34, 'btn-red') + v.nut('Úp tiếp', 72, 80, 36) + v.tay(32, 82)
        },
        {
            ten: 'Lật bài: ai sai thì người đó châm',
            loi: 'Có lá không đúng món thì người úp phải châm. Đúng hết thì người hô Xạo phải châm.',
            hinh: v => la('banhchung', 18, 30, 17) + la('hoamai', 36, 30, 17) + v.sai(36, 12) + v.chu('Xạo: người úp châm', 72, 30, 'do')
                + la('banhchung', 18, 74, 17) + la('de', 36, 74, 17) + v.dung(36, 56) + v.chu('Thật: người hô châm', 72, 74, 'luc')
        },
        {
            ten: 'Châm pháo: dây càng dài càng dễ nổ',
            loi: 'Ống của bạn có 12 quả, đúng một quả đùng. Cứ úp thêm một lá, dây dài thêm một quả. Không nổ thì ống vơi đi, lần sau dễ nổ hơn.',
            hinh: v => v.chu('Dây 4 quả', 50, 9, 'vang') + ong(v, 50, 24, 12, 4, 80) + v.chu('4 trên 12: cơ nổ 33%', 50, 40, 'nhan')
                + v.chu('Lần sau ống còn 8', 50, 57, '') + ong(v, 50, 68, 8, 4, 56) + v.chu('4 trên 8: cơ nổ 50%', 50, 82, 'do')
        },
        {
            ten: 'Ba lá bùa, mỗi ván dùng một lần',
            loi: 'Nút nào sáng vàng là dùng được lúc đó, bấm vào là xong.',
            hinh: v => [['nuoc', 'Lúc châm:\ndây còn nửa'], ['soi', 'Tới lượt:\nsoi 1 lá'], ['dau', 'Lúc đi:\ndây thêm 2']].map(([k, t], i) => bua(v, k, 17 + i * 33, 34, 22) + v.chu(t, 17 + i * 33, 70, '')).join('')
        },
        {
            ten: 'Kiểu Lắc bầu cua',
            loi: 'Mỗi người úp bát 5 viên. Đoán cả bàn có ít nhất mấy con gì, người sau đoán cao hơn hoặc hô Xạo. Con lộc tính cho mọi con.',
            hinh: v => v.chu('Bát của bạn', 50, 9, 'nhan') + ['cua', 'ga', 'bau', 'cua', 'nai'].map((c, i) => vien(v, c, 16 + i * 17, 28, 14)).join('')
                + v.chu('“Cả bàn có ít nhất 4 con cua”', 50, 53, 'vang') + v.nut('Đoán cao hơn', 30, 78, 44) + v.nut('Xạo!', 76, 78, 30, 'btn-red')
        }
    ];

    const CON = ['nai', 'bau', 'ga', 'ca', 'cua', 'tom'];
    const luat = [
        { ten: 'Úp bài', muc: [
            m('Tay bài', 'Mỗi vòng mỗi người năm lá. Lá viền vàng là đúng món vòng này.', v => la('lixi', 30, 50, 32) + la('de', 70, 50, 32)),
            m('Hết bài hoặc hết người theo', 'Tay bạn hết bài, hoặc không còn ai khác cầm bài, thì tới lượt bạn buộc phải hô Xạo.', v => v.nut('Xạo!', 50, 50, 70, 'btn-red')),
            m('Ai mở màn', 'Người vừa châm pháo đi trước vòng sau. Người đó nổ rồi thì tới người kế.', v => v.hinh(mat('ti'), 50, 50, 70))
        ] },
        { ten: 'Lắc bầu cua', muc: [
            m('Thế nào là cao hơn', 'Tăng số con, hoặc giữ số con và chọn con đứng sau: Nai, Bầu, Gà, Cá, Cua, Tôm. Không được hô con lộc.', v => CON.map((c, i) => vien(v, c, 20 + i % 3 * 30, i < 3 ? 32 : 68, 26)).join('')),
            m('Mở bát', 'Có người hô Xạo là cả bàn mở bát, đếm con được đoán cộng con lộc. Đủ số thì người hô châm, thiếu thì người đoán châm.', v => vien(v, 'cua', 30, 40, 36) + vien(v, 'cua', 70, 40, 36) + v.chu('Đủ chưa?', 50, 80, 'vang vua'))
        ] },
        { ten: 'Pháo', muc: [
            m('Dây mồi', 'Đầu vòng dây có sẵn một quả. Mỗi lá úp hoặc mỗi lần đoán dài thêm một quả.', v => v.chu('1 + số lá', 50, 50, 'nhan')),
            m('Gáo nước', 'Hắt trước khi châm thì dây còn một nửa, lẻ thì làm tròn lên.', v => bua(v, 'nuoc', 50, 40, 54) + v.chu('5 → 3', 50, 84, 'vang vua')),
            m('Chơi nhiều máy: có giờ', 'Mỗi lượt 40 giây, lúc châm 14 giây. Hết giờ thì máy đánh hộ.', v => v.chu('40s', 50, 38, 'vang to') + v.chu('14s', 50, 76, 'do to'))
        ] },
        { ten: 'Năm kiểu chơi', muc: [
            m('Đấu loại', 'Nổ là ra khỏi mâm. Còn một người thì người đó thắng.', v => v.hinh(mat('ti', 'ung'), 50, 50, 70)),
            m('Nội đấu Ngoại', 'Ngồi xen kẽ hai phe, lượt luôn sang phe kia. Mỗi người được đỡ dây pháo cho người nhà một lần. Phe hết người trước thì thua.', v => v.chu('Nội', 26, 24, 'do vua') + v.chu('Ngoại', 70, 24, 'luc vua') + bua(v, 'do', 50, 66, 48)),
            m('Lộc trời', 'Mỗi vòng một biến cố, xem bảng bên dưới.', v => v.chu('?', 50, 50, 'vang to')),
            m('Pháo tép', 'Ống chỉ có 6 quả nên rất dễ nổ.', v => ong(v, 50, 50, 6, 2, 84)),
            m('Đêm giao thừa', 'Không ai bị loại. Sáu vòng, vòng cuối dây pháo gấp đôi. Ai ít lần ám khói nhất thắng.', v => v.chu('6 vòng', 50, 36, 'nhan vua') + v.chu('cuối ×2', 50, 70, 'do vua'))
        ] },
        { ten: 'Sáu biến cố của Lộc trời', muc: [
            ['Mưa phùn', 'Pháo ẩm, dây chỉ tính một nửa.', '½'], ['Gió lộng', 'Dây mồi sẵn ba quả.', '+3'], ['Kỵ vu oan', 'Hô Xạo trật thì châm gấp đôi.', '×2'],
            ['Đi giật lùi', 'Vòng này đi ngược chiều.', '↺'], ['Dê Lộc đi chơi', 'Dê Lộc, hay con lộc, hết thế được.', '✕'], ['Thần Tài gõ cửa', 'Châm không nổ được trả lại gáo nước hoặc dầu.', '+1']
        ].map(([ten, loi, k]) => m(ten, loi, v => v.chu(k, 50, 50, 'vang to'))) }
    ];

    // ---------- Bàn tay chỉ trong ván đầu ----------
    const hien = e => e && !e.hidden && e.getBoundingClientRect().height > 0;
    let daDi = false; // đã được chỉ nước đi đầu, hết lượt thì chỉ nút dấu hỏi rồi thôi
    function goiY(khung, daXem) {
        const $ = s => khung.querySelector(s), duoi = $('.phao-duoi');
        if (!duoi || hien($('.phao-meo')) || hien($('.phao-ket')) || hien($('.phao-bang')) || hien($('.phao-tai'))) return null;
        if (daXem('hoi')) return 'het';
        const cham = duoi.querySelector('[data-h=cham]:not(:disabled)'), nuoc = duoi.querySelector('[data-h=nuoc]');
        if (cham) return nuoc && !daXem('nuoc') ? { khoa: 'nuoc', o: nuoc, loi: 'Sợ nổ thì hắt gáo nước, dây còn một nửa.', hieu: true } : { khoa: 'cham', o: cham, loi: 'Bạn thua vòng này. Bấm Châm ngòi.' };
        if (!duoi.classList.contains('toi-luot')) {
            if (daDi) return { khoa: 'hoi', o: $('[data-c=luat]'), loi: 'Quên luật thì bấm dấu hỏi này.', hieu: true };
            const tay = duoi.querySelector('.phao-tay, .phao-vien');
            return tay && !daXem('tay') ? { khoa: 'tay', o: tay, loi: duoi.querySelector('.phao-vien') ? 'Bát của bạn. Chỉ bạn thấy 5 viên này.' : 'Bài của bạn. Lá viền vàng là đúng món vòng này.', hieu: true } : null;
        }
        const xao = duoi.querySelector('[data-h=bat]:not(:disabled)'), upNut = duoi.querySelector('[data-h=up]'), keu = duoi.querySelector('[data-h=keu]:not(:disabled)');
        if (xao && !upNut && !keu) return { khoa: 'buocbat', o: xao, loi: 'Hết đường rồi, bấm Xạo!' };
        if (xao && !daXem('bat')) return { khoa: 'bat', o: xao, loi: 'Không tin người trước thì bấm Xạo! Lúc này cứ xem đã.', hieu: true };
        if (upNut) {
            if (!upNut.disabled) daDi = true;
            if (!upNut.disabled) return { khoa: 'up', o: upNut, loi: 'Bấm Úp. Bạn đang nói mấy lá này đều đúng món.' };
            const la = duoi.querySelector('.phao-la.dung[data-h=la]:not(:disabled)') || duoi.querySelector('.phao-la[data-h=la]:not(:disabled)');
            return la ? { khoa: 'la', o: la, loi: la.classList.contains('dung') ? 'Chạm lá viền vàng để úp: đây là nói thật.' : 'Không có lá đúng: chạm một lá để nói xạo.' } : null;
        }
        daDi ||= !!keu;
        return keu ? { khoa: 'keu', o: keu, loi: 'Chọn con và số con, rồi bấm Đoán.' } : null;
    }

    // Bóng nói đứng phía trên cả khay bài, không che lá và bùa
    const tranh = (khung, g) => g && g !== 'het' && g.khoa !== 'hoi' ? { ...g, vung: khung.querySelector('.phao-duoi') } : g;

    const choiThu = () => { const nut = document.querySelector('.phao-sanh [data-s=ngay]'); return nut && !document.querySelector('.phao-san') ? () => nut.click() : null; };
    HuongDan.them('phao', { nen: '', buoc, luat, chi: { khung: '.phao-san', goiY: (khung, daXem) => tranh(khung, goiY(khung, daXem)) }, choiThu });
})();
