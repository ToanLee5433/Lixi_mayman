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

const join2 = (user, code, extra = {}, approved = true) => setDoc(entry(user, code), { name: user.name, uid: user.uid, joinedAt: serverTimestamp(), approved, ...extra });
const draw = async (user, code) => { await reserve(user, code); const r = await read(room(user, code)); await updateDoc(room(user, code), settlement(r)); };
const ok = text => console.log('PASS |', text);

async function run() {
    const owner = await client("Chú Ba", true);
    const [a, b, c, d] = await Promise.all(["An", "Bé Ba", "Cu Tí", "Dì Út"].map(name => client(name)));

    let code = newCode();
    await setDoc(room(owner, code), { ...configuration(owner, code), limit: 3 });
    for (const who of [a, b, c, d]) await join2(who, code);
    await draw(a, code); await draw(b, code);
    // Chỉ còn một bao: không được chốt lượt này rồi giữ luôn chỗ cho lượt thứ tư.
    await reserve(c, code);
    const waiting = await read(room(c, code));
    await deny(updateDoc(room(d, code), { ...settlement(waiting), pending: { id: requestId(), uid: d.uid, playerName: d.name, at: serverTimestamp() } }), "chained draw past the last bag");
    await updateDoc(room(c, code), settlement(waiting));
    await deny(reserve(d, code), "a fourth draw from three bags");
    ok('Ba bao: bốc đủ ba lượt, lượt thứ tư bị chặn kể cả khi ghi gộp');

    const late = await client("Tới muộn");
    await join2(late, code);
    assert.equal((await read(room(late, code))).events.length, 3);
    await deny(reserve(late, code), "latecomer draws from an empty room");
    ok('Người tới muộn vẫn vào xem được bảng, nhưng không bốc được');

    await deny(updateDoc(room(d, code), { limit: 4 }), "guest adds a bag");
    await deny(updateDoc(room(owner, code), { limit: 2 }), "host takes bags back");
    await deny(updateDoc(room(owner, code), { limit: 401 }), "over the hard cap");
    await deny(updateDoc(room(owner, code), { limit: "9" }), "not a number");
    await updateDoc(room(owner, code), { limit: 8 });
    await draw(d, code);
    ok('Chỉ chủ phòng thêm bao, không bớt được; thêm xong người đang chờ bốc được');

    code = newCode();
    await setDoc(room(owner, code), configuration(owner, code));
    await join2(a, code, { may: "0123456789ab" });
    await deny(updateDoc(room(owner, code), { limit: 5 }), "adding a cap to an open room");
    await draw(a, code);
    ok('Phòng không đặt số bao chạy như cũ');
    assert.equal((await read(entry(owner, code, a))).may, "0123456789ab");
    await deny(read(entry(b, code, a)), "another guest reads the device mark");
    await deny(join2(b, code, { may: "x".repeat(17) }), "oversized mark");
    await deny(join2(b, code, { may: 5 }), "mark that is not text");
    ok('Dấu máy: chỉ chủ phòng và chính người đó đọc được, không nhét được dữ liệu khác');

    code = newCode();
    const gifts = configuration(owner, code);
    gifts.prizes = gifts.prizes.map(p => ({ ...p, value: 0 }));
    await setDoc(room(owner, code), gifts);
    await join2(a, code); await join2(b, code);
    await draw(a, code);
    const mark = who => ({ uid: who.uid, playerName: who.name, paid: true, at: serverTimestamp() });
    await setDoc(payout(owner, code, a), mark(a));
    await deny(setDoc(payout(owner, code, b), mark(b)), "mark for someone who never drew");
    ok('Quà không phải tiền cũng đánh dấu đã trao được, người chưa bốc thì không');

    // Đầy nhất: 12 giải, hẹn giờ, đặt số bao. Luật có trần số phép tính và giải nằm càng sau càng tốn,
    // nên bốc gộp nhiều lượt, đi qua cả những giải cuối, ở cả phòng giải lặp lại và phòng trúng là bỏ giải.
    for (const removePrizeOnWin of [false, true]) {
        code = newCode(); const players = [a, b, c, d];
        await setDoc(room(owner, code), { ...configuration(owner, code, 12), openAt: serverTimestamp(), limit: 400, removePrizeOnWin, maxTurns: 10 });
        for (const who of players) await join2(who, code, { may: "0123456789ab" });
        await reserve(a, code);
        const seen = new Set(), draws = removePrizeOnWin ? 11 : 38;
        for (let k = 1; k <= draws; k++) {
            const who = players[k % 4], now = await read(room(who, code)); seen.add(indexOfPrize(now));
            await updateDoc(room(who, code), { ...settlement(now), pending: { id: requestId(), uid: who.uid, playerName: who.name, at: serverTimestamp() } });
        }
        const last = await read(room(d, code)); await updateDoc(room(d, code), settlement(last));
        assert.equal((await read(room(owner, code))).events.length, draws + 1);
        if (!removePrizeOnWin) assert(Math.max(...seen) >= 10, 'chưa bốc trúng giải cuối, chạy lại');
        await deny(updateDoc(room(a, code), { isOpen: false }), "guest closes the room");
        await deny(updateDoc(room(owner, code), { limit: 400, isOpen: false, name: "Khác" }), "host edits other fields");
        await updateDoc(room(owner, code), { isOpen: false });
    }
    ok('Phòng đầy nhất: bốc gộp liên tiếp đều chạy, khách không đụng được quyền chủ phòng');

    code = newCode();
    await setDoc(room(owner, code), configuration(owner, code));
    const cover = who => doc(room(who, code), "bia", "bia");
    await setDoc(cover(owner), { name: "Tết nhà Chú Ba", limit: 10 });
    assert.equal((await read(cover(a))).name, "Tết nhà Chú Ba");
    await deny(setDoc(cover(a), { name: "Giả mạo" }), "guest rewrites the invitation");
    await deny(setDoc(cover(owner), { name: "x".repeat(61) }), "name too long");
    await deny(setDoc(cover(owner), { name: "Tết", note: "chuyển khoản trước nhé" }), "extra text on the invitation");
    await deny(setDoc(doc(room(owner, code), "bia", "khac"), { name: "Tết" }), "second cover");
    ok('Bìa thư mời: chỉ chủ phòng ghi, ai có mã đọc được, chỉ có tên và số bao');
}
run().then(() => console.log('Envelope cap rules OK.'))
    .catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => Promise.all(apps.map(deleteApp)));
