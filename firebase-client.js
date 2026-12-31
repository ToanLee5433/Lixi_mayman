// New visitors can use all local activities without loading Firebase or reCAPTCHA.
// Only account, history and room actions need the external SDKs.
const RoomService = (() => {
    const integrity = {
        'app': 'sha384-+qAK62g9QN3/svEPVxD7iHwif8nebCQV1sf/iTpd2MAi6+M44jT/dtvLhVKmWuwg',
        'auth': 'sha384-K+SxO5bp1Ly6lZn4IFTEJfX5qYj0HF1mKtpUWL7YolF8aUpkBaOIiYnzqd8CGtcT',
        'database': 'sha384-SKonVbo1tCsvry6ZCgM9JmXTt9UyAp+E5vGTTUJcpcroO0xnr99QVPWaBZjbOFwV',
        'app-check': 'sha384-CzMTlR7YMYtKnrKjoLVcrnimY6387ysyEANFxjK56pn8+vt4MszRgDXd5VdS+ZNh',
        'firestore': 'sha384-1D+psA9+eBh0sZb1dZzMtrc8jF+cpBwReO4zJHZjsV8DapiJu8UfYWk9i47mMDeo'
    };
    const sdk = new Map();
    const local = ['localhost','127.0.0.1'].includes(location.hostname);
    let ready, goc;
    function load(part) {
        if (!sdk.has(part)) sdk.set(part, new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://www.gstatic.com/firebasejs/13.5.1/firebase-' + part + '-compat.js';
            script.crossOrigin = 'anonymous';
            script.integrity = integrity[part];
            script.onload = () => resolve();
            script.onerror = () => {
                sdk.delete(part);
                script.remove();
                reject(new Error('Chưa tải được dịch vụ phòng. Kiểm tra kết nối rồi thử lại.'));
            };
            document.head.append(script);
        }));
        return sdk.get(part);
    }
    async function init() {
        await load('app');
        await Promise.all([load('auth'), load('database'), ...(local ? [] : [load('app-check')])]);
        const config = {
            apiKey: "AIzaSyDm-SsIDxDhYST_5K6TM53z5aXLMrojyRo",
            authDomain: "lixi-may-man.firebaseapp.com",
            databaseURL: "https://lixi-may-man-default-rtdb.asia-southeast1.firebasedatabase.app",
            projectId: "lixi-may-man",
            storageBucket: "lixi-may-man.firebasestorage.app",
            messagingSenderId: "912090490369",
            appId: "1:912090490369:web:16dab9a11b7257c870c200"
        };
        if (local) {
            config.projectId = 'demo-lixi';
            config.databaseURL = 'https://demo-lixi.firebaseio.com';
            config.apiKey = 'demo-key';
            config.authDomain = 'demo-lixi.firebaseapp.com';
        }
        goc = local ? 'http://127.0.0.1:9000/' : config.databaseURL + '/';
        if (!firebase.apps.length) firebase.initializeApp(config);
        const recaptchaSiteKey = document.querySelector('meta[name="recaptcha-site-key"]')?.content.trim();
        if (recaptchaSiteKey && !local) {
            try {
                const provider = new firebase.appCheck.ReCaptchaEnterpriseProvider(recaptchaSiteKey);
                // false: chỉ xin mã mới khi thật sự gọi Firebase. Tab bỏ không thì khỏi tốn lượt reCAPTCHA miễn phí.
                firebase.appCheck().activate(provider, false);
            }
            catch (error) { console.error('Firebase App Check could not start:', error); }
        }
        window.db = firebase.database();
        window.auth = firebase.auth();
        // Thẻ mời nhìn vào bàn và nút Vào bàn cùng đăng nhập ẩn danh một lúc là ra hai tài khoản: máy chủ nhận tài khoản
        // này, ghế lại ghi tên tài khoản kia, nên ghế nào cũng bị từ chối. Đang đăng nhập dở thì ai tới sau đợi chung.
        const anDanh = window.auth.signInAnonymously.bind(window.auth); let dangCho = null;
        window.auth.signInAnonymously = () => dangCho ||= anDanh().finally(() => { dangCho = null; });
        if (local) {
            auth.useEmulator('http://127.0.0.1:9099', {disableWarnings:true});
            db.useEmulator('127.0.0.1',9000);
        }
        db.goOffline(); // chưa ai cần thì không chiếm chỗ; hold() mới nối
        window.loadFairDb = async () => {
            if (!window.fairDb) {
                await load('firestore');
                if (!window.fairDb) {
                    const instance = firebase.firestore();
                    if (local) instance.useEmulator('127.0.0.1',8080);
                    window.fairDb = instance;
                }
            }
            return window.fairDb;
        };
        await new Promise(resolve => App.initAuth(resolve));
    }
    // Tải bộ đăng nhập và phòng. Không nối Realtime Database: phòng 7 số, bao giật, cây lời chúc đều ở Firestore.
    function connect() {
        if (!ready) ready = init().catch(error => { ready = null; throw error; });
        return ready;
    }

    // ---------- 100 chỗ nối cùng lúc của Realtime Database ----------
    // Gói miễn phí chỉ cho 100 máy nối một lúc, nên chỉ nối khi đang ngồi bàn chơi chung (hay mở phòng 6 số kiểu cũ),
    // xong việc thì nhả chỗ. Ai dùng db.ref() phải giữ chỗ trước bằng hold() hay keep().
    const holders = new Map(); // phiếu giữ chỗ -> true nếu tab ẩn lâu thì được tạm ngắt
    const NGHI = 3000, AN_LAU = 3 * 60000;
    let resting, away;
    function keep(token, pausable = false) {
        clearTimeout(resting);
        holders.set(token, pausable);
        window.db.goOnline();
    }
    function drop(token) {
        if (!holders.delete(token) || holders.size) return;
        clearTimeout(resting);
        resting = setTimeout(() => window.db.goOffline(), NGHI); // vừa rời bàn hay mở bàn khác ngay thì khỏi nối lại
    }
    // REST không chiếm chỗ: gọi được mà vẫn không nối được thì là hết chỗ, không phải mất mạng.
    async function reachable() {
        const control = new AbortController(), timer = setTimeout(() => control.abort(), 5000);
        try { return (await fetch(goc + 'thongKe.json?shallow=true' + (local ? '&ns=demo-lixi' : ''), { credentials: 'omit', signal: control.signal })).ok; }
        catch { return false; }
        finally { clearTimeout(timer); }
    }
    const screenNow = () => (document.body.dataset.screen || '') + '/' + (document.getElementById('screen-hoi')?.dataset.view || '');
    /** Giữ một chỗ và đợi nối xong. Trả về hàm nhả chỗ, gọi nhiều lần cũng được.
     *  Hết chỗ thì tự thử lại trong `full` mili giây và báo cho khách; khách đi màn khác thì thôi chờ. */
    async function hold({ pausable = true, limit = 20000, full = 60000, every = 10000 } = {}) {
        await connect();
        const token = Symbol(), release = () => drop(token);
        keep(token, pausable);
        const state = window.db.ref('.info/connected');
        await new Promise((resolve, reject) => {
            const start = Date.now(), at = screenNow();
            let timer, done = false;
            const finish = error => {
                done = true; clearTimeout(timer); state.off('value', listen);
                if (!error) return resolve();
                release(); reject(error);
            };
            const listen = snap => { if (snap.val()) finish(); };
            const again = async () => {
                const open = await reachable();
                if (done) return;
                if (screenNow() !== at) return finish(new Error('Đã thôi chờ bàn chơi chung.'));
                if (Date.now() - start >= (open ? full : limit)) return finish(new Error(open
                    ? 'Các bàn chơi chung đang kín chỗ. Đợi vài phút rồi Thử lại nhé.'
                    : 'Chưa nối được bàn chơi chung, mạng đang yếu. Thử lại nhé.'));
                if (open) {
                    App.showToast('Bàn chơi chung đang đông, đang tự thử lại cho bạn…');
                    window.db.goOffline(); window.db.goOnline(); // gọi nối ngay, không thì SDK giãn nhịp ngày càng lâu
                }
                timer = setTimeout(again, every * (.7 + Math.random() * .6)); // lệch nhau để khỏi ùa vào một lượt
            };
            state.on('value', listen);
            if (!done) timer = setTimeout(again, every);
        });
        return release;
    }
    // Điện thoại bỏ quên ở bàn chơi (tab ẩn lâu) thì nhả chỗ, quay lại thì nối và tự ngồi vào tiếp.
    document.addEventListener('visibilitychange', () => {
        clearTimeout(away);
        if (!window.db || !holders.size) return;
        if (!document.hidden) window.db.goOnline();
        else if ([...holders.values()].every(Boolean)) away = setTimeout(() => window.db.goOffline(), AN_LAU);
    });

    // Đọc ghi một lần bằng REST: không tính vào 100 chỗ, và có hạn giờ nên không bao giờ treo màn hình.
    // Ghi bằng POST kèm x-http-method-override để trình duyệt khỏi phải hỏi trước (như dem.js).
    async function rest(path, method = 'GET', body) {
        await connect();
        const token = await window.auth.currentUser.getIdToken();
        const query = new URLSearchParams({ auth: token });
        if (local) query.set('ns', 'demo-lixi');
        if (method !== 'GET') query.set('x-http-method-override', method);
        const text = body === undefined ? undefined : JSON.stringify(body);
        const control = new AbortController(), timer = setTimeout(() => control.abort(), 10000);
        try {
            const response = await fetch(goc + path + '.json?' + query, {
                method: method === 'GET' ? 'GET' : 'POST', credentials: 'omit', body: text, signal: control.signal,
                // Đóng trang ngay sau khi trúng vẫn ghi được; trình duyệt chỉ cho gửi kèm kiểu này dưới 64 KB.
                keepalive: method !== 'GET' && new Blob([text || '']).size < 60000
            });
            if (!response.ok) throw Object.assign(new Error('Realtime Database trả mã ' + response.status), { code: 'rest-' + response.status });
            return await response.json();
        } finally { clearTimeout(timer); }
    }
    return { connect, hold, keep, drop, rest };
})();
