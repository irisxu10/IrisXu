# The Mountain Is You — source audit (Pass 1) and prototype notes (Pass 2)

Internal working document. Not linked from any page. Written 2026-12-14.

## Source

- Staging folder (read-only, untouched): `iris_workz/assets/mountain/` — 36 files:
  35 Fujifilm JPGs (DSCF2356–DSCF2402, 4416×2944, all shot 2024-04-22 between 21:12 and 21:24)
  and 1 phone HEIC (IMG_6317, 3835×2011, 2024-04-09).
- Reference found outside the repo (read-only, not published):
  `~/Desktop/My Artwork/Mountain/PreliminaryPricing of TheMountainIsYou series.jpg` (2024-04-18) —
  wall photo with dimension and price labels. Used only for the title and dimensions.
  The same folder also has Iris's own Lightroom exports (`Mountain-1…25.jpg`) and 8 square layout
  images (`Square/Mountain series-1-0x.jpg`), plus a `.lrcat` catalogue.

## Orientation — important

The DSCF photos of every portrait-format painting were shot with the camera turned sideways and
carry no EXIF orientation tag, so they open on their side. The correct hang was established from
the installation photos (IMG_6317, DSCF2363, DSCF2401/2402) and is confirmed independently by
Iris's own Lightroom exports, which rotate exactly the same frames:

- rotate 90° counter-clockwise: 2356, 2359, 2362, 2364, 2365, 2367, 2388, 2389, 2391, 2395, 2396
- correct as shot: 2360, 2363, 2368, 2369, 2371, 2372 (overview, sideways), 2373–2385, 2390, 2394, 2397, 2398, 2401, 2402

## Works identified — 8 (one is a triptych)

Working labels below are design labels, not titles.

| # | Working label | Format (from corrected photo) | Documented size | Full photo | Details |
|---|---|---|---|---|---|
| 1 | Blue / ochre (canyon) | portrait 3:4 | — not documented | 2356 | 2359 (ridge), 2360 (foam crest + ochre edge) |
| 2 | Triptych | 3 × portrait 1:3 | 8 × 24 in × 3, depth 1½ in | 2362 | 2364, 2365; installed 2363 |
| 3 | Large landscape | portrait 3:4 (largest on wall) | — not documented | 2367 | 2368 (lake, trees), 2369 (red arc), 2371 (top edge, oblique) |
| 4 | White / gold relief | 2.68 : 1 | 18 × 48 in, depth 1½ in | 2374 (perspective-corrected) | 2375, 2376, 2377, 2378, 2379; pair 2373 |
| 5 | Night | 2.70 : 1 | 18 × 48 in, depth 1½ in | 2381 | 2382, 2383 (oblique), 2384 (peak), 2385 (surface) |
| 6 | River rocks | portrait 3:4 | 18 × 24 in (label sits above this work) | 2388 | 2389, 2390 (oblique) |
| 7 | Navy / scraped | portrait 3:4 | not labelled; same visual size as 6 | 2391 | 2394 |
| 8 | Red form | portrait 3:4 | not labelled; same visual size as 6 | 2395 / 2396 (near-duplicates) | 2397, 2398 |

The river-rock painting is not described in the guidebook; it is part of the installed wall.

Near-duplicates: 2395 ≈ 2396; 2382 ≈ 2383; 2401 ≈ 2402; 2388 ≈ 2389 (2389 oblique).

## Verified / not verified

