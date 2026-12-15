# Adaptive Surfaces — Living Engraving (Gecko master prototype)

A banknote system shaped by how living surfaces respond to their environments.
Five denominations, five reptiles, one engraved line system:

| Note | Species | Strategy | Status |
|---|---|---|---|
| 1 | Sea Turtle | Protection | in development |
| 5 | Thorny Devil | Collection | in development |
| 10 | Chameleon | Camouflage | in development |
| **20** | **Gecko** | **Grip** | **built — master prototype** |
| 100 | Snake | Transformation | in development |

Plain HTML / CSS / JavaScript with no build step and no dependencies. Opens from
the file system. The pitch version is tagged `pitch-v1` (local tag).

## Run

Open `index.html` in Chrome or Safari, or run `python3 -m http.server 8000`.

## Presenting

| Action | Input |
|---|---|
| Move through the story | scroll (scroll changes the scale of observation and drives the translation) |
| Next / previous stop | → · PageDown / ← · PageUp (clickers work without setup) |
| Home · last stop | Home or Esc · End (Esc first leaves an inspection mode) |
| Full screen | F |
| Start at a stop | `index.html#5` (stops are numbered from 1) |
| Inspection modes (on the specimen) | 1 Look · 2 Surface · 3 Tilt · 4 Light · 5 Front/Back |
| Tilt | drag across the note, ← → or the slider |
| Light | press and hold on the note; with keyboard/touch press 4 again to hold |

Stops: 1 opening · 2 index · 3–9 Gecko (field, approach, surface, behaviour,
translation, specimen, inspect) · 10 series · 11 closing.

## Structure

```
index.html
css/  tokens · typography · base · placeholders · chapter · series
js/   content.js    all words, slots, phases, feature positions
      image.js      replaceable image slot (placeholder when missing)
      field.js      THE ENGRAVED FIELD — one line system, habitat → banknote (LOCK)
      habitats.js   per-species terrain, light, biological surface, palette (CHANGE)
      site.js       nav, index, series, opening field, stops, keys
      chapter.js    species chapter controller (story, grip, inspection)
assets/            replaceable slots — see assets/README.md
docs/              01-audit.md · 02-gecko-sprint.md · 03-gecko-visual-gate.md
                   baseline/ · after/ · review/gecko-gate/
```

### The one idea

Every pixel on the chapter stage is the same set of horizontal engraved lines.

- **Natural**: lines ride the wall's relief and swell where light catches the stone.
  In shadow they thin to nothing.
- **Contour**: the same lines terrace into measured steps.
- **Engraved**: inside the note band they resolve into interlaced guilloché that still
  carries the wall's relief and the foot's pads.
- **Specimen**: the same paths are printed in ink on paper by a left → right pass.

No crossfades and no photo → vector switch.

### Tuning (all in one place)

| What | Where |
|---|---|
| Phase words, timing (`at`), chapter length | `AS.chapter.gecko` in `js/content.js` |
| Camera (scale per phase) | `CAM` in `js/chapter.js` |
| Foot / pads / translation / printing timing | `stateAt()` in `js/chapter.js` |
| Light pool, terrain, foot, palette | `AS.habitats.gecko` in `js/habitats.js` |
| Line spacing, weights, guilloché amplitude | `build()` in `js/field.js` |
| Grip feel (attach / release ms) | `AS.Contacts` options in `js/chapter.js` |
| Thread / watermark / tactile positions (provisional) | `AS.featureLayout` in `js/content.js` |

## Final artwork hierarchy

- WORLD / TRANSLATION: the procedural environmental engraving.
- SPECIMEN / LOOK: **Iris's approved master is authoritative**. When
  `assets/specimen/<id>/front.png` or `back.png` exists, it *replaces* the generated
  face. It is printed in by the same pass, and LIGHT and SURFACE act on it. The
  "provisional" caption is dropped for that face.
- Feature positions (thread, watermark area, tactile marks) are **placeholders**. They are
  set per note from the masters via `AS.notes[i].features` (see `js/content.js`) and stay
  labelled "placeholder position" until marked `status: 'aligned'`.

## Security language (conservative)

Named on screen only: windowed security thread, watermark area, tactile marks
(positions provisional), guilloché / security linework, micro-pattern language,
denomination hierarchy, front / back. Nothing else is claimed.

## Accessibility & performance

- Keyboard for every interaction. Pointer, touch and keyboard paths are equivalent.
- `prefers-reduced-motion`: each phase becomes a discrete state, with no tweens.
- Canvases have text descriptions.
- Canvases render only when something changes and only while on screen; nothing loops when idle.
