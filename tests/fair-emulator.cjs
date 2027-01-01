// Runs only against demo-lixi on loopback. A fresh code leaves previous runs intact.
const assert = require("node:assert/strict");
const { createHash, randomBytes, randomInt } = require("node:crypto");
const { initializeApp, deleteApp } = require("@firebase/app");
const {
    getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword
} = require("@firebase/auth");
const {
    getFirestore, connectFirestoreEmulator, doc, collection, setDoc, updateDoc, deleteDoc,
    getDocFromServer, getDocsFromServer, serverTimestamp, disableNetwork, enableNetwork, setLogLevel
} = require("@firebase/firestore");

setLogLevel("silent"); // Denied writes are expected. Unexpected errors still fail the test.
const apps = [];
const requestId = () => randomBytes(16).toString("hex");
const newCode = () => String(randomInt(1000000, 10000000));

async function client(name, host = false) {
    const app = initializeApp({ projectId: "demo-lixi", apiKey: "demo-key" }, name);
    apps.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    if (host) await createUserWithEmailAndPassword(auth, requestId() + "@example.invalid", "Test-Only-123!");
    else await signInAnonymously(auth);
    return { db, name, uid: auth.currentUser.uid };
}

const room = (user, code) => doc(user.db, "tetRooms", code);
const entry = (user, code, who = user) => doc(room(user, code), "entrants", who.uid);
const payout = (user, code, who = user) => doc(room(user, code), "payouts", who.uid);
const read = async ref => (await getDocFromServer(ref)).data();
const deny = (action, label) => assert.rejects(action, { code: "permission-denied" }, label);

function configuration(owner, code, count = 2) {
    const prizes = Array.from({ length: count }, (_, i) => ({
        name: "Giải " + (i + 1), value: 10000 * (i + 1),
        w: Math.floor(10000 / count) + Number(i < 10000 % count)
    }));
    return {
        code, ownerId: owner.uid, name: "Tết", mode: "wheel", googleOnly: false, requireApproval: false,
        maxTurns: 1, timerHours: 24, greeting: "", removePrizeOnWin: false, isOpen: true,
        createdAt: serverTimestamp(), prizes, remaining: prizes.map((_, i) => i), events: [], pending: null, counts: {}
    };
}
function join(user, code, approved = true) {
    return setDoc(entry(user, code), { name: user.name, uid: user.uid, joinedAt: serverTimestamp(), approved });
}
function reserve(user, code, overrides = {}) {
    return updateDoc(room(user, code), {
        pending: { id: requestId(), uid: user.uid, playerName: user.name, at: serverTimestamp(), ...overrides }
    });
}

// Recalculate the selection independently from the stored ticket, using the
// exact nanosecond timestamp returned by the server, not the client's clock.
function indexOfPrize(r) {
    const { uid, id, at } = r.pending;
    const input = [r.code, uid, id, at.seconds * 1000 + Math.floor(at.nanoseconds / 1e6), at.nanoseconds].join("|");
    const draw = createHash("sha256").update(input).digest().readUInt32BE();
    const total = r.remaining.reduce((sum, i) => sum + r.prizes[i].w, 0);
    let bucket = draw % total;
    return r.remaining.find(i => (bucket -= r.prizes[i].w) < 0);
}
function settlement(r, index = indexOfPrize(r)) {
    const { uid, id } = r.pending;
    const before = r.counts[uid] || { ids: [], bonus: 0, won: false };
    const value = r.prizes[index].value;
    return {
        events: [...r.events, { ...r.pending, index }], pending: null,
        remaining: r.removePrizeOnWin ? r.remaining.filter(i => i !== index) : r.remaining,
        counts: { ...r.counts, [uid]: {
            ids: [...before.ids, id], bonus: Math.min(10, before.bonus + Number(value === -1)),
            won: before.won || value > 0
        } }
    };
}

