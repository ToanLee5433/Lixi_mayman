// Chuyện cười và câu đố Tết của Dê Lộc, viết sẵn: bấm là kể ngay, không tốn lượt AI.
// Chỉ tải khi có người hỏi tới. Kể hết một vòng mới lặp lại.
const TroLyChuyen = {
    truyen: [
        'Bố nhận canh nồi bánh chưng cả đêm. Sáng ra vớt lên, bánh vẫn sống nhăn. Bố thật thà: “Anh canh kỹ lắm, không cho đứa nào đụng vào, kể cả lửa.”',
        'Thằng Tí xin ông đồ chữ “Nhẫn”. Ông viết xong cứ ngồi im, nó chờ mãi không được đưa. Ông bảo: “Con xin chữ Nhẫn mà, tập luôn đi.”',
        'Cậu Út hát karaoke mừng xuân từ sáng tới chiều. Chị hàng xóm sang gõ cửa, cậu mừng rỡ: “Chị qua nghe hả?” Chị đáp: “Không, tui qua mượn cái cầu dao.”',
        'Ông ngoại thua bầu cua mười ván, bực quá mắng: “Con cua này ăn gian!” Cháu nhắc: “Nãy giờ ông đặt con bầu mà.” Ông nghĩ một hồi: “Vậy là con bầu ăn gian.”',
        'Mùng một, bà dặn đừng quét nhà kẻo mất lộc. Tí nghe lời quá, tới rằm tháng Giêng vẫn chưa quét. Bà hỏi, nó đáp: “Con đang giữ lộc cho cả năm mà nội.”',
        'Tí chúc bà sống lâu trăm tuổi. Bà móm mém cười: “Năm nay bà chín mươi chín rồi con.” Tí vội sửa: “Dạ vậy con chúc nội thêm trăm tuổi nữa, trả góp cũng được.”',
        'Chú Ba mua được cành đào rẻ như cho. Về tới nhà hoa rụng sạch, trơ cành khô. Chú tỉnh bơ: “Đào phai mà, nó phai tới đâu tui chịu tới đó.”',
        'Cô hàng xóm khen Dê: “Tết này mập ra nha!” Dê thưa: “Con không mập, con đang trữ lộc.” Cô hỏi trữ ở đâu, Dê chỉ cái bụng: “Két sắt, chỉ gửi vô chứ không rút được.”',
        'Nhà kia treo chữ “Phúc đầy nhà”. Gió thổi bay mất chữ Phúc, còn lại “đầy nhà”. Đúng lúc hai chục họ hàng kéo tới. Chủ nhà gật gù: “Chữ còn lại linh thiệt.”',
        'Bà nội cúng giao thừa, khấn cho cả nhà giảm cân. Sáng mùng một bà bưng ra nồi thịt kho, đĩa bánh tét, khay mứt: “Ăn đi cho có sức mà giảm.”',
        'Mẹ thấy khay mứt trống trơn. Bố thanh minh: “Anh thề năm nay không ăn mứt. Anh ăn dừa, ăn gừng, ăn bí. Mứt nào ở đó?”',
        'Cả nhà chụp hai trăm tấm ảnh Tết, tấm nào cũng có người nhắm mắt. Ông nội chốt: “Lấy tấm cả nhà cùng nhắm, cho công bằng.”',
        'Tí hỏi: “Sao Tết phải lì xì vậy bố?” Bố giảng: “Để trẻ con vui.” Tí gật gù: “Vậy bố cứ làm con vui đi, đừng ngại.”',
        'Tí mở bao lì xì, thấy tờ giấy ghi “Chúc con học giỏi”. Nó lễ phép: “Con cảm ơn cậu. Năm sau con mừng tuổi lại cậu tờ: Chúc cậu nhiều tiền.”',
        'Anh Hai đi xông đất lấy may cho sếp. Vừa bước vô cửa thì trượt vỏ hạt dưa, ngồi phịch xuống. Sếp cười: “Đất nhà tui năm nay được xông kỹ quá.”',
        'Dê đi chúc Tết, chủ nhà mời miếng bánh tét cho thơm thảo. Dê ăn một miếng, hai miếng, rồi hết đòn. Chủ nhà rưng rưng: “Thơm thảo vậy đủ rồi, chừa năm sau với con.”',
        'Mẹ sai Tí đi mua mứt đãi khách. Về tới nhà còn mỗi cái khay. Tí thưa: “Mứt ngon lắm mẹ, con kiểm tra hết từng miếng rồi.”',
        'Chị Ba dọn nhà đón Tết, món nào lâu không dùng là cho hết. Chồng về hỏi: “Cái ghế anh hay nằm đâu?” Chị đáp: “Lâu không thấy anh làm gì trên đó nên em cho luôn.”',
        'Cô Tư hỏi Dê: “Chừng nào cưới?” Dê đáp: “Dạ chừng nào cô trúng số.” Cô cảm động: “Thương cô dữ ha!” Dê bảo: “Dạ, vì cô đâu có mua vé.”',
        'Bố dặn khách tới thì con cứ nói bố đi vắng. Khách hỏi, Tí thưa thiệt to: “Bố con dặn là bố đi vắng rồi, bác cứ ngồi chơi, lát bố ra.”'
    ],
    // [câu đố, các đáp án đúng (không dấu), lời giải]
    do: [
        ['Mình vuông vức, áo xanh lè, ruột đầy nếp đậu, nằm kề nhau trong nồi đêm. Là bánh gì?', ['chung', 'chung tet'], 'Bánh chưng đó! Miền Nam thì có bánh tét, cũng nằm nồi y chang.'],
        ['Đỏ đỏ mỏng mỏng, bụng đựng lộc xuân, mùng một đứa nhỏ nào cũng mong. Là cái gì?', ['bao li xi', 'li xi', 'phong bao', 'bao do', 'bao li xi do'], 'Phong bao lì xì! Mở ra trước mặt người cho là hơi kỳ đó nha.'],
        ['Hoa gì vàng rực phương Nam, cứ Tết là nở khắp sân?', ['mai', 'mai vang'], 'Hoa mai! Nở đúng mùng một là cả nhà khoe tới rằm.'],
        ['Hoa gì hồng thắm, người Bắc rước về đón xuân?', ['dao'], 'Hoa đào! Phai hay bích gì cũng là đào hết.'],
        ['Quả gì xanh vỏ đỏ lòng, ngày Tết bổ ra càng đỏ càng mừng?', ['dua', 'dua hau'], 'Dưa hấu! Bổ ra trắng nhách thì cứ bảo là năm nay lộc đến từ từ.'],
        ['Ba vị cưỡi cá chép về trời ngày hai ba tháng Chạp là ai?', ['ong tao', 'ong cong ong tao', 'tao quan', 'ong cong', 'tao', 'ba ong tao'], 'Ông Công ông Táo! Cả năm ngồi bếp, biết hết chuyện nhà.'],
        ['Con gì làm chủ năm 2027, râu ria xồm xoàm, kêu be be?', ['de', 'mui', 'de loc'], 'Con dê! Chính là Dê đây, Đinh Mùi của Dê.'],
        ['Cái gì càng đốt càng la, Tết xưa đì đùng khắp ngõ?', ['phao'], 'Cái pháo! Giờ thì bắn pháo hoa trên web cho lành.'],
        ['Cây gì dựng trước sân ngày Tết, treo đèn treo chuông để trừ tà?', ['neu', 'neu tet'], 'Cây nêu! Hạ nêu là hết Tết, đi làm lại nha.'],
        ['Hạt gì đỏ đỏ đen đen, ngồi cắn tí tách mà chuyện nở như pháo?', ['dua', 'hat dua', 'huong duong', 'hat huong duong'], 'Hạt dưa! Cắn càng nhiều, chuyện hàng xóm càng rõ.']
    ]
};
if (typeof module === 'object') module.exports = TroLyChuyen;
