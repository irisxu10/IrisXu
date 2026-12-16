"""Digital Heritage — build every public derivative from the surviving documentation.

Inputs (outside the repo, never modified):
  EMB  images embedded in "Digital Heritage.pdf", extracted losslessly with extract.swift
  REN  the four PDF pages rendered at 4x (6348 x 2248) with render.swift
Outputs: ../../{images,process,archive,interaction}/

Only crop, resize and light sharpening. No generative fill, no colour grading.
Archive pages 2 and 4 get solid privacy masks *before* downscaling (see SOURCE-AUDIT.md §4).
Run: python -I build_assets.py <EMB dir> <REN dir>
"""
import base64, glob, json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

EMB, REN = sys.argv[1], sys.argv[2]
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))


def emb(name):
    return Image.open(glob.glob(f'{EMB}/{name}-*.png')[0]).convert('RGB')


def crop(im, x0, y0, x1, y1):
    W, H = im.size
    return im.crop((round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)))


def save(im, rel, widths=(2400, 1200), q=82):
    os.makedirs(os.path.dirname(f'{OUT}/{rel}'), exist_ok=True)
    stem, _ = os.path.splitext(rel)
    for i, w in enumerate(widths):
        t = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if t is not im:
            t = t.filter(ImageFilter.UnsharpMask(radius=0.6, percent=40, threshold=2))
        path = f'{OUT}/{stem}.jpg' if i == 0 else f'{OUT}/{stem}-{w}.jpg'
        t.save(path, 'JPEG', quality=q, optimize=True, progressive=True)
        print(f'{os.path.relpath(path, OUT):48s} {t.width}x{t.height} {os.path.getsize(path)//1024} KB')


# ---------------------------------------------------------------- installation photographs
save(crop(emb('p1-Fm1_Im2'), 0, .305, 1, .88), 'images/room-projection.jpg')           # cover photo, 2.3:1: wall + headset both visible; no person
save(emb('p4-Im59'), 'images/room-lines.jpg')                                             # wall + headset + sensor
save(crop(emb('p4-Im58'), 0, 0, .535, 1), 'images/shadow.jpg', (1600, 900))               # shadow in projection; face excluded
save(crop(emb('p4-Im60'), .12, .30, 1, .86), 'images/headset-hands.jpg', (1600, 900))     # hands lifting the headset
for n, key in (('point', 'p4-Im54'), ('fist', 'p4-Im55'), ('open', 'p4-Im56'), ('flat', 'p4-Im57')):
    save(crop(emb(key), 0, .10, .62, .97), f'images/gesture-{n}.jpg', (1200, 700))      # hand + sensor + wall; ends before the face

# ---------------------------------------------------------------- process
scans = {'working': 'p3-Fm36_Im17', 'home': 'p3-Fm36_Im16', 'outdoor': 'p3-Fm36_Im25'}
for k, v in scans.items():   # remove the scan-app status bar, title/date line and toolbar
    save(crop(emb(v), .02, .115, .98, .855), f'process/scan-{k}.jpg', (1200,))
for k, v in {'working': 'p3-Fm36_Im37', 'home': 'p3-Fm36_Im19', 'outdoor': 'p3-Fm36_Im20'}.items():
    save(emb(v), f'process/td-{k}.jpg', (1200,))
for k, v in {'home': 'p4-Im43', 'working': 'p4-Im44', 'outdoor': 'p4-Im49'}.items():
    save(emb(v), f'process/vr-{k}.jpg', (1600, 800))
save(emb('p3-Fm36_Im34'), 'process/unity-outdoor.jpg', (1400,))
save(emb('p4-Im47'), 'process/blender-model.jpg', (1400,))
save(emb('p4-Im48'), 'process/td-lines.jpg', (1400,))
for k, v in {'a': 'p4-Im61', 'b': 'p4-Im45', 'c': 'p4-Im46'}.items():
    save(emb(v), f'process/projection-{k}.jpg', (1600, 800))
save(emb('p3-Fm36_Im15'), 'process/sketch-room.jpg', (1400,))

# ---------------------------------------------------------------- archive (pages), privacy masks first
try:
    FONT = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 64)
    FONT_S = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 46)
except OSError:
    FONT = FONT_S = ImageFont.load_default()

def page(n):
    return Image.open(f'{REN}/page-{n}.png').convert('RGB')

def box(d, im, x0, y0, x1, y1, fill):
    W, H = im.size
    d.rectangle((x0 * W, y0 * H, x1 * W, y1 * H), fill=fill)

