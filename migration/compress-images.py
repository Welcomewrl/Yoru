# migration/compress-images.py — shrink imported raster images for the web.
# Usage: python migration/compress-images.py public/images/blogupon
from pathlib import Path
import sys

from PIL import Image

root = Path(sys.argv[1] if len(sys.argv) > 1 else 'public/images/blogupon')
MAX_WIDTH = 1600

for path in sorted(root.rglob('*')):
    if not path.is_file():
        continue
    before = path.stat().st_size
    image = Image.open(path)
    if image.width > MAX_WIDTH:
        ratio = MAX_WIDTH / image.width
        image = image.resize((MAX_WIDTH, int(image.height * ratio)), Image.LANCZOS)
    if path.suffix.lower() in ('.jpg', '.jpeg'):
        image.convert('RGB').save(path, 'JPEG', quality=82, optimize=True, progressive=True)
    else:
        image.save(path, 'PNG', optimize=True)
    print(f'{path.as_posix()} {before / 1048576:.1f}MB -> {path.stat().st_size / 1024:.0f}KB')
