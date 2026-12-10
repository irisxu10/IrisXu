# Unknown Materials — Interactive Material Archive

iPad exhibition website for the MFA thesis *Unknown Materials* (Iris Xu, MFA Media Design Practices, ArtCenter College of Design, 2026).
This is a static, self-contained HTML/CSS/JavaScript site. It has no build step, framework, CDN, web fonts, backend, analytics, camera, NFC or serial access.
It is independent of the main TouchDesigner installation.

## Files

```
unknown-materials/
├── index.html              all three screens (archive, specimen encounter, research)
├── css/style.css           layout, typography, responsive and safe-area rules
├── js/materials.js         the five Canvas 2D material studies
├── js/app.js               hash router, shared renderer, pointer input, lifecycle
├── assets/specimens/01–05.png   TD standby screen captures (supplied)
├── reference/approved-standby.jpg, approved-encounter-01.jpg   (supplied; used as research figures)
├── BUILD_INSTRUCTIONS.md, DESIGN_ARCHIVE.md   (supplied brief)
└── README.md
```

All paths are relative. Routes are hash-based: `#/`, `#/specimen/01` … `#/specimen/05` and `#/research`. The site therefore works from a local file, from any sub-directory on GitHub Pages and without server rewrites.

## Run locally (desktop)

- Double-click `index.html` to open it in Safari, Chrome or Firefox. Classic scripts are used rather than ES modules, so `file://` works.
- Drag on the material with the mouse to interact. Use ← / → to change specimen and Esc to return to the archive.
- For an iPad-like check, use the browser's responsive or device mode at 1180×820, 1024×768, 1366×1024 and in portrait.

## Deployment: GitHub Pages (do this only after visual approval)

Publish only the website files in this folder. Do **not** include the development brief (`BUILD_INSTRUCTIONS.md`, `DESIGN_ARCHIVE.md`). Do **not** include the older untracked copy at `iris_workz/unknown-materials/`. Do **not** use `git add -A` or `git add .`.

From the repository root:

```sh
git status                      # confirm what is pending before staging anything
git add iris_workz/mdp/unknown-materials/index.html \
        iris_workz/mdp/unknown-materials/css/style.css \
        iris_workz/mdp/unknown-materials/js/app.js \
        iris_workz/mdp/unknown-materials/js/materials.js \
        iris_workz/mdp/unknown-materials/assets/specimens/01.png \
        iris_workz/mdp/unknown-materials/assets/specimens/02.png \
        iris_workz/mdp/unknown-materials/assets/specimens/03.png \
        iris_workz/mdp/unknown-materials/assets/specimens/04.png \
        iris_workz/mdp/unknown-materials/assets/specimens/05.png \
        iris_workz/mdp/unknown-materials/reference/approved-standby.jpg \
        iris_workz/mdp/unknown-materials/reference/approved-encounter-01.jpg
git diff --cached --stat        # verify: only these 11 files are staged
git commit -m "Add Unknown Materials iPad archive"
git push
```

Including this README is optional; it contains no private information. Committing a file to a public repository publishes it even without Pages, so the staged list above is the publication scope.

The expected URL is `https://irisxu10.github.io/IrisXu/iris_workz/mdp/unknown-materials/`. Confirm it against the repository's Pages settings: branch, folder and any custom domain. After pushing, wait for the Pages build. Then check on the iPad: home → each specimen → research → back, and portrait/landscape.

## Other delivery options

- **Local network preview.** Serve the folder from a laptop on the same Wi-Fi, for example with `python3 -m http.server`, and open the laptop's IP address on the iPad. This starts a network service and needs explicit approval.
- **Offline.** Opening `index.html` from the iPad Files app has **not been tested**. A single-file edition with embedded images has not been produced: base64-embedding the PNG/JPG assets requires a shell step that was not authorised.

For the exhibition, load the page once, then use Safari's *Add to Home Screen* or Guided Access to keep it in front. Check that behaviour on the actual iPad as well.

## Interaction notes

- The site uses Pointer Events with pointer capture and cleans up on up, cancel and lost capture. Contacts reset on navigation, window blur and page hide.
- Scrolling is prevented only on the canvas. Pinch-zoom is not disabled globally, and orientation is not locked.
- Only one simulation runs at a time. It stops on navigation and when the page is hidden, and resumes on return. `dt` is clamped to 1/30 s, device pixel ratio to ≤ 2, and the backing store to about 3.4 MP.
- If Canvas 2D is unavailable or a study throws an error, the stage shows that specimen's static preview instead.
- Each encounter starts from a deterministic seed, so returning to a specimen resets it.
- The Research page has one outbound link to the earlier study, *One Object, Many Encounters*:
  `https://irisxu10.github.io/IrisXu/iris_workz/mdp/one-object/index.html`. It opens in a new tab with `rel="noopener noreferrer"`. It is a plain link: there is no iframe, nothing is preloaded, and the archive does not depend on that site. Whether that URL is live has not been checked.

## Honest limits

- The browser studies are interpretations of the five material behaviours and are not reproductions of the TouchDesigner solvers.
- The specimen previews are small screen captures, about 260 px square, and look slightly soft on Retina displays. Higher-resolution TD captures can be dropped in under the same file names.
- Performance, touch behaviour, safe areas and offline use have **not** been tested on a real iPad.
