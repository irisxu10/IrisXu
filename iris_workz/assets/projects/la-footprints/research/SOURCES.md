# LA Footprints — Sources

All sources are public and were read with ordinary read-only requests. No API keys, accounts or paid services were used.

## Data used in the artwork

| Source | What it gives the project | Access | Vintage | Licence / terms |
|---|---|---|---|---|
| **US Census Bureau, TIGER/Line Shapefiles 2026: All Roads, Los Angeles County** (`tl_2026_06037_roads.zip`) — https://www2.census.gov/geo/tiger/TIGER2026/ROADS/ | Street centrelines drawn in each badge; road class (MTFCC) sets stroke weight; street names are used to check addresses | Direct download | TIGER 2026 (released 14 October 2026) | US federal government work; public domain |
| **TIGER/Line 2026: Area Hydrography, LA County** (`tl_2026_06037_areawater.zip`) — https://www2.census.gov/geo/tiger/TIGER2026/AREAWATER/ | Lakes, reservoirs, ocean edge (hatched in the badge) | Direct download | TIGER 2026 | Public domain |
| **TIGER/Line 2026: Places, California** (`tl_2026_06_place.zip`) — https://www2.census.gov/geo/tiger/TIGER2026/PLACE/ | Jurisdiction of each sample place (incorporated city vs. unincorporated census-designated place) | Direct download | TIGER 2026 | Public domain |
| **TIGER/Line 2026: Counties, US** (`tl_2026_us_county.zip`) — https://www2.census.gov/geo/tiger/TIGER2026/COUNTY/ | LA County (GEOID 06037) boundary for the in-county check and the locator map | Direct download | TIGER 2026 | Public domain |
| **LA County Location Management System (LMS), public points of interest** — https://public.gis.lacounty.gov/public/rest/services/LACounty_Dynamic/LMS_Data_Public/MapServer, layer 8 (Parks and Gardens), layer 40 (Farmers Markets) and layer 100 (Libraries) | Name, address and coordinate of the 12 starting places and 8 of the 9 My LA reference points | ArcGIS REST query by exact record name or OBJECTID; responses saved in `data/sources/lms-*.json` and `atlas-lms-*.json` | Record `date_updated` values range from 2018 to 2026 (see `data/places.json`, `data/atlas.json`) | **Resolved, with conditions.** The catalogue items for these layers (`licenseInfo`) point to the County of Los Angeles Enterprise GIS Hub Terms of Use, which grant a licence “to copy, publish, distribute and/or transmit the Data, to adapt the Data and to exploit the Data for commercial and/or personal use”. Conditions: no use that implies County endorsement; data “as is”; a liability cap and an indemnity clause the publisher accepts; a recommended citation format. Copies of the terms and catalogue items, retrieved 2026-12-13: `data/sources/terms/`. Some records originate with other agencies (for example California State Parks for Los Angeles SHP); only names and coordinates are used. Record provenance is preserved per place. |
| **TIGER/Line 2026: Point Landmarks, California** (`tl_2026_06_pointlm.zip`) — https://www2.census.gov/geo/tiger/TIGER2026/POINTLM/ | The Laguna Beach reference point ("Laguna Beach City Hall", MTFCC K2165) | Direct download | TIGER 2026 | Public domain |
| **TIGER/Line 2026: All Roads and Area Hydrography, Orange County** (`tl_2026_06059_roads.zip`, `tl_2026_06059_areawater.zip`) | Streets and water (including the Pacific edge) for Laguna Beach | Direct download | TIGER 2026 | Public domain |

### Recommended citation (County format)

County of Los Angeles. 2026. Location Management System (LMS) public points of interest [dataset]. County of Los Angeles Enterprise GIS, LMS_Data_Public MapServer. Accessed December 2026 (dates of the saved responses in `data/sources/`). https://public.gis.lacounty.gov/public/rest/services/LACounty_Dynamic/LMS_Data_Public/MapServer

US Census Bureau. 2026. TIGER/Line Shapefiles 2026 [dataset]. https://www2.census.gov/geo/tiger/TIGER2026/

## Fonts (embedded as outlines)

| Font | Use | Licence |
|---|---|---|
| Space Grotesk (Bold, Medium; Regular and Bold also used by the project page) | Place names, meaning labels, page headings | SIL Open Font License 1.1 — `fonts/SpaceGrotesk-OFL.txt` |
| Instrument Serif (Italic outlined; Regular and Italic used by the page) | Notes, memories, questions | SIL Open Font License 1.1 — `fonts/InstrumentSerif-OFL.txt` |
| IBM Plex Mono (Regular, Medium) | Data captions, coordinates | SIL Open Font License 1.1 — `fonts/IBMPlexMono-OFL.txt` |

## Sources tried and not used

| Source | Result | Consequence |
|---|---|---|
| City of LA GeoHub, Community Plan Areas (`maps.lacity.org/lahub/rest/services/Boundaries/MapServer/9`) | The service answered but returned no features to point-in-polygon or attribute queries | Neighbourhood/plan-area labels were dropped; badges name only the official jurisdiction from TIGER |
| City of LA civic and cultural pages (mayor.lacity.gov, culture.lacity.gov) | HTTP 403 to automated requests | No civic-programme claims are made anywhere in the project |
| Olympic and Paralympic organising pages | Redirected and timed out | No reference to any event, brand or affiliation |
| Metro Art pages | Redirect without destination | Not used |

## What is *not* sourced

- The meanings, colours, reach options and every word a visitor types are personal inputs, not data.
- The 12 starting-place badges use meanings chosen by the designer to demonstrate the range of the system. They are **curated samples, not a record of visits**.
- The nine My LA associations are short English summaries of the designer's own accounts of each place, confirmed by her. They are not verbatim transcripts, and the page says so. Their meanings are a design interpretation. No visit dates, visit counts, routes, businesses or other memories were added.
- The words on Iris's memory tokens are those same associations. The blank token back names no place and holds no one's words.
- No testing with participants has taken place. The self-evaluation question in the interactive is stored only in the visitor's browser and is never sent anywhere.
