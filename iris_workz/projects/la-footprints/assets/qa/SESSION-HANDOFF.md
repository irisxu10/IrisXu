# Session handoff: LA Footprints + Freeway Frequencies

This file covers both projects. Work started 2026-12-13 and was last updated 2026-12-13. If context is lost, read this file first, then `qa/FINAL-REVIEW.md`.

## Status

All phases are complete except the browser tests that the site lock blocks (see FINAL-REVIEW §F). Nothing has been committed or pushed.

## Scope (everything else is frozen)

Only these may be created or modified:

- `iris_workz/other-work/la-footprints.html`
- `iris_workz/other-work/freeway-frequencies.html`
- `iris_workz/assets/projects/la-footprints/**`
- `iris_workz/assets/projects/freeway-frequencies/**`
- `iris_workz/project-data.js`: exactly two `tier: "other"` entries (done; order 7 and 8)

Never touch:

- ball.js, iris-letter.js, sketch.js, index.html, site-lock.js, style.css
- header.js, footer.js, home.js, nav-data.js
- templates, other projects, `.floating-archive::before`, `_config.yml`

Further rules:

- No commits and no pushes.
- Never strip or bypass the site lock, including in test copies.
- Baseline hashes are in `qa/baseline/protected-hashes.txt`. The working tree was clean at the start, so `git-status-before.txt` is empty.

## Where things are

| | LA Footprints | Freeway Frequencies |
|---|---|---|
| Data build | `scripts/build_places.py` produces `data/places.json` and `data/places-data.js` | `scripts/build_routes.py` produces `data/routes.json` and `data/routes-data.js` |
| Raw downloads (git-ignored) | `data/raw-cache/` (TIGER 2026, about 190 MB) | `data/raw-cache/` (Caltrans GeoJSON); TIGER county is read from LA Footprints' cache |
| Renderer (browser and Node) | `interactive/badge.js` | `interactive/poster.js` |
| Interactive | `interactive/index.html`, `app.js`, `style.css` | same |
| Artwork and JPGs | `scripts/make-artwork.mjs` (headless Chrome with a temporary profile in `qa/.tmp`, plus `sips`) | same |
| Research docs | `research/*.md`; `scripts/build_docs.py` renders them to `research/method-and-sources.html` | same |
| Provenance | `data/provenance.json` (`qa/tools/provenance.py` writes both) | `data/provenance.json` |
| Portfolio page | `other-work/la-footprints.html` | `other-work/freeway-frequencies.html` |

## Rebuild order

1. Data build (`--offline` reuses the caches).
2. `ttf_glyphs.py`.
3. `node scripts/make-artwork.mjs`.
4. `build_docs.py`.
5. `qa/tools/provenance.py`.
6. `xmllint` on the exports and `node --check` on the JS.
7. Empty `qa/.tmp` except `.gitignore`.

## Progress log

- [x] Phase 0: preflight and baseline hashes
- [x] Phase 1: data built and verified
- [x] Phase 2: visual studies. LA: A archival stamp, B modular tile, C compass mark (chosen). FF: poster studies.
- [x] Phase 3: interactives, pages and registration
- [x] Phases 4–5: exports, hero and thumbnails
- [x] Refinement cycle 1 (creative). Generation diagram re-laid out (2400×900). Freeway posters: the `−45°` label rendered as `?45°` because the glyph was missing; fixed. Map normals smoothed over ±1.2 km.
- [x] Refinement cycle 2 (interaction and accessibility). Removed `aria-pressed` from the FF play/pause button, whose label already changes. Moved the LA live region onto the text reading. Static ARIA, label and focus review.
- [x] Refinement cycle 3 (research and presentation). Reach label "A ten-minute walk" (500 m) was inaccurate; it is now "A short walk". Research docs, HTML method pages (the `.md` links would break on GitHub Pages), provenance, and reproducible JPG derivation.
- [x] Phase 9 audit (see FINAL-REVIEW §H)
- [ ] Interactive browser testing: **blocked by the site lock; Iris to decide** (FINAL-REVIEW §F)

## Update: Personal Atlas, Breathing Space, Souvenirs of the Ordinary (2026-12-13)

**Freeway Frequencies is paused.** Nothing in it was changed in this phase. One exception: `qa/tools/provenance.py` briefly rewrote FF's `data/provenance.json`. That file was restored from the git index, which matches the pre-AD02 baseline hash `f58492cc…`. The tool now writes the FF manifest only with `--with-ff`. Earlier AD02 FF changes are listed in FINAL-REVIEW §I.

### LA Footprints changes in this phase

- **My LA atlas.** `scripts/build_atlas.py` produces `data/atlas.json` and `atlas-data.js`, with raw responses in `data/sources/atlas-lms-*.json`. It covers nine places named by Iris. Laguna Beach is *Beyond LA*, built from Orange County TIGER data.
- **Engine** (`interactive/badge.js`):
  - meaning questions (`MEANINGS[].ask`);
  - optional second meaning (a halo);
  - My LA / Beyond LA headers and credits;
  - `stage()` for the method stepper;
  - `token()` and `tokenSheet()` for the two-sided memory token;
  - the sheet fills nine places and shows second meanings.
