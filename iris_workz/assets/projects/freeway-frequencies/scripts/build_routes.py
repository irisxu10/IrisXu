"""Freeway Frequencies — build verified geometry and metrics for six routes in LA County.

Run (Python 3.9+, stdlib only):
    python3 -I build_routes.py --cache /tmp/ff-cache --tiger /path/to/tiger/dl
    (add --offline to reuse the cached service responses)

Sources (see ../research/SOURCES.md for full provenance)
  * Caltrans, State Highway Network Postmiles (polyline segments split by county,
    route, postmile prefix/suffix; includes RouteType Interstate/State/US).
    https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/SHN_Postmiles/FeatureServer/0
    Layer description: "geometry is based upon the extraction from TSN on 10 October 2022".
  * Caltrans, Annual Average Daily Traffic (2024 Traffic Volumes), point layer.
    https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0
  * US Census Bureau, TIGER/Line 2026 counties (Los Angeles County outline, GEOID 06037).

Selection rules
  * County = 'LA'; Route in 5, 10, 110, 210, 405, 605; RteSuffix = '' (mainline).
    Suffixed records (S, U) are separate supplemental alignments and are excluded.
  * One carriageway per route: AlignCode 'Right' or 'Right Independent'
    (Caltrans direction NB or EB, increasing postmile). Where the two
    carriageways are not independent their geometry coincides; where they are
    independent, only the right carriageway is used.
  * Parts are ordered by begin odometer. Consecutive parts are chained only
    when the end and start points are within 25 m; otherwise a gap is kept.
    No connecting lines are ever invented.

Outputs: ../data/routes.json and ../data/routes-data.js (window.FF_DATA)
"""
import argparse
import json
import math
import os
import sys
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shp import read_shapefile  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'data'))
SHN = 'https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/SHN_Postmiles/FeatureServer/0/query'
AADT = 'https://caltrans-gis.dot.ca.gov/arcgis/rest/services/CHhighway/Traffic_AADT/FeatureServer/0/query'
ROUTES = [5, 10, 110, 210, 405, 605]
MILE = 1609.344
STEP = 100.0  # resampling interval, metres


# ---------------------------------------------------------------- projection
# California (Teale) Albers, EPSG:3310, GRS80 ellipsoid (NAD83 / WGS84 differ by
# ~1-2 m here, far below drawing precision). Snyder, Map Projections — A Working
# Manual (USGS PP 1395), eqs. 14-1 .. 14-12.
A_ = 6378137.0
F_ = 1 / 298.257222101
E2 = 2 * F_ - F_ * F_
E = math.sqrt(E2)


def _q(phi):
    s = math.sin(phi)
    return (1 - E2) * (s / (1 - E2 * s * s) - (1 / (2 * E)) * math.log((1 - E * s) / (1 + E * s)))


def _m(phi):
    s = math.sin(phi)
    return math.cos(phi) / math.sqrt(1 - E2 * s * s)


P1, P2, P0, L0 = map(math.radians, (34.0, 40.5, 0.0, -120.0))
M1, M2 = _m(P1), _m(P2)
Q1, Q2, Q0 = _q(P1), _q(P2), _q(P0)
N_ = (M1 * M1 - M2 * M2) / (Q2 - Q1)
C_ = M1 * M1 + N_ * Q1
R0 = A_ * math.sqrt(C_ - N_ * Q0) / N_


def albers(lon, lat):
    rho = A_ * math.sqrt(C_ - N_ * _q(math.radians(lat))) / N_
    th = N_ * (math.radians(lon) - L0)
    return rho * math.sin(th), R0 - rho * math.cos(th) - 4000000.0


def geodist(lon1, lat1, lon2, lat2):
    """Ellipsoidal distance for short segments via local metres-per-degree."""
    p = math.radians((lat1 + lat2) / 2)
    mlat = 111132.954 - 559.822 * math.cos(2 * p) + 1.175 * math.cos(4 * p)
    mlon = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p) + 0.118 * math.cos(5 * p)
    return math.hypot((lon2 - lon1) * mlon, (lat2 - lat1) * mlat)


def bearing(lon1, lat1, lon2, lat2):
    p = math.radians((lat1 + lat2) / 2)
    mlat = 111132.954 - 559.822 * math.cos(2 * p)
    mlon = 111412.84 * math.cos(p)
    return math.degrees(math.atan2((lon2 - lon1) * mlon, (lat2 - lat1) * mlat)) % 360


