# Repository cleanup — all projects in `iris_workz/projects/`

Date: 2026-12-16. Safety tag before the change: `pre-projects-restructure` (local, at `1e09c0b`).
Nothing was redesigned: page content, styling and interactions are unchanged. Only folders,
paths and unused files changed. This file is excluded from the Pages build (`_config.yml`).

## Before structure

```text
IrisXu/
├── adaptive-surfaces/            encrypted Adaptive Surfaces build (public, password-locked)
├── other works/adaptive-surfaces readable Adaptive Surfaces source (gitignored, local only)
└── iris_workz/
    ├── *.html, *.js, style.css   site pages and shared scripts
    ├── mdp/                      8 MDP project pages (*.html), _template.html, playground.html,
    │                             one-object/ (prototype), unknown-materials/ (Material Archive)
    ├── other-work/               3 project pages (*.html)
    └── assets/
        ├── projects/<slug>/      media, code, docs and tools for 13 projects (incl. retired sofa-and-i)
        ├── mountain/             camera originals for The Mountain Is You
        ├── Thesis_Visual_Evidence_Audit_2026-12-13/
        ├── about/                About page media
        └── ~45 loose files       legacy images (C*, CN*, Q*, G*, S*, Cat, CONO, me…), handpose.mp4, Poppins-Bold.ttf
```

## After structure

```text
IrisXu/
├── docs/REPOSITORY-CLEANUP.md
├── adaptive-surfaces/            redirect stub only (index.html, app/index.html, self-removing sw.js)
├── other works/adaptive-surfaces readable source — unchanged, still gitignored and local only
└── iris_workz/
    ├── index.html, about.html, mdp.html, writings.html, projects.html, artworks.html
    ├── ball.js, iris-letter.js, sketch.js, home.js, header.js, footer.js,
    │   nav-data.js, project-data.js, site-lock.js, style.css
    ├── assets/                   site-level only: about/, Poppins-Bold.ttf
    ├── mdp/, other-work/         redirect stubs only (old addresses)
    └── projects/
        ├── _template/            new-project starting point (underscore: not published)
        ├── adaptive-surfaces/    encrypted build (index.html, sw.js, lock.json, app/, x/)
        ├── freeway-frequencies/  index.html + assets/
        ├── la-footprints/        index.html + assets/
        ├── the-mountain-is-you/  index.html + assets/ (incl. source-photos/)
        ├── mdp_afterimage/       index.html + assets/ (incl. source-photos/ S0–S6)
        ├── mdp_artquest/         index.html + assets/ (incl. legacy/)
        ├── mdp_campsite/         index.html + assets/
        ├── mdp_coffee/           index.html + assets/ (incl. legacy/)
        ├── mdp_cono/             index.html + assets/ (incl. legacy/)
        ├── mdp_creative-tech-playground/  assets/ only — the project page is external
        ├── mdp_digital-heritage/ index.html + assets/
        ├── mdp_letter-from-your-cat/      index.html + assets/ (incl. legacy/)
        ├── mdp_one-object/       the V5 prototype (index.html, src/, tests/, docs)
        └── mdp_unknown-materials/ index.html (thesis page) + assets/ + material-archive/
```

Every project folder works the same way: `index.html` is the page and `assets/` holds
everything that belongs to it, with the internal layout it already had (page/, interactive/,
data/, scripts/, qa/, research/ …). Assets keep the same folder depth they had under
`assets/projects/<slug>/`, so paths between files inside a project did not change.
The `mdp_` prefix exists only in the filesystem; visible titles are unchanged.

## Project moves

| Old path (in `iris_workz/` unless noted) | New path (in `iris_workz/projects/`) |
|---|---|
| `mdp/thesis.html` + `assets/projects/unknown-materials/` | `mdp_unknown-materials/index.html` + `assets/` |
| `mdp/unknown-materials/` (Material Archive prototype) | `mdp_unknown-materials/material-archive/` |
| `assets/Thesis_Visual_Evidence_Audit_2026-12-13/` | `mdp_unknown-materials/assets/Thesis_Visual_Evidence_Audit_2026-12-13/` |
| `mdp/one-object/` | `mdp_one-object/` |
| `mdp/coffee.html` + `assets/projects/coffee/` + `assets/C.jpg` | `mdp_coffee/` (C.jpg → `assets/legacy/`) |
| `mdp/cono.html` + `assets/projects/cono/` + `assets/CONO.png` | `mdp_cono/` (CONO.png → `assets/legacy/`) |
| `mdp/artquest.html` + `assets/projects/artquest/` + `assets/G1.jpg`, `assets/Q.png` | `mdp_artquest/` (→ `assets/legacy/`) |
| `mdp/exposure.html` + `assets/projects/afterimage/` + `assets/S0–S6.jpg` | `mdp_afterimage/` (S0–S6 → `assets/source-photos/`) |
| `mdp/catletter.html` + `assets/projects/letter-from-your-cat/` + `assets/Cat.png` | `mdp_letter-from-your-cat/` (Cat.png → `assets/legacy/`) |
| `mdp/campsite.html` + `assets/projects/campsite/` | `mdp_campsite/` |
| `mdp/digital-heritage.html` + `assets/projects/digital-heritage/` | `mdp_digital-heritage/` |
| `assets/projects/creative-tech-playground/` + `assets/handpose.mp4` | `mdp_creative-tech-playground/assets/` (mp4 → `legacy/`) |
| `other-work/la-footprints.html` + `assets/projects/la-footprints/` | `la-footprints/` |
| `other-work/freeway-frequencies.html` + `assets/projects/freeway-frequencies/` | `freeway-frequencies/` |
| `other-work/the-mountain-is-you.html` + `assets/projects/the-mountain-is-you/` + `assets/mountain/` | `the-mountain-is-you/` (camera originals → `assets/source-photos/`) |
| repo-root `adaptive-surfaces/` | `adaptive-surfaces/` |
| `mdp/_template.html` | `_template/index.html` |

