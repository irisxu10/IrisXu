"""Digital Heritage: the homepage Archive image (archive/homepage-hero.jpg, 3:2).

Source: the cover photograph embedded in page 1 of the original documentation
(the installation room: the line projection on the wall, the headset and the
sensor on the plinth; no person in frame). Extract it as for build_assets.py,
then: python -I build_homepage_hero.py <emb dir> <out dir>

The crop drops the ceiling and the empty wall above the projection and keeps
the whole projection and the plinth, so the headset reads at card size.
"""
import sys
from pathlib import Path
from PIL import Image

emb, out = Path(sys.argv[1]), Path(sys.argv[2])
im = Image.open(emb / "p1-Fm1_Im2-4032x3024.png").convert("RGB")
BOX = (150, 664, 3690, 3024)  # 3540 x 2360 = 3:2
im = im.crop(BOX).resize((2100, 1400), Image.LANCZOS)
out.mkdir(parents=True, exist_ok=True)
im.save(out / "homepage-hero.jpg", quality=86, optimize=True, progressive=True)
print(out / "homepage-hero.jpg", im.size)
