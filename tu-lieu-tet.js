// Tư liệu của Dê: sự tích Tết, công thức món Tết có định lượng, lời chúc đùa.
// Trang dùng để đáp ngay trên máy (đúng, tức thì, không tốn lượt AI); máy chủ AI chép đúng đoạn đang được nhắc vào lời dặn.
// Sự tích và định lượng lấy theo nguồn, sửa thì đối chiếu lại:
//   cây nêu: Nguyễn Đổng Chi, Kho tàng truyện cổ tích Việt Nam (bản chép ở voh.com.vn/song-dep/cay-neu-463986.html)
//   Táo quân: baoquocte.vn "Sự tích ông Công ông Táo gắn liền huyền tích hai ông một bà"
//   bánh chưng: Lĩnh Nam chích quái, truyện bánh chưng. Dưa hấu: Lĩnh Nam chích quái, truyện Mai An Tiêm. Lì xì: truyện dân gian gốc Trung Hoa.
//   định lượng: vnexpress.net, dienmayxanh.com, hoatieu.vn, hellobacsi.com (bài công thức từng món), tinhthuc.com.vn (bánh chưng chay)
const TuLieuTet = (() => {
    const fold = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ').trim();

    const TICH = {
        neu: {
            ten: /\b(cay neu|dung neu|ha neu)\b/,
            ngan: 'Quỷ chiếm đất, Phật xin một khoảnh bằng bóng áo cà sa, rồi cho bóng áo phủ khắp nơi. Quỷ phải ra biển, chỉ xin về vài ngày Tết. Nên người ta dựng nêu để quỷ biết đất này đã có chủ.',
            chu: 'Ngày xưa Quỷ chiếm hết đất, người phải làm thuê và nộp gần hết lúa. Phật bày cho người: Quỷ đòi ngọn thì trồng khoai, đòi gốc thì trồng lúa, đòi cả gốc lẫn ngọn thì trồng ngô. Quỷ thua, đòi lại ruộng. Phật xin mua một khoảnh đất bằng bóng chiếc áo cà sa treo trên ngọn tre. Quỷ gật đầu, Phật cho bóng áo phủ khắp nơi, Quỷ phải chạy ra biển Đông. Quỷ đánh lại, nhưng sợ lá dứa, tỏi, vôi bột nên lại thua. Quỷ xin mỗi năm vài ngày về thăm mộ tổ tiên. Vì thế Tết đến người ta dựng cây nêu, treo khánh đất, buộc lá dứa, rắc vôi bột để Quỷ không bén mảng. Nêu thường dựng ngày 23 tháng Chạp, hạ mùng 7 tháng Giêng.'
        },
        tao: {
            ten: /\b(ong tao|ong cong|tao quan)\b/,
            ngan: 'Trọng Cao, Thị Nhi và Phạm Lang vì nghĩa tình mà cùng bỏ mình trong lửa. Trời thương, phong cả ba làm Táo quân, hai ông một bà. Ngày 23 tháng Chạp, các vị cưỡi cá chép về trời kể chuyện nhà.',
            chu: 'Xưa có vợ chồng Trọng Cao và Thị Nhi nghèo, lâu không có con. Một lần cãi nhau to, Thị Nhi bỏ đi, rồi lấy Phạm Lang. Trọng Cao hối hận đi tìm vợ, hết tiền phải ăn xin, tình cờ tới đúng nhà nàng. Hai người nhận ra nhau. Phạm Lang về, Thị Nhi giấu Trọng Cao trong đống rơm. Phạm Lang đốt rơm lấy tro bón ruộng, Trọng Cao không dám chui ra. Thị Nhi thương quá lao vào lửa, Phạm Lang cũng lao theo vợ. Ngọc Hoàng thấy ba người có tình có nghĩa, phong làm Táo quân. Phạm Lang coi bếp, Trọng Cao coi nhà, Thị Nhi coi chợ búa. Từ đó nhà bếp có hai ông một bà, ngày 23 tháng Chạp cưỡi cá chép về trời.'
        },
        chung: {
            ten: /\b(banh chung|banh giay|banh day|lang lieu)\b/,
            ngan: 'Lang Liêu nghèo được thần mách lấy gạo làm bánh chưng vuông tượng đất, bánh giầy tròn tượng trời. Vua Hùng ưng ý, truyền ngôi cho chàng.',
            chu: 'Vua Hùng thứ sáu muốn truyền ngôi, bảo các con dâng lễ vật cúng tổ tiên sao cho ý nghĩa nhất. Các hoàng tử đua nhau tìm sơn hào hải vị. Riêng Lang Liêu mồ côi mẹ, nhà chỉ có lúa gạo. Đêm nọ thần báo mộng: trong trời đất, không gì quý bằng hạt gạo. Chàng lấy nếp, đậu, thịt gói bánh vuông tượng trưng cho đất, gọi là bánh chưng. Lại giã xôi làm bánh tròn tượng trưng cho trời, gọi là bánh giầy. Lá bọc ngoài, nhân ở trong, như cha mẹ đùm bọc con. Vua nếm thử, nghe chuyện thì ưng lắm, truyền ngôi cho Lang Liêu. Từ đó Tết nhà nào cũng có bánh chưng.'
        },
        lixi: {
            ten: /\b(li xi|lixi|mung tuoi)\b/, chat: /\b(su tich|nguon goc|goc tich|tu dau|tuc li xi|tuc mung tuoi|y nghia)\b/,
            nghia: 'Mừng tuổi là mừng người ta thêm một tuổi, gửi kèm lời chúc mạnh khoẻ, may mắn. Cái quý là lời chúc và phong bao đỏ lấy hên, không phải số tiền bên trong. Chuyện xưa còn kể đồng tiền gói giấy đỏ đã dọa con yêu chuyên quấy trẻ đêm giao thừa bỏ chạy.',
            ngan: 'Dân gian kể đồng tiền gói giấy đỏ đặt bên gối đã dọa con yêu chuyên quấy trẻ đêm giao thừa bỏ chạy. Từ đó có tục lì xì lấy may.',
            chu: 'Chuyện kể dân gian, gốc từ Trung Hoa: có con yêu tên Tuy, đêm giao thừa hay xoa đầu trẻ đang ngủ, làm trẻ giật mình phát sốt. Một đôi vợ chồng được tám vị tiên giúp, tiên hoá thành tám đồng tiền. Cha mẹ gói tiền vào giấy đỏ, đặt bên gối con. Nửa đêm yêu tới, đồng tiền loé sáng, nó hoảng sợ bỏ chạy. Chuyện lan ra, Tết đến người lớn gói tiền vào bao đỏ mừng tuổi trẻ nhỏ, cầu bình an, mau lớn.'
        },
        duahau: {
            ten: /\b(dua hau|mai an tiem)\b/, chat: /\b(su tich|truyen|chuyen|mai an tiem|nguon goc|ke)\b/,
            ngan: 'Mai An Tiêm bị đày ra đảo hoang, nhờ hạt giống chim tha tới mà trồng được dưa hấu. Vua biết chuyện, đón cả nhà về.',
            chu: 'Mai An Tiêm là con nuôi Vua Hùng. Chàng nói của cải do tay mình làm ra mới quý, vua giận, đày cả nhà ra đảo hoang. Một hôm, chim thả xuống mấy hạt lạ. An Tiêm đem trồng, được quả vỏ xanh ruột đỏ, ăn ngọt mát, đó là dưa hấu. Chàng khắc tên lên quả, thả xuống biển. Thuyền buôn vớt được, tìm tới đổi lương thực. Vua hay tin, hiểu ra mình đã trách oan, cho đón cả nhà về. Tết bổ dưa ruột đỏ là cầu may cả năm.'
        }
    };

    // so: lượng cho đúng `nen` người (hoặc cái). Đổi số người thì nhân lên.
    const NAU = {
        chungchay: {
            ten: /\b(banh chung chay)\b/, mon: 'Bánh chưng chay', nen: 10, theo: 'cái',
            so: [[2, 'kg', 'gạo nếp'], [800, 'g', 'đậu xanh đã cà vỏ'], [80, 'g', 'nấm hương khô'], [50, 'g', 'mộc nhĩ khô'], [3, '', 'thìa canh dầu ăn'], [60, '', 'lá dong']], them: 'lạt, hành khô, nước tương, muối, tiêu, đường',
            cach: 'Nếp và đậu ngâm rồi để ráo, đậu đồ chín. Nấm hương, mộc nhĩ ngâm nở, thái nhỏ, phi hành rồi xào với nước tương và tiêu cho dậy mùi. Xếp lá, đổ nếp, đậu, nhân nấm, đậu, nếp rồi gói chặt, buộc lạt. Luộc 8 tới 10 tiếng, cạn thì châm nước sôi. Vớt ra rửa lá, ép cho ráo.',
            meo: 'Không có mỡ nên nhớ trộn dầu ăn vào đậu cho nhân béo. Ép vài tiếng rồi cất tủ lạnh thì ăn được chừng một tuần.'
        },
        nemran: {
            ten: /\b(nem ran|cha gio)\b/, mon: 'Nem rán', nen: 6, theo: 'người',
            so: [[600, 'g', 'thịt nạc vai xay'], [200, 'g', 'tôm nõn'], [5, 'g', 'mộc nhĩ khô'], [3, 'g', 'nấm hương khô'], [1, '', 'nắm miến'], [1, '', 'củ hành tây'], [1, '', 'củ cà rốt nhỏ'], [2, '', 'quả trứng']], them: 'bánh đa nem, hành lá, rau mùi, dầu ăn, nước mắm, tiêu',
            cach: 'Mộc nhĩ, nấm, miến ngâm nở rồi cắt nhỏ, rau củ vắt thật ráo. Trộn thịt với tôm, rau củ, gia vị, sắp gói mới cho trứng. Gói vừa tay. Rán lần một lửa vừa cho chín gần tới, để nguội. Sắp ăn thì rán lại cho vàng giòn.',
            meo: 'Nhân càng ráo thì nem càng giòn, gói lỏng tay một chút cho khỏi vỡ.'
        },
        thitkho: {
            ten: /\b(thit (heo )?kho|kho (thit|trung|hot vit|tau)|thit kho tau)\b/, mon: 'Thịt kho hột vịt', nen: 6, theo: 'người',
            so: [[1, 'kg', 'thịt ba rọi'], [6, '', 'quả trứng vịt'], [500, 'ml', 'nước dừa tươi'], [2, '', 'muỗng canh nước mắm'], [2, '', 'muỗng canh đường']], them: 'hành tím, tỏi, ớt, muối',
            cach: 'Thịt cắt miếng vuông to, ướp gia vị 30 phút. Trứng luộc, bóc vỏ. Xào thịt cho săn, đổ nước dừa và thêm nước cho ngập, hớt bọt, kho lửa nhỏ một tiếng. Thả trứng vào, kho thêm 30 phút.',
            meo: 'Đun nước dừa sôi trước khi đổ vào cho đỡ chua, mở vung thì nước trong.'
        },
        khoqua: {
            ten: /\b(kho qua|muop dang)\b/, mon: 'Canh khổ qua dồn thịt', nen: 4, theo: 'người',
            so: [[3, '', 'trái khổ qua'], [300, 'g', 'thịt heo xay'], [3, '', 'tai nấm mèo']], them: 'hành lá, ngò, nước mắm, tiêu',
            cach: 'Khổ qua bỏ ruột, cạo sạch màng trắng. Thịt trộn nấm mèo băm, hành, nước mắm, tiêu rồi dồn vào. Nước sôi mới thả khổ qua, hớt bọt, hầm lửa nhỏ chừng 40 phút, nêm lại.',
            meo: 'Đỡ đắng: cạo thật sạch màng trắng, ngâm nước muối loãng 15 phút rồi rửa lại.'
        },
        chung: {
            ten: /\b(banh chung)\b/, mon: 'Bánh chưng', nen: 10, theo: 'cái',
            so: [[4.5, 'kg', 'gạo nếp'], [2, 'kg', 'đậu xanh đã cà vỏ'], [2, 'kg', 'thịt ba chỉ'], [40, '', 'lá dong']], them: 'lạt, muối, tiêu',
            cach: 'Nếp ngâm 8 tới 12 tiếng, để ráo, xóc muối. Đậu ngâm rồi đồ chín. Thịt thái miếng to, ướp muối tiêu 30 phút. Xếp lá, đổ nếp, đậu, thịt, đậu, nếp rồi gói chặt, buộc lạt. Luộc 10 tới 12 tiếng, nước luôn ngập bánh, cạn thì châm nước sôi. Vớt ra rửa lá, ép cho ráo.',
            meo: 'Giữa chừng trở bánh một lần cho chín đều.'
        },
        duamon: {
            ten: /\b(dua mon)\b/, mon: 'Dưa món', nen: 6, theo: 'người',
            so: [[300, 'g', 'đu đủ xanh'], [300, 'g', 'cà rốt'], [300, 'g', 'củ cải trắng'], [300, 'ml', 'nước mắm'], [300, 'g', 'đường']], them: 'tỏi, ớt, một hũ thuỷ tinh sạch',
            cach: 'Rau củ tỉa miếng, phơi một hai nắng cho héo. Nước mắm nấu tan với đường, để nguội hẳn. Xếp rau củ, tỏi, ớt vào hũ khô, đổ nước mắm ngập mặt, đậy kín. Một hai ngày là ăn được.',
            meo: 'Rau củ càng ráo thì dưa càng giòn, gắp bằng đũa khô cho lâu hư.'
        },
        mutdua: {
            ten: /\b(mut dua)\b/, mon: 'Mứt dừa', nen: 10, theo: 'người',
            so: [[1, 'kg', 'cùi dừa bánh tẻ'], [500, 'g', 'đường'], [1, '', 'ống vani']], them: '',
            cach: 'Dừa bào sợi, rửa vài nước cho bớt dầu, chần sơ rồi để ráo. Trộn đường, ướp 2 tới 3 tiếng cho tan. Sên lửa nhỏ, đảo đều tay. Gần khô thì cho vani, đường bám trắng thì tắt bếp, đảo thêm cho tơi.',
            meo: 'Lửa to là mứt ngả vàng, cứ nhỏ lửa mà kiên nhẫn.'
        },
        mutgung: {
            ten: /\b(mut gung)\b/, mon: 'Mứt gừng', nen: 10, theo: 'người',
            so: [[1, 'kg', 'gừng bánh tẻ'], [600, 'g', 'đường'], [1, '', 'quả chanh']], them: '',
            cach: 'Gừng cạo vỏ, thái lát mỏng, ngâm nước chanh. Chần nước sôi hai ba lần cho bớt cay, rửa sạch, để ráo. Trộn đường, ướp vài tiếng cho tan hết. Sên lửa nhỏ, đảo đều tới khi đường khô bám trắng.',
            meo: 'Thích cay thì chần ít lần thôi. Để nguội hẳn mới cất hũ.'
        },
        giothu: {
            ten: /\b(gio thu|gio xao)\b/, mon: 'Giò thủ', nen: 10, theo: 'người',
            so: [[1, 'kg', 'tai, mũi, lưỡi heo'], [50, 'g', 'mộc nhĩ khô'], [5, '', 'củ hành tím'], [2, '', 'muỗng canh nước mắm'], [1, '', 'muỗng cà phê tiêu hạt']], them: 'lá chuối, khuôn',
            cach: 'Thịt đầu làm thật sạch, luộc sơ, thái mỏng. Mộc nhĩ ngâm nở, thái sợi. Phi hành, xào thịt cho săn, thêm mộc nhĩ, nước mắm, tiêu. Còn nóng thì lót lá chuối, ép thật chặt vào khuôn. Nguội rồi để tủ lạnh qua đêm.',
            meo: 'Ép càng chặt giò càng kết, cắt mới đẹp. Ăn không hết nhớ cất lạnh.'
        }
    };

    // "Vì sao" chỉ tính khi hỏi về tục lệ: "vì sao bánh chưng bị lại gạo" là hỏi bếp, không phải hỏi tích.
    const HOI_TICH = /\b(su tich|truyen|chuyen|nguon goc|goc tich|tu dau|ke|la ai|y nghia|sao (\w+ ){0,4}(dung|cung|co tuc|lai co|co))\b/;
    const HOI_NAU = /\b(cach (lam|nau|goi|kho|muoi|ngam)|cong thuc|(lam|nau|goi|kho|muoi|ngam) (\w+ ){0,6}(sao|the nao|nhu nao|ra sao|bao nhieu)|(chi|day|bay|huong dan) (\w+ ){0,3}(lam|nau|goi|kho|muoi|ngam)|tu (lam|nau|goi)|nguyen lieu|can (mua |chuan bi )?(bao nhieu|nhung gi|gi))\b/;
    // Hỏi kiểu riêng (chay, nồi áp suất, giá tiền) thì để AI, tư liệu chỉ có một cách làm.
    const NAU_KHAC = /\b(chay|ap suat|noi chien|khong (co|can|dung|bo)|thay \w+|bao nhieu tien|gia|calo|mua o)\b/;
    const KHAC = /\b(cuoi|che|xeo|ca khia|lam tho|bai tho|bai ve|cau do|ca chep|ao mu|mua o dau|bao nhieu tien|gia bao nhieu|mo phong|tao phong|web)\b/;

    const soChu = (n, don) => {
        if (don === 'ml' || don === 'g') n = n < 20 ? Math.max(1, Math.round(n)) : n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 50) * 50;
        if (n >= 1000 && (don === 'g' || don === 'ml')) { n /= 1000; don = don === 'g' ? 'kg' : 'lít'; }
        else if (don === 'kg') n = Math.round(n * 10) / 10;
        else n = Math.ceil(n - .05);
        return String(n).replace('.', ',') + (don ? ' ' + don : '');
    };
    function nau(id, so) {
        const m = NAU[id], n = Math.min(100, Math.max(1, so || m.nen)), he = n / m.nen;
        return m.mon + ' cho ' + n + ' ' + m.theo + ': ' + m.so.map(([s, don, ten]) => soChu(s * he, don) + ' ' + ten).join(', ') + (m.them ? ', thêm ' + m.them : '') + '.\n' +
            m.cach + '\nMẹo: ' + m.meo;
    }
    // "cho 10 người", "5 cái", "gấp đôi"
    const SO_VIET = { mot: 1, hai: 2, ba: 3, bon: 4, nam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10, 'muoi hai': 12, 'muoi lam': 15, 'hai muoi': 20 };
    function soNguoi(plain, m) {
        const gap = /\bgap (doi|ba|2|3)\b/.exec(plain);
        if (gap) return m.nen * (gap[1] === 'doi' || gap[1] === '2' ? 2 : 3);
        const so = new RegExp('\\b(\\d{1,3}|muoi hai|muoi lam|hai muoi|muoi|mot|hai|ba|bon|nam|sau|bay|tam|chin) ' + (m.theo === 'cái' ? '(cai|chiec|don)' : '(nguoi|dua|mieng an)') + '\\b').exec(plain);
        return so ? +so[1] || SO_VIET[so[1]] : 0;
    }

    // Lời chúc đùa: mỗi câu bám một tật, cuối câu bẻ lái. Không chê ngoại hình, không mày tao.
    const XEO = {
        e: ['Chúc bạn năm nay có người giành miếng bánh chưng cuối cùng, chứ ăn một mình mãi cũng ngán rồi ha.',
            'Chúc bạn năm mới có người chở đi chúc Tết, để cái yên sau khỏi đóng bụi thêm một năm.',
            'Chúc bạn thoát ế trong năm Dê, chứ cô bác hỏi riết, đáp án của bạn sắp in thành sách rồi.',
            'Chúc bạn bớt kén một chút, kẻo duyên tới gõ cửa bạn lại tưởng người giao hàng nhầm nhà.',
            'Chúc tình duyên bạn nở như mai ngày Tết, mà đừng nở đúng ba bữa rồi rụng sạch nha.'],
        an: ['Chúc bạn năm mới ăn gì cũng ngon, và lâu lâu nhớ chừa cho người ta miếng nhân bánh chưng.',
            'Chúc bạn đi đâu cũng gặp mâm cỗ, về tới nhà vẫn còn sức hỏi: có gì ăn không?',
            'Chúc bạn lộc ăn đầy nhà, còn hũ mứt nhà tui xin được sống sót qua mùng Một.',
            'Chúc bạn Tết này tới nhà ai cũng đúng giờ cơm, tài canh giờ đó phải được ghi vào sổ lộc.',
            'Chúc bạn ăn Tết không phải lo nghĩ gì, ngoài chuyện món nào gắp trước.'],
        no: ['Chúc bạn năm mới trí nhớ thật tốt, nhất là khoản nhớ mình còn mượn ai.',
            'Chúc bạn tiền vô như nước, rồi cho nước chảy một ít về lại túi tui nha.',
            'Chúc bạn phát tài thật to, vì bạn phát tài thì cuốn sổ nợ của tui mới được nghỉ Tết.',
            'Chúc bạn làm đâu trúng đó, hẹn đâu đúng đó, nhất là cái hẹn “mai trả” từ năm ngoái.',
            'Chúc bạn an khang thịnh vượng, còn tui chỉ xin một chữ “hoàn”, hoàn tiền ấy.'],
        tre: ['Chúc bạn năm mới đúng giờ như pháo giao thừa, đừng đúng giờ như câu “đang tới nè”.',
            'Chúc bạn năm Dê chuông báo thức reo một lần là dậy, khỏi phải reo đủ mười hai con giáp.',
            'Chúc bạn vạn sự như ý, riêng giờ tới thì làm ơn như giờ hẹn, đừng như ý.',
            'Chúc bạn sáng nào đường cũng thông thoáng, để hết luôn lý do kẹt xe mà xài.',
            'Chúc bạn đầu năm tới sớm một lần cho cả nhà ngỡ ngàng, coi như quà Tết.'],
        sep: ['Chúc sếp năm mới lộc về đầy két, đầy tới mức phải gọi cả phòng ra bê phụ, rồi chia luôn cho tụi em.',
            'Chúc sếp khoẻ re cả năm, họp ngắn dần đều, còn phong bì thưởng thì mỗi năm một dày.',
            'Chúc sếp vạn sự như ý, nhất là cái ý tăng lương cho tụi em, ý đó hay lắm sếp ơi.',
            'Chúc sếp năm Dê ăn nên làm ra, sếp lo phần ăn nên, tụi em xin lo phần ăn ké.',
            'Chúc sếp một năm thảnh thơi, chiều thứ Sáu nào cũng quên mất mình định giao việc gì.'],
        ngu: ['Chúc bạn năm mới ngủ ngon như mọi khi, và có thêm một lần dậy trước trưa cho cả nhà mừng.',
            'Chúc bạn đi chúc Tết kịp giờ, nghĩa là trước khi người ta hạ nêu.',
            'Chúc bạn giấc nào cũng mơ thấy lì xì, mở mắt ra thì nhớ đó là mơ.',
            'Chúc cái gối của bạn năm nay cũng được nghỉ Tết vài hôm, nó làm việc cực quá rồi.'],
        lam: ['Chúc bạn năm mới lương tăng đều, hạn nộp lùi sâu, sếp quên giao việc chiều thứ Sáu.',
            'Chúc bạn thưởng Tết dày tới mức đếm hai lần, rồi nhớ ra còn nợ tui một ly trà sữa.',
            'Chúc bạn họp ít lộc nhiều, và cái câu “em gửi liền” cuối cùng cũng thành sự thật.',
            'Chúc bạn đi làm toàn gặp đồng nghiệp dễ thương, mà dễ thương nhất là người đang chúc đây.'],
        ban: ['Chúc bạn tiền vô ào ào, tiền ra nhỏ giọt, mà giọt nào cũng rơi vào ly trà sữa mời tui.',
            'Chúc bạn tuổi mới thêm một, tiền mới thêm nhiều, còn độ lầy xin giữ nguyên vì thêm nữa là quá tải.',
            'Chúc bạn lì xì nhận mỏi tay, còn câu hỏi của họ hàng thì vô tai này, ra tai kia.',
            'Năm Dê chúc bạn khoẻ như dê, hiền như dê, và bớt bướng giống dê dùm tui.',
            'Chúc cả hội năm mới giàu lên thấy rõ, để lần sau đi ăn khỏi ai giả bộ đi vệ sinh lúc tính tiền.']
    };
    const TAT = [['e', /\b(doc than|fa|chua co (nguoi yeu|bo|gau)|e am|e hoai|thoat e)\b/], ['an', /\b(ham an|an nhieu|an hoai|tham an|ghien an|me an)\b/], ['no', /\b(muon tien|vay tien|no tien|mac no|khong tra|chua tra|muon hoai)\b/],
        ['ngu', /\b(ngu nuong|me ngu|ham ngu|ngu nhieu|ngu hoai|day muon|day tre)\b/], ['tre', /\b(di tre|tre gio|di muon)\b/], ['lam', /\b(dong nghiep|cong ty|co quan|van phong)\b/]];
    // Đọc chữ có dấu để khỏi lẫn "hài" với "hai", "ế" với "e" (em viết tắt).
    const DUA = /(^|\s)(xéo|cà khịa|troll|chọc|bá đạo|lầy|châm chọc|hài|hài hước|vui vui|vui nhộn|đùa)(?![a-zà-ỹ])|\b(ca khia|troll|ba dao|lay loi|hai huoc|vui vui)\b/;
    const E_AM = /(^|\s)ế(?![a-zà-ỹ])/;
    // Chúc sếp thì chỉ cần xin "vui", "hóm"; "vui vẻ" là lời chúc thường.
    const SEP_VUI = /(^|\s)(vui(?!\s+vẻ)|hài|hài hước|hóm|dí dỏm|đùa|lầy|xéo)(?![a-zà-ỹ])|\b(hai huoc|di dom|vui vui|vui nhon)\b/;
    function tatXeo(cau, plain) {
        const chu = String(cau).normalize('NFC');
        if (dai(plain) || !/\b(chuc|cau chuc|loi chuc)\b/.test(plain)) return '';
        // Gửi người lớn trong nhà và thầy cô thì không đùa ở đây, có tên riêng thì để AI viết cho đúng người.
        if (/\b(ong|ba noi|ba ngoai|bo me|ba me|me minh|bo minh|thay|co giao|bac)\b/.test(plain) || /\s(?!Tết|Dê|Tet|De )\p{Lu}\p{Ll}+/u.test(chu)) return '';
        if (/\bsep\b/.test(plain)) return SEP_VUI.test(chu.toLowerCase()) ? 'sep' : '';
        if (!DUA.test(chu.toLowerCase())) return '';
        const tat = E_AM.test(chu.toLowerCase()) ? ['e'] : TAT.find(([, re]) => re.test(plain));
        if (tat) return tat[0];
        return /\b(ban|dam ban|hoi ban|nhom|lop)\b/.test(plain) && !/\b(me|ghien|hay|suot ngay) \w+/.test(plain) ? 'ban' : '';
    }

    const dai = plain => plain.split(' ').length > 20;
    // "Câu khác", "thêm câu nữa đi": chỉ gồm mấy chữ xin thêm, không kèm chuyện gì mới.
    const xinThem = plain => /\b(them|khac|nua)\b/.test(plain) && plain.split(' ').every(w => /^(de|oi|cho|xin|them|mot|1|cau|khac|nua|di|nha|nhe|doi)$/.test(w));
    const CHAY = /\b(chay|khong (co |can |dung |bo |an )?thit)\b/g;
    /** Món được nhắc tới. Bánh chưng không thịt là món riêng. */
    const monNhac = plain => /\bbanh chung\b/.test(plain) && plain.search(CHAY) >= 0 ? 'chungchay' : Object.keys(NAU).find(id => id !== 'chungchay' && NAU[id].ten.test(plain)) || '';
    /** Món đang hỏi cách làm, hay '' nếu không phải câu hỏi nấu. */
    function monHoi(plain) {
        const id = !dai(plain) && HOI_NAU.test(plain) ? monNhac(plain) : '';
        return id && !NAU_KHAC.test(id === 'chungchay' ? plain.replace(CHAY, ' ') : plain) ? id : '';
    }
    /** Tích đang hỏi. Câu hỏi riêng một chi tiết (cá chép, mâm cúng…) thì để AI trả lời kèm tư liệu. */
    const tichHoi = plain => (!dai(plain) && HOI_TICH.test(plain) && !KHAC.test(plain) && !/\b(cung (gi|ngay|luc)|ngay nao|khi nao|bao gio|con (quy|yeu) \w+ (gi|nao))\b/.test(plain) &&
        Object.keys(TICH).find(id => TICH[id].ten.test(plain) && (!TICH[id].chat || TICH[id].chat.test(plain)))) || '';

    /**
     * Đáp ngay nếu câu hỏi nằm gọn trong tư liệu. truoc: { mon } hay { xeo, lan } của lượt trước để hiểu "gấp đôi", "câu khác".
     * Trả { text, mon } | { text, xeo, lan } | { text } | null.
     */
    function traLoi(cau, truoc = {}, ngau = Math.random) {
        const plain = fold(cau);
        const chuc = (tat, lan) => ({ text: XEO[tat][lan % XEO[tat].length], xeo: tat, lan });
        if (truoc.xeo && xinThem(plain)) return chuc(truoc.xeo, truoc.lan + 1);
        if (truoc.mon && plain.split(' ').length <= 10) {
            const n = soNguoi(plain, NAU[truoc.mon]);
            if (n && !NAU[truoc.mon].ten.test(plain)) return { text: nau(truoc.mon, n), mon: truoc.mon };
        }
        const mon = monHoi(plain);
        if (mon) return { text: nau(mon, soNguoi(plain, NAU[mon])), mon };
        const tich = tichHoi(plain);
        if (tich) return { text: TICH[tich][/\by nghia\b/.test(plain) && TICH[tich].nghia ? 'nghia' : /\b(ngan|tom tat|gon)\b/.test(plain) ? 'ngan' : 'chu'] };
        const tat = tatXeo(cau, plain);
        return tat ? chuc(tat, Math.floor(ngau() * XEO[tat].length)) : null;
    }
    /** Đoạn tư liệu chép vào lời dặn của AI, theo những gì hai câu gần nhất nhắc tới. */
    function tuLieu(cau) {
        const plain = fold(cau), ra = [];
        for (const t of Object.values(TICH)) if (ra.length < 2 && t.ten.test(plain) && (!t.chat || t.chat.test(plain))) ra.push(t.chu);
        const mon = monNhac(plain);
        if (mon && (HOI_NAU.test(plain) || /\b(nguoi an|bao nhieu)\b/.test(plain))) ra.push(nau(mon).replace(/\n/g, ' '));
        return ra.join(' ');
    }
    // ---------- Giọng Dê ----------
    // Lời dài cắt theo câu: mỗi khúc một tệp tiếng, mạng chậm vẫn nghe được câu đầu sớm. Khúc cụt quá thì gộp với khúc trước.
    const DAN_NAU = 'Nguyên liệu Dê ghi sẵn trên màn rồi nha. Cách làm nè.';
    function cat(text) {
        const cau = (text.match(/[^.!?…]+(?:[.!?…]+(?=\s|$)|$)/g) || []).flatMap(c => c.length > 180 ? c.split(/, (?=thêm )/) : [c]).map(c => c.trim()).filter(Boolean);
        return cau.reduce((ra, c) => { if (ra.length && (c.length < 30 || ra[ra.length - 1].length < 30)) ra[ra.length - 1] += ' ' + c; else ra.push(c); return ra; }, []);
    }
    const duoi = m => '\n' + m.cach + '\nMẹo: ' + m.meo;
    /** Các khúc cần đọc cho một lời cố định, hay null nếu chữ này không nằm trong tư liệu.
     *  Công thức đổi số người thì phần nguyên liệu chỉ để đọc trên màn, Dê đọc cách làm. */
    function manh(text) {
        if (Object.values(TICH).some(t => [t.chu, t.ngan, t.nghia].includes(text))) return cat(text);
        if (Object.values(XEO).some(ds => ds.includes(text))) return [text];
        const id = Object.keys(NAU).find(k => text.endsWith(duoi(NAU[k])));
        if (!id) return null;
        const dau = text.split('\n')[0];
        return [...dau === nau(id).split('\n')[0] ? cat(dau) : [DAN_NAU], ...cat(NAU[id].cach), ...cat('Mẹo: ' + NAU[id].meo)];
    }
    /** Mọi khúc phải thu, gom theo loại (tools/giong/loi-co-san.cjs). */
    function khuc() {
        const gom = ds => [...new Set(ds.flatMap(manh))];
        return {
            truyen: gom(Object.values(TICH).flatMap(t => [t.chu, t.ngan, t.nghia].filter(Boolean))),
            nau: [...new Set([DAN_NAU, ...gom(Object.keys(NAU).map(id => nau(id)))])],
            chuc: gom(Object.values(XEO).flat())
        };
    }
    return { TICH, NAU, XEO, traLoi, tuLieu, nau, monHoi, tichHoi, manh, khuc };
})();
if (typeof module !== 'undefined') module.exports = TuLieuTet;
