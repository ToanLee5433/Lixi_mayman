# Tượng Tam bảo: các điểm sửa sau

Tam bảo đã đạt soát ở 97d2358 (2/1/2027). Những điểm dưới đây chưa chặn việc lên web.

| Chỗ | Cần sửa | Mã |
| --- | --- | --- |
| Sư tử (Văn Thù) | tai và mày | `su_tu()` trong `tuong.py` |
| Voi (Phổ Hiền) | nét chữ V trên trán | `voi()` trong `tuong.py` |
| Văn Thù, Phổ Hiền | bàn chân rời khỏi áo | `than_bt()` trong `tuong_cd.py`, `_ban_chan` trong `tuong_ban.py` |
| Văn Thù, Phổ Hiền | tay áo thành túi đỏ | `ao_chap()` trong `tuong_cd.py` |
| A Di Đà tiếp dẫn, bản máy yếu | chấm đen li ti trên mặt | `dau_phat()`, `tai_phat()` trong `tuong.py` |
| Chuẩn Đề | dây vàng trước ngực | `than_cd()` trong `tuong_cd.py` |
| Ba pho Tam Thế (hoãn từ trước) | nếp đùi, ô chạm trên bệ | `than_ngoi()` trong `tuong.py`, `datTamBao` trong `xuan-chua.js` |

Dựng lại: `python tools/art3d/tuong.py <tên phần...>` với `PYTHONIOENCODING=utf-8`, rồi tăng `?v=` trong chuỗi tệp cảnh chùa.
