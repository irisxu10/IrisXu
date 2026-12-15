# Source artwork — not copied here

The banknotes on the site are rendered from Iris's final print file. The file
itself (86 MB) is **not** stored in the web folder and is never modified.

| | |
|---|---|
| File | `~/Desktop/XX_Oberthur [5bankbotes].pdf` |
| SHA-256 | `f776477047bba89ba576f0078eab9d6d378ffa2b782bc08794f1ecab3321d135` |
| Size | 85,953,942 bytes, 5 pages |
| Page → note | 1 Gecko (20) · 2 Snake (100) · 3 Thorny Devil (5) · 4 Turtle (1) · 5 Chameleon (10) |
| Layout per page | front (landscape, 378 × 216 pt) above the back (upright, 216 × 378 pt) |

## Rebuilding the web files

```sh
# 1. lossless extraction, scale 8 → 2998 × 1713 px per side (PNG, in a scratch folder)
swift tools/extract-notes.swift "$HOME/Desktop/XX_Oberthur [5bankbotes].pdf" /path/to/scratch 8

# 2. web derivatives, each made directly from the lossless PNG (never from another JPEG)
#    <side>-master.jpg  full size, q90   (Detail view 1:1, SURFACE loupe)
#    <side>.jpg         1600 px,  q86    (chapter specimen, srcset 1600w)
#    <side>-960.jpg     960 px,   q84    (srcset 960w)
#    <side>-420.jpg     420 px,   q82    (thumbnails)
#    e.g.  sips -s format jpeg -s formatOptions 86 -Z 1600 front.png --out front.jpg
```

Sides per species (`assets/specimen/<id>/`): `front`, `back` (the back turned 90°
anticlockwise, as it lies on the sheet) and `back-portrait` (upright, as designed).
