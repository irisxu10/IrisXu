"""Build other-work/la-footprints.html from data/atlas.json.

Run from anywhere:  python3 -I scripts/build_page.py
Writes one file only: iris_workz/other-work/la-footprints.html.

The page is in six parts: hero, My LA, Your LA (the maker), From marks to objects,
Beyond the personal (proposed) and Project notes. All My LA wording comes from
data/atlas.json; nothing personal is invented here.
"""
import html
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)                                    # la-footprints/
OUT = os.path.normpath(os.path.join(ROOT, '..', '..', '..', 'other-work', 'la-footprints.html'))
A = '../assets/projects/la-footprints/'
e = html.escape

atlas = json.load(open(os.path.join(ROOT, 'data', 'atlas.json')))
P = {p['slug']: p for p in atlas['places']}

COL = {'belonging': 'coral', 'routine': 'cobalt blue', 'connection': 'pink', 'rest': 'sky blue', 'discovery': 'yellow', 'memory': 'lavender'}
GR = {'belonging': '#FF684C', 'routine': '#2548CB', 'connection': '#F47CB9', 'rest': '#B5DDF2', 'discovery': '#F6D65C', 'memory': '#D9CAEC'}
ASK = {'belonging': 'Where do you feel most like yourself?', 'routine': 'Where do you keep finding yourself?',
       'connection': 'Where do you feel connected to others?', 'rest': 'Where can you finally slow down?',
       'discovery': 'Where does your curiosity take you?', 'memory': 'What place would you carry with you?'}
REF = {
    'la-state-historic-park': 'the park’s published point',
    'arts-district': 'a farmers’ market listing on E 2nd St, used only to locate the district',
    'silver-lake': 'Silver Lake Reservoir',
    'west-hollywood': 'West Hollywood Library',
    'pasadena': 'Pasadena Public Library',
    'glendale': 'Glendale Public Library',
    'laguna-beach': 'Laguna Beach City Hall',
    'san-gabriel': 'San Gabriel Library',
    'koreatown': 'Seoul International Park',
}
def where(p):
    if p['type'] == 'Neighborhood':
        return 'Neighborhood · ' + p['jurisdiction']
    if p['type'] == 'City':
        return p['jurisdiction'] + ' · ' + p['county']
    return p['type'] + ' · ' + p['jurisdiction']


def label(m, s):
    return m.capitalize() + (' + ' + s.capitalize() if s else '')


def front_alt(p, focus=None):
    m, s = p['personal']['meaning'], p['personal']['second']
    a = f"{p['label']}: the real streets in a window one mile across, centred on the reference point, filled {COL[m]} for {m.capitalize()}"
    a += f", with a thin {COL[s]} outer ring for {s.capitalize()}." if s else '.'
    if focus:
        a += ' ' + focus
    if p.get('water'):
        a += ' Hatched shapes are mapped water.'
    return a + ' Short ticks around the edge show which way the streets run.'


def back_alt(p):
    m = p['personal']['meaning']
    return f"Back of the {p['label']} memory token: the question “{ASK[m]}” and my words, “{p['personal']['association']}”, with one thin ring for one written memory."


def stem(p):
    return f"la-footprints-my-la-{p['serial']:02d}-{p['slug']}"


def tok(p, side):
    return f"{A}exports/tokens/la-footprints-token-{p['serial']:02d}-{p['slug']}-{side}.svg"


LAYOUT = json.load(open(os.path.join(ROOT, 'page', 'layout.json')))
THEME = {t['key']: t for t in LAYOUT['atlas']['themes']}
EDITION = {'imprint': 'Imprint edition, the streets by type', 'field': 'Field edition, each 100 m square shaded by the length of street inside it'}


def pct(v, total):
    return f'{v / total * 100:.3f}%'


def place_vars(d, m, fd, fm):
    """CSS position of a mark: desktop (--x/--y/--w) and phone (--mx/--my/--mw), from its centre and box size."""
    (x, y, z), (mx, my, mz) = d, m
    return (f'--x:{pct(x - z / 2, fd[0])};--y:{pct(y - z / 2, fd[1])};--w:{pct(z, fd[0])};'
            f'--mx:{pct(mx - mz / 2, fm[0])};--my:{pct(my - mz / 2, fm[1])};--mw:{pct(mz, fm[0])}')


def token_alt(p):
    m, s = p['personal']['meaning'], p['personal']['second']
    a = f"Front of the {p['label']} memory token: the same footprint, filled {COL[m]}"
    return a + (f" with a thin {COL[s]} outer ring" if s else '') + ', on a white disc. No words on the front.'


# hero: five of my places as one horizontal frieze (positions in page/layout.json)
HL = LAYOUT['hero']


