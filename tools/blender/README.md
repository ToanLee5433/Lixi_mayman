# Hình của Tiệm ảnh Tết

Mã dựng trang phục, phông cảnh, khăn và Dê Lộc trong `art/anh`. Cần Python 3.13, `bpy` 5.3, `scikit-image`, `scipy`, `Pillow`, `fonttools`, `brotli`.

Chép thư mục này vào `/tmp/bl` (các đường dẫn trong mã trỏ về đó), chạy `text.py` và `motif.py` để tạo chữ và hoa văn, rồi:

- `python3 make.py nu-do 1.5 26` dựng một bộ trong `costumes.json`. Muốn đổi màu hay thêm bộ mới, sửa tệp JSON này.
- `python3 scene.py phong 1 36 all 0.1` dựng một cảnh (`phong`, `studio`, `pho`, `vuon`, `san`, `cho`, `phaohoa`, `truoc`), chép kết quả vào `fin/`.
- `python3 khan.py dong '#1a3f86' dong-lam`, `python3 khan.py man '#c8130f' man-do`, `python3 de.py`.
- `python3 assets.py` nén sang WebP.
