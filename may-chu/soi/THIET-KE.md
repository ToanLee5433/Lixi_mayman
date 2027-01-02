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
| `soi-lap.js`, `soi-may.js`, `soi-tho.js` | Màn thiết lập làng, người máy, và luồng đo cán cân. |
| `soi-san.js` | Sân khấu canvas: vòng người, máy quay, và các cảnh diễn (rời làng, sói, pháo, mõ, tơ hồng). |
| `soi-am.js` | Trống, mõ, gà, sói hú, nhạc nền tự tổng hợp và phát giọng ông từ. |
| `tools/art2d/soi*.mjs` | Vẽ mặt, thẻ vai, cảnh (`art/2d/soi/*.webp`). |
| `tools/giong/soi.py`, `soi-loi.json` | Dựng giọng ông từ (`art/giong/soi.mp3`, `soi-giong-moc.js`). Giọng Piper vi_VN vais1000, CC BY 4.0. |

## Đưa lên

1. Máy chủ trước: `npx wrangler deploy -c may-chu/soi/wrangler.toml` (Workers Free, Durable Object SQLite).
2. Rồi mới tới web. `firebase.json` đã thêm địa chỉ máy chủ vào CSP `connect-src`.

## Vai

24 vai, chữ và luật lấy theo `VAI` trong `soi-core.js`.

| Phe | Vai và việc |
| --- | --- |
| Làng | Bà Con (không có phép) · Thầy Bói (soi một người) · Chú Dựng Nêu (giữ một nhà, không hai đêm liền) · Bà Lang (một lần cứu, một lần thuốc ngủ) · Anh Đốt Pháo (rời làng thì kéo theo một người) · Bà Mối (đêm đầu se duyên) · Cụ Thượng Thọ (chịu lần cắn đầu) · Trưởng Thôn (gõ mõ, phiếu tính đôi) · Cô Hàng Mứt (hai người cùng hay khác phe) · Bác Hàng Xóm (đếm sói ngồi sát) · Bác Canh Bánh (biết ai ghé một nhà) · Thím Nấu Rượu (làm một người mất lượt) · Anh Tuần Đinh (một gậy, từ đêm hai) |
| Sói | Sói · Sói Đội Nón (soi ra như bà con) · Sói Mạch Nha (dán miệng một người hôm sau) · Sói Tráo Bao (làm bà con soi ra sói) · Sói Con (rời làng thì đêm sau bầy tha hai) · Sói Tai Thính (biết đúng vai một người) |
| Thứ ba | Thằng Bờm (bị đuổi thì thắng riêng) · Chủ Nợ Cuối Năm (đuổi trúng con nợ thì thắng riêng) · Khách Ở Đậu (còn trong làng lúc tàn cuộc thì thắng; làng từ 11 người thì đỡ được một đòn đêm) · Hồ Ly Tinh (cứ ba đêm tha một người, làng từ 9 người; Thầy Bói soi trúng thì mất mạng) · Ông Địa (mỗi đêm rủ một người; đội từng rủ được ít nhất nửa làng và ai còn lại cũng ở trong đội thì thắng) |

Ban ngày ai cũng được "Nhận vai" (nói thật hoặc xạo), lời khai và lá phiếu ghi vào Sổ làng.

## Cân bộ vai

- `soi-may.js` là người máy suy luận: chỉ đọc `C.xem` của chính nó, dùng cho làng tập và để đo.
- `tools/can-bang-soi.cjs` cân 36 bộ chọn sẵn (5 đến 16 người, ba chế độ) rồi `--ghi` chép vào `BO` và `BO_SO` trong `soi-core.js`. Số đo từng bộ nằm ở `tools/can-bang-soi.json` (1000 ván mỗi bộ). Đổi luật hay đổi người máy thì đo lại.
- Chuẩn cho bộ chọn sẵn: tỉ lệ Làng thắng và Sói thắng chênh nhau không quá 6 điểm, không cho phe nào nhỉnh sẵn. Thước trên màn thiết lập ghi "Cân" khi chênh tới 6, "Hơi lệch" tới 16, quá nữa là "Lệch".
- Màn thiết lập (`soi-lap.js`) hiện số đo sẵn cho bộ chọn sẵn, bộ tự chọn thì đo ngay trên máy (`soi-tho.js`).
- Giới hạn: đây là số người máy chơi với người máy. Người thật phối hợp, nói dối và nghe giọng khác hẳn, nên chỉ nên đọc là gợi ý và chỉnh lại sau khi có người chơi thật.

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
- Riêng làng tập (một người thật chơi với máy) thì không có gì để lộ: màn đêm nói thẳng việc của vai, bỏ hàng câu thì thầm che, và đêm sang sớm vài giây sau khi mình chọn xong (`rutDem` trong `soi-ban.js`).

## Rời làng vẫn vui

Người bị loại thành Táo: tám chuyện riêng, một lá phiếu sớ, đoán sói lãnh giải, gói bánh chung, viết sớ để lại nếu bị sói tha, hoặc mở thiên nhãn (đổi bằng lá phiếu).

## Thử

- `node tests/soi-core.cjs`: luật, ván ngẫu nhiên, kiểm tra không lộ vai.
- `npx wrangler dev -c may-chu/soi/wrangler.toml --var CHO_THU:1` rồi `CONG_SOI=8787 node tests/soi-may-chu.cjs`: ván thật qua máy chủ thử.
- Trên localhost, web nối máy chủ thử ở cổng 8787, hoặc địa chỉ đặt trong `localStorage['lixi-soi-may']`.
