# Freeway Frequencies — Sources

All sources are public and were read with ordinary read-only requests. No accounts, API keys or paid services were used.

## Data used

| Source | Use | Access | Vintage | Licence / terms |
|---|---|---|---|---|
| **Caltrans, State Highway Network — Postmiles** (CHhighway/SHN_Postmiles, FeatureServer layer 0) — https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/SHN_Postmiles/FeatureServer/0 | Route geometry. Query: `County='LA' AND Route IN (5,10,110,210,405,605)`. Fields used: Route, RteSuffix, RouteType (Interstate / State), PMPrefix, bPM/ePM, bOdometer/eOdometer, AlignCode | ArcGIS REST query (GeoJSON), cached in `data/raw-cache/shn_postmiles_la_six.geojson` (git-ignored) | Service description: "geometry is based upon the extraction from TSN on 10 October 2022" | Caltrans open data; attributed "© State of California, Caltrans" |
| **Caltrans Traffic Census Program — Annual Average Daily Traffic** (CHhighway/Traffic_AADT, FeatureServer layer 0) — https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0 | Count locations and back/ahead AADT. Query: `CNTY='LA' AND RTE IN ('005','010','110','210','405','605')` | ArcGIS REST query, cached in `data/raw-cache/aadt_la_six.geojson` | Item titled "2024 Traffic Volumes". 2024 is the latest year published by the Caltrans Traffic Census at the time of building (December 2026) | Caltrans open data (CC-BY on data.ca.gov); attributed |
| **US Census Bureau, TIGER/Line 2026 Counties** (`tl_2026_us_county.zip`) | LA County outline on the maps | Direct download (shared cache with LA Footprints) | 2026 | Public domain |

## Fonts (embedded as outlines)

| Font | Use | Licence |
|---|---|---|
| Barlow Condensed (SemiBold, Medium) | Route numbers, headings | SIL OFL 1.1 — `fonts/Barlow-OFL.txt` |
| Barlow (Regular, Medium) | Body labels | SIL OFL 1.1 |
| IBM Plex Mono (Regular) | Data captions | SIL OFL 1.1 — `fonts/IBMPlexMono-OFL.txt` |

Highway shields are **not** used; route numbers are set in plain type.

## Sources tried and not used

| Source | Result | Consequence |
|---|---|---|
| data.ca.gov "State Highway Network Lines" package | Package no longer exists (Not found) | Replaced by the Caltrans CHhighway services above |
| Caltrans SHN_Odometer layer | Inspected; `Shape__Length` is in Web Mercator units (about 1.25× too long at LA's latitude) | All lengths are computed geodesically instead |
| Caltrans PeMS (speed and flow detectors) | Requires an account | Not used. **No speed, congestion or time-of-day data appears anywhere in the project** |
| City of LA civic and cultural pages; US DOT pages on freeway history and reconnecting communities | HTTP 403, timeouts or 404 to automated requests | The civic note is written as a perspective and makes **no specific historical claims** |

## What is *not* data

- The motion in the interactive (strand flow, tempo slider) is artistic. It is not speed, flow or congestion.
- "The routes that shaped my commute in 2025" is the designer's personal framing. No trip logs, GPS traces or travel times were recorded or used.
