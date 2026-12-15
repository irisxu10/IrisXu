# Phase 2–3: Living Engraving world system + Gecko master prototype

Status: **Gecko built and verified. The other four species are not built.** This report
stops for Iris's review, as the brief asks. Nothing is committed, pushed or deployed.

---

## 1. Phase 2: world system, summary

The horizontal pitch world (lerp camera, four parallax layers, photo-to-note
column crossfades, floating family, exploded layers) has been replaced in place.
There is no parallel codebase. The pitch build is recoverable from the local tag
`pitch-v1`.

- **One engine (LOCK)**: `js/field.js`. A single set of horizontal engraved lines is
  the habitat, the biological surface, the translation and the banknote. Each line
  rides the habitat's height field. Its width is the light it catches, and it thins
  to nothing in shadow.
- **One habitat per species (CHANGE)**: `js/habitats.js`. Each habitat sets the terrain,
  the light pool, an optional biological surface (SDF) and a palette.
- **Native vertical scroll**: each chapter is a tall section with a sticky stage.
  Scroll changes the *scale of observation* and drives the translation front. There is
  no camera float.
- **Five layers per chapter**: atmosphere (ground and light pool, grain), habitat
  material (terrain and cracks), biological surface (the foot inside the same lines),
  engraved translation (contour → guilloché) and banknote (the same paths printed on paper).
- **Realism progression**: field ≈ 70/30 (relief-led lines), surface ≈ 50/50,
  translation ≈ 20/80, specimen ≈ 10/90.
- **Black/ivory rhythm**: WORLD (dark chapters) and ARTIFACT (ivory index, series,
  closing) are joined by 34vh tonal `shift` gradients. The nav tone follows the
  section beneath it, with no hard theme switch.
- **Page order**: opening → index (denomination order 1 · 5 · 10 · 20 · 100) →
  Gecko chapter → series → closing. The nav shows 01–05. Undeveloped species are
  marked *In development* and are not links.

## 2. Gecko references used

The Gecko chapter is **procedural only**, with no photographs. It reconstructs:

- a dry vertical stone wall at night: large forms, grain, long fractures and micro-cracks;
- one localised directional light;
- the underside of a gecko foot: palm, five splayed toes, expanded toe pads with
  transverse lamellae, and the start of the limb. It is not a full-body portrait.

The basis for each is listed in `assets/source-reference/README.md`, with a
collection list for Iris to verify against her own references.

## 3. External references and licensing

**No external images were downloaded, hotlinked or shipped.** None are used as
temporary references either. `assets/source-reference/` defines how to log any
future reference (file · URL · author · licence · date · use). It also keeps
REFERENCE SOURCE / DERIVED VISUAL / PUBLIC PRODUCTION ASSET apart.

## 4–8. Interactions, verdicts carried out (numbering from `01-audit.md`)

**4 · Kept**
- Presenting stops: →/PageDown, ←/PageUp, Home, End, Esc, F, `#n`. Clickers still work.
- Home title.
- Printing-pass wipe (`.pass`), now used for every caption.
- Keys 1–n for inspection modes.
- `AS.image()` slots.
- Reduced motion.
- The text-haze principle, now built into the engine as quiet zones.

**5 · Re-skinned**
- The progress line became the persistent nav (*Adaptive Surfaces · 01–05 · System*).
- The denomination picker became direct access from the index and the nav.
- LIGHT: the dimmed-screen veil was replaced by transmitted light. The surround falls
  away, the paper glows from the pointer's position, and the watermark area and the
  continuous thread appear.

**6 · Re-behaved**
- Camera travel became native scroll as a change of scale.
- Photo → note crossfade became the translation front (stone → contour → guilloché → print).
- The family fly-in became an aligned series grid.
- The FLIP `rotateY` card became FRONT / BACK: an orthographic turn of one sheet, with
  an edge-on paper-thickness line.
- TOUCH became SURFACE, a raking light that widens line weight. The radar pulses are gone.
- TILT now moves only the windowed thread through 5 frames. The whole-note tilt is gone.
- Fade-up reveals became printing passes.

**7 · Simplified**
- The four parallax speeds became one field.
- The biology → security rows: the endless pulse is removed. The content now sits in
  this report and the README, not on stage (the "one idea per viewport" rule).
- The iridescent thread motif appears only in TILT.

