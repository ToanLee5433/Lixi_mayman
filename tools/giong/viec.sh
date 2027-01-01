#!/usr/bin/env bash
# Việc cần làm ở lần đẩy mã này. Kết quả nằm trong ra/, tải về từ trang Actions.
set -euo pipefail
python tools/giong/so.py luu
python tools/giong/tao.py
python tools/giong/so.py so
# Gom tệp tiếng và bảng mốc để tải về một lượt.
mkdir -p ra/tep/art
cp -r art/giong ra/tep/art/
cp bai-giong-moc.js phao-giong-moc.js giong-co.js ra/tep/
