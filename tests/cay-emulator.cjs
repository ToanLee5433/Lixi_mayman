// Runs only against demo-lixi on loopback.
const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { initializeApp, deleteApp } = require("@firebase/app");
const { getAuth, connectAuthEmulator, signInAnonymously } = require("@firebase/auth");
const {
    getFirestore, connectFirestoreEmulator, doc, collection, setDoc, updateDoc, writeBatch,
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

const tree = (user, code) => doc(user.db, "cayChuc", code);
const tag = (user, code, who = user) => doc(tree(user, code), "tags", who.uid);
const wish = (user, code, who = user) => doc(tree(user, code), "wishes", who.uid);
const deny = (action, label) => assert.rejects(action, { code: "permission-denied" }, label);

const plant = (owner, code, openAt, extra = {}) => setDoc(tree(owner, code), {
    ownerId: owner.uid, house: "Nhà", flower: "mai", openAt, createdAt: serverTimestamp(), hung: [], bloomed: false, ...extra
});
function hang(user, code, { place = true, withTag = true, withWish = true, text = "Lộc" } = {}) {
    const batch = writeBatch(user.db);
    if (place) batch.update(tree(user, code), { hung: arrayUnion(user.uid) });
    if (withTag) batch.set(tag(user, code), { uid: user.uid, name: "Bé", at: serverTimestamp() });
    if (withWish) batch.set(wish(user, code), { uid: user.uid, text, at: serverTimestamp() });
    return batch.commit();
}
function remove(owner, code, who) {
    const batch = writeBatch(owner.db);
    batch.delete(tag(owner, code, who));
    batch.delete(wish(owner, code, who));
    return batch.commit();
}

async function main() {
    const owner = await client(), a = await client(), b = await client();
    const soon = () => Timestamp.fromMillis(Date.now() + 3600000);
    const code = id();
    await deny(plant(owner, id(), soon(), { hung: [owner.uid] }), "preloaded");
    await deny(plant(owner, id(), Timestamp.fromMillis(Date.now() + 61 * 86400000)), "too far");
    await deny(plant(owner, id(), soon(), { flower: "cuc" }), "unknown flower");
    await plant(owner, code, soon());
    await deny(hang(a, code, { withTag: false }), "place without a tag");
    await deny(hang(a, code, { withWish: false }), "place without a wish");
    await deny(hang(a, code, { place: false }), "wish without a place");
    await deny(updateDoc(tree(a, code), { hung: [b.uid] }), "take a place for someone else");
    await deny(hang(a, code, { text: "x".repeat(281) }), "too long");
    await hang(a, code);
    await hang(b, code);
    console.log("OK: one place, one tag, one wish.");

    await getDocFromServer(wish(a, code));
    await deny(getDocFromServer(wish(b, code, a)), "read a sealed wish");
    await deny(getDocFromServer(wish(owner, code, a)), "owner peeks");
    await deny(getDocsFromServer(collection(tree(owner, code), "wishes")), "owner lists early");
    assert.equal((await getDocsFromServer(collection(tree(b, code), "tags"))).size, 2);
    await hang(a, code, { place: false, text: "Lời mới" });
    await deny(setDoc(wish(b, code, a), { uid: a.uid, text: "Sửa trộm", at: serverTimestamp() }), "edit another's wish");
    await deny(remove(b, code, a), "player removes another");
    await deny(updateDoc(tree(a, code), { openAt: serverTimestamp(), bloomed: true }), "player opens early");
    await deny(updateDoc(tree(a, code), { bloomed: true }), "player unseals before the time");
    await deny(updateDoc(tree(owner, code), { bloomed: true }), "owner unseals without moving the time");
    await deny(updateDoc(tree(owner, code), { openAt: Timestamp.fromMillis(Date.now() + 7200000) }), "owner delays");
    console.log("OK: wishes stay sealed, even from the owner.");

    await remove(owner, code, b);
    await deny(hang(b, code, { place: false }), "removed player comes back");
    await deny(hang(b, code), "removed player takes a second place");

    await updateDoc(tree(owner, code), { openAt: serverTimestamp(), bloomed: true });
    const all = await getDocsFromServer(collection(tree(b, code), "wishes"));
    assert.deepEqual(all.docs.map(d => d.data().text), ["Lời mới"]);
    await deny(hang(a, code, { place: false }), "edit after bloom");
    const late = await client();
    await hang(late, code);
    console.log("OK: early bloom, late wishes, no edits afterwards.");

    const timed = id();
    await plant(owner, timed, Timestamp.fromMillis(Date.now() + 6000));
    await hang(a, timed);
    await deny(getDocsFromServer(collection(tree(b, timed), "wishes")), "before openAt");
    await deny(updateDoc(tree(b, timed), { bloomed: true }), "unseal before openAt");
    await new Promise(resolve => setTimeout(resolve, 7000));
    await updateDoc(tree(b, timed), { bloomed: true });
    assert.equal((await getDocsFromServer(collection(tree(b, timed), "wishes"))).size, 1);

    const full = id();
    await plant(owner, full, soon());
    const crowd = await Promise.all(Array.from({ length: 64 }, client));
    const results = await Promise.allSettled(crowd.map(user => hang(user, full)));
    assert.equal(results.filter(r => r.status === "fulfilled").length, 60, results.filter(r => r.status === "rejected").map(r => r.reason.code).join());
    console.log("OK: blooms on time, 60 places per tree.");
}

main().catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => Promise.all(apps.map(deleteApp)));