**8 · Removed**
- Strip hover lift/dim.
- Exploded *Explore layers* stack.
- Ring cursor and pulses.
- Whole-note tilt.
- Drop-shadowed floating cards.
- Animated gradients.
- Curve wallpaper.
- Tiled SVG micro-patterns.
- Unsupported claims: raised numeral, intaglio text, raised species motif, edge marks,
  the "Anima" thread name and see-through register.

## 9. Plastic elements removed

- Drop shadows.
- Rounded floating cards.
- 3D layer stack.
- Pulsing rings.
- Spring/overshoot easing (all motion is now exponential or cubic in-out, never overshooting).
- Glow gradients.
- Generic hover dimming.
- Infinite loops.
- Hatched placeholder boxes: placeholders are now silent or paper-density.

## 10–15. The Gecko chapter

**10 · Field.** A night wall at landscape scale. One lamp from upper centre-right.
Most of the wall is negative space. Cracks cut the lines.
After: `docs/after/03-gecko-field.jpg`.

**11 · Material.** On approach (zoom ×1 → ×3.3), grain and two scales of fracture
resolve in the same lines. Shading comes from the light direction: lines facing the
lamp swell, and lines facing away vanish.

**12 · Biological surface.** The foot *emerges inside the line field*. It is not
layered on top: lines bulge over the pads, and the lamellae become fine transverse
ripples. A two-level engraved outline marks the edge and fades once translation begins.

**13 · Grip** (GRIP · ATTACH · HOLD).
- **Attach**: lines near a contact gather toward it, with a 220ms exponential attach.
- **Stretch**: at most 1.5 line gaps, then the lines resist.
- **Hold**: the contact holds while the pointer stays within its radius.
- **Release**: 700ms after the pointer leaves, with no spring.
- During the behaviour phase the five toe pads attach on their own. The visitor can take
  hold anywhere on the wall: mouse movement, touch and hold, or a press.

**14 · Translation.** A left → right printing pass. Behind the front:
1. the lines terrace into contours (measured);
2. inside the note band they resolve into an interlaced guilloché;
3. a second, counter-phase family is born inside the band.

The guilloché **keeps the wall's relief and the toe pads**: amplitude is lowered and
relief is carried through. Light still sets line weight. Outside the band the wall
stays at the contour state. Colour moves white → teal-contour → teal/violet engraving.
There is no opacity crossfade.

**15 · Banknote emergence.** The same paths are printed in ink (teal `inkA`,
violet `inkB`) on paper by a second left → right pass inside the note rectangle.
The surround falls to about 14%. Everything is labelled **"Provisional specimen ·
final artwork pending"**: no final banknote art is faked, and the specimen is the
engraving itself, not a mock note.

## 16–20. Inspection

| Mode | Behaviour | Input |
|---|---|---|
| **16 · LOOK** | the provisional specimen, with ID and behaviour line | 1 |
| **17 · SURFACE** | a raking light widens line weight under the pointer; tactile marks are shown (positions provisional) | 2; move or drag |
| **18 · TILT** | only the windowed thread changes, across 5 discrete frames; the note never tilts | 3; drag, ← →, slider |
| **19 · LIGHT** | transmitted light from the pointer; the watermark area appears and the thread becomes continuous | 4; press and hold, or press 4 / the Light button again to hold |
| **20 · FRONT / BACK** | one sheet turns orthographically (1.5s in-out). The back is mirrored, with inks swapped. Edge-on you see paper thickness. No `rotateY` card. | 5; tap the note |

Esc returns to LOOK (and to the front). A second Esc goes home.

## 21. Mobile (redesigned, not compressed)

- The note is 90% of the width and higher on screen. Mode buttons wrap with 44px targets.
- The nav collapses to *current chapter · Index*.
- The hint becomes "Touch and hold the surface".
- In the series, the built Gecko note leads full width and the four in-development
  formats sit in a 2 × 2 grid.
- The opening line reflows freely.
- At ≤ 760px only one label shows at a time on the note.
- Checked at 390 and 320 with no horizontal overflow (`scrollWidth == innerWidth`) and no collisions.

## 22. Reduced motion

Progress snaps to one representative state per phase. Captions print instantly. Contacts
attach and release instantly. FRONT/BACK cuts between faces. All CSS transitions are
0.01ms. Stops use instant scroll.

