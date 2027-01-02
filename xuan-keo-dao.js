// Đi dạo tự do quanh chùa Keo: sơ đồ chạm để đi, "Chỗ kế tiếp", chạm xuống đất thì đi tới, kéo để nhìn quanh.
// Dùng cảnh ngoài trời đã dựng (xuan-hoi-canh.js); chỗ đi tới và đường đi lấy ở xuan-keo-so-do.js.
import { HO, NHA, NOI, NUT, duongDi, duongToi, caoNen } from './xuan-keo-so-do.js?v=cd23';

const PI = Math.PI;
// Tên ngắn đặt trên sơ đồ và trên nút, theo đúng thứ tự NOI
const NGAN = { cong: 'Cổng ngoài', ho: 'Hồ trước', tqnoi: 'Tam quan nội', ongho: 'Chùa Ông Hộ', ongmuong: 'Ống muống', vuondai: 'Điện Phật', hanhlang: 'Hành lang', denthanh: 'Đền Thánh', gacchuong: 'Gác chuông', vuonthap: 'Vườn tháp', nhato: 'Nhà Tổ, Mẫu' };

/** Sơ đồ nhìn từ trên xuống, Bắc ở trên: x của cảnh là ngang, z là dọc. */
function veSoDo(o, dang) {
    const hinh = (x, z, w, d, lop) => `<rect class="${lop}" x="${x - w / 2}" y="${z - d / 2}" width="${w}" height="${d}" rx=".6"/>`;
    const nha = NHA.map(n => hinh(n.x, n.z, n.w, n.d, 'nha')).join('');
    const ho = HO.map(([x0, x1, z0, z1]) => hinh((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 'ho')).join('');
    const loi = 'cong boN dN dB boB gd gdT sdB ongho'.split(' ').map(k => NUT[k].join(',')).join(' ');
    const loiT = 'boN tN tB boB gt gtT stB ongho'.split(' ').map(k => NUT[k].join(',')).join(' ');
    const moc = NOI.map((q, i) => { const [x, z] = q.stand; return `<g class="moc${q.id === dang ? ' dang' : ''}" data-noi="${i}" role="button" tabindex="0" aria-label="Đi tới ${q.ten}"><circle class="cham" cx="${x}" cy="${z}" r="7.5"/><circle class="dau" cx="${x}" cy="${z}" r="4.6"/><text x="${x}" y="${z + 1.9}">${i + 1}</text></g>`; }).join('');
    return `<svg viewBox="-47 -111 94 160" role="group" aria-label="Sơ đồ chùa Keo, phía trên là hướng Bắc">${ho}<polyline class="loi" points="${loi}"/><polyline class="loi" points="${loiT}"/>${nha}<text class="chu" x="0" y="17">Hồ trước chùa</text><text class="chu" x="27.6" y="-40" transform="rotate(-90 27.6 -40)">Hồ Đông</text><text class="chu" x="-28.2" y="-40" transform="rotate(-90 -28.2 -40)">Hồ Tây</text><text class="chu" x="38" y="-102">Bắc ↑</text>${moc}<circle class="ban" cx="${o[0]}" cy="${o[1]}" r="6.2"/></svg>`;
}

/**
 * Đi dạo cho tới khi người chơi bấm nút kết thúc (xong).
 * m: đồ của xuan.js; g: đồ của buổi lễ (dungH, mayH, bang, doi, het, ZH).
 */
export async function daoChua(m, g, { batDau = 'cong', xong = 'Xong' } = {}) {
    const { S, p, canh, nen, keu, calm } = m, { ZH, dungH, mayH, bang, doi, het } = g;
    let i = Math.max(0, NOI.findIndex(q => q.id === batDau)), di = null, khung = 0, het_ = false, bao;
    const xongLoi = new Promise(r => { bao = r; });
    const o = () => [p.x, p.z - ZH];
    const so = document.createElement('div'); so.className = 'xuan-sodo'; so.hidden = true; so.setAttribute('role', 'dialog'); so.setAttribute('aria-label', 'Sơ đồ chùa Keo'); nen.append(so);

    /** Máy đứng sau lưng người đi; qua cổng và cửa thì hạ thấp để khỏi đâm vào mái, đi men hồ thì nâng cao qua tán cây và cổng đá. */
    const theo = (x, z, h) => {
        // Trong chùa Ông Hộ, ống muống: máy đứng sát sau lưng, dưới mái, để dê không bị vách che.
        if (Math.abs(x) < 9 && z < -20.5 && z > -33.4) {
            const ria = z < -26.9 ? 1.9 : 8.2, ex = Math.max(-ria, Math.min(ria, x - Math.sin(h) * 3.3)), ez = z - Math.cos(h) * 3.3;
            mayH(ex, 1.9, ez, x + Math.sin(h) * 1.2, .9, z + Math.cos(h) * 1.2, 68); return;
        }
        // Trong hành lang: đi giữa hai hàng cột, máy thấp hơn xà, sát lưng người đi
        if (Math.abs(x) > 11.1 && Math.abs(x) < 13.6 && z < -23.5 && z > -76) {
            const g = Math.sign(x), ex = g * Math.max(11.6, Math.min(13.1, g * (x - Math.sin(h) * 3.2))), ez = z - Math.cos(h) * 3.2;
            mayH(ex, 1.65, ez, x + Math.sin(h) * 2.5, 1.3, z + Math.cos(h) * 2.5, 64); return;
        }
        const thap = (Math.abs(x) < 7 && z > 25 && z < 38) || (Math.abs(Math.abs(x) - 9.9) < 2 && z > -25 && z < -15), ria = !thap && Math.abs(x) > 12.5 && z < 12;
        const san = !thap && Math.abs(x) < 11 && z < -19 && z > -76;   // sân sau hẹp giữa các mái: đứng thấp hơn diềm mái
        const xa = thap ? 3.4 : ria ? 4.2 : san ? 3.8 : 4.6, cao = thap ? 1.75 : ria ? 3.6 : san ? 1.95 : 2.3;   // ngang tầm người đứng sau, mái vươn lên trên đầu
        let ex = x - Math.sin(h) * xa, ez = z - Math.cos(h) * xa;
        if (Math.abs(x) < 11 && z < -19 && z > -76) ex = Math.max(-10, Math.min(10, ex)); // trong sân không chui vào mái hành lang
        mayH(ex, cao, ez, x + Math.sin(h) * 1.5, 1.1, z + Math.cos(h) * 1.5, 62);
    };

    /** Chỗ có tên gần (x, z) nhất, để bảng nói đúng nơi đang đứng sau khi chạm đi tự do. */
    const ganNoi = (x, z) => NOI.reduce((a, q, k) => Math.hypot(q.stand[0] - x, q.stand[1] - z) < Math.hypot(NOI[a].stand[0] - x, NOI[a].stand[1] - z) ? k : a, 0);

    const toiNoi = () => {
        const q = NOI[i], [ex, ey, ez, nx, ny, nz, f = 60] = q.may;
        dungH(q.stand[0], q.stand[1], Math.atan2(nx - q.stand[0], nz - q.stand[1])); p.y = caoNen(...q.stand); p.v = 0; S.nhin = [0, 0];
        mayH(ex, ey, ez, nx, ny, nz, f);
        S.chua.xuyen = !q.ro; // chỗ đứng đã đặt máy để thấy rõ đồ thờ thì không nhìn xuyên, kẻo bệ khám tan thành chấm
    };
    const bangXem = () => {
        const q = NOI[i], sau = NOI[(i + 1) % NOI.length];
        const $v = bang(q.ten, q.loi, `<div class="cap-nut"><button class="btn" data-v="so">Sơ đồ chùa</button><button class="btn btn-gold" data-v="tiep">Tới ${NGAN[sau.id]}</button></div>${g.vaoDien && (q.id === 'ongmuong' || q.id === 'vuondai') ? '<button class="btn btn-block xuan-dao" data-v="vao">Bước vào điện Phật</button>' : ''}<button class="text-button" data-v="thoi">${xong}</button>`, false);
        $v('so').onclick = moSoDo; $v('tiep').onclick = () => diToi((i + 1) % NOI.length); $v('thoi').onclick = () => bao();
        const vao = $v('vao'); if (vao) vao.onclick = async () => { so.hidden = true; keu('dap', { vol: .35 }); S.cham = null; try { await g.vaoDien(); } catch { return; } if (het_ || m.dongRoi()) return; S.cham = chamDat; S.nhinDuoc = true; toiNoi(); bangXem(); canh.catMay(); };
    };
    const bangDi = ten => {
        const $v = bang(`Đang đi tới ${ten}`, 'Kéo để nhìn quanh. Chạm xuống đất để đổi hướng.', '<div class="cap-nut"><button class="btn" data-v="so">Sơ đồ chùa</button><button class="btn btn-gold" data-v="nhanh">Tới ngay</button></div>', false);
        $v('so').onclick = moSoDo; $v('nhanh').onclick = () => { if (di) di.s = di.L; };
    };

    /** Bắt đầu đi theo danh sách điểm; n: chỗ trong NOI sẽ tới, null nếu chỉ đi tới chỗ vừa chạm. */
    const buoc = (duong, n, ten) => {
        const d = duong.slice(1).map((b, k) => Math.hypot(b[0] - duong[k][0], b[1] - duong[k][1])), L = d.reduce((a, b) => a + b, 0);
        if (n != null) i = n;
        if (L < (n == null ? 1.5 : .3)) { di = null; if (n != null) { toiNoi(); bangXem(); } return; }
        // đi 5,5 đơn vị (chừng 8 mét) mỗi giây; đường xa thì nhanh hơn để không quá 10 giây
        di = { duong, d, L, s: 0, n, toc: Math.max(5.5, L / 10) * (calm ? 2 : 1), luc: performance.now(), h: null };
        S.nhin = [0, 0]; S.chua.xuyen = true; bangDi(ten);
    };
    const diToi = n => { so.hidden = true; keu('dap', { vol: .35 }); const q = NOI[n], nut = Object.keys(NUT).reduce((a, k) => Math.hypot(NUT[k][0] - q.stand[0], NUT[k][1] - q.stand[1]) < Math.hypot(NUT[a][0] - q.stand[0], NUT[a][1] - q.stand[1]) ? k : a); buoc([...duongDi(...o(), nut), ...(q.qua || []), q.stand], n, q.ten); };

    function moSoDo() {
        so.innerHTML = `<div class="xuan-sodo-dau"><h2>Sơ đồ chùa Keo</h2><button class="btn" data-v="dong">Đóng</button></div>${veSoDo(o(), NOI[i].id)}<div class="xuan-sodo-ds">${NOI.map((q, n) => `<button data-noi="${n}"${n === i ? ' aria-current="true"' : ''}><b>${n + 1}</b>${NGAN[q.id]}</button>`).join('')}</div>`;
        so.hidden = false; so.querySelector('[data-v=dong]').onclick = () => { so.hidden = true; };
        so.querySelectorAll('[data-noi]').forEach(b => { b.onclick = () => diToi(Number(b.dataset.noi)); b.onkeydown = e => { if (b.tagName !== 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); diToi(Number(b.dataset.noi)); } }; });
        so.querySelector('[data-v=dong]').focus({ preventScroll: true });
    }

    const lap = () => {
        if (het_) return;
        if (m.dongRoi()) { bao(); return; }
        const n = performance.now();
        if (di) {
            const dt = Math.min(.1, (n - di.luc) / 1000); di.luc = n; di.s = Math.min(di.L, di.s + di.toc * dt);
            let q = di.s, k = 0; while (k < di.d.length - 1 && q > di.d[k]) q -= di.d[k++];
            const [ax, az] = di.duong[k], [bx, bz] = di.duong[k + 1], u = Math.min(1, q / di.d[k]), x = ax + (bx - ax) * u, z = az + (bz - az) * u, huong = Math.atan2(bx - ax, bz - az);
            let quay = false; // đi ngược hướng máy đang nhìn thì cắt cảnh, lia qua là mất dê nửa giây
            if (di.h == null) { di.h = huong; const mm = S.may; if (mm) { const a = Math.atan2(mm.n[0] - mm.e[0], mm.n[2] - mm.e[2]) - huong; quay = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.7; } } else { const lech = Math.atan2(Math.sin(huong - di.h), Math.cos(huong - di.h)); di.h += lech * Math.min(1, dt * 5); }
            dungH(x, z, huong); p.y = caoNen(x, z); p.v = 3; theo(x, z, di.h); S.may.em = 4 + Math.min(1, di.s / 6) * 8; // rồi bám sát: khung dọc hẹp, chậm là dê lọt ra ngoài
            if (quay) canh.catMay();
            if (di.s >= di.L) { const toi = di.n; p.v = 0; di = null; if (toi != null) toiNoi(); else i = ganNoi(x, z); bangXem(); }
        }
        khung = requestAnimationFrame(lap);
    };

    S.nhinDuoc = true; S.nhin = [0, 0];
    const chamDat = S.cham = (x, y) => {
        const diem = canh.chamDat(x, y); if (!diem) return;
        const tx = diem[0], tz = diem[1] - ZH; if (Math.abs(tx) > 50 || tz < -110 || tz > 58) return;
        buoc(duongToi(...o(), tx, tz), null, 'chỗ vừa chạm');
    };
    S.chua.xuyen = true; // vật chắn trước dê thì nhìn xuyên qua; chỉ bật lúc dạo và lúc đi, góc lễ giữ nguyên cảnh
    toiNoi(); bangXem(); lap();
    try { await doi(xongLoi); het(); }
    finally { het_ = true; cancelAnimationFrame(khung); so.remove(); S.cham = null; if (S.chua) S.chua.xuyen = false; S.nhinDuoc = false; S.nhin = null; p.v = 0; p.y = 0; }
}
