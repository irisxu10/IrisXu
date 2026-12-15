# Adaptive Surfaces

A banknote series shaped by how living surfaces respond to their environments.
Five denominations, five reptiles, one engraved line system.

| Note | Species | Phrase | Habitat → behaviour |
|---|---|---|---|
| 1 | Turtle | Shield. Endure. Survive. | seabed under caustic light → current **deflects** around the shell |
| 5 | Thorny Devil | Collect. Channel. Sustain. | red desert under hard sun → lines **channel** into the grooves |
| 10 | Chameleon | Sense. Shift. Blend. | canopy in broken light → colour **shifts** region by region |
| 20 | Gecko | Hold. Release. Move. | vertical stone at night → lines **grip** the contact, then release |
| 100 | Snake | Shed. Renew. Grow. | low ground in cool light → the surface **sheds** a ghost layer |

The banknotes are Iris's final artwork (see `assets/source/README.md`). The
site never alters them.

Plain HTML / CSS / JavaScript, no build step, no dependencies. The only
external request is Google Fonts (Cormorant Garamond, Jost, IBM Plex Mono);
without a connection the type falls back to system serif / sans / mono.
Opens from the file system. A local tag `pitch-v1` marks the earlier
pitch version.

## Run

Open `index.html` in Chrome, Safari or Firefox, or serve the folder:

```sh
cd "other works/adaptive-surfaces" && python3 -m http.server 8000   # → http://localhost:8000/
```

## Page

Opening → System → 1 Turtle → 5 Thorny Devil → 10 Chameleon → 20 Gecko →
100 Snake → Series → Compare → Security → Final specimens → End.

Each chapter is one scroll-driven sequence: field · approach · surface ·
behaviour · translation · specimen (the real note prints in) · inspection.

## Presenting

| Action | Input |
|---|---|
| Move through the story | scroll |
| Next / previous stop | → · PageDown / ← · PageUp (clickers work without setup) |
| Home · last stop | Home or Esc · End (Esc first leaves an inspection mode) |
| Full screen | F |
| Start at a stop | `index.html#5` (stops are numbered from 1) |
| Inspection (on the specimen) | 1 Look · 2 Surface · 3 Tilt · 4 Light · 5 Front/Back |
| Tilt | drag across the note, ← → or the slider |
| Light | press and hold on the note; with keyboard or touch, press 4 again to hold |
| Detail view (series, compare, specimens) | click a note · ← → other sides · + / − zoom 1 : 1 · Esc |

## Structure

```
index.html
css/  tokens · typography · base · chapter · series
js/   content.js    all words, note data, measured feature positions, compare/security regions
      field.js      the engraved field: one line system, habitat → banknote (LOCK)
      habitats.js   per-species terrain, light, biological surface, behaviour, palette (CHANGE)
      site.js       nav, system list, opening field, tone, stops, keys
      chapter.js    chapter controller: story, behaviour, print pass, inspection
      series.js     series, compare, security, final specimens, detail view
assets/specimen/<id>/   web derivatives of the final artwork (assets/README.md)
tools/extract-notes.swift  renders the notes from the print file
docs/              audit, gecko sprint, gecko gate, review screenshots
```

### Tuning

| What | Where |
|---|---|
| Phase words, timing, chapter length | `AS.chapter` in `js/content.js` |
| Camera per phase, behaviour/print timing | `CAM`, `stateAt()` in `js/chapter.js` |
| Terrain, light, biological surface, palette, behaviour | `AS.habitats.<id>` in `js/habitats.js` |
| Line spacing, weights, guilloché | `build()` in `js/field.js` |
| Watermark / thread / windows / tactile / eye positions | `AS.notes[i].features` in `js/content.js` |

## Security language (conservative)

Named on screen only by category: watermark area, security thread and windows,
tactile marks, security linework, denomination. TILT and LIGHT are examination
metaphors; no production process (intaglio, UV, hologram, OVI, microtext…) is
claimed.

## Accessibility & performance

- Keyboard for every interaction; pointer, touch and keyboard paths are equivalent.
  The detail view is a native `<dialog>` and returns focus on close.
- `prefers-reduced-motion`: each phase becomes a discrete state; no ambient motion.
- Canvases render only when something changes and only while on screen. Ambient
  habitats (turtle, chameleon, snake) move at 24 fps for 9 s after input, then stop.
- Note images lazy-load just before their chapter; srcset 960w / 1600w.
