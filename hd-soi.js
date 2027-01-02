// Cách chơi Sói Về Ăn Tết bằng hình. Luật lấy theo soi-core.js, đổi luật thì sửa cả ở đây.
(() => {
    if (typeof HuongDan === 'undefined') return;
    const vai = ten => `art/2d/soi/vai-${ten}.webp?v=2`;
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
            loi: 'Người nhiều phiếu nhất được nói một lần cuối. Sau đó cả làng bấm Tha hoặc Đuổi. Hoà phiếu thì không ai phải đi.',
            hinh: v => v.hinh(mat('bac'), 50, 30, 34) + v.chu('Phân trần đi!', 50, 56, 'vang vua') + v.nut('Tha', 30, 80, 34) + v.nut('Đuổi', 70, 80, 34, 'btn-red')
        },
        {
            ten: 'Rời làng vẫn còn vui',
            loi: 'Ai bị đuổi hoặc bị Sói tha thì lên trời làm Táo: tám chuyện với nhau, giữ một lá phiếu sớ, đoán Sói lãnh giải, gói bánh chưng, hoặc mở thiên nhãn xem hết.',
            hinh: v => hinhVai(v, 'tao', 50, 34, 52) + v.chu('Táo về trời', 50, 64, 'vang vua') + v.nut('Gói bánh', 30, 84, 36) + v.nut('Thiên nhãn', 70, 84, 36)
        }
    ];

    const luat = [
        { ten: 'Phe làng', muc: [
            m('Thầy Bói', 'Mỗi đêm soi một người, biết có phải Sói không. Sói Đội Nón soi ra như bà con.', v => the(v, 'boi', 'Soi', 50, 40)),
            m('Chú Dựng Nêu', 'Giữ một nhà mỗi đêm, kể cả nhà mình. Không giữ một nhà hai đêm liền.', v => the(v, 'neu', 'Giữ nhà', 50, 40)),
            m('Bà Lang', 'Biết Sói nhắm ai. Một lần cứu, một lần cho thuốc ngủ.', v => the(v, 'lang', 'Cứu · Ngủ', 50, 40)),
            m('Anh Đốt Pháo', 'Lúc rời làng được đốt pháo kéo theo một người.', v => the(v, 'phao', 'Đùng!', 50, 40)),
            m('Bà Mối', 'Đêm đầu se duyên hai người. Một người rời làng thì người kia đi theo.', v => the(v, 'mai', 'Se duyên', 50, 40)),
            m('Cụ Thượng Thọ', 'Sói cắn lần đầu không sao.', v => the(v, 'tho', 'Sống dai', 50, 40)),
            m('Trưởng Thôn', 'Ban ngày gõ mõ lộ thẻ, từ đó lá phiếu tính đôi.', v => the(v, 'truong', '×2 phiếu', 50, 40)),
            m('Cô Hàng Mứt', 'Đêm chọn hai người, biết họ cùng phe hay khác phe.', v => the(v, 'mut', 'So hai người', 50, 40)),
            m('Bác Hàng Xóm', 'Sáng nào cũng biết có mấy sói ngồi sát hai bên mình.', v => the(v, 'hang', 'Ngó hai bên', 50, 40)),
            m('Bác Canh Bánh', 'Thức canh một nhà, biết ai ghé qua đó.', v => the(v, 'canh', 'Canh nhà', 50, 40)),
            m('Thím Nấu Rượu', 'Mời một người say, họ mất lượt đêm đó.', v => the(v, 'ruou', 'Say mèm', 50, 40)),
            m('Anh Tuần Đinh', 'Từ đêm thứ hai, vung gậy đúng một lần.', v => the(v, 'tuan', 'Một gậy', 50, 40)),
            m('Bà Con', 'Không có phép gì ngoài cái miệng và con mắt tinh.', v => the(v, 'dan', 'Nghe kỹ', 50, 40))
        ] },
        { ten: 'Phe sói', muc: [
            m('Sói', 'Đêm cùng bầy chọn một người. Ban ngày làm bộ hiền.', v => the(v, 'soi', 'Cắn', 50, 40)),
            m('Sói Đội Nón', 'Là Sói nhưng Thầy Bói soi chỉ thấy bà con.', v => the(v, 'non', 'Ẩn', 50, 40)),
            m('Sói Mạch Nha', 'Dán miệng một người: hôm sau họ không nói được.', v => the(v, 'nha', 'Dán miệng', 50, 40)),
            m('Sói Tráo Bao', 'Làm một người bà con soi ra như sói trong đêm đó.', v => the(v, 'trao', 'Tráo bao', 50, 40)),
            m('Sói Con', 'Sói Con rời làng thì đêm sau bầy tha hai người.', v => the(v, 'con', 'Đừng đụng', 50, 40)),
            m('Sói Tai Thính', 'Mỗi đêm nghe lén ra đúng vai của một người.', v => the(v, 'tai', 'Nghe lén', 50, 40))
        ] },
        { ten: 'Phe thứ ba', muc: [
            m('Thằng Bờm', 'Bị làng bỏ phiếu đuổi thì thắng riêng. Ván vẫn đi tiếp.', v => the(v, 'bom', 'Đuổi tui đi', 50, 40)),
            m('Chủ Nợ Cuối Năm', 'Dắt được làng đuổi đúng con nợ là thắng riêng.', v => the(v, 'no', 'Đòi nợ', 50, 40)),
            m('Khách Ở Đậu', 'Còn ở trong làng lúc tàn cuộc là thắng. Làng từ 11 người thì đỡ được một đòn đêm.', v => the(v, 'khach', 'Sống dai', 50, 40)),
            m('Hồ Ly Tinh', 'Cứ ba đêm tha một người. Thắng khi còn tối đa hai người. Thầy Bói soi trúng là mất mạng.', v => the(v, 'ho', 'Đơn độc', 50, 40)),
            m('Ông Địa', 'Mỗi đêm rủ một người vào đội lân. Rủ được nửa làng trở lên và ai còn lại cũng trong đội là thắng.', v => the(v, 'dia', 'Múa lân', 50, 40))
        ] },
        { ten: 'Luật làng', muc: [
            m('Đêm đầu', 'Chủ làng có thể bật "đêm đầu chưa ai bị tha" để ai cũng được chơi ít nhất một ngày.', v => v.chu('Đêm 1: bình yên', 50, 50, 'vang vua')),
            m('Lật thẻ', 'Bật "lật thẻ" thì ai rời làng cũng hiện vai cho cả làng xem.', v => hinhVai(v, 'non', 50, 46, 60)),
            m('Cuối ván', 'Hiện hết vai, nhật ký làng kể lại từng đêm, và giải thưởng: Mắt tinh nhất, Được tin nhất, Táo tâu trúng, Thợ gói bánh, Sói diễn sâu.', v => v.chu('Giải thưởng', 50, 50, 'vang to'))
        ] }
    ];

    const choiThu = () => { const nut = document.querySelector('.soi-sanh [data-s=tap]'); return nut && !document.querySelector('.soi-man') ? () => nut.click() : null; };
    HuongDan.them('soi', { nen: '', buoc, luat, choiThu });
})();
