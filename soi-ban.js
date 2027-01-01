// Chỗ nối của "Sói Về Ăn Tết": làng thật ở máy chủ (may-chu/soi), và làng tập chơi với bà con máy ngay trên điện thoại.
// Cả hai cùng một giao diện: { ma, view, ghe, connected, on(fn), gui(lenh), dong(), mail(), voice(v), data, seat, onGone, local }.
const SoiBan = (() => {
    const chu = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const maMoi = () => [...crypto.getRandomValues(new Uint32Array(6))].map(n => chu[n % chu.length]).join('');
    const tren = ['localhost', '127.0.0.1'].includes(location.hostname);
    const mayChu = () => { try { const x = tren && localStorage.getItem('lixi-soi-may'); if (x) return x; } catch { /* bỏ qua */ } return tren ? `http://${location.hostname}:8787` : 'https://lixi-masoi.lixi-may-man.workers.dev'; };
    const LOI = {
        khong: 'Không thấy làng này. Kiểm tra lại mã giúp mình nhé.', co: 'Mã này có người dùng rồi.', day: 'Làng đã đủ 16 người. Rủ nhau mở làng khác nhé.',
        ten: 'Cho xin cái tên để cả làng còn gọi.', ve: 'Phiên đăng nhập hết hạn. Tải lại trang rồi vào lại nhé.', noikhac: 'Bạn vừa mở làng này ở một thẻ khác. Thẻ này dừng lại.',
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
        do: ['Oan quá, tui chỉ gói bánh thôi!', 'Ai đời sói mà đi phụ rửa lá dong hả?', 'Nghĩ lại đi bà con ơi.'],
        boi: ['Tui gieo quẻ rồi, {ten} là sói đó!'],
        chung: ['Chưa biết nghi ai hết trơn.', 'Nói đi mọi người, im là đáng ngờ.', 'Mứt gừng ngon ghê, mà thôi, bàn tiếp.']
    };
    function lang(ten, mat, n = 7) {
        const C = SoiCore, t = khung(); t.local = true; t.ma = 'TAPCHOI';
        let S = C.taoPhong('TAPCHO', Date.now()), hen = [], dong = false, chang = '';
        const u = i => i ? 'may' + i : 'ban';
        C.vao(S, 'ban', ten, mat);
        TEN_MAY.slice().sort(() => Math.random() - .5).slice(0, n - 1).forEach((x, k) => C.vao(S, u(k + 1), x, k + 1));
        S.cfg.nhanh = false; S.cfg.che = 'moi'; S.cfg.tapChoi = true;
        const phat = () => { if (!dong) t.nhan(C.xem(S, 'ban', Date.now())); };
        const sau = (ms, fn) => hen.push(setTimeout(() => { if (!dong) fn(); }, ms));
        const lam = (i, m) => { const kq = C.lam(S, u(i), m, Date.now()); if (kq.ok) phat(); return kq; };
        const boc = a => a[Math.floor(Math.random() * a.length)];
        // Bà con máy nghĩ đơn giản mà có lý: sói đánh người không phải sói, thầy bói tin quẻ mình, ai bị chỉ nhiều thì bị nghi thêm.
        function mayChoi() {
            const v = S.van; if (!v || v.pha === 'het') return;
            const song = Object.keys(v.p).map(Number).filter(i => v.p[i].song);
            const biet = i => { const p = v.p[i], ds = []; for (const g of p.ghi) if (g.k === 'boi' && g.soi && v.p[g.x]?.song) ds.push(g.x); return ds; };
            const khac = i => song.filter(k => k !== i && !(C.laSoi(v.p[i].vai) && C.laSoi(v.p[k].vai)));
            const nghiNhat = i => { const boi = biet(i); if (boi.length) return boi[0]; const dem = {}; for (const [k, x] of Object.entries(v.nghi || {})) dem[x] = (dem[x] || 0) + 1; for (const k of song) if (v.p[k].nghi >= 0 && Number(k) !== i) dem[v.p[k].nghi] = (dem[v.p[k].nghi] || 0) + 1; const xep = Object.entries(dem).map(([x, c]) => [Number(x), c + Math.random()]).filter(([x]) => khac(i).includes(x)).sort((a, b) => b[1] - a[1]); return xep.length && Math.random() < .7 ? xep[0][0] : boc(khac(i)); };
            for (let i = 1; i < n; i++) {
                const p = v.p[i]; if (!p) continue;
                if (v.pha === 'chia') sau(600 + Math.random() * 2500, () => lam(i, { t: 'san' }));
                else if (v.pha === 'dem' || v.pha === 'dem2') {
                    if (!p.song) continue;
                    sau(1500 + Math.random() * 6000, () => {
                        const me = C.xem(S, u(i), Date.now()).me; if (!me?.duoc?.length) return;
                        if (me.viec === 'can' && me.bayChon) { const theo = Object.values(me.bayChon)[0]; if (theo !== undefined) return lam(i, { t: 'chon', x: theo }); }
                        if (me.viec === 'doi') { const a = boc(me.duoc); return lam(i, { t: 'chon', x: a, y: boc(me.duoc.filter(k => k !== a)) }); }
                        if (me.viec === 'thuoc') return lam(i, me.can >= 0 && Math.random() < .6 ? { t: 'chon', cuu: true } : { t: 'chon', x: -1 });
                        lam(i, { t: 'chon', x: boc(me.duoc) });
                    });
                } else if (v.pha === 'sang') { if (!p.song && v.so.includes(i)) sau(2500, () => lam(i, { t: 'so', x: boc(khac(i)) })); }
                else if (v.pha === 'ban') {
                    if (!p.song) continue;
                    const noi = 2000 + Math.random() * 16000;
                    sau(noi, () => {
                        const boi = biet(i), x = nghiNhat(i); if (x === undefined) return;
                        const loai = boi.length && p.vai === 'boi' ? 'boi' : Math.random() < .65 ? 'nghi' : 'chung';
                        if (loai !== 'chung') lam(i, { t: 'nghi', x });
                        if (Math.random() < .55 || loai === 'boi') lam(i, { t: 'chat', s: boc(NOI_BAN[loai]).replace('{ten}', S.ghe[x].n) });
                    });
                    sau(noi + 5000 + Math.random() * 8000, () => lam(i, { t: 'san' }));
                } else if (v.pha === 'bo') {
                    if (!p.song) continue;
                    sau(1500 + Math.random() * 6000, () => lam(i, { t: 'bo', x: p.nghi >= 0 && v.p[p.nghi]?.song && Math.random() < .75 ? p.nghi : nghiNhat(i) }));
                } else if (v.pha === 'bien' && v.bi === i) sau(1500, () => { lam(i, { t: 'chat', s: boc(NOI_BAN.do) }); sau(3500, () => lam(i, { t: 'san' })); });
                else if (v.pha === 'phan' && p.song && i !== v.bi) sau(1000 + Math.random() * 4000, () => lam(i, { t: 'phan', duoi: C.laSoi(p.vai) ? !C.laSoi(v.p[v.bi].vai) : biet(i).includes(v.bi) || Math.random() < .65 }));
                else if (v.pha === 'phao' && v.cho[0] === i) sau(2500, () => lam(i, { t: 'chon', x: boc(khac(i)) }));
            }
        }
        // Đồng hồ làng tập: tới hạn thì chuyển chặng; chặng mới thì bà con máy nghĩ việc mới.
        const nhip = setInterval(() => {
            if (dong) return;
            if (S.van) S.cfg.nhanh = !S.van.p[0]?.song; // mình đã về trời thì làng tập đi nhanh tới hồi kết
            if (S.van && C.den(S, Date.now())) phat();
            const moi = S.van ? S.soVan + ':' + S.van.d + S.van.pha + S.van.tu : '';
            if (moi !== chang) { chang = moi; hen.forEach(clearTimeout); hen = []; mayChoi(); }
        }, 250);
        t.gui = m => { if (m.t === 'thoai') return false; if (m.t === 'bat') { S.van = null; S.cfg.nhanh = false; } const kq = C.lam(S, 'ban', m, Date.now()); if (!kq.ok) t.onTu?.('', m); else phat(); return true; };
        t.dong = () => { dong = true; clearInterval(nhip); hen.forEach(clearTimeout); };
        t.mail = null; t.connected = true;
        t.gui({ t: 'bat' });
        return t;
    }

    return { taoLang, vaoLang, coLang, tap: lang, LOI, mayChu };
})();
