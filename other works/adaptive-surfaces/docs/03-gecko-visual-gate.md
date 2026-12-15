# Gecko: visual approval gate

The review was art-directed in a real, visible Chrome window. 1440×900 was primary, with
1280×800 and 390×844 (touch) also checked. **Gecko only. No propagation, no new features.**
Nothing is staged, committed, pushed or deployed.

Review images: `docs/review/gecko-gate/`. The nine states are at the top level, with
extra views in `1440/`, `1280/` and `390/`.

---

## 1. Git staging

The 12 staged deletions were unstaged with `git restore --staged`, scoped to this project
folder. Those files stay deleted in the working tree; nothing was restored and no working
change was discarded. `git diff --cached` is now empty. Everything is simply modified,
deleted or untracked.

## 2. Visual review (art director's read)

The review was done in two rounds. Round 1 is the state at the start of this gate;
round 2 is after the three refinements.

| Question | Round 1 | Round 2 |
|---|---|---|
| **A · First impression** | "Engraved lines with soft blobs", a generative relief | **A lit stone wall at night**. One light, fractured planes, most of the wall in darkness. |
| **B · Environment** | Light and relief were readable, but the forms were soft pillows. At close range it read as folded cloth, not stone. | Stone breaks into **planes**: straight-edged fractures, chipped edges, a finer second fracture scale and micro-cracks. The wall reads before the method. |
| **C · Engraving quality** | Perfect, uniform lines that read as scanlines or wallpaper | Mineral grain in line weight, cracks that cut lines, and shadow that thins to nothing. Closer to relief engraving. The uniform horizontal direction is still the most "procedural" signal (see §5). |
| **D · Gecko presence** | A drawn two-level outline, self-lit (never darker than 55%) and a symmetric fan. It read as an illustration placed on top. | No outline. The foot is lit only by the scene's lamp and is partly lost in night. The toes are unequal. It is discovered in the lines. |
| **E · Grip** | The lines pinch toward the pointer | Unchanged by design: lines gather, thicken slightly, hold, then release over 700ms. It is a property of the light: in shadow a contact is barely visible, and in light it reads. |
| **F · Translation** | A narrow front (26% of the width) gave a visible white/teal seam | A wide front (42%): stone → measured contour → engraving in one sweep, with the toe pads carried into the guilloché. The colour change is now the only marker. |
| **G · Emergence** | A hard white rectangle wiped in over the scene | The sheet leaves "the press" along one slightly wavering edge, and the wall's lines run straight on into printed ink lines. There is no border. |
| **H · Materiality** | Flat cream fill and a double hairline border | Sparse paper fibres and faint pulp mottling, with ink weight that varies with the engraved light. No gloss. |
| **I · Interface** | See §10 | Quieter: one meta line, no borders, no underline bars, no persistent slider. |
| **J · Typography** | Captions were protected by quiet zones, but the stage head duplicated the nav | The duplicate is gone. Text sits only in negative space: captions bottom-left, meta on the note's axis. |

## 3. Before / after (`pitch-v1` vs now)

The before views are `docs/baseline/` (pitch-v1). The after views are `docs/review/gecko-gate/`.

| Question | pitch-v1 | Now |
|---|---|---|
| Less plastic? | Drop shadows, corner brackets, floating cards, radar pulses, hatched placeholder boxes | No shadows, cards, brackets or pulses. The only object is the printed sheet. |
| More material? | Uniform paper tint, decorative curve wallpaper | Fractured stone, light, grain, fibrous paper, ink |
| A real habitat? | None. Photo placeholders in columns over guilloché wallpaper. | A nocturnal vertical stone wall with a single lamp |
| More grounded motion? | Lerp camera glide, cards flying into the family | Scroll is a change of scale; exponential contact, no overshoot |
| Stronger environmental logic? | Photo → pattern → note was a layer crossfade | The same lines are wall, foot, contour, engraving and print |
| More believable banknote? | A placeholder rectangle with an icon and "see-through register" (not claimed now) | An engraved specimen whose linework comes from the habitat, labelled provisional. Real masters replace it. |
| Less generic web UI? | Arrow buttons, progress bar, slider, chips, focus overlay, 4-button bar with headings | Nav, one caption, one meta line, five text modes |

## 4. Does the environment read before the line system?

**At field and approach scale: yes.** Faceted fractures, a single light pool and dark
negative space read as stone at night within the first seconds.

**At close range: mostly.** The fracture planes hold. The constant horizontal line
direction is still noticeable as a method before the foot is understood.

## 5. Does the engraving still feel procedural?

**Less, but not fully gone.** Grain, fractures and light-dependent weight removed the
scanline read. What remains procedural is **line direction**: every line is horizontal
and equally spaced. That is legitimate banknote line-displacement engraving, but a
master engraver would also change direction across planes. I'm flagging this for your
judgement rather than adding it in this gate.

