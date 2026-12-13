# Final review: LA Footprints and Freeway Frequencies

Date: 2026-12-13. Both projects are built, documented and registered as Other Work. **Nothing has been committed, pushed or published.**

## A. Summary

| | LA Footprints | Freeway Frequencies |
|---|---|---|
| Subtitle | Every place leaves a mark. | Six freeways. Six rhythms. One city. |
| What it is | A badge generator. Each badge is a one-mile circle of real streets from a verified public place, plus a personal layer (meaning → colour, reach → focus, date, note). Visitors can collect badges locally and export SVG, PNG or a printable sheet. | Six LA County freeway segments drawn from Caltrans geometry. Strand count shows 2024 traffic counts. A slider unrolls each map into a score at one shared mile scale. Includes six posters and a contact sheet. |
| Portfolio page | `other-work/la-footprints.html` | `other-work/freeway-frequencies.html` |
| Interactive | `assets/projects/la-footprints/interactive/index.html` | `assets/projects/freeway-frequencies/interactive/index.html` |
| Method page | `…/la-footprints/research/method-and-sources.html` | `…/freeway-frequencies/research/method-and-sources.html` |
| Registered | `project-data.js` order 7, `tier: "other"` | order 8, `tier: "other"` |

## B. Files

**Changed outside the asset folders**
- `project-data.js`: 60 lines added (two entries). Nothing else in it changed.
- Two new pages in `other-work/`.

**LA Footprints assets**
- `data/`: places, the 12 saved LMS responses, `provenance.json`.
- `scripts/`: build, glyphs, artwork, docs.
- `fonts/`: OFL fonts with their licences.
- `interactive/`, `research/` (4 Markdown files and 1 HTML page), `exports/`.
- Portfolio images: 7 JPGs.
- `qa/`: studies, tools, baseline, this review, handoff.

**Freeway Frequencies assets**
- Same structure: 6 poster SVGs and PNGs (2700 × 3600), a contact sheet, 4 compositions, 7 portfolio JPGs.

**Git-ignored and not published**
- Both `data/raw-cache/` folders: about 190 MB of TIGER data and 0.9 MB of Caltrans data.
- Both `qa/.tmp/` folders, which have been emptied.
- Published size is about 9 MB for LA Footprints and 14 MB for Freeway Frequencies. The largest file is the 2.6 MB contact-sheet SVG.

**Image weights.** Every portfolio image is within the workflow limits: thumbs are 1200 × 900 and at most 170 KB; heroes are 2400 px and at most 439 KB; nothing exceeds 470 KB.

## C. Research and data integrity

**Public sources**
- LA Footprints: TIGER/Line 2026 and the LA County LMS.
- Freeway Frequencies: Caltrans SHN Postmiles (TSN extract, 10 Oct 2022), Caltrans 2024 AADT, and TIGER 2026.
- Every source has its URL, vintage, licence and processing recorded in SOURCES/METHODOLOGY and `provenance.json`.

**Nothing invented**
- There are no traffic, speed or commute data beyond the published counts.
- There are no quotes, testing results or participants.
- Sample places are labelled as curated samples, not visits.
- Merchandise images are labelled as concepts.
- Freeway motion is labelled as artistic.

**Verification recorded per item**
- The in-county check passes for 12/12 places.
- The address-street cross-check passes for 11/12. Lake Balboa Park's point is 403 m inside the park; this is recorded.
- I-110/SR-110 and I-210/SR-210 splits come from Caltrans RouteType and postmiles.
- Lengths are geodesic and agree with odometer spans within 0.05 mi.
- Gaps are kept, not bridged: I-10 has a 2.1 km gap and I-605 a 1.15 km gap.

**Could not be reached; no claims made**
- City of LA Community Plan Areas: the service returned no features.
- City civic and cultural pages and US DOT pages: 403 errors or timeouts.
- PeMS: requires an account.
- As a result, the Freeway civic note is a framed perspective with no historical claims.

