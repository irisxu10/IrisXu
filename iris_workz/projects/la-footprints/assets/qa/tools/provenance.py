"""Write data/provenance.json for both projects: sources, vintages, licences,
per-item verification and SHA-256 of every published file.
Run from iris_workz/projects:  python3 -I la-footprints/assets/qa/tools/provenance.py  (add --with-ff to also rewrite the paused Freeway Frequencies manifest)"""
import sys
import json, hashlib, os, glob

def files(root, pats):
    out = []
    for pat in pats:
        for p in sorted(glob.glob(os.path.join(root, pat))):
            if os.path.isfile(p):
                out.append({'path': os.path.relpath(p, root), 'sha256': hashlib.sha256(open(p, 'rb').read()).hexdigest(), 'bytes': os.path.getsize(p)})
    return out

AI = 'Code and documentation drafted with Claude Code (AI-assisted), directed and reviewed by the designer'
COMMON = ['interactive/*.js', 'interactive/*.css', 'interactive/*.html', '*.jpg', 'research/*', 'scripts/*', 'fonts/*']

lf = 'la-footprints/assets'
d = json.load(open(lf + '/data/places.json'))
json.dump({
    'project': 'LA Footprints', 'slug': lf, 'built': '2026-12-13',
    'generator': 'scripts/build_places.py, scripts/make-artwork.mjs, scripts/build_docs.py',
    'sources': [{'id': k, 'url': v} for k, v in d['sources'].items()],
    'source_vintages': {'tiger': 'TIGER/Line 2026', 'lms': 'LMS public POI; per-record date_updated in data/places.json'},
    'licences': {'tiger': 'US federal government work (public domain)', 'lms': 'LA County public GIS service, attributed', 'fonts': 'SIL OFL 1.1'},
    'window': d['window_note'],
    'places': [{'slug': p['slug'], 'label': p['label'], 'lms_layer': p['source']['layer'], 'lms_objectid': p['source']['objectid'],
                'record_name': p['source']['record_name'], 'jurisdiction': p['jurisdiction'],
                'address_street_within_150m': p['verification'].get('address_street_found_within_150m_tiger_roads')} for p in d['places']],
    'not_data': ['meanings, colours, reach, dates and notes are personal inputs', 'sample meanings are curated demonstrations, not visits',
                 'merchandise images are concepts, not products', 'no participant testing has been conducted'],
    'my_la_atlas': [{'serial': p['serial'], 'slug': p['slug'], 'label': p['label'], 'collection': p['collection'], 'county': p['county'],
                     'jurisdiction': p['jurisdiction'], 'reference': p['reference_label'], 'source': p['source'].get('dataset'),
                     'verification': p['verification']['status']} for p in json.load(open(lf + '/data/atlas.json'))['places']],
    'personal_layer_note': 'My LA associations are Iris Xiaomeng Xu’s own confirmed words; meanings are a design interpretation; reference points are public and representative, not visits or residences',
    'ai_assistance': AI,
    'files': files(lf, ['data/places.json', 'data/places-data.js', 'data/atlas.json', 'data/atlas-data.js', 'data/sources/*.json'] + COMMON + ['page/*', 'exports/*.svg', 'exports/*.png', 'exports/badges/*', 'exports/marks/*', 'exports/my-la/*', 'exports/applications/*', 'exports/compositions/*']),
}, open(lf + '/data/provenance.json', 'w'), indent=1, ensure_ascii=False)
print(lf, 'written')

# Freeway Frequencies is paused: its manifest is rewritten only when asked explicitly.
if '--with-ff' not in sys.argv:
    raise SystemExit(0)

ff = 'freeway-frequencies/assets'
r = json.load(open(ff + '/data/routes.json'))
routes = r['routes'] if isinstance(r['routes'], list) else list(r['routes'].values())
json.dump({
    'project': 'Freeway Frequencies', 'slug': ff, 'built': '2026-12-13',
    'generator': 'scripts/build_routes.py, scripts/make-artwork.mjs, scripts/build_docs.py',
    'sources': [{'id': k, 'url': v} for k, v in r['sources'].items()],
    'source_vintages': {'shn_postmiles': 'TSN extraction 10 October 2022 (per service description)', 'aadt': '2024 Traffic Volumes', 'tiger': 'TIGER/Line 2026'},
    'licences': {'caltrans': 'Caltrans open data, (c) State of California, Caltrans; attributed', 'tiger': 'public domain', 'fonts': 'SIL OFL 1.1'},
    'projection': r['projection'], 'resample_step_m': r['resample_step_m'],
    'routes': [{'route': x['route'], 'designations': x['designations'], 'length_mi': round(x['length_m'] / 1609.344, 2),
                'odometer_span_mi': x['odometer_span_mi'], 'gaps': x['gaps'], 'aadt_locations': len(x['aadt'].get('points', []))} for x in routes],
    'excluded_records_count': len(r['excluded_records']),
    'not_data': ['strand flow animation and tempo are artistic', 'no personal trip, speed or congestion data', 'civic perspective makes no historical claims'],
    'ai_assistance': AI,
    'files': files(ff, ['data/routes.json', 'data/routes-data.js'] + COMMON + ['exports/*.svg', 'exports/posters/*', 'exports/compositions/*']),
}, open(ff + '/data/provenance.json', 'w'), indent=1, ensure_ascii=False)

for p in (lf, ff):
    print(p, len(json.load(open(p + '/data/provenance.json'))['files']), 'files')
