// Buổi lễ: sắm mâm lễ chay, thắp hương ngoài sân, bỏ dép, đẩy cửa, trình Đức Ông, đặt lễ, thắp đèn, khấn, lạy, công đức, đợi tuần hương, hạ lễ; rồi sang đền Thánh.
// Các tờ thao tác bằng tay ở xuan-le-nghi.js.
// Web không nhận tiền, không xin xỏ được mất; web không hỏi và không lưu điều người chơi khấn. Cảnh ở xuan-chua.js.
import { nghiLe, KHAN, ngayKhan, choDung } from './xuan-le-nghi.js?v=ln7';
import { DIEM, leDen } from './xuan-le-diem.js?v=cd27';

const Z0 = -300, PI = Math.PI;

const LOC = ['Năm mới thân khỏe, tâm an.', 'Gieo một lời lành, cả nhà cùng vui.', 'Bớt giận một chút, thêm thương một chút.', 'Đi xa nhớ đường về, ở nhà nhớ hỏi han.', 'Làm việc gì cũng để tâm vào đó.', 'Có hiếu với người ngồi cùng mâm là phúc lớn.', 'Chậm một nhịp thì nghe được nhau.', 'Biết đủ thì ngày nào cũng là Tết.'];
const KE = [ // [tên, x, y, z, lời kể, máy đứng cách bao xa]
    ['A Di Đà tiếp dẫn', 0, 2.2, -12.0, 'Pho Phật A Di Đà đứng ngay trước bệ Tam Bảo, một tay buông xuống đón người về cõi lành, một tay đặt ngang thân.', 4.6, 2.2],
    ['Phổ Hiền', -1.9, 2.15, -12.9, 'Bồ Tát Phổ Hiền chắp tay ngồi đài sen trên lưng voi trắng, ở bên trái ban Tam Bảo nhìn từ ngoài vào. Voi tượng cho sức bền làm trọn hạnh lành.', 4.7, 2.4],
    ['Văn Thù', 1.9, 2.15, -12.9, 'Bồ Tát Văn Thù chắp tay ngồi trên lưng sư tử xanh, ở bên phải ban Tam Bảo nhìn từ ngoài vào. Sư tử tượng cho trí tuệ không sợ hãi.', 4.7, 2.4],
    ['Quan Âm nhiều tay', 0, 3.4, -13.9, 'Pho Quan Âm nhiều tay ngồi đài sen ở lớp giữa ban Tam Bảo, trước ba pho Tam Thế. Đôi tay trước ngực chắp lại, đôi tay trong lòng kết ấn, các tay kia xoè sang hai bên.', 5.2, 3.82],
    ['Tam Thế', 1.5, 4.76, -15.2, 'Ba pho Tam Thế ngự đài sen ở bậc cao nhất của Tam bảo, tượng trưng cho chư Phật quá khứ, hiện tại và vị lai.', 5.6, 3.75],
    ['Chuông gia trì', -2.3, 1.05, -10.35, 'Tiếng chuông mở đầu, kết thúc khóa lễ và báo từng lạy, để cả điện cùng cúi một nhịp.', 3.6],
    ['Mõ', 1.7, .95, -10.08, 'Mõ giữ nhịp tụng kinh. Mõ tạc hình cá vì cá không bao giờ nhắm mắt, nhắc người tu chớ lơ là.', 3.6],
    ['Hương vòng', 1.9, 4.45, -8.9, 'Vòng hương lớn treo cao, cháy chậm suốt ngày đêm, bên dưới thả một dải giấy cầu an.', 4],
    ['Hộ pháp Khuyến Thiện', 4.2, 1.5, -7.6, 'Ông Thiện, vị Hộ pháp khuyến điều lành: mặt sáng, hiền, tay giơ viên ngọc, ngồi trên mình lân.', 4.2, 1.6, 1.2],
    ['Hộ pháp Trừng Ác', -4.2, 1.5, -7.6, 'Ông Ác, vị Hộ pháp răn điều dữ: mặt đỏ, mắt mở to, tay giữ cán binh khí, ngồi trên mình lân.', 4.2, 1.6, 1.2],
    ['Kim Cương giáp vảy', 2.35, 1.6, -6.6, 'Kim Cương là những vị hộ vệ Phật pháp. Pho này mặc giáp vảy, cầm đại đao, đứng cạnh Hộ pháp ở chùa Hộ.', 4.6, 1.62],
    ['Kim Cương áo đỏ', -2.35, 1.6, -6.6, 'Pho Kim Cương bên trái khoác bào đỏ, cầm đại đao, cùng pho bên kia canh giữ lối vào chỗ thờ Phật.', 4.6, 1.62],
    ['Đức Thánh Hiền', 6.15, 1.45, -5.6, 'Ban Đức Thánh Hiền, thường được hiểu là ngài A Nan, người học trò nghe nhiều nhớ lâu nhất của Phật.', 4.6, 2.35, 1.1],
    ['Đức Ông', -6.15, 1.45, -5.6, 'Ban Đức Ông, vị coi giữ đất đai, cửa chùa. Pho giữa râu bạc, mũ đỏ, hai vị quan đội mũ cánh chuồn ngồi hầu hai bên, ba vị nữa ngồi trên bậc cao phía sau.', 4.6, 2.35, 1.12],
    ['Hòm công đức', -2.05, 1.0, -11.0, 'Hòm tiền dầu nhang góp vào việc giữ gìn chùa. Công đức tùy tâm, không phải cứ nhiều tiền là nhiều phúc. Ở đây chỉ là tượng trưng.', 3.4]
];

