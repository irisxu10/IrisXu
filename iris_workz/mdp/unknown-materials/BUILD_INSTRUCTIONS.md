# UNKNOWN MATERIALS — iPad exhibition build
Creative lead: Iris Xu with ChatGPT. Implementation: VS Code Claude Code.
Release target: Open Studios, December 10, 2026. The primary installation is frozen and must not be touched.

## Authorization and scope
Iris approves starting this separate website and delegates ordinary layout, interaction and implementation decisions within this brief. Read DESIGN_ARCHIVE.md first. Its previous approval gate is now satisfied; its staged review requirement is superseded by this one-pass build and self-review. Do not wait for approval on routine design decisions. The user will review the completed build on the actual iPad. If a permission boundary or real blocker requires intervention, stop at that boundary and report it.
Work only in the folder opened for this handoff. Do not access or modify Thesis-TD, Thesis-Hardware, other repositories, camera, NFC, serial ports, personal files, persistent memory outside the folder, or unrelated apps. No Bash, external downloads, package installation, external API, analytics, public deployment, account changes, network configuration changes, or additional paid services. Use project-local read/edit/write tools. Do not delete the supplied references. No unattended recurring processes. Local browser preview through an already available approved tool is fine; serving on the local network or publishing requires a separate explicit permission.

## Deliverable
A complete independent, landscape-first, static HTML/CSS/JavaScript website. Prefer a self-contained index.html (inline CSS/JS and embedded local preview assets if practical) plus readable source if split, and a README. No framework, CDN, fonts loaded from the web, backend, build step, camera, TD bridge, OSC or NFC. Use native Canvas 2D or lightweight WebGL only if support and performance justify it. Prefer reliable and beautiful 2D material studies over fragile pseudo-3D. The interface must remain usable in portrait, with safe areas and sensible responsive sizing. No account or data collection. Do not claim actual iPad or offline testing unless performed.

## Creative direction
- Reference approved-standby.jpg and approved-encounter-01.jpg, plus the archived brief.
- Dark editorial research archive. Near-black #090e13, translucent silver-white, tiny icy-blue highlights; secondary text cool gray with readable contrast. Use system sans-serif (Helvetica Neue / Arial fallback), restrained tracking, thin hairline rules, ample negative space. No glowing neon, gradients across UI, dashboards, sci-fi HUDs, game inventory, badges or gimmicks.
- Actual screenshot crops in assets/specimens/01.png through 05.png are the existing TD standby specimens, with their transparent containers. They are raster preview references, not extracted meshes, not final high-resolution material renders. Use these on the home cards; do not invent photographic previews or substitute unrelated images. Match background and crop consistently, no distortion. The live web studies are distinct from these TD screenshots; never simulate interaction by moving or stretching the screenshot alone.

## Screen 1 — Material Archive
Header UNKNOWN MATERIALS, optional VOL. 01 / 2026. Title Material Archive. Subtitle: Five unfamiliar substances. Multiple possible interpretations.
Landscape grid 3 columns × 2 rows: five numbered specimen cards and one Research & Process card. Keep all five cards visually equal and use numbers only; no material names or hints. Large touch targets; subtle press/focus state; avoid hovering as the only signal. Research card can use restrained typographic composition, not invented photographs. Keep home immediately legible and ready to explore.

## Screen 2 — Specimen encounter
Archive/back control; index 01 / 05; large central interactive canvas; Specimen 01 (etc.); previous and next with obvious touch targets; small text Touch · Move · Observe. No property labels, scores, sliders, scientific readouts, voice, audio, or explanation of the behavior in this view. Visitors should be able to interact immediately. Use local, original procedural rendering in a common palette and similar scene scale, while preserving different morphology and responses. Keep autonomous motion subtle, and allow interaction any time.

