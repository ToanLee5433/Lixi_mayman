// Cách chơi Mẹ đếm tới ba! bằng hình. Luật lấy theo chay-core.js và chay.js, đổi thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const H = ten => `art/3d/h-${ten}.webp?v=tro4`;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    // Con đường ba làn nhìn từ sau lưng dê
    const duong = v => v.o('<svg viewBox="0 0 100 75" aria-hidden="true"><path d="M36 8h28l30 67H6z" fill="#5b4a63"/><path d="M45.300 8 35.300 75M54.700 8l10 67" stroke="#ffe29a" stroke-width="1.200" stroke-dasharray="4 4" fill="none"/></svg>', 50, 50, 100, 75);
    const de = (v, x = 50, y = 77, w = 22) => v.hinh('art/3d/dau-cool.webp?v=net1', x, y, w);
    const xe = (v, x, y) => v.o('<svg viewBox="0 0 60 50" aria-hidden="true"><rect x="6" y="22" width="48" height="18" rx="4" fill="#d3121b" stroke="#ffd263" stroke-width="2"/><circle cx="17" cy="42" r="7" fill="#241c22"/><circle cx="43" cy="42" r="7" fill="#241c22"/><circle cx="20" cy="15" r="10" fill="#ff8ab0"/><circle cx="34" cy="10" r="10" fill="#ff5f95"/><circle cx="43" cy="18" r="9" fill="#ff8ab0"/></svg>', x, y, 24, 20);
    const thap = (v, x, y) => v.hinh(H('banhchung'), x, y, 20);
    const bang = (v, y) => v.o('<span class="hd-chay-bang">CHÚC MỪNG NĂM MỚI</span>', 50, y, 62, 13);

    const buoc = [
        {
            ten: 'Dê tự chạy, bạn né và nhặt xu',
            loi: 'Mẹ giơ dép tổ ong đuổi phía sau. Chạy càng xa, điểm càng cao.',
            hinh: v => v.hinh('art/3d/chay-bia.webp?v=me1', 50, 50, 100) + v.chu('Chạy đi!', 50, 89, 'vang vua')
        },
        {
            ten: 'Vuốt trái, phải để đổi làn',
            loi: 'Xe và người chắn giữa đường thì lách sang làn khác. Máy tính thì bấm phím mũi tên.',
            hinh: v => duong(v) + xe(v, 50, 38) + v.mui('M52 72 Q70 70 76 76') + v.mui('M48 72 Q30 70 24 76') + de(v) + v.tay(62, 80, 'keo hd-ngang')
        },
        {
            ten: 'Vuốt lên để nhảy qua đồ thấp',
            loi: 'Bánh chưng, ghế, gánh hàng, hộp pháo nằm dưới đất thì nhảy.',
            hinh: v => duong(v) + thap(v, 50, 40) + v.mui('M50 62 V18') + de(v, 50, 74) + v.tay(70, 74, 'keo hd-len')
        },
        {
            ten: 'Vuốt xuống để trượt dưới đồ chăng ngang',
            loi: 'Băng rôn, dây phơi ở ngang đầu thì cúi trượt qua.',
            hinh: v => duong(v) + bang(v, 36) + v.mui('M50 24 V60') + de(v, 50, 80) + v.tay(74, 56, 'keo hd-xuong')
        },
        {
            ten: 'Vấp là mẹ đếm tới ba',
            loi: 'Vấp đồ thấp hay quệt hông xe thì mẹ áp sát và đếm. Chạy sạch tới lúc mẹ thôi đếm là thoát, vấp thêm là “Ba!”. Đâm thẳng xe hay băng rôn thì hết lượt luôn.',
            hinh: v => thap(v, 27, 30) + xe(v, 73, 32) + de(v, 27, 56, 22) + v.hinh('art/3d/dau-soc.webp?v=net1', 73, 58, 22) + v.chu('Một… hai…', 27, 84, 'luc') + v.chu('Đâm thẳng: hết', 73, 84, 'do')
        },
        {
            ten: 'Coi chừng dép bay',
            loi: 'Chỉ khi bạn vấp, mẹ mới ném dép. Nhìn vòng đỏ rồi đổi làn hoặc nhảy lên: né được thì mẹ tha luôn, thêm 25 điểm.',
            hinh: v => duong(v) + v.hinh('art/3d/n-me-gat.webp?v=me1', 24, 66, 34) + v.o('<svg viewBox="0 0 40 24" aria-hidden="true"><ellipse cx="20" cy="12" rx="17" ry="9" fill="none" stroke="#ff3b30" stroke-width="3"/></svg>', 50, 46, 30, 18) + de(v, 50, 74) + v.mui('M54 72 Q72 70 78 76') + v.chu('Ăn dép nè!', 50, 20, 'do')
        },
        {
            ten: 'Làm việc mẹ giao để có mưa lì xì',
            loi: 'Góc trên bên phải là việc mẹ giao: nhảy qua đồ, chui dây phơi, gom xu… Xong một việc được 100 điểm, rồi 7 giây điểm và xu nhân đôi. Chạy tự do mà làm dở thì lượt sau làm tiếp.',
            hinh: v => v.hinh('art/3d/n-me-hoi.webp?v=me1', 28, 46, 44) + v.chu('Gom xu 40/40', 70, 28, 'nhan') + v.chu('Giỏi! Mưa lộc nè!', 66, 52, 'vang') + v.hinh(H('lixi'), 22, 82, 18) + v.hinh(H('xu'), 50, 82, 18) + v.hinh(H('lixi'), 78, 82, 18)
        },
        {
            ten: 'Nhặt bùa trên đường',
            loi: 'Mỗi bùa có tác dụng vài giây, riêng nón lá giữ tới khi đỡ được một cú.',
            hinh: v => v.hinh(H('namcham'), 26, 24, 22) + v.chu('Hút xu', 26, 45, 'nhan') + v.hinh(H('non'), 74, 24, 24) + v.chu('Đỡ một cú', 74, 45, 'nhan')
                + v.hinh('art/3d/i-phao.webp?v=tro7', 26, 68, 22) + v.chu('Bay lên', 26, 89, 'nhan') + v.hinh(H('hoamai'), 74, 68, 22) + v.chu('Điểm ×2', 74, 89, 'nhan')
        },
        {
            ten: 'Xu và quãng đường thành điểm',
            loi: 'Lách sát xe được cộng thêm. Hết lượt, bạn được thưởng hạt dưa để dùng trong hội.',
            hinh: v => v.hinh(H('xu'), 27, 38, 30) + v.chu('+', 50, 38, 'to') + v.o('<b>800 m</b>', 74, 38, 30, 18, 'chay-met') + v.hinh(H('hatdua'), 50, 66, 16) + v.chu('Điểm cao hơn thì hơn', 50, 87, 'vang')
        }
    ];
    const luat = [
        { ten: 'Bốn cách chơi', muc: [
            m('Chạy tự do', 'Đường mới mỗi lần, chạy lại bao nhiêu cũng được.', v => de(v, 50, 50, 60)),
            m('Đường hôm nay', 'Ai cũng chạy cùng một con đường, mỗi ngày ba lượt, so điểm công bằng.', v => v.chu('3 lượt', 50, 50, 'vang to')),
            m('Đua với cả nhà', 'Đường dài 1.000 mét, vấp thì đứng dậy chạy tiếp. Thắng người trước mới mở người sau, mẹ là trùm cuối.', v => v.hinh('art/3d/n-co-hoi.webp?v=tro1', 30, 52, 50) + v.hinh('art/3d/n-me-hoi.webp?v=me1', 72, 52, 50)),
            m('Đua người thật', 'Tối đa tám người, mỗi người một điện thoại, cùng đường.', v => de(v, 30, 50, 40) + v.hinh('art/3d/dau-vui.webp?v=net1', 70, 50, 40))
        ] },
        { ten: 'Ít gặp nhưng nên biết', muc: [
            m('Ném câu hỏi khó', 'Khi đua, nhặt được câu hỏi thì bấm “Hỏi khó đối thủ”. Người bị hỏi chạy chậm lại.', v => v.chu('Bao giờ cưới?', 50, 34, 'nhan') + v.nut('Hỏi khó', 50, 74, 80)),
            m('Năn nỉ mẹ', 'Bị bắt mà có 50 hạt dưa thì được chạy tiếp, mỗi lượt một lần.', v => v.hinh('art/3d/n-me-gat.webp?v=me1', 40, 52, 56) + v.hinh(H('hatdua'), 78, 66, 30)),
            m('Bao lì xì dọc đường', 'Nhặt một bao được thêm 10 xu và 20 điểm.', v => v.hinh(H('lixi'), 50, 50, 66)),
            m('Né sát', 'Đổi làn vào phút chót để xe sượt qua được thêm 10 điểm.', v => v.chu('+10', 50, 50, 'vang to'))
        ] }
    ];

    // ---------- Ván đầu: bàn tay làm mẫu cú vuốt, đúng lúc dòng nhắc trong trò hiện lên ----------
    let daVuot = false;
    function goiY(khung) {
        const e = khung.querySelector('[data-c=day]');
        if (!e || e.hidden) return daVuot ? 'het' : null;
        const chu = e.textContent, keo = /trái|← →/.test(chu) ? { dx: 90, dy: 0, man: true } : /nhảy/.test(chu) ? { dx: 0, dy: -90, man: true } : /trượt/.test(chu) ? { dx: 0, dy: 90, man: true } : null;
        if (!keo) return null;
        daVuot = true;
        return { khoa: `vuot${keo.dx}${keo.dy}`, o: e, keo, loi: '' };
    }

    const choiThu = () => document.querySelector('.chay-bien, [data-s=dai]') && (() => document.querySelector('[data-s=dai]')?.click());
    HuongDan.them('dechay', { nen: 'dem', buoc, luat, chi: { khung: '.chay-san', goiY }, choiThu });
})();
