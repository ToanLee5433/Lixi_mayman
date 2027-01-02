/* ============================================
   LI XI MAY MAN - Application Logic v4
   Firebase Auth + Realtime Database
   All events via addEventListener
   ============================================ */

const Storage = {
    ensureArray(val) { if (Array.isArray(val)) return val; if (val && typeof val === 'object') return Object.values(val); return []; },
    // Phòng 6 số kiểu cũ còn ở Realtime Database: đụng tới là giữ chỗ nối, về trang chủ thì nhả (showScreen).
    roomRef(code) { RoomService.keep('phong-cu'); return db.ref('rooms/' + code); },
    async serverNow() {
        try {
            const offset = Number((await db.ref('.info/serverTimeOffset').once('value')).val()) || 0;
            return Date.now() + offset;
        } catch (_) { return Date.now(); }
    },
    normalizeRoom(room) {
        if (!room) return null;
        room.players = this.ensureArray(room.players);
        room.history = this.ensureArray(room.history);
        room.prizes = this.ensureArray(room.prizes);
        return room;
    },
    randomId() {
        const bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    },
    async getRoom(code) {
        if (Fair.matches(code)) return Fair.get(code);
        if (!/^\d{6}$/.test(code)) return null;
        try {
            const ref = this.roomRef(code);
            let room = (await ref.once('value')).val();
            if (!room) return null;
            const uid = window.auth.currentUser?.uid;
            if (room.ownerId === uid && (room.bankInfos || !Number.isFinite(Number(room.createdAtMs)) || Array.isArray(room.players) || Array.isArray(room.history))) {
                await this.migrateLegacyRoom(code, room);
                room = (await ref.once('value')).val();
            }
            return this.normalizeRoom(room);
        } catch (e) {
            if (!/PERMISSION_DENIED|permission.?denied/i.test(String(e.code || e.message))) console.error('getRoom error:', e.code, e.message);
            return null;
        }
    },
    async migrateLegacyRoom(code, room) {
        const uid = window.auth.currentUser?.uid;
        if (!room || room.ownerId !== uid) return;
        const players = this.ensureArray(room.players);
        const updates = {};
        if (!Number.isFinite(Number(room.createdAtMs))) {
            const parsed = Date.parse(room.createdAt || '');
            updates.createdAtMs = Number.isFinite(parsed) ? parsed : Date.now();
        }
        if (Array.isArray(room.players)) {
            const mappedPlayers = {};
            players.forEach((player, index) => {
                const playerUid = String(player.uid || 'legacy-player-' + index);
                mappedPlayers[playerUid] = {
                    uid: playerUid,
                    name: String(player.name || 'Người chơi').slice(0, 20),
                    joinedAt: String(player.joinedAt || room.createdAt || new Date().toISOString())
                };
            });
            updates.players = mappedPlayers;
        }
        if (Array.isArray(room.history)) {
            const oldPrizes = this.ensureArray(room.initialPrizes || room.prizes);
            const mappedHistory = {};
            this.ensureArray(room.history).forEach((entry, index) => {
                const player = players.find(item => item.uid && item.name === entry.playerName);
                const eventUid = String(entry.uid || player?.uid || 'legacy-player-' + index);
                const mappedIndex = oldPrizes.findIndex(prize => prize.name === entry.prizeName);
                const eventKey = 'legacy-' + String(index).padStart(5, '0');
                const value = Number(entry.value) || 0;
                mappedHistory[eventKey] = {
                    ...entry,
                    requestId: String(entry.requestId || eventKey),
                    uid: eventUid,
                    playerName: String(entry.playerName || player?.name || 'Người chơi').slice(0, 20),
                    prizeName: String(entry.prizeName || 'Giải thưởng').slice(0, 60),
                    value,
                    prizeValue: Number(entry.prizeValue ?? entry.value) || 0,
                    prizeIndex: Number.isInteger(entry.prizeIndex) ? entry.prizeIndex : Math.max(0, mappedIndex),
                    time: String(entry.time || room.createdAt || new Date().toISOString())
                };
            });
            updates.history = mappedHistory;
        }
        if (room.bankInfos) {
            const oldInfos = this.ensureArray(room.bankInfos);
            const destination = this.bankInfoRef(code);
            for (let index = 0; index < oldInfos.length; index++) {
                const old = oldInfos[index] || {};
                // Public legacy entries have no trusted account binding.
                const key = 'legacy-' + index;
                const qr = typeof old.qrImage === 'string' && old.qrImage.length <= 600000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(old.qrImage) ? old.qrImage : null;
                const safe = {
                    uid: key,
                    playerName: String(old.playerName || 'Người chơi').slice(0, 20),
                    bankName: String(old.bankName || '').slice(0, 80),
                    bankAccount: String(old.bankAccount || '').slice(0, 40),
                    bankHolder: String(old.bankHolder || '').slice(0, 80),
                    qrImage: qr,
                    time: String(old.time || new Date().toISOString()).slice(0, 40)
                };
                await destination.child(key).transaction(current => current === null ? safe : undefined);
            }
            updates.bankInfos = null;
        }
        if (Object.keys(updates).length) await this.roomRef(code).update(updates);
    },
    async createRoom(room) { return Fair.create(room); },
    async joinRoom(code, name) {
        if (Fair.matches(code)) return Fair.join(code, name);
        const uid = window.auth.currentUser?.uid;
        if (!uid) throw new Error('Bạn cần đăng nhập để tham gia phòng.');
        const ref = this.roomRef(code);
        const playerRef = ref.child('players/' + uid);
        try {
            await playerRef.set({ uid, name, joinedAt: new Date().toISOString() });
        } catch (error) {
            const existing = (await playerRef.once('value').catch(() => null))?.val();
            if (!existing) throw new Error('Kiểm tra mã và trạng thái phòng. Nếu phòng chỉ nhận Google, hãy đăng nhập Google.');
            if (existing.name !== name) throw Object.assign(new Error('Bạn đã vào phòng với tên “' + existing.name + '”.'), { tenCu: existing.name });
        }
        let room = await this.getRoom(code);
        if (!room) {
            await App.waitForApproval(ref.child('admissions/' + uid), uid);
            room = await this.getRoom(code);
        }
        if (!room || auth.currentUser?.uid !== uid) throw new Error('Không đọc được phòng. Hãy thử lại.');
        if ((!room.isOpen || App.isRoomExpired(room)) && !room.history.some(event => event.uid === uid)) {
            throw new Error('Phòng đã khoá hoặc hết hạn.');
        }
        const memberRef = ref.child('members/' + uid);
        if (!room.members?.[uid]) await memberRef.set({ uid, name, extraTurns: 0, turnsUsed: 0, lastDrawAt: 0 });
        return room;
    },
    async drawPrize(code, requestId) {
        if (Fair.matches(code)) return Fair.draw(code, requestId);
        const uid = window.auth.currentUser?.uid;
        if (!uid) throw new Error('Bạn cần đăng nhập lại để chơi.');
        const ref = this.roomRef(code);
        const resultRef = ref.child('drawResults/' + uid + '/' + requestId);
        const existingResult = (await resultRef.once('value')).val();
        if (existingResult) {
            if (!existingResult.ok) throw new Error(existingResult.message || 'Lượt chơi chưa được xác nhận.');
            return this.resolveDrawResult(code, existingResult);
        }
        const pendingRef = ref.child('members/' + uid + '/pendingDraw');
        const existingPending = (await pendingRef.once('value')).val();
        if (existingPending && existingPending.requestId !== requestId) throw new Error('Lượt trước đang chờ chủ phòng xác nhận.');
        if (!existingPending) {
            await pendingRef.set({ requestId, nonce: this.randomId(), requestedAt: firebase.database.ServerValue.TIMESTAMP });
        }
        if (App.currentRoom?.ownerId === uid) await this.completeDraw(code, uid, requestId);
        return new Promise((resolve, reject) => {
            let complete = false;
            const finish = (callback, value) => {
                if (complete) return;
                complete = true;
                clearTimeout(timer);
                resultRef.off('value', onResult);
                callback(value);
            };
            const onResult = snapshot => {
                const result = snapshot.val();
                if (!result) return;
                if (!result.ok) { finish(reject, new Error(result.message || 'Chủ phòng chưa thể xác nhận lượt chơi.')); return; }
                this.resolveDrawResult(code, result).then(value => finish(resolve, value)).catch(error => finish(reject, error));
            };
            const timer = setTimeout(() => finish(reject, new Error('Đang chờ chủ phòng xử lý lượt chơi. Hãy thử lại sau.')), 45000);
            resultRef.on('value', onResult, error => finish(reject, error));
        });
    },
    async resolveDrawResult(code, result) {
        const room = await this.getRoom(code);
        if (!room) throw new Error('Không thể tải lại phòng.');
        return { ...result, displayPrizes: result.displayPrizes || room.prizes,
            prize: { ...result.prize, extraTurnGranted: result.extraTurnGranted }, room };
    },
    async completeDraw(code, playerUid, requestId) {
        const ref = this.roomRef(code);
        const ownerUid = window.auth.currentUser?.uid;
        if (!ownerUid) throw new Error('Chủ phòng cần đăng nhập để xác nhận lượt chơi.');
        const lockRef = ref.child('drawLock');
        const lockToken = this.randomId();
        const lockNow = await this.serverNow();
        const roomLock = await lockRef.transaction(current => (!current || lockNow - Number(current.startedAt || 0) > 60000)
            ? { ownerUid, playerUid, requestId, startedAt: lockNow, token: lockToken }
            : undefined);
        if (!roomLock.committed || roomLock.snapshot.val()?.token !== lockToken) return 'busy';
        const releaseLock = () => lockRef.transaction(lock => lock?.token === lockToken ? null : undefined).catch(() => {});
        let resultWritten = false;
        try {
            const room = this.normalizeRoom((await ref.once('value')).val());
            if (!room) return 'done';
            const member = room.members?.[playerUid];
            const request = member?.pendingDraw;
            if (!request || request.requestId !== requestId || room.drawResults?.[playerUid]?.[requestId]) return 'done';
            const player = room.players.find(item => item.uid === playerUid);
            const history = room.history || [];
            const turnsUsed = Number(member.turnsUsed) || history.filter(entry => entry.uid === playerUid).length;
            const turnLimit = (Number(room.maxTurns) || 1) + (Number(member.extraTurns) || 0);
            let failure = '';
            if (!room.isOpen) failure = 'Chủ phòng đã khóa phòng.';
            else if (App.isRoomExpired(room)) failure = 'Phòng đã hết hạn.';
            else if (!player || (room.requireApproval && playerUid !== ownerUid && room.admissions?.[playerUid] !== true)) failure = 'Chủ phòng chưa duyệt bạn.';
            else if (turnsUsed >= turnLimit) failure = 'Bạn đã dùng hết lượt chơi.';
            else if (lockNow - (Number(member.lastDrawAt) || 0) < 1000) failure = 'Bạn thao tác quá nhanh. Hãy thử lại sau.';
            // The server checks the lease token and request again in this atomic update.
            const updates = { lastCommit: lockToken, drawLock: null };
            const resultPath = 'drawResults/' + playerUid + '/' + requestId;
            if (failure) {
                updates[resultPath] = { ok: false, message: failure };
                updates['members/' + playerUid + '/pendingDraw'] = null;
                updates['drawClaims/' + playerUid] = null;
                await ref.update(updates);
                resultWritten = true;
                return 'done';
            }
            const displayPrizes = room.prizes.slice();
            const weights = displayPrizes.map(prize => Math.round(Number(prize.weight) * 10000));
            const total = weights.reduce((sum, weight) => sum + weight, 0);
            if (!displayPrizes.length || weights.some(weight => !Number.isSafeInteger(weight) || weight <= 0) || !Number.isSafeInteger(total) || total <= 0) {
                updates[resultPath] = { ok: false, message: 'Phòng đã hết giải thưởng hoặc cấu hình không hợp lệ.' };
                updates['members/' + playerUid + '/pendingDraw'] = null;
                updates['drawClaims/' + playerUid] = null;
                await ref.update(updates);
                resultWritten = true;
                return 'done';
            }
            const randomValue = new Uint32Array(2);
            const range = 1n << 53n;
            const totalBig = BigInt(total);
            const cutoff = range - (range % totalBig);
            let sample;
            do {
                crypto.getRandomValues(randomValue);
                sample = (BigInt(randomValue[0] & 0x001fffff) << 32n) | BigInt(randomValue[1]);
            } while (sample >= cutoff);
            let roll = Number(sample % totalBig);
            let prizeIndex = weights.findIndex(weight => (roll < weight ? true : (roll -= weight, false)));
            const prize = { ...displayPrizes[prizeIndex] };
            const extraTurnGranted = Number(prize.value) === -1 && (Number(member.extraTurns) || 0) < 10;
            const event = {
                requestId, uid: playerUid, playerName: player.name, prizeName: prize.name,
                value: Number(prize.value) === -1 ? 0 : Number(prize.value) || 0,
                prizeValue: Number(prize.value) || 0, extraTurnGranted, prizeIndex, time: new Date().toISOString()
            };
            const eventKey = ref.child('history').push().key;
            const nextExtraTurns = (Number(member.extraTurns) || 0) + (extraTurnGranted ? 1 : 0);
            const result = { ok: true, prize, prizeIndex, extraTurnGranted };
            if (room.removePrizeOnWin) result.displayPrizes = displayPrizes;
            updates['history/' + eventKey] = event;
            updates[resultPath] = result;
            updates['members/' + playerUid + '/turnsUsed'] = turnsUsed + 1;
            updates['members/' + playerUid + '/extraTurns'] = nextExtraTurns;
            updates['members/' + playerUid + '/lastDrawAt'] = firebase.database.ServerValue.TIMESTAMP;
            updates['members/' + playerUid + '/pendingDraw'] = null;
            updates['drawClaims/' + playerUid] = null;
            if (Number(prize.value) > 0) updates['winnerClaims/' + playerUid] = true;
            if (room.removePrizeOnWin) updates.prizes = displayPrizes.filter((_, index) => index !== prizeIndex);
            await ref.update(updates);
            resultWritten = true;
            return 'done';
        } finally {
            if (!resultWritten) await releaseLock();
        }
    },
    async resetRoom(code) {
        const room = await this.getRoom(code);
        if (!room || room.ownerId !== window.auth.currentUser?.uid) throw new Error('Chỉ chủ phòng mới được đặt lại phòng.');
        const serverNow = await this.serverNow();
        const activeDraw = room.drawLock && serverNow - Number(room.drawLock.startedAt || 0) <= 60000;
        const pendingDraw = Object.values(room.members || {}).some(member => member?.pendingDraw?.requestId);
        if (activeDraw || pendingDraw) throw new Error('Có lượt chơi đang chờ xác nhận. Hãy đợi lượt hoàn tất rồi đặt lại phòng.');
        const initialPrizes = this.ensureArray(room.initialPrizes || room.prizes);
        const updates = {
            players: null, members: null, history: null, pendingDraws: null, drawResults: null, admissions: null, lastCommit: null,
            drawClaims: null, winnerClaims: null, drawLock: null, bankInfos: null,
            createdAt: new Date().toISOString(), createdAtMs: firebase.database.ServerValue.TIMESTAMP
        };
        if (room.removePrizeOnWin) updates.prizes = initialPrizes;
        await db.ref().update({
            ...Object.fromEntries(Object.entries(updates).map(([key, value]) => ['rooms/' + code + '/' + key, value])),
            ['bankInfos/' + code]: null
        });
    },
    async setRoomOpen(code, isOpen) {
        if (Fair.matches(code)) return Fair.room(code).update({ isOpen: !!isOpen });
        await this.roomRef(code).child('isOpen').set(!!isOpen);
    },
    async deleteRoom(code) {
        await db.ref().update({ ['rooms/' + code]: null, ['bankInfos/' + code]: null });
    },
    async updateRoomSettings(code, settings) {
        await this.roomRef(code).update({ ...settings, initialPrizes: settings.prizes });
        return await this.getRoom(code);
    },
    async submitBankInfo(code, details) {
        if (Fair.matches(code)) return Fair.payout(code, auth.currentUser.uid).set({ ...details, uid: auth.currentUser.uid, playerName: App.currentPlayer, at: Fair.now() });
        const uid = window.auth.currentUser?.uid;
        if (!uid) throw new Error('Bạn cần đăng nhập để gửi thông tin nhận thưởng.');
        await this.bankInfoRef(code).child(uid).set({
            uid, playerName: App.currentPlayer,
            bankName: String(details.bankName || '').slice(0, 80),
            bankAccount: String(details.bankAccount || '').slice(0, 40),
            bankHolder: String(details.bankHolder || '').slice(0, 80),
            qrImage: details.qrImage || null, time: new Date().toISOString()
        });
    },
    onRoomChange(code, cb) {
        if (Fair.matches(code)) return Fair.watch(code, cb);
        this.roomRef(code).on('value', s => { const d = this.normalizeRoom(s.val()); if (d) cb(d); }); },
    offRoomChange(code) {
        if (Fair.matches(code)) return Fair.stop(code);
        this.roomRef(code).off('value'); },
    // Lịch sử của từng người (users/{uid}/history) đọc ghi bằng REST, không chiếm chỗ nối. Các lần ghi xếp hàng
    // để không đè nhau, và đọc lỗi thì thôi không ghi, khỏi ghi đè mất lịch sử cũ.
    _history: Promise.resolve(),
    async readHistory(uid) {
        const d = await RoomService.rest('users/' + uid + '/history') || {};
        return { created: this.ensureArray(d.created), joined: this.ensureArray(d.joined) };
    },
    async getUserHistory(uid) {
        try { await this._history; return await this.readHistory(uid); }
        catch (e) { console.error('getUserHistory error for uid:', uid, e); return { created: [], joined: [] }; }
    },
    editHistory(uid, change) {
        this._history = this._history.then(async () => {
            const h = await this.readHistory(uid);
            if (change(h) !== false) await RoomService.rest('users/' + uid + '/history', 'PUT', h);
        }).catch(e => console.error('history error:', e));
        return this._history;
    },
    saveCreatedRoom(uid, code, name) {
        return this.editHistory(uid, h => {
            if (h.created.find(r => r.code === code)) return false;
            h.created.unshift({ code, name, time: new Date().toISOString() });
            if (h.created.length > 30) h.created = h.created.slice(0, 30);
        });
    },
    saveJoinedRoom(uid, code, name, playerName) {
        return this.editHistory(uid, h => {
            if (h.joined.find(r => r.code === code && r.playerName === playerName)) return false;
            h.joined.unshift({ code, name, playerName, time: new Date().toISOString(), wins: [] });
            if (h.joined.length > 50) h.joined = h.joined.slice(0, 50);
        });
    },
    saveWin(uid, code, roomName, playerName, prizeName, value) {
        return this.editHistory(uid, h => {
            let r = h.joined.find(x => x.code === code && x.playerName === playerName);
            if (!r) {
                // Auto-join if missing
                r = { code, name: roomName, playerName, time: new Date().toISOString(), wins: [] };
                h.joined.unshift(r);
            }
            r.wins = r.wins || [];
            r.wins.unshift({ prizeName, value, time: new Date().toISOString() });
            if (h.joined.length > 50) h.joined = h.joined.slice(0, 50);
        });
    },
    // --- BankInfos: stored at separate path to keep room data lean ---
    bankInfoRef(code) { RoomService.keep('phong-cu'); return db.ref('bankInfos/' + code); },
    onBankInfoChange(code, cb) {
        if (Fair.matches(code)) return Fair.watchPayouts(code, cb);
        this.bankInfoRef(code).on('value', snap => {
            const infos = [];
            snap.forEach(child => {
                const data = child.val();
                if (data && typeof data === 'object') infos.push({ ...data, uid: child.key });
            });
            cb(infos);
        }, () => App.showToast('Không đọc được danh sách nhận thưởng.', 'error'));
    },
    offBankInfoChange(code) {
        if (Fair.matches(code)) return Fair.stopPayouts?.();
        this.bankInfoRef(code).off('value'); }
};

// Restricted browsers may throw even when accessing a storage getter.
// Keep settings and pending request IDs usable for the lifetime of this tab.
function browserStore(name) {
    const fallback = new Map();
    return {
        getItem(key) {
            if (fallback.has(key)) return fallback.get(key);
            try { return window[name].getItem(key); } catch { return null; }
        },
        setItem(key, value) {
            try {
                window[name].setItem(key, value);
                fallback.delete(key);
            } catch { fallback.set(key, String(value)); }
        },
        removeItem(key) {
            try {
                window[name].removeItem(key);
                fallback.delete(key);
            } catch { fallback.set(key, null); }
        }
    };
}
const preferences = browserStore('localStorage');
const tabState = browserStore('sessionStorage');

const State = {
    KEY: 'lixi_state',
    save(d) { try { preferences.setItem(this.KEY, JSON.stringify(d)); } catch (e) { } },
    load() { try { return JSON.parse(preferences.getItem(this.KEY)) || null; } catch (e) { return null; } },
    clear() { preferences.removeItem(this.KEY); }
};