async function checkAdmissionsAndIntegrity(owner, player, peer) {
    const code = newCode(), admin = room(owner, code), game = room(player, code);
    const base = configuration(owner, code);
    await deny(setDoc(game, configuration(player, code)), "guest hosting");
    await deny(setDoc(admin, { ...base, events: [{ uid: owner.uid }] }), "preloaded result");
    await deny(setDoc(admin, { ...base, remaining: [0, 0] }), "duplicate slots");
    await deny(setDoc(admin, { ...base, prizes: base.prizes.map(p => ({ ...p, w: 5001 })) }), "wrong weight sum");
    await deny(setDoc(admin, configuration(owner, code, 13)), "too many prizes");
    await setDoc(admin, { ...base, requireApproval: true });
    await deny(join(owner, code), "owners cannot play in their own room");
    await deny(updateDoc(admin, { maxTurns: 10 }), "edit before first player");
    await deny(updateDoc(admin, { prizes: base.prizes.reverse() }), "change reward order");
    await deny(deleteDoc(admin), "delete room");
    await deny(getDocsFromServer(collection(peer.db, "tetRooms")), "room enumeration");
    await deny(read(game), "read via room code only");
    await deny(join(player, code), "bypass approval on join");
    await join(player, code, false);
    await deny(read(game), "read before approval");
    await deny(reserve(player, code), "play before approval");
    await deny(updateDoc(entry(player, code), { approved: true }), "self-approval");
    await deny(updateDoc(entry(owner, code, player), { approved: true, name: "Mai" }), "host changes identity");
    await updateDoc(entry(owner, code, player), { approved: true });
    await deny(updateDoc(entry(owner, code, player), { approved: false }), "host revokes approval");
    await deny(updateDoc(entry(player, code), { name: "Lan" }), "rename after joining");
    await deny(updateDoc(game, { isOpen: false }), "player closes room");
    await deny(reserve(player, code, { at: new Date(0) }), "forged draw time");
    await deny(reserve(player, code, { playerName: "Mai" }), "forged identity");
    await deny(reserve(owner, code, { uid: player.uid, playerName: player.name }), "host draws for someone else");
    await deny(reserve(player, code, { index: 0 }), "preselected prize");

    const details = {
        uid: player.uid, playerName: player.name, bankName: "DEMO", bankAccount: "123",
        bankHolder: "DEMO", qrImage: null, at: serverTimestamp()
    };
    await deny(setDoc(payout(player, code), details), "payout before draw");
    await reserve(player, code);
    const reserved = await read(game);
    const result = settlement(reserved);
    const wrong = settlement(reserved, 1 - indexOfPrize(reserved));
    await deny(updateDoc(admin, wrong), "host selects wrong prize");
    await deny(updateDoc(game, wrong), "player selects wrong prize");
    await deny(updateDoc(admin, { pending: null }), "host cancels draw");
    await deny(updateDoc(game, { pending: null }), "player cancels draw");
    await deny(reserve(player, code), "replace pending draw");
    await deny(updateDoc(room(peer, code), result), "unapproved settlement");
    await deny(updateDoc(game, { ...result, counts: {} }), "settle without consuming a turn");
    await deny(updateDoc(admin, { ...result, events: result.events.concat(result.events) }), "double settlement");
    await updateDoc(admin, { isOpen: false });
    await deny(join(peer, code, false), "join closed room");
    await updateDoc(game, result); // Closing after reservation must not discard a winning ticket.
    await updateDoc(admin, { isOpen: true });
    await deny(reserve(player, code), "turn limit");
    await deny(updateDoc(admin, { events: [], counts: {} }), "reset history");
    await deny(updateDoc(admin, { events: wrong.events }), "rewrite history");
    await deny(deleteDoc(admin), "delete results");
    assert.deepEqual((await read(game)).events, result.events);

    await join(peer, code, false);
    await updateDoc(entry(owner, code, peer), { approved: true });
    await deny(setDoc(payout(player, code), { ...details, playerName: "Mai" }), "false bank identity");
    await deny(setDoc(payout(player, code), { ...details, qrImage: "https://example.invalid" }), "external QR");
    await setDoc(payout(player, code), details);
    assert.equal((await read(payout(owner, code, player))).bankAccount, details.bankAccount);
    await deny(read(payout(peer, code, player)), "peer reads payout");
    await deny(getDocsFromServer(collection(room(peer, code), "payouts")), "peer lists payouts");
    await deny(getDocsFromServer(collection(room(peer, code), "entrants")), "peer lists entrants");
    await deny(updateDoc(payout(owner, code, player), { bankAccount: "456" }), "host alters payout");
    await deny(deleteDoc(payout(owner, code, player)), "host withdraws payout");
    await deny(deleteDoc(payout(peer, code, player)), "peer withdraws payout");
    await deleteDoc(payout(player, code));
    assert.equal(await read(payout(owner, code, player)), undefined);

    // "Handed over": the host's mark replaces the bank details in one write.
    const mark = (who, change = {}) => ({ uid: who.uid, playerName: who.name, paid: true, at: serverTimestamp(), ...change });
    await setDoc(payout(player, code), details);
    await deny(setDoc(payout(peer, code, player), mark(player)), "peer marks paid");
    await deny(setDoc(payout(player, code), mark(player)), "player marks paid");
    await deny(updateDoc(payout(owner, code, player), { paid: true, at: serverTimestamp() }), "mark keeps the account");
    await deny(setDoc(payout(owner, code, player), mark(player, { bankAccount: "456" })), "account inside the mark");
    await deny(setDoc(payout(owner, code, player), mark(player, { playerName: "Mai" })), "host renames winner");
    await deny(setDoc(payout(owner, code, player), mark(player, { paid: false })), "false mark");
    await deny(setDoc(payout(owner, code, peer), mark(peer)), "mark for a non-winner");
    await setDoc(payout(owner, code, player), mark(player));
    const done = await read(payout(player, code));
    assert.deepEqual(Object.keys(done).sort(), ["at", "paid", "playerName", "uid"], "no bank detail is left");
    await deny(read(payout(peer, code, player)), "peer reads the mark");
    await deny(setDoc(payout(player, code), details), "player sends again after the mark");
    await deny(deleteDoc(payout(player, code)), "player lifts the mark");
    await deny(deleteDoc(payout(peer, code, player)), "peer lifts the mark");
    await setDoc(payout(owner, code, player), mark(player)); // again, after paying for a later win
    await deleteDoc(payout(owner, code, player));
    await setDoc(payout(player, code), details);
    await deny(deleteDoc(payout(owner, code, player)), "host withdraws payout after undo");
    await deleteDoc(payout(player, code));
    await setDoc(payout(owner, code, player), mark(player)); // someone paid in person never sent details
    console.log("OK: the host's mark removes the bank details and nobody else can set or lift it.");
    console.log("OK: approval, frozen rules, non-cancellable tickets, immutable results, payouts.");
}

