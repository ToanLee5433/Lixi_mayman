// Máy chủ làng của "Sói Về Ăn Tết". Mỗi làng là một Durable Object giữ toàn bộ sự thật (ai là sói, đêm qua chọn gì),
// mỗi người chỉ nhận đúng phần mình được biết. Không điện thoại nào, kể cả chủ làng, đọc được vai người khác.
// Gói Workers Free: làng ngủ (hibernate) giữa hai lượt bấm, hẹn giờ bằng alarm nên gần như không tốn thời lượng.
// Không ghi log nội dung người chơi gõ.
import { DurableObject } from 'cloudflare:workers';
import C from '../../soi-core.js';

const TRANG = ['https://lixi-may-man.web.app', 'https://lixi-may-man.firebaseapp.com'];
const DU_AN = 'lixi-may-man';
const JWKS = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const MA = /^[A-HJ-NP-Z]{6}$/;
const BO_LANG = 6 * 3600000; // làng không ai vào chừng này thì xoá sạch

// Chế độ thử chỉ có khi chạy wrangler dev trên máy (--var CHO_THU:1) và gọi vào địa chỉ nội bộ.
const thu = (env, url) => env.CHO_THU === '1' && ['localhost', '127.0.0.1'].includes(url.hostname);
const trangHopLe = (goc, env, url) => TRANG.includes(goc) || (thu(env, url) && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(goc || ''));

const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const doc = s => JSON.parse(new TextDecoder().decode(b64(s)));
let khoa = { den: 0, keys: [] };

/** Vé đăng nhập Firebase (ẩn danh cũng được): trả về mã người chơi, sai thì trả về ''. */
export async function nguoiCua(token, choThu, now = Date.now(), tai = fetch) {
    try {
        const [h, p, chuKy] = String(token).split('.');
        const head = doc(h), claim = doc(p), du = choThu ? 'demo-lixi' : DU_AN;
        if (claim.aud !== du || claim.iss !== 'https://securetoken.google.com/' + du || claim.exp * 1000 < now || typeof claim.sub !== 'string' || !claim.sub || claim.sub.length > 128) return '';
        if (choThu && head.alg === 'none') return claim.sub;
        if (head.alg !== 'RS256') return '';
        if (khoa.den < now || !khoa.keys.some(k => k.kid === head.kid)) {
            if (khoa.den - now > 3300000) return ''; // vừa tải khoá xong mà vẫn không thấy: vé lạ
            const res = await tai(JWKS);
            if (!res.ok) return '';
            khoa = { den: now + 3600000, keys: (await res.json()).keys };
        }
        const jwk = khoa.keys.find(k => k.kid === head.kid);
        if (!jwk) return '';
        const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
        return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64(chuKy), new TextEncoder().encode(h + '.' + p)) ? claim.sub : '';
    } catch { return ''; }
}

