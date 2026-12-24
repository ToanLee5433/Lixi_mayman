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
    let ready;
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
        if (!firebase.apps.length) firebase.initializeApp(config);
        const recaptchaSiteKey = document.querySelector('meta[name="recaptcha-site-key"]')?.content.trim();
        if (recaptchaSiteKey && !local) {
            try {
                const provider = new firebase.appCheck.ReCaptchaEnterpriseProvider(recaptchaSiteKey);
                firebase.appCheck().activate(provider, true);
            }
            catch (error) { console.error('Firebase App Check could not start:', error); }
        }
        window.db = firebase.database();
        window.auth = firebase.auth();
        if (local) {
            auth.useEmulator('http://127.0.0.1:9099', {disableWarnings:true});
            db.useEmulator('127.0.0.1',9000);
        }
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
    function connect() {
        if (!ready) ready = init().catch(error => { ready = null; throw error; });
        // Bàn đấu Gộp quả ngắt Realtime Database khi rời bàn; ai cần tới phòng thì nối lại ở đây.
        return ready.then(() => { window.db.goOnline(); });
    }
    return { connect };
})();
