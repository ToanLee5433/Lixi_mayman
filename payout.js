// What a winner may send to the room owner. Card numbers and secrets are stopped
// here, on the player's own device, before anything reaches Firebase.
const Payout = {
    CARD: /^(?:9704\d{12}(?:\d{3})?|4\d{15}|5[1-5]\d{14}|2[2-7]\d{14}|35\d{14})$/,
    SECRET: /(?:^|[^\p{L}])(?:otp|cvv|cvc|m[aậ]t kh[aẩ]u|password)(?![\p{L}])/iu,
    luhn(digits) {
        let sum = 0;
        for (let i = 0; i < digits.length; i++) {
            let n = Number(digits[digits.length - 1 - i]);
            if (i % 2) { n *= 2; if (n > 9) n -= 9; }
            sum += n;
        }
        return sum % 10 === 0;
    },
    // Tên giải là số tiền ("50k", "50.000đ", "1,5 triệu", "1tr5") thì trả số đồng, còn lại là lời chúc: 0.
    amount(name) {
        const text = String(name || '').normalize('NFC').toLowerCase().trim();
        // "1tr5" là một triệu rưỡi, "1tr250" là một triệu hai trăm năm mươi nghìn. Hai chữ số thì không rõ ý, bỏ qua.
        const gop = text.match(/^([0-9]+)\s*(?:tr|triệu|củ)\s*([0-9]|[0-9]{3})$/);
        if (gop) return Number(gop[1]) * 1e6 + Number(gop[2]) * (gop[2].length === 1 ? 1e5 : 1e3);
        const m = text.match(/^([0-9][0-9., ]*)\s*(k|nghìn|ngàn|tr|triệu|củ|đ|d|vnd|vnđ|đồng|₫)?$/);
        if (!m) return 0;
        const unit = /^(?:tr|triệu|củ)$/.test(m[2]) ? 1e6 : /^(?:k|nghìn|ngàn)$/.test(m[2]) ? 1e3 : 1;
        const digits = m[1].replace(/\s/g, '');
        // "200.000", "1.000k" là dấu ngăn hàng nghìn; "1,5 triệu", "1,250tr", "2.5k" là số lẻ.
        const nhom = unit === 1 || (unit === 1e3 ? /^\d{1,3}(?:[.,]\d{3})+$/ : /^\d{1,3}(?:\.\d{3})+$/).test(digits);
        const value = Math.round(Number(nhom ? digits.replace(/[.,]/g, '') : digits.replace(',', '.')) * unit);
        return Number.isFinite(value) ? value : 0;
    },
    check({ bankName = '', bankAccount = '', bankHolder = '', hasQR = false }) {
        const details = { bankName, bankAccount, bankHolder };
        for (const key of Object.keys(details)) details[key] = details[key].normalize('NFC').trim();
        if (Object.values(details).some(text => this.SECRET.test(text))) {
            return { error: 'Đừng nhập mã OTP, mật khẩu hay CVV. Nhận tiền không bao giờ cần những thứ này.' };
        }
        details.bankAccount = details.bankAccount.replace(/[\s.-]/g, '');
        if (this.CARD.test(details.bankAccount) && this.luhn(details.bankAccount)) {
            return { error: 'Đây giống số in trên thẻ. Hãy dùng số tài khoản, đừng gửi số thẻ cho ai.' };
        }
        if (!hasQR && !Object.values(details).every(Boolean)) {
            return { error: 'Điền đủ 3 thông tin, hoặc thêm ảnh QR nhận tiền.' };
        }
        if (details.bankAccount && !/^[A-Za-z0-9]{4,24}$/.test(details.bankAccount)) {
            return { error: 'Số tài khoản chỉ gồm chữ và số, từ 4 đến 24 ký tự.' };
        }
        return details;
    },
    // Bank codes (BIN) of Napas for the names offered in the form. Checked against four public VietQR lists.
    BANKS: {
        vietcombank: '970436', vcb: '970436', vietinbank: '970415', bidv: '970418', agribank: '970405',
        techcombank: '970407', tcb: '970407', mbbank: '970422', mb: '970422', acb: '970416', vpbank: '970432',
        tpbank: '970423', sacombank: '970403', hdbank: '970437', vib: '970441', shb: '970443', ocb: '970448',
        msb: '970426', seabank: '970440', eximbank: '970431', lpbank: '970449', lienvietpostbank: '970449',
        namabank: '970428', bacabank: '970409', pvcombank: '970412', abbank: '970425', vietabank: '970427',
        bvbank: '970454', vietcapitalbank: '970454', kienlongbank: '970452', saigonbank: '970400', scb: '970429',
        ncb: '970419', baovietbank: '970438', vietbank: '970433', pgbank: '970430', shinhanbank: '970424',
        cakebyvpbank: '546034', cake: '546034', timo: '963388'
    },
    bin(bankName) {
        const key = String(bankName || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            .replace(/đ/g, 'd').replace(/[^a-z0-9]/g, '').replace(/^nganhang(?:tmcp)?/, '');
        return Object.hasOwn(this.BANKS, key) ? this.BANKS[key] : null;
    },
    crc16(text) {
        let crc = 0xffff;
        for (let i = 0; i < text.length; i++) {
            crc ^= text.charCodeAt(i) << 8;
            for (let bit = 0; bit < 8; bit++) crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
    },
    // The text inside a VietQR code, built here so that no account number goes to a QR service.
    // Null when the bank is unknown or the account does not fit: never guess where money goes.
    vietqr({ bankName, bankAccount, amount, note = '' }) {
        const bin = this.bin(bankName), account = String(bankAccount || '').toUpperCase();
        if (!bin || !/^[A-Z0-9]{4,19}$/.test(account) || !Number.isSafeInteger(amount) || amount < 1) return null;
        const field = (id, value) => id + String(value.length).padStart(2, '0') + value;
        const words = String(note).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
            .replace(/[^A-Za-z0-9 ]/g, '').trim().slice(0, 25);
        const text = field('00', '01') + field('01', '12')
            + field('38', field('00', 'A000000727') + field('01', field('00', bin) + field('01', account)) + field('02', 'QRIBFTTA'))
            + field('53', '704') + field('54', String(amount)) + field('58', 'VN') + (words ? field('62', field('08', words)) : '') + '6304';
        return text + this.crc16(text);
    },
    mask(account) {
        const text = String(account || '');
        return text.length > 4 ? '•••• ' + text.slice(-4) : '•'.repeat(text.length);
    }
};
