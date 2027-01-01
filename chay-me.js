// Mẹ: đồ bộ bông, đầu còn cuốn lô làm tóc đón Tết, kẹp càng cua, một tay giơ dép tổ ong (nên một chân đi đất).
// Dựng bằng mã lúc vào chơi, khỏi phải tải thêm mô hình. Toạ độ viết kiểu Blender như tools/art3d/tro.py
// (z là cao, mặt quay về -y, tâm đầu ở gốc) rồi đổi sang three lúc đóng khúc; mỗi khúc trùng tên và khớp với mô hình họ hàng.

const S = .6, TAU = Math.PI * 2;
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const cong = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], tru = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const nhan = (a, k) => [a[0] * k, a[1] * k, a[2] * k], tich = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const donVi = a => { const d = Math.hypot(...a) || 1; return nhan(a, 1 / d); };
function xoay([x, y, z], [rx = 0, ry = 0, rz = 0]) { // độ, theo thứ tự X, Y, Z
    let c = Math.cos(rx * TAU / 360), s = Math.sin(rx * TAU / 360); [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ry * TAU / 360); s = Math.sin(ry * TAU / 360); [x, z] = [x * c + z * s, -x * s + z * c];
    c = Math.cos(rz * TAU / 360); s = Math.sin(rz * TAU / 360); [x, y] = [x * c - y * s, x * s + y * c];
    return [x, y, z];
}

function khoi() {
    const P = [], N = [], C = [], I = [];
    const diem = (p, n, mau, loai, toi) => { // toi: đổ bóng nướng sẵn, mặt quay xuống thì sẫm hơn
        const k = loai === 3 ? 1 : (toi ?? 1) * (.74 + .26 * (n[2] * .5 + .5) ** .7);
        P.push(...p); N.push(...n); C.push(mau[0] * k, mau[1] * k, mau[2] * k, loai); return P.length / 3 - 1;
    };
    const luoi = (cot, hang, f) => { // f(i, j) trả {p, n, mau, loai}
        const goc = P.length / 3;
        for (let j = 0; j <= hang; j++) for (let i = 0; i <= cot; i++) { const q = f(i, j); diem(q.p, q.n, q.mau, q.loai, q.toi); }
        for (let j = 0; j < hang; j++) for (let i = 0; i < cot; i++) { const a = goc + j * (cot + 1) + i, b = a + 1, c = a + cot + 2, d = a + cot + 1; I.push(a, b, c, a, c, d); }
    };
    return { P, N, C, I, diem, luoi };
}

