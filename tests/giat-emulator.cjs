// Runs only against demo-lixi on loopback.
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { initializeApp, deleteApp } = require("@firebase/app");
const { getAuth, connectAuthEmulator, signInAnonymously } = require("@firebase/auth");
const {
    getFirestore, connectFirestoreEmulator, doc, collection, setDoc, updateDoc, deleteDoc, writeBatch,
    getDocFromServer, getDocsFromServer, serverTimestamp, Timestamp, arrayUnion, setLogLevel
} = require("@firebase/firestore");

setLogLevel("silent"); // Denied writes are expected. Unexpected errors still fail the test.
const apps = [];
const id = () => randomBytes(10).toString("hex");

async function client() {
    const app = initializeApp({ projectId: "demo-lixi", apiKey: "demo-key" }, id());
    apps.push(app);
    const auth = getAuth(app);
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    const db = getFirestore(app);
    connectFirestoreEmulator(db, "127.0.0.1", 8080);
    await signInAnonymously(auth);
    return { db, uid: auth.currentUser.uid };
}

const bag = (user, code) => doc(user.db, "baoGiat", code);
const part = (user, code, slot) => doc(bag(user, code), "parts", String(slot));
const claim = (user, code, who = user) => doc(bag(user, code), "claims", who.uid);
const read = async ref => (await getDocFromServer(ref)).data();
const deny = (action, label) => assert.rejects(action, { code: "permission-denied" }, label);

function make(owner, code, amounts, extra = {}, top = {}) {
    const batch = writeBatch(owner.db);
    batch.set(bag(owner, code), {
        ownerId: owner.uid, ownerName: "Chủ", message: "Lộc", total: amounts.reduce((a, b) => a + b, 0),
        count: amounts.length, taken: [], createdAt: serverTimestamp(), ...top, ...extra
    });
    amounts.forEach((amount, i) => batch.set(part(owner, code, i), { amount }));
    return batch.commit();
}
const take = (user, code) => updateDoc(bag(user, code), { taken: arrayUnion(user.uid) });
async function open(user, code, overrides = {}) {
    const slot = (await read(bag(user, code))).taken.indexOf(user.uid);
    const { amount } = await read(part(user, code, slot));
    await setDoc(claim(user, code), { uid: user.uid, name: "Bé", slot, amount, paid: false, at: serverTimestamp(), ...overrides });
    return amount;
}

async function main() {
    const owner = await client(), a = await client(), b = await client(), c = await client();
    const code = id();
    await deny(make(owner, id(), [5000]), "one share");
    await deny(make(owner, id(), [500, 5000]), "share under 1000");
    await deny(make(owner, id(), Array(21).fill(1000)), "too many shares");
    await deny(make(owner, id(), [1000, 1000], {}, { taken: [owner.uid] }), "preloaded");
    await deny(make(owner, id(), [1000, 1000], { openAt: Timestamp.fromMillis(Date.now() + 61 * 86400000) }), "too far");
    await make(owner, code, [3000, 7000]);
    await deny(setDoc(part(owner, code, 0), { amount: 9000 }), "owner changes a share later");
    await deny(setDoc(part(owner, code, 2), { amount: 9000 }), "owner adds a share later");
    await deny(read(part(a, code, 0)), "peek before taking a slot");
    await deny(read(part(owner, code, 0)), "owner peeks");
    await deny(take(owner, code), "owner grabs");
    await deny(updateDoc(bag(a, code), { taken: [b.uid] }), "take a slot for someone else");
    await take(a, code);
    await deny(updateDoc(bag(a, code), { taken: [a.uid, a.uid] }), "two slots");
    await deny(read(part(a, code, 1)), "peek at the next share");
    await deny(read(part(b, code, 0)), "read another player's share");
    await deny(open(a, code, { amount: 7000 }), "claim the bigger share");
    await deny(open(a, code, { slot: 1 }), "claim another slot");
    await open(a, code);
    await deny(setDoc(claim(a, code), { uid: a.uid, name: "Bé", slot: 0, amount: 3000, paid: false, at: serverTimestamp() }), "claim twice");
    await deny(deleteDoc(claim(a, code)), "delete a claim");
    await deny(updateDoc(claim(a, code), { paid: true }), "player ticks paid");
    await updateDoc(claim(owner, code, a), { paid: true });
    await deny(updateDoc(claim(owner, code, a), { amount: 1000 }), "owner edits a result");
    await deny(updateDoc(bag(owner, code), { total: 1000 }), "owner edits the bag");
    await take(b, code);
    await open(b, code);
    await deny(take(c, code), "bag is empty");
    const claims = await getDocsFromServer(collection(bag(c, code), "claims"));
    assert.equal(claims.docs.reduce((n, d) => n + d.data().amount, 0), 10000);
    console.log("OK: shares stay hidden and cannot be changed.");

    const later = id();
    await make(owner, later, [1000, 1000], { openAt: Timestamp.fromMillis(Date.now() + 8000) });
    await deny(take(a, later), "grab before openAt");
    await new Promise(resolve => setTimeout(resolve, 9000));
    await take(a, later);
    console.log("OK: scheduled bag opens on time.");

    // A whole group taps at the same moment: exactly `count` of them win.
    const rush = id(), amounts = Array.from({ length: 20 }, (_, i) => 1000 * (i + 1));
    const crowd = await Promise.all(Array.from({ length: 25 }, client));
    await make(owner, rush, amounts);
    const started = Date.now();
    const results = await Promise.allSettled(crowd.map(async user => { await take(user, rush); return open(user, rush); }));
    const won = results.filter(r => r.status === "fulfilled").map(r => r.value);
    assert.equal(won.length, 20, results.filter(r => r.status === "rejected").map(r => r.reason.code).join());
    assert.ok(results.every(r => r.status === "fulfilled" || r.reason.code === "permission-denied"));
    assert.deepEqual(won.sort((x, y) => x - y), amounts);
    console.log("OK: 25 players at once, 20 winners, every share once, " + (Date.now() - started) + " ms.");
}

main().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => Promise.all(apps.map(deleteApp)));
