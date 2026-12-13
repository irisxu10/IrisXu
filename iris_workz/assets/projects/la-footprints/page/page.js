/* LA Footprints — project page layer. Runs after interactive/app.js, which owns
 * the footprint maker and the saved collection. This file only adds: turning tokens
 * over (hero and My LA), opening one of my places in the maker, the place picker,
 * the meaning question, the sticker set and the method stepper. My LA is one
 * plate of nine footprints; selecting one shows it in the reader beside it. No network, no
 * storage of its own, no tracking. */
(function () {
  'use strict';
  var B = window.LAFBadge, DATA = window.LAF_DATA;
  if (!B || !DATA || !window.LAF_GLYPHS || !window.LAFApp) return; // static fallbacks stay in place
  var $ = function (id) { return document.getElementById(id); };
  var bySlug = {};
  window.LAFApp.places.forEach(function (p) { bySlug[p.slug] = p; }); // twelve starting places, then My LA
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fluid(svg) { return svg.replace(/ width="\d+" height="\d+"/, ''); }

  // Demonstration choices only (same as the exported artwork): not anyone's visit history.
  var SAMPLE = {
    'chinatown-branch-library': ['connection', 'walk'], 'benjamin-franklin-branch-library': ['routine', 'corner'],
    'pio-pico-koreatown-branch-library': ['belonging', 'walk'], 'echo-park': ['rest', 'walk'],
    'leimert-park': ['discovery', 'corner'], 'ted-watkins-memorial-park': ['memory', 'mile'],
    'lake-balboa-park': ['rest', 'mile'], 'pasadena-central-library': ['routine', 'walk'],
    'san-gabriel-library': ['memory', 'walk'], 'santa-monica-main-library': ['connection', 'mile'],
    'long-beach-public-library': ['discovery', 'walk'], 'point-fermin-lighthouse': ['belonging', 'mile']
  };

  // Drive the maker through its own form controls, so app.js stays the single source of state.
  function setInput(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (!el || el.checked) return;
    el.checked = true;
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // ------------------------------------------------------------ turning a token over
  // One interaction, used twice: the hero marks are buttons; in the My LA reader a text
  // button turns the token. Each side is a separate image, so nothing is inferred.
  function turn(box, on) {
    box.classList.toggle('is-back', on);
    var a = box.querySelector('.lafp-side-a'), b = box.querySelector('.lafp-side-b');
    if (a.alt) { a.setAttribute('aria-hidden', String(on)); b.setAttribute('aria-hidden', String(!on)); }
  }
  Array.prototype.forEach.call(document.querySelectorAll('.lafp-hm-btn'), function (btn) {
    btn.addEventListener('click', function () {
      var on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.setAttribute('aria-label', btn.getAttribute(on ? 'data-back' : 'data-front'));
      turn(btn.querySelector('.lafp-turn'), on);
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('.lafp-js-only, .lafp-read-act'), function (el) { el.hidden = false; });
  function openInMaker(slug, msg) {
    var studio = $('lafp-studio');
    studio.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    studio.focus({ preventScroll: true });
    var st = $('laf-status'); st.textContent = ''; setTimeout(function () { st.textContent = msg; }, 30);
  }

  // ------------------------------------------------------------ My LA: one plate, one reader
  // Without scripts every reader entry is shown in turn. With scripts the plate selects one.
  var reader = $('lafp-reader'), plateBtns = document.querySelectorAll('.lafp-pm-btn');
  function select(slug, fromUser) {
    var key = null;
    Array.prototype.forEach.call(plateBtns, function (b) {
      var on = b.getAttribute('data-place') === slug;
      b.setAttribute('aria-pressed', String(on));
      if (on) key = b.getAttribute('data-theme');
    });
    Array.prototype.forEach.call(reader.querySelectorAll('.lafp-read'), function (r) { r.hidden = r.getAttribute('data-place') !== slug; });
    Array.prototype.forEach.call(document.querySelectorAll('.lafp-pt'), function (t) { t.classList.toggle('is-on', t.getAttribute('data-theme') === key); });
    if (fromUser) { // on narrow screens the reader sits under the plate: bring it into view
      var r = reader.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.8) reader.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    }
  }
  if (reader && plateBtns.length) {
    reader.classList.add('is-live');
    Array.prototype.forEach.call(plateBtns, function (b) { b.addEventListener('click', function () { select(b.getAttribute('data-place'), true); }); });
    select(plateBtns[0].getAttribute('data-place'), false); // the focal footprint, Los Angeles State Historic Park
  }
  $('my-la').addEventListener('click', function (e) {
    var t = e.target.closest('[data-turn]');
    if (t) {
      var on = t.getAttribute('aria-pressed') !== 'true';
      t.setAttribute('aria-pressed', String(on));
      t.textContent = on ? 'Show the back' : 'Show the front';
      turn($(t.getAttribute('data-turn')), on);
      return;
    }
    var up = e.target.closest('.lafp-read-up a');
    if (up) { // back to the plate, and to the footprint that was chosen
      e.preventDefault();
      var sel = document.querySelector('.lafp-pm-btn[aria-pressed="true"]');
      $('lafp-plate').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      if (sel) sel.focus({ preventScroll: true });
      return;
    }
    var mk = e.target.closest('[data-make]');
    if (mk) {
      var slug = mk.getAttribute('data-make');
      setInput('laf-place', slug); // the place only: my meaning and my words are not copied
      openInMaker(slug, bySlug[slug].label + ' is ready in Your LA, with the same reference point and the same window. The meaning and the words are yours to choose.');
    }
  });
  // pointer convenience: tapping the token turns it too (the text button stays the accessible control)
  Array.prototype.forEach.call(document.querySelectorAll('.lafp-read .lafp-turn'), function (box) {
    box.addEventListener('click', function () { var b = document.querySelector('[data-turn="' + box.id + '"]'); if (b) b.click(); });
  });

  // ------------------------------------------------------------ Your LA: quiet controls around the maker
  // The hero is fixed artwork (My LA). Everything here only moves the maker's own
  // form controls; nothing is written to the visitor's collection.
  var order = window.LAFApp.places.map(function (p) { return p.slug; });
  var picker = document.querySelector('.lafp-picker');
  if (picker) {
    picker.hidden = false;
    var step = function (d) { var i = order.indexOf(window.LAFApp.state.slug); setInput('laf-place', order[(i + d + order.length) % order.length]); };
    $('lafp-prev').addEventListener('click', function () { step(-1); });
    $('lafp-next').addEventListener('click', function () { step(1); });
  }
  var filter = $('lafp-filter');
  if (filter) {
    filter.hidden = false;
    filter.addEventListener('input', function () {
      var q = filter.value.trim().toLowerCase();
      var box = $('laf-place-options'), head = null, seen = 0, any = 0;
      Array.prototype.forEach.call(box.children, function (el) {
        if (el.classList.contains('laf-group')) { if (head) head.hidden = !seen; head = el; seen = 0; return; }
        if (!el.classList.contains('laf-place')) return;
        el.hidden = !!q && el.textContent.toLowerCase().indexOf(q) < 0;
        if (!el.hidden) { seen++; any++; }
      });
      if (head) head.hidden = !seen;
      var none = document.getElementById('lafp-nomatch'); // created here on first use
      if (!none) { none = document.createElement('p'); none.id = 'lafp-nomatch'; none.className = 'lafp-nomatch'; none.setAttribute('role', 'status'); box.parentNode.insertBefore(none, box.nextSibling); }
      none.textContent = any ? '' : 'No place matches “' + filter.value.trim() + '”.';
    });
  }
  if ($('lafp-view')) $('lafp-view').hidden = false;
  function follow(d) {
    var p = bySlug[d.slug], m = B.meaning(d.meaning);
    if ($('lafp-place-name')) { $('lafp-place-name').textContent = p.label; $('lafp-place-jx').textContent = (p.collection ? 'My LA · ' : '') + p.jurisdiction + ' · ' + (p.collection === 'beyond' ? 'Orange County' : p.type.toLowerCase()); }
    if ($('lafp-ask')) $('lafp-ask').textContent = m.ask;
  }
  document.addEventListener('laf:render', function (e) { follow(e.detail); });

  // ------------------------------------------------------------ sticker set
  var CARRIERS = ['disc', 'tile', 'arch'], TILT = [-3, 2, -1.5, 3, -2.5, 1.5, -1, 2.5, -3.5, 1, -2, 3.5];
  var stickerState = { carrier: 'mixed', edition: 'imprint' };
  function stickers() {
    var list = $('lafp-stickers');
    list.innerHTML = DATA.places.map(function (p, i) {
      var sm = SAMPLE[p.slug] || ['belonging', 'walk'], m = B.meaning(sm[0]), rc = B.reach(sm[1]);
      var carrier = stickerState.carrier === 'mixed' ? CARRIERS[i % 3] : stickerState.carrier;
      var svg = fluid(B.markOnly(p, { meaning: sm[0], reach: sm[1], edition: stickerState.edition, uid: 'sk' + i, paper: false, carrier: carrier, carrierFill: '#FFFFFF' }));
      return '<li class="lafp-sticker" style="--tilt:' + (reduced ? 0 : TILT[i]) + 'deg">' +
        '<button type="button" data-slug="' + p.slug + '" aria-describedby="lafp-sk-' + i + '">' +
        '<span class="lafp-sticker-art" aria-hidden="true">' + svg + '</span>' +
        '<span class="visually-hidden">Open ' + esc(p.label) + ' in the footprint maker</span></button>' +
        '<p class="lafp-sticker-cap" id="lafp-sk-' + i + '"><span class="no">' + pad(p.serial) + '</span> <span class="nm">' + esc(p.label) + '</span>' +
        '<span class="mt">' + esc(p.jurisdiction) + ' · ' + (p.metrics.street_length_m / 1000).toFixed(1) + ' km of streets</span>' +
        '<span class="mt"><span class="sw" style="background:' + m.ground + '"></span>Sample: ' + m.label + ' · ' + rc.label + '</span></p></li>';
    }).join('');
  }
  $('lafp-toolbar').hidden = false;
  document.addEventListener('change', function (e) {
    if (e.target.name === 'lafp-carrier') { stickerState.carrier = e.target.value; stickers(); }
    if (e.target.name === 'lafp-edition') { stickerState.edition = e.target.value; stickers(); }
  });
  $('lafp-stickers').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-slug]'); if (!b) return;
    var slug = b.getAttribute('data-slug'), sm = SAMPLE[slug];
    setInput('laf-place', slug);
    if (sm) { setInput('laf-meaning', sm[0]); setInput('laf-reach', sm[1]); }
    setInput('laf-edition', stickerState.edition);
    openInMaker(slug, bySlug[slug].label + ' is ready in Your LA with a sample meaning. Make it yours: answer the question, write your words, then collect it.');
  });
  stickers();

  // ------------------------------------------------------------ method stepper (tabs, cumulative)
  var steps = $('lafp-steps'), stageEl = $('lafp-stage'), notes = $('lafp-step-notes'), EX = bySlug['echo-park'];
  var CAP = ['', 'The published point and the circle, 805 m to the edge.', 'Real roads, paths and water inside the circle.', 'Street directions by length, outside the map.', 'A sample meaning (Rest) and reach (500 m radius).', 'The Field edition: street length per 100 m square.'];
  function setStep(k, focus) {
    var tabs = steps.querySelectorAll('[role="tab"]');
    Array.prototype.forEach.call(tabs, function (t) { var on = +t.getAttribute('data-step') === k; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    Array.prototype.forEach.call(notes.children, function (li) { li.classList.toggle('is-on', +li.getAttribute('data-step') === k); li.classList.toggle('is-done', +li.getAttribute('data-step') < k); });
    stageEl.innerHTML = fluid(B.stage(EX, { meaning: 'rest', reach: 'walk', uid: 'mt' }, k));
    stageEl.setAttribute('aria-label', 'Echo Park, step ' + k + ' of 5: ' + CAP[k]);
    $('lafp-stage-cap').textContent = 'Echo Park, City of Los Angeles · step ' + k + ' of 5 · ' + CAP[k];
  }
  steps.hidden = false;
  steps.setAttribute('aria-controls', 'lafp-stage');
  notes.classList.add('is-stepped');
  steps.addEventListener('click', function (e) { var t = e.target.closest('[data-step]'); if (t) setStep(+t.getAttribute('data-step')); });
  steps.addEventListener('keydown', function (e) {
    var cur = +(steps.querySelector('[aria-selected="true"]') || { getAttribute: function () { return 1; } }).getAttribute('data-step');
    var k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? cur + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? cur - 1 : e.key === 'Home' ? 1 : e.key === 'End' ? 5 : 0;
    if (!k) return;
    e.preventDefault();
    setStep(Math.min(5, Math.max(1, k)), true);
  });
  setStep(1);

  // ------------------------------------------------------------ a first footprint to look at (form state only)
  setInput('laf-place', 'echo-park');
  setInput('laf-meaning', 'rest');
  setInput('laf-reach', 'walk');
  follow(window.LAFApp.state);
})();
