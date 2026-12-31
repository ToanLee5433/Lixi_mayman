// Cách chơi Vẽ đoán Tết bằng hình: vẽ một mình và bốn kiểu ở bàn chung.
// Luật, giờ và điểm lấy theo vedoan.js, vedoan-nao.js, tamsao.js, thive.js, degia.js. Đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const mat = ten => `art/3d/dau-${ten}.webp?v=net1`;
    // Tờ giấy, có thể kèm con cua vẽ nguệch ngoạc
    const CUA = '<ellipse cx="50" cy="44" rx="20" ry="14"/><path d="M34 52l-12 8M36 56l-8 12M66 52l12 8M64 56l8 12"/>';
    const CANG = '<path d="M33 37Q18 34 20 22M20 22l-7-6M20 22l7-8M67 37Q82 34 80 22M80 22l-7-8M80 22l7-6M43 31v-8M57 31v-8"/>';
    const giay = (v, x, y, w, ve = CUA + CANG, muc = '#d3141c') => v.o(`<svg viewBox="0 0 100 80" aria-hidden="true"><g fill="none" stroke="${muc}" stroke-width="3" stroke-linecap="round">${ve}</g></svg>`, x, y, w, w * .8, 've-to');
    const mau = (v, y) => ['#2b1512', '#d3141c', '#f07a12', '#f6b91a', '#1e8a4c', '#1c62c9'].map((c, i) => v.o('', 20 + i * 12, y, 8, 8, i === 1 ? 've-mau ve-chon' : 've-mau', `background:${c}`)).join('');
    const chip = (v, ds, y, chon) => ds.map((t, i) => v.chu(t, (i + .5) * 100 / ds.length, y, i === chon ? 'vang' : 'nhan')).join('');
    const nguoi = (v, ds, y, w = 20) => ds.map((t, i) => v.hinh(mat(t), (i + .5) * 100 / ds.length, y, w)).join('');
    const go = (v, chu, y) => v.o(`<span>${chu}</span>`, 39, y, 54, 13, 've-go');
    const KIEU_BAN = [['doantranh', 'Đoán tranh'], ['tamsao', 'Tam sao'], ['thive', 'Thi vẽ'], ['degia', 'Dê giả']];
    const lienKet = () => KIEU_BAN.map(([id, t]) => `<button type="button" class="hd-link hd-ve-kieu" data-hd-mo="${id}">${t}</button>`).join(' ');

    // ---------- Vẽ một mình cho Dê đoán ----------
    const buoc = [
        {
            ten: 'Bạn vẽ, Dê Lộc đoán',
            loi: 'Dê nhìn ra hình bạn vẽ thì bạn được điểm. Vẽ xấu cũng được.',
            hinh: v => v.hinh('art/3d/ve-bia.webp?v=ve1', 50, 50, 100)
        },
        {
            ten: 'Đọc đề rồi bấm “Vẽ luôn”',
            loi: 'Mỗi ván sáu tranh, mỗi tranh một món hay con vật. Kiểu Vẽ kỹ được 2 phút một tranh.',
            hinh: v => v.o('', 50, 50, 74, 62, 've-to') + v.chu('Vẽ trong 120 giây', 50, 27, '', 'color:#5a1608') + v.chu('con cua', 50, 43, 'to', 'color:#a30d16') + v.nut('Vẽ luôn', 50, 65, 40) + v.tay(58, 68)
        },
        {
            ten: 'Đè ngón tay rồi kéo để vẽ',
            loi: 'Chọn màu và cỡ bút ở dưới. Có tẩy, bỏ nét vừa vẽ và xoá hết.',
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
            ten: 'Rủ cả nhà: bốn kiểu chơi ở bàn',
            loi: `Tối đa tám máy. Chạm để xem cách chơi:<br>${lienKet()}`,
            hinh: v => [['Đoán tranh', 'vui'], ['Tam sao', 'soc'], ['Thi vẽ', 'cool'], ['Dê giả', 'nghi']].map(([t, n], i) => v.hinh(mat(n), i % 2 ? 71 : 29, i < 2 ? 25 : 68, 26) + v.chu(t, i % 2 ? 71 : 29, i < 2 ? 45 : 88, 'vang')).join('')
        }
    ];
    const so = chu => v => v.chu(chu, 50, 50, 'vang to');
    const luat = [
        { ten: 'Năm kiểu vẽ một mình', muc: [
            m('Vẽ kỹ', '2 phút một tranh. Dê chỉ chốt khi bạn bấm Xong hoặc hết giờ, vẽ càng giống càng nhiều điểm.', so('120s')),
            m('Nhanh tay', '45 giây. Vẽ đủ nét là Dê chen ngang chốt luôn, càng sớm càng nhiều điểm.', so('45s')),
            m('Một nét', '75 giây, chỉ một nét. Nhấc tay lên là chấm.', so('1 nét')),
            m('Nhắm mắt', '90 giây, giấy trắng trơn trong lúc vẽ. Bấm Xong mới thấy mình vẽ gì.', so('?')),
            m('Năm nét', '2 phút, được đúng năm nét.', so('5 nét'))
        ] },
        { ten: 'Đề hôm nay và sổ hình', muc: [
            m('Sáu tranh hôm nay', 'Cả nước vẽ chung sáu đề, mỗi ngày một lần. Khoe điểm vào nhóm nhà.', v => v.chu('6 đề', 50, 50, 'do to')),
            m('Sổ 100 hình', 'Hình nào Dê đoán ra thì tranh của bạn được dán vào sổ.', v => giay(v, 32, 36, 34) + giay(v, 68, 66, 34))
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

    // ---------- Bốn kiểu ở bàn chung ----------
    const TEN_KIEU = ['Đoán tranh', 'Tam sao', 'Thi vẽ', 'Dê giả'];
    const moBan = (kieu, toiThieu) => ({
        ten: `Chủ bàn chọn “${kieu}” rồi bấm Bắt đầu vẽ`,
        loi: `Cần từ ${toiThieu} người, tối đa tám. Chọn đề Dễ vẽ hoặc Khó${kieu === 'Dê giả' ? '' : ', và giờ vẽ 90, 150 hoặc 210 giây'}.`,
        hinh: v => chip(v, TEN_KIEU.slice(0, 2), 11, TEN_KIEU.indexOf(kieu)) + chip(v, TEN_KIEU.slice(2), 26, TEN_KIEU.indexOf(kieu) - 2) + chip(v, ['Dễ vẽ', 'Khó'], 45, 0)
            + (kieu === 'Dê giả' ? nguoi(v, ['cool', 'vui', 'soc'], 64, 18) : chip(v, ['90 giây', '150 giây', '210 giây'], 63, 1)) + v.nut('Bắt đầu vẽ', 50, 83, 56) + v.tay(64, 86)
    });
    const chungBan = m('Vào bàn', 'Một người mở bàn, người khác nhập mã hoặc bấm đường dẫn. Ai vào giữa ván thì đợi ván sau.', v => nguoi(v, ['cool', 'vui'], 50, 40));

    HuongDan.them('doantranh', { buoc: [
        moBan('Đoán tranh', 'hai'),
        {
            ten: 'Tới lượt bạn: chọn một trong ba đề',
            loi: 'Đề sau khó hơn đề trước, được thêm giờ vẽ và thêm điểm. Có 15 giây để chọn.',
            hinh: v => [['con cua', 'Dễ · 150 giây'], ['bánh chưng', 'Vừa · 188 giây'], ['múa lân', 'Khó · 225 giây']].map(([t, n], i) => v.o(`<b>${t}</b><small>${n}</small>`, 50, 20 + i * 30, 70, 19, i === 1 ? 've-de ve-chon' : 've-de')).join('') + v.tay(66, 53)
        },
        {
            ten: 'Vẽ cho cả bàn đoán',
            loi: 'Chỉ vẽ, đừng viết chữ. Cả nhà thấy nét vẽ hiện dần trên máy mình.',
            hinh: v => v.chu('Bạn vẽ: con cua', 50, 9, 'vang') + giay(v, 50, 50, 68) + v.tay(32, 34, 'keo hd-ve') + mau(v, 91)
        },
        {
            ten: 'Người khác gõ đáp án',
            loi: 'Không cần bỏ dấu. Tên gọi vùng miền đều đúng, heo hay lợn, nón hay mũ.',
            hinh: v => giay(v, 40, 36, 56) + v.hinh(mat('vui'), 83, 30, 22) + v.chu('_ _ _   _ _ _', 40, 66, 'vua') + go(v, 'con cua', 83) + v.nut('Đoán', 82, 83, 26) + v.tay(86, 87)
        },
        {
            ten: 'Đoán càng sớm càng nhiều điểm',
            loi: 'Người đoán đúng được 50 đến 130 điểm. Người vẽ được 25 điểm cho mỗi người đoán ra, đề khó cộng thêm.',
            hinh: v => [['vui', 'Đoán sớm', '+130', 'vang'], ['cool', 'Đoán trễ', '+55', 'nhan'], ['soc', 'Người vẽ', '+25', 'nhan']].map(([n, t, d, lop], i) => v.hinh(mat(n), 18, 22 + i * 29, 22) + v.chu(t, 50, 22 + i * 29, lop) + v.chu(d, 82, 22 + i * 29, 'vua')).join('')
        }
    ], luat: [
        { ten: 'Trong ván', muc: [
            chungBan,
            m('Gợi ý hiện dần', 'Lúc đầu chỉ thấy số ô chữ. Gần nửa giờ lộ một chữ cái, gần ba phần tư giờ lộ thêm chữ nữa.', v => v.chu('_ _ _', 50, 34, 'vua') + v.chu('c _ _', 50, 68, 'vang vua')),
            m('Qua lượt', 'Cả bàn đoán ra thì qua lượt liền, không phải đợi hết giờ.', v => v.dung(50, 50)),
            m('Mỗi người vẽ mấy lượt', 'Hai người thì mỗi người ba lượt. Ba đến năm người thì hai lượt. Đông hơn thì một lượt.', so('1–3'))
        ] }
    ] });

    HuongDan.them('tamsao', { buoc: [
        moBan('Tam sao', 'ba'),
        {
            ten: 'Mỗi người ra một đề',
            loi: 'Gõ một đồ vật, con vật hay món ăn, hoặc chạm một trong ba gợi ý. Đề Khó thì viết cả câu.',
            hinh: v => chip(v, ['nón lá', 'con gà', 'bánh tét'], 28, 1) + v.tay(56, 32) + go(v, 'con cua', 62) + v.nut('Gửi', 82, 62, 26)
        },
        {
            ten: 'Nhận đề của người khác rồi vẽ',
            loi: 'Vẽ xong bấm “Vẽ xong, chuyền đi”. Cả bàn làm cùng một lúc.',
            hinh: v => v.chu('con cua', 50, 9, 'vang vua') + giay(v, 50, 47, 52) + v.nut('Vẽ xong, chuyền đi', 50, 85, 76) + v.tay(72, 83)
        },
        {
            ten: 'Nhận tranh của người khác rồi đoán',
            loi: 'Chỉ thấy tranh, không thấy đề gốc. Đoán sao thì người sau vẽ vậy.',
            hinh: v => giay(v, 50, 36, 62) + go(v, 'con nhện?', 78) + v.nut('Gửi', 82, 78, 26) + v.tay(86, 82)
        },
        {
            ten: 'Cứ vẽ rồi đoán, chuyền tiếp',
            loi: 'Chuyền tới khi ai cũng góp một tay vào mỗi câu chuyện.',
            hinh: v => v.chu('con cua', 22, 22, 'vang') + v.chu('→', 48, 22, 'vua') + giay(v, 75, 22, 34) + v.chu('↓', 75, 45, 'vua') + v.chu('con nhện', 75, 66, 'vang') + v.chu('←', 50, 66, 'vua') + giay(v, 23, 66, 34, CUA + '<path d="M38 36L22 24M62 36l16-12"/>') + v.chu('rồi đoán tiếp…', 50, 90, 'be')
        },
        {
            ten: 'Cuối ván mở sổ coi chung',
            loi: 'Chủ bàn bấm “Lật tiếp” để mở từng trang, cả nhà thả cảm xúc. Mỗi cuốn lưu được thành một ảnh.',
            hinh: v => v.chu('“con cua”', 30, 18, 'nhan vua') + v.chu('thành', 50, 34, 'be') + v.chu('“ông nhện đội nón”', 54, 51, 'vang vua') + v.chu('😂 ❤️ 👏', 50, 68, 'to') + v.nut('Lật tiếp', 50, 85, 44) + v.tay(62, 88)
        }
    ], luat: [
        { ten: 'Giờ giấc', muc: [
            chungBan,
            m('Giờ vẽ và giờ đoán', 'Vẽ theo giờ chủ bàn chọn, đoán được phân nửa. Đề Khó thì được gấp rưỡi.', v => v.chu('vẽ 150s', 50, 34, 'vang vua') + v.chu('đoán 75s', 50, 68, 'nhan vua')),
            m('Hết giờ', 'Ai cũng gửi xong là qua bước liền. Hết giờ thì máy nộp những gì đang có.', v => v.dung(50, 50))
        ] }
    ] });

    HuongDan.them('thive', { buoc: [
        moBan('Thi vẽ', 'ba'),
        {
            ten: 'Cả bàn vẽ cùng một đề',
            loi: 'Vẽ xong bấm “Vẽ xong, nộp tranh”.',
            hinh: v => v.chu('nồi bánh chưng', 50, 9, 'vang vua') + giay(v, 50, 47, 52, '<path d="M24 36h52v28q-26 12-52 0zM20 36h60M36 36V24h28v12"/><path d="M40 18q-4-6 2-10M54 18q-4-6 2-10"/>') + v.nut('Vẽ xong, nộp tranh', 50, 85, 76) + v.tay(72, 83)
        },
        {
            ten: 'Bầu bức bạn khoái nhất',
            loi: 'Tranh treo giấu tên. Chạm một bức không phải của mình rồi bấm “Bầu tranh này”. Có 40 giây.',
            hinh: v => giay(v, 29, 20, 32) + giay(v, 71, 20, 32, CUA + CANG, '#1c62c9') + giay(v, 29, 56, 32, CUA, '#1e8a4c') + giay(v, 71, 56, 32, CUA + CANG, '#7d3ab5') + v.tay(74, 22) + v.nut('Bầu tranh này', 50, 86, 60)
        },
        {
            ten: 'Mỗi phiếu 100 điểm',
            loi: 'Bức nhiều phiếu nhất vòng được thêm 50 điểm.',
            hinh: v => giay(v, 50, 32, 46) + v.chu('2 phiếu', 30, 67, 'nhan vua') + v.chu('+200', 72, 67, 'vua') + v.chu('nhiều nhất', 30, 85, 'vang vua') + v.chu('+50', 72, 85, 'vua')
        },
        {
            ten: 'Ba vòng, điểm cao nhất thắng',
            loi: 'Cuối ván có bảng điểm, lưu được ảnh cả phòng tranh.',
            hinh: v => v.hinh(mat('vui'), 45, 34, 34) + v.chu('🏆', 76, 22, 'to') + chip(v, ['Vòng 1', 'Vòng 2', 'Vòng 3'], 66, 2) + v.nut('Lưu ảnh', 50, 85, 40, '')
        }
    ], luat: [
        { ten: 'Trong ván', muc: [
            chungBan,
            m('Không tự bầu', 'Tranh của mình không bấm được. Ai cũng bầu xong là xem kết quả liền.', v => giay(v, 50, 50, 60) + v.sai(78, 26)),
            m('Đề Khó', 'Đề là cả một chuyện, như “Ông Táo đi trễ”, và giờ vẽ được gấp rưỡi.', v => v.chu('Ông Táo đi trễ', 50, 50, 'vang'))
        ] }
    ] });

    HuongDan.them('degia', { buoc: [
        moBan('Dê giả', 'ba'),
        {
            ten: 'Cả bàn biết một từ, trừ một người',
            loi: 'Người đó là Dê giả, chỉ biết chủ đề và phải giả bộ như biết.',
            hinh: v => v.chu('Chủ đề: Con vật', 50, 12, 'nhan vua') + nguoi(v, ['vui', 'cool', 'nghi'], 44, 28) + v.chu('“cua”', 17, 68, 'vang') + v.chu('“cua”', 50, 68, 'vang') + v.chu('???', 83, 68, 'do') + v.chu('Dê giả', 83, 85, 'nhan')
        },
        {
            ten: 'Giữ ngón tay vào dải vàng để xem vai',
            loi: 'Thả tay ra là giấu lại, người ngồi cạnh khỏi liếc.',
            hinh: v => v.o('<small>Chủ đề: Con vật</small><b>👆 Giữ để xem vai của bạn</b>', 50, 34, 90, 26, 've-vai') + v.tay(82, 44) + v.chu('Từ là “con cua”', 50, 74, 'vang vua')
        },
        {
            ten: 'Vẽ chung một tờ, mỗi lượt đúng một nét',
            loi: 'Bấm “Chốt nét” để chuyền lượt, hoặc “Vẽ lại”. Có 45 giây mỗi nét, chơi hai vòng.',
            hinh: v => giay(v, 50, 38, 60, '<ellipse cx="50" cy="44" rx="20" ry="14"/><path stroke="#1c62c9" d="M34 52l-12 8M36 56l-8 12"/><path stroke="#1e8a4c" d="M66 52l12 8M64 56l8 12"/>') + v.tay(66, 44, 'keo hd-ve') + v.nut('Vẽ lại', 27, 82, 36, '') + v.nut('Chốt nét', 73, 82, 36)
        },
        {
            ten: 'Bầu xem ai là Dê giả',
            loi: 'Soi màu mực để biết ai vẽ nét nào. Có 45 giây để bầu.',
            hinh: v => nguoi(v, ['vui', 'cool', 'nghi'], 36, 28) + v.chu('?', 83, 12, 'vang') + v.tay(83, 44) + v.nut('Bầu là Dê giả', 50, 80, 62)
        },
        {
            ten: 'Bắt được chưa chắc đã thắng',
            loi: 'Dê giả bị bắt khi nhiều phiếu nhất và không hoà, rồi được đoán từ trong sáu lựa chọn. Đoán trúng vẫn thắng. Không bị bắt cũng thắng.',
            hinh: v => v.hinh(mat('soc'), 20, 22, 26) + v.chu('Bị bắt!', 60, 22, 'do vua') + ['cua', 'gà', 'cá', 'voi', 'heo', 'trâu'].map((t, i) => v.chu(t, [20, 50, 80][i % 3], i < 3 ? 52 : 70, i === 0 ? 'vang vua' : 'nhan vua')).join('') + v.chu('đoán trúng là thắng', 50, 90, 'be')
        }
    ], luat: [
        { ten: 'Mẹo và đề', muc: [
            chungBan,
            m('Vẽ sao cho khéo', 'Nét của bạn đủ để phe mình nhận ra, nhưng đừng rõ tới mức Dê giả đoán được từ.', v => giay(v, 50, 50, 60, CUA)),
            m('Đoán từ', 'Dê giả có 25 giây để chọn một trong sáu từ cùng chủ đề.', so('25s')),
            m('Đề Khó', 'Có thêm chủ đề việc làm ngày Tết như múa lân, gói bánh, kéo co.', v => v.chu('múa lân', 50, 50, 'vang vua'))
        ] }
    ] });
})();
