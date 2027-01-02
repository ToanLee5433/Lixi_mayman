# Lì xì online: người ta làm gì, mình lấy gì

Xem ngày 3/1/2027 cho đợt nâng cấp phần lì xì. Chỉ lấy ý, không chép hình hay thương hiệu.

## Nguồn đã xem

| Nguồn | Cách xem | Giới hạn |
| --- | --- | --- |
| [nhanso.net/li-xi-online](https://nhanso.net/li-xi-online/) | Mở trang, chạy thử bản "Xem như người nhận" | Không tạo link thật |
| [1s.is/li-xi-online](https://1s.is/li-xi-online/) | Mở trang, xem màn tạo | Không bấm lưu |
| [lehai4/lixi](https://github.com/lehai4/lixi) | Đọc README dự án mã nguồn mở | Không chạy |
| [Hướng dẫn lì xì MoMo](https://www.momo.vn/blog/cach-tao-li-xi-momo-2025-don-gian-va-de-dang-c103dt1929) | Đọc hướng dẫn chính thức | Cần tài khoản ví nên không dùng thử |
| [Phân tích bao lì xì WeChat](https://ixd.prattsi.org/2020/09/design-critique-red-packet-by-wechat-ios-app/) | Đọc bài phân tích thiết kế (2020) | Không dùng thử, giao diện nay có thể khác |
| ZaloPay | Chỉ đọc bài báo 2018 đến 2022 tìm được | Thông tin cũ, không dùng thử |

## So sánh và quyết định

| Họ có gì hay | Mình trước đợt này | Quyết định |
| --- | --- | --- |
| Đặt số bao, ai nhanh thì được, hết là thôi (MoMo, WeChat) | Chỉ có ở Bao giật, phòng lì xì không giới hạn | **Làm**: "Tung N bao", máy chủ chặn, có "Thêm 5 bao" |
| Bảng ai được bao nhiêu, ai may nhất (WeChat, lehai4) | Người nhận không xem được | **Làm**: "Xem cả nhà bốc được gì", đánh dấu may nhất |
| Hết bao vẫn cho biết rõ (bài phân tích WeChat chỉ ra thiếu sót) | Báo lỗi chung chung "chưa vào được" | **Làm**: màn "Hết bao mất rồi" kèm bảng |
| Thấy còn mấy bao trước khi mở (gợi ý trong bài phân tích) | Không có | **Làm**: màn chọn bao ghi "phòng còn N bao" |
| Thẻ mời nói rõ của ai, đợt nào (nhanso, MoMo) | Thẻ ghi chung "PHÒNG LÌ XÌ" | **Làm**: hiện tên phòng và số bao |
| Người may nhất tung đợt sau (thói quen trên WeChat) | Không có | **Làm**: người may nhất có nút "tung lại một đợt" |
| Chia đều hoặc ngẫu nhiên (MoMo, ZaloPay, lehai4) | Bao giật chỉ chia ngẫu nhiên | **Làm**: Bao giật thêm "Chia đều" |
| Mỗi máy một bao (nhanso, lehai4: chấp nhận ẩn danh bốc thêm) | Mỗi máy một lượt, không trần số bao | Giữ một máy một lượt; số bao là trần chi; nhắc riêng chủ phòng |
| Xem trước như người nhận (nhanso) | Đã có ba trò chơi thử ở trang chủ | Không làm thêm |
| Chữ thư pháp và lời chúc mở ra (nhanso) | Đã có xin chữ, lời chúc, thiệp khoe lộc | Không làm thêm |
| Nhiều mẫu bao để chọn (1s.is) | Chín bao chín màu | Không: cần vẽ thêm hình, màn tạo dài ra |
| Lắc điện thoại để bốc (lehai4) | Chạm để bốc | Không: lỡ tay lắc là mất bao, không lấy lại được; iPhone còn phải xin quyền |
| Thông báo đẩy cho người tạo (lehai4) | Bảng chủ phòng tự cập nhật | Không: cần máy chủ gửi tin, Firebase tính phí |
| Đếm tổng số bao đã bốc cả trang (nhanso) | Không | Không: không giúp người chơi |

## Số bước

| Việc | Trước | Sau |
| --- | --- | --- |
| Chủ phòng: từ trang chủ tới gửi link | Tạo phòng, Tạo phòng lấy mã, Gửi link (3 chạm) | Vẫn 3 chạm, đã có sẵn 10 bao |
| Người nhận lần đầu: từ link tới bốc | Gõ tên, Enter, chọn bao | Vẫn vậy, thêm tên phòng và số bao trên thẻ |
| Người nhận quen máy | Vào, chọn bao | Vẫn 2 chạm |
| Người tới muộn | Báo lỗi | Bảng ai được gì |

Sau khi chọn bao còn một lần vuốt hoặc chạm để rút tiền ra. Giữ lại vì đó là khúc hồi hộp.

## Chỗ còn hở, biết trước

- Mở ẩn danh vẫn giành thêm được một bao của người khác. Chủ phòng không tốn quá số bao đã đặt.
- Nhắc "cùng loại máy" dựa trên dấu máy đã băm. Hai điện thoại giống hệt nhau cũng bị nhắc, nên chỉ là lời nhắc, không tự phạt.
- Không lấy được địa chỉ mạng nếu không có máy chủ riêng.