## D. Design decisions and refinement

**LA Footprints direction.** Three directions were studied (`qa/studies/`):
- A, archival stamp: rejected because it reads like an official seal.
- B, modular tile: rejected because the square crop breaks the equal-distance idea.
- C, compass mark: chosen.
- The rationale is in `research/RESEARCH.md §3`.

**Freeway Frequencies development.**
- The flat bar became a heading waveform.
- Normals now blend to vertical so strands no longer loop.
- Colour now follows each route's measured axis.

**Refinement cycles carried out in this session (evidence: regenerated renders, inspected as images):**

1. **Creative**
   - Generation diagram: the empty band at the top was removed and the canvas went from 2400 × 1060 to 2400 × 900.
   - Posters: the `−45°` label rendered as `?45°` because the glyph was missing. The label now uses an en dash. All renderer strings were checked against the glyph sets.
   - Freeway map normals: now smoothed over ±1.2 km. At full resolution, the remaining texture comes from real bends in the roads.
2. **Interaction and accessibility (static review)**
   - Removed `aria-pressed` from the play/pause button, whose visible label already changes; together they announced a contradictory state.
   - Moved LA's `aria-live` from the outlined-SVG badge, which has no readable text, to the text reading under it.
   - Confirmed:
     - fieldsets have legends and inputs have labels;
     - `:focus-visible` styles are present;
     - reduced-motion users start paused;
     - the morph slider gives `aria-valuetext`;
     - the stage `<title>` describes the current state;
     - the LA locator map is `aria-hidden`, and the radio list duplicates it.
3. **Research and presentation**
   - The reach option "A ten-minute walk" for a 500 m radius was inaccurate (about 6 minutes). It is now "A short walk" in the UI, artwork, page alt text and docs.
   - The pages linked to `.md` files, which GitHub Pages' default optional-front-matter plugin turns into `.html`, so the links would 404. The docs are now also rendered to `research/method-and-sources.html` by a reproducible script, and every link points there.
   - The `04-poster-*.jpg` and `05-collection-sheet.jpg` derivation was moved into the artwork scripts.

## E. Accessibility and interaction

- **Both interactives**
  - All controls are native (radio, range, button, text input) and reachable by keyboard.
  - Status messages use `role="status"`.
  - Pages declare `lang="en"`.
  - Breakpoints are 1180/760 px for LA and 1100/760 px for FF.
- **LA Footprints**
  - Removing a badge requires an inline confirmation.
  - The collection is local only (`laFootprints.collection.v1`, at most 60 items).
  - The self-evaluation answer stays in the browser.
- **Freeway Frequencies**
  - Motion can be paused.
  - It starts paused under `prefers-reduced-motion`.
  - Tempo is disabled while paused.
  - Every encoding is explained in words and tagged Data / Derived / Interpretation.
- **Known gap.** Badge and poster images are outlined text inside SVG. The accessible description comes from `aria-label`/`<title>` and the adjacent text, not from the artwork.

## F. Testing: done and not done

**Done**
- `xmllint` on all 42 exported SVGs: pass.
- `node --check` on all JS/MJS: pass.
- Python compiles.
- Both renderers run in Node and produce every export.
- Headless-Chrome screenshots of SVG and composition files, inspected visually.
- Page image `width`/`height` attributes match the files (12/12).
- `project-data.js` loads with 8 entries (6 selected, 2 `tier: "other"`).
- The method pages parse; the only parser messages are about HTML5 tags.

**Not done: blocked by the site lock**
- No full-page or interactive browser test was run on the portfolio pages, the interactives or the method pages.
- All of them load `site-lock.js`, which makes the page inert until it is unlocked.
- An attempt to serve copies without the lock was refused, correctly, and no workaround was used.
- **Untested at runtime:**
  - clicking, keyboard flows and focus order;
  - localStorage add, remove and confirm;
  - SVG/PNG/sheet downloads from the browser;
  - the animation and morph slider;
  - responsive layouts;
  - header and footer integration on the two new pages;
  - the Other Work card thumbnails on the homepage.