// Các hình cơ bản
const cau = (k, tam, r, hex, { loai = 0, quay, seg = 12, nan, toi } = {}) => {
    const mau = rgb(hex), hang = Math.max(5, seg * .6 | 0);
    k.luoi(seg, hang, (i, j) => {
        const a = i / seg * TAU, b = j / hang * Math.PI - Math.PI / 2; let d = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
        let p = [d[0] * r[0], d[1] * r[1], d[2] * r[2]], n = donVi([d[0] / r[0], d[1] / r[1], d[2] / r[2]]); if (nan) p = nan(d, p);
        if (quay) { p = xoay(p, quay); n = xoay(n, quay); }
        return { p: cong(tam, p), n, mau, loai, toi };
    });
};
// Ống đi qua các điểm, đường cong trơn; r là số hoặc dãy bán kính; mauTai(t) đổi màu dọc ống.
const ong = (k, ds, r, hex, { loai = 0, canh = 7, doan = 4, dau = true } = {}) => {
    const mau = rgb(hex), n = ds.length, diemTai = t => {
        const x = t * (n - 1), i = Math.min(n - 2, x | 0), u = x - i, a = ds[Math.max(0, i - 1)], b = ds[i], c = ds[i + 1], d = ds[Math.min(n - 1, i + 2)];
        return [0, 1, 2].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u * u * u));
    };
    const so = (n - 1) * doan, rTai = t => { if (!Array.isArray(r)) return r; const x = t * (r.length - 1), i = Math.min(r.length - 2, x | 0); return r[i] + (r[i + 1] - r[i]) * (x - i); };
    let truc = null;
    k.luoi(canh, so, (i, j) => {
        const t = j / so, p = diemTai(t), huong = donVi(tru(diemTai(Math.min(1, t + .01)), diemTai(Math.max(0, t - .01))));
        if (i === 0) { let u = truc ? tru(truc, nhan(huong, truc[0] * huong[0] + truc[1] * huong[1] + truc[2] * huong[2])) : tich(huong, Math.abs(huong[2]) < .9 ? [0, 0, 1] : [1, 0, 0]); truc = donVi(u); }
        const v = tich(huong, truc), a = i / canh * TAU, nn = cong(nhan(truc, Math.cos(a)), nhan(v, Math.sin(a)));
        return { p: cong(p, nhan(nn, rTai(t))), n: nn, mau, loai };
    });
    if (dau) for (const t of [0, 1]) { const q = rTai(t); cau(k, diemTai(t), [q, q, q], hex, { loai, seg: Math.min(8, canh) }); }
};
const vong = (k, tam, R, r, hex, { loai = 0, quay, nep = 1, seg = 18 } = {}) => ong(k, Array.from({ length: seg + 1 }, (_, i) => { const a = i / seg * TAU; let p = [R * Math.cos(a), R * nep * Math.sin(a), 0]; if (quay) p = xoay(p, quay); return cong(tam, p); }), r, hex, { loai, canh: 5, doan: 1, dau: false });
// Bông dán lên mặt cong: năm cánh, nhuỵ khác màu
const bong = (k, tam, n, r, canh, nhuy, goc = 0) => {
    const u = donVi(tich(n, Math.abs(n[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = tich(n, u), dia = (bk, mau, noi, hoa) => {
        const m = rgb(mau), giua = k.diem(cong(tam, nhan(n, noi)), n, m, 0), dau = [];
        for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, R = bk * (hoa ? .62 + .38 * Math.abs(Math.cos((a + goc) * 2.5)) : 1); dau.push(k.diem(cong(cong(tam, nhan(n, noi)), cong(nhan(u, R * Math.cos(a)), nhan(v, R * Math.sin(a)))), n, m, 0)); }
        for (let i = 0; i < 15; i++) k.I.push(giua, dau[i], dau[(i + 1) % 15]);
    };
    dia(r, canh, .012, true); dia(r * .32, nhuy, .022, false);
};

const DA = '#ffc9a0', DA2 = '#f0a585', TOC = '#3a1d10', AO = '#119a93', AO2 = '#0b7772', KEM = '#fff3da', DEP = '#ffc414', DEP2 = '#a87400';
const BONG = [['#ff8fb4', '#fff2a8'], ['#fff6e0', '#ff9a3c'], ['#ffd84a', '#e8446a']];

function dau(k, mat) { // mat: 'gat' (đang rượt), 'hoi', 'ung' (cười)
    const dauR = d => [d[0] * (.86 - .09 * Math.max(0, -d[2])), d[1] * .76, d[2] * .86];
    cau(k, [0, 0, 0], [1, 1, 1], DA, { seg: 22, nan: d => dauR(d) });
    const truoc = (x, z, ra = 0) => [x, -.76 * Math.sqrt(Math.max(.04, 1 - (x / .84) ** 2 - (z / .86) ** 2)) - ra, z];
    for (const s of [-1, 1]) { cau(k, [s * .84, .02, -.05], [.14, .1, .2], DA); cau(k, [s * .86, -.07, -.05], [.07, .05, .11], DA2); cau(k, [s * .88, -.08, -.28], [.09, .09, .09], '#ffcf3d', { loai: 2, seg: 10 }); }
    // tóc ôm đầu, chừa mặt
    cau(k, [0, 0, 0], [1, 1, 1], TOC, { loai: 1, seg: 28, nan: d => { const vien = .54 - Math.max(0, Math.abs(d[0]) - .55) * 1.5, trong = (d[1] < -.1 && d[2] < vien) || (d[1] >= -.1 && d[2] < -.5); return nhan(dauR(d), trong ? .9 : 1.075); } });
    // búi sau gáy và kẹp càng cua (từ sau lưng thấy rõ nhất)
    cau(k, [0, .76, -.08], [.36, .28, .34], TOC, { loai: 1, seg: 16 });
    for (const s of [-1, 1]) { // kẹp càng cua hình nơ
        cau(k, [s * .2, 1.03, .02], [.19, .07, .15], '#ff4f7e', { loai: 1, seg: 14, quay: [0, s * 22, 0] });
        for (let i = 0; i < 3; i++) cau(k, [s * (.08 + i * .1), 1.04, -.15 + Math.abs(i - 1) * .02], [.028, .04, .07], '#ff4f7e', { loai: 1, seg: 8 });
    }
    cau(k, [0, 1.07, .03], [.07, .07, .09], '#ffcf3d', { loai: 2, seg: 10 });
    // lô cuốn tóc
    const lo = (tam, quayZ, quayY, mau) => {
        const truc = xoay(xoay([.2, 0, 0], [0, quayY, 0]), [0, 0, quayZ]);
        ong(k, [tru(tam, truc), cong(tam, truc)], .17, mau, { loai: 1, canh: 9, doan: 1 });
        for (const t of [-.62, 0, .62]) { const c = cong(tam, nhan(truc, t)), huong = donVi(truc), u = donVi(tich(huong, [0, 1, .01])), v = tich(huong, u); ong(k, Array.from({ length: 10 }, (_, i) => cong(c, cong(nhan(u, .172 * Math.cos(i / 9 * TAU)), nhan(v, .172 * Math.sin(i / 9 * TAU))))), .022, KEM, { canh: 4, doan: 1, dau: false }); }
    };
    lo([0, -.34, .99], 0, 0, '#ff6fa2'); lo([0, .18, 1.06], 0, 0, '#ffb02e'); lo([0, .66, .8], 0, 0, '#5fd0ff'); lo([-.5, .62, .56], 24, -30, '#ff6fa2'); lo([.5, .62, .56], -24, 30, '#ff6fa2'); lo([-.56, -.14, .82], 0, -38, '#5fd0ff'); lo([.56, -.14, .82], 0, 38, '#5fd0ff');
    // mắt, mày, mũi, má, miệng
    for (const s of [-1, 1]) {
        if (mat === 'ung') ong(k, [[-.12, -.03], [-.06, .05], [0, .075], [.06, .05], [.12, -.03]].map(([x, z]) => truoc(s * .3 + x, -.02 + z, .035)), .036, '#22100a', { canh: 7, doan: 3 });
        else { const p = truoc(s * .3, -.02); cau(k, p, [.095, .07, mat === 'gat' ? .1 : .125], '#22100a', { loai: 1 }); cau(k, cong(p, [.03, -.068, .045]), [.032, .03, .032], '#ffffff', { loai: 3, seg: 8 }); }
        const [trong, ngoai] = { gat: [.14, .34], hoi: s > 0 ? [.36, .31] : [.26, .26], ung: [.28, .25] }[mat];
        ong(k, [truoc(s * .13, trong, .05), truoc(s * .3, (trong + ngoai) / 2 + .03, .06), truoc(s * .47, ngoai, .05)], [.038, .045, .028], TOC, { canh: 7, doan: 4 });
        cau(k, truoc(s * .52, -.26, -.012), [.15, .045, .095], '#ff8a8a', { seg: 12 });
    }
    cau(k, truoc(0, -.18, .01), [.085, .09, .07], DA2, { seg: 12 });
    if (mat === 'gat') { // đang hét
        const m = truoc(0, -.46, .005);
        cau(k, m, [.2, .06, .15], '#c41f2e', { loai: 1, seg: 16 }); cau(k, cong(m, [0, -.035, 0]), [.14, .05, .1], '#4a070d', { seg: 14 }); cau(k, cong(m, [0, -.068, .062]), [.105, .025, .03], '#ffffff', { loai: 1, seg: 10 }); cau(k, cong(m, [0, -.062, -.055]), [.08, .025, .035], '#ff6a7a', { seg: 10 });
    } else if (mat === 'ung') { const m = truoc(0, -.42, .01); cau(k, m, [.2, .055, .11], '#c41f2e', { loai: 1, seg: 16, nan: (d, p) => [p[0], p[1], d[2] > 0 ? p[2] * .25 : p[2]] }); cau(k, cong(m, [0, -.045, 0]), [.14, .025, .03], '#ffffff', { loai: 1, seg: 10 }); }
    else ong(k, [truoc(-.17, -.43, .02), truoc(-.02, -.47, .03), truoc(.17, -.4, .02)], .034, '#c41f2e', { loai: 1, canh: 7, doan: 4 });
}

function than(k) {
    const vien = [[.02, -2.35], [.8, -2.36], [.86, -2.2], [.8, -1.9], [.72, -1.5], [.62, -1.15], [.44, -.95], [.02, -.88]], ao = rgb(AO);
    const tai = t => { const x = t * (vien.length - 1), i = Math.min(vien.length - 2, x | 0), u = x - i; return [vien[i][0] + (vien[i + 1][0] - vien[i][0]) * u, vien[i][1] + (vien[i + 1][1] - vien[i][1]) * u]; };
    const mat = (a, t) => { const [r, z] = tai(t), [r2, z2] = tai(Math.min(1, t + .02)), [r1, z1] = tai(Math.max(0, t - .02)), dr = r2 - r1, dz = z2 - z1; return { p: [r * Math.cos(a), r * .72 * Math.sin(a), z], n: donVi([dz * Math.cos(a), dz * Math.sin(a) / .72, -dr]) }; };
    k.luoi(22, 18, (i, j) => ({ ...mat(i / 22 * TAU, j / 18), mau: ao, loai: 0 }));
    // bông rải so le khắp áo
    let dem = 0;
    for (const [t, so, lech] of [[.17, 11, 0], [.33, 10, .5], [.49, 10, 0], [.65, 9, .5], [.8, 7, 0]]) for (let i = 0; i < so; i++) {
        const q = mat((i + lech) / so * TAU, t), [canh, nhuy] = BONG[dem++ % 3]; bong(k, q.p, q.n, .105, canh, nhuy, dem);
    }
    vong(k, [0, 0, -2.31], .82, .045, KEM, { nep: .72, seg: 24 });
    ong(k, [[0, 0, -.95], [0, 0, -.62]], .22, DA, { canh: 10, doan: 2 });
    for (const s of [-1, 1]) ong(k, [[s * .02, -.4, -1.16], [s * .22, -.36, -.94], [s * .33, -.1, -.86], [0, .26, -.86]], [.07, .075, .06, .05], KEM, { canh: 7, doan: 4 });
    for (let i = 0; i < 4; i++) cau(k, [0, -.5 - .035 * i, -1.22 - .26 * i], [.05, .04, .05], KEM, { loai: 1, seg: 8 });
}

const dep = (k, tam, quay, ti = 1) => { // dép tổ ong: đế dẹt vàng, lỗ lục giác, quai
    const dat = p => cong(tam, xoay(nhan(p, ti), quay)), m = rgb(DEP2);
    cau(k, tam, [.2 * ti, .36 * ti, .085 * ti], DEP, { loai: 0, quay, seg: 14 });
    for (const mat of [-1, 1]) for (let h = -3; h <= 3; h++) for (let c = -1; c <= 1; c++) {
        const x = c * .1 + (h % 2 ? .05 : 0), y = h * .082; if ((x / .17) ** 2 + (y / .31) ** 2 > 1) continue;
        const z = mat * (.085 * Math.sqrt(1 - (x / .2) ** 2 - (y / .36) ** 2) + .006), n = xoay([0, 0, mat], quay), giua = k.diem(dat([x, y, z]), n, m, 0, 1.1), v = [];
        for (let i = 0; i < 6; i++) v.push(k.diem(dat([x + .036 * Math.cos(i / 6 * TAU), y + .036 * Math.sin(i / 6 * TAU), z]), n, m, 0, 1.1));
        for (let i = 0; i < 6; i++) k.I.push(giua, v[mat > 0 ? i : (i + 1) % 6], v[mat > 0 ? (i + 1) % 6 : i]);
    }
    ong(k, [dat([-.18, -.08, .04]), dat([-.08, -.13, .2]), dat([.08, -.13, .2]), dat([.18, -.08, .04])], .052 * ti, DEP, { canh: 8, doan: 4 });
};

function tay(k, s, vai) {
    const [x, y, z] = vai, khuyu = [x + .12 * s, y - .03, z - .32], co = [x + .1 * s, y - .18, z - .6];
    ong(k, [[x - .05 * s, y, z + .03], khuyu, co], [.21, .18, .16], AO, { canh: 12 });
    for (const [t, i] of [[.3, 0], [.7, 1]]) for (const a of [0, 2.1, 4.2]) { const c = [x + .1 * s * t * 1.4, y - .06 * t, z - .6 * t], n = donVi([Math.cos(a + i), Math.sin(a + i), 0]); bong(k, cong(c, nhan(n, .19 - .03 * t)), n, .065, ...BONG[(i + (a > 1) + (a > 3)) % 3], a); }
    vong(k, [co[0], co[1] - .02, co[2] - .01], .15, .036, KEM, { quay: [35, 0, 0], seg: 12 });
    cau(k, [x + .09 * s, y - .25, z - .74], [.15, .15, .16], DA);
}

function chan(k, s, hong) {
    const [x, y, z] = hong;
    ong(k, [[x, y, z + .2], [x, y - .02, z - .26], [x, y + .01, z - .55]], [.25, .21, .18], AO2, { canh: 12 });
    for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, a = i * 2.4, n = donVi([Math.cos(a), Math.sin(a), 0]); bong(k, cong([x, y, z - .5 * t], nhan(n, .235 - .06 * t)), n, .062, ...BONG[i % 3], a); }
    vong(k, [x, y + .01, z - .55], .17, .032, KEM, { seg: 12 });
    cau(k, [x, y - .09, z - .68], [.16, .27, .11], DA);
    for (let i = -1; i <= 1; i++) cau(k, [x + i * .08, y - .32, z - .7], [.055, .06, .05], DA, { seg: 8 });
    if (s < 0) dep(k, [x, y - .09, z - .81], [0, 0, 0], .92); // chân kia đi đất: chiếc dép đang trên tay
}

const dongGoi = (T, k, goc) => {
    const n = k.P.length / 3, p = new Float32Array(n * 3), v = new Float32Array(n * 3), c = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
        p.set([(k.P[i * 3] - goc[0]) * S, (k.P[i * 3 + 2] - goc[2]) * S, -(k.P[i * 3 + 1] - goc[1]) * S], i * 3);
        v.set([k.N[i * 3], k.N[i * 3 + 2], -k.N[i * 3 + 1]], i * 3);
        for (let q = 0; q < 3; q++) c[i * 4 + q] = Math.min(255, Math.round(k.C[i * 4 + q])); c[i * 4 + 3] = k.C[i * 4 + 3];
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(v, 3)); g.setAttribute('aC', new T.BufferAttribute(c, 4, false));
    g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(k.I) : new Uint16Array(k.I), 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 3;
    return g;
};
const khuc = (T, ten, goc, ve) => { const k = khoi(); ve(k); return { n: ten, goc: [goc[0] * S, goc[2] * S, -goc[1] * S], g: dongGoi(T, k, goc) }; };

const daDung = {};
export function dungMe(T, mat = 'gat') {
    return daDung[mat] ||= [
        khuc(T, 'dau', [0, 0, -.8], k => dau(k, mat)),
        khuc(T, 'than', [0, 0, -1.9], than),
        khuc(T, 'tayT', [-.58, 0, -1.12], k => tay(k, -1, [-.58, 0, -1.12])),
        khuc(T, 'tayP', [.58, 0, -1.12], k => { tay(k, 1, [.58, 0, -1.12]); dep(k, [.68, -.34, -2.12], [76, 0, 0], 1.08); }),
        khuc(T, 'chanT', [-.32, 0, -2.3], k => chan(k, -1, [-.32, 0, -2.3])),
        khuc(T, 'chanP', [.32, 0, -2.3], k => chan(k, 1, [.32, 0, -2.3]))
    ];
}
// Chiếc dép bay, để ném.
export function dungDep(T) { const k = khoi(); dep(k, [0, 0, 0], [0, 0, 0], 1.9); return [{ n: 'a', goc: [0, 0, 0], g: dongGoi(T, k, [0, 0, 0]) }]; }
