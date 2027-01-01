// Bàn nhiều người của Dê chạy Tết, Vẽ đoán Tết và Du xuân rước lộc, ở Realtime Database choiBan/{mã}, tối đa tám ghế.
// Điểm do máy người chơi gửi nên chỉ để vui, không gắn với tiền hay phòng lì xì.
const ChoiBan = (() => {
    const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ', GHE = 8;
    const maMoi = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => chu[n % chu.length]).join('');
    const tuChoi = error => /permission/i.test(error?.code || error?.message || '');
    const gio = () => firebase.database.ServerValue.TIMESTAMP;
    let lech = 0;
    const bayGio = () => Date.now() + lech; // giờ máy chủ, để mọi máy đếm cùng nhau
    async function dangNhap() { await RoomService.connect(); if (!auth.currentUser) await auth.signInAnonymously(); return auth.currentUser.uid; }
    // Mỗi bàn giữ một chỗ nối, rời bàn (roi) hay vào không được thì nhả.
    async function giuCho(ban, viec) { ban.nha = await RoomService.hold(); try { await viec(); } catch (error) { ban.nha(); throw error; } }
    const xoaBan = ma => db.ref().update({ ['choiBan/' + ma]: null, ['banMo/' + ma]: null });
    /** Cả bàn đóng máy mà không bấm Rời bàn thì dữ liệu nằm lại. banMo ghi giờ mở từng bàn (dạng chữ, vì quy tắc chỉ so được mốc truy vấn khi là chữ); ai mở bàn mới thì dọn giúp vài bàn đã quá một ngày.
     *  Không xoá ngay lúc mất kết nối: chủ bàn hay chuyển qua Zalo gửi link, điện thoại cắt mạng một lát rồi quay lại. */
    let daDon = false;
    async function donBan(ma) {
        try {
            lech = (await db.ref('.info/serverTimeOffset').once('value')).val() || 0;
            await db.ref('banMo/' + ma).set(String(Math.round(bayGio())));
            if (daDon) return; daDon = true;
            const cu = (await db.ref('banMo').orderByValue().endAt(String(Math.round(bayGio() - 25 * 36e5))).limitToFirst(5).get()).val() || {};
            await Promise.all(Object.keys(cu).map(ma => xoaBan(ma).catch(() => {})));
        } catch { /* Dọn giúp thôi, không được thì để người sau. */ }
    }
    function mo(ma, tro, uid, ten) {
        const ref = db.ref('choiBan/' + ma), mang = db.ref('.info/connected'), dong = db.ref('.info/serverTimeOffset');
        const ban = { ma, tro, uid, ghe: -1, data: {}, khiDoi: null, khiMat: null, bayGio };
        const phan = ['ghe', 'van', 'nem', 'luot', 'trung', 'doan']; let toi = null, muon = false, dangNgoi = false, dongLai = false, nemDa = {}, netNghe = null;
        const gheCua = () => ref.child('ghe/' + ban.ghe), moi = () => ({ u: uid, n: ten, at: gio(), r: 0, s: 0, h: 0, x: 0, o: 0 });
        async function ngoi(daDoc) { // daDoc: danh sách ghế vừa đọc cùng lúc với tao, tro, khỏi hỏi lại một vòng
            toi = { ...moi(), ...(toi ? { r: toi.r, s: toi.s, h: toi.h, x: toi.x, o: toi.o, ...(toi.p ? { p: toi.p } : {}) } : {}) };
            // Bị từ chối chưa chắc là hết ghế: đọc lại, còn ghế thì thử thêm một lượt rồi mới báo chưa nối được.
            for (let lan = 0; ; lan++) {
                const nay = (lan === 0 && daDoc || await ref.child('ghe').get()).val() || {}, thu = Array.from({ length: GHE }, (_, i) => i), cu = thu.find(i => nay[i]?.u === uid);
                const trong = cu === undefined ? thu.filter(i => !nay[i]) : [cu];
                if (!trong.length) throw new Error('Bàn đã đủ tám người. Rủ nhau mở bàn khác nhé.');
                if (lan > 1) throw new Error('Chưa kết nối được với bàn. Thử lại nhé.');
                for (const i of trong) {
                    if (dongLai) return; // đã rời bàn thì không ngồi lại
                    const cho = ref.child('ghe/' + i);
                    // Gửi lời dặn dọn ghế rồi ghi ghế luôn, không đợi trả lời: máy chủ vẫn nhận đúng thứ tự mà đỡ một vòng mạng.
                    try {
                        await Promise.all([cho.onDisconnect().remove(), cho.set(toi)]);
                        if (dongLai) { await cho.onDisconnect().cancel(); await cho.remove(); return; } // rời đúng lúc đang ghi: dọn ngay
                        ban.ghe = i; muon = true; return;
                    } catch (error) { await cho.onDisconnect().cancel().catch(() => {}); if (!tuChoi(error)) throw error; }
                }
            }
        }
        const nghe = Object.fromEntries(phan.map(p => [p, snap => { ban.data[p] = snap.val(); if (!dongLai) ban.khiDoi?.(p); }]));
        const mat = snap => { if (!snap.val() && !dongLai && muon) ban.khiMat?.(); };
        // Chỉ ngồi lại sau một lần rớt mạng thật: lần báo "đã nối" đầu tiên là lúc vừa ngồi xong.
        let rot = false;
        const noi = async snap => { if (!snap.val()) { rot = true; return; } if (!rot || !muon || dangNgoi || dongLai) return; rot = false; dangNgoi = true; try { await ngoi(); } catch { if (!dongLai) ban.khiMat?.(); } finally { dangNgoi = false; } };
        const giay = snap => { lech = snap.val() || 0; };
        const batNghe = async () => {
            mang.on('value', noi); // nghe mạng trước khi đọc: rớt đúng lúc đang đọc vẫn biết mà ngồi lại
            try { [ban.data.ghe, ban.data.van] = (await Promise.all(['ghe', 'van'].map(p => ref.child(p).get()))).map(s => s.val()); } catch (error) { mang.off('value', noi); throw error; }
            phan.forEach(p => ref.child(p).on('value', nghe[p])); ref.child('tao').on('value', mat); dong.on('value', giay);
        };
        return Object.assign(ban, {
            async tao() { toi = moi(); await ref.set({ tao: gio(), tro, ghe: { 0: toi } }); ban.ghe = 0; muon = true; await gheCua().onDisconnect().remove(); await batNghe(); },
            async vao() {
                // Luật chỉ cho đọc bàn mở trong một ngày: bàn cũ hơn chỉ còn chờ người sau dọn, không để người lạ xem tên và nét vẽ.
                const [co, loai, ghe] = await Promise.all(['tao', 'tro', 'ghe'].map(p => ref.child(p).get())).catch(error => { if (tuChoi(error)) throw new Error('Bàn này mở đã hơn một ngày nên đóng rồi. Mở bàn mới nhé.'); throw error; });
                if (!co.val()) throw new Error('Không thấy bàn này. Kiểm tra lại mã giúp mình nhé.');
                if (loai.val() !== tro) throw new Error(`Mã này của trò ${{ ve: 'Vẽ đoán Tết', xuan: 'Du xuân rước lộc', loto: 'Lô tô', baucua: 'Bầu cua', oanquan: 'Ô ăn quan', dovui: 'Đố vui Tết' }[loai.val()] || 'Mẹ đếm tới ba!'}. Bạn mở trò đó rồi nhập mã nhé.`);
                await ngoi(ghe); await batNghe();
            },
            batDau(them = {}) { return ref.child('van').set({ r: (ban.data.van?.r || 0) + 1, s: crypto.getRandomValues(new Uint32Array(1))[0], b: gio(), ...them }); },
            trangThai(moiNhat) { Object.assign(toi, moiNhat); return gheCua().update(moiNhat).catch(() => {}); },
            nem(den, cau, r) { if (nemDa.r !== r) nemDa = { r }; nemDa[den] = Math.min(500, (nemDa[den] || 0) + 1); return ref.child(`nem/${den}/${ban.ghe}`).set({ n: nemDa[den], q: cau, r }).catch(() => {}); },
            // Vẽ đoán: người tới lượt tự mở lượt của mình, nét vẽ gửi thành từng mẩu chữ ngắn.
            moLuot(k, h, d, x) { return ref.child('luot').set({ k, g: ban.ghe, h, d, b: gio(), ...(x && { x }) }); },
            guiNet(k, i, chu) { return ref.child(`net/${k}/${i}`).set(chu).catch(() => {}); },
            xoaNet(k) { return ref.child('net/' + k).remove().catch(() => {}); },
            ngheNet(k, them) { netNghe?.(); const r = ref.child('net/' + k).orderByKey(), f = snap => them(Number(snap.key), snap.val()); r.on('child_added', f); netNghe = () => { r.off('child_added', f); netNghe = null; }; },
            trung(k) { return ref.child(`trung/${k}/${ban.ghe}`).set(gio()).catch(() => {}); },
            doan(k, t) { return ref.child('doan/' + ban.ghe).set({ k, t, n: (ban.data.doan?.[ban.ghe]?.n || 0) + 1 }).catch(() => {}); },
            chu: () => Number(Object.keys(ban.data.ghe || {}).sort((a, b) => a - b)[0]),
            async roi() {
                if (dongLai) return; dongLai = true; muon = false; Moi.roi(ma); netNghe?.(); phan.forEach(p => ref.child(p).off('value', nghe[p])); ref.child('tao').off('value', mat); mang.off('value', noi); dong.off('value', giay);
                // Rời ghế trước rồi mới hỏi máy chủ còn ai: mấy người rời sát nhau thì bản trên máy chưa kịp biết nhau đã đi.
                try {
                    await gheCua().onDisconnect().cancel(); await gheCua().remove();
                    if (!(await ref.child('ghe').get().then(s => s.exists(), () => false))) await xoaBan(ma);
                } catch { /* Máy chủ tự dọn ghế khi mất kết nối. */ }
                ban.nha?.(); // nhường chỗ nối cho bàn khác
            }
        });
    }
    const HOI = { chay: 'dechay', ve: 'vedoan', xuan: 'duxuan', loto: 'loto', baucua: 'baucua', oanquan: 'oanquan', dovui: 'dovui' };
    async function moBan(tro, ten) {
        const uid = await dangNhap();
        for (let i = 0; ; i++) { const ban = mo(maMoi(), tro, uid, ten); try { await giuCho(ban, () => ban.tao()); donBan(ban.ma); Moi.ngoi(HOI[tro], ban.ma); return ban; } catch (error) { if (!tuChoi(error) || i > 3) throw error; } }
    }
    async function vaoBan(ma, tro, ten) { const ban = mo(ma, tro, await dangNhap(), ten); await giuCho(ban, () => ban.vao()); Moi.ngoi(HOI[tro], ma); return ban; }

    // ---------- Phần sảnh dùng chung cho hai trò ----------
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const tenSach = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);
    const tenSach2 = text => String(text ?? '').normalize('NFC').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
    const link = params => location.origin + location.pathname + '?' + new URLSearchParams(params);
    async function gui(tieuDe, text, url, button) {
        const cu = button.textContent;
        try { if (navigator.share) { await navigator.share({ title: tieuDe, text, url }); return; } await navigator.clipboard.writeText(text + '\n' + url); button.textContent = 'Đã sao chép, dán gửi thôi'; setTimeout(() => { if (button.isConnected) button.textContent = cu; }, 2600); }
        catch (error) { if (error.name !== 'AbortError') App.showToast('Máy không cho chia sẻ. Bạn chép link này: ' + url); }
    }
    async function qr(box, text) {
        if (typeof QRCode === 'undefined') await (App._qrPromise ||= new Promise(resolve => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js'; s.crossOrigin = 'anonymous'; s.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU'; s.onload = s.onerror = resolve; document.head.append(s); }));
        if (typeof QRCode !== 'undefined' && box.isConnected) new QRCode(box, { text, width: 168, height: 168, colorDark: '#3a0d0a', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M }); else box.hidden = true;
    }
    const sach = text => String(text).toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6), dung = ma => /^[A-HJ-NP-Z]{6}$/.test(ma);
    /** Khung mở bàn, vào bàn. giu: { id, tro, ten(), luuTen(t), vao(ban) } */
    function khungBan(giu, ma = '') {
        return `<label class="hoi-field">Tên bạn<input class="input-field" data-b="ten" maxlength="20" autocomplete="nickname" value="${esc(giu.ten())}" placeholder="Ví dụ: Tí nhà bà Tư"></label>
            <button class="btn btn-gold btn-block" data-b="mo">Mở bàn mới</button><form class="gop-vao" data-b="vao"><input class="input-field" data-b="ma" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Mã bàn 6 chữ" aria-label="Mã bàn" value="${esc(ma)}"><button class="btn">Vào bàn</button></form>`;
    }
    function gan(hop, giu) {
        const $ = s => hop.querySelector(`[data-b=${s}]`);
        const vao = async (nut, lam) => {
            const ten = tenSach($('ten').value); if (!ten) { App.showToast('Cho xin cái tên để cả bàn còn gọi.', 'error'); $('ten').focus(); return; }
            if (hop.dataset.dangVao) { App.showToast('Đang vào bàn rồi, đợi một chút nha.'); return; }
            hop.dataset.dangVao = '1'; giu.luuTen(ten); const cu = nut.textContent; nut.disabled = true; nut.textContent = 'Đang kê bàn…';
            try { const ban = await lam(ten); if (!hop.isConnected) { ban.roi(); return; } giu.vao(ban); }
            catch (error) { App.showToast(/[À-ỹ]/.test(error.message) ? error.message : 'Chưa vào được bàn. Kiểm tra mạng rồi thử lại nhé.', 'error'); nut.disabled = false; nut.textContent = cu; }
            finally { delete hop.dataset.dangVao; }
        };
        $('mo').onclick = e => vao(e.currentTarget, ten => moBan(giu.tro, ten));
        $('vao').onsubmit = e => { e.preventDefault(); const ma = sach($('ma').value); if (!dung(ma)) { App.showToast('Mã bàn gồm 6 chữ cái.', 'error'); return; } vao(e.target.querySelector('button'), ten => vaoBan(ma, giu.tro, ten)); };
    }
    /** Phòng chờ: đã có người ngồi cùng thì điện thoại gấp mã QR lại (gop.css) để ghế và nút bắt đầu nằm trong tầm mắt; chủ bàn được báo khi có thêm người. */
    function dongNguoi(hop, ghe, chuBan, minh) {
        const truoc = hop.daNgoi, nay = Object.keys(ghe), nut = hop.querySelector('.gop-them');
        hop.daNgoi = nay; hop.classList.toggle('co-ban', nay.length > 1);
        const dan = () => { const mo = hop.classList.contains('mo-ma'), khach = hop.classList.contains('khach'); nut.textContent = mo ? (khach ? 'Thu gọn mã mời' : 'Ẩn mã QR') : (khach ? 'Mời thêm người' : 'Hiện mã QR'); nut.setAttribute('aria-expanded', String(mo)); };
        nut.onclick = () => { hop.classList.toggle('mo-ma'); dan(); }; dan();
        if (truoc && chuBan) for (const i of nay) if (!truoc.includes(i) && Number(i) !== minh) App.showToast(`${ghe[i].n} vừa vào bàn.`);
    }
    /** Phòng chờ. Trả về hàm vẽ lại danh sách ghế. */
    function phongCho(stage, ban, o) { // o: {hoi, tieuDe, moi, mau[], nut, batDau, roi, dangBan, toiThieu}
        const url = link({ hoi: o.hoi, ban: ban.ma });
        stage.innerHTML = `<div class="khung gop-cho"><div class="gop-ma"><p>Mã bàn</p><b>${ban.ma}</b><div class="gop-qr" data-b="qr"></div><button class="btn btn-block" data-b="gui">Gửi link vào nhóm nhà</button><button type="button" class="text-button gop-them" aria-expanded="false"></button></div><div><h2>Ai đang ngồi</h2><ol class="gop-ghe" data-b="ghe"></ol><p data-b="cho" role="status"></p><button class="btn btn-gold btn-lg btn-block" data-b="batdau">${o.nut}</button><button class="text-button" data-b="roi">Rời bàn</button></div></div>`;
        const $ = s => stage.querySelector(`[data-b=${s}]`);
        const ve = () => {
            if (!$('ghe')) return; const ghe = ban.data.ghe || {}, chu = ban.chu(), dong = Object.keys(ghe).length, it = o.toiThieu || 2;
            $('ghe').innerHTML = Array.from({ length: GHE }, (_, i) => ghe[i] ? `<li class="co"><img src="${o.anh[i]}" alt=""><b>${esc(ghe[i].n)}</b><span>${i === ban.ghe ? 'Bạn' : ''}${i === chu ? (i === ban.ghe ? ', chủ bàn' : 'Chủ bàn') : ''}</span></li>` : '<li><span>Ghế trống</span></li>').join('');
            const ban2 = o.dangBan?.(); dongNguoi(stage.querySelector('.gop-cho'), ghe, chu === ban.ghe, ban.ghe); $('batdau').hidden = chu !== ban.ghe; $('batdau').disabled = dong < it || !!ban2;
            $('cho').textContent = ban2 ? 'Bàn đang dở ván. Ván sau bạn vào chung.' : dong < it ? 'Cần ít nhất hai người. Gửi link rủ thêm đi.' : chu === ban.ghe ? 'Đông rồi đó, bắt đầu thôi.' : `Chờ ${ghe[chu]?.n || 'chủ bàn'} bắt đầu.`;
        };
        ve(); qr($('qr'), url); $('gui').onclick = e => gui(o.tieuDe, o.moi(ban.ma), url, e.currentTarget); $('roi').onclick = o.roi;
        $('batdau').onclick = async e => { e.currentTarget.disabled = true; try { await o.batDau(); } catch { App.showToast('Chưa bắt đầu được. Đợi vài giây rồi thử lại.', 'error'); ve(); } };
        return ve;
    }
    return { qr, moBan, vaoBan, sach, dung, esc, tenSach, tenSach2, link, gui, khungBan, gan, phongCho, dongNguoi, bayGio };
})();
