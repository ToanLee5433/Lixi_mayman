# Tượng Hộ pháp, Kim Cương, La Hán, Thập điện: đang tới đâu (2/1/2027)

Tạm dừng theo điều phối để dồn hạn mức cho phần sắp lên web. Chưa gộp, chưa triển khai.

## Đã xong
- **Hộ pháp** (2 pho): đã đạt soát, dùng từ `733c1ca` trở đi. Tệp `art/3d/chua-ho-phap*.bin`.
- **Kim Cương** (2 pho, theo ảnh chùa; chữ trên trang chùa nói 4, không có ảnh 2 pho kia): bản đẹp đạt ở `6ae545a`; bản nhẹ sửa ở `aa7b978`, chưa soát lại. Tệp `art/3d/chua-kim-cuong.bin`, `-nhe.bin`.

## La Hán: mới có pho mẫu, CHƯA gửi soát, chưa đóng gói
Pho 1 theo ảnh `la-han-cheo-04` (xếp bằng chống gối phải, tay phải nắm trên gối, tay trái đặt trên hộp).

Đã làm: mặt vẽ nét, tai ép sát, cổ liền ngực, son đỏ trầm thếp mòn, vạt áo phủ gối, nắm tay.

Còn sửa:
1. Lần sửa cuối (khối chân đỡ dưới vạt áo, giữ nguyên vạt ở bản xa) **chưa dựng hình kiểm**. Trước đó nhìn nghiêng vạt áo treo mỏng, bản xa vỡ vạt và hở một tam giác trắng ở ngực.
2. Nếp tay áo còn trơn so với ảnh; tay áo phải cần rủ rộng có viền thếp.
3. Dựng tờ so sánh (ảnh, trước, chếch, nghiêng, bản xa) rồi gửi soát. **Đạt mới làm đủ 18 vị** (10 ở Ống Muống, 8 ở Tam Bảo), mỗi vị một mặt, một dáng. Dáng mượn chùa khác phải ghi rõ.
4. Các vị 2–18 trong `DS` là dáng nháp: nét mặt chung vừa đổi, cần soát từng vị.

## Thập điện
`tuong_thap_dien.py` là nháp do một luồng phụ viết, **chưa soát**. Làm lại từ một pho mẫu trước.

## Sau đó
Diệm Nhiên, Đại Sĩ, 4 tượng hậu (Hoàng Nhân Dũng, Nguyễn Văn Trụ, Trịnh Thị Ngọc Trân, Lại Thị Ngọc Lễ). Không có nguồn thì báo, không đoán.

## Lệnh dựng
Chạy ở thư mục gốc của worktree, đặt `PYTHONIOENCODING=utf-8`. Máy ít RAM: mỗi lúc một bản dựng.

```
python tools/art3d/tuong_ho_phap.py            # ghi art/3d/chua-ho-phap*.bin
python tools/art3d/tuong_kim_cuong.py          # ghi art/3d/chua-kim-cuong*.bin
python tools/art3d/tuong_la_han.py xem THU 1   # dựng pho 1, vẽ ba góc vào thư mục THU (không đóng gói)
python tools/art3d/tuong_la_han.py             # dựng đủ 18 và đóng gói (chỉ sau khi pho mẫu đạt)
```

Ảnh tham chiếu và hồ sơ ở ngoài kho (`Ho-so-tuong/`), chỉ để nhìn, không đưa lên GitHub. Mã ảnh theo pho: `Ho-so-tuong/06-bo-89-anh/ho-so.md`.
