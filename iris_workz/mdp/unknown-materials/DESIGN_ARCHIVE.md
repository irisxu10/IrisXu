# UNKNOWN MATERIALS — Interactive Material Archive

Design archive · 2026-12-09 · Open Studios extension
Status: Creative direction approved by Iris; implementation deferred (P1).

## Purpose
Combine Material Archive (visual collection and research process) with Direct Touch (interactive digital specimens). Extend the thesis question: How do humans form interpretations and expectations when encountering unfamiliar materials?

The iPad is a third encounter, not a duplicate monitor, questionnaire, or controller for the main installation. Physical specimens offer mediated physical contact through transparent containers; the TouchDesigner screen offers contactless hand interaction (mouse fallback); the iPad offers direct contact with a digital surface, browsing, and exploration. Treat differences in simulation and interface as research limitations, not evidence of a controlled comparison.

## Approved creative direction
- Landscape-first iPad layout, responsive to Safari viewport and safe areas.
- Near-black (#090e13) background, translucent silver-white materials, restrained icy-blue accents, muted blue-gray typography, generous negative space.
- Editorial experimental-material archive; no game inventory, sci-fi HUD, bright accents, or busy navigation.
- Header: UNKNOWN MATERIALS; optional Vol. 01 — 2026.
- Home title: Material Archive. Optional subtitle: Five unfamiliar substances. Multiple possible interpretations.
- A clean 3-column grid: five specimen cards (01–05) and a Research & Process card. Use actual approved TD render captures where available; no invented final preview imagery without Iris approval.
- Specimen detail: Archive/back control, 01 / 05 index, large touch-interactive central material, previous/next controls, title Specimen 0X, instruction Touch · Move · Observe.
- Do not disclose material properties or names before exploration. Research/process explanations should be separately accessible, ideally after initial encounter.
- About / Research & Process: Before We Name Things; research question; earlier One Object / Many Encounters browser experiment; digital material studies; physical encounter; hybrid experience. Use only user-approved research images and text.
- Optional later additions: detail images, state studies, experiment video, process documentation. No survey or collective interpretations feature in current scope.

## Material identity reference (internal only)
01 Viscous: delayed deformation, tension, redistribution, memory, autonomous slump.
02 Structural: interconnected membranes and filaments, distributed response, tension and settling.
03 Granular: particles, cohesion, compression, separation, rearrangement, settling.
04 Laminar: overlapping layers, directional resistance, displacement, peeling and relaxation.
05 Phase-Shifting: rigid/fluid regions, sustained contact softens, release re-solidifies, autonomous redistribution.
Preserve shared visual language and distinct behavior. Web approximations must not be presented as identical TD physics. The earlier in-chat interactive mockup was illustrative, not the final simulation; refer to that chat response for its visual layout.

## Implementation handoff (VS Code Claude Code; not authorized to begin yet)
- Independent HTML/CSS/JavaScript website, Canvas or WebGL if needed; no real-time TD bridge, OSC, NFC, camera, or shared serial port.
- Use a separate user-approved project folder and avoid modifying the TD or Arduino workspace. No downloads, publishing, external services, unrelated file access, or extra paid use without explicit authorization.
- Touch input with Pointer Events, touch and drag, release/cancel handling; prevent scrolling only in the interaction canvas; support pointer fallback, predictable navigation, and one active simulation at a time.
- Prefer local assets and low-cost rendering; check Safari performance on real iPad. Provide a tested deployment/offline method; offline operation is not yet verified. No collection of personal data or camera images.
- First deliver the archive layout for Iris review; then implement one interactive specimen and validate; then extend to the other four. Stop if core installation work needs attention.
- Acceptance: home and detail navigation work, all five specimens have distinct visible responses, touch release works, layout fits actual iPad landscape, performance is acceptable, and independent operation does not affect the main installation. Verify launch/reload and any offline claim on actual device.

## Activation gate
Begin only after the main TD exhibition UI and input modes are accepted, physical specimens and NFC tags are assembled and tested, real Arduino-to-TD recognition/removal/switching is verified, and a stable recovery version is saved. Iris must explicitly approve starting the iPad task. If time is insufficient, defer it without endangering Open Studios.

## Ownership
Iris: creative approval, physical work, actual-device testing. Current ChatGPT thread: overall coordination and design/acceptance criteria. Physical thread: Arduino, NFC, specimens, reader stand. Terminal Claude Code: TouchDesigner only. VS Code Claude Code: independent website after activation gate.

## Not yet verified
No production iPad website has been built, no original TD assets captured for this archive, no actual iPad browser testing or offline deployment completed. Design is approved; execution and implementation choices remain subject to review.
