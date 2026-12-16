# Freeway Frequencies — Method

Six freeway routes (**5, 405, 605, 110, 10, 210**), each drawn as its **Los Angeles County segment** only. Each route is drawn twice by the same system: once as a map, and once unrolled into a score.

## 1. Route geometry

Built by `scripts/build_routes.py` from Caltrans SHN Postmiles:

1. **Selection.** Mainline records only: no route suffix, alignment code Right or Right Independent, so each route is counted once.
   - Suffixed supplemental alignments (5S, 10S, 210U) are excluded and listed in `data/routes.json → excluded_records`.
2. **Chaining.** Parts are sorted by Caltrans odometer and oriented end to end. Consecutive parts are joined only when their ends are 25 m apart or less. Larger gaps are kept as gaps, never bridged by an invented line:
   - **Route 10:** a 2.1 km gap at the East Los Angeles Interchange.
   - **Route 605:** a 1.15 km gap between its first short piece and the main alignment.
   - **Route 5:** a 51 m gap.
3. **Designations.** Each record's RouteType gives the official designation of every stretch:
   - Route 110 is **I-110** from PM 0.744 to 21.444 (20.64 mi) and **SR-110** from PM 21.444 to 31.913 (10.41 mi). The change is at the I-10 junction.
   - Route 210 is **I-210** for 44.38 mi and **SR-210** for its last 8.05 mi in the county, east of PM R44.096.
   - Routes 5, 10, 405 and 605 are Interstates throughout.
4. **Lengths** are geodesic on WGS84, not taken from the service's `Shape__Length` field (see SOURCES.md). Each route's length agrees with its own odometer span within 0.05 mi.

| Route | LA County length | Designation(s) |
|---|---|---|
| 5 | 88.48 mi | I-5 |
| 405 | 48.47 mi | I-405 |
| 10 | 46.73 mi | I-10 |
| 210 | 52.43 mi | I-210 / SR-210 |
| 110 | 31.06 mi | I-110 / SR-110 |
| 605 | 25.99 mi | I-605 |

5. **Projection and resampling.**
   - Coordinates are projected to **EPSG:3310 California Albers** (NAD83, computed on GRS80).
   - Routes are resampled every 100 m along their length.
   - At each sample: position, distance along the route, designation and heading.
6. **Junctions** between the six routes are found where two routes come within 120 m. The I-405/I-605 interchange lies just outside the county segment, so it is not shown.

## 2. Traffic

- Count locations come from the Caltrans 2024 AADT layer and are snapped to the nearest route sample within 300 m. None were dropped.
- Each count location publishes a *back* AADT (before the point) and an *ahead* AADT (after it). Between two count locations, the drawing uses the ahead value of the first.
- The result is a step profile of annual average daily traffic along the route.

| Route | Count locations | AADT range | Busiest location |
|---|---|---|---|
| 5 | 136 | 65k–289k | Osborne St |
| 10 | 140 | 86k–345k | Vermont Ave |
| 110 | 98 | 44k–317k | Century Blvd |
| 210 | 100 | 74k–324k | Pasadena, Lake Ave |
| 405 | 100 | 147k–329k | Culver City, Jct. Rte 187 |
| 605 | 56 | 137k–284k | Norwalk, Alondra Blvd |

## 3. Encodings

| Visual | Rule | Kind |
|---|---|---|
| Number of strands | 1 strand per 25,000 vehicles/day (rounded, minimum 1), added symmetrically from the centre outward | Data (2024 AADT) |
| Dotted single line | Stretch with no published count, which is not the same as zero traffic | Data (absence) |
| Score length | Distance along the route at **one scale shared by all six** (88.6 mi fills the full width) | Data (geometry) |
| Score height | How far the heading turns away from the route's overall bearing (start to end), smoothed over ±1.5 km; ±45° marked on posters | Derived |
| Colour family | The route's dominant axis: N–S blues (110, 605), NW–SE reds/oranges (5, 405), E–W greens (10, 210) | Derived from orientation histogram |
| Designation break | Tick where I- becomes SR- (110, 210) | Data |
| Map ↔ score morph | Smoothstep interpolation of each sample from its map position to its score position. Strand offsets blend from map normals to vertical, so bundles never loop | Interpretation (transition only) |
| Flowing dashes and tempo | CSS dash animation; tempo is chosen by the visitor | **Artistic. Not speed, not flow** |

All rendering is in `interactive/poster.js`. The same code runs in the browser and in Node (`scripts/env.mjs`), so posters, portfolio images and visitor exports match. Text is drawn as outlines from the OFL fonts.

## 4. Accessibility and motion

- Visitors who request reduced motion start with the animation paused.
- A pause/play button is always available.
- The morph slider and route choices work from the keyboard.
- Each encoding is explained in words beside the drawing ("Reading the drawing"), tagged Data / Derived / Interpretation.

## 5. Reproducing

```
cd projects/freeway-frequencies/assets/scripts
python3 -I build_routes.py --cache ../data/raw-cache --tiger ../../../la-footprints/assets/data/raw-cache   # add --offline to reuse the cache
python3 -I ttf_glyphs.py ../interactive/glyphs.js FF_GLYPHS cond=../fonts/BarlowCondensed-SemiBold.ttf condM=../fonts/BarlowCondensed-Medium.ttf sans=../fonts/Barlow-Regular.ttf sansM=../fonts/Barlow-Medium.ttf mono=../fonts/IBMPlexMono-Regular.ttf
node make-artwork.mjs   # posters, contact sheet, portfolio JPGs (headless Chrome + macOS sips)
python3 -I build_docs.py "Freeway Frequencies" ../research/method-and-sources.html ../research/METHODOLOGY.md ../research/SOURCES.md ../research/RESEARCH.md
```

## 6. Limitations

- The geometry dates from Caltrans' October 2022 network extraction. Later realignments would not appear.
- AADT is a yearly average at count locations. It says nothing about hourly patterns, direction or congestion.
- The posters show only the LA County part of each route. Route 5, for example, continues far beyond.
- The 25,000-vehicle step was chosen for legibility. A different step would change the look but not the order of busy and quiet stretches.

*Development note: data processing, rendering and interface code were written with AI-assisted coding (Claude Code), directed and reviewed by the designer.*