Folder names follow each project's existing asset slug (`afterimage`, `letter-from-your-cat`,
`unknown-materials`), not the older page file names (`exposure`, `catletter`, `thesis`).
994 tracked files moved (978 renames + 16 pages whose old address now holds a redirect).

## Route updates

Base: `https://irisxu10.github.io/IrisXu/`. All old routes below redirect (query and `#hash` kept).

| Old URL | New URL |
|---|---|
| `iris_workz/mdp/thesis.html` | `iris_workz/projects/mdp_unknown-materials/` |
| `iris_workz/mdp/unknown-materials/` | `iris_workz/projects/mdp_unknown-materials/material-archive/` |
| `iris_workz/mdp/one-object/` (and `index.html`) | `iris_workz/projects/mdp_one-object/` |
| `iris_workz/mdp/coffee.html` | `iris_workz/projects/mdp_coffee/` |
| `iris_workz/mdp/cono.html` | `iris_workz/projects/mdp_cono/` |
| `iris_workz/mdp/artquest.html` | `iris_workz/projects/mdp_artquest/` |
| `iris_workz/mdp/exposure.html` | `iris_workz/projects/mdp_afterimage/` |
| `iris_workz/mdp/catletter.html` | `iris_workz/projects/mdp_letter-from-your-cat/` |
| `iris_workz/mdp/campsite.html` | `iris_workz/projects/mdp_campsite/` |
| `iris_workz/mdp/digital-heritage.html` | `iris_workz/projects/mdp_digital-heritage/` |
| `iris_workz/other-work/la-footprints.html` | `iris_workz/projects/la-footprints/` |
| `iris_workz/other-work/freeway-frequencies.html` | `iris_workz/projects/freeway-frequencies/` |
| `iris_workz/other-work/the-mountain-is-you.html` | `iris_workz/projects/the-mountain-is-you/` |
| `adaptive-surfaces/` and `adaptive-surfaces/app/` | `iris_workz/projects/adaptive-surfaces/` (and `app/`) |
| `iris_workz/assets/projects/<slug>/…` (deep links to tools, e.g. the Mountain Field) | `iris_workz/projects/<folder>/assets/…` — **no redirect** |
| `iris_workz/mdp/playground.html` (unlinked "coming soon" placeholder) | removed — no redirect |
| `iris_workz/mdp/_template.html` (noindex template) | not published any more |

Redirect stubs are 15 tiny HTML files plus `adaptive-surfaces/sw.js`. That worker replaces the old
Adaptive Surfaces service worker at the old address: browsers that unlocked the old copy pick it
up on their next visit, and it unregisters itself. If the old addresses are no longer needed,
`iris_workz/mdp/`, `iris_workz/other-work/` and root `adaptive-surfaces/` can be deleted as a whole.

Internal references updated: `project-data.js` (destinations, thumbnails, previews), `about.html`,
`mdp.html`, every project page, interactive back links, `header.js`/`footer.js` path fallback and
"current section" check, `_config.yml` excludes, `.gitignore` comment, README files, the LA Footprints
and Freeway Frequencies generators (`build_page.py`, `build_docs.py`, `provenance.py`, QA tools),
`mountain.js` / ArtQuest `page.js` image bases, and the Material Archive's link to One Object
(was an absolute github.io URL; now relative).

Outside the repo, `private-handoffs/selected-portfolio-review/build/build.py` reads ArtQuest from this
repo; it got a small path adapter (it still speaks in old-site terms internally). Its rebuilt output matched
the existing `selected-portfolio/` except for one ArtQuest CSS block that was already newer in the source before
this change. The published output was put back exactly as it was.

## Deleted unused assets

50 files, 48.5 MB (`git` history keeps every one of them).