Internal material references (not displayed before encounter):
01 Viscous — translucent irregular membrane with internal filaments; contact dents locally; delayed recovery/redistribution, a small memory effect and slow settling.
02 Structural — connected filaments and thin membranes; local displacement spreads to neighboring connected nodes; elastic resistance and gradual relaxation.
03 Granular — many small translucent fragments/particles; local pushing/compression, rearrangement and settling; use bounded particle count and spatially local interactions; no expensive initialization.
04 Laminar — overlapping translucent ribbons/sheets; dragging displaces layers with directional resistance and slight peeling; slow relaxation.
05 Phase-Shifting — combined faceted and smoother regions; prolonged contact gradually softens local response, release gradually restores rigidity; subtle autonomous redistribution.
These are behavioral design targets, not a requirement to reproduce TD solver code. Keep the browser studies honest as web interpretations. Avoid generic particles used identically in all five. Use deterministic initial conditions per specimen where feasible and reset on new encounter. Implement immediate contact feedback and slower meaningful material response; avoid random explosions, excessive glow or cursor-driven whole-object movement. Do not add sound or artificial labels. One active simulation at a time; stop it on navigation and page hidden; resume safely on return. Clamp dt and cap device pixel ratio and render complexity for tablets.

## Screen 3 — Research & Process
Separate from the encounter; clear back navigation. English visitor-facing copy, restrained and concise. Use the following supplied text as the basis; edit for layout without adding unverified claims, literature, or research results:

Before We Name Things
How do humans form interpretations and expectations when encountering unfamiliar materials?

Unknown Materials explores how we make sense of something before we know what it is. When an unfamiliar substance resists, changes, or responds to us, we begin to form expectations about its behavior. What we perceive may reveal not only something about the material, but also how we relate to the unfamiliar.

01 / Early exploration — One Object / Many Encounters: an earlier browser experiment used visually related objects with different interactive behaviors to explore how expectations might emerge through interaction.
02 / Digital material studies — Five speculative materials were developed in TouchDesigner, each with a distinct behavior within a shared visual language.
03 / Physical encounters — Five transparent containers allow visitors to hold, rotate, and observe physical specimens. NFC identity tags connect each specimen to its corresponding digital study.
04 / Hybrid experience — The main installation offers contactless hand interaction; this archive offers direct touch on a digital surface. The browser studies are interpretations of the five material behaviors, not identical reproductions of the TouchDesigner simulations. Differences in media and simulation are part of the exploratory setup; this is not a controlled comparison.

Iris Xu · MFA Media Design Practices · ArtCenter College of Design · 2026 (optional quiet credit).

No invented user findings, citations, statistics, or images. Use the provided approved screenshots as documentation where helpful, with accurate captions. Do not use physical photographs that were not supplied. No survey or visitor input collection in this release.

## Interaction and accessibility
Use Pointer Events, pointer capture where appropriate, pointerup/pointercancel/lostpointercapture cleanup; reset contact on navigation, window blur or page visibility change. Prevent default scrolling only on the interactive canvas. Support touch and mouse; keyboard navigation for buttons and visible focus. Minimum ~44px tap targets. Use meaningful button labels; do not block pinch zoom globally. Respect reduced-motion preference for decorative UI while keeping material interaction usable. Do not lock device orientation or rely on fullscreen. Test aspect ratios 4:3 landscape, wider iPad landscape, portrait and desktop. Avoid content hidden behind Safari chrome; no horizontal scrolling.

## Implementation sequence (complete without asking for routine review)
1. Build archive shell and all navigation; use supplied previews.
2. Implement and self-review one live specimen; establish common drawing, input and lifecycle system.
3. Extend to five distinct studies; add Research & Process; optimize for iPad and provide a static fallback if rendering fails.
4. Test available browser viewport, touch/mouse event paths, repeated navigation, release/cancel, page visibility, resize, offline asset dependencies, and console errors using only allowed tools. If browser testing is not available, report that explicitly. Do not claim manual device testing you did not do.
5. Write README with launch steps and the simplest safe iPad delivery method available. Do not claim that opening local HTML in iPad Files works in full Safari without testing. A local network preview or static hosting may be proposed, but do not enable network serving or publish without user approval. A single self-contained HTML is a portable backup; actual device/offline behavior remains to be verified. Avoid dependence on the exhibition computer's network if possible.

## Priorities and stop rule
P0: working home, five distinct interactive studies, back/next, accurate research page, responsive touch UI, local assets, stable independent run. P1: minor visual polish only after P0 is working. No extra pages or features. If rendering sophistication threatens delivery, choose a simpler elegant Canvas implementation rather than delaying completion. Do not modify the main installation even if a bug is discovered there. Once a usable version is complete, stop.

## Final report
Exact files created; launch instructions; screenshot(s) or preview if available; what was tested and what wasn't; device delivery recommendation; limitations (including simulation differences and real iPad validation); no changes outside project. Ask Iris only for the final real-device review and any network permission necessary to deliver it.
