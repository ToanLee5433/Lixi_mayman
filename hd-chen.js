// Cách chơi Chen Chợ Tết bằng hình. Luật lấy đúng theo chen-core.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined' || typeof ChenCore === 'undefined') return;
    const C = ChenCore;
    const cc = ten => `art/3d/cc-${ten}.webp?v=chen1`;
    const HANG = { mangcau: 'h-mangcau.webp?v=tro7', dua: 'h-dua.webp?v=tro7', dudu: 'h-dudu.webp?v=tro7', xoai: 'h-xoai.webp?v=tro7', la: 'h-la.webp?v=tro7', nep: 'h-nep.webp?v=chen1', nhan: 'h-nhan.webp?v=chen1', dao: 'h-hoadao.webp?v=tro7', mai: 'h-hoamai.webp?v=tro7', ga: 'h-ga.webp?v=tro7', lixi: 'h-lixi.webp?v=tro7', do: 'i-chu.webp?v=gam1', banhchung: 'h-banhchung.webp?v=tro7', phao: 'i-phao.webp?v=gam1' };
    const h = ten => 'art/3d/' + HANG[ten];
    const mat = (nv, kieu = 'hoi') => `art/3d/n-${nv}-${kieu}.webp?v=tro1`;
    const ngua = g => cc('ngua-' + g);

    // Một ô sạp như trên bàn: hình hàng và tên. lop: toi (đang sáng), chon, vang, duong
    function sap(v, x, y, mon, ten, lop = '', w = 17) {
        return v.o(`${mon ? `<img src="${h(mon)}" alt="">` : ''}${ten ? `<small>${ten}</small>` : ''}`, x, y, w, w * 1.05, 'sap ' + lop);
    }
    const la = (v, n, x, y, lop = '', w = 13) => v.o(`<b>${n}</b><small>bước</small>`, x, y, w, w * 1.3, 'the ' + lop);
    const boLa = (v, y, chon, mat = []) => [1, 2, 3, 4, 5, 6].map((n, i) => la(v, n, 8 + i * 16.8, y, n === chon ? 'chon' : mat.includes(n) ? 'mo' : '')).join('');
    const nut = (v, text, x, y, w) => v.o(`<span class="btn btn-gold" style="width:${w}cqw;min-height:12cqw;padding:1cqw 2cqw;font-size:4.200cqw">${text}</span>`, x, y, w, 12);

    const buoc = [
        {
            ten: 'Gom đồ Tết, nhiều lộc nhất thì thắng',
            loi: 'Chợ họp 8 hoặc 12 phiên. Hết phiên cuối, ai nhiều lộc nhất là nhất.',
            hinh: v => ['banhchung', 'mangcau', 'dao', 'ga', 'lixi'].map((m, i) => v.hinh(h(m), 12 + i * 19, 17, 14, 'hd-nhay', `animation-delay:${i * .15}s`)).join('')
                + [['ti', 'Bạn: 38', 50, 46, 27], ['ba', '31', 16, 56, 19], ['bac', '24', 82, 56, 19]].map(([nv, lo, x, y, w]) => v.hinh(mat(nv, lo.startsWith('Bạn') ? 'ung' : 'hoi'), x, y, w) + v.chu(lo + ' lộc', x, y + 22, lo.startsWith('Bạn') ? 'vang' : 'nhan')).join('')
                + v.chu('NHẤT', 50, 85, 'do')
        },
        {
            ten: 'Chạm một lá số',
            loi: 'Số trên lá là số ô ngựa sẽ đi, đúng bấy nhiêu. Đi lá nào thì mất lá đó.',
            hinh: v => [0, 1, 2, 3, 4].map(i => sap(v, 12 + i * 19, 27, '', '', i === 4 ? 'toi' : i ? 'duong' : '', 15)).join('')
                + v.hinh(ngua(0), 12, 22, 17) + [1, 2, 3, 4].map(i => v.chu(String(i), 12 + i * 19, 27, 'luc vua')).join('')
                + v.chu('Lá 4 là đi đúng 4 ô', 50, 47, 'nhan') + boLa(v, 74, 4) + v.tay(58.400, 76)
        },
        {
            ten: 'Chạm một ô đang sáng',
            loi: 'Ô sáng là chỗ lá đó tới được. Gặp ngã rẽ thì rẽ hướng nào cũng được, nhưng không quay đầu.',
            hinh: v => [[37, 76], [59, 76], [59, 50]].map(([x, y]) => sap(v, x, y, '', '', 'duong', 16)).join('')
                + [[81, 76]].map(([x, y]) => sap(v, x, y, '', '', '', 16)).join('')
                + sap(v, 15, 76, '', '', '', 16) + v.hinh(ngua(0), 15, 71, 19)
                + sap(v, 59, 23, 'mangcau', 'Cầu', 'chon', 19) + sap(v, 81, 50, 'lixi', 'Lì xì', 'toi', 19)
                + [[37, 76, 1], [59, 76, 2], [59, 50, 3]].map(([x, y, n]) => v.chu(String(n), x, y, 'luc vua')).join('')
                + v.chu('4', 59, 9, 'vang vua') + v.chu('4', 81, 36, 'vang vua')
                + v.mui('M22 76 H59 V34') + v.mui('M59 76 H81 V62', '#ffd263')
                + v.tay(61, 28)
        },
        {
            ten: 'Bấm Chốt, cả nhà lật cùng lúc',
            loi: 'Ai cũng chọn kín rồi mới lật. Trước khi chốt thì đổi ý thoải mái, chốt rồi là thôi.',
            hinh: v => [['ti', 4], ['ba', 2], ['chu', 6], ['bac', 3]].map(([nv, n], i) => v.hinh(mat(nv), 14 + i * 24, 15, 17) + la(v, n, 14 + i * 24, 41, i ? '' : 'chon', 15)).join('')
                + nut(v, 'Chốt: 4 bước tới sạp mãng cầu', 50, 76, 84) + v.tay(84, 77)
        },
        {
            ten: 'Tới sạp một mình thì được hàng',
            loi: 'Món mua được nằm trong giỏ ở đáy màn hình, ngay trên hàng lá số.',
            hinh: v => sap(v, 50, 27, 'mangcau', 'Cầu', 'chon', 24) + v.hinh(ngua(0), 28, 32, 24) + v.dung(68, 14)
                + v.o('', 50, 77, 88, 22, 'khoi')
                + v.chu('Giỏ', 15, 77, '') + ['dua', 'dudu', 'xoai'].map((m, i) => v.hinh(h(m), 49 + i * 14, 77, 11, '', 'opacity:.35;filter:grayscale(1)')).join('')
                + v.hinh(h('mangcau'), 35, 77, 13)
                + v.hinh(h('mangcau'), 50, 27, 13, 'hd-bay', '--dx:-15cqw;--dy:37.500cqw')
        },
        {
            ten: 'Đụng nhau: ai đi ít bước hơn được',
            loi: 'Để dành lá nhỏ lúc cần giành. Bằng bước thì không ai được, hàng nằm lại. Bị chen mất vẫn được 1 lộc an ủi.',
            hinh: v => sap(v, 50, 27, 'xoai', 'Xài', 'chon', 24)
                + v.hinh(ngua(0), 20, 58, 26) + v.hinh(ngua(2), 80, 58, 26, '', 'scale:-1 1')
                + v.mui('M25 46 Q30 27 36 26') + v.mui('M75 46 Q70 27 64 26')
                + v.chu('2 bước', 20, 80, 'vang vua') + v.chu('5 bước', 80, 80, 'nhan vua')
                + v.dung(20, 38) + v.sai(80, 38) + v.chu('Ít hơn thì được', 20, 92, '') + v.chu('Mất phần, +1 lộc', 79, 92, '')
        },
        {
            ten: 'Gom cho đủ bộ thì nhiều lộc',
            loi: 'Giỏ càng đủ bộ càng nhiều lộc. Chạm vào giỏ lúc đang chơi để xem mình được bao nhiêu.',
            nen: 'sang',
            hinh: v => {
                const hang = (mon, y, tong, ten) => mon.map((m, i) => v.hinh(h(m), 9 + i * 12.500, y, 11)).join('') + v.chu(ten, 66, y, '') + v.chu(tong, 89, y, 'vang');
                return hang(['mangcau', 'dua', 'dudu', 'xoai'], 11, '12', 'Mâm quả') + hang(['la', 'nep', 'nhan'], 31, '10', 'Bánh chưng') + hang(['do', 'do'], 51, '8', 'Câu đối') + hang(['ga'], 71, '4', 'Gà cúng') + hang(['dao', 'mai'], 90, '1/cành', 'Đào mai');
            }
        },
        {
            ten: 'Sạp vàng: thêm 4 lộc',
            loi: 'Phiên nào cũng có một sạp vàng, biển của nó nằm ngay phía trên bàn. Ai cũng nhắm vào đó, coi chừng đụng nhau.',
            hinh: v => v.chu('SẠP VÀNG +4', 50, 13, 'vang vua') + sap(v, 50, 52, 'mai', 'Mai', 'vang', 30)
                + v.hinh(ngua(0), 17, 66, 24) + v.hinh(ngua(1), 83, 66, 24, '', 'scale:-1 1') + v.mui('M22 54 Q27 45 33 49') + v.mui('M78 54 Q73 45 67 49') + v.chu('+4', 72, 33, 'do vua')
        },
        {
            ten: 'Cài pháo để đuổi người khác',
            loi: 'Bấm nút pháo, chạm một sạp, rồi chọn đường đi như thường. Ai tới sạp đó trong phiên này sẽ bỏ chạy, không mua được. Pháo không nổ với người nhà mình.',
            hinh: v => v.o(`<img src="${h('phao')}" alt="" style="width:12cqw">`, 14, 74, 18, 20, 'khoi') + v.chu('1. Bấm pháo', 17, 56, 'nhan')
                + sap(v, 50, 42, 'ga', 'Gà', 'chon', 24) + v.hinh(h('phao'), 40, 55, 13) + v.chu('2. Chạm sạp', 50, 14, 'nhan')
                + v.hinh(ngua(1), 82, 48, 25) + v.chu('ĐOÀNG!', 74, 24, 'do vua') + v.sai(90, 70) + v.tay(14, 76)
        }
    ];

    // ---------- Luật đầy đủ ----------
    const m = (ten, loi, hinh, nen = '') => ({ ten, loi, hinh, nen });
    const giua = (mon, chu, lop = 'vang to') => v => v.hinh(h(mon), 50, 38, 56) + (chu ? v.chu(chu, 50, 80, lop) : '');
    const o = (src, chu) => v => v.hinh(src, 50, 39, 62) + v.chu(chu, 50, 82, 'vang');
    const luat = [
        { ten: 'Đi ngựa', muc: [
            m('Đi đúng số bước', 'Không đi thiếu, không đi thừa, không quay đầu lại ô vừa đi qua. Đứng chung ô với người khác được.', v => v.hinh(ngua(0), 50, 40, 70) + v.chu('4 ô', 50, 82, 'vang')),
            m('Còn 1 lá thì nhận lại cả bộ', 'Lá đã đi thì bỏ. Khi trên tay chỉ còn một lá, bạn được phát lại đủ 1 tới 6.', v => [1, 2, 3, 4, 5, 6].map((n, i) => la(v, n, 20 + (i % 3) * 30, 28 + Math.floor(i / 3) * 44, n === 3 ? '' : 'mo', 25)).join('')),
            m('Hết giờ (bàn nhiều máy)', 'Ai không kịp chốt thì máy đi hộ: lấy lá to nhất, không cài pháo.', v => v.chu('⏳', 50, 40, 'to') + v.chu('lá to nhất', 50, 76, 'vang'))
        ] },
        { ten: 'Ở sạp hàng', muc: [
            m('Hàng ế kèm thêm lộc', 'Sạp không ai mua được thì phiên sau kèm thêm 1 lộc, dồn tối đa 4. Số +lộc hiện ngay trên sạp.', v => sap(v, 50, 50, 'lixi', 'Lì xì', '', 62) + v.chu('+4', 78, 20, 'do to')),
            m('Sạp đồ gói bánh', 'Ai mua thì được đúng nguyên liệu mình đang thiếu: lá dong, gạo nếp hoặc nhân thịt.', v => v.hinh(h('la'), 26, 30, 40) + v.hinh(h('nep'), 74, 30, 40) + v.hinh(h('nhan'), 50, 68, 40)),
            m('Sạp lì xì', 'Được ngay 3 tới 8 lộc.', giua('lixi', '3–8')),
            m('Sạp đang nghỉ', 'Sạp đóng cửa thì tới cũng không mua được gì. Phiên sau chợ có thể bày hàng lại.', v => v.chu('Nghỉ', 50, 50, 'nhan to')),
            m('Người cùng nhà giành nhau', 'Chơi chia đội: người cùng đội không tranh của nhau, một người lấy hàng cho cả đội.', v => v.hinh(mat('ba'), 30, 42, 46) + v.hinh(mat('na'), 70, 58, 46))
        ] },
        { ten: 'Ghé chỗ khác (ai tới cũng được, không phải giành)', muc: [
            m('Đình làng', 'Thắp hương được 3 lộc.', o(cc('dinh'), '+3 lộc')),
            m('Ông đồ', 'Được một vế đối. Đủ đôi được 8 lộc, lẻ một vế cuối chợ được 1 lộc.', o(h('do'), '+1 vế')),
            m('Quầy pháo', 'Thêm một quả pháo, mang tối đa 2. Túi đầy rồi thì đổi ra 2 lộc.', o(h('phao'), '+1 pháo')),
            m('Sòng bầu cua', 'Máy tự xóc ba viên, được 2, 4, 6 hoặc 8 lộc tuỳ trúng mấy con.', v => v.hinh('art/3d/h-bau.webp?v=tro7', 30, 36, 42) + v.hinh('art/3d/h-cua.webp?v=tro7', 70, 36, 42) + v.chu('2–8', 50, 80, 'vang to')),
            m('Nhà mình', 'Về nhà được mẹ dúi 3 lộc.', o(cc('nha-0'), '+3 lộc')),
            m('Nhà người ta', 'Xông đất: bạn được 2 lộc, chủ nhà được 1. Nhà không có ai thì được 1.', o(cc('nha-1'), '+2 lộc'))
        ] },
        { ten: 'Tính lộc cuối chợ', muc: [
            m('Mâm Cầu Vừa Đủ Xài', 'Đủ 1, 2, 3, 4 món khác nhau được 1, 3, 7, 12 lộc. Có món thứ hai thì tính thêm một mâm nữa theo cùng cách.', v => ['mangcau', 'dua', 'dudu', 'xoai'].map((x, i) => v.hinh(h(x), 28 + (i % 2) * 44, 24 + Math.floor(i / 2) * 34, 38)).join('') + v.chu('12', 50, 88, 'vang')),
            m('Nồi bánh chưng', 'Đủ lá dong, gạo nếp, nhân thịt được 10 lộc. Bao nhiêu nồi tính bấy nhiêu.', giua('banhchung', '10')),
            m('Đôi câu đối', 'Hai vế thành một đôi được 8 lộc.', v => v.hinh(h('do'), 30, 40, 44) + v.hinh(h('do'), 70, 40, 44) + v.chu('8', 50, 82, 'vang to')),
            m('Gà cúng', 'Mỗi con 4 lộc.', giua('ga', '4')),
            m('Đào và mai', 'Mỗi cành 1 lộc. Nhà nhiều cành nhất được thêm 6, nhà nhì thêm 3 (khi có từ ba nhà). Bằng nhau thì đều được.', v => v.hinh(h('dao'), 30, 36, 50) + v.hinh(h('mai'), 70, 36, 50) + v.chu('+6', 50, 80, 'vang to')),
            m('Bằng lộc nhau', 'Ai nhiều cành hoa hơn thì xếp trên. Vẫn bằng thì ai nhặt nhiều lộc hơn.', v => v.hinh(mat('co', 'ung'), 30, 40, 50) + v.hinh(mat('chu', 'ung'), 70, 40, 50) + v.chu('=', 50, 80, 'vang to'))
        ] },
        { ten: 'Chuyện trong phiên (cứ ba phiên một chuyện)', muc: [
            m('Múa lân', 'Lân ghé một sạp: ai tới đó được thêm 5 lộc.', v => v.chu('Lân', 50, 34, 'do to') + v.chu('+5', 50, 74, 'vang to')),
            m('Chợ hoa xả hàng', 'Phiên này sạp đào, mai cho hẳn hai cành.', v => v.hinh(h('dao'), 32, 40, 52) + v.hinh(h('mai'), 68, 40, 52) + v.chu('×2', 50, 82, 'do to')),
            m('Đốt pháo mừng', 'Cả bàn được phát thêm một quả pháo.', giua('phao', '+1')),
            m('Hàng xóm dúi lộc', 'Người đang ít lộc nhất được dúi thêm 4.', giua('lixi', '+4')),
            m('Phiên giao thừa', 'Phiên cuối cùng: mọi sạp kèm thêm 3 lộc.', v => v.chu('Giao thừa', 50, 34, 'vang vua') + v.chu('+3', 50, 70, 'to'))
        ] },
        { ten: 'Mỗi người một mẹo', muc: Object.entries(C.CHARS).map(([nv, c]) => m(`${c.ten}: ${c.meo}`, c.ta, v => v.hinh(mat(nv, 'ung'), 50, 50, 86))) }
    ];

    // ---------- Bàn tay chỉ trong ván đầu ----------
    function goiY(khung, daXem) {
        const $ = s => khung.querySelector(s);
        if (khung.classList.contains('cc-cho-canh') || khung.classList.contains('cc-dien') || !$('#cc-xem').hidden || !$('#cc-ket').hidden) return null;
        if (!$('#cc-che').hidden) return { khoa: 'che', o: $('#cc-che .btn'), loi: 'Cầm máy rồi bấm vào đây, đừng cho người khác nhìn.' };
        const cai = $('.cc-o.cai'), chon = $('.cc-o.chon'), la = $('.cc-la-bai[aria-pressed=true]'), chot = $('#cc-chot');
        if (cai) return { khoa: 'cai', o: chot, loi: 'Chạm một sạp trên bàn để cài pháo.' };
        const phien = Number($('#cc-phien').textContent.match(/(\d+)\//)?.[1] || 0);
        if (!chon && !la && phien > 1) { // đã đi được một phiên: chỉ thêm những thứ còn lại, mỗi thứ một lần
            const them = [
                ['gio', $('#cc-mam'), 'Hàng mua được nằm trong giỏ này. Chạm vào để xem mình đang được bao nhiêu lộc.'],
                ['vang', $('[data-c=vang]:not([hidden])'), 'Sạp vàng phiên này, ai giành được thêm 4 lộc. Chạm để xem nó ở đâu.'],
                ['phao', $('[data-c=phao]:not(:disabled)'), 'Muốn chặn người khác: bấm pháo rồi chạm một sạp.'],
                ['hoi', $('[data-c=luat]'), 'Quên cách chơi thì bấm dấu hỏi này.']
            ];
            for (const [khoa, o, loi] of them) if (o && !daXem(khoa)) return { khoa, o, loi, hieu: true };
            return 'het';
        }
        if (chot.disabled && !chon && !$('.cc-la-bai:not(:disabled)')) return null;
        if (chon) return { khoa: 'chot', o: chot, loi: 'Bấm Chốt. Cả nhà sẽ lật cùng lúc.' };
        if (la) {
            // Chỉ một ô sáng đang thật sự nhìn thấy: ưu tiên sạp còn hàng, không nằm dưới tấm chữ phía trên
            const vung = $('#cc-vong').getBoundingClientRect(), hud = $('.cc-hud').getBoundingClientRect();
            const thay = [...khung.querySelectorAll('.cc-o.toi')].filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > vung.left + 20 && x < vung.right - 20 && y > Math.max(vung.top, hud.bottom) + 10 && y < vung.bottom - 10; });
            const o = thay.find(e => e.classList.contains('cc-sap') && !e.classList.contains('dong')) || thay[0];
            return o ? { khoa: 'o', o, loi: 'Chạm một ô đang sáng. Đó là chỗ ngựa tới được.' } : null;
        }
        const nen = $('.cc-la-bai[data-la="4"]:not(:disabled)') || $('.cc-la-bai:not(:disabled)');
        return nen ? { khoa: 'la', o: nen, loi: 'Chạm một lá số. Số là số ô ngựa sẽ đi.' } : null;
    }

    HuongDan.them('chencho', {
        ten: 'Chen Chợ Tết', bia: cc('bia'), buoc, luat,
        chi: { khung: '.cc-san', goiY },
        choiThu: () => { const nut = document.getElementById('cc-nhanh'); return nut && !document.querySelector('.cc-san') ? () => nut.click() : null; }
    });
})();
