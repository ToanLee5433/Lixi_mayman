// Buổi lễ đầu năm: thắp một nén ở lư hương ngoài sân, bỏ dép, đẩy cửa, dâng lễ chay, thắp đèn, ba lạy, khấn, công đức tượng trưng, thụ lộc, ngắm chùa.
// Web không nhận tiền, không xin xỏ được mất; web không hỏi và không lưu điều người chơi khấn. Cảnh ở xuan-chua.js.
const Z0 = -300, PI = Math.PI;

const LOC = ['Năm mới thân khỏe, tâm an.', 'Gieo một lời lành, cả nhà cùng vui.', 'Bớt giận một chút, thêm thương một chút.', 'Đi xa nhớ đường về, ở nhà nhớ hỏi han.', 'Làm việc gì cũng để tâm vào đó.', 'Có hiếu với người ngồi cùng mâm là phúc lớn.', 'Chậm một nhịp thì nghe được nhau.', 'Biết đủ thì ngày nào cũng là Tết.'];
const KE = [ // [tên, x, y, z, lời kể, máy đứng cách bao xa]
    ['Đức Phật', 0, 4.05, -15.2, 'Đức Phật ngồi kiết già trên đài sen, hai tay kết ấn thiền định, ở bậc cao nhất của Tam bảo. Hai vị Bồ Tát đội mũ ngồi hầu hai bên.', 7.5],
    ['Thích Ca sơ sinh', 0, 2.25, -13, 'Tượng Phật lúc mới sinh đứng giữa vòng chín rồng, một tay chỉ trời, một tay chỉ đất. Nhiều chùa miền Bắc đặt ở bậc thấp, gần người đi lễ nhất.', 4.2],
    ['Chuông gia trì', -2.3, 1.05, -10.35, 'Tiếng chuông mở đầu, kết thúc khóa lễ và báo từng lạy, để cả điện cùng cúi một nhịp.', 3.6],
    ['Mõ', 1.7, .95, -10.08, 'Mõ giữ nhịp tụng kinh. Mõ tạc hình cá vì cá không bao giờ nhắm mắt, nhắc người tu chớ lơ là.', 3.6],
    ['Câu đối', 2.85, 3.0, -7.7, '“Chuông sớm gọi người về bến giác, hương xuân đưa phúc đến muôn nhà.”', 5],
    ['Hương vòng', 1.9, 4.45, -8.9, 'Vòng hương lớn treo cao, cháy chậm suốt ngày đêm, bên dưới thả một dải giấy cầu an.', 4],
    ['Đức Thánh Hiền', 6.15, 2.5, -5.6, 'Ban Đức Thánh Hiền, thường được hiểu là ngài A Nan, người học trò nghe nhiều nhớ lâu nhất của Phật.', 4.6],
    ['Hòm công đức', -2.05, 1.0, -11.0, 'Hòm tiền dầu nhang góp vào việc giữ gìn chùa. Công đức tùy tâm, không phải cứ nhiều tiền là nhiều phúc. Ở đây chỉ là tượng trưng.', 3.4]
];

