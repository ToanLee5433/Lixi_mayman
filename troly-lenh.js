// Trợ lý Dê Lộc hiểu lệnh: danh sách CỐ ĐỊNH những việc làm được trên web và cách nghe ra chúng.
// Chạy hoàn toàn trên máy (không tốn lượt AI). Tệp này không đụng tới trang; troly.js mới là nơi làm.
// AI trên máy chủ chỉ được đề nghị một mã trong VIEC, không chạy được gì khác.
const TroLyLenh = (() => {
    // Bỏ dấu để gõ không dấu hay giọng đọc sai dấu vẫn hiểu.
    const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ').trim();

    // mo: cách mở. hoi: màn Hội xuân; tet: hộp của trang; deloc: trò của Dê; bam: bấm đúng nút sẵn có trên trang.
    // hoiLai: việc dẫn tới tạo hoặc gửi gì đó thì hỏi trước.
    // cach: chỉ cách chơi, viết theo luật trong mã của từng trò.
    const VIEC = {
        tienlen: { ten: 'Tiến lên', hoi: 'tienlen', goi: 'tien len|tien len mien nam|danh tien len|tlmn|tien nen|chat heo', cach: 'Mỗi người 13 lá, ai hết bài trước thì thắng. Đánh lá lẻ, đôi, ba, tứ quý, sảnh hay đôi thông; người sau phải ra cùng kiểu mà lớn hơn, không thì bỏ lượt. Heo to nhất nhưng coi chừng bị chặt nha!' },
        lacuoi: { ten: 'Lá Cuối', hoi: 'lacuoi', goi: 'la cuoi|choi la cuoi|uno|la cui', cach: 'Mỗi người 7 lá. Đánh lá cùng màu hoặc cùng số với lá trên chiếu, không có thì rút. Còn đúng một lá phải hô “Lá cuối!”, quên mà bị bắt là rút thêm 2 lá.' },
        chencho: { ten: 'Chen Chợ Tết', hoi: 'chencho', goi: 'chen cho|chen cho tet|di cho tet', cach: 'Mỗi phiên ai cũng chọn một lá bước từ 1 tới 6 rồi chọn chỗ tới, cả bàn lật cùng lúc. Tới sạp một mình thì được hàng, đụng nhau thì ai đi ít bước hơn được, bằng bước thì không ai được. Gom đồ Tết cho đủ bộ để thêm lộc, hết phiên cuối ai nhiều lộc nhất thì thắng.' },
        phao: { ten: 'Nổ Như Pháo', hoi: 'phao', goi: 'no nhu phao|tro noi xao|noi xao|no phao', cach: 'Úp bài hoặc lắc bầu cua rồi chém gió. Ai nghi thì hô “Xạo!”. Người bị bắt xạo, hoặc bắt trật, phải châm dây pháo giữa mâm: trong ống có đúng một quả đùng.' },
        soi: { ten: 'Sói Về Ăn Tết', hoi: 'soi', goi: 'soi ve an tet|ma soi|choi ma soi|lang soi|soi ve lang', cach: 'Ma Sói ngày Tết, 5 đến 16 người, mỗi người một điện thoại: mở làng, chọn bộ vai (24 vai, ba phe, có thước cán cân) rồi gửi link. Ai cũng giữ kín một vai. Đêm Sói chọn người tha về hang, sáng cả làng cãi nhau rồi bỏ phiếu đuổi. Hết Sói thì làng thắng, Sói đông bằng số còn lại thì Sói thắng. Có một mình thì chơi tập với bà con máy.' },
        duxuan: { ten: 'Du xuân rước lộc', hoi: 'duxuan', goi: 'du xuan|ruoc loc|xin xam|du xuan ruoc loc', cach: 'Đi một vòng làng đêm giao thừa: qua tam quan, dâng nhang, thỉnh chuông, xin chữ, bốc xăm rồi xin lửa ở đình và che gió rước về nhà. Cứ đi theo chỗ sáng là tới.' },
        dechay: { ten: 'Mẹ đếm tới ba!', hoi: 'dechay', goi: 'me dem toi ba|me dem|me duoi|tron me|de chay|de chay tet|cho de chay', cach: 'Vuốt trái phải để đổi làn, vuốt lên để nhảy, vuốt xuống để trượt (máy tính thì dùng phím mũi tên). Nhặt xu, né chướng ngại, né cả dép mẹ ném. Vấp là mẹ bắt đầu đếm đó!' },
        vedoan: { ten: 'Vẽ đoán Tết', hoi: 'vedoan', goi: 'tam sao that ban|tam sao|thi ve|ve doan|ve doan tet|ve va doan|doan hinh', cach: 'Chơi một mình: vẽ theo đề, Dê đoán; bấm Xong khi vẽ đủ. Chơi cả nhà: một người vẽ, mọi người gõ câu đoán, đoán nhanh thì điểm cao. Còn có Tam sao thất bản, Thi vẽ bầu chọn và Dê giả.' },
        gopqua: { ten: 'Gộp quả', hoi: 'gopqua', goi: 'gop qua|tha qua|gop trai cay', cach: 'Kéo để ngắm, thả tay cho quả rơi. Hai quả giống nhau chạm nhau thì thành quả to hơn, từ hạt dưa gộp lên tới Dê Lộc. Đừng để tràn mâm.' },
        nguphuc: { ten: 'Săn Ngũ Phúc', hoi: 'nguphuc', goi: 'ngu phuc|san ngu phuc', cach: 'Mỗi ngày vào mở bao, gom đủ năm chữ Phú, Quý, Thọ, Khang, Ninh để đổi một mâm mới cho trò Gộp quả.' },
        baucua: { ten: 'Bầu cua', hoi: 'baucua', goi: 'bau cua|bau cua tom ca|lac bau cua|bau qua|bao cua|bau cu', cach: 'Chạm vào con muốn đặt hạt dưa rồi bấm Lắc bát. Ra một con ăn một, hai con ăn hai, ba con ăn ba. Có bà con ngồi chung chiếu và việc xin lộc để lên danh hiệu. Hạt dưa chỉ để vui thôi nha.' },
        loto: { ten: 'Lô tô', hoi: 'loto', goi: 'lo to|choi lo to|loto|lotto|lo tu', cach: 'Mỗi người lấy một vé trên máy mình. Có người gọi số thì đánh dấu, đủ năm số một hàng thì hô “Kinh!” rồi dò lại trên bảng. Chơi một mình có số ruột, báo số đang chờ và sổ Kinh.' },
        oanquan: { ten: 'Ô ăn quan', hoi: 'oanquan', goi: 'o an quan|choi an quan|mo an quan|o lan quan', cach: 'Chọn một ô dân bên mình rồi chọn chiều để rải từng viên. Rải hết mà ô kế còn dân thì bốc lên rải tiếp; ô kế trống thì ăn ô ngay sau nó. Ai gom nhiều dân quan hơn thì thắng.' },
        dovui: { ten: 'Đố vui Tết', hoi: 'dovui', goi: 'do vui|do vui tet|cau do', cach: 'Leo năm tầng mâm, mỗi tầng năm câu, đúng ba câu là lên. Có trợ giúp và đề mỗi ngày. Chơi chung thì cả bàn thi xem ai đáp đúng và nhanh.' },
        nhip: { ten: 'Đọc theo nhịp', hoi: 'nhip', goi: 'doc theo nhip|liu luoi|doc nhanh', cach: 'Trống đánh tới đâu, hình sáng tới đó, bạn đọc to đúng nhịp. Nhịp dồn dần, líu lưỡi thì tự bấm và chịu phạt của bà nội. Có thêm luật đọc ngược, Dê kêu Be, úp hình và bộ tên người nhà.' },
        nguqua: { ten: 'Mâm ngũ quả', hoi: 'nguqua', goi: 'mam ngu qua|ngu qua|bay mam', cach: 'Khách dặn gì thì bày quả đúng ý đó rồi bấm Dâng mâm, có 12 khách và đơn mỗi ngày. Thích thì chuyển sang Bày tự do để bày theo miền và tải ảnh.' },
        xinchu: { ten: 'Xin chữ ông đồ', hoi: 'xinchu', goi: 'xin chu|ong do|xuong chu|thu phap|viet chu|chu ong do', cach: 'Chọn chữ, ông đồ viết từng nét cho xem; muốn thì tự tô theo. Xong lưu ảnh về treo.' },
        phaohoa: { ten: 'Bắn pháo hoa', hoi: 'phaohoa', goi: 'phao hoa|ban phao hoa|ban phao', cach: 'Chạm lên trời là pháo nổ, gõ tên ai đó để viết lên trời. Muốn đua tài thì vào Đêm hội: pháo bay lên, chạm đúng lúc vòng sáng khép lại, ba đêm khó dần.' },
        lich: { ten: 'Lịch Tết', hoi: 'lich', goi: 'lich tet|lich|xem lich|ngay tet|coi lich' },
        boclich: { ten: 'Bóc lịch', hoi: 'boclich', goi: 'boc lich|lich boc|boc to lich' },
        thiep: { ten: 'Quầy thiệp', tet: 'card', goi: 'thiep|lam thiep|quay thiep|viet thiep|thiep chuc tet' },
        que: { ten: 'Gieo quẻ', tet: 'fortune', goi: 'que|gieo que|xin que|que hom nay|boi que|coi boi|xem boi' },
        thuthach: { ten: 'Thử thách 30 giây', tet: 'challenge', goi: 'thu thach' },
        huongdan: { ten: 'Cách chơi của web', tet: 'guide', goi: 'huong dan|cach dung web|huong dan web' },
        caidat: { ten: 'Tuỳ chỉnh', tet: 'settings', goi: 'cai dat|tuy chinh|am thanh|che do nhe' },
        riengtu: { ten: 'Thông tin của bạn', tet: 'riengtu', goi: 'rieng tu|thong tin cua toi' },
        anh: { ten: 'Tiệm ảnh Tết', bam: '#open-photo', goi: 'tiem anh|tiem anh tet|ghep anh|ghep mat|chup anh tet|chup hinh tet|tiem hinh|ghep hinh' },
        hohang: { ten: 'Đấu trí họ hàng', deloc: 'hohang', goi: 'dau tri|dau tri ho hang|ho hang|phong tap', cach: 'Cô dì chú bác hỏi xoáy năm câu, bạn gõ câu đáp. Dê chấm điểm lễ phép, độ hài và cú lái.' },
        chiso: { ten: 'Chỉ số Tết', deloc: 'chiso', goi: 'chi so|chi so tet|the chi so' },
        ve: { ten: 'Vè theo tên', deloc: 've', goi: 've theo ten|lam ve|doc ve|ve tet' },
        taophong: { ten: 'Tạo phòng lì xì', bam: '#btn-role-host', home: true, hoiLai: true, goi: 'tao phong|mo phong|tao phong li xi|lam phong|mo phong li xi|phat li xi|lap phong|tao cai phong|mo cai phong|tao cai phong li xi|mo cai phong li xi|tao mot phong|mo mot phong|tao 1 phong|mo 1 phong', cach: 'Bấm Tạo phòng, đăng nhập, đặt tên và giải thưởng rồi gửi mã cho cả nhà. Cả nhà quay, bốc hay cào, còn bạn cười tươi xót ví. Web không chuyển tiền, chủ phòng tự trao.' },
        vaophong: { ten: 'Vào phòng', bam: '#btn-role-player', home: true, goi: 'vao phong|nhap ma|nhap ma phong|vao phong li xi', cach: 'Xin chủ phòng mã 7 số (hoặc bấm link họ gửi), gõ mã và tên của bạn rồi bấm Vào phòng.' },
        giat: { ten: 'Bao giật', bam: '[data-giat]', home: true, hoiLai: true, goi: 'bao giat|giat li xi|giat loc', cach: 'Chủ bao nhập tổng lộc và số phần rồi gửi link vào nhóm, ai bấm trước giật trước.' },
        guibao: { ten: 'Gửi một bao', bam: '[data-gui="bao"]', home: true, hoiLai: true, goi: 'gui bao|gui li xi|gui mot bao|tang bao|gui loc', cach: 'Chọn lộc, lời nhắn, màu bao rồi gửi link cho người nhận. Web không chuyển tiền, bạn tự trao nha.' },
        doilixi: { ten: 'Đòi lì xì', bam: '[data-gui="xin"]', home: true, hoiLai: true, goi: 'doi li xi|xin li xi|doi bao' },
        caychuc: { ten: 'Cây lời chúc', bam: '[data-cay]', home: true, hoiLai: true, goi: 'cay loi chuc|cay chuc|cay mai loi chuc', cach: 'Đặt tên nhà, chọn mai hay đào và giờ nở, gửi link cho mọi người treo lời chúc. Tới giờ phong bao nở thành bông.' },
        giaothua: { ten: 'Đón giao thừa', bam: '[data-giao-thua]', home: true, goi: 'giao thua|don giao thua|dem nguoc' },
        solixi: { ten: 'Sổ lộc Tết', bam: '[data-mo-so]', home: true, goi: 'so loc|so li xi|so loc tet' },
        lichsu: { ten: 'Lịch sử phòng', bam: '#btn-history', goi: 'lich su|phong cua toi|phong da tao' },
        trangchu: { ten: 'Trang chủ', bam: '.site-header [data-go="home"]', goi: 'trang chu|ve nha|ve trang chu|man hinh chinh|home' },
        muclixi: { ten: 'Ngăn Lì xì', bam: '#tab-lixi', home: true, goi: 'ngan li xi|muc li xi|li xi' },
        mucchoi: { ten: 'Ngăn Chơi', bam: '#tab-choi', home: true, goi: 'ngan choi|muc choi|muc tro choi|tro choi|cac tro' },
        mucdo: { ten: 'Ngăn Đồ Tết', bam: '#tab-do', home: true, goi: 'do tet|ngan do tet|muc do tet' }
    };

    // Giọng ba miền và máy chép chữ hay lẫn tr/ch, s/x, r/d/gi/v, l/n, qu/ho, và phụ âm cuối n/ng, c/t.
    // Gộp các cặp đó lại để "tiếng nên", "dê chại", "sin trữ", "gộp wả" vẫn ra đúng tên.
    const am = s => s.split(' ').map(w => w.replace(/^tr/, 'ch').replace(/^s/, 'x').replace(/^(gi|r|v|d)(?=[aeiouy])/, 'z')
        .replace(/^l/, 'n').replace(/^(qu|ho(?=[ae]))/, 'w').replace(/^k/, 'c')
        .replace(/n[gh]$/, 'n').replace(/(?<=[aeiouy])(c|ch)$/, 't').replace(/ay$/, 'ai')).join(' ');

    // Tên dài khớp trước: "phao hoa" không bị hiểu thành "phao".
    const goiTen = Object.entries(VIEC).flatMap(([id, v]) => v.goi.split('|').map(t => [t, id])).sort((a, b) => b[0].length - a[0].length);
    // Khớp theo âm chỉ cho tên từ hai chữ trở lên, tên một chữ thì dễ nhầm với chuyện trò.
    const goiAm = goiTen.filter(([t]) => t.includes(' ')).map(([t, id]) => [am(t), id]);
    const trong = (ds, cau) => ds.find(([t]) => (' ' + cau + ' ').includes(' ' + t + ' '));
    /** Các cách khớp: đúng chữ, và theo âm. Mỗi cái là [tên khớp, mã việc, câu đã so, có phải theo âm]. */
    function cacTen(plain) {
        const ra = [], dung = trong(goiTen, plain), nghe = am(plain), gan = trong(goiAm, nghe);
        if (dung) ra.push([dung[0], dung[1], plain, false]);
        if (gan) ra.push([gan[0], gan[1], nghe, true]);
        return ra;
    }

    const MO = /\b(mo|vao|choi|toi|den|qua|sang|chuyen|bat|dan|dua|cho xem|xem|coi|kiem|muon|lam|di)\b/;
    const CACH = /\b(cach choi|choi sao|choi the nao|choi nhu the nao|choi kieu gi|choi ra sao|choi lam sao|choi rang|choi ra rang|luat choi|luat|huong dan|chi cach|chi cho|chi tui|chi minh|bay cho|bay tui|day|cach|la tro gi|la gi|the nao|lam sao|sao$|kieu gi$|ra sao$|rang$|rang rua$)\b/;
    // Chữ đệm: bỏ đi mà câu chỉ còn tên việc thì đó là lệnh. Có cả cách nói miền Trung, miền Nam.
    const DEM = new Set(('de loc oi a nha nhe nhi voi nao di giup gium dum ho cho toi minh to tui tụi bon chung ca nha tao may ban em anh chi con chau bac co chu cai tro game man muc phan trang ti xiu chut muon thu duoc khong dc ko k hong hen nghen nghe ne ma luon lien ngay gio bua bay mot 1 kiem coi choi mo vao toi den qua sang chuyen bat dan dua xem lam ' +
        'cach sao the nhu kieu gi ra rang rua mo ni no nhe luat huong day la tro chi').split(' '));
    const DEM_AM = new Set([...DEM].map(am));
    // Che hết những chữ nằm trong một tên nào đó của việc vừa khớp (các tên có thể gối nhau: "xin chữ ông đồ"), rồi xem còn lại chữ gì.
    function thua(cau, id, theoAm) {
        const chu = cau.split(' '), che = new Set();
        for (const goi of VIEC[id].goi.split('|')) {
            const t = (theoAm ? am(goi) : goi).split(' ');
            for (let i = 0; i + t.length <= chu.length; i++) if (t.every((w, j) => chu[i + j] === w)) t.forEach((w, j) => che.add(i + j));
        }
        return chu.filter((w, i) => !che.has(i) && !(theoAm ? DEM_AM : DEM).has(w));
    }

    const SO = { mot: 1, hai: 2, ba: 3, bon: 4, tu: 4, nam: 5, lam: 5, sau: 6, bay: 7, tam: 8, chin: 9, muoi: 10 };
    // "Nhà sáu người chơi gì": gợi ý vừa số người (đúng số người tối đa của từng trò).
    function goiY(plain) {
        const m = plain.match(/\b(\d{1,2}|mot|hai|ba|bon|tu|nam|sau|bay|tam|chin|muoi)( \w+)? (nguoi|dua|mang)\b/) || plain.match(/\b(mot minh)\b/);
        const n = !m ? 0 : m[1] === 'mot minh' ? 1 : +m[1] || SO[m[1]];
        const ids = n === 1 ? ['dechay', 'duxuan', 'gopqua'] : n === 2 ? ['oanquan', 'tienlen', 'vedoan'] : n > 2 && n <= 4 ? ['tienlen', 'chencho', 'phao', 'lacuoi'] : n > 4 ? ['phao', 'soi', 'loto', 'baucua'] : ['phao', 'tienlen', 'dechay', 'baucua'];
        return { loai: 'goi-y', ids, nguoi: n };
    }
    // Câu nhờ không nói tên trò: đoán ý rồi chìa nút cho bấm, không tự mở.
    const Y_DINH = [
        [/\b(danh bai|choi bai|keo bai)\b/, ['tienlen', 'lacuoi', 'phao']],
        [/\b(muon|thich|cho)\b.*\b(chup hinh|chup anh)\b/, ['anh']],
        [/\b(muon|thich|cho)\b.*\bve\b( \w+)?$/, ['vedoan']],
        [/\b(muon|thich|cho)\b.*\b(viet chuc|gui loi chuc|chuc tet ban be)\b/, ['thiep', 'caychuc']]
    ];

    /**
     * Nghe ra lệnh trong một câu. Trả về null nếu đó là chuyện trò (để Dê trả lời).
     * { loai: 'vai' | 'mo' | 'chi' | 'goi-y' | 'giup' | 'tien' | 'im' | 'tat-tieng' | 'bat-tieng' | 'nhac' | 'lap' | 'cham' | 'nhanh' | 'dong' | 'chuyen' | 'do', id, ma }
     * nho: việc vừa nhắc tới, để hiểu "mở cái đó đi", "cái đó chơi sao".
     */
    function hieu(text, nho) {
        const plain = fold(text);
        if (!plain) return null;
        // "Dê ngu quá" là chê, không phải gọi Mâm ngũ quả (bỏ dấu thì hai câu giống nhau).
        const coDau = String(text).normalize('NFC').toLowerCase();
        if (/(?<![\p{L}])ngu (quá|thế|vậy|ghê|vãi|thiệt|thật)(?![\p{L}])|(?<![\p{L}])(dê|đồ|mày) ngu(?![\p{L}])/u.test(coDau) || /\bde ngu\b|\bngu (the|vay|ghe|vai|thiet)\b|\bngu qua (a|ha|troi|vay|de|ban)\b/.test(plain) && !coDau.includes('ũ')) return null;
        // Hỏi hôm nay ngày mấy: trang tự tính lịch âm, khỏi tốn lượt AI và khỏi bịa.
        if (plain.split(' ').length <= 12 && /\b(hom nay|bua nay)\b.*\b(ngay may|mung may|mong may|ngay bao nhieu|thu may|ngay gi|am lich|lich am)\b|\b(ngay may|mung may|mong may|thu may|am lich|lich am)\b.*\b(hom nay|bua nay)\b|^(de oi |de )?nay (la )?(ngay|mung|mong) may/.test(plain)) return { loai: 'ngay' };
        if (/\b(chuyen khoan|chuyen tien|chuyen cho|ck cho|banking|nap tien|rut tien|gui tien|ban tien|so tai khoan|stk|ma otp)\b/.test(plain)) return { loai: 'tien' };
        // Hỏi vai trong ván Ma Sói: Dê không thấy bàn chơi, và tuyệt đối không đoán giùm.
        if (!coDau.includes('sôi') && /\b(ai|nguoi nao|dua nao|thang nao) (dang )?(la|lam) (con )?(ma )?soi\b|\b(co phai|phai|la) (con )?(ma )?soi (phai )?(khong|hong|ko|hem)\b|\b(toi|minh|tui|em|tao) (la |dang )?(lam )?vai gi\b|\bvai (cua )?(toi|minh|tui|em|tao|no) (la )?gi\b/.test(plain)) return { loai: 'vai' };
        if (/^(de )?(im|im di|nin|nin di|dung noi|thoi noi|suyt|stop)$/.test(plain)) return { loai: 'im' };
        if (/\b(tat tieng|tat giong|dung doc|khoi doc) ?(de|cua de)?\b/.test(plain) && plain.length < 30) return { loai: 'tat-tieng' };
        if (/\b(bat tieng|bat giong|doc len) ?(de|cua de)?\b/.test(plain) && plain.length < 30) return { loai: 'bat-tieng' };
        if (/\b(de (lam|biet) (duoc )?(gi|nhung gi)|ban (lam|biet) duoc gi|giup duoc gi)\b/.test(plain)) return { loai: 'giup' };
        const dau = plain.replace(/^(de loc |de )?(oi )?/, ''), duoi = dau.replace(/( (di|nha|nhe|nghe|coi|nao|voi|hen|nghen|cai|chut|de|a))+$/, '');
        if (/^(noi|doc|nhac) lai$|^lap lai$|^(noi|bao) gi (co|vay|the|do)$/.test(duoi)) return { loai: 'lap' };
        if (/^(noi|doc) cham( lai| thoi| hon)?$|^cham lai$/.test(duoi)) return { loai: 'cham' };
        if (/^(noi|doc) nhanh( len| hon)?$/.test(duoi)) return { loai: 'nhanh' };
        if (/^(dong|dong lai|tat khung|tam biet|bye|bai bai|thoi nghi)$/.test(duoi)) return { loai: 'dong' };
        if (/^(tat|dung|ngung) nhac( nen)?$/.test(duoi)) return { loai: 'nhac', bat: false };
        if (/^((bat|mo) nhac|(muon|thich) nghe nhac)( nen| tet| xuan)?$/.test(duoi)) return { loai: 'nhac', bat: true };
        // Chuyện cười chung chung thì Dê kể chuyện nhà; có đề tài riêng thì để AI kể.
        if (/^((ke|noi) (cho \w+ )?(nghe )?((mot|1) )?(cau )?(chuyen|truyen)( (cuoi|vui|tet|hai|tieu lam|gi( do| vui)?|nua|khac))*|(ke|noi) (cai )?gi( do)? vui( nghe)?|(chuyen|truyen) (cuoi|khac|nua)|ke (tiep|nua|chuyen khac)|choc (cuoi )?(minh|tui|toi|em)( cuoi)?)$/.test(duoi)) return { loai: 'chuyen' };
        if (/^(do (minh|tui|toi|em|tao|tu)( mot| 1)?( cau)?( do)?|cau do (khac|nua)|do (tiep|nua|cau khac))$/.test(duoi) || /^(do |cau )?(cau |do )?(nao )?kho (hon|hon nua)$|^do (minh |tui |toi |em )?(mot |1 )?(cau )?(kho|kho hon)( hon)?$/.test(duoi)) return { loai: 'do' };
        // "Mở cái đó", "cái đó chơi sao": nói về việc vừa nhắc
        if (nho && VIEC[nho]) {
            if (/^((mo|choi|vao|xem|coi|thu|lam|dan toi|dua toi)( thu)? )((cai|tro|muc|game)( )?)?(do|nay|ay|kia|no|luon|dau|dau tien)$|^(cai|tro) (do|nay|ay|kia|dau|dau tien) (di|luon)$/.test(duoi)) return { loai: 'mo', id: nho };
            if (/^((cai|tro|game) )?(do|nay|ay|kia|no|dau|dau tien) (choi|la|dung) (sao|the nao|lam sao|rang|cai gi|gi)$|^(cach choi|luat)( sao| the nao| cua no)?$|^choi (sao|the nao|lam sao|rang)$/.test(duoi)) return { loai: 'chi', id: nho };
        }
        // "Sin trữ ông đồ": đúng chữ chỉ khớp "ông đồ" còn thừa, theo âm thì khớp cả câu. Lấy cách thừa ít chữ hơn.
        const coTen = cacTen(plain).map(t => [...t, thua(t[2], t[1], t[3])]).sort((a, b) => a[4].length - b[4].length)[0];
        if (!coTen && /\b(choi gi|choi tro gi|tro gi (vui|hay|choi)|co (tro|game) nao|(tro|game) (gi|nao) (cho |choi )?\w+ (nguoi|dua)|chan qua|buon chan|goi y tro|co gi (vui|choi))\b/.test(plain) && plain.split(' ').length <= 14) return goiY(plain);
        if (/\b(dung|khong|hong) (mo|vao|choi)\b/.test(plain)) return null;
        if (!coTen && plain.split(' ').length <= 9) {
            const y = Y_DINH.find(([re]) => re.test(plain));
            if (y) return { loai: 'goi-y', ids: y[1], nguoi: 0, doan: true };
        }

        // Mã phòng đọc bằng giọng hay ra "12 34 567"
        const ma = /\b(vao phong|ma phong|nhap ma)\b/.test(plain) ? (plain.match(/\d[\d ]{4,}\d/) || [''])[0].replace(/ /g, '') : '';
        if (ma.length === 6 || ma.length === 7) return { loai: 'mo', id: 'vaophong', ma };

        // "Lá họ hàng là lá gì" hỏi một lá bài, không phải cách chơi cả trò hay Đấu trí họ hàng: để Dê trả lời đúng lá đó.
        if (/\bla (ho hang|ngu nuong|quay xe|khach toi|doi gio)\b/.test(plain)) return null;
        if (!coTen) return null;
        const [ten, id, cau, , rest] = coTen;
        // Hỏi cách chơi: cho phép vài chữ thừa
        if (CACH.test(plain) && rest.length <= 2) return { loai: 'chi', id };
        // "Vào phòng kiểu gì, bà không rành": hỏi đường, đừng tự mở.
        if (VIEC[id].cach && /\b(kieu gi|lam sao|cach nao|the nao|khong ranh|hong ranh|ko ranh|khong biet|hong biet)\b/.test(plain)) return { loai: 'chi', id };
        // Lệnh mở: câu gần như chỉ có động từ và tên trò. Câu dài là chuyện trò.
        if (rest.length === 0 && (MO.test(plain) || cau.split(' ').length <= ten.split(' ').length + 2)) return { loai: 'mo', id };
        if (rest.length <= 1 && /^(de loc |de oi |de )?(mo|vao|dan|dua|chuyen|cho|coi|kiem|bat)\b/.test(plain)) return { loai: 'mo', id };
        return null;
    }

    /** Đang chờ đáp có hay không: true, false, hoặc null nếu là chuyện khác. */
    function dongY(text) {
        const plain = fold(text);
        if (/^(khong|ko|k|hong|khoi|hok|thoi|huy|khoan|dung|chua|no|de sau|bo di|khong can|cha)( \w+){0,3}$/.test(plain)) return false;
        if (/^(co|u|ua|uh|um|uhm|o|ok|oke|okay|duoc|dong y|yes|chot|vang|da|dung roi|dung vay|mo di|mo luon|lam di|di|mo|choi luon|choi di|trien|quat|len luon|chien)( \w+){0,3}$/.test(plain)) return true;
        return null;
    }

    /** Những mục được nhắc tên trong câu, để gửi kèm cho AI đúng phần luật cần dùng. */
    const nhacToi = text => [...new Set(cacTen(fold(text)).map(t => t[1]))];

    return { VIEC, hieu, dongY, fold, am, nhacToi };
})();
if (typeof module === 'object') module.exports = TroLyLenh;
