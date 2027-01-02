# Lì Xì May Mắn · Tết Đinh Mùi 2027

[Sảnh Tết](https://lixi-may-man.web.app) có vòng quay, bốc bao lì xì và thẻ cào. Khách có thể gieo quẻ mỗi ngày theo giờ Việt Nam, làm thiệp PNG hoặc chơi thử thách 30 giây. Chọn **Chơi thử** để trải nghiệm cả ba trò không cần tài khoản, không phát tiền và không ghi lịch sử.

**Trợ lý Tết AI** nhận câu gợi ý tiếng Việt, kể cả không dấu, để chọn lời chúc, câu đối 5 hoặc 7 chữ, lời mời và thử thách. Thử nhập “chuc ong ba manh khoe” hoặc “cau doi 7 chu tai loc”. Bấm **Chỉnh lời** để thêm lời nhắn riêng, **Bản trước** để quay lại tối đa 5 bản theo từng loại nội dung trong tab. Bấm **Đưa vào thiệp** để ghi tên rồi lưu ảnh hoặc lưu gợi ý yêu thích trên máy.

Mô hình nhẹ trong `ai.js` phân loại ý định, đối tượng, chủ đề và giọng văn bằng TF-IDF và láng giềng gần nhất có trọng số. Khi bấm **AI gợi ý**, trợ lý ưu tiên nội dung đã biên tập phù hợp trong **Bộ sưu tập Tết**. Nếu hết mẫu, không tải được bộ sưu tập hoặc cần xưng hô riêng như “mẹ” thay vì “bố mẹ”, trợ lý phối lời mới và hiện **Gợi ý trên máy**. Sau khi tải trang, trợ lý dùng được cả khi mất mạng. Mô hình có thể hiểu nhầm ý, hãy kiểm tra nội dung trước khi chia sẻ.

## Hẹn giờ mở phòng

Lúc tạo phòng, chọn **Hẹn giờ** để làm phòng trước (tối đa 59 ngày). Người chơi vào phòng sớm được và thấy đồng hồ đếm ngược, đúng giờ màn chơi tự mở. `firestore.rules` chặn mọi lượt rút trước `openAt`; chủ phòng chỉ mở sớm được, không lùi giờ. Thời hạn phòng tính từ giờ mở. Mã ở `hen-gio.js`, thử bằng `tests/hen-gio-emulator.cjs`. Khi đưa lên trang thật phải deploy cả Hosting lẫn rules Firestore.

## Bao giật

Chủ bao nhập tổng lộc và số phần (2 tới 20), gửi một link `#giat=…` vào nhóm, ai bấm trước giật trước mỗi người một phần ngẫu nhiên; khách không cần tài khoản. Số lộc từng phần nằm trong `baoGiat/{id}/parts`, `firestore.rules` chỉ cho người đã xí đúng chỗ đó đọc và không cho ai đổi sau khi gói. Trang không chuyển tiền và không hỏi số tài khoản; chủ bao tự trao rồi đánh dấu. Một người dùng cửa sổ ẩn danh hoặc máy khác vẫn giật thêm được. Mã ở `giat.js`, thử bằng `tests/giat.cjs` và `tests/giat-emulator.cjs`. Khi đưa lên trang thật phải deploy cả Hosting lẫn rules Firestore.

## Cây lời chúc

Chủ cây đặt tên nhà, chọn mai hoặc đào và giờ nở (đúng giao thừa hoặc giờ tự chọn), rồi gửi link `#cay=…`. Mỗi người treo một lời chúc, khách không cần tài khoản; cây nhận tối đa 60 lời. Trước giờ nở chỉ thấy phong bao và tên: `firestore.rules` không cho ai ngoài người viết đọc `cayChuc/{id}/wishes`, kể cả chủ cây. Tới giờ các phong bao nở thành bông, đọc từng lời hoặc chiếu toàn màn hình lên TV. Chủ cây gỡ được phong bao và cho nở sớm, không lùi giờ được. Mã ở `cay.js`, hình cây dựng bằng `tools/art3d/cay.py`, thử bằng `tests/cay.cjs` và `tests/cay-emulator.cjs`. Khi đưa lên trang thật phải deploy cả Hosting lẫn rules Firestore.

## Chuyển động, hiệu ứng và âm thanh

Ba tệp dùng chung cho mọi màn:

- `am.js`: `Sound` phát tiếng, `Nhac` phát nhạc nền. Tiếng là bản thu và nhạc cụ thật, ghép sẵn trong `art/am/`: `cham.mp3` (chạm, giấy, lá bài, xu, khoảng 100 KB, tải lúc máy rảnh), `le.mp3` (pháo, trống, chiêng, vỗ tay, nhạc cụ, heo, dê, khoảng 300 KB, tải khi khách chạm trang). Nhạc nền là ba bản viết riêng (`hoi` thong thả, `dem` đêm giao thừa, `gay` đua tài), mỗi bản kèm một lớp trống nổi lên khi trò căng, chỉ tải khi có người nghe (600 đến 800 KB một bản). Nguồn và giấy phép ở `art/am/NGUON.txt`. Trang lấy các tệp này từ kho hình như hình và phông chữ.
- Muốn đổi tiếng thì sửa `tools/am/tieng.py` (chọn đoạn, lọc, độ to) rồi chạy lại: nó dựng hai gói và ghi bảng vị trí `BANG` vào `am.js`. Muốn đổi nhạc thì sửa nốt trong `tools/am/nhac.py`. Cách cài công cụ ghi ở đầu hai tệp. Đổi tệp thì tăng `?v=` trong `am.js`.
- Giữ tiếng mềm: tránh tiếng đanh trong dải 2 đến 5 kHz, mỗi nước đi bình thường chỉ một tiếng, tiếng to dành cho thắng lớn. Loa điện thoại gần như không phát dưới 250 Hz nên trống cần có tiếng dùi ở tầm giữa.
- `vfx.js`: hạt vẽ bằng WebGL2. Mỗi hạt ghi xuống card đồ hoạ một lần, đường bay do card tính, nên cả nghìn hạt vẫn nhẹ. Máy không có WebGL2 thì vẽ tối đa 200 hạt bằng canvas thường.
- `dong.css`: chuyển động của màn, ô, nút, vòng quay, bao và vé.

Cách gọi:

| Lệnh | Việc |
| --- | --- |
| `Sound.play('win')`, `Sound.play('xu', { pitch, note, vol, pan, delay })` | Phát một câu (`Sound.cues`) hoặc một tiếng lẻ (`Sound.mix`) |
| `Sound.note(bậc, { by: 'tranh', vol })` | Nốt ngũ cung, bậc 2 là chủ âm, cộng 5 là một quãng tám. Combo dài thì gọi bậc cao dần |
| `Sound.out` | Nút âm lượng chung. Tiếng riêng của một trò phải nối vào đây, đừng nối `ctx.destination` |
| `App.gameMusic('hoi' \| 'dem' \| 'gay')`, `App.gameMusic(null)`, `Nhac.level(0..3)` | Nhạc khi vào trò, rời trò, và mức căng |
| `App.nutAm(nútTiếng)` | Biến nút trên đầu trò thành nút tắt tiếng và thêm nút tắt nhạc đứng trước nó |
| `Vfx.burst(x, y, kiểu, { n, power, angle, spread, colour, scale })` | Toạ độ theo cửa sổ, hoặc truyền phần tử: `Vfx.burst(el, 'xu')`. Kiểu nằm trong `Vfx.kinds` |
| `Vfx.celebrate(1..4, chỗ nổ)` | Ăn mừng theo bậc, kèm tiếng |
| `Vfx.ring`, `glow`, `rays`, `rain`, `fly(từ, tới)`, `fireworks(n)`, `shake`, `pop`, `count`, `flash` | Từng hiệu ứng riêng |
| `new KhungHat(canvas, { max, dots })`, `.close()` | Khung trời riêng của một màn, `dots` là số điểm ảnh tối đa. Rời màn phải gọi `close()` |
| `Vfx.volley(khung, n, { over, area, type, loud })` | Loạt pháo hoa trong khung trời đó. `type`: `cuc`, `doi`, `lieu`, `vong`, `no`, `tim`, bỏ trống thì ngẫu nhiên |
| `Vfx.write(khung, '2027', { top, tall, stay })` | Pháo nổ xếp thành chữ, trả về lúc nở (giây) |

Luật giữ cho mượt: chỉ đổi `transform`, `translate`, `rotate`, `scale`, `opacity`; không đặt `filter`, `mask`, `backdrop-filter` lên lớp đang chuyển động. Mọi hiệu ứng tự tắt khi khách bật Chế độ nhẹ hoặc máy đặt giảm chuyển động. Màn chớp sáng cách nhau ít nhất 1,2 giây. Vùng bấm phải đứng yên, chỉ hình bên trong được lắc.

## Lịch bóc Tết và Chơi tiếp

Ô lịch trên trang chủ (hoặc `?hoi=boclich`) mở một tờ lịch bloc. Mỗi ngày bóc một tờ (chạm, bấm nút hoặc nắm góc kéo xuống), được một món trong 28 món đón Tết, xem chuyện nên và kiêng, gửi một lời chúc, thấy việc vui nào hôm nay chưa làm, khoe "Góc Tết" bằng ảnh, hoặc thêm lịch hẹn nhắc mỗi sáng vào máy. Mục tiêu là cho khách lý do quay lại mà không ép: không có chuỗi ngày để mất, lỡ vài hôm thì bóc bù tối đa sáu tờ, không có thông báo đẩy. Sổ chỉ nằm trên máy (`lixi-lich-v1`).

- `lich-core.js`: ngày âm (tính thiên văn múi giờ +7), can chi, giờ hoàng đạo, chữ trên tờ lịch, món và sổ bóc. `node tests/lich.cjs`.
- `lich-boc.js`, `lich-boc.css`: phần nhìn. `tests/lich-trinh-duyet.cjs` (trong `npm run test:lui`).
- "Chơi tiếp" ở đầu ngăn Chơi (`cho.js`) giữ ba trò vừa mở (`lixi-gan-day`).
- Thêm ô đếm `tro-boclich`, nên đưa lên phải kèm `database.rules.json`.

## Hội xuân

Chín sạp chơi ngay, không cần tài khoản: đọc theo nhịp, bầu cua, lô tô, ô ăn quan, đố vui, bày mâm ngũ quả, xin chữ, lịch Tết và pháo hoa. Mọi thứ chạy trên máy người chơi. Điểm hạt dưa chỉ để vui, không đổi ra tiền và không liên quan tới phòng lì xì.

- `hoi-data.js` chứa luật chơi và nội dung, `hoi-art.js` chứa hình vẽ, `hoi.js` và `hoi.css` dựng giao diện. `node tests/hoi-logic.cjs` kiểm tra luật, tờ lô tô và ngày âm lịch.
- Nút có `data-hoi="baucua"` (hoặc `hub`, `nhip`, `loto`, `oanquan`, `dovui`, `nguqua`, `xinchu`, `lich`, `phaohoa`) mở thẳng một sạp. Liên kết `?hoi=loto` cũng vậy, tiện gửi vào nhóm nhà.
- Tháng Chạp năm Bính Ngọ có 29 ngày, giao thừa là đêm thứ Sáu 5/2/2027. Đừng ghi “30 Tết” cho năm nay.

### Xin chữ ông đồ

Chữ viết bằng hai phông thư pháp của Thái Hiếu (đại tự cho chữ lớn, tiểu tự cho thơ và lạc khoản), nằm ở `art/fonts/thai-hieu-*.woff2`. Phông chỉ dùng cho mục đích cá nhân và phải ghi nguồn: đọc `art/fonts/LICENSE-thai-hieu.txt` trước khi đem trang đi thu tiền. `chu-phong.js` nạp phông, xếp chữ và cho mực loang dọc theo nét khi thầy viết; `chu-but.js` là giấy, mực, liễn, triện, tranh và phần tự tay tô (chữ có sẵn viền, người chơi quét mực vào trong, đổi mực giữa chừng được); `xin-chu.js`, `xin-chu.css` là sạp. Không nạp được phông thì `chu-but.js` tự vẽ bằng bộ chữ tay trong `chu-mau.js` và `chu-net.js`. `node tests/chu.cjs` kiểm tra hai phần này.

Trò khác muốn dùng lại (gọi `await ChuBut.nap()` trước nếu cần vẽ ngay bằng phông):

```js
const tay = ChuBut.to(canvas, 'Phúc', { giay: 'dieu', tienDo: (da, tong) => {} }); // canvas đặt sẵn width, height; da là phần trăm đã tô
tay.vietHo();                       // thầy viết nốt
const { diem, ho } = await tay.xong; // điểm 40–100 theo độ gọn tay; ho = có nhờ thầy
tay.ve(ctx, { x, y, w, h });        // chữ người chơi đã tô, vẽ sang canvas khác
tay.huy();                          // bỏ khi rời màn

ChuBut.ve(ctx, 'LỘC', { x, y, w, h }, { muc: 'vang' }); // chữ thầy viết, vẽ ngay
```

Giấy: `dieu`, `hong`, `do`, `xuyen`, `then`. Mực: `den`, `vang`, `son`, `trang`. Âm thanh tự gọi qua `Sound`.

### Gộp quả và Săn Ngũ Phúc

- `gop-core.js`: luật, vật lý và bốn họ hàng do máy chơi, chạy được bằng node. `gop.js`, `gop.css`: màn chơi, Mâm hôm nay (60 quả, cùng thứ tự cho mọi người trong ngày, ba lượt), link thách bạn, Săn Ngũ Phúc. Tiến độ lưu trong trình duyệt.
- `gop-ban.js`: bàn đấu trực tiếp tối đa tám người ở Realtime Database `hoiBan/{mã 6 chữ}`. Ai có mã và đã đăng nhập (kể cả khách) thì đọc được tên, điểm trong bàn; không ai liệt kê được các bàn. Mỗi người chỉ ghi được ghế của mình. Điểm do máy người chơi gửi lên nên có thể bị sửa: chỉ để vui, không gắn với tiền thưởng.
- Mất kết nối thì máy chủ dọn ghế. Người cuối cùng rời bàn sẽ xoá bàn; bàn bỏ quên quá sáu giờ thì mã được dùng lại. Rời bàn sẽ ngắt kết nối Realtime Database, `RoomService.connect()` nối lại khi cần.
- `node tests/gop-core.cjs` kiểm tra luật. `node tests/gop-emulator.cjs` kiểm tra quy tắc `hoiBan` trên Emulator, nằm trong `npm run test:rooms`.
- Khi triển khai, đưa `database.rules.json` lên trước Hosting.

### Mẹ đếm tới ba! (tên cũ Dê chạy Tết)

- `chay-core.js`: luật, con đường sinh từ một con số (cùng số thì mọi máy ra cùng con đường), họ hàng do máy chạy. Chạy được bằng node, `tests/chay-core.cjs` thử 150 con đường đều qua được.
- `chay-canh.js`: cảnh 3D dựng bằng `three.js` (bản rút gọn của three r188, giấy phép MIT). Chỉ tải khi bấm chơi: `three.js` khoảng 140 KB nén, `art/3d/chay.bin` khoảng 1,3 MB, lấy từ kho ảnh trước. Máy yếu tự hạ độ nét.
- Mô hình làm bằng `tools/art3d/chay.py` (Blender): `python chay.py /tmp/chay` để dựng, thêm `--goi art/3d/chay.bin` để đóng gói. Đổi tệp này thì tăng số phiên bản ở `chay.js` và `chay-canh.js`.
- `chay.js`, `chay.css`: màn chơi, Đường hôm nay (ba lượt), đua 1000 m với họ hàng, tủ áo mua bằng hạt dưa. Vấp thì mẹ đếm “một, hai, hai rưỡi” suốt lúc áp sát; vấp rồi mẹ mới ném dép: né được thì mẹ tha luôn, trúng thì mẹ đếm lại (dép không bao giờ làm hết lượt). Đang chạy đúng thì không bị ném. Mỗi lúc mẹ giao một việc (nhảy qua đồ, chui dây phơi, gom xu, lách xe, chạy không vấp; thứ tự đổi theo hạt giống): xong thì +100 điểm và mưa lì xì 7 giây điểm, xu nhân đôi. Chạy tự do thì việc làm dở được giữ sang lượt sau (đường hôm nay và kèo thách không giữ, để công bằng).
- `chay-me.js`: nhân vật Mẹ và chiếc dép, dựng bằng mã lúc vào chơi. `node tools/art3d/me-anh.cjs` chụp lại chân dung `n-me-*.webp` và ảnh bìa từ chính mô hình này.

### Du xuân rước lộc

Chuyến đi đêm giao thừa 3D (`?hoi=duxuan`): súc sắc súc sẻ, đong muối, qua tam quan, dâng nhang, thỉnh chuông, xin chữ, đón lộc, bốc số lấy tờ xăm và xin lửa ở đình, che gió rước lửa về, chia lửa cho nhà tối, xông đất, thắp bàn thờ, chúc Bà. Không có điểm công đức, không bán lễ vật.

Máy không có WebGL 2 thì `Xin xăm nhanh` chạy bản vẽ phẳng (`bocPhang` trong xuan.js), cùng luật và cùng tờ xăm. Mọi nút giữ đi qua `nutGiu`: giữ như thường, hoặc chạm nhanh một cái để nút tự giữ hộ. Người trong làng đứng trùng chỗ được `gianRa` tách ra một bước, chỉ trên máy người xem.

- `xuan-core.js`: bản đồ, tìm đường, luật lửa trước gió, 36 quẻ lục bát tự viết (chỉ Thượng, Trung, Bình; mỗi ngày một quẻ), chuỗi 17 ký tự gói chỗ đứng gửi cho người khác. Thử bằng `node tests/xuan-core.cjs`.
- Bốc số: xóc ống ra thẻ có số, tung keo hỏi lại, tìm đúng ngăn trong tủ ba mươi sáu ngăn rồi trải tờ xăm ra đọc. Ngoài sảnh có nút bốc nhanh không cần đi hết chuyến; link `?hoi=duxuan&so=23&ten=An` là lời đố bạn bè. `xuan-xam.js` giữ lời của 36 tờ (tích truyện, cả năm, bốn mùa, bảy việc, hai câu bình), cùng một số thì ai bốc cũng ra cùng một tờ; `xuan-to.js` trải tờ xăm trên màn hình và vẽ thành hình 1080x1920.
- Cho chuyến đi khỏi trống: hoa mai rải dọc đường, mỗi nhà được thắp có một bạn xách đèn đi theo (`theo` trong `xuan.js`), kỳ ngộ đổi theo số chuyến (`C.kyNgo`), đánh trống cho lân múa lúc giao thừa. Sổ du xuân lưu trên máy người chơi (`nho.so`) và mở ba màu áo cuối (`khoaAo`).
- `xuan-canh.js`: cảnh 3D. Cả làng tối như tranh sơn mài, lửa đi tới đâu thì màu son và vàng hiện tới đó (một ảnh 256x256 ghi chỗ đã soi, cộng tối đa tám ngọn lửa đang cháy). `xuan.js`, `xuan.css`: các chặng và giao diện.
- Mô hình làm bằng `tools/art3d/duxuan.py` (nhân vật) và `tools/art3d/duxuan_canh.py` (làng), cần biến `FONT`: `python duxuan.py /tmp/xuan` để dựng, thêm `--goi art/3d/duxuan.bin` để đóng gói. Chỉ tải khi vào chơi.
- Đi chung tối đa tám người qua `choiBan` (`tro` là `xuan`, ô `p` ở từng ghế), gửi vị trí khoảng ba lần một giây.
- Điều ước lúc dâng nhang không được hỏi và không được lưu. Link truyền lửa chỉ mang tên người gửi và số người đã giữ lửa, sửa được bằng tay nên chỉ để vui.

### Vẽ đoán Tết

- `vedoan-nao.js`: đề, cách so câu đoán (bỏ dấu, chấp nhận tên gọi khác), các pha của bàn, nét vẽ gọn, và mạng nhận 100 loại hình chạy ngay trên máy người chơi. Trọng số ở `art/ve/nao.bin` (0,14 MB), chỉ tải khi vào vẽ. `tests/vedoan.cjs` chấm mạng trên 200 tranh mẫu.
- Mạng học từ bộ [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) của Google, giấy phép CC BY 4.0. Phải giữ dòng ghi nguồn ở cuối sạp.
- Ở bàn chung, chủ bàn chọn giờ vẽ mỗi lượt: Nhanh 90 giây, Thoải mái 2 phút rưỡi (mặc định), Thong thả 3 phút rưỡi, ghi ở `van.t`. Đề mặc định chỉ là một đồ vật, con vật hay món ăn; đề tả việc làm, cảnh, cả câu chỉ ra khi chủ bàn chọn Khó (`van.k = 1`), áp dụng cho mọi kiểu chơi. Ở kiểu đoán tranh, đề người vẽ chọn càng khó càng được thêm giờ (`luot.x`, tối đa 300 giây). Cả bàn đoán ra thì qua lượt liền. `tests/vedoan-ban.cjs` cho ba máy ngồi chung một bàn trên bộ giả lập.
- Tam sao thất bản (`tamsao.js`, chỉ tải khi vào bàn vẽ): từ ba tới tám người, mỗi người ra một đề rồi chuyền nhau vẽ và đoán, ai cũng làm cùng lúc, xong hết là qua bước liền. Cuối ván chủ bàn lật sổ cho cả nhà, thả cảm xúc, lưu mỗi cuốn thành một ảnh dài. Dữ liệu ở `choiBan/{mã}/chuyen/{ván}`, ván trước được xoá khi mở ván mới. `tests/tamsao.cjs` kiểm luật, `tests/tamsao-ban.cjs` cho bốn máy chơi trọn ván trên bộ giả lập.
- Vẽ một mình có năm kiểu (`KIEU` trong `vedoan.js`): Vẽ kỹ, Nhanh tay, Một nét, Nhắm mắt, Năm nét. Dê chỉ chốt khi bấm Xong hoặc hết giờ; riêng Nhanh tay được chen ngang khi đã đủ nét, đã nhấc bút và chắc liền ba nhịp. Chấm một tới ba sao theo độ chắc của mạng.
- Thi vẽ bầu chọn (`thive.js`): từ ba người, ba vòng. Cả bàn vẽ cùng một đề, tranh treo giấu tên, mỗi người bầu một bức không phải của mình; mỗi phiếu 100 điểm, tranh nhiều phiếu nhất vòng thêm 50. Ghi chung chỗ với tam sao (`choiBan/{mã}/chuyen/{ván}`, `van.m = 'thi'`), bước `s % 3`: vẽ, bầu (40 giây), coi kết quả (30 giây). Thử bằng `tests/thive-ban.cjs`.
- Dê giả (`degia.js`): từ ba người. Cả bàn biết một từ, riêng một người (Dê giả) chỉ biết chủ đề; giữ tay vào dải vàng mới thấy vai. Vẽ chung một tờ, mỗi lượt một nét (45 giây), hai vòng, rồi bầu (45 giây). Bị bắt khi nhiều phiếu nhất và không hoà; bị bắt mà đoán trúng từ trong sáu lựa chọn thì vẫn thắng. `van.m = 'gia'`, mỗi nét một bước, nên luật cho bước tới 20. Thử bằng `tests/degia-ban.cjs`.
- Vẽ một mình thì tranh không rời máy. Ở bàn chung, nét vẽ được lưu ở Realtime Database cho người có mã bàn xem, và xoá khi rời bàn hoặc khi bàn bỏ hoang được dọn.
- Đề ở bàn chỉ gửi lên dạng mã băm, để không lộ khi nhìn lướt dữ liệu. Danh sách từ nằm trong mã nguồn nên người rành kỹ thuật vẫn dò ra được: điểm chỉ để vui.

### Bàn chung của hai trò (`choi-ban.js`)

- Bàn ở Realtime Database `choiBan/{mã 6 chữ}`, tối đa tám ghế, mỗi người chỉ ghi được ghế của mình, chỉ người tới lượt mới vẽ được. `tests/choi-emulator.cjs` kiểm tra quy tắc.
- Bàn bỏ hoang (mọi người đóng máy mà không bấm Rời bàn): `banMo/{mã}` ghi giờ mở từng bàn. Ai mở bàn mới thì máy đó xoá giúp tối đa năm bàn đã quá một ngày; quy tắc chỉ cho xem mã của bàn cũ, không xem được bàn đang mở. Bàn mở quá một ngày thì không ai đọc được nữa (tên, nét vẽ, câu đoán còn sót), chỉ còn xoá được. Giờ ghi dạng chữ vì giả lập không so được mốc truy vấn dạng số.
- Khi triển khai, đưa `database.rules.json` lên trước Hosting.

### Chiếu bài: Tiến lên miền Nam và Lá Cuối

- `bai-core.js`: luật hai trò và máy chơi, chạy được bằng node. `bai-ban.js`: bàn trực tiếp và ván với máy. `bai.js`, `bai.css`: lá bài, chiếu, phòng chờ. Mở bằng `?hoi=tienlen` hoặc `?hoi=lacuoi`, thêm `&ban=MÃ` để vào thẳng bàn.
- **Lá Cuối** chơi theo lối đánh lá cùng màu hoặc cùng số. Tên, lá bài và chữ trên lá đều tự thiết kế; đừng thêm tên, logo hay mẫu lá của UNO (nhãn hiệu của Mattel) vào trang công khai này.
- Phần công khai nằm ở `baiBan/{mã}`: ghế, luật, và danh sách nước đi chỉ được thêm vào cuối. Máy nào cũng tự tính lại ván từ danh sách đó; ghế nào gửi nước sai luật bị cả bàn mời ra.
- Chia bài kín không cần máy chủ riêng: mỗi người góp một lớp xáo ở `baiKin/{mã}`, gửi trước khi ai biết vị trí nào là lá gì. Lá bài là kết quả đi qua mọi lớp. Quy tắc dữ liệu chỉ cho mỗi người đọc đúng những ô dẫn tới bài của mình, và chỉ nhận nước đánh bằng lá thật sự nằm ở ghế đó.
- Giới hạn cần biết: chủ bàn giữ bài của ghế máy và của người rớt mạng hoặc hết giờ quá lâu (để đánh hộ), nên một chủ bàn sửa trang có thể xem các bài đó. Quản trị viên Firebase xem được mọi dữ liệu. Hai người rủ nhau đọc bài qua điện thoại thì không trò nào chặn được. Điểm chỉ để vui.
- Mỗi lượt 25 giây. Rớt mạng 7 giây thì chủ bàn đánh hộ, có mạng lại thì lấy lại ghế. Chủ bàn mất thì người khác tự lên thay. Người vào giữa ván ngồi thay ghế máy.
- Hình lá bài và lưng bài dựng bằng Blender: `pip install bpy`, `python3 tools/art3d/bai.py <thư mục>` rồi `python3 tools/art3d/bai-webp.py <thư mục>`. Mặt bàn: Chiếu hoa vẽ bằng `python3 tools/art3d/chieu.py`, Chiếu điều và Hoa đào bằng `node tools/art3d/ban-tet.cjs`. Mỗi trò chỉ tải một tấm chứa cả bộ lá, và chỉ khi mở màn bài. Đổi hình thì tăng `?v=` trong `bai.css`, `bai.js`.
- **Ván bài hôm nay** (`?hoi=tienlen&van=homnay`): bộ bài sinh từ ngày trên máy nên ai cũng nhận cùng bài, không cần máy chủ. Điểm lần đầu được so với Bà Nội cầm đúng bài đó. Sửa cách máy tính nước đi thì điểm của Bà Nội cũng đổi.
- Lá Cuối ngồi tối đa 6 (chơi với máy 1 đến 5 họ hàng; bàn mời bạn `luat.s` là 6 hoặc 4 ghế khi cho máy ngồi bù). Tiến lên tối đa 4.
- Tiến lên có hai kiểu tính điểm (`luat.c`): **Đếm lá** (mặc định, ai hết bài trước là xong ván, ăn số lá còn lại của cả bàn) và Nhất nhì ba bét. Ván hôm nay luôn dùng kiểu sau.
- Nhắn tin tự gõ ở `baiBan/{mã}/chat/{ghế}` (tối đa 100 ký tự, chuỗi 8 số trở lên bị che). Nhân vật người chơi là `ghe/{i}/m`.
- **Gọi thoại** (`bai-thoai.js`): WebRTC đi thẳng giữa các máy, micro chỉ bật khi người chơi bấm. Một người bật là cả bàn nghe được: người chưa bật tự nhận tiếng mà không bị hỏi quyền micro, chỉ qua trạm chuyển tiếp (không có trạm thì phải bật micro mới nghe). Bật hay rời micro thì đường đang nghe được giữ tới khi đường mới có tiếng, nên tiếng không đứt. Chỉ ghi "đang nói, bạn nghe được" khi đã đếm thấy gói tiếng tới nơi; đợi quá 8 giây thì báo người nghe và cho "Thử nối lại". Vừa bật micro mà cả bàn đã thông thì bảng tự thu, nút micro trên đầu cho biết đang nối, đang bật, tạm tắt hay lỗi. Máy chủ chỉ chuyển lời hẹn ở `baiThoai/{mã}/{ghế nhận}/{ghế gửi}`. Cặp mạng không nối thẳng được thì đi qua trạm chuyển tiếp TURN (gói miễn phí). Trạm khai ở `cauHinh/turn` trong Realtime Database, dạng `{ "servers": [ { "urls": ["turn:<máy chủ>:3478"], "username": "…", "credential": "…" } ], "url": "https://<tên>.metered.live/api/v1/turn/credentials?apiKey=<khoá TURN credential>" }` (có một hoặc cả hai), đặt bằng Console hoặc CLI (trang không ghi được vào đó, và đừng dùng Secret key). Ai đăng nhập cũng đọc được, nên tệ nhất là người lạ dùng hết dung lượng miễn phí; khi đó đổi mật khẩu hay khoá bên nhà cung cấp. Chưa đặt hoặc lỗi thì gọi thẳng như trước.
- **Lồng tiếng** (`bai-giong.js`, `phao-giong.js`, `giong.js`): mỗi nhân vật một giọng, câu đọc sẵn trong `art/giong/`, sinh bằng VieNeu-TTS v3 Turbo (Apache 2.0, giọng có sẵn đã được người thu đồng ý) trên GitHub Actions (`.github/workflows/giong.yml`). Chọn giọng ở `tools/giong/vai.json`, sửa lời ở `tools/giong/*-loi.json` (cách đọc khác chữ hiện thì ghi ở `doc.json`, dấu `|` là một nhịp nghỉ), đẩy lên nhánh `claude/giong-*`, tải gói `giong` từ trang Actions, chép `tep/` đè vào kho rồi tăng `?v=`. Câu rao lô tô và vè sửa trong mã thì chạy `node tools/giong/loi-co-san.cjs` trước. Câu sinh lúc chạy (Dê trả lời) đọc bằng giọng tiếng Việt tự nhiên nhất có trên máy.
- Ném dép, tặng hoa đi chung ô câu nói nhanh `ghe/{i}/e`: số cuối dưới 10 là câu nói, từ 10 trở lên là `10 + món × 6 + ghế bị ném`. Không thêm quy tắc dữ liệu.
- Lịch sử thắng thua, danh hiệu, mặt bàn và cách xếp bài chỉ lưu trên máy người chơi.
- `node tests/bai-core.cjs` kiểm tra luật và cho máy đấu máy. `node tests/bai-emulator.cjs` cho nhiều máy khách chơi qua quy tắc thật trên Emulator và thử nhìn trộm bài; nằm trong `npm run test:rooms`.

### Chơi chung nhiều máy và phóng to (`chung.js`)

Lô tô, Bầu cua, Ô ăn quan và Đố vui mở được bàn chung tối đa 8 máy, mời bằng link, mã hoặc QR (dùng bàn `choiBan`, giá trị `tro` mới phải có trong `database.rules.json`, nên phát hành luật trước Hosting). Vé lô tô, lồng số và đề đố sinh từ hạt giống của ván; ô ăn quan truyền thế cờ qua mục `doan` của ghế. Điểm và hạt dưa do máy khách gửi, chỉ để vui. Nút "Phóng to màn hình" (thêm cả Đọc theo nhịp) dành cho cả nhà nhìn chung một máy.

### Chen Chợ Tết: bàn cờ phiên chợ

Trò tự nghĩ, mở bằng `?hoi=chencho` (thêm `&ban=MÃ` để vào thẳng bàn). Hai tới bốn nhà chạy ngựa trong chợ Tết 45 ô: một vòng phố ngoài, hai phố giữa cắt nhau ở đình, bốn khu vườn (phố hoa, phố quả, xóm bánh, sân hội). Mỗi phiên ai cũng chọn một lá bước 1 tới 6 rồi chọn ô tới (đi đúng số bước, rẽ lối nào cũng được, không quay đầu), lật cùng lúc: tới sạp một mình thì được hàng, đụng nhau thì người đi ít bước hơn được. Phiên nào cũng có một sạp vàng thêm 4 lộc, mở ở chỗ nhiều người tới được. Gom mâm cầu vừa đủ xài, nồi bánh chưng, câu đối, đào mai, gà; cài pháo lén để đuổi người khác. Phiên cuối là giao thừa.

- `chen-core.js`: bản đồ (`BAN_DO`, sửa chuỗi chữ là đổi được chợ), luật và máy đi chợ, thuần tính toán, mọi may rủi sinh từ hạt giống nên máy nào tính cũng như nhau. `chen-ban.js`: ván với máy, chuyền một máy, phiên chợ hôm nay và bàn nhiều máy. `chen.js`, `chen.css`: sảnh, phòng chờ, bàn cờ.
- `chen-canh.js`: cả chợ dựng 3D bằng `three.js`, nạp khi vào bàn. Máy không có WebGL2 thì chơi trên bàn phẳng 7×11 (cùng nút bấm, cùng luật). Nút của từng ô là HTML đặt đè đúng chỗ sạp. Kéo để xem quanh, chụm hai ngón hay lăn chuột để phóng, nút "Cả chợ" để nhìn toàn cảnh.
- Cân luật bằng máy đấu máy: sau khi đổi bản đồ, số sạp mở (`moHang`), sạp vàng hay mẹo từng người thì chạy lại vài trăm ván và xem tỉ lệ thắng theo ghế, theo người.
- Bốn chế độ: đi chợ với họ hàng máy (8 hay 12 phiên, chia đội Nội Ngoại khi đủ bốn), **Phiên chợ hôm nay** (cả nước cùng hàng cùng đối thủ, so với Bà Nội), chuyền một máy (2 tới 4 người, che bài giữa các lượt), chơi chung qua link với nhắn tin và gọi thoại (dùng lại `bai-thoai.js`).
- Bàn chung ở `chenBan/{mã}`: ghế, ván, cờ "đã chốt", tin nhắn. Lựa chọn kín ở `chenKin/{mã}/{ván}/{phiên}`: chỉ đọc được khi cả bàn đã chốt, chốt rồi không đổi được. Lời hẹn gọi thoại ở `chenThoai/{mã}`. Người cuối rời bàn thì ba chỗ này được xoá; bàn bỏ hoang quá một ngày không đọc được nữa.
- Giới hạn cần biết: chủ bàn đi hộ ghế máy, ghế rớt mạng và người chốt quá lâu (khoảng 30 tới 45 giây), nên chủ bàn sửa trang có thể ép nước đi của người khác. Điểm chỉ để vui.
- Hình 3D: `pip install bpy`, `python3 tools/art3d/chen.py <thư mục>` rồi `python3 tools/art3d/chen-webp.py <thư mục>`. Đổi hình thì tăng `?v=chen1` trong `chen.js`, `index.html`, `moi.js`; đổi `chen-canh.js` thì tăng `?v=` trong dòng `import` ở `chen.js`.
- Kiểm tra: `node tests/chen-core.cjs` (luật, máy đấu máy), `node tests/chen-emulator.cjs` (nhiều máy qua quy tắc thật, thử dòm lựa chọn và đi hộ); nằm trong `npm test` và `npm run test:rooms`.
- Khi triển khai, đưa `database.rules.json` lên trước Hosting.

## Xoay ngang trên điện thoại (`xoay.js`)

Chỉ những màn thật sự cần bề ngang mới mời xoay: bàn Tiến lên và Lá Cuối (lá bài cách nhau khoảng 40 đến 66px thay vì khoảng 22px), ô ăn quan (nút "Chơi ngang") và màn TV (nút "Ngang"). Các trò còn lại giữ dọc vì bàn chơi của chúng vuông hoặc dọc sẵn. Không màn nào bắt buộc xoay.

Android được toàn màn hình rồi khóa hướng ngang. Máy không khóa được (iPhone, trình duyệt trong Zalo, đang bật khóa xoay) thì cả khung game tự quay 90 độ bằng CSS. Vì vậy trong những màn này:

- Toạ độ chạm, vuốt và hiệu ứng phải đi qua `Xoay.diem`, `Xoay.hop`, `Xoay.rong`, `Xoay.cao`, không dùng thẳng `clientX` hay `innerWidth`.
- Bố cục ngang viết theo lớp `.ngang` (và `.thap` khi chiều cao dưới 350px), vì media query không biết khung đã quay.
- Gõ chữ trong ô nhập thì khung tạm về dọc cho bàn phím, gõ xong quay lại.

## Nổ Như Pháo (`?hoi=phao`)

Trò nói xạo quanh mâm Tết. Giữa mâm có một dây pháo dài dần theo từng lượt; người bị bắt xạo, hoặc bắt trật, phải châm cả dây bằng ống 12 quả của mình, trong đó đúng một quả đùng.

- Hai trò: **Úp bài** (úp 1 đến 3 lá, nói toàn món của vòng) và **Lắc bầu cua** (đoán cả bàn có ít nhất mấy con gì). Ba lá bùa mỗi ván một lần: gáo nước, kính lúp, châm dầu.
- Năm kiểu: **Đấu loại**; **Nội đấu Ngoại** (hai phe ngồi xen kẽ, 4 hoặc 6 người, mỗi người được đỡ pháo cho người nhà một lần); **Lộc trời** (mỗi vòng một biến cố trong sáu, không lặp hai vòng liền; Thần Tài chỉ trả gáo nước hoặc dầu vì quy tắc máy chủ chỉ cho soi một lần mỗi ván); **Pháo tép** (ống 6 quả); **Đêm giao thừa** (sáu vòng, không ai bị loại, vòng cuối dây pháo gấp đôi).
- Luật ở `phao-core.js` (chạy được trong node), bàn chơi ở `phao-ban.js`, giao diện ở `phao.js` + `phao.css`, cảnh 3D dựng bằng mã ở `phao-canh.js` (dùng `three.js`, chỉ tải khi vào chơi). Chơi một mình với họ hàng máy không cần mạng.
- Bàn trực tiếp: `phaoBan/{mã}` cho cả bàn đọc, nước đi chỉ được thêm vào cuối; bài và xúc xắc úp ở `phaoKin/{mã}` chỉ chính ghế đó và chủ bàn đọc được, lật ra thì quy tắc dữ liệu so với bản đã úp. May rủi của dây pháo lấy từ giờ máy chủ. Chủ bàn giữ bài của ghế máy và người vắng, nên chủ bàn sửa trang có thể xem các bài đó. Điểm chỉ để vui.
- Nhắn tin, gọi thoại (`bai-thoai.js`, lời hẹn ở `phaoThoai/{mã}`), giọng nhân vật (`phao-giong.js`, xem mục Lồng tiếng), link mời và ảnh "mặt nhọ" để khoe.
- `node tests/phao-core.cjs` kiểm tra luật; `node tests/phao-emulator.cjs` cho nhiều máy chơi qua quy tắc thật và thử nhìn trộm, lật láo, đi thay người khác (nằm trong `npm run test:rooms`).

## Thông tin của bạn và xoá tài khoản

Hộp **Thông tin của bạn** (chân trang, Hướng dẫn, Tài khoản) ghi web giữ gì, ở đâu, ai xem được. Sửa tính năng có lưu dữ liệu thì sửa cả hộp này. **Xoá tài khoản của tôi** gỡ số tài khoản ngân hàng ở các phòng trong lịch sử (tối đa 50 phòng gần nhất), xoá lịch sử rồi xoá tài khoản; tên và kết quả trong phòng ở lại. Mã ở `rieng-tu.js`.

## Nút lùi của điện thoại

Mỗi lần lùi là đi ra đúng một lớp: hộp hay bảng đang mở thì đóng lại; đang giữa ván thì hỏi trước khi bỏ; rời bàn thì về sảnh của trò đó, rồi về đúng chỗ đã bấm vào ở trang chủ. Không bao giờ quay lại một bàn đã rời.

`lui.js` là tệp duy nhất được dùng `pushState` và `popstate`. Đừng tự thêm mốc ở chỗ khác: Chrome bỏ qua mốc thêm ngay sau khi người ta vừa lùi, và lần lùi sau sẽ văng khỏi web.

- Màn mới đi qua `App.showScreen` và có `.back-btn` là xong.
- Trò hay bảng phủ toàn màn thì gọi `Lui.lop(phầnTử, lùiMộtBước)` sau khi gắn phần tử vào trang. Gỡ phần tử ra thì lớp tự mất.
- `<dialog>` và `.modal.active` tự đóng, không cần khai.

Thử bằng `npm run test:lui`.

## Link mời (`moi.js`)

Mở `?room=7 số` hoặc `?hoi=trò&ban=6 chữ` là thấy ngay thẻ mời: chỉ điền tên rồi vào thẳng phòng hay bàn đó. Lỡ tải lại trang khi đang ngồi thì tự về đúng ghế cũ. Ô "Vào phòng" cũng nhận link hay mã được dán vào. Trò mới có bàn chung thì khai trong `TRO`, gọi `Moi.them(trò, { ten, vao })` để khách ngồi vào, `Moi.ngoi(trò, mã)` khi vừa vào bàn (địa chỉ trang thành link của bàn) và `Moi.roi(mã)` khi rời. `moi.js` phải tải trước `app.js`. Thử bằng `npm run test:lui`.

## Sổ lộc Tết

Cộng lộc của từng người thành một ảnh PNG 1080 × 1350 để khoe. Mở từ Chợ Tết, chân trang, màn Lịch sử hoặc khu quản lý phòng. **Cả nhà nhận** lấy kết quả từ các phòng mình tạo, **Mình nhận** lấy từ các phòng mình chơi. Cả hai ghi thêm được bao lì xì ngoài đời, chỉ lưu trên máy. Ảnh chỉ có tên và lộc, có thể giấu số tiền. Số trong sổ là số trúng, không phải xác nhận đã chuyển tiền. Mã ở `so-loc.js` và `so-loc.css`, kiểm tra bằng `node tests/so-loc.cjs`.

## Gửi bao và đòi lì xì qua link

Không cần đăng nhập. Toàn bộ nội dung nằm sau `#bao=` trong link nên không lên máy chủ, không tốn lượt Firebase và không cần đổi quy tắc dữ liệu. Người gửi chọn lộc, lời nhắn, mẫu bao (4 màu), giờ được bóc (khoá trên máy người nhận, chỉ để vui), lấy mã QR, xem lại bao đã gửi trên máy mình, và cửa ải (bóc liền, chọc 7 cái, chúc một câu, giải đố). Người nhận bóc bao, gửi lại, báo cảm ơn hoặc ghi vào Sổ lộc. Ai cầm link cũng đọc được nội dung, và trang không chuyển tiền. Đường link người lạ gõ vào lời nhắn bị ẩn. Mã ở `gui.js`, `gui.css`, kiểm tra bằng `node tests/gui.cjs`.

## Quay mặt lúc bóc bao

Trước khi bóc bao (bốc bao trong phòng, bao gửi qua link, bao giật) người chơi bật camera, trang vẽ hình camera và số lộc lên một canvas rồi ghi thành video dọc ngay trên máy, sau đó cho gửi hoặc lưu. Video không tải lên đâu cả. `firebase.json` mở `camera`, `microphone` cho chính trang này và cho phát video `blob:`. Vòng quay và cào thẻ có nút này ngay ở màn chơi: máy ghi từ lúc vòng bắt đầu chạy hoặc từ cái cào đầu tiên, số lộc lên video đúng lúc kim dừng hay lớp bạc bong, rồi ghi tiếp sang màn kết quả. Trình duyệt trong Zalo, Facebook có thể chặn camera; chưa thử trên điện thoại thật. Mã ở `quay.js`, `quay.css`, kiểm tra bằng `node tests/quay.cjs`.

## Đón giao thừa cùng nhà

Màn đếm ngược về 0 giờ 6/2/2027 giờ Việt Nam. Link `#giaothua=Tên nhà` chỉ mang tên, không cần máy chủ: các máy cùng đếm về một thời khắc, có so với giờ máy chủ của trang nếu đồng hồ máy lệch quá 2 giây. Mười giây cuối có trống, 0 giờ bắn pháo hoa. Nút tập dượt cho chạy thử bất cứ lúc nào. Tiếng chỉ phát sau khi người dùng chạm vào một nút. Mã ở `giao-thua.js`, `giao-thua.css`, kiểm tra bằng `node tests/giao-thua.cjs`.

## Tiệm ảnh Tết

- Chọn **Tiệm ảnh Tết** hoặc chuyển lời chúc từ trợ lý sang ảnh. Ảnh có 1–6 người, 7 khung cảnh và 17 trang phục (áo dài, áo ngũ thân, áo vest, cỡ trẻ em), kèm khăn đóng hoặc mấn. Chỗ chưa có ảnh mặt do Dê Lộc đóng thế.
- Thêm một hoặc nhiều ảnh JPG, PNG, WebP, tối đa 16 MB và 50 triệu điểm ảnh mỗi tệp. Ảnh chụp chung được tách thành từng người, lần lượt từ trái sang phải. Ảnh nhìn thẳng, đủ sáng, thấy rõ tóc cho kết quả tốt nhất. Trang phục là nhân vật 3D vẽ sẵn, chỉ phần đầu lấy từ ảnh của khách.
- Kéo người trên ảnh hoặc dùng phím mũi tên để xếp chỗ. Thẻ **Khuôn mặt** chỉnh cỡ, độ nghiêng và vị trí. Kết quả là PNG 1080 × 1350. Đóng cửa sổ sẽ xóa ảnh và mặt đã tách.
- `cutout.worker.js` chạy [Face Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/face_landmarker) để tìm mặt và [Selfie Multiclass](https://developers.google.com/edge/mediapipe/solutions/vision/image_segmenter) để tách tóc, mặt và cổ, ngay trên máy. Ảnh không được gửi đi đâu. Lần đầu trình duyệt tải khoảng 22 MB: WebAssembly từ jsDelivr và hai mô hình từ kho công khai của Google, đều kiểm tra mã băm và không kèm cookie hay địa chỉ trang. Nếu không tải được, khách vẫn ghép được bằng khung bầu dục và tự chỉnh.
- `art/portrait.js` xếp chỗ, dựng từng người và phối ánh sáng theo cảnh. Hình trong `art/anh` được dựng bằng Blender từ mã trong `tools/blender`, không dùng ảnh hay phông của bên thứ ba ngoài các phông có trong dự án.
- Công cụ đóng gói chép thư viện, LICENSE và NOTICE từ `@mediapipe/tasks-vision` sang `vendor/vision-1.5.0`. Khi nâng phiên bản phải cập nhật đường dẫn và mã băm trong `cutout.worker.js`, `firebase.json` và công cụ đóng gói.

## Tổ chức một buổi lì xì

1. Chủ phòng đăng nhập bằng Google hoặc email, chọn **Tạo phòng**, đặt tên, chế độ, số lượt và thời hạn. Có các mẫu gia đình, bạn bè, công ty và quà tinh thần. Quà tinh thần gồm các món quà do chủ phòng thực hiện như nấu bữa sáng hoặc viết thư tay.
2. Nhập giải như `50.000đ` hoặc `20k`. Tên `Thêm 1 lượt` tặng lượt với giới hạn 10 lượt thưởng mỗi tài khoản. Các tên khác như `Một cái ôm` là quà phi tiền mặt. Dùng 2–12 dòng, tỉ lệ mỗi dòng có tối đa hai chữ số sau dấu phẩy và tổng đúng 100%. **Chia ngân sách lì xì** giúp phân phối một số tiền thành 2–12 bao, đặt một lượt mỗi người và chỉ phát mỗi dòng một lần. Nếu bật loại bỏ giải, mỗi dòng chỉ phát một lần. Nếu cho phép lặp, tổng giá trị danh sách không giới hạn tổng tiền có thể trúng.
3. Với giải tiền mặt, nên bật cả **Duyệt từng người** và **Chỉ nhận tài khoản Google** ngay khi tạo. Kiểm tra mã người chơi 6 ký tự qua kênh liên lạc quen biết trước khi duyệt. Mã này dùng để đối chiếu, khác mã phòng mới 7 chữ số. Tài khoản chủ phòng không được dự thưởng, kể cả khi tắt duyệt. Hai người trùng tên vẫn có hai kết quả theo UID riêng.
4. Chia sẻ QR hoặc mã qua nhóm riêng. **Phòng mới hoạt động khi chủ phòng đã đóng web.** Nếu bật duyệt thủ công, chủ phòng cần duyệt một lần cho từng người trước khi rời đi. Quyền đã duyệt không thể rút lại. Nếu cần nhận khách lúc chủ phòng vắng mặt, tắt duyệt từ lúc tạo phòng. Giữ nguyên tài khoản và dữ liệu trình duyệt để quay lại.
5. Đối chiếu trong **Nhận thưởng**. Chủ phòng tự trao thưởng. Ứng dụng không chuyển tiền. **Mã chuyển khoản** là mã VietQR điền sẵn ngân hàng, số tài khoản, số tiền và nội dung, dựng ngay trên máy chủ phòng (`Payout.vietqr`), không gửi số tài khoản cho dịch vụ nào; người trúng nhiều lượt thì chủ phòng bỏ tích lượt đã trao, số tiền và mã đổi theo; ngân hàng không có trong bảng mã thì không tạo mã. Trao xong bấm **Đã trao**: dấu này ghi đè cả bản ghi nên số tài khoản và ảnh QR mất khỏi phòng, người trúng thấy ngay và chỉ gửi lại được khi chủ phòng bỏ dấu. Dấu là lời của chủ phòng, trang không kiểm tra được tiền đã về. Người trúng không bắt buộc gửi tài khoản: họ có thể chọn **Tôi không muốn gửi ở đây** và đưa mã người chơi cho chủ phòng. Biểu mẫu chặn số thẻ, OTP, mật khẩu và CVV ngay trên máy người chơi (`payout.js`). Người chơi có thể dùng **Xoá thông tin đã gửi** trên màn hình kết quả để thu hồi bản ghi trong phòng. Không dùng ảnh thiệp làm bằng chứng. CSV được xuất theo mã người chơi và không chứa tài khoản ngân hàng.
6. Mỗi phòng mới tối đa 400 lượt, tính cả lượt thưởng. Chủ phòng có thể tạm khóa các lượt mới. Cấu hình, danh sách giải và kết quả được giữ nguyên. Muốn thay đổi, hãy tạo phòng khác. Không nhập thông tin nhạy cảm vào tên hoặc lời chúc. Bản ghi phòng và lịch sử không tự xóa khi hết giờ.
7. Mã **6 số** thuộc phiên bản cũ, cần chủ phòng mở trang quản lý và không có cơ chế đối chiếu mới. Phiên bản này chặn tạo thêm phòng kiểu cũ. Chức năng xóa và đặt lại chỉ dành cho các phòng cũ.

## Màn hình cả nhà (TV)

Trong màn quản lý phòng, chủ phòng bấm **Chiếu lên TV cho cả nhà** rồi cắm máy vào TV hoặc phản chiếu màn hình. TV hiện mã QR và mã phòng, hồi hộp vài giây khi có người mở bao rồi mới báo giải kèm pháo hoa, bên cạnh là bảng lộc. Phòng khóa hoặc hết giải thì chuyển sang bảng vàng ba người dẫn đầu. `tv.js` chỉ đọc tên, giải và lượt chơi, không đọc thông tin ngân hàng.

## Dịch vụ và giới hạn miễn phí

Dự án `lixi-may-man` dùng Spark, không liên kết Cloud Billing. Không cần Cloud Functions, Cloud Storage, máy chủ riêng hay nâng lên Blaze. Giới hạn được đối chiếu tháng 12/2026.

| Dịch vụ | Giới hạn cần theo dõi |
| --- | --- |
| [Cloud Firestore](https://firebase.google.com/docs/firestore/quotas) | 1 GiB lưu trữ, 50.000 lượt đọc và 20.000 lượt ghi mỗi ngày. Một lượt chơi cần hai lượt ghi, ngoài ra còn có đọc khi xác thực, nghe cập nhật và thử lại |
| Realtime Database | 1 GB lưu trữ, 10 GB tải xuống/tháng và 100 kết nối đồng thời trên cả cơ sở dữ liệu |
| Firebase Hosting | 10 GB lưu trữ. Truyền tải: [bảng giá](https://firebase.google.com/pricing) ghi 360 MB/ngày, [trang hạn mức](https://firebase.google.com/docs/hosting/usage-quotas-pricing) ghi 10 GB/tháng và vượt mức thì **trang bị tắt tới đầu tháng sau** nếu không nâng lên Blaze. Các bản nhạc chỉ tải khi người dùng chọn phát |
| App Check qua reCAPTCHA | 10.000 lượt đánh giá/tháng dùng chung trong tổ chức khi không bật thanh toán |

Đây là hạn mức hoạt động. Khi hết hạn mức, dịch vụ có thể từ chối yêu cầu. Số kết nối không tương đương với số người trong một phòng. Một người có thể mở nhiều tab. Xem [bảng giá Firebase](https://firebase.google.com/pricing), [hạn mức reCAPTCHA](https://cloud.google.com/recaptcha/quotas) và [giới hạn RTDB](https://firebase.google.com/docs/database/usage/limits).

## Ước tính với 20 người dùng mỗi ngày

| Tình huống giả định | Mức sử dụng |
| --- | --- |
| Mỗi người xin 5 gợi ý | 100 lượt xử lý văn bản trên thiết bị, 0 lượt gọi Gemini |
| Mỗi người ghép ảnh Tết | Xử lý trên máy, không ghi ảnh lên Firebase. Mỗi máy cần tải thư viện và mô hình nếu chưa có trong bộ nhớ đệm |
| 1 phòng tự duyệt, 20 người vào, mỗi người chơi 5 lượt | 1 lần tạo phòng + 20 lượt đăng ký + 200 lượt ghi cho 100 lần chơi = 221 lượt ghi Firestore, khoảng 1,1% hạn mức ngày. Chưa tính trả thưởng, thao tác quản lý, cập nhật khác và các lượt đọc |
| 20 máy mới tải toàn bộ tệp Hosting một lần | Khoảng 56 MB chưa nén khi bỏ nhạc, khoảng 290 MB nếu mỗi máy tải đủ cả ba bản nhạc. Không gồm tài nguyên ngoài Hosting, tải lại, truy cập khác hoặc chi phí giao thức |

Đo thử bản `tet27.5` bằng Chromium với bộ nhớ đệm trống, không mở nhạc hay vào phòng, sảnh tải khoảng 0,265 MB từ Hosting. Gợi ý văn bản không tải thêm. Mở tiệm ảnh tải thêm khoảng 1 MB hình từ Hosting. Thư viện WASM tải từ jsDelivr, hai mô hình tải từ kho của Google. Dung lượng thực tế thay đổi theo trình duyệt, nén và bộ nhớ đệm.

Đây là kịch bản để dự trù, không phải số đo lưu lượng người dùng thật. Theo dõi cả [lưu lượng Hosting theo tháng](https://firebase.google.com/docs/hosting/usage-quotas-pricing). Với 20 người chơi cùng lúc, các giao dịch trên cùng một phòng có thể phải thử lại. Cần tính thêm lượt đọc của người theo dõi, giao dịch và quy tắc bảo mật. Kiểm thử trên Emulator không đại diện cho độ trễ mạng hay hạn mức thật.

### Kho hình trên GitHub Pages

Hình (`art/3d`, `art/anh`), phông chữ và ba bài nhạc nền được trang lấy từ GitHub Pages của kho mã này để nhẹ phần Firebase Hosting. Đo trên trang thật ngày 29/12/2026 bằng Chrome với bộ nhớ đệm trống: khách mới trên điện thoại lấy khoảng 538 KB từ Firebase thay vì 1.088 KB, nên 10 GB mỗi tháng đủ khoảng 18.500 khách mới thay vì khoảng 9.200. Đến 1/1/2027 trang đã nặng hơn: khách mới lấy khoảng 0,92 MB từ Firebase và 0,59 MB từ kho (chừng 11.000 khách mới mỗi tháng), còn mỗi bài nhạc gần 4 MB nên được chuyển sang kho. GitHub Pages có [mức mềm 100 GB mỗi tháng](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

- Kho dùng tên miền riêng `toanhang543303.me` của chủ kho (GitHub chuyển `toanlee5433.github.io` về đó), cần bật **Enforce HTTPS**. Tên miền hết hạn 23/11/2027: nhớ gia hạn, hoặc đổi `KHO` và CSP trước ngày đó để người khác mua lại không đưa được hình vào trang.
- Bật một lần: Settings > Pages > Source: **GitHub Actions**. `.github/workflows/kho-anh.yml` tự đưa hình lên mỗi khi hình trên `main` đổi; chưa bật Pages thì việc này tự bỏ qua.
- Mã nguồn vẫn viết `art/…`. `firebase deploy` chạy `tools/prepare-hosting.cjs --kho`: so từng tệp trên kho với mã nguồn, đủ và đúng hết mới viết lại đường dẫn (`tools/kho-anh.cjs`), không thì in `KHO HÌNH CHƯA SẴN SÀNG` và để hình ở Firebase như cũ. Đổi hình thì đẩy lên `main`, chờ việc **Kho hình** xong rồi mới deploy.
- Lần đầu thêm nhạc vào kho (và mỗi lần đổi hình hay nhạc) phải chờ việc **Kho hình** chạy xong rồi mới deploy, không thì cả hình lẫn nhạc ở lại Firebase.
- Hosting vẫn giữ đủ hình và nhạc. Kho hỏng thì `mau.js` đổi cả trang về hình trên Firebase, `sw.js` cũng vậy. Hình nền đầu trang, phông tiêu đề và mọi mã trang luôn ở Firebase.
- Hình vẽ lên canvas gọi cùng tên miền để còn xuất được ảnh; khi `sw.js` đã chạy thì chính nó lấy từ kho.
- `node tests/kho-anh.cjs` (trong `npm run test:lui`) thử khách mới, kho hỏng và mất mạng.

Khách mới mở sảnh, chơi thử hoặc dùng trợ lý không tải Firebase SDK và reCAPTCHA. Tài khoản có phiên trước hoặc thao tác cần dịch vụ phòng sẽ khởi tạo kết nối. Khi trình duyệt chặn lưu trữ, một số tùy chọn và mã lượt chỉ tồn tại trong tab. Không nên dùng phiên riêng tư để chơi có thưởng.

### Số liệu của trang

Mở <https://lixi-may-man.web.app/#so-lieu>, hoặc Thông tin của bạn, Xem các con số này. Màn này cho biết mỗi ngày bao nhiêu máy vào, phần nào được dùng, khách gặp lỗi ở đâu và ước tính dung lượng tháng. Ai có link cũng xem được, vì trong đó không có thông tin của người nào.

- `dem.js` chỉ gửi "cộng một" vào ô của hôm nay ở Realtime Database (`thongKe/ngay` và `thongKe/loi`). Mỗi máy cộng mỗi ô một lần một ngày. Lỗi chỉ ghi tên tệp, số dòng và loại lỗi, không ghi câu báo lỗi.
- Không đếm bản chạy thử, máy tự động, và trình duyệt bật Do Not Track hoặc Global Privacy Control. Vì vậy số thật cao hơn số trên màn một chút.
- Quy tắc máy chủ chỉ cho cộng đúng một vào ô của hôm nay, không cho sửa số cũ hay xoá. Tên ô phải nằm trong danh sách, và mỗi ngày chỉ có 100 ngăn lỗi, nên không ai nhồi được dữ liệu rác. Kẻ cố ý vẫn có thể gửi nhiều lần để làm số hôm đó tăng, nên coi đây là số tham khảo.
- Phải phát hành `database.rules.json` trước hoặc cùng lúc với Hosting. Thiếu quy tắc thì trang vẫn chạy bình thường, chỉ là không đếm.
- `dem.js` gửi thẳng, không kèm mã App Check. Nếu sau này bật bắt buộc App Check cho Realtime Database thì phải thêm mã đó, nếu không trang ngừng đếm.
- Mức mỗi khách lần đầu (0,92 MB khi có kho hình, 1,51 MB khi không, chưa kể nhạc) nằm trong `so-lieu.js`; đo lại khi trang nặng lên.
- Thêm phần mới thì thêm tên ô vào `MUC` trong `dem.js`, vào quy tắc `thongKe` trong `database.rules.json` và tên tiếng Việt vào `TEN` trong `so-lieu.js`. `tests/dem.cjs` báo hỏng nếu ba nơi lệch nhau.

### Dê Lộc

`deloc-brain.js` nhận diện ý, đối đáp, chấm điểm, làm thẻ và làm vè bằng cùng mô hình nhỏ với `ai.js`. `deloc.js` và `deloc.css` lo phần hiển thị. Khi AI đám mây chưa dùng được thì tất cả chạy trên thiết bị, không gọi mạng ngoài các hình dê trong `art/3d` của chính trang. Lời người dùng gõ không được lưu, chỉ có điểm cao nhất nằm trong `localStorage`. Vè đọc bằng tiếng thu sẵn; riêng câu có tên người chơi chỉ dùng giọng tiếng Việt cài sẵn trên máy.

Mở từ bất kỳ nút nào có `data-deloc="chat"`, `"hohang"`, `"chiso"` hoặc `"ve"`. Lời có dấu hiệu tự hại hoặc bị bạo hành luôn được xét trước và nhận câu trả lời nghiêm túc kèm số hỗ trợ. Giữ phần này và các bài thử của nó trong `tests/deloc.cjs` khi sửa câu trả lời.

### AI đám mây (Cloudflare Workers AI)

`ai-may.js` gọi Worker trong `may-chu/` (gói Free, mô hình `@cf/google/gemma-4-26b-a4b-it`). Worker chỉ nhận yêu cầu từ đúng trang, có mã App Check hợp lệ, giới hạn 20 câu một phút mỗi địa chỉ mạng; mỗi máy tối đa 60 câu một ngày. Lỗi thì thử lại một lần; vẫn không được, mất mạng hay hết lượt thì dùng AI trên máy (Dê Lộc nói rõ là trả lời tạm), không hiện lỗi. Có mạng lại thì tự dùng AI mạnh. Lời có dấu hiệu tự hại hoặc bạo hành, chuỗi số dài, email, mật khẩu và mã OTP không được gửi đi.

Đưa Worker lên: `npx wrangler login` rồi `npx wrangler deploy -c may-chu/wrangler.toml`, địa chỉ hiện tại là `https://lixi-ai.lixi-may-man.workers.dev` (ghi trong `ai-may.js` và `connect-src` của `firebase.json`). Sửa `may-chu/` thì phải đưa Worker lên lại.

Không dùng Gemini cho người chơi vì [điều khoản Gemini](https://ai.google.dev/gemini-api/terms) cấm trang mà người dưới 18 tuổi có khả năng truy cập.

### Soạn bản nháp riêng bằng Gemini miễn phí

Gemini 3.5 Flash-Lite hỗ trợ biên tập viên soạn trước 56 mục gồm lời chúc, câu đối, thử thách và lời mời. Người chơi không gọi Gemini trực tiếp. Một lần soạn dùng tối đa một yêu cầu với các chủ đề cố định. Công cụ không nhận ảnh, nội dung người chơi gõ, mã phòng hay dữ liệu trả thưởng. Việc chơi và kiểm thử thông thường không tiêu tốn hạn mức Gemini.

Chỉ dùng công cụ riêng cho công việc biên tập khi đáp ứng [điều khoản Gemini](https://ai.google.dev/gemini-api/terms), gồm điều kiện đủ 18 tuổi và vùng hỗ trợ. Google có thể sử dụng dữ liệu dịch vụ miễn phí để cải thiện sản phẩm. Không thêm thông tin riêng tư vào chủ đề. Hạn mức theo mô hình có thể thay đổi, xem [Google AI Studio](https://aistudio.google.com/rate-limit).

1. Dùng Google Cloud CLI đã đăng nhập tài khoản có quyền đọc thông tin thanh toán và khóa của dự án. Chạy `npm run draft:tet` để tạo lại bản nháp riêng trong `.firebase/tet-draft.json`. Lệnh thay thế tệp nháp trước, không thay bộ sưu tập công khai.
2. Công cụ kiểm tra dự án `lixi-may-man` chưa liên kết tài khoản thanh toán trước khi đọc khóa và ngay trước khi gọi Gemini. Công cụ chỉ nhận khóa `Default Gemini Key` của đúng dự án, giới hạn vào Gemini Developer API, giữ khóa trong bộ nhớ. Nếu không xác minh được, hết hạn mức (429), lỗi mạng, nội dung bị chặn hoặc quá 45 giây chờ Gemini, các mục còn thiếu được tạo bằng `ai.js`. Không tự thử lại hoặc chuyển sang dịch vụ trả phí.
3. Chạy `npm run review:tet` để xem bản nháp. Đọc từng mục, sửa trường `text` hoặc bỏ mục không phù hợp trong tệp nháp. Để dùng bản đã duyệt, chạy `npm run review:tet -- --accept` rồi `npm test`. Tệp `art/tet-collection.js` chỉ gồm dữ liệu hiển thị. Thay phiên bản đường dẫn tệp trong `index.html` khi cập nhật bộ sưu tập, sau đó phát hành Hosting như hướng dẫn bên dưới.

Chạy `npm test` để kiểm tra chuyển về máy khi dịch vụ lỗi, khóa không phù hợp, không xác nhận được gói miễn phí và khi dùng hết bộ sưu tập. Các bài thử giả lập dịch vụ, không lấy khóa và không gọi Gemini. Chỉ `npm run draft:tet` thực hiện yêu cầu thật. Giữ Cloud Billing tắt để duy trì [gói miễn phí](https://firebase.google.com/docs/ai-logic/pricing).

[Điều khoản Gemini Developer API](https://ai.google.dev/gemini-api/terms) hạn chế sử dụng trong ứng dụng có khả năng được người dưới 18 tuổi truy cập. Dữ liệu gửi dịch vụ miễn phí cũng có thể được Google sử dụng để cải thiện sản phẩm. Vì vậy không tích hợp API này vào sảnh gia đình. Không đặt [khóa Gemini](https://ai.google.dev/gemini-api/docs/api-key) trong JavaScript công khai. Công cụ đóng gói kiểm tra dấu vân tay SHA-256 của khóa web Firebase hiện có, một số mẫu khóa và địa chỉ AI từ xa, kèm mã kiểm tra tệp WASM và mô hình. Cập nhật dấu vân tay trong `tools/prepare-hosting.cjs` khi đổi cấu hình Firebase. Đây là kiểm tra bổ sung, không thay thế rà soát mã.

## Cấu hình Firebase

- Phòng 7 số nằm trong Cloud Firestore Native, cơ sở dữ liệu `(default)`, khu vực `nam5` của dự án này. Quy tắc trong `firestore.rules` chỉ cấp quyền cho `tetRooms` và hai bộ sưu tập con. Nếu dùng dự án riêng, hãy tạo cơ sở dữ liệu mặc định miễn phí và cấu hình đăng nhập, RTDB, Hosting và App Check theo tên miền của bạn. Cập nhật `firebase-client.js`, thẻ cấu hình reCAPTCHA và danh sách miền CSP trong `firebase.json`. Khi dùng chung Firestore với ứng dụng khác, hợp nhất quy tắc trước khi triển khai.

- Firebase Authentication dùng Anonymous cho khách, Email/Password và Google cho tài khoản thường. Hai miền Hosting là `lixi-may-man.web.app` và `lixi-may-man.firebaseapp.com`.
- Realtime Database tại Singapore dùng `database.rules.json`. Chủ phòng cũ cần mở lại từ **Lịch sử** để chuyển đổi dữ liệu. Hồ sơ nhận thưởng cũ thiếu định danh đáng tin cậy được hiển thị riêng để đối chiếu. Quyền mới chỉ bảo vệ dữ liệu kể từ khi áp dụng.
- App Check sử dụng `ReCaptchaEnterpriseProvider` với khoá web theo điểm, giới hạn hai miền Hosting. Cấu hình hiện tại dùng hạn mức miễn phí, TTL 4 giờ. Khoá trong thẻ `recaptcha-site-key` là khoá công khai. Tránh lưu bí mật hoặc token quản trị trong mã nguồn.
- Bản phát hành mở đầu ở chế độ theo dõi. Trong [App Check](https://console.firebase.google.com/project/lixi-may-man/appcheck), xem tỉ lệ yêu cầu hợp lệ của Firestore và RTDB trên các trình duyệt thực tế trước khi bắt buộc xác minh. Khi chưa bật enforcement, App Check chưa chặn yêu cầu thiếu token. Xem [thiết lập web trên Spark](https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider) và [cách bật enforcement](https://firebase.google.com/docs/app-check/enable-enforcement).

## Cơ chế chống gian lận trong phòng 7 số

1. Firestore chỉ cho chủ phòng có tài khoản email hoặc Google tạo cấu hình hợp lệ với tổng 10.000 đơn vị. Người chơi chỉ được đăng ký UID của mình. Chỉ người đã được duyệt và chủ phòng mới được đọc phòng theo mã. Họ xem được tên, UID và kết quả những người đã chơi. Dữ liệu ngân hàng trong `payouts/{uid}` chỉ người trúng tiền tương ứng và chủ phòng được đọc. Người trúng tự xóa thông tin đã gửi. Chủ phòng không sửa được thông tin đó, chỉ thay cả bản ghi bằng dấu đã trao (`uid`, `playerName`, `paid`, `at`). Ảnh QR được nén trên máy.
2. Mỗi lượt có một mã ngẫu nhiên 128 bit. Giao dịch đầu tiên đặt chỗ duy nhất trong phòng. Quy tắc kiểm tra quyền, số lượt, lịch sử mã, hạn phòng và thời gian Firebase. Không ai có thể hủy hoặc thay thế lượt đã đặt kể cả khi chủ phòng khóa phòng. Giao dịch sau ghi đồng thời kết quả, số lượt và các giải còn lại. Trình duyệt người chơi chốt ngay. Nếu bị gián đoạn, người vào sau hoặc trang quản lý có thể hoàn tất đúng kết quả đó. Phải có máy kết nối để chạy giao dịch.
3. Đối chiếu bằng cách lấy SHA-256 của chuỗi UTF-8 `mãPhòng|uid|mãLượt|miliGiâyUnix|nanoGiâyTrongGiây` với thời gian đã ghi. Đọc bốn byte đầu thành số nguyên không dấu theo thứ tự byte lớn trước. Lấy phần dư theo tổng trọng số còn lại. Chọn khoảng trọng số chứa số này trong danh sách gốc sau khi bỏ các giải đã phát một lần. Màn hình **Kiểm tra lượt** hiển thị điểm và hai đầu của khoảng theo cách đánh số từ 1. Xem `Fair.pick` và `sample` trong quy tắc. Kiểm tra này xác nhận dữ liệu khớp phép tính. Hình ảnh vòng quay, phong bì và thẻ cào không quyết định giải.
4. Thời gian máy chủ không phải nguồn ngẫu nhiên được chứng nhận. Phép lấy phần dư có sai lệch làm tròn rất nhỏ. Quy tắc chặn quyền sửa của chủ phòng thông thường. Người có đặc quyền quản trị Firebase có thể vượt qua quy tắc. Ứng dụng không ngăn tuyệt đối nhiều tài khoản, đoán mã, người tạo ưu tiên duyệt người quen hoặc không trao thưởng. Tài khoản khách có thể mất khi xóa dữ liệu trình duyệt. Chỉ chia sẻ phòng với người tin cậy.
5. Giới hạn một tài liệu cho mỗi phòng giúp chốt kết quả tuần tự. Khi nhiều người chơi cùng lúc, trình duyệt tự xếp hàng tối đa 45 giây, sau đó mới báo bấm lại. Thử lại với cùng mã để tránh trừ thêm lượt. Mất kết nối với Firebase hoặc hết hạn mức có thể tạm dừng trò chơi. Lịch sử cá nhân trong RTDB dùng để tìm lại phòng, không dùng làm bằng chứng.

## Xem trước và kiểm tra trên Windows

Khuyến nghị Node.js 24.12 trở lên để đáp ứng phiên bản Firestore SDK trong kiểm thử, Java 21 và Firebase CLI. Cài các gói tại thư mục gốc. Điều chỉnh đường dẫn Java cho máy sử dụng.

```powershell
npm ci
npm install -g firebase-tools
$env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
firebase emulators:start --config firebase.emulator.json --only auth,database,firestore,hosting --project demo-lixi
```

Mở [bản cục bộ](http://127.0.0.1:5000). Trên `localhost` và `127.0.0.1`, ứng dụng trỏ tới Auth, RTDB và Firestore Emulator của `demo-lixi`, bỏ qua App Check. Các tên miền khác dùng cấu hình thật. Dùng tài khoản và dữ liệu giả để thử.

Khi Emulator đang chạy, mở cửa sổ PowerShell khác trong cùng thư mục.

```powershell
npm test
npm run test:rooms
npm audit
```

Để chạy bài kiểm thử trình duyệt, cài Chromium cho Playwright một lần hoặc đặt `CHROMIUM_PATH` tới trình duyệt tương thích có sẵn.

```powershell
npx playwright install chromium --only-shell
npm run test:browser
```

Bài thử mở tuần tự 20 phiên Chromium độc lập, dùng một [ảnh mẫu công khai](https://storage.googleapis.com/mediapipe-assets/business-person.png) và tệp WASM đúng phiên bản từ thư mục cài đặt để tránh tải lặp. Kiểm tra cả trường hợp chặn lưu trữ, 100 gợi ý, sửa và hoàn tác, 22 lần tách nền, 20 ảnh PNG và không có POST từ luồng AI. Bài thử phòng dùng 20 tài khoản đồng thời trên Emulator khi chủ phòng ngoại tuyến và kiểm tra mã lượt khi thử lại.

Các dòng `permission_denied` là kết quả mong đợi của những ca bị từ chối. Kiểm tra mã thoát và thông báo cuối.

## Phát hành

```powershell
firebase login
firebase deploy --only "firestore:rules,database,hosting" --project lixi-may-man
```

Firebase CLI chạy `tools/prepare-hosting.cjs` để chép các tệp public vào `.firebase/spark-public`. Sau khi phát hành, người còn mở bản cũ nên tải lại trang. Khi thay đổi CSS hoặc JS, cập nhật phiên bản tài nguyên trong `index.html`. Không đưa thư mục `.firebase` vào Git.

Sau khi phát hành, chạy `npm run test:hosting` bằng Playwright để đối chiếu HTML và tiêu đề Content-Security-Policy của sảnh công khai với bản cục bộ, cả qua HTTPS trực tiếp và trình duyệt. Có thể đặt `CHROMIUM_PATH` để thử một trình duyệt Chromium cụ thể với hồ sơ tạm. Bước đầu tắt JavaScript và kiểm tra cả ba tệp của trợ lý. Khi bản phát hành khớp, bước sau mở trang, ngắt mạng và thử chuyển sang AI trên máy khi hết mẫu hoặc không tải được tệp mẫu. Không bước nào đăng nhập. Nếu có sai khác, hãy kiểm tra bản phát hành, bộ nhớ đệm, trình duyệt và các bộ lọc HTTPS trước khi nhập dữ liệu nhạy cảm. Phép thử này không phát hiện mọi kiểu can thiệp.

Phông Be Vietnam Pro và Lora được lưu tại `art/fonts` kèm giấy phép. Tranh vector Tết nằm trong `art`. Mã sảnh và tiện ích đặt trong `tet.js` và `tet.css`, logic phòng và trò chơi trong `app.js`, `fair.js` và `play.css`, phần kết nối Firebase trong `firebase-client.js`.

## Hình 3D

Hình trong `art/3d` dựng bằng mã, không lấy từ kho ảnh. Nguồn nằm ở `tools/art3d`, không đưa lên Hosting:

- `hoavan.py`: vẽ bộ hoa văn vàng (cành mai, đào, mây, sóng nước, xu cổ, gấm chữ thọ, men lam, mặt trống đồng) làm mặt nạ cho chất liệu; thêm tham số thứ hai là `art/3d` thì xuất luôn `bao-hoa.webp`, `nap-hoa.webp` cho bao ở màn mở quà.
- `chitiet.py` (giấy dát vàng, gấm, gỗ, bao, xu, hoa) và `de.py` (Dê Lộc, đổi nét mặt bằng `mood`) dựng trên `lib.py`. `hero.py` ra de-*, dau-*; `icons.py` ra i-*; `canh.py` ra cành hoa, đèn, bao, vé, khung và kim vòng quay, trống đồng; `cay.py` ra cây lời chúc; `nen.py` vẽ nền núi và mây.
- Cách dựng lại: `pip install bpy pillow numpy`, chép cả `tools/art3d` vào `/tmp/art3d`, để phông `phudu-900.ttf` (gộp hai tệp Phudu 900 trong `art/fonts`) vào đó, tạo thư mục `a`, chạy `python hoavan.py /tmp/art3d/t`, rồi ví dụ `python icons.py hen tv`. Thêm `Z=.5 Q=10` để thử nhanh. Xong thì `python conv.py /tmp/art3d/a <repo>/art/3d [tên hình]` để cắt và nén.
- `tro.py`, `tro-webp.py`: dựng hình 3D cho các trò (q-* quả có mặt cười của Gộp quả, h-* đồ trong hội và con bầu cua, n-* họ hàng). `pip install bpy`, chạy `python3 tro.py <thư mục>` rồi `python3 tro-webp.py <thư mục>`, sau đó tăng `?v=`.
- `ngu_qua.py`: mâm ngũ quả. Dựng bàn thờ với mâm trống và từng quả ở đúng từng chỗ trên mâm (quả sau bị quả trước che đúng), nên trang chỉ việc chồng ảnh. `FONT=<phudu.ttf> python ngu_qua.py <thư mục>` rồi thêm `--goi` để ghi `art/3d/nq-*.webp`, ảnh giỏ `h-<quả>.webp` và in bảng toạ độ để dán vào `CHO_QUA` trong `hoi.js`. Đổi hình thì tăng `?v=`.
- `tach-lop.cjs`, `nan-dat-set.py`, `net-ve-*.js`: cách đắp nổi nét vẽ cũ, đã thay bằng `tro.py`. Đừng chạy, sẽ ghi đè hình mới.

Hình lớn có thêm bản `-vua`, `-lon`; trang chọn bằng `srcset`/`sizes` theo độ rộng và độ nét màn hình, nên máy nhỏ không phải tải bản to. Trình duyệt giữ ảnh 7 ngày, nên khi thay hình cùng tên phải tăng `?v=` ở `index.html`, `style.css`, `theme.css` và các tệp `.js`, `.css` có gọi tới hình đó.

### Giữ trang tải nhanh

- `mau.js` chạy ở đầu trang để đặt màu nền và cờ hiệu ứng trước lần vẽ đầu. Ảnh nền có thẻ `preload` theo cỡ màn hình, đổi ảnh thì sửa cả hai chỗ.
- Kiểu của các màn mở sau nằm cuối `body`, giữ nguyên thứ tự tệp.
- Firebase chỉ nạp khi cần. Khách quen ở trang chủ được nối lại sau khi trang tải xong, hoặc ngay khi họ chạm lần đầu.
- Phần dựng cho màn hình đang ẩn thì để lúc mở màn đó, đừng đặt trong `App.init`.

### Giữ trang mượt

- Lớp chuyển động chỉ đổi `transform`, `rotate`, `translate`. Đừng đặt `filter`, `mask` hay `backdrop-filter` lên chính lớp đó hoặc lớp phủ cả màn hình.
- `cho.js` đo nhịp khung hình thật rồi đặt `data-canh` trên thẻ `html`: `du`, `vua` (bỏ pháo hoa nền), `it` (cảnh nền đứng yên). Hiệu ứng khi chơi luôn giữ.
- "Chế độ nhẹ" (`data-motion=reduce`) chỉ bật khi người dùng tự chọn hoặc máy yêu cầu giảm chuyển động.