| Group | Count | Why it was safe |
|---|---|---|
| `iris_workz/assets/` legacy loose images: `C0–C4.png`, `CN1–CN17.jpg`, `Q1–Q6.jpg`, `G.jpg`, `Dev4_SelfPortrait-2 copy.jpg`, `me.jpg` | 31 | Used only by the pre-redesign Coffee/Getty pages (removed in `e980aef`, `a425ddf`) or never used; no reference anywhere; each is byte-identical (SHA-256) to a copy in `~/Desktop/My Artwork/个人网站Images/` |
| Superseded homepage-card candidates: Afterimage `homepage-candidate`, Campsite `homepage-hero-wide`, Mountain `homepage-candidate-{detail,light}`, Unknown Materials `homepage-hero-{candidate,hybrid,physical,td}` | 8 | Never referenced in any commit; the cards use the chosen `homepage-hero*` files |
| Retired Sofa card `assets/projects/sofa-and-i/archive/homepage-hero.jpg` | 1 | The Sofa and I is part of Afterimage; no record uses it; source photos S0–S6 kept |
| Unknown Materials `images/step-01–03.jpg` | 3 | Replaced by `images/derived/seq-*`; byte-identical copies stay in the Thesis evidence audit |
| Unknown Materials `research/03-after-6s.jpg`, `04-after-6s.jpg` | 2 | Earlier layout only; the page uses `research/v5-0x-after.jpg`; source screenshots stay in One Object `research/` |
| Mountain `details/night-surface(-1200).jpg`, `exhibition/wall-installed(-1200).jpg` | 4 | Never referenced in any commit; camera originals kept |
| `mdp/playground.html` | 1 | "Coming soon" placeholder, noindex, linked nowhere; the playground card links to the external site |

Also removed: an empty iCloud duplicate folder `adaptive-surfaces/x 2/` (never tracked).

## Retained unreferenced source files

Not loaded by any page, kept on purpose as source, evidence or pipeline output:

- `the-mountain-is-you/assets/source-photos/` — 36 camera originals (270 MB), staging for the paintings.
- `mdp_afterimage/assets/source-photos/S0–S6.jpg` — The Sofa and I source photographs (S0 is still shown on `mdp.html`).
- `mdp_unknown-materials/assets/Thesis_Visual_Evidence_Audit_2026-12-13/` — research evidence and manifest.
- `mdp_artquest/assets/legacy/Q.png` (6.9 MB) — old Getty image, no reference, **no copy outside Git**. Kept; delete only if you don't need it.
- Pipeline outputs: Digital Heritage full-size `process/*.jpg` (written by `qa/tools/build_assets.py` next to the `-800` files used); Freeway Frequencies `exports/posters/*-mono.{png,svg}`; LA Footprints `exports/`.
- Mobile/response maps of the Mountain Field (`-m.jpg`, `-response.jpg`): loaded by name at runtime.
- Font and library licences (OFL texts, p5 licence), LMS terms records in `la-footprints/assets/data/sources/terms/`.
- Prototypes and QA records (`*/prototypes/`, `*/qa/`, including Mountain `qa/checkpoint-v1/-v2/` page snapshots — historical, their paths were already broken before this change and were left as they are).
- Same-file font copies across ArtQuest / LA Footprints / Freeway Frequencies, and Unknown Materials specimen PNGs in both `assets/specimens/` and `material-archive/assets/specimens/`: kept per project so no project depends on another.

## QA

Local `python3 -m http.server` + headless Chrome (site-lock intercepted inside the test browser only).

- **Crawl:** 27 routes from `project-data.js` + site pages + every same-origin link they contain, at 1440, 768 and 390 px:
  HTTP 200, 0 console errors, 0 failed requests, 0 broken images, 0 horizontal overflow.
  Baseline before the change: same result except one existing 404 (Mountain Field's back link, one `../` short), now fixed.
- **Old vs new pixel comparison:** 16 pages × 3 widths against an export of the `pre-projects-restructure` tag:
  identical page heights everywhere; pixel-identical or < 0.002 % anti-aliasing noise, apart from live
  media (mdp.html video frame, Coffee's randomised p5 scatter, Campsite fire), checked visually.
- **Homepage:** 14 Archive links in the same order at all three widths, all pointing into `projects/`;
  card images load; no errors. Protected `ball.js`, `iris-letter.js`, `sketch.js`, `site-lock.js`: no diff.
- **Redirects:** all 16 old addresses land on the new route, keeping `?query` and `#hash`
  (e.g. `mdp/unknown-materials/#/specimen/03`, `mdp/exposure.html#origin`).
- **Adaptive Surfaces:** all 76 encrypted files byte-identical; lock screen loads; service worker registers at
  the new scope; the encrypted index resolves; a wrong password is refused; `app/` sends a locked browser
  back to the lock screen. The unlocked exhibition (five species, front/back, Light, Series, Compare)
  needs the password, which is not stored anywhere — open it once yourself to confirm.
- **Tests and generators:** One Object `npm test` 76/76; LA Footprints `qa/tools/test.mjs` 129/129;
  `build_page.py` reproduces the migrated LA Footprints page byte-for-byte; both `build_docs.py` runs
  reproduce their method pages (only the updated instruction lines differ).
