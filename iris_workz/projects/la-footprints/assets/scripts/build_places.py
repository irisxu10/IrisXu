"""LA Footprints — build the verified place catalog and one-mile street windows.

Run (Python 3.9+, stdlib only; network needed only for step 1):
    python3 -I build_places.py --tiger /path/to/dl

Inputs
  * LA County Location Management System (LMS) public points of interest
    https://public.gis.lacounty.gov/public/rest/services/LACounty_Dynamic/LMS_Data_Public/MapServer
    (layer 8 Parks and Gardens, layer 100 Libraries) — queried by exact name.
  * US Census Bureau TIGER/Line 2026 shapefiles (downloaded separately, see SOURCES.md):
      tl_2026_06037_roads, tl_2026_06037_areawater, tl_2026_06_place, tl_2026_us_county

Outputs (written to ../data/)
  * sources/lms-*.json   raw LMS responses, for provenance
  * places.json        catalog + verification results + street/water geometry
  * places-data.js     same payload as a browser script (window.LAF_DATA)

Geometry: each place gets a circular window of radius 804.672 m (diameter =
one statute mile) centred on the LMS coordinate. Coordinates are converted to
metres east/north of the centre with a local ellipsoidal (GRS80) tangent-plane
approximation; error < 0.1 % inside the window. Roads are clipped exactly to the
circle; water polygons are clipped to the bounding square (renderers apply a
circular clip). Douglas-Peucker simplification, tolerance 1.0 m.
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
LMS = 'https://public.gis.lacounty.gov/public/rest/services/LACounty_Dynamic/LMS_Data_Public/MapServer'
RADIUS = 804.672  # metres; diameter = 1 mile

# Curated sample places. Chosen for geographic spread across LA County, a mix of
# jurisdictions, and everyday public use (libraries, parks). `lms_name` must
# match the LMS record name exactly. `id` is the badge serial.
PLACES = [
    dict(slug='chinatown-branch-library', layer=100, lms_name='Los Angeles Public Library - Chinatown Branch',
         label='Chinatown Branch Library', type='Public library'),
    dict(slug='benjamin-franklin-branch-library', layer=100, lms_name='Los Angeles Public Library - Benjamin Franklin Branch',
         label='Benjamin Franklin Branch Library', type='Public library'),
    dict(slug='pio-pico-koreatown-branch-library', layer=100, lms_name='Los Angeles Public Library - Pio Pico Koreatown Branch',
         label='Pio Pico Koreatown Branch Library', type='Public library'),
    dict(slug='echo-park', layer=8, lms_name='Echo Park',
         label='Echo Park', type='Public park'),
    dict(slug='leimert-park', layer=8, lms_name='Leimert Park',
         label='Leimert Park', type='Public park'),
    dict(slug='ted-watkins-memorial-park', layer=8, lms_name='Ted Watkins Memorial Park',
         label='Ted Watkins Memorial Park', type='Public park'),
    dict(slug='lake-balboa-park', layer=8, lms_name='Lake Balboa Park',
         label='Lake Balboa Park', type='Public park'),
    dict(slug='pasadena-central-library', layer=100, lms_name='Pasadena Public Library',
         label='Pasadena Public Library', type='Public library'),
    dict(slug='san-gabriel-library', layer=100, lms_name='LA County Library - San Gabriel Library',
         label='San Gabriel Library', type='Public library'),
    dict(slug='santa-monica-main-library', layer=100, lms_name='Santa Monica Public Library - Main Branch',
         label='Santa Monica Main Library', type='Public library'),
    dict(slug='long-beach-public-library', layer=100, lms_name='Long Beach Public Library',
         label='Long Beach Public Library', type='Public library'),
    dict(slug='point-fermin-lighthouse', layer=8, lms_name='Point Fermin Lighthouse',
         label='Point Fermin Lighthouse', type='Park / historic site'),
]

ROAD_CLASS = {  # MTFCC -> render class (TIGER/Line technical documentation, MAF/TIGER Feature Class Codes)
    'S1100': 'primary', 'S1200': 'secondary', 'S1400': 'local', 'S1630': 'ramp',
    'S1640': 'service', 'S1730': 'alley', 'S1740': 'private', 'S1780': 'parking',
    'S1500': 'trail', 'S1710': 'walkway', 'S1720': 'stairway', 'S1820': 'bikepath',
    'S1830': 'bridlepath', 'S1750': 'internal',
}


def http_json(url, params):
    full = url + '?' + urllib.parse.urlencode(params)
    with urllib.request.urlopen(full, timeout=60) as r:
        return json.loads(r.read().decode('utf-8'))


def metres_per_degree(lat):
    p = math.radians(lat)
    mlat = 111132.954 - 559.822 * math.cos(2 * p) + 1.175 * math.cos(4 * p)
    mlon = 111412.84 * math.cos(p) - 93.5 * math.cos(3 * p) + 0.118 * math.cos(5 * p)
    return mlat, mlon


def haversine(lat1, lon1, lat2, lon2):
    R = 6371008.8
    a = math.sin(math.radians(lat2 - lat1) / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(math.radians(lon2 - lon1) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def point_in_ring(x, y, ring):
    inside = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def point_in_parts(x, y, parts):
    # even-odd over all rings handles holes in TIGER polygons
    c = 0
    for ring in parts:
        if point_in_ring(x, y, ring):
            c += 1
    return c % 2 == 1


def clip_segment_circle(p, q, r):
    """Return the portion of segment p-q inside circle radius r at origin, or None."""
    dx, dy = q[0] - p[0], q[1] - p[1]
    a = dx * dx + dy * dy
    b = 2 * (p[0] * dx + p[1] * dy)
    c = p[0] ** 2 + p[1] ** 2 - r * r
    if a == 0:
        return None
    disc = b * b - 4 * a * c
    if disc <= 0:
        return None
    s = math.sqrt(disc)
    t0 = max(0.0, (-b - s) / (2 * a))
    t1 = min(1.0, (-b + s) / (2 * a))
    if t0 >= t1:
        return None
    return (p[0] + t0 * dx, p[1] + t0 * dy), (p[0] + t1 * dx, p[1] + t1 * dy), t0 > 0, t1 < 1


def clip_line_circle(pts, r):
    out, cur = [], []
    for i in range(len(pts) - 1):
        res = clip_segment_circle(pts[i], pts[i + 1], r)
        if res is None:
            if cur:
                out.append(cur)
                cur = []
            continue
        a, b, entered, exited = res
        if not cur:
            cur = [a]
        cur.append(b)
        if exited:
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return [c for c in out if len(c) >= 2]


def clip_poly_square(ring, h):
    """Sutherland-Hodgman against the square [-h,h]^2."""
    def clip(poly, inside, inter):
        res = []
        for i in range(len(poly)):
            cur, prev = poly[i], poly[i - 1]
            if inside(cur):
                if not inside(prev):
                    res.append(inter(prev, cur))
                res.append(cur)
            elif inside(prev):
                res.append(inter(prev, cur))
        return res

    def ix(x0):
        return lambda p, q: (x0, p[1] + (q[1] - p[1]) * (x0 - p[0]) / (q[0] - p[0]))

    def iy(y0):
        return lambda p, q: (p[0] + (q[0] - p[0]) * (y0 - p[1]) / (q[1] - p[1]), y0)

    poly = ring
    for inside, inter in (
        (lambda p: p[0] >= -h, ix(-h)), (lambda p: p[0] <= h, ix(h)),
        (lambda p: p[1] >= -h, iy(-h)), (lambda p: p[1] <= h, iy(h)),
    ):
        if not poly:
            break
        poly = clip(poly, inside, inter)
    return poly


def dp(pts, tol):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        best, bi = -1, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            d = abs(dy * px - dx * py + bx * ay - by * ax) / L if L else math.hypot(px - ax, py - ay)
            if d > best:
                best, bi = d, i
        if best > tol:
            keep[bi] = True
            stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(pts, keep) if k]


def seg_dist(px, py, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    L2 = dx * dx + dy * dy
    t = 0 if L2 == 0 else max(0, min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L2))
    return math.hypot(px - a[0] - t * dx, py - a[1] - t * dy)


def street_token(addr):
    """'639 N. Hill St.' -> 'Hill'  (core street name for the address cross-check)."""
    if not addr:
        return None
    words = addr.replace('.', ' ').split()
    words = [w for w in words if not w.isdigit()]
    drop = {'N', 'S', 'E', 'W', 'St', 'Ave', 'Blvd', 'Dr', 'Rd', 'Street', 'Avenue', 'Boulevard', 'Drive', 'Road', 'Del', 'Paseo', 'Pl'}
    core = [w for w in words if w not in drop]
    return core[0] if core else None


def r1(v):
    return round(v, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tiger', required=True, help='folder holding the unzipped TIGER/Line 2026 folders')
    ap.add_argument('--offline', action='store_true', help='reuse ../data/sources/*.json instead of querying services')
    args = ap.parse_args()
    T = args.tiger
    os.makedirs(os.path.join(OUT, 'sources'), exist_ok=True)

    # 1. LMS records -----------------------
    for p in PLACES:
        src = os.path.join(OUT, 'sources', 'lms-%s.json' % p['slug'])
        if not args.offline:
            data = http_json('%s/%d/query' % (LMS, p['layer']), {
                'where': "name = '%s'" % p['lms_name'].replace("'", "''"),
                'outFields': 'OBJECTID,ext_id,source,name,addrln1,city,zip,latitude,longitude,cat1,cat2,cat3,org_name,url,date_updated',
                'returnGeometry': 'false', 'f': 'json'})
            with open(src, 'w') as f:
                json.dump(data, f, indent=1)
        data = json.load(open(src))
        feats = data.get('features', [])
        if len(feats) < 1:
            raise SystemExit('No LMS record for %s' % p['lms_name'])
        # identical duplicates are tolerated; differing coordinates are not
        coords = {(f['attributes']['latitude'], f['attributes']['longitude']) for f in feats}
        if len(coords) != 1:
            raise SystemExit('Ambiguous LMS coordinates for %s: %s' % (p['lms_name'], coords))
        a = feats[0]['attributes']
        p['lms'] = a
        p['lat'], p['lon'] = a['latitude'], a['longitude']


    # 2. Jurisdiction from TIGER/Line places + county check ------------------
    county = None
    for rec, parts, _ in read_shapefile(os.path.join(T, 'tl_2026_us_county', 'tl_2026_us_county')):
        if rec['GEOID'] == '06037':
            county = parts
            break
    places_tiger = [(rec, parts) for rec, parts, _ in read_shapefile(os.path.join(T, 'tl_2026_06_place', 'tl_2026_06_place'),
                    bbox_filter=(-118.95, 33.3, -117.6, 34.85)) if parts]
    for p in PLACES:
        p['in_la_county'] = point_in_parts(p['lon'], p['lat'], county)
        hit = [rec for rec, parts in places_tiger if point_in_parts(p['lon'], p['lat'], parts)]
        p['tiger_place'] = None
        p['jurisdiction'] = 'Unincorporated Los Angeles County'
        p['jurisdiction_kind'] = 'unincorporated'
        for rec in hit:
            p['tiger_place'] = {k: rec[k] for k in ('GEOID', 'NAME', 'NAMELSAD', 'LSAD', 'CLASSFP', 'FUNCSTAT')}
            if rec['CLASSFP'] in ('C1', 'C7', 'C8') and rec['FUNCSTAT'] == 'A':
                p['jurisdiction'] = 'City of ' + rec['NAME']
                p['jurisdiction_kind'] = 'incorporated city'
            elif rec['CLASSFP'].startswith('U'):
                p['jurisdiction'] = 'Unincorporated Los Angeles County'
                p['jurisdiction_kind'] = 'unincorporated (census designated place: %s)' % rec['NAMELSAD']

    # 3. Roads and water within each window ------------------------------------
    for p in PLACES:
        mlat, mlon = metres_per_degree(p['lat'])
        p['_proj'] = (mlat, mlon)
        dlat = (RADIUS + 50) / mlat
        dlon = (RADIUS + 50) / mlon
        p['_bbox'] = (p['lon'] - dlon, p['lat'] - dlat, p['lon'] + dlon, p['lat'] + dlat)
        p['roads'] = []
        p['water'] = []
        p['_nearest'] = []

    def proj(p, lon, lat):
        mlat, mlon = p['_proj']
        return ((lon - p['lon']) * mlon, (lat - p['lat']) * mlat)

    allbox = (min(p['_bbox'][0] for p in PLACES), min(p['_bbox'][1] for p in PLACES),
              max(p['_bbox'][2] for p in PLACES), max(p['_bbox'][3] for p in PLACES))
    for rec, parts, bbox in read_shapefile(os.path.join(T, 'tl_2026_06037_roads', 'tl_2026_06037_roads'), bbox_filter=allbox):
        if not parts:
            continue
        for p in PLACES:
            b = p['_bbox']
            if bbox[2] < b[0] or bbox[0] > b[2] or bbox[3] < b[1] or bbox[1] > b[3]:
                continue
            for part in parts:
                pts = [proj(p, x, y) for x, y in part]
                # nearest-road check for the address cross-validation
                d = min(seg_dist(0, 0, pts[i], pts[i + 1]) for i in range(len(pts) - 1))
                p['_nearest'].append((d, rec['FULLNAME'], rec['MTFCC']))
                for piece in clip_line_circle(pts, RADIUS):
                    piece = dp(piece, 1.0)
                    p['roads'].append({'c': ROAD_CLASS.get(rec['MTFCC'], 'other'), 'm': rec['MTFCC'],
                                       'n': rec['FULLNAME'] or '', 'p': [[r1(x), r1(y)] for x, y in piece]})
    for rec, parts, bbox in read_shapefile(os.path.join(T, 'tl_2026_06037_areawater', 'tl_2026_06037_areawater'), bbox_filter=allbox):
        if not parts:
            continue
        for p in PLACES:
            b = p['_bbox']
            if bbox[2] < b[0] or bbox[0] > b[2] or bbox[3] < b[1] or bbox[1] > b[3]:
                continue
            rings = []
            for part in parts:
                ring = clip_poly_square([proj(p, x, y) for x, y in part], RADIUS + 20)
                if len(ring) >= 3:
                    rings.append([[r1(x), r1(y)] for x, y in dp(ring + [ring[0]], 1.0)])
            if rings:
                p['water'].append({'n': rec['FULLNAME'] or '', 'm': rec['MTFCC'], 'rings': rings})

    # 4. Verification + derived descriptors -----------------------------------
    catalog = []
    for i, p in enumerate(PLACES):
        p['_nearest'].sort()
        near = [n for n in p['_nearest'] if n[0] < 150]
        token = street_token(p['lms'].get('addrln1'))
        addr_ok = None
        if token:
            addr_ok = any(token.lower() in (n[1] or '').lower() for n in near)
        # orientation histogram of drivable streets (length-weighted, axial, 10-degree bins)
        bins = [0.0] * 18
        total = 0.0
        inter = {}
        for rd in p['roads']:
            if rd['c'] in ('trail', 'walkway', 'stairway', 'bikepath', 'bridlepath', 'parking', 'internal'):
                continue
            pts = rd['p']
            for k in range(len(pts) - 1):
                dx, dy = pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]
                L = math.hypot(dx, dy)
                if L == 0:
                    continue
                ang = (math.degrees(math.atan2(dx, dy)) + 180) % 180  # bearing, axial
                bins[int(ang // 10) % 18] += L
                total += L
            for end in (tuple(pts[0]), tuple(pts[-1])):
                key = (round(end[0]), round(end[1]))
                inter[key] = inter.get(key, 0) + 1
        nodes3 = sum(1 for v in inter.values() if v >= 3)
        water_area = 0.0
        for w in p['water']:
            for ring in w['rings']:
                a = 0
                for k in range(len(ring) - 1):
                    a += ring[k][0] * ring[k + 1][1] - ring[k + 1][0] * ring[k][1]
                water_area += abs(a) / 2  # NB: square-clipped; approximate within circle not computed here
        order = sum(sorted(bins, reverse=True)[:2]) / total if total else 0
        catalog.append({
            'serial': i + 1,
            'slug': p['slug'],
            'label': p['label'],
            'type': p['type'],
            'lat': p['lat'], 'lon': p['lon'],
            'address': p['lms'].get('addrln1'),
            'postal_city': p['lms'].get('city'),
            'jurisdiction': p['jurisdiction'],
            'jurisdiction_kind': p['jurisdiction_kind'],
            'source': {
                'dataset': 'LA County Location Management System (LMS) public points of interest',
                'layer': p['layer'], 'objectid': p['lms'].get('OBJECTID'), 'ext_id': p['lms'].get('ext_id'),
                'record_name': p['lms']['name'], 'record_source': p['lms'].get('source'),
                'record_org': p['lms'].get('org_name'), 'record_updated_ms': p['lms'].get('date_updated'),
            },
            'verification': {
                'in_la_county_tiger_2026': p['in_la_county'],
                'tiger_place': p['tiger_place'],
                'address_street_token': token,
                'address_street_found_within_150m_tiger_roads': addr_ok,
                'nearest_tiger_roads': [{'m': round(d, 1), 'name': n, 'mtfcc': c} for d, n, c in p['_nearest'][:5]],
            },
            'metrics': {
                'street_length_m': round(total),
                'orientation_bins_10deg': [round(b) for b in bins],
                'grid_order_two_strongest_bins_share': round(order, 3),
                'segment_endpoints_degree3plus': nodes3,
                'road_count': len(p['roads']),
            },
            'roads': p['roads'],
            'water': p['water'],
        })

    # 5. County outline for the locator map (mainland rings only; the Channel
    # Islands, San Clemente and Santa Catalina, are omitted from the locator).
    outline = []
    for ring in county:
        if min(y for _, y in ring) < 33.65:
            continue
        pts = dp(ring, 0.0008)
        if len(pts) > 10:
            outline.append([[round(x, 4), round(y, 4)] for x, y in pts])

    payload = {
        'county_outline_lonlat': outline,
        'generated_by': 'scripts/build_places.py',
        'radius_m': RADIUS,
        'window_note': 'Circular window, diameter one statute mile (1609.344 m), centred on the LMS coordinate. x = metres east, y = metres north.',
        'sources': {
            'places': LMS,
            'roads': 'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_06037_roads.zip',
            'water': 'https://www2.census.gov/geo/tiger/TIGER2026/AREAWATER/tl_2026_06037_areawater.zip',
            'places_boundaries': 'https://www2.census.gov/geo/tiger/TIGER2026/PLACE/tl_2026_06_place.zip',
            'county': 'https://www2.census.gov/geo/tiger/TIGER2026/COUNTY/tl_2026_us_county.zip',
        },
        'places': catalog,
    }
    with open(os.path.join(OUT, 'places.json'), 'w') as f:
        json.dump(payload, f, separators=(',', ':'))
    with open(os.path.join(OUT, 'places-data.js'), 'w') as f:
        f.write('/* Generated by scripts/build_places.py — do not edit by hand. Sources: see research/SOURCES.md */\n')
        f.write('window.LAF_DATA = ')
        json.dump(payload, f, separators=(',', ':'))
        f.write(';\n')
    for c in catalog:
        v = c['verification']
        print('%2d %-36s %-34s county=%s addr[%s]=%s roads=%d water=%d order=%.2f nodes=%d' % (
            c['serial'], c['label'], c['jurisdiction'], v['in_la_county_tiger_2026'],
            v['address_street_token'], v['address_street_found_within_150m_tiger_roads'], c['metrics']['road_count'],
            len(c['water']), c['metrics']['grid_order_two_strongest_bins_share'], c['metrics']['segment_endpoints_degree3plus']))


if __name__ == '__main__':
    main()
