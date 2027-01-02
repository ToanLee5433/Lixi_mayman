// Cách chơi Sói Về Ăn Tết bằng hình. Luật lấy theo soi-core.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const vai = ten => `art/2d/soi/vai-${ten}.webp?v=3`;
    const mat = nv => `art/3d/n-${nv}-hoi.webp?v=tro1`;
    const m = (ten, loi, hinh) => ({ ten, loi, hinh });
    const hinhVai = (v, ten, x, y, w) => v.hinh(vai(ten), x, y, w);
    const the = (v, ten, chu, x, y) => hinhVai(v, ten, x, y, 30) + v.chu(chu, x, y + 22, 'nhan');

    const buoc = [
        {
            ten: 'Chọn vai trước ván',
            loi: 'Chọn số người và bộ vai. Thanh cán cân cho biết phe nào đang lợi, do người máy chơi thử. Ngại chọn thì lấy "Làng mới", hoặc bấm "Tự cân giúp tôi".',
            hinh: v => hinhVai(v, 'dan', 22, 34, 28) + hinhVai(v, 'hang', 50, 34, 28) + hinhVai(v, 'nha', 78, 34, 28) + v.chu('Làng 52%   Sói 48%', 50, 60, 'vang vua') + v.nut('Tự cân giúp tôi', 50, 82, 58)
        },
        {
            ten: 'Sói lẻn vào làng ăn Tết',
            loi: 'Trong sân đình có vài người là Sói đội lốt bà con. Làng thắng khi đuổi hết Sói. Sói thắng khi đông bằng số người còn lại. Chơi từ 5 đến 16 người, mỗi người một điện thoại.',
            hinh: v => hinhVai(v, 'dan', 22, 36, 34) + v.chu('Bà con', 22, 62, 'vang') + hinhVai(v, 'soi', 76, 36, 34) + v.chu('Sói', 76, 62, 'do')
                + v.chu('Ai là ai? Không ai biết.', 50, 86, 'nhan')
        },
        {
            ten: 'Nhận thẻ, giữ cho kỹ',
            loi: 'Mỗi người một vai bí mật. Giữ tay vào nút "xem thẻ" thì thẻ hiện, thả tay là giấu ngay. Đừng để người bên cạnh liếc thấy.',
            hinh: v => hinhVai(v, 'boi', 50, 36, 46) + v.chu('Thầy Bói', 50, 62, 'vang vua') + v.nut('Giữ để xem thẻ', 50, 80, 58) + v.tay(72, 84)
        },
        {
            ten: 'Đêm: ai cũng chạm',
            loi: 'Sói chọn người tha về hang, Thầy Bói soi, Chú Dựng Nêu giữ nhà. Bà con thường cũng chạm người mình nghi, nên nhìn tay không đoán được ai làm gì. Đêm không nói chuyện.',
            hinh: v => ['ti', 'ba', 'co', 'chu'].map((nv, i) => v.hinh(mat(nv), 17 + i * 22, 34, 18) + v.tay(20 + i * 22, 50)).join('')
                + v.chu('Ai cũng bấm, ai cũng rung như nhau', 50, 74, 'nhan') + v.chu('Đêm dài đúng bằng nhau', 50, 89, 'vang')
        },
        {
            ten: 'Sáng: nghe ông từ, rồi bàn',
            loi: 'Quản trò báo đêm qua ai vắng nhà. Cả làng cãi nhau bằng miệng, bằng mic hoặc nhắn tin, chạm vào ai để chỉ tay cho cả làng thấy.',
            hinh: v => v.chu('“Đêm qua sói mò tới…”', 50, 10, 'nhan') + v.hinh(mat('hai'), 22, 40, 26) + v.hinh(mat('di'), 76, 40, 26)
                + v.chu('“Tui thề tui gói bánh!”', 50, 64, 'vang') + v.nut('Bỏ phiếu thôi', 50, 85, 52)
        },
        {
            ten: 'Nhận vai trước làng',
            loi: 'Ban ngày bấm "Nhận vai" để nói mình là ai và thấy gì. Nói thật hay xạo tuỳ bạn. Mọi lời khai và lá phiếu được ghi vào Sổ làng để soi lại.',
            hinh: v => hinhVai(v, 'boi', 28, 36, 32) + v.chu('“Tui soi Dì Hai: SÓI!”', 62, 30, 'nhan') + hinhVai(v, 'soi', 72, 54, 26) + v.nut('Sổ làng', 50, 84, 40)
        },
        {
            ten: 'Bỏ phiếu rồi phân trần',
            loi: 'Người nhiều phiếu nhất được nói một lần cuối, rồi cả làng bấm Tha hoặc Đuổi. Hoà phiếu thì bỏ lại một lần giữa những người hoà, vẫn hoà thì không ai đi.',
            hinh: v => v.hinh(mat('bac'), 50, 30, 34) + v.chu('Phân trần đi!', 50, 56, 'vang vua') + v.nut('Tha', 30, 80, 34) + v.nut('Đuổi', 70, 80, 34, 'btn-red')
        },
        {
            ten: 'Rời làng vẫn còn vui',
            loi: 'Ai bị đuổi hoặc bị Sói tha thì lên trời làm Táo: tám chuyện với nhau, đoán Sói lãnh giải, gói bánh chưng, hoặc mở thiên nhãn xem hết.',
            hinh: v => hinhVai(v, 'tao', 50, 34, 52) + v.chu('Táo về trời', 50, 64, 'vang vua') + v.nut('Gói bánh', 30, 84, 36) + v.nut('Thiên nhãn', 70, 84, 36)
        }
    ];

    // Tên trên bìa là tên Tết, trong ngoặc là tên quen của vai trong Ma Sói.
    const V = (ma, loi, chu) => m(`${SoiCore.VAI[ma].ten} (${SoiCore.VAI[ma].quen})`, loi, v => the(v, ma, chu, 50, 40));
    const luat = [
        { ten: 'Phe làng', muc: [
            V('boi', 'Mỗi đêm soi một người, biết có phải Sói không.', 'Soi'),
            V('neu', 'Giữ một nhà mỗi đêm, kể cả nhà mình. Không giữ một nhà hai đêm liền.', 'Giữ nhà'),
            V('lang', 'Biết Sói nhắm ai. Một bình cứu, một bình ngủ li bì, mỗi bình một lần, dùng chung một đêm cũng được.', 'Cứu · Ngủ'),
            V('phao', 'Lúc rời làng được đốt pháo kéo theo một người.', 'Đùng!'),
            V('mai', 'Đêm đầu se duyên hai người. Họ sống chết có nhau và không được bỏ phiếu đuổi nhau. Khác phe mà là hai người cuối cùng thì đôi thắng.', 'Se duyên'),
            V('tho', 'Chịu được một lần Sói cắn. Làng tự tay làm Cụ mất (đuổi, thuốc, pháo, gậy) thì phe làng hết phép.', 'Đừng hại Cụ'),
            V('truong', 'Ban ngày gõ mõ lộ thẻ, từ đó lá phiếu tính đôi.', '×2 phiếu'),
            V('mut', 'Đêm nghe ngóng hai người, biết họ cùng phe hay khác phe.', 'So hai người'),
            V('hang', 'Sáng nào cũng biết trong hai người còn sống ngồi sát mình có mấy Sói, không biết là ai.', 'Ngó hai bên'),
            V('canh', 'Thức canh một nhà, biết ai ghé qua đó.', 'Canh nhà'),
            V('ruou', 'Mời một người say: lượt đêm đó của họ không tính. Không mời một người hai đêm liền.', 'Say mèm'),
            V('tuan', 'Từ đêm thứ hai, vung gậy đúng một lần.', 'Một gậy'),
            V('dan', 'Không có phép gì ngoài cái miệng và con mắt tinh.', 'Nghe kỹ')
        ] },
        { ten: 'Phe sói', muc: [
            V('soi', 'Đêm cùng bầy chọn một người. Ban ngày làm bộ hiền.', 'Cắn'),
            V('non', 'Là Sói nhưng Thầy Bói soi chỉ thấy bà con.', 'Ẩn'),
            V('nha', 'Dán miệng một người: hôm sau họ không nói được.', 'Dán miệng'),
            V('trao', 'Vu oan một người: đêm đó ai soi họ cũng thấy như Sói.', 'Vu oan'),
            V('con', 'Sói Con rời làng thì đêm sau bầy tha hai người.', 'Đừng đụng'),
            V('tai', 'Mỗi đêm nghe lén ra đúng vai của một người.', 'Nghe lén')
        ] },
        { ten: 'Phe thứ ba (thắng một mình, ván dừng)', muc: [
            V('bom', 'Bị làng bỏ phiếu đuổi là thắng.', 'Đuổi tui đi'),
            V('no', 'Máy chọn cho bà một người phe làng bà nghi trộm gà, người đó không biết. Từ ngày hai, làng đuổi người đó bằng có cả phiếu của bà là bà thắng. Người đó mất kiểu khác thì bà chuyển sang muốn bị đuổi.', 'Gà của tôi!'),
            V('trang', 'Đi săn cùng bầy mà bầy không hay. Đêm chẵn cắn thêm một con Sói. Thắng khi là Sói duy nhất và còn nhiều nhất một người khác.', 'Ăn mảnh'),
            V('ho', 'Đêm nào cũng giết một người, Sói cắn không chết. Thắng khi còn tối đa hai người.', 'Đơn độc'),
            V('dia', 'Mỗi đêm mê hai người, họ nhận ra nhau. Ai còn lại cũng mê là thắng.', 'Mở loa')
        ] },
        { ten: 'Luật làng', muc: [
            m('Đêm đầu', 'Chủ làng có thể bật "đêm đầu chưa ai bị tha" để ai cũng được chơi ít nhất một ngày.', v => v.chu('Đêm 1: bình yên', 50, 50, 'vang vua')),
            m('Lật thẻ', 'Bật "lật thẻ" thì ai rời làng cũng hiện vai cho cả làng xem.', v => hinhVai(v, 'non', 50, 46, 60)),
            m('Phiếu sớ', 'Luật nhà, mặc định tắt: người đã rời làng được viết một lá sớ và còn đúng một lá phiếu.', v => hinhVai(v, 'tao', 50, 46, 56)),
            m('Cuối ván', 'Hiện hết vai, nhật ký làng kể lại từng đêm, và giải thưởng: Mắt tinh nhất, Được tin nhất, Táo tâu trúng, Thợ gói bánh, Sói diễn sâu.', v => v.chu('Giải thưởng', 50, 50, 'vang to'))
        ] }
    ];

    const choiThu = () => { const nut = document.querySelector('.soi-sanh [data-s=tap]'); return nut && !document.querySelector('.soi-man') ? () => nut.click() : null; };
    HuongDan.them('soi', { nen: '', buoc, luat, choiThu });
})();
