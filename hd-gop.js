// Cách chơi Gộp quả và Săn Ngũ Phúc bằng hình. Luật lấy theo gop-core.js và gop.js, đổi thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const TEN = ['hatdua', 'sung', 'cam', 'hong', 'xoai', 'mangcau', 'thanhlong', 'buoi', 'dua', 'duahau'];
    const DE = 'art/3d/dau-cool.webp?v=gam1';
    const qua = (v, bac, x, y, w) => v.hinh(bac === 10 ? DE : `art/3d/q-${TEN[bac]}.webp?v=tro4`, x, y, w);
    const mam = v => v.o('', 50, 53, 62, 66, 'gop-mam');
    const vach = (v, y, lop = '') => v.o('', 50, y, 58, 1, 'gop-vach ' + lop);
    const hoi = (v, chu, x, y) => v.o(`<b>${chu}</b>`, x, y, 17, 17, 'gop-hoi');

    const buoc = [
        {
            ten: 'Hai quả giống nhau chạm nhau thì gộp',
            loi: 'Ra một quả to hơn và được điểm.',
            hinh: v => qua(v, 2, 20, 45, 22) + v.chu('+', 35, 45, 'to') + qua(v, 2, 50, 45, 22) + v.chu('→', 65, 45, 'to') + qua(v, 3, 81, 45, 30) + v.chu('cam + cam = hồng', 50, 82, 'vang vua')
        },
        {
            ten: 'Kéo để ngắm, buông tay là thả',
            loi: 'Quả treo sẵn ở trên. Máy tính dùng phím mũi tên và phím cách.',
            hinh: v => mam(v) + qua(v, 2, 50, 20, 16) + v.mui('M50 30 V76') + qua(v, 1, 33, 85, 13) + qua(v, 3, 48, 83, 18) + qua(v, 0, 62, 86, 11) + v.tay(42, 55, 'keo hd-ngang2')
        },
        {
            ten: 'Gộp dần lên tới Dê Lộc',
            loi: 'Hạt dưa, sung, cam… cứ to dần. Quả lớn nhất là chính Dê Lộc.',
            hinh: v => [[0, 9, 22, 8], [1, 21, 21, 10], [2, 35, 22, 12], [3, 50, 21, 13], [4, 66, 22, 15], [5, 84, 24, 17], [6, 14, 52, 19], [7, 36, 52, 21], [8, 61, 52, 23], [9, 85, 54, 25]].map(([b, x, y, w]) => qua(v, b, x, y, w)).join('')
                + qua(v, 10, 50, 81, 24) + v.chu('Đỉnh!', 76, 84, 'vang')
        },
        {
            ten: 'Đừng để quả nằm quá vạch',
            loi: 'Quả nằm yên trên vạch khoảng hai giây là tràn mâm, hết ván.',
            hinh: v => mam(v) + vach(v, 32, 'do') + qua(v, 7, 36, 74, 30) + qua(v, 8, 63, 72, 33) + qua(v, 6, 42, 47, 26) + qua(v, 4, 61, 29, 20) + v.sai(84, 28) + v.chu('Vạch đỏ', 17, 32, 'do')
        },
        {
            ten: 'Gộp liền tay được chuỗi lộc',
            loi: 'Quả vừa gộp ra lại gộp tiếp ngay thì chuỗi dài ra, mỗi nấc thêm nhiều điểm.',
            hinh: v => qua(v, 2, 16, 40, 16) + v.chu('→', 29, 40) + qua(v, 3, 43, 40, 22) + v.chu('→', 58, 40) + qua(v, 4, 76, 40, 30) + v.chu('x1', 16, 66, 'nhan') + v.chu('x2', 43, 66, 'nhan') + v.chu('x3 Lộc!', 76, 66, 'vang vua')
        },
        {
            ten: 'Thanh lộc đầy thì gọi Dê ăn bớt',
            loi: 'Bấm “Dê ăn bớt”: hạt dưa, sung, cam và câu hỏi trên mâm biến hết.',
            hinh: v => v.o('<img src="art/3d/dau-vui.webp?v=gam1" alt=""><span>Dê ăn bớt</span><i></i>', 50, 34, 58, 19, 'gop-de') + v.tay(68, 38) + qua(v, 0, 25, 76, 12) + qua(v, 1, 42, 75, 15) + qua(v, 2, 62, 74, 18) + v.sai(78, 68)
        },
        {
            ten: '“Bao giờ cưới?” không gộp được',
            loi: 'Câu hỏi của họ hàng chiếm chỗ. Gộp hai quả sát bên là nó tan.',
            hinh: v => qua(v, 4, 30, 55, 26) + qua(v, 4, 55, 55, 26) + hoi(v, 'Cưới?', 77, 48) + hoi(v, 'Lương?', 22, 24) + v.mui('M34 36 Q43 26 52 36') + v.chu('Gộp ngay cạnh', 43, 82, 'vang')
        }
    ];
    const luat = [
        { ten: 'Các kiểu chơi', muc: [
            m('Chơi thường', 'Không giới hạn quả, chơi tới khi tràn. Điểm cao thì gửi đường dẫn thách bạn bè.', v => qua(v, 9, 50, 50, 64)),
            m('Mâm hôm nay', 'Đúng 60 quả, cả nước cùng thứ tự, mỗi ngày ba lượt. Mỗi ngày một mánh: mâm lệch, quả bay, mâm trơn, quả to, câu hỏi rơi hoặc nảy tưng tưng.', v => v.chu('60 quả', 50, 36, 'vang vua') + v.chu('3 lượt', 50, 70, 'nhan vua')),
            m('Đấu với họ hàng', 'Gộp chuỗi x3 hoặc ra quả to thì câu hỏi bay sang mâm bên kia. Ai tràn trước thì thua.', v => v.hinh('art/3d/n-ba-hoi.webp?v=tro1', 32, 52, 50) + hoi(v, 'Cưới?', 74, 46)),
            m('Đấu người thật', 'Tối đa tám người, một ván hai phút rưỡi. Người chưa tràn xếp trên, rồi mới so điểm.', v => v.chu('2:30', 50, 40, 'do to') + v.hinh('art/3d/dau-vui.webp?v=gam1', 34, 72, 26) + v.hinh(DE, 66, 72, 26))
        ] }
    ];

    // ---------- Bàn tay chỉ: thả hai quả đầu, rồi lúc Dê ăn bớt sẵn sàng ----------
    let daTha = 0;
    function goiY(khung, daXem) {
        if (daXem('de')) return 'het';
        const nut = khung.querySelector('#gop-goat');
        if (nut && !nut.disabled) return { khoa: 'de', o: nut, loi: 'Thanh lộc đầy rồi: bấm để Dê ăn bớt đồ nhỏ.', hieu: true };
        const mat = khung.querySelector('#gop-canvas'), dem = khung.querySelector('#gop-count'), ket = khung.querySelector('#gop-end');
        if (!mat || daTha >= 2 || (dem && !dem.hidden) || (ket && !ket.hidden)) return null;
        if (!mat.dataset.hd) { mat.dataset.hd = 1; mat.parentElement.addEventListener('pointerup', () => daTha++); }
        return { khoa: 'tha', o: mat, keo: { dx: 120, dy: 0 }, loi: 'Kéo để ngắm, buông tay để thả.' };
    }
    const choiThu = () => document.querySelector('#g-dai') && (() => document.querySelector('#g-dai')?.click());
    HuongDan.them('gopqua', { nen: '', buoc, luat, chi: { khung: '.gop-san', goiY }, choiThu });

    // ---------- Săn Ngũ Phúc ----------
    const CHU = ['Phú', 'Quý', 'Thọ', 'Khang', 'Ninh'];
    const the = (v, chu, x, y, w, co = true) => v.o(`<b>${chu}</b>`, x, y, w, w * 1.35, co ? 'gop-chu' : 'gop-chu gop-trong');
    const bao = (v, x, y, w) => v.hinh('art/3d/bao-0.webp?v=gam1', x, y, w);
    const phuc = [
        {
            ten: 'Gom đủ năm chữ: Phú, Quý, Thọ, Khang, Ninh',
            loi: 'Đủ bộ thì đổi được một mâm mới cho trò Gộp quả.',
            hinh: v => CHU.map((c, i) => the(v, c, 12 + i * 19, 42, 16)).join('') + v.chu('→ đổi mâm mới', 50, 82, 'vang vua')
        },
        {
            ten: 'Chạm vào bao để xé lấy chữ',
            loi: 'Năm chữ ra đều như nhau. Trùng ba bao liền thì bao sau chắc chắn là chữ còn thiếu.',
            hinh: v => bao(v, 33, 50, 42) + v.tay(36, 58) + v.chu('→', 61, 50, 'to') + the(v, 'Lộc?', 80, 50, 22, false)
        },
        {
            ten: 'Lấy thêm bao mỗi ngày',
            loi: 'Vào là có một bao. Xong mỗi việc hôm nay thêm một bao. Vào đủ năm ngày liền được thêm nữa.',
            hinh: v => bao(v, 20, 40, 26) + v.chu('Vào là có', 20, 76, 'vang') + v.o('<span>✓ Chơi Mâm hôm nay</span><span>✓ Ghé 2 sạp khác</span><span>✓ …</span>', 66, 46, 52, 44, 'gop-viec')
        },
        {
            ten: 'Chữ trùng thì tặng bạn',
            loi: 'Chữ có hai tấm trở lên sẽ hiện nút “Tặng bạn 1 chữ”. Bạn bè mở đường dẫn là nhận.',
            hinh: v => the(v, 'Thọ', 26, 40, 24) + v.chu('x2', 38, 22, 'do') + v.chu('→', 52, 40, 'to') + v.hinh('art/3d/dau-vui.webp?v=gam1', 76, 40, 30) + v.nut('Tặng bạn 1 chữ', 33, 80, 54)
        }
    ];
    const phucLuat = [
        { ten: 'Ít gặp nhưng nên biết', muc: [
            m('Nhận chữ được tặng', 'Mỗi ngày nhận tối đa ba chữ. Mỗi đường dẫn nhận một lần, không tự tặng mình.', v => v.chu('tối đa 3', 50, 50, 'vang to')),
            m('Đổi thưởng', 'Đổi lần lượt ra mâm ngọc bích, men chàm, vàng ròng. Có đủ mâm rồi thì được 200 hạt dưa.', v => v.o('', 30, 50, 26, 26, 'gop-ngoc') + v.o('', 72, 50, 26, 26, 'gop-kim'))
        ] }
    ];
    function goiPhuc(khung, daXem) {
        const xe = khung.querySelector('#g-xe');
        if (daXem('xe')) return 'het';
        return xe && !xe.disabled ? { khoa: 'xe', o: xe, loi: 'Chạm vào bao để xé lấy chữ.', hieu: true } : null;
    }
    HuongDan.them('nguphuc', { nen: '', buoc: phuc, luat: phucLuat, chi: { khung: '.gop-phuc', goiY: goiPhuc }, choiThu: () => document.querySelector('#g-xe:not(:disabled)') && (() => document.querySelector('#g-xe')?.scrollIntoView({ block: 'center' })) });
})();