const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export class Lang extends DurableObject {
    constructor(ctx, env) {
        super(ctx, env);
        this.S = null;
        this.daGui = new WeakMap(); // ổ cắm -> phần đã gửi, không đổi thì không gửi lại (khỏi lộ nhịp bấm của người khác)
        this.nhip = new WeakMap();
        ctx.blockConcurrencyWhile(async () => { this.S = await ctx.storage.get('S') || null; });
        // Nhịp "còn đây không" được trả lời mà không đánh thức làng.
        ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    }

    async fetch(request) {
        const url = new URL(request.url);
        if (url.pathname.startsWith('/co/')) return new Response(JSON.stringify({ co: !!this.S }), { headers: { 'content-type': 'application/json' } });
        const [client, server] = Object.values(new WebSocketPair());
        this.ctx.acceptWebSocket(server);
        server.serializeAttachment({ ma: url.pathname.slice(-6), thu: thu(this.env, url), u: '' });
        return new Response(null, { status: 101, webSocket: client });
    }

    gui(ws, o) { try { ws.send(JSON.stringify(o)); } catch { /* đã đóng */ } }
    oCua(u) { return this.ctx.getWebSockets().filter(ws => ws.deserializeAttachment()?.u === u && ws.readyState === 1); }
    conAi() { return this.ctx.getWebSockets().some(ws => ws.deserializeAttachment()?.u && ws.readyState === 1); }
    phat() {
        const now = Date.now();
        for (const ws of this.ctx.getWebSockets()) {
            const u = ws.deserializeAttachment()?.u;
            if (!u || ws.readyState !== 1) continue;
            const v = C.xem(this.S, u, now);
            const khoaGui = JSON.stringify({ ...v, gio: 0 });
            if (this.daGui.get(ws) === khoaGui) continue;
            this.daGui.set(ws, khoaGui);
            this.gui(ws, { t: 'v', v });
        }
    }
    async luu() {
        await this.ctx.storage.put('S', this.S);
        const han = C.han(this.S);
        const hen = han && !this.S.van.tam ? han : Date.now() + BO_LANG;
        if (await this.ctx.storage.getAlarm() !== hen) await this.ctx.storage.setAlarm(hen);
    }

    async webSocketMessage(ws, tin) {
        if (typeof tin !== 'string' || tin.length > 24000) return ws.close(1009, 'dài quá');
        const nhip = this.nhip.get(ws) || { tu: 0, n: 0 }, now = Date.now();
        if (now - nhip.tu > 10000) { nhip.tu = now; nhip.n = 0; }
        this.nhip.set(ws, nhip);
        if (++nhip.n > 120) return;
        let m;
        try { m = JSON.parse(tin); } catch { return; }
        if (!m || typeof m.t !== 'string') return;
        const the = ws.deserializeAttachment();

        if (!the.u) {
            if (m.t !== 'vao') return;
            const u = await nguoiCua(m.token, the.thu);
            if (!u) { this.gui(ws, { t: 'loi', loi: 've' }); return ws.close(4001, 've'); }
            if (m.tao && this.S && C.gheCua(this.S, u) < 0) { this.gui(ws, { t: 'loi', loi: 'co' }); return ws.close(4002, 'co'); }
            if (!this.S) {
                if (!m.tao) { this.gui(ws, { t: 'loi', loi: 'khong' }); return ws.close(4003, 'khong'); }
                this.S = C.taoPhong(the.ma, now);
            }
            const kq = C.vao(this.S, u, m.ten, Number.isInteger(m.mat) ? m.mat : 0);
            if (!kq.ok) { this.gui(ws, { t: 'loi', loi: kq.loi }); return ws.close(4004, kq.loi); }
            for (const cu of this.oCua(u)) { this.gui(cu, { t: 'loi', loi: 'noikhac' }); cu.serializeAttachment({ ...the, u: '' }); cu.close(4005, 'noikhac'); }
            ws.serializeAttachment({ ...the, u });
            const v = this.S.van;
            if (v?.tam) { v.tam = false; v.het = Math.max(v.het, now + 12000); } // cả làng rớt hết rồi quay lại: cho thêm ít giây
            await this.luu();
            return this.phat();
        }
        if (!this.S) return;

        if (m.t === 'thoai') { // chỉ chuyển lời hẹn gọi thoại giữa hai người cùng làng, không giữ lại
            const tu = C.gheCua(this.S, the.u), den = this.S.ghe[m.den];
            if (tu < 0 || !den || !m.tin || typeof m.tin !== 'object') return;
            for (const o of this.oCua(den.u)) this.gui(o, { t: 'thoai', tu, tin: m.tin });
            return;
        }
        if (m.t === 'roi') {
            C.roi(this.S, the.u, now);
            ws.serializeAttachment({ ...the, u: '' });
            ws.close(1000, 'roi');
            await this.luu();
            return this.phat();
        }
        // Đến giờ rồi mà alarm chưa kịp chạy thì chuyển chặng trước, để lệnh không rơi nhầm chặng cũ.
        C.den(this.S, now, rnd);
        const kq = C.lam(this.S, the.u, m, now, rnd);
        if (!kq.ok) this.gui(ws, { t: 'tu', loi: kq.loi, viec: m.t });
        await this.luu();
        this.phat();
    }

    async dong(ws) {
        const the = ws.deserializeAttachment();
        if (!this.S || !the?.u) return;
        ws.serializeAttachment({ ...the, u: '' });
        if (this.oCua(the.u).length) return;
        C.rot(this.S, the.u, Date.now());
        if (!this.conAi() && this.S.van && this.S.van.pha !== 'het') this.S.van.tam = true;
        await this.luu();
        this.phat();
    }
    async webSocketClose(ws) { await this.dong(ws); try { ws.close(1000, 'bye'); } catch { /* đã đóng */ } }
    async webSocketError(ws) { await this.dong(ws); }

    async alarm() {
        if (!this.S) return;
        if (!this.conAi()) {
            const v = this.S.van;
            if (v && v.pha !== 'het' && !v.tam) { v.tam = true; return this.luu(); }
            this.S = null;
            return this.ctx.storage.deleteAll();
        }
        if (C.den(this.S, Date.now(), rnd)) { await this.luu(); this.phat(); }
        else await this.luu();
    }
}

export default {
    async fetch(request, env) {
        const url = new URL(request.url), goc = request.headers.get('origin');
        const khop = url.pathname.match(/^\/(ban|co)\/([A-Z]{6})$/);
        const cors = { 'access-control-allow-origin': trangHopLe(goc, env, url) ? goc : TRANG[0], vary: 'origin', 'cache-control': 'no-store' };
        if (!trangHopLe(goc, env, url)) return new Response('trang', { status: 403, headers: cors });
        if (!khop || !MA.test(khop[2])) return new Response('không có', { status: 404, headers: cors });
        if (env.NHIP && !(await env.NHIP.limit({ key: request.headers.get('cf-connecting-ip') || '' })).success) return new Response('nhanh quá', { status: 429, headers: cors });
        const lang = env.LANG.get(env.LANG.idFromName(khop[2]));
        if (khop[1] === 'co') { const res = await lang.fetch(request); return new Response(res.body, { headers: { ...cors, 'content-type': 'application/json' } }); }
        if (request.headers.get('upgrade') !== 'websocket') return new Response('cần websocket', { status: 426, headers: cors });
        return lang.fetch(request);
    }
};