## 23. Keyboard

- Stops: → ← PageUp PageDown Home End Esc F.
- Inspection modes: 1–5.
- TILT: ← → (captured, so the page does not move; PageUp/PageDown still navigate) and a focusable range.
- LIGHT: key 4 toggles the hold.
- Esc steps back out of a mode.
- `:focus-visible` amber outline. Skip link. `aria-live` on the phase caption and the inspection note.

## 24. Three weakest qualities (after the first full render)

1. **Wallpaper and scanlines.** Every line kept a 0.08px hairline floor and the light
   pool was broad, so the whole screen read as a uniform scanline texture with no
   darkness.
2. **The translation lost the environment.** The guilloché amplitude (±2.25 line gaps)
   swamped the relief, so the engraved band and the specimen became a generic wave screen.
   Thin dashed artefact lines were also left outside the band.
3. **Text legibility and foot composition.**
   - Captions and nav sat on dense bright lines.
   - Two toes overlapped into a blob, and the limb was too long.
   - The series thumbnail aliased into static.

## 25. Fixes

1. No width floor. Brightness is curved (B^1.3) and cracks cut harder. The light pools are
   smaller and directional (gecko r .46 → .36; opening r .5 → .40 from the upper right).
   Line gap 6–9.5px.
2. Guilloché amplitude is down to 1.15 gaps. Relief is carried into both engraved families
   (0.95 × relief), and engraved width follows light. Outside the note band the lines stop at
   contour, which removes the artefacts. The toe pads are now legible inside the printed note.
3. **Quiet zones**: line weight drops to 12% around the nav, chapter head, caption, hint and
   opening text, like the clear cartouche an engraver leaves. The toes are re-fanned
   (−168° … −12°, pad r .24) and the limb shortened. The thumbnail is rendered at its own
   scale with high-quality smoothing.

Fixes found while verifying interactions:
- The specimen's DOM layer was swallowing pointer events, so LIGHT, SURFACE and TILT
  drag did nothing. Listeners moved to the stage.
- The watermark label collided with the provisional line.
- ← → navigated away in TILT.
- Reduced motion still tweened the mode underline.
- The thread windows were heavy blocks. They are now short metallic windows at 6/14 rhythm.
- The outline cost 43ms per frame, now 27ms.

## 26. Before / after

- Before: `docs/baseline/` (15 views of `pitch-v1`).
- After: `docs/after/` (16 desktop views at 1440×900, downscaled to 1200, plus 5 views each at 390 and 320).

## 27. Widths tested

1440×900, 1280×800, 1024×768, 768×1024 (touch), 390×844 (touch), 320×640 (touch),
and a tall desktop at 1200×1600. Every one had no overflow and no console errors.

## 28. Performance

- Rendering happens on demand only (scroll, pointer or an active transition), and only
  while the section is intersecting.
- With the page idle there were 0 `requestAnimationFrame` calls over 2 seconds.
- The opening animates only its 3.4s intro and any active contacts.
- Frame cost at 1440×900: field 9.6ms, surface/behaviour 26.8ms, translation 28.5ms, specimen 17.9ms.

## 29. Files created

- `js/field.js`, `js/habitats.js`, `js/site.js`, `js/chapter.js`
- `css/base.css`, `css/chapter.css`, `css/series.css`
- `docs/01-audit.md`, `docs/02-gecko-sprint.md`, `docs/baseline/*`, `docs/after/*`
- `assets/source-reference/README.md`, and slot folders `assets/{derived-environment,preview,species/gecko,specimen/gecko,security/gecko}/.gitkeep`

## 30. Files modified

- `index.html`, `js/content.js`
- `css/tokens.css`, `css/typography.css`, `css/placeholders.css`
- `README.md`, `assets/README.md`

Removed with `git rm`, all recoverable from `pitch-v1`:
- `js/world.js`, `js/curves.js`, `js/patterns.js`, `js/columns.js`, `js/banknote.js`, `js/scenes.js`, `js/glyphs.js`
- `css/world.css`, `css/scenes.css`, `css/columns.css`, `css/banknote.css`, `css/layout.css`

`js/image.js` is unchanged.

## 31. Source assets preserved

