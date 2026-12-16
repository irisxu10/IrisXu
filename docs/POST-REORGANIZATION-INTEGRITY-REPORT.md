# Post-reorganization integrity report

Date: 2026-12-16. Scope: the published site (everything GitHub Pages serves: no `_`/`.` paths, no
`_config.yml` excludes, no gitignored local-only folders): 993 files, 57 HTML pages.
Method:
1. A static scan resolves every reference against the filesystem with exact case: HTML `src`/`href`/`srcset`/`poster`, inline and file CSS `url()`/`@import`, JS `import`/`import()`/`new URL(…, import.meta.url)`/`fetch`, and asset-like string literals. JS strings are resolved from the script itself and from every page that loads it.
2. A browser crawl: local `python3 -m http.server` plus headless Chrome, 1440 and 390 px (390 with touch/mobile emulation). The site lock was intercepted inside the test browser only.
3. Every request URL and every same-origin link was re-checked for exact filesystem case, because the macOS server is case-insensitive and GitHub Pages is not.

## A. Routes checked

All 57 published HTML pages, at both widths (114 renders):
- **Site pages (7):** repo-root redirect, `iris_workz/` home, About, `mdp.html`, Writings, Projects, Artworks.
- **Project pages (13):** all 11 local destinations in `project-data.js`, plus Material Archive and One Object.
- **Interactives and method pages (7):** Mountain Field, Afterimage field, Campsite v2, LA Footprints tool and method page, Freeway Frequencies tool and method page.
- **Adaptive Surfaces (2):** lock screen and `app/`.
- **Legacy redirect stubs (15):** 13 under `iris_workz/mdp/` and `iris_workz/other-work/`, plus 2 under root `adaptive-surfaces/`. Each was followed to its target.
- **Internal pages (13):** 5 prototypes, 3 Mountain QA checkpoints, 5 QA study sheets.

Also checked: all 149 distinct links found on those pages and all 474 distinct same-origin requests. Every same-origin link was fetched.

## B. Old path references found

- **Public pages, CSS, JS, data:** 0 references to `mdp/`, `other-work/`, `other works/`, `assets/projects/`, `exposure.html`, `catletter.html`, `thesis.html`, `playground.html` or `sofa-and-i/`. The only exceptions are the redirect stubs themselves.
- **178 text matches remain, all intentional or historical:**
  - `README.md` line describing the redirect folders (1).
  - LA Footprints QA records: `FINAL-REVIEW.md` (16), `RELEASE-ALLOWLIST.md` (8), `SESSION-HANDOFF.md` (8), `acceptance/report.json` (2), `baseline*/` hash and status logs (7).
  - Thesis evidence audit `README_FOR_CODEX.md` (4).
  - Mountain `qa/checkpoint-v1/` and `checkpoint-v2/` page snapshots (132). These are copies of earlier page versions, written for the old `other-work/` location.
  - Outside the published tree: root `REPOSITORY_CLEANUP_PLAN.md` and `.claude/settings.local.json` (local permissions) are historical or local.

## C. Fixes made

None were needed in this pass: no public route, link, script, style or asset was broken.
(The reorganization pass had already fixed the Mountain Field back link, `../../../../other-work/…` → `../../../`,
which returned 404 before the move.)

## D. Asset failures

- **Public pages:** 0 images with a failed load, 0 video errors, 0 font load errors, 0 network 404s.
  - All 12 homepage card images load at 1440 and 390, including The Mountain Is You's mobile image.
  - Runtime-built paths resolve: the Mountain `ASSET + "data/ridges.json"` and `-m.jpg` maps, the ArtQuest `IMG + id + ".jpg"`, and Mountain Field `data.js` maps.
- **Internal pages:** the Mountain `qa/checkpoint-v1/v2` snapshots request about 40 files that don't exist at their relative paths, plus 11 broken links. The same counts appear in the pre-move tree (`pre-projects-restructure`). Nothing links to these pages.

## E. Script / CSS failures

0 failed scripts, 0 failed module imports, 0 uncaught exceptions, 0 empty or unloadable stylesheets on public pages.
The static scanner's 101 "unresolved JS string" hits are all non-runtime:
- Download file names, such as `my_coffee_visualization.png`.
- Node build scripts whose paths are relative to their own working directory (`scripts/make-artwork.mjs`, `env.mjs`, `compose.mjs`, `qa/tools/*`).
- Tool names in `project-data.js` ("p5.js") and regex text in `header.js`/`footer.js`.

## F. Case-sensitivity fixes

