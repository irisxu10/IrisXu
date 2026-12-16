# LA Footprints — Method

A footprint is a souvenir of an ordinary place: a mark made from the streets of one real place, plus a personal layer chosen and written by the person making it. The same place always produces the same mark. Only the personal layer changes, and it never changes the geography.

The project has two collections of places:

- **Twelve starting places** for visitors (section 1).
- **My LA**, a personal atlas of nine places named by the designer (section 1b).

## 1. Choosing and verifying places

The interactive offers **12 curated starting places**: public libraries and parks, 7 in the City of Los Angeles, 4 in other incorporated cities (Pasadena, San Gabriel, Santa Monica, Long Beach) and 1 in unincorporated LA County. They were chosen to show different street patterns (downtown grid, curved hillside streets, coastline, lakes and parks). They are samples for trying the system, **not places the designer claims to have visited**.

For each place, `scripts/build_places.py`:

1. Queries the LA County LMS public points-of-interest service by **exact record name** and keeps the record's coordinate, address, source and update date (`data/sources/lms-*.json`).
2. Confirms that the point falls inside LA County (TIGER county GEOID 06037).
3. Finds the jurisdiction from TIGER Places. Active incorporated places (CLASSFP C1/C7/C8) are named as cities. Unincorporated census-designated places are named "Unincorporated Los Angeles County".
4. Cross-checks the address: the street named in the LMS address must appear among TIGER roads within 150 m of the point.
   - 11 of 12 pass.
   - Lake Balboa Park fails: its LMS point sits in the park interior, 403 m from Balboa Blvd. The coordinate is kept as published and the result is recorded in `data/places.json`.

## 1b. My LA: the personal atlas

Nine places named by the designer, each with an association: a short English summary of her own account of the place, which she confirmed. The page labels these as summaries, not quotations. `scripts/build_atlas.py` builds them into `data/atlas.json` / `atlas-data.js`.

- **Reference points, not visits.** A neighbourhood or city has no single centre, so each circle is drawn around a *public* reference point: a park, library, reservoir, farmers' market listing or city hall. These are not home locations and not claimed visit locations. No residential address or precise personal location is used anywhere.
- **Sources.** Eight points are LMS records, fetched by layer and OBJECTID (or exact name) and checked against the expected record name. Laguna Beach is outside LA County, so its point is the TIGER/Line 2026 point landmark "Laguna Beach City Hall" (MTFCC K2165).
- **Verification.** Each point's county is confirmed with TIGER counties: 06037 Los Angeles for eight places, 06059 Orange for Laguna Beach. Its jurisdiction comes from TIGER Places. All nine are marked `verified`.
- **Orange County geometry.** Laguna Beach uses Orange County roads and area water (`tl_2026_06059_*`). LA County geometry is never reused, and no coastline is invented: the Pacific edge is TIGER area water.
- **Overlap with the starting places.** Pasadena and San Gabriel use the same library points as two of the starting places, and their metrics match exactly.
- **Personal layer.** A meaning, sometimes a second meaning, and the association. The meaning is a design interpretation of her stated association. Laguna Beach is presented as an Orange County regional extension (*Beyond LA*).
- **Arts District.** The district has no official boundary that can be queried. Searches of the LMS layers inside the district found one public record, the farmers' market listing at 905 E 2nd St (layer 40, OBJECTID 16619), and no park or library. It lies east of Alameda Street, south of 1st Street and west of the Los Angeles River, inside the area commonly described as the Arts District. It is used as a locator only and is described that way; it is not presented as a place the designer is describing.

## 2. The window

- A circle **one statute mile across** (radius 804.672 m), centred on the reference point. North is up. This is the *sampling extent*; it is never described as “within one mile of” a place.
- Kept distinct throughout: the sampling extent (the window), the focus radius (emphasis only, never the sample), street length (a measured quantity), orientation (computed from it), the meaning (a personal choice) and its interpretation.
- Every badge uses the same scale, so marks can be compared directly. A dense grid really does look denser than a hillside.
- Coordinates are projected to a local tangent plane: metres east and north of the centre, using WGS84 metres-per-degree at that latitude. Over a mile, the distortion is far below the drawing's line widths.

## 3. Geometry processing

