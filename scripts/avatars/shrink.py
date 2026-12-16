# Run: python3 shrink.py <png dir>. Squeezes rendered avatar PNGs to a 256-colour palette (flat art loses nothing
# you can see), so the hundreds of traveller skin pictures stay small in the app bundle.
import os, sys
from PIL import Image

d = sys.argv[1]
before = after = 0
for n in sorted(os.listdir(d)):
    if not n.endswith('.png'):
        continue
    p = os.path.join(d, n)
    before += os.path.getsize(p)
    im = Image.open(p).convert('RGB')
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(p, optimize=True)
    after += os.path.getsize(p)
print(f'{before // 1024} KB -> {after // 1024} KB')
