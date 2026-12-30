// Nói chuyện bằng giọng trong bàn bài. Tiếng đi thẳng giữa các điện thoại (WebRTC), không tốn tiền.
// Máy chủ chỉ chuyển lời hẹn kết nối ở baiThoai/{mã}/{ghế nhận}/{ghế gửi}, mỗi người chỉ đọc được ô của mình.
// Cặp mạng nào không nối thẳng được thì đi vòng qua trạm chuyển tiếp (TURN, gói miễn phí), vẫn mã hoá.
// Trạm khai ở cauHinh/turn trong Realtime Database, người quản trị đặt, không để trong kho mã công khai. Có một hoặc cả hai:
//   { "servers": [ { "urls": ["turn:<máy chủ>:3478"], "username": "…", "credential": "…" } ],   // tài khoản cố định (ExpressTURN)
//     "url": "https://<tên>.metered.live/api/v1/turn/credentials?apiKey=<khoá của TURN credential, KHÔNG phải Secret key>" }
// Chưa đặt, hết dung lượng hay lỗi gì thì vẫn gọi thẳng như cũ.
const BaiThoai = (() => {
    const STUN = { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] };
    let ice = [STUN], fetching = null, turn = 0; // turn đổi mỗi lần tắt, để lần bật đang dở biết mà thôi
    let table = null, hooks = null, mine = 0, mic = null, muted = false, inbox = null, onMail = null, timer = 0, box = null, audio = null, meters = new Map();
    const peers = new Map(); // ghế -> { pc, v, el, state, since, wait, tries, away }
    const heard = new Map(); // ghế gửi -> lời hẹn đã nhận, để không xử lý hai lần
    const TRIES = 3; // nối hỏng liền thì thử lại chừng này lần; nối được một lần là đếm lại
    let at = 0, flagged = 0; // ghế đang nghe hộp thư, lần cuối ghi lại cờ micro
    const on = () => !!mine;
    const esc = text => String(text ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    const others = () => Object.entries(table?.data?.ghe || {}).map(([i, s]) => [Number(i), s]).filter(([i, s]) => i !== table.seat && s.on !== false);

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
            m.node.getByteTimeDomainData(m.data); let sum = 0; for (const v of m.data) sum += (v - 128) ** 2; const loud = Math.sqrt(sum / m.data.length) > 7 && !(key === table.seat && muted); if (loud) m.lit = Date.now();
            const lit = Date.now() - m.lit < 450, g = key === table.seat ? 'toi' : Object.entries(table.data?.van?.cho || {}).find(([, i]) => Number(i) === key)?.[0];
            const mat = g === 'toi' ? hooks.root.querySelector('#b-mat') : g === undefined ? null : hooks.matOf(Number(g)); mat?.classList.toggle('dang-noi', lit);
        }
    }
    function drop(seat) { const p = peers.get(seat); if (!p) return; p.pc.onconnectionstatechange = null; p.pc.close(); p.el?.remove(); peers.delete(seat); meters.delete(seat); }
    function connect(seat, v, tries = 0) {
        drop(seat);
        const pc = new RTCPeerConnection({ iceServers: ice }), peer = { pc, v, el: null, state: 'noi', since: Date.now(), wait: 20000, tries, away: 0 }; peers.set(seat, peer);
        mic.getTracks().forEach(t => pc.addTrack(t, mic));
        pc.ontrack = event => { const el = peer.el ||= document.body.appendChild(Object.assign(document.createElement('audio'), { autoplay: true })); el.srcObject = event.streams[0]; el.play?.().catch(() => { peer.blocked = true; paint(); }); meter(seat, event.streams[0]); };
        pc.onconnectionstatechange = () => {
            if (peers.get(seat) !== peer) return; const now = pc.connectionState;
            if (now === 'connected') Object.assign(peer, { state: 'xong', tries: 0 });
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
        let peer = peers.get(seat);
        try {
            if (m.k === 'offer') { peer = connect(seat, m.a); await peer.pc.setRemoteDescription({ type: 'offer', sdp: m.s }); const s = await describe(peer.pc, peer.pc.createAnswer); if (peers.get(seat) === peer) await send(seat, 'answer', m.a, s); }
            else if (peer && peer.v === m.a && peer.pc.signalingState === 'have-local-offer') await peer.pc.setRemoteDescription({ type: 'answer', sdp: m.s });
        } catch { if (peer && peers.get(seat) === peer) fail(peer); }
        paint();
    }
    function mail(all) {
        if (!mine) return;
        for (const [from, m] of Object.entries(all || {})) {
            const seat = Number(from); if (!m || m.b !== mine || heard.get(seat) === m.s) continue;
            heard.set(seat, m.s); // xoá là hộp thư báo lại ngay tại máy, đánh dấu trước đã
            inbox.child(`${at}/${from}`).remove().catch(() => {});
            answer(seat, m); // không đợi: bàn đông thì trả lời cùng lúc, người sau khỏi chờ người trước
        }
    }
    const listen = seat => { at = seat; inbox.child(String(at)).on('value', onMail); };
    function step() {
        if (!mine) return;
        if (table.seat !== at) { // rớt mạng lâu, ngồi lại sang ghế khác
            inbox.child(String(at)).off('value', onMail); [...peers.keys()].forEach(drop); meters.delete(at); meter(table.seat, mic); listen(table.seat);
        }
        const ghe = table.data?.ghe || {}, now = Date.now();
        // Nối lại sau khi rớt mạng thì bàn ghi lại ghế và cờ micro mất theo: ghi lại, kẻo bạn chơi tưởng mình đã tắt.
        if (table.connected && ghe[table.seat] && ghe[table.seat].v !== mine && now - flagged > 3000) { flagged = now; table.voice(mine).catch(() => {}); }
        for (const [seat, peer] of peers) {
            const s = ghe[seat];
            if (s && s.on !== false && s.v === peer.v) { peer.away = 0; continue; }
            // Tắt micro, rời bàn hay bật lại thì bỏ ngay. Chỉ báo vắng hay mất cờ (mạng chớp) thì giữ tiếng thêm 10 giây.
            if (!s || s.v === 0 || (s.v && s.v !== peer.v) || now - (peer.away ||= now) > 10000) drop(seat);
        }
        for (const [seat, s] of others().filter(([, s]) => s.v > 0)) {
            const peer = peers.get(seat);
            if (peer?.state === 'noi' && now - peer.since > peer.wait) { peer.state = 'hong'; paint(); }
            if (table.seat < seat && (!peer || peer.state === 'hong' && peer.tries < TRIES && now - peer.since > 6000)) call(seat, s.v, peer ? peer.tries + 1 : 0); // Ghế số nhỏ gọi trước để hai bên khỏi giành nhau
        }
        lights(); paint();
    }

    async function start() {
        if (mine || !table) return;
        const ticket = turn;
        if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === 'undefined') { App.showToast('Trình duyệt này không gọi được. Mở bằng Chrome hoặc Safari nhé.', 'error'); return; }
        const relaying = relays(); // xin trạm song song với lúc hỏi quyền micro
        let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
        catch { App.showToast('Chưa được dùng micro. Cho phép micro trong cài đặt trình duyệt rồi bấm lại.', 'error'); return; }
        const found = await Promise.race([relaying, new Promise(done => setTimeout(done, 4000, []))]); // chậm quá thì gọi thẳng
        if (!table || mine || ticket !== turn) { stream.getTracks().forEach(t => t.stop()); return; }
        ice = [STUN, ...found];
        mic = stream; muted = false; mine = 1 + Math.floor(Math.random() * 999999998); meter(table.seat, stream);
        RoomService.keep?.('thoai'); // đang nói thì tab ẩn lâu cũng không bị ngắt khỏi bàn
        inbox = table.mail(); onMail = snap => mail(snap.val()); listen(table.seat);
        try { await table.voice(mine); } catch { stop(); App.showToast('Chưa bật được. Kiểm tra mạng rồi thử lại nhé.', 'error'); return; }
        timer = setInterval(step, 500); step(); paint();
    }
    function stop() {
        turn++; clearInterval(timer); if (inbox && onMail) { inbox.child(String(at)).off('value', onMail); inbox.child(String(at)).remove().catch(() => {}); }
        if (mine) { table?.voice(0).catch(() => {}); RoomService.drop?.('thoai'); } mine = 0; heard.clear(); flagged = 0; [...peers.keys()].forEach(drop); mic?.getTracks().forEach(t => t.stop()); mic = null; onMail = null; meters.clear();
        hooks?.root.querySelectorAll('.dang-noi').forEach(el => el.classList.remove('dang-noi')); paint();
    }
    function paint() {
        const button = hooks?.root.querySelector('[data-b=thoai]'); button?.classList.toggle('bat', on() && !muted);
        if (!box?.isConnected || box.hidden || !table) return;
        const list = others(), talking = list.filter(([, s]) => s.v > 0);
        const label = seat => !on() ? 'Đang nói chuyện' : { xong: 'Đã nối', hong: 'Không nối được', noi: 'Đang nối…' }[peers.get(seat)?.state || 'noi'];
        const html = `<p>Nói chuyện với cả bàn</p>${on() ? `<div class="bai-thoai-nut"><button class="btn ${muted ? '' : 'btn-gold'}" data-th="tat" aria-pressed="${muted}">${muted ? 'Mở micro' : 'Tắt micro'}</button><button class="btn" data-th="roi">Thôi nói</button></div>` : '<button class="btn btn-gold btn-block" data-th="vao">Bật micro</button>'}
            <ul>${list.length ? list.map(([seat, s]) => `<li><b>${esc(BaiBan.labels(Object.entries(table.data.ghe).map(([i, x]) => [i, x.n]))[Object.keys(table.data.ghe).indexOf(String(seat))] || s.n)}</b><span class="${peers.get(seat)?.state === 'hong' ? 'mat-mang' : ''}">${s.v > 0 ? label(seat) : 'Chưa bật'}</span></li>`).join('') : '<li><span>Chưa có ai khác trong bàn.</span></li>'}</ul>
            ${[...peers.values()].some(p => p.blocked) ? '<button class="btn btn-block" data-th="nghe">Bấm để nghe</button>' : ''}
            ${[...peers.values()].some(p => p.state === 'hong') ? '<small>Có cặp mạng chưa nối được. Đổi mạng (4G sang Wi-Fi hoặc ngược lại) rồi bật lại, hoặc nhắn tin nhé.</small>' : `<small>${talking.length && !on() ? 'Có người đang chờ nói chuyện. ' : ''}Tiếng không được ghi lại. Người cùng nói có thể thấy địa chỉ mạng của nhau, nên chỉ bật khi ngồi với người quen.</small>`}`;
        if (box.dataset.html !== html) { box.dataset.html = html; box.innerHTML = html; }
    }
    function click(event) {
        const act = event.target.closest('[data-th]')?.dataset.th; if (!act) return; event.stopPropagation();
        if (act === 'vao') start(); if (act === 'roi') stop();
        if (act === 'tat') { muted = !muted; mic?.getAudioTracks().forEach(t => { t.enabled = !muted; }); paint(); }
        if (act === 'nghe') peers.forEach(p => { p.el?.play().then(() => { p.blocked = false; paint(); }).catch(() => {}); });
    }
    return {
        attach(t, h) { if (table && table !== t) stop(); table = t; hooks = h; t.onGone = () => { stop(); table = null; }; },
        open(el, t) { if (box !== el) { box = el; el.addEventListener('click', click); } table = t; delete box.dataset.html; paint(); },
        stop, get on() { return on(); }
    };
})();
