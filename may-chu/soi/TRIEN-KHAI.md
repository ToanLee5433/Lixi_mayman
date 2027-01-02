# Đưa Sói Về Ăn Tết lên web

Chỉ làm khi người dùng đã chơi thử và ưng. Nhánh `claude/ma-soi` đã gộp `origin/main` ở `45551f5` (2/1/2027).

Ngày 1/1 người dùng chơi bản đầu và chưa ưng (cân bằng kém, ít vai, vào là chơi luôn). Bản 24 vai có màn chọn vai được làm sau đó; chờ người dùng chơi thử lại. Máy chủ làng phải được đưa lên cùng bản `soi-core.js` mới, vì lệnh `khai` và các vai mới chạy ở máy chủ.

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
3. **Luật cơ sở dữ liệu và máy chủ AI, cũng trước web.** Luật phải lên trước vì nếu web gửi tên ô `tro-soi` mà luật chưa biết thì cả lượt đếm đó bị từ chối. Máy chủ AI thêm trò Sói cho Dê Lộc.
   ```
   firebase deploy --only database --project lixi-may-man
   npx wrangler deploy -c may-chu/wrangler.toml
   ```
4. **Kho hình.** Đẩy lên main thì việc "Kho hình" trên GitHub tự chạy vì có `art/3d/soi-bia.webp` mới. Đợi nó xong rồi mới đóng gói. Hình trong `art/2d/soi/` và tiếng `art/giong/soi.mp3` đi thẳng từ Firebase Hosting, không qua kho.
5. **Web.**
   ```
   node tools/prepare-hosting.cjs --kho
   firebase deploy --only hosting --project lixi-may-man
   ```
   Nếu thư mục `.firebase/spark-public` còn tệp của bản đóng gói cũ, lệnh đầu sẽ dừng: xoá thư mục đó rồi chạy lại. CSP trong `firebase.json` đã cho phép địa chỉ máy chủ làng (cả `https` và `wss`).
6. **Soát trên bản thật.** Mở trang, vào Sói, "Chơi tập với bà con máy" và nghe ông từ đọc. Hỏi Dê Lộc "ma sói chơi sao" và "ai là sói" (Dê phải từ chối đoán). Rồi mở một làng trên hai điện thoại thật: vào bằng link, bắt đầu cần đủ 5 người.

## Tải riêng khi mở trò

Trang chủ chỉ nạp `soi-vao.js`. Tệp đó tải `soi.css` và tám tệp `soi*.js` khi có người mở trò hay cầm link mời. Sửa tệp nào thì tăng số `?v=` trong `soi-vao.js`, không phải trong `index.html` (riêng `soi-vao.js` thì ở `index.html`).

## Tiếng

`art/giong/soi.mp3` và `soi-giong-moc.js` là một cặp (đang là `?v=3`), đã nằm trong nhánh, không phải thu lại. Câu của ông từ và câu Dê cho bản 24 vai đã thu và gộp từ `claude/giong-ma-soi` (`3e99f46`). Nếu thu lại thì đẩy lên nhánh đó cho GitHub thu, và tăng số `?v=` của cả hai.

Sau khi gộp giọng chưa chạy lại `tests/giong.cjs` và chưa nghe thử trong trình duyệt.

## Quay lại bản cũ

Quay lại bản Hosting trước đó. Máy chủ làng, luật mới và máy chủ AI để nguyên cũng không sao.

## Đã thử

Sau khi gộp: `tests/soi-core.cjs`, `local-tools`, `an-core`, `chay-core`, `hoi-logic`, `chu` qua; `tests/soi-may-chu.cjs` với `wrangler dev` qua; `tools/prepare-hosting.cjs` đóng gói được 681 tệp; một ván chơi tập trọn vẹn và ô trò trên trang chủ không lỗi.

Sau khi nối Dê Lộc và bộ đếm: `troly`, `dem`, `soi-core`, `ai-may`, `am`, `local-tools` qua; hỏi Dê trong trình duyệt ba câu (hỏi vai, hỏi luật, mở trò) đúng như mong. Chưa thử câu trả lời của AI thật và chưa thử luật đếm trên máy giả lập.

Đợt hoàn thiện sau đó: chơi trọn ván ở 390×844 và 360×640 không lỗi; sửa máy quay kẹt sau khi phân xử, thẻ vai thiếu ở màn hết ván, thêm bong bóng lời nói; các bài nhẹ và đóng gói 681 tệp vẫn qua. Độ mượt đo bằng Chrome làm chậm ×4 và ×6 trên máy đang bận nên số dao động; ban đêm và lúc bàn phần lớn khung dưới 36 ms.

Chưa chạy `npm test` đầy đủ, `test:lui`, `test:rooms`.

Bản 24 vai (2/1), sau khi gộp `45551f5`: `soi-core`, `local-tools`, `troly`, `am`, `hoi-logic`, `an-core`, `chay-core`, `ai-may`, `chu` qua; `giong` đỏ vì ba câu Dê nói ở trên; `dem` không chạy được khi chưa đặt `CHROMIUM_PATH`. Máy chủ phòng `tests/soi-may-chu.cjs` và chơi trọn ván ở 390×844, 360×640 qua trước khi gộp.

## Chưa làm

- Chưa đo và nghe trên điện thoại thật.
- Số cân bằng đo bằng người máy chơi với người máy, chưa có ván người thật nào kiểm lại.
