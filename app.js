/* ============================================
   LI XI MAY MAN - Application Logic v4
   Firebase Auth + Realtime Database
   All events via addEventListener
   ============================================ */

// A prize's kind comes from its name, the only thing the host types.
const Prize = {
    // Lowercase without accents: 'Chúc may mắn' -> 'chuc may man'
    plain(name) { return String(name || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd'); },
    isExtraTurn(name) { return /^[^a-z0-9+]*(them|tang|\+)\s*(1|mot)?\s*luot/.test(this.plain(name)); },
    // Money amount in the name, -1 for an extra turn, 0 for anything else
    valueOf(name) {
        if (this.isExtraTurn(name)) return -1;
        const m = String(name).replace(/[,\.]/g, '').match(/(\d+)/);
        return m ? parseInt(m[1]) : 0;
    },
    // 'Quà may mắn' is a real gift; only the 'chúc may mắn' / 'may mắn lần sau' wishes mean no win
    isNoWin(name, value) { return !value && /chuc.*may man|may man lan sau/.test(this.plain(name)); }
};

const Storage = {
    ensureArray(val) { if (Array.isArray(val)) return val; if (val && typeof val === 'object') return Object.values(val); return []; },
    roomRef(code) { return db.ref('rooms/' + code); },
    userRef(uid) { return db.ref('users/' + uid); },
    gameRef(code) { return db.ref('games/' + code); },
    // rooms/{code}: cấu hình, chỉ chủ phòng ghi. games/{code}: người chơi và lượt chơi.
    // draws/{code}: giải đã bốc sẵn cho từng lượt, người chơi chỉ đọc được sau khi đã dùng lượt.
    composeRoom(d, g) {
        if (!d) return null;
        const r = Object.assign({}, d); g = g || {};
        const plays = Object.values(g.plays || {}).filter(Boolean).sort((a, b) => a.slot - b.slot);
        const joined = Object.entries(g.players || {}).map(([uid, p]) => ({ uid, name: p.name, joinedAt: p.joinedAt })).sort((a, b) => a.joinedAt - b.joinedAt);
        const joinedUids = new Set(joined.map(p => p.uid));
        // Phòng tạo trước bản cập nhật này còn giữ players/history ngay trong rooms
        r.players = this.ensureArray(d.players).filter(p => p && !joinedUids.has(p.uid)).concat(joined);
        r.joinedUids = joinedUids;
        const done = plays.filter(p => p.prizeName !== undefined);
        r.history = this.ensureArray(d.history).filter(Boolean).concat(done.map(p => ({
            uid: p.uid, playerName: p.playerName, prizeName: p.prizeName, value: Math.max(0, p.value), extra: p.value === -1,
            time: new Date(p.time).toISOString(), slot: p.slot
        })));
        r.pending = plays.filter(p => p.prizeName === undefined);
        r.plays = plays;
        r.nextSlot = plays.length;
        r.deckTo = d.deckTo || 0;
        r.poolFrom = d.poolFrom || 0;
        // Phòng tạo trước bản sửa "Thêm 1 lượt" còn lưu giải này thành 1đ
        r.prizes = this.ensureArray(d.prizes).map(p => Prize.isExtraTurn(p.name) ? Object.assign({}, p, { value: -1 }) : p);
        if (r.removePrizeOnWin) r.prizes = this.withoutPrizes(r.prizes, done.filter(p => p.slot >= r.poolFrom).map(p => p.prizeName));
        return r;
    },
    withoutPrizes(prizes, names) {
        const left = prizes.slice();
        names.forEach(n => { const i = left.findIndex(p => p.name === n); if (i !== -1) left.splice(i, 1); });
        return left;
    },
    async getRoom(code) {
        try {
            const [d, g] = await Promise.all([this.roomRef(code).once('value'), this.gameRef(code).once('value')]);
            return this.composeRoom(d.val(), g.val());
        } catch (e) {
            console.error('getRoom error:', e.code, e.message);
            return null;
        }
    },
    async createRoom(code, room) {
        try { await this.roomRef(code).set(room); }
        catch (e) { console.error('createRoom error:', e.code, e.message); return false; }
        await this.ensureDeck(code);
        return true;
    },
    // Chỉ ghi đúng các trường thay đổi, không bao giờ ghi đè cả phòng
    async updateRoom(code, fields) {
        try { await this.roomRef(code).update(fields); return true; }
        catch (e) { console.error('updateRoom error:', e.code, e.message); return false; }
    },
    async resetRoom(code) {
        try {
            const d = (await this.roomRef(code).once('value')).val();
            if (!d) return false;
            // Giải đã trúng quay lại phòng: giữ nguyên danh sách giải của lần cấu hình gần nhất
            await db.ref().update({
                ['games/' + code]: null, ['draws/' + code]: null,
                ['rooms/' + code + '/players']: null, ['rooms/' + code + '/history']: null,
                ['rooms/' + code + '/poolFrom']: 0, ['rooms/' + code + '/deckTo']: 0
            });
            return await this.ensureDeck(code);
        } catch (e) { console.error('resetRoom error:', e.code, e.message); return false; }
    },
    async deleteRoom(code) { try { await db.ref().update({ ['rooms/' + code]: null, ['games/' + code]: null, ['draws/' + code]: null }); } catch (e) { console.error(e); } },
    onRoomChange(code, cb) {
        let d, g, gotD = false, gotG = false;
        const emit = () => { if (gotD && gotG && d) cb(this.composeRoom(d, g)); };
        this.roomRef(code).on('value', s => { d = s.val(); gotD = true; emit(); });
        this.gameRef(code).on('value', s => { g = s.val(); gotG = true; emit(); });
    },
    offRoomChange(code) { this.roomRef(code).off('value'); this.gameRef(code).off('value'); },

    // --- Bốc sẵn giải (chạy trên máy chủ phòng) ---
    DECK_SIZE: 500, DECK_REFILL_BELOW: 100,
    drawIndex(prizes) {
        const total = prizes.reduce((s, p) => s + (p.weight || 1), 0);
        let x = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296 * total;
        for (let i = 0; i < prizes.length; i++) { x -= (prizes[i].weight || 1); if (x < 0) return i; }
        return prizes.length - 1;
    },
    buildDeck(prizes, removeOnWin) {
        const pool = prizes.slice(), deck = [];
        const size = removeOnWin ? pool.length : (pool.length ? this.DECK_SIZE : 0);
        while (deck.length < size) {
            const i = this.drawIndex(pool);
            deck.push({ name: pool[i].name, value: pool[i].value || 0 });
            if (removeOnWin) pool.splice(i, 1);
        }
        return deck;
    },
    // Bổ sung giải bốc sẵn khi sắp hết (hoặc phòng cũ chưa có)
    async ensureDeck(code) {
        for (let attempt = 0; attempt < 8; attempt++) {
            const r = await this.getRoom(code); if (!r) return false;
            const left = r.deckTo - r.nextSlot;
            // Còn lượt chưa ghi xong thì r.prizes vẫn chứa giải của lượt đó, bốc thêm lúc này sẽ trao trùng giải
            if (r.removePrizeOnWin ? (left > 0 || !r.prizes.length || r.pending.length > 0) : left >= this.DECK_REFILL_BELOW) return true;
            const from = Math.max(r.deckTo, r.nextSlot), up = {};
            const deck = this.buildDeck(r.prizes, r.removePrizeOnWin);
            deck.forEach((p, i) => { up['draws/' + code + '/' + (from + i)] = p; });
            up['rooms/' + code + '/deckTo'] = from + deck.length;
            try { await db.ref().update(up); return true; }
            catch (e) { console.warn('ensureDeck retry:', e.code); }
        }
        return false;
    },
    // Đổi giải: bốc lại mọi lượt chưa ai dùng. Quy tắc từ chối nếu có người vừa dùng một lượt trong số đó, khi ấy đọc lại và thử lại.
    async savePrizes(code, fields, prizes, knownSlots) {
        for (let attempt = 0; attempt < 15; attempt++) {
            const r = await this.getRoom(code); if (!r) return false;
            let pool = prizes;
            if (fields.removePrizeOnWin && r.removePrizeOnWin) {
                // Giải vừa có người trúng trong lúc chủ phòng đang sửa thì không được quay lại danh sách
                const fresh = r.plays.filter(p => p.slot >= r.poolFrom && !knownSlots.has(p.slot));
                const names = await Promise.all(fresh.map(async p => p.prizeName !== undefined ? p.prizeName : (await db.ref('draws/' + code + '/' + p.slot + '/name').once('value')).val()));
                pool = this.withoutPrizes(prizes, names);
            }
            const deck = this.buildDeck(pool, fields.removePrizeOnWin), up = {}, from = r.nextSlot;
            Object.entries(fields).forEach(([k, v]) => { up['rooms/' + code + '/' + k] = v; });
            for (let i = from; i < Math.max(r.deckTo, from + deck.length); i++) up['draws/' + code + '/' + i] = deck[i - from] || null;
            up['rooms/' + code + '/prizes'] = pool;
            up['rooms/' + code + '/poolFrom'] = from;
            up['rooms/' + code + '/deckTo'] = from + deck.length;
            try { await db.ref().update(up); return true; }
            catch (e) { console.warn('savePrizes retry:', e.code); await this.pause(attempt); }
        }
        return false;
    },

    // --- Lượt chơi ---
    pause(attempt) { return new Promise(res => setTimeout(res, Math.random() * Math.min(800, 60 * (attempt + 1)))); },
    playsOf(r, p) { return (r.history || []).filter(h => h.uid && p.uid ? h.uid === p.uid : h.playerName === p.name); },
    turnsAllowed(r, p) { return (r.maxTurns || 1) + this.playsOf(r, p).filter(h => h.extra).length; },
    turnsLeft(r, p) { return Math.max(0, this.turnsAllowed(r, p) - this.playsOf(r, p).length); },
    async addPlayer(code, uid, name) {
        try { await this.gameRef(code).child('players/' + uid).set({ name, joinedAt: firebase.database.ServerValue.TIMESTAMP }); return true; }
        catch (e) { console.error('addPlayer error:', e.code, e.message); return false; }
    },
    async finishPlay(code, slot) {
        const s = await db.ref('draws/' + code + '/' + slot).once('value'), draw = s.val();
        if (!draw) return null;
        await this.gameRef(code).child('plays/' + slot).update({ prizeName: draw.name, value: draw.value });
        return draw;
    },
    // Dùng một lượt: giữ chỗ trước, rồi mới được đọc giải. Mỗi lượt một ô riêng nên hai người chơi cùng lúc không ghi đè nhau.
    // Mất mạng giữa chừng thì lần gọi sau hoàn tất đúng lượt đó, không mất lượt và không bốc lại.
    async playTurn(code, player) {
        const { uid, name } = player; let mine = null;
        for (let attempt = 0; attempt < 40; attempt++) {
            if (attempt) await this.pause(attempt);
            const r = await this.getRoom(code);
            if (!r) return { error: 'Phòng không tồn tại' };
            if (mine !== null) {
                const p = r.plays[mine];
                if (!p || p.uid !== uid) return { error: 'Phòng vừa được đặt lại, vui lòng vào lại' };
                if (p.prizeName !== undefined) return { prize: { name: p.prizeName, value: p.value }, room: r };
            }
            const pending = r.pending.find(p => p.uid === uid);
            if (pending) mine = pending.slot;
            else {
                if (!r.isOpen) return { error: 'Phòng đã khoá' };
                if (App.isRoomExpired(r)) return { error: 'Phòng đã hết hạn!' };
                if (this.turnsLeft(r, player) <= 0) return { error: 'Hết lượt!' };
                if (r.nextSlot >= r.deckTo) return { error: r.removePrizeOnWin && (!r.prizes.length || r.pending.length) ? 'Đã hết giải thưởng!' : 'Phòng chưa sẵn sàng, nhờ chủ phòng mở bảng điều khiển' };
                if (!r.joinedUids.has(uid)) return { error: 'Phòng vừa được đặt lại, vui lòng vào lại' };
                const own = r.plays.filter(p => p.uid === uid), slot = r.nextSlot;
                const claim = { uid, playerName: name, slot, turn: own.length, bonus: own.filter(p => p.value === -1).length, time: firebase.database.ServerValue.TIMESTAMP };
                try { await this.gameRef(code).update({ ['plays/' + slot]: claim, ['turns/' + uid + '/' + own.length]: slot }); }
                catch (e) { continue; } // người khác vừa lấy ô này: đọc lại và lấy ô kế tiếp
                mine = slot;
            }
            try {
                const draw = await this.finishPlay(code, mine);
                if (draw) return { prize: draw, room: (await this.getRoom(code)) || r };
            } catch (e) { console.warn('finishPlay retry:', e.code); }
        }
        return { error: 'Phòng đang đông, vui lòng thử lại' };
    },
    async getUserHistory(uid) { try { const s = await this.userRef(uid).child('history').once('value'); const d = s.val() || {}; return { created: this.ensureArray(d.created), joined: this.ensureArray(d.joined) }; } catch (e) { console.error('getUserHistory error for uid:', uid, e); return { created: [], joined: [] }; } },
    async saveCreatedRoom(uid, code, name) {
        try { const h = await this.getUserHistory(uid); if (!Array.isArray(h.created)) h.created = []; if (!h.created.find(r => r.code === code)) { h.created.unshift({ code, name, time: new Date().toISOString() }); if (h.created.length > 30) h.created = h.created.slice(0, 30); await this.userRef(uid).child('history').set(h); } } catch (e) { console.error('saveCreatedRoom error', e); }
    },
    async saveJoinedRoom(uid, code, name, playerName) {
        try {
            const h = await this.getUserHistory(uid);
            if (!Array.isArray(h.joined)) h.joined = [];
            if (!h.joined.find(r => r.code === code && r.playerName === playerName)) {
                h.joined.unshift({ code, name, playerName, time: new Date().toISOString(), wins: [] });
                if (h.joined.length > 50) h.joined = h.joined.slice(0, 50);
                await this.userRef(uid).child('history').set(h);
            }
        } catch (e) { console.error('saveJoinedRoom error', e); }
    },
    async saveWin(uid, code, roomName, playerName, prizeName, value) {
        try {
            const h = await this.getUserHistory(uid);
            if (!Array.isArray(h.joined)) h.joined = [];
            let r = h.joined.find(x => x.code === code && x.playerName === playerName);
            if (!r) {
                // Auto-join if missing
                r = { code, name: roomName, playerName, time: new Date().toISOString(), wins: [] };
                h.joined.unshift(r);
            }
            r.wins = r.wins || [];
            r.wins.unshift({ prizeName, value, time: new Date().toISOString() });
            if (h.joined.length > 50) h.joined = h.joined.slice(0, 50);
            await this.userRef(uid).child('history').set(h);
        } catch (e) { console.error('saveWin error', e); }
    },
    // --- BankInfos: stored at separate path to keep room data lean ---
    bankInfoRef(code) { return db.ref('bankInfos/' + code); },
    onBankInfoChange(code, cb) { this.bankInfoRef(code).on('value', s => { const d = s.val(); cb(d ? Object.values(d) : []); }); },
    offBankInfoChange(code) { this.bankInfoRef(code).off('value'); }
};

const State = {
    KEY: 'lixi_state',
    save(d) { try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch (e) { } },
    load() { try { return JSON.parse(localStorage.getItem(this.KEY)) || null; } catch (e) { return null; } },
    clear() { localStorage.removeItem(this.KEY); }
};

const Sound = {
    ctx: null,
    init() {
        if (!this.ctx) {
            try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
        }
        if (this.ctx.state === 'suspended') { this.ctx.resume(); }
        return true;
    },
    primeOnGesture() {
        const resume = () => { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); };
        document.addEventListener('click', resume, { once: false });
        document.addEventListener('touchstart', resume, { once: false });
    },
    // Tiếng giấy, tiếng cào: nhiễu trắng lọc dải
    noise(dur, freq, vol) {
        const c = this.ctx, n = c.currentTime;
        if (!this._noise) { this._noise = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate); const d = this._noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
        s.buffer = this._noise; f.type = 'bandpass'; f.frequency.value = freq * (0.85 + Math.random() * 0.3); f.Q.value = 0.8;
        g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + dur);
        s.connect(f).connect(g).connect(c.destination); s.start(n, Math.random() * 0.2); s.stop(n + dur);
    },
    play(type) {
        if (!this.init()) return;
        const c = this.ctx, n = c.currentTime;
        if (type === 'click') { const o = c.createOscillator(), g = c.createGain(); o.connect(g).connect(c.destination); o.frequency.setValueAtTime(800, n); o.frequency.exponentialRampToValueAtTime(1200, n + 0.05); g.gain.setValueAtTime(0.15, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.1); o.start(n); o.stop(n + 0.1); }
        else if (type === 'spin') { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.connect(g).connect(c.destination); o.frequency.setValueAtTime(200, n); o.frequency.linearRampToValueAtTime(800, n + 0.5); o.frequency.linearRampToValueAtTime(100, n + 3); g.gain.setValueAtTime(0.08, n); g.gain.linearRampToValueAtTime(0.03, n + 2); g.gain.exponentialRampToValueAtTime(0.001, n + 3.5); o.start(n); o.stop(n + 3.5); }
        else if (type === 'tick') { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.connect(g).connect(c.destination); o.frequency.setValueAtTime(1500, n); g.gain.setValueAtTime(0.06, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.03); o.start(n); o.stop(n + 0.03); }
        else if (type === 'flip') { const o = c.createOscillator(), g = c.createGain(); o.connect(g).connect(c.destination); o.frequency.setValueAtTime(400, n); o.frequency.exponentialRampToValueAtTime(1000, n + 0.15); g.gain.setValueAtTime(0.12, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.2); o.start(n); o.stop(n + 0.2); }
        else if (type === 'win') { [523, 659, 784, 1047].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.connect(g).connect(c.destination); o.frequency.setValueAtTime(f, n + i * 0.15); g.gain.setValueAtTime(0.15, n + i * 0.15); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.15 + 0.3); o.start(n + i * 0.15); o.stop(n + i * 0.15 + 0.3); }); }
        else if (type === 'bigwin') { [523, 659, 784, 784, 1047, 1047, 1319].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = i < 4 ? 'sine' : 'triangle'; o.connect(g).connect(c.destination); o.frequency.setValueAtTime(f, n + i * 0.12); g.gain.setValueAtTime(0.15, n + i * 0.12); g.gain.exponentialRampToValueAtTime(0.001, n + i * 0.12 + 0.35); o.start(n + i * 0.12); o.stop(n + i * 0.12 + 0.35); }); }
        else if (type === 'tear') this.noise(0.16, 2600, 0.22);
        else if (type === 'paper') this.noise(0.22, 1500, 0.1);
        else if (type === 'foil') this.noise(0.07, 4200, 0.07);
        else if (type === 'drum') { [0, 0.22, 0.44, 0.58, 0.72, 1.0].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.connect(g).connect(c.destination); o.frequency.setValueAtTime(150, n + t); o.frequency.exponentialRampToValueAtTime(55, n + t + 0.16); g.gain.setValueAtTime(0.35, n + t); g.gain.exponentialRampToValueAtTime(0.001, n + t + 0.24); o.start(n + t); o.stop(n + t + 0.25); }); }
        else if (type === 'error') { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.connect(g).connect(c.destination); o.frequency.setValueAtTime(200, n); o.frequency.setValueAtTime(150, n + 0.15); g.gain.setValueAtTime(0.1, n); g.gain.exponentialRampToValueAtTime(0.001, n + 0.3); o.start(n); o.stop(n + 0.3); }
    }
};

