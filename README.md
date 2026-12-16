# IrisXu

Portfolio and MDP project work of Iris Xu, published with GitHub Pages from the `main` branch.

## Structure

```text
IrisXu/
├── iris_workz/                     portfolio website (all public pages live here)
│   ├── index.html                  home page (Floating Archive)
│   ├── about.html, writings.html   portfolio pages; mdp.html is the legacy MDP overview
│   ├── *.js, style.css             shared navigation, footer, project data, home-page canvas, styles
│   ├── assets/                     site-level media only (About page, homepage font)
│   ├── projects/                   every project, one folder each
│   │   ├── <slug>/                 index.html (the project page) + assets/ (its media, code, docs, tools)
│   │   ├── mdp_<slug>/             the same, for MDP projects (prefix is filesystem-only)
│   │   └── _template/              starting point for a new project page (not published)
│   └── mdp/, other-work/           redirect stubs only, for the retired addresses
├── adaptive-surfaces/              redirect stub to iris_workz/projects/adaptive-surfaces/
├── docs/REPOSITORY-CLEANUP.md      structure, route moves and asset cleanup (2026-12-16)
└── .vscode/settings.json           Live Server on port 5501 (local preview)
```

## Projects

| Project | Path |
|---|---|
| Unknown Materials (thesis) + Material Archive | `iris_workz/projects/mdp_unknown-materials/` (`material-archive/`) |
| One Object / Many Encounters (V5 prototype) | `iris_workz/projects/mdp_one-object/` |
| What’s in Your Coffee Cup? | `iris_workz/projects/mdp_coffee/` |
| CONO | `iris_workz/projects/mdp_cono/` |
| ArtQuest at Getty | `iris_workz/projects/mdp_artquest/` |
| Afterimage (incl. The Sofa and I) | `iris_workz/projects/mdp_afterimage/` |
| A Letter from Your Cat | `iris_workz/projects/mdp_letter-from-your-cat/` |
| Night Campsite | `iris_workz/projects/mdp_campsite/` |
| Digital Heritage | `iris_workz/projects/mdp_digital-heritage/` |
| Creative Technology Playground (external page; homepage media only) | `iris_workz/projects/mdp_creative-tech-playground/` |
| LA Footprints | `iris_workz/projects/la-footprints/` |
| Freeway Frequencies | `iris_workz/projects/freeway-frequencies/` |
| The Mountain Is You | `iris_workz/projects/the-mountain-is-you/` |
| Adaptive Surfaces (encrypted, password-locked build) | `iris_workz/projects/adaptive-surfaces/` |

Public URLs follow the path: `https://irisxu10.github.io/IrisXu/iris_workz/projects/<folder>/`.
One Object's documentation, research protocol and tests are inside its folder; start with
[`iris_workz/projects/mdp_one-object/README.md`](iris_workz/projects/mdp_one-object/README.md).

## Local preview

The pages use relative paths and need a local web server (ES modules do not load from `file://`):

- **VS Code Live Server:** open this folder and click **Go Live**, then visit `http://127.0.0.1:5501/iris_workz/index.html`.
- **Python:** run `python3 -m http.server 8000` in this folder, then visit `http://localhost:8000/iris_workz/index.html`.

To run the prototype's tests (Node 18 or later): `cd iris_workz/projects/mdp_one-object && npm test`.

## Archives

Earlier One Object versions (3.0, 4.0, 4.1 and the single-file 4.1 build) are no longer on the live site. They are preserved in the Git tag `archive/one-object-versions-2026-11-12` and in Git history.
