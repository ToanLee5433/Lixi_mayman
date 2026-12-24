# Lì Xì May Mắn - Walkthrough

## 🌐 Live: [https://lixi-may-man.web.app](https://lixi-may-man.web.app)

---

## Phase 3: Firebase Authentication

### Tính năng mới

**🔑 Đăng nhập / Đăng ký**
- Tab **Đăng nhập**: Email + Mật khẩu
- Tab **Đăng ký**: Tên hiển thị + Email + Mật khẩu
- **Đăng nhập bằng Google** (1 click)
- Thông báo lỗi tiếng Việt (sai mật khẩu, email đã dùng, v.v.)

**👤 User Profile Bar** (trang chủ)
- Hiện avatar (ảnh Google hoặc chữ cái đầu), tên, email
- Nút đăng xuất

**📜 Lịch sử gắn với tài khoản**
- Lịch sử phòng đã tạo/tham gia lưu trên Firebase DB dưới `users/{uid}/history`
- Đổi máy/trình duyệt vẫn giữ lịch sử

**🔒 Database Rules bảo mật**
- Rooms: chỉ chủ phòng được sửa. Lượt chơi gắn với tài khoản và do database rules kiểm tra
- Chạy `npm test` để kiểm tra rules và lượt chơi trên Firebase emulator (cần Java)
- Thông tin ngân hàng: chỉ chủ phòng đọc được, người chơi chỉ gửi và xem lại được của chính mình
- User history: chỉ chính chủ mới truy cập được

### Files đã cập nhật

| File | Thay đổi |
|------|----------|
| [index.html](file:///d:/LiXiMayMan/index.html) | Auth screen, Firebase Auth SDK, user bar |
| [style.css](file:///d:/LiXiMayMan/style.css) | Auth UI: Google btn, divider, user bar, spinner |
| [app.js](file:///d:/LiXiMayMan/app.js) | v3: Auth flow, user history in DB, error msgs |
| [database.rules.json](file:///d:/LiXiMayMan/database.rules.json) | Auth-secured rules |

### Cấu trúc Firebase DB

```
rooms/{roomCode}/            chỉ chủ phòng ghi
  code, name, mode, prizes, maxTurns, isOpen, expiresAt, ownerId
  poolFrom, deckTo           danh sách giải áp dụng từ ô nào, đã bốc sẵn tới ô nào
games/{roomCode}/
  players/{uid}/             name, joinedAt (tên không đổi được sau khi vào phòng)
  turns/{uid}/{lượt}         số thứ tự ô đã dùng
  plays/{ô}/                 uid, playerName, time, prizeName, value (không sửa được)
draws/{roomCode}/{ô}/        giải bốc sẵn, người chơi chỉ đọc được ô mình đã dùng
bankInfos/{roomCode}/{uid}/  uid, playerName, bankName, bankAccount, bankHolder, qrImage, time
users/
  {uid}/
    history/
      created: [{code, name, time}]
      joined: [{code, name, playerName, time}]
```
## Phase 4: Final Polish & GitHub (Complete)

### ✨ Tính năng Đã Hoàn Thiện
1. **Chia Đều Giải Thưởng**: Nút "Chia đều" tự động chia % cho tất cả giải (VD: 8 giải → mỗi giải 12.5%).
2. **Tiếng Việt Có Dấu**: Đã sửa toàn bộ giao diện và thông báo lỗi sang tiếng Việt chuẩn.
3. **Lịch Sử Nâng Cao**:
   - Hiện đầy đủ ngày giờ (dd/MM/yyyy HH:mm).
   - Xem chi tiết giải thưởng đã trúng trong các phòng đã tham gia.
4. **Sửa Lỗi Giao Diện**:
   - Nút đăng ký/Google bấm được bình thường.
   - Toast thông báo hiện góc trên phải, tự tắt sau 5s.
5. **Khắc Phục Lỗi Mất Lịch Sử**:
   - Sửa lỗi mất thông tin người chơi khi reload trang (F5).
   - Tự động tạo lại dữ liệu lịch sử nếu bị sót.

### 💾 Tính năng Lưu Trữ Nâng Cao (Mới)
Lịch sử giải thưởng hiện đã được lưu trực tiếp vào tài khoản người chơi.
*   **Lợi ích**: Ngay cả khi chủ phòng xoá phòng, bạn vẫn xem lại được mình đã trúng giải gì và vào lúc nào.
*   **Lưu ý**: Lịch sử này chỉ áp dụng cho các lượt chơi MỚI (sau khi cập nhật). Các lượt chơi cũ nếu phòng đã bị xoá sẽ không hiện lại được.

### 📦 Source Code
Đã đẩy toàn bộ mã nguồn lên GitHub:
[https://github.com/ToanLee5433/Lixi_mayman](https://github.com/ToanLee5433/Lixi_mayman)

### ✅ Trạng thái Kiểm Tra
- **Deploy**: Thành công (Firebase Hosting).
- **Git**: Đã tạo repo, commit full source (bao gồm file nhạc), push lên branch `main`.
- **Validation**: Không còn lỗi tiếng Việt, logic chia đều hoạt động chính xác với số thập phân.