// Chỗ đặt nhãn tên (chiều cao): ở bệ hay dưới chân tượng, không đè lên mặt và thân pho.
const NHAN_Y = { 'A Di Đà tiếp dẫn': .62, 'Phổ Hiền': 1.4, 'Văn Thù': 1.4, 'Quan Âm nhiều tay': 2.3, 'Tam Thế': 2.98, 'Chuông gia trì': .5, 'Mõ': .45, 'Hương vòng': 3.9, 'Hộ pháp Khuyến Thiện': .2, 'Hộ pháp Trừng Ác': .2, 'Kim Cương giáp vảy': .18, 'Kim Cương áo đỏ': .18, 'Đức Thánh Hiền': .95, 'Đức Ông': .95, 'Hòm công đức': .5 };
const NHAN_X = { 'Quan Âm nhiều tay': -.9 };   // pho A Di Đà đứng ngay trước, dời nhãn sang bên kẻo đè lên ngực pho ấy
// Khung mặt và thân các pho [trái, phải, đáy, đỉnh, mặt trước]: nhãn của bất cứ thứ gì lọt vào đây thì ẩn đi.
const THAN_TUONG = {
    'A Di Đà tiếp dẫn': [[-.5, .5, .74, 3.18, -12.3]],
    'Quan Âm nhiều tay': [[-1.06, 1.05, 3.03, 4.98, -14.3]],
    'Tam Thế': [[-2.1, -.9, 3.66, 5.52, -15.3], [-.6, .6, 3.66, 5.52, -15.3], [.9, 2.1, 3.66, 5.52, -15.3]],
    'Phổ Hiền': [[-2.47, -1.33, 1.84, 2.65, -13.25], [-2.22, -1.58, 2.65, 3.9, -13.25]],
    'Văn Thù': [[1.33, 2.52, 1.85, 2.65, -13.25], [1.58, 2.22, 2.65, 3.49, -13.25]],
    'Đức Ông': [[-7.2, -5.1, 1.31, 3.57, -5.75]],
    'Đức Thánh Hiền': [[5.14, 7.16, 1.31, 3.09, -5.75]],
    'Hộ pháp Khuyến Thiện': [[3.11, 5.17, .36, 2.54, -7.3]],
    'Hộ pháp Trừng Ác': [[-5.44, -3.11, .36, 2.8, -7.3]],
    'Kim Cương giáp vảy': [[1.55, 3.25, .31, 3.6, -6.4]],
    'Kim Cương áo đỏ': [[-3.25, -1.55, .31, 3.44, -6.4]]
};