## 6. Does Gecko feel embedded?

**Yes, much more.** There's no outline, it shares the wall's lamp, and the limb and far
toe fall into shadow. What's left: the pad shapes are still geometrically regular
capsules, and the lamellae read as a regular ripple. Both could take reference-led
shaping once you have toe-pad macros (`assets/source-reference/README.md`).

## 7. Does GRIP read as material behaviour?

**Yes, in light; almost invisible in shadow.** That is deliberate: contact shows through
light on stone, not as a cursor effect. Attach, hold and slow release with no spring
reads as adhesion, not elasticity.

## 8. Does translation feel continuous?

**Yes.** One front, the same lines, no layer switch. The pads survive into the
engraving. The colour shift (bone → teal → violet) is the most visible marker; it reads
as ink, not as a new layer.

## 9. Does the provisional note still feel pasted on?

**Largely no.** It arrives as a printed state of the same lines, with a press edge and
paper fibre, and without a border. A bright sheet on a dark field will always read as an
object, which is correct for a banknote. It no longer reads as a DOM rectangle.

## 10. UI reductions

- Removed the specimen's double hairline border; the paper edge is the edge.
- Removed the stage head ("04 Gecko 20"), which duplicated the nav.
- Merged two meta lines into one: `Specimen 04 Gecko 20 · Grip`.
- Mode buttons: removed the active underline bar; the active mode is colour only.
- The TILT slider is hidden until it receives keyboard focus. Drag and ← → remain, so the
  assistive path is kept.
- The inspection note is smaller and lower in contrast.
- The LIGHT thread is lightened (no longer a heavy bar).
- The provisional caption disappears on any face that carries Iris's real master.

## 11. Three weakest visual qualities (identified)

1. **The stone did not read as stone.** Smooth noise made soft pillow and cloth forms, and
   the clean digital lines had no mineral texture.
2. **The gecko looked inserted.** It had a drawn vector outline, was self-lit, and was a
   symmetric fan. Close up, the lamp flooded the frame, so the night disappeared exactly
   where the foot appeared.
3. **The paper arrived as a pasted rectangle.** A hard-edged white wipe, flat cream and a
   drawn border, with a narrow translation seam just before it.

## 12. Three refinements

1. **Fractured stone.** The terrain is now faceted cells: each a tilted plane, split along
   straight, slightly chipped fractures, with a second finer fracture scale, hairline
   micro-cracks, weathering and the wall's large bulge. Mineral grain modulates line weight
   (strongest in the natural state, cleaner once engraved).
2. **A discovered foot.**
   - The outline was removed.
   - The foot is shaded only by the scene's lamp.
   - At close range the lamp becomes a local pool, upper right of the foot
     (`closeLight`), so the limb and far toes return to night.
   - The toes have unequal spread and length, and the limb is shorter.
3. **One continuous emergence.**
   - The translation front widens from 26% to 42% of the screen.
   - The contour state has no hairline floor.
   - The sheet is printed along a single wavering press edge, with the wall's lines running
     on into ink.
   - The paper has fibres and mottling, and there is no border.
   - Two intermediate tries were rejected after rendering: a wide alpha feather (read as
     grey smoke) and a row-staggered edge (read as a glitch).

Frame cost after these changes, at 1440×900:
- field 17ms
- surface 22ms
- translation 23ms
- specimen 24ms

Nothing runs while idle.

## 13. Review images

`docs/review/gecko-gate/`:

| # | File |
|---|---|
| 1 | `01-field.jpg` |
| 2 | `02-approach.jpg` |
| 3 | `03-biological-surface.jpg` |
| 4 | `04-grip.jpg` |
| 5 | `05-translation.jpg` |
| 6 | `06-specimen.jpg` |
| 7 | `07-light.jpg` |
| 8 | `08-front-back.jpg` (back face) |
| 9 | `09-mobile.jpg` (390, translation) |

Extra views:
- `1440/` opening and printing pass;
- `1280/` all states;
- `390/` opening, field, grip, translation, specimen and light.

## 14–15. Propagation tokens

### LOCK (identical for every species)

| Token | Where |
|---|---|
| One line field: parallel engraved ribbons, width = light, displacement = relief | `field.js build()` |
| Line spacing rule (`gap` from viewport), sampling step | `field.js resize()` |
| Three geometries and their order: natural → contour → engraved guilloché (A + counter-phase B) | `field.js` |
| Translation front width (42%), left → right printing direction | `field.js` |
| Printing pass: press edge, paper fibre, two inks | `field.js render()` |
| Quiet zones under text | `field.js` / `quietFrom` |
| Contact model: exponential attach and release, no overshoot (timings may vary, the model may not) | `AS.Contacts` |
| Phase structure FIELD → APPROACH → SURFACE → BEHAVIOUR → TRANSLATION → SPECIMEN → INSPECT, chapter length, captions | `content.js`, `chapter.js` |
| Specimen format 2.1 : 1, placement, meta line, provisional label | `field.js resize()`, CSS |
| Inspection modes LOOK · SURFACE · TILT · LIGHT · FRONT/BACK and their behaviour | `chapter.js` |
| Master hierarchy: real artwork replaces the generated face | `chapter.js`, CSS |
| Feature slots: thread, watermark area, tactile (positions per note, placeholder until aligned) | `content.js` |
| Typography (Cormorant / Jost / Plex Mono), nav, black–ivory rhythm, reduced motion, keyboard | CSS |

