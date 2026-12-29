// Runs only against demo-lixi on loopback. A fresh code leaves previous runs intact.
const assert = require("node:assert/strict");
const { createHash, randomBytes, randomInt } = require("node:crypto");
const { initializeApp, deleteApp } = require("@firebase/app");
const {
    getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword
} = require("@firebase/auth");
const {
    getFirestore, connectFirestoreEmulator, doc, collection, setDoc, updateDoc, deleteDoc,
    getDocFromServer, getDocsFromServer, serverTimestamp, Timestamp, disableNetwork, enableNetwork, setLogLevel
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

// Hẹn giờ: vào chờ được trước giờ, chỉ rút được từ openAt, chủ phòng chỉ mở sớm được.
async function main() {
    const owner = await client("Chủ", true), player = await client("Linh"), peer = await client("An");
    const at = ms => Timestamp.fromMillis(Date.now() + ms);
    const code = newCode(), admin = room(owner, code), game = room(player, code);
    const base = configuration(owner, code);
    await deny(setDoc(admin, { ...base, openAt: at(61 * 86400000) }), "too far ahead");
    await deny(setDoc(admin, { ...base, openAt: at(-2 * 3600000) }), "backdated");
    await deny(setDoc(admin, { ...base, openAt: "later" }), "not a timestamp");
    await setDoc(admin, { ...base, openAt: at(8000), timerHours: 1 });
    await join(player, code);
    await deny(reserve(player, code), "draw before openAt");
    await deny(updateDoc(game, { openAt: serverTimestamp() }), "player opens the room");
    await deny(updateDoc(admin, { openAt: at(3600000) }), "host pushes the time back");
    await deny(updateDoc(admin, { openAt: at(-1000) }), "host writes a chosen time");
    await new Promise(resolve => setTimeout(resolve, 9000));
    await reserve(player, code);
    await updateDoc(game, settlement(await read(game)));
    await deny(updateDoc(admin, { openAt: serverTimestamp() }), "move openAt after opening");
    console.log("OK: scheduled room refuses early draws and opens on time.");

    const early = newCode();
    await setDoc(room(owner, early), { ...configuration(owner, early), openAt: at(3600000) });
    await join(peer, early);
    await deny(reserve(peer, early), "draw an hour early");
    await updateDoc(room(owner, early), { openAt: serverTimestamp() });
    await reserve(peer, early);
    console.log("OK: host opens early.");

    const plain = newCode();
    await setDoc(room(owner, plain), configuration(owner, plain));
    await deny(updateDoc(room(owner, plain), { openAt: serverTimestamp() }), "add openAt to an open room");
    console.log("OK: rooms without openAt are unchanged.");
}

main().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => Promise.all(apps.map(deleteApp)));
