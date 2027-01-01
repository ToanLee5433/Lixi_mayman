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
        tienlen: { ten: 'Tiến lên', hoi: 'tienlen', goi: 'tien len|tien len mien nam|danh tien len|tlmn', cach: 'Mỗi người 13 lá, ai hết bài trước thì thắng. Đánh lá lẻ, đôi, ba, tứ quý, sảnh hay đôi thông; người sau phải ra cùng kiểu mà lớn hơn, không thì bỏ lượt. Heo to nhất nhưng coi chừng bị chặt nha!' },
        lacuoi: { ten: 'Lá Cuối', hoi: 'lacuoi', goi: 'la cuoi|choi la cuoi|uno', cach: 'Mỗi người 7 lá. Đánh lá cùng màu hoặc cùng số với lá trên chiếu, không có thì rút. Còn đúng một lá phải hô “Lá cuối!”, quên mà bị bắt là rút thêm 2 lá.' },
        chencho: { ten: 'Chen Chợ Tết', hoi: 'chencho', goi: 'chen cho|chen cho tet|di cho tet', cach: 'Mỗi phiên ai cũng chọn một lá bước từ 1 tới 6 rồi chọn chỗ tới, cả bàn lật cùng lúc. Tới sạp một mình thì được hàng, đụng nhau thì ai đi ít bước hơn được. Gom đủ mâm, đủ bánh, đủ lộc là thắng.' },
        phao: { ten: 'Nổ Như Pháo', hoi: 'phao', goi: 'no nhu phao|tro noi xao|noi xao|no phao', cach: 'Úp bài hoặc lắc bầu cua rồi chém gió. Ai nghi thì hô “Xạo!”. Người bị bắt xạo, hoặc bắt trật, phải châm dây pháo giữa mâm: trong ống có đúng một quả đùng.' },
        duxuan: { ten: 'Du xuân rước lộc', hoi: 'duxuan', goi: 'du xuan|ruoc loc|xin xam|du xuan ruoc loc', cach: 'Đi một vòng làng đêm giao thừa: qua tam quan, dâng nhang, thỉnh chuông, xin chữ, bốc xăm rồi xin lửa ở đình và che gió rước về nhà. Cứ đi theo chỗ sáng là tới.' },
        dechay: { ten: 'Mẹ đếm tới ba!', hoi: 'dechay', goi: 'me dem toi ba|me dem|me duoi|tron me|de chay|de chay tet|cho de chay', cach: 'Vuốt trái phải để đổi làn, vuốt lên để nhảy, vuốt xuống để trượt (máy tính thì dùng phím mũi tên). Nhặt xu, né chướng ngại, né cả dép mẹ ném. Vấp là mẹ bắt đầu đếm đó!' },
        vedoan: { ten: 'Vẽ đoán Tết', hoi: 'vedoan', goi: 'tam sao that ban|tam sao|thi ve|ve doan|ve doan tet|ve va doan|doan hinh', cach: 'Chơi một mình: vẽ theo đề, Dê đoán; bấm Xong khi vẽ đủ. Chơi cả nhà: một người vẽ, mọi người gõ câu đoán, đoán nhanh thì điểm cao. Còn có Tam sao thất bản, Thi vẽ bầu chọn và Dê giả.' },
        gopqua: { ten: 'Gộp quả', hoi: 'gopqua', goi: 'gop qua|tha qua|gop trai cay', cach: 'Kéo để ngắm, thả tay cho quả rơi. Hai quả giống nhau chạm nhau thì thành quả to hơn, từ hạt dưa gộp lên tới Dê Lộc. Đừng để tràn mâm.' },
        nguphuc: { ten: 'Săn Ngũ Phúc', hoi: 'nguphuc', goi: 'ngu phuc|san ngu phuc', cach: 'Mỗi ngày vào mở bao, gom đủ năm chữ Phú, Quý, Thọ, Khang, Ninh để đổi một mâm mới cho trò Gộp quả.' },
        baucua: { ten: 'Bầu cua', hoi: 'baucua', goi: 'bau cua|bau cua tom ca|lac bau cua', cach: 'Chạm vào con muốn đặt hạt dưa rồi bấm Lắc bát. Ra một con ăn một, hai con ăn hai, ba con ăn ba. Có bà con ngồi chung chiếu và việc xin lộc để lên danh hiệu. Hạt dưa chỉ để vui thôi nha.' },
        loto: { ten: 'Lô tô', hoi: 'loto', goi: 'lo to|choi lo to|loto', cach: 'Mỗi người lấy một vé trên máy mình. Có người gọi số thì đánh dấu, đủ năm số một hàng thì hô “Kinh!” rồi dò lại trên bảng. Chơi một mình có số ruột, báo số đang chờ và sổ Kinh.' },
        oanquan: { ten: 'Ô ăn quan', hoi: 'oanquan', goi: 'o an quan|an quan', cach: 'Chọn một ô dân bên mình rồi chọn chiều để rải từng viên. Hết sỏi mà sau đó là một ô trống thì ăn ô kế tiếp. Ai gom nhiều dân quan hơn thì thắng.' },
        dovui: { ten: 'Đố vui Tết', hoi: 'dovui', goi: 'do vui|do vui tet|cau do', cach: 'Leo năm tầng mâm, mỗi tầng năm câu, đúng ba câu là lên. Có trợ giúp và đề mỗi ngày. Chơi chung thì cả bàn thi xem ai đáp đúng và nhanh.' },
        nhip: { ten: 'Đọc theo nhịp', hoi: 'nhip', goi: 'doc theo nhip|liu luoi|doc nhanh', cach: 'Trống đánh tới đâu, hình sáng tới đó, bạn đọc to đúng nhịp. Nhịp dồn dần, líu lưỡi thì tự bấm và chịu phạt của bà nội. Có thêm luật đọc ngược, Dê kêu Be, úp hình và bộ tên người nhà.' },
        nguqua: { ten: 'Mâm ngũ quả', hoi: 'nguqua', goi: 'mam ngu qua|ngu qua|bay mam', cach: 'Khách dặn gì thì bày quả đúng ý đó rồi bấm Dâng mâm, có 12 khách và đơn mỗi ngày. Thích thì chuyển sang Bày tự do để bày theo miền và tải ảnh.' },
        xinchu: { ten: 'Xin chữ ông đồ', hoi: 'xinchu', goi: 'xin chu|ong do|xuong chu|thu phap|viet chu', cach: 'Chọn chữ, ông đồ viết từng nét cho xem; muốn thì tự tô theo. Xong lưu ảnh về treo.' },
        phaohoa: { ten: 'Bắn pháo hoa', hoi: 'phaohoa', goi: 'phao hoa|ban phao hoa|ban phao', cach: 'Chạm lên trời là pháo nổ, gõ tên ai đó để viết lên trời. Muốn đua tài thì vào Đêm hội: pháo bay lên, chạm đúng lúc vòng sáng khép lại, ba đêm khó dần.' },
        lich: { ten: 'Lịch Tết', hoi: 'lich', goi: 'lich tet|lich|xem lich|ngay tet' },
        boclich: { ten: 'Bóc lịch', hoi: 'boclich', goi: 'boc lich|lich boc|boc to lich' },
        thiep: { ten: 'Quầy thiệp', tet: 'card', goi: 'thiep|lam thiep|quay thiep|viet thiep|thiep chuc tet' },
        que: { ten: 'Gieo quẻ', tet: 'fortune', goi: 'que|gieo que|xin que|que hom nay|boi que' },
        thuthach: { ten: 'Thử thách 30 giây', tet: 'challenge', goi: 'thu thach' },
        huongdan: { ten: 'Cách chơi của web', tet: 'guide', goi: 'huong dan|cach dung web|huong dan web' },
        caidat: { ten: 'Tuỳ chỉnh', tet: 'settings', goi: 'cai dat|tuy chinh|am thanh|che do nhe' },
        riengtu: { ten: 'Thông tin của bạn', tet: 'riengtu', goi: 'rieng tu|thong tin cua toi' },
        anh: { ten: 'Tiệm ảnh Tết', bam: '#open-photo', goi: 'tiem anh|tiem anh tet|ghep anh|ghep mat|chup anh tet' },
        hohang: { ten: 'Đấu trí họ hàng', deloc: 'hohang', goi: 'dau tri|dau tri ho hang|ho hang|phong tap', cach: 'Cô dì chú bác hỏi xoáy năm câu, bạn gõ câu đáp. Dê chấm điểm lễ phép, độ hài và cú lái.' },
        chiso: { ten: 'Chỉ số Tết', deloc: 'chiso', goi: 'chi so|chi so tet|the chi so' },
        ve: { ten: 'Vè theo tên', deloc: 've', goi: 've theo ten|lam ve|doc ve|ve tet' },
        taophong: { ten: 'Tạo phòng lì xì', bam: '#btn-role-host', home: true, hoiLai: true, goi: 'tao phong|mo phong|tao phong li xi|lam phong|mo phong li xi|phat li xi|lap phong', cach: 'Bấm Tạo phòng, đăng nhập, đặt tên và giải thưởng rồi gửi mã cho cả nhà. Cả nhà quay, bốc hay cào, còn bạn cười tươi xót ví. Web không chuyển tiền, chủ phòng tự trao.' },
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

    // Tên dài khớp trước: "phao hoa" không bị hiểu thành "phao".
    const goiTen = Object.entries(VIEC).flatMap(([id, v]) => v.goi.split('|').map(t => [t, id])).sort((a, b) => b[0].length - a[0].length);
    const timViec = plain => goiTen.find(([t]) => (' ' + plain + ' ').includes(' ' + t + ' '));

    const MO = /\b(mo|vao|choi|toi|den|qua|sang|chuyen|bat|dan|dua|cho xem|xem|lam|di)\b/;
    const CACH = /\b(cach choi|choi sao|choi the nao|choi nhu the nao|choi kieu gi|choi ra sao|luat choi|luat|huong dan|chi cach|chi cho|day|cach|la tro gi|la gi|the nao|lam sao|sao$|kieu gi$|ra sao$)\b/;
    const DEM = new Set(('de loc oi a ạ nha nhe nhi voi nao di giup ho cho toi minh to tui ban em anh chi con chau bac co chu cai tro game man muc phan trang ti xiu muon thu duoc khong dc ko k hong luon ngay gio bay mot choi mo vao toi den qua sang chuyen bat dan dua xem lam ' +
        'cach sao the nhu kieu gi ra luat huong day la tro chi').split(' '));
    // Bỏ tên việc vừa khớp, cả những tên khác của chính việc đó ("xin chữ ông đồ"), rồi xem còn lại chữ gì.
    const thua = (plain, id) => VIEC[id].goi.split('|').sort((a, b) => b.length - a.length)
        .reduce((s, t) => s.replace(' ' + t + ' ', ' '), ' ' + plain + ' ').split(' ').filter(w => w && !DEM.has(w));

    /**
     * Nghe ra lệnh trong một câu. Trả về null nếu đó là chuyện trò (để Dê trả lời).
     * { loai: 'mo' | 'chi' | 'goi-y' | 'giup' | 'tien' | 'im' | 'tat-tieng' | 'bat-tieng', id, ma }
     */
    function hieu(text) {
        const plain = fold(text);
        if (!plain) return null;
        if (/\b(chuyen khoan|chuyen tien|chuyen cho|ck cho|banking|nap tien|rut tien|so tai khoan|stk|ma otp)\b/.test(plain)) return { loai: 'tien' };
        if (/^(de )?(im|im di|nin|nin di|dung noi|thoi noi|suyt|stop)$/.test(plain)) return { loai: 'im' };
        if (/\b(tat tieng|tat giong|dung doc|khoi doc) ?(de|cua de)?\b/.test(plain) && plain.length < 30) return { loai: 'tat-tieng' };
        if (/\b(bat tieng|bat giong|doc len) ?(de|cua de)?\b/.test(plain) && plain.length < 30) return { loai: 'bat-tieng' };
        if (/\b(de (lam|biet) (duoc )?(gi|nhung gi)|ban (lam|biet) duoc gi|giup duoc gi)\b/.test(plain)) return { loai: 'giup' };
        if (/\b(choi gi|tro gi (vui|hay)|chan qua|buon chan|ca nha choi gi|goi y tro)\b/.test(plain)) return { loai: 'goi-y' };
        if (/\b(dung|khong) (mo|vao|choi)\b/.test(plain)) return null;

        // Mã phòng đọc bằng giọng hay ra "12 34 567"
        const ma = /\b(vao phong|ma phong|nhap ma)\b/.test(plain) ? (plain.match(/\d[\d ]{4,}\d/) || [''])[0].replace(/ /g, '') : '';
        if (ma.length === 6 || ma.length === 7) return { loai: 'mo', id: 'vaophong', ma };

        const found = timViec(plain);
        if (!found) return null;
        const [ten, id] = found, rest = thua(plain, id);
        // Hỏi cách chơi: cho phép vài chữ thừa
        if (CACH.test(plain) && rest.length <= 2) return { loai: 'chi', id };
        // Lệnh mở: câu gần như chỉ có động từ và tên trò. Câu dài là chuyện trò.
        if (rest.length === 0 && (MO.test(plain) || plain.split(' ').length <= ten.split(' ').length + 2)) return { loai: 'mo', id };
        if (rest.length <= 1 && /^(de oi |de )?(mo|vao|dan|dua|chuyen|cho)\b/.test(plain)) return { loai: 'mo', id };
        return null;
    }

    /** Đang chờ đáp có hay không: true, false, hoặc null nếu là chuyện khác. */
    function dongY(text) {
        const plain = fold(text);
        if (/^(khong|ko|k|thoi|huy|khoan|dung|chua|no|de sau|bo di|khong can)( \w+){0,3}$/.test(plain)) return false;
        if (/^(co|u|uh|um|uhm|ok|oke|okay|duoc|dong y|yes|chot|vang|da|dung roi|mo di|mo luon|lam di|di|mo|choi luon|chien)( \w+){0,3}$/.test(plain)) return true;
        return null;
    }

    return { VIEC, hieu, dongY, fold };
})();
if (typeof module === 'object') module.exports = TroLyLenh;
