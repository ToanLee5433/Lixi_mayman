// Run with node tests/gop-core.cjs. Checks the fruit game's rules and physics without a browser.
const assert = require('node:assert/strict');
const G = require('../gop-core.js');
const run = (g, seconds) => { const events = []; for (let i = 0; i < seconds / G.STEP && !g.over; i++) { g.step(); events.push(...g.take()); } return events; };
const put = (g, tier, x, y) => { g.held = tier; g.wait = 0; g.drop(x); const b = g.bodies.at(-1); b.y = b.py = y ?? b.y; return b; };

// Hai quả giống nhau chạm nhau thành một quả bậc trên, khác nhau thì không.
let g = G.create({ seed: 5 });
put(g, 0, 170); run(g, .8); put(g, 0, 172);
let events = run(g, 1.5), merge = events.find(e => e.type === 'merge');
assert.equal(merge.tier, 1); assert.equal(merge.chain, 1); assert.equal(g.score, 1);
assert.deepEqual(g.bodies.map(b => b.tier), [1]);
g = G.create({ seed: 5 }); put(g, 0, 170); run(g, .8); put(g, 2, 172); run(g, 1.5);
assert.equal(g.bodies.length, 2); assert.equal(g.score, 0);

// Chuỗi lộc: hạt dưa thành sung, sung chạm sung thành cam. Thả nhanh ở hai chỗ xa nhau không thành chuỗi.
g = G.create({ seed: 5 }); put(g, 0, 60); put(g, 0, 300); run(g, .8); put(g, 0, 61); put(g, 0, 299); events = run(g, 1.2);
assert.deepEqual(events.filter(e => e.type === 'merge').map(e => e.chain), [1, 1]);
g = G.create({ seed: 5 }); put(g, 1, 22); run(g, .9); const seed = put(g, 0, 58); run(g, .9); put(g, 0, seed.x); events = run(g, 1.6);
assert.equal(Math.max(...events.filter(e => e.type === 'merge').map(e => e.chain)), 2, 'a cascade grows the chain');

// Gộp sát câu hỏi thì câu hỏi tan. Câu hỏi không tự gộp với nhau.
g = G.create({ seed: 5 }); g.throwIn(3, 0); run(g, 3); assert.equal(g.bodies.filter(b => b.tier === G.JUNK).length, 3);
const near = g.bodies[0]; put(g, 2, near.x); run(g, .7); put(g, 2, near.x); events = run(g, 1.5);
assert.ok(events.some(e => e.type === 'pop'));

// Mâm hôm nay: cùng ngày thì cùng thứ tự quả, đủ 60 quả thì hết ván, đủ bảy kiểu trong bảy ngày.
const order = day => { const d = G.daily(day), w = G.create({ seed: d.seed, limit: d.limit }), list = []; while (w.held !== null) { list.push(w.held); w.wait = 0; w.drop(180); w.bodies.length = 0; } return list.join(''); };
assert.equal(order('2026-12-24'), order('2026-12-24')); assert.notEqual(order('2026-12-24'), order('2026-12-25')); assert.equal(order('2026-12-24').length, 60);
assert.equal(new Set(Array.from({ length: 7 }, (_, i) => G.daily(new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10)).twist.id)).size, 7);

// Máy chơi trọn ván ở mọi kiểu mâm: không quả nào lọt ra ngoài, ván nào cũng kết thúc.
G.twists.forEach((twist, i) => {
    const w = G.create({ seed: 40 + i, twist, limit: 60 }), mind = { ...G.relatives[2] }, random = G.rng(i);
    while (!w.over && w.time < 200) { G.turn(w, mind, random); w.take(); for (const b of w.bodies) assert.ok(b.x > -6 && b.x < G.W + 6 && b.y < G.H + 6 && Number.isFinite(b.a), twist.id + ' lost a fruit'); }
    assert.ok(w.over, twist.id + ' must end'); assert.ok(w.score > 100);
});
// Không chơi khéo thì phải có lúc tràn mâm, và Dê cứu được mâm đã tràn.
g = G.create({ seed: 9 }); const random = G.rng(2);
while (!g.over && g.time < 400) { if (g.wait === 0) g.drop(random() * G.W); g.step(); g.take(); }
assert.equal(g.reason, 'tran'); g.rescue(); assert.equal(g.over, false); run(g, 1); assert.equal(g.over, false);
// Ném câu hỏi: cần chuỗi x3 hoặc quả từ thanh long trở lên, tối đa bốn câu.
assert.equal(G.attack({ chain: 2, tier: 3 }), 0); assert.equal(G.attack({ chain: 3, tier: 3 }), 1); assert.equal(G.attack({ chain: 1, tier: 6 }), 1); assert.equal(G.attack({ chain: 9, tier: 10 }), 4);
assert.equal(G.rankOf(0), 'Khách ghé ăn mứt'); assert.equal(G.rankOf(99999), 'Trưởng ban Hậu cần Tết');
console.log('Gop qua core: ok');
