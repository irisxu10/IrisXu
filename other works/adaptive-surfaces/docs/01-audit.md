# Adaptive Surfaces: Phase 1 audit

This audit covers the current build as committed on 5 Dec 2026 (`30b49ef`). It answers §61–62 of the *Living Engraving* guidebook, and makes no redesign.

The screenshots in [`baseline/`](baseline/) are the "before" set for the later before/after comparison. They were taken at 1440×900, except where marked mobile (390×844).

---

## 1. What exists today

### Route and structure

The site is one page with no routes. The window is a camera travelling along one horizontal track of about 10.7 screen widths. There are 13 presenting stops and 5 chapter labels: Origin, Adaptation, Surface, Family and Security.

| Zone | Stop(s) | What happens | Baseline |
|---|---|---|---|
| Opening | 1 | Title, subtitle, quote, BEGIN | `01` |
| Concept | 2–3 | "A surface is never passive", five strategy glyphs, the bridging question | `02` |
| Five columns (pinned) | 4–9 | Five photo strips; travel turns each into its banknote: photo → reptile pattern → word + guilloché → note | `03`–`05` |
| Family | 10 | The five notes rotate and fly into two rows | `06` |
| Security demo | 11 | One featured note with TOUCH · TILT · LIGHT · FLIP and a denomination picker | `07`, `12`, `13` |
| Biology → security | 12 | Five-row diagram: strategy → banknote response | `08` |
| Closing | 13 | Title, the three-part line, quote | `09` |
| Focus overlay | (any finished note) | Enlarged note, FLIP, *Explore layers*, Close | `10`, `11` |

### The five specimens: current naming (unchanged)

| Value | Species | Strategy word | Accent |
|---|---|---|---|
| 1 | **Turtle** | Protection | deep teal `#0F5560` |
| 5 | **Thorny Devil** | Collection | gold `#A88A4E` |
| 10 | **Chameleon** | Camouflage | cyan `#3B98A8` |
| 20 | **Gecko** | Grip | violet `#5D4E8C` |
| 100 | **Snake** | Transformation | navy `#132840` |

The guidebook's behaviours differ from these words in three places:

- **Chameleon:** the guidebook gives *Change / Signal / Response*, and warns against reducing chameleon behaviour to camouflage.
- **Snake:** the guidebook gives *Flow / Continuity*.
- **Turtle:** the guidebook calls it *Sea Turtle*.

I have not renamed anything. These go to Iris in §7.

### Stack

- **Code:** plain HTML, CSS and JavaScript in classic scripts, with no build step and no dependencies apart from Google Fonts. It runs from `file://`. The source is about 3,600 lines across 9 scripts and 8 stylesheets.
- **Camera and stops:** `world.js` drives the camera.
- **Curve field:** `curves.js` draws it on a 2D canvas, redrawn every frame.
- **Reptile micro-patterns:** `patterns.js` draws them as SVG pattern tiles.
- **Columns and family:** `columns.js`.
- **Security demo:** `banknote.js`.
- **Text, image paths and the world layout:** `content.js` is the single source.
- **Images:** every image goes through `AS.image()`, which shows a labelled placeholder until the file exists.

### Assets

There are none yet. `assets/` contains only its README. Every photo, note front, note back, thread frame, watermark and register is a placeholder.

### Sound

The site has no sound, which matches §53.

---

## 2. Interaction map

