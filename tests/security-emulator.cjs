const assert = require("node:assert/strict");
const { initializeApp, deleteApp } = require("@firebase/app");
const { getAuth, connectAuthEmulator, signInAnonymously, createUserWithEmailAndPassword, signOut } = require("@firebase/auth");
const { getDatabase, connectDatabaseEmulator, ref, get, set, update, remove } = require("@firebase/database");

const projectId = process.env.GCLOUD_PROJECT || "demo-lixi";
const config = {
    apiKey: "demo-key",
    authDomain: `${projectId}.firebaseapp.com`,
    databaseURL: `https://${projectId}.firebaseio.com`,
    projectId
};

async function makeClient(name) {
    const app = initializeApp(config, name);
    const auth = getAuth(app);
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
    const database = getDatabase(app);
    connectDatabaseEmulator(database, "127.0.0.1", 9000);
    if (name === "owner") {
        await createUserWithEmailAndPassword(auth, "owner-" + Date.now() + "@example.invalid", "Demo-Only-123!");
    } else await signInAnonymously(auth);
    return { app, auth, database };
}

async function denied(action, label) {
    try { await action(); }
    catch (error) {
        assert.match(String(error.code || error.message), /permission.?denied|not-authorized|failed-precondition|already-exists|resource-exhausted/i,
            `${label}: unexpected error ${error.code || error.message}`);
        return;
    }
    assert.fail(`${label}: expected rejection`);
}

