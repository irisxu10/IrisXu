# Assets: replaceable slots

The site works with **no files here**: every slot falls back to a quiet
placeholder or to the procedural engraving. To drop in artwork, use the exact
path. Paths are defined once in `js/content.js` → `slots(id)`.

`<id>` is `turtle`, `thorny`, `chameleon`, `gecko` or `snake`.

| Folder | Kind | Shipped |
|---|---|---|
| `source-reference/` | research photos and scans with licence notes ([README](source-reference/README.md)) | **never** |
| `derived-environment/` | redrawn or engraved habitat material, if any replaces the procedural field | yes |
| `species/<id>/` | biological surface: macro, eye, skin | yes |
| `specimen/<id>/` | Iris's approved note masters: front and back | yes |
| `security/<id>/` | security-feature artwork used in inspection | yes |
| `preview/` | thumbnails or social previews | yes |

## Slots per species

| Slot | Path | Used in |
|---|---|---|
| Front | `specimen/<id>/front.png` | specimen → INSPECT (LOOK, SURFACE, TILT, LIGHT) |
| Back | `specimen/<id>/back.png` | FRONT / BACK |
| Animal macro | `species/<id>/macro.jpg` | reserved (biological surface reference) |
| Eye | `species/<id>/eye.jpg` | reserved |
| Watermark | `security/<id>/watermark.png` | LIGHT: watermark area, visible only against light |
| Security thread | `security/<id>/thread-01.png` … `thread-05.png` | TILT: five discrete frames, tall and narrow, transparent |
| Wave | `security/<id>/wave.svg` | reserved |
| Guilloché | `security/<id>/guilloche.svg` | reserved |
| Micro-pattern | `security/<id>/micro-pattern.svg` | reserved |
| Tactile | `security/<id>/tactile.svg` | SURFACE: tactile marks (positions provisional) |
| Secondary detail | `security/<id>/detail.png` | reserved |

Notes are shown at **2.1 : 1**. An approved front/back **replaces** the generated
specimen on that face (it is not layered under it).

Feature positions (thread, watermark area, tactile marks) are **placeholders**.
`AS.featureLayout` in `js/content.js` sets the defaults. To align them to a master,
measure each feature on the artwork, as percentages of width and height, and set:

```js
// in AS.notes, on the note
features: { status: 'aligned', thread: { x, w }, watermark: { x, y, w, h }, tactile: [{ x, y }, …] }
```

Until `status` is `'aligned'`, the labels on screen say "placeholder position".

Only features documented for the project are named on screen: windowed
security thread, watermark area, tactile marks, guilloché / security
linework, micro-pattern language, denomination hierarchy and front / back.
No other security claims are made.