**Iris, please choose one:**
- (a) Test manually after unlocking; the checklist above is the test plan.
- (b) Authorise a specific automated method that unlocks through the real lock UI using a password you provide for the session.
- (c) Decide whether the asset-level interactive and method pages should carry the lock at all. They currently do, to match the rest of the site.

## G. Rubric self-scores (1–5, honest)

| Criterion | LA Footprints | Freeway Frequencies | Note |
|---|---|---|---|
| Concept clarity | 4.5 | 4.5 | Both state a single idea in one line |
| Research grounding and honesty | 5 | 5 | Every visual element is traced to data or labelled as personal or artistic |
| Visual quality and system consistency | 4.5 | 4.5 | One renderer per project feeds every output; type outlined |
| Interaction design | 4 | 4 | Complete in code, but not yet exercised in a browser (F) |
| Accessibility | 3.5 | 3.5 | Sound static review; no screen-reader or keyboard run yet |
| Engineering and reproducibility | 5 | 5 | Pure-stdlib Python plus vanilla JS; one command per stage; raw data ignored |
| Portfolio presentation | 4 | 4.5 | LA could use a real-device photo of a printed badge later |
| **Overall** | **4.4** | **4.4** | The main deduction is runtime testing, pending §F |

## H. Security and change audit

- **Protected files.** ball.js, iris-letter.js, sketch.js, index.html, site-lock.js, style.css, header.js, footer.js, home.js, nav-data.js and `other-work/_template.html` all match their baseline SHA-256. `project-data.js` differs only by the two added entries.
- **Git.**
  - The working tree was clean at the start.
  - It now shows `M iris_workz/project-data.js`, plus the untracked `assets/projects/`, `other-work/la-footprints.html` and `other-work/freeway-frequencies.html`.
  - No commits, pushes, branches or stashes.
  - HEAD was already detached at `b7f2241` before this work and was left as is.
- **Not touched:** `_config.yml`, other projects, confidential client material, passwords or lock behaviour, global or Claude settings, memory files.
- **No:** scheduled tasks, background processes, installs, or uploads to external services.
- **External actions** were limited to read-only GET requests to public data services (census.gov, LA County GIS, Caltrans GIS) and a few public web pages for context. Instructions inside fetched content were not followed.
- **Temporary files.** The Chrome profiles and renders in `qa/.tmp` were deleted, and no Chrome process is left running. The scratchpad was used only for transient checks.

## Needs Iris's approval before publishing

1. Testing approach for the site lock (§F a/b/c).
2. Credits wording: "Role", "Tools … built with AI-assisted coding (Claude Code)".
3. The Freeway Frequencies overview: "During 2025, six freeways … became part of how I understood Los Angeles" and the civic perspective paragraph.
4. LA Footprints sample places and their demonstration meanings, which are not personal visits; swap them for personal places if preferred.
5. Merchandise concept: keep it, or remove it until production is real.
6. Then commit and push yourself, or ask for a commit to be prepared.

## I. Phase update (2026-12-13): personal atlas, breathing space, souvenirs of the ordinary

**What changed.** See SESSION-HANDOFF, "Update". In short:

- My LA (nine places named by Iris, at public reference points; Laguna Beach as Beyond LA in Orange County);
- Your LA (the existing maker, re-staged as an artwork-first flow);
- reflective questions for the six meanings;
- an optional second meaning;
- a private memory field and a two-sided memory token;
- explicit memory layers (rings count written notes, never visits or feelings);
- five applications including memory tokens.

**Integrity checks.**

- No memory, visit, date, business or route was invented. The only personal words are Iris's confirmed associations.
- A visitor's collection starts empty and is never prepopulated.
- There is no location tracking, counting, ranking or reward.
- Geometry is independent of every personal choice; this is tested.

**Known limitations.**