export async function diLe(m) {
    // chiChua: vào từ nút "Đi lễ chùa", không có làng bên ngoài nên lễ xong là về sạp.
    // hoi: lễ hội của ngày hôm nay (hoặc hội đang xem trước), xem xuan-le-hoi.js
    const { canh, p, S, nen, keu, not, rungMay, het, hien, calm, chiChua, hoi = null, xemTruoc = false } = m, nhanh = calm ? .35 : 1;
    let boQua = false, baoBo; const choBo = new Promise((_, no) => { baoBo = no; }); choBo.catch(() => {});
    const doi = x => Promise.race([x, choBo]), cho = ms => doi(m.cho(ms)).then(het), bam = n => doi(m.bam(n)).then(het);
    const chay = (ms, f) => doi(new Promise(r => { const l = performance.now(), b = () => { if (m.dongRoi() || boQua) { r(); return; } const u = Math.min(1, (performance.now() - l) / Math.max(1, ms * nhanh)); f(u, u * u * (3 - 2 * u)); if (u < 1) requestAnimationFrame(b); else r(); }; b(); })).then(het);
    const may = (ex, ey, ez, nx, ny, nz, f = 56, xa = 0) => { S.may = { e: [ex, ey, Z0 + ez], n: [nx, ny, Z0 + nz], f, xa }; };
    const dung = (x, z, h = PI) => { p.x = x; p.z = Z0 + z; p.h = h; };
    const man = document.createElement('div'); man.className = 'xuan-man'; nen.append(man);
    const toi = async on => { man.classList.toggle('bat', on); await m.cho(calm ? 120 : 520); het(); };
    let diem = null;

    // Khách cùng lễ: hai người quỳ hai bên, thỉnh thoảng cúi lạy
    const khach = [{ id: 'le1', cg: 1, ao: 3, x: -2.15, z: -7.5, pha: 0 }, { id: 'le2', cg: 10, ao: 1, x: 2.35, z: -8.0, pha: 2.3 }, { id: 'le3', cg: 5, ao: 4, x: -3.35, z: -9.3, pha: 3.6 }].slice(0, document.documentElement.dataset.canh === 'it' ? 2 : 3);
    const c = { nen: false, cua: 0, sang: 0, le: [0, 0, 0], tu: [0, .9, -9.2], mo: false, tam: 0, chuong: 0, loc: 0, dep: false, hoi: hoi?.id || null, ngoai: false, dem: false, bep: 0, san: null, khach: t => c.san ? c.san(t) : !c.cua ? [] : khach.map(k => ({ id: k.id, cg: k.cg, ao: k.ao, ti: .74, x: k.x, z: Z0 + k.z, h: PI, v: 0, dang: (t + k.pha) % 6.4 < 1.5 ? 'lay' : 'quy' })) };

    /** Bảng việc gọn ở đáy màn, cảnh chùa vẫn chiếm phần lớn. */
    function bang(ten, chu, than = '', boqua = true) {
        const $v = m.moViec(`<h2>${ten}</h2>${chu ? `<p data-v="loi" role="status">${chu}</p>` : ''}${than}${boqua ? `<button class="text-button" data-v="bo">Lễ xong rồi, ${chiChua ? 'về sạp' : 'ra sân'}</button>` : ''}`, 'xuan-le');
        if (boqua) $v('bo').onclick = () => { boQua = true; baoBo(new Error('boqua')); };
        return $v;
    }
    const an = () => { m.viecAn(); };

    // ---------- Sân hội: toàn cảnh riêng ngoài trời, trò chơi và rước chỉ diễn ra ở đây, trong điện vẫn giữ yên ----------
    async function sanHoi() {
        await toi(true); S.anToi = false; p.y = 0; p.v = 0; p.dang = '';
        const mo = await doi(import('./xuan-hoi-canh.js?v=hoi3')), ZH = mo.ZH; canh.hoi(mo.dungHoi);
        const mayH = (ex, ey, ez, nx, ny, nz, f = 56) => { S.may = { e: [ex, ey, ZH + ez], n: [nx, ny, ZH + nz], f, xa: 0 }; };
        const dungH = (x, z, h = PI) => { p.x = x; p.z = ZH + z; p.h = h; };
        const dan = (id, x, z, h, v = 0, dang = '', cg = 0, ao = 0) => ({ id, cg, ao, ti: .74, x, z: ZH + z, h, v, dang });
        const dau = xemTruoc ? 'Xem trước. ' : '', thu = hoi.id === 'thu', xuan = hoi.id === 'xuan';
        c.ngoai = true; c.dem = false;
        // ba người thi chạy giải quanh sân
        const chayGiai = t => [0, 1, 2].map(i => { const a = t * (.9 - i * .06) + i * 1.4, x = Math.sin(a) * 1.9, z = -3 - Math.cos(a) * 3.1; return dan('chay' + i, x, z, Math.atan2(Math.cos(a) * 1.9, Math.sin(a) * 3.1), 3.2, '', [1, 5, 3][i], [1, 4, 0][i]); });
        const ban = [dan('hoi1', -4.5, 2.1, 2.2, 0, 'quy', 10, 1)];
        c.san = xuan ? t => chayGiai(t).concat(ban) : () => [];
        if (xuan) dungH(-1.4, 2.6, -2.2); else dungH(-9.4, 15.6, 2.3);
        // các góc xem: [tên, máy]
        const GOC = !thu && !xuan ? [['toàn cảnh', () => mayH(0, 21, 38, 0, 1.2, -1.5, 52)], ['cây phướn', () => mayH(3, 6, 36, -3.6, 4.2, 20, 52)]]
            : thu ? [['toàn cảnh', () => mayH(0, 21, 38, 0, 1.2, -1.5, 52)], ['đám rước', () => mayH(3.4, 7.5, 25, 7, 1, 11.5, 50)], ['thuyền cò cốc', () => mayH(0, 14, 31, 0, 0, 12.3, 48)], ['gác chuông', () => mayH(7, 12, 1, 0, 5, -28, 52)]]
            : [['toàn cảnh', () => mayH(0, 21, 38, 0, 1.2, -1.5, 52)], ['sân hội', () => mayH(0, 15, 12.5, -.4, 0, -3.2, 54)], ['cầu ngô, bắt vịt', () => mayH(-1.5, 6.5, 23, 2.4, .5, 10.5, 50)], ['gác chuông', () => mayH(7, 12, 1, 0, 5, -28, 52)]];
        const DEM = [['chèo cạn', () => mayH(0, 7.6, 3.2, 0, .3, -2.6, 62)], ['toàn cảnh đêm rằm', () => mayH(2, 11, 24, -1, 4, -10, 56)]];
        let iG = 0; GOC[0][1](); canh.catMay(); await toi(false); keu('trong', { vol: .7 });
        const xong = xemTruoc || !chiChua ? 'Xem xong' : 'Vào lễ';
        for (;;) {
            const ds = c.dem ? DEM : GOC;
            const chu = c.dem ? 'Đêm rằm: sau khi rước Thánh hồi cung, mười hai trai chân kiệu chèo cạn chầu Thánh.' : dau + hoi.loi;
            const $v = bang(c.dem ? 'Đêm rằm tháng 9' : hoi.ten, chu, `<div class="cap-nut"><button class="btn${xuan ? '' : ' btn-gold'}" data-v="goc">Xem góc khác</button>${thu ? `<button class="btn" data-v="dem">${c.dem ? 'Về ban ngày' : 'Xem đêm rằm'}</button>` : xuan ? '<button class="btn btn-gold" data-v="g">Kéo lửa nấu cơm</button>' : ''}</div><button class="text-button" data-v="x">${xong}</button>`, false);
            const viec = await doi(new Promise(r => { for (const k of ['goc', 'dem', 'g', 'x']) { const n = $v(k); if (n) n.onclick = () => r(k); } const f = () => { if (m.dongRoi() || boQua) r('x'); }; f(); })); het();
            if (viec === 'x') break;
            if (viec === 'goc') { iG = (iG + 1) % ds.length; ds[iG][1](); keu('giay', { vol: .5 }); continue; }
            if (viec === 'dem') { await toi(true); c.dem = !c.dem; iG = 0; (c.dem ? DEM : GOC)[0][1](); dungH(c.dem ? 2.6 : -9.4, c.dem ? 4 : 15.6, c.dem ? PI + .5 : 2.3); canh.catMay(); await toi(false); keu(c.dem ? 'chuong' : 'trong', { vol: .7 }); continue; }
            // kéo lửa nấu cơm
            const diCu = [p.x, p.z, p.h]; p.v = 0; dungH(-2.35, 1.3, -PI / 2); p.dang = 'quy'; mayH(-2.7, 3.25, 3.55, -2.75, .3, 1.25, 66); canh.catMay();
            const $k = bang('Kéo lửa nấu cơm', 'Bấm liền tay cho thanh tre cọ nóng lên. Ngơi tay là nguội.', '<button class="btn btn-gold btn-lg btn-block xuan-giu" data-v="g">Kéo!</button>', false);
            const nut = $k('g'); let k = 0, luc = performance.now(), lan = 0;
            await doi(new Promise(r => { nut.onclick = () => { k = Math.min(1, k + .075); lan++; p.dang = lan % 2 ? 'giu' : 'quy'; keu('cac', { vol: .35, pitch: .8 + k }); rungMay(8); if (lan % 3 === 0) canh.phun(-3.4, .3, ZH + 1.45, 3, { m: k > .6 ? ['#ff9a3a', '#ffd263'] : ['#8a8a94', '#b8b8c0'], luc: .5, len: 1.1, co: .07, song: .9, nang: -.4 }); };
                const f = () => { if (m.dongRoi() || boQua) { r(); return; } const n = performance.now(), dt = Math.min(.05, (n - luc) / 1000); luc = n; if (k < 1) k = Math.max(0, k - dt * .085); c.bep = k >= 1 ? 1 : Math.max(0, k - .45) * .6; nut.style.setProperty('--k', k); if (k >= 1) r(); else requestAnimationFrame(f); }; f(); })); het();
            nut.disabled = true; c.bep = 1; p.dang = 'vui'; keu('win', { vol: .7 }); rungMay(40); canh.phun(-3.4, .9, ZH + 1.3, 30, { m: ['#ffd263', '#ff7a3a', '#fff1c0'], luc: 2.2, len: 1.4, co: .09 });
            const $c = bang('Lửa bén rồi!', 'Niêu cơm sôi lục bục, cả đội vỗ tay. Ở hội thật, đội nào cơm chín dẻo trước thì thắng.', '<button class="btn btn-gold btn-block" data-v="g">Xong</button>', false); await bam($c('g')); p.dang = ''; p.x = diCu[0]; p.z = diCu[1]; p.h = diCu[2]; GOC[iG = 1][1](); canh.catMay();
        }
        an();
    }

    try {
        // ---------- Ngoài cửa ----------
        if (!chiChua) await toi(true); else man.classList.add('bat');
        canh.chua(); S.chua = c;
        if (hoi && hoi.id !== 'ky' && (xemTruoc || chiChua)) { // lễ kỵ chỉ có lễ, không mở sân hội
            p.ti = .85; p.tay = ''; await doi(new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); m.moCanh();
            await sanHoi(); if (xemTruoc) throw new Error('boqua');
            await toi(true); c.san = null; c.ngoai = false; c.dem = false; c.bep = 0;
        } S.anToi = false; p.ti = .85; p.v = 0; p.dang = ''; p.tay = ''; dung(0, 2.25);
        may(1.5, 2.7, 8.8, 0, 1.75, 0, 58, .15); canh.catMay();
        // Đợi khung hình đầu của chùa vẽ xong mới bỏ màn chờ, khỏi thấy màn đen.
        await doi(new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); m.moCanh(); await toi(false);
        keu('chuong', { vol: .45, pitch: .6 });
        dung(.15, 7.4); may(1.15, 2.75, 10.5, 0, 1.15, 5.9, 56, .15); canh.catMay(); p.dang = '';
        let $v = bang('Thắp một nén hương', 'Ở chùa miền Bắc, thắp một nén ở lư hương ngoài sân là đủ; trong điện không đốt thêm cho đỡ khói.', '<button class="btn btn-gold btn-block" data-v="g">Thắp một nén, vái ba vái</button>');
        await bam($v('g')); $v('g').disabled = true; p.v = 1.6; await chay(700, (u, e) => dung(.15 - .15 * e, 7.4 - .8 * e)); p.v = 0;
        c.nen = true; keu('giay', { vol: .6 }); canh.phun(0, 1.75, Z0 + 5.72, 14, { m: ['#ffd263', '#ff9a4a'], luc: .6, len: .9, co: .05, song: .9, nang: .5 }); p.dang = 'vai'; for (let i = 0; i < 3; i++) { keu('cac', { vol: .35, pitch: .8 }); await cho(800 * nhanh + 100); } p.dang = '';
        an(); p.v = 2.4; may(3.0, 2.8, 9.4, 0, 1.6, 1.5, 58, .15); await chay(1600, (u, e) => dung(1.7 * Math.sin(Math.PI * e), 6.6 - 4.35 * e)); p.v = 0;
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
        p.v = 0; p.y = 0; hien('Chùa làng đêm giao thừa', 2600);
        await chay(700, () => {}); S.anToi = true; may(0, 2.5, -2.2, 0, 2.2, -13, 60);
        await chay(900, () => {}); may(0, 2.7, -2.6, 0, 4.3, -14.5, 60);
        await cho(1700 * nhanh + 300);

        // ---------- Dâng lễ chay ----------
        dung(-.35, -6.6); S.anToi = false; may(.35, 3.2, -2.5, -.05, 2.15, -12, 56); p.v = 2; await chay(1000, (u, e) => dung(-.35 - .35 * e, -6.6 - 1.8 * e)); p.v = 0;
        $v = bang('Dâng lễ chay', 'Bàn Phật chỉ dâng đồ chay: hoa, quả, oản. Không cần tiền.', '<div class="xuan-le-vat"><button data-l="0">Hoa sen</button><button data-l="1">Ngũ quả</button><button data-l="2">Oản</button></div>');
        let dang = 0; const bay = [];
        await doi(new Promise(r => {
            nen.querySelectorAll('[data-l]').forEach(b => { b.onclick = () => { const i = Number(b.dataset.l); if (b.disabled) return; b.disabled = true; p.dang = 'giu'; c.tu = [p.x, 1.15, p.z - Z0 - .6]; not(3 + dang * 2, { vol: .7 }); keu('giay', { vol: .5 });
                bay.push(chay(1000, u => { c.le[i] = Math.max(.001, u); }).then(() => { keu('dap', { vol: .5, pitch: 1.5 }); canh.phun(...[[-.38, 1.35, -11.43], [.38, 1.35, -11.43], [0, 1.4, -11.25]][i].map((v, j) => j === 2 ? v + Z0 : v), 18, { m: ['#ffd263', '#fff1c0'], luc: 1, len: .8, co: .06, nang: .4, song: 1 }); p.dang = ''; }).catch(() => {}));
                if (++dang === 3) r(); }; });
        })); await doi(Promise.all(bay)); het(); keu('chuong', { vol: .8 }); c.chuong++;

        // ---------- Thắp đèn ----------
        may(.2, 3.25, -2.0, -.1, 2.4, -13, 58);
        $v = bang('Thắp đèn dâng Phật', 'Giữ nút để thắp từng ngọn, cả điện sáng dần.', '<button class="btn btn-gold btn-block xuan-giu" data-v="g">Giữ để thắp đèn</button>'); p.dang = 'giu';
        { let k = 0, cham = false, luc = performance.now(); const nut = $v('g'); m.nutGiu(nut, x => { cham = x; });
            await doi(new Promise(r => { const f = () => { if (m.dongRoi() || boQua) { r(); return; } const n = performance.now(), dt = Math.min(.05, (n - luc) / 1000); luc = n; const cu = Math.floor(k * 8); if (cham) k = Math.min(1, k + dt / 3.2); c.sang = .06 + .94 * k; nut.style.setProperty('--k', k); if (Math.floor(k * 8) > cu) { not(1 + Math.floor(k * 8), { vol: .55 }); rungMay(14); } if (k < 1) requestAnimationFrame(f); else r(); }; f(); })); het(); nut.disabled = true; }
        p.dang = ''; c.sang = 1; c.chuong++; keu('chuong', { vol: 1, pitch: .65 }); rungMay(40); $v('loi').textContent = 'Cả điện sáng ấm.'; await cho(1500);

        // ---------- Ba lạy ----------
        may(.5, 2.9, -4.0, -.65, 1.0, -12, 56); p.v = 2; await chay(900, (u, e) => dung(-.7 - .15 * e, -8.4 - .9 * e)); p.v = 0; p.dang = 'quy';
        $v = bang('Lễ Phật ba lạy', 'Quỳ chếch một bên, đừng chính giữa. Ba lạy kính Phật, Pháp, Tăng.', '<ol class="xuan-lay" aria-hidden="true"><li></li><li></li><li></li></ol><button class="btn btn-gold btn-block" data-v="g">Lạy</button>');
        const cham = [...nen.querySelectorAll('.xuan-lay li')];
        for (let i = 0; i < 3; i++) { await bam($v('g')); $v('g').disabled = true; p.dang = 'lay'; c.chuong++; keu('chuong', { vol: .9, pitch: .55 }); rungMay(25); await cho(1500 * nhanh + 200); p.dang = 'quy'; cham[i].className = 'xong'; await cho(550 * nhanh + 100); $v('g').disabled = false; }

        // ---------- Khấn ----------
        $v = bang('Chắp tay khấn nguyện', 'Nghĩ thầm một điều lành cho năm mới. Web không hỏi và không lưu.', '<button class="btn btn-gold btn-block xuan-giu" data-v="g">Giữ tay, tĩnh tâm</button>');
        may(.2, 2.6, -7.4, -.1, 2.8, -15, 52);
        { let k = 0, giu = false, luc = performance.now(); const nut = $v('g'); m.nutGiu(nut, x => { giu = x; if (x) keu('chuong', { vol: .4, pitch: .5 }); });
            await doi(new Promise(r => { const f = () => { if (m.dongRoi() || boQua) { r(); return; } const n = performance.now(), dt = Math.min(.05, (n - luc) / 1000); luc = n; k = Math.max(0, k + (giu ? dt / 3.6 : -dt * .25)); c.tam = giu ? Math.min(1, .35 + k) : k * .5; c.mo = !giu; nut.style.setProperty('--k', Math.min(1, k)); may(.2 - .2 * k, 2.6 + .5 * k, -7.4 - 2.2 * k, -.1 + .1 * k, 2.8 + .9 * k, -15, 52); if (k < 1) requestAnimationFrame(f); else r(); }; f(); })); het(); nut.disabled = true; }
        c.chuong++; keu('chuong', { vol: 1, pitch: .5 }); hien('Lòng thành gửi tới, nhẹ người đi về', 2600); await cho(1800); c.tam = 0; c.mo = true; p.dang = '';

        // ---------- Công đức tượng trưng ----------
        may(-2.0, 3.25, -6.9, -1.45, .6, -10.9, 54); p.v = 2; await chay(1200, (u, e) => dung(-.85 - .15 * e, -9.3 - .5 * e, u < .8 ? Math.atan2(-.15, -.5) : Math.atan2(-1.05, -1.2))); p.v = 0;
        $v = bang('Hòm công đức', 'Ai muốn thì đặt một phong bao tượng trưng. Web không nhận tiền. Công đức tùy tâm, không phải càng nhiều càng được nhiều phúc.', '<div class="cap-nut"><button class="btn" data-v="k">Không đặt</button><button class="btn btn-gold" data-v="g">Đặt phong bao</button></div>');
        { const dat_ = await doi(new Promise(r => { $v('g').onclick = () => r(true); $v('k').onclick = () => r(false); })); het(); $v('g').disabled = true; $v('k').disabled = true;
            if (dat_) { p.dang = 'giu'; keu('giay', { vol: .7 }); canh.phun(-2.05, 1.2, Z0 - 11.0, 12, { m: ['#ffd263', '#ff6a4a'], luc: .5, len: .8, co: .05, song: .7, nang: .3 }); await cho(900 * nhanh + 200); p.dang = 'vai'; await cho(900 * nhanh + 100); p.dang = ''; } }

        // ---------- Thụ lộc ----------
        p.v = 2.2; may(.1, 3.0, -4.2, 1.15, 1.15, -10.4, 56); await chay(1700, (u, e) => { const x = -1.0 + (.45 + 1.0) * e, z = -9.8 + (-9.0 + 9.8) * e; dung(x, z, u < .85 ? Math.atan2(1.6, 1.0) : Math.atan2(1.9, -1.35)); }); p.v = 0; c.mo = false;
        $v = bang('Sư thầy phát lộc', 'Hạ lễ xong, thầy gọi lại trao chút lộc chùa đầu năm.', '<button class="btn btn-gold btn-block" data-v="g">Hai tay nhận lộc</button>');
        await bam($v('g')); $v('g').disabled = true; p.dang = 'giu'; keu('giay', { vol: .7 });
        await chay(1300, u => { c.loc = Math.max(.001, Math.min(.999, u)); }); c.loc = 0; keu('win', { vol: .7 }); rungMay(40); canh.phun(p.x, 1.6, p.z, 40, { m: ['#ffd263', '#ff7a3a', '#fff1c0'], luc: 2.4, len: 1.6, co: .1 });
        const cau = LOC[Math.floor(Math.random() * LOC.length)]; p.dang = 'vui';
        $v = bang('Lộc đầu năm', `Một phẩm oản và mảnh giấy: <b>“${cau}”</b>`, '<button class="btn btn-gold btn-block" data-v="g">Cảm ơn thầy</button>');
        await bam($v('g')); p.dang = 'vai'; c.mo = true; await cho(800);

        // ---------- Ngắm chùa ----------
        p.dang = ''; dung(-1.5, -6.6); const toanCanh = () => may(0, 2.9, -2.4, 0, 2.6, -14, 60);
        toanCanh(); S.nhinDuoc = true; S.nhin = [0, 0];
        $v = bang('Ngắm chùa', 'Kéo để nhìn quanh. Chạm tên nào thì lại gần nghe chuyện ấy.', `<div class="cap-nut"><button class="btn" data-v="ke">Chỗ kế tiếp</button><button class="btn btn-gold" data-v="g">${chiChua ? 'Về sạp' : 'Ra sân chùa'}</button></div>`, false);
        diem = document.createElement('div'); diem.className = 'xuan-diem'; diem.innerHTML = KE.map((k, i) => `<button data-k="${i}">${k[0]}</button>`).join(''); nen.append(diem);
        const nut = [...diem.children]; let dangKe = -1; $v('ke').onclick = () => nut[(dangKe + 1) % nut.length].onclick(); nut.forEach((b, i) => { b.onclick = () => { dangKe = i; const [ten, x, y, z, loi, xa] = KE[i], h = Math.atan2(-x * .8, 5 - z * .18); S.nhin = [0, 0]; may(x + Math.sin(h) * xa * .75, Math.max(2.1, Math.min(3.4, y + .3)), Math.min(-1.2, z + Math.cos(h) * xa), x, y - .15, z, 48); nen.querySelector('.xuan-le h2').textContent = ten; nen.querySelector('.xuan-le [data-v=loi]').textContent = loi; nut.forEach(q => q.classList.toggle('chon', q === b)); keu(ten === 'Chuông gia trì' ? 'chuong' : ten === 'Mõ' ? 'cac' : 'giay', { vol: .7 }); if (ten === 'Chuông gia trì') c.chuong++; }; });
        const dat = () => { if (!diem?.isConnected || m.dongRoi()) return; const day = nen.querySelector('.xuan-le')?.getBoundingClientRect(), W = nen.clientWidth, dung2 = [];
            nut.forEach((b, i) => { const [, x, y, z] = KE[i], [sx, sy, truoc] = canh.chieu(x, y, Z0 + z); let an2 = !truoc || sx < 40 || sx > W - 40 || sy < 70 || (day && sx > day.left - 30 && sx < day.right + 30 && sy > day.top - 24); if (!an2) { let yy = sy; for (let k = 0; k < 4 && dung2.some(([a, d]) => Math.abs(a - sx) < 96 && Math.abs(d - yy) < 46); k++) yy += 46; an2 = dung2.some(([a, d]) => Math.abs(a - sx) < 96 && Math.abs(d - yy) < 46); if (!an2) { dung2.push([sx, yy]); b.style.transform = `translate(${Math.round(sx)}px,${Math.round(yy)}px) translate(-50%,-50%)`; } } b.hidden = an2; });
            requestAnimationFrame(dat); }; dat();
        await bam($v('g'));
    } catch (e) { if (e.message !== 'boqua') throw e; }
    // ---------- Ra sân ----------
    diem?.remove(); diem = null; S.nhinDuoc = false; S.nhin = null; an(); het();
    await toi(true); S.chua = null; p.ti = 1; p.y = 0; p.v = 0; p.dang = '';
    return () => { man.classList.remove('bat'); setTimeout(() => man.remove(), 700); }; // người gọi đặt người chơi ra sân xong mới mở màn
}
