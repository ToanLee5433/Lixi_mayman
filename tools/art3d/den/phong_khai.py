# Phông Khải LXGW WenKai TC (giấy phép tự do OFL) để viết chữ Hán lên biển, cuốn thư, câu đối.
# Phông chỉ nằm trên máy dựng, không đưa vào kho mã, web chỉ tải ảnh đã vẽ. Tải LXGWWenKaiTC-Regular.ttf ở
# https://github.com/google/fonts/tree/main/ofl/lxgwwenkaitc rồi đặt biến môi trường PHONG_KHAI = đường dẫn tệp phông.
import os
from PIL import Image, ImageDraw, ImageFont


def phong(co):
    duong = os.environ.get('PHONG_KHAI')
    if not duong or not os.path.isfile(duong):
        raise SystemExit('Thiếu phông: đặt biến môi trường PHONG_KHAI trỏ tới LXGWWenKaiTC-Regular.ttf (xem phong_khai.py)')
    return ImageFont.truetype(duong, co)


def mat_chu(chu, cho, khung, cao, dam, k=3):
    """Mặt nạ trắng trên đen cỡ khung: chữ thứ i đặt giữa điểm cho[i], cỡ cao điểm ảnh, nét đắp thêm dam."""
    w, h = khung
    im = Image.new('L', (w * k, h * k), 0)
    d = ImageDraw.Draw(im)
    f = phong(int(cao * k))
    for c, (x, y) in zip(chu, cho):
        d.text((x * k, y * k), c, font=f, fill=255, anchor='mm', stroke_width=int(dam * k), stroke_fill=255)
    return im.resize((w, h), Image.LANCZOS)