| # | Interaction | Input | Carries meaning? | Verdict | Why |
|---|---|---|---|---|---|
| 1 | Horizontal camera travel | wheel or trackpad, touch drag | yes, the narrative spine | **RE-BEHAVE** | Scroll-as-transformation is exactly §23. The lerp glide (0.075) floats and overshoots the eye; it should feel weighted and stop decisively. |
| 2 | Stops: → ← Space PgUp/PgDn, Home/End/Esc, `#n` | keyboard, clicker | yes, presenting and accessibility | **KEEP** | Needed for a live pitch and for §57. |
| 3 | Four-speed parallax (paper, curves, patterns, content) | travel | weak | **SIMPLIFY** | §33 says no parallax for its own sake. Depth should come from line density and focus (§49). |
| 4 | Progress line + chapter labels | travel | yes | **RE-SKIN** | Becomes the persistent nav: *Adaptive Surfaces · 01–05 · System* (§42). |
| 5 | Home title | click | yes | **KEEP** | |
| 6 | `data-reveal` fade + 12px rise (≈40 elements) | arriving in view | no | **RE-BEHAVE** | This is the generic fade-up that §33 lists first. |
| 7 | `reveal-wipe` horizontal mask | arriving in view | yes | **KEEP** | It already reads as a printing pass, the closest thing to engraving logic in the build. |
| 8 | Concept glyph stroke draw-in | arriving in view | yes | **KEEP / RE-SKIN** | Line drawing itself is right; the glyphs are icon-like. |
| 9 | Strip hover: lift, others dim and desaturate | hover | no | **REMOVE** | A generic gallery hover effect. |
| 10 | Photo → pattern → guilloché → note | travel | **yes, the core idea** | **RE-BEHAVE** | The right story told by the wrong method: stacked layers crossfading, which §48 rules out. It becomes Act III, built from line density and masks. |
| 11 | Family release: notes rotate and fly | travel | partly | **RE-BEHAVE** | Floating cards with drop shadows. The series should settle in alignment, not fly in. |
| 12 | Focus overlay | click or Enter on a note | yes | **KEEP → merge** | Becomes *specimen mode*. Its dialog semantics, focus trap and focus return (5 Dec) stay. |
| 13 | FLIP: `rotateY(180°)` | button, card click, key 4 | yes | **RE-BEHAVE** | This is the "cartoon card flip" of §30. |
| 14 | *Explore layers*: exploded 3D stack | button | unclear | **REMOVE (as built)** | The most plastic element: z-stacked floating planes with labels that overlap at 1440 (`11`). It also describes manufacturing layers the design may not contain (§54). Its intent moves to DETAIL. |
| 15 | Denomination picker 1 · 5 · 10 · 20 · 100 | click | yes | **KEEP / RE-SKIN** | Becomes direct specimen access. |
| 16 | TOUCH: lettered frames, pulsing rings, ring cursor | key 1, hover | yes | **RE-BEHAVE** | Rename to **SURFACE** (§27). Show relief as line density, not boxes with radar pulses (`12`). |
| 17 | TILT: pointer → 5 thread frames, note tilts ±3.5° | key 2, pointer | yes | **RE-BEHAVE** | Keep the discrete thread frames. Drop the whole-paper tilt (§28). Add a touch fallback. |
| 18 | LIGHT: hold or slider → page darkens, watermark and register | key 3, hold, drag | **yes, strongest** | **RE-SKIN** | The grey veil reads as a dimmed screen, not transmitted light (`13`). The pointer should become the light direction, and the slider can go. |
| 19 | Keys 1–4 for modes | keyboard | yes | **KEEP** | |
| 20 | Biology → security rows, with an endlessly travelling pulse | arriving in view | yes | **SIMPLIFY** | Keep the content for the deep read (§54). Remove the infinite pulse. |
| 21 | Curve field: ribbons, guilloché, accents, dots | always | weak | **RE-BEHAVE** | §6 says guilloché as wallpaper is a don't. It must become each environment's own translated structure. |
| 22 | Reptile micro-patterns (midground) | travel | yes | **RE-BEHAVE** | The right idea (pattern from biology), but drawn as tiled SVG. It becomes Layer 3 → 4 of each chapter. |
| 23 | Iridescent thread motifs, animated gradient | always | weak | **SIMPLIFY** | Keep the motif for the TILT reveal only. Animated gradients read as a web effect. |
| 24 | Text haze (`data-haze`) | automatic | yes | **KEEP** | Matches §40: when information is dense, the environment quiets. |
| 25 | Paper grain and tints | always | yes | **KEEP / refine** | Materiality (§35). The corner tints are generic. |
| 26 | `AS.image()` placeholders + `content.js` slots | n/a | yes | **KEEP** | Essential for §64–65. The slot list needs extending. |
| 27 | Reduced motion | OS setting | yes | **KEEP** | |

---

## 3. Plasticity audit (§62)

What makes the current build feel synthetic, in order of impact:

1. **The environment is missing.** The story starts at an abstract concept, not a place. The background is the same curve field for every species, so it reads as wallpaper behind content rather than a source (§74.01).
2. **Placeholder hatch dominates the screen.** The busiest texture in most viewports is the diagonal placeholder hatch, with monospace file paths. It reads as a wireframe (`03`–`07`).
3. **Floating cards with soft drop shadows:**
   - the security-demo note (shadow strengthened in the last pass);
   - the released family;
   - the focus card;
   - the exploded layers.

   These are the strongest "product card" cues.
4. **3D card behaviour:** perspective plus `rotateY(180°)` flips in two places, whole-note tilt and the z-stacked layer explosion.
5. **Generic web motion:**
   - fade-up reveals on about 40 elements;
   - hover dim and desaturate;
   - expanding underline hovers;
   - an infinite pulse;
   - pulsing radar rings;
   - an animated iridescent gradient.