The project folder had **no artwork files**: `assets/` held only a README, and every
note, photo and security image was a placeholder. Nothing was deleted or overwritten.
No note masters exist in the repo, so none were touched. The old README's file names
are superseded by the slot paths in `assets/README.md`.

## 32. Git status

- New files are untracked.
- Modifications are unstaged.
- The deletions are staged (from `git rm`).
- **Nothing is committed.**
- Tag `pitch-v1` is local only, at `ad54ac1`. That commit's adaptive-surfaces content is
  identical to the pitch build.

## 33. Not pushed, not deployed

Nothing was pushed, deployed, reset, stashed, rebased or cleaned.

## Open questions for Iris

- **Turtle**: keep the name *Turtle* unless the final note shows a sea turtle. This decides
  the Turtle habitat (below).
- **Feature positions**: thread at 64%, watermark area at 6–24% × 18–82%, three tactile
  marks at the right edge. All are provisional until checked against the masters.
- **Specimen**: until the masters are approved, the specimen is the engraving itself.
  Should the approved front/back replace it in LOOK, or sit beneath it?

---

## 34. Propagation plan: the other four species

**What is shared (LOCK, no new code):**
- the engine (`field.js`);
- the phase structure (FIELD → APPROACH → SURFACE → BEHAVIOUR → TRANSLATION → SPECIMEN → INSPECT);
- the inspection modes and specimen layout;
- captions, quiet zones and stops;
- reduced-motion and keyboard behaviour;
- the slot paths.

**One engineering step first:**
- Wrap `chapter.js` (currently hard-wired to `'gecko'`) into `AS.mountChapter(id)`.
- Move the grip model behind a `habitat.behaviour` hook. Each species then defines how
  lines respond to contact.
- Add one `<section class="chapter">` per species.

**Per species (CHANGE):** an `AS.habitats[id]` (terrain, light, surface SDF, palette)
and `AS.chapter[id]` (phase words, length).

**Build order:** Gecko (done) → Snake → Chameleon → Thorny Devil → Turtle. Turtle goes
last because it waits on the naming decision.

| | **Turtle · 1 · Protection** | **Thorny Devil · 5 · Collection** | **Chameleon · 10 · Camouflage** | **Snake · 100 · Transformation** |
|---|---|---|---|---|
| Habitat | Depends on Iris: land turtle on an earth bank or leaf litter; *only if confirmed* sea turtle, a water column | Red desert sand at dawn | Forest canopy: leaf, branch, bark | Stone and dry grass at dusk |
| Light | Low, diffuse, even (shelter) | Very low raking warm light from one side; long shadows | Dappled pools that shift slowly | One long gradient fading from one edge |
| Material | Layered soil (or, for sea turtle, current bands) | Wind ripples, sand grain | Leaf venation, bark fissures | Smooth stone, fine grass strokes |
| Biological surface | Carapace scutes with concentric growth annuli | Skin with spines and capillary channels between scales | Skin cell lattice; eye turret as an optional slot | Overlapping scale rows, plus a shed-skin edge |
| Behaviour | **Protect**: lines close over a contact and enclose it; pressure compresses, nothing pierces | **Channel · collect**: a contact deposits moisture that travels slowly along grooves toward one point | **Change · signal · respond**: under the pointer, line weight and spacing adopt the surrounding pattern (a local match, not a colour wash) | **Flow · continuity**: lines carry a slow continuous wave; at the front a thin layer peels and is left behind |
| Motion | Slowest; heavy | Slow trickle, gravity-like | Smallest, quickest local changes, then stillness | Long, continuous, unbroken |
| Line translation | Annuli → concentric contours → rosette guilloché | Ripples → channel network → converging guilloché | Venation and cells → lattice → micro-pattern field | Scale rows → continuous wave → guilloché running the full length of the note |
| Colour release | Earth umber → deep teal `#0F5560` | Ochre and sand → gold `#A88A4E` | Greens → cyan `#3B98A8` (no optical-ink claim) | Slate → navy `#132840` |
| Banknote relationship | The lowest value with the most closed, protective structure | Channels lead toward the denomination | Pattern changes across the note, but only as printed line, never as OVI | The highest value, with one continuous line from habitat to note |

Each species then follows the Gecko quality loop:
1. render all stops;
2. name the 3 weakest qualities;
3. fix them and re-render;
4. test interactions;
5. check all widths and reduced motion;
6. capture after views.