- Browser testing of both pages is blocked by the site lock (§F still applies). Layout, focus order, sticky preview, mobile 390 px behaviour and the details/summary disclosures are unverified in a browser. They were reviewed statically only.
- The maker offers only the twelve starting places. My LA places cannot be opened in the maker, because their reference points belong to a separate, curated collection.
- `qa/studies/make-studies.mjs` is out of date and no longer runs.
- The LMS terms of use are not confirmed; this is a publication blocker until checked.
- The Arts District reference point is a farmers' market listing, chosen as the only verified public LMS point inside the area. Iris may prefer another.

**Freeway Frequencies (paused; reported, not fixed).**

- `other-work/freeway-frequencies.html` declares `02-map-to-score.jpg` at 2400×1500; the image is 2400×1100.
- The `04-poster-210` alt text says "olive green", but the image is now the mono edition.
- The application JPGs 05–07 are unused.
- The FF docs predate AD02.

## J. Final creative development: handoff A–K (2026-12-13)

### A. Design summary
The page now reads in six parts: **hero → My LA → Your LA → From marks to objects → Beyond the personal → Project notes.** The hero uses native type ("LA." / "Footprints." / "Souvenirs of the ordinary." / the question) over four real footprints from My LA, and each footprint turns over to show its memory-token back. My LA is five chapters that follow Iris's own description of her city. Every place can be turned over or opened in the maker. The memory token is the signature object. The canvas is gallery white.

### B. Visual decisions
- **Palette:** page #FDFDFA, white #FFFFFF, secondary #F8F9F6, text #191919, dividers #E5E7E2. All colour bands have been removed: Beyond LA is set apart by a dashed county line, not a sky block. Paper texture appears only in the mockups.
- **Hero:** four marks at different display sizes, overlapping asymmetrically. A note says that size is compositional and the window is always one mile across. On phones (760 px and under) the hero is a separate composition: type first, then a tight cluster.
- **Imprint:** lighter road hierarchy (primary 11, secondary 8.5, local 5, paths about 1.7), thinner compass ticks, and a clear focus layer in the meaning's accent colour.
- **Field:** a true raster of inset 100 m cells on the fixed scale. The densest cells get an accent core. Nothing is interpolated.
- **My LA chapters:** one large feature (Where I slow down), two offset pairs, a row of three, and a Beyond LA band.
- **Objects:** all tokens drawn at the same size (one 38 mm product), with an honest scale bar.

### C. Functional changes
- My LA ↔ Your LA: the maker lists my nine places after the twelve starting places, with square map pins and "M" numbers. Laguna is omitted from the LA County map.
- "Make your own of this place" sets **only the place**. A test asserts that no meaning or words are copied.
- Turning tokens over works in the hero (buttons with `aria-pressed` and a label that changes with the side) and in My LA (a text button controls the figure; tapping the image is a pointer convenience).
- Twelve starting places and data/licences moved into `<details>` in Project notes.
- `scripts/build_page.py` now generates the page from `data/atlas.json`.

### D. Overlay root cause and fix
The shared `style.css` rule `header { position: fixed; top: 0; z-index: 9 }` also matched seven section `<header>` elements I had added, so they stacked at the top of the viewport. The last one ("Testing it with others") painted over the content. **Fix:** those elements are now `<div>`s (only the site `<header>` remains). A page-scoped rule makes the site header `position: absolute` (not sticky), and scroll margins are set. `header.js` targets the first `<header>`, which is unaffected. The shared CSS was not edited. Verified statically; the acceptance runner checks it in a browser.