- Series title: **"The Mountain Is You"** — supported by the reference filename "TheMountainIsYou series" (Iris's file). Confirm spacing/capitalisation.
- Original year: **not verified.** Installation documented April 2024 (photo dates); painting dates unknown.
- Medium: **not documented anywhere.** The white/gold work visibly uses a metallic leaf-like material and heavy white impasto; do not name materials until Iris confirms.
- Dimensions: partial (see table). Depth 1½ in on the labelled works.
- Exhibition venue / context (BFA show? which school?): **not documented.**
- Painting titles: **none found.**
- Artist statement: **none found.**

## Publication risks

- Pricing appears only in the reference image (outside the repo). Not copied, not published.
- IMG_6317 (phone) is a clean installation photo — no labels — usable. Authorship of the
  installation photos (Iris's own camera vs. a friend) is unconfirmed.
- No third-party imagery, no generated imagery.

## Strongest assets

- Strongest full painting for the digital translation: **White / gold relief** (surface, light, metal).
- Strongest full painting as an image: **Blue / ochre** (most graphic, instantly readable at small size).
- Strongest detail: **2378 / 2377** (gold leaf and white impasto at a raking angle) — pure material;
  runner-up **2360** (foam impasto meeting ochre canvas).
- Strongest exhibition image: **IMG_6317** (clean, frontal, whole wall); **2401** shows the room and floor (scale).

## Derived production assets (all from the staging photos)

- `paintings/*.jpg` — 8 works, rotated, 4-point perspective-corrected to the canvas edge, 2400 + 1200 px. No colour change except white/gold (white-ground neutralisation, channel gain from the unpainted top band — the camera rendered it blue-grey and dark).
- `details/*.jpg` — 16 candidate details, rotated as above, 2400 + 1200 px, no colour change. Prune to what the page uses.
- `exhibition/` — wall (IMG_6317), gallery (2401), triptych installed (2363).
- `interactive/white-gold-colour|normal|metal.jpg` — 3600 px colour, image-derived normal map (high-pass luminance → gradient), metal mask (warm hue + saturation). This is an image-derived surface interpretation, not a scan.
- `interactive/large-landscape-whole.jpg` + `large-landscape-lake-macro.jpg` — the macro (2368) is registered into the whole photograph at x402 y1408 w1828 by normalised cross-correlation (score 0.93).
- `data/ridges.json` — white/gold skyline and blue/ochre foam crest by image analysis; night ridge traced by hand.

## Prototypes (Pass 2) — `prototypes/`

- **A — Moving light** (`a-moving-light.html`): WebGL; pointer sets light *direction* (raking light over the whole surface, no spotlight). First tuning read as an emboss filter → rejected; softened (relief gain 0.75, larger blur) reads as the photograph with leaf facets catching and losing light. Offline renders judged; live browser check still pending.
- **B — Scale** (`b-scale-terrain.html`): one distance control, four stops (wall → ridge → stroke → surface), drag to pan. Crossfades to the registered macro photo when the whole photo runs out of resolution. At "stroke" and "surface" the mountain is no longer legible — the perceptual shift works. Minor colour shift between the two photographs.
- **C — Contour** (`c-contour-transition.html`): morphs three ridges. Expected weakness: the normalised morph reads as a waveform, not a mountain. Likely better as a static set of traced ridges (no animation).

Current recommendation: primary = **A + B combined** on the white/gold work (light) and large landscape (scale); C demoted to a static ridge drawing. To be confirmed in a real browser.

---

## Pass 3–5 decisions (live browser, 2026-12-14)

**Live prototype results**
- A (light): live, 60 fps. Invisible at whole-painting distance; clearly perceptible at ridge/leaf distance (mean pixel change 24 between left/right light on white/gold; 7.7 on the landscape close-up). Toned down once more (white/gold relief 0.6, specular 0.5) because at 1:1 the leaf began to read as a "metal shader".
- B (scale): live; perception changes (painting → landscape → brushwork → canvas weave). Colour jump at the crossfade was an exposure difference (~25 %); fixed by using Iris's own export of the macro (Mountain-8) with a single per-channel gain [0.820, 0.782, 0.794] measured on the registered overlap. No other grading.
- C (contour): live morph read as a line chart / waveform → animation rejected. Ridges kept as a static drawing, each line also drawn over its painting at its real position.

**Selected interaction:** A + B combined as one model — scroll = distance, pointer/touch = light — used on two paintings: the large landscape (where distance matters) and the white/gold (where light matters). No sliders or panels. Stops are defined in CSS px with a sharpness floor (≤ 2.6× device magnification) and per-stop minimums for narrow screens.

**Lightroom vs staging**
- Series index + all page paintings except white/gold: Iris's Lightroom exports (Mountain-1, 4, 7, 15, 17, 20, 22), verified to the same frames by correlation (0.83–0.99), with their small straighten rotations, then cropped to the canvas corners (no colour change).
- White/gold: corrected staging photo (DSCF2374) with white-ground neutralisation — Iris's export keeps the blue-grey camera cast.
- Details: Lightroom exports Mountain-14 (DSCF2379), -3 (2360), -16 (2384), -23 (2397), -21 (2394); DSCF2385 has no export.
- Installation closing image: Mountain-25 (DSCF2401). IMG_6317 kept in exhibition/ (not currently used on the page).
- Interactive: landscape whole = Mountain-7 derivative; landscape macro = Mountain-8 (gain-matched); white/gold = staging-derived maps.

**Relative-scale wall (section 01):** heights measured from the reference installation photo, used only for layout. No inches are published except the four documented sizes.

**Hero:** B (single painting, blue/ochre) chosen over A (wall — weak at hero size, repeats sections 01 and 08) and C (white/gold + detail collage — busy).

---

## Phase 2 — The Mountain Field (2026-12-14)

**Module:** `interactive/mountain-field/` (index.html, mountain-field.js, mountain-field.css, data.js, maps/). Shaders are inline in mountain-field.js; no separate shaders/ folder was needed.

**Sources used:** the same production derivatives as Phase 1. New `maps/` (colour + image-derived normal, 2560 / 1536 long edge) were made from the Phase 1 masters for works 1, 2, 5, 6, 7, 8. Works 3 and 4 reuse the Phase 1 interactive maps. Nothing was read from `assets/mountain/` at runtime, and nothing there was changed.

**Decisions**
- Behaviour families (relief, drift, fragment, reveal) are assigned per work in data.js. These are design choices for the 2026 translation, not claims about how the paintings were made.
- Triptych panel gaps were measured from the corrected photograph: x 0.3022–0.3541 and 0.6560–0.7008. Contact never crosses them.
- Capture: added as "Save still", a local PNG download only, with no server and no upload.
- Camera gesture mode: rejected. Pointer = light already uses the gesture, and a second mode would need explaining.
- Audio: none.
- Ridge flash between works uses only the three ridges in data/ridges.json (works 1, 4, 5). Other works get no line rather than an invented one.
- Page: the two scroll-driven stages (landscape distance, gold light) were retired. The Mountain Field supersedes them, and the page no longer scroll-jacks. The Phase 1 files remain in qa/checkpoint-v1/.
- "Why revisit these paintings?" uses only what Iris stated (studied Fine Art; later interaction and creative technology). An HTML comment reserves space for her own reflection.

**New page evidence:** process/field-before.jpg, field-after.jpg, field-poster(-rest).jpg are live Mountain Field captures (white/gold, same camera, light from upper right). archive/homepage-candidate-field.jpg is the same state at 1800×1200.

---

## Phase 3 — Material intelligence + cross-painting continuity (2026-12-14)

Backup of Phase 2: `qa/checkpoint-v2/`.

**Response maps** (`interactive/mountain-field/maps/<key>-response(-m).jpg`, 1024 / 512 px long edge, about 40–120 KB each).
- Method: a precomputed structure tensor of the photograph's luminance (pre-blur σ 1.2 px, integration σ 7 px at 1024 px).
- R,G = 0.5 + 0.5·coherence·(cos 2φ, sin 2φ), where φ is the dominant stroke direction (perpendicular to the gradient).
- B = local edge density (√ of structure energy, normalised per painting at the 98th percentile).
- These are image-derived interpretations, not measurements, and not a physical model of paint.
- Mean coherence per work: red 0.39, triptych 0.33, navy 0.29, blue/ochre 0.28, rocks 0.27, landscape 0.25, night 0.16, white/gold 0.14. This is why direction is applied only to the landscape, triptych and red.

**Prototypes**
- A, direction field: A/B test (direction 0 vs 0.9), identical scripted strokes, two regions each on the landscape and red.
  - Clear on the landscape ridges: a vertical drag is deflected along the diagonal brushwork; a horizontal drag spreads along it. No snapping.
  - Red needed its own retune (drag 2.2, field 2.6) before any gesture was legible.
  - Entered production for works 2, 3 and 8.
- B, cross-work trace: entered production.
  - Only a gesture ending within 4 s of switching travels.
  - Its place is normalised to the canvas and its shape kept in canvas units. It is replayed once at reduced strength, read through the new surface's own maps, and recovers 4× faster for 2.6 s.
  - The old surface flattens, then a still of it dissolves while the new one appears underneath.
  - Off under reduced motion.
- C, session trace: rejected. Close-up gestures shrank to a few marks in large empty frames, reading as a log rather than a residue. The code was removed.

**Other changes**
- Arrival screen.
- Two-step hints (Move closer → Touch the surface → silence).
- Distance bar and behaviour-family labels removed from the interface.
- Save still moved into "More".
- Navigation thumbnails are 48 px miniatures of the actual paintings (`nav/`).
- Contact-ring cursor.

**Page.** New section "The painting informs the response": one recorded gesture on works 4, 3, 5 and 2, with before/after captures. The system section now shows landscape maps:
- source, relief, buffer and rendered at the touched area;
- direction and density across the whole canvas, with the touched area marked.

**Real-device QA.** Headed Chrome on an Apple M1 Pro with its built-in 120 Hz Retina display, automation-driven: 119–120 fps, p95 10 ms, canvas 2880×1566. No phone was available.
