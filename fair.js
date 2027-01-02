// Seven-digit rooms use only Firestore for authoritative play. Never fall back
// to the owner-operated RTDB protocol when a protected draw fails.
const Fair = {
    matches(code) { return /^[1-9]\d{6}$/.test(code); },
    room(code) {
        if (!window.fairDb) throw new Error('Chưa kết nối được Firestore. Hãy tải lại trang.');
        return window.fairDb.collection('tetRooms').doc(code);
    },
    entry(code, uid) { return this.room(code).collection('entrants').doc(uid); },
    payout(code, uid) { return this.room(code).collection('payouts').doc(uid); },
    now() { return firebase.firestore.FieldValue.serverTimestamp(); },
    // Phòng đặt số bao thì hết bao là hết; phòng nào cũng dừng ở 400 lượt.
    full(room) { return (room.events?.length || 0) >= Math.min(400, room.limit || 400); },
    async addBags(code, limit, name) { await this.online(this.room(code).update({ limit })); void this.setCover(code, name, limit); },
    // Bìa thư mời (tên phòng, số bao) cho người chưa vào xem. Thiếu cũng không sao, thẻ mời vẫn dùng được.
    cover(code) { return this.room(code).collection('bia').doc('bia'); },
    setCover(code, name, limit) { return this.online(this.cover(code).set({ name, ...(limit && { limit }) })).catch(() => {}); },
    // Dấu máy đã băm theo từng phòng, chỉ chủ phòng đọc được: để nhắc khi hai người có vẻ dùng chung một máy.
    async mark(code) {
        const may = [code, navigator.userAgent, screen.width, screen.height, devicePixelRatio, navigator.language,
            Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.hardwareConcurrency].join('|');
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(may));
        return [...new Uint8Array(digest, 0, 6)].map(b => b.toString(16).padStart(2, '0')).join('');
    },
    async create(room) {
        await window.loadFairDb();
        const ownerId = auth.currentUser?.uid;
        if (!ownerId || auth.currentUser.isAnonymous) throw new Error('Hãy đăng nhập để tạo phòng.');
        const prizes = room.prizes.map(({ name, value, weight }) => ({ name, value, w: Math.round(weight * 100) }));
        if (prizes.length > 12) throw new Error('Mỗi phòng có tối đa 12 giải.');
        if (prizes.reduce((sum, p) => sum + p.w, 0) !== 10000) {
            throw new Error('Tổng tỉ lệ cần đúng 100%. Bạn có thể chọn Chia đều.');
        }
        const data = {
            ...room, ownerId, prizes, remaining: prizes.map((_, i) => i), events: [],
            counts: {}, pending: null, isOpen: true, createdAt: this.now()
        };
        // Phòng mở ngay thì không ghi openAt, giống hệt phòng kiểu cũ.
        if (room.openAt) data.openAt = firebase.firestore.Timestamp.fromMillis(room.openAt);
        else delete data.openAt;
        for (let attempt = 0; attempt < 3; attempt++) {
            const code = String(1000000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000000);
            try { await this.room(code).set({ ...data, code }); }
            catch (e) {
                if (e.code !== 'permission-denied') throw e;
                continue;
            }
            void this.setCover(code, room.name, room.limit);
            return this.view((await this.read(this.room(code))).data());
        }
        throw new Error(data.openAt ? 'Chưa đặt được giờ hẹn. Kiểm tra lại giờ, hoặc chọn “Mở ngay khi tạo”.'
            : 'Chưa tạo được phòng. Kiểm tra tài khoản và danh sách giải.');
    },
    // Money and bonus labels come from the verified numeric field. A host cannot
    // pass off a free-text greeting as an actual cash prize in the published UI.
    prize(p) {
        const name = p.value > 0 ? App.formatMoney(p.value) : p.value < 0 ? 'Thêm 1 lượt' : p.name;
        return { name, weight: p.w / 100, value: p.value };
    },
    view(data, players = []) {
        const initialPrizes = data.prizes.map(p => this.prize(p));
        const members = {}, admissions = {}, winnerClaims = {}, bonuses = {};
        for (const p of players) admissions[p.uid] = p.approved;
        for (const [uid, a] of Object.entries(data.counts)) {
            members[uid] = { turnsUsed: a.ids.length, extraTurns: a.bonus };
            if (a.won) winnerClaims[uid] = true;
        }
        if (data.pending) {
            const { uid, id } = data.pending;
            (members[uid] ||= {}).pendingDraw = { requestId: id };
        }
        const history = data.events.map((event, i) => {
            const { uid, id, index, playerName, at } = event;
            const prize = initialPrizes[index];
            const extraTurnGranted = prize.value === -1 && (bonuses[uid] || 0) < 10;
            if (extraTurnGranted) bonuses[uid] = (bonuses[uid] || 0) + 1;
            return {
                uid, requestId: id, playerName, prizeName: prize.name, prizeIndex: index, seq: i + 1,
                value: Math.max(0, prize.value), prizeValue: prize.value, extraTurnGranted,
                time: at.toDate().toISOString()
            };
        });
        return {
            ...data, fair: true, initialPrizes, prizes: data.remaining.map(i => initialPrizes[i]),
            members, admissions, winnerClaims, players, history, createdAtMs: data.createdAt.toMillis(),
            openAtMs: data.openAt?.toMillis() || 0
        };
    },
    openNow(code) { return this.online(this.room(code).update({ openAt: this.now() })); },
    async finishPending(ref, ticket) {
        // Finish an interrupted draw even if the room expired after reservation.
        try {
            return await fairDb.runTransaction(async tx => {
                const current = (await tx.get(ref)).data();
                if (current.pending?.id !== ticket.id || current.pending.uid !== ticket.uid) return current;
                const changes = await this.settle(current);
                tx.update(ref, changes);
                return { ...current, ...changes };
            });
        } catch {
            return (await this.read(ref)).data();
        }
    },
    async get(code) {
        try {
            await window.loadFairDb();
            const uid = auth.currentUser.uid;
            const ref = this.room(code);
            const clock = window.HenGio?.sync(); // hỏi song song, chỉ chờ khi phòng có hẹn giờ hoặc thời hạn
            let data = (await this.read(ref)).data();
            if (!data) return null;
            if (data.openAt || data.timerHours) await clock;
            if (data.pending) data = await this.finishPending(ref, data.pending);
            if (data.ownerId === uid) {
                const all = await this.read(ref.collection('entrants').orderBy('joinedAt'));
                return this.view(data, all.docs.map(d => d.data()));
            }
            return this.view(data, [(await this.read(this.entry(code, uid))).data()]);
        } catch { return null; }
    },
    async join(code, name) {
        await window.loadFairDb();
        const uid = auth.currentUser.uid;
        const ref = this.entry(code, uid);
        const may = await this.mark(code);
        let p = (await this.read(ref)).data();
        if (!p) {
            // The room is private before admission. Try the automatic entry first,
            // then the pending-only one. Each is checked against the frozen policy.
            for (const approved of [true, false]) {
                try {
                    // Mất mạng thì Firestore xếp hàng chờ mãi; quá 12 giây thì báo để người chơi bấm lại.
                    await this.online(ref.set({ uid, name, joinedAt: this.now(), approved, may }));
                    p = { uid, name, approved };
                    break;
                } catch (e) {
                    if (e.code !== 'permission-denied') throw e;
                }
            }
        }
        if (!p) {
            const room = await this.room(code).get({ source: 'server' }).catch(() => null);
            if (room?.data()?.ownerId === uid) throw new Error('Chủ phòng không thể nhận giải trong phòng của mình.');
            throw new Error('Chưa vào được phòng này. Có thể mã gõ sai, phòng đã đóng hay đã hết giải. Nếu phòng đòi tài khoản Google thì bạn đăng nhập rồi vào.');
        }
        if (p.name !== name) throw Object.assign(new Error('Bạn đã tham gia với tên “' + p.name + '”.'), { tenCu: p.name });
        if (!p.approved) {
            if (!App._cua.con()) throw new DOMException('Đã rời phòng', 'AbortError');
            App._cua.giup.textContent = 'Chờ duyệt. Báo chủ phòng mã người chơi #' + uid.slice(-6) + '.';
            App._cua.nut.textContent = 'Đang chờ chủ phòng…';
            await new Promise((resolve, reject) => {
                const finish = error => {
                    stop();
                    App._cancelWaiting = null;
                    error ? reject(error) : resolve();
                };
                const stop = ref.onSnapshot(s => {
                    if (!s.metadata.hasPendingWrites && s.data()?.approved) finish();
                }, finish);
                App._cancelWaiting = () => finish(new DOMException('Đã rời phòng', 'AbortError'));
            });
        }
        const r = await this.get(code);
        if (!r || auth.currentUser?.uid !== uid) throw new Error('Không đọc được phòng. Thử lại sau.');
        if (r.pending?.uid !== uid && (!r.isOpen || App.isRoomExpired(r)) && !r.members[uid]) {
            throw new Error('Phòng đã khóa hoặc hết thời hạn.');
        }
        return r;
    },
    async pick(code, ticket, prizes, remaining) {
        const msg = [code, ticket.uid, ticket.id, ticket.at.seconds * 1000 + Math.floor(ticket.at.nanoseconds / 1e6), ticket.at.nanoseconds].join('|');
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
        const total = remaining.reduce((sum, i) => sum + prizes[i].w, 0);
        const roll = new DataView(digest).getUint32(0) % total;
        let start = 0;
        for (const index of remaining) {
            const end = start + prizes[index].w;
            if (roll < end) return { index, roll, start, end, total };
            start = end;
        }
        throw new Error('Không còn giải.');
    },
    async settle(data) {
        const t = data.pending;
        const { index } = await this.pick(data.code, t, data.prizes, data.remaining);
        const event = { ...t, index };
        const a = data.counts[t.uid] || { ids: [], bonus: 0, won: false };
        const value = data.prizes[index].value;
        return {
            events: [...data.events, event], pending: null,
            remaining: data.removePrizeOnWin ? data.remaining.filter(i => i !== index) : data.remaining,
            counts: { ...data.counts, [t.uid]: {
                ids: [...a.ids, t.id], bonus: Math.min(10, a.bonus + Number(value === -1)), won: a.won || value > 0
            } }
        };
    },
    result(data, pos, players) {
        const room = this.view(data, players);
        const event = room.history[pos];
        const used = new Set(data.removePrizeOnWin ? data.events.slice(0, pos).map(e => e.index) : []);
        const prize = { ...room.initialPrizes[event.prizeIndex], extraTurnGranted: event.extraTurnGranted };
        const displayPrizes = room.initialPrizes.filter((_, i) => !used.has(i));
        return { room, displayPrizes, prize, prizeIndex: displayPrizes.indexOf(room.initialPrizes[event.prizeIndex]) };
    },
    // Nghe phòng trong lúc bốc: máy chủ tự đẩy thay đổi về nên khỏi hỏi liên tục, và lượt của mình có giờ máy chủ ngay khi ghi xong.
    follow(ref) {
        let data, count = 0, wake, stop, dead = !ref.onSnapshot;
        if (!dead) stop = ref.onSnapshot({ includeMetadataChanges: true }, s => {
            if (s.metadata.hasPendingWrites || s.metadata.fromCache) return;
            data = s.data(); count++; wake?.();
        }, () => { dead = true; wake?.(); });
        return {
            get count() { return count; },
            stop: () => stop?.(),
            // Bản mới hơn bản thứ `seen`; đợi tối đa ms, không có thì trả null.
            after: async (seen, ms) => {
                if (count <= seen && ms > 0) await new Promise(done => {
                    const timer = setTimeout(done, ms);
                    if (!dead) wake = () => { clearTimeout(timer); done(); };
                });
                wake = null;
                return count > seen ? data : null;
            }
        };
    },
    async draw(code, id) {
        const ref = this.room(code), uid = auth.currentUser.uid;
        const { players, history } = App.currentRoom;
        const name = App.currentPlayer;
        const before = history.filter(event => event.uid === uid).length;
        const revision = data => [data.events.length, data.pending?.uid, data.pending?.id].join('/');
        // firestore.rules is the lock: it rejects a reservation while another one is
        // pending, and any settlement that does not extend the current history. Plain
        // updates are therefore safe, and avoid the SDK's one-second transaction backoff.
        // The ticket id makes a repeated or late write harmless.
        // true: written. false: refused. undefined: no answer yet, so look at the room again;
        // the ticket id makes a second try harmless.
        let rtt = 300; // một lần ghi đi về mất bao lâu, đo trên chính máy này
        const commit = changes => {
            const sent = Date.now();
            return this.within(ref.update(changes).then(() => true, error => {
                if (['permission-denied', 'aborted', 'failed-precondition'].includes(error.code)) return false;
                throw error;
            }), 8000).finally(() => { rtt = Math.max(100, Date.now() - sent); });
        };
        const ticket = () => ({ id, uid, playerName: name, at: this.now() });
        const deadline = Date.now() + 45000;
        let last, since = 0, denied = 0, lost = 0;
        // seen: bản đã xem; patience: đợi bản mới bao lâu trước khi hỏi thẳng máy chủ; queued: đã phải nhường mấy lần.
        let seen = 0, patience = 1500, wrote = false, queued = 0, chain = true, chained = '';
        const helpAfter = 3000 + Math.random() * 2000;
        // Càng đông, mạng càng chậm thì mỗi người lệch nhau càng xa; thấy người khác ghi trước rồi thì khỏi gửi.
        const yielded = async () => { await feed.after(seen, Math.random() * Math.min(4000, rtt * Math.min(8, .3 * (queued + lost)))); return feed.count > seen; };
        const feed = this.follow(ref);
        try {
            while (Date.now() < deadline) {
                let data = await feed.after(seen, patience);
                // Vừa ghi xong mà bản nghe được chưa có vé của mình thì đừng tính trên bản cũ.
                if (data && wrote && data.pending?.id !== id && !data.events.some(e => e.id === id)) data = await feed.after(feed.count, 300);
                data ||= (await this.read(ref)).data();
                seen = feed.count; wrote = false; patience = 0;
                const existing = data.events.findIndex(e => e.uid === uid && e.id === id);
                if (existing >= 0) return this.result(data, existing, players);
                if ((data.counts[uid]?.ids.length || 0) > before) {
                    return this.result(data, data.events.findLastIndex(e => e.uid === uid), players);
                }
                // Mạng quá chậm: lần ghi của mình còn đang trên đường nên vé chưa có giờ máy chủ, đợi thêm.
                if (data.pending && !data.pending.at) { patience = 500; continue; }
                const now = revision(data);
                if (now !== last) { last = now; since = Date.now(); denied = 0; }
                else if (now === chained) chain = false; // bị từ chối mà phòng không đổi: thôi ghi gộp
                if (data.pending) {
                    const mine = data.pending.uid === uid;
                    const changes = await this.settle(data);
                    if (mine) {
                        // Đang đông thì nán một nhịp cho người sau chốt hộ và giữ chỗ trong cùng một lần ghi.
                        if (queued && await feed.after(seen, Math.max(600, 2 * rtt))) continue;
                        if (await commit(changes)) return this.result({ ...data, ...changes }, data.events.length, players);
                        patience = 300;
                        continue;
                    }
                    // Chốt lượt đang chờ (kết quả đã cố định) và giữ luôn chỗ cho mình.
                    const next = { ...data, ...changes }, account = next.counts[uid];
                    if (chain && next.isOpen && next.remaining.length && !this.full(next)
                        && (account?.ids.length || 0) < next.maxTurns + (account?.bonus || 0)) {
                        queued++;
                        if (await yielded()) continue;
                        const sent = await commit({ ...changes, pending: ticket() });
                        if (sent !== false) { wrote = sent === true; patience = 1500; continue; }
                        chained = now;
                        patience = 200 + Math.random() * Math.min(2000, 150 * 2 ** lost++);
                    } else if (Date.now() - since > helpAfter) {
                        // A disconnected player leaves an irrevocable reservation. Give its owner a
                        // moment, then any admitted player can finish exactly that result.
                        await commit(changes);
                        patience = 300;
                    } else patience = Math.max(100, since + helpAfter - Date.now());
                    continue;
                }
                if (!data.isOpen || !data.remaining.length || this.full(data)) {
                    throw new Error(data.limit && this.full(data) ? 'Hết bao mất rồi. Hẹn bạn đợt lì xì sau nha!' : 'Phòng đã khóa, hết giải hoặc đạt giới hạn 400 lượt.');
                }
                if (queued && await yielded()) continue;
                const sent = await commit({ pending: ticket() });
                if (sent !== false) { wrote = sent === true; patience = 1500; continue; }
                // Losing the slot moves the revision. Several refusals without any movement
                // mean the room itself says no (no turns left, expired, not approved).
                if (++denied >= 4) throw new Error('Bạn đã hết lượt hoặc phòng đã đóng.');
                queued++;
                // Spread the crowd out: refused writes still hold the document for a while.
                patience = 200 + Math.random() * Math.min(2000, 150 * 2 ** lost++);
            }
        } finally { feed.stop(); }
        throw new Error('Nhiều người đang chơi. Hãy bấm lại để xem kết quả lượt này.');
    },
    LOST: 'Mất kết nối. Kiểm tra mạng rồi bấm lại, lượt của bạn vẫn được giữ.',
    // One dropped stream (a crowd, weak signal) makes the SDK fail a server read at once with
    // 'unavailable', and a busy server can leave one request unanswered. Read again until online()
    // gives up, so neither costs a player their tap.
    read(ref) {
        let waiting = true;
        const again = async () => {
            while (true) {
                try {
                    const got = await this.within(ref.get({ source: 'server' }), 5000);
                    if (got) return got;
                } catch (error) {
                    if (error.code !== 'unavailable') throw error;
                }
                if (!waiting || navigator.onLine === false) throw new Error(this.LOST);
                await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 500));
            }
        };
        return this.online(again()).finally(() => { waiting = false; });
    },
    // The answer, or undefined when none has come in time.
    within(request, ms) {
        let timer;
        return Promise.race([request, new Promise(resolve => { timer = setTimeout(resolve, ms); })]).finally(() => clearTimeout(timer));
    },
    // Firestore queues requests while offline instead of failing them.
    online(request) {
        let timer;
        const lost = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(this.LOST)), 12000); });
        return Promise.race([request, lost]).finally(() => clearTimeout(timer));
    },
    watchers: new Map(),
    watch(code, cb) {
        this.stop(code);
        const ref = this.room(code);
        let data, players, recovery;
        const refresh = () => { if (data && players) cb(this.view(data, players)); };
        const fail = () => App.showToast('Đã ngắt kết nối với phòng. Thử mở lại trang.', 'error');
        // The confirmation of our own write only changes metadata, so ask for it.
        const confirmed = { includeMetadataChanges: true };
        const docs = ref.onSnapshot(confirmed, s => {
            if (s.metadata.hasPendingWrites || !s.exists) return;
            data = s.data(); refresh();
            clearTimeout(recovery);
            if (data.pending) {
                const ticket = data.pending;
                recovery = setTimeout(() => this.finishPending(ref, ticket).catch(fail), 6000);
            }
        }, fail);
        const list = ref.collection('entrants').orderBy('joinedAt').onSnapshot(confirmed, s => {
            if (s.metadata.hasPendingWrites) return;
            players = s.docs.map(d => d.data()); refresh();
        }, fail);
        this.watchers.set(code, () => { clearTimeout(recovery); docs(); list(); });
    },
    stop(code) { this.watchers.get(code)?.(); this.watchers.delete(code); },
    watchPayouts(code, cb) {
        this.stopPayouts?.();
        this.stopPayouts = this.room(code).collection('payouts').onSnapshot(s => {
            cb(s.docs.map(d => ({ ...d.data(), time: d.data().at?.toDate().toISOString() })));
        }, () => App.showToast('Chưa tải được danh sách nhận thưởng.', 'error'));
    }
};