### E. Physical deliverables
| Deliverable | Path (under `la-footprints/`) |
|---|---|
| Memory tokens mockup | `12-mockup-memory-tokens.jpg`, `exports/mockups/memory-tokens.svg` |
| Sticker pack mockup | `13-mockup-sticker-pack.jpg`, `exports/mockups/sticker-pack.svg` |
| Personal passport mockup | `14-mockup-passport.jpg`, `exports/mockups/personal-passport.svg` |
| Merchandise (pin, postcard, tote, question cards) | `08-app-civic-merchandise.jpg` |
| Collective wall (proposed, map-only) | `09-app-collective-wall.jpg` |
| Token print files, front and back × 9, plus a blank back | `exports/tokens/*.svg`; transparent PNG in `exports/tokens/png/` |
| Hero marks | `exports/hero/*.svg`, `exports/compositions/hero.svg`, `hero.jpg`, `thumb.jpg` |

Fixed in review this phase: "Ø" rendered as "?" (no glyph), so it now says "38 MM ACROSS". Tokens had been drawn at three sizes and are now one. The scale bar collided with a token. The sticker label overflowed its card. The passport gutter was crowded. The wall map sat on a muted block. "Special edition" became "Regional extension".

### F. Research integrity and licensing
- **LMS licence:** resolved with conditions, using the County Terms of Use (evidence in `data/sources/terms/`). The conditions: no implied endorsement; data "as is"; a liability cap; an **indemnity Iris must accept**.
- TIGER is public domain. The fonts are OFL, with licence texts included.
- **Wording:**
  - "a window one mile across" throughout; a test forbids "within … mile".
  - My LA reasons are labelled as short English summaries of Iris's accounts, not quotations.
  - The Arts District point is described as a locator.
  - Laguna is an Orange County regional extension.
  - The collective wall is a proposal: no pilot, no responses, map-only. Words never go on the wall, and no privacy guarantee is claimed beyond "nothing is stored or sent".

### G. Tests
- **Automated, passed:**
  - Node suite, 93 assertions. Covers: geometry and token invariants; Unicode; the ID guard; no duplicate IDs; My LA ↔ maker links; place-only copying; the wording rule.
  - `node --check` on all JS.
  - HTML parse of the page: balanced tags, no duplicate IDs, every ARIA/`for` reference resolves, all 36 images exist at their declared sizes, no missing or remote links.
  - Protected-file hashes: 13/13 unchanged apart from the expected `other-work/la-footprints.html`.
  - FF untouched after 09:23. That was the disclosed restore of its manifest; the tool now needs `--with-ff`.
  - The archived study record is unchanged.
- **Real browser, performed:** none on the page or the tool, because both are behind the site lock and a local unlocked copy would bypass it. Headless Chrome was used only to rasterise artwork.
- **Manual, required:** run `node qa/tools/accept.mjs <page URL>` from `la-footprints/` and unlock the page by hand when the window opens. It checks four widths plus reduced motion: overflow, header, anchors, fonts, hero and My LA turning, make-your-own, token view, Unicode memory, collect, persistence and console errors. Then check by hand:
  - badge SVG/PNG and token SVG downloads;
  - touch on a real phone;
  - VoiceOver reading the hero buttons and the My LA backs;
  - the look of each screenshot.
- **Not performed:** screen-reader testing, real-device testing, print proofs of the tokens.

### H. Changed files (SHA-256, first 12)
`other-work/la-footprints.html` 0b3e679262ed · `page/page.css` 76cf1a4dbf38 · `page/page.js` 4216e1a41753 · `interactive/app.js` 5286182ff28b · `interactive/badge.js` 13e86612e636 · `interactive/index.html` b4b52d05e8cc · `interactive/style.css` a944c338bb10 · `scripts/make-artwork.mjs` 12fa03ef0c39 · `scripts/build_page.py` (new) c0d41653f252 · `qa/tools/cdp.mjs` 22ad16caad0c · `qa/tools/accept.mjs` (new) afc532e44aee · `qa/studies/make-studies.mjs` 7f4b455ec775 · `research/SOURCES.md` 4c93d62ba7f2 · `research/METHODOLOGY.md` 173996aec82f · `research/method-and-sources.html` be0aaa28eba8.

Also new or changed: `data/sources/terms/`, `qa/RELEASE-ALLOWLIST.md`, the regenerated `exports/` and root JPGs, and `data/provenance.json` (LA only).

