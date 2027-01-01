# Đưa Sói Về Ăn Tết lên web

Chỉ làm khi người dùng đã chơi thử và ưng. Nhánh `claude/ma-soi` đã gộp `origin/main` ở `4a340dc` (bản đang chạy lúc 13 giờ 24 ngày 1/1/2027).

## Thứ tự

1. **Gộp vào main.** Nếu main đã đi tiếp thì gộp lại; các tệp hay vướng là `index.html`, `cho.js`, `package.json`, `tools/prepare-hosting.cjs`. Hai tệp sau trên main có chỗ xuống dòng chỉ bằng CR, nên lấy bản của main rồi chèn lại phần của Sói: một lệnh `node tests/soi-core.cjs` trong `npm test`, và hai dòng tệp Sói trong danh sách đóng gói.
2. **Máy chủ làng (Cloudflare), trước web.**
   ```
   npx wrangler deploy -c may-chu/soi/wrangler.toml
   ```
   Lần đầu sẽ tạo Worker `lixi-masoi`, lớp Durable Object `Lang` (di trú `v1`) và bộ giới hạn nhịp `2028`. Gói miễn phí, không cần khoá hay biến bí mật.
   Soát: địa chỉ sau phải trả `{"co":false}`.
   ```
   curl -H "Origin: https://lixi-may-man.web.app" https://lixi-masoi.lixi-may-man.workers.dev/co/ABCDEF
   ```
3. **Kho hình.** Đẩy lên main thì việc "Kho hình" trên GitHub tự chạy vì có `art/3d/soi-bia.webp` mới. Đợi nó xong rồi mới đóng gói. Hình trong `art/2d/soi/` và tiếng `art/giong/soi.mp3` đi thẳng từ Firebase Hosting, không qua kho.
4. **Web.**
   ```
   node tools/prepare-hosting.cjs --kho
   firebase deploy --only hosting --project lixi-may-man
   ```
   Nếu thư mục `.firebase/spark-public` còn tệp của bản đóng gói cũ, lệnh đầu sẽ dừng: xoá thư mục đó rồi chạy lại. CSP trong `firebase.json` đã cho phép địa chỉ máy chủ làng (cả `https` và `wss`). Không cần đổi luật cơ sở dữ liệu.
5. **Soát trên bản thật.** Mở trang, vào Sói, "Chơi tập với bà con máy" và nghe ông từ đọc. Rồi mở một làng trên hai điện thoại thật: vào bằng link, bắt đầu cần đủ 5 người.

## Tiếng

`art/giong/soi.mp3` và `soi-giong-moc.js` là một cặp (đang là `?v=2`), đã nằm trong nhánh, không phải thu lại. Nếu thu lại thì đẩy lên `claude/giong-ma-soi` cho GitHub thu, và tăng số `?v=` của cả hai.

## Quay lại bản cũ

Quay lại bản Hosting trước đó. Máy chủ làng để nguyên cũng không sao, không trang nào gọi tới.

## Đã thử trên bản gộp này

`tests/soi-core.cjs`, `local-tools`, `an-core`, `chay-core`, `hoi-logic`, `chu`: qua. `tests/soi-may-chu.cjs` với `wrangler dev`: qua. `tools/prepare-hosting.cjs`: đóng gói được 681 tệp. Một ván chơi tập trọn vẹn và ô trò trên trang chủ: không lỗi. Chưa chạy `npm test` đầy đủ, `test:lui`, `test:rooms`.

## Chưa làm

- Dê Lộc (`troly-lenh.js`) chưa biết trò này nên chưa mở giùm được.
- Số liệu lượt mở trò (`dem.js`, `so-lieu.js`, `database.rules.json`) chưa tính Sói; thêm vào thì phải triển khai cả luật cơ sở dữ liệu.
- Chưa đo và nghe trên điện thoại thật.
