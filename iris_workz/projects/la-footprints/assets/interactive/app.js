/* LA Footprints — interactive app. Vanilla JS, no network, no tracking.
 * Collection lives in localStorage under a versioned, project-specific key. */
(function () {
  'use strict';

  var DATA = window.LAF_DATA, B = window.LAFBadge;
  var STORE_KEY = 'laFootprints.collection.v1';
  var MAX_ITEMS = 60;
  var MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var FEEL = [{ id: 'yes', label: 'Yes' }, { id: 'somewhat', label: 'Somewhat' }, { id: 'no', label: 'Not really' }];

  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $('laf-status');

  if (!DATA || !B || !window.LAF_GLYPHS) {
    document.querySelector('.laf-main').innerHTML = '<p class="laf-noscript">The place data could not be loaded. Please reload the page.</p>';
    return;
  }

  // Twelve starting places, then Iris's nine My LA places (same engine, same verified public reference points).
  // Only the geography is shared: her meanings and words are never copied into a visitor's footprint.
  var ATLAS = window.LAF_ATLAS && Array.isArray(window.LAF_ATLAS.places) ? window.LAF_ATLAS.places : [];
  var places = DATA.places.concat(ATLAS);
  var bySlug = {};
  places.forEach(function (p) { bySlug[p.slug] = p; });

  var state = { slug: places[0].slug, meaning: 'belonging', second: '', reach: 'walk', edition: 'imprint', month: '', year: '', note: '', memory: '', view: 'badge' };
  var MEM_MAX = 140, MEM_LAYERS = 12; // a memory is the visitor's own words, kept only in this browser

  // ------------------------------------------------------------ helpers
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function dateLabel(o) { return o.month && o.year ? o.month + ' ' + o.year : (o.year || ''); }
  function say(msg) { statusEl.textContent = ''; window.setTimeout(function () { statusEl.textContent = msg; }, 30); }
  // The note is kept as typed (only control characters and repeated spaces are
  // normalised). Characters outside the badge typeface are drawn in the
  // device's own font instead, and the visitor is told so.
  function cleanNote(s) {
    s = String(s || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ');
    return Array.from(s).slice(0, 36).join('');
  }
  function cleanMemory(s) {
    s = String(s || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, MEM_MAX).join('');
  }
  function noteHelp(note) {
    var miss = B.unsupported('italic', '“' + note + '”');
    var left = 36 - Array.from(note).length;
    return (miss.length ? 'Not in the badge typeface: ' + miss.join(' ') + ' — your note is kept and uses this device’s font in the badge and exports. ' : '') + left + ' characters left. Stays on this device.';
  }
  function fileBase(p, o) { return 'la-footprints-' + pad(p.serial) + '-' + p.slug + '-' + o.meaning + (secondOf(o) ? '-' + secondOf(o) : ''); }
  // An optional second meaning adds a thin outer halo; it never changes the geography.
  function secondOf(o) { return o.second && o.second !== o.meaning && B.MEANINGS.some(function (m) { return m.id === o.second; }) ? o.second : ''; }
  function opts(o, uid) { var pl = bySlug[o.slug]; return { meaning: o.meaning, second: secondOf(o), reach: o.reach, edition: o.edition || 'imprint', date: dateLabel(o), note: o.note, uid: uid, sample: !(pl && pl.collection) }; }
  function tokenOpts(o, uid) { var t = opts(o, uid); t.memories = o.memories || (o.memory ? [o.memory] : []); return t; }
  function tokenPair(p, o, uid) {
    var t = tokenOpts(o, uid);
    return '<div class="laf-token"><figure>' + B.token(p, t, 'front').replace(/ width="\d+" height="\d+"/, '') + '<figcaption>Front</figcaption></figure><figure>' + B.token(p, t, 'back').replace(/ width="\d+" height="\d+"/, '') + '<figcaption>Back</figcaption></figure></div>';
  }
  function meaningLabel(o) { var b = secondOf(o); return B.meaning(o.meaning).label + (b ? ' + ' + B.meaning(b).label : ''); }

  // ------------------------------------------------------------ locator map
  function buildMap() {
    var ring = DATA.county_outline_lonlat[0];
    var k = Math.cos(34.1 * Math.PI / 180);
    var xs = ring.map(function (p) { return p[0] * k; }), ys = ring.map(function (p) { return -p[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var W = 600, sc = W / (x1 - x0), H = Math.round((y1 - y0) * sc);
    function P(lon, lat) { return [(lon * k - x0) * sc, (-lat - y0) * sc]; }
    var d = DATA.county_outline_lonlat.map(function (r) { return r.map(function (p, i) { var q = P(p[0], p[1]); return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('') + 'Z'; }).join('');
    var mile = 1609.344 / 111320 * sc * k / k; // one mile in px (approx. at this scale), for the scale bar
    var svg = '<svg viewBox="-12 -12 ' + (W + 24) + ' ' + (H + 24) + '" xmlns="http://www.w3.org/2000/svg">';
    svg += '<path d="' + d + '" fill="#DCE6DE" stroke="#222222" stroke-width="1.2"/>';
    places.forEach(function (p) {
      if (p.collection === 'beyond') return; // Laguna Beach is in Orange County, outside this county map
      var q = P(p.lon, p.lat), my = !!p.collection;
      svg += '<g class="pt" data-slug="' + p.slug + '" transform="translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')"><title>' + esc(p.label) + '</title>' +
        (my ? '<rect x="-10" y="-10" width="20" height="20" transform="rotate(45)" fill="#FDFDFA" stroke="#222222" stroke-width="1.4"/>' : '<circle r="12" fill="#FDFDFA" stroke="#222222" stroke-width="1.4"/>') +
        '<text y="4" text-anchor="middle" font-family="IBM Plex Mono, ui-monospace, monospace" font-size="11" fill="#222222">' + (my ? 'M' : '') + p.serial + '</text></g>';
    });
    // 10-mile scale bar
    var ten = 10 * mile;
    svg += '<g transform="translate(8 ' + (H - 6) + ')" font-family="LAF Mono, monospace" font-size="10" fill="#1E1C18"><path d="M0 0H' + ten.toFixed(1) + 'M0 -4V4M' + ten.toFixed(1) + ' -4V4" stroke="#1E1C18" stroke-width="1"/><text x="0" y="-9">10 MI</text></g>';
    svg += '<text x="' + W + '" y="10" text-anchor="end" font-family="LAF Mono, monospace" font-size="10" fill="rgba(30,28,24,0.7)">LOS ANGELES COUNTY · MAINLAND</text>';
    svg += '</svg>';
    $('laf-map').innerHTML = svg;
    $('laf-map').addEventListener('click', function (e) {
      var g = e.target.closest('.pt');
      if (!g) return;
      selectPlace(g.getAttribute('data-slug'), true);
    });
  }
  function paintMap() {
    var nodes = document.querySelectorAll('#laf-map .pt');
    for (var i = 0; i < nodes.length; i++) {
      var on = nodes[i].getAttribute('data-slug') === state.slug;
      var c = nodes[i].querySelector('circle, rect'), t = nodes[i].querySelector('text');
      c.setAttribute('fill', on ? '#222222' : '#FDFDFA');
      if (c.tagName === 'circle') c.setAttribute('r', on ? 16 : 12);
      t.setAttribute('fill', on ? '#FDFDFA' : '#222222');
      if (on) nodes[i].parentNode.appendChild(nodes[i]);
    }
  }

  // ------------------------------------------------------------ controls
  function buildControls() {
    var group = function (p, i) { var prev = places[i - 1]; return i === 0 ? '<p class="laf-group">Twelve starting places</p>' : (p.collection && !(prev && prev.collection)) ? '<p class="laf-group">My LA: Iris’s places (your own meaning and words)</p>' : ''; };
    $('laf-place-options').innerHTML = places.map(function (p, i) {
      return group(p, i) + '<label class="laf-place"><input type="radio" name="laf-place" value="' + p.slug + '"' + (p.slug === state.slug ? ' checked' : '') + '>' +
        '<span class="no">' + (p.collection ? 'M' + p.serial : pad(p.serial)) + '</span><span class="nm">' + esc(p.label) + '</span>' +
        '<span class="jx">' + esc(p.jurisdiction) + ' · ' + (p.collection === 'beyond' ? 'Orange County · Beyond LA' : esc(p.type.toLowerCase())) + '</span></label>';
    }).join('');
    $('laf-meanings').innerHTML = B.MEANINGS.map(function (m) {
      return '<label class="laf-chip"><input type="radio" name="laf-meaning" value="' + m.id + '"' + (m.id === state.meaning ? ' checked' : '') + '>' +
        '<span class="sw" style="background:' + m.ground + '"></span><span class="lb">' + m.label + '</span><span class="nt">' + esc(m.note) + '</span><span class="ck" aria-hidden="true">Selected</span></label>';
    }).join('');
    $('laf-reach').innerHTML = B.REACH.map(function (r) {
      var nt = r.id === 'mile' ? 'the whole circle' : 'straight-line distance';
      return '<label class="laf-seg"><input type="radio" name="laf-reach" value="' + r.id + '"' + (r.id === state.reach ? ' checked' : '') + '>' +
        '<span class="lb">' + (r.id === 'mile' ? 'Full window' : r.label) + '</span><span class="nt">' + nt + '</span></label>';
    }).join('');
    $('laf-editions').innerHTML = B.EDITIONS.map(function (ed) {
      return '<label class="laf-seg"><input type="radio" name="laf-edition" value="' + ed.id + '"' + (ed.id === state.edition ? ' checked' : '') + '>' +
        '<span class="lb">' + ed.label + '</span><span class="nt">' + ed.note + '</span></label>';
    }).join('');
    if ($('laf-second')) $('laf-second').innerHTML = '<option value="">None</option>' + B.MEANINGS.map(function (m) { return '<option value="' + m.id + '">' + m.label + '</option>'; }).join('');
    $('laf-month').innerHTML = '<option value="">Month</option>' + MONTHS.map(function (m) { return '<option>' + m + '</option>'; }).join('');
    var y = '<option value="">Year</option>';
    for (var yr = 2026; yr >= 1940; yr--) y += '<option>' + yr + '</option>';
    $('laf-year').innerHTML = y;

    document.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'laf-place') selectPlace(t.value, false);
      else if (t.name === 'laf-meaning') { state.meaning = t.value; render(); }
      else if (t.name === 'laf-reach') { state.reach = t.value; render(); }
      else if (t.name === 'laf-edition') { state.edition = t.value; render(); }
      else if (t.id === 'laf-second') { state.second = t.value; render(); }
      else if (t.name === 'laf-view') { state.view = t.value === 'token' ? 'token' : 'badge'; render(); }
      else if (t.id === 'laf-month') { state.month = t.value; render(); }
      else if (t.id === 'laf-year') { state.year = t.value; render(); }
    });
    var raf = 0;
    $('laf-note').addEventListener('input', function (e) {
      var clean = cleanNote(e.target.value);
      $('laf-note-help').textContent = noteHelp(clean);
      state.note = clean;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(render);
    });
    if ($('laf-memory')) $('laf-memory').addEventListener('input', function (e) {
      state.memory = cleanMemory(e.target.value);
      if ($('laf-memory-help')) $('laf-memory-help').textContent = (MEM_MAX - Array.from(state.memory).length) + ' characters left. Private: kept only in this browser, never sent anywhere.';
      if (state.view === 'token') { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
    });
    if ($('laf-token')) $('laf-token').addEventListener('click', function () { downloadToken(bySlug[state.slug], state); });
    $('laf-collect').addEventListener('click', collect);
    $('laf-svg').addEventListener('click', function () { downloadSVG(bySlug[state.slug], state); });
    $('laf-png').addEventListener('click', function () { downloadPNG(bySlug[state.slug], state); });
    $('laf-sheet').addEventListener('click', downloadSheet);
  }

  function selectPlace(slug, fromMap) {
    if (!bySlug[slug]) return;
    state.slug = slug;
    var r = document.querySelector('input[name="laf-place"][value="' + slug + '"]');
    if (r) { r.checked = true; if (fromMap) r.focus({ preventScroll: true }); }
    render();
  }

  // ------------------------------------------------------------ reading of the geography
  function dirName(bin) {
    var a = bin * 10 + 5; // axial bearing 0..180, centre of the bin
    if (a < 10 || a > 170) return 'north–south';
    if (a > 80 && a < 100) return 'east–west';
    return (a < 90 ? 'N ' + Math.round(a) + '° E' : 'N ' + Math.round(180 - a) + '° W') + ' axis';
  }
  // Plain description of measured facts only (no quality scores).
  function reading(p) {
    var m = p.metrics, bins = m.orientation_bins_10deg.slice();
    var top = bins.map(function (v, i) { return [v, i]; }).sort(function (a, b) { return b[0] - a[0]; });
    var km = (m.street_length_m / 1000).toFixed(1);
    var water = p.water.length ? ' Hatching marks mapped water.' : '';
    return p.label + ' — ' + p.jurisdiction + (p.county && p.county !== 'Los Angeles County' ? ', ' + p.county : '') + '. Inside this circle one mile across (805 m from centre to edge): ' + km + ' km of driveable streets (paths are drawn dashed but not counted). ' +
      'The longest ticks on the ring show the most common street direction here, a ' + dirName(top[0][1]) + '.' + water;
  }

  // ------------------------------------------------------------ render
  function render() {
    var p = bySlug[state.slug];
    $('laf-badge').innerHTML = state.view === 'token' ? tokenPair(p, state, 'live') : B.badge(p, opts(state, 'live'));
    $('laf-badge').classList.toggle('is-token', state.view === 'token');
    $('laf-badge').setAttribute('aria-label', 'Badge preview: ' + p.label + ', ' + meaningLabel(state) + ', ' + B.reach(state.reach).label + ', ' + B.edition(state.edition).label + ' edition' + (dateLabel(state) ? ', ' + dateLabel(state) : '') + (state.note ? ', note: ' + state.note : ''));
    $('laf-reading').textContent = reading(p);
    paintMap();
    // lets a host page (the project page) follow the same state; no data leaves the page
    document.dispatchEvent(new CustomEvent('laf:render', { detail: { slug: state.slug, meaning: state.meaning, second: secondOf(state), view: state.view, reach: state.reach, edition: state.edition } }));
  }

  // ------------------------------------------------------------ storage
  var storageOK = true;
  function load() {
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (it) {
        return it && bySlug[it.slug] && B.MEANINGS.some(function (m) { return m.id === it.meaning; }) && B.REACH.some(function (r) { return r.id === it.reach; }) && typeof it.id === 'string';
      }).map(function (it) {
        return { id: it.id, slug: it.slug, meaning: it.meaning, second: secondOf(it), reach: it.reach, edition: it.edition === 'field' ? 'field' : 'imprint', month: MONTHS.indexOf(it.month) >= 0 ? it.month : '', year: /^\d{4}$/.test(it.year || '') ? it.year : '', note: cleanNote(it.note), feel: FEEL.some(function (f) { return f.id === it.feel; }) ? it.feel : '', created: it.created || '', memories: (Array.isArray(it.memories) ? it.memories : []).map(cleanMemory).filter(Boolean).slice(-MEM_LAYERS) };
      });
    } catch (err) { storageOK = false; return []; }
  }
  function save(items) {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(items)); return true; } catch (err) { storageOK = false; return false; }
  }
  var items = load();

  function collect() {
    if (items.length >= MAX_ITEMS) { say('Your collection is full (' + MAX_ITEMS + '). Remove one to add another.'); return; }
    var dup = items.some(function (it) { return it.slug === state.slug && it.meaning === state.meaning && (it.second || '') === secondOf(state) && it.reach === state.reach && (it.edition || 'imprint') === state.edition && it.month === state.month && it.year === state.year && it.note === state.note; });
    if (dup) {
      // The same footprint collected again with new words becomes one more written memory on it.
      var same = items.filter(function (it) { return it.slug === state.slug && it.meaning === state.meaning && (it.second || '') === secondOf(state) && it.reach === state.reach && (it.edition || 'imprint') === state.edition && it.month === state.month && it.year === state.year && it.note === state.note; })[0];
      if (state.memory && same.memories.indexOf(state.memory) < 0) { addMemory(same, state.memory); clearMemory(); return; }
      say('This exact footprint is already in your collection.'); return;
    }
    var it = { id: 'f' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), slug: state.slug, meaning: state.meaning, second: secondOf(state), reach: state.reach, edition: state.edition, month: state.month, year: state.year, note: state.note, feel: '', created: new Date().toISOString().slice(0, 10), memories: state.memory ? [state.memory] : [] };
    items.unshift(it);
    var ok = save(items);
    renderCollection();
    clearMemory();
    say(ok ? 'Collected: ' + bySlug[it.slug].label + '. It is saved in this browser.' : 'Collected for this visit — your browser is blocking storage, so it will not be kept after you leave.');
  }

  function clearMemory() { state.memory = ''; if ($('laf-memory')) $('laf-memory').value = ''; if (state.view === 'token') render(); }
  function addMemory(it, text) {
    text = cleanMemory(text);
    if (!text) return;
    if (it.memories.length >= MEM_LAYERS) { say('This footprint already holds ' + MEM_LAYERS + ' memories. Remove one to write another.'); return; }
    it.memories.push(text);
    var ok = save(items);
    renderCollection();
    var n2 = it.memories.length;
    say((ok ? 'Memory added to ' : 'Memory added for this visit only to ') + bySlug[it.slug].label + ': ' + n2 + (n2 === 1 ? ' memory' : ' memories') + ' written. It stays in this browser.');
  }
  function renderCollection() {
    var grid = $('laf-grid');
    $('laf-empty').hidden = items.length > 0;
    $('laf-count').textContent = items.length ? '(' + items.length + ')' : '';
    $('laf-sheet').disabled = items.length === 0;
    grid.innerHTML = items.map(function (it) {
      var p = bySlug[it.slug], m = B.meaning(it.meaning), rc = B.reach(it.reach);
      var feel = FEEL.map(function (f) {
        return '<label><input type="radio" name="feel-' + it.id + '" value="' + f.id + '" data-feel="' + it.id + '"' + (it.feel === f.id ? ' checked' : '') + '>' + f.label + '</label>';
      }).join('');
      return '<li class="laf-item" data-id="' + it.id + '">' +
        '<div class="laf-item-art">' + B.markOnly(p, opts(it, it.id), 400).replace('width="400" height="400"', '') + '</div>' +
        '<span class="nm">' + esc(p.label) + '</span>' +
        '<span class="mt"><span class="sw" style="background:' + m.ground + '"></span>' + (secondOf(it) ? '<span class="sw" style="background:' + B.meaning(it.second).ground + '"></span>' : '') + meaningLabel(it).toUpperCase() + ' · ' + rc.short + ((it.edition || 'imprint') === 'field' ? ' · FIELD' : '') + (dateLabel(it) ? ' · ' + dateLabel(it) : '') + '</span>' +
        (it.note ? '<span class="nt">“' + esc(it.note) + '”</span>' : '') +
        (it.memories.length ? '<ol class="laf-mems" aria-label="Memories you wrote">' + it.memories.map(function (t, k) { return '<li><span class="k">' + (k + 1) + '</span>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
        '<form class="laf-addmem" data-mem="' + it.id + '"><label><span class="visually-hidden">Write another memory of ' + esc(p.label) + '</span><input type="text" maxlength="' + MEM_MAX + '" autocomplete="off" placeholder="' + (it.memories.length ? 'Another memory of this place' : 'Why does this place matter?') + '"></label><button type="submit" class="laf-btn laf-btn--small">Add</button></form>' +
        '<fieldset class="laf-feel"><legend>Does this mark feel like your experience of this place?</legend><div class="laf-feel-opts">' + feel + '</div></fieldset>' +
        '<div class="laf-item-actions"><button type="button" class="laf-btn laf-btn--small" data-act="svg">SVG</button><button type="button" class="laf-btn laf-btn--small" data-act="png">PNG</button><button type="button" class="laf-btn laf-btn--small" data-act="token">Token</button><button type="button" class="laf-btn laf-btn--small" data-act="flip" aria-pressed="false">Turn over</button><button type="button" class="laf-btn laf-btn--small" data-act="remove">Remove</button></div>' +
        '</li>';
    }).join('');
  }

  $('laf-grid').addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var li = btn.closest('.laf-item'), id = li.getAttribute('data-id');
    var it = items.filter(function (x) { return x.id === id; })[0];
    if (!it) return;
    var act = btn.getAttribute('data-act');
    if (act === 'svg') downloadSVG(bySlug[it.slug], it);
    else if (act === 'png') downloadPNG(bySlug[it.slug], it);
    else if (act === 'token') downloadToken(bySlug[it.slug], it);
    else if (act === 'flip') {
      var on = btn.getAttribute('aria-pressed') !== 'true', art = li.querySelector('.laf-item-art');
      btn.setAttribute('aria-pressed', String(on));
      art.innerHTML = on ? B.token(bySlug[it.slug], tokenOpts(it, it.id), 'back').replace(/ width="\d+" height="\d+"/, '') : B.markOnly(bySlug[it.slug], opts(it, it.id), 400).replace('width="400" height="400"', '');
    }
    else if (act === 'remove') {
      var row = li.querySelector('.laf-item-actions');
      row.outerHTML = '<div class="laf-item-confirm" role="group" aria-label="Confirm removal"><span>Remove this footprint?</span><button type="button" class="laf-btn laf-btn--small" data-act="confirm">Remove</button><button type="button" class="laf-btn laf-btn--small" data-act="cancel">Keep</button></div>';
      li.querySelector('[data-act="cancel"]').focus();
    } else if (act === 'cancel') {
      renderCollection();
      var again = document.querySelector('.laf-item[data-id="' + id + '"] [data-act="remove"]');
      if (again) again.focus();
    } else if (act === 'confirm') {
      var idx = items.indexOf(it);
      items.splice(idx, 1);
      save(items);
      renderCollection();
      say('Removed ' + bySlug[it.slug].label + ' from your collection.');
      var next = document.querySelectorAll('.laf-item [data-act="remove"]')[Math.min(idx, items.length - 1)];
      (next || $('laf-collect')).focus();
    }
  });
  $('laf-grid').addEventListener('submit', function (e) {
    var f = e.target.closest('form[data-mem]'); if (!f) return;
    e.preventDefault();
    var id = f.getAttribute('data-mem'), it = items.filter(function (x) { return x.id === id; })[0], input = f.querySelector('input');
    if (!it || !cleanMemory(input.value)) return;
    addMemory(it, input.value);
    var again = document.querySelector('form[data-mem="' + id + '"] input'); if (again) again.focus();
  });
  $('laf-grid').addEventListener('change', function (e) {
    var id = e.target.getAttribute('data-feel');
    if (!id) return;
    items.forEach(function (it) { if (it.id === id) it.feel = e.target.value; });
    save(items);
    say('Noted. Your answer stays in this browser.');
  });

  // ------------------------------------------------------------ export
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function svgDoc(svg) { return '<?xml version="1.0" encoding="UTF-8"?>\n' + svg; }
  function downloadSVG(p, o) {
    download(fileBase(p, o) + '.svg', new Blob([svgDoc(B.badge(p, opts(o, 'x')))], { type: 'image/svg+xml' }));
    say('SVG downloaded: ' + fileBase(p, o) + '.svg');
  }
  function toPNG(svg, w, h, cb) {
    var img = new Image();
    var url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(cb, 'image/png');
    };
    img.onerror = function () { URL.revokeObjectURL(url); cb(null); };
    img.src = url;
  }
  function downloadPNG(p, o) {
    toPNG(B.badge(p, opts(o, 'x')), 2000, 2800, function (blob) {
      if (!blob) { say('PNG export failed in this browser — the SVG download still works.'); return; }
      download(fileBase(p, o) + '.png', blob);
      say('PNG downloaded (2000 × 2800 px): ' + fileBase(p, o) + '.png');
    });
  }
  function downloadToken(p, o) {
    var name = fileBase(p, o) + '-memory-token.svg';
    download(name, new Blob([svgDoc(B.tokenSheet(p, tokenOpts(o, 'x')))], { type: 'image/svg+xml' }));
    say('Memory token downloaded, front and back: ' + name + '. Your words are in the file; share it only if you want to.');
  }
  // Collection sheet: the shared engine (LAFBadge.sheet), up to 12 footprints.
  function sheetSVG(list) {
    return B.sheet(list.slice(0, 12).map(function (it) { var o = opts(it, ''); o.date = dateLabel(it); return { place: bySlug[it.slug], opt: o }; }));
  }
  function downloadSheet() {
    if (!items.length) return;
    download('la-footprints-collection-sheet.svg', new Blob([svgDoc(sheetSVG(items))], { type: 'image/svg+xml' }));
    say(items.length > 12 ? 'Collection sheet downloaded with your 12 most recent footprints.' : 'Collection sheet downloaded.');
  }
  window.LAFApp = { sheetSVG: sheetSVG, state: state, places: places }; // used by the test script and the project page

  // ------------------------------------------------------------ init
  buildMap();
  buildControls();
  render();
  renderCollection();
  if (!storageOK) say('Your browser is blocking local storage, so collected footprints will not be kept after you leave.');
})();
