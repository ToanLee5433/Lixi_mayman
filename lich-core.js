// Lịch bóc Tết: ngày âm, can chi, tờ lịch nào còn chờ bóc và món sắm được. Không đụng tới trang để chạy thử được bằng node.
const LichCore = (() => {
    const INT = Math.floor, DR = Math.PI / 180, TZ = 7;
    const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
    const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
    const TET = '2027-02-06'; // mùng 1 Tết Đinh Mùi

    // ---------- Ngày tháng ----------
    const sang = (ms = Date.now()) => new Date(ms + TZ * 3600000).toISOString().slice(0, 10); // ngày ở Việt Nam
    const moc = iso => Date.parse(iso + 'T00:00:00Z');
    const cong = (iso, n) => new Date(moc(iso) + n * 864e5).toISOString().slice(0, 10);
    const cach = (tu, toi) => Math.round((moc(toi) - moc(tu)) / 864e5);
    const thu = iso => new Date(moc(iso)).getUTCDay(); // 0 là Chủ nhật
    const soNgayJulius = iso => INT(moc(iso) / 864e5) + 2440588;

    // ---------- Âm lịch Việt Nam (thuật toán thiên văn của Hồ Ngọc Đức, múi giờ +7) ----------
    function sochNew(k) {
        const T = k / 1236.85, T2 = T * T, T3 = T2 * T;
        let jd = 2415020.75933 + 29.53058868 * k + .0001178 * T2 - .000000155 * T3;
        jd += .00033 * Math.sin((166.56 + 132.87 * T - .009173 * T2) * DR);
        const M = 359.2242 + 29.10535608 * k - .0000333 * T2 - .00000347 * T3;
        const Mp = 306.0253 + 385.81691806 * k + .0107306 * T2 + .00001236 * T3;
        const F = 21.2964 + 390.67050646 * k - .0016528 * T2 - .00000239 * T3;
        let c = (.1734 - .000393 * T) * Math.sin(M * DR) + .0021 * Math.sin(2 * DR * M);
        c += -.4068 * Math.sin(Mp * DR) + .0161 * Math.sin(2 * DR * Mp) - .0004 * Math.sin(3 * DR * Mp);
        c += .0104 * Math.sin(2 * DR * F) - .0051 * Math.sin(DR * (M + Mp));
        c += -.0074 * Math.sin(DR * (M - Mp)) + .0004 * Math.sin(DR * (2 * F + M));
        c += -.0004 * Math.sin(DR * (2 * F - M)) - .0006 * Math.sin(DR * (2 * F + Mp));
        c += .0010 * Math.sin(DR * (2 * F - Mp)) + .0005 * Math.sin(DR * (2 * Mp + M));
        const tre = T < -11 ? .001 + .000839 * T + .0002261 * T2 - .00000845 * T3 - .000000081 * T * T3 : -.000278 + .000265 * T + .000262 * T2;
        return INT(jd + c - tre + .5 + TZ / 24);
    }
    function kinhDo(jdn) { // cung của mặt trời (0 đến 11) lúc đầu ngày
        const T = (jdn - .5 - TZ / 24 - 2451545) / 36525, T2 = T * T;
        const M = 357.52910 + 35999.05030 * T - .0001559 * T2 - .00000048 * T * T2;
        const L0 = 280.46645 + 36000.76983 * T + .0003032 * T2;
        const DL = (1.914600 - .004817 * T - .000014 * T2) * Math.sin(DR * M) + (.019993 - .000101 * T) * Math.sin(2 * DR * M) + .000290 * Math.sin(3 * DR * M);
        let L = (L0 + DL) * DR; L -= Math.PI * 2 * INT(L / (Math.PI * 2));
        return INT(L / Math.PI * 6);
    }
    function thang11(nam) {
        const k = INT((soNgayJulius(nam + '-12-31') - 2415021) / 29.530588853);
        const dau = sochNew(k);
        return kinhDo(dau) >= 9 ? sochNew(k - 1) : dau;
    }
    function viTriNhuan(a11) {
        const k = INT((a11 - 2415021.076998695) / 29.530588853 + .5);
        let truoc, i = 1, cung = kinhDo(sochNew(k + i));
        do { truoc = cung; i++; cung = kinhDo(sochNew(k + i)); } while (cung !== truoc && i < 14);
        return i - 1;
    }
    function amLich(iso) {
        const jd = soNgayJulius(iso), nam = Number(iso.slice(0, 4));
        const k = INT((jd - 2415021.076998695) / 29.530588853);
        let dau = sochNew(k + 1);
        if (dau > jd) dau = sochNew(k);
        let a11 = thang11(nam), b11 = a11, namAm;
        if (a11 >= dau) { namAm = nam; a11 = thang11(nam - 1); } else { namAm = nam + 1; b11 = thang11(nam + 1); }
        const lech = INT((dau - a11) / 29);
        let thang = lech + 11, nhuan = false;
        if (b11 - a11 > 365) {
            const nhuanO = viTriNhuan(a11);
            if (lech >= nhuanO) { thang = lech + 10; nhuan = lech === nhuanO; }
        }
        if (thang > 12) thang -= 12;
        if (thang >= 11 && lech < 4) namAm -= 1;
        return { ngay: jd - dau + 1, thang, nam: namAm, nhuan };
    }
    const tenThang = a => (a.thang === 1 ? 'Giêng' : a.thang === 12 ? 'Chạp' : String(a.thang)) + (a.nhuan ? ' nhuận' : '');
    const chuAm = a => `${a.ngay <= 10 ? 'Mùng ' : ''}${a.ngay} tháng ${tenThang(a)}`;
    const canChiNgay = iso => { const jd = soNgayJulius(iso); return CAN[(jd + 9) % 10] + ' ' + CHI[(jd + 1) % 12]; };
    const canChiNam = nam => CAN[(nam + 6) % 10] + ' ' + CHI[(nam + 8) % 12];
    const HOANG_DAO = ['110100101100', '001101001011', '110011010010', '101100110100', '001011001101', '010010110011'];
    const gioTot = iso => { const chi = (soNgayJulius(iso) + 1) % 12; return CHI.filter((_, i) => HOANG_DAO[chi % 6][i] === '1'); };
    const gioCua = chi => { const i = CHI.indexOf(chi); return `${(23 + i * 2) % 24}-${(1 + i * 2) % 24}h`; };

    // ---------- Đồ đón Tết: mỗi tờ lịch bóc được một món, theo thứ tự sắm sửa ----------
    const MON = [
        ['lixi', 'Phong bao', 'Có bao trước, ruột tính sau.'],
        ['hoadao', 'Cành đào', 'Đào bung nụ là cả xóm biết Tết tới.'],
        ['hoamai', 'Nhành mai', 'Mai nở đúng mùng một thì cả nhà được khen mát tay.'],
        ['lon', 'Heo đất', 'Nuôi cả năm, tới Tết mới dám hỏi thăm.'],
        ['xu', 'Đồng xu may mắn', 'Cất túi áo mới, đừng đem mua trà sữa.'],
        ['la', 'Lá dong', 'Rửa lá kỹ thì bánh mới thơm.'],
        ['nep', 'Gạo nếp', 'Ngâm từ đêm trước cho hạt dẻo.'],
        ['nhan', 'Đậu xanh, thịt ba chỉ', 'Nhân dày được khen, nhân mỏng bị nhắc tới rằm.'],
        ['noi', 'Nồi bánh', 'Canh bánh cả đêm, chuyện họ hàng kể chưa hết.'],
        ['banhchung', 'Bánh chưng', 'Bánh vuông nhớ đất, ăn tới mùng bảy.'],
        ['hatdua', 'Hạt dưa', 'Cắn một hạt, né một câu “bao giờ cưới”.'],
        ['denlong', 'Đèn lồng', 'Treo trước cửa cho xóm biết nhà có Tết.'],
        ['cam', 'Cam vàng', 'Ngọt nước cho khách tới chơi.'],
        ['duahau', 'Dưa hấu', 'Bổ ra đỏ au, cả năm đỏ.'],
        ['ca', 'Cá chép', 'Xe công tác của ông Táo, nhớ thả nhẹ tay.'],
        ['neu', 'Cây nêu', 'Dựng lên giữ nhà khi các Táo đi vắng.'],
        ['mam', 'Mâm bồng', 'Có mâm rồi mới bày được quả.'],
        ['chuoi', 'Nải chuối xanh', 'Ngửa ra như bàn tay đỡ lấy lộc.'],
        ['buoi', 'Bưởi', 'Tròn đầy như lời chúc của ông bà.'],
        ['mangcau', 'Mãng cầu', 'Chữ “cầu” mở đầu câu cầu vừa đủ xài.'],
        ['dua', 'Trái dừa', 'Đọc trại thành “vừa”: vừa đủ là vui.'],
        ['dudu', 'Đu đủ', 'Cái tên nói hộ: đủ ăn đủ mặc.'],
        ['xoai', 'Xoài', 'Đọc trại thành “xài”: xài thoải mái trong ngân sách.'],
        ['sung', 'Chùm sung', 'Sung túc, xin thêm chùm nữa.'],
        ['phatthu', 'Phật thủ', 'Thơm cả gian thờ.'],
        ['hong', 'Hồng đỏ', 'Hồng phát, hồng lên cả má.'],
        ['bau', 'Hồ lô', 'Giữ lộc trong bụng, không cho chạy.'],
        ['nen', 'Đèn bàn thờ', 'Thắp lên mời ông bà về ăn Tết.']
    ].map(([id, ten, loi]) => ({ id, ten, loi, hinh: `art/3d/h-${id}.webp?v=tro7` }));

    // ---------- Nội dung mỗi tờ ----------
    const CA_DAO = [
        'Thịt mỡ, dưa hành, câu đối đỏ,\nCây nêu, tràng pháo, bánh chưng xanh.',
        'Mùng một Tết cha,\nmùng hai Tết mẹ, mùng ba Tết thầy.',
        'Cu kêu ba tiếng cu kêu,\nTrông mau tới Tết dựng nêu ăn chè.',
        'Đầu năm mua muối,\ncuối năm mua vôi.',
        'Đói giỗ cha,\nno ba ngày Tết.',
        'Của cho không bằng cách cho.',
        'Lời chào cao hơn mâm cỗ.',
        'Ăn quả nhớ kẻ trồng cây.',
        'Uống nước nhớ nguồn.',
        'Chim có tổ, người có tông.',
        'Bán anh em xa,\nmua láng giềng gần.',
        'Một miếng khi đói\nbằng một gói khi no.',
        'Tháng Chạp là tháng trồng khoai,\nTháng Giêng trồng đậu, tháng hai trồng cà.',
        'Giàu nghèo ba mươi Tết mới hay.',
        'Tối như đêm ba mươi.'
    ];
    const NEN = [
        'Dọn một ngăn tủ. Một ngăn thôi, đừng tham.', 'Gọi cho ông bà, nghe kể chuyện cũ thêm lần nữa.', 'Nhắn một người lâu rồi chưa hỏi thăm.',
        'Lau bàn thờ, thay nước bình hoa.', 'Trả lại cái hộp nhựa mượn hàng xóm.', 'Hỏi mẹ món Tết mẹ thích nhất.',
        'Để dành tờ tiền mới cho mùng một.', 'Khen nồi thịt kho của ai đó thật to.', 'Rủ cả nhà chụp một tấm, khỏi cần áo đẹp.',
        'Đổi tiền lẻ trước khi cả nước cùng đổi.', 'Lọc đồ cũ: cho, giữ, bỏ.', 'Tưới cây mai, cây đào kẻo giận không nở.',
        'Cảm ơn người rửa chén.', 'Ghi món nợ ra giấy rồi trả cho nhẹ đầu.', 'Ngủ sớm một hôm để da đẹp đón Tết.'
    ];
    const KIENG = [
        'Hỏi người ta lương bao nhiêu.', 'Chào bằng câu “dạo này mập ra nha”.', 'Hứa giảm cân ngay trước Tết.',
        'Làm vỡ chén bát (khỏi bàn, ai cũng kiêng).', 'Giành điều khiển TV với ba.', 'Đòi lì xì lộ liễu. Muốn khéo thì gửi link.',
        'Để nước tới chân mới dọn nhà.', 'Ăn vụng mứt trước khi khách tới.', 'Chê quà người ta tặng.',
        'Thức lướt điện thoại tới sáng.', 'Cãi nhau chuyện mai đẹp hay đào đẹp.', 'Hỏi “bao giờ có người yêu”.',
        'Mở nắp hũ dưa hành đang muối dở.', 'Quên sạc điện thoại trước giờ chúc Tết.'
    ];
    const RIENG = { // những ngày có lệ riêng
        '2027-01-08': ['Mở tháng Chạp: ghi danh sách đồ cần sắm.', ''],
        '2027-01-30': ['Tiễn ông Công, ông Táo cho đàng hoàng.', 'Thả cá chép kèm cả túi ni lông.'],
        '2027-02-01': ['Đi tảo mộ, mời ông bà về ăn Tết.', ''],
        '2027-02-03': ['Gói bánh, đi chợ Tết, rinh đào mai.', ''],
        '2027-02-05': ['Ăn tất niên, đón giao thừa cùng nhau.', 'Để nhà cửa dở dang sang năm mới.'],
        '2027-02-06': ['Chúc Tết ông bà, mừng tuổi bằng hai tay.', 'Quét nhà đổ rác, nhiều nhà sợ đổ luôn lộc.'],
        '2027-02-07': ['Về thăm bên ngoại.', ''],
        '2027-02-08': ['Nhắn hoặc ghé thăm thầy cô cũ.', ''],
        '2027-02-12': ['Hạ nêu, cất đồ trang trí.', ''],
        '2027-02-20': ['Đi chùa hoặc ăn chay một bữa.', '']
    };
    const CHUC = [
        'Chúc cả nhà một ngày nhẹ nhàng. Tết này nhớ đủ mặt nha.',
        'Chưa tới năm mới nhưng chúc trước: mạnh khoẻ, vui vẻ, ví dày.',
        'Nhớ giữ ấm nha, Tết còn bao nhiêu món đang chờ.',
        'Chúc bạn việc xong trước Tết, tiền về trước giao thừa.',
        'Nay bóc lịch mà nhớ tới bạn. Năm mới gặp nhau một bữa nha.',
        'Chúc ba mẹ ăn ngon, ngủ tròn, khỏi lo gì hết.',
        'Chúc bạn năm tới ai hỏi “bao giờ” cũng có câu trả lời ngầu.',
        'Gửi trước một nụ cười, bao lì xì tính sau.',
        'Chúc nhà mình năm mới cơm lành canh ngọt, chuyện gì cũng nói được.',
        'Tết sắp tới rồi, đừng quên mình là người được thương.',
        'Chúc bạn một năm Đinh Mùi êm như lông dê, lộc nhiều như lá mai.',
        'Cuối năm bận mấy cũng nhớ ăn đúng bữa nha.'
    ];
    const chon = (list, iso, lech = 0) => list[(soNgayJulius(iso) + lech) % list.length];
    function to(iso) { // mọi thứ in trên tờ lịch của một ngày
        const am = amLich(iso), rieng = RIENG[iso];
        return {
            iso, am, chuAm: chuAm(am), ngay: Number(iso.slice(8)), thang: Number(iso.slice(5, 7)), nam: Number(iso.slice(0, 4)), thu: thu(iso),
            do_: thu(iso) === 0 || (am.thang === 1 && am.ngay <= 3) || iso.slice(5) === '01-01',
            canChi: canChiNgay(iso), namAm: canChiNam(am.nam), gio: gioTot(iso), caDao: chon(CA_DAO, iso),
            nen: rieng?.[0] || chon(NEN, iso), kieng: rieng?.[1] || chon(KIENG, iso, 3), chuc: chon(CHUC, iso, 5),
            conTet: cach(iso, TET)
        };
    }

    // ---------- Sổ bóc lịch ----------
    const BU = 6; // bỏ lỡ thì được bóc bù tối đa sáu tờ, không mất gì
    const laNgay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(moc(s));
    function so(raw, homNay) {
        const da = [...new Set(Array.isArray(raw?.da) ? raw.da.filter(laNgay) : [])].sort();
        const tu = laNgay(raw?.tu) && raw.tu <= homNay ? raw.tu : da[0] && da[0] <= homNay ? da[0] : homNay;
        return { tu, da };
    }
    function choBoc(state, homNay) { // các tờ còn chờ, cũ nhất trước
        const s = so(state, homNay), dau = cach(s.tu, homNay) > BU ? cong(homNay, -BU) : s.tu;
        const list = [];
        for (let d = dau; d <= homNay; d = cong(d, 1)) if (!s.da.includes(d)) list.push(d);
        return list;
    }
    function boc(state, homNay) { // bóc tờ cũ nhất còn chờ
        const s = so(state, homNay), ngay = choBoc(s, homNay)[0];
        if (!ngay) return { state: s, ngay: null, mon: null };
        const mon = MON[s.da.length] || null;
        s.da = [...s.da, ngay].sort();
        return { state: s, ngay, mon, du: s.da.length === MON.length };
    }
    const soMon = state => Math.min(MON.length, Array.isArray(state?.da) ? state.da.length : 0);

    return { TET, BU, MON, CHUC, sang, cong, cach, thu, amLich, chuAm, tenThang, canChiNgay, canChiNam, gioTot, gioCua, to, so, choBoc, boc, soMon };
})();
if (typeof module !== 'undefined') module.exports = LichCore;