const Wheel = {
    canvas: null, ctx: null, angle: 0, spinning: false, prizes: [],
    COLORS: ['#b91c1c', '#dc2626', '#b45309', '#d97706', '#991b1b', '#ef4444', '#92400e', '#f59e0b'],
    init(prizes) { this.canvas = document.getElementById('wheelCanvas'); this.ctx = this.canvas.getContext('2d'); this.prizes = prizes; this.angle = Math.random() * Math.PI * 2; this.paintFace(); this.draw(); if (document.fonts) document.fonts.ready.then(() => { if (!this.spinning) { this.paintFace(); this.draw(); } }); },
    // Vẽ mặt vòng quay một lần rồi chỉ xoay ảnh, để điện thoại yếu vẫn mượt
    paintFace() {
        const face = this.face = document.createElement('canvas'); face.width = this.canvas.width; face.height = this.canvas.height;
        const ctx = face.getContext('2d'), cx = face.width / 2, r = cx - 12, n = this.prizes.length, arc = 2 * Math.PI / n;
        ctx.translate(cx, cx);
        for (let i = 0; i < n; i++) {
            const sa = i * arc, b = this.COLORS[i % this.COLORS.length], gr = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
            gr.addColorStop(0, b + '99'); gr.addColorStop(0.5, b); gr.addColorStop(1, b + 'cc');
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, sa, sa + arc); ctx.closePath(); ctx.fillStyle = gr; ctx.fill();
            ctx.strokeStyle = 'rgba(251,191,36,0.7)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * Math.cos(sa), r * Math.sin(sa)); ctx.stroke();
            ctx.save(); ctx.rotate(sa + arc / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 6;
            const mw = r * 0.66; let t = PrizeLook.label(this.prizes[i]), fs = Math.max(18, Math.min(34, 300 / n));
            const font = () => { ctx.font = '700 ' + fs + "px 'Be Vietnam Pro',Outfit,sans-serif"; return ctx.measureText(t).width; };
            while (font() > mw && fs > 18) fs--;
            if (font() > mw) { while (t.length > 1 && ctx.measureText(t + '…').width > mw) t = t.slice(0, -1); t = t.trim() + '…'; }
            ctx.fillText(t, r - 24, 0); ctx.restore();
        }
    },
    // glow: { index, power 0..1 } làm sáng ô trúng và dìm các ô còn lại
    draw(glow) {
        const ctx = this.ctx, cx = this.canvas.width / 2, r = cx - 12, n = this.prizes.length, arc = 2 * Math.PI / n;
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        ctx.save(); ctx.translate(cx, cx); ctx.rotate(this.angle); ctx.drawImage(this.face, -cx, -cx);
        if (glow) {
            const sa = glow.index * arc;
            ctx.fillStyle = 'rgba(15,2,2,' + 0.68 * glow.power + ')'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, sa + arc, sa + Math.PI * 2); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = 'rgba(253,230,138,' + glow.power + ')'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 4, sa, sa + arc); ctx.closePath(); ctx.stroke();
        }
        ctx.restore();
        const now = performance.now(), lc = n * 3;
        for (let i = 0; i < lc; i++) { const da = (i / lc) * Math.PI * 2 + now * 0.001; ctx.beginPath(); ctx.arc(cx + (r + 3) * Math.cos(da), cx + (r + 3) * Math.sin(da), 3.5, 0, Math.PI * 2); ctx.fillStyle = Math.sin(da * 3 + now * 0.005) > 0 ? '#fde68a' : '#b45309'; ctx.fill(); }
    },
    tick() {
        Sound.play('tick');
        const p = document.getElementById('wheel-pointer');
        if (p.animate) p.animate([{ transform: 'translateX(-50%) rotate(-16deg)' }, { transform: 'translateX(-50%) rotate(0)' }], { duration: 130, easing: 'ease-out' });
    },
    // Giải đã được lưu trước khi quay, vòng quay chỉ dừng đúng ô của giải đó
    spin(prize, cb) {
        if (this.spinning) return; this.spinning = true; if (!Motion.reduced) Sound.play('spin');
        let pi = this.prizes.findIndex(p => p.name === prize.name);
        if (pi === -1) { this.prizes = this.prizes.concat(prize); pi = this.prizes.length - 1; this.paintFace(); }
        const n = this.prizes.length, arc = 2 * Math.PI / n;
        // Dừng lệch tâm ô một chút cho hồi hộp, nhưng luôn nằm gọn trong ô trúng
        const drift = (Math.random() - 0.5) * arc * 0.7, turns = Motion.reduced ? 0 : 5 + Math.floor(Math.random() * 3);
        const ta = -Math.PI / 2 - pi * arc - arc / 2 + drift + turns * 2 * Math.PI, sa = this.angle, tr = ta - sa;
        const dur = 4500 + Math.random() * 1000; let ls = -1;
        Motion.tween(dur, p => 1 - Math.pow(1 - p, 4), e => {
            this.angle = sa + tr * e; this.draw();
            const cs = Math.floor((((-this.angle - Math.PI / 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / arc) % n;
            if (cs !== ls) { if (ls !== -1) this.tick(); ls = cs; }
        }).then(() => {
            Sound.play('flip'); Motion.buzz(20);
            return Motion.tween(1100, p => p, p => this.draw({ index: pi, power: p === 1 ? 1 : Math.min(1, p * 4) * (0.78 + 0.22 * Math.cos(p * Math.PI * 6)) }));
        }).then(() => new Promise(r => setTimeout(r, Motion.reduced ? 900 : 0))).then(() => { this.spinning = false; cb(); });
    }
};

const ScratchCard = {
    canvas: null, ctx: null, prize: null, scratching: false, revealed: false,
    renderGrid() {
        const grid = document.getElementById('scratch-grid');
        grid.innerHTML = '';
        const labels = ['MAY MẮN','PHÁT TÀI','VẠN SỰ','XUÂN VỀ','BÌNH AN','TÀI LỘC','AN KHANG','THỊNH VƯỢNG','HỶ SỰ'];
        for (let i = 0; i < 9; i++) {
            const card = document.createElement('div');
            card.className = 'scratch-card-item';
            card.dataset.index = i;
            card.innerHTML = `
                <div class="scratch-ticket">
                    <div class="ticket-top">
                        <span class="ticket-brand">LÌ XÌ</span>
                        <span class="ticket-stars">★ ★ ★</span>
                    </div>
                    <div class="ticket-main">
                        <div class="ticket-seal">福</div>
                    </div>
                    <div class="ticket-bottom">
                        <span class="ticket-num">${labels[i]}</span>
                    </div>
                </div>`;
            card.addEventListener('click', () => this.selectCard(i));
            grid.appendChild(card);
        }
    },
    async selectCard(idx) {
        if (this.revealed || this.prize || this.picking) return;
        this.picking = true;
        const won = await App.claimPrize();
        this.picking = false;
        if (!won) return;
        this.prize = won.prize; this.freshRoom = won.room;
        const cards = document.querySelectorAll('.scratch-card-item');
        cards.forEach((c, i) => { if (i !== idx) c.classList.add('disabled'); });
        cards[idx].classList.add('selected');
        Sound.play('click');
        setTimeout(() => {
            document.getElementById('scratch-overlay').classList.add('active');
            this.initCanvas();
        }, 400);
    },
    initCanvas() {
        this.canvas = document.getElementById('scratchCanvas');
        this.revealed = false;
        const panel = document.getElementById('scratch-prize-text');
        panel.textContent = PrizeLook.label(this.prize);
        panel.className = 'scratch-prize tint-' + PrizeLook.tint(this.prize);

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        // clientWidth không bị thu nhỏ theo hoạt cảnh mở lớp cào như getBoundingClientRect
        const W = this.W = this.canvas.clientWidth, H = this.H = this.canvas.clientHeight;
        this.canvas.width = W * dpr; this.canvas.height = H * dpr;
        this.canvas.style.opacity = 1; this.canvas.style.transition = 'none';
        const ctx = this.ctx = this.canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        this.paintFoil(ctx, W, H);

        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineJoin = ctx.lineCap = 'round';
        ctx.lineWidth = this.BRUSH; ctx.strokeStyle = '#000'; // phải đục hẳn thì mới xoá sạch lớp nhũ
        this.cells = new Set(); this.covered = 0;

        let last = null, sound = 0;
        const at = e => { const r = this.canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
        const rub = e => {
            if (!this.scratching || this.revealed) return;
            const p = at(e), from = last || p;
            ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(p.x + 0.01, p.y); ctx.stroke();
            const steps = Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / 8) || 1;
            for (let i = 0; i <= steps; i++) this.mark(from.x + (p.x - from.x) * i / steps, from.y + (p.y - from.y) * i / steps);
            last = p;
            Petals.flecks(e.clientX, e.clientY);
            if (e.timeStamp - sound > 70) { sound = e.timeStamp; Sound.play('foil'); Motion.buzz(4); }
            this.checkReveal();
        };
        this.canvas.onpointerdown = e => { e.preventDefault(); this.canvas.setPointerCapture(e.pointerId); this.scratching = true; last = null; rub(e); };
        this.canvas.onpointermove = rub;
        this.canvas.onpointerup = this.canvas.onpointercancel = () => { this.scratching = false; last = null; };
        document.getElementById('btn-scratch-skip').onclick = () => this.reveal();
    },
    // Lớp nhũ vàng phủ lên giải thưởng
    paintFoil(ctx, W, H) {
        const g = ctx.createLinearGradient(0, 0, W, H);
        ['#b9791a', '#f6cf62', '#d99a26', '#ffe9a3', '#c98a1f', '#f3c550'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 900; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(110,60,0,0.13)'; ctx.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6); }
        ctx.strokeStyle = 'rgba(120,60,0,0.16)'; ctx.lineWidth = 1;
        for (let y = 0; y <= H + 22; y += 22) for (let x = (y / 22 % 2) * 22; x <= W + 22; x += 44) for (let k = 7; k <= 21; k += 7) { ctx.beginPath(); ctx.arc(x, y, k, Math.PI, 0); ctx.stroke(); }
        ctx.fillStyle = '#7a1212'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = "400 26px 'Alfa Slab One',Outfit,sans-serif"; ctx.fillText('Cào đi nào', W / 2, H / 2);
    },
    BRUSH: 38,
    // Đếm phần đã cào bằng lưới ô, khỏi phải đọc lại điểm ảnh từ canvas
    mark(x, y) {
        const c = 10, r = this.BRUSH / 2, x0 = this.W * 0.18, x1 = this.W * 0.82, y0 = this.H * 0.25, y1 = this.H * 0.75;
        for (let i = Math.floor((x - r) / c); i <= (x + r) / c; i++) for (let j = Math.floor((y - r) / c); j <= (y + r) / c; j++) {
            const px = (i + 0.5) * c, py = (j + 0.5) * c;
            if (px > x0 && px < x1 && py > y0 && py < y1 && Math.hypot(px - x, py - y) < r) this.cells.add(i + ',' + j);
        }
        this.covered = this.cells.size / ((x1 - x0) * (y1 - y0) / (c * c));
    },
    init() { this.prize = null; this.freshRoom = null; this.revealed = false; this.picking = false; this.renderGrid(); },
    checkReveal() { if (this.covered > 0.72) this.reveal(); },
    reveal() {
        if (this.revealed) return;
        this.revealed = true; this.scratching = false;
        this.canvas.style.transition = 'opacity 0.45s ease'; this.canvas.style.opacity = 0;
        Sound.play('flip'); Motion.buzz(20);
        const fr = this.freshRoom;
        setTimeout(() => {
            document.getElementById('scratch-overlay').classList.remove('active');
            App.handlePrizeWon(this.prize, fr, { auto: true });
        }, 1100);
    },
    reset() {
        document.getElementById('scratch-overlay').classList.remove('active');
        const cards = document.querySelectorAll('.scratch-card-item');
        cards.forEach(c => { c.classList.remove('disabled', 'selected'); });
    }
};

const App = {
    currentRoom: null, currentPlayer: null, currentUser: null, selectedMode: 'wheel',
    dashboardListener: null, _bankInfoListener: null, _bankInfos: [],
    settingsPrizes: [], _lastPlayerCount: 0, _settingsDirty: false,
    defaultPrizes: [
        { name: '10,000d', weight: 30, value: 10000 }, { name: '20,000d', weight: 25, value: 20000 },
        { name: '50,000d', weight: 15, value: 50000 }, { name: '100,000d', weight: 8, value: 100000 },
        { name: '200,000d', weight: 5, value: 200000 }, { name: '500,000d', weight: 2, value: 500000 },
        { name: 'Chúc may mắn', weight: 10, value: 0 }, { name: 'Thêm 1 lượt', weight: 5, value: -1 }
    ],

    init() {
        Petals.init();
        Reveal.init();
        this.createBgParticles();
        this.createWheelSparkles();
        this.renderPrizeList(this.defaultPrizes);
        this.initMusic();
        this.bindEvents();
        this.initAuth();
        this.handleDeepLink();
        this.restorePreferences();
        Sound.primeOnGesture();
    },
    handleDeepLink() {
        const p = new URLSearchParams(window.location.search);
        const rc = p.get('room');
        if (rc && rc.length === 6) {
            const ci = document.getElementById('player-room-code');
            if (ci) ci.value = rc;
            this._deepLinkRoom = rc;
        }
    },
    expiryOf(createdAt, hours) { return hours ? new Date(createdAt).getTime() + hours * 3600000 : null; },
    isRoomExpired(r) {
        if (!r.timerHours || r.timerHours === 0) return false;
        const created = new Date(r.createdAt).getTime();
        return Date.now() > created + r.timerHours * 3600000;
    },

    // ==================== BIND ALL EVENTS ====================
    bindEvents() {
        const $ = id => document.getElementById(id);
        const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };

        // Auth
        on('tab-btn-login', () => this.switchAuthTab('auth-login', $('tab-btn-login')));
        on('tab-btn-register', () => this.switchAuthTab('auth-register', $('tab-btn-register')));
        on('btn-login', () => this.loginEmail());
        on('btn-register', () => this.registerEmail());
        on('btn-google', () => this.loginGoogle());
        on('btn-logout', () => this.logout());
        on('btn-guest-play', () => this.guestPlay());

        const qrInput = $('bank-qr-upload');
        if (qrInput) qrInput.addEventListener('change', (e) => this.handleQRUpload(e));

        on('btn-remove-qr', () => {
            $('bank-qr-upload').value = '';
            $('qr-preview-wrapper').style.display = 'none';
            $('qr-upload-label').style.display = 'flex';
            this._uploadedQR = null;
            this.updateBankHint();
        });

        // Bank info live validation hint
        ['bank-name', 'bank-account', 'bank-holder'].forEach(id => {
            const el = $(id); if (el) el.addEventListener('input', () => this.updateBankHint());
        });

        // Password live check
        const pwInput = $('register-password');
        if (pwInput) pwInput.addEventListener('input', () => this.checkPasswordLive(pwInput.value));

        // Home
        on('btn-role-host', () => this.showScreen('screen-host-create'));
        on('btn-role-player', () => this.showScreen('screen-player-join'));
        on('btn-history', () => this.showScreen('screen-history'));
        on('btn-my-stats', () => { this.showScreen('screen-stats'); this.renderPersonalStats(); });
        on('back-stats', () => this.showScreen('screen-home'));

        // Theme + Music
        const themeEl = document.getElementById('theme-selector');
        if (themeEl) themeEl.addEventListener('change', () => this.applyTheme(themeEl.value));

        // Custom music picker
        const pickerBtn = document.getElementById('music-picker-btn');
        if (pickerBtn) {
            pickerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                const dd = document.getElementById('music-picker-dropdown');
                const arrow = document.getElementById('music-picker-arrow');
                const open = dd.classList.toggle('open');
                arrow.classList.toggle('rotated', open);
            });
            const display = pickerBtn.querySelector('.music-picker-display');
            const textEl = document.getElementById('music-picker-text');
            pickerBtn.addEventListener('mouseenter', () => this._startMarquee(textEl, display));
            pickerBtn.addEventListener('mouseleave', () => this._stopMarquee(textEl));
        }
        document.querySelectorAll('.music-option').forEach(opt => {
            const inner = opt.querySelector('.music-opt-inner');
            const box = opt.querySelector('.music-opt-textbox');
            opt.addEventListener('click', () => {
                this.changeMusic(opt.dataset.src);
                document.getElementById('music-picker-dropdown').classList.remove('open');
                document.getElementById('music-picker-arrow').classList.remove('rotated');
            });
            opt.addEventListener('mouseenter', () => this._startMarquee(inner, box));
            opt.addEventListener('mouseleave', () => this._stopMarquee(inner));
        });
        document.getElementById('music-picker')?.addEventListener('click', e => e.stopPropagation());
        document.addEventListener('click', () => {
            const dd = document.getElementById('music-picker-dropdown');
            if (dd && dd.classList.contains('open')) {
                dd.classList.remove('open');
                const arr = document.getElementById('music-picker-arrow');
                if (arr) arr.classList.remove('rotated');
            }
        });

        // History
        on('back-history', () => this.showScreen('screen-home'));
        on('htab-btn-created', () => this.switchTab('htab-my-rooms', $('htab-btn-created')));
        on('htab-btn-joined', () => this.switchTab('htab-joined', $('htab-btn-joined')));

        // Host create
        on('back-host-create', () => this.showScreen('screen-home'));
        on('mode-wheel', () => this.selectMode('wheel'));
        on('mode-envelope', () => this.selectMode('envelope'));
        on('mode-scratch', () => this.selectMode('scratch'));
        on('btn-add-prize', () => this.addPrize());
        on('btn-equal-prize', () => this.equalPrizes());
        on('btn-create-room', () => this.createRoom());

        // Dashboard
        on('btn-copy-code', () => this.copyRoomCode());
        on('btn-show-qr', () => this.showQRCode());
        on('btn-share-room', () => this.shareRoom());
        on('btn-share-native', () => this.shareRoom());
        on('btn-qr-close', () => { document.getElementById('qr-modal').classList.remove('active'); });
        on('dtab-btn-players', () => this.switchTab('tab-players', $('dtab-btn-players')));
        on('dtab-btn-leaderboard', () => this.switchTab('tab-leaderboard', $('dtab-btn-leaderboard')));
        on('dtab-btn-history', () => this.switchTab('tab-history', $('dtab-btn-history')));
        on('dtab-btn-payment', () => this.switchTab('tab-payment', $('dtab-btn-payment')));
        on('dtab-btn-settings', () => this.switchTab('tab-settings', $('dtab-btn-settings')));
        on('btn-toggle-room', () => this.toggleRoom());
        on('btn-reset-room', () => this.resetRoom());
        on('btn-delete-room', () => this.deleteRoom());
        on('btn-dashboard-home', () => this.showScreen('screen-home'));
        on('btn-export-csv', () => this.exportCSV());

        // Settings
        on('settings-mode-wheel', () => this.selectSettingsMode('wheel'));
        on('settings-mode-envelope', () => this.selectSettingsMode('envelope'));
        on('settings-mode-scratch', () => this.selectSettingsMode('scratch'));
        on('settings-btn-add-prize', () => this.addSettingsPrize());
        on('settings-btn-equal-prize', () => this.equalSettingsPrizes());
        on('btn-save-settings', () => this.saveSettings());
        // Settings dirty-state tracking: prevent Firebase refresh from overwriting in-progress edits
        ['settings-room-name', 'settings-max-turns', 'settings-greeting'].forEach(id => {
            const el = $(id); if (el) el.addEventListener('input', () => { this._settingsDirty = true; });
        });
        ['settings-timer', 'settings-remove-prize'].forEach(id => {
            const el = $(id); if (el) el.addEventListener('change', () => { this._settingsDirty = true; });
        });

        // Player join
        on('back-player-join', () => this.showScreen('screen-home'));
        on('btn-join-room', () => this.joinRoom());

        // Games
        on('back-wheel', () => this.leaveGame());
        on('back-envelope', () => this.leaveGame());
        on('back-scratch', () => this.leaveGame());
        on('spinBtn', () => this.spinWheel());
        on('wheelCenterBtn', () => this.spinWheel());
        on('btn-play-again', () => this.playAgain());
        on('btn-leave-result', () => this.leaveGame());
        on('btn-send-bank-info', () => this.sendBankInfo());

        // Room code: digits only
        const codeInput = $('player-room-code');
        if (codeInput) {
            codeInput.addEventListener('input', () => {
                const clean = codeInput.value.replace(/\D/g, '').slice(0, 6);
                if (codeInput.value !== clean) codeInput.value = clean;
            });
            codeInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.joinRoom();
            });
        }

        // QR modal close on overlay click
        document.getElementById('qr-modal').addEventListener('click', (e) => { if (e.target.id === 'qr-modal') e.target.classList.remove('active'); });
        // QR view modal: close on overlay click or close button
        const qrViewModal = document.getElementById('qr-view-modal');
        if (qrViewModal) {
            qrViewModal.addEventListener('click', (e) => { if (e.target === qrViewModal) qrViewModal.classList.remove('active'); });
            const closeBtn = document.getElementById('btn-qr-view-close');
            if (closeBtn) closeBtn.addEventListener('click', () => qrViewModal.classList.remove('active'));
        }
        // Escape key closes all modals and music picker
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            document.getElementById('qr-modal')?.classList.remove('active');
            document.getElementById('qr-view-modal')?.classList.remove('active');
            const dd = document.getElementById('music-picker-dropdown');
            if (dd && dd.classList.contains('open')) {
                dd.classList.remove('open');
                document.getElementById('music-picker-arrow')?.classList.remove('rotated');
            }
        });
    },

    // ==================== AUTH ====================
    initAuth() {
        auth.onAuthStateChanged(async (user) => {
            if (user) {
                if (user.isAnonymous) {
                    // Giữ tài khoản ẩn danh trên trình duyệt này: tạo tài khoản mới đồng nghĩa với có thêm lượt chơi
                    if (this._isGuest) this.enterAsGuest(user);
                    else { this.currentUser = null; State.clear(); this.showScreen('screen-auth', true); }
                    return;
                }
                this.currentUser = user; this._isGuest = false; this.updateUserBar(user);
                const state = State.load();
                if (this._deepLinkRoom) {
                    this.showScreen('screen-home', true);
                    this.showScreen('screen-player-join');
                } else if (state && state.screen && state.screen !== 'screen-auth') await this.restoreState(state);
                else this.showScreen('screen-home', true);
            } else {
                if (!this._isGuest) {
                    this.currentUser = null; this.currentRoom = null; this.currentPlayer = null;
                    State.clear(); this.showScreen('screen-auth', true);
                }
            }
        });
    },

    enterAsGuest(user) {
        this.currentUser = user;
        this.updateUserBar(null);
        const btn = document.getElementById('btn-guest-play');
        if (btn) { btn.disabled = false; btn.textContent = '👻 Chơi ẩn danh'; }
        this.showScreen('screen-player-join');
    },

    updateUserBar(user) {
        const n = document.getElementById('user-display-name');
        const e = document.getElementById('user-email-display');
        const a = document.getElementById('user-avatar');
        const bar = document.getElementById('user-bar');
        if (this._isGuest) {
            n.textContent = '👻 Khách';
            e.textContent = 'Chơi ẩn danh';
            a.textContent = '👻'; a.style.fontSize = '1.2rem';
            if (bar) bar.style.display = 'flex';
            return;
        }
        if (bar) bar.style.display = 'flex';
        n.textContent = user.displayName || user.email.split('@')[0];
        e.textContent = user.email;
        if (user.photoURL) { a.innerHTML = '<img src="' + user.photoURL + '" alt="Avatar">'; }
        else { a.textContent = (user.displayName || user.email)[0].toUpperCase(); a.style.fontSize = '1.2rem'; a.style.fontWeight = '800'; a.style.color = '#1a0505'; }
    },

    guestPlay() {
        this._isGuest = true;
        if (auth.currentUser && auth.currentUser.isAnonymous) { this.enterAsGuest(auth.currentUser); return; }
        const btn = document.getElementById('btn-guest-play');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang kết nối...'; }
        auth.signInAnonymously()
            .catch((e) => {
                // Anonymous auth not enabled - still allow guest with public read rules
                console.warn('Anonymous auth unavailable:', e.code);
                this.currentUser = null;
                this.updateUserBar(null);
                if (btn) { btn.disabled = false; btn.textContent = '👻 Chơi ẩn danh'; }
                this.showScreen('screen-player-join');
                Sound.play('click');
            });
    },

    switchAuthTab(tabId, btnEl) {
        document.querySelectorAll('#auth-tabs .tab').forEach(t => t.classList.remove('active'));
        btnEl.classList.add('active');
        document.querySelectorAll('#screen-auth .tab-content').forEach(c => c.classList.remove('active'));
        document.getElementById(tabId).classList.add('active');
        Sound.play('click');
    },

    validatePassword(pw) {
        if (pw.length < 8) return 'Mật khẩu phải ít nhất 8 ký tự';
        if (!/[A-Z]/.test(pw)) return 'Mật khẩu phải có ít nhất 1 chữ IN HOA';
        if (!/[a-z]/.test(pw)) return 'Mật khẩu phải có ít nhất 1 chữ thường';
        if (!/[0-9]/.test(pw)) return 'Mật khẩu phải có ít nhất 1 chữ số';
        if (!/[^A-Za-z0-9]/.test(pw)) return 'Mật khẩu phải có ít nhất 1 ký tự đặc biệt (!@#$%...)';
        return null;
    },

    checkPasswordLive(pw) {
        const checks = [
            { id: 'pw-len', ok: pw.length >= 8 },
            { id: 'pw-upper', ok: /[A-Z]/.test(pw) },
            { id: 'pw-lower', ok: /[a-z]/.test(pw) },
            { id: 'pw-num', ok: /[0-9]/.test(pw) },
            { id: 'pw-spec', ok: /[^A-Za-z0-9]/.test(pw) }
        ];
        checks.forEach(c => {
            const el = document.getElementById(c.id);
            if (!el) return;
            const label = el.textContent.replace(/^[✓✗]\s*/, '');
            el.textContent = (c.ok ? '✓ ' : '✗ ') + label;
            el.classList.toggle('valid', c.ok);
            el.style.color = '';
        });
    },

    getAuthErrorMessage(code) {
        const m = {
            'auth/email-already-in-use': 'Email này đã được đăng ký',
            'auth/invalid-email': 'Email không hợp lệ',
            'auth/weak-password': 'Mật khẩu không đủ mạnh',
            'auth/user-not-found': 'Không tìm thấy tài khoản',
            'auth/wrong-password': 'Sai mật khẩu',
            'auth/invalid-credential': 'Email hoặc mật khẩu không đúng',
            'auth/too-many-requests': 'Quá nhiều lần thử. Vui lòng đợi',
            'auth/popup-closed-by-user': 'Đã huỷ đăng nhập Google',
            'auth/network-request-failed': 'Lỗi mạng. Kiểm tra kết nối'
        };
        return m[code] || 'Đã có lỗi xảy ra. Vui lòng thử lại';
    },

    async loginEmail() {
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;
        if (!email || !pw) { this.showToast('Vui lòng nhập email và mật khẩu', 'error'); Sound.play('error'); return; }
        const btn = document.getElementById('btn-login');
        btn.disabled = true; btn.textContent = '⏳ Đang đăng nhập...';
        try { await auth.signInWithEmailAndPassword(email, pw); Sound.play('win'); }
        catch (e) { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); }
        finally { btn.disabled = false; btn.textContent = '🔑 Đăng nhập'; }
    },

    async registerEmail() {
        const name = document.getElementById('register-name').value.trim();
        const email = document.getElementById('register-email').value.trim();
        const pw = document.getElementById('register-password').value;
        if (!name) { this.showToast('Vui lòng nhập tên', 'error'); Sound.play('error'); return; }
        if (!email) { this.showToast('Vui lòng nhập email', 'error'); Sound.play('error'); return; }
        if (!pw) { this.showToast('Vui lòng nhập mật khẩu', 'error'); Sound.play('error'); return; }
        const err = this.validatePassword(pw);
        if (err) { this.showToast(err, 'error'); Sound.play('error'); return; }
        const btn = document.getElementById('btn-register');
        btn.disabled = true; btn.textContent = '⏳ Đang tạo tài khoản...';
        try { const c = await auth.createUserWithEmailAndPassword(email, pw); await c.user.updateProfile({ displayName: name }); Sound.play('bigwin'); this.showToast('Chào mừng ' + name + '! 🎉', 'success'); }
        catch (e) { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); }
        finally { btn.disabled = false; btn.textContent = '📝 Tạo tài khoản'; }
    },

    async loginGoogle() {
        const provider = new firebase.auth.GoogleAuthProvider();
        const btn = document.getElementById('btn-google');
        btn.disabled = true;
        try { await auth.signInWithPopup(provider); Sound.play('win'); }
        catch (e) { if (e.code !== 'auth/popup-closed-by-user') { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); } }
        finally { btn.disabled = false; }
    },

    async logout() {
        if (this._isGuest) {
            this._isGuest = false; this.currentUser = null; this.currentRoom = null; this.currentPlayer = null; State.clear();
            this.showScreen('screen-auth', true); return;
        }
        if (!confirm('Bạn có chắc muốn đăng xuất?')) return;
        if (this.dashboardListener) { Storage.offRoomChange(this.dashboardListener); this.dashboardListener = null; }
        if (this._bankInfoListener) { Storage.offBankInfoChange(this._bankInfoListener); this._bankInfoListener = null; this._bankInfos = []; }
        this.currentRoom = null; this.currentPlayer = null; State.clear();
        await auth.signOut(); this.showToast('Đã đăng xuất');
    },

    applyTheme(name) {
        const themes = {
            classic: {
                '--red-50': '#fff5f5', '--red-100': '#ffe3e3', '--red-200': '#ffc9c9', '--red-300': '#ff8787', '--red-400': '#ff4d4d', '--red-500': '#e03131', '--red-600': '#c92a2a', '--red-700': '#a61e1e', '--red-800': '#841919', '--red-900': '#5c0d0d',
                '--gold-50': '#fffbeb', '--gold-100': '#fef3c7', '--gold-200': '#fde68a', '--gold-300': '#fcd34d', '--gold-400': '#fbbf24', '--gold-500': '#f59e0b', '--gold-600': '#d97706', '--gold-700': '#b45309',
                '--bg-primary': '#1a0505', '--bg-card': 'rgba(139,0,0,0.25)', '--bg-glass': 'rgba(255,255,255,0.08)', '--bg-glass-strong': 'rgba(255,255,255,0.15)',
                '--text-primary': '#fff5f5', '--text-secondary': '#fcd34d', '--text-muted': 'rgba(255,245,245,0.6)',
                '--border-glow': 'rgba(251,191,36,0.3)', '--shadow-gold': '0 0 30px rgba(251,191,36,0.2)', '--shadow-red': '0 0 30px rgba(224,49,49,0.3)',
                '--gradient-bg': 'radial-gradient(ellipse at top,#3d0c0c 0%,#1a0505 50%,#0d0202 100%)',
                '--gradient-red': 'linear-gradient(135deg,#e03131,#c92a2a)', '--gradient-gold': 'linear-gradient(135deg,#fbbf24,#f59e0b,#d97706)',
                '--gradient-card': 'linear-gradient(145deg,rgba(200,40,40,0.3),rgba(139,0,0,0.15))',
                '--gradient-button': 'linear-gradient(135deg,#fbbf24,#f59e0b)', '--gradient-button-red': 'linear-gradient(135deg,#e03131,#c92a2a)',
                '--glow-primary': '251,191,36', '--glow-accent': '224,49,49', '--btn-gold-text': '#1a0505'
            },
            jade: {
                '--red-50': '#f0fdf4', '--red-100': '#dcfce7', '--red-200': '#bbf7d0', '--red-300': '#86efac', '--red-400': '#4ade80', '--red-500': '#22c55e', '--red-600': '#16a34a', '--red-700': '#15803d', '--red-800': '#166534', '--red-900': '#14532d',
                '--gold-50': '#ecfdf5', '--gold-100': '#d1fae5', '--gold-200': '#a7f3d0', '--gold-300': '#6ee7b7', '--gold-400': '#34d399', '--gold-500': '#10b981', '--gold-600': '#059669', '--gold-700': '#047857',
                '--bg-primary': '#022c22', '--bg-card': 'rgba(6, 78, 59, 0.4)', '--bg-glass': 'rgba(209, 250, 229, 0.05)', '--bg-glass-strong': 'rgba(209, 250, 229, 0.1)',
                '--text-primary': '#ecfdf5', '--text-secondary': '#6ee7b7', '--text-muted': 'rgba(236,253,245,0.6)',
                '--border-glow': 'rgba(52,211,153,0.4)', '--shadow-gold': '0 0 30px rgba(52,211,153,0.15)', '--shadow-red': '0 0 30px rgba(16,185,129,0.25)',
                '--gradient-bg': 'radial-gradient(ellipse at top, #064e3b 0%, #022c22 60%, #061e16 100%)',
                '--gradient-red': 'linear-gradient(135deg, #15803d, #14532d)', '--gradient-gold': 'linear-gradient(135deg, #4ade80, #22c55e, #16a34a)',
                '--gradient-card': 'linear-gradient(145deg, rgba(6, 78, 59, 0.6), rgba(2, 44, 34, 0.4))',
                '--gradient-button': 'linear-gradient(135deg, #4ade80, #22c55e)', '--gradient-button-red': 'linear-gradient(135deg, #ef4444, #dc2626)',
                '--glow-primary': '74, 222, 128', '--glow-accent': '34, 197, 94', '--btn-gold-text': '#022c22'
            },
            sakura: {
                '--red-50': '#fff1f2', '--red-100': '#ffe4e6', '--red-200': '#fecdd3', '--red-300': '#fda4af', '--red-400': '#fb7185', '--red-500': '#f43f5e', '--red-600': '#e11d48', '--red-700': '#be123c', '--red-800': '#9f1239', '--red-900': '#881337',
                '--gold-50': '#fdf2f8', '--gold-100': '#fce7f3', '--gold-200': '#fbcfe8', '--gold-300': '#f9a8d4', '--gold-400': '#f472b6', '--gold-500': '#ec4899', '--gold-600': '#db2777', '--gold-700': '#be185d',
                '--bg-primary': '#2e0b16', '--bg-card': 'rgba(131, 24, 67, 0.3)', '--bg-glass': 'rgba(255, 228, 230, 0.05)', '--bg-glass-strong': 'rgba(255, 228, 230, 0.1)',
                '--text-primary': '#fff1f2', '--text-secondary': '#fda4af', '--text-muted': 'rgba(255, 241, 242, 0.6)',
                '--border-glow': 'rgba(251, 113, 133, 0.4)', '--shadow-gold': '0 0 30px rgba(251, 113, 133, 0.2)', '--shadow-red': '0 0 30px rgba(225, 29, 72, 0.3)',
                '--gradient-bg': 'radial-gradient(ellipse at top, #831843 0%, #500724 50%, #2e0b16 100%)',
                '--gradient-red': 'linear-gradient(135deg, #be123c, #9f1239)', '--gradient-gold': 'linear-gradient(135deg, #fb7185, #f43f5e, #e11d48)',
                '--gradient-card': 'linear-gradient(145deg, rgba(159, 18, 57, 0.4), rgba(131, 24, 67, 0.2))',
                '--gradient-button': 'linear-gradient(135deg, #fb7185, #f43f5e)', '--gradient-button-red': 'linear-gradient(135deg, #be123c, #9f1239)',
                '--glow-primary': '251, 113, 133', '--glow-accent': '244, 63, 94', '--btn-gold-text': '#2e0b16'
            },
            royal: {
                '--red-50': '#faf5ff', '--red-100': '#f3e8ff', '--red-200': '#e9d5ff', '--red-300': '#d8b4fe', '--red-400': '#c084fc', '--red-500': '#a855f7', '--red-600': '#9333ea', '--red-700': '#7e22ce', '--red-800': '#6b21a8', '--red-900': '#581c87',
                '--gold-50': '#fffbeb', '--gold-100': '#fef3c7', '--gold-200': '#fde68a', '--gold-300': '#fcd34d', '--gold-400': '#fbbf24', '--gold-500': '#f59e0b', '--gold-600': '#d97706', '--gold-700': '#b45309',
                '--bg-primary': '#190a2e', '--bg-card': 'rgba(88, 28, 135, 0.35)', '--bg-glass': 'rgba(233, 213, 255, 0.05)', '--bg-glass-strong': 'rgba(233, 213, 255, 0.1)',
                '--text-primary': '#faf5ff', '--text-secondary': '#fcd34d', '--text-muted': 'rgba(250, 245, 255, 0.6)',
                '--border-glow': 'rgba(251, 191, 36, 0.4)', '--shadow-gold': '0 0 35px rgba(251, 191, 36, 0.25)', '--shadow-red': '0 0 35px rgba(147, 51, 234, 0.3)',
                '--gradient-bg': 'radial-gradient(ellipse at top, #4c1d95 0%, #2e1065 50%, #170a2b 100%)',
                '--gradient-red': 'linear-gradient(135deg, #7e22ce, #6b21a8)', '--gradient-gold': 'linear-gradient(135deg, #fbbf24, #f59e0b, #d97706)',
                '--gradient-card': 'linear-gradient(145deg, rgba(107, 33, 168, 0.4), rgba(88, 28, 135, 0.2))',
                '--gradient-button': 'linear-gradient(135deg, #fbbf24, #f59e0b)', '--gradient-button-red': 'linear-gradient(135deg, #9333ea, #7e22ce)',
                '--glow-primary': '251, 191, 36', '--glow-accent': '147, 51, 234', '--btn-gold-text': '#190a2e'
            },
            midnight: {
                '--red-50': '#f0f9ff', '--red-100': '#e0f2fe', '--red-200': '#bae6fd', '--red-300': '#7dd3fc', '--red-400': '#38bdf8', '--red-500': '#0ea5e9', '--red-600': '#0284c7', '--red-700': '#0369a1', '--red-800': '#075985', '--red-900': '#0c4a6e',
                '--gold-50': '#f0f9ff', '--gold-100': '#e0f2fe', '--gold-200': '#bae6fd', '--gold-300': '#7dd3fc', '--gold-400': '#38bdf8', '--gold-500': '#0ea5e9', '--gold-600': '#0284c7', '--gold-700': '#0369a1',
                '--bg-primary': '#020617', '--bg-card': 'rgba(15, 23, 42, 0.6)', '--bg-glass': 'rgba(224, 242, 254, 0.05)', '--bg-glass-strong': 'rgba(224, 242, 254, 0.1)',
                '--text-primary': '#f0f9ff', '--text-secondary': '#38bdf8', '--text-muted': 'rgba(240, 249, 255, 0.5)',
                '--border-glow': 'rgba(56, 189, 248, 0.3)', '--shadow-gold': '0 0 40px rgba(14, 165, 233, 0.2)', '--shadow-red': '0 0 40px rgba(56, 189, 248, 0.15)',
                '--gradient-bg': 'radial-gradient(ellipse at top, #0f172a 0%, #020617 70%, #000000 100%)',
                '--gradient-red': 'linear-gradient(135deg, #0369a1, #075985)', '--gradient-gold': 'linear-gradient(135deg, #38bdf8, #0ea5e9, #0284c7)',
                '--gradient-card': 'linear-gradient(145deg, rgba(30, 41, 59, 0.7), rgba(15, 23, 42, 0.5))',
                '--gradient-button': 'linear-gradient(135deg, #38bdf8, #0ea5e9)', '--gradient-button-red': 'linear-gradient(135deg, #ef4444, #dc2626)',
                '--glow-primary': '56, 189, 248', '--glow-accent': '14, 165, 233', '--btn-gold-text': '#020617'
            }
        };
        const t = themes[name] || themes.classic;
        Object.entries(t).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
        // Also set body background
        document.body.style.background = t['--gradient-bg'];
        localStorage.setItem('lixi-theme', name);
        Sound.play('click');
    },
    _startMarquee(textEl, container) {
        if (!textEl || !container) return;
        clearTimeout(textEl._mqTimer);
        textEl.style.transition = 'none';
        textEl.style.transform = 'translateX(0)';
        const overflow = textEl.scrollWidth - container.clientWidth;
        if (overflow <= 4) return;
        const dur = Math.max(1.2, overflow * 0.033);
        textEl._mqTimer = setTimeout(() => {
            textEl.style.transition = `transform ${dur}s linear`;
            textEl.style.transform = `translateX(-${overflow}px)`;
        }, 300);
    },
    _stopMarquee(textEl) {
        if (!textEl) return;
        clearTimeout(textEl._mqTimer);
        textEl.style.transition = 'transform 0.25s ease';
        textEl.style.transform = 'translateX(0)';
    },
    changeMusic(src) {
        const audio = document.getElementById('bgMusic');
        if (!audio) return;
        const TRACKS = {
            'music1.mp3': 'Một năm mới bình an - Sơn Tùng MTP',
            'music2.mp3': 'Như hoa mùa xuân - Hồ Ngọc Hà, Thuỷ Tiên, Minh Hằng',
            'music3.mp3': 'Ngày xuân long phượng xum vầy - Bích Phương'
        };
        const playing = !audio.paused;
        audio.src = src;
        if (playing) audio.play().catch(() => { });
        localStorage.setItem('lixi-music', src);
        const textEl = document.getElementById('music-picker-text');
        if (textEl) { textEl.style.transform = 'translateX(0)'; textEl.textContent = TRACKS[src] || src; }
        document.querySelectorAll('.music-option').forEach(o => o.classList.toggle('selected', o.dataset.src === src));
        Sound.play('click');
    },
    restorePreferences() {
        const theme = localStorage.getItem('lixi-theme');
        if (theme && theme !== 'classic') {
            this.applyTheme(theme);
            const sel = document.getElementById('theme-selector');
            if (sel) sel.value = theme;
        }
        const music = localStorage.getItem('lixi-music');
        // Migrate old key 'music.mp3' -> 'music1.mp3' (persist the migration)
        if (music === 'music.mp3') localStorage.setItem('lixi-music', 'music1.mp3');
        const src = (music && music !== 'music.mp3') ? music : null;
        if (src && src !== 'music1.mp3') {
            const audio = document.getElementById('bgMusic');
            if (audio) audio.src = src;
            const TRACKS = {
                'music1.mp3': 'Một năm mới bình an - Sơn Tùng MTP',
                'music2.mp3': 'Như hoa mùa xuân - Hồ Ngọc Hà, Thuỷ Tiên, Minh Hằng',
                'music3.mp3': 'Ngày xuân long phượng xum vầy - Bích Phương'
            };
            const textEl = document.getElementById('music-picker-text');
            if (textEl) textEl.textContent = TRACKS[src] || src;
            document.querySelectorAll('.music-option').forEach(o => o.classList.toggle('selected', o.dataset.src === src));
        }
    },

    // ==================== STATE ====================
    async restoreState(state) {
        try {
            if (state.roomCode) { const r = await Storage.getRoom(state.roomCode); if (!r) { State.clear(); this.showScreen('screen-home', true); return; } this.currentRoom = r; }
            if (state.playerName) this.currentPlayer = state.playerName;
            // Tải lại trang khi hiệu ứng chưa xong mà đã hết lượt: kết quả đã lưu, cho xem luôn
            const played = String(state.screen).startsWith('screen-game-') && this.currentRoom && this.currentPlayer && Storage.turnsLeft(this.currentRoom, this.me()) <= 0;
            if (played) this.restoreResult();
            else if (state.screen === 'screen-host-dashboard' && this.currentRoom) this.showDashboard();
            else if (state.screen === 'screen-game-wheel' && this.currentRoom && this.currentPlayer) this.startWheelGame();
            else if (state.screen === 'screen-game-envelope' && this.currentRoom && this.currentPlayer) this.startEnvelopeGame();
            else if (state.screen === 'screen-result') this.restoreResult();
            else if (state.screen === 'screen-game-scratch' && this.currentRoom && this.currentPlayer) this.startScratchGame();
            else this.showScreen(state.screen, true);
        } catch (e) { State.clear(); this.showScreen('screen-home', true); }
    },
    // Tải lại trang ở màn kết quả: dựng lại từ lượt gần nhất của người chơi
    restoreResult() {
        const r = this.currentRoom, last = r && this.currentPlayer && Storage.playsOf(r, this.me()).pop();
        if (!last) { State.clear(); this.showScreen('screen-home', true); return; }
        const extra = !last.value && Prize.isExtraTurn(last.prizeName);
        this.showResult({ name: last.prizeName, value: extra ? -1 : (last.value || 0) }, r, { still: true });
    },
    persistState(s) { State.save({ screen: s, roomCode: this.currentRoom ? this.currentRoom.code : null, playerName: this.currentPlayer }); },

    // ==================== UI ====================
    createBgParticles() { const c = document.getElementById('bgParticles'), cols = ['#fbbf2440', '#e0313140', '#ffd70030', '#ff4d4d30']; for (let i = 0; i < 20; i++) { const p = document.createElement('div'); p.className = 'particle'; const s = Math.random() * 6 + 2; p.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + Math.random() * 100 + '%;background:' + cols[Math.floor(Math.random() * cols.length)] + ';animation-duration:' + (8 + Math.random() * 12) + 's;animation-delay:' + Math.random() * 10 + 's;'; c.appendChild(p); } },
    createWheelSparkles() { const c = document.getElementById('wheel-sparkles'); if (!c) return; for (let i = 0; i < 12; i++) { const s = document.createElement('div'); s.className = 'wheel-sparkle'; const a = (i / 12) * 360, d = 48 + Math.random() * 5; s.style.cssText = 'top:' + (50 + d * Math.sin(a * Math.PI / 180)) + '%;left:' + (50 + d * Math.cos(a * Math.PI / 180)) + '%;animation-delay:' + (i / 12) * 2 + 's;'; c.appendChild(s); } },
    initMusic() { const m = document.getElementById('bgMusic'), b = document.getElementById('musicToggle'); let p = false; b.addEventListener('click', () => { Sound.init(); if (p) { m.pause(); b.textContent = '🔇'; b.classList.remove('playing'); } else { m.play().catch(() => { }); b.textContent = '🎵'; b.classList.add('playing'); } p = !p; }); },

    showScreen(id, skip) {
        if (!this.currentUser && !this._isGuest && id !== 'screen-auth') return;
        if (this.dashboardListener && id !== 'screen-host-dashboard') { Storage.offRoomChange(this.dashboardListener); this.dashboardListener = null; }
        if (this._bankInfoListener && id !== 'screen-host-dashboard') { Storage.offBankInfoChange(this._bankInfoListener); this._bankInfoListener = null; this._bankInfos = []; }
        if (id !== 'screen-result') Reveal.cancel();
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const t = document.getElementById(id); if (t) { t.classList.add('active'); t.style.animation = 'none'; t.offsetHeight; t.style.animation = ''; }
        if (!skip) this.persistState(id);
        if (id === 'screen-home') {
            if (this._isGuest) {
                this._isGuest = false; this.currentUser = null; this.currentRoom = null; this.currentPlayer = null; State.clear();
                this.showScreen('screen-auth', true); return;
            }
            this.currentRoom = null; this.currentPlayer = null; State.clear();
        }
        if (id === 'screen-history') this.renderHistoryScreen();
        if (id === 'screen-player-join') {
            if (this.currentUser) { const ni = document.getElementById('player-name'); if (!ni.value) ni.value = this.currentUser.displayName || ''; }
            // Restore last used guest name
            const ni = document.getElementById('player-name');
            if (ni && !ni.value) ni.value = localStorage.getItem('lixi-last-name') || '';
            if (this._deepLinkRoom) { document.getElementById('player-room-code').value = this._deepLinkRoom; this._deepLinkRoom = null; }
        }
        Sound.play('click');
    },
    showToast(msg, type) {
        const t = document.getElementById('toast');
        t.textContent = msg;
        t.className = 'toast show' + (type ? ' toast-' + type : '');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => t.classList.remove('show'), type === 'error' ? 4000 : 4500);
    },

    // ==================== MODE / PRIZE ====================
    selectMode(m) { this.selectedMode = m; document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('selected')); document.getElementById('mode-' + m).classList.add('selected'); Sound.play('click'); },
    renderPrizeList(prizes, containerId, dataArray) {
        containerId = containerId || 'prize-list';
        dataArray = dataArray || 'defaultPrizes';
        const c = document.getElementById(containerId); c.innerHTML = '';
        prizes.forEach((p, i) => {
            const item = document.createElement('div'); item.className = 'prize-item';
            const n = document.createElement('input'); n.className = 'input-field'; n.type = 'text'; n.value = p.name; n.placeholder = 'Tên giải'; n.addEventListener('change', () => { this[dataArray][i].name = n.value; });
            const w = document.createElement('input'); w.className = 'input-field'; w.type = 'number'; w.value = p.weight; w.min = '0.01'; w.max = '100'; w.step = 'any'; w.placeholder = '%'; w.addEventListener('change', () => { this[dataArray][i].weight = parseFloat(w.value) || 1; });
            const d = document.createElement('button'); d.className = 'btn btn-icon'; d.textContent = '✕'; d.title = 'Xoá'; d.addEventListener('click', () => { if (dataArray === 'settingsPrizes') this.removeSettingsPrize(i); else this.removePrize(i); });
            item.appendChild(n); item.appendChild(w); item.appendChild(d); c.appendChild(item);
        });
    },
    addPrize() { this.defaultPrizes.push({ name: 'Giải mới', weight: 10, value: 0 }); this.renderPrizeList(this.defaultPrizes); Sound.play('click'); },
    removePrize(i) { if (this.defaultPrizes.length <= 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; } this.defaultPrizes.splice(i, 1); this.renderPrizeList(this.defaultPrizes); Sound.play('click'); },
    equalPrizes() { const n = this.defaultPrizes.length; const w = parseFloat((100 / n).toFixed(2)); this.defaultPrizes.forEach(p => { p.weight = w; }); this.renderPrizeList(this.defaultPrizes); this.showToast('Đã chia đều: ' + w + '% mỗi giải'); Sound.play('click'); },

    // ==================== CREATE ROOM ====================
    async createRoom() {
        const name = document.getElementById('host-room-name').value.trim();
        if (!name) { this.showToast('Vui lòng nhập tên phòng', 'error'); Sound.play('error'); return; }
        const prizes = [];
        document.querySelectorAll('#prize-list .prize-item').forEach(item => { const inp = item.querySelectorAll('.input-field'); const pn = inp[0].value.trim(), pw = parseInt(inp[1].value) || 10; if (pn) prizes.push({ name: pn, weight: pw, value: Prize.valueOf(pn) }); });
        if (prizes.length < 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; }
        const mt = parseInt(document.getElementById('host-max-turns').value) || 1;
        const removePrizeOnWin = document.getElementById('host-remove-prize').checked;
        const greeting = (document.getElementById('host-greeting').value || '').trim();
        const timerHours = parseInt(document.getElementById('host-timer').value) || 0;
        const now = Date.now(), newCode = () => Math.floor(100000 + Math.random() * 900000).toString();
        let code = newCode();
        const room = { code, name, mode: this.selectedMode, prizes, maxTurns: mt, removePrizeOnWin, greeting, timerHours, isOpen: true, createdAt: new Date(now).toISOString(), expiresAt: this.expiryOf(now, timerHours), ownerId: this.currentUser.uid };
        this.showToast('Đang tạo phòng...');
        // Trùng mã với phòng đang có thì thử mã khác
        let created = false;
        for (let i = 0; i < 5 && !created; i++) { if (i) code = room.code = newCode(); created = !(await Storage.getRoom(code)) && await Storage.createRoom(code, room); }
        if (!created) { this.showToast('Không tạo được phòng, vui lòng thử lại', 'error'); Sound.play('error'); return; }
        await Storage.saveCreatedRoom(this.currentUser.uid, code, name);
        this.currentRoom = (await Storage.getRoom(code)) || Storage.composeRoom(room, null); Sound.play('win'); this.showToast('Tạo phòng thành công! 🎉', 'success'); this.showDashboard();
    },

    // ==================== DASHBOARD ====================
    showDashboard() {
        const r = this.currentRoom; if (!r) return;
        document.getElementById('dashboard-room-name').textContent = r.name;
        document.getElementById('dashboard-room-code').textContent = r.code;
        this._settingsDirty = false;
        // Separate listener for bankInfos — keeps QR images out of room data stream
        if (this._bankInfoListener) { Storage.offBankInfoChange(this._bankInfoListener); }
        this._bankInfos = []; this._bankInfoListener = r.code;
        Storage.onBankInfoChange(r.code, infos => { this._bankInfos = infos; this.renderBankInfos(this.currentRoom); });
        this.refreshDashboard(r); this.showScreen('screen-host-dashboard');
        this.dashboardListener = r.code; Storage.onRoomChange(r.code, d => { this.currentRoom = d; this.refreshDashboard(d); this.tendRoom(d); });
    },
    // Việc nền của chủ phòng: bốc thêm giải khi sắp hết, và ghi nốt kết quả của người chơi bị rớt mạng giữa chừng
    async tendRoom(r) {
        if (!this.currentUser || r.ownerId !== this.currentUser.uid) return;
        clearTimeout(this._tendTimer);
        if (r.pending.length) this._tendTimer = setTimeout(async () => {
            for (const p of r.pending) { try { await Storage.finishPlay(r.code, p.slot); } catch (e) { /* người chơi đã tự hoàn tất */ } }
        }, 15000);
        if (this._tending) return;
        this._tending = true;
        try { await Storage.ensureDeck(r.code); } finally { this._tending = false; }
    },
    refreshDashboard(r) {
        const pl = r.players || [], h = r.history || [];
        // Host notification: new player joined
        if (this._lastPlayerCount > 0 && pl.length > this._lastPlayerCount) {
            const newest = pl[pl.length - 1];
            this.showToast('\ud83d\udc64 ' + (newest.name || 'Ai đó') + ' vừa tham gia!');
            Sound.play('click');
        }
        this._lastPlayerCount = pl.length;
        // Host notification: big win
        if (h.length > 0) {
            const last = h[h.length - 1];
            if (this._lastHistoryLen && h.length > this._lastHistoryLen && (last.value || 0) >= 100000) {
                this.showToast('\ud83c\udf86 ' + this.esc(last.playerName) + ' trúng JACKPOT: ' + this.esc(last.prizeName) + '!');
                Sound.play('bigwin');
            }
        }
        this._lastHistoryLen = h.length;
        // Check expiry
        if (this.isRoomExpired(r) && r.isOpen) {
            r.isOpen = false; Storage.updateRoom(r.code, { isOpen: false });
            this.showToast('\u23f0 Phòng đã hết hạn và tự động khóa!');
        }
        document.getElementById('stat-players').textContent = pl.length;
        document.getElementById('stat-played').textContent = h.length;
        document.getElementById('stat-total').textContent = this.formatMoney(h.reduce((s, x) => s + (x.value > 0 ? x.value : 0), 0));
        const ptb = document.getElementById('players-tbody'), pe = document.getElementById('players-empty');
        if (!pl.length) { ptb.innerHTML = ''; pe.style.display = 'block'; }
        else { pe.style.display = 'none'; ptb.innerHTML = pl.map((p, i) => { const ta = Storage.turnsAllowed(r, p), tl = Storage.turnsLeft(r, p); return '<tr><td>' + (i + 1) + '</td><td>' + this.esc(p.name) + '</td><td>' + tl + '/' + ta + '</td><td>' + (tl > 0 ? '<span class="badge badge-green">Chưa hết</span>' : '<span class="badge badge-red">Hết lượt</span>') + '</td></tr>'; }).join(''); }
        const htb = document.getElementById('history-tbody'), he = document.getElementById('history-empty');
        if (!h.length) { htb.innerHTML = ''; he.style.display = 'block'; }
        else {
            he.style.display = 'none';
            // Merge old in-room bankInfos (backward compat) + new separate-path bankInfos
            const bankMap = {};
            Object.values(r.bankInfos || {}).forEach(b => { bankMap[b.playerName] = b; });
            (this._bankInfos || []).forEach(b => { bankMap[b.playerName] = b; });
            htb.innerHTML = h.slice().reverse().map(x => {
                const t = new Date(x.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                const b = bankMap[x.playerName];
                let payInfo = '<span class="text-muted" style="font-size:0.7rem">N/A</span>';
                if (b) {
                    payInfo = `<button class="view-qr-btn" onclick="App.showPaymentDetail('${this.esc(x.playerName)}')">💳 Xem</button>`;
                }
                return `<tr>
                    <td>${this.esc(x.playerName)}</td>
                    <td><span class="badge ${x.value > 100000 ? 'badge-gold' : 'badge-green'}">${this.esc(x.prizeName)}</span></td>
                    <td>${payInfo}</td>
                    <td style="font-size:0.75rem">${t}</td>
                </tr>`;
            }).join('');
        }
        this.updateRoomStatusUI(r);
        this.populateSettings(r);
        this.renderLeaderboard(r);
        this.renderBankInfos(r);
    },
    updateRoomStatusUI(r) {
        const s = document.getElementById('room-status'), t = document.getElementById('room-status-text'), b = document.getElementById('btn-toggle-room');
        if (r.isOpen) { s.className = 'room-status open'; t.textContent = 'Đang mở'; b.textContent = '🔒 Khoá phòng'; }
        else { s.className = 'room-status closed'; t.textContent = 'Đã khoá'; b.textContent = '🔓 Mở phòng'; }
    },
    switchTab(tabId, btn) {
        const card = btn.closest('.glass-card');
        card.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        card.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active'); document.getElementById(tabId).classList.add('active'); Sound.play('click');
    },
    async toggleRoom() { if (!this.currentRoom) return; const isOpen = !this.currentRoom.isOpen; if (!await Storage.updateRoom(this.currentRoom.code, { isOpen })) { this.showToast('Không lưu được, vui lòng thử lại', 'error'); return; } this.currentRoom.isOpen = isOpen; this.updateRoomStatusUI(this.currentRoom); this.showToast(isOpen ? 'Phòng đã mở' : 'Phòng đã khoá'); Sound.play('click'); },
    async resetRoom() { if (!this.currentRoom || !confirm('Reset phòng?')) return; const ok = await Storage.resetRoom(this.currentRoom.code); this.showToast(ok ? 'Đã reset phòng' : 'Không reset được, vui lòng thử lại', ok ? undefined : 'error'); Sound.play('click'); },
    async deleteRoom() { if (!this.currentRoom || !confirm('Xoá phòng vĩnh viễn?')) return; Storage.offRoomChange(this.currentRoom.code); this.dashboardListener = null; await Storage.deleteRoom(this.currentRoom.code); this.currentRoom = null; State.clear(); this.showScreen('screen-home'); this.showToast('Đã xoá phòng'); },
    copyRoomCode() { if (!this.currentRoom) return; navigator.clipboard.writeText(this.currentRoom.code).then(() => this.showToast('Đã sao chép: ' + this.currentRoom.code)).catch(() => this.showToast('Mã: ' + this.currentRoom.code)); Sound.play('click'); },
    getRoomURL() { const base = window.location.origin + window.location.pathname; return base + '?room=' + this.currentRoom.code; },
    showQRCode() {
        if (!this.currentRoom) return;
        const container = document.getElementById('qr-code'); container.innerHTML = '';
        if (typeof QRCode !== 'undefined') {
            new QRCode(container, { text: this.getRoomURL(), width: 220, height: 220, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
        } else { container.innerHTML = '<p class="text-muted">Không thể tạo QR. Mã phòng: ' + this.currentRoom.code + '</p>'; }
        document.getElementById('qr-modal').classList.add('active'); Sound.play('click');
    },
    async shareRoom() {
        if (!this.currentRoom) return;
        const url = this.getRoomURL();
        const text = '\ud83e\udde7 Tham gia phòng Lì Xì "' + this.currentRoom.name + '"! Mã: ' + this.currentRoom.code;
        if (navigator.share) { try { await navigator.share({ title: 'Lì Xì May Mắn', text, url }); } catch (e) { } }
        else { navigator.clipboard.writeText(text + '\n' + url).then(() => this.showToast('Đã sao chép link!')).catch(() => { }); }
        Sound.play('click');
    },
    renderLeaderboard(r) {
        const h = r.history || [], ll = document.getElementById('leaderboard-list'), le = document.getElementById('leaderboard-empty');
        if (!h.length) { ll.innerHTML = ''; le.style.display = 'block'; return; }
        le.style.display = 'none';
        const map = {}; h.forEach(x => { const k = x.uid || x.playerName; if (!map[k]) map[k] = { name: x.playerName, total: 0, count: 0 }; map[k].total += (x.value > 0 ? x.value : 0); map[k].count++; });
        const sorted = Object.values(map).sort((a, b) => b.total - a.total);
        const medals = ['\ud83e\udd47', '\ud83e\udd48', '\ud83e\udd49'];
        ll.innerHTML = sorted.map((d, i) => '<div class="leaderboard-item' + (i < 3 ? ' top-' + (i + 1) : '') + '"><span class="lb-rank">' + (medals[i] || (i + 1)) + '</span><span class="lb-name">' + this.esc(d.name) + '</span><span class="lb-value">' + this.formatMoney(d.total) + ' (' + d.count + ' lượt)</span></div>').join('');
    },
    renderBankInfos(r) {
        const viewer = document.getElementById('bank-info-viewer');
        if (!viewer) return;
        // Merge new separate-path infos with old in-room infos for backward compat
        const newInfos = this._bankInfos || [];
        const oldRoomInfos = Object.values(r ? (r.bankInfos || {}) : {});
        const seen = new Set(newInfos.map(i => i.playerName));
        const infos = [...newInfos, ...oldRoomInfos.filter(i => !seen.has(i.playerName))];
        const history = r ? (r.history || []) : [];
        // Winners = unique players who won a monetary prize (value > 0)
        const winners = [...new Set(
            history.filter(h => (h.value || 0) > 0).map(h => h.playerName)
        )];

        if (!winners.length && !infos.length) {
            viewer.innerHTML = '<div class="payment-empty"><div class="empty-icon">💳</div><p>Chưa có lượt trúng thưởng nào</p></div>';
            return;
        }

        // Badge count on tab button
        const pending = winners.filter(p => !infos.find(b => b.playerName === p)).length;
        const tabBtn = document.getElementById('dtab-btn-payment');
        if (tabBtn) tabBtn.innerHTML = '💳 Thanh toán' + (pending > 0 ? ' <span class="payment-badge">' + pending + '</span>' : '');

        const submitted = winners.length - pending;
        const summaryHtml = `
            <div class="payment-summary">
                <div class="payment-stat ps-green">
                    <span class="ps-num">${submitted}</span>
                    <span class="ps-label">Đã gửi TT</span>
                </div>
                <div class="payment-stat ps-orange">
                    <span class="ps-num">${pending}</span>
                    <span class="ps-label">Chưa gửi</span>
                </div>
                <div class="payment-stat ps-blue">
                    <span class="ps-num">${winners.length}</span>
                    <span class="ps-label">Tổng người trúng</span>
                </div>
            </div>`;

        const cardsHtml = winners.map(playerName => {
            const info = infos.find(b => b.playerName === playerName);
            const playerPrizes = history.filter(h => h.playerName === playerName && (h.value || 0) > 0);
            const totalValue = playerPrizes.reduce((s, h) => s + (h.value || 0), 0);
            const prizeNames = playerPrizes.map(h => this.esc(h.prizeName)).join(', ');

            if (!info) {
                // Winner hasn't submitted payment info yet
                return `<div class="payment-card payment-card-pending">
                    <div class="payment-card-header">
                        <div class="payment-card-name">📳 ${this.esc(playerName)}</div>
                        <span class="payment-status-badge badge-pending">⏳ Chưa gửi</span>
                    </div>
                    <div class="payment-card-prizes">
                        <span class="prize-tag">🏆 ${prizeNames}</span>
                        <span class="prize-value">${this.formatMoney(totalValue)}</span>
                    </div>
                    <div class="payment-card-note">⚠️ Người chơi chưa gửi thông tin nhận thưởng</div>
                </div>`;
            }

            // Winner has submitted
            const time = new Date(info.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
            return `<div class="payment-card payment-card-done">
                <div class="payment-card-header">
                    <div class="payment-card-name">✅ ${this.esc(playerName)}</div>
                    <span class="payment-status-badge badge-done">✓ Đã gửi</span>
                </div>
                <div class="payment-card-prizes">
                    <span class="prize-tag">🏆 ${prizeNames}</span>
                    <span class="prize-value">${this.formatMoney(totalValue)}</span>
                </div>
                <div class="payment-card-body">
                    <div class="payment-row">
                        <span class="payment-label">🏦 Ngân hàng</span>
                        <span class="payment-value">${this.esc(info.bankName || '—')}</span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">💳 Số TK</span>
                        <span class="payment-value">
                            <strong>${this.esc(info.bankAccount || '—')}</strong>
                            ${info.bankAccount ? `<button class="copy-btn" onclick="App.copyText('${this.esc(info.bankAccount)}')" title="Sao chép">📋</button>` : ''}
                        </span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">👤 Chủ TK</span>
                        <span class="payment-value">${this.esc(info.bankHolder || '—')}</span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">🕒 Gửi lúc</span>
                        <span class="payment-value" style="font-size:0.78rem;opacity:0.7">${time}</span>
                    </div>
                    ${info.qrImage ? `<div class="payment-qr-wrap">
                        <img src="${info.qrImage}" class="payment-qr-img" alt="QR" onclick="App.showFullQR('${info.qrImage}')" title="Bấm để xem to">
                        <div class="payment-qr-label">📃 Mã QR chuyển khoản (bấm để xem to)</div>
                    </div>` : '<div class="payment-no-qr">📷 Chưa có ảnh QR</div>'}
                </div>
            </div>`;
        }).join('');

        // Also show people who submitted but aren't in our winner list (edge case)
        const extraInfos = infos.filter(b => !winners.includes(b.playerName));
        const extraHtml = extraInfos.length ? '<div class="payment-extra-header">📎 Thông tin khác</div>' +
            extraInfos.map(b => {
                const time = new Date(b.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
                return `<div class="payment-card payment-card-done">
                    <div class="payment-card-header">
                        <div class="payment-card-name">${this.esc(b.playerName)}</div>
                        <span class="payment-status-badge badge-done">✓ Đã gửi</span>
                    </div>
                    <div class="payment-card-body">
                        <div class="payment-row"><span class="payment-label">🏦 NH</span><span class="payment-value">${this.esc(b.bankName || '—')}</span></div>
                        <div class="payment-row"><span class="payment-label">💳 STK</span><span class="payment-value"><strong>${this.esc(b.bankAccount || '—')}</strong>${b.bankAccount ? `<button class="copy-btn" onclick="App.copyText('${this.esc(b.bankAccount)}')">📋</button>` : ''}</span></div>
                        <div class="payment-row"><span class="payment-label">👤 Chủ TK</span><span class="payment-value">${this.esc(b.bankHolder || '—')}</span></div>
                        ${b.qrImage ? `<div class="payment-qr-wrap"><img src="${b.qrImage}" class="payment-qr-img" onclick="App.showFullQR('${b.qrImage}')"></div>` : ''}
                    </div>
                </div>`;
            }).join('') : '';

        viewer.innerHTML = summaryHtml + cardsHtml + extraHtml;
    },
    copyText(text) {
        navigator.clipboard.writeText(text)
            .then(() => this.showToast('Đã sao chép: ' + text))
            .catch(() => this.showToast(text));
        Sound.play('click');
    },
    exportCSV() {
        if (!this.currentRoom || !this.currentRoom.history || !this.currentRoom.history.length) { this.showToast('Không có dữ liệu'); return; }
        const rows = [['Tên', 'Giải thưởng', 'Giá trị', 'Thời gian']];
        this.currentRoom.history.forEach(h => rows.push([h.playerName, h.prizeName, h.value || 0, h.time]));
        const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'lixi_' + this.currentRoom.code + '.csv'; a.click();
        this.showToast('\u0110\u00e3 xuất CSV!'); Sound.play('click');
    },
    async renderPersonalStats() {
        if (!this.currentUser) return;
        const hist = await Storage.getUserHistory(this.currentUser.uid);
        const joined = Storage.ensureArray(hist.joined);
        let totalWins = 0, totalValue = 0, bestPrize = null, bestValue = 0;
        joined.forEach(rj => { const w = (rj.wins || []).filter(x => !Prize.isNoWin(x.prizeName, x.value)); totalWins += w.length; w.forEach(win => { const v = win.value || 0; totalValue += v; if (v > bestValue) { bestValue = v; bestPrize = win.prizeName; } }); });
        document.getElementById('ps-rooms').textContent = joined.length;
        document.getElementById('ps-wins').textContent = totalWins;
        document.getElementById('ps-total').textContent = this.formatMoney(totalValue);
        document.getElementById('ps-best').textContent = bestPrize ? bestPrize + ' (' + this.formatMoney(bestValue) + ')' : 'Chưa có dữ liệu';
    },

    // ==================== SETTINGS ====================
    populateSettings(r) {
        if (!r || this._settingsDirty) return; // skip if host is actively editing
        const nameInput = document.getElementById('settings-room-name');
        const turnsInput = document.getElementById('settings-max-turns');
        if (nameInput) nameInput.value = r.name || '';
        if (turnsInput) turnsInput.value = r.maxTurns || 1;
        const rpToggle = document.getElementById('settings-remove-prize');
        if (rpToggle) rpToggle.checked = !!r.removePrizeOnWin;
        const greetInput = document.getElementById('settings-greeting');
        if (greetInput) greetInput.value = r.greeting || '';
        const timerInput = document.getElementById('settings-timer');
        if (timerInput) timerInput.value = r.timerHours || 0;
        document.querySelectorAll('#tab-settings .mode-card').forEach(c => c.classList.remove('selected'));
        const modeEl = document.getElementById('settings-mode-' + (r.mode || 'wheel'));
        if (modeEl) modeEl.classList.add('selected');
        // Mốc để biết giải nào có người trúng trong lúc chủ phòng đang sửa
        this._settingsBase = { prizes: r.prizes || [], removePrizeOnWin: !!r.removePrizeOnWin, slots: new Set((r.history || []).filter(h => h.slot !== undefined).map(h => h.slot)) };
        this.settingsPrizes = (r.prizes || []).map(p => ({ name: p.name, weight: p.weight, value: p.value || 0 }));
        this.renderPrizeList(this.settingsPrizes, 'settings-prize-list', 'settingsPrizes');
    },
    selectSettingsMode(m) {
        document.querySelectorAll('#tab-settings .mode-card').forEach(c => c.classList.remove('selected'));
        const el = document.getElementById('settings-mode-' + m);
        if (el) el.classList.add('selected');
        this._settingsDirty = true;
        Sound.play('click');
    },
    addSettingsPrize() { this._settingsDirty = true; this.settingsPrizes.push({ name: 'Giải mới', weight: 10, value: 0 }); this.renderPrizeList(this.settingsPrizes, 'settings-prize-list', 'settingsPrizes'); Sound.play('click'); },
    removeSettingsPrize(i) { if (this.settingsPrizes.length <= 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; } this._settingsDirty = true; this.settingsPrizes.splice(i, 1); this.renderPrizeList(this.settingsPrizes, 'settings-prize-list', 'settingsPrizes'); Sound.play('click'); },
    equalSettingsPrizes() { const n = this.settingsPrizes.length; const w = parseFloat((100 / n).toFixed(2)); this.settingsPrizes.forEach(p => { p.weight = w; }); this._settingsDirty = true; this.renderPrizeList(this.settingsPrizes, 'settings-prize-list', 'settingsPrizes'); this.showToast('Đã chia đều: ' + w + '% mỗi giải'); Sound.play('click'); },
    async saveSettings() {
        if (!this.currentRoom) return;
        const name = document.getElementById('settings-room-name').value.trim();
        if (!name) { this.showToast('Vui lòng nhập tên phòng', 'error'); Sound.play('error'); return; }
        // Read prizes from settings prize list
        const prizes = [];
        document.querySelectorAll('#settings-prize-list .prize-item').forEach(item => {
            const inp = item.querySelectorAll('.input-field');
            const pn = inp[0].value.trim(), pw = parseFloat(inp[1].value) || 10;
            if (pn) prizes.push({ name: pn, weight: pw, value: Prize.valueOf(pn) });
        });
        if (prizes.length < 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; }
        const mt = parseInt(document.getElementById('settings-max-turns').value) || 1;
        // Determine selected mode
        const modeEl = document.querySelector('#tab-settings .mode-card.selected');
        const mode = modeEl && modeEl.id === 'settings-mode-envelope' ? 'envelope' : modeEl && modeEl.id === 'settings-mode-scratch' ? 'scratch' : 'wheel';
        const code = this.currentRoom.code, timerHours = parseInt(document.getElementById('settings-timer').value) || 0;
        const fields = {
            name, mode, maxTurns: mt, timerHours,
            removePrizeOnWin: document.getElementById('settings-remove-prize').checked,
            greeting: (document.getElementById('settings-greeting').value || '').trim(),
            expiresAt: this.expiryOf(this.currentRoom.createdAt, timerHours)
        };
        const base = this._settingsBase || { prizes: [], removePrizeOnWin: null, slots: new Set() };
        const key = list => JSON.stringify(list.map(p => [p.name, p.weight, p.value || 0]));
        const samePrizes = key(prizes) === key(base.prizes) && fields.removePrizeOnWin === base.removePrizeOnWin;
        const saved = samePrizes ? await Storage.updateRoom(code, fields) : await Storage.savePrizes(code, fields, prizes, base.slots);
        if (!saved) { this.showToast('Không lưu được, vui lòng thử lại', 'error'); Sound.play('error'); return; }
        this._settingsDirty = false;
        document.getElementById('dashboard-room-name').textContent = name;
        this.showToast('Đã lưu thay đổi thành công! ✅');
        Sound.play('win');
    },

    // ==================== PLAYER ====================
    async joinRoom() {
        let name = document.getElementById('player-name').value.trim().slice(0, 20);
        const code = document.getElementById('player-room-code').value.replace(/\D/g, '').trim();
        if (!name) { this.showToast('Vui lòng nhập tên', 'error'); Sound.play('error'); return; }
        if (!this.currentUser) { this.showToast('Vui lòng đăng nhập hoặc chọn Chơi ẩn danh để chơi', 'error'); Sound.play('error'); return; }
        if (!code || code.length !== 6) { this.showToast('Mã phòng phải có 6 số', 'error'); Sound.play('error'); return; }
        const btn = document.getElementById('btn-join-room');
        if (btn) { btn.disabled = true; btn.textContent = '⏳ Đang tìm...'; }
        this.showToast('Đang tìm phòng...');
        try {
            const r = await Storage.getRoom(code);
            if (!r) { this.showToast('Không tìm thấy phòng! Kiểm tra lại mã', 'error'); Sound.play('error'); return; }
            if (!r.isOpen) { this.showToast('Phòng đã khoá', 'error'); Sound.play('error'); return; }
            if (this.isRoomExpired(r)) { this.showToast('Phòng đã hết hạn!', 'error'); Sound.play('error'); return; }
            // Lượt chơi gắn với tài khoản, không gắn với tên: đổi tên không có thêm lượt
            const uid = this.currentUser.uid, me = r.players.find(p => p.uid === uid);
            if (me && me.name !== name) { name = me.name; this.showToast('Bạn đã tham gia phòng này với tên ' + name); }
            if (!me && r.players.some(p => p.name.toLowerCase() === name.toLowerCase())) { this.showToast('Tên này đã có người dùng trong phòng, hãy chọn tên khác', 'error'); Sound.play('error'); return; }
            if (!r.joinedUids.has(uid) && !(await Storage.addPlayer(code, uid, name))) {
                this.showToast('Không vào được phòng, vui lòng thử lại', 'error'); Sound.play('error'); return;
            }
            r.joinedUids.add(uid); if (!me) r.players.push({ uid, name });
            if (Storage.turnsLeft(r, { uid, name }) <= 0) {
                const last = Storage.playsOf(r, { uid, name }).pop();
                this.showToast('Bạn đã hết lượt!' + (last ? ' Kết quả gần nhất: ' + last.prizeName : ''), 'error'); Sound.play('error'); return;
            }
            this.currentRoom = r; this.currentPlayer = name;
            localStorage.setItem('lixi-last-name', name);
            if (this.currentUser && !this.currentUser.isAnonymous) {
                await Storage.saveJoinedRoom(this.currentUser.uid, code, r.name, name);
            }
            if (r.mode === 'wheel') this.startWheelGame();
            else if (r.mode === 'scratch') this.startScratchGame();
            else this.startEnvelopeGame();
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = '🚪 Vào phòng'; }
        }
    },

    // ==================== GAMES ====================
    me() { return { uid: this.currentUser ? this.currentUser.uid : null, name: this.currentPlayer }; },
    // Dùng một lượt và lưu kết quả trước khi chạy hiệu ứng. Trả về null (kèm thông báo) nếu không chơi được.
    async claimPrize() {
        if (this._claiming || !this.currentRoom || !this.currentUser) return null;
        this._claiming = true;
        try {
            const me = this.me(), res = await Storage.playTurn(this.currentRoom.code, me);
            if (res.error) { this.showToast(res.error, 'error'); Sound.play('error'); return null; }
            Storage.saveWin(me.uid, res.room.code, res.room.name, me.name, res.prize.name, Math.max(0, res.prize.value));
            if (!this.currentRoom || this.currentRoom.code !== res.room.code) return null; // đã rời phòng, kết quả vẫn được lưu
            this.currentRoom = res.room;
            return res;
        } catch (e) {
            console.error('claimPrize error:', e);
            this.showToast('Lỗi kết nối, vui lòng thử lại. Lượt của bạn không bị mất', 'error'); Sound.play('error');
            return null;
        } finally { this._claiming = false; }
    },
    startWheelGame() {
        document.getElementById('wheel-player-name').textContent = this.currentPlayer;
        document.getElementById('wheel-turns-left').innerHTML = 'Bạn còn <strong>' + Storage.turnsLeft(this.currentRoom, this.me()) + '</strong> lượt';
        document.getElementById('spinBtn').disabled = false; document.getElementById('wheelCenterBtn').style.pointerEvents = 'auto';
        Wheel.init(this.currentRoom.prizes); this.showScreen('screen-game-wheel');
    },
    async spinWheel() {
        if (Wheel.spinning || this._claiming) return;
        const setBusy = busy => { document.getElementById('spinBtn').disabled = busy; document.getElementById('wheelCenterBtn').style.pointerEvents = busy ? 'none' : 'auto'; };
        setBusy(true);
        const won = await this.claimPrize();
        if (!won) { setBusy(false); return; }
        Wheel.spin(won.prize, () => this.handlePrizeWon(won.prize, won.room, { auto: true }));
    },
    startEnvelopeGame() {
        document.getElementById('envelope-player-name').textContent = this.currentPlayer;
        document.getElementById('envelope-turns-left').innerHTML = 'Bạn còn <strong>' + Storage.turnsLeft(this.currentRoom, this.me()) + '</strong> lượt';
        this.renderEnvelopes(); this.showScreen('screen-game-envelope');
    },
    renderEnvelopes() {
        const g = document.getElementById('envelope-grid'); g.innerHTML = '';
        for (let i = 0; i < 9; i++) {
            const e = document.createElement('div'); e.className = 'envelope'; e.id = 'envelope-' + i;
            e.setAttribute('role', 'button'); e.tabIndex = 0; e.setAttribute('aria-label', 'Bao lì xì số ' + (i + 1));
            e.innerHTML = Bao.html();
            e.addEventListener('click', () => this.openEnvelope(i));
            e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); this.openEnvelope(i); } });
            g.appendChild(e);
        }
    },
    async openEnvelope(idx) {
        const env = document.getElementById('envelope-' + idx); if (this._claiming || document.querySelector('.envelope.picked')) return;
        document.querySelectorAll('.envelope').forEach(e => e.classList.add(e === env ? 'picked' : 'disabled'));
        Sound.play('flip'); Motion.buzz(12);
        const won = await this.claimPrize();
        if (!won) { this.renderEnvelopes(); return; } // xếp lại bao để bốc lại
        this.handlePrizeWon(won.prize, won.room, { from: env });
        env.classList.remove('picked');
    },
    startScratchGame() {
        ScratchCard.reset();
        document.getElementById('scratch-player-name').textContent = this.currentPlayer;
        document.getElementById('scratch-turns-left').innerHTML = 'Bạn còn <strong>' + Storage.turnsLeft(this.currentRoom, this.me()) + '</strong> lượt';
        this.showScreen('screen-game-scratch');
        ScratchCard.init();
    },
    // Kết quả đã được lưu trong claimPrize, từ đây chỉ còn hiển thị
    handlePrizeWon(prize, r, opts) {
        if (!this.currentRoom || !this.currentPlayer) return; // đã rời phòng trong lúc chạy hiệu ứng
        this.showResult(prize, r, opts);
    },
    // Chỉ hiển thị. opts: from (bao vừa chọn), auto (tự mở), still (xem lại, không diễn hoạt cảnh)
    showResult(prize, r, opts = {}) {
        const $ = id => document.getElementById(id), name = this.currentPlayer;
        const tl = Storage.turnsLeft(r, this.me());
        const noPrizes = r.removePrizeOnWin && (!r.prizes || r.prizes.length === 0);
        const canPlay = tl > 0 && !noPrizes;
        const copy = {
            money: ['Lì xì về tay!', 'Chúc ' + name + ' năm mới rủng rỉnh, tiền vào như nước.'],
            big: ['Trúng lớn rồi!', name + ' ơi, đầu năm đỏ thế này là đỏ cả năm.'],
            luck: ['Chưa trúng rồi!', canPlay ? 'Lần này chưa có tiền, thử lại ngay nhé.' : 'Lần này chưa có tiền, nhưng may mắn thì có đủ.'],
            extra: ['Được chơi thêm!', 'Bạn có thêm 1 lượt. Dùng luôn cho nóng.'],
            gift: ['Quà về tay!', name + ' nhớ tìm chủ phòng để nhận quà nhé.']
        }[PrizeLook.kind(prize)];
        $('result-title').textContent = copy[0]; $('result-message').textContent = copy[1];
        const btn = $('btn-play-again');
        btn.style.display = canPlay ? 'inline-flex' : 'none'; btn.textContent = 'Chơi tiếp (còn ' + tl + ' lượt)';
        $('result-greeting-text').textContent = r.greeting || '';
        $('result-greeting').style.display = r.greeting ? 'block' : 'none';
        $('bank-info-section').style.display = (prize.value || 0) > 0 ? 'block' : 'none';
        this.updateBankHint();
        const from = opts.from ? opts.from.getBoundingClientRect() : null;
        this.showScreen('screen-result');
        Reveal.show(prize, {
            player: name, from, auto: opts.auto, still: opts.still,
            onOpen: () => { if (noPrizes && !opts.still) this.showToast('Phòng đã hết giải thưởng!'); }
        });
    },
    async playAgain() { const r = await Storage.getRoom(this.currentRoom.code); if (!r) { this.showToast('Phòng không còn tồn tại'); this.showScreen('screen-home'); return; } this.currentRoom = r; if (r.mode === 'wheel') this.startWheelGame(); else if (r.mode === 'scratch') this.startScratchGame(); else this.startEnvelopeGame(); },
    leaveGame() {
        if (Wheel.spinning) { this.showToast('Đợi vòng quay dừng đã nhé'); return; }
        ScratchCard.reset(); this.currentPlayer = null; this.currentRoom = null; State.clear(); this.showScreen('screen-home'); },
    updateBankHint() {
        const hint = document.getElementById('bank-info-hint');
        if (!hint) return;
        const bn = (document.getElementById('bank-name') || {}).value || '';
        const ba = (document.getElementById('bank-account') || {}).value || '';
        const bh = (document.getElementById('bank-holder') || {}).value || '';
        const hasQR = !!this._uploadedQR;
        const hasAllText = bn.trim() && ba.trim() && bh.trim();
        const opts = hint.querySelectorAll('.bank-hint-option');
        if (hasQR) {
            opts[0].classList.remove('done'); opts[1].classList.add('done');
        } else if (hasAllText) {
            opts[0].classList.add('done'); opts[1].classList.remove('done');
        } else {
            opts[0].classList.remove('done'); opts[1].classList.remove('done');
        }
    },
    async sendBankInfo() {
        if (!this.currentPlayer) return;
        const bn = document.getElementById('bank-name').value.trim();
        const ba = document.getElementById('bank-account').value.trim();
        const bh = document.getElementById('bank-holder').value.trim();
        const hasQR = !!this._uploadedQR;
        const hasAllText = bn && ba && bh;
        if (!hasQR && !hasAllText) {
            this.showToast('Vui lòng điền đủ 3 thông tin hoặc thêm ảnh QR', 'error'); Sound.play('error'); return;
        }

        const data = {
            playerName: this.currentPlayer,
            bankName: bn,
            bankAccount: ba,
            bankHolder: bh,
            qrImage: this._uploadedQR || null,
            time: new Date().toISOString()
        };

        try {
            const bankRef = Storage.bankInfoRef(this.currentRoom.code);
            await bankRef.push().set(data);
            this.showToast('Đã gửi thông tin chuyển khoản! ✅', 'success'); Sound.play('win');
            document.getElementById('bank-info-section').style.display = 'none';
            this._uploadedQR = null;
            document.getElementById('bank-qr-upload').value = '';
            document.getElementById('qr-preview-wrapper').style.display = 'none';
            document.getElementById('qr-upload-label').style.display = 'flex';
            this.updateBankHint();
        } catch (e) { this.showToast('Gửi lỗi, vui lòng thử lại', 'error'); }
        document.getElementById('bank-name').value = '';
        document.getElementById('bank-account').value = '';
        document.getElementById('bank-holder').value = '';
    },
    handleQRUpload(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            this._uploadedQR = event.target.result;
            const preview = document.getElementById('qr-preview-img');
            preview.src = this._uploadedQR;
            document.getElementById('qr-preview-wrapper').style.display = 'block';
            document.getElementById('qr-upload-label').style.display = 'none';
            this.updateBankHint();
        };
        reader.readAsDataURL(file);
    },
    showPaymentDetail(playerName) {
        const allInfos = [...(this._bankInfos || []), ...Object.values(this.currentRoom ? (this.currentRoom.bankInfos || {}) : {})];
        const info = allInfos.find(b => b.playerName === playerName);
        if (!info) { this.showToast('Không tìm thấy thông tin'); return; }
        const details = `
            <div style="text-align:left;padding:15px;background:rgba(0,0,0,0.2);border-radius:12px;border:1px solid var(--border-glow);margin-bottom:15px">
                <div style="margin-bottom:8px">🏦 <strong>Ngân hàng:</strong> ${this.esc(info.bankName)}</div>
                <div style="margin-bottom:8px">💳 <strong>STK:</strong> ${this.esc(info.bankAccount)}</div>
                <div style="margin-bottom:8px">👤 <strong>Chủ TK:</strong> ${this.esc(info.bankHolder)}</div>
            </div>
            ${info.qrImage ? `<img src="${info.qrImage}" style="width:100%;border-radius:12px;border:2px solid var(--gold-400);box-shadow:var(--shadow-gold)" onclick="App.showFullQR('${info.qrImage}')">` : '<p class="text-muted">Không có ảnh QR</p>'}
        `;
        const modal = document.getElementById('qr-view-modal');
        modal.querySelector('.qr-view-container').innerHTML = details;
        modal.classList.add('active');
        Sound.play('click');
    },
    showFullQR(src) {
        const modal = document.getElementById('qr-view-modal');
        modal.querySelector('.qr-view-container').innerHTML = `<img src="${src}" style="width:100%;border-radius:12px;border:2px solid var(--gold-400);box-shadow:var(--shadow-gold)">`;
        modal.classList.add('active');
        Sound.play('click');
    },
    async renderHistoryScreen() {
        if (!this.currentUser) return;
        const hist = await Storage.getUserHistory(this.currentUser.uid);
        hist.created = Storage.ensureArray(hist.created);
        hist.joined = Storage.ensureArray(hist.joined);

        // Parallel-fetch ALL rooms at once — eliminates N+1 sequential Firebase calls
        const [createdRooms, joinedRooms] = await Promise.all([
            Promise.all(hist.created.map(rc => Storage.getRoom(rc.code))),
            Promise.all(hist.joined.map(rj => Storage.getRoom(rj.code)))
        ]);

        const ml = document.getElementById('my-rooms-list'), me = document.getElementById('my-rooms-empty');
        if (!hist.created.length) { ml.innerHTML = ''; ml.appendChild(me); me.style.display = 'block'; }
        else {
            ml.innerHTML = '';
            hist.created.forEach((rc, idx) => {
                const r = createdRooms[idx], card = document.createElement('div'); card.className = 'history-room-card';
                if (r) { const pc = (r.history || []).length, plc = (r.players || []).length, tm = (r.history || []).reduce((s, h) => s + (h.value > 0 ? h.value : 0), 0); card.innerHTML = '<div class="history-room-header"><span class="history-room-name">' + this.esc(r.name) + '</span><span class="history-room-code">#' + r.code + '</span></div><div class="history-room-meta"><span>👥 ' + plc + '</span><span>🎰 ' + pc + '</span><span>💰 ' + this.formatMoney(tm) + '</span></div>'; card.addEventListener('click', () => { this.currentRoom = r; this.showDashboard(); }); }
                else { card.innerHTML = '<div class="history-room-header"><span class="history-room-name">' + this.esc(rc.name) + '</span><span class="history-room-code">#' + rc.code + '</span></div><div class="history-room-meta"><span class="text-muted">Phòng đã xoá</span></div>'; card.style.opacity = '0.5'; card.style.cursor = 'default'; }
                ml.appendChild(card);
            });
        }
        const jl = document.getElementById('joined-rooms-list'), je = document.getElementById('joined-rooms-empty');
        if (!hist.joined.length) { jl.innerHTML = ''; jl.appendChild(je); je.style.display = 'block'; }
        else {
            jl.innerHTML = '';
            hist.joined.forEach((rj, idx) => {
                const r = joinedRooms[idx];
                let myWins = rj.wins || [];
                if (myWins.length === 0 && r) {
                    const h = r.history || [];
                    myWins = h.filter(x => x.playerName === rj.playerName).reverse().map(x => ({ prizeName: x.prizeName, time: x.time, value: x.value }));
                }
                const tm = myWins.reduce((s, h) => s + (h.value > 0 ? h.value : 0), 0);
                const list = myWins.map(m => {
                    const t = new Date(m.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                    return '<div style="font-size:0.85rem;margin-top:4px;border-top:1px solid rgba(251,191,36,0.1);padding-top:4px;display:flex;justify-content:space-between"><span style="color:var(--gold-300)">' + this.esc(m.prizeName) + '</span><span style="color:var(--text-muted);font-size:0.75rem">' + t + '</span></div>';
                }).join('');
                const roomName = (r ? r.name : rj.name) || 'Phòng';
                const status = r ? '' : ' <span class="text-muted" style="font-size:0.8em">(Đã xoá)</span>';
                const card = document.createElement('div'); card.className = 'history-room-card';
                card.innerHTML = '<div class="history-room-header"><span class="history-room-name">' + this.esc(roomName) + status + '</span><span class="history-room-code">#' + rj.code + '</span></div>' +
                    '<div class="history-room-meta"><span>👤 ' + this.esc(rj.playerName) + '</span><span>🎰 ' + myWins.length + ' lượt</span><span>💰 ' + this.formatMoney(tm) + '</span></div>' +
                    (list ? '<div style="margin-top:8px">' + list + '</div>' : '');
                jl.appendChild(card);
            });
        }
    },

    // ==================== UTILS ====================
    formatMoney(a) { if (a >= 1000000) return (a / 1000000).toFixed(1) + 'tr'; if (a >= 1000) return Math.floor(a / 1000) + 'k'; return a + 'd'; },
    esc(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
};

document.addEventListener('DOMContentLoaded', () => App.init());