export async function diLe(m) {
    // chiChua: vào từ nút "Đi lễ chùa", không có làng bên ngoài nên lễ xong là về sạp.
    // hoi: lễ hội của ngày hôm nay (hoặc hội đang xem trước), xem xuan-le-hoi.js
    const { canh, p, S, nen, keu, not, rungMay, het, hien, calm, chiChua, hoi = null, xemTruoc = false } = m, nhanh = calm ? .35 : 1;
    let boQua = false, xinQue = false, baoBo; const choBo = new Promise((_, no) => { baoBo = no; }); choBo.catch(() => {});
    const doi = x => Promise.race([x, choBo]), cho = ms => doi(m.cho(ms)).then(het), bam = n => doi(m.bam(n)).then(het);
    const chay = (ms, f) => doi(new Promise(r => { const l = performance.now(), b = () => { if (m.dongRoi() || boQua) { r(); return; } const u = Math.min(1, (performance.now() - l) / Math.max(1, ms * nhanh)); f(u, u * u * (3 - 2 * u)); if (u < 1) requestAnimationFrame(b); else r(); }; b(); })).then(het);
    const may = (ex, ey, ez, nx, ny, nz, f = 56, xa = 0) => { S.may = { e: [ex, ey, Z0 + ez], n: [nx, ny, Z0 + nz], f, xa }; };
    const dung = (x, z, h = PI) => { p.x = x; p.z = Z0 + z; p.h = h; };
    const man = document.createElement('div'); man.className = 'xuan-man'; nen.insertBefore(man, nen.querySelector('.xuan-tai'));   // cùng tầng thì màn chờ che màn chuyển
    const toi = async on => { man.classList.toggle('bat', on); await m.cho(calm ? 120 : 520); het(); };
    let diem = null;

    // Khách cùng lễ: hai người quỳ hai bên, thỉnh thoảng cúi lạy
    const khach = [{ id: 'le1', cg: 1, ao: 3, x: -2.15, z: -7.5, pha: 0 }, { id: 'le2', cg: 10, ao: 1, x: 2.35, z: -8.0, pha: 2.3 }, { id: 'le3', cg: 5, ao: 4, x: -3.35, z: -9.3, pha: 3.6 }].slice(0, document.documentElement.dataset.canh === 'it' ? 2 : 3);
    const c = { nen: false, cua: 0, sang: 0, le: [0, 0, 0], tu: [0, .9, -9.2], mo: false, tam: 0, chuong: 0, loc: 0, dep: false, hoi: hoi?.id || null, leHoi: hoi?.id || null, ngoai: false, dem: false, bep: 0, san: null, khach: t => c.san ? c.san(t) : !c.cua ? [] : khach.map(k => ({ id: k.id, cg: k.cg, ao: k.ao, ti: .74, x: k.x, z: Z0 + k.z, h: PI, v: 0, dang: (t + k.pha) % 6.4 < 1.5 ? 'lay' : 'quy' })) };

    /** Bảng việc gọn ở đáy màn, cảnh chùa vẫn chiếm phần lớn. */
    function bang(ten, chu, than = '', boqua = true) {
        const $v = m.moViec(`<h2>${ten}</h2>${chu ? `<p data-v="loi" role="status">${chu}</p>` : ''}${than}${boqua ? `<button class="text-button" data-v="bo">Lễ xong rồi, ${chiChua ? 'về sạp' : 'ra sân'}</button>` : ''}`, 'xuan-le');
        if (boqua) $v('bo').onclick = () => { boQua = true; baoBo(new Error('boqua')); };
        if (banLe) { if (banLe.mat) $v('loi')?.closest('.xuan-le')?.classList.add('tuong'); neBan(); setTimeout(neBan, 350); }
        return $v;
    }
    // Đang lễ ở một ban thì người lễ nép sang bên, nhỏ lại, quay về ban chắp tay; màn hẹp không còn chỗ thì ẩn.
    let banLe = null;
    S.matTuong = () => banLe?.mat?.map(([x, y, z]) => [x, y, z + (c.ngoai ? ZH : Z0)]);
    function neBan() {
        const b = banLe, viec = nen.querySelector('.xuan-le'); if (!b || !viec || !viec.offsetHeight || !S.may) return;
        const W = nen.clientWidth, H = nen.clientHeight, doc = viec.offsetWidth >= W * .7, f = (H - viec.offsetTop) / H, z0 = c.ngoai ? ZH : Z0;
        // cùng cách đẩy khung hình với xuan.js
        const lx = doc ? 0 : (W - viec.offsetLeft) / 2 / W, ly = !doc ? 0 : c.ngoai ? Math.max(f * .34, f - .22) : Math.max(0, f - .2) * .6;
        const [x0, x1, y0, y1, c0, c1] = b.che, tam = [b.tam[0], b.tam[1] + z0];
        const cho_ = choDung({ may: S.may, W, H, top: doc ? viec.offsetTop : H - 8, mep: doc ? W : viec.offsetLeft, lx, ly: doc ? S.lech?.[1] ?? ly : ly, che: [x0, x1, y0, y1, c0 + z0, c1 + z0], tam, rong: b.rong });
        S.anToi = !cho_; if (!cho_) return;
        p.x = cho_[0]; p.z = cho_[1]; p.h = Math.atan2(tam[0] - p.x, tam[1] - p.z); p.ti = cho_[2]; p.v = 0; p.chap = true;
    }
    /** Rời ban: người lễ trở lại cỡ thường. */
    const thoiNe = () => { banLe = null; p.chap = false; p.ti = c.ngoai ? TI_SAN : TI_DIEN; S.anToi = false; };
    const an = () => { m.viecAn(); };
    const amNay = LichCore.amLich(LichCore.sang()), tenNam = LichCore.canChiNam(amNay.nam), ngayNay = ngayKhan(amNay, tenNam);
    const le = nghiLe({ nen, bang, bam, doi, cho, het, keu, rung: rungMay, nutGiu: m.nutGiu, nhanh, am: amNay, mai: LichCore.amLich(LichCore.cong(LichCore.sang(), 1)), hoi: XuanHoi.hom(LichCore.sang(), LichCore.amLich), dungLai: () => m.dongRoi() || boQua });
    let mamLe = [];

    // ---------- Quần thể ngoài trời: tam quan, hồ, sân, các toà, gác chuông. Hội và trò chơi chỉ diễn ra ở đây, trong điện vẫn giữ yên ----------
    let ZH = 0, quanThe = null;
    const mayH = (ex, ey, ez, nx, ny, nz, f = 56) => { S.may = { e: [ex, ey, ZH + ez], n: [nx, ny, ZH + nz], f, xa: 0 }; };
    const dungH = (x, z, h = PI) => { p.x = x; p.z = ZH + z; p.h = h; };
    // Cỡ người theo đúng tỉ lệ cảnh. Ngoài sân 1 đơn vị là 1/0,7 m nên người và Dê cao chừng 1,6–1,7 m là cỡ .6; trong điện 1 đơn vị chừng 1 m nên cỡ .85.
    const TI_SAN = .6, TI_DIEN = .85;
    const vaoTrong = () => { c.ngoai = false; c.san = null; p.ti = TI_DIEN; };
    async function moQuanThe(hoiNao) {
        const mo = await doi(import('./xuan-hoi-canh.js?v=cd27')); ZH = mo.ZH; quanThe = canh.hoi(mo.dungHoi); await doi(quanThe.san);
        c.ngoai = true; c.dem = false; c.hoi = hoiNao; c.san = () => []; S.anToi = false; p.y = 0; p.v = 0; p.dang = ''; p.tay = ''; p.ti = TI_SAN;
    }
    /** Vẽ xong khung hình đầu của cảnh mới thì màn chờ mới mờ đi. */
    const veXong = async () => { await doi(new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); m.moCanh(); };
    /** Đi bộ theo các điểm, máy quay theo sau lưng. */
    async function di(duong, ms, cao = 2.5, xa = 4.8, ho = false) {
        const d = duong.slice(1).map((b, i) => Math.hypot(b[0] - duong[i][0], b[1] - duong[i][1])), L = d.reduce((a, b) => a + b, 0);
        p.v = 3; S.chua.xuyen = true;
        // máy quay lấy hướng trung bình một quãng trước sau: tới khúc rẽ thì lượn theo, không lao qua đầu người đi
        const tren = q => { q = Math.max(0, Math.min(L, q)); let i = 0; while (i < d.length - 1 && q > d[i]) q -= d[i++]; const k = d[i] ? Math.min(1, q / d[i]) : 0; return [duong[i][0] + (duong[i + 1][0] - duong[i][0]) * k, duong[i][1] + (duong[i + 1][1] - duong[i][1]) * k]; };
        await chay(ms, u => { let q = u * L, i = 0; while (i < d.length - 1 && q > d[i]) q -= d[i++]; const [ax, az] = duong[i], [bx, bz] = duong[i + 1], k = Math.min(1, q / d[i]), hx = (bx - ax) / d[i], hz = (bz - az) / d[i], x = ax + (bx - ax) * k, z = az + (bz - az) * k; dungH(x, z, Math.atan2(hx, hz)); const [a0, a1] = tren(u * L - 3.5), [b0, b1] = tren(u * L + 3.5), l0 = Math.hypot(b0 - a0, b1 - a1) || 1, mx = (b0 - a0) / l0, mz = (b1 - a1) / l0; let ex = x - mx * xa, ez = z - mz * xa; if (ho) { const vx = -x, vz = 15.7 - z, l = Math.hypot(vx, vz) || 1; ex = x + vx / l * xa; ez = z + vz / l * xa; } if (z < 0) ex += (Math.max(-10.5, Math.min(10.5, ex)) - ex) * mz * mz;   // chỉ né hành lang khi đi dọc; đi ngang mà ép thì máy đứng ngay trên đầu
            mayH(ex, cao, ez, x + mx * (ho ? 1.2 : 1.8), .8, z + mz * (ho ? 1.2 : 1.8), 58); S.may.em = 4 + Math.min(1, u * 6) * 8; });
        p.v = 0; if (S.chua) S.chua.xuyen = false;
    }
    const chang = async (ten, chu, nut) => { const $v = bang(ten, chu, `<button class="btn btn-gold btn-block" data-v="g">${nut}</button>`); await bam($v('g')); an(); };
    /** Đang dạo ngoài sân mà bước vào điện: mờ sang cảnh trong chùa (đủ ban thờ), ngắm xong thì trở ra. */
    async function vaoDien() {
        const san = c.san; await toi(true); vaoTrong(); S.chua.xuyen = false;
        dung(-2.9, -6.4); may(0, 2.9, -2.4, 0, 2.6, -14, 60); S.nhinDuoc = true; S.nhin = [0, 0]; canh.catMay(); await toi(false);
        const $v = bang('Trong điện Phật', 'Chính giữa là ban Tam bảo, hai bên là ban Đức Ông và ban Đức Thánh Hiền. Kéo để nhìn quanh.', '<button class="btn btn-gold btn-block" data-v="g">Trở ra ống muống</button>', false);
        await bam($v('g')); await toi(true); c.ngoai = true; c.san = san; p.ti = TI_SAN; canh.catMay(); await toi(false);
    }
    /** Đi dạo tự do quanh chùa (sơ đồ chạm để đi). Đang đứng ở cảnh ngoài trời. */
    async function dao(batDau, xong) {
        const mo = await doi(import('./xuan-keo-dao.js?v=cd27')); het();
        await mo.daoChua(m, { dungH, mayH, bang, doi, het, ZH, vaoDien }, { batDau, xong }); an();
    }
    /** Ngày thường: qua tam quan ngoại, đi vòng đường hồ, qua cổng đá bên tam quan nội tới trước chùa Phật. */
    async function diVao() {
        await toi(true); if (!quanThe) m.choCanh(); await moQuanThe(null);
        dungH(0, 40); mayH(0, 2.5, 49, 0, 2.5, 31, 58); canh.catMay(); await veXong(); await toi(false);
        const $t = bang('Tam quan chùa Keo', 'Chùa Keo ở xã Vũ Tiên, tỉnh Hưng Yên. Qua tam quan ngoại là hồ nước trước chùa.', '<button class="btn btn-gold btn-block" data-v="g">Đi vào lễ</button><button class="btn btn-block xuan-dao" data-v="dao">Đi dạo quanh chùa trước</button>');
        const chon = await doi(new Promise(r => { $t('g').onclick = () => r(false); $t('dao').onclick = () => r(true); })); het(); an();
        if (chon) { await dao('cong', 'Vào lễ Phật'); await toi(true); vaoTrong(); c.hoi = hoi?.id || null; return; }
        await di([[0, 40], [0, 28.8]], 2200, 1.9, 4.2);
        mayH(4.2, 2.2, 21, 0, 1.3, 29, 58);
        await chang('Đường quanh hồ', 'Chùa có hồ bao ba mặt. Người đi lễ theo đường lát đá vòng quanh đầu hồ rồi mới tới tam quan nội.', 'Đi quanh hồ');
        await di([[0, 28.5], [40.3, 28.5], [40.3, 2.4], [16, 2.4], [3.2, 2.4]], 8800, 3.2, 5.4, true);
        dungH(3.2, 2.4); mayH(3.2, 2.3, 13, 1.0, 1.8, 0, 60);
        await chang('Tam quan nội', 'Đôi cánh cửa giữa chạm rồng đóng lại, người đi lễ vào bằng cổng đá bên.', 'Vào cổng bên');
        await di([[3.2, 2.4], [16, 2.4], [16, -.6], [15, -4], [14.3, -16.4], [0, -16.4]], 5200, 2.5, 4.6);
        quanThe.taiDen();   // khách đã tới trước chùa: tải đồ đền Thánh dần trong lúc lễ Phật
        await toi(true); vaoTrong(); c.hoi = hoi?.id || null;
    }
    /** Lễ Phật xong: sang đền Thánh ở phía sau rồi ra gác chuông. */
    async function sangDen() {
        await toi(true); const truoc = c.hoi; await moQuanThe(null); await doi(quanThe.taiDen());   // đền Thánh: đợi đồ thờ sau màn mờ
        dungH(9.9, -21.8); mayH(9.9, 3.2, -17.4, 9.9, 1.0, -25, 60); canh.catMay(); await toi(false);
        await di([[9.9, -21.8], [9.9, -40.6], [0, -41.2]], 4600, 3.2, 4.4);   // đi từ bên kia cổng gỗ, máy cao hơn đầu một chút để khỏi vướng mái hành lang
        await toi(true); dungH(-.6, -43.4); mayH(.15, 1.8, -40.1, -.1, 1.25, -46.6, 64); banLe = DIEM.giaRoi; canh.catMay(); await toi(false);   // mờ rồi mới vào trong toà, máy không lao xuyên mái
        await chang('Đền Thánh', 'Sau chùa Phật là đền thờ Thiền sư Dương Không Lộ. Tượng gỗ trầm trong cung cấm đóng quanh năm; khách không vào Thượng Điện mà bái trước pho tượng đồng ở hiên sau toà Phụ Quốc, trước cửa cung cấm.', 'Sắm lễ dâng Thánh');
        const mamDen = await le.samLe(true); an();
        const ban = leDen(quanThe.goc), nhinBan = () => { mayH(...DIEM.giaRoi.may); canh.catMay(); };   // chuyển thẳng: lia dần thì máy đâm qua bức hoành phi
        try {
            nhinBan();
            await le.datLe(mamDen, 'Đặt lễ ở đền', 'Đặt lên nhang án toà Giá Roi, dâng bằng hai tay.', async v => { p.dang = 'giu'; await chay(800, u => ban.dat(v.id, u)); keu('dap', { vol: .35, pitch: 1.5 }); p.dang = ''; });
            // Đặt lễ xong thì vào hiên sau toà Phụ Quốc, lễ trước pho tượng đồng như lời dẫn; hạ lễ lại ra nhang án Giá Roi
            await toi(true); dungH(-1.1, -59.3); mayH(...DIEM.tuongDong.may); banLe = DIEM.tuongDong; canh.catMay(); await toi(false);
            await le.khan('Khấn Đức Thánh', KHAN.thanh(ngayNay), 'Đứng trước pho tượng đồng, chắp tay búp sen, đọc thầm. Chỗ “…” xưng tên và nơi ở của mình.');
            await le.lay('Lễ Đức Thánh', 4, 'Theo tục dân gian, lễ Thánh bốn lạy. Chọn cách hợp với sức mình.', le.vi('Dân gian giữ lệ lễ Thánh, lễ người đã khuất bốn lạy; nhiều người chỉ chắp tay vái ba vái. Chùa Keo không công bố quy định nên bạn lễ theo cách nhà mình vẫn làm cũng được.', 'hodongba.vn về vái lạy'), (cach, i) => { p.dang = i < 0 ? '' : cach === 'lay' ? 'lay' : 'vai'; if (i >= 0) { keu('chuong', { vol: .5, pitch: .6 }); setTimeout(() => { p.dang = ''; }, 700 * nhanh + 150); } });
            await toi(true); dungH(-.6, -43.4); nhinBan(); banLe = DIEM.giaRoi; await toi(false);
            await le.haLe(mamDen, 'Xin hạ lễ ở đền'); p.dang = ''; an();
        } finally { ban.don(); }
        await toi(true); dungH(-.55, -51.1, PI); mayH(...DIEM.congDong.may); banLe = DIEM.congDong; canh.catMay(); await toi(false);
        await le.vaiBan('Vái án công đồng', 'Giữa toà Thiêu Hương là án bát hương công đồng. Đi qua ban nào thì vái ban ấy.', null, le.vi('Án công đồng là nơi thắp hương chung cho chư vị thờ trong đền. Chùa Keo không công bố thứ tự lễ, nên web vái theo đúng lối đi từ Giá Roi vào.', 'tục chung; chưa có quy định riêng của chùa Keo'), () => { p.dang = 'vai'; keu('chuong', { vol: .35, pitch: .7 }); setTimeout(() => { p.dang = ''; }, 700 * nhanh + 150); });
        thoiNe(); dungH(-3.1, -49.68, -2.0); p.y = .33; p.ti = TI_SAN; mayH(.5, 2.15, -50.4, -4.7, 1.05, -50.4, 58);
        await chang('Thiêu Hương', 'Hai đầu hiên có đôi ngựa gỗ, một hồng một bạch. Trong cùng là Thượng Điện, cung cấm, thường đóng cửa.', 'Ra gác chuông');
        await toi(true); p.y = 0; dungH(2, -40.2); mayH(-3.6, 2.6, -40.2, 5.5, 1.2, -40.6, 60); canh.catMay(); await toi(false);
        await di([[2, -40.2], [9.9, -40.8], [9.9, -68.5], [2.2, -70.6]], 5600, 3.0, 5.0);
        dungH(2.2, -70.6, PI + .4); mayH(...(nen.clientHeight < 640 ? [9.2, 2.8, -66, 0, 8.4, -75.5, 86] : [8, 2.3, -65.1, 0, 4.9, -75.5, 74]));   // màn hình thấp: tờ việc chiếm hai phần ba, đứng góc đông nhìn ngước cho đủ ba tầng mái
        const $g = bang('Gác chuông', 'Ba tầng, mười hai mái. Tầng một treo khánh đá, tầng hai treo chuông đồng lớn, trên cùng là chuông nhỏ.', '<div class="cap-nut"><button class="btn" data-v="c">Nghe chuông</button><button class="btn btn-gold" data-v="g">Lễ xong</button></div><button class="btn btn-block ln-que-nut" data-v="q">Ra đình xin một quẻ đầu năm</button><p class="ln-nho">Xin quẻ là tục dân gian ở đình, đền, không phải nghi thức nhà Phật. Mỗi ngày một quẻ.</p><button class="text-button xuan-dao" data-v="dao">Đi dạo quanh chùa</button>');
        $g('c').onclick = () => keu('chuong', { vol: .8, pitch: .75 }); const chon = await doi(new Promise(r => { $g('g').onclick = () => r(false); $g('dao').onclick = () => r(true); $g('q').onclick = () => { xinQue = true; r(false); }; })); het(); an();
        if (chon) await dao('gacchuong', 'Lễ xong');
        await toi(true); vaoTrong(); c.hoi = truoc;
    }
    async function sanHoi() {
        await toi(true); if (!quanThe) m.choCanh(); await moQuanThe(hoi.id);
        const dan = (id, x, z, h, v = 0, dang = '', cg = 0, ao = 0) => ({ id, cg, ao, ti: TI_SAN, x, z: ZH + z, h, v, dang });
        const dau = xemTruoc ? 'Xem trước. ' : '', thu = hoi.id === 'thu', xuan = hoi.id === 'xuan';
        // ba người thi chạy giải quanh sân
        const chayGiai = t => [0, 1, 2].map(i => { const a = t * (.9 - i * .06) + i * 1.4, x = Math.sin(a) * 3.2, z = -10 - Math.cos(a) * 5.4; return dan('chay' + i, x, z, Math.atan2(Math.cos(a) * 3.2, Math.sin(a) * 5.4), 3.2, '', [1, 5, 3][i], [1, 4, 0][i]); });
        const ban = [dan('hoi1', -6.15, -5.7, 1.9, 0, 'quy', 10, 1)];
        c.san = xuan ? t => chayGiai(t).concat(ban) : () => [];
        const veCho = () => { if (xuan) dungH(-1.6, -3.6, -2.2); else dungH(-8.5, 3, 2.6); };
        veCho();
        // máy quay bám đoàn rước đang đi, hoặc chiếc thuyền đang bơi
        let bam_ = 0; const theoAi = (o, may_) => { const lan = ++bam_; const theo = () => { if (lan !== bam_ || m.dongRoi() || boQua) return; may_(...o()); requestAnimationFrame(theo); }; theo(); };
        // các góc xem: [tên, máy]
        const toanCanhH = () => mayH(0, 50, 62, 0, 0, -16, 54), gacChuong = () => mayH(12.5, 9, -59, 0, 4, -75.5, 56);
        const GOC = !thu && !xuan ? [toanCanhH, () => mayH(2, 8, 66, -6, 5, 45, 52)]
            : thu ? [toanCanhH, () => theoAi(() => quanThe.giuaDoan(performance.now() / 1000), (x, z) => mayH(x * .8, 11, z + 14, x, .8, z - 1.5, 54)), () => theoAi(() => quanThe.thuyen(), (x, z) => mayH(x, 6.5, z + 10, x, .2, z - .5, 52)), gacChuong]
            : [toanCanhH, () => mayH(0, 27, 6, 0, 0, -9.5, 58), () => mayH(5.5, 6.5, 19, 6, .4, 8, 58), gacChuong];
        const DEM = [() => mayH(0, 9, -.5, 0, .3, -12, 62), () => mayH(4, 16, 22, -3, 4, -24, 56)];
        const xem = i => { bam_++; (c.dem ? DEM : GOC)[i](); };
        let iG = 0; xem(0); canh.catMay(); await veXong(); await toi(false); keu('trong', { vol: .7 });
        const xong = xemTruoc || !chiChua ? 'Xem xong' : 'Vào lễ';
        for (;;) {
            const ds = c.dem ? DEM : GOC;
            const chu = c.dem ? 'Đêm rằm: sau khi rước Thánh hồi cung, mười hai trai chân kiệu chèo cạn chầu Thánh.' : dau + hoi.loi;
            const $v = bang(c.dem ? 'Đêm rằm tháng 9' : hoi.ten, chu, `<div class="cap-nut"><button class="btn${xuan ? '' : ' btn-gold'}" data-v="goc">Xem góc khác</button>${thu ? `<button class="btn" data-v="dem">${c.dem ? 'Về ban ngày' : 'Xem đêm rằm'}</button>` : xuan ? '<button class="btn btn-gold" data-v="g">Kéo lửa nấu cơm</button>' : ''}</div><button class="text-button" data-v="x">${xong}</button>`, false);
            const viec = await doi(new Promise(r => { for (const k of ['goc', 'dem', 'g', 'x']) { const n = $v(k); if (n) n.onclick = () => r(k); } const f = () => { if (m.dongRoi() || boQua) r('x'); }; f(); })); het();
            if (viec === 'x') { bam_++; break; }
            if (viec === 'goc') { iG = (iG + 1) % ds.length; xem(iG); keu('giay', { vol: .5 }); continue; }
            if (viec === 'dem') { await toi(true); c.dem = !c.dem; iG = 0; xem(0); if (c.dem) dungH(2.4, -3.4, PI + .3); else veCho(); canh.catMay(); await toi(false); keu(c.dem ? 'chuong' : 'trong', { vol: .7 }); continue; }
            // kéo lửa nấu cơm
            bam_++; const diCu = [p.x, p.z, p.h]; p.v = 0; dungH(-4.15, -6.2, -PI / 2); p.dang = 'quy'; mayH(-3.4, 3.4, -2.3, -4.8, .4, -7.1, 66); canh.catMay();
            const $k = bang('Kéo lửa nấu cơm', 'Bấm liền tay cho thanh tre cọ nóng lên. Ngơi tay là nguội.', '<button class="btn btn-gold btn-lg btn-block xuan-giu" data-v="g">Kéo!</button>', false);
            const nut = $k('g'); let k = 0, luc = performance.now(), lan = 0;
            await doi(new Promise(r => { nut.onclick = () => { k = Math.min(1, k + .075); lan++; p.dang = lan % 2 ? 'giu' : 'quy'; keu('cac', { vol: .35, pitch: .8 + k }); rungMay(8); if (lan % 3 === 0) canh.phun(-5.2, .3, ZH - 6.05, 3, { m: k > .6 ? ['#ff9a3a', '#ffd263'] : ['#8a8a94', '#b8b8c0'], luc: .5, len: 1.1, co: .07, song: .9, nang: -.4 }); };
                const f = () => { if (m.dongRoi() || boQua) { r(); return; } const n = performance.now(), dt = Math.min(.05, (n - luc) / 1000); luc = n; if (k < 1) k = Math.max(0, k - dt * .085); c.bep = k >= 1 ? 1 : Math.max(0, k - .45) * .6; nut.style.setProperty('--k', k); if (k >= 1) r(); else requestAnimationFrame(f); }; f(); })); het();
            nut.disabled = true; c.bep = 1; p.dang = 'vui'; keu('win', { vol: .7 }); rungMay(40); canh.phun(-5.2, .9, ZH - 6.2, 30, { m: ['#ffd263', '#ff7a3a', '#fff1c0'], luc: 2.2, len: 1.4, co: .09 });
            const $c = bang('Lửa bén rồi!', 'Niêu cơm sôi lục bục, cả đội vỗ tay. Ở hội thật, đội nào cơm chín dẻo trước thì thắng.', '<button class="btn btn-gold btn-block" data-v="g">Xong</button>', false); await bam($c('g')); p.dang = ''; p.x = diCu[0]; p.z = diCu[1]; p.h = diCu[2]; xem(iG = 1); canh.catMay();
        }
        an();
    }

    try {
        // ---------- Ngoài cửa ----------
        if (!chiChua) await toi(true); else man.classList.add('bat');
        canh.chua(); S.chua = c;
        if (hoi && hoi.id !== 'ky' && (xemTruoc || chiChua)) { // lễ kỵ chỉ có lễ, không mở sân hội
            p.ti = .85; p.tay = '';
            await sanHoi(); if (xemTruoc) throw new Error('boqua');
            await toi(true); c.san = null; c.ngoai = false; c.dem = false; c.bep = 0;
        } else if (chiChua) {
            await diVao();
        } c.ngayNgoai = chiChua; S.anToi = false; p.ti = .85; p.v = 0; p.dang = ''; p.tay = ''; dung(0, 2.25);
        may(1.5, 2.7, 8.8, 0, 1.75, 0, 58, .15); canh.catMay();
        // Đợi khung hình đầu của chùa vẽ xong mới bỏ màn chờ, khỏi thấy màn đen.
        await doi(new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); m.moCanh(); await toi(false);
        keu('chuong', { vol: .45, pitch: .6 });
        dung(-1.1, 6.1, 1.99); may(1.15, 2.75, 10.9, 0, 1.15, 5.9, 60, .15); canh.catMay(); p.dang = '';   // Dê đứng bên lư hương, quay vào lư: không che lư và bát hương
        await le.chuanBi(); mamLe = await le.samLe(); an();
        await le.thapHuong(buocHuong => {
            if (buocHuong === 'cham') { p.dang = 'giu'; canh.phun(0, 1.75, Z0 + 5.72, 8, { m: ['#ffd263', '#ff9a4a'], luc: .4, len: .7, co: .04, song: .8, nang: .5 }); }
            if (buocHuong === 'vai') { p.dang = 'vai'; setTimeout(() => { p.dang = 'giu'; }, 700 * nhanh + 150); }
            if (buocHuong === 'cam') { p.v = 1.6; chay(700, (u, e) => dung(-1.1 + .15 * e, 6.1 - .2 * e, 1.99)).then(() => { p.v = 0; p.dang = ''; c.nen = true; keu('giay', { vol: .6 }); canh.phun(0, 1.75, Z0 + 5.72, 14, { m: ['#ffd263', '#ff9a4a'], luc: .6, len: .9, co: .05, song: .9, nang: .5 }); }).catch(() => {}); }
        });
        let $v;
        an(); p.v = 2.4; may(3.0, 2.8, 9.4, 0, 1.6, 1.5, 58, .15); await chay(1600, (u, e) => dung(-.95 * (1 - e) - .55 * Math.sin(Math.PI * e), 5.9 - 3.65 * e)); p.v = 0;
        may(1.5, 2.7, 8.8, 0, 1.75, 0, 58, .15);
        $v = bang('Trước cửa Tam bảo', 'Nhiều chùa mời khách để dép ngoài thềm, ngả nón và nói khẽ.', '<button class="btn btn-gold btn-block" data-v="g">Bỏ dép, ngả nón</button>');
        await bam($v('g')); c.dep = true; keu('dap', { vol: .5, pitch: 1.2 }); p.dang = 'vai';
        $v = bang('Bước vào điện', 'Đi nhẹ, nhấc chân qua bậu cửa, đừng giẫm lên.', '<button class="btn btn-gold btn-block" data-v="g">Đẩy cửa bước vào</button>');
        await bam($v('g')); an(); p.dang = '';
        keu('cac', { vol: .7, pitch: .55 }); keu('chuong', { vol: .8, pitch: .5 });
        may(.5, 2.35, 7.0, 0, 2.6, -8, 58);
        await chay(1900, (u, e) => { c.cua = e; c.sang = .06 * e; });
        // Đi qua bậu cửa, máy theo sau lưng rồi nâng lên nhìn trọn điện
        let quaBau = false; const z0 = 2.25, z1 = -5.4; p.v = 2.4; c.mo = true;
        await chay(4200, (u, e) => {
            const z = z0 + (z1 - z0) * e, x = -.35 * e; dung(x, z); p.z = Z0 + z; p.y = z < .55 && z > -.55 ? Math.sin((z + .55) / 1.1 * PI) * .3 : 0;
            if (!quaBau && z < .7) { quaBau = true; hien('Nhấc chân qua bậu cửa', 2200); keu('dap', { vol: .4 }); }
            may(x * .3 + .35 * (1 - e), 2.35 + .35 * e, Math.max(z + 4.6 - 1.2 * e, -1.4), 0, 2.4 + .4 * e, z - 7, 58);
        });
        p.v = 0; p.y = 0; hien(chiChua ? 'Tam bảo chùa Keo' : 'Chùa làng đêm giao thừa', 2600);
        await chay(700, () => {}); S.anToi = true; may(0, 2.5, -2.2, 0, 2.2, -13, 60);
        await chay(900, () => {}); may(0, 2.7, -2.6, 0, 4.3, -14.5, 60);
        await cho(1700 * nhanh + 300);

        // ---------- Trình Đức Ông trước khi lễ Phật ----------
        // Cảnh đã dựng ban (KE có tên Đức Ông) thì máy quay sang ban, chưa dựng thì nhìn về chính điện.
        const banDucOng = KE.some(k => k[0] === 'Đức Ông') ? DIEM.ducOng : DIEM.chinhDien;
        dung(-.35, -6.6); may(...banDucOng.may); banLe = banDucOng;
        await le.vaiBan('Trình Đức Ông trước', 'Lễ ban Đức Ông trước để trình, rồi mới lễ Phật.', KHAN.ducOng(ngayNay), le.vi('Đức Ông là vị coi giữ đất đai, cửa chùa, nên nhiều chùa miền Bắc trình ngài trước. Ảnh tư liệu chùa Keo có ban Đức Ông; nhà chùa không công bố quy định thứ tự.', 'VnEconomy và Báo Hà Tĩnh về thứ tự hành lễ; ảnh chùa Keo của Võ Văn Tường'), () => { p.dang = 'vai'; keu('chuong', { vol: .35, pitch: .7 }); setTimeout(() => { p.dang = ''; }, 700 * nhanh + 150); });

        // ---------- Đặt lễ lên ban ----------
        may(...DIEM.chinhDien.may); banLe = DIEM.chinhDien;
        await le.datLe(mamLe, 'Đặt lễ lên ban Tam bảo', 'Chạm từng món, dâng bằng hai tay. Bàn Phật chỉ đặt đồ chay.', async v => {
            p.dang = 'giu'; c.tu = S.anToi ? [0, .9, -9.2] : [p.x, .9, p.z - Z0]; not(3 + (v.canh ?? 1) * 2, { vol: .6 });
            if (v.canh === undefined) { await cho(260 * nhanh + 60); p.dang = ''; return; }
            const i = v.canh; await chay(900, u => { c.le[i] = Math.max(.001, u); }); keu('dap', { vol: .45, pitch: 1.5 }); canh.phun(...[[-.38, 1.35, -11.43], [.38, 1.35, -11.43], [0, 1.4, -11.25]][i].map((t, j) => j === 2 ? t + Z0 : t), 14, { m: ['#ffd263', '#fff1c0'], luc: .8, len: .7, co: .05, nang: .4, song: .9 }); p.dang = '';
        });
        keu('chuong', { vol: .8 }); c.chuong++;

        // ---------- Thắp đèn ----------
        may(.2, 3.25, -2.0, -.1, 2.4, -13, 58);
        $v = bang('Thắp đèn dâng Phật', 'Giữ nút để thắp từng ngọn, cả điện sáng dần.', '<button class="btn btn-gold btn-block xuan-giu" data-v="g">Giữ để thắp đèn</button>'); p.dang = 'giu';
        { let k = 0, cham = false, luc = performance.now(); const nut = $v('g'); m.nutGiu(nut, x => { cham = x; });
            await doi(new Promise(r => { const f = () => { if (m.dongRoi() || boQua) { r(); return; } const n = performance.now(), dt = Math.min(.05, (n - luc) / 1000); luc = n; const cu = Math.floor(k * 8); if (cham) k = Math.min(1, k + dt / 3.2); c.sang = .06 + .94 * k; nut.style.setProperty('--k', k); if (Math.floor(k * 8) > cu) { not(1 + Math.floor(k * 8), { vol: .55 }); rungMay(14); } if (k < 1) requestAnimationFrame(f); else r(); }; f(); })); het(); nut.disabled = true; }
        p.dang = ''; c.sang = 1; c.chuong++; keu('chuong', { vol: 1, pitch: .65 }); rungMay(40); $v('loi').textContent = 'Cả điện sáng ấm.'; await cho(1500);

        // ---------- Khấn ----------
        may(.5, 2.9, -4.0, -.65, 1.0, -12, 56); p.dang = 'quy'; c.tam = .4; c.mo = false;
        may(.1, 2.9, -6.6, -.1, 3.2, -15, 52);
        await le.khan('Khấn Tam bảo', KHAN.phat(ngayNay), 'Quỳ chếch một bên, chắp tay búp sen, đọc thầm. Chỗ “…” xưng tên và nơi ở của mình.');
        c.tam = .8; c.chuong++; c.mo = true;

        // ---------- Lạy Phật ----------
        may(.5, 2.9, -4.0, -.65, 1.0, -12, 56);
        await le.lay('Lễ Phật', 3, 'Ba lạy kính Phật, Pháp, Tăng. Chọn cách hợp với sức mình.', le.vi('Lạy Phật ba lạy, trước và sau mỗi lạy đều xá. Không quỳ chính giữa điện vì đó là chỗ của người chủ lễ.', 'chuahue.vn về chắp tay, xá, lạy; tapchicongthuong.vn; Hoatieu'), (cach, i) => {
            if (i < 0) { p.dang = cach === 'lay' ? 'quy' : ''; return; }
            p.dang = cach === 'lay' ? 'lay' : 'vai'; c.chuong++; keu('chuong', { vol: .9, pitch: .55 }); rungMay(25); setTimeout(() => { if (p.dang === 'lay') p.dang = 'quy'; else if (p.dang === 'vai') p.dang = ''; }, 700 * nhanh + 150);
        });
        c.tam = 0; p.dang = ''; hien('Lòng thành gửi tới, nhẹ người đi về', 2600); await cho(900);

        // ---------- Lễ Phật xong mới sang ban Đức Thánh Hiền ----------
        may(...DIEM.thanhHien.may); banLe = DIEM.thanhHien;
        await le.vaiBan('Vái ban Đức Thánh Hiền', 'Lễ Phật xong thì sang vái các ban bên.', null, le.vi('Ban Đức Thánh Hiền thường được hiểu là thờ ngài A Nan. Thứ tự chung là Đức Ông, Tam bảo, rồi tới Thánh Hiền và các ban khác.', 'VnEconomy; ảnh chùa Keo của Võ Văn Tường'), () => { p.dang = 'vai'; keu('chuong', { vol: .35, pitch: .7 }); setTimeout(() => { p.dang = ''; }, 700 * nhanh + 150); });

        // ---------- Công đức tượng trưng ----------
        thoiNe(); may(-2.0, 3.25, -6.9, -1.45, .6, -10.9, 54); p.v = 2; await chay(1200, (u, e) => dung(-.85 - .15 * e, -9.3 - .5 * e, u < .8 ? Math.atan2(-.15, -.5) : Math.atan2(-1.05, -1.2))); p.v = 0;
        await le.congDuc(() => { p.dang = 'giu'; canh.phun(-2.05, 1.2, Z0 - 11.0, 12, { m: ['#ffd263', '#ff6a4a'], luc: .5, len: .8, co: .05, song: .7, nang: .3 }); setTimeout(() => { p.dang = ''; }, 1000 * nhanh + 100); });

        // ---------- Ngắm chùa ----------
        p.v = 2.2; may(.1, 3.0, -4.2, 1.15, 1.15, -10.4, 56); await chay(1700, (u, e) => { const x = -1.0 + (.45 + 1.0) * e, z = -9.8 + (-9.0 + 9.8) * e; dung(x, z, u < .85 ? Math.atan2(1.6, 1.0) : Math.atan2(1.9, -1.35)); }); p.v = 0;
        p.dang = ''; dung(-1.5, -6.6); const toanCanh = () => may(0, 2.9, -2.4, 0, 2.6, -14, 60);
        toanCanh(); S.nhinDuoc = true; S.nhin = [0, 0]; banLe = DIEM.chinhDien;
        $v = bang('Đợi một tuần hương', 'Hương đang cháy. Kéo để nhìn quanh, chạm chấm vàng để nghe chuyện, không cần vội.', `<div class="ln-tuan" aria-hidden="true"><i></i></div><div class="cap-nut"><button class="btn" data-v="ke">Chỗ kế tiếp</button><button class="btn btn-gold" data-v="g">Xin hạ lễ</button></div>`, false);
        diem = document.createElement('div'); diem.className = 'xuan-diem'; diem.innerHTML = KE.map((k, i) => `<button data-k="${i}">${k[0]}</button>`).join(''); nen.append(diem);
        const nut = [...diem.children]; let dangKe = -1; $v('ke').onclick = () => nut[(dangKe + 1) % nut.length].onclick(); nut.forEach((b, i) => { b.onclick = () => { dangKe = i; const [ten, x, y, z, loi, xa, ny = y - .15, rong = 0] = KE[i], h = Math.atan2(-x * .8, 5 - z * .18), ex = x + Math.sin(h) * xa * .75, ey = Math.max(2.1, Math.min(3.4, ny + .45)), ez = Math.min(-1.2, z + Math.cos(h) * xa); let goc = 48; if (rong) goc = Math.min(68, Math.max(48, 360 / Math.PI * Math.atan(rong / Math.hypot(ex - x, ey - ny, ez - z) / (nen.clientWidth / nen.clientHeight)))); S.nhin = [0, 0]; banLe = null; may(ex, ey, ez, x, ny, z, goc);   /* đang ngắm một món: khung hình thôi giữ mặt tượng Tam bảo, kẻo món thấp (chuông, mõ, hòm) bị đẩy khỏi màn */ nen.querySelector('.xuan-le h2').textContent = ten; nen.querySelector('.xuan-le [data-v=loi]').textContent = loi; nut.forEach(q => q.classList.toggle('chon', q === b)); keu(ten === 'Chuông gia trì' ? 'chuong' : ten === 'Mõ' ? 'cac' : 'giay', { vol: .7 }); if (ten === 'Chuông gia trì') c.chuong++; }; });
        const dat = () => { if (!diem?.isConnected || m.dongRoi()) return; const day = nen.querySelector('.xuan-le')?.getBoundingClientRect(), W = nen.clientWidth, dung2 = [];
            const than = []; for (const [ten, ds] of Object.entries(THAN_TUONG)) for (const [x0, x1, y0, y1, z] of ds) { const g = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => canh.chieu(x, y, Z0 + z)); if (g.every(d => d[2])) than.push([ten, Math.min(...g.map(d => d[0])), Math.max(...g.map(d => d[0])), Math.min(...g.map(d => d[1])), Math.max(...g.map(d => d[1]))]); }
            const deTuong = (ten, sx, sy) => than.some(([t, a, b, c, d]) => { const ria = t === ten ? 0 : 8; return sx > a - ria && sx < b + ria && sy > c - ria && sy < d + ria; });
            nut.forEach((b, i) => { const [ten, x, y, z] = KE[i], [sx, sy, truoc] = canh.chieu(NHAN_X[ten] ?? x, NHAN_Y[ten] ?? y, Z0 + z); let an2 = i === dangKe || !truoc || sx < 40 || sx > W - 40 || sy < 70 || (day && sx > day.left - 30 && sx < day.right + 30 && sy > day.top - 24); if (!an2) { let yy = sy; for (let k = 0; k < 4 && dung2.some(([a, d]) => Math.abs(a - sx) < 46 && Math.abs(d - yy) < 46); k++) yy += 46; an2 = deTuong(ten, sx, yy) || dung2.some(([a, d]) => Math.abs(a - sx) < 46 && Math.abs(d - yy) < 46); if (!an2) { dung2.push([sx, yy]); b.style.transform = `translate(${Math.round(sx)}px,${Math.round(yy)}px) translate(-50%,-50%)`; } } b.hidden = an2; });
            requestAnimationFrame(dat); }; dat();
        await bam($v('g'));
        diem?.remove(); diem = null; S.nhinDuoc = false; S.nhin = null; an(); het();

        // ---------- Hạ lễ, thụ lộc ----------
        may(.5, 2.9, -4.0, -.65, 1.0, -12, 56); c.mo = false; banLe = DIEM.chinhDien;
        p.dang = 'vai'; await le.haLe(mamLe, 'Xin hạ lễ', LOC[Math.floor(Math.random() * LOC.length)]); p.dang = 'vui'; c.le = [0, 0, 0]; canh.phun(p.x, 1.6, p.z, 30, { m: ['#ffd263', '#ff7a3a', '#fff1c0'], luc: 2, len: 1.4, co: .09 });
        await cho(700 * nhanh + 100); p.dang = ''; an(); thoiNe();
        if (chiChua) await sangDen();
    } catch (e) { if (e.message !== 'boqua') throw e; }
    c.ngoai = false; c.san = null;
    // ---------- Ra sân ----------
    diem?.remove(); diem = null; S.nhinDuoc = false; S.nhin = null; an(); het(); thoiNe();
    await toi(true); S.chua = null; p.ti = 1; p.y = 0; p.v = 0; p.dang = '';
    return Object.assign(() => { man.classList.remove('bat'); setTimeout(() => man.remove(), 700); }, { xinQue }); // người gọi đặt người chơi ra sân xong mới mở màn
}
