// CÓ LỘ ĐÁP ÁN câu đố ẩn. Kịch bản đầy đủ ở KICH-BAN-BI-AN-CO-LOI-GIAI.md.
// Phần này chỉ có chữ và luật, không đụng tới trang nên chạy thử được bằng node (tests/an-core.cjs).
const AnCore = (() => {
    /** Bỏ dấu, chữ thường, bỏ dấu câu. */
    const tron = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ').trim();
    const thuong = s => String(s ?? '').normalize('NFC').toLocaleLowerCase('vi').replace(/[.,!?"“”'…]+/g, ' ').replace(/\s+/g, ' ').trim();

    const VE_TREN = ['Năm', 'hết,', 'đèn', 'khuya', 'còn', 'đợi', 'cửa'];
    const VE_DUOI = ['Xuân', 'về,', 'cơm', 'nóng', 'vẫn', 'chờ', 'con'];
    // Bảy tờ giấy. Chữ đầu mỗi tờ viết to: đọc nối bảy chữ to là một câu ông để riêng cho bà.
    const GIAY = [
        ['Đời', 'bà với tôi, Tết nào cũng chơi một trò: tôi ra vế trên, giấu vế dưới, bà đi kiếm. Năm nay tôi giấu kỹ. Bảy chữ. Kiếm đủ thì tôi chịu rửa lá gói bánh.', 'Chữ đầu tôi nhét ngay chỗ sáng nào bà cũng xé.'],
        ['Tôi', 'biết bà xé lịch có bao giờ chịu đeo kính đâu. Chữ kế tôi gửi thằng Dê, bà kiếm nó mà tám một lát. Hồi còn đi viết liễn, về tới ngõ là tôi hỏi bà một câu, hỏi hoài tới mức bà mắng tôi ham ăn.', 'Hỏi nó đúng câu đó, nó đưa.'],
        ['May', 'mà thằng Dê còn nhớ, nó nhớ dai y như bà. Chữ kế nằm dưới mâm ngũ quả. Bày đúng kiểu nhà mình trong Nam, cầu trời đất cho vừa đủ mà xài, tôi mới đưa.', ''],
        ['Nhất', 'trên đời là cái tật của bà. Gần sáu chục năm còn ngồi chung mâm, đâu phải nhờ Phúc nhờ Lộc, nhờ bà ráng nhịn tôi.', 'Ra ông đồ xin lại cái chữ đó cho tôi.'],
        ['Là', 'người hay quên thì bà cũng đừng quên cái tủ xăm ngoài đình. Tôi nhét chữ kế vô ngăn trùng với ngày đón giao thừa năm nay, tính theo lịch ta.', 'Đừng đếm theo thói quen.'],
        ['Gặp', 'bà năm đó, tôi nghèo, không có pháo mà đốt. Tôi mượn cái ống phóng, viết lên trời đúng cái tiếng tôi gọi bà tới giờ. Bà chê tôi khùng, vậy mà đứng ngó tới tàn.', 'Chữ kế ở trên đó.'],
        ['Bà', 'đừng đứng ngó trời lâu, lạnh. Năm nay chắc tôi ngó xuống. Chữ cuối tôi không giấu được, vì nó đâu chịu nằm yên một chỗ. Nó lớn rồi, đi làm đi học tận đâu, Tết có năm về có năm không.', 'Đứa nào chịu ngồi lượm đủ giấy của ông nó, là chữ đó về tới nhà rồi.']
    ];
    // Chữ lượm được theo từng tờ (tờ 0 chỉ mở vế trên). Dấu phẩy đi theo chữ "về".
    const CHU = ['', 'Xuân', 'về', 'cơm', 'nóng', 'vẫn', 'chờ'];

    // Gợi ý ba nấc cho từng bước, chỉ hiện khi người chơi bấm xin.
    const GOI = {
        1: ['Cái gì trong nhà mỗi sáng lại mỏng đi một chút?', 'Lịch bóc đó. Ngoài trang chủ, tờ lịch nhỏ có chữ “Bóc!”.', 'Mở lịch bóc rồi nhìn mép trên tờ lịch, có mẩu giấy đỏ ló ra.'],
        2: ['Đi viết liễn cả ngày, về tới ngõ thì trong đầu ông chỉ còn một chuyện.', 'Ông hỏi chuyện ăn. Mở “Tám với Dê Lộc” rồi hỏi Dê câu đó.', 'Nhắn cho Dê: “cơm chín chưa”.'],
        3: ['Người Nam bày mâm để đọc lên thành một câu cầu xin.', '“Cầu, vừa, đủ, xài”: mỗi tiếng là tên một loại quả.', 'Vào Mâm ngũ quả, chọn miền Nam, bày mãng cầu, dừa, đu đủ, xoài, thêm sung.'],
        4: ['Cái tật đó của bà là nuốt giận vô trong.', 'Trong Xưởng chữ, chỗ xin chữ ông đồ, có một chữ nói đúng chuyện nhịn.', 'Xin ông đồ chữ “Nhẫn”.'],
        5: ['Tháng Chạp năm nay có gì lạ? Lịch Tết có ghi.', 'Tủ xăm nằm ở sảnh Du xuân rước lộc. Đêm giao thừa năm nay là ngày mấy tháng Chạp?', 'Mở ngăn số 29.'],
        6: ['Tờ giấy nào của ông cũng mở đầu bằng cùng một tiếng gọi.', 'Trò Bắn pháo hoa có ô “Viết lên trời”.', 'Viết “Bà nó” rồi bắn.'],
        7: ['Đọc lại vế trên. Đèn thì đợi cửa, còn cơm nóng chờ ai?', 'Lúc bạn về tới hiên, bà gọi bạn bằng tiếng gì?', 'Chữ đó là “con”.']
    };

    const TRI_AM = 'doi toi may nhat la gap ba';
    /** Chữ cuối: 'dung', 'chau' (gần đúng), 'triam' (đọc ra câu ẩn) hoặc 'sai'. "còn" là chữ khác nên xét cả dấu. */
    function chuCuoi(text) {
        const t = thuong(text);
        if (tron(text) === TRI_AM) return 'triam';
        if (t === 'con') return 'dung';
        if (tron(text) === 'chau') return 'chau';
        return 'sai';
    }
    const comChua = text => {
        const t = ' ' + tron(text) + ' ';
        return !/ cach /.test(t) && ((/ com /.test(t) && / (chua|chin) /.test(t)) || / co (gi|chi) an (khong|hong|ko|chua) /.test(t));
    };
    const phao = text => { const t = tron(text); return t === 'ba no' || t === 'ba no oi' ? 'dung' : /^ba( oi| noi| a)?$/.test(t) ? 'gan' : /^(minh|em|vo|ba xa|ong)( oi)?$/.test(t) ? 'khac' : 'sai'; };
    const hoiOng = text => /\b(giay do|giay cua ong|ong noi dau|ong dau roi|ong do nha|cau doi cua ong|trap cua ong|goi y cau doi)\b/.test(tron(text));

    /**
     * Câu nhắn cho Dê. buoc: số tờ đã lượm (0 đến 7). Trả về null thì để Dê trả lời như thường.
     * { loi, nhat: true } nghĩa là Dê đưa tờ giấy.
     */
    function de(buoc, text, xong = false) {
        if (chuCuoi(text) === 'triam') return buoc >= 1 ? { triam: true, loi: 'Dê đứng im một lúc lâu… Câu đó ông chưa kịp nói ra miệng. Bạn đọc được rồi hả? Cất kỹ nghe, đừng kể ai.' } : null;
        if (xong) return null;
        if (buoc === 2 && comChua(text)) return { nhat: true, loi: 'Trời đất… đúng câu đó! Lâu lắm rồi mới có người hỏi. Ông dặn hễ nghe câu này thì đưa. Của bạn nè.' };
        // Hỏi trật món thì Dê nói cho biết đang gần, đừng để người chơi tưởng nói chuyện với bức tường.
        const t = tron(text), an = buoc === 2 && !/\bcach\b/.test(t);
        if (an && /\b(com|doi bung|ham an)\b/.test(t)) return { loi: 'Gần rồi đó! Ông đói lắm, ông hỏi thẳng nồi cơm nấu tới đâu rồi.' };
        if (an && /\b(chin chua|banh|an gi|gi an|an chua)\b/.test(t)) return { loi: 'Đúng kiểu hỏi đó rồi! Mà ông hổng hỏi món đó, ông hỏi cái ngày nào nhà cũng nấu.' };
        if (!hoiOng(text)) return null;
        if (!buoc) return { loi: 'Ông hả… Hồi đó ông hay nhét giấy đỏ dưới chân trang nhà mình. Dê chỉ nói vậy thôi nha.' };
        return { loi: 'Dê gợi nhẹ nè: ' + GOI[Math.min(7, buoc)][0] };
    }

    /** Trạng thái lưu trong máy có thể cũ hoặc bị sửa: đưa về dạng đúng. */
    function sach(s) {
        const buoc = Math.max(0, Math.min(7, Math.floor(Number(s?.buoc) || 0)));
        return { buoc, goi: Math.max(0, Math.min(3, Math.floor(Number(s?.goi) || 0))), triam: s?.triam === true, xong: s?.xong === true && buoc === 7 };
    }
    /** Lượm tờ giấy thứ i: chỉ được khi đúng lượt. */
    const nhat = (s, i) => (s.buoc === i && i < 7 ? { ...s, buoc: i + 1, goi: 0 } : s);
    /** Vế dưới theo số tờ đã lượm: chữ chưa có để trống. */
    const veDuoi = (s) => VE_DUOI.map((c, i) => (s.xong || i < Math.min(6, s.buoc - 1) ? c : ''));

    return { tron, VE_TREN, VE_DUOI, GIAY, CHU, GOI, chuCuoi, comChua, phao, hoiOng, de, sach, nhat, veDuoi };
})();
if (typeof module !== 'undefined') module.exports = AnCore;