async function checkOfflineAndRace(owner, player, peer) {
    const code = newCode(), game = room(player, code), other = room(peer, code);
    await setDoc(room(owner, code), {
        ...configuration(owner, code, 12), removePrizeOnWin: true, maxTurns: 10
    });
    await disableNetwork(owner.db);
    try {
        await Promise.all([join(player, code), join(peer, code)]);
        const firstId = requestId();
        await reserve(player, code, { id: firstId });
        await disableNetwork(player.db);
        try {
            const ticket = await read(other);
            const result = settlement(ticket);
            await deny(updateDoc(other, { ...result, remaining: ticket.remaining }), "reuse won prize");
            await updateDoc(other, result);
        } finally { await enableNetwork(player.db); }
        await deny(reserve(player, code, { id: firstId }), "replay while turns remain");
        const races = await Promise.allSettled([reserve(player, code), reserve(peer, code)]);
        assert.equal(races.filter(r => r.status === "fulfilled").length, 1);
        assert.equal(races.find(r => r.status === "rejected")?.reason.code, "permission-denied");
        const next = await read(other);
        const valid = settlement(next);
        await deny(updateDoc(other, { ...valid, events: valid.events.slice(1) }), "omit older result");
        await updateDoc(other, valid);
        for (let i = 2; i < 12; i++) {
            await reserve(i % 2 ? player : peer, code);
            await updateDoc(game, settlement(await read(game)));
        }
        const final = await read(other);
        assert.deepEqual(final.remaining, []);
        assert.equal(final.events.length, 12);
        assert.equal(new Set(final.events.map(e => e.index)).size, 12);
        assert.equal(final.events[0].id, firstId);
        await deny(reserve(peer, code), "no prizes left");
    } finally { await enableNetwork(owner.db); }
    assert.equal((await read(room(owner, code))).events.length, 12);
    console.log("OK: host offline, claimant disconnected, recovery, replay, race, 12 unique awards.");
}