// Fixtures are seeded exclusively through the local RTDB emulator's admin endpoint.
// Legacy clients may no longer create rooms or reuse old six-digit codes.
async function seedRoom(data) {
    assert.equal(projectId, 'demo-lixi');
    const res = await fetch('http://127.0.0.1:9000/rooms/' + data.code + '.json?ns=demo-lixi', {
        method: 'PUT', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    assert.equal(res.ok, true);
}

function makeRoom(code, ownerId, options = {}) {
    const now = options.createdAtMs || Date.now();
    const prizes = [
        { name: "50,000đ", value: 50000, weight: 99.99 },
        { name: "Thêm 1 lượt", value: -1, weight: 0.01 }
    ];
    return {
        code, ownerId, name: "Phòng kiểm tra miễn phí", mode: "wheel", maxTurns: 1,
        timerHours: options.timerHours ?? 24, greeting: "Chúc may mắn", removePrizeOnWin: false,
        prizes, initialPrizes: prizes, isOpen: true,
        createdAt: new Date(now).toISOString(), createdAtMs: now
    };
}

async function main() {
    const clients = [];
    try {
        const owner = await makeClient("owner"); clients.push(owner);
        const player = await makeClient("player"); clients.push(player);
        const stranger = await makeClient("stranger"); clients.push(stranger);
        const ownerUid = owner.auth.currentUser.uid;
        const playerUid = player.auth.currentUser.uid;
        const baseCode = 100000 + Math.floor(Math.random() * 899900);
        const code = String(baseCode);
        const roomRef = ref(owner.database, `rooms/${code}`);

        await set(ref(player.database, `users/${playerUid}/history`), {
            created: [{ code, name: "Phòng thử", time: new Date().toISOString() }], joined: []
        });
        assert.equal((await get(ref(player.database, `users/${playerUid}/history`))).exists(), true, "users can save their own history");
        await denied(() => get(ref(stranger.database, `users/${playerUid}/history`)), "other accounts cannot read personal history");
        await denied(() => set(ref(player.database, `users/${playerUid}/profile`), { spam: "x" }), "user writes are limited to the history path");
        // Everything the app writes there passes, including old entries without wins. Stuffing it does not.
        const mine = ref(player.database, `users/${playerUid}/history`), when = new Date().toISOString();
        await set(mine, {
            created: [{ code, name: "Phòng thử", time: when }],
            joined: [{ code, name: "Phòng thử", playerName: "Linh", time: when, wins: [{ prizeName: "50,000đ", value: 50000, time: when }] },
                { code: "123456", name: "Phòng cũ", playerName: "Linh", time: when }]
        });
        for (const [label, bad] of [
            ["another list", { spam: [{ code }] }],
            ["a huge string", { created: [{ code, name: "x".repeat(201), time: when }] }],
            ["an unknown field", { created: [{ code, photo: "x" }] }],
            ["a nested object", { created: [{ code: { deep: "x" } }] }],
            ["a plain string", "x".repeat(1000)],
            ["a string in place of wins", { joined: [{ code, wins: "x".repeat(1000) }] }],
            ["an entry past the limit", { joined: { 100: { code } } }],
        ]) await denied(() => set(mine, bad), "history cannot hold " + label);
        // A table older than a day is closed to strangers who only know its code.
        for (const node of ["hoiBan", "baiBan", "phaoBan"]) {
            for (const [code6, age] of [["ABCDEF", 1000], ["ABCDEG", 25 * 3600000]]) {
                const res = await fetch(`http://127.0.0.1:9000/${node}/${code6}.json?ns=demo-lixi`, { method: "PUT", headers: { Authorization: "Bearer owner" }, body: JSON.stringify({ tao: Date.now() - age, ghe: { 0: { n: "A" } } }) });
                assert.equal(res.ok, true);
                const read = () => get(ref(stranger.database, `${node}/${code6}/ghe`));
                if (age < 86400000) assert.equal((await read()).exists(), true, node + ": a fresh table can be read");
                else await denied(read, node + ": an old table cannot be read");
                await fetch(`http://127.0.0.1:9000/${node}/${code6}.json?ns=demo-lixi`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
            }
        }

        await denied(() => set(ref(player.database, `rooms/${code}`), makeRoom(code, playerUid)), "a guest cannot create a room");
        await denied(() => set(roomRef, makeRoom(code, ownerUid)), 'cannot create a legacy room');
        await seedRoom(makeRoom(code, ownerUid));
        assert.equal((await get(roomRef)).exists(), true, "owner can read an existing room");
        await denied(() => get(ref(stranger.database, "rooms")), "stranger cannot list all rooms");
        await denied(() => get(ref(player.database, `rooms/${code}`)), "unjoined player cannot read room data");
        await denied(() => get(ref(stranger.database, `rooms/${code}`)), "stranger cannot enumerate room data from a guessed code");
        await denied(() => set(ref(player.database, `rooms/${code}/history/forged`), {
            requestId: "forged", uid: playerUid, playerName: "Linh", prizeName: "Jackpot",
            value: 999999999, prizeValue: 999999999, prizeIndex: 0, time: new Date().toISOString()
        }), "player cannot write a result");

        const joinedAt = new Date().toISOString();
        await set(ref(player.database, `rooms/${code}/players/${playerUid}`), { uid: playerUid, name: "Linh", joinedAt });
        await set(ref(player.database, `rooms/${code}/members/${playerUid}`), {
            uid: playerUid, name: "Linh", extraTurns: 0, turnsUsed: 0, lastDrawAt: 0
        });
        assert.equal((await get(ref(player.database, `rooms/${code}`))).exists(), true, "joined player can read the room");
        const drawLock = { ownerUid, playerUid, requestId: "draw-lock", startedAt: Date.now(), token: "a".repeat(32) };
        await set(ref(owner.database, `rooms/${code}/drawLock`), drawLock);
        await denied(() => set(ref(player.database, `rooms/${code}/drawLock`), drawLock), "player cannot acquire or alter the host draw lock");
        await denied(() => set(ref(owner.database, `rooms/${code}/drawLock`), { ...drawLock, token: "b".repeat(32) }), "an active host lock cannot be overwritten");
        await remove(ref(owner.database, `rooms/${code}/drawLock`));
        await denied(() => set(ref(player.database, `rooms/${code}/players/${playerUid}/name`), "Changed"), "player identity is immutable");
        await denied(() => set(ref(player.database, `rooms/${code}/members/${playerUid}/turnsUsed`), 0), "player cannot alter their own turn counter");
        await denied(() => update(ref(owner.database, `rooms/${code}`), { maxTurns: 5 }), "settings lock after first player");

        const oldBankInfo = {
            playerName: "Linh", bankName: "Ngân hàng cũ", bankAccount: "123456", bankHolder: "LINH"
        };
        await set(ref(owner.database, `rooms/${code}/bankInfos/old`), oldBankInfo);
        await denied(() => get(ref(player.database, `rooms/${code}`)), "legacy bank details block non-owner room reads");
        await set(ref(owner.database, `bankInfos/${code}/${playerUid}`), {
            uid: playerUid, playerName: "Linh", bankName: "Ngân hàng cũ", bankAccount: "123456",
            bankHolder: "LINH", qrImage: null, time: new Date().toISOString()
        });
        await remove(ref(owner.database, `rooms/${code}/bankInfos`));
        assert.equal((await get(ref(player.database, `rooms/${code}`))).exists(), true, "room reads resume after the owner migrates private data");
        await denied(() => get(ref(stranger.database, `bankInfos/${code}/${playerUid}`)), "bank details stay private");
        await denied(() => set(ref(player.database, `bankInfos/${code}/${playerUid}`), {
            uid: playerUid, playerName: "Linh", bankName: "NH", bankAccount: "123456", bankHolder: "LINH", time: new Date().toISOString()
        }), "player cannot submit bank details before winning");

        await set(ref(player.database, `rooms/${code}/members/${playerUid}/pendingDraw`), {
            requestId: "draw-001", nonce: "0123456789abcdef0123456789abcdef", requestedAt: Date.now()
        });
        await denied(() => set(ref(player.database, `rooms/${code}/drawResults/${playerUid}/draw-001`), {
            ok: true, prize: { name: "Jackpot", value: 999999999 }, prizeIndex: 0, displayPrizes: []
        }), "player cannot decide their own result");

        const result = {
            ok: true,
            prize: { name: "50,000đ", value: 50000, weight: 99.99 },
            prizeIndex: 0,
            displayPrizes: makeRoom(code, ownerUid).prizes,
            extraTurnGranted: false
        };
        const eventKey = "-testdraw001";
        await update(roomRef, {
            [`history/${eventKey}`]: {
                requestId: "draw-001", uid: playerUid, playerName: "Linh", prizeName: "50,000đ",
                value: 50000, prizeValue: 50000, prizeIndex: 0, time: new Date().toISOString()
            },
            [`drawResults/${playerUid}/draw-001`]: result,
            [`members/${playerUid}/turnsUsed`]: 1,
            [`members/${playerUid}/lastDrawAt`]: Date.now(),
            [`members/${playerUid}/pendingDraw`]: null,
            [`winnerClaims/${playerUid}`]: true
        });
        assert.equal((await get(ref(player.database, `rooms/${code}/drawResults/${playerUid}/draw-001`))).val().prize.name, "50,000đ");
        await denied(() => set(ref(player.database, `rooms/${code}/history/${eventKey}/prizeName`), "Jackpot"), "player cannot change a recorded result");
        await denied(() => set(ref(player.database, `rooms/${code}/members/${playerUid}/pendingDraw`), {
            requestId: "draw-002", nonce: "fedcba9876543210fedcba9876543210", requestedAt: Date.now()
        }), "turn count and rate limit are enforced by database rules");

        await set(ref(player.database, `bankInfos/${code}/${playerUid}`), {
            uid: playerUid, playerName: "Linh", bankName: "NH", bankAccount: "123456", bankHolder: "LINH",
            qrImage: null, time: new Date().toISOString()
        });
        assert.equal((await get(ref(owner.database, `bankInfos/${code}/${playerUid}`))).exists(), true, "winner can submit bank details and owner can view them");
        await denied(() => get(ref(stranger.database, `bankInfos/${code}/${playerUid}`)), "stranger cannot read submitted bank details");
        await denied(() => update(ref(stranger.database, `rooms/${code}`), { isOpen: false }), "non-owner cannot manage room");

        await set(ref(owner.database, `rooms/${code}/isOpen`), false);
        await denied(() => set(ref(stranger.database, `rooms/${code}/players/${stranger.auth.currentUser.uid}`), {
            uid: stranger.auth.currentUser.uid, name: "Khách", joinedAt: new Date().toISOString()
        }), "closed room rejects new players");

        const legacyCode = String(baseCode + 2);
        const legacyRoom = { ...makeRoom(legacyCode, ownerUid), bankInfos: [{ playerName: "Cũ", bankName: "NH", bankAccount: "123" }] };
        await seedRoom(legacyRoom);
        await denied(() => set(ref(stranger.database, `rooms/${legacyCode}/players/${stranger.auth.currentUser.uid}`), {
            uid: stranger.auth.currentUser.uid, name: "Khách", joinedAt: new Date().toISOString()
        }), "legacy room requires owner migration before new joins");
        assert.equal((await get(ref(owner.database, `rooms/${legacyCode}`))).exists(), true, "owner can still access a legacy room to migrate it");
        await remove(ref(owner.database, `rooms/${legacyCode}`));

        const ownerPlayCode = String(baseCode + 3);
        await seedRoom(makeRoom(ownerPlayCode, ownerUid));
        await set(ref(owner.database, `rooms/${ownerPlayCode}/players/${ownerUid}`), {
            uid: ownerUid, name: "Chủ phòng", joinedAt: new Date().toISOString()
        });
        await set(ref(owner.database, `rooms/${ownerPlayCode}/members/${ownerUid}`), {
            uid: ownerUid, name: "Chủ phòng", extraTurns: 0, turnsUsed: 0, lastDrawAt: 0
        });
        await update(ref(owner.database, `rooms/${ownerPlayCode}/members/${ownerUid}`), { turnsUsed: 1 });
        await remove(ref(owner.database, `rooms/${ownerPlayCode}`));

        const expiredCode = String(baseCode + 1);
        const expiredRef = ref(owner.database, `rooms/${expiredCode}`);
        await seedRoom(makeRoom(expiredCode, ownerUid, { createdAtMs: Date.now() - 7200000, timerHours: 1 }));
        await denied(() => set(ref(owner.database, `rooms/${expiredCode}/isOpen`), true), "expired room cannot be opened");
        await denied(() => set(ref(stranger.database, `rooms/${expiredCode}/players/${stranger.auth.currentUser.uid}`), {
            uid: stranger.auth.currentUser.uid, name: "Khách", joinedAt: new Date().toISOString()
        }), "expired room rejects new players");
        await remove(expiredRef);

        await denied(() => set(ref(player.database, `bankInfos/${code}/${playerUid}`), {
            uid: playerUid, playerName: "Mai", bankName: "NH", bankAccount: "123", bankHolder: "LINH", time: joinedAt
        }), "cannot claim a different player's name");
        await denied(() => remove(roomRef), "deleting a room cannot orphan its payouts");
        const protectedCode = String(baseCode + 4);
        const gate = ref(owner.database, `rooms/${protectedCode}`);
        const pRoom = ref(player.database, `rooms/${protectedCode}`);
        const playerPath = `rooms/${protectedCode}/players/${playerUid}`;
        const accessPath = `rooms/${protectedCode}/admissions/${playerUid}`;
        const memberPath = `rooms/${protectedCode}/members/${playerUid}`;
        const identity = { uid: playerUid, name: "Linh", joinedAt };
        const initialMember = { uid: playerUid, name: "Linh", extraTurns: 0, turnsUsed: 0, lastDrawAt: 0 };
        await seedRoom({ ...makeRoom(protectedCode, ownerUid), googleOnly: true });
        await denied(() => set(ref(player.database, playerPath), identity), "Google-only rooms reject anonymous players");
        await update(gate, { googleOnly: false, requireApproval: true, removePrizeOnWin: true });
        await denied(() => set(ref(player.database, playerPath), { ...identity, other: "x" }), "unexpected fields rejected");
        await set(ref(player.database, playerPath), identity);
        await denied(() => get(pRoom), "waiting player cannot read a private room");
        await denied(() => set(ref(player.database, accessPath), true), "cannot self-approve");
        await denied(() => set(ref(player.database, memberPath), initialMember), "no member before approval");
        await set(ref(owner.database, accessPath), true);
        assert.equal((await get(pRoom)).exists(), true, "approval unlocks the room");
        await denied(() => set(ref(player.database, memberPath), { ...initialMember, extraTurns: 99 }), "initial turn counts cannot be forged");
        await denied(() => set(ref(player.database, memberPath), { ...initialMember, name: "Mai" }), "member must match player");
        await set(ref(player.database, memberPath), initialMember);
        const request = { requestId: "turn1", nonce: "a".repeat(32), requestedAt: Date.now() };
        await set(ref(player.database, memberPath + "/pendingDraw"), request);
        const lease = { ...drawLock, requestId: request.requestId, startedAt: Date.now() };
        await update(gate, { drawLock: lease });
        await denied(() => update(gate, { lastCommit: "b".repeat(32), prizes: null }), "stale draw cannot take last prize");
        await update(gate, { lastCommit: lease.token, drawLock: null, prizes: null, [`members/${playerUid}/pendingDraw`]: null });
        assert.equal((await get(gate)).child('prizes').exists(), false, "last prize can be taken");
        await denied(() => set(ref(player.database, memberPath + "/pendingDraw"), request), "no draws after last prize");
        await update(gate, { players: null, members: null, admissions: null, prizes: makeRoom(protectedCode, ownerUid).prizes,
            pendingDraws: null, lastCommit: null, createdAt: joinedAt, createdAtMs: Date.now() });
        await remove(gate);

        await denied(() => remove(ref(stranger.database, `bankInfos/${code}/${playerUid}`)), "another account cannot withdraw payout details");
        await remove(ref(player.database, `bankInfos/${code}/${playerUid}`));
        assert.equal((await get(ref(owner.database, `bankInfos/${code}/${playerUid}`))).exists(), false, "winner can remove their details");
        await remove(ref(owner.database, `bankInfos/${code}`));
        await remove(roomRef);
        await denied(() => get(ref(owner.database, `rooms/${code}`)), "deleted room no longer exposes data");
        await denied(() => set(roomRef, makeRoom(code, ownerUid)), 'cannot reuse a deleted legacy code');
        console.log("Spark security checks passed: room privacy, ownership, immutable draws, protected payouts, legacy bank migration, turn limits and expiry.");
    } finally {
        for (const client of clients) {
            await signOut(client.auth).catch(() => {});
            await deleteApp(client.app).catch(() => {});
        }
    }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
