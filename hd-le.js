// Cách chơi bằng hình cho các sạp nhỏ: bầu cua, lô tô, đố vui, đọc theo nhịp, mâm ngũ quả, pháo hoa, xin chữ.
// Luật lấy theo hoi.js, hoi-data.js, chung.js và xin-chu.js, đổi thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const H = ten => `art/3d/h-${ten}.webp?v=tro4`;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const the = (v, html, x, y, w, h, lop = '') => v.o(html, x, y, w, h, 'le-the ' + lop);
    const trang = id => document.querySelector(`#screen-hoi.active[data-view="${id}"] #hoi-stage`);
    const khung = id => `#screen-hoi.active[data-view="${id}"] #hoi-stage`;
    const xemTrang = id => () => trang(id) && (() => document.getElementById('hoi-stage').scrollIntoView({ block: 'start' }));
    const them = (id, buoc, luat, goiY) => HuongDan.them(id, { nen: '', buoc, luat, ...(goiY ? { chi: { khung: khung(id), goiY } } : {}), choiThu: xemTrang(id) });

    // ---------- Bầu cua ----------
    const CON = [['nai', 'Nai'], ['bau', 'Bầu'], ['ga', 'Gà'], ['ca', 'Cá'], ['cua', 'Cua'], ['tom', 'Tôm']];
    const manCon = (v, chon) => CON.map(([id, ten], i) => the(v, `<img src="${H(id)}" alt=""><b>${ten}</b>`, 22 + i % 3 * 28, 24 + Math.floor(i / 3) * 40, 25, 27, chon === id ? 'chon' : '')).join('');
    const xucXac = (v, ds, y, w = 24) => ds.map((id, i) => the(v, `<img src="${H(id)}" alt="">`, 22 + i * 28, y, w, w, id === 'ga' ? 'chon' : '')).join('');
    let daMoBat = false;
    them('baucua', [
        m('Chạm con bạn đoán để đặt hạt dưa', 'Mỗi lần chạm đặt 5, 10 hoặc 50 hạt. Đặt nhiều con cũng được.', v => manCon(v, 'ga') + v.chu('10', 89, 12, 'do') + v.tay(80, 28)),
        m('Bấm “Lắc bát”', 'Máy lắc ba viên xúc xắc rồi úp bát lại.', v => v.hinh(H('bat'), 50, 38, 64) + v.nut('Lắc bát', 50, 79, 50) + v.tay(62, 82)),
        m('Chạm vào bát để mở', 'Hồi hộp bao lâu cũng được, chạm là mở.', v => v.hinh(H('bat'), 50, 52, 78) + v.tay(52, 54)),
        m('Trúng mấy viên, ăn mấy lần', 'Đặt Gà 10 hạt, ra hai viên Gà thì nhận về 30: vốn 10, lời 20. Không viên nào thì mất phần đặt.', v => xucXac(v, ['ga', 'cua', 'ga'], 32) + v.chu('Gà ra 2 viên', 50, 63, 'vang vua') + v.chu('đặt 10 → nhận 30', 50, 84, 'nhan'))
    ], [
        { ten: 'Hạt dưa và cách chơi khác', muc: [
            m('Chỉ để vui', 'Hạt dưa không đổi ra tiền. Chơi một mình mà hết sạch thì được cho thêm 100.', v => v.hinh(H('hatdua'), 50, 50, 56)),
            m('Bà con ngồi chung chiếu', 'Bà Năm, Chú Tư, Bé Na cũng chọn con mỗi ván, cho rôm rả. Không ăn hạt của ai.', v => v.hinh('art/3d/n-ba-hoi.webp?v=tro1', 20, 50, 28) + v.hinh('art/3d/n-chu-hoi.webp?v=tro1', 50, 50, 28) + v.hinh('art/3d/n-ti-hoi.webp?v=tro1', 80, 50, 28)),
            m('Việc xin lộc', 'Luôn có ba việc nhỏ. Xong việc nào được thêm hạt dưa, lên danh hiệu, rồi có việc mới.', v => v.chu('Đặt Cua và trúng +15', 50, 28, 'nhan vua') + v.chu('Thắng hai ván liền +30', 50, 52, 'nhan vua') + v.chu('Trùm bầu cua', 50, 78, 'vang vua')),
            m('Đổi ý trước khi lắc', 'Bấm “Rút hết về” để lấy lại phần đã đặt, hoặc đặt y như ván trước.', v => v.nut('Rút hết', 50, 50, 70, '')),
            m('Chỉ lắc cho cả nhà', 'Đặt máy giữa chiếu, mọi người đặt kẹo bên ngoài, máy lo phần lắc.', v => v.hinh(H('bat'), 50, 50, 78)),
            m('Mỗi người một máy', 'Chọn “Chơi chung”: chủ bàn úp bát, ai cũng đặt trên máy mình, cả bàn thấy cùng một bát.', v => v.hinh('art/3d/dau-vui.webp?v=net1', 30, 50, 40) + v.hinh('art/3d/dau-cool.webp?v=net1', 70, 50, 40))
        ] }
    ], (k) => {
        const bat = k.querySelector('#hoi-plate'), lac = k.querySelector('#hoi-roll'), dat = k.querySelector('[data-face] b:not([hidden])'), mat = k.querySelector('[data-face="ga"]');
        if (!bat || !lac || !mat) return null;
        if (!bat.disabled) { daMoBat = true; return { khoa: 'bat', o: bat, loi: 'Chạm vào bát để mở.' }; }
        if (daMoBat) return 'het';
        if (lac.disabled) return null;
        return dat ? { khoa: 'lac', o: lac, loi: 'Đặt xong thì bấm Lắc bát.' } : { khoa: 'dat', o: mat, loi: 'Chạm con bạn đoán để đặt hạt dưa.', vung: innerWidth > 760 ? k.querySelector('.hoi-betside') : undefined }; // màn rộng: lời nằm dưới bàn đặt, khỏi che cửa
    });

    // ---------- Lô tô ----------
    const ve = (v, y, sang = [], hang = []) => [[5, 27, 41, 63, 88], [12, 30, 56, 70, 81], [9, 19, 34, 55, 77]].map((ds, r) => ds.map((n, c) => the(v, `<b>${n}</b>`, 14 + c * 18, y + r * 19, 16, 13, hang.includes(r) ? 'sang' : sang.includes(n) ? 'chon' : '')).join('')).join('');
    const bong = (v, n, x, y) => v.o(`<b>${n}</b>`, x, y, 24, 24, 'le-bong');
    them('loto', [
        m('Mỗi người một tờ vé', 'Bấm “Bắt đầu rao”, máy bốc và đọc lần lượt các số từ 1 tới 90.', v => ve(v, 30) + v.chu('Vé của bạn', 50, 9, 'vang')),
        m('Nghe số nào trùng thì chạm vào', 'Số chưa rao thì không đánh dấu được.', v => bong(v, 27, 50, 17) + ve(v, 45, [27]) + v.tay(32, 47)),
        m('Đủ năm số một hàng thì bấm “Kinh!”', 'Chỉ cần một hàng ngang. Bấm khi chưa đủ là “Kinh hụt”, vẫn chơi tiếp.', v => ve(v, 17, [], [1]) + v.nut('Kinh!', 50, 84, 44) + v.tay(60, 87)),
        m('Ai Kinh trước thì thắng', 'Bà Năm, Chú Tư và Bé Na cũng đang dò. Nhanh tay bấm trước họ.', v => v.hinh('art/3d/n-ba-hoi.webp?v=tro1', 20, 42, 28) + v.hinh('art/3d/n-chu-hoi.webp?v=tro1', 50, 42, 28) + v.hinh('art/3d/n-ti-hoi.webp?v=tro1', 80, 42, 28) + v.chu('Kinh trước là thắng', 50, 80, 'vang vua'))
    ], [
        { ten: 'Cách chơi khác', muc: [
            m('Rao cho cả nhà', 'Chọn “Rao cho cả nhà”: máy làm người rao, mọi người dò trên vé giấy.', v => bong(v, 90, 50, 50)),
            m('Số ruột', 'Trước khi rao, chạm một số trên vé. Số đó ra là được thêm hạt dưa.', v => ve(v, 30, [41]) + v.tay(55, 33) + v.chu('Số ruột +10', 50, 9, 'vang vua')),
            m('Đang chờ và sổ Kinh', 'Đủ bốn số là máy báo số bạn đang chờ, bà con cũng vậy. Thắng được lộc, thắng liền được thêm.', v => v.chu('Bạn đang chờ số 41!', 50, 34, 'do vua') + v.chu('Bà Năm chờ số 7', 50, 56, 'nhan vua') + v.chu('Vua lô tô của xóm', 50, 80, 'vang vua')),
            m('Đổi vé, đổi nhịp', 'Trước khi rao được đổi vé khác. Có nút rao nhanh và đọc thành tiếng.', v => v.chu('Đổi vé', 50, 32, 'nhan vua') + v.chu('Rao nhanh', 50, 68, 'vang vua')),
            m('Mỗi người một máy', 'Chọn “Chơi chung”: cả bàn nghe chung một lồng số, ai đủ hàng hô Kinh sớm nhất thì ăn.', v => v.hinh('art/3d/dau-vui.webp?v=net1', 30, 50, 40) + v.hinh('art/3d/dau-cool.webp?v=net1', 70, 50, 40))
        ] }
    ], (k, daXem) => {
        if (daXem('kinh') || k.querySelector('#hoi-ball.da-kinh')) return 'het';
        const bat = k.querySelector('#hoi-start'), kinh = k.querySelector('#hoi-kinh.goi'), so = Number(k.querySelector('#hoi-ball')?.textContent);
        if (kinh) return { khoa: 'kinh', o: kinh, loi: 'Đủ một hàng rồi: bấm Kinh!' };
        if (bat && !bat.hidden && bat.textContent === 'Bắt đầu rao') return { khoa: 'rao', o: bat, loi: 'Bấm để máy bắt đầu rao số.' };
        const o = so && [...k.querySelectorAll('[data-cell]')].find(x => Number(x.textContent) === so && x.getAttribute('aria-pressed') === 'false');
        return o && !daXem('so') ? { khoa: 'so', o, loi: 'Số vừa rao có trên vé: chạm để đánh dấu.' } : null;
    });

    // ---------- Đố vui ----------
    const dap = (v, ds, y) => ds.map(([chu, lop], i) => the(v, `<b>${chu}</b>`, i % 2 ? 74 : 26, y + Math.floor(i / 2) * 21, 44, 15, lop)).join('');
    let daDap = false;
    them('dovui', [
        m('Đọc câu đố, chạm câu bạn chọn', 'Mỗi tầng năm câu về Tết. Chơi một mình không tính giờ.', v => v.chu('Bánh chưng gói bằng lá gì?', 50, 24, 'nhan vua') + dap(v, [['Lá chuối'], ['Lá dong'], ['Lá sen'], ['Lá tre']], 56) + v.tay(79, 59)),
        m('Đúng thì xanh, sai thì đỏ', 'Có lời giải ngay dưới câu hỏi, đọc xong bấm “Câu tiếp theo”.', v => dap(v, [['Lá chuối', 'sai'], ['Lá dong', 'dung'], ['Lá sen'], ['Lá tre']], 28) + v.nut('Câu tiếp theo', 50, 80, 62)),
        m('Đúng ba câu là lên tầng', 'Năm tầng từ Bàn trẻ con tới Ghế Trạng nguyên, đúng càng nhiều càng nhiều sao.', v => [1, 2, 3, 4, 5].map((n, i) => v.o('', 18 + i * 16, 62 - i * 6, 11, 14 + i * 10, 'le-cot')).join('') + v.chu('Trạng nguyên', 70, 16, 'vang vua') + v.chu('★★★', 50, 86, 'vang'))
    ], [
        { ten: 'Trợ giúp và đề mỗi ngày', muc: [
            m('Bí thì nhờ', 'Mỗi lượt có một lần “Bỏ hai”, một lần “Hỏi cả nhà”, một lần “Đổi câu”. Cả nhà cũng có lúc nhớ nhầm.', v => v.nut('Bỏ hai', 22, 50, 28, '') + v.nut('Hỏi cả nhà', 52, 50, 28, '') + v.nut('Đổi câu', 82, 50, 26, '')),
            m('Đề hôm nay', 'Mỗi ngày một đề năm câu, ai cũng giống ai. Làm xong khoe kết quả cho cả nhà.', v => v.chu('Đề hôm nay', 50, 34, 'nhan vua') + v.chu('🟩🟩🟥🟩🟩', 50, 70, 'vang vua'))
        ] },
        { ten: 'Chơi chung nhiều máy', muc: [
            m('Đúng và nhanh', 'Chọn “Chơi chung”: mỗi câu 15 giây, đúng được 100 điểm, trả lời sớm được thêm.', v => v.chu('15s', 50, 36, 'do to') + v.chu('+100', 50, 72, 'vang vua'))
        ] }
    ], (k) => {
        const o = k.querySelector('.hoi-answers');
        if (!o) return daDap ? 'het' : null;
        if (o.querySelector('button:disabled')) { daDap = true; return 'het'; }
        return { khoa: 'dap', o, loi: 'Chạm câu bạn cho là đúng.' };
    });

    // ---------- Đọc theo nhịp ----------
    const hinhNhip = (v, sang) => [['banhchung', 'Bánh chưng'], ['lixi', 'Lì xì'], ['hoadao', 'Hoa đào'], ['de', 'Con dê']].map(([id, ten], i) => the(v, `<img src="${H(id)}" alt=""><b>${ten}</b>`, 14 + i * 24, 40, 22, 28, i === sang ? 'chon' : '')).join('');
    them('nhip', [
        m('Bấm “Vào nhịp”, nghe bốn tiếng trống', 'Bốn tiếng đầu để lấy đà, chưa cần đọc. Nhớ bật âm thanh.', v => ['Bốn', 'Ba', 'Hai', 'Đọc!'].map((t, i) => v.chu(t, 16 + i * 23, 38, i === 3 ? 'vang vua' : 'nhan vua')).join('') + v.nut('Vào nhịp', 50, 74, 50) + v.tay(62, 77)),
        m('Đọc to tên hình đang sáng, đúng nhịp trống', 'Trống gõ tới hình nào thì đọc hình đó.', v => hinhNhip(v, 1) + v.chu('“Lì xì!”', 38, 80, 'vang vua')),
        m('Líu lưỡi thì tự bấm', 'Trang không nghe giọng. Đọc sai, bạn hoặc người bên cạnh bấm nút.', v => v.nut('Líu lưỡi rồi!', 50, 46, 66, 'btn-red') + v.tay(64, 49)),
        m('Mỗi vòng một nhanh', 'Qua được càng nhiều vòng càng giỏi. Chơi nhóm thì chuyền máy theo vòng tròn.', v => [1, 2, 3, 4, 5].map((n, i) => v.o('', 18 + i * 16, 70 - i * 6, 11, 14 + i * 10, 'le-cot')).join('') + v.chu('nhanh dần', 50, 90, 'vang'))
    ], [
        { ten: 'Tuỳ chọn', muc: [
            m('Bốn luật đọc', 'Đọc thường, đọc ngược, Dê kêu Be (gặp hình cấm thì kêu “Be!”), và Úp hình đọc theo trí nhớ.', v => ['Đọc thường', 'Đọc ngược', 'Dê kêu Be', 'Úp hình'].map((t, i) => v.chu(t, 28 + (i % 2) * 44, 34 + Math.floor(i / 2) * 30, i ? 'nhan' : 'vang')).join('')),
            m('Đổi bộ hình', 'Đồ Tết, líu lưỡi L và N, sáu con bầu cua, hoặc “Nhà mình”: gõ tên người nhà vào mà đọc.', v => v.hinh(H('non'), 22, 40, 34) + v.hinh(H('la'), 52, 40, 34) + v.chu('Bà Nội', 80, 40, 'vang') + v.chu('Ba · Má · Út', 50, 76, 'nhan vua')),
            m('Tập chậm', 'Trống chậm hơn, không tính vào kỷ lục. Có thể tắt tên dưới hình cho khó hơn.', v => v.chu('chậm', 50, 50, 'nhan vua'))
        ] }
    ], (k) => {
        const vao = k.querySelector('#hoi-go'), oops = k.querySelector('#hoi-oops');
        if (oops && !oops.hidden) return 'het';
        return vao && !vao.hidden ? { khoa: 'vao', o: vao, loi: 'Bấm, nghe bốn tiếng trống rồi đọc to tên hình.' } : null;
    });

    // ---------- Mâm ngũ quả ----------
    const qua = (v, ds, y, w, sang) => ds.map(([id, ten], i) => the(v, `<img src="${H(id)}" alt=""><b>${ten}</b>`, 12 + i * 19, y, w, w * 1.3, i === sang ? 'chon' : '')).join('');
    const QUA = [['chuoi', 'Chuối'], ['buoi', 'Bưởi'], ['cam', 'Cam'], ['hong', 'Hồng'], ['sung', 'Sung']];
    them('nguqua', [
        m('Khách dặn gì, bày nấy', 'Đọc lời dặn và từng điều khách muốn. Có điều nói thẳng, có điều là câu đố.', v => v.hinh('art/3d/n-ba-hoi.webp?v=tro1', 22, 34, 28) + v.chu('Một quả đọc lên là “cầu”', 64, 26, 'nhan') + v.chu('Một quả đọc lên là “đủ”', 64, 44, 'nhan') + v.chu('12 khách đang đợi', 50, 80, 'vang vua')),
        m('Chạm quả để bày lên mâm', 'Chọn đủ năm loại, chạm lại là cất xuống. Mỗi quả báo cho bạn ý nghĩa của nó.', v => v.o('', 50, 30, 76, 6, 'le-mam') + v.hinh(H('buoi'), 37, 20, 22) + v.hinh(H('cam'), 62, 22, 17) + qua(v, QUA, 72, 17, 2) + v.tay(52, 76)),
        m('Khách dặn chỗ ngồi thì đổi chỗ', 'Chạm quả thứ nhất rồi quả thứ hai trên mâm.', v => v.o('', 50, 74, 76, 6, 'le-mam') + v.hinh(H('buoi'), 30, 55, 32) + v.hinh(H('hong'), 70, 59, 24) + v.mui('M32 34 Q50 12 68 36') + v.tay(33, 58)),
        m('Bấm “Dâng mâm” nghe khách chấm', 'Điều đúng có dấu ✓, điều sai dấu ✗, sửa rồi dâng lại. Đúng ngay lần đầu được ba sao.', v => v.chu('✓ Đúng rồi', 50, 20, 'vang') + v.chu('✗ Sửa chút', 50, 38, 'nhan') + v.chu('★★★', 50, 58, 'vang to') + v.nut('Dâng mâm', 50, 80, 52) + v.tay(64, 83))
    ], [
        { ten: 'Thêm để chơi', muc: [
            m('Bí thì hỏi', '“Mách nước” chỉ cho một bước. Mỗi lần mách bớt một sao.', v => v.nut('Mách nước', 50, 50, 60, '') + v.tay(64, 53)),
            m('Đơn hôm nay', 'Qua khách đầu tiên là mở: mỗi ngày một đề mới, giải xong khoe cả nhà. Đủ 12 khách thì thêm khách vãng lai.', v => v.chu('Đơn hôm nay', 50, 34, 'nhan vua') + v.chu('+30 hạt dưa', 50, 70, 'vang vua')),
            m('Bày tự do', 'Chọn miền của nhà mình, bày tùy thích, nghe lời chấm và tải ảnh mâm quả.', v => ['Miền Bắc', 'Miền Trung', 'Miền Nam'].map((t, i) => v.chu(t, 18 + i * 32, 30, i === 0 ? 'vang' : 'nhan')).join('') + v.nut('Tải ảnh mâm quả', 50, 72, 66))
        ] }
    ], null, (k) => {
        const chon = k.querySelectorAll('[data-fruit][aria-pressed="true"]').length, o = k.querySelector('.hoi-basket');
        return chon ? 'het' : o ? { khoa: 'qua', o, loi: 'Chạm một quả để bày lên mâm.' } : null;
    });

    // ---------- Pháo hoa ----------
    const phaoHoa = (v, x, y, mau, w = 30) => v.o(`<svg viewBox="-50 -50 100 100" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<path d="M0 -14V-42" transform="rotate(${i * 30})" stroke="${mau}" stroke-width="5" stroke-linecap="round"/><circle cy="-48" r="3" fill="#fff6e0" transform="rotate(${i * 30 + 15})"/>`).join('')}</svg>`, x, y, w, w);
    them('phaohoa', [
        m('Đêm hội: chạm đúng lúc vòng khép', 'Pháo bay lên, vòng sáng thu nhỏ dần. Chạm khi vòng vừa khít là nở to nhất. Lỡ thì pháo chỉ xịt nhẹ.', v => phaoHoa(v, 70, 30, '#ffd263', 40) + v.o('<span class="hd-vong-phao"></span>', 34, 46, 30, 30) + v.chu('Đúng đỉnh!', 34, 82, 'vang vua') + v.tay(36, 52)),
        m('Chạm lên trời để bắn', 'Chạm chỗ nào, pháo nổ chỗ đó.', v => phaoHoa(v, 62, 32, '#ffd263', 36) + phaoHoa(v, 24, 54, '#ff8ab0', 24) + v.tay(62, 60)),
        m('Viết tên ai đó lên trời', 'Gõ tối đa 14 chữ rồi bấm “Bắn chữ”.', v => v.chu('NHÀ MÌNH', 50, 28, 'to') + v.o('<span>Chúc Tết!</span>', 36, 76, 50, 13, 'le-o') + v.nut('Bắn chữ', 79, 76, 30) + v.tay(84, 79)),
        m('Đổi kiểu hoa, hoặc bắn cả tràng', 'Hoa cúc, liễu rủ, vòng tròn, lép bép, trái tim.', v => phaoHoa(v, 25, 30, '#ffd263') + phaoHoa(v, 50, 40, '#7fe8c0') + phaoHoa(v, 76, 28, '#ff6a5a') + v.nut('Bắn một tràng', 50, 78, 60) + v.tay(64, 81))
    ]);

    // ---------- Xin chữ ông đồ ----------
    const chuTo = (v, chu, x, y, w) => v.o(`<b>${chu}</b>`, x, y, w, w * 1.3, 'le-lien');
    them('xinchu', [
        m('Chọn chữ muốn xin', 'Chạm một chữ có sẵn, hoặc gõ tên của bạn rồi bấm “Xin”.', v => ['Phúc', 'Lộc', 'Thọ', 'An'].map((t, i) => the(v, `<b>${t}</b>`, 16 + i * 23, 34, 20, 18, i === 0 ? 'chon' : '')).join('') + v.o('<span>Hoặc tên bạn…</span>', 38, 72, 56, 13, 'le-o') + v.nut('Xin', 82, 72, 22) + v.tay(19, 38)),
        m('Xem thầy đồ viết từng nét', 'Muốn đổi giấy, mực hay tranh trang trí thì chọn ở bên dưới.', v => chuTo(v, 'Phúc', 32, 50, 42) + v.hinh('art/3d/n-chu-ung.webp?v=tro1', 74, 36, 34) + v.chu('Giấy, mực, tranh', 72, 78, 'vang')),
        m('Hoặc tự tay tô chữ', 'Bấm “Tự tay tô chữ này”, quét ngón tay cho mực kín chữ. Khó quá thì bấm “Thầy viết hộ”.', v => chuTo(v, 'Phúc', 50, 46, 48) + v.tay(38, 66, 'keo hd-ngang2') + v.chu('Tô cho kín', 50, 90, 'vang')),
        m('Treo liễn, tải về, gửi người thân', 'Liễn của bạn lưu được thành ảnh để in hoặc làm hình nền.', v => chuTo(v, 'Phúc', 30, 50, 40) + v.nut('Tải liễn về', 73, 36, 44, '') + v.nut('Gửi liễn', 73, 62, 44))
    ], null, (k) => {
        if (document.querySelector('.xc-phu[open]')) return 'het';
        const to = k.querySelector('[data-xc=to]');
        return to ? { khoa: 'to', o: to, loi: 'Chọn một chữ ở dưới. Muốn tự viết thì bấm đây.', hieu: true } : null;
    });
})();