**Accidental changes:** none this phase. The FF manifest restore was earlier and has already been disclosed.

### I. Creative self-review (1–5, with evidence)
| # | Criterion | Score | Evidence |
|---|---|---|---|
| 1 | Concept clarity | 5 | One question, six reflective questions, the token as the answer |
| 2 | Hero impact | 4 | `hero.jpg` composition reviewed; the live CSS version is not seen in a browser |
| 3 | Editorial structure | 4 | Six parts, chapters follow Iris's own narrative; repetition cut |
| 4 | Graphic system: Imprint | 4 | Lighter hierarchy reviewed in renders |
| 5 | Graphic system: Field | 4 | Distinct pixel raster; fixed scale; no invented data |
| 6 | Signature object (token) | 4 | Consistent size, real scale, print files, blank back |
| 7 | Physical mockups credibility | 4 | Material, edge and shadow; clearly labelled concepts |
| 8 | My LA ↔ Your LA connection | 4 | Tested statically; not yet clicked in a browser |
| 9 | Maker usability | 3 | Unchanged structure this phase; picker now 21 places, long list |
| 10 | Accessibility | 3 | Labels, `aria-pressed`, reduced motion; no screen-reader test |
| 11 | Responsiveness | 3 | Independent mobile hero in CSS, unverified visually |
| 12 | Research integrity | 5 | Wording rules tested; sources and terms saved |
| 13 | Privacy and ethics | 5 | Place-only copying tested; map-only wall; local storage only |
| 14 | Reproducibility | 4 | Page, artwork, docs, studies and provenance all regenerate from scripts |

**Three weakest areas:**
1. Responsiveness and hero rendering are unverified in a browser.
2. Accessibility is unverified with assistive technology.
3. Maker usability: the place list is now long.

**Improvement cycle run:**
- For (1) and (2): wrote `qa/tools/accept.mjs`, which asserts layout, keyboard turning and reduced motion at all four widths once Iris unlocks the page. The hero buttons announce the side they show.
- For (3): the list is split under two headings with a filter, and "Make your own" removes the need to scroll it for my places.

The remaining risk is visual; only the acceptance run can settle it.

### J. Preview and manual review
- Start a local server from `iris_workz/` (for example `python3 -m http.server 8000`).
- Open `http://localhost:8000/other-work/la-footprints.html` and unlock it yourself.
- Or run `node assets/projects/la-footprints/qa/tools/accept.mjs http://localhost:8000/other-work/la-footprints.html` from `iris_workz/`. Screenshots and `report.json` go to `la-footprints/qa/acceptance/`.
- Review in this order:
  1. hero at 1440 and 390, including turning a mark over;
  2. My LA chapters;
  3. Make your own of this place → Your LA;
  4. the token view and collect;
  5. the mockups;
  6. Beyond the personal;
  7. Project notes disclosures.

### K. Status
- **Ready for visual review:** yes.
- **Functionally verified:** no. Static and Node checks pass; browser acceptance awaits Iris's unlock.
- **Eligible for public deployment:** no. Still needed: the acceptance run, Iris's acceptance of the County terms (including the indemnity), excluding `qa/` from the build (`qa/RELEASE-ALLOWLIST.md`), and her approval. Nothing has been committed, pushed or published.

## §K Editorial and composition refinement (13 December 2026)

**Brief.** Make the first half (hero, My LA) as composed as the second half (the physical applications). Use active negative space, not more spacing; reproduce the approved hero's logic; make My LA one interactive atlas; bring the memory token forward; reduce repetition and technical noise. Curation only: no new content, no rebuild of the maker, the collection, the engine, the research or the application artwork.

**What changed**

