// Nói chuyện bằng giọng trong bàn bài. Tiếng đi thẳng giữa các điện thoại (WebRTC), không tốn tiền.
// Một người bật micro là cả bàn nghe được. Người chưa bật tự nhận tiếng, không bị hỏi quyền micro, và chỉ đi qua trạm
// chuyển tiếp nên không lộ địa chỉ mạng. Lời hẹn: a = lượt micro người gửi, b = lượt micro người nhận (0 = đang chỉ nghe).
// Máy chủ chỉ chuyển lời hẹn kết nối ở baiThoai/{mã}/{ghế nhận}/{ghế gửi}, mỗi người chỉ đọc được ô của mình.
// Cặp mạng nào không nối thẳng được thì đi vòng qua trạm chuyển tiếp (TURN, gói miễn phí), vẫn mã hoá.
// Trạm khai ở cauHinh/turn trong Realtime Database, người quản trị đặt, không để trong kho mã công khai. Có một hoặc cả hai:
//   { "servers": [ { "urls": ["turn:<máy chủ>:3478"], "username": "…", "credential": "…" } ],   // tài khoản cố định (ExpressTURN)
//     "url": "https://<tên>.metered.live/api/v1/turn/credentials?apiKey=<khoá của TURN credential, KHÔNG phải Secret key>" }
// Chưa đặt, hết dung lượng hay lỗi gì thì vẫn gọi thẳng như cũ.
const BaiThoai = (() => {
    const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };
    let ice = [STUN], fetching = null, turn = 0; // turn đổi mỗi lần tắt, để lần bật đang dở biết mà thôi
    let table = null, hooks = null, mine = 0, mic = null, muted = false, deaf = false, inbox = null, onMail = null, timer = 0, box = null, audio = null, meters = new Map(); // muted: tắt micro mình, deaf: tắt tiếng bàn
    let locked = ''; // trò đang giữ micro lại (ví dụ làng đang ngủ): chứa câu giải thích
    const ganMic = () => mic?.getAudioTracks().forEach(t => { t.enabled = !muted && !locked; });
    const peers = new Map(); // ghế -> { pc, v, el, stream, packets, heardAt, upAt, state, since, wait, tries, away }
    const old = new Map(); // ghế -> đường cũ còn mang tiếng, giữ tới khi đường mới thông (bật hay rời micro không ngắt tiếng)
    // Mỗi ghế một khung tiếng, dùng lại khi nối lại: iPhone chặn khung mới tạo lúc không ai chạm. Rời bàn mới bỏ.
    const outs = new Map();
    const wanted = new Map(); // ghế đang bật micro mà chưa nhận được tiếng -> đợi từ lúc nào
    const warned = new Set(); // "ghế:lượt micro" đã báo là chưa nhận được tiếng
    const LATE = 8000; // đợi quá chừng này thì báo và cho thử nối lại
    let tuck = false, ready = 0, bridging = false, retried = 0; // tuck: vừa bật micro hay thử lại, thông rồi thì thu bảng; bridging: đang đổi từ nghe sang nói
    const heard = new Map(); // ghế gửi -> lời hẹn đã nhận, để không xử lý hai lần
    const told = new Set(); // "ghế:lượt micro" đã báo là đang nói
    const TRIES = 3; // nối hỏng liền thì thử lại chừng này lần; nối được một lần là đếm lại
    let at = -1, flagged = 0; // ghế đang nghe hộp thư, lần cuối ghi lại cờ micro
    const on = () => !!mine;
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const others = () => Object.entries(table?.data?.ghe || {}).map(([i, s]) => [Number(i), s]).filter(([i, s]) => i !== table.seat && s.on !== false);
    const nameOf = seat => { const list = Object.entries(table?.data?.ghe || {}).map(([i, s]) => [i, s.n]), k = list.findIndex(([i]) => Number(i) === seat); return (typeof BaiBan !== 'undefined' && BaiBan.labels(list)[k]) || list[k]?.[1] || 'Bạn chơi'; };
    const noMic = plain => /zalo/i.test(navigator.userAgent || '') ? 'Trong Zalo chưa dùng được micro. Mở trang bằng Chrome hoặc Safari rồi bật nhé.' : plain;

    const usable = s => s?.username && s.credential && [].concat(s.urls || []).length && [].concat(s.urls).every(u => /^turns?:/.test(u));
    async function metered(url) {
        if (!/^https:\/\/[a-z0-9-]+\.metered\.live\/api\/v1\/turn\/credentials\?apiKey=[\w-]+$/.test(url)) return [];
        const control = new AbortController(), limit = setTimeout(() => control.abort(), 2500); // ngắn hơn hạn chờ lúc bật micro, để còn kịp dùng trạm cố định
        try {
            const response = await fetch(url, { credentials: 'omit', signal: control.signal }), list = response.ok ? await response.json() : [];
            return Array.isArray(list) ? list.filter(usable) : [];
        } catch { return []; } finally { clearTimeout(limit); }
    }
    function relays() { // Lấy được thì giữ cho cả lần mở trang; hỏng thì lần bật sau thử lại
        return fetching ||= (async () => {
            const config = await RoomService.rest('cauHinh/turn');
            return [...await metered(config?.url), ...[].concat(config?.servers || []).filter(usable)]; // trạm đứng trước được ưu tiên: Metered gần hơn, ExpressTURN đỡ khi hết dung lượng
        })().catch(() => []).then(list => { if (!list.length) fetching = null; return list; });
    }

    function meter(key, stream) { // Ai đang nói thì viền mặt người đó sáng lên
        try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); const node = audio.createAnalyser(); node.fftSize = 256; audio.createMediaStreamSource(stream).connect(node); meters.set(key, { node, data: new Uint8Array(node.fftSize), lit: 0 }); } catch { /* Không đo được thì thôi. */ }
    }
    function lights() {
        for (const [key, m] of meters) {
            m.node.getByteTimeDomainData(m.data); let sum = 0; for (const v of m.data) sum += (v - 128) ** 2; const loud = Math.sqrt(sum / m.data.length) > 7 && !(key === table.seat && (muted || locked)); if (loud) m.lit = Date.now();
            const lit = Date.now() - m.lit < 450, g = key === table.seat ? 'toi' : Object.entries(table.data?.van?.cho || {}).find(([, i]) => Number(i) === key)?.[0];
            const mat = g === 'toi' ? hooks.root.querySelector('#b-mat') : g === undefined ? null : hooks.matOf(Number(g)); mat?.classList.toggle('dang-noi', lit);
        }
    }
    function close(p) { p.pc.onconnectionstatechange = null; p.pc.close(); if (p.el) p.el.srcObject = null; }
    function dropNew(seat) { const p = peers.get(seat); if (!p) return; close(p); peers.delete(seat); if (!old.has(seat)) meters.delete(seat); }
    function dropOld(seat) {
        const p = old.get(seat); if (!p) return; close(p); old.delete(seat); const next = peers.get(seat);
        if (!next) meters.delete(seat); else if (next.stream && !next.el) sound(seat, next); // đường mới đang đợi khung tiếng thì phát luôn
    }
    function drop(seat) { dropNew(seat); dropOld(seat); }
    const seatsHeld = () => [...new Set([...peers.keys(), ...old.keys()])];
    function retire(seat) { // đường đang thông thì để dành nghe tiếp, đường mới thông mới bỏ
        const p = peers.get(seat); if (!p) return;
        if (p.state !== 'xong' || old.get(seat)?.el) return dropNew(seat); // đường cũ vẫn là đường đang nghe thì giữ nó
        dropOld(seat); peers.delete(seat); old.set(seat, p);
        p.pc.onconnectionstatechange = () => { if (old.get(seat) === p && /failed|closed/.test(p.pc.connectionState)) { dropOld(seat); paint(); } };
    }
    function play(seat, peer) {
        peer.el?.play?.().then(() => { if (peer.blocked) { peer.blocked = false; paint(); } }).catch(() => { peer.blocked = true; announce(seat, peer); paint(); });
    }
    // iPhone và vài trình duyệt chỉ cho phát tiếng sau khi người dùng chạm vào trang.
    function unlock() { audio?.resume?.(); [...old, ...peers].forEach(([seat, peer]) => { if (peer.blocked) play(seat, peer); }); }
    ['pointerup', 'touchend', 'click'].forEach(type => document.addEventListener?.(type, unlock, true));
    // Người chưa bật micro được báo ai đang nói, mỗi lượt micro một lần.
    function announce(seat, peer) {
        if (mine || !peer.v || deaf || told.has(seat + ':' + peer.v) || (!peer.blocked && !peer.heardAt)) return;
        told.add(seat + ':' + peer.v);
        App.showToast(peer.blocked ? `${nameOf(seat)} đang nói. Chạm vào màn hình để nghe.` : `${nameOf(seat)} đang nói, bạn nghe được. Bấm nút micro nếu muốn trả lời.`);
    }
    function sound(seat, peer) { // phát tiếng của đường này
        if (!outs.has(seat)) outs.set(seat, document.body.appendChild(Object.assign(document.createElement('audio'), { autoplay: true })));
        const el = peer.el = outs.get(seat); el.srcObject = peer.stream; el.muted = deaf; play(seat, peer); meter(seat, peer.stream);
    }
    // Đường mới đã có tiếng: chuyển sang nó, dùng lại đúng khung tiếng cũ (đã được phép phát) để không chồng hai giọng.
    function takeOver(seat, peer) { const p = old.get(seat); if (!p?.el || !peer.stream || peer.el) return; peer.el = p.el; p.el = null; sound(seat, peer); }
    // Đường đã thông chưa chắc đã có tiếng: phải đếm thấy gói tiếng tới nơi mới ghi là nghe được.
    const hearing = peer => !!peer?.heardAt && Date.now() - peer.heardAt < 5000;
    const late = seat => wanted.has(seat) && Date.now() - wanted.get(seat) > LATE;
    function probe(seat, peer) {
        peer.pc.getStats?.().then(stats => {
            let packets = 0; stats.forEach(r => { if (r.type === 'inbound-rtp' && (r.kind || r.mediaType) === 'audio') packets += r.packetsReceived || 0; });
            if (packets <= peer.packets) return;
            const first = !peer.heardAt; peer.packets = packets; peer.heardAt = Date.now();
            if (first && peers.get(seat) === peer) { wanted.delete(seat); takeOver(seat, peer); announce(seat, peer); paint(); }
        }).catch(() => {});
    }
    function connect(seat, v, tries = 0) {
        dropNew(seat);
        const pc = new RTCPeerConnection(mine ? { iceServers: ice } : { iceServers: ice.filter(s => s !== STUN), iceTransportPolicy: 'relay' }), peer = { pc, v, el: null, stream: null, packets: 0, heardAt: 0, upAt: 0, state: 'noi', since: Date.now(), wait: 20000, tries, away: 0 }; peers.set(seat, peer);
        mic?.getTracks().forEach(t => pc.addTrack(t, mic));
        pc.ontrack = event => { peer.stream = event.streams[0]; if (!old.get(seat)?.el) sound(seat, peer); }; // còn đang nghe đường cũ thì đợi đường mới có tiếng
        pc.onconnectionstatechange = () => {
            if (peers.get(seat) !== peer) return; const now = pc.connectionState;
            if (now === 'connected') Object.assign(peer, { state: 'xong', tries: 0, upAt: peer.upAt || Date.now() });
            else if (now === 'disconnected') Object.assign(peer, { state: 'noi', since: Date.now(), wait: 8000 }); // thường tự nối lại, đợi 8 giây rồi mới làm đường mới
            else if (now === 'failed' || now === 'closed') fail(peer);
            else peer.state = 'noi';
            paint();
        };
        return peer;
    }
    const fail = peer => Object.assign(peer, { state: 'hong', since: Date.now() });
    // Gửi một lần cả lời hẹn lẫn đường đi (đợi gom đủ, tối đa 2,5 giây, có trạm chuyển tiếp thì 4 giây) cho đỡ tốn lượt ghi.
    async function describe(pc, make) {
        await pc.setLocalDescription(await make.call(pc));
        if (pc.iceGatheringState !== 'complete') await new Promise(done => {
            let soon; const finish = () => { clearTimeout(end); clearTimeout(soon); done(); }, end = setTimeout(finish, ice.length > 1 ? 4000 : 2500);
            pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') finish(); };
            pc.onicecandidate = event => { if (event.candidate?.type === 'relay') { clearTimeout(soon); soon = setTimeout(finish, 800); } }; // có đường qua trạm rồi thì đợi thêm chút cho trạm kia, khỏi đợi nốt các cổng
        });
        return pc.localDescription.sdp;
    }
    const send = (to, k, v, s) => inbox.child(`${to}/${table.seat}`).set({ k, a: mine, b: v, s }).catch(() => { const p = peers.get(to); if (p) { fail(p); paint(); } });
    async function call(seat, v, tries) { const peer = connect(seat, v, tries); try { const s = await describe(peer.pc, peer.pc.createOffer); if (peers.get(seat) === peer && mine) await send(seat, 'offer', v, s); } catch { fail(peer); paint(); } }
    async function answer(seat, m) {
        let peer = peers.get(seat); const ticket = turn;
        try {
            if (m.k === 'offer') {
                if (!mine) { // chỉ nghe: phải có trạm chuyển tiếp, không có thì thôi chứ không để lộ địa chỉ mạng
                    const found = await relays();
                    if (ticket !== turn || mine || heard.get(seat) !== m.s || !found.length) return;
                    ice = [STUN, ...found];
                }
                const before = peers.get(seat); if (before && before.v !== m.a) retire(seat); // bạn chơi đổi lượt micro: đường đang thông vẫn để nghe tiếp
                peer = connect(seat, m.a); await peer.pc.setRemoteDescription({ type: 'offer', sdp: m.s }); const s = await describe(peer.pc, peer.pc.createAnswer); if (peers.get(seat) === peer) await send(seat, 'answer', m.a, s);
            }
            else if (peer && peer.v === m.a && peer.pc.signalingState === 'have-local-offer') await peer.pc.setRemoteDescription({ type: 'answer', sdp: m.s });
        } catch { if (peer && peers.get(seat) === peer) fail(peer); }
        paint();
    }
    function mail(all) {
        for (const [from, m] of Object.entries(all || {})) {
            const seat = Number(from);
            if (mine && m?.b === 0) { inbox.child(`${at}/${from}`).remove().catch(() => {}); continue; } // lời mời nghe tới trễ, mình đã bật micro
            if (!m || m.b !== mine || heard.get(seat) === m.s || (!mine && m.k !== 'offer')) continue;
            heard.set(seat, m.s); // xoá là hộp thư báo lại ngay tại máy, đánh dấu trước đã
            inbox.child(`${at}/${from}`).remove().catch(() => {});
            if (String(m.s).startsWith('lai:')) { drop(seat); call(seat, m.a, 0); } // họ chưa nghe được, nhờ gọi lại
            else answer(seat, m); // không đợi: bàn đông thì trả lời cùng lúc, người sau khỏi chờ người trước
        }
    }
    function listen() { // hộp thư của ghế đang ngồi
        if (onMail) inbox.child(String(at)).off('value', onMail);
        at = table.seat; onMail = null;
        if (!(at >= 0)) return;
        inbox ||= table.mail(); onMail = snap => mail(snap.val()); inbox.child(String(at)).on('value', onMail);
    }
    // Ngồi vào bàn là nghe hộp thư luôn, để ai nói thì nghe được ngay.
    function join() { if (timer || !table?.mail) return; timer = setInterval(step, 500); listen(); }
    function step() {
        if (!table) return;
        if (table.seat !== at) { // rớt mạng lâu, ngồi lại sang ghế khác
            seatsHeld().forEach(drop); wanted.clear(); meters.delete(at); if (mic) meter(table.seat, mic); listen();
        }
        const ghe = table.data?.ghe || {}, now = Date.now();
        // Nối lại sau khi rớt mạng thì bàn ghi lại ghế và cờ micro mất theo: ghi lại, kẻo bạn chơi tưởng mình đã tắt.
        if (mine && table.connected && ghe[table.seat] && ghe[table.seat].v !== mine && now - flagged > 3000) { flagged = now; table.voice(mine).catch(() => {}); }
        for (const [seat, peer] of peers) {
            const s = ghe[seat];
            if (s && s.on !== false && (s.v || 0) === peer.v) { peer.away = 0; continue; }
            // Tắt micro, rời bàn hay bật lại thì bỏ ngay. Chỉ báo vắng hay mất cờ (mạng chớp) thì giữ tiếng thêm 10 giây.
            // Mình đang nói thì người kia đổi micro vẫn còn nghe mình qua đường cũ: để dành tới khi đường mới thông.
            const changed = !s || (peer.v ? s.v === 0 || (s.v && s.v !== peer.v) : s.v > 0);
            if (changed) { if (mine && s) retire(seat); else drop(seat); }
            else if (now - (peer.away ||= now) > 10000) drop(seat);
        }
        for (const [seat, peer] of old) {
            const s = ghe[seat], next = peers.get(seat);
            if (!s || (!mine && s.v !== peer.v)) dropOld(seat); // họ rời bàn hay thôi nói: đường cũ không còn gì để giữ
            else if (next?.state === 'xong' && (!s.v || next.heardAt) && now - next.upAt > 1500) dropOld(seat); // đợi thêm chút cho máy bên kia chuyển xong
        }
        if (!old.size) bridging = false;
        for (const [seat, peer] of [...peers, ...old]) if (ghe[seat]?.v > 0) probe(seat, peer);
        for (const [seat, s] of others()) {
            if (!s.v || hearing(peers.get(seat)) || hearing(old.get(seat))) { wanted.delete(seat); continue; }
            if (!wanted.has(seat)) wanted.set(seat, now);
            else if (late(seat) && !deaf && !warned.has(seat + ':' + s.v)) { warned.add(seat + ':' + s.v); App.showToast(`Chưa nhận được tiếng của ${nameOf(seat)}. Bấm nút micro để thử nối lại.`); }
        }
        for (const [seat, s] of others()) {
            const v = s.v || 0, peer = peers.get(seat);
            if (!mine && !v) continue;
            if (peer?.state === 'noi' && now - peer.since > peer.wait) peer.state = 'hong';
            // Người nói gọi người đang nghe; hai người cùng nói thì ghế số nhỏ gọi trước để khỏi giành nhau.
            if (mine && (!v || table.seat < seat) && (!peer || peer.state === 'hong' && peer.tries < TRIES && now - peer.since > 6000)) call(seat, v, peer ? peer.tries + 1 : 0);
        }
        lights(); tidy(now); paint();
    }
    // Vừa bật micro hay thử lại mà cả bàn đã thông thì tự thu bảng cho khỏi che bài; nút micro vẫn cho biết trạng thái.
    function tidy(now) {
        if (!tuck || !box?.isConnected || box.hidden) return void (tuck = false, ready = 0);
        const list = others(), talking = list.filter(([, s]) => s.v > 0);
        if (list.some(([seat]) => late(seat))) return void (tuck = false, ready = 0);
        const done = (mine ? list.length && list.every(([seat]) => peers.get(seat)?.state === 'xong') : talking.length) && talking.every(([seat]) => hearing(peers.get(seat)));
        if (!done) ready = 0;
        else if (now - (ready ||= now) >= 1000) { tuck = false; ready = 0; box.hidden = true; hooks?.root.querySelector('[data-b=thoai]')?.setAttribute('aria-expanded', 'false'); }
    }

    async function start() {
        if (mine || !table) return;
        const ticket = turn;
        if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') { App.showToast(noMic('Trình duyệt này không gọi được. Mở bằng Chrome hoặc Safari nhé.'), 'error'); return; }
        const relaying = relays(); // xin trạm song song với lúc hỏi quyền micro
        let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        catch { App.showToast(noMic('Chưa được dùng micro. Cho phép micro trong cài đặt trình duyệt rồi bấm lại.'), 'error'); return; }
        const found = await Promise.race([relaying, new Promise(done => setTimeout(done, 4000, []))]); // chậm quá thì gọi thẳng
        if (!table || mine || ticket !== turn) { stream.getTracks().forEach(t => t.stop()); return; }
        ice = [STUN, ...found];
        join(); bridging = [...peers.values()].some(p => p.state === 'xong'); [...peers.keys()].forEach(retire); // đường chỉ nghe không mang tiếng của mình: làm đường mới, đường cũ giữ để nghe tiếp
        mic = stream; muted = false; ganMic(); mine = 1 + Math.floor(Math.random() * 999999998); meter(table.seat, stream);
        RoomService.keep?.('thoai'); // đang nói thì tab ẩn lâu cũng không bị ngắt khỏi bàn
        try { await table.voice(mine); } catch { hush(); App.showToast('Chưa bật được. Kiểm tra mạng rồi thử lại nhé.', 'error'); return; }
        tuck = true; step();
    }
    function hush() { // Thôi nói: tắt micro nhưng vẫn ngồi nghe
        turn++;
        if (mine) { table?.voice(0).catch(() => {}); RoomService.drop?.('thoai'); } mine = 0; flagged = 0; tuck = bridging = false;
        // Người đang nói thì giữ đường cũ để nghe tiếp cho tới khi đường chỉ nghe thông.
        [...peers.keys()].forEach(seat => peers.get(seat).v && table?.data?.ghe?.[seat]?.v ? retire(seat) : drop(seat)); mic?.getTracks().forEach(t => t.stop()); mic = null; meters.delete(table?.seat);
        hooks?.root.querySelectorAll('.dang-noi').forEach(el => el.classList.remove('dang-noi')); paint();
    }
    function stop() { // Rời bàn
        clearInterval(timer); timer = 0;
        if (onMail) { inbox.child(String(at)).off('value', onMail); inbox.child(String(at)).remove().catch(() => {}); } onMail = null; inbox = null; at = -1; heard.clear(); told.clear(); warned.clear(); wanted.clear(); retried = 0;
        locked = ''; hush(); seatsHeld().forEach(drop); meters.clear(); outs.forEach(el => el.remove()); outs.clear();
    }
    function retry() { // Người nghe bấm "Thử nối lại": bên gọi thì gọi lại, bên đợi thì nhờ bạn chơi gọi lại
        const now = Date.now(); if (now - retried < 3000 || !table) return; retried = now;
        for (const [seat, s] of others()) {
            if (!(s.v > 0) || !late(seat)) continue;
            wanted.set(seat, now); dropNew(seat); told.delete(seat + ':' + s.v);
            if (mine && table.seat < seat) call(seat, s.v, 0);
            else inbox?.child(`${seat}/${table.seat}`).set({ k: 'answer', a: mine, b: s.v, s: 'lai:' + now }).catch(() => {});
        }
        tuck = true; paint();
    }
    function paint() {
        if (!table) return;
        const button = hooks?.root.querySelector('[data-b=thoai]'), list = others(), talking = list.filter(([, s]) => s.v > 0), missing = talking.filter(([seat]) => late(seat));
        // Bảng thu lại thì nút micro cho biết: đang bật, tạm tắt, đang nối, chưa nhận được tiếng, hay có người đang nói.
        const broken = missing.length || (on() && list.some(([seat]) => peers.get(seat)?.state === 'hong'));
        const state = broken ? 'loi-tieng' : !on() ? (talking.length ? 'co-tieng' : '') : muted || locked ? 'tam-tat' : list.some(([seat]) => peers.get(seat)?.state !== 'xong') ? 'dang-cho' : '';
        button?.classList.toggle('bat', on() && !muted && !locked); ['co-tieng', 'loi-tieng', 'tam-tat', 'dang-cho'].forEach(name => button?.classList.toggle(name, name === state));
        if (!box?.isConnected || box.hidden) return;
        const all = [...peers.values(), ...old.values()], failed = [...peers.values()].some(p => p.state === 'hong');
        const label = (seat, v) => {
            const peer = peers.get(seat), got = hearing(peer) || hearing(old.get(seat));
            if (!on() && !v) return 'Chưa bật micro';
            if (late(seat)) return 'Chưa nhận được tiếng';
            if (peer?.state === 'hong') return v ? 'Không nối được' : 'Chưa nghe được bạn';
            if (!on()) return !got ? 'Đang nối…' : deaf ? 'Đang nói, loa đang tắt' : peer?.blocked ? 'Đang nói, chạm để nghe' : 'Đang nói, bạn nghe được';
            if (peer?.state !== 'xong' || (v && !hearing(peer))) return old.has(seat) ? 'Đang nối mic…' : 'Đang nối…';
            return v ? 'Nghe và nói được' : 'Đang nghe bạn';
        };
        const html = `${box.dataset.dong ? '<button type="button" class="bai-thoai-dong" data-th="dong" aria-label="Đóng">×</button>' : ''}<p>Nói chuyện với cả bàn</p>${locked ? `<small role="status">${esc(locked)}</small>` : ''}${missing.length ? `<div class="bai-thoai-loi" role="alert"><span>Chưa nhận được tiếng của ${esc(missing.map(([seat]) => nameOf(seat)).join(', '))}.</span><button class="btn btn-gold btn-block" data-th="lai">Thử nối lại</button></div>` : bridging && [...old.values()].some(p => p.el) ? '<div class="bai-thoai-loi" role="status"><span>Đang nối mic, tiếng có thể ngắt vài giây.</span></div>' : ''}${on() ? `<div class="bai-thoai-nut"><button class="btn ${muted ? '' : 'btn-gold'}" data-th="tat" aria-pressed="${muted}">${muted ? 'Mở lại mic' : 'Tạm tắt mic'}</button><button class="btn" data-th="roi">Rời mic, vẫn nghe</button></div>` : `<button class="btn btn-gold btn-block" data-th="vao">${talking.length ? 'Bật micro để trả lời' : 'Bật micro'}</button>`}
            <ul>${list.length ? list.map(([seat, s]) => `<li><b>${esc(nameOf(seat))}</b><span class="${peers.get(seat)?.state === 'hong' || late(seat) ? 'mat-mang' : ''}">${label(seat, s.v || 0)}</span></li>`).join('') : '<li><span>Chưa có ai khác trong bàn.</span></li>'}</ul>
            ${all.some(p => p.blocked) ? '<button class="btn btn-block" data-th="nghe">Bấm để nghe</button>' : ''}
            ${all.some(p => p.el) ? `<button class="btn btn-block" data-th="im" aria-pressed="${deaf}">${deaf ? 'Mở loa bàn' : 'Tắt loa bàn'}</button>` : ''}
            ${failed ? '<small>Có máy chưa nối được. Đổi mạng (4G sang Wi-Fi hoặc ngược lại) rồi bật lại, hoặc nhắn tin nhé.</small>' : '<small>Một người bật micro là cả bàn nghe được. Không ghi âm. Bật micro thì người cùng bàn có thể thấy địa chỉ mạng của bạn, nên chỉ bật khi ngồi với người quen.</small>'}`;
        if (box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
    }
    function click(event) {
        const act = event.target.closest('[data-th]')?.dataset.th; if (!act) return; event.stopPropagation();
        if (act === 'vao') start(); if (act === 'roi') hush(); if (act === 'lai') retry();
        if (act === 'tat') { muted = !muted; ganMic(); paint(); }
        if (act === 'im') { deaf = !deaf; [...old, ...peers].forEach(([seat, p]) => { if (p.el) { p.el.muted = deaf; if (!deaf) play(seat, p); } }); paint(); }
        if (act === 'nghe') unlock();
        if (act === 'dong') box.hidden = true;
    }
    return {
        attach(t, h) { if (table && table !== t) stop(); table = t; hooks = h; t.onGone = () => { stop(); table = null; }; join(); paint(); },
        open(el, t) { if (box !== el) { box = el; el.addEventListener('click', click); } table = t; delete box.dataset.html; paint(); },
        /** Trò khóa micro (chu: câu giải thích) hoặc mở lại (chu: ''). Đang khóa thì bật micro cũng chưa ai nghe thấy. */
        khoa(chu) { if (locked === (chu || '')) return; locked = chu || ''; ganMic(); paint(); },
        stop, get on() { return on(); }
    };
})();