def fetch(url, params, cache, name, offline):
    path = os.path.join(cache, name)
    if not offline:
        full = url + '?' + urllib.parse.urlencode(params)
        with urllib.request.urlopen(full, timeout=120) as r:
            data = r.read()
        with open(path, 'wb') as f:
            f.write(data)
    return json.load(open(path))


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a][:2]
        bx, by = pts[b][:2]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i][:2]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / L if L else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def resample(coords, step):
    """coords: [(lon,lat)], returns [(lon,lat,dist_from_start)] every `step` m plus the end."""
    out = [(coords[0][0], coords[0][1], 0.0)]
    acc = 0.0
    nxt = step
    for i in range(len(coords) - 1):
        (x0, y0), (x1, y1) = coords[i], coords[i + 1]
        L = geodist(x0, y0, x1, y1)
        while L > 0 and acc + L >= nxt:
            t = (nxt - acc) / L
            out.append((x0 + t * (x1 - x0), y0 + t * (y1 - y0), nxt))
            nxt += step
        acc += L
    if acc - out[-1][2] > 1:
        out.append((coords[-1][0], coords[-1][1], acc))
    return out, acc


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cache', required=True)
    ap.add_argument('--tiger', required=True)
    ap.add_argument('--offline', action='store_true')
    a = ap.parse_args()
    os.makedirs(a.cache, exist_ok=True)

    shn = fetch(SHN, {'where': "County='LA' AND Route IN (5,10,110,210,405,605)", 'outFields': '*',
                      'outSR': '4326', 'f': 'geojson'}, a.cache, 'shn_postmiles_la_six.geojson', a.offline)
    aadt = fetch(AADT, {'where': "CNTY='LA' AND RTE IN ('005','010','110','210','405','605')", 'outFields': '*',
                        'outSR': '4326', 'f': 'geojson'}, a.cache, 'aadt_la_six.geojson', a.offline)

    county = None
    for rec, parts, _ in read_shapefile(os.path.join(a.tiger, 'tl_2026_us_county', 'tl_2026_us_county')):
        if rec['GEOID'] == '06037':
            county = parts
            break
    county_xy = []
    for ring in county:
        pts = [albers(x, y) for x, y in ring]
        pts = dp(pts, 250)
        if len(pts) > 8:
            county_xy.append([[round(x / 1000, 3), round(y / 1000, 3)] for x, y in pts])

    routes = []
    excluded = []
    for rn in ROUTES:
        feats = [f for f in shn['features'] if f['properties']['Route'] == rn]
        main_right = []
        for f in feats:
            p = f['properties']
            if p['RteSuffix']:
                excluded.append({'route': rn, 'reason': 'suffixed supplemental alignment', 'RteSuffix': p['RteSuffix'],
                                 'PMPrefix': p['PMPrefix'], 'bPM': p['bPM'], 'ePM': p['ePM'], 'AlignCode': p['AlignCode']})
                continue
            if p['AlignCode'] not in ('Right', 'Right Independent'):
                continue
            g = f['geometry']
            lines = g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']]
            for ln in lines:
                main_right.append((p['bOdometer'], p['eOdometer'], p, [tuple(c[:2]) for c in ln]))
        main_right.sort(key=lambda t: (t[0], t[1]))

        # orient each part so it runs with increasing postmile: check against neighbours
        parts = []
        for k, (bo, eo, p, ln) in enumerate(main_right):
            if parts:
                prev_end = parts[-1]['coords'][-1]
                d_fwd = geodist(*prev_end, *ln[0])
                d_rev = geodist(*prev_end, *ln[-1])
                if d_rev + 5 < d_fwd and d_rev < 200:
                    ln = ln[::-1]
            parts.append({'bOdo': bo, 'eOdo': eo, 'type': p['RouteType'], 'prefix': p['PMPrefix'],
                          'bPM': p['bPM'], 'ePM': p['ePM'], 'align': p['AlignCode'], 'dir': p['Direction'], 'coords': ln})

        # chain parts that touch; record gaps
        chains = []
        gaps = []
        for part in parts:
            if chains:
                last = chains[-1]
                d = geodist(*last['coords'][-1], *part['coords'][0])
                if d <= 25:
                    last['coords'] += part['coords'][1:]
                    last['segments'].append(part)
                    continue
                gaps.append({'after_odometer_mi': last['segments'][-1]['eOdo'], 'next_odometer_mi': part['bOdo'],
                             'straight_gap_m': round(d, 1)})
            chains.append({'coords': list(part['coords']), 'segments': [part]})

        odo0 = min(p['bOdo'] for p in parts)
        total_len = 0.0
        by_type = {}
        out_chains = []
        all_samples = []
        bins = [0.0] * 18
        turn_total = 0.0
        for ch in chains:
            # per-segment lengths by designation
            for sgm in ch['segments']:
                L = sum(geodist(*sgm['coords'][i], *sgm['coords'][i + 1]) for i in range(len(sgm['coords']) - 1))
                sgm['len_m'] = L
                by_type[sgm['type']] = by_type.get(sgm['type'], 0) + L
            samples, L = resample(ch['coords'], STEP)
            total_len += L
            s0 = (ch['segments'][0]['bOdo'] - odo0) * MILE
            # designation of each sample: nearest segment by cumulative length
            seg_bounds = []
            acc = 0
            for sgm in ch['segments']:
                seg_bounds.append((acc, acc + sgm['len_m'], sgm['type']))
                acc += sgm['len_m']
            pts = []
            prev_h = None
            for (lon, lat, d) in samples:
                x, y = albers(lon, lat)
                t = next((b[2] for b in seg_bounds if b[0] - 1 <= d <= b[1] + 1), seg_bounds[-1][2])
                pts.append([round(x / 1000, 4), round(y / 1000, 4), round((s0 + d) / 1000, 4), 'I' if t == 'Interstate' else 'S', lon, lat])
            for i in range(len(samples) - 1):
                h = bearing(samples[i][0], samples[i][1], samples[i + 1][0], samples[i + 1][1])
                seglen = samples[i + 1][2] - samples[i][2]
                bins[int(((h % 180) // 10)) % 18] += seglen
                if prev_h is not None:
                    dh = (h - prev_h + 540) % 360 - 180
                    turn_total += abs(dh)
                pts[i].append(round(h, 2))
                prev_h = h
            pts[-1].append(pts[-2][6] if len(pts) > 1 else 0)
            all_samples += pts
            out_chains.append(pts)

        # AADT locations along this route
        rte = '%03d' % rn
        locs = []
        for f in aadt['features']:
            p = f['properties']
            if p['RTE'] != rte or p['CNTY'] != 'LA' or (p.get('RTE_SFX') or '').strip():
                continue
            lon, lat = f['geometry']['coordinates'][:2]
            best = min(all_samples, key=lambda s: (s[4] - lon) ** 2 * 0.68 + (s[5] - lat) ** 2)
            dist = geodist(lon, lat, best[4], best[5])

            def num(v):
                v = (v or '').strip() if isinstance(v, str) else v
                return int(v) if v not in (None, '') else None
            locs.append({'s_km': best[2], 'snap_m': round(dist, 1), 'pm': (p['PM_PFX'] or '') + str(p['PM']) + (p['PM_SFX'] or ''),
                         'desc': p['DESCRIPTION'], 'back': num(p['BACK_AADT']), 'ahead': num(p['AHEAD_AADT'])})
        locs.sort(key=lambda l: (l['s_km'], l['pm']))
        far = [l for l in locs if l['snap_m'] > 300]
        locs = [l for l in locs if l['snap_m'] <= 300]
        vals = [v for l in locs for v in (l['back'], l['ahead']) if v is not None]
        peak = max(locs, key=lambda l: max(l['back'] or 0, l['ahead'] or 0)) if locs else None

        # endpoints / extent
        xs = [s[0] for s in all_samples]
        ys = [s[1] for s in all_samples]
        first, last = all_samples[0], all_samples[-1]
        net_bearing = bearing(first[4], first[5], last[4], last[5])
        span_km = geodist(first[4], first[5], last[4], last[5]) / 1000
        uniq = {(p['bOdo'], p['eOdo']) for p in parts}  # MultiLineString pieces share one odometer range
        odo_span = sum(e - b for b, e in uniq)

        # drawing geometry: DP-simplified chains in km (Albers) for map reference
        draw = []
        for ch in chains:
            xy = [albers(x, y) for x, y in ch['coords']]
            xy = dp(xy, 8)
            draw.append([[round(x / 1000, 4), round(y / 1000, 4)] for x, y in xy])

        designations = []
        for sgm in parts:
            label = ('I-%d' if sgm['type'] == 'Interstate' else 'SR-%d' if sgm['type'] == 'State' else 'US-%d') % rn
            if not designations or designations[-1]['label'] != label:
                designations.append({'label': label, 'type': sgm['type'], 'from_pm': (sgm['prefix'] or '') + str(sgm['bPM']),
                                     'to_pm': (sgm['prefix'] or '') + str(sgm['ePM']), 'from_odo': sgm['bOdo'], 'to_odo': sgm['eOdo']})
            else:
                designations[-1]['to_pm'] = (sgm['prefix'] or '') + str(sgm['ePM'])
                designations[-1]['to_odo'] = sgm['eOdo']

        routes.append({
            'route': rn,
            'designations': designations,
            'length_m': round(total_len),
            'length_by_type_m': {k: round(v) for k, v in by_type.items()},
            'odometer_span_mi': round(odo_span, 3),
            'odometer_start_mi': odo0,
            'chains': len(chains),
            'gaps': gaps,
            'extent_km': [round(min(xs), 3), round(min(ys), 3), round(max(xs), 3), round(max(ys), 3)],
            'net_bearing_deg': round(net_bearing, 1),
            'endpoint_span_km': round(span_km, 2),
            'straightness': round(span_km * 1000 / total_len, 3),
            'turning_total_deg_at_100m': round(turn_total),
            'turning_deg_per_mile': round(turn_total / (total_len / MILE), 1),
            'orientation_bins_10deg': [round(b) for b in bins],
            'aadt': {
                'year': 2024,
                'locations': len(locs),
                'locations_dropped_far_from_line': len(far),
                'min': min(vals) if vals else None,
                'max': max(vals) if vals else None,
                'median': sorted(vals)[len(vals) // 2] if vals else None,
                'peak_location': peak and {'desc': peak['desc'], 'pm': peak['pm'], 'back': peak['back'], 'ahead': peak['ahead']},
                'points': locs,
            },
            # sample: [x_km, y_km, s_km_along(odometer-based), designation I/S, lon, lat, heading_deg]
            'samples': [[[s[0], s[1], s[2], s[3], s[6]] for s in ch] for ch in out_chains],
            'draw': draw,
        })

    # junctions between the six routes (closest approach under 120 m)
    junctions = []
    for i in range(len(routes)):
        for j in range(i + 1, len(routes)):
            A = [s for ch in routes[i]['samples'] for s in ch]
            B = [s for ch in routes[j]['samples'] for s in ch]
            best = None
            for sa in A:
                for sb in B:
                    if abs(sa[0] - sb[0]) > 0.15 or abs(sa[1] - sb[1]) > 0.15:
                        continue
                    d = math.hypot(sa[0] - sb[0], sa[1] - sb[1])
                    if best is None or d < best[0]:
                        best = (d, sa, sb)
            if best and best[0] < 0.12:
                junctions.append({'a': routes[i]['route'], 'b': routes[j]['route'], 'gap_m': round(best[0] * 1000),
                                  'a_s_km': best[1][2], 'b_s_km': best[2][2], 'x_km': best[1][0], 'y_km': best[1][1]})

    payload = {
        'generated_by': 'scripts/build_routes.py',
        'projection': 'EPSG:3310 NAD83 / California Albers (computed on GRS80); units km',
        'resample_step_m': STEP,
        'sources': {'shn_postmiles': SHN.replace('/query', ''), 'aadt_2024': AADT.replace('/query', ''),
                    'county': 'https://www2.census.gov/geo/tiger/TIGER2026/COUNTY/tl_2026_us_county.zip'},
        'county_outline': county_xy,
        'routes': routes,
        'junctions': junctions,
        'excluded_records': excluded,
    }
    with open(os.path.join(OUT, 'routes.json'), 'w') as f:
        json.dump(payload, f, separators=(',', ':'))
    with open(os.path.join(OUT, 'routes-data.js'), 'w') as f:
        f.write('/* Generated by scripts/build_routes.py — do not edit by hand. Sources: research/SOURCES.md */\n')
        f.write('window.FF_DATA = ')
        json.dump(payload, f, separators=(',', ':'))
        f.write(';\n')

    for r in routes:
        print('Route %3d  len %.2f mi (odo span %.2f)  by type %s  chains %d gaps %s  turn %d deg (%.1f/mi)  straight %.2f  AADT n=%d %s-%s peak %s' % (
            r['route'], r['length_m'] / MILE, r['odometer_span_mi'],
            {k: round(v / MILE, 2) for k, v in r['length_by_type_m'].items()}, r['chains'],
            [(g['after_odometer_mi'], g['next_odometer_mi'], g['straight_gap_m']) for g in r['gaps']],
            r['turning_total_deg_at_100m'], r['turning_deg_per_mile'], r['straightness'],
            r['aadt']['locations'], r['aadt']['min'], r['aadt']['max'], r['aadt']['peak_location']))
        print('     designations', [(d['label'], d['from_pm'], d['to_pm']) for d in r['designations']], 'dropped AADT', r['aadt']['locations_dropped_far_from_line'])
    print('junctions', [(j['a'], j['b'], j['gap_m']) for j in junctions])


if __name__ == '__main__':
    main()