const Wheel = {
    spinning: false,
    // Màu đậm và nhạt của ô, màu chữ
    palette: [
        ['#e5202a', '#fff6dc', '#8d0710'], ['#ffcf4d', '#6d040b', '#f0981e'], ['#17a070', '#fff6dc', '#055038'],
        ['#ff9ab6', '#6d040b', '#e8527f'], ['#3a74e0', '#fff6dc', '#15327f'], ['#fff6e0', '#8a0812', '#ffdf9e'],
        ['#ff9a3a', '#5a0a10', '#df5c10'], ['#a6e6cd', '#07402e', '#5bbd98'], ['#b01020', '#fff6dc', '#5c040b'],
        ['#ffe9a8', '#6d040b', '#f7c04c'], ['#8f45c8', '#fff6dc', '#4a1a78'], ['#ffd2bd', '#6d040b', '#f7a07f']
    ],
    init(prizes) {
        this.canvas = document.getElementById('wheelCanvas');
        this.canvas.style.transform = '';
        this.prizes = prizes;
        this.lamps();
        this.kim().hidden = true;
        this.draw();
        document.fonts?.load('900 40px "Phudu"', 'Quà 10K').then(() => { if (!this.spinning && this.prizes === prizes) this.draw(); });
    },
    // Hai mươi bốn bóng đèn quanh khung, chia hai lượt sáng xen nhau
    lamps() {
        const stage = document.getElementById('wheel-stage'); if (stage.querySelector('.dial-den')) return;
        const box = document.createElement('div'); box.className = 'dial-den'; box.setAttribute('aria-hidden', 'true');
        box.innerHTML = [0, 1].map(odd => '<svg viewBox="-100 -100 200 200">' + Array.from({ length: 12 }, (_, i) => { const a = (i * 2 + odd + .5) / 24 * Math.PI * 2, x = (Math.cos(a) * 93.2).toFixed(2), y = (Math.sin(a) * 93.2).toFixed(2); return `<circle cx="${x}" cy="${y}" r="5.2" fill="#ffcf5a" opacity=".32"/><circle cx="${x}" cy="${y}" r="2.300" fill="#fffbe2"/>`; }).join('') + '</svg>').join('');
        stage.querySelector('.dial-khung').after(box);
    },
    // Ô giữa vòng báo kim đang chỉ giải nào, để lúc chậm dần ai cũng đọc được mà hồi hộp
    kim() {
        const stage = document.getElementById('wheel-stage'); let box = stage.querySelector('.dial-chi');
        if (!box) { box = document.createElement('div'); box.className = 'dial-chi'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<small></small><b></b>'; stage.append(box); }
        return box;
    },
    chi(index, trung = false) {
        const box = this.kim(), chu = box.lastElementChild, ten = this.label(this.prizes[index], index), co = ten.length > 6 ? '.72em' : '';
        // Gọi liên tục lúc vòng đang quay: chỉ đụng tới thứ thật sự đổi, và thay chữ tại chỗ để trang khỏi tính lại kiểu dáng
        const ghi = (o, t) => { if (!o.firstChild) o.append(t); else if (o.firstChild.data !== t) o.firstChild.data = t; };
        if (box.hidden) box.hidden = false;
        if (box.classList.contains('trung') !== trung) box.classList.toggle('trung', trung);
        ghi(box.firstElementChild, trung ? 'Trúng' : 'Đang chỉ'); ghi(chu, ten);
        if (chu.style.fontSize !== co) chu.style.fontSize = co;
    },
    // Dừng rồi thì làm tối các ô khác, viền sáng ô trúng
    sang(index) {
        this.draw();
        const c = this.canvas.getContext('2d'), arc = Math.PI * 2 / this.prizes.length, a = index * arc - Math.PI / 2;
        c.save(); c.translate(460, 460);
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 430, a + arc / 2, a - arc / 2 + Math.PI * 2); c.closePath(); c.fillStyle = '#1f010399'; c.fill();
        c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 421, a - arc / 2, a + arc / 2); c.closePath(); c.lineWidth = 16; c.strokeStyle = '#fff3b0'; c.stroke();
        c.restore();
    },
    label(p, i, n = 8) {
        if (p.value === -1) return '+1 lượt';
        if (p.value === 0) { // tên ngắn thì ghi thẳng, tên dài ghi số rồi giải nghĩa ở bảng giải
            const name = String(p.name).normalize('NFC').trim();
            return /^chúc may mắn/i.test(name) ? 'May mắn' : name && name.length <= (n > 8 ? 8 : 18) ? name : 'Quà ' + (i + 1);
        }
        if (p.value >= 1e6 && p.value % 1e6 === 0) return (p.value / 1e6) + ' Tr';
        if (p.value >= 1000 && p.value % 1000 === 0) return (p.value / 1000).toLocaleString('vi-VN') + 'K';
        return p.value.toLocaleString('vi-VN');
    },
    draw() {
        const c = this.canvas.getContext('2d'), n = this.prizes.length, turn = Math.PI * 2, arc = turn / n;
        const circle = (x, y, r, color) => {
            c.beginPath(); c.arc(x, y, r, 0, turn); c.fillStyle = color; c.fill();
        };
        c.save();
        c.clearRect(0, 0, 920, 920);
        c.translate(460, 460);
        // Mặt vòng tráng men, nan vàng. Khung vàng 3D là ảnh riêng, đứng yên.
        circle(0, 0, 436, '#5a040b');
        for (let i = 0; i < n; i++) {
            const a = i * arc - Math.PI / 2, color = this.palette[i % this.palette.length];
            const shade = c.createRadialGradient(0, 0, 60, 0, 0, 430);
            shade.addColorStop(0, color[2]); shade.addColorStop(.62, color[0]); shade.addColorStop(1, color[2]);
            c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 430, a - arc / 2, a + arc / 2); c.closePath();
            c.fillStyle = shade; c.fill();
        }
        for (let i = 0; i < n; i++) {
            const a = (i + .5) * arc - Math.PI / 2;
            c.beginPath(); c.moveTo(0, 0); c.lineTo(430 * Math.cos(a), 430 * Math.sin(a));
            c.lineWidth = 9; c.strokeStyle = '#9a5a12'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#ffe2a0'; c.stroke();
        }
        // Keep labels upright while the wheel is idle. Only the canvas layer spins.
        this.prizes.forEach((p,i) => {
            const a = i * arc - Math.PI / 2;
            const radius = n > 8 ? 271 : 255;
            const label = this.label(p, i, n), words = label.split(' ');
            c.fillStyle = this.palette[i % this.palette.length][1];
            c.textAlign = 'center'; c.textBaseline = 'middle';
            const max = n > 8 ? 110 : n > 6 ? 150 : 188;
            // Tên dài thì xuống hai dòng, chỗ cắt sao cho hai dòng gần bằng nhau.
            let lines = [label];
            if (label.length > 8 && words.length > 1) {
                const cat = words.slice(1).map((_, k) => [words.slice(0, k + 1).join(' '), words.slice(k + 1).join(' ')]);
                lines = cat.reduce((hay, moi) => Math.max(moi[0].length, moi[1].length) < Math.max(hay[0].length, hay[1].length) ? moi : hay);
            }
            let size = lines.length > 1 ? 52 : n > 8 ? 52 : n > 6 ? 62 : 76;
            do { c.font = '900 ' + size + 'px "Phudu",sans-serif'; size -= 2; }
            while (Math.max(...lines.map(t => c.measureText(t).width)) > max && size > 29);
            lines.forEach((t, j) => c.fillText(t, radius * Math.cos(a), radius * Math.sin(a) + 2 + (j - (lines.length - 1) / 2) * (size + 6), max));
            if (Giai.bac(p.value, this.prizes) === 4) { c.font = '900 46px sans-serif'; c.fillText('★', 392 * Math.cos(a), 392 * Math.sin(a) + 2); }
        });
        c.restore();
    },
    // Kim gõ vào từng nan: góc thật của vòng đang quay được đọc mỗi khung hình, nan nào đi qua thì kêu và hất kim
    spin(finish, index, stopped) {
        if (this.spinning) return;
        this.spinning = true;
        // Dừng ở chỗ bất kỳ trong ô đã trúng, có khi sát vạch. Giải chốt sẵn rồi, chỗ dừng không đổi tỉ lệ.
        const n = this.prizes.length, end = 7 - (index + (Math.random() - .5) * .76) / n, transform = 'rotate(' + end + 'turn)';
        const el = this.canvas, stage = document.getElementById('wheel-stage'), pin = stage.querySelector('.dial-pin'), calm = App.lite || !el.animate;
        const done = () => {
            el.style.transform = transform;
            stage.classList.remove('dang-quay'); pin.style.rotate = '';
            this.chi(index, true); this.sang(index);
            stopped?.();
            if (!calm) {
                stage.classList.add('trung');
                Sound.play('dung'); Motion.buzz([20, 30, 40]);
                Vfx.ring(stage, { size: stage.offsetWidth * 1.15 }); Vfx.burst(stage, 'sao', { n: 26, power: stage.offsetWidth * 1.3 });
                Vfx.burst(pin, 'nhu', { n: 18 }); Vfx.shake(stage, 5, 260);
                Vfx.chua(this.kim()); Vfx.pop(this.kim(), 1.35, 520);
            }
            setTimeout(() => { this.spinning = false; stage.classList.remove('trung'); finish(); }, calm ? 500 : 1500);
        };
        if (calm) return done();
        stage.classList.remove('trung'); stage.classList.add('dang-quay');
        // Lùi lấy đà, phóng đi, rồi chậm dần tới mức nghe được từng nan
        const spin = el.animate([
            { transform: 'rotate(0turn)', easing: 'cubic-bezier(.4,0,.6,1)' },
            { transform: 'rotate(-.045turn)', offset: .07, easing: 'cubic-bezier(.32,.42,.1,1)' },
            { transform }
        ], { duration: 5600 });
        Sound.play('vut', { vol: 1.1 }); Sound.play('len', { delay: .15, vol: .5 });
        const duoi = r => ((Math.round(-r * n) % n) + n) % n; // ô đang nằm dưới kim khi vòng đã quay r vòng
        this.chi(0);
        let last = 0, dang = 0, luc = 0, kick = 0, before = performance.now(), slow = false;
        const watch = now => {
            if (!this.spinning || spin.playState === 'finished') return;
            const m = new DOMMatrix(getComputedStyle(el).transform), goc = Math.atan2(m.b, m.a) / Math.PI / 2, turn = ((goc + 1 - .5 / n) % 1 + 1) % 1, peg = Math.floor(turn * n);
            const t = (spin.currentTime || 0) / 5600, dt = Math.min(.05, (now - before) / 1000); before = now;
            if (peg !== last) {
                last = peg; kick = -15 - 9 * Math.min(1, t * 1.3);
                Sound.play('nac', { pitch: .82 + t * .5, vol: .6 + t * .7 }); if (t > .5) Motion.buzz(7);
                if (t > .06 && t < .55) Vfx.burst(pin, 'tia', { n: 2, angle: Math.PI * .75, spread: 1, power: 420 });
            }
            // Lúc quay nhanh chữ đổi cũng không ai kịp đọc, nên tối đa tám lần mỗi giây
            if (last !== dang && now - luc > 120) { dang = last; luc = now; this.chi(duoi(goc)); }
            kick *= Math.exp(-dt * 16); pin.style.rotate = kick.toFixed(1) + 'deg';
            if (!slow && t > .62) { slow = true; stage.classList.add('hoi-hop'); Sound.play('tim', { vol: .8 }); Sound.play('tim', { delay: .8 }); Sound.play('tim', { delay: 1.5, vol: 1.1 }); }
            requestAnimationFrame(watch);
        };
        requestAnimationFrame(watch);
        spin.onfinish = spin.oncancel = () => { stage.classList.remove('hoi-hop'); done(); };
    }
};

const ScratchCard = {
    canvas: null, ctx: null, prize: null, scratching: false, revealed: false,
    renderGrid() {
        const grid = document.getElementById('scratch-grid');
        grid.innerHTML = '';
        const labels = ['Hết nợ', 'Tăng lương', 'Có bồ', 'Ngủ đủ', 'Khoẻ re', 'Đẹp ra', 'Sếp hiền', 'Trúng lớn', 'Hết ế'];
        for (let i = 0; i < 9; i++) {
            const card = document.createElement('button');
            card.className = 'scratch-card-item'; card.style.setProperty('--thu', i);
            card.setAttribute('aria-label', 'Cào vé ' + (i + 1) + ', ' + labels[i]);
            card.dataset.index = i;
            card.innerHTML = '<span class="scratch-ticket" aria-hidden="true"><img src="art/3d/dau-cool.webp?v=gam1" width="300" height="267" alt="">' +
                '<span class="ticket-num">' + labels[i] + '</span><span class="ticket-bac">Cào</span></span>';
            card.addEventListener('click', () => this.selectCard(i));
            grid.appendChild(card);
        }
    },
    async selectCard(idx) {
        if (this.revealed || App._drawInFlight) return;
        const cards = document.querySelectorAll('.scratch-card-item');
        cards.forEach((c, i) => { if (i !== idx) c.classList.add('disabled'); });
        cards[idx].classList.add('selected');
        App._drawInFlight = true;
        try {
            const outcome = await App.drawFromServer();
            this.prize = outcome.prize;
            this.freshRoom = outcome.room;
            document.getElementById('scratch-overlay').classList.add('active');
            this.initCanvas();
            Sound.play('mo'); Vfx.burst(document.querySelector('.scratch-stage'), 'sao', { n: 14 });
            document.getElementById('reveal-scratch').focus();
        } catch (error) {
            App._drawInFlight = false;
            this.reset();
            App.showToast(error.message, 'error');
        }
    },
    initCanvas() {
        this.canvas = document.getElementById('scratchCanvas');
        this.ctx = this.canvas.getContext('2d', { alpha: true });
        this.revealed = false; this.nhip = 0;
        document.querySelector('.scratch-stage').classList.remove('sap-ra');
        document.getElementById('scratch-prize-text').textContent = this.prize.name;

        const W = 320, H = 200;

        // Lớp bạc: sọc chéo và dòng chữ mời cào
        const ink = this.ctx;
        ink.globalCompositeOperation = 'source-over';
        const foil = ink.createLinearGradient(0, 0, W, H);
        ['#aeb4c2', '#eef1f7', '#b9bfcc', '#f6f7fb', '#a4abbb'].forEach((color, i) => foil.addColorStop(i / 4, color));
        ink.fillStyle = foil; ink.fillRect(0, 0, W, H);
        ink.strokeStyle = '#ffffff40'; ink.lineWidth = 15; ink.lineCap = 'butt';
        for (let x = -H; x < W + H; x += 40) { ink.beginPath(); ink.moveTo(x, H + 10); ink.lineTo(x + H, -10); ink.stroke(); }
        ink.textAlign = 'center'; ink.fillStyle = '#6b1a24';
        ink.font = '900 42px "Phudu",sans-serif'; ink.fillText('Cào đi, sợ gì!', W / 2, H / 2 + 4);
        ink.font = '600 15px "Be Vietnam Pro",sans-serif'; ink.fillText('Chà mạnh tay vào nhé', W / 2, H / 2 + 34);

        this.ctx.globalCompositeOperation = 'destination-out';
        this.ctx.strokeStyle = '#000'; // nét cào phải đục, nếu không mỗi lần chà chỉ xoá được 7%
        this.ctx.lineJoin = 'round';
        this.ctx.lineCap = 'round';
        this.ctx.lineWidth = 50;

        let lastX = null, lastY = null, dust = 0;
        let drawing = false;
        this.canvas.style.opacity = '';

        const draw = (x, y) => {
            if (!drawing) return;
            this.ctx.beginPath();
            if (lastX !== null) this.ctx.moveTo(lastX, lastY);
            else this.ctx.moveTo(x, y);
            this.ctx.lineTo(x, y);
            this.ctx.stroke();
            // Vụn bạc bong ra theo tay, cào mạnh thì kêu to
            const far = lastX === null ? 0 : Math.hypot(x - lastX, y - lastY);
            if (far > 3) {
                const box = this.canvas.getBoundingClientRect(), now = performance.now();
                Sound.rub('cao', far / 40);
                if (now - dust > 34) { dust = now; Vfx.burst(box.left + x * box.width / W, box.top + y * box.height / H, 'nhu', { n: Math.min(6, 2 + far / 12), power: 120 + far * 6, colour: Math.random() < .3 ? '#fff6d8' : '#c9cedb' }); if (far > 16) Motion.buzz(4); }
            }
            lastX = x; lastY = y;
            this.checkReveal();
        };

        const onMove = (e) => {
            if (!this.scratching) return;
            e.preventDefault();
            const r = this.canvas.getBoundingClientRect();
            const touch = e.touches ? e.touches[0] : e;
            const x = (touch.clientX - r.left) * (W / r.width);
            const y = (touch.clientY - r.top) * (H / r.height);
            requestAnimationFrame(() => draw(x, y));
        };

        this.canvas.onmousedown = this.canvas.ontouchstart = (e) => {
            e.preventDefault();
            Quay.start(); // camera bật rồi thì ghi từ cái cào đầu tiên
            this.scratching = true;
            drawing = true;
            lastX = null; lastY = null;
            onMove(e);
        };
        this.canvas.onmousemove = this.canvas.ontouchmove = onMove;
        this.canvas.onmouseup = this.canvas.ontouchend =
        this.canvas.onmouseleave = this.canvas.ontouchcancel = () => {
            this.scratching = false;
            drawing = false;
        };
    },
    init(prize, freshRoom) { this.prize = prize; this.freshRoom = freshRoom || null; this.revealed = false; this.renderGrid(); },
    checkReveal(force = false) {
        if (this.revealed || !this.ctx) return;
        const now = performance.now();
        clearTimeout(this.choDo);
        // Đo thưa cho nhẹ máy, nhưng nét cuối cùng vẫn phải được đo: dừng tay ngay lúc vừa đủ thì vé vẫn mở
        if (!force && now - (this.lastSample || 0) < 65) { this.choDo = setTimeout(() => this.checkReveal(), 70); return; }
        this.lastSample = now;
        // Sample only the center zone (x:60-260, y:20-140) where the prize text is displayed.
        // Cào quá nửa vùng này mới mở hết: trước đó số chỉ ló dần, tim đập nhanh dần.
        const d = this.ctx.getImageData(60, 20, 200, 120).data;
        let t = 0, c = 0;
        for (let i = 3; i < d.length; i += 4) { t++; if (d[i] < 128) c++; }
        const muc = c / t, stage = document.querySelector('.scratch-stage');
        if (!force && muc > .2 && !this.nhip) { this.nhip = 1; Sound.play('tim', { vol: .7 }); stage.classList.add('sap-ra'); }
        if (!force && muc > .4 && this.nhip === 1) { this.nhip = 2; Sound.play('tim'); Sound.play('tim', { delay: .42, vol: 1.2 }); Motion.buzz([20, 60, 30]); }
        if (force || muc > .55) {
            this.revealed = true; stage.classList.remove('sap-ra');
            Quay.reveal(PrizeLook.label(this.prize), App.currentPlayer + ' cào được');
            if (App.lite) this.ctx.clearRect(0, 0, 320, 200); // xoá nốt lớp bạc còn lại
            else this.canvas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out' }).onfinish = () => { this.canvas.style.opacity = 0; };
            Sound.play('dung'); Sound.play('xe', { vol: .6 });
            Vfx.burst(stage, 'nhu', { n: 34, power: 460, colour: '#c9cedb' }); Vfx.burst(stage, 'sao', { n: 20, power: 380 }); Vfx.ring(stage, { size: 420 });
            Vfx.chua(document.getElementById('scratch-prize-text')); Vfx.pop(document.getElementById('scratch-prize-text'), 1.3, 520);
            const fr = this.freshRoom;
            setTimeout(() => {
                document.getElementById('scratch-overlay').classList.remove('active');
                App.handlePrizeWon(this.prize, fr, false, { auto: true });
            }, 1200);
        }
    },
    reset() {
        document.getElementById('scratch-overlay').classList.remove('active');
        const cards = document.querySelectorAll('.scratch-card-item');
        cards.forEach(c => { c.classList.remove('disabled', 'selected'); });
    }
};

