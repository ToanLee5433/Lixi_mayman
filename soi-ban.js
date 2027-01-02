// Chỗ nối của "Sói Về Ăn Tết": làng thật ở máy chủ (may-chu/soi), và làng tập chơi với bà con máy ngay trên điện thoại.
// Cả hai cùng một giao diện: { ma, view, ghe, connected, on(fn), gui(lenh), dong(), mail(), voice(v), data, seat, onGone, local }.
const SoiBan = (() => {
    const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const maMoi = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => chu[n % chu.length]).join('');
    const tren = ['localhost', '127.0.0.1'].includes(location.hostname);
    const mayChu = () => { try { const x = tren && localStorage.getItem('lixi-soi-may'); if (x) return x; } catch { /* bỏ qua */ } return tren ? `http://${location.hostname}:8787` : 'https://lixi-masoi.lixi-may-man.workers.dev'; };
    const LOI = {
        khong: 'Không thấy làng này. Kiểm tra lại mã giúp mình nhé.', co: 'Mã này có người dùng rồi.', day: 'Làng đã đủ 16 người. Rủ nhau mở làng khác nhé.',
        ten: 'Cho xin cái tên để cả làng còn gọi.', vai: 'Bộ vai chưa chơi được với số người này. Chủ làng chỉnh lại nhé.', ve: 'Phiên đăng nhập hết hạn. Tải lại trang rồi vào lại nhé.', noikhac: 'Bạn vừa mở làng này ở một thẻ khác. Thẻ này dừng lại.',
        chu: 'Chỉ chủ làng làm được việc này.', it: 'Cần ít nhất 5 người mới chơi được. Rủ thêm nhé.', mang: 'Chưa nối được máy chủ làng. Kiểm tra mạng rồi thử lại nhé.'
    };

    // Hộp thư hẹn gọi thoại, giống ref Realtime Database mà BaiThoai quen dùng, nhưng lời hẹn đi qua máy chủ làng.
    function hopThu(guiTin) {
        const hop = {}, nghe = {};
        const bao = at => nghe[at]?.({ val: () => hop[at] ? { ...hop[at] } : null });
        const o = (at, from) => ({
            set: m => { guiTin(at, m); return Promise.resolve(); },
            remove: () => { if (from === undefined) delete hop[at]; else delete hop[at]?.[from]; return Promise.resolve(); }
        });
        return {
            ref: {
                child(duong) {
                    const [at, from] = String(duong).split('/');
                    return { ...o(Number(at), from === undefined ? undefined : Number(from)), on: (_, fn) => { nghe[at] = fn; bao(Number(at)); }, off: () => { delete nghe[at]; } };
                }
            },
            den(toi, tu, m) { (hop[toi] ||= {})[tu] = m; bao(toi); }
        };
    }

    function khung() {
        const t = { view: null, seat: -1, data: { ghe: {}, van: null }, connected: false, onGone: null, onChange: null, nghe: new Set(), local: false };
        t.on = fn => { t.nghe.add(fn); if (t.view) fn(t.view); return () => t.nghe.delete(fn); };
        t.nhan = v => {
            t.view = v; t.seat = v.toi;
            t.data = { ghe: Object.fromEntries(v.ghe.map((g, i) => g ? [i, { n: g.n, v: g.v, on: !g.off }] : null).filter(Boolean)), van: { cho: Object.fromEntries(v.ghe.map((_, i) => [i, i])) } };
            t.lech = v.gio - Date.now();
            t.nghe.forEach(fn => fn(v));
        };
        t.bayGio = () => Date.now() + (t.lech || 0);
        return t;
    }

    // ---------- Làng thật ----------
    async function ve() {
        await RoomService.connect();
        if (!auth.currentUser) await auth.signInAnonymously();
        return auth.currentUser.getIdToken();
    }
    function moLang(ma, ten, mat, tao) {
        const t = khung(); t.ma = ma;
        const url = mayChu().replace(/^http/, 'ws') + '/ban/' + ma;
        let ws = null, dong = false, lan = 0, hen = 0, nhip = 0, daVao = false;
        const hopThoai = hopThu((den, m) => t.gui({ t: 'thoai', den, tin: m }));
        t.mail = () => hopThoai.ref;
        t.voice = v => { t.gui({ t: 'mic', v }); return Promise.resolve(); };
        t.gui = o => { if (ws?.readyState === 1 && daVao) ws.send(JSON.stringify(o)); else return false; return true; };
        return new Promise((ok, hong) => {
            const mo = async () => {
                if (dong) return;
                let token;
                try { token = await ve(); } catch { return thu('mang'); }
                if (dong) return;
                const s = ws = new WebSocket(url);
                const cho = setTimeout(() => s.close(), 9000);
                s.onopen = () => s.send(JSON.stringify({ t: 'vao', token, ten, mat, tao }));
                s.onmessage = e => {
                    if (s !== ws || e.data === 'pong') return;
                    const m = JSON.parse(e.data);
                    if (m.t === 'v') { clearTimeout(cho); daVao = true; tao = false; lan = 0; const lanDau = !t.connected; t.connected = true; t.nhan(m.v); ok(t); if (lanDau) t.onChange?.(); }
                    else if (m.t === 'thoai') hopThoai.den(t.seat, m.tu, m.tin);
                    else if (m.t === 'tu') t.onTu?.(LOI[m.loi] || '', m);
                    else if (m.t === 'loi') { dong = true; const loi = new Error(LOI[m.loi] || LOI.mang); loi.ma = m.loi; if (daVao) t.onMat?.(loi.message); else hong(loi); }
                };
                s.onclose = () => {
                    clearTimeout(cho);
                    if (s !== ws || dong) return;
                    daVao = false; const vua = t.connected; t.connected = false; if (vua) t.onChange?.();
                    thu('mang');
                };
                s.onerror = () => {};
            };
            const thu = loi => {
                if (dong) return;
                if (!t.view && ++lan > 2) { dong = true; return hong(Object.assign(new Error(LOI[loi]), { ma: loi })); }
                clearTimeout(hen); hen = setTimeout(mo, Math.min(8000, 600 * 2 ** Math.min(lan++, 4)));
            };
            // Nhịp giữ đường dây; điện thoại vừa quay lại mà đường đã chết thì nối ngay, khỏi đợi.
            nhip = setInterval(() => { if (ws?.readyState === 1) ws.send('ping'); }, 25000);
            const lai = () => { if (!dong && !document.hidden && (!ws || ws.readyState > 1)) { clearTimeout(hen); mo(); } };
            document.addEventListener('visibilitychange', lai); addEventListener('online', lai);
            t.dong = (roi = true) => {
                if (dong && !daVao) return;
                if (roi) t.gui({ t: 'roi' });
                dong = true; t.onGone?.(); clearInterval(nhip); clearTimeout(hen);
                document.removeEventListener('visibilitychange', lai); removeEventListener('online', lai);
                ws?.close();
            };
            mo();
        });
    }
    async function taoLang(ten, mat) {
        for (let i = 0; ; i++) try { return await moLang(maMoi(), ten, mat, true); } catch (error) { if (error.ma !== 'co' || i > 3) throw error; }
    }
    const vaoLang = (ma, ten, mat) => moLang(ma, ten, mat, false);
    async function coLang(ma) { const res = await fetch(mayChu() + '/co/' + ma, { signal: AbortSignal.timeout?.(7000) }); return res.ok && !!(await res.json()).co; }

    // ---------- Làng tập: bà con máy chơi cùng, cùng đúng bộ luật, không cần mạng ----------
    const TEN_MAY = ['Cô Út', 'Chú Ba', 'Bác Cả', 'Bà Nội', 'Dì Sáu', 'Anh Hai', 'Chị Tư', 'Tí', 'Na', 'Ông Năm', 'Cậu Mười'];
    const NOI_BAN = {
        nghi: ['Tui thấy {ten} im quá nha.', '{ten} nói gì nghe lạ lạ.', 'Đêm qua tui nghe tiếng động phía {ten}.', 'Cứ để ý {ten} giùm tui.', '{ten} cười hơi nhiều đó.'],
        quẻ: ['Thầy bói chỉ rồi kìa, còn nghĩ gì nữa với {ten}.', 'Nghe {ai} nói vậy, tui ngó {ten} à nha.'],
        phieu: ['Hôm qua {ten} bỏ phiếu lạ lắm.', 'Ai để ý {ten} bỏ phiếu cho ai hông?'],
        doi: ['Hai người cùng xưng một vai, phải có người xạo!', 'Một trong hai đứa đó là sói, chắc luôn.'],
        do: ['Oan quá, tui chỉ gói bánh thôi!', 'Ai đời sói mà đi phụ rửa lá dong hả?', 'Nghĩ lại đi bà con ơi.'],
        chung: ['Chưa biết nghi ai hết trơn.', 'Nói đi mọi người, im là đáng ngờ.', 'Mứt gừng ngon ghê, mà thôi, bàn tiếp.', 'Có ai soi được gì chưa?']
    };
    /** Làng tập: n người, bộ vai theo cfg; bà con máy suy luận bằng SoiMay, chỉ biết đúng phần của mình. */
    function lang(ten, mat, n = 8, cfg = {}) {
        const C = SoiCore, t = khung(); t.local = true; t.ma = 'TAPCHOI';
        let S = C.taoPhong('TAPCHO', Date.now()), hen = [], dong = false, chang = '', daKhai = 0, daGop = '';
        const u = i => i ? 'may' + i : 'ban';
        C.vao(S, 'ban', ten, mat);
        TEN_MAY.slice().sort(() => Math.random() - .5).slice(0, n - 1).forEach((x, k) => C.vao(S, u(k + 1), x, k + 1));
        C.lam(S, 'ban', { t: 'cfg', che: 'moi', ...cfg }, Date.now());
        S.cfg.tapChoi = true;
        let dau = [];
        const phat = () => { if (!dong) t.nhan(C.xem(S, 'ban', Date.now())); };
        const sau = (ms, fn) => hen.push(setTimeout(() => { if (!dong) fn(); }, ms));
        const lam = (i, m) => { const kq = C.lam(S, u(i), m, Date.now()); if (kq.ok) phat(); return kq; };
        const boc = a => a[Math.floor(Math.random() * a.length)];
        const nghi = i => SoiMay.lam(C.xem(S, u(i), Date.now()), dau[i] ||= SoiMay.taoDau());
        // Câu nói đi theo lý do thật của người máy: có hai người cùng xưng, có quẻ, hay chỉ là linh cảm.
        const noi = (i, x) => {
            const v = S.van, boi = v.khai.filter(c => c.vai === 'boi' && c.x === x && c.kq && c.g !== i).at(-1);
            const doi = v.khai.filter(c => c.vai === 'boi').length > 1 && new Set(v.khai.filter(c => c.vai === 'boi').map(c => c.g)).size > 1;
            const loai = boi && Math.random() < .7 ? 'quẻ' : doi && Math.random() < .4 ? 'doi' : v.log.some(l => l.k === 'bo') && Math.random() < .25 ? 'phieu' : Math.random() < .75 ? 'nghi' : 'chung';
            return boc(NOI_BAN[loai]).replace('{ten}', S.ghe[x]?.n || 'ai đó').replace('{ai}', boi ? S.ghe[boi.g].n : '');
        };
        // Một lượt của người máy. Ban ngày thì rải ra cho giống người thật: nhận vai, chỉ tay, nói, rồi mới sẵn sàng.
        function luot(i, tre) {
            sau(tre, () => {
                const v = S.van; if (!v || v.pha === 'het') return;
                const viec = nghi(i);
                for (const a of viec) {
                    if (v.pha === 'ban' && a.t === 'san') continue; // bà con máy đợi người thật bàn xong đã
                    lam(i, a);
                    if (a.t === 'nghi' && a.x >= 0 && Math.random() < .5) sau(700 + Math.random() * 1500, () => lam(i, { t: 'chat', s: noi(i, a.x) }));
                    if (a.t === 'san' && v.pha === 'bien') break;
                }
            });
        }
        function mayChoi() {
            const v = S.van; if (!v || v.pha === 'het') return;
            const gap = v.p[0]?.song ? 1 : .7; // đã về trời thì nhanh hơn chút, muốn lẹ hẳn thì bấm Tua
            for (let i = 1; i < n; i++) {
                const p = v.p[i]; if (!p) continue;
                if (v.pha === 'chia') luot(i, 600 + Math.random() * 2500);
                else if (v.pha === 'dem' || v.pha === 'dem2') luot(i, 700 + Math.random() * 2800);
                else if (v.pha === 'sang') { if (!p.song) luot(i, 2500); }
                else if (v.pha === 'ban') luot(i, (2500 + Math.random() * 17000) * gap);
                else if (v.pha === 'bo') luot(i, (1500 + Math.random() * 7000) * gap);
                else if (v.pha === 'bien') { if (v.bi === i) sau(1500, () => { lam(i, { t: 'chat', s: boc(NOI_BAN.do) }); luot(i, 2500 * gap); sau(11000 * gap, () => lam(i, { t: 'san' })); }); }
                else if (v.pha === 'phan') { if (p.song && i !== v.bi) luot(i, (1200 + Math.random() * 4000) * gap); }
                else if (v.pha === 'phao') { if (v.cho[0] === i) luot(i, 2500); }
            }
        }
        // Đã về trời mà không muốn ngồi coi: bà con máy chơi nốt trong chớp mắt, ra thẳng màn tàn cuộc.
        t.tua = () => {
            if (dong || !S.van || S.van.pha === 'het' || S.van.p[0]?.song) return;
            hen.forEach(clearTimeout); hen = [];
            let now = Date.now();
            for (let k = 0; S.van.pha !== 'het' && k < 300; k++) {
                const pha = S.van.pha;
                if (pha !== 'chia' && pha !== 'xu') for (let i = 1; i < n; i++) for (const a of nghi(i)) { if (!(a.t === 'san' && pha === 'ban')) C.lam(S, u(i), a, now); }
                if (S.van.pha !== pha) continue;
                now = Math.max(now, S.van.het); C.den(S, now);
            }
            phat();
        };
        // Đêm ở làng tập khỏi ngồi đủ giờ: chỉ có một người thật nên chẳng lộ gì cho ai. Chọn xong thì chừa vài giây để đổi ý.
        let chonLuc = 0;
        function rutDem() {
            const v = S.van; if (!v || (v.pha !== 'dem' && v.pha !== 'dem2')) return;
            const me = C.xem(S, 'ban', Date.now()).me, dai = v.pha === 'dem';
            const xong = chonLuc > v.tu ? Math.max(v.tu + (dai ? 8000 : 5500), chonLuc + (dai ? 4000 : 3000))
                : !me.song || !me.duoc?.length ? v.tu + (dai ? 6000 : 4500)
                    : me.viec === 'nghi' || me.viec === 'tin' ? v.tu + (dai ? 12000 : 6000) : Infinity;
            if (Date.now() >= xong - 3000 && xong < v.het) { v.het = xong; phat(); }
        }
        // Đồng hồ làng tập: tới hạn thì chuyển chặng; chặng mới thì bà con máy nghĩ việc mới.
        const nhip = setInterval(() => {
            if (dong) return;
            rutDem();
            if (S.van && C.den(S, Date.now())) phat();
            const moi = S.van ? S.soVan + ':' + S.van.d + S.van.pha + S.van.tu : '';
            if (moi !== chang) {
                chang = moi; daKhai = S.van?.khai.length || 0; hen.forEach(clearTimeout); hen = []; mayChoi();
                // Buổi sáng và lúc công bố thì người chơi tự bấm đi tiếp, khỏi bị cuốn đi khi chưa kịp đọc.
                if (S.van && (S.van.pha === 'sang' || S.van.pha === 'xu')) { S.van.het = S.van.tu + 90000; phat(); }
            }
            // Bàn bạc: bà con máy chỉ chịu đi bỏ phiếu sau khi người chơi đã bàn xong (hoặc đã về trời).
            else if (S.van?.pha === 'ban' && daGop !== chang && (S.van.san[0] || !S.van.p[0]?.song)) {
                daGop = chang;
                for (let i = 1; i < n; i++) if (S.van.p[i]?.song) sau((S.van.p[0]?.song ? 700 : 9000) + Math.random() * 3500, () => lam(i, { t: 'san' }));
            }
            // Có người vừa xưng vai hay tố ai: người bị nhắc tới đáp lại liền.
            else if (S.van?.pha === 'ban' && S.van.khai.length > daKhai) {
                for (const c of S.van.khai.slice(daKhai)) for (let i = 1; i < n; i++) if (S.van.p[i]?.song && c.g !== i && (c.x === i || c.vai === S.van.p[i].vai && c.vai !== 'dan')) luot(i, 2000 + Math.random() * 3000);
                daKhai = S.van.khai.length;
            }
        }, 250);
        t.gui = m => { if (m.t === 'thoai') return false; if (m.t === 'tiep') { if (S.van && (S.van.pha === 'sang' || S.van.pha === 'xu')) S.van.het = Date.now(); return true; } if (m.t === 'bat') { S.van = null; dau = []; } const kq = C.lam(S, 'ban', m, Date.now()); if (kq.ok && m.t === 'chon') chonLuc = Date.now(); if (!kq.ok) t.onTu?.('', m); else phat(); return true; };
        t.dong = () => { dong = true; clearInterval(nhip); hen.forEach(clearTimeout); };
        t.mail = null; t.connected = true;
        t.gui({ t: 'bat' });
        return t;
    }

    return { taoLang, vaoLang, coLang, tap: lang, LOI, mayChu };
})();
