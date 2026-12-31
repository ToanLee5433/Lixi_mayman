// AI mạnh trên máy chủ (may-chu/worker.mjs). Lỗi, hết lượt hay chưa cấu hình thì nơi gọi nhận null và dùng AI trên máy.
const AiMay = (() => {
    // Không chia lượt cho từng người; trần ngày chỉ để chặn máy tự gọi mãi, người chơi thật không chạm tới.
    const CHO = 15000, TRAN_NGAY = 600, NGHI = 20000;
    let nghiDen = 0;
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
    /** viec: 'de' | 'cham' | 'viet'; tin: [{vai:'user'|'model', chu}]. Trả về đối tượng hoặc null. */
    async function hoi(viec, tin, thamSo, am) {
        if (!bat() || (typeof navigator === 'object' && navigator.onLine === false) || nghiDen > Date.now() || !conLuot()) return null;
        const control = new AbortController();
        let timer;
        const het = new Promise((_, loi) => { timer = setTimeout(() => { control.abort(); loi(new Error('quá lâu')); }, CHO); });
        const chay = async () => {
            const headers = { 'content-type': 'application/json' };
            if (!local) {
                await RoomService.connect();
                headers['x-firebase-appcheck'] = (await firebase.appCheck().getToken()).token;
            }
            // Máy chủ trục trặc thoáng qua thì thử thêm một lần rồi mới chịu.
            for (let lan = 0; lan < 2; lan++) {
                const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ viec, tin, thamSo, am }), signal: control.signal, credentials: 'omit' });
                if (res.ok) return res.json();
                if (res.status === 400 || res.status === 413) return null;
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
    /** Dòng báo cạnh ô gõ. Chỉ báo, không chặn. */
    function dong(chuTat) {
        const p = document.createElement('p');
        p.textContent = bat() ? 'Chữ bạn gõ được gửi tới dịch vụ AI, đừng gõ thông tin riêng.' : chuTat;
        return p;
    }
    return { bat, hoi, nghe, dong, riengTu, hetLuot, datUrl: v => { url = v; nghiDen = 0; } };
})();