const App = {
    currentRoom: null, currentPlayer: null, currentUser: null, selectedMode: 'wheel',
    get lite() { return document.documentElement.dataset.motion === 'reduce'; },
    dashboardListener: null, _bankInfoListener: null, _bankInfos: [], _drawProcessing: new Set(), _drawQueue: Promise.resolve(), _drawRetryTimer: null,
    settingsPrizes: [], _lastPlayerCount: 0, _settingsDirty: false, _drawInFlight: false, _expiryCloseRequested: null,
    defaultPrizes: [
        { name: '10.000đ', weight: 30, value: 10000 }, { name: '20.000đ', weight: 25, value: 20000 },
        { name: '50.000đ', weight: 15, value: 50000 }, { name: '100.000đ', weight: 8, value: 100000 },
        { name: '200.000đ', weight: 5, value: 200000 }, { name: '500.000đ', weight: 2, value: 500000 },
        { name: 'Chúc may mắn', weight: 10, value: 0 }, { name: 'Thêm 1 lượt', weight: 5, value: -1 }
    ],

    init() {
        Petals.init();
        Reveal.init();
        Tet.init();
        Studio.init();
        Photo.init();
        this.initMusic();
        this.bindEvents();
        Budget.init();
        document.querySelectorAll('[data-studio]').forEach(btn => {
            btn.onclick = () => Studio.open(btn.dataset.studio);
        });
        document.querySelectorAll('[data-demo]').forEach(btn => {
            btn.onclick = () => { Tet.close(); this.previewGame(btn.dataset.demo); };
        });
        this.restorePreferences();
        if (!Moi.link) { // có link mời thì thẻ mời tự nối phòng
            const known = preferences.getItem('lixi-auth-active');
            const connect = () => RoomService.connect().catch(() => this.showToast('Chưa kết nối lại được phòng. Các tiện ích Tết vẫn dùng được.'));
            if (known && known !== '1') document.getElementById('account-name').textContent = known;
            if (State.load()?.roomCode) { this.showToast('Đang quay lại phòng của bạn…'); connect(); } // Đang dở trong phòng thì nối lại ngay
            else if (known) this.whenCalm(connect);
        }
        Sound.primeOnGesture();
    },
    // Khách quen ở trang chủ chưa cần bộ đăng nhập (vài trăm KB mã) ngay. Đợi trang tải xong, hoặc khách chạm lần đầu.
    whenCalm(work) {
        const events = ['pointerdown', 'keydown'];
        let timer, started = false;
        const start = () => {
            if (started) return;
            started = true; clearTimeout(timer);
            events.forEach(name => removeEventListener(name, start, true));
            (window.requestIdleCallback || setTimeout)(work);
        };
        events.forEach(name => addEventListener(name, start, { capture: true, passive: true }));
        const wait = () => { timer = setTimeout(start, 4000); };
        if (document.readyState === 'complete') wait(); else addEventListener('load', wait, { once: true });
    },
    isRoomExpired(r) {
        if (!r.timerHours || r.timerHours === 0) return false;
        const serverCreated = Number(r.createdAtMs);
        const created = r.openAtMs || (Number.isFinite(serverCreated) && serverCreated > 0 ? serverCreated : Date.parse(r.createdAt || ''));
        return Number.isFinite(created) && this.serverNow() > created + r.timerHours * 3600000;
    },
    // Giờ máy chủ (hen-gio.js), vì đồng hồ điện thoại có thể chạy sai.
    serverNow() { return window.HenGio?.now() ?? Date.now(); },
    // Khóa phòng hết hạn là ghi lên máy chủ, nên hỏi giờ máy chủ cho chắc rồi mới khóa.
    async closeExpired(r) {
        if (!r.isOpen || this._expiryCloseRequested === r.code || !this.isRoomExpired(r)) return;
        this._expiryCloseRequested = r.code;
        await window.HenGio?.sync();
        if (!this.isRoomExpired(r)) { this._expiryCloseRequested = null; return; }
        Storage.setRoomOpen(r.code, false).catch(e => { this._expiryCloseRequested = null; console.warn('Could not close expired room:', e.code); });
        this.showToast('\u23f0 Phòng đã hết hạn và tự động khóa!');
    },

    // ==================== BIND ALL EVENTS ====================
    bindEvents() {
        const $ = id => document.getElementById(id);
        const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };

        // Role and mode cards are visually card-like; keep them usable by keyboard too.
        document.querySelectorAll('.role-card[role="button"], .mode-card[role="button"]').forEach(card => {
            card.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                e.preventDefault();
                card.click();
            });
        });

        // Auth
        on('tab-btn-login', () => this.switchAuthTab('auth-login', $('tab-btn-login')));
        on('tab-btn-register', () => this.switchAuthTab('auth-register', $('tab-btn-register')));
        on('btn-login', () => this.loginEmail());
        on('btn-register', () => this.registerEmail());
        on('btn-google', () => this.loginGoogle());
        on('btn-logout', () => { Tet.close(); this.logout(); });
        on('btn-guest-play', () => this.showScreen('screen-player-join'));
        on('join-login', () => this.requireAccount('screen-player-join'));
        on('reset-password', async () => {
            const email = $('login-email').value.trim();
            if (!email || !$('login-email').checkValidity()) { this.showToast('Nhập email hợp lệ để nhận liên kết đặt lại mật khẩu.'); return; }
            $('reset-password').disabled = true;
            try {
                await auth.sendPasswordResetEmail(email);
                this.showToast('Nếu tài khoản tồn tại, hãy kiểm tra email để đặt lại mật khẩu.');
            } catch (error) {
                this.showToast(error.code === 'auth/user-not-found' ? 'Nếu tài khoản tồn tại, hãy kiểm tra email để đặt lại mật khẩu.' : 'Chưa thể gửi liên kết. Vui lòng thử lại sau.');
            } finally { $('reset-password').disabled = false; }
        });
        ['login','register'].forEach(kind => {
            $(kind + '-password').addEventListener('keydown', event => {
                if (event.key === 'Enter') $('btn-' + kind).click();
            });
        });
        document.querySelectorAll('[data-go="home"]').forEach(button => button.onclick = () => this.showScreen('screen-home'));
        document.querySelectorAll('.toggle-row').forEach(row => row.onclick = event => {
            if (!event.target.closest('label')) row.querySelector('input')?.click();
        });
        document.querySelectorAll('.input-group, .toggle-switch').forEach(group => {
            const label = group.querySelector('label:not(.toggle-switch)');
            const input = group.querySelector('input, select');
            if (label && input?.id && !label.htmlFor) label.htmlFor = input.id;
        });

        const qrInput = $('bank-qr-upload');
        if (qrInput) qrInput.addEventListener('change', (e) => this.handleQRUpload(e));

        on('btn-remove-qr', () => {
            $('bank-qr-upload').value = '';
            $('qr-preview-wrapper').style.display = 'none';
            $('qr-upload-label').style.display = 'flex';
            this._uploadGeneration = (this._uploadGeneration || 0) + 1;
            $('qr-preview-img').removeAttribute('src');
            this._uploadedQR = null;
        });

        // The previous error no longer applies once the player edits a field.
        ['bank-name', 'bank-account', 'bank-holder'].forEach(id => $(id).addEventListener('input', () => { $('payout-error').hidden = true; }));
        on('payout-trust', () => { this.showPayoutStep('form'); $('bank-name').focus(); });
        on('payout-offline', () => this.showPayoutStep('other'));
        on('payout-back', () => this.showPayoutStep('gate'));
        on('result-chep', () => Promise.resolve().then(() => navigator.clipboard.writeText(this.maNhan()))
            .then(() => this.showToast('Đã chép mã. Gửi cho chủ phòng nha.'))
            .catch(() => this.showToast('Chưa chép được. Hãy chụp lại màn hình này.')));
        // Con số còn nợ dẫn thẳng tới danh sách người đang chờ, khỏi dò ngăn.
        on('stat-tien', () => this.moTraThuong());
        on('payout-copy', () => navigator.clipboard.writeText($('payout-code').textContent)
            .then(() => this.showToast('Đã sao chép mã nhận thưởng.'))
            .catch(() => this.showToast('Chưa sao chép được. Hãy chụp lại màn hình này.')));

        // Password live check
        const pwInput = $('register-password');
        if (pwInput) pwInput.addEventListener('input', () => this.checkPasswordLive(pwInput.value));

        // Home
        on('btn-role-host', () => this.requireAccount('screen-host-create'));
        on('btn-role-player', () => this.showScreen('screen-player-join'));
        on('btn-history', () => this.currentUser ? this.showScreen('screen-history') : this.requireAccount('screen-history'));
        on('btn-my-stats', () => { Tet.close(); this.showScreen('screen-stats'); });
        on('back-stats', () => this.showScreen('screen-home'));

        // Theme + Music
        const themeEl = document.getElementById('theme-selector');
        if (themeEl) themeEl.addEventListener('change', () => this.applyTheme(themeEl.value));

        $('music-picker').onchange = e => this.changeMusic(e.target.value);
        $('play-music').onclick = () => $('musicToggle').click();
        $('light-mode').onchange = event => { this.setLite(event.target.checked); preferences.setItem('lixi-nhe', event.target.checked ? 'yes' : 'no'); };
        $('game-sound').onchange = event => { preferences.setItem('lixi-sound', event.target.checked ? 'on' : 'off'); if (event.target.checked) Sound.play('dung'); this.gameMusic(this._muon); this.volumeRow(); };
        $('reveal-scratch').onclick = () => ScratchCard.checkReveal(true);

        // History
        on('back-history', () => this.showScreen('screen-home'));
        on('htab-btn-created', () => this.switchTab('htab-my-rooms', $('htab-btn-created')));
        on('htab-btn-joined', () => this.switchTab('htab-joined', $('htab-btn-joined')));

        // Host create
        on('back-host-create', () => { if (!window.PhongNhanh?.back()) this.showScreen('screen-home'); });
        on('mode-wheel', () => this.selectMode('wheel'));
        on('mode-envelope', () => this.selectMode('envelope'));
        on('mode-scratch', () => this.selectMode('scratch'));
        on('btn-add-prize', () => this.addPrize());
        on('btn-equal-prize', () => this.equalPrizes());
        on('preset-kindness', () => this.applyPrizePreset('kindness'));
        on('xem-ti-le', () => {
            const bang = document.querySelector('#screen-game-wheel .prize-odds');
            if (!bang) return;
            bang.open = true;
            bang.scrollIntoView({ block: 'nearest', behavior: this.lite || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        });
        on('preset-family', () => this.applyPrizePreset('family'));
        on('preset-friends', () => this.applyPrizePreset('friends'));
        on('preset-office', () => this.applyPrizePreset('office'));
        on('btn-create-room', () => this.createRoom());

        // Dashboard
        on('btn-copy-code', () => this.copyRoomCode());
        on('btn-show-qr', () => this.showQRCode());
        on('btn-share-room', () => this.shareRoom());
        on('btn-them-bao', () => this.themBao());
        on('result-ca-nha', () => this.xemCaNha());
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
        on('btn-join-room', () => this.vaoTheoMa());

        // Games
        on('back-wheel', () => this.leaveGame());
        on('back-envelope', () => this.leaveGame());
        on('back-scratch', () => this.leaveGame());
        on('spinBtn', () => this.spinWheel());
        on('wheelCenterBtn', () => this.spinWheel());
        on('btn-play-again', () => this.playAgain());
        on('btn-result-create', () => { this.leaveGame(); document.getElementById('btn-role-host').click(); });
        on('btn-share-result', () => this.shareResultCard());
        on('btn-leave-result', () => this.leaveGame());
        on('btn-send-bank-info', () => this.sendBankInfo());
        on('withdraw-details', () => this.withdrawDetails());

        // Room code: digits only
        const codeInput = $('player-room-code');
        for (const field of [codeInput, $('player-name')]) field?.addEventListener('input', () => this.joinNote(''));
        if (codeInput) {
            codeInput.addEventListener('input', () => {
                if (/https?:\/\//i.test(codeInput.value)) return this.vaoTheoMa(); // dán link mời: mở đúng chỗ luôn
                if (/[a-z]/i.test(codeInput.value)) return; // mã bàn chữ: để nguyên, bấm nút sẽ tìm đúng bàn
                const clean = codeInput.value.replace(/\D/g, '').slice(0, 7);
                if (codeInput.value !== clean) codeInput.value = clean;
            });
            codeInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') this.vaoTheoMa();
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
    initAuth(onReady) {
        let initial = true;
        auth.onAuthStateChanged(async user => {
            const first = initial;
            initial = false;
            this.currentUser = user;
            if (user) preferences.setItem('lixi-auth-active', !user.isAnonymous && (user.displayName || user.email?.split('@')[0]) || '1');
            else preferences.removeItem('lixi-auth-active');
            if (first) onReady();
            this._isGuest = !!user?.isAnonymous;
            this.updateUserBar(user);
            if (this._joining && this._isGuest) return;
            if (!first && user && this._afterAuth) {
                const next = this._afterAuth;
                this._afterAuth = null;
                this.showScreen(next);
                return;
            }
            // Bàn đấu Gộp quả tự đăng nhập khách, người chơi phải ở lại Hội xuân.
            if (document.getElementById('screen-hoi').classList.contains('active')) return;
            // Thẻ mời, Bao giật và Cây lời chúc cũng vậy: đăng nhập khách ngay trên màn đang mở.
            if (document.querySelector('#screen-moi.active, #screen-giat.active, #screen-cay.active')) return;
            if (first && !document.getElementById('screen-home').classList.contains('active')) return;
            const state = State.load();
            if (user && first && state?.uid === user.uid && state.roomCode) await this.restoreState(state);
            else {
                // Nối xong thì khách có thể đã cuộn xuống dưới, đừng kéo họ về đầu trang
                const top = first && !this._booted ? scrollY : 0;
                this._booted = true;
                this.showScreen('screen-home', true);
                if (top) window.scrollTo({ top, behavior: 'instant' });
            }
        });
    },
    // hen: tới màn Tạo phòng với giờ hẹn bật sẵn. loi: lời nhắn riêng ở màn đăng nhập.
    async requireAccount(destination, { hen = false, tv = false, loi = '' } = {}) {
        this._moHen = hen;
        document.getElementById('auth-tv-mau').hidden = !tv; // muốn chiếu TV thì cho xem mẫu trước khi đăng nhập
        const intent = this._roomIntent = Symbol();
        const screen = document.querySelector('.screen.active');
        const active = () => this._roomIntent === intent && screen?.classList.contains('active') && !document.querySelector('dialog[open]');
        const pending = 'Đang kết nối với dịch vụ phòng…';
        const waiting = setTimeout(() => { if (active()) this.showToast(pending); }, 700);
        try { await RoomService.connect(); }
        catch {
            if (active()) this.showToast('Chưa tải được dịch vụ phòng. Kiểm tra mạng rồi thử lại.', 'error');
            return;
        } finally {
            clearTimeout(waiting);
            const toast = document.getElementById('toast');
            if (intent === this._roomIntent && toast.textContent === pending) toast.classList.remove('show');
        }
        if (!active()) return;
        if (this.currentUser && (!this.currentUser.isAnonymous || destination === 'screen-history')) {
            if (destination === 'screen-home') Tet.open('account');
            else this.showScreen(destination);
            return;
        }
        this._afterAuth = destination;
        document.getElementById('auth-message').textContent = loi || ({
            'screen-host-create': 'Có tài khoản thì tắt web phòng vẫn còn, kết quả không mất.',
            'screen-player-join': 'Đăng nhập để vào phòng bằng tài khoản của bạn.',
            'screen-moi': 'Phòng này cần tài khoản Google. Đăng nhập xong bạn quay lại đúng thẻ mời.',
            'screen-history': 'Đăng nhập để xem lại các phòng đã tạo và đã chơi.'
        })[destination] || 'Đăng nhập để quản lý phòng và lưu các lượt chơi.';
        this.showScreen('screen-auth', true);
    },
    updateUserBar(user) {
        const name = user && !user.isAnonymous ? (user.displayName || user.email?.split('@')[0] || 'Bạn') : '';
        document.getElementById('account-name').textContent = name || 'Đăng nhập';
        document.getElementById('user-display-name').textContent = name;
        document.getElementById('user-email-display').textContent = user?.email || '';
        document.getElementById('user-avatar').textContent = name.charAt(0).toUpperCase();
        document.getElementById('join-login').hidden = !!name;
        this._joinTip = name ? 'Bạn đang chơi với tài khoản ' + name + '.' : 'Bạn có thể vào phòng với tư cách khách.';
        if (!this._joinFail) document.getElementById('join-help').textContent = this._joinTip;
    },
    /** Lượt chủ phòng còn nợ người trúng: tiền, hay quà ("Chúc may mắn" thì không). */
    laQua(entry) { return entry.value > 0 || (entry.prizeValue === 0 && !/^chúc may mắn/i.test(String(entry.prizeName).normalize('NFC'))); },
    /** Tên các giải trên thẻ trả thưởng. Giải toàn là tiền thì số đã in bên cạnh, khỏi in hai lần. */
    prizeNames(list) {
        const chiLaTien = h => h.value > 0 && String(h.prizeName).replace(/\D/g, '') === String(h.value);
        return list.every(chiLaTien) ? (list.length > 1 ? list.length + ' lượt trúng' : 'Tiền lộc') : list.map(h => h.prizeName).join(', ');
    },
    /** Lời dưới nút Vào phòng: bình thường là lời dặn, hỏng thì báo ngay tại đó chứ không để miếng nổi che tên màn. */
    joinNote(error, field) {
        const el = document.getElementById('join-help');
        this._joinTip = this._joinTip || el.textContent;
        if (!error && !this._joinFail) return;
        this._joinFail = error || '';
        el.classList.toggle('join-loi', !!error);
        el.textContent = error || this._joinTip;
        if (field) field.focus(); else if (error) el.scrollIntoView({ block: 'nearest' });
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
            'auth/popup-blocked': 'Trình duyệt chặn cửa sổ Google. Cho phép cửa sổ bật lên rồi thử lại, hoặc dùng email',
            'auth/network-request-failed': 'Lỗi mạng. Kiểm tra kết nối'
        };
        return m[code] || 'Đã có lỗi xảy ra. Vui lòng thử lại';
    },

    async loginEmail() {
        const email = document.getElementById('login-email').value.trim();
        const pw = document.getElementById('login-password').value;
        if (!email || !pw) { this.showToast('Vui lòng nhập email và mật khẩu', 'error'); Sound.play('error'); return; }
        const btn = document.getElementById('btn-login');
        btn.disabled = true; btn.textContent = 'Đang đăng nhập…';
        try { await auth.signInWithEmailAndPassword(email, pw); Sound.play('dung'); }
        catch (e) { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); }
        finally { btn.disabled = false; btn.textContent = 'Đăng nhập'; }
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
        btn.disabled = true; btn.textContent = 'Đang tạo tài khoản…';
        try { const c = await auth.createUserWithEmailAndPassword(email, pw); await c.user.updateProfile({ displayName: name }); this.updateUserBar(c.user); Sound.play('bigwin'); this.showToast('Chào mừng ' + name + '! 🎉', 'success'); }
        catch (e) { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); }
        finally { btn.disabled = false; btn.textContent = 'Tạo tài khoản'; }
    },

    async loginGoogle() {
        if (window.Cai?.trongUngDung) return window.Cai.moNgoai(); // Google không cho đăng nhập trong trình duyệt của ứng dụng khác
        const provider = new firebase.auth.GoogleAuthProvider();
        const btn = document.getElementById('btn-google');
        btn.disabled = true;
        try { await auth.signInWithPopup(provider); Sound.play('dung'); }
        catch (e) { if (e.code !== 'auth/popup-closed-by-user') { this.showToast(this.getAuthErrorMessage(e.code), 'error'); Sound.play('error'); } }
        finally { btn.disabled = false; }
    },

    async logout() {
        if (this._isGuest) {
            this._isGuest = false; this.currentRoom = null; this.currentPlayer = null; State.clear();
            if (auth.currentUser && auth.currentUser.isAnonymous) await auth.signOut();
            this.showScreen('screen-auth', true); return;
        }
        if (!await this.ask('Bạn muốn đăng xuất thật hả?', 'Đăng xuất')) return;
        if (this.dashboardListener) { Storage.offRoomChange(this.dashboardListener); this.dashboardListener = null; }
        if (this._bankInfoListener) { Storage.offBankInfoChange(this._bankInfoListener); this._bankInfoListener = null; this._bankInfos = []; }
        this.currentRoom = null; this.currentPlayer = null; State.clear();
        await auth.signOut(); this.showToast('Đã đăng xuất');
    },

    applyTheme(name) {
        const selector = document.getElementById('theme-selector');
        selector.value = name;
        const theme = selector.value || 'classic';
        document.documentElement.dataset.theme = theme;
        preferences.setItem('lixi-theme', theme);
    },
    changeMusic(src) {
        if (!/^(?:music[123]\.mp3|dan-nhac)$/.test(src)) return;
        const audio = document.getElementById('bgMusic'), playing = !audio.paused || this._danNhac;
        document.getElementById('music-picker').value = src;
        this._band = src === 'dan-nhac'; // dàn nhạc tự hoà tấu bằng mã, không tải tệp nhạc
        audio.pause();
        // Mỗi bài gần 4 MB nên lấy ở kho hình để đỡ tốn băng thông Firebase, kho hỏng thì playMusic quay về bài cùng tên miền.
        if (!this._band) { audio.dataset.goc = src; audio.src = (document.documentElement.dataset.kho || '') + src; audio.volume = Sound.musicVolume; }
        preferences.setItem('lixi-music', src);
        if (playing) this.playMusic(true);
    },
    setLite(enabled) {
        const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.documentElement.dataset.motion = reduce || enabled ? 'reduce' : 'full';
        document.documentElement.dataset.performance = enabled ? 'lite' : 'full';
        document.getElementById('light-mode').checked = enabled;
        if (enabled || reduce) Petals.clear();
    },
    restorePreferences() {
        this.applyTheme(preferences.getItem('lixi-theme') || 'classic');
        this.changeMusic(preferences.getItem('lixi-music') || 'music1.mp3');
        document.getElementById('game-sound').checked = preferences.getItem('lixi-sound') !== 'off';
        this.volumeRow();
        document.getElementById('game-music').checked = preferences.getItem('lixi-nhac-tro') !== 'off';
        // Chỉ bật khi người dùng tự chọn. Khoá cũ 'lixi-lite' từng tự ghi 'yes' trên máy 4 nhân nên không đọc nữa;
        // máy yếu nay được cho.js đo nhịp khung hình rồi bớt cảnh nền.
        this.setLite(preferences.getItem('lixi-nhe') === 'yes');
    },

    // Tắt tiếng rồi thì thanh độ to mờ đi, vẫn kéo được để chọn sẵn mức cho lần bật lại.
    volumeRow() {
        const off = !document.getElementById('game-sound').checked, row = document.getElementById('sound-volume-row');
        row.classList.toggle('tat', off); row.querySelector('small').hidden = !off;
    },

    // ==================== STATE ====================
    async restoreState(state) {
        const room = await Storage.getRoom(state.roomCode);
        if (!room) { this.showScreen('screen-home', true); return; }
        this.currentRoom = room;
        if (state.screen === 'screen-host-dashboard' && room.ownerId === this.currentUser.uid) {
            this.showDashboard(); return;
        }
        const player = room.players.find(p => p.uid === this.currentUser.uid);
        if (!player) { this.showScreen('screen-home', true); return; }
        this.currentPlayer = player.name;
        this.enterGame(room, state.screen === 'screen-result');
    },
    persistState(screen) {
        if (this.currentRoom && !this.currentRoom.preview && this.currentUser) State.save({ uid: this.currentUser.uid, screen, roomCode: this.currentRoom.code });
    },

    initMusic() {
        const audio = document.getElementById('bgMusic'), btn = document.getElementById('musicToggle');
        const sync = this._musicSync = () => {
            const on = !audio.paused || this._danNhac || !!this._gameTune, label = on ? 'Tắt nhạc' : 'Bật nhạc';
            btn.title = label;
            btn.setAttribute('aria-label', label);
            btn.setAttribute('aria-pressed', String(!!on));
            document.getElementById('play-music').textContent = label + ' nền';
        };
        audio.onplay = audio.onpause = sync;
        // Một nút tắt hết nhạc: cả bài đang nghe lẫn nhạc của trò
        btn.onclick = () => {
            if (this._gameTune) { this._resumeSong = false; this.playMusic(false); this.setGameMusic(false); }
            else if (audio.paused && !this._danNhac && this._muon && Sound.on) this.setGameMusic(true);
            else this.playMusic(audio.paused && !this._danNhac);
        };
        const loud = document.getElementById('sound-volume'), music = document.getElementById('music-volume'), game = document.getElementById('game-music');
        loud.value = Math.round(Sound.volume * 100); music.value = Math.round(Sound.musicVolume * 100);
        loud.oninput = () => { Sound.volume = loud.value / 100; };
        loud.onchange = () => Sound.play('dung');
        music.oninput = () => { Sound.musicVolume = music.value / 100; };
        game.onchange = () => this.setGameMusic(game.checked);
    },
    playMusic(on) {
        const audio = document.getElementById('bgMusic');
        if (!on) { audio.pause(); this._danNhac = false; if (!this._gameTune) Nhac.stop(); }
        else if (this._band) { this._danNhac = Nhac.start(this._gameTune || 'hoi'); if (!this._danNhac) this.showToast('Chưa phát được nhạc. Hãy thử lại.'); }
        else {
            if (!this._gameTune) Nhac.stop(); audio.volume = Sound.musicVolume;
            audio.play().catch(error => {
                const goc = audio.dataset.goc;
                if (error.name === 'NotSupportedError' && goc && audio.getAttribute('src') !== goc) { audio.src = goc; return this.playMusic(true); }
                this._musicSync(); this.showToast('Chưa phát được nhạc. Hãy thử lại.');
            });
        }
        this._musicSync();
    },
    // Nhạc của trò chơi: vào trò thì tự lên, rời trò thì trả lại nhạc nền khách đang nghe. tune: 'hoi' | 'dem' | 'gay' | null
    gameMusic(tune) {
        const audio = document.getElementById('bgMusic');
        this._muon = tune; // trò đang muốn bản nào, kể cả khi khách tắt nhạc, để bật lại là có ngay
        if (tune && document.getElementById('game-music').checked && Sound.on) {
            if (!this._gameTune) { this._resumeSong = !audio.paused; audio.pause(); }
            this._gameTune = tune; Nhac.start(tune);
        } else if (this._gameTune) {
            this._gameTune = null;
            if (this._danNhac) Nhac.start('hoi'); else Nhac.stop();
            if (this._resumeSong) { this._resumeSong = false; audio.play().catch(() => {}); }
        }
        this._musicSync?.();
    },
    setGameMusic(on) {
        document.getElementById('game-music').checked = on;
        preferences.setItem('lixi-nhac-tro', on ? 'on' : 'off');
        this.gameMusic(this._muon);
    },
    // Hai nút trên đầu mỗi trò: tắt nhạc riêng, tắt tiếng riêng. Trò đưa nút tiếng vào, nút nhạc tự đứng ngay trước nó.
    nutAm(tieng) {
        const sound = document.getElementById('game-sound'), music = document.getElementById('game-music');
        const nhac = tieng.cloneNode(false); nhac.removeAttribute('data-c'); nhac.removeAttribute('data-v'); nhac.removeAttribute('data-gop'); nhac.removeAttribute('data-b'); nhac.removeAttribute('id'); nhac.dataset.nhac = '';
        tieng.before(nhac);
        const icon = (path, on) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}${on ? '' : '<path d="M3 3l18 18"/>'}</svg>`;
        const ve = () => {
            const tiengBat = sound.checked, nhacBat = tiengBat && music.checked;
            for (const [nut, on, path, ten] of [[tieng, tiengBat, '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 010 6M18.500 6.500a8 8 0 010 11"/>', 'tiếng'], [nhac, nhacBat, '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', 'nhạc']]) {
                nut.innerHTML = icon(path, on); nut.setAttribute('aria-pressed', String(on)); nut.title = (on ? 'Tắt ' : 'Bật ') + ten; nut.setAttribute('aria-label', nut.title);
            }
        };
        tieng.onclick = () => { sound.click(); ve(); };
        nhac.onclick = () => {
            if (!sound.checked) { sound.click(); this.setGameMusic(true); } else this.setGameMusic(!music.checked);
            ve(); this.showToast(music.checked ? 'Đã bật nhạc nền.' : 'Đã tắt nhạc nền, tiếng vẫn còn.');
        };
        ve(); return ve;
    },
    showScreen(id, skip) {
        if (!skip) this._roomIntent = null;
        if (this._drawInFlight && !this.currentRoom?.preview && !window.auth?.currentUser) { this._drawInFlight = false; ScratchCard.reset(); }
        if (this._drawInFlight && id !== 'screen-result') {
            this.showToast('Đang xử lý lượt chơi, vui lòng đợi.'); return;
        }
        if (!/^screen-(?:player-join|moi)$/.test(id)) this._cancelWaiting?.();
        if (id !== 'screen-cho-mo') window.HenGio?.stopWaiting();
        if (id !== 'screen-auth') this._afterAuth = null;
        if (!/^screen-(?:auth|host-create)$/.test(id)) this._moHen = false;
        if (id !== 'screen-host-dashboard') {
            if (this.dashboardListener) Storage.offRoomChange(this.dashboardListener);
            this.dashboardListener = null;
            clearInterval(this._clock);
            clearTimeout(this._drawRetryTimer);
            this._drawRetryTimer = null;
        }
        if (this._bankInfoListener && id !== 'screen-host-dashboard') { Storage.offBankInfoChange(this._bankInfoListener); this._bankInfoListener = null; this._bankInfos = []; }
        if (id !== 'screen-result') { this._stopOwnPayout?.(); this.clearBankFields(); Reveal.cancel(); }
        if (id !== 'screen-auth') {
            document.getElementById('login-password').value = '';
            document.getElementById('register-password').value = '';
        }
        const target = document.getElementById(id);
        if (!target) return;
        // Bảng giải chỉ dựng khi mở màn Tạo phòng, khỏi tốn lúc vào trang
        if (id === 'screen-host-create' && !document.getElementById('prize-list').firstElementChild) this.renderPrizeList(this.defaultPrizes);
        if (id === 'screen-host-create') { window.PhongNhanh?.start(this._moHen); this._moHen = false; }
        document.querySelectorAll('.screen.active').forEach(screen => screen.classList.remove('active'));
        target.classList.add('active');
        document.body.dataset.screen = id;
        window.scrollTo({ top: 0, behavior: 'instant' });
        const heading = target.querySelector('h1, h2');
        if (heading && !skip) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
        document.querySelectorAll('.site-header nav button').forEach(button => {
            if ((button.id === 'btn-history' && id === 'screen-history') || (button.dataset.go === 'home' && id === 'screen-home')) button.setAttribute('aria-current','page');
            else button.removeAttribute('aria-current');
        });
        if (!skip) this.persistState(id);
        if (id === 'screen-home') {
            RoomService.drop('phong-cu');
            this.currentRoom = null; this.currentPlayer = null; State.clear();
            const last = document.getElementById('last-room');
            last.hidden = true;
            const recent = this.currentUser && tabState.getItem('lixi-recent-' + this.currentUser.uid);
            if (recent && /^\d{6,7}$/.test(recent)) {
                last.hidden = false;
                last.querySelector('span').textContent = 'Quay lại phòng #' + recent;
                last.onclick = async () => {
                    const room = await Storage.getRoom(recent);
                    if (!room) { this.showToast('Phòng đã đóng hoặc bạn không còn quyền truy cập.'); last.hidden = true; return; }
                    if (room.ownerId === this.currentUser?.uid) { this.currentRoom = room; this.showDashboard(); }
                    else { document.getElementById('player-room-code').value = recent; this.showScreen('screen-player-join'); }
                };
            }
        }
        if (id.startsWith('screen-game-')) { this.showOdds(target); Reveal.warm(); }
        if (id === 'screen-stats') this.renderPersonalStats();
        if (id === 'screen-history') this.renderHistoryScreen();
        if (id === 'screen-player-join') {
            this.joinNote('');
            RoomService.connect().catch(() => {
                if (target.classList.contains('active')) this.showToast('Chưa tải được dịch vụ phòng. Thử lại khi có mạng.', 'error');
            });
            if (this.currentUser) { const ni = document.getElementById('player-name'); if (!ni.value) ni.value = this.currentUser.displayName || ''; }
            // Restore last used guest name
            const ni = document.getElementById('player-name');
            if (ni && !ni.value) ni.value = preferences.getItem('lixi-last-name') || '';
        }
        if (id !== 'screen-result') Sound.play(id === 'screen-home' ? 'dong' : 'chuyen');
    },
    showOdds(screen, room = this.currentRoom) {
        screen.querySelector('.prize-odds')?.remove();
        if (!room) return;
        const lui = screen.querySelector('.back-btn'); if (lui) lui.textContent = room.preview ? 'Thoát chơi thử' : 'Rời phòng';
        const panel = screen.querySelector('.play-info');
        const details = document.createElement('details');
        details.className = 'prize-odds';
        const title = document.createElement('summary');
        title.textContent = 'Giải thưởng & tỉ lệ';
        details.append(title);
        const total = room.prizes.reduce((sum, item) => sum + Number(item.weight), 0);
        room.prizes.forEach((item, i) => {
            const line = document.createElement('div');
            const text = document.createElement('span');
            const value = document.createElement('strong');
            line.style.setProperty('--swatch', Wheel.palette[i % Wheel.palette.length][0]);
            text.textContent = item.value > 0 ? this.formatMoney(item.value) : item.name;
            if (Giai.bac(item.value, room.initialPrizes || room.prizes) === 4) line.className = 'dinh';
            if (room.mode === 'wheel' && item.value === 0 && Wheel.label(item, i, room.prizes.length) === 'Quà ' + (i + 1)) text.textContent = 'Quà ' + (i + 1) + ' · ' + item.name;
            value.textContent = (100 * item.weight / total).toLocaleString('vi-VN', { maximumFractionDigits: 3 }) + '%';
            line.append(text, value);
            details.append(line);
        });
        const note = document.createElement('p');
        note.textContent = (room.mode === 'wheel' ? 'Các ô có cùng kích thước để dễ đọc. ' : '') +
            (room.removePrizeOnWin ? 'Mỗi giải chỉ phát một lần. Tỉ lệ thay đổi khi có người trúng.' : 'Mỗi lượt áp dụng tỉ lệ trong bảng.');
        details.append(note);
        const secure = document.createElement('footer');
        secure.className = 'play-trust' + (room.fair || room.preview ? '' : ' legacy');
        const label = document.createElement('strong');
        label.textContent = room.preview ? 'Chơi thử · Không phát thưởng' : room.fair ? 'Giải và tỉ lệ đã khóa' : 'Phòng cũ · Chủ phòng chốt giải';
        const hint = document.createElement('span');
        hint.textContent = room.preview ? 'Bạn có thể thử lại bao nhiêu lần tùy thích.' : room.fair
            ? 'Chủ phòng không thể đổi kết quả. Bạn có thể kiểm tra lại sau khi chơi.'
            : 'Phòng 6 số cần chủ phòng trực tuyến.';
        secure.append(label, hint);
        if (panel) {
            panel.replaceChildren(details, secure);
            details.open = matchMedia('(min-width: 790px)').matches;
            screen.querySelector('.play-room').textContent = room.preview ? 'Chơi thử · Không phát thưởng' : room.name + '  ·  #' + room.code;
        } else {
            details.append(secure);
            screen.querySelector('[id$="-turns-left"]').after(details);
        }
    },
    previewGame(mode) {
        const prizes = [
            { name: '10.000 ₫', value: 10000, weight: 30 }, { name: '20.000 ₫', value: 20000, weight: 25 },
            { name: '50.000 ₫', value: 50000, weight: 20 }, { name: '100.000 ₫', value: 100000, weight: 10 },
            { name: '200.000 ₫', value: 200000, weight: 8 }, { name: '500.000 ₫', value: 500000, weight: 7 }
        ];
        this.currentRoom = { preview: true, name: 'Chơi thử', mode, prizes, history: [], maxTurns: 1, isOpen: true };
        this.currentPlayer = 'Khách du xuân';
        this.enterGame(this.currentRoom);
    },
    showReceipt(room) {
        const details = document.getElementById('fair-receipt');
        details.hidden = !room.fair;
        details.open = false;
        details.ontoggle = null;
        if (!room.fair) return;
        const uid = this.currentUser.uid;
        const pos = room.events.findLastIndex(e => e.uid === uid);
        if (pos < 0) { details.hidden = true; return; }
        const ticket = room.events[pos];
        details.querySelector('summary').textContent = 'Kiểm tra lượt #' + (pos + 1) + ' · Phòng ' + room.code;
        const body = details.querySelector('p');
        body.textContent = 'Đang đối chiếu với Firebase…';
        details.ontoggle = async () => {
            if (!details.open) return;
            try {
                const data = (await Fair.room(room.code).get({ source: 'server' })).data();
                const recorded = data.events[pos];
                if (recorded.id !== ticket.id || recorded.uid !== uid || !ticket.at.isEqual(recorded.at)) throw new Error();
                const used = new Set(data.removePrizeOnWin ? data.events.slice(0,pos).map(e => e.index) : []);
                const remaining = data.prizes.map((_,i) => i).filter(i => !used.has(i));
                const check = await Fair.pick(data.code, recorded, data.prizes, remaining);
                if (check.index !== ticket.index || check.index !== recorded.index) throw new Error();
                const prize = Fair.prize(data.prizes[check.index]);
                if (room !== this.currentRoom) return;
                body.textContent = 'Đã đối chiếu · ' + prize.name + '\n' +
                    'Điểm rút ' + (check.roll + 1) + '/' + check.total + ' thuộc khoảng ' + (check.start + 1) + '–' + check.end +
                    '.\nGiờ máy chủ ' + ticket.at.toDate().toLocaleString('vi-VN') + '\nMã lượt ' + ticket.id;
            } catch { if (room === this.currentRoom) body.textContent = 'Chưa xác minh được. Kiểm tra kết nối rồi mở lại mục này.'; }
        };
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
    readPrizes(containerId) {
        return [...document.querySelectorAll('#' + containerId + ' .prize-item')].map(row => {
            const [title, weight] = row.querySelectorAll('input');
            const name = title.value.trim();
            const value = /^thêm\s+(?:1|một)\s+lượt$/iu.test(name) ? -1 : Payout.amount(name);
            return { name, weight: Number(weight.value), value };
        }).filter(item => item.name);
    },
    showPrizeTotal(containerId) {
        const prizes = this.readPrizes(containerId);
        const total = prizes.reduce((n, p) => n + Math.round(p.weight * 100), 0) / 100;
        const amount = prizes.reduce((n, p) => n + Math.max(0, p.value), 0);
        const output = document.getElementById(containerId + '-total');
        output.textContent = 'Tổng tỉ lệ ' + Number(total.toFixed(2)) + '%  ·  Giá trị danh sách ' + this.formatMoney(amount);
        output.classList.toggle('invalid', total !== 100 || prizes.some(p => p.value > 1e9 || p.weight < .01 || +p.weight.toFixed(2) !== p.weight));
    },
    renderPrizeList(prizes, containerId, dataArray) {
        containerId = containerId || 'prize-list';
        dataArray = dataArray || 'defaultPrizes';
        const c = document.getElementById(containerId); c.innerHTML = '';
        prizes.forEach((p, i) => {
            const item = document.createElement('div'); item.className = 'prize-item';
            const n = document.createElement('input'); n.className = 'input-field'; n.type = 'text'; n.value = p.name; n.placeholder = 'Tên giải'; n.addEventListener('change', () => { this[dataArray][i].name = n.value; });
            const w = document.createElement('input'); w.className = 'input-field'; w.type = 'number'; w.value = p.weight; w.min = '0.01'; w.max = '100'; w.step = 'any'; w.placeholder = '%'; w.addEventListener('change', () => { this[dataArray][i].weight = parseFloat(w.value) || 1; });
            n.maxLength = 60;
            n.setAttribute('aria-label', 'Tên giải ' + (i + 1));
            w.setAttribute('aria-label', 'Tỉ lệ giải ' + (i + 1) + ' (%)');
            item.addEventListener('input', () => {
                if (dataArray === 'settingsPrizes') this._settingsDirty = true;
                this.showPrizeTotal(containerId);
            });
            const d = document.createElement('button'); d.className = 'btn btn-icon'; d.textContent = '✕'; d.title = 'Xoá'; d.addEventListener('click', () => { if (dataArray === 'settingsPrizes') this.removeSettingsPrize(i); else this.removePrize(i); });
            item.appendChild(n); item.appendChild(w); item.appendChild(d); c.appendChild(item);
        });
        this.showPrizeTotal(containerId);
    },
    addPrize() { if (this.defaultPrizes.length >= 12) return this.showToast('Mỗi phòng có tối đa 12 giải.'); this.defaultPrizes = Giai.them(Giai.dong(), { name: 'Giải mới', value: 0 }); this.renderPrizeList(this.defaultPrizes); Sound.play('click'); },
    removePrize(i) { if (this.defaultPrizes.length <= 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; } this.defaultPrizes = Giai.bot(Giai.dong(), i); this.renderPrizeList(this.defaultPrizes); document.getElementById('prize-list').dispatchEvent(new Event('input', { bubbles: true })); Sound.play('click'); },
    equalPrizes() { const n = this.defaultPrizes.length; this.defaultPrizes.forEach((p, i) => { p.weight = (Math.floor(10000 / n) + Number(i < 10000 % n)) / 100; }); this.renderPrizeList(this.defaultPrizes); this.showToast('Đã chia đều đến 0,01%.'); Sound.play('click'); },
    applyPrizePreset(kind) {
        const presets = {
            kindness: [
                { name: 'Một bữa sáng do chủ phòng nấu', weight: 20, value: 0 },
                { name: 'Một tấm ảnh cả nhà được in tặng', weight: 20, value: 0 },
                { name: 'Một ngày được rửa bát hộ', weight: 15, value: 0 },
                { name: 'Một lá thư tay đầu năm', weight: 15, value: 0 },
                { name: 'Một buổi dạo xuân cùng nhau', weight: 15, value: 0 },
                { name: 'Một buổi xem phim bạn chọn', weight: 15, value: 0 }
            ],
            family: [
                { name: '10.000đ', weight: 40, value: 10000 }, { name: '20.000đ', weight: 25, value: 20000 },
                { name: '50.000đ', weight: 15, value: 50000 }, { name: '100.000đ', weight: 5, value: 100000 },
                { name: 'Chúc may mắn', weight: 10, value: 0 }, { name: 'Thêm 1 lượt', weight: 5, value: -1 }
            ],
            friends: [
                { name: '10.000đ', weight: 25, value: 10000 }, { name: '20.000đ', weight: 25, value: 20000 },
                { name: '50.000đ', weight: 20, value: 50000 }, { name: '100.000đ', weight: 15, value: 100000 },
                { name: 'Chúc may mắn', weight: 10, value: 0 }, { name: 'Thêm 1 lượt', weight: 5, value: -1 }
            ],
            office: [
                { name: '20.000đ', weight: 25, value: 20000 }, { name: '50.000đ', weight: 25, value: 50000 },
                { name: '100.000đ', weight: 25, value: 100000 }, { name: '200.000đ', weight: 15, value: 200000 },
                { name: 'Chúc may mắn', weight: 5, value: 0 }, { name: 'Thêm 1 lượt', weight: 5, value: -1 }
            ]
        };
        const bo = document.getElementById('host-remove-prize');
        if (bo?.dataset.tu === 'quy') { bo.checked = false; delete bo.dataset.tu; bo.dispatchEvent(new Event('input', { bubbles: true })); }
        this.defaultPrizes = presets[kind].map(prize => ({ ...prize }));
        this.renderPrizeList(this.defaultPrizes);
        const roomName = document.getElementById('host-room-name');
        const names = { family: 'Lì xì gia đình', friends: 'Lì xì hội bạn', office: 'Lì xì công ty', kindness: 'Tết trao yêu thương' };
        // Tên tự điền thì đổi theo mức lộc; tên chủ phòng tự gõ thì giữ
        if (roomName && (!roomName.value.trim() || Object.values(names).includes(roomName.value))) roomName.value = names[kind];
        document.querySelectorAll('.prize-presets button').forEach(b => b.setAttribute('aria-pressed', String(b.id === 'preset-' + kind)));
        Sound.play('click');
    },

    // ==================== CREATE ROOM ====================
    async createRoom() {
        const name = document.getElementById('host-room-name').value.trim();
        if (!name) { this.showToast('Vui lòng nhập tên phòng', 'error'); Sound.play('error'); return; }
        const prizes = this.readPrizes('prize-list');
        if (prizes.some(p => +p.weight.toFixed(2) !== p.weight)) return this.showToast('Tỉ lệ chỉ nhận tối đa 2 chữ số thập phân.', 'error');
        if (prizes.some(p => p.value > 1e9 || p.weight < .01)) return this.showToast('Giá trị tối đa 1 tỷ đồng, tỉ lệ tối thiểu 0,01%.', 'error');
        if (prizes.length < 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; }
        if (prizes.some(p => !Number.isFinite(p.weight) || p.weight <= 0 || p.weight > 100)) { this.showToast('Mỗi xác suất phải lớn hơn 0% và không quá 100%', 'error'); Sound.play('error'); return; }
        if (prizes.reduce((sum, p) => sum + Math.round(p.weight * 100), 0) !== 10000) { this.showToast('Tổng xác suất giải thưởng phải bằng 100%', 'error'); Sound.play('error'); return; }
        const mt = parseInt(document.getElementById('host-max-turns').value) || 1;
        if (mt < 1 || mt > 10) { this.showToast('Số lượt chơi phải từ 1 đến 10', 'error'); Sound.play('error'); return; }
        const removePrizeOnWin = document.getElementById('host-remove-prize').checked;
        const greeting = (document.getElementById('host-greeting').value || '').trim();
        const timerHours = parseInt(document.getElementById('host-timer').value) || 0;
        const openAt = window.HenGio.read();
        if (openAt === null) return;
        const room = {
            name, mode: this.selectedMode, prizes, maxTurns: mt, removePrizeOnWin, greeting, timerHours, openAt,
            requireApproval: document.getElementById('host-approval').checked,
            googleOnly: document.getElementById('host-google').checked
        };
        // Số bao muốn tung: hết bao là hết. Xoá trống thì ai vào cũng bốc được. Mỗi giải trúng một lần thì số giải đã là số bao.
        const soBao = Math.floor(Number(document.getElementById('pn-so-nguoi').value) || 0);
        if (soBao > 400) return this.showToast('Mỗi phòng tung tối đa 400 bao.', 'error');
        if (soBao > 0 && !removePrizeOnWin) room.limit = soBao;
        if (!navigator.onLine) return this.showToast('Cần có mạng để tạo phòng.', 'error');
        this.showToast('Đang tạo phòng...');
        const btn = document.getElementById('btn-create-room');
        if (btn) btn.disabled = true;
        try {
            const created = await Storage.createRoom(room);
            window.Dem?.ghi('tao-phong');
            void Storage.saveCreatedRoom(this.currentUser.uid, created.code, name);
            this.currentRoom = created; window.HenGio.reset(); setTimeout(() => Vfx.celebrate(2, { x: innerWidth / 2, y: innerHeight * .4 }), 260); this.showToast('Tạo phòng thành công! 🎉', 'success'); this.showDashboard();
        } catch (error) {
            console.error('createRoom error:', error);
            window.Dem?.hong('tao-phong', error);
            this.showToast(error.message || 'Không tạo được phòng. Kiểm tra kết nối Firebase.', 'error');
        } finally {
            if (btn) btn.disabled = false;
        }
    },

    // ==================== DASHBOARD ====================
    showDashboard() {
        const r = this.currentRoom; if (!r || r.ownerId !== auth.currentUser?.uid) return;
        this.switchTab('tab-players', document.getElementById('dtab-btn-players'));
        tabState.setItem('lixi-recent-' + r.ownerId, r.code);
        document.getElementById('dashboard-room-name').textContent = r.name;
        this.showRoomCode(r.code);
        document.querySelector('#screen-host-dashboard .host-live-note').textContent = r.fair
            ? (r.requireApproval ? 'Duyệt từng người một lần. Sau đó bạn có thể đóng web.' : 'Bạn có thể đóng web. Phòng vẫn tự ghi nhận lượt chơi.')
            : 'Phòng cũ cần mở màn hình quản lý để xác nhận từng lượt.';
        for (const id of ['btn-reset-room', 'btn-delete-room']) document.getElementById(id).hidden = !!r.fair;
        this._settingsDirty = false;
        // Separate listener for bankInfos — keeps QR images out of room data stream
        if (this._bankInfoListener) { Storage.offBankInfoChange(this._bankInfoListener); }
        this._bankInfos = []; this._bankInfoListener = r.code;
        Storage.onBankInfoChange(r.code, infos => {
            if (this.currentRoom?.code !== r.code) return;
            this._bankInfos = infos;
            this.renderBankInfos(this.currentRoom);
            this.renderRoomHistory(this.currentRoom);
        });
        this._lastPlayerCount = -1; // lần vẽ đầu không báo, từ đó có ai vào là báo, kể cả người đầu tiên
        this._lastHistoryLen = 0;
        this._dashboardVersion = null;
        this._expiryCloseRequested = null;
        clearInterval(this._clock);
        this._clock = setInterval(() => this.updateCountdown(), 10000);
        this.updateCountdown();
        this.refreshDashboard(r); this.showScreen('screen-host-dashboard');
        this.dashboardListener = r.code; Storage.onRoomChange(r.code, d => { this.currentRoom = d; this.refreshDashboard(d); window.Tv?.update(d); });
    },
    showRoomCode(code) {
        const box = document.getElementById('dashboard-room-code');
        box.setAttribute('role', 'img'); box.setAttribute('aria-label', [...code].join(' '));
        box.replaceChildren(...[...code].map(digit => { const tile = document.createElement('span'); tile.textContent = digit; return tile; }));
    },
    refreshDashboard(r) {
        if (!r.fair) this.processPendingDraws(r);
        const pl = r.players || [], h = r.history || [];
        Giai.tinPhong(r);
        const version = [r.name, r.isOpen, r.createdAtMs, r.openAtMs, pl.length, h.length, JSON.stringify(r.admissions), r.maxTurns, r.mode, r.greeting, r.timerHours, r.removePrizeOnWin, r.limit, JSON.stringify(r.prizes)].join('|');
        if (version === this._dashboardVersion) return;
        this._dashboardVersion = version;
        document.getElementById('dashboard-room-name').textContent = r.name;
        document.getElementById('room-guard').textContent = [
            r.requireApproval && 'Chủ phòng duyệt người chơi',
            r.googleOnly && 'Chỉ nhận tài khoản Google',
            r.removePrizeOnWin && ('Còn ' + r.prizes.length + ' giải'),
            [...this.nghiNgo(r).values()].some(t => t.startsWith('Trùng tên')) && '⚠ Có hai lượt trùng tên, xem mục Nhận thưởng trước khi trao'
        ].filter(Boolean).join('  ·  ');
        // Host notification: new player joined
        if (this._lastPlayerCount >= 0 && pl.length > this._lastPlayerCount) {
            const newest = pl[pl.length - 1];
            this.showToast('\ud83d\udc64 ' + (newest.name || 'Ai đó') + ' vừa tham gia!');
            Sound.play('mo');
        }
        this._lastPlayerCount = pl.length;
        // Host notification: big win
        if (h.length > 0) {
            const last = h[h.length - 1];
            // Đang chiếu TV thì để TV báo, khỏi lộ giải trước
            if (this._lastHistoryLen && h.length > this._lastHistoryLen && Giai.bac(last.value, r.initialPrizes || r.prizes) >= 3 && !window.Tv?.open) {
                this.showToast(last.playerName + ' trúng đậm ' + last.prizeName + '! Chủ phòng thở đều nhé.');
                Sound.play('bigwin'); Vfx.rain('xu', 30, 1.6);
            }
        }
        this._lastHistoryLen = h.length;
        // Check expiry
        void this.closeExpired(r);
        document.getElementById('stat-players').textContent = pl.length;
        const bao = document.getElementById('stat-played');
        bao.textContent = r.limit ? h.length + '/' + r.limit : h.length;
        bao.nextElementSibling.textContent = r.limit ? 'Bao đã bốc' : 'Đã chơi';
        document.getElementById('btn-them-bao').hidden = !r.limit || r.limit >= 400;
        document.getElementById('stat-total').textContent = this.formatMoney(h.reduce((s, x) => s + (x.value > 0 ? x.value : 0), 0));
        const ptb = document.getElementById('players-tbody'), pe = document.getElementById('players-empty');
        if (!pl.length) { ptb.innerHTML = ''; pe.style.display = 'block'; }
        else {
            pe.style.display = 'none';
            const counts = new Map();
            h.forEach(item => counts.set(item.uid, (counts.get(item.uid) || 0) + 1));
            ptb.innerHTML = pl.map((p, i) => {
                const total = r.maxTurns + (r.members?.[p.uid]?.extraTurns || 0);
                const left = Math.max(0, total - (counts.get(p.uid) || 0));
                const mustApprove = r.requireApproval && p.uid !== r.ownerId;
                const allowed = !mustApprove || r.admissions?.[p.uid] === true;
                const badge = left > 0 ? '<span class="badge badge-green">Còn lượt</span>' : '<span class="badge badge-red">Hết lượt</span>';
                const action = mustApprove && !(r.fair && allowed) ? '<button class="btn btn-sm btn-outline" data-approve="' + i + '">' + (allowed ? 'Tạm chặn' : 'Duyệt') + '</button>' : badge;
                return '<tr><td>' + (i + 1) + '</td><td>' + this.playerLabel(p.name, p.uid) + '</td><td>' + (allowed ? left + '/' + total : 'Chờ duyệt') + '</td><td>' + action + '</td></tr>';
            }).join('');
            ptb.querySelectorAll('[data-approve]').forEach(button => {
                button.onclick = async () => {
                    const uid = pl[Number(button.dataset.approve)].uid;
                    button.disabled = true;
                    try {
                        if (r.fair) await Fair.entry(r.code, uid).update({ approved: true });
                        else await Storage.roomRef(r.code).child('admissions/' + uid).set(!r.admissions?.[uid]);
                    }
                    catch { button.disabled = false; this.showToast('Không đổi được quyền vào phòng.', 'error'); }
                };
            });
        }
        this.renderRoomHistory(r);
        this.updateCountdown();
        this.updateRoomStatusUI(r);
        window.HenGio.dashboard(r);
        this.populateSettings(r);
        this.renderLeaderboard(r);
        this.renderBankInfos(r);
    },
    /** Ai có vẻ bốc hai lần: hai lượt cùng tên, hay hai người dùng máy giống hệt nhau (mở ẩn danh trên một máy).
     *  Chỉ là lời nhắc cho chủ phòng: cả nhà xài máy cùng loại cũng là chuyện thường. Trả về Map uid → lời nhắc. */
    nghiNgo(r) {
        const may = new Map((r.players || []).map(p => [p.uid, p.may])), nhom = new Map(), nhac = new Map();
        for (const x of r.history || []) {
            for (const khoa of ['t:' + x.playerName.trim().toLocaleLowerCase('vi'), may.get(x.uid) && 'm:' + may.get(x.uid)]) {
                if (khoa) nhom.set(khoa, (nhom.get(khoa) || new Map()).set(x.uid, x.playerName));
            }
        }
        for (const [khoa, ai] of nhom) {
            if (ai.size < 2) continue;
            for (const uid of ai.keys()) {
                const khac = [...ai].filter(([id]) => id !== uid).map(([id, ten]) => ten + ' (#' + id.slice(-6) + ')').join(', ');
                nhac.set(uid, (khoa[0] === 't' ? 'Trùng tên với ' : 'Cùng loại máy với ') + khac);
            }
        }
        return nhac;
    },
    playerLabel(name, uid) {
        return this.esc(name) + ' ' + this.playerTag(name, uid);
    },
    playerTag(name, uid) {
        // Hai người trùng tên thì làm nổi mã, chủ phòng khỏi trao nhầm.
        const trung = (this.currentRoom?.history || []).some(h => h.uid !== uid && h.playerName === name);
        return '<small class="player-tag' + (trung ? ' trung' : '') + '">#' + this.esc(String(uid || '').slice(-6)) + '</small>';
    },
    // Mỗi lượt một khối hai, ba dòng, gom theo ngày. Trạng thái trao và thông tin nhận là hai chuyện khác nhau:
    // chỉ phần chủ phòng đã đánh dấu mới ghi "Đã trao" (phòng cũ 6 số không có dấu nên không ghi).
    renderRoomHistory(r) {
        const h = r.history || [];
        const list = document.getElementById('history-list'), he = document.getElementById('history-empty');
        he.style.display = h.length ? 'none' : 'block';
        const byUid = new Map(this._bankInfos.filter(b => b?.uid).map(b => [b.uid, b]));
        let ngayTruoc = '';
        list.innerHTML = h.slice().reverse().map(x => {
            const luc = new Date(x.time);
            const ngay = luc.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
            const gio = luc.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            const info = byUid.get(x.uid), tien = x.value > 0;
            const daTrao = tien && info?.paid && !(info.time && x.time > info.time);
            const coThongTin = info && !info.paid, mo = tien || coThongTin;
            const trangThai = tien && r.fair ? `<span class="hs-trao${daTrao ? ' xong' : ''}">${daTrao ? 'Đã trao' : 'Chưa trao'}</span>` : '';
            const nhan = daTrao ? '' : coThongTin ? '<span class="hs-nhan co">Xem thông tin nhận ›</span>' : tien ? '<span class="hs-nhan">Chưa có thông tin nhận</span>' : '';
            const dau = ngay === ngayTruoc ? '' : `<li class="hs-ngay">${ngay}</li>`;
            ngayTruoc = ngay;
            const the = mo ? 'button type="button"' : 'div';
            return `${dau}<li><${the} class="hs-dong" data-uid="${this.escAttr(x.uid)}">
                <span class="hs-ten">${this.esc(x.playerName)}</span>
                <span class="badge hs-giai ${x.value > 100000 ? 'badge-gold' : 'badge-green'}">${this.esc(x.prizeName)}</span>
                <span class="hs-ai">${this.playerTag(x.playerName, x.uid)}<span class="hs-gio">${gio}</span>${trangThai}</span>
                ${nhan}
            </${mo ? 'button' : 'div'}></li>`;
        }).join('');
        list.querySelectorAll('button.hs-dong').forEach(dong => dong.addEventListener('click', () => this.moTraThuong(dong.dataset.uid)));
    },
    // Tới ngăn Nhận thưởng, đúng thẻ của người đó (không có thì người đầu tiên còn chờ).
    moTraThuong(uid) {
        this.switchTab('tab-payment', document.getElementById('dtab-btn-payment'));
        const the = uid ? document.querySelector('#bank-info-viewer .payment-card[data-uid="' + CSS.escape(uid) + '"]')
            : document.querySelector('#bank-info-viewer .payment-card:not(.da-trao)');
        (the || document.getElementById('tab-payment')).scrollIntoView({ block: 'center' });
        if (uid && the) { the.classList.add('vua-mo'); setTimeout(() => the.classList.remove('vua-mo'), 2500); }
    },
    processPendingDraws(room) {
        const uid = this.currentUser?.uid || window.auth.currentUser?.uid;
        if (!room || !uid || room.ownerId !== uid) return;
        Object.entries(room.members || {}).forEach(([playerUid, member]) => {
            const pending = member?.pendingDraw;
            if (!pending?.requestId) return;
            const key = room.code + ':' + playerUid + ':' + pending.requestId;
            if (this._drawProcessing.has(key)) return;
            this._drawProcessing.add(key);
            this._drawQueue = this._drawQueue.catch(() => {}).then(() => Storage.completeDraw(room.code, playerUid, pending.requestId))
                .then(status => {
                    if (status === 'busy') this.schedulePendingDrawRetry(room);
                })
                .catch(error => {
                    console.error('Could not process pending draw:', error.code || error.message);
                    this.showToast('Không xác nhận được lượt chơi. Hãy thử lại.', 'error');
                    this.schedulePendingDrawRetry(room);
                })
                .finally(() => this._drawProcessing.delete(key));
        });
    },
    schedulePendingDrawRetry(room) {
        if (this._drawRetryTimer) return;
        this._drawRetryTimer = setTimeout(() => {
            this._drawRetryTimer = null;
            if (this.currentRoom?.code === room.code) this.processPendingDraws(this.currentRoom);
        }, 500);
    },
    updateCountdown() {
        const room = this.currentRoom;
        const label = document.getElementById('room-countdown');
        label.hidden = !room?.timerHours || !!window.HenGio?.pending(room);
        if (label.hidden) return;
        const minutes = Math.ceil(((room.openAtMs || room.createdAtMs) + room.timerHours * 3600000 - this.serverNow()) / 60000);
        label.textContent = minutes <= 0 ? 'Đã hết hạn' : 'Còn ' + (minutes >= 60 ? Math.floor(minutes / 60) + ' giờ ' : '') + minutes % 60 + ' phút';
        if (minutes <= 0) void this.closeExpired(room);
    },
    updateRoomStatusUI(r) {
        const s = document.getElementById('room-status'), t = document.getElementById('room-status-text'), b = document.getElementById('btn-toggle-room');
        if (r.isOpen) { s.className = 'room-status open'; t.textContent = window.HenGio?.pending(r) ? 'Chờ giờ mở' : 'Đang mở'; b.textContent = 'Khoá phòng'; }
        else { s.className = 'room-status closed'; t.textContent = 'Đã khoá'; b.textContent = 'Mở phòng'; }
    },
    switchTab(tabId, btn) {
        const card = btn.closest('.glass-card');
        card.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        card.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        btn.classList.add('active'); document.getElementById(tabId).classList.add('active'); Sound.play('click');
    },
    async toggleRoom() {
        if (!this.currentRoom) return;
        const next = !this.currentRoom.isOpen;
        try { await Storage.setRoomOpen(this.currentRoom.code, next); this.currentRoom.isOpen = next; this.updateRoomStatusUI(this.currentRoom); this.showToast(next ? 'Phòng đã mở' : 'Phòng đã khoá'); Sound.play('click'); }
        catch (e) { this.showToast(e.message || 'Không đổi được trạng thái phòng.', 'error'); }
    },
    // Hộp hỏi lại theo giao diện của trang, thay cho confirm() của trình duyệt
    // Phòng đặt số bao thì nói luôn còn mấy bao, để ai nấy bốc cho lẹ.
    conBao(room) { const con = room.limit - room.history.length; return room.limit && con > 0 ? ' · phòng còn <strong>' + con + '</strong> bao' : ''; },
    /** Cả nhà bốc được gì, ai may nhất. `het`: người tới muộn, hết bao rồi. */
    caNha(room, het = false) {
        document.querySelector('dialog.ca-nha')?.close();
        const ai = new Map();
        for (const x of room.history || []) {
            const o = ai.get(x.uid) || ai.set(x.uid, { ten: x.playerName, tien: 0, qua: [] }).get(x.uid);
            o.tien += x.value || 0; if (x.prizeValue === 0 && this.laQua(x)) o.qua.push(x.prizeName);
        }
        const hang = [...ai].sort(([, a], [, b]) => b.tien - a.tien || b.qua.length - a.qua.length), dinh = hang[0]?.[1].tien || 0;
        const box = document.createElement('dialog');
        box.className = 'festival-dialog ca-nha';
        box.innerHTML = '<h2></h2><p></p><ol></ol><form method="dialog"><button class="btn btn-gold btn-block">Đóng</button></form>';
        box.querySelector('h2').textContent = het ? 'Hết bao mất rồi!' : 'Cả nhà bốc được';
        box.querySelector('p').textContent = (room.limit ? 'Đã bốc ' + room.history.length + '/' + room.limit + ' bao' : 'Đã bốc ' + room.history.length + ' bao')
            + (het ? '. Hẹn bạn đợt lì xì sau nha, còn giờ xem ai may nhất:' : '');
        const toi = this.currentUser?.uid;
        box.querySelector('ol').replaceChildren(...hang.map(([uid, o]) => {
            const li = document.createElement('li'), ten = document.createElement('span'), duoc = document.createElement('b');
            ten.textContent = o.ten + (uid === toi ? ' (bạn)' : '');
            if (dinh && o.tien === dinh) { li.className = 'nhat'; ten.append(Object.assign(document.createElement('small'), { textContent: 'May nhất' })); }
            duoc.textContent = [o.tien ? this.formatMoney(o.tien) : '', ...o.qua].filter(Boolean).join(' + ') || 'Lời chúc';
            li.append(ten, duoc); return li;
        }));
        if (dinh && ai.get(toi)?.tien === dinh) {
            const tung = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn-outline btn-block ca-nha-tung', textContent: 'Bạn may nhất, tung lại một đợt' });
            tung.onclick = () => { box.close(); Giat.open(); };
            box.querySelector('form').before(tung);
        }
        box.addEventListener('close', () => { box.remove(); if (het) this.showScreen('screen-home'); });
        document.body.append(box); box.showModal();
    },
    async xemCaNha() {
        const nut = document.getElementById('result-ca-nha'); nut.disabled = true;
        const room = await Storage.getRoom(this.currentRoom.code);
        nut.disabled = false;
        if (room) this.caNha(room); else this.showToast('Chưa đọc được phòng. Kiểm tra mạng rồi bấm lại.', 'error');
    },
    ask(message, yes) {
        const box = document.createElement('dialog');
        box.className = 'festival-dialog hoi-lai';
        box.innerHTML = '<img src="art/3d/dau-soc.webp?v=gam1" width="380" height="338" alt=""><p></p><form method="dialog"><button class="btn btn-outline" value="">Để sau</button><button class="btn btn-gold" value="ok"></button></form>';
        box.querySelector('p').textContent = message;
        box.querySelector('[value="ok"]').textContent = yes;
        document.body.append(box);
        box.showModal();
        return new Promise(resolve => box.addEventListener('close', () => { box.remove(); resolve(box.returnValue === 'ok'); }, { once: true }));
    },
    // Chạm ảnh nhỏ để xem lớn; chạm lần nữa phóng gấp đôi rồi kéo xem
    zoom(canvas, title) {
        const box = document.createElement('dialog');
        box.className = 'xem-lon';
        box.setAttribute('aria-label', title);
        box.innerHTML = '<div class="xem-lon-khung"><img alt=""></div><p>Chạm ảnh để phóng to hoặc thu lại</p><button type="button" class="btn btn-gold">Đóng</button>';
        const img = box.querySelector('img');
        img.src = canvas.toDataURL('image/png'); img.alt = canvas.getAttribute('aria-label') || title;
        img.onclick = () => box.classList.toggle('to');
        box.querySelector('button').onclick = () => box.close();
        box.addEventListener('close', () => box.remove());
        document.body.append(box);
        box.showModal();
    },
    async resetRoom() {
        if (!this.currentRoom || !await this.ask('Đặt lại phòng sẽ xoá các lượt chơi, người tham gia và thông tin nhận thưởng trong phòng. Tiếp tục?', 'Đặt lại')) return;
        try { await Storage.resetRoom(this.currentRoom.code); this.showToast('Đã đặt lại phòng'); Sound.play('click'); }
        catch (e) { this.showToast(e.message || 'Không thể reset phòng.', 'error'); }
    },
    async deleteRoom() {
        if (!this.currentRoom || !await this.ask('Xoá phòng vĩnh viễn? Không lấy lại được đâu.', 'Xoá phòng')) return;
        try { Storage.offRoomChange(this.currentRoom.code); this.dashboardListener = null; await Storage.deleteRoom(this.currentRoom.code); this.currentRoom = null; State.clear(); this.showScreen('screen-home'); this.showToast('Đã xoá phòng'); }
        catch (e) { this.showToast(e.message || 'Không thể xóa phòng.', 'error'); }
    },
    copyRoomCode() { if (!this.currentRoom) return; navigator.clipboard.writeText(this.currentRoom.code).then(() => this.showToast('Đã sao chép: ' + this.currentRoom.code)).catch(() => this.showToast('Mã: ' + this.currentRoom.code)); Sound.play('click'); },
    getRoomURL() { const base = window.location.origin + window.location.pathname; return base + '?room=' + this.currentRoom.code; },
    async loadQR() {
        if (typeof QRCode !== 'undefined') return;
        await (this._qrPromise ||= new Promise(resolve => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
            script.crossOrigin = 'anonymous';
            script.integrity = 'sha384-3zSEDfvllQohrq0PHL1fOXJuC/jSOO34H46t6UQfobFOmxE5BpjjaIJY5F2/bMnU';
            script.onload = resolve;
            script.onerror = () => { this._qrPromise = null; resolve(); }; // mất mạng thì lần sau tải lại
            document.head.append(script);
        }));
    },
    async showQRCode() {
        if (!this.currentRoom) return;
        const hen = document.getElementById('qr-hen'); hen.hidden = !window.HenGio.pending(this.currentRoom);
        hen.textContent = hen.hidden ? '' : 'Mở bao lúc ' + window.HenGio.when(this.currentRoom.openAtMs);
        const container = document.getElementById('qr-code'); container.innerHTML = '';
        await this.loadQR();
        if (!this.currentRoom) return;
        if (typeof QRCode !== 'undefined') {
            new QRCode(container, { text: this.getRoomURL(), width: 220, height: 220, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.H });
        } else { const note = document.createElement('p'); note.className = 'text-muted'; note.style.wordBreak = 'break-all'; note.textContent = 'Chưa vẽ được mã QR. Gửi link này cho cả nhà: ' + this.getRoomURL(); container.append(note); }
        document.getElementById('qr-modal').classList.add('active'); Sound.play('click');
    },
    async themBao() {
        const { code, limit } = this.currentRoom || {};
        const moi = Math.min(400, limit + 5);
        if (!limit || !await this.ask('Tung thêm ' + (moi - limit) + ' bao? Phòng sẽ có ' + moi + ' bao và không giảm lại được.', 'Thêm bao')) return;
        try { await Fair.addBags(code, moi, this.currentRoom.name); this.showToast('Đã thêm, phòng có ' + moi + ' bao.', 'success'); Sound.play('xu'); }
        catch { this.showToast('Chưa thêm được. Kiểm tra mạng rồi thử lại.', 'error'); }
    },
    async shareRoom() {
        if (!this.currentRoom) return;
        const url = this.getRoomURL();
        const text = '\ud83e\udde7 Tham gia phòng Lì Xì "' + this.currentRoom.name + '"! Mã: ' + this.currentRoom.code
            + (window.HenGio.pending(this.currentRoom) ? '. Mở bao lúc ' + window.HenGio.when(this.currentRoom.openAtMs) : '')
            + (this.currentRoom.limit ? '. Tung ' + this.currentRoom.limit + ' bao, ai nhanh thì được!' : '');
        if (navigator.share) { try { await navigator.share({ title: 'Lì Xì May Mắn', text, url }); } catch (e) { } }
        else try { await navigator.clipboard.writeText(text + '\n' + url); this.showToast('Đã chép link. Dán vào nhóm Zalo cho cả nhà.'); }
        catch { this.showQRCode(); } // trình duyệt không cho chép thì đưa mã QR
        Sound.play('click');
    },
    async shareResultCard() {
        if (!this.currentRoom) return;
        const button = document.getElementById('btn-share-result');
        if (button) { button.disabled = true; button.setAttribute('aria-busy', 'true'); }
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 1080; canvas.height = 1350;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Thiết bị không hỗ trợ tạo ảnh thiệp.');
            await Promise.all([document.fonts?.load('900 80px "Phudu"', 'Khoe lộc đầu năm 100.000đ'), document.fonts?.load('600 40px "Be Vietnam Pro"', 'vừa rinh về')]).catch(() => {});
            const picture = src => { const image = new Image(); image.src = 'art/3d/' + src + '.webp'; return image.decode().then(() => image, () => null); };
            const [goat, drum, left, right] = await Promise.all(['de-vui', 'trong', 'canh-mai', 'canh-dao'].map(picture));
            const playerName = String(this.currentPlayer || 'Bạn').slice(0, 32);
            const prize = document.getElementById('result-prize')?.textContent?.trim() || 'Lộc đầu năm';
            const display = '"Phudu", sans-serif', body = '"Be Vietnam Pro", Arial, sans-serif';
            const line = (text, y, size, font, color, max = 900) => {
                ctx.fillStyle = color;
                do { ctx.font = font.replace('$', size); size -= 4; } while (ctx.measureText(text).width > max && size > 26);
                ctx.fillText(text, 540, y, max);
            };
            const gold = (top, bottom) => { const g = ctx.createLinearGradient(0, top, 0, bottom); [[0, '#fff3c4'], [.4, '#ffd263'], [.75, '#f5a92a'], [1, '#ffcf6a']].forEach(stop => g.addColorStop(...stop)); return g; };
            const ground = ctx.createRadialGradient(540, 760, 60, 540, 700, 960);
            ground.addColorStop(0, '#f0402c'); ground.addColorStop(.35, '#bb0f1a'); ground.addColorStop(1, '#420408');
            ctx.fillStyle = ground; ctx.fillRect(0, 0, 1080, 1350);
            if (drum) { ctx.globalAlpha = .9; ctx.drawImage(drum, 130, 430, 820, 820); ctx.globalAlpha = 1; }
            if (left) ctx.drawImage(left, -190, -70, 620, 620 * left.naturalHeight / left.naturalWidth);
            if (right) ctx.drawImage(right, 660, -70, 620, 620 * right.naturalHeight / right.naturalWidth);
            if (goat) ctx.drawImage(goat, 135, 455, 810, 810 * goat.naturalHeight / goat.naturalWidth);
            const shade = ctx.createLinearGradient(0, 1080, 0, 1350);
            shade.addColorStop(0, '#42040800'); shade.addColorStop(.55, '#420408e6'); shade.addColorStop(1, '#420408');
            ctx.fillStyle = shade; ctx.fillRect(0, 1080, 1080, 270);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.shadowColor = '#2a0206b3'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 7;
            line('Khoe lộc đầu năm', 118, 96, '900 $px ' + display, gold(70, 160), 700);
            ctx.beginPath(); ctx.roundRect(110, 205, 860, 270, 44); ctx.fillStyle = '#fff6e6'; ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.lineWidth = 5; ctx.strokeStyle = gold(205, 475); ctx.stroke();
            line(playerName + ' vừa rinh về', 264, 38, '600 $px ' + body, '#3a0d0a', 780);
            line(prize, 372, 168, '900 $px ' + display, '#c20f19', 780);
            line(String(this.currentRoom.name || 'Phòng lì xì').slice(0, 42), 1246, 56, '900 $px ' + display, gold(1215, 1280));
            line('Tết Đinh Mùi 2027', 1302, 30, '600 $px ' + body, '#fff0d2');
            ctx.lineWidth = 6; ctx.strokeStyle = gold(0, 1350); ctx.beginPath(); ctx.roundRect(24, 24, 1032, 1302, 40); ctx.stroke();
            const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            if (!blob) throw new Error('Không thể xuất thiệp lúc này.');
            const fileName = 'li-xi-may-man.png';
            const shareText = playerName + ' vừa nhận lộc ở ' + this.currentRoom.name + '!';
            const file = typeof File === 'function' ? new File([blob], fileName, { type: 'image/png' }) : null;
            if (file && navigator.share && navigator.canShare?.({ files: [file] })) {
                await navigator.share({ files: [file], title: 'Thiệp lì xì may mắn', text: shareText });
            } else {
                const url = URL.createObjectURL(blob), link = document.createElement('a');
                link.href = url; link.download = fileName; link.click();
                setTimeout(() => URL.revokeObjectURL(url), 30000);
                this.showToast('Đã tạo thiệp. Ảnh đang được tải xuống!');
            }
            Sound.play('click');
        } catch (error) {
            if (error.name !== 'AbortError') this.showToast(error.message || 'Không tạo được thiệp.', 'error');
        } finally {
            if (button) { button.disabled = false; button.removeAttribute('aria-busy'); }
        }
    },
    renderLeaderboard(r) {
        const h = r.history || [], ll = document.getElementById('leaderboard-list'), le = document.getElementById('leaderboard-empty');
        if (!h.length) { ll.innerHTML = ''; le.style.display = 'block'; return; }
        le.style.display = 'none';
        const map = new Map();
        h.forEach(x => {
            const row = map.get(x.uid) || { name: x.playerName, total: 0, count: 0 };
            row.total += Math.max(0, Number(x.value) || 0);
            row.count++;
            if (x.prizeValue === 0 && this.laQua(x)) row.qua = [...(row.qua || []), x.prizeName];
            map.set(x.uid, row);
        });
        const sorted = [...map].sort((a, b) => b[1].total - a[1].total);
                ll.innerHTML = sorted.map(([uid, d], i) => '<div class="leaderboard-item' + (i < 3 ? ' top-' + (i + 1) : '') + '"><span class="lb-rank">' + (i + 1) + '</span><span class="lb-name">' + this.playerLabel(d.name, uid) + '</span><span class="lb-value">' + [d.total || !d.qua ? this.formatMoney(d.total) : '', this.esc((d.qua || []).join(', '))].filter(Boolean).join(' + ') + ' (' + d.count + ' lượt)</span></div>').join('');
    },
    renderBankInfos(r) {
        const viewer = document.getElementById('bank-info-viewer');
        if (!viewer) return;
        const infos = this._bankInfos.filter(info => info && typeof info === 'object');
        const byUid = new Map(infos.filter(info => info.uid).map(info => [info.uid, info]));
        const awards = new Map();
        for (const entry of r?.history || []) {
            if (!this.laQua(entry) || !entry.uid) continue;
            if (!awards.has(entry.uid)) awards.set(entry.uid, []);
            awards.get(entry.uid).push(entry);
        }
        // Đã trúng chưa phải đã trao: chỉ tính đã trao phần chủ phòng đã đánh dấu (phòng cũ 6 số không có dấu nên không hiện).
        const tien = document.getElementById('stat-tien');
        if (tien && !(tien.hidden = !(r?.fair && [...awards.values()].some(list => list.some(entry => entry.value > 0))))) {
            let daTrao = 0, conLai = 0;
            for (const [uid, list] of awards) {
                const dau = byUid.get(uid);
                for (const entry of list) if (dau?.paid && !(dau.time && entry.time > dau.time)) daTrao += entry.value; else conLai += entry.value;
            }
            document.getElementById('stat-given').textContent = this.formatMoney(daTrao);
            document.getElementById('stat-owed').textContent = this.formatMoney(conLai);
            tien.querySelector('.stat-xem').textContent = (conLai ? 'Xem ai đang chờ' : 'Xem các khoản đã trao') + ' ›';
        }
        const winners = [...awards.keys()];
        // Phòng 7 số có dấu "đã trao"; phòng cũ 6 số chỉ biết ai đã gửi thông tin.
        const fair = !!r?.fair;
        // Trúng thêm sau khi đã trao (phòng nhiều lượt) thì phần đó vẫn còn phải trao.
        const sau = uid => awards.get(uid).filter(entry => !byUid.get(uid).time || entry.time > byUid.get(uid).time);
        const later = uid => sau(uid).reduce((sum, entry) => sum + entry.value, 0);
        const waiting = winners.filter(uid => fair ? !byUid.get(uid)?.paid || (byUid.get(uid).time && sau(uid).length) : !byUid.has(uid)).length;
        const tabBtn = document.getElementById('dtab-btn-payment');
        tabBtn.innerHTML = 'Nhận thưởng' + (waiting ? ' <span class="payment-badge">' + waiting + '</span>' : '');
        if (!winners.length && !infos.length) {
            viewer.innerHTML = '<div class="payment-empty"><p>Chưa có ai trúng tiền hay quà</p></div>';
            return;
        }

        const summaryHtml = `
            <div class="payment-summary">
                <div class="payment-stat ps-green">
                    <span class="ps-num">${winners.length - waiting}</span>
                    <span class="ps-label">${fair ? 'Đã trao' : 'Có thông tin'}</span>
                </div>
                <div class="payment-stat ps-orange">
                    <span class="ps-num">${waiting}</span>
                    <span class="ps-label">${fair ? 'Chờ trao' : 'Chưa có thông tin'}</span>
                </div>
                <div class="payment-stat ps-blue">
                    <span class="ps-num">${winners.length}</span>
                    <span class="ps-label">Tổng người trúng</span>
                </div>
            </div>`;

        const nhac = this.nghiNgo(r);
        const cardsHtml = winners.map(uid => {
            const info = byUid.get(uid);
            const playerPrizes = awards.get(uid);
            const playerName = playerPrizes[0].playerName;
            const totalValue = playerPrizes.reduce((s, h) => s + (h.value || 0), 0);
            const prizeNames = this.esc(this.prizeNames(playerPrizes));
            const mark = fair ? `${nhac.has(uid) ? `<p class="nghi-ngo">⚠ ${this.esc(nhac.get(uid))}. Nếu nghi một người bốc hai lần thì hỏi lại trước khi trao.</p>` : ''}<button class="btn btn-sm btn-outline btn-block" data-trao="${this.escAttr(uid)}">${info ? 'Đã trao, xoá số tài khoản' : 'Đánh dấu đã trao'}</button>` : '';

            if (info?.paid) {
                const more = info.time ? sau(uid).length : 0, moreMoney = more ? later(uid) : 0;
                const when = info.time ? new Date(info.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
                // Trúng thêm thì vẫn là thẻ đang chờ, để "Còn phải trao" dẫn tới được.
                return `<div class="payment-card payment-card-done${more ? '' : ' da-trao'}" data-uid="${this.escAttr(uid)}">
                    <div class="payment-card-header">
                        <div class="payment-card-name">${this.playerLabel(playerName, uid)}</div>
                        <span class="payment-status-badge ${more ? 'badge-pending' : 'badge-done'}">${more ? 'Trúng thêm' : '✓ Đã trao'}</span>
                    </div>
                    <div class="payment-card-prizes">
                        <span class="prize-tag">${prizeNames}</span>
                        <span class="prize-value">${totalValue ? this.formatMoney(totalValue) : 'Quà'}</span>
                    </div>
                    ${more ? `<p>Người này trúng thêm <b>${moreMoney ? this.formatMoney(moreMoney) : this.esc(sau(uid).map(e => e.prizeName).join(', '))}</b> sau lúc bạn đánh dấu.</p><button class="btn btn-sm btn-outline btn-block" data-trao="${this.escAttr(uid)}">Đã trao thêm phần này</button>` : ''}
                    <div class="payment-card-note">${when ? 'Bạn đánh dấu lúc ' + when + '. ' : ''}Phòng không còn giữ số tài khoản của người này.</div>
                    <button class="text-button" data-bo-trao="${this.escAttr(uid)}">Bấm nhầm, bỏ dấu</button>
                </div>`;
            }

            if (!info) {
                // Winner hasn't submitted payment info yet
                return `<div class="payment-card payment-card-pending" data-uid="${this.escAttr(uid)}">
                    <div class="payment-card-header">
                        <div class="payment-card-name">${this.playerLabel(playerName, uid)}</div>
                        <span class="payment-status-badge badge-pending">${fair ? 'Chưa trao' : 'Chưa có thông tin'}</span>
                    </div>
                    <div class="payment-card-prizes">
                        <span class="prize-tag">${prizeNames}</span>
                        <span class="prize-value">${totalValue ? this.formatMoney(totalValue) : 'Quà'}</span>
                    </div>
                    <div class="payment-card-note">Chưa gửi thông tin nhận. Có thể họ muốn nhận tận tay.</div>
                    ${mark}
                </div>`;
            }

            // Winner has submitted
            const time = new Date(info.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
            return `<div class="payment-card payment-card-done" data-uid="${this.escAttr(uid)}">
                <div class="payment-card-header">
                    <div class="payment-card-name">${this.playerLabel(playerName, uid)}</div>
                    <span class="payment-status-badge ${fair ? 'badge-pending' : 'badge-done'}">${fair ? 'Chưa trao' : 'Đã gửi thông tin'}</span>
                </div>
                <div class="payment-card-prizes">
                    <span class="prize-tag">${prizeNames}</span>
                    <span class="prize-value">${totalValue ? this.formatMoney(totalValue) : 'Quà'}</span>
                </div>
                <div class="payment-card-body">
                    <div class="payment-row">
                        <span class="payment-label">Ngân hàng</span>
                        <span class="payment-value">${this.esc(info.bankName || '—')}</span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">Số TK</span>
                        <span class="payment-value">
                            <strong>${this.esc(info.bankAccount || '—')}</strong>
                            ${info.bankAccount ? `<button class="copy-btn" data-action="copy-bank" data-value="${this.escAttr(info.bankAccount)}" >Chép</button>` : ''}
                        </span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">Chủ TK</span>
                        <span class="payment-value">${this.esc(info.bankHolder || '—')}</span>
                    </div>
                    <div class="payment-row">
                        <span class="payment-label">Gửi lúc</span>
                        <span class="payment-value" style="font-size:0.78rem;opacity:0.7">${time}</span>
                    </div>
                    ${this.getPlayerQR(info.uid, playerName) ? `<div class="payment-qr-wrap">
                        <img src="${this.escAttr(this.getPlayerQR(info.uid, playerName))}" class="payment-qr-img" alt="QR" data-action="show-qr" data-qr-uid="${this.escAttr(info.uid || '')}" data-qr-player="${this.escAttr(playerName)}" title="Bấm để xem to">
                        <div class="payment-qr-label">Mã QR chuyển khoản (bấm để xem to)</div>
                    </div>` : ''}
                    <div class="trao-nut">
                        ${Payout.vietqr({ bankName: info.bankName, bankAccount: info.bankAccount, amount: totalValue }) ? `<button class="btn btn-sm btn-gold btn-block" data-ma-chuyen="${this.escAttr(uid)}">Mã chuyển khoản ${playerPrizes.length > 1 ? 'cho ' + playerPrizes.length + ' lượt trúng' : this.formatMoney(totalValue)}</button>`
                            : info.bankAccount ? '<p class="payment-no-qr">Chưa tạo được mã cho ngân hàng này. Bạn chép số tài khoản để chuyển.</p>' : ''}
                        ${mark}
                    </div>
                </div>
            </div>`;
        }).join('');

        // Also show people who submitted but aren't in our winner list (edge case)
        const extraInfos = infos.filter(b => !awards.has(b.uid));
        const extraHtml = extraInfos.length ? '<div class="payment-extra-header">Dữ liệu cũ chưa xác minh. Hãy đối chiếu trực tiếp với người nhận.</div>' +
            extraInfos.map(b => {
                const time = new Date(b.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
                return `<div class="payment-card payment-card-done">
                    <div class="payment-card-header">
                        <div class="payment-card-name">${this.esc(b.playerName)}</div>
                        <span class="payment-status-badge badge-pending">Chưa đối chiếu</span>
                    </div>
                    <div class="payment-card-body">
                        <div class="payment-row"><span class="payment-label">NH</span><span class="payment-value">${this.esc(b.bankName || '—')}</span></div>
                        <div class="payment-row"><span class="payment-label">STK</span><span class="payment-value"><strong>${this.esc(b.bankAccount || '—')}</strong>${b.bankAccount ? `<button class="copy-btn" data-action="copy-bank" data-value="${this.escAttr(b.bankAccount)}">Chép</button>` : ''}</span></div>
                        <div class="payment-row"><span class="payment-label">Chủ TK</span><span class="payment-value">${this.esc(b.bankHolder || '—')}</span></div>
                        ${this.getPlayerQR(b.uid, b.playerName) ? `<div class="payment-qr-wrap"><img src="${this.escAttr(this.getPlayerQR(b.uid, b.playerName))}" class="payment-qr-img" alt="QR" data-action="show-qr" data-qr-uid="${this.escAttr(b.uid || '')}" data-qr-player="${this.escAttr(b.playerName)}"></div>` : ''}
                    </div>
                </div>`;
            }).join('') : '';

        viewer.innerHTML = summaryHtml + cardsHtml + extraHtml;
        viewer.querySelectorAll('[data-trao]').forEach(button => button.addEventListener('click', () => this.markPaid(button.dataset.trao, button)));
        viewer.querySelectorAll('[data-bo-trao]').forEach(button => button.addEventListener('click', () => this.unmarkPaid(button.dataset.boTrao, button)));
        viewer.querySelectorAll('[data-ma-chuyen]').forEach(button => button.addEventListener('click', () => this.showTransferQR(button.dataset.maChuyen)));
        viewer.querySelectorAll('[data-action="copy-bank"]').forEach(button => {
            button.addEventListener('click', () => this.copyText(button.dataset.value));
        });
        viewer.querySelectorAll('[data-action="show-qr"]').forEach(image => {
            image.addEventListener('click', () => this.showFullQR(this.getPlayerQR(image.dataset.qrUid, image.dataset.qrPlayer)));
        });
    },
    // Ghi dấu đã trao thay cho cả bản ghi, nên số tài khoản và ảnh QR mất ngay trong cùng một lần ghi.
    async markPaid(uid, button) {
        const code = this.currentRoom?.code, name = this.currentRoom?.history.find(entry => entry.uid === uid)?.playerName;
        const sent = this._bankInfos.some(info => info.uid === uid && !info.paid);
        const left = this.currentRoom && !this.isRoomExpired(this.currentRoom) && this.currentRoom.isOpen && this.currentRoom.prizes.length
            ? this.currentRoom.maxTurns + (this.currentRoom.members[uid]?.extraTurns || 0) - (this.currentRoom.members[uid]?.turnsUsed || 0) : 0;
        if (!code || !name || !await this.ask('Bạn đã trao lộc cho ' + name + ' (#' + uid.slice(-6) + ') rồi chứ?' + (left > 0 ? ' Họ còn ' + left + ' lượt chơi, có thể trúng thêm.' : '') + (sent ? ' Số tài khoản và ảnh QR của họ sẽ bị xoá khỏi phòng.' : ''), 'Đã trao')) return;
        button.disabled = true;
        try {
            await Fair.online(Fair.payout(code, uid).set({ uid, playerName: name, paid: true, at: Fair.now() }));
            this.showToast('Đã đánh dấu trao lộc cho ' + name + ' (#' + uid.slice(-6) + ').', 'success'); Sound.play('xu'); Sound.play('dung');
        } catch { button.disabled = false; this.showToast('Chưa đánh dấu được. Kiểm tra mạng rồi thử lại.', 'error'); }
    },
    async unmarkPaid(uid, button) {
        const code = this.currentRoom?.code, name = this.currentRoom?.history.find(entry => entry.uid === uid)?.playerName || 'người này';
        if (!code) return;
        button.disabled = true;
        try { await Fair.online(Fair.payout(code, uid).delete()); this.showToast('Đã bỏ dấu của ' + name + ' (#' + uid.slice(-6) + '). Người này gửi lại tài khoản được.'); }
        catch { button.disabled = false; this.showToast('Chưa bỏ dấu được. Kiểm tra mạng rồi thử lại.', 'error'); }
    },
    // Mã VietQR vẽ ngay trên máy chủ phòng, số tài khoản không gửi cho dịch vụ nào.
    async showTransferQR(uid) {
        const code = this.currentRoom?.code, info = this._bankInfos.find(item => item.uid === uid && !item.paid);
        if (!code || !info) return;
        await this.loadQR();
        if (typeof QRCode === 'undefined') { this.showToast('Chưa vẽ được mã QR. Kiểm tra mạng rồi thử lại.', 'error'); return; }
        if (this.currentRoom?.code !== code) return;
        const wins = this.currentRoom.history.filter(entry => entry.uid === uid && entry.value > 0);
        const modal = document.getElementById('qr-view-modal'), box = document.createElement('div'), frame = document.createElement('div');
        box.className = 'ma-chuyen'; frame.className = 'ma-chuyen-khung'; box.append(frame);
        const line = (tag, value, name) => { const node = document.createElement(tag); node.textContent = value; if (name) node.className = name; box.append(node); return node; };
        frame.setAttribute('role', 'img'); frame.setAttribute('aria-label', 'Mã chuyển khoản cho ' + info.bankHolder);
        const sum = line('strong', '', 'ma-chuyen-tien');
        line('b', info.bankHolder); line('span', info.bankName + ' · ' + info.bankAccount);
        // Trúng nhiều lượt thì có thể một phần đã trao từ trước, nên để chủ phòng chọn lượt, không tự cộng hết rồi thôi.
        const ticks = [];
        if (wins.length > 1) {
            const list = document.createElement('fieldset'), title = document.createElement('legend');
            list.className = 'ma-chuyen-luot'; title.textContent = 'Bỏ tích lượt đã trao'; list.append(title);
            for (const win of wins) {
                const label = document.createElement('label'), tick = document.createElement('input');
                tick.type = 'checkbox'; tick.checked = true; tick.onchange = () => draw(); ticks.push(tick);
                const at = win.time ? new Date(win.time).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
                label.append(tick, this.formatMoney(win.value) + (at ? ' · ' + at : '')); list.append(label);
            }
            box.append(list);
        }
        line('p', 'Quét bằng app ngân hàng. Tên người nhận hiện trong app phải trùng tên ở trên thì mới chuyển.');
        const save = line('button', 'Lưu ảnh mã, mở trong app ngân hàng', 'btn btn-gold btn-block');
        const draw = () => {
            const amount = wins.reduce((total, win, i) => total + (ticks[i]?.checked === false ? 0 : win.value), 0);
            const text = Payout.vietqr({ bankName: info.bankName, bankAccount: info.bankAccount, amount, note: 'Li xi Tet phong ' + code });
            sum.textContent = amount ? this.formatMoney(amount) : 'Chưa chọn lượt nào';
            frame.replaceChildren(); frame.hidden = save.disabled = !text;
            if (!text) return;
            new QRCode(frame, { text, width: 512, height: 512, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
            save.onclick = () => this.saveTransferQR(frame.querySelector('canvas'), info, amount);
        };
        draw();
        modal.querySelector('.section-title').textContent = 'Mã chuyển khoản';
        modal.querySelector('.qr-view-container').replaceChildren(box);
        modal.classList.add('active'); Sound.play('click');
    },
    async saveTransferQR(code, info, amount) {
        if (!code) return;
        const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
        canvas.width = 720; canvas.height = 860;
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 720, 860);
        ctx.imageSmoothingEnabled = false; ctx.drawImage(code, 80, 70, 560, 560);
        ctx.fillStyle = '#3a0d0a'; ctx.textAlign = 'center';
        for (const [text, y, font] of [[this.formatMoney(amount), 705, '700 46px'], [info.bankHolder, 758, '600 32px'], [info.bankName + ' · ' + info.bankAccount, 806, '400 28px']]) {
            ctx.font = font + ' "Be Vietnam Pro", Arial, sans-serif'; ctx.fillText(text, 360, y, 660);
        }
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob) return this.showToast('Chưa lưu được ảnh. Bạn chụp màn hình giúp nhé.', 'error');
        const file = new File([blob], 'ma-chuyen-khoan.png', { type: 'image/png' });
        if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
            await navigator.share({ files: [file] }).catch(() => {}); return;
        }
        const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = file.name; link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    },
    copyText(text) {
        navigator.clipboard.writeText(text)
            .then(() => this.showToast('Đã sao chép số tài khoản.'))
            .catch(() => this.showToast('Chưa sao chép được. Hãy chọn số tài khoản để sao chép.'));
        Sound.play('click');
    },
    exportCSV() {
        if (!this.currentRoom || !this.currentRoom.history || !this.currentRoom.history.length) { this.showToast('Không có dữ liệu'); return; }
        const rows = [['Tên', 'Mã người chơi', 'Giải thưởng', 'Giá trị', 'Thời gian']];
        this.currentRoom.history.forEach(h => rows.push([h.playerName, String(h.uid || '').slice(-6), h.prizeName, h.value || 0, h.time]));
        const csv = rows.map(r => r.map(c => {
            let value = String(c);
            if (typeof c === 'string' && /^[\s\u0000-\u001f]*[=+@\-]/.test(value)) value = "'" + value;
            return '"' + value.replace(/"/g, '""') + '"';
        }).join(',')).join('\n');
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'lixi_' + this.currentRoom.code + '.csv'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
        this.showToast('\u0110\u00e3 xuất CSV!'); Sound.play('click');
    },
    async renderPersonalStats() {
        if (!this.currentUser) return;
        const hist = await Storage.getUserHistory(this.currentUser.uid);
        const joined = Storage.ensureArray(hist.joined);
        let totalWins = 0, totalValue = 0, bestPrize = null, bestValue = 0;
        joined.forEach(rj => { const w = rj.wins || []; totalWins += w.length; w.forEach(win => { const v = win.value || 0; totalValue += v; if (v > bestValue) { bestValue = v; bestPrize = win.prizeName; } }); });
        document.getElementById('ps-rooms').textContent = joined.length;
        document.getElementById('ps-wins').textContent = totalWins;
        document.getElementById('ps-total').textContent = this.formatMoney(totalValue);
        document.getElementById('ps-best').textContent = bestPrize ? bestPrize + ' (' + this.formatMoney(bestValue) + ')' : 'Chưa có dữ liệu';
    },

    // ==================== SETTINGS ====================
    populateSettings(r) {
        if (!r) return;
        const locked = !!r.fair || r.players.length > 0;
        const save = document.getElementById('btn-save-settings');
        save.disabled = locked; save.textContent = r.fair ? 'Giải đã chốt từ lúc tạo' : locked ? 'Đã khóa khi có người chơi' : 'Lưu thay đổi';
        if (this._settingsDirty && !locked) return;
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
        this.settingsPrizes = (r.fair ? r.initialPrizes : r.prizes || []).map(p => ({ name: p.name, weight: p.weight, value: p.value || 0 }));
        this.renderPrizeList(this.settingsPrizes, 'settings-prize-list', 'settingsPrizes');
        document.querySelectorAll('#tab-settings .input-group').forEach(group => { group.inert = locked; });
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
        const prizes = this.readPrizes('settings-prize-list');
        if (prizes.some(p => p.value > 1e9 || p.weight < .01)) return this.showToast('Giá trị tối đa 1 tỷ đồng, tỉ lệ tối thiểu 0,01%.', 'error');
        if (prizes.length < 2) { this.showToast('Cần ít nhất 2 giải', 'error'); Sound.play('error'); return; }
        if (prizes.some(p => !Number.isFinite(p.weight) || p.weight <= 0 || p.weight > 100)) { this.showToast('Mỗi xác suất phải lớn hơn 0% và không quá 100%', 'error'); Sound.play('error'); return; }
        if (Math.abs(prizes.reduce((sum, p) => sum + p.weight, 0) - 100) > 0.1) { this.showToast('Tổng xác suất giải thưởng phải bằng 100%', 'error'); Sound.play('error'); return; }
        const mt = parseInt(document.getElementById('settings-max-turns').value) || 1;
        if (mt < 1 || mt > 10) { this.showToast('Số lượt chơi phải từ 1 đến 10', 'error'); Sound.play('error'); return; }
        // Determine selected mode
        const modeEl = document.querySelector('#tab-settings .mode-card.selected');
        const mode = modeEl && modeEl.id === 'settings-mode-envelope' ? 'envelope' : modeEl && modeEl.id === 'settings-mode-scratch' ? 'scratch' : 'wheel';
        const settings = {
            name, mode, prizes, maxTurns: mt,
            removePrizeOnWin: document.getElementById('settings-remove-prize').checked,
            greeting: (document.getElementById('settings-greeting').value || '').trim(),
            timerHours: parseInt(document.getElementById('settings-timer').value) || 0
        };
        try {
            this.currentRoom = await Storage.updateRoomSettings(this.currentRoom.code, settings);
            this._settingsDirty = false;
            document.getElementById('dashboard-room-name').textContent = name;
            this.showToast('Đã lưu thay đổi thành công! ✅');
            Sound.play('dung');
        } catch (e) { this.showToast(e.message || 'Không lưu được cấu hình phòng.', 'error'); }
    },

    // ==================== PLAYER ====================
    // Ô "Vào phòng" nhận cả link mời lẫn mã bàn chơi: không phải phòng lì xì thì chuyển sang đúng thẻ mời.
    async vaoTheoMa() {
        const o = document.getElementById('player-room-code'), h = Moi.hieu(o.value);
        if (h?.k === 'phong') o.value = h.ma;
        if (!h || h.k === 'phong') return this.joinRoom();
        const loi = await Moi.moTheo(o.value);
        if (loi) this.joinNote(loi); else o.value = '';
    },
    /** o: vào từ thẻ mời { ten, ma, con(): khách còn ở thẻ, nut, giup }, lỗi thì ném ra cho thẻ báo. Không có o thì lấy ở màn Vào phòng. */
    async joinRoom(o) {
        if (this._joining) return;
        const el = id => document.getElementById(id);
        const v = this._cua = o || { ten: el('player-name').value.normalize('NFC').trim(), ma: el('player-room-code').value.trim(), con: () => el('screen-player-join').classList.contains('active'), nut: el('btn-join-room'), giup: el('join-help') };
        const bao = (text, field) => { if (o) throw new Error(text); this.joinNote(text, field && el(field)); };
        const { ma: code, con, nut: btn } = v; let name = v.ten;
        if (!o) this.joinNote('');
        if (!name || name.length > 20) return bao('Nhập tên từ 1 đến 20 ký tự.', 'player-name');
        if (!/^\d{6,7}$/.test(code)) return bao('Mã phòng gồm 7 số, hoặc 6 số với phòng cũ.', 'player-room-code');
        if (!navigator.onLine) return bao('Hãy kiểm tra kết nối mạng và thử lại.');
        this._joining = true;
        btn.disabled = true; btn.textContent = 'Đang vào phòng…';
        try {
            await RoomService.connect();
            if (!con()) return;
            if (!auth.currentUser) await auth.signInAnonymously();
            this.currentUser = auth.currentUser;
            if (!con()) return;
            const r = await Storage.joinRoom(code, name).catch(error => {
                if (!error.tenCu) throw error;
                // Mỗi người trong phòng chỉ có một tên: đã vào rồi thì vào tiếp bằng tên cũ, khỏi bắt gõ lại.
                name = error.tenCu; this.showToast('Bạn vào phòng này rồi, nên giữ tên “' + name + '”.');
                return Storage.joinRoom(code, name);
            });
            window.Dem?.ghi('vao-phong');
            if (!con()) return;
            this.currentRoom = r; this.currentPlayer = name;
            preferences.setItem('lixi-last-name', name);
            tabState.setItem('lixi-recent-' + this.currentUser.uid, code);
            void Storage.saveJoinedRoom(this.currentUser.uid, code, r.name, name); // lịch sử không được giữ chân người chơi
            if (this.currentRoom?.code === code) this.enterGame(r);
        } catch (e) {
            if (e.name === 'AbortError') return;
            window.Dem?.hong('vao-phong', e);
            // Đông người chung một mạng (4G, wifi công cộng) thì máy chủ chặn bớt tài khoản khách mới, mỗi giờ 100 máy.
            const khach = { 'auth/too-many-requests': 'Mạng này đang có quá nhiều máy mới vào cùng lúc. Đổi giữa 4G và wifi, đợi ít phút, hoặc đăng nhập Google rồi vào.', 'auth/network-request-failed': 'Mạng đang yếu nên chưa vào được. Bạn bấm Vào phòng lại nhé.' }[e.code];
            bao((e.code?.startsWith('auth/') ? khach || 'Chưa vào được bằng tài khoản khách. Hãy thử đăng nhập.' : e.message) || 'Không tham gia được phòng. Hãy thử lại.');
        } finally {
            this._joining = false;
            btn.disabled = false; if (!o) btn.textContent = 'Vào phòng';
            this.updateUserBar(window.auth?.currentUser);
        }
    },
    waitForApproval(ref, uid) {
        return new Promise((resolve, reject) => {
            const abort = () => finish(new DOMException('Đã rời phòng', 'AbortError'));
            const finish = error => {
                ref.off('value', onDecision);
                this._cancelWaiting = null;
                error ? reject(error) : resolve();
            };
            const onDecision = snap => {
                if (snap.val() === true) finish();
                else if (snap.val() === false) finish(new Error('Chủ phòng đang tạm chặn tài khoản này.'));
            };
            if (!this._cua.con()) { abort(); return; }
            this._cancelWaiting = abort;
            this._cua.giup.textContent = 'Đang chờ duyệt. Báo chủ phòng mã người chơi #' + uid.slice(-6) + ' của bạn.';
            this._cua.nut.textContent = 'Đang chờ chủ phòng…';
            ref.on('value', onDecision, () => finish(new Error('Phòng không còn khả dụng.')));
        });
    },
    enterGame(room, restore = false) {
        const uid = this.currentUser?.uid;
        const last = room.history.filter(h => h.uid === uid).at(-1);
        if (last && room.fair) {
            const key = 'lixi_draw_' + uid + '_' + room.code;
            if (tabState.getItem(key) === last.requestId) {
                this.clearDrawRequest(key);
                restore = true;
            }
        }
        const spent = !room.preview && room.pending?.uid !== uid && (!this.getPlayerTurnStatus(room).remaining || !room.prizes.length || !room.isOpen || this.isRoomExpired(room) || Fair.full(room));
        if ((restore || spent) && last) {
            this.handlePrizeWon({ name: last.prizeName, value: last.prizeValue ?? last.value, extraTurnGranted: last.extraTurnGranted }, room, true);
            return;
        }
        if (spent) { this.showScreen('screen-home'); if (room.limit && Fair.full(room)) { this.showScreen('screen-home'); void this.caNha(room, true); return; } this.showToast(Fair.full(room) ? 'Phòng đã đạt giới hạn 400 lượt.' : 'Phòng đã đóng hoặc hết giải thưởng.'); return; }
        if (!room.preview && window.HenGio.pending(room)) { window.HenGio.wait(room); return; }
        if (room.mode === 'wheel') this.startWheelGame();
        else if (room.mode === 'scratch') this.startScratchGame();
        else this.startEnvelopeGame();
    },

    getDrawRequestId() {
        const uid = this.currentUser?.uid || auth.currentUser?.uid || 'guest';
        const key = 'lixi_draw_' + uid + '_' + this.currentRoom.code;
        let id = this.currentRoom.members?.[uid]?.pendingDraw?.requestId || tabState.getItem(key);
        if (!id) {
            const bytes = new Uint8Array(16);
            crypto.getRandomValues(bytes);
            id = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
            tabState.setItem(key, id);
        }
        return { key, id };
    },
    clearDrawRequest(key) { if (key) tabState.removeItem(key); },
    getPlayerTurnStatus(room) {
        const uid = this.currentUser?.uid || window.auth?.currentUser?.uid;
        const history = room.history || [];
        const used = history.filter(entry => uid ? (entry.uid === uid || (!entry.uid && entry.playerName === this.currentPlayer)) : entry.playerName === this.currentPlayer).length;
        const bonus = Number(room.members?.[uid]?.extraTurns) || 0;
        const limit = (Number(room.maxTurns) || 1) + bonus;
        return { used, limit, remaining: Math.max(0, limit - used) };
    },
    async drawFromServer() {
        if (this.currentRoom?.preview) {
            const room = this.currentRoom, displayPrizes = room.prizes;
            let n = Math.random() * 100;
            const prizeIndex = displayPrizes.findIndex(item => (n -= item.weight) < 0);
            return { room, displayPrizes, prizeIndex, prize: displayPrizes[prizeIndex] };
        }
        const request = this.getDrawRequestId();
        const room = this.currentRoom;
        if (!navigator.onLine) throw new Error('Mất kết nối. Hãy thử lại khi có mạng.');
        const pending = setTimeout(() => this.showToast(room.fair ? 'Đang ghi nhận lượt trên Firebase…' : 'Đang chờ chủ phòng xác nhận. Chủ phòng cần mở màn hình quản lý.'), 1700);
        try {
            const outcome = await Storage.drawPrize(this.currentRoom.code, request.id);
            this.clearDrawRequest(request.key);
            window.Dem?.ghi('boc');
            if (room.code !== this.currentRoom?.code) throw new DOMException('Bạn đã rời phòng.', 'AbortError');
            this.currentRoom = outcome.room;
            if (room.removePrizeOnWin && room.prizes.length !== outcome.displayPrizes.length) {
                this.showOdds(document.getElementById('screen-game-' + room.mode), { ...room, prizes: outcome.displayPrizes });
            }
            return outcome;
        } catch (e) {
            window.Dem?.hong('boc', e);
            if (!room.fair && !String(e.message || '').startsWith('Đang chờ chủ phòng')) this.clearDrawRequest(request.key);
            if (/^Hết bao/.test(e.message)) void Storage.getRoom(room.code).then(moi => moi && this.caNha(moi, true));
            if (/permission.?denied/i.test(e.code || e.message)) throw new Error('Lượt chưa hợp lệ. Kiểm tra quyền chơi, thời hạn và số lượt còn lại.');
            throw e;
        } finally { clearTimeout(pending); }
    },

    // ==================== GAMES ====================
    startWheelGame() {
        document.getElementById('wheel-player-name').textContent = this.currentPlayer;
        const turns = this.getPlayerTurnStatus(this.currentRoom);
        document.getElementById('wheel-turns-left').innerHTML = 'Bạn còn <strong>' + turns.remaining + '</strong> lượt' + this.conBao(this.currentRoom);
        document.getElementById('spinBtn').disabled = false; document.getElementById('wheelCenterBtn').style.pointerEvents = 'auto';
        Wheel.init(this.currentRoom.prizes); Quay.offer(document.getElementById('quay-wheel'), 'vong'); this.showScreen('screen-game-wheel');
    },
    async spinWheel() {
        if (Wheel.spinning || this._drawInFlight) return;
        this._drawInFlight = true;
        document.getElementById('spinBtn').disabled = true; document.getElementById('wheelCenterBtn').style.pointerEvents = 'none';
        try {
            const outcome = await this.drawFromServer();
            Wheel.init(outcome.displayPrizes);
            // Ghi từ lúc vòng bắt đầu chạy; số lộc lên video đúng lúc kim dừng.
            Quay.start();
            // Màn nhỏ: vừa kéo xuống bật camera thì kéo vòng quay về giữa cho người chơi còn thấy.
            if (Quay.cam) document.getElementById('wheel-stage').scrollIntoView({ block: 'center', behavior: this.lite ? 'auto' : 'smooth' });
            Wheel.spin(() => this.handlePrizeWon(outcome.prize, outcome.room, false, { auto: true }), outcome.prizeIndex,
                () => Quay.reveal(PrizeLook.label(outcome.prize), this.currentPlayer + ' quay được'));
        } catch (e) {
            this._drawInFlight = false;
            document.getElementById('spinBtn').disabled = false; document.getElementById('wheelCenterBtn').style.pointerEvents = 'auto';
            this.showToast(e.message || 'Không xác nhận được lượt chơi. Hãy thử lại.', 'error');
            Sound.play('error');
        }
    },
    startEnvelopeGame() {
        document.getElementById('envelope-player-name').textContent = this.currentPlayer;
        const turns = this.getPlayerTurnStatus(this.currentRoom);
        document.getElementById('envelope-turns-left').innerHTML = 'Bạn còn <strong>' + turns.remaining + '</strong> lượt' + this.conBao(this.currentRoom);
        this.renderEnvelopes(); this.showScreen('screen-game-envelope');
    },
    renderEnvelopes() {
        const grid = document.getElementById('envelope-grid');
        grid.replaceChildren();
        const names = ['An', 'Phúc', 'Lộc', 'Tài', 'Xuân', 'Thọ', 'Hỷ', 'Tâm', 'May'];
        names.forEach((word, i) => {
            const e = document.createElement('button');
            e.setAttribute('aria-label', 'Mở bao số ' + (i + 1) + ' · ' + word);
            e.className = 'packet'; e.id = 'envelope-' + i; e.style.setProperty('--thu', i);
            e.innerHTML = '<span class="packet-paper" aria-hidden="true"><strong>' + word + '</strong></span>';
            e.addEventListener('click', () => this.openEnvelope(i)); grid.appendChild(e);
        });
    },
    async openEnvelope(idx) {
        const env = document.getElementById('envelope-' + idx); if (env.disabled) return;
        if (this._drawInFlight) return;
        this._drawInFlight = true;
        document.querySelectorAll('.packet').forEach(e => { e.disabled = true; });
        env.classList.add('chosen'); Sound.play('lat'); Motion.buzz(12); Vfx.burst(env, 'sao', { n: 10, power: 320 });
        try {
            const [outcome] = await Promise.all([this.drawFromServer(), Motion.paint()]);
            this.handlePrizeWon(outcome.prize, outcome.room, false, { from: env });
        } catch (e) {
            this._drawInFlight = false;
            env.classList.remove('chosen');
            document.querySelectorAll('.packet').forEach(e => { e.disabled = false; });
            this.showToast(e.message || 'Không xác nhận được lượt chơi. Hãy thử lại.', 'error'); Sound.play('error');
        }
    },
    startScratchGame() {
        ScratchCard.reset();
        document.getElementById('scratch-player-name').textContent = this.currentPlayer;
        const turns = this.getPlayerTurnStatus(this.currentRoom);
        document.getElementById('scratch-turns-left').innerHTML = 'Bạn còn <strong>' + turns.remaining + '</strong> lượt' + this.conBao(this.currentRoom);
        this.showScreen('screen-game-scratch');
        ScratchCard.revealed = false;
        ScratchCard.renderGrid();
        Quay.offer(document.getElementById('quay-scratch'), 'cao');
    },

    // view: from (bao vừa chọn, bay lên giữa màn hình), auto (tự mở)
    async handlePrizeWon(prize, cachedRoom, restored = false, view = {}) {
        this._drawInFlight = false;
        const r = cachedRoom || this.currentRoom;
        if (!r) return;
        this.currentRoom = r;
        const from = view.from ? view.from.getBoundingClientRect() : null; // đo trước khi sửa trang
        if (!r.preview && !restored && this.currentUser) void Storage.saveWin(this.currentUser.uid, r.code, r.name, this.currentPlayer, prize.name, prize.value === -1 ? 0 : (prize.value || 0));
        const $ = id => document.getElementById(id), bac = Giai.bac(prize.value, r.initialPrizes || r.prizes), big = bac >= 3, luck = prize.value === 0 && /may m[aắ]n/i.test(prize.name), extra = prize.value === -1 && prize.extraTurnGranted !== false;
        const title = text => { $('result-title').textContent = text; }, message = text => { $('result-message').textContent = text; };
        if (luck) { title('Trúng gió xuân!'); message('Lộc năm nay để dành cho cú sau. Dê tin bạn.'); }
        else if (extra) { title('Thêm một lượt!'); message('Bạn được chơi thêm 1 lượt. Nóng tay rồi, tới luôn!'); }
        else if (prize.value === -1) { title('Quà đặc biệt'); message('Bạn đã đạt giới hạn 10 lượt thưởng trong phòng này.'); }
        else if (bac === 4) { title('Lộc to nhất phòng!'); message(this.currentPlayer + ' ơi, cho dê xin vía với!'); }
        else if (big) { title('Trúng đậm rồi!'); message(this.currentPlayer + ' ơi, cho dê xin vía với!'); }
        else { title('Có lộc rồi nè!'); message('Bao mỏng hay dày, vui là được, ' + this.currentPlayer + ' nhỉ.'); }
        const tl = this.getPlayerTurnStatus(r).remaining, btn = $('btn-play-again');
        const noPrizes = r.removePrizeOnWin && (!r.prizes || r.prizes.length === 0);
        if (tl > 0 && !noPrizes && r.isOpen && !this.isRoomExpired(r) && !Fair.full(r)) { btn.style.display = 'inline-flex'; btn.textContent = 'Chơi tiếp (còn ' + tl + ' lượt)'; } else btn.style.display = 'none';
        $('result-ca-nha').hidden = !(r.fair && !r.preview);
        $('result-code').textContent = r.preview ? 'Chơi thử · Không có giá trị nhận thưởng' : 'Mã người chơi #' + this.currentUser.uid.slice(-6);
        $('btn-share-result').hidden = !!r.preview;
        $('btn-result-create').hidden = !r.preview;
        $('result-chep').hidden = !!r.preview;
        this.showReceipt(r);
        this.traoLine(r, prize.value);
        if (r.preview) {
            $('result-message').textContent = 'Thích rồi thì mở phòng cho cả nhà cùng bốc.';
            btn.textContent = 'Chơi thử lại';
        } else if (r.fair && prize.value === 0 && !luck) {
            $('result-message').textContent = 'Quà của bạn đó, nhớ đòi chủ phòng nha!';
        }
        const greetEl = $('result-greeting');
        if (r.greeting) { greetEl.textContent = r.greeting; greetEl.style.display = 'block'; } else { greetEl.style.display = 'none'; }
        // Show bank info section for monetary prizes
        this.showPayoutForm(r, prize);
        const look = {
            player: this.currentPlayer, thu: !!r.preview, from, auto: view.auto, still: restored,
            bac, muc: (r.initialPrizes || r.prizes || []).map(p => p.value),
            onOpen: () => { if (noPrizes && !restored) this.showToast('Phòng đã hết giải thưởng!'); }
        };
        Reveal.dress(prize, look);
        this.showScreen('screen-result');
        Reveal.show(prize, look);
    },
    async playAgain() {
        if (this.currentRoom?.preview) return this.previewGame(this.currentRoom.mode);
        const room = await Storage.getRoom(this.currentRoom.code);
        if (!room) return this.showToast('Chưa đọc được phòng. Kiểm tra mạng rồi bấm lại.', 'error');
        if (!room.isOpen || this.isRoomExpired(room)) return this.showToast('Phòng đã khóa hoặc hết thời hạn.');
        this.currentRoom = room;
        this.enterGame(room);
    },
    leaveGame() {
        if (this._drawInFlight) { this.showToast('Đang xác nhận lượt chơi.'); return; }
        ScratchCard.reset(); this.showScreen('screen-home');
    },
    async showPayoutForm(room, prize) {
        const uid = this.currentUser?.uid;
        const section = document.getElementById('bank-info-section');
        const receipt = document.getElementById('payout-receipt');
        section.style.display = 'none';
        receipt.hidden = true;
        if (room.preview || (!room.winnerClaims?.[uid] && !(prize.value > 0))) return;
        const sent = room.fair
            ? await this.watchOwnPayout(room, uid)
            : await Storage.bankInfoRef(room.code).child(uid).once('value').then(s => s.val() || false).catch(() => null);
        if (this.currentRoom !== room || auth.currentUser?.uid !== uid) return;
        if (sent === null) return this.showToast('Không kiểm tra được thông tin nhận thưởng. Thử tải lại.', 'error');
        if (sent) this.showPayoutReceipt(sent);
        else this.openPayout();
    },
    // Trả bản ghi hiện có, rồi nghe tiếp để người trúng thấy ngay khi chủ phòng đánh dấu đã trao hoặc bỏ dấu.
    watchOwnPayout(room, uid) {
        this._stopOwnPayout?.();
        return new Promise(resolve => {
            let mark;
            const stop = Fair.payout(room.code, uid).onSnapshot({ includeMetadataChanges: true }, s => {
                if (s.metadata.fromCache || s.metadata.hasPendingWrites) return;
                const raw = s.data(), data = raw ? { ...raw, time: raw.at?.toDate().toISOString() } : false, before = mark;
                // Chủ phòng trao thêm đợt nữa thì dấu vẫn là "đã trao", chỉ giờ đánh dấu đổi.
                mark = data.paid ? data.time || true : false;
                if (before === undefined) return resolve(data);
                if (before === mark || this.currentRoom?.code !== room.code) return;
                if (mark) { this.clearBankFields(); this.showPayoutReceipt(data); this.showToast('Chủ phòng vừa đánh dấu đã trao lộc cho bạn.', 'success'); }
                else this.openPayout();
            }, () => resolve(null));
            this._stopOwnPayout = () => { stop(); this._stopOwnPayout = null; resolve(null); };
        });
    },
    showPayoutStep(step) {
        for (const name of ['gate', 'form', 'other']) document.getElementById('payout-' + name).hidden = name !== step;
    },
    openPayout() {
        const line = document.getElementById('result-trao');
        line.hidden = !line.dataset.co;
        document.getElementById('payout-receipt').hidden = true;
        document.getElementById('payout-code').textContent = this.maNhan();
        this.showPayoutStep('gate');
        document.getElementById('bank-info-section').style.display = 'block';
    },
    // Đưa dòng này cho chủ phòng là họ tìm đúng người trong danh sách.
    maNhan() { return 'Phòng ' + this.currentRoom.code + ' · ' + this.currentPlayer + ' · #' + this.currentUser.uid.slice(-6); },
    // Ngay dưới tiêu đề: trúng bao nhiêu và tiền đang ở đâu, khỏi cuộn tìm.
    traoLine(room, value) {
        const line = document.getElementById('result-trao'), co = !!room && !room.preview && value > 0;
        line.hidden = !co;
        line.dataset.co = co ? '1' : '';
        line.textContent = co ? 'Bạn trúng\u00a0' + this.formatMoney(value).replace(/\s/g, '\u00a0') + '\u00a0· Chờ\u00a0chủ\u00a0phòng\u00a0trao' : '';
    },
    // Phòng nhiều lượt: trúng thêm sau lúc chủ phòng đánh dấu đã trao thì phần đó vẫn chưa trao (giống thẻ
    // "Trúng thêm" bên chủ phòng). Người chơi không ghi đè được dấu, nên chỉ còn cách đưa mã cho chủ phòng.
    trungThem(mark) {
        if (!mark.paid || !mark.time) return 0;
        return (this.currentRoom?.history || []).reduce((sum, x) => sum + (x.uid === mark.uid && x.value > 0 && x.time > mark.time ? x.value : 0), 0);
    },
    // Show enough to recognise what was sent, without leaving the full number on screen.
    showPayoutReceipt(info) {
        const them = this.trungThem(info), xong = !!info.paid && !them;
        // Trao hết rồi thì phiếu bên dưới nói rõ, bỏ dòng "chờ trao" cho khỏi trái nhau.
        const line = document.getElementById('result-trao');
        line.hidden = !line.dataset.co || xong;
        document.getElementById('receipt-title').textContent = them ? 'Còn lộc chưa trao' : xong ? 'Chủ phòng đánh dấu đã trao' : 'Đã gửi cho chủ phòng';
        document.getElementById('receipt-note').textContent = them
            ? 'Chủ phòng đã đánh dấu trao phần trước đó, phần trúng thêm này thì chưa. Đưa họ mã trên, khi gặp mặt hoặc nhắn riêng, là họ trao đúng người.'
            : xong ? 'Phòng không giữ số tài khoản của bạn. Trang không kiểm tra được tiền đã về hay chưa, nếu chưa nhận thì nhắn thẳng chủ phòng nha.'
            : this.currentRoom?.fair ? 'Tiền thưởng do chủ phòng tự chuyển. Khi họ đánh dấu đã trao, số tài khoản này tự bị xoá khỏi phòng. Bạn cũng xoá được bất cứ lúc nào.'
                : 'Tiền thưởng do chủ phòng tự chuyển. Khi tiền đã về, bạn nên xoá thông tin này.';
        document.getElementById('withdraw-details').hidden = !!info.paid;
        const rows = them ? [['Chưa trao', this.formatMoney(them)], ['Mã đối chiếu', this.maNhan()]]
            : info.paid ? [] : [['Ngân hàng', info.bankName], ['Số tài khoản', Payout.mask(info.bankAccount)], ['Chủ tài khoản', info.bankHolder], ['Ảnh QR', info.qrImage && 'Đã gửi']];
        const list = document.getElementById('receipt-details');
        list.replaceChildren();
        for (const [label, value] of rows) {
            if (!value) continue;
            const dt = document.createElement('dt'), dd = document.createElement('dd');
            dt.textContent = label; dd.textContent = value;
            list.append(dt, dd);
        }
        document.getElementById('bank-info-section').style.display = 'none';
        document.getElementById('payout-receipt').hidden = false;
    },
    async withdrawDetails() {
        const code = this.currentRoom?.code;
        const uid = auth.currentUser?.uid;
        if (!code || !uid || !await this.ask('Xoá thông tin ngân hàng và ảnh QR đã gửi khỏi phòng này? Kết quả lì xì vẫn được giữ.', 'Xoá thông tin')) return;
        const button = document.getElementById('withdraw-details');
        button.disabled = true;
        try {
            if (Fair.matches(code)) await Fair.payout(code, uid).delete();
            else await Storage.bankInfoRef(code).child(uid).remove();
            if (this.currentRoom?.code !== code) return;
            this.clearBankFields();
            this.openPayout();
            this.showToast('Đã xoá thông tin nhận thưởng khỏi phòng.', 'success');
        } catch { this.showToast('Chưa xoá được. Hãy kiểm tra mạng và thử lại.', 'error'); }
        finally { button.disabled = false; }
    },
    clearBankFields() {
        this._uploadedQR = null;
        this._uploadGeneration = (this._uploadGeneration || 0) + 1;
        for (const id of ['bank-name','bank-account','bank-holder','bank-qr-upload']) document.getElementById(id).value = '';
        document.getElementById('qr-preview-img').removeAttribute('src');
        document.getElementById('qr-preview-wrapper').style.display = 'none';
        document.getElementById('qr-upload-label').style.display = 'flex';
        document.getElementById('payout-error').hidden = true;
        document.getElementById('receipt-details').replaceChildren();
        if (!this._bankInfoListener) {
            document.getElementById('bank-info-viewer').replaceChildren();
            document.querySelector('.qr-view-container').replaceChildren();
        }
    },
    async sendBankInfo() {
        if (!this.currentPlayer) return;
        const field = id => document.getElementById(id).value;
        const checked = Payout.check({ bankName: field('bank-name'), bankAccount: field('bank-account'), bankHolder: field('bank-holder'), hasQR: !!this._uploadedQR });
        const problem = document.getElementById('payout-error');
        problem.textContent = checked.error || '';
        problem.hidden = !checked.error;
        if (checked.error) { Sound.play('error'); return; }
        const data = { ...checked, qrImage: this._uploadedQR || null };

        const code = this.currentRoom?.code;
        const send = document.getElementById('btn-send-bank-info');
        if (!code || send.disabled) return;
        send.disabled = true;
        try {
            await Storage.submitBankInfo(code, data);
            if (this.currentRoom?.code !== code) return;
            this.showToast('Đã gửi thông tin nhận thưởng.', 'success');
            this.clearBankFields();
            this.showPayoutReceipt(data);
            Sound.play('dung');
        } catch (error) { window.Dem?.hong('gui-tai-khoan', error); this.showToast('Chưa gửi được. Hãy kiểm tra thông tin và quyền xem phòng.', 'error'); }
        finally { send.disabled = false; }
    },
    handleQRUpload(e) {
        const generation = ++this._uploadGeneration;
        const file = e.target.files[0];
        if (!file) return;
        if (file.size > 12 * 1024 * 1024) {
            this.showToast('Ảnh quá lớn (tối đa 12 MB). Hãy chọn ảnh QR khác.', 'error');
            e.target.value = '';
            return;
        }
        if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) {
            this.showToast('Vui lòng chọn tệp ảnh hợp lệ.', 'error');
            e.target.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => this.showToast('Không đọc được ảnh. Hãy thử lại.', 'error');
        reader.onload = async (event) => {
            try {
                let bitmap;
                if (window.createImageBitmap) bitmap = await createImageBitmap(file);
                else bitmap = await new Promise((resolve, reject) => {
                    const image = new Image();
                    image.onload = () => resolve(image);
                    image.onerror = reject;
                    image.src = event.target.result;
                });
                const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(bitmap.width * scale));
                canvas.height = Math.max(1, Math.round(bitmap.height * scale));
                const context = canvas.getContext('2d');
                context.fillStyle = '#fff';
                context.fillRect(0, 0, canvas.width, canvas.height);
                context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                if (bitmap.close) bitmap.close();
                let compressed = canvas.toDataURL('image/jpeg', 0.88);
                if (compressed.length > 560000) compressed = canvas.toDataURL('image/jpeg', 0.76);
                if (compressed.length > 600000) {
                    this.showToast('Ảnh QR vẫn quá nặng sau khi nén. Hãy chọn ảnh nhỏ hơn.', 'error');
                    return;
                }
                if (generation !== this._uploadGeneration) return;
                this._uploadedQR = compressed;
                const preview = document.getElementById('qr-preview-img');
                preview.src = compressed;
                document.getElementById('qr-preview-wrapper').style.display = 'block';
                document.getElementById('qr-upload-label').style.display = 'none';
                document.getElementById('payout-error').hidden = true;
            } catch (error) {
                this.showToast('Không xử lý được ảnh QR. Hãy thử ảnh khác.', 'error');
            }
        };
        reader.readAsDataURL(file);
    },
    showFullQR(src) {
        if (!this.isSafeQRImage(src)) { this.showToast('Ảnh QR không hợp lệ.', 'error'); return; }
        const modal = document.getElementById('qr-view-modal');
        modal.querySelector('.section-title').textContent = 'Ảnh QR ngân hàng';
        modal.querySelector('.qr-view-container').innerHTML = `<img src="${this.escAttr(src)}" style="width:100%;border-radius:12px;border:2px solid var(--gold-400);box-shadow:var(--shadow-gold)" alt="Ảnh QR phóng to">`;
        modal.classList.add('active');
        Sound.play('click');
    },
    async renderHistoryScreen() {
        if (!this.currentUser) return;
        const viewer = this.currentUser.uid;
        const hist = await Storage.getUserHistory(viewer);
        if (this.currentUser?.uid !== viewer) return;
        hist.created = Storage.ensureArray(hist.created);
        hist.joined = Storage.ensureArray(hist.joined);

        const uid = this.currentUser.uid;
        const buildList = (records, created) => {
            const target = document.getElementById(created ? 'my-rooms-list' : 'joined-rooms-list');
            const empty = document.getElementById(created ? 'my-rooms-empty' : 'joined-rooms-empty');
            target.replaceChildren(empty);
            empty.hidden = records.length > 0;
            for (const item of records) {
                if (!/^\d{6,7}$/.test(item?.code)) continue;
                const button = document.createElement('button');
                button.className = 'history-room-card';
                const wins = Storage.ensureArray(item.wins);
                const date = new Date(item.time).toLocaleDateString('vi-VN');
                const total = wins.reduce((sum, win) => sum + Math.max(0, Number(win.value) || 0), 0);
                const summary = created ? 'Mở quản lý phòng' : this.esc(item.playerName) + ' · ' + wins.length + ' lượt · ' + this.formatMoney(total);
                button.innerHTML = '<span class="history-room-header"><strong class="history-room-name">' + this.esc(item.name) +
                    '</strong><span class="history-room-code">#' + item.code + '</span></span>' +
                    '<span class="history-room-meta">' + date + ' · ' + summary + '</span>';
                for (const win of wins) {
                    const line = document.createElement('span');
                    line.className = 'history-win';
                    line.textContent = win.prizeName + ' · ' + new Date(win.time).toLocaleString('vi-VN');
                    button.append(line);
                }
                button.onclick = async () => {
                    if (!created) {
                        document.getElementById('player-room-code').value = item.code;
                        document.getElementById('player-name').value = item.playerName || '';
                        this.showScreen('screen-player-join');
                        return;
                    }
                    button.disabled = true;
                    const room = await Storage.getRoom(item.code);
                    button.disabled = false;
                    if (auth.currentUser?.uid !== uid || !document.getElementById('screen-history').classList.contains('active')) return;
                    if (!room || room.ownerId !== uid) { this.showToast('Không tìm thấy phòng của bạn.'); return; }
                    this.currentRoom = room; this.showDashboard();
                };
                target.append(button);
            }
        };
        buildList(hist.created, true);
        buildList(hist.joined, false);
        if (!hist.created.length && hist.joined.length) this.switchTab('htab-joined', document.getElementById('htab-btn-joined'));
    },

    // ==================== UTILS ====================
    formatMoney(a) { return (Number(a) || 0).toLocaleString('vi-VN') + ' ₫'; },
    esc(t) { const d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; },
    escAttr(t) { return String(t == null ? '' : t).replace(/[&<>"'`]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' })[char]); },
    isSafeQRImage(value) { return typeof value === 'string' && value.length <= 600000 && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value); },
    getPlayerQR(uid, playerName) {
        const infos = this._bankInfos || [];
        const info = infos.find(item => uid && item.uid === uid);
        return this.isSafeQRImage(info?.qrImage) ? info.qrImage : null;
    }
};

// This is a deferred script so all screens are already in the DOM.
App.init();