async function checkBonusAndProvider(owner, player) {
    const googleCode = newCode();
    await setDoc(room(owner, googleCode), { ...configuration(owner, googleCode), googleOnly: true });
    await deny(join(player, googleCode), "anonymous player in Google-only room");
    const code = newCode(), game = room(player, code);
    const data = configuration(owner, code);
    data.prizes.forEach(p => { p.value = -1; });
    await setDoc(room(owner, code), data);
    await join(player, code);
    for (let i = 0; i < 11; i++) {
        await reserve(player, code);
        await updateDoc(game, settlement(await read(game)));
    }
    const counts = (await read(game)).counts[player.uid];
    assert.equal(counts.bonus, 10);
    assert.equal(counts.won, false);
    await deny(reserve(player, code), "bonus limit");
    console.log("OK: Google-only gate and 10-turn bonus cap.");
}

// The write that settles the waiting ticket may also take the next slot, and nothing more.
async function checkSettleAndReserve(owner, player, peer) {
    const code = newCode(), game = room(player, code), other = room(peer, code);
    const ticket = (who, change = {}) => ({ id: requestId(), uid: who.uid, playerName: who.name, at: serverTimestamp(), ...change });
    // The largest room the form can make: twelve prizes, a scheduled opening and a time limit.
    await setDoc(room(owner, code), { ...configuration(owner, code, 12), openAt: serverTimestamp() });
    await join(player, code);
    await join(peer, code);
    await reserve(player, code);
    const waiting = await read(other);
    const result = settlement(waiting);
    const wrong = settlement(waiting, (indexOfPrize(waiting) + 1) % 12);
    await deny(updateDoc(other, { ...wrong, pending: ticket(peer) }), "wrong prize with the next ticket");
    await deny(updateDoc(other, { ...result, pending: ticket(player) }), "take a slot for someone else");
    await deny(updateDoc(other, { ...result, pending: ticket(peer, { at: new Date(0) }) }), "forged time in the same write");
    await deny(updateDoc(game, { ...result, pending: ticket(player) }), "go past the turn limit in the same write");
    await deny(updateDoc(other, { pending: ticket(peer) }), "replace the ticket without settling it");
    await updateDoc(other, { ...result, pending: ticket(peer) });
    const next = await read(game);
    assert.deepEqual(next.events, result.events);
    assert.equal(next.pending.uid, peer.uid);
    await updateDoc(other, settlement(await read(other)));
    assert.equal((await read(game)).events.length, 2);

    // Closing the room still settles the waiting ticket but hands out no new one.
    const shut = newCode();
    await setDoc(room(owner, shut), configuration(owner, shut));
    await join(player, shut);
    await join(peer, shut);
    await reserve(player, shut);
    await updateDoc(room(owner, shut), { isOpen: false });
    const last = await read(room(peer, shut));
    await deny(updateDoc(room(peer, shut), { ...settlement(last), pending: ticket(peer) }), "new ticket in a closed room");
    await updateDoc(room(peer, shut), settlement(last));
    console.log("OK: settle and take the next slot in one write, within the same limits.");
}

async function main() {
    const owner = await client("Chủ", true), player = await client("Linh"), peer = await client("An");
    await checkAdmissionsAndIntegrity(owner, player, peer);
    await checkOfflineAndRace(owner, player, peer);
    await checkBonusAndProvider(owner, player);
    await checkSettleAndReserve(owner, player, peer);
}

main().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => Promise.all(apps.map(deleteApp)));
