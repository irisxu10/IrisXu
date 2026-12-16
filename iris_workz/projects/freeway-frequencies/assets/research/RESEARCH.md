# Freeway Frequencies — Research, Directions and Design System

> Six freeways. Six rhythms. One city.

## 1. Question

In 2025, six freeways became the designer's everyday picture of Los Angeles: as distance, as time, as a sequence of curves and interchanges. The project asks whether each route has a recognisable **rhythm** that can be read from public data alone, and what a family of drawings looks like when those rhythms are set side by side at one scale.

Two rules followed from that:

- **No personal trip data.** The commute is the reason for choosing these six routes, not a dataset. Nothing records when, how often or how fast anyone drove.
- **No invented traffic.** Thickness comes only from published 2024 counts. Gaps in the counts are shown as gaps.

## 2. Reference points

- **Graphic scores**: music notation that uses drawn shape rather than standard notes. The idea is that a line along time (here, distance) can be read as a rhythm.
- **Strip maps and route diagrams** (from historic road-trip strip maps to transit line diagrams): a route can be straightened and still be read as itself, if distance is kept.
- **Traffic-flow maps**, where line width shows volume, from 19th-century flow maps onward. Here each step in width is a separate strand, so the count can be read by eye.

## 3. Development path

The concept was fixed early. These were the main decisions made by reviewing renders (`qa/studies/posters.png` and the export history):

| Step | What was tried | Problem | Change |
|---|---|---|---|
| 1 | Score as a straight bar whose width followed AADT | Every route looked the same apart from length, so there was no rhythm | Added height from heading deviation, which shows where each road turns |
| 2 | Strands offset along the map normals during the morph | Bundles looped and knotted on tight curves of the waveform | Normals blend toward vertical as the route unrolls; smoothing widened from ±0.5 km to ±1.5 km |
| 3 | Shared route map labels | "10" sat on the 210 line; "110" and "405" overlapped | Hand-placed label positions |
| 4 | Colour by route number (arbitrary) | Colour said nothing | Colour family by dominant direction, which is computed from the data |

## 4. Design system

**Paper and colour**
- Paper #ECEBE6.
- Route colours by axis:

| Axis | Route | Colour |
|---|---|---|
| N–S | 110 | #1D4ED8 |
| N–S | 605 | #3E93C0 |
| NW–SE | 5 | #E2412B |
| NW–SE | 405 | #EE8A1E |
| E–W | 10 | #15805A |
| E–W | 210 | #8FA21C |

**Strand**
- 1 strand = 25,000 vehicles/day, up to 14 strands.
- On posters, strands are 4 units wide with an 8.5-unit gap.

**Poster (1800 × 2400, i.e. 18 × 24 in at 100 units/in; PNG 2700 × 3600)**
- Large route number and its designations.
- Map box with a 5-mile scale bar.
- Score with mile ticks, ±45° guides and the designation break.
- Busiest-location line, legend and credits.

**Contact sheet:** 3000 × 2600, order 5 · 405 · 10 · 210 · 110 · 605.

**Type:** Barlow Condensed for route numbers and headings; Barlow for labels; IBM Plex Mono for data. All type is outlined.

**Rules**
- Never stretch one score relative to another; the shared mile scale is the point of the series.
- No highway shields, agency logos or seals.

The tokens live in `interactive/poster.js` (`ROUTE_STYLE`, `PAPER`, `VPS`, `MAX_SLOTS`), which is the single source of truth.

## 5. Civic perspective

Freeways in Los Angeles connected the region and also divided neighbourhoods. The project does not tell that history: the sources that would support specific claims could not be reached reliably while building (see SOURCES.md). Instead, the work says plainly that it reads only the *form* of the roads, and leaves room for people who know them from the sidewalk, the bus or the houses beside them. A future version could add a properly sourced historical layer, ideally made with communities along these routes.

## 6. Possible next steps (not done)

- Print the six posters, and check how the strand count reads at arm's length.
- Add an audio rendering of the score. This must be clearly marked as interpretation.
- Ask a few people who drive, ride or live beside these routes whether the rhythms match their experience. No such conversations have happened yet.
