# Đổi ảnh PNG do tro.py dựng thành webp trong art/3d: python3 tro-webp.py <thư mục PNG>
import glob, os, sys
from PIL import Image
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'art', '3d')
def crop(i):
    return i.crop(i.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
def pad(i, w, h, fill=.96):
    k = min(w * fill / i.width, h * fill / i.height); i = i.resize((round(i.width * k), round(i.height * k)), Image.LANCZOS)
    o = Image.new('RGBA', (w, h)); o.paste(i, ((w - i.width) // 2, (h - i.height) // 2)); return o
def save(i, name, q=82):
    i.save(f'{out}/{name}.webp', quality=q, method=6, alpha_quality=85, use_sharp_yuv=True)
for path in sorted(glob.glob(src + '/*.png')):
    name = os.path.basename(path)[:-4]; i = Image.open(path).convert('RGBA')
    # q-* và n-* giữ nguyên khung: trò Gộp quả tính chỗ va chạm theo khung này, ba nét mặt phải khớp nhau.
    if name.startswith(('q-', 'n-')): save(i, name)
    elif name == 'h-bat': save(pad(crop(i), 448, 292), name)
    elif name == 'h-mam': save(pad(crop(i), 840, 285, 1), name)
    else: save(pad(crop(i), 320, 320), name)
# Mặt dê trong các trò dùng chung với trang chủ.
save(pad(crop(Image.open(out + '/dau-cool.webp').convert('RGBA')), 320, 320), 'h-de')
