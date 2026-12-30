// Xoá tài khoản theo yêu cầu của người dùng: số tài khoản ngân hàng đã gửi, lịch sử, rồi tới tài khoản.
(() => {
    const button = document.getElementById('xoa-tai-khoan'), note = document.getElementById('xoa-ghi-chu');
    const say = text => { note.textContent = text; };
    const MOI = 4 * 60000; // Firebase chỉ cho xoá khi vừa đăng nhập, quá khoảng 5 phút là từ chối

    // Gỡ thông tin ngân hàng ở mọi phòng từng chơi. Phòng đã xoá hoặc chưa từng gửi thì bỏ qua.
    async function goNganHang(uid, rooms) {
        const codes = [...new Set(rooms.map(room => String(room.code)))];
        if (codes.some(code => Fair.matches(code))) await window.loadFairDb();
        const lost = await Promise.all(codes.map(code => Fair.online(Fair.matches(code)
            ? Fair.payout(code, uid).delete() : Storage.bankInfoRef(code).child(uid).remove())
            .then(() => false, error => !/permission[-_]denied/i.test(error.code || error.message))));
        if (lost.some(Boolean)) throw new Error('mang');
    }

    async function xoa() {
        say('');
        button.disabled = true;
        try {
            await RoomService.connect();
            const user = auth.currentUser;
            if (!user) return say('Máy này chưa đăng nhập nên không có tài khoản nào để xoá.');
            const google = user.providerData.some(item => item.providerId === 'google.com');
            const fresh = Date.now() - Date.parse(user.metadata.lastSignInTime) < MOI;
            if (!user.isAnonymous && !google && !fresh) {
                return say('Để chắc đúng là bạn: đăng xuất, đăng nhập lại, rồi quay lại đây bấm xoá trong vài phút.');
            }
            const conLai = ' Tên và kết quả bạn đã chơi vẫn còn trong các phòng đó.'; // nhắc trước khi bấm, không chỉ ghi ở đầu trang
            if (!await App.ask((user.isAnonymous ? 'Xoá tài khoản khách trên máy này? Bạn sẽ không xem lại được các phòng đã chơi.'
                : 'Xoá hẳn tài khoản ' + (user.email || '') + '? Bạn sẽ không quản lý được các phòng đã tạo, và không lấy lại được.') + conLai, 'Xoá hẳn')) return;
            if (google && !fresh) await user.reauthenticateWithPopup(new firebase.auth.GoogleAuthProvider());
            say('Đang xoá…');
            await Storage._history; // đợi lần ghi dở dang, khỏi ghi lại sau khi đã xoá
            const history = await Storage.readHistory(user.uid);
            await goNganHang(user.uid, history.joined);
            await RoomService.rest('users/' + user.uid + '/history', 'DELETE');
            App.currentRoom = null; App.currentPlayer = null; State.clear();
            tabState.removeItem('lixi-recent-' + user.uid);
            preferences.removeItem('lixi-last-name'); preferences.removeItem('lixi-gui-ten');
            await user.delete();
            Tet.close();
            App.showScreen('screen-home');
            App.showToast('Đã xoá tài khoản và lịch sử của bạn.', 'success');
            say('');
        } catch (error) {
            if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') return say('');
            say(error.code === 'auth/requires-recent-login'
                ? 'Đăng xuất, đăng nhập lại rồi bấm xoá lần nữa nhé.' : 'Chưa xoá xong. Kiểm tra mạng rồi bấm lại.');
        } finally { button.disabled = false; }
    }
    button.addEventListener('click', xoa);
})();
