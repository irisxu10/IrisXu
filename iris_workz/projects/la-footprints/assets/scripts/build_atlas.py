"""LA Footprints — My LA, a personal atlas. Builds nine footprints for places that
Iris named herself, using exactly the same method as build_places.py (same
radius, projection, clipping, simplification and road classes).

Run (Python 3.9+, stdlib only; network only for the LMS lookups):
    python3 -I build_atlas.py --tiger ../data/raw-cache [--offline]

Each footprint is centred on a PUBLIC REFERENCE POINT that represents the place
Iris named (a park, library or civic landmark). It is not a place she visited,
not an address of hers, and says nothing about where she lives.

Reference points
  * LA County Location Management System (LMS) public points of interest,
    fetched by OBJECTID and saved to data/sources/atlas-lms-*.json.
  * Laguna Beach (Orange County, outside LA County): US Census Bureau
    TIGER/Line 2026 point landmark 'Laguna Beach City Hall' (MTFCC K2165).
Geometry
  * LA County: tl_2026_06037_roads / _areawater (as build_places.py).
  * Orange County: tl_2026_06059_roads / _areawater (never LA County geometry).
Personal layer
  * Place names and associations are Iris's own (confirmed by her). Meanings are
    design interpretations of those associations, not measurements. No visit
    dates, frequencies, businesses or routes are recorded.

Outputs: data/atlas.json and data/atlas-data.js (window.LAF_ATLAS).
"""
import argparse
import json
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from shp import read_shapefile  # noqa: E402
import build_places as bp  # noqa: E402  (shared, unchanged helpers)

OUT = bp.OUT
RADIUS = bp.RADIUS

