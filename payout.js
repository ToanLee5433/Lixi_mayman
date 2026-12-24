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
    mask(account) {
        const text = String(account || '');
        return text.length > 4 ? '•••• ' + text.slice(-4) : '•'.repeat(text.length);
    }
};
