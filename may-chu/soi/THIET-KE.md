# Sói Về Ăn Tết

Ma Sói bản Tết, 5 đến 16 người, mỗi người một điện thoại. Mã trò `soi`, link `?hoi=soi&ban=XXXXXX`.

## Tệp

| Tệp | Việc |
| --- | --- |
| `soi-core.js` | Luật và quản trò, thuần tính toán. Máy chủ và làng tập dùng chung. |
| `may-chu/soi/worker.mjs` | Cloudflare Worker + Durable Object: giữ vai kín, đồng hồ, chuyển tin gọi thoại. |
| `soi-ban.js` | Chỗ nối WebSocket và làng tập với bà con máy. |
| `soi.js`, `soi.css` | Sảnh, phòng chờ, màn chơi. |
| `hd-soi.js` | Cách chơi bằng hình. |
| `soi-san.js` | Sân khấu canvas: vòng người, máy quay, và các cảnh diễn (rời làng, sói, pháo, mõ, tơ hồng). |
| `soi-am.js` | Trống, mõ, gà, sói hú, nhạc nền tự tổng hợp và phát giọng ông từ. |
| `tools/art2d/soi*.mjs` | Vẽ mặt, thẻ vai, cảnh (`art/2d/soi/*.webp`). |
| `tools/giong/soi.py`, `soi-loi.json` | Dựng giọng ông từ (`art/giong/soi.mp3`, `soi-giong-moc.js`). Giọng Piper vi_VN vais1000, CC BY 4.0. |

## Đưa lên

1. Máy chủ trước: `npx wrangler deploy -c may-chu/soi/wrangler.toml` (Workers Free, Durable Object SQLite).
2. Rồi mới tới web. `firebase.json` đã thêm địa chỉ máy chủ vào CSP `connect-src`.

## Vai

| Vai | Phe | Việc |
| --- | --- | --- |
| Bà Con | làng | không có phép |
| Sói | sói | cả bầy chọn một người mỗi đêm |
| Sói Đội Nón | sói | Thầy Bói soi thấy như bà con |
| Thầy Bói | làng | soi một người mỗi đêm |
| Chú Dựng Nêu | làng | giữ một nhà, không hai đêm liền một nhà |
| Bà Lang | làng | một lần cứu, một lần thuốc ngủ |
| Anh Đốt Pháo | làng | rời làng thì kéo theo một người |
| Bà Mối | làng | đêm đầu se duyên hai người |
| Cụ Thượng Thọ | làng | chịu được lần cắn đầu |
| Trưởng Thôn | làng | gõ mõ lộ thẻ, phiếu tính đôi |
| Thằng Bờm | riêng | bị bỏ phiếu đuổi thì thắng riêng, ván đi tiếp |

## Quản trò không để lộ gì

Đây là phần người dùng nhấn mạnh nhất. Sửa trò thì giữ đủ các điều này.

- Vai và chuyện đêm chỉ nằm ở máy chủ. Mỗi máy nhận đúng phần của người đó.
- Đêm dài cố định, không kết thúc sớm dù ai bấm xong.
- Cảnh rời làng, bóng sói, tiếng và rung trên sân khấu giống nhau ở mọi máy. Vì sao một người rời làng chỉ lộ khi tàn cuộc (`ra.cach` không gửi trước đó), buổi sáng đọc tên theo thứ tự ghế.
- Chặng của Bà Lang luôn có nếu bộ vai có Bà Lang, kể cả khi Bà Lang đã rời làng.
- Ai còn sống cũng chạm một người mỗi đêm. Màn đêm ở mọi máy giống hệt nhau: cùng tiêu đề, cùng các ô, cùng ba câu thì thầm, cùng một dấu ✓.
- Chạm để làm gì, bầy sói là ai, sói đang nhắm ai: chỉ hiện khi giữ nút xem thẻ.
- Sân đình chỉ vẽ thẻ đã lật cho cả làng, không vẽ thẻ của chính mình hay của bầy.
- Đêm thì chuyện làng im trên mọi máy còn sống. Lời bầy sói chỉ nằm trong thẻ kín, cả ban ngày.
- Máy rung và tiếng quản trò như nhau ở mọi máy. Lời đọc không có tên người.
- Sáng ra ai cũng có đúng một lá thư đêm.
- Máy chủ chỉ gửi khi phần người đó thấy có đổi, nên không ai đoán được nhịp bấm của người khác.
- Đang chờ đúng một người (phân trần, đốt pháo) mà họ đã rớt thì chỉ chừa 8 giây; ai còn nối cũng làm xong việc ban ngày thì không đợi người rớt. Đêm giữ nguyên giờ.

## Rời làng vẫn vui

Người bị loại thành Táo: tám chuyện riêng, một lá phiếu sớ, đoán sói lãnh giải, gói bánh chung, viết sớ để lại nếu bị sói tha, hoặc mở thiên nhãn (đổi bằng lá phiếu).

## Thử

- `node tests/soi-core.cjs`: luật, ván ngẫu nhiên, kiểm tra không lộ vai.
- `npx wrangler dev -c may-chu/soi/wrangler.toml --var CHO_THU:1` rồi `CONG_SOI=8787 node tests/soi-may-chu.cjs`: ván thật qua máy chủ thử.
- Trên localhost, web nối máy chủ thử ở cổng 8787, hoặc địa chỉ đặt trong `localStorage['lixi-soi-may']`.
