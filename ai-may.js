// AI mạnh trên máy chủ (may-chu/worker.mjs). Lỗi, hết lượt hay chưa cấu hình thì nơi gọi nhận null và dùng AI trên máy.
const AiMay = (() => {
    // Không chia lượt cho từng người; trần ngày chỉ để chặn máy tự gọi mãi, người chơi thật không chạm tới.
    const CHO = 15000, TRAN_NGAY = 600, NGHI = 20000;
    let nghiDen = 0, hetDen = 0; // hetDen: máy chủ báo đã dùng hết phần miễn phí trong ngày
    const local = typeof location === 'object' && ['localhost', '127.0.0.1'].includes(location.hostname);
    // Máy chủ chỉ nhận trang thật, nên chạy thử trên máy thì để tắt.
    let url = local ? '' : 'https://lixi-ai.lixi-may-man.workers.dev';
    const doc = k => { try { return localStorage.getItem(k); } catch { return null; } };
    const ghi = (k, v) => { try { localStorage.setItem(k, v); } catch { /* máy chặn lưu trữ thì thôi */ } };
    const bat = () => url !== '';

    // Số tài khoản, số điện thoại, mã OTP, email hay mật khẩu thì không bao giờ gửi đi.
    function riengTu(text) {
        const t = String(text).normalize('NFC').toLowerCase();
        return /\d(?:[\s.,\/\-]?\d){5,}(?!\s*(?:đ|đồng|k|nghìn|ngàn|triệu))/u.test(t) || /[\w.+-]+@[\w-]+\.\w/.test(t) ||
            /(^|[^\p{L}])(otp|cvv|mật khẩu|mat khau|password|mã pin|ma pin|cccd|căn cước|số tài khoản|stk)(?!\p{L})/u.test(t);
    }
    function conLuot() {
        const nay = new Date().toISOString().slice(0, 10), [ngay, n] = (doc('lixi-ai-luot') || '').split(':');
        const da = ngay === nay ? Number(n) || 0 : 0;
        if (da >= TRAN_NGAY) return false;
        ghi('lixi-ai-luot', nay + ':' + (da + 1));
        return true;
    }
    const hetLuot = () => {
        const [ngay, n] = (doc('lixi-ai-luot') || '').split(':');
        return ngay === new Date().toISOString().slice(0, 10) && Number(n) >= TRAN_NGAY;
    };
    /** Đọc câu trả lời hiện dần: mỗi dòng là {"c": chữ mới}, dòng cuối {"xong": cả câu} hoặc {"loi": lý do}. */
    async function docDan(res, onChu) {
        const doc_ = res.body.getReader(), giai = new TextDecoder();
        let dem = '', chu = '';
        for (;;) {
            const { value, done } = await doc_.read();
            dem += value ? giai.decode(value, { stream: true }) : '';
            const dong = dem.split('\n');
            dem = done ? '' : dong.pop();
            for (const d of dong) {
                if (!d.trim()) continue;
                const o = JSON.parse(d);
                if (o.c) onChu(chu += o.c);
                else if (o.xong) return o.xong;
                else if (o.loi) { if (o.loi === 'het') hetDen = nghiDen = Date.now() + 600000; return null; }
            }
            if (done) return null;
        }
    }
    /** viec: 'de' | 'cham' | 'viet' | 'nghe' | 'nhin'; tin: [{vai:'user'|'model', chu}]. Trả về đối tượng hoặc null.
     *  Có onChu thì xin máy chủ gửi chữ dần dần; máy chủ bản cũ vẫn trả một lần như trước. */
    async function hoi(viec, tin, thamSo, am, onChu) {
        if (!bat() || (typeof navigator === 'object' && navigator.onLine === false) || nghiDen > Date.now() || !conLuot()) return null;
        const control = new AbortController();
        let timer, quaGio;
        const het = new Promise((_, loi) => { quaGio = () => { control.abort(); loi(new Error('quá lâu')); }; timer = setTimeout(quaGio, CHO); });
        // Chữ đang về đều thì chờ tiếp, chỉ bỏ khi im quá lâu.
        const nhan = onChu && (chu => { clearTimeout(timer); timer = setTimeout(quaGio, CHO); onChu(chu); });
        if (nhan) thamSo = { ...thamSo, dong: true };
        const chay = async () => {
            const headers = { 'content-type': 'application/json' };
            if (!local) {
                await RoomService.connect();
                headers['x-firebase-appcheck'] = (await firebase.appCheck().getToken()).token;
            }
            // Máy chủ trục trặc thoáng qua thì thử thêm một lần rồi mới chịu.
            for (let lan = 0; lan < 2; lan++) {
                const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ viec, tin, thamSo, am }), signal: control.signal, credentials: 'omit' });
                if (res.ok) return nhan && res.headers?.get('content-type')?.includes('ndjson') ? docDan(res, nhan) : res.json();
                if (res.status === 400 || res.status === 413) return null;
                if (res.status === 503 && (await res.json().catch(() => null))?.loi === 'het') { hetDen = nghiDen = Date.now() + 600000; return null; }
                if (res.status !== 502) break;
            }
            nghiDen = Date.now() + NGHI;
            return null;
        };
        try { return await Promise.race([chay(), het]); }
        catch { return null; }
        finally { clearTimeout(timer); }
    }
    /** Chép đoạn ghi âm ngắn thành chữ, cho trình duyệt không tự nghe được. Trả về chuỗi, hoặc null nếu không làm được. */
    async function nghe(blob) {
        const am = await new Promise((xong, loi) => { const r = new FileReader(); r.onload = () => xong(String(r.result).split(',')[1] || ''); r.onerror = loi; r.readAsDataURL(blob); });
        const kq = am && am.length <= 400000 ? await hoi('nghe', undefined, undefined, am) : null;
        return typeof kq?.chu === 'string' ? kq.chu : null;
    }
    /** Nhìn một bức vẽ (PNG dạng base64). Trả về vài tên đoán được, hoặc null. */
    async function nhin(png) {
        const kq = await hoi('nhin', undefined, undefined, png);
        return Array.isArray(kq?.doan) ? kq.doan : null;
    }
    /** Nối sẵn trong lúc khách còn đang gõ, để câu hỏi đầu tiên khỏi phải đợi tải bộ đăng nhập và xin mã kiểm tra. */
    let daNoi = false;
    function chuanBi() {
        if (daNoi || local || !bat() || (typeof navigator === 'object' && navigator.onLine === false)) return;
        daNoi = true;
        RoomService.connect().then(() => firebase.appCheck().getToken()).catch(() => { daNoi = false; });
    }
    /** Dòng báo cạnh ô gõ. Chỉ báo, không chặn. */
    function dong(chuTat) {
        const p = document.createElement('p');
        p.textContent = bat() ? 'Chữ bạn gõ được gửi tới dịch vụ AI, đừng gõ thông tin riêng.' : chuTat;
        return p;
    }
    return { bat, hoi, nghe, nhin, chuanBi, dong, riengTu, hetLuot, hetHan: () => hetDen > Date.now(), datUrl: v => { url = v; nghiDen = hetDen = 0; } };
})();