### CHANGE (species variables, set in `AS.habitats[id]` and `AS.chapter[id]`)

| Variable | Gecko value | What it controls |
|---|---|---|
| `palette.ground` | `#0c1117` graphite-navy | atmosphere |
| `palette.natural / contour / engravedA / engravedB` | bone → pale teal → teal → violet | colour release along the translation |
| `palette.inkA / inkB` | deep teal / note violet | the printed specimen |
| `light` {u, v, r, k} | one lamp, upper centre | light direction and pool at field scale |
| `closeLight` | local pool by the foot | light at observational close range |
| `terrain(u, v)` | faceted stone + fracture + grain | material topology |
| line density bias | default (could be denser for skin, sparser for water) | engraving density |
| `surface` (SDF) | foot, toe pads, lamellae | biological detail |
| behaviour model | GRIP: attach · hold · release | adaptive motion (a `habitat.behaviour` hook is needed) |
| engraved geometry mix | relief 0.95, guilloché amplitude 1.15 gaps | engraving transformation |
| CAM keyframes | ×1 → ×3.6 → ×2.3 toward the foot | observational path |
| phase words | "Night. A vertical surface of stone…" | narrative |

### Conceptual settings for the other four (not built)

| | Sea Turtle · 1 | Thorny Devil · 5 | Chameleon · 10 | Snake · 100 |
|---|---|---|---|---|
| Ground / palette | deep blue-green water → teal `#0F5560` | night-to-dawn ochre → gold `#A88A4E` | canopy green-black → cyan `#3B98A8` | slate dusk → navy `#132840` |
| Light | diffuse from above, with **caustic** bands moving very slowly | low raking dawn light, one side | dappled pools through leaves | one long fading gradient |
| Terrain | sand ripples and current bands; seabed fading into the water column | wind ripples and sand grain | leaf venation, bark | smooth stone, grass strokes |
| Density | sparser (water) | dense, fine (sand) | medium, cellular | long, continuous |
| Surface SDF | carapace scutes with growth annuli | spines and capillary channels | skin cell lattice | overlapping scale rows, shed edge |
| Behaviour | PROTECT: lines close over a contact; **current** drifts the lines | CHANNEL · COLLECT: moisture travels along grooves | CHANGE · SIGNAL · RESPOND: local pattern matching | FLOW · CONTINUITY: one unbroken wave, a shed layer peels |
| Engraved geometry | annuli → concentric rosette | channels → converging guilloché | lattice → micro-pattern field | scale rows → full-length wave |

## 16. Sea Turtle

Confirmed. The site now names it **Sea Turtle** (nav, index, series). It is not built.
The future habitat direction is underwater field, diffuse and caustic light, current,
sand and shell structure.

## 17. Feature positions remain placeholders

- `AS.featureLayout` is marked `status: 'placeholder'`.
- Each note can carry its own `features`, set from Iris's approved masters; the chapter
  reads them through `AS.specimenFeatures(id)`.
- Until a note's features are marked `status: 'aligned'`, every on-screen feature label
  says **"· placeholder position"**.
- Nothing is derived from the generated specimen.

## 18. Real artwork replaces the generated specimen

- When `assets/specimen/gecko/front.png` (or `back.png`) exists, that face becomes an
  opaque sheet carrying the master. It is revealed by the same printing pass and
  **replaces** the generated engraving in LOOK and in every inspection mode.
- LIGHT and SURFACE then act on the master itself (transmitted glow, raking sheen). The
  "provisional" caption disappears for that face.
- The series thumbnail also switches to the master.
- The generated engraving remains the translation state leading to it.
- This was verified with a temporary labelled test card ("TEST CARD — NOT ARTWORK"),
  which was deleted afterwards. The slot is empty again.

## 19. Git status

- Modified: `README.md`, `assets/README.md`, `index.html`, `js/content.js`, `css/placeholders.css`,
  `css/tokens.css`, `css/typography.css`.
- Deleted (unstaged): the 12 pitch-only files.
- Untracked: the new engine, CSS, docs and asset folders, including this gate's
  `docs/03-gecko-visual-gate.md` and `docs/review/`.
- Nothing staged. Tag `pitch-v1` is local.

## 20. Not committed, not pushed, not deployed

Nothing was committed, pushed or deployed. There was no reset, stash, rebase or clean.
