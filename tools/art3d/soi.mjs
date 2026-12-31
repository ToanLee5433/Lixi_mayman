// Dựng nhân vật tò he cho "Sói Về Ăn Tết" bằng three.js của web, chụp trong Chrome không màn hình, ra art/3d/soi-*.webp.
// Chạy: CHROMIUM_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe" NODE_PATH=D:/LiXiMayMan/node_modules node tools/art3d/soi.mjs [tên...]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// ---------- Mã chạy trong trang: nặn bột ----------
const XUONG = `
import * as T from '/three.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let hat = 7;
const rnd = () => (hat = (hat * 16807) % 2147483647) / 2147483647;
const mats = new Map();
function bot(mau, o = {}) { // bột nếp nhuộm: hơi bóng, không kim loại
    const k = mau + JSON.stringify(o);
    if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color: new T.Color(mau), roughness: o.r ?? .48, metalness: o.m ?? 0, emissive: new T.Color(o.e || '#000000') }));
    return mats.get(k);
}
function mem(geo, do_ = .02) { // làm mặt lồi lõm nhẹ như nặn tay
    const p = geo.attributes.position, a = rnd() * 9, b = rnd() * 9;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + do_ * (Math.sin(x * 7 + a) * Math.sin(y * 9 + b) + Math.sin(z * 8 + a * 2) * .6);
        p.setXYZ(i, x * k, y * k, z * k);
    }
    geo.computeVertexNormals();
    return geo;
}
function dat(nhom, geo, mau, pos = [0, 0, 0], co = [1, 1, 1], xoay = [0, 0, 0], o) {
    const m = new T.Mesh(geo, typeof mau === 'string' ? bot(mau, o) : mau);
    m.position.set(...pos); m.scale.set(...co); m.rotation.set(...xoay.map(d => d * Math.PI / 180));
    m.castShadow = true; m.receiveShadow = true; nhom.add(m); return m;
}
const cau = (n, mau, r, pos, co, xoay, o) => dat(n, mem(new T.SphereGeometry(r, 56, 40), o?.mem ?? .018), mau, pos, co, xoay, o);
const tru = (n, mau, r1, r2, h, pos, xoay, co, o) => dat(n, new T.CylinderGeometry(r1, r2, h, 40, 1), mau, pos, co, xoay, o);
function cuon(n, mau, diem, r, o = {}) { // con lươn bột chạy theo các điểm
    const pts = diem.map(d => V(...d)), N = 90, M = 14, pos = [], idx = [];
    const cat = t => { const s = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(s)), f = s - i; const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c = (a, b, c2, d) => .5 * (2 * b + (-a + c2) * f + (2 * a - 5 * b + 4 * c2 - d) * f * f + (-a + 3 * b - 3 * c2 + d) * f * f * f);
        return V(c(p0.x, p1.x, p2.x, p3.x), c(p0.y, p1.y, p2.y, p3.y), c(p0.z, p1.z, p2.z, p3.z)); };
    let up = V(0, 0, 1);
    for (let i = 0; i <= N; i++) {
        const t = i / N, p = cat(t), tg = cat(Math.min(1, t + .005)).sub(cat(Math.max(0, t - .005))).normalize();
        if (Math.abs(tg.dot(up)) > .95) up = V(1, 0, 0);
        const a = up.clone().sub(tg.clone().multiplyScalar(up.dot(tg))).normalize(), b = V().crossVectors(tg, a);
        up = a;
        const rr = r * (o.thon ? 1 - (1 - o.thon) * t : 1) * Math.min(1, .55 + Math.sin(Math.PI * Math.min(.5, Math.min(t, 1 - t) * 8)) * .45);
        for (let j = 0; j <= M; j++) { const g = j / M * Math.PI * 2; const q = p.clone().add(a.clone().multiplyScalar(Math.cos(g) * rr)).add(b.clone().multiplyScalar(Math.sin(g) * rr)); pos.push(q.x, q.y, q.z); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals();
    dat(n, g, mau, [0, 0, 0], [1, 1, 1], [0, 0, 0], o);
    for (const e of [0, 1]) { const p = cat(e); cau(n, mau, r * .56 * (e && o.thon ? o.thon : 1), [p.x, p.y, p.z], [1, 1, 1], [0, 0, 0], o); }
}
const vong = (n, mau, R, r, pos, xoay = [90, 0, 0], co = [1, 1, 1], tu = 0, toi = 360) => {
    const g = new T.Group(); g.position.set(...pos); g.rotation.set(...xoay.map(d => d * Math.PI / 180)); g.scale.set(...co); n.add(g);
    cuon(g, mau, Array.from({ length: 25 }, (_, i) => { const a = (tu + (toi - tu) * i / 24) * Math.PI / 180; return [Math.cos(a) * R, Math.sin(a) * R, 0]; }), r); return g;
};
const DA = '#f4c49a', DA_HONG = '#ef8f83', DEN = '#2a1a16', TRANG = '#fbf3e6', DO = '#d8261c', VANG = '#f3b521', XANH = '#2f8f4e', CHAM = '#2d4f9e', HONG = '#ec6b93', NAU = '#8a5328', XAM = '#8d8a92', XAM2 = '#c9c4c6', TRE = '#d9b06a';

function queTre(n) { tru(n, TRE, .065, .065, .85, [0, -1.42, -.08], [0, 0, 0]); for (const y of [-1.2, -1.62]) vong(n, '#a97f3e', .062, .014, [0, y, -.08]); }
function mat(n, o = {}) { // hai mắt, má hồng, miệng
    const y = o.y ?? .74, z = o.z ?? .58, x = o.x ?? .23;
    for (const s of [-1, 1]) {
        if (o.kieu === 'hip') cuon(n, DEN, [[s * x - .1, y - .02, z], [s * x, y + .06, z + .03], [s * x + .1, y - .02, z]], .028);
        else if (o.kieu === 'gian') { cau(n, '#ffd23a', .1, [s * x, y, z - .01], [1, .62, .45], [0, 0, s * 18]); cau(n, DEN, .05, [s * x, y - .005, z + .045], [.55, 1, .5]); cuon(n, DEN, [[s * (x + .13), y + .14, z - .02], [s * (x - .1), y + .05, z + .05]], .032); }
        else { cau(n, DEN, .078, [s * x, y, z], [1, 1.15, .6]); cau(n, '#ffffff', .024, [s * x + .025, y + .035, z + .05]); }
        if (!o.khongMa) cau(n, DA_HONG, .09, [s * (x + .17), y - .17, z - .08], [1, .72, .35], [0, s * 30, 0]);
    }
}
const mieng = (n, y = .45, z = .62, rong = .14, cuoi = .07) => cuon(n, '#8a2a20', [[-rong, y, z - .03], [0, y - cuoi, z + .02], [rong, y, z - .03]], .03);
function dau(n, mau = DA, y = .68) { cau(n, mau, .66, [0, y, 0], [1.04, .98, .94]); }
function than(n, ao, o = {}) { // thân áo dài xoè, cổ, hai tay
    const g = new T.CylinderGeometry(.3, o.rong ?? .72, 1.08, 56, 1); dat(n, g, ao, [0, -.46, 0]);
    cau(n, ao, .31, [0, .07, 0], [1.1, .72, .95]); cau(n, ao, o.rong ?? .72, [0, -.99, 0], [1, .22, 1]);
    vong(n, o.vien || VANG, (o.rong ?? .72) * .985, .045, [0, -.99, 0]);
    vong(n, o.vien || VANG, .26, .045, [0, .12, 0]);
    cuon(n, o.vien || VANG, [[.03, .12, .29], [.19, -.03, .37], [.27, -.3, .46], [.3, -.62, .52]], .035);
    for (const yk of [-.06, -.3]) cau(n, o.vien || VANG, .048, [yk === -.06 ? .15 : .26, yk, yk === -.06 ? .37 : .46]);
}
function tay(n, ao, phai, diem) { const s = phai ? 1 : -1; const d = diem || [[s * .34, -.02, .05], [s * .66, -.24, .25], [s * .6, -.42, .55]];
    cuon(n, ao, d, .135); const c = d[d.length - 1]; cau(n, DA, .125, [c[0], c[1], c[2] + .04]); }
function toc(n, mau, o = {}) { dat(n, mem(new T.SphereGeometry(.69, 56, 40, 0, Math.PI * 2, 0, Math.PI * .44), .02), mau, [0, .72, -.03], [1.05, 1, .97], [-14, 0, 0]); }
function nonLa(n, y = 1.22, o = {}) { const g = new T.Group(); g.position.set(0, y, o.z ?? 0); g.rotation.set((o.nghieng ?? -12) * Math.PI / 180, 0, (o.lech ?? 0) * Math.PI / 180); n.add(g);
    tru(g, '#efd9a0', .02, 1.02, .5, [0, .12, 0]); for (const [r, h] of [[.86, -.05], [.62, .07], [.38, .19]]) vong(g, '#c9a45c', r, .017, [0, h, 0]); vong(g, '#b0833c', 1.02, .035, [0, -.13, 0]); cau(g, '#b0833c', .05, [0, .39, 0]); }
function khanXep(n, mau, vien) { vong(n, mau, .6, .15, [0, 1.08, -.02], [78, 0, 0]); vong(n, mau, .52, .14, [0, 1.25, -.06], [78, 0, 0]); cau(n, mau, .5, [0, 1.2, -.08], [1, .6, 1]); if (vien) vong(n, vien, .63, .035, [0, 1.02, -.01], [78, 0, 0]); }
function rau(n, mau, dai = 1) { for (const s of [-1, 0, 1]) cuon(n, mau, [[s * .2, .44, .57], [s * .24, .2, .62], [s * .14, .44 - .62 * dai, .56]], .085, { thon: .35 }); for (const s of [-1, 1]) cuon(n, mau, [[0, .49, .64], [s * .2, .5, .62], [s * .36, .38, .52]], .055, { thon: .3 }); }
function banhChung(n, pos, c = .46, xoay = [10, 25, -6]) {
    const g = new T.Group(); g.position.set(...pos); g.rotation.set(...xoay.map(d => d * Math.PI / 180)); n.add(g);
    const hop = (w, h, d, mau, p = [0, 0, 0]) => { const geo = new T.BufferGeometry(), v = [], q = [[-1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], [1, -1, -1, -1, -1, -1, -1, 1, -1, 1, 1, -1], [1, -1, 1, 1, -1, -1, 1, 1, -1, 1, 1, 1], [-1, -1, -1, -1, -1, 1, -1, 1, 1, -1, 1, -1], [-1, 1, 1, 1, 1, 1, 1, 1, -1, -1, 1, -1], [-1, -1, -1, 1, -1, -1, 1, -1, 1, -1, -1, 1]], idx = [];
        q.forEach((f, k) => { for (let i = 0; i < 12; i += 3) v.push(f[i] * w / 2, f[i + 1] * h / 2, f[i + 2] * d / 2); const b = k * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3); });
        geo.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); geo.setIndex(idx); geo.computeVertexNormals(); dat(g, geo, mau, p); };
    hop(c, c, c * .5, '#3f7d35');
    hop(c * 1.02, c * .09, c * .52, '#e8d49a'); hop(c * .09, c * 1.02, c * .52, '#e8d49a'); hop(c * 1.03, c * .03, c * .53, '#b99a55', [0, c * .2, 0]); hop(c * .03, c * 1.03, c * .53, '#b99a55', [c * .2, 0, 0]);
}
function hoa(n, pos, mau, r = .09, nhuy = VANG) { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cau(n, mau, r, [pos[0] + Math.cos(a) * r * .95, pos[1] + Math.sin(a) * r * .95, pos[2]], [1, 1, .4]); } cau(n, nhuy, r * .55, [pos[0], pos[1], pos[2] + r * .4]); }
function lixi(n, pos, xoay = [0, 0, -10]) { const g = new T.Group(); g.position.set(...pos); g.rotation.set(...xoay.map(d => d * Math.PI / 180)); n.add(g);
    cau(g, DO, .22, [0, 0, 0], [.78, 1.15, .22], [0, 0, 0], { mem: 0 }); vong(g, VANG, .085, .022, [0, 0, .06], [0, 0, 0]); }

// ---------- Đầu sói ----------
function dauSoi(n, o = {}) {
    cau(n, XAM, .66, [0, .68, 0], [1.06, .96, .92]);
    for (const s of [-1, 1]) {
        tru(n, XAM, .005, .25, .62, [s * .44, 1.34, -.02], [0, 0, -s * 24], [1, 1, .55]);
        tru(n, '#e58a86', .004, .14, .4, [s * .435, 1.29, .1], [0, 0, -s * 24], [1, 1, .3]);
        cau(n, XAM2, .3, [s * .42, .46, .18], [1, .8, .8]);
        for (const k of [0, 1]) tru(n, XAM2, .002, .11, .34, [s * (.68 + k * .03), .5 - k * .16, .08], [0, 0, -s * (100 + k * 18)]);
    }
    cau(n, XAM2, .36, [0, .46, .46], [1, .72, 1]);
    cau(n, DEN, .12, [0, .58, .82], [1.2, .9, .8]); cau(n, '#ffffff', .028, [.04, .62, .91]);
    mat(n, { kieu: 'gian', y: .84, z: .57, x: .26, khongMa: true });
    cuon(n, '#5b1a18', [[-.27, .42, .66], [-.1, .31, .76], [.12, .31, .76], [.3, .46, .65]], .028);
    for (const [x, y] of [[-.12, .29], [.16, .31]]) tru(n, TRANG, .055, .002, .14, [x, y, .76], [0, 0, 0]);
}

// ---------- Từng nhân vật ----------
const NHAN_VAT = {
    dan(n) { queTre(n); than(n, VANG, { vien: DO }); dau(n); toc(n, DEN); mat(n); mieng(n); nonLa(n, 1.28, { lech: 6 }); tay(n, VANG, false); tay(n, VANG, true); banhChung(n, [0, -.42, .66], .52, [8, 14, 0]); },
    soi(n) { queTre(n); than(n, '#7a1f6a', { vien: VANG }); dauSoi(n); tay(n, '#7a1f6a', false); tay(n, '#7a1f6a', true, [[.34, -.02, .05], [.7, -.14, .3], [.62, .06, .62]]); lixi(n, [.66, .22, .74], [0, -12, -14]);
        cuon(n, XAM, [[-.4, -.8, -.3], [-.95, -.7, -.1], [-1.05, -.2, .05], [-.9, .12, .1]], .17, { thon: .45 }); },
    non(n) { queTre(n); than(n, '#1f5c6b', { vien: TRANG }); dauSoi(n); nonLa(n, 1.2, { nghieng: 6, lech: -10, z: .05 }); tay(n, '#1f5c6b', false); tay(n, '#1f5c6b', true); banhChung(n, [0, -.45, .66], .44, [8, -14, 0]); },
    boi(n) { queTre(n); than(n, CHAM, { vien: TRANG }); dau(n); khanXep(n, DEN, VANG); mat(n, { kieu: 'hip' });
        for (const s of [-1, 1]) { cau(n, '#161018', .15, [s * .23, .75, .62], [1, 1, .3], [0, 0, 0], { r: .15, mem: 0 }); vong(n, VANG, .155, .022, [s * .23, .75, .66], [0, 0, 0]); cuon(n, VANG, [[s * .38, .78, .64], [s * .62, .76, .25]], .018); }
        cuon(n, VANG, [[-.08, .79, .68], [0, .82, .69], [.08, .79, .68]], .018); mieng(n, .4, .62, .1, .04); rau(n, TRANG, .9);
        tay(n, CHAM, false, [[-.34, -.02, .05], [-.74, -.1, .3], [-.68, .14, .58]]); tay(n, CHAM, true);
        for (const [x, y] of [[-.7, .42], [-.86, .26], [.55, -.35]]) { tru(n, VANG, .13, .13, .05, [x, y, .7], [90, 0, 0], [1, 1, 1], { m: .55, r: .3 }); tru(n, '#7a4a10', .04, .04, .06, [x, y, .71], [90, 0, 0]); } },
    neu(n) { queTre(n); than(n, XANH, { vien: VANG }); dau(n); toc(n, DEN); vong(n, DO, .655, .075, [0, 1.02, 0], [82, 0, 0]); mat(n); mieng(n); tay(n, XANH, false); tay(n, XANH, true, [[.34, -.02, .05], [.75, -.18, .3], [.88, -.02, .48]]);
        tru(n, TRE, .055, .065, 2.95, [.92, .28, .48], [0, 0, 0]); for (const y of [-.7, .1, .9]) vong(n, '#a97f3e', .068, .016, [.92, y, .48]);
        for (let i = 0; i < 7; i++) cuon(n, i % 2 ? XANH : '#54b062', [[.92, 1.74, .48], [.92 - .2 - i * .03, 1.9 - i * .07, .5 + (i % 3) * .05], [.92 - .42 - (i % 3) * .1, 1.66 - i * .13, .5]], .045, { thon: .15 });
        cau(n, DO, .19, [.62, 1.08, .62], [1, .9, 1], [0, 0, 0], { e: '#3a0400' }); tru(n, VANG, .08, .08, .05, [.62, 1.27, .62], [0, 0, 0]); tru(n, VANG, .08, .08, .05, [.62, .9, .62], [0, 0, 0]); cuon(n, VANG, [[.62, .88, .62], [.62, .66, .62]], .022); cuon(n, DO, [[.92, 1.45, .5], [.68, 1.36, .6], [.62, 1.28, .62]], .02); },
    lang(n) { queTre(n); than(n, '#1f7a6c', { vien: TRANG }); dau(n); toc(n, '#b9b4b8'); cau(n, '#b9b4b8', .27, [0, 1.46, -.14]); cuon(n, DO, [[-.22, 1.4, .06], [0, 1.45, .14], [.22, 1.4, .06]], .032); mat(n); mieng(n, .44, .62, .11, .05);
        tay(n, '#1f7a6c', false); tay(n, '#1f7a6c', true);
        cau(n, '#c8721c', .27, [.02, -.55, .68], [1, .95, 1], [0, 0, 0], { r: .25 }); cau(n, '#c8721c', .17, [.02, -.23, .68], [1, 1, 1], [0, 0, 0], { r: .25 }); tru(n, NAU, .05, .06, .14, [.02, -.02, .68], [0, 0, 0]); vong(n, DO, .1, .028, [.02, -.38, .68]); cuon(n, DO, [[.1, -.38, .74], [.2, -.55, .92], [.18, -.74, .9]], .022);
        for (let i = 0; i < 4; i++) cau(n, i % 2 ? XANH : '#57a43e', .15, [-.52 + i * .09, 1.22 + (i % 2) * .1, .34], [.45, 1, .25], [0, 0, 40 - i * 26]); },
    phao(n) { queTre(n); than(n, DO, { vien: VANG }); dau(n); toc(n, DEN); for (const [x, y] of [[0, 1.42], [-.2, 1.36], [.22, 1.37]]) cau(n, DEN, .14, [x, y, .18]); vong(n, VANG, .665, .065, [0, 1.0, 0], [82, 0, 0]);
        mat(n); cau(n, '#7c1f18', .15, [0, .44, .57], [1.15, .85, .5]); cau(n, '#e5665c', .09, [0, .4, .63], [1.1, .6, .4]);
        tay(n, DO, false); tay(n, DO, true, [[.34, -.02, .05], [.72, .1, .28], [.8, .5, .45]]);
        cuon(n, '#8a6a30', [[.82, .62, .5], [.9, .2, .62], [.96, -.35, .62], [.9, -.95, .55]], .022);
        for (let i = 0; i < 7; i++) { const y = .42 - i * .2, x = .9 + .02 * i, s = i % 2 ? 1 : -1; tru(n, DO, .072, .072, .3, [x + s * .12, y, .64], [0, 0, s * 52]); tru(n, VANG, .076, .076, .05, [x + s * .12, y, .64], [0, 0, s * 52]); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; cuon(n, i % 2 ? VANG : '#ff7a1c', [[.82 + Math.cos(a) * .1, .7 + Math.sin(a) * .1, .5], [.82 + Math.cos(a) * .3, .7 + Math.sin(a) * .3, .5]], .03, { thon: .2 }); } cau(n, '#fff2a8', .09, [.82, .7, .5], [1, 1, 1], [0, 0, 0], { e: '#886a00' }); },
    mai(n) { queTre(n); than(n, HONG, { vien: TRANG }); dau(n); toc(n, DEN); cau(n, DEN, .25, [.42, 1.3, -.14]); hoa(n, [-.46, 1.26, .34], DO, .11); mat(n, { kieu: 'hip', y: .76 }); mieng(n, .46, .62, .15, .1); cau(n, DEN, .025, [.2, .42, .62]);
        tay(n, HONG, false, [[-.34, -.02, .05], [-.72, -.2, .28], [-.55, -.2, .66]]); tay(n, HONG, true, [[.34, -.02, .05], [.72, -.2, .28], [.55, -.2, .66]]);
        const tim = new T.Group(); tim.position.set(0, -.28, .74); n.add(tim);
        cau(tim, DO, .18, [-.11, .07, 0], [1, 1, .65]); cau(tim, DO, .18, [.11, .07, 0], [1, 1, .65]); tru(tim, DO, .225, .002, .3, [0, -.11, 0], [0, 0, 0], [1.12, 1, .5]);
        cuon(n, DO, [[-.55, -.2, .72], [-.3, -.62, .82], [0, -.5, .86], [.3, -.66, .82], [.55, -.2, .72]], .02); },
    tho(n) { queTre(n); than(n, '#b3151a', { vien: VANG, rong: .76 }); dau(n); khanXep(n, '#b3151a', VANG); mat(n, { kieu: 'hip' }); for (const s of [-1, 1]) cuon(n, TRANG, [[s * .1, .93, .6], [s * .3, .97, .57], [s * .48, .82, .46]], .05, { thon: .3 }); rau(n, TRANG, 1.35);
        tay(n, '#b3151a', false, [[-.34, -.02, .05], [-.72, -.2, .25], [-.82, -.1, .5]]); tay(n, '#b3151a', true);
        cuon(n, NAU, [[-.86, -1.0, .52], [-.86, -.1, .56], [-.9, .75, .54], [-.72, 1.02, .54], [-.6, .84, .56]], .065);
        cau(n, '#ff9d86', .24, [.34, -.36, .72], [1, 1.05, .9]); tru(n, '#ff9d86', .002, .09, .16, [.34, -.11, .72], [0, 0, 0]); cuon(n, '#d9485a', [[.34, -.13, .9], [.3, -.36, .95], [.34, -.56, .87]], .018); for (const s of [-1, 1]) cau(n, XANH, .13, [.34 + s * .2, -.55, .7], [1.2, .5, .3], [0, 0, s * 30]); },
    truong(n) { queTre(n); than(n, '#5a2d0f', { vien: VANG }); dau(n); khanXep(n, CHAM, VANG); mat(n); cuon(n, DEN, [[-.3, .46, .6], [-.1, .53, .67], [0, .5, .68], [.1, .53, .67], [.3, .46, .6]], .045); mieng(n, .37, .63, .09, .04);
        tay(n, '#5a2d0f', false, [[-.34, -.02, .05], [-.7, -.3, .3], [-.3, -.45, .68]]); tay(n, '#5a2d0f', true, [[.34, -.02, .05], [.76, -.06, .3], [.66, .12, .62]]);
        cau(n, '#a9641f', .34, [-.02, -.5, .7], [1.3, .85, .8], [0, 0, 0], { r: .3 }); cuon(n, '#3d2008', [[-.3, -.46, .97], [0, -.42, 1.0], [.26, -.46, .97]], .035);
        cuon(n, TRE, [[.66, .14, .7], [.3, -.14, .98]], .045); cau(n, DO, .09, [.28, -.16, 1.0]);
        for (const s of [1.0, 1.25]) vong(n, VANG, .2 * s, .022, [.2, -.3, .98], [0, 0, 0], [1, 1, 1], 20, 80); },
    bom(n) { queTre(n); than(n, '#e9772a', { vien: XANH }); dau(n); cau(n, DEN, .2, [0, 1.34, .24], [1, .7, 1]); cuon(n, DEN, [[0, 1.4, .24], [.05, 1.7, .26], [.24, 1.78, .24]], .05, { thon: .4 }); vong(n, DO, .07, .03, [.01, 1.5, .25], [60, 0, 0]);
        for (const s of [-1, 1]) cau(n, DEN, .2, [s * .55, .95, .02], [.7, 1, 1]); mat(n, { y: .76 }); cau(n, '#7c1f18', .2, [.02, .4, .55], [1.25, .75, .5]); tru(n, TRANG, .045, .045, .09, [-.04, .47, .66], [0, 0, 0]); tru(n, TRANG, .045, .045, .09, [.07, .47, .66], [0, 0, 0]);
        tay(n, '#e9772a', false); tay(n, '#e9772a', true, [[.34, -.02, .05], [.74, -.16, .3], [.82, .02, .55]]);
        const q = new T.Group(); q.position.set(.98, .52, .56); q.rotation.z = -.32; n.add(q);
        cau(q, '#cfa35a', .46, [0, 0, 0], [1, 1.12, .12]); for (let i = -3; i <= 3; i++) cuon(q, '#8f6a2a', [[0, -.46, .08], [i * .11, .1, .08], [i * .15, .42 - Math.abs(i) * .035, .06]], .012); vong(q, '#8f6a2a', .46, .03, [0, 0, 0], [0, 0, 0], [1, 1.12, 1]); cuon(q, TRE, [[0, -.44, 0], [-.04, -.82, 0]], .05); },
    tao(n) { // Táo quân cưỡi cá chép về trời: người đã rời làng
        for (const [x, y, z, r] of [[-.7, -1.12, .1, .34], [-.3, -1.22, .3, .42], [.25, -1.2, .25, .4], [.72, -1.1, .05, .32], [0, -1.1, -.2, .45]]) cau(n, '#eef4ff', r, [x, y, z], [1.15, .72, 1]);
        cau(n, '#f26a1b', .5, [0, -.55, .1], [1.75, .85, .8]); cau(n, '#ffd9a0', .4, [.1, -.72, .14], [1.6, .55, .8]);
        for (const s of [-1, 1]) cuon(n, '#f26a1b', [[-.82, -.55, .1], [-1.12, -.55 + s * .2, .1], [-1.34, -.55 + s * .46, .1]], .14, { thon: .25 });
        cau(n, '#ffffff', .15, [.6, -.42, .46]); cau(n, DEN, .085, [.63, -.42, .58]); cau(n, '#ffffff', .026, [.66, -.39, .65]);
        cuon(n, DO, [[.82, -.66, .34], [.94, -.62, .38], [.86, -.56, .42]], .045); cuon(n, VANG, [[.78, -.56, .44], [1.08, -.3, .44], [1.04, -.05, .4]], .02);
        for (let i = 0; i < 6; i++) vong(n, '#ffb14a', .1, .018, [-.34 + (i % 3) * .25, -.5 - Math.floor(i / 3) * .17, .5], [0, 0, 0], [1, 1, 1], 200, 340);
        const g = new T.Group(); g.position.set(-.08, .08, .02); g.scale.setScalar(.68); n.add(g);
        than(g, DO, { vien: VANG }); dau(g); khanXep(g, DEN, VANG); for (const s of [-1, 1]) cuon(g, DEN, [[s * .5, 1.16, 0], [s * .92, 1.22, 0], [s * 1.12, 1.34, 0]], .07); mat(g, { kieu: 'hip' }); mieng(g); rau(g, DEN, .55); tay(g, DO, false); tay(g, DO, true); cau(g, TRANG, .3, [0, -.32, .62], [.45, 1.2, .14], [0, 0, 0], { mem: 0 }); for (const y of [-.15, -.3, -.46]) cuon(g, DEN, [[-.07, y, .68], [.07, y, .68]], .018);
    }
};

// ---------- Sân khấu ----------
const canvas = document.createElement('canvas'); document.body.appendChild(canvas);
const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
ren.shadowMap.enabled = true; ren.shadowMap.type = 2; ren.toneMapping = T.NeutralToneMapping; ren.toneMappingExposure = 1.02; ren.setClearColor(0x000000, 0);
function canh() {
    const s = new T.Scene();
    s.add(new T.HemisphereLight(0xfff4e2, 0x6b3a2c, 1.25));
    const chinh = new T.DirectionalLight(0xfff0d8, 2.0); chinh.position.set(-3, 5, 5); chinh.castShadow = true; chinh.shadow.mapSize.set(2048, 2048); chinh.shadow.radius = 5; chinh.shadow.bias = -.0006;
    Object.assign(chinh.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); s.add(chinh);
    const vien = new T.DirectionalLight(0xffb45a, 1.6); vien.position.set(4, 2, -3); s.add(vien);
    const lap = new T.DirectionalLight(0x9db8ff, .5); lap.position.set(3, 0, 4); s.add(lap);
    return s;
}
function khung(s, nhom, rong, cao, le = 1.04) { // đặt máy ảnh vừa khít nhân vật
    ren.setSize(rong, cao, false); s.add(nhom); nhom.updateMatrixWorld(true);
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; const q = V();
    nhom.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { q.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); [q.x, q.y, q.z].forEach((v, k) => { mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }); } });
    const cam = new T.PerspectiveCamera(20, rong / cao, .1, 100), cx = (mn[0] + mx[0]) / 2, cy = (mn[1] + mx[1]) / 2, h = (mx[1] - mn[1]) * le, w = (mx[0] - mn[0]) * le;
    const d = Math.max(h, w / cam.aspect) / 2 / Math.tan(cam.fov * Math.PI / 360) + mx[2];
    cam.position.set(cx, cy + d * .07, d); cam.lookAt(cx, cy, 0); ren.render(s, cam);
    return canvas.toDataURL('image/webp', .9);
}
window.ve = (ten, cao) => {
    hat = 7;
    if (ten === 'bia') { // ảnh bìa: sân đình đêm ba mươi, sói đội nón lấp ló sau cả làng
        const s = canh(), n = new T.Group(); s.add(n); s.background = new T.Color('#1b1038'); s.fog = new T.Fog('#1b1038', 16, 30);
        const dua = (id, x, y, z, co, xoay = 0) => { const g = new T.Group(); NHAN_VAT[id](g); g.position.set(x, y, z); g.scale.setScalar(co); g.rotation.y = xoay; n.add(g); };
        dua('non', .12, .92, -2.6, 1.66, -.08); dua('boi', -2.25, -.12, -.5, 1, .3); dua('dan', -.1, -.55, .7, 1.04, .05); dua('neu', 2.05, -.05, -.4, 1, -.28);
        const phang = (mau, r, pos, co, o) => dat(n, new T.SphereGeometry(r, 48, 32), mau, pos, co, [0, 0, 0], o);
        phang('#ffe7a3', 2.3, [.2, 2.5, -7.5], [1, 1, .1], { e: '#c99b3c', r: 1 });                  // trăng
        for (const [x, y, r] of [[-5.2, 4.2, .03], [-3.9, 3.1, .022], [4.6, 3.7, .03], [3.4, 4.6, .022], [-2.2, 4.8, .02], [5.6, 2.2, .022], [-5.8, 1.8, .025]]) phang('#fff6d0', r * 2, [x, y, -6], [1, 1, 1], { e: '#fff0b0' });
        const mai = (x, y, z, w) => { const g = new T.Group(); g.position.set(x, y, z); n.add(g); tru(g, '#4a1d14', .02, w, w * .55, [0, 0, 0], [0, 45, 0], [1.5, 1, .5]); tru(g, '#2c1226', w * .75, w * .75, w * 1.1, [0, -w * .8, 0], [0, 0, 0], [1.35, 1, .4]);
            for (const k of [-.45, .45]) tru(g, '#ffb445', .2, .2, .5, [k * w, -w * .65, w * .34], [0, 0, 0], [1, 1, .1], { e: '#b86a10' }); cuon(g, '#8a3a1c', [[-w * 1.5, -w * .2, w * .2], [0, w * .3, w * .1], [w * 1.5, -w * .2, w * .2]], .07); };
        mai(-4.3, .9, -5.2, 1.5); mai(4.5, .7, -5.6, 1.4);
        dat(n, new T.PlaneGeometry(40, 16), '#5a1f1c', [0, -2.75, -2], [1, 1, 1], [-90, 0, 0], { r: .95 });   // sân gạch
        for (const [R, m] of [[3.6, '#a4302a'], [3.1, '#d9a23a'], [2.0, '#a4302a']]) vong(n, m, R, .06, [0, -2.7, -.4], [90, 0, 0], [1, .7, 1]);
        for (const [x, y, c] of [[-3.55, 2.3, 1], [-2.45, 2.75, .7], [3.5, 2.35, 1], [2.45, 2.85, .68]]) { cuon(n, '#d9a23a', [[x, 4.6, -1.5], [x, y + .3, -1.5]], .014);
            phang(DO, .42 * c, [x, y, -1.5], [1.1, .9, 1], { e: '#8a1400' }); for (const d of [.4, -.4]) tru(n, VANG, .17 * c, .17 * c, .09 * c, [x, y + d * c, -1.5]); cuon(n, VANG, [[x, y - .42 * c, -1.5], [x, y - .85 * c, -1.5]], .035 * c); }
        const canhDao = (goc, dx) => { cuon(n, '#4a2417', [[goc, -2.7, -1.4], [goc + dx * .35, -.9, -1.2], [goc + dx * .1, .2, -1.1], [goc + dx * .8, 1.2, -1.0]], .09, { thon: .25 }); cuon(n, '#4a2417', [[goc + dx * .28, -.6, -1.15], [goc + dx * .9, -.1, -1.0]], .05, { thon: .3 });
            for (let i = 0; i < 16; i++) { const t = rnd(), x = goc + dx * (.1 + t * .8) + (rnd() - .5) * .45, y = -.7 + t * 2.0 + (rnd() - .5) * .55; hoa(n, [x, y, -.9 + rnd() * .3], i % 4 ? '#ff7fa6' : '#ffb3c8', .085); } };
        canhDao(-3.9, 1.05); canhDao(3.95, -1.0);
        ren.setSize(960, 720, false); ren.setClearColor(0x1b1038, 1);
        const cam = new T.PerspectiveCamera(26, 4 / 3, .1, 100); cam.position.set(0, 1.45, 13.4); cam.lookAt(0, .38, -.5); ren.render(s, cam);
        const ra = canvas.toDataURL('image/webp', .86); ren.setClearColor(0x000000, 0); return ra;
    }
    const s = canh(), n = new T.Group(); NHAN_VAT[ten](n); n.rotation.y = -.12; return khung(s, n, cao, cao);
};
window.sanSang = Object.keys(NHAN_VAT);
`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage();
page.on('pageerror', e => console.error(e.message));
page.on('console', m => m.type() === 'error' && console.error(m.text()));
await page.route('http://xuong.local/**', route => {
    const p = new URL(route.request().url()).pathname;
    if (p === '/three.js') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path.join(goc, 'three.js')) });
    if (p === '/xuong.js') return route.fulfill({ contentType: 'text/javascript', body: XUONG });
    return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><script type="module" src="/xuong.js"></script>' });
});
await page.goto('http://xuong.local/');
await page.waitForFunction('window.sanSang');
const tat = [...await page.evaluate('window.sanSang'), 'bia'];
const chon = process.argv.slice(2).length ? process.argv.slice(2) : tat;
for (const ten of chon) {
    const url = await page.evaluate(([t]) => window.ve(t, 480), [ten]);
    const ra = path.join(goc, 'art', '3d', `soi-${ten}.webp`);
    writeFileSync(ra, Buffer.from(url.split(',')[1], 'base64'));
    console.log(ten, Math.round(url.length * 3 / 4 / 1024) + ' KB');
}
await browser.close();