def hero_mark(i, h):
    p = P[h['slug']]
    return f'''          <li class="lafp-hm" style="{place_vars(h['d'], h['m'], HL['frame'], HL['mobileFrame'])}">
            <button type="button" class="lafp-hm-btn" aria-pressed="false" data-front="{e(front_alt(p, h['focus']))} Select to turn it over." data-back="{e(back_alt(p))} Select to turn it back." aria-label="{e(front_alt(p, h['focus']))} Select to turn it over.">
              <span class="lafp-turn">
                <img class="lafp-side-a" src="{A}exports/hero/la-footprints-hero-{i + 1}-{h['slug']}.svg" width="1000" height="1000" alt="">
                <img class="lafp-side-b" src="{tok(p, 'back')}" width="1000" height="1000" alt="">
              </span>
            </button>
          </li>'''


# My LA: one plate of nine footprints, and a reader for the one selected
AL = LAYOUT['atlas']
FD, FM = AL['frame'], AL['mobileFrame']


def plate_mark(a):
    p = P[a['slug']]
    t = THEME[a['theme']]
    m, s = p['personal']['meaning'], p['personal']['second']
    return f'''            <li class="lafp-pm" style="{place_vars(a['d'], a['m'], FD, FM)}">
              <button type="button" class="lafp-pm-btn" aria-pressed="false" aria-controls="lafp-read-{a['slug']}" data-place="{a['slug']}" data-theme="{a['theme']}" aria-label="{e(p['label'])}. {t['title']} {label(m, s)}.">
                <img src="{A}exports/atlas/la-footprints-atlas-{p['serial']:02d}-{a['slug']}.svg" width="1000" height="1000" alt="" loading="lazy">
              </button>
            </li>'''


def theme_names(key):
    return '  ·  '.join(f"{P[a['slug']]['serial']:02d} {P[a['slug']]['label']}" for a in AL['marks'] if a['theme'] == key)


def plate_theme(t):
    ty, tm = AL['type']['d'], AL['type']['m']
    # each block starts at the top of its number line, so its title sits on the layout's baseline
    top = lambda y, k: y - k['nGap'] - k['n'] * 0.8
    st = (f"--x:{pct(t['d'][0], FD[0])};--y:{pct(top(t['d'][1], ty), FD[1])};"
          f"--mx:{pct(t['m'][0], FM[0])};--my:{pct(top(t['m'][1], tm), FM[1])}")
    return f'''            <p class="lafp-pt" data-theme="{t['key']}" style="{st}"><span class="n">{t['n']}</span><span class="t">{t['title']}</span><span class="nm">{e(theme_names(t['key']))}</span></p>'''


def reader(a):
    p = P[a['slug']]
    t = THEME[a['theme']]
    m, s = p['personal']['meaning'], p['personal']['second']
    sw = f'<i style="--g:{GR[m]}"></i>' + (f'<i style="--g:{GR[s]}"></i>' if s else '')
    fid = 'lafp-tk-' + a['slug']
    km = p['metrics']['street_length_m'] / 1000
    region = 'Orange County, a regional extension beyond LA County' if a['theme'] == 'beyond' else p['county']
    return f'''          <article class="lafp-read" id="lafp-read-{a['slug']}" data-place="{a['slug']}" aria-labelledby="lafp-read-{a['slug']}-h">
            <p class="lafp-read-k"><span class="n">{t['n']}</span> {t['title']}</p>
            <h3 id="lafp-read-{a['slug']}-h">{e(p['label'])}</h3>
            <p class="lafp-read-m"><span class="lafp-sws" aria-hidden="true">{sw}</span>{label(m, s)}</p>
            <p class="lafp-read-says">{e(p['personal']['association'])}</p>
            <div class="lafp-turn lafp-turn--token" id="{fid}">
              <img class="lafp-side-a" src="{tok(p, 'back')}" width="1000" height="1000" alt="{e(back_alt(p))}" loading="lazy">
              <img class="lafp-side-b" src="{tok(p, 'front')}" width="1000" height="1000" alt="{e(token_alt(p))}" loading="lazy" aria-hidden="true">
            </div>
            <p class="lafp-read-act" hidden><button type="button" class="lafp-textbtn" aria-pressed="false" aria-controls="{fid}" data-turn="{fid}">Show the front</button><button type="button" class="lafp-textbtn" data-make="{a['slug']}">Make your own of this place</button></p>
            <details class="lafp-read-data">
              <summary>Where, and the data</summary>
              <p>{e(where(p))} · {e(region)}. Reference point: {e(REF[a['slug']])}. {km:.1f} km of streets inside the window. On the plate: {EDITION[a.get('edition', 'imprint')]}. <a href="{A}exports/my-la/{stem(p)}.svg">Badge SVG</a></p>
            </details>
            <p class="lafp-read-up"><a href="#lafp-plate">Back to all nine</a></p>
          </article>'''