- **Roads.** TIGER road segments are clipped exactly to the circle, then simplified with Douglas–Peucker at a 1.0 m tolerance. Each segment keeps its MTFCC class, which sets its stroke weight in drawing units of a 760-unit-wide mark: primary 11, secondary 8.5, local 5, ramp 4, service and private 2.6, paths 1.7–1.9. The hierarchy was lightened in December 2026 so the main roads read first and local streets stay fine.
- **Water.** TIGER area-water polygons are clipped to the bounding square (Sutherland–Hodgman), then masked by the circle in SVG.
- **Metrics** (stored in `data/places.json`, shown in the interactive's "reading"):
  - total street length inside the window;
  - number of road segments;
  - number of segment endpoints shared by three or more segments (a rough count of intersections);
  - an **axial orientation histogram**: length-weighted street bearings folded to 0–180° in 10° bins;
  - **grid order**: the share of street length in the two strongest bins. It is stored for reference and not shown on any badge.

## 4. From data to mark

| Element | Source | Kind |
|---|---|---|
| Street lines and their weights | TIGER roads and MTFCC | Data |
| Hatched water | TIGER area water | Data |
| 36-tick ring around the circle (tick length = share of streets running in that direction, drawn on both opposite sides) | Orientation histogram | Derived from data |
| Place name, address, jurisdiction, coordinates | LMS, TIGER | Data |
| Ground and ink colours | Meaning chosen by the person (belonging, routine, connection, rest, discovery, memory) | Personal |
| Optional second meaning: a thin outer ring just outside the mark, drawn in that meaning's colour | Chosen by the person | Personal |
| Focus (250 m radius, 500 m radius, or the full window of 805 m radius): straight-line distance from the point. Streets beyond it fade, and a dotted ring marks the boundary | Chosen by the person | Personal |
| Edition: Imprint (streets by road class, and water) or Field (a raster of 100 m cells, each inset square tinted by its driveable street length on one fixed scale: up to 100, 200 and 300 m, and more; the densest cells carry a small core in the meaning's accent colour; streets are drawn lightly on top). Nothing is interpolated or invented: an empty cell has no driveable street | Chosen by the person | Display of data |
| Month/year and a 36-character line on the front | Typed by the person | Personal |
| Memories for the back of the memory token (up to 140 characters each; up to 12 per footprint) | Written by the person, one at a time | Personal, private |

Rendering is deterministic: `interactive/badge.js` contains no randomness. The same code runs in the browser and in Node (`scripts/env.mjs`), so portfolio images and visitor exports come from one renderer. All text is drawn as glyph outlines extracted from the OFL fonts (`scripts/ttf_glyphs.py`). Exported SVGs therefore display correctly without any fonts installed.

### Memory token

A memory token is a two-sided keepsake: `LAFBadge.token(place, opt, side)` draws each side, and `tokenSheet` draws both for printing.

- **Front.** The place's true mark on a round carrier. It is identical whether or not anything is written; this is tested.
- **Back.** The question for the chosen meaning and the person's most recent memory. Text outside the outlined typeface is kept verbatim as live text.
- **Production files.** `scripts/make-artwork.mjs` exports a front and a back for each of the nine My LA tokens (`exports/tokens/`, SVG with outlined type, and transparent PNG in `exports/tokens/png/`), plus a blank back that names no place.
- **Rings.** Each memory a person *chooses* to write adds one thin ring on the back. The rings count written notes: not visits, not time spent and not strength of feeling. There is no location tracking and no automatic counting.

The six meanings each carry a reflective question:

| Meaning | Question |
|---|---|
| Belonging | Where do you feel most like yourself? |
| Routine | Where do you keep finding yourself? |
| Connection | Where do you feel connected to others? |
| Rest | Where can you finally slow down? |
| Discovery | Where does your curiosity take you? |
| Memory | What place would you carry with you? |

## 5. Collection and privacy

- The collection lives only in the visitor's browser, in `localStorage` key `laFootprints.collection.v1`. It holds at most 60 items and stores only place id, meaning, optional second meaning, focus, edition, date, the front line, the written memories and the optional self-check answer. A visitor's collection always starts empty: the designer's atlas is never written into it.
- Removing an item asks for confirmation first.
- Nothing is sent to a server. The page makes no network requests beyond its own files.
- Exports are generated on the device: badge SVG, badge PNG (2000 × 2800), the memory token (front and back, SVG) and a printable sheet of up to 12 badges. A token file contains the person's words, and the interface says so.

## 6. Reproducing

```
cd projects/la-footprints/assets/scripts
# downloads TIGER zips into ../data/raw-cache first (see SOURCES.md), unzipped
python3 -I build_places.py --tiger ../data/raw-cache          # or --offline to reuse saved LMS responses
python3 -I build_atlas.py                                     # My LA; also needs tl_2026_06_pointlm and the 06059 roads/areawater
python3 -I ttf_glyphs.py ../interactive/glyphs.js LAF_GLYPHS sans=../fonts/SpaceGrotesk-Bold.ttf sansM=../data/raw-cache/fonts/SpaceGrotesk-Medium.ttf italic=../fonts/InstrumentSerif-Italic.ttf mono=../fonts/IBMPlexMono-Regular.ttf monoM=../fonts/IBMPlexMono-Medium.ttf
node make-artwork.mjs                                         # writes exports/ and the portfolio JPGs (uses headless Chrome + macOS sips);
                                                              # the hero and My LA plate come from page/layout.json via compose.mjs
python3 -I build_page.py                                      # writes projects/la-footprints/index.html from data/atlas.json and page/layout.json
python3 -I build_docs.py "LA Footprints" ../research/method-and-sources.html ../research/METHODOLOGY.md ../research/SOURCES.md ../research/RESEARCH.md
```

`data/raw-cache/` (about 190 MB) is git-ignored. Only the processed `places.json` / `places-data.js` and `atlas.json` / `atlas-data.js` are part of the site.

## 7. Limitations

- TIGER roads are a national dataset made for census geography. They include some paths and private roads, and they can lag recent changes.
- LMS coordinates are a single point. For large parks, a different but equally valid point would give a different badge.
- The starting places use no neighbourhood names, because the City of LA plan-area service could not be queried (see SOURCES.md). The My LA neighbourhood names (Arts District, Silver Lake, Koreatown) are Iris's own names for the areas. They are not official boundaries; each circle is centred on a public reference point inside the area.
- "Grid order" and intersection counts are descriptive measures of line geometry. They are not measures of walkability or of quality of place.
- No participant testing has been done yet; see the pilot plan in RESEARCH.md.

*Development note: data processing, rendering and interface code were written with AI-assisted coding (Claude Code), directed and reviewed by the designer.*