6. **Floaty camera:** the lerp glide plus four-speed parallax gives weightless travel (§34).
7. **Gradient ribbons and corner tints:** translucent colour bands and pastel radial tints are decorative, not informational (§16).
8. **LIGHT as dimming:** a navy veil over the page, not light passing through paper.

What is not plastic, and should be protected:

- No large border radii, glass panels, pill buttons or neon.
- The type system already has the guidebook's three voices: narrative serif (Cormorant Garamond), information grotesk (Jost) and specimen mono (IBM Plex Mono).
- The colour palette is restrained.

---

## 4. Responsive and accessibility

- **Desktop:** designed for 16:9. It holds at 1280×720 and 1440×900.
- **Mobile (390 wide)** is not usable (`14`, `15`):
  - five strips squeeze to 60px columns;
  - labels overflow;
  - the zone header collides with the denomination picker;
  - the security note shrinks to a thumbnail.

  §56 asks for a vertical story on mobile, and none exists.
- **Touch:** dragging moves the camera, and TILT has no touch fallback.
- **Keyboard:** stops, modes 1–4 and the focus dialog are reachable, and the focus trap and return work.
- **Contrast:** improved in the last pass. The mono placeholder labels are small.
- **Alt text:** placeholders carry labels; real images will need descriptions of the animal and habitat.

## 5. Performance

- One full-screen canvas redraws every frame, about 44 stroked paths with per-line gradients, even when the camera is still, because the curves drift over time.
- `data-haze` reads about 25 bounding rectangles per frame.
- This is fine on a laptop, but unnecessary for scenes that are not on screen. Phase 2 should pause inactive scenes (§58).

## 6. Security claims in the current copy (§54)

The demo presents these as features of the notes:

- raised numeral;
- intaglio text;
- raised species motif;
- edge marks;
- the *Anima* motion thread (5 frames);
- watermark;
- see-through register;
- an embedded security thread (layers copy).

**Each one needs confirmation against Iris's final design** before it appears in an exhibition. Anything not confirmed should be labelled as provisional or removed.

---

## 7. Decisions for Iris before Phase 2

| # | Question | Recommendation |
|---|---|---|
| 1 | Keep the live-pitch build? | Tag the current state (`pitch-v1`) and redesign in place. The tag recovers the pitch at any time. |
| 2 | Chapter order | Keep denomination order (1 Turtle → 100 Snake), because the series logic and the nav then match the notes. Build **Gecko first** regardless (§63). |
| 3 | Strategy words | Keep the current five as the *note* names. Add the guidebook's behaviours as each chapter's *surface behaviour* line, e.g. Chameleon: CAMOUFLAGE · change / signal / response. |
| 4 | Security features | Iris to confirm the list in §6. |
| 5 | Environment imagery | Generate the habitats procedurally as engraving (canvas line fields from crack, vein, caustic, contour and scale structures). There are no licensing questions, and the line language is native from the start. Iris's own photos can be added later through a SOURCE → DERIVED → PREVIEW pipeline (§66). Research photos stay private references and are never shipped. |
| 6 | Turtle naming | Keep **Turtle** unless the final note is a sea turtle. |

## 8. Proposed architecture (for approval)

One page with the same camera, re-paced. Every chapter repeats a locked sequence:

```
ACT I    FIELD         opening · dark field, engraving surfaces, title
         SERIES INDEX  five conditions · five surfaces · one system (no cards)

×5       CHAPTER       field → surface → translation → banknote → inspect
         (LOCK)        same positions, type, controls, timing grammar
         (CHANGE)      light, palette, line behaviour, motion, micro-pattern

ACT VI   SERIES        five specimens aligned · COMPARE (lock vs change)
         SYSTEM        biology → surface → design → security (deep read)
         CLOSING
```

- **Specimen mode** happens in place. Clicking the note stops world travel and quiets the environment. Then LOOK · SURFACE · TILT · LIGHT · FLIP · DETAIL are revealed progressively, with Esc or Back to return.
- **Navigation:** *Adaptive Surfaces · 01 Turtle … 05 Snake · System*, with direct jumps.
- **Pitch path:** the arrow-key stops land on each chapter's banknote moment, so a 2–3 minute walk-through still works.
- **Mobile:** a vertical story, one layer at a time, and tap equivalents for every hover and tilt.
- **Asset slots** (per specimen, all through `AS.image()`): front, back, animal macro, eye, watermark, thread frames, guilloché, wave system, tactile point, micro-pattern, secondary pattern.
