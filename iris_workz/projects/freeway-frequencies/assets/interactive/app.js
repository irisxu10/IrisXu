/* Freeway Frequencies — interactive app. Vanilla JS; no network, no storage, no tracking. */
(function () {
  'use strict';
  var DATA = window.FF_DATA, F = window.FFPoster;
  var $ = function (id) { return document.getElementById(id); };
  var stage = $('ff-stage'), statusEl = $('ff-status');
  if (!DATA || !F || !window.FF_GLYPHS) {
    document.querySelector('.ff-main').innerHTML = '<p class="ff-noscript">The route data could not be loaded. Please reload the page.</p>';
    return;
  }
  var NS = 'http://www.w3.org/2000/svg';
  var ROUTES = {};
  DATA.routes.forEach(function (r) { ROUTES[r.route] = r; });
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = { route: 110, t: 0, playing: !reduced, tempo: 2, ed: 'signal' };
  var DUR = [0, 12, 7, 4.5, 3, 2];

  function say(m) { statusEl.textContent = ''; setTimeout(function () { statusEl.textContent = m; }, 30); }
  function title(s) { return String(s || '').toLowerCase().replace(/\b([a-z])/g, function (c) { return c.toUpperCase(); }).replace(/\bJct\b/g, 'Jct.').replace(/\bRte\b/g, 'Rte.'); }

  // ------------------------------------------------------------ route selector
  var order = F.ORDER;
  $('ff-route-list').innerHTML = order.map(function (rn) {
    var r = ROUTES[rn], st = F.ROUTE_STYLE[rn];
    return '<label class="ff-route" style="--c:' + st.light + '"><input type="radio" name="ff-route" value="' + rn + '"' + (rn === state.route ? ' checked' : '') + '>' +
      '<span class="no" aria-hidden="true">' + rn + '</span><span class="visually-hidden">Route ' + rn + ', </span><span class="ds">' + r.designations.map(function (d) { return d.label; }).join(' / ') + ' · ' + F.miles(r.length_m) + ' mi</span><span class="bar" aria-hidden="true"></span></label>';
  }).join('') + '<label class="ff-route ff-route--all" style="--c:#141414"><input type="radio" name="ff-route" value="all"><span class="no">All six</span><span class="ds">shared scale</span><span class="bar" aria-hidden="true"></span></label>';

  // ------------------------------------------------------------ drawing (shared renderer: F.stage)
  function draw() {
    var all = state.route === 'all', S = F.stage(DATA, state.route, state.t, { edition: 'signal' });
    var titleEl = $('ff-stage-label');
    titleEl.textContent = S.label;
    document.documentElement.style.setProperty('--route', all ? '#FFFFFF' : S.color);
    stage.innerHTML = '';
    stage.appendChild(titleEl);
    var g = document.createElementNS(NS, 'g');
    g.innerHTML = S.svg;
    stage.appendChild(g);
    $('ff-stage-key').textContent = all ? 'One strand: approx. 25,000 vehicles/day (2024 AADT)' : 'One strand: approx. 25,000 vehicles per day · 2024 annual average, both directions, rounded · dotted = no published count';
  }

  // ------------------------------------------------------------ facts panel
  function facts() {
    var el = $('ff-facts');
    if (state.route === 'all') {
      el.innerHTML = '<h2>All six</h2><p class="ds">Los Angeles County segments, one shared scale.</p><dl>' + order.map(function (rn) {
        var r = ROUTES[rn];
        return '<dt>' + r.designations.map(function (d) { return d.label; }).join(' / ') + '</dt><dd>' + F.miles(r.length_m) + ' mi · up to ' + F.fmt(r.aadt.max) + '/day</dd>';
      }).join('') + '</dl><p class="src">Lengths: geodesic, from Caltrans geometry. Traffic: Caltrans 2024 AADT, highest value at any count location.</p>';
      return;
    }
    var r = ROUTES[state.route], a = r.aadt;
    var meets = DATA.junctions.filter(function (j) { return j.a === r.route || j.b === r.route; }).map(function (j) { return j.a === r.route ? j.b : j.a; });
    el.innerHTML = '<h2>' + r.designations.map(function (d) { return d.label; }).join(' / ') + '</h2>' +
      '<p class="ds">' + F.designationLine(r) + '</p><dl>' +
      '<dt>In LA County</dt><dd>' + F.miles(r.length_m) + ' mi (' + (r.length_m / 1000).toFixed(1) + ' km)</dd>' +
      (r.designations.length > 1 ? '<dt>Split</dt><dd>' + r.designations.map(function (d) { var L = r.length_by_type_m[d.type]; return d.label + ' ' + F.miles(L) + ' mi'; }).join(' · ') + '</dd>' : '') +
      '<dt>2024 traffic</dt><dd>' + F.fmt(a.min) + '–' + F.fmt(a.max) + ' vehicles/day at ' + a.locations + ' count points</dd>' +
      '<dt>Busiest count</dt><dd>' + title(a.peak_location.desc) + '</dd>' +
      '<dt>Turning</dt><dd>' + r.turning_deg_per_mile + '° per mile (sampled every 100 m)</dd>' +
      '<dt>Meets</dt><dd>' + (meets.length ? meets.map(function (m) { return 'Route ' + m; }).join(', ') : '—') + ' <span class="visually-hidden">within this study</span></dd>' +
      (r.gaps.length ? '<dt>Gaps</dt><dd>' + r.gaps.length + ' break' + (r.gaps.length > 1 ? 's' : '') + ' in the source geometry, left open</dd>' : '') +
      '</dl><p class="src">Geometry: Caltrans SHN Postmiles (TSN extract, 10 Oct 2022). Traffic: Caltrans Traffic Census 2024 AADT. Not live, not a personal trip record.</p>';
  }

  // ------------------------------------------------------------ motion
  function applyMotion() {
    stage.classList.toggle('ff-anim', state.playing);
    stage.style.setProperty('--dur', DUR[state.tempo] + 's');
    $('ff-play').textContent = state.playing ? 'Pause motion' : 'Play motion';
    $('ff-tempo').disabled = !state.playing;
    stage.classList.toggle('ff-still', !state.playing); // a still drawing shows solid strands
  }

  // ------------------------------------------------------------ events
  var raf = 0;
  function schedule() { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { draw(); applyMotion(); }); }
  document.addEventListener('change', function (e) {
    if (e.target.name === 'ff-ed') { state.ed = e.target.value; say((state.ed === 'mono' ? 'Monochrome' : 'Signal') + ' edition selected for downloads.'); return; }
    if (e.target.name === 'ff-route') {
      state.route = e.target.value === 'all' ? 'all' : Number(e.target.value);
      facts(); schedule();
      $('ff-svg').textContent = state.route === 'all' ? 'Download contact sheet (SVG)' : 'Download poster (SVG)';
    }
  });
  $('ff-morph').addEventListener('input', function (e) {
    state.t = Number(e.target.value) / 100;
    var label = state.t < 0.05 ? 'Map' : state.t > 0.95 ? 'Score' : 'Unrolling ' + Math.round(state.t * 100) + '%';
    $('ff-morph-out').textContent = label;
    e.target.setAttribute('aria-valuetext', label);
    schedule();
  });
  $('ff-play').addEventListener('click', function () { state.playing = !state.playing; applyMotion(); say(state.playing ? 'Motion on.' : 'Motion paused.'); });
  $('ff-tempo').addEventListener('input', function (e) { state.tempo = Number(e.target.value); applyMotion(); });

  // ------------------------------------------------------------ export
  function download(name, blob) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function current() {
    if (state.route === 'all') return { svg: F.sheet(DATA, { edition: state.ed }), name: 'freeway-frequencies-six-posters', w: 3000, h: 2600 };
    return { svg: F.poster(DATA, state.route, { edition: state.ed }), name: 'freeway-frequencies-route-' + state.route + '-poster', w: 1800, h: 2400 };
  }
  $('ff-svg').addEventListener('click', function () {
    var c = current();
    download(c.name + '.svg', new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + c.svg], { type: 'image/svg+xml' }));
    say('Downloaded ' + c.name + '.svg');
  });
  $('ff-png').addEventListener('click', function () {
    var c = current(), img = new Image(), url = URL.createObjectURL(new Blob([c.svg], { type: 'image/svg+xml' }));
    img.onload = function () {
      var cv = document.createElement('canvas'), k = state.route === 'all' ? 1 : 1.5;
      cv.width = c.w * k; cv.height = c.h * k;
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      URL.revokeObjectURL(url);
      cv.toBlob(function (b) {
        if (!b) { say('PNG export failed in this browser; the SVG download still works.'); return; }
        download(c.name + '.png', b); say('Downloaded ' + c.name + '.png (' + cv.width + ' × ' + cv.height + ' px)');
      }, 'image/png');
    };
    img.onerror = function () { URL.revokeObjectURL(url); say('PNG export failed in this browser; the SVG download still works.'); };
    img.src = url;
  });

  // ------------------------------------------------------------ init
  $('ff-tempo').value = state.tempo;
  facts(); draw(); applyMotion();
  if (reduced) say('Reduced motion is on, so the drawing starts still. Motion can be turned on with the Play button.');
  window.FFApp = { state: state, draw: draw };
})();