None needed.
- Every reference on public pages (static scan) and every URL the browser actually requested matches the on-disk case exactly.
- The only non-matches are the missing checkpoint files in §D.
- Mixed-case names in use: `CONO.png`, `Cat.png`, `G1.jpg`, `S0.jpg`, `Poppins-Bold.ttf`. All are referenced with matching case.

## G. Local-path leaks

- **Public HTML, JS and CSS:** none. There are no `file://` URLs, `/Users/…`, `~/Desktop` or `localhost` URLs in page code or visible copy. A `Desktop/tablet` match in `style.css` is a CSS comment.
- **Published documentation (pre-existing, not public UI):**
  - `mdp_digital-heritage/assets/qa/SOURCE-AUDIT.md` names the local source PDF path (`~/Desktop/All Things Folder/申请/P/Digital Heritage.pdf`).
  - `the-mountain-is-you/assets/qa/SOURCE-AUDIT.md` names `~/Desktop/My Artwork/Mountain/…`.
  - The LA Footprints QA records contain `localhost` test URLs.
  - These files are reachable on Pages (`…/qa/…`) but linked from nowhere. Left unchanged: removing or excluding them is a publishing decision, not a breakage.
- **Development docs (`README.md`, `qa/tools/*`):** these mention `127.0.0.1` / `localhost` on purpose, for local preview.

## H. GitHub Pages path risks

- **Root-relative URLs (`/…`):** 0. Every internal URL is relative, so it works under `/IrisXu/`.
- **Absolute URLs:** only the canonical links in redirect stubs (full `https://irisxu10.github.io/IrisXu/…`) and external links.
- **Underscore and dot paths:** no published page depends on one. `projects/_template/` is unpublished on purpose.
- **Jekyll:** no published `.md`/`.html` file that this reorganization touched contains Liquid syntax (`{{`, `{%`) or front matter. `docs/` and `REPOSITORY_CLEANUP_PLAN.md` are excluded in `_config.yml`.
- **External links (23):** all syntactically valid `https://`. They point to the Getty collection, Census TIGER, Caltrans and LA County GIS, XXU_Artcenter and Instagram. None are local or localhost.

## I. Console / network

- **Public pages:** 0 console errors, 0 page errors, 0 failed requests, 0 HTTP ≥ 400 at both widths.
- **Redirect stubs:** all resolve to their targets, keeping `?query` and `#hash`.
- **Anchors:** 0 broken in-page anchors, and 0 `href="#"`, empty `href` or link without an accessible name.
- **HTML structure:** duplicate IDs only in the internal QA study sheets (`ad02-pass-a.html` ×3, `studies.html` ×2, both pre-existing).

## J. Responsive test

- **1440 and 390 (mobile, touch):** no horizontal overflow on any public page.
- **Homepage:** at both widths, 14 Archive links (2 navigation, 12 project cards) in the unchanged order. Every card image loads and every project link reaches its new route. Hover/focus visibly changes all 12 cards.
- **Not tested:** the 768 width (tablet) was not part of this pass. The reorganization pass found no regressions at 768 (pixel comparison of every page against the pre-move tree).
- **Internal pages:** only the QA study sheets overflow, because they are wide-format contact sheets by design.

## K. Remaining issues

1. **Adaptive Surfaces — unlocked exhibition not testable here.**
   - **Verified:** the lock screen, the service worker at the new scope, and refusal of a wrong password. `app/` returns a locked browser to the lock screen, and all 72 encrypted files under `x/` serve with HTTP 200.
   - **Why the move cannot break it:** all 76 build files are byte-identical to the pre-move build, and the build uses only relative paths, so the move cannot have broken its asset loading.
   - **Not verified:** Series, Compare, Detail, FRONT/BACK, LIGHT and TILT need the password, which is not stored anywhere. Open it once to confirm.
2. **The Mountain Is You `assets/qa/checkpoint-v1/` and `checkpoint-v2/` (pre-existing).** These historical page snapshots load with missing images and styles. Nothing links to them. Options: leave as records, or delete them as QA copies (their `mountain.js` copies are byte-identical to `page/mountain.js`).
3. **LA Footprints method page markup (pre-existing).**
   - A `*` inside a code span in `research/METHODOLOGY.md` (`lms-*.json`) is converted to `<em>` by `scripts/build_docs.py`, giving mis-nested `<code>/<em>` on line 72 of `research/method-and-sources.html`.
   - The page renders and has no errors. Fixing it means changing the generator or the source Markdown, so it was left for a decision.
4. **Local source paths in published QA Markdown (pre-existing).** See §G.

Nothing was committed, pushed or deployed. Nothing is staged.