ATLAS = [
    dict(slug='la-state-historic-park', label='Los Angeles State Historic Park', kind='State park',
         ref=dict(src='lms', layer=8, objectid=14365, expect='Los Angeles SHP'), county='06037',
         meaning='belonging', second='rest', association='Familiar surroundings, rest, and everyday life'),
    dict(slug='arts-district', label='Arts District', kind='Neighborhood',
         ref=dict(src='lms', layer=40, objectid=16619, expect="Heritage @The Arts District Certified Farmers' Market"), county='06037',
         meaning='discovery', second=None, association='A favorite neighborhood for its artistic and visual energy'),
    dict(slug='silver-lake', label='Silver Lake', kind='Neighborhood',
         ref=dict(src='lms', layer=8, objectid=3391, expect='Silver Lake Reservoir'), county='06037',
         meaning='discovery', second=None, association='A neighborhood that inspires me artistically'),
    dict(slug='west-hollywood', label='West Hollywood', kind='City',
         ref=dict(src='lms', layer=100, objectid=11299, expect='LA County Library - West Hollywood Library'), county='06037',
         meaning='routine', second=None, association='An area I frequently visit'),
    dict(slug='pasadena', label='Pasadena', kind='City',
         ref=dict(src='lms', layer=100, objectid=None, name='Pasadena Public Library', expect='Pasadena Public Library'), county='06037',
         meaning='routine', second='belonging', association='School and everyday life'),
    dict(slug='glendale', label='Glendale', kind='City',
         ref=dict(src='lms', layer=100, objectid=8829, expect='Glendale Public Library'), county='06037',
         meaning='routine', second=None, association='Shopping, groceries, and ordinary daily activities'),
    dict(slug='laguna-beach', label='Laguna Beach', kind='City',
         ref=dict(src='tiger_pointlm', name='Laguna Beach City Hall', mtfcc='K2165'), county='06059',
         meaning='rest', second=None, association='My favorite coastal destination'),
    dict(slug='san-gabriel', label='San Gabriel', kind='City',
         ref=dict(src='lms', layer=100, objectid=None, name='LA County Library - San Gabriel Library', expect='LA County Library - San Gabriel Library'), county='06037',
         meaning='connection', second=None, association='A frequent dining destination'),
    dict(slug='koreatown', label='Koreatown', kind='Neighborhood',
         ref=dict(src='lms', layer=8, objectid=11211, expect='Seoul International Park'), county='06037',
         meaning='connection', second='routine', association='A frequent dining destination'),
]
COUNTY_NAME = {'06037': 'Los Angeles County', '06059': 'Orange County'}
FIELDS = 'OBJECTID,ext_id,source,name,addrln1,city,zip,latitude,longitude,cat1,cat2,org_name,url,date_updated'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--tiger', required=True)
    ap.add_argument('--offline', action='store_true')
    args = ap.parse_args()
    T = args.tiger

    # 1. reference points --------------------------------------------------------
    for p in ATLAS:
        r = p['ref']
        if r['src'] == 'lms':
            src = os.path.join(OUT, 'sources', 'atlas-lms-%s.json' % p['slug'])
            if not args.offline:
                where = 'OBJECTID = %d' % r['objectid'] if r.get('objectid') else "name = '%s'" % r['name'].replace("'", "''")
                data = bp.http_json('%s/%d/query' % (bp.LMS, r['layer']), {'where': where, 'outFields': FIELDS, 'returnGeometry': 'false', 'f': 'json'})
                with open(src, 'w') as f:
                    json.dump(data, f, indent=1)
            data = json.load(open(src))
            feats = data.get('features', [])
            coords = {(f['attributes']['latitude'], f['attributes']['longitude']) for f in feats}
            if len(coords) != 1:
                raise SystemExit('Reference point not unique or missing for %s: %s' % (p['slug'], coords))
            a = feats[0]['attributes']
            if a['name'] != r['expect']:
                raise SystemExit('Unexpected LMS record name for %s: %r' % (p['slug'], a['name']))
            p['lat'], p['lon'] = a['latitude'], a['longitude']
            p['source'] = {'dataset': 'LA County Location Management System (LMS) public points of interest', 'layer': r['layer'],
                           'objectid': a['OBJECTID'], 'record_name': a['name'], 'record_source': a.get('source'),
                           'record_org': a.get('org_name'), 'record_updated_ms': a.get('date_updated'), 'address': a.get('addrln1')}
        else:
            hit = [(rec, parts) for rec, parts, _ in read_shapefile(os.path.join(T, 'tl_2026_06_pointlm', 'tl_2026_06_pointlm'), bbox_filter=(-117.9, 33.4, -117.6, 33.7))
                   if parts and rec.get('FULLNAME') == r['name'] and rec.get('MTFCC') == r['mtfcc']]
            if len(hit) != 1:
                raise SystemExit('TIGER landmark not unique or missing for %s' % p['slug'])
            rec, parts = hit[0]
            p['lon'], p['lat'] = parts[0][0]
            p['source'] = {'dataset': 'US Census Bureau TIGER/Line 2026 point landmarks (tl_2026_06_pointlm)', 'pointid': rec.get('POINTID'),
                           'record_name': rec['FULLNAME'], 'mtfcc': rec['MTFCC'], 'address': None}

    # 2. county + jurisdiction ----------------------------------------------------------
    counties = {rec['GEOID']: parts for rec, parts, _ in read_shapefile(os.path.join(T, 'tl_2026_us_county', 'tl_2026_us_county')) if rec['GEOID'] in COUNTY_NAME}
    tplaces = [(rec, parts) for rec, parts, _ in read_shapefile(os.path.join(T, 'tl_2026_06_place', 'tl_2026_06_place'), bbox_filter=(-118.95, 33.3, -117.4, 34.85)) if parts]
    for p in ATLAS:
        inside = [g for g, parts in counties.items() if bp.point_in_parts(p['lon'], p['lat'], parts)]
        if inside != [p['county']]:
            raise SystemExit('%s: county check failed %s' % (p['slug'], inside))
        cname = COUNTY_NAME[p['county']]
        p['jurisdiction'], p['jurisdiction_kind'], p['tiger_place'] = 'Unincorporated ' + cname, 'unincorporated', None
        for rec, parts in tplaces:
            if bp.point_in_parts(p['lon'], p['lat'], parts):
                p['tiger_place'] = {k: rec[k] for k in ('GEOID', 'NAME', 'NAMELSAD', 'CLASSFP', 'FUNCSTAT')}
                if rec['CLASSFP'] in ('C1', 'C7', 'C8') and rec['FUNCSTAT'] == 'A':
                    p['jurisdiction'], p['jurisdiction_kind'] = 'City of ' + rec['NAME'], 'incorporated city'
        p['county_name'] = cname

    # 3. streets + water, per county file ------------------------------------------------
    for p in ATLAS:
        mlat, mlon = bp.metres_per_degree(p['lat'])
        p['_proj'] = (mlat, mlon)
        dlat, dlon = (RADIUS + 50) / mlat, (RADIUS + 50) / mlon
        p['_bbox'] = (p['lon'] - dlon, p['lat'] - dlat, p['lon'] + dlon, p['lat'] + dlat)
        p['roads'], p['water'] = [], []

    def proj(p, lon, lat):
        mlat, mlon = p['_proj']
        return ((lon - p['lon']) * mlon, (lat - p['lat']) * mlat)

    for cty in sorted({p['county'] for p in ATLAS}):
        group = [p for p in ATLAS if p['county'] == cty]
        box = (min(p['_bbox'][0] for p in group), min(p['_bbox'][1] for p in group), max(p['_bbox'][2] for p in group), max(p['_bbox'][3] for p in group))
        base = 'tl_2026_%s' % cty
        for rec, parts, bbox in read_shapefile(os.path.join(T, base + '_roads', base + '_roads'), bbox_filter=box):
            if not parts:
                continue
            for p in group:
                b = p['_bbox']
                if bbox[2] < b[0] or bbox[0] > b[2] or bbox[3] < b[1] or bbox[1] > b[3]:
                    continue
                for part in parts:
                    for piece in bp.clip_line_circle([proj(p, x, y) for x, y in part], RADIUS):
                        piece = bp.dp(piece, 1.0)
                        p['roads'].append({'c': bp.ROAD_CLASS.get(rec['MTFCC'], 'other'), 'm': rec['MTFCC'], 'n': rec['FULLNAME'] or '',
                                           'p': [[bp.r1(x), bp.r1(y)] for x, y in piece]})
        for rec, parts, bbox in read_shapefile(os.path.join(T, base + '_areawater', base + '_areawater'), bbox_filter=box):
            if not parts:
                continue
            for p in group:
                b = p['_bbox']
                if bbox[2] < b[0] or bbox[0] > b[2] or bbox[3] < b[1] or bbox[1] > b[3]:
                    continue
                rings = []
                for part in parts:
                    ring = bp.clip_poly_square([proj(p, x, y) for x, y in part], RADIUS + 20)
                    if len(ring) >= 3:
                        rings.append([[bp.r1(x), bp.r1(y)] for x, y in bp.dp(ring + [ring[0]], 1.0)])
                if rings:
                    p['water'].append({'n': rec['FULLNAME'] or '', 'm': rec['MTFCC'], 'rings': rings})

    # 4. metrics (same definitions as build_places.py) and payload -----------------------------
    out = []
    for i, p in enumerate(ATLAS):
        bins, total = [0.0] * 18, 0.0
        for rd in p['roads']:
            if rd['c'] in ('trail', 'walkway', 'stairway', 'bikepath', 'bridlepath', 'parking', 'internal'):
                continue
            pts = rd['p']
            for k in range(len(pts) - 1):
                dx, dy = pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]
                L = math.hypot(dx, dy)
                if L:
                    bins[int(((math.degrees(math.atan2(dx, dy)) + 180) % 180) // 10) % 18] += L
                    total += L
        status = 'verified' if p['roads'] else 'pending'
        out.append({
            'serial': i + 1, 'collection': 'beyond' if p['county'] != '06037' else 'atlas',
            'slug': p['slug'], 'label': p['label'], 'type': p['kind'], 'area_label': p['label'],
            'reference_label': p['source']['record_name'] if p['source']['record_name'] != 'Los Angeles SHP' else 'Los Angeles State Historic Park (LMS record “Los Angeles SHP”)',
            'lat': p['lat'], 'lon': p['lon'],
            'jurisdiction': p['jurisdiction'], 'jurisdiction_kind': p['jurisdiction_kind'], 'county': p['county_name'],
            'source': p['source'], 'verification': {'county_geoid': p['county'], 'tiger_place': p['tiger_place'], 'status': status},
            'personal': {'meaning': p['meaning'], 'second': p['second'], 'association': p['association'],
                         'note': 'Association confirmed by Iris. Meaning is a design interpretation. Reference point is public and representative.'},
            'metrics': {'street_length_m': round(total), 'orientation_bins_10deg': [round(b) for b in bins], 'road_count': len(p['roads'])},
            'roads': p['roads'], 'water': p['water'],
        })
    payload = {'generated_by': 'scripts/build_atlas.py', 'radius_m': RADIUS, 'title': 'My LA — A Personal Atlas',
               'sources': {'places': bp.LMS, 'landmarks': 'https://www2.census.gov/geo/tiger/TIGER2026/POINTLM/tl_2026_06_pointlm.zip',
                           'roads': ['https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_06037_roads.zip', 'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_06059_roads.zip'],
                           'water': ['https://www2.census.gov/geo/tiger/TIGER2026/AREAWATER/tl_2026_06037_areawater.zip', 'https://www2.census.gov/geo/tiger/TIGER2026/AREAWATER/tl_2026_06059_areawater.zip']},
               'places': out}
    with open(os.path.join(OUT, 'atlas.json'), 'w') as f:
        json.dump(payload, f, separators=(',', ':'))
    with open(os.path.join(OUT, 'atlas-data.js'), 'w') as f:
        f.write('/* Generated by scripts/build_atlas.py — do not edit by hand. */\nwindow.LAF_ATLAS = ')
        json.dump(payload, f, separators=(',', ':'))
        f.write(';\n')
    for c in out:
        print('%d %-32s %-26s %-28s %-18s roads=%d water=%d km=%.1f %s' % (c['serial'], c['label'], c['jurisdiction'], c['reference_label'][:28], c['county'],
              c['metrics']['road_count'], len(c['water']), c['metrics']['street_length_m'] / 1000, c['verification']['status']))


if __name__ == '__main__':
    main()
