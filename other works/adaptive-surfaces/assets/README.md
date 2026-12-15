# Assets

| Folder | Contents | Shipped |
|---|---|---|
| `specimen/<id>/` | Iris's final banknote artwork, web derivatives | yes |
| `source/` | README only: where the print file lives and how the derivatives are made | — |
| `source-reference/` | README only: no external imagery is used | never |

`<id>` is `turtle`, `thorny`, `chameleon`, `gecko` or `snake`.

## Files per species

| File | Size | Used in |
|---|---|---|
| `front-master.jpg`, `back-portrait-master.jpg` | 2998 px | Detail view at 1 : 1, SURFACE loupe |
| `front.jpg`, `back.jpg` | 1600 px | chapter specimen and inspection (srcset 1600w) |
| `front-960.jpg`, `back-960.jpg` | 960 px | the same, smaller screens (srcset 960w); compare and security crops |
| `*-420.jpg` | 420 px | series overview, specimen gallery thumbnails |
| `back-*` | — | the back turned 90° anticlockwise, as it lies on the sheet |
| `back-portrait-*` | — | the back upright, as designed |

All notes are **1.75 : 1** (`AS.ASPECT`). Paths are defined once in
`js/content.js` → `art(id)`. The artwork is never altered by the site: no
recolouring, cropping into the design, or overlays except during inspection.

Feature positions (watermark area, thread and its windows, tactile marks, eye)
were measured on the artwork and are set per note in `AS.notes[i].features`.
