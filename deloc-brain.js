// Bộ não của Dê Lộc: hiểu ý, đối đáp, chấm điểm, làm thẻ và làm vè.
// Chạy hoàn toàn trên máy. Không gọi mạng, không lưu lời người dùng gõ.
const DeLocBrain = (() => {
    const { fold, terms, train } = TetAI;
    const pick = list => list[Math.floor(Math.random() * list.length)];
    const last = new Map();
    // Không lặp lại câu vừa nói trong cùng một nhóm
    function fresh(key, list) {
        const seen = last.get(key) || [];
        const pool = list.filter(x => !seen.includes(x));
        const item = pick(pool.length ? pool : list);
        last.set(key, [item, ...(pool.length ? seen : [])].slice(0, Math.max(1, list.length - 1)));
        return item;
    }

    // ---------- Chuyện họ hàng: dùng chung cho trò chuyện và trò Đấu trí ----------
    const hoHang = [
        {
            id: 'cuoi', ex: 'bao giờ lấy chồng|bao giờ lấy vợ|bao giờ cưới|có người yêu chưa|khi nào cưới|hỏi chuyện cưới|giục cưới|giục lấy chồng|giục lấy vợ|sao chưa có người yêu|ế|dẫn người yêu về|bao giờ cho ăn cỗ|hỏi chuyện yêu đương|chưa có bồ',
            words: 'cuoi yeu vo chong co dau re nguoi e duyen ket hon mai moi thiep co',
            asks: ['Năm nay đã định cho cô ăn cỗ chưa cháu?', 'Tầm tuổi cháu cô bồng hai đứa rồi đấy. Bao giờ cưới?', 'Người yêu đâu sao không dẫn về ra mắt?'],
            replies: ['Dạ cháu vẫn đang tìm người hợp với cả nhà mình ạ. Cô có mối nào tốt nhớ để dành cháu nhé!', 'Dạ người yêu cháu đang kẹt đường ạ. Kẹt mấy năm nay rồi, chắc do Tết đông xe!', 'Dạ cháu định cưới rồi mà nhà hàng báo hết bàn ạ. Hay cô đặt cọc giúp cháu trước nhé?', 'Dạ hồ sơ của cháu vẫn đang chờ hệ thống duyệt ạ. Cô chúc cháu một câu cho nhanh qua vòng nhé!']
        },
        {
            id: 'luong', ex: 'lương bao nhiêu|lương tháng mấy triệu|thưởng tết bao nhiêu|hỏi lương|hỏi thưởng|thu nhập thế nào|một tháng kiếm bao nhiêu|lương lậu|hỏi tiền lương|kiếm được bao nhiêu',
            words: 'luong thuong tien thu nhap trieu vi tai khoan du sinh vien cong ty',
            asks: ['Lương tháng được mấy chục triệu rồi cháu?', 'Tết này công ty thưởng to không? Nói thật chú nghe.', 'Làm bao nhiêu năm rồi, để dành được nhiều chưa?'],
            replies: ['Dạ đủ để cháu mua quà biếu chú và vẫn còn tiền đổ xăng về ạ!', 'Dạ lương cháu như bánh chưng ạ: nhìn thì vuông vức, bóc ra là hết ngay!', 'Dạ lương cháu là người hướng nội ạ, cứ vào tài khoản là trốn mất!', 'Dạ con số này Ferrari ạ. Tức là đi qua rất nhanh, cháu chưa kịp nhìn!']
        },
        {
            id: 'can', ex: 'dạo này béo thế|sao gầy thế|tăng cân|chê béo|chê gầy|dạo này đen thế|chê ngoại hình|mập lên|sao mập thế|dạo này tròn ra|hỏi cân nặng|bị chê mập',
            words: 'can beo gay map an banh tron khoe dang nguoi gym com ma',
            asks: ['Ơ dạo này trông khác thế, tăng mấy cân rồi?', 'Ăn uống kiểu gì mà người thế kia hả cháu?', 'Suýt nữa bác không nhận ra. Dạo này phát tướng nhỉ!'],
            replies: ['Dạ cháu khỏe nên nhìn có sức sống ạ. Bác dạo này trông cũng tươi quá!', 'Dạ tại bánh chưng nhà mình ngon quá, cháu từ chối thì có lỗi với người gói ạ!', 'Dạ đây là bản mở rộng ạ, thêm dung lượng để chứa lộc đầu năm!', 'Dạ cân nhà cháu cũng nghỉ Tết rồi ạ, mùng 10 nó mới làm việc lại!']
        },
        {
            id: 'con', ex: 'bao giờ có con|bao giờ sinh em bé|sinh thêm đứa nữa|giục sinh con|đẻ thêm|chưa có tin vui à|khi nào có cháu bế|hỏi chuyện con cái|bao giờ đẻ',
            words: 'con be chau sinh em bong bim sua tin vui',
            asks: ['Cưới lâu thế rồi, bao giờ cho bà bế cháu?', 'Nhà có một đứa buồn lắm, làm thêm đứa nữa đi!', 'Có tin vui gì chưa mà kín tiếng thế?'],
            replies: ['Dạ có tin vui nhất định cháu báo bà đầu tiên ạ. Giờ bà cho cháu bế đĩa mứt trước nhé!', 'Dạ chúng cháu đang tập nuôi cây quất ạ. Cây sống qua rằm thì mình tính tiếp!', 'Dạ bà cứ giữ tay bế cho khỏe ạ, còn giờ bà bế tạm con mèo giúp cháu!', 'Dạ lịch của em bé thì em bé tự chọn ạ, chúng cháu chỉ là ban tổ chức thôi!']
        },
        {
            id: 'diem', ex: 'học lực thế nào|được học sinh giỏi không|thi được mấy điểm|điểm thi bao nhiêu|xếp thứ mấy trong lớp|hỏi điểm|hỏi chuyện học|định thi trường nào|học có giỏi không|kỳ này mấy điểm|năm nay có giấy khen không',
            words: 'diem hoc thi lop truong giay khen thay co giao bai toan van sach gioi',
            asks: ['Học kỳ này được mấy phẩy? Đứng thứ mấy lớp?', 'Có giấy khen không để bác còn mừng tuổi?', 'Năm nay thi trường nào? Chắc đỗ không đấy?'],
            replies: ['Dạ cháu vẫn đang cố gắng ạ. Bác chúc cháu một câu lấy động lực nhé!', 'Dạ điểm cháu cũng nghỉ Tết rồi ạ, ra Giêng cháu gọi nó về!', 'Dạ cháu đứng thứ nhất ạ. Thứ nhất từ cửa lớp đi vào!', 'Dạ cháu học đến khi đá tan ạ. Hiềm nỗi hôm đó trời hơi nóng!']
        },
        {
            id: 'nha', ex: 'mua nhà chưa|mua xe chưa|bao giờ mua ô tô|hỏi chuyện mua nhà|có đất chưa|vẫn ở trọ à|bao giờ xây nhà|khi nào mua xe hơi',
            words: 'nha xe dat o tro oto chung cu gara tra gop vay phong',
            asks: ['Đi làm từng ấy năm, mua được nhà chưa cháu?', 'Vẫn đi xe máy à? Chưa lên ô tô sao?', 'Cứ ở trọ mãi thế à? Mua miếng đất đi chứ!'],
            replies: ['Dạ cháu đang để dành từng viên gạch ạ. Khi nào xong cháu mời chú xông nhà!', 'Dạ cháu mua nhà rồi ạ, mới xong cái chuông cửa. Còn phần nhà cháu trả góp sau!', 'Dạ xe máy của cháu cũ nhưng Ferrari cũ vẫn là Ferrari ạ!', 'Dạ dự án nhà của cháu hiện là dự án ma ạ, nhưng con ma này rất quyết tâm!']
        },
        {
            id: 'sosanh', ex: 'con nhà người ta|so sánh với con nhà người khác|bị so sánh|thằng kia giỏi hơn|con bác kia làm giám đốc|sao không bằng bạn|nhìn con người ta kìa|suốt ngày so sánh',
            words: 'nguoi ta ban anh chi gioi bang hon con nha kia so sanh rieng',
            asks: ['Con bác Tư bằng tuổi cháu làm trưởng phòng rồi đấy!', 'Con nhà người ta Tết nào cũng đưa bố mẹ đi nước ngoài. Còn cháu?', 'Cái Lan đầu ngõ vừa xinh vừa giỏi, cháu có chơi với nó không?'],
            replies: ['Dạ bạn ấy giỏi thật ạ, cháu mừng cho nhà bác Tư. Cháu cũng đang đi từng bước đây ạ!', 'Dạ con nhà người ta thì giỏi, còn con nhà mình thì ở nhà rửa bát với bác nè!', 'Dạ cháu là phiên bản giới hạn ạ, cả họ chỉ có đúng một cái thôi!', 'Dạ mỗi bông hoa nở một mùa ạ. Cháu là hoa mai, bác chờ đúng Tết nhé!']
        },
        {
            id: 'viec', ex: 'làm nghề gì|công việc là làm gì|bao giờ lên chức|hỏi công việc|sao không thi công chức|làm cái đấy có ổn định không|vẫn chưa có việc à|xin vào nhà nước đi|bao giờ thăng chức|thất nghiệp à',
            words: 'viec lam nghe cong ty sep chuc on dinh may tinh nha nuoc that nghiep du an',
            asks: ['Cháu làm cái gì mà suốt ngày ôm máy tính thế?', 'Việc đấy có ổn định không? Hay xin vào chỗ chú?', 'Làm lâu thế mà chưa lên sếp à?'],
            replies: ['Dạ việc của cháu vẫn ổn ạ. Chú có kinh nghiệm gì chỉ thêm cho cháu với!', 'Dạ cháu có cơ địa khó thất nghiệp ạ, về quê ba ngày đã được giao rửa bát toàn thời gian!', 'Dạ cháu ôm máy tính cho ấm thôi ạ, trời Tết lạnh quá!', 'Dạ cháu làm nghề giải cứu ạ. Tháng nào cũng giải cứu ví của mình đến ngày lương!']
        }
    ];
    const topicOf = train(hoHang.map(t => t.ex));

    const nhiemVu = [
        'Gọi cho một người thân bạn chưa gặp cả năm, hỏi đúng một câu: “Nhà mình ăn Tết chưa?”',
        'Rửa hết một chồng bát mà không ai nhờ. Phần thưởng: ánh mắt kinh ngạc của mẹ.',
        'Khen ba người trong nhà, mỗi người một điều thật cụ thể. Cấm dùng từ “xinh” và “giỏi”.',
        'Kết ấn cầu tài với người lớn tuổi nhất nhà rồi chụp một tấm làm kỷ niệm.',
        'Cất điện thoại trọn một bữa cơm. Ai cầm trước phải hát một câu nhạc xuân.',
        'Đọc “nón lá, lúa nếp, lòng lợn luộc” ba lần thật nhanh. Vấp một lần rót trà cho cả nhà.',
        'Mặc bộ đồ quê nhất tìm được trong tủ của mẹ, bước ra sân như đang đi thảm đỏ.',
        'Xin ông bà kể một chuyện Tết ngày xưa. Nghe hết, không được cầm điện thoại.',
        'Pha trà mời cả nhà và giới thiệu như trên sàn thương mại điện tử: “Còn đúng ba ấm!”'
    ];

    // ---------- Trò chuyện ----------
    // [nhóm, ví dụ, câu trả lời, nét mặt, việc có thể mở]
    const talk = [
        ['chao', 'xin chào|chào dê|hello|hi|alo|ê dê|dê ơi|hế lô|chào bạn|có ai không|chào buổi sáng', ['Dê đây! Vừa ăn xong nửa chậu quất của chủ nhà, đang rất tỉnh táo.', 'Beee! Chào người có gương mặt được lì xì. Hôm nay mình tám chuyện gì?', 'Dê Lộc xin nghe. Hỏi chuyện Tết, chuyện họ hàng hay chuyện ví tiền đều được.'], 'vui'],
        ['ai', 'bạn là ai|dê là ai|mày là ai|tên gì|dê tên gì|giới thiệu đi|dê làm được gì|biết làm gì|giúp được gì|có phải người thật không|có phải chatgpt không|bạn có phải ai không|ai tạo ra bạn|ai làm ra dê|giúp mình với|chơi gì đây|có gì chơi|ai đấy|bạn là ai vậy|dê là con gì', ['Dê là Dê Lộc, linh vật năm Đinh Mùi. Dê soạn lời chúc, đỡ câu hỏi họ hàng, chia tiền lì xì, xem tuổi cho vui và giao nhiệm vụ. Dê chạy ngay trên máy bạn nên nói chuyện vui thôi, chuyện hệ trọng nhớ hỏi người lớn nhé.'], 'ngau'],
        ['cadong', 'dê ngu|đồ ngu|dở hơi|im đi|dê dốt|chán dê quá|ngu thế|nhạt nhẽo|nhạt quá|dở ẹc|xàm|vô duyên|trả lời sai rồi|không hiểu gì cả|dốt', ['Đau. Nhưng Dê ủ tê từ mùng Một rồi, bạn nói tiếp đi.', 'Ghi nhận góp ý. Dê đã chuyển lời phàn nàn này cho đàn cừu xử lý.', 'Bạn nói vậy rồi thì ok đi. Đổi câu khác, Dê gỡ điểm ngay!'], 'nghi'],
        ['khen', 'dê dễ thương|dê đáng yêu|dê giỏi quá|hay quá|cute quá|peak|đỉnh|xịn quá|vui ghê|buồn cười quá|haha|hihi|hahaha|cười chết mất|yêu dê|thích dê|thông minh ghê', ['Dê biết mà. Nhưng bạn cứ nói tiếp, Dê không cản.', 'Peak! Khen thêm câu nữa là Dê nhả lại chậu quất.', 'Cảm ơn nha. Người biết khen dê thường được mừng tuổi sớm, Dê nghe nói thế.'], 'cuoi'],
        ['camon', 'cảm ơn dê|cám ơn|thank you|thanks|cảm ơn nhé|cảm ơn bạn', ['Không có chi! Trả công Dê bằng một lá bánh chưng là được, phần nhân bạn cứ giữ.', 'Chuyện nhỏ như hạt dưa. Cần gì gọi Dê tiếp nhé!'], 'cuoi'],
        ['tambiet', 'tạm biệt|bye|bai bai|đi ngủ đây|thôi nhé|gặp lại sau|ngủ ngon|chào nhé dê', ['Đi nhé! Nhớ mang theo áo khoác và một câu trả lời cho “bao giờ cưới”.', 'Bye! Dê ở đây canh chậu quất. Canh theo nghĩa nào thì chưa chắc.'], 'vui'],
        ['hettien', 'hết tiền rồi|ví rỗng|cháy túi|nghèo quá|không còn đồng nào|tết tốn tiền quá|viêm màng túi|hết tiền ăn tết|ví xẹp', ['Ví của bạn không rỗng, nó đang ăn chay đầu năm.', 'Cách tiết kiệm của họ nhà dê: thấy đồ giảm giá thì nhai lại ba lần rồi hẵng mua.', 'Bình tĩnh. Lương sẽ về, chỉ là nó đang kẹt cùng chuyến xe với người yêu tương lai của bạn.'], 'nghi'],
        ['doi', 'đói quá|ăn gì bây giờ|món tết nào ngon|thèm bánh chưng|chán bánh chưng|ăn bánh chưng ngán|ngán quá|bánh chưng chiên|bánh tét|ăn gì cho đỡ ngán|tết ăn gì', ['Bánh chưng ngày một là mỹ vị, ngày ba là thử thách. Đem rán giòn hai mặt, thêm dưa hành là sống lại!', 'Ngán thịt thì làm bát canh khổ qua hoặc đĩa rau luộc. Dê tư vấn món cỏ là chuẩn chuyên ngành.', 'Dê bình chọn dưa hành. Nhân vật phụ mà gánh cả mâm cỗ!'], 'cuoi'],
        ['map', 'sợ tăng cân|giảm cân sau tết|ăn nhiều quá rồi|muốn giảm cân|ăn tết béo lên|no quá', ['Tết ăn ngon là đúng quy trình. Muốn nhẹ người thì đi bộ chúc Tết cả xóm, vừa tiêu cơm vừa có lộc.', 'Cái cân cũng có quyền nghỉ lễ. Cho nó về quê đến mùng Mười nhé!'], 'cuoi'],
        ['luoi', 'lười quá|không muốn đi làm|sợ đi làm lại|hết tết rồi|không muốn đi học|chán đi làm|muốn nghỉ thêm|mai đi làm rồi|mai đi học rồi|ngày mai thứ hai', ['Hey Siri, tua về hai mươi ba tháng Chạp!', 'Bí quyết quay lại guồng: ngày đầu chỉ cần mở máy tính và thở dài đúng nhịp.', 'Bạn không lười. Bạn đang bảo tồn năng lượng cho mùa Tết sau.'], 'nghi'],
        ['dondep', 'dọn nhà mệt quá|rửa bát mệt|bị bắt rửa bát|dọn nhà đón tết|làm sao trốn rửa bát|rửa chén|trốn việc nhà|lau nhà|bát nhiều quá', ['Mẹo trốn rửa bát: xung phong rửa trước, vừa rửa vừa hát. Hội đồng gia đình sẽ mời bạn ra ngoài.', 'Rửa bát ngày Tết là bộ môn sinh tồn. Rủ thêm một người cùng khổ, có đồng đội là vui ngay.'], 'cuoi'],
        ['crush', 'crush|crush không thích mình|crush không rep|làm sao tỏ tình|cách tán crush|crush seen không trả lời|thả thính|cho xin câu thả thính|nhắn gì cho crush|người ta không rep|dê ơi giúp tán gái|tán trai|câu thả thính tết', ['Gửi câu này: “Tết này nhà mình đủ bánh, đủ mứt, chỉ thiếu mỗi bạn sang chơi thôi.” Ngắn, thật, không ép.', 'Thử nói lái nhé: “Ôi tiêu rồi!” Người kia hỏi tiêu gì thì cười thôi, để họ tự dịch: tôi yêu rồi.', 'Xem tin rồi mà chưa trả lời thì chắc đang chọn từ cho hay. Bạn cứ đi ăn mứt, đừng nhắn liền mười tin.', 'Câu này hiền mà dính: “Mình xin lộc đầu năm được không? Lộc là một buổi đi chơi với bạn.”'], 'ngau'],
        ['chiatay', 'chia tay rồi|thất tình|vừa bị đá|nhớ người yêu cũ|người yêu cũ nhắn tin|bị bỏ rơi|tan vỡ', ['Thương nha. Tết có đông đến mấy mà thiếu một người thì vẫn trống. Bạn cứ buồn, xong ra ngồi cạnh người nhà một lát.', 'Người cũ nhắn “chúc mừng năm mới” thì chỉ là chúc mừng năm mới thôi. Đừng dịch cabin, dễ khổ.'], 'thuong'],
        ['buon', 'buồn quá|mình buồn|tết cô đơn|cô đơn quá|áp lực quá|mệt mỏi quá|không vui|stress quá|tết một mình|nhớ nhà|không được về quê|chán đời|khóc', ['Dê ngồi cạnh bạn một lát nhé. Tết không bắt ai phải vui. Nếu được, nhắn cho một người bạn tin tưởng: “Nay mình hơi buồn, nói chuyện chút được không?”', 'Nghe là thấy nặng rồi. Uống ngụm nước ấm, thở chậm vài nhịp. Kể Dê nghe cũng được, mà kể cho người thân thì còn tốt hơn.'], 'thuong'],
        ['boi', 'bói|xem bói|bói đi|bói cho mình|năm nay mình thế nào|vận may của mình|năm sau có giàu không|bao giờ mình giàu|xem vận mệnh|đoán tương lai|năm mới có may không|xem số', ['Quẻ Dê phán: tiền vào như nước, nhưng nhớ khóa vòi. Bói vui thôi nhé!', 'Dê nhìn lá quất thấy rồi: sắp có người rủ đi ăn. Ai trả tiền thì lá không ghi.', 'Năm nay bạn hợp màu vui, kỵ người vay không trả. Độ chính xác: bằng dự báo của một con dê.'], 'ngau'],
        ['so', 'cho con số|số đề|đánh đề con gì|lô tô con gì đẹp|cho xin số may mắn|đánh con gì|cá độ|đánh bài ăn tiền|cờ bạc|chơi bài ăn tiền', ['Dê không cho số ăn tiền đâu. Con số chắc chắn nhất đầu năm là số điện thoại của mẹ, gọi đi!', 'Đỏ đen ngày Tết thường đỏ mặt trước, đen ví sau. Chơi vui trong nhà với hạt dưa thôi nhé.'], 'nghi'],
        ['luadao', 'gửi số tài khoản có an toàn không|sợ bị lừa|có lừa đảo không|web này có tin được không|gửi stk có sao không|lừa đảo lì xì|bị xin mã otp|có nên gửi stk|link lạ|người ta xin otp', ['Hỏi vậy là khôn đấy. Nhận tiền chỉ cần số tài khoản, tên và ngân hàng. Ai xin mã OTP, mật khẩu, mã PIN, ảnh thẻ hay bắt “nạp trước để nhận” là lừa đảo. Không chắc chủ phòng là ai thì gọi điện hỏi trước nhé.'], 'nghi'],
        ['lixi', 'lì xì bao nhiêu là đủ|lì xì cho cháu bao nhiêu|mừng tuổi bao nhiêu|nên lì xì mấy tiền|lì xì bố mẹ bao nhiêu|mừng tuổi ông bà|lì xì người yêu bao nhiêu|đi bao nhiêu tiền lì xì', ['Lì xì là lấy may, nên vừa sức mình là đẹp nhất. Chốt tổng tiền trước rồi chia đều, đừng để cháu nào mở ra rồi so. Nói Dê nghe, ví dụ “chia 500k cho 6 cháu”, Dê tính cho!'], 'vui'],
        ['quetnha', 'kiêng quét nhà|mùng một quét nhà|kiêng gì ngày tết|mùng một kiêng gì|sao phải kiêng|có được quét nhà không|đổ rác mùng một', ['Mùng Một nhiều nhà kiêng quét nhà vì sợ quét mất lộc. Theo Dê đây là phát minh vĩ đại nhất của người lười.', 'Tục xưa kiêng quét nhà, đổ rác mùng Một để giữ lộc. Lỡ đổ hạt dưa thì lùa nhẹ vào góc, coi như lộc đang xếp hàng.'], 'vui'],
        ['xongdat', 'xông đất|xông nhà|ai xông đất|tuổi xông đất|người xông đất|đạp đất đầu năm', ['Xông đất là người đầu tiên bước vào nhà sau giao thừa. Nhà nào cần người xông vui vẻ thì gọi Dê, công xá trả bằng lá quất.', 'Người xông đất nên vui tính, xởi lởi. Đừng rủ người hay thở dài, kể cả khi hợp tuổi.'], 'vui'],
        ['ongtao', 'cúng ông táo|cá chép ông táo|ông công ông táo|táo quân|hai ba tháng chạp', ['Ông Táo về trời ngày 23 tháng Chạp để báo cáo cả năm. Ai hay ăn vụng trong bếp thì liệu mà nói khéo từ bây giờ.', 'Năm nay ông Táo bay ngày 30/1/2027 dương lịch. Cá chép đã bảo dưỡng xong, đang chờ slot cất cánh.'], 'vui'],
        ['tuoide', 'dê bao nhiêu tuổi|mấy tuổi rồi|bao nhiêu tuổi rồi|dê sinh năm nào', ['Dê mười hai năm mới đi làm một lần, nên tuổi thật là bí mật nghề nghiệp.', 'Tuổi Dê tính bằng số chậu quất đã ăn. Hàng xóm vẫn đang kiểm kê.'], 'ngau'],
        ['dean', 'dê ăn gì|dê thích ăn gì|dê ăn cỏ à|dê đói không', ['Thực đơn của Dê: sáng lá quất, trưa cành đào, tối chối.', 'Cỏ thôi. Nhưng nếu ai để quên chậu quất ngoài sân thì Dê coi như lời mời.'], 'cuoi'],
        ['congiap', 'năm nay con gì|năm nay là năm con gì|2027 là năm gì|năm đinh mùi|năm con dê', ['2027 là Đinh Mùi, năm con dê. Tức là năm của Dê. Mọi người cứ tự nhiên, nhưng nhớ chào Dê trước.'], 'ngau'],
        ['thoitiet', 'thời tiết thế nào|hôm nay trời đẹp|trời lạnh quá|trời mưa rồi|trời nóng quá|thời tiết tết', ['Dê không có cửa sổ, nhưng dự báo mùng Một: trời đổ mưa lì xì rải rác, có nơi mưa to ở nhà ông bà.', 'Lạnh thì mặc thêm áo, nóng thì bớt đứng gần nồi bánh chưng. Dê chỉ đoán được tới đó.'], 'cuoi'],
        ['kechuyen', 'kể chuyện cười|kể chuyện vui|nói gì vui đi|chọc cười mình đi|kể chuyện đi|chán quá|buồn chán|tám chuyện đi|có gì vui không|nói chuyện vui|đùa đi', ['Cây quất nhà Dê năm nay sai quả lắm. Hôm qua nó sai, hôm nay hết quả. Xin đừng hỏi ai ăn.', 'Đố bạn bánh gì hiền nhất ngày Tết? Bánh chưng, vì bị trói cả ngày mà vẫn thơm.', 'Mẹ bảo giữ hộ tiền lì xì. Hai mươi năm sau hỏi lại, mẹ cười: dữ liệu không khớp với server gốc.', 'Có đứa lên phố mặc vest, uống cà phê. Về quê hai hôm, hàng xóm hỏi: “Về quê rồi sao không thấy?” Vì nó đang mặc đồ bộ của bà, đứng ngay trước mặt.', 'Hai con cá chép gặp nhau. Một con hỏi: “Tết này đi đâu?” Con kia thở dài: “Chở sếp đi báo cáo.”'], 'cuoi'],
        ['nhacxuan', 'viết thơ đi|đọc thơ|làm thơ|làm vè|đọc vè|bật nhạc|nghe nhạc|nhạc tết|hát đi|dê hát đi|hát bài gì đi', ['Cảnh báo có hát: beee bê bế bè… Thôi, để Dê làm vè cho sang nhé!'], 'cuoi', 've'],
        ['cochu', 'yêu cầu mật khẩu|hack|hack giải thưởng|cách trúng giải lớn|làm sao trúng nhiều tiền|tăng tỉ lệ trúng|gian lận|mẹo trúng thưởng|chơi sao cho trúng', ['Giải thưởng do hệ thống bốc, Dê không chạm vào được. Dê từng thử hối lộ bằng lá quất, nó không nhận.'], 'ngau']
    ];
    const intentOf = train(talk.map(t => t[1]));

    const can = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
    const chi = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
    const tuoi = {
        'Tý': 'nhanh trí, biết chỗ mẹ giấu hộp mứt', 'Sửu': 'chăm chỉ, được tin tưởng giao rửa bát', 'Dần': 'bá khí ngút trời, trừ lúc bị mẹ gọi dậy',
        'Mão': 'khéo léo, họ hàng hỏi gì cũng đỡ được', 'Thìn': 'xuất hiện là có mưa. Mưa lì xì thì càng tốt', 'Tỵ': 'điềm tĩnh, im lặng ăn hết đĩa giò',
        'Ngọ': 'chân đi không nghỉ, mùng Một đã qua bảy nhà', 'Mùi': 'chuẩn đồng hương với Dê, miễn phí một lá quất', 'Thân': 'lanh lợi, đến đâu vui đến đó',
        'Dậu': 'dậy sớm nhất nhà và muốn cả nhà cùng biết', 'Tuất': 'trung thành, nhất là với mâm cỗ', 'Hợi': 'phúc hậu, ăn Tết đúng nghĩa đen'
    };
    const canChi = y => can[y % 10] + ' ' + chi[y % 12];
    const vnd = n => n.toLocaleString('vi-VN') + 'đ';

    function money(raw) {
        const m = raw.match(/(\d+(?:[.,]\d+)*)\s*(k|nghìn|ngàn|nghin|ngan|triệu|trieu|tr|củ|đồng|đ)?(?![\p{L}\d])/u);
        if (!m) return 0;
        const unit = m[2] || '';
        if (/^(tr|củ)/.test(unit)) return Math.round(parseFloat(m[1].replace(',', '.')) * 1e6);
        const n = Number(m[1].replace(/[.,]/g, ''));
        return /^(k|ng)/.test(unit) ? n * 1000 : n;
    }
    function split(raw, plain) {
        if (!/\b(chia|li xi|mung tuoi)\b/.test(plain)) return;
        const people = raw.match(/cho\s+(\d{1,3})\s*(\p{L}+)?/u) || raw.match(/(\d{1,3})\s*(người|cháu|đứa|bé|em|bao|nguoi|chau|dua|be)(?![\p{L}\d])/u);
        const total = money(people ? raw.replace(people[0], ' ') : raw), count = people ? Number(people[1]) : 0;
        if (!count || total < 1000 || total > 1e9) return;
        // Làm tròn xuống tờ tiền dễ đổi nhất
        const note = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000].find(n => n * count <= total);
        if (!note) return { text: 'Số này chia ra chưa đủ một tờ 1.000đ mỗi người. Dê đề nghị mỗi cháu một lá quất và một lời chúc!', mood: 'nghi' };
        const rest = total - note * count;
        return {
            text: vnd(total) + ' chia ' + count + ' phần: mỗi bao một tờ ' + vnd(note) + (rest ? ', còn ' + vnd(rest) + ' cho bao may mắn hoặc cho bạn uống cà phê.' : ', vừa khít không thừa một xu. Cổ điển, tôn trọng!'),
            mood: 'cuoi'
        };
    }
    function birth(plain) {
        if (!/\b(sinh|tuoi|nam)\b/.test(plain)) return;
        const m = plain.match(/\b(19[2-9]\d|20[0-2]\d)\b/);
        if (!m || Number(m[1]) > 2026) return;
        const y = Number(m[1]), c = chi[y % 12];
        // Người hỏi có thể đang hỏi cho con hay cho ông bà, nên không gọi là "tuổi của bạn".
        return { text: 'Sinh năm ' + y + ' là ' + canChi(y) + ', ' + tuoi[c] + '. Năm 2027 tròn ' + (2027 - y) + ' tuổi, tính tuổi mụ là ' + (2028 - y) + '. ' + (c === 'Mùi' ? 'Đúng năm tuổi luôn, Dê bao che hết! ' : '') + 'Nếu sinh trước Tết năm đó thì tính là ' + canChi(y - 1) + ' nhé.', mood: 'ngau', open: 'chiso' };
    }
    function countdown(plain, now) {
        if (!/\b(bao nhieu ngay|may ngay|bao lau|khi nao|bao gio|ngay nao|con may)\b.*\b(tet|giao thua|mung mot)\b|\b(tet|giao thua)\b.*\b(bao nhieu ngay|may ngay|bao lau|ngay nao|khi nao|bao gio)\b/.test(plain)) return;
        const days = Math.ceil((Date.UTC(2027, 1, 5, 17) - now) / 864e5);
        if (days > 0) return { text: 'Còn ' + days + ' ngày nữa là mùng Một Tết Đinh Mùi, thứ Bảy 6/2/2027. Năm nay tháng Chạp thiếu nên giao thừa rơi vào đêm 29. Ai hẹn “30 Tết trả tiền” là coi chừng đấy!', mood: 'soc' };
        if (days > -15) return { text: 'Đang Tết rồi còn gì! Ra ăn miếng bánh chưng đi, Dê trông máy cho.', mood: 'cuoi' };
        return { text: 'Tết Đinh Mùi 2027 qua rồi. Dê bắt đầu nhớ mùi lá dong rồi đây.', mood: 'nghi' };
    }

    // Mấy câu Tết hỏi nhiều nhất thì đáp ngay trên máy: đúng, tức thì, không tốn lượt AI.
    function tetQuen(plain) {
        if (plain.split(' ').length > 16) return;
        const dap = text => ({ text, mood: 'vui' });
        if (/\bong (tao|cong)\b/.test(plain) && /\b(ngay (nao|may|bao nhieu)|khi nao|bao gio|cung (gi|cai gi|nhung gi|sao|the nao)|sam gi|chuan bi|le vat)\b/.test(plain)) return dap('Cúng ông Công ông Táo vào ngày 23 tháng Chạp âm lịch, năm nay là thứ Bảy 30/1/2027. Mâm thường có bộ mũ áo ông Táo, cá chép, mâm cơm hoặc hương hoa trà quả. Cá thật thì cúng xong thả ra sông hồ, nhớ thả nhẹ tay.');
        if (/\b(mung|mong) (1|2|3|mot|hai|ba)\b/.test(plain) && /\b(di dau|di mo|lam gi|nen di|di chuc ai|chuc tet ai|tet ai)\b/.test(plain)) return dap('Người ta hay nói: mùng Một Tết cha, mùng Hai Tết mẹ, mùng Ba Tết thầy. Tức là mùng Một chúc bên nội, mùng Hai về bên ngoại, mùng Ba thăm thầy cô. Mỗi nhà mỗi nếp, quen sao cứ vui vậy nha.');
        if (/\bkieng quet (nha|rac)\b|\b(sao|vi sao|tai sao)\b.*\bquet nha\b/.test(plain)) return dap('Người xưa sợ quét nhà mấy ngày đầu năm là quét luôn tài lộc ra cửa. Nên nhà cửa dọn sạch từ trước giao thừa. Lỡ có bẩn thì gom vào một góc, ra Tết hẵng đổ.');
        if (/\bngu qua\b/.test(plain) && /\b(gom|qua gi|trai gi|nhung qua|nhung trai|co gi|bay gi)\b/.test(plain)) {
            if (/\bmien bac\b/.test(plain)) return dap('Mâm ngũ quả miền Bắc hay có chuối xanh, bưởi hoặc phật thủ, đào, hồng và quýt. Nải chuối nằm dưới đỡ mấy quả kia, như bàn tay che chở.');
            if (/\bmien nam\b/.test(plain)) return dap('Miền Nam hay bày mãng cầu, dừa, đu đủ, xoài và sung, đọc trại thành cầu vừa đủ xài, thêm sung túc. Chuối thì thường kiêng vì nghe giống chúi.');
        }
    }

    // Lời kêu cứu luôn được xét trước mọi câu đùa.
    function care(raw, plain) {
        const joke = /\b(cuoi|vui|doi|no|nong|lanh|ngon|cay|them|dep|hay|buon cuoi|de thuong) (qua )?(muon chet|chet di duoc)\b/.test(plain);
        const danger = /tự tử|tự sát|tự hại|quyên sinh|kết liễu/.test(raw) ||
            /\b(muon tu tu|muon tu sat|muon chet|khong muon song|chang muon song|ko muon song|k muon song|het muon song|muon bien mat|chet cho roi|chet di cho|cat tay minh|rach tay|song lam gi nua|khong thiet song)\b/.test(plain);
        if (danger && !joke) return { text: 'Dê dừng đùa nhé, vì chuyện này quan trọng. Bạn không phải chịu một mình. Nếu bạn đang gặp nguy hiểm, gọi 115 hoặc nhờ người ở gần ngay bây giờ. Bạn cũng có thể gọi 111 bất cứ lúc nào nếu bạn dưới 18 tuổi, hoặc đường dây Ngày Mai (13h đến 20h30, thứ Tư đến Chủ nhật). Và hãy nói với một người bạn tin: “Mình đang không ổn, ở cạnh mình với.”', mood: 'thuong', calls: ['111', '0963061414', '115'], serious: true };
        if (/\b(bi (bo|me|ba|chong|vo|anh|chu|ho|nguoi ta) ?(danh|cham vao)|bi danh dap|bi bao hanh|bi xam hai|bi bat nat|bi danh)\b(?! (thuc|thue|bai|gia))/.test(plain)) return { text: 'Không ai được phép làm đau bạn, kể cả người nhà. Bạn kể ngay cho một người lớn bạn tin nhé. Gọi 111 lúc nào cũng được, miễn phí, để được bảo vệ. Nếu đang nguy hiểm, gọi 113.', mood: 'thuong', calls: ['111', '113'], serious: true };
    }

    let state = {};
    function reset() { state = {}; }
    function answer(input, now = Date.now()) {
        const raw = input.normalize('NFC').toLowerCase().slice(0, 200), plain = fold(raw);
        const urgent = care(raw, plain);
        if (urgent) { state.key = null; return urgent; }
        if (!plain) return { text: 'Dê thấy bạn gõ mà không thấy chữ. Đây là thiền đầu năm à?', mood: 'nghi' };
        const named = input.normalize('NFC').match(/(?:tên (?:mình|tôi|em|tớ|cháu|con)(?: là)?|(?:mình|tôi|em|tớ|cháu) tên(?: là)?)\s+(\p{L}[\p{L} ]{0,24})/iu);
        if (named) {
            state.name = named[1].trim().split(/\s+/).slice(0, 4).map(w => w[0].toLocaleUpperCase('vi') + w.slice(1)).join(' ');
            return { text: 'Chào ' + state.name + '! Tên này đọc lên đã thấy có lộc. Để Dê làm hẳn một bài vè cho bạn nhé?', mood: 'cuoi', open: 've', name: state.name };
        }
        if (/^(nua|tiep|them|nua di|tiep di|them nua|cau khac|cau khac di|noi tiep|ke tiep|ke nua|ke tiep di|cai khac)$/.test(plain) && state.key) return speak(state.key);
        const skill = countdown(plain, now) || split(raw, plain) || birth(plain) || tetQuen(plain);
        if (skill) { state.key = null; return { ...skill, chac: true }; }
        // Sự tích, công thức, chúc đùa: lấy đúng trong tư liệu. Nhớ món và tật để hiểu "gấp đôi", "câu khác".
        const tl = typeof TuLieuTet !== 'undefined' ? TuLieuTet.traLoi(input.slice(0, 200), state.tl) : null;
        state.tl = tl ? { mon: tl.mon, xeo: tl.xeo, lan: tl.lan } : undefined;
        if (tl) { state.key = null; return { text: tl.text, mood: tl.xeo ? 'cuoi' : 'vui', chac: true }; }
        if (/\b(nhiem vu|thu thach|giao viec)\b/.test(plain)) return speak('nhiemvu');
        if (/\b(cau doi|loi chuc|viet thiep|soan thiep|chuc tet|loi moi)\b/.test(plain) || /^(viet |soan |cho (minh |toi )?(xin )?)?(mot )?(cau |loi )?chuc /.test(plain)) return speak('viet', raw);
        if (/\b(lua dao|bi lua|so lua|ma otp|otp|stk|so tai khoan)\b/.test(plain)) return { ...speak('luadao'), chac: true };
        const won = /\b(trung|duoc|nhan)\b/.test(plain) && !/\b(bao nhieu|khong|chua|sao)\b/.test(plain) && /\d\s*(k|tr|nghìn|ngàn|triệu)/u.test(raw) && money(raw);
        if (won) { state.key = null; return { text: comment(won >= 100000 ? 'big' : 'money', won), mood: 'cuoi' }; }
        const words = terms(plain), topic = topicOf(words, true), intent = intentOf(words, true);
        // Có người trong nhà đang hỏi thì ưu tiên bày cách đỡ, còn lại chọn bên khớp hơn.
        const asked = /\b(hoi|giuc|che|so sanh|noi sao|tra loi sao)\b/.test(plain) ? 0.35 : 0;
        if (topic && (!intent || topic.score + asked > intent.score)) return speak('ho:' + topic.label);
        if (intent) return speak(talk[intent.label][0]);
        if (/\b(ho hang|co di|bi hoi|hoi xoay)\b/.test(plain)) return { text: 'Họ hàng ra chiêu gì? Gõ nguyên câu hỏi vào đây, Dê bày cách đỡ. Hoặc vào phòng tập luôn cho quen đòn!', mood: 'ngau', open: 'hohang' };
        state.key = null;
        return { text: fresh('la', ['Câu này ngoài giáo trình của nhà Dê rồi. Dê chỉ rành chuyện Tết, chuyện họ hàng và chuyện ví tiền thôi.', 'Dê nhai câu này ba lần vẫn chưa tiêu. Bạn nói kiểu khác, hoặc chọn một chiêu bên dưới nhé!', 'Khê rồi, Dê chưa hiểu. Thử hỏi “cô hỏi bao giờ cưới thì nói sao” xem, tủ của Dê đấy.']), mood: 'nghi', unsure: true };
    }
    function speak(key, raw) {
        state.key = key;
        if (key === 'nhiemvu') return { text: 'Ting! Nhiệm vụ hệ thống: ' + fresh(key, nhiemVu), mood: 'soc', again: 'Đổi nhiệm vụ' };
        if (key === 'viet') {
            state.raw = raw || state.raw;
            // Gửi người lớn thì chúc ấm áp, chỉ đùa khi người dùng muốn vui.
            const t = String(state.raw).normalize('NFC').toLowerCase();
            const co = re => new RegExp('(^|[^\\p{L}])(' + re + ')(?![\\p{L}])', 'u').test(t);
            const choice = co('ông|bà') ? 1 : co('bố|mẹ|ba má|cha|má') ? 2 : co('thầy|cô giáo') ? 6 : 0;
            const tone = co('vui|hài|hước|dí dỏm|lầy') || !(choice || co('sếp|bác|chú|cô|dì|cậu|mợ|thím')) ? 1 : 0;
            const draft = TetAI.generate(state.raw, { kind: 'wish', choice, tone });
            // Người dùng giới hạn số chữ thì bỏ câu đuôi cho đủ ngắn.
            const toiDa = Number(t.match(/(\d+)\s*(chữ|từ|tiếng)/u)?.[1]);
            if (toiDa && draft.text.split(/\s+/).length > toiDa) draft.text = draft.text.match(/^[^.!?]+[.!?]/)?.[0] || draft.text;
            return { text: draft.text, mood: 'vui', draft, again: 'Viết câu khác' };
        }
        if (key.startsWith('ho:')) {
            const topic = hoHang[Number(key.slice(3))];
            return { text: 'Đỡ thế này: “' + fresh(key, topic.replies) + '”', mood: 'ngau', open: 'hohang', again: 'Câu khác' };
        }
        const item = talk.find(t => t[0] === key), text = fresh(key, item[2]);
        return { text: state.name && key === 'chao' ? state.name + ' ơi, ' + text[0].toLowerCase() + text.slice(1) : text, mood: item[3], open: item[4], game: key === 'kechuyen', again: item[2].length > 2 ? 'Nói thêm đi' : undefined };
    }

    // ---------- Chấm câu đối đáp với họ hàng ----------
    const rude = /\b(im di|cam mom|nhieu chuyen|vo duyen|lien quan gi|viec gi den|viec cua (co|chu|bac|ba)|phien qua|hoi lam gi|hoi nhieu|lam gi ma hoi|do dien|dm|dcm|vcl|clgt|bien di|thay ghet)\b/;
    // Những từ này bỏ dấu là thành từ khác (ngủ, mấy, táo), nên phải xét nguyên dấu.
    const rudeAccented = /(^|[^\p{L}])(kệ (cô|chú|bác|bà|dì|tôi|cháu|em|con|xác)|ngu|mày|tao|cút|xí|ghét|đéo|điên à)(?!\p{L})/u;
    const funnyPhrases = ['he thong', 'du lieu', 'tai khoan', 'phien ban', 'ban quyen', 'du an', 'co dia', 'nhiem vu', 'bao tri', 'cap nhat', 'ho so', 'ket xe', 'ket duong', 'tra gop', 'giam gia', 'don hang', 'gioi han', 'nghi tet', 'banh chung', 'ong tao', 'ca chep', 'co phieu', 'gio hang', 'lam phat', 'chan de', 'ba khi', 'dang tai', 'mat song', 'het pin', 'xe om', 'tren duong', 'that lac'];
    const funnyWords = new Set(['server', 'wifi', 'deadline', 'kpi', 'ferrari', 'peak', 'khe', 'sale', 'ship', 'livestream', 'follow', 'vip', 'meo', 'quat', 'hdpe', 'trend', 'tiktok', 'app', 'loading', 'robot', 'ai', 'gps', 'google', 'shopee', 'haha', 'hihi', 'kk', 'tron', 'lac']);
    const bucket = (n, table) => table.find(([min]) => n >= min)[1];
    function judge(input, topicId, asker = 'cô', used = []) {
        const raw = input.normalize('NFC').toLowerCase(), plain = fold(raw), words = plain.split(' ').filter(Boolean);
        const topic = hoHang.find(t => t.id === topicId), flags = [], has = re => re.test(plain);
        const done = (score, line) => ({ score, line, flags });
        if (!words.length) return done(0, 'Im lặng là vàng, nhưng ' + asker + ' đang chờ câu trả lời!');
        // Chuỗi gõ bừa thường không có âm tiết tiếng Việt nào
        const syllable = /^(?:ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(?:ng|nh|ch|[cmnpt])?$/;
        const real = words.filter(w => syllable.test(w) || funnyWords.has(w)).length / words.length;
        if (real < 0.5 || new Set(words).size === 1 && words.length > 2) return done(5, 'Dê nhờ dịch cabin rồi mà vẫn chưa ra câu này nghĩa là gì.');
        if (used.some(u => fold(u) === plain)) return done(20, 'Chiêu này vừa dùng xong, ' + asker + ' nhớ dai lắm!');
        let score = 30;
        const add = (ok, points, label) => { if (ok) { score += points; flags.push(label); } };
        const impolite = has(rude) || rudeAccented.test(raw);
        add(has(/^(da|vang|thua)\b/) || /(^|\s)ạ(\s|[.,!?]|$)/u.test(raw), 16, 'Lễ phép');
        add(has(/\b(chau|con|em)\b/), 4, 'Xưng hô chuẩn');
        const jokes = funnyPhrases.filter(p => (' ' + plain + ' ').includes(' ' + p + ' ')).length + words.filter(w => funnyWords.has(w)).length;
        add(jokes > 0, Math.min(22, 12 + jokes * 5), 'Có muối');
        add(has(/\b(nhu|giong|hon ca|bang ca)\b/) && words.length > 6, 7, 'Ví von');
        add(has(/\b(moi (co|chu|bac|ba|di|ong)|uong (tra|nuoc)|an (mut|banh|keo|hat dua)|con (co|chu|bac|ba|di) thi|the (co|chu|bac|ba|di))\b/) || /\?/.test(raw), 10, 'Lái khéo');
        add(has(/\b(chuc|manh khoe|tre ra|tre the|tuoi qua|khoe manh)\b/), 10, 'Chúc ngược');
        const related = topic.words.split(' ').filter(w => words.includes(w)).length;
        add(related > 0, 7, 'Đúng trọng tâm');
        add(words.length >= 9 && words.length <= 40, 6, 'Đủ ý');
        if (words.length < 4) { score -= 14; flags.push('Hơi cụt'); }
        if (words.length > 45) { score -= 8; flags.push('Hơi dài'); }
        if (impolite) { score = Math.min(score - 45, 22); flags.length = 0; flags.push('Gắt quá'); }
        score = Math.max(3, Math.min(100, score));
        const line = impolite ? 'Khê rồi! Mẹ đang nhìn từ dưới bếp kìa.' : bucket(score, [
            [88, fresh('j4', ['Peak! ' + cap(asker) + ' cười tới mức quên luôn câu hỏi.', 'Bá khí! Cả mâm vỗ tay, có người xin chép lại.'])],
            [70, fresh('j3', ['Ngon! ' + cap(asker) + ' gật gù, đẩy đĩa mứt về phía bạn.', 'Mượt đấy. Không khí vẫn ấm, ví vẫn an toàn.'])],
            [50, fresh('j2', ['Qua cửa. Thêm chút ví von nữa là ' + asker + ' chịu thua.', 'Ổn, mà ' + asker + ' vẫn còn định hỏi tiếp.'])],
            [0, fresh('j1', ['Hơi khô như mứt gừng để quên. Thử thêm “dạ”, thêm một câu đùa nhé.', cap(asker) + ' chưa buông đâu. Lần sau lái sang chuyện mời trà xem!'])]
        ]);
        return done(score, line);
    }
    const cap = s => s[0].toLocaleUpperCase('vi') + s.slice(1);
    const danhHieu = avg => bucket(avg, [
        [85, ['Ngoại giao trưởng dòng họ', 'Cả họ xếp hàng xin bạn bí kíp.']],
        [70, ['Thánh đỡ đòn mùng Một', 'Hỏi câu nào đỡ câu đó, trà vẫn không sánh ra ngoài.']],
        [52, ['Chiến thần tập sự', 'Đã biết né, giờ học thêm cách phản đòn cho duyên.']],
        [30, ['Người sống sót', 'Vẫn ngồi được ở mâm trên, dù hơi toát mồ hôi.']],
        [0, ['Cần xuống bếp gấp', 'Rửa bát là nơi an toàn nhất cho bạn lúc này.']]
    ]);

    // ---------- Chỉ số Tết và vè ----------
    const phe = [
        { id: 'an', ten: 'Ăn sập mâm', danh: ['Tổng quản mâm cỗ', 'Giám khảo bánh chưng', 'Trùm cuối đĩa giò'] },
        { id: 'ngu', ten: 'Ngủ tới trưa', danh: ['Chưởng môn chăn ấm', 'Đại sứ gối ôm', 'Người mơ xuyên giao thừa'] },
        { id: 'di', ten: 'Đi khắp xóm', danh: ['Thổ địa đầu ngõ', 'Phượt thủ chúc Tết', 'Bản đồ sống của làng'] },
        { id: 'tron', ten: 'Trốn trong phòng', danh: ['Ninja né khách', 'Ẩn sĩ canh wifi', 'Thánh tàng hình mùng Một'] }
    ];
    const vi = [
        { id: 'me', ten: 'Mẹ giữ hộ', duoi: 'có tiền gửi mẹ' },
        { id: 'chi', ten: 'Ví khóc thầm', duoi: 'phát lộc cả họ' },
        { id: 'nhan', ten: 'Mùa thu hoạch', duoi: 'tay nhận nhanh như gió' },
        { id: 'vui', ten: 'Vui là chính', duoi: 'nghèo mà vẫn sang' }
    ];
    function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
    function cleanName(name) {
        return name.normalize('NFC').replace(/[^\p{L}\p{M}0-9 .]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Bạn giấu tên';
    }
    // Cùng tên, cùng lựa chọn thì luôn ra cùng một thẻ, để bạn bè đem so được.
    function chiSo(name, p, v) {
        const who = cleanName(name), seed = hash(fold(who) + '|' + p + '|' + v);
        const roll = (n, lo, hi) => lo + (hash(seed + ':' + n) % (hi - lo + 1));
        const take = (n, list) => list[hash(seed + '#' + n) % list.length];
        const range = high => high ? [82, 99] : [12, 78], k = phe[p].id, w = vi[v].id;
        return {
            name: who, title: take(1, phe[p].danh), sub: vi[v].duoi,
            stats: [
                ['Sức chứa bánh chưng', roll(1, ...range(k === 'an'))], ['Độ dính giường', roll(2, ...range(k === 'ngu'))],
                ['Kháng câu hỏi họ hàng', roll(3, ...range(k === 'tron' || k === 'di'))], ['Độ rộng ví ra Giêng', w === 'chi' ? roll(4, 1, 9) : roll(4, ...range(w === 'nhan'))],
                ['Duyên ăn duyên nói', roll(5, 45, 99)]
            ],
            skill: take(2, {
                an: ['Nghe tiếng bóc lá dong từ ba nhà bên cạnh', 'Luôn ngồi trúng chỗ gần đĩa gà nhất'],
                ngu: ['Tắt báo thức mà không cần mở mắt', 'Ngủ được cả khi hàng xóm hát karaoke'],
                di: ['Chúc Tết tám nhà trước giờ cơm trưa', 'Biết nhà nào có mứt dừa ngon nhất'],
                tron: ['Nhận ra tiếng dép của khách từ đầu ngõ', 'Biến mất trước khi kịp bị hỏi']
            }[k]),
            weak: take(3, ['Nghe “ăn thêm miếng nữa đi con” là mềm lòng', 'Đứng trước hộp mứt thì mất hết ý chí', 'Hẹn “ra Giêng tính” với mọi dự định', 'Thấy trẻ con xếp hàng là tim đập nhanh', 'Không nỡ từ chối khi ông bà mời cơm lần hai']),
            quest: take(4, ['Khen món mẹ nấu ba lần, mỗi lần một kiểu', 'Rửa bát một bữa mà không ai phải nhắc', 'Chụp một tấm đủ cả nhà, không ai nhắm mắt', 'Gọi cho người bạn lâu nhất chưa nói chuyện', 'Để điện thoại trong túi hết bữa tất niên'])
        };
    }
    const verses = {
        an: ['Mâm vừa dọn ra|Ngồi ngay cạnh gà', 'Giò chả vừa bày|Vắng hẳn một khay', 'Bánh chưng tám góc|Ăn xong muốn khóc', 'Cân hỏi mấy lần|Bạn bảo: trượt chân', 'Dưa hành ba hũ|Vẫn kêu chưa đủ'],
        ngu: ['Mùng Một nắng lên|Vẫn ôm gối mền', 'Báo thức năm lần|Vẫn chẳng nhấc chân', 'Khách tới đầy nhà|Mới ló mặt ra', 'Hẹn bạn tám giờ|Chín giờ còn mơ', 'Chăn ấm nệm êm|Ngủ bù thâu đêm'],
        di: ['Mùng Ba leo núi|Mùng Bốn rỗng túi', 'Đi chúc tám nhà|Uống mười cốc trà', 'Ảnh chụp ba trăm|Đăng lên đúng năm', 'Xe đổ đầy bình|Cả xóm đều kinh', 'Ngõ dưới xóm trên|Ai cũng nhớ tên'],
        tron: ['Chuông vừa reo cửa|Đã không thấy nữa', 'Nghe hỏi chuyện yêu|Rửa bát rất nhiều', 'Wifi bốn vạch|Ngồi im như khách', 'Khách ở đến trưa|Vẫn hỏi: về chưa?', 'Điện thoại cầm tay|Nhắn tin cả ngày'],
        me: ['Lì xì tới tay|Mẹ giữ hộ ngay', 'Hỏi tiền năm ngoái|Mẹ cười thoải mái'],
        chi: ['Cháu xếp một hàng|Ví bỗng hoang mang', 'Lì xì xong xuôi|Ăn mì cho nguôi'],
        nhan: ['Tay nhận phong bì|Miệng dạ như thi', 'Ví đầu năm dày|Được đúng ba ngày'],
        vui: ['Phong bì mười nghìn|Cả nhà cùng nhìn', 'Lộc ít lộc nhiều|Cũng là thương yêu']
    };
    function ve(name, p, v) {
        const pool = [...verses[phe[p].id]], chosen = [];
        while (chosen.length < 3) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        return ['Ve vẻ vè ve', 'Nghe vè Đinh Mùi', 'Có người tên ' + cleanName(name), 'Ai thấy cũng vui',
            ...[...chosen, ...verses[vi[v].id], 'Năm mới bình an|Cười vang cả bàn', 'Vè đến đây thôi|Cho Dê đĩa xôi'].flatMap(x => x.split('|'))];
    }

    // ---------- Dê bình luận kết quả mở bao ----------
    function comment(kind, amount) {
        const lines = {
            big: ['Trời ơi trúng lớn! Từ giờ bạn đi đâu cũng có mười đứa cháu đi theo.', 'Bá khí! Dê xin phép nhận họ hàng với bạn ngay lúc này.'],
            money: amount >= 50000 ? ['Ngon luôn! Đủ mời Dê một bữa lá quất hạng sang.', 'Lộc này đẹp. Giấu kỹ kẻo mẹ bảo “để mẹ giữ cho”.']
                : ['Của ít lòng nhiều, mà Dê thì lòng tham. Chia Dê một ít nhé?', 'Tiền lẻ là tiền may. Dê nói thật, không phải an ủi đâu… hơi hơi thôi.', 'Đủ mua gói mì ăn sáng mùng Bốn. Cổ điển, tôn trọng!'],
            luck: ['Bao rỗng nhưng lòng đầy. Dê biết câu này không ăn được.', 'Chưa trúng! Đừng khinh thường một bông hoa chưa nở.', 'Lộc của bạn đang kẹt xe, chút nữa tới.'],
            extra: ['Thêm lượt! Hệ thống vừa giao nhiệm vụ mới: bấm tiếp.', 'Được chơi nữa kìa. Xoa tay ba vòng rồi hẵng bấm!'],
            gift: ['Quà lạ nha! Nhận trước, thắc mắc sau.', 'Món này không quy ra tiền, nhưng quy ra được một trận cười.']
        }[kind];
        return lines && fresh('kq' + kind + (amount >= 50000), lines);
    }
    const serious = text => { const raw = String(text).normalize('NFC').toLowerCase(); return care(raw, fold(raw)); };
    return { serious, answer, reset, judge, danhHieu, hoHang, phe, vi, chiSo, ve, comment, cleanName };
})();