def ell(d, im, x0, y0, x1, y1, fill):
    W, H = im.size
    d.ellipse((x0 * W, y0 * H, x1 * W, y1 * H), fill=fill)

def label(d, im, x, y, text, fill, font=FONT):
    W, H = im.size
    d.text((x * W, y * H), text, fill=fill, font=font)

p2 = page(2); d = ImageDraw.Draw(p2)
card = p2.getpixel((int(.30 * p2.width), int(.60 * p2.height)))           # interview card fill
mint = (140, 245, 207)
# interview portraits (circles) + name/age lines -> Participant A–D
for (cx0, cx1), (ny0, ny1), (nx0, nx1), (py0, py1), tag in (
        ((.208, .2425), (.530, .565), (.243, .344), (.526, .616), 'Participant A'),
        ((.401, .4355), (.530, .565), (.435, .523), (.526, .616), 'Participant B'),
        ((.208, .2425), (.630, .665), (.243, .346), (.627, .718), 'Participant C'),
        ((.401, .4355), (.630, .665), (.435, .549), (.627, .718), 'Participant D')):
    ell(d, p2, cx0, py0, cx1, py1, (34, 36, 35))
    box(d, p2, nx0, ny0, nx1, ny1, card)
    label(d, p2, nx0 + .001, ny0 + .004, tag, mint)
# personas: whole blocks (avatar, name, age, hobby, and the name inside the paragraph)
box(d, p2, .209, .790, .592, .960, (0, 0, 0))
label(d, p2, .215, .835, 'Persona 1 — not reproduced (privacy).', (110, 190, 160), FONT_S)
label(d, p2, .215, .865, 'See the research synthesis profile on the project page.', (110, 190, 160), FONT_S)
box(d, p2, .598, .088, .990, .236, (0, 0, 0))
label(d, p2, .604, .130, 'Persona 2 — not reproduced (privacy).', (110, 190, 160), FONT_S)

p4 = page(4); d = ImageDraw.Draw(p4)
wall = (196, 186, 174)
for b in ((.558, .808, .587, .877), (.671, .798, .707, .864),               # Showcase 2, 3
          (.814, .498, .858, .577), (.944, .498, .9825, .587),             # right column, row 1
          (.822, .762, .861, .857), (.937, .783, .981, .862)):             # right column, row 2
    box(d, p4, *b, wall)

for n, im in ((1, page(1)), (2, p2), (3, page(3)), (4, p4)):
    save(im, f'archive/page-{n}.jpg', (2400, 800), q=80)

# ---------------------------------------------------------------- interaction data: points sampled from the final VR stills
rng = np.random.default_rng(7)
scenes = []
for key, name in (('p4-Im49', 'outdoor'), ('p4-Im43', 'home'), ('p4-Im44', 'working')):   # most legible scene first
    im = emb(key); im = im.resize((480, round(480 * im.height / im.width)), Image.LANCZOS)
    a = np.asarray(im).astype(np.float32) / 255
    lum = a @ np.array([.2126, .7152, .0722])
    w = np.clip(lum - .06, 0, None) ** 1.3
    w = w.ravel() / w.sum()
    N = 5200
    idx = rng.choice(w.size, N, replace=False, p=w)
    ys, xs = np.divmod(idx, im.width)
    jx = (xs + rng.random(N)) / im.width
    jy = (ys + rng.random(N)) / im.height
    depth = np.clip(.5 + (lum.ravel()[idx] - lum.mean()) * .9 + (jy - .5) * .45 + rng.normal(0, .07, N), 0, 1)
    col = (a.reshape(-1, 3)[idx] * 255).round()
    packed = np.stack([jx * 255, jy * 255, depth * 255, col[:, 0], col[:, 1], col[:, 2]], 1).round().clip(0, 255).astype(np.uint8)
    scenes.append({'name': name, 'aspect': round(im.width / im.height, 4), 'n': N,
                   'points': base64.b64encode(packed.tobytes()).decode()})
os.makedirs(f'{OUT}/interaction', exist_ok=True)
with open(f'{OUT}/interaction/clouds.json', 'w') as f:
    json.dump({'source': 'Sampled from the three final VR scene stills in the surviving documentation (page 4). x, y, depth, r, g, b as uint8.',
               'scenes': scenes}, f, separators=(',', ':'))
print('interaction/clouds.json', os.path.getsize(f'{OUT}/interaction/clouds.json') // 1024, 'KB')