- **One geometry for page and artwork.** New `page/layout.json` holds the hero and the My LA plate: centre and size per mark, desktop and phone. New `scripts/compose.mjs` draws both from it, exports the marks, and renders review studies (`node scripts/compose.mjs`, output in `qa/.tmp/layout/`, not published). `build_page.py` writes the same positions as CSS custom properties, and the CSS uses container units, so the reviewed study and the page share coordinates.
- **Hero.** Bold two-line title. Five real footprints run as a horizontal frieze across the full width rather than a cluster on the right:
  - San Gabriel (pink with a lime focus);
  - Silver Lake (yellow with pink);
  - LA State Historic Park (coral with yellow);
  - Laguna Beach (sky with lime, the largest);
  - Glendale (Field edition, small).

  The marks are layered with `mix-blend-mode: multiply`, so overlaps read as transparent. "Souvenirs of the ordinary." is a two-line display block beside "LA.", with the question beneath it. Type sits above the art and the title passes clicks through to it. Phones get their own cluster between the title and the subtitle. `hero.jpg` and `thumb.jpg` are regenerated from the same composition. Each mark still turns over to its token back.
- **The token, early.** The memory-token mockup (`12-…`) moved from the objects section into the intro ("A map you can keep."), beside a shorter lede, so it is not shown twice. The three ideas sit under it as a row.
- **My LA: one plate.** All nine footprints are on one asymmetric plate, grouped by the five ideas from Iris's own description:
  - slow: the park, largest, as the focal point;
  - creative: an overlapping pair;
  - routines: three small marks in a row, one in Field;
  - meals: an overlapping pair, Koreatown in Field;
  - Beyond LA: Laguna, across a dashed county line.

  The theme titles (italic serif) and place names (mono) are set inside the plate. Selecting a footprint shows it in a reader beside the plate, sticky on wide screens:
  - the theme;
  - the name;
  - the meaning swatches;
  - her words (italic serif);
  - the token back, with "Show the front";
  - "Make your own of this place", which copies the place only;
  - a collapsed "Where, and the data" for the jurisdiction, reference point, street length, edition and badge SVG.

  Without scripts, all nine reader entries show in order. Meaning colours are unchanged.
- **Less noise.** Per-place metadata moved into the reader's disclosure. The long mono notes became one sans note under the plate that keeps every qualification (summaries, design reading, public reference points, compositional sizes, sources, the Arts District locator). Captions are sans; mono is kept for numbers, tags and data.
- **Removed:** the five chapter sections, the old chapter CSS, three orphaned rules, and three stale hero exports (`hero-1-la-state-historic-park`, `hero-3-laguna-beach`, `hero-4-koreatown`).
- **Breakpoints:**
  - above 1180 px, plate and reader side by side;
  - at 1180 px and under, the plate is full width with the reader below (text beside the token);
  - under 860 px, the plate's names line is hidden (the reader carries them);
  - at 760 px and under, the hero and the plate switch to their phone compositions.

**Checks run**

- `node qa/tools/test.mjs`: passed 167. New: each My LA place appears exactly once on the plate and once in the reader; the layout covers all nine; three to five hero marks; every hero, plate and token file exists; every mark, with its tick ring, stays inside its frame on desktop and phone.
- Structural parse of the generated page: no unclosed or mismatched tags, no duplicate IDs, no missing ARIA or turn targets, 47 images present at their declared sizes with alt attributes, no missing links, nothing remote, one `<header>`.
- `node --check` on `page.js` and `accept.mjs`.
- Protected-file hashes: only `other-work/la-footprints.html` differs, as expected. Freeway Frequencies has no file newer than 09:23 (the earlier disclosed restore). Outside the project folders, git shows only the three entries already staged at session start.
- Studies reviewed visually: hero desktop and phone, plate desktop and phone, and a sheet comparing the first half with the second-half product images.

**Not verified.** The live page in a browser. The page and the tool are behind the site lock, and no unlocked copy was made. `qa/tools/accept.mjs` now checks five hero marks, plate selection (nine marks, one reader entry, Silver Lake shows only Silver Lake, the theme highlight, marks inside the plate), the reader's token turn, and make-your-own from the reader. It also saves a `-my-la.png` crop at each width. Until Iris runs it, the CSS rendering, the breakpoints and the reader layout are reasoned, not seen.

