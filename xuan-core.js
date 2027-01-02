// Du xuân rước lộc: bản đồ làng, lối đi, ngọn lửa trước gió, quẻ đầu năm. Không đụng tới trang web nên chạy thử được bằng node.
const XuanCore = (() => {
    // ---------- Bản đồ: phía bắc là +z (nhà mình), chùa ở phía nam. Đông là -x, tây là +x. ----------
    const NHA = { x: 0, z: 84 }, QUANG = { x: 0, z: -24 }, TU = { x: 6.5, z: -14.7, quay: -1.5 }; // tủ xăm quay mặt vào sân đình
    const nut = {
        tay: [[0, 84], [14, 77], [29, 62], [35, 42], [31, 21], [33, 3], [24, -14], [11, -22], [0, -24]],
        dong: [[0, 84], [-14, 77], [-28, 65], [-32, 45], [-37, 25], [-31, 5], [-24, -14], [-11, -22], [0, -24]]
    };
    const huong = {
        tay: { ten: 'Hỷ thần', phuong: 'Tây Nam', cau: 'Đi về phía niềm vui, gặp gỡ và tin lành.' },
        dong: { ten: 'Tài thần', phuong: 'Đông', cau: 'Đi về phía làm ăn, no đủ và hanh thông.' }
    };
    function cong(ds, buoc = 10) { // đường cong đi qua mọi nút
        const ra = [];
        for (let i = 0; i < ds.length - 1; i++) for (let k = 0; k < buoc; k++) {
            const [a, b, c, d] = [ds[Math.max(0, i - 1)], ds[i], ds[i + 1], ds[Math.min(ds.length - 1, i + 2)]], t = k / buoc;
            ra.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
        }
        ra.push(ds.at(-1)); return ra;
    }
    const duong = { tay: cong(nut.tay), dong: cong(nut.dong) };
    const dai = ds => ds.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - ds[i][0], p[1] - ds[i][1]), 0);
    /** Điểm cách đầu đường một phần t (0..1), kèm hướng đi. */
    function diem(ten, t) {
        const ds = duong[ten]; let con = dai(ds) * t;
        for (let i = 1; i < ds.length; i++) { const [a, b] = [ds[i - 1], ds[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (con <= d || i === ds.length - 1) { const k = Math.min(1, con / d); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dx: (b[0] - a[0]) / d, dz: (b[1] - a[1]) / d }; } con -= d; }
    }
    // Mười hai nhà hàng xóm, mỗi ngả sáu nhà, cửa quay ra đường.
    const nha = [];
    for (const [ten, ds] of [['tay', [[.13, 1], [.25, -1], [.38, 1], [.52, -1], [.64, 1], [.78, 1]]], ['dong', [[.13, -1], [.25, 1], [.38, -1], [.52, 1], [.64, -1], [.78, -1]]]])
        for (const [t, s] of ds) { const p = diem(ten, t), nx = -p.dz * s, nz = p.dx * s; nha.push({ i: nha.length, duong: ten, t, x: p.x + nx * 7.4, z: p.z + nz * 7.4, cx: p.x + nx * 1.7, cz: p.z + nz * 1.7, quay: Math.atan2(-nx, -nz), kieu: nha.length % 3 === 1 ? 'gianla' : 'gianngoi' }); }
    // Vùng đi được: các đoạn đường tròn đầu và các sân tròn. Phần còn lại là bờ rào, ao, vườn.
    const vung = [];
    for (const ds of Object.values(duong)) for (let i = 1; i < ds.length; i++) vung.push([ds[i - 1][0], ds[i - 1][1], ds[i][0], ds[i][1], 2.5]);
    const san = { nha: [0, 84, 8], quang: [0, -24, 8.4], dinh: [0, -14.5, 6.2], chua: [0, -52, 12.6] };
    for (const [x, z, r] of Object.values(san)) vung.push([x, z, x, z, r]);
    vung.push([0, 84, 0, 95, 1.15]); // cửa nhà mình
    const cuaPhai = [4.1, -29, 4.1, -42, .72], cuaTrai = [-4.1, -29, -4.1, -42, .72]; vung.push(cuaPhai, cuaTrai);
    const can = [[0, -50, 1.35], [10.4, -57, 3.1], [-8.6, -60.4, 1.6], [-3.9, -12.4, 1.55], [3.9, -11.6, 1.35], [7.2, -19.4, 1.55], [-9.4, -46, 2.2], [TU.x, TU.z, 1.45]]; // lư hương, lầu chuông, cây đa, bồn lửa, bàn quẻ, hàng muối, ông đồ, tủ xăm
    const kc = (v, x, z) => { const dx = v[2] - v[0], dz = v[3] - v[1], l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - v[0]) * dx + (z - v[1]) * dz) / l)) : 0, qx = v[0] + dx * t, qz = v[1] + dz * t; return [Math.hypot(x - qx, z - qz) - v[4], qx, qz]; };
    const trong = (x, z) => vung.some(v => kc(v, x, z)[0] <= 0) && !can.some(c => Math.hypot(x - c[0], z - c[1]) < c[2] - .01);
    /** Kéo điểm về chỗ đi được gần nhất, nhờ vậy đi sát mép thì trượt dọc mép. */
    function giu(x, z) {
        for (let lan = 0; lan < 60; lan++) {
            for (const [cx, cz, r] of can) { const d = Math.hypot(x - cx, z - cz); if (d < r) { const k = d > .001 ? r / d : 1; x = d > .001 ? cx + (x - cx) * k : cx + r; z = cz + (z - cz) * k; } }
            let gan = null; for (const v of vung) { const q = kc(v, x, z); if (q[0] <= 0) { gan = null; break; } if (!gan || q[0] < gan[0][0]) gan = [q, v]; }
            if (!gan) { if (trong(x, z)) return [x, z]; continue; } const [q, v] = gan, d = Math.hypot(x - q[1], z - q[2]), k = v[4] * .999 / d; x = q[1] + (x - q[1]) * k; z = q[2] + (z - q[2]) * k;
        }
        if (!trong(x, z)) { const p = nutDi.reduce((a, b) => Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a); return [p.x, p.z]; } return [x, z];
    }
    // ---------- Tự tìm lối ----------
    const nutDi = []; { const them = (x, z, d) => nutDi.push({ x, z, d }); for (const [ten, ds] of Object.entries(duong)) ds.forEach((p, i) => { if (i % 5 === 0) them(p[0], p[1], ten); }); for (const p of [[0, 84], [0, 90], [0, 95], [0, -24], [0, -17], [4.1, -28.6], [4.1, -35], [4.1, -42], [-4.1, -28.6], [-4.1, -35], [-4.1, -42], [4, -48], [-4, -48], [3.5, -54], [-3.5, -54], [0, -58], [-5, -58], [6.3, -55.5], [-6.4, -49.5], [0, -12], [6, -24], [-6, -24], [-7, -55]]) them(p[0], p[1], ''); }
    const thong = (a, b) => { const n = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) / .5); for (let i = 0; i <= n; i++) if (!trong(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false; return true; };
    let ke = null;
    /** Danh sách điểm phải qua. cam: ngả đường không muốn đi (đi một đường, về một đường). tranh: 'phai' hay 'trai' là cửa tam quan phải tránh. */
    function loi(a, b, cam = '', tranh = '') {
        if (Math.hypot(a.x - b.x, a.z - b.z) < 40 && thong(a, b) && !(tranh && (a.z + 35) * (b.z + 35) < 0)) return [b];
        ke ||= nutDi.map((p, i) => nutDi.map((q, j) => i !== j && Math.hypot(p.x - q.x, p.z - q.z) < 26 && thong(p, q) ? j : -1).filter(j => j >= 0));
        const bo = p => (cam && p.d === cam) || (tranh === 'phai' && p.x === 4.1 && p.z === -35) || (tranh === 'trai' && p.x === -4.1 && p.z === -35);
        const xa = nutDi.map(() => Infinity), truoc = nutDi.map(() => -1), xong = new Set();
        const qua = (p, q) => !(tranh && (p.z + 35) * (q.z + 35) < 0 && Math.abs(p.z + 35) > .1 && Math.abs(q.z + 35) > .1);
        nutDi.forEach((p, i) => { if (!bo(p) && Math.hypot(a.x - p.x, a.z - p.z) < 26 && qua(a, p) && thong(a, p)) xa[i] = Math.hypot(a.x - p.x, a.z - p.z); });
        for (;;) {
            let i = -1; for (let k = 0; k < xa.length; k++) if (!xong.has(k) && xa[k] < Infinity && (i < 0 || xa[k] < xa[i])) i = k; if (i < 0) break; xong.add(i);
            for (const j of ke[i]) if (!bo(nutDi[j]) && qua(nutDi[i], nutDi[j])) { const d = xa[i] + Math.hypot(nutDi[i].x - nutDi[j].x, nutDi[i].z - nutDi[j].z); if (d < xa[j]) { xa[j] = d; truoc[j] = i; } }
        }
        let tot = -1, it = Infinity; nutDi.forEach((p, i) => { if (xa[i] === Infinity || !qua(p, b) || !thong(p, b)) return; const d = xa[i] + Math.hypot(p.x - b.x, p.z - b.z); if (d < it) { it = d; tot = i; } });
        if (tot < 0) return cam || tranh ? loi(a, b) : [b]; const ra = [b]; for (let i = tot; i >= 0; i = truoc[i]) ra.unshift({ x: nutDi[i].x, z: nutDi[i].z }); return ra;
    }

    // ---------- Các chặng ----------
    const cho = { muoi: { x: 5.2, z: -20.8 }, nhang: { x: 0, z: -47.6 }, lephat: { x: 0, z: -63.3 }, chuong: { x: 6.8, z: -54.8 }, chu: { x: -6.6, z: -47.4 }, loc: { x: -5.4, z: -58 }, que: { x: 3.1, z: -13.6 }, lua: { x: -2.7, z: -14.2 }, xong: { x: 0, z: 91.5 }, tho: { x: 0, z: 94.6 }, ba: { x: 1.9, z: 88 } };
    const buoc = ['sucsac', 'muoi', 'cuavao', 'nhang', 'lephat', 'chuong', 'chu', 'loc', 'cuara', 'que', 'lua', 've', 'xong', 'tho', 'chuc', 'het'];
    /** Chỗ cần tới của từng chặng, tuỳ ngả đường đã chọn lúc ra khỏi nhà. */
    function toi(b, nga) {
        if (b === 'sucsac') { const p = diem(nga, .46); return { x: p.x, z: p.z }; }
        if (b === 'cuavao') return { x: 4.1, z: -41.4 }; if (b === 'cuara') return { x: -4.1, z: -29.2 }; if (b === 've') return { x: 0, z: 85 }; if (b === 'chuc') return cho.ba;
        return cho[b] || null;
    }
    const nguoc = nga => nga === 'tay' ? 'dong' : 'tay';

    // ---------- Ngọn lửa trước gió ----------
    // Gió báo trước hơn một giây. Che kịp lúc thì lửa bùng cao, che hoài thì lửa ngộp, không che thì lửa lụi dần.
    function taoLua(rnd = Math.random) {
        const g = { muc: 1, gio: 0, toiGio: 6, pha: 'yen', con: 6, che: false, bung: 0, bungLuc: 0, tat: 0, dung: false };
        g.chay = (dt, che) => {
            const su = []; if (g.muc <= 0) return su; if (che && !g.che) g.dung = g.pha !== 'yen'; // che trước khi có gió thì chỉ giữ được lửa, không bùng
            g.che = che; g.con -= dt; g.bungLuc = Math.max(0, g.bungLuc - dt);
            if (g.con <= 0) {
                if (g.pha === 'yen') { g.pha = 'bao'; g.con = 1.3; su.push('bao'); }
                else if (g.pha === 'bao') { g.pha = 'gio'; g.con = 2.1; g.troi = 0; g.kip = che && g.dung; su.push('gio'); }
                else { if (g.kip && che) { g.bung++; g.bungLuc = 2.2; g.muc = 1; su.push('bung'); } g.pha = 'yen'; g.con = 5.5 + rnd() * 4.5; su.push('lang'); }
            }
            if (g.pha === 'gio') { g.troi += dt; if (g.troi < .4 && che && g.dung) g.kip = true; if (g.troi > .4 && !che) g.kip = false; if (!che) g.muc -= dt * .3; }
            else g.muc += dt * (che ? -.07 : .05);
            g.muc = Math.min(1, g.muc); if (g.muc <= 0) { g.muc = 0; g.tat++; g.pha = 'yen'; g.con = 5; su.push('tat'); } return su;
        };
        g.cham = () => { g.muc = 1; g.pha = 'yen'; g.con = 5 + rnd() * 3; }; return g;
    }

    // ---------- Đong muối: đầy có ngọn mới đẹp ----------
    const muoi = m => m < .78 ? 'voi' : m < .97 ? 'bang' : m <= 1.18 ? 'ngon' : 'tran';

    // ---------- Keo âm dương ----------
    const keo = rnd => { const a = rnd() < .5, b = rnd() < .5; return { a, b, duoc: a !== b }; };

    // ---------- Ba mươi sáu quẻ, thơ viết riêng cho trò này ----------
    const que = [ // hạng (0 Thượng, 1 Trung, 2 Bình), tên, câu lục, câu bát, việc nhỏ nên làm
        [0, 'Mai khai trước ngõ', 'Cành mai trước ngõ vừa khai', 'Người đi gặp bạn, cửa ngoài đón xuân', 'Mở cửa đón người khách đầu tiên thật vui.'],
        [0, 'Thuyền cập bến', 'Thuyền nan vừa chạm bến sông', 'Nắng lên một dải, lúa đồng trổ hoa', 'Báo cho cả nhà một tin vui, dù nhỏ.'],
        [0, 'Én về hiên cũ', 'Én về ríu rít hiên nhà', 'Việc chờ năm cũ nay đà hanh thông', 'Lấy việc còn dang dở ra làm nốt một phần.'],
        [0, 'Mưa xuân chồi biếc', 'Trồng cây gặp buổi mưa xuân', 'Chồi non đội đất lên dần từng ngày', 'Trồng một chậu cây rồi tự tay tưới.'],
        [0, 'Đèn khuya đợi cửa', 'Đèn nhà ai thắp canh khuya', 'Có người thức đợi bước về bình an', 'Nhắn cho người nhà biết mấy giờ mình về.'],
        [0, 'Bánh chưng xanh', 'Bánh chưng vuông vức lạt hồng', 'Gói bao nhiêu nghĩa, ấm lòng bấy nhiêu', 'Biếu hàng xóm một góc bánh chưng.'],
        [0, 'Cá quẫy ao trong', 'Cá vàng quẫy nước ao trong', 'Của không cầu đến mà lòng vẫn vui', 'Cho đi một món mình không dùng tới.'],
        [0, 'Trống đình canh ba', 'Trống đình vừa điểm canh ba', 'Cửa nào cũng mở, đường xa hóa gần', 'Ghé thăm một nhà lâu rồi chưa tới.'],
        [0, 'Hương bưởi qua thềm', 'Gió đưa hương bưởi qua thềm', 'Chuyện vui tự đến, chẳng tìm cũng ra', 'Tắt điện thoại, ngồi hiên nhà mười phút.'],
        [0, 'Lúa bén chân', 'Giêng hai lúa mới bén chân', 'Chuyên cần một bữa bằng ngần mười mai', 'Viết ra một thói quen muốn giữ cả năm.'],
        [0, 'Tre già măng mọc', 'Tre già măng mọc thành đôi', 'Nhà đông thêm một tiếng cười trẻ thơ', 'Chơi với đứa nhỏ nhất nhà một ván.'],
        [0, 'Cầu vồng ngõ nhỏ', 'Mưa tan ngõ nhỏ lại quang', 'Cầu vồng bắc nhịp cho làng rủ nhau', 'Rủ cả nhà chụp chung một tấm hình.'],
        [1, 'Ngựa đi nước kiệu', 'Đường dài chớ vội ngựa ơi', 'Thong dong nước kiệu, tới nơi vẫn vừa', 'Dậy sớm hơn mười phút cho khỏi cuống.'],
        [1, 'Cơm nhỏ lửa', 'Nồi cơm nhỏ lửa mới ngon', 'Việc to nhờ những việc con khéo làm', 'Chia việc lớn thành ba việc nhỏ.'],
        [1, 'Mưa phùn đường gần', 'Mưa phùn ướt áo người đi', 'Có người mở cửa, can chi ngại ngần', 'Hỏi nhờ một người mà mình đang ngại.'],
        [1, 'Chim chọn nhánh', 'Chim khôn chọn nhánh mà bay', 'Bạn hiền chọn một, nắm tay thật bền', 'Hẹn cà phê với người bạn cũ nhất.'],
        [1, 'Diều no gió', 'Diều lên nhờ gió ngược chiều', 'Gặp cơn trái ý là điều nâng ta', 'Nghe hết một lời góp ý rồi mới trả lời.'],
        [1, 'Phiên chợ đầu năm', 'Chợ phiên kẻ bán người mua', 'Nói câu nhường nhịn, được thua cũng cười', 'Nhường ai đó một lần thật vui vẻ.'],
        [1, 'Ao làng lắng nước', 'Ao làng lắng lại thì trong', 'Để yên một tối, trong lòng sáng ra', 'Chuyện khó thì để qua một đêm hãy quyết.'],
        [1, 'Miếng trầu của bà', 'Bà ngồi têm lá trầu xanh', 'Hỏi thăm một tiếng, để dành cả năm', 'Gọi cho ông bà, để ông bà nói trước.'],
        [1, 'Thuyền to sóng cả', 'Thuyền to thì sóng cũng to', 'Vững tay chèo lái, chớ lo đường dài', 'Nhận một việc khó hơn mọi khi một chút.'],
        [1, 'Trăng non trăng tròn', 'Trăng non rồi sẽ trăng tròn', 'Đừng đem hôm khuyết mà hờn tháng sau', 'Bỏ qua cho mình một lỗi của năm cũ.'],
        [1, 'Sang sông nhờ đò', 'Sang sông phải lụy con đò', 'Nhờ nhau một chuyến, trả cho một đời', 'Cảm ơn một người đã giúp mình năm ngoái.'],
        [1, 'Gốc cam sau vườn', 'Vườn sau có gốc cam già', 'Chăm thêm gáo nước, quả ra trĩu cành', 'Học tiếp thứ mình đã bỏ dở.'],
        [2, 'Kim của bà', 'Kim rơi đáy giếng khó tìm', 'Thôi thì may lại bằng kim của bà', 'Mất cái gì thì thôi, dùng thứ đang có.'],
        [2, 'Áo ấm đầu sông', 'Trời còn se lạnh đầu sông', 'Khoác thêm tấm áo cho lòng ấm hơn', 'Mặc ấm, ngủ sớm một hôm.'],
        [2, 'Ốc bò đường quê', 'Ốc bò chậm rãi cũng qua', 'Hơn người chạy vội quên nhà quên ăn', 'Ăn một bữa cơm không cầm điện thoại.'],
        [2, 'Bớt lửa', 'Lửa to thì dễ khê cơm', 'Bớt đi một chút, mùi thơm lại về', 'Đang bực thì uống ngụm nước rồi hãy nói.'],
        [2, 'Đường trơn', 'Đường trơn thì bước ngắn thôi', 'Cầm tay nhau bước, vui rồi sẽ qua', 'Đi xe chậm lại, đã uống rượu thì không lái.'],
        [2, 'Mèo rửa mặt', 'Mèo còn rửa mặt sau hè', 'Việc chưa gấp gáp, uống chè đã nha', 'Nghỉ hẳn một buổi, không thấy có lỗi.'],
        [2, 'Khoai lùi bếp tro', 'Khoai lùi chưa chín đừng moi', 'Chờ thêm chút nữa, bùi môi cả nhà', 'Đợi đủ tin rồi hẵng quyết.'],
        [2, 'Áo mới phơi hè', 'Áo mua chưa vội khoe người', 'Giặt phơi cho mát, nụ cười mới tươi', 'Dọn một góc nhà cho thật gọn.'],
        [2, 'Sổ ghi đầu năm', 'Nợ tình thì nhớ đừng quên', 'Nợ tiền ghi sổ, kẻo phiền lòng nhau', 'Ghi lại các khoản chi trong ba ngày Tết.'],
        [2, 'Sương giăng lối', 'Sương giăng chưa thấy lối vào', 'Thắp đèn ngồi đợi, trời cao rạng dần', 'Hỏi người đi trước một câu.'],
        [2, 'Uốn lưỡi', 'Lời ra như nước đổ rồi', 'Uốn ba tấc lưỡi, hãy ngồi nghĩ thêm', 'Đọc lại tin nhắn trước khi bấm gửi.'],
        [2, 'San gánh', 'Gánh nhiều thì nặng đôi vai', 'San cho người khác, đường dài nhẹ tênh', 'Nhờ người nhà làm giúp một việc.']
    ];
    const hang = ['Thượng', 'Trung', 'Bình'];
    const hoi = [ // điều muốn hỏi và lời giải cho ba hạng
        ['Gia đạo', ['Nhà nhiều tiếng cười. Ai cũng muốn ngồi mâm có bạn.', 'Trong nhà có chuyện chưa nói ra. Nói nhẹ một câu là ấm lại.', 'Bớt một câu hơn thua ở bàn ăn, cả nhà vui thêm một bữa.']],
        ['Học hành', ['Học tới đâu nhớ tới đó. Đừng quên cảm ơn người chỉ bài.', 'Đều mỗi ngày một chút thì cuối năm nhìn lại sẽ bất ngờ.', 'Ngủ đủ đã. Bài khó để sáng mai làm nhanh hơn.']],
        ['Công việc', ['Việc chờ lâu có người mở lời trước. Chuẩn bị sẵn đi.', 'Làm chắc việc trong tay, việc mới tự tìm tới.', 'Đừng ôm hết. Năm nay học cách nói “để em hỏi lại”.']],
        ['Tình duyên', ['Người cần gặp ở gần hơn bạn nghĩ. Ngẩng mặt lên khỏi điện thoại.', 'Thương thì nói, đừng thả tim suông.', 'Chưa vội. Ai hỏi bao giờ cưới thì mời họ ăn mứt.']],
        ['Sức khỏe', ['Người khỏe, ăn Tết ngon. Rủ thêm người đi bộ cùng.', 'Uống nước, đi ngủ trước nửa đêm vài hôm là thấy khác.', 'Bớt bánh chưng rán một miếng, thêm đĩa rau.']]
    ];
    const chu = [['AN', 'Yên ổn trong nhà, yên ổn trong lòng.'], ['PHÚC', 'Phúc nhà mình do mình vun lấy.'], ['LỘC', 'Lộc là chồi non, chăm thì xanh.'], ['TÂM', 'Làm gì cũng để tâm vào đó.'], ['NHẪN', 'Chậm một nhịp để khỏi tiếc.'], ['ĐỖ', 'Dành cho người đang chờ kết quả thi.'], ['DUYÊN', 'Gặp nhau là duyên, giữ nhau là công.'], ['VUI', 'Chữ này ít người xin nhất, mà ai cũng cần.']];
    const loc = ['Cho đi một nụ cười, nhận lại cả ngày vui.', 'Giận ai thì để năm cũ giữ giùm.', 'Hạt lành gieo sớm, mùa sau tự xanh.', 'Nói lời dễ nghe, đường nào cũng rộng.', 'Biết đủ là đã giàu một nửa.', 'Tay chìa ra trước thường là tay ấm hơn.', 'Bước chậm thì thấy hoa bên đường.', 'Người bên cạnh hôm nay chính là lộc.', 'Một việc nhỏ làm trọn hơn mười việc hứa.', 'Nghe thêm một chút, thương thêm một chút.', 'Nhà có người chờ là nhà có lộc.', 'Lòng nhẹ thì gánh nào cũng nhẹ.'];
    const sucsac = [['Súc sắc súc sẻ', 1], ['Nhà nào còn đèn còn lửa', 1], ['Mở cửa cho anh em chúng tôi vào', 1]]; // đồng dao, mỗi câu bốn nhịp
    const chuc = [['Chúc Bà sống lâu trăm tuổi, ăn cơm vẫn khen ngon.', 'Khéo nịnh! Lại đây Bà mừng tuổi.'], ['Con chúc Bà mạnh khỏe, năm nay con về thường hơn.', 'Bà chỉ cần có thế thôi con ạ.'], ['Con chúc Bà đánh tam cúc ván nào cũng ù.', 'Cái đứa này! Ngồi xuống làm một ván.']];
    const mung = ['Chúc con hay ăn chóng lớn, dù con lớn rồi.', 'Tiền lẻ thôi, thương thì nhiều.', 'Năm mới bớt thức khuya nghe con.', 'Về được là Bà vui rồi.', 'Có người yêu thì dắt về, chưa có thì về một mình cũng được.', 'Ăn Tết xong nhớ mang bánh chưng đi.'];
    const giap = [['Tý', 'Chuột', '#a8b4d6'], ['Sửu', 'Trâu', '#6d7392'], ['Dần', 'Hổ', '#f0963c'], ['Mão', 'Mèo', '#fff3e6'], ['Thìn', 'Rồng', '#1f9d78'], ['Tỵ', 'Rắn', '#6fc43c'], ['Ngọ', 'Ngựa', '#9a5a34'], ['Mùi', 'Dê', '#fffaf0'], ['Thân', 'Khỉ', '#8f5c38'], ['Dậu', 'Gà', '#fff0d8'], ['Tuất', 'Chó', '#e3a04c'], ['Hợi', 'Lợn', '#ff9fb4']];
    const ao = [['Son', '#c81e1e'], ['Ngọc', '#0c8a5c'], ['Hoa đào', '#f0508a'], ['Chàm', '#2450b8'], ['Tím Huế', '#7a2cb0'], ['Vàng nghệ', '#e8980c'], ['Then', '#241c22'], ['Trắng ngà', '#f2e4c6'], ['Gấm cánh sen', '#ff7f6a']]; // ba áo cuối mở dần trong Sổ du xuân
    const conGiap = nam => ((nam - 4) % 12 + 12) % 12;

    // ---------- Vị trí gửi cho cả làng: một chuỗi ngắn, đọc vào thì kiểm lại hết ----------
    const g36 = (n, dai) => Math.max(0, Math.min(36 ** dai - 1, Math.round(n))).toString(36).padStart(dai, '0');
    const dong = s => g36(s.cg, 1) + g36(s.ao, 1) + g36((s.x + 60) * 10, 3) + g36((s.z + 100) * 10, 3) + g36(((s.h % 6.2832 + 6.2832) % 6.2832) * 5, 1) + g36(s.dang || 0, 1) + g36((s.lua || 0) * 9, 1) + g36(s.loi || 0, 1) + g36(s.lan || 0, 1) + g36(s.nha || 0, 3) + g36(s.do || 0, 1);
    function mo(p) {
        if (typeof p !== 'string' || !/^[0-9a-z]{17}$/.test(p)) return null; const n = (a, b) => parseInt(p.slice(a, b), 36), s = { cg: n(0, 1), ao: n(1, 2), x: n(2, 5) / 10 - 60, z: n(5, 8) / 10 - 100, h: n(8, 9) / 5, dang: n(9, 10), lua: Math.min(1, n(10, 11) / 9), loi: n(11, 12), lan: n(12, 13), nha: n(13, 16) & 4095, do: n(16, 17) };
        if (s.cg > 11 || s.ao >= ao.length || Math.abs(s.x) > 60 || s.z > 100) return null; return s;
    }
    // ---------- Hoa mai lộc rải dọc đường, kỳ ngộ mỗi chuyến ----------
    /** Bông mai rải theo ngả đường từ t0 tới t1, uốn lượn trái phải cho đường đi đỡ thẳng đuột. */
    function hoa(ten, t0, t1, cach = 3.1) { const n = Math.floor(dai(duong[ten]) * (t1 - t0) / cach), ra = []; for (let i = 0; i <= n; i++) { if (i % 9 > 6) continue; const p = diem(ten, t0 + (t1 - t0) * i / n), l = Math.sin(i * .62) * 1.35, x = p.x - p.dz * l, z = p.z + p.dx * l; if (trong(x, z)) ra.push({ x, z, i: ra.length }); } return ra; }
    const doVui = [ // câu đố dân gian và câu đố Tết: [đố, ba lựa chọn, câu đúng, lời của Trâu]
        ['Da cóc mà bọc bột lọc, bột lọc mà bọc hòn than. Là quả gì?', ['Quả nhãn', 'Quả mít', 'Quả cau'], 0, 'Đúng quả nhãn! Hòn than là cái hạt đen nhánh.'],
        ['Sừng sững mà đứng giữa nhà, ai vào không hỏi, ai ra không chào. Là gì?', ['Cái cột nhà', 'Ông anh đang giận', 'Cái tủ lạnh'], 0, 'Cái cột nhà. Ông anh thì ít ra còn liếc.'],
        ['Trùng trục như con bò thui, chín mắt, chín mũi, chín đuôi, chín đầu. Là con gì?', ['Con bò thui', 'Con rồng chín đầu', 'Con rết'], 0, 'Con bò thui! Thui rồi thì chỗ nào chẳng chín.'],
        ['Áo xanh, lạt trắng, bụng vàng, ngồi trong nồi lớn suốt đêm giao thừa. Là gì?', ['Bánh chưng', 'Bánh giầy', 'Dưa hành'], 0, 'Bánh chưng. Ngủ canh nồi là vui nhất năm.'],
        ['Cái gì người ta mong nhận hai tay, vừa quay lưng đi đã muốn mở ngay?', ['Bao lì xì', 'Thiệp cưới', 'Hóa đơn điện'], 0, 'Bao lì xì! Nhớ về nhà rồi hãy mở nghe chưa.'],
        ['Mùa đông trơ trụi đứng run, Tết về bỗng khoác áo hồng đầy hoa. Là cây gì?', ['Cây đào', 'Cây tre', 'Cây cau'], 0, 'Cây đào. Ngoài Bắc đào, trong Nam mai.'],
        ['Cây gì trồng chẳng cần phân, đầu năm thì dựng giữa sân, mồng Bảy hạ xuống?', ['Cây nêu', 'Cây quất', 'Cây đa'], 0, 'Cây nêu. Dựng lên cho nhà cửa yên lành.'],
        ['Ông gì về trời hăm ba, cưỡi con cá chép thật thà kể công?', ['Ông Táo', 'Ông Địa', 'Ông đồ'], 0, 'Ông Táo. Năm nay ông kể tốt cho bạn đó.']
    ];
    const kyNgo = { vit: ['Vịt con về mẹ', 'Dắt một chú vịt lạc về với mẹ'], do: ['Trâu ra câu đố', 'Giải câu đố của bác Trâu'], mua: ['Mưa xuân', 'Đi trong mưa bụi, lộc nhân đôi'], doan: ['Đoàn rước lửa', 'Đủ sáu bạn cùng rước lửa về làng'] };
    const loiNoi = ['', 'Chúc mừng năm mới!', 'Cho xin tí lửa', 'Đi chung cho vui', 'Đợi mình với', 'Lộc đầy nhà!'];

    return { NHA, QUANG, TU, huong, duong, dai, diem, nha, vung, san, can, trong, giu, loi, cho, buoc, toi, nguoc, taoLua, muoi, keo, que, hang, hoi, chu, loc, sucsac, chuc, mung, giap, ao, hoa, doVui, kyNgo, conGiap, dong, mo, loiNoi };
})();
if (typeof module !== 'undefined') module.exports = XuanCore;
