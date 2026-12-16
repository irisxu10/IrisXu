/* Unknown Materials — archive shell: routing, shared renderer, input and lifecycle.
 * Hash routes (#/, #/specimen/01–05, #/research) so the site works from a file,
 * from any sub-directory on GitHub Pages, and without a server. */
(function () {
  'use strict';

  var COUNT = 5;
  var M = window.UMMaterials;

  function $(sel) { return document.querySelector(sel); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  var views = {
    home: $('#view-home'),
    specimen: $('#view-specimen'),
    research: $('#view-research')
  };
  var TITLES = {
    home: 'Unknown Materials — Material Archive',
    research: 'Unknown Materials — Research & Process'
  };

  /* ------------------------------------------------------------------ *
   * Studio: one live simulation at a time
   * ------------------------------------------------------------------ */
  var stage = $('#stage');
  var canvas = $('#stage-canvas');
  var fallback = $('#stage-fallback');
  var fallbackImg = fallback.querySelector('img');

  var ctx = null;
  try { ctx = canvas.getContext('2d', { alpha: false }); } catch (e) { ctx = null; }
  var bg = document.createElement('canvas');
  var bgx = bg.getContext ? bg.getContext('2d') : null;

  var V = { w: 0, h: 0, dpr: 1, scale: 1, cx: 0, cy: 0, left: 0, top: 0 };
  var MAX_PIXELS = 3.4e6;          // cap backing-store size for tablets
  var MAX_POINTERS = 4;
  var mat = null, idx = 0, raf = 0, running = false, last = 0, time = 0;
  var failed = !ctx || !bgx || !M;
  var ptrs = new Map(), plist = [], ripples = [];
  var currentView = null;

  function resize() {
    var r = stage.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;   // hidden or mid-rotation: keep the last size
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w * h * dpr * dpr > MAX_PIXELS) dpr = Math.max(1, Math.sqrt(MAX_PIXELS / (w * h)));
    V.w = w; V.h = h; V.dpr = dpr; V.left = r.left; V.top = r.top;
    V.scale = Math.min(w * 0.27, h * 0.33);
    V.cx = w / 2;
    V.cy = h * 0.47;
    var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (bg.width !== cw || bg.height !== ch) { bg.width = cw; bg.height = ch; }
    paintBackground();
    if (mat) mat.setView(w / 2 / V.scale, h / 2 / V.scale);
    if (mat && !running) render();
  }

  function paintBackground() {
    var d = V.dpr, s = V.scale;
    bgx.setTransform(1, 0, 0, 1, 0, 0);
    bgx.fillStyle = '#090e13';
    bgx.fillRect(0, 0, bg.width, bg.height);
    bgx.setTransform(d, 0, 0, d, 0, 0);
    var g = bgx.createRadialGradient(V.cx, V.cy, 0, V.cx, V.cy, s * 2.6);
    g.addColorStop(0, 'rgba(120,140,160,0.06)');
    g.addColorStop(1, 'rgba(120,140,160,0)');
    bgx.fillStyle = g;
    bgx.fillRect(0, 0, V.w, V.h);
    // soft pool of light on the shared floor line
    bgx.save();
    bgx.translate(V.cx, V.cy + M.FLOOR * s);
    bgx.scale(1, 0.2);
    g = bgx.createRadialGradient(0, 0, 0, 0, 0, s * 1.9);
    g.addColorStop(0, 'rgba(190,205,220,0.16)');
    g.addColorStop(0.45, 'rgba(190,205,220,0.05)');
    g.addColorStop(1, 'rgba(190,205,220,0)');
    bgx.fillStyle = g;
    bgx.beginPath();
    bgx.arc(0, 0, s * 1.9, 0, Math.PI * 2);
    bgx.fill();
    bgx.restore();
  }

  function render() {
    var d = V.dpr, k = d * V.scale, px = 1 / V.scale;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(bg, 0, 0);
    if (!mat) return;
    ctx.setTransform(k, 0, 0, k, d * V.cx, d * V.cy);
    ctx.save();
    mat.draw(ctx, px, time);
    ctx.restore();

    // immediate, shared contact feedback: a soft light under each finger and a brief ring
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < plist.length; i++) {
      var p = plist[i];
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 0.1);
      g.addColorStop(0, 'rgba(200,220,240,0.12)');
      g.addColorStop(1, 'rgba(200,220,240,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 0.1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = px;
    for (var j = 0; j < ripples.length; j++) {
      var r = ripples[j], u = r.age / 0.7;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 0.035 + u * 0.13, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(205,225,242,' + (0.4 * (1 - u)).toFixed(3) + ')';
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(now) {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var dt = (now - last) / 1000;
    last = now;
    if (!(dt > 0)) dt = 0;
    if (dt > 1 / 30) dt = 1 / 30;       // clamp: no jumps after stalls or tab switches
    time += dt;
    try {
      plist = Array.from(ptrs.values());
      var decay = Math.exp(-7 * dt);
      for (var i = 0; i < plist.length; i++) {
        plist[i].hold += dt;
        plist[i].vx *= decay; plist[i].vy *= decay;
      }
      mat.update(dt, time, plist);
      for (i = 0; i < plist.length; i++) plist[i].isNew = false;
      for (i = ripples.length - 1; i >= 0; i--) {
        ripples[i].age += dt;
        if (ripples[i].age > 0.7) ripples.splice(i, 1);
      }
      render();
    } catch (err) {
      if (window.console) console.error(err);
      fail();
    }
  }

  function showFallback() {
    fallbackImg.src = 'assets/specimens/' + pad(idx + 1) + '.png';
    canvas.hidden = true;
    fallback.hidden = false;
  }
  function fail() {
    running = false;
    cancelAnimationFrame(raf);
    failed = true;
    mat = null;
    showFallback();
  }

  function clearPointers() {
    ptrs.forEach(function (p, id) {
      try { if (canvas.hasPointerCapture && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id); } catch (e) { /* ignore */ }
    });
    ptrs.clear();
    plist = [];
  }
  function pause() {
    running = false;
    cancelAnimationFrame(raf);
    clearPointers();
  }
  function resume() {
    if (!mat || failed || running || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    pause();
    mat = null;
    ripples.length = 0;
  }
  function start(i) {
    stop();
    idx = i;
    if (failed) { showFallback(); return; }
    fallback.hidden = true;
    canvas.hidden = false;
    try {
      // deterministic initial state per specimen; a new encounter always starts fresh
      mat = new M.list[i](1301 + i * 7919);
    } catch (e) {
      if (window.console) console.error(e);
      fail();
      return;
    }
    time = 0;
    resize();
    resume();
  }

  /* ---------------- input (Pointer Events: touch, pen, mouse) ---------------- */
  function toUnits(e) {
    return {
      x: (e.clientX - V.left - V.cx) / V.scale,
      y: (e.clientY - V.top - V.cy) / V.scale
    };
  }

  canvas.addEventListener('pointerdown', function (e) {
    if (!running || !mat) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    if (ptrs.size >= MAX_POINTERS) return;
    var r = stage.getBoundingClientRect();
    V.left = r.left; V.top = r.top;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    var u = toUnits(e);
    ptrs.set(e.pointerId, {
      id: e.pointerId, x: u.x, y: u.y, vx: 0, vy: 0, hold: 0, isNew: true,
      lx: u.x, ly: u.y, ts: e.timeStamp
    });
    ripples.push({ x: u.x, y: u.y, age: 0 });
  });

  canvas.addEventListener('pointermove', function (e) {
    var p = ptrs.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    var u = toUnits(e);
    p.x = u.x; p.y = u.y;
    var dts = (e.timeStamp - p.ts) / 1000;
    if (dts > 0.004) {
      var nvx = (u.x - p.lx) / dts, nvy = (u.y - p.ly) / dts;
      var sp = Math.hypot(nvx, nvy);
      if (sp > 6) { nvx *= 6 / sp; nvy *= 6 / sp; }
      p.vx += (nvx - p.vx) * 0.6;
      p.vy += (nvy - p.vy) * 0.6;
      p.lx = u.x; p.ly = u.y; p.ts = e.timeStamp;
    }
  });

  function endPointer(e) { ptrs.delete(e.pointerId); }
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('lostpointercapture', endPointer);
  // Safety net: if capture could not be taken, a release elsewhere still ends the contact.
  document.addEventListener('pointerup', endPointer);
  document.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // Only the canvas suppresses scrolling, callouts, pinch and double-tap zoom.
  canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
  canvas.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
  canvas.addEventListener('gesturestart', function (e) { e.preventDefault(); });

  /* ---------------- lifecycle ---------------- */
  // Safari may discard canvas backing stores in the background: repaint on return.
  function wake() {
    if (currentView !== 'specimen' || !mat) return;
    resize();
    resume();
  }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause();
    else wake();
  });
  window.addEventListener('blur', clearPointers);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', wake);

  function onResize() { if (currentView === 'specimen' && mat) resize(); }
  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(stage);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', function () { setTimeout(onResize, 250); });

  /* ------------------------------------------------------------------ *
   * Router
   * ------------------------------------------------------------------ */
  function parse() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var m = h.match(/^specimen\/0?([1-5])\/?$/);
    if (m) return { view: 'specimen', index: parseInt(m[1], 10) - 1 };
    if (/^research\/?$/.test(h)) return { view: 'research' };
    return { view: 'home' };
  }

  function updateSpecimenUI(i) {
    $('#spec-index').textContent = pad(i + 1);
    $('#spec-title').textContent = 'Specimen ' + pad(i + 1);
    $('#spec-prev').setAttribute('href', '#/specimen/' + pad(((i + COUNT - 1) % COUNT) + 1));
    $('#spec-next').setAttribute('href', '#/specimen/' + pad(((i + 1) % COUNT) + 1));
    var dots = document.querySelectorAll('#spec-dots a');
    for (var k = 0; k < dots.length; k++) {
      if (k === i) dots[k].setAttribute('aria-current', 'page');
      else dots[k].removeAttribute('aria-current');
    }
  }

  function route(allowFocus) {
    var r = parse();
    var changedView = r.view !== currentView;
    stop();
    Object.keys(views).forEach(function (k) { views[k].hidden = k !== r.view; });
    currentView = r.view;

    if (r.view === 'specimen') {
      updateSpecimenUI(r.index);
      document.title = 'Unknown Materials — Specimen ' + pad(r.index + 1);
      start(r.index);
    } else {
      document.title = TITLES[r.view];
    }
    if (changedView) window.scrollTo(0, 0);
    if (allowFocus && changedView) {
      var target = views[r.view].querySelector('[data-focus]');
      if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
    }
  }

  window.addEventListener('hashchange', function () { route(true); });

  document.addEventListener('keydown', function (e) {
    if (currentView !== 'specimen' || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (e.key === 'ArrowRight') location.hash = $('#spec-next').getAttribute('href');
    else if (e.key === 'ArrowLeft') location.hash = $('#spec-prev').getAttribute('href');
    else if (e.key === 'Escape') location.hash = '#/';
  });

  route(false);
})();