- **Maker** (`interactive/app.js`), shared by the project page and the full-screen tool. The new features are guarded, so a page without the new IDs keeps working:
  - second-meaning select (`#laf-second`);
  - private memory field (`#laf-memory`);
  - Badge / Memory token preview (`name="laf-view"`);
  - token download (`#laf-token`);
  - in the collection: written memories, "Add" another memory, "Turn over", and a token export;
  - collecting the same footprint again with new words adds a memory to it.

  Storage key unchanged (`laFootprints.collection.v1`); new fields are validated on load.
- **Project page** (`other-work/la-footprints.html`, `page/page.css`, `page/page.js`) rebuilt as a quiet editorial page, in this order:
  1. hero (My LA 01 mark);
  2. the question;
  3. Iris's narrative and the three ideas;
  4. My LA: nine entries, each showing question → her words → reference point, then a Beyond LA colour field;
  5. Your LA: a two-column, artwork-first maker with progressive disclosure (place picker with previous/next, filterable directory and map; six colour swatches with their question; "In your words"; a closed "Refine"; one solid action);
  6. twelve starting places;
  7. method stepper;
  8. five applications;
  9. testing framework;
  10. credits.

  Space Grotesk Regular/Bold now ship in `fonts/` (OFL).
- **Artwork** (`node scripts/make-artwork.mjs`):
  - `10-my-la-sheet.jpg`;
  - `11-app-memory-tokens.jpg`;
  - applications 06–09 use My LA, with questions on the meaning cards and a wall where tokens are pinned words-side to the wall, fanned out with leader lines to their true positions;
  - `exports/my-la/*`.
- **Docs.** METHODOLOGY, SOURCES, RESEARCH and DESIGN-SYSTEM were updated and `method-and-sources.html` was rebuilt. LA `data/provenance.json` was regenerated (123 files, plus the atlas).

### Tests run in this phase

- `node --check` on `badge.js`, `app.js` and `page.js`.
- 79 Node assertions:
  - token front identical with and without words;
  - front roads equal the mark roads for all 21 places;
  - rings = number of written memories, capped at 12;
  - non-Latin memories kept and escaped;
  - six questions present;
  - the second meaning never moves geometry;
  - every element ID the scripts use exists in both pages or is guarded;
  - no duplicate IDs.
- HTML tag balance; image dimensions match the declared `width`/`height`; no remote references; `xmllint` on all exported SVGs; protected-file hashes.
- **Not run:** browser tests at 1440×900 and 390×844. Both pages load the site lock, and it was not bypassed. Visual review was done on the rendered artwork only.

### Publication risk

`qa/` (this file, FINAL-REVIEW, studies, baselines) sits inside the static web tree, so it would be publicly reachable if deployed. It contains no secrets or confidential material, but consider excluding `qa/` before publishing.

## Update: final creative development (2026-12-13, later)
- **Page:** generated by `scripts/build_page.py`; do not hand-edit `other-work/la-footprints.html`. Six parts: hero, My LA, Your LA, From marks to objects, Beyond the personal, Project notes.
- **Rebuild order:**
  1. `node scripts/make-artwork.mjs`
  2. `python3 -I scripts/build_page.py`
  3. `build_docs.py` (see METHODOLOGY §6)
  4. `python3 -I la-footprints/qa/tools/provenance.py` (LA only, from `assets/projects`)
- **Tests:** `node qa/tools/test.mjs` (93 Node assertions). Browser acceptance: `qa/tools/accept.mjs` (headed, waits for a manual unlock).
- **Release:** see `qa/RELEASE-ALLOWLIST.md`.
- **Open:**
  - browser acceptance;
  - Iris's acceptance of the County terms;
  - excluding `qa/` from the build;
  - optional maker list refinements.

## Update: editorial and composition refinement (13 December 2026)

- New build inputs: `page/layout.json` (hero and My LA plate geometry) and `scripts/compose.mjs` (draws and exports them; `node scripts/compose.mjs` renders review studies to `qa/.tmp/layout/`).
- Rebuild order is unchanged: `make-artwork.mjs` (now imports `compose.mjs`), then `build_page.py` (now also reads `layout.json`), then `build_docs.py`.
- To move or resize anything on the hero or the plate, edit `layout.json`, check the studies, then rebuild. Do not position marks by hand in CSS.
- Tests: `node qa/tools/test.mjs` (167). Browser acceptance: `qa/tools/accept.mjs`, updated for the five-mark hero and the plate and reader. It still has not been run; it needs Iris to unlock the page.
- Details and scores: `qa/FINAL-REVIEW.md` §K.