def county(d, w, h, cls):
    return f'<svg class="lafp-county {cls}" viewBox="0 0 {w} {h}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="{d}"/></svg>'


hero_marks = '\n'.join(hero_mark(i, h) for i, h in enumerate(HL['marks']))
plate_marks = '\n'.join(plate_mark(a) for a in AL['marks'])
plate_themes = '\n'.join(plate_theme(t) for t in AL['themes'])
readers = '\n'.join(reader(a) for a in AL['marks'])
counties = county(AL['county']['d'], *FD, 'lafp-county--d') + county(AL['county']['m'], *FM, 'lafp-county--m')
SL = P['silver-lake']

page = f'''<!DOCTYPE html>
<html lang="en">

<head>
  <script src="../site-lock.js"></script>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>LA Footprints — Iris Xiaomeng Xu</title>
  <meta name="description" content="Souvenirs of the ordinary: a personal atlas of Los Angeles and a way to make your own, each place drawn from its real streets and kept with your own words.">
  <link rel="stylesheet" href="../style.css">
  <link rel="stylesheet" href="{A}page/page.css">
</head>

<body class="project-detail-page laf-page">
  <header></header>

  <main class="project-detail-main lafp">

    <a class="project-detail-back" href="../index.html#floating-archive">&larr; Back to Archive</a>

    <!-- 1 Hero: type over a frieze of five real footprints ----------------------------- -->
    <section class="lafp-hero" aria-labelledby="lafp-title">
      <div class="lafp-hero-in">
        <p class="lafp-hero-meta"><span>Iris Xiaomeng Xu</span><span>2026</span><span>A personal atlas of Los Angeles</span></p>
        <h1 class="lafp-title" id="lafp-title"><span>LA.</span> <span>Footprints.</span></h1>
        <p class="lafp-hero-sub"><span>Souvenirs of</span> <span>the ordinary.</span></p>
        <p class="lafp-hero-q">What would you miss if you left Los&nbsp;Angeles?</p>
        <ul class="lafp-hero-art" role="list" aria-label="Five of my places">
{hero_marks}
        </ul>
      </div>
      <p class="lafp-hero-note">Five of my places, drawn at different sizes for this composition, four with their inner 500&nbsp;m in a second colour. Every footprint is the same window, one mile across. <span class="lafp-js-only" hidden>Select one to turn it over.</span></p>
    </section>

    <!-- the signature object, early: a footprint becomes something you keep -------------- -->
    <section class="lafp-intro" aria-labelledby="lafp-intro-title">
      <figure class="lafp-intro-obj">
        <img src="{A}12-mockup-memory-tokens.jpg" width="2400" height="1500" alt="Concept render of memory tokens on a pale table, all the same size, 38 mm across on 2 mm board: a stack of four with Los Angeles State Historic Park on top; Silver Lake front and back side by side, the back reading Where does your curiosity take you? A neighborhood that inspires me artistically; a Laguna Beach front; and a Koreatown back reading A frequent dining destination.">
        <figcaption><span class="lafp-tag">Concept</span>Memory tokens, 38&nbsp;mm across. The real streets on the front; a question and the owner’s words on the back.</figcaption>
      </figure>
      <div class="lafp-intro-text">
        <h2 class="lafp-intro-title" id="lafp-intro-title">A map you can keep.</h2>
        <p class="lafp-intro-lede">We keep souvenirs of extraordinary journeys and overlook the ordinary places that slowly become part of us. LA Footprints turns those places into keepsakes. Each is drawn from the real streets in a window one mile across, coloured by why it matters, and kept as a two-sided memory token.</p>
      </div>
      <ol class="lafp-ideas" role="list">
        <li><b>Souvenirs of the ordinary.</b> Keepsakes for places that never make the postcard: a library, a park, a street you know by heart.</li>
        <li><b>The places we return to.</b> A footprint can hold more than one memory, added only when you choose to write one down.</li>
        <li><b>Personal geographies of belonging.</b> The map is shared and exact; the reason is yours. Many footprints of one place can sit side by side without any of them being wrong.</li>
      </ol>
    </section>

    <!-- 2 My LA: one plate, nine footprints, a reader for the one you choose --------------- -->
    <section class="lafp-atlas" id="my-la" aria-labelledby="lafp-atlas-title">
      <div class="lafp-atlas-head">
        <div class="lafp-sechead">
          <h2 class="lafp-h2" id="lafp-atlas-title">My LA.</h2>
          <p class="lafp-sub">Places that shape my everyday life.</p>
        </div>
        <p class="lafp-atlas-says-intro">My Los Angeles is made up of familiar places: the quiet spaces where I slow down, the creative energy of the Arts District and Silver Lake, the routines of school and everyday life in Pasadena and Glendale, and the meals that bring me back to San Gabriel and Koreatown. It even reaches beyond Los Angeles County, to my favorite stretch of coast in Laguna Beach.</p>
      </div>

      <div class="lafp-atlas-wrap">
        <div class="lafp-plate" id="lafp-plate">
          {counties}
          <ul class="lafp-plate-marks" role="list" aria-label="My LA, nine footprints grouped by theme">
{plate_marks}
          </ul>
          <div class="lafp-plate-themes" aria-hidden="true">
{plate_themes}
          </div>
        </div>
        <div class="lafp-reader" id="lafp-reader">
          <p class="lafp-reader-hint lafp-js-only" hidden>Select a footprint to read it.</p>
{readers}
        </div>
      </div>

      <p class="lafp-atlas-note">Nine places I would miss. The lines in italics are short English summaries of my own accounts; each colour is my design reading of them. A neighbourhood or a city has no single centre, so each window is centred on a public reference point (a park, a library, a city hall), never where I live and never a record of a visit. Sizes vary for the composition; every window is one mile across. Reference points from the LA County Location Management System, and for Laguna Beach from the US Census Bureau’s TIGER/Line 2026 landmarks; the Arts District point only locates the district. <a href="{A}10-my-la-sheet.jpg">The atlas as one sheet</a>.</p>
    </section>

    <!-- 3 Your LA (the maker) ----------------------------------------------------------- -->
    <section class="lafp-studio" id="lafp-studio" aria-labelledby="lafp-studio-title" tabindex="-1">
      <div class="lafp-sechead">
        <h2 class="lafp-h2" id="lafp-studio-title">Your LA.</h2>
        <p class="lafp-sub">What makes this city yours?</p>
      </div>
      <p class="lafp-studio-lede">Pick a place, answer one question, and keep it as a two-sided memory token: the true map on the front, your own words on the back. You can start from twelve public places or from any of mine, with the same reference point and the same window; the meaning and the words are always yours. Your collection starts empty, and nothing you write leaves this browser.</p>

      <div class="laf-main lafp-maker">
        <div class="lafp-stagecol">
          <div class="laf-badge" id="laf-badge" role="img" aria-label="Badge preview"></div>
          <fieldset class="lafp-view" id="lafp-view" hidden>
            <legend class="visually-hidden">Preview as</legend>
            <label><input type="radio" name="laf-view" value="badge" checked><span>Badge</span></label>
            <label><input type="radio" name="laf-view" value="token"><span>Memory token</span></label>
          </fieldset>
        </div>

        <div class="lafp-flow">
          <!-- 1 place -->
          <div class="lafp-q lafp-q--place">
            <p class="lafp-q-k" id="lafp-q-place">Place</p>
            <div class="lafp-picker" role="group" aria-labelledby="lafp-q-place" hidden>
              <button type="button" class="lafp-arrow" id="lafp-prev" aria-label="Previous place">&larr;</button>
              <p class="lafp-picker-now" aria-live="polite"><span class="nm" id="lafp-place-name">Echo Park</span><span class="jx" id="lafp-place-jx"></span></p>
              <button type="button" class="lafp-arrow" id="lafp-next" aria-label="Next place">&rarr;</button>
            </div>
            <details class="lafp-dir" id="lafp-dir">
              <summary>All places and the map</summary>
              <div class="lafp-dir-body">
                <label class="lafp-filter"><span class="visually-hidden">Filter places by name or city</span><input type="search" id="lafp-filter" placeholder="Filter by name or city" autocomplete="off" hidden></label>
                <fieldset class="laf-place-list">
                  <legend class="visually-hidden">Places: twelve starting places and my nine</legend>
                  <div id="laf-place-options"></div>
                </fieldset>
                <div class="laf-map" id="laf-map" aria-hidden="true"></div>
                <p class="laf-fine">Twelve public libraries and parks from their published county records (round pins), and the reference points of my eight LA County places (square pins). A starting set, not anyone’s visit history.</p>
              </div>
            </details>
          </div>

          <!-- 2 meaning -->
          <fieldset class="lafp-q lafp-q--meaning">
            <legend class="lafp-q-k">Why it matters</legend>
            <div class="laf-meanings" id="laf-meanings"></div>
            <p class="lafp-ask" id="lafp-ask" aria-live="polite"></p>
            <div class="lafp-second">
              <label for="laf-second">A second meaning <span class="laf-opt">(optional, a thin outer ring)</span></label>
              <select id="laf-second"></select>
            </div>
          </fieldset>

          <!-- 3 words -->
          <div class="lafp-q lafp-words">
            <label class="lafp-q-k" for="laf-memory">In your words <span class="laf-opt">(optional, private)</span></label>
            <textarea id="laf-memory" rows="3" maxlength="140" autocomplete="off" spellcheck="true" placeholder="What would you miss about it?"></textarea>
            <p class="laf-fine" id="laf-memory-help" aria-live="polite">For the back of your memory token. Up to 140 characters, kept only in this browser, never sent anywhere.</p>
          </div>

          <!-- 4 refine -->
          <details class="lafp-q lafp-refine">
            <summary><span class="lafp-q-k">Refine</span><span class="lafp-refine-what">Focus, edition, date, a line on the front, the data</span></summary>
            <div class="lafp-refine-body">
              <fieldset class="laf-field">
                <legend>Focus</legend>
                <div class="laf-reach" id="laf-reach"></div>
                <p class="laf-fine">A straight-line radius from the point that sets the emphasis. It never changes what is sampled: the window is always one mile across, and the ring always reads all of it.</p>
              </fieldset>
              <fieldset class="laf-field">
                <legend>Edition</legend>
                <div class="laf-reach" id="laf-editions"></div>
                <p class="laf-fine">Imprint draws the streets by type. Field shades each 100 m square by the length of driveable street inside it, on one fixed scale for every place: up to 100 m, 200 m, 300 m, and more.</p>
              </fieldset>
              <div class="laf-field">
                <label for="laf-month">When <span class="laf-opt">(optional)</span></label>
                <div class="laf-when">
                  <select id="laf-month"></select>
                  <select id="laf-year" aria-label="Year"></select>
                </div>
              </div>
              <div class="laf-field">
                <label for="laf-note">A line on the front <span class="laf-opt">(optional)</span></label>
                <input id="laf-note" type="text" maxlength="36" autocomplete="off" spellcheck="true" placeholder="e.g. where I learned to skate">
                <p class="laf-fine" id="laf-note-help" aria-live="polite">Up to 36 characters. Stays on this device.</p>
              </div>
              <div class="laf-field">
                <p class="laf-label">The data</p>
                <p class="laf-reading" id="laf-reading" aria-live="polite"></p>
                <p class="laf-fine">Streets and water: US Census Bureau TIGER/Line 2026. Points: LA County Location Management System; Laguna Beach from TIGER/Line landmarks. Window one mile across, north up, one scale for every place.</p>
              </div>
            </div>
          </details>

          <!-- 5 keep -->
          <div class="lafp-q lafp-keep">
            <button type="button" class="lafp-btn lafp-btn--ink" id="laf-collect">Collect this footprint</button>
            <p class="lafp-keep-more">Or download: <button type="button" class="lafp-textbtn" id="laf-svg">badge SVG</button> <button type="button" class="lafp-textbtn" id="laf-png">badge PNG</button> <button type="button" class="lafp-textbtn" id="laf-token">memory token SVG</button></p>
            <p class="laf-status" id="laf-status" role="status" aria-live="polite"></p>
          </div>
        </div>
      </div>

      <div class="laf-collection">
        <div class="laf-collection-head">
          <h3 class="lafp-h3">Your collection <span id="laf-count" class="laf-count"></span></h3>
          <button type="button" class="lafp-textbtn" id="laf-sheet" disabled>Download collection sheet</button>
        </div>
        <p class="laf-fine">Saved only in this browser. Nothing is uploaded or shared. Returning to a place? Write another memory on its footprint; each one adds a thin ring to the back of the token. The rings count notes you wrote, not visits and not feelings.</p>
        <ul class="laf-grid" id="laf-grid"></ul>
        <p class="laf-empty" id="laf-empty">Empty for now. Collect a footprint above, or start from one of my places with “Make your own of this place”.</p>
      </div>
      <noscript><p class="lafp-noscript">The footprint maker needs JavaScript. The images on this page show the same footprints.</p></noscript>
    </section>

    <!-- 4 From marks to objects ------------------------------------------------------ -->
    <section class="lafp-objects" id="lafp-objects" aria-labelledby="lafp-objects-title">
      <div class="lafp-sechead">
        <h2 class="lafp-h2" id="lafp-objects-title">From marks to objects.</h2>
        <p class="lafp-sub">A footprint is meant to be kept.</p>
      </div>
      <p class="lafp-objects-lede">The memory token is the signature object: a small disc, printed on both sides, with the place as it is on the front and one of the six questions and the owner’s own words on the back. A thin ring is added for each memory they choose to write. From there the same footprint can become a sticker, a page in a notebook or something to carry. Everything in this section is a concept, rendered from the project’s own artwork: not photographed, not manufactured, not for sale.</p>

      <div class="lafp-flat">
        <figure><img src="{tok(SL, 'front')}" width="1000" height="1000" alt="Memory token front, flat artwork: the Silver Lake footprint in yellow, with the reservoir hatched, inside a white rim of direction ticks. No words on the front." loading="lazy"><figcaption>Front · Silver Lake</figcaption></figure>
        <figure><img src="{tok(SL, 'back')}" width="1000" height="1000" alt="{e(back_alt(SL))}" loading="lazy"><figcaption>Back · in my words</figcaption></figure>
        <figure><img src="{A}exports/tokens/la-footprints-token-blank-back.svg" width="1000" height="1000" alt="A blank memory token back: the question What place would you carry with you?, a dotted circle marked Your words, the line Nothing written yet, and no place name." loading="lazy"><figcaption>Back · blank, for someone else</figcaption></figure>
      </div>
      <p class="lafp-mono lafp-flat-note">Print files for each of my nine tokens, front and back, as vector SVG with outlined type and as transparent PNG. Example: <a href="{tok(SL, 'front')}">front SVG</a> · <a href="{tok(SL, 'back')}">back SVG</a>.</p>

      <div class="lafp-objgrid">
        <figure>
          <img src="{A}13-mockup-sticker-pack.jpg" width="2400" height="1500" alt="Concept render: a kiss-cut sticker sheet titled My LA with nine footprints on disc, tile and arch carriers, one sticker peeled away, half inside a clear sleeve with a label reading LA. Footprints, My LA, nine stickers; beside it a single Pasadena sticker, 70 mm across." loading="lazy">
          <figcaption><span class="lafp-tag">Concept</span>Sticker pack. Nine footprints, three die-cut carriers that never crop the window.</figcaption>
        </figure>
        <figure>
          <img src="{A}14-mockup-passport.jpg" width="2400" height="1500" alt="Concept render: a cobalt A6 booklet cover reading LA. Footprints., My LA, personal edition; and an open spread with the Los Angeles State Historic Park footprint and my words, Familiar surroundings, rest, and everyday life, beside a page of collected footprints for Pasadena, Glendale and Laguna Beach and one empty dotted circle marked Next." loading="lazy">
          <figcaption><span class="lafp-tag">Concept</span>A personal passport. My own notebook for the places I return to, not an official document.</figcaption>
        </figure>
        <figure class="lafp-objgrid-wide">
          <img src="{A}08-app-civic-merchandise.jpg" width="2400" height="1370" alt="Concept render: an enamel pin of the Arts District footprint; a lime postcard reading Greetings from Laguna Beach, Beyond LA, with its back showing data credits; a natural tote with the Silver Lake footprint; and six cards showing Koreatown in the six meaning colours, each with its question." loading="lazy">
          <figcaption><span class="lafp-tag">Concept</span>Objects anyone could personalise: a pin, a postcard, a tote and six question cards. Each carries its data credits.</figcaption>
        </figure>
      </div>
    </section>

    <!-- 5 Beyond the personal (proposed) ------------------------------------------------ -->
    <section class="lafp-collective" id="lafp-collective" aria-labelledby="lafp-collective-title">
      <div class="lafp-sechead">
        <h2 class="lafp-h2" id="lafp-collective-title">Beyond the personal.</h2>
        <p class="lafp-sub">From personal memories to collective belonging.</p>
      </div>
      <p class="lafp-collective-lede">A proposal, not something that has run. No sessions have taken place and no responses have been collected.</p>
      <figure class="lafp-feature">
        <img src="{A}09-app-collective-wall.jpg" width="2400" height="1370" alt="Proposed scenario diagram: a pale county map with twelve numbered pins and dotted rings, and eight example footprints from My LA, each joined by a short line to its true position, beside four steps: Choose, Print, Place, Read." loading="lazy">
        <figcaption><span class="lafp-tag">Proposed</span>A wall of many LAs. My eight LA County footprints shown as examples; the empty rings are room for other people.</figcaption>
      </figure>
      <div class="lafp-collective-grid">
        <div>
          <h3 class="lafp-h3">How it could work</h3>
          <p>A visitor chooses a place and answers one question on a local screen. The token prints in two parts. They pin the front, which carries only the map and its colour, beside its place on a county map. The back, with their words, goes home with them. Nothing is stored or sent, and no words are displayed: over time, the wall would show only which reasons gather where.</p>
        </div>
        <div>
          <h3 class="lafp-h3">Questions to test</h3>
          <ul role="list">
            <li>Does a mark feel true to the place for people who know it?</li>
            <li>Do the six questions cover why places matter, or is something missing?</li>
            <li>Does writing a memory change how people see a place they thought was ordinary?</li>
            <li>Is a window one mile across right in both dense and sparse areas?</li>
            <li>Can people read the ring and the focus without help?</li>
          </ul>
        </div>
        <div>
          <h3 class="lafp-h3">Safeguards</h3>
          <p>Colour describes a reason, never a neighbourhood. No place is ranked or scored, and there are no counts or rewards for visiting more places. Memory rings count notes a person chose to write, never visits; there is no location tracking. A mark shows one person’s connection to a place and never claims to speak for a community.</p>
        </div>
        <div>
          <h3 class="lafp-h3">Already in the maker</h3>
          <p>Each collected footprint asks one optional question: <i>Does this mark feel like your experience of this place?</i> The answer stays in the visitor’s browser. It is a prompt for reflection, not a survey.</p>
        </div>
      </div>
    </section>

    <!-- 6 Project notes -------------------------------------------------------------- -->
    <section class="lafp-notes" id="lafp-notes" aria-labelledby="lafp-notes-title">
      <div class="lafp-sechead">
        <h2 class="lafp-h2" id="lafp-notes-title">Project notes.</h2>
        <p class="lafp-sub">From geography to graphic, the same for every place.</p>
      </div>
      <div class="lafp-method-inner">
        <figure class="lafp-stage-wrap">
          <div class="lafp-stage" id="lafp-stage" role="img" aria-label="Method diagram">
            <img src="{A}02-generation-system.jpg" width="2400" height="1100" alt="Diagram in five steps using Echo Park: a point with a window one mile across, the real streets inside it, a ring of ticks for street directions, a sky-blue disc with a focus circle labelled Rest, and the finished footprint." loading="lazy">
          </div>
          <figcaption class="lafp-mono" id="lafp-stage-cap">Worked example: Echo Park, City of Los Angeles.</figcaption>
        </figure>
        <div class="lafp-method-text">
          <div class="lafp-steps" role="tablist" aria-label="Method steps" id="lafp-steps" hidden>
            <button type="button" role="tab" data-step="1">Place</button>
            <button type="button" role="tab" data-step="2">Streets</button>
            <button type="button" role="tab" data-step="3">Orientation</button>
            <button type="button" role="tab" data-step="4">You</button>
            <button type="button" role="tab" data-step="5">Field</button>
          </div>
          <ol class="lafp-step-notes" id="lafp-step-notes">
            <li data-step="1"><span class="lafp-tag">Fact</span><b>Place.</b> A published public point. For a large park such as Lake Balboa, that is the published park point, not an entrance. For a neighbourhood, it is a public locator inside it, not a centre.</li>
            <li data-step="2"><span class="lafp-tag">Fact</span><b>Streets.</b> Roads, paths and water from the US Census Bureau’s TIGER/Line 2026, clipped to a window one mile across: 805 m from centre to edge. Main roads are drawn heavier than local streets; paths are dashed; water is hatched.</li>
            <li data-step="3"><span class="lafp-tag">Computed</span><b>Orientation.</b> The ring shows which directions the driveable streets run, weighted by length, in 10° steps. Paths are drawn but not counted.</li>
            <li data-step="4"><span class="lafp-tag">Personal</span><b>You.</b> A meaning, chosen by answering its question, sets the colour; an optional second meaning adds a thin outer ring; a focus (250 m radius, 500 m radius or the full window) sets the emphasis, never the sample. Colour describes your reason, never the place or the people who live there.</li>
            <li data-step="5"><span class="lafp-tag">Computed</span><b>Field edition.</b> Driveable street length in each 100 m square, on one shared scale, drawn as a grid of cells under the same streets. The same inputs always give the same mark.</li>
          </ol>
        </div>
      </div>
      <ul class="lafp-facts" role="list">
        <li><b>Window</b> One mile across, 805 m from centre to edge, north up, one scale for every place. Display size on this page varies; the window never does.</li>
        <li><b>Starting places</b> 7 in the City of Los Angeles; 4 in other cities (Pasadena, San Gabriel, Santa Monica, Long Beach); 1 in unincorporated LA County.</li>
        <li><b>My LA</b> 8 places in Los Angeles County and Laguna Beach as an Orange County regional extension, each checked against the Census Bureau’s city and county boundaries.</li>
        <li><b>Streets</b> TIGER/Line 2026, released 14 October 2026, with boundaries as of 1 January 2026. Coordinates as published.</li>
      </ul>

      <details class="lafp-more" id="lafp-twelve">
        <summary><span class="lafp-more-t">The twelve starting places</span><span class="lafp-more-d">Public libraries and parks with sample meanings</span></summary>
        <div class="lafp-more-body">
          <p class="lafp-system-lede">Shown with sample meanings that demonstrate the range of the system; they are not anyone’s visit history. The carrier can change; the window inside never does, so a strict grid, a hillside tangle and a coastline compare honestly. Choose one to start your own footprint from it.</p>
          <div class="lafp-toolbar" id="lafp-toolbar" hidden>
            <fieldset class="lafp-seg">
              <legend>Carrier</legend>
              <label><input type="radio" name="lafp-carrier" value="mixed" checked><span>Mixed</span></label>
              <label><input type="radio" name="lafp-carrier" value="disc"><span>Disc</span></label>
              <label><input type="radio" name="lafp-carrier" value="tile"><span>Tile</span></label>
              <label><input type="radio" name="lafp-carrier" value="arch"><span>Arch</span></label>
            </fieldset>
            <fieldset class="lafp-seg">
              <legend>Edition</legend>
              <label><input type="radio" name="lafp-edition" value="imprint" checked><span>Imprint</span></label>
              <label><input type="radio" name="lafp-edition" value="field"><span>Field</span></label>
            </fieldset>
          </div>
          <ul class="lafp-stickers" id="lafp-stickers" role="list" aria-label="Twelve starting places with sample meanings">
            <li class="lafp-static"><img src="{A}05-collection-sheet.jpg" width="1200" height="1697" alt="Collection sheet of twelve footprints in a three-column grid, each labelled with the place and a sample meaning." loading="lazy"></li>
          </ul>
        </div>
      </details>

      <details class="lafp-more" id="lafp-data">
        <summary><span class="lafp-more-t">Data, licences and wording</span><span class="lafp-more-d">Sources, terms and what is fact or interpretation</span></summary>
        <div class="lafp-more-body lafp-prose">
          <p><b>Streets, water and boundaries.</b> US Census Bureau, TIGER/Line Shapefiles 2026, for Los Angeles County and Orange County: roads, area water, place and county boundaries, and point landmarks (the source of the Laguna Beach point). A work of the US federal government, in the public domain.</p>
          <p><b>Reference points.</b> Los Angeles County Location Management System public points of interest, used under the County of Los Angeles Enterprise GIS Terms of Use, which permit copying, publishing and adapting the data for commercial or personal use. The data are provided as is. Some records originate with other agencies, such as California State Parks; only names and coordinates are used. This project is independent and is not affiliated with or endorsed by the County or City of Los Angeles, Orange County or the City of Laguna Beach.</p>
          <p><b>Type.</b> Space Grotesk, Instrument Serif and IBM Plex Mono, under the SIL Open Font License; outlined in the artwork.</p>
          <p><b>Fact, computation and interpretation.</b> The window, the streets and the water are fact. The orientation ring and the Field cells are computed from them. The focus radius is a choice of emphasis. The meanings are interpretation: mine for My LA, the visitor’s in the maker, and samples for the twelve starting places. My reasons are short English summaries of my own accounts, not transcripts.</p>
          <p><b>The Arts District.</b> The district has no official boundary that can be queried. Its point is a farmers’ market listing on E 2nd St, east of Alameda Street, south of 1st Street and west of the river: inside the area commonly described as the Arts District. It locates the district; it is not a place I am describing.</p>
          <p>Full citations, access dates and the terms: <a href="{A}research/method-and-sources.html">Method, sources and research notes</a>.</p>
        </div>
      </details>

      <dl class="project-meta lafp-meta">
        <div><dt>Role</dt><dd>Design research, visual identity, interaction design, creative coding</dd></div>
        <div><dt>Context</dt><dd>Independent design exploration</dd></div>
        <div><dt>Tools</dt><dd>HTML, CSS, JavaScript, SVG, Python; built with AI-assisted coding (Claude Code)</dd></div>
        <div><dt>Data</dt><dd>US Census TIGER/Line 2026, LA County Location Management System</dd></div>
      </dl>
    </section>

    <p class="project-detail-ending project-detail-ending--links">
      <a href="{A}interactive/index.html">Open the full-screen tool</a>
      <a href="../index.html#floating-archive">&larr; Back to the Floating Archive</a>
    </p>

  </main>

  <footer class="site-footer" data-site-footer></footer>

  <script src="../nav-data.js"></script>
  <script src="../footer.js"></script>
  <script src="../header.js"></script>
  <script src="{A}interactive/glyphs.js"></script>
  <script src="{A}data/places-data.js"></script>
  <script src="{A}data/atlas-data.js"></script>
  <script src="{A}interactive/badge.js"></script>
  <script src="{A}interactive/app.js"></script>
  <script src="{A}page/page.js"></script>
</body>

</html>
'''

with open(OUT, 'w', encoding='utf-8') as f:
    f.write(page)
print('wrote', OUT, len(page), 'bytes')