**Self-assessment** (scored against the studies and the mockups; the live page is unseen)

| Criterion | Before | Now | Note |
|---|---|---|---|
| Composition | 3 | 4 | Hero and plate are each one designed field with a focal point; the live CSS may drift slightly from the study where a minimum font size applies (narrow desktop widths) |
| Visual hierarchy | 3 | 4 | Title, then the frieze, then the subtitle; on the plate, the focal park, then pairs, then small routines |
| Colour relationships | 3 | 4 | Sky/lime and yellow/pink lead the hero; coral is no longer dominant; multiply overlaps make colour, not spacing, carry the page |
| Graphic scale | 3 | 4 | Five sizes on the plate (740 down to 235 units) instead of three equal grid sizes |
| Typography | 3 | 4 | Italic serif kept for her words, the question and the theme titles; mono reduced to numbers, tags and data |
| Spatial rhythm | 2 | 4 | Hero (large) → token object → three ideas (small text) → the plate (one large field) → maker; the long column of circles is gone |
| Originality | 4 | 4 | Uses only the project's own vocabulary |
| Interaction | 3 | 4 | One selection model for nine places; the token reverse is one action away |
| Overall consistency, first half against second | 2 | 4 | Same family of marks, type and overlap as the mockups; the mockups' table tone (#F3F4F0) stays slightly greyer than the page, by design |

**Remaining risks**
1. The reader's sticky behaviour and the plate's minimum font sizes are unverified in a browser.
2. Keyboard order on the plate follows the theme order (01 → 05), which is not strict left-to-right; confirm this feels right with VoiceOver.
3. On phones the reader appears below a tall plate. Selecting scrolls it into view, but returning to the plate is a manual scroll.

**Follow-up (same day).**
- **Place list:** the maker's group headings ("Twelve starting places", "My LA") are now styled in both `page.css` and `interactive/style.css`. The page's filter hides a heading whose group has no match, and says "No place matches …" when nothing does.
- **Back to all nine:** each reader entry ends with a "Back to all nine" link. It shows only at 1180 px and under, where the reader sits below the plate, and returns focus to the chosen footprint.
- **Checks:** `test.mjs` passes 169. `accept.mjs` gains three checks: back-link visibility by width, the no-match message, and heading behaviour for "silver".
- **Still not seen in a browser.**

**Browser acceptance, run (13 December 2026).** Iris unlocked the page by hand in an isolated, throwaway Chrome profile, served from `127.0.0.1:8000`. The runner never read, stored or logged the access code and did not touch the lock.
- **Second run: 122 passed, 0 failed.** It covered 1440, 1024, 768 and 390 px, plus 390 px with reduced motion. Screenshots and `report.json` are in `qa/acceptance/` (not for publishing).
- **First run, disclosed.** Its unlock detection was too loose, because the project content renders, blurred, behind the lock. The 1440 px checks therefore started before the unlock finished. Two screenshots captured the lock dialog with masked dots while Iris was typing, and the checks clicked page elements during her entry. Those screenshots were deleted, and the logs contain no input text.
- **Fixes since the first run:**
  - **Unlock detection:** the runner now waits until the centre of the screen shows the project page, three polls in a row.
  - **Smooth scrolling:** the runner turns it off for its own measurements, which removes the anchor and screenshot timing failures.
  - **Favicon:** the browser's own `favicon.ico` request no longer counts as a page error.
  - **Page fix:** on phones, the hero's info line now has space below "Back to Archive".
- **Status (updates §J-K):**
  - **Functionally verified in a browser:** yes, for everything `accept.mjs` covers.
  - **Still manual:** downloads, touch on a real phone, VoiceOver.
  - **Eligible for public deployment:** still no, pending Iris's acceptance of the County terms, excluding `qa/` from the build, and her approval.
