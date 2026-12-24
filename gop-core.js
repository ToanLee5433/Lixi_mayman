// Gộp quả: luật chơi, vật lý và người chơi máy. Không đụng tới trang web để chạy thử được bằng node.
const GopCore = (() => {
    const W = 360, H = 560, LINE = 128, DROP = 74, FLOOR = H - 10, STEP = 1 / 60, SUB = 6;
    const radii = [15, 20, 26, 33, 41, 49, 58, 68, 78, 90, 104];
    const names = ['hạt dưa', 'sung', 'cam', 'hồng', 'xoài', 'mãng cầu', 'thanh long', 'bưởi', 'dừa', 'dưa hấu', 'Dê Lộc'];
    const JUNK = -1, JUNK_R = 25;
    // Chữ ngắn nằm trên bóng, câu đầy đủ do họ hàng nói.
    const questions = [
        ['Cưới?', 'Bao giờ cho cô ăn cưới đây con?'], ['Lương?', 'Lương tháng nhiêu, nói bác nghe coi.'], ['Người yêu?', 'Người yêu đâu sao không dắt về?'],
        ['Mập?', 'Dạo này coi bộ có da có thịt ha.'], ['Mua nhà?', 'Con người ta mua nhà rồi đó con.'], ['Thưởng?', 'Thưởng Tết năm nay được mấy tháng?'],
        ['Điểm?', 'Học kỳ này xếp thứ mấy lớp?'], ['Có con?', 'Chừng nào có em bé cho bà bồng?'], ['Mua xe?', 'Chưa mua xe hơi hả con?'],
        ['Bao tuổi?', 'Năm nay bao tuổi rồi mà chưa gì hết vậy?'], ['Rửa chén?', 'Ăn xong nhớ rửa chén nha con.'], ['Hát đi?', 'Lên hát một bài cho cả nhà nghe coi!']
    ];
    // Mỗi ngày một kiểu mâm, cả nước chơi cùng một thứ tự quả.
    const twists = [
        { id: 'thuong', name: 'Mâm chuẩn', text: 'Không mánh, không mẹo. Tay ai nấy gộp.' },
        { id: 'nghieng', name: 'Mâm kê lệch', text: 'Bàn thờ kê vội nên quả cứ lăn về bên phải.', tilt: 0.16 },
        { id: 'nhe', name: 'Quả bay', text: 'Quả rơi chậm như đang tiếc Tết.', gravity: 0.34 },
        { id: 'tron', name: 'Mâm bôi mỡ', text: 'Vừa bưng thịt kho qua, trơn khỏi bàn.', slip: 0 },
        { id: 'to', name: 'Quả tăng trọng', text: 'Quả nào cũng ăn Tết hơi nhiều.', scale: 1.13 },
        { id: 'hoi', name: 'Họ hàng ghé chơi', text: 'Cứ mười hai quả lại rớt xuống một câu hỏi.', nosy: 12 },
        { id: 'nay', name: 'Mâm lò xo', text: 'Thả xuống là nảy tưng tưng.', bounce: 0.62 }
    ];
    const DAILY_FRUITS = 60;

    function rng(seed) { // mulberry32
        let a = seed >>> 0;
        return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    }
    const hash = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
    const daily = day => ({ seed: hash('mam-' + day), twist: twists[Math.floor(Date.parse(day) / 864e5) % twists.length], limit: DAILY_FRUITS });
    const pointsFor = tier => tier * (tier + 1) / 2;

    function create({ seed = 1, twist = twists[0], limit = Infinity } = {}) {
        const next = rng(seed), nosy = rng(seed ^ 0x9e3779b9);
        const roll = () => { const r = next(); return r < .27 ? 0 : r < .52 ? 1 : r < .74 ? 2 : r < .90 ? 3 : 4; };
        const g = { bodies: [], score: 0, time: 0, chain: 0, chainAt: -9, bestChain: 0, biggest: 0, made: Array(11).fill(0), dropped: 0, over: false, reason: '', wait: 0, danger: 0, held: roll(), queue: roll(), limit, twist, events: [], pending: 0, meter: 0, id: 0 };
        const scale = twist.scale || 1, gravity = 1500 * (twist.gravity || 1), tilt = gravity * (twist.tilt || 0), slip = twist.slip ?? .35, bounce = twist.bounce || .12;
        const radius = tier => tier === JUNK ? JUNK_R : radii[tier] * scale;
        const emit = (type, data) => g.events.push({ type, ...data });

        function add(tier, x, y, extra) {
            const r = radius(tier), body = { id: ++g.id, tier, x: Math.min(W - r, Math.max(r, x)), y, r, full: r, vx: 0, vy: 0, a: 0, w: 0, age: 0, high: 0, ...extra };
            body.px = body.x; body.py = body.y; body.pa = body.a;
            g.bodies.push(body); return body;
        }
        const dropY = tier => DROP + Math.max(0, radius(tier) - 26) * .6; // Quả to treo thấp hơn để không che mặt dê
        const clampX = x => { const r = radius(g.held); return Math.min(W - r - 1, Math.max(r + 1, x)); };
        function drop(x) {
            if (g.over || g.wait > 0 || g.held === null) return false;
            add(g.held, clampX(x), dropY(g.held), { vy: 260, a: (nosy() - .5) * .5 });
            g.dropped++; emit('drop', { tier: g.held });
            const left = limit - g.dropped;
            g.held = left > 0 ? g.queue : null; g.queue = left > 1 ? roll() : null;
            g.wait = .42;
            if (twist.nosy && g.dropped % twist.nosy === 0) throwIn(1);
            return true;
        }
        // Câu hỏi của họ hàng: rơi thành loạt, không gộp được, tan khi có quả gộp sát bên.
        function throwIn(count, question) {
            for (let i = 0; i < count; i++) add(JUNK, 40 + nosy() * (W - 80), -30 - i * 62, { q: question ?? Math.floor(nosy() * questions.length), vy: 200 });
            emit('junk', { count });
        }
        function merge(a, b) {
            a.gone = b.gone = true;
            const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
            // Chuỗi chỉ dài ra khi chính quả vừa gộp lại gộp tiếp, thả nhanh tay không tính.
            const linked = body => body.link && g.time - body.born < 1.8 ? body.link : 0;
            g.chain = Math.max(linked(a), linked(b)) + 1; g.chainAt = g.time;
            g.bestChain = Math.max(g.bestChain, g.chain);
            const top = a.tier === 10, tier = top ? 10 : a.tier + 1, gain = Math.round((top ? 200 : pointsFor(tier)) * (1 + (Math.min(g.chain, 9) - 1) * .5));
            g.score += gain; g.meter = Math.min(100, g.meter + 1 + tier * .4 + (g.chain - 1) * 1.3);
            if (!top) {
                g.made[tier]++; g.biggest = Math.max(g.biggest, tier);
                const born = add(tier, x, y, { vx: (a.vx + b.vx) / 4, vy: (a.vy + b.vy) / 4, a: (a.a + b.a) / 2, age: .3, link: g.chain, born: g.time });
                born.r = Math.max(a.r, born.full * .72);
            }
            const reach = (top ? 150 : radius(tier)) + 34;
            for (const body of g.bodies) {
                if (body.gone) continue;
                const d = Math.hypot(body.x - x, body.y - y);
                if (body.tier === JUNK && d < reach + body.r) { body.gone = true; g.score += 5; emit('pop', { x: body.x, y: body.y }); }
                else if (top && d < reach) { body.vy -= 500; body.vx += (body.x - x) * 4; }
            }
            emit('merge', { x, y, tier, top, gain, chain: g.chain, r: radius(tier) });
        }
        // Dê Lộc ăn bớt: dọn hạt dưa, sung, cam và mọi câu hỏi đang nằm trên mâm.
        function goat(limitTier = 2) {
            const eaten = g.bodies.filter(b => b.tier <= limitTier);
            eaten.forEach(b => { b.gone = true; emit('eat', { x: b.x, y: b.y, tier: b.tier }); });
            g.bodies = g.bodies.filter(b => !b.gone); g.bodies.forEach(b => { b.high = 0; });
            return eaten.length;
        }
        function rescue() { // Chơi tiếp sau khi tràn mâm
            goat(3); g.bodies = g.bodies.filter(b => b.y - b.r > LINE + 60 || (emit('eat', { x: b.x, y: b.y, tier: b.tier }), false));
            g.over = false; g.reason = ''; g.danger = 0; g.wait = .6;
        }

        function solve(h) {
            const bodies = g.bodies, n = bodies.length;
            for (const b of bodies) {
                b.px = b.x; b.py = b.y; b.pa = b.a; b.ox = b.vx; b.oy = b.vy; b.hit = 0;
                b.vy += gravity * h; b.vx += tilt * h;
                b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
            }
            for (let i = 0; i < n; i++) {
                const a = bodies[i]; if (a.gone) continue;
                for (let j = i + 1; j < n; j++) {
                    const b = bodies[j]; if (b.gone) continue;
                    const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, dd = dx * dx + dy * dy;
                    if (dd >= rr * rr) continue;
                    if (a.tier === b.tier && a.tier !== JUNK && !a.gone) { merges.push([a, b]); a.gone = b.gone = true; break; }
                    const d = Math.sqrt(dd) || .01, nx = dx / d, ny = dy / d, ma = 1 / (a.r * a.r), mb = 1 / (b.r * b.r), sum = ma + mb;
                    const push = Math.min(rr - d, 2.2), ka = push * ma / sum, kb = push * mb / sum;
                    a.x -= nx * ka; a.y -= ny * ka; b.x += nx * kb; b.y += ny * kb;
                    // Ma sát trượt và lăn, giới hạn theo lực ép.
                    const tx = -ny, ty = nx, slide = ((b.x - b.px) - (a.x - a.px)) * tx + ((b.y - b.py) - (a.y - a.py)) * ty - (a.a - a.pa) * a.r - (b.a - b.pa) * b.r;
                    const f = Math.max(-slip * push, Math.min(slip * push, slide / 3)) , fa = f * ma / sum, fb = f * mb / sum;
                    a.x += tx * fa; a.y += ty * fa; b.x -= tx * fb; b.y -= ty * fb;
                    a.a += 2 * fa / a.r; b.a += 2 * fb / b.r;
                    const speed = (a.ox - b.ox) * nx + (a.oy - b.oy) * ny;
                    if (speed > 90) { const j2 = speed * bounce / sum; bumps.push([a, -nx * j2 * ma, -ny * j2 * ma], [b, nx * j2 * mb, ny * j2 * mb]); }
                }
            }
            for (const b of bodies) {
                if (b.gone) continue;
                const wall = (depth, nx, ny) => {
                    const push = Math.min(depth, 4); b.x += nx * push; b.y += ny * push;
                    const tx = -ny, ty = nx, slide = (b.x - b.px) * tx + (b.y - b.py) * ty + (b.a - b.pa) * b.r * 1;
                    const f = Math.max(-slip * push * 1.4, Math.min(slip * push * 1.4, slide / 3));
                    b.x -= tx * f; b.y -= ty * f; b.a -= 2 * f / b.r;
                    const speed = -(b.ox * nx + b.oy * ny); if (speed > 90) bumps.push([b, nx * speed * bounce, ny * speed * bounce]);
                };
                if (b.y + b.r > FLOOR) wall(b.y + b.r - FLOOR, 0, -1);
                if (b.x - b.r < 0) wall(b.r - b.x, 1, 0);
                if (b.x + b.r > W) wall(b.x + b.r - W, -1, 0);
            }
            for (const b of bodies) {
                const keep = twist.id === 'tron' ? .9995 : .9985;
                b.vx = (b.x - b.px) / h * keep; b.vy = (b.y - b.py) / h * keep; b.w = (b.a - b.pa) / h * .996;
                const v = Math.hypot(b.vx, b.vy); if (v > 1300) { b.vx *= 1300 / v; b.vy *= 1300 / v; }
                if (b.w > 14) b.w = 14; else if (b.w < -14) b.w = -14;
            }
            for (const [b, x, y] of bumps) { b.vx += x; b.vy += y; }
            bumps.length = 0;
        }
        const merges = [], bumps = [];
        function step() {
            if (g.over) return;
            g.time += STEP; g.wait = Math.max(0, g.wait - STEP);
            for (let i = 0; i < SUB; i++) {
                solve(STEP / SUB);
                if (merges.length) { for (const [a, b] of merges.splice(0)) merge(a, b); g.bodies = g.bodies.filter(b => !b.gone); }
            }
            let danger = 0;
            for (const b of g.bodies) {
                b.age += STEP; if (b.r < b.full) b.r = Math.min(b.full, b.r + b.full * STEP * 3);
                b.high = b.age > .9 && b.y - b.r < LINE && Math.abs(b.vy) < 160 ? b.high + STEP : Math.max(0, b.high - STEP * 3);
                danger = Math.max(danger, b.high);
            }
            g.danger = danger / 2.1;
            if (g.danger >= 1) { g.over = true; g.reason = 'tran'; emit('over'); }
            else if (g.held === null && g.wait === 0 && g.time - g.chainAt > 1.6) {
                g.rest = (g.rest || 0) + STEP;
                if (g.rest > 1.9) { g.over = true; g.reason = 'het'; emit('over'); }
            } else g.rest = 0;
        }
        const height = () => g.bodies.reduce((top, b) => b.age > .9 ? Math.min(top, b.y - b.r) : top, FLOOR);
        return Object.assign(g, { step, drop, throwIn, goat, rescue, clampX, dropY, radius, height, take: () => g.events.splice(0) });
    }

    // Một lần gộp gửi đi bao nhiêu câu hỏi cho đối thủ.
    const attack = event => Math.min(4, (event.chain >= 3 ? event.chain - 2 : 0) + (event.top ? 4 : Math.max(0, event.tier - 5)));

    // Họ hàng biết chơi: ước lượng chỗ quả rơi rồi chọn chỗ có lợi, càng cao tay càng ít nhầm.
    const relatives = [
        { id: 'co', name: 'Cô Út', title: 'Dễ tính, vừa chơi vừa livestream', pace: 2.1, slip: 95, hello: 'Chơi vui thôi nha con, cô nhường!', win: 'Ủa cô thắng hả? Để cô đăng story.', lose: 'Giỏi dữ! Mà sao giỏi vậy chưa có bồ?' },
        { id: 'chu', name: 'Chú Ba', title: 'Karaoke loa kéo, gộp cũng lớn tiếng', pace: 1.6, slip: 42, hello: 'Dô! Trăm phần trăm quả!', win: 'Dô dô! Thua thì uống nước ngọt nghen.', lose: 'Chú bị chói loa. Ván này không tính.' },
        { id: 'bac', name: 'Bác Cả', title: 'Nghiêm, hỏi lương là chính', pace: 1.2, slip: 16, hello: 'Làm ăn sao mà ngồi đây gộp quả?', win: 'Tập trung vô con. Đời cũng vậy.', lose: 'Ừ, được. Thế lương tháng bao nhiêu?' },
        { id: 'ba', name: 'Bà Nội', title: 'Trùm cuối. Bày mâm sáu mươi năm rồi', pace: .98, slip: 3, hello: 'Bà mắt kém, con nhường bà nha.', win: 'Bà bày mâm từ hồi ba con chưa đẻ.', lose: 'Cháu bà giỏi! Lại đây bà lì xì.' }
    ];
    function think(g, skill, random) {
        const tier = g.held; if (tier === null) return W / 2;
        const r = g.radius(tier); let best = W / 2, top = -Infinity;
        for (let i = 0; i <= 22; i++) {
            const x = r + 1 + (W - 2 * r - 2) * i / 22; let y = FLOOR - r, touch = null;
            for (const b of g.bodies) { const dx = Math.abs(b.x - x), rr = b.r + r; if (dx < rr) { const at = b.y - Math.sqrt(rr * rr - dx * dx); if (at < y) { y = at; touch = b; } } }
            let worth = y * .32;
            if (touch) worth += touch.tier === tier ? 150 : touch.tier === JUNK ? -12 : touch.tier < tier ? -26 - (tier - touch.tier) * 14 : 16 - (touch.tier - tier) * 5;
            for (const b of g.bodies) if (b !== touch && Math.hypot(b.x - x, b.y - y) < b.r + r + 10) worth += b.tier === tier ? 90 : b.tier === tier + 1 ? 22 : 0;
            if (y - r < LINE + 10) worth -= 90;
            if (worth > top) { top = worth; best = x; }
        }
        return best + (random() - .5) * 2 * skill.slip;
    }
    // Một nhịp của người chơi máy. Mâm đầy thì chơi chậm lại, đủ lộc thì gọi Dê ăn bớt.
    function turn(g, mind, random) {
        mind.next = (mind.next ?? 1.4) - STEP;
        if (g.meter >= 100 && (g.danger > .12 || g.height() < LINE + 110)) { g.meter = 0; g.goat(); mind.called = true; }
        if (mind.next <= 0 && g.wait === 0 && g.drop(think(g, mind, random))) mind.next = mind.pace * (.8 + random() * .4) * (g.height() < LINE + 80 ? 2.4 : g.height() < LINE + 150 ? 1.4 : 1);
        g.step();
    }
    const ranks = [[6000, 'Trưởng ban Hậu cần Tết'], [4000, 'Bậc thầy ngũ quả'], [2500, 'Dâu rể trong mơ'], [1500, 'Thợ bày mâm có tay nghề'], [700, 'Phụ bếp triển vọng'], [250, 'Người đi lấy tăm'], [0, 'Khách ghé ăn mứt']];
    const rankOf = score => ranks.find(r => score >= r[0])[1];
    return { W, H, LINE, DROP, FLOOR, STEP, JUNK, radii, names, questions, twists, rng, hash, daily, create, attack, relatives, think, turn, ranks, rankOf, pointsFor, DAILY_FRUITS };
})();
if (typeof module !== 'undefined') module.exports = GopCore;
