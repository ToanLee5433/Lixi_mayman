// Vẽ đoán Tết: từ ngữ, luật bàn, nét vẽ gọn và "con mắt" của Dê Lộc. Không đụng tới giao diện nên chạy được bằng node.
// Mạng nhận hình học từ bộ Quick, Draw! của Google (giấy phép CC BY 4.0). Mọi tính toán nằm trên máy người chơi.
const VeNao = (() => {
    const LOP = 'quả táo|quả chuối|quả dứa|dưa hấu|chùm nho|quả dâu|quả lê|cà rốt|củ hành|cây nấm|bánh mì|bánh kem|cây kem|bánh vòng|bánh pizza|con cá|con cua|con tôm|cá mập|bạch tuộc|con chim|con vịt|con mèo|con chó|con lợn|con bò|con ngựa|con cừu|con khỉ|con chuột|con thỏ|con rắn|con hổ|con rồng|con voi|ốc sên|con bướm|con ong|con nhện|con ếch|bông hoa|cái cây|chiếc lá|mặt trời|mặt trăng|ngôi sao|đám mây|trời mưa|tia chớp|ngọn núi|lửa trại|ngôi nhà|cánh cửa|cây nến|bóng đèn|bộ trống|đàn ghi ta|đồng hồ|điện thoại|cái tivi|máy ảnh|phong bì|quyển sách|bút chì|cái kéo|chìa khoá|cái ô|cái ghế|cái giường|cái bàn|ấm trà|cái cốc|chai rượu|cái nĩa|cái muỗng|con dao|cây chổi|chiếc giày|cái mũ|áo thun|cái quần|mắt kính|chiếc tất|xe đạp|xe máy|ô tô|xe buýt|máy bay|trực thăng|thuyền buồm|tàu hoả|bộ ria mép|mặt cười|con mắt|bàn tay|bàn chân|cái thang|khinh khí cầu|kim cương|vương miện'.split('|');
    // Đề cho cả bàn, mỗi dòng một mức. Ba mức đầu chỉ là một đồ vật, con vật hay món ăn, vẽ vài nét là nhận ra.
    // Mức thứ tư (việc làm, cảnh, người, chuyện) chỉ ra khi chủ bàn chọn đề Khó. Sau dấu / là cách gọi khác cũng được tính đúng.
    const DE = [
        'bánh chưng|lì xì/bao lì xì/phong bao|dưa hấu|hoa mai/mai vàng|hoa đào|đèn lồng/lồng đèn|nón lá|pháo hoa/pháo bông|mặt trăng|con gà|con heo/con lợn|con mèo|con cá|con voi|con rắn|con chuột|con chó|chùm nho|quả chuối/nải chuối|quả dứa/trái thơm/khóm|đôi đũa|cái quạt|xe đạp|ngôi nhà|cái dù/cây dù/cái ô|đôi dép|ly trà/tách trà/cốc trà|cái trống|bông sen/hoa sen|cây dừa|ti vi/tivi|điện thoại|cái nồi|chảo|bánh mì|kem|con vịt|quả trứng|ngôi sao|mặt trời|cái ghế|cái bàn|đồng xu|bong bóng/bóng bay|thuyền|cây nến|quả táo|cái kéo|chìa khoá|cái mũ/cái nón|con cua|con bướm|đám mây|cây nấm|con mắt|bàn tay|trái tim|quả bóng|cái giường|cánh cửa|quyển sách/cuốn sách|bóng đèn|cái thang|con ốc sên/ốc sên|cà rốt/củ cà rốt|lá cờ|bánh kem/bánh sinh nhật',
        'bánh tét|con dê|con trâu|con rồng|con khỉ|con ngựa|con cọp/con hổ|quả bưởi|quả xoài|áo dài|cái chổi/cây chổi|xe máy/honda|tô phở/phở|heo đất/ống heo|máy bay|tàu hoả/xe lửa|kính mát/kính râm|bình hoa/lọ hoa|cây quất/cây tắc|cá chép|nhang/cây hương|xe buýt|cột cờ|cây tre|trà sữa|diều/con diều|micro|máy ảnh|vali|cái cân|tủ lạnh|nồi cơm điện|máy giặt|đồng hồ|lịch treo tường/tờ lịch|gương/cái kiếng|con đom đóm|xương cá|mũ bảo hiểm|khẩu trang|con thỏ|con ếch|con ong|con nhện|con tôm|con rùa|cái cây|chiếc lá|ngọn núi|cái quần|áo thun|chiếc giày|chiếc tất/đôi vớ|cái nĩa|cái muỗng/cái thìa|con dao|bút chì|phong bì|ấm trà/ấm nước|chai rượu|ô tô/xe hơi',
        'cây nêu|mâm ngũ quả|đầu lân/đầu sư tử|xích lô|đu quay|con công|bạch tuộc|cá mập|hươu cao cổ|sư tử|chim cánh cụt|cá sấu|con kiến|cá heo|xe cứu hoả/xe chữa cháy|xe cứu thương|xe tải|xe tăng|trực thăng|khinh khí cầu|tên lửa|tàu ngầm|cối xay gió|đàn ghi ta|đàn bầu|đàn piano|kính hiển vi|kính thiên văn|la bàn|đồng hồ cát|vương miện|kim cương|người tuyết|cái lều|cái võng|cầu trượt/cầu tuột|xích đu|cái búa|bàn chải đánh răng|cái lược|ống nhòm|tai nghe|máy may|bàn ủi/bàn là|máy sấy tóc|cái phễu|mỏ neo|ngọn hải đăng|con gấu|gấu trúc|con sóc|con nhím|lạc đà|ngựa vằn|cú mèo|đèn pin|quả chuông|ổ khoá|giày cao gót|kính lúp|bình tưới cây|cái xẻng|cần câu|ván trượt',
        'mứt dừa|giò lụa/chả lụa|bún bò|nước mía|bánh xèo|kẹo kéo|loa kẹo kéo/loa thùng|câu đối|cờ tướng|bầu cua|lô tô|lư hương|cà phê sữa đá|gỏi cuốn|nem rán/chả giò|xôi gấc|thịt kho trứng/thịt kho|tò he|cổng làng|giếng nước|cái bẫy chuột|múa lân|ông đồ|bà nội|chợ hoa|dưa hành|củ kiệu|nồi bánh chưng|hạt dưa|chùa|bàn thờ|hồ gươm|cầu rồng|chợ nổi|ruộng bậc thang|rau muống|vé số|kẹt xe|bao giờ cưới/khi nào cưới|ngủ nướng|rửa chén/rửa bát|quét nhà|gói bánh|đếm tiền|tăng cân|giao thừa|xông đất/xông nhà|chúc tết|hái lộc|xin xăm/xin quẻ|về quê|say xe|hát karaoke/karaoke|chụp ảnh gia đình|selfie/tự sướng|cãi nhau|ngáy|đau bụng|trốn việc|thả thính|ế|đám cưới|họ hàng|mẹ chồng|con nhà người ta|thưởng tết|hết tiền/cháy túi|rụng tóc|mất ngủ|đòi nợ|trốn nợ|đi chợ|nhảy lò cò|bịt mắt bắt dê|kéo co|đánh đu|nhảy dây|câu cá|leo cột mỡ|trượt chân|té xe|mưa phùn|gió mùa/gió mùa đông bắc|sương mù|táo quân/ông táo|thằng cuội/chú cuội|thánh gióng|sơn tinh thủy tinh|tấm cám|thạch sanh|chị hằng|ma|người ngoài hành tinh|siêu nhân|cướp biển|ông già noel|tàng hình|nằm mơ|mơ thấy tiền|đứng hình|quê độ'
    ].map(d => d.split('|').map(t => t.split('/')));
    const LOAI = /^(con|cai|cay|qua|trai|chiec|cu|bong|hoa|doi|to|ly|chum|nai|canh|ngoi|mieng|to|dam|be|chu|ong|quyen|toa) (?=\S)/;
    const boDau = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
    const gon = t => { const s = boDau(t); return s.replace(LOAI, '').replace(/ /g, '') || s; }; // "con cua", "Cua", "CON CUA!" là một
    const khoa = t => boDau(t).replace(/ /g, '');
    const vanAi = new Map(); DE.flat().forEach(tu => tu.forEach(t => { vanAi.set(khoa(t), tu[0]); if (!vanAi.has(gon(t))) vanAi.set(gon(t), tu[0]); }));
    // Cùng một thứ mà Bắc, Trung, Nam gọi khác nhau. Thay trên chữ còn dấu, để "hổ" không lẫn với "hồ".
    const VUNG = 'heo,lợn|chén,bát|ly,cốc,li|muỗng,thìa|nĩa,dĩa|nón,mũ|dù,ô|bông,hoa|trái,quả|bắp,ngô|đậu phộng,lạc|cọp,hổ|ô tô,xe hơi|xe lửa,tàu hoả,tàu hỏa|kiếng,kính|nhang,hương|phong bì,bao thư|vớ,tất|đèn cầy,nến|cây viết,cây bút|mè,vừng|xà bông,xà phòng|té,ngã|bánh tráng,bánh đa|thuyền,ghe|mền,chăn|quẹt,diêm'.split('|').map(n => n.split(','));
    const doiVung = t => { // mọi cách gọi của một từ, thay mỗi nhóm một lượt
        let ds = [` ${t.toLowerCase().normalize('NFC')} `];
        for (const nhom of VUNG) for (const x of [...ds]) for (const a of nhom) { const tim = a === 'ô' ? / ô (?!tô )/ : ` ${a} `; if (x.search(tim) >= 0) for (const b of nhom) if (b !== a) ds.push(x.replace(tim, ` ${b} `)); }
        return ds.slice(1, 40).map(x => x.trim());
    };
    { const them = new Map(); DE.flat().forEach(tu => tu.forEach(t => doiVung(t).forEach(x => [khoa(x), gon(x)].forEach(k => { if (!vanAi.has(k)) them.set(k, them.has(k) && them.get(k) !== tu[0] ? '' : tu[0]); })))); them.forEach((tu, k) => { if (tu) vanAi.set(k, tu); }); }
    // Chữ đệm quen miệng: "chắc là con gà đó nha" vẫn là "con gà". Xét trên chữ còn dấu, để "nhà" không bị coi là "nha".
    const DAU = /^(?:(?:chắc chắn|chắc|chac|có lẽ|hình như|hinh nhu|có phải|co phai|phải|chẳng lẽ|là|la) )+/, DUOI = /(?: (?:đúng không|dung khong|phải không|phai khong|đúng ko|phải ko|đúng hông|không|khong|ko|hông|hả|đó|đấy|nha|nhé|nhe|nè|á|ạ|vậy|chứ|luôn|rồi))+$/;
    const sach = t => String(t).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    const tra = t => vanAi.get(khoa(t)) || vanAi.get(gon(t));
    /** Gõ trượt một chữ ở từ dài: thiếu, dư hoặc đảo hai chữ cạnh nhau. Đổi hẳn sang chữ khác thì không tính ("đau lưng" không phải "đau bụng"). */
    function truot(a, b) {
        if (a.length === b.length) { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i < a.length - 1 && a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); }
        const [ngan, dai] = a.length < b.length ? [a, b] : [b, a]; if (dai.length - ngan.length !== 1) return false; let i = 0; while (i < ngan.length && ngan[i] === dai[i]) i++; return ngan.slice(i) === dai.slice(i + 1);
    }
    const daTra = new Map();
    function doanRa(t) {
        const s = boDau(t), bo = boDau(sach(t).replace(DAU, '').replace(DUOI, '')); let ra = tra(s) || (bo && bo !== s && tra(bo));
        if (!ra) { const k = (bo || s).replace(/ /g, ''); if (k.length >= 7) { const ung = new Set(); for (const [q, tu] of vanAi) if (q.length >= 7 && truot(k, q)) ung.add(tu); if (ung.size === 1) [ra] = ung; } }
        return ra || s;
    }
    /** Đưa câu đoán về tên chính của từ, để máy nào cũng tính ra cùng một mã. */
    const chuan = t => { const c = String(t ?? ''); let ra = daTra.get(c); if (ra === undefined) { if (daTra.size > 500) daTra.clear(); daTra.set(c, ra = tra(c) || doanRa(c)); } return ra; };
    // Đúng được một chữ có nghĩa (bỏ qua "con", "cái", "quả"...), ví dụ "bánh tét" khi đề là "bánh chưng".
    const chuChinh = t => boDau(t).split(' ').filter(c => c.length > 2 && !LOAI.test(c + ' x'));
    const chungChu = (doan, tu) => { const b = new Set(chuChinh(tu)); return chuan(doan) !== chuan(tu) && chuChinh(doan).some(c => b.has(c)); };
    const muc = tu => { const g = DE.findIndex(d => d.some(t => t[0] === tu)); return g < 0 ? 0 : g; };
    function cach(a, b) { // số chữ phải sửa để a thành b
        let h = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(h[j] + 1, n[j - 1] + 1, h[j - 1] + (a[i - 1] !== b[j - 1])); h = n; }
        return h[b.length];
    }
    const gan = (doan, tu) => { const a = gon(doan), b = gon(tu); return a.length > 2 && b.length > 2 && a !== b && (cach(a, b) <= (b.length > 6 ? 2 : 1) || (a.length > 3 && (b.includes(a) || a.includes(b)))); };
    async function maHoa(muoi, tu) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(muoi + '|' + chuan(tu))); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
    const goiY = tu => tu.split(' ').map(t => [...t].length).join(' ');
    const rng = s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const hash = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
    /** Ba từ để người vẽ chọn, mức sau khó hơn mức trước, tránh những từ đã ra. kho: chủ bàn chọn đề Khó. */
    const baTu = (R = Math.random, tranh = [], kho = false) => DE.slice(kho ? 1 : 0, kho ? 4 : 3).map(d => { const con = d.filter(t => !tranh.includes(t[0])), ds = con.length ? con : d; return ds[Math.floor(R() * ds.length)][0]; });

    // ---------- Luật bàn: mọi máy tự tính cùng một pha từ dữ liệu chung ----------
    // NHIP: nhịp chơi chủ bàn chọn (giây vẽ mỗi lượt), ghi vào van.t. T là giờ của ván không ghi nhịp.
    const T = 80, CHON = 15, LO = 7, MO = 4, NHIP = { nhanh: ['Nhanh', 90], vua: ['Thoải mái', 150], tha: ['Thong thả', 210] };
    // Đề càng khó càng được thêm giờ (tối đa 300 giây).
    const giayDe = (t, muc) => Math.min(300, Math.round(t * [1, 1.25, 1.5, 1.75][muc] || t));
    const soLuot = nguoi => Math.min(24, nguoi * (nguoi <= 2 ? 3 : nguoi <= 5 ? 2 : 1));
    function pha(data, now, roiLuc = 0) { // roiLuc: lúc máy này thấy người vẽ biến mất
        const v = data.van; if (!v) return { p: 'cho' };
        const ghe = data.ghe || {}, ngoi = Object.keys(ghe).filter(i => ghe[i].r === v.r && ghe[i].o === 1).map(Number).sort((a, b) => a - b), n = v.n || 1, tong = v.t || T; // lượt có ghi x (giây theo độ khó của đề) thì theo x
        const l = data.luot && Math.floor(data.luot.k / 100) === v.r ? data.luot : null;
        const chon = (i, luc, dau) => { const tre = Math.max(0, Math.floor((now - luc) / (CHON * 1000))), g = ngoi.length ? ngoi[(dau + tre) % ngoi.length] : -1; return { p: 'chon', i, k: v.r * 100 + i, g, con: Math.max(0, luc + (tre + 1) * CHON * 1000 - now), ngoi, n }; };
        if (!l) return now < v.b + MO * 1000 ? { p: 'mo', con: v.b + MO * 1000 - now, ngoi, n, i: 0 } : ngoi.length < 2 && now > v.b + 12000 ? { p: 'het', i: 0, ngoi, n } : chon(0, v.b + MO * 1000, Math.max(0, ngoi.findIndex(j => j >= v.s % 8)));
        const i = l.k % 100, tr = data.trung?.[l.k] || {}, doan = ngoi.filter(j => j !== l.g && ghe[j].h !== l.k), du = doan.length > 0 && doan.every(j => tr[j]);
        const dai = l.x || tong; let het = l.b + dai * 1000; if (du) het = Math.min(het, Math.max(...doan.map(j => tr[j])) + 900); if (roiLuc && !ngoi.includes(l.g)) het = Math.min(het, roiLuc);
        const chung = { i, k: l.k, g: l.g, ngoi, n, trung: tr, h: l.h, d: l.d, b: l.b, tong: dai };
        if (now < het) return { ...chung, p: 've', con: het - now, qua: now - l.b, du };
        if (now < het + LO * 1000) return { ...chung, p: 'lo', con: het + LO * 1000 - now, du };
        if (i >= n - 1 || ngoi.length < 2) return { ...chung, p: 'het' };
        const ke = ngoi.findIndex(j => j > l.g); return chon(i + 1, het + LO * 1000, ke < 0 ? 0 : ke);
    }
    // Đoán càng sớm càng nhiều điểm, tính theo phần giờ còn lại nên nhịp nào cũng cùng thang điểm (50 tới 130).
    const diemDoan = (bat, luc, tong = T) => 50 + Math.max(0, Math.round(T * (1 - (luc - bat) / 1000 / tong)));

    // ---------- Nét vẽ gửi đi: toạ độ 0..1023, mỗi điểm bốn chữ ----------
    const C = '0123456789abcdefghijklmnopqrstuv', so = x => { const v = Math.max(0, Math.min(1023, Math.round(x))); return C[v >> 5] + C[v & 31]; };
    const goiDiem = ds => ds.map(p => so(p[0]) + so(p[1])).join('');
    const moDiem = s => { const o = []; for (let i = 0; i + 3 < s.length; i += 4) { const a = [...s.slice(i, i + 4)].map(c => C.indexOf(c)); if (a.some(x => x < 0)) return o; o.push([a[0] * 32 + a[1], a[2] * 32 + a[3]]); } return o; };
    /** Áp một mẩu tin vào danh sách nét. b = nét mới (màu, cỡ, điểm), n = vẽ tiếp, u = bỏ nét cuối, x = xoá hết, p = màu giấy. */
    function ap(tranh, tin) {
        for (const m of String(tin).split(';')) {
            const k = m[0], than = m.slice(1);
            if (k === 'b') { const mau = C.indexOf(than[0]), co = C.indexOf(than[1]); if (mau >= 0 && co >= 0 && tranh.net.length < 900) tranh.net.push({ m: mau, c: co, p: moDiem(than.slice(2)) }); }
            else if (k === 'n') { const cuoi = tranh.net.at(-1); if (cuoi && cuoi.p.length < 4000) cuoi.p.push(...moDiem(than)); }
            else if (k === 'u') tranh.net.pop(); else if (k === 'x') tranh.net = []; else if (k === 'p') tranh.giay = Math.max(0, C.indexOf(than[0]));
        } return tranh;
    }
    /** Bớt điểm thừa trên đoạn thẳng, để cất tranh cho nhẹ. */
    function bot(ds, e = 5) {
        if (ds.length < 3) return ds; const [a, b] = [ds[0], ds.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); let xa = 0, o = 0;
        for (let i = 1; i < ds.length - 1; i++) { const d = L ? Math.abs((ds[i][0] - a[0]) * dy - (ds[i][1] - a[1]) * dx) / L : Math.hypot(ds[i][0] - a[0], ds[i][1] - a[1]); if (d > xa) { xa = d; o = i; } }
        return xa <= e ? [a, b] : [...bot(ds.slice(0, o + 1), e).slice(0, -1), ...bot(ds.slice(o), e)];
    }
    const cat = tranh => { const s = tranh.net.map(n => 'b' + C[n.m] + C[n.c] + goiDiem(bot(n.p, 6))).join(';'); return s.length > 2400 ? '' : s; };

    // ---------- Mạng nhận hình ----------
    /** Tệp nao.bin: từng lớp gồm thang float32 mỗi kênh ra, độ lệch float32 mỗi kênh ra, rồi trọng số int8. */
    const KIEN = [['c', 1, 32, 5, 2], ['c', 32, 64, 3, 1], ['m'], ['d', 64], ['c', 64, 128, 1, 1], ['d', 128], ['c', 128, 192, 1, 1], ['d', 192], ['c', 192, 256, 1, 1], ['g'], ['c', 256, 100, 1, 1, 'cuoi']];
    function dungNao(buf) {
        const lop = []; let o = 0; const f32 = n => { const a = new Float32Array(buf.slice(o, o + n * 4)); o += n * 4; return a; };
        for (const l of KIEN) {
            if (l[0] === 'm' || l[0] === 'g') { lop.push({ k: l[0] }); continue; }
            const d = l[0] === 'd', vao = d ? 1 : l[1], ra = d ? l[1] : l[2], k = d ? 3 : l[3], n = vao * k * k, thang = f32(ra), lech = f32(ra), q = new Int8Array(buf, o, ra * n), w = new Float32Array(ra * n); o += Math.ceil(ra * n / 4) * 4;
            for (let i = 0; i < ra; i++) for (let j = 0; j < n; j++) w[i * n + j] = q[i * n + j] * thang[i];
            lop.push({ k: l[0], vao: d ? ra : vao, ra, r: k, buoc: d ? 1 : l[4], w, lech, cuoi: l[5] });
        }
        return lop;
    }
    function chay(lop, x) { // x: 28x28 từ 0 tới 1, nét sáng trên nền đen
        let S = 28, a = x;
        for (const l of lop) {
            if (l.k === 'm') { const s = S >> 1, c = a.length / S / S, b = new Float32Array(c * s * s); for (let i = 0; i < c; i++) for (let y = 0; y < s; y++) for (let z = 0; z < s; z++) { const q = i * S * S + y * 2 * S + z * 2; b[i * s * s + y * s + z] = Math.max(a[q], a[q + 1], a[q + S], a[q + S + 1]); } a = b; S = s; continue; }
            if (l.k === 'g') { const c = a.length / S / S, b = new Float32Array(c); for (let i = 0; i < c; i++) { let t = 0; for (let j = i * S * S; j < (i + 1) * S * S; j++) t += a[j]; b[i] = t / S / S; } a = b; S = 1; continue; }
            const { r, buoc, w, lech, ra } = l, p = r >> 1, s = Math.floor((S + 2 * p - r) / buoc) + 1, b = new Float32Array(ra * s * s);
            for (let o = 0; o < ra; o++) {
                const g = o * s * s; b.fill(lech[o], g, g + s * s);
                for (let i = l.k === 'd' ? o : 0, het = l.k === 'd' ? o + 1 : l.vao, t = 0; i < het; i++, t++) for (let ky = 0; ky < r; ky++) for (let kx = 0; kx < r; kx++) {
                    const v = w[(o * (l.k === 'd' ? 1 : l.vao) + t) * r * r + ky * r + kx]; if (!v) continue;
                    for (let y = 0; y < s; y++) { const yy = y * buoc + ky - p; if (yy < 0 || yy >= S) continue; const h = i * S * S + yy * S + kx - p; for (let z = 0; z < s; z++) { const zz = z * buoc; if (zz + kx - p >= 0 && zz + kx - p < S) b[g + y * s + z] += v * a[h + zz]; } }
                }
                if (!l.cuoi) for (let j = g; j < g + s * s; j++) if (b[j] < 0) b[j] = 0;
            } a = b; S = s;
        }
        const cao = Math.max(...a); let t = 0; for (let i = 0; i < a.length; i++) t += a[i] = Math.exp(a[i] - cao); for (let i = 0; i < a.length; i++) a[i] /= t; return a;
    }
    let khung = null;
    /** Thu nét về ô 28x28 đúng cách bộ hình đã học: vừa khung, nét dày bằng 1/18 cạnh. */
    function thu(net) {
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const n of net) for (const [x, y] of n.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        if (x1 < x0) return null; const S = 224, k = S * (1 - 32 / 288) / Math.max(x1 - x0, y1 - y0, 60);
        if (!khung) { const c = document.createElement('canvas'); c.width = c.height = S; khung = c.getContext('2d', { willReadFrequently: true }); }
        const c = khung; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, S, S); c.strokeStyle = '#fff'; c.lineWidth = S * 16 / 288; c.lineCap = c.lineJoin = 'round';
        const X = x => (x - (x0 + x1) / 2) * k + S / 2, Y = y => (y - (y0 + y1) / 2) * k + S / 2; for (const n of net) { c.beginPath(); n.p.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); if (n.p.length === 1) c.lineTo(X(n.p[0][0]) + .1, Y(n.p[0][1])); c.stroke(); }
        const d = c.getImageData(0, 0, S, S).data, o = new Float32Array(784); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) o[(y >> 3) * 28 + (x >> 3)] += d[(y * S + x) * 4]; for (let i = 0; i < 784; i++) o[i] /= 64 * 255; return o;
    }
    // Một lần nhận hình tốn cả giây trên máy yếu, chạy ở luồng chính là khựng nét bút. Nên để một luồng phụ tính,
    // luồng phụ chính là tệp này. Máy không mở được luồng phụ thì tính tại chỗ như cũ.
    const NGUON = typeof document !== 'undefined' ? document.currentScript?.src : '';
    let nao = null, tho = null, san = false, stt = 0, dangTai = null; const cho = new Map();
    const namDau = kq => [...kq].map((p, i) => [LOP[i], p, i]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const moTho = buf => new Promise((xong, hong) => {
        const w = new Worker(NGUON), gio = setTimeout(() => bo(), 10000);
        const bo = () => { clearTimeout(gio); w.terminate(); if (tho === w) { tho = null; nao = dungNao(buf); for (const f of cho.values()) f([]); cho.clear(); } hong(new Error('luồng phụ hỏng')); };
        w.onerror = bo; w.onmessage = ({ data }) => { if (data.san) { clearTimeout(gio); tho = w; xong(); return; } const f = cho.get(data.so); cho.delete(data.so); f?.(namDau(data.kq)); };
        w.postMessage({ nao: buf });
    });
    const TEP = 'art/ve/nao.bin?v=ve1';
    /** Tải mạng (khoảng 130 KB) từ kho ảnh trước, không được thì từ trang. */
    const tai = () => dangTai ||= (async () => {
        const kho = document.documentElement.dataset.kho; for (const u of [kho && new URL(TEP, kho).href, TEP]) { if (!u) continue; try { const r = await fetch(u); if (!r.ok) continue; const buf = await r.arrayBuffer(); try { await moTho(buf); } catch { nao = dungNao(buf); } return san = true; } catch { /* thử chỗ kế */ } }
        dangTai = null; throw new Error('Chưa tải được con mắt của Dê Lộc.');
    })();
    /** Năm thứ Dê thấy giống nhất: [tên, độ chắc, số lớp]. Trả lời sau, vì tính ở luồng phụ. */
    const doan = net => {
        const x = san && thu(net); if (!x) return Promise.resolve([]); if (!tho) return Promise.resolve(namDau(chay(nao, x)));
        return new Promise(f => { cho.set(++stt, f); tho.postMessage({ so: stt, x }, [x.buffer]); });
    };
    return { LOP, DE, T, NHIP, giayDe, boDau, gon, chuan, chungChu, muc, cach, gan, maHoa, goiY, rng, hash, baTu, soLuot, pha, diemDoan, goiDiem, moDiem, ap, bot, cat, dungNao, chay, thu, tai, doan, get san() { return san; } };
})();
if (typeof module !== 'undefined') module.exports = VeNao;
else if (typeof document === 'undefined') { // đang ở luồng phụ
    let lop; onmessage = ({ data }) => { if (data.nao) { lop = VeNao.dungNao(data.nao); postMessage({ san: 1 }); } else postMessage({ so: data.so, kq: VeNao.chay(lop, data.x) }); };
}
